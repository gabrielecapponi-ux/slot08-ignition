"""Photographs of the nine real race bodies, from the same GLBs the game loads.
blender -b -t 4 --factory-startup -P scripts/art/pictures63.py -- MODELS OUT [chassis ...]
python3 scripts/art/pictures63.py --pack OUT
MODELS holds fleet-N.glb. Cards: 640x304 dark studio. Catalogue: 256x128 cut out.
The turntable of the 2D view is blender/fleet63_turntable.py.
"""
import sys,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
if '--pack' in sys.argv:
    from PIL import Image
    d=Path(sys.argv[sys.argv.index('--pack')+1]);cards=Image.new('RGB',(1920,912));cat=Image.new('RGBA',(768,384))
    for i in range(9):
        cards.paste(Image.open(d/f'card-{i}.png').convert('RGB').resize((640,304),Image.Resampling.LANCZOS),(i%3*640,i//3*304))
        cut=Image.open(d/f'cut-{i}.png').convert('RGBA');box=cut.getchannel('A').point(lambda a:255 if a>10 else 0).getbbox();cut=cut.crop(box).convert('RGBa');k=min(244/cut.width,116/cut.height)
        cut=cut.resize((round(cut.width*k),round(cut.height*k)),Image.Resampling.LANCZOS).convert('RGBA');cat.paste(cut,(i%3*256+(256-cut.width)//2,i//3*128+(128-cut.height)//2))
    cards.save(ROOT/'assets/garage60/cars.webp',quality=90,method=6);cat.save(ROOT/'assets/fleet-catalog.webp',quality=92,alpha_quality=100,method=6)
    print('schede',(ROOT/'assets/garage60/cars.webp').stat().st_size,'catalogo',(ROOT/'assets/fleet-catalog.webp').stat().st_size);raise SystemExit
import bpy
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:];src,out=Path(a[0]),Path(a[1]);out.mkdir(parents=True,exist_ok=True)
PAINT=['f0ae00','565d43','1f5fb8','e4e1d8','a80f18','c8480f','b8934a','175f80','2a2d32']
lin=lambda h:[(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[j:j+2],16)/255 for j in (0,2,4))]
def shoot(i):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(src/f'fleet-{i}.glb'));s=bpy.context.scene
    M=[o for o in bpy.data.objects if o.type=='MESH'];P=[o.matrix_world@Vector(v) for o in M for v in o.bound_box];lo=Vector([min(p[k] for p in P) for k in range(3)]);hi=Vector([max(p[k] for p in P) for k in range(3)]);c=(lo+hi)/2;R=.36
    for m in bpy.data.materials:
        b=m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
        if not b or not m.name.startswith('MAT_lime_enamel'):continue
        b.inputs['Roughness'].default_value=.36;b.inputs['Metallic'].default_value=.45;b.inputs['Coat Weight'].default_value=0
        for n in ('Roughness','Metallic'):
            for l in list(b.inputs[n].links):m.node_tree.links.remove(l)
        l=b.inputs['Base Color'].links
        if l:
            q=m.node_tree.nodes.new('ShaderNodeVectorMath');q.operation='MULTIPLY';q.inputs[1].default_value=lin(PAINT[i]);m.node_tree.links.new(l[0].from_socket,q.inputs[0]);m.node_tree.links.new(q.outputs[0],b.inputs['Base Color'])
        else:b.inputs['Base Color'].default_value=(*lin(PAINT[i]),1)
    s.render.engine='CYCLES';s.cycles.samples=72;s.cycles.use_denoising=True
    try:
        p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices()
        for d in p.devices:d.use=d.type=='METAL'
        s.cycles.device='GPU'
    except Exception:s.cycles.device='CPU'
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.world=bpy.data.worlds.new('w');s.world.use_nodes=True;w=s.world.node_tree.nodes['Background'];w.inputs[0].default_value=(.10,.14,.24,1);w.inputs[1].default_value=.22
    bpy.ops.mesh.primitive_plane_add(size=R*40,location=(c.x,c.y,lo.z));floor=bpy.context.object;f=bpy.data.materials.new('f');f.use_nodes=True;fb=f.node_tree.nodes['Principled BSDF'];fb.inputs['Base Color'].default_value=(.012,.016,.028,1);fb.inputs['Roughness'].default_value=.24;floor.data.materials.append(f)
    for loc,sx,sy,e,t in [((.2,0,1.15),1.7,.42,46,(1,.97,.92)),((1.5,-.9,.55),.35,1.1,22,(1,.93,.84)),((-1.3,-1.1,.6),1.0,.30,20,(.70,.82,1)),((-.6,1.5,.7),1.8,.25,30,(.55,.72,1))]:
        bpy.ops.object.light_add(type='AREA',location=c+Vector(loc)*R);l=bpy.context.object;l.data.shape='RECTANGLE';l.data.size=sx*R;l.data.size_y=sy*R;l.data.energy=e*R*R;l.data.color=t;l.rotation_euler=(c-l.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add();k=bpy.context.object;s.camera=k;k.data.lens=85
    def eye(deg,far,up,down):
        t=math.radians(deg);k.location=c+Vector((math.cos(t)*far,-math.sin(t)*far,up));k.rotation_euler=(c-Vector((0,0,down))-k.location).to_track_quat('-Z','Y').to_euler()
    big=max(1,(hi.z-lo.z)/.098)
    s.render.resolution_x,s.render.resolution_y=960,456;eye(38,1.02*big**.8,.23,.012*big);s.render.filepath=str(out/f'card-{i}.png');bpy.ops.render.render(write_still=True)
    floor.hide_render=True;s.render.film_transparent=True;s.render.image_settings.color_mode='RGBA';w.inputs[1].default_value=.9;s.render.resolution_x,s.render.resolution_y=768,384;eye(38,1.15*big**.8,.26,0);s.render.filepath=str(out/f'cut-{i}.png');bpy.ops.render.render(write_still=True);print('FOTO',i,flush=True)
for i in [int(x) for x in a[2:]] or range(9):shoot(i)
