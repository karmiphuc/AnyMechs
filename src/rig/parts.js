import { paint } from './forge.js'
import { between, cross, insignia, revolve, sub, unit } from './plating.js'

export function bearing(f, p, x, y, z, side, r) {
  const start = f.detail
  f.cylinder(p.dark, 'x', x, y, z, r, r * 1.75, 20)
  f.detail = Math.max(1, start)
  f.cylinder(p.steel, 'x', x + side * r * 0.9, y, z, r * 0.84, r * 0.13, 20)
  f.cylinder(p.rubber, 'x', x + side * r, y, z, r * 0.69, r * 0.1)
  f.cylinder(p.slate, 'x', x + side * r * 1.06, y, z, r * 0.53, r * 0.19, 8)
  f.detail = 2
  f.cylinder(p.bronze, 'x', x + side * r * 1.17, y, z, r * 0.22, r * 0.08, 6)
  f.cylinder(p.grease, 'x', x + side * r * 1.212, y, z, r * 0.124, r * 0.031, 6)
  f.cylinder(p.zinc, 'x', x + side * r * 1.239, y, z, r * 0.071, r * 0.036, 6)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    stud(f, p, 'x', side, x + side * r * 1.057,
      y + r * 0.59 * Math.sin(a), z + r * 0.59 * Math.cos(a), r * 0.056)
    bolt(f, p.dark, 'x', side, x + side * r * 0.973,
      y + r * 0.746 * Math.sin(a), z + r * 0.746 * Math.cos(a), r * 0.039)
  }
  f.detail = start
}

function mark(f, m, axis, side, x, y, z, points) {
  f.face(m, points.map(([u, v]) => axis === 'x'
    ? [x, y + v, z - side * u]
    : [x + side * u, y + v, z]))
}

export function bolt(f, m, axis, side, x, y, z, r = 0.045) {
  const hex = []
  for (let i = 0; i < 6; i++) hex.push([Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r])
  mark(f, m, axis, side, x, y, z, hex)
}

export function stud(f, p, axis, side, x, y, z, r = 0.051) {
  const dx = axis === 'x' ? side : 0
  const dz = axis === 'z' ? side : 0
  f.cylinder(p.grease, axis, x, y, z, r * 1.41, r * 0.55, 8)
  f.cylinder(p.zinc, axis, x + dx * r * 0.328, y, z + dz * r * 0.328, r, r * 0.468, 6)
  bolt(f, p.dark, axis, side, x + dx * r * 0.63, y, z + dz * r * 0.63, r * 0.44)
}

export function stencil(f, p, axis, side, x, y, z, w, dark = false) {
  const m = dark ? p.slate : p.label
  let px = -0.5
  for (const n of [5, 1, 1, 2, 3, 1, 1, 2, 1, 3]) {
    const x0 = px * w
    const x1 = (px + n * 0.031) * w
    const h = w * (n === 5 ? 0.19 : 0.144)
    mark(f, m, axis, side, x, y, z, [[x0,0],[x1,0],[x1,h],[x0,h]])
    px += (1.15 + n) * 0.031
  }
  for (const [i, r] of [0.938, 0.638].entries()) {
    const py = -w * (0.112 + i * 0.084)
    mark(f, m, axis, side, x, y, z, [
      [-w * 0.5,py],[w * (r - 0.5),py],[w * (r - 0.5),py + w * 0.036],[-w * 0.5,py + w * 0.036],
    ])
  }
}

export function rail(f, p, x, y, z, w, h, d, r = 0.039) {
  const a = [x - w * 0.5, y - h * 0.5, z]
  const b = [x + w * 0.5, y + h * 0.5, z]
  const c = [a[0], a[1], z + d], e = [b[0], b[1], z + d]
  f.pipe(p.steel, a, c, r)
  f.pipe(p.steel, b, e, r)
  f.pipe(p.steel, c, e, r)
  for (const end of [a, b]) f.box(p.dark, ...end, r * 3.2, r * 3.9, r * 1.8)
}

export function warning(f, m, axis, side, x, y, z, h, count) {
  for (let i = 0; i < count; i++) {
    const j = (i - count / 2) * h * 0.85
    mark(f, m, axis, side, x, y, z, [[j - h * 0.09, -h / 2], [j + h * 0.35, -h / 2],
      [j + h * 0.94, h / 2], [j + h * 0.5, h / 2]])
  }
}

// Slab-cut tactical numerals and a division chevron, painted directly onto
// flat armor panels. No font download or sprite facing the camera.
export function numberPlate(f, m, axis, side, x, y, z, h, number) {
  const digits = String(number).padStart(2, '0')
  const parts = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'afgbcd']
  const segments = [
    [0, 0.43, 1], [0.218, 0.216], [0.218, -0.216], [0, -0.43, 1],
    [-0.218, -0.216], [-0.218, 0.216], [0, 0, 1],
  ]
  for (let i = 0; i < digits.length; i++) {
    for (const segment of parts[digits[i]]) {
      const [cx, cy, horiz] = segments[segment.charCodeAt(0) - 97]
      const l = horiz ? 0.244 : 0.196
      const pts = [[-l,0],[-l+0.058,-0.07],[l-0.058,-0.07],[l,0],[l-0.058,0.07],[-l+0.058,0.07]]
      mark(f, m, axis, side, x, y, z, pts.map(([u, v]) => {
        const dy = cy + (horiz ? v : u)
        return [(cx + (horiz ? u : -v) + (i - 0.5) * 0.665 + dy * 0.085) * h, dy * h]
      }))
    }
  }
}

export function chevron(f, m, axis, side, x, y, z, h) {
  for (const s of [-1, 1]) {
    const p = [[0, 0.06], [0.59, -0.38], [0.59, -0.066], [0, 0.4]]
    mark(f, m, axis, side, x, y, z, (s === 1 ? p : p.reverse()).map(([u, v]) => [s * u * h, v * h]))
  }
}

export function vent(f, p, x, y, z, width, height, count, hot = false, side = 1) {
  const detail = f.detail
  f.box(p.hole, x, y, z, width, height, 0.1)
  f.detail = Math.max(detail, 1)
  if (hot) f.box(p.heat, x, y, z + side * 0.053, width * 0.92, height * 0.95, 0.012)
  const spacing = height / (count + 0.45)
  for (let i = 0; i < count; i++) {
    const py = y + (i - (count - 1) / 2) * spacing
    f.box(hot ? p.dark : p.slate, x, py, z + side * 0.087, width * 0.94, spacing * 0.72, 0.13)
    f.detail = 2
    f.box(p.steel, x, py + spacing * 0.314, z + side * 0.11, width * 0.94, spacing * 0.12, 0.095)
    f.detail = Math.max(detail, 1)
  }
  f.detail = 2
  for (const s of [-1, 1]) {
    f.box(p.dark, x + s * width * 0.486, y, z + side * 0.089, width * 0.053, height * 1.027, 0.16)
    for (const t of [-1, 1]) bolt(f, p.zinc, 'z', side, x + s * width * 0.474, y + t * height * 0.418, z + side * 0.178, 0.026)
  }
  if (hot) {
    for (let i = 1; i < 10; i++) f.box(p.grease, x + (i * 0.1 - 0.5) * width, y, z + side * 0.066, width * 0.022, height, 0.014)
  }
  f.detail = detail
}

// Each actuator is a sleeve on the parent bone and a sliding rod pinned to
// the rotating child. Resolve these after the gait solver has placed the feet.
function telescope(body, rod, pivot, pinY, pinZ, size) {
  const a = pivot.rotation.x
  const dy = pivot.position.y - body.position.y + pinY * Math.cos(a) - pinZ * Math.sin(a)
  const dz = pinY * Math.sin(a) + pinZ * Math.cos(a) - body.position.z
  const span = Math.max(.001, Math.hypot(dy, dz))
  body.rotation.x = Math.atan2(-dz, -dy)
  body.scale.y = Math.min(1, span / (size * .48))
  rod.position.y = -span / body.scale.y
  rod.scale.y = (-rod.position.y / size - .31) * 2
}

export function solveKnee({ shin, foot, kRam, kRod, ram, rod }) {
  telescope(kRam, kRod, shin, foot.position.y * .78, kRam.position.z, -shin.position.y - foot.position.y)
  telescope(ram, rod, foot, 0, ram.position.z * 1.3, -foot.position.y)
}

