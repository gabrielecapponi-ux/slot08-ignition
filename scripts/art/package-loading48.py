"""Package the three actual-geometry Cycles loading renders below 400KB total."""
import hashlib
import json
import tempfile
from pathlib import Path
from PIL import Image, __version__

root=Path(__file__).resolve().parents[2]
source=Path(tempfile.gettempdir())/'slot08-loading48-renders'
output=root/'assets'/'loading';output.mkdir(exist_ok=True)
records=[]
for name in ['workshop','track','grid']:
    target=output/(name+'.webp')
    with Image.open(source/(name+'.png')) as image:
        assert image.size==(960,540)
        image.convert('RGB').save(target,'WEBP',quality=86,method=6)
    with Image.open(target) as checked:
        checked.load();assert checked.size==(960,540)
    records.append({'file':target.name,'size':[960,540], 'bytes':target.stat().st_size,
                    'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
assert sum(entry['bytes'] for entry in records)<400000
sources=['assets/fleet-'+str(i)+'.glb' for i in [0,2,3,5,8]]
sources+=['assets/fleet48/liveries48/fleet-'+str(i)+'.json' for i in [0,2,3,5,8]]
sources+=['assets/liveries48/race-decals.webp','blender/fleet48_livery.py','assets/workshop40/parts.glb.gz','assets/botanical.glb','assets/lighting/studio.hdr',
          'assets/lighting/forest.hdr','assets/biomes/ground/woodland.webp','blender/loading48_scenes.py']
(output/'manifest.json').write_text(json.dumps({
    'render':'Blender 5.2.1 / Cycles Metal / 24 samples / OpenImageDenoise / AgX',
    'packager':'Pillow '+__version__+' / WebP quality86',
    'description':'Loading illustrations of the actual fleet and upgrade geometry in composed workshop, circuit and grid scenes; not gameplay captures.',
    'sources':[{'file':path,'sha256':hashlib.sha256((root/path).read_bytes()).hexdigest()} for path in sources],
    'images':records},indent=2)+'\n')
print('LOADING_IMAGES_VERIFIED',sum(entry['bytes'] for entry in records))
