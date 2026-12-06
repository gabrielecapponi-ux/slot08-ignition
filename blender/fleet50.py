"""Fleet50 GT design gate. New continuous body/cabin surfaces; retained homologated chassis.
The current prototype is original geometry, not an external vehicle model.
Run: blender -b -P blender/fleet50.py -- staging_directory
"""
import bpy,bmesh,math,sys,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=True)
WHEELS=[-.091,.096]

def curve(x,keys):
 """C1 cubic Hermite: real continuous slopes, no zero-tangent lumpy station bands."""
 if x<=keys[0][0]:return keys[0][1]
 if x>=keys[-1][0]:return keys[-1][1]
 for i in range(len(keys)-1):
  a,y=keys[i];b,z=keys[i+1]
  if x<=b:
   m0=(z-keys[max(0,i-1)][1])/(b-keys[max(0,i-1)][0])
   m1=(keys[min(len(keys)-1,i+2)][1]-y)/(keys[min(len(keys)-1,i+2)][0]-a)
   t=(x-a)/(b-a);return (2*t**3-3*t*t+1)*y+(t**3-2*t*t+t)*(b-a)*m0+(-2*t**3+3*t*t)*z+(t**3-t*t)*(b-a)*m1

def make(name,verts,faces,material,smooth=True):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-8);bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-9);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh);bm.free()
 for p in mesh.polygons:p.use_smooth=smooth
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);obj.parent=car;obj.data.materials.append(M[material]);return obj

def surface(name,rows,material,closed=False,smooth=True,skip=None):
 n=len(rows[0]);v=[p for row in rows for p in row];f=[]
 for i in range(len(rows)-1):
  for j in range(n if closed else n-1):
   if skip and skip(i,j):continue
   a=i*n+j;b=i*n+(j+1)%n;f.append((a,b,b+n,a+n))
 return make(name,v,f,material,smooth)

def tube(name,points,r,material,n=8):
 rows=[]
 for i,p in enumerate(points):
  d=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])).normalized();side=d.cross(Vector((0,0,1)))
  if side.length<.05:side=d.cross(Vector((1,0,0)))
  side.normalize();up=d.cross(side)
  rows.append([Vector(p)+r*(side*math.cos(j*2*math.pi/n)+up*math.sin(j*2*math.pi/n))for j in range(n)])
 return surface(name,rows,material,True)

def box(name,center,size,material,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center);o=bpy.context.object;o.name=name;o.parent=car;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(M[material])
 if bevel:
  m=o.modifiers.new('Manufactured edge radius','BEVEL');m.width=bevel;m.segments=3;bpy.ops.object.modifier_apply(modifier=m.name)
 return o

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/fleet-0.glb'))
car=bpy.data.objects.get('CAR_GT');assert car
# Preserve the proven rolling chassis and its matching mechanical mount coordinates.
keep=('GT_tyre','GT_alloy','GT_wheel_spoke','GT_brake_caliper','GT_axle','GT_chassis_pan','GT_guide')
for o in list(car.children_recursive):
 if o.type=='MESH' and not o.name.startswith(keep):bpy.data.objects.remove(o,do_unlink=True)
car['fleetRevision']=50;car['design']='New GT50 continuous shell';car['prototypeOnly']=True
M={}
for key,name in {'paint':'MAT_lime_enamel','glass':'MAT_smoked_glass','black':'MAT_carbon','alloy':'MAT_forged_aluminium','lamp':'MAT_headlamp','red':'MAT_tail_lens','grille':'MAT_recessed_grille','lens':'MAT_optical_lens','trim':'MAT_anthracite','seat':'MAT_seat'}.items():
 M[key]=bpy.data.materials.get(name)
 if M[key] is None:
  M[key]=bpy.data.materials.new(name);M[key].use_nodes=True
for key,col,metal,rough in [('paint',(.06,.22,.62,1),.08,.24),('glass',(.014,.022,.03,1),.10,.14),('alloy',(.57,.61,.64,1),.90,.27),('black',(.012,.016,.02,1),.12,.36),('lens',(.10,.18,.23,1),.12,.12)]:
 p=M[key].node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=col;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if key in ['paint','glass','lens']:p.inputs['Coat Weight'].default_value=.9;p.inputs['Coat Roughness'].default_value=.11
 if key=='glass':p.inputs['Alpha'].default_value=.88
 if key=='lens':p.inputs['Alpha'].default_value=.40
