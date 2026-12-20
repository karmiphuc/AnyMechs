import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { BufferGeometry, BufferAttribute, Mesh, Vector3 } from 'three/webgpu'
import { readPack } from '../skills/anymechs-stl/scripts/read-pack.mjs'

const root = resolve('results')
mkdirSync(root, { recursive:true })
const dir = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(root, 'print-'))
const win = resolve(process.env.ProgramFiles || '.', 'Blender Foundation/Blender 5.2/blender.exe')
const blender = process.env.BLENDER || (existsSync(win) ? win : 'blender')
const args = ['-b','--factory-startup','--disable-autoexec','--python-exit-code','1','--python',
  resolve('skills/anymechs-stl/scripts/stl_parts.py'),'--',join(dir,'hinge.stl')]
function run(cmd, params, code = 0) {
  const r = spawnSync(cmd, params, { encoding:'utf8' })
  if (r.error) throw r.error
  assert.equal(r.status, code, r.stderr + r.stdout)
  return r.stdout + r.stderr
}
run(process.execPath, ['examples/knuckle.mjs',dir])
const inventory = run(blender,args).split(/\r?\n/).filter(line => line.startsWith('{')).map(line => JSON.parse(line))
assert.equal(inventory.length,1,'Unexpected disconnected print shell')
assert(inventory[0].triangles > 140 && inventory[0].dropped === 0)
const file = join(dir,'hinge.mesh')
const bake = [...args,'--recipe',resolve('examples/knuckle.json'),'--out',file]
run(blender,bake)
const data = readFileSync(file)
assert.match(run(blender,bake,2), /new \.mesh output path/)
assert(data.equals(readFileSync(file)), 'Existing pack changed')
const { surface, blocks } = await readPack(data)
assert.deepEqual(surface,['ivory','slate'])
assert.deepEqual(blocks.map(b=>b.joint),['left','right'])
const limits = []
for (const [index,b] of blocks.entries()) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(b.positions,3))
  geometry.setAttribute('normal', new BufferAttribute(b.normals,3))
  geometry.setIndex(new BufferAttribute(b.near,1))
  const part = new Mesh(geometry)
  part.name = b.joint
  geometry.computeBoundingBox()
  limits.push(geometry.boundingBox)
  assert(b.paint.every(p => p === index))
  assert(b.far.length > 0 && b.far.length < b.near.length)
  let flatCorners = 0
  for (const ids of [b.near,b.far]) for (let i=0; i<ids.length; i+=3) {
    const [a,c,d] = Array.from(ids.subarray(i,i+3), j=>new Vector3().fromArray(b.positions,j*3))
    const normal = c.sub(a).cross(d.sub(a)).normalize()
    for (let k=0;k<3;k++) {
      const vertexNormal = new Vector3().fromArray(b.normals,3*ids[i+k]).normalize()
      assert(normal.dot(vertexNormal) > .50, 'Inverted winding')
      if (ids === b.near && normal.y > .99999) {
        flatCorners++
        assert(vertexNormal.y > .9999, 'Bevel normal bled across the plate')
      }
    }
  }
  assert(flatCorners > 100, 'Missing planar bearing face')
  part.position.x = index ? -2 : 2
  part.rotation.z = Math.PI / 4
  const pivot = part.localToWorld(new Vector3())
  assert(pivot.distanceTo(part.position) < 1e-6)
  geometry.dispose()
  part.material.dispose()
}
assert(Math.abs(limits[0].min.x + limits[1].max.x) < .001)
assert(Math.abs(limits[0].max.x + limits[1].min.x) < .001)
assert(Math.abs(limits[0].max.y - .12) < .001, 'Pivot or axis mismatch')
console.log(inventory[0].triangles, 'print triangles,', blocks[0].near.length/3, 'near,',
  blocks[0].far.length/3, 'far. Mirrored winding and exclusive output verified in',dir)
