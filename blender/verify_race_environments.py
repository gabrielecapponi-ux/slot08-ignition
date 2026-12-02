"""Check 4k photographic backdrops against the established 2k composition.
Run from anywhere: python3 blender/verify_race_environments.py [baseline commit]
"""
import io,json,subprocess,sys
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
ROOT=Path(__file__).resolve().parents[1]
folder=ROOT/'assets'/'biomes';report=[]
baseline=sys.argv[1] if len(sys.argv)>1 else 'd584224'

def horizon(image):
 c=image.convert('L').crop((0,90,512,155));px=list(c.get_flattened_data() if hasattr(c,'get_flattened_data') else c.getdata())
 values=[sum(px[j::512])/65 for j in range(512)];mean=sum(values)/512
 return [a-mean for a in values]

for theme in ['forest','alpine','harbor','coast','canyon','desert','night']:
 p=folder/f'location-{theme}.webp';new=Image.open(p).convert('RGB');assert new.size==(4096,2048)
 old=Image.open(io.BytesIO(subprocess.check_output(['git','show',f'{baseline}:assets/biomes/location-{theme}.webp'],cwd=ROOT))).convert('RGB')
 a=old.resize((512,256),Image.Resampling.LANCZOS);b=new.resize((512,256),Image.Resampling.LANCZOS);x=horizon(a);y=horizon(b)
 shift=max(range(-256,256),key=lambda d:sum(v*y[(j+d)%512] for j,v in enumerate(x)))
 difference=sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
 assert abs(shift)<=1,(theme,'horizon changed',shift)
 assert difference<5,(theme,'exposure or content changed',difference)
 record={'theme':theme,'size':new.size,'bytes':p.stat().st_size,'horizon_shift_at_512_width':shift,'mean_absolute_rgb_difference_at_512':difference};report.append(record)
 print(theme,'alignment',shift,'mean RGB difference',round(difference,3),'bytes',p.stat().st_size)
(folder/'location-validation.json').write_text(json.dumps({'comparison_commit':baseline,'results':report},indent=2)+'\n')
print('Validated all seven 4k backgrounds against the original composition')
