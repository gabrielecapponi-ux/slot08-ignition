"""Rebuild only mobile derivatives from the packed high-fidelity sources.
Does not mutate accepted full GLBs, their preview masters, or source geometry.
"""
import bpy,sys,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from fleet50_common import optimize,export_checked
stage=Path(os.environ.get('SLOT_FLEET_SOURCE','/tmp/slot08-fleet50-final'))
ids=list(map(int,sys.argv[sys.argv.index('--')+1:]))if '--'in sys.argv else range(9)
for i in ids:
 bpy.ops.wm.open_mainfile(filepath=str(stage/'fleet50'/f'fleet-{i}-source.blend'))
 root=bpy.data.objects['CAR_GT'];root['prototypeOnly']=False;optimize(root,True)
 out=stage/'mobile-fleet'/f'fleet-{i}.glb';report=export_checked(root,out)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(out))
 assert bpy.data.objects.get('CAR_GT')and bpy.data.objects.get('GT_tyre')
 print('FLEET50_MOBILE_REIMPORT',i,report,flush=True)
