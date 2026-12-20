import { paint } from './forge.js'
import { add, between, fastener, revolve, shield, unit } from './plating.js'

const ember = paint(0xfe5f03, 0.42, 0.1, 1.91, 1)
const firebox = paint(0x813018, 0.49, 0.24, 0.106, 1)
const soot = paint(0x332d2c, 0.368, 0.71)
const foil = paint(0x817971, 0.365, 0.704)
const hotFoil = paint(0x794532, 0.485, 0.68, 0.078, 1)

function distantNozzle(f, p, o, direction, r) {
  const axis = unit(direction)
  const raise = d => add(o, axis, d * r)
  f.detail = 0
  f.pipe(p.slate, raise(-.21), raise(.68), r, 8)
  f.pipe(soot, raise(.64), raise(1.21), r * .864, 8)
  f.pipe(ember, raise(1.199), raise(1.241), r * .213, 6)
}

function turbine(f, p, o, direction, r, side, petals) {
  const axis = unit(direction)
  const raise = d => add(o, axis, d * r)
  f.detail = 0
  f.pipe(firebox, raise(0.242), raise(0.273), 0.752 * r, 32)
  f.pipe(soot, raise(0.277), raise(0.301), 0.236 * r, 24)
  const point = revolve(f, o, axis, [
    [r * 0.926, -0.318 * r], [r * 1.009, 0.363 * r, p.slate], [r * 1.029, 0.674 * r, p.steel],
    [r * 0.849, 1.239 * r, soot], [r * 0.806, 1.249 * r, foil], [r * 0.713, 0.229 * r, p.dark],
  ], 40)
  const at = (a, z, t) => point(a * r, z * r, t)
  f.detail = 1
  const count = petals ? 16 : 12
  const tau = Math.PI * 2
  for (let i = 0; i < count; i++) {
    const a = i * tau / count, b = a + tau * 0.96 / count
    const c = (a + b) / 2
    const end = i % 2 === 0 ? 1.264 : 1.257
    f.face(i % 5 === 1 ? p.slate : soot, [at(1.055, 0.631, a), at(1.055, 0.631, b),
      at(0.864, end, b - 0.007), at(0.864, end, a + 0.007)])
    f.face(foil, [at(0.864, end, a + 0.007), at(0.864, end, b - 0.007), at(0.808, end, b), at(0.808, end, a)])
    f.detail = 2
    f.duct(p.dark, [at(1.02, 0.218, a), at(1.058, 0.626, a), at(0.841, end, a)], 0.012 * r, 5)
    if (i % 2 === 0) f.pipe(p.zinc, at(1.022, 0.754, c), at(1.045, 0.758, c), 0.026 * r, 6)
    f.detail = 1
  }
  // Recess the stator behind the diffuser. The outer petals overlap the
  // annular heat shield, with short locating tabs at the panel joints.
  const vanes = petals ? 26 : 19
  for (let i = 0; i < vanes; i++) {
    const a = i * tau / vanes, b = a + .327 * side
    const pts = [at(.26,.534,b), at(.754,.671,a), at(.723,.308,a+side*.181), at(.26,.301,b+side*.138)]
    f.face(i % 3 ? soot : p.slate, pts)
    f.face(soot, pts.slice().reverse())
    f.face(foil, [pts[0], pts[1], at(.751,.667,a+.023), at(.26,.537,b+.043)])
  }
  revolve(f, o, axis, [
    [r*.29,r*.291], [r*.318,r*.692,soot], [r*.307,r*.742,foil],
    [r*.272,r*.765,p.slate], [r*.239,r*.929,soot], [r*.077,r*1.123,foil], [r*.061,r*1.124,p.steel],
  ], 24)
  f.pipe(p.hole, raise(1.08), raise(1.118), .068*r, 12)
  revolve(f,o,axis,[[r*.752,r*.782],[r*.713,r*.799,foil],[r*.722,r*.738,soot],
    [r*.74,r*.648,hotFoil]],32)
  for(let i=0;i<6;i++){
    const a=tau*(i+.5)/6
    f.connect(soot,[at(.267,.801,a+.078),at(.267,.801,a-.078),at(.271,.639,a-.089),at(.271,.639,a+.089)],
      [at(.743,.953,a+.039),at(.743,.953,a-.039),at(.732,.638,a-.052),at(.732,.638,a+.052)])
    f.pipe(foil,at(.263,.802,a),at(.76,.954,a),.019*r,6)
  }
  f.detail = 2
  for(let i=0;i<16;i++){
    const a=i*tau/16,b=a+.347
    const tab=[at(.736,.856,a),at(.752,1.037,a+.012),at(.752,1.037,b),at(.736,.856,b)]
    f.face(i%2?soot:p.dark,tab)
    f.face(foil,[tab[2],tab[1],at(.789,1.037,a+.012),at(.789,1.037,b)])
    f.pipe(p.steel,at(.92,1.031,a),at(.963,1.046,a),r*.029,6)
    f.pipe(foil,at(.282,.714,a),at(.282,.769,a),r*.018,6)
  }
  for (const z of [0.059, 0.133, 0.239, 0.485, 0.567]) {
    revolve(f, o, axis, [[1.048 * r, (z - 0.038) * r], [1.052 * r, z * r, p.dark],
      [1.01 * r, (z + 0.013) * r, p.steel]], 32)
  }
  for (let j = 0; j < 10; j++) {
    const a = tau * j / 10
    f.pipe(p.steel, at(1.041, -0.141, a), at(1.072, 0.543, a), r * 0.032, 6)
  }
}

