# Deployment coordination

Complex. An older game project can accidentally replace current saves, artwork or campaign behavior. GitHub merge commits can change the identity of an otherwise reviewed package. The coordinator owns the exact released revision and checks each handoff.

## Verified baseline

- [x] Reconcile the released [Living Wilderness](../RELEASE_HISTORY.md#living-wilderness) and [Pilgrimage](../RELEASE_HISTORY.md#pilgrimage) with main. The December 25 public receipt, root and index matched bf72f52f and its recorded hash. Only seven documentation files changed through 08464162. Both Wilderness plans are closed. The earlier direct integrations remain in Git history.
- [x] Check old open PRs. Both patches in [the town plan](https://github.com/caseyschindler123/Brasswake/pull/2) have equivalents on main and the town release was recorded in c395d2a5. [The earlier balance study](https://github.com/caseyschindler123/Brasswake/pull/3) includes historical test paths retired by b5584451. Preserve that separate proposal outside the game release.
- [x] Define the [handoff](../../../.agents/skills/brasswake-deployment-coordinator/SKILL.md) and [exact integration procedure](../05_CODING_WORKFLOW.md#coordinated-pull-requests). Check skill discovery, links and whitespace. Instructions only. No game publication.

## First release and storage review

- [x] [Murderer System verified live](../RELEASE_HISTORY.md#murderer-system). Preserve the independent main story, character and world identity, and current painted motion. The [verification record](2026-12-25-murderer-system.md) covers prior saves, new play, protection boundaries, failure and recovery.
- [x] Independently review the proposed removals, recovery sources, art inputs and active work. Track large temporary outputs in the [existing project record](../05_CODING_WORKFLOW.md#completion-and-boundaries). Keep private paths, recovery details and approvals outside the repository.
- [x] Rebuild 70e5ed89 without the proposed removals. All 3,036 package files matched. A missing icon failed the comparison as expected. All 154 local checks and three desktop checks for resuming, recovery and warrant payment passed. The [first sweep](https://github.com/caseyschindler123/Brasswake/actions/runs/51846275222) reported a canceled sound in WebKit. [PR #9](https://github.com/caseyschindler123/Brasswake/pull/9) requires the download to finish before reload. The [full sweep](https://github.com/caseyschindler123/Brasswake/actions/runs/51848827454) passed all 120 journeys on the same published package.
- [x] After itemized approval, verify recovery and retire only the approved copies. The retained build matched all 3,036 files. All 6,577 packed art inputs, 154 local checks and three desktop journeys passed again.

## Combined release and remaining work

Complex. Players may resume midway through a conversation or criminal encounter. Both changes must ship in one reviewed package. Use disposable characters for all checks.

- [x] Reconcile the full script rewrite and protection from murder below level 10. Check saved conversations, progression, the opening after reload, both sides of the level boundary, shakedowns and self-defense. Review phone and desktop captures.
- [x] Reconcile the guides and review the exact integrated package. Confirm hosted play and record the [verified release](../RELEASE_HISTORY.md#spoken-replies-and-level-protection).
- [x] Check that a spoken response appears once on its button. Verify older saved lines, genuine decisions, long replies and the secondary exit controls on phone and desktop. See the [conversation review](2026-12-25-plain-english.md#reply-controls-before-release).
- [x] Verify a protected player gets a single warning per murderer encounter about the level 10 boundary. Check that the encounter leaves the main story and protections intact.
- [x] Verify the retained sources, recovery and clean rebuild before retiring obsolete copies. Keep active work, original assets, required evidence and recovery instructions. Leave anything uncertain in place.
- [ ] After the workspace review, assess the player experience across the full game and individual towns. Report spoiler-free findings without editing the game.

## Combined local checks

The combined source at `86889e07` includes the [writing changes](2026-12-25-plain-english.md) and [encounter rules](2026-12-25-murderer-system.md#encounter-taunts). All 172 developer checks passed. Phone Chromium passed arrival, warrant payment, level protection, attempted shakedown and bounty board. Checked phone and desktop captures for long replies, choices and the overhead warning. These were emulated browser sessions with disposable characters.

Across four synthetic configurations in 37 scenes, 1,597 saved positions from `70e5ed89` still opened with the same actions, choice IDs and lessons. Compared 1,298 response selections with the step-by-step script at `d6e62476`. Personal and shared progress and effects matched after allowing one revision per tap. Stale and wrong-character submissions were rejected. The comparison sampled positions directly and did not play through the game.

The [post-cleanup sweep](https://github.com/caseyschindler123/Brasswake/actions/runs/51856350240) reported a canceled hit sound while reloading the saved payout. The two scripted combat reloads now wait for pending sound loads and queued effects. Keep the separate download check. A delayed unlock also started a click download while the world was loading. A delayed-activation probe reproduced the cancellation and then verified one entry download with the fix. Keep the network failure checks. Windows WebKit lacked Web Audio in the earlier local run. Require the GitHub WebKit result.

## Workspace verification

After the [combined release](../RELEASE_HISTORY.md#spoken-replies-and-level-protection), [PR #14](https://github.com/caseyschindler123/Brasswake/pull/14) added [automatic retirement](../05_CODING_WORKFLOW.md#automatic-worktree-retirement) for new temporary checkouts. Older workspaces received a separate review. Clean copies could be removed when their commits were retained. In mixed folders, Git can restore the omitted tracked files. The cleanup kept the release records and newer test evidence. Some superseded screenshots and temporary recordings cannot be recreated exactly.

The [before](https://github.com/caseyschindler123/Brasswake/actions/runs/51869780087) and [after](https://github.com/caseyschindler123/Brasswake/actions/runs/51877910728) checks both verified the published package at `1c65a254`. All 126 browser journeys passed after cleanup. The retained workspace rebuilt all 3,036 package files exactly. All 6,577 packed art files and 179 local checks passed. Desktop checks with disposable characters also verified resuming a world, restoring a save and settling a warrant. Browser profiles used emulation.

## Decisions

- 2026-12-25. The cleanup owner may retire verified obsolete worktree copies after independent review without a further itemized signoff. Keep the original review and recovery safeguards for every batch.
- 2026-12-26. Record each cleanup operation separately. If a completion record is missing, check the original inventory and retained files before continuing. Two simultaneous log entries were lost during the review. Both operations were verified independently without repeating them.
