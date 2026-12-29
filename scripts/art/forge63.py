"""One reconstructed car (half a million triangles, one skin) -> one car of the game.
blender -b -t 6 --factory-startup -P scripts/art/forge63.py -- in.glb out_dir id length [key=r,g,b] [flip]
Writes fleet-<id>.glb (named parts, no pictures) and <id>-{colour,relief}.png.
The light body keeps the shape; colour, relief and the shadow of every gap are
baked from the heavy one. Paint is stored neutral, so the garage can recolour it.
"""
import bpy,sys,os,math,subprocess,struct,json,time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
T0=time.time();A=sys.argv[sys.argv.index('--')+1:];SRC,OUT,ID,LEN=A[0],A[1],A[2],float(A[3])
OPT=dict(x.split('=') for x in A[4:] if '=' in x);SIZE=int(OPT.get('size','2048'));BODY=int(OPT.get('body','46000'));
HERE=os.path.dirname(os.path.abspath(__file__));TMP=os.path.join(OUT,'tmp-'+ID);os.makedirs(TMP,exist_ok=True)
say=lambda *a:print('FORGIA',ID,f'{time.time()-T0:.0f}s',*a,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=SRC)
o=[x for x in bpy.data.objects if x.type=='MESH'][0];me=o.data;me.calc_loop_triangles();n=len(me.vertices);nt=len(me.loop_triangles)
co=np.empty(n*3,'f');me.vertices.foreach_get('co',co);W=np.array(o.matrix_world);co=(co.reshape(-1,3)@W[:3,:3].T+W[:3,3]).astype('f')
T=np.empty(nt*3,'i');me.loop_triangles.foreach_get('vertices',T);T=T.reshape(-1,3);L=np.empty(nt*3,'i');me.loop_triangles.foreach_get('loops',L)
uv=np.empty(len(me.loops)*2,'f');me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)[L].reshape(-1,3,2)
def pixels(im):
    a=np.empty(im.size[0]*im.size[1]*4,'f');im.pixels.foreach_get(a);return a.reshape(im.size[1],im.size[0],4)
IM={k:next(i for i in bpy.data.images if k in i.name) for k in('diffuse','roughness','normal')}
DIF,MR=pixels(IM['diffuse']),pixels(IM['roughness'])
def look(img,q):
    h,w=img.shape[:2];return img[np.clip((q[...,1]%1*h).astype(int),0,h-1),np.clip((q[...,0]%1*w).astype(int),0,w-1),:3]
fc=look(DIF,uv.mean(1));lum=fc.max(1);sat=(fc.max(1)-fc.min(1))/np.maximum(fc.max(1),1e-4)
# length runs along y; the white lamps are at the nose
lo,hi=co.min(0),co.max(0);mid=(lo+hi)/2;co-=np.array([mid[0],mid[1],lo[2]],'f');cen=co[T].mean(1);half=(hi-lo)/2
area=np.linalg.norm(np.cross(co[T[:,1]]-co[T[:,0]],co[T[:,2]]-co[T[:,0]]),axis=1)/2
white=(lum>.8)&(sat<.16)&(abs(cen[:,1])>half[1]*.72);red=(fc[:,0]>.35)&(fc[:,1]<fc[:,0]*.32)&(fc[:,2]<fc[:,0]*.4)&(abs(cen[:,1])>half[1]*.6)
s=float((area*white*np.sign(cen[:,1])).sum()/(area[white].sum()+1e-9)-(area*red*np.sign(cen[:,1])).sum()/(area[red].sum()+1e-9));nose=1 if s>0 else -1
if 'nose' in OPT:nose=int(OPT['nose'])
say('muso',nose,'indizio',round(s,2),'misure',np.round(hi-lo,3))
# game axes in Blender: x forward, y left/right, z up
co=np.stack([co[:,1]*nose,-co[:,0]*nose,co[:,2]],1).astype('f');k=LEN/float(co[:,0].max()-co[:,0].min());co*=k
key=np.round(co*2e6/LEN*.3).astype(np.int64);_,first,w=np.unique(key,axis=0,return_index=True,return_inverse=True);w=w.ravel();P=co[first];t=w[T]
good=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])
lab=np.arange(len(P))
while True:
    m=np.minimum.reduce([lab[t[:,0]],lab[t[:,1]],lab[t[:,2]]]);q=lab.copy()
    for j in range(3):np.minimum.at(q,t[:,j],m)
    q=q[q]
    if (q==lab).all():break
    lab=q