function cooler(f, p, x, y, z, w, h) {
  f.detail = 0
  f.loft(p.dark, 'z', x, y, z, [[-0.695, w * 1.141, h], [0, w, h]], 0.167)
  f.box(p.heat, x, y, z + 0.015, w * 0.744, h * 0.925, 0.083)
  f.detail = 1
  const n = Math.floor(h / 0.086)
  for (let k = 0; k < n; k++) {
    const y0 = y + h * 0.895 * ((k + 0.5) / n - 0.5)
    f.box(k % 2 === 0 ? p.dark : soot, x, y0, z + 0.067, w * 0.806, 0.061, 0.105)
    if (k % 4 === 0) f.box(foil, x, y0 + 0.031, z + 0.128, w * 0.812, 0.014, 0.036)
  }
  for (const s of [-1, 1]) {
    f.cylinder(p.steel, 'y', x + s * w * 0.436, y, z + 0.094, 0.067, h * 0.941, 10)
    f.detail = 2
    for (const t of [-1, 1]) {
      f.cylinder(p.slate, 'y', x + s * w * 0.436, y + t * h * 0.372, z + 0.094, 0.089, 0.201, 10)
      fastener(f, p, [x + s * w * 0.441, y + t * h * 0.386, z + 0.175], [0, 0, 1], 0.032)
    }
    f.detail = 1
  }
}

