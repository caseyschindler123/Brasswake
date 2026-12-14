# Exact-case retries for browser verification

**Complex · Verified and adopted 2026-12-14 UTC.** Incorrect reuse could hide a missing or failed test. The separate workflow rollout started at `be42528a1aab95ad2b144567112b1a353037d8a3`, after the [verified gameplay release](../RELEASE_HISTORY.md#sql-mastery-combat-and-world-balance).

## Decision

GitHub retries whole failed jobs by default. A Brasswake browser job already records each discovered case, each outcome, approved skips and its completion state. Use those existing outcomes to reduce a manual later attempt to the exact cases that failed in a completed first attempt. Preserve the original failed job, its report and its small completion record. A repeat that fails still blocks the final check.

Reuse is confined to the same GitHub run, source, verification plan, browser profile, assigned cases, built package and archive. Missing, incomplete or inconsistent evidence triggers a full run of the assigned group. Package or test changes require the ordinary source-selection and exact verification process. The final check verifies the original results and the replay independently, then checks that every case has exactly one final outcome. The approval and publication workflow keep their current inputs and gates.

## Milestones

- [x] Check existing exact registration, artifact format, same-run retry and current release ownership.
- [x] Preserve the first-attempt reports and verify the original and replay outcomes in the browser job and the final coverage check.
- [x] Rehearse exact native replay through the shared entry file on phone WebKit and in the timed phone Chromium matrix. Confirm the full desktop Chromium fallback.
- [x] Pass all 178 release protocol tests. Exercise wrong-source, wrong-package, wrong-attempt, missing-case, wrong-case, approved-skip and repeat-failure coverage.
- [x] Verify the workflow on GitHub and adopt it without republishing the game.

The original receipts for three failed groups in run 49169257149 qualified for exact retry when evaluated locally. This would have replayed three cases, retaining 380 passes and nine approved skips. Native rehearsals used a locally prepared failure record and the packaged game.

Cross-revision fixture comparison still uses its separate trusted path. The protected comparison requires the latest official attempt and a consistent set of original receipts. If the receipts span attempts or include merged retries, use the full review for a changed revision.

## Release status

The [original browser reports](https://github.com/caseyschindler123/Brasswake/actions/runs/49169257149) were evaluated locally. The game release used its prior workflow throughout. A [nonpublishing rehearsal](https://github.com/caseyschindler123/Brasswake/actions/runs/49271758901/attempts/2) blocked a deliberate failure, then reran one case and retained three passes.

The [verified rollout](../RELEASE_HISTORY.md#exact-browser-retries) exercised the same path when a desktop sprint timed out. The [retry job](https://github.com/caseyschindler123/Brasswake/actions/runs/49271943508/job/151657752996) took 2 minutes 31 seconds including setup. It reran only the failed sprint and retained 129 passes. Independent review matched the original receipt, replayed case ID, full coverage and live package contents. The intermittent sprint timing remains unresolved. No gameplay behavior or test thresholds changed in this rollout. [Verification and publication workflow](../05_CODING_WORKFLOW.md#commit-ci-and-publication)
