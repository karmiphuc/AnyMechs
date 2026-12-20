import { fastener, revolve, shield } from './plating.js'
import { engines } from './exhaust.js'
import { fairings } from './fairings.js'
import { paint } from './forge.js'
import { scouts } from './scouts.js'
import { strikers } from './strikers.js'
import { heavy } from './heavy.js'
import { servicePanel, siege, steps } from './siege.js'

const smoked = paint(0x101b21, 0.174, 0.51)
const reflector = paint(0x527280, 0.116, 0.67)

function keel(f, p, cfg) {
  const y = cfg.deck / 3.34, g = cfg.girth
  const w = cfg.span / 3.49
  f.loft(p.dark, 'z', 0, 0, 0, [
    [-2.707, w * 1.261, y * 1.006, 0, 1.082 * y],
    [-1.672, w * 3.737, y * 1.879, 0, 1.387 * y],
    [-0.21, 5.664 * w, 2.706 * y, 0, 1.724 * y],
    [1.107, 5.181 * w, 2.353 * y, 0, 1.651 * y],
    [1.703, 3.631 * w, 1.931 * y, 0, 1.572 * y],
  ], 0.307)
  f.cylinder(p.slate, 'y', 0, 0.173, 0, 1.098 * g, 1.054, 28, 1.388 * g)
  f.cylinder(p.dark, 'y', 0, 0.01, 0, 1.273 * g, 0.174, 28)
  f.cylinder(p.steel, 'x', 0, 1.384 * y, 0, 0.62 * g, 2.05 * cfg.span, 20)
  f.detail = 1
  for (let i = 0; i < 22; i++) {
    const a = i * Math.PI / 11
    const dx = Math.cos(a) * g, dz = Math.sin(a) * g
    f.pipe(i % 3 ? p.slate : p.steel, [dx * 1.148, 0.033, dz * 1.148], [dx * 1.394, 0.731, dz * 1.394], 0.114, 8)
  }
  for (const s of [-1, 1]) {
    const x = s * cfg.span
    f.detail = 0
    for (const t of [-1, 1]) {
      f.duct(p.slate, [[s * 0.692, 0.28, t * 0.457], [x * 0.716, 0.637 * y, t * 0.426], [x, 1.521 * y, t * 0.354]], 0.284 * g, 12)
      f.pipe(p.silver, [x * 0.563, 0.497, t * 0.797], [x * 0.996, 1.292 * y, t * 0.726], 0.124 * g, 10)
      f.pipe(p.slate, [x * 0.563, 0.497, t * 0.797], [x * 0.823, 0.977 * y, t * 0.757], 0.198 * g, 12)
      f.detail = 1
      for (let j = 0; j < 3; j++) {
        const k = 0.749 + j * 0.069
        f.cylinder(j === 1 ? p.steel : p.dark, 'x', x * k, 1.384 * y, 0, g * 0.716, 0.197, 24)
        const z = t * (0.681 + j * 0.152)
        f.duct(j === 1 ? p.bronze : p.rubber, [[x * 0.306, 0.08, z], [x * 0.512, 0.421, z * 1.354],
          [x * 0.795, 0.734, z], [x * 1.021, 1.313 * y, z]], 0.071, 8)
      }
    }
    f.detail = 2
    for (const t of [-1, 1]) {
      f.cylinder(p.slate, 'x', x * 0.499, 0.474, t * 1.028, 0.309, 0.901, 16)
      f.cylinder(p.bronze, 'x', x * 0.421, 0.474, t * 1.028, 0.341, 0.069, 16)
      f.cylinder(p.dark, 'x', x * 0.591, 0.474, t * 1.028, 0.338, 0.111, 16)
    }
  }
}