isl=lab[t[:,0]];C=P[t].mean(1)
# wheels: four contact patches, then the circle that best explains the tread
floor=P[:,2].min();axles=[]
for front in(1,0):
    side=[]
    for y in(-1,1):
        near=(P[:,2]<floor+.0022)&((P[:,0]>0)==bool(front))&(P[:,1]*y>.02);x0=float(np.median(P[near,0])) if near.any() else (.09 if front else -.09)
        pts=P[(P[:,1]*y>.02)&(abs(P[:,0]-x0)<.05)&(P[:,2]<.09)];best=(0,0,0)
        for x in np.arange(x0-.006,x0+.0061,.001):
            for r in np.arange(.020,.048,.0004):
                d=np.hypot(pts[:,0]-x,pts[:,2]-floor-r);c=int((abs(d-r)<.0006).sum())/r
                if c>best[0]:best=(c,x,r)
        side.append(best)
    axles.append((float(np.mean([q[1] for q in side])),float(np.mean([q[2] for q in side])),side))
shift=.0025-(axles[0][0]+axles[1][0])/2;P[:,0]+=shift;C[:,0]+=shift;axles=[(x+shift,r,q) for x,r,q in axles];say('assi',[(round(a[0],4),round(a[1],4)) for a in axles])
wheel=np.zeros(nt,bool);parts=[]
for a,(x,r,side) in enumerate(axles):
    d=np.hypot(C[:,0]-x,C[:,2]-floor-r);near=d<r*1.03;found=None
    for y in(-1,1):
        for i in np.unique(isl[near&(C[:,1]*y>.02)]):
            f=isl==i
            if f.sum()<4000:continue
            b=P[t[f]].reshape(-1,3);e=b.max(0)-b.min(0)
            if abs(e[0]-2*r)<r*.18 and abs(e[2]-2*r)<r*.18 and e[1]<r*1.4:found=(y,f,b[:,1].min(),b[:,1].max())
    if found:y,f,y0,y1=found;inner,outer=(y0,y1) if y>0 else (-y1,-y0)
    else:
        y=1;band=near&(C[:,1]>.02)&(abs(d-r)<r*.05);v=C[band,1];inner,outer=float(np.percentile(v,3)),float(np.percentile(v,99.5));inner=max(inner,outer-r*1.1)
        f=(d<r*1.008)&(C[:,1]>inner-.0008)&(C[:,1]<outer+.004)
    # everything that belonged to the four wheels leaves the body
    wheel|=(d<r*1.012)&(abs(C[:,1])>inner-.0012)&(abs(C[:,1])<outer+.004)
    if found:
        wheel|=f
    parts.append((x,r,y,f&good,inner,outer));say('asse',a,'separata' if found else 'tagliata',int(f.sum()),'larghezza',round(outer-inner,4))
def heavy(name,face):
    m=bpy.data.meshes.new(name);idx=t[face];used,inv=np.unique(idx,return_inverse=True);inv=inv.reshape(-1,3)
    m.vertices.add(len(used));m.vertices.foreach_set('co',P[used].ravel());m.loops.add(len(inv)*3);m.loops.foreach_set('vertex_index',inv.ravel().astype('i'));m.polygons.add(len(inv));m.polygons.foreach_set('loop_start',np.arange(0,len(inv)*3,3,dtype='i'))
    m.uv_layers.new(name='UV').data.foreach_set('uv',uv[face].reshape(-1,2).ravel());m.polygons.foreach_set('use_smooth',np.ones(len(inv),bool));m.update();m.validate();h=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(h);return h,used,inv
