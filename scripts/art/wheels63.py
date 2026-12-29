"""Wheels drawn, not guessed: tyre, rim, spokes, rotor and caliper from a few
numbers per car. Local frame: x forward, z up, y outwards; hub at the origin,
outer sidewall at y=0. Every function returns (positions, normals, triangles)."""
import numpy as np
from math import pi,cos,sin
STYLES={ # rim: rim radius / tyre radius. spokes: list of (count, twin gap at rim, twin gap at hub, width hub, width rim, phase)
 'lama':dict(rim=.755,n=5,gap=.23,gap0=.06,w0=.20,w1=.075,dish=.20,tread='street',nut=True),
 'fine':dict(rim=.765,n=10,gap=.10,gap0=.03,w0=.085,w1=.045,dish=.16,tread='street',nut=False),
 'gt':dict(rim=.755,n=7,gap=.17,gap0=.05,w0=.13,w1=.06,dish=.18,tread='slick',nut=True),
 'rally':dict(rim=.70,n=15,gap=0,gap0=0,w0=.075,w1=.055,dish=.10,tread='block',nut=False),
 'block':dict(rim=.625,n=6,gap=.20,gap0=.10,w0=.17,w1=.13,dish=.10,tread='mud',nut=False),
 'suv':dict(rim=.70,n=8,gap=.13,gap0=.05,w0=.12,w1=.07,dish=.12,tread='road',nut=False),
}
def smooth(P,T,deg=34):
    fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);L=np.linalg.norm(fn,axis=1);ok=L>1e-13;T,fn,L=T[ok],fn[ok],L[ok];u=fn/L[:,None]
    key=np.round(P*2e6).astype(np.int64);_,w=np.unique(key,axis=0,return_inverse=True);w=w.ravel();c=w[T].ravel();face=np.repeat(np.arange(len(T)),3);o=np.argsort(c,kind='stable');cs=c[o];fs=face[o];start=np.flatnonzero(np.r_[True,cs[1:]!=cs[:-1]]);end=np.r_[start[1:],len(cs)]
    N=np.zeros((len(c),3));lim=cos(deg*pi/180)
    for a,b in zip(start,end):
        f=fs[a:b];g=(u[f]@u[f].T)>lim;v=g@fn[f];N[o[a:b]]=v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-15)
    Q=np.c_[P[T].reshape(-1,3),N];_,i,j=np.unique(np.round(Q*[1e6]*1).astype(np.int64) if False else np.round(Q*np.array([1e6]*3+[200]*3)).astype(np.int64),axis=0,return_index=True,return_inverse=True)
    return Q[i,:3].astype('f'),Q[i,3:].astype('f'),j.reshape(-1,3).astype(np.uint32)
def lathe(profile,n,wobble=None):
    p=np.array(profile,float);a=np.arange(n)*2*pi/n;m=len(p);r=p[:,1][:,None]*np.ones(n);
    if wobble is not None:r=r+wobble(a,p)
    P=np.stack([r*np.cos(a),np.repeat(p[:,0][:,None],n,1),r*np.sin(a)],-1).reshape(-1,3);T=[]
    for i in range(m-1):
        for j in range(n):
            k=(j+1)%n;A,B,C,D=i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j;T+=[(A,B,C),(A,C,D)]
    return P,np.array(T)
def loft(rings):
    m=len(rings[0]);P=np.concatenate(rings);T=[]
    for i in range(len(rings)-1):
        for j in range(m):
            k=(j+1)%m;A,B,C,D=i*m+j,i*m+k,(i+1)*m+k,(i+1)*m+j;T+=[(A,B,C),(A,C,D)]
    for base,flip in((0,1),((len(rings)-1)*m,0)):
        for j in range(1,m-1):T.append((base,base+j+1,base+j) if flip else (base,base+j,base+j+1))
    return P,np.array(T)
def join(parts):
    P=[];T=[];n=0
    for p,t in parts:P.append(p);T.append(t+n);n+=len(p)
    return np.concatenate(P),np.concatenate(T)
def outward(P,T,centre=None):
    """Closed little solids: every face looks away from the solid's own middle."""
    c=P.mean(0) if centre is None else centre;f=P[T].mean(1)-c;n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    return P,(T if (f*n).sum()>0 else T[:,::-1])
