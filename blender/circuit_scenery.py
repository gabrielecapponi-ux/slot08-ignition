"""Blender source for the club facilities and their eight-direction software atlas.
Run: blender -b -t 4 --python-exit-code 1 -P blender/circuit_scenery.py
Requires ImageMagick for the final alpha WebP atlas. The pine-needles.webp
cutout assembles scanned twigs from Poly Haven's CC0 Pine Sapling Medium.
https://polyhaven.com/a/pine_sapling_medium
"""
import bpy
import json
import math
import random
import subprocess
import tempfile
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
CELL = 224
# Hex sRGB chips are shared with Three. Blender's material inputs take linear light.
palette = {
    'galvanized': ('9faeb0', .72, .38), 'paint': ('e8e2ce', .15, .50),
    'blue': ('286286', .28, .36), 'seats': ('416e7b', .05, .48),
    'steps': ('96948a', .02, .91), 'frame': ('374448', .65, .49),
    'window': ('39616b', .54, .20), 'roof': ('788888', .64, .44),
    'red': ('b64832', .16, .53), 'lamp': ('fff0b5', .20, .19),
    'bark': ('664e39', .0, .91), 'needles': ('ffffff', .0, .94),
}
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
materials = {}
def linear(c):
    c = int(c, 16) / 255
    return c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4
for key, (rgb, metal, rough) in palette.items():
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = tuple(linear(rgb[i:i+2]) for i in (0,2,4))+(1,)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if key == 'needles':
        leaf=m.node_tree.nodes.new('ShaderNodeTexImage')
        leaf.image=bpy.data.images.load(str(ROOT/'assets/circuit/pine-needles.webp'))
        m.node_tree.links.new(leaf.outputs['Color'],bsdf.inputs['Base Color'])
        m.node_tree.links.new(leaf.outputs['Alpha'],bsdf.inputs['Alpha'])
    materials[key] = m

# Two double-sided planes cross along each bough. Both use the scanned twig
# alpha so crests, gaps between needles and shadows survive at close range.
needle_mesh=bpy.data.meshes.new('Crossed needle bough')
needle_mesh.from_pydata([(-.5,0,-.5),(.5,0,-.5),(.5,0,.5),(-.5,0,.5),
                         (0,-.5,-.5),(0,.5,-.5),(0,.5,.5),(0,-.5,.5)],
                        [],[(0,1,2,3),(4,5,6,7)])
uv=needle_mesh.uv_layers.new()
for face in needle_mesh.polygons:
    for corner,coord in zip(face.loop_indices,[(0,0),(1,0),(1,1),(0,1)]):
        uv.data[corner].uv=coord
needle_mesh.materials.append(materials['needles'])

models = {}
collections = {}
# Shared primitives are combined into spatial instancing batches in the game.
def begin(key, span, center):
    global active
    active = key
    models[key] = dict(span=span, center=center, parts=[])
    collections[key] = bpy.data.collections.new(key)
    scene.collection.children.link(collections[key])

def part(shape, mat, pos, size, quat=None):
    if shape == 'box':
        bpy.ops.mesh.primitive_cube_add(size=1)
    elif shape == 'post':
        bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=.5,depth=1)
    if shape == 'spray':
        obj = bpy.data.objects.new('Needle bough',needle_mesh)
    else:
        obj = bpy.context.object
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collections[active].objects.link(obj)
    obj.name = mat
    obj.location = pos
    obj.scale = size
    obj.rotation_mode = 'QUATERNION'
    if quat is not None:
        obj.rotation_quaternion = quat
    q=obj.rotation_quaternion
    models[active]['parts'].append([shape,mat,*[round(float(v),5) for v in [*pos,*size,q.x,q.y,q.z,q.w]]])
    if shape != 'spray':
        obj.data.materials.append(materials[mat])
    return obj

def box(mat,x,y,z,w,d,h):
    return part('box',mat,(x,y,z),(w,d,h))

def bar(mat,a,b,diam):
    a,b=Vector(a),Vector(b)
    v=b-a
    return part('post',mat,(a+b)/2,(diam,diam,v.length),v.to_track_quat('Z','Y'))

begin('stand', 2.86, .48)
box('steps',0,0,.045,2.16,.79,.09)
for row in range(3):
    y=-.22+row*.23
    z=.12+row*.115
    box('steps',0,y,z*.5,2.12,.23,z)
    box('galvanized',0,y-.114,z-.01,2.13,.016,.017)
    for seat in range(10):
        if seat==5: continue
        x=-.91+seat*.201
        material='blue' if (row+seat)%3 else 'seats'
        box(material,x,y,z+.033,.163,.13,.036)
        box(material,x,y+.065,z+.09,.163,.021,.104)
for x in (-1,-.33,.33,1):
    bar('frame',(x,.31,.13),(x,.31,.97),.033)
    bar('galvanized',(x,.31,.59),(x,-.30,.87),.021)
    bar('frame',(x,.35,.96),(x,-.43,.87),.03)
for x in (-1.04,1.04):
    for y in (-.35,.35):
        bar('galvanized',(x,y,.08),(x,y,.55 if y>0 else .30),.016)
    bar('galvanized',(x,-.35,.30),(x,.35,.55),.019)
