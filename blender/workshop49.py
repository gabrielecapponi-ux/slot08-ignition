"""Original SLOT08 replacement parts: 60 exterior designs + 186 hardware levels.

Run with Blender --background --factory-startup --threads 4 --python this.py.
Metres, +X forward, +Z up. No downloaded meshes, textures, or add-ons.
The GLB is reimported below; every level has distinct geometry, not just paint.
"""
import bpy, bmesh, math, gzip, hashlib, json
from pathlib import Path
from mathutils import Vector, Matrix

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(__import__('os').environ.get('SLOT_WORKSHOP_OUT',str(ROOT/'assets/workshop49')));OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
TAU=math.tau

def material(name,color,metal=0,rough=.4,coat=0,emission=0):
    rgb=[int(color[i:i+2],16)/255 for i in (0,2,4)]
    rgb=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*rgb,1)
    p=m.node_tree.nodes['Principled BSDF']
    for k,v in [('Base Color',(*rgb,1)),('Metallic',metal),('Roughness',rough),('Coat Weight',coat),('Coat Roughness',.15)]:p.inputs[k].default_value=v
    if emission:p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emission
    return m

M={
 'ivory49':material('W49 ceramic insulation','d6d4bd',0,.68),
 'carbon':material('W40 satin carbon composite','292e32',.10,.34,.45),
 'alloy':material('W40 machined aluminium','a8b4bc',.91,.26),
 'dark':material('W40 graphite anodised','28313a',.72,.34),
 'gold':material('W40 forged champagne alloy','b79a5b',.86,.28),
 'copper':material('W40 copper windings','bb743d',.87,.30),
 'rubber':material('Graphite tyre compound40','242526',.02,.73),
 'caliper':material('W40 vermilion caliper','b14727',.28,.30),
 'pcb':material('W40 glass fibre circuit','236353',.08,.48),
 'glass':material('W40 optical lens','cfdfde',.12,.13,.95,.18),
 'amber':material('W40 amber optical lens','dca342',.08,.16,.9,.20),
 'titanium':material('W40 heat treated titanium','75829c',.85,.30),
}

class Mesh:
    def __init__(self):self.v=[];self.f=[];self.m=[];self.s=[]
    def face(self,ids,mat,smooth=False):self.f.append(tuple(ids));self.m.append(mat);self.s.append(smooth)
    def prism(self,lo,hi,mat):
        n=len(lo);b=len(self.v);self.v+=list(lo)+list(hi)
        self.face([b+i for i in reversed(range(n))],mat);self.face([b+n+i for i in range(n)],mat)
        for i in range(n):j=(i+1)%n;self.face((b+i,b+j,b+n+j,b+n+i),mat)
    def box(self,p,size,mat,bevel=0,rotation=0):
        x,y,z=p;a,b,c=[q/2 for q in size]
        # Octagonal machining corners give highlights without a modifier/draw call.
        e=min(bevel,a*.45,b*.45)
        ring=[(-a+e,-b),(a-e,-b),(a,-b+e),(a,b-e),(a-e,b),(-a+e,b),(-a,b-e),(-a,-b+e)] if e else [(-a,-b),(a,-b),(a,b),(-a,b)]
        def q(u,v,w):return (x+u*math.cos(rotation)-v*math.sin(rotation),y+u*math.sin(rotation)+v*math.cos(rotation),z+w)
        self.prism([q(u,v,-c) for u,v in ring],[q(u,v,c) for u,v in ring],mat)
    def lathe(self,p,profile,mat,axis='Z',n=16):
        base=len(self.v);x,y,z=p
        for d,r in profile:
            for j in range(n):
                a=j*TAU/n;u=r*math.cos(a);v=r*math.sin(a)
                self.v.append((x+d,y+u,z+v) if axis=='X' else (x+u,y+d,z-v) if axis=='Y' else (x+u,y+v,z+d))
        for k in range(len(profile)-1):
            for j in range(n):i=base+k*n+j;q=base+k*n+(j+1)%n;self.face((i,q,q+n,i+n),mat,n>8)
    def cylinder(self,p,r,length,mat,axis='Z',n=16):
        self.lathe(p,[(-length/2,0),(-length/2,r),(length/2,r),(length/2,0)],mat,axis,n)
    def tube(self,a,b,r,mat,n=10,inner=.68):
        a,b=Vector(a),Vector(b);d=b-a;axis=d.normalized();u=axis.cross(Vector((0,0,1)))
        if u.length<.01:u=axis.cross(Vector((0,1,0)))
        u.normalize();v=axis.cross(u);start=len(self.v)
        for p,rr in [(a,r),(b,r),(b,r*inner),(a,r*inner)]:
            for j in range(n):q=p+rr*(u*math.cos(j*TAU/n)+v*math.sin(j*TAU/n));self.v.append(tuple(q))
        for k in range(4):
            for j in range(n):self.face((start+k*n+j,start+k*n+(j+1)%n,start+((k+1)%4)*n+(j+1)%n,start+((k+1)%4)*n+j),mat,k in (0,2))
    def bolt(self,p,r=.0013,axis='Z'):self.cylinder(p,r,.0012,'alloy',axis,6)
    def transform(self,matrix,start=0):
        for i in range(start,len(self.v)):self.v[i]=tuple(matrix@Vector(self.v[i]))
    def finish(self,parent,name=None):
        mesh=bpy.data.meshes.new(name or parent.name+' geometry');mesh.from_pydata(self.v,[],self.f);mesh.update()
        materials=list(dict.fromkeys(self.m))
        for mat in materials:mesh.materials.append(M[mat])
        for poly,mat,smooth in zip(mesh.polygons,self.m,self.s):poly.material_index=materials.index(mat);poly.use_smooth=smooth
        bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-8);bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-9);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.update()
        obj=bpy.data.objects.new(name or parent.name+' surfaces',mesh);bpy.context.collection.objects.link(obj);obj.parent=parent
        return obj

