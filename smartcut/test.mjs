import test from 'node:test'
import assert from 'node:assert/strict'
import {cut} from './cut.mjs'
const stock=[{id:'placa',w:1000,h:500},{id:'retazo',w:300,h:200}]
test('separación y conservación de área',()=>{
 for(const kerf of [0,1,3,10]){
   const parts=Array.from({length:30},(_,i)=>({id:String(i),w:40+i*9,h:50+i*5}))
   const input={stock,parts,kerf}
   const r=cut(input)
   assert.deepEqual(r,cut(input))
   assert.equal(r.placed.length+r.unplaced.length,parts.length)
   assert.ok(r.placed.length>1)
   for(const s of stock){
     const boxes=[...r.placed,...r.cuts,...r.remnants].filter(b=>b.sheet===s.id&&b.w*b.h)
     assert.equal(boxes.reduce((n,b)=>n+b.w*b.h,0),s.w*s.h)
     boxes.forEach((a,i)=>{
       assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=s.w&&a.y+a.h<=s.h)
       for(const b of boxes.slice(i+1))
         assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y)
     })
   }
 }
})
test('retazo exacto y placa insuficiente',()=>{
 const r=cut({stock,parts:[{id:'a',w:300,h:200},{id:'b',w:999,h:500}],kerf:3})
 assert.equal(r.placed[0].sheet,'retazo')
 assert.deepEqual(r.unplaced,['b'])
})
test('medidas inválidas',()=>{
 for(const kerf of [-1,NaN,1.2]) assert.throws(()=>cut({stock,parts:stock,kerf}))
})
