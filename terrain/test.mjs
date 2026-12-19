import {test} from 'node:test'
import assert from 'node:assert/strict'
import {example,measure,report} from './geometry.mjs'
const run = patch=>measure({...example,...patch})
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9)
test('pendientes y transformación',()=>{
 const {segments,profile}=run({})
 near(segments[0].percent,10)
 near(segments[1].percent,-10)
 near(segments[0].degrees,5.7105931375)
 near(segments[1].degrees,-5.7105931375)
 assert.deepEqual(profile[1].world,[95,205,5.6])
 near(profile[2].stationM,10)
})
test('plano e interpolación',()=>{
 const result=run({path:[[2.5,2.5],[7.5,2.5]]})
 near(result.segments[0].percent,0)
 near(result.profile[0].local[2],0.3)
})
test('escala y exportación',()=>{
 const data=JSON.parse(JSON.stringify(report({...example,scale:2,
 controls:example.controls.map(p=>({...p,world:p.world.map((n,i)=>2*n-example.origin[i])}))})))
 near(data.result.profile[2].stationM,20)
 assert.equal(data.input.source,example.source)
})
for(const [name,patch] of Object.entries({
 cero:{path:[[0,0],[0,0]]},unidades:{pathUnit:'ft'},cobertura:{path:[[1,2],[11,1]]},
 escala:{scale:null},referencia:{frame:''},controles:{controls:[]},residual:{yawDeg:0},
 datos:{heights:[[0,0],[0,null]]},calidad:{maxResidualM:NaN}
}))test(name,()=>assert.equal(run(patch).status,'no calculable'))
