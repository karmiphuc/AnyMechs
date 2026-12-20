import { bearing, bolt, rail, stencil, vent, warning } from './parts.js'
import { revolve } from './plating.js'

function ram(f, p, a, b, radius) {
  const at = t => a.map((v, i) => v + (b[i] - v) * t)
  f.pipe(p.silver, a, b, radius * .63, 12)
  f.pipe(p.slate, a, at(.52), radius, 12)
  f.detail = 2
  for (const t of [.05, .39, .51, .89])
    f.pipe(t === .51 ? p.bronze : p.dark, at(t), at(t + .055), radius * 1.08, 10)
  f.detail = 1
}

function shoulderScales(f, p, cfg, x, y, side) {
  const g = cfg.girth, out = side * g
  const ax = t => x + out * t
  const accent = cfg.index % 3 === 0
  // Angled mantle over the fixed axle. The rear lip overlaps the hose sockets.
  f.loft(p.slate, 'y', ax(.69), y, .18, [
    [1.68, .619 * g, 1.487, .421 * out, -.23],
    [2.57, .977 * g, 2.163, .159 * out, -.067],
    [3.184, .758 * g, 1.642, -.231 * out, .133],
  ])
  f.loft(p.gray, 'y', ax(.67), y, .13, [
    [1.823, .659 * g, 1.914, .49 * out, -.538],
    [2.122, .914 * g, 2.437, .389 * out, -.378],
    [2.813, 1.201 * g, 2.538, .081 * out, -.098],
    [3.358, .928 * g, 1.815, -.316 * out, .113],
  ], .183)
  f.loft(p.camo, 'y', ax(.899), y, .448, [
    [1.122, .271 * g, .967, .424 * out, -.516],
    [1.241, .419 * g, 1.416, .39 * out, -.386, true],
    [2.372, .761 * g, 1.741, 0, -.178],
  ])
  f.detail = 1
  for (let i = 0; i < 3; i++) {
    const a = -.532 + .723 * i
    f.loft(i === 1 && accent ? p.gray : p.ivory, 'y', ax(1.285), y, a, [
      [2.018, .199 * g, .592, .239 * out, -.603],
      [2.094, .286 * g, .695, .227 * out, -.563, true],
      [2.894, .398 * g, .696, -.016 * out, -.168],
      [2.977, .315 * g, .609, -.048 * out, -.14, true],
    ], .14)
    f.detail = 2
    for (const t of [-1, 1]) {
      const a1 = [ax(1.647), y + 2.211, a + .504 + t * .201]
      f.pipe(p.dark, a1, [ax(1.684), y + 2.22, a + .505 + t * .201], .044, 6)
      f.pipe(p.steel, [ax(1.447), y + 2.887, a + .181 + t * .198],
        [ax(1.492), y + 2.899, a + .181 + t * .198], .049, 6)
    }
    f.detail = 1
  }
  f.loft(p.ivory, 'y', ax(.452), y, 1.46, [
    [1.448, 1.043 * g, .219, .41 * out, -.381],
    [1.563, 1.348 * g, .337, .402 * out, -.332, true],
    [2.447, 1.618 * g, .433, .211 * out, -.057],
    [2.754, 1.45 * g, .373, .066 * out, .13],
  ])
  f.loft(p.slate, 'y', ax(.922), y, 1.811, [
    [1.659, .883 * g, .059, 0, -.089], [2.191, .994 * g, .12, -.073 * out, .091],
  ])
  f.detail = 2
  f.loft(p.camo, 'y', ax(.67), y, -.81, [
    [2.037, .872 * g, .284, .287 * out, -.227],
    [2.683, 1.163 * g, .289, .114 * out, .119],
    [3.077, .853 * g, .241, -.102 * out, .172],
  ])
  f.pipe(p.dark, [ax(.546), y + 2.169, -.771], [ax(1.341), y + 2.169, -.771], .085, 8)
  f.cylinder(p.steel, 'x', ax(.948), y + 2.169, -.771, .097, .326 * g, 10)
  for (const t of [-1, 1]) {
    const u = ax(.745 + t * .537)
    f.pipe(p.dark, [u, y + 2.174, 1.746], [u, y + 2.368, 1.774], .058, 6)
    f.pipe(p.steel, [u, y + 2.359, 1.774], [u, y + 2.392, 1.781], .065, 6)
  }
  f.loft(p.camo, 'y', ax(.753), y, 1.581, [
    [2.167, .837 * g, .168, .076 * out, -.169], [2.529, .931 * g, .17, -.031 * out, .007],
  ])
  for (let i = 0; i < 4; i++) f.box(p.dark, ax(.828), y + 2.204 + .073 * i, 1.831 - .035 * i, .701 * g, .038, .048)
  f.box(p.camo, ax(.898), y + 1.823, 1.927, .889 * g, .344, .099)
  stencil(f, p, 'z', 1, ax(.898), y + 1.823, 1.98, .599 * g)
  for (const s of [-1, 1]) bolt(f, p.dark, 'z', 1, ax(.898 + s * .37), y + 1.823, 1.981, .038)
  f.duct(p.steel, [[ax(.231), y + 1.755, 1.736], [ax(.198), y + 1.671, 1.971],
    [ax(.036), y + 2.429, 1.817], [ax(.056), y + 2.413, 1.526]], .043, 7)
  f.detail = 0
}

