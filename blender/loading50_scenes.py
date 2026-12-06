"""Render lightweight loading illustrations from the actual shipped Blender fleet.

blender --background --factory-startup --python blender/loading_scenes.py
Outputs PNG intermediates to the OS temporary directory; package using Pillow.
"""
import gzip
import os
import sys
import math
import tempfile
from pathlib import Path
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
SOURCE=Path(os.environ.get('SLOT_FLEET_SOURCE',str(ROOT/'assets')))
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet48_livery import install as install_livery
OUT=Path(tempfile.gettempdir())/'slot08-loading50-renders';OUT.mkdir(exist_ok=True)

def material(name,color,roughness=.4,metallic=0):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Roughness'].default_value=roughness;bs.inputs['Metallic'].default_value=metallic
    return mat

def cube(name,location,scale,mat,bevel=.004):
    bpy.ops.mesh.primitive_cube_add(size=1,location=location)
    obj=bpy.context.object;obj.name=name;obj.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod=obj.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=3
        obj.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return obj

def start(theme):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene;scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    if os.environ.get('SLOT_FLEET_DEVICE')=='METAL':
        prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
        for d in prefs.devices:d.use=d.type=='METAL'
        if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
    scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.cycles.max_bounces=6
    scene.render.resolution_x=int(os.environ.get('SLOT_LOADING_WIDTH','960'));scene.render.resolution_y=scene.render.resolution_x*9//16;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=0
    world=bpy.data.worlds.new('Original photographic HDR');world.use_nodes=True;scene.world=world
    environment=world.node_tree.nodes.new('ShaderNodeTexEnvironment')
    environment.image=bpy.data.images.load(str(ROOT/'assets'/'lighting'/(theme+'.hdr')))
    world.node_tree.links.new(environment.outputs['Color'],world.node_tree.nodes.get('Background').inputs['Color'])
    world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.65
    bpy.ops.object.light_add(type='AREA',location=(.2,-.25,1.3))
    light=bpy.context.object;light.data.energy=45;light.data.shape='DISK';light.data.size=1.2
    light.rotation_euler=(0,0,0)
    return scene

def car(chassis,color,position=(0,0,0),angle=0):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(SOURCE/f'fleet-{chassis}.glb'))
    imported=set(bpy.data.objects)-before
    root=next(obj for obj in imported if obj.parent is None and obj.name.startswith('CAR_GT'))
    assert install_livery(SOURCE/'fleet50'if(SOURCE/'fleet50/liveries48').exists()else SOURCE,chassis,root)
    root.location=position;root.rotation_euler[2]=angle
    for obj in imported:
        if obj.type!='MESH':continue
        for slot in obj.material_slots:
            mat=slot.material
            if not mat or not mat.use_nodes:continue
            bs=mat.node_tree.nodes.get('Principled BSDF')
            if not bs:continue
            if mat.name.startswith('MAT_lime_enamel'):
                # Import may reuse a previous car's material; keep paint independent.
                mat=mat.copy();slot.material=mat;bs=mat.node_tree.nodes.get('Principled BSDF')
                bs.inputs['Base Color'].default_value=(*color,1)
                bs.inputs['Coat Weight'].default_value=.95;bs.inputs['Coat Roughness'].default_value=.09
                bs.inputs['Roughness'].default_value=.24;bs.inputs['Metallic'].default_value=0
            if mat.name.startswith('MAT_smoked_glass'):
                bs.inputs['Roughness'].default_value=.07
            if mat.name.startswith('MAT_vulcanized_rubber'):
                bs.inputs['Roughness'].default_value=.72;bs.inputs['Metallic'].default_value=0
    return root

def camera(location,aim,lens=48,aperture=7):
    bpy.ops.object.camera_add(location=location);cam=bpy.context.object
    cam.rotation_euler=(Vector(aim)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens;cam.data.clip_start=.01;cam.data.clip_end=200
    cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(Vector(aim)-cam.location).length
    cam.data.dof.aperture_fstop=aperture;bpy.context.scene.camera=cam

def render(name):
    bpy.context.scene.render.filepath=str(OUT/(name+'.png'))
    if name=='workshop'and os.environ.get('SLOT_LOADING_MASTER'):
        bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.environ['SLOT_LOADING_MASTER'])
    bpy.ops.render.render(write_still=True)
    print('LOADING_RENDER',name,flush=True)

