import { Quaternion, Vector3 } from 'three/webgpu'
import { clamp, smooth } from '../terrain.js'

// Cache the extremities of each rigid part, shared across both teams. This
// avoids scanning the full skinned model on every frame of every collapse.
const bounds = new WeakMap()
export function supports(model) {
  const { position, skinIndex } = model.attributes
  if (bounds.has(position)) return bounds.get(position)
  const extrema = model.bones.map(() => ({
    low: new Float32Array(13).fill(Infinity), high: new Float32Array(13).fill(-Infinity),
    indices: new Int32Array(26).fill(-1),
  }))
  const d = new Float32Array(13)
  for (let i = 0; i < position.count; i++) {
    const { low, high, indices } = extrema[skinIndex.getX(i)]
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    d[0] = x; d[1] = y; d[2] = z
    d[3] = x + y; d[4] = x - y; d[5] = y + z; d[6] = y - z; d[7] = x + z; d[8] = x - z
    d[9] = x + y + z; d[10] = x + y - z; d[11] = x - y + z; d[12] = x - y - z
    for (let j = 0; j < 13; j++) {
      if (d[j] < low[j]) { low[j] = d[j]; indices[j] = i }
      if (d[j] > high[j]) { high[j] = d[j]; indices[13 + j] = i }
    }
  }
  const points = []
  for (let i = 0; i < extrema.length; i++) {
    // Loose steel cannot prop up the arm or chassis.
    if (model.bones[i].name === 'claymore') continue
    const origin = new Vector3().fromArray(model.bones[i].origin)
    for (const index of new Set(extrema[i].indices)) {
      if (index >= 0) points.push({ i, local: new Vector3().fromBufferAttribute(position, index).sub(origin) })
    }
  }
  bounds.set(position, points)
  return points
}

const v = new Vector3()
function project(f, model, bones, mesh, root) {
  mesh.position.set(0, 0, 0)
  if (f.deck) mesh.quaternion.copy(f.deck)
  else mesh.quaternion.identity()
  root.updateMatrixWorld(true)
  f.edge ??= supports(model).filter(({ i }) => mounted(bones[i]))
    .map(({ i, local }) => ({ bone: bones[i], local, hull: i >= model.tower.index }))
  for (const p of f.edge) {
    v.copy(p.local).applyMatrix4(p.bone.matrixWorld).sub(root.position)
    p.reach = v.x * f.dx + v.z * f.dz
    p.y = v.y
    p.cross = v.x * f.dz - v.z * f.dx
  }
}

// Detached guns are skinned to a zero-area point at their former socket.
function mounted(bone) {
  return bone.name !== 'claymore' && bone.scale.x !== 0 && bone.parent.scale.x !== 0
}

export function startFall(model, root, number, side, speed, shock, legKill, cockpit) {
  const { height, scale, cfg } = model
  const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y)
  const push = (shock?.pushX ?? 0) * c - (shock?.pushZ ?? 0) * s
  const sign = side || (Math.abs(push) > .18 ? Math.sign(push) : Math.sign(Math.cos(number * 2.43)))
  const bias = (number * .618034) % 1
  const rear = (shock?.pushX ?? 0) * s + (shock?.pushZ ?? 0) * c
  const pitch = (side ? .09 : -.34 + bias * 1.1) + clamp(rear * .76 - speed * .073, -.93, .86)
  const axis = new Vector3(cfg.tandem ? 0 : pitch, 0, -sign).normalize()
  const drop = legKill || cfg.tandem ? Math.max(2.9, cfg.hip - .42 - cfg.girth * 2.4) : Math.max(1.65, cfg.hip * .29)
  const delay = (legKill ? .016 : cockpit ? .44 : .11) + bias * .09
  const buckle = Math.sqrt(2 * drop * scale / 9.81)
  return {
    axis, sign, lean: -axis.z, drop, delay, buckle, t: 0, point: new Vector3(),
    deck: cfg.tandem ? new Quaternion() : null,
    dx: -axis.z * c + axis.x * s, dz: axis.x * c + axis.z * s,
    duration: cfg.tandem ? .31 : Math.sqrt(height / 9.81) * (.87 + .09 * bias),
    pivot: (cfg.stance + cfg.splay) * scale,
  }
}

