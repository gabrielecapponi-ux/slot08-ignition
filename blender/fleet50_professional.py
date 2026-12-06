"""Professional-base GT50 evaluation, uniformly scaled and reworked in Blender.
Ferrari 458 Italia by vicent091036, distributed in Three.js r180.
Three.js media-license record lists CC BY4.0; original Sketchfab record currently404.
Evaluation staging only; not promoted until source/license/visual gates are accepted.
"""
import bpy,math,json,hashlib,sys
from pathlib import Path
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet50_common import join_semantic
SOURCE=Path('/tmp/slot08-fleet50-reference/ferrari.glb');OUT=Path('/tmp/slot08-fleet50-professional');OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(SOURCE));bpy.context.view_layer.update()
front=sum(bpy.data.objects[n].matrix_world.translation.y for n in ['wheel_fl','wheel_fr'])/2
rear=sum(bpy.data.objects[n].matrix_world.translation.y for n in ['wheel_rl','wheel_rr'])/2
scale=.187/(front-rear);shift=.096-front*scale
transform=Matrix.Translation((shift,0,0))@Matrix.Rotation(-math.pi/2,4,'Z')@Matrix.Scale(scale,4)
meshObjects=[o for o in bpy.data.objects if o.type=='MESH'];sourceData=[]
for o in meshObjects:
 matrix=transform@o.matrix_world;normalMatrix=matrix.to_3x3().inverted().transposed();points=[matrix@v.co for v in o.data.vertices]
 faces=[tuple(p.vertices)for p in o.data.polygons];normals=[(normalMatrix@n.vector).normalized()for n in o.data.corner_normals]
 # The distributed Ferrari explicitly stores both coincident sides, with opposite
 # normals. The source front surface comes first; remove its reverse duplicate
 # before any collapse or normal transfer, preserving the original corner field.
 seen={};scores={};uniqueFaces=[];uniqueNormals=[];cursor=0
 for face in faces:
  key=tuple(sorted(tuple(round(v,8)for v in points[i])for i in face))
  corner=normals[cursor:cursor+len(face)];center=sum((points[i]for i in face),Vector())/len(face);outward=center-Vector((.005,0,.055 if o.name=='glass'else.027));score=sum((n for n in corner),Vector()).dot(outward)
  if key not in seen:
   seen[key]=len(uniqueFaces);scores[key]=score;uniqueFaces.append(face);uniqueNormals.extend(corner)
  elif o.name in ['body','glass']and score>scores[key]:
   # Select the outward side, not arbitrary source order, for decal projection.
   index=seen[key];uniqueFaces[index]=face;uniqueNormals[index*3:index*3+3]=corner;scores[key]=score
  cursor+=len(face)
 print('FERRARI_SINGLE_SURFACE',o.name,len(faces),len(uniqueFaces),flush=True)
 sourceData.append((o.name,points,uniqueFaces,uniqueNormals,list(o.data.materials)))
