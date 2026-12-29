# Per-vertex wear for the fleet: how shut in every point is, how deep it sits in
# a panel gap and how exposed an edge is. Values are inverted (0 = untouched) so
# that a part without the data simply looks clean.
# Blender --background --factory-startup --python scripts/art/bake-wear55.py -- <root> <ids>
import sys,json,struct,gzip,time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root,ids=sys.argv[sys.argv.index('--')+1:][:2]
KIND={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}
WIDTH={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def dome(n,seed=5):
    k=np.arange(n)+.5;z=np.sqrt(1-k/n);r=np.sqrt(k/n);a=k*2.399963+seed;return np.stack([r*np.cos(a),r*np.sin(a),z],1)
WIDE,TIGHT=dome(18),dome(10,2)
def bake(path,out):
    raw=(gzip.open(path) if path.endswith('.gz') else open(path,'rb')).read()
    n=struct.unpack('<I',raw[12:16])[0];doc=json.loads(raw[20:20+n]);body=raw[28+n:]
    def read(i):
        a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];w=WIDTH[a['type']];t=KIND[a['componentType']]
        start=v.get('byteOffset',0)+a.get('byteOffset',0);step=v.get('byteStride',0) or w*t().itemsize
        if step==w*t().itemsize:return np.frombuffer(body,t,a['count']*w,start).reshape(-1,w)
        return np.stack([np.frombuffer(body,t,w,start+k*step) for k in range(a['count'])])
    parts=[];verts=[];tris=[];base=0
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            at=read(p['attributes']['POSITION']).astype(float);no=read(p['attributes']['NORMAL']).astype(float)
            ix=read(p['indices']).reshape(-1,3).astype(int) if 'indices' in p else np.arange(len(at)).reshape(-1,3)
            glass='glass' in doc['materials'][p['material']]['name']
            parts.append((at,no,ix));
            if not glass:verts.append(at);tris.append(ix+base);base+=len(at)
    V=np.concatenate(verts);T=np.concatenate(tris);tree=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(k) for k in t) for t in T],all_triangles=True)
    result=[];ray=tree.ray_cast
    for at,no,ix in parts:
        # Curvature on welded points: positive on the crest of an edge.
        keys,weld=np.unique(np.round(at*2e5).astype(np.int64),axis=0,return_inverse=True);weld=weld.ravel();m=len(keys)
        N=np.zeros((m,3));np.add.at(N,weld,no);N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None];P=np.zeros((m,3));P[weld]=at
        w=weld[ix];e=np.concatenate([w[:,[0,1]],w[:,[1,2]],w[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);d=P[e[:,0]]-P[e[:,1]];q=(d*d).sum(1);good=q>1e-12
        bend=np.zeros(len(e));bend[good]=((N[e[:,0]]-N[e[:,1]])*d).sum(1)[good]/np.sqrt(q[good]);sharp=np.zeros(m);count=np.zeros(m);np.add.at(sharp,e[:,0],bend);np.add.at(count,e[:,0],1);sharp/=np.maximum(1,count)
        edge=np.clip((sharp-.10)/.5,0,1)[weld]
        wide=np.zeros(m);tight=np.zeros(m)
        for i in range(m):
            nn=N[i];h=np.array([0,1,0]) if abs(nn[0])>.8 else np.array([1,0,0]);t=np.cross(nn,h);t/=max(1e-9,np.linalg.norm(t));b=np.cross(nn,t);B=np.stack([t,b,nn]);o=Vector(P[i]+nn*.00012);hit=0.
            for r in WIDE@B:
                k=ray(o,Vector(r),.055)[3]
                if k is not None:hit+=1-(k/.055)**.7
            wide[i]=hit/len(WIDE);hit=0
            for r in TIGHT@B:
                if ray(o,Vector(r),.0026)[3] is not None:hit+=1
            tight[i]=hit/len(TIGHT)
        # A little smoothing across the triangles removes sampling noise.
        for _ in range(2):
            for f in (wide,tight):
                s=np.zeros(m);np.add.at(s,e[:,0],f[e[:,1]]);f[:]=f*.5+.5*s/np.maximum(1,count)
        result.append(np.stack([wide[weld],tight[weld],edge,np.zeros(len(at))],1))
    data=(np.concatenate(result).clip(0,1)*255).round().astype(np.uint8)
    head=struct.pack('<I',len(parts))+struct.pack('<%dI'%len(parts),*[len(p[0]) for p in parts])
    with open(out,'wb') as f:f.write(gzip.compress(head+data.tobytes(),9,mtime=0))
    print('WEAR',out.split('/')[-1],len(data),data[:,:3].mean(0).round(1),flush=True)
for i in ids.split(','):
    t=time.time()
    if i not in '27':bake(f'{root}/assets/mobile-fleet/fleet-{i}.glb.gz',f'{root}/assets/cars63/wear/{i}-m.bin.gz')
    bake(f'{root}/assets/cars63/fleet-{i}.glb.gz',f'{root}/assets/cars63/wear/{i}.bin.gz')
    if i in '27':open(f'{root}/assets/cars63/wear/{i}-m.bin.gz','wb').write(open(f'{root}/assets/cars63/wear/{i}.bin.gz','rb').read())
    print('SEC',i,round(time.time()-t),flush=True)
