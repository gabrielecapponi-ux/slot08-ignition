"""Lossy 2K mobile delivery copies; original 4K photographs remain untouched."""
import hashlib
import json
from pathlib import Path
from PIL import Image, __version__

assets = Path(__file__).resolve().parents[2] / 'assets'
output = assets / 'biomes' / 'mobile'
output.mkdir(exist_ok=True)
records = []
for theme in ['forest', 'alpine', 'coast', 'harbor', 'canyon', 'desert', 'night']:
    source = assets / 'biomes' / ('location-' + theme + '.webp')
    target = output / source.name
    with Image.open(source) as image:
        assert image.size == (4096, 2048)
        image.resize((2048, 1024), Image.Resampling.LANCZOS).save(target, 'WEBP', quality=85, method=6)
    with Image.open(target) as checked:
        assert checked.size == (2048, 1024)
        checked.load()
    records.append({'file': target.name, 'source': '../' + source.name,
                    'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                    'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                    'bytes': target.stat().st_size, 'size': [2048, 1024],
                    'rgbaGpuBytes': 2048 * 1024 * 4})
(output / 'manifest.json').write_text(json.dumps({'tool': 'Pillow ' + __version__,
    'processing': '2× Lanczos reduction from packaged display-referred panoramas, WebP quality85. Orientation and exposure unchanged.',
    'provenance': '../location-sources.json', 'assets': records}, indent=2) + '\n')
print('MOBILE_PANORAMAS_VERIFIED', len(records))