box('roof',0,-.035,.922,2.26,.86,.05)
for n in range(8):
    box('galvanized',0,-.40+n*.103,.950,2.25,.018,.011)
box('blue',0,-.474,.904,2.28,.034,.10)
box('paint',0,-.493,.900,2.11,.009,.018)

begin('post',1.82,.47)
box('steps',0,0,.075,1.12,.65,.15)
box('paint',0,.045,.46,.94,.48,.63)
box('blue',0,-.2,.255,.96,.041,.115)
for x in (-.29,0,.29):
    box('window',x,-.205,.567,.257,.019,.255)
    box('galvanized',x,-.221,.42,.27,.033,.019)
for x in (-.474,.474):
    box('window',x,.044,.567,.019,.34,.255)
box('frame',0,.02,.77,1.10,.66,.045)
box('roof',0,.025,.80,1.14,.70,.037)
bar('galvanized',(.38,.20,.76),(.38,.20,1.17),.014)
box('red',-.52,-.25,.235,.065,.061,.16)

begin('lights',2.54,.83)
box('steps',0,0,.062,.35,.31,.124)
bar('galvanized',(0,0,.06),(0,0,1.64),.066)
bar('frame',(-.26,0,1.59),(.26,0,1.59),.037)
for x in (-.17,.17):
    box('frame',x,0,1.67,.27,.13,.14)
    box('lamp',x,-.069,1.66,.235,.013,.102)
    for slit in (-.06,0,.06):
        box('galvanized',x+slit,-.082,1.66,.007,.012,.096)
    box('frame',x,-.04,1.753,.29,.21,.014)
box('frame',.045,0,.27,.105,.12,.18)

begin('pine',2.42,.85)
rng=random.Random(843)
bar('bark',(0,0,0),(.026,-.012,1.59),.059)

def foliage(root,tip,width):
    v=tip-root
    part('spray','needles',(root+tip)/2,(width,width*.76,v.length),v.to_track_quat('Z','Y'))

# Old lower boughs droop, while new growth turns upward near the uneven crown.
for level in range(9):
    z=.29+level*.146
    radius=.47*max(.20,1-level/10)
    count=5 if level<6 else 4
    for branch in range(count):
        a=branch*math.tau/count+level*1.53+rng.uniform(-.27,.27)
        outward=Vector((math.cos(a),math.sin(a),0))
        side=Vector((-outward.y,outward.x,0))
        shoulder=Vector((.016*z,0,z+rng.uniform(-.030,.032)))
        reach=radius*rng.uniform(.76,1.20)
        elbow=shoulder+outward*reach*.59+Vector((0,0,-.06+level*.004))
        end=elbow+outward*reach*.48+Vector((0,0,.04+level*.006))
        bar('bark',shoulder,elbow,.020*(1-level*.07))
        foliage(shoulder+outward*.04,end,reach*.76)
        for flank in (-1,1):
            base=shoulder+(elbow-shoulder)*rng.uniform(.24,.58)
            tip=base+outward*reach*.65+flank*side*reach*rng.uniform(.36,.57)
            tip.z+=rng.uniform(.035,.12)+level*.005
            foliage(base,tip,reach*rng.uniform(.54,.72))
foliage(Vector((.022,-.009,1.38)),Vector((.04,-.012,1.69)),.14)

def export_data():
    out = ROOT/'src/render/circuit-scenery-models.js'
    out.write_text('// Generated by blender/circuit_scenery.py (Blender Z-up).\n'
                   +'export const sceneryPalette='+json.dumps(palette,separators=(',',':'))+';\n'
                   +'export const sceneryModels='+json.dumps(models,separators=(',',':'))+';\n')
export_data()

scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=False
scene.render.resolution_x=scene.render.resolution_y=CELL
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.world=bpy.data.worlds.new('Open sky')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.72,.82,1,1)
bg.inputs[1].default_value=.75
def area(name,pos,energy,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color
    lamp=bpy.data.objects.new(name,data);scene.collection.objects.link(lamp);lamp.location=pos
    lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
area('Sun softbox',(-3,-4,6),610,3.3,(1,.86,.65))
area('Bounce',(2,3,3),140,4,(.76,.88,1))
camdata=bpy.data.cameras.new('Atlas camera');camdata.type='ORTHO'
cam=bpy.data.objects.new('Atlas camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
with tempfile.TemporaryDirectory(prefix='slot08-scenery-') as tmp:
    tiles=[]
    for key,model in models.items():
        # Accept more transparent bounces between needles to preserve fine open silhouettes.
        scene.cycles.samples=64 if key=='pine' else 12
        scene.cycles.transparent_max_bounces=16 if key=='pine' else 8
        for name,collection in collections.items():
            collection.hide_render=name!=key
        for n in range(8):
            a=n*math.tau/8
            center=Vector((0,0,model['center']))
            eye=Vector((math.sin(a),-math.cos(a),.14)).normalized()
            cam.location=center+eye*5
            cam.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
            camdata.ortho_scale=model['span']
            path=Path(tmp)/(key+str(n)+'.png')
            scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);tiles.append(str(path))
    output=ROOT/'assets/circuit/facilities.webp'
    output.parent.mkdir(exist_ok=True)
    subprocess.run(['magick','montage',*tiles,'-background','none','-geometry','+0+0','-tile','8x4','-quality','87',str(output)],check=True)
