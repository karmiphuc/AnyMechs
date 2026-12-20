export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
export const sub = (a, b) => add(a, b, -1)
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const unit = a => {
  const d = Math.hypot(...a) || 1
  return [a[0] / d, a[1] / d, a[2] / d]
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const between = (a, b, t) => add(a, sub(b, a), t)

function slice(points, axis, cut, direction) {
  const result = []
  if (points.length === 0) return result
  let a = points.at(-1), u = (dot(a, axis) - cut) * direction
  for (const b of points) {
    const v = (dot(b, axis) - cut) * direction
    if ((u < 0) !== (v < 0)) result.push(between(a, b, u / (u - v)))
    if (v >= 0) result.push(b)
    a = b
    u = v
  }
  return result
}

export function fastener(f, p, center, normal, r) {
  const u = unit(cross(Math.abs(normal[1]) < .94 ? [0, 1, 0] : [0, 0, -1], normal))
  const v = cross(normal, u)
  const a = [], b = [], socket = []
  for (let i = 0; i < 6; i++) {
    const t = i * Math.PI / 3
    const d = add(add([0,0,0], u, Math.cos(t)), v, Math.sin(t))
    a.push(add(add(center, normal, .004), d, r * 1.45))
    b.push(add(add(center, normal, .023), d, r * .872))
    socket.push(add(add(center, normal, .026), d, r * .415))
  }
  f.connect(p.slate, a, b)
  f.face(p.zinc, b)
  f.face(p.grease, socket)
}

// Polar star or rising flame, then one to four slashes for the formation.
// The two stencils share the same die so a single rig can serve either side.
export function insignia(f, p, center, normal, width) {
  const across = unit(cross(Math.abs(normal[1]) < .954 ? [0,1,0] : [0,0,-1], normal))
  const up = cross(normal, across)
  const stamp = (ink, offset, outline, side = 1) => {
    const base = add(center, normal, offset)
    const face = outline.map(([u,v]) => add(add(base,across,u*width*side),up,v*width))
    f.face(ink, side > 0 ? face : face.reverse())
  }
  stamp(p.field,.016,[[-.477,-.287],[-.317,-.5],[.317,-.5],[.477,-.287],[.477,.324],[.316,.5],[-.316,.5],[-.477,.324]])
  stamp(p.needle,.021,[[0,-.229],[.078,.089],[0,.424],[-.078,.089]])
  for (const side of [-1,1]) {
    stamp(p.star,.021,[[.092,.089],[.122,.017],[.42,.089],[.122,.162]],side)
    stamp(p.fire,.022,[[.111,-.036],[.378,-.187],[.284,-.049],[.136,.011]],side)
    stamp(p.fire,.022,[[.129,.209],[.325,.167],[.194,.336],[.086,.36]],side)
  }
  for (let i=0;i<4;i++) {
    const x = -.286 + i * .138
    stamp(p['bar'+(i+1)],.021,[[x,-.395],[x+.091,-.395],[x+.151,-.279],[x+.06,-.279]])
  }
}

// Place the decal inside the largest triangular facet of the actual plate.
// This keeps ink coplanar with the surface even across sharply folded armor.
function stencil(f, p, cap, variant) {
  let best = 0, center, normal
  for (let i = 2; i < cap.length; i++) {
    const a = cap[0], b = cap[i - 1], c = cap[i]
    const ca = sub(c, a), ba = sub(b, a), cb = sub(c, b)
    const n = cross(ba, ca)
    const w = Math.hypot(...cb), u = Math.hypot(...ca), v = Math.hypot(...ba)
    const radius = Math.hypot(...n) / (w + u + v)
    if (radius <= best) continue
    best = radius
    center = add(add(a, ba, u / (w + u + v)), ca, v / (w + u + v))
    normal = unit(n)
  }
  if (best < 0.146) return
  if (f.coats && !f.crest && best > .31 && center[0] > 0 && center[2] < -.8 && normal[2] < -.27 && normal[1] > -.28) {
    insignia(f, p, center, normal, Math.min(.88, best * 1.43))
    f.crest = true
    return
  }
  const across = unit(cross(Math.abs(normal[1]) < .954 ? [0,1,0] : [0,0,-1], normal))
  const up = cross(normal, across)
  const width = Math.min(.729, best * 1.863)
  const origin = add(center, normal, .017)
  const at = (a, b) => add(add(origin, across, a * width), up, b * width)
  const rect = (x, y, w, h, ink = p.stripe) => f.face(ink, [at(x,y),at(x+w,y),at(x+w,y+h),at(x,y+h)])
  if (variant % 3 === 0) {
    f.face(p.amber, [at(-.442,-.17),at(-.069,-.17),at(-.259,.167)])
    rect(-.01,.051,.346,.047)
    rect(-.01,-.01,.289,.022)
    rect(-.01,-.067,.366,.023)
    rect(-.01,-.119,.238,.022)
  } else if (variant % 3 === 1) {
    for (const s of [-1,1]) {
      const cmd = [[0,.116],[.079,.116],[.279,-.168],[.166,-.168]].map(([x,y]) => at(x * s,-y))
      f.face(p.stripe, s < 0 ? cmd.reverse() : cmd)
      rect(s < 0 ? -.427 : .276,.089,.141,.052)
    }
    rect(-.153,-.232,.318,.028)
  } else {
    let x = -.453
    for (const w of [4,2,1,3,1,1,2,3,2,1,1,4]) {
      rect(x,.018,w*.023,.129)
      x += (w + 1.146) * .023
    }
    rect(-.453,-.071,.804,.036)
    rect(-.453,-.142,.419,.024)
    rect(.184,-.142,.196,.024)
  }
}

// Fit a slightly crowned laminate inside a raised frame and a rubber seal.
// One continuous normal field carries the sky reflection across the pane.
function glazing(f,p,cap,n){
  const [a,b,c,d]=cap
  const trimU=Math.min(.12,.052/Math.hypot(...sub(b,a)))
  const trimV=Math.min(.12,.052/Math.hypot(...sub(d,a)))
  const at=(u,v,z)=>add(between(between(a,b,u),between(d,c,u),v),n,z)
  const corners=(t,z)=>{
    const u=trimU*t,v=trimV*t
    return [at(u,v,z),at(1-u,v,z),at(1-u,1-v,z),at(u,1-v,z)]
  }
  const frame=corners(.31,.019),seal=corners(.61,.019),seat=corners(1,.004)
  f.connect(p.steel,cap,frame,true)
  f.connect(p.slate,frame,seal)
  f.connect(p.rubber,seal,seat)
  const [v0,v1,v2,v3]=seat
  const h=Math.min(.039,.071*Math.min(Math.hypot(...sub(v1,v0)),Math.hypot(...sub(v3,v0))))
  const knot=(u,v)=>{
    const top=between(v0,v1,u),bottom=between(v3,v2,u)
    const sag=16*h*u*(1-u)*v*(1-v)
    const du=add(between(sub(v1,v0),sub(v2,v3),v),n,16*h*(1-2*u)*v*(1-v))
    const dv=add(sub(bottom,top),n,16*h*u*(1-u)*(1-2*v))
    return {point:add(between(top,bottom,v),n,sag),normal:unit(cross(du,dv))}
  }
  const steps=10
  let row
  for(let j=0;j<=steps;j++){
    const prev=row
    row=Array.from({length:steps+1},(_,i)=>knot(i/steps,j/steps))
    if (j===0) continue
    for(let i=1;i<=steps;i++){
      const quad=[prev[i-1],prev[i],row[i],row[i-1]]
      f.face(p.glass,quad.map(k=>k.point),false,quad.map(k=>k.normal))
    }
  }
}

// Folded ballistic plate. Keep the cut line and paint on each triangle of a
// warped shield so diagonal markings follow bends without floating above it.
export function shield(f, p, m, corners, out, depth = 0.12, band, bolts = true) {
  const detail = f.detail
  // The first three vertices can be on the small return at the rim.
  // Use the area of the whole plate to select the outer skin.
  let n = unit(corners.reduce((sum,a,i)=>add(sum,cross(a,corners[(i+1)%corners.length])),[0,0,0]))
  if (dot(n, out) < 0) {
    corners = corners.slice().reverse()
    n = n.map(x=>-x)
  }
  const mid = corners.reduce((v, a) => add(v, a, 1 / corners.length), [0, 0, 0])
  const inset = Math.min(0.061, depth * 0.436)
  const lip = corners.map(a => add(a, n, depth - inset * 0.63))
  const cap = corners.map(a => add(add(a, n, depth), unit(sub(mid, a)), inset))
  f.face(p.dark, corners.slice().reverse())
  const pane=m===p.glass&&cap.length===4
  f.connect(pane?p.dark:m, corners, lip)
  f.connect(pane?p.slate:m, lip, cap, true)
  if(pane)glazing(f,p,cap,n)
  else f.face(m, cap)
  if (band) {
    const [axis, low, high, pigment = p.amber] = band
    for (let j = 2; j < cap.length; j++) {
      const tri = [cap[0], cap[j - 1], cap[j]]
      const decal = slice(slice(tri, axis, low, 1), axis, high, -1)
      if (decal.length > 2) f.face(pigment, decal.map(v => add(v, n, 0.011)))
    }
  }
  if (bolts) {
    f.detail = 2
    for (let i = 0; i < cap.length; i++) {
      const a = cap[i], b = cap[(i + 1) % cap.length]
      const dist = Math.hypot(...sub(a, b))
      if (dist < 0.36) continue
      const u = unit(sub(b, a))
      const third=cap[i===0?2:i===cap.length-1?cap.length-2:0]
      const faceN=unit(cross(u,sub(third,a)))
      const v=unit(cross(faceN,u))
      const width=dot(sub(third,a),v)
      if(width<.098)continue
      const count = Math.min(5, Math.ceil(dist / 0.861))
      for (let k = 0; k < count; k++) {
        const t = (k + .238) / count
        const at = between(between(a,b,t),third,Math.min(.061/width,.29))
        fastener(f, p, at, faceN, 0.031 + 0.009 * (i % 2))
      }
    }
    const metal = m === p.ivory || m === p.gray || m === p.camo
    if (metal) stencil(f, p, cap, Math.floor(17 * Math.abs(mid[0] + mid[1] + mid[2])))
  }
  f.detail = detail
}

// Spin a lathed surface from radius/axial-distance pairs. The profile can
// return inward to leave a deep open exhaust throat or a recessed lens.
export function revolve(f, center, axis, profile, n = 36) {
  n = f.segments(n, Math.max(...profile.map(row => row[0])))
  const w = unit(axis)
  const u = unit(cross(Math.abs(w[1]) < 0.94 ? [0, 1, 0] : [1, 0, 0], w))
  const v = cross(w, u)
  const radial = a => add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], v, Math.sin(a))
  const point = (r, z, a) => add(add(center, w, z), radial(a), r)
  const dirs = Array.from({ length: n }, (_, j) => radial(j * Math.PI * 2 / n))
  let prev
  for (let i = 0; i < profile.length; i++) {
    const [r, z, mat] = profile[i]
    const origin = add(center, w, z)
    const ring = dirs.map(d => add(origin, d, r))
    if (prev) {
      const dz = z - profile[i - 1][1], dr = r - profile[i - 1][0]
      const normal = dirs.map(d => unit(add(add([0, 0, 0], d, dz), w, -dr)))
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n
        f.face(mat, [prev[j], prev[k], ring[k], ring[j]], false, [normal[j], normal[k], normal[k], normal[j]])
      }
    }
    prev = ring
  }
  point.ring = (r, z) => dirs.map(d => add(add(center, w, z), d, r))
  return point
}

// Castings are drafted square to the spindle. Cant them around their
// attachment pin after machining, leaving the bone free to pitch in combat.
export function cant(f, pitch, roll, draw, offset=[0,0,0], yaw=0) {
  const first = f.positions.length
  const a = Math.cos(pitch), b = Math.sin(pitch), c = Math.cos(roll), d = Math.sin(roll)
  const u = Math.cos(yaw), v = Math.sin(yaw)
  draw()
  const rotate = ([i,y,j]) => {
    const x=i*u+j*v, z=j*u-i*v, h=y*a-z*b
    return [x*c-h*d,x*d+h*c,y*b+z*a]
  }
  for (const data of [f.positions,f.normals]) {
    const o = data === f.positions ? f.origin : [0,0,0]
    const target = data === f.positions ? add(o,offset) : o
    for (let j=first;j<data.length;j+=3) {
      const [x,y,z] = rotate([data[j]-o[0],data[j+1]-o[1],data[j+2]-o[2]])
      data[j] = x+target[0]
      data[j+1] = y+target[1]
      data[j+2] = z+target[2]
    }
  }
  return rotate
}
