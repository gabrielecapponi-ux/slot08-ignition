/** Highlights brighter than white. The game is drawn as always; a second, tiny
 * WebGPU canvas above it adds light only where the picture is already burning:
 * lamps, sparks, sun on the metal. Screens without HDR never load any of it. */
const SHADER=`
struct Out{@builtin(position) p:vec4f,@location(0) uv:vec2f};
@group(0) @binding(0) var smp:sampler;@group(0) @binding(1) var pic:texture_2d<f32>;@group(0) @binding(2) var<uniform> gain:vec4f;
@vertex fn vs(@builtin(vertex_index) i:u32)->Out{let q=vec2f(f32((i<<1u)&2u),f32(i&2u));var o:Out;o.p=vec4f(q*2.-1.,0.,1.);o.uv=vec2f(q.x,1.-q.y);return o;}
@fragment fn fs(i:Out)->@location(0) vec4f{
 let px=gain.yz;var c=textureSample(pic,smp,i.uv).rgb*.36;
 c+=textureSample(pic,smp,i.uv+vec2f(px.x,0.)).rgb*.16+textureSample(pic,smp,i.uv-vec2f(px.x,0.)).rgb*.16+textureSample(pic,smp,i.uv+vec2f(0.,px.y)).rgb*.16+textureSample(pic,smp,i.uv-vec2f(0.,px.y)).rgb*.16;
 let top=max(c.r,max(c.g,c.b));let hot=smoothstep(.80,1.,top);
 let cover=hot*hot*gain.w;return vec4f(c*(1.+gain.x/gain.w)*cover,cover);}`; // real coverage: light written over alpha 0 is dropped or turns into coloured stains in Safari
export const HDR62=Object.freeze({width:480,gain:1.5,cover:.7,every:2});
/** What the layer writes for a colour, premultiplied: the same sum the shader does. */
export function burn62(colour,{gain,cover}=HDR62){const top=Math.max(...colour),t=Math.min(1,Math.max(0,(top-.8)/.2)),hot=t*t*(3-2*t),a=hot*hot*cover;return [...colour.map(c=>c*(1+gain/cover)*a),a];}
export const hdrScreen62=()=>typeof matchMedia==='function'&&matchMedia('(dynamic-range: high)').matches&&!!globalThis.navigator?.gpu;
/** Safari's engine turned light above white into green and violet stains in every test here,
 * so on Apple browsers the layer waits for the player to switch it on. */
export const hdrWanted62=(choice,vendor=globalThis.navigator?.vendor??'')=>choice==='on'||choice!=='off'&&!/apple/i.test(vendor);
export class Hdr62{
 constructor(game){this.game=game;this.tick=0;this.state='spento';this.slow=0;}
 async start(){
  if(this.state!=='spento')return this.state;this.state='avvio';
  try{
   const adapter=await navigator.gpu.requestAdapter({powerPreference:'low-power'});if(!adapter)throw Error('nessun adattatore');
   const device=this.device=await adapter.requestDevice();device.lost.then(()=>{if(this.device===device)this.stop('perso');});
   const canvas=this.canvas=document.createElement('canvas');canvas.id='hdr62';canvas.setAttribute('aria-hidden','true');canvas.width=HDR62.width;canvas.height=Math.max(2,Math.round(HDR62.width*this.game.height/Math.max(1,this.game.width)));
   const context=this.context=canvas.getContext('webgpu');context.configure({device,format:'rgba16float',alphaMode:'premultiplied',colorSpace:'srgb',toneMapping:{mode:'extended'}});
   if(context.getConfiguration?.()?.toneMapping?.mode!=='extended')throw Error('luce estesa non disponibile');
   const module=device.createShaderModule({code:SHADER});
   this.pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format:'rgba16float'}]},primitive:{topology:'triangle-list'}});
   this.sampler=device.createSampler({magFilter:'linear',minFilter:'linear'});this.uniform=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
   this.small=document.createElement('canvas');this.pen=this.small.getContext('2d',{alpha:false});if(this.state!=='avvio')throw Error('spento durante l’avvio');this.game.after(canvas);this.size();this.state='attivo';
  }catch(error){this.stop('non disponibile');this.reason=String(error?.message??error);}
  return this.state;
 }
 size(){
  const w=HDR62.width,h=Math.max(2,Math.round(w*this.game.height/Math.max(1,this.game.width)));if(this.texture&&this.small.height===h)return;
  this.small.width=this.canvas.width=w;this.small.height=this.canvas.height=h;this.texture?.destroy();
  this.texture=this.device.createTexture({size:[w,h],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});
  this.group=this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:this.sampler},{binding:1,resource:this.texture.createView()},{binding:2,resource:{buffer:this.uniform}}]});
  this.device.queue.writeBuffer(this.uniform,0,new Float32Array([HDR62.gain,1.5/w,1.5/h,HDR62.cover]));
 }
 /** Right after the game has drawn, in the same frame. */
 frame(on,now=performance.now()){
  if(this.state!=='attivo')return;
  // Smooth driving comes first: three seconds below fifty frames and the extra light goes, for good.
  const gap=now-(this.last??now);this.last=now;if(on&&gap<250)this.slow+=((gap>20?1:0)-this.slow)*.012;if(this.slow>.55){this.stop('troppo lento');return;}
  if(this.canvas.hidden===on)this.canvas.hidden=!on;if(!on||++this.tick%HDR62.every)return;
  this.size();this.pen.drawImage(this.game,0,0,this.small.width,this.small.height);
  this.device.queue.copyExternalImageToTexture({source:this.small},{texture:this.texture},[this.small.width,this.small.height]);
  const e=this.device.createCommandEncoder(),pass=e.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:{r:0,g:0,b:0,a:0}}]});
  pass.setPipeline(this.pipeline);pass.setBindGroup(0,this.group);pass.draw(3);pass.end();this.device.queue.submit([e.finish()]);
 }
 stop(state='spento'){this.canvas?.remove();this.texture?.destroy();this.texture=null;const d=this.device;this.device=null;this.state=state;d?.destroy();}
}
