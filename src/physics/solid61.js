import {createLandscape} from '../track/landscape.js';
import {BARRIER} from './barriers.js';
import {SMASH61} from '../game/smash61.js';

/** Rigid bodies of everything that is not a slotted car, solved by Jolt Physics.
 * The race never reads this world: it decides nothing, it only shows weight.
 * Lengths are ten times larger inside: Jolt is tuned for metres, not for toys. */
export const SOLID61=Object.freeze({scale:10,step:1/60,debris:64,blocks:16,stack:10,stacks:4});
const S=SOLID61.scale;let shared=null;
export function loadJolt61(){
 if(shared)return shared;
 // A stalled download costs the flying boxes, never the race.
 let timer;const limit=new Promise((_,no)=>{timer=setTimeout(()=>no(Error('tempo scaduto')),9000);});
 return shared=Promise.race([import('../../vendor/jolt/jolt-physics.js').then(m=>m.default()),limit]).finally(()=>clearTimeout(timer)).catch(error=>{shared=null;throw error;});
}
/** Where cars fly off: the outside of the tightest corners, on the ground. */
export function stackSites61(track,field,most=SOLID61.stacks,taken=[]){
 const found=[],L=track.length,e=track.extraWidth??0;
 const corners=Array.from({length:Math.floor(L/.5)},(_,i)=>{const s=i*.5,p=track.sample(s);return{s,p,k:Math.abs(p.curvature||0)};})
  .filter(({s,p,k})=>k>.35&&Math.abs(p.z)<.35&&!p.loopMetric&&!p.stuntRoll&&!p.airGap&&!(p.fork?.offset>.001)&&!track.tunnelAt?.(s,1)&&!(track.pitLane&&s>track.pitLane.entry-2&&s<track.pitLane.exit+2)).sort((a,b)=>b.k-a.k);
 for(const {p} of corners){
  const side=-Math.sign(p.curvature),off=.82+e,x=p.x+p.nx*side*off,y=p.y+p.ny*side*off;
  if(field.distance(x,y)<.72+e||taken.some(q=>Math.hypot(q.x-x,q.y-y)<q.footprint+.3)||found.some(q=>Math.hypot(q.x-x,q.y-y)<3))continue;
  found.push({x,y,z:field.height(x,y),angle:Math.atan2(p.ty,p.tx)});if(found.length>=most)break;
 }
 return found;
}
/** Rest place of one brick of a wall, in game coordinates. */
export function brickRest61(pose,index,out={}){
 const {cols,piece}=SMASH61,row=Math.floor(index/cols),side=(index%cols-(cols-1)/2)*(piece+.0012)+(row%2?piece*.0:0);
 out.x=pose.x+pose.nx*side;out.y=pose.y+pose.ny*side;out.z=(pose.z||0)+.0775+piece*(row+.5)-side*Math.sin(pose.bank||0);out.angle=Math.atan2(pose.ty,pose.tx);return out;
}
/** Rest place inside a loose stack: three, three, two, two. */
export function stackRest61(site,index,size,out={}){
 const row=index<3?0:index<6?1:index<8?2:3,at=row<2?index%3-1:(index-6)%2-.5,c=Math.cos(site.angle),s=Math.sin(site.angle),d=at*size*1.04;
 out.x=site.x+c*d;out.y=site.y+s*d;out.z=site.z+size*(row+.5);out.angle=site.angle+(index*7%5-2)*.05;return out;
}
export class Solid61{
 constructor(Jolt,track,{walls=[],stackSize=.1,taken=[]}={}){
  const J=this.J=Jolt;this.track=track;this.bodies=[];this.time=0;this.awake=false;this.field=createLandscape(track);
  const objects=new J.ObjectLayerPairFilterTable(2);objects.EnableCollision(0,1);objects.EnableCollision(1,1);
  const wide=new J.BroadPhaseLayerInterfaceTable(2,2),a=new J.BroadPhaseLayer(0),b=new J.BroadPhaseLayer(1);wide.MapObjectToBroadPhaseLayer(0,a);wide.MapObjectToBroadPhaseLayer(1,b);J.destroy(a);J.destroy(b);
  const settings=new J.JoltSettings();settings.mObjectLayerPairFilter=objects;settings.mBroadPhaseLayerInterface=wide;settings.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(wide,2,objects,2);
  settings.mMaxBodies=512;settings.mMaxBodyPairs=4096;settings.mMaxContactConstraints=2048;if('mMaxWorkerThreads' in settings)settings.mMaxWorkerThreads=0;
  this.jolt=new J.JoltInterface(settings);J.destroy(settings);this.system=this.jolt.GetPhysicsSystem();this.face=this.system.GetBodyInterface();
  const g=new J.Vec3(0,-9.81*S,0);this.system.SetGravity(g);J.destroy(g);
  this.v=new J.Vec3(0,0,0);this.w=new J.Vec3(0,0,0);this.p=new J.RVec3(0,0,0);this.q=new J.Quat(0,0,0,1);this.shapes=[];
  this.road();this.ground();
  const box=(x,y,z)=>this.shape(x,y,z);
  this.cars=new Map();this.carShape=box(.145,.05,.077);
  this.debris=Array.from({length:SOLID61.debris},(_,i)=>this.body(box(.012+(i*7%5)*.006,.0055,.009+(i*3%4)*.006),{density:.5,friction:.5,bounce:.35,asleep:true}));
  const piece=box(SMASH61.piece/2-.0006,SMASH61.piece/2-.0006,SMASH61.piece/2-.0006);
  this.walls=walls.map(w=>{const pose=track.pose(w.s,w.lane);return{wall:w,pose,serial:0,live:false,bricks:Array.from({length:SMASH61.cols*SMASH61.rows},()=>this.body(piece,{density:.25,friction:.55,bounce:.2,asleep:true}))};});
  const loose=box(stackSize/2-.001,stackSize/2-.001,stackSize/2-.001);this.stackSize=stackSize;
  this.stacks=stackSites61(track,this.field,undefined,taken).map(site=>({site,items:Array.from({length:SOLID61.stack},()=>this.body(loose,{density:.22,friction:.6,bounce:.15,asleep:true}))}));
  this.next=0;this.reset();
 }
 shape(x,y,z){const s=new this.J.Vec3(x*S,y*S,z*S),shape=new this.J.BoxShape(s,Math.min(.05,Math.min(x,y,z)*S*.2));this.J.destroy(s);shape.AddRef();this.shapes.push(shape);return shape;}
 body(shape,{density=.3,friction=.5,bounce=.2,kinematic=false}={}){
  const J=this.J;this.p.Set(0,-90,0);this.q.Set(0,0,0,1);
  const c=new J.BodyCreationSettings(shape,this.p,this.q,kinematic?J.EMotionType_Kinematic:J.EMotionType_Dynamic,1);
  c.mFriction=friction;c.mRestitution=bounce;c.mLinearDamping=.12;c.mAngularDamping=.25;
  if(!kinematic){c.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia;c.mMassPropertiesOverride.mMass=density*100;c.mMotionQuality=J.EMotionQuality_LinearCast;}
  const body=this.face.CreateBody(c);J.destroy(c);const item={body,id:body.GetID(),on:false,kinematic};this.bodies.push(item);return item;
 }
 mesh(triangles,friction){
  const J=this.J,list=new J.TriangleList();list.resize(triangles.length);
  triangles.forEach((t,i)=>{const tri=list.at(i);for(let k=0;k<3;k++){const v=tri.get_mV(k);v.x=t[k][0]*S;v.y=t[k][1]*S;v.z=t[k][2]*S;}});
  const materials=new J.PhysicsMaterialList(),settings=new J.MeshShapeSettings(list,materials),result=settings.Create();
  if(result.HasError?.()){J.destroy(settings);J.destroy(list);J.destroy(materials);throw Error('Fondo Jolt non valido');}
  const shape=result.Get();shape.AddRef();result.Clear();J.destroy(settings);J.destroy(list);J.destroy(materials);this.shapes.push(shape);
  this.p.Set(0,0,0);this.q.Set(0,0,0,1);const c=new J.BodyCreationSettings(shape,this.p,this.q,J.EMotionType_Static,0);c.mFriction=friction;c.mRestitution=.2;
  const body=this.face.CreateBody(c);J.destroy(c);this.face.AddBody(body.GetID(),J.EActivation_DontActivate);(this.fixed??=[]).push(body);
 }
 /** The deck and its two steel rails, both faces: a wreck may come from anywhere. */
 road(){
  const t=this.track,e=t.extraWidth??0,n=Math.ceil(t.length/.16),rows=[];
  for(let i=0;i<=n;i++){const p=t.sample(t.length*(i%n)/n),half=((BARRIER.offset+e)*(p.route?.roadScale??1)*(p.landingWidth??1)+(p.fork?.offset||0)/2),bank=p.bank||0;
   const at=(d,h)=>[p.x+p.nx*d*Math.cos(bank),(p.z||0)-d*Math.sin(bank)+h,p.y+p.ny*d*Math.cos(bank)];
   // A loop folds over itself: only its foot stays, the rest is solved by the race.
   rows.push(p.airGap||Math.cos(p.loopPitch||0)<.5||Math.cos(p.stuntRoll||0)<.7?null:{a:at(-half,.077),b:at(half,.077),ra:at(-half,BARRIER.top),rb:at(half,BARRIER.top),open:p.pitOpening});}
  const tri=[],quad=(a,b,c,d)=>tri.push([a,b,c],[b,d,c],[a,c,b],[b,c,d]);
  for(let i=0;i<n;i++){const u=rows[i],v=rows[i+1];if(!u||!v)continue;quad(u.a,v.a,u.b,v.b);if(!u.open){quad(u.a,v.a,u.ra,v.ra);quad(u.b,v.b,u.rb,v.rb);}}
  this.mesh(tri,.8);
 }
 ground(){
  const b=this.track.bounds,x0=b.minX-6,y0=b.minY-6,w=b.maxX-b.minX+12,h=b.maxY-b.minY+12,step=this.field.height(b.minX,b.minY)===0&&['playroom','orbital','arcade','paddock'].includes(this.track.theme)?4:.7,nx=Math.ceil(w/step),ny=Math.ceil(h/step),tri=[],at=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=x0+w*i/nx,y=y0+h*j/ny;at.push([x,this.field.height(x,y)-.022,y]);}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;tri.push([at[k],at[k+nx+1],at[k+1]],[at[k+1],at[k+nx+1],at[k+nx+2]]);}
  this.mesh(tri,.75);
 }
 turn(angle,pitch=0,roll=0){// yaw about the vertical, then the car's own axes
  const cy=Math.cos(-angle/2),sy=Math.sin(-angle/2),cp=Math.cos(pitch/2),sp=Math.sin(pitch/2),cr=Math.cos(roll/2),sr=Math.sin(roll/2);
  const x=sr*cp,y=sr*sp,z=cr*sp,w=cr*cp;// roll(x) then pitch(z)
  this.q.Set(cy*x+sy*z,cy*y+sy*w,cy*z-sy*x,cy*w-sy*y);
 }
 place(item,x,z,y,{angle=0,pitch=0,roll=0,wake=false,velocity=null,spin=null}={}){
  const J=this.J,act=wake?J.EActivation_Activate:J.EActivation_DontActivate;this.p.Set(x*S,y*S,z*S);this.turn(angle,pitch,roll);
  if(!item.on){this.face.AddBody(item.id,act);item.on=true;}
  this.face.SetPositionAndRotation(item.id,this.p,this.q,act);
  if(!item.kinematic){this.v.Set(...(velocity?velocity.map(k=>k*S):[0,0,0]));this.w.Set(...(spin??[0,0,0]));this.face.SetLinearAndAngularVelocity(item.id,this.v,this.w);if(!wake)this.face.DeactivateBody(item.id);}
 }
 remove(item){if(item.on){this.face.RemoveBody(item.id);item.on=false;}}
 raise(entry){const at={};entry.bricks.forEach((b,i)=>{brickRest61(entry.pose,i,at);this.place(b,at.x,at.y,at.z,{angle:at.angle});});entry.live=true;}
 reset(){
  for(const d of this.debris)this.remove(d);for(const c of this.cars.values())this.remove(c.item);
  for(const w of this.walls){this.raise(w);w.serial=w.wall.hit?.serial??0;}
  const at={};for(const s of this.stacks)s.items.forEach((b,i)=>{stackRest61(s.site,i,this.stackSize,at);this.place(b,at.x,at.y,at.z,{angle:at.angle});});
  this.time=0;
 }
 /** Torn pieces leave with the speed of the blow. */
 throwPiece(x,y,z,velocity,random=Math.random){
  const item=this.debris[this.next++%this.debris.length];item.until=this.clock+9;this.awake=true;
  this.place(item,x,z,y+.04,{angle:random()*6,pitch:random()*3,wake:true,velocity,spin:[(random()-.5)*30,(random()-.5)*24,(random()-.5)*30]});return this.debris.indexOf(item);
 }
 drive(cars,dt){
  for(const car of cars){
   const c=car.crash,p=c??car.pose;if(!p||car.state==='eliminated')continue;
   let k=this.cars.get(car.id);if(!k){k={item:this.body(this.carShape,{kinematic:true,friction:.4,bounce:.3})};this.cars.set(car.id,k);}
   const x=p.x,y=(p.z||0)+(c?.055:.135),z=p.y,far=!k.item.on||Math.hypot(x-k.x,z-k.z,y-k.y)>.6;
   const angle=c?c.angle:(p.angle??0)+(car.driftAngle||0),pitch=c?0:p.pitch||0,roll=c?.roll||0;
   if(far)this.place(k.item,x,z,y,{angle,pitch,roll});
   else{this.p.Set(x*S,y*S,z*S);this.turn(angle,pitch,roll);this.face.MoveKinematic(k.item.id,this.p,this.q,dt);}
   Object.assign(k,{x,y,z});
  }
 }
 /** Cars move at every physics tick; the pieces answer in fixed steps. */
 update(session,dt){
  if(!(dt>0))return;this.clock=session.elapsed;
  for(const w of this.walls){
   const hit=w.wall.hit;
   if(hit&&hit.serial!==w.serial){w.serial=hit.serial;w.live=false;this.awake=true;const c=Math.cos(hit.angle),s=Math.sin(hit.angle),v=Math.max(1.2,hit.speed);
    // The first touch already happened in the race: hand its speed to the bricks.
    w.bricks.forEach((b,i)=>{const row=Math.floor(i/SMASH61.cols),side=(i%SMASH61.cols-(SMASH61.cols-1)/2),f=(row<2?.95:.55)+(i*37%11)/40;this.v.Set((c*v*f-s*side*.42)*S,(.35+.42*row+(i*13%7)*.07)*S,(s*v*f+c*side*.42)*S);this.w.Set((i*5%9-4)*2.2,(i*7%9-4)*1.8,(i*3%9-4)*2.2);this.face.SetLinearAndAngularVelocity(b.id,this.v,this.w);this.face.ActivateBody(b.id);});}
   if(!w.live&&w.wall.back<=session.elapsed)this.raise(w);
  }
  for(const d of this.debris)if(d.on&&d.until<session.elapsed)this.remove(d);
  // Cars in their slots cannot reach a resting crate: a wall answers to the
  // race's own hit. While everything sleeps and nobody flies, there is no work.
  if(!this.awake&&!session.cars.some(c=>c.crash)){if(!this.idle){this.idle=true;for(const c of this.cars.values())this.remove(c.item);}this.time=0;return;}
  this.idle=false;
  this.time=Math.min(this.time+dt,SOLID61.step*3);const steps=Math.floor(this.time/SOLID61.step+1e-6);if(!steps)return;
  this.drive(session.cars,steps*SOLID61.step);this.jolt.Step(steps*SOLID61.step,steps);this.time-=steps*SOLID61.step;
  this.awake=this.bodies.some(b=>!b.kinematic&&this.moving(b));
 }
 /** Writes one matrix; false when the piece is not in the scene. */
 read(item,position,quaternion){
  if(!item.on)return false;const p=item.body.GetPosition();position.set(p.GetX()/S,p.GetY()/S,p.GetZ()/S);const q=item.body.GetRotation();quaternion.set(q.GetX(),q.GetY(),q.GetZ(),q.GetW());return true;
 }
 moving(item){return item.on&&item.body.IsActive();}
 destroy(){
  if(!this.jolt)return;const J=this.J;for(const b of this.bodies){this.remove(b);this.face.DestroyBody(b.id);}for(const b of this.fixed??[]){this.face.RemoveBody(b.GetID());this.face.DestroyBody(b.GetID());}
  for(const s of this.shapes)s.Release();for(const x of [this.v,this.w,this.p,this.q])J.destroy(x);J.destroy(this.jolt);this.jolt=null;this.bodies=[];
 }
}