// Stationary clevis. The weapon itself pitches inside the two cheeks.
export function cradle(f, p, cfg, x, y, z, side, top) {
  const g = cfg.girth
  const ax = t => x + side * g * t
  if (top) {
    f.loft(p.dark, 'y', x, y, z, [[-1.41 * g, 2.07 * g, 2.48], [-.61 * g, 1.31 * g, 1.79], [0, 1.22 * g, 1.62]])
    f.cylinder(p.steel, 'x', x, y, z, .44 * g, 1.63 * g, 12)
    f.loft(p.camo, 'y', x, y, z, [
      [-1.779 * g, 2.603 * g, 3.124, .302 * g * side, -.066],
      [-1.277 * g, 2.408 * g, 3.743, .163 * g * side, .215],
      [-.934 * g, 2.067 * g, 3.198, 0, .209],
      [-.572 * g, 1.521 * g, 2.598, 0, .161],
    ])
    f.detail = 1
    f.loft(p.gray, 'z', ax(1.133), y, z, [
      [-2.168, .149, .236, -side * .14, -1.183 * g], [-1.586, .463, .673, 0, -.992 * g],
      [.806, .516, .884, 0, -.965 * g], [1.607, .291, .492, -side * .076, -1.218 * g],
    ])
    f.cylinder(p.slate, 'x', ax(1.371), y - .954 * g, z - .306, .341 * g, .211, 12)
    f.cylinder(p.steel, 'x', ax(1.371) + side * .121, y - .954 * g, z - .306, .231 * g, .081, 8)
    f.cylinder(p.dark, 'x', ax(1.371) + side * .177, y - .954 * g, z - .306, .109 * g, .058, 6)
    f.detail = 0
    return
  }
  const high = cfg.deck - 1.13
  const elbow = z + .43
  f.cylinder(p.dark, 'x', ax(-.25), high, .21, .66 * g, 2.21 * g, 14)
  shoulderScales(f, p, cfg, x, y, side)
  f.bind(cfg.links[side<0?0:1])
  f.loft(p.dark, 'y', x, y, elbow, [
    [-.16, 1.54 * g, 1.04], [.79, 1.12 * g, .91, -side * .15, -.12],
    [high - y, 1.31 * g, 1.32, -side * .5, -.55],
  ], .32)
  f.loft(p.gray, 'y', ax(.25), y, elbow, [
    [.69, .47 * g, .52, side * .34, .15], [1.59, .69 * g, 1.41, side * .17, -.24],
    [high - y + .12, .84 * g, 1.5, -side * .14, -.49],
  ])
  bearing(f, p, ax(.79), y, z, side, .59 * g)
  f.loft(p.camo, 'y', ax(1.239), y, z, [
    [-.36, .283 * g, .994, -.022 * side, .079], [.492, .575 * g, 1.593, .052 * side, .051],
    [1.087, .471 * g, 1.266, -.128 * side, -.442],
  ])
  f.detail = 1
  f.loft(p.gray, 'y', ax(1.473), y, z, [
    [.082, .19 * g, 1.291, 0, .084], [.486, .346 * g, 1.46, 0, .037],
    [.908, .293 * g, 1.218, -.089 * side, -.297],
  ])
  f.cylinder(p.dark, 'x', ax(1.607), y + .243, z - .177, .283, .117, 12)
  f.cylinder(p.steel, 'x', ax(1.607) + side * .085, y + .243, z - .177, .17, .068, 8)
  bolt(f, p.hole, 'x', side, ax(1.607) + side * .124, y + .243, z - .177, .089)
  ram(f, p, [ax(.75), high, .27], [ax(1.14), y + .27, z + .08], .184 * g)
  ram(f, p, [ax(-.13), high, -.74], [ax(.63), y + .43, z - .53], .219 * g)
  ram(f, p, [ax(-.05), high, 1.43], [ax(.53), y - .1, z + 1.44], .24 * g)
  f.plate(p.camo, ax(.81), high - .47, .69, .45 * g, 1.35, 1.23, 1.14, -.31, -.26 * side)
  f.detail = 2
  for (const off of [0, .205]) {
    const X = ax(.72 + off)
    f.duct(p.rubber, [[X, high + .09, .91], [X + .15 * side, high - .64, 1.23], [X + .26 * side, y + .99, 1.35],
      [X + .22 * side, y + .49, 1.26], [X, y + .19, .82], [X - .38 * side, y + .21, .38]], .087, 8)
    f.pipe(p.steel, [X, high, .98], [X + .08 * side, high - .29, 1.12], .111)
  }
  f.detail = 0
}

