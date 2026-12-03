"""Original, editable props for five environments. Metres, Z up; GLB exports Y up.
Blender -b --factory-startup --threads 4 -P blender/playground45_assets.py
Export keeps baked vertex pigment and three physical finish groups per object.
"""
import bpy, math, random, json, gzip, hashlib
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/environments45';OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);random.seed(4508)
M={};roots=[];current=None

def mat(key,hex,rough=.52,metal=0):
 rgb=[int(hex[i:i+2],16)/255 for i in (0,2,4)];rgb=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
 m=bpy.data.materials.new('E45 '+key);m.diffuse_color=(*rgb,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if rough<.5:p.inputs['Coat Weight'].default_value=.28
 if key in ['oak','fur','terra','sand','coral','stone']:
  noise=m.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=100 if key=='fur' else 34;noise.inputs['Detail'].default_value=3
  bump=m.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.24;bump.inputs['Distance'].default_value=.004;m.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal'])
 M[key]=m;return m
for args in [('oak','b98750',.68),('paper','eee8d7',.85),('red','d64d38',.32),('blue','347da4',.36),('yellow','e9b83a',.42),('mint','74a69a',.43),('dark','253039',.56),('fur','a67a4e',.94),('cream','d3b88c',.9),('terra','ae6345',.84),('soil','42392b',.96),('leaf','446e35',.8),('petal','ef9ea3',.64),('metal','aebbc3',.3,.86),('white','e2e4dc',.48),('rubber','25282c',.9),('rope','baa889',.9),('solar','203d72',.24,.5),('coral','c96454',.87),('gold','d2a04b',.45,.65),('sand','c6b88f',.94),('stone','8c8c84',.92),('orange','e69a35',.42),('aqua','37898f',.4)]:mat(*args)

def root(name):
 global current
 current=bpy.data.objects.new('E45_'+name,None);bpy.context.collection.objects.link(current);roots.append(current);return current

def finish(o,key):
 o.data.materials.append(M[key]);o.parent=current
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
 return o

def box(p,s,key,bevel=.012,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.scale=s;o.rotation_euler.z=rot;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  b=o.modifiers.new('Machined soft edge','BEVEL');b.width=min(bevel,min(s)*.18);b.segments=2;bpy.ops.object.modifier_apply(modifier=b.name)
  b=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=b.name)
 return finish(o,key)

def ball(p,s,key,n=16):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=8,location=p);o=bpy.context.object;o.scale=s;return finish(o,key)

def tube(a,b,r,key,n=10,r2=None):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)*.5);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return finish(o,key)

def ring(p,r,thick,key,rotation=(0,0,0),n=20):
 bpy.ops.mesh.primitive_torus_add(major_segments=n,minor_segments=6,location=p,major_radius=r,minor_radius=thick,rotation=rotation);return finish(bpy.context.object,key)

def mesh(name,verts,faces,key):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return finish(o,key)

def lathe(p,profile,key,n=24):
 x,y,z=p;v=[(x+r*math.cos(j*math.tau/n),y+r*math.sin(j*math.tau/n),z+h) for h,r in profile for j in range(n)];f=[]
 for k in range(len(profile)-1):
  for j in range(n):a=k*n+j;b=k*n+(j+1)%n;f.append((a,b,b+n,a+n))
 return mesh('Turned vessel',v,f,key)

def curved(points,r,key):
 for a,b in zip(points,points[1:]):tube(a,b,r,key,8)

def leaf(a,b,width,key='leaf'):
 a,b=Vector(a),Vector(b);d=b-a;u=d.cross(Vector((0,0,1))).normalized()*width
 return mesh('Curved leaf',[a,a+d*.45+u,a+d*.5+Vector((0,0,.03)),b,a+d*.45-u],[(0,1,2),(1,3,2),(3,4,2),(4,0,2)],key)

root('teddy')
ball((0,0,.30),(.18,.13,.23),'fur');ball((0,-.015,.58),(.17,.14,.15),'fur');ball((0,-.135,.53),(.10,.055,.07),'cream')
for s in [-1,1]:
 ball((s*.135,0,.70),(.073,.050,.073),'fur');ball((s*.135,-.038,.70),(.045,.018,.045),'cream');ball((s*.17,-.03,.30),(.085,.075,.16),'fur');ball((s*.11,-.075,.075),(.11,.14,.085),'fur');ball((s*.061,-.147,.60),(.017,.014,.021),'dark')
