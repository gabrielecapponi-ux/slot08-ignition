"""Contact sheet of the48 actual mechanical architectures, no replacement icons.
Blender -b -t3 -P blender/workshop51_preview.py -- KIT_DIRECTORY OUTPUT.png
"""
import bpy,gzip,tempfile,math,sys,os
from pathlib import Path
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];source=Path(args[0]);out=Path(args[1]);out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.NamedTemporaryFile(suffix='.glb') as f:
 f.write(gzip.decompress((source/'parts.glb.gz').read_bytes()));f.flush();bpy.ops.import_scene.gltf(filepath=f.name)
roots={o.name:o for o in bpy.context.scene.objects if o.parent is None};selected=[]
for row,kind in enumerate(['motor','grip','brake','brush','gearing','diffuser']):
 for col,level in enumerate([0,5,10,15,20,25,30]):selected.append((row,col,roots[f'MECH_{kind}_{level}'],kind))
for col in range(6):selected.append((6,col,roots[f'PART_tyres_{col}'],'tyres'))
keep=set()
for row,col,r,kind in selected:keep.update([r,*r.children_recursive])
for o in list(bpy.context.scene.objects):
 if o not in keep:bpy.data.objects.remove(o,do_unlink=True)
CX=1.28;CY=.96
for row,col,r,kind in selected:
 direction=Vector((.35,2.8,1.6)) if kind=='tyres' else Vector((1.65,2.15,1.75)) if kind!='brush' else Vector((1.25,2.25,-1.7))
 rotation=direction.to_track_quat('Z','Y').to_matrix().transposed().to_4x4();r.matrix_world=rotation@r.matrix_world;bpy.context.view_layer.update()
 points=[o.matrix_world@Vector(v) for o in r.children_recursive if o.type=='MESH' for v in o.bound_box]
 lo=Vector([min(p[i] for p in points) for i in range(3)]);hi=Vector([max(p[i] for p in points) for i in range(3)]);center=(lo+hi)*.5;size=hi-lo;scale=min(1.06/max(size.x,.001),.69/max(size.y,.001))
 r.matrix_world=Matrix.Translation(Vector(((col-3)*CX,(3-row)*CY,.035)))@Matrix.Diagonal(Vector((scale,scale,scale,1)))@Matrix.Translation(-Vector((center.x,center.y,lo.z)))@r.matrix_world
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=True;scene.cycles.max_bounces=4
if os.environ.get('SLOT_FLEET_DEVICE')=='METAL':
 prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
 for d in prefs.devices:d.use=d.type=='METAL'
 if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
scene.render.resolution_x=1792;scene.render.resolution_y=1344;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('W51 inspection studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.60,.67,.73,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.60
for location,power,size in [((0,-3,9),1300,10),((-7,2,6),900,8),((7,3,7),1100,8)]:
 bpy.ops.object.light_add(type='AREA',location=location);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0));floor=bpy.context.object;m=bpy.data.materials.new('Neutral inspection mat');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.29,.32,.34,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8;floor.data.materials.append(m)
bpy.ops.object.camera_add(location=(0,0,20));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=CX*7;scene.camera=camera;scene.render.filepath=str(out);bpy.ops.render.render(write_still=True)
print('WORKSHOP51_PREVIEW_READY',out,flush=True)
