"""Sizes and fingerprints of the nine cars: phone copy, full copy, plain fallback."""
import json,hashlib,struct,gzip
from pathlib import Path
A=Path(__file__).resolve().parents[2]/'assets';cars=[];sha=lambda b:hashlib.sha256(b).hexdigest()
for i in range(9):
    gz=(A/f'mobile-fleet/fleet-{i}.glb.gz').read_bytes();raw=gzip.decompress(gz);d=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
    assert raw==(A/f'fleet-{i}.glb').read_bytes(),i
    cars.append(dict(chassis=i,triangles=sum(d['accessors'][q['indices']]['count']//3 for m in d['meshes'] for q in m['primitives']),gzipBytes=len(gz),bytes=len(raw),sourceSHA256=sha(raw),fullSHA256=sha(gzip.decompress((A/f'cars63/fleet-{i}.glb.gz').read_bytes()))))
(A/'mobile-fleet/fleet63-manifest.json').write_text(json.dumps(dict(revision=63,generator='scripts/art/dress63.py',totalGzipBytes=sum(c['gzipBytes'] for c in cars),cars=cars),indent=1))
print('telefono',sum(c['gzipBytes'] for c in cars)//1000,'KB',max(c['triangles'] for c in cars),'triangoli al massimo')