def root(name):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o)
    o['workshop40']=True;o['workshopRevision']=49;return o

def foil(m,x,z,span,chord,sweep=0,camber=.003):
    section=[(-.5,-.0015),(-.38,.0019),(-.05,camber),(.35,.0008),(.5,-.001),(.20,-.002)]
    # Each wing includes a cambered airfoil, not a rectangular plank.
    m.prism([(x+u*chord-sweep,-span/2,z+v) for u,v in section],[(x+u*chord+sweep,span/2,z+v) for u,v in section],'carbon')

def wing(k):
    r=root('PART_wing_'+str(k));m=Mesh()
    height=[0,.098,.106,.114,.120,.134,.083,.124,.116,.137,.118][k]
    span=[0,.159,.178,.184,.188,.205,.157,.194,.218,.221,.199][k]
    if k==6:
        m.prism([(-.153,-.078,.072),(-.13,-.078,.070),(-.119,-.078,.075),(-.146,-.078,.090)], [(-.153,.078,.072),(-.13,.078,.070),(-.119,.078,.075),(-.146,.078,.090)],'carbon')
    else:
        for s in (-1,1):
            y=s*(.046 if k<5 else .056)
            path=[(-.123,y,.068),(-.128,y,height)]
            if k==7:path=[(-.104,y,.071),(-.108,y,height+.014),(-.145,y,height+.009),(-.145,y,height)]
            for a,b in zip(path,path[1:]):m.tube(a,b,.0024,'dark',6)
            m.box((-.123,y,.071),(.024,.014,.003),'alloy',.002)
            for x in (-.130,-.116):m.bolt((x,y,.073))
        for t in range(3 if k==9 else 2 if k==4 else 1):
            if k==10:
                for s in (-1,1):
                    start=len(m.v);foil(m,-.139,height,.103,.044,.014*s)
                    for j in range(start,len(m.v)):x,y,z=m.v[j];m.v[j]=(x,y+s*.049,z+.035*abs(y))
            elif k==2:
                # Swept touring profile and rounded outer shoulders.
                foil(m,-.140,height,span,.030,.013,.004)
            elif k==3:
                # GT3 centre swan section: two down-swept outer elements.
                foil(m,-.139,height,.080,.048)
                for s in (-1,1):
                    start=len(m.v);foil(m,-.145,height-.007,.058,.043,.005*s)
                    for j in range(start,len(m.v)):x,y,z=m.v[j];m.v[j]=(x,y+s*.067,z)
            else:foil(m,-.142,height+t*.013,span,.030 if k==8 else .039+k*.0015)
        for s in (-1,1):
            y=s*(span/2+.001)
            outline=[(-.170,y,height-.004),(-.118,y,height-.004),(-.126,y,height+.010),(-.161,y,height+.014)] if k==2 else [(-.175,y,height-.016),(-.117,y,height-.016),(-.113,y,height+.024),(-.160,y,height+.030)] if k==3 else [(-.171,y,height-.009),(-.120,y,height-.009),(-.118,y,height+.014),(-.155,y,height+.020)]
            m.prism(outline,[(x,y+s*.002,z) for x,y,z in outline],'dark' if k<4 else 'alloy')
        if k==8:m.box((-.098,0,.098),(.082,.002,.048),'carbon',.001)
        if k==5:
            for s in (-1,1):m.tube((-.101,s*.053,.074),(-.153,s*.055,height),.0014,'alloy',6)
    m.finish(r);return r

def wheel(k):
    r=root('PART_wheels_'+str(k));m=Mesh();width=.013 if k<10 else .015
    # Rounded shoulders, inner barrel, brake disc and open spoke spaces.
    m.lathe((0,0,0),[(-width,.022),(-width,.028),(-width+.002,.0315),(-width+.004,.033), (width-.004,.033),(width-.002,.032),(width,.028),(width,.022)],'rubber','Y',48)
    alloy='gold' if k in (2,5,9) else 'dark' if k in (4,7,10) else 'alloy'
    m.lathe((0,0,0),[(-width,.020),(-width,.022),(width,.023),(width+.001,.0215),(width-.003,.020),(-width,.020)],alloy,'Y',40)
    m.lathe((0,0,0),[(.003,.005),(.003,.018),(.004,.018),(.004,.005),(.003,.005)],'alloy','Y',24)
    for j in range(12):
        a=j*TAU/12;m.cylinder((.015*math.cos(a),.0042,.015*math.sin(a)),.00075,.0005,'dark','Y',6)
    m.tube((0,width,.020),(0,width+.004,.018),.00065,'dark',6)
    count=[0,6,7,12,9,10,12,6,5,14,7][k]
    outer=width+.0006
    for j in range(count):
        angle=j*TAU/count;twist=.29 if k==6 else .25 if k==9 else .14 if k in (3,5) else 0
        for branch in range(2 if k in (3,5,9) else 1):
            target=angle+twist*(1 if branch==0 else -1)
            w=.0026 if k in (6,8) else .0012
            points=[]
            for rad,a,offset in [(.005,angle,-w),(.022,target,-w*.58),(.022,target,w*.58),(.005,angle,w)]:points.append((rad*math.cos(a)-offset*math.sin(a),outer,rad*math.sin(a)+offset*math.cos(a)))
            m.prism(points,[(x,y-.002,z) for x,y,z in points],alloy)
    if k==7:m.lathe((0,0,0),[(outer-.002,.003),(outer,.0205),(outer+.001,.0205),(outer+.001,.003)],'dark','Y',28)
    if k==6:
        for j in range(12):
            a=j*TAU/12;m.tube((.010*math.cos(a),outer,.010*math.sin(a)),(.021*math.cos(a+.28),outer+.003,.021*math.sin(a+.28)),.0016,'alloy',4)
    m.cylinder((0,outer,0),.0056,.003,alloy,'Y',16)
    for j in range(5):a=j*TAU/5;m.bolt((.004*math.cos(a),outer+.002,.004*math.sin(a)),.0009,'Y')
    # Visible sipes are modelled only on the street/endurance tyres.
    if k in (1,2,4):
        for j in range(16):
            a=j*TAU/16
            m.tube((.0329*math.cos(a),-.008,.0329*math.sin(a)),(.033*math.cos(a+.07),.008,.033*math.sin(a+.07)),.00032,'dark',4)
    data=None
    for x in (-.091,.096):
        for s in (-1,1):
            hub=bpy.data.objects.new('W40 wheel hub '+str(k)+' '+str(x)+' '+str(s),None);bpy.context.collection.objects.link(hub);hub.parent=r;hub.location=(x,.080*s,.033)
            if s<0:hub.rotation_euler.z=math.pi
            if data is None:data=m.finish(hub,'W40 wheel '+str(k)).data
            else:o=bpy.data.objects.new('W40 wheel '+str(k),data);bpy.context.collection.objects.link(o);o.parent=hub
    return r

