"""Package native4K Cycles panoramas/CC0 photo plates, mobile copies and cards.
No panorama is upscaled. Ground swatches are original deterministic texture data.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,hashlib,shutil
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/environments45';(OUT/'mobile').mkdir(exist_ok=True);(OUT/'cards').mkdir(exist_ok=True)
for theme,source in [('garden','forest'),('seaside','coast')]:
 target=OUT/f'{theme}.webp';original=ROOT/f'assets/biomes/location-{source}.webp'
 if not target.exists() or target.read_bytes()!=original.read_bytes():shutil.copyfile(original,target)
def save_webp(image,path,quality):
 temporary=path.with_name('.'+path.name+'.tmp.webp');image.save(temporary,'WEBP',quality=quality,method=6);temporary.replace(path)
rng=np.random.default_rng(4508);N=512;y,x=np.mgrid[0:N,0:N]
def noise(scale):
 a=rng.random((scale,scale));return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((N,N),Image.Resampling.BICUBIC))/255-.5
broad=noise(12);medium=noise(80);fine=rng.random((N,N))-.5
for theme in ['playroom','garden','seaside','orbital','underwater']:
 if theme=='playroom':
  grain=np.sin(x*.06+np.sin(y*.13)*2+medium*3)*.035+np.sin(y*1.7+x*.012)*.018+fine*.018
  base=np.array([180,145,103]);value=grain+medium*.035+broad*.025
  # Staggered metric ash boards; joints occupy1 texel, not cartoon outlines.
  joints=(y%64==0)|(((x+(y//64%2)*128)%256==0));value[joints]-=.18
 elif theme=='garden':base=np.array([104,125,66]);value=broad*.15+medium*.17+fine*.14
 elif theme=='orbital':base=np.array([121,124,127]);value=broad*.12+medium*.16+fine*.22
 else:base=np.array([196,181,137]) if theme=='seaside' else np.array([161,180,146]);value=broad*.07+medium*.08+fine*.10+np.sin(y*.13+broad*4)*.025
 rgb=np.clip(base[None,None,:]*(1+value[:,:,None]),0,255).astype('uint8');im=Image.fromarray(rgb);draw=ImageDraw.Draw(im)
 if theme=='garden':
  for i in range(6500):
   xx=int(rng.integers(N));yy=int(rng.integers(N));col=(int(rng.integers(67,132)),int(rng.integers(95,150)),int(rng.integers(40,81)));draw.line((xx,yy,xx+int(rng.integers(-2,3)),yy-int(rng.integers(2,7))),fill=col,width=1)
 if theme in ['seaside','orbital','underwater']:
  for i in range(700):
   xx=int(rng.integers(N));yy=int(rng.integers(N));r=int(rng.integers(1,3));v=int(rng.integers(-28,30));col=tuple(int(np.clip(int(c)+v,0,255)) for c in base);draw.ellipse((xx,yy,xx+r*2,yy+r),fill=col)
 save_webp(im,OUT/f'ground-{theme}.webp',92)
def perspective(im,yaw=0,pitch=0,fov=83):
 W,H=640,360;xx,yy=np.meshgrid(np.linspace(-1,1,W),np.linspace(1,-1,H));xx*=np.tan(np.deg2rad(fov/2));yy*=np.tan(np.deg2rad(fov/2))*H/W;zz=np.ones_like(xx);norm=np.sqrt(xx*xx+yy*yy+zz*zz);xx/=norm;yy/=norm;zz/=norm
 yp=yy*np.cos(pitch)+zz*np.sin(pitch);zp=-yy*np.sin(pitch)+zz*np.cos(pitch);xp=xx*np.cos(yaw)+zp*np.sin(yaw);zp=-xx*np.sin(yaw)+zp*np.cos(yaw)
 u=(.5+np.arctan2(xp,zp)/(2*np.pi))%1;v=.5-np.arcsin(yp)/np.pi;pixels=np.asarray(im.convert('RGB'));return Image.fromarray(pixels[np.clip((v*im.height).astype(int),0,im.height-1),(u*im.width).astype(int)%im.width])
records=[]
for theme in ['playroom','garden','seaside','orbital','underwater']:
 path=OUT/f'{theme}.webp'
 if not path.exists():continue
 im=Image.open(path);assert im.size==(4096,2048),(theme,im.size)
 save_webp(im.resize((2048,1024),Image.Resampling.LANCZOS),OUT/'mobile'/path.name,85)
 yaw,pitch,fov={'playroom':(-.14,.04,100),'garden':(.6,0,85),'seaside':(-.6,.02,83),'orbital':(-.38,.35,92),'underwater':(.40,.02,95)}[theme]
 save_webp(perspective(im,yaw,pitch,fov),OUT/'cards'/path.name,88)
 source= {'garden':'assets/biomes/location-forest.webp','seaside':'assets/biomes/location-coast.webp'}.get(theme,'blender/playground45_panorama.py')
 records.append({'theme':theme,'master':[4096,2048],'mobile':[2048,1024],'card':[640,360],'source':source,'provenance':'assets/biomes/location-sources.json' if theme in ['garden','seaside'] else 'Original Cycles Blender scene (CPU/Metal); editable '+theme+'-master.blend','files':[{ 'file':str(p.relative_to(OUT)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in [path,OUT/'mobile'/path.name,OUT/'cards'/path.name,OUT/f'ground-{theme}.webp']]})
(OUT/'panorama-manifest.json').write_text(json.dumps({'version':45,'processing':'Native4K master images;2K Lanczos mobile;640×360 perspective projection cards (no upscaling)','rgbaMobilePanoramaBytes':2048*1024*4,'rgbaGroundBytes':512*512*4,'environments':records},indent=2)+'\n')
print('ENVIRONMENTS45_PACKAGED',[r['theme'] for r in records])
