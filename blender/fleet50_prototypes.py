"""Original LM and Group C racecar shells for fleet50, staging only.
Editable continuous surface meshes; existing rolling hardware is retained.
Usage: blender -b --threads 3 -P blender/fleet50_prototypes.py -- OUTPUT
"""
import bpy,bmesh,math,sys,json,os
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'blender'))
from fleet50_common import join_semantic,export_checked,triangles
args=sys.argv[sys.argv.index('--')+1:]
OUT=Path(args[0]);OUT.mkdir(parents=True,exist_ok=True)
HARDWARE=Path(os.environ.get('SLOT08_PROTOTYPE_HARDWARE',str(ROOT/'assets/fleet50/legacy-rolling49')))
WHEELS=[-.091,.096]

def curve(x,keys):
 if x<=keys[0][0]:return keys[0][1]
 if x>=keys[-1][0]:return keys[-1][1]
 for i in range(len(keys)-1):
  a,y=keys[i];b,z=keys[i+1]
  if x<=b:
   m0=(z-keys[max(0,i-1)][1])/(b-keys[max(0,i-1)][0]);m1=(keys[min(len(keys)-1,i+2)][1]-y)/(keys[min(len(keys)-1,i+2)][0]-a);t=(x-a)/(b-a)
   return (2*t**3-3*t*t+1)*y+(t**3-2*t*t+t)*(b-a)*m0+(-2*t**3+3*t*t)*z+(t**3-t*t)*(b-a)*m1

def mesh(name,verts,faces,mat,smooth=True):
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 bm=bmesh.new();bm.from_mesh(data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-8);bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-9);bm.to_mesh(data);bm.free()
 for p in data.polygons:p.use_smooth=smooth
 obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.parent=car;data.materials.append(M[mat]);return obj

def surface(name,rows,mat,closed=False,skip=None):
 n=len(rows[0]);v=[p for row in rows for p in row];f=[]
 for i in range(len(rows)-1):
  for j in range(n if closed else n-1):
   if skip and skip(i,j):continue
   a=i*n+j;b=i*n+(j+1)%n;f.append((a,a+n,b+n,b))
 return mesh(name,v,f,mat)

def tube(name,points,r,mat,n=8):
 rows=[]
 for i,p in enumerate(points):
  d=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized();side=d.cross(Vector((0,0,1)))
  if side.length<.05:side=d.cross(Vector((1,0,0)))
  side.normalize();up=d.cross(side)
  rows.append([Vector(p)+r*(side*math.cos(j*2*math.pi/n)+up*math.sin(j*2*math.pi/n))for j in range(n)])
 return surface(name,rows,mat,True)

def box(name,center,size,mat,bevel=.0005):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center);o=bpy.context.object;o.name=name;o.parent=car;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(M[mat])
 if bevel:
  m=o.modifiers.new('Manufactured edge radius','BEVEL');m.width=bevel;m.segments=3;bpy.ops.object.modifier_apply(modifier=m.name)
 return o

def material(name,col,metal,rough):
 m=bpy.data.materials.get(name)or bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=col;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m