def intake(m,x,y,z,r=.006,h=.025):
    m.lathe((x,y,z),[(0,r*.7),(h*.65,r*.82),(h-.002,r*1.25),(h,r*1.30),(h,r*.95),(h-.003,r*.88),(0,r*.52)],'alloy','Z',12)
    m.cylinder((x,y,z+h*.38),r*.54,.0008,'dark','Z',12)

def hood(k):
    r=root('PART_hood_'+str(k));m=Mesh();m.box((.077,0,.072),(.091,.071,.003),'carbon',.006)
    if k<=3:
        for s in (-1,1):
            for j in range([0,5,3,7][k]):
                x=.044+j*(.013 if k==2 else .009)
                m.box((x,s*.021,.075+(.004 if k==2 else 0)),(.008 if k==2 else .004,.021,.005 if k==2 else .002),'alloy' if k==3 else 'dark',.001)
        if k==3:
            for j in range(7):m.tube((.042+j*.01,-.015,.077),(.042+j*.01,.015,.077),.0007,'alloy',4)
    elif k in (4,9,10):
        for s in (-1,1) if k==9 else (0,):
            y=s*.022;w=.025 if s else .053;length=.077 if k==10 else .057;z=.102 if k==4 else .099
            profile=[(.045,y-w/2,.074),(.048,y-w/2,z-.009),(.045+length,y-w/2,z),(.045+length,y-w/2,.078)]
            m.prism(profile,[(x,y+w,z) for x,y,z in profile],'carbon')
            m.box((.046+length,y,z-.010),(.001,w*.82,.014),'dark',.001)
            for j in range(3):m.box((.047+length,y+(j-1)*w*.22,z-.010),(.002,.001,.012),'alloy')
    elif k==5:
        m.box((.070,0,.084),(.059,.046,.023),'alloy',.004)
        for j in range(7):m.box((.046+j*.008,0,.098),(.002,.049,.004),'dark')
        for y in (-.012,.012):m.tube((.092,y,.104),(.111,y,.104),.009,'alloy',16)
        for z,rad in [(.084,.010),(.104,.006)]:m.cylinder((.035,0,z),rad,.004,'dark','X',16)
        m.box((.031,0,.094),(.002,.007,.023),'rubber',.001)
    elif k==6:
        for s in (-1,1):
            m.prism([(.038,s*.012,.074),(.104,s*.033,.074),(.104,s*.009,.074)],[ (.038,s*.012,.075),(.104,s*.033,.082),(.104,s*.009,.082)],'dark')
            m.tube((.041,s*.012,.076),(.104,s*.033,.083),.001,'alloy',6)
    elif k in (7,8):
        m.box((.072,0,.084),(.070,.046,.020),'dark',.004)
        if k==8:
            for s in (-1,1):m.box((.073,s*.023,.093),(.073,.018,.016),'alloy',.003,rotation=s*.10)
        for j in range(3 if k==7 else 4):
            for s in (-1,1):intake(m,.045+j*(.025 if k==7 else .018),s*.016,.092,.0053,.024 if k==7 else .019)
    for x in (.039,.115):
        for s in (-1,1):m.bolt((x,s*.029,.075))
    m.finish(r);return r

def aero(k):
    r=root('PART_aero_'+str(k));m=Mesh();width=.167+k*.003
    # Polygon outline follows the nose; no rectangular floating shelf.
    nose=[(.112,-width/2,.021),(.158,-width/2,.021),(.176,-width*.30,.021),(.181,0,.021),(.176,width*.30,.021),(.158,width/2,.021),(.112,width/2,.021)]
    m.prism(nose,[(x,y,z+.003) for x,y,z in nose],'carbon')
    for s in (-1,1):
        #49: no side bumper/minigonne, including the automatic aero kits.
        if k in (3,5,7,10):
            for x in (-.091,.096):
                # Annular upper wheel arch, open under the tyre.
                for j in range(8):
                    a=j*math.pi/8;b=(j+1)*math.pi/8;z=.033
                    m.prism([(x+.041*math.cos(a),s*.081,z+.041*math.sin(a)),(x+.045*math.cos(a),s*.081,z+.045*math.sin(a)),(x+.045*math.cos(b),s*.081,z+.045*math.sin(b)),(x+.041*math.cos(b),s*.081,z+.041*math.sin(b))],[(x+.041*math.cos(a),s*.096,z+.041*math.sin(a)),(x+.045*math.cos(a),s*.096,z+.045*math.sin(a)),(x+.045*math.cos(b),s*.096,z+.045*math.sin(b)),(x+.041*math.cos(b),s*.096,z+.041*math.sin(b))],'carbon')
        if k in (4,6,9,10):
            for j in range(2 if k in (6,10) else 1):
                a=[(.106-j*.018,s*.084,.047+j*.012),(.150-j*.014,s*.086,.038+j*.012),(.118-j*.018,s*.109,.040+j*.012)]
                m.prism(a,[(x,y,z+.002) for x,y,z in a],'carbon')
        if k in (5,9,10):m.tube((.128,s*.058,.049),(.172,s*.068,.025),.0012,'alloy',6)
    count=[0,2,4,3,6,8,4,5,7,9,10][k]
    for j in range(count):
        y=(j-(count-1)/2)*.145/max(1,count-1);length=.066 if k==8 else .027+k*.002
        m.prism([(-.132,y,.014),(-.132-length,y,.028),(-.132-length,y,.038),(-.132,y,.024)],[(-.132,y+.002,.014),(-.132-length,y+.002,.028),(-.132-length,y+.002,.038),(-.132,y+.002,.024)],'carbon')
    if k==8:m.box((-.165,0,.059),(.057,.161,.013),'carbon',.005)
    for s in (-1,1):m.bolt((.159,s*.059,.026))
    m.finish(r);return r

