import * as THREE from 'three/webgpu'
import { assetURL, steelMaps } from '../assets.js'
import { machinePanel, edgePlanes } from './machining.js'
import { badge, baseColors, coatId } from './livery.js'
import { attribute, float, fwidth, mix, normalGeometry, normalMap, positionGeometry, texture, uniform, uv, varying, vec2, vec3 } from 'three/tsl'

let steel
export async function loadSteel() {
  const loader = new THREE.TextureLoader()
  steel = await Promise.all(steelMaps.map(async suffix => {
    const map = await loader.loadAsync(assetURL('material/' + suffix + '.jpg'))
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 8
    return map
  }))
}

// A continuous mask for dust, fine damage and isolated scratches.
let wearMap
function makeWearMap() {
  const n = 1024
  let seed = 4713
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const data = new Uint8Array(n * n * 4)
  const noise = new Float32Array(n * n)
  for (let i = 0; i < noise.length; i++) noise[i] = random() - 0.5
  const at = (x, y) => (x & (n-1)) + (y & (n-1)) * n
  function grain(x, y, sx, sy = sx) {
    const u = Math.floor(x / sx), v = Math.floor(y / sy)
    const dx = x / sx - u, dy = y / sy - v
    const a = at(u * sx, v * sy), b = at(u * sx, (v + 1) * sy)
    return (1 - dy) * (noise[a] * (1 - dx) + noise[at(a + sx, v * sy)] * dx) +
      dy * (noise[b] * (1 - dx) + noise[at(b + sx, (v + 1) * sy)] * dx)
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = at(x, y), k = i * 4
    const dust = grain(x, y, 64) * 0.7 + grain(x, y, 16) * 0.6 + grain(x, y, 4, 64) * 0.4
    const pock = noise[i] * 0.58 + grain(x, y, 4) * 0.64 + dust * 0.32
    data[k] = Math.min(255, Math.max(0, 148 + dust * 100 + noise[i] * 96))
    data[k + 1] = Math.min(255, Math.max(0, 99 + 235 * pock))
    data[k + 2] = pock > 0.56 ? 185 : 0
    const field = grain(x, y, 128) + grain(x, y, 64) * 0.62 + grain(x, y, 32) * 0.41 +
      grain(x, y, 16) * 0.259 + grain(x, y, 8) * 0.12 + grain(x, y, 4) * 0.09 + noise[i] * 0.038
    data[k + 3] = Math.min(255, Math.max(0, 131 + field * 173))
  }
  for (let i = 0; i < 1230; i++) {
    const x = random() * n, y = random() * n, a = random() * 3.14
    const length = Math.pow(random(), 3) * 48 + 3
    for (let j = 0; j < length; j++) {
      const k = at(x + j * Math.cos(a), y + j * Math.sin(a)) * 4
      data[k + 2] = Math.floor(random() * 175) + 50
    }
  }
  const map = new THREE.DataTexture(data, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}

// Each leg is built in thigh, shin, foot order. Use bind positions for
// the damaged flank so soot follows the tower through its whole traverse.
export function sectionDamage(shin, plates) {
  const joint=float(attribute('skinIndex','uvec4').x)
  const leg = joint.sub(shin).abs().mul(-.66).add(1).clamp()
  const p = positionGeometry.mul(plates.z)
  const side = p.x.lessThan(0).select(plates.x, plates.y)
  const flank = p.x.abs().smoothstep(.07, .167).mul(p.y.smoothstep(plates.w, plates.w.add(.12)))
  return varying(leg.max(flank.mul(side.mul(side))))
}

export function armorMaterial(state = uniform(new THREE.Vector3(0, 1, 0)), scorch, tint, wear, scars) {
  const mat = new THREE.MeshStandardNodeMaterial()
  // A triangle thinner than a pixel can be read beside its edge under multisampling.
  // Paint that changes between corners overshoots there and a far walker flares up.
  const albedo = attribute('pigment', 'vec4').clamp()
  const color = tint ? albedo.rgb.mul(albedo.rgb).mul(tint) : albedo.rgb.mul(albedo.rgb)
  const surface = attribute('surface', 'vec4').clamp()
  const edge = attribute('edgeDistance', 'vec4')
  const coordinates = wear ? uv().add(wear) : uv()
  const dirt = texture(wearMap ??= makeWearMap(), coordinates)
  const macro = texture(wearMap, coordinates.mul(.357))
  const paint = surface.a.sub(.5).abs().mul(2).oneMinus().clamp()
  const industrial = surface.r.smoothstep(.185, .31).mul(surface.r.smoothstep(.67, .84).oneMinus())
    .mul(albedo.a.mul(9).oneMinus().clamp())
  const steelPart = surface.g.smoothstep(.42, .72)
  const bevel = surface.b.smoothstep(.6,1)
  const hose = surface.b.sub(.5).abs().mul(2).oneMinus()
  const dist = edge.x.min(edge.y).min(edge.z).min(edge.w)
  const lip = dist.smoothstep(0,.0057).oneMinus()
  const groove = dist.smoothstep(.004,.021).oneMinus()
  const road = positionGeometry.y.smoothstep(.48,5.4).oneMinus()
  const leading = normalGeometry.z.negate().smoothstep(.33,.82)
  const use = road.mul(.42).add(leading.mul(.18)).add(.23).add(macro.a.mul(.47)).clamp()
  const abrade = lip.max(bevel.mul(.67)).mul(industrial).mul(use)
  const oxide = vec3(.115,.081,.061)
  const damage = state.x.clamp()
  const fleck = dirt.g.mul(.706).add(dirt.a.mul(.438)).add(abrade.mul(.579)).add(damage.mul(.22))
  const bare = fleck.smoothstep(.906,1.019).max(dirt.b.mul(.49).mul(use)).mul(industrial)
  const tarnish = mix(vec3(.285,.256,.221), oxide, macro.a.smoothstep(.54,.86).mul(.81))
  const dust = macro.a.sub(.5).mul(.39).add(dirt.a.sub(.5).mul(.348))
  const soot = groove.mul(.181).mul(dirt.a.add(.24)).mul(industrial)
  const temper = color.mul(dust.mul(industrial).add(1)).mul(soot.oneMinus())
  const lost = fleck.smoothstep(.796,.941).mul(industrial).mul(paint)
  const base = mix(mix(temper,vec3(.074,.059,.046),lost.mul(.85)), tarnish, bare)
  const grain = dirt.r.sub(.585).mul(.133).add(dust.mul(.62))
  mat.colorNode = base.mul(damage.mul(-.67).add(1))
  mat.roughnessNode = surface.r.add(grain.mul(industrial)).sub(abrade.mul(.069))
  mat.metalnessNode = mix(surface.g,.83,bare)
  if (steel) {
    // A rolled steel skin under a separate enamel coating. The roughness and
    // normal for the exposed steel appear only where the enamel is breached.
    const plateUV = coordinates.mul(.867)
    const plate = texture(steel[0],plateUV).rgb
    const paintArm = texture(steel[1],plateUV).rgb
    const paintNormal = texture(steel[2],plateUV).xyz
    const millUV = coordinates.mul(1.26)
    const metalArm = texture(steel[3],millUV).rgb
    const millNormal = texture(steel[4],millUV).xyz
    const grimeMap=texture(steel[5],coordinates.mul(.803)).rgb
    const rolled = steelPart.max(bare).mul(industrial)
    const undercoat = paint.mul(bare.oneMinus())
    const mottling = plate.g.sub(.207).mul(1.96).clamp(-.183,.21)
    const scratch = paintArm.g.smoothstep(.443,.716).mul(undercoat).mul(use)
    const coverage = paintArm.r.mul(.45).add(.55)
    mat.colorNode = mix(mat.colorNode.mul(mottling.mul(undercoat).add(1)),
      vec3(.275,.286,.3),scratch.mul(.79).mul(damage.oneMinus()))
    const dirtLayer = grimeMap.g.sub(.48).mul(.94).mul(industrial)
    const crease = groove.mul(dirt.g.mul(.64).add(.53)).mul(paint)
    const thin = grimeMap.r.sub(grimeMap.b).smoothstep(.11,.3).mul(industrial).mul(.38)
    const cuff = coordinates.y.mul(482).sin().mul(.35).add(.65)
    const weave = coordinates.x.mul(590).add(coordinates.y.mul(429)).sin()
      .mul(coordinates.x.mul(590).sub(coordinates.y.mul(429)).sin()).mul(.171)
    const braid = mix(1,cuff.add(weave),hose)
    const steelDust = dirt.r.sub(.574).mul(.278).add(dirt.a.sub(.48).mul(.29)).mul(rolled)
    mat.colorNode = mat.colorNode.mul(dirtLayer.add(steelDust).add(1)).mul(crease.mul(.204).oneMinus())
      .mul(mix(vec3(1),vec3(1,.777,.58),thin)).mul(braid)
    const uneven = metalArm.g.sub(.53).mul(.337).mul(industrial)
    mat.roughnessNode = mat.roughnessNode.add(uneven).sub(braid.mul(hose).mul(.24))
      .add(paintArm.g.sub(.265).mul(.29).add(.044).mul(undercoat)).sub(bare.mul(.068)).clamp(.078,.96)
    mat.metalnessNode = mat.metalnessNode.max(scratch.mul(.81))
    const scale = industrial.mul(paint.mul(.54).add(.223)).add(rolled.mul(.103))
    mat.normalNode = normalMap(mix(paintNormal,millNormal,rolled.max(.297)),vec2(scale))
    mat.aoNode = mix(1,coverage,paint).mul(mix(1,metalArm.r,rolled)).mul(soot.oneMinus())
  }
  // Woven bands occupy the quarter slot of the thermal channel.
  // Anchor the crossing threads to the plates even as the wear offset varies.
  const tartan = surface.a.sub(.25).abs().mul(-64).add(1).clamp()
  const thread = uv().mul(5.85)
  const width = fwidth(thread).max(.003)
  const distToLine = thread.fract().sub(.5).abs()
  const dark = distToLine.smoothstep(vec2(.263).sub(width),vec2(.287).add(width))
  const fine = distToLine.sub(.151).abs().smoothstep(vec2(.009).sub(width),vec2(.028).add(width))
  const fade = width.x.max(width.y).smoothstep(.042,.37)
  const weave = dark.x.add(dark.y).mul(.45).add(dark.x.max(dark.y).mul(.164))
    .add(fine.x.mul(fine.y).oneMinus().mul(.48)).clamp()
  mat.colorNode = mix(mat.colorNode,vec3(.019,.026,.035),tartan.mul(mix(weave,.59,fade)))
  mat.emissiveNode = color.mul(albedo.a.mul(4.6).mul(state.y))
    .add(vec3(1, .148, .019).mul(surface.a.sub(.5).max(0).mul(2)).mul(state.z))
  if (scorch) {
    // Windblown dust gathers on upper faces and the lower greaves. Keep
    // seals, polished actuators, optics and warning lamps clean.
    const shelf = normalGeometry.y.smoothstep(.33,.83)
    const grit = road.mul(.23).add(shelf.mul(.072)).add(.027)
      .mul(macro.a.add(dirt.g.mul(.45)).smoothstep(.26,.87)).mul(paint)
    mat.colorNode = mix(mat.colorNode,vec3(.19,.145,.103),grit)
    mat.roughnessNode = mix(mat.roughnessNode,.92,grit)
    const char = macro.g.mul(.66).add(soot).add(.57).clamp().mul(scorch)
    mat.colorNode = mix(mat.colorNode, mat.colorNode.mul(.081).add(vec3(.019,.012,.009)), char)
    mat.roughnessNode = mix(mat.roughnessNode, .83, char)
    mat.metalnessNode = mix(mat.metalnessNode, .22, char)
  }
  if (scars) {
    const grit = macro.g.mul(.67).add(dirt.r.mul(.46)).add(dirt.a.mul(.32)).sub(.72)
    let radius = float(100), heat = float(0)
    for (const scar of scars) {
      const r = positionGeometry.sub(scar.xyz).length().add(grit)
      radius = radius.min(r)
      heat = heat.max(r.smoothstep(.12, .72).oneMinus().mul(scar.w))
    }
    const ash = radius.smoothstep(.28, 1.73).oneMinus()
    const rim = radius.sub(.42).abs().smoothstep(.035, .16).oneMinus().mul(dirt.g.smoothstep(.38, .78))
    const coal = mix(vec3(.006,.005,.005), vec3(.053,.04,.032), radius.smoothstep(.25, 1.29))
    mat.colorNode = mix(mix(mat.colorNode, coal, ash.mul(.96)), vec3(.34,.31,.27), rim)
    mat.roughnessNode = mix(mat.roughnessNode, .92, ash).sub(rim.mul(.47))
    mat.metalnessNode = mix(mat.metalnessNode, .09, ash).add(rim.mul(.61))
    const fissure = dirt.a.add(dirt.r.mul(.48)).smoothstep(.6, .88)
    mat.emissiveNode = mat.emissiveNode.add(vec3(4.6, .63, .075).mul(heat.pow(2)).mul(fissure))
  }
  return { mat, state }
}

export function paint(color, rough = 0.47, metal = 0.48, light = 0, thermal = 0) {
  const c = new THREE.Color(color)
  return [c.r, c.g, c.b, light / 7, rough, metal, thermal]
}

const rubber = paint(0x201f1e,.738,.011)
export function palette(enemy) {
  const [main, secondary, shadow, trim, accent] = baseColors[+enemy]
  const coat = hex => paint(hex, .46, .198, 0, .5)
  return {
    ivory: coat(main),
    gray: coat(secondary),
    camo: coat(shadow),
    edge: coat(trim),
    stripe: paint(0xbebdb1, .517, .12),
    brass: paint(0xb3854c, 0.42, 0.68),
    slate: paint(enemy ? 0x4b4039 : 0x504e4c,.433,.634),
    steel: paint(0x8f8983, .318, .872),
    silver: paint(0xc0b9b1, .204, .954),
    grease: paint(0x38322d, .284, .61),
    zinc: paint(0xb5b5ad, .285, .886),
    bronze: paint(0x997454, .342, .811),
    dark: paint(0x403e3d, .37, .695),
    rubber,
    hole: paint(0x07090e, 0.77, 0.04),
    amber: paint(accent,.508,.078,0,.5),
    field: coat(badge.field),
    needle: coat(enemy ? 0xd7492e : badge.ink),
    star: coat(enemy ? badge.field : badge.ink),
    fire: coat(enemy ? 0xd7492e : badge.field),
    bar1: coat(badge.ink),
    bar2: coat(badge.ink),
    bar3: coat(badge.ink),
    bar4: coat(badge.ink),
    label: paint(0xcdc9b7, .573, .059),
    glass: paint(enemy ? 0x270e0e : 0x0f171f, .09, .37),
    optic: paint(enemy ? 0xff4224 : 0x94d3e9, .184, .37, 1.27),
    marker: paint(0xf54b1f, .206, .21, 1.88),
    heat: paint(0x7d311c, 0.55, 0.34, 0.31, 1),
  }
}

// Build all rigid parts into a single skinned surface. Index order lets the
// renderer stop before secondary details and individual fasteners at range.
export class Forge {
  constructor(scale = 0, primary, alternate) {
    this.scale = scale
    if (scale && alternate) {
      this.coats = new Map(['ivory','gray','camo','edge','amber'].map((k,i) => [primary[k],i+1]))
      for (let i = 2; i <= 4; i++) this.coats.set(primary['bar' + i], i + 8)
    }
    if (alternate) {
      this.alternate = new Map()
      for (const [key, color] of Object.entries(primary)) {
        const other = alternate[key]
        if (color.some((v, i) => v !== other[i])) this.alternate.set(color, other)
      }
      this.patches = []
    }
    this.cutting = false
    this.positions = []
    this.normals = []
    this.pigments = []
    this.surface = []
    this.edges = []
    this.uvs = []
    this.joints = []
    this.weights = []
    this.indices = [[], [], []]
    this.detail = 0
    this.origin = [0, 0, 0]
    this.slot = 0
    this.bones = []
    this.u = 0
    this.v = 0
  }

  joint(parent, x, y, z, name) {
    const p = parent?.origin ?? [0, 0, 0]
    const joint = {
      index: this.bones.length, origin: [x + p[0], y + p[1], z + p[2]],
      parent: parent?.index, x, y, z, name,
    }
    this.bones.push(joint)
    this.bind(joint)
    return joint
  }

  bind(joint) {
    this.slot = joint.index
    this.origin = joint.origin
    this.detail = 0
  }

  // At the 1080p chase camera a metre spans about 101 pixels. Keep the
  // sagitta of each smooth arc under half a pixel at that distance.
  segments(n, radius, arc = 2 * Math.PI) {
    const r = radius * this.scale
    if (r <= .0046) return n
    const angle = 2 * Math.acos(1 - .0046 / r)
    return Math.max(n, Math.ceil(arc / angle))
  }

  face(m, points, bevel = false, smooth = null, boundary = null) {
    const [a, b, c] = points
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2]
    let x = dy * ez - dz * ey, y = dz * ex - dx * ez, z = dx * ey - dy * ex
    const len = Math.sqrt(x * x + y * y + z * z)
    if (len < 1e-8) return
    x /= len
    y /= len
    z /= len
    // Folded plates need a separate normal on each plane. Keep one
    // continuous face on planar panels for the seals and wear mask.
    if(!smooth&&points.length>3){
      for(let j=3;j<points.length;j++){
        const q=points[j]
        if(Math.abs((q[0]-a[0])*x+(q[1]-a[1])*y+(q[2]-a[2])*z)<.0002)continue
        const cutting = this.cutting
        this.cutting = true
        // Internal triangulation diagonals are not exposed panel edges.
        for(let i=2;i<points.length;i++)this.face(m,[a,points[i-1],points[i]],bevel,null,[i===2,true,i===points.length-1])
        this.cutting = cutting
        return
      }
    }
    if(!smooth&&!bevel&&!this.cutting&&this.detail<2&&m[6]===.5&&len>.061&&points.length<=8){
      if(machinePanel(this,m,points,[x,y,z]))return
    }
    const start = this.positions.length / 3
    const idx = this.indices[this.detail]
    const finish = this.fieldFinish && m[6] === .5
    const gain = (bevel ? (finish ? .96 : 1.067) : 1) * (y < 0 ? 1 + y * (finish ? .28 : .13) : 1)
    const axis = Math.abs(y) > 0.7 ? 1 : Math.abs(x) > Math.abs(z) ? 0 : 2
    const au = axis === 0 ? 2 : 0, av = axis === 1 ? 2 : 1
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity
    if (!smooth && !bevel) {
      for (const p of points) {
        left = Math.min(left, p[au]); right = Math.max(right, p[au])
        bottom = Math.min(bottom, p[av]); top = Math.max(top, p[av])
      }
    }
    const framed = Math.min(right - left, top - bottom) > 0.23 && !m[3]
    const planes=framed&&points.length<=4?edgePlanes(points,[x,y,z]):null
    const soil = Math.min(1, Math.max(0, (3.18 - this.origin[1]) * 0.216))
    // Break up mirrored grime on the plate runs. Exposed edges polish up,
    // while the lower lips and the road-facing surfaces stay rough.
    const offset = finish ? this.origin[0] * .247 + x * .148 + this.origin[2] * .096 : 0
    const rough = finish ? m[4] + soil * .077 - y * .042 - (bevel ? .059 : 0) : m[4]
    const pigment = (value, dirt) => Math.sqrt(Math.min(255, value * gain * 255) * 255) * (1 - soil * dirt)
    const red = pigment(m[0], .044), green = pigment(m[1], .092), blue = pigment(m[2], .14)
    const other = this.alternate?.get(m)
    const coat = this.coats ? coatId(this.coats.get(m), this.bones[this.slot]) : 0
    if (other) this.patches.push(start * 4, (start + points.length) * 4,
      pigment(other[0], .044), pigment(other[1], .092), pigment(other[2], .14))
    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      this.positions.push(p[0] + this.origin[0], p[1] + this.origin[1], p[2] + this.origin[2])
      if (smooth) this.normals.push(smooth[i][0], smooth[i][1], smooth[i][2])
      else this.normals.push(x, y, z)
      this.pigments.push(red, green, blue, m[3] * 255)
      if(planes){
        for(let j=0;j<planes.length;j++){
          const [nx,ny,nz,d]=planes[j]
          this.edges.push(boundary&&!boundary[j]?255:Math.min(255, Math.abs(p[0]*nx+p[1]*ny+p[2]*nz+d)*53+.5))
        }
        if(planes.length===3)this.edges.push(255)
      }else if (framed) this.edges.push(Math.min(255, (p[au] - left) * 53), Math.min(255, (right - p[au]) * 53),
        Math.min(255, (p[av] - bottom) * 53), Math.min(255, (top - p[av]) * 53))
      else this.edges.push(255, 255, 255, 255)
      this.surface.push(rough * 255, m[5] * 255, bevel ? 255 : 0, m[6] * 255)
      this.uvs.push(p[au] / 3.3 + this.u + offset, p[av] / (finish && axis !== 1 ? 4.72 : 3.3) + this.v)
      // Only X carries weight on these rigid parts. Y selects an instance
      // paint swatch within the existing vertex format.
      this.joints.push(this.slot, coat, 0, 0)
      this.weights.push(255, 0, 0, 0)
      if (i > 1) idx.push(start, start + i - 1, start + i)
    }
  }

  connect(m, a, b, bevel = false) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      this.face(m, [a[i], a[j], b[j], b[i]], bevel)
    }
  }

  // Sweep chamfered cross sections. Each ring gives axial offset, breadth,
  // height and two lateral offsets. This also forms tapered, sloped armor.
  loft(m, axis, x, y, z, sections, corner = 0.19) {
    let last
    this.u = (this.u + 0.133) % 1
    this.v = (this.v + 0.431) % 1
    for (const [t, w, h, u = 0, v = 0, edge = false] of sections) {
      const a = w / 2, b = h / 2, c = Math.min(w, h) * corner
      const ring = (c ? [
        [-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],
      ] : [[-a,-b],[a,-b],[a,b],[-a,b]]).map(([i, j]) => {
        if (axis === 'z') return [x + i + u, y + j + v, z + t]
        if (axis === 'x') return [x + t, y + j + v, z - i - u]
        return [x + i + u, y + t, z - j - v]
      })
      if (last) this.connect(m, last, ring, edge)
      else this.face(m, ring.slice().reverse())
      last = ring
    }
    this.face(m, last)
  }

  box(m, x, y, z, w, h, d) {
    if(!m[3]&&Math.min(w,h,d)>.135&&Math.max(w,h,d)>.53){
      const bevel=Math.min(.035,w*.083,h*.11,d*.083)
      const corner=bevel/Math.min(w,d)
      this.loft(m,'y',x,y,z,[[-h*.5,w-2*bevel,d-2*bevel],[-h*.5+bevel,w,d,0,0,true],
        [h*.5-bevel,w,d],[h*.5,w-2*bevel,d-2*bevel,0,0,true]],corner)
      return
    }
    this.loft(m, 'y', x, y, z, [[-h / 2, w, d], [h / 2, w, d]], 0)
  }

  plate(m, x, y, z, w, h, d, taper = 1, drift = 0, shift = 0, corner = 0.18) {
    const l = h / 2, s = Math.min(0.084, h * 0.17, w * 0.11, d * 0.11)
    this.loft(m, 'y', x, y, z, [
      [-l, w - s * 2, d - s * 2],
      [-l + s, w, d, 0, 0, true],
      [l - s, w * taper, d * taper, shift, -drift],
      [l, w * taper - s * 2, d * taper - s * 2, shift, -drift, true],
    ], corner)
  }

  // Axial bearings, barrels and collars.
  cylinder(m, axis, x, y, z, radius, length, n = 16, end = radius) {
    if (n >= 10) n = this.segments(n, Math.max(radius, end))
    const a = [], b = [], normals = []
    const h = length / 2
    const slope = (radius - end) / length
    const gain = 1 / Math.sqrt(1 + slope * slope)
    for (let i = 0; i < n; i++) {
      const u = Math.cos(i * Math.PI * 2 / n), v = Math.sin(i * Math.PI * 2 / n)
      if (axis === 'x') {
        a.push([x - h, y + radius * v, z - radius * u])
        b.push([x + h, y + end * v, z - end * u])
        normals.push([slope * gain, v * gain, -u * gain])
      } else if (axis === 'z') {
        a.push([x + radius * u, y + radius * v, z - h])
        b.push([x + end * u, y + end * v, z + h])
        normals.push([u * gain, v * gain, slope * gain])
      } else {
        a.push([x + radius * u, y - h, z - radius * v])
        b.push([x + end * u, y + h, z - end * v])
        normals.push([u * gain, slope * gain, -v * gain])
      }
    }
    const fillet = n>=10&&Math.min(radius,end)>.163&&length>.069&&!m[3]&&m[4]<.75 ? Math.min(.029, radius*.066, end*.066, length*.17) : 0
    if (fillet>0) {
      const axial=axis==='x'?0:axis==='y'?1:2
      const center=[x,y,z]
      const roll=(side,ring,r)=>{
        const cap=[],radial=[],flat=[]
        for(let i=0;i<n;i++){
          const v=ring[i].slice()
          for(let k=0;k<3;k++){
            if(k===axial) ring[i][k]-=side*fillet*gain
            else{
              const u=(ring[i][k]-center[k])/r
              v[k]-=u*fillet
              ring[i][k]+=u*fillet*slope*side*gain
            }
          }
          cap.push(v)
          // Bisect the difference in direction between the rim normal and
          // each adjacent surface, including on steep conical collars.
          const rim=new THREE.Vector3().fromArray(normals[i]),end=new THREE.Vector3().setComponent(axial,side)
          const mid=rim.clone().add(end).normalize().multiplyScalar(.45)
          radial.push(rim.add(mid).normalize().toArray())
          flat.push(end.add(mid).normalize().toArray())
        }
        for(let i=0;i<n;i++){
          const j=(i+1)%n
          const corners=[ring[i],ring[j],cap[j],cap[i]],ns=[radial[i],radial[j],flat[j],flat[i]]
          if(side<0){corners.reverse();ns.reverse()}
          this.face(m,corners,true,ns)
        }
        this.face(m,side>0?cap:cap.reverse())
      }
      roll(-1,a,radius);roll(1,b,end)
    }
    if (n < 10) this.connect(m, a, b)
    else for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      this.face(m, [a[i], a[j], b[j], b[i]], false, [normals[i], normals[j], normals[j], normals[i]])
    }
    if(!fillet){
      this.face(m, a.reverse())
      this.face(m, b)
    }
  }

  pipe(m, from, to, r, n = 8) {
    if (n >= 8) n = this.segments(n, r)
    const axis = new THREE.Vector3().fromArray(to).sub(new THREE.Vector3().fromArray(from)).normalize()
    const side = Math.abs(axis.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)
    side.cross(axis).normalize()
    const up = new THREE.Vector3().crossVectors(axis, side)
    const a = [], b = [], ns=[]
    for (let i = 0; i < n; i++) {
      const u = Math.cos(i * Math.PI * 2 / n) * r, v = Math.sin(i * Math.PI * 2 / n) * r
      const offset = side.clone().multiplyScalar(u).addScaledVector(up, v)
      if(n>=8)ns.push(offset.clone().normalize().toArray())
      a.push(offset.clone().add(new THREE.Vector3().fromArray(from)).toArray())
      b.push(offset.add(new THREE.Vector3().fromArray(to)).toArray())
    }
    if(n<8)this.connect(m,a,b)
    else for(let i=0;i<n;i++){
      const j=(i+1)%n
      this.face(m,[a[i],a[j],b[j],b[i]],false,[ns[i],ns[j],ns[j],ns[i]])
    }
    this.face(m, a.reverse())
    this.face(m, b)
  }

  duct(m, points, r, n = 10) {
    const path = points.map(point => new THREE.Vector3().fromArray(point))
    const axes=[], centers=[], transport=new THREE.Quaternion()
    let radius=r
    const section=(point,tangent)=>{centers.push(point);axes.push(tangent)}
    const direction=(a,b)=>b.clone().sub(a).normalize()
    section(path[0],direction(path[0],path[1]))
    // Fillet each hose bend with a true circular centreline. The radius of
    // the inside skin must stay positive, even on short hydraulic jumpers.
    for(let i=1;i+1<path.length;i++){
      const a=path[i-1],p=path[i],b=path[i+1]
      const start=direction(a,p),end=direction(p,b)
      const angle=start.angleTo(end)
      if(angle<.035){section(p,end);continue}
      const axis=new THREE.Vector3().crossVectors(start,end).normalize()
      const turn=Math.tan(angle*.5)
      const cut=Math.min(1.76*r*turn,.46*Math.min(a.distanceTo(p),p.distanceTo(b)))
      const bend=cut/turn
      radius=Math.min(radius,bend*.88)
      const radial=new THREE.Vector3().crossVectors(start,axis).multiplyScalar(bend)
      const center=p.clone().addScaledVector(start,-cut).sub(radial)
      const steps=this.segments(Math.ceil(angle/(this.detail===2?.525:.67)),bend+radius,angle)
      for(let j=0;j<=steps;j++){
        transport.setFromAxisAngle(axis,angle*j/steps)
        section(radial.clone().applyQuaternion(transport).add(center),start.clone().applyQuaternion(transport))
      }
    }
    section(path.at(-1),direction(path.at(-2),path.at(-1)))
    n = this.segments(n, radius)
    const braided=m===rubber
    const pitch=2*Math.PI*radius/n/3.3
    let side=new THREE.Vector3(0,1,0),last,prev,run=0
    if(Math.abs(side.dot(axes[0]))>.98)side.set(1,0,0)
    side.addScaledVector(axes[0],-side.dot(axes[0])).normalize()
    for(let i=0;i<centers.length;i++){
      const dir=axes[i]
      if(i)side.applyQuaternion(transport.setFromUnitVectors(axes[i-1],dir))
      const up=dir.clone().cross(side).normalize()
      const ring = [], normals = []
      for (let j = 0; j < n; j++) {
        const a = j * Math.PI * 2 / n
        const norm = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))
        normals.push(norm.toArray())
        ring.push(centers[i].clone().addScaledVector(norm,radius).toArray())
      }
      if (!last) this.face(m, ring.slice().reverse())
      else {
        const length=centers[i].distanceTo(centers[i-1])/3.3
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n
          const start=this.uvs.length
          this.face(m, [last[j], last[k], ring[k], ring[j]], false, [prev[j], prev[k], normals[k], normals[j]])
          if (braided && this.uvs.length===start+8) {
            for(let q=0;q<4;q++){
              this.uvs[start+q*2]=(j+(q===1||q===2?1:0))*pitch
              this.uvs[start+q*2+1]=run+(q>=2?length:0)
              this.surface[(start+q*2)*2+2]=127
            }
          }
        }
        run+=length
      }
      last = ring
      prev = normals
    }
    this.face(m, last)
  }

  repaint(pigment) {
    const result = pigment.clone()
    const changes = this.patches
    for (let i = 0; i < changes.length; i += 5) {
      for (let p = changes[i]; p < changes[i+1]; p += 4) {
        result.array[p] = changes[i+2]
        result.array[p+1] = changes[i+3]
        result.array[p+2] = changes[i+4]
      }
    }
    return result
  }

  bake() {
    const attr = (array, n, norm = false) => new THREE.BufferAttribute(array, n, norm)
    const attributes = {
      position: attr(new Float32Array(this.positions), 3),
      normal: attr(new Float32Array(this.normals), 3),
      pigment: attr(new Uint8Array(this.pigments), 4, true),
      surface: attr(new Uint8Array(this.surface), 4, true),
      edgeDistance: attr(new Uint8Array(this.edges), 4, true),
      uv: attr(new Float32Array(this.uvs), 2),
      skinIndex: attr(new Uint8Array(this.joints), 4),
      skinWeight: attr(new Uint8Array(this.weights), 4, true),
    }
    const [a, b, c] = this.indices
    const end = [a.length, a.length + b.length, a.length + b.length + c.length]
    const Type = attributes.position.count >= 65536 ? Uint32Array : Uint16Array
    return { attributes, index: attr(new Type(a.concat(b, c)), 1), end, bones: this.bones }
  }
}