// The legs share pin locations, but use different lengths of shroud, exposed
// strut and toe arrangements. All dimensions below are in the joint's frame.
const legTypes = [
  // upper guard, shin guard, foot reach, number of front claws, outrigger sweep
  [.32,.22,1.17,2, .43], [.49,.46,.93,2,.21], [.34,.31,1.09,3,.54], [.37,.19,1.15,2,.45], [.52,.43,.99,2,.28],
  [.56,.53,1.03,2,.34], [.47,.38,1.13,3,.38], [.45,.24,1.18,2,.59], [.38,.41,1.08,3,.64], [.57,.45,.96,2,.23],
  [.64,.64,1.03,3,.32], [.57,.43,.97,2,.22], [.48,.32,1.12,1,1.24], [.53,.56,1.05,3,.4], [.41,.33,1.13,2,.71],
  [.62,.55,1.06,3,.29], [.67,.44,1.03,3,.55], [.48,.39,1.12,1,1.12], [.62,.56,1.08,3,.46], [.56,.66,1.13,1,1.2],
]

// A convex armor mantle split into facets around the central ridge. The
// rim, lower lip, leading edge, slope and rake evolve independently.
function mantle(f, m, g, side, rows, stripe, trim, crest = false) {
  let previous
  for (const [y, w, nose, back, x, lip = 0, edge = false] of rows) {
    const depth = nose + back
    const loop = [
      [-.73, back, 0], [.73, back, 0], [1, back - depth * .19, 0],
      [1, -.61 * nose + .39 * back, .09], [.59, -nose + .13 * depth, .31],
      [.19, -nose + .024 * depth, .84], [-.19, -nose + .024 * depth, .84],
      [-.59, -nose + .13 * depth, .31], [-1, -.61 * nose + .39 * back, .09],
      [-1, back - depth * .19, 0],
    ].map(([u,z,v]) => [g * (u * w + x * side), y - v * lip, g * z])
    if (!previous) f.face(m, loop.slice().reverse())
    else for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length
      const material = stripe && i === 5 ? stripe : m
      f.face(material, [previous[i], previous[j], loop[j], loop[i]], edge)
      if (crest && i === 5 && !edge && y > 0) {
        const start = f.detail
        f.detail = 1
        const base = sub(previous[j],previous[i]), height = sub(loop[i],previous[i])
        const center = between(between(previous[i],previous[j],.5),between(loop[i],loop[j],.5),.5)
        const width = .83 * Math.min(Math.hypot(...sub(loop[j],loop[i])), Math.hypot(...height))
        insignia(f,trim,center,unit(cross(base,height)),width)
        f.detail = start
      }
      if (trim && !edge && i !== 5 && i !== 0 && y - previous[i][1] > .32) {
        const start = f.detail
        f.detail = 2
        const a = previous[i], b = previous[j], c = loop[j], d = loop[i]
        f.pipe(trim.grease, a, b, g*.013, 4)
        if (i === 2 || i === 3 || i === 7 || i === 8) f.pipe(trim.rubber, a, d, g*.009, 4)
        facetBolt(f,trim,a,b,c,g*.047)
        facetBolt(f,trim,c,d,a,g*.047)
        f.detail = start
      }
    }
    previous = loop
  }
  f.face(m, previous)
}

