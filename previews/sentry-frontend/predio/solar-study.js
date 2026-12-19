'use strict';
(() => {
const $=id=>document.getElementById(id);
const zone='America/Santiago';
const cal=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const label=new Intl.DateTimeFormat('es-CL',{timeZone:zone,dateStyle:'medium'});
const num=new Intl.NumberFormat('es-CL',{maximumFractionDigits:1});
let slots=new Map(), revision=0;
function utc(v){
 const m=typeof v==='string'&&v.match(/^(\d{4})(\d{2})(\d{2}):(\d{2})(\d{2})$/);
 if(!m)return null;
 const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]));
 if(d.getUTCFullYear()!==+m[1]||d.getUTCMonth()+1!==+m[2]||d.getUTCDate()!==+m[3]||d.getUTCHours()!==+m[4]||d.getUTCMinutes()!==+m[5])return null;
 return d;
}
function series(payload){
 const rows=payload?.outputs?.hourly, loc=payload?.inputs?.location;
 if(!Array.isArray(rows)||!rows.length||rows.length>180000)throw Error('El archivo no contiene una serie horaria PVGIS compatible.');
 const seen=new Set(), out=[];
 for(const r of rows){
  const t=utc(r?.time), h=r?.H_sun;
  const components=['Gb(i)','Gd(i)','Gr(i)'].map(k=>r?.[k]);
  const g=Number.isFinite(r?.['G(i)'])?r['G(i)']:components.every(v=>Number.isFinite(v)&&v>=0)?components.reduce((x,y)=>x+y,0):null;
  if(!t||!Number.isFinite(h)||h< -90||h>90||!Number.isFinite(g)||g<0||g>2000||seen.has(+t))throw Error('La serie contiene una fecha inválida, duplicados o métricas fuera de rango.');
  seen.add(+t);out.push({t,g,h});
 }
 const desc=Number.isFinite(loc?.latitude)&&Number.isFinite(loc?.longitude)?' · '+num.format(loc.latitude)+'°, '+num.format(loc.longitude)+'°':' · coordenadas no informadas';
 const slope=payload?.inputs?.mounting_system?.fixed?.slope?.value;
 return {rows:out,status:'Serie importada · formato PVGIS'+desc+(Number.isFinite(slope)?' · inclinación '+num.format(slope)+'°':' · inclinación no informada')+'. Verifica que corresponda a tu predio. No se verifica el origen del archivo.'};
}
function install(rows,status){
 slots=new Map();$('sun-state').textContent=status;
 for(const row of [...rows].sort((a,b)=>+a.t-+b.t)){
  const e=Object.fromEntries(cal.formatToParts(row.t).map(({type,value})=>[type,value]));
  const key=e.year+'-'+e.month+'-'+e.day, time=e.hour+':'+e.minute;
  if(!slots.has(key))slots.set(key,[]);
  slots.get(key).push({...row,time});
 }
 $('sun-date').replaceChildren(...Array.from(slots,([key,v])=>new Option(label.format(v[0].t),key)));
 $('sun-data').hidden=false;displayDay();
}
function displayDay(){
 const rows=slots.get($('sun-date').value);if(!rows?.length)return;
 const counts=new Map();for(const r of rows)counts.set(r.time,(counts.get(r.time)||0)+1);
 $('sun-hour').replaceChildren(...rows.map((r,i)=>new Option(r.time+(counts.get(r.time)>1?' · '+r.t.toISOString().slice(11,16)+' UTC':''),String(i))));
 const firstDaylight=rows.findIndex(v=>v.g>0); if(firstDaylight>=0)$('sun-hour').value=String(firstDaylight);
 const table=document.querySelector('#sun-table tbody');
 table.replaceChildren(...rows.map(r=>{const tr=document.createElement('tr');for(const x of [r.time+(counts.get(r.time)>1?' (UTC '+r.t.toISOString().slice(11,16)+')':''),num.format(r.g)+' W/m²',num.format(r.h)+'°']){const td=document.createElement('td');td.textContent=x;tr.append(td)}return tr}));
 displayReading();
}
function displayReading(){
 const rows=slots.get($('sun-date').value);if(!rows||!rows[$('sun-hour').value])return;
 const v=rows[$('sun-hour').value];$('sun-metric').textContent=v.time+' · '+num.format(v.g)+' W/m² de irradiancia · '+num.format(v.h)+'° de elevación';
 const ns='http://www.w3.org/2000/svg', plot=$('sun-plot'), cap=Math.max(100,...rows.map(v=>v.g)), dt=rows.length>1?420/(rows.length-1):0;
 plot.replaceChildren();const line=document.createElementNS(ns,'polyline');line.setAttribute('points',rows.map((r,i)=>(30+dt*i)+','+(85-66*r.g/cap)).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#f1cb8b');line.setAttribute('stroke-width','3');plot.append(line);
 const pin=document.createElementNS(ns,'circle');pin.setAttribute('cx',30+dt*+$('sun-hour').value);pin.setAttribute('cy',85-66*v.g/cap);pin.setAttribute('r','5');pin.setAttribute('fill','#e5efff');plot.append(pin);
}
$('sun-date').onchange=displayDay;$('sun-hour').onchange=displayReading;
$('sun-sample').onclick=()=>{revision++;$('pvgis-file').value='';const g=[0,0,0,0,0,0,30,120,280,450,610,710,760,740,660,510,390,240,130,50,0,0,0,0],h=[-35,-39,-41,-37,-34,-21,-8,5,16,28,40,51,59,63,58,49,38,26,16,3,-9,-20,-29,-34];install(g.map((value,i)=>({t:new Date(Date.UTC(2026,11,19,3+i)),g:value,h:h[i]})),'MUESTRA FICTICIA · un día ilustrativo; sin predio asociado.')};
$('pvgis-file').onchange=async()=>{const file=$('pvgis-file').files[0], turn=++revision;if(!file)return;
 try{if(file.size>45000000)throw Error('Máximo 45 MB por archivo.');const result=series(JSON.parse(await file.text()));if(turn===revision)install(result.rows,result.status)}
 catch(e){if(turn===revision){slots=new Map();$('sun-data').hidden=true;$('sun-state').textContent='No se pudo cargar: '+(e instanceof SyntaxError?'JSON inválido.':e.message)}}
};
})();
