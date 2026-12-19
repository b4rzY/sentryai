// Local metric frame. Rotation about +Z, translation applied after scaling.
export const example = {
  version: 'fixture-1', source: 'synthetic-grid', frame: 'LOCAL-ENU', unit: 'm',
  origin: [100,200,5], scale: 1, yawDeg: 90, maxResidualM: 0.01,
  controls: [
    {local:[0,0,0], world:[100,200,5]},
    {local:[10,0,0], world:[100,210,5]},
    {local:[0,10,0], world:[90,200,5]}
  ],
  // Regular grid, row = +Y and column = +X.
  step: 5, heights: [[0,0.5,0],[0.1,0.6,0.1],[0.2,0.7,0.2]],
  path: [[0,5],[5,5],[10,5]], pathUnit: 'm'
}
const finite = Number.isFinite
const vector = (v,n) => Array.isArray(v) && v.length === n && [...v].every(finite)
const validText = x => typeof x === 'string' && x.trim().length > 0

export function measure(input) {
  const fail = (reason, residualM=null) => ({status:'no calculable', reason, residualM})
  if (!input || input.frame !== 'LOCAL-ENU' || !validText(input.source) || !validText(input.version))
    return fail('Referencia incompleta')
  const {unit,pathUnit,scale,origin,yawDeg,controls,maxResidualM,step,heights,path} = input
  if (unit !== 'm' || pathUnit !== unit) return fail('Unidades incompatibles')
  if (!finite(scale) || scale <= 0 || !finite(yawDeg) || !vector(origin,3))
    return fail('Escala o transformación inválida')
  if (!finite(maxResidualM) || maxResidualM < 0 || !Array.isArray(controls) ||
      controls.length < 3 || ![...controls].every(c => vector(c?.local,3) && vector(c?.world,3)))
    return fail('Controles insuficientes')
  const [a,b,c] = controls.map(p => p.local)
  const area = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  if (!finite(area) || !area) return fail('Controles alineados')
  const angle = yawDeg*Math.PI/180, cos = Math.cos(angle), sin = Math.sin(angle)
  const project = ([x,y,z]) => [origin[0]+scale*(x*cos-y*sin),
    origin[1]+scale*(x*sin+y*cos),origin[2]+scale*z]
  let residualM = 0
  for (const p of controls) {
    const error = Math.hypot(...project(p.local).map((v,i)=>v-p.world[i]))
    if (!finite(error)) return fail('Transformación inválida')
    residualM = Math.max(residualM,error)
  }
  if (residualM > maxResidualM) return fail('Residual fuera de límite',residualM)
  const cols = heights?.[0]?.length
  if (!finite(step) || step<=0 || !Array.isArray(heights) || heights.length<2 ||
      !(cols>=2) || ![...heights].every(row=>vector(row,cols)))
    return fail('Superficie incompleta')
  if (!Array.isArray(path) || path.length<2 || ![...path].every(p=>vector(p,2)))
    return fail('Perfil incompleto')
  const profile = [], segments = []
  let stationM = 0
  for (const [x,y] of path) {
    const u=x/step, v=y/step
    if (x<0 || y<0 || u>cols-1 || v>heights.length-1) return fail('Fuera de cobertura')
    const i=Math.min(Math.floor(u),cols-2), j=Math.min(Math.floor(v),heights.length-2)
    const row = r => heights[r][i]*(1-(u-i))+heights[r][i+1]*(u-i)
    const local = [x,y,row(j)*(1-(v-j))+row(j+1)*(v-j)]
    const world = project(local)
    if (!vector(world,3)) return fail('Coordenadas inválidas')
    if (profile.length) {
      const prior = profile.at(-1).world
      const horizontalM = Math.hypot(world[0]-prior[0],world[1]-prior[1])
      const riseM = world[2]-prior[2]
      if (!horizontalM) return fail('Distancia horizontal cero')
      stationM += horizontalM
      const percent = riseM/horizontalM*100
      if (![stationM,riseM,percent].every(finite)) return fail('Magnitud inválida')
      segments.push({horizontalM,riseM,percent,degrees:Math.atan2(riseM,horizontalM)*180/Math.PI})
    }
    profile.push({stationM,local,world,planEN:world.slice(0,2)})
  }
  return {status:'ok',residualM,profile,segments}
}
export const report = input => ({schema:'sentry-profile/1',input,result:measure(input)})
