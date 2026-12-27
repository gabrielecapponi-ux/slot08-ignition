import test from 'node:test';import assert from 'node:assert/strict';
import {refineTriangles} from '../src/render/refine60.js';
const prism=n=>{const v=[],p=i=>[Math.cos(i/n*2*Math.PI),Math.sin(i/n*2*Math.PI)];for(let i=0;i<n;i++){const [a,b]=p(i),[c,d]=p(i+1);v.push(a,b,0,c,d,0,c,d,1,a,b,0,c,d,1,a,b,1,0,0,1,a,b,1,c,d,1,0,0,0,c,d,0,a,b,0);}return new Float32Array(v);};
test('60: un cubo resta un cubo e un tubo diventa tondo',()=>{
 const box=prism(4),fine=refineTriangles(box,null,2);
 assert.equal(fine.length,box.length*16);
 for(let i=0;i<fine.length;i+=3)assert.ok(Math.abs(fine[i])+Math.abs(fine[i+1])<=1.0001);
 let corner=0;for(let i=0;i<fine.length;i+=3)if(Math.abs(fine[i]-1)<1e-6)corner++;assert.ok(corner>0,'gli spigoli non si smussano');
 const tube=refineTriangles(prism(10),null,2);let low=9,high=0;
 for(let i=0;i<tube.length;i+=3){assert.ok(tube[i+2]>=-1e-6&&tube[i+2]<=1+1e-6);if(tube[i+2]>.3&&tube[i+2]<.7){const r=Math.hypot(tube[i],tube[i+1]);low=Math.min(low,r);high=Math.max(high,r);}}
 assert.ok(high-low<.02,'raggio uniforme '+low+' '+high);
});
test('60: il raffinamento rispetta il tetto di triangoli',()=>{const box=prism(8);assert.equal(refineTriangles(box,null,3,.84,box.length/9*4).length,box.length*4);});
import {register} from 'node:module';
test('60: la ruota di un avversario diventa un solo pezzo e continua a girare',async()=>{
 register('../scripts/three-test-loader.mjs',import.meta.url);const THREE=await import('three'),{joinWheels60}=await import('../src/render/phone56.js');
 const root=new THREE.Group(),rotor=new THREE.Group();rotor.name='Wheel assembly';root.add(rotor);
 const g=new THREE.TorusGeometry(1,.3,6,10),mesh=c=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c}));m.name='W40_wheel_3_';rotor.add(m);};mesh('#111');mesh('#ccc');mesh('#888');
 const n=g.index.count*3;assert.equal(joinWheels60(root),2);assert.equal(rotor.children.length,1);assert.equal(rotor.children[0].geometry.index.count,n);
});
test('60: se abbassare la nitidezza non rende più fluido, la nitidezza torna',async()=>{
 const {QualityGovernor}=await import('../src/render/quality.js');
 const run=fpsAt=>{const q=new QualityGovernor('ultra',{mobile:true});q.setDisplayRate(60);const seen=[];for(let t=0;t<14;){const fps=fpsAt(q.scale),dt=1/fps;q.sample(dt,4);t+=dt;seen.push(q.scale);}return seen;};
 const cpu=run(()=>44);assert.ok(cpu.at(-1)>=cpu[0]-.001,'limite nel processore: '+cpu.at(-1));
 const gpu=run(s=>Math.min(60,22/s));assert.ok(gpu.at(-1)<.5,'limite nella grafica: '+gpu.at(-1));
});
