# Failure log: every mistake a human had to catch, and what now catches it automatically

Kenneth's standing instruction (2026-11-28): *"Make sure we're studying everything we're getting wrong so that way we can
update that skill ... Make sure there's a lot less human intervention needed."*

**Rule.** Whenever a person corrects a result, add a row here before fixing it:
- what they said (verbatim);
- the root cause;
- the automatic guard that now catches it: a `qa_check.py` check, a reviewer instruction, a recipe default or a tool
  change.

A correction without a guard will happen again. Read this file before the first stack of every job. The reviewer
(`review_gate.md`) gets it too.

| # | date | what the human caught (verbatim) | root cause | guard now in place |
|---|---|---|---|---|
| 1 | 11-24 | "You're not really seeing this as a cohesive unit as much as individual meshes." | Per-mesh normals/initial conditions; separate meshes treated independently | All evaluation is in world space over the whole set; `lessons.md` §cohesive surface |
| 2 | 11-25 | Grime default should be Overlay (picked from a comparison) | No blend-mode control | Per-channel blend modes in LayerStackV2 |
| 3 | 11-28 | "we're not baking normals, world heights, height maps ... like the way Substance does" | Pipeline had no mesh-map bake, no material layers, no height | R1 baker + Painter-style engine (decision D5) |
| 4 | 11-28 | (v1 renders) far too clean; rust as round "cow spots"; enamel mirror-glossy | Rust placed by cellular noise; PATINA white_paint roughness ≈ 0.05 | QA `blob_vs_geometry`, `layer_flood`; recipes set paint roughness constants; `lessons.md` roughness ranges |
| 5 | 11-28 | "the layer with the beige ... on top of my texture layer ... needs to be on Multiply" | Dust layer on Normal blend painted over the posters | QA `beige_over_graphics`; `dust_on_upward_faces` recipe is Multiply |
| 6 | 11-28 | "let's also turn down the Rust by about 30%" | Rust intensity above taste | v6 recipes carry the −30 %; `lessons.md` "start lighter on rust" |
| 7 | 11-28 | "see how the patterning doesn't go all the way to the top? It's like there's a mask done by the light" | Graphics masked away from up-facing faces; top projection disabled | QA `graphics_wrap`; `upright_top: true` in `poster_collage` |
| 8 | 11-28 | (Painter teardown) posters are Multiply 71 % Tri-planar | Ours were Normal blend | QA `graphics_blend`; recipe set to Multiply 0.71 |
| 9 | 11-28 | "it doesn't look like you started yet" (first universal-skill runs on Shell) | Timid intensity: about 10 % of pixels changed strongly; the author saw "too subtle" and showed it anyway | QA `visible_change` thresholds (calibrated on approved/rejected); mandatory independent reviewer (`review_gate.md`); `lessons.md` §intensity |
| 10 | 11-28 | "you need to spin up a secondary agent that should be doing reviews" | No independent check before showing | `review_gate.md`, SKILL.md step 7 (never skip) |
| 11 | 11-28 | (reviewer) chips are speckles inside panels; rims clean | Shell plates are open thin shells, so curvature can't see the rims; chip mask was empty | `rim_distance` bake + `edge_wear.rim_weight`; QA `layer_empty`; `mask-preview` command |
| 12 | 11-28 | (reviewer) rubber rusting; white foot plates turned brown | Untargeted/ground-based corrosion hit rubber and ceramic | QA `rust_on_nonmetal`, `palette_drift`; `source_base` recipe |
| 13 | 11-28 | "Are you even going to use the texture ... That was kind of part of it." (about the poster collage) | Posters faded to ghost watermarks (sat −0.5, light +0.18 on top of Multiply), so they looked absent | Reviewer checks that every brief element is *visible*; poster fade now sat −0.3 / light +0.04 on Shell. Open: auto-check graphic visibility (chroma inside graphic coverage) |
| 14 | 11-28 | "Did you apply the height displacement like we did in Substance? Because it doesn't look like it." | Heights in metres far too small (about 1 mm); no fine relief layer; normal map flat on >90 % of texels (Painter: median 32°) | QA `relief` + `height_scale`; `normal_strength.py`; relief layers in `examples/shell_v08_plan.json`; `lessons.md` §relief |
| 15 | 11-28 | (self-caught) First QA version FAILED Kenneth's approved Stilt v06 | Thresholds set from intuition: emptiness judged per texture set, noise floor at preview resolution | Calibrate every new check on approved **and** rejected versions before trusting it; `layer_empty` is judged asset-wide (FAIL < 0.05 %); `noise_texel_floor` at final size (FAIL < 3 texels). Open: `palette_drift` should skip graphic coverage (posters on Multiply darken intentionally) |
| 16 | 11-28 | "If you feel like my texture for the poster stuff is too low-res ... use something like SeedVR2 and upscale" (then "That will work") | The user's 1024² collage was soft in close-ups | SKILL.md §materials: upscale low-res user graphics with wrap padding (`fal-ai/seedvr/upscale/image`) |
| 17 | 11-28 | (reviewer, 4 FAILs v05–v15; Kenneth then chose "Rebuild from your Painter stack") orange rust bands on rims, brown legs, speckles | The brief reading invented "chips to dark steel" that Kenneth's own Painter stack doesn't have; Stilt recipes were patched onto a different asset instead of copying the structure of the user's reference stack | When a user reference stack exists, build the new asset's plan **layer-for-layer from it** (`references/painter_import.md` §translating); the brief reading must not add effects the reference lacks |
| 18 | 11-28 | (self-caught by QA `layer_flood`) dirt occlusion covered 100 % of metal | Plan helper set a weighted first mask term with blend `normal` at opacity < 1; masks start at 1, so it mixed with white | Start every weighted-sum mask with `{"kind":"constant","value":0}` then add terms; noted in `stack_authoring.md` |