def lights(k):
    r=root('PART_lights_'+str(k));m=Mesh()
    if k==1:
        for s in (-1,1):m.box((-.002,s*.080,.019),(.196,.004,.004),'glass',.001)
    elif k in (2,3,4,5):
        count=k if k<5 else 8;span=.019 if k<5 else .012
        m.box((-.010,0,.116),(.014,(count-1)*span+.020,.004),'dark',.002)
        for j in range(count):
            y=(j-(count-1)/2)*span;m.box((-.008,y,.122),(.018,.014,.011),'dark',.002);m.box((.0015,y,.122),(.001,.010,.007),'glass',.001)
    elif k in (6,7,9):
        count=2 if k==6 else 4;z=.052 if k==6 else .102 if k==9 else .077;x=.168 if k==6 else .109 if k==9 else .151
        if k==9:
            # One moulded rally pod unites the four optics; the other rally
            # variant uses separate round lamps with individual metal stays.
            m.box((x-.009,0,z-.008),(.023,.121,.028),'carbon',.007)
            m.box((x-.012,0,z-.026),(.034,.115,.005),'dark',.005)
        for j in range(count):
            y=(j-(count-1)/2)*.027;m.cylinder((x-.005,y,z),.012,.013,'dark','X',16);m.lathe((x+.002,y,z),[(0,.0095),(.002,.010),(.003,.0085)],'glass','X',16)
            m.tube((x-.007,y,z-.009),(x-.013,y,z-.022),.002,'alloy',6)
    else:
        count=4 if k==8 else 6;m.box((.159,0,.049),(.012,.134,.016),'dark',.003)
        for j in range(count):m.box((.166,(j-(count-1)/2)*(.029 if k==8 else .020),.050),(.002,.016,.009),'amber' if k==8 else 'glass',.001)
        if k==10:
            for s in (-1,1):m.tube((.152,s*.070,.038),(.159,s*.070,.065),.002,'alloy',6)
    m.finish(r);return r

def exhaust(k):
    r=root('PART_exhaust_'+str(k));m=Mesh();mat='titanium' if k in (5,10) else 'alloy'
    if k in (6,10):
        for s in (-1,1):
            m.tube((.045,s*.083,.029),(-.099,s*.089,.029),.0055,mat,12)
            m.tube((-.099,s*.089,.029),(-.119,s*.108,.033),.0068,mat,14)
            if k==10:
                for j in range(4):m.tube((.070-j*.021,s*.063,.057),(.043-j*.021,s*.088,.029),.0031,'alloy',8)
            for x in (-.068,.010):m.box((x,s*.083,.030),(.008,.015,.013),'dark',.002)
    else:
        count=[0,2,2,4,4,2,0,1,3,2][k];radius=.011 if k==7 else .0062 if k in (1,3) else .0074
        for j in range(count):
            y=(j-(count-1)/2)*(.032 if count==2 else .022);z=.066 if k==9 else .031
            length=.052 if k in (2,4) else .037;end=-.147-length
            start=len(m.v)
            m.tube((-.142,y,z),(end,y,z),radius,mat,16)
            m.tube((end+.004,y,z),(end-.001,y,z),radius*1.10,mat,16,.85)
            m.cylinder((end+.009,y,z),radius*.64,.0008,'dark','X',12)
            if k==2:
                for i in range(start,len(m.v)):xx,yy,zz=m.v[i];m.v[i]=(xx,y+(yy-y)*1.32,z+(zz-z)*.82)
            elif k==4:
                # Slashed quad outlets follow the bumper rake; the paired
                # outer pipes project farther than the inner pair.
                for i in range(start,len(m.v)):xx,yy,zz=m.v[i];m.v[i]=(xx+(zz-z)*.65-(.005 if j in (0,3) else 0),yy,zz)
            if k==5:
                m.tube((-.120,y,z),(-.146,y,z),radius*1.5,'dark',12)
            if k==9:m.tube((-.118,y,.029),(-.145,y,z),.0055,mat,12)
    m.finish(r);return r

# Each architecture changes the outline and construction. Levels inside it are
# staged refinements; physical bonuses remain in game/setup.js, not geometry.
FAMILY_NAMES={
 'motor':['13D chiuso','13D finestrato','Long-can','Flat-can','Armatura aperta','Can alettato','Brushless compatto'],
 'grip':['Barra singola','Barra con staffa','Doppia barra','Coppia di dischi','Magnete a U','Array a quattro poli','Ponte multipolare'],
 'brake':['Ponticello freno','Modulo resistivo','Scheda MOSFET','Doppio dissipatore','Modulo con condensatore','Scheda a ponte','Controller endurance'],
 'brush':['Pattini base','Guida compatta','Guida profonda','Trecce larghe','Doppio contatto','Guida a molla','Cartuccia endurance'],
 'gearing':['Corona piena','Corona in ottone','Corona a tre razze','Corona alleggerita','Corona con mozzo metallico','Corona a sei razze','Corona a doppia flangia'],
 'diffuser':['Fondo piatto','Doppio canale','Quattro canali','Tunnel Venturi','Canali divergenti','Fondo a gradino','Estrattore a due stadi']}
