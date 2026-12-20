// Rebuild the neutral, stock, close-range pose for the Bruiser game-mode audit.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Matrix3, Vector3 } from 'three/webgpu'
import { frames, arsenal } from '../src/catalog.js'
import { createRig, CHASSIS_NAMES } from '../src/rig.js'

const skill = resolve('companions/anymachine-hero/scripts/geometry_audit.py')
const windows = resolve(process.env.ProgramFiles || '.', 'Blender Foundation/Blender 5.2/blender.exe')
const blender = process.env.BLENDER || (existsSync(windows) ? windows : 'blender')
const index = Number(process.argv[2] || 12)
const f = frames[index],
  density = Number(process.argv[3] || 101)
if (!existsSync(skill)) throw new Error('Run from the root of the AnyMechs checkout.')
if (!f || !Number.isFinite(density) || density <= 0)
  throw new Error('Provide a chassis index from 0 to ' + (frames.length - 1) + ' and a positive pixel density.')
const base = resolve('results', 'audit', CHASSIS_NAMES[index])
mkdirSync(resolve('results', 'audit'), { recursive: true })
const rig = createRig(
  index,
  0,
  f.stock.map((id) => arsenal[id]),
  index + 1
)
rig.root.updateMatrixWorld(true)
const mesh = rig.root.children[0],
  geometry = mesh.geometry
const { position, normal, skinIndex, pigment } = geometry.attributes
const { bones, boneInverses } = mesh.skeleton
const poses = bones.map((b, i) => b.matrixWorld.clone().multiply(boneInverses[i]))
const basis = poses.map((m) => new Matrix3().getNormalMatrix(m))
const parts = bones.map((b, i) => ({ name: String(i).padStart(2, '0') + ' ' + b.name, data: [] }))
const xyz = new Vector3(),
  color = new Vector3()
for (const j of geometry.index.array) {
  const id = skinIndex.getX(j),
    part = parts[id].data
  xyz.fromBufferAttribute(position, j).applyMatrix4(poses[id])
  part.push(xyz.x, -xyz.z, xyz.y)
  xyz.fromBufferAttribute(normal, j).applyNormalMatrix(basis[id])
  part.push(xyz.x, -xyz.z, xyz.y)
  color.fromBufferAttribute(pigment, j)
  part.push(color.x ** 2, color.y ** 2, color.z ** 2)
}
writeFileSync(base + '.json', JSON.stringify(parts.map((p) => [p.name, p.data.length / 9])))
writeFileSync(base + '.bin', Buffer.concat(parts.map((p) => Buffer.from(new Float32Array(p.data).buffer))))
rig.dispose()
function run(args) {
  const result = spawnSync(blender, ['--background', '--factory-startup', '--disable-autoexec', ...args], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
run(['--python-exit-code', '1', '--python', resolve('tools/audit.py'), '--', base])
run([
  base + '.blend',
  '--python-exit-code',
  '1',
  '--python',
  skill,
  '--',
  '--mode',
  'game',
  '--px-per-m',
  String(density),
  '--budget',
  '250000',
  '--top',
  '8',
  '--json',
  base + '-' + density + '.json',
  '--strict',
])
