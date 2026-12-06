"""CPU visual gate for the actual exported fleet49 GLBs. No external assets.
blender -b -t 3 -P blender/fleet49_preview.py -- input_directory output_directory [ids...]
"""
import bpy,sys,math,json,colorsys,os
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];source=Path(args[0]);out=Path(args[1]);out.mkdir(parents=True,exist_ok=True)
ids=[int(x) for x in args[2:]] or list(range(9))
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet48_livery import install as install_livery
paints=['bce94c','2f83f0','00adc1','fa4d1f','e3b835','1eb49b','ec7940','e5e9e9','8546dd']
def rgb(code):
 c=[int(code[i:i+2],16)/255 for i in [0,2,4]];h,l,s=colorsys.rgb_to_hls(*c)
 if s>.15:c=colorsys.hls_to_rgb(h,max(.25,min(.53,l*.96)),min(1,s*1.22+.06))
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)+(1,)
records=[]
for i in ids:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(source/f'fleet-{i}.glb'))
 root=bpy.data.objects.get('CAR_GT');assert root
 install_livery(source,i,root)
 points=[o.matrix_world@Vector(v) for o in root.children_recursive if o.type=='MESH' for v in o.bound_box]
 assert all(math.isfinite(n) for v in points for n in v)
 for m in bpy.data.materials:
  if m.use_nodes and m.name.startswith('MAT_lime_enamel'):m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=rgb(paints[i])
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU'
 if os.environ.get('SLOT_FLEET_DEVICE')=='METAL':
  prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
  for d in prefs.devices:d.use=d.type=='METAL'
  if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
 scene.cycles.samples=12;scene.cycles.use_denoising=True;scene.cycles.max_bounces=4
 scene.render.resolution_x=480;scene.render.resolution_y=300;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.25
 scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.28,.34,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.72
 for loc,power,size,col in [((.18,-.23,.5),1.2,.42,(1,.96,.89)),((-.18,.25,.35),1.0,.35,(.82,.9,1)),((.45,.2,.1),.5,.25,(1,1,1))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.shape='RECTANGLE';l.data.size=size;l.data.size_y=size*.07;l.data.color=col;l.rotation_euler=(Vector((0,0,.06))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(.44,-.43,.27));cam=bpy.context.object;aim=Vector((0,0,.064));cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=.48;scene.camera=cam
 scene.render.filepath=str(out/f'{i}.png');bpy.ops.render.render(write_still=True)
 for o in root.children_recursive:
  if o.type=='MESH':o.data.calc_loop_triangles()
 records.append({'id':i,'meshes':sum(o.type=='MESH' for o in root.children_recursive),'triangles':sum(len(o.data.loop_triangles) for o in root.children_recursive if o.type=='MESH'),'bounds':[[min(p[k] for p in points) for k in range(3)],[max(p[k] for p in points) for k in range(3)]]})
(out/'reimport.json').write_text(json.dumps(records,indent=2));print('FLEET49_PREVIEW_COMPLETE',flush=True)
