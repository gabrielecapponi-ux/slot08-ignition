"""SLOT08 original detail pack. Blender 5.x, no external assets or textures.
Run: blender --background --factory-startup --python blender/build_realism.py
Exports local-origin GLB roots, editable arranged .blend and CPU preview.
"""
import bpy, bmesh, math, random, json, gzip, lzma
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(290811)
roots=[]
root=None

def material(name, color, rough=.5, metal=0, coat=0, emission=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    c=[int(color[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
    m.diffuse_color=(*c,1)
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    if emission:
        p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emission
    return m
paint=material('MAT_lime_enamel','FF5D19',.23,.35,.9)
glass=material('GT_Smoked_laminated_glass','152E40',.10,.35,.65)
carbon=material('GT_Carbon_composite','171D21',.36,.25)
rubber=material('GT_Soft_rubber','191B20',.8)
alloy=material('GT_Forged_aluminium','CBDCE4',.2,.95)
brake=material('GT_Brake_disc','79848B',.42,.85)
red=material('GT_Brake_red','F42428',.31,.3)
led=material('GT_LED_optic','DFFAFF',.12,.2,emission=1.5)
tail=material('GT_Tail_optic','FF1838',.15,.15,emission=1)
bark=material('Nature_bark','776047',.92)
leaf=material('Nature_leaf','4E8F38',.76)
# Vertex colours provide leaf-to-leaf variation without extra draw calls.
p=leaf.node_tree.nodes.get('Principled BSDF');n=leaf.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Color';leaf.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
rock=material('Nature_granite','959A8E',.96)
p=rock.node_tree.nodes.get('Principled BSDF');n=rock.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Color';rock.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
wood=material('Cabin_larch','AF7C47',.83);roofmat=material('Cabin_slate','344957',.78,.1);plaster=material('Cabin_mortar','D3C9B2',.9)


def group(name):
    global root
    root=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(root);roots.append(root);return root

def mesh(name,verts,faces,mat,colors=None,smooth=False):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob);ob.parent=root;data.materials.append(mat)
    if smooth:
        for f in data.polygons:f.use_smooth=True
    if colors:
        attr=data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for q,c in zip(attr.data,colors):q.color=(*c,1)
    return ob

def box(name,loc,size,mat,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);ob=bpy.context.object;ob.name=name;ob.scale=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.parent=root;ob.data.materials.append(mat)
    if bevel:
        mod=ob.modifiers.new('Edge radius','BEVEL');mod.width=bevel;mod.segments=3 if root and root.name=='CAR_GT' else 1;bpy.ops.object.modifier_apply(modifier=mod.name)
        for f in ob.data.polygons:f.use_smooth=True
        mod=ob.modifiers.new('Panel normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=mod.name)
    return ob

def rod(name,a,b,r1,mat,r2=None,segments=10):
    a,b=Vector(a),Vector(b);d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=segments,radius1=r1,radius2=r1 if r2 is None else r2,depth=d.length,location=(a+b)/2)
    ob=bpy.context.object;ob.name=name;ob.rotation_euler=d.to_track_quat('Z','Y').to_euler();ob.parent=root;ob.data.materials.append(mat)
    for f in ob.data.polygons:f.use_smooth=True
    return ob

def torus(name,loc,major,minor,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=8,location=loc,major_radius=major,minor_radius=minor,rotation=(math.pi/2,0,0))
    ob=bpy.context.object;ob.name=name;ob.parent=root;ob.data.materials.append(mat)
    for f in ob.data.polygons:f.use_smooth=True
    return ob

def loft(name,sections,mat):
    # Longitudinal superellipse-like body shell, each section x,width,base,top.
    verts=[]
    for x,w,b,t in sections:
        for y,z in [(-w*.78,b),(-w,b+.006),(-w,t-.012),(-w*.78,t),(-w*.36,t+.003),(0,t+.004),(w*.36,t+.003),(w*.78,t),(w,t-.012),(w,b+.006),(w*.78,b)]:verts.append((x,y,z))
    n=11;faces=[]
    for i in range(len(sections)-1):
        for j in range(n):faces.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    faces.extend([tuple(reversed(range(n))),tuple((len(sections)-1)*n+j for j in range(n))])
    ob=mesh(name,verts,faces,mat,smooth=True)
    mod=ob.modifiers.new('Continuous coachwork','SUBSURF');mod.levels=2;mod.render_levels=2;bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier=mod.name)
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(ob.data);bm.free()
    return ob

def arch(name,x,side,mat):
    verts=[];faces=[];segments=24
    for i in range(segments+1):
        a=i/segments*math.pi
        for y,r in [(side*.049,.034),(side*.061,.040),(side*.081,.041),(side*.085,.038)]:verts.append((x+math.cos(a)*r,y,.031+math.sin(a)*r))
    for i in range(segments):
        for j in range(3):a=i*4+j;faces.append((a,a+1,a+5,a+4))
    return mesh(name,verts,faces,mat,smooth=True)

# GT body in original 1:32 game scale, front +X, wheelbase .18m.
car=group('CAR_GT')
loft('GT_sculpted_body',[(-.153,.054,.027,.054),(-.145,.066,.026,.063),(-.10,.067,.026,.068),(-.055,.068,.026,.073),(.015,.066,.026,.070),(.060,.066,.026,.068),(.11,.067,.027,.066),(.145,.061,.027,.052),(.157,.051,.030,.047)],paint)
loft('GT_glass_canopy',[(-.077,.051,.067,.075),(-.058,.049,.067,.112),(-.037,.046,.070,.126),(.012,.044,.069,.126),(.028,.045,.068,.115),(.061,.051,.067,.073)],glass)
loft('GT_painted_roof',[(-.048,.043,.119,.125),(-.038,.043,.122,.128),(.008,.041,.122,.128),(.019,.041,.117,.124)],paint)
for side in [-1,1]:
    for x in [-.09,.09]:arch('GT_flared_wheel_arch',x,side,paint)
    rod('GT_A_pillar',(.012,side*.036,.124),(.050,side*.041,.080),.0025,paint,segments=8)
    rod('GT_C_pillar',(-.042,side*.036,.125),(-.068,side*.044,.081),.0035,paint,segments=8)
    rod('GT_B_pillar',(-.015,side*.040,.120),(-.015,side*.046,.078),.0018,carbon,segments=6)
    box('GT_side_skirt',(-.002,side*.076,.025),(.231,.014,.014),carbon,.003)
    box('GT_door_handle',(-.035,side*.069,.071),(.013,.002,.003),alloy,.001)
    rod('GT_mirror_mount',(.039,side*.053,.087),(.036,side*.078,.091),.002,carbon)
    box('GT_mirror_housing',(.034,side*.080,.092),(.018,.011,.008),paint,.003)
    box('GT_mirror_glass',(.026,side*.080,.092),(.001,.008,.005),alloy,.001)
    box('GT_LED_housing',(.141,side*.044,.054),(.017,.031,.008),carbon,.003)
    for i in [-1,0,1]:box('GT_LED_signature',(.149,side*.044+i*.008,.055),(.003,.005,.004),led,.001)
    box('GT_tail_lamp',(-.151,side*.043,.057),(.004,.033,.005),tail,.0015)
    for i in range(4):box('GT_hood_vent',(.062+i*.01,side*.033,.073),(.004,.018,.0015),carbon,.0004)
box('GT_front_intake',(.153,0,.036),(.004,.064,.013),carbon,.003)
for y in [-.025,-.015,-.005,.005,.015,.025]:box('GT_grille_fin',(.156,y,.036),(.001,.001,.011),alloy,.0002)
box('GT_splitter',(.133,0,.022),(.06,.169,.006),carbon,.002)
box('GT_rear_diffuser',(-.141,0,.026),(.035,.139,.008),carbon,.002)
for y in [-.05,-.025,0,.025,.05]:box('GT_diffuser_fin',(-.151,y,.024),(.031,.003,.016),carbon,.001)
for side in [-1,1]:
    rod('GT_wing_support',(-.113,side*.054,.065),(-.126,side*.054,.131),.0032,carbon)
    box('GT_wing_endplate',(-.123,side*.095,.135),(.045,.004,.021),paint,.001)
box('GT_rear_wing',(-.123,0,.137),(.042,.192,.006),carbon,.002)
for x in [-.09,.09]:
    for side in [-1,1]:
        y=side*.076
        wheel_objects=set(bpy.data.objects)
        rod('GT_tyre', (x,y-.014,.033),(x,y+.014,.033),.033,rubber,segments=40)
        for off in [-.009,.009]:torus('GT_tyre_shoulder',(x,y+off,.033),.0285,.005,rubber)
        torus('GT_alloy_rim',(x,y+side*.015,.033),.021,.0018,alloy)
        rod('GT_alloy_hub',(x,y,.033),(x,y+side*.016,.033),.006,alloy,segments=16)
        rod('GT_brake_disc',(x,y+side*.008,.033),(x,y+side*.009,.033),.019,brake,segments=32)
        box('GT_brake_caliper',(x+.014,y+side*.011,.034),(.008,.005,.022),red,.002)
        for j in range(10):
            a=j*math.tau/10;rod('GT_wheel_spoke',(x+math.cos(a)*.005,y+side*.016,.033+math.sin(a)*.005),(x+math.cos(a+.10)*.020,y+side*.016,.033+math.sin(a+.10)*.020),.00135,alloy,segments=5)
        for j in range(5):
            a=j*math.tau/5;rod('GT_alloy_bolt',(x+math.cos(a)*.004,y+side*.016,.033+math.sin(a)*.004),(x+math.cos(a)*.004,y+side*.018,.033+math.sin(a)*.004),.00065,carbon,segments=6)
        # Keep wheel assembly and axle pivot editable and animatable at runtime.
        bpy.context.view_layer.update()
        parts=set(bpy.data.objects)-wheel_objects
        wheel=bpy.data.objects.new('GT_wheel_'+('front' if x>0 else 'rear')+'_'+('left' if side>0 else 'right'),None)
        bpy.context.collection.objects.link(wheel);wheel.parent=car;wheel.location=(x,y,.033)
        for part in parts:
            if part.name.startswith('GT_brake_caliper'):continue
            part.parent=wheel;part.location-=Vector((x,y,.033))
for side in [-1,1]:
    rod('GT_exhaust',(-.144,side*.036,.035),(-.164,side*.036,.035),.006,alloy,segments=16)
    rod('GT_exhaust_bore',(-.1641,side*.036,.035),(-.1645,side*.036,.035),.0045,carbon,segments=16)

# Low GT greenhouse, integrated pillars and compact stock rear aero.
bpy.context.view_layer.update()
for ob in car.children_recursive:
    if ob.type!='MESH':continue
    cabin=any(ob.name.startswith(n) for n in ['GT_glass_canopy','GT_painted_roof','GT_A_pillar','GT_B_pillar','GT_C_pillar','GT_mirror'])
    wing=ob.name.startswith(('GT_wing','GT_rear_wing'))
    if not (cabin or wing):continue
    matrix=ob.matrix_world.copy();inverse=matrix.inverted()
    for vert in ob.data.vertices:
        p=matrix@vert.co
        if cabin:p.z=.07+(p.z-.07)*.55
        if wing:p.z=.06+(p.z-.06)*.55;p.y*=.88
        vert.co=inverse@p

# Each vegetation species batches foliage into one vertex-coloured mesh.
def leaf_mesh(name,samples):
    verts=[];faces=[];colors=[]
    for center,length,width,angle,tilt,color in samples:
        c=Vector(center);u=Vector((math.cos(angle)*math.cos(tilt),math.sin(angle)*math.cos(tilt),math.sin(tilt)));v=Vector((-math.sin(angle),math.cos(angle),0))
        base=len(verts)
        for along,across,z in [(-.5,0,0),(-.12,.5,0),(.32,.35,0),(.5,0,0),(.32,-.35,0),(-.12,-.5,0),(0,0,.09)]:
            verts.append(tuple(c+u*along*length+v*across*width+Vector((0,0,z*width))));colors.append(color)
        for j in range(6):faces.append((base+j,base+(j+1)%6,base+6))
    ob=mesh(name,verts,faces,leaf,colors,smooth=True)
    ob.data.materials[0].use_backface_culling=False
    return ob

def greens(n):
    k=rng.random();return (.07+k*.13,.21+k*.19,.025+k*.055)

pine=group('PROP_pine')
rod('Pine_tapered_bark',(0,0,0),(.018,-.008,1.72),.065,bark,.008,12)
samples=[]
for level in range(9):
    z=.34+level*.15;r=.50*(1-level/10)
    for j in range(7):
        a=j*math.tau/7+level*1.8;end=Vector((math.cos(a)*r,math.sin(a)*r,z+.03))
        rod('Pine_branch',(0,0,z+.07),end,.011*(1-level/11),bark,.002,6)
        for q in range(18):
            f=.14+q/20;c=end*f+Vector((rng.uniform(-.07,.07)*(1-f*.6),rng.uniform(-.07,.07)*(1-f*.6),z*(1-f)+rng.uniform(-.04,.06)))
            samples.append((c,.15*(1-level*.045),.035,a+rng.uniform(-1.3,1.3),rng.uniform(-.2,.6),greens(q)))
leaf_mesh('Pine_needles',samples)

oak=group('PROP_oak')
rod('Oak_trunk',(0,0,0),(.04,-.02,.88),.085,bark,.042,12)
samples=[]
for j in range(15):
    a=j*2.4;z=.65+rng.random()*.45;end=Vector((math.cos(a)*rng.uniform(.25,.47),math.sin(a)*rng.uniform(.25,.47),z+.35))
    rod('Oak_branch',(.035,-.015,z*.65),end,.024,bark,.005,8)
    for q in range(65):
        u=rng.random()*math.tau;r=rng.random()**.5*.23;v=rng.uniform(-.17,.20)
        c=end+Vector((math.cos(u)*r,math.sin(u)*r,v))
        samples.append((c,rng.uniform(.07,.13),rng.uniform(.035,.065),rng.random()*math.tau,rng.uniform(-.7,.7),greens(q)))
leaf_mesh('Oak_individual_leaves',samples)

palm=group('PROP_palm')
for i in range(12):
    z=i*.115;rod('Palm_bark_ring',(.08*(i/12)**2,0,z),(.08*((i+1)/12)**2,0,z+.119),.065-i*.0025,bark,.062-i*.0025,10)
samples=[]
for j in range(11):
    a=j*math.tau/11;origin=Vector((.08,0,1.39))
    for i in range(10):
        f=i/10;g=(i+1)/10
        p=origin+Vector((math.cos(a)*f*.68,math.sin(a)*f*.68,.15*math.sin(f*math.pi)-f*f*.20))
        e=origin+Vector((math.cos(a)*g*.68,math.sin(a)*g*.68,.15*math.sin(g*math.pi)-g*g*.20))
        rod('Palm_frond_rib',p,e,.006*(1-f)+.001,bark,segments=5)
        for side in [-1,1]:
            ang=a+side*1.1;length=.18*(1-f*.65);c=p+Vector((math.cos(ang)*length*.3,math.sin(ang)*length*.3,0))
            samples.append((c,length,.035,ang,-.35,greens(j)))
leaf_mesh('Palm_leaflets',samples)

group('PROP_boulder')
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=(0,0,.30));ob=bpy.context.object;ob.name='Weathered_granite';ob.parent=root;ob.data.materials.append(rock)
colors=ob.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,v in enumerate(ob.data.vertices):
    x,y,z=v.co;noise=.92+.10*math.sin(x*7+y*5+z*8)+.055*math.sin(x*17-y*9);v.co=(x*.60*noise,y*.44*noise,max(-.3,z*.44*noise))
    shade=.24+.12*rng.random()+max(0,z)*.08;colors.data[i].color=(shade,shade*1.025,shade*.92,1)
for f in ob.data.polygons:f.use_smooth=True

cabin=group('PROP_cabin')
box('Stone_foundation',(0,0,.07),(1.03,.77,.14),rock,.025)
box('Larch_structure',(0,0,.40),(.96,.70,.65),wood,.01)
for i in range(13):
    z=.15+i*.043
    for side in [-1,1]:box('Lap_siding',(0,side*.356,z),(.97,.022,.037),wood,.003)
for side in [-1,1]:
    for x in [-.47,.47]:box('Corner_post',(x,side*.351,.42),(.05,.045,.60),wood,.004)
verts=[(-.55,-.46,.72),(.55,-.46,.72),(.55,0,1.02),(-.55,0,1.02),(-.55,.46,.72),(.55,.46,.72)]
mesh('Pitched_slate_roof',verts,[(0,1,2,3),(3,2,5,4)],roofmat)
for side in [-1,1]:
    for i in range(6):
        y=side*(i+.5)*.076;z=1.02-abs(y)*.652
        box('Roof_tile_course',(0,y,z), (1.12,.008,.012),roofmat,.002)
for x in [-.28,.28]:
    box('Window_recess',(x,-.375,.45),(.25,.02,.26),carbon,.004)
    box('Window_glazing',(x,-.388,.45),(.21,.008,.22),glass,.002)
    for off in [-.12,.12]:box('Window_vertical_frame',(x+off,-.393,.45),(.018,.02,.28),plaster,.002)
    for z in [.32,.45,.58]:box('Window_horizontal_frame',(x,-.393,z),(.25,.02,.015),plaster,.002)
box('Entry_door',(.489,0,.35),(.02,.22,.46),carbon,.006)
for y in [-.11,.11]:box('Door_frame',(.502,y,.35),(.025,.025,.49),wood,.003)
box('Chimney',(-.25,.14,1.0),(.13,.15,.36),plaster,.008)
box('Chimney_cap',(-.25,.14,1.19),(.17,.19,.035),roofmat,.004)

# Merge each prop by material: instancing cost stays small even for dense leaves.
for r in roots:
    if not r.name.startswith('PROP_'):continue
    buckets={}
    for ob in list(r.children):
        if ob.type=='MESH':buckets.setdefault(ob.data.materials[0].name,[]).append(ob)
    for objects in buckets.values():
        if len(objects)<2:continue
        bpy.ops.object.select_all(action='DESELECT')
        for ob in objects:ob.select_set(True)
        bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();objects[0].parent=r

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(OUT/'realism.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT',export_yup=True)
with open(OUT/'realism.glb','rb') as f, gzip.open(OUT/'realism.glb.gz','wb',compresslevel=9) as out:out.write(f.read())
metrics={'blender':bpy.app.version_string,'roots':{},'glb_bytes':(OUT/'realism.glb').stat().st_size,'gz_bytes':(OUT/'realism.glb.gz').stat().st_size}
for r in roots:
    objects=[o for o in r.children_recursive if o.type=='MESH'];triangles=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in objects)
    bpy.context.view_layer.update()
    corners=[o.matrix_world@Vector(c) for o in objects for c in o.bound_box]
    bounds={'min':[min(p[i] for p in corners) for i in range(3)],'max':[max(p[i] for p in corners) for i in range(3)]}
    metrics['roots'][r.name]={'meshes':len(objects),'triangles':triangles,'bounds_blender_xyz':bounds}