ANATOMY={
 'motor':['Cassa','Rotore e avvolgimenti','Portaspazzole','Albero di uscita'],
 'grip':['Magnete','Supporto isolante','Staffa di fissaggio'],
 'brake':['Scheda','Componenti di frenatura','Morsetti','Dissipatore'],
 'brush':['Guida','Trecce conduttrici','Morsetti','Perno'],
 'gearing':['Corona','Mozzo','Denti','Pignone'],
 'diffuser':['Piastra','Canali','Derive','Fissaggi']}

def rounded_ring(yhalf,zhalf,r,n=5):
    out=[]
    for cy,cz,a in [(yhalf-r,zhalf-r,0),(-yhalf+r,zhalf-r,90),(-yhalf+r,-zhalf+r,180),(yhalf-r,-zhalf+r,270)]:
        for j in range(n):
            q=math.radians(a+j*90/(n-1));out.append((cy+r*math.cos(q),cz+r*math.sin(q)))
    return out

def winding(m,x,z,length,radius=.008,n=5):
    # Three copper armature bundles, each with a scalloped winding profile.
    for pole in range(3):
        a=pole*TAU/3+.28;y=math.cos(a)*radius*.62;zz=z+math.sin(a)*radius*.62
        profile=[(-length/2,0),(-length/2,.0027)]
        for j in range(n*2+1):profile.append((-length/2+j*length/(n*2),.0037 if j%2 else .0033))
        profile += [(length/2,.0027),(length/2,0)]
        m.lathe((x,y,zz),profile,'copper','X',8)
    m.cylinder((x,0,z),.002,length+.018,'alloy','X',12)

def motor(m,level):
    family=0 if level==0 else (level-1)//5+1;step=0 if level==0 else (level-1)%5+1
    x=-.051;z=.029
    length=[.033,.036,.055,.048,.045,.040,.030][family]+step*.00065
    wy=[.0115,.012,.013,.017,.016,.014,.016][family];hz=[.0115,.011,.013,.0085,.0125,.013,.016][family]
    if family in (0,1,2,3,5):
        ring=rounded_ring(wy,hz,min(.005,wy*.40,hz*.45));N=len(ring)
        stations=[-length/2,-length*.34,-length*.16,length*.04,length*.23,length*.39,length/2]
        # Real openings expose copper; there are no black vent stickers.
        for k in range(len(stations)-1):
            for j in range(N):
                jj=(j+1)%N;yy,zz=ring[j];yy2,zz2=ring[jj]
                vent=family in (1,2,3) and k in (1,3) and (zz>hz*.45 or (family==2 and yy>wy*.8))
                if vent:continue
                q=len(m.v);m.v.extend([(x+stations[k],yy,z+zz),(x+stations[k+1],yy,z+zz),(x+stations[k+1],yy2,z+zz2),(x+stations[k],yy2,z+zz2)]);m.face((q,q+1,q+2,q+3),'alloy',False)
        for xx in (-length/2,length/2):
            loop=[(x+xx,y,z+zz) for y,zz in ring]
            m.prism(loop,[(a+(.0012 if xx>0 else -.0012),b,c) for a,b,c in loop],'dark' if xx>0 else 'alloy')
        if family in (1,2,3):winding(m,x,z,length*.8,min(hz,wy)*.65,4+step)
        if family==5:
            # Cast sleeve with radial cooling ribs and a clear can between them.
            for j in range(5+step):
                xx=x-length*.38+j*length*.76/(4+step)
                ring2=rounded_ring(wy+.0025,hz+.0025,.004)
                m.prism([(xx-.00065,y,z+q) for y,q in ring2],[(xx+.00065,y,z+q) for y,q in ring2],'dark')
    elif family==4:
        winding(m,x,z,length,.010,6+step)
        for xx in (-length/2,length/2):
            ring=rounded_ring(.017,.015,.003)
            m.prism([(x+xx,y,z+q) for y,q in ring],[(x+xx+.002,y,z+q) for y,q in ring],'alloy')
        # Magnetic pole shoes, open above so the windings read as an armature.
        for s in (-1,1):m.box((x,s*.014,z-.001),(length,.004,.016),'dark',.002)
        for s in (-1,1):m.tube((x-length*.5,s*.011,z-.013),(x+length*.5,s*.011,z-.013),.0014,'alloy',8)
    else:
        # Compact outrunner-style sleeve, three phase leads and endplate vents.
        m.lathe((x,0,z),[(-length/2,.004),(-length/2,.015),(-length/2+.002,.0165),(length/2-.002,.0165),(length/2,.015),(length/2,.004)],'dark','X',24)
        for xx in (-length/2,length/2):
            m.lathe((x+xx,0,z),[(-.001,.004),(-.001,.0158),(.001,.0158),(.001,.004)],'alloy','X',24)
            for j in range(6):
                a=j*TAU/6;m.tube((x+xx,math.cos(a)*.005,z+math.sin(a)*.005),(x+xx,math.cos(a)*.013,z+math.sin(a)*.013),.0014,'alloy',6)
        for j in range(3):
            yy=(j-1)*.006;m.tube((x+length/2,yy,z-.007),(x+length/2+.011,yy,z-.004),.0012,'rubber',6);m.tube((x+length/2+.011,yy,z-.004),(x+length/2+.014,yy,z-.003),.0010,'copper',6)
        for j in range(step+2):m.box((x,(j-(step+1)/2)*.003,z+.016),(.018,.001,.0014),'alloy',.0004)
    # Rear output bearing and electrical endbell, aligned with the can shaft.
    m.cylinder((x-length/2-.0025,0,z),.004,.003,'gold','X',12)
    m.cylinder((x-length/2-.007,0,z),.0018,.011,'alloy','X',12)
    if family<6:
        m.box((x+length/2+.003,0,z),(.004,wy*1.35,hz*1.35),'dark',.002)
        for s in (-1,1):
            m.box((x+length/2+.006,s*wy*.55,z),(.007,.003,.001),'copper',.0005)
            m.cylinder((x+length/2+.005,s*wy*.55,z+.001),.0012,.001,'alloy','Z',8)
    for s in (-1,1):
        m.box((x,s*(wy+.003),.011),(length*.66,.005,.003),'dark',.001)
        m.box((x,s*(wy+.001),(.011+z)/2),(length*.48,.0025,z-.011),'dark',.001)
        for xx in (-.009,.009):m.bolt((x+xx,s*(wy+.003),.013),.0012)
    # Successive stages retain a visible but subordinate mounting change.
    for j in range(step):m.box((x-length*.3+j*.004,-wy-.003,.014),(.002,.005,.0015),'alloy',.0004)