// A long barrel can catch the ground first. Let the hull roll off it toward
// a lower, wider support within the direction of the initial impulse.
function settleDirection(f, model, root, bones) {
  const centre = bones[model.pelvis.index].getWorldPosition(v).sub(root.position)
  const side = centre.x * f.dz - centre.z * f.dx
  const reach = centre.x * f.dx + centre.z * f.dz
  const y = centre.y + model.height * .105
  let best = Infinity, turn = 0
  for (let j = -4; j <= 4; j++) {
    const d = j * .23, x = Math.sin(d), z = Math.cos(d)
    if ((f.lean * z + f.axis.x * x) * f.sign < .05) continue
    for (let k = 0; k <= 9; k++) {
      const a = .82 + k * .092, s = Math.sin(a), c = Math.cos(a)
      let lower = -Infinity, upper = -Infinity
      for (const p of f.edge) {
        const h = (p.reach * z + p.cross * x) * s - p.y * c
        if (p.hull) upper = Math.max(upper, h)
        else lower = Math.max(lower, h)
      }
      const height = Math.max(upper, lower) + y * c - (reach * z + side * x) * s
      const cost = height + Math.abs(lower - upper) * .6 + d * d * 1.3
      if (cost < best) {
        best = cost
        turn = d
      }
    }
  }
  if (!turn) return
  f.axis.applyAxisAngle(up, turn)
  const dx = f.dx, dz = f.dz
  f.dx = dx * Math.cos(turn) + dz * Math.sin(turn)
  f.dz = dz * Math.cos(turn) - dx * Math.sin(turn)
  for (const p of f.edge) {
    const r = p.reach
    p.reach = r * Math.cos(turn) + p.cross * Math.sin(turn)
    p.cross = p.cross * Math.cos(turn) - r * Math.sin(turn)
  }
}

const up = new Vector3(0, 1, 0)

// Once the roll direction is known, include the precise bearing point on
// each plate along the terrain normal. Wide flat shields need this most.
export function bearingPoints(model, bones, root, ground, include, f) {
  const { position, skinIndex } = model.attributes
  const { x, z } = root.position
  const gx = ground ? (ground(x + 4, z) - ground(x - 4, z)) / 8 : 0
  const gz = ground ? (ground(x, z + 4) - ground(x, z - 4)) / 8 : 0
  const n = new Vector3(gx, -1, gz)
  if (f) n.applyAxisAngle(v.set(f.dz, 0, -f.dx), -f.angle)
  const axes = bones.map(b => {
    const m = b.matrixWorld.elements
    return {
      x: m[0] * n.x + m[1] * n.y + m[2] * n.z,
      y: m[4] * n.x + m[5] * n.y + m[6] * n.z,
      z: m[8] * n.x + m[9] * n.y + m[10] * n.z,
      index: -1, best: -Infinity,
    }
  })
  for (let i = 0; i < position.count; i++) {
    const a = axes[skinIndex.getX(i)]
    const d = a.x * position.getX(i) + a.y * position.getY(i) + a.z * position.getZ(i)
    if (d > a.best) {
      a.index = i
      a.best = d
    }
  }
  for (let i = 0; i < axes.length; i++) {
    if (axes[i].index < 0 || !mounted(bones[i])) continue
    const local = new Vector3().fromBufferAttribute(position, axes[i].index).sub(v.fromArray(model.bones[i].origin))
    include({ bone: bones[i], local, hull: i >= model.tower.index })
  }
}

