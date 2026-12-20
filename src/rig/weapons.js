import { paint } from './forge.js'
import { revolve } from './plating.js'
import { bolt, chevron, numberPlate, rail, stencil, stud, warning } from './parts.js'
import { cradle, receiver } from './arsenal.js'

const gunmetal = paint(0x484646, .307, .75)
const scorched = paint(0x282525, .467, .586)
const liner = paint(0x151416, .76, .074)
const ordnance = paint(0x87563c, .56, .39)
const satin = paint(0x605e5a, .416, .762)
const machined = paint(0x929390, .329, .831)
const axis = [0, 0, 1]

function rocketTube(f, p, x, y, z, r, tip, n) {
  revolve(f, [x,y,z], axis, [[r*.045,.067],[r*.127,.084,gunmetal],[r*.449,.225,tip],
    [r*.843,.229,liner],[r*.853,-.018,scorched],[r*.923,-.069,machined],
    [r,-.063,gunmetal],[r,.052,p.slate],[r*.942,.067,satin],[r*.955,.691,gunmetal]],n)
}

// The missile tips sit inside the flared lips. The outer tube mouths stay
// proud of the saddle; the center of the battery is protected by the hood.
function launcher(f, p, w, tubes, scale) {
  const count = w.count || 1
  const cols = ({ 15: 5, 40: 8 })[count] ?? Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)
  const gap = w.bankSize === 2 ? .241 : 0
  const stride = Math.min(1.32, (2.59 - gap) / cols, 2.03 / rows)
  const width = Math.max(1.67, cols * stride + gap + .06)
  const h = Math.max(1.33, rows * stride + .1)
  const r = stride * .481
  const z = w.id === 'art' ? -3.49 : w.kind === 'rocket' ? -2.39 : -2.94
  const tip = w.burn ? p.bronze : w.lock || w.guide > .8 ? gunmetal : ordnance
  f.loft(p.dark, 'z', 0, 0, 0, [[z + .61, width, h], [1.46, width, h], [1.71, width * .87, h * .89]], .111)
  f.loft(p.hole, 'z', 0, 0, 0, [[z + .566, width - .037, h - .038], [z + .79, width, h]], .09)
  const cap = h * .5
  if (gap) {
    // The two independently bolted cassettes share a central armored web.
    f.loft(p.camo, 'z', 0, 0, z, [[-.142,.119,h*.87],[.082,.211,h+.153],[.844,.216,h+.097]])
    f.detail = 1
    f.box(p.steel, 0, 0, z-.15, .063, h*.53, .023)
    for (const s of [-1, 1]) {
      stud(f,p,'z',-1,0,cap*.717*s,z-.146,.04)
      f.box(p.gray, s * width * .23, cap+.209, z+.856, width*.236,.108,.209)
    }
    f.detail = 0
  }
  f.loft(p.gray, 'z', 0, cap, 0, [
    [z + .094, width * .713, .151, 0, .057], [z + .829, width * .981, .282, 0, .106],
    [.274, width * .917, .384, 0, .09], [1.685, width * .658, .208, 0, -.066],
  ])
  for (const s of [-1, 1]) {
    const x = s * width * .5
    f.loft(p.ivory, 'z', x, 0, 0, [
      [z + .239, .076, h * .492, s * .014, .054], [z + 1.111, .315, h * .893, s * .021, .116],
      [.352, .329, h * .873, s * .028, .036], [1.814, .153, h * .432, -s * .026, -.139],
    ])
    f.detail = 1
    for (const t of [-1, 1]) {
      const y = t * h * .337
      f.pipe(gunmetal, [x+s*.061, y, z+.205], [x+s*.151, y, 1.484], .089)
      f.cylinder(p.slate, 'z', x+s*.061, y, z+.214, .122, .253, 12)
      f.cylinder(p.steel, 'z', x+s*.061, y, z+.082, .079, .073, 8)
      bolt(f,p.hole,'z',-1,x+s*.061,y,z+.043,.051)
      f.box(scorched,x+s*.156,y,.276,.212,.213,.313)
      f.box(p.gray,x+s*.171,y,.269,.19,.231,.159)
    }
    f.loft(p.camo, 'z', x+s*.153, .068, 0, [[-1.704,.082,.24,0,.109],[-1.08,.143,h*.428],
      [-.201,.227,h*.561],[.343,.219,h*.499]])
    f.box(p.slate, x+s*.237, .077, -.623, .079, h*.387, .737)
    // Side trunnion and the two tie bars terminating at the lower saddle.
    f.cylinder(p.dark,'x',x+s*.192,-.159,.858,.354,.22,16)
    f.cylinder(satin,'x',x+s*.308,-.159,.858,.253,.113,16)
    f.cylinder(p.camo,'x',x+s*.388,-.159,.858,.191,.072,12)
    for(const t of [-1,1]) {
      f.pipe(gunmetal,[x+s*.187,-cap*.821,.862+t*.622],[x+s*.258,-.169,.856],.091,8)
    }
    f.detail = 2
    stencil(f,p,'x',s,x+s*.282,.133,-.624,.492)
    for (const t of [-1, 1]) bolt(f,p.zinc,'x',s,x+s*.282,-.091,-.621+t*.291,.031)
    bolt(f,p.hole,'x',s,x+s*.428,-.159,.858,.126)
    bolt(f,machined,'x',s,x+s*.431,-.159,.858,.081)
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4
      bolt(f,p.steel,'x',s,x+s*.311,-.159+.295*Math.cos(a),.858+.295*Math.sin(a),.024)
    }
    f.pipe(p.steel,[x*.682,cap+.153,z+.331],[x*.682,cap+.294,.92],.043)
    f.loft(p.camo,'z',x*.661,cap+.181,0,[[z+.558,.173,.128],[-.728,.271,.312],[.491,.293,.314],[1.1,.201,.094]])
    f.box(p.dark,x*.651,cap+.215,.502,.215,.106,.072)
    for (const d of [-.486,.281]) {
      f.box(gunmetal,x*.671,cap+.327,d,.26,.069,.102)
      for (const t of [-1,1]) f.cylinder(p.steel,'y',x*.671+t*.083,cap+.369,d,.028,.029,6)
    }
    f.duct(p.rubber,[[x+s*.231,.161,.236],[x+s*.281,.412,.492],[x+s*.214,.423,1.262],
      [x+s*.081,.29,1.612]],.057,7)
    f.detail = 0
  }
  f.detail = 1
  const n = count > 20 ? 10 : count > 6 ? 14 : 20
  f.loft(p.slate,'z',0,-cap-.121,0,[[z+.032,width*.804,.188],[z+.256,width*1.024,.249],
    [.698,width*1.096,.307],[1.636,width*.882,.178]])
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols)
    const num = Math.min(cols, count - row * cols)
    const col = i % cols - (num - 1) * .5
    const x = col * stride + Math.sign(col) * gap * .5
    const y = (row-(rows - 1) * .5) * stride
    const end = z + .087 * row + Math.abs(x) * .054
    tubes.push([x * scale, y * scale, (end - .069) * scale])
    // One continuous bore and machined lip instead of a stack of closed
    // cylinders. The stepped breech cap uses the same winding in reverse.
    rocketTube(f, p, x, y, end, r, tip, n)
    f.detail = 2
    revolve(f,[x,y,1.62],axis,[[r*.931,-.04],[r*.912,.253,p.gray],[r*.841,.306,satin],
      [r*.697,.309,gunmetal],[r*.636,.197,liner],[r*.069,.209,p.dark]],count>10?10:16)
    f.cylinder(p.slate,'z',x,y,1.864,r*.298,.152,6)
    bolt(f,p.grease,'z',1,x,y,1.943,r*.129)
    f.detail = 1
  }
  rail(f, p, 0, -cap * .89, 1.716, width * .606, 0, .46, .055)
  f.detail = 2
  f.loft(p.camo, 'z', 0, -cap, 0, [
    [.671, width * .849, .234, 0, -.082], [1.768, width, .299, 0, -.132], [2.1, width * .837, .26, 0, -.136],
  ])
  warning(f, p.amber, 'z', 1, 0, -cap - .131, 2.107, .169, 5)
  for (const s of [-1, 1]) {
    stencil(f, p, 'z', 1, width * s * .283, -cap - .127, 2.109, .317)
    f.duct(p.dark, [[s * width * .412, cap * .446, 1.2], [s * width * .541, cap * .477, 1.731],
      [s * width * .556, 0, 1.928], [s * width * .53, -cap * .738, 1.85], [s * width * .342, -cap, 1.585]], .051, 7)
    f.cylinder(p.slate, 'z', s * width * .315, cap + .095, 1.151, .122, .853, 9)
    f.cylinder(p.steel, 'z', s * width * .315, cap + .095, 1.49, .129, .084, 9)
  }
  f.loft(p.dark,'z',0,cap+.253,0,[[-1.03,width*.309,.062],[-.831,width*.438,.162],[.248,width*.411,.184],[.496,width*.327,.059]])
  for (let j=0;j<9;j++) f.box(gunmetal,0,cap+.341,-.761+.117*j,width*.373,.061,.067)
  for(const s of [-1,1]) {
    const x=s*width*.231
    f.loft(gunmetal,'z',x,cap+.233,0,[[z+.799,.119,.04],[-1.329,.13,.132],[-.932,.122,.137]])
    for(const d of [-1.098,-1.308]) f.cylinder(satin,'y',x,cap+.311,d,.033,.031,6)
    f.pipe(p.slate,[s*width*.419,-cap-.166,z+.241],[s*width*.487,-cap-.242,1.32],.067)
    f.pipe(gunmetal,[s*width*.487,-cap-.242,1.32],[s*width*.483,-cap*.77,.872],.068)
  }
  f.detail = 0
  return -z + .069
}