// Fasten directly to a triangle on the sloping shell. Use the local face
// basis so the recessed hex stays flush even on a steeply pitched plate.
function facetBolt(f,p,a,b,c,r) {
  const unit = v => {
    const len = Math.max(.0001, Math.hypot(...v))
    return v.map(x => x / len)
  }
  const cross = (u,v) => [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const dir = (a,b) => unit(b.map((x,i)=>x-a[i]))
  const u = dir(b,a), w = dir(b,c), n = unit(cross(w,u)), v = cross(n,u)
  const center = b.map((x,i)=>x + r*2*(u[i]+w[i]))
  const ring = (radius, h) => Array.from({ length: 6 }, (_,k) => {
    const t = Math.PI*k/3
    return center.map((x,i) => x + r*(n[i]*h + radius*(u[i]*Math.cos(t)+v[i]*Math.sin(t))))
  })
  const bottom = ring(1.33,.13), cap = ring(.76,.69)
  f.connect(p.grease,bottom,cap)
  f.face(p.zinc,cap)
  f.face(p.dark,ring(.37,.75))
}

// A profiled applique welded to one side of an actuator. Coordinates are
// given around the visible outline in the local Z/Y plane.
function skirt(f, m, side, g, x, d, outline) {
  const loop = (depth, size) => {
    const [cz, cy] = outline.reduce(([a,b], [z,y]) => [a + z / outline.length, b + y / outline.length], [0,0])
    const pts = outline.map(([z,y]) => [side * (x + depth) * g, cy + (y - cy) * size, g * (cz + (z - cz) * size)])
    const [a,b,c] = pts
    if (((b[1]-a[1])*(c[2]-a[2]) - (b[2]-a[2])*(c[1]-a[1])) * side < 0) pts.reverse()
    return pts
  }
  const inner = loop(0,.9), edge = loop(d * .68,1), outer = loop(d,.89)
  f.face(m, inner.slice().reverse())
  f.connect(m, inner, edge)
  f.connect(m, edge, outer, true)
  f.face(m, outer)
}

function ratchet(f, p, side, x, y, z, r) {
  const start = f.detail
  const profile = (rows,n=14) => revolve(f,[x,y,z],[side,0,0],
    rows.map(([a,b,m]) => [a*r,b*r,m]),n)
  const point = profile([[1,-.4],[1,.311,parkerized],[.916,.402,toolSteel]],12)
  f.face(p.dark,point.ring(.916*r,.402*r))
  f.detail = Math.max(start, 1)
  profile([[.858,.38],[.858,.454,p.slate],[.798,.514,p.steel],[.609,.514,toolSteel],
    [.566,.468,p.dark],[.479,.468,p.rubber],[.446,.604,toolSteel],[.153,.602,p.slate]])
  f.cylinder(p.grease,'x',x+side*.603*r,y,z,.227*r,.102*r,6)
  f.detail = 2
  if (r>.56) {
    profile([[.835,.489],[.823,.504,p.zinc],[.806,.514,p.steel],[.786,.517,parkerized]])
    profile([[.469,.561],[.454,.612,p.steel],[.424,.625,p.zinc],[.228,.625,toolSteel],[.215,.611,p.grease]])
  }
  bolt(f,p.hole,'x',side,x+side*.658*r,y,z,.106*r)
  const count = r>.56 ? 10 : 6
  for (let i=0; i<count; i++) {
    const a = i*Math.PI*2/count
    const back = [], face = [], socket = []
    const root = point(.71*r,.517*r,a)
    for (let j=0;j<6;j++) {
      const u = r*Math.cos(j*Math.PI/3), v = r*Math.sin(j*Math.PI/3)
      back.push([root[0],root[1]+v*.097,root[2]-side*u*.097])
      face.push([root[0]+side*r*.042,root[1]+v*.062,root[2]-side*u*.062])
      socket.push([root[0]+side*r*.046,root[1]+v*.033,root[2]-side*u*.033])
    }
    f.connect(toolSteel,back,face)
    f.face(p.zinc,face)
    f.face(p.grease,socket)
  }
  f.detail = start
}

const chrome = paint(0xc9c4bb, .161, .942)
const toolSteel = paint(0x635f5c, .329, .798)
const parkerized = paint(0x3a3836, .481, .65)

// Both ends run inside bearing caps, so only the cylindrical wall is visible.
function journal(f,m,x,y,z,r,length,n=12) {
  revolve(f,[x,y,z],[1,0,0],[[r,-length*.5],[r,length*.5,m]],n)
}

// The guide tube, shoulder and gland are turned surfaces. The rod and its
// end bearing remain on separate bones on the working knee and heel links.
function hydraulic(f, p, x, z, length, r, sliding = false, outward = 1) {
  const start = f.detail
  const end = length * (sliding ? .386 : .584)
  const side = x < 0 ? -1 : 1
  const axis = [0,-1,0]
  const at = (a, t, b) => [x + r*a*side, -t, z + r*b*outward]
  const turn = (y, rows, n = 10) => revolve(f, [x,-y,z], axis,
    rows.map(([a,t,m]) => [a*r,t*r,m]), n)

  // At range the pressure tube ends in a tapered boss around the rod.
  turn(end, [[.966,-end/r+.19],[.966,-.216,sliding ? p.camo : parkerized],[.538,0,p.dark]])
  if (!sliding) {
    turn(end, [[.562,-.035],[.562,(length*.925-end)/r,chrome]])
    f.detail = Math.max(start,1)
    turn(length*.911, [[.521,-1.478],[.873,-1.212,toolSteel],[.873,.151,parkerized]],8)
  }
  f.detail = Math.max(start,1)
  const lip = turn(end, [[.936,-.781],[1.164,-.604,toolSteel],[1.164,-.135,parkerized],
    [1.075,-.052,p.steel],[.845,-.052,toolSteel],[.823,.087,p.bronze],
    [.73,.148,p.dark],[.529,.148,p.rubber]],sliding?12:9)
  if (sliding) {
    turn(r, [[.55,-.88],[1.066,-.37,p.slate],[1.066,.23,toolSteel],[.927,.4,p.steel]])
    // Rigid return line follows the moving sleeve; swaged bends land in both bosses.
    const a = r*1.014, b = end-.957*r
    f.duct(toolSteel,[at(.72,a,.43),at(1.16,a,.763),at(1.31,a+.37*r,.817),
      at(1.31,b-.37*r,.817),at(1.19,b,.77),at(.73,b,.461)],r*.12,6)
    for (const t of [a,b]) {
      f.pipe(p.steel,at(.646,t,.394),at(1.133,t,.725),r*.239,6)
    }
    f.pipe(p.slate,at(-.661,a,.871),at(-.661,end-.413*r,.871),r*.094,6)
  }
  f.detail = 2
  if (sliding) {
    for (let j=0;j<8;j++) {
      const a = j*Math.PI/4
      f.pipe(j%2 ? p.dark : p.steel, lip(1.175*r,-.409*r,a), lip(1.175*r,-.135*r,a),.057*r,5)
    }
    f.pipe(p.dark,at(1.31,end*.576,.817),at(1.31,end*.576+.226*r,.817),.187*r,6)
    f.pipe(p.steel,at(.478,end*.576,.394),at(1.31,end*.576,.817),.112*r,6)
  } else {
    turn(length*.911, [[.769,-1.313],[.919,-1.247,p.steel],[.919,-.999,toolSteel],
      [.943,-.974,p.grease],[.943,-.874,p.dark],[.879,-.814,p.steel]])
    turn(end, [[.936,-1.167],[1.023,-1.107,p.slate],[1.023,-.977,p.steel],[.96,-.931,p.dark]])
  }
  f.detail = start
}

function looseHose(f, p, points, r) {
  const start = f.detail
  f.detail = 1
  f.duct(p.rubber, points, r, 8)
  f.detail = 2
  for (let j = 1; j < points.length; j++) {
    const a = points[j - 1], b = points[j]
    const at = t => a.map((v,i) => v + (b[i] - v) * t)
    if (j === 1 || j === points.length - 1) {
      const t = j === 1 ? 0 : 1, k = j === 1 ? 1 : -1
      f.pipe(toolSteel,at(t),at(t+.324*k),r*1.664,6)
      f.pipe(p.steel,at(t+.325*k),at(t+.729*k),r*1.241,8)
      f.pipe(p.dark,at(t+.574*k),at(t+.659*k),r*1.261,8)
    } else if (j === 2 || j === points.length-2) {
      f.pipe(parkerized,at(.33),at(.65),r*1.19,6)
      f.pipe(toolSteel,at(.38),at(.57),r*1.211,6)
    }
  }
  f.detail = start
}

function hipBridge(f, p, cfg) {
  const { stance: w, girth: g, hip } = cfg
  const base = f.joint(null, 0, hip, 0, 'pelvis')
  journal(f,p.dark,0,0,0,.56*g,2*w)
  f.cylinder(p.rubber, 'y', 0, .78, 0, 1.38 * g, .83, 20)
  mantle(f, p.slate, g, 1, [
    [-1.11,.42,.64,.65,0], [-.45,.99,1.18,.87,0], [.45,1.1,1.23,1.03,0], [.82,.85,.92,.8,0],
  ], null,p)
  mantle(f, p.ivory, g, 1, [
    [-1.02,.41,1.08,-.15,0,.16], [-.52,.61,1.44,-.27,0,.16],
    [.28,.74,1.62,-.41,0,.05], [.67,.99,1.29,-.41,0],
  ], null,p)
  f.detail = 1
  f.cylinder(p.steel, 'y', 0, .84, 0, 1.454 * g, .13, 24)
  f.cylinder(p.bronze, 'y', 0, 1.02, 0, 1.408 * g, .11, 24)
  vent(f, p, 0, .064, g, 1.01 * g, .89, 5)
  for (const s of [-1,1]) {
    const x = w * s
    f.cylinder(p.steel, 'x', x * .72, 0, 0, g * .576, g * .47, 18)
    for (let i = 0; i < 4; i++) f.cylinder(p.rubber, 'x', x * .63 + s * i * g * .13, 0, 0, g * .65, g * .089, 16)
    f.pipe(p.silver, [x * .19,.56,g * .71], [x * .87,.24,g * .61], .14 * g)
    f.pipe(p.dark, [x * .31,.51,g * .68], [x * .57,.39,g * .66], .19 * g)
    f.detail = 2
    f.pipe(p.bronze, [x * .52, .39, .76 * g], [x * .87,.04,.71 * g], .047 * g)
    f.box(p.steel, .51 * g * s, .26, -1.294 * g, .16, .28, .31)
    f.detail = 1
  }
  f.detail = 2
  chevron(f, p.label, 'z', -1, 0, .21, -1.612 * g, g * .17)
  return base
}

function upperLeg(f, p, cfg, side, L) {
  const { girth: g, index } = cfg
  const heavy = index >= 10, siege = index >= 15
  const [coverage] = cfg.guards ?? legTypes[index]
  const stop = -L * coverage
  const width = siege ? 1.62 : heavy ? 1.36 : index < 5 ? .9 : 1.15
  const paint = side === 1 ? p.amber : p.gray
  f.cylinder(p.dark, 'x', 0, 0, 0, .73 * g, 1.7 * g, 18)
  ratchet(f, p, side, .83 * side * g, 0, 0, .67 * g)
  f.loft(p.slate, 'y', 0,0,0, [
    [-L,.79*g,.85*g], [-L*.53,1.21*g,1.02*g], [-L*.21,1.54*g,1.41*g], [.26,1.21*g,1.18*g],
  ],.29)
  // Short crossheads transfer thrust into the knee cheeks.
  for (const z of [-1,1]) {
    for (const k of [-1,1]) {
      const x = k * .37 * g
      hydraulic(f, p, x, z * .74 * g, L, g * (heavy ? .258 : index < 5 ? .17 : .21))
    }
    f.cylinder(parkerized,'x',0,-L*.911,z*.74*g,.233*g,1.427*g,9)
    f.detail = 1
    for (const k of [-1,1]) {
      const y = -L*.911
      skirt(f,p.slate,k,g,.546,.154,[[.122*z,-L+.221*g],[.169*z,-L-.218*g],
        [.784*z,y-.192*g],[.939*z,y+.084*g],[.748*z,y+.257*g]])
      f.cylinder(toolSteel,'x',k*.722*g,y,z*.739*g,.167*g,g*.121,10)
      bolt(f,p.grease,'x',k,k*.79*g,y,z*.739*g,.099*g)
    }
    if (heavy) {
      f.cylinder(toolSteel,'y',0,-L*.534,z*.917*g,.126*g,L*.458,9)
      f.cylinder(parkerized,'y',0,-L*.817,z*.917*g,.153*g,L*.24,10)
      f.cylinder(p.steel,'y',0,-L*.725,z*.917*g,.161*g,g*.067,10)
    }
    f.detail = 0
  }
  mantle(f, p.camo, g, side, [
    [stop+.02,width*.85,1.16,1.18,.035,.16], [stop+.27,width,1.18,1.25,.03,.14],
    [.05,width*.82,1.02,1.24,.03], [.47,.78,.58,.8,.06],
  ])
  mantle(f, p.ivory, g, side, [
    [stop,width*.89,1.3, .76,.095,.34],
    [stop+.09,width,1.46,.83,.08,.29,true],
    [stop*.49,width*.97,1.39,.91,.14,.2],
    [.17,width*.72,1.01,.87,.072,.15], [.49,width*.63,.63,.72,.081,.08,true],
  ], paint,p)
  const outside = [
    [.46,stop*.36], [.32,stop*.88], [-.49,stop-.13], [-.87,stop+.15], [-.65,stop*.39], [-.25,.1],
  ]
  skirt(f, p.camo, side, g, width*.71, .44, outside)
  skirt(f, p.ivory, side, g, width*.99, .24, outside.map(([z,y]) => [z+.14,y-.14]))
  f.detail = 1
  rearGuard(f,p,cfg,side,stop)
  f.detail = 1
  skirt(f, p.gray, -side, g, width*.74, .19, [[.61,stop*.42],[.58,stop+.08],[-.37,stop-.06],[-.73,stop+.31],[-.57,.035]])
  // Armored louvres sweep over the top of the drive. Keep their edges
  // proud of the neighboring plates even when the thigh is fully flexed.
  mantle(f, p.gray, g, side, [
    [stop*.41,width*.97,1.53,.88,.16,.31], [stop*.37,width,1.57,.97,.18,.23,true],
    [.05,width*.91,1.21,1.16,.12,.13], [.61,width*.64,.62,.63,.06,.08],
  ], paint,p)
  if (siege) {
    skirt(f, p.gray, side, g, width + .14,.24, [[.49,stop*.16],[.19,stop*.56],[-.61,stop*.62],[-.87,stop*.27],[-.58,.09],[.25,.27]])
  }
  for (const k of [-1,1]) {
    const m = k * .86 * g
    f.pipe(p.grease, [m,stop+.21,.57*g], [m*.75,-L+.18,.51*g], .099*g)
    f.pipe(p.steel, [m,stop+.21,.57*g], [m*.87,stop*.53-L*.49,.54*g], .13*g)
  }
  looseHose(f, p, [
    [side*.69*g,-.21,.72*g],[side*.84*g,-.31,1.05*g],[side*.96*g,-.37,1.26*g],
    [side*1.07*g,-L*.28,1.34*g],[side*1.08*g,-L*.42,1.24*g],
    [side*.91*g,-L*.59,1.1*g],[side*.78*g,-L*.66,.92*g],[side*.54*g,-L*.69,.71*g],
  ], .082*g)
  f.detail = 2
  for (const [z,y] of [[.24,stop*.54],[-.44,stop+.14],[-.33,stop*.41]]) {
    stud(f, p, 'x', side, side * (width*.99+.24)*g, y, z*g, .054*g)
  }
  stencil(f, p, 'x',side,side*(width*.99+.25)*g,stop*.68,-.18*g,.42*g)
  f.detail = 0
}

function rearGuard(f,p,cfg,side,stop) {
  const { index, girth: g } = cfg
  const y = stop * .45
  if (index < 5) {
    // Long, swept fairing behind the hip. The lower guide stays uncovered.
    f.loft(p.gray,'z',side*.19*g,y,0,[
      [.96*g,1.19*g,-stop*.75],[1.31*g,.98*g,-stop*.61],[1.87*g,.32*g,.32,side*.47*g,.03],
    ])
    f.box(p.dark,side*.66*g,y+.03,1.88*g,.28*g,.22,.051)
    f.box(p.marker,side*.66*g,y+.03,1.907*g,.133*g,.098,.022)
    return
  }
  const h = -stop * .81
  const w = g * (index >= 15 ? 2.29 : index >= 10 ? 1.87 : 1.45)
  f.loft(p.slate,'z',0,y,0,[
    [.85*g,w,h],[1.26*g,w*1.05,h*1.06],[1.31*g,w*.93,h*.96,0,0,true],
  ],.15)
  for (const s of [-1,1]) {
    const x = s * .317*w
    f.loft(s === side ? p.gray : p.ivory,'z',x,y,0,[
      [1.22*g,.4*w,h],[1.43*g,.36*w,.91*h,0,.03],[1.51*g,.24*w,.64*h,-s*.063*w,-.068,true],
    ],.09)
    f.detail = 2
    for (const k of [-1,1]) bolt(f,p.zinc,'z',1,x-s*.063*w,y-.068+k*h*.23,1.519*g,.043*g)
    f.detail = 1
  }
  f.loft(side === 1 ? p.amber : p.camo,'z',0,y,0,[
    [1.18*g,.397*w,h],[1.46*g,.342*w,h*.94],[1.55*g,.26*w,h*.79,0,.02,true],
  ],.117)
  f.detail = 2
  stencil(f,p,'z',1,0,y-h*.19,1.562*g,.2*w,side === 1)
  numberPlate(f,side === 1 ? p.dark : p.stripe,'z',1,0,y+h*.128,1.563*g,.164*w,cfg.number)
  f.detail = 1
  if (index >= 15) {
    f.loft(p.gray,'z',0,stop*.13,0,[
      [.57*g,w*1.29,.76],[1.42*g,w*1.12,.66],[1.76*g,w,.267,0,.15],
    ])
    f.box(p.dark,0,stop*.13+.155,1.77*g,w*.67,.24,.081)
    warning(f,p.amber,'z',1,0,stop*.13+.155,1.77*g+.052,.18,8)
  }
}

function greaves(f,p,cfg,side,L) {
  const { index, girth: g, bend } = cfg
  if (cfg.greave === 'scales') {
    // The shield side has a third overlapping leaf over the ankle.
    for (let i = 0; i < (side > 0 ? 3 : 2); i++) {
      const y = -L * (.104 + .208 * i), w = 1.16 - .12 * i
      const lip = .22 - i * .14
      mantle(f, i === 1 ? p.camo : p.ivory, g, side, [
        [y - .31*L, .73*w, 1.61+lip, -.58, .09, .19],
        [y - .28*L, w, 1.74+lip, -.43, .08, .16, true],
        [y - .11*L, w, 1.79+lip, -.26, .04, .06],
        [y, .84*w, 1.49+lip, -.28, .03, .03, true],
      ], p.camo, p)
      f.detail = 1
      const x = side * (w + .04) * g
      f.cylinder(p.dark, 'x', x, y - .13*L, -.79*g, .121, .16, 12)
      stud(f, p, 'x', side, x + side*.09, y - .13*L, -.79*g, .069)
      if (!i) {
        f.duct(p.slate,[[side*.81*g,y-.26*L,-1.56*g],[side*.67*g,y-.126*L,-1.89*g],
          [side*.42*g,y+.028,-1.51*g]],.079,8)
        f.plate(p.gray,side*.49*g,y-.172*L,-1.991*g,.234,.359,.127,.618,.041)
      }
      f.detail = 0
    }
    return
  }
  if (cfg.greave === 'vane') {
    // A swept brake fairing behind the shin leaves the piston rods exposed.
    f.loft(p.slate,'z',0,-L*.37,0,[
      [.22*g,1.57*g,L*.52],[1.32*g,1.41*g,L*.35,0,.09],[1.71*g,.81*g,L*.17,0,.17],
    ])
    for (const k of [-1,1]) {
      skirt(f,p.ivory,k,g,.32,.27,[[.58,-L*.2],[.66,-L*.53],[1.39,-L*.418],
        [2.39,-L*.14],[2.62,-L*.01],[1.81,-L*.054]])
      f.detail = 1
      f.pipe(p.steel,[k*.48*g,-L*.31,.94*g],[k*.48*g,-L*.075,2.31*g],.06)
      stud(f,p,'x',k,k*.61*g,-L*.25,1.42*g)
      f.detail = 0
    }
    vent(f,p,0,-L*.37+.17,1.712*g,.62*g,L*.14,3)
    return
  }
  if (cfg.greave === 'ridge') {
    // A peaked poleyn and a long keel carry the breastplate's central ridge.
    mantle(f,p.gray,g,side,[
      [-.82*L,.34,1.32,-.47,.04,.11],[-.68*L,.56,1.64,-.53,.04,.18],
      [-.42*L,.89,1.87,-.51,.03,.23],[-.16*L,.86,1.42,-.58,0,.08],
    ],p.camo,p)
    mantle(f,p.ivory,g,side,[
      [-.39*L,.51,1.91,-.69,0,.24],[-.35*L,.74,1.98,-.55,.02,.23,true],
      [-.12*L,1.12,2.03,-.37,.06,.17],[.22,1.08,1.87,-.24,.05,.08],
      [.76,.74,1.62,-.34,.04,.04],[.88,.61,1.49,-.42,0,.02,true],
    ],p.amber,p)
    f.detail = 1
    for (const k of [-1,1]) {
      f.duct(p.slate,[[k*.31*g,-.39*L,-1.82*g],[k*.6*g,-.17*L,-1.83*g],
        [k*.7*g,.08,-1.69*g],[k*.48*g,.67,-1.46*g]],.053*g,8)
    }
    f.detail = 0
    return
  }
  if (index < 5) {
    const fin = index === 3 || index === 0
    const z = fin ? 1.98 : 1.48
    skirt(f,p.camo,side,g,.41,.29,[[.16,-L*.12],[.06,-L*.54],[.41,-L*.66],[1.03,-L*.25],[z,-.19],[.74,-.19]])
    skirt(f,p.ivory,side,g,.66,.18,[[.13,-L*.24],[.24,-L*.53],[.57,-L*.41],[z,-.21],[.79,-.312]])
    f.loft(p.gray,'z',0,-L*.16,0,[
      [.38*g,1.24*g,.85],[1.19*g,.87*g,.54,0,.12],[z*g,.49*g,.23,0,.34],
    ])
    return
  }
  if (index < 10) {
    const rise = bend < 0 ? 1.47 : 1.23
    f.loft(p.gray,'z',0,-L*.34,0,[
      [.34*g,1.57*g,L*.51],[rise*g,1.33*g,L*.31,0,L*.08],[1.78*g,.78*g,L*.18,0,L*.11],
    ])
    f.detail = 1
    vent(f,p,0,-L*.229,1.784*g,.56*g,L*.134,3)
    f.detail = 0
    return
  }
  // A spaced inner greave, stepped and clipped at the knee and ankle
  // pivots to leave the central pair of chrome struts in view.
  const siege = index >= 15
  const depth = siege ? 1.43 : .95
  const outline = [
    [-1.13,-L*.26],[-.19,-L*.19],[.86*depth,-L*.37],
    [.68*depth,-L*.65],[.24,-L*.84],[-.52,-L*.68],
  ]
  skirt(f,p.camo,-side,g,.586,.38,outline)
  skirt(f,p.ivory,-side,g,.914,.21,[
    [-.96,-L*.34],[-.12,-L*.244],[.78*depth,-L*.39],[.55*depth,-L*.54],[-.41,-L*.49],
  ])
  skirt(f,p.gray,-side,g,.878,.181,[
    [-.41,-L*.48],[.58*depth,-L*.52],[.39*depth,-L*.68],[.07,-L*.798],[-.36,-L*.64],
  ])
  f.detail = 2
  stencil(f,p,'x',-side,-1.132*g*side,-L*.4,-.04*g,.568*g,true)
  for (const [z,t] of [[.13,.33],[-.39,.35],[.28,.595],[-.059,.681]]) {
    bolt(f,p.zinc,'x',-side,-side*g*(t < .5 ? 1.137 : 1.069),-L*t,z*g,.05*g)
  }
  f.detail = 0
  if (siege) {
    skirt(f,p.gray,side,g,1.01,.47,outline)
    const t = index === 16 || index === 19 ? .66 : .49
    for (let i = 0; i < 2; i++) {
      const y = -L*(t-.19*i)
      f.loft(i === 0 ? p.gray : p.ivory,'z',0,y,0,[
        [.46*g,2.41*g,L*.31],[1.46*g,2.63*g,L*.23,0,.11],[1.73*g,2.23*g,L*.14,0,.19,true],
      ],.127)
      f.detail = 1
      f.box(p.dark,0,y+.17,1.737*g,1.95*g,.143,.041*g)
      for (const s of [-1,1]) f.box(i ? p.marker : p.amber,s*.84*g,y+.17,1.766*g,.24*g,.091,.04*g)
      f.detail = 0
    }
  }
}

function lowerLeg(f, p, cfg, side, L) {
  const { girth: g, index, bend } = cfg
  const h = L * (cfg.guards ?? legTypes[index])[1], heavy = index >= 10
  const w = index >= 15 ? 1.39 : heavy ? 1.21 : index < 5 ? .82 : 1.04
  const b = bend * g
  const paint = side === 1 ? p.amber : p.ivory
  journal(f,p.rubber,0,0,0,.754*g,1.85*g)
  f.detail = 1
  for (const k of [-1,1]) {
    revolve(f,[0,0,0],[k,0,0],[[.74*g,.576*g],[.814*g,.603*g,p.steel],
      [.814*g,.661*g,p.slate],[.797*g,.667*g,p.dark],[.797*g,.817*g,parkerized],[.736*g,.826*g,p.steel]],14)
  }
  f.detail = 0
  // Hold the caps proud of the sloped cheeks, including the thicker
  // outboard shroud used on the siege knees.
  const axle = w*.7 + .339
  ratchet(f,p,side,axle*side*g,0,0,.687*g)
  ratchet(f,p,-side,-(.64*w+.114)*side*g,0,0,.601*g)
  if (heavy) journal(f,parkerized,side*.849*g,0,0,.696*g,.501*g)
  f.loft(p.dark,'y',0,0,0,[
    [-L,.92*g,1.02*g],[-L*.69,.69*g,.64*g],[-L*.29,1.14*g,1.13*g],[.09,1.18*g,1.21*g],
  ],.29)
  const railZ = -.59 * b
  for (const s of [-1,1]) {
    hydraulic(f, p, s * .39*g, railZ, L, (heavy ? .265 : index < 5 ? .181 : .231) * g)
    f.detail = 1
    f.pipe(p.grease, [s*.66*g,-h*.48,railZ*.71], [s*.68*g,-L*.88,railZ*.54], .116*g)
    f.detail = 0
  }
  const outside = [
    [.51,-.41*h], [.36,-h], [-.27,-h-.35], [-.76,-h+.08], [-.83,-.43*h], [-.26,.14],
  ]
  // The shoulder of the shin extends below the hinge. Rake it away from
  // the femur on the folding side of the joint.
  mantle(f, p.slate, g, side, [
    [-h,w*.89,1.11,.71,.01,.22],[-.43*h,w,1.36,.78,.01,.17],[.26,w*.74,.89,.56,.02],
  ])
  const cap = bend === 1 ? .64*g : .16*g
  mantle(f, p.ivory, g, side, [
    [-h+.18,w*.76,1.07,.22,.02,.24],[-h+.31,w*.94,1.4,.33,.04,.21,true],
    [-h*.29,w*1.07,1.68,.53,.06,.13],[cap*.76,w*.97,1.49,.42,.04,.081],
    [cap,w*.87,1.22,.19,.04,.021,true],
  ],paint,p,side === -1)
  skirt(f,p.gray,side,g,w*.7,.46,outside)
  skirt(f,p.ivory,-side,g,w*.64,.23,outside.map(([z,y])=>[z,y*.87]))
  if (bend === -1) {
    f.loft(p.gray,'z',0,0,0,[[.28*g,w*1.5*g,1.41],[.92*g,w*1.64*g,1.24],[1.42*g,w*.83*g,.52,0,.25]])
    f.cylinder(p.slate,'x',0,.02,1.08*g,.31*g,1.23*g,16)
  }
  const shinToe = index < 5 ? .67 : index >= 15 ? .95 : .84
  const shank = [
    [-.21,-h*.55], [-.57,-L*shinToe+.24], [-.92,-L*shinToe], [-1.12,-L*shinToe+.31], [-1.19,-h*.77],[-.92,-h*.53],
  ]
  skirt(f, p.gray,side,g,.45,.36,shank)
  if (index >= 5) {
    skirt(f,p.ivory,side,g,.77,.18,shank.map(([z,y])=>[z-.042,y-.18]))
    f.detail = 1
    skirt(f,p.camo,side,g,.926,.105,[
      [-1.17,-L*.434],[-.79,-L*.39],[-.59,-L*.534],[-1.17,-L*.708],
    ])
    f.detail = 2
    stencil(f,p,'x',side,1.038*g*side,-L*.495,-.917*g,.313*g)
    for (const k of [-1,1]) bolt(f,p.steel,'x',side,1.043*g*side,-L*(.495+.061*k),(-.948-.099*k)*g,.044*g)
    f.detail = 0
  }
  if (index !== 12 && (index % 3 === 1 || index >= 15)) {
    mantle(f, p.gray, g, side, [
      [-L*.91,.5,1.18,-.41,.06,.08],[-L*.76,w*.61,1.43,-.42,.04,.18],
      [-h*.66,w*.83,1.27,-.33,.06,.06],
    ], index >= 15 ? p.amber : p.camo)
  }
  greaves(f,p,cfg,side,L)
  f.detail = 1
  const hoseOffset = index >= 15 ? .236 : 0
  for (let i = 0; i < (heavy ? 2 : 1); i++) {
    const at = (x,t,z) => [side*g*(x+Math.min(1,t*6,(.81-t)*8)*hoseOffset),-L*t,g*(z + .211*i)]
    looseHose(f,p,[
      at(.72,.06,.03), at(1.11,.12,.21), at(1.33,.21,.34), at(1.44,.31,.41),
      at(1.45,.43,.43), at(1.36,.57,.44), at(1.17,.69,.44),
      at(.98,.75,.41), at(.63,.81,.21),
    ],g * (.092-i*.019))
  }
  journal(f,p.steel,side*.67*g,-L*.78,.23*b,.31*g,1.08*g)
  skirt(f,parkerized,side,g,.746,.213,[
    [-.282,-L*.423],[.243,-L*.422],[.23*bend+.274,-L*.763],[.23*bend+.151,-L*.843],
    [.23*bend-.24,-L*.821],[.23*bend-.359,-L*.703],
  ])
  f.cylinder(parkerized,'x',side*.887*g,-L*.78,.23*b,.374*g,.161*g,12)
  for (let i=0;i<(heavy ? 2 : 1);i++) {
    f.pipe(p.slate,[side*.78*g,-L*.797,(.31+.211*i)*g],[side*.67*g,-L*.788,.23*b],.119*g)
  }
  if (heavy) {
    const y = -h*.59
    skirt(f, p.camo,side,g,w*.71+.38,.18,[[.08,y+.21],[.08,y-.18],[-.79,y-.29],[-.89,y-.051],[-.68,y+.27]])
    mantle(f, p.gray, g, side, [
      [-L*.39,.66,.13,1.13,0],[-L*.36,.85,.26,1.32,0,0,true],
      [-L*.21,.9,.21,1.28,0],[-L*.11,.72,.17,.87,0],
    ], null,p)
    f.loft(p.camo,'z',0,-L*.287,0,[
      [1.18*g,.93*g,.151*L],[1.36*g,.78*g,.126*L],
    ])
    chevron(f,p.stripe,'z',1,0,-L*.285,1.371*g,.276*g)
    for (const s of [-1,1]) bolt(f,p.steel,'z',1,s*.31*g,-L*.29,1.366*g,.051*g)
  }
  f.detail = 2
  // Keep the return hoses together in a bolted split saddle.
  const hoseZ = heavy ? .518 : .427
  f.loft(toolSteel,'x',side*(1.432+hoseOffset)*g,-L*.386,hoseZ*g,[
    [-.164*g,(heavy ? .503 : .294)*g,.093],[.151*g,(heavy ? .503 : .294)*g,.093],
  ])
  bolt(f,p.zinc,'x',side,side*(1.588+hoseOffset)*g,-L*.386,hoseZ*g,.038*g)
  for (const t of [.572,.664]) {
    bolt(f,p.steel,'x',side,side*.968*g,-L*t,.122*b,.061*g)
    bolt(f,p.grease,'x',side,side*.971*g,-L*t,.122*b,.029*g)
  }
  const px = side*(w*.71+.574)*g
  if (heavy) {
    chevron(f,p.stripe,'x',side,px,-h*.55,-.36*g,.241*g)
    for (const k of [-1,1]) bolt(f,p.zinc,'x',side,px,-h*.58,(-.363+k*.286)*g,.042*g)
  }
  for (const k of [-1,1]) {
    f.cylinder(p.grease,'x',k*.68*g,-L*.84,railZ*.83,.172*g,.28*g,12)
    bolt(f,p.zinc,'x',k,k*.84*g,-L*.84,railZ*.83,.09*g)
    f.duct(toolSteel,[[k*.3*g,-h*.93,-.98*g],[k*.32*g,-L*.782,-.83*g],
      [k*.356*g,-L*.842,-.692*g],[k*.394*g,-L*.878,-.48*g]],.044*g,6)
  }
  f.detail = 0
}

function claw(f, p, yaw, reach, g, width, armored) {
  const start = f.positions.length
  const segment = (m, sections) => f.loft(m,'z',0,0,0,sections.map(
    ([d,w,h,y,edge]) => [-d * reach * g,w * width * g,h,0,y,edge]
  ),.22)
  // Split-track shoe with a rounded knuckle, hard toe cap and separate treads.
  segment(p.rubber, [[2.54,.74,.158,-.751],[2.43,.93,.24,-.731],[1.72,.97,.24,-.731],[1.55,.74,.14,-.77]])
  segment(p.slate, [[2.56,.71,.23,-.67],[2.42,.92,.42,-.565,true],[1.93,1,.67,-.35],[1,.76,.63,-.043],[.43,.62,.44,.01]])
  segment(p.gray, [[2.53,.77,.16,-.579],[2.37,1.03,.39,-.411,true],[1.97,1.01,.554,-.243],[1.73,.82,.27,-.18]])
  segment(p.ivory, [[2.04,.83,.18,-.067],[1.65,.99,.41,.074],[1.11,.86,.51,.18],[.76,.67,.31,.19]])
  const hinge = -1.147*g*reach
  f.cylinder(parkerized,'x',0,.017,hinge,.306,width*g*1.069,9)
  f.detail = 1
  for (const s of [-1,1]) {
    const x = s * width*g
    revolve(f,[x*.515,.017,hinge],[s,0,0],[
      [.238,0],[.238,.047*g,toolSteel],[.207,.076*g,p.steel],[.128,.076*g,parkerized],
      [.109,.084*g,p.dark],[.042,.084*g,p.grease],
    ],10)
    bolt(f,p.dark,'x',s,x*.515+s*.086*g,.017,hinge,.066)
    f.pipe(toolSteel,[x*.442,.159,-1.234*g*reach],[x*.474,-.016,-1.821*g*reach],.073*g,6)
  }
  if (armored) segment(p.camo, [[2.47,.47,.11,-.287],[2.02,.6,.24,.034],[1.92,.42,.17,.021]])
  for (let j=0;j<4;j++) segment(p.dark,[
    [1.808+.215*j,1.022,.152,-.747],[1.795+.215*j,1.035,.19,-.763],[1.664+.215*j,1.035,.19,-.763],
  ])
  f.detail = 2
  // Replaceable wear bars with flat countersunk fasteners on the toe.
  for (const t of [0,.143,.286,.429]) {
    const y=.444-t*.351
    segment(toolSteel,[[1.313+t,.63,.059,y-.041],[1.224+t,.712,.063,y]])
  }
  segment(parkerized,[[2.583,.628,.162,-.59],[2.484,.893,.146,-.458],[2.422,.86,.088,-.402]])
  for (const k of [-1,1]) {
    f.pipe(toolSteel,[k*.381*width*g,-.54,-2.47*g*reach],[k*.41*width*g,-.14,-2.12*g*reach],.034*g,6)
    bolt(f,p.steel,'z',-1,k*.19*width*g,-.587,-2.59*g*reach,.041*g)
    f.cylinder(p.steel,'y',k*.203*width*g,.469,-1.246*g*reach,.034*g,.032,6)
  }
  // Radial layout without adding a skin joint for each fixed shoe.
  const c = Math.cos(yaw), s = Math.sin(yaw)
  for (let j = start; j < f.positions.length; j += 3) {
    const px = f.positions[j] - f.origin[0], pz = f.positions[j+2] - f.origin[2]
    f.positions[j] = f.origin[0] + c*px + s*pz
    f.positions[j+2] = f.origin[2] - s*px + c*pz
    const nx = f.normals[j], nz = f.normals[j+2]
    f.normals[j] = c*nx + s*nz
    f.normals[j+2] = -s*nx + c*nz
  }
  f.detail = 0
}

function siegeTrack(f,p,g,side,long) {
  const end = long ? 2.44 : 2.11
  const x = side*g*1.21
  f.loft(p.dark,'z',x,0,0,[
    [-2.35*g,.63*g,.39,0,-.59],[-1.82*g,1.04*g,.69,0,-.481],
    [(end-.39)*g,1.04*g,.72,0,-.472],[end*g,.78*g,.45,0,-.55],
  ])
  f.loft(p.gray,'z',x,0,0,[
    [-2.22*g,.71*g,.28,0,-.386],[-1.09*g,1.08*g,.58,0,-.117],
    [1.16*g,1.12*g,.68,0,-.062],[(end-.14)*g,.78*g,.31,0,-.327],
  ])
  f.detail = 1
  for (let i = 0; i < 10; i++) {
    const z = g*(-1.94 + (end+1.49)*i/9)
    f.loft(p.rubber,'y',x,-.698,z,[[-.16,1.117*g,.324*g],[.16,1.14*g,.366*g]],.111)
    f.box(p.steel,x+side*.57*g,-.619,z,.09*g,.179,.281*g)
  }
  for (let i = -1; i <= 1; i++) {
    f.cylinder(p.rubber,'x',x+side*.49*g,-.25,i*1.16*g,.33,.19,12)
    f.cylinder(p.steel,'x',x+side*.49*g+side*.1,-.25,i*1.16*g,.212,.06,10)
    f.cylinder(p.grease,'x',x+side*.49*g+side*.15,-.25,i*1.16*g,.129,.083,6)
    f.plate(p.camo,x,.208,i*.74*g,.947*g,.233,.656*g,.78,-.06)
  }
  f.box(p.dark,x,-.535,end*g+.018,.617*g,.233,.067)
  f.box(p.amber,x,-.535,end*g+.059,.47*g,.113,.031)
  f.detail = 0
}

// The 102-ton frame bears weight on a forged rocker and four replaceable
// cleated soles. The recessed channel leaves room for the ankle rams.
function rocker(f,p,g){
  f.detail=0
  f.loft(p.slate,'z',0,0,0,[
    [-2.46*g,2.82*g,.32,0,-.48],[-1.68*g,3.38*g,.69,0,-.317],
    [-.33*g,3.54*g,1.15,0,-.11],[1.37*g,3.49*g,.78,0,-.247],[2.26*g,2.82*g,.45,0,-.377]
  ],.18)
  for(const sign of [-1,1]){
    const x=sign*.921*g
    f.loft(p.camo,'z',x,0,0,[
      [-2.78*g,1.25*g,.18,0,-.54],[-2.16*g,1.58*g,.53,0,-.35,true],
      [-1.01*g,1.61*g,.72,0,-.251],[.14*g,1.68*g,.926,0,-.146],
      [1.51*g,1.65*g,.645,0,-.211],[2.48*g,1.264*g,.39,0,-.378]
    ])
    f.loft(p.ivory,'z',x,0,0,[
      [-2.69*g,1.284*g,.213,0,-.309],[-2.25*g,1.48*g,.436,0,-.169,true],
      [-1.86*g,1.49*g,.58,0,-.059],[-1.133*g,1.21*g,.396,0,.224]
    ])
    f.loft(p.gray,'z',x,0,0,[
      [.859*g,1.4*g,.355,0,.131],[1.464*g,1.448*g,.481,0,.077],[2.39*g,1.161*g,.374,0,-.158]
    ])
    f.plate(p.ivory,sign*1.33*g,.169,-.191,.862*g,1.211,1.839*g,.73,.26,-sign*.226)
    bearing(f,p,sign*1.511*g,.213,-.288,sign,.482*g)
    for(const toe of [-1,1]){
      const z=toe*(toe<0?1.458:1.294)*g
      f.plate(p.rubber,x,-.701,z,1.715*g,.303,2.263*g,.944,0,0,.148)
      f.detail=1
      for(let k=-2;k<=2;k++){
        f.box(parkerized,x,-.737,z+k*.427*g,1.819*g,.234,.289*g)
        f.box(toolSteel,x+sign*.887*g,-.682,z+k*.427*g,.091,.131,.157*g)
      }
      f.detail=0
    }
    f.detail=1
    f.loft(p.dark,'z',x,0,0,[[-2.45*g,.691*g,.142,0,-.104],[-2.16*g,.793*g,.25,0,.017],[-1.26*g,.854*g,.17,0,.324]])
    f.box(parkerized,x,-.352,-2.692*g,1.074*g,.174,.059)
    warning(f,p.amber,'z',-1,x,-.348,-2.693*g-.033,.119,7)
    f.box(p.dark,x,-.178,2.419*g,.937*g,.178,.112)
    f.box(p.marker,x,-.17,2.419*g+.063,.26*g,.052,.032)
    f.detail=2
    for(const s of [-1,1]){
      const a=x+s*.482*g
      f.pipe(toolSteel,[a,-.126,-2.34*g],[a,.282,-1.272*g],.053*g,8)
      bolt(f,p.zinc,'z',-1,a,-.35,-2.692*g-.053,.047)
      bolt(f,toolSteel,'z',1,a,-.19,2.421*g+.067,.056)
    }
    f.detail=0
  }
}

function shoe(f,p,cfg,side) {
  const { girth: g, index, bend } = cfg
  const [, , reach, count, sweep] = cfg.guards ?? legTypes[index]
  const siege = index >= 15
  const width = index < 5 ? .83 : siege ? 1.18 : 1.02
  f.cylinder(p.rubber,'y',0,-.58,0,.87*g,.553,12)
  const boss = revolve(f,[0,0,0],[0,1,0],[[.834*g,-.492],[1.08*g,-.463,p.dark],
    [.939*g,-.092,p.dark],[.88*g,-.047,toolSteel],[.88*g,.212,p.slate]],10)
  f.face(p.slate,boss.ring(.88*g,.212))
  journal(f,p.steel,0,.038,0,.53*g,1.74*g,14)
  const pinZ = 1.1934*g*bend
  journal(f,toolSteel,0,0,pinZ,.209*g,1.926*g)
  for (const s of [-1,1]) {
    skirt(f,p.camo,s,g,.789,.146,[
      [.132*bend,.169*g],[.758*bend,.229*g],[1.271*bend,.274*g],
      [1.454*bend,.055*g],[1.351*bend,-.235*g],[.12*bend,-.362*g],
    ])
    f.cylinder(parkerized,'x',s*.56*g,0,pinZ,.292*g,.38*g,10)
    ratchet(f,p,s,s*g*.95,.018,0,.482*g)
  }
  mantle(f,p.ivory,g,side,[
    [-.248,.48,1.31,-.39,0,.07],[-.11,.72,1.23,-.17,0,.13,true],
    [.55,.82,1.17,.43,0,.055],[.73,.68,.62,.52,0],
  ],null,p)
  if(index===19)rocker(f,p,g)
  else if (siege && count !== 1) {
    for (const s of [-1,1]) siegeTrack(f,p,g,s,index === 18)
    claw(f,p,0,reach,g,1.34,true)
    claw(f,p,Math.PI,.85,g,1.26,true)
  } else if (count === 1) {
    claw(f,p,0,reach,g,width,true)
    for (const s of [-1,1]) {
      const inner = s === side && index === 12
      claw(f,p,s*sweep*(inner?.68:1),reach*(inner?.84:.97),g,width,true)
    }
    if (siege) for (const s of [-1,1]) claw(f,p,Math.PI + s*.62,reach*.78,g,width,false)
    else claw(f,p,Math.PI,.78,g,width,false)
  } else {
    if (count === 3) claw(f,p,0,reach*1.08,g,.73*width,true)
    for (const s of [-1,1]) claw(f,p,s*(count === 3 ? Math.max(.53,sweep) : sweep),reach,g,width*(count === 3 ? .88 : 1),true)
    if (index < 5) {
      f.loft(p.slate,'z',0,0,0,[
        [.39*g,.86*g,.45,0,-.18],[1.35*g,.72*g,.61,0,-.239],[2.47*g,.39*g,.24,0,-.729],
      ])
      f.loft(p.ivory,'z',0,0,0,[[.65*g,.96*g,.38,0,.06],[1.48*g,.89*g,.29,0,-.056],[2.26*g,.34*g,.16,0,-.568]])
      f.cylinder(p.rubber,'y',0,-.74,2.21*g,.31*g,.23,8)
      f.detail=2
      for(const s of [-1,1]) {
        f.pipe(parkerized,[s*.282*g,-.048,1.398*g],[s*.101*g,-.656,2.28*g],.065*g,6)
        bolt(f,p.steel,'x',s,s*.361*g,-.318,1.481*g,.066*g)
      }
      f.detail=0
    } else if (index < 10) {
      f.loft(p.rubber,'z',0,0,0,[[.45*g,1.25*g,.35,0,-.581],[2.04*g,1.61*g,.29,0,-.712]])
      f.loft(p.gray,'z',0,0,0,[[.26*g,1.81*g,.65],[1.46*g,1.7*g,.73,0,-.143],[2.13*g,1.43*g,.28,0,-.485]])
      f.detail = 1
      f.box(parkerized,0,-.503,2.139*g,1.226*g,.192,.059*g)
      warning(f,p.amber,'z',1,0,-.511,2.178*g,.124,5)
      f.detail=2
      for(const s of [-1,1]) {
        bolt(f,p.steel,'z',1,s*.487*g,-.503,2.176*g,.048*g)
        f.pipe(toolSteel,[s*.721*g,.142,1.379*g],[s*.601*g,-.32,2.114*g],.062*g,6)
      }
      for(let i=0;i<3;i++) {
        const t=i*.154
        f.pipe(parkerized,[-.506*g,.174-t*.792,(1.533+t)*g],[.506*g,.174-t*.792,(1.533+t)*g],.054*g,6)
      }
      f.detail = 0
    } else {
      for (const s of [-1,1]) claw(f,p,Math.PI+s*.45,reach*.78,g,width,false)
    }
  }
  f.detail = 1
  f.cylinder(p.steel,'y',0,-.38,0,1.09*g,.12,16)
  for (const s of [-1,1]) {
    revolve(f,[s*.742*g,0,pinZ],[s,0,0],[
      [.262*g,0],[.277*g,.044*g,p.steel],[.28*g,.193*g,toolSteel],
      [.235*g,.237*g,p.steel],[.141*g,.237*g,parkerized],[.112*g,.205*g,p.rubber],
    ],12)
    f.cylinder(toolSteel,'x',s*1.001*g,0,pinZ,.143*g,.117*g,6)
    bolt(f,p.grease,'x',s,s*1.064*g,0,pinZ,.078*g)
  }
  f.detail = 2
  f.box(p.slate,0,.033,-1.221*g,.312*g,.23,.11)
  chevron(f,p.stripe,'z',-1,0,.033,-1.221*g-.059,.184*g)
  for (const s of [-1,1]) {
    stud(f,p,'z',-1,s*.327*g,.037,-1.187*g,.043*g)
    skirt(f,p.slate,s,g,.916,.055,[[.38*bend,.116*g],[.878*bend,.099*g],
      [1.032*bend,-.127*g],[.427*bend,-.21*g]])
    for(const z of [.541,.812])bolt(f,p.steel,'x',s,s*.978*g,-.03,z*g*bend,.051*g)
  }
}

function piston(f, p, x, length, r) {
  // Lengthwise only. solveKnee scales this bone to stay seated in the
  // wiper at full extension. The pin and its keeper stay on the joint.
  revolve(f,[x,0,0],[0,1,0],[
    [.84*r,0],[.836*r,.068*length,parkerized],[.562*r,.092*length,toolSteel],
    [.562*r,.5*length,chrome],
  ],12)
  f.detail = 1
  revolve(f,[x,0,0],[0,1,0],[
    [.787*r,.042*length],[.954*r,.051*length,p.dark],[.954*r,.071*length,toolSteel],
    [.81*r,.074*length,p.steel],[.716*r,.081*length,p.grease],[.694*r,.097*length,toolSteel],
    [.551*r,.1*length,p.dark],
  ],10)
  f.detail = 0
}

export function actuators(f,p,cfg,side,thigh,shin,upper,lower) {
  const { girth: g, bend, index } = cfg
  const b = bend*g
  const length = upper + lower
  const x = side * 1.121*g
  const kRam = f.joint(thigh, x, -upper*.18, .23*b, 'knee-ram')
  const r = index < 5 ? .174 : index < 10 ? .211 : index < 15 ? .248 : .269
  hydraulic(f,p,0,0,length,g*r,true,bend)
  f.cylinder(parkerized,'x',0,0,0,.268*g,.739*g,12)
  f.detail=1
  f.cylinder(toolSteel,'x',side*.371*g,0,0,.214*g,.136*g,10)
  bolt(f,p.grease,'x',side,side*.444*g,0,0,.081*g)
  const kRod = f.joint(kRam,0,-length*.79,0,'knee-pin')
  piston(f,p,0,length,r*g)
  f.bind(shin)
  journal(f,parkerized,x,-lower*.78,.23*b,.284*g,.51*g)
  ratchet(f,p,side,x+side*.217*g,-lower*.78,.23*b,.308*g)
  const ram = f.joint(shin,0,-lower*.23,.918*b,'ankle-ram')
  const heel = g * (index < 5 ? .194 : index < 10 ? .232 : .266)
  f.cylinder(parkerized,'x',0,0,0,.251*g,1.84*g,9)
  for (const s of [-1,1]) hydraulic(f,p,s*.56*g,0,lower,heel,true,bend)
  const rod = f.joint(ram,0,-lower*.77,0,'heel-pin')
  for (const s of [-1,1]) piston(f,p,s*.56*g,lower,heel)
  return { ram, rod, kRam, kRod }
}

// Vectoring lift nozzles are carried by the running gear. They keep firing
// down the travel axis when the gun deck traverses to engage a flank.
export function liftJet(f,p,cfg,side) {
  const {girth:g,tandem,stance}=cfg
  const x=side*(tandem ? stance*.87 : .74*g), z=(tandem?.38:1.369)*g
  const r=.478*g
  f.detail=0
  f.loft(p.slate,'y',x,0,z,[
    [-.41*g,1.86*r,1.96*r],[-.22*g,2.33*r,2.64*r,0,.18*g],
    [.32*g,2.41*r,2.74*r,0,.26*g],[.582*g,1.81*r,2.33*r,0,.38*g],
  ])
  const turn=(rows)=>revolve(f,[x,-.385*g,z],[0,-1,0],
    rows.map(([radius,d,m])=>[radius*r,d*r,m]),20)
  const bell=turn([[1,-.305],[.925,.196,toolSteel],[.73,.49,parkerized],[.899,1.174,p.steel],
    [.927,1.239,p.bronze],[.795,1.239,p.steel],[.585,.534,p.dark]])
  f.face(p.heat,bell.ring(.585*r,.534*r))
  f.detail=1
  f.plate(p.camo,x,.126*g,z+r*1.026,r*1.74,.62*g,.376*r,.89,.123*r)
  f.box(p.amber,x,.082*g,z+1.224*r,1.046*r,.064*g,.036*g)
  turn([[.947,.063],[1.011,.16,p.dark],[1.012,.291,p.steel],[.793,.376,parkerized]])
  f.detail=2
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12,b=a+.343
    f.face(i%3 ? parkerized : toolSteel,[bell(.749*r,.468*r,a),bell(.749*r,.468*r,b),
      bell(.902*r,1.116*r,b+.074),bell(.902*r,1.116*r,a+.074)])
  }
  f.duct(p.bronze,[[x*.81,.149*g,z-.29*g],[x*.96,.652*g,z-.297*g],[x,.644*g,z],[x,.37*g,z+.09*g]],r*.174)
  return [x,-.385*g-1.23*r,z,.79*r]
}