# Explicit round trip before setting up the editable presentation.
originals=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(OUT/'realism.glb'))
imported=set(bpy.data.objects)-originals
expected={r.name for r in roots};actual={o.name.rsplit('.',1)[0] for o in imported if o.parent is None}
assert expected <= actual, (expected,actual)
metrics['reimport_verified']=True
for ob in imported:bpy.data.objects.remove(ob,do_unlink=True)
# Arrange a showroom board only in .blend; exported origins stay untouched.
positions=[(-1.8,-.65,0),(-1.25,1.15,0),(.55,1.05,0),(2.1,.85,0),(.2,-.95,0),(2.0,-.9,0)]
for r,p in zip(roots,positions):r.location=p
car.scale=(7,7,7);car.rotation_euler.z=-.13
root=None
floor=material('Studio_floor','D8E4E1',.75)
box('Preview_floor',(0,0,-.07),(7,5,.1),floor,.05)
scene=bpy.context.scene
bpy.ops.object.camera_add(location=(5,-8,6.1));camera=bpy.context.object;camera.rotation_euler=(Vector((.15,.2,.55))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=7.4;scene.camera=camera
for loc,power,size in [((-3,-4,7),1000,5),((4,1,5),800,4)]:
    bpy.ops.object.light_add(type='AREA',location=loc);ob=bpy.context.object;ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size;ob.rotation_euler=(Vector((0,0,.5))-ob.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Daylight');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.66,.85,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.4
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=20;scene.cycles.use_denoising=True
scene.render.resolution_x=1200;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.filepath=str(OUT/'realism-preview.png')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'realism.blend'))
with open(ROOT/'blender'/'realism.blend','rb') as f, lzma.open(ROOT/'blender'/'realism.blend.xz','wb',preset=6) as out:out.write(f.read())
(OUT/'realism-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
bpy.ops.render.render(write_still=True)
# Dedicated hero view is inspected independently from the overview.
for r in roots:
    if r!=car:
        for ob in r.children_recursive:ob.hide_render=True
car.location=(0,0,0);car.rotation_euler.z=0
camera.location=(3.1,-3.3,2.1);camera.rotation_euler=(Vector((0,0,.32))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=2.8
scene.render.resolution_x=1000;scene.render.resolution_y=700;scene.render.filepath=str(OUT/'realism-car-preview.png');bpy.ops.render.render(write_still=True)
print('REALISM_COMPLETE',json.dumps(metrics))