def grip(m,f,step):
    x=.004;h=.005+step*.00018
    if f in (0,1):
        m.box((x,0,.003),(.016+.001*step,.045 if f==0 else .058,h),'dark',.002)
        if f==1:
            for s in (-1,1):m.box((x,s*.026,.006),(.022,.008,.003),'alloy',.001)
    elif f==2:
        for s in (-1,1):m.box((x+s*.013,0,.003),(.012,.050+step*.001,h),'dark',.002)
        m.box((x,0,.007),(.040,.012,.002),'alloy',.001)
    elif f==3:
        for s in (-1,1):
            m.cylinder((x,s*.017,.003),.012+step*.0003,h,'dark','Z',24)
            m.lathe((x,s*.017,.003),[(-h/2,.0118),(-h/2,.0135),(h/2,.0135),(h/2,.0118)],'alloy','Z',24)
    elif f==4:
        # Actual U outline rather than three touching boxes.
        lo=[(x-.022,-.027,0),(x+.023,-.027,0),(x+.023,-.016,0),(x-.010,-.016,0),(x-.010,.016,0),(x+.023,.016,0),(x+.023,.027,0),(x-.022,.027,0)]
        m.prism(lo,[(a,b,h) for a,b,c in lo],'dark')
        for s in (-1,1):m.box((x+.017,s*.021,.003),(.013,.012,h+.001),'alloy',.001)
    elif f==5:
        for a in (-1,1):
            for b in (-1,1):m.cylinder((x+a*.011,b*.017,.003),.009+step*.0002,h,'dark','Z',20)
        for s in (-1,1):m.box((x,s*.017,.006),(.043,.008,.003),'alloy',.001)
    else:
        m.box((x,0,.008),(.050,.050,.003),'alloy',.003)
        for j in range(3):
            for s in (-1,1):m.box((x+(j-1)*.016,s*.018,.003),(.012,.014,h),'dark',.002)
    for s in (-1,1):
        m.box((x,s*.032,.004),(.012,.006,.003),'carbon',.001);m.bolt((x,s*.032,.006),.0014)
    for j in range(step):m.box((x-.008+j*.003,0,.0075),(.0013,.018,.001),'gold',.0003)

def brake(m,f,step):
    x=.039;w=[.018,.027,.032,.037,.030,.041,.045][f];length=[.026,.035,.038,.045,.042,.049,.052][f]
    m.box((x,0,.009),(length,w,.002),'pcb',.002)
    for s in (-1,1):
        m.box((x,s*(w/2-.002),.0105),(length*.80,.0014,.0005),'copper',.0003)
        m.box((x+length/2-.004,s*(w/2-.004),.012),(.007,.007,.004),'dark',.001)
        m.bolt((x+length/2-.004,s*(w/2-.004),.015),.0015)
    if f==0:
        m.tube((x-.008,-.006,.012),(x-.008,.006,.012),.0013,'copper',8)
    elif f==1:
        for j in range(2+step%2):
            yy=(j-(1+step%2)/2)*.007;m.cylinder((x-.002,yy,.014),.0028,.015,'ivory49','X',12)
            for a in (-1,1):m.tube((x+a*.007,yy,.014),(x+a*.011,yy,.011),.00055,'alloy',6)
    elif f in (2,3):
        for s in ((-1,1) if f==3 else (0,)):
            yy=s*w*.22;m.box((x-.004,yy,.015),(.017,.011,.009),'dark',.001)
            m.box((x-.004,yy,.020),(.020,.012,.002),'alloy',.001)
            for j in range(3+step):m.box((x-.012+j*.016/(2+step),yy,.023),(.0011,.013,.005),'alloy',.0002)
            for j in range(3):m.box((x-.009+j*.005,yy+.007,.012),(.0013,.005,.001),'copper',.0002)
    elif f==4:
        m.cylinder((x-.009,0,.019),.007,.016,'dark','Z',20)
        m.cylinder((x-.009,0,.0275),.0062,.001,'alloy','Z',20)
        for s in (-1,1):m.box((x+.003,s*.007,.013),(.008,.009,.006),'dark',.001)
    elif f==5:
        for yy in (-.010,.010):
            for xx in (-.012,.003):m.box((x+xx,yy,.014),(.012,.010,.008),'dark',.001)
        m.box((x-.004,0,.019),(.035,.007,.003),'alloy',.001)
        for j in range(5+step):m.box((x-.019+j*.031/(4+step),0,.022),(.001,.009,.006),'alloy',.0002)
    else:
        # Tall finned power block on one half; a real connector and capacitor on the other.
        m.box((x-.010,0,.013),(.022,.034,.006),'dark',.002)
        for j in range(5+step):m.box((x-.019+j*.018/(4+step),0,.021),(.0013,.032,.013),'alloy',.0003)
        for s in (-1,1):m.cylinder((x+.010,s*.008,.017),.004,.013,'dark','Z',16)
        m.box((x+.017,0,.015),(.008,.013,.007),'ivory49',.001)
    for j in range(step+1):
        yy=(j-step/2)*.0032;m.box((x-length*.30,yy,.011),(.005,.0012,.0013),'dark',.0002)
    for xx in (-length*.36,length*.36):
        for s in (-1,1):m.bolt((x+xx,s*(w/2-.003),.011),.001)

