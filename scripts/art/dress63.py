"""Second half of the forge: colours, glass, lamps and wheels -> fleet-<id>.glb.
blender -b --factory-startup -P scripts/art/dress63.py -- out_dir id wheel_style [phone] [k=v]
Paint is written white, with every gap and shadow in it: the garage colours it."""
import bpy,sys,os,json,math,struct,subprocess,time
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import wheels63
A=sys.argv[sys.argv.index('--')+1:];OUT,ID,STYLE=A[:3];OPT=dict(x.split('=') for x in A[3:] if '=' in x);PHONE='phone' in A;TMP=OUT+'/tmp-'+ID;T0=time.time()
say=lambda *a:print('VESTE',ID,f'{time.time()-T0:.0f}s',*a,flush=True)
Z=np.load(TMP+'/stampe.npz');col=Z['col'].astype('f')/255;rough=Z['mr'][...,1].astype('f')/255;ao=Z['ao'].astype('f')/255;nor=Z['nor'].astype('f')/255;S=col.shape[0]
B=np.load(TMP+'/corpo.npz');P,N,UV=B['p'],B['n'],B['uv'];J=json.load(open(TMP+'/fucina.json'));T=np.arange(len(P)).reshape(-1,3)
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
r,g,b=col[...,0],col[...,1],col[...,2];hi=col.max(-1);lo=col.min(-1);sat=(hi-lo)/np.maximum(hi,1e-4)
# which texel is what
paint=(r>.12)&(b<r*.70)&(g>r*.55)&(g<r*1.02)&(r-b>.06);lamp=(hi>.66)&(sat<.18);red=(r>.24)&(g<r*.42)&(b<r*.46);amber=(r>.5)&(g<r*.62)&(g>r*.3)&(b<r*.25);glass=(rough<float(OPT.get('vetro','.40')))&~paint&~lamp&~red&(hi<.5)
KEY=OPT.get('chiave','giallo')
if KEY=='arancio':paint=(r>.10)&(b<r*.66)&(g>r*.18)&(g<r*.84)&(r-b>.05);red&=~paint&(g<r*.18)
if KEY=='blu':paint=(b>.09)&(r<b*.78)&(g<b*.95)&(b-r>.035)
glass&=~paint
def clean(T):
    # nothing of the body lives inside a tyre, has no area or lies twice in the same place
    c=P[T].mean(1);keep=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)>4e-10
    for x,rad,_,inner,outer in J['assi']:
        wide=float(OPT.get('gomma',0))*rad or max(outer-inner,rad*.55);o=outer-float(OPT.get('dentro','.0012'));pts=np.concatenate([P[T],c[:,None],P[T]*.6+c[:,None]*.4],1)
        keep&=~((np.hypot(pts[...,0]-x,pts[...,2]-rad)<rad*1.004)&(np.abs(pts[...,1])<o+.0004)&(np.abs(pts[...,1])>o-wide-.0022)&(np.hypot(pts[...,0]-x,pts[...,2]-rad)>rad*.45)).any(1)
    k=np.sort(np.unique(np.round(P*1e5).astype(np.int64),axis=0,return_inverse=True)[1].ravel()[T],1);_,first=np.unique(k,axis=0,return_index=True);once=np.zeros(len(T),bool);once[first]=True
    keep&=once&(k[:,0]!=k[:,1])&(k[:,1]!=k[:,2]);return T[keep]
