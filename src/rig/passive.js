import { Box3, Matrix4, Quaternion, Vector3 } from 'three/webgpu'
import { clamp } from '../terrain.js'
import { solveKnee } from './parts.js'
import { bearingPoints, supports } from './wreck.js'

const base = new Vector3(), pivot = new Vector3(), lever = new Vector3(), tmp = new Vector3()
const motion = new Vector3(), axis = new Vector3()
const frame = new Matrix4(), parent = new Quaternion(), swing = new Quaternion(), rotation = new Quaternion()
const lateral = new Vector3(1, 0, 0)
const identity = new Quaternion()
const inverse = new Quaternion(), target = new Quaternion(), prior = new Quaternion()
const touch = new Vector3(), normal = new Vector3(), torque = new Vector3()

// Only mounted assemblies participate. A detached arm already has its own
// world-space momentum. The long four-legged decks load all four struts.
export function release(model, bones, guns, legs, muzzles, limbs) {
  const joints = []
  const points = supports(model)
  function joint(bone, end, limit, side, leg, hinge = false) {
    const samples = []
    for (const p of points) {
      let link = bones[p.i]
      while (link.isBone && link !== bone) link = link.parent
      if (link === bone) samples.push({ bone: bones[p.i], local: p.local, offset: new Vector3() })
    }
    const j = {
      bone, end, limit, side, hinge, leg, samples, swing: new Quaternion(), rest: bone.quaternion.clone(),
      dir: new Vector3(), previous: new Vector3(), speed: new Vector3(), anchor: new Vector3(), drift: new Vector3(),
    }
    joints.push(j)
    return j
  }
  for (const [i, gun] of guns.entries()) {
    if (!gun.pivot.scale.x || limbs?.arms?.[i] === 0) continue
    const j = joint(gun.pivot, muzzles[i], i < 2 ? 1.82 : .76, i % 2 ? 1 : -1, null, i >= 2)
    // Approximate the mass distribution from the receiver and slide.
    // A balanced missile pod barely noses over. A cannon has a long lever.
    const box = new Box3()
    for (const sample of j.samples) box.expandByPoint(sample.local)
    const span = box.getSize(tmp).length()
    j.center = box.getCenter(new Vector3())
    const offset = j.center.length()
    j.gravity = 9.81 * offset / (model.scale * Math.max(.4, offset * offset + span * span / 12))
    if (offset < span * .09) j.center.copy(j.end.position)
    j.samples.push({ bone: j.end, local: new Vector3(), offset: new Vector3() })
  }
  if (!model.cfg.tandem) for (const leg of legs) {
    joint(leg.thigh, leg.foot, 1.24, leg.side, leg)
    joint(leg.shin, leg.foot, .92, 0, leg, true)
    joint(leg.foot, null, .57, 0, leg, true)
  }
  return { joints, model, bones, next: -.32, quiet: 0 }
}

// Always start from the load-bearing pose. A swinging gun can strike dirt
// but cannot lift the chassis or drive the support solver on the next tick.
export function restore(passive) {
  for (const j of passive.joints) if (j.active) j.bone.quaternion.copy(j.rest)
}

function penetration(j, ground, floor, from, amount) {
  rotation.slerpQuaternions(from, swing, amount)
  let depth = -Infinity
  for (const p of j.samples) {
    tmp.copy(p.offset).applyQuaternion(rotation).add(pivot)
    const d = (ground ? ground(tmp.x, tmp.z) : floor) + .013 - tmp.y
    if (d > depth) {
      depth = d
      touch.copy(tmp)
    }
  }
  return depth
}

