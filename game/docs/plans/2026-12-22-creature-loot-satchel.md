# Creature loot satchel

**Released 2026-12-23.** [Verified release](../RELEASE_HISTORY.md#creature-loot-and-sql-feedback) · [Gameplay](../02_GAMEPLAY.md#7-rewards-the-faucets)

## Delivery

This change is complex because attacks, death and corpse expiry can now coincide with a pickup. Preserve existing reward and save rules and recheck the live claim on each tap.

- [x] Build the satchel layout, selection and Bag highlight in isolation.
- [x] Implement separate combat SQL feedback and live looting with guarded item transfers. Exercise expiry, interrupted selection and independent corpses in local logic checks.
- [x] After handoff, reconcile the verified baseline, review every affected test and run the selected checks including all three browser profiles.
- [x] Verify the published build and player flows, then link the release record.

Players can grab a valuable item immediately, inspect a drop at their own pace or leave the rest behind when another monster approaches. Time spent looting leaves the character exposed.

## Offline launch check

Two Linux WebKit launches in [review 51317980943](https://github.com/caseyschindler123/Brasswake/actions/runs/51317980943) failed at the first navigation after browser shutdown with the server stopped. The traces show a network failure after a ready download. They cannot identify which cache operation failed. A separate [instrumented run](https://github.com/caseyschindler123/Brasswake/actions/runs/51346341327) passed six consecutive launches. The same failure had been seen before this release.

- [x] Reproduce the failure path with synthetic cache misses and storage exceptions. Verify one fresh check of the active offline copy after network rejection. Reject incomplete copies, invalid HTML and failed client pins. Keep existing tabs on their own assets.
- [x] Run the unchanged stopped-server case, update and account checks on all three profiles. Require a fresh Comprehensive review and hosted checks. Keep the original cold-start cause open even if the mitigation passes.

## Arrival and save ownership

The calendar check missed a second tab’s marker in desktop Chromium on GitHub and again locally. Separate synthetic observations showed the arrival map timer and a sibling could both write revision 11 from revision 10. The marker survived that particular trial. The earlier failed traces do not identify a competing writer.

- [x] Save pending discoveries in the existing end-of-restore save. Test discoveries made by restoration itself and by the actual landing. Keep clean landings free of extra writes and keep ordinary movement deferred. Exercise refused and failed writes.
- [x] Require the visible map to be stored before one competing write. This failed before the fix on desktop. Require the stale owner to stop its clock and refuse saves, and the competing bytes to survive beyond the original timer.
- [x] Recheck all profiles, including save compatibility, cartography and world ownership. Separate cross-tab writes are still not an atomic transaction.

## Fishing banks and live checks

[Review 51357605669](https://github.com/caseyschindler123/Brasswake/actions/runs/51357605669) found a gathering node at 863,843 on the surveyed bank of f8-5. Initial nodes were placed before named fishing approaches received protection. This predates the satchel. Reserve the banks first and use the existing placement rules for both initial resources and respawns.

- [x] Force placement at that bank, then at its neighbour. The original code blocked the bank. The repair keeps the bank clear and the node available at initial placement and respawn.
- [x] Keep all 73 fishing destinations, actual timed hook input, visible rescue at 120 ms frame intervals and real Ward costs under review. The fishing fixture measures the preview frame before casting. The Ward fixture sets up bystanders before leaving town so an incidental pursuit cannot lock the loadout. Preserve real casting, combat and time limits.
- [x] Include all affected browser profiles, previous checks, the missing WebKit group and fresh Comprehensive review.

## Open and scatter the loot

Open a simple, worn leather satchel as soon as a creature dies with loot. Use minimal edging and loose item icons without visible squares. Start with nothing selected and no description. Skip the satchel for an empty drop.

Size the satchel automatically for the drop. Count each stack once. A pile of 12 gold uses one icon with a small quantity label. Draw the loot icons about 25% smaller than in the first loose-item mockup and keep their touch targets generous.

Randomize positions and angles for each new drop. Allow overlap, especially in a full bag. Show the entire pile at once, without scrolling, paging or an expand button. Keep part of every item visible and independently tappable, and keep stack counts legible. Preserve access to HP, movement and combat controls in both orientations.

## Selection in the satchel and Bag

Bring the selected item to the foreground, brighten its colors slightly and give it a soft, steady golden halo that follows its silhouette. The glow should trace a key's shaft and a bottle's curves. Leave surrounding items unchanged. Avoid a circular outline or pulsing animation. The mockup's **Next item** control is for comparisons only.

Use the same halo in the regular Bag. Darken the selected slot behind the icon for contrast against the parchment. When the player closes item details, return to the same place in the Bag with that item highlighted. Keep the Bag's grid, icon sizes and existing item actions.

## Inspect and collect

1. Tap an item once to highlight it immediately. Show only its name and one short detail along the bottom, such as **Healing draught · Restores HP**. Keep the icons in place as the description appears.
2. Tap the same item again to collect it or its whole stack. The selection lasts while the player reads. A quick double tap performs both steps and collects exactly once.
3. Tap a different item to transfer the halo and replace the description. Neither item is collected.
4. After collection, clear the halo and description. Keep the satchel size and all remaining positions and angles steady. A stray tap in an empty gap does nothing.
5. Close automatically after the last successful pickup. Closing early leaves unclaimed loot on that corpse until normal decay. Keep the same arrangement when reopening that corpse during play.

Omit Take, Take All, separate item detail screens and pickup confirmation dialogs from the satchel. Keep the optional five-second SQL feedback prompt independent. A correct answer shows **SQL ✓ 100%** with a green check. Opening, closing or ignoring that prompt must never claim loot.

## Combat stays live

Enemies keep pursuing and attacking. Taking a hit updates HP and leaves the satchel open with the same selection. If a second creature dies, keep the first satchel in place. The player can open the second corpse separately. Player death ends the interaction.

Limit live looting and two-tap collection to creature corpses. Preserve player remains, chests, SQL Boost pauses, drop rates, inventory limits, ownership and save rules. Validate the selected item and corpse again at pickup so an expired or stale selection cannot grant a reward.

## Local progress · December 22

The GitHub workflow owner confirmed isolated development can proceed while Seasons retains its release and browser workers. The release owner waited for handoff and reviewed the final delta against the published game, including overlapping combat, scene and test changes.

Before handoff, 474 focused Node tests across 21 files passed in a serial run with no skips. They cover randomized pile layout, exact drop identity, failed transfers, player and world changes, prompt expiry and returning from a review. All 26 edited JavaScript files parsed. Browser cases are prepared for real interaction, including HP loss, Boost, player death, recovery, persistence and opening two bodies independently. The verification record below covers capture review, browser checks and device limits.

## December 23 handoff and verification

The GitHub workflow owner confirmed Seasons closure on hosted b39a0ae9 and documentation tip 777260f0. Integration retained both gameplay decisions. Only the satchel, Bag return and optional combat SQL feedback are in this release. No save changes, generated art or separate tooling changes.

The 390×720 phone Chromium, 844×390 phone WebKit and 1280×800 desktop Chromium runs passed all nine targeted menu gallery journeys covering Bag details, enemy loot, personal remains and protected overflow. Reviewed phone and desktop captures. Reproduced two issues before fixing them. The returning HUD clamped gear scrolling by one row, and WebKit could lose the Worked solution tap. Exact Bag checks passed on all profiles after restoring the offset when the HUD settles. WebKit disclosure passed with the scoped touch handler. No physical phone tested.

Local release coverage binds the new pickup and feedback handlers to live combat, dungeon, inventory, query feedback and menu cases on all three profiles. Retain the broad fallback and all consumer files for shared declarations outside the current mapping. Keep the complete review for claim ownership and device revalidation.

## December 23 repair

Candidate 88ad2c47 passed the core checks and all eight local release-mode journeys. [Comprehensive review](https://github.com/caseyschindler123/Brasswake/actions/runs/51288302913) and the combined local run identified further work. Keep the first review and all failure evidence.

- In the new-player journey Tamsin's reward interrupted the third gull's loot. A focused regression reproduced the interruption. Defer automatic guide speech until the satchel closes, then offer the pending line once. Preserve pursuit, damage and the existing gift conditions.
- Correct the leftover reference to the removed creature bulk pickup control. Re-interacting with a stripped body must leave the satchel closed, display Picked clean and keep inventory unchanged.
- Full-limit timeouts affected Assist and the purse-lift journey. The wildlife trace showed 20 separate recorded clicks for one large drop. Use native double clicks in the shared collection helper, with a scoped observer checking the exact command, selection and remaining count between presses. A deliberately missing selection must fail. Keep the separate slow-tap paths, existing assertions and deadlines.
- Confirm returning to the Bag focuses the inspected ring, then close the Bag before the vendor test. On touch devices wait for the Close action to finish before reopening a body. Phone WebKit passed the corrected 1, 4, 8, 12 and 16 entry sequence, Assist 3 and the purse lift. Chromium and WebKit both caught a deliberately missing selection.
- The local writer stopped after 32 of 56 groups with 108 of 186 browser results recorded. Its private WebKit copy disappeared during a Windows low-storage cleanup. The installed engines and recorded artifacts still matched. Give the new review its own process-local temporary directory. Repeat all 186 initial local cases, add any other failures, and require a fresh full review for the guide and shared helper changes. No credit for unsealed logs.

### Additional checks before resubmission

A later phone Chromium result sampled the repeating attack, four pips and pressed state on different animation frames. Read those values on one frame and keep the actual automatic strike and query count checks. Phone WebKit's Dreamveil journey found the same Bag return as the vendor. Verify the timer is still paused there, then close the Bag and prove it resumes. The targeted WebKit journey passed.

The first local repair (bc4d85c9) passed the three third-gull, Assist and wildlife checks on each profile. The timed purse journey reached its final theft at the deadline on WebKit and desktop Chromium. Use the real Play control with a saved mage for this journey and read the pile geometry once. Check the command revision, actual first and second press and remaining count during collection. Keep all theft, combat, blocked respawn, replacement and new theft assertions. Desktop passed the isolated journey and both engines caught a missing selection. Preserve the failed evidence and check the new direct repair in full.

### December 23 · One scene loop during combat

The original [waterline job](https://github.com/caseyschindler123/Brasswake/actions/runs/51288302913/job/158433652352) needed 381 seconds for ten victories and timed out at 680 seconds. The first pickup improvements passed 489 focused tests and 12 browser checks on a0bb85e8, but a local waterline run still stalled after ten victories. Combat could open a satchel inside the scene tick. The registered page paused and resumed the scene and queued a callback, then the unfinished frame queued another. Three openings increased callbacks per refresh from one to four.

Keep drawing the frame and schedule the next callback only when resume has not already queued it. The [regression test](../../test/browser/live-combat.js) measured 13 intervals instead of six before the fix, including zero intervals between duplicate updates. Phone Chromium, phone WebKit and desktop Chromium passed after the fix, including repeated opening and closing, a separate Bag pause and continued updates. Retain the original waterline journey, real combat, movement and pause checks.

## Verification results

- [x] Review 390×720 portrait, 844×390 landscape and desktop captures. Check real item centers at 1, 4, 8, 12 and 16 drops, then reopen the partially collected pile. Exercise 25 randomized layouts each at 1, 2, 4, 5, 8, 10, 12, 16 and 22 entries in the local layout tests.
- [x] Verify a single gold halo, the matching description and the selection change in a mixed pile. Check the [regular Bag](../../test/browser/menu-gallery-player.js) after closing details. The browser fixtures use actual drops including gold, hides, materials and gear. They do not exhaust every proposed item combination.
- [x] Exercise a slow second tap, fast double tap, change of selection and extra tap in an empty gap. Verify the exact inventory change and that neighboring items stay put.
- [x] Loot under attack. Verify actual HP loss, usable combat controls, a second kill, player death and the existing SQL pause and resume behavior.
- [x] Check full inventory, partial collection, reopening, saving and reloading, expiry and final auto-close. Verify no duplicate claims or lost unclaimed items before expiry.
- [x] Review the [loot menu](../../test/browser/menu-gallery-activity.js), [live combat](../../test/browser/live-combat.js) and [dungeon](../../test/browser/dungeons.js) scenarios across phone Chromium, phone WebKit and desktop Chromium. Preserve checks for other kinds of loot and record any physical device limits.

On the released source `63819bab`, a local touch check used the same eight drops at 390×720, 844×390 and 1280×800. Tapping an empty gap kept the character’s gold, selected item and full contents unchanged. Tapping the selected gold again gave exactly 125 gold and left seven stacks. Reviewed all three captures. Phone checks used browser emulation. The [release record](../RELEASE_HISTORY.md#creature-loot-and-sql-feedback) covers the separate local restart, unchanged GitHub review and hosted verification.
