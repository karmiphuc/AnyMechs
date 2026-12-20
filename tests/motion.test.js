import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three/webgpu'
import { arsenal, frames } from '../src/catalog.js'
import { createRig } from '../src/rig.js'

function walker(index, id = 35) {
  return createRig(index, 0, frames[index].stock.map(k => arsenal[k]), id)
}

function clearance(rig, ground, feet) {
  rig.root.updateMatrixWorld(true)
  const { skeleton, geometry } = rig.root.children[0]
  const { position, skinIndex } = geometry.attributes
  const poses = skeleton.bones.map((b, i) => new Matrix4().multiplyMatrices(b.matrixWorld, skeleton.boneInverses[i]))
  const v = new Vector3()
  let min = Infinity
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(poses[skinIndex.getX(i)])
    const h = v.y - ground(v.x, v.z)
    min = Math.min(min, h)
    if (feet) {
      const bone = skeleton.bones[skinIndex.getX(i)]
      if (bone.name === 'ankle') feet.set(bone, Math.min(h, feet.get(bone) ?? Infinity))
    }
  }
  return min
}

test('the struts load first, the hull hits later and the wreck stays put across pause and LOD changes', () => {
  const ground = (x, z) => x * .12 - z * .16
  for (const index of [13, 17]) {
    const rig = walker(index)
    const mesh = rig.root.children[0]
    const hits = []
    let t = 0
    const pose = { dead: true, ground, onContact: (p, force) => hits.push({ t, p, force }) }
    rig.update(0, { ground })
    const start = rig.vent(null, new Vector3()).y
    for (let i = 0; i < 100; i++) {
      t = (i + 1) / 30
      rig.update(1 / 30, pose)
      if (i === 32) {
        const before = rig.vent(null, new Vector3())
        for (let n = 0; n < 20; n++) rig.update(0, pose)
        assert.ok(before.distanceTo(rig.vent(null, new Vector3())) < 1e-5)
      }
    }
    assert.equal(hits.length, 2)
    const [first, last] = hits
    assert.ok(first.t > .55 && last.t > first.t + .25 && last.t < 2.6)
    for (const { p } of hits) assert.equal(p.y, ground(p.x, p.z))
    if (index !== 17) {
      assert.ok(last.force > first.force && first.p.distanceTo(last.p) > 2)
      assert.ok(mesh.quaternion.angleTo(rig.root.quaternion) > .7)
    }
    const height = clearance(rig, ground)
    assert.ok(Math.abs(height) < .1, rig.root.name + ' terrain offset ' + height)
    const rest = rig.vent(null, new Vector3())
    assert.ok(start - rest.y > 1.9)
    rig.update(20, { ...pose, distance: 810 })
    assert.deepEqual(rig.vent(null, new Vector3()), rest)
    assert.equal(hits.length, 2)
    rig.dispose()
  }
})

test('a collapsed four-legged deck bears on both sides instead of balancing on one folded shin', () => {
  for (const index of [7, 14, 16, 17]) {
    const rig = walker(index)
    rig.root.rotation.y = .87
    for (const ground of [() => 0, (x, z) => -.12 * x + .16 * z]) {
      const hits = [], feet = new Map()
      rig.update(0, { ground })
      for (let i = 0; i < 90; i++) rig.update(1 / 30, { ground, dead: true, onContact: p => hits.push(p) })
      assert.equal(hits.length, 2)
      assert.ok(hits[0].distanceTo(hits[1]) > 4, rig.root.name)
      assert.ok(Math.abs(clearance(rig, ground, feet)) < .08)
      assert.equal(feet.size, 4)
      for (const h of feet.values()) assert.ok(Math.abs(h) < .08, rig.root.name + ' foot gap ' + h)
      rig.update(1)
    }
    rig.dispose()
  }
})

test('unpowered mounts ignore targeting and long barrels stop against the ground', () => {
  const a = walker(19), b = walker(19)
  const ground = () => 0
  const strikes = []
  const tip = (r, i) => r.muzzles[i].getWorldPosition(new Vector3())
  const pose = { ground, dead: true, onWeaponContact: (p, force) => strikes.push({ p, force }) }
  let previous = tip(a, 0), impact
  for (let n = 0; n < 210; n++) {
    a.update(1 / 30, { ...pose, onContact: () => { impact = n } })
    b.update(1 / 30, { ground, dead: true, engaging: true, yaw: Math.sin(n), pitch: Math.cos(n) * .6 })
    const next = tip(a, 0)
    assert.ok(next.distanceTo(tip(b, 0)) < 1e-5)
    assert.ok(next.distanceTo(previous) < 1.2, 'barrel jumped on a single frame')
    previous = next
    if (n === 68) {
      for (let j = 0; j < 20; j++) a.update(0, pose)
      assert.deepEqual(tip(a, 0), next)
    }
  }
  assert.ok(impact > 45 && impact < 80)
  assert.ok(strikes.length > 0 && strikes.length <= 2)
  for (const { p, force } of strikes) {
    assert.equal(p.y, ground(p.x, p.z))
    assert.ok(force > 0 && force < .4)
  }
  for (const i of [0, 1]) {
    const pivot = a.arm(i).pivot.getWorldPosition(new Vector3())
    assert.ok(tip(a, i).y < pivot.y - 1 && tip(a, i).y > 0)
  }
  assert.ok(Math.abs(clearance(a, ground)) < .08)
  a.update(.5, pose)
  assert.deepEqual(tip(a, 0), previous)
  a.dispose()
  b.dispose()
})

