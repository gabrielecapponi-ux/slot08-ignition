"""Measured staging export of professional fleet50 models; no published mutation.
Runs after the three import/adaptation scripts. Full masters precede simplification.
"""
import bpy,sys,json,math,gzip
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent));from fleet50_common import join_semantic,optimize,export_checked,triangles
OUT=Path('/tmp/slot08-fleet50-final');OUT.mkdir(exist_ok=True)
plans=[(0,'concept'),(1,'concept'),(2,'prototype'),(3,'mori'),(4,'professional'),(5,'concept'),(6,'professional'),(7,'prototype'),(8,'mori')]
if '--'in sys.argv:
 ids=list(map(int,sys.argv[sys.argv.index('--')+1:]));plans=[p for p in plans if p[0]in ids]
report=[]
for id,source in plans:
 bpy.ops.wm.open_mainfile(filepath=f'/tmp/slot08-fleet50-{"prototypes"if source=="prototype"else"variants"}/fleet50/fleet-{id}-master.blend');root=bpy.data.objects['CAR_GT'];join_semantic(root);root['chassisId']=id;root['prototypeOnly']=False
 # Preserve editable original fidelity, then derive both runtime levels from it.
 master=OUT/'fleet50'/f'fleet-{id}-master.blend';master.parent.mkdir(exist_ok=True);bpy.ops.wm.save_as_mainfile(filepath=str(master))
 optimize(root,False);full=export_checked(root,OUT/f'fleet-{id}.glb')
 bpy.ops.wm.open_mainfile(filepath=str(master));root=bpy.data.objects['CAR_GT'];optimize(root,True);mobile=export_checked(root,OUT/'mobile-fleet'/f'fleet-{id}.glb')
 report.append({'id':id,'source':source,'full':full,'mobile':mobile})
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/f'fleet-{id}.glb'));assert bpy.data.objects.get('CAR_GT');tyre=bpy.data.objects.get('GT_tyre');assert tyre and len([o for o in bpy.data.objects if o.name=='GT_tyre'])==1
 print('FLEET50_REIMPORT',id,full['triangles'],mobile['triangles'],flush=True)
(OUT/'evaluation.json').write_text(json.dumps(report,indent=2))
