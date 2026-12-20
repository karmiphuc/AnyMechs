// The standalone HTML carries an asset table. Normal builds stream from the site.
const embedded = globalThis.document?.getElementById('embedded-assets')?.textContent
const assets = embedded ? JSON.parse(embedded) : null
export const assetURL = path => assets ? assets[path] : import.meta.env.BASE_URL + path

export const steelMaps = [
  'blue_metal_plate_diff_2k', 'blue_metal_plate_arm_2k', 'blue_metal_plate_nor_gl_2k',
  'rusty_metal_sheet_arm', 'rusty_metal_sheet_nor_gl', 'rusty_metal_sheet_Diffuse'
]
