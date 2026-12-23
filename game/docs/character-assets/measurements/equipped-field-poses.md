# Equipped field pose measurements

The [six equipped sprite corrections](../../plans/2026-12-20-equipped-sprite-corrections.md) shipped in the [December 22 Seasons release](../../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods). The comparison source is `d3a72cc5`. W30 study revision `W30-940f105eb2791a` remains the raw painting control.

## 22 December 2026 · Combined build

Desktop Chromium at `f883015e` covered both equipped actors in sunlight, snow and moonlight. See the [world review](../../plans/2026-12-20-world-design.md) and [lighting checks](../../plans/2026-12-20-seasons-and-rebalance.md#evidence-register) for the tested revisions. Phone checks used emulation. The original art approvals and measurement controls below remain unchanged.

## 20 December 2026 · Local review

The [runtime template](../../../tools/character-armed/runtime.js) owns the new measurements. `sleeveTracks` indexes male walk, female walk, male run and female run separately. The first tuple gives shoulder X and the shoulder, cuff and hand Y values. Each following array gives X by key. The rendered sleeve and forearm use their own measured lengths and the same joint. The previously hidden flank uses neighboring garment pixels and the leg spans below the fingers. At high magnification this narrow strip can look softer than the original painting. Review changes to the underlying crop against the full stride before reusing these values.

The opposite palm uses native observations with local skin refinement. Far-side occlusion, raised wrist, and two-handed stow are separate states. The `palms` samples cover every other gait key and the attack landmarks described in the template. The fixed hair cleanup for side views must not erase the rear arm. Tint the raised grip before restoring foreground fingers. Keep visible contact at the rear archer's string even where it overlaps the skull.

The original standing, walk, run and attack controls from the private viewer matched all 2,128 routes and 20,080 raw frames. The clothed pass retained 22,448 grip checks and 15,712 projected support checks. The first integration run lost contact in 6356 NE frame 7. Restoring the tinted contact patch passed the full rerun. Rebuilding the generated painter in check mode reproduced the candidate. Identity checks covered 36 exact references, 52 motion comparisons, 100 named views, 54 headwear and 40 action checks. Raw reference images, private studies and original grip pivots are unchanged.

- [Gameplay regression](../../../test/browser/arming.js) on the field renderer. Standard-to-Dark E run grip samples went from 49 of 118 and 28 of 124 warm pixels darkened to 118 of 118 and 124 of 124. Female E sleeve coverage rose from 117 to 247 of 288 sampled pixels. The male SW slash crown moved from (89.5,36.6) to (129,30).
- [Timing and registration checks](../../../test/character-armed.test.js) preserve primary palms, supports, aliases and frame clocks. A separate local sweep exercised 18,144 primary and secondary combinations at sampled phases including 3,072 stows. All 5,184 walk/run pairs moved relative to the waist. A nearby opaque pixel is only a contact screen. Inspect finger depth as well.
- Replay the six field cases with Dark short-haired tunic actors, frames 1, 4, 5 and 10. Use 6195 W, 6294 NW, 6199 E, 6196 SW, 6195 N with orb and 6198 NW with book. Compare the same actors under integrated weather and lighting. Visual inspection included 390 × 720, 844 × 390 and 1280 × 800. Field checks included 96 mounted/swim/return sequences, 384 swim frames and 16 casts. Browser emulation leaves physical phone testing open.
- The reviewed [method lock](../method-lock.json) covers the regenerated armed renderer at `0d55d1c8eea2` and [identity](../../../src/character_identity.js) at `4bf05cc3a42a` (normalized SHA-256 prefixes). The developer receipt binds these checks to the exact source revision. No new personal approval is recorded.

## Registration

Use native cell pixels, origin top left, x right and y down. The horizontal datum for the arm is half the cell width and the vertical datum is the measured crown row. Blade cells are 224 × 272 and haft cells are 256 × 256 for the affected gaits. Resolve handedness before transforming to the draw rectangle. Use the authored index with western phase already applied. Do not mirror a second time. Preserve the W10 foot contacts, 12 walk and 14 run steps, weighted strike holds and original weapon palm.

- W walk and run share the painted free sleeve and fingers across 14 blade and 11 haft routes. NW uses only the 11 haft routes. Retain far30 NW as the moving control. Measure shoulder, cuff, palm and reversal against the same body and foot phase.
- On the 288-pixel male SW slash, view 6196 frame 5 (index 4), the crown is near (129,30). The fist is at (116,18). The old silhouette scan picked the elbow near (90,37). Check neighboring frames and NW, W and female equivalents for accidental wrist or hair selection.
- On female E run 6199 frame 4, compare the visible rear sleeve and forearm against the original cell. On mirrored W equipment check the same region. Include the exposed wrist under the grip stamp in the skin comparison. Preserve cuffs and garment trim.
- Check N run orb and NW walk book at palm contact, reversal and return. Check a shield at its strap. When the hand passes behind the torso its attachment stays behind the torso too. Record the true stowed state separately.

Use the runtime template as the numeric source for each phase. The [gait register](../gait.md) identifies the approved movement references. Their historical coordinates use a different cell. Inspect [motion](../motion.md), [gear](../gear.md), [body](../body.md) and [hair](../hair.md) together.
