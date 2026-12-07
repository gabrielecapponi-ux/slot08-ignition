"""Render actual exported52 geometry; sample contact sheet, not a game screenshot."""
import bpy,sys,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];theme=sys.argv[sys.argv.index('--')+1]if'--'in sys.argv else'playroom';out=ROOT/'assets/worlds52'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(out/(theme+'.glb')))
import json
names=[x[4:]for x in json.loads((out/(theme+'-manifest.json')).read_text())['newFamilies']]
for o in [o for o in bpy.data.objects if o.parent is None]:
 if o.name not in ['W51_'+n for n in names]:
  for child in list(o.children_recursive):bpy.data.objects.remove(child,do_unlink=True)
  bpy.data.objects.remove(o,do_unlink=True)
for i,name in enumerate(names):
 o=bpy.data.objects['W51_'+name];o.location=((i-1)*1.5,0,0)
 # glTF uses its nativeZ-up conversion on import; true object support was exported.
 bpy.context.view_layer.update();verts=[m.matrix_world@v.co for m in o.children_recursive if m.type=='MESH'for v in m.data.vertices];o.location.z-=min(v.z for v in verts)
for name,color in [('Floor',(0.56,.60,.63,1))]:
 bpy.ops.mesh.primitive_plane_add(size=200);floor=bpy.context.object;m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=color;m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.82;floor.data.materials.append(m)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.render.resolution_x=960;scene.render.resolution_y=600;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Studio daylight');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.72,.80,.95,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
for p,power,size,col in [((0,-3,4),380,5,(1,.94,.85)),((-3,1,3),200,4,(.83,.91,1))]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;o.rotation_euler=(Vector((0,0,.4))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3.0,-5.7,3.0));o=bpy.context.object;o.rotation_euler=(Vector((0,0,.45))-o.location).to_track_quat('-Z','Y').to_euler();o.data.type='ORTHO';o.data.ortho_scale=5.1;scene.camera=o
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.25
prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
scene.cycles.device='GPU'if any(d.use for d in prefs.devices)else'CPU'
scene.render.filepath=str(out/(theme+'-detail-preview.png'));bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(out/(theme+'-detail-preview.blend')),compress=True);bpy.ops.render.render(write_still=True)