test('offset shoulder pods settle to the same hinge angle at 30 and 120 fps', () => {
  function drop(fps) {
    const rig = walker(16)
    const pose = { ground: () => 0 }
    rig.update(0, pose)
    pose.dead = true
    for (let i = 0; i < fps * 5; i++) rig.update(1 / fps, pose)
    const tips = rig.muzzles.slice(2).map(p => p.getWorldPosition(new Vector3()))
    rig.dispose()
    return tips
  }
  const slow = drop(30), fast = drop(120)
  assert.equal(slow.length, 2)
  for (const i of [0, 1]) assert.ok(slow[i].distanceTo(fast[i]) < .05)
})

test('the free leg settles after hull impact without rolling the chassis or sliding the planted foot', () => {
  const ground = (x, z) => -.12 * x + .16 * z
  for (const fps of [30, 120]) {
    const rig = walker(13, 34)
    const mesh = rig.root.children[0]
    const feet = mesh.skeleton.bones.filter(b => b.name === 'ankle')
    const read = () => feet.map(foot => foot.getWorldPosition(new Vector3()))
    const contacts = []
    const pose = { ground, dead: true, onContact: p => contacts.push(p) }
    let first, rest, last = read()
    for (let n = 0; n < fps * 7; n++) {
      rig.update(1 / fps, pose)
      const current = read()
      if (contacts.length === 2) {
        first ??= current
        assert.ok(current[0].distanceTo(last[0]) * fps < 16, 'foot snapped back after impact')
      }
      if (n === fps * 3) rest = mesh.matrixWorld.clone()
      last = current
    }
    assert.equal(contacts.length, 2)
    assert.ok(last[0].distanceTo(first[0]) > .65)
    assert.ok(last[1].distanceTo(first[1]) < .12)
    assert.deepEqual(mesh.matrixWorld, rest)
    assert.ok(Math.abs(clearance(rig, ground)) < .08)
    rig.update(2, { ...pose, distance: 850 })
    assert.deepEqual(read(), last)
    rig.dispose()
  }
})

test('a missing flank settles on the same side at near and far distances and different frame rates', () => {
  const ground = (x, z) => -.18 * x + .04 * z
  function drop(fps, distance, side) {
    const rig = walker(13)
    const limbs = { arms: [1, 1], sides: [1, 1], legs: [1, 1] }
    limbs.arms[side] = limbs.sides[side] = 0
    const contacts = []
    const pose = { dead: true, ground, distance, limbs, onContact: p => contacts.push(p) }
    for (let i = 0; i < fps * 3; i++) rig.update(1 / fps, pose)
    const core = rig.vent(null, new Vector3())
    assert.equal(contacts.length, 2)
    assert.ok(core.x * (side ? 1 : -1) > 1)
    assert.equal(rig.muzzles[side].visible, false)
    assert.equal(rig.muzzles[side + 2].visible, false)
    rig.dispose()
    return core
  }
  for (const side of [0, 1]) assert.ok(drop(30, 42, side).distanceTo(drop(120, 740, side)) < .04)
})

test('a pilot kill holds longer than broken legs, airborne wrecks wait and buried ones stay pinned', () => {
  const rig = walker(6)
  const disabled = { dead: true, limbs: { head: 0, legs: [1, 1], survivingCore: .85 } }
  let hits = 0
  disabled.onContact = () => hits++
  rig.update(2.1, { ...disabled, air: 8 })
  assert.equal(hits, 0)
  rig.update(.5, disabled)
  assert.equal(hits, 0)
  rig.update(2.5, disabled)
  assert.equal(hits, 2)
  rig.update(1)
  assert.ok(rig.root.children[0].quaternion.angleTo(rig.root.quaternion) < 1e-6)
  rig.update(2.8, { ...disabled, buried: true })
  assert.equal(hits, 2)
  rig.update(1)
  const loss = (legs, head) => {
    let first = 0
    for (let i = 1; i <= 120 && !first; i++) {
      rig.update(1 / 60, { dead: true, limbs: { legs, head, survivingCore: .85 }, onContact: () => first = i })
    }
    rig.update(1)
    return first
  }
  const head = loss([1, 1], 0), legs = loss([0, 0], 1)
  assert.ok(legs > 0 && legs < head)
  rig.dispose()
})

const step = 1 / 60
const make = index => walker(index, 12)

