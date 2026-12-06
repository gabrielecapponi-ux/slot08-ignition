"""Shared Blender-only export gates for the licensed, remeshed Slot08 fleet50."""
import bpy,re,json,gzip,hashlib
from mathutils import Vector

def join_semantic(root):
 groups={}
 for o in root.children_recursive:
  if o.type=='MESH':groups.setdefault(re.sub(r'\.\d+$','',o.name),[]).append(o)
 for name,objects in groups.items():
  if len(objects)>1:
   bpy.ops.object.select_all(action='DESELECT')
   for o in objects:o.select_set(True)
   bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();objects[0].name=name
  o=objects[0]
  # Remove vertices left orphaned by source material/component splits before simplification.
  old=o.data;used=sorted({i for p in old.polygons for i in p.vertices})
  if len(used)<len(old.vertices):
   # bmesh roundtripping encodes split normals against a different loop basis.
   # Explicit reconstruction preserves every source corner normal byte-for-byte.
   remap={oldid:i for i,oldid in enumerate(used)};normals=[n.vector.copy()for n in old.corner_normals]
   rebuilt=bpy.data.meshes.new(old.name+'_compact');rebuilt.from_pydata([old.vertices[i].co for i in used],[],[[remap[i]for i in p.vertices]for p in old.polygons]);rebuilt.update()
   for m in old.materials:rebuilt.materials.append(m)
   for a,b in zip(rebuilt.polygons,old.polygons):a.use_smooth=b.use_smooth;a.material_index=b.material_index
   rebuilt.normals_split_custom_set(normals);o.data=rebuilt
 return root

def triangles(root):
 total=0
 for o in root.children_recursive:
  if o.type=='MESH':o.data.calc_loop_triangles();total+=len(o.data.loop_triangles)
 return total