n0=len(T);T=clean(T);say('pulite',n0-len(T),'facce');
w=[(1/3,1/3),(.6,.2),(.2,.6),(.2,.2),(.45,.45),(.1,.45),(.45,.1),(.8,.1),(.1,.8),(.1,.1)];pt=np.stack([UV[T[:,0]]*a+UV[T[:,1]]*c+UV[T[:,2]]*(1-a-c) for a,c in w],1)
ix=np.clip((pt[...,0]*S).astype(int),0,S-1);iy=np.clip((pt[...,1]*S).astype(int),0,S-1);frac=lambda m:m[iy,ix].mean(1)
C=P[T].mean(1);area=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)/2;x0,x1=P[:,0].min(),P[:,0].max();H=P[:,2].max();NF=N[T].mean(1)
kind=np.full(len(T),0);fp,fl,fr,fg=frac(paint),frac(lamp),frac(red),frac(glass)
kind[fp>.04]=1;kind[(fg>.45)&(fp<.35)&(C[:,2]>H*float(OPT.get('vetroz','.40')))]=2
kind[(fl>.12)&(C[:,0]>x0+(x1-x0)*.68)&(C[:,2]<H*.86)]=3;kind[(fr>.15)&(C[:,0]<x0+(x1-x0)*.30)]=4
# a window is one pane: the answer of the neighbours fills what the photograph left unsure
key=np.round(P*2e6).astype(np.int64);_,wv=np.unique(key,axis=0,return_inverse=True);wv=wv.ravel()[T];e=np.concatenate([wv[:,[0,1]],wv[:,[1,2]],wv[:,[2,0]]]);e.sort(1);ef=np.tile(np.arange(len(T)),3);code=e[:,0].astype(np.int64)*(wv.max()+1)+e[:,1];o=np.argsort(code,kind='stable');same=np.flatnonzero(code[o][1:]==code[o][:-1]);ea,eb=ef[o][same],ef[o][same+1]
fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-15);ok=(fn[ea]*fn[eb]).sum(1)>math.cos(math.radians(float(OPT.get('piega','14'))));free=(fp<.12)&(C[:,2]>H*float(OPT.get('vetroz','.40')));ok&=free[ea]&free[eb];ea,eb=ea[ok],eb[ok];pane=np.arange(len(T))
while True:
    q=np.minimum(pane[ea],pane[eb]);n2=pane.copy();np.minimum.at(n2,ea,q);np.minimum.at(n2,eb,q);n2=n2[n2]
    if (n2==pane).all():break
    pane=n2
tot=np.bincount(pane,area,len(T));gl_=np.bincount(pane,area*fg,len(T));big=(tot>H*H*float(OPT.get('lastra','.006')))&(gl_>tot*float(OPT.get('sicuro','.30')));kind[(kind<3)&free]=np.where(big[pane],2,np.where(fp>.04,1,0))[(kind<3)&free]
for i in np.flatnonzero(big)[np.argsort(-tot[big])][:9]:
    c=(C[pane==i]*area[pane==i][:,None]).sum(0)/tot[i];say('lastra',np.round(c,3),'area %.5f sicurezza %.2f'%(tot[i],gl_[i]/tot[i]))
if 'finestre' in OPT:
    # the windows named one by one: a lamp cover or a glossy stripe is not a window
    kind[kind==2]=np.where(fp>.04,1,0)[kind==2];cp=np.stack([np.bincount(pane,area*C[:,k],len(T)) for k in range(3)],1)/np.maximum(tot,1e-15)[:,None];can=np.flatnonzero(tot>1.2e-4);got=0
    for w_ in OPT['finestre'].split('/'):
        x,y,z=[float(v) for v in w_.split(':')]
        for sd in((1,) if y==0 else(1,-1)):
            d=np.linalg.norm(cp[can]-[x,sd*y,z],axis=1);i=can[d.argmin()]
            if d.min()<.012:kind[pane==i]=2;got+=1;twin=C[pane==i]
            elif sd<0:
                # the scan broke this side into crumbs: copy the outline of its twin
                m=twin*[1,-1,1];near=np.flatnonzero(free&(np.abs(C-[x,-y,z]).max(1)<.05)&(kind!=1));near=near[[np.min(((C[q]-m)**2).sum(1))<.0035**2 for q in near]];kind[near]=2;got+=1;say('finestra a specchio',len(near))
            else:say('FINESTRA NON TROVATA',x,y,z,d.min())
    say('finestre',got)
if 'ala' in OPT:
    # the wing is a part of its own: another one from the garage takes its place
    xm,z0,xk,k=[float(v) for v in OPT['ala'].split(',')];up=(C[:,0]<xm)&(C[:,2]>z0+np.maximum(0,C[:,0]-xk)*k);kind[up&(kind!=1)]=5;kind[up&(kind==1)]=6
