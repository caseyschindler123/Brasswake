# Optional town work in motion · 26 December 2026

Shipped. This is a complex presentation change. A correct query can fail the skill roll. Illustrating the grade instead of the roll would show the wrong result.

- [x] Compare the eight jobs in [VOICES](../pilgrimage/VOICES.md) with [the live narration](../../src/town_dialogue.js) and the actual settlement in `runTownWork`.
- [x] Illustrate both results for each of the sixteen routes inside the existing result. Reuse the field renderer and atlas cuts. Keep all state, payouts and controls with their existing owners.
- [x] Check the route matrix, wrong outcomes, motion and static presentation, real SQL input, retry, claim and reload. Inspect emulated 390 × 720 and desktop views.
- [x] Integrated verification and publication by the project owner.

Reduced motion and reduced effects show the settled moment. Syntax errors, leaving early and reporting back have no work scene. Failure to load illustration assets must leave the existing result usable.

## Local evidence

The first implementation at `f5e01249` passed the developer suite (181 checks in 28 files). Reviewed the inventory and ran the [drawing checks](../../qa/rules/town-work-scene.test.cjs) again at `1cb8b28f` after revising overlapping props and actors. All 32 final drawings differ and reject invalid route or result input.

Built `1cb8b28f` in the reusable verifier. The [shore journey](../../qa/journey/shore.cjs) passed on 390 × 720 WebKit and Chromium and 1280 × 800 Chromium. Inspected both results at each size. A correct query lost a controlled roll, the alternative route succeeded and collection paid once across reloads. No assertions, time limits or profiles were removed. Inspected a separate desktop gallery of all 32 final frames with the game's workers and a synthetic player. The other seven towns received renderer checks only. No physical phone test. These are short illustrations using existing poses and field art. They leave the playable map unchanged.

[Verified release and limits](../RELEASE_HISTORY.md#living-story-and-named-encounters) · December 26, 2026 UTC.
