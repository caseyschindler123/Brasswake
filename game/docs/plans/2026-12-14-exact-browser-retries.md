# Exact-case retries for browser verification

**Complex · Verification pending, 2026-12-14 UTC.** Incorrect reuse could hide a missing or failed test. The separate workflow rollout starts at `be42528a1aab95ad2b144567112b1a353037d8a3`, after the [verified gameplay release](../RELEASE_HISTORY.md#sql-mastery-combat-and-world-balance).

## Decision

GitHub retries whole failed jobs by default. A Brasswake browser job already records each discovered case, each outcome, approved skips and its completion state. Use those existing outcomes to reduce a manual later attempt to the exact cases that failed in a completed first attempt. Preserve the original failed job, its report and its small completion record. A repeat that fails still blocks the final check.

Reuse is confined to the same GitHub run, source, verification plan, browser profile, assigned cases, built package and archive. Incomplete or inconsistent first attempts, and unavailable evidence use the full assigned group. Package or test changes require the ordinary source-selection and exact verification process. The final check will verify the original outcomes and the fresh exact subset independently, then verify complete, disjoint coverage as usual. The approval and publication workflow keep their current inputs and gates.

## Milestones

- [x] Check existing exact registration, artifact format, same-run retry and current release ownership.
- [x] Preserve the first-attempt reports and verify the original and replay outcomes in the browser job and the final coverage check.
- [x] Rehearse exact native replay through the shared entry file on phone WebKit and in the timed phone Chromium matrix. Confirm the full desktop Chromium fallback.
- [x] Pass all 178 release protocol tests. Exercise wrong-source, wrong-package, wrong-attempt, missing-case, wrong-case, approved-skip and repeat-failure coverage.
- [ ] Verify the workflow on GitHub as part of its own selected rollout.

The original receipts for three failed groups in run 49169257149 qualified for exact retry when evaluated locally. This would have replayed three cases, retaining 380 passes and nine approved skips. Native rehearsals used a locally prepared failure record and the packaged game. GitHub’s artifact handoff in the new workflow has yet to run.

Cross-revision fixture comparison still uses its separate trusted path. The protected comparison requires the latest official attempt and a consistent set of original receipts. If the receipts span attempts or include merged retries, use the full review for a changed revision.

## Release status

The [original browser reports](https://github.com/caseyschindler123/Brasswake/actions/runs/49169257149) were evaluated locally. The game release used its prior workflow throughout. Verify a deliberate one-case failure and a successful same-run retry on a nonpublishing diagnostic branch. Verify the full candidate independently before adopting this workflow. [Verification and publication workflow](../05_CODING_WORKFLOW.md#commit-ci-and-publication)