// The nose, dorsal spine and rear deck share a ridge line. Individual shells
// have a slight stand-off over the visible truss structure underneath.
function hullSide(f, p, cfg, s) {
  const w = cfg.span / 3.21, h = cfg.deck / 3.34, depth = cfg.prow
  const q = (x, y, z) => [x * w * s * (0.937 + y * 0.057), y * h, z < 0 ? z * depth : z]
  const a = (m, pts, out, thickness, stripe, bolts) => shield(f, p, m, pts.map(pt => q(...pt)), out, thickness, stripe, bolts)
  const roof = [s * 0.1, 1, -0.3], front = [s * 0.13, 0, -1], rear = [s * 0.2, 0.65, 1]
  const band = s === cfg.markSide ? [[s, 0, 0.093], 1.069 * w, 1.636 * w] : null
  const ridge = [
    [0.012,1.649,-3.421], [0.961,1.972,-3.096], [1.079,2.752,-1.417],
    [0.579,2.717,-1.207], [0.018,2.678,-1.356],
  ]
  const crown = [
    [0.016,2.709,-1.317], [1.068,2.789,-1.381], [1.187,3.269,0.264],
    [0.921,3.257,0.939], [0.018,3.214,1.042],
  ]
  const cheek = [
    [0.992,1.941,-3.077], [2.416,1.762,-2.312], [2.677,2.377,-1.381],
    [2.369,2.957,-0.421], [1.264,3.246,0.204], [1.098,2.69,-1.412],
  ]
  const aft = [[0.037,3.196,1.059],[1.187,3.269,0.311],[2.118,3.051,0.627],
    [2.299,2.763,1.714],[1.709,2.674,2.274],[0.064,2.907,2.339]]
  f.detail = 0
  a(p.ivory, ridge, roof, 0.178)
  a(p.gray, crown, roof, 0.157)
  a(p.ivory, cheek, roof, 0.137, band)
  a(p.gray, aft, rear, 0.116, band)
  a(p.dark, [[0.011,1.682,-3.386],[0.968,1.939,-3.047],[1.279,1.453,-2.594],[0.692,0.227,-2.082],[0.019,0.035,-2.23]], front, 0.104, null, false)
  a(p.glass, [[0.006,1.524,-3.426],[0.493,1.553,-3.341],[0.398,0.763,-2.969],[0.011,0.526,-2.929]], front, .088, null, false)
  a(reflector, [[0.512,1.569,-3.34],[0.802,1.601,-3.053],[0.719,0.972,-2.765],[0.401,0.791,-2.973]], front, .092, null, false)
  a(p.slate, [[0.008,.606,-2.911],[.592,.943,-2.877],[.714,.441,-2.511],[.345,.141,-2.444],[.007,.048,-2.407]], front, .139)
  a(p.ivory, [[0.027,1.632,-3.434],[.985,1.954,-3.142],[.936,1.751,-3.142],[.073,1.443,-3.406]], front, .169)
  a(p.gray, [[0.686,0.24,-2.182],[0.947,1.512,-2.863],[2.424,1.327,-2.227],[2.238,0.791,-1.774],[1.483,0.378,-1.749]], front, 0.149, band)
  a(p.ivory, [[0.763,0.266,-2.291],[1.214,0.896,-2.691],[1.944,0.762,-2.326],[1.709,0.424,-2.122],[1.169,0.211,-1.986]], front, 0.153, band)
  a(p.dark, [[0.783,1.912,-3.016],[2.441,1.745,-2.296],[2.424,1.299,-2.194],[0.923,1.501,-2.873]], front, 0.077, null, false)
  a(p.slate, [[1.004,1.824,-3.051],[2.11,1.689,-2.555],[2.02,1.441,-2.479],[0.992,1.594,-2.94]], front, 0.121, null, false)
  a(p.optic, [[1.177,1.769,-3.103],[1.85,1.691,-2.815],[1.824,1.622,-2.787],[1.156,1.699,-3.079]], front, 0.081, null, false)
  a(p.ivory, [[2.452,1.758,-2.272],[3.047,1.53,-1.916],[3.661,1.988,-1.162],
    [3.071,2.654,-0.164],[2.391,2.937,-0.419],[2.707,2.397,-1.387]], [s * 0.582,0.526,-1], 0.174)
  f.detail = 1
  f.duct(p.steel, [q(.493,1.621,-3.447),q(.412,.804,-3.068),q(.326,.564,-2.996)], .048, 8)
  f.duct(p.dark, [q(.837,1.701,-3.139),q(.811,.991,-2.918),q(.629,.731,-2.831)], .089, 8)
  f.duct(p.slate,[q(.031,1.64,-3.527),q(.029,.596,-3.026)],.037,8)
  f.duct(p.steel, [q(.106,.546,-3.067),q(.501,.854,-3.008),q(.811,.991,-2.904)], .042, 8)
  f.duct(p.steel, [q(.058,1.489,-3.529),q(.476,1.526,-3.437),q(.812,1.563,-3.145)], .047, 8)
  f.duct(p.rubber, [q(1.135,.176,-1.724),q(1.256,.142,-1.11),q(1.739,.468,-.996),q(2.071,.81,-1.401)], .098)
  f.cylinder(p.zinc,'z',...q(.216,.341,-2.814),.058,.191,12)
  a(p.gray, [[1.237,3.219,0.298],[2.408,2.939,-0.411],[3.068,2.593,0.407],
    [2.655,2.692,1.541],[2.122,3.053,0.693]], roof, 0.133)
  a(p.slate, [[0.081,2.422,-2.127],[0.622,2.607,-1.919],[0.777,3.161,0.169],
    [0.084,3.327,0.382]], roof, 0.155, null, false)
  a(p.glass, [[0.021,2.509,-2.079],[0.605,2.687,-1.903],[0.693,3.183,-0.278],
    [0.017,3.326,-0.402]], roof, 0.169, null, false)
  if (s===1) {
    f.duct(p.dark, [q(0,2.503,-2.172),q(0,2.729,-2.129),q(0,3.519,-.457),q(0,3.401,.112)],.059)
    f.pipe(p.steel,q(0,2.733,-2.167),q(0,3.547,-.463),.028)
  }
  f.duct(p.slate, [q(0.66,2.763,-1.916), q(0.782,3.325,-0.244), q(0.681,3.422,0.407)], 0.069)
  f.duct(p.dark, [q(0.369,0.047,-1.174), q(0.653,0.502,-1.853), q(0.481,0.806,-2.659)], 0.152)
  f.duct(p.steel, [q(0.227,0.194,-1.417), q(0.394,0.413,-2.407), q(0.551,0.873,-2.631)], 0.058)
  f.detail = 2
  for (let j = 0; j < 4; j++) {
    const t = 1.21 + .094 * j
    f.pipe(p.slate,q(.446,t,-2.802-t*.416),q(.757,t+.09,-2.532-t*.416),.016,6)
    f.pipe(p.bronze,q(1.167+t*.486,.51,-1.38),q(1.169+t*.514,.317,-1.161),.023,6)
  }
  for (let i = 0; i < 5; i++) {
    const t = i * 0.171
    f.pipe(p.dark, q(1.018 + t,2.823,-1.624 + t * 0.338), q(1.08 + t,2.985,-1.082 + t * 0.338), 0.027, 6)
    f.pipe(p.dark, q(0.582 + t,3.04,1.935), q(0.596 + t,2.859,2.326), 0.039, 6)
  }
  // Walkable engine covers, with a clear strip beside the sensor mast.
  servicePanel(f,p,[s*.871,3.193,1.478],[s*.063,1,.264],1.026,1.048,s>0)
  for(const k of [0,1]){
    const cx=s*(1.47+.737*k),cy=3.082-k*.106
    f.duct(p.slate,[[cx,cy-.117,1.191],[cx,cy+.175,1.254],[cx,cy+.051,1.856],[cx,cy-.192,1.93]],.023,6)
    f.pipe(p.steel,[cx,cy+.095,1.343],[cx,cy+.017,1.732],.019,6)
  }
  f.duct(p.steel,[[s*.281,2.823,2.493],[s*.281,3.164,2.524],[s*.258,3.29,2.419],[s*.258,3.196,1.921]],.021,6)
  f.duct(p.slate,[[s*.34,.826,2.469],[s*.324,.666,2.596],[s*.471,.311,2.386],[s*.658,.312,2.122]],.066,8)
}

