"""Metadata-only seat contract migration; buffers and appearance stay unchanged."""
import json,struct,gzip,sys,copy
from pathlib import Path
for p in map(Path,sys.argv[1:]):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+n]);binary=b[28+n:];seat=next((i for i,m in enumerate(doc['materials'])if m.get('name')=='MAT_seat'),None);count=0
 for m in doc['meshes']:
  if m.get('name','').split('_compact')[0]not in ['GT_InteriorSeatsColor1','GT_InteriorSeatsColor2']:continue
  for prim in m['primitives']:
   if seat is None:
    material=copy.deepcopy(doc['materials'][prim['material']]);material['name']='MAT_seat';seat=len(doc['materials']);doc['materials'].append(material)
   prim['material']=seat;count+=1
 assert count==2,(p,count)
 text=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode();text+=b' '*((-len(text))%4);data=struct.pack('<III',0x46546c67,2,28+len(text)+len(binary))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(binary),0x004e4942)+binary
 p.write_bytes(data);p.with_suffix(p.suffix+'.gz').write_bytes(gzip.compress(data,9,mtime=0));print('SEATS50',p,count)
