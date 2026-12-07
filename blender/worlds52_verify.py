"""CPU-only portability/reimport verification of every packed52 master."""
import bpy,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];folder=ROOT/'assets/worlds52';report=[]
for manifest in sorted(folder.glob('*-manifest.json')):
 info=json.loads(manifest.read_text());theme=info['theme'];path=folder/(theme+'-master.blend');bpy.ops.wm.open_mainfile(filepath=str(path));images=[]
 for im in bpy.data.images:
  if im.source in ['FILE','GENERATED']and im.size[0]>0:
   assert im.packed_file is not None,(theme,im.name,'external texture');images.append({'name':im.name,'size':list(im.size),'packed':True})
 names={o.name for o in bpy.data.objects};assert all(o['name']in names for o in info['objects'])
 report.append({'theme':theme,'masterSHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'packedImages':images,'prefabs':len(info['objects'])})
(ROOT/'docs/worlds52-masters.json').write_text(json.dumps(report,indent=2)+'\n');print('WORLDS52_MASTER_PORTABILITY',len(report),flush=True)