function shoulder(f, p, cfg, s) {
  const { span, deck, girth: g } = cfg
  const x = s * span, y = deck - 1.61 * g
  const flank = cfg.flare
  const q = (a,b,c) => [x + s * a * g * flank, y + b * g, c * g]
  const panel = (m, pts, out, d, band) => shield(f, p, m, pts.map(a => q(...a)), out, d, band)
  const band = s === -cfg.markSide ? [[s, 0.13, 0], span + g * 0.721, span + g * 1.366] : null
  const roof = [.207*s,.97,-.067]
  f.detail = 0
  f.cylinder(p.dark, 'x', x, y - 0.286, 0.084, 0.863 * g, 1.474 * g, 24)
  f.cylinder(p.steel, 'x', x + s * 0.338 * g, y - 0.286, 0.084, 0.931 * g, 0.389, 24)
  f.cylinder(p.slate, 'x', x + s * 0.819 * g, y - 0.286, 0.084, 0.704 * g, 0.416, 24)
  // Three flat steel blanks meet above the shoulder journal. Each blank
  // has its own folded return and a real gap below the launcher saddle.
  f.loft(p.camo,'z',x,y,0,[
    [-1.898,1.353*g,.43,s*.094,.089],[-1.157,2.31*g,1.036,s*.312,-.024],
    [.922,2.384*g,1.327,s*.196,-.047],[1.608,1.715*g,.926,0,-.124]
  ],.164)
  const blank=(m,outline,slope,normal,depth)=>{
    const pts=outline.map(([a,c])=>[a,slope(c)-a*.209,c])
    panel(m,pts,normal,depth,band)
  }
  blank(p.ivory,[[-.71,-1.06],[1.164,-1.06],[1.548,-.737],[1.548,.774],[1.162,1.021],[-.731,1.021]],
    c=>.641+c*.066,roof,.158)
  blank(p.gray,[[-.68,-1.094],[1.169,-1.094],[1.263,-1.269],[1.063,-1.795],[.436,-2.036],[-.631,-1.915]],
    c=>.555+(c+1.094)*.455,[s*.21,1,-.455],.177)
  blank(p.ivory,[[-.739,1.066],[1.147,1.066],[1.294,1.246],[.952,1.687],[.368,1.854],[-.75,1.763]],
    c=>.678-(c-1.066)*.708,[s*.21,1,.708],.165)
  panel(p.gray, [[1.29,.19,-1.27],[1.51,.27,-.62],[1.51,.29,.78],[1.32,-.314,1.17],[1.206,-.531,-.96]],
    [s,.23,0],.165)
  f.detail = 1
  panel(p.camo, [[-.671,.149,1.624],[.698,.181,1.673],[1.208,-.191,1.447],[.798,-.511,1.551],[-.669,-.378,1.455]], [0,.23,1], .083)
  f.loft(p.slate,'z',s*3.797,1.357,0,[[.759,1.974,1.159],[1.537,1.852,.93],[1.831,1.331,.727]],.211)
  servicePanel(f,p,[s*3.794,1.337,1.866],[0,0,1],1.107,.629,true)
  f.duct(p.rubber, [[s*3.125,1.09,1.629],[s*3.231,.932,1.924],[s*3.996,.754,1.947],[s*4.312,.611,1.548],[s*4.247,.41,.732]],.068)
  panel(p.slate, [[.789,.461,.442],[1.686,-.071,.213],[1.69,-.158,-.183],[.823,.451,-.216]], roof, .171)
  f.duct(p.dark, [q(-.683,.021,1.55),q(.398,.248,1.52),q(1.043,-.281,1.139),q(1.122,-.879,.106)], .126)
  for (const t of [-1, 1]) {
    f.duct(p.steel, [q(-.413,-.41,1.437*t),q(.536,-.517,1.259*t),q(.994,-.792,.746*t)], .071)
    f.cylinder(p.dark, 'z', ...q(.227,-.219,t * 1.524), .303 * g, .403, 16)
    f.cylinder(p.grease, 'z', ...q(.227,-.219,t * 1.722), .194 * g, .115, 16)
    f.cylinder(p.bronze, 'z', ...q(.227,-.219,t * 1.784), .083 * g, .055, 10)
  }
  f.detail = 2
  f.duct(p.steel,[[s*3.022,.772,1.535],[s*3.36,.687,1.983],[s*4.038,.591,1.962],[s*4.332,.344,1.227]],.028,6)
  for(const dx of [-.47,.47]) {
    const cx=s*(3.816+dx)
    f.box(p.dark,cx,.901,1.883,.094,.228,.171)
    fastener(f,p,[cx,.902,1.969],[0,0,1],.034)
  }
  const rack = [q(.312,.836,1.392),q(.677,.994,1.192),q(1.247,.834,1.081)]
  f.duct(p.steel,rack,.039,8)
  f.duct(p.steel,[q(.46,.889,-.972),q(.61,1.064,-.558),q(.689,1.018,-.219)],.036,8)
  for (let i = 0; i < 7; i++) {
    const a = i * .103
    f.duct(i % 2 ? p.steel : p.dark, [q(-.729 + a,.018,1.84),q(-.712 + a,-.229,1.781),q(-.7 + a,-.375,1.522)], .042, 6)
    f.pipe(p.dark, q(1.221,-.369 + a,-.492), q(1.183,-.218 + a,-.239), .021, 6)
  }
}

