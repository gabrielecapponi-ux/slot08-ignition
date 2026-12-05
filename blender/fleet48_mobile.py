"""Preserve nine fleet48 silhouettes and factory printing at mobile distance.
blender -b -t 3 -P blender/fleet48_mobile.py -- input_directory
"""
import bpy,gzip,json,sys,tempfile,math,hashlib
from pathlib import Path
from mathutils import Vector
source=Path(sys.argv[sys.argv.index('--')+1]);out=source/'mobile-fleet';out.mkdir(exist_ok=True);records=[]
for i in range(9):
 bpy.ops.wm.read_factory_settings(use_empty=True);path=source/f'fleet-{i}.glb';bpy.ops.import_scene.gltf(filepath=str(path),merge_vertices=True)
 root=bpy.data.objects.get('CAR_GT');assert root
 for o in root.children_recursive:
  if o.type!='MESH' or len(o.data.polygons)<48:continue
  name=o.name.lower()
  if 'factory_livery' in name:continue
  ratio=.58 if any(k in name for k in ('body','roof','glazing','flying_buttress','targa','wing')) else .50 if 'tyre' in name or any(k in name for k in ('alloy_bead','alloy_barrel','alloy_disc','alloy_hub','wheel_spoke')) else .10
  lower=[min(v.co[k] for v in o.data.vertices) for k in range(3)]
  upper=[max(v.co[k] for v in o.data.vertices) for k in range(3)]
  mod=o.modifiers.new('Mobile48 preserve silhouette','DECIMATE');mod.ratio=ratio
  bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
  # Quadric collapse may extrapolate a skinny fin past its authored envelope.
  # Keep simplified detail inside that component's original bounds.
  for v in o.data.vertices:
   for k in range(3):v.co[k]=max(lower[k],min(upper[k],v.co[k]))
 with tempfile.NamedTemporaryFile(suffix='.glb') as temp:
  bpy.ops.export_scene.gltf(filepath=temp.name,export_format='GLB',export_apply=True,export_extras=True,export_animations=False)
  raw=Path(temp.name).read_bytes();compressed=gzip.compress(raw,mtime=0);(out/f'fleet-{i}.glb.gz').write_bytes(compressed)
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=temp.name)
  car=bpy.data.objects.get('CAR_GT');assert car and bpy.data.objects.get('GT_body')
  allpos=[o.matrix_world@Vector(v) for o in car.children_recursive if o.type=='MESH' for v in o.bound_box]
  assert all(math.isfinite(n) for v in allpos for n in v)
  assert car.get('fleetRevision')==48
  tri=0;buf=0
  for o in car.children_recursive:
   if o.type=='MESH':o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);buf+=len(o.data.vertices)*24+len(o.data.loop_triangles)*6
  records.append({'chassis':i,'rawBytes':len(raw),'gzipBytes':len(compressed),'triangles':tri,'estimatedUniqueGeometryBytes':buf,'sourceSHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'mobileSHA256':hashlib.sha256(compressed).hexdigest(),'bounds':[[min(p[k] for p in allpos) for k in range(3)],[max(p[k] for p in allpos) for k in range(3)]]})
print('MOBILE48_TOTAL',sum(r['gzipBytes'] for r in records),flush=True)
assert sum(r['gzipBytes'] for r in records)<2.5*1024*1024,'mobile fleet gzip budget'
(out/'fleet48-manifest.json').write_text(json.dumps({'generator':'blender/fleet48_mobile.py','silhouetteRatio':.58,'liveryReduction':False,'totalGzipBytes':sum(r['gzipBytes'] for r in records),'cars':records},indent=2)+'\n')