// The focusing lens sits behind the retaining nut in the same recessed
// barrel mouth the ballistic guns use. Only a pinprick of light is exposed.
function bore(f, p, x, y, length, radius, n = 14, light = null) {
  const z = -length
  const depth = Math.min(.227, radius * .89)
  const throat = radius * (light ? .63 : .681)
  f.cylinder(liner, 'z', x, y, z + depth + .067, radius * .942, .134, Math.min(n, 12))
  f.detail = 1
  revolve(f, [x, y, z], axis, [[throat * .876, depth], [throat, .022, liner],
    [throat * 1.074, .009, machined], [radius * .932, 0, scorched],
    [radius, .024, machined], [radius, depth + .043, gunmetal]], n)
  f.detail = 2
  if (light) {
    revolve(f, [x, y, z], axis, [[throat * .143, depth * .376], [throat * .466, depth * .571, p.glass],
      [throat * .715, depth * .589, p.dark], [throat * .845, depth * .451, machined],
      [throat * .937, depth * .73, p.slate]], n)
    f.cylinder(light, 'z', x, y, z + depth * .468, throat * .227, depth * .291, 12)
    for (let j = 0; j < 8; j++) {
      const a = Math.PI * (j + .5) / 4
      bolt(f, p.hole, 'z', -1, x + radius * .807 * Math.cos(a), y + radius * .807 * Math.sin(a), z - .001, radius * .042)
    }
  } else {
    for (let j = 0; j < 4; j++) {
      const a = j * Math.PI * .5
      bolt(f, p.hole, 'z', -1, x + radius * .835 * Math.cos(a), y + radius * .835 * Math.sin(a), z - .001, radius * .056)
    }
  }
  f.detail = 0
}

