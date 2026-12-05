"""Original studio composition using the actual shipped GT46 and W40 motor20.
Headless: blender -b -t 3 -P blender/parts47_hero.py -- [preview|final] [CPU|METAL]
Exports separate transparent foregrounds; no generated substitute cars/parts.
"""
import bpy,sys,math,gzip,tempfile,json,hashlib
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/studio47';OUT.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
preview=(args[0] if args else 'preview')=='preview';device=args[1] if len(args)>1 else 'CPU'
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=16 if preview else 48;scene.cycles.use_denoising=True;scene.cycles.max_bounces=8;scene.cycles.transparent_max_bounces=8;scene.cycles.device='CPU'
if device=='METAL':
 pref=bpy.context.preferences.addons['cycles'].preferences;pref.compute_device_type='METAL';pref.get_devices()
 for d in pref.devices:d.use=d.type=='METAL'
 if any(d.use for d in pref.devices):scene.cycles.device='GPU'
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.25
scene.world=bpy.data.worlds.new('Neutral luminous workshop');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.27,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.60

def linear(hex):
 c=[int(hex[i:i+2],16)/255 for i in [0,2,4]]
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)+(1,)
def mat(name,color,metal=0,rough=.3,coat=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=linear(color);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.12;return m
orange=mat('Hero47 ceramic orange','de5d28',0,.23,.55);copper=mat('Hero47 fine enamelled copper wire','bb6d36',1,.26,.18);rubber=mat('Hero47 terminal insulation','191d23',0,.74);steel=mat('Hero47 fastener steel','a2abb2',1,.23)

def move_to(objects,col):
 for o in objects:
  for c in list(o.users_collection):c.objects.unlink(o)
  col.objects.link(o)
def bounds(objects):
 bpy.context.view_layer.update();pts=[o.matrix_world@Vector(v) for o in objects if o.type=='MESH' for v in o.bound_box]
 return Vector([min(p[k] for p in pts) for k in range(3)]),Vector([max(p[k] for p in pts) for k in range(3)])
def tube(name,points,r,material,parent,col):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=r;c.bevel_resolution=3
 line=c.splines.new('POLY');line.points.add(len(points)-1)
 for p,co in zip(line.points,points):p.co=(*co,1)
 o=bpy.data.objects.new(name,c);col.objects.link(o);o.parent=parent;o.data.materials.append(material);return o
def block(name,location,size,material,parent,col,bevel=.001):
 bpy.ops.mesh.primitive_cube_add(size=1,location=location);o=bpy.context.object;o.name=name;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.parent=parent;o.data.materials.append(material)
 if bevel:mod=o.modifiers.new('Machined highlight edge','BEVEL');mod.width=bevel;mod.segments=3
 move_to([o],col);return o
carcol=bpy.data.collections.new('GT46 foreground');scene.collection.children.link(carcol)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/fleet-0.glb'));car=bpy.data.objects['CAR_GT'];carobjs=[car]+list(car.children_recursive);move_to(carobjs,carcol)
lo,hi=bounds(carobjs);car.location=(.16,0,.50-lo.z)
for o in carobjs:
 if o.type!='MESH':continue
 for m in o.data.materials:
  if not m.use_nodes:continue
  p=m.node_tree.nodes.get('Principled BSDF')
  if m.name.startswith('MAT_lime_enamel'):
   p.inputs['Base Color'].default_value=linear('1455ce');p.inputs['Metallic'].default_value=0;p.inputs['Roughness'].default_value=.24;p.inputs['Coat Weight'].default_value=.95;p.inputs['Coat Roughness'].default_value=.09
  elif m.name.startswith(('MAT_coral_marking','MAT_factory_livery46_secondary')):p.inputs['Base Color'].default_value=linear('e75f27')
  elif m.name.startswith('MAT_vulcanized_rubber'):
   p.inputs['Metallic'].default_value=0;p.inputs['Roughness'].default_value=.74
   if not m.get('hero47grain'):
    tex=m.node_tree.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=6500
    coords=m.node_tree.nodes.new('ShaderNodeTexCoord');m.node_tree.links.new(coords.outputs['Object'],tex.inputs['Vector']);bump=m.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12;bump.inputs['Distance'].default_value=.000018;m.node_tree.links.new(tex.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],p.inputs['Normal']);m['hero47grain']=True
motorcol=bpy.data.collections.new('Motor20 foreground');scene.collection.children.link(motorcol)
before=set(bpy.data.objects)
with tempfile.NamedTemporaryFile(suffix='.glb') as f:
 f.write(gzip.decompress((ROOT/'assets/workshop40/parts.glb.gz').read_bytes()));f.flush();bpy.ops.import_scene.gltf(filepath=f.name)
imported=set(bpy.data.objects)-before;motor=bpy.data.objects['MECH_motor_20'];keep={motor,*motor.children_recursive}
for o in list(imported-keep):bpy.data.objects.remove(o,do_unlink=True)
move_to(keep,motorcol);lo,hi=bounds(keep);center=(lo+hi)/2
motor.location=(-.06-center.x,-.12-center.y,.508-lo.z)
for o in keep:
 if o.type!='MESH':continue
 for m in o.data.materials:
  p=m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
  if not p:continue
  if 'copper' in m.name:p.inputs['Metallic'].default_value=1;p.inputs['Roughness'].default_value=.28
  elif 'aluminium' in m.name:p.inputs['Metallic'].default_value=1;p.inputs['Roughness'].default_value=.25
  elif 'graphite' in m.name:p.inputs['Metallic'].default_value=.78;p.inputs['Roughness'].default_value=.34
 # Only hero: bevel the original frame's sharp machining edges, without changing runtime buffers.
 mod=o.modifiers.new('Hero original frame microbevel','BEVEL');mod.width=.00015;mod.segments=2
