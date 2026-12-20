export const factions = [
  {
    name: 'Frostline Compact',
    wings: ['Rime', 'Glacier', 'Gale', 'Northstar'],
    roster: [0, 3, 5, 7, 8, 10, 12, 14, 16, 18],
  },
  {
    name: 'Cinder Directorate',
    wings: ['Coal', 'Furnace', 'Ember', 'Crucible'],
    roster: [1, 2, 4, 6, 9, 11, 13, 15, 17, 19],
  },
]

export const colors = [
  [
    [0xb3c1c5, 0x476e82, 0x223a4b, 0xcfd8d5, 0x3384a2],
    [0xbfc3bf, 0x496585, 0x243959, 0xd8d9cf, 0x3162a2],
    [0x6e87a2, 0xb6c0c6, 0x23344c, 0xd3d1c5, 0x284777],
    [0xbfc5c3, 0x3d5678, 0x202d43, 0xd8d6cb, 0x2d63a7],
  ],
  [
    [0x332f30, 0x842732, 0x1b191d, 0x973438, 0xc43c2e],
    [0x822729, 0x282a31, 0x191b20, 0xb14336, 0xc94831],
    [0x9e372a, 0x362527, 0x1e191b, 0x562924, 0xd85830],
    [0x872b31, 0x202126, 0x101215, 0xa4342e, 0xdd613b],
  ],
]

// Independent paint lots keep refits stable and never consume the combat RNG.
function sample(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export function livery(team, wing, id, seed) {
  const lot = seed ^ Math.imul(4 * team + wing + 1, 0x9e3779b9)
  const unit = lot ^ Math.imul(id + 1, 0x27d4eb2d)
  const swatches = colors[team][wing].map((hex, i) => {
    const gain = 0.86 + sample(lot + i) * 0.13 + sample(unit + i) * 0.13
    const scale = (v) => Math.min(255, Math.round(v * gain))
    return (scale(hex >> 16) << 16) | (scale((hex >> 8) & 255) << 8) | scale(hex & 255)
  })
  return { team, wing, swatches, pattern: Math.floor(sample(unit + 9) * 8), wear: sample(unit + 10) }
}