// Each brake baffle is a web with a through-hole. Open gaps between
// successive webs reveal the cylindrical bore and the soot-dark back wall.
function brake(f, p, z, r, ports) {
  const d = ports * .562 + .39
  const ring = (t, scale, flat) => Array.from({length:40}, (_, i) => {
    const a = (i + .5) * Math.PI / 20, c = Math.cos(a), s = Math.sin(a)
    const k = flat ? scale * r / Math.pow(c ** 6 + s ** 6, 1 / 6) : scale * r
    return [c * k, s * k * (flat ? 1.044 : 1), t - z]
  })
  for (const s of [-1, 1]) {
    f.loft(gunmetal, 'z', 0, s * r * .926, -z, [
      [.081, r * 1.183, r * .172], [.154, r * 1.524, r * .342, 0, 0, true],
      [d - .132, r * 1.491, r * .351], [d, r * 1.266, r * .26],
    ])
  }
  // Keep the long-range outline inexpensive. The cut steel flanges and
  // the concentric tool marks are visible only in the closer two passes.
  for (let i = 0; i <= ports; i++) {
    const t = i ? .049 + i * .562 : 0
    const a = ring(t, i ? .952 : .907, true), b = ring(t + .058, 1.017, true)
    const c = ring(t + .184, 1.017, true), e = ring(t + .194, .573, false)
    const lip = ring(t, i ? .608 : .811, false)
    if (i) f.detail = 1
    f.connect(gunmetal, lip, a)
    f.connect(satin, a, b)
    f.detail = 0
    f.connect(gunmetal, b, c)
    f.detail = 1
    f.connect(scorched, c, e)
    if (i) f.connect(liner, e, lip)
    else {
      const step = ring(.037,.713,false), inner = ring(.047,.612,false)
      f.connect(machined, step, lip)
      f.connect(scorched, inner, step)
      f.connect(liner, e, inner)
    }
    f.detail = 0
  }
  f.detail = 1
  f.cylinder(p.hole,'z',0,0,-z + d - .131,r * .712,.069,20)
  for (const s of [-1, 1]) {
    f.box(satin, 0, s * r * 1.102, -z + d * .49, r * .574, .019, d * .816)
    for (let i=0;i<ports;i++) {
      const a = -z + .403 + i * .562
      f.box(liner, 0, s * r * 1.118, a, r * .339, .009, .224)
    }
  }
  f.detail = 2
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    bolt(f, p.hole, 'z', -1, s*r*.667, t*r*.682, -z-.002, r*.074)
    bolt(f, p.steel, 'z', -1, s*r*.667, t*r*.682, -z-.004, r*.049)
    for (let j = 0; j <= ports; j++) {
      const a = -z + .114 + j * .562
      bolt(f, p.hole, 'x', s, s * r * .964, t * r * .752, a, .039)
    }
  }
  f.detail = 0
}

// Two split covers wrap the barrel. The thin bridges leave actual openings
// onto the inner sleeve. Use open arcs rather than stacking capped tubes.
function jacket(f, p, back, front, r, count) {
  const point = (a, d, radius) => [Math.cos(a) * radius, Math.sin(a) * radius, -d]
  const arc = (m, a, b, z0, z1, radius, steps) => {
    steps = f.segments(steps, radius, b - a)
    if(z1<z0)[z0,z1]=[z1,z0]
    for (let j = 0; j < steps; j++) {
      const v = a + (b-a) * j / steps, w = a + (b-a) * (j+1) / steps
      const u0 = point(v, 0, 1), u1 = point(w, 0, 1)
      f.face(m, [point(v,z0,radius),point(v,z1,radius),point(w,z1,radius),point(w,z0,radius)],
        false, [u0,u0,u1,u1])
    }
  }
  const span = front - back
  f.detail = 1
  for (const a of [0, Math.PI]) {
    arc(a ? gunmetal : p.slate, a + .323, a + Math.PI - .323, back, front, r, 10)
    for (const z of [back,front]) {
      const sign = z === front ? -1 : 1
      arc(satin, a, a+Math.PI, z, z + .077 * sign, r * 1.038, 12)
      arc(scorched, a, a+Math.PI, z + .082 * sign, z + .127 * sign, r * 1.02, 12)
    }
    f.detail = 2
    arc(liner,a-.37,a+.37,back+.061,front-.061,r*.954,4)
    for (let i = 0; i <= count; i++) {
      const d = back + .116 + (span - .232) * i / count
      const half = Math.min(.059,span * .023)
      arc(p.slate, a-.324, a+.324, d-half, d+half, r, 4)
    }
    for (const t of [-1,1]) {
      const edge = a+t*.319
      f.pipe(gunmetal, point(edge, back, r),point(edge,front,r),.022,6)
    }
    f.detail = 1
  }
  f.detail = 2
  f.loft(gunmetal,'z',0,r,0,[[-front+.075,.103,.053],[-front+.239,.162,.125],[-back-.072,.20,.117]])
  f.pipe(machined, [0,r+.062,-front+.232], [0,r+.062,-back-.152], .024, 8)
  for (const d of [front-.241,back+.161]) f.box(p.dark,0,r+.04,-d,.235,.103,.114)
}

