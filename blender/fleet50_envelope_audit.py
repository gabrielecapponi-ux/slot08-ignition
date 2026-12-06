"""Read-only per-component source/LOD envelope proof; no asset mutations."""
import bpy,json,sys
from pathlib import Path
from mathutils import Vector
stage=Path('/tmp/slot08-fleet50-final');records=[]
def bounds(objects):
 points=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
 return [[min(p[k]for p in points)for k in range(3)],[max(p[k]for p in points)for k in range(3)]]
for i in range(9):
 bpy.ops.wm.open_mainfile(filepath=str(stage/'fleet50'/f'fleet-{i}-source.blend'));bpy.context.view_layer.update()
 original={o.name:bounds([o])for o in bpy.data.objects['CAR_GT'].children_recursive if o.type=='MESH'}
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(stage/'mobile-fleet'/f'fleet-{i}.glb'));bpy.context.view_layer.update();groups={}
 for o in bpy.data.objects['CAR_GT'].children_recursive:
  if o.type!='MESH':continue
  name=o.name if o.name in original else o.parent.name
  assert name in original,(i,name,'unmatched component')
  groups.setdefault(name,[]).append(o)
 checked=[]
 for name,objects in groups.items():
  src=original[name];dst=bounds(objects);error=max([0]+[max(src[0][k]-dst[0][k],dst[1][k]-src[1][k])for k in range(3)])
  assert error<=.00052,(i,name,error)
  checked.append({'component':name,'sourceBoundsBlender':src,'mobileBoundsBlender':dst,'maximumOutwardDeviationMetres':error})
 records.append({'chassis':i,'components':checked,'maximumOutwardDeviationMetres':max(r['maximumOutwardDeviationMetres']for r in checked)})
 print('FLEET50_COMPONENT_ENVELOPE',i,len(checked),records[-1]['maximumOutwardDeviationMetres'],flush=True)
root=Path(__file__).resolve().parents[1]
(root/'docs/fleet50-mobile-envelope-audit.json').write_text(json.dumps({'method':'All position vertices of every exported mobile component compared with its editable original-source bounds, including internal and carbon parts; 0.5mm decimation envelope plus10um rounding. No render visibility filtering.','cars':records},indent=2)+'\n')
