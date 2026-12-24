# Tallyport roads, sound at entry and save continuity

[Verified release](../RELEASE_HISTORY.md#tallyport-roads-audio-and-save-continuity) on December 24, 2026 UTC. The hotfix includes road clearance, audio entry and save protection. The separate mountain redesign was approved for the following release.

## Picker handoff repair · 24 December 2026 UTC

The public site served the approved files from `79fdaf65`. [Hosted verification](https://github.com/caseyschindler123/Brasswake/actions/runs/51587575756) failed for that version. The first attempt passed six journeys. The one permitted replay passed seven, including the portrait reload. The full player journey twice pressed Play during optional picker loads. The response headers arrived, but the browser reported canceled bodies before fresh loads succeeded. No missing public asset was found.

This is a complex repair because a delayed entry must still belong to the same world and character. Stop the optional queue when entry begins, finish only the picker requests already in flight within their existing limits, then check ownership before building the world. Exercise direct Play, interrupted warmup, mute, stalled requests and replacement during the wait. Keep the original input, error checks, loading limits and required assets. Track pending requests before deliberate reloads. Verify the exact production build locally and require all eight hosted journeys together. Keep the release open until verified.

### Repair verification

The earlier build passed 322 local browser cases and all release gates before publication. During hosted checks the portrait test reloaded 15 ms after a mountain image request started. Its old page reported cancellation. The second attempt passed the portrait test. The player journey twice selected Play within 100 ms of a picker request starting. The game had to load the door and stone effects again on the first attempt and the hit sound on the second. Each file returned HTTP 200 and matched its package hash on both independent reads.

The isolated repair waits for at most the two in-flight picker effects alongside the first paint. Queued optional work stops immediately. The original eight-second request deadline still bounds each active load. After settling, entry rechecks ownership. The tests now observe pending requests before intentional reloads in addition to the original navigation check. No assertion, error report, skip or test deadline was relaxed.

On `e629d916`, the boundary control passed after failing against the previous game. The focused run passed 149 rules, the shared creation, export, import and reload journey on all three profiles, and the eight local production journeys. The separate adoption check exercised the affected sound and reload cases across all three profiles. None of these checks substitutes for fresh final evidence.

The selector proposed Everyday for the incremental audio change. The earlier publication had left save and identity changes without verified hosted coverage, so the release retained Comprehensive checks. The 417 local browser cases included all 322 earlier cases, the three ferry checks and 92 additional users of the changed test helper. GitHub ran the full inventory. All eight hosted journeys passed together.

## Initial scope

23 December 2026 UTC · Complex · Verified December 24

The starting point is the hosted movement and audio release `b39a0ae9` and its documentation tip `777260f0`. Integration followed the verified Gameplay release. Storyline remained separate.

## What players reported

Rock still covers parts of the road north of Tallyport and the player can run into mountains. The world can open about a minute before music and effects play. Returning to Tallyport from the wilderness once led back to the start screen with old, unusable characters from a deleted world. Closing and reopening the game restored the expected view. The interruption has no confirmed cause. Treat the display of stale characters, the interruption and any persistence failure as separate questions.

## Additional mountain review

Casey approved developing the original [ground-level mountain treatment](2026-12-20-world-design.md#7-mountains-and-cave-exploration) alongside the urgent fixes. Keep its patch separable. Drawing an entire range at the scale of the player obscures the way ahead even where an opening reveals the player. First compare the road bend at (1013, 2005), the gap at (1799, 352) and the whole Highwatch saddle to the original designs. Verify that changing the camera, weather and light keeps the rock anchored and the route legible. Sample all eight regions with the same travel geometry, doorways, chart and saved positions. Use existing art.

The existing saddle survey and cave check stay in place. Add a joystick trip along the entire surveyed route on foot and back on horseback, with views of the approach and turn in each direction. Inspect actual motion and final player visibility in addition to the route assertions. Compare cold arrival, movement, frame pacing and memory on the same device profile with the previous build. The rendering change can ship with the fixes only after visual review and verification. Preserve an independent route for the urgent fixes if this needs more work.

## Work and acceptance

1. **Protect the current world.** Reproduce stale display and failed reads with disposable worlds. When another page changes a world, the old page must retire stale names, counts and actions. Revalidate after suspension, during delayed entry and before writes. A failed read must never authorize a fresh account over an existing one. Preserve unsaved work and backup data. Check ordinary load, upgrade, export, restore, deletion, offline return and Practice isolation. Verify character and world together. Do not silently reset or restore.
2. **Investigate town entry.** Traverse the real wilderness boundary in both directions and check errors, requests, active scene and save identity. Compare a continuous crossing with page suspension, restart and a superseded session. Record what was actually reproduced. A successful stale roster test alone cannot establish the cause of the interruption.
3. **Keep roads clear and rock solid.** Compare the drawn mountain edge with physical stops and route geometry on the road north of Tallyport. Check all affected approaches, Highwatch and entrances. Exercise movement at speed, on foot and mounted where legal. Prove the road remains connected and exposed rock blocks passage. Review visible player and terrain at 390 × 720 and desktop. Preserve the Gameplay frame scheduling fix.
4. **Wait for sound.** Before enabling play, warm the restored scene and prepare the enabled destination music and first-action effects. Exercise a delayed track and delayed effects separately. Verify playback and the first action, mute, gesture restrictions, offline cache, downloads in progress, cancellation and bounded recovery. No permanent cover or automatic preference changes. Keep decoded audio memory bounded.
5. **Check the boundaries together.** Change the underlying world while entry waits for sound. Completion, retry, continue and stale controls must not admit a retired character or write its state. Verify a fresh valid entry and a real crossing with audio enabled. Use synthetic saves throughout.

## Verification and release

- Start with failing conditions and positive controls. Review the changes against the verified Gameplay source, including overlapping entry and scene code. Review save compatibility, menu session, music, effects, mountain contact and caves rules. Include existing and new browser cases in the real registration and check the complete affected suites and neighbours.
- Follow the [deployment test review](../05_CODING_WORKFLOW.md#deployment-test-review). Require Comprehensive review for save ownership. Verify the exact package, all three browser profiles, SQL grading, persistence and recovery, offline readiness, rollback and the release rehearsal. Keep failure evidence, existing assertions, skips and deadlines. Record every exception and the reason for any single replay.
- After verification, publish the exact approved package, wait for hosted readiness and verify the live journeys, public files and source. Record timings, evidence, limitations and the [release entry](../RELEASE_HISTORY.md) before handing off to Storyline.

## Progress

- Initial inspection found independent risks in roster freshness, handling of storage errors and the gap between scene warmup and audio. No player data was inspected. The cause of the town interruption remains open.
- **Save and entry controls.** Reproduced a stale roster and an unsafe failed-read decision with synthetic data. The delayed entry control admitted the retired character without the final ownership check. It now rejects stale completion, retry and continue. Both character and world changes retain the current selection on failure. A simulated blocked read leaves the creature drop available. Restoring the unsafe read decision in a negative control granted the gold.
- **Sound.** Character entry now waits for the restored destination track and a bounded set of immediate effects. After a stall the player can retry or explicitly continue. The remaining variations load during play. The [audio plan](2026-12-23-entry-audio.md) records limits and checks.
- **Mountains.** The [terrain survey](2026-12-23-tallyport-mountain.md) found the raised painting crossed an open lane. The projected road sample fell from 655 opaque overlaps to zero with the same collision mask. The 116,666 surveyed solid cells rejected entry. The browser checks also verified travel and terrain contact.
- **Integration.** The private preview registered 180 browser checks. The final selection was recomputed against the actual served source and included the earlier sibling-save incident, music during combat and frame timing.
- **Browser preview.** The first desktop and WebKit checks found eight failures across the new audio and world tests. Chromium's service worker bypassed page-level fault injection. Windows WebKit had no Web Audio constructor. The ownership test also replaced the household during graphics preparation and reloaded before some image transfers finished. Isolate the deliberate faults, check the real unsupported path when necessary and wait for the final sound handoff. Keep the service worker active for normal offline checks.
- **Follow-up preview.** The game HTML stayed unchanged. Six updated cases passed on desktop and WebKit, and all 15 selected phone Chromium checks passed. Both tabs observed the same final revision and the stale tab failed to save. Offline restart, actual north-road travel and collision, Highwatch, repeated town crossings and roster recovery passed locally across the previews. No physical iPhone was used. A separate simultaneous download probe reached the entry assertions, then lost the progress element in the other tab. Confirm download completion via the underlying status events on the final package.
- **Verification.** Repeated town crossings, ownership controls, the concurrent offline download and all three device profiles passed. The reported town interruption could not be reproduced.
- **Cross-tab witness.** The suite exercised deletion in a second tab while the original page waited for delayed or failed audio. It verified the persisted world and prevented stale entry. Unsupported audio environments exercised the stale selection check.

## Deployment test review · 24 December 2026

Gameplay is verified at [63819bab](../RELEASE_HISTORY.md#creature-loot-and-sql-feedback). The [tooling release](../RELEASE_HISTORY.md#verification-tools-and-browser-setup) reached main separately. The deployed game predates that change, so include both the tooling checks and the hotfix witnesses in the comparison with live. Use Comprehensive verification because the hotfix changes saved-world ownership. Keep the original full local list available. Allow the reviewed tool to transfer duplicate checks only when GitHub must prove those same registrations. Confirm all three profiles, the previous failed cases, packaging, rollback and the eight hosted journeys.

- **World identity and entry.** Keep the new fault cases alongside existing ordinary play, SQL, world changes, migration, backup and offline tests. They check different outcomes. A successful entry alone cannot prove a superseded page refuses to act. Retain the sibling revision, delayed cartography save and other-tab deletion checks.
- **Audio.** A two-tab preview observed entry while a real offline download ran. The retired page left its settings screen, so the diagnostic followed the download status events through verified completion. Initial Chromium setup also read storage on a blank document. An empty-page control reproduced both errors without running the game. Seeding the synthetic account only on the local game origin resolved the setup issue. Both Chromium profiles entered with Tallyport music playing and 17 effects cached. Windows WebKit covered the unsupported-audio path. Repeat against the exact package. Keep normal service worker, stopped-server, mute, reload and timed fishing cases.
- **Travel.** Retain the 73-water survey and fishing-bank respawn controls from Gameplay. Exercise the actual Tallyport bend, lower ledges and nearby solid stops. The new 49-cell Highwatch crossing exercises both directions and every turn under joystick input. The previous cave and approach checks still cover their own routes.
- **Limits.** The town interruption remains unexplained. A failed storage read or an observed change must prevent stale actions. Two tabs can still race before either observes the other's write. No personal save, physical iPhone or exhaustive listening session was used.

## Competing checkpoint during a character switch · 24 December 2026 UTC

Complex follow-up before release. The desktop calendar test recorded two tabs going from revision 12 to different revision 13 saves. Each tab received the other write. The original continued to revisions 14 and 15 at roughly five-second intervals. Its landing map was already saved. This synthetic observation establishes a conflict, but the event trace has no writer stack and cannot explain the reported town interruption.

- Reproduce the extra scheduled farm write after a full account save and the delayed change event after a conflicting write. Preserve the original desktop evidence.
- Count a successful full save of the active farm toward its existing five-second checkpoint. Keep changes to other farms, failed saves and paid settlements independent.
- Revoke authority on a conflicting device event even if a subsequent read sees this page's own bytes again. Do not write back an event payload or silently merge competing saves.
- Keep the original sibling test and deadlines on all three profiles, then verify deletion, entry, offline return, pickup and save recovery under Comprehensive review. The hosted files matched the final package.

The isolated adapter reproduced both problems. After 4.8 seconds of farm time, a successful character switch and another 0.2 seconds triggered a redundant write. A competing event for a different record with the same revision also left the document writable when its own bytes were already back. With the repair the next periodic write waits for five seconds of unsaved farm time. A rejected save leaves the old checkpoint due. Separate tests verify that a competing record, removal or clear makes the old writer refuse further saves without restoring the event payload. Unrelated keys and session storage leave the save alone.

The existing desktop browser assertion and the single sibling write remain unchanged. Actual concurrent writes across tabs still lack an atomic compare-and-swap operation. Event handling prevents later writes from a known conflicting document and cannot undo a completed overwrite.
