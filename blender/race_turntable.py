"""Bake rear chase views of the nine actual race bodies.

blender -b -t 3 -P blender/race_turntable.py -- /tmp/slot-turntable [chassis ...]
python blender/race_turntable.py --pack /tmp/slot-turntable

The paint shader is magenta so its diffuse contribution can be separated from
white clearcoat glints, dark rubber and glass at run time. Each sheet contains
24 camera bearings. The optical axis intersects the body at z=55 mm.
"""
import math
import gzip
import re
import tempfile
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]
COLS,ROWS=6,4
WIDTH,HEIGHT=320,216
METRES=.405
PITCH=math.radians(28)

if '--pack' in sys.argv:
    from PIL import Image,ImageFilter
    folder=Path(sys.argv[sys.argv.index('--pack')+1])
    for path in sorted(folder.glob('fleet-*.png')):
        image=Image.open(path).convert('RGBA')
        assert image.size==(COLS*WIDTH,ROWS*HEIGHT)
        # A light edge-preserving mixture tames high-frequency Monte Carlo noise.
        alpha=image.getchannel('A')
        color=image.convert('RGB')
        color=Image.blend(color,color.filter(ImageFilter.MedianFilter(3)),.68)
        image=color.convert('RGBA');image.putalpha(alpha)
        out=ROOT/'assets'/'race-fleet'/path.with_suffix('.webp').name
        out.parent.mkdir(exist_ok=True)
        image.save(out, method=6, quality=93, alpha_quality=100)
        print(out.name,out.stat().st_size)
    sys.exit(0)

import bpy
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
folder=Path(args[0]);folder.mkdir(parents=True,exist_ok=True)

def install_grid_parts(level):
    wanted={'PART_hood_'+str((level+1)//2),'PART_wheels_'+str((level+1)//2),
            'PART_exhaust_'+str(level//2),'PART_aero_'+str(level//2)}
    for obj in list(bpy.context.scene.objects):
        if re.match(r'^GT_(tyre|alloy|wheel_spoke|brake_caliper|splitter|side_skirt|tailpipe)',obj.name):
            bpy.data.objects.remove(obj,do_unlink=True)
    with tempfile.NamedTemporaryFile(suffix='.glb') as asset:
        asset.write(gzip.decompress((ROOT/'assets'/'parts.glb.gz').read_bytes()))
        asset.flush()
        bpy.ops.import_scene.gltf(filepath=asset.name)
    remove=[obj for obj in bpy.context.scene.objects if obj.parent is None and obj.name.startswith('PART_') and obj.name not in wanted]
    for obj in remove:
        for child in list(obj.children_recursive):bpy.data.objects.remove(child,do_unlink=True)
        bpy.data.objects.remove(obj,do_unlink=True)

def bake(identifier):
    chassis=int(identifier.split('-')[0])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets'/f'fleet-{chassis}.glb'))
    if '-h' in identifier:install_grid_parts(int(identifier.split('-h')[1]))
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=4
    scene.cycles.transparent_max_bounces=5
    scene.cycles.use_adaptive_sampling=True
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.resolution_x=COLS*WIDTH
    scene.render.resolution_y=ROWS*HEIGHT
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    scene.world=bpy.data.worlds.new('Reflections from the track')
    scene.world.use_nodes=True
    world=scene.world.node_tree
    pano=world.nodes.new('ShaderNodeTexEnvironment')
    pano.image=bpy.data.images.load(str(ROOT/'assets'/'biomes'/'location-forest.webp'))
    world.links.new(pano.outputs['Color'],world.nodes.get('Background').inputs['Color'])
    world.nodes.get('Background').inputs['Strength'].default_value=.86

    for mat in bpy.data.materials:
        if not mat.use_nodes:continue
        bs=mat.node_tree.nodes.get('Principled BSDF')
        if not bs:continue
        if mat.name.startswith('MAT_lime_enamel'):
            bs.inputs['Base Color'].default_value=(.66,.008,.66,1)
            bs.inputs['Coat Weight'].default_value=1
            bs.inputs['Coat Roughness'].default_value=.085
            bs.inputs['Metallic'].default_value=.24
            bs.inputs['Roughness'].default_value=.26
        if mat.name.startswith('MAT_smoked_glass'):
            bs.inputs['Base Color'].default_value=(.057,.088,.107,1)
            bs.inputs['Roughness'].default_value=.11

    # Rotate identical instances around their guide. Each cell has the same
    # orthographic scale and shadow/reflection illumination.
    bodies=bpy.data.collections.new('Fleet geometry')
    for obj in list(scene.objects):
        for collection in list(obj.users_collection):collection.objects.unlink(obj)
        bodies.objects.link(obj)
    # The Group C diffuser projects lowest at a three-quarter rear bearing.
    aim=Vector((0,0,.052 if chassis==7 else .055))
    back=Vector((-math.cos(PITCH),0,math.sin(PITCH)))
    quat=(-back).to_track_quat('-Z','Y')
    right=quat@Vector((1,0,0));up=quat@Vector((0,1,0))
    for index in range(COLS*ROWS):
        col=index%COLS;row=index//COLS
        # Screen-positive angle means the eye is on the driver's right.
        obj=bpy.data.objects.new('Bearing %02d'%index,None)
        obj.instance_type='COLLECTION';obj.instance_collection=bodies
        scene.collection.objects.link(obj)
        # Separate cells in camera-space depth as well as XY so no neighbouring
        # car casts onto its view. Orthographic image positions stay unchanged.
        obj.location=right*((col-(COLS-1)/2)*METRES)+up*(((ROWS-1)/2-row)*METRES*HEIGHT/WIDTH)+back*((row*COLS+col)*2)
        obj.rotation_euler[2]=-2*math.pi*index/(COLS*ROWS)

    for name,rotation,power,spread,tint in [
        ('Late afternoon key',(42,-26,-38),2.7,12,(1,.92,.80)),
        ('Cool skylight',(-48,22,25),.75,42,(.73,.87,1)),
    ]:
        bpy.ops.object.light_add(type='SUN')
        lamp=bpy.context.object;lamp.name=name;lamp.data.energy=power
        lamp.data.angle=math.radians(spread);lamp.data.color=tint
        lamp.rotation_euler=tuple(math.radians(v) for v in rotation)
    bpy.ops.object.camera_add(location=aim+back*70)
    cam=bpy.context.object;cam.rotation_euler=quat.to_euler();cam.data.type='ORTHO'
    cam.data.ortho_scale=METRES*COLS;cam.data.clip_end=90
    scene.camera=cam
    scene.render.filepath=str(folder/f'fleet-{identifier}.png')
    bpy.ops.render.render(write_still=True)
    print('Rendered race fleet',chassis,flush=True)

for identifier in (args[1:] or [str(n) for n in range(9)]+['0-h4','0-h5']):bake(identifier)
