import { Color } from 'three/webgpu'
import { colors } from '../factions.js'

// Neutral index 0 keeps steel, lights, rubber and glass at their baked values.
// Slots 6-9 address replaceable panels and housings. Slots 10-12 select
// the second, third and fourth bars on each formation insignia.
export const baseColors = [colors[0][3], colors[1][1]]
export const badge = { field: 0x19232f, ink: 0xdedac6 }
export const COATS = 13

export function coatId(material, bone) {
  if (material !== 1 || !bone) return material || 0
  if (bone.name === 'femur') return 6
  if (bone.name === 'tibia') return 7
  if (bone.name.startsWith('trunnion-') || bone.name.startsWith('slide-')) return 8 + Number(bone.name.at(-1)) % 2
  return material
}

// The same linear paint ratios feed the pose atlas and the four full rigs.
// Baked soil, bevel highlights and component-specific wear survive repainting.
export function writeCoats(data, offset, livery) {
  if (!livery) {
    data.fill(1, offset, offset + COATS * 4)
    for (let i = 0; i < COATS; i++) data[offset + i * 4 + 3] = 0
    return
  }
  const { team, wing, swatches, pattern, wear } = livery
  const from = new Color(), to = new Color()
  const replacements = [pattern & 1 ? 1 : 0, pattern & 2 ? 1 : 0, pattern & 4 ? 1 : 0, pattern & 4 ? 0 : 1]
  data.fill(1, offset, offset + 3)
  data[offset + 3] = wear
  for (let i = 1; i < COATS; i++) {
    if (i >= 10) {
      from.setHex(badge.ink)
      to.setHex(wing >= i - 9 ? badge.ink : badge.field)
    } else {
      from.setHex(baseColors[team][i <= 5 ? i - 1 : 0])
      to.setHex(swatches[i <= 5 ? i - 1 : replacements[i - 6]])
    }
    const k = offset + i * 4
    data[k] = to.r / from.r
    data[k + 1] = to.g / from.g
    data[k + 2] = to.b / from.b
    data[k + 3] = wear
  }
}

// A severed arm copies only its own vertices from the shared fleet model.
export function paintVertices(pixels, masks, livery, indices, count = pixels.length / 4) {
  const ratios = new Float32Array(COATS * 4)
  writeCoats(ratios, 0, livery)
  for (let i = 0; i < ratios.length; i++) ratios[i] = Math.sqrt(ratios[i])
  for (let i = 0; i < count; i++) {
    const p = masks[(indices ? indices[i] : i) * 4 + 1] * 4
    if (!p) continue
    for (let channel = 0; channel < 3; channel++) {
      const k = i * 4 + channel
      pixels[k] = Math.min(255, Math.round(pixels[k] * ratios[p + channel]))
    }
  }
}

export function repaintRig(model, livery) {
  if (!livery) return model
  const pigment = model.attributes.pigment.clone()
  paintVertices(pigment.array, model.attributes.skinIndex.array, livery)
  return { ...model, wear: livery.wear, attributes: { ...model.attributes, pigment } }
}
