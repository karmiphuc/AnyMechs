---
name: anymechs-motion
description: Rig, animate and verify articulated mech motion. Use for planted feet, hydraulic travel, weapon recoil, limp and arm loss, passive limbs, weight transfer, dropped equipment and grounded collapses.
---

# Mech motion and support

Name the actual source pose and preserve its scale. Identify the load-bearing contacts, the driven joints and the free joints before changing a controller. Reproduce the same input, distance, pose, velocity, terrain and impact direction. For shape and materials use `$anymechs`.

## Powered

- Start from the unloaded rest angles. For an ordinary biped keep a little knee travel. For a reverse knee or a three-link leg preserve the intended bend and pole direction. Measure hip, knee, ankle and toe separately. A pose can pass a height check with a shorter thigh.
- Solve the foot in ground space. During stance the planted point should travel backward through the hip frame at ground speed. Separate lift, stride length and cadence. Sample acceleration, braking, reverse, turns, a slope and a step onto a ramp. At speed shorten the stance interval before the knee reaches full extension.
- Limit the pelvis by all planted legs before solving any knee. A quad needs the rear contacts and a phase offset between the opposing pairs. For an unusual stance, sample both axle paths through a turn. Keep toe pitch continuous through touchdown.
- Attach the cylinder base to the load-bearing parent and the rod end to the moving lug. Aim the pair after the leg solve. Plot pin distance over one cycle. Expose enough of the rod to read the movement. Leave material inside the sleeve at full reach.
- Parent the muzzle to the recoiling slide. Test pitch and yaw extremes against the ground, breastplate and shoulder returns. Verify a burst visits distinct tubes. Sample full recoil and the settled transform. The slide should return to the same stop at more than one simulation rate.

## Weight

- Give each planted foot its own place in the world until its turn to step. A foot placed from the hull's speed slides whenever the machine brakes, turns or is shoved.
- Let the hull sink after each footfall and nod a moment later. Scale the sink, dust, sound and camera shake with mass.
- Keep one foot of a heavy machine on the ground at all times. At speed lengthen the stride before quickening it. Light machines may leave the ground for a moment.
- Raise the heel early on a heavy leg, so the shin carries the foot and the ankle bends less.
- With more than two legs, lift them in an order that skips a neighbour. Any two raised feet then have a planted one between them.
- Test arms, skirts and shins against each other through a whole stride, twisted and aiming up and down, not just at rest. When a raised knee needs the room, fold the elbow, swing the arm out or lift the waist a little.

## Losing support

Identify the host's rules for disabled arms, legs and jets. The examples treat a missing arm as loss of its own equipment, a failed leg as a limp and two failed legs as collapse. Keep a transition local to one instance. Preserve socket indices and unaffected parts through detail changes.

1. Remove power from tracking, attacks and jets as applicable. Carry momentum into the hull. Keep the loaded foot planted during the initial buckle. Let the center of mass pass the edge of its support before rotating the hull over the real contact.
2. Distinguish integral guns from held objects. Integral guns hang on their pivots. Free limbs swing under gravity within joint stops, then lose energy through damping and contact. A released object receives the grip transform and velocity once. Remove it from hull support tests and prevent a later death from releasing it again.
3. Compute contacts from the rigid blocks near the ground, including a long gun tip. Exclude hidden or detached supports. A bent elbow touching soil can conceal an upright weapon. Use substeps for fast sweeps. Keep the body solve independent of decorative free joints.
4. Trigger dust and sound on contact. Verify the wreck settles, stays still while paused and does not jump on a distance switch. A slow-motion recording can reveal a heavy hull snapping to a preselected final angle.

## Evidence

In an [AnyMechs checkout](https://github.com/karmiphuc/AnyMechs), inspect `src/rig.js`, `src/rig/parts.js`, `src/rig/wreck.js` and `src/rig/passive.js`. Run `node --test tests/motion.test.js`. Use the viewer's Idle, Walk, Run and Fall controls on Rampart and War Ox. Rotate to each side and test the receiver slides. Compare the fall with a front and a rear support failure.

For a host integration record the lowest support point, time of first contact, travel until rest and a late resting pose on flat ground and a slope. Compare at 30 and 120 steps per second, with zero-time updates and a near/far transition. Separate measured checks from visual judgments. The workshop illustrates attached guns. A separate released-object simulation requires an actual host test.
