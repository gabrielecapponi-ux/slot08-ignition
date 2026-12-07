"""Six meaningful replacements per system and six actual tyre tread meshes.
Uses the project's original modelling primitives; no external mesh downloads.
Blender -b -t2 -P blender/workshop51.py. Reimport checked after export.
"""
from pathlib import Path
BASE=Path(__file__).with_name('workshop49.py')
source=BASE.read_text().split('parts=[fn(k)')[0]
exec(compile(source,str(BASE),'exec'))
OUT=ROOT/'assets/workshop51';OUT.mkdir(exist_ok=True)
# Brighter machined metal, unmistakable copper and coloured insulated leads.
M['copper'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.23
M['blue51']=material('W51 blue silicone insulation','146aff',0,.38)
M['red51']=material('W51 red silicone insulation','ef3925',0,.38)
M['label51']=material('W51 ceramic identification plate','ece9da',0,.50)
STAGES=[0,5,10,15,20,25,30];kinds=['motor','grip','brake','brush','gearing','diffuser'];roots=[]
for kind in kinds:
 for stage,level in enumerate(STAGES):
  r=hardware(kind,level);r['workshopRevision']=51;r['replacementStage']=stage;r['level']=level;m=Mesh()
  if kind=='motor':
   x=-.048;z=.018
   # Actual flexible leads curve off the rear bell; separate insulation/contact.
   for side,wire in [(-1,'blue51'),(1,'red51')]:
    pts=[(x+.032,side*.010,z),(x+.042,side*.014,z+.006),(x+.048,side*.020,z+.007),(x+.054,side*.022,z+.005)]
    for a,b in zip(pts,pts[1:]):m.tube(a,b,.0011,wire,8,inner=0)
    m.tube(pts[-1],(x+.059,side*.022,z+.005),.00065,'copper',8,inner=0)
   if stage in [0,1,2,3,5]:
    m.box((x,0,.035 if stage!=3 else .030),(.017,.010,.0005),'label51',.001)
    for j in range(stage+1):m.box((x-.006+j*.002,0,.0354 if stage!=3 else .0304),(.0008,.006,.0003),'dark')
  elif kind=='brake':
   for side,wire in [(-1,'blue51'),(1,'red51')]:
    m.tube((.054,side*.012,.013),(.066,side*.019,.016),.0009,wire,8,inner=0)
    m.tube((.066,side*.019,.016),(.073,side*.020,.012),.0009,wire,8,inner=0)
  elif kind=='grip':
   for side in [-1,1]:m.box((.004,side*.032,.007),(.009,.005,.0008),'red51' if stage%2 else 'blue51',.0005)
  elif kind=='gearing':
   m.cylinder((-.091,.031,.033),.0025,.002,'red51' if stage%2 else 'blue51','Y',16)
  elif kind=='brush':
   for side in [-1,1]:m.box((.091,side*.012,.006),(.006,.007,.001),'blue51' if stage<4 else 'red51',.0005)
  else:
   for side in [-1,1]:m.box((-.088,side*.028,.011),(.009,.004,.001),'alloy',.001)
  if m.v:m.finish(r,r.name+' manufactured details51')
  roots.append(r)
# One moulded tyre per compound; channels are recessed geometry, not painted lines.
for tyre in range(6):
 r=root('PART_tyres_'+str(tyre));r['workshopRevision']=51;r['compound']=tyre;m=Mesh();segments=96;across=20
 rubber='rubber51_'+str(tyre);M[rubber]=material('W51 tyre compound '+str(tyre),['242527','17191b','41444a','282a2d','202326','191c20'][tyre],0,[.72,.83,.53,.70,.76,.79][tyre])
 # Closed rounded casing around the axial section. Positive Z in Blender.
 profile=[(-.013,.023),(-.014,.026),(-.013,.0295),(-.0115,.032),(-.009,.033)]
 profile += [(-.009+i*.018/across,.033) for i in range(1,across)]
 profile += [(.009,.033),(.0115,.032),(.013,.0295),(.014,.026),(.013,.023),(-.013,.023)]
 for y,rad in profile:
  for j in range(segments):
   a=j*TAU/segments;rr=rad
   if rad>=.0329:
    if tyre==0:rr-=.0010*max(math.exp(-((y-.005)/.0007)**2),math.exp(-((y+.005)/.0007)**2))
    if tyre==3:rr-=.0011*max(math.exp(-((y-d)/.0007)**2) for d in [-.006,0,.006])
    if tyre==4:
     groove=(a*20-abs(y)*160)%TAU;rr-=.00135*(max(0,1-abs(groove-math.pi)/.48))
    if tyre==5:
     groove=(a*24+(1 if y>0 else -1)*.34)%TAU;rr-=.0017*max(max(0,1-abs(groove-math.pi)/.60),math.exp(-((abs(y)-.0047)/.0009)**2))
   m.v.append((rr*math.cos(a),y,rr*math.sin(a)))
 for k in range(len(profile)-1):
  for j in range(segments):i=k*segments+j;q=k*segments+(j+1)%segments;m.face((i,q,q+segments,i+segments),rubber,True)
 m.finish(r);roots.append(r)
records=[]
bpy.context.view_layer.update()
for obj in roots:
 meshes=[o for o in obj.children_recursive if o.type=='MESH'];points=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
 for o in meshes:o.data.calc_loop_triangles()
 records.append({'name':obj.name,'triangles':sum(len(o.data.loop_triangles) for o in meshes),'bounds':[[min(p[i] for p in points) for i in range(3)],[max(p[i] for p in points) for i in range(3)]],'architecture':obj.get('architecture'),'stage':obj.get('replacementStage'),'compound':obj.get('compound')})
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'workshop51.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'parts.glb'),export_format='GLB',export_animations=False,export_extras=True,export_yup=True,export_apply=True)
data=(OUT/'parts.glb').read_bytes();packed=gzip.compress(data,compresslevel=9,mtime=0);(OUT/'parts.glb.gz').write_bytes(packed)
expected={r.name for r in roots};bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'parts.glb'));found={o.name for o in bpy.context.scene.objects if o.parent is None};assert found==expected
(OUT/'manifest.json').write_text(json.dumps({'version':51,'blender':bpy.app.version_string,'rootCount':len(expected),'reimportVerified':True,'rawBytes':len(data),'gzipBytes':len(packed),'sha256':hashlib.sha256(packed).hexdigest(),'variants':records},indent=2)+'\n')
(OUT/'parts.glb').unlink();print('WORKSHOP51_READY',len(expected),len(packed),flush=True)