function cannon(f, p, w, top, cfg) {
  const rifle = ['lr', 'mr', 'hr'].includes(w.id)
  const breach = cfg.index === 22 && !top && w.id === 'ac20'
  const size = Math.min(1, w.damage / 58)
  const z = breach ? 8.63 : (rifle ? 9.62 : 8.21 + .937 * size) + .099 * (cfg.index % 3) + (top ? -.58 : .872)
  const r = breach ? .594 : .373 + .143 * size
  const ports = rifle ? 2 : 3
  const tip = z - ports * .562 - .32
  f.cylinder(gunmetal, 'z', 0, 0, -(tip + 2) * .5, r, tip - 1.91, 24, r * 1.25)
  f.cylinder(p.dark, 'z', 0, 0, -2.85, .673, 1.967, 18, .737)
  f.cylinder(p.slate, 'z', 0, 0, -4.264, .565, 1.114, 18, .661)
  brake(f, p, z, r, ports)
  if (breach) {
    f.loft(p.camo,'z',0,.042,0,[[-3.374,1.546,1.453],[-3.182,1.923,1.829],[-2.67,1.948,1.862],[-2.491,1.838,1.754]],.253)
    f.detail = 1
    f.cylinder(p.slate,'z',0,0,-3.39,.799,.137,18)
    f.cylinder(p.bronze,'z',0,0,-3.482,.73,.071,18)
    for (const s of [-1, 1]) {
      f.box(p.gray,s*.948,.04,-2.907,.117,.827,.417)
      for (const y of [-.239,.26]) stud(f,p,'x',s,s*1.015,y,-2.907,.053)
    }
  }
  f.detail = 1
  jacket(f,p,4.814,tip-.943,r*1.214,rifle?8:6)
  f.detail = 1
  f.cylinder(p.gray, 'z', 0, 0, -2.953, .714, .88, 16, .775)
  f.cylinder(p.steel, 'z', 0, 0, -3.679, .653, .582, 22)
  for (const [d, radius, len, mat] of [
    [2.418, .795, .222, p.dark], [2.51, .814, .053, p.steel], [3.288, .771, .143, p.slate],
    [3.404, .744, .074, p.steel], [3.937, .688, .176, scorched], [4.73, .601, .178, scorched],
    [tip - .93, r * 1.218, .151, p.slate], [tip - .195, r * 1.189, .186, p.dark],
  ]) f.cylinder(mat, 'z', 0, 0, -d, radius, len, 18)
  for (const s of [-1, 1]) {
    f.loft(p.camo, 'z', s * .659, .03, 0, [[-3.39, .087, .469], [-3.171, .203, .72], [-2.59, .253, .851]])
    const x = s * .627
    f.cylinder(p.silver, 'z', x, -.476, -3.584, .068, 2.067, 12)
    f.cylinder(p.dark, 'z', x, -.476, -4.519, .133, .257, 12)
    f.cylinder(p.slate, 'z', x, -.476, -3.076, .122, 1.216, 12)
    f.pipe(p.steel, [x,-.476,-4.521], [s*.346,-.366,-4.571], .118, 10)
    f.cylinder(p.steel, 'z', x, -.476, -3.689, .113, .063, 12)
    f.loft(s === 1 ? p.camo : p.gray, 'z', s * .522, 0, 0, [
      [-4.751, .094, .338, 0, -.112], [-4.511, .173, .54], [-3.946, .163, .614],
    ])
    f.box(p.dark, s * .615, 0, -4.288, .052, .31, .547)
    stencil(f, p, 'x', s, s * .646, 0, -4.288, .428)
    f.detail = 2
    f.duct(p.rubber, [[s*.314,.836,-1.957],[s*.382,.907,-2.686],[s*.459,.841,-3.183],
      [s*.486,.682,-3.446],[s*.429,.481,-3.596]], .046, 7)
    for (const d of [2.697,3.214]) {
      f.box(p.dark,s*.406,.682,-d,.194,.218,.103)
      bolt(f,p.zinc,'x',s,s*.504,.729,-d,.029)
    }
    f.detail = 1
  }
  f.detail = 2
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * .2
    bolt(f, p.zinc, 'z', -1, .763 * Math.cos(a), .763 * Math.sin(a), -2.541, .032)
  }
  for (const [d, radius] of [[4.86, .571], [3.19, .752], [3.759, .657], [tip - .832, r * 1.153]])
    f.cylinder(p.grease, 'z', 0, 0, -d, radius, .044, 24)
  for (const i of [0, 1]) f.cylinder(p.slate, 'z', 0, 0, -tip + .065 + i * .384, r * 1.086, .049, 20)
  f.cylinder(scorched, 'z', 0, 0, -tip + 1.037, r * 1.161, .051, 20)
  f.cylinder(p.steel, 'z', 0, 0, -tip + .958, r * 1.227, .023, 20)
  f.detail = 0
  return z
}

