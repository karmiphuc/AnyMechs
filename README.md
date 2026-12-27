# AnyMechs

A workshop for building articulated mechs. Take a design from a turnaround or a print bed to a working rig, inspect it under neutral light, then paint and test the same parts in motion.

**[Download the offline viewer](https://github.com/karmiphuc/AnyMechs/releases/download/v1.0.0/AnyMechs.html)** · [Use the skills](#use-the-skills) · [Reproduce the review](#reproduce-the-review) · [Run the tests](#run-the-tests)

![Rampart in the AnyMechs viewer with four working mounts and the chassis gallery](docs/studio.jpg)

Open the downloaded HTML in a WebGPU-capable desktop browser. The models, textures, fonts and viewer are all in that file. The workshop includes 20 procedural chassis, 60 loadouts, four finishes, bipeds and quadrupeds.

Try **Rampart** in **Clay**. Compare **Left** and **Right**, select **RMP-B / Breach**, then orbit slightly above a shoulder. The guns overlap in a true profile. The extra angle reveals which barrel moved. Click a mount to check its recoil, try **Walk** and **Fall**, then use **Save view** to export a PNG.

## Run from source

Use Node.js 22.13 or newer and npm. The viewer runs without Blender or a model service.

```sh
git clone https://github.com/karmiphuc/AnyMechs.git
cd AnyMechs
npm ci
npm run dev
```

Open the local URL printed by Vite. Use `npm run package` to rebuild the standalone `results/AnyMechs.html`. The project keeps generated files under `results/` and `dist/`.

## Use the skills

Read the guides directly or install them into a project's skills directory. Run this from the checkout and replace `../my-project` with the destination project.

```sh
node tools/install.mjs ../my-project/.agents/skills --companions
```

The installer lists every directory it adds or skips. It leaves existing skills untouched. Omit `--companions` for just the three AnyMechs skills. Add `--performance` for the optional guide to faster scenes and games, and `--patina` for the optional guide to props and metals drawn by [Patina](https://github.com/Kim2091/patina-toolset). Installing the guides does not start Blender, install add-ons or run external services.

| Skill | Start here |
| --- | --- |
| [`$anymechs`](skills/anymechs/SKILL.md) | Match a brief, recover the profile and depth, separate armor from mechanical parts, place four hardpoints and review clay before paint. |
| [`$anymechs-stl`](skills/anymechs-stl/SKILL.md) | Inventory shells from an STL or ZIP, choose pivots, mirror a part and build a joint-local mesh with near and far index buffers. |
| [`$anymechs-motion`](skills/anymechs-motion/SKILL.md) | Check planted feet, actuator travel, turns, recoil, limb loss and collapse. |
| [`$anymechs-performance`](skills/anymechs-performance/SKILL.md) (optional) | Benchmark a scene or game full of models, then cut its loading time, simulation, triangles and shadows without changing the result. |
| [`$anymechs-patina`](skills/anymechs-patina/SKILL.md) (optional) | Build a static prop as glTF, or draw a new tiling metal, with Patina when it is installed. Nothing else here needs it. |

A starting prompt for a new build

> Use $anymechs with my turnaround. Preserve the cockpit depth, heel and shoulder spacing. Give me clay views from the front, both sides, back and top at one scale. Use $anymechs-motion to check the knees and gun clearance before applying chipped enamel over steel.

The [hero review guide](skills/anymechs/references/hero-review.md) follows [PSDWizzard's Bruiser study](https://github.com/kenneth705/hero-skills/blob/6e89c9561ffab0132f4aeb7da8c62a154c5a48b0/articles/bruiser-part-1/README.md). It connects the [AnyMachine pipeline](companions/anymachine/PIPELINE.md) and [hard-surface notes](companions/anymachine/hardsurface/NOTES.md) to three bundled skills.

- [`$hero-target-loop`](companions/hero-target-loop/SKILL.md) sets the target, cameras and part-by-part review.
- [`$anymachine-hero`](companions/anymachine-hero/SKILL.md) checks form, mechanical detail and geometry budgets.
- [`$anypainter-texturing`](companions/anypainter-texturing/SKILL.md) builds material stacks and checks the finish. The [painting guide](skills/anymechs/references/painting.md) covers the viewer shader and an optional offline bake.

## Reproduce the review

The browser commands use an installed Chrome through Playwright Core. Set `CHROME_BIN` to a Chromium executable or `BROWSER` to a Playwright channel such as `msedge`. Blender commands use Blender 5.2 on PATH, the standard Windows 5.2 installation, or the executable named by `BLENDER`.

### 1. Lock the reference

```sh
npm run check -- Rampart
npm run review -- Rampart results/r01 --phase clay
npm run review -- Rampart results/r01 --phase paint
npm run review -- Rampart results/r02 --fit RMP-B --cameras results/r01/cameras.json
```

Inspect the [clay sheet](docs/clay.jpg) and [paint sheet](docs/paint.jpg). Each pass writes 18 PNGs, a contact sheet and a rig record. The first five views share an orthographic scale. A second pass checks the mesh, pose, mounts and renderer against the first. Keep each round and choose a new folder for another fit.

### 2. Compare the refit

```sh
npm run compare
```

With Chrome and Blender installed, this command generates the stock and Breach views, a hinge test and `evidence.json` in a fresh `results/comparison-*` directory. Both fits share a camera plan, pose and finish. The [offset and top views](docs/occlusion.png) separate the barrels without changing the measured profiles. The [landmark test](skills/anymechs/references/hero-review.md#measure-the-posed-rig) shows why the front view alone misses a 207-pixel shift in muzzle depth.

![Stock and Breach compared in clay and paint at identical scale](docs/profiles.png)

### 3. Inspect a print part

[Generate the sample hinge](examples/knuckle.mjs) or follow the [print-bed guide](skills/anymechs-stl/SKILL.md) with your own source. The [recipe](examples/knuckle.json) sets a 12-degree normal split to keep the bevel from rounding the flat bearing face. The mirrored copy reverses winding. Compare the opening at 896 and 140 triangles before choosing the distance at which to switch.

![Hinge from five directions, with the source and mirrored near and far meshes](docs/hinge.png)

### 4. Lighten a walker

```sh
npm run lighten -- Rampart
```

Prints how many triangles the walker needs at 40, 80, 160 and 320 m for a surface error of about one pixel. The [script](skills/anymechs-performance/scripts/lighten.js) works on any Three.js mesh with normals.

## Run the tests

| Command | Coverage | Needs |
| --- | --- | --- |
| `npm test` | Geometry, cameras, motion, contact, damage, skill install and companion file integrity | Node |
| `npm run check -- all` | All 60 fits, hardpoint transforms, movement and rendering budgets | Node |
| `npm run test:browser` | Production viewer, five viewport sizes, all chassis, controls and PNG export | Chrome |
| `npm run test:offline` | Same suite on the single HTML file with the browser offline | Chrome |
| `npm run test:blender` | STL inventory, mirrored winding, normals, pivots and safe output | Blender |
| `npm run audit:rig -- 12 101` | Rampart geometry in Blender at 101 screen pixels per metre | Blender |
| `uv run --script tests/paint.py` | Compose the [seven-layer enamel plan](examples/armor-plan.json), validate it against the upstream schema and reject a broken layer | uv, Python 3.11+ |
| `node tools/portraits.mjs` | Regenerate the chassis gallery in a new `results/portraits` folder | Chrome |

The viewer paints with a real-time Three.js shader. The paint test validates the offline recipe. Baking a complete texture set requires a separate [AnyPainter installation](https://github.com/kenneth705/anypainter), an appropriately prepared mesh, material inputs and a supported runtime. See [third-party notices](THIRD_PARTY.md) for the exact upstream revisions.

## Reuse

The original code, guides, model generators and demos are under the [MIT License](LICENSE). Keep the copyright and permission notice with copies or substantial portions. The upstream skills, textures and fonts keep [their own notices](THIRD_PARTY.md).
