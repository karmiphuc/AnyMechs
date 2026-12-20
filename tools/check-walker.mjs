import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { Vector3 } from 'three/webgpu'
import { frames } from '../src/catalog.js'
import { factions } from '../src/factions.js'
import { buildWalker, findWalker } from '../src/workshop.js'

export function checkWalker(index, preset) {
  const { name, rig, model, fit, frame, guns } = buildWalker(index, preset)
  try {
    assert.equal(factions.filter(f => f.roster.includes(index)).length, 1)
    assert.equal(fit.guns.length, 4)
    assert.deepEqual(frame.variants[0].guns, frame.stock)
    assert.equal(model.legs.length, model.cfg.tandem ? 4 : 2)
    assert.equal(model.arms.length, guns.length)
    assert(model.bones.length * 3 <= 143, 'Pose row overflow')
    const { position, normal, skinIndex } = model.attributes
    const { end, bones } = model
    assert(end[0] > 0 && end[0] < end[1] && end[1] < end[2] && end[2] <= 750000, 'Triangle budget')
    assert.equal(model.index.count, end[2])
    for (let i = 0; i < position.count; i++) {
      assert(skinIndex.getX(i) < bones.length, 'Unknown bone')
      assert(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)))
      assert(Number.isFinite(normal.getX(i) + normal.getY(i) + normal.getZ(i)))
    }
    const point = new Vector3()
    for (let t = 0; t < 90; t++) {
      const speed = t < 20 ? 0 : frame.speed * (t < 65 ? 1 : -.45)
      rig.root.position.z -= speed / 60
      rig.update(1 / 60, { speed, turn: .4, yaw: Math.sin(t / 12), pitch: .28 * Math.cos(t / 14),
        distance: t * 5, ground: (x, z) => .15 * Math.sin((x + z) / 4) })
      rig.root.updateMatrixWorld(true)
      for (const b of rig.root.children[0].skeleton.bones) assert(b.matrixWorld.elements.every(Number.isFinite))
      guns.forEach((gun, slot) => {
        if (t === 35) rig.fire(slot)
        const { tubes } = model.arms[slot]
        if (['missile', 'rocket'].includes(gun.kind)) assert.equal(tubes?.length, gun.count)
        const count = tubes?.length || gun.emitters || 1
        const outlets = new Set()
        for (let j = 0; j < count; j++) {
          rig.muzzle(slot, j, point)
          assert(Number.isFinite(point.lengthSq()))
          outlets.add(point.toArray().map(n => n.toFixed(4)).join(','))
        }
        assert.equal(outlets.size, count, 'Coincident muzzle outlets')
      })
    }
    return { name, fit: fit.name, triangles: end[2] / 3, bones: bones.length, legs: model.legs.length }
  } finally {
    rig.dispose()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = process.argv.slice(2).join(' ') || 'Rampart'
  const rows = input === 'all' ? frames : [frames[findWalker(input)]]
  console.table(rows.flatMap(f => f.variants.map(v => checkWalker(f.index, v.name))))
}
