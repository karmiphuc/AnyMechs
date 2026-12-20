---
name: anypainter-texturing
description: Texture and weather any 3D asset (.blend, .fbx, .glb/.gltf, .obj) the way an artist would in Substance Painter. It bakes mesh maps (AO, curvature, world normal, position, thickness), builds a layer stack of tiling PBR materials, edge wear, rust, dirt, dust and decals/posters from the user's own words or from studying the source asset, and exports Unreal-ready 4K/2K/1K texture sets. Use this whenever someone wants to texture, retexture, weather, age, dirty up, rust, paint, wear or "make it look used/abandoned/battle-worn" on a model, wants Painter-style smart-material results without Painter, wants to apply logos/posters/decals to a model, wants PBR textures for a game asset or Unreal, or mentions AnyPainter, weathering, or a Substance Painter file to learn from. Use it even when they only describe the look ("make the robot look like it's been in the desert for 20 years").
---

# AnyPainter texturing

You are acting as the texture artist. The deterministic machinery is the `anypainter` pipeline (bake, engine,
render, export), and it's already built. Your job is the artistic judgement in between:
1. Understand what the user wants, or work it out from the source asset if they don't say.
2. Express that as a layer stack.
3. Look at the result critically and iterate until it matches the intent.

Work from the root of the AnyPainter repository (paths below are relative to it). Run Python with
`.venv/bin/python` (`./run.sh` creates it). The pipeline finds Blender 5.2 on `PATH` or in the macOS
Applications folder; set `ANYPAINTER_BLENDER` to point at another executable. Everything works headless. Keep
every decision in files in the job folder, not only in conversation.

## The pipeline (`tools/anypainter/anypainter.py`, see its README for flags)
```
init --job J --asset PATH        # copy + hash the asset into a job folder
inspect --job J                  # inspect/inspect.json + source contact-sheet renders
prepare --job J --sets auto      # static rest pose, texture sets, unique UV_Weather, prepared/ids.json
bake --job J --res 1024          # mesh maps (4096 has a disk-space guard)
bake-source --job J             # optional source maps in UV_Weather, for source_base
materials --job J --spec M.json  # generate tiling PBR materials on fal (PATINA) into the shared library
materials --job J --import NAME --basecolor img.psd [--height h.psd]   # the user's own graphics/textures
run --job J --stack stacks/stack_v01.json --res 1024
render --job J --tex tex/v01_1k --source
mask-preview --job J --tex tex/v01_1k --layer "LAYER NAME"
export --job J --tex tex/v01 --format unreal
status --job J
```
Job folders live in `work/jobs/<asset>/`. Materials live in the shared library `materials/` (reuse before
generating; if only the 15-material starter set is there, `tools/fetch_materials.sh` downloads the full library). Generating new materials on fal is optional and needs `FAL_KEY` in the environment. If it's unset,
tell the user to create a key at https://fal.ai/dashboard/keys and `export FAL_KEY=...`, and meanwhile build the
look from library materials. Never print the key.

## Workflow

### 1. Understand the brief
Write `brief.md` in the job folder: the user's words verbatim, then your reading of them. Pin down:
- **Story**: what happened to this object. Where it lives (desert, coast, jungle, city, space, interior), how long it's
  been neglected, how it's used.
- **Palette and finish** per surface: paint colours, bare metal, plastic, rubber, glass, emissive.
- **Graphics**: logos, posters, stencils, numbers. Are there files? Use the user's own images when given.
- **Intensity**: clean, light use, worn, heavy, derelict.
- **Hard constraints**: target engine, texel density, number of texture sets, keeping the original look underneath.

If the user gives little direction, look at the source material: read `inspect.json` and the contact sheet, and
decide what each material is, what is structural versus panel, which way is up, and what wear would be plausible for
its function. Write that reasoning into `brief.md` as your assumptions and carry on; don't stall on questions. Ask only
when an answer would change everything, for example "pristine showroom or wreck?" when nothing hints either way.

