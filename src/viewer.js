import { MeshBasicMaterial, Vector3 } from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createStudio } from './studio.js'
import { assetURL } from './assets.js'
import { buildWalker } from './workshop.js'
import { CHASSIS_NAMES, projectedBounds } from './rig.js'
import { colors, factions } from './factions.js'
import { boundsOf, lensFor, planViews } from './cameras.js'

const el = id => document.getElementById(id)
const buttons = (id, key, value) => {
  for (const b of el(id).querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[key] === value)
}
const pad = i => String(i).padStart(2, '0')
const glyph = path => '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>'
const shells = glyph('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h2m-2 6h2m6-6h2m-2 6h2"/>')
const barrel = glyph('<path d="M3 11v4h10v-4zm10 1h8m-8 2h8M7 11V8h5v3m-6 4v3h3v-3M21 11v4"/>')
const ray = glyph('<path d="m3 15 9-9 6 6-9 9zM14 8l4-4m-2 6 5-5m-9 10-3-3"/>')
const cross = glyph('<circle cx="12" cy="12" r="7"/><path d="M2 12h5m10 0h5M12 2v5m0 10v5"/><circle cx="12" cy="12" r="1"/>')
const hand = glyph('<path d="M3 14V8h4v4-7h4v7-8h4v8-6h4v8l-4 6H8z"/>')
const placements = ['Left arm','Right arm','Left shoulder','Right shoulder']
const finishes = [[0,1,'Glacier'],[0,2,'Gale'],[1,0,'Coal'],[1,2,'Ember']]
const hex = value => '#' + value.toString(16).padStart(6,'0')
const flat = () => 0

