import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js'

export const ready = MeshoptSimplifier.ready

// Lighter triangle lists over a mesh's own corners, one for each step. The corners,
// normals and paint stay shared, so a step costs an index buffer and nothing else.
//   position, normal, color: Three.js BufferAttributes. The fourth part of `color` is glow.
//   index:  the full triangle list, a typed array
//   part:   corner => number. Corners of different parts (bones, materials) never merge.
//   steps:  [{ error, look }] from fine to coarse. `error` is how far the surface may move
//           in mesh units, `look` how much a wrong normal or colour counts against it.
// Await `ready` first.
export function lighten({ position, normal, color, index, part = () => 0, steps }) {
  const count = position.count, spots = new Float32Array(count * 3), looks = new Float32Array(count * 6)
  let reach = 0
  for (let i = 0; i < count; i++) reach = Math.max(reach, Math.abs(position.getX(i)), Math.abs(position.getY(i)), Math.abs(position.getZ(i)))
  // Stand the parts apart, so corners that touch still stay with their own.
  const places = new Map(), gap = Math.max(reach, 1) * 4
  for (let i = 0; i < count; i++) {
    const id = part(i)
    if (!places.has(id)) places.set(id, places.size)
    const n = places.get(id)
    spots[i * 3] = position.getX(i) + (n & 7) * gap
    spots[i * 3 + 1] = position.getY(i) + (n >> 3 & 7) * gap
    spots[i * 3 + 2] = position.getZ(i) + (n >> 6) * gap
    looks[i * 6] = normal.getX(i)
    looks[i * 6 + 1] = normal.getY(i)
    looks[i * 6 + 2] = normal.getZ(i)
    if (color) {
      looks[i * 6 + 3] = color.getX(i)
      looks[i * 6 + 4] = color.getY(i)
      looks[i * 6 + 5] = color.getZ(i)
    }
  }
  // Lamps stay whole. Joined to a plate, one lit corner would make all of it glow.
  const lit = [], unlit = [], lists = [], glows = i => color?.itemSize === 4 && color.getW(i) > 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]]
    ;(glows(a) || glows(b) || glows(c) ? lit : unlit).push(a, b, c)
  }
  let list = Uint32Array.from(unlit)
  for (const { error, look = 1.5 } of steps) {
    const w = error * look
    // Prune drops loose bolts and ribs smaller than the error. Permissive lets it work
    // across texture seams, which otherwise stop it early.
    ;[list] = MeshoptSimplifier.simplifyWithAttributes(list, spots, 3, looks, 6, [w, w, w, w * 2, w * 2, w * 2], null, 0, error,
      ['ErrorAbsolute', 'Prune', 'Permissive', 'Regularize'])
    const all = new (count < 65536 ? Uint16Array : Uint32Array)(list.length + lit.length)
    all.set(list)
    all.set(lit, list.length)
    lists.push(all)
  }
  return lists
}

// The surface error that covers about one pixel at a distance, in mesh units.
export const pixelError = (distance, { fov = 48, height = 1080, pixels = 1 } = {}) =>
  pixels * 2 * distance * Math.tan(fov * Math.PI / 360) / height