function rotary(f, p, w) {
  const rapid = w.kind === 'rapid'
  const n = rapid ? (w.id === 'mg' ? 5 : w.id === 'ams' ? 4 : 6) : w.kind === 'mortar' ? 2 : w.count >= 12 ? 4 : 3
  const r = n === 6 ? .163 : n === 5 ? .186 : n === 4 ? .223 : n === 3 ? .281 : .399
  const z = rapid ? (w.id === 'mg' ? 5.3 : w.id === 'ams' ? 4.8 : 6.09) : n === 2 ? 5.41 : 5.77
  const offset = n === 2 ? .434 : .477
  f.cylinder(gunmetal, 'z', 0, 0, -2.735, .694, 1.43, 16, .812)
  f.cylinder(p.slate, 'z', 0, 0, -3.094, .781, .81, 16)
  f.cylinder(p.dark, 'z', 0, 0, -3.608, .741, .349, 16)
  f.detail = 1
  f.cylinder(p.steel, 'z', 0, 0, -3.695, .79, .14, 20)
  f.cylinder(p.dark, 'z', 0, 0, -2.675, .847, .13, 16)
  f.cylinder(p.camo, 'z', 0, 0, -3.14, .814, .356, 16)
  f.detail = 2
  for(let j=0;j<12;j++) {
    const a = Math.PI*j/6
    const x = Math.cos(a)*.81, y = Math.sin(a)*.81
    f.cylinder(scorched,'z',x,y,-3.084,.052,.739,8)
    bolt(f,machined,'z',-1,x,y,-3.457,.036)
  }
  f.detail = 0
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + (n === 4 ? Math.PI * .25 : 0)
    const x = Math.cos(a) * offset, y = Math.sin(a) * offset
    f.cylinder(gunmetal, 'z', x, y, -(z + 3.634) * .5, r, z - 4.106, 12)
    bore(f, p, x, y, z, r * 1.102, 16)
    f.detail = 2
    revolve(f, [x,y,-z], axis, [[r*.987,.271],[r*1.091,.279,satin],
      [r*1.091,.327,p.slate],[r*.998,.331,scorched]], 12)
    f.cylinder(p.dark, 'z', x, y, -3.879, r * 1.102, .39, 12)
    if (n > 2) {
      const b = a + Math.PI / n
      const cx = Math.cos(b) * offset * .744, cy = Math.sin(b) * offset * .744
      f.cylinder(satin,'z',cx,cy,-z+.524,.061,.111,6)
      bolt(f,p.hole,'z',-1,cx,cy,-z+.466,.032)
      f.cylinder(p.steel,'z',x,y,-z+.566,r*1.088,.059,12)
    }
    f.detail = 0
  }
  if (n > 2) {
    f.cylinder(p.dark, 'z', 0, 0, -z + .661, offset + r * 1.11, .186, 16)
    f.detail = 1
    f.cylinder(satin, 'z', 0, 0, -z + .706, offset + r * 1.18, .056, 24)
    f.cylinder(p.slate, 'z', 0, 0, -(z + 3.41) * .5, .14, z - 3.71, 10)
    f.detail = 2
    f.cylinder(p.steel,'z',0,0,-z+.367,.162,.229,12)
    f.cylinder(p.dark,'z',0,0,-z+.236,.116,.093,8)
    f.cylinder(p.hole,'z',0,0,-z+.188,.067,.033,8)
    const ring = offset + r * 1.068
    const d = -z + (z-3.676)*.724
    if (z > 5.2) {
      f.cylinder(scorched,'z',0,0,d,ring,.096,24)
      f.cylinder(satin,'z',0,0,d+.061,ring*1.013,.031,24)
      for(let j=0;j<n;j++) {
        const a=(j+.5)*2*Math.PI/n + (n===4?Math.PI*.25:0)
        f.cylinder(p.slate,'z',Math.cos(a)*(ring-.086),Math.sin(a)*(ring-.086),
          (d-z+.693)*.5,.037,d+z-.682,6)
      }
    }
    f.detail = 0
  }
  return z
}

// The left arm's double yoke supports a full-height mantlet. Keep the
// inboard top corner low enough for the missile rack to depress over it.
function mantlet(f,p,number) {
  const x = -.34
  f.cylinder(p.steel,'z',0,0,-2.363,.662,1.93,20)
  f.cylinder(p.dark,'z',0,0,-3.097,.953,.715,20)
  for(const s of [-1,1]) {
    f.loft(p.slate,'y',x+s*1.46,0,-3.294,[
      [-5.31,.283,.308,-s*.43,.198],[-3.45,.46,.497],[-.516,.48,.682],[2.429,.37,.438,-s*.418,.108]
    ])
    for(const t of [-1,1]) {
      const pin=[x+s*1.442,t*1.697-.496,-3.089]
      f.pipe(p.slate,[s*.446,t*.259,-2.338],pin,.182,12)
      f.cylinder(p.grease,'x',...pin,.242,.665,12)
      f.detail=1
      f.cylinder(p.bronze,'x',...pin,.156,.724,12)
      f.duct(p.rubber,[[s*.39,t*.539,-2.485],[s*.763,t*.879,-2.53],
        [x+s*1.142,t*1.559-.231,-2.733],pin],.063)
      f.detail=0
    }
  }
  // Layered sprung core, replaceable edge rails and three curved strike courses.
  f.loft(p.dark,'z',x,-1.432,0,[
    [-3.987,4.916,9.263],[-3.807,5.454,9.76,0,0,true],[-3.586,5.454,9.76],
    [-3.257,4.894,9.298,0,0,true]
  ],.214)
  const rows = [[-4.513,2.576,3.989],[-1.517,3.317,4.874],[1.507,2.614,4.307]]
  for(const [i,[y,h,w]] of rows.entries()) {
    const coat = i===1 ? p.ivory : p.gray
    const z = i===1 ? -4.408 : -4.289
    f.loft(coat,'z',x,y,0,[
      [z,w*.728,h-.291],[z+.064,w*.764,h-.122,0,0,true],
      [-4.027,w*.99,h],[-3.847,w,h-.058]
    ],i===1?.086:.167)
    for(const s of [-1,1]) {
      const a=x+s*(w*.338-.176)
      f.detail=1
      f.box(p.slate,a,y,z-.019,.18,h*.552,.065)
      f.detail=2
      for(const t of [-1,1])stud(f,p,'z',-1,a,y+t*h*.207,z-.069,.058)
      f.detail=0
    }
  }
  f.loft(p.camo,'z',x,1.628,0,[[-4.48,2.44,.646],[-4.288,2.712,.87]],.225)
  f.box(p.hole,x,1.612,-4.482,2.093,.283,.047)
  for(const s of [-1,1]) {
    f.box(p.glass,x+s*.46,1.612,-4.521,.794,.19,.057)
    f.box(p.optic,x+s*.538,1.653,-4.553,.353,.037,.026)
    f.loft(p.edge,'y',x+s*2.505,0,-3.768,[
      [-6.084,.317,.324,-s*.96,.071],[-4.972,.376,.665,-s*.033,0,true],
      [.623,.427,.68],[2.13,.431,.56,-s*.078,.036],[3.178,.307,.365,-s*.948,.071,true]
    ],.139)
    f.plate(p.amber,x+s*2.497,-.197,-3.812,.47,.551,.691)
    f.detail=1
    for(let i=0;i<5;i++) {
      const y=-4.214+i*1.382
      f.plate(p.grease,x+s*2.491,y,-3.38,.46,.51,.192)
      stud(f,p,'z',1,x+s*2.49,y,-3.278,.091)
    }
    rail(f,p,x+s*1.697,-.642,-3.309,0,1.89,.53,.061)
    f.detail=0
  }
  chevron(f,p.camo,'z',-1,x,-1.561,-4.417,1.538)
  f.plate(p.camo,x,-5.492,-4.269,2.254,.438,.154)
  warning(f,p.label,'z',-1,x,-5.482,-4.352,.252,8)
  f.detail=1
  numberPlate(f,p.label,'z',-1,x,-4.38,-4.298,.766,number)
  for(const s of [-1,1]) {
    f.plate(p.steel,x+s*.823,-5.917,-3.824,.76,.696,.652,.871,.114)
    stud(f,p,'z',-1,x+s*.823,-5.911,-4.246,.099)
    f.plate(p.slate,x+s*.841,2.918,-3.896,.637,.47,.514)
    stud(f,p,'z',-1,x+s*.841,2.914,-4.168,.071)
  }
  f.detail=2
  stencil(f,p,'z',-1,x-.6,-.621,-4.418,.549)
  f.detail=0
  return 4.57
}

