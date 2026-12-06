"""Package the actual Blender contact sheet at the existing UI tile dimensions."""
from pathlib import Path
from PIL import Image
import hashlib,json
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/workshop49'
source=Path('/tmp/slot08-workshop49-catalogue.png')
image=Image.open(source).convert('RGB');assert image.size==(2816,1344)
image.save(OUT/'catalogue.webp',quality=88,method=6)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
manifest={'version':49,'image':'catalogue.webp','tileWidth':256,'tileHeight':192,'columns':11,'rows':7,'renderer':'Blender Cycles Metal, 20 samples, AgX','source':'blender/workshop49_catalogue.py','model':'parts.glb.gz','modelSha256':sha(OUT/'parts.glb.gz'),'sha256':sha(OUT/'catalogue.webp'),'bytes':(OUT/'catalogue.webp').stat().st_size,'automaticReference':'Column 0: original GT-08 stock part. Automatic in-game follows installed upgrades.','mechanicalReference':'Bottom row: six actual installed mechanisms at level20, then motor levels0,5,10,25,30. The live macro inspection renders the exact installed/previewed level.'}
(OUT/'catalogue.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest))
# The42-family sheet remains an exact Blender render; these are factual labels.
from PIL import ImageDraw,ImageFont
families=json.loads((OUT/'families.json').read_text())
family_source=Path('/tmp/slot08-workshop49-families-final.png')
family_image=Image.open(family_source).convert('RGB');assert family_image.size==(1792,1152)
draw=ImageDraw.Draw(family_image)
try:font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',15)
except OSError:font=ImageFont.load_default(size=15)
for row,(key,category) in enumerate(families['categories'].items()):
 for col,name in enumerate(category['families']):
  x=col*256;y=row*192+171
  draw.rounded_rectangle((x+7,y-3,x+249,y+18),radius=4,fill='#edf1f3')
  draw.text((x+13,y),name,fill='#21313d',font=font)
family_image.save(OUT/'families.webp',quality=90,method=6)
(OUT/'families-image.json').write_text(json.dumps({'file':'families.webp','source':'blender/workshop49_preview.py','modelSha256':sha(OUT/'parts.glb.gz'),'sha256':sha(OUT/'families.webp'),'size':[1792,1152],'columns':7,'rows':6,'tile':[256,192],'levels':[0,3,8,13,18,23,28],'renderer':'Cycles Metal16samples + factual family labels'},indent=2)+'\n')
