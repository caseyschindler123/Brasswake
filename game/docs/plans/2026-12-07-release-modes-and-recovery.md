# Release modes and recovery

Classification **complex**. A deployment must preserve the selected SHA and the existing release owner's authority. Recovery must also preserve saves created by the outgoing build and the complete offline copy.

## Milestones

- Record the selected publication mode on the initial candidate and retain it through repairs. Keep the existing queue, Markdown skip and publication order.
- Run comprehensive validation on demand and overnight. Pin overnight to the hosted game so a documentation commit on main does not change the tested SHA.
- Record fully verified playable builds after the complete suite and hosted browser check. Gate explicit recovery on both the current publication baseline and a compatible, reproducible verified package.
- Keep repair validation independent of the authoritative release check. Hand off local verification and the release evidence to the Coordinator.

## Local evidence

- All 74 protocol cases passed, including the candidate mode through a repair, remote receipt provenance, mode-specific aggregate checks and discovery of the full browser inventory. All 16 historical-save and offline storage cases passed.
- A disposable Chromium rehearsal installed the outgoing game and saved a character. A failed download preserved that offline copy. Completing the update restored the verified build, and the same character and changed skill target persisted through offline restarts and another save.
- Locally, packed-art checks, build and package integrity took 9 seconds. The narrow cartography plan’s save/reload canary and Tallyport scene took 32 seconds in desktop-hosted phone Chromium. The 22 broader audio, browser smoke and scene cases passed in phone WebKit. That one-worker run took 8 minutes 28 seconds, so broader focused plans retain four parallel shards. The full offline rollback rehearsal took 2 minutes 9 seconds.
- The local production-mode origin verified the exact bundled SHA and HTML and wrote its playable receipt after the phone Chromium smoke passed. This took 34 seconds, giving an observed subtotal of 75 seconds for assets/build, the narrow phone profile and the local hosted browser check. That subtotal excludes GitHub job setup, other profiles, queueing and Pages propagation.

## Bounded gameplay follow-up

The quick profile now covers shared gameplay and regional interior edits directly. It combines packed art and build integrity, the movement and save/reopen canary, compact affected checks, and historical saves where persistence could change. The full suite still includes all four shards per profile. The quick selection tests cover ordinary gameplay, infrastructure escalation, repair scope and isolation from historical fixture differences.

A disposable Aldermoot public-bench width edit selected world geometry and historical saves. Core checks and artifact integrity took 11 seconds, the phone Chromium and phone WebKit jobs took 51 and 87 seconds, and the local production-mode smoke took 42 seconds. These jobs ran sequentially locally. The CI timing still needs measurement on Pages. The follow-up also adds a direct regional palace capture to the interior scene test.

## Release status

Published December 7, 2026 UTC. The initial full rollout took 77 minutes and passed 17 jobs. Local quick timings above exclude CI and Pages. A mobile quick publication through Pages remains untimed. The daily 09:20 UTC cron is configured, with its execution still to be observed for this release. The [coding workflow](../05_CODING_WORKFLOW.md#verification-and-release-records) describes operator access and revision-bound diagnostic replay. [Overnight Iteration release record](../RELEASE_HISTORY.md#overnight-iteration)

The first diagnostic selected the exact housing case while sibling job `146532031245` was still running in source run `47790661596`. It reached browser launch and failed because Playwright had installed WebKit outside the repair checkout’s configured cache. The revised validator aligned setup with the repair checkout’s cache. The housing replay, the ferry case, and the dungeon, dojo and travel cases passed in three parallel diagnostics on the final validator revision while the full publication ran. [Bootstrap diagnostic](https://github.com/caseyschindler123/Brasswake/actions/runs/47802116422), [Housing](https://github.com/caseyschindler123/Brasswake/actions/runs/47804768848), [Ferry](https://github.com/caseyschindler123/Brasswake/actions/runs/47804771561), [Dungeon, dojo and travel](https://github.com/caseyschindler123/Brasswake/actions/runs/47804771111)
