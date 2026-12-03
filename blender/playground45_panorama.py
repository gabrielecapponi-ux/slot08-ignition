"""Original panoramic environments. Cycles CPU, native4K master, no upscaling.
blender -b --threads4 -P this.py -- playroom 1024 (preview) /4096(master).
"""
import bpy,math,random,sys,json,hashlib
from pathlib import Path
from mathutils import Vector,noise
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/environments45'
args=sys.argv[sys.argv.index('--')+1:];theme=args[0];width=int(args[1]) if len(args)>1 else 4096
device='METAL' if 'METAL' in args else 'CPU'
assert theme in ['playroom','orbital','underwater'];random.seed(4508)
bpy.ops.wm.open_mainfile(filepath=str(OUT/'props-master.blend'));scene=bpy.context.scene
sources={o.name:o for o in scene.objects if o.parent is None}
for o in scene.objects:o.hide_render=True

def instance(name,p,scale=1,angle=0):
 src=sources['E45_'+name];r=src.copy();r.name='Set '+name;bpy.context.collection.objects.link(r);r.hide_render=False;r.location=p;r.scale=(scale,)*3;r.rotation_euler.z=angle
 for obj in src.children:
  c=obj.copy();c.data=obj.data;c.parent=r;c.hide_render=False;bpy.context.collection.objects.link(c)
 return r

def mat(name,color,rough=.6,metal=0,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit
 return m
white=mat('Warm painted plaster',(.74,.78,.74),.88);wood=mat('Ash floor boards',(.36,.20,.09),.55);blue=mat('Cotton indigo',(.045,.15,.25),.9);metal=mat('Satin aluminium',(.35,.40,.45),.28,.8);dark=mat('Graphite',(.022,.031,.04),.7)
def detail(m,scale=30,distance=.003):
 n=m.node_tree.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=3;b=m.node_tree.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.28;b.inputs['Distance'].default_value=distance;m.node_tree.links.new(n.outputs['Fac'],b.inputs['Height']);m.node_tree.links.new(b.outputs['Normal'],m.node_tree.nodes['Principled BSDF'].inputs['Normal']);return n
for m in [white,wood,blue]:detail(m)
# Ash fibres are millimetric and aligned along each board; retain this detail in
# the native4K render rather than drawing a flat brown floor.
nodes=wood.node_tree.nodes;links=wood.node_tree.links;coord=nodes.new('ShaderNodeTexCoord');stretch=nodes.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY';stretch.inputs[1].default_value=(2,95,5);links.new(coord.outputs['Generated'],stretch.inputs[0]);grain=nodes.new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=2.8;grain.inputs['Detail'].default_value=3;links.new(stretch.outputs[0],grain.inputs['Vector']);ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=(.24,.115,.045,1);ramp.color_ramp.elements[1].position=.85;ramp.color_ramp.elements[1].color=(.49,.31,.15,1);links.new(grain.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
def box(name,p,size,m,bevel=.02):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:
  b=o.modifiers.new('Soft crafted edges','BEVEL');b.width=min(bevel,min(size)*.25);b.segments=3;b=o.modifiers.new('Corner normals','WEIGHTED_NORMAL')
 return o

def ball(name,p,s,m,n=24):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=12,location=p);o=bpy.context.object;o.name=name;o.scale=s;o.data.materials.append(m)
 if 'outcrop' in name or 'boulder' in name:
  for v in o.data.vertices:v.co*=1+.22*noise.noise_vector(v.co*3+Vector(p))[0]+.10*noise.noise_vector(v.co*8+Vector(p))[1]
 for f in o.data.polygons:f.use_smooth=True
 return o

def cylinder(name,a,b,r,m,n=12):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d.length,location=(a+b)*.5);o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m);return o

def lamp(name,kind,p,power,color,size=2):
 d=bpy.data.lights.new(name,kind);d.energy=power;d.color=color
 if kind=='AREA':d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=p;return o

