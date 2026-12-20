# Painting a working mech

Start with the approved finish for this asset. Inspect the close views of the cockpit rim, gun collar and knee. Look for restrained highlights where the coating has worn through, a darker metal underneath and a different response on the moving rods. Retain clean areas that show the plate's shape.

Use `$anypainter-texturing` for [AnyPainter Studio](https://github.com/kenneth705/anypainter) and its job CLI. Read the skill's `references/lessons.md`, `references/failure_log.md` and `recipes/README.md` before composing. Use `references/stack_authoring.md` for a custom mask, `references/painter_import.md` for supplied Painter work, and `references/review_gate.md` for review. The installed skill carries guidance, recipes and helpers. Baking, job QA and Studio need the [runtime checkout](https://github.com/kenneth705/anypainter/blob/cc3873b4ffcdc667a2759e9bdeb9962dc6b90a6e/tools/anypainter/README.md) and its dependencies. Verify these separately.

## Decide how the finish gets to the player

- **Blender source with named parts and a unique UV set.** Use the AnyPainter job below. Preserve the editable master, texture plan, masks, material IDs and normal convention. After baking, verify the actual engine material that consumes each map.
- **Procedural Three.js walker or packed film/STL parts.** Apply the same layer decisions through the game's material attributes and shader. Preserve team recoloring. The static audit scene has one `Factory paint` material and a `Paint` vertex color layer. It loses material boundaries and live shader effects. A print also lacks a dependable UV layout. Separate and name the source surfaces before using their IDs for an offline bake. Screen captures of `npm run review -- Rampart results/r01 --phase paint` show the current game material. They do not run AnyPainter.
- **Repaint of an accepted model.** Lock the geometry, framing, pose, illumination, team, seed and wing. Start from the existing finish and retain the player's markings. If the user supplies a working stack, preserve its ordering, projections and blend decisions. A new hole, dent in the silhouette or scavenged panel belongs in a separate geometry round.

### When a fleet shares material maps

In a host with per-chassis surface maps, keep the chassis index, UV convention and layer assignment alongside the texture recipe. Use stable panel UVs for lettering and hand-placed damage. Keep random wear offsets on tileable detail. Reserve separate material IDs for optics, seals and polished rods. Check a refit, a detached plate and a distant unit for layer leakage.

One packing option stores tangent normal X and Y in red and green, and linear roughness in blue. Decode `xy = rg * 2 - 1`, reconstruct positive Z with `sqrt(max(0, 1 - dot(xy, xy)))` and normalize. Sample as data. Each layer needs its own mip chain. At RGBA8 with mipmaps, allow about 0.33 MiB per 256-square layer or 5.33 MiB per 1024-square layer. The bundled viewer uses separate steel maps.

After a geometry or paint edit, regenerate expected layers in memory. Compare the decoded normal and roughness channels by layer against the shipped maps. Averaging paint over stock vertices can change roughness even when all UVs and normals match. Resolve stale layers before capturing portraits. Inspect both profiles and the receiver under a moving highlight.

## Plan the layers from the machine's job

Write a few lines in the job brief about its scale, operating environment, service age, repairs and maintenance. State what stays clean. Map the cause to a part, direction, mask and material response. A siege gun leaves residue at the muzzle brake and the rear of a launcher. An interceptor's shin guard can be sand-scoured on the leading edge while the inside face stays shaded. A freshly changed service door interrupts the color and wear history. Give one panel a reason to differ before varying the whole machine.

| Order | Decision | What to inspect |
| --- | --- | --- |
| 1. Substrate | Separate rolled steel, castings, plated rods, rubber, glazing and lenses. Use darker recesses with real internal faces. | Steel catches a moving reflection. Rubber stays matte. Only the swept length of a piston stays polished. A socket is dark unless it contains an optic. |
| 2. Primer and topcoat | Apply nonmetallic field enamel. Vary roughness and hue subtly between service panels. Use a deliberate repair patch or a mismatched replacement sparingly. | Start near roughness 0.45-0.70 for enamel, 0.30-0.50 for exposed steel. Judge under neutral light and low-angle field light. Check imported metalness for inverted paint and steel. |
| 3. Identification | Lay down faction panels, wing bands, insignia, unit numbers, warnings and service stencils. Respect the source's quiet surfaces. | Carry markings around the intended face and over bends. Make wear affect graphics with the plate. Check legibility from command height. |
| 4. Exposed edges | Combine broad and fine convex curvature, open rims and actual contact paths. Break up wear with restrained noise. Show primer before bare metal. | Pay attention to leading lips, hatch handles, shield edges, toes and recoil rails. Avoid bright outlines around every panel and bolt. |
| 5. Service wear | Apply grease at bearings, narrow drips from seals, localized rub arcs, directional heat tint and dry soot at outlets. Keep corrosion sparse on maintained hardware. | Align scuffs with articulation and runoff with gravity. Keep the barrel bore and intake dark. Follow the direction of vent flow. |
| 6. Deposits | Put grit in overlapping seams and recesses, light dust on upward surfaces and abrasion low on the legs. Modulate physically placed masks at the asset's scale. | Avoid mirrored chips, UV seams, cloudy noise and identical leg stains. Reserve fresh hits, active scorch and changing terrain effects for gameplay. |

Keep color, metalness, roughness, normals and occlusion separate. Disable channels a layer should leave alone. A dirt wash that silently flattens normals or turns every surface metallic destroys the finish. Preview a single shoulder and its adjacent bearing at real scale before a full run.

## AnyPainter job

Use an isolated environment in an AnyPainter checkout. The pinned [job runner](https://github.com/kenneth705/anypainter/blob/cc3873b4ffcdc667a2759e9bdeb9962dc6b90a6e/tools/anypainter/pipeline.py) imports `fcntl` for file locks. Use a configured POSIX environment for the full job. Check the CLI's `--help`, Blender 5.2 via `ANYPAINTER_BLENDER` and ImageMagick for normal output. Native Windows can compose recipes, check the schema and review the actual WebGPU finish. Keep those checks distinct from running Studio. Prefer local library materials and supplied graphics. New generated materials are optional.

1. Create a fresh job from the approved snapshot. Run `init` with `--asset`, then `inspect`. Open the six views and check the units, orientation, exclusions and material splits. For a 13 m walker a 13 mm import will ruin every wear mask.
2. Run `prepare --sets auto`. Read `prepared/ids.json` and `prepared/prepare_report.json`. Confirm visible material and object IDs, UV_Weather coverage, padding, overlap and texel density. Protect glass, lamps, polished rods, team masks and seals from shell recipes. If the source has one generic material, fix the splits or target actual prepared objects first.
3. Run `bake --res 1024` for ambient occlusion, curvature, world normals, position and thickness. Inspect the maps. Add `bake --res 1024 --maps rim_distance` for open plate edges. Use `bake-source --res 1024` for a retained source layer. Keep the bake, plan and prepared geometry on one version.
4. Write a bottom-to-top plan. Use the real asset height, correct library path and exact material IDs. Put world-scale masks across neighboring parts. Break up repeated shells with a seed offset. Set `job` to the job path or supply measured `px_per_m` for the composer guard. Inspect any noise it enlarged to 15 texels. A 1K preview can hide breakup visible at 4K.
5. Compose and validate with the checkout's own helper, then `run`, `render --source` and `mask-preview`. Use the same camera and exposure. Look at the images, including inside shoulders, under the pack and behind the legs. Iterate with a new plan version.
6. Run `qa_check.py` for the exact resolution suffix and intensity. Read `qa/<version>.md` and the JSON. Use `visible_change.py` metrics as context, compare against the original finish and inspect normal strength. A brighter image alone can change many pixels. Fix failed masks, wrong channel polarity, seams, glazed rubber, implausible rust or dirt flooding a whole surface. Request fresh independent review of the pictures and QA against the brief. Include any remaining failures in the report.
7. Once the look is settled, rebake the selected sets and any source or rim passes at the delivery size. Use 2K for secondary sets and at most 4K per hero set. Regenerate the plan for that density, render, check QA and review again. A change to topology or UVs invalidates dependent maps. Archive the stack with the exact snapshot it describes.

### One-panel recipe trial

This small plan tests a Frostline armor sample with a dark painted frame behind it. Replace both material IDs with actual names from the prepared job. Use a numeric density measured at the trial resolution. The example excludes markings, glass, hoses and live damage.

```json
{
  "asset_height_m": 13.3,
  "materials_dir": "materials",
  "px_per_m": 128,
  "layers": [
    {"recipe": "off_white_enamel_aged", "id_material": ["Field enamel"]},
    {"recipe": "dark_frame_enamel", "id_material": ["Frame enamel"]},
    {"recipe": "roughness_breakup", "id_material": ["Field enamel", "Frame enamel"], "opacity_scale": 0.5},
    {"recipe": "shell_paint_wear__chips_to_dark_steel", "id_material": ["Field enamel"], "opacity_scale": 0.6},
    {"recipe": "frame_wear__edge_highlights", "id_material": ["Frame enamel"], "opacity_scale": 0.4},
    {"recipe": "deposits__cavity_seam_grime", "id_material": ["Field enamel", "Frame enamel"], "opacity_scale": 0.5},
    {"recipe": "deposits__dust_on_upward_faces", "id_material": ["Field enamel"], "opacity_scale": 0.3}
  ]
}
```

AnyMechs includes the upstream composer and LayerStackV2 schema. In the sample checkout, use `uv run --script tests/paint.py` for a real schema check with a deliberately broken layer as a negative control. To expand a customized plan using standard Python, choose a new output file. The standalone composer does not check the schema unless invoked from the full upstream checkout with `--validate`.

```sh
python companions/anypainter-texturing/scripts/compose_stack.py examples/armor-plan.json results/paint/trial.json
```

For the complete job work from the configured POSIX checkout after preparation and baking. Pass texture paths relative to the job. Use the output directory reported by `run` and a fresh version for changes.

```sh
set -e
py=.venv/bin/python
cli=tools/anypainter/anypainter.py
helpers=.claude/skills/anypainter-texturing/scripts
job=work/jobs/shoulder
"$py" "$helpers/compose_stack.py" "$job/plan_v01.json" "$job/stacks/stack_v01.json" --validate
"$py" "$cli" run --job "$job" --stack stacks/stack_v01.json --res 1024
"$py" "$cli" render --job "$job" --tex tex/v01_1k --source
"$py" "$cli" mask-preview --job "$job" --tex tex/v01_1k --layer 'Chips to dark steel'
"$py" "$helpers/qa_check.py" --job "$job" --version v01_1k --brief-intensity medium
```

## Verify the WebGPU result

1. Inspect `src/rig/forge.js`. `palette` and `paint` assign the substrate, surface response, emissive and heat channels. Reuse the actual palette entries when painting in Forge. Coat lookup keys are material objects. A new array with identical values can lose wing tint. Keep optics, seals and bare rods out of paint masks. Check `armorMaterial` under the loaded steel maps and preserve its separate damage and heat effects.
2. Trace `src/rig/livery.js`. Coat 0 stays neutral. Slots 1-5 carry body, secondary, skirt, trim and band colors. Slots 6-9 vary limb and weapon panels. Slots 10-12 control additional wing bars. Keep `skinIndex.x` for the rigid bone and `skinIndex.y` for the paint mask. Use `livery(team, wing, id, seed)` in `src/factions.js` so units from one wing look related and cosmetic variation leaves combat RNG untouched.
3. Respect the renderer's data format. `pigment.rgb` is squared by the shader, and its alpha drives emission. A baked sRGB color map needs its own correct sampling path. Treat packed occlusion/roughness/metalness and normals as data. `loadSteel` expects OpenGL tangent normals. An Unreal DirectX export requires a single green-channel conversion when used here. Verify relief under moving light. Confirm UV correspondence and the shader binding before claiming an offline map is visible. Never overwrite a shared steel texture to repaint a single walker.
4. Compare the [locked studio passes](hero-review.md). In the example viewer change the swatch, inspect both profiles, fire each mount and switch between idle and walk. Look for mirrored scratches, crawling dust, flickering markings, glowing steel or a tint shift when equipment moves.
5. In the target engine inspect the actual closest and farthest draw paths. On a fleet renderer, compare the near rig, a batched unit and a released plate. Confirm that a hit marks only the struck copy. Record whether the evidence comes from a composed plan, an offline bake, a studio view or the deployed scene.