def tarmac():
    mat=material('Fine miniature asphalt',(.025,.032,.039),.67)
    nodes=mat.node_tree.nodes;noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1400
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.24;bump.inputs['Distance'].default_value=.0003
    mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    mat.node_tree.links.new(bump.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
    return mat

scene=start('studio')
table=material('Satin graphite workbench',(.052,.073,.085),.31,.45)
cube('Workshop bench',(0,0,-.025),(3,2,.05),table)
car(0,(.014,.29,.62))
red=material('Tool cabinet red',(.48,.025,.018),.28,.45)
metal=material('Brushed alloy',(.38,.43,.48),.25,.85)
cube('Workshop cabinet',(-.34,.4,.15),(.32,.16,.3),red)
for z in [.07,.12,.17,.22]:cube('Drawer pull',(-.34,.312,z),(.23,.008,.009),metal,.001)
cube('Steel parts tray',(.05,.3,.012),(.38,.16,.02),metal)
with tempfile.NamedTemporaryFile(suffix='.glb') as temporary:
    temporary.write(gzip.decompress((ROOT/'assets'/'workshop49'/'parts.glb.gz').read_bytes()));temporary.flush()
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=temporary.name)
    for obj in [obj for obj in set(bpy.data.objects)-before if obj.parent is None]:
        if obj.name=='PART_wheels_4':
            obj.location=(.05,.3,0);obj.scale=(.7,.7,.7)
            bpy.context.view_layer.update()
            minimum=min((part.matrix_world@Vector(corner)).z for part in obj.children_recursive if part.type=='MESH' for corner in part.bound_box)
            obj.location.z+=.023-minimum
        else:
            for child in list(obj.children_recursive):bpy.data.objects.remove(child,do_unlink=True)
            bpy.data.objects.remove(obj,do_unlink=True)
camera((.64,-.67,.33),(0,.035,.065),55,5.6)
if not os.environ.get('SLOT_LOADING_SKIP_WORKSHOP'):render('workshop')
if os.environ.get('SLOT_LOADING_ONLY')=='workshop':sys.exit(0)

scene=start('forest')
asphalt=tarmac();rail=material('Nickel conductors',(.4,.46,.49),.22,.95)
groove=material('Guide slots',(.003,.004,.005),.8)
cube('Starting straight',(-.6,0,-.015),(5,1.3,.03),asphalt)
for y in [-.42,-.14,.14,.42]:
    cube('Guide slot',(-.6,y,.001),(5,.004,.002),groove,0)
    for side in [-1,1]:cube('Power conductor',(-.6,y+side*.009,.002),(5,.003,.001),rail,0)
    cube('Starting mark',(.45,y-.08,.003),(.06,.005,.001),material('White road paint',(.84,.86,.81),.6),0)
for chassis,color,position in [(0,(.30,.65,.012),(.25,-.42,.004)),(3,(.8,.11,.015),(-.03,-.14,.004)),(5,(.025,.36,.78),(-.28,.14,.004)),(8,(.52,.012,.22),(-.53,.42,.004))]:
    car(chassis,color,position)
camera((1.25,-1.35,.8),(0,-.08,.04),48,8);render('grid')

scene=start('forest')
earth=material('Circuit earth',(.08,.11,.055),.95)
image=earth.node_tree.nodes.new('ShaderNodeTexImage')
image.image=bpy.data.images.load(str(ROOT/'assets'/'biomes'/'ground'/'woodland.webp'))
coords=earth.node_tree.nodes.new('ShaderNodeTexCoord');scale=earth.node_tree.nodes.new('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs[3].default_value=9
earth.node_tree.links.new(coords.outputs['Generated'],scale.inputs[0]);earth.node_tree.links.new(scale.outputs[0],image.inputs['Vector'])
earth.node_tree.links.new(image.outputs['Color'],earth.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
cube('Terrain',(0,0,-.045),(18,18,.05),earth)
asphalt=tarmac();rail=material('Nickel conductors',(.44,.49,.5),.23,.95)
groove=material('Guide slots',(.002,.003,.004),.8)
def loop(name,offset,width,height,mat):
    vertices=[];faces=[];steps=180
    for i in range(steps):
        angle=2*math.pi*i/steps
        for side in [-1,1]:
            vertices.append(((1.12+offset+side*width/2)*math.cos(angle),(.61+offset+side*width/2)*math.sin(angle),height))
    for i in range(steps):
        a=i*2;b=((i+1)%steps)*2;faces.append((a,b,b+1,a+1))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.materials.append(mat)
    obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
loop('Sweeping four-lane circuit',0,.56,0,asphalt)
for offset in [-.21,-.07,.07,.21]:
    loop('Guide groove',offset,.004,.0005,groove)
    for side in [-1,1]:loop('Nickel rail',offset+side*.009,.003,.001,rail)
car(2,(.66,.025,.012),(.11,-.68,.004),0)
before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets'/'botanical.glb'))
trees=sorted([obj for obj in set(bpy.data.objects)-before if obj.parent is None],key=lambda obj:obj.name)
for obj,position in zip(trees,[(-1.6,.6,0),(1.4,.85,0),(-.6,1.2,0),(.7,1.2,0)]):
    obj.location=position;obj.scale=(.48,.48,.48)
camera((2.3,-2.7,2.35),(0,0,.02),48,11);render('track')