def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
world=bpy.data.worlds.new('World '+theme);world.use_nodes=True;scene.world=world;bg=world.node_tree.nodes['Background'];bg.inputs['Strength'].default_value=.22
if theme=='playroom':
 hdr=bpy.data.images.load(str(ROOT/'assets/lighting/forest.hdr'));tex=world.node_tree.nodes.new('ShaderNodeTexEnvironment');tex.image=hdr;world.node_tree.links.new(tex.outputs['Color'],bg.inputs['Color']);bg.inputs['Strength'].default_value=.6
 # Individual staggered boards provide honest joints and highlights at floor level.
 for row in range(24):
  y=-4.5+row*.38
  for col in range(5):
   x=-5+(col+.5)*2+(row%2)*.55
   if x>5.3:continue
   plank=box('Ash plank',(x,y,-.035),(1.998,.378,.065),wood,.003)
   plank.rotation_euler.z=0
 box('Back wall',(0,4.7,1.55),(10,.16,3.1),white);box('Right wall',(5,0,1.55),(.16,9.4,3.1),white);box('Near wall',(0,-4.7,1.55),(10,.16,3.1),white);box('Ceiling',(0,0,3.12),(10,9.4,.15),white)
 for y in [-3.45,3.45]:box('Window wall side',(-5,y,1.55),(.16,2.5,3.1),white)
 box('Window sill wall',(-5,0,.32),(.16,4.4,.64),white);box('Window head wall',(-5,0,2.88),(.16,4.4,.48),white)
 for y in [-2.2,0,2.2]:box('Window mullion',(-4.98,y,1.61),(.12,.06,2.03),white,.008)
 for z in [.66,1.60,2.64]:box('Window crossbar',(-4.98,0,z),(.12,4.4,.06),white,.008)
 glass=mat('Window daylight',(.56,.73,.85),.15,0,.6);box('Distant garden through glass',(-5.09,0,1.65),(.018,4.4,1.97),glass,0)
 curtain=mat('Oat linen',(.71,.66,.54),.93);detail(curtain,150,.002)
 for side in [-1,1]:
  verts=[]
  for z in [.13,2.79]:
   for i in range(33):y=side*1.95+(i/32-.5)*.8;verts.append((-4.72+.05*math.sin(i*1.1),y,z))
  mesh=bpy.data.meshes.new('Pleated linen');mesh.from_pydata(verts,[],[(i,i+1,i+34,i+33) for i in range(32)]);o=bpy.data.objects.new('Window linen curtain',mesh);scene.collection.objects.link(o);o.data.materials.append(curtain)
 # Low bed with rounded mattress, stitched duvet and pillows.
 box('Birch bed frame',(-2.7,3.3,.28),(2.3,1.65,.42),wood,.07);box('Mattress',(-2.7,3.3,.54),(2.2,1.56,.23),white,.10);box('Duvet',(-2.4,3.3,.67),(1.5,1.58,.12),blue,.06)
 for y in [2.91,3.64]:ball('Linen pillow',(-3.48,y,.71),(.32,.33,.13),white)
 for y in [2.56,4.04]:cylinder('Stitched duvet piping',(-3.1,y,.72),(-1.72,y,.72),.007,white,8)
 box('Bed headboard',(-3.86,3.3,.72),(.10,1.8,1.15),wood,.05)
 # Shelves, actual books and storage baskets.
 for x in [3.1,4.45]:box('Shelf upright',(x,3.89,.94),(.055,.48,1.86),white,.008)
 for z in [.15,.63,1.11,1.59,1.87]:box('Shelf board',(3.77,3.89,z),(1.4,.48,.045),wood,.008)
 for j in range(8):
  x=3.25+j*.135;m=bpy.data.materials.get('E45 '+['red','blue','mint','yellow'][j%4]);box('Hardback book',(x,3.87,.36),(.10,.31,.34+(j%3)*.035),m,.004)
 for j in range(3):instance('books',(3.28+j*.38,3.9,.66),.65,.07*j)
 instance('teddy',(3.77,3.83,1.14),.75);instance('robot',(4.16,3.86,1.62),.40)
 rug=mat('Loop woven rug',(.16,.29,.26),.96);detail(rug,200,.002);box('Woven play rug',(0,2.4,.006),(3.8,2.5,.015),rug,.012)
 for i in range(9):box('Rug woven stripe',(-1.7+i*.42,2.4,.015),(.035,2.45,.002),white,0)
 for name,p,s,a in [('train',(-.4,2.25,.04),1.3,-.4),('blocks',(1.18,2.9,.04),1.1,.4),('teddy',(-1.4,1.9,.025),1.25,.3),('robot',(2.75,.65,.02),1.0,-.8),('books',(-2.1,-1.7,.02),1.2,.2)]:instance(name,p,s,a)
 desk=box('Small drawing desk',(3.65,-2.65,.76),(1.65,.8,.07),wood)
 for x in [2.94,4.36]:
  for y in [-2.96,-2.36]:box('Desk tapered leg',(x,y,.38),(.055,.055,.73),white)
 instance('books',(3.3,-2.6,.81),.9,.15)
 # A simple geometric rocket print belongs to this original room set.
 box('Poster frame',(4.89,.1,1.65),(.05,1.20,.85),wood,.006);box('Poster paper',(4.855,.1,1.65),(.005,1.10,.75),white,0)
 for i in range(12):ball('Printed constellation',(4.846,-.38+random.random(),1.35+random.random()*.55),(.001,.008,.008),blue,8)
 daylight=lamp('Large window softbox','AREA',(-4.5,-.4,2),1050,(1,.93,.81),3.7);aim(daylight,(0,1,0));sun=lamp('Afternoon sun','SUN',(0,0,3),1.7,(1,.91,.77));sun.rotation_euler=(.5,-.7,-.9)
 cameraZ=.23
