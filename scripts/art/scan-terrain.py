"""Prepare the CC0 photogrammetric terrain materials (Pillow and numpy).

Usage: python scripts/art/scan-terrain.py /path/to/Poly-Haven-1k-maps
Inputs are the 1k JPG Diffuse/nor_gl/Rough/AO maps listed in PROVENANCE.md,
renamed <asset>-col.jpg, <asset>-norm.jpg, <asset>-rough.jpg, <asset>-ao.jpg.
The second WebP in each pair packs normal and roughness tiles left to right.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

source = Path(sys.argv[1])
target = Path(__file__).resolve().parents[2] / 'assets/biomes/ground'
target.mkdir(parents=True, exist_ok=True)
edge = 1024
v, u = np.indices((edge, edge), dtype=np.float32) / edge

def noise(waves, seed):
    rng = np.random.default_rng(seed)
    values = rng.uniform(-1, 1, (waves, waves)).astype('f')
    x, y = u * waves, v * waves
    i, j = x.astype(int), y.astype(int)
    fx, fy = x-i, y-j
    fx, fy = fx*fx*(3-2*fx), fy*fy*(3-2*fy)
    return ((1-fy) * ((1-fx)*values[j,i]+fx*values[j,(i+1)%waves]) +
            fy * ((1-fx)*values[(j+1)%waves,i]+fx*values[(j+1)%waves,(i+1)%waves]))

def layer(name, repeats, seed):
    # Integer repeats and periodic UV distortion preserve seamless borders.
    x = (u*repeats + .018*noise(4,31+seed) + .12*seed) % 1
    y = (v*repeats + .019*noise(3,61+seed) + .17*seed) % 1
    out = []
    for suffix in ('col','norm','rough','ao'):
        channel = 'RGB' if suffix in ('col','norm') else 'L'
        im = np.asarray(Image.open(source / f'{name}-{suffix}.jpg').convert(channel))
        out.append(im[(y*im.shape[0]).astype(int)%im.shape[0], (x*im.shape[1]).astype(int)%im.shape[1]].astype('f') / 255)
    return out

def blend(left, right, variation, coverage):
    weight = np.clip(.5 + (variation + coverage)*2.9,0,1)
    weight = weight*weight*(3-2*weight)
    return [l + ((r-l) * (weight[:,:,None] if l.ndim==3 else weight))
            for l,r in zip(left,right)]

def build(name, a, ra, b, rb, coverage, seed, moss=False):
    left = layer(a, ra, seed)
    if moss:
        mossy_ground = layer('rocky_terrain_02', 1, seed+2)
        left = blend(left, mossy_ground, .65*noise(3,7) + .35*noise(12,4), .11)
    right = layer(b, rb, seed+1)
    variation = .61*noise(4,seed) + .25*noise(10,seed+12) + .14*noise(41,seed+7)
    albedo, normal, rough, ao = blend(left, right, variation, coverage)
    # Keep cavities in glancing light while preserving the captured albedo.
    albedo *= (.78+.22*ao)[:,:,None]
    normal = normal*2-1
    normal /= np.maximum(.01, np.linalg.norm(normal,axis=2)[:,:,None])
    image = Image.fromarray((np.clip(albedo,0,1)*255+.5).astype('uint8'))
    image.save(target/(name+'.webp'),quality=87,method=6)
    n = Image.fromarray(((normal*.5+.5)*255).astype('uint8')).resize((512,512),Image.Resampling.LANCZOS)
    r = Image.fromarray((rough*255).astype('uint8')).resize((512,512),Image.Resampling.LANCZOS).convert('RGB')
    data = Image.new('RGB',(1024,512));data.paste(n);data.paste(r,(512,0))
    data.save(target/(name+'-surface.webp'), quality=87,method=6)

# Macro-scale coverage follows the biome. Leaf litter and grass share the same
# surface instead of appearing as two screen-space overlays at different scales.
build('woodland','leafy_grass',2,'forest_floor',2,-.18,2,moss=True)
build('alpine','snow_03',2,'grass_path_2',2,-.19,7)
build('sand','sandy_gravel',2,'grass_path_2',3,-.37,17)
build('ochre','red_sand',2,'grass_path_2',3,-.2,23)
build('service','worn_asphalt',1,'gravel_floor_03',3,.06,29)
build('ballast','gravel_floor_03',2,'sandy_gravel',3,-.22,31)