ball((0,-.182,.55),(.030,.018,.020),'dark');ring((0,-.002,.43),.12,.018,'blue')
root('train')
box((0,0,.15),(.72,.23,.09),'red');tube((-.23,0,.30),(.18,0,.30),.11,'blue',20);box((-.23,0,.41),(.18,.23,.25),'yellow');box((-.23,0,.56),(.24,.29,.035),'blue');box((-.23,-.121,.44),(.10,.006,.105),'dark');tube((.16,0,.34),(.16,0,.52),.04,'dark',16,r2=.055)
for x in [-.24,0,.23]:
 for s in [-1,1]:tube((x,s*.11,.10),(x,s*.17,.10),.095,'dark',18);tube((x,s*.17,.10),(x,s*.18,.10),.052,'yellow',12)
for s in [-1,1]:tube((-.27,s*.19,.10),(.25,s*.19,.10),.014,'metal')
root('books')
for i,key in enumerate(['blue','red','mint']):
 z=.04+i*.082;ang=[.06,-.12,.04][i]
 box((0,0,z),(.47,.32,.060),'paper',.003,ang)
 for dz in [-.035,.035]:box((0,0,z+dz),(.49,.34,.011),key,.003,ang)
 box((-.24,0,z),(.02,.34,.08),key,.003,ang)
 for j in range(5):box((.242,-.10+j*.05,z),(.002,.035,.003),'cream',0)
root('robot')
box((0,0,.33),(.21,.16,.25),'mint',.025);box((0,0,.55),(.25,.18,.17),'metal',.02);box((0,-.095,.56),(.18,.008,.075),'dark',.006)
for s in [-1,1]:
 ball((s*.055,-.104,.565),(.019,.012,.021),'yellow');tube((s*.15,0,.40),(s*.20,0,.23),.035,'metal');ball((s*.20,0,.22),(.045,.045,.045),'red');tube((s*.065,0,.20),(s*.065,0,.07),.035,'metal');box((s*.065,-.035,.045),(.10,.15,.07),'dark')
for z in [.29,.35]:box((0,-.086,z),(.12,.008,.018),'red',.002)
tube((0,0,.63),(0,0,.73),.009,'metal');ball((0,0,.74),(.025,.025,.025),'red')
root('blocks')
for i,(x,y,z,key) in enumerate([(-.14,0,.09,'red'),(.06,.02,.09,'blue'),(-.04,.02,.27,'yellow'),(.10,.02,.45,'mint')]):
 box((x,y,z),(.18,.18,.18),key,.012)
 for j in range(i+1):ball((x-.05+j*.032,y-.094,z),(.010,.004,.024),'cream',10)
root('planter')
lathe((0,0,0),[(0,.13),(.02,.15),(.34,.22),(.37,.23),(.39,.23),(.39,.20),(.34,.19)],'terra');tube((0,0,.33),(0,0,.34),.19,'soil',20)
for i in range(13):
 a=i*2.4;end=(math.cos(a)*(.16+.04*(i%3)),math.sin(a)*(.16+.04*(i%3)),.48+(i%4)*.08);tube((0,0,.33),end,.008,'leaf',6);leaf((0,0,.37),end,.07)
root('watering_can')
lathe((0,0,0),[(0,.12),(.02,.15),(.25,.16),(.30,.12),(.30,.085),(.27,.08)],'mint',24)
curved([(-.10,0,.27),(-.23,0,.34),(-.28,0,.20),(-.24,0,.06),(-.12,0,.04)],.025,'mint')
tube((.12,0,.10),(.39,0,.32),.040,'mint',16,r2=.025);tube((.37,0,.30),(.44,0,.36),.065,'metal',16)
for i in range(9):a=i*math.tau/9;ball((.46,math.cos(a)*.040,.36+math.sin(a)*.035),(.004,.006,.006),'dark',8)
root('garden_bench')
for y in [-.14,-.045,.05,.145]:box((0,y,.35),(.95,.078,.035),'oak',.005)
for z in [.53,.64,.75]:box((0,.19,z),(.95,.035,.08),'oak',.004)
for x in [-.37,.37]:
 for y in [-.13,.14]:tube((x,y,.02),(x,y,.35),.022,'dark')
 tube((x,.16,.20),(x,.19,.82),.02,'dark');tube((x,-.15,.35),(x,.18,.35),.018,'dark')
 for z in [.53,.64,.75]:ball((x,.167,z),(.009,.005,.009),'metal',8)
root('flowers')
lathe((0,0,0),[(0,.11),(.18,.16),(.20,.17),(.21,.17),(.21,.14)],'terra',18)
for i in range(7):
 a=i*2.4;x=math.cos(a)*.10;y=math.sin(a)*.10;z=.36+(i%3)*.06;tube((0,0,.18),(x,y,z),.006,'leaf',6);leaf((x*.5,y*.5,.23),(x*1.6,y*1.6,.33),.035)
 for j in range(6):q=j*math.tau/6;ball((x+math.cos(q)*.034,y+math.sin(q)*.034,z),(.03,.025,.012),'petal',10)
 ball((x,y,z+.012),(.021,.021,.015),'yellow',10)
