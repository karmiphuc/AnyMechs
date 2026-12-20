# Writing a LayerStackV2 by hand (the full vocabulary)

Read this file before you write a custom layer (`{"layer": {...}}` in a plan) or change a recipe in depth. The schema
is `schemas/weathering_schema.py` (`LayerStackV2`). The engine is `sim/weathering_tex/`.

## How the engine thinks
- Every texture set is a 4K grid of texels. Each texel carries its baked mesh maps: world position, world normal,
  tangent frame, `ao` (30 cm), `ao_fine` (3 cm), `thickness`, `curvature_fine` and `curvature_broad` (signed, +convex
  and −concave), material/object IDs, and part tags.
- Layers run bottom → top per channel: `basecolor`, `roughness`, `metallic`, `height`, `ao`, `emissive` and `normal`.
- All noise and all material sampling happen in **3D world space**. As a result nothing seams at UV borders, and two
  identical parts (four legs, left/right arms) come out different. Never build looks in UV space.
- Height from the stack becomes normal detail (finite differences in world space along the tangent frame), combined
  with the baked bevel normal and the material normals by RNM. `height_normal_strength` scales it; 0.85 worked.

## Node types
```jsonc
{"kind": "fill", "name": "...", "material": MATERIAL, "channels": {CH: {"enabled": true, "opacity": 1, "blend": MODE}},
 "opacity": 1, "mask": [MASK_OP...], "filters": [HSL...],
 "sets": [...], "id_material": [...], "id_object": [...]}   // targets: empty = everywhere
{"kind": "folder", "name": "...", "layers": [...], "opacity": 1, "mask": [...], targets...}  // targets/mask/opacity pass to children
```
Channels left out of `channels` are applied with the defaults (enabled, Normal blend). Disable a channel you don't want
the layer to touch, e.g. `"normal": {"enabled": false}`. This matters: a dirt film shouldn't overwrite the metal's
normal or metallic.

### Blend modes
- basecolor/emissive: all 21 modes, `normal multiply screen overlay hard_light soft_light linear_light darken lighten
  color_burn linear_burn color_dodge linear_dodge subtract divide difference exclusion hue saturation color luminosity`.
- Scalar channels take the same modes except hue/saturation/color/luminosity, plus `add`.
- height: `normal` (lerp), `add` or `linear_dodge`.
- normal: `normal`, `rnm`, `udn` or `whiteout`.
- Basecolor blends in sRGB by default (`basecolor_space`), the way Painter does.

### MATERIAL
```jsonc
{"kind": "constant", "constants": {"basecolor": [r,g,b] /* sRGB 0-1 */, "roughness": 0.6, "metallic": 0, "height": -0.001 /* metres */}}
{"kind": "patina", "name": "rust_heavy", "tile_size_m": 0.8, "sharpness": 4,
 "projection": "triplanar" | "upright", "upright_top": false, "offset_m": [0,0,0],
 "height_scale_m": 0.002, "height_zero": 0.5, "constants": {"roughness": 0.85}}   // constants override maps per channel
{"kind": "uv_image", "path": "dir or file with {set}", "paths": {"basecolor": "...{set}..."}}   // UV-space images (e.g. original textures)
```
- `triplanar`: three world-axis projections blended by normal (`sharpness` is high = hard seams, 4 is about Painter
  hardness 0.5). Text and graphics come out mirrored or rotated on some faces.
- `upright`: side faces keep world +Z as image-up and are never mirrored, so text reads correctly from every side. Add
  `upright_top: true` to also project top-down so the pattern **wraps over the tops**. Kenneth wanted that: posters must
  not stop short of the top. Use upright for any graphics, logos, posters or stencils.
- Library materials keep their own `tile_size_m` and metalness `overrides` in `material.json`. PATINA often gets
  metalness wrong (it called painted steel metal and bare steel non-metal), so check and override.

