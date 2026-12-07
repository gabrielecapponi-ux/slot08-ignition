"""Original metric scenery authored in Blender; selected world only is exported.
Usage: blender -b --threads 2 -P blender/worlds51_assets.py -- playroom [--preview]
All construction is local and deterministic. No downloaded meshes or add-ons.
"""
import bpy,math,random,json,gzip,hashlib,sys,os
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/worlds51';OUT.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:]if '--'in sys.argv else ['playroom']
THEME=args[0];random.seed(5108);bpy.ops.wm.read_factory_settings(use_empty=True)
current=None;roots=[];M={};materials={}
COLORS={'wood':'bc956b','darkwood':'64432c','white':'e4e6df','cream':'eee1c5','navy':'234b75','blue':'367da5','red':'cb4d3b','yellow':'e9b64d','green':'417f5b','mint':'85b4ab','orange':'d7873e','black':'202832','grey':'89929b','metal':'abb7bd','rubber':'24292b','leaf':'4a793c','terra':'ad6548','sand':'c9b991','coral':'cc685d','pink':'dba0ad','gold':'b6974f','glass':'385a6e','plaster':'d8d1bd'}
FINISH={'wood':(.55,0),'fabric':(.93,0),'plastic':(.31,0),'metal':(.29,.83),'rubber':(.84,0),'ceramic':(.78,0),'leaf':(.67,0),'glass':(.16,.18),'screen':(.26,.06),'acrylic':(.11,0)}
def linear(h):
 c=[int(h[i:i+2],16)/255 for i in [0,2,4]];return tuple(v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c)+(1,)
def mat(color,finish='plastic'):
 key=color+'_'+finish
 if key in M:return M[key]
 m=bpy.data.materials.new('W51 '+key);m.use_nodes=True;m.diffuse_color=linear(COLORS.get(color,color));p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Roughness'].default_value=FINISH[finish][0];p.inputs['Metallic'].default_value=FINISH[finish][1]
 if finish=='plastic':p.inputs['Coat Weight'].default_value=.22;p.inputs['Coat Roughness'].default_value=.18
 m['finish51']=finish;M[key]=m;return m

def prop(name,category='detail'):
 global current
 current=bpy.data.objects.new('W51_'+name,None);current['category']=category;bpy.context.collection.objects.link(current);roots.append(current);return current

def finish(o,color,kind='plastic',smooth=True):
 o.parent=current;o.data.materials.append(mat(color,kind));
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=smooth
 return o

def mesh(name,v,f,color,kind='plastic',smooth=True):
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return finish(o,color,kind,smooth)

def box(p,s,color,kind='plastic',bevel=.012,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.scale=s;o.rotation_euler.z=rot;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  b=o.modifiers.new('Physical rounded edges','BEVEL');b.width=min(bevel,min(s)*.22);b.segments=2;bpy.ops.object.modifier_apply(modifier=b.name)
  b=o.modifiers.new('Corner normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=b.name)
 return finish(o,color,kind)

def sphere(p,s,color,kind='plastic',n=20,rings=12):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=rings,location=p);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,color,kind)

def tube(a,b,r,color,kind='metal',n=12,r2=None):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)*.5);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return finish(o,color,kind)

def ring(p,r,thick,color,kind='metal',rotation=(0,0,0),n=28):
 bpy.ops.mesh.primitive_torus_add(major_segments=n,minor_segments=6,location=p,major_radius=r,minor_radius=thick,rotation=rotation);return finish(bpy.context.object,color,kind)

def curve(points,r,color,kind='metal',steps=2):
 c=bpy.data.curves.new('Bent profile','CURVE');c.dimensions='3D';c.resolution_u=steps;c.bevel_depth=r;c.bevel_resolution=1;s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
 for p,v in zip(s.bezier_points,points):p.co=v;p.handle_left_type=p.handle_right_type='AUTO'
 o=bpy.data.objects.new('Continuous curved profile',c);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return finish(o,color,kind)

def lathe(p,profile,color,kind='ceramic',n=28):
 x,y,z=p;v=[(x+r*math.cos(j*math.tau/n),y+r*math.sin(j*math.tau/n),z+h)for h,r in profile for j in range(n)];f=[]
 for k in range(len(profile)-1):
  for j in range(n):a=k*n+j;b=k*n+(j+1)%n;f.append((a,b,b+n,a+n))
 return mesh('Turned profile',v,f,color,kind)

