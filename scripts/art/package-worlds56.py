"""Pack the photographed props of one world into a single-material GLB.

blender -b -P scripts/art/package-worlds56.py -- <world> <dir of raw glb> <full|mobile> <out.glb>
Every prop keeps the footprint of its worlds52 ancestor, so the placement on
the ten circuits of the world does not change.
"""
import bpy, bmesh, sys, math, mathutils, numpy as np, os
world, raw, tier, out = sys.argv[sys.argv.index('--')+1:]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TURN = {'train': 90, 'wheelbarrow': 65, 'lawnmower': 55, 'tricycle': 50, 'bed': 0, 'shoes': 25, 'art_station': -35}
TRIS = {'desk': 4200, 'potting_bench': 6000, 'wheelbarrow': 5000, 'watering_can': 3800, 'hose_reel': 4600, 'pergola': 12000, 'flower_pots': 7000, 'herbs': 6500, 'bookcase': 5200, 'basket': 6000, 'tricycle': 6000, 'lawnmower': 6000, 'garden_bench': 5000, 'teddy': 4200, 'football': 1400, 'lamp': 1600, 'book_stack': 2200, 'bed': 4200}
RAW = {'flower_pots', 'herbs'}
VOXEL = {'basket': .007, 'teddy': .006}
SOLID = {'bed', 'bookcase', 'chair', 'football', 'shoes', 'train', 'tricycle', 'birdbath'}
LEVEL = {'pergola': .085}
mobile = tier == 'mobile'
cell, mcell = (512, 256) if mobile else (1024, 512)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'{ROOT}/assets/worlds52/{world}.glb')
old = {}
for o in list(bpy.data.objects):
    if o.parent is None and o.name.startswith('W51_'):
        pts = [c.matrix_world @ v.co for c in o.children_recursive if c.type == 'MESH' for v in c.data.vertices]
        old[o.name[4:]] = ([max(p[i] for p in pts)-min(p[i] for p in pts) for i in range(3)], o['category'])
bpy.ops.wm.read_factory_settings(use_empty=True)
names = sorted(old); cols = 4; rows = math.ceil(len(names)/cols)
colour = np.zeros((rows*cell, cols*cell, 4), np.float32); colour[..., 3] = 1
orm = np.zeros((rows*mcell, cols*mcell, 4), np.float32); orm[..., 3] = 1

