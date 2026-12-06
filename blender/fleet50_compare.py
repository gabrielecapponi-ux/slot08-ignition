"""Equal-camera/equal-lighting four-view GT50 gate against the published GT49."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'blender'));from fleet48_livery import install
out=Path('/tmp/slot08-fleet50-compare');out.mkdir(exist_ok=True)
views=[('quarter',(.45,-.48,.29)),('side',(.001,-.70,.145)),('front',(.70,-.01,.16)),('rear',(-.60,-.34,.26))]
for version in [53]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 source=ROOT/'assets' if version==49 else Path('/tmp/slot08-fleet50-mori' if version==53 else '/tmp/slot08-fleet50-concept' if version==52 else '/tmp/slot08-fleet50-professional' if version==51 else '/tmp/slot08-fleet50-stage')
 bpy.ops.import_scene.gltf(filepath=str(source/'fleet-0.glb'));root=bpy.data.objects.get('CAR_GT');assert root
 install(ROOT/'assets/fleet49' if version==49 else source,0,root)
 for m in bpy.data.materials:
  if m.use_nodes and m.name.startswith('MAT_lime_enamel'):
   p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.028,.13,.43,1);p.inputs['Metallic'].default_value=.08;p.inputs['Roughness'].default_value=.24;p.inputs['Coat Weight'].default_value=.92;p.inputs['Coat Roughness'].default_value=.11
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.cycles.max_bounces=5
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
 for d in prefs.devices:d.use=d.type=='METAL'
 scene.cycles.device='GPU' if any(d.use for d in prefs.devices) else 'CPU'
 scene.render.resolution_x=720;scene.render.resolution_y=480;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=False
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.25
 scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.23,.30,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.62
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.00015));plane=bpy.context.object
 m=bpy.data.materials.new('Studio neutral matte floor');m.diffuse_color=(.11,.14,.18,1);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.11,.14,.18,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.70;plane.data.materials.append(m)
 for loc,power,size,col in [((.18,-.23,.5),1.2,.42,(1,.96,.89)),((-.18,.25,.35),1.0,.35,(.82,.9,1)),((.45,.2,.1),.5,.25,(1,1,1))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.shape='RECTANGLE';l.data.size=size;l.data.size_y=size*.11;l.data.color=col;l.rotation_euler=(Vector((0,0,.06))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.45;scene.camera=cam
 for name,position in views:
  cam.location=position;cam.rotation_euler=(Vector((0,0,.046))-cam.location).to_track_quat('-Z','Y').to_euler()
  scene.render.filepath=str(out/f'{version}-{name}.png');bpy.ops.render.render(write_still=True)
 print('COMPARED',version,flush=True)