def brush(m,f,step):
    x=.102;length=[.022,.025,.031,.030,.030,.028,.034][f]+step*.0005;width=[.031,.033,.034,.042,.044,.036,.044][f]
    # Blade and swivel make the pickup recognisable as a slot guide, not a box.
    if f!=0:m.box((x,0,.003),(length,width,.003),'dark',.004)
    blade=[(x-length*.50,0,-.008),(x+length*.45,0,-.008),(x+length*.60,0,-.003),(x+length*.50,0,.003),(x-length*.50,0,.003)]
    if f>=2:blade=[(a,b,c-.002) for a,b,c in blade]
    if f!=0:m.prism([(a,-.0012,c) for a,b,c in blade],[(a,.0012,c) for a,b,c in blade],'dark')
    if f!=0:
        m.cylinder((x-.003,0,.009),.004,.014,'dark','Z',16)
        m.cylinder((x-.003,0,.017),.0035,.002,'alloy','Z',16)
    if f==5:
        for j in range(5):m.lathe((x-.003,0,.008+j*.002),[(-.0004,.004),(-.0004,.0065),(.0004,.0065),(.0004,.004)],'alloy','Z',16)
        for side in (-1,1):m.box((x,side*.022,.006),(.023,.007,.006),'alloy',.002)
    if f==6:
        m.box((x-.009,0,.007),(.012,width+.012,.006),'alloy',.002)
        for side in (-1,1):m.box((x+.005,side*.027,.006),(.023,.009,.006),'dark',.002)
        for s in (-1,1):m.box((x+.009,s*width*.34,.006),(.014,.007,.006),'dark',.001)
    braidwidth=.007 if f<3 else .011
    for s in (-1,1):
        centres=[s*width*.29] if f!=4 else [s*width*.24,s*width*.40]
        for yy in centres:
            strips=3+step
            for j in range(strips):
                y=yy+(j-(strips-1)/2)*braidwidth/max(1,strips-1)
                for segment in range(4):
                    a=x-length*.5+segment*length/4;b=a+length/4
                    phase=(segment+j)%2;dy=.0005 if phase else -.0005
                    za=.0004 if phase else -.0002;zb=-.0002 if phase else .0004
                    m.tube((a,y+dy,za),(b,y-dy,zb),.00045,'copper',4,inner=0)
            m.box((x-length*.36,yy,.003),(.007,braidwidth+.003,.002),'alloy',.0008)
            m.bolt((x-length*.36,yy,.005),.001)
    if f==1:m.box((x+length*.43,0,.005),(.003,width*.80,.003),'alloy',.001)
    if f==3:
        for side in (-1,1):m.box((x,side*width*.49,.004),(.028,.006,.003),'alloy',.001)
    if f==2:
        m.box((x-length*.44,0,.005),(.008,width+.010,.004),'alloy',.001)
    if f==4:
        for side in (-1,1):m.box((x+length*.30,side*.021,.005),(.010,.012,.005),'alloy',.002)

def gearing(m,f,step):
    x=-.091;y=.023;z=.033;r=.014+f*.0007+step*.00018;teeth=24+f*2+step
    material='ivory49' if f==0 else 'gold' if f==1 else 'dark' if f in (2,3) else 'alloy'
    # Ring/web/hub are separate structural sections. Empty spokes are genuinely open.
    m.lathe((x,y,z),[(-.003,r*.74),(-.003,r),(.003,r),(.003,r*.74),(-.003,r*.74)],material,'Y',max(24,teeth))
    if f in (0,1):
        m.lathe((x,y,z),[(-.002,.003),(-.002,r*.77),(.002,r*.77),(.002,.003),(-.002,.003)],material,'Y',24)
    else:
        count=[0,0,3,5,4,6,6][f]
        for j in range(count):
            a=j*TAU/count;twist=.26 if f in (3,5) else 0
            pts=[]
            for radius,theta,offset in [(.004,a,-.0014),(r*.80,a+twist,-.001),(r*.80,a+twist,.001),(.004,a,.0014)]:pts.append((x+radius*math.cos(theta)-offset*math.sin(theta),y-.0018,z+radius*math.sin(theta)+offset*math.cos(theta)))
            m.prism(pts,[(a,b+.0036,c) for a,b,c in pts],material)
    for j in range(teeth):
        a=j*TAU/teeth
        # Tangential tooth profile, tapered tips rather than square radial pegs.
        profile=[]
        for rad,angle in [(r*.985,a-.022),(r+.0014,a-.014),(r+.0014,a+.014),(r*.985,a+.022)]:profile.append((x+rad*math.cos(angle),y-.0032,z+rad*math.sin(angle)))
        m.prism(profile,[(a,b+.0064,c) for a,b,c in profile],material)
    m.lathe((x,y,z),[(-.005,.0025),(-.005,.005),(.005,.005),(.005,.0025),(-.005,.0025)],'gold' if f<4 else 'alloy','Y',20)
    if f>=4:m.bolt((x+.004,y+.006,z),.001,'Y')
    if f==6:
        for d in (-.004,.004):m.lathe((x,y+d,z),[(-.0005,r*.80),(-.0005,r*.97),(.0005,r*.97),(.0005,r*.80)],'gold','Y',28)
    px=x+.023
    m.cylinder((px,y,z),.0038+step*.0001,.013,'copper','X',12)
    for j in range(8+step):
        a=j*TAU/(8+step);m.box((px,y+.004*math.cos(a),z+.004*math.sin(a)),(.012,.0015,.0015),'gold',.0003)