def light(name,face,count,err):
    idx=t[face];used,inv=np.unique(idx,return_inverse=True);inv=inv.reshape(-1,3);p=P[used];fn=np.cross(p[inv[:,1]]-p[inv[:,0]],p[inv[:,2]]-p[inv[:,0]]);N=np.zeros_like(p)
    for j in range(3):np.add.at(N,inv[:,j],fn)
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12);a,b=TMP+'/'+name+'.in',TMP+'/'+name+'.out'
    with open(a,'wb') as h:h.write(struct.pack('<II',len(p),inv.size)+p.astype('<f4').tobytes()+N.astype('<f4').tobytes()+inv.astype('<u4').tobytes())
    print(subprocess.run([os.environ.get('NODE','node'),HERE+'/forge63.mjs',a,str(count),str(err),b],capture_output=True,text=True).stdout.strip(),flush=True)
    d=open(b,'rb').read();nv,ni=struct.unpack('<II',d[:8]);q=np.frombuffer(d,'<f4',nv*3,8).reshape(-1,3);J=np.frombuffer(d,'<u4',ni,8+nv*24).reshape(-1,3);return q.copy(),J.copy()
def visible(q,J,wheels=False):
    """Faces nobody can ever see leave: linings, doubled walls, the floor of the cabin."""
    bv=BVHTree.FromPolygons([tuple(v) for v in q],[tuple(int(i) for i in f) for f in J]);c=q[J].mean(1);nn=np.cross(q[J[:,1]]-q[J[:,0]],q[J[:,2]]-q[J[:,0]]);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
    g=(1+5**.5)/2;dirs=[Vector((math.cos(2*math.pi*i/g)*math.sqrt(1-z*z),math.sin(2*math.pi*i/g)*math.sqrt(1-z*z),z)) for i in range(64) for z in [1-(2*i+1)/64]];D=np.array(dirs);keep=np.zeros(len(J),bool)
    for i in range(len(J)):
        cs=D@nn[i]
        for j in np.argsort(-cs):
            if cs[j]<.08:break
            if bv.ray_cast(Vector(c[i]+nn[i]*2e-5),dirs[j],1.)[0] is None:keep[i]=True;break
    return J[keep]
def low(name,q,J):
    used,inv=np.unique(J,return_inverse=True);inv=inv.reshape(-1,3);m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,v)) for v in q[used]],[],inv.tolist());m.validate();ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob)
    m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));m.set_sharp_from_angle(angle=math.radians(38));return ob
bpy.data.objects.remove(o)
HB,_,_=heavy('alta',good&~wheel);q,J=light('corpo',good&~wheel,BODY*1.35,.012);J=visible(q,J);LB=low('corpo',q,J);say('corpo visibile',len(J))
pairs=[(HB,LB)]
# one skin; the wheels are drawn by wheels63.py from the measured axles
for ob in bpy.data.objects:ob.select_set(False)
for _,l in pairs:l.select_set(True);l.data.uv_layers.new(name='UV')
bpy.context.view_layer.objects.active=LB;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0012,area_weight=.2,scale_to_bounds=False);bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
from bpy_extras import mesh_utils
def share(l,k):
    """Skin goes where the eye goes: much on the flanks, little under the floor and behind the rims."""
    m=l.data;uvs=m.uv_layers['UV'];q=np.empty(len(m.loops)*2,'f');uvs.data.foreach_get('uv',q);q=q.reshape(-1,2);pn=np.empty(len(m.polygons)*3,'f');m.polygons.foreach_get('normal',pn);pn=pn.reshape(-1,3);pa=np.empty(len(m.polygons),'f');m.polygons.foreach_get('area',pa)
    ls=np.empty(len(m.polygons),'i');m.polygons.foreach_get('loop_start',ls)
    for isl_ in mesh_utils.mesh_linked_uv_islands(m):
        i=np.array(isl_);w=pa[i]+1e-12;nn=(pn[i]*w[:,None]).sum(0)/w.sum();f=k(nn);j=(ls[i][:,None]+np.arange(3)).ravel();q[j]*=f
    uvs.data.foreach_set('uv',q.ravel())
