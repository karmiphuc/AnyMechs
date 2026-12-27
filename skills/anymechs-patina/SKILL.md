---
name: anymechs-patina
description: Use Patina, a separate toolset that draws PBR textures and detailed meshes from text, beside an AnyMechs project. Use for a new static prop or machine that needs a convincing overall shape, for a glTF object that must work outside the AnyMechs viewer, or for a new tiling metal when no scan fits. Optional - every other AnyMechs skill works without it.
---

# Patina beside AnyMechs

[Patina](https://github.com/Kim2091/patina-toolset) (Apache 2.0) is a separate program. AnyMechs never needs it: no script, test or build here calls it, and what it makes arrives as ordinary files. When it is missing, say so in one line and go on with the Forge or a scan.

## Which tool for what

One object was built twice from the same brief, by two agents, and chosen blind (a welding robot, December 2026). It is one object, so treat this as a first direction.

| You need | Start with | Why |
| --- | --- | --- |
| A mech, a rig, anything that moves, fires or takes damage | AnyMechs | Joints, livery, wear and damage live in the Forge and its shader |
| Motors, hoses, clamps, bolts, worn plates seen close | AnyMechs | The owner chose its motor, hoses and turret in the close-ups |
| A static prop or machine judged as a whole | Patina | The owner chose its proportions and silhouette in all three whole views |
| An object for another engine or viewer | Patina | It writes glTF with its own textures. The Forge's paint exists only in its shader |
| A replacement for the two steel scans | Keep the scans | Close up, Patina's versions tied half the time and never won. From a distance even plain colour looked the same |

It ran 14 minutes for AnyMechs and 55 for Patina, most of that spent baking worn textures without a graphics card.

## Is it here?

It needs Vulkan: Windows or Linux with a graphics card. It does not run on macOS. On Linux it also runs on the processor, slowly. Look in `PATINA_HOME`, then for a `patina-toolset` folder beside this project. The program is `.venv/bin/patina`, on Windows `.venv\Scripts\patina.exe`.

Not there? Ask before installing. It takes git and [uv](https://docs.astral.sh/uv/), and belongs beside the project, never inside it:

```sh
git clone --branch v1.0.2 https://github.com/Kim2091/patina-toolset ../patina-toolset
cd ../patina-toolset
uv sync
```

Then read `patina guide shape` for a mesh or `patina guide` for a texture, and work as it says. Add `--device gpu` to what renders. It stops when there is no graphics card, where the default would go on slowly without one.

## A static object

1. Write the same brief as for a Forge object: height, parts, wear and the closest view.
2. Build in clay colors first, then materials, then `m.wear(...)`. In the trial its default chips landed on open faces like camouflage. Keep them to edges and to the places the job explains.
3. Watch the triangles with `patina mesh`. The first version of the robot had 205,000. Rounded edges and ready-made bolts cost the most.
4. Export:

   ```sh
   patina export object.py --format glb --device gpu -o out/object
   npx -y @gltf-transform/cli@4.5.1 webp out/object/object.glb out/object/webp.glb --quality 88
   npx -y @gltf-transform/cli@4.5.1 quantize out/object/webp.glb out/object/small.glb
   ```

   The last two steps took the robot from 26 MB to 7 MB, and `GLTFLoader` reads the result as it is. With `--size 1024` it was 5.7 MB, with softer wear close up.
5. Load it with `GLTFLoader`. glTF looks to +Z and AnyMechs rigs look to -Z, so turn it by `Math.PI` around Y. Its materials ignore `livery`, `scorch` and the damage uniforms.
6. Review it in the [locked studio passes](../anymechs/references/hero-review.md) like any other object, whole and close up, beside what it will stand next to.

Fixing a Patina part to a moving bone has not been tried.

## A tiling metal for the viewer

`armorMaterial` in `src/rig/forge.js` does not show the maps. It reads single channels against fixed limits, so the numbers matter as much as the look:

| Map | What is read |
| --- | --- |
| blue plate, albedo | green around .24, as faint mottling |
| blue plate, roughness | median .28. About 1 % lies above .443, and only that becomes scratches down to steel |
| blue plate, normal | creases on light panels, the most visible part |
| rusty sheet, roughness | mean .82 |
| rusty sheet, albedo | green .43. Red minus blue from .11 to .3 becomes the rust film |

Export at 2048 for the blue plate and 1024 for the rusty sheet, with `--profile png --normal gl`. Pack with Patina's own Python, which has Pillow (on Windows `.venv/Scripts/python.exe`):

```sh
../patina-toolset/.venv/bin/python skills/anymechs-patina/scripts/pack_viewer_maps.py blue out/blue my-maps
```

Try them in a copy of the checkout. Compare them with the scans and with plain colour before you keep them. Patina works out occlusion by itself and takes none of yours.
