---
name: anymechs
description: Design, model, refit, paint and review articulated hard-surface mechs in Blender or Three.js. Use with reference sheets, editable film rigs, hero assets and real-time walkers. Includes AnyMachine, fixed-camera hero reviews and AnyPainter workflows.
---

# AnyMechs

Start with the intended shot and the closest distance the model has to survive. Identify the source revision, intended height, faction or markings, moving parts, hardpoints and already approved features. Respect the existing project, coordinate system and budget. For a repaint keep the geometry. For a refit preserve unrelated stations, the stance and the chassis identity.

## Art direction before geometry

Follow the [hero review](references/hero-review.md) from the first blockout. It translates [PSDWizzard's Bruiser study](https://github.com/kenneth705/hero-skills/tree/main/articles/bruiser-part-1) into a set of decisions for an articulated asset. Read the companion guides in the skill catalog or in the AnyMechs repository under `companions/`. A standalone skill install can use the pinned links in the review.

1. **`$hero-target-loop`** ties each pass to a brief, an actual source, named reference crops, approvals and a camera plan. Keep the measured outline separate from the material target. Compare the front, both true profiles and rear at one physical scale. Measure the cockpit, underside, heel and pack depth independently. An excellent outline can still hide a short chest.
2. **AnyMachine and `$anymachine-hero`** guide the moving structure and the second pass over its covering plates. Block out the support path from toe to payload. Establish the bearing axes, pin seats, clearances, actuator stroke and cable envelope before sculpting the shells. Form continuous crowned surfaces over frames. Distinguish a fold in one pressing from the seam between two plates. Inspect under the shoulders and behind the knees.
3. **Check clay before paint.** Save the editable revision and the actual reduced mesh. Use semi-gloss neutral clay and a grazing highlight. Check the mechanism at both travel limits. Fix silhouettes, panel returns and empty gaps in the geometry. Calculate the audit scale from the closest named view. Low relief can live in a normal bake. Preserve the profile and functional openings.
4. **`$anypainter-texturing`** guides the [painting pass](references/painting.md). Map substrate, enamel, markings, wear and deposits to actual parts. Grease stays at bearings, bare metal at contacts and soot downstream. Preserve polished rods, lenses and seals. Pick an offline bake or a procedural shader according to the target. Record exactly which result reached the renderer.
5. **Review against the target.** Reuse the locked views, add offset shots for occluded parts and score the twelve areas in the review. Use an independent reviewer when available and authorized. Rank the most visible defects, repair their causes, rerender, and preserve owner-approved parts. A pass on triangle count cannot settle an art decision.

## Pick the source and output

- **Drawing or original design.** Use the turnaround, a separate reference per mechanism and the measured landmark table in [assembly and refits](references/assembly.md). Record which hidden surfaces you inferred.
- **Film or existing rig.** Trace the actual evaluated scene and pose. Reuse the strongest revision. Keep an editable high source and move its pivots and contact points to a runtime skeleton. Check handedness, axis conversion and negative scale before judging the shape.
- **STL or print bed.** Use `$anymechs-stl` for shell inventory, joint-local packing, winding and material IDs. Preserve useful castings individually. A new articulated frame may carry just the supplied barrels.
- **Motion, impact or support loss.** Use `$anymechs-motion` for planted steps, powered joints, detached hardware and collapse. Check that near, distant and detached assemblies agree.
- **Slow scene or game.** Use the optional `$anymechs-performance` for benchmarks, loading, lighter shapes at a distance and frame time.
- **Game integration.** Follow the host's animation, save, equipment and batching contracts. Use the [assembly checklist](references/assembly.md) for stable identities, rig budgets, independent weapon mounts and variant coverage.

## Reproduce a review

In an [AnyMechs checkout](https://github.com/karmiphuc/AnyMechs) after `npm ci`, try the following. These commands exercise the included sample rigs. For another project adapt its real meshes to the checks or capture equivalent views in its renderer.

```sh
npm run check -- Rampart
npm run review -- Rampart results/r01 --phase clay
npm run review -- Rampart results/r01 --phase paint
```

Review the PNGs and sheet, then state the source, changed assemblies, confirmed views, tests, approvals and open gaps. Keep real captures labeled separately from concepts or paint-overs. Preserve an earlier round before changing lighting, pose or camera framing.
