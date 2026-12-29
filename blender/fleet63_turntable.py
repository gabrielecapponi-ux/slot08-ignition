"""Bake rear chase views of the nine actual race bodies.

blender -b -t 3 -P blender/fleet63_turntable.py -- /tmp/slot-turntable [chassis ...]
python blender/race_turntable.py --pack /tmp/slot-turntable

The paint shader is magenta so its diffuse contribution can be separated from
white clearcoat glints, dark rubber and glass at run time. Each sheet contains
24 camera bearings. The optical axis intersects the body at z=55 mm.
"""
import math
import os
import json
import hashlib
import gzip
import re
import tempfile
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]
SOURCE=Path(os.environ.get('SLOT_FLEET_SOURCE',str(ROOT/'assets')))
COLS,ROWS=6,4
WIDTH,HEIGHT=320,216
SUPERSAMPLE=float(os.environ.get("SLOT_FLEET_SUPERSAMPLE", "1.5"))
SAMPLES=int(os.environ.get("SLOT_FLEET_SAMPLES", "48"))
METRES=.48
PITCH=math.radians(28)

if '--pack' in sys.argv:
    from PIL import Image
    folder=Path(sys.argv[sys.argv.index('--pack')+1])
    records=[]
    for path in sorted(folder.glob('fleet-*.png')):
        image=Image.open(path).convert('RGBA')
        target=(COLS*WIDTH,ROWS*HEIGHT)
        assert image.width/COLS==image.height/ROWS*WIDTH/HEIGHT
        # Downsample premultiplied RGBA so transparent edges never bleed black.
        # Denoising is performed on the Cycles path-traced result, not a median
        # filter that erases the panel seams, grille and fine wheel spokes.
        if image.size!=target:image=image.convert('RGBa').resize(target,Image.Resampling.LANCZOS).convert('RGBA')
        margins=[]
        for frame in range(COLS*ROWS):
            cell=image.getchannel('A').crop((frame%COLS*WIDTH,frame//COLS*HEIGHT,(frame%COLS+1)*WIDTH,(frame//COLS+1)*HEIGHT))
            bounds=cell.point(lambda a:255 if a>12 else 0).getbbox()
            assert bounds, (path.name,frame,'empty car')
            margin=min(bounds[0],bounds[1],WIDTH-bounds[2],HEIGHT-bounds[3])
            assert margin>=2, (path.name,frame,'clipped silhouette',bounds)
            margins.append(margin)
        out=SOURCE/'race-fleet'/path.with_suffix('.webp').name
        out.parent.mkdir(exist_ok=True)
        image.save(out, method=6, quality=96, alpha_quality=100, exact=True)
        source=SOURCE/('fleet-'+path.stem.split('-')[1]+'.glb')
        records.append({'file':out.name,'bytes':out.stat().st_size,'frames':COLS*ROWS,'tile':[WIDTH,HEIGHT],'minimum_silhouette_margin_px':min(margins),'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'render':json.loads(path.with_suffix('.json').read_text())})
        print(out.name,out.stat().st_size)
    (SOURCE/'race-fleet'/'photographic-manifest.json').write_text(json.dumps({'generator':'blender/fleet63_turntable.py','physicalTileWidthMetres':METRES,'pipeline':'Cycles supersampling, OpenImageDenoise, premultiplied-alpha Lanczos reduction','samples':SAMPLES,'supersample':SUPERSAMPLE,'sheets':records},indent=2)+'\n')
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
    bpy.ops.import_scene.gltf(filepath=str(SOURCE/f'fleet-{chassis}.glb'))
    assert bpy.data.objects.get('CAR_GT'), 'CAR_GT root missing from actual race body'
    for ob in bpy.context.scene.objects:
        if ob.type=='MESH':assert all(math.isfinite(v) for vert in ob.data.vertices for v in vert.co), ob.name
    if '-h' in identifier:install_grid_parts(int(identifier.split('-h')[1]))
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    # Metal accelerates this offline bake on supported Macs. CPU remains a
    # deterministic fallback; no preferences are saved outside this process.
    device=os.environ.get('SLOT_FLEET_DEVICE','METAL')
    try:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type=device;prefs.get_devices()
        available=any(d.type==device for d in prefs.devices)
        for d in prefs.devices:d.use=d.type==device
        scene.cycles.device='GPU' if available else 'CPU'
    except (TypeError,RuntimeError):scene.cycles.device='CPU'
    print('Bake device',scene.cycles.device,flush=True)
    scene.cycles.samples=SAMPLES
    scene.cycles.use_denoising=True
    scene.cycles.denoiser='OPENIMAGEDENOISE'
    scene.cycles.max_bounces=8
    scene.cycles.transparent_max_bounces=5
    scene.cycles.use_adaptive_sampling=True
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.resolution_x=round(COLS*WIDTH*SUPERSAMPLE)
    scene.render.resolution_y=round(ROWS*HEIGHT*SUPERSAMPLE)
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.65
    scene.world=bpy.data.worlds.new('Reflections from the track')
    scene.world.use_nodes=True
    world=scene.world.node_tree
    pano=world.nodes.new('ShaderNodeTexEnvironment')
    environment=Path(os.environ.get('SLOT_FLEET_HDR',str(ROOT/'assets'/'lighting'/'forest.hdr')))
    pano.image=bpy.data.images.load(str(environment))
    world.links.new(pano.outputs['Color'],world.nodes.get('Background').inputs['Color'])
    world.nodes.get('Background').inputs['Strength'].default_value=.48

    for mat in bpy.data.materials:
        if not mat.use_nodes:continue
        bs=mat.node_tree.nodes.get('Principled BSDF')
        if not bs:continue
        if mat.name.startswith('MAT_lime_enamel'):
            # The new bodies carry seams and shade in a neutral paint map: tint it.
            link=bs.inputs['Base Color'].links
            if link:
                mix=mat.node_tree.nodes.new('ShaderNodeVectorMath');mix.operation='MULTIPLY';mix.inputs[1].default_value=(.66,.008,.66)
                mat.node_tree.links.new(link[0].from_socket,mix.inputs[0]);mat.node_tree.links.new(mix.outputs[0],bs.inputs['Base Color'])
            bs.inputs['Base Color'].default_value=(.66,.008,.66,1)
            for name in ('Roughness','Metallic'):
                for old in list(bs.inputs[name].links):mat.node_tree.links.remove(old)
            bs.inputs['Coat Weight'].default_value=0
            bs.inputs['Coat Roughness'].default_value=.2
            bs.inputs['Metallic'].default_value=0
            bs.inputs['Roughness'].default_value=.36
            bs.inputs['IOR'].default_value=1.48
        if mat.name.startswith('MAT_smoked_glass'):
            bs.inputs['Base Color'].default_value=(.028,.047,.061,1)
            bs.inputs['Roughness'].default_value=.065
            bs.inputs['IOR'].default_value=1.5
            bs.inputs['Alpha'].default_value=.86
        if mat.name.startswith('MAT_vulcanized_rubber'):
            bs.inputs['Metallic'].default_value=0
            bs.inputs['Roughness'].default_value=.72
        if mat.name.startswith('MAT_carbon'):
            bs.inputs['Metallic'].default_value=.08
            bs.inputs['Roughness'].default_value=.32
            bs.inputs['Coat Weight'].default_value=.55
        if mat.name.startswith('MAT_forged_aluminium'):
            bs.inputs['Roughness'].default_value=.24
            bs.inputs['Metallic'].default_value=.95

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
        ('Daylight key',(42,-26,-38),1.8,1.5,(1,.96,.90)),
        ('Open sky fill',(-48,22,25),.28,38,(.78,.88,1)),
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
    (folder/f'fleet-{identifier}.json').write_text(json.dumps({'chassis':identifier,'blender':bpy.app.version_string,'samples':SAMPLES,'supersample':SUPERSAMPLE,'denoiser':'OpenImageDenoise','device':scene.cycles.device,'physicalTileWidthMetres':METRES,'size':[scene.render.resolution_x,scene.render.resolution_y],'source':f'assets/fleet-{chassis}.glb','environment':environment.name,'environment_sha256':hashlib.sha256(environment.read_bytes()).hexdigest()},indent=2))
    print('Rendered race fleet',chassis,flush=True)

for identifier in (args[1:] or [str(n) for n in range(9)]):bake(identifier)
