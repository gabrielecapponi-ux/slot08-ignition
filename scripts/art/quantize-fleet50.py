"""Loss-bounded float rounding for portable GLB+gzip, no new decoder extension.
Position grid10micrometres; unit-normal components1e-4. Masters stay unchanged.
"""
import struct,json,gzip,sys
from pathlib import Path

def clean_rounded_triangles(doc,data,start):
 """Drop only collapsed/duplicate indexed triangles after position rounding.
 Existing bufferViews retain capacity; accessor.count bounds the compacted data.
 Vertex arrays, normals, UVs and material assignments remain untouched.
 """
 total=0;processed={};streams={}
 for mesh in doc['meshes']:
  for prim in mesh['primitives']:
   if 'indices'in prim and 'POSITION'in prim.get('attributes',{}):streams.setdefault(prim['indices'],set()).add(prim['attributes']['POSITION'])
 for mesh in doc['meshes']:
  for prim in mesh['primitives']:
   if prim.get('mode',4)!=4 or 'indices'not in prim or 'POSITION'not in prim.get('attributes',{}):continue
   index=prim['indices'];position=prim['attributes']['POSITION']
   pair=(index,position)
   if pair in processed:prim['indices']=processed[pair];continue
   a=doc['accessors'][index];pa=doc['accessors'][position]
   if pa['componentType']!=5126 or pa['type']!='VEC3':raise ValueError('Expected exported float positions')
   formats={5121:('B',1),5123:('H',2),5125:('I',4)}
   if a['componentType']not in formats or a['count']%3:raise ValueError('Invalid triangle indices')
   fmt,size=formats[a['componentType']];view=doc['bufferViews'][a['bufferView']];off=start+view.get('byteOffset',0)+a.get('byteOffset',0);stride=view.get('byteStride',size)
   pv=doc['bufferViews'][pa['bufferView']];poff=start+pv.get('byteOffset',0)+pa.get('byteOffset',0);pstride=pv.get('byteStride',12)
   points=[struct.unpack_from('<fff',data,poff+i*pstride)for i in range(pa['count'])]
   kept=[];faces=set();before=a['count']
   for i in range(0,before,3):
    ids=[struct.unpack_from('<'+fmt,data,off+(i+j)*stride)[0]for j in range(3)]
    v=[points[j]for j in ids];u=[v[1][k]-v[0][k]for k in range(3)];w=[v[2][k]-v[0][k]for k in range(3)]
    cross=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])
    if sum(c*c for c in cross)<=1e-24:continue
    key=tuple(sorted(tuple(round(c,7)for c in vertex)for vertex in v))
    if key in faces:continue
    faces.add(key);kept.extend(ids)
   if not kept:raise ValueError('Rounding collapsed an entire primitive; retain higher precision for this source')
   if len(streams[index])>1:
    # Blender can reuse a box index stream across unrelated vertex buffers.
    # Give each such primitive its own compact stream rather than editing the
    # shared original and corrupting the next mesh's topology.
    packed=struct.pack('<'+fmt*len(kept),*kept);offset=len(data)-start;data.extend(packed);data.extend(b'\x00'*((-len(packed))%4))
    doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(packed),'target':34963})
    a={**a,'bufferView':len(doc['bufferViews'])-1,'byteOffset':0};doc['accessors'].append(a);prim['indices']=len(doc['accessors'])-1;doc['buffers'][0]['byteLength']=len(data)-start
   else:
    for i,value in enumerate(kept):struct.pack_into('<'+fmt,data,off+i*stride,value)
   a['count']=len(kept);a['min']=[min(kept)];a['max']=[max(kept)];processed[pair]=prim['indices'];total+=(before-len(kept))//3
 return total

def quantize(path):
 data=bytearray(path.read_bytes());n=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+n]);start=28+n;seen=set();count=0
 for mesh in doc['meshes']:
  for prim in mesh['primitives']:
   for name,digits in [('POSITION',5),('NORMAL',4)]:
    if name not in prim['attributes']:continue
    index=prim['attributes'][name]
    if index in seen:continue
    seen.add(index);a=doc['accessors'][index]
    if a['componentType']!=5126 or a['type']!='VEC3':continue
    view=doc['bufferViews'][a['bufferView']];off=start+view.get('byteOffset',0)+a.get('byteOffset',0);stride=view.get('byteStride',12);lower=[1e9]*3;upper=[-1e9]*3
    for i in range(a['count']):
     v=[round(x,digits)for x in struct.unpack_from('<fff',data,off+i*stride)];struct.pack_into('<fff',data,off+i*stride,*v)
     for k in range(3):lower[k]=min(lower[k],v[k]);upper[k]=max(upper[k],v[k])
    if name=='POSITION':a['min']=lower;a['max']=upper
    count+=a['count']
 removed=clean_rounded_triangles(doc,data,start)
 doc['asset'].setdefault('extras',{})['roundedTriangleCleanup50']=removed
 model=int(path.stem.split('-')[-1]);credits={0:'Eric Chadwick / Darmstadt Graphics Group GmbH',1:'Eric Chadwick / Darmstadt Graphics Group GmbH',3:'Yasutoshi Mori',4:'vicent091036',5:'Eric Chadwick / Darmstadt Graphics Group GmbH',6:'vicent091036',8:'Yasutoshi Mori'}
 doc['asset']['copyright']=('Original model '+credits[model]+', CC BY 4.0; modified for Slot08 fleet50. See assets/fleet50/sources.json.'if model in credits else'Original Slot08 fleet50 sports-prototype shell; retained Slot08 rolling hardware.')
 text=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode();text+=b' '*((-len(text))%4);binary=bytes(data[start:]);out=struct.pack('<III',0x46546c67,2,28+len(text)+len(binary))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(binary),0x004e4942)+binary
 path.write_bytes(out);path.with_suffix(path.suffix+'.gz').write_bytes(gzip.compress(out,9,mtime=0));return len(out),len(path.with_suffix(path.suffix+'.gz').read_bytes())
if __name__=='__main__':
 for p in sys.argv[1:]:print(p,quantize(Path(p)))