function integrate(j, h, arm, after) {
  const { dir, speed, anchor, drift } = j
  // Keep the suspended weight's inertia as its socket accelerates or
  // comes to a halt. The struts behave like rods rotating about a pin.
  motion.subVectors(pivot, anchor).divideScalar(h).clampLength(0, 17)
  speed.addScaledVector(drift.sub(motion), .52 / arm)
  anchor.copy(pivot)
  drift.copy(motion)
  speed.clampLength(0, 3.4)
  const count = Math.ceil(h * 90)
  const dt = h / count
  const drag = Math.exp(-(1.77 + clamp(after, 0, 2) * 1.62) * dt)
  const gravity = j.gravity ?? 1.5 * 9.81 / arm
  for (let step = 0; step < count; step++) {
    speed.y -= gravity * dt
    speed.addScaledVector(dir, -speed.dot(dir)).multiplyScalar(drag)
    const omega = speed.length()
    if (omega) speed.multiplyScalar(Math.max(0, 1 - (1.14 / arm) * dt / omega))
    dir.addScaledVector(speed, dt).normalize()
  }
}

function limitSwing(j) {
  const { bone, end, dir, speed } = j
  if (j.hinge) {
    axis.copy(lateral).applyQuaternion(parent)
    // Only the projection normal to the pin changes as it turns. An
    // offset mass otherwise loses a fraction of its angle every frame.
    const dot = base.dot(dir) - base.dot(axis) * dir.dot(axis)
    const theta = Math.atan2(tmp.crossVectors(base, dir).dot(axis), dot)
    let angle = clamp(theta, -j.limit, j.limit)
    if (j.leg && end) {
      const bend = bone.rotation.x
      angle = clamp(bend + angle, bend < 0 ? -2.73 : .03, bend < 0 ? -.03 : 2.73) - bend
    }
    swing.setFromAxisAngle(axis, angle)
    tmp.crossVectors(axis, dir).normalize()
    speed.copy(tmp.multiplyScalar(tmp.dot(speed)))
  } else {
    // Keep barrels outside the chest and boots on their own side.
    axis.set(j.side, 0, 0).applyQuaternion(parent)
    const inset = Math.min(-.48, base.dot(axis))
    const x = dir.dot(axis)
    if (x < inset) {
      dir.addScaledVector(axis, -x).setLength(Math.sqrt(1 - inset * inset)).addScaledVector(axis, inset)
      if (speed.dot(axis) < 0) speed.addScaledVector(axis, -speed.dot(axis))
    }
    swing.setFromUnitVectors(base, dir)
    const angle = swing.angleTo(identity)
    if (angle > j.limit) {
      swing.slerp(identity, 1 - j.limit / angle)
      tmp.copy(base).addScaledVector(dir, -base.dot(dir)).normalize()
      if (speed.dot(tmp) < 0) speed.addScaledVector(tmp, -1.12 * speed.dot(tmp))
    }
  }
}

function collide(j, ground, floor, arm, rate) {
  let gap = Infinity
  for (const p of j.samples) {
    p.offset.copy(p.local).applyMatrix4(p.bone.matrixWorld)
    if (j.leg) gap = Math.min(gap, p.offset.y - (ground ? ground(p.offset.x, p.offset.z) : floor))
    p.offset.sub(pivot)
  }
  if (j.leg) {
    const limit = Math.max(0, gap - .015) * 1.65 / arm
    const angle = swing.angleTo(identity)
    if (angle > limit) swing.slerp(identity, 1 - limit / angle)
  }
  let depth = penetration(j, ground, floor, identity, 1)
  const approach = depth
  if (depth > .001) {
    j.speed.multiplyScalar(-.09)
    // Resolve the impulse around the pin. Stop at the last clear angle
    // if a second contact wedges the assembly against the terrain.
    if (!j.hinge && !j.leg) for (let i = 0; i < 3 && depth > .001; i++) {
      const { x, z } = touch
      normal.set(0, 1, 0)
      if (ground) normal.set(ground(x - .5, z) - ground(x + .5, z), 1, ground(x, z - .5) - ground(x, z + .5))
      torque.crossVectors(touch.sub(pivot), normal)
      const reach = torque.length()
      if (reach < .05) break
      swing.premultiply(rotation.setFromAxisAngle(torque.divideScalar(reach), Math.min(.115, depth / reach)))
      depth = penetration(j, ground, floor, identity, 1)
    }
    if (depth > .001) {
      const from = penetration(j, ground, floor, prior, 0) > .001 ? identity : prior
      let lo = 0, hi = 1
      for (let i = 0; i < 11; i++) {
        const mid = (lo + hi) * .5
        if (penetration(j, ground, floor, from, mid) < .001) lo = mid
        else hi = mid
      }
      swing.slerp(from, 1 - lo)
    }
  }
  const delta = prior.angleTo(swing)
  const rebound = j.leg ? rate : rate * 1.85
  if (delta > rebound) swing.slerp(prior, 1 - rebound / delta)
  return approach
}

