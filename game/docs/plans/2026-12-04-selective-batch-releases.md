# Selective batch releases

Casey wants development chats to finish with tested local commits. A fresh Brasswake deploy chat owns selection, integration, CI failure handoffs and publication.

1. Record tested source commits and originating chats in local Git state shared across worktrees. Make an inventory available from a fresh chat, including earlier unregistered work for review.
2. Pin the displayed base and selections. Assemble only approved commits into an isolated release candidate. Refuse missing dependencies and stale submissions. Keep unselected changes queued and recover interrupted releases.
3. Run independent core and browser checks in parallel on the selected candidate. Keep the cumulative selector, every required shard, aggregate, publication order and hosted verification.
4. Map failures to selected work and hand off evidence to its originating chat. Keep uncertain failures and single-publisher responsibility with the deploy chat.
5. Exercise the queue and recovery in disposable repositories, check the workflow contracts, and verify the first approved batch on GitHub.

## Local verification and release status

The queue and failure handoff workflow are implemented. Disposable Git remotes exercise selective integration across worktrees, declared dependencies, unregistered commits, conflicting picks, main drift, repair rollback and retry, verified completion and retained selections. Focused routing tests cover separate owners, ambiguous ownership and duplicate delivery. The primary checkout and the isolated implementation checkout share the installed queue. During setup the inventory detected the existing running and pending main pushes and left them with their original owner.

The CI graph checks one shared selection, parallel core and browser execution, and an aggregate requiring all selected jobs. Discovery reconciled all 1,068 full cases across the 12 jobs and checked filtered inventories. All 15 local canary/Dev browser cases passed across the three profiles, and one phone Chromium canary passed through a generated timed manifest. The workflow YAML and skill frontmatter parsed successfully.

Full browser shards use median timings from [Actions 47311532731](https://github.com/caseyschindler123/Brasswake/actions/runs/47311532731) and [Actions 47373820644](https://github.com/caseyschindler123/Brasswake/actions/runs/47373820644). Training on the other run's timings reduced the modeled longest WebKit shard from 55.1 to 45.8 minutes and 58.4 to 45.3 minutes, excluding setup and ordering effects.

## First approved batch

Completed December 4, 2026 Pacific time. The four selected commits reached main at `20380570374019916e52d57e94a459abb194aa36`. Scope, core, all 1,068 browser cases and the final gate passed in 55 minutes 33 seconds. The longest phone WebKit test step took 53 minutes 50 seconds. The queue recorded successful completion. [Actions 47481768906](https://github.com/caseyschindler123/Brasswake/actions/runs/47481768906)

The selector found 48 browser fixture changes since its fixed reference `f7988d8` and selected full coverage. Those fixtures matched the verified live version `25bd260`. The batch changed documentation and release tooling, so Pages publication was skipped. This successful run exercised neither a real failure handoff nor a game deployment.