root('seashell')
v=[];n=24
for k in range(7):
 r=.025+k*.035
 for j in range(n+1):a=math.pi*j/n;v.append((r*math.cos(a),r*math.sin(a),.024+math.sin(math.pi*k/7)*.10+.009*math.cos(j*math.pi)))
f=[]
for k in range(6):
 for j in range(n):a=k*(n+1)+j;f.append((a,a+1,a+n+2,a+n+1))
mesh('Scallop ribs',v,f,'cream')
root('lifebuoy')
ring((0,0,.075),.20,.055,'orange',n=32)
for a in [0,math.pi/2,math.pi,math.pi*1.5]:box((math.cos(a)*.20,math.sin(a)*.20,.078),(.092,.075,.108),'white',.014,a)
ring((0,0,.075),.279,.009,'rope',n=32)
root('driftwood')
for i in range(4):
 a=(-.35+i*.10,-.04*i,.035);b=(.31-i*.04,.07*i,.06+.05*i);tube(a,b,.055-i*.007,'oak',9,r2=.025)
ring((-.13,-.018,.083),.026,.007,'dark',n=14)
root('rowboat')
# Double-ended curved planked hull, not a scaled box.
v=[];rings=11
for i in range(rings):
 x=-.55+i*.11;w=.22*math.sin(math.pi*(i+.1)/(rings-.8))**.65
 for j in range(7):a=math.pi*j/6;v.append((x,math.cos(a)*w,.20-math.sin(a)*.16))
f=[]
for i in range(rings-1):
 for j in range(6):a=i*7+j;f.append((a,a+1,a+8,a+7))
mesh('Clinker hull',v,f,'white')
for x in [-.29,.08,.33]:box((x,0,.18),(.085,.34,.025),'oak',.004)
for s in [-1,1]:curved([(v[i*7+(0 if s==1 else 6)]) for i in range(rings)],.014,'blue')
for y in [-.06,.06]:tube((-.42,y,.225),(.39,y,.23),.009,'oak',8)
root('solar_array')
for x in [-.23,.23]:tube((x,0,.02),(x,0,.34),.025,'metal')
box((0,0,.36),(.82,.51,.035),'metal',.004)
for x in range(6):
 for y in range(4):box((-.34+x*.136,-.19+y*.127,.382),(.123,.114,.007),'solar',.001)
root('rover')
box((0,0,.32),(.50,.34,.20),'white',.025);box((0,0,.44),(.57,.40,.025),'gold',.008)
for x in [-.22,0,.22]:
 for s in [-1,1]:
  tube((x,0,.26),(x,s*.26,.16),.017,'metal');tube((x,s*.24,.15),(x,s*.32,.15),.13,'dark',18)
  for j in range(12):a=j*math.tau/12;box((x+math.cos(a)*.122,s*.285,.15+math.sin(a)*.122),(.018,.09,.019),'metal',.002)
tube((.17,0,.43),(.17,0,.77),.022,'metal');box((.17,0,.78),(.12,.16,.09),'white',.01)
for y in [-.045,.045]:tube((.23,y,.78),(.25,y,.78),.023,'dark',12)
for i in range(4):box((-.16+i*.10,-.02,.46),(.087,.25,.008),'solar',.002)
root('habitat')
tube((-.45,0,.38),(.45,0,.38),.32,'white',24)
for x in [-.42,-.19,.07,.37]:ring((x,0,.38),.324,.018,'metal',(0,math.pi/2,0),24)
tube((.45,0,.38),(.49,0,.38),.20,'dark',20);tube((.49,0,.38),(.51,0,.38),.16,'blue',20)
for x in [-.3,.3]:
 for y in [-.20,.20]:box((x,y,.065),(.14,.08,.13),'metal')
box((0,-.30,.44),(.34,.03,.13),'solar',.006)
root('dish')
tube((0,0,0),(0,0,.55),.035,'metal');box((0,0,.03),(.35,.29,.05),'dark')
profile=[(.48+.15*(i/6)**2,.035+i*.047) for i in range(7)];lathe((0,0,0),profile,'white',24)
for a in [0,2.1,4.2]:tube((math.cos(a)*.27,math.sin(a)*.27,.62),(0,0,.87),.008,'metal',8)
ball((0,0,.87),(.025,.025,.04),'gold',10)
root('amphora')
lathe((0,0,0),[(0,.05),(.04,.08),(.10,.15),(.30,.19),(.43,.11),(.49,.065),(.57,.075),(.59,.09),(.60,.09),(.60,.06),(.56,.05)],'terra',24)
for s in [-1,1]:curved([(s*.08,0,.53),(s*.18,0,.49),(s*.22,0,.39),(s*.16,0,.32)],.019,'terra')
root('coral_fan')
for i in range(11):
 a=(i/10-.5)*2.1;end=(math.sin(a)*.31,random.uniform(-.035,.035),.18+math.cos(a)*.43)
 curved([(0,0,0),(end[0]*.35,0,.20),end],.012,'coral')
 for j in range(3):q=Vector((end[0]*.7,end[1],end[2]*.74));e=q+Vector(((-1 if i%2 else 1)*.07,0,.08+j*.025));tube(q,e,.006,'coral',6)
