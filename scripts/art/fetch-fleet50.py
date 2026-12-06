"""Download the three licensed original sources and verify pinned SHA256.
Usage: python3 scripts/art/fetch-fleet50.py [destination]
No downloaded executable is run. Existing matching source files are reused.
"""
from pathlib import Path
import hashlib,json,sys,urllib.request
ROOT=Path(__file__).resolve().parents[2]
out=Path(sys.argv[1])if len(sys.argv)>1 else Path('/tmp/slot08-fleet50-reference');out.mkdir(parents=True,exist_ok=True)
for source in json.loads((ROOT/'assets/fleet50/sources.json').read_text()):
 path=out/source['file']
 if path.exists()and hashlib.sha256(path.read_bytes()).hexdigest()==source['sha256']:
  print('Verified existing',source['file']);continue
 with urllib.request.urlopen(source['sourceURL'])as response:data=response.read()
 actual=hashlib.sha256(data).hexdigest()
 if actual!=source['sha256']:raise RuntimeError('Source changed: '+source['file']+'; expected '+source['sha256']+', received '+actual)
 temp=path.with_suffix(path.suffix+'.tmp');temp.write_bytes(data);temp.replace(path);print('Downloaded and verified',source['file'],len(data))
