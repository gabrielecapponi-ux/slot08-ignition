"""CarConcept CC-BY4.0 adaptation study: neutral wheels, uniformly scaled slot shell.
All original texture maps are intentionally removed, including excluded Khronos logos.
Original surfaces and split normals are retained; new physical materials are authored here.
"""
import bpy,math,json,hashlib,sys
from pathlib import Path
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet50_common import join_semantic
SOURCE=Path('/tmp/slot08-fleet50-reference/CarConcept.glb');OUT=Path('/tmp/slot08-fleet50-concept');OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(SOURCE));bpy.context.view_layer.update()
for n in ['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR']:
 o=bpy.data.objects[n];o.rotation_quaternion=(1,0,0,0)
bpy.context.view_layer.update()
front=sum(bpy.data.objects[n].matrix_world.translation.y for n in ['WheelFrontL','WheelFrontR'])/2
rear=sum(bpy.data.objects[n].matrix_world.translation.y for n in ['WheelRearL','WheelRearR'])/2
scale=.187/(rear-front);shift=.096+front*scale
transform=Matrix.Translation((shift,0,0))@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Scale(scale,4)
meshObjects=[o for o in bpy.data.objects if o.type=='MESH'];sourceData=[]
for o in meshObjects:
 if o.name.startswith('License'):continue
 matrix=transform@o.matrix_world;normalMatrix=matrix.to_3x3().inverted().transposed();points=[matrix@v.co for v in o.data.vertices]
 faces=[tuple(p.vertices)for p in o.data.polygons];normals=[(normalMatrix@n.vector).normalized()for n in o.data.corner_normals]
 sourceData.append((o.name,points,faces,normals,[m.name for m in o.data.materials],[p.material_index for p in o.data.polygons]))
for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
for m in list(bpy.data.materials):bpy.data.materials.remove(m)
root=bpy.data.objects.new('CAR_GT',None);bpy.context.collection.objects.link(root);root['fleetRevision']=50;root['sourceAuthor']='Eric Chadwick / Darmstadt Graphics Group GmbH';root['sourceModel']='CarConcept';root['prototypeOnly']=True;root['uniformScale']=scale
materials={}
def mat(name,c,rough=.4,metal=0,coat=0,alpha=1):
 if name in materials:return materials[name]
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.11;p.inputs['Alpha'].default_value=alpha
 if alpha<1:m.surface_render_method='BLENDED'
 materials[name]=m;return m
def material(old):
 if old.startswith('Paint 1'):return mat('MAT_lime_enamel',(.028,.13,.43),.24,.08,.92)
 if old.startswith('Paint 2'):return mat('MAT_carbon',(.015,.021,.029),.29,.1,.7)
 if old=='Glass':return mat('MAT_smoked_glass',(.021,.036,.048),.17,.08,.92,.72)
 if old in ['Tireside','Tiretread']:return mat('MAT_vulcanized_rubber',(.014,.016,.018),.76)
 if old in ['Rim1','Rim2','Disc']:return mat('MAT_forged_aluminium'if old!='Disc'else'MAT_rotor_steel',(.48,.50,.53),.25,.9)
 if old in ['Brakelight','Signallight']:return mat('MAT_tail_lens',(.5,.008,.012),.18,0,.8)
 if old=='Headlight':return mat('MAT_optical_lens',(.45,.56,.63),.14,.2,.9)
 if old=='Mirror':return mat('MAT_mirror',(.5,.5,.5),.09,1)
 if old=='Brake':return mat('MAT_coral_marking',(.46,.018,.009),.3,.15)
 return mat('MAT_cockpit'if old.startswith('Interior')or old in ['Dashboard','Floormat']else'MAT_rubber_trim',(.025,.028,.034),.56,.04)
for name,points,faces,normals,mats,indices in sourceData:
 if name=='BodyRoofPanel':new='GT_roof'
 elif name.startswith('Wheel') and 'Rim'in name:new='GT_wheel_spoke'
 elif 'BrakeDisc'in name:new='GT_alloy_disc'
 elif 'BrakePad'in name:new='GT_brake_caliper'
 elif any(x in ['Tireside','Tiretread']for x in mats):new='GT_tyre'
 elif name=='BodyHeadlights':new='GT_headlight_lens'
 elif 'Taillights'in name or 'Turnsignals'in name:new='GT_tail_signature'
 elif any(x=='Glass'for x in mats):new='GT_glazing'
 elif any(x.startswith('Paint 1')for x in mats):new='GT_body'
 else:new='GT_'+name
 m=bpy.data.meshes.new(new);m.from_pydata(points,[],faces);m.update()
 for p,idx in zip(m.polygons,indices):p.use_smooth=True;p.material_index=idx
 m.normals_split_custom_set(normals)
 for old in mats:m.materials.append(mat('MAT_seat',(.025,.028,.034),.56,.04)if name in ['InteriorSeatsColor1','InteriorSeatsColor2']else material('Paint 1 Carmine'if name=='BodyRoofPanel'else old))
 o=bpy.data.objects.new(new,m);bpy.context.collection.objects.link(o);o.parent=root;o['originalComponent']=name
# No embedded source maps/logos; all render materials are the new physical set.
for img in list(bpy.data.images):bpy.data.images.remove(img)
join_semantic(root);bpy.context.view_layer.update();master=OUT/'fleet50';master.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(master/'fleet-0-master.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'fleet-0.glb'),export_format='GLB',export_extras=True,export_animations=False)
metrics={'sourceSHA256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'uniformScale':scale,'xShift':shift,'targetWheelbase':.187,'license':'CC-BY-4.0','source':'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept','sourceTrademarksRemoved':True}
(OUT/'evaluation.json').write_text(json.dumps(metrics,indent=2))
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'fleet-0.glb'));assert bpy.data.objects.get('CAR_GT');assert bpy.data.objects.get('GT_body');assert bpy.data.objects.get('GT_roof');print('CONCEPT50_REIMPORT_OK',flush=True)
