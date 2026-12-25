# Deployment coordination

Complex. An older game project can accidentally replace current saves, artwork or campaign behavior. GitHub merge commits can change the identity of an otherwise reviewed package. The coordinator owns the exact released revision and checks each handoff.

## Verified baseline

- [x] Reconcile the released [Living Wilderness](../RELEASE_HISTORY.md#living-wilderness) and [Pilgrimage](../RELEASE_HISTORY.md#pilgrimage) with main. The December 25 public receipt, root and index matched bf72f52f and its recorded hash. Only seven documentation files changed through 08464162. Both Wilderness plans are closed. The earlier direct integrations remain in Git history.
- [x] Check old open PRs. Both patches in [the town plan](https://github.com/caseyschindler123/Brasswake/pull/2) have equivalents on main and the town release was recorded in c395d2a5. [The earlier balance study](https://github.com/caseyschindler123/Brasswake/pull/3) includes historical test paths retired by b5584451. Preserve that separate proposal outside the game release.
- [x] Define the [handoff](../../../.agents/skills/brasswake-deployment-coordinator/SKILL.md) and [exact integration procedure](../05_CODING_WORKFLOW.md#coordinated-pull-requests). Check skill discovery, links and whitespace. Instructions only. No game publication.

## Remaining milestones

- [ ] Adapt the independent Murderer System to the current game. Preserve the main story, character and world identity, and current painted motion. Test old saves, new play, protection boundaries, failure and recovery. Review the full PR and verify the exact release and hosted behavior before closing its plan.
- [ ] After verified closure, independently audit retained source, assets, storage policy and reproducibility. Prove that the game can be rebuilt and tested without the proposed removals. Require review of the itemized scope before permanent deletion. Keep private paths, recovery details and approvals outside the repository. Verify again after cleanup.