function mast(f, p, cfg, tower) {
  const { deck, girth: g, mast: length } = cfg
  const x = cfg.offset, y = deck * 0.89, z = cfg.prow - 0.489
  const rise = length * .79
  f.detail = 0
  f.cylinder(p.slate, 'y', x, y + rise * .469, z, .211 * g, rise * 1.116, 16, .162 * g)
  f.cylinder(p.dark, 'y', x, y + .101, z, .418 * g, .489, 16, .313 * g)
  f.detail = 1
  for (let i = 1; i <= 4; i++) f.cylinder(i === 1 ? p.steel : p.dark, 'y', x, y + rise * i * .194, z, .239 * g, .073, 16)
  for (const s of [-1, 1]) f.duct(p.steel, [[x + s*.239,y,z],[x+s*.312,y+rise*.722,z+.108],[x+s*.291,y+rise,z]], .042)
  const sensor = f.joint(tower, x, y + rise + .166, z, 'sensor-gimbal')
  f.loft(p.slate, 'z', 0, 0, 0, [[-.571,.552,.623,0,.056],[-.341,.704,.777,0,.051],[.316,.679,.656],[.622,.318,.386]],.126)
  shield(f,p,p.gray,[[-.319,.421,-.671],[.319,.421,-.671],[.346,.303,.345],[-.346,.303,.345]],[0,1,0],.063)
  shield(f,p,p.slate,[[-.348,-.229,.442],[-.338,.297,.386],[.336,.297,.386],[.327,-.227,.441]],[0,0,1],.072)
  f.box(p.slate,0,-.244,.591,.582,.126,.166)
  f.box(p.marker,0,-.237,.683,.26,.049,.027)
  f.cylinder(p.steel, 'x', 0, -.038, 0, .153, 1.267, 14)
  f.detail = 1
  for (const s of [-1, 1]) {
    f.loft(p.gray, 'z', s * .537, -.052, 0, [[-.36,.251,.299],[-.12,.422,.438],[.278,.421,.362],[.339,.176,.227]])
    f.cylinder(p.dark, 'z', s*.547,-.051,-.369,.162,.111,12)
    f.cylinder(p.optic, 'z', s*.547,-.051,-.438,.067,.062,12)
    f.cylinder(p.marker,'z',s*.554,-.038,.326,.043,.054,10)
    f.duct(p.rubber, [[s*.415,-.135,.122],[s*.39,-.333,.14],[s*.253,-.448,.062],[s*.125,-.416,.02]], .036)
  }
  revolve(f,[0,.057,-.561],[0,.087,-1],[[.237,0],[.213,.081,p.steel],[.187,.094,p.dark],[.169,.069,reflector],[.038,.105,smoked]],20)
  f.cylinder(p.optic,'z',0,.069,-.674,.067,.052,12)
  f.detail = 2
  for (const s of [-1,1]) for(const t of [-1,1]) fastener(f,p,[s*.219,t*.208,-.573],[0,0,-1],.025)
  f.bind(tower)
  for (const s of [-1,1]) {
    const ax = s * cfg.span * .591, ay = cfg.deck - .151, az = 1.303
    const n = s === cfg.markSide ? 2 : 1
    for(let i=0;i<n;i++) {
      f.detail = 1
      const dx = s * .176 * i
      const h = length * (n === 2 ? 1.017 : .812)
      f.cylinder(p.slate,'y',ax+dx,ay-.167,az,.102,.716,10)
      f.duct(p.steel,[[ax+dx,ay,az],[ax+dx+s*.064,ay+.308,az+.196],[ax+dx+s*.148,ay+h,az+(n===2?1.071:.294)]],.021,6)
      f.detail = 2
      f.duct(p.dark,[[ax+dx,ay-.063,az],[ax+dx+s*.064,ay+.308,az+.196],[ax+dx+s*.084,ay+.489,az+.331]],.044,8)
    }
  }
  return sensor
}

