import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { buildWalker } from '../src/workshop.js'
import { validatePlan } from '../src/cameras.js'
import { withPage } from './browser.mjs'

const { values, positionals: [chassis, folder, ...extra] } = parseArgs({
  allowPositionals: true, options: { fit: { type:'string' }, cameras: { type:'string' },
    phase: { type:'string', default:'both' } }
})
assert(chassis && folder && !extra.length && ['clay','paint','both'].includes(values.phase),
  'Usage: npm run review -- Rampart results/r01 [--fit RMP-B] [--cameras previous/cameras.json] [--phase clay|paint|both]')
const { index, name, fit, rig } = buildWalker(chassis, values.fit)
rig.dispose()
const phases = values.phase === 'both' ? ['clay','paint'] : [values.phase]
const file = resolve(folder, 'cameras.json')
const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
const write = (path, data) => writeFileSync(path, data, { flag: 'wx' })
const json = obj => JSON.stringify(obj, null, 2) + '\n'
const fingerprint = plan => createHash('sha256').update(JSON.stringify(plan)).digest('hex')
let locked = existsSync(file) ? read(file) : values.cameras ? read(values.cameras) : null
if (locked) validatePlan(locked, name)
if (values.cameras && existsSync(file)) assert.deepEqual(locked, read(values.cameras), 'Camera conflict')
for (const phase of phases) {
  assert(!existsSync(resolve(folder, phase)), 'Keep existing passes. Choose a fresh round folder.')
}
await withPage('tools/review.html', async page => {
  for (const phase of phases) {
    const otherDir = resolve(folder, phase === 'paint' ? 'clay' : 'paint')
    const other = existsSync(otherDir) ? read(resolve(otherDir, 'rig.json')) : null
    if (other) {
      assert.equal(other.fit, fit.name, 'Use a fresh round for a new fit')
      assert.equal(other.cameraId, fingerprint(locked), 'Camera file changed')
    }
    if (phase !== phases[0]) await page.reload()
    await page.waitForFunction(() => !!window.prepare)
    const { plan, ...meta } = await page.evaluate(input => window.prepare(input),
      { index, fit: fit.name, locked, phase })
    if (other) for (const key of ['name','geometry','guns','backend'])
      assert.deepEqual(meta[key], other[key], key + ' changed. Capture a new pair.')
    locked = plan
    mkdirSync(resolve(folder), { recursive: true })
    if (!existsSync(file)) write(file, json(plan))
    const dir = resolve(folder, phase)
    mkdirSync(dir)
    for (const [i,v] of [...plan.views, null].entries()) {
      const out = v ? String(i + 1).padStart(2,'0') + '-' + v.name + '.png' : 'sheet.jpg'
      const data = await page.evaluate(i => window.shoot(i), i)
      assert(data.startsWith(v ? 'data:image/png;base64,' : 'data:image/jpeg;base64,'))
      write(resolve(dir, out), Buffer.from(data.split(',')[1], 'base64'))
    }
    write(resolve(dir, 'rig.json'), json({ ...meta, cameraId: fingerprint(plan) }))
    console.log(name, fit.name, phase, meta.backend, plan.views.length, 'views in', dir)
  }
})
