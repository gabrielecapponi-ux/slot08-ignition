import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
register('../scripts/three-test-loader.mjs',import.meta.url);
const THREE=await import('three');
const {Scene3D}=await import('../src/render/scene3d.js');
const css=readFileSync(new URL('../src/ui/garage42.css',import.meta.url),'utf8');

test('an adaptive resolution change never presents a cleared frame',()=>{
 const s=Object.create(Scene3D.prototype),scene=new THREE.Scene(),calls=[];
 Object.assign(s,{mobile:true,scene,garage:false,parked:false,lastTime:performance.now(),frameSamples:[],camera:new THREE.PerspectiveCamera(),track:{weather:'dry'},
  quality:{id:'ultra',sample:()=>true},updateShadowFocus:()=>{},reflections:{render:()=>{}},resize:()=>calls.push('resize')});
 s.renderer={shadowMap:{},info:{reset:()=>{}},render:()=>calls.push('draw')};
 s.submitFrame(1/60);
 assert.deepEqual(calls,['draw'],'the frame just drawn must survive until it is shown');
 assert.equal(s.dirty,true,'a parked scene still has to repaint at the new size');
 s.quality.sample=()=>false;s.submitFrame(1/60);
 assert.deepEqual(calls,['draw','resize','draw']);
 s.submitFrame(1/60);assert.deepEqual(calls,['draw','resize','draw','draw']);
});
test('the garage dialog never covers the live 3D car',()=>{
 // Last declaration wins for the bare #garage selector.
 const own=[...css.matchAll(/(?:^|[}\n])\s*#garage\{([^}]*)\}/g)].map(m=>/(?:^|;)\s*background:([^;}]+)/.exec(m[1])?.[1]).filter(Boolean);
 assert.ok(own.length);assert.equal(own.at(-1).trim(),'transparent');
});
