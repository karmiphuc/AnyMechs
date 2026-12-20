import { Camera, MathUtils, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three/webgpu'
import { projectedBounds } from './rig.js'

export const fixed = ['front','port','starboard','rear','top','hero','aft','overhead','bridge',
  'powerplant','mount-1','mount-2','mount-3','mount-4','hips','knee','actuator','foot']

export function lensFor(view, aspect, fov = 36, camera) {
  const a = view.span / 2
  const lens = view.span ? new OrthographicCamera(-a * aspect, a * aspect, a, -a, .075, 1000)
    : camera ?? new PerspectiveCamera(fov, aspect, .075, 1000)
  lens.aspect = aspect
  lens.fov = fov
  lens.position.setFromSphericalCoords(view.distance ?? 40, MathUtils.degToRad(90 - view.pitch),
    MathUtils.degToRad(180 - view.yaw)).add(new Vector3(...view.target))
  if (Math.abs(view.pitch) === 90) lens.up.set(0, 0, 1)
  else lens.up.set(0, 1, 0)
  lens.lookAt(...view.target)
  lens.updateProjectionMatrix()
  lens.updateMatrixWorld()
  return lens
}

export function boundsOf(rig) {
  return projectedBounds(rig, new Camera())
}

export function extent(rig, camera) {
  const { min, max } = projectedBounds(rig, camera)
  return Math.max(-min.x, -min.y, max.x, max.y)
}

// Keep one physical scale for the five orthographic views, including the top.
export function planViews({ rig, name, model }) {
  const mesh = rig.root.children[0]
  const vec = () => new Vector3()
  const box = boundsOf(rig)
  const size = box.getSize(vec()), center = box.getCenter(vec())
  const span = Math.max(size.x, size.y, size.z) * 1.12
  const pos = part => mesh.skeleton.bones[part.index].getWorldPosition(vec())
  const leg = model.legs[0], tower = pos(model.tower), top = pos(model.sensor)
  const station = i => rig.arm(i).pivot.getWorldPosition(vec()).lerp(rig.muzzle(i, 0, vec()), .37)
  const ortho = (name, yaw, pitch = 0) => ({ name, yaw, pitch, span, target: center.toArray() })
  const photo = (name, yaw, pitch, distance, target = center) => ({ name, yaw, pitch, distance, target: target.toArray() })
  const h = rig.height
  const views = [
    ortho('front', 0), ortho('port', -90), ortho('starboard', 90), ortho('rear', 180), ortho('top', 0, 90),
    photo('hero', -33, 13, span * 2), photo('aft', 144, 17, span * 2), photo('overhead', 35, 53, span * 2.1),
    photo('bridge', -18, 13, h * .83, top.clone().lerp(tower, .26)),
    photo('powerplant', 161, 9, h * .94, tower.clone().lerp(top, .4)),
    ...[0, 1, 2, 3].map(i => photo('mount-' + (i + 1), i % 2 ? 48 : -48, i < 2 ? 6 : 21, h * .8, station(i))),
    photo('hips', -25, -8, h * .79, pos(model.pelvis)),
    photo('knee', -63, 8, h * .59, pos(leg.shin)),
    photo('actuator', -131, 15, h * .66, pos(leg.shin).lerp(pos(leg.foot), .4)),
    photo('foot', -37, 19, h * .59, pos(leg.foot)),
  ]
  // A quad's diagonal may be longer than its side. Fit once before locking.
  for (const v of views.slice(5, 8)) {
    const edge = extent(rig, lensFor(v, 1.2))
    if (edge > .92) v.distance *= edge / .92
  }
  return { chassis: name, width: 1080, height: 900, fov: 36, views }
}

export function validatePlan(plan, name) {
  if (!plan || plan.chassis !== name) throw new Error('Camera plan belongs to another chassis')
  const { width, height, fov, views } = plan
  if (![width, height].every(x => Number.isInteger(x) && x > 0 && x <= 4320)
    || width * 5 !== height * 6 || !Number.isFinite(fov) || fov < 1 || fov >= 170)
    throw new Error('Use a 6:5 frame with a valid lens')
  if (!Array.isArray(views) || fixed.some((key,i) => views[i]?.name !== key)
    || new Set(views.map(v => v.name)).size !== views.length)
    throw new Error('Keep all 18 named views in order and append unique extras')
  for (const [i, v] of views.entries()) {
    const ortho = 'span' in v
    if (!/^[a-z0-9-]+$/.test(v.name) || !Array.isArray(v.target) || v.target.length !== 3
      || ![v.yaw, v.pitch, ...v.target, v.span ?? v.distance].every(Number.isFinite)
      || (v.span ?? v.distance) <= 0 || Math.abs(v.pitch) > 90 || ortho === ('distance' in v))
      throw new Error('Invalid camera ' + v.name)
    if (i < 5 && (!ortho || v.span !== views[0].span || v.target.some((x,j) => x !== views[0].target[j])
      || v.yaw !== [0,-90,90,180,0][i] || v.pitch !== (i === 4 ? 90 : 0)))
      throw new Error('Match the scale, center and angles of all orthographic views')
  }
  return plan
}
