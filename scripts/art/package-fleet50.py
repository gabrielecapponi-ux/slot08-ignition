"""Package exact Blender previews and atomically promote a validated fleet50 batch.
python3 scripts/art/package-fleet50.py STAGING PREVIEWS [--publish]
Turntable WebP packing must finish first (blender/fleet50_turntable.py --pack).
"""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys,hashlib,struct,shutil
ROOT=Path(__file__).resolve().parents[2];stage=Path(sys.argv[1]);previews=Path(sys.argv[2])
names=['GT-08','RS Touring','LM Prototipo','Rally','Berlinetta','Endurance GT','Targa','Gruppo C','Hypercar']
atlas=Image.new('RGBA',(768,384));sheet=Image.new('RGB',(1920,1290),'#202a34');draw=ImageDraw.Draw(sheet);records=[]
for i in range(9):
 im=Image.open(previews/f'{i}.png').convert('RGBA');assert im.size==(640,400)
 bounds=im.getchannel('A').point(lambda a:255 if a>10 else 0).getbbox();assert bounds
 tile=im.crop(bounds);tile.thumbnail((244,116),Image.Resampling.LANCZOS);cell=Image.new('RGBA',(256,128));cell.paste(tile,((256-tile.width)//2,(128-tile.height)//2));atlas.paste(cell,((i%3)*256,(i//3)*128))
 x=i%3*640;y=i//3*430;sheet.paste(im,(x,y+30),im);draw.text((x+15,y+9),names[i],fill='white')
 path=stage/f'fleet-{i}.glb';raw=path.read_bytes();doc=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
 records.append({'chassis':i,'name':names[i],'bytes':len(raw),'triangles':sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']),'materials':len(doc['materials']),'sourceSHA256':hashlib.sha256(raw).hexdigest(),'decalSHA256':hashlib.sha256((stage/'liveries48'/f'fleet-{i}.json').read_bytes()).hexdigest(),'previewAlphaPixels':sum(a>10 for a in im.getchannel('A').getdata())})
atlas.save(stage/'fleet-catalog.webp',lossless=True,exact=True)
sheet.save(ROOT/'docs/fleet50-catalogue.webp',quality=90)
turn=json.loads((stage/'race-fleet/photographic-manifest.json').read_text());assert len(turn['sheets'])==9
for i,r in enumerate(records):assert next(t for t in turn['sheets'] if t['file']==f'fleet-{i}.webp')['source_sha256']==r['sourceSHA256']
manifest={'generator':'blender/fleet50_variants.py','exportGenerator':'blender/fleet50_export.py','previewGenerator':'blender/fleet50_preview.py','packageGenerator':'scripts/art/package-fleet50.py','originalGeometry':False,'sources':'assets/fleet50/sources.json','geometry':'Seven modified licensed professional cars, two original sports prototypes; no release49 body shell retained','livery':{'generator':'src/render/race-livery.js','atlas':'assets/liveries48/race-decals.webp','atlasSHA256':hashlib.sha256((ROOT/'assets/liveries48/race-decals.webp').read_bytes()).hexdigest(),'embedding':'Shared runtime atlas, same projected triangles included in editable masters and all prebaked previews. GLBs intentionally texture-free.'},'models':records,'catalogue':{'file':'fleet-catalog.webp','columns':3,'rows':3,'tile':[256,128],'bytes':(stage/'fleet-catalog.webp').stat().st_size},'finish':{'metalness':0,'roughness':.24,'clearcoat':.95,'clearcoatRoughness':.09},'wheelRadiusMetres':'Measured from each GT_tyre; see mobile manifest bounds','sourceUnits':'metres, Blender Z up; GLB Y up','wheelCentresBlender':'Actual professional axle track is preserved; runtime wheelMounts reads each source'}
(stage/'fleet50/liveries48').mkdir(parents=True,exist_ok=True)
for i in range(9):shutil.copyfile(stage/'liveries48'/f'fleet-{i}.json',stage/'fleet50/liveries48'/f'fleet-{i}.json')
(stage/'fleet50/manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
if '--publish' in sys.argv:
 paths=[Path('fleet50/liveries48')/f'fleet-{i}.json' for i in range(9)]+[Path(f'fleet-{i}.glb') for i in range(9)]+[Path('mobile-fleet')/f'fleet-{i}.glb.gz' for i in range(9)]+[Path('race-fleet')/f'fleet-{i}.webp' for i in range(9)]+[Path('fleet50')/p.name for p in (stage/'fleet50').glob('*.blend')]+[Path('fleet50/manifest.json'),Path('mobile-fleet/fleet50-manifest.json'),Path('race-fleet/photographic-manifest.json'),Path('fleet-catalog.webp')]
 for rel in paths:
  target=ROOT/'assets'/rel;target.parent.mkdir(parents=True,exist_ok=True);temp=target.with_name(target.name+'.tmp');shutil.copyfile(stage/rel,temp);temp.replace(target)
 # Error fallback must depict the same GT, not its retired shell.
 shutil.copyfile(stage/'fleet-0.glb',ROOT/'assets/race-gt.glb')
print(json.dumps({'models':len(records),'fullTriangles':sum(r['triangles'] for r in records),'fullBytes':sum(r['bytes'] for r in records),'catalogueBytes':manifest['catalogue']['bytes'],'published':'--publish' in sys.argv}))
