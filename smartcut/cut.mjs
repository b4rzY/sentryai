// Guillotine cuts. All lengths in integer millimetres. No grain rotation.
export function cut({stock,parts,kerf}) {
  const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=100000
  for (const list of [stock,parts]) {
    if(!Array.isArray(list)||!list.length||list.length>300||
       !list.every(p=>p&&valid(p.w)&&valid(p.h)&&typeof p.id==='string'&&p.id.trim())||
       new Set(list.map(p=>p.id)).size!==list.length) throw Error('Medidas o identificadores inválidos')
  }
  if(!Number.isInteger(kerf)||kerf<0||kerf>1000) throw Error('Ancho de corte inválido')
  const free=stock.map(p=>({sheet:p.id,x:0,y:0,w:p.w,h:p.h}))
  const area=p=>p.w*p.h
  const placed=[],unplaced=[],cuts=[]
  const fits=d=>d===0||d>=kerf
  for(const {id,w,h} of [...parts].sort((a,b)=>area(b)-area(a))){
    free.sort((a,b)=>area(a)-area(b))
    const i=free.findIndex(r=>fits(r.w-w)&&fits(r.h-h))
    if(i<0){unplaced.push(id);continue}
    const [r]=free.splice(i,1)
    const {sheet,x,y}=r
    placed.push({sheet,id,x,y,w,h})
    if(r.w>w){
      cuts.push({sheet,x:x+w,y,w:kerf,h:r.h})
      if(r.w>w+kerf)free.push({sheet,x:x+w+kerf,y,w:r.w-w-kerf,h:r.h})
    }
    if(r.h>h){
      cuts.push({sheet,x,y:y+h,w,h:kerf})
      if(r.h>h+kerf)free.push({sheet,x,y:y+h+kerf,w,h:r.h-h-kerf})
    }
  }
  return {unit:'mm',placed,unplaced,cuts,remnants:free}
}
