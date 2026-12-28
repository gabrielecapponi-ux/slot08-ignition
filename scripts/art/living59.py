"""Rig and animate the living extras of the eight worlds.

blender -b -P scripts/art/living59.py -- <dir of raw glb> <out dir>
Every creature is reduced, turned to face -Y and given twelve animated shape
keys that make one seamless loop. The game packs those keys into a small
texture, so a whole flock moves with a single draw call.
"""
import bpy, sys, os, math, numpy as np
raw, out = sys.argv[sys.argv.index('--')+1:][:2]
FRAMES = 12; TAU = 2*math.pi
smooth = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

def bend(c, joint, angle, soft):
    """Turn both sides around a lengthways hinge at |x| = joint."""
    d = c.copy(); side = np.sign(c[:, 0]); r = np.abs(c[:, 0])-joint; w = smooth(r, -soft, soft); a = angle*w
    keep = r > -soft; rr = np.maximum(r, 0)
    z0 = 0.
    x = joint+rr*np.cos(a)-(c[:, 2]-z0)*np.sin(a)*w; z = rr*np.sin(a)+(c[:, 2]-z0)*np.cos(a)+z0*(1-np.cos(a))
    d[keep, 0] = (side*x)[keep]; d[keep, 2] = z[keep]; inner = keep & (r < 0); d[inner, 0] = c[inner, 0]
    return d
def gull(c, t):
    s = math.sin(TAU*t); lag = math.sin(TAU*t-.9)
    d = bend(c, .26, .42*lag-.10, .05); d = bend(d, .055, .50*s+.06, .03); d[:, 2] -= .035*s; return d
def butterfly(c, t):
    d = bend(c, .02, .62*math.sin(TAU*t)-.02, .012); d[:, 2] -= .05*math.sin(TAU*t); return d
def fish(c, t, power=.085):
    d = c.copy(); u = np.clip((c[:, 1]+.30)/.80, 0, 1); d[:, 0] += power*u**1.6*np.sin(TAU*(t-.55*u))-.012*np.cos(TAU*t); return d
def turtle(c, t):
    d = c.copy(); s = math.sin(TAU*t); q = math.cos(TAU*t); r = np.abs(c[:, 0]); front = c[:, 1] < -.05
    w = np.where(front, smooth(r, .20, .30), 0); a = .62*s*w; x = np.maximum(r-.22, 0)
    d[:, 0] = np.sign(c[:, 0])*(r+x*(np.cos(a)-1)); d[:, 2] = c[:, 2]+x*np.sin(a); d[:, 1] += w*x*.55*q
    back = smooth(c[:, 1], .30, .44)*smooth(r, .06, .14); d[:, 0] += np.sign(c[:, 0])*back*.03*math.sin(TAU*t+1.2); d[:, 2] += .012*s; return d
still = lambda c, t: c
def turned(c, pivot, a, w):
    d = c.copy(); x, y = c[:, 0]-pivot[0], c[:, 1]-pivot[1]; k, s = math.cos(a), math.sin(a)
    d[:, 0] += w*(x*k-y*s-x); d[:, 1] += w*(x*s+y*k-y); return d
def mouse(c, t):
    """A clockwork toy: the key turns, the tail lags, the tin body shudders."""
    d = turned(c, (0, -.025), math.pi*t, (c[:, 2] > .118).astype(float)); q = smooth(c[:, 1], .20, .52); d[:, 0] += .10*q*np.sin(TAU*(t-.25*q))
    d[:, 2] += .006*abs(math.sin(TAU*t))+.010*c[:, 1]*math.sin(2*TAU*t); return d
def step(d, w, phase, t, reach, lift, axis):
    a = TAU*(t+phase); d[:, axis] += w*reach*np.sin(a); d[:, 2] += w*lift*np.maximum(0, np.cos(a))
