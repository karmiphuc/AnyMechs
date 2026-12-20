import { add, between, shield } from './plating.js'

// Swept outer spars. The paired plates terminate on a common exposed runner
// and leave a continuous recessed channel for the electrical return.
function spar(f, p, cfg, s, reach, rise, sweep, chord) {
  const g = cfg.girth, x = s * (cfg.span + 1.027 * g), y = cfg.deck - 0.85 * g
  const start = [x, y, 0.886], end = [x + s * reach, y + rise, 0.886 + sweep]
  const point = (t, k, h = 0) => add(between(start, end, t), [0, h, chord * (1 - t * .654) * k])
  const strip = [[0, -.75], [.843, -.351], [1, -.173], [1,.423], [.477, .712], [0,.589]]
  const axis = [s, Math.max(0, rise * .11), 0]
  f.detail = 0
  shield(f, p, p.slate, strip.map(([t,k]) => point(t,k)), [s * .583, .347, 0], .229, null, false)
  const a = point(.081, -.681, .057), b = point(.821, -.318, .058)
  const c = point(.942, .462, .061), d = point(.127, .524, .11)
  shield(f, p, p.ivory, [a,b,c,d], [-s * .598, .463, 0], .136)
  shield(f, p, p.gray, [a,b,c,d], [s * .598, -.463, 0], .141)
  for (const sign of [-1,1]) {
    const pts = [between(a,b,.729),between(a,b,.843),between(d,c,.862),between(d,c,.751)]
    shield(f, p, p.amber, pts, [s * sign * .598, -sign * .463, 0], .156, null, false)
  }
  f.detail = 1
  f.duct(p.steel,[point(.041,.59),point(.486,.71),point(.97,.433)],.064)
  f.pipe(p.dark, point(.913, -.163), point(1.018, -.078), .117)
  f.pipe(p.marker, point(.994,-.097), point(1.036, -.064), .058)
  f.duct(p.steel,[point(0,.564,-.539),point(.179,.603,-.412),point(.59,.583)],.079)
  f.detail = 2
  for (let i=0;i<3;i++) {
    const t = .332 + i*.053
    f.pipe(p.dark,add(point(t,-.3),axis,.134),add(point(t,.361),axis,.134),.031,6)
  }
}

function sweepRadar(f,p,cfg) {
  const g = cfg.girth
  const x = cfg.span * .543, y = cfg.deck + 1.084 * g, z = 2.359
  f.detail = 0
  f.duct(p.slate,[[x,cfg.deck-.673,1.683],[x,cfg.deck-.077,2.37],[x,y,2.37]],.147)
  f.cylinder(p.dark,'y',x,y,z,1.309*g,.327,32,1.253*g)
  f.cylinder(p.ivory,'y',x,y+.203,z,1.265*g,.142,32,.853*g)
  f.cylinder(p.camo,'y',x,y-.273,z,.513*g,.266,32,1.307*g)
  f.detail = 1
  f.cylinder(p.amber,'y',x,y+.071,z,1.291*g,.047,32)
  f.cylinder(p.slate,'y',x,y+.26,z,.313*g,.123)
  f.cylinder(p.marker,'y',x,y+.354,z,.081,.129,12)
  for (const s of [-1,1]) f.duct(p.steel,[[x+s*.146,cfg.deck-.268,1.769],[x+s*.242,y-.726,2.467],[x+s*.644,y-.239,2.412]],.049)
}

