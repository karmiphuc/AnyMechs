import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, readdirSync, mkdirSync, mkdtempSync } from 'node:fs'
import { Vector3, Box3 } from 'three/webgpu'
import { readPack } from '../skills/anymechs-stl/scripts/read-pack.mjs'
import { withPage } from '../tools/browser.mjs'
import { execFileSync } from 'node:child_process'
import { buildWalker } from '../src/workshop.js'
import { planViews } from '../src/cameras.js'

mkdirSync('results',{ recursive:true })
const dir = mkdtempSync('results/comparison-').replaceAll('\\', '/') + '/'
const run = (...args) => execFileSync(process.execPath,args,{ stdio:'inherit' })
const walker = buildWalker('Rampart')
const plan = planViews(walker)
walker.rig.dispose()
for (const v of plan.views.slice(1,3)) {
  plan.views.push({ ...v, name:v.name+'-offset', yaw:v.yaw*.85, pitch:10, span:v.span*1.15 })
}
plan.views.push({ ...plan.views[10], name:'cradle-under', yaw:-114, pitch:-19 })
writeFileSync(dir+'expanded.json', JSON.stringify(plan,null,2)+'\n')
run('tests/print.blender.mjs',dir+'hinge')
for (const [folder,fit] of [['r01-stock','RMP-1'],['r01-refit','RMP-B']]) {
  run('tools/review.mjs','Rampart',dir+folder,'--fit',fit,'--cameras',dir+'expanded.json')
}
const load = p=>readFileSync(dir+p)
const save = (p,data)=>writeFileSync(dir+p,data,{flag:'wx'})
const read = p=>JSON.parse(load(p))
const {surface,blocks} = await readPack(load('hinge/hinge.mesh'))
assert.deepEqual(surface,['ivory','slate'])
assert.deepEqual(blocks.map(b=>b.joint),['left','right'])
const positions = []
const plate = blocks.map((b,n)=>{
  const p = i=>new Vector3().fromArray(b.positions,i*3)
  assert(b.paint.every(i=>i===n))
  const levels = {}
  for (const level of ['near','far']) {
    const indices = b[level], box = new Box3(), edge = new Map()
    let minDot = 1, volume = 0, radius = Infinity
    const key = v=>v.toArray().join(',')
    const verts = new Set()
    for (let i=0;i<indices.length;i+=3){
      const ids = Array.from(indices.subarray(i,i+3))
      const [a,c,d] = ids.map(p)
      const normal = c.clone().sub(a).cross(d.clone().sub(a)).normalize()
      volume += a.dot(c.clone().cross(d)) / 6
      for (let j=0;j<3;j++) {
        const point=p(ids[j]), next=p(ids[(j+1)%3])
        minDot = Math.min(minDot,normal.dot(new Vector3().fromArray(b.normals,ids[j]*3)))
        radius = Math.min(radius,Math.hypot(point.x,point.z))
        box.expandByPoint(point)
        const k = [key(point),key(next)].sort().join('/')
        edge.set(k,(edge.get(k)||0)+1)
        if(n) point.x*=-1
        verts.add(key(point))
      }
    }
    assert(minDot>.5 && volume>0)
    const badEdges = [...edge.values()].filter(c=>c!==2).length
    assert.equal(badEdges,0)
    levels[level]={triangles:indices.length/3,box,minDot,volume,radius,badEdges}
    if (level==='near') positions.push([...verts].sort())
  }
  return {joint:b.joint,paint:surface[n],levels}
})
assert.deepEqual(...positions)
const rigs = ['r01-stock','r01-refit'].map(folder=>{
  const [clay,paint] = ['clay','paint'].map(phase=>{
    assert.equal(readdirSync(dir+folder+'/'+phase).filter(s=>s.endsWith('.png')).length,21)
    return read(folder+'/'+phase+'/rig.json')
  })
  assert.deepEqual({...clay,phase:'paint'},paint)
  return clay
})
assert.equal(rigs[0].cameraId,rigs[1].cameraId)
assert.deepEqual(rigs[0].coat,rigs[1].coat)
assert.equal(rigs[0].geometry[4],rigs[1].geometry[4])
console.log("Winding, volume, closure and mirrored vertices match.")
console.log('Both phases match on camera, mesh, pose, hardware and livery per fit. Both fits share pose, camera and livery.')
save('evidence.json',JSON.stringify({plate,rigs,assertions:'Both paint passes equal clay except phase. Same camera, pose and livery across variants. Near vertex sets coincide after reversing mirror.'},null,2))
await withPage('examples/compare.html',async page=>{
  await page.waitForFunction(()=>!!window.drawSheets)
  const sheets = await page.evaluate(base=>window.drawSheets(base),'/'+dir)
  for(const [file,uri] of Object.entries(sheets)) save(file,Buffer.from(uri.split(',')[1],'base64'))
})
console.log('View the three comparison sheets in', dir)
