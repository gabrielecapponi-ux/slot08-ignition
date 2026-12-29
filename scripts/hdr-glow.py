#!/usr/bin/env python3
"""Lights brighter than white for HDR screens: 16-bit PNG, PQ curve, Display P3 (cICP 12/16/0/1)."""
import math,pathlib,struct,zlib
OUT=pathlib.Path(__file__).resolve().parent.parent/'assets'/'hdr63'
TINT={'bianca':(.82,.93,1),'rossa':(1,.07,.03),'ambra':(1,.62,.24),'rosa':(1,.16,.56),'ciano':(.12,.72,1),'verde':(.45,1,.30)}
def pq(nits):
    p=min(1,max(0,nits/10000))**(2610/16384);return ((3424/4096+2413/128*p)/(1+2392/128*p))**(2523/32)
def png(path,w,h,pixel):
    raw=bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w):
            r,g,b,a=pixel((x+.5)/w*2-1,(y+.5)/h*2-1)
            for v in (pq(r),pq(g),pq(b),a):raw+=struct.pack('>H',(int(min(1,max(0,v))*65535+.5)>>4)<<4)  # 12 real bits: half the file, no visible step
    chunk=lambda t,b:struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,16,6,0,0,0))+chunk(b'cICP',bytes([12,16,0,1]))+chunk(b'IDAT',zlib.compress(bytes(raw),9))+chunk(b'IEND',b''))
def light(tint,core,peak,halo):
    # The heart of a lamp loses its colour, the light around it keeps it.
    white=core*(.55 if min(tint)>.2 else .22);n=halo+(peak-halo)*core;return tuple(n*(c+(1-c)*white) for c in tint)
def round_glow(tint):
    def f(x,y):
        r=math.hypot(x,y);return (*light(tint,math.exp(-(r/.20)**2),1600,420),max(0,1-r)**2.4)
    return f
def strip_glow(tint):
    def f(x,y):
        d=abs(y);return (*light(tint,math.exp(-(d/.16)**2),1300,380),math.cos(math.pi*x/2)**2*max(0,1-d)**2.2)
    return f
if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    for name,tint in TINT.items():
        png(OUT/f'{name}.png',64,64,round_glow(tint));png(OUT/f'{name}-tubo.png',64,24,strip_glow(tint))