# A coherent outer silhouette: long low nose, cabin set aft, restrained rear haunches.
TAIL=-.174;NOSE=.181
WIDTH=[(TAIL,.068),(-.154,.080),(-.119,.0865),(-.091,.0875),(-.047,.078),(.007,.0755),(.055,.080),(.096,.086),(.137,.080),(.164,.069),(NOSE,.052)]
DECK=[(TAIL,.041),(-.149,.049),(-.112,.055),(-.071,.054),(-.028,.051),(.028,.046),(.074,.042),(.120,.038),(.156,.032),(NOSE,.025)]
SHOULDER=[(TAIL,.039),(-.149,.050),(-.091,.0575),(-.046,.050),(.016,.0475),(.055,.051),(.096,.057),(.137,.045),(.164,.032),(NOSE,.024)]
def half(x):return curve(x,WIDTH)
def arch(x):
 values=[.012]
 for ax in WHEELS:
  if abs(x-ax)<.0283:values.append(.026+math.sqrt(max(0,.0283**2-(x-ax)**2)))
 return max(values)
def sculptX(x,q):
 front=max(0,min(1,(x-.130)/(NOSE-.130)));rear=max(0,min(1,(-.140-x)/(-.140-TAIL)))
 return x-.021*abs(q)**3*front**2+.010*abs(q)**3*rear**2
def top(x,q):
 u=abs(q);h=curve(x,DECK);s=max(curve(x,SHOULDER),arch(x)+.0023)
 crest=h+(s-h)*(u*u*(3-2*u))+.0015*math.sin(math.pi*u)
 if arch(x)>.018:
  y=u*half(x);blend=max(0,min(1,(y-.058)/.008));blend=blend*blend*(3-2*blend)
  crest+=max(0,arch(x)+.0023-crest)*blend
 return crest
xs=sorted(set([round(TAIL+(NOSE-TAIL)*i/110,8)for i in range(111)]+[round(ax+.0283*math.cos(j*math.pi/28),8)for ax in WHEELS for j in range(29)]+[-.101,-.095,-.070,-.012,.045,.137,.166]))
qs=[-1,-.94,-.88,-.80,-.70,-.60,-.52,-.40,-.28,-.14,0,.14,.28,.40,.52,.60,.70,.80,.88,.94,1]
rows=[]
for x in xs:
 w=half(x);bottom=arch(x);crest=top(x,1)
 sx=sculptX(x,1);waist=.975 if bottom<.020 else .997
 left=[(sx,-w*.962,bottom),(sx,-w*waist,bottom+(crest-bottom)*.24),(sx,-w*1.001,bottom+(crest-bottom)*.66)]
 right=[(sx,w*1.001,bottom+(crest-bottom)*.66),(sx,w*waist,bottom+(crest-bottom)*.24),(sx,w*.962,bottom)]
 rows.append(left+[(sculptX(x,q),q*w,top(x,q))for q in qs]+right)
def omit(i,j):
 x=(xs[i]+xs[i+1])*.5
 if 3<=j<3+len(qs)-1:
  q=(qs[j-3]+qs[j-2])*.5
  if -.095<x<.045 and abs(q)<.60:return True
  if .137<x<.166 and .52<abs(q)<.88:return True
 return False
body=surface('GT_body',rows,'paint',skip=omit)
# A thin rolled arch lip is part of the fender; there are no black bumpers or raised quarter panels.
for ax in WHEELS:
 for sign in [-1,1]:
  arc=[];liner=[]
  for i in range(45):
   a=i*math.pi/44;x=ax+.0283*math.cos(a);z=.026+.0283*math.sin(a);w=half(x)
   arc.append([(x,sign*w*.984,z),(x,sign*(w-.0013),z-.00015)])
   liner.append([(x,sign*y,z-.00005)for y in [w-.0013,.060]])
  surface('GT_body_arch_return',arc,'paint');surface('GT_wheelwell_liner',liner,'black')
