"""Generate the distant race meshes with the original Blender materials and part names.
Run: blender --background --python blender/mobile_fleet.py
"""
import gzip
from pathlib import Path
import tempfile

import bpy

assets = Path(__file__).resolve().parents[1] / "assets"
output = assets / "mobile-fleet"
output.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as work:
    for source in sorted(assets.glob("fleet-[0-8].glb")):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(source), merge_vertices=True)
        for obj in bpy.context.scene.objects:
            if obj.type != "MESH" or len(obj.data.polygons) < 48:
                continue
            # Protect the silhouette and glazing. Tiny mechanical fittings need
            # fewer triangles at the screen size where this model is selected.
            visible_body = any(k in obj.name for k in ("body", "roof", "glazing", "tyre"))
            modifier = obj.modifiers.new("Race distance", "DECIMATE")
            modifier.ratio = .34 if visible_body else .16
        target = Path(work) / source.name
        bpy.ops.export_scene.gltf(filepath=str(target), export_format="GLB",
                                  export_apply=True, export_animations=False)
        (output / (source.name + ".gz")).write_bytes(gzip.compress(target.read_bytes(), mtime=0))
