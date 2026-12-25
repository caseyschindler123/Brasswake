# Character point spending and creature defeat

**Closed December 25, 2026.** Both changes shipped in the [verified release](../RELEASE_HISTORY.md#pilgrimage). See the [current coverage](pilgrimage/READINESS.md).

This change is complex because the preview must never spend points prematurely, misrepresent an attribute or skill budget, or bypass confirmation after another change.

## Scope and acceptance

- [x] Reuse the Character page, its four existing skill groups and point commands. Support independent disclosure, compact ranks, a small inline +N and clear available counts for skills and attributes. Keep the technique, statistics, advancement and retraining routes reachable.
- [x] Keep the level control visibly marked while either budget has points. Preview additions immediately. Undo and Reset must restore the preview. Only review and confirmation may change the stored rank. Test separate budgets, caps and stale or refused drafts.
- [x] Remove the rising white effect on creature defeat. Use a tiny, brief dark red ground mark for known living creatures only. Preserve the body, loot, fall sound, respawn and all player-death behavior.
- [x] Verify preview, reset, both budgets, disclosure and creature mark boundaries. Review portrait, landscape and desktop captures. See below for limits.
- [x] Hand the isolated changes and verification record to the Storyline coordinator. Require the full applicable review against the eventual live baseline and link the hosted record when released.

## Local implementation and checks

The isolated implementation starts at `c67a517a`. Combat and Magic start expanded. Crafting & Gathering and Thievery start closed. All four groups use the existing menu disclosure behavior. Both portrait and landscape keep the 44 px hit areas. The two landscape columns use separate groups. Retraining retains its signed before/after display and its own charge. The new preview reads the existing draft and never commits it. Creature marks last 320 ms, with no rising sprite or new asset. Other families, the guided gull and player deaths get no new mark.

- [x] The original code failed the preview, single-touch disclosure and creature mark tests. All three now pass. A broader run found a missing attribute budget in a skill-only host. Corrected that case and verified draft deductions for both budgets. A new control caught a changing accessible name on Skills. Keeping the number in the accessible description preserves navigation by name during the introduction. All 388 tests across 20 focused Node suites passed, with no skips. The build and whitespace checks passed.
- [x] Reviewed Chromium captures at 390×720, 720×390, 844×390 and 1280×800. A touch on + displayed 41 for a rank of 40 and a +1 beside the name. Checked touch collapse, keyboard reopening, opening Crafting & Gathering, Reset, and a Strength preview. Condensed the landscape header after the initial capture. Final developer evidence must include the captures.
- [x] The replacement review exercised the [household controls](../../qa/journey/household.cjs) on all three profiles. A local 720 by 390 touch check also confirmed the two previews and reset. The retired inventory was not replayed. No claim of one-to-one scenario parity or coverage of every loot and equipment combination.
- [x] Integrate the verified hotfix and retain the current save safeguards. Device checks used emulation and synthetic saves.
