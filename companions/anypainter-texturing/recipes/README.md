# Recipe library

Each `*.json` is one layer or folder taken from `stilt_painted_worn_v6`, which Kenneth accepted on
2026-11-28. The fields are:

- `recipe`: the recipe name.
- `node`: the LayerStackV2 node, with its targets stripped.
- `reference_world_height_m`: 30 for every recipe here. The distances were tuned on the 30 m Stilt;
  `compose_stack.py` rescales them.

A folder recipe (no `__` in the name) brings all of its children. A `folder__child` recipe is a single
layer. Use it when you want only part of a group.

Patina material names refer to the shared library `materials/<name>/`. The available names are
`white_paint`, `dark_steel`, `bare_steel`, `rust_heavy`, `rust_fine`, `chipped_paint`, `grime` and `paper`.
Swap them per use with the plan's `materials` option, or generate new ones.

## Base paint (put these first)

| recipe | what it does |
|---|---|
| `source_base` | Original material maps in UV_Weather. Set the plan’s `source_tex` to the directory from `bake-source` (relative paths resolve from the working directory). Leaves height available for later layers. |
| `off_white_enamel_aged` | Ivory enamel base. Roughness about 0.52, not PATINA's mirror-gloss white. Faint damp/aged colour patches from moisture noise. |
| `dark_frame_enamel` | Charcoal painted-steel base, roughness 0.58, lighter mottled patches. Use for structural parts, frames and machinery. |
| `roughness_breakup` | Roughness-only matte grunge patches over every paint. Cheap realism; almost always include it. |

## Applied graphics

| recipe | what it does |
|---|---|
| `poster_collage` | A poster/graphics sheet (defaults to the plain `paper` material), on **Multiply at 71 %** over the paint. Upright projection that also wraps over the tops (`upright_top`), soft blend (sharpness 4, about Painter hardness 0.5). Tears at worn edges and grunge. Sun-faded with HSL (sat −0.5, light +0.18). Swap `paper` for your own decal or graphic sheet imported with `materials --import`. |

## Wear (paint failing)

| recipe | what it does |
|---|---|
| `shell_paint_wear` | Folder: chips through to dark steel along rims and sharp edges (broad + fine curvature), scattered impact chips, flaked rust patches, rust inside the chips, polished chip edges. For painted panels and shells. |
| `shell_paint_wear__chips_to_dark_steel` | Edge chips only: broad-curvature rims plus breakup. |
| `shell_paint_wear__impact_chips` | Scattered small chips, more on rims, tops and low areas. |
| `shell_paint_wear__flaked_patches` | Large flaked rust patches (grunge × edge/low-position, hard threshold). Strong; scale its opacity for light wear. |
| `shell_paint_wear__rust_in_chips` | Rust filling the chips. Use together with the chip layers. |
| `shell_paint_wear__polished_chip_edges` | A faint bright metal rim on chips (opacity 0.35). |
| `frame_wear` | Folder for dark structural parts: bright worn edge highlights (Painter "Edge Highlight" analogue), patchy rust in occluded and low areas, fine scratches, dark grime mottling. |
| `frame_wear__edge_highlights` / `__patchy_rust` / `__fine_scratches` / `__grime_mottling` | The four parts on their own. |

## Corrosion runoff (gravity streaks; visual, not simulated)

| recipe | what it does |
|---|---|
| `rust_runoff` | Folder: rust bleeding down from chips and seams (paint parts), thin rust tears below cavities (frame parts), heavy lower-leg corrosion (height-based). Kenneth turned rust down 30 % (`opacity_scale: 0.7` is baked into v6). |
| `rust_runoff__rust_bleed_from_chips_and_seams` | Streaks under chips and seams on painted panels. |
| `rust_runoff__frame_rust_tears` | Thin tears below cavities on dark metal. |
| `rust_runoff__lower_leg_corrosion` | Vertical corrosion that rises from the ground (position gradient). Drop it for assets that don't stand on the ground. |

## Deposits (dirt, dust; mostly Multiply films)

| recipe | what it does |
|---|---|
| `deposits` | Folder: washed dirt film from rims, sheltered/down-facing dirt film, general weathering tone, cavity and seam grime, dirt runoff streaks, ground-splash grime, dust on upward faces (Multiply, per Kenneth). |
| `deposits__washed_dirt_film` / `__sheltered_dirt_film` / `__general_weathering_tone` | Beige Multiply films. Together they give a warm sepia cast. For a cooler, whiter look, lower their opacity or tint them cooler. |
| `deposits__cavity_seam_grime` | Dark grime in concave seams (curvature + fine AO). Almost always include it. |
| `deposits__dirt_runoff_streaks` | Dark streaks running down from cavities and edges. |
| `deposits__ground_splash_grime` | Grime splashed up from the ground near the bottom of the asset. |
| `deposits__dust_on_upward_faces` | Beige dust on upward faces, on Multiply. Put it last so it settles over everything, posters included. |

## Adding recipes

When a new look gets approved, run `scripts/extract_recipes.py <stack.json> <prefix>` to split it into recipes
(for example `scifi_hull_v1`). Add a one-line description here, and note who accepted it and when.