### 2. Inspect and prepare
- Run `init`, `inspect`, then look at the contact sheet and `inspect.json`.
- Check that the colliders/studio objects were spotted correctly, and check the units: the asset height should make sense.
- Run `prepare --sets auto`, then check `prepare_report.json` densities.
- For a game asset, aim for about 100–200 px/m on hero parts at 4K. Use more sets for big assets.
- Map the material IDs in `prepared/ids.json` to the surfaces in your brief.

### 3. Bake
`bake --res 1024`, then `bake --res 1024 --maps rim_distance` (rims of open plates) and `bake-source --res 1024` (the
original look in UV_Weather, for the `source_base` recipe), for iteration. Bake 4096 only when the look is settled; it takes a few minutes and ~1 GB per set.

### 4. Plan the layers
Compose stacks from the **recipe library** (`recipes/README.md`). These are proven layers from a look the
author approved. Write a short plan JSON and let the composer build the full stack:
```bash
.venv/bin/python .claude/skills/anypainter-texturing/scripts/compose_stack.py plan_v01.json work/jobs/J/stacks/stack_v01.json --validate
```
The plan format at the top of `scripts/compose_stack.py` covers `source_tex`, `patch`, `filters`,
`child_targets` and the `min_texel_m` / `job` texel guard. `examples/stilt_v6_plan.json`
reproduces the approved Stilt look exactly. Key levers:
- `id_material` / `sets` target each recipe at the right surfaces.
- `world_scale` defaults to `asset_height_m / 30`. Recipes were tuned on a 30 m asset, so a 2 m prop needs about
  0.07. Check that the smallest noise is at least 15 texels.
- `opacity_scale` controls intensity ("rust down 30 %" → 0.7).
- `materials` swaps material names.
- `basecolor` recolours layers.
- `drop_children` removes parts of a recipe that don't fit (no ground corrosion on a flying drone).
- `seed_offset` decorrelates a recipe you use twice.
- When no recipe fits, write a custom layer: `{"layer": {...}}`. Read `references/stack_authoring.md` first; it
  covers the full vocabulary of generators, noises, masks, blend modes and projections.

Translating common requests, as starting points (adjust, then look):

| the user says | do |
|---|---|
| light use, "a bit worn" | wear/runoff/deposits `opacity_scale` 0.3–0.5; drop `flaked_patches`, `lower_leg_corrosion` |
| heavy, abandoned, derelict | all wear + runoff + deposits at 1.0; add `flaked_patches` |
| desert, sun-baked | more `dust_on_upward_faces` and ground splash; rust 0.3–0.5; a `light` generator + HSL fade on paint |
| coastal, marine | rust 1.0–1.3 (clamp at 1); pale cool salt deposits (recolour the dust/film recipes towards white-grey) |
| jungle, wet | dark wet grime, green-tinted films (custom layer or recolour), stronger cavity grime |
| military | dark/olive paint (`basecolor`), stencils as graphics (`upright`), edge highlights, little rust |
| "like this reference / Painter file" | read `references/painter_import.md`, dump their stack, match blend modes and projection |
| posters, logos, decals | `materials --import`, then the `poster_collage` recipe with the new material, on Multiply, wrapping over tops |

Read `references/lessons.md` and `references/failure_log.md` before your first stack of a session; the failure log
lists every mistake a human had to catch and the guard that now catches it. It explains why the recipes are built the way they
are: placement from geometry, roughness ranges, graphics on Multiply that wrap over tops, and tone.

### 5. Materials
- Reuse library materials when they fit.
- For new surface types, add entries to a materials spec (`name`, `prompt`, `tile_size_m`) and run `materials`.
- PATINA prompts work best as "<material>, <condition>, top-down flat lit material".
- **User graphics/textures that are too low-res for the texel density** (rule of thumb: tile_size_m × final px/m >
  image width): upscale them on fal (SeedVR2 or another strong upscaler; Kenneth suggested this), padding with
  wrap-around first and cropping back, so the tile stays seamless. Register the result as `<name>_4k` with the upscale
  recorded in material.json. Use a subagent for it.
- Check the contact sheet afterwards. PATINA often gets **metalness** wrong (it called painted steel metal and bare
  steel non-metal) and makes enamel mirror-glossy. Fix it with `overrides` in `material.json` or `constants` in the layer.

