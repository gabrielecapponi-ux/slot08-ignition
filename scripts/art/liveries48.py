"""Original race-number/team layouts and typographic sponsor decals. No downloaded logos.
Produces one shared lossless 2048×1024 atlas; regenerate with Pillow and the macOS fonts below.
"""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/liveries48';OUT.mkdir(exist_ok=True)
S=2;im=Image.new('RGBA',(2048*S,1024*S));d=ImageDraw.Draw(im)
FONT=Path('/System/Library/Fonts/Supplemental')
def font(size,bold=True,italic=False):
 return ImageFont.truetype(str(FONT/('Arial Narrow Bold Italic.ttf' if italic else 'DIN Condensed Bold.ttf' if bold else 'Arial.ttf')),round(size*S))
def box(n):return ((n%8)*256*S,(n//8)*128*S)
def rect(n,xy,color):
 x,y=box(n);d.rectangle(tuple(round(v*S)+(x if i%2==0 else y) for i,v in enumerate(xy)),fill=color)
def text(n,label,y,size=46,color='white',italic=False):
 x,z=box(n);f=font(size,italic=italic);b=d.textbbox((0,0),label,font=f);w=b[2]-b[0]
 if w>236*S:f=font(size*236*S/w,italic=italic);b=d.textbbox((0,0),label,font=f);w=b[2]-b[0]
 d.text((x+(256*S-w)/2-b[0],z+y*S-b[1]),label,font=f,fill=color)
numbers=['08','21','32','47','63','76','88','91','99']
teams=['APEX WORKS','VECTOR SPORT','NOVA RACING','RALLY LAB','ROSSO CORSA','ENDURANCE','COAST RACING','PROTO WORKS','ION MOTORSPORT']
accents=['#ff471f','#00c6ed','#f9b400','#22d370','#e32037','#26b79d','#ffac30','#ed183e','#05d6de']
for i in range(9):
 rect(i,(6,4,250,124),'#fffdf4');rect(i,(6,4,250,22),'#14202a');text(i,'SLOT 08 • RACING',7,14)
 text(i,numbers[i],30,93,'#10151c',True);rect(i,(6,114,250,124),accents[i])
 # Team marks are an original fictional racing identity, separate from sponsor lettering.
 text(9+i,teams[i],21,41,'#ffffff',True);rect(9+i,(18,76,238,82),accents[i]);text(9+i,'COMPETITION ENGINEERING',93,14,'#eeeeee')
sponsors=[('TORQUA','#123c91','#ffe431'),('frenix','#ee192b','#ffffff'),('KRONO','#e32428','#fffdf7'),('Lubra 8','#ffffff','#17337c'),('VOLTARE','#ffffff','#e52529'),('corsaro','#155bc0','#ffffff'),('MOTRIX','#e61e26','#ffffff'),('R9 WHEELS','#171b20','#ffffff')]
for j,(label,bg,fg) in enumerate(sponsors):
 n=18+j;rect(n,(5,18,251,110),bg);text(n,label,39,48,fg,True)
# A white tile carries vertex-colour paint stripes without another material or draw call.
rect(26,(0,0,255,127),'white')
text(27,'TOW',38,35,'#f5312b');rect(27,(116,85,140,99),'#f5312b')
for i in range(9):
 n=28+i;rect(n,(5,12,251,116),'#141b22');text(n,'GT / '+numbers[i],27,52);text(n,'TECHNICAL INSPECTION',90,14,'#f6b52e')
text(37,'TORQUA',35,50,'#f8f2d4',True)
rect(37,(18,96,238,104),'#e9b23e')
im.resize((2048,1024),Image.Resampling.LANCZOS).save(OUT/'race-decals.webp',lossless=True,exact=True)
(OUT/'atlas.json').write_text(json.dumps({'width':2048,'height':1024,'cell':[256,128],'raceNumbers':numbers,'teams':teams,'sponsors':[s[0] for s in sponsors],'previewAtlasSha256':'931514373ae7573f3ff16982a4973eaedd37abe9b11001cdbcee29c5b82b865c','authorship':'Original layout and typographic text; no downloaded logos, endorsement, or manufacturer vehicle replicas.','tiles':{'numbers':[0,8],'teams':[9,17],'sponsors':[18,25],'solid':26,'tow':27,'inspection':[28,36]}},indent=2)+'\n')
print((OUT/'race-decals.webp').stat().st_size)