function move(j, h, ground, floor, after, onWeaponContact) {
  const { bone, end, dir, anchor } = j
  if (!bone.scale.x) return 0
  j.rest.copy(bone.quaternion)
  pivot.setFromMatrixPosition(bone.matrixWorld)
  if (end) lever.setFromMatrixPosition(end.matrixWorld)
  else lever.set(0, -.42, -1.05).applyMatrix4(bone.matrixWorld)
  lever.sub(pivot)
  const length = lever.length()
  if (length < .01) return 0
  parent.setFromRotationMatrix(frame.extractRotation(bone.parent.matrixWorld))
  if (j.center) base.copy(j.center).transformDirection(bone.matrixWorld)
  else base.copy(lever).divideScalar(length)
  if (!j.active) {
    dir.copy(base)
    anchor.copy(pivot)
    j.active = true
  }
  const arm = Math.max(1.1, length)
  integrate(j, h, arm, after)
  limitSwing(j)
  inverse.copy(parent).invert()
  target.copy(inverse).multiply(swing).multiply(parent)
  prior.copy(parent).multiply(j.swing).multiply(inverse)
  // Keep the joint within its slew limit and dissipate residual motion after impact.
  const rate = h * clamp(11 / arm, 1.86, 3) * Math.exp(-2.75 * Math.max(0, after - 1.05))
  j.swing.rotateTowards(target, rate)
  swing.copy(parent).multiply(j.swing).multiply(inverse)
  const approach = collide(j, ground, floor, arm, rate)
  if (onWeaponContact && !j.leg && !j.hinge && !j.struck) {
    const depth = penetration(j, ground, floor, identity, 1)
    const incoming = (approach - (j.depth ?? approach)) / h
    if (j.depth < 0 && depth >= -.01 && incoming > 2.4) {
      j.struck = true
      touch.y = ground ? ground(touch.x, touch.z) : floor
      onWeaponContact(touch.clone(), clamp(incoming * .041, .16, .39))
    }
    j.depth = depth
  }
  const change = dir.copy(base).applyQuaternion(swing).distanceTo(j.previous)
  j.previous.copy(dir)
  j.swing.copy(inverse).multiply(swing).multiply(parent)
  bone.quaternion.premultiply(j.swing)
  bone.updateMatrixWorld(true)
  return length * change / h
}

export function swingLimbs(f, root, ground, dt, onWeaponContact) {
  const p = f.passive
  const time = f.t - f.delay - f.buckle
  const after = time - f.duration
  const h = Math.min(.08, dt)
  if (!h || !f.t) return
  root.updateMatrixWorld(true)
  let fastest = 0
  const loose = !f.deck && time > .23 * f.duration
  for (const j of p.joints) {
    if (j.leg) {
      if (!loose) break
      if (j.pinned == null) {
        let link = f.planted
        while (link?.isBone && link !== j.bone) link = link.parent
        j.pinned = link === j.bone
      }
      if (j.pinned) continue
    }
    fastest = Math.max(fastest, move(j, h, ground, root.position.y, after, onWeaponContact))
    if (!j.end && j.leg.kRam) solveKnee(j.leg)
  }
  // Refine the contact points as the plates turn over, then retire the whole solver.
  if (after >= p.next && p.next < 1.6) {
    p.next = after + (after < .1 ? .32 : .67)
    bearingPoints(p.model, p.bones, root, ground, ({ bone, local }) => {
      for (const j of p.joints) if (!j.pinned && j.samples.some(s => s.bone === bone))
        j.samples.push({ bone, local, offset: new Vector3() })
    })
  }
  if (!f.settled) return
  p.quiet = fastest < .055 ? p.quiet + h : 0
  if (p.quiet > .21) f.passive = null
}
