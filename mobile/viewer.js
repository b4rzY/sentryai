import * as T from 'three'
import {OrbitControls} from './node_modules/three/examples/jsm/controls/OrbitControls.js'

const canvas = document.querySelector('canvas')
const list = document.querySelector('select')
const status = document.querySelector('#state')
const buttons = document.querySelectorAll('nav button')
buttons.forEach(b => b.disabled = true)

async function openZone() {
  const params = new URLSearchParams(location.search)
  if ((params.has('zone') && params.get('zone') !== 'pb') ||
      (params.has('rev') && params.get('rev') !== 'e6971d8')) {
    status.textContent = 'Zona o versión de referencia desconocida'
    return
  }
  const response = await fetch('./zone.json')
  if (!response.ok) throw Error('zone')
  const data = await response.json()
  const scene = new T.Scene()
  const group = new T.Group()
  scene.add(group, new T.HemisphereLight(0xffffff, 0x99aabb, 1.7))
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(-4,8,5)
  scene.add(sun)
  const selected = new T.MeshBasicMaterial({color:0xd33700, side:T.DoubleSide})
  for (const {id,kind,v,f} of data) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(v,3))
    geometry.setIndex(f)
    geometry.rotateX(-Math.PI/2)
    const material = new T.MeshStandardMaterial({
      color:kind === 'Muro' ? 0x32697b : 0xa3b9c4, flatShading:true, side:T.DoubleSide
    })
    const mesh = new T.Mesh(geometry,material)
    mesh.userData = {id,material}
    list.add(new Option(kind+' · '+(list.length)+' · '+id.slice(0,6),id))
    group.add(mesh)
  }
  list.disabled = false
  let active
  list.onchange = () => {
    if (active) active.material = active.userData.material
    active = group.children[list.selectedIndex-1]
    list.dispatchEvent(new CustomEvent("bim-selection", {bubbles:true, detail:{
      zone:"pb", reference:"e6971d8", globalId:active?.userData.id ?? null
    }}))
    if (active) active.material = selected
    document.querySelector('output').value = active ? 'IFC '+active.userData.id : 'Sin selección'
    render()
  }
  const sphere = new T.Box3().setFromObject(group).getBoundingSphere(new T.Sphere())
  group.position.copy(sphere.center).negate().divideScalar(sphere.radius)
  group.scale.setScalar(1/sphere.radius)
  const camera = new T.PerspectiveCamera(40,1,0.01,50)
  let renderer
  function render() { renderer?.render(scene,camera) }
  try {
    renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  } catch {
    status.textContent = '3D no disponible · Usa la lista'
    return
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const controls = new OrbitControls(camera,canvas)
  controls.minDistance = 0.15
  controls.maxDistance = 12
  controls.maxPolarAngle = Math.PI/2
  controls.addEventListener('change',render)
  function fit() {
    const {clientWidth:w,clientHeight:h} = canvas
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    controls.target.set(0,0,0)
    camera.position.set(0.4,1,0.65).setLength(3/Math.min(1,w/h))
    controls.update()
    render()
  }
  new ResizeObserver(fit).observe(canvas)
  fit()
  const ray = new T.Raycaster()
  let start
  canvas.addEventListener('pointerdown', e => {
    start = e.isPrimary ? [e.clientX,e.clientY] : null
  })
  canvas.addEventListener('pointerup', e => {
    if (!start || Math.hypot(e.clientX-start[0],e.clientY-start[1])>6) return
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
    const hit = ray.intersectObjects(group.children)[0]
    if (hit) {
      list.value = hit.object.userData.id
      list.onchange()
    }
  })
  buttons.forEach((button,i) => {
    button.disabled = false
    button.onclick = () => {
      if (i===4) return fit()
      const offset = camera.position.clone().sub(controls.target)
      if (i<2) offset.applyAxisAngle(camera.up,i ? 0.35 : -0.35)
      else offset.multiplyScalar(i===2 ? 1.25 : 0.8)
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }
  })
  status.textContent = data.length+' piezas · Toca o gira'
}
openZone().catch(() => { status.textContent = 'No se pudo cargar la planta' })

// Only an untrusted selection hint. The server must authorize any future request.
const prepare = document.querySelector('#prepare')
const work = document.querySelector('#work')
document.addEventListener('bim-selection', event => {
  prepare.disabled = !event.detail.globalId
  work.textContent = prepare.disabled ? 'Selecciona un elemento.' : 'Sin capturas autorizadas vinculadas.'
  prepare.onclick = () => {
    work.textContent='Borrador local · '+event.detail.globalId+' · Falta autorización y secuencia de captura. Sin envío.'
    document.dispatchEvent(new CustomEvent('reconstruction-draft',{detail:{...event.detail,metric:false}}))
  }
})