function closeCombat(f, p, weapon, g, side, w, emit) {
  const { id } = weapon
  f.plate(p.slate, 0, 0, -1.95, w * 1.13, 1.6 * g, 1.19)
  if (id === 'shield' || id === 'tower') {
    const h = (id === 'tower' ? 4.88 : 3.97) * g
    f.loft(p.slate, 'z', 0, 0, 0, [
      [-3.162, w * 1.36, h * 0.942], [-3.037, w * 1.51, h, 0, 0, true], [-2.458, w * 1.31, h * 0.853],
    ])
    f.loft(p.ivory, 'z', 0, 0, 0, [[-3.306, w * 0.813, h * 0.61], [-3.143, w, h * 0.72]])
    chevron(f, p.slate, 'z', -1, 0, 0.22, -3.315, w * 0.586)
    warning(f, p.dark, 'z', -1, 0, -h * 0.197, -3.315, 0.244, 4)
    for (const s of [-1, 1]) {
      f.plate(p.amber, s * w * 0.604, 0, -3.116, w * 0.124, h * 0.742, 0.302)
      f.box(p.optic, 0, s * h * 0.406, -3.174, w * 0.538, 0.074, 0.052)
      f.detail = 2
      for (let i = -3; i <= 3; i++) stud(f, p, 'z', -1, s * w * 0.607, i * h * 0.099, -3.27, 0.05)
      f.detail = 0
    }
    return 3.31
  }
  if (id === 'fist' || id === 'pit' || id === 'ram' || id === 'hammer' || id === 'mace') {
    f.cylinder(p.silver, 'z', 0, 0, -2.895, g * 0.438, 1.14, 22)
    const d = id === 'hammer' ? 1.748 : 1.196
    f.plate(p.dark, 0, 0, -3.589, w * 1.328, w * d, 1.227, 1.056)
    for (let i = 0; i < 4; i++) {
      const y = (i - 1.5) * w * d * 0.23
      f.plate(i === 0 ? p.amber : p.gray, 0, y, -3.973, w * 1.243, w * d * 0.21, 0.978)
      f.detail = 2
      for (const s of [-1, 1]) stud(f, p, 'z', -1, s * w * 0.439, y, -4.467, 0.069)
      f.detail = 0
    }
    return 4.48
  }
  const cleaver = id === 'axe' || id === 'baxe' || id === 'hatchet'
  const reach = id === 'spear' ? 6.539 : id === 'claw' ? 4.21 : 5.437
  const h = cleaver ? 2.988 : id === 'spear' ? 0.853 : 1.39
  f.cylinder(p.dark, 'z', 0, 0, -2.682, w * 0.42, 0.407)
  f.cylinder(p.amber, 'z', 0, 0, -2.717, w * 0.432, 0.133)
  for (const s of [-1, 1]) {
    const x = s * (id === 'claw' ? 0.439 : 0.146) * g
    f.loft(p.steel, 'z', x, 0, 0, [
      [-reach, 0.095, cleaver ? 1.799 : 0.131, -x * 0.648, 0.02],
      [-reach + 0.941, 0.27, h], [-2.655, 0.31, cleaver ? 1.681 : h * 0.843],
    ])
    f.pipe(id === 'pg' ? emit : p.zinc, [x, 0.421 * h, -2.711], [x, h * 0.5, -reach + 0.941], 0.06)
    f.pipe(id === 'pg' ? emit : p.zinc, [x, h * 0.5, -reach + 0.941], [x * 0.354, cleaver ? 0.926 : 0.068, -reach], 0.061)
    f.pipe(p.slate, [x + s * 0.15, 0, -2.801], [x + s * 0.15, 0, -reach + 1.059], 0.083)
  }
  return reach
}

function howitzer(f, p, w) {
  const flame = w.kind === 'flame'
  const z = flame ? 4.839 : w.id === 'mc' ? 4.752 : w.id === 'm8' ? 6.633 : 5.589
  const r = flame ? .514 : w.id === 'mc' ? .65 : .852
  f.cylinder(p.slate, 'z', 0, 0, -(z + 1.929) * .5, r * .841, z - 2.472, 18, .76)
  f.cylinder(p.dark, 'z', 0, 0, -z + .638, r, .731, 16, r * .834)
  bore(f, p, 0, 0, z, r, 18, flame ? p.heat : null)
  if(z>5.4) jacket(f,p,3.569,z-.782,r*.976,5)
  f.detail = 1
  for (let i = 0; i < 5; i++) f.cylinder(i % 2 ? p.steel : p.dark, 'z', 0, 0, -2.577 - i * .226, .82 - i * .024, .089, 16)
  f.cylinder(p.steel, 'z', 0, 0, -z + .39, r * 1.03, .221, 16)
  for (const s of [-1, 1]) {
    f.pipe(p.silver, [s * .742, -.31, -1.87], [s * r * .76, -.31, -z + .428], .116)
    f.pipe(flame ? p.brass : p.dark, [s * .742, -.31, -1.87], [s * r * .99, -.31, -3.604], .17)
    f.detail = 2
    for (let j = 0; j < 4; j++) f.box(p.hole, s * r * .935, 0, -z + .489 + .101 * j, .081, r * .687, .059)
    f.detail = 1
  }
  f.detail = 0
  return z
}

