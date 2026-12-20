# Lessons from art reviews (why the recipes look the way they do)

These come from Kenneth (the author) reviewing Stilt between 2026-11-24 and 11-28, and from a teardown of his own
Substance Painter texturing of the same asset. Use them as defaults. A user's explicit instruction always wins, but say
when it contradicts one of these.

## What reads as "real"
- **Placement must come from the shape, not from noise.** Wear sits on convex edges (curvature), dirt in concave
  seams and occlusion (cavity/AO), dust on up-facing surfaces (world normal), corrosion low and below sources
  (position, drip streaks), and wear on thin parts (thickness). Noise only breaks those masks up. Big blobs placed by
  noise alone (v1's cellular rust spots) read as fake.
- **Treat a material set as one continuous surface, not separate meshes.** Wear, dirt and streaks must flow across
  touching or overlapping parts. World-space evaluation gives you this for free; never break it with per-object
  randomness unless you mean to.
- **Every repeated part should differ.** Painter on stacked UVs gave four identical legs. Our world-space noise fixes
  that. Keep it.
- **Roughness is where realism lives.** Worn enamel sits around 0.45–0.7, rust 0.75–0.95, worn bare steel edges
  0.3–0.5 with metallic 1. A gloss of 0.05 (what PATINA produced for "enamel") looks like wet plastic.
- **Wide chips need broad curvature.** Fine curvature only finds hairline edges, and on its own the chips read as a
  dotted line. Combine `curvature: broad` (panel rims) with fine (sharp edges).
- **Drip/runoff sources must be tight** (chips, seams, bolts). A broad AO/cavity source smears streaks over everything.
- **Noise scale has to suit the asset and the texel size.** About 15 texels is the minimum feature size. On a 30 m
  walker, chip breakup works around 0.3–0.6 m and patches around 2–4 m.

## Applied graphics (posters, decals, logos)
- In Kenneth's file the poster colour layer is **Tri-planar, Multiply at 71 %**, and the clay, dust and dirt sits above
  it, mostly on Multiply. The graphic reads as printed into a weathered surface, not pasted over it. Put graphics on
  Multiply, under the wear and deposits.
- **Graphics must wrap over the tops.** Don't mask graphics away from upward faces or by a light/up direction. Kenneth
  flagged exactly that ("it's like there's a mask done by the light"). Use `projection: upright` + `upright_top: true`.
- Fade them for age (HSL sat about −0.5, light about +0.18); tear them with the same edge-wear and grunge masks as the paint.
- A beige layer on top of graphics must be on **Multiply**, not Normal. Normal blend paints over the graphic and hides
  it. Kenneth asked for this directly.

## Tone
- Stacked beige Multiply films (washed, sheltered, general tone, dust) add up to a warm sepia cast. Kenneth's own
  result is cooler and whiter with a pink tint. If the brief says "clean white" or similar, cut those films down first.
- Rust: Kenneth asked for 30 % less than our first heavy pass. When unsure, start lighter on rust.

## Intensity
- The first universal-skill runs on Shell were rejected as "doesn't look like you started yet". They changed only
  about 10 % of the visible pixels strongly. Kenneth's approved Stilt changed about half. When the brief says used,
  worn, abandoned or weathered, the change must be obvious at overview distance. Start strong and pull back if asked;
  "too subtle" is the failure to fear, not "too much".
- Dust on **Multiply** can't lighten dark metal. Use Normal or Screen blend for light dust over dark surfaces, and
  keep Multiply for films over light paint and graphics.

## Relief (height → normal)
- Kenneth: *"Did you apply the height displacement like we did in Substance? Because it doesn't look like it."* Our
  heights are in real metres and were far too small: a 1 mm poster height and 1.5–2 mm chips gave a normal map flat on
  more than 90 % of texels. His Painter export tilts the normal by a median of about 32°.
- What fixed it on Shell v08 (normal tilt p50 7° / p90 16° at 1K, more at 4K):
  - Poster/graphic height of about 2.5 cm (`height_scale_m` 0.025, `height_zero` = the height map's median).
  - Chips 4 mm deep, flakes 6 mm deep; rust material normals at full opacity.
  - **A fine surface-relief layer on every painted surface**: height and normal only, all other channels off.
    Painter's look gets most of its normal from layers like Clay Earthenware, Plastic Dusty bumps and paint grunge
    heights; broad soft height (posters) gives almost no slope.
- Check it: `scripts/normal_strength.py <set>_normal.png`. Compare with the reference's normal map when you have one.

## Thin-shell plates
- Armour made of separate open plates (Shell) has rims that are open mesh borders. Curvature can't see them, so edge
  wear stays empty. Bake `rim_distance` (`bake --maps rim_distance`) and set `rim_weight: 1`, `width_m` 0.03–0.12 on
  the `edge_wear` generators of chips, flakes and rust-bleed sources. Check with `mask-preview` that chips land on the rims.

## Gravity streaks on busy geometry
- Drip/runoff streaks start at rims, chips and cavities. Where parts are small and dense (legs, joints, machinery),
  sources are everywhere and the streaks merge into a solid coat: Shell's white leg plates turned uniformly rust-brown
  (v12–v14; failure log #12 repeated twice). Limit streak layers by region (a `position_gradient` multiply, or
  targets) and keep them at about 0.3 opacity on dense parts. Find the culprit with `mask-preview` on the suspect layers
  instead of guessing; changing rim widths didn't help.

## Keep the source palette
- When materials share one texture atlas, the material ID doesn't tell you the colour: grey plates tagged "Ceramic"
  turned white. Run `bake-source` and start the plan with the `source_base` recipe, then weather on top.

## Process
- Look at a 1K preview before every 4K run (about 10 s for the engine, plus about 15 s to render). Show the user 4K renders
  side by side with the source, or with their reference, from the same cameras.
- Change one thing per round when the user is steering, and name the layer you changed.
- Never claim the user accepted something they didn't say. "Looks good, now do X" is approval of that version.
