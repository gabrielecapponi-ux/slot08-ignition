"""Pack the photographed props of one of the six worlds rebuilt in 59.

blender -b -P scripts/art/package-worlds59.py -- <world> <dir of glb> <full|mobile> <out.glb>
The models arrive already reduced, with their own texture. Nothing is rebuilt
here: every prop is set on the footprint of its worlds52 ancestor, so the
placement on the ten circuits does not change, and all textures share a sheet.
"""
import bpy, sys, math, mathutils, numpy as np, os
world, raw, tier, out = sys.argv[sys.argv.index('--')+1:]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TURN = {'rowboat': 130, 'rowing_dinghy': 130}
# A few ancestors were flat or lying down; these keep a believable real size.
SIZE = {'lifebuoy': 1.25, 'surfboards': 1.45, 'shell_collection': .8, 'floor_jack': 1.15}
mobile = tier == 'mobile'
cell, mcell = (512, 256) if mobile else (1536, 768)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{ROOT}/assets/worlds52/{world}.glb')
old = {}
for o in list(bpy.data.objects):
    if o.parent is None and o.name.startswith('W51_'):
        pts = [c.matrix_world @ v.co for c in o.children_recursive if c.type == 'MESH' for v in c.data.vertices]
        old[o.name[4:]] = ([max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)], o['category'])
bpy.ops.wm.read_factory_settings(use_empty=True)
names = sorted(old); cols = 4; rows = math.ceil(len(names)/cols)
colour = np.zeros((rows*cell, cols*cell, 4), np.float32); colour[..., 3] = 1
orm = np.zeros((rows*mcell, cols*mcell, 4), np.float32); orm[..., 3] = 1
def pixels(image, size):
    image.scale(size, size); a = np.empty(size*size*4, np.float32); image.pixels.foreach_get(a); return a.reshape(size, size, 4)
objects = []
for k, name in enumerate(names):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{raw}/{name}.glb'); new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = ob = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bsdf = next(n for n in ob.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    def source(socket):
        todo = [l.from_node for l in bsdf.inputs[socket].links]
        while todo:
            n = todo.pop()
            if n.type == 'TEX_IMAGE': return n.image
            todo += [l.from_node for i in n.inputs for l in i.links]
    r, c = divmod(k, cols); base, rough = source('Base Color'), source('Roughness')
    colour[r*cell:(r+1)*cell, c*cell:(c+1)*cell] = pixels(base, cell); colour[..., 3] = 1
    if rough: orm[r*mcell:(r+1)*mcell, c*mcell:(c+1)*mcell] = pixels(rough, mcell)
    else: orm[r*mcell:(r+1)*mcell, c*mcell:(c+1)*mcell, 1] = .85
    ob.data.transform(mathutils.Matrix.Rotation(math.radians(TURN.get(name, 0)), 4, 'Z'))
    co = np.empty(len(ob.data.vertices)*3); ob.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); lo, hi = co.min(0), co.max(0)
    size = hi-lo; (ox, oy, oz), category = old[name]; s = SIZE[name]/max(size) if name in SIZE else math.hypot(ox, oy)/math.hypot(size[0], size[1])
    s = min(s, 1.25*max(ox, oy, oz)/max(size)) if name not in SIZE else s
    co = (co-[(lo[0]+hi[0])/2, (lo[1]+hi[1])/2, lo[2]])*s; ob.data.vertices.foreach_set('co', co.ravel()); ob.data.update()
    uv = ob.data.uv_layers.active.data; a = np.empty(len(uv)*2, np.float32); uv.foreach_get('uv', a); a = np.clip(a.reshape(-1, 2), .5/cell, 1-.5/cell)
    a[:, 0] = (a[:, 0]+c)/cols; a[:, 1] = (a[:, 1]+r)/rows; uv.foreach_set('uv', a.ravel())
    ob.name = ob.data.name = f'W51_{name}'; ob['category'] = category; ob.data.materials.clear(); objects.append(ob)
    for o in list(bpy.data.objects):
        if o not in objects: bpy.data.objects.remove(o)
    for i in list(bpy.data.images): bpy.data.images.remove(i)
    print('PEZZO', name, 'tri', sum(len(p.vertices)-2 for p in ob.data.polygons), 'dim', [round(float(x*s), 2) for x in size], 'prima', [round(x, 2) for x in old[name][0]], flush=True)
def image(name, data, space):
    h, w, _ = data.shape; i = bpy.data.images.new(name, w, h, alpha=False); i.colorspace_settings.name = space
    i.pixels.foreach_set(data.ravel()); i.filepath_raw = f'{os.environ["TMPDIR"]}/{world}-{tier}-{name}.png'; i.file_format = 'PNG'; i.save(); return bpy.data.images.load(i.filepath_raw)
mat = bpy.data.materials.new(f'W59_{world}'); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; mat.use_backface_culling = False
t = nt.nodes.new('ShaderNodeTexImage'); t.image = image('colour', colour, 'sRGB'); nt.links.new(t.outputs[0], bsdf.inputs['Base Color'])
t = nt.nodes.new('ShaderNodeTexImage'); t.image = image('orm', orm, 'Non-Color'); t.image.colorspace_settings.name = 'Non-Color'
s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs[0], s.inputs[0]); nt.links.new(s.outputs[1], bsdf.inputs['Roughness']); nt.links.new(s.outputs[2], bsdf.inputs['Metallic'])
bpy.ops.object.select_all(action='DESELECT')
for o in objects: o.data.materials.append(mat); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=84, export_extras=True, export_tangents=False, export_yup=True)
print('SCRITTO', out, os.path.getsize(out)//1024, 'kB')
