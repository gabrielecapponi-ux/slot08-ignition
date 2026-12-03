"""Package the actual Blender contact sheet at the existing UI tile dimensions."""
from pathlib import Path
from PIL import Image
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/workshop40'
source=Path('/tmp/slot08-workshop40-catalogue.png')
image=Image.open(source).convert('RGB');assert image.size==(2816,1344)
image.save(OUT/'catalogue.webp',quality=88,method=6)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
manifest={'version':40,'image':'catalogue.webp','tileWidth':256,'tileHeight':192,'columns':11,'rows':7,'renderer':'Blender Cycles CPU, 20 samples, AgX','source':'blender/workshop40_preview.py','model':'parts.glb.gz','modelSha256':sha(OUT/'parts.glb.gz'),'sha256':sha(OUT/'catalogue.webp'),'bytes':(OUT/'catalogue.webp').stat().st_size,'automaticReference':'Column 0: original GT-08 stock part. Automatic in-game follows installed upgrades.','mechanicalReference':'Bottom row: six actual installed mechanisms at level20, then motor levels0,5,10,25,30. The live macro inspection renders the exact installed/previewed level.'}
(OUT/'catalogue.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest))