export function superstructure(f, p, cfg, pelvis) {
  const tower = f.joint(pelvis, 0, 1.013, 0, 'turret-ring')
  // Stationary arm links follow the tower, independently of gun elevation.
  cfg.links = [0,1].map(slot => f.joint(tower, 0, 0, 0, 'arm-link-' + slot))
  f.bind(tower)
  if(cfg.index!==12){
    const designer=[scouts,strikers,heavy,siege][Math.floor(cfg.index/5)]
    return {tower,sensor:designer(f,p,cfg,tower)}
  }
  keel(f, p, cfg)
  for (const side of [-1, 1]) {
    hullSide(f, p, cfg, side)
    shoulder(f, p, cfg, side)
  }
  engines(f, p, cfg)
  fairings(f, p, cfg)
  // A folding step and integral toe rails on the center service spine.
  steps(f,p,0,-.025,2.327,3,.369)
  steps(f,p,0,1.068,2.814,6,.591)
  f.detail=1
  f.loft(p.camo,'z',0,.242,0,[[1.214,1.874,.664],[2.119,1.002,.92],[2.29,.571,.82]],.166)
  f.detail=2
  for(const s of [-1,1]) {
    f.pipe(p.steel,[s*.297,.917,2.863],[s*.297,2.756,2.863],.028,6)
    f.duct(p.dark,[[s*.663,.594,1.952],[s*.819,.377,2.283],[s*1.572,.387,2.403],[s*2.621,.81,2.286],[s*2.972,1.409,1.747]],.061,7)
  }
  const sensor = mast(f, p, cfg, tower)
  return { tower, sensor }
}
