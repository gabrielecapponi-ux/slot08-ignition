"""Add the exact runtime decal geometry to editable source masters; GLBs stay lean.
blender -b -t 3 -P blender/fleet48_masters.py -- STAGING
"""
import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from fleet48_livery import install
source=Path(sys.argv[sys.argv.index('--')+1])
for i in range(9):
 path=source/'fleet48'/f'fleet-{i}-master.blend'
 bpy.ops.wm.open_mainfile(filepath=str(path))
 for name in ['GT_factory_livery48','GT_tyre_pad_print']:
  old=bpy.data.objects.get(name)
  if old:bpy.data.objects.remove(old,do_unlink=True)
 assert install(source,i,bpy.data.objects['CAR_GT'])
 bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(path))
 print('MASTER48_WITH_RUNTIME_DECALS',i,flush=True)
