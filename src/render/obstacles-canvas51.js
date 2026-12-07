/** The fallback paints the same world-space object, radius and warning as WebGL. */
export function drawObstacle51(ctx,state,x,y,radius,marker=null,support=null){
 if(!state||state.phase==='idle'||!(radius>0))return;
 ctx.save();
 if(state.motion==='swing'&&support?.every(Boolean)){
  ctx.strokeStyle='#e4ae40';ctx.lineWidth=Math.max(radius*.3,.001);ctx.beginPath();ctx.moveTo(support[0].x,support[0].y);for(const p of support.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke();
  if(state.phase!=='deflected'){ctx.strokeStyle='#495661';ctx.lineWidth=Math.max(radius*.075,.001);ctx.beginPath();ctx.moveTo(support[2].x,support[2].y);ctx.lineTo(x,y);ctx.stroke();}
 }
 if(state.phase==='warning'&&marker){ctx.strokeStyle='#ffbe36';ctx.lineWidth=Math.max(radius*.12,.001);ctx.beginPath();ctx.ellipse(marker.x,marker.y,radius*1.95,radius*.65,0,0,Math.PI*2);ctx.stroke();}
 ctx.translate(x,y);ctx.scale(radius,radius);
 const rubber=state.type==='tyre',ball=state.type==='ball',barrel=state.type==='barrel';
 const gradient=ctx.createRadialGradient(-.32,-.4,.05,0,0,1.1);
 gradient.addColorStop(0,ball?'#ffffff':rubber?'#72767a':barrel?'#dca65e':'#f5f8fc');
 gradient.addColorStop(.65,ball?'#e7edf1':rubber?'#282d32':barrel?'#95602d':state.type==='cargo'?'#d78b28':'#95b0c1');
 gradient.addColorStop(1,'#24323e');ctx.fillStyle=gradient;
 ctx.beginPath();if(state.type==='cargo')ctx.rect(-.8,-.8,1.6,1.6);else ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
 if(ball){ctx.rotate((state.time-state.started)*2);ctx.fillStyle='#19232c';for(const [a,d] of [[0,0],[.4,.79],[2.5,.79],[4.6,.79]]){ctx.beginPath();for(let i=0;i<5;i++){const t=i*Math.PI*.4+a,px=Math.cos(a)*d+Math.cos(t)*.23,py=Math.sin(a)*d+Math.sin(t)*.23;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();}}
 else if(rubber){ctx.fillStyle='#10171c';ctx.beginPath();ctx.arc(0,0,.40,0,Math.PI*2);ctx.fill();}
 else if(barrel){ctx.strokeStyle='#343b40';ctx.lineWidth=.12;for(const z of [-.55,.55]){ctx.beginPath();ctx.moveTo(-.78,z);ctx.lineTo(.78,z);ctx.stroke();}}
 ctx.restore();
}
