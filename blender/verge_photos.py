"""Bake seamless ground swatches from the Blender-prepared CC0 location panoramas.

Run blender -b -P blender/verge_photos.py from the repository.
"""
from pathlib import Path
import bpy
import numpy as np

assets = Path(__file__).resolve().parents[1] / "assets" / "biomes"
themes = ["forest", "alpine", "coast", "desert", "canyon", "night", "harbor"]
edge = 384
atlas = np.ones((edge * 2, edge * 4, 4), dtype=np.float32)
v, u = (np.indices((edge, edge), dtype=np.float32) + .5) / edge

for i, theme in enumerate(themes):
    image = bpy.data.images.load(str(assets / ("location-" + theme + ".webp")))
    width, height = image.size
    source = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(source)
    source = source.reshape(height, width, 4)
    # Intersect a horizontal patch below the camera with the spherical photograph.
    # Blend four overlapping projections so the value and slope match on every edge.
    rgb = np.zeros((edge, edge, 3), dtype=np.float32)
    for dx in (0, 1):
        for dy in (0, 1):
            x, y = (u - dx) * 1.15 + .6, (v - dy) * 1.15 + .8
            longitude = np.arctan2(y, x)
            latitude = -np.arctan2(1., np.hypot(x, y))
            px = ((longitude / (2 * np.pi) + .5) * width) % width
            py = (latitude / np.pi + .5) * (height - 1)
            ix, iy = px.astype(int), py.astype(int)
            fx, fy = (px - ix)[..., None], (py - iy)[..., None]
            top = source[iy, ix, :3] * (1 - fx) + source[iy, (ix + 1) % width, :3] * fx
            bottom = source[iy + 1, ix, :3] * (1 - fx) + source[iy + 1, (ix + 1) % width, :3] * fx
            wx, wy = u*u*(3-2*u), v*v*(3-2*v)
            weight = (wx if dx else 1-wx) * (wy if dy else 1-wy)
            rgb += (top * (1-fy) + bottom * fy) * weight[...,None]
    row, col = 1 - i // 4, i % 4
    atlas[row*edge:(row+1)*edge, col*edge:(col+1)*edge, :3] = rgb
    bpy.data.images.remove(image)

output = bpy.data.images.new("Circuit verge swatches", width=edge*4, height=edge*2, alpha=False, float_buffer=True)
output.pixels.foreach_set(atlas.ravel())
scene = bpy.context.scene
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 88
output.save_render(filepath=str(assets / "location-ground.webp"), scene=scene)