def wheel(R,W,style,detail=1.):
    s=STYLES[style];rr=R*s['rim'];n=int(round((72 if detail>=1 else 40)));out={}
    # tyre: bulged sidewall, rounded shoulder, flat tread with grooves
    b=.045*R;side=[(-.055*R,rr*.985),(-.02*R,rr*1.005),(b*.35,rr+(R-rr)*.18),(b*.75,rr+(R-rr)*.42),(b*.55,rr+(R-rr)*.68),(-.02*R,R*.968),(-.085*R,R*.993),(-.16*R,R)]
    street=s['tread'] in('street','road','slick');grooves=[] if s['tread']=='slick' or detail<1 else [.36,.64] if s['tread']=='street' else [.3,.5,.7] if s['tread']=='road' else []
    tread=[];w0,w1=.16*R,W-.16*R
    for g in grooves:
        y=w0+(w1-w0)*g;h=.028*R;tread+=[(-(y-h),R),(-(y-h*.8),R*.972),(-(y+h*.8),R*.972),(-(y+h),R)]
    back=[(-W-y,r) for y,r in side[::-1]]
    prof=side+tread+back
    if street:P,T=lathe(prof,n)
    else:
        knobs=22 if s['tread']=='mud' else 34;n=knobs*4 if detail>=1 else knobs*2;mid=[(-(w0+(w1-w0)*q),R) for q in(.02,.25,.27,.5,.52,.75,.77,.98)] if detail>=1 else [(-(w0+(w1-w0)*q),R) for q in(.02,.5,.98)]
        prof=side+mid+back;deep=.075 if s['tread']=='mud' else .04
        def wob(a,p):
            j=np.arange(len(a));q=np.zeros((len(p),len(a)))
            for i,(y,r) in enumerate(p):
                if r>R*.96:
                    row=int((-y)/W*4);step=4 if detail>=1 else 2;q[i]=np.where((j+(row%2)*step//2)%step<step//2,0,-R*deep)*(1 if r>R*.99 else .6)
            return q
        P,T=lathe(prof,n,wob)
    f=P[T].mean(1);nn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);d=np.c_[f[:,0],np.zeros(len(f)),f[:,2]]
    if (d*nn).sum()<0:T=T[:,::-1]
    out['GT_tyre']=smooth(P,T,40)
    # rim: lip, step, barrel (seen from outside, through the spokes)
    lip=[(-.052*R,rr*.995),(-.03*R,rr*.985),(-.03*R,rr*.955),(-.075*R,rr*.935),(-.10*R,rr*.905),(-W*.92,rr*.88)]
    P,T=lathe(lip,n if street else (72 if detail>=1 else 40));nn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);f=P[T].mean(1);bar=f[:,1]<-.12*R
    if ((np.c_[f[:,0],0*f[:,1],f[:,2]]*nn)[bar]).sum()>0:T=T[:,::-1]
    parts=[(P,T)]
    # spokes: hexagonal section, arched from a sunk hub to the lip
    y1=-.055*R;y0=-s['dish']*R;N=s['n'];hub=.17*R;steps=6 if detail>=1 else 4
    legs=(-1,1) if s['gap'] else (0,)
    for i in range(N):
        a=2*pi*i/N+pi/2
        for leg in legs:
            rings=[]
            for k in range(steps+1):
                t=k/steps;rad=hub*.72+(rr*.93-hub*.72)*t;ang=a+leg*(s['gap0']+(s['gap']-s['gap0'])*t**1.3)*.5*(1+.0*t);w=R*(s['w0']+(s['w1']-s['w0'])*t**.7)*(.5 if s['gap'] else .5);y=y0+(y1-y0)*(t**1.6);h=R*(.105-.045*t)
                c=np.array([cos(ang)*rad,0,sin(ang)*rad]);tan=np.array([-sin(ang),0,cos(ang)]);up=np.array([0,1,0.])
                rings.append(np.array([c+tan*w*u+up*(y+v) for u,v in((.62,0),(-.62,0),(-1,-h*.32),(-.8,-h),(.8,-h),(1,-h*.32))]))
            parts.append(outward(*loft(rings)))
    P,T=lathe([(y0+.018*R,1e-6),(y0+.018*R,hub*.55),(y0+.004*R,hub*.62),(y0+.004*R,hub*.98),(y0-.02*R,hub*1.06),(y0-.13*R,hub*1.06)],30 if detail>=1 else 16);parts.append(outward(P,T,np.array([0,-W,0.])))
    out['GT_wheel_spoke']=smooth(*join(parts),30)
    nuts=[]
    if s['nut']:P,T=lathe([(y0+.055*R,1e-6),(y0+.055*R,hub*.30),(y0+.045*R,hub*.36),(y0+.0*R,hub*.36)],6);nuts.append(outward(P,T,np.array([0,-W,0.])))
    else:
        for i in range(5):
            a=2*pi*i/5;P,T=lathe([(y0+.022*R,1e-6),(y0+.022*R,hub*.085),(y0-.01*R,hub*.10)],6);nuts.append(outward(P+np.array([cos(a),0,sin(a)])*hub*.8,T,np.array([cos(a)*hub*.8,-W,sin(a)*hub*.8])))
    out['GT_alloy_nut']=smooth(*join(nuts),25)
    # rotor and a caliper that stays still while the wheel turns
    q=rr*.80;yd=-.36*R;P,T=lathe([(yd,q*.42),(yd,q),(yd-.03*R,q),(yd-.03*R,q*.42)],48 if detail>=1 else 28);nn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);face=abs(P[T].mean(1)[:,1]-yd)<1e-6
    if nn[face][:,1].sum()<0:T=T[:,::-1]
    disc=[(P,T)];P,T=lathe([(yd+.035*R,1e-6),(yd+.035*R,q*.40),(yd-.01*R,q*.45)],24);disc.append(outward(P,T,np.array([0,-W,0.])));out['GT_alloy_disc']=smooth(*join(disc),30)
    rings=[]
    for k in range(9 if detail>=1 else 6):
        t=k/(8 if detail>=1 else 5);a=pi-.52+1.04*t;e=1-.16*abs(2*t-1)**3;c=np.array([cos(a),0,sin(a)])
        rings.append(np.array([c*(q*(.80+.22*u*e))+np.array([0,yd+.075*R*v*e,0]) for u,v in((-.95,.75),(-.7,1),(.8,1),(1.05,.7),(1.05,-.7),(.8,-1),(-.95,-1))]))
    out['GT_brake_caliper']=smooth(*outward(*loft(rings)),35)
    return out