def hedgehog(c, t):
    d = c.copy(); w = smooth(-c[:, 2], .215, .285); front = c[:, 1] < .06; left = c[:, 0] > 0
    step(d, w, np.where(front == left, 0, .5), t, .055, .040, 1); up = 1-w
    d[:, 0] += up*.014*math.sin(TAU*t)*(c[:, 2]+.32)*2; d[:, 2] += up*.007*math.cos(2*TAU*t)+smooth(-c[:, 1], .15, .45)*.016*math.sin(2*TAU*t+.6); return d
def crab(c, t):
    """Sideways: legs of a pair pull and push in turn, claws only breathe."""
    d = c.copy(); r = np.abs(c[:, 0]); a = np.degrees(np.arctan2(c[:, 1], np.maximum(r, 1e-4))); w = smooth(r, .27, .37)*smooth(a, -47, -40)*smooth(-c[:, 2]+.08*r, -.12, .02)
    leg = np.where(a > 28, 0, np.where(a > -8, 1, 2)); step(d, w, leg/3+np.where(c[:, 0] > 0, 0, .5), t, .055, .055, 0)
    claw = smooth(-c[:, 1], .20, .34); d[:, 2] += .010*math.sin(TAU*t)*(1-w)+claw*.014*math.sin(TAU*t+1.4); return d
def one_tail(ob):
    """The reconstruction guessed two tails: keep one, in the middle."""
    import bmesh
    from mathutils import Matrix, Vector
    b = bmesh.new(); b.from_mesh(ob.data); axis = lambda x, s=1: .145+(.5 if s > 0 else .85)*(-.245-x)
    tail = lambda v, s: v.co.x < -.165 and abs(v.co.y*s-axis(v.co.x, s)) < (.045 if v.co.x < -.21 else .034) and -.135 < v.co.z < -.055
    keep = [f for f in b.faces if all(tail(v, 1) for v in f.verts)]; old = [v for v in b.verts if tail(v, 1) or tail(v, -1)]
    new = [e for e in bmesh.ops.duplicate(b, geom=keep)['geom'] if isinstance(e, bmesh.types.BMVert)]; a = math.atan2(.5, -1); base = Vector((-.20, axis(-.20), -.095))
    for v in new: v.co = Matrix.Rotation(math.pi-a, 3, 'Z')@(v.co-base)+Vector((-.195, 0, -.095))
    for v in old: v.co.x = -.168+(v.co.x+.168)*.02; v.co.y = math.copysign(.105+(abs(v.co.y)-.105)*.05, v.co.y)
    b.to_mesh(ob.data); b.free()
ROTORS = [(-.393, -.335, .272), (-.39, .328, .285), (.149, -.481, .236), (.151, .484, .240)]
#        source        turn  triangles texture motion   propellers (centre, axis, blades, radius)
KIND = {
 'seagull':      ('seagull', 180, 4200, 1024, gull, []),
 'butterfly':    ('butterfly', 0, 2400, 1024, butterfly, []),
 'blue_tang':    ('blue_tang', 0, 2400, 1024, fish, []),
 'clownfish':    ('clownfish', 180, 2400, 1024, fish, []),
 'turtle':       ('turtle_swim', 0, 5000, 1024, turtle, []),
 'biplane':      ('biplane', 180, 6500, 1024, still, [((.009, .462, .037), 'y', 2, .17)]),
 'camera_drone': ('camera_drone', -90, 7000, 1024, still, [(p, 'z', 2, .17) for p in ROTORS]),
 'satellite':    ('satellite', 0, 7000, 1024, still, []),
 'mouse':        ('mouse', -90, 5200, 1024, mouse, []),
 'hedgehog':     ('hedgehog', 0, 5600, 1024, hedgehog, []),
 'crab':         ('crab', 0, 6800, 1024, crab, []),
}
SKIN = {'hedgehog': .009, 'butterfly': .0035, 'satellite': .004, 'camera_drone': .004}; THIN = {'butterfly', 'seagull', 'satellite', 'camera_drone', 'blue_tang', 'clownfish', 'mouse', 'crab'}
def only(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]
def blade(centre, axis, blades, radius, dark):
    """A pair of twisted, tapered blades; returns points, faces, blade spin data."""
    P, F = [], []
    for b in range(blades):
        for side in (1, -1):
            base = len(P)
            for i in range(9):
                u = i/8; r = radius*(.05+.95*u); chord = radius*(.075+.13*math.sin(math.pi*min(1, u*.85+.12))); twist = .62*(1-u*.7)
                for e in (-.5, .5): P.append((r, e*chord*math.cos(twist), e*chord*math.sin(twist)+side*radius*.006, b))
            for i in range(8):
                q = (base+2*i, base+2*i+1, base+2*i+3, base+2*i+2); F.append(q if side > 0 else q[::-1])
    return np.array(P), F