function drum(f, p, side, variant) {
  const x = side * .91
  const y = -.26, z = .91
  f.cylinder(p.dark, 'z', x, y, z, .573, 1.52, 16)
  f.detail = 1
  f.cylinder(variant ? p.ivory : p.camo, 'z', x, y, z, .595, .94, 16)
  for (const s of [-1, 1]) {
    f.cylinder(p.steel, 'z', x, y, z + s * .614, .603, .092, 16)
    f.cylinder(p.slate, 'z', x, y, z + s * .744, .625, .15, 16)
  }
  f.cylinder(p.dark, 'z', x, y, z + .839, .481, .07, 16)
  f.cylinder(p.gray, 'z', x, y, z + .897, .291, .114, 8)
  f.cylinder(p.steel, 'z', x, y, z + .964, .133, .061, 6)
  f.detail = 2
  for (let j = 0; j < 10; j++) {
    const t = Math.PI * j / 5
    bolt(f, p.zinc, 'z', 1, x + .52 * Math.cos(t), y + .52 * Math.sin(t), z + .822, .041)
  }
  // Feed links arch over the drum and disappear under the upper mantlet.
  for (let j = 0; j < 9; j++) {
    const a = j * .274
    const u = x + side * .678 * Math.cos(a), v = y + .705 * Math.sin(a)
    revolve(f,[u,v,z],[0,0,1],[[.004,-.671],[.056,-.492,p.dark],[.059,-.407,p.steel],
      [.072,-.369,p.bronze],[.081,-.062,p.bronze],[.101,-.031,p.slate],[.101,.283,p.dark],
      [.077,.295,p.steel],[.079,.401,p.bronze],[.019,.416,p.dark]],8)
    bolt(f, p.grease, 'z', 1, u, v, z + .427, .048)
  }
}