root('brain_coral')
ball((0,0,.11),(.25,.20,.17),'yellow',20)
for i in range(9):
 x=(i-4)*.045;points=[]
 for j in range(12):y=(j-5.5)*.032;z=.11+.17*math.sqrt(max(0,1-(x/.25)**2-(y/.20)**2));points.append((x+math.sin(j*1.7+i)*.010,y,z))
 curved(points,.007,'coral')
root('kelp')
for i in range(5):
 x=(i-2)*.06;y=math.sin(i*2.1)*.08;top=.55+i*.07;curved([(x,y,0),(x+.04,y,.3),(x-.03,y,top)],.008,'leaf')
 for j in range(4):z=.15+j*.12;leaf((x,y,z),(x+(-1 if j%2 else 1)*.14,y+.035,z+.20),.035)
root('fish')
ball((0,0,.10),(.18,.052,.09),'aqua',18);mesh('Tail',[(-.14,0,.10),(-.29,0,.21),(-.28,0,-.01)],[(0,1,2)],'yellow');mesh('Dorsal',[(-.08,0,.15),(-.08,0,.27),(.06,0,.16)],[(0,1,2)],'yellow')
for s in [-1,1]:ball((.12,s*.047,.12),(.017,.009,.017),'dark',10);mesh('Pectoral',[(.02,s*.045,.1),(-.06,s*.13,.03),(-.07,s*.04,.08)],[(0,1,2)],'yellow')
# Save the full editable procedural material source before preparing web pigment.
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'props-master.blend'),compress=True)
records=[];finish_mats={}
for kind,rough,metal in [('matte',.86,0),('paint',.39,0),('metal',.31,.78)]:
 m=mat('finish_'+kind,'ffffff',rough,metal);attr=m.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Color';m.node_tree.links.new(attr.outputs['Color'],m.node_tree.nodes['Principled BSDF'].inputs['Base Color']);finish_mats[kind]=m
for r in roots:
 meshes=list(r.children);buckets={}
 for o in meshes:
  if o.type!='MESH':continue
  bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.select_set(False)
  material=o.data.materials[0];p=material.node_tree.nodes['Principled BSDF'];kind='metal' if p.inputs['Metallic'].default_value>.4 else 'paint' if p.inputs['Roughness'].default_value<.65 else 'matte'
  colors=o.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
  for datum in colors.data:datum.color=material.diffuse_color
  o.data.materials.clear();o.data.materials.append(finish_mats[kind]);buckets.setdefault(kind,[]).append(o)
 for kind,objects in buckets.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=r.name+'_'+kind
 bpy.context.view_layer.update();meshes=[o for o in r.children if o.type=='MESH'];points=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
 for o in meshes:o.data.calc_loop_triangles()
 records.append({'name':r.name,'triangles':sum(len(o.data.loop_triangles) for o in meshes),'drawGroups':len(meshes),'bounds':[[round(min(p[i] for p in points),5) for i in range(3)],[round(max(p[i] for p in points),5) for i in range(3)]]})
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=str(OUT/'props.glb'),export_format='GLB',export_animations=False,export_extras=True,export_yup=True,export_apply=True)
data=(OUT/'props.glb').read_bytes();compressed=gzip.compress(data,9,mtime=0);(OUT/'props.glb.gz').write_bytes(compressed)
expected={r.name for r in roots};bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'props.glb'));found={o.name for o in bpy.context.scene.objects if o.parent is None};assert expected==found,(expected-found)
for o in bpy.context.scene.objects:
 if o.type=='MESH':assert len(o.data.color_attributes)>0,o.name
assert len(compressed)<1_500_000,len(compressed)
manifest={'generator':'blender/playground45_assets.py','blender':bpy.app.version_string,'license':'Original project geometry, no third-party meshes','glbBytes':len(data),'gzipBytes':len(compressed),'triangles':sum(r['triangles'] for r in records),'sha256':hashlib.sha256(data).hexdigest(),'reimportVerified':True,'objects':records};(OUT/'props-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('PLAYGROUND45_PROPS_VERIFIED',json.dumps({k:v for k,v in manifest.items() if k!='objects'}),flush=True)