# Deliberate, unbroken cabin: gently crowned roof, sloped front/rear glass, flat side glass.
CABHEIGHT=[(-.101,.054),(-.086,.066),(-.064,.0795),(-.038,.0825),(-.012,.0815),(.010,.071),(.045,.047)]
CABWIDTH=[(-.101,.048),(-.065,.054),(-.012,.056),(.045,.056)]
def cab(x,t):
 w=curve(x,CABWIDTH);belt=top(x,w/half(x))+.0003;crest=curve(x,CABHEIGHT);u=abs(t)
 # Cross section explicitly turns at the roof rail; glass is no longer a vertical bubble.
 if u<=.68:
  y=u*w*.80/.68;z=crest-.0017*(u/.68)**2
 else:
  v=(u-.68)/.32;y=w*(.80+.20*v);z=(crest-.0017)*(1-v)+belt*v
 return (x,math.copysign(y,t),z)
cx=sorted(set([-.101+i*.146/58 for i in range(59)]+[-.065,-.012]));ct=[-1,-.92,-.84,-.76,-.68,-.51,-.34,-.17,0,.17,.34,.51,.68,.76,.84,.92,1]
roofv=[];rooff=[];glassv=[];glassf=[]
for i in range(len(cx)-1):
 for j in range(len(ct)-1):
  midx=(cx[i]+cx[i+1])*.5;midt=(ct[j]+ct[j+1])*.5
  vertices,faces=(roofv,rooff)if -.065<=midx<=-.012 and abs(midt)<.68 else (glassv,glassf)
  start=len(vertices);vertices.extend([cab(cx[i],ct[j]),cab(cx[i+1],ct[j]),cab(cx[i+1],ct[j+1]),cab(cx[i],ct[j+1])]);faces.append((start,start+1,start+2,start+3))
make('GT_roof',roofv,rooff,'paint');make('GT_glazing',glassv,glassf,'glass')
for sign in [-1,1]:
 tube('GT_roof_pillar',[cab(x,sign*.68)for x in cx],.00115,'paint',8)
 tube('GT_window_seal',[cab(x,sign)for x in cx],.00055,'black',6)
 for x in [-.065,-.012]:tube('GT_roof_pillar',[cab(x,sign*t)for t in [.68,.76,.84,.92,1]],.00155,'paint',8)
 # Door shut lines and flush latch stay within the painted skin.
 points=[(-.060,1,.047),(-.054,1,.018),(.035,1,.016),(.042,1,.042)]
 tube('GT_door_seam',[(x,sign*half(x)*1.002,z)for x,_,z in points],.00032,'black',6)
 tube('GT_door_latch',[(-.045,sign*half(-.045)*1.003,.045),(-.034,sign*half(-.034)*1.003,.045)],.00075,'alloy')
 tube('GT_mirror_stalk',[(.023,sign*.064,.051),(.028,sign*.081,.055)],.0010,'black')
 box('GT_mirror',(.030,sign*.085,.056),(.014,.009,.005),'paint',.002)
# Internal tub/seats visible through the glazing, below rather than across its surface.
box('GT_cockpit_floor',(-.024,0,.035),(.138,.109,.002),'black')
for sign in [-1,1]:
 box('GT_seat',(-.045,sign*.025,.043),(.043,.027,.014),'seat',.004)
 box('GT_seat_back',(-.063,sign*.025,.055),(.009,.028,.032),'seat',.003)
box('GT_dashboard',(.027,0,.047),(.017,.103,.012),'black',.003)
# Integrated rounded headlamp apertures: lens, internal reflector and perimeter light.
for sign in [-1,1]:
 lx=[.137+i*.029/12 for i in range(13)];qt=[.52+i*.36/8 for i in range(9)]
 def lampInside(i,j):return abs(((i+.5)/12-.5)*2)**5+abs(((j+.5)/8-.5)*2)**5<1
 def lampRows(dz):return [[(sculptX(x,q),sign*q*half(x),top(x,q)+dz)for q in qt]for x in lx]
 surface('GT_body_lamp_corner',lampRows(0),'paint',skip=lambda i,j:lampInside(i,j))
 surface('GT_headlight_housing',lampRows(-.0006),'grille',skip=lambda i,j:not lampInside(i,j))
 surface('GT_headlight_lens',lampRows(.00015),'lens',skip=lambda i,j:not lampInside(i,j))
 for q in [.60,.77]:
  tube('GT_LED_signature',[(sculptX(x,q),sign*q*half(x),top(x,q)-.00015)for x in [.141+i*.020/12 for i in range(13)]],.00065,'lamp',6)