def cloth(p,s,color,pattern='quilt',nx=24,ny=18):
 x,y,z=p;w,d,h=s;v=[];f=[]
 for j in range(ny+1):
  for i in range(nx+1):
   u=i/nx;vv=j/ny;fold=(math.sin(u*math.pi*5+.6*math.sin(vv*7))*.010+math.sin(vv*math.pi*7)*.006)
   edge=math.sin(math.pi*u)*math.sin(math.pi*vv)
   height= h*edge+fold*(.3+.7*edge)
   if pattern=='quilt':height+=.006*math.cos(u*math.pi*16)*math.cos(vv*math.pi*14)
   v.append((x+(u-.5)*w,y+(vv-.5)*d,z+height))
 for j in range(ny):
  for i in range(nx):a=j*(nx+1)+i;f.append((a,a+1,a+nx+2,a+nx+1))
 o=mesh('Draped '+pattern,v,f,color,'fabric');m=o.modifiers.new('Fabric edge thickness','SOLIDIFY');m.thickness=.008;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name);return o

def pillow(p,s,color):
 x,y,z=p;w,d,h=s;v=[];f=[];n=20;m=14
 for side in [-1,1]:
  for j in range(m+1):
   for i in range(n+1):
    u=i/n;vv=j/m;roundness=(math.sin(math.pi*u)*math.sin(math.pi*vv))**.45
    v.append((x+(u-.5)*w,y+(vv-.5)*d,z+side*h*.5*roundness+.003*math.sin(u*30)*roundness))
 step=(n+1)*(m+1)
 for side in range(2):
  for j in range(m):
   for i in range(n):a=side*step+j*(n+1)+i;f.append((a,a+1,a+n+2,a+n+1)if side else(a,a+n+1,a+n+2,a+1))
 return mesh('Soft sewn cushion',v,f,color,'fabric')

def leaf(a,b,width,color='leaf'):
 a,b=Vector(a),Vector(b);d=b-a;u=d.cross(Vector((0,0,1)));u.normalize();u*=width;mid=a+d*.5
 return mesh('Curved leaf',[a,mid+u,mid+Vector((0,0,.026)),b,mid-u],[(0,1,2),(1,3,2),(3,4,2),(4,0,2)],color,'leaf')

def plant(p=(0,0,0),scale=1,flowers=False):
 x,y,z=p
 lathe(p,[(0,.13*scale),(.02*scale,.15*scale),(.28*scale,.20*scale),(.31*scale,.22*scale),(.34*scale,.22*scale),(.34*scale,.18*scale),(.29*scale,.18*scale)],'terra')
 tube((x,y,z+.285*scale),(x,y,z+.295*scale),.18*scale,'darkwood','ceramic',24)
 for i in range(12):
  a=i*2.399;tip=Vector((x+math.cos(a)*(.16+.04*(i%3))*scale,y+math.sin(a)*(.16+.04*(i%3))*scale,z+(.48+(i%4)*.11)*scale));base=Vector((x,y,z+.29*scale));curve([base,base.lerp(tip,.5)+Vector((0,0,.10*scale)),tip],.006*scale,'leaf','leaf');leaf(base.lerp(tip,.2),tip,.065*scale)
  if flowers and i%2:
   for q in range(6):t=q*math.tau/6;sphere(tip+Vector((math.cos(t)*.028*scale,math.sin(t)*.028*scale,0)),(.022*scale,.022*scale,.010*scale),'pink','fabric',10,6)
   sphere(tip,(.015*scale,.015*scale,.017*scale),'yellow','fabric',10,6)

def book(p=(0,0,0),s=(.12,.19,.25),color='blue',angle=0):
 x,y,z=p;w,d,h=s
 box((x,y,z+h/2),(w-.012,d-.008,h-.018),'cream','ceramic',.003,angle)
 for xx in [-w/2,w/2]:box((x+xx,y,z+h/2),(.009,d+.005,h),color,'fabric',.002,angle)
 box((x,y-d/2,z+h/2),(w+.008,.012,h),color,'fabric',.003,angle)
 for zz in [.16,.72]:box((x,y-d/2-.008,z+h*zz),(w*.7,.002,.006),'cream','plastic',.001)

def bolt(p,r=.007,color='metal'):sphere(p,(r,r,r*.45),color,'metal',10,6)

def label(text,p,size,color='cream',rot=(math.pi/2,0,0)):
 c=bpy.data.curves.new('Original label','FONT');c.body=text;c.size=size;c.align_x='CENTER';c.extrude=.0006;c.resolution_u=2;o=bpy.data.objects.new('Label '+text,c);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=rot;bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return finish(o,color,'plastic')

