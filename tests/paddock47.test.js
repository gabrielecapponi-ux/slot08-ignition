import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PaddockMotion,searchCourses} from '../src/ui/paddock47.js';
import {MEETINGS} from '../src/game/tour.js';
import {careerName as courseName} from '../src/track/career50.js';
function motion(){
 const query=new EventTarget();query.matches=false;let cancellations=0;
 const node={animate(frames,options){const animation={cancel(){cancellations++;}};node.frames=frames;node.options=options;return animation;}};
 const owner=new PaddockMotion({matchMedia:()=>query});return{query,node,owner,get cancellations(){return cancellations;}};
}
test('rapid panel selection cancels only its predecessor and keeps the selected direction',()=>{
 const m=motion();m.owner.reveal(m.node);const first=m.owner.active.get(m.node);m.owner.reveal(m.node,{direction:-1});
 assert.equal(m.cancellations,1);assert.match(m.node.frames[0].transform,/-20px/);assert.equal(m.owner.active.size,1);
 first.onfinish();assert.equal(m.owner.active.size,1,'an old completion cannot remove the latest animation');
 m.owner.active.get(m.node).onfinish();assert.equal(m.owner.active.size,0);m.owner.destroy();
});
test('live reduced-motion preference cancels work and destruction removes its listener',()=>{
 const m=motion();m.owner.reveal(m.node);m.query.matches=true;m.query.dispatchEvent(new Event('change'));assert.equal(m.cancellations,1);assert.equal(m.owner.active.size,0);
 m.owner.reveal(m.node);assert.equal(m.owner.active.size,0);m.query.matches=false;m.owner.reveal(m.node,{kind:'selection'});assert.equal(m.node.options.duration,180);
 m.owner.destroy();assert.equal(m.cancellations,2);m.query.matches=true;m.query.dispatchEvent(new Event('change'));assert.equal(m.cancellations,2);
});
test('track search retains real circuit IDs and supports accent-insensitive multiple words',()=>{
 const courses=MEETINGS.map((meeting,id)=>({id,label:courseName(id)+' '+meeting.name}));
 assert.equal(searchCourses(courses,'').length,80);for(const row of searchCourses(courses,'ponte'))assert.match(row.label.toLowerCase(),/ponte/);
 assert.deepEqual(searchCourses([{id:52,label:'Riviera Città ponte'},{id:58,label:'Ponte del bosco'}],'citta riviera').map(c=>c.id),[52]);assert.equal(searchCourses(courses,'not-a-circuit').length,0);
});
test('paddock document retains unique live controls and the camera bay independently of purchase',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length,'duplicate IDs break saved handlers and camera measurements');
 for(const id of ['garage-open','garage-close','orbit-pad','part-bench','part-macro','part-buy','part-name','part-detail','garage-views','track-picker','featured-map','featured-race','track-filter','race-objective','start','home-race','home-garage','tracks-open','race-hud','throttle','lane'])assert.ok(ids.includes(id),id);
 assert.match(html,/<section class="garage-selection"[^>]*>[^]*?id="part-buy"/);assert.match(html,/<dialog id="track-picker" aria-labelledby="track-picker-title"/);
});

test('optional home film waits for ready/visibility and stops at garage, with no second autoplay',async()=>{
 const {PaddockFilm}=await import('../src/ui/paddock47.js');
 const query=new EventTarget();query.matches=false;const doc=new EventTarget();doc.hidden=false;
 const app={dataset:{home:'true',state:'ready'}},classes=new Set();let plays=0,pauses=0,loads=0,intersection,mutation;
 const video=new EventTarget();Object.assign(video,{ownerDocument:doc,parentElement:{},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},play(){plays++;return Promise.resolve();},pause(){pauses++;},load(){loads++;},removeAttribute(k){delete this[k];}});
 const view={matchMedia:()=>query,navigator:{connection:new EventTarget()},IntersectionObserver:class{constructor(cb){intersection=cb;}observe(){}disconnect(){this.closed=true;}},MutationObserver:class{constructor(cb){mutation=cb;}observe(){}disconnect(){this.closed=true;}}};
 const film=new PaddockFilm(video,app,{source:'movie.mp4',view});
 intersection([{isIntersecting:true,intersectionRatio:1}]);assert.equal(plays,0);assert.equal(video.src,undefined);
 film.activate();assert.equal(plays,1);assert.equal(video.src,'movie.mp4');assert.equal(video.muted,true);video.dispatchEvent(new Event('playing'));assert.ok(classes.has('is-playing'));
 app.dataset.garage='true';mutation();assert.equal(classes.has('is-playing'),false);assert.ok(pauses>0);delete app.dataset.garage;mutation();assert.equal(plays,1);
 film.destroy();assert.equal(video.src,undefined);assert.equal(loads,1);
});
test('reduced data and live reduced motion never trigger an unseen optional film',async()=>{
 const {PaddockFilm}=await import('../src/ui/paddock47.js');
 const query=new EventTarget();query.matches=true;const doc=new EventTarget();doc.hidden=false;let plays=0,intersect;
 const connection=new EventTarget();connection.saveData=true;
 const video=new EventTarget();Object.assign(video,{ownerDocument:doc,parentElement:{},classList:{add(){},remove(){}},play(){plays++;return Promise.resolve();},pause(){},load(){},removeAttribute(){}});
 const view={matchMedia:()=>query,navigator:{connection},IntersectionObserver:class{constructor(cb){intersect=cb;}observe(){}disconnect(){}},MutationObserver:class{observe(){}disconnect(){}}};
 const film=new PaddockFilm(video,{dataset:{home:'true',state:'ready'}},{view});intersect([{isIntersecting:true,intersectionRatio:.5}]);film.activate();assert.equal(plays,0);assert.equal(video.src,undefined);
 query.matches=false;query.dispatchEvent(new Event('change'));assert.equal(plays,0,'data saving remains authoritative');connection.saveData=false;connection.dispatchEvent(new Event('change'));assert.equal(plays,1);
 query.matches=true;query.dispatchEvent(new Event('change'));assert.equal(film.video.classList instanceof Object,true);film.destroy();
});

test('home stunt shortcuts select the new orbital and underwater worlds',async()=>{
 const source=await readFile(new URL('../src/ui/journey.js',import.meta.url),'utf8');
 const start=source.indexOf("on('mode-choices','click',"),end=source.indexOf("\n",start),calls=[];let handler;
 assert.ok(start>=0&&end>start);
 new Function('on','choose',source.slice(start,end)).call({hideHome(){},animate(){}},(node,type,callback)=>{assert.equal(node,'mode-choices');handler=callback;},(...args)=>calls.push(args));
 for(const mode of ['orbital','underwater','time'])handler({target:{closest:()=>({dataset:{playMode:mode}})}});
 assert.deepEqual(calls,[['playground','orbital'],['playground','underwater'],['time']]);
 assert.ok(!source.includes("['masone',"));assert.ok(!source.includes("['riviera',"));
});
