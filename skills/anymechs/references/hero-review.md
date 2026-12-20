# From reference sheet to working mechanism

Apply the [Bruiser article](https://github.com/kenneth705/hero-skills/blob/6e89c9561ffab0132f4aeb7da8c62a154c5a48b0/articles/bruiser-part-1/README.md) from [PSDWizzard's post](https://x.com/PSDWizzard/status/2131151980529860790) to the camera distance, rig and scale of the intended shot. The published numbers describe one production. They are useful examples, never a quota for dents, layers, review rounds or approval.

## Read before choosing the build

| Source | What to take into the job |
| --- | --- |
| [AnyMachine pipeline](https://github.com/apekshik/anymachine/blob/13dfead28a5a09d1d5c80091ece1d0862deee2b7/PIPELINE.md) and [hard-surface notes](https://github.com/apekshik/anymachine/blob/13dfead28a5a09d1d5c80091ece1d0862deee2b7/hardsurface/NOTES.md) | Use the moving-machine method for pivots, stroke, rig and pose tests. Apply the second part to the armor, gun receivers and fittings. A local `_anymachine` checkout can supply these two files. Keep it read-only. |
| [`$anymachine-hero`](https://github.com/kenneth705/hero-skills/tree/6e89c9561ffab0132f4aeb7da8c62a154c5a48b0/.claude/skills/anymachine-hero) | Read `references/geometry-gates.md`. Use `references/recipes.md` and `scripts/hero_geo.py` when constructing the Blender source. Use `references/bake-and-textures.md` when baking. |
| [`$hero-target-loop`](https://github.com/kenneth705/hero-skills/tree/6e89c9561ffab0132f4aeb7da8c62a154c5a48b0/.claude/skills/hero-target-loop) | Adapt `references/review_prompt_parts.md` below. The linked Bruiser article records the artist's decisions. The review, matched camera and feedback loop applies to the Three.js builder too. |
| [`$anypainter-texturing`](https://github.com/kenneth705/anypainter/tree/cc3873b4ffcdc667a2759e9bdeb9962dc6b90a6e/.claude/skills/anypainter-texturing) | Follow the [paint guide](painting.md) from the accepted clay through the shader check. Preserve the exact geometry revision under the paint. |

In an AnyMechs checkout, the upstream guides and tools live under `companions/`. For a standalone install follow the source links above. Distinguish access to a guide from a working Blender bridge, painting runtime or independent review. Keep making progress with available tools and label missing evidence.

## 1. Define what to preserve

- Use a fresh `results/<walker>/` directory. In `BRIEF.md` keep the user's actual direction, the source revision, role, scale, four mounts, moving parts, triangle limit, names and approved decisions. Store reference images and the exact crops the player marked under `refs/`. Distinguish original artwork, inferred detail, clay, target images and real game captures.
- Plan views before detail. Establish an overall sheet, single views for measurement and close-ups per *mechanism*. Get an outer and inner view of a joint, the end of its ram and the back of the shield. Reuse supplied angles. If a feature is unseen, state the inference. When developing a new turnaround, check it with the owner before carrying a disputed design choice into all the close-ups.
- In `PARTS.md` give each separable part its real size, cross-section, parent bone, rest transform, pivot axis, material role, travel limits and what it strikes at full travel. Trace the load from weapon to shoulder to pelvis to ground. Record the depth of the cockpit, exhaust pack, elbow, heel and receiver as fractions of standing height. Check both profiles against those marks at one baseline. Match focal length, pose and yaw before changing a disputed dimension.
- Preserve the features the owner already approved. For the example heavy, Rampart, the finish is worn field paint over dark steel. Almost straight knees at rest and the depth of the projecting bow are part of the target. A different machine needs its own agreed reference.

## Match a supplied orthographic sheet

1. **Measure before modeling.** Treat the sheet as a dimensioned drawing. Use its cells as rulers and check horizontal and vertical spacing separately. Record the sole line, centerline and scale in the brief. Without a grid, use source pixels or fractions of standing height. Keep the same height datum across views, including whether the roof weapon counts.
2. **Measure the parts independently.** Record target rows for the chest top, armor fold, lower hem, hull bottom, shoulder, belt, hips, knees and ankles. Measure chest height from top to hem, shoulder and hip widths, stance, limb lengths and side depths. A tall launcher or longer legs can hide a short torso. Resolve conflicting views before detailing.
3. **Check the actual rig.** At blockout, in finished clay and again in paint, place the supplied front, side and rear views beside matching orthographic renders in the same pose. Align the soles and centerlines at one scale. Carry guide lines across each pair. Never stretch or independently fit the views. Compare target and actual landmarks in cells or pixels using a tolerance justified by the drawing's line thickness. Check both profiles for asymmetric equipment.
4. **Fix visible mismatches before handoff.** Inspect the machine's weight and negative spaces at gameplay size, then compare close-ups of wrapping armor, recessed cockpits, fingers, weapon assemblies, exposed joints, pistons and distinctive relief. Correct the responsible part and repeat the same views without waiting for the player to point out the error. For repeatable proportion failures, add a mesh regression check with a measured fixture from that rig.
5. **Show the evidence.** Deliver the same-scale comparisons and identify any remaining differences. Label silhouette scores by metric and view. A 95% outline overlap measures only the outline. Neither that score nor passing rig tests establishes overall visual fidelity.

## 2. Build and approve the shape

1. Use a reproducible Blender Python or project rig build. For live Blender work use an isolated scene and a verified, dedicated Blender Lab MCP connection if present. Leave other sessions alone. Rebuild the changed part, look through a fixed camera and iterate. Save the editable source and a clean rebuilt snapshot per round. If working through background Blender, inspect the resulting stills. Never claim a live viewport review from a numerical audit.
2. Block the footprint, negative spaces, mass and support first. Use the supplied outline and section changes to wrap a shell around its frame. A paint-over can assign one color per physical pressing and green strokes for bends *within* that pressing. Count shells and folds separately. A bent plate needs a continuous lip, a back, attachment points and room for maintenance. Check inside shoulders, under the chest and behind the knees. Give those regions their own angle if the weapon hides them.
3. Build the high source with formed crowns, tapers, stamped recesses, reinforced rims and physical thickness. Round visible high edges with two or three segments or supporting loops. Size curved sections using `segs_for` at the judging scale. Cut a pin through a supported clevis. Mount both actuator ends, assign the rod and barrel to their moving parents and sample the entire stroke for pull-out, bottoming and collisions.
4. Mark structural seams before deformation. Subdivide only the impact patch on a dentable metal shell, with face spacing at most a quarter of the intended dent radius. Let ceramics chip and rubber compress. Avoid smoothing a whole assembly of broad armor, bolts and tight bevels. Recalculate normals after the final cut, deformation or join. Keep stable part and material names for painting.
5. Compare the first build side by side with the source. Spend a second pass on the largest silhouette, depth and assembly errors. When a large flat panel keeps failing, inspect sections and its underside. Ask one precise question with the disputed crop only if it changes the design. If the player accepts the plate but calls out the parts behind it, freeze that plate and work behind it.
6. Keep silhouette and functional openings on the game mesh. Bake fine surface relief from the source onto a budgeted mesh when the asset supports it. Preserve narrow bores and exposed moving surfaces during reduction. Inspect the source in semi-gloss clay and the reduced silhouette with its geometric normal bake where used. A procedural rig with no separate bake needs direct clay review of its actual geometry. Keep those claims separate.

### Audit at a stated scale

For an orthographic view use `pixels per metre = image height / view.span` at full resolution. For perspective at the target depth use `viewport height / (2 * camera distance * tan(vertical FOV / 2))`. At 1080 px, 48 degrees and 12 m this is about 101 px/m. Judge the high at a named close view or the bake's texel density. The macro default in a Blender helper can overbuild the field rig.

### Measure the posed rig

Pair each critical height with a width or profile depth before adding details. On an upright drawing with soles at world Y zero, `row = soleRow - worldY * sheetPixelsPerMetre`. Record target, actual and signed error along each axis. Derive tolerances from the drawing's line width. After changing a parent plate, check its lettering, fasteners and vents at a grazing angle.

Match the pose, fit, livery seed and camera. Update the world transforms. On these single-bone meshes `projectedBounds` in `src/rig.js` applies `bone.matrixWorld * boneInverse` to each bind vertex before projection. Measure the pivot for a joint, the relevant vertices for a hem and the outlet for a muzzle. Restrict each selection to the part of interest. A launcher can set the overall height while the helmet sits too low.

Try `node --test --test-name-pattern "muzzle depth" tests/rig.test.js` in the workshop. At 1080 by 900, Rampart's stock framing gives 59.86 pixels per metre. Both fits put the arm outlets on row 365.72 and at the same front columns. In the port elevation the first outlet moves from column 349.57 to 142.90. The second moves from 139.02 to 368.77. Check the starboard elevation too. This fixture records the example's registered firing points. A new reference needs its own measured targets.

### Audit the stock mesh in Blender

From an AnyMechs checkout with Blender on PATH or `BLENDER` pointing to the executable, run the following example.

```sh
npm run check -- Rampart
npm run audit:rig -- 12 101
```

The first command checks all factory fits. The second **rebuilds** the stock inspection scene under `results/audit/` and audits rigid assemblies in game mode with a 250,000 drawn-triangle cap. Save previous evidence first. For an editable source, run `scripts/geometry_audit.py` on separate parts with `--px-per-m` and `--strict` at the chosen density. Use `scripts/clay_render.py` for macros of named source parts. Inspect flat areas, raw edges and one-step chamfers even if game mode only warns. Repair hard failures including faceting at scale, stale normals and over-budget geometry. Log intentional exceptions. The audit cannot see a missing piston, a poor silhouette match or an empty hand.

## 3. Capture matching studio rounds

In the sample checkout use a local Chrome installation. `BROWSER` selects a Playwright channel and `CHROME_BIN` accepts an executable. Commit the camera plan you intend to reuse alongside the source of the host project. Keep transient captures in a fresh results folder. On a different engine recreate the projection, target, field of view and output dimensions in its own renderer.

```sh
npm run review -- Rampart results/Rampart/r01 --phase clay
npm run review -- Rampart results/Rampart/r01 --phase paint
npm run review -- Rampart results/Rampart/r02 --cameras results/Rampart/r01/cameras.json
npm run review -- Rampart results/Rampart/refit --fit RMP-B
```

The script uses the project's review studio and field shader. It writes `cameras.json` and per-pass `sheet.jpg`, 18 full-resolution PNGs and `rig.json` with the fit, livery, renderer and mesh fingerprints. It keeps existing passes intact. Use the same folder only for the matching second pass. If geometry moves, capture the new clay first in another folder. Inspect the actual frames for occlusion. A silhouette changing beyond the framing requires an intentionally wider camera set and a rerender of both sides of the comparison.

- Views 01-05 use orthographic front, port, starboard, rear and top projections at one scale. Views 06-08 show the front quarter, aft quarter and a high oblique. Use the raw profiles to compare overhang, stance and clearance. Do not stretch two silhouettes to fill identical boxes.
- Views 09-18 isolate the bridge, powerplant, four mount locations, hips, knee, actuator area and foot. The locations follow the first pose. For a hidden or unusual mechanism add a dedicated angle, preserve it for later rounds and identify the part by view. A braced sniper, a quad's back leg, a clenched hand and a rifle at full recoil need their own checks.
- The default sheet is a static, near-detail studio render with the owning faction's second wing and a fixed seed. It cannot demonstrate a source bake, movement, live damage, battlefield visibility or the exact perspective of the player's reference. Capture those separately.

### When a side view hides the evidence

Rampart's far cannon brake lines up with the near rotary in a true port view. Check view 05 and the corresponding oblique before altering the gun. Keep the true profile. Append a copy of that camera with a small yaw and elevation offset to separate the barrels. For the receiver underside, copy `mount-1` and look up from behind. In a new round the supplied camera file is copied once and reused for both passes.

```powershell
$base = "results/Rampart"
$set = Get-Content "$base/r01/cameras.json" -Raw | ConvertFrom-Json
foreach ($side in @('port','starboard')) {
  $view = ($set.views | Where-Object { $_.name -eq $side }).PSObject.Copy()
  $view.name += '-offset'
  $view.yaw *= 0.85
  $view.pitch = 10
  $view.span *= 1.15
  $set.views += $view
}
$low = ($set.views | Where-Object { $_.name -eq 'mount-1' }).PSObject.Copy()
$low.name = 'cradle-under'
$low.yaw = -114
$low.pitch = -19
$set.views += $low
$set | ConvertTo-Json -Depth 8 | Set-Content "$base/expanded.json" -Encoding utf8
npm.cmd run review -- Rampart "$base/r03" --cameras "$base/expanded.json"
```

Each extra camera needs a unique filename-safe name, angles in degrees and a target in game metres. `span` is orthographic height and `distance` places a perspective camera. The two added obliques use 15% more room because even the Breach refit's gun clips at the original starboard offset. Keep the five true elevations unchanged. Reuse the same expanded file for both fits. If any full view clips, reframe that comparison and repeat both rounds.

## 4. Independent review and target

Use an independent reviewer for the round when available and authorized. Otherwise document the self-review and the unverified areas. Share the brief, known approvals, exact source views, camera-matched target if available, all current renders and relevant audit or paint QA. Omit past scores and builder rationale. If independent review is unavailable, mark the result as self-review. Never manufacture a verdict.

Use these 12 rows as a starting rubric. Split out anything the owner specifically marked. Replace absent mechanisms with the corresponding feature on that design.

| Area | Inspect |
| --- | --- |
| 1. Stance and outline | Balance, weight, leg separation, recognizability at command distance |
| 2. Cockpit and sensors | Projection, sight line, glazing depth, lens and seal construction |
| 3. Chest | Wrapping sections, bends, thickness and the supporting structure behind them |
| 4. Rear pack | Depth, air path, guards, nozzle mouths and soot direction |
| 5. Shoulders | Cradle, collar and upper arm clearance during traverse |
| 6. Hands and forearms | Grip, trigger, finger contact, shield or claw identity |
| 7. Guns and launchers | Four stations, bore depth, tubes, breeches, feeds and recoil space |
| 8. Waist and hips | Bearing, load transfer and protected gaps while twisting |
| 9. Thighs and knees | Silhouette at rest, pivot, piston stroke and overlap in a step |
| 10. Lower legs and feet | Heel, toe, ground contact, return lines and hinge access |
| 11. Surface construction | Material separation, gasket thickness, purposeful seams, finish at scale |
| 12. Identity and use | Faction, wing, markings, repairs and wear that fits the role |

For each row name the visible strength, largest gap, specific view, `GEOMETRY` or `TEXTURE`, and a score out of ten. Mark unavailable evidence explicitly. Judge shape alone in clay. Give an overall verdict and rank up to eight actionable fixes by player impact. Put the report in `reviews/rNN_parts.md` and carry the priorities into the next brief. A high average cannot hide a failing profile or missing joint. Aim for 9/10 on the agreed qualities. Record any explicit owner acceptance instead of quietly moving the threshold.

When the painted design is recognizable and critiques repeat, assemble the current fixed shots using `hero-target-loop/scripts/contact_sheet.py`. When a new target is needed, keep camera, geometry, livery and layout fixed. Show it to the user before adopting it. Save the approved original, enlarged crop and words under `refs/`. Match that camera with identifiable landmarks and `scripts/fit_camera.py` when useful. Compare target and current using `scripts/side_by_side.py`. Build closer references for a stalled weak area. During retopology use the approved high renders directly.

Show the reference angle, both profiles and the disputed crops with the changed area and remaining differences. Keep praised files untouched. Make one requested intensity change at a time. Record decisions alongside the exact images. Reapply the same accepted paint recipe after geometry changes and verify the resulting comparison. The user decides when the result is accepted.
