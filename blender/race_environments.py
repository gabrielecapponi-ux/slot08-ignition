"""Prepare panoramic game textures from Poly Haven CC0 photographic HDRIs.

Download each 2k .hdr from https://polyhaven.com/a/<capture> into one folder.
Run blender -b -P blender/race_environments.py -- <folder>.
The horizontal rotation is periodic and keeps the equator at the true horizon.
"""
from pathlib import Path
import sys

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

source_dir = Path(sys.argv[sys.argv.index("--") + 1])
output_dir = Path(__file__).resolve().parents[1] / "assets" / "biomes"
scene = bpy.context.scene
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 78

for biome, capture in CAPTURES.items():
    image = bpy.data.images.load(str(source_dir / (capture + ".hdr")))
    width, height = image.size
    assert width == 2 * height
    rgba = np.empty(height * width * 4, dtype=np.float32)
    image.pixels.foreach_get(rgba)
    rgba = rgba.reshape(height, width, 4)
    luminance = rgba[:, :, :3] @ np.array([.2126, .7152, .0722], dtype=np.float32)
    # Match the key light in the game to the brightest area above the horizon.
    sky = luminance[height // 2 + 16: height * 7 // 8]
    sun_column = int(np.argmax(sky.max(axis=0)))
    rotated = np.roll(rgba, int(.32 * width) - sun_column, axis=1)
    image.pixels.foreach_set(rotated.ravel())
    ground = luminance[height // 4: height // 2]
    midtone = .052 if biome == "night" else .24
    scene.view_settings.exposure = float(np.clip(np.log2(midtone / max(.001, np.median(ground))), -4, 4))
    image.save_render(filepath=str(output_dir / ("location-" + biome + ".webp")), scene=scene)
    bpy.data.images.remove(image)
