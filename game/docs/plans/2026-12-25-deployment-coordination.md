# Deployment coordination

Complex. An older game project can accidentally replace current saves, artwork or campaign behavior. GitHub merge commits can change the identity of an otherwise reviewed package. The coordinator owns the exact released revision and checks each handoff.

## Verified baseline

- [x] Reconcile the released [Living Wilderness](../RELEASE_HISTORY.md#living-wilderness) and [Pilgrimage](../RELEASE_HISTORY.md#pilgrimage) with main. The December 25 public receipt, root and index matched bf72f52f and its recorded hash. Only seven documentation files changed through 08464162. Both Wilderness plans are closed. The earlier direct integrations remain in Git history.
- [x] Check old open PRs. Both patches in [the town plan](https://github.com/caseyschindler123/Brasswake/pull/2) have equivalents on main and the town release was recorded in c395d2a5. [The earlier balance study](https://github.com/caseyschindler123/Brasswake/pull/3) includes historical test paths retired by b5584451. Preserve that separate proposal outside the game release.
- [x] Define the [handoff](../../../.agents/skills/brasswake-deployment-coordinator/SKILL.md) and [exact integration procedure](../05_CODING_WORKFLOW.md#coordinated-pull-requests). Check skill discovery, links and whitespace. Instructions only. No game publication.

## Remaining milestones

- [x] [Murderer System verified live](../RELEASE_HISTORY.md#murderer-system). Preserve the independent main story, character and world identity, and current painted motion. The [verification record](2026-12-25-murderer-system.md) covers prior saves, new play, protection boundaries, failure and recovery.
- [x] Independently review the proposed removals, recovery sources, art inputs and active work. Track large temporary outputs in the [existing project record](../05_CODING_WORKFLOW.md#completion-and-boundaries). Keep private paths, recovery details and approvals outside the repository.
- [x] Rebuild 70e5ed89 without the proposed removals. All 3,036 package files matched. A missing icon failed the comparison as expected. All 154 local checks and three desktop checks for resuming, recovery and warrant payment passed. The [first sweep](https://github.com/caseyschindler123/Brasswake/actions/runs/51846275222) reported a canceled sound in WebKit. [PR #9](https://github.com/caseyschindler123/Brasswake/pull/9) requires the download to finish before reload. The [full sweep](https://github.com/caseyschindler123/Brasswake/actions/runs/51848827454) passed all 120 journeys on the same published package.
- [ ] Require personal approval of the itemized scope before permanent deletion. Recheck ownership and contents, prove recovery, then verify the retained game again after cleanup.