## Patterns behind these misses (what to do differently up front)
1. **Self-assessment is optimistic.** I judged my own renders as "a big step up" when the human saw "not started". Trust
   the measurements and the independent reviewer over your own impression.
2. **Copying recipes across assets breaks their assumptions.** Stilt's recipes assumed low legs (position-based
   corrosion), closed bevels (curvature chips) and a 30 m scale. On a new asset, check each recipe's drivers with
   `mask-preview` before judging the look.
3. **Every effect needs all three channels.** Colour alone (flat posters, flat chips) reads as painted-on. Wear needs
   height and normal, plus roughness and metal.
4. **Faithfulness to the user's own work.** When the user made a reference (Painter file), match its measurable
   properties first: blend modes, projection, normal strength, saturation. Then improve.
5. **Painter mask builders are mostly texture-driven.** Kenneth's rust/dirt masks weight grunge textures at 1.0 with AO
   as a secondary term, so damage lands on open faces too. Purely geometric masks miss big smooth plates and flood thin
   parts. Translate as `ZERO + noise·1.0 + ao·0.3 + edge·0.2`, then pick the levels from the combined value's
   percentiles (target coverage), not by guessing.

## Studio (Stage 2) misses
| # | date | what the human caught (verbatim) | root cause | guard now in place |
|---|---|---|---|---|
| S1 | 11-29 | "If I turn off a layer, it doesn't happen immediately ... people aren't going to realize what they're turning on and off" | Every edit re-ran the CPU engine per texture set | GPU compositing of cached per-layer ingredients; perf targets in `docs/stage2/studio_plan.md` |
| S2 | 11-29 | "This still looks very pixelated ... Are you upscaling things?" | Preview evaluated at 1K (~30 px/m on Stilt) | Detail refine tier, now being replaced by S3 |
| S3 | 11-29 | "you don't need to re-render stuff when you do this in Photoshop ... The way we're doing that storage, processing, or caching is wrong" | Full-res result was a server bake of the whole stack; any toggle discarded it | Per-layer ingredients cached at document res, GPU composite at full res; toggle latency measured in Playwright before showing |
