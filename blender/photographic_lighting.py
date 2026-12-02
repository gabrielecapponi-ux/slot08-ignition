"""Prepare linear HDR lighting from the same CC0 captures as the race backgrounds.

blender --background --factory-startup --python blender/photographic_lighting.py -- SOURCE
Download <capture>_1k.hdr from the URLs recorded in assets/lighting/sources.json.
The visible panorama stays separate: display-referred WebP is never used as HDR light.
"""
import hashlib
import json
from pathlib import Path
import sys

import bpy
import numpy as np

CAPTURES = {
    'forest': 'autumn_meadow', 'alpine': 'snowy_hillside_02',
    'harbor': 'small_harbor_01', 'coast': 'fish_hoek_beach',
    'canyon': 'valley_of_desolation', 'desert': 'drakensberg_solitary_mountain',
    'night': 'night_bridge', 'studio': 'studio_small_09',
}
# Broad overcast highlights can select another column at a different resolution.
# Use the existing 2K backdrop orientation for these two captures.
CANONICAL_ROTATION = {'alpine': -328 / 2048, 'coast': -356 / 2048}
source = Path(sys.argv[sys.argv.index('--') + 1])
output = Path(__file__).resolve().parents[1] / 'assets' / 'lighting'
output.mkdir(parents=True, exist_ok=True)
records = []
for theme, capture in CAPTURES.items():
    path = source / (capture + '_1k.hdr')
    image = bpy.data.images.load(str(path))
    w, h = image.size
    assert (w, h) == (1024, 512)
    data = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    rgba = data.reshape(h, w, 4)
    luminance = rgba[:, :, :3] @ np.array([.2126, .7152, .0722])
    rotation = 0
    if theme != 'studio':
        sun = int(np.argmax(luminance[h // 2 + 16:h * 7 // 8].max(axis=0)))
        rotation = round(CANONICAL_ROTATION[theme] * w) if theme in CANONICAL_ROTATION else int(.32 * w) - sun
        rgba = np.roll(rgba, rotation, axis=1)
    # Keep a bright environment's contrast, while the directional light supplies
    # the solar disc and its shadow. Clipping only extreme radiance avoids counting
    # the sun twice, and prevents hot pixels in the roughness mip chain.
    median = float(np.median(luminance[h // 4:h // 2]))
    target = .10 if theme == 'night' else .24
    gain = float(np.clip(target / max(.001, median), .0625, 16))
    rgba[:, :, :3] *= gain
    light = rgba[:, :, :3] @ np.array([.2126, .7152, .0722])
    rgba[:, :, :3] *= np.minimum(1, 16 / np.maximum(light, .000001))[:, :, None]
    destination = output / (theme + '.hdr')
    # Write scene-linear RGBE directly. Image.save() can apply the input image's
    # display conversion; a lighting asset must retain values above 1.0.
    rgb = np.flipud(rgba[:, :, :3]).copy()
    peak = rgb.max(axis=2)
    mantissa, exponent = np.frexp(peak)
    scale = mantissa * 256 / np.maximum(peak, 1e-32)
    rgbe = np.zeros((h, w, 4), dtype=np.uint8)
    rgbe[:, :, :3] = np.clip(rgb * scale[:, :, None], 0, 255).astype(np.uint8)
    rgbe[:, :, 3] = np.where(peak > 1e-32, exponent + 128, 0).astype(np.uint8)
    # Literal packets of <=128 bytes are valid Radiance scanline RLE.
    with destination.open('wb') as stream:
        stream.write(('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (h, w)).encode())
        for row in rgbe:
            stream.write(bytes([2, 2, w >> 8, w & 255]))
            for channel in range(4):
                for start in range(0, w, 128):
                    packet = row[start:start + 128, channel].tobytes()
                    stream.write(bytes([len(packet)]));stream.write(packet)
    bpy.data.images.remove(image)
    # Read the deliverable again: this must remain scene-linear, above display white.
    checked = bpy.data.images.load(str(destination))
    check = np.empty(w * h * 4, dtype=np.float32)
    checked.pixels.foreach_get(check)
    maximum = float(check.reshape(-1, 4)[:, :3].max())
    print('HDR_CHECK', theme, maximum, float(rgb.max()), float(rgba[:,:,:3].max()), checked.colorspace_settings.name, checked.is_float, bool(np.isfinite(check).all()))
    assert maximum > .05 and np.isfinite(check).all()
    assert abs(maximum - float(rgb.max())) < .02 * float(rgb.max())
    bpy.data.images.remove(checked)
    records.append({
        'theme': theme, 'capture': capture, 'page': 'https://polyhaven.com/a/' + capture,
        'source': 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/' + path.name,
        'sourceSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
        'file': destination.name, 'bytes': destination.stat().st_size,
        'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(),
        'gain': gain, 'rotation': rotation / w, 'verifiedLinearPeak': maximum, 'size': [w, h],
    })
(output / 'sources.json').write_text(json.dumps({
    'license': 'CC0-1.0', 'licenseURL': 'https://polyhaven.com/license',
    'tool': 'Blender ' + bpy.app.version_string,
    'processing': 'Linear exposure normalization, solar alignment and radiance limiting; reimport verified.',
    'assets': records,
}, indent=2) + '\n')
print('Verified photographic environments:', len(records))