const doubleLens = [[-.35, 0], [.35, 0]]
const quadLens = [[-.297, -.297], [.297, -.297], [-.297, .297], [.297, .297]]
const particlePair = [[-.469, 0], [.469, 0]]

function blank(f, p, top) {
  // Bolt the sealed port to the existing axle. Keep the load-bearing fork
  // visible when the close-range gun has been traded for cooling capacity.
  const z = top ? -1.229 : -1.678
  f.cylinder(p.slate, 'x', 0, 0, 0, .539, 2.148, 16)
  f.loft(p.camo, 'z', 0, 0, 0, [[z+.092,1.484,1.241],[z+.394,1.892,1.584],
    [.182,1.972,1.616],[.746,1.563,1.181,0,.078]],.252)
  f.loft(p.dark,'z',0,0,z,[[.014,1.535,1.296],[.182,1.673,1.427]],.203)
  f.loft(p.ivory,'z',0,0,z,[[-.134,1.283,1.042],[-.059,1.433,1.189,0,0,true],[.032,1.441,1.202]],.204)
  f.detail = 1
  f.box(p.slate,0,0,z-.149,.719,.216,.042)
  warning(f, p.label, 'z', -1, 0, 0, z-.171, .138, 5)
  rail(f,p,0,.739,z+.59,.662,0,.365)
  for (const s of [-1,1]) {
    for (const y of [-.279,.279]) stud(f,p,'z',-1,s*.481,y,z-.138,.055)
    f.loft(p.gray,'z',s*.871,.012,z,[[.193,.155,.752],[.508,.276,1.001],[.947,.261,.799]])
    f.cylinder(p.steel,'x',s*1.062,0,0,.448,.119,16)
    f.cylinder(p.dark,'x',s*1.123,0,0,.373,.063,16)
    bolt(f,machined,'x',s,s*1.158,0,0,.19)
  }
  f.detail = 2
  stencil(f,p,'z',-1,0,-.381,z-.136,.41,true)
  f.detail = 0
  return -z + .17
}

function linkedOutlets(f, p, w, length, scale) {
  // Keep outlet zero on the main optic. The auxiliary hardware is set
  // farther back, so each mouth needs all three slide-local coordinates.
  const tubes = [[0, 0, -length * scale]]
  if (w.linked.kind === 'laser') {
    const z = -length + .694, y = -.872
    const light = paint(w.linked.color, .324, .297, 1.26)
    f.loft(p.camo,'z',0,-.675,0,[[z+.352,.511,.493],[z+.616,.794,.742],[-2.506,.829,.734],[-2.088,.718,.592]])
    f.cylinder(gunmetal,'z',0,y,(z-2.319)*.5,.232,-z-2.817,14)
    bore(f,p,0,y,-z,.259,20,light)
    tubes.push([0, y * scale, z * scale])
    f.detail = 1
    for (let j=0;j<6;j++) f.cylinder(j%2 ? p.steel : satin,'z',0,y,z+.319+j*.206,.292,.089,14)
    for (const s of [-1,1]) {
      f.pipe(p.bronze,[s*.34,-.874,z+.615],[s*.34,-.874,-2.664],.061,8)
      f.box(p.gray,s*.363,-.793,-2.741,.143,.373,.557)
      stud(f,p,'z',-1,s*.363,-.79,-3.023,.044)
    }
  } else {
    const z = -3.981
    for (const s of [-1,1]) {
      const x = s*1.346
      f.loft(p.gray,'z',x,0,0,[[z+.289,.708,1.295],[z+.526,.871,1.573],[-2.006,.867,1.58],
        [-1.425,.699,1.268,-s*.162,.113]],.139)
      f.loft(p.hole,'z',x,0,z,[[.219,.671,1.287],[.361,.707,1.308]],.142)
      f.box(p.slate,s*.901,.011,-3.156,.438,1.025,.696)
      f.detail = 1
      for (const y of [-.321,.321]) {
        rocketTube(f,p,x,y,z,.298,ordnance,16)
        tubes.push([x * scale, y * scale, (z-.069) * scale])
        f.cylinder(satin,'z',x-s*.139,y+.067,-1.513,.227,.302,10)
      }
      f.loft(p.ivory,'z',x,.726,0,[[z+.143,.503,.118],[z+.533,.764,.226],[-2.287,.729,.208],[-1.687,.504,.095,-s*.078]])
      f.box(p.camo,x+s*.448,.026,-2.712,.107,1.033,1.174)
      f.detail = 2
      stencil(f,p,'x',s,x+s*.505,.097,-2.712,.692)
      for (const d of [-3.149,-2.275]) stud(f,p,'x',s,x+s*.506,-.343,d,.053)
      f.detail = 0
    }
  }
  f.detail = 0
  return tubes
}