if 'vetri' in OPT:
    hh,rr=hi[iy,ix].mean(1),rough[iy,ix].mean(1)
    for i in np.argsort(-tot)[:26]:
        m=pane==i;c=(C[m]*area[m][:,None]).sum(0)/tot[i];nn=(fn[m]*area[m][:,None]).sum(0)/tot[i];say('PANE',np.round(c,3),'n',np.round(nn,2),'area %.5f sic %.2f luce %.2f ruv %.2f'%(tot[i],gl_[i]/tot[i],hh[m].mean(),rr[m].mean()))
say('facce',dict(zip(('nero','vernice','vetro','fari','fanali'),[int((kind==k).sum()) for k in range(5)])))
for k,n in((3,'fari'),(4,'fanali')):
    m=kind==k
    if m.any():
        s=m&(C[:,1]>0);a=area[s];q=(C[s]*a[:,None]).sum(0)/max(a.sum(),1e-12);say(n,'centro x %.3f y %.3f z %.3f'%(q[0],q[2],abs(q[1])))
# the atlas: the paint edge is ironed first, a photograph leaves it frayed
def blur(m,r=2):
    k=np.exp(-np.arange(-r*2,r*2+1)**2/(2.*r*r));k/=k.sum();m=m.astype('f')
    for ax in(0,1):m=sum(np.roll(m,i-r*2,ax)*w_ for i,w_ in enumerate(k))
    return m
known=blur(~((col.max(-1)<.004)&(ao<.01)),1)
edge=np.clip((blur(paint,1.6 if False else 2)/np.maximum(known,.2)-.5)*2.6+.5,0,1)
med=np.median(lin(col[paint]).mean(-1));lum=lin(col).mean(-1)/med;keep=np.clip(lum/.62,0,1)**1.0;keep=np.where(lum>.62,1,keep);keep=np.where(paint,keep,np.maximum(keep,(edge>.5)*.9))
shade=np.clip((ao-.02)/.93,0,1);soft=.22+.78*shade**.85
out=np.empty_like(col);neutral=keep*soft;blk=float(OPT.get('nero','.62'));dark=lin(col)*soft[...,None]*blk
g_=dark.mean(-1,keepdims=True);dark=g_+(dark-g_)*float(OPT.get('tinta','.3'))
out[:]=dark*(1-edge[...,None])+neutral[...,None]*edge[...,None];glow=lamp|red|amber;out[glow]=lin(col)[glow];out=srgb(out)
flat=np.array([.5,.5,1.]);nz=nor[...,2:3];k=np.clip((nz-.62)/.2,0,1);nor=flat+(nor-flat)*k*float(OPT.get('rilievo','1'))
def image(a,name,size,quality):
    im=bpy.data.images.new(name,S,S,alpha=False);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.dstack([a,np.ones((S,S))]).astype('f').ravel())
    if size!=S:im.scale(size,size)
    s=bpy.context.scene.render.image_settings;f=TMP+'/'+name+'.webp';im.filepath_raw=f;im.file_format='WEBP';im.save(filepath=f,quality=quality);d=open(f,'rb').read();say(name,size,len(d)//1024,'KB');return d
size=int(OPT.get('pelle','1024' if PHONE else '2048'));tex=[image(out,'colore',size,86),image(nor,'rilievo',size//2 if PHONE else size,88)]
# parts -> glb
gl=dict(asset=dict(version='2.0',generator='SLOT08 forge63'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='CAR_GT',children=[],extras=dict(fleetRevision=63))],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[],images=[],textures=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],extensionsUsed=['EXT_texture_webp','KHR_materials_clearcoat']);blob=bytearray()
def view(d,target=None):
    while len(blob)%4:blob.append(0)
    v=dict(buffer=0,byteOffset=len(blob),byteLength=len(d));
    if target:v['target']=target
    blob.extend(d);gl['bufferViews'].append(v);return len(gl['bufferViews'])-1
def acc(a,ct,ty,target,mm=False):
    d=dict(bufferView=view(a.tobytes(),target),componentType=ct,count=len(a),type=ty)
    if mm:d.update(min=[float(v) for v in a.min(0)],max=[float(v) for v in a.max(0)])
    gl['accessors'].append(d);return len(gl['accessors'])-1
def material(name,color=(1,1,1),rough=.5,metal=0,skin=False,glow=False,coat=None,alpha=None,lit=None):
    m=dict(name=name,pbrMetallicRoughness=dict(baseColorFactor=[*color,1 if alpha is None else alpha],roughnessFactor=rough,metallicFactor=metal))
    if skin:m['pbrMetallicRoughness']['baseColorTexture']=dict(index=0);m['normalTexture']=dict(index=1)
    if glow:m['emissiveFactor']=[1,1,1];m['emissiveTexture']=dict(index=0)
    if lit:m['emissiveFactor']=list(lit)
    if coat:m['extensions']=dict(KHR_materials_clearcoat=dict(clearcoatFactor=coat[0],clearcoatRoughnessFactor=coat[1]))
    if alpha is not None:m['alphaMode']='BLEND'
    gl['materials'].append(m);return len(gl['materials'])-1
game=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
tri=0
def mesh(name,p,n,t,mat,uv=None):
    global tri
    p=np.round(game(p)*1e5)/1e5;n=np.round(game(n)*127)/127;t=t.astype('<u4');u_=np.unique(p,axis=0,return_inverse=True)[1].ravel()[t];t=t[(np.linalg.norm(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),axis=1)>2e-12)&(u_[:,0]!=u_[:,1])&(u_[:,1]!=u_[:,2])&(u_[:,0]!=u_[:,2])];tri+=len(t);at=dict(POSITION=acc(p.astype('<f4'),5126,'VEC3',34962,True),NORMAL=acc(n.astype('<f4'),5126,'VEC3',34962))
    if uv is not None:at['TEXCOORD_0']=acc((np.round(np.c_[uv[:,0],1-uv[:,1]]*16384)/16384).astype('<f4'),5126,'VEC2',34962)
    ind=acc(t.ravel().astype('<u2'),5123,'SCALAR',34963) if len(p)<65535 else acc(t.ravel(),5125,'SCALAR',34963)
    gl['meshes'].append(dict(name=name,primitives=[dict(attributes=at,indices=ind,material=mat)]));gl['nodes'].append(dict(name=name,mesh=len(gl['meshes'])-1));gl['nodes'][0]['children'].append(len(gl['nodes'])-1)