### MASK_OP (evaluated top → bottom; the mask starts at 1; each op blends onto the running value)
```jsonc
{"kind": "generator", "generator": GEN, "blend": "multiply", "opacity": 1}
{"kind": "noise", "noise": NOISE, "blend": ...}
{"kind": "constant", "value": 0.4, "blend": "max"}
{"kind": "image", "path": "masks/{set}_paint.png"}          // UV-space painted/imported mask
{"kind": "levels", "low": 0.2, "high": 0.8, "out_black": 0, "out_white": 1, "gamma": 1}
{"kind": "smoothstep", "low": 0.5, "high": 0.55}            // the main way to get crisp chip/patch edges
{"kind": "threshold", "cutoff": 0.5}
{"kind": "invert"}
{"kind": "combine", "source": [MASK_OP...], "blend": "multiply"}   // sub-stack, then blend its result in
```
Without `blend` an op REPLACES the running value (Normal blend at its opacity). Mask blends: any scalar blend mode,
plus `add`, `min` and `max`.

### GEN (generators; every one returns 0–1, then low/high/contrast/invert apply)
| kind | reads | use |
|---|---|---|
| `edge_wear` | +curvature (`curvature`: `fine` / `broad` / `both`), `wear_level` 0–1, optional `breakup` NOISE | chips and worn edges. `broad` gives panel-rim-scale wear; `fine` alone only finds thin edge lines |
| `rim` | `rim_distance` bake, `width_m` (default 0.03), optional `breakup` NOISE | wear along open plate borders and sharp creases. Use `edge_wear.rim_weight` above zero to combine rim and curvature wear |
| `cavity_dirt` | −curvature × (1−ao_fine) | grime in seams and creases |
| `ao_dirt` | 1−ao | dirt in occluded areas |
| `dust_top` | max(n·axis, 0)^falloff × ao | dust and debris on upward faces (axis default +Z) |
| `light` | max(n·axis, 0)^falloff | sun fade or bleaching from a direction |
| `position_gradient` | world position along `axis`, normalised over the asset bbox | dirt low and clean high (use `invert`), ground splash |
| `thickness` | baked thickness (bright = thin) | wear on thin plates, light through thin parts |
| `drip_streaks` | NOISE stretched along −Z by `stretch` × a `source` sub-stack (where streaks start), `length_m` | rust and dirt running down from chips, seams and bolts. Keep the source TIGHT (edges/chips); a broad AO source smears everything |

### NOISE
`{"kind": "fbm|clouds|cellular|scratches|moisture|grunge", "scale_m": 0.5, "seed": 1, "octaves": 3, "lacunarity": 2,
"gain": 0.5, "contrast": 1, "low": 0, "high": 1, "feature": "f1|f2|spots", "direction": [x,y,z], "width": 0.035,
"stretch": 12}`
- `scale_m` is the feature size in metres. **Keep it at or above about 15 texels.** Below that it turns to static. At 4K
  over a set, a texel is roughly set_extent / 4096. Check `prepare_report.json` for px/m: scale_m ≥ 15 / (px per m).
- `grunge` (domain-warped fbm) is the workhorse for breakup; `cellular` makes spots/patches (looks fake as a main
  shape: v1's rust "cow spots"); `scratches` gives thin directional lines; `moisture` gives soft blotches.
- Change seeds between layers that share a noise so the patterns don't line up.

### HSL filter
`{"kind": "hsl", "hue": 0.0 /* turns */, "saturation": -0.5, "lightness": 0.18, "opacity": 1, "mask": [...]}`, applied
to the layer's result before it blends (fading, colour variation).

## Order that works (bottom → top)
1. Base materials per material ID (paint, metal, rubber, glass).
2. Roughness breakup.
3. Applied graphics (posters, decals, stencils), on Multiply when they should read as printed into or under the
   weathering.
4. Wear: chips, flaking, scratches, edge highlights.
5. Corrosion and runoff streaks.
6. Deposits: Multiply films, cavity grime, runoff dirt, ground splash, and dust last.

Everything above a graphic weathers it; everything below shows through Multiply.

## Weighted-sum masks (Painter mask builder)
Masks start at 1. Begin a weighted sum with `{"kind":"constant","value":0}` (blend normal), then add each term with `"blend":"add","opacity":w`. A first term at opacity < 1 mixes with white and floods (failure_log #18). Choose `levels`/`smoothstep` low/high from the percentiles of the `*_combined.png` previews for the coverage you want.
