import * as THREE from 'three/webgpu'
import { Fn, normalGeometry, normalLocal, positionLocal, uniform } from 'three/tsl'
import { Forge, armorMaterial, sectionDamage, palette } from './rig/forge.js'
import { repaintRig } from './rig/livery.js'
import { undercarriage, solveKnee } from './rig/parts.js'
import { superstructure } from './rig/hull.js'
import { mount } from './rig/weapons.js'
import { frames } from './catalog.js'
import { deckGround, startFall, topple } from './rig/wreck.js'
import { release, restore, swingLimbs } from './rig/passive.js'
const isLeg = part => part >= 3 && part <= 6
const HEAD = 9

// Height, hip height, half track, shoulder span, armor scale, knee direction,
// deck, prow depth, shoulder flare, rack stagger, mast, exhaust, stabilizer.
const patterns = [
  ['Kite', 10.1, 6.82, 1.27, 2.88, 0.73, -1, 3.29, 1.14, 1.03, 0.23, 1.12, 'single', 'blade'],
  ['Vireo', 10.4, 7.47, 0.89, 2.46, 0.72, 1, 3.81, 0.84, 0.93, -0.33, 2.31, 'inline', 'dish'],
  ['Harrier', 10.5, 5.39, 1.57, 3.22, 0.81, -1, 3.51, 0.83, 1.23, 0.03, 0.86, 'duo', 'wing'],
  ['Shrike', 10.7, 6.79, 1.16, 2.73, 0.74, -1, 3.31, 1.23, 1.07, 0.04, 1.53, 'single', 'swept'],
  ['Kestrel', 11.1, 6.39, 1.11, 2.82, 0.77, 1, 4.27, 0.92, 1.19, 0.41, 1.21, 'offset', 'vane'],
  ['Nomad', 11.3, 6.37, 1.22, 2.94, 0.89, 1, 3.82, 0.93, 1.01, 0.18, 1.04, 'triad', 'rack'],
  ['Lancer', 11.8, 7.21, 1.16, 2.77, 0.82, 1, 4.09, 1.21, 0.94, -0.36, 1.46, 'inline', 'blade'],
  ['Prowler', 10.2, 4.65, 1.68, 3.23, 0.88, -1, 3.38, 1.29, 1.17, 0.01, 0.71, 'duo', 'swept'],
  ['Jackal', 11.9, 5.91, 1.28, 3.27, 0.92, -1, 3.61, 1.18, 1.12, -0.25, 1.13, 'triad', 'ear'],
  ['Corsair', 12.1, 6.29, 1.27, 3.39, 0.91, 1, 3.67, 0.93, 1.29, 0.39, 1.68, 'offset', 'dish'],
  ['Bastion', 12.5, 5.42, 1.81, 3.56, 1.06, -1, 4.08, 1.12, 1.27, -0.13, 0.92, 'split', 'rack'],
  ['Marshal', 12.9, 7.15, 1.16, 3.16, 0.99, 1, 4.38, 0.97, 1.13, 0.37, 1.42, 'triad', 'dish'],
  ['Rampart', 13.3, 7.12, 1.36, 3.49, 1.05, 1, 3.34, 1.0, 1.19, -0.15, 1.81, 'duo', 'cowl'],
  ['Sovereign', 13.5, 7.96, 1.22, 3.67, 1.01, 1, 4.28, 0.96, 1.32, 0.07, 2.07, 'inline', 'wing'],
  ['War Ox', 11.6, 4.75, 1.83, 3.92, 1.09, -1, 3.35, 1.29, 1.26, 0.21, 1.01, 'duo', 'horn'],
  ['Monolith', 14.1, 6.63, 1.47, 3.42, 1.12, 1, 4.66, 0.89, 1.11, -0.42, 1.78, 'offset', 'stack'],
  ['Citadel', 12.8, 4.88, 2.16, 4.12, 1.18, 1, 4.51, 1.04, 1.27, 0.11, 0.87, 'quad', 'rack'],
  ['Leviathan', 14.6, 5.48, 1.72, 3.86, 1.16, -1, 4.11, 1.44, 1.09, 0.43, 1.19, 'split', 'swept'],
  ['Dreadnought', 15.4, 5.57, 1.64, 4.37, 1.23, 1, 3.77, 1.22, 1.32, 0.01, 1.23, 'quad', 'stack'],
  ['Colossus', 16.0, 6.73, 2.26, 4.07, 1.24, 1, 4.65, 0.94, 1.27, -0.12, 1.62, 'split', 'horn'],

]

