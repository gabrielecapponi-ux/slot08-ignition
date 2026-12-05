"""Package the Higgsfield panorama at its real resolution; never upscale it."""
from pathlib import Path
from PIL import Image
import math, json, hashlib
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/environments46'
image=Image.open(OUT/'garden-source.png').convert('RGB')
assert image.size==(2816,1408)
(OUT/'mobile').mkdir(exist_ok=True);(OUT/'cards').mkdir(exist_ok=True)
image.save(OUT/'garden.webp','WEBP',quality=92,method=6)
image.resize((2048,1024),Image.Resampling.LANCZOS).save(OUT/'mobile/garden.webp','WEBP',quality=86,method=6)
W,H=640,360;scale=math.tan(math.radians(92/2));pixels=image.load();card=Image.new('RGB',(W,H));out=card.load()
for j in range(H):
 for i in range(W):
  x=(2*i/(W-1)-1)*scale;y=(1-2*j/(H-1))*scale*H/W
  u=(.5+math.atan2(x,1)/(2*math.pi))%1;v=.5-math.asin(y/math.sqrt(x*x+y*y+1))/math.pi
  out[i,j]=pixels[int(u*image.width)%image.width,min(image.height-1,max(0,int(v*image.height)))]
card.save(OUT/'cards/garden.webp','WEBP',quality=90,method=6)
files=[]
for name in ['garden-source.png','garden.webp','mobile/garden.webp','cards/garden.webp']:
 p=OUT/name
 files.append({'file':name,'dimensions':list(Image.open(p).size),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
record={'release':46,'kind':'AI-generated environment panorama, not a real location photograph','provider':'Higgsfield','model':'gpt_image_2_6','jobId':'620abf97-ac11-482b-8636-3769be267862','quotedCredits':3.25,'requestedTier':'4k','actualNativeDimensions':[2816,1408],'note':'4096x2048 was rejected by the backend before submission. The successful request uses2816x1408; no upscaling or claim of native4K. Other Blender/photographic worlds retain their original4K masters.','files':files}
(OUT/'provenance.json').write_text(json.dumps(record,indent=2)+'\n')
print(json.dumps(files,indent=2))