def diffuser(m,f,step):
    front=-.084;rear=-.126-f*.003-step*.0007;w=.074+f*.006+step*.002
    if f==2:rear-=.012;w*=.78
    if f==5:rear+=.008;w*=1.08
    # A thin floor and shaped ducts; no free-standing oversized wall.
    outline=[(front,-w/2,.008),(front,w/2,.008),(rear,w*.56,.012),(rear,-w*.56,.012)]
    m.prism(outline,[(x,y,z+.0016) for x,y,z in outline],'carbon')
    count=[0,3,5,4,5,3,5][f]
    for j in range(count):
        q=(j-(count-1)/2)/max(1,(count-1)/2);yf=q*w*.45;yr=q*w*.54
        if f==4:yf=q*w*.26;yr=q*w*.54
        top=.014+step*.0007+(0.007 if f==2 else .003 if f in (3,6) else 0)
        points=[(front,yf,.009),(rear,yr,.013),(rear,yr,top),((front+rear)/2,(yf+yr)/2,.013),(front,yf,.011)]
        m.prism(points,[(x,y+.0012,z) for x,y,z in points],'carbon')
    if f==3:
        for side in (-1,1):
            y=side*w*.27
            for j in range(12):
                a=j*math.pi/12;b=(j+1)*math.pi/12;q=len(m.v)
                m.v.extend([(front,y+.015*math.cos(a),.010+.005*math.sin(a)),(rear,y+.023*math.cos(a),.013+.011*math.sin(a)),(rear,y+.023*math.cos(b),.013+.011*math.sin(b)),(front,y+.015*math.cos(b),.010+.005*math.sin(b))]);m.face((q,q+1,q+2,q+3),'carbon',True)
    elif f==5:
        m.box((front-.015,0,.017),(.030,w*.98,.014),'carbon',.003)
        for side in (-1,1):m.tube((front-.027,side*w*.40,.025),(front-.003,side*w*.40,.025),.0008,'alloy',6)
    elif f==6:
        m.prism([(rear-.007,-w*.49,.017),(rear-.007,w*.49,.017),(rear+.016,w*.43,.013),(rear+.016,-w*.43,.013)],[(rear-.007,-w*.49,.0185),(rear-.007,w*.49,.0185),(rear+.016,w*.43,.0145),(rear+.016,-w*.43,.0145)],'carbon')
    for j in range(step+1):m.bolt((front-.008-j*.004,0,.011),.001)
    for s in (-1,1):m.bolt((front-.003,s*w*.42,.011),.0013)

def hardware(kind,level):
    r=root('MECH_'+kind+'_'+str(level));r['category']=kind;r['level']=level;m=Mesh()
    family=0 if level==0 else (level-1)//5+1;step=0 if level==0 else (level-1)%5+1
    r['architecture']=FAMILY_NAMES[kind][family];r['family']=family;r['anatomy']=' | '.join(ANATOMY[kind])
    if kind=='motor':motor(m,level)
    else:globals()[kind](m,family,step)
    m.finish(r);return r

parts=[fn(k) for fn in (wing,wheel,hood,aero,lights,exhaust) for k in range(1,11)]
hardware_roots=[hardware(kind,level) for kind in ('motor','grip','brake','brush','gearing','diffuser') for level in range(31)]
roots=parts+hardware_roots
bpy.context.view_layer.update()
records=[]
for obj in roots:
    meshes=[o for o in obj.children_recursive if o.type=='MESH'];points=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    for o in meshes:o.data.calc_loop_triangles()
    digest=hashlib.sha256()
    for o in meshes:
        digest.update(str([(tuple(round(q,7) for q in v.co)) for v in o.data.vertices]).encode());digest.update(str([tuple(p.vertices) for p in o.data.polygons]).encode())
    records.append({'name':obj.name,'triangles':sum(len(o.data.loop_triangles) for o in meshes),'geometrySha256':digest.hexdigest(),'bounds':[[round(min(p[i] for p in points),6) for i in range(3)],[round(max(p[i] for p in points),6) for i in range(3)]],'architecture':obj.get('architecture')})
    assert all(math.isfinite(q) for p in points for q in p),obj.name
    assert max(abs(q) for p in points for q in p)<.25,obj.name
for prefix in ['PART_'+k+'_' for k in ('wing','wheels','hood','aero','lights','exhaust')]+['MECH_'+k+'_' for k in ('motor','grip','brake','brush','gearing','diffuser')]:
    group=[r for r in records if r['name'].startswith(prefix)]
    assert len({r['geometrySha256'] for r in group})==len(group),prefix
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'workshop49.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'parts.glb'),export_format='GLB',export_animations=False,export_extras=True,export_yup=True,export_apply=True)
data=(OUT/'parts.glb').read_bytes();compressed=gzip.compress(data,compresslevel=9,mtime=0)
(OUT/'parts.glb.gz').write_bytes(compressed)
assert len(compressed)<2_500_000, len(compressed)
doc=json.loads(data[20:20+int.from_bytes(data[12:16],'little')])
buffer_bytes=sum(b['byteLength'] for b in doc.get('buffers',[]));assert buffer_bytes<10*1024*1024,buffer_bytes
expected={r.name for r in roots}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(OUT/'parts.glb'))
found={o.name for o in bpy.context.scene.objects if o.parent is None}
assert found==expected, sorted(expected-found)
for r in bpy.context.scene.objects:
    if r.name.startswith('PART_wheels_'):assert len(r.children)==4,r.name
manifest={'version':49,'generator':'blender/workshop49.py','blender':bpy.app.version_string,'units':'metres','blenderAxes':'+X forward, +Z up','glbAxes':'+X forward, +Y up','glbBytes':len(data),'gzipBytes':len(compressed),'bufferBytes':buffer_bytes,'rootCount':len(expected),'sha256':hashlib.sha256(compressed).hexdigest(),'reimportVerified':True,'variants':records}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
(OUT/'parts.glb').unlink()
print('WORKSHOP49_VERIFIED',json.dumps({k:v for k,v in manifest.items() if k!='variants'}))
