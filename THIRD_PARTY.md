# Sources and licenses

[AnyMechs](LICENSE) covers the workshop's original work under MIT. The files below retain their authors' terms. The generated demo renders use the included procedural models and materials. The print example generates its own STL.

## Workshop companions

| Upstream source at the pinned revision | Contents and notice |
| --- | --- |
| [Apekshik Panigrahi, AnyMachine](https://github.com/apekshik/anymachine/tree/13dfead28a5a09d1d5c80091ece1d0862deee2b7) | [Pipeline](companions/anymachine/PIPELINE.md) and [hard-surface notes](companions/anymachine/hardsurface/NOTES.md). [MIT, 2026 Apekshik Panigrahi](companions/anymachine/LICENSE). |
| [Kenneth Loebenberg, hero-skills](https://github.com/kenneth705/hero-skills/tree/6e89c9561ffab0132f4aeb7da8c62a154c5a48b0/.claude/skills) | [AnyMachine Hero](companions/anymachine-hero/LICENSE) and [Hero Target Loop](companions/hero-target-loop/LICENSE), guides, helpers and references. MIT, 2026 Kenneth Loebenberg. |
| [Kenneth Loebenberg, AnyPainter](https://github.com/kenneth705/anypainter/tree/cc3873b4ffcdc667a2759e9bdeb9962dc6b90a6e) | The `.claude/skills/anypainter-texturing` skill, scripts, recipes and the upstream `schemas/weathering_schema.py` placed alongside the skill. [MIT, 2026 Kenneth Loebenberg](companions/anypainter-texturing/LICENSE). |

[PSDWizzard's post](https://x.com/PSDWizzard/status/2131151980529860790) and [the Bruiser article](https://github.com/kenneth705/hero-skills/blob/6e89c9561ffab0132f4aeb7da8c62a154c5a48b0/articles/bruiser-part-1/README.md) informed the review method. The production article, its artwork and the external example models remain at their sources.

[The companion manifest](companions/sources.json) records the upstream commit and original Git blob ID for each file. `localOverrides` records three adaptations. The Hero Target Loop discovery description was shortened to fit the skill metadata limit. The AnyMachine pipeline and hard-surface notes link to five files at the pinned commit in place of local references to omitted material. The upstream license files are copied verbatim. Run `npm test` to verify the local files.

The bundled helpers include optional Blender bridge tools and examples written for other operating systems. Inspect those scripts and the upstream setup notes before using a bridge. The workshop tests run Blender in the background with factory settings. The installer only copies files.

## Viewer

| Component | Terms |
| --- | --- |
| [Three.js](https://github.com/mrdoob/three.js), including the addons used by the workshop | [MIT](public/licenses/three.txt) |
| [Barlow Condensed](https://github.com/jpt/barlow) supplied by Fontsource | [SIL Open Font License 1.1](public/licenses/barlow-condensed.txt) |
| [IBM Plex Mono](https://github.com/IBM/plex) supplied by Fontsource | [SIL Open Font License 1.1](public/licenses/ibm-plex-mono.txt) |
| [Poly Haven Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate) and [Rusty Metal Sheet](https://polyhaven.com/a/rusty_metal_sheet) color, packed surface and OpenGL normal maps in `public/material` | [CC0](https://polyhaven.com/license) |

The static build carries the [viewer notices](public/licenses/NOTICE.txt) in `licenses/`. The single-file viewer embeds those notices and the license texts under `id="licenses"` in its HTML. Development dependencies and their versions are recorded in [package-lock.json](package-lock.json).
