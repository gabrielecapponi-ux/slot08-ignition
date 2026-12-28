// Studio photographs of every mechanical part and tyre. The built 3D parts
// stay on the car and stand in here until, or unless, a picture arrives.
export const PHOTO_PARTS61=Object.freeze(['motor','grip','brake','brush','gearing','diffuser']);
export function partPhoto61(car,key){
 if(key==='tyres')return 'tyres-'+Math.max(0,Math.min(5,Math.floor(Number(car?.appearance?.tyres)||0)));
 if(!PHOTO_PARTS61.includes(key))return null;
 return key+'-'+Math.ceil(Math.max(0,Math.min(30,Number(car?.upgrades?.[key])||0))/5);
}
const pictures=new Map(),waiting=new Set();let revision=0;
/** Told every time a picture becomes ready, to paint the bench again. */
export function onPartPhoto61(listener){waiting.add(listener);return()=>waiting.delete(listener);}
export const photoRevision61=()=>revision;
export function partPicture61(id,small){
 if(!id||typeof Image==='undefined')return null;
 const name=(small?'small/':'')+id,known=pictures.get(name);if(known)return known.ready?known.image:null;
 const image=new Image(),entry={image,ready:false};pictures.set(name,entry);image.decoding='async';
 image.onload=()=>{entry.ready=image.naturalWidth>0;revision++;for(const f of [...waiting])f();};image.onerror=()=>{entry.failed=true;};
 image.src=new URL('../../assets/parts61/'+name+'.webp',import.meta.url).href;return null;
}
export function drawPartPhoto61(canvas,car,key){
 const id=partPhoto61(car,key);if(!id)return null;
 const w=canvas.width,h=canvas.height,small=Math.max(w,h)<=360,image=partPicture61(id,small)??(small?null:partPicture61(id,true));if(!image)return null;
 const ctx=canvas.getContext('2d');if(!ctx?.drawImage)return null;
 const k=Math.min(w*.94/image.naturalWidth,h*(small?.96:.86)/image.naturalHeight),dw=image.naturalWidth*k,dh=image.naturalHeight*k;
 ctx.clearRect(0,0,w,h);ctx.imageSmoothingQuality='high';ctx.drawImage(image,(w-dw)/2,(h-dh)/2-(small?0:h*.02),dw,dh);
 return {status:'ready',reason:'',pixels:Math.round(dw*dh),source:'photo-'+id};
}
