"""Distinct seven-car professional fleet50 variants, with smooth deformations shared
by shell, glazing, trim and cockpit. Wheelbase and actual lateral wheel spacing stay
unchanged. No old body shell is copied from release49.
"""
import bpy,math,sys,json
from pathlib import Path
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet50_common import join_semantic
OUT=Path('/tmp/slot08-fleet50-variants');OUT.mkdir(exist_ok=True)
PLANS={0:'concept',1:'concept',3:'mori',4:'professional',5:'concept',6:'professional',8:'mori'}
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def shape(v,id,name):
 x,y,z=v;wheel=name.startswith(('GT_tyre','GT_wheel_spoke','GT_alloy','GT_brake_caliper'))
 if id==1 and not wheel:
  cabin=smooth(.033,.065,z)*(1-smooth(.050,.092,x))
  x-=.020*cabin*(1-smooth(-.065,.005,x));z+=.018*cabin
 elif id==5 and not wheel:
  z-=.009*smooth(.040,.075,z)
  if x<-.122:x-=.026*smooth(-.122,-.158,x)
 elif id==3:
  if wheel:
   # Wheels and their brake assemblies move together; tyre radius adds 2mm.
   hx,hz,r=HUBS[(x>0,y>0)];ratio=(r+.001)/r;x=hx+(x-hx)*ratio;z=hz+.001+(z-hz)*ratio
  else:
   cabin=smooth(.030,.064,z)*(1-smooth(.045,.080,x))
   x-=.005*cabin*(1-smooth(-.065,.01,x));z+=.007*cabin+.002
   # Nose/rear extremities become compact rally overhangs without moving the arches.
   if x<-.123:x+=.014*smooth(-.123,-.150,x)
   if x>.125:x-=.010*smooth(.125,.151,x)
 if id in [3,8]and not wheel and name.startswith('GT_body')and abs(y)>.045:
  # The raised body must keep a true opening around the measured larger tyre;
  # translating the original arch alone pinches its lower rear quadrant.
  for sx in [False,True]:
   hx,hz,r=HUBS[(sx,y>0)]
   if id==3:hz+=.001;r+=.001
   radial=math.hypot(x-hx,z-hz)
   if r*.62<radial<r+.00085:
    factor=(r+.00085)/radial;x=hx+(x-hx)*factor;z=hz+(z-hz)*factor
 return Vector((x,y,z))
def deform(o,id):
 if id not in [1,3,5,8]:return
 verts=[v.co.copy()for v in o.data.vertices];new=[shape(v,id,o.name)for v in verts]
 normals=[n.vector.copy()for n in o.data.corner_normals];jac={};eps=.00001
 for i,v in enumerate(verts):
  cols=[]
  for ax in range(3):
   step=Vector((0,0,0));step[ax]=eps;cols.append((shape(v+step,id,o.name)-shape(v-step,id,o.name))/(2*eps))
  mat=Matrix(cols).transposed();jac[i]=mat.inverted_safe().transposed()
 for v,p in zip(o.data.vertices,new):v.co=p
 o.data.update();o.data.normals_split_custom_set([(jac[l.vertex_index]@n).normalized()for l,n in zip(o.data.loops,normals)])
def material(name,color,rough=.3,metal=.08):
 m=bpy.data.materials.get(name)
 if not m:m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
def mesh(name,verts,faces,mat,root):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 if name in ['GT_roof','GT_glazing']:
  fixed=[]
  for p in m.polygons:
   indices=tuple(p.vertices);out=p.center-Vector((0,0,.055))
   fixed.append(tuple(reversed(indices))if p.normal.dot(out)<0 else indices)
  m.clear_geometry();m.from_pydata(verts,[],fixed);m.update()
 for p in m.polygons:p.use_smooth=True
 m.materials.append(mat);o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.parent=root;return o
def grid(name,rows,mat,root):
 n=len(rows[0]);f=[]
 for i in range(len(rows)-1):
  for j in range(n-1):a=i*n+j;f.append((a,a+1,a+n+1,a+n))
 return mesh(name,[v for r in rows for v in r],f,mat,root)
def tube(name,points,r,mat,root):
 rows=[]
 for i,p in enumerate(points):
  d=(Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])).normalized();a=d.cross(Vector((0,0,1)))
  if a.length<.05:a=d.cross(Vector((1,0,0)))
  a.normalize();b=d.cross(a);rows.append([Vector(p)+r*(a*math.cos(j*2*math.pi/10)+b*math.sin(j*2*math.pi/10))for j in range(11)])
 return grid(name,rows,mat,root)
