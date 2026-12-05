import math
from mathutils import Vector
sc=bpy.context.scene
def rgb(v):
 return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)
def mat(name,color,rough=.4,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb(color),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
ceramic=mat('MAT_ceramic',(.92,.95,.96),.27)
ink=mat('MAT_graphite',(.12,.17,.2),.36,.3)
blue=mat('MAT_cobalt',(.07,.37,.84),.24,.15)
alloy=mat('MAT_brushed_alloy',(.68,.72,.76),.3,.82)
orange=mat('MAT_signal_orange',(.96,.28,.12),.3,.12)
def box(name,loc,dim,material,bevel=.004):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(material)
 if bevel:
  b=o.modifiers.new('Manufactured edge radius','BEVEL');b.width=bevel;b.segments=3
  n=o.modifiers.new('Corner normals','WEIGHTED_NORMAL')
 return o
box('ENV_bench',(0,0,.4825),(1.6,1,.035),ceramic,.008)
box('ENV_front_lip',(0,-.496,.47),(1.6,.01,.024),alloy,.002)
box('ENV_wall',(0,.72,1.1),(3,.06,2.2),ceramic,.002)
box('ENV_floor',(0,0,-.025),(4,4,.05),ink,.002)
for x in [-.67,.67]:
 for y in [-.32,.32]:box('ENV_bench_leg',(x,y,.23),(.04,.04,.46),alloy,.004)
box('PRP_tool_chest',(-.50,.38,.72),(.33,.22,.44),blue,.012)
for z in [.55,.62,.69,.76,.83]:
 box('PRP_drawer_seam',(-.50,.265,z),(.30,.004,.006),ink,.001)
 box('PRP_drawer_pull',(-.50,.252,z+.025),(.18,.014,.009),alloy,.003)
box('PRP_case_back',(.48,.42,.76),(.35,.03,.52),ink,.007)
for x in [.30,.66]:box('PRP_case_stile',(x,.35,.76),(.018,.19,.52),alloy,.003)
for z in [.51,.69,.91]:box('PRP_case_shelf',(.48,.34,z),(.35,.22,.012),ceramic,.002)
box('PRP_panel_inlay',(.04,.683,.82),(.45,.014,.035),orange,.004)
cam_data=bpy.data.cameras.new('CAM_delivery');cam=bpy.data.objects.new('CAM_delivery',cam_data);sc.collection.objects.link(cam);cam.location=(.72,-1.05,.82);target=Vector((0,0,.55));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=60;cam.data.sensor_width=36;sc.camera=cam
for name,kind,loc,power,color,radius in [('LGT_key','POINT',(-.55,-.32,1.65),230,(1,.96,.91),.55),('LGT_fill','POINT',(.7,-.12,1.2),65,(.84,.92,1),.42),('LGT_rim','POINT',(.1,.55,1.35),95,(1,1,1),.28)]:
 d=bpy.data.lights.new(name,kind);d.energy=power;d.color=color;d.shadow_soft_size=radius;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=loc
sc.world=bpy.data.worlds.new('Studio ambient');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.86,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.22
sc.render.engine='BLENDER_EEVEE';sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.image_settings.media_type='IMAGE';sc.render.image_settings.file_format='PNG'
t=artifacts.file(name='paddock-blockout.png',media_type='image/png');sc.render.filepath=str(t.path);bpy.ops.render.render(write_still=True);t.publish()
result={'objects':len(sc.objects),'camera':list(cam.location),'lens':cam.data.lens,'benchTop':.50,'heroTarget':[.16,0,.5]}
