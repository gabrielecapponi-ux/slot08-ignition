"""Join the actual local models to the downloaded, authored Studio3D workbench.
Run Blender -b -P blender/compose_studio47.py -- [preview|final] [CPU|METAL].
Inputs remain untouched. Only the two foreground collections are appended.
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/studio47'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
preview=not args or args[0]=='preview';device=args[1] if len(args)>1 else 'CPU'
bpy.ops.wm.open_mainfile(filepath=str(OUT/'higgsfield-paddock.blend'))
scene=bpy.context.scene
assert len([o for o in scene.objects if o.name=='ENV_bench'])==1
assert not any(o.name=='CAR_GT' for o in scene.objects)
assert max(abs(a-b) for a,b in zip(scene.camera.location,(.72,-1.05,.82)))<1e-5
assert abs(scene.camera.data.lens-60)<1e-5
with bpy.data.libraries.load(str(OUT/'studio47-master.blend'),link=False) as (source,target):
 target.collections=['GT46 foreground','Motor20 foreground']
for collection in target.collections:
 assert collection is not None
 scene.collection.children.link(collection);collection.hide_render=False
assert len([o for o in scene.objects if o.name=='CAR_GT'])==1
assert len([o for o in scene.objects if o.name=='MECH_motor_20'])==1
# Narrow photographic softboxes keep the coloured lacquer legible. The
# original large-radius point lights washed the bodywork almost to silver.
for name,power,sx,sy in [('LGT_key',70,1.0,.13),('LGT_fill',18,.55,.25),('LGT_rim',35,.65,.09)]:
 light=bpy.data.objects[name];light.data.type='AREA';light.data.energy=power;light.data.shape='RECTANGLE';light.data.size=sx;light.data.size_y=sy
 light.rotation_euler=(Vector((.1,0,.55))-light.location).to_track_quat('-Z','Y').to_euler()
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.12
for m in bpy.data.materials:
 if m.name.startswith('MAT_lime_enamel') and m.use_nodes:
  p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.0015,.035,.42,1);p.inputs['Metallic'].default_value=.50;p.inputs['Coat Weight'].default_value=.22;p.inputs['Coat Roughness'].default_value=.13;p.inputs['Specular IOR Level'].default_value=.30
scene.render.engine='CYCLES';scene.cycles.samples=16 if preview else 64
scene.cycles.use_denoising=True;scene.cycles.max_bounces=8;scene.cycles.transparent_max_bounces=8;scene.cycles.device='CPU'
if device=='METAL':
 pref=bpy.context.preferences.addons['cycles'].preferences;pref.compute_device_type='METAL';pref.get_devices()
 for d in pref.devices:d.use=d.type=='METAL'
 if any(d.use for d in pref.devices):scene.cycles.device='GPU'
scene.render.film_transparent=False;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8'
scene.render.resolution_x=960 if preview else 1920;scene.render.resolution_y=540 if preview else 1080;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.60
scene.render.filepath=str(OUT/('menu-preview.png' if preview else 'menu-hero.png'))
bpy.ops.render.render(write_still=True)
if not preview:
 bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'studio47-complete.blend'))
 records=[{'file':str(p.relative_to(ROOT)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [OUT/'higgsfield-paddock.blend',OUT/'studio47-master.blend']]
 (OUT/'composition-manifest.json').write_text(json.dumps({'sources':records,'generator':'blender/compose_studio47.py','blender':bpy.app.version_string,'render':'Cycles','samples':scene.cycles.samples,'device':scene.cycles.device,'dimensions':[1920,1080],'objects':len(scene.objects),'camera':list(scene.camera.location),'lensMM':scene.camera.data.lens,'car':'CAR_GT from assets/fleet-0.glb','motor':'MECH_motor_20 from assets/workshop40/parts.glb.gz','contact':'Cycles shadows and reflections on actual Studio3D tabletop, not pasted sprites','heroPaint':{'purpose':'studio image only; runtime pigments unchanged','baseColorLinear':[.0015,.035,.42],'metalness':.5,'clearcoat':.22,'clearcoatRoughness':.13},'exposure':-.60,'lights':'three narrow area softboxes; original scene layout preserved'},indent=2)+'\n')
print('STUDIO47_COMPOSITION_DONE',preview,scene.cycles.device,flush=True)
