import {readFile} from 'node:fs/promises';
// The coachbuilt cars carry pictures. Node cannot paint them: a stand-in of the
// right size lets the real loader build the real geometry and materials.
globalThis.self??=globalThis;
globalThis.createImageBitmap??=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),kind=b.toString('ascii',12,16);
 const [width,height]=kind==='VP8X'?[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]:kind==='VP8 '?[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]:[1024,1024];
 return {width,height,close(){}};};
const web=globalThis.fetch;
/** The page downloads its cars; here the same address is a file on the disk. */
globalThis.fetch=async(url,...rest)=>{const u=new URL(url);if(u.protocol!=='file:')return web(url,...rest);u.search='';return new Response(await readFile(u));};
