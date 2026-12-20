---
name: anymechs-stl
description: Inspect supplied binary or ASCII STL files and ZIP print beds, separate rigid shells, and bake joint-local meshes for articulated walkers. Includes a Blender packer and a Node and browser reader.
---

# From print bed to joint

Start by identifying the usable parts, their provenance and the intended scale. Preserve the supplied archive. Keep a neutral view of the assembled source for comparison. Use `$anymechs` for the shape and finish, and `$anymechs-motion` to test the pivots. The packer preserves the chosen pieces and transforms. It cannot invent a skeleton, repair a fused hand, or recover missing UVs.

## Inventory

Use Blender 5.2 with bundled NumPy. Substitute the path of this skill's `scripts/stl_parts.py` if installed elsewhere. From an [AnyMechs checkout](https://github.com/karmiphuc/AnyMechs), try the generated sample or pass your own STL or ZIP as the final argument. Use a fresh output directory.

```sh
node examples/knuckle.mjs results/hinge
blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python skills/anymechs-stl/scripts/stl_parts.py -- results/hinge/hinge.stl
```

Read stdout lines beginning with `{` as JSON. Shells are zero-based within each plate. They share exact vertices and are sorted by original triangle count, largest first. Ties follow vertex order. `dropped` counts collapsed faces. The helper reads ZIP entries in memory. Check archive sizes before processing large or unfamiliar print beds. Duplicate plate names are ambiguous.

Inspect the plate from the front, both sides, top and an oblique view. Match flats, bearings, bores and left/right armor. Keep useful small pins and optics. A fused arm may need a manual split at the hinge, capped seams and a new clevis. Inspect again after exporting separated parts. Match the working scale to the assembled sole-to-roof dimension. A print origin rarely lies at a pivot.

## Pack and verify

The sample treats one print millimetre as 0.02 scene metres. Its 84 by 38 by 12 mm plate becomes 1.68 m long, 0.76 m deep and 0.24 m thick. It uses the same rigid shell for two opposing bearings. One entry from `examples/knuckle.json` looks like this.

```json
{
  "metres_per_unit": 0.02,
  "parts": [
    {"file": "hinge.stl", "shell": 0, "joint": "left", "paint": "ivory",
     "pivot": [0, 0, 5], "rotate": [0, 0, 0], "mirror_x": false,
     "offset": [0, 0, 0], "tier": 0, "near": 1400, "far": 140, "sharp_degrees": 12}
  ]
}
```

- Use exact ZIP member paths or the standalone basename. Subtract the print-unit pivot. Apply Blender XYZ Euler rotation in degrees. Map `[x,y,z]` to `[x,z,-y]`, scale to metres, optionally mirror local X with corrected winding, then add the joint-local offset in metres. Add the joint origin once in the host.
- Surface IDs apply to a piece. Choose a material role for armor, frame, seals, glass and optics. Partition pieces before baking if they need separate finishes.
- The default split angle is 42 degrees. On this sample it smoothed the bevel normals across the plate, tilting them by almost nine degrees. A 12-degree split isolates the chamfer while keeping the bore's 7.5-degree steps smooth. Compare a grazing clay view before choosing an angle for another piece.
- Tier 0 carries the silhouette, tier 1 adds midrange detail and tier 2 is close only. Give tiers 0 and 1 positive near and far triangle targets. Check the actual counts. Very thin facets can collapse after quantization. Split oversized blocks, recenter misplaced pivots or reduce detail before retrying.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python skills/anymechs-stl/scripts/stl_parts.py -- results/hinge/hinge.stl --recipe examples/knuckle.json --out results/hinge/hinge.mesh
npm run test:blender
```

The output is exclusive. The automated test generates a new example each run. It checks both levels, mirrored face normals, transformed pivots, paint IDs and refusal to overwrite.

## Read the result

```js
import { readFile } from 'node:fs/promises'
import { readPack } from './skills/anymechs-stl/scripts/read-pack.mjs'

const { surface, blocks } = await readPack(await readFile('results/hinge/hinge.mesh'))
for (const b of blocks) console.log(b.joint, surface[b.paint[0]], b.near.length/3, b.far.length/3)
```

The gzip payload starts with an aligned JSON line holding `surface` and `parts`. Each block is `[joint, tier, vertexCount, nearIndexCount, farIndexCount]`. Its 12-byte vertex holds three signed int16 coordinates at 2048 units per metre, three signed int8 normals divided by 127, then one byte each for paint, shade and projection axis. Near and far indices are little-endian uint16. Reserve separate readers for unrelated pack formats.

Bind each block to a named bone and resolve every surface explicitly. Reject a missing key unless it is an intentionally replaced part. Put a permanent trunnion on its hinge and the barrel on the slide. A refit should leave the trunnion attached. Keep both hydraulic pairs moving even when covered. Test a held receiver, the alternate fit, restoration, muzzle travel, support loss and two independent copies. Compare the actual reduced shape and material against the uncut reference.
