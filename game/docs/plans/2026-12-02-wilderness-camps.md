# Wilderness camps and December 2 playtest fixes

Published and verified on 2026-12-02. [Release history](../RELEASE_HISTORY.md#wilderness-camps-and-playtest-fixes)

## Scope

Refresh the sixteen existing named lairs and concentrate existing surface creatures into a seventeenth through twenty-fourth site, one additional hunting ground per region. Use separate habitat and patrol areas inside each camp, distinct painted landmarks, and optional higher-Circle encounters at Wreckers’ Beach, the Bog Witch’s Circle, the Marauder War Camp, the Dragon Roost and Troll Hollow.

Use the battle SQL workspace for playable query prompts, including the lockpicking and forcing flows. Retain each action’s own validation, odds, submit and result behavior. Audit the entire raised-rock layer and the southbound approach to Brackwater. Keep travel and scenery clear where rock art would overlap them and align blocked tiles to the painted rock. Raise footstep gain modestly and check the in-game effects and music mix.

## Implementation milestones

- [x] Record authored camp artwork, per-site inhabitants, placement conditions, approach, spawn homes and leader tiers for all eight regions.
- [x] Verify stable lair identities, separate encounter pockets, walkable approaches and regional populations in world generation. The former lair spawn keys carry forward recorded lifecycles.
- [x] Exercise the shared workspace through lockpicking and forcing, contract help, dojo practice, battle, fishing, poker and the Ledger sandbox.
- [x] Audit the world’s raised rock footprints and verify the mountain passes, flat-rock walking, Brackwater ferry approaches and all four bidirectional ferry routes in Chromium and WebKit.
- [x] Verify loaded footfall gains, quiet cold fallback, surface routing and independent sound controls.
- [x] Open all 24 camp captures at 390×720 and desktop sizes. Inspect the packed landmark art, lock workspace and mountain path captures.
- [x] Finish the exact-commit release gate and verify the public commit, HTML hash and player flows.

The [layout definitions](../../src/creatures/wilderness_camps.js) record roster groups and footprints. The [source receipt](../../../arttools/wilderness_inputs.json) records prompts, crops and source hashes for all eight sheets.

The [first release run](https://github.com/caseyschindler123/Brasswake/actions/runs/46851922340) caught an action label regression in the shared editor. The fix restores **Answer** for rival duels. The duel, theft and lockpicking regressions passed locally in phone Chromium, phone WebKit and desktop Chromium after the repair.

The same run found that the Return-key test still opened the old Columns panel. The updated test opens Tables in the shared workspace and still checks that Return inserts a newline while the reference remains open. It passed in all three local browser profiles.

The [second release run](https://github.com/caseyschindler123/Brasswake/actions/runs/46862842207) exposed a draught scenario timing issue in WebKit. The setup now waits for the enemy to finish returning before it checks that re-engagement succeeds. It still measures the healing, resources, and the subsequent enemy hit. The repaired scenario passed in all three local profiles.
