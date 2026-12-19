'use strict';
(() => {
 const canvas=document.getElementById('metal-surface'), main=document.getElementById('main');
 const ctx=canvas?.getContext('2d',{alpha:true});if(!ctx||!main)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(pointer: fine)');
 const trail=[];let w=0,h=0,frame=0,last=0,resize;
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
 function draw(t){
  frame=0;if(!enabled())return;
  if(t-last>=31&&w&&h){
   last=t;ctx.clearRect(0,0,w,h);ribbon(t/1000,0);ribbon(t/1000,1);
   while(trail.length&&t-trail[0].t>680)trail.shift();
   for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i],fade=Math.max(0,1-(t-b.t)/680);
    if(b.t-a.t>95||Math.hypot(a.x-b.x,a.y-b.y)>85)continue;
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const [width,rgb,alpha] of [[12,'166,172,183',.13],[6,'30,32,37',.75],[2.2,'233,235,239',.44]]){
      ctx.strokeStyle='rgba('+rgb+','+fade*alpha+')';ctx.lineWidth=width*fade+.3;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2-.8,b.x,b.y);ctx.stroke();
    }
   }
  }
  frame=requestAnimationFrame(draw);
 }
 function sync(){
  if(!enabled()){cancelAnimationFrame(frame);frame=0;trail.length=0;return}
  size();if(!frame)frame=requestAnimationFrame(draw);
 }
 main.addEventListener('pointermove',e=>{
  if(!enabled()||!fine.matches||e.pointerType!=='mouse'||e.target.closest('.workspace'))return;
  const r=main.getBoundingClientRect(),t=performance.now();
  trail.push({x:e.clientX-r.left,y:e.clientY-r.top,t});if(trail.length>50)trail.shift();
 },{passive:true});
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(sync,90)},{passive:true});
 sync();
})();
