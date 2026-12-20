import { add, sub, unit, dot, cross, between } from './plating.js'

const gasket = [.012,.014,.014,0,.696,.046,0]
const primer = [.069,.067,.057,0,.518,.467,0]
const shim = [.134,.139,.137,0,.351,.831,0]
const parkerized = [.052,.056,.055,0,.39,.698,0]

// Intersect inset planes at every corner of a convex casting. Curved skins,
// little fins and acute corners are left intact.
function toolPath(points, normal) {
  const guides=[]
  const len=points.length
  let least=Infinity,area=0
  for(let i=0;i<len;i++){
    const a=points[i],b=points[(i+1)%len]
    if(Math.abs(dot(normal,sub(a,points[0])))>.008)return
    const edge=sub(b,a),length=Math.sqrt(dot(edge,edge))
    if(length<.118)return
    least=Math.min(length,least)
    guides.push(unit(cross(normal,edge)))
    area+=dot(normal,cross(sub(a,points[0]),sub(b,points[0])))*.5
  }
  if(area<.715)return
  const shifts=[]
  let width=Infinity
  for(let i=0;i<len;i++){
    const a=guides[(i+len-1)%len],b=guides[i]
    const cos=dot(a,b)
    if(cos<-.65||dot(cross(a,b),normal)<-.0001)return
    const k=1/(1+cos)
    shifts.push([(a[0]+b[0])*k,(a[1]+b[1])*k,(a[2]+b[2])*k])
    let depth=0
    for(const point of points)depth=Math.max(depth,dot(sub(point,points[i]),b))
    width=Math.min(width,depth)
  }
  if(width<.424)return
  const w=Math.min(.061,width*.088,least*.227)
  const ring=(fraction,level)=>points.map((p,i)=>add(add(p,shifts[i],fraction*w),normal,w*level))
  return {ring,guides,area,width,w}
}

// Dark compressible seal below the flush face, with a short rolled return.
// The plateau stays exactly on the original plane to preserve decals and mounts.
export function machinePanel(f,material,points,normal){
  const path=toolPath(points,normal)
  if(!path)return false
  const {ring,guides,area,width,w}=path
  const edge=ring(.19,-.25),seat=ring(.52,-.25),top=ring(1,0)
  f.cutting=true
  f.connect(parkerized,points,edge)
  f.connect(gasket,edge,seat)
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length
    const side=guides[i]
    const land=unit(add(normal,side,-1.26))
    const end=unit(add(normal,side,-.055))
    f.face(material,[seat[i],seat[j],top[j],top[i]],true,[land,land,end,end])
  }
  f.face(material,top)
  if(area>1.15&&width>.57){
    const detail=f.detail
    f.detail=2
    for(let i=0;i<top.length;i++){
      const a=top[i],b=top[(i+1)%top.length]
      const d=sub(b,a),len=Math.sqrt(dot(d,d))
      if(len<.67)continue
      const dir=unit(d),across=guides[i]
      const num=len>1.95?3:len>1?2:1
      const radius=Math.min(.033,w*.63)
      for(let k=0;k<num;k++){
        const t=(k+.27)/(num-.46)
        const origin=add(between(a,b,t),across,radius*1.95)
        // Flush captive heads. Paint on the pin witness stripe is separate
        // from the surrounding skin and follows the bolt's local axis.
        const socket=(m,r,h,n)=>{
          const polygon=[]
          for(let q=0;q<n;q++){
            const th=q*2*Math.PI/n
            polygon.push(add(add(add(origin,normal,h),dir,radius*r*Math.cos(th)),across,radius*r*Math.sin(th)))
          }
          f.face(m,polygon)
        }
        socket(gasket,1.16,.0035,8)
        socket(shim,.82,.007,8)
        socket(parkerized,.43,.011,6)
      }
      if(len>1.76&&i%2===0){
        const center=add(between(a,b,.389),across,.089)
        const outline=(m,l,r,t)=>{
          const pts=[[-l+r,-r],[l-r,-r],[l,0],[l-r,r],[-l+r,r],[-l,0]]
          f.face(m,pts.map(([x,y])=>add(add(add(center,dir,x),across,y),normal,t)))
        }
        outline(primer,.135,.048,.005)
        outline(gasket,.122,.035,.008)
        outline(parkerized,.082,.017,.012)
      }
    }
    f.detail=detail
  }
  f.cutting=false
  return true
}

// Perpendicular in-plane distances to the four real edges of a trapezoid.
export function edgePlanes(points,n) {
  const planes=[]
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length]
    const direction=unit(cross(n,sub(b,a)))
    planes.push([...direction,-dot(direction,a)])
  }
  return planes
}
