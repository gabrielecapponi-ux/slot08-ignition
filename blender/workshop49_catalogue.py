"""CPU contact sheet of the actual reimported kit; also supplies UI thumbnails.
Blender -b -t 4 -P blender/workshop49_preview.py
"""
import bpy, gzip, tempfile, math, json, hashlib, os
from pathlib import Path
from mathutils import Vector, Matrix
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets/workshop49'
bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.NamedTemporaryFile(suffix='.glb') as f:
    f.write(gzip.decompress((OUT/'parts.glb.gz').read_bytes()));f.flush();bpy.ops.import_scene.gltf(filepath=f.name)
roots={o.name:o for o in bpy.context.scene.objects if o.parent is None}
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets/fleet-0.glb'))
stock=bpy.data.objects['CAR_GT']
categories=['wing','wheels','hood','aero','lights','exhaust']
fragments=[['GT_rear_wing','GT_wing_stay'],['GT_alloy','GT_tyre','GT_wheel_spoke'],['GT_bonnet','GT_front_cowl'],['GT_splitter','GT_side_skirt'],['GT_headlight','GT_LED_signature'],['GT_tailpipe']]
selected=[]
for row,category in enumerate(categories):
    automatic=bpy.data.objects.new('STOCK_'+category,None);bpy.context.collection.objects.link(automatic)
    for source in stock.children_recursive:
        if source.type!='MESH' or not any(source.name.startswith(p) for p in fragments[row]):continue
        o=source.copy();o.data=source.data.copy();bpy.context.collection.objects.link(o);o.parent=automatic;o.matrix_world=source.matrix_world.copy()
        if category=='wheels':
            import bmesh
            bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x>-.04 or v.co.y<.03],context='VERTS');bm.to_mesh(o.data);bm.free()
    selected.append((row,0,automatic,category))
    for col in range(1,11):
        r=roots['PART_'+category+'_'+str(col)]
        if category=='wheels':
            wanted=max(r.children,key=lambda o:o.location.y)
            for other in list(r.children):
                if other==wanted:continue
                for child in list(other.children_recursive):bpy.data.objects.remove(child,do_unlink=True)
                bpy.data.objects.remove(other,do_unlink=True)
        selected.append((row,col,r,category))
for col,key in enumerate(['motor','grip','brake','brush','gearing','diffuser']):selected.append((6,col,roots['MECH_'+key+'_20'],key))
for col,level in enumerate([0,5,10,25,30],6):selected.append((6,col,roots['MECH_motor_'+str(level)],'motor'))
keep=set()
for _,_,r,_ in selected:keep.update([r,*r.children_recursive])
for o in list(bpy.context.scene.objects):
    if o not in keep:bpy.data.objects.remove(o,do_unlink=True)

# Each cell uses the same authored mesh, fitted to a fixed photographic product
# tile. No reinterpretation of geometry, colors, or topology occurs here.
CELL_X=1.28;CELL_Y=.96
for row,col,r,category in selected:
    direction=Vector((.62,2.8,1.15)) if category=='wheels' else Vector((-2.1,1.8,1.5)) if category=='exhaust' else Vector((1.65,2.15,1.75))
    rotation=direction.to_track_quat('Z','Y').to_matrix().transposed().to_4x4()
    r.matrix_world=rotation@r.matrix_world;bpy.context.view_layer.update()
    meshes=[o for o in r.children_recursive if o.type=='MESH' and len(o.data.vertices)]
    points=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    lo=Vector([min(p[i] for p in points) for i in range(3)]);hi=Vector([max(p[i] for p in points) for i in range(3)])
    center=(lo+hi)*.5;size=hi-lo;scale=min(1.10/max(size.x,.001),.76/max(size.y,.001))
    r.matrix_world=Matrix.Translation(Vector(((col-5)*CELL_X,(3-row)*CELL_Y,.035)))@Matrix.Diagonal(Vector((scale,scale,scale,1)))@Matrix.Translation(-Vector((center.x,center.y,lo.z)))@r.matrix_world

scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=20;scene.cycles.use_denoising=True;scene.cycles.max_bounces=4
if os.environ.get('SLOT_FLEET_DEVICE')=='METAL':
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='METAL'
    if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
scene.render.resolution_x=2816;scene.render.resolution_y=1344;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('W40 catalogue softbox');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.72,.78,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
def area(location,power,size):
    bpy.ops.object.light_add(type='AREA',location=location);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area((0,-3,9),1800,12);area((-7,2,6),900,8);area((7,3,7),1100,8)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0));floor=bpy.context.object
m=bpy.data.materials.new('W40 matte stone catalogue');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.25,.285,.30,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.78;floor.data.materials.append(m)
bpy.ops.object.camera_add(location=(0,0,20));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=CELL_X*11;scene.camera=camera
scene.render.filepath='/tmp/slot08-workshop49-catalogue.png';bpy.ops.render.render(write_still=True)
print('WORKSHOP49_PREVIEW_READY',scene.render.filepath)