results=[]
for index in [2,7]:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(HARDWARE/f'fleet-{index}.glb'));car=bpy.data.objects.get('CAR_GT');assert car
 keep=('GT_tyre','GT_alloy','GT_wheel_spoke','GT_brake_caliper','GT_axle','GT_chassis_pan','GT_guide')
 for o in list(car.children_recursive):
  if o.type=='MESH'and not o.name.startswith(keep):bpy.data.objects.remove(o,do_unlink=True)
 car['fleetRevision']=50;car['chassis']=index;car['source']='Original continuous prototype surfaces';car['prototypeOnly']=True
 M={'paint':material('MAT_lime_enamel',(.028,.13,.43,1),.08,.24),'glass':material('MAT_smoked_glass',(.012,.024,.035,1),.08,.14),'black':material('MAT_carbon',(.014,.019,.023,1),.18,.35),'seal':material('MAT_window_seal',(.007,.009,.012,1),0,.62),'alloy':material('MAT_forged_aluminium',(.47,.52,.57,1),.88,.25),'lens':material('MAT_optical_lens',(.19,.28,.35,.72),.08,.11),'lamp':material('MAT_headlamp',(.75,.85,.98,1),.2,.18),'red':material('MAT_tail_lens',(.55,.006,.010,1),.04,.21),'seat':material('MAT_seat',(.023,.026,.03,1),0,.78)}
 for key in ['paint','glass','lens']:
  p=M[key].node_tree.nodes.get('Principled BSDF');p.inputs['Coat Weight'].default_value=.92;p.inputs['Coat Roughness'].default_value=.10
 for key,alpha in [('glass',.86),('lens',.64)]:
  M[key].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=alpha;M[key].surface_render_method='BLENDED'
 M['lamp'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.75,.85,.98,1);M['lamp'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.15
 # Shared wheels, distinct continuous monocoques: modern short LM versus long-tail Group C.
 TAIL=-.175 if index==2 else -.212;NOSE=.174
 widths=[(TAIL,.078),(-.145,.087),(-.091,.089),(-.03,.078 if index==2 else .086),(.035,.075 if index==2 else .085),(.096,.089),(.145,.084),(NOSE,.071)]
 deck=[(TAIL,.038 if index==2 else .041),(-.140,.043),(-.090,.044),(-.035,.037 if index==2 else .047),(.035,.035 if index==2 else .045),(.090,.033 if index==2 else .031),(.140,.028 if index==2 else .027),(NOSE,.024)]
 shoulder=[(TAIL,.040),(-.145,.050),(-.091,.0565),(-.045,.049 if index==2 else .052),(.040,.049 if index==2 else .052),(.096,.0565),(.140,.044),(NOSE,.029)]
 def half(x):return curve(x,widths)
 def arch(x):
  return max([.011]+[.026+math.sqrt(max(0,.0281**2-(x-a)**2))for a in WHEELS if abs(x-a)<.0281])
 def sculpt(x,q):
  front=max(0,min(1,(x-.135)/(NOSE-.135)));rear=max(0,min(1,(-.145-x)/(-.145-TAIL)))
  return x-.008*abs(q)**3*front**2+(.006 if index==2 else .002)*abs(q)**3*rear**2
 def top(x,q):
  u=abs(q);h=curve(x,deck);s=max(curve(x,shoulder),arch(x)+.0018)
  # The wide, mostly planar fender crown merges into the low central nose;
  # no separate pods or stacked fender primitives.
  blend=min(1,(u/.78)**2);z=h+(s-h)*blend
  if u>.78:z-=.0010*((u-.78)/.22)**2
  return z
 xs=sorted(set([round(TAIL+(NOSE-TAIL)*i/144,8)for i in range(145)]+[round(a+.0281*math.cos(j*math.pi/28),8)for a in WHEELS for j in range(29)]+[.130,.158]))
 qs=[-1,-.96,-.91,-.84,-.78,-.68,-.58,-.48,-.36,-.24,-.12,0,.12,.24,.36,.48,.58,.68,.78,.84,.91,.96,1]
 rows=[]
 for x in xs:
  w=half(x);low=arch(x);crest=top(x,1);sx=sculpt(x,1)
  rows.append([(sx,-w*.976,low),(sx,-w*.998,low+(crest-low)*.42)]+[(sculpt(x,q),w*q,top(x,q))for q in qs]+[(sx,w*.998,low+(crest-low)*.42),(sx,w*.976,low)])
 cabStart=-.080 if index==2 else -.101;cabEnd=.057 if index==2 else .049
 def omit(i,j):
  x=(xs[i]+xs[i+1])*.5
  if 2<=j<2+len(qs)-1:
   q=(qs[j-2]+qs[j-1])*.5
   if cabStart<x<cabEnd and abs(q)<.36:return True
   if .130<x<.158 and .58<abs(q)<.84:return True
  return False
 surface('GT_body',rows,'paint',skip=omit)
 # Open wheel arches with thin rolled returns and black inner liners.
 for ax in WHEELS:
  for sign in [-1,1]:
   arc=[];liner=[]
   for i in range(49):
    a=i*math.pi/48;x=ax+.0281*math.cos(a);z=.026+.0281*math.sin(a);w=half(x)
    arc.append([(x,sign*w*.978,z),(x,sign*(w-.0015),z)]);liner.append([(x,sign*(w-.0015),z-.00015),(x,sign*.070,z-.00015)])
   surface('GT_body_arch_return',arc,'paint');surface('GT_wheelwell_liner',liner,'black')
 # Narrow enclosed racing cockpit, with deliberate roof rails and inset glazing.
 heights=[(cabStart,.043),(-.062,.062 if index==2 else .066),(-.035,.075 if index==2 else .078),(-.008,.076 if index==2 else .079),(.015,.070),(.036,.054),(cabEnd,.037 if index==2 else .045)]
 roofStart=-.048 if index==2 else -.063;roofEnd=-.004
 def cab(x,t):
  width=curve(x,[(cabStart,.027),(-.050,.036 if index==2 else .043),(.0,.037 if index==2 else .045),(cabEnd,.033 if index==2 else .046)])
  belt=top(x,width/half(x))+.0004;crest=max(belt,curve(x,heights));u=abs(t)
  # Rounded roof crown transitioning into steep, continuous side glazing.
  y=width*u;z=belt+(crest-belt)*max(0,1-u*u)**.52
  return (x,math.copysign(y,t),z)
 cx=sorted(set([cabStart+(cabEnd-cabStart)*i/66 for i in range(67)]+[roofStart,roofEnd]));ts=[-1,-.97,-.93,-.86,-.76,-.60,-.4,-.2,0,.2,.4,.60,.76,.86,.93,.97,1]
 groups={'paint':([],[]),'glass':([],[])}
 for i in range(len(cx)-1):
  for j in range(len(ts)-1):
   midx=(cx[i]+cx[i+1])/2;midt=(ts[j]+ts[j+1])/2;key='paint'if roofStart<midx<roofEnd and abs(midt)<.60 else'glass';v,f=groups[key];n=len(v);v.extend([cab(cx[i],ts[j]),cab(cx[i+1],ts[j]),cab(cx[i+1],ts[j+1]),cab(cx[i],ts[j+1])]);f.append((n,n+1,n+2,n+3))
 for key,(v,f)in groups.items():mesh('GT_roof'if key=='paint'else'GT_glazing',v,f,key)
 for sign in [-1,1]:
  tube('GT_roof_pillar',[cab(x,sign*.60)for x in cx],.0009,'paint')
  tube('GT_window_seal',[cab(x,sign)for x in cx],.0005,'seal',6)
  for x in [roofStart,roofEnd]:tube('GT_roof_pillar',[cab(x,sign*u)for u in [.60,.76,.86,.93,.97,1]],.0012,'paint')
  # Flat sidepod radiator aperture integrated below the waist, with edge trim.
  x0=-.038 if index==2 else -.025;x1=.042
  box('GT_sidepod_inlet',((x0+x1)/2,sign*half(0)*.995,.027),((x1-x0),.0014,.014),'black',.0014)
  for x in [x0+.006+i*.007 for i in range(8)]:box('GT_sidepod_grille',(x,sign*(half(0)+.0001),.027),(.0007,.001,.012),'alloy',.00015)
  tube('GT_mirror_stalk',[(.026,sign*.035,.059),(.035,sign*.057,.062)],.0008,'black')
  box('GT_mirror',(.037,sign*.061,.063),(.012,.007,.004),'paint',.0016)
 # Interior sits below glass and is inspectable, never on top of it.
 box('GT_cockpit_floor',(-.015,0,.025),(.125,.078,.002),'black')
 box('GT_seat',(-.030,0,.039),(.047,.031,.018),'seat',.004)
 box('GT_seat_back',(-.049,0,.052),(.009,.032,.031),'seat',.003)
 tube('GT_roll_hoop',[(-.045,-.022,.042),(-.045,-.022,.068),(-.045,.022,.068),(-.045,.022,.042)],.0013,'black')
 # Recessed optical pockets follow the fender skin; lenses sit below the
 # surrounding painted surface and every emitter sits below its lens.
 for sign in [-1,1]:
  x0=.130;x1=.158;lens=[];housing=[]
  for i in range(15):
   x=x0+(x1-x0)*i/14;row=[];inside=[]
   for j in range(9):
    q=sign*(.58+.26*j/8);y=q*half(x);z=top(x,q);row.append((sculpt(x,q),y,z-.0006));inside.append((sculpt(x,q),y,z-.0030))
   lens.append(row);housing.append(inside)
  surface('GT_headlight_lens',lens,'lens');surface('GT_headlight_recess',housing,'black')
  for x in [.138,.149]:
   q=sign*.71;y=q*half(x);z=top(x,q);box('GT_headlight_optic',(sculpt(x,q),y,z-.0018),(.0045,.010,.001),'lamp',.0012)
  # Black pocket walls are recessed too; there is no raised rectangular plate.
  for edge in [[row[0]for row in lens],[row[-1]for row in lens],lens[0],lens[-1]]:
   surface('GT_headlight_pocket',[[v,(v[0],v[1],v[2]-.0025)]for v in edge],'black')
 # Recessed front intake, splitter and swept brake cooling inlets.
 box('GT_nose_intake',(NOSE-.004,0,.015),(.0015,.062,.010),'black',.0016)
 for sign in [-1,1]:box('GT_brake_duct',(NOSE-.009,sign*.057,.018),(.002,.020,.011),'black',.002)
 front=rows[-1];back=rows[0]
 for end,sign in [(front,1),(back,-1)]:
  v=[];f=[]
  for j in range(2,len(end)-3):
   a=end[j];b=end[j+1]
   if sign==1 and abs((a[1]+b[1])/2)<.032:
    n=len(v);v.extend([a,b,(b[0],b[1],.020),(a[0],a[1],.020)]);f.append((n,n+1,n+2,n+3));continue
   n=len(v);v.extend([a,b,(b[0],b[1],.010),(a[0],a[1],.010)]);f.append((n,n+1,n+2,n+3)if sign==1 else(n+3,n+2,n+1,n))
  mesh('GT_body',v,f,'paint')
 # A thin functional aerofoil, no stacked slabs or side armour.
 wingX=TAIL+.017;wingZ=.067 if index==2 else .064;wingWidth=.173
 for sign in [-1,1]:
  tube('GT_wing_mount',[(wingX+.008,sign*.044,.043),(wingX,sign*.044,wingZ-.002)],.0014,'black')
  box('GT_wing_endplate',(wingX,sign*(wingWidth/2),wingZ),(.028,.0012,.012),'paint',.0007)
 wing=[]
 for j in range(17):
  y=-wingWidth/2+wingWidth*j/16
  wing.append([(wingX+.014*math.cos(2*math.pi*i/20),y,wingZ+.0018*math.sin(2*math.pi*i/20)+.0008*math.cos(2*math.pi*i/20))for i in range(20)])
 surface('GT_rear_wing',wing,'black',True)
 for sign in [-1,1]:box('GT_tail_signature',(TAIL+.001,sign*.047,.034),(.0018,.048,.005),'red',.001)
 for y in [-.052,-.026,0,.026,.052]:box('GT_diffuser_fin',(TAIL+.010,y,.010),(.038,.0012,.011),'black',.0004)
 splitter=[]
 for x in [NOSE-.026,NOSE+.003]:splitter.append([(x,-.078,.009),(x,0,.0078),(x,.078,.009)])
 surface('GT_front_splitter',splitter,'black')
 if index==2:
  # Modern LM dorsal stabiliser is continuous from canopy to rear body.
  mesh('GT_dorsal_fin',[(-.153,0,.046),(-.045,0,.047),(-.045,0,.071),(-.132,0,.069)],[(0,1,2,3)],'paint',False)
 # Narrow the shared rolling chassis to real prototype proportions; preserve
 # wheelbase and tyre radius. All placements remain baked in CAR_GT local space.
 bpy.context.view_layer.update()
 for o in list(car.children_recursive):
  if o.type!='MESH':continue
  matrix=car.matrix_world.inverted()@o.matrix_world
  for v in o.data.vertices:
   point=matrix@v.co;point.y*=.86;v.co=point
  o.parent=car;o.matrix_basis=Matrix.Identity(4)
 # Validate local coordinates, finiteness and semantic uniqueness before staging.
 bpy.context.view_layer.update();join_semantic(car)
 body=bpy.data.objects.get('GT_body');bm=bmesh.new();bm.from_mesh(body.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.000002);bm.to_mesh(body.data);bm.free()
 bpy.context.view_layer.objects.active=body;bevel=body.modifiers.new('Rolled nose and tail corners','BEVEL');bevel.width=.0015;bevel.segments=3;bevel.limit_method='ANGLE';bevel.angle_limit=.5;bpy.ops.object.modifier_apply(modifier=bevel.name)
 for o in car.children_recursive:
  if o.type!='MESH':continue
  # Bevel clamping can leave microscopic zero-area caps; remove those before
  # export, retaining every visible optical/arch surface and smooth normal.
  bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-8);bmesh.ops.triangulate(bm,faces=list(bm.faces))
  tiny=[f for f in bm.faces if f.calc_area()<=6e-13]
  if tiny:bmesh.ops.delete(bm,geom=tiny,context='FACES_ONLY')
  loose=[v for v in bm.verts if not v.link_faces]
  if loose:bmesh.ops.delete(bm,geom=loose,context='VERTS')
  bm.to_mesh(o.data);bm.free()
  assert all(math.isfinite(v)for p in o.data.vertices for v in p.co)
 bounds=[car.matrix_world.inverted()@o.matrix_world@Vector(c)for o in car.children_recursive if o.type=='MESH'for c in o.bound_box]
 extent=[max(v[i]for v in bounds)-min(v[i]for v in bounds)for i in range(3)]
 master=OUT/'fleet50'/f'fleet-{index}-master.blend';master.parent.mkdir(exist_ok=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(master))
 metrics=export_checked(car,OUT/f'fleet-{index}.glb');metrics.update({'chassis':index,'extent':extent,'source':'Original Blender continuous surface sculpture; retained fleet49 rolling hardware','masters':str(master),'meshCount':sum(o.type=='MESH'for o in car.children_recursive)})
 results.append(metrics)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/f'fleet-{index}.glb'))
 assert bpy.data.objects.get('CAR_GT')and bpy.data.objects.get('GT_body')and bpy.data.objects.get('GT_roof')and bpy.data.objects.get('GT_tyre')
 print('PROTOTYPE50_REIMPORT_OK',index,metrics,flush=True)
(OUT/'prototypes.json').write_text(json.dumps(results,indent=2))
