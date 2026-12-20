import { arsenal, frames } from './catalog.js'
import { factions, livery } from './factions.js'
import { CHASSIS_NAMES, createRig } from './rig.js'

export function findWalker(input) {
  const key = String(input).trim().toLowerCase()
  const i = /^\d+$/.test(key) ? Number(key) : CHASSIS_NAMES.findIndex(n => n.toLowerCase() === key)
  if (!frames[i]) throw new Error('Unknown chassis. Choose ' + CHASSIS_NAMES.join(', '))
  return i
}

export function buildWalker(input, code = 'stock', finish = {}) {
  const index = findWalker(input)
  const frame = frames[index]
  const fit = code === 'stock' ? frame.variants[0]
    : frame.variants.find(v => v.name.toUpperCase() === String(code).toUpperCase())
  if (!fit) throw new Error('Unknown fit. Choose ' + frame.variants.map(v => v.name).join(', '))
  const team = finish.team ?? factions.findIndex(f => f.roster.includes(index))
  const wing = finish.wing ?? 1
  if (!factions[team]?.wings[wing]) throw new Error('Unknown paint scheme')
  const guns = fit.guns.map(id => arsenal[id])
  const coat = livery(team, wing, index + 1, 1937)
  const rig = createRig(index, team, guns, index + 1, coat)
  return { index, name: CHASSIS_NAMES[index], frame, fit, guns, coat, rig, model: rig.arm(0).model }
}