def spin(P, centre, axis, blades, k):
    a = P[:, 3]*TAU/blades+k*TAU/blades/FRAMES; x = P[:, 0]*np.cos(a)-P[:, 1]*np.sin(a); y = P[:, 0]*np.sin(a)+P[:, 1]*np.cos(a)
    v = np.stack([x, y, P[:, 2]], 1) if axis == 'z' else np.stack([x, P[:, 2], y], 1)
    return v+np.array(centre)

ONLY = sys.argv[sys.argv.index('--')+3:]
for name, (source, turn, want, size, motion, props) in KIND.items():
    if ONLY and name not in ONLY: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{raw}/{source}.glb', merge_vertices=True)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    ob = bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # Loose specks left by the reconstruction.
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0012); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    parts = [o for o in bpy.data.objects if o.type == 'MESH']; top = max(len(o.data.vertices) for o in parts)
    for o in parts:
        if len(o.data.vertices) < max(30, top*.004): bpy.data.objects.remove(o)
    parts = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    ob = bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    if name == 'mouse': one_tail(ob)
    # A closed skin first, then the photographed colours, relief and finish are
    # carried over from the untouched model: reducing it directly crumples it.
    high = ob; low = high.copy(); low.data = high.data.copy(); bpy.context.scene.collection.objects.link(low); low.data.materials.clear()
    only(low)
    if low.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    while low.data.uv_layers: low.data.uv_layers.remove(low.data.uv_layers[0])
    voxel = SKIN.get(name, .0045)
    if name in THIN: m = low.modifiers.new('s', 'SOLIDIFY'); m.thickness = voxel*2.4; m.offset = 0; bpy.ops.object.modifier_apply(modifier='s')
    m = low.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; bpy.ops.object.modifier_apply(modifier='v')
    m = low.modifiers.new('g', 'CORRECTIVE_SMOOTH'); m.iterations = 3; m.use_only_smooth = True; bpy.ops.object.modifier_apply(modifier='g')
    have = sum(len(p.vertices)-2 for p in low.data.polygons); m = low.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want/have); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.004, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    mat = high.data.materials[0]; bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    def source_of(socket):
        todo = [l.from_node for l in bsdf.inputs[socket].links]
        while todo:
            n = todo.pop()
            if n.type == 'TEX_IMAGE': return n.image
            todo += [l.from_node for i in n.inputs for l in i.links]
    base, rough = source_of('Base Color'), source_of('Roughness'); target = bpy.data.materials.new(name); target.use_nodes = True; nt = target.node_tree; low.data.materials.append(target); node = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = node
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 5
    bake = sc.render.bake; bake.use_selected_to_active = True; bake.margin = 8; bake.margin_type = 'EXTEND'; bake.cage_extrusion = .012; bake.max_ray_distance = .04
    images = {}
    for kind, picture, space in (('normal', None, 'Non-Color'), ('colour', base, 'sRGB'), ('orm', rough, 'Non-Color')):
        if kind != 'normal' and picture is None: continue
        i = bpy.data.images.new(f'{name}-{kind}', size, size, alpha=False); i.colorspace_settings.name = space; node.image = i
        if picture:
            e = bpy.data.materials.new('emit'); e.use_nodes = True; et = e.node_tree; em = et.nodes.new('ShaderNodeEmission'); tx = et.nodes.new('ShaderNodeTexImage'); tx.image = picture; et.links.new(tx.outputs[0], em.inputs[0]); et.links.new(em.outputs[0], et.nodes['Material Output'].inputs[0]); high.data.materials.clear(); high.data.materials.append(e)
        only(high, low); bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT'); i.pack(); images[kind] = i
    nt.nodes.remove(node); pb = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = images['colour']; nt.links.new(t.outputs[0], pb.inputs['Base Color'])
    if 'orm' in images: t = nt.nodes.new('ShaderNodeTexImage'); t.image = images['orm']; q = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs[0], q.inputs[0]); nt.links.new(q.outputs[1], pb.inputs['Roughness']); nt.links.new(q.outputs[2], pb.inputs['Metallic'])
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = images['normal']; q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], q.inputs[1]); nt.links.new(q.outputs[0], pb.inputs['Normal'])
    bpy.data.objects.remove(high); ob = low
    c = np.empty(len(ob.data.vertices)*3, np.float64); ob.data.vertices.foreach_get('co', c); c = c.reshape(-1, 3); body = len(c)
    faces = [tuple(p.vertices) for p in ob.data.polygons]; layer = ob.data.uv_layers.active.data; uv = np.empty(len(layer)*2); layer.foreach_get('uv', uv); uv = uv.reshape(-1, 2).tolist()
    blades = []; dark = uv[0]
    if props:   # blades take the colour of a dark spot of the photographed texture
        img = images['colour']; a = np.empty(img.size[0]*img.size[1]*4, np.float32); img.pixels.foreach_get(a); a = a.reshape(img.size[1], img.size[0], 4)[..., :3].mean(2)
        pick = min(uv[::7], key=lambda q: a[int(q[1] % 1*(img.size[1]-1)), int(q[0] % 1*(img.size[0]-1))]); dark = pick
    points = [c]
    for centre, axis, n, radius in props:
        P, F = blade(centre, axis, n, radius, dark); base = sum(len(p) for p in points); faces += [tuple(i+base for i in f) for f in F]; uv += [dark]*sum(len(f) for f in F); points.append(spin(P, centre, axis, n, 0)); blades.append((P, centre, axis, n))
    a = math.radians(turn); R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); body0 = c@R.T
    def pose(k):
        return np.concatenate([motion(body0, k/FRAMES)]+[spin(P, ce, ax, n, k)@R.T for P, ce, ax, n in blades])
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(pose(0).tolist(), [], faces); l = mesh.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.array(uv, np.float32).ravel()); mesh.validate(); mesh.update()
    mat = ob.data.materials[0]; mesh.materials.append(mat); mesh.polygons.foreach_set('use_smooth', [True]*len(mesh.polygons))
    new = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(new); bpy.data.objects.remove(ob)
    new.shape_key_add(name='Basis', from_mix=False)
    for k in range(1, FRAMES): key = new.shape_key_add(name=f'f{k:02d}', from_mix=False); key.value = 0; key.data.foreach_set('co', pose(k).ravel())
    new['spin'] = bool(props); new['frames'] = FRAMES
    bpy.ops.object.select_all(action='DESELECT'); new.select_set(True); bpy.context.view_layer.objects.active = new
    f = f'{out}/{name}.glb'; bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=82, export_extras=True, export_morph=True, export_morph_normal=False, export_animations=False, export_yup=True)
    print('VIVO', name, 'tri', sum(len(p.vertices)-2 for p in mesh.polygons), 'vertici', len(mesh.vertices), os.path.getsize(f)//1024, 'kB', flush=True)
