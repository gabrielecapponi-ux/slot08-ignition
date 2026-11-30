"""Render the repeating 180 mm satin-carbon laminate swatch. Run blender -b -P this file."""
from pathlib import Path
import math
import subprocess
import tempfile
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SIZE = 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.use_denoising = False
scene.render.threads_mode = 'FIXED'
scene.render.threads = 4
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'

# Closed 2/2 twill in two diagonal axes. The narrow, uneven resin valleys and
# individual filaments alter the normal and roughness, not just the diffuse colour.
y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE
u = 24 * (x+y) + .07*np.sin(2*math.pi*(x+2*y))
v = 24 * (y-x) + .06*np.cos(2*math.pi*(2*x-y))
warp = (np.floor(u)-np.floor(v)) % 4 < 2
across = np.where(warp,u,v)
along = np.where(warp,v,u)
crown = np.maximum(0,np.sin(math.pi*(across % 1)))**.55
thread = np.cos(2*math.pi*(across*8+.12*np.sin(2*math.pi*along*.25)))
height = .34+.42*crown+.038*thread*crown
roughness = .38+.12*(1-crown)+.032*thread
tint = .011+.031*crown+.012*warp*crown+.0025*thread+.003*np.cos(2*math.pi*along*.25)
rgba = np.stack((height,roughness,tint,np.ones_like(x)),axis=-1).astype('float32')
image = bpy.data.images.new('Laminate • closed physical relief',SIZE,SIZE,float_buffer=True)
image.colorspace_settings.name = 'Non-Color'
image.pixels.foreach_set(rgba.ravel())

bpy.ops.mesh.primitive_plane_add(size=.18)
deck = bpy.context.object
# Plane exceeds the camera frame by one repeat on each side to avoid silhouette pixels.
deck.scale = (3,3,1)
mat = bpy.data.materials.new('Satin resin / graphite filaments')
mat.use_nodes = True
deck.data.materials.append(mat)
nodes,link = mat.node_tree.nodes,mat.node_tree.links.new
bsdf = nodes.get('Principled BSDF')
bsdf.inputs['Metallic'].default_value = .30
def socket(*names):
    return next(bsdf.inputs[n] for n in names if n in bsdf.inputs)
socket('Coat Weight','Clearcoat').default_value = .23
socket('Coat Roughness','Clearcoat Roughness').default_value = .31
uv = nodes.new('ShaderNodeTexCoord')
mapping = nodes.new('ShaderNodeVectorMath')
mapping.operation = 'SCALE'
mapping.inputs['Scale'].default_value = 3
link(uv.outputs['UV'],mapping.inputs[0])
sampler = nodes.new('ShaderNodeTexImage')
sampler.image = image
link(mapping.outputs['Vector'],sampler.inputs['Vector'])
channels = nodes.new('ShaderNodeSeparateXYZ')
link(sampler.outputs['Color'],channels.inputs[0])
bump = nodes.new('ShaderNodeBump')
bump.inputs['Distance'].default_value = .00052
bump.inputs['Strength'].default_value = .6
link(channels.outputs['X'],bump.inputs['Height'])
link(bump.outputs['Normal'],bsdf.inputs['Normal'])
link(channels.outputs['Y'],bsdf.inputs['Roughness'])
link(channels.outputs['Z'],bsdf.inputs['Base Color'])
bpy.ops.object.camera_add(location=(0,0,1))
camera = bpy.context.object
camera.data.type = 'ORTHO'
camera.data.ortho_scale = .18
camera.rotation_euler = (0,0,0)
scene.camera = camera
scene.world = bpy.data.worlds.new('Neutral overcast')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.52,.56,.6,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
for heading,tilt,energy in [(28,51,2.4),(-87,60,.8)]:
    bpy.ops.object.light_add(type='SUN',rotation=(math.radians(tilt),0,math.radians(heading)))
    bpy.context.object.data.energy=energy
    bpy.context.object.data.angle=math.radians(16)
with tempfile.TemporaryDirectory() as temp:
    out=Path(temp)/'laminate.png'
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)
    subprocess.run(['magick',str(out),'-strip','-sigmoidal-contrast','7x25%','-quality','88',str(ROOT/'assets'/'track-carbon.webp')],check=True)