export function engines(f, p, cfg, distant = false) {
  const nozzle = distant ? distantNozzle : turbine
  const { girth: g, deck, span, index, pack } = cfg
  const y = deck * 0.496
  const r = Math.min(g * 1.019, span * 0.321)
  const offset = Math.min(1.481 * g, span * 0.454)
  if (pack === 'single') {
    nozzle(f, p, [0, y, 1.803], [0, 0.075, 1], r * 1.341, 1, true)
  } else if (pack === 'inline') {
    nozzle(f, p, [0, y + 0.69 * g, 1.916], [0, 0.154, 1], r * 0.857, 1, true)
    nozzle(f, p, [0, y - 0.847 * g, 1.954], [0, -0.08, 1], r * 0.652, -1, false)
  } else if (pack === 'triad') {
    nozzle(f, p, [0, y + g * 0.439, 1.869], [0, 0.162, 1], r * 0.996, 1, true)
    cooler(f, p, 0, y - g * 0.972, 2.342, 0.836 * g, 0.991)
  } else {
    cooler(f, p, 0, y + 0.217, 2.711, 0.783 * g, 1.945 * g)
    cooler(f, p, 0, y - 1.273 * g, 2.234, 0.549 * g, 1.08 * g)
    f.detail = 1
    for (const s of [-1, 1]) {
      f.duct(p.steel, [[s*.239,y-1.593*g,2.225],[s*.357,y-.805*g,2.695],[s*.357,y+1.231*g,2.693],
        [s*.349,y+1.447*g,2.09]], .053)
      f.duct(p.dark, [[s*.243,y-1.204*g,2.378],[s*.34,y-.719*g,2.71],[s*.347,y+.664*g,2.871]], .041)
      f.cylinder(p.bronze,'x',s*.316,y+.964,2.827,.119,.163,12)
    }
  }
  for (const s of [-1, 1]) {
    const a = s * offset
    const z = 1.639 + (s > 0 && index % 3 === 1 ? 0.163 : 0)
    if (pack === 'duo') {
      nozzle(f, p, [a, y, z], [s * 0.103, -0.062, 1], r, s, true)
    } else if (pack === 'single' || pack === 'inline') {
      const dx = pack === 'inline' ? a * .961 : a * 1.259
      cooler(f, p, dx, y, 2.327, g * 0.923, 2.301 * g)
    } else if (pack === 'triad') {
      nozzle(f, p, [a * 1.127, y - 0.428 * g, 1.943], [s * 0.169, -0.114, 1], r * .782, s, false)
      cooler(f, p, a * 1.063, y + g * .786, 2.237, 1.121 * g, 0.804 * g)
    } else if (pack === 'quad') {
      nozzle(f, p, [a * .966, y, 1.963], [s * .074, 0, 1], r * .901, s, true)
      nozzle(f, p, [a + s * r * 1.496, y + 0.337, 1.867], [s * 0.226, 0.049, 1], r * 0.657, s, false)
    } else if (pack === 'split' || (s === 1 && pack === 'offset')) {
      nozzle(f, p, [a * .921, y + .663*g, 1.859], [s * .121, .098, 1], r * .703, s, false)
      nozzle(f, p, [a * 1.147, y - .737*g, 1.794], [s * .291, -.133, 1], r * .706, s, false)
    } else if (pack === 'offset') {
      nozzle(f, p, [a * 1.148, y + .132, 1.749], [s * .174, .079, 1], r * 1.234, s, true)
    }
    f.detail = 0
    if (distant) continue
    const side = a + s * r * 0.884
    const plate = [
      [side - s * 0.218, y + r * 1.185, 1.998], [side + s * 0.24, y + r * 0.989, 2.418],
      [side + s * 0.773, y - r * 0.071, 2.747], [side + s * 0.835, y - r * 0.563, 2.402],
      [side + s * 0.392, y - r * 0.386, 2.077],
    ]
    if (pack !== 'quad') {
      shield(f, p, soot, plate, [-s * 0.419, -0.272, 1], 0.168, null, false)
      const [u, v, w, t, b] = plate.map(pt => add(pt, [-s * 0.078, -0.049, 0.181]))
      const mid = between(v, w, 0.602), base = between(u, b, 0.622)
      shield(f, p, p.slate, [u, v, mid, base], [-s * 0.43, 0, 1], 0.053)
      shield(f, p, foil, [between(v, w, 0.639), w, t, b, between(u, b, 0.652)], [-s * 0.43, 0, 1], 0.056)
    }
    // Engine cradles, corrugated fuel rails, and coolant returns to the waist.
    f.detail = 1
    f.duct(p.slate, [[a, y - r * 0.79, 1.967], [a * 0.796, y - r * 1.102, 1.904],
      [s * 0.494, 0.491, 1.79], [s * 0.392, -0.122, 1.161]], 0.203, 12)
    f.duct(foil, [[s * 0.38, 0.296, 1.872], [s * 0.509, 0.563, 2.136], [a * 0.702, y - r * 0.92, 2.221],
      [a * 0.822, y - r * 0.782, 2.049]], 0.078)
    const ax = a + s * r * 0.486
    f.duct(p.rubber, [[ax, y + r * 0.73, 1.75], [a, y + r * 1.117, 1.892], [a * 0.54, y + r * 1.113, 2.281],
      [s * 0.411, y + r * 0.742, 2.447], [s * 0.342, y + r * 0.151, 2.578]], 0.122, 12)
    f.detail = 2
    for (let j = 0; j < 3; j++) {
      const dx = j * 0.091 * s
      f.duct(j === 1 ? p.brass : foil, [[s * 0.347 + dx, y - r * 0.736, 2.51],
        [s * 0.412 + dx, y - r * 0.942, 2.442], [a + dx, y - r * 1.168, 1.995],
        [a * 1.191 + dx, y - r * 0.997, 1.672]], 0.032, 7)
      f.duct(j === 1 ? p.bronze : p.steel, [[a * 0.798, y + r * 1.062, 2.107 + j * 0.063],
        [s * 0.622, y + r * 1.035, 2.369 + j * 0.057], [s * 0.367, y + r * 0.801, 2.47 + j * 0.059],
        [s * 0.296, y + r * 0.39, 2.649 + j * 0.066]], 0.031, 7)
    }
    f.cylinder(p.slate, 'x', a, y - r * 0.928, 1.556, 0.252, g * 1.403, 16)
    f.cylinder(p.bronze, 'x', a - s * 0.585, y - r * 0.928, 1.556, 0.271, 0.126, 16)
    f.cylinder(p.heat, 'z', s * 0.623, 0.445, 2.065, 0.106, 0.167, 14)
  }
}
