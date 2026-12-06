"""Retain small material islands lost by mobile decimation, using exact full geometry.
Run after quantize-fleet50.py, before fleet50-metadata.mjs. Copies complete indexed
primitive streams (including corner normals) without modifying shared accessors.
Large missing surfaces fail the gate instead of silently exceeding the LOD budget.
"""
from pathlib import Path
import struct,json,copy,gzip,sys

def read(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0]
 return json.loads(raw[20:20+n]),bytearray(raw[28+n:])

def retain(full,mobile):
 source,src=read(full);target,dst=read(mobile)
 originals={n['name']:source['meshes'][n['mesh']]for n in source['nodes']if'mesh'in n}
 materials={m['name']:i for i,m in enumerate(target['materials'])};copied={};restored=[]
 def accessor(index):
  if index in copied:return copied[index]
  a=copy.deepcopy(source['accessors'][index]);v=copy.deepcopy(source['bufferViews'][a['bufferView']]);offset=v.get('byteOffset',0)
  assert v.get('buffer',0)==0 and 'sparse'not in a
  dst.extend(b'\x00'*((-len(dst))%4));v['byteOffset']=len(dst);dst.extend(src[offset:offset+v['byteLength']]);dst.extend(b'\x00'*((-len(dst))%4))
  target['bufferViews'].append(v);a['bufferView']=len(target['bufferViews'])-1;target['accessors'].append(a);copied[index]=len(target['accessors'])-1
  return copied[index]
 for node in target['nodes']:
  if'mesh'not in node or node['name']not in originals:continue
  mesh=target['meshes'][node['mesh']];present={target['materials'][p['material']]['name']for p in mesh['primitives']}
  for p in originals[node['name']]['primitives']:
   name=source['materials'][p['material']]['name']
   if name in present:continue
   count=source['accessors'][p['indices']]['count']//3
   assert count<=128,(node['name'],name,'large missing primitive',count)
   assert not any(k in p for k in ['targets','extensions']), 'Unsupported primitive extensions'
   if name not in materials:materials[name]=len(target['materials']);target['materials'].append(copy.deepcopy(source['materials'][p['material']]))
   q=copy.deepcopy(p);q['indices']=accessor(p['indices']);q['attributes']={k:accessor(v)for k,v in p['attributes'].items()};q['material']=materials[name]
   mesh['primitives'].append(q);present.add(name);restored.append({'node':node['name'],'material':name,'triangles':count})
 if restored:
  target['buffers'][0]['byteLength']=len(dst);target['asset'].setdefault('extras',{})['preservedSmallPrimitives50']=restored
  raw=json.dumps(target,separators=(',',':'),ensure_ascii=False).encode();raw+=b' '*((-len(raw))%4)
  out=struct.pack('<III',0x46546c67,2,28+len(raw)+len(dst))+struct.pack('<II',len(raw),0x4e4f534a)+raw+struct.pack('<II',len(dst),0x004e4942)+dst
  mobile.write_bytes(out);mobile.with_suffix('.glb.gz').write_bytes(gzip.compress(out,9,mtime=0))
 return restored

if __name__=='__main__':
 stage=Path(sys.argv[1])
 for i in range(9):print(i,retain(stage/f'fleet-{i}.glb',stage/'mobile-fleet'/f'fleet-{i}.glb'))
