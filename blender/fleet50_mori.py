"""Yasutoshi Mori SportsCar (CC BY4.0) Blender adaptation study.
Preserves professional exterior topology, omits hidden source mechanical rigs,
rebuilds runtime material contracts and subdivides the authored control surfaces.
"""
import bpy,math,json,hashlib,sys
from pathlib import Path
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet50_common import join_semantic
SOURCE=Path('/tmp/slot08-fleet50-reference/MoriSports.fbx');OUT=Path('/tmp/slot08-fleet50-mori');OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=str(SOURCE));bpy.context.view_layer.update()
front=bpy.data.objects['polySurface321'].matrix_world.translation.y;rear=bpy.data.objects['polySurface321.001'].matrix_world.translation.y
scale=.187/(rear-front);shift=.096+front*scale
transform=Matrix.Translation((shift,0,0))@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Scale(scale,4)
meshObjects=[o for o in bpy.data.objects if o.type=='MESH'];sourceData=[]
for o in meshObjects:
 parents=[];p=o
 while p:parents.append(p.name.split('.')[0]);p=p.parent
 if o.hide_viewport or any(p in ['Sus','Engine','TransMission','InnerShell','InnerShellRoof','Chassis','LogoSide','Logo3','Logo4','LogoNose']for p in parents):continue
 pts=[o.matrix_world@v.co for v in o.data.vertices]
 if not pts or any(abs(v.x)>.0125 or abs(v.y)>.026 or v.z<-.001 or v.z>.014 for v in pts):continue
 oldMats=[m.name for m in o.data.materials]
 # Original FBX is the low-poly subdivision cage. Evaluate the intended smooth skin.
 if any(m in ['BodyMat_phong','BodyMat_BK_phong','WindowGlassMat_phong','GlassMat_phong']for m in oldMats):
  bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Original smooth control surface','SUBSURF');mod.levels=2;mod.render_levels=2;bpy.ops.object.modifier_apply(modifier=mod.name)
 matrix=transform@o.matrix_world;normalMatrix=matrix.to_3x3().inverted().transposed();points=[matrix@v.co for v in o.data.vertices]
 faces=[tuple(p.vertices)for p in o.data.polygons];normals=[(normalMatrix@n.vector).normalized()for n in o.data.corner_normals]
 sourceData.append((o.name,points,faces,normals,oldMats,[p.material_index for p in o.data.polygons],parents))
for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
for m in list(bpy.data.materials):bpy.data.materials.remove(m)
root=bpy.data.objects.new('CAR_GT',None);bpy.context.collection.objects.link(root);root['fleetRevision']=50;root['sourceAuthor']='Yasutoshi Mori';root['sourceModel']='SportsCar';root['prototypeOnly']=True;root['uniformScale']=scale
materials={}
def mat(name,c,rough=.4,metal=0,coat=0,alpha=1):
 if name in materials:return materials[name]
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.11;p.inputs['Alpha'].default_value=alpha
 if alpha<1:m.surface_render_method='BLENDED'
 materials[name]=m;return m
def material(old,wheel=False):
 if old=='BodyMat_phong':return mat('MAT_lime_enamel',(.028,.13,.43),.24,.08,.92)
 if old in ['BodyMat_BK_phong','BodyGlossBlackMat_phong','CarbonBlack_phong']:return mat('MAT_carbon',(.015,.021,.029),.29,.1,.7)
 if old=='WindowGlassMat_phong':return mat('MAT_smoked_glass',(.021,.036,.048),.17,.08,.92,.72)
 if old=='TireMat_phong'and wheel:return mat('MAT_vulcanized_rubber',(.014,.016,.018),.76)
 if old in ['Wheel2Mat_phong','WheelHubColor_phong','BrakeRotarSilver_phong','LightReflecMat_phong','LightSilverMat_phong','BoltSilver_phong']:return mat('MAT_rotor_steel'if old=='BrakeRotarSilver_phong'else'MAT_forged_aluminium',(.48,.50,.53),.25,.9)
 if old in ['StopLightRed_Mat_phong','StopLightCover_Mat_phong']:return mat('MAT_tail_lens',(.5,.008,.012),.18,0,.8)
 if old in ['GlassMat_phong','HeadlightLens_phong','HeadLight_LED_phong']:return mat('MAT_optical_lens',(.45,.56,.63),.14,.2,.9)
 if old=='MirrorMat_phong':return mat('MAT_mirror',(.5,.5,.5),.09,1)
 if old=='SeatColor_phong':return mat('MAT_seat',(.052,.065,.09),.65)
 return mat('MAT_cockpit'if old.startswith('Interior')else'MAT_rubber_trim',(.025,.028,.034),.56,.04)
for name,points,faces,normals,mats,indices,parents in sourceData:
 wheel='Wheels'in parents
 if 'TireMat_phong'in mats and wheel:new='GT_tyre'
 elif 'Wheel2Mat_phong'in mats or 'WheelHubColor_phong'in mats:new='GT_wheel_spoke'
 elif 'BrakeRotarSilver_phong'in mats:new='GT_alloy_disc'
 elif 'WindowGlassMat_phong'in mats:new='GT_glazing'
 elif any(x in ['GlassMat_phong','HeadlightLens_phong','HeadLight_LED_phong']for x in mats):new='GT_headlight_lens'
 elif any(x in ['StopLightRed_Mat_phong','StopLightCover_Mat_phong']for x in mats):new='GT_tail_signature'
 elif 'BodyMat_phong'in mats:new='GT_body'
 elif 'Room'in parents or 'Seat'in parents or 'Seat1'in parents:new='GT_cockpit'
 elif 'Tires'in parents or 'Tires2'in parents:new='GT_alloy_detail'
 else:new='GT_'+parents[1]
 m=bpy.data.meshes.new(new);m.from_pydata(points,[],faces);m.update()
 for p,idx in zip(m.polygons,indices):p.use_smooth=True;p.material_index=idx
 m.normals_split_custom_set(normals)
 for old in mats:m.materials.append(material(old,wheel))
 o=bpy.data.objects.new(new,m);bpy.context.collection.objects.link(o);o.parent=root;o['originalComponent']=name
for img in list(bpy.data.images):bpy.data.images.remove(img)
join_semantic(root);bpy.context.view_layer.update();master=OUT/'fleet50';master.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(master/'fleet-0-master.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'fleet-0.glb'),export_format='GLB',export_extras=True,export_animations=False)
metrics={'sourceSHA256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'uniformScale':scale,'xShift':shift,'targetWheelbase':.187,'license':'CC-BY-4.0','source':'https://github.com/MirageYM/3DModels/tree/master/SportsCar','author':'Yasutoshi Mori'}
(OUT/'evaluation.json').write_text(json.dumps(metrics,indent=2))
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'fleet-0.glb'));assert bpy.data.objects.get('CAR_GT');assert bpy.data.objects.get('GT_body');assert bpy.data.objects.get('GT_tyre');print('MORI50_REIMPORT_OK',flush=True)