def playroom():
 prop('bed','hero')
 for x in [-.53,.53]:
  for y in [-.94,.94]:box((x,y,.17),(.09,.09,.34),'wood','wood',.018)
 for y in [-1.0,1.0]:box((0,y,.49),(1.2,.06,.65 if y==1 else .27),'wood','wood',.025)
 for x in [-.56,.56]:box((x,0,.32),(.07,1.97,.16),'wood','wood')
 box((0,0,.38),(1.10,1.93,.16),'cream','fabric',.055)
 cloth((0,-.17,.476),(1.12,1.60,.075),'blue')
 for x in [-.52,.52]:cloth((x,-.21,.43),(.12,1.6,.025),'navy',nx=4,ny=18)
 pillow((0,.69,.52),(.92,.44,.17),'white');pillow((.22,.55,.61),(.38,.34,.15),'yellow')
 prop('desk','hero')
 box((0,0,.77),(1.43,.68,.055),'wood','wood',.025)
 for x in [-.64,.64]:
  for y in [-.25,.25]:box((x,y,.38),(.055,.055,.76),'white','metal',.007)
 box((.43,.01,.57),(.36,.57,.34),'white','plastic',.014)
 for z in [.49,.65]:box((.43,-.29,z),(.34,.025,.14),'white','plastic',.007);tube((.36,-.31,z+.015),(.50,-.31,z+.015),.009,'metal')
 box((-.18,-.03,.806),(.55,.35,.012),'navy','rubber',.015)
 for i,c in enumerate(['red','blue','yellow']):tube((-.33+i*.09,-.13,.824),(-.21+i*.09,.08,.824),.006,c,'wood',8)
 lathe((.48,.15,.80),[(0,.045),(.10,.045),(.11,.048),(.11,.038),(.02,.038)],'blue','ceramic',18)
 for i in range(6):tube((.47+(i%3)*.008,.14+(i//3)*.012,.81),(.46+(i%3)*.014,.14+(i//3)*.013,1.02),.004,['red','yellow','green'][i%3],'wood',6)
 book((-.55,.09,.80),(.06,.18,.23),'orange')
 prop('chair','hero')
 for x in [-.20,.20]:
  for y in [-.19,.18]:tube((x*1.2,y*1.2,0),(x,y,.43),.022,'wood','wood',12)
 box((0,0,.44),(.49,.48,.06),'mint','plastic',.045)
 for x in [-.20,.20]:curve([(x,.18,.4),(x,.23,.69),(x,.22,.93)],.02,'wood','wood')
 # Curved molded back, with actual thickness and no floating panel.
 verts=[]
 for j in range(5):
  for i in range(13):u=(i/12-.5);verts.append((u*.49,.235-.11*u*u,.65+j*.065))
 faces=[(j*13+i,j*13+i+1,(j+1)*13+i+1,(j+1)*13+i)for j in range(4)for i in range(12)];o=mesh('Molded curved chair back',verts,faces,'mint');m=o.modifiers.new('Mold thickness','SOLIDIFY');m.thickness=.025;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
 prop('bookcase','hero')
 for x in [-.58,.58]:box((x,0,.92),(.055,.37,1.84),'wood','wood')
 box((0,.17,.92),(1.16,.025,1.84),'darkwood','wood',.003)
 for z in [.04,.48,.93,1.38,1.83]:box((0,0,z),(1.18,.37,.045),'wood','wood')
 for shelf in range(4):
  for i in range(7):book((-.47+i*.14,-.035,.068+shelf*.45),(.06+.01*(i%3),.25,.29+.035*((i+shelf)%3)),['navy','red','cream','green','yellow','blue','orange'][(i+shelf)%7])
 prop('teddy')
 sphere((0,0,.30),(.18,.14,.23),'wood','fabric',24,16);sphere((0,-.02,.58),(.17,.145,.16),'wood','fabric',24,16);sphere((0,-.15,.55),(.095,.05,.067),'cream','fabric')
 for s in [-1,1]:
  sphere((s*.14,0,.70),(.073,.05,.073),'wood','fabric');sphere((s*.14,-.04,.70),(.044,.014,.044),'cream','fabric');sphere((s*.17,-.03,.30),(.085,.075,.16),'wood','fabric');sphere((s*.11,-.08,.075),(.11,.14,.085),'wood','fabric');sphere((s*.06,-.154,.615),(.014,.012,.017),'black','glass',14,8)
 sphere((0,-.195,.56),(.027,.016,.018),'black','rubber',16,8);curve([(0,-.193,.548),(0,-.197,.528),(-.022,-.188,.520)],.002,'darkwood','fabric');curve([(0,-.197,.528),(.022,-.188,.520)],.002,'darkwood','fabric')
 ring((0,-.004,.43),.12,.013,'blue','fabric');pillow((0,-.12,.43),(.12,.07,.055),'red')
 prop('train')
 box((0,0,.14),(.76,.25,.08),'red','wood');tube((-.06,0,.29),(.29,0,.29),.105,'blue','wood',24);box((-.23,0,.36),(.21,.24,.31),'yellow','wood',.012);box((-.23,0,.53),(.27,.30,.035),'red','wood')
 for side in [-1,1]:
  box((-.23,side*.124,.41),(.135,.006,.13),'glass','glass',.009)
  for x in [-.26,0,.25]:tube((x,side*.11,.10),(x,side*.17,.10),.093,'rubber','rubber',24);tube((x,side*.173,.10),(x,side*.18,.10),.061,'yellow','wood',18);bolt((x,side*.184,.10),.015)
  tube((-.27,side*.19,.10),(.25,side*.19,.10),.012,'metal')
 tube((.22,0,.36),(.22,0,.52),.035,'black','wood',16,r2=.049);ring((.30,0,.29),.103,.012,'yellow','wood',(0,math.pi/2,0));tube((.31,0,.29),(.32,0,.29),.060,'cream','plastic',20)
 prop('shoes')
 for side in [-1,1]:
  ox=side*.16;stations=[(-.21,.040,.075),(-.16,.068,.14),(-.05,.075,.17),(.08,.084,.11),(.22,.055,.07),(.26,.010,.035)];v=[]
  for y,w,h in stations:
   for j in range(13):a=math.pi*j/12;v.append((ox+w*math.cos(a),y,.038+h*math.sin(a)))
  faces=[(i*13+j,i*13+j+1,(i+1)*13+j+1,(i+1)*13+j)for i in range(len(stations)-1)for j in range(12)];mesh('Stitched trainer upper',v,faces,'navy','fabric')
  box((ox,.02,.025),(.175,.49,.05),'cream','rubber',.035)
  for j in range(5):y=-.12+j*.042;z=.17-j*.012;curve([(ox-.038,y,z),(ox+.038,y+.022,z)],.004,'white','fabric');curve([(ox+.038,y,z),(ox-.038,y+.022,z)],.004,'white','fabric')
  for x in [-.062,.062]:curve([(ox+x,-.13,.10),(ox+x,.02,.115),(ox+x*.8,.16,.09)],.002,'white','fabric')
 prop('football')
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.18,location=(0,0,.181));o=bpy.context.object;finish(o,'cream','rubber');o.data.materials.append(mat('navy','rubber'))
 for p in o.data.polygons:p.material_index=1 if p.index%7==0 else 0
 b=o.modifiers.new('Inflated panel bevel','BEVEL');b.width=.0018;b.segments=1;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=b.name)
 prop('construction')
 for x,y,z,c in [(-.22,0,.06,'red'),(.03,.02,.06,'yellow'),(.14,.11,.18,'blue'),(-.09,.04,.18,'mint'),(-.12,.06,.30,'red')]:
  box((x,y,z),(.24,.16,.115),c,'plastic',.007)
  for i in range(3):
   for j in range(2):tube((x-.08+i*.08,y-.04+j*.08,z+.055),(x-.08+i*.08,y-.04+j*.08,z+.08),.025,c,'plastic',14)
 prop('book_stack')
 for i,c in enumerate(['navy','red','yellow']):
  # Books lying on their fore-edge: covers and page block are distinct surfaces.
  z=.04+i*.085;box((0,0,z),(.47,.32,.067),'cream','ceramic',.003)
  for dz in [-.038,.038]:box((0,0,z+dz),(.49,.34,.009),c,'fabric',.002)
  box((-.245,0,z),(.014,.34,.084),c,'fabric',.004)
 prop('basket')
 lathe((0,0,0),[(0,.20),(.025,.24),(.37,.28),(.40,.29),(.405,.26),(.03,.21)],'wood','fabric',36)
 for j in range(10):ring((0,0,.035+j*.038),.24+j*.004,.004,'cream','fabric',n=32)
 for j in range(20):a=j*math.tau/20;curve([(math.cos(a)*.235,math.sin(a)*.235,.03),(math.cos(a)*.265,math.sin(a)*.265,.23),(math.cos(a)*.29,math.sin(a)*.29,.40)],.004,'darkwood','fabric')
 pillow((0,0,.39),(.35,.34,.20),'red')
 prop('lamp')
 lathe((0,0,0),[(0,.15),(.025,.17),(.045,.15),(.05,.06)],'white','plastic');tube((0,0,.04),(0,0,1.12),.018,'metal')
 lathe((0,0,1.02),[(0,.24),(.35,.13),(.36,.13),(.36,.118),(.02,.225)],'cream','fabric',32)

# Additional coherent sets use the same physical material/geometry helpers.
def garden():
 prop('pergola','hero')
 for x in [-1.1,1.1]:
  for y in [-.9,.9]:box((x,y,1.18),(.11,.11,2.36),'wood','wood',.01);box((x,y,.055),(.16,.16,.11),'metal','metal')
 for y in [-.94,.94]:box((0,y,2.32),(2.6,.12,.19),'wood','wood')
 for i in range(9):box((-1.15+i*.29,0,2.43),(.08,2.28,.13),'wood','wood')
 for side in [-1,1]:
  for i in range(4):box((side*1.1,-.60+i*.40,1.2),(.045,.035,1.8),'wood','wood')
 prop('garden_bench','hero')
 for i in range(5):box((0,-.22+i*.11,.46),(1.65,.095,.04),'wood','wood',.007)
 for i in range(4):box((0,.27,.68+i*.105),(1.65,.038,.085),'wood','wood',.008)
 for x in [-.64,.64]:
  curve([(x,-.25,0),(x,-.18,.43),(x,.22,.43),(x,.27,1.03)],.022,'black','metal')
  tube((x,.2,.43),(x,.29,0),.021,'black');curve([(x,-.22,.49),(x,-.20,.69),(x,.22,.70)],.017,'black')
  for z in [.68,.79,.90]:bolt((x,.246,z))
 prop('wheelbarrow','hero')
 # Pressed steel tub, genuine sloping sides and rolled edge.
 v=[(-.38,-.29,.4),(.38,-.29,.4),(.38,.29,.4),(-.38,.29,.4),(-.48,-.38,.72),(.48,-.38,.72),(.48,.38,.72),(-.48,.38,.72)];mesh('Pressed tub',v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'green','metal',False)
 curve([(-.48,-.38,.72),(.48,-.38,.72),(.48,.38,.72),(-.48,.38,.72),(-.48,-.38,.72)],.014,'green','metal')
 for y in [-.23,.23]:curve([(-.72,y,.2),(-.10,y,.42),(.78,y,.57)],.023,'metal');tube((.55,y,.54),(.87,y,.61),.033,'rubber','rubber');curve([(.16,y,.4),(.31,y,.04),(.45,y,.04)],.021,'metal')
 tube((-.58,-.11,.20),(-.58,.11,.20),.19,'rubber','rubber',28);tube((-.58,-.115,.20),(-.58,.115,.20),.10,'red','metal',20)
 prop('flower_pots');plant((-.25,0,0),1,True);plant((.25,.12,0),.85,True)
 prop('herbs');plant((0,0,0),1.2)
 prop('hose_reel')
 for side in [-1,1]:ring((side*.14,0,.28),.23,.018,'blue','plastic',(0,math.pi/2,0));tube((side*.14,-.17,0),(side*.14,0,.28),.018,'metal')
 for i in range(9):ring((-.115+i*.028,0,.28),.17,.013,'green','rubber',(0,math.pi/2,0),28)
 curve([(.15,0,.3),(.45,.1,.04),(.64,.26,.02),(.78,.12,.02)],.014,'green','rubber')
 prop('watering_can');lathe((0,0,0),[(0,.16),(.03,.20),(.32,.20),(.36,.15),(.36,.10)],'mint','metal');curve([(-.12,0,.31),(-.33,0,.35),(-.36,0,.12),(-.17,0,.04)],.024,'mint','metal');tube((.13,0,.08),(.44,0,.38),.04,'mint','metal',16,r2=.025);tube((.44,0,.38),(.49,0,.42),.07,'metal','metal',20)
 prop('stone_border')
 for i in range(5):
  o=sphere((-.42+i*.21,.03*math.sin(i),.07),(.14,.11,.09),'grey','ceramic',14,8)
  for v in o.data.vertices:v.co*=1+.10*math.sin(v.co.x*53+v.co.y*37+v.co.z*49+i)

BUILD={'playroom':playroom,'garden':garden}

def surface_maps(kind,size=512):
 """Original periodic surface maps. Baked/packed pixels also work in WebGL.
 No unsupported procedural nodes are silently lost during glTF export.
 """
 import numpy as np
 folder=OUT/'surfaces';folder.mkdir(exist_ok=True)
 u,v=np.meshgrid(np.arange(size)/size,np.arange(size)/size)
 if kind=='wood':
  phase=v*math.tau*20+.7*np.sin(u*math.tau*2)+.18*np.sin(u*math.tau*7)
  h=.5+.24*np.sin(phase)+.12*np.sin(phase*3.0)+.07*np.sin(phase*7)
  light=.81+.16*h
 elif kind=='fabric':
  a=np.sin(u*math.tau*64);b=np.sin(v*math.tau*64)
  h=.5+.22*a+.22*b+.05*np.sin((u+v)*math.tau*11);light=.83+.14*h
 else:
  h=.5+.18*np.sin(u*math.tau*19)*np.sin(v*math.tau*23)+.12*np.sin((u+v)*math.tau*47)+.08*np.sin(u*math.tau*91+v*math.tau*67);light=.88+.09*h
 def image(name,pixels,noncolor=False):
  im=bpy.data.images.new('W51 '+name,width=size,height=size,alpha=True);im.colorspace_settings.name='Non-Color'if noncolor else'sRGB';im.pixels.foreach_set(pixels.astype('float32').ravel());im.update();im.filepath_raw=str(folder/(name+'.png'));im.file_format='PNG';im.save();im.pack();return im
 rgba=np.stack([light,light,light,np.ones_like(h)],axis=-1);color=image(kind+'-grain',rgba)
 supplied=ROOT/'assets/materials51'/({'wood':'oak','fabric':'linen','ceramic':'plaster'}[kind]+'.webp')
 if supplied.exists():
  color=bpy.data.images.load(str(supplied));color.name='W51 Higgsfield '+kind;color.pack()
 strength=.5 if kind=='fabric'else .34;dx=(np.roll(h,-1,1)-np.roll(h,1,1))*strength;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength
 n=np.stack([-dx,-dy,np.ones_like(h)],axis=-1);n/=np.linalg.norm(n,axis=-1)[...,None];normal=image(kind+'-normal',np.concatenate([n*.5+.5,np.ones((*h.shape,1))],axis=-1),True)
 return color,normal

def web_materials():
 maps={k:surface_maps(k)for k in ['wood','fabric','ceramic']}
 for kind,(rough,metal)in FINISH.items():
  m=bpy.data.materials.new('W51_surface_'+kind);m.use_nodes=True;m.diffuse_color=(1,1,1,1);p=m.node_tree.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
  attr=m.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Color';m.node_tree.links.new(attr.outputs['Color'],p.inputs['Base Color'])
  if kind=='plastic':p.inputs['Coat Weight'].default_value=.22;p.inputs['Coat Roughness'].default_value=.18
  if kind in maps:
   color,normal=maps[kind];tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=color;tex.extension='REPEAT'
   mix=m.node_tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;m.node_tree.links.new(attr.outputs['Color'],mix.inputs[1]);m.node_tree.links.new(tex.outputs['Color'],mix.inputs[2]);m.node_tree.links.new(mix.outputs[0],p.inputs['Base Color'])
   texn=m.node_tree.nodes.new('ShaderNodeTexImage');texn.image=normal;texn.extension='REPEAT';n=m.node_tree.nodes.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=.36 if kind=='wood'else .25;m.node_tree.links.new(texn.outputs['Color'],n.inputs['Color']);m.node_tree.links.new(n.outputs['Normal'],p.inputs['Normal'])
  if kind=='acrylic':p.inputs['Alpha'].default_value=.11;m.diffuse_color=(1,1,1,.11);m.surface_render_method='DITHERED'
  if kind=='screen':p.inputs['Emission Color'].default_value=(.13,.25,.32,1);p.inputs['Emission Strength'].default_value=.25
  materials[kind]=m

def prepare_assets():
 records=[]
 for r in roots:
  groups={}
  for o in list(r.children_recursive):
   if o.type!='MESH':continue
   bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
   colors=o.data.color_attributes.get('Color')or o.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
   uv=o.data.uv_layers.get('UVMap')or o.data.uv_layers.new(name='UVMap')
   old=list(o.data.materials);kind=old[0]['finish51'];tiling=.32 if kind=='wood'else .10 if kind=='fabric'else .3
   for face in o.data.polygons:
    color=tuple(old[face.material_index].diffuse_color)
    if kind=='wood'and(ROOT/'assets/materials51/oak.webp').exists():
     reference=linear(COLORS['wood']);color=tuple(min(1,color[k]/reference[k])for k in range(3))+(1,)
    axis=max(range(3),key=lambda k:abs(face.normal[k]));axes=[k for k in range(3)if k!=axis]
    for i in face.loop_indices:
     colors.data[i].color=color;p=o.data.vertices[o.data.loops[i].vertex_index].co;uv.data[i].uv=(p[axes[0]]/tiling,p[axes[1]]/tiling)
   o.data.materials.clear();o.data.materials.append(materials[kind]);groups.setdefault(kind,[]).append(o)
  for kind,objects in groups.items():
   bpy.ops.object.select_all(action='DESELECT')
   for o in objects:o.select_set(True)
   bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=r.name+'__'+kind
  bpy.context.view_layer.update();meshes=[o for o in r.children_recursive if o.type=='MESH'];points=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
  for o in meshes:o.data.calc_loop_triangles()
  records.append({'name':r.name,'category':r.get('category'),'triangles':sum(len(o.data.loop_triangles)for o in meshes),'materials':list(groups),'boundsBlender':[[round(min(p[i]for p in points),6)for i in range(3)],[round(max(p[i]for p in points),6)for i in range(3)]]})
 return records

def save_and_verify(records):
 bpy.ops.object.select_all(action='DESELECT')
 for r in roots:r.select_set(True)
 for o in bpy.data.objects:
  if o.type=='MESH':o.select_set(True)
 path=OUT/(THEME+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_extras=True,export_animations=False,export_apply=True,export_image_format='AUTO',export_vertex_color='NAME',export_vertex_color_name='Color',export_all_vertex_colors=False)
 data=path.read_bytes();gz=gzip.compress(data,9,mtime=0);path.with_suffix('.glb.gz').write_bytes(gz)
 # Editable library laid out on a grid rather than overlapping at origin.
 for i,r in enumerate(roots):r.location=(i%4*2.7,i//4*2.8,0)
 bpy.ops.file.pack_all();bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(THEME+'-master.blend')),compress=True)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));found={o.name for o in bpy.context.scene.objects if o.parent is None};assert found=={r['name']for r in records},(found,records)
 tris=0;textures={};mats=set()
 for o in bpy.context.scene.objects:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles);assert len(o.data.color_attributes)>0,o.name
  assert all(math.isfinite(x)for v in o.data.vertices for x in v.co)
  for m in o.data.materials:mats.add(m.name)
 for im in bpy.data.images:
  if im.source=='FILE':
   textures[im.name]=list(im.size)
   # Reimported pixels must be real surface data, not a black colorspace-reset image.
   import numpy as np
   pixels=np.asarray(im.pixels[:],dtype='float32').reshape(-1,4)
   assert float(pixels[:,:3].mean())>.08,(im.name,'black texture after reimport')
 manifest={'theme':THEME,'generator':'blender/worlds51_assets.py','blender':bpy.app.version_string,'license':'Original Slot08 geometry and procedural normal maps. Higgsfield-generated base-color maps from assets/materials51, provenance in its manifest. No external mesh sources.','glbBytes':len(data),'gzipBytes':len(gz),'sha256':hashlib.sha256(data).hexdigest(),'triangles':tris,'materialCount':len(mats),'textures':textures,'reimportVerified':True,'objects':records}
 (OUT/(THEME+'-manifest.json')).write_text(json.dumps(manifest,indent=2)+'\n');print('WORLDS51_VERIFIED',THEME,tris,len(gz),len(mats),textures,flush=True)