for i,d in enumerate(tex):gl['images'].append(dict(mimeType='image/webp',bufferView=view(d)));gl['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i))))
def weld(t):
    q=np.c_[np.round(P[t.ravel()]*1e6),np.round(N[t.ravel()]*300),np.round(UV[t.ravel()]*32768)].astype(np.int64);_,i,j=np.unique(q,axis=0,return_index=True,return_inverse=True);s=t.ravel()[i];return P[s],N[s],UV[s],j.reshape(-1,3)
def thin(p,n,uv,t,ratio,err):
    a,o=TMP+'/m.in',TMP+'/m.out';t=t.astype('<u4');open(a,'wb').write(struct.pack('<II',len(p),t.size)+p.astype('<f4').tobytes()+n.astype('<f4').tobytes()+uv.astype('<f4').tobytes()+t.tobytes())
    e=subprocess.run([os.environ.get('NODE','node'),os.path.dirname(os.path.abspath(__file__))+'/forge63.mjs',a,str(int(len(t)*ratio)),str(err),o,'uv'],capture_output=True,text=True);print(e.stdout.strip(),e.stderr[-300:],flush=True);d=open(o,'rb').read();m,q=struct.unpack('<II',d[:8]);f=np.frombuffer(d,'<f4',m*8,8);return f[:m*3].reshape(-1,3),f[m*3:m*6].reshape(-1,3),f[m*6:].reshape(-1,2),np.frombuffer(d,'<u4',q,8+m*32).reshape(-1,3)
SK=[('GT_shell63',material('MAT_shell63',rough=.52,skin=True)),('GT_body',material('MAT_lime_enamel',rough=.38,skin=True,coat=(.3,.4))),('GT_glazing',material('MAT_smoked_glass',(.012,.015,.018),.07,0,coat=(1,.03),alpha=.965)),('GT_headlight_lens',material('MAT_optical_lens',rough=.12,skin=True,glow=True)),('GT_tail_signature',material('MAT_tail_lens',rough=.16,skin=True,glow=True))]
SK+=[('GT_rear_wing',SK[0][1]),('GT_rear_wing_paint',SK[1][1])]
def polish(p,n,t,r=float(OPT.get('lucido','.015'))):
    # a pane bends slowly: its reflection follows the whole window, not each scanned ripple
    a,b,c=p[t[:,0]],p[t[:,1]],p[t[:,2]];q=(a+b+c)/3;f=np.cross(b-a,c-a);w=np.linalg.norm(f,axis=1);f=f/np.maximum(w,1e-15)[:,None];out=n.copy()
    for accept in(.25,.6):
        new=out.copy()
        for i in range(0,len(p),400):
            d=((p[i:i+400,None]-q[None])**2).sum(-1);k=np.exp(-d/(2*r*r))*w[None]*np.clip((out[i:i+400]@f.T-accept)/(1-accept),0,1);v=k@f;l=np.linalg.norm(v,axis=1);good=l>1e-12;new[i:i+400][good]=v[good]/l[good][:,None]
        out=new
    g=np.unique(np.round(p*1e5),axis=0,return_inverse=True)[1].ravel();m=np.zeros((g.max()+1,3));np.add.at(m,g,out);l=np.linalg.norm(m,axis=1,keepdims=True);m=(m/np.maximum(l,1e-9))[g];one=(m*out).sum(1)>.3;out[one]=m[one]
    return out
ratio=float(OPT.get('meno','.34' if PHONE else '1'))
for k,(name,m) in enumerate(SK):
    if not (kind==k).any():continue
    p,n,uv,t=weld(T[kind==k])
    if ratio<1:p,n,uv,t=thin(p,n,uv,t,ratio if k<2 else max(ratio,.6),.006)
    if k==2:n=polish(p,n,t)
    mesh(name,p,n,t,m,uv);say(name,len(t))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def ray():return BVHTree.FromPolygons([tuple(map(float,v)) for v in P],[tuple(map(int,f)) for f in T])
if 'spia' in OPT:
    bv=ray()
    for z in np.arange(.016,H,.0035):print('SPIA %.4f'%z,' '.join('%7.4f:%d'%((h[0].x,kind[h[2]]) if h[0] is not None else (9,9)) for y in(0,.015,.03,.045,.055,.065,.07) for h in[bv.ray_cast(Vector((-1,y,z)),Vector((1,0,0)),2.)]))
if 'spie' in OPT:
    # two upright red blades, one per flank of the tail
    y0,za,zb,h,lift=[float(v) for v in OPT['spie'].split(',')];bv=ray();zs=np.linspace(za,zb,21);parts=[]
    for sd in(-1,1):
        xs=[]
        for z in zs:
            hits=[bv.ray_cast(Vector((-1,sd*(y0+d),float(z))),Vector((1,0,0)),2.)[0] for d in(-h,0,h)];hits=[q.x for q in hits if q is not None];xs.append(min(hits) if hits else np.nan)
        xs=np.array(xs);bad=np.isnan(xs);xs[bad]=np.interp(zs[bad],zs[~bad],xs[~bad]);xs=np.array([np.median(xs[max(0,i-2):i+3]) for i in range(21)])-lift
        parts.append(wheels63.outward(*wheels63.loft([np.array([(x+.0022,sd*y0-h,z),(x+.0004,sd*y0-h,z),(x,sd*y0-h*.55,z),(x,sd*y0+h*.55,z),(x+.0004,sd*y0+h,z),(x+.0022,sd*y0+h,z)]) for x,z in zip(xs,zs)])))
    p,n,t=wheels63.smooth(*wheels63.join(parts),35);mesh('GT_tail_signature',p,n,t,material('MAT_tail_lens_blade',(.55,.012,.010),.18,0,lit=(1,.035,.02)));say('spie',len(t))
if 'coda' in OPT:
    # one red blade across the tail, laid on the real bodywork
    z0,ym,h,lift=[float(v) for v in OPT['coda'].split(',')];bv=ray();ys=np.linspace(-ym,ym,41);xs=[]
    for y in ys:
        hits=[bv.ray_cast(Vector((-1,float(y),z0+d)),Vector((1,0,0)),2.)[0] for d in(-h,0,h)];hits=[q.x for q in hits if q is not None];xs.append(min(hits) if hits else np.nan)
    xs=np.array(xs);bad=np.isnan(xs);xs[bad]=np.interp(ys[bad],ys[~bad],xs[~bad]);xs=np.array([np.median(xs[max(0,i-3):i+4]) for i in range(41)]);xs=np.minimum(xs,np.convolve(np.pad(xs,4,'edge'),np.ones(9)/9,'valid'))-lift
    rings=[np.array([(x+.0022,y,z0-h),(x+.0004,y,z0-h),(x,y,z0-h*.55),(x,y,z0+h*.55),(x+.0004,y,z0+h),(x+.0022,y,z0+h)]) for x,y in zip(xs,ys)];p,n,t=wheels63.smooth(*wheels63.outward(*wheels63.loft(rings)),35)
    mesh('GT_tail_signature',p,n,t,material('MAT_tail_lens_blade',(.55,.012,.010),.18,0,lit=(1,.035,.02)));say('lama di coda x %.4f'%xs[20],len(t))
RIM=dict(nero=((.018,.018,.020),.36,.75),bronzo=((.20,.095,.035),.33,.9),bianco=((.62,.62,.60),.42,.15),grafite=((.09,.095,.10),.32,.9),rame=((.30,.12,.055),.32,.95),argento=((.46,.47,.48),.28,.95))[OPT.get('cerchi','nero')]
W=dict(GT_tyre=material('MAT_vulcanized_rubber',(.016,.016,.017),.78),GT_wheel_spoke=material('MAT_forged_aluminium',*RIM),GT_alloy_nut=material('MAT_anthracite_nut',(.55,.40,.16) if STYLE in('lama','gt') else (.3,.3,.31),.3,1),GT_alloy_disc=material('MAT_rotor_steel',(.30,.30,.31),.34,.95),GT_brake_caliper=material('MAT_coral_marking',tuple(float(v) for v in OPT.get('pinza','.70,.42,.0').split(',')),.32,0,coat=(1,.06)))
acca={k:[[],[],[],0] for k in W}
for x,rad,_,inner,outer in J['assi']:
    width=float(OPT.get('gomma',0))*rad or max(outer-inner,rad*.55);outer=outer-float(OPT.get('dentro','.0012'))
    for name,(p,n,t) in wheels63.wheel(rad,width,STYLE,.5 if PHONE else 1.).items():
        for side in(1,-1):
            q,m=p.copy(),n.copy();u=t
            if side>0:q[:,1]+=outer
            else:q[:,1]=-q[:,1]-outer;m[:,1]*=-1;u=t[:,::-1]
            q+=np.array([x,0,rad]);a=acca[name];a[0].append(q);a[1].append(m);a[2].append(u+a[3]);a[3]+=len(q)
for name,(p,n,t,_) in acca.items():mesh(name,np.concatenate(p),np.concatenate(n),np.concatenate(t),W[name]);say(name,sum(map(len,t)))
while len(blob)%4:blob.append(0)
gl['buffers']=[dict(byteLength=len(blob))];js=json.dumps(gl,separators=(',',':')).encode();js+=b' '*(-len(js)%4);f=OUT+'/fleet-'+ID+('-m' if PHONE else '')+'.glb'
open(f,'wb').write(struct.pack('<III',0x46546c67,2,28+len(js)+len(blob))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(blob),0x4e4942)+bytes(blob));say('SCRITTA',os.path.basename(f),tri,'triangoli',os.path.getsize(f)//1024,'KB')
