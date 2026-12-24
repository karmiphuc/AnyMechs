---
name: anymechs-performance
description: Speed up a Three.js or WebGPU scene or game full of articulated models. Use for slow loading, low frame rate, heavy simulation, too many triangles or draw calls, and growing graphics memory. Covers a repeatable benchmark, lighter shapes at a distance, model building in workers and checks that nothing changed. Optional and independent of the modelling skills.
---

# Faster scenes, same picture

Measure, change one thing, prove that the result is the same, keep it only if it is faster. The numbers below come from one game with about 100 different mechs in a battle, built with the same kind of rigs as this workshop. Yours will differ, so profile before copying a fix.

## Build the scoreboard first

1. Fix the work: the same seeds, camera, scene and number of steps every time. 24 short battles took about a minute and covered every mode.
2. Take a fingerprint of the outcome, such as every unit's final position and health. A faster simulation that plays differently is a different simulation, so its faster maths has to match bit for bit.
3. Keep an untouched copy of the project and let old and new take turns. Score code by processor time. Elapsed time mostly measures what else the computer is doing.
4. Time frames and loading on a real graphics card. Headless browsers often draw in software, and then the times mean nothing. Run one drawing job at a time.
5. For a drawing change, switch it on and off inside one running scene. Separate runs differed by more than most gains.

## Simulation

- Create every object of a kind with the same fields in the same order. Units had grown into 79 memory layouts, and going back to one more than halved the cost of a step. It was the largest single gain.
- Walk only the grid cells that a line crosses. Skip an exact test when a cheap one rules it out.

## Loading

- Build models in a few workers and transfer their buffers. Four workers were about twice as fast as one, and six added little, because memory was the limit.
- Start them while the scenery loads. Give each its next order in advance, wait for its ready message, and build on the page if a worker fails.
- Draw the empty scene once behind the loading screen, so that shaders and textures are ready before the first real frame.
- Together these took a large battle from about 20 seconds to 10. Small scenes hardly changed.

## Triangles

`scripts/lighten.js` makes lighter triangle lists over a mesh's own corners. The corners, normals and paint stay shared. Choose the error from the distance: `pixelError` gives the surface movement that covers about one pixel.

In an [AnyMechs checkout](https://github.com/karmiphuc/AnyMechs):

```sh
npm run lighten -- Rampart
```

- Keep bones and materials apart, and leave lamps whole. One lit corner on a joined plate lights the whole plate.
- Texture seams stop most simplifiers early. Allow collapses across them for shapes seen from afar.
- Give shadows a list of their own. Only the outline matters there.
- Clamp painted attributes in the shader. Under multisampling, a triangle thinner than a pixel is read outside its edges, and distant models flare up like lamps.
- Halving the triangles made frames 12 to 14 percent faster, not twice as fast. The rest was draw calls, poses and simulation.

## Shadows and poses

- With cascaded shadows, draw the nearest map every frame and let the far ones take turns while the camera is still. Draw all of them when it turns or travels.
- Pose far or hidden models less often. Keep the last pose on the graphics card in between.

## Tried and taken out

- Merging every far model into one draw. It saved 11 percent of the draws and made frames slower, 7.7 to 9.3 ms.
- Rewriting the busiest mesh-building loop. No measurable difference.

## Before calling it done

- Start the production build. Unit tests can pass while a missing import in the renderer stops the game from loading.
- Compare pictures at the same cameras. Look for flicker by drawing each view twice with the camera a few millimetres apart, through the same code path as the game.
- Change scenes several times and check that graphics memory settles at one level. Wait for background work first, or late arrivals look like a leak.
- Report what got worse too. In this case settled graphics memory rose by about a third.