def preview():
 # Render the exported game models at floor height, with a slot car for scale.
 if THEME=='playroom':
  poses={'bed':((-1.15,1.0,0),0),'desk':((1.1,1.7,0),0),'chair':((1.1,.85,0),math.pi),'bookcase':((-2.0,-.8,0),math.pi/2),'teddy':((-.52,-.65,0),-.35),'train':((.50,-.72,0),-.15),'shoes':((1.4,-.7,0),.35),'football':((-.95,-1.35,0),0),'construction':((.0,.22,0),0),'book_stack':((-1.6,-1.6,0),.2),'basket':((1.9,.55,0),0),'lamp':((-2.15,2.1,0),0)}
  for name,(p,a)in poses.items():o=bpy.data.objects['W51_'+name];o.location=p;o.rotation_euler.z=a
 else:
  for i,o in enumerate([o for o in bpy.data.objects if o.parent is None]):o.location=(i%3*2.2-2.2,i//3*2.5,0)
 hero=os.environ.get('SLOT_WORLD_HERO')=='1'
 if hero and THEME=='playroom':
  for name,p in {'football':(2.05,-.65,0),'book_stack':(-2.20,-.9,0),'shoes':(2.10,-1.55,0)}.items():bpy.data.objects['W51_'+name].location=p
 global current
 current=None
 if hero:
  # A real four-slot swept circuit, constructed from metric ribbons on the floor.
  def ribbon(offset,width,z,color,kind):
   v=[];f=[];n=192
   for i in range(n+1):
    a=i*math.tau/n;x=1.65*math.cos(a);y=-2.05+.92*math.sin(a);tx=-1.65*math.sin(a);ty=.92*math.cos(a);length=math.hypot(tx,ty);nx=-ty/length;ny=tx/length
    for side in [-1,1]:v.append((x+nx*(offset+side*width/2),y+ny*(offset+side*width/2),z))
   for i in range(n):k=i*2;f.append((k,k+2,k+3,k+1))
   return mesh('Slot circuit ribbon',v,f,color,kind,False)
  ribbon(0,.66,.014,'black','rubber')
  for lane in [-.24,-.08,.08,.24]:
   ribbon(lane,.014,.015,'black','plastic')
   for side in [-1,1]:ribbon(lane+side*.014,.005,.0155,'metal','metal')
 bpy.ops.mesh.primitive_plane_add(size=200);floor=bpy.context.object;floor.name='Preview floor';floor.location.z=-.004;floor.data.materials.append(mat('cream','wood'))
 for matl in bpy.data.materials:
  if matl.name=='W51 cream_wood':
   texture=matl.node_tree.nodes.new('ShaderNodeTexImage');texture.image=bpy.data.images.load(str(ROOT/'assets/environments45/ground-playroom.webp'));tex=matl.node_tree.nodes.new('ShaderNodeTexCoord');mapping=matl.node_tree.nodes.new('ShaderNodeMapping');mapping.inputs['Scale'].default_value=(70,70,70);matl.node_tree.links.new(tex.outputs['UV'],mapping.inputs['Vector']);matl.node_tree.links.new(mapping.outputs[0],texture.inputs[0]);matl.node_tree.links.new(texture.outputs['Color'],matl.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
 bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/fleet-0.glb'));car=bpy.data.objects['CAR_GT'];car.location=(.82,-2.85,.018)if hero else(.05,-1.2,.01);car.rotation_euler.z=.31 if hero else.15
 if hero:
  sys.path.insert(0,str(ROOT/'blender'));from fleet48_livery import install;install(ROOT/'assets/fleet50',0,car)
 # A pale wall and baseboard provide photographic contact/background depth.
 for y in [2.8]:
  bpy.ops.mesh.primitive_cube_add(size=1,location=(0,y,1.5));wall=bpy.context.object;wall.scale=(7,.12,3);wall.data.materials.append(mat('plaster','ceramic'))
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.render.resolution_x=1920 if hero else 960;scene.render.resolution_y=1080 if hero else 640;scene.render.resolution_percentage=100
 scene.world=bpy.data.worlds.new('Bright room daylight');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.64,.72,.84,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
 for p,power,size,col in [((1,-3,4),260,4,(1,.91,.80)),((-3,.3,2.4),180,3,(.8,.9,1))]:
  bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;o.rotation_euler=(Vector((0,.2,.4))-o.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(4.8,-7.2,3.5)if hero else(4.8,-6.8,3.8));o=bpy.context.object;o.rotation_euler=(Vector((0,-.35,.55)if hero else(0,.3,.55))-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=44 if hero else 48;scene.camera=o
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.35
 try:
  prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
  for d in prefs.devices:d.use=d.type=='METAL'
  scene.cycles.device='GPU'if any(d.use for d in prefs.devices)else'CPU'
 except Exception:scene.cycles.device='CPU'
 suffix='-hero'if hero else'-preview';scene.render.filepath=str(OUT/(THEME+suffix+'.png'));bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(THEME+suffix+'.blend')),compress=True);bpy.ops.render.render(write_still=True)

if __name__=='__main__':
 sys.path.insert(0,str(Path(__file__).parent));from worlds51_sets import register_sets;BUILD.update(register_sets(globals()))
 BUILD[THEME]();web_materials();records=prepare_assets();save_and_verify(records)
 if '--preview'in args:preview()