function emitter(f, p, w, lit, lenses) {
  const railgun = w.kind === 'rail'
  const hot = w.kind === 'ion' || w.kind === 'plasma'
  const twin = w.id === 'binary' || lenses
  const z = railgun ? 7.581 + w.damage * .018 : hot ? 6.029 + w.damage * .013 : twin ? 6.27 : 4.983 + w.damage * .033
  const paired = lenses === particlePair
  const r = paired ? .346 : railgun ? .388 : hot ? .55 : w.emitters === 4 ? .233 : twin ? .294 : .405
  const depth = z - 2.274
  const n = railgun ? 9 : hot ? 6 : w.kind === 'pulse' ? 4 : 3
  f.cylinder(p.dark, 'z', 0, 0, -2.544, .774, .825, 14)
  for (const [x, y] of lenses || (twin ? doubleLens : [[0, 0]])) {
    f.cylinder(gunmetal, 'z', x, y, -z + depth * .5 + .244, r, depth, 16)
    f.cylinder(p.slate, 'z', x, y, -z + .579, r * 1.18, .67, 14)
    bore(f, p, x, y, z, r * 1.14, 24, lit)
  }
  f.detail = 1
  for (let i = 0; i < n; i++) {
    const t = -z + .79 + i * (depth - 1.066) / n
    for (const [x] of paired ? particlePair : [[0]]) {
      f.cylinder(i % 2 ? satin : p.dark, 'z', x, 0, t, paired ? .443 : twin ? .714 : r * 1.29, .161, 16)
      f.cylinder(hot ? p.bronze : p.grease, 'z', x, 0, t - .098, paired ? .433 : twin ? .691 : r * 1.257, .052, 16)
    }
  }
  f.detail = 0
  for (const s of [-1, 1]) {
    const x = s * (paired ? .973 : twin ? .738 : r * 1.276)
    f.loft(p.camo, 'z', x, 0, 0, [[-z + .124, .094, .371], [-z + .52, .321, .868], [-z + depth * .627, .353, 1.16], [-2.321, .473, 1.28]])
    f.detail = 1
    f.loft(p.ivory, 'z', x + s * .189, .138, 0, [[-z + .787, .064, .181], [-z + 1.162, .216, .51], [-2.494, .195, .87]])
    f.box(p.dark, x + s * .294, .063, -z + depth * .529, .093, .193, depth * .66)
    f.cylinder(p.steel,'z',x+s*.343,.072,-z+depth*.529,.036,depth*.591,8)
    const seal = -z + depth*.478
    f.loft(satin,'z',x+s*.089,.382,0,[[-z+.793,.139,.086],[seal,.237,.171],[-2.518,.261,.241]])
    f.box(p.dark,x+s*.171,.417,seal,.162,.169,.478)
    f.box(lit,x+s*.255,.414,seal,.014,.029,.094)
    f.detail = 2
    for (let j = 0; j < n; j++) {
      const t = -z + .833 + (depth - 1.041) * j / n
      f.box(gunmetal, x + s * .325, .082, t, .133, .279, .102)
      bolt(f,satin,'x',s,x+s*.397,.157,t,.029)
    }
    f.duct(p.rubber, [[x, -.22, -2.309], [x, -.726, -2.612], [x, -.747, -z + 1.23], [x, -.39, -z + .791]], .077)
    f.duct(p.steel,[[x,.363,-2.513],[x,.649,-2.848],[x,.673,seal],[x,.457,-z+.619]],.051,8)
    for (const d of [-2.759,seal]) f.box(p.slate,x,.607,d,.149,.211,.114)
    f.detail = 0
  }
  return z
}

// Keep the vertex pass independent of the trunnion and barrel selection.
function resizeWeapon(vertices,start,origin,scale){
  const [x,y,z]=origin
  for(let i=start;i<vertices.length;i+=3){
    vertices[i]=x+(vertices[i]-x)*scale
    vertices[i+1]=y+(vertices[i+1]-y)*scale
    vertices[i+2]=z+(vertices[i+2]-z)*scale
  }
}

export function mount(f, p, cfg, torso, slot, w, size) {
  const side = slot % 2 ? 1 : -1
  const top = slot >= 2, rack = w.kind === 'missile' || w.kind === 'rocket'
  const g = cfg.girth
  const compact = top && (w.closed || w.kind === 'laser' || w.kind === 'pulse' || w.defense)
  const [x,y,z,baseScale] = cfg.refitMounts?.[slot] ?? cfg.mounts?.[slot] ?? [
    side * (top ? cfg.span * (rack ? .966 : .898) : cfg.span + .64 * g),
    top ? cfg.deck + (rack ? .44 : compact ? -.17 : .62) * g + cfg.lift * side * .32 : cfg.deck - 3.74,
    top ? (rack ? .14 : compact ? .699 : .297) : -.8,
    (.31 + .69 * g) * (top ? (rack ? .944 : compact ? .637 : .861) : 1),
  ]
  const scale = size ?? baseScale
  f.bind(torso)
  if(!cfg.mounts)cradle(f, p, cfg, x, y, z, side, top)
  const pivot = f.joint(torso, x, y, z, 'trunnion-' + slot)
  const start = f.positions.length
  const worldScale = f.scale
  f.scale = worldScale * scale
  if (!rack && !w.closed) receiver(f, p, cfg, side, w, top)
  const slide = f.joint(pivot, 0, 0, 0, 'slide-' + slot)
  const light = paint(w.color ?? 0x88ecff, .324, .297, 1.26)
  const lenses = w.emitters === 4 ? quadLens : w.emitters === 2 ? (w.kind === 'ion' ? particlePair : doubleLens) : null
  let tubes = rack ? [] : null
  let length
  if (w.closed) length = blank(f, p, top)
  else if (rack) length = launcher(f, p, w, tubes, scale)
  else if (w.kind === 'melee') {
    f.cylinder(p.steel, 'z', 0, 0, -1.322, .53, 1.957, 14)
    length = cfg.index === 22 && slot === 0 && w.id === 'tower'
      ? mantlet(f, p, cfg.number)
      : closeCombat(f, p, w, 1, side, 1.69, light)
  } else if (w.kind === 'cannon') length = cannon(f, p, w, top, cfg)
  else if (w.kind === 'rapid' || w.kind === 'scatter' || w.id === 'm2') length = rotary(f, p, w)
  else if (w.kind === 'mortar' || w.kind === 'flame') length = howitzer(f, p, w)
  else length = emitter(f, p, w, light, lenses)
  if (w.linked) tubes = linkedOutlets(f, p, w, length, scale)
  resizeWeapon(f.positions,start,pivot.origin,scale)
  f.scale = worldScale
  const optics = lenses?.map(([x, y]) => [x * scale, y * scale])
  return { pivot, slide, link:cfg.links[slot], length: length * scale, optics, tubes }
}