def material(name, socket=None, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    if image is not None:
        e = nt.nodes.new('ShaderNodeEmission'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = image
        nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m

scene = bpy.context.scene; scene.render.engine = 'CYCLES'; scene.cycles.samples = 1; scene.cycles.use_denoising = False
scene.render.threads_mode = 'FIXED'; scene.render.threads = 4
bake = scene.render.bake; bake.use_selected_to_active = True; bake.margin = 6; bake.margin_type = 'EXTEND'
normal = np.zeros((rows*cell, cols*cell, 4), np.float32); normal[..., :] = (.5, .5, 1, 1)

def only(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]

objects = []
for k, name in enumerate(names):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{raw}/{name}.glb', merge_vertices=True)
    new = [o for o in bpy.data.objects if o not in before]; meshes = [o for o in new if o.type == 'MESH']
    only(*meshes)
    if len(meshes) > 1: bpy.ops.object.join()
    high = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mat = high.data.materials[0]; bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    def source(socket):
        todo = [l.from_node for l in bsdf.inputs[socket].links]
        while todo:
            n = todo.pop()
            if n.type == 'TEX_IMAGE': return n.image
            todo += [l.from_node for i in n.inputs for l in i.links]
    base, rough = source('Base Color'), source('Roughness')
    # Shape first, without texture seams in the way; colours are carried over later.
    low = high.copy(); low.data = high.data.copy(); scene.collection.objects.link(low); low.data.materials.clear()
    while low.data.uv_layers: low.data.uv_layers.remove(low.data.uv_layers[0])
    for ca in list(low.data.color_attributes): low.data.color_attributes.remove(ca)
    if low.data.has_custom_normals: only(low); bpy.ops.mesh.customdata_custom_splitnormals_clear()
    only(low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.mesh.mark_sharp(clear=True); bpy.ops.object.mode_set(mode='OBJECT')
    # The generated surface crosses itself; a fine voxel skin makes it closed again.
    # Surfaces with gaps first get a hair of thickness, then lose the hidden inside.
    if name not in RAW:
        voxel = VOXEL.get(name, .0045)
        if name not in SOLID:
            m = low.modifiers.new('s', 'SOLIDIFY'); m.thickness = voxel*2.2; m.offset = 0; m.use_even_offset = False; bpy.ops.object.modifier_apply(modifier='s')
        m = low.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.adaptivity = 0; bpy.ops.object.modifier_apply(modifier='v')
        if name not in SOLID:
            b = bmesh.new(); b.from_mesh(low.data); b.verts.ensure_lookup_table(); seen = set(); drop = []
            for v in b.verts:
                if v in seen: continue
                todo = [v]; seen.add(v); island = []
                while todo:
                    x = todo.pop(); island.append(x)
                    for e in x.link_edges:
                        y = e.other_vert(x)
                        if y not in seen: seen.add(y); todo.append(y)
                faces = {f for x in island for f in x.link_faces}
                volume = sum(f.normal.dot(f.calc_center_median())*f.calc_area() for f in faces)
                if volume < 0 or len(island) < 40: drop += island
            bmesh.ops.delete(b, geom=drop, context='VERTS'); b.to_mesh(low.data); b.free()
    if name in LEVEL:   # ragged feet: saw every post at the same height
        z = [v.co.z for v in low.data.vertices]; cut = min(z)+(max(z)-min(z))*LEVEL[name]
        b = bmesh.new(); b.from_mesh(low.data); bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_inner=True)
        b.to_mesh(low.data); b.free()
    want = TRIS.get(name, 3400)*(.5 if mobile else 1); have = sum(len(p.vertices)-2 for p in low.data.polygons)
    if want < have:
        m = low.modifiers.new('d', 'DECIMATE'); m.ratio = want/have; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50), keep_sharp_edges=False)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    r, c = divmod(k, cols); target = material('target'); low.data.materials.append(target); node = target.node_tree.nodes.new('ShaderNodeTexImage'); target.node_tree.nodes.active = node
    def carry(kind, size, image=None, colourspace='Non-Color'):
        i = bpy.data.images.new(f'{name}-{kind}', size, size, alpha=False, float_buffer=False); i.colorspace_settings.name = colourspace; node.image = i
        if image is not None: high.data.materials.clear(); high.data.materials.append(material('emit', image=image))
        only(high, low); bake.cage_extrusion = .012; bake.max_ray_distance = .045
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT')
        a = np.empty(size*size*4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(size, size, 4)
    normal[r*cell:(r+1)*cell, c*cell:(c+1)*cell] = carry('normal', cell)
    colour[r*cell:(r+1)*cell, c*cell:(c+1)*cell] = carry('colour', cell, base, 'sRGB')
    if rough: orm[r*mcell:(r+1)*mcell, c*mcell:(c+1)*mcell] = carry('orm', mcell, rough)
    else: orm[r*mcell:(r+1)*mcell, c*mcell:(c+1)*mcell, 1] = .85
    ob = low; bpy.data.objects.remove(high)
    ob.data.transform(mathutils.Matrix.Rotation(math.radians(TURN.get(name, 0)), 4, 'Z'))
    co = np.empty(len(ob.data.vertices)*3); ob.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); lo, hi = co.min(0), co.max(0)
    size = hi-lo; (ox, oy, oz), category = old[name]; s = math.hypot(ox, oy)/math.hypot(size[0], size[1])
    co = (co-[(lo[0]+hi[0])/2, (lo[1]+hi[1])/2, lo[2]])*s; ob.data.vertices.foreach_set('co', co.ravel()); ob.data.update()
    uv = ob.data.uv_layers.active.data; a = np.empty(len(uv)*2, np.float32); uv.foreach_get('uv', a); a = a.reshape(-1, 2)
    a[:, 0] = (a[:, 0]+c)/cols; a[:, 1] = (a[:, 1]+r)/rows; uv.foreach_set('uv', a.ravel())
    ob.name = ob.data.name = f'W51_{name}'; ob['category'] = category; ob.data.materials.clear(); objects.append(ob)
    for o in list(bpy.data.objects):
        if o not in objects: bpy.data.objects.remove(o)
    print('PEZZO', name, 'tri', sum(len(p.vertices)-2 for p in ob.data.polygons), 'dim', [round(float(x*s), 2) for x in size], 'prima', [round(x, 2) for x in old[name][0]], flush=True)

def image(name, data, space):
    h, w, _ = data.shape; i = bpy.data.images.new(name, w, h, alpha=False); i.colorspace_settings.name = space
    i.pixels.foreach_set(data.ravel()); i.filepath_raw = f'{os.environ["TMPDIR"]}/{world}-{tier}-{name}.png'; i.file_format = 'PNG'; i.save(); return bpy.data.images.load(i.filepath_raw)
mat = bpy.data.materials.new(f'W56_{world}'); mat.use_nodes = True; nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']; mat.use_backface_culling = False
t = nt.nodes.new('ShaderNodeTexImage'); t.image = image('colour', colour, 'sRGB'); nt.links.new(t.outputs[0], bsdf.inputs['Base Color'])
t = nt.nodes.new('ShaderNodeTexImage'); t.image = image('orm', orm, 'Non-Color'); t.image.colorspace_settings.name = 'Non-Color'
s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs[0], s.inputs[0]); nt.links.new(s.outputs[1], bsdf.inputs['Roughness']); nt.links.new(s.outputs[2], bsdf.inputs['Metallic'])
t = nt.nodes.new('ShaderNodeTexImage'); t.image = image('normal', normal, 'Non-Color'); n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], bsdf.inputs['Normal'])
only(*objects)
for o in objects: o.data.materials.append(mat); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=76, export_extras=True, export_tangents=False, export_yup=True)
print('SCRITTO', out, os.path.getsize(out)//1024, 'kB')
