"""Derive mobile scene geometry and linear HDRs from the shipped masters.

blender --background --factory-startup --python blender/mobile_assets.py
No network, no new materials or lighting exposure: masters remain untouched.
"""
import gzip
import hashlib
import json
import struct
import tempfile
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
OUT = ASSETS / 'mobile'
OUT.mkdir(exist_ok=True)
records = []


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_hdr(path, data):
    """Bottom-up Blender float RGB to Radiance, without a display transform."""
    rgb = np.flipud(data[:, :, :3]).copy()
    h, w, _ = rgb.shape
    peak = rgb.max(axis=2)
    mantissa, exponent = np.frexp(peak)
    scale = mantissa * 256 / np.maximum(peak, 1e-32)
    rgbe = np.zeros((h, w, 4), dtype=np.uint8)
    rgbe[:, :, :3] = np.clip(rgb * scale[:, :, None], 0, 255).astype(np.uint8)
    rgbe[:, :, 3] = np.where(peak > 1e-32, exponent + 128, 0).astype(np.uint8)
    with path.open('wb') as stream:
        stream.write(('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (h, w)).encode())
        for row in rgbe:
            stream.write(bytes([2, 2, w >> 8, w & 255]))
            for channel in range(4):
                for start in range(0, w, 128):
                    packet = row[start:start + 128, channel].tobytes()
                    stream.write(bytes([len(packet)])); stream.write(packet)


def image_data(path):
    image = bpy.data.images.load(str(path), check_existing=False)
    w, h = image.size
    data = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    return data.reshape(h, w, 4)


lighting = ASSETS / 'lighting' / 'mobile'
lighting.mkdir(exist_ok=True)
for path in sorted((ASSETS / 'lighting').glob('*.hdr')):
    source = image_data(path)
    assert source.shape == (512, 1024, 4)
    # Area filter in scene-linear light; no tone mapping or exposure change.
    reduced = source.reshape(256, 2, 512, 2, 4).mean(axis=(1, 3))
    destination = lighting / path.name
    write_hdr(destination, reduced)
    check = image_data(destination)
    relative_error = abs(float(check[:, :, :3].mean() / source[:, :, :3].mean()) - 1)
    assert check.shape == (256, 512, 4) and np.isfinite(check).all()
    assert relative_error < .01
    # RGBE stores an 8-bit mantissa with a shared exponent for each RGB pixel.
    error = np.abs(check[:, :, :3] - reduced[:, :, :3]).max(axis=2)
    assert (error <= reduced[:, :, :3].max(axis=2) / 128 + 1e-6).all()
    records.append({'kind': 'linearHDR', 'file': str(destination.relative_to(ASSETS)),
                    'source': str(path.relative_to(ASSETS)), 'sourceSha256': sha(path),
                    'sha256': sha(destination), 'size': [512, 256],
                    'verifiedLinearPeak': float(check[:, :, :3].max()),
                    'meanRadianceRelativeError': relative_error})

bpy.ops.wm.read_factory_settings(use_empty=True)
roots = {}
inputs = ['worldkit.glb.gz', 'mobile-gantry.glb', 'botanical.glb',
          'diorama.glb.gz', 'scenery15.glb.gz']
sources = []
for name in inputs:
    path = ASSETS / name
    data = gzip.decompress(path.read_bytes()) if name.endswith('.gz') else path.read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    document = json.loads(data[20:20 + length])
    names = [document['nodes'][i]['name'] for i in document['scenes'][document.get('scene', 0)]['nodes']]
    # Delete only roots replaced by this later pack, matching AssetKit ingestion.
    for root_name in names:
        old = roots.pop(root_name, None)
        if old:
            for child in list(old.children_recursive):
                bpy.data.objects.remove(child, do_unlink=True)
            bpy.data.objects.remove(old, do_unlink=True)
    before = set(bpy.data.objects)
    with tempfile.NamedTemporaryFile(suffix='.glb') as temporary:
        temporary.write(data); temporary.flush()
        bpy.ops.import_scene.gltf(filepath=temporary.name)
    imported = set(bpy.data.objects) - before
    for obj in imported:
        if obj.parent is not None:
            continue
        if obj.name.startswith(('PROP_', 'PART_', 'ANIM_')):
            obj.location = (0, 0, 0)
            obj.scale = (1, 1, 1)
            roots[obj.name] = obj
        else:
            for child in list(obj.children_recursive):
                bpy.data.objects.remove(child, do_unlink=True)
            bpy.data.objects.remove(obj, do_unlink=True)
    sources.append({'file': name, 'sha256': sha(path)})


def triangles():
    total = 0
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.data.calc_loop_triangles()
            total += len(obj.data.loop_triangles)
    return total


before = triangles()
for name, root in roots.items():
    # Retain exact mechanical fittings and moving pivots. Reduce only scenery.
    # Leaf cards are disconnected from thin branches. Collapsing their joined
    # mesh can erase trunks before reducing leaves; keep this small pack intact.
    if not name.startswith('PROP_') or name in {'PROP_oak', 'PROP_pine', 'PROP_palm', 'PROP_fern'}:
        continue
    for obj in [root] + list(root.children_recursive):
        if obj.type != 'MESH':
            continue
        obj.data.calc_loop_triangles()
        count = len(obj.data.loop_triangles)
        if count <= 1000:
            continue
        modifier = obj.modifiers.new('Mobile silhouette-preserving reduction', 'DECIMATE')
        modifier.ratio = max(.20, min(.45, 6000 / count))
        modifier.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
after = triangles()
expected = set(roots)
assert len([n for n in expected if n.startswith('PART_')]) == 60
assert after < before * .70, (before, after)
with tempfile.TemporaryDirectory() as temporary:
    exported = Path(temporary) / 'scene.glb'
    bpy.ops.export_scene.gltf(filepath=str(exported), export_format='GLB', export_apply=True,
                              export_animations=False, export_cameras=False, export_lights=False)
    raw = exported.read_bytes()
    destination = OUT / 'scene.glb.gz'
    destination.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(exported))
    actual = {obj.name for obj in bpy.context.scene.objects if obj.parent is None}
    assert actual == expected, (actual - expected, expected - actual)
    roundtrip_triangles = triangles()
    print('MOBILE_GEOMETRY_COUNTS', before, after, roundtrip_triangles, flush=True)
    # Export drops degenerate triangles left by collapsing tiny ornamental faces.
    assert abs(roundtrip_triangles - after) < max(4, after * .005)
    assert all(np.isfinite(tuple(v.co)).all() for obj in bpy.context.scene.objects if obj.type == 'MESH' for v in obj.data.vertices)
records.append({'kind': 'sceneKit', 'file': 'mobile/scene.glb.gz', 'sources': sources,
                'sha256': sha(destination), 'gzipBytes': destination.stat().st_size,
                'decodedBytes': len(raw), 'sourceTriangles': before, 'triangles': roundtrip_triangles,
                'roots': sorted(expected), 'verifiedReimport': True})
(OUT / 'manifest.json').write_text(json.dumps({'tool': 'Blender ' + bpy.app.version_string,
    'processing': 'Area-filtered linear HDR. Scene props decimated; exact stock fittings and pivots retained. No external sources.',
    'assets': records}, indent=2) + '\n')
print('MOBILE_ASSETS_VERIFIED', before, after, destination.stat().st_size)