test('the hydraulic pins stay seated through takeoff and landing, then the knees straighten', () => {
  const a = new Vector3(),
    b = new Vector3()
  for (const frame of frames) {
    const rig = make(frame.index)
    const { root } = rig
    const thighs = root.children[0].skeleton.bones.filter((bone) => bone.name === 'femur')
    const legs = thighs.map((thigh) => {
      const shin = thigh.getObjectByName('tibia')
      const knee = thigh.getObjectByName('knee-ram').position
      const heel = thigh.getObjectByName('ankle-ram').position
      return {
        shin,
        knee,
        heel,
        ankle: shin.getObjectByName('ankle'),
        kneePin: thigh.getObjectByName('knee-pin'),
        heelPin: thigh.getObjectByName('heel-pin'),
      }
    })
    const angles = () => legs.map(({ shin }) => Math.abs(shin.rotation.x))
    const resting = angles()
    for (let i = 0; i < 240; i++) {
      const t = Math.min(1, i / 120)
      const air = 72 * t * (1 - t)
      root.position.y = air
      rig.update(step, { air, speed: i < 120 ? frame.speed : 0, ground: () => 0 })
      root.updateMatrixWorld(true)
      if (i === 60)
        assert.ok(
          angles().every((angle, j) => angle > resting[j]),
          root.name + ' failed to tuck'
        )
      for (const { shin, knee, heel, ankle, kneePin, heelPin } of legs) {
        shin.localToWorld(a.set(knee.x, ankle.position.y * 0.78, knee.z))
        assert.ok(a.distanceTo(kneePin.getWorldPosition(b)) < 1e-6, root.name + ' lost knee pin')
        ankle.localToWorld(a.set(0, 0, heel.z * 1.3))
        assert.ok(a.distanceTo(heelPin.getWorldPosition(b)) < 1e-6, root.name + ' lost heel pin')
      }
    }
    assert.ok(
      angles().every((angle, j) => Math.abs(angle - resting[j]) < 0.062),
      root.name + ' stayed crouched'
    )
    rig.dispose()
  }
})

test('copies independently aim, recoil, change LOD and collapse', () => {
  const a = make(12),
    b = make(12)
  const tip = (r) => r.muzzles[1].getWorldPosition(new Vector3())
  const start = tip(b)
  a.fire(1)
  assert.ok(tip(a).distanceTo(start) > 0.3)
  a.update(1, { pitch: 0.27, yaw: 0.81, distance: 600 })
  assert.ok(tip(a).distanceTo(start) > 2)
  const heading = new Vector3(0, 0, -1).transformDirection(a.muzzles[1].matrixWorld)
  assert.ok(Math.abs(heading.y - Math.sin(0.27)) < 0.0001)
  assert.equal(tip(b).distanceTo(start), 0)
  assert.ok(a.root.children[0].geometry.drawRange.count < b.root.children[0].geometry.drawRange.count)
  a.update(1, { dead: true })
  assert.ok(tip(a).y < tip(b).y - 1)
  a.dispose()
  b.dispose()
})

test('each damaged leg drags while the opposite foot steps, then a second loss folds the chassis', () => {
  for (const frame of frames) {
    const rig = make(frame.index)
    const mesh = rig.root.children[0]
    const pelvis = mesh.skeleton.getBoneByName('pelvis')
    const tower = mesh.skeleton.getBoneByName('turret-ring')
    const ankles = mesh.skeleton.bones.filter((b) => b.name === 'ankle')
    const ankleY = (i) => ankles[i].matrixWorld.elements[13] / mesh.scale.y - 0.86
    for (let i = 0; i < ankles.length; i++) {
      const limbs = { arms: [1, 1], legs: ankles.map((_, j) => +(i !== j)) }
      const side = i % 2 ? 1 : -1
      rig.update(1)
      const rest = pelvis.position.y
      const knee = ankles[i].parent
      const straight = Math.abs(knee.rotation.x)
      rig.update(0.25, { limbs })
      assert.ok(pelvis.position.y < rest - 0.35 && pelvis.position.x * side < -0.15)
      assert.ok(tower.rotation.z * side < -0.09)
      assert.ok(Math.abs(knee.rotation.x) > straight + 0.25)
      let lift = 0
      for (let j = 0; j < 120; j++) {
        rig.update(step, { limbs, speed: frame.speed * 0.25 })
        rig.root.updateMatrixWorld(true)
        assert.ok(Math.abs(ankleY(i)) < 1e-6, rig.root.name + ' raised a broken leg')
        lift = Math.max(lift, ankleY(i ^ 1))
      }
      assert.ok(lift > 0.45, rig.root.name + ' stopped stepping')
      limbs.legs[i ^ 1] = 0
      rig.update(0.3, { limbs })
      const folding = pelvis.position.y
      rig.update(0.7, { limbs })
      rig.root.updateMatrixWorld(true)
      assert.ok(pelvis.position.y < folding - 0.6 && pelvis.position.y < rest - 2.8)
      assert.ok(tower.rotation.x < -0.3 && tower.rotation.z * side < 0)
      assert.ok(rig.muzzles.every((tip) => tip.matrixWorld.elements[13] > 0))
      assert.ok(mesh.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
      rig.update(1)
      assert.ok(Math.abs(pelvis.position.y - rest) < 0.03)
    }
    rig.dispose()
  }
})
