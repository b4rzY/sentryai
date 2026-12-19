'use strict';
(() => {
 const canvas=document.getElementById('metal-surface'), main=document.getElementById('main');
 const ctx=canvas?.getContext('2d',{alpha:true});if(!ctx||!main)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(pointer: fine)');
 const trail=[];let w=0,h=0,frame=0,last=0,resize,split=true;
 const enabled=()=>!document.hidden&&!reduced.matches&&!document.documentElement.classList.contains('ambient-static');
 function size(){
  const r=main.getBoundingClientRect(),d=Math.min(1.4,window.devicePixelRatio||1);
  w=r.width;h=r.height;if(!w||!h)return;
  canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d);ctx.setTransform(d,0,0,d,0,0);
 }
 function ribbon(t,which){
  const a=which===0,x=a?w*.85:w*.12,y=a?h*.19:h*.83,len=Math.min(w*.87,1050),bend=Math.min(h*.18,136),o=Math.sin(t*.47+which)*12;
  ctx.save();ctx.translate(x,y);ctx.rotate(a?-.40:-.33);
  const gr=ctx.createLinearGradient(0,-bend,0,bend);
  for(const [stop,col] of [[0,'#12131500'],[.26,'#090a0c00'],[.40,'#696b7a35'],[.48,'#c3c7d05e'],[.50,'#1e1f24ac'],[.59,'#65687346'],[.76,'#07080a35'],[1,'#0000']])gr.addColorStop(stop,col);
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(-len*.6,-bend*.55);
  ctx.bezierCurveTo(-len*.24,-bend*.38+o,-len*.12,-bend*.98-o,len*.18,-bend*.49);
  ctx.bezierCurveTo(len*.35,-bend*.20,len*.48,-bend*.10,len*.60,-bend*.50);
  ctx.bezierCurveTo(len*.36,bend*.42,len*.12,bend*.89-o,-len*.20,bend*.24+o);
  ctx.bezierCurveTo(-len*.34,-bend*.02,-len*.51,bend*.58,-len*.6,-bend*.55);
  ctx.fill();ctx.restore();
 }
 function trace(points, stroke, width, shift=0){
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.beginPath();
  ctx.moveTo(points[0].x,points[0].y+shift);
  for(let i=1;i<points.length-1;i++){
   const m=points[i], n=points[i+1];
   ctx.quadraticCurveTo(m.x,m.y+shift,(m.x+n.x)/2,(m.y+n.y)/2+shift);
  }
  const end=points[points.length-1];ctx.lineTo(end.x,end.y+shift);ctx.stroke();
 }
 function draw(t){
  frame=0;if(!enabled()||!w||!h)return;
  if(t-last<28&&trail.length){frame=requestAnimationFrame(draw);return}
  last=t;ctx.clearRect(0,0,w,h);ribbon(0,0);ribbon(0,1);
  while(trail.length&&t-trail[0].t>720)trail.shift();
  const groups=[];
  for(const q of trail){
   if(q.split||!groups.length)groups.push([]);
   groups[groups.length-1].push(q);
  }
  for(const points of groups){
   if(points.length<2)continue;
   const head=points[points.length-1], tail=points[0];
   const fade=Math.max(0,1-(t-head.t)/710);
   const shine=ctx.createLinearGradient(tail.x,tail.y,head.x===tail.x&&head.y===tail.y?head.x+1:head.x,head.y);
   shine.addColorStop(0,'rgba(170,177,190,0)');shine.addColorStop(.48,'rgba(181,186,198,'+(.22*fade)+')');shine.addColorStop(1,'rgba(244,245,250,'+(.58*fade)+')');
   trace(points,'rgba(183,192,208,'+(.10*fade)+')',9);
   trace(points,'rgba(9,10,12,'+(.54*fade)+')',5.4);
   trace(points,shine,1.45,-1.05);
   trace(points,'rgba(169,175,190,'+(.12*fade)+')',.85,2.1);
  }
  if(trail.length)frame=requestAnimationFrame(draw);
 }
 function sync(){
  cancelAnimationFrame(frame);frame=0;
  if(!enabled()){trail.length=0;split=true;return}
  size();trail.length=0;split=true;draw(performance.now());
 }
 main.addEventListener('pointermove',e=>{
  if(!enabled()||!fine.matches||e.pointerType!=='mouse'||e.target.closest('.workspace')){split=true;return}
  const r=main.getBoundingClientRect(),t=performance.now(),x=e.clientX-r.left,y=e.clientY-r.top,a=trail[trail.length-1];
  if(a&&!split&&Math.hypot(a.x-x,a.y-y)<1.9)return;
  const cut=split||!a||t-a.t>115||Math.hypot(a.x-x,a.y-y)>100;
  trail.push({x,y,t,split:cut});split=false;if(trail.length>65)trail.shift();
  if(!frame)frame=requestAnimationFrame(draw);
 },{passive:true});
 main.addEventListener('pointerleave',()=>{split=true},{passive:true});
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(sync,90)},{passive:true});
 sync();
})();
