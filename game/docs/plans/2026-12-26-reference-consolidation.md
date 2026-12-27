# Current references and workspace closure

Complex local tooling and documentation change, 26 December 2026. No change to the published game.

## Baseline

Compare against [the verified game](../RELEASE_HISTORY.md#playtest-improvements-and-adjustable-sleep), source `f5df5675b74eddec35353244b82fbf7471368550`. At `b9100c74` the only subsequent changes were in architecture, gameplay, the release log and the playtest plan. Preserve art masters, measurements, approvals, local drafts and original test data. Keep historical edits separate from verified game behavior.

## Current reference map

[Documentation](../README.md) maps each subject to its owning guide and checks. For each future project, record the durable rule once, preserve exact art controls, and [close the registered source copy](../05_CODING_WORKFLOW.md#automatic-worktree-retirement) on verified completion.

| Area | Reconciliation against released inputs |
| --- | --- |
| Travel and places | Trace the charter, routes, river drift, stable destinations and Tallyport survey conversion to final player positions. The [town guide](../TOWN_DESIGN.md) uses the current road and lot positions. |
| Encounters and teaching | Check [gameplay](../02_GAMEPLAY.md) against the first lesson, practice, combat, mastery, regional readings and vaults. The eight expanded layouts use revision 7. |
| Persistence and plot | Keep the [sealed arch](../01_ARCHITECTURE.md#decision-log) separate from the authored expedition. The [scope correction](pilgrimage/EXPEDITIONS.md#december-23-scope-correction--controlling-decision) retired internal play there. Earlier roster deletion proposals are historical. |
| Art and writing | Use the [register](../character-assets/README.md) and [measured controls](../character-assets/measurements/registered-equipment-controls.md). Preserve rejected fishing work as technique and evidence only. [Pilgrimage](../pilgrimage/README.md) distinguishes manuscript and implementation. |
| Evidence and tooling | Scan every tracked Markdown document, including skills, instructions, historical plans, fit measurements and release records. Verify local Markdown destinations and headings. Keep the writing mirror byte-identical. Preserve shared decisions once and link to the owner. |

The review checked current guides, changed local material and subject-specific code. Historical plans retain their dates, original outcomes and limitations. An old test result or approval applies to its original revision. The link check cannot certify the accuracy of prose, an external site or a personal review.

## Open findings for review

- **Dungeon entrance.** The multiple-choice entrance in [game.js](../../src/game.js) can promise a keeper-guarded travel note. [The floor renderer](../../src/scene_dungeon.js) suppresses that pedestal for ordinary Pilgrimage floors and displays regional readings. The single-choice route goes straight in. Prefer updating the menu to describe the existing readings and vault condition. Restoring a quest objective would require a separate gameplay decision.
- **Regression coverage.** Historical checks exercised a cottage deed bought at an architect and placed across a region boundary, and a saved pier reaction after reeling in a catch. The current [journeys](../../qa/journey/) do not contain those exact end-to-end cases. Confirm expected behavior before adapting them. Neither feature was shown to be missing.
- **Fit evidence.** The [hair](../character-assets/hair.md) and [gear](../character-assets/gear.md) registers now cover six additional hair and eleven additional wardrobe jobs. Individual measurements and personal review links remain open where indicated, including soil contact for the hoe and grip for the crook. No new approval is implied.

## Validation and closure

The broader link check initially exposed an incorrect Journal image path and a retired tooling heading. Both references were reconciled. The completion fixtures first exposed missing reference enforcement and the missing non-game completion command. The CLI rehearsal also caught an incorrect fixture root. The corrected fixture exercises a genuine repository root with private local tools isolated from the checked-in game.

Independent review found that a reverted guide could pass a file existence check. A failing fixture reproduced missing enforcement. Both paths now compare the cited and changed guides with main and hold a legacy handoff without reference evidence.

Use the developer suite, the test inventory, the character and packed-art controls and a rebuild carrying the public source identity. Compare the package and served HTML with the verified release. Keep the exact final commit, test results, private evidence paths and closure receipt in the local project record. Repeat the tests after any correction and retain the original failure evidence.