// Find the angle at which the upper and lower assemblies share the load.
// A missing arm changes which part of the hull will strike first.
function support(f, root, angle, ground, contact) {
  const s = Math.sin(angle), c = Math.cos(angle)
  const slide = f.pivot * (1 - c)
  let leg = -Infinity, hull = -Infinity, strike = -Infinity
  for (const p of f.edge) {
    const d = slide + p.reach * c + p.y * s
    const x = root.position.x + d * f.dx + p.cross * f.dz
    const z = root.position.z + d * f.dz - p.cross * f.dx
    const h = ground ? ground(x, z) : root.position.y
    const offset = h - root.position.y + p.reach * s - p.y * c
    if (p.hull) hull = Math.max(hull, offset)
    else if (offset > leg) {
      leg = offset
      f.bearing = p.bone
    }
    if (contact && offset > strike && (f.deck ? !p.hull && (p.reach > 0) !== f.loaded : p.hull === f.loaded)) {
      strike = offset
      contact.set(x, h, z)
    }
  }
  f.balance = leg - hull
  return Math.max(leg, hull)
}

function restingAngle(f, root, ground) {
  let lo = .39, hi = 1.94
  for (let i = 0; i < 10; i++) {
    f.angle = (lo + hi) / 2
    support(f, root, f.angle, ground)
    if (f.balance > 0) lo = f.angle
    else hi = f.angle
  }
}

// As the suspension bottoms out, the deck takes the slope. Let each leg
// and gun still respond to bumps measured relative to that tilted plane.
export function deckGround(f, root, ground, fall) {
  const { x, y, z } = root.position
  const dx = ground(x - 4, z) - ground(x + 4, z)
  const dz = ground(x, z - 4) - ground(x, z + 4)
  v.set(dx * fall, 8, dz * fall).normalize()
  const tilt = new Quaternion().setFromUnitVectors(up, v)
  const normalY = v.y
  f.deck.setFromUnitVectors(up, v.applyAxisAngle(up, -root.rotation.y))
  return (wx, wz) => {
    v.set(wx - x, 0, wz - z).applyQuaternion(tilt)
    return y + normalY * (ground(x + v.x, z + v.z) - y - v.y)
  }
}

export function topple(f, model, bones, mesh, root, ground, onContact, fall) {
  if (f.settled || f.t <= f.delay) return
  project(f, model, bones, mesh, root)
  const t = f.t - f.delay - f.buckle
  if (t < 0) {
    const tip = f.deck ? .064 * smooth(.55, 1, fall) : 0
    if (tip) mesh.quaternion.setFromAxisAngle(f.axis, tip).multiply(f.deck)
    mesh.position.y = Math.max(0, support(f, root, tip, ground)) * smooth(-f.buckle, -.4 * f.buckle, t)
    return
  }
  if (f.loaded == null) {
    if (model.cfg.tandem) f.angle = 0
    else {
      settleDirection(f, model, root, bones)
      restingAngle(f, root, ground)
    }
    bearingPoints(model, bones, root, ground, point => f.edge.push(point), f)
    project(f, model, bones, mesh, root)
    if (!f.deck) restingAngle(f, root, ground)
    f.planted = f.bearing
    f.loaded = false
    support(f, root, f.deck ? .064 : .03, ground, f.point)
    onContact?.(f.point.clone(), model.cfg.tandem ? .78 : .46)
    f.loaded = true
  }
  if (t >= .21 * f.duration && !model.cfg.tandem) {
    support(f, root, f.angle, ground)
    if (Math.abs(f.balance) > .045) restingAngle(f, root, ground)
  }
  const after = Math.max(0, t - f.duration)
  const k = Math.min(1, t / f.duration)
  const bounce = .058 * Math.abs(Math.sin(after * 16)) * Math.exp(-after * 8)
  const angle = f.deck ? .064 * (1 - k * k) + bounce * .48
    : f.angle * k * (.39 + .61 * k) - bounce
  mesh.quaternion.setFromAxisAngle(f.axis, angle)
  if (f.deck) mesh.quaternion.multiply(f.deck)
  mesh.position.set(-f.axis.z, 0, f.axis.x).multiplyScalar(f.pivot * (1 - Math.cos(angle)))
  mesh.position.y = support(f, root, angle, ground, k === 1 && !f.hit ? f.point : null) + .015
  if (k === 1 && !f.hit) {
    f.hit = true
    onContact?.(f.point.clone(), model.cfg.tandem ? .63 : 1)
  }
  if (after >= .59) {
    f.settled = true
    f.edge = null
  }
}
