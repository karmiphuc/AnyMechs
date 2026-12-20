import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three/webgpu'
import { frames } from '../src/catalog.js'
import { buildWalker } from '../src/workshop.js'
import { CHASSIS_NAMES } from '../src/rig.js'
import { checkWalker } from '../tools/check-walker.mjs'
import { planViews, validatePlan, extent, lensFor } from '../src/cameras.js'

function checkSurfaces(mesh, name) {
  const { position, normal } = mesh.geometry.attributes
  const indices = mesh.geometry.index.array
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3()
  for (let j = 0; j < indices.length; j += 3) {
    a.fromBufferAttribute(position, indices[j])
    b.fromBufferAttribute(position, indices[j + 1]).sub(a)
    c.fromBufferAttribute(position, indices[j + 2]).sub(a)
    b.cross(c)
    if (!(b.lengthSq() > 4e-14)) assert.fail(name + ' collapsed triangle ' + j / 3)
    b.normalize()
    for (let k = 0; k < 3; k++) {
      if (!(n.fromBufferAttribute(normal, indices[j + k]).dot(b) >= 0.5))
        assert.fail(name + ' shading normal more than 60 degrees off triangle ' + j / 3)
    }
  }
}

test('each demo has a stock fit, distinct refits, functioning outlets and eight unclipped full views', () => {
  assert.equal(CHASSIS_NAMES.length,20)
  assert.equal(frames.length,20)
  const codes = new Set()
  for (const f of frames) {
    assert.deepEqual(f.variants[0].guns, f.stock)
    assert.equal(new Set(f.variants.map(v=>v.guns.join('/'))).size,3)
    for (const v of f.variants) {
      assert(!codes.has(v.name))
      codes.add(v.name)
      const { triangles } = checkWalker(f.index, v.name)
      const w = buildWalker(f.index, v.name)
      try {
        const geom = w.rig.root.children[0].geometry
        assert.equal(geom.index.count, triangles*3)
        checkSurfaces(w.rig.root.children[0], v.name)
        const plan = validatePlan(planViews(w), w.name)
        for (const camera of plan.views.slice(0,8))
          assert(extent(w.rig, lensFor(camera,1.2)) < 1, v.name + ' ' + camera.name)
      } finally { w.rig.dispose() }
    }
  }
  assert.equal(codes.size,60)
})

test('review rejects a changed ruler, missing profile, duplicate view, malformed lens or different chassis', () => {
  const w = buildWalker('Rampart')
  const plan = planViews(w)
  assert.throws(() => validatePlan(plan, 'War Ox'))
  for (const corrupt of [
    p => p.views[1].span *= 1.01,
    p => p.views.splice(2,1),
    p => p.views.push(p.views[1]),
    p => p.views[2].yaw = 85,
    p => p.views[6].distance = -1,
    p => p.views[5].target[1] = NaN,
  ]) {
    const candidate = structuredClone(plan)
    corrupt(candidate)
    assert.throws(() => validatePlan(candidate, w.name))
  }
  assert.throws(() => buildWalker('Rampart','WOX-1'))
  assert.throws(() => buildWalker('missing'))
  w.rig.dispose()
})

test('supplementary profiles separate the guns and frame the Breach refit at the same scale', () => {
  const stock = buildWalker('Rampart'), refit = buildWalker('Rampart', 'RMP-B')
  const plan = planViews(stock)
  for (const view of plan.views.slice(1,3)) plan.views.push({
    ...view, name: view.name+'-offset', yaw: view.yaw*.85, pitch:10, span:view.span*1.15,
  })
  validatePlan(plan, stock.name)
  for (const {rig} of [stock,refit]) {
    for (const v of plan.views.filter(v=>v.span)) assert(extent(rig, lensFor(v,1.2)) < 1, v.name)
    rig.dispose()
  }
})

test('muzzle depth changes under a refit that preserves both front landmarks', () => {
  const stock = buildWalker('Rampart'), breach = buildWalker('Rampart', 'RMP-B')
  const { width, height, views } = planViews(stock)
  const [front, port, starboard] = views.slice(0, 3).map(v => lensFor(v, width / height))
  const pixel = (p, camera) => {
    const { x, y } = p.clone().project(camera)
    return [(1+x)*width/2, (1-y)*height/2]
  }
  // Projected outlet centers on the original 1080 by 900 images.
  const portColumns = [[349.57, 139.02], [142.90, 368.77]]
  try {
    for (const [fit, {rig}] of [stock, breach].entries()) {
      rig.root.updateMatrixWorld(true)
      for (const slot of [0,1]) {
        const p = rig.muzzle(slot, 0, new Vector3())
        const [x,y] = pixel(p, front), [left,row] = pixel(p, port), [right] = pixel(p, starboard)
        assert(Math.abs(x - [781.40,298.60][slot]) < .5)
        assert(Math.abs(y - 365.72) < .5 && Math.abs(row-y) < 1e-5)
        assert(Math.abs(left - portColumns[fit][slot]) < .5)
        assert(Math.abs(left + right - width) < 1e-5)
      }
    }
  } finally {
    stock.rig.dispose()
    breach.rig.dispose()
  }
})

test('a coating swap preserves the shape, socket positions and other instances', () => {
  const a = buildWalker(12, 'stock', { team:0, wing:1 })
  const b = buildWalker(12, 'stock', { team:1, wing:2 })
  const original = a.model.attributes
  assert.equal(original.position.array, b.model.attributes.position.array)
  assert.notDeepEqual(original.pigment.array, b.model.attributes.pigment.array)
  const before = original.pigment.array.slice()
  const c = buildWalker(12, 'stock', { team:0, wing:1 })
  assert.deepEqual(before,c.model.attributes.pigment.array)
  const m = (rig,i) => rig.muzzle(i,0,new Vector3())
  for (let i=0; i<4; i++) assert.deepEqual(m(a.rig,i),m(b.rig,i))
  for (const instance of [a,b,c]) instance.rig.dispose()
})

test('a lost arm removes its slide from the active hardpoints without suppressing the other gun', () => {
  for (const name of ['Kite','Rampart','War Ox']) {
    const {rig} = buildWalker(name)
    for (let i=0; i<2; i++) {
      const arms = [1,1]
      arms[i]=0
      rig.update(1/60,{limbs:{arms}})
      assert.equal(rig.arm(i).pivot.scale.x,0)
      assert.equal(rig.muzzles[i].visible,false)
      rig.fire(i)
      assert.equal(rig.arm(i).slide.position.z,0)
      rig.fire(1-i)
      assert(rig.muzzles[1-i].visible)
      assert(rig.arm(1-i).slide.position.length()>0)
    }
    rig.dispose()
  }
})
