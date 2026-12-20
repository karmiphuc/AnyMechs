# Review gate: an independent check before the user sees anything

**Why it exists.** On 2026-11-28 two Shell looks that barely differed from the source were shown to Kenneth as
results. The author had even noticed they were "too subtle". Kenneth: *"If you didn't notice that and you thought it
was done, then you need to spin up a secondary agent that should be doing reviews to go ahead and check your work
against what it should look like."* The author of a look is the worst judge of it, so every version a user will see
first passes a reviewer with fresh context.

## When
- Before showing the user any render, comparison or export.
- After every 4K run.
- Optionally on 1K iterations when you're unsure.

## How
1. Run `scripts/qa_check.py --job <job> --version <version> --brief-intensity <light|medium|heavy>`.
   Fix any automatic FAIL and rerun before sending renders to the reviewer. The per-view visible-change metrics
   are under `measurements.visible_change` in `qa/<version>.json`.
2. Spawn a reviewer subagent. Use a fresh agent, not a fork: it must not inherit your reasoning. Use the strongest
   taste model available (opus). Give it **only** these:
   - the brief (`brief.md`: the user's words and the reading);
   - the reference the look must match, if any (a user's Painter renders, an approved earlier version, a concept image);
   - the source-vs-weathered comparison renders, every view;
   - the per-view visible-change metrics and the calibration lines from the top of `visible_change.py`;
   - `references/lessons.md` and `references/failure_log.md` (what this user's reviews have taught us, and every
     mistake caught so far: check the result doesn't repeat any of them);
   - the `qa/<version>.md` table from `qa_check.py`.

   Do NOT give it your own assessment or the stack. It judges the picture, not the intent.
3. Ask it to answer, view by view:
   - Does it look textured and weathered as the brief describes, **at the overview distance** and in close-ups?
     A user who glances at the overview must see the change immediately.
   - For each item in the brief (each surface or effect the user asked for): visible? where? convincing?
   - Placement: wear on edges, dirt in cavities, dust on tops, streaks running down. Any noise blobs, camouflage
     patches, static, or seams?
   - Material read: roughness believable? Paint versus metal versus rubber distinct? Did any colour turn wrong
     (grey parts turned white, everything sepia)?
   - Compared with the reference, if one exists: what is clearly weaker or different?
   - Verdict: **PASS** or **FAIL**, then the top three fixes in order, each naming the area of the model.
4. On FAIL, fix, rerun, and review again with a new reviewer. Don't reuse one that has seen the old version. Stop after
   about four rounds and tell the user honestly where it stands, attaching the reviewer's last verdict.
5. On PASS, show the user the renders. Mention the reviewer's remaining notes and the numbers in one line, for example
   "reviewer: pass; overview 52 % of the model visibly changed".

## Reviewer prompt template
```
You are reviewing a texturing/weathering result before it goes to an art lead. Be strict and concrete; you are the
last check. You have not seen the work in progress.

Brief: <paste brief.md>
Reference (what it should look like): <paths or "none">
Renders (source vs weathered, same cameras): <paths>
Visible-change metrics: <visible_change.json> (calibration: heavy wear that was approved ≈ strong_frac 0.5,
mean_dl 28 on the overview; rejected-as-untouched ≈ strong_frac ≤ 0.17, mean_dl ≤ 16)
What this art lead has asked for before: <paste references/lessons.md>

Look at every image (Read the PNGs). Answer: overall read at overview distance; each brief item (visible / where /
convincing); placement problems; material and colour problems; differences from the reference; verdict PASS or FAIL;
top 3 fixes with locations. Under 300 words.
```