function mantle(f, p, cfg, s) {
  const g = cfg.girth, x = cfg.span * s, y = cfg.deck - .573 * g
  const q = (a,b,c) => [x + s * a * g, y + b * g, c]
  const band = s > 0 ? [[s, .189, -.147], cfg.span + .466 * g, cfg.span + 1.018 * g] : null
  const drop = cfg.fin === 'rack' || cfg.fin === 'stack' ? .751 : 0
  f.detail = 0
  shield(f,p,p.gray,[q(-.901,-.403,1.282),q(.463,.092,1.041),q(1.554,-.511,1.177),q(1.706,-.963,1.928),
    q(.873,-1.179-drop,2.182),q(-.526,-.753,1.979)], [s*.18,.639,1],.178,band)
  shield(f,p,p.ivory,[q(-.617,-.221,1.679),q(.107,.164,1.247),q(1.24,-.047,1.021),
    q(1.63,-.631,1.632),q(.874,-.912,2.172),q(-.432,-.497,2.07)], [s*.09,.721,.62],.106,band)
  shield(f,p,p.gray,[q(1.189,-.019,1.031),q(1.453,-.429,-.397),q(1.796,-.831,-.897),
    q(1.934,-1.134,.406),q(1.636,-.631,1.632)], [s,.347,.156],.149,band)
  f.detail = 1
  f.duct(p.slate,[q(-.877,-.819,1.609),q(.161,-1.207-drop,1.838),q(1.148,-1.208-drop,1.762)],.116)
  f.duct(p.steel,[q(-.723,-.837,1.779),q(.041,-1.167-drop,2.039),q(.733,-1.12-drop,2.087)],.051)
  f.detail = 2
  f.duct(p.steel,[q(-.33,-.402,2.166),q(-.176,-.299,2.182),q(.132,-.371,2.206),q(.23,-.512,2.083)],.031)
  for (let i=0;i<5;i++) {
    const x0 = .127+i*.13
    f.pipe(p.dark,q(x0,-.189,1.897),q(x0-.083,-.49,2.026),.038,6)
  }
}

function chimney(f,p,cfg,s) {
  const x = s * cfg.span * .596, y = cfg.deck - .431, g = cfg.girth
  const base = [x,y-1.104,1.497]
  const tip = [x+s*.421*g,y+g*1.533,2.902]
  const at = t => between(base,tip,t)
  f.detail = 0
  f.pipe(p.slate, base, tip, .4*g, 18)
  f.pipe(p.camo, at(.24), at(.669), .499*g, 20)
  f.pipe(p.steel, at(.784), at(1.037), .432*g, 20)
  f.pipe(p.hole, at(1.035), at(1.044), .359*g, 20)
  f.detail = 1
  for (let j=0;j<4;j++) f.pipe(j===0?p.amber:p.slate, at(.716+j*.084),at(.762+j*.084),.46*g,16)
  for(const a of [-1,1])f.duct(p.steel,[add(at(.151),[a*.593,0,0]),add(at(.581),[a*.534,0,0]),add(at(.674),[a*.318,0,0])],.049)
}

export function fairings(f, p, cfg) {
  const g = cfg.girth
  for (const s of [-1, 1]) {
    const k = cfg.index % 2 ? .217 * s : 0
    switch (cfg.fin) {
      case 'blade': spar(f,p,cfg,s,1.958,.973+k,1.519,1.409); break
      case 'swept': spar(f,p,cfg,s,1.396,1.996+k,2.532,1.848); break
      case 'wing': spar(f,p,cfg,s,2.214,.517+k,1.218,1.82); break
      case 'vane': spar(f,p,cfg,s,.538,1.923+k,1.079,1.525); break
      case 'ear': spar(f,p,cfg,s,.638,2.387,1.221,1.839); break
      case 'horn': spar(f,p,cfg,s,1.33*g,1.333,-2.65,1.388); break
      case 'rack':
        mantle(f, p, cfg, s)
        if (cfg.index >= 10) spar(f,p,cfg,s,1.541*g,.139,-.461,2.271)
        break
      case 'stack':
        mantle(f, p, cfg, s)
        if (cfg.index !== 15 || s < 0) chimney(f,p,cfg,s)
        break
      case 'dish':
        if (s > 0) sweepRadar(f,p,cfg)
        else mantle(f,p,cfg,s)
        break
      default: mantle(f,p,cfg,s)
    }
  }
}