elif theme=='orbital':
 bg.inputs['Color'].default_value=(.001,.002,.006,1);bg.inputs['Strength'].default_value=.03
 regolith=mat('Lunar basalt powder',(.25,.27,.29),.98);n=detail(regolith,1700,.008);ramp=regolith.node_tree.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.10,.12,.14,1);ramp.color_ramp.elements[1].color=(.40,.42,.42,1);regolith.node_tree.links.new(n.outputs['Fac'],ramp.inputs[0]);regolith.node_tree.links.new(ramp.outputs[0],regolith.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
 bpy.ops.mesh.primitive_grid_add(x_subdivisions=120,y_subdivisions=120,size=180);terrain=bpy.context.object;terrain.name='Undulating lunar regolith';terrain.data.materials.append(regolith)
 for v in terrain.data.vertices:
  x,y=v.co.x,v.co.y;v.co.z=-.12+noise.noise_vector(Vector((x*.12,y*.12,5)))[0]*.15+noise.noise_vector(Vector((x*.6,y*.6,2)))[1]*.03
  for cx,cy,r in [(8,2,2.4),(-6,-8,3),(12,-4,4),(-12,10,5)]:
   d=math.hypot(x-cx,y-cy)/r;v.co.z+=.18*math.exp(-((d-1)*7)**2)-.16*math.exp(-(d*1.7)**2)
 for f in terrain.data.polygons:f.use_smooth=True
 basalt=regolith.copy();basalt.name='Eroded basalt mottling';basalt.node_tree.nodes.get('Noise Texture').inputs['Scale'].default_value=38;basalt.node_tree.nodes.get('Bump').inputs['Distance'].default_value=.025
 for i in range(100):
  a=random.random()*math.tau;r=4+random.random()*44;size=.12+random.random()**3*2.2;rock=ball('Basalt outcrop',(math.cos(a)*r,math.sin(a)*r,-.03),(size,size*.72,size*.48),basalt,16);rock.rotation_euler=(random.random(),random.random(),a)
 for name,p,s,a in [('habitat',(-4,7,.02),3.3,.2),('solar_array',(3.4,5,.02),3,-.5),('solar_array',(5.8,6,.02),3,-.5),('rover',(-2.8,-3,.02),1.7,-.5),('dish',(5,-3,.02),2.1,0)]:instance(name,p,s,a)
 # Original gas giant with physically lit bands, not an upscaled image.
 planet=mat('Turbulent gas giant atmosphere',(.19,.34,.54),.92);nodes=planet.node_tree.nodes;links=planet.node_tree.links
 coord=nodes.new('ShaderNodeTexCoord');sep=nodes.new('ShaderNodeSeparateXYZ');links.new(coord.outputs['Generated'],sep.inputs[0]);wave=nodes.new('ShaderNodeMath');wave.operation='MULTIPLY';wave.inputs[1].default_value=38;links.new(sep.outputs['Z'],wave.inputs[0])
 turbulence=nodes.new('ShaderNodeTexNoise');turbulence.inputs['Scale'].default_value=6;turbulence.inputs['Detail'].default_value=6;turbulence.inputs['Roughness'].default_value=.68;links.new(coord.outputs['Generated'],turbulence.inputs['Vector']);warp=nodes.new('ShaderNodeMath');warp.operation='MULTIPLY_ADD';warp.inputs[1].default_value=4.5;warp.inputs[2].default_value=-2.25;links.new(turbulence.outputs['Fac'],warp.inputs[0]);add=nodes.new('ShaderNodeMath');add.operation='ADD';links.new(wave.outputs[0],add.inputs[0]);links.new(warp.outputs[0],add.inputs[1]);sine=nodes.new('ShaderNodeMath');sine.operation='SINE';links.new(add.outputs[0],sine.inputs[0]);normalise=nodes.new('ShaderNodeMath');normalise.operation='MULTIPLY_ADD';normalise.inputs[1].default_value=.5;normalise.inputs[2].default_value=.5;links.new(sine.outputs[0],normalise.inputs[0])
 ramp=nodes.new('ShaderNodeValToRGB');colors=[(.06,.13,.20,1),(.17,.28,.35,1),(.38,.47,.51,1),(.58,.61,.60,1),(.20,.33,.41,1)]
 ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1]);ramp.color_ramp.elements[0].color=colors[0]
 for pos,color in zip([.28,.51,.73,1],colors[1:]):ramp.color_ramp.elements.new(pos).color=color
 links.new(normalise.outputs[0],ramp.inputs[0]);clouds=nodes.new('ShaderNodeTexNoise');clouds.inputs['Scale'].default_value=47;clouds.inputs['Detail'].default_value=5;clouds.inputs['Roughness'].default_value=.7;links.new(coord.outputs['Generated'],clouds.inputs['Vector']);mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='SOFT_LIGHT';mix.inputs[0].default_value=.5;links.new(ramp.outputs[0],mix.inputs[1]);links.new(clouds.outputs['Color'],mix.inputs[2]);links.new(mix.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
 ball('Distant gas giant',(-43,85,54),(27,27,27),planet,64)
 atmosphere=bpy.data.materials.new('Thin blue atmospheric limb');atmosphere.use_nodes=True;nodes=atmosphere.node_tree.nodes;links=atmosphere.node_tree.links;nodes.clear();out=nodes.new('ShaderNodeOutputMaterial');transparent=nodes.new('ShaderNodeBsdfTransparent');emission=nodes.new('ShaderNodeEmission');emission.inputs['Color'].default_value=(.06,.20,.38,1);emission.inputs['Strength'].default_value=.4;fresnel=nodes.new('ShaderNodeFresnel');fresnel.inputs['IOR'].default_value=1.12;blend=nodes.new('ShaderNodeMixShader');links.new(fresnel.outputs[0],blend.inputs[0]);links.new(transparent.outputs[0],blend.inputs[1]);links.new(emission.outputs[0],blend.inputs[2]);links.new(blend.outputs[0],out.inputs[0]);ball('Atmospheric limb',(-43,85,54),(27.08,27.08,27.08),atmosphere,64)

 star=mat('Starlight',(.80,.88,1),.5,0,12)
 for i in range(500):
  a=random.random()*math.tau;z=random.uniform(.04,1);r=math.sqrt(1-z*z);ball('Star',(math.cos(a)*r*110,math.sin(a)*r*110,z*110),(.022,.022,.022) if i%7 else (.06,.06,.06),star,6)
 sun=lamp('Unfiltered sunlight','SUN',(0,0,8),3.8,(1,.95,.87));sun.rotation_euler=(.8,-.4,-.9);cameraZ=.25
else:
 bg.inputs['Color'].default_value=(.025,.22,.31,1);bg.inputs['Strength'].default_value=.20
 water=bpy.data.materials.new('Finite water medium');water.use_nodes=True;nodes=water.node_tree.nodes;nodes.clear();out=nodes.new('ShaderNodeOutputMaterial');volume=nodes.new('ShaderNodeVolumeScatter');volume.inputs['Color'].default_value=(.35,.70,.78,1);volume.inputs['Density'].default_value=.022;volume.inputs['Anisotropy'].default_value=.35;absorption=nodes.new('ShaderNodeVolumeAbsorption');absorption.inputs['Color'].default_value=(.15,.55,.65,1);absorption.inputs['Density'].default_value=.025;add=nodes.new('ShaderNodeAddShader');water.node_tree.links.new(volume.outputs[0],add.inputs[0]);water.node_tree.links.new(absorption.outputs[0],add.inputs[1]);water.node_tree.links.new(add.outputs[0],out.inputs['Volume']);box('Finite water volume',(0,0,1.3),(500,500,15),water,0)
 sand=mat('Submerged rippled carbonate',(.40,.47,.34),.96);detail(sand,2600,.009)
 nodes=sand.node_tree.nodes;links=sand.node_tree.links;pos=nodes.new('ShaderNodeNewGeometry');vor=nodes.new('ShaderNodeTexVoronoi');vor.feature='DISTANCE_TO_EDGE';vor.inputs['Scale'].default_value=5.8;warp=nodes.new('ShaderNodeTexNoise');warp.inputs['Scale'].default_value=.8;warp.inputs['Detail'].default_value=3;links.new(pos.outputs['Position'],warp.inputs['Vector']);shift=nodes.new('ShaderNodeVectorMath');shift.operation='SCALE';shift.inputs[3].default_value=.57;links.new(warp.outputs['Color'],shift.inputs[0]);add=nodes.new('ShaderNodeVectorMath');add.operation='ADD';links.new(pos.outputs['Position'],add.inputs[0]);links.new(shift.outputs[0],add.inputs[1]);links.new(add.outputs[0],vor.inputs['Vector']);ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.015;ramp.color_ramp.elements[0].color=(.52,.62,.46,1);ramp.color_ramp.elements[1].position=.07;ramp.color_ramp.elements[1].color=(.39,.47,.34,1);links.new(vor.outputs['Distance'],ramp.inputs[0]);links.new(ramp.outputs[0],nodes['Principled BSDF'].inputs['Base Color']);box('Seabed',(0,0,-1.66),(500,500,.15),sand,0)
 ripple=nodes.new('ShaderNodeTexWave');ripple.wave_type='BANDS';ripple.bands_direction='X';ripple.inputs['Scale'].default_value=3.5;ripple.inputs['Distortion'].default_value=5;links.new(pos.outputs['Position'],ripple.inputs['Vector']);bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.024;links.new(ripple.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],nodes['Principled BSDF'].inputs['Normal'])
 reef=mat('Limestone reef',(.23,.29,.23),.95);n=detail(reef,110,.015);ramp=reef.node_tree.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.09,.16,.13,1);ramp.color_ramp.elements[1].color=(.38,.40,.27,1);reef.node_tree.links.new(n.outputs['Fac'],ramp.inputs[0]);reef.node_tree.links.new(ramp.outputs[0],reef.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
 for i in range(75):
  a=random.random()*math.tau;cx,cy=[(-6,5),(5,7),(-6,-5),(7,-4)][i%4];x=cx+random.gauss(0,1.8);y=cy+random.gauss(0,1.8);s=.25+random.random()*.85
  ball('Reef boulder',(x,y,-1.55),(s,s*.7,s*.65),reef,24)
  if i%3!=0:instance(['coral_fan','brain_coral','kelp'][i%3],(x,y,-1.3),1+random.random()*2,a)
 for name,p,s,a in [('amphora',(4.8,3,-1.5),1.8,.4),('coral_fan',(-3.8,5,-1.3),2.5,.2),('brain_coral',(3.5,-2,-1.4),2.1,0)]:instance(name,p,s,a)
 for i in range(24):a=i*.75;instance('fish',(math.cos(a)*6,math.sin(a)*6,.3+(i%5)*.46),.6+random.random()*.7,a)
 surface=mat('Sunlit water ceiling',(.19,.55,.63),.18,0,.05);surface.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.92;surface.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.333;detail(surface,600,.08);ceiling=box('Water surface',(0,0,9),(500,500,.04),surface,0);ceiling.visible_shadow=False
 sun=lamp('Light through water','SUN',(0,0,8),2.4,(.72,.94,1));sun.rotation_euler=(.35,-.3,-.5)
 for i in range(4):light=lamp('Water light shaft','SPOT',(-7+i*4,-3,8),220,(.59,.90,1));light.data.spot_size=.4;light.data.spot_blend=.5;aim(light,(-3+i*3,2,-1.5))
 cameraZ=.35
cam_data=bpy.data.cameras.new('Floor level equirectangular camera');cam=bpy.data.objects.new('Master panorama camera',cam_data);scene.collection.objects.link(cam);cam.location=(0,0,cameraZ);cam.rotation_euler=(math.pi/2,0,0);cam_data.type='PANO';cam_data.panorama_type='EQUIRECTANGULAR';scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.device='CPU'
if device=='METAL':
 preferences=bpy.context.preferences.addons['cycles'].preferences;preferences.compute_device_type='METAL';preferences.get_devices()
 for d in preferences.devices:d.use=d.type=='METAL'
 assert any(d.type=='METAL' for d in preferences.devices),'Metal unavailable'
 scene.cycles.device='GPU'
scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.04;scene.cycles.adaptive_min_samples=4;scene.cycles.samples=32 if width>=4096 else 12;scene.cycles.use_denoising=True;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.volume_bounces=1
scene.render.resolution_x=width;scene.render.resolution_y=width//2;scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=4;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=0 if theme=='playroom' else .15 if theme=='orbital' else -.35
scene.render.image_settings.file_format='WEBP';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.quality=90
scene.render.filepath=str(OUT/(theme+'.webp' if width>=4096 else theme+('-preview-metal.webp' if device=='METAL' else '-preview.webp')))
if width>=4096:
 bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(theme+'-master.blend')),compress=True)
bpy.ops.render.render(write_still=True)
p=Path(scene.render.filepath);print('PANORAMA45_COMPLETE',json.dumps({'theme':theme,'size':[width,width//2],'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'engine':'Cycles '+device,'samples':scene.cycles.samples,'blender':bpy.app.version_string}),flush=True)
