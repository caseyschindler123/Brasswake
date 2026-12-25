# Character point spending and creature defeat

**Planned for Main Storyline Progression Mechanics.** Casey requested both changes in that release after the save hotfix. Keep the active hotfix unchanged. Reconcile against its verified source before integration. No independent publication.

This change is complex because the preview must never spend points prematurely, misrepresent an attribute or skill budget, or bypass confirmation after another change.

## Scope and acceptance

- [ ] Reuse the Character page, its four existing skill groups and point commands. Support independent disclosure, compact ranks, a small inline +N and clear available counts for skills and attributes. Keep the technique, statistics, advancement and retraining routes reachable.
- [ ] Keep the level control visibly marked while either budget has points. Preview additions immediately. Undo and Reset must restore the preview. Only review and confirmation may change the stored rank. Test separate budgets, caps and stale or refused drafts.
- [ ] Remove the rising white effect on creature defeat. Use a tiny, brief dark red ground mark for known living creatures only. Preserve the body, loot, fall sound, respawn and all player-death behavior.
- [ ] Check the exact local changes with focused tests. After browser capacity clears, verify touch and keyboard behavior, opening details, actual pickup and representative creature types. Review portrait, landscape and desktop captures. Keep existing test deadlines and record device limits.
- [ ] Hand the isolated changes and verification record to the Storyline coordinator. Require the full applicable review against the eventual live baseline and link the hosted record when released.

## Local implementation and checks

The isolated implementation starts at `c67a517a`. Combat and Magic start expanded. Crafting & Gathering and Thievery start closed. All four groups use the existing menu disclosure behavior. Both portrait and landscape keep the 44 px hit areas. The two landscape columns use separate groups. Retraining retains its signed before/after display and its own charge. The new preview reads the existing draft and never commits it. Creature marks last 320 ms, with no rising sprite or new asset. Other families, the guided gull and player deaths get no new mark.

- [x] The original code failed the preview, single-touch disclosure and creature mark tests. All three now pass. A broader run found a missing attribute budget in a skill-only host. Corrected that case and verified draft deductions for both budgets. A new control caught a changing accessible name on Skills. Keeping the number in the accessible description preserves navigation by name during the introduction. All 388 tests across 20 focused Node suites passed, with no skips. The build and whitespace checks passed.
- [x] Reviewed Chromium captures at 390×720, 720×390, 844×390 and 1280×800. A touch on + displayed 41 for a rank of 40 and a +1 beside the name. Checked touch collapse, keyboard reopening, opening Crafting & Gathering, Reset, and a Strength preview. Condensed the landscape header after the initial capture. Final developer evidence must include the captures.
- [ ] After browser handoff verify phone Chromium, phone WebKit and desktop Chromium. The three inventories each registered 639 cases before integration. Recompute from Storyline's exact source. Include the shared equipment draft, compact character views, compact top bar, both first-level motion variants, saved fishing investment, hart interaction, corpse gold and the create/query/export/import flow. Include the player gallery M037–039 and M042–045, plus Journal and combat coverage. No time limits, approved skips or art references changed. The hosted player flow also opens Crafting & Gathering before checking Alchemy, including after reload.
- [ ] Verify the reviewed hotfix's scene, mountain, audio and save protections through integration. Keep Storyline's own approvals and release gates. Neither device testing on a physical iPhone nor a live release is claimed here.
