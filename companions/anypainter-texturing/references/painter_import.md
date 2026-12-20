# Learning from a user's Substance Painter project (.spp)

When the user supplies a Painter file (their own look, a studio template, a reference texturing), read its layer stack
instead of guessing from renders.

## Dump the layer stack (read-only)
`tools/painter/dump_layer_stack.py` is a Painter Python plugin. It writes every layer, effect and mask with its type,
name and visibility, per-channel blend mode and opacity, projection mode and parameters (Tri-planar/Planar/UV, scale,
rotation, offset, hardness), sources (bitmap/Substance resource IDs and parameters) and levels. The output goes to
`work/reference/painter/layer_stack.json` in this repository (edit `REPO_OUT` for another target). It never modifies the project.

The reliable way to run it is a one-shot startup hook. It needs no menu clicking, and it's what worked on 2026-11-28:
1. Ask the user before you quit Painter: a force-quit loses unsaved work.
2. Quit Painter. Remove a stale `<file>.spp.painter_lock` only if Painter is really gone.
3. Copy `tools/painter/anypainter_dump_once.py` into
   `~/Documents/Adobe/Adobe Substance 3D Painter/python/startup/`, and set its `SRC` line to this repository's
   `tools/painter/dump_layer_stack.py`.
4. Run `open -a "Adobe Substance 3D Painter" <file.spp>`. When the project opens, the hook runs `dump()` and then
   deletes itself.
5. Wait for the JSON, about 30 s after load; the Painter log says `[dump_layer_stack] wrote ...`.

Never serialize arbitrary Painter API objects through `dir()`. Nodes link to stacks and projects, and the crawl hung
Painter at 100 % CPU (2026-11-28). The plugin records only known fields.

## Reading it
- Enums are written as `Name(int)`: for example `Triplanar(2)`, `Multiply(4)`, `Normal(2)`, `Passthrough(25)`.
- `layers_top_to_bottom` is Painter's display order. Our stacks run bottom → top, so reverse the order when you translate.
- Bitmap sources are named by resource IDs; the PSD and PNG names appear in the `.spp` strings. Import those images
  with `anypainter.py materials --import`.
- Smart materials appear as groups ("Steel Painted Chipped Dirty", "Plastic Dusty"). Map them onto our recipes
  (`frame_wear`, `shell_paint_wear`, `deposits`) rather than copying them literally. Painter's generators read the same
  kinds of maps ours do: Metal Edge Wear ≈ `edge_wear`, Mask Builder ≈ combinations of `ao_dirt`/`cavity_dirt`/
  `dust_top`/`position_gradient`/`thickness`, Light ≈ `light`.

## Rendering their textures from our cameras
`tools/blender/render_weathering.py --mode painter` renders Painter's export (Unreal packed: BaseColor,
OcclusionRoughnessMetallic, DirectX Normal) on the original UVs, with the **green channel flipped**. Use it for
like-for-like comparisons with our version.

## Things to watch for in Painter files
- They are often textured on **stacked/mirrored UVs** (shared islands), so repeated parts are identical and AO/normal
  bakes can be broken. Say so; we bake on unique `UV_Weather` instead.
- Painter's Tri-planar mirrors or rotates text on some faces. Our `upright` projection is the fix; mention it if the
  user wants a 1:1 match.

## Translating a Painter stack to a new asset (do this before inventing layers)
Learned on Shell, 2026-11-28 (failure_log #17): four reviewer FAILs came from patching another asset's recipes and adding
effects the user's stack never had. The rebuild that worked copied the user's structure layer for layer.
1. Print a readable tree: `python tools/painter/print_layer_tree.py work/reference/painter/layer_stack.json`.
   It shows, per layer, the per-channel blend and opacity, projection, sources and mask effect names. Read the mask
   generator parameters (Level, Contrast, AO, Curvature, Grunge weights) from `get_parameters` in the JSON.
2. For each texture set of the reference, map it to the new asset's material IDs (ceramic shell → ceramic plates,
   frame → metal/steel). Rubber, cable and glass get only the dirt and dust layers.
3. Reproduce each **visible** layer bottom → top as an inline `{"layer": ...}` in the plan. Keep its blend mode and
   opacity, use its uniform colours as `constants`, and swap each SBS material for the closest PATINA set.
4. Mask builder / mask editor → a weighted sum: `ZERO`, then `add` terms. Grunge texture ≈ `noise` (fbm for blotch
   shape, plus grunge at about 0.3 for edge breakup); AO → `ao_dirt` (a negative weight means open areas: `subtract`);
   curvature → `edge_wear`/`cavity_dirt`; World Space Normal bottom → `dust_top` with axis (0,0,-1). Then set `levels`
   from the percentiles of the `*_combined.png` mask previews to reach the coverage you see in their render.
   Rust and dirt in Kenneth's stacks are **texture-led** (texture weight 1, AO secondary), so damage lands on open faces.
5. Don't add effects the reference lacks (his ceramic has no chipping to steel). Note any deliberate departure in the brief.