async function main() {
  const { scene, camera, clay, renderer, render, backend } = await createStudio()
  const wire = new MeshBasicMaterial({ color:0x142429, wireframe:true })
  const canvas = renderer.domElement, holder = el('canvas')
  holder.appendChild(canvas)
  el('backend').textContent = backend
  canvas.setAttribute('aria-label', 'Orbit model')
  const options = { index:12, fit:'stock', paint:0, mode:'paint', pose:'idle', view:'hero', spin:false }
  let current, mesh, paint, plan, lens, controls, center, aspect
  const size = new Vector3()
  let timer = 0, kick = 0

  function frame(view) {
    const preset = plan.views.find(v => v.name === view)
    const hero = view === 'hero', compact = holder.clientWidth < 660
    const offsetY = compact ? .035 : .008
    const clearance = options.pose === 'fall' ? .61 : compact ? .73 : holder.clientHeight < 610 ? .78 : .825
    const v = { ...preset, target: center.toArray() }
    if (hero) {
      v.pitch = 10
      v.yaw = -31
      v.distance = Math.max(size.x, size.y, size.z) * 2
      for (let i=0; i<3; i++) {
        const c = lensFor(v, aspect, 34, camera)
        const { min, max } = projectedBounds(current.rig, c)
        v.distance *= Math.max(Math.abs(min.x),max.x,Math.abs(min.y),max.y) / clearance
      }
    } else {
      v.span = Math.max(size.y, size.x, size.z) / Math.min(1,aspect) / clearance
    }
    if (options.pose === 'fall') v.target[1] *= .78
    else v.target[1] -= size.y * offsetY
    controls?.dispose()
    lens = lensFor(v, aspect, 34, camera)
    controls = new OrbitControls(lens, canvas)
    controls.target.set(...v.target)
    controls.maxPolarAngle = Math.PI * .507
    controls.minDistance = Math.max(.7, size.y * .18)
    controls.maxDistance = Math.max(size.z * 5, size.y * 6)
    controls.minZoom = .32
    controls.maxZoom = 8
    controls.autoRotateSpeed = 1.25
    controls.enablePan = true
    controls.panSpeed = .65
    controls.update()
    controls.addEventListener('start', () => {
      spin(false)
      buttons('views', 'view', '')
    })
    options.view = view
    buttons('views', 'view', view)
  }

  function spin(value) {
    options.spin = value
    controls.autoRotate = value
    if (value) buttons('views', 'view', '')
    el('spin').setAttribute('aria-pressed', String(value))
  }

  function surface(mode) {
    options.mode = mode
    mesh.material = ({ paint, clay, wire })[mode]
    buttons('surface','mode',mode)
  }

  function motion(action) {
    if (options.pose === 'fall' || action === 'fall') {
      options.pose = action
      load(false)
    } else options.pose = action
    buttons('motion','action',action)
  }

  function load(selectFit = true) {
    const { index, fit, mode, view, pose } = options
    const [team, wing, scheme] = finishes[options.paint]
    if (current) {
      mesh.material = paint
      current.rig.dispose()
    }
    current = buildWalker(index,fit,{ team,wing })
    const { rig, name, frame: specs, model, guns } = current
    scene.add(rig.root)
    mesh = rig.root.children[0]
    paint = mesh.material
    surface(mode)
    plan = planViews(current)
    const box = boundsOf(rig)
    center = box.getCenter(new Vector3())
    box.getSize(size)
    frame(view)
    spin(options.spin)
    timer = kick = 0
    el('chassis').textContent = name
    el('code').textContent = current.fit.name
    el('weight').textContent = specs.role + '  /  ' + model.legs.length + ' legs'
    el('position').textContent = pad(index+1)
    el('height').textContent = rig.height.toFixed(1) + ' m'
    el('mass').textContent = specs.mass + ' t'
    el('bones').textContent = model.bones.length
    el('triangles').textContent = (model.end[2]/3).toLocaleString('en-US')
    el('scheme').textContent = factions[team].name.split(' ')[0] + ' / ' + scheme
    buttons('swatches','finish',String(options.paint))
    buttons('motion','action',pose)
    if (selectFit) {
      el('fit').replaceChildren(...specs.variants.map(v => new Option(v.name + '   /   ' + v.label, v.name)))
      el('fit').value = current.fit.name
    }
    el('mounts').replaceChildren(...guns.map((gun,i) => {
      const b = document.createElement('button')
      b.disabled = pose === 'fall'
      const icon = ['rocket','missile'].includes(gun.kind) ? shells : ['laser','pulse','plasma','ion'].includes(gun.kind) ? ray : gun.kind === 'melee' ? hand : barrel
      b.innerHTML = '<i>' + icon + '</i><span><small></small></span>' + cross
      b.querySelector('small').textContent = placements[i]
      b.querySelector('span').append(gun.name)
      b.title = 'Test recoil on ' + placements[i].toLowerCase()
      b.onclick = () => {
        rig.fire(i)
        kick = .28
        b.classList.add('pulse')
        setTimeout(() => b.classList.remove('pulse'),240)
      }
      return b
    }))
    const strip = el('lineup')
    for (const [i,b] of [...strip.children].entries()) b.setAttribute('aria-current', String(index === i))
    lineup(document.body.classList.contains('ready') ? 'smooth' : 'instant')
  }
  function lineup(behavior) {
    const strip = el('lineup')
    const gap = 9, width = strip.clientWidth
    const count = Math.max(3, Math.round((width + gap) / (strip.clientHeight * 1.17 + gap)))
    const step = (width + gap) / count
    for (const b of strip.children) b.style.flexBasis = (step - gap) + 'px'
    strip.scrollTo({ left: (options.index - Math.floor(count / 2)) * step, behavior })
  }
  function choose(index) {
    options.index = index
    options.fit = 'stock'
    if (options.pose === 'fall') options.pose = 'idle'
    load()
  }

  el('total').textContent = pad(CHASSIS_NAMES.length)
  for (const [index,name] of CHASSIS_NAMES.entries()) {
    const b = document.createElement('button')
    const img = document.createElement('img')
    img.src = assetURL('portraits/' + index + '.webp')
    img.alt = ''
    const label = document.createElement('span')
    label.textContent = name
    b.append(img,label)
    b.onclick = () => choose(index)
    el('lineup').appendChild(b)
  }
  for (const [id,[team,wing,scheme]] of finishes.entries()) {
    const b = document.createElement('button')
    const [a,h] = colors[team][wing]
    b.style.setProperty('--body', hex(a))
    b.style.setProperty('--stripe', hex(h))
    b.title = scheme
    b.setAttribute('aria-label',scheme)
    b.dataset.finish = id
    b.onclick = () => { options.paint = id; options.mode = 'paint'; load(false) }
    el('swatches').appendChild(b)
  }
  for (const [selector,step] of [['.prev',-1],['.next',1]]) {
    document.querySelector(selector).onclick = () => choose((options.index + step + CHASSIS_NAMES.length) % CHASSIS_NAMES.length)
  }
  for (const b of el('motion').children) b.onclick = () => motion(b.dataset.action)
  for (const b of el('surface').children) b.onclick = () => surface(b.dataset.mode)
  for (const b of el('views').children) b.onclick = () => { spin(false); frame(b.dataset.view) }
  el('spin').onclick = () => spin(!options.spin)
  el('reset').onclick = () => { spin(false); frame('hero') }
  el('fit').onchange = e => { options.fit = e.target.value; load(false) }
  el('save').onclick = () => {
    render(lens)
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = [current.name, current.fit.name, options.mode, options.view].join('-') + '.png'
    a.click()
  }
  function resize() {
    aspect = holder.clientWidth / holder.clientHeight
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.33), 1.75))
    renderer.setSize(holder.clientWidth, holder.clientHeight, false)
    if (current) { frame(options.view); spin(options.spin); lineup('instant') }
  }
  resize()
  load()
  new ResizeObserver(resize).observe(holder)
  let last = performance.now()
  function animate(now) {
    const dt = Math.min(.05, (now-last)/1000)
    last = now
    timer += dt
    kick = Math.max(0, kick-dt)
    const { rig, frame: specs } = current
    const speed = ({ idle:0, walk:.38, run:.96, fall:0 })[options.pose] * specs.speed
    rig.update(dt,{ speed, dead:options.pose === 'fall' && timer > .18, ground:flat, heat:kick * 2 })
    controls.update(dt)
    render(lens)
  }
  animate(last)
  document.body.classList.add('ready')
  document.querySelector('aside').inert = false
  el('save').disabled = false
  el('busy').hidden = true
  renderer.setAnimationLoop(animate)
}
main().catch(e => {
  el('busy').hidden = false
  el('busy').textContent = 'Unable to start the renderer. ' + e.message
  console.error(e)
})