# An original fine winding on the existing rotor envelope; source kit remains untouched.
pts=[]
for j in range(42*14+1):
 a=j*2*math.pi/14;y=-.021+.042*j/(42*14);pts.append((-.053+.0132*math.cos(a),y,.022+.0132*math.sin(a)))
tube('Hero47 fine winding detail',pts,.00016,copper,motor,motorcol)
for side in [-1,1]:
 x=-.053+side*.008
 tube('Hero47 silicone terminal lead',[(x,-.032,.022),(x,-.038,.023),(x+side*.008,-.044,.016),(x+side*.014,-.040,.010)],.0007,orange if side>0 else rubber,motor,motorcol)
 tube('Hero47 exposed terminal tip',[(x+side*.014,-.040,.010),(x+side*.017,-.037,.010)],.00045,copper,motor,motorcol)
# Ceramic cradle supports the actual motor base above the tabletop.
stand=bpy.data.objects.new('Motor ceramic display cradle',None);motorcol.objects.link(stand);stand.location=(-.06,-.12,.50)
block('Hero47 ceramic cradle',(0,0,.003),(.087,.075,.006),orange,stand,motorcol,.002)
for x in [-.025,.025]:block('Hero47 support pad',(x,0,.006),(.008,.054,.004),rubber,stand,motorcol,.001)
# Align with the shared Studio3D/AE scene. Plane is a reference, never baked into the foreground alpha.
benchcol=bpy.data.collections.new('Shared bench reference hidden');scene.collection.children.link(benchcol)
bench=block('Shared bench z0.50',(0,0,.4825),(1.6,1,.035),mat('Neutral ceramic reference','e5e3db',0,.3),None,benchcol,.005);benchcol.hide_render=True
for name,loc,power,sx,sy,color in [
 ('Long neutral window',(.2,-.25,1.9),70,1.2,.15,(1,.97,.92)),
 ('Cool edge softbox',(-.65,.3,1.25),35,.65,.09,(.83,.91,1)),
 ('Front soft fill',(.95,-1.0,1.1),18,.55,.3,(1,1,1))]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='RECTANGLE';l.data.size=sx;l.data.size_y=sy;l.data.color=color;l.rotation_euler=(Vector((.1,0,.55))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.72,-1.05,.82));cam=bpy.context.object;cam.name='Shared Studio3D camera';cam.data.lens=60;cam.data.sensor_width=36;cam.data.clip_start=.001;cam.data.clip_end=20;cam.rotation_euler=(Vector((0,0,.55))-cam.location).to_track_quat('-Z','Y').to_euler();scene.camera=cam
bpy.context.view_layer.update();shared=cam.matrix_world.copy();records=[]
def render(name,w,h):
 scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.resolution_percentage=100;scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True);records.append({'file':name+'.png','width':w,'height':h})
if preview:
 carcol.hide_render=False;motorcol.hide_render=False;render('preview-composite',960,540)
else:
 for name,col,other in [('gt46-aligned',carcol,motorcol),('motor20-aligned',motorcol,carcol)]:
  col.hide_render=False;other.hide_render=True;cam.matrix_world=shared;render(name,1920,1080)
 for name,col,other,rootob in [('gt46-hero',carcol,motorcol,car),('motor20-hero',motorcol,carcol,motor)]:
  col.hide_render=False;other.hide_render=True
  objs=[o for o in col.objects if o.type=='MESH'];lo,hi=bounds(objs);aim=(lo+hi)/2;size=hi-lo
  if name.startswith('motor'):distance=.24
  else:distance=.66
  cam.location=aim+Vector((.52,-.72,.44)).normalized()*distance;cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=55;render(name,1600,1100)
 cam.matrix_world=shared;cam.data.lens=60;carcol.hide_render=False;motorcol.hide_render=False;scene.render.resolution_x=1920;scene.render.resolution_y=1080
 benchcol.hide_render=False;bench.is_shadow_catcher=True
 for o in [*carcol.objects,*motorcol.objects]:o.visible_camera=False
 render('contact-shadow',1920,1080)
 for o in [*carcol.objects,*motorcol.objects]:o.visible_camera=True
 benchcol.hide_render=True
 bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'studio47-master.blend'))
 (OUT/'render-manifest.json').write_text(json.dumps({'tool':bpy.app.version_string,'device':scene.cycles.device,'samples':scene.cycles.samples,'camera':{'position':[.72,-1.05,.82],'target':[0,0,.55],'lens':60,'sensor':36},'benchZ':.5,'sources':[{'file':p,'sha256':hashlib.sha256((ROOT/p).read_bytes()).hexdigest()} for p in ['assets/fleet-0.glb','assets/workshop40/parts.glb.gz']],'heroOnlyDetails':['tyre microscopic normal relief','original-frame microbevel','fine copper winding and silicone terminal leads','ceramic display cradle'],'images':records},indent=2)+'\n')
print('STUDIO47_DONE',scene.cycles.device,flush=True)