function radiator(f, p, side) {
  f.loft(p.slate, 'z', 0, 0, 0, [[.87, 1.74, 1.26], [1.65, 1.39, 1.43, 0, .114], [1.82, 1.26, 1.32, 0, .1]])
  f.detail = 1
  vent(f, p, 0, .145, 1.849, 1.01, .87, 10, true)
  for (const s of [-1, 1]) {
    const x = s * .694
    f.plate(s === side ? p.ivory : p.gray, x, .138, 1.27, .236, 1.49, 1.33, .91, -.22)
    f.cylinder(p.dark, 'z', s * .41, -.534, 1.714, .155, .57, 10)
  }
  f.detail = 2
  rail(f, p, 0, .722, 1.813, .758, 0, .204)
  for (let i = 0; i < 5; i++) f.box(p.steel, side * .887, -.06, .24 + .167 * i, .12, .657, .069)
}

export function receiver(f, p, cfg, side, w, top) {
  const ammo = ['rapid', 'scatter', 'cannon', 'mortar'].includes(w.kind)
  const variant = (cfg.index + w.id.length) % 3
  const paint = variant === 1 ? p.camo : p.gray
  f.loft(p.dark, 'z', 0, 0, 0, [
    [-2.38, 1.36, 1.41], [-1.93, 1.74, 1.72], [-.41, 1.83, 1.74], [.93, 1.62, 1.57], [1.54, 1.23, 1.22, 0, .14],
  ], .305)
  // Interrupted sloped cheek guards reveal the slide and side actuators.
  for (const s of [-1, 1]) {
    const x = s * .931
    f.loft(paint, 'z', x, 0, 0, [
      [-2.43, .233, .748, -s * .156, .161], [-2.25, .401, 1.196, -s * .089, .08, true],
      [-1.42, .515, 1.511], [-.78, .431, 1.165, s * .064, .141],
    ], .249)
    f.loft(p.gray, 'z', s * .61, -.72, 0, [
      [-2.54, .276, .28, 0, .137], [-2.35, .523, .44], [-1.04, .566, .4], [-.68, .439, .25, 0, .14],
    ])
    f.detail = 1
    f.cylinder(p.dark, 'z', s * .824, .038, -2.324, .183, .32, 10)
    f.cylinder(p.steel, 'z', s * .824, .038, -2.497, .112, .051, 8)
    f.loft(p.camo, 'z', s * 1.156, 0, 0, [[-2.08, .156, .623, 0, .11], [-1.84, .193, 1.04], [-1.23, .187, 1.012]])
    f.detail = 2
    f.box(p.dark, s * 1.251, .011, -1.595, .041, .449, .449)
    f.cylinder(p.steel, 'x', s * 1.27, .011, -1.595, .203, .049, 10)
    f.cylinder(p.slate, 'x', s * 1.304, .011, -1.595, .147, .055, 6)
    bolt(f, p.hole, 'x', s, s * 1.333, .011, -1.595, .081)
    bolt(f, p.steel, 'x', s, s * 1.336, .011, -1.595, .041)
    // Recess the closed socket inside a separate load-bearing cheek.
    for (const y of [-.268,.289]) {
      f.loft(p.slate, 'z', s*1.241, y, 0, [[-2.01,.049,.096],[-1.813,.123,.158],[-1.243,.123,.149]])
      for (const z of [-1.786,-1.363]) {
        bolt(f,p.hole,'x',s,s*1.308,y,z,.043)
        bolt(f,p.steel,'x',s,s*1.311,y,z,.027)
      }
    }
    f.duct(p.grease,[[s*.912,.471,-2.184],[s*1.071,.679,-1.966],[s*1.062,.792,-1.176],
      [s*.796,.812,-.969],[s*.489,.643,-.658]],.043,7)
    f.cylinder(p.slate,'z',s*1.066,.737,-1.588,.081,.216,8)
    f.cylinder(p.steel,'z',s*1.066,.72,-1.712,.069,.068,8)
    f.loft(p.dark, 'z', s * 1.143, .553, 0, [[-2.081, .095, .216], [-1.311, .142, .133]])
    f.pipe(p.bronze, [s * 1.146, .573, -2.138], [s * 1.146, .573, -1.382], .044)
    for (const v of [-1, 1]) {
      bolt(f, p.zinc, 'x', s, s * 1.256, v * .34, -1.51, .046)
      bolt(f, p.grease, 'z', -1, s * .824, v * .304 + .16, -2.432, .052)
    }
    f.detail = 0
  }
  f.loft(paint, 'z', 0, .79, 0, [
    [-2.47, .747, .192, 0, -.143], [-2.22, 1.05, .323], [-.944, 1.17, .41], [-.5, .93, .195],
  ])
  if (ammo) {
    drum(f, p, side, variant)
    f.detail = 1
    revolve(f,[0,.043,1.291],[0,0,1],[[.621,0],[.624,.323,p.slate],[.598,.39,p.steel],
      [.452,.39,p.dark],[.436,.421,p.steel],[.406,.444,p.slate],[.365,.356,p.dark],
      [.324,.493,p.grease],[.186,.523,p.steel]],18)
    f.cylinder(p.dark, 'z', 0, .043, 1.829, .195, .118, 8)
    f.detail = 2
    for (let j = 0; j < 8; j++) {
      const x=.536*Math.sin(j*Math.PI/4), y=.043+.536*Math.cos(j*Math.PI/4)
      bolt(f,p.hole,'z',1,x,y,1.686,.046)
      bolt(f,p.steel,'z',1,x,y,1.689,.031)
    }
    bolt(f,p.hole,'z',1,0,.043,1.894,.106)
    f.duct(p.steel,[[-.412,.653,.842],[-.496,.721,1.457],[-.39,.62,1.749],
      [-.388,.398,1.775]],.058,8)
  } else radiator(f, p, side)
  f.detail = 1
  f.box(p.dark, 0, .989, -1.521, .724, .064, 1.075)
  for (let i = 0; i < 8; i++) f.box(p.slate, 0, 1.037, -1.921 + .114 * i, .641, .046, .059)
  f.plate(p.slate, 0, -.884, -.13, 1.39, .508, 2.431, .89, .123)
  f.loft(p.gray, 'z', 0, -.984, 0, [[-1.56, .552, .153], [-1.06, .791, .558], [.584, .85, .602], [1.043, .541, .36, 0, .195]])
  f.detail = 2
  f.box(p.slate, 0, -.667, 1.371, .82, .253, .228)
  warning(f, p.amber, 'z', 1, 0, -.667, 1.49, .174, 5)
  stencil(f, p, 'z', -1, 0, .661, -2.474, .494)
  for (const s of [-1, 1]) {
    const x = s * .611
    f.box(p.camo,s*.387,1.013,-1.519,.071,.071,1.062)
    for(const z of [-1.94,-1.082]) f.cylinder(p.steel,'y',s*.387,1.057,z,.032,.032,6)
    f.duct(p.rubber, [[x, -.57, -1.937], [x, -.969, -1.847], [x, -1.284, -1.524], [x, -1.406, -1.03],
      [x, -1.367, -.615], [x, -1.054, -.235], [x, -.67, -.153]], .089, 8)
    f.cylinder(p.steel, 'y', x, -1.023, -.213, .117, .19, 8)
    f.pipe(p.steel, [x, -1.01, -1.8], [x, -1.167, -1.64], .108)
    f.pipe(p.grease, [x, -1.337, -1.32], [x, -1.385, -1.09], .102)
    f.cylinder(p.steel, 'z', s * .51, .776, -1.272, .071, 1.56, 8)
    for (const z of [-1.983, -.909]) f.box(p.dark, s * .51, .744, z, .207, .212, .139)
  }
  if (!top) {
    rail(f, p, 0, -.854, 1.227, .72, 0, .431)
    f.duct(p.rubber, [[.372, .584, .328], [.473, .778, .921], [.462, .821, 1.602],
      [.336, .716, 1.894], [.196, .471, 1.953], [.153, .196, 1.811]], .061, 8)
    f.cylinder(p.grease, 'z', .449, .82, 1.41, .081, .187, 9)
    f.cylinder(p.steel, 'z', .449, .82, 1.321, .087, .053, 9)
  }
  f.detail = 0
}
