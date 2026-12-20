# Assembly and refits

## Reference to rig

Choose one datum line through the soles and one centerline. Record the pixel height that corresponds to the agreed roof height. Record antenna and weapon tips separately. For a gridded drawing, measure the two cell spacings. A squashed image can have a different horizontal scale. For a perspective shot, fit the lens to known points first. Record the transform and any uncertainty.

| Measurement | Front | Profile | Third check |
| --- | --- | --- | --- |
| Cockpit | Eye line, aperture width | Brow overhang, recessed depth | Top hatch can open |
| Shoulder | Pivot spacing, pack separation | Rear shoulder return and swept volume | Guns clear the collar |
| Hull | Top, fold, hem, lower bearing | Prow, chest depth, pack end | Negative space above hips |
| Leg | Hip, knee, ankle and track | Knee direction, heel, toe and sole | Piston stroke at full stride |
| Mount | Grip, barrel axis, muzzle spacing | Receiver length, breech and slide | Swept clearance at full elevation |

Measure the same world-space landmarks on the rig. Convert dimensions along each image axis with its own calibrated ruler. For orthographic views a landmark one quarter of the standing height below the roof should remain one quarter down the corresponding elevation. Record the delta and drawing-line tolerance for each landmark. Fix the parent assembly before detailing its children. Use offset views for parts occluded by the far arm.

## Build order

1. Save the reference revision and an editable neutral model. Build at real scale. Three.js examples face -Z with Y up. Blender examples use Z up, so a Blender point maps to `[x,z,-y]`. Apply unit conversion once. Recenter each rigid piece on its functional pivot.
2. Give armor actual returns and a support beneath it. Inspect open seams from the inside. In the examples, `src/rig/forge.js` batches bevels and material attributes, `plating.js` creates shaped plates and surfaces of revolution, and `machining.js` places panel detail. `src/rig/hull.js` builds the central hull. Follow its scout, striker, heavy and siege branches for different proportions.
3. Place a joint in the load path, attach a housing to the parent and a moving pin to the child. In changing-length mechanisms derive the two ends from the moving joint transforms. Keep both ends seated throughout a turn, step and fall. `src/rig/parts.js` is a worked two-pair linkage.
4. Set the role and silhouette before equipment. A fast machine might expose long, light links and swept jets. A siege machine needs a broader support polygon and a recoil path. Keep a readable cavity between the legs, inside the elbows and under the deck.
5. Retain distinct budgets for high source, near mesh, distant silhouette, released parts and pose storage. The demo uses one rigid bone per vertex. Its project budget of 250,000 close triangles and 143 matrix rows at three rows per bone is only a worked example. Count the actual draw range, including duplicated attachments.

## Hardpoints

Keep a stable ordering in every consumer. The example uses left arm, right arm, left shoulder and right shoulder. A held receiver needs a supported wrist, fingers around a grip and room for the trigger. A built-in weapon has a structural link where a hand would sit. A signature shield, fist or claw can consume a station. A second gun beside a permanent claw needs its own space and firing contract.

Parent the hinge to the torso or arm, the slide to the hinge, and each outlet to the moving piece that owns it. Give linked emitters and missile tubes distinct local coordinates. Assert that each world muzzle follows elevation, recoil and the correct tube. Sample full recoil at both pitch limits. Remove one arm and verify that neighboring mounts remain attached and enabled. Check sliders and ports from below when the side silhouette hides them.

## Variants in a host game

- Keep the chassis ID and append new fits with stable codes. Keep a stock fallback for old saves. A fit can retain mass and stance while changing stations, cooling, armor distribution and intended range.
- Model a replacement at one station without hiding its permanent pivot. Restore stock hardware when switching back. A sealed socket has no ammo, trigger or firing animation. Model banked optics as a station property.
- Include all geometry-changing options in the mesh cache key. Reuse structural buffers for cosmetic changes. Keep paint, pose, heat, transient damage and visibility independent per instance.
- Check the actual loadout user interface, custom edit, save round-trip, return to stock, AI role, useful range and at least one attack in the intended formation. Verify initial units and reinforcements separately. The sample workshop checks meshes and poses only.
- Test a broad and a narrow rig through transport doors, terrain contact and transitions between camera distances. Inspect the closest and farthest levels side by side. Do the same after severance and after the motion has settled.

For example, `npm run check -- "War Ox"` exercises a four-legged chassis with three sets of equipment. `npm run review -- Rampart results/palisade --fit RMP-P` uses a different physical mount arrangement from stock. Use the same pose when measuring a change in clearance.