share(LB,lambda v:.32 if v[2]<-.55 else 1.)
for _,l in pairs:l.select_set(True)
bpy.context.view_layer.objects.active=LB
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0009,rotate=True,shape_method='CONVEX');bpy.ops.object.mode_set(mode='OBJECT');say('pelle distesa')
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.world=bpy.data.worlds.new('w');sc.render.bake.margin=6;sc.render.bake.use_selected_to_active=True;sc.render.bake.cage_extrusion=.0016;sc.render.bake.max_ray_distance=.0042
M=bpy.data.materials.new('alta');M.use_nodes=True;nd,ln=M.node_tree.nodes,M.node_tree.links;nd.clear();outn=nd.new('ShaderNodeOutputMaterial');em=nd.new('ShaderNodeEmission');bs=nd.new('ShaderNodeBsdfDiffuse');tx=nd.new('ShaderNodeTexImage');nx=nd.new('ShaderNodeTexImage');nx.image=IM['normal'];nm=nd.new('ShaderNodeNormalMap')
ln.new(nx.outputs[0],nm.inputs['Color']);ln.new(nm.outputs[0],bs.inputs['Normal']);ln.new(tx.outputs[0],em.inputs[0])
B=bpy.data.materials.new('bassa');B.use_nodes=True;slot=B.node_tree.nodes.new('ShaderNodeTexImage');B.node_tree.nodes.active=slot
for h,l in pairs:h.data.materials.clear();h.data.materials.append(M);l.data.materials.clear();l.data.materials.append(B)
def bake(name,kind,src,samples,noncolor):
    im=bpy.data.images.new(name,SIZE,SIZE,alpha=False,float_buffer=False);im.colorspace_settings.name='Non-Color' if noncolor else 'sRGB';slot.image=im
    if src:tx.image=src;ln.new(em.outputs[0],outn.inputs[0])
    else:ln.new(bs.outputs[0],outn.inputs[0])
    sc.cycles.samples=samples
    for i,(h,l) in enumerate(pairs):
        for ob in bpy.data.objects:ob.select_set(False);ob.hide_render=ob not in(h,l)
        h.select_set(True);l.select_set(True);bpy.context.view_layer.objects.active=l
        if kind=='AO':l.hide_render=True;l.hide_render=False
        bpy.ops.object.bake(type=kind,use_clear=i==0,normal_space='TANGENT')
    say('stampa',name);return pixels(im)
col=bake('colore','EMIT',IM['diffuse'],1,False);mr=bake('finitura','EMIT',IM['roughness'],1,True);nor=bake('rilievo','NORMAL',None,1,True);ao=bake('ombre','AO',None,int(OPT.get('ao','40')),True)[...,0]
np.savez_compressed(TMP+'/stampe.npz',col=(col[...,:3]*255).astype('u1'),mr=(mr[...,:3]*255).astype('u1'),nor=(nor[...,:3]*255).astype('u1'),ao=(ao*255).astype('u1'))
m=LB.data;q=np.empty(len(m.vertices)*3,'f');m.vertices.foreach_get('co',q);lv=np.empty(len(m.loops),'i');m.loops.foreach_get('vertex_index',lv);cn=np.empty(len(m.loops)*3,'f');m.corner_normals.foreach_get('vector',cn);qu=np.empty(len(m.loops)*2,'f');m.uv_layers['UV'].data.foreach_get('uv',qu)
np.savez(TMP+'/corpo.npz',p=q.reshape(-1,3)[lv],n=cn.reshape(-1,3),uv=qu.reshape(-1,2));json.dump({'assi':[[float(v) for v in (p[0],p[1],p[2],p[4],p[5])] for p in parts],'floor':float(floor)},open(TMP+'/fucina.json','w'));say('FATTA')
