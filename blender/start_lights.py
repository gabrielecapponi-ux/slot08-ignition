"""Render the off/on rows of SLOT 08's starting signal. Run blender -b -P blender/start_lights.py."""
import bpy
import math
import tempfile
from pathlib import Path
from mathutils import Vector
from PIL import Image, ImageChops, ImageFilter

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
root = Path(__file__).resolve().parents[1]

def material(name, color, metal=0, rough=.35):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    for key, value in [('Base Color', (*color, 1)), ('Metallic', metal), ('Roughness', rough)]:
        bsdf.inputs[key].default_value = value
    return m

coat = material('Powder coated housing', (.045,.051,.055), .55, .36)
rubber = material('Rubber gasket', (.01,.013,.016), .03, .63)
aluminium = material('Machined collars', (.41,.44,.46), .9, .28)
reflector = material('Optical cup', (.35,.07,.045), .88, .18)
lens = material('LED epoxy', (.20,.013,.006), .1, .16)
diodes = lens.node_tree.nodes.get('Principled BSDF')
diodes.inputs['Emission Color'].default_value = (1,.015,.004,1)

def finish(name, m, bevel=0):
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    if bevel:
        mod = o.modifiers.new('Radiused edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        o.modifiers.new('Normals', 'WEIGHTED_NORMAL')
    return o

def box(name, loc, size, m, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o = bpy.context.object
    o.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name,m,bevel)

def disc(name, loc, radius, depth, m, sides=64, bevel=.012):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius,depth=depth,
        rotation=(math.pi/2,0,0),location=loc)
    return finish(name,m,bevel)

def inst(mesh,name,position,scale=(1,1,1)):
    o = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(o)
    o.location = position
    o.scale = scale
    return o

def visor(cx):
    verts, faces = [], []
    count = 32
    for i in range(count+1):
        a = -.18 + i*(math.pi+.36)/count
        drop = .17 + .20*max(0,math.sin(a))
        for y in [0,-drop]:
            verts.append((cx+.45*math.cos(a),-.21+y,.45*math.sin(a)))
    for i in range(count):
        faces.append((i*2,i*2+1,i*2+3,i*2+2))
    mesh = bpy.data.meshes.new('Rolled sheet')
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(coat)
    o = inst(mesh,'Weather visor',(0,0,0))
    o.modifiers.new('Cast lip','SOLIDIFY').thickness=.018
    for f in mesh.polygons:
        f.use_smooth=True

box('Folded backplate',(0,.07,0),(5.25,.22,1.0),coat,.055)
box('Mounting rail',(0,.055,-.43),(5.45,.13,.105),aluminium,.02)
for x in (-2.36,2.36):
    box('Yoke',(x,.12,.51),(.17,.21,.23),aluminium,.03)
    disc('Hanger bolt',(x,-.006,.49),.055,.04,aluminium,6,.008)
for i in range(5):
    x=(i-2)*1.06
    box('Die cast pod',(x,-.075,0),(.98,.20,1.00),coat,.085)
    disc('Outer gasket',(x,-.19,0),.445,.08,rubber)
    disc('Lip',(x,-.24,0),.402,.035,aluminium)
    disc('Dark face',(x,-.261,0),.378,.035,rubber)
    visor(x)
    for u in (-.405,.405):
        for v in (-.411,.411):
            disc('Fixing',(x+u,-.181,v),.023,.02,aluminium,6,.002)
# Individual reflector cups and epoxy lenses, instanced to keep the bake inexpensive.
cup=disc('Reflector',(0,0,0),.035,.014,reflector,16,0)
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8)
led=finish('LED',lens)
for i in range(5):
    cx=(i-2)*1.06
    for row in range(-4,5):
        for col in range(-5,6):
            u=(col+(row%2)*.5)*.078
            v=row*.06755
            if math.hypot(u,v)>.333:
                continue
            # The very slight convex shell catches a different reflection in every column.
            front=-.282-.022*(1-(u*u+v*v)/.12)
            inst(cup.data,'Cup',(cx+u,front,v)).rotation_euler=cup.rotation_euler
            inst(led.data,'Diode',(cx+u,front-.011,v),(.026,.013,.026))
bpy.data.objects.remove(cup,do_unlink=True)
bpy.data.objects.remove(led,do_unlink=True)
def light(name,loc,energy,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.size=size;data.color=color
    obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=loc
    obj.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
light('Open sky',(-2.0,-2.8,4.0),320,4.5,(.81,.89,1))
light('Pit wall',(4,-1.8,1.8),190,4.0,(1,.92,.78))
light('Ambient bounce',(0,-3,-2.4),105,4.0,(.75,.82,.90))
world=bpy.data.worlds.new('Paddock daylight');scene.world=world
world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.4,.47,.53,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.3
cam=bpy.data.cameras.new('Grid lens');obj=bpy.data.objects.new('Grid lens',cam);scene.collection.objects.link(obj)
obj.location=(0,-9,-.65);obj.rotation_euler=(Vector((0,-.10,.045))-obj.location).to_track_quat('-Z','Y').to_euler()
cam.type='ORTHO';cam.ortho_scale=5.6;scene.camera=obj
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.resolution_x=840;scene.render.resolution_y=192;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
def pack_signal(atlas, destination):
    width,height=atlas.size
    off=atlas.crop((0,0,width,height//2))
    on=atlas.crop((0,height//2,width,height))
    spread=ImageChops.subtract(on.getchannel('R'),off.getchannel('R')).filter(ImageFilter.GaussianBlur(2.4))
    red,green,blue,alpha=on.split()
    # LED light scatters inside each lens and the nearby visor, not over the track.
    glow=spread.point(lambda v: int(v*.48))
    on=Image.merge('RGBA',(ImageChops.add(red,glow),
        ImageChops.add(green,glow.point(lambda v:int(v*.075))),blue,alpha))
    atlas.paste(on,(0,height//2))
    atlas.quantize(colors=256,method=Image.Quantize.FASTOCTREE).save(destination,optimize=True)

with tempfile.TemporaryDirectory() as temporary:
    atlas=Image.new('RGBA',(840,384))
    for row,power in enumerate([0,5]):
        diodes.inputs['Emission Strength'].default_value=power
        file=Path(temporary)/f'{row}.png';scene.render.filepath=str(file)
        bpy.ops.render.render(write_still=True)
        with Image.open(file) as image: atlas.paste(image,(0,row*192))
    pack_signal(atlas,root/'assets/grid-signal.png')
