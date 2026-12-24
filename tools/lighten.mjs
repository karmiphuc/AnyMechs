// How many triangles a walker needs at each distance.
//   npm run lighten -- Rampart [--distances 40,80,160,320]
import { parseArgs } from 'node:util'
import { buildWalker, findWalker } from '../src/workshop.js'
import { lighten, pixelError, ready } from '../skills/anymechs-performance/scripts/lighten.js'

export async function lightSteps(name, distances) {
  await ready
  const { model, rig } = buildWalker(findWalker(name))
  try {
    const { position, normal, pigment, surface, skinIndex } = model.attributes
    // The levels build on each other. The middle one is what a walker shows past close range.
    const index = model.index.array.slice(0, model.end[1])
    const steps = distances.map(d => ({ error: pixelError(d) / model.scale }))
    const lists = lighten({ position, normal, color: pigment, index, steps, part: i => skinIndex.getX(i) * 256 + Math.round(surface.getW(i) * 255) })
    return { full: index.length / 3, corners: position.count, lists }
  } finally {
    rig.dispose()
  }
}

if (import.meta.main) {
  const { positionals: [name = 'Rampart'], values } = parseArgs({ allowPositionals: true, options: { distances: { type: 'string', default: '40,80,160,320' } } })
  const distances = values.distances.split(',').map(Number)
  const { full, lists } = await lightSteps(name, distances)
  console.log(name + ', middle level: ' + full + ' triangles')
  console.table(lists.map((l, i) => ({ 'from m': distances[i], triangles: l.length / 3, share: Math.round(l.length / 3 / full * 100) + '%' })))
}
