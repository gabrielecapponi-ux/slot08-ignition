import math
from mathutils import Vector
sc=bpy.context.scene
ceramic=bpy.data.materials['MAT_ceramic'];ink=bpy.data.materials['MAT_graphite'];blue=bpy.data.materials['MAT_cobalt'];alloy=bpy.data.materials['MAT_brushed_alloy'];orange=bpy.data.materials['MAT_signal_orange']
def box(name,loc,dim,mat,bevel=.002):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:
  b=o.modifiers.new('Machined corners','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Panel normals','WEIGHTED_NORMAL')
 return o
def cyl(name,loc,radius,depth,mat,rotation=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=radius,depth=depth,location=loc,rotation=rotation);o=bpy.context.object;o.name=name;o.data.materials.append(mat)
 b=o.modifiers.new('Turned lip','BEVEL');b.width=.0008;b.segments=2
 for p in o.data.polygons:p.use_smooth=True
 o.modifiers.new('Turned normals','WEIGHTED_NORMAL')
 return o
for z in [.55,.62,.69,.76,.83]:box('PRP_drawer_face',(-.50,.261,z+.033),(.303,.008,.060),blue,.003)
box('PRP_test_supply',(-.18,.27,.546),(.15,.10,.092),ceramic,.008)
box('PRP_supply_face',(-.18,.215,.548),(.131,.010,.068),alloy,.003)
box('PRP_voltage_display',(-.207,.207,.560),(.060,.004,.025),ink,.002)
for x in [-.148,-.123]:cyl('PRP_supply_dial',(x,.200,.55),.008,.012,ink,(math.pi/2,0,0))
for i in range(3):
 x=-.25+i*.025
 cyl('PRP_precision_shaft',(x,.065,.504),.0025,.10,alloy,(math.pi/2,0,.13*i))
 cyl('PRP_precision_handle',(x,.137,.508),.007,.043,orange if i==1 else ink,(math.pi/2,0,.13*i))
 for z in [0,.01,.02]:cyl('PRP_handle_ridge',(x,.121+z,.508),.0078,.002,alloy,(math.pi/2,0,.13*i))
box('PRP_parts_tray',(-.35,.17,.506),(.11,.10,.012),ink,.004)
for x,y in [(-.38,.15),(-.35,.17),(-.32,.19)]:
 cyl('PRP_precision_bearing',(x,y,.516),.009,.008,alloy)
 cyl('PRP_bearing_core',(x,y,.5205),.004,.001,ink)
sc.render.resolution_x=960;sc.render.resolution_y=540
sc.render.image_settings.media_type='IMAGE';sc.render.image_settings.file_format='PNG'
t=artifacts.file(name='paddock-detail.png',media_type='image/png');sc.render.filepath=str(t.path);bpy.ops.render.render(write_still=True);t.publish()
result={'objects':len(sc.objects),'heroSpaceClear':{'x':[0,.34],'y':[-.09,.09],'surfaceZ':.50},'materialCount':len(bpy.data.materials),'cameraUnchanged':list(sc.camera.location)}
