# Deployment recovery after the menu and town pilot

**Complex · implemented locally for verification and handoff.** A false reuse decision can hide a regression. Preserve the original failure, compare the exact repair with the last tested build, and reconcile every required result against the live-to-candidate scope. Never relax an assertion, deadline, protected review or publication gate.

## Observations

From staging at 17:47:24 UTC on December 20 to [hosted success](https://github.com/caseyschindler123/Brasswake/actions/runs/50736046427/attempts/4) at 06:03:17 UTC on December 21 took 12h 15m 53s. The first review had 13 failures. Adoption at 20:24:16 left 9h 39m 01s, including a 2h 06m 24s standby interval overlapping local verification. The [baseline](2026-12-20-deployment-baseline.md) menu release took 50h 47m 39s. The observed difference of 38h 31m 46s is specific to these releases. The ten-release median was 10h 30m.

The first local 95-case attempt took 31m 09s. Both Chromium map backups timed out while browsers overlapped. Both passed in under 30 seconds when separated on the same build. Repeating all 95 took 36m 55s. After [two other failures](https://github.com/caseyschindler123/Brasswake/actions/runs/50684263943), two test files changed. All 101 browser cases passed but an interrupted tooling group and later a browser log invalidated separate attempts. Two more passes took about 36 minutes each. The [final replay](https://github.com/caseyschindler123/Brasswake/actions/runs/50722813221/attempts/2) kept 144 outcomes in the affected group and reran one case in 59.8s. Total retry time was 2m 52s. Hosted checks took four attempts with an aborted image and two different HTTP 503s.

## Milestones

1. Isolate browser inputs and the map backup schedule. Verify unchanged browser contents and fail on altered binaries.
2. Reuse sealed passing local groups on the same revision after interruption or diagnosed failure. Recheck original failures, missing work and hosted probes. Reject tampering and input changes.
3. Explain repair routing, preserve the deployment ID across successive repairs and verify exact case replay before broad retries. A different revision needs independent proof. Never merge receipts across builds.
4. Run focused positive and negative controls, verify the committed source, inspect migration, install only when idle, and hand off to the seasons coordinator. No game publication in this work.

## Local validation and adoption

The first three milestones are implemented. Recovery and timing tests passed, including tamper controls. An isolated benchmark on the original pilot checkout passed real startup, SQL and persistence cases on both emulated phone profiles and desktop Chromium. A queue test run detected a concurrent runner edit and invalidated ten results. Use the frozen developer receipt and migration report for final acceptance. Keep the next deployment on the [operating procedure](../05_CODING_WORKFLOW.md#recover-from-a-failed-or-interrupted-check). The shared alias can use this release tooling before its source reaches main. No expansion of protected cross-revision eligibility or GitHub parallelism.

For the 5h 05m goal, target one ordinary verification plus exact retries. The three full review runs consumed more than five hours combined. Record each additional broad review and its cause. The pilot used 3,157 GitHub worker minutes and about 37 seconds of measured job startup queueing. Compare the next ten releases with the baseline by scope, first-review outcome, local repeats, hosted failures and subsequent defects. A round without interruptions is still needed to measure the new recovery changes.