export function undercarriage(f, p, cfg) {
  const { hip, stance, bend, splay, tandem, girth:g } = cfg
  const pelvis = tandem?f.joint(null,0,hip,0,'pelvis'):hipBridge(f,p,cfg)
  if(tandem){
    const r=tandem
    f.loft(p.dark,'z',0,0,0,[
      [-r-.83,stance*1.4,.78],[-r,stance*2,1.46],[-r*.58,stance*1.38,1.58],
      [r*.58,stance*1.38,1.58],[r,stance*2,1.46],[r+.9,stance*1.51,.54],
    ])
    f.cylinder(p.slate,'y',0,.72,0,1.92*g,.64,30)
    f.cylinder(p.bronze,'y',0,.91,0,1.96*g,.094,30)
    if (cfg.index === 7) {
      // The delta hull has a raised belly, leaving room for a deeper turntable.
      revolve(f,[0,0,0],[0,1,0],[
        [1.793*g,.95],[1.793*g,1.102,p.dark],[1.538*g,1.212,toolSteel],
        [1.538*g,1.434,p.slate],[1.769*g,1.514,p.dark],[1.758*g,1.784,p.camo],
      ],24)
      f.detail=1
      f.cylinder(p.steel,'y',0,1.244,0,1.574*g,.056,24)
      f.detail=2
      for(let j=0;j<22;j++) {
        const a = Math.PI*j/11
        f.cylinder(parkerized,'y',1.68*g*Math.cos(a),1.156,1.68*g*Math.sin(a),.074,.111,6)
      }
      f.detail=0
    }
    for(const side of [-1,1]){
      const x=side*stance
      journal(f,p.dark,0,0,r*side,.68*g,stance*2,14)
      f.plate(p.gray,0,.45,r*side,stance*1.74,.99,1.95,.86,-side*.28)
      f.plate(p.ivory,0,.17,(r+.91)*side,stance*1.49,.79,.34,.81,-side*.14)
      f.pipe(p.steel,[x*.79,.11,-r],[x*.79,.11,r],.34*g,12)
      f.pipe(p.dark,[x*.79,.11,-r*.6],[x*.79,.11,r*.6],.46*g,12)
      for(let j=-2;j<=2;j++)f.plate(p.ivory,x*.81,.17,j*.88,1.21,1.32,.82,.8,.04,side*.18)
      f.detail=1
      for(const z of [-r,r]){
        for(let i=0;i<5;i++)f.cylinder(p.rubber,'x',x*.54+i*.149*side,0,z,.74*g,.118,14)
        f.duct(p.rubber,[[x*.66,.49,z],[x*.83,.5,z*.85],[x*.91,.2,z*.66],[x*.81,-.47,z*.4]],.15)
      }
      vent(f,p,0,.16,(r+1.06)*side,1.75,.5,4,true,side)
      f.detail=0
    }
  }
  const jets = cfg.jets ? [-1,1].map(side=>liftJet(f,p,cfg,side)) : []
  // Size the physical links from the intended resting angle. Zero degrees
  // means fully straight. The ankle pivot sits .86 m above the sole.
  const flex = (cfg.flex ?? [22,15,24,21,16, 18,15,26,22,17, 24,16,17,16,28, 18,26,28,18,17][cfg.index]) * Math.PI/180
  const share = bend === 1 ? .486 : .45
  const length = Math.hypot(hip - .86,splay) / Math.sqrt(1-2*share*(1-share)*(1-Math.cos(flex)))
  const upper = length * share
  const lower = length - upper
  const legs = []
  let strideLimit = upper * 1.57
  for (const axle of tandem?[-1,1]:[0])for (const side of [-1,1]) {
    const leg=axle?{...cfg,bend:-axle,girth:cfg.girth*.82}:cfg
    const thigh = f.joint(pelvis,side*stance,0,axle*tandem,'femur')
    upperLeg(f,p,leg,side,upper)
    const shin = f.joint(thigh,0,-upper,0,'tibia')
    lowerLeg(f,p,leg,side,lower)
    const foot = f.joint(shin,0,-lower,0,'ankle')
    const first = f.positions.length
    shoe(f,p,leg,side)
    if (tandem) {
      // Allow the front and rear shoes to pass through opposite phases
      // without their treads meeting under the running gear.
      let inside = Infinity
      for(let j = first+2; j < f.positions.length; j += 3) inside = Math.min(inside, axle*f.positions[j])
      strideLimit = Math.min(strideLimit, 2*inside - .26)
    }
    const links = actuators(f,p,leg,side,thigh,shin,upper,lower)
    legs.push({ thigh, shin, foot, side, bend:leg.bend,...links })
  }
  return { pelvis, legs, upper, lower, jets, strideLimit }
}