def optimize(root,compact=False):
 """Spend geometry on silhouette, remove dense hidden interiors and drilled rotor repetition."""
 references={};envelopes={}
 for o in list(root.children_recursive):
  if o.type!='MESH':continue
  if o.name.startswith(('GT_body','GT_roof','GT_glazing')):
   ref=o.copy();ref.data=o.data.copy();ref.parent=None;bpy.context.collection.objects.link(ref);ref.matrix_world=o.matrix_world.copy();ref.hide_render=True;references[o]=ref
  o.data.calc_loop_triangles();n=len(o.data.loop_triangles);name=o.name
  if compact and any(t in name.lower()for t in ['engine','dashboard','cockpit_floor','wiper'])and not(root.get('sourceModel')=='Ferrari 458 Italia'and('dashboard'in name.lower()or'cockpit_floor'in name.lower())):
   # These remain represented by the exterior cockpit tub or visible glazing.
   bpy.data.objects.remove(o,do_unlink=True);continue
  if compact:envelopes[o]=o.data.copy()
  if name=='GT_body':target=14000 if compact else (100000 if root.get('sourceModel')=='Ferrari 458 Italia'else 30000)
  elif name.startswith('GT_body'):target=(600 if root.get('sourceModel')=='Ferrari 458 Italia'else 250)if compact else 1200
  elif name.startswith('GT_roof')or name.startswith('GT_glazing'):target=(6000 if root.get('sourceModel')=='Ferrari 458 Italia'else 1800)if compact else 20000
  elif compact and root.get('sourceModel')=='Ferrari 458 Italia'and name in ['GT_seat','GT_dashboard','GT_cockpit_tub']:target=900
  elif name.startswith('GT_tyre'):target=2000 if compact else 7000
  elif name.startswith('GT_wheel_spoke')or name.startswith('GT_alloy_barrel'):target=2200 if compact else 7000
  elif name.startswith('GT_alloy_disc'):target=550 if compact else 1600
  else:target=250 if compact else 1000
  if n>target:
   bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Silhouette budget','DECIMATE');mod.ratio=target/n;mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
 # A final total budget handles sources with many small interior components.
 budget=(29500 if root.get('sourceModel')=='Ferrari 458 Italia'else 23800)if compact else (150000 if root.get('sourceModel')=='Ferrari 458 Italia'else 98000)
 total=triangles(root)
 if total>budget:
  reducible=[o for o in root.children_recursive if o.type=='MESH' and len(o.data.loop_triangles)>80]
  fixed=total-sum(len(o.data.loop_triangles)for o in reducible)
  ratio=max(.04,(budget-fixed)/max(1,total-fixed))
  for o in reducible:
   bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Total fleet budget','DECIMATE');mod.ratio=ratio;mod.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=mod.name)
 # Collapse decimation can extrapolate almost-coplanar cockpit/trim vertices
 # far beyond the source (a20mm spike was found in the Rally cockpit). Return
 # only genuine outliers to that component's original surface, not a bounding
 # box clamp. Keep the detailed normal-field transfer below independent.
 from mathutils.bvhtree import BVHTree
 for target,source in envelopes.items():
  lower=[min(v.co[k]for v in source.vertices)for k in range(3)]
  upper=[max(v.co[k]for v in source.vertices)for k in range(3)]
  outliers=[v for v in target.data.vertices if any(v.co[k]<lower[k]-.0005 or v.co[k]>upper[k]+.0005 for k in range(3))]
  if outliers:
   tree=BVHTree.FromPolygons([v.co.copy()for v in source.vertices],[list(p.vertices)for p in source.polygons])
   normals=[n.vector.copy()for n in target.data.corner_normals]
   for vertex in outliers:
    hit=tree.find_nearest(vertex.co)
    if hit[0]is not None:vertex.co=hit[0]
   target.data.update();target.data.normals_split_custom_set(normals)
   print('FLEET50_LOD_ENVELOPE_REPAIRED',target.name,len(outliers),flush=True)
  remaining=max((max(lower[k]-v.co[k],v.co[k]-upper[k])for v in target.data.vertices for k in range(3)),default=0)
  assert remaining<=.00050001,(target.name,'LOD vertex outside source envelope',remaining)
  bpy.data.meshes.remove(source)
 # Preserve original orientation when transferring the corner-normal field.
 # Generic nearest-face transfer can select the inner/back face of a thin shell.
 from mathutils.kdtree import KDTree
 from mathutils import Vector
 for target,reference in references.items():
  source=reference.data;unique={}
  for loop,normal in zip(source.loops,source.corner_normals):
   p=source.vertices[loop.vertex_index].co;n=normal.vector
   key=tuple(round(v,7)for v in p)+tuple(round(v,5)for v in n)
   if key not in unique:unique[key]=(p.copy(),n.copy())
  values=list(unique.values());tree=KDTree(len(values))
  for i,(p,n)in enumerate(values):tree.insert(p,i)
  tree.balance();original=[n.vector.copy()for n in target.data.corner_normals];transferred=[]
  # Unmodified full meshes keep their authored normals exactly.
  same=len(target.data.vertices)==len(source.vertices)and len(target.data.polygons)==len(source.polygons)
  if not same:
   for loop,n in zip(target.data.loops,original):
    p=target.data.vertices[loop.vertex_index].co;near=tree.find_n(p,12)
    candidates=[(values[i][1],d)for _,i,d in near if values[i][1].dot(n)>.35]
    if candidates:
     limit=candidates[0][1]*1.8+.000005;v=Vector((0,0,0));weight=0
     for sn,d in candidates:
      if d<=limit:
       w=1/max(.000001,d)**2;v+=sn*w;weight+=w
     transferred.append(v.normalized()if weight else n)
    else:transferred.append(n)
   target.data.normals_split_custom_set(transferred)
  mesh=reference.data;bpy.data.objects.remove(reference,do_unlink=True)
  if mesh.users==0:bpy.data.meshes.remove(mesh)
 return triangles(root)

def export_checked(root,path):
 path.parent.mkdir(parents=True,exist_ok=True)
 bpy.ops.object.select_all(action='DESELECT');root.select_set(True)
 for o in root.children_recursive:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_extras=True,export_animations=False)
 data=path.read_bytes();path.with_suffix(path.suffix+'.gz').write_bytes(gzip.compress(data,9,mtime=0))
 return {'bytes':len(data),'gzipBytes':len(path.with_suffix(path.suffix+'.gz').read_bytes()),'sha256':hashlib.sha256(data).hexdigest(),'triangles':triangles(root)}
