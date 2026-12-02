"""Prepare panoramic game textures from Poly Haven CC0 photographic HDRIs.

Download each 4k .hdr from https://polyhaven.com/a/<capture> into one folder.
Place original 2k .hdr references in <folder>/reference-2k/.
Run blender -b -P blender/race_environments.py -- <folder> [biome ...].
The horizontal rotation is periodic and keeps the equator at the true horizon.
"""
from pathlib import Path
import sys
import hashlib
import json

import bpy
import numpy as np

CAPTURES = {
    "forest": "autumn_meadow",
    "alpine": "snowy_hillside_02",
    "harbor": "small_harbor_01",
    "coast": "fish_hoek_beach",
    "canyon": "valley_of_desolation",
    "desert": "drakensberg_solitary_mountain",
    "night": "night_bridge",
}

args = sys.argv[sys.argv.index("--") + 1:]
source_dir = Path(args[0])
selected = args[1:] or list(CAPTURES)
assert all(biome in CAPTURES for biome in selected)
output_dir = Path(__file__).resolve().parents[1] / "assets" / "biomes"
scene = bpy.context.scene
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 85
manifest_path = output_dir / "location-sources.json"
records = json.loads(manifest_path.read_text()).get("captures", {}) if manifest_path.exists() else {}

for biome in selected:
    capture = CAPTURES[biome]
    image = bpy.data.images.load(str(source_dir / (capture + ".hdr")))
    width, height = image.size
    assert (width, height) == (4096, 2048), (capture, width, height)
    rgba = np.empty(height * width * 4, dtype=np.float32)
    image.pixels.foreach_get(rgba)
    rgba = rgba.reshape(height, width, 4)
    # The original 2k capture is the alignment/exposure reference. A flat
    # overcast sky can choose a different brightest pixel at 4k (notably coast
    # and alpine); using the original reference keeps the game's horizon fixed.
    reference_path = source_dir / "reference-2k" / (capture + ".hdr")
    reference = bpy.data.images.load(str(reference_path))
    ref_width, ref_height = reference.size
    assert (ref_width, ref_height) == (2048, 1024)
    ref_rgba = np.empty(ref_height * ref_width * 4, dtype=np.float32)
    reference.pixels.foreach_get(ref_rgba)
    ref_rgba = ref_rgba.reshape(ref_height, ref_width, 4)
    luminance = ref_rgba[:, :, :3] @ np.array([.2126, .7152, .0722], dtype=np.float32)
    # Identical calculation to the previous 2k race_environments pipeline.
    sky = luminance[ref_height // 2 + 16: ref_height * 7 // 8]
    sun_column = int(np.argmax(sky.max(axis=0)))
    rotation = (int(.32 * ref_width) - sun_column) * 2
    rotated = np.roll(rgba, rotation, axis=1)
    image.pixels.foreach_set(rotated.ravel())
    ground = luminance[ref_height // 4: ref_height // 2]
    midtone = .052 if biome == "night" else .24
    scene.view_settings.exposure = float(np.clip(np.log2(midtone / max(.001, np.median(ground))), -4, 4))
    target = output_dir / ("location-" + biome + ".webp")
    image.save_render(filepath=str(target), scene=scene)
    if target.stat().st_size > 1500000:print("SIZE_TARGET_EXCEEDED", biome, target.stat().st_size, flush=True)
    records[biome] = {
        "capture": capture, "page": "https://polyhaven.com/a/" + capture,
        "source": "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/" + capture + "_4k.hdr",
        "source_sha256": hashlib.sha256((source_dir / (capture + ".hdr")).read_bytes()).hexdigest(),
        "output": target.name, "bytes": target.stat().st_size,
        "size": [width, height], "quality": 85, "within_1_5_mb_target": target.stat().st_size <= 1500000, "view_transform": "AgX",
        "exposure": scene.view_settings.exposure, "sun_source_column": sun_column,
        "rotation_columns": rotation,
        "alignment_reference_size": [ref_width, ref_height],
        "alignment_source": "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/" + capture + "_2k.hdr",
        "alignment_source_sha256": hashlib.sha256(reference_path.read_bytes()).hexdigest(),
        "blender": bpy.app.version_string,
    }
    manifest_path.write_text(json.dumps({"license": "CC0-1.0", "license_url": "https://polyhaven.com/license", "captures": records}, indent=2) + "\n")
    print("LOCATION_COMPLETE", biome, target.stat().st_size, scene.view_settings.exposure, flush=True)
    bpy.data.images.remove(image)
    bpy.data.images.remove(reference)