export const CHASSIS_NAMES = patterns.map((p) => p[0])
export const CHASSIS_HEIGHTS = patterns.map((p) => p[1])

export const tandemSpacing = { 7: 3.12, 14: 3.7, 16: 3.73, 17: 4.67 }
const cache = new Map()
export function bakeRig(index, team, weapons, number) {
  const key = [index, number, ...weapons.map((w) => [w.id, w.kind, w.color, w.count].join('/'))].join(',')
  if (cache.has(key)) return cache.get(key)[team]
  const p = palette(false)
  const [data, f] = standardRig(index, weapons, number, p)
  if (cache.size >= 4) cache.delete(cache.keys().next().value)
  // Identical loadouts share every mesh buffer except team colours.
  const attributes = { ...data.attributes, pigment: f.repaint(data.attributes.pigment) }
  const pair = [data, { ...data, attributes }]
  cache.set(key, pair)
  return pair[team]
}

function standardRig(index, weapons, number, p) {
  const [name, height, seat, stance, span, girth, bend, deck, prow, flare, lift, mast, pack, fin] = patterns[index]
  const tandem = tandemSpacing[index] || 0
  const hip = 0.86 + (seat - 0.86) * (tandem ? 1.167 : bend < 0 ? 1.126 : 1.102)
  const family = index
  const splay = girth * (tandem ? 1.04 : family >= 10 ? 1.12 : family >= 5 ? 0.923 : 0.78)
  const cfg = {
    index,
    name,
    hip,
    stance: stance * 1.23,
    splay,
    span,
    girth,
    bend,
    deck,
    prow,
    flare,
    lift,
    mast,
    markSide: index % 3 === 2 ? 1 : -1,
    offset: index === 12 ? 0.218 : Math.sin(index * 1.67) * 0.337,
    pack,
    fin,
    number,
    tandem,
    jets: frames[index].fuel > 0,
  }
  const top = Math.max(deck * 0.89 + mast * 0.79 + 0.551, deck + 1.451 * girth + 0.31 * Math.abs(lift))
  const scale = height / (hip + 1.013 + top)
  const f = new Forge(scale, p, palette(true))
  const lower = undercarriage(f, p, cfg)
  const upper = superstructure(f, p, cfg, lower.pelvis)
  const arms = weapons.map((w, i) => mount(f, p, cfg, upper.tower, i, w))
  const data = { ...f.bake(), ...lower, ...upper, arms, cfg, height, name, scale }
  return [data, f]
}

const clamp = THREE.MathUtils.clamp
const tau = Math.PI * 2
export function createRig(index, team, weapons, number = 1, livery) {
  const model = bakeRig(index, team, weapons, number)
  return rigInstance(repaintRig(model, livery), weapons, number, false)
}

// The hull, toes and weapon tips can be well outside the nominal height.
// All vertices on these rigid assemblies are assigned to one bone.
export function projectedBounds(rig, camera) {
  rig.root.updateMatrixWorld(true)
  const mesh = rig.root.children[0]
  const { bones, boneInverses } = mesh.skeleton
  const { position, skinIndex } = mesh.geometry.attributes
  const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const poses = bones.map((bone, i) => projection.clone().multiply(bone.matrixWorld).multiply(boneInverses[i]))
  const box = new THREE.Box3(),
    v = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(poses[skinIndex.getX(i)])
    box.expandByPoint(v)
  }
  return box
}

export const SCAR_COUNT = 3

