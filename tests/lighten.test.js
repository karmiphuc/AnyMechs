import test from 'node:test'
import assert from 'node:assert/strict'
import { lightSteps } from '../tools/lighten.mjs'
import { pixelError } from '../skills/anymechs-performance/scripts/lighten.js'

test('lighter shapes shrink with distance and use only corners of the model', async () => {
  const { full, corners, lists } = await lightSteps('Rampart', [40, 80, 160])
  let before = full * 3
  for (const list of lists) {
    assert.equal(list.length % 3, 0)
    assert(list.length && list.length < before)
    assert(list.every(i => i < corners))
    before = list.length
  }
  assert(lists.at(-1).length < full * 3 * .3)
})

test('one pixel of error grows with distance and shrinks with resolution', () => {
  assert(Math.abs(pixelError(100) - .0824) < .001)
  assert.equal(pixelError(200), pixelError(100) * 2)
  assert.equal(pixelError(100, { height: 2160 }), pixelError(100) / 2)
})