for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
root=bpy.data.objects.new('CAR_GT',None);bpy.context.collection.objects.link(root);root['fleetRevision']=50;root['sourceAuthor']='vicent091036';root['sourceModel']='Ferrari 458 Italia';root['prototypeOnly']=True;root['uniformScale']=scale
names={'body':'GT_body','glass':'GT_glazing','trim':'GT_roof_seal','lights_red':'GT_tail_signature','brakes':'GT_taillight','lights':'GT_headlight_lens','leds':'GT_LED_signature','metal':'GT_body_trim','plastic_gray':'GT_body_lower_trim','leather':'GT_seat','interior_light':'GT_dashboard','grills':'GT_recessed_grille','chrome':'GT_headlight_reflector','carpet':'GT_cockpit_floor','carbon_fibre_trim':'GT_body_carbon_trim','carbon fibre':'GT_chassis_pan','interior_dark':'GT_cockpit_tub','blue':'GT_details_blue','wipers':'GT_wiper','yellow_trim':'GT_factory_badges'}
matnames={'Body_Color':'MAT_lime_enamel','Glass_Gray':'MAT_smoked_glass','Tires':'MAT_vulcanized_rubber','metal_gray':'MAT_forged_aluminium','metal_chrome':'MAT_optical_reflector','Taillight_Glass':'MAT_tail_lens','Projector_Glass':'MAT_optical_lens','Turn_Signal_LED':'MAT_headlamp','Carbon_Fiber':'MAT_carbon','Leather':'MAT_seat','Leather_red':'MAT_coral_marking'}
for m in list(bpy.data.materials):
 old=m.name;m.name=matnames.get(old,'MAT_'+old);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 if old=='Body_Color':
  p.inputs['Base Color'].default_value=(.028,.13,.43,1);p.inputs['Metallic'].default_value=.08;p.inputs['Roughness'].default_value=.24;p.inputs['Coat Weight'].default_value=.92;p.inputs['Coat Roughness'].default_value=.11
 elif old=='Glass_Gray':
  p.inputs['Base Color'].default_value=(.018,.030,.041,1);p.inputs['Metallic'].default_value=.08;p.inputs['Roughness'].default_value=.14;p.inputs['Alpha'].default_value=.72;p.inputs['Coat Weight'].default_value=1;m.surface_render_method='BLENDED'
 elif old=='Tires':p.inputs['Base Color'].default_value=(.014,.016,.018,1);p.inputs['Roughness'].default_value=.76;p.inputs['Metallic'].default_value=0
 elif old in ['metal_gray','metal_chrome']:
  p.inputs['Base Color'].default_value=(.45,.49,.52,1);p.inputs['Metallic'].default_value=.9;p.inputs['Roughness'].default_value=.25 if old=='metal_gray'else.16
 elif old=='Taillight_Glass':p.inputs['Base Color'].default_value=(.50,.008,.012,1);p.inputs['Roughness'].default_value=.18;p.inputs['Coat Weight'].default_value=.8
 elif old=='Projector_Glass':p.inputs['Base Color'].default_value=(.13,.20,.27,1);p.inputs['Roughness'].default_value=.11;p.inputs['Coat Weight'].default_value=.9
 elif old=='Turn_Signal_LED':p.inputs['Base Color'].default_value=(.78,.86,.92,1);p.inputs['Emission Color'].default_value=(.78,.86,.92,1);p.inputs['Emission Strength'].default_value=.15
 else:p.inputs['Roughness'].default_value=max(.3,p.inputs['Roughness'].default_value)
def mesh(name,points,faces,normals,mats):
 m=bpy.data.meshes.new(name);m.from_pydata(points,[],faces);m.update()
 for p in m.polygons:p.use_smooth=True
 m.normals_split_custom_set(normals)
 for mat in mats:m.materials.append(mat)
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.parent=root;return o
for name,points,faces,normals,mats in sourceData:
 base=name.split('.')[0]
 new=names.get(base,'GT_'+base)
 if base=='tire':new='GT_tyre'
 elif base=='wheel':new='GT_alloy_barrel'
 elif base.startswith('rim_'):new='GT_wheel_spoke'
 elif base=='centre':new='GT_alloy_hub'
 elif base=='brake':new='GT_alloy_disc'
 elif base=='nuts':new='GT_alloy_stud'
 if base!='tire':
  fixed=[]
  for mat in mats:
   if mat.name=='MAT_vulcanized_rubber':
    trim=bpy.data.materials.get('MAT_rubber_trim')
    if trim is None:trim=mat.copy();trim.name='MAT_rubber_trim'
    fixed.append(trim)
   else:fixed.append(mat)
  mats=fixed
 if base=='body':
  groups={False:([],[]),True:([],[])};offset=0
  for face in faces:
   roof=all(points[i].z>.075 and abs(points[i].y)<.050 for i in face)
   f,n=groups[roof];f.append(face);n.extend(normals[offset:offset+len(face)]);offset+=len(face)
  for roof,(f,n)in groups.items():
   if f:mesh('GT_roof'if roof else'GT_body',points,f,n,mats)
 else:mesh(new,points,faces,normals,mats)
bpy.context.view_layer.update()
join_semantic(root)
# Save editable, transformed scene and export plain GLB: no Draco requirement at runtime.
master=OUT/'fleet50';master.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(master/'fleet-0-master.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'fleet-0.glb'),export_format='GLB',export_extras=True,export_animations=False)
metrics={'sourceSHA256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'uniformScale':scale,'xShift':shift,'sourceWheelbase':front-rear,'targetWheelbase':.187,'author':'vicent091036','model':'Ferrari 458 Italia','distribution':'https://github.com/mrdoob/three.js/tree/r180/examples/models/gltf','licenseRecord':'https://github.com/mrdoob/three.js/issues/23089','licenseRecordLabel':'CC-BY4.0; original model listing is currently404','triangles':sum(len(o.data.loop_triangles)for o in root.children_recursive if o.type=='MESH')}
(OUT/'evaluation.json').write_text(json.dumps(metrics,indent=2))
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'fleet-0.glb'));assert bpy.data.objects.get('CAR_GT');assert bpy.data.objects.get('GT_body');assert bpy.data.objects.get('GT_roof');print('PROFESSIONAL50_REIMPORT_OK',flush=True)
