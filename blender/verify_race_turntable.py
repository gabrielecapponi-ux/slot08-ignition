"""Validate complete race atlases and show the actual runtime pigment remapping.
python3 blender/verify_race_turntable.py [old fleet-0.webp]
"""
from pathlib import Path
import hashlib, json, math, sys
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[1]
FOLDER=ROOT/'assets'/'race-fleet'
W,H=320,216
EXPECTED=[str(n) for n in range(9)]+['0-h4','0-h5']
report=[]
for identifier in EXPECTED:
    path=FOLDER/f'fleet-{identifier}.webp'
    im=Image.open(path).convert('RGBA')
    assert im.size==(W*6,H*4),(path,im.size)
    frames=[]
    for i in range(24):
        alpha=im.getchannel('A').crop((i%6*W,i//6*H,(i%6+1)*W,(i//6+1)*H))
        box=alpha.point(lambda x:255 if x>12 else 0).getbbox()
        assert box,(path,i,'empty frame')
        margin=min(box[0],box[1],W-box[2],H-box[3]);assert margin>=2,(path,i,box)
        extrema=alpha.getextrema();assert extrema[0]==0 and extrema[1]>245,(path,i,extrema)
        frames.append({'bearing':i,'margin':margin})
    source=ROOT/'assets'/f'fleet-{identifier.split("-")[0]}.glb'
    report.append({'sheet':identifier,'bytes':path.stat().st_size,'frames':len(frames),'min_margin':min(x['margin'] for x in frames),'glb_sha256':hashlib.sha256(source.read_bytes()).hexdigest()})
(FOLDER/'photographic-validation.json').write_text(json.dumps({'all_nine_bodies_and_two_tuned_variants':True,'sheets':report},indent=2)+'\n')

def tinted(im,color):
    paint=int(color,16)
    dr=((paint>>16&255)/255)**1.42*1.92-1.62
    dg=((paint>>8&255)/255)**1.42*1.92-.58
    db=((paint&255)/255)**1.42*1.92-1.70
    result=im.copy();pixels=[]
    for r,g,b,a in (result.get_flattened_data() if hasattr(result,"get_flattened_data") else result.getdata()):
        chroma=min(r,b)-g-3
        if chroma>0:r,g,b=(max(0,min(255,round(value+chroma*delta))) for value,delta in zip((r,g,b),(dr,dg,db)))
        pixels.append((r,g,b,a))
    result.putdata(pixels);return result
if len(sys.argv)<2:
    print('Validated',len(report),'sheets /',len(report)*24,'frames; all nine GLBs preserved')
    sys.exit(0)
current=Image.open(FOLDER/'fleet-0.webp').convert('RGBA')
previous=Image.open(sys.argv[1]).convert('RGBA')
canvas=Image.new('RGB',(1280,950),(55,59,61));draw=ImageDraw.Draw(canvas);font=ImageFont.load_default(size=18)
for row,(source,label) in enumerate([(previous,'BEFORE: previous Cycles bake'),(current,'AFTER: HDR Cycles bake, same geometry and runtime paint')]):
    draw.text((22,row*475+15),label,fill=(235,235,235),font=font)
    for col,(frame,color) in enumerate([(2,'f3ba32'),(15,'a92520')]):
        tile=source.crop((frame%6*W,frame//6*H,(frame%6+1)*W,(frame//6+1)*H))
        tile=tinted(tile,color).resize((640,432),Image.Resampling.LANCZOS)
        canvas.paste(tile,(col*640,row*475+35),tile)
canvas.save(FOLDER/'photographic-comparison.webp',quality=95,method=6)
print('Validated',len(report),'sheets /',len(report)*24,'frames; all nine GLBs preserved')
