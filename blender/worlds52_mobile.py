"""Derive small scene textures without altering a single geometry byte.
The full512px PBR maps remain in the desktop GLB and packed Blender master.
"""
from pathlib import Path
import struct,json,gzip,hashlib,io,sys
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];folder=ROOT/'assets/worlds52'
for path in sorted(folder.glob('*.glb')):
 if '-mobile'in path.stem:continue
 data=path.read_bytes();n=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+n]);old=data[28+n:];images={i['bufferView']:i for i in doc.get('images',[])};new=bytearray();sizes=[]
 for index,view in enumerate(doc['bufferViews']):
  chunk=old[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]
  if index in images:
   with Image.open(io.BytesIO(chunk))as im:
    im=im.convert('RGB');im.thumbnail((256,256),Image.Resampling.LANCZOS);buf=io.BytesIO();im.save(buf,format='PNG',optimize=True);chunk=buf.getvalue();sizes.append(list(im.size));images[index]['mimeType']='image/png'
  new.extend(b'\x00'*((-len(new))%4));view['byteOffset']=len(new);view['byteLength']=len(chunk);new.extend(chunk)
 new.extend(b'\x00'*((-len(new))%4));doc['buffers'][0]['byteLength']=len(new);doc['asset'].setdefault('extras',{})['mobileTextureDerivation52']={'maximumDimension':256,'geometry':'unchanged'}
 header=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode();header+=b' '*((-len(header))%4);raw=struct.pack('<III',0x46546c67,2,28+len(header)+len(new))+struct.pack('<II',len(header),0x4e4f534a)+header+struct.pack('<II',len(new),0x004e4942)+new
 out=path.with_name(path.stem+'-mobile.glb');out.write_bytes(raw);compressed=gzip.compress(raw,9,mtime=0);out.with_suffix('.glb.gz').write_bytes(compressed)
 manifest=json.loads(path.with_name(path.stem+'-manifest.json').read_text());manifest['mobile']={'file':out.name,'gzipBytes':len(compressed),'glbBytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'sourceSHA256':hashlib.sha256(data).hexdigest(),'textureDimensions':sizes,'estimatedTextureBytesWithMipmaps':sum(w*h*4*4//3 for w,h in sizes),'geometryUnchanged':True};path.with_name(path.stem+'-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print(path.stem,len(compressed),manifest['mobile']['estimatedTextureBytesWithMipmaps'])