### 6. Run, check, look, iterate
- Run `run --res 1024` and `render --source`, then run the automatic QA command in step 7.
- Fix QA failures, then **look at the renders yourself** (Read the PNGs).
- Compare them with the brief, surface by surface. Is the wear in believable places? Is the roughness right? Is there
  noise "static" or blob shapes? Does it read as one surface across neighbouring parts?
- Fix the plan, compose a new version (`stack_v02`), and repeat. Keep every version; never overwrite one the user has seen.
- When it's right, run at 4K: `bake --res 4096` if it hasn't been done, then `run` without `--res`, then `render`.
- Run the review gate (step 7), then show the user the 4K renders side by side with the source (or their reference)
  from the same cameras. Say what you changed and what still differs. When the user steers ("that beige layer should be Multiply"), name the layer you
  think they mean, make exactly that change as a new version, and show it next to the previous one.

### 7. QA, then review gate (never skip)
After each candidate render, run `scripts/qa_check.py --job J --version vNN[_1k] --brief-intensity <light|medium|heavy>`
with the exact version and the intensity from the brief. Add `--reference-normal PNG` if one is available.
Read `qa/<version>.md` for findings and fixes, and `qa/<version>.json` for the measurements. Fix every FAIL and rerun.
Before the user sees anything, the work must pass an **independent reviewer**: a fresh subagent that gets only the
brief, the reference and the renders, plus the numbers from `scripts/visible_change.py`. Follow
`references/review_gate.md`. On a FAIL, fix and review again with a new reviewer. You'll be blind to your own work:
the first Shell looks barely differed from the source, and they were still shown as results. Never present a version
the reviewer failed, except to say honestly that you're stuck, with its verdict attached.

Intensity is the most common miss. Judge at the **overview** distance. If a stranger glancing at the overview
comparison can't immediately see that the asset was weathered, it isn't done. Approved heavy wear changed about half
the visible pixels strongly; rejected looks changed under a fifth.

### 8. Export
`export --format unreal` writes the FBX (UV_Weather as UV0) and `T_<asset>_<set>_{BaseColor,ORM,Normal}` at
4K/2K/1K, with DirectX normals and ORM = AO/Roughness/Metallic, plus `manifest.json` and an `import_unreal.py` helper.
Report the export folder, set count, texel density and anything untested. The UE import helper is unverified until
someone runs it in Unreal.

## Keep in mind
- This is a look-development tool, not a physics simulation. Placement is physically motivated (geometry, gravity,
  exposure), but don't describe streaks or dust as simulated.
- Don't fake detail in UV space (UV-space noise seams and repeats on mirrored parts). Everything procedural stays in
  world space.
- Record each user decision (accept, revise, direction) in the job's `brief.md` changelog with their exact words.
- **When a human corrects anything, add a row to `references/failure_log.md` first:** their words, the root cause,
  and the automatic guard you're adding (a QA check, a recipe default or a reviewer instruction). Then fix it. The
  goal is that no human ever has to make the same correction twice.
- When a look gets approved, offer to turn it into recipes with `scripts/extract_recipes.py`, so the library grows.

## Files in this skill
- `recipes/`: the layer library plus its README.
- `scripts/compose_stack.py`: plan → stack.
- `scripts/extract_recipes.py`: approved stack → recipes.
- `examples/`: plans that reproduce approved looks (`stilt_v6_plan.json`), and a worked thin-shell asset
  (`shell_v08_plan.json`: source base, relief layers, rim-driven wear, posters).
- `scripts/normal_strength.py`: how much relief a normal map carries (compare with the reference).
- `references/stack_authoring.md`: full LayerStackV2 vocabulary.
- `references/lessons.md`: what Kenneth's reviews taught us.
- `references/painter_import.md`: learning from a Substance Painter `.spp`.
- `references/review_gate.md`: the independent reviewer step, with its prompt template.
- `references/failure_log.md`: every human correction, its root cause, and the guard that now catches it.
- `scripts/qa_check.py`: the automatic QA pass (stack lint and output measurements). Run it before the reviewer.
- `scripts/visible_change.py`: measures how much each view changed from the source (calibrated thresholds).