# Curved bumper surfaces close the shell; the cooling mouth is recessed within it.
for x,sg in [(NOSE,1),(TAIL,-1)]:
 w=half(x);ts=[0,.12,.25,.72,.90,1]
 rows=[]
 for q in qs:
  topz=top(x,q);row=[]
  for t in ts:
   xx=sculptX(x,q)-sg*.0035*math.sin(math.pi*t)*(1-abs(q)**4)
   row.append((xx,q*w,(.012+(topz-.012)*t)))
  rows.append(row)
 surface('GT_body_fascia',rows,'paint',skip=lambda i,j:sg>0 and abs((qs[i]+qs[i+1])*.5)<.80 and j in [1,2,3])
 if sg>0:
  surface('GT_front_grille',rows,'grille',skip=lambda i,j:not(abs((qs[i]+qs[i+1])*.5)<.80 and j in [1,2,3]))
  for t in [.32,.55,.72]:
   tube('GT_intake_mesh',[(sculptX(x,q)-.0035*math.sin(math.pi*t)*(1-abs(q)**4)+.0001,q*w,.012+(top(x,q)-.012)*t)for q in [-.76+i*1.52/32 for i in range(33)]],.00035,'black',6)
# Slim front splitter and usable rear diffuser, constrained to nose/tail only.
surface('GT_splitter',[[ (sculptX(x,q)+.002,y,z)for x,z in [(NOSE-.025,.011),(NOSE+.001,.010),(NOSE+.001,.012),(NOSE-.025,.013)]]for q,y in [(q,q*.058)for q in [-1,-.8,-.4,0,.4,.8,1]]],'black',True,False)
surface('GT_diffuser_floor',[[(-.176,y,.018),(-.132,y,.010)]for y in [-.069,.069]],'black')
for y in [-.054,-.027,0,.027,.054]:
 make('GT_diffuser_fin',[(-.174,y,.016),(-.132,y,.010),(-.132,y,.006),(-.178,y,.008)],[(0,1,2,3)],'black',False)
for sign in [-1,1]:
 tube('GT_tail_signature',[(TAIL-.0005,sign*y,.037+ .003*y/.065)for y in [.012,.025,.040,.055,.065]],.0011,'red')
 tube('GT_wing_stay',[(-.126,sign*.043,.053),(-.133,sign*.043,.071)],.0017,'black')
profile=[(-.164,.074),(-.155,.076),(-.137,.075),(-.132,.073),(-.141,.0718),(-.159,.072)]
surface('GT_rear_wing',[[ (x,y,z+.001*(abs(y)/.087)**2)for x,z in profile]for y in [-.087,-.065,0,.065,.087]],'black',True)
for sign in [-1,1]:
 make('GT_wing_endplate',[(-.166,sign*.087,.069),(-.166,sign*.087,.079),(-.132,sign*.087,.078),(-.131,sign*.087,.069)],[(0,1,2,3)],'black',False)
for o in car.children_recursive:
 if o.type=='MESH':
  for p in o.data.polygons:
   if p.area<1e-14:pass
bpy.context.view_layer.update()
master=OUT/'fleet50';master.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(master/'fleet-0-master.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'fleet-0.glb'),export_format='GLB',export_extras=True,export_animations=False)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'fleet-0.glb'))
car=bpy.data.objects.get('CAR_GT');assert car and car.get('fleetRevision')==50
assert bpy.data.objects.get('GT_body') and bpy.data.objects.get('GT_roof') and bpy.data.objects.get('GT_glazing')
tri=sum(len(o.data.polygons)for o in car.children_recursive if o.type=='MESH')
print('GT50_REIMPORTED',tri,flush=True)
