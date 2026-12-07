"""Two Blender inspection plates of the24 original additions, from exportedGLBs."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'assets/worlds52';part=int(sys.argv[sys.argv.index('--')+1]);themes=[['playroom','garden','seaside','orbital'],['underwater','arcade','paddock','galleon']][part]
bpy.ops.wm.read_factory_settings(use_empty=True)
for row,theme in enumerate(themes):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(out/(theme+'.glb')));names=json.loads((out/(theme+'-manifest.json')).read_text())['newFamilies']
 roots=[o for o in bpy.data.objects if o not in before and o.parent is None]
 for o in roots:
  if o.name not in names:
   for ch in list(o.children_recursive):bpy.data.objects.remove(ch,do_unlink=True)
   bpy.data.objects.remove(o,do_unlink=True)
 for i,name in enumerate(names):
  o=bpy.data.objects[name];bpy.context.view_layer.update();pts=[m.matrix_world@v.co for m in o.children_recursive if m.type=='MESH'for v in m.data.vertices];span=max(max(p.x for p in pts)-min(p.x for p in pts),max(p.y for p in pts)-min(p.y for p in pts));sc=min(1,1.8/span);o.scale*=sc;o.location=((i-1)*2.1,row*2.7,-min(p.z for p in pts)*sc)
 bpy.ops.object.text_add(location=(-3.0,row*2.7-.85,.012));text=bpy.context.object;text.data.body=theme.upper();text.data.size=.22;text.data.extrude=.001;text.data.align_x='LEFT'
 m=bpy.data.materials.new('Caption');m.diffuse_color=(.03,.05,.07,1);text.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=200);m=bpy.data.materials.new('Neutral inspection floor');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.57,.60,.63,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.84;bpy.context.object.data.materials.append(m)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True;scene.render.resolution_x=1400;scene.render.resolution_y=1400;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Inspection daylight');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.73,.82,.96,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
for p,power,size,col in [((0,-3,8),900,8,(1,.95,.88)),((-4,7,6),900,8,(.87,.94,1))]:
 bpy.ops.object.light_add(type='AREA',location=p);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;o.rotation_euler=(Vector((0,3,.4))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(6,-8,14));o=bpy.context.object;o.rotation_euler=(Vector((0,4,.40))-o.location).to_track_quat('-Z','Y').to_euler();o.data.type='ORTHO';o.data.ortho_scale=13.0;scene.camera=o
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.25
prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
scene.cycles.device='GPU'if any(d.use for d in prefs.devices)else'CPU'
scene.render.filepath=str(out/('details-sheet-'+str(part)+'.png'));bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(out/('details-sheet-'+str(part)+'.blend')),compress=True);bpy.ops.render.render(write_still=True)