export function rigInstance(model, weapons, number, poseOnly) {
  const { height, scale, upper, lower, end, cfg } = model
  const root = new THREE.Group()
  root.name = model.name + '-' + number
  const state = poseOnly ? { value: new THREE.Vector4() } : uniform(new THREE.Vector4(0, 1, 0, -10))
  const scars = Array.from({ length: SCAR_COUNT }, () => ({ point: new THREE.Vector4(0, -100, 0, 0), part: -1 }))
  let nextScar = 0
  const plates = new THREE.Vector4(0, 0, scale / height, cfg.hip * scale / height - .06)
  const mat = poseOnly ? null : armorMaterial(state, sectionDamage(state.w, uniform(plates)), null,
    uniform(model.wear ?? 0), scars.map(s => uniform(s.point))).mat
  const geometry = poseOnly ? null : new THREE.BufferGeometry()
  if (geometry) {
    // Share baked arrays while giving each renderer allocation its own lifetime.
    const attribute = (a) => new THREE.BufferAttribute(a.array, a.itemSize, a.normalized)
    for (const [name, attr] of Object.entries(model.attributes)) geometry.setAttribute(name, attribute(attr))
    geometry.setIndex(attribute(model.index))
  }
  const mesh = poseOnly ? new THREE.Group() : new THREE.SkinnedMesh(geometry, mat)
  if (!poseOnly) {
    // A severed arm skins to a single point. Keep its vertex normals finite
    // for the shadow pass even though its triangles cover no pixels.
    mat.positionNode = Fn(() => {
      normalLocal.assign(normalLocal.dot(normalLocal).equal(0).select(normalGeometry, normalLocal))
      return positionLocal
    })()
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cfg.hip, 0), 13.5)
  }
  root.add(mesh)
  const bones = []
  for (const spec of model.bones) {
    const bone = new THREE.Bone()
    bone.name = spec.name
    bone.position.set(spec.x, spec.y, spec.z)
    const parent = bones[spec.parent] ?? mesh
    parent.add(bone)
    bones.push(bone)
  }
  const skeleton = poseOnly ? null : new THREE.Skeleton(bones)
  if (skeleton) mesh.bind(skeleton)
  mesh.scale.setScalar(scale)
  const pelvis = bones[model.pelvis.index],
    tower = bones[model.tower.index],
    sensor = bones[model.sensor.index]
  const legs = model.legs.map(({ thigh, shin, foot, ram, rod, kRam, kRod, side, bend }) => ({
    thigh: bones[thigh.index],
    shin: bones[shin.index],
    foot: bones[foot.index],
    ram: bones[ram?.index],
    rod: bones[rod?.index],
    kRam: bones[kRam?.index],
    kRod: bones[kRod?.index],
    side,
    bend,
  }))
  const muzzles = []
  const guns = model.arms.map(({ pivot, slide, link, length, optics, kick: travel }, i) => {
    const tip = new THREE.Object3D()
    tip.name = 'muzzle-' + i
    tip.position.z = -length
    if (optics) for (const [x, y] of optics) {
      const lens = new THREE.Object3D()
      lens.position.set(x, y, 0)
      tip.add(lens)
    }
    bones[slide.index].add(tip)
    muzzles.push(tip)
    const kind = weapons[i].kind
    const kick = { cannon: 0.64, mortar: 0.63, rail: 0.54, scatter: 0.52, rapid: 0.23, melee: -0.88 }[kind] ?? 0.14
    return {
      pivot: bones[pivot.index],
      slide: bones[slide.index],
      link: link && bones[link.index],
      length,
      kick: travel ?? kick,
      axisY: 0, axisZ: 1,
      kind,
      recoil: 0,
    }
  })

  const shoe = {}
  let phase = (number * 0.61803398875) % 1,
    blend = 0,
    crippled,
    limp = 0,
    collapse = 0,
    wreck,
    lastPitch = 0,
    momentum = 0,
    clock = number * 0.713,
    airborne = 0
  let lastAir = 0,
    landing = 0
  function update(dt, pose) {
    // A heavy barrel can travel most of a metre between frames. Shorten
    // the contact steps only while a wreck is moving and cap work on stalls.
    if (dt <= .02 || !pose?.dead || pose.buried || (wreck && !wreck.passive)) return poseRig(dt, pose)
    const steps = Math.min(3, Math.ceil(dt / .02))
    for (let i = 0; i < steps; i++) poseRig(dt / steps, pose)
  }
  function poseRig(
    dt,
    {
      speed = 0,
      gait,
      turn = 0,
      yaw = 0,
      pitch = 0,
      heat = 0,
      damage = 0,
      limbs,
      shock,
      dead = false,
      ground,
      distance = 0,
      air = 0,
      vy = 0,
      burial,
      recovery = 0,
      buried = false,
      onContact,
      onWeaponContact,
    } = {}
  ) {
    const lod = distance > height * 19 ? 0 : distance > height * 6.7 ? 1 : 2
    geometry?.setDrawRange(0, end[lod])
    clock += dt
    for (const s of scars) if (s.point.w) s.point.w = Math.max(0, s.point.w - dt * 1.12)
    plates.x = 1 - (limbs?.sides?.[0] ?? 1)
    plates.y = 1 - (limbs?.sides?.[1] ?? 1)
    const rate = 1 - Math.exp(-dt * 13)
    const lost = limbs?.legs?.indexOf(0) ?? -1
    const legKill = lost >= 0 && limbs.legs.indexOf(0, lost + 1) >= 0
    if (!legKill || !crippled) crippled = legs[lost]
    dead ||= legKill
    if (wreck) {
      if (dead && !buried && (!dt || !wreck.passive)) return
      if (wreck.passive) restore(wreck.passive)
      if (dead && !buried && wreck.settled) {
        wreck.t += dt
        swingLimbs(wreck, root, ground, dt, onWeaponContact)
        return
      }
    }
    limp = crippled ? Math.min(1, limp + dt * 5) : 0
    if (dead && !buried) {
      const failed = crippled?.side || (limbs?.sides?.[0] === 0 ? -1 : limbs?.sides?.[1] === 0 ? 1 : 0)
      if (!wreck) {
        wreck = startFall(model, root, number, failed, momentum, shock, legKill, limbs?.survivingCore)
        wreck.yaw = tower.rotation.y + pelvis.rotation.y
        wreck.passive = release(model, bones, guns, legs, muzzles, limbs)
      }
      yaw = wreck.yaw
      pitch = lastPitch
      if (!air) wreck.t += dt
      collapse = clamp((wreck.t - wreck.delay) / wreck.buckle, 0, 1)
    } else {
      if (wreck) {
        for (const gun of guns) {
          gun.pivot.quaternion.identity()

        }
        mesh.quaternion.identity()
        mesh.position.set(0, 0, 0)
        wreck = null
      }
      momentum = speed
      lastPitch = pitch
      collapse = clamp(collapse + (buried ? dt * 1.91 : -dt * 2), 0, 1)
    }
    airborne += (clamp(air * 0.77, 0, 1) - airborne) * rate
    if (dt > 0 && lastAir > 0 && air <= 0) landing = Math.min(0.47, (0.026 * lastAir) / dt)
    lastAir = air
    landing *= Math.exp(-dt * 7.5)
    const stamp = !dead && burial && !limp ? THREE.MathUtils.smoothstep(-vy, 0, 11) : 0
    const tuck = Math.min(airborne, air * 1.35) * (1 - stamp)
    const loadDown = recovery ? THREE.MathUtils.smoothstep(recovery, .08, .87) : 0
    if (model.engines) {
      for (const { pivot, side } of model.engines)
        bones[pivot.index].rotation.set(-tuck * 1.54, -side * .12, 0, 'ZXY')
    }
    const walk = dead ? 0 : speed / scale
    const spin = dead ? 0 : turn
    const track = cfg.stance + cfg.splay
    const velocity = Math.max(Math.abs(walk), Math.abs(spin) * track)
    blend += (Math.min(1, velocity * 0.56) - blend) * rate
    const stride = Math.min(model.strideLimit, 1.84 + velocity * 0.194) * (1 - limp * 0.31)
    const cadence = Math.min(2.63 - limp * 1.19, (velocity * 0.5) / (stride * Math.max(blend, 0.2)))
    if (gait) gait.advance(dt, walk, spin)
    phase = gait ? gait.phase : (phase + cadence * dt) % 1
    // Shorten the stance phase at sprint speeds so the loaded foot keeps
    // travelling backwards at ground speed without overextending the leg.
    const stance = clamp((cadence * stride * blend) / Math.max(0.01, velocity), 0.31, 0.5)
    const travel = (gait ? gait.weight * (1 - collapse) : blend) * (1 - airborne)
    const lift = Math.sin(phase * tau)
    const idle = Math.sin(clock * 1.58) * (1 - blend) * (1 - collapse)
    const fall = collapse * collapse * (wreck ? 1 : 3 - 2 * collapse)
    const groundWeight = (1 - airborne) * (1 - fall)
    const surface = ground
    if (wreck?.deck && ground && fall) ground = deckGround(wreck, root, ground, fall)
    const loose = wreck && !cfg.tandem ? THREE.MathUtils.smoothstep(
      (wreck.t - wreck.delay - wreck.buckle) / wreck.duration, .21, 1.16) : 0
    const brace = limp * (1 - fall)
    const sideHit = crippled?.side ?? 0
    const axle = Math.sign(crippled?.thigh.position.z ?? 0)
    // Shift the hips over the working side. The deck dips each time the
    // sound foot opposite the failed strut lifts off the ground.
    const load = Math.max(0, (axle > 0 ? sideHit : -sideHit) * lift) * travel
    const shift = wreck ? wreck.lean * track * fall * (cfg.tandem ? .14 : .69) : 0
    const sway = -lift * travel * 0.219 - sideHit * brace * cfg.girth * 0.31 + shift
    // Compress just after touchdown, then rise as the loaded leg straightens.
    const compressionWave = gait ? Math.cos((phase - .025) * tau * 2) : 0
    const bob = (gait ? -.46 - .13 * compressionWave : -.31 + .119 * lift * lift) * travel + idle * .009
    // Lead the step with the hip socket while the turret stays on target.
    const hipYaw = gait ? gait.hipYaw() * groundWeight * (1 - limp) : 0
    const hipCos = gait ? Math.cos(hipYaw) : 1, hipSin = gait ? Math.sin(hipYaw) : 0
    if (gait) pelvis.rotation.y = hipYaw
    // Let both knees fold under the hull. A long tandem deck needs a
    // shallower pitch to keep the nose and low gun mounts above ground.
    const drop = wreck?.drop ?? (legKill ? Math.max(2.9, cfg.hip - 0.42 - cfg.girth * 2.4) : 2.85)
    const slump = wreck ? (legKill ? .42 : .213) : legKill ? (cfg.tandem ? 0.36 : 0.52) : 0.669
    let hipY = cfg.hip + bob - fall * drop - landing - brace * (cfg.hip * 0.093 + load * 0.18)
    hipY -= 1.46 * loadDown + (burial?.hit ? .58 : 0)
    const cosY = Math.cos(root.rotation.y),
      sinY = Math.sin(root.rotation.y)
    for (const leg of legs) {
      const { side, thigh } = leg
      const baseZ = thigh.position.z
      const cycle = (phase + ((side === 1) !== (!!cfg.tandem && baseZ > 0) ? 0.5 : 0)) % 1
      const progress = Math.max(0, cycle - stance) / (1 - stance)
      const swing = Math.sin(progress * Math.PI)
      const t = cycle < stance ? cycle / stance : Math.cos(progress * Math.PI) * 0.5 + 0.5
      const strideRatio = clamp((walk + spin * side * track) / Math.max(velocity, 0.01), -1.14, 1.14)
      const drag = leg === crippled ? brace : 0
      let sweep = (t - 0.5) * stride * travel * strideRatio
      if (gait) {
        gait.foot(side, shoe)
        sweep = shoe.z * groundWeight
      }
      if (drag) {
        const trail = stride * (0.32 * (1 - travel) + 0.44 * travel * strideRatio)
        sweep += drag * (trail - sweep)
      }
      // The front and rear knees fold out over opposite ends of a long deck.
      const fold = wreck?.deck && !cfg.spread ? -leg.bend * 1.52 : legKill ? -leg.bend * 1.08 : side * 0.801
      let z = sweep + tuck * (0.63 + side * 1.09) + fall * fold + stamp * (.45 * side - .44)
      let x = side * (track + drag * 0.175 * cfg.girth) - spin * baseZ * (t - 0.5) * travel * 0.15
      if (gait) x += (shoe.x - side * track) * groundWeight * (1 - drag)
      if (cfg.spread) {
        // Pair the opposing sockets. Retract both axles in the air and
        // draw a damaged strut under the hull before dragging its shoe.
        const draw = travel * .362 + tuck * .669 + drag * .74
        z = Math.sign(baseZ) * (cfg.spread - draw) + sweep * (1 - drag * .62) + fall * fold
        x -= side * draw
      }
      x -= side * stamp * .64
      const wx = root.position.x + (x * cosY + (z + baseZ) * sinY) * scale
      const wz = root.position.z + ((z + baseZ) * cosY - x * sinY) * scale
      let dy = 0,
        slope = 0,
        bank = 0
      if (ground && air < 0.55) {
        dy = clamp((ground(wx, wz) + air - root.position.y) / scale, -0.69, 1.13)
        if (lod > 0 || wreck) {
          const dx = cosY * scale,
            dz = -sinY * scale
          slope = clamp((ground(wx + dz, wz - dx) - ground(wx - dz, wz + dx)) / (2 * scale), -0.45, 0.45)
          bank = clamp((ground(wx + dx, wz + dz) - ground(wx - dx, wz - dz)) / (2 * scale), -0.4, 0.4)
        }
      }
      const step = (gait ? shoe.lift * 1.5 * groundWeight
        : swing * swing * swing * travel * (0.41 + stride * 0.154)) * (1 - drag)
      const dxHip = x - thigh.position.x * hipCos - sway
      z += thigh.position.x * hipSin
      // Independent suspension travel inside each hip socket keeps the
      // loaded deck level across the two sides of a slope.
      const suspension = cfg.girth * 0.32
      thigh.position.y = clamp(dy * 0.86 - drag * cfg.girth * 0.31, -suspension, suspension)
      const footY = 0.86 + dy - thigh.position.y + step + tuck * (0.87 - side * 0.432)
      // The lowest planted foot limits the hip height. Settle the chassis
      // onto that leg before solving any knees, including both rear legs.
      const maxDown = Math.sqrt(Math.max(0, (upper + lower - 0.008) ** 2 - z * z - dxHip * dxHip))
      hipY = Math.min(hipY, footY + maxDown)
      leg.footY = footY
      leg.dxHip = dxHip
      leg.z = z
      leg.bank = bank
      leg.pitch = slope - tuck * .387 + (gait ? shoe.pitch * groundWeight
        : -swing * travel * .163) * (1 - drag)
      if (gait) {
        // Turn the whole hinge plane at the hip. The shoe holds its world
        // heading and the two hydraulic pairs stay in the plane of the knee.
        leg.yaw = shoe.yaw * groundWeight * (1 - drag)
        const c = Math.cos(leg.yaw), s = Math.sin(leg.yaw)
        leg.dxHip = dxHip * c - z * s
        leg.z = dxHip * s + z * c
        leg.pitch += slope * (c - 1) - bank * s
        leg.bank = bank * c + slope * s
      }
    }
    // The first fold buckles the legs. The follow-through drives the
    // wreck under the footplates while its upper fittings stay visible.
    const sink = buried ? THREE.MathUtils.smoothstep(collapse, .15, 1) * height * .39 / scale : 0
    pelvis.position.set(sway, hipY - sink, 0)
    for (const leg of legs) {
      const { thigh, shin, foot, bend, dxHip, z, bank, footY } = leg
      const down = hipY - footY
      const reach = Math.hypot(down, dxHip)
      const d = clamp(Math.hypot(reach, z), 0.6, upper + lower - 0.002)
      const knee = Math.acos(clamp((d * d - upper * upper - lower * lower) / (2 * upper * lower), -1, 1))
      const flex = Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee))
      if (cfg.spread) {
        // A radial leg swings in the plane from its socket to the planted toe.
        // Rotate the sampled ground normal back into that plane at the ankle.
        const yaw = Math.atan2(-dxHip, -z)
        const hip = Math.atan2(Math.hypot(dxHip, z), down) + flex
        const c = Math.cos(yaw), s = Math.sin(yaw)
        thigh.rotation.set(hip, yaw, 0, 'YXZ')
        shin.rotation.x = -knee
        foot.rotation.set(leg.pitch * c - bank * s - hip + knee, 0, bank * c + leg.pitch * s, 'XYZ')
        solveKnee(leg)
        continue
      }
      const hip = Math.atan2(-z, reach) + bend * flex
      const roll = Math.atan2(dxHip, down)
      if (gait) thigh.rotation.set(hip, leg.yaw - hipYaw, roll, 'YZX')
      else thigh.rotation.set(hip, 0, roll, 'ZXY')
      shin.rotation.x = -bend * knee
      foot.rotation.set(leg.pitch - hip - shin.rotation.x, 0, bank - roll, 'XYZ')
      solveKnee(leg)
    }
    const facing = root.rotation.y + yaw
    if (cfg.spread) {
      // Extend the quad's turret post above the front knees on downhill shots.
      tower.position.y = cfg.ring + Math.max(travel * .886, (-pitch - .27) * .92)
    }
    const compression = shock ? shock.x * Math.sin(facing) + shock.z * Math.cos(facing) : 0
    const bankHit = shock ? -shock.x * Math.cos(facing) + shock.z * Math.sin(facing) : 0
    tower.rotation.set(
      -0.083 * travel - slump * (wreck && legKill ? collapse : fall) + idle * 0.0041 + axle * brace * 0.083 + compression - .17 * loadDown,
      yaw - hipYaw,
      bankHit - spin * travel * .038 + (gait ? lift * travel * .021 : 0) +
        fall * (wreck ? -wreck.sign * .173 : legKill ? -sideHit * 0.12 : 0.224) -
        sideHit * brace * (0.115 + load * 0.065),
      'YXZ'
    )
    sensor.rotation.x = clamp(pitch * 0.54, -0.29, 0.33) + idle * 0.014
    const tilt = tower.rotation.x,
      bank = tower.rotation.z
    const ct = Math.cos(tilt),
      st = Math.sin(tilt),
      cb = Math.cos(bank),
      sb = Math.sin(bank)
    const vertical = Math.hypot(ct * cb, st),
      zeroPitch = Math.atan2(st, ct * cb)
    for (let i = 0; i < guns.length; i++) {
      const gun = guns[i]
      // Arm hardpoints ride the arm, upper hardpoints ride the side torso.
      const gone = i < 2 ? limbs?.arms?.[i] === 0 : limbs?.sides?.[i - 2] === 0
      gun.pivot.scale.setScalar(gone ? 0 : 1)
      gun.link?.scale.setScalar(gone ? 0 : 1)
      muzzles[i].visible = !gone
      if (gone) {
        gun.recoil = gun.slide.position.y = gun.slide.position.z = gun.slide.rotation.z = 0
        continue
      }
      gun.recoil *= Math.exp(-dt * (gun.kick > 0.3 ? 6.9 : 11.4))
      gun.slide.position.y = gun.recoil * gun.kick * gun.axisY
      gun.slide.position.z = gun.recoil * gun.kick * gun.axisZ
      if (gun.kind === 'rapid') gun.slide.rotation.z += gun.recoil * dt * 18
      const hanging = i < 2 && wreck && (i ? 1 : -1) !== wreck.sign
      const sag = wreck ? (i >= 2 ? .17 : hanging ? .51 + .88 * loose : .39) : i < 2 ? .861 : .357
      const aim = pitch * (1 - fall) + gun.recoil * 0.031 - fall * sag
      const p = gun.pivot.position
      const pivotY = pelvis.position.y + tower.position.y + ct * (sb * p.x + cb * p.y) - st * p.z
      // Solve for the lowest safe elevation at this trunnion. Bank changes
      // both the hinge height and the vertical reach of the bore.
      const reach = (gun.length - gun.slide.position.z) * vertical
      let clearance = 0.68 + (legKill ? 0.31 * fall : 0)
      if (wreck && ground) {
        const c = Math.cos(facing), s = Math.sin(facing)
        const x = p.x + sway, z = p.z - gun.length
        const h = ground(root.position.x + scale * (x * c + z * s), root.position.z + scale * (z * c - x * s))
        clearance += fall * Math.max(0, (h - root.position.y) / scale + .26)
      }
      const limit = Math.asin(clamp((clearance - pivotY - air / scale) / reach, -1, 1)) - zeroPitch
      gun.pivot.rotation.x = Math.max(limit - (hanging ? .77 * loose : 0), aim - tilt)
    }
    state.value.set(
      limbs?.survivingCore ? Math.max(1 - limbs.survivingCore, fall * .17) : Math.max(damage, fall),
      1 - fall,
      heat * heat * 5.6 * (1 - fall),
      lost < 0 ? -10 : model.legs[lost].shin.index
    )
    if (wreck) {
      topple(wreck, model, bones, mesh, root, surface, onContact, fall)
      swingLimbs(wreck, root, surface, dt, onWeaponContact)
    }
  }
  // Store strikes in bind space. Reheating a cut with a sustained beam
  // should not evict the other marks on the same machine.
  const local = new THREE.Vector3()
  const plate = part => isLeg(part) ? model.legs[part - 3].shin
    : part === 1 || part === 2 ? model.arms[part - 1].pivot : part === HEAD ? model.sensor : model.tower
  function strike(point, part, hot = true) {
    const spec = plate(part)
    const bone = bones[spec.index]
    if (!bone.scale.x) return
    bone.worldToLocal(local.copy(point))
    const o = spec.origin
    local.set(local.x + o[0], local.y + o[1], local.z + o[2])
    let mark = scars.find(s => s.part === part && local.distanceToSquared(s.point) < 1.44)
    if (!mark) {
      mark = scars[nextScar]
      nextScar = (nextScar + 1) % SCAR_COUNT
      mark.part = part
    }
    mark.point.set(local.x, local.y, local.z, hot ? 1 : .43)
  }
  function vent(part, out, socket) {
    if (part == null) return tower.localToWorld(out.set(0, height * .105 / scale, 0))
    const spec = plate(part)
    const bone = bones[spec.index]
    if (socket || !bone.scale.x) return bone.getWorldPosition(out)
    for (let i = 1; i <= SCAR_COUNT; i++) {
      const mark = scars[(nextScar + SCAR_COUNT - i) % SCAR_COUNT]
      if (mark.part !== part) continue
      return bone.localToWorld(out.copy(mark.point).sub(local.fromArray(spec.origin)))
    }
    return null
  }
  function fire(slot) {
    if (wreck || !muzzles[slot].visible) return
    guns[slot].recoil = 1
    guns[slot].slide.position.y = guns[slot].kick * guns[slot].axisY
    guns[slot].slide.position.z = guns[slot].kick * guns[slot].axisZ
  }
  function arm(slot) {
    const { pivot, slide, link } = guns[slot]
    return { model, pivot, slide, link }
  }
  function muzzle(slot, round, out) {
    const tip = muzzles[slot]
    // The baked tube positions share the moving slide. Transform only
    // the firing tube, even for a forty-round rack in the distant fleet.
    const tube = model.arms[slot].tubes?.[round]
    if (tube) return tip.parent.localToWorld(out.fromArray(tube))
    return (tip.children[round] ?? tip).getWorldPosition(out)
  }
  function nozzle(side, out) {
    if (model.engines) {
      const { pivot, outlet } = model.engines[side]
      bones[pivot.index].localToWorld(out.fromArray(outlet))
      return outlet[3] * scale
    }
    const jet = model.jets[side]
    if (!jet) return 0
    const parent = pelvis
    parent.localToWorld(out.fromArray(jet))
    return jet[3] * scale
  }
  function knee(index, out) {
    return legs[index].shin.getWorldPosition(out)
  }
  function dispose() {
    root.removeFromParent()
    geometry?.dispose()
    mat?.dispose()
    skeleton?.dispose()
  }
  update(0)
  if (poseOnly) return { root, muzzles, muzzle, bones, state: state.value, scars, plates, update, fire, strike, vent, arm, knee, nozzle, dispose }
  return { root, height, muzzles, muzzle, update, fire, strike, vent, arm, knee, nozzle, dispose }
}