def closed458(root):
 paint=bpy.data.materials['MAT_lime_enamel'];glass=bpy.data.materials['MAT_smoked_glass'];trim=material('MAT_roof_seal',(.012,.017,.022),.42)
 # Roof edges match the real windshield upper corners. Rear glass ends on the engine deck.
 def roof(x,t):
  q=(x+.051)/.082;w=.031+.006*q;z=.078+.007*math.sin(q*math.pi*.65)-.0018*t*t
  return (x,t*w,z)
 rows=[[roof(-.051+.082*i/32,-1+2*j/20)for j in range(21)]for i in range(33)];grid('GT_roof',rows,paint,root)
 back=[]
 for i in range(19):
  t=i/18;x=-.080+.029*t;w=.040-.009*t;z=.058+.020*t+.002*math.sin(math.pi*t)
  back.append([(x,(-1+2*j/20)*w,z-.0018*(-1+2*j/20)**2)for j in range(21)])
 grid('GT_glazing',back,glass,root)
 for sign in [-1,1]:
  tube('GT_roof_pillar',[roof(-.051+.082*i/24,sign)for i in range(25)],.00125,paint,root)
  rows=[]
  for i in range(33):
   t=i/32;x=-.051+.117*t
   if x<=.031:top=Vector(roof(x,sign))
   else:top=Vector((x,sign*(.037+(.050-.037)*(x-.031)/.035),.083-.021*(x-.031)/.035))
   bottom=Vector((x,sign*(.047+.004*t),.048+.004*t));rows.append([bottom.lerp(top,j/8)for j in range(9)])
  grid('GT_glazing',rows,glass,root)
  tube('GT_roof_pillar',[rows[0][j]for j in range(9)],.0014,paint,root)
  tube('GT_window_seal',[row[0]for row in rows],.0006,trim,root)
def wing(root,x,z,width):
 carbon=material('MAT_carbon',(.015,.021,.029),.29,.1);paint=bpy.data.materials['MAT_lime_enamel']
 from mathutils.bvhtree import BVHTree
 verts=[];faces=[]
 for o in root.children_recursive:
  if o.type=='MESH'and o.name.lower().startswith('gt_body'):
   off=len(verts);verts.extend([o.matrix_world@v.co for v in o.data.vertices]);faces.extend([tuple(off+j for j in p.vertices)for p in o.data.polygons])
 tree=BVHTree.FromPolygons(verts,faces);feet=[]
 for y in [-width*.28,width*.28]:
  loc=None
  for dx in [.011,.014,.017,.020,.023,.026,.030,.035]:
   loc,_,_,_=tree.ray_cast(Vector((x+dx,y,.3)),Vector((0,0,-1)))
   if loc is not None:break
  if loc is None:raise RuntimeError(f'Wing mounting point {x},{y} has no body beneath it')
  feet.append(loc);z=max(z,loc.z+.014)
 rows=[]
 for i in range(5):
  y=-width/2+width*i/4;rows.append([(x+.013*math.cos(a),y,z+.0022*math.sin(a))for a in [j*2*math.pi/20 for j in range(21)]])
 grid('GT_wing',rows,carbon,root)
 for foot in feet:
  tube('GT_wing_stay',[tuple(foot),(x,foot.y,z-.001)],.0012,carbon,root)
 for y in [-width/2,width/2]:
  mesh('GT_wing_endplate',[(x-.016,y,z-.004),(x+.014,y,z-.004),(x+.012,y,z+.004),(x-.014,y,z+.005)],[(0,1,2,3)],paint,root)
ids=list(map(int,sys.argv[sys.argv.index('--')+1:]))if '--'in sys.argv else list(PLANS)
for id in ids:
 source=PLANS[id];bpy.ops.wm.open_mainfile(filepath=f'/tmp/slot08-fleet50-{source}/fleet50/fleet-0-master.blend');root=bpy.data.objects['CAR_GT'];root['chassisId']=id;root['prototypeOnly']=False;root['fleetRevision']=50
 if source=='professional'and bpy.data.objects.get('GT_roof'):bpy.data.objects['GT_roof'].name='GT_body';join_semantic(root)
 HUBS={}
 tyre=bpy.data.objects['GT_tyre']
 for sx in [False,True]:
  for sy in [False,True]:
   vs=[v.co for v in tyre.data.vertices if (v.co.x>0)==sx and(v.co.y>0)==sy]
   lo=[min(v[k]for v in vs)for k in range(3)];hi=[max(v[k]for v in vs)for k in range(3)]
   HUBS[(sx,sy)]=((lo[0]+hi[0])/2,(lo[2]+hi[2])/2,(hi[2]-lo[2])/2)
 for o in list(root.children_recursive):
  if o.type=='MESH':deform(o,id)
 if id==4:closed458(root)
 if id==5:wing(root,-.147,.071,.142)
 if id==1:wing(root,-.123,.067,.135)
 if id==3:
  wing(root,-.112,.065,.132)
  carbon=material('MAT_carbon',(.015,.021,.029),.29,.1);lens=material('MAT_optical_lens',(.56,.64,.71),.15,.18)
  for y in [-.019,0,.019]:
   x=.145;z=.022
   rows=[]
   for xx,r in [(x-.008,.0052),(x-.001,.0057),(x,.0053)]:rows.append([(xx,y+r*math.cos(j*2*math.pi/24),z+r*math.sin(j*2*math.pi/24))for j in range(25)])
   grid('GT_rally_projector_housing',rows,carbon,root)
   vv=[(x+.0001,y,z)]+[(x+.0001,y+.0046*math.cos(j*2*math.pi/24),z+.0046*math.sin(j*2*math.pi/24))for j in range(24)]
   mesh('GT_headlight_lens',vv,[(0,j+1,(j+1)%24+1)for j in range(24)],lens,root)
 join_semantic(root);bpy.context.view_layer.update();folder=OUT/'fleet50';folder.mkdir(exist_ok=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(folder/f'fleet-{id}-master.blend'))
 print('VARIANT50_MASTER',id,source,flush=True)
