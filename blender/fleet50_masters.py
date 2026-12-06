"""Preserve high-fidelity editable sources plus packed, exact runtime preview masters."""
import bpy,sys,shutil,colorsys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'blender'));from fleet48_livery import install
SOURCE=Path(sys.argv[sys.argv.index('--')+1]);folder=SOURCE/'fleet50';folder.mkdir(exist_ok=True)
paints=['bce94c','2f83f0','00adc1','fa4d1f','e3b835','1eb49b','ec7940','e5e9e9','8546dd']
def pigment(code):
 c=[int(code[i:i+2],16)/255 for i in [0,2,4]];h,l,s=colorsys.rgb_to_hls(*c)
 if s>.15:c=colorsys.hls_to_rgb(h,max(.25,min(.53,l*.96)),min(1,s*1.22+.06))
 return tuple(v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c)+(1,)
for i in range(9):
 original=folder/f'fleet-{i}-master.blend';editable=folder/f'fleet-{i}-source.blend'
 if not editable.exists():
  bpy.ops.wm.open_mainfile(filepath=str(original));bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(editable))
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(SOURCE/f'fleet-{i}.glb'));root=bpy.data.objects['CAR_GT'];assert install(SOURCE,i,root)
 for mat in bpy.data.materials:
  if mat.name.startswith('MAT_lime_enamel'):mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=pigment(paints[i])
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=True;scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100;scene.render.film_transparent=True
 scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.25
 scene.world=bpy.data.worlds.new('Packed studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.28,.34,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.72
 for loc,power,size,col in [((.18,-.23,.5),1.2,.42,(1,.96,.89)),((-.18,.25,.35),1,.35,(.82,.9,1)),((.45,.2,.1),.5,.25,(1,1,1))]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.shape='RECTANGLE';l.data.size=size;l.data.size_y=size*.07;l.data.color=col;l.rotation_euler=(Vector((0,0,.06))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(.44,-.43,.27));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.064))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=.48;scene.camera=cam
 bpy.ops.file.pack_all();assert all(img.packed_file for img in bpy.data.images if img.source=='FILE'and img.type!='RENDER_RESULT');bpy.ops.wm.save_as_mainfile(filepath=str(original));print('PACKED_MASTER50',i,flush=True)
