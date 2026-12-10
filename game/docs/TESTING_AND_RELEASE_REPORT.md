# Brasswake testing and release report

## Release status

The production game serves `7cebdabe`. The preserved Eightfold polish source is `c04fedc6`. Its last automatic run was canceled and the legacy publishing workflow was disabled. The verification project is integrating on a descendant of that source. Casey’s approval is required after independent review of the final candidate and the exact archive. [Canceled verification](https://github.com/caseyschindler123/Brasswake/actions/runs/48586246202)

## What made releases slow

The first Eightfold push took about 17 hours 40 minutes to reach Pages. The final successful upload took 1 hour 54 minutes 47 seconds from that candidate’s push. Its prepublication suite passed. Its public offline download subsequently missed the deadline twice. This distinguishes an upload that players can open from a release that has passed every public acceptance check. The polish work followed in a separate seven-round batch. [Published candidate](https://github.com/caseyschindler123/Brasswake/actions/runs/48437285330)

| Across both batches | Measurement | Operational meaning |
| --- | ---: | --- |
| Distinct full candidates | 14 | Seven for the initial release and seven for polish, including the canceled candidate |
| Calendar span | 32h 15m | Includes engineering, investigation, probes, waiting and verification |
| Summed workflow spans | 24h 44m | Median 111.5 minutes per candidate. Final canceled round lasted about 45 minutes |
| Browser runner occupancy | 210h 46m | Twelve jobs ran concurrently per full candidate. This is machine time |
| Time inside the browser verification step | 206h 50m | Includes game startup, world setup, input, playback and fixture waits |
| Browser executions planned | 19,827 | 18,614 reported passes, 270 failure markers, 326 explicit skips, 617 without a terminal marker |
| Dedicated hosted repair probes | 53 | 44 passed, nine failed, median about 4m 40s |

The old process already had focused repair probes. Its expensive loop came **after** a successful probe. A small test change created a new commit, and a large outstanding game delta sent that commit back through all twelve browser jobs. A long unrelated test could fail near the end. There were genuine game defects in the batch, so rerunning until the matrix happened to pass would give misleading evidence. [Full round-by-round baseline](../test/ci-metrics-baseline.md)

For the 168 browser jobs, dependency installation for the browser engines accounted for 1h 56m, checkout/Node/npm for 59m, and explicit game builds for about 4m. Caching and a common build help reproducibility. Cutting unnecessary full browser journeys has much more leverage. The historical logs contain 185.8 hours of repeated passing case observations. Only cases with defensible unchanged or irrelevant dependencies can yield safe savings from that total.

The elapsed gap outside the fourteen first-attempt workflow spans is about 7h 31m. Diagnosis, implementation, targeted probes, host recovery, coordination and idle time overlap. The logs cannot reliably divide that interval into human repair hours. No cost figure here is a GitHub invoice.

### What actually failed

| Cause supported by evidence | Example | Response |
| --- | --- | --- |
| Game defect | Three camps were placed in the wrong region. A bookseller occupied Tallyport’s public arrival. Rock silhouettes intersected protected crossings. | Fix production placement and rerun genuine routes from the owning town. |
| Test chose an invalid starting situation | A wandering target intercepted a civilian tap. A test expected the retired outdoor dojo instructor. | Establish legal, reachable state and exercise the real contact through native input. |
| Timing or rendering in the test | The old pier fixture chose water with eight seconds left before spending over three seconds on a scene entrance. A household test drew 821 poses before taking its real frame-time sample. | Wait for the relevant state. Use a validated pose with an exhaustive fallback. Keep the original outcome, timing assertion and deadline. |
| Infrastructure | A runner could not install WebKit dependencies. That shard never started its 118 cases. | Preserve the install error and rerun the failed job on the unchanged revision. |
| Unresolved or environment-specific | A cold offline restart failed with the local server unavailable. Public downloads also behaved differently from loopback. | Retain offline and hosted checks. A passing local replay alone does not establish the original cause. |

The first run’s 204 reported failures and one additional attachment mapped to 68 fixture lines across 26 files. One defect can fail multiple profiles and downstream cases. There is no justified total of 270 independent bugs or a precise “flaky versus real” percentage. Cause attribution requires a trace and a discriminating reproduction.

## Implemented changes

| Part of the process | What changes for a developer | Verification |
| --- | --- | --- |
| Ownership and layers | Production cartography owns destination filtering and ordering. Its Node tests cover sort modes, ties, blank and mixed-case input, and historical waypoint state. Browser tests still use the controls, read rendered rows and reopen an actual saved character. | 256 old/new results matched. The isolated readiness phase fell from 871 to 15 ms in WebKit and from 861 to 5 ms in desktop Chromium. Whole-journey times varied. [Domain and coverage map](plans/2026-12-10-ci-domain-layering.md) |
| Choosing tests | An exact Git range supplies the changed paths. Reviewed modules, real consumers and registered test owners contribute their checks. Changes affecting several systems take the union. An unknown dependency, deletion, rename or shared infrastructure selects the full inventory. | The old selector could discard a Reid test when an atlas also changed. The combined case now includes both. A decorative repack also checks the real packed manifest and file hashes. |
| Native testing | An exact case ID, profile, suite or retained failure report runs through one command. Fixtures choose readiness appropriate to the task, while genuine visual tests still wait for and measure the visible scene. | The Middle Pier test reproduced a transient paint difference. It now holds transient state consistent across comparison draws. Water visibility and zero ground overlap stay required. [Targeted browser commands](BROWSER_DEVELOPMENT.md) |
| Verification and publishing | Verification builds one exact archive and tests it by digest. Diagnostic branches cannot produce an eligible publication receipt. The approval workflow identifies the verified source, run, attempt and archive digest and checks the live baseline again. | Wrong source, changed bytes, incomplete jobs, stale attempts and missing owner approval are rejected. An already-live source can undergo recovery checks. Identical game contents keep their existing public revision. |
| Troubleshooting | Reproduce the failing case and its neighbors first. Unchanged-source GitHub reruns can keep successful work from the same run where identities match. A changed revision gets its own evidence. | Full verification still covers all 40 suites and three browser profiles. Historical suite size was 474 discovered cases per profile. [GitHub rerun semantics](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) |
| Visibility | The metrics command reports setup, build, verification, elapsed runner time, missing results and repeated case/profile failures. | It reconciles the fourteen archived rounds and recognizes the new fractional shard job names. [Metrics guide](../test/ci-metrics.md) |

## Interpreting the pilot measurements

The three environments are desktop Chromium, phone-sized Chromium and phone-sized WebKit. Mobile runs exercise touch, layout and a different rendering engine on hosted computers. A physical handset, mobile OS keyboard, thermal throttling and cellular network remain distinct test conditions. Representative cross-browser journeys and historical save compatibility remain part of the major gate. The measured experiments use disposable branches and can never authorize a production upload.

Routine objectives are 10–30 minutes for minor changes and 30–60 minutes for moderate changes. The major objective of 2–4 hours includes targeted stabilization and one final comprehensive verification once the team has resolved known defects. Genuine new defects, infrastructure outages and queue saturation affect these times. Diagnostic elapsed time omits the later approval decision, Pages upload and real hosted checks. A verified elapsed time alone cannot establish an end-to-end deployment SLA.

### Measured trials

| Trial | What we ran | Observed result |
| --- | --- | --- |
| Minor map artwork | Re-encoded a real atlas and updated its checksum in the packed-art manifest. All 131,341 decoded pixels matched. A sibling with stale metadata failed the asset integrity check. | Six native cases across three profiles plus selected core checks. GitHub took 4m 08s through the last required job, including 42s in the package job. Its API marked the workflow terminal after 6m 48s. This is 0.42% of the 1,422-case full browser inventory. [Hosted diagnostic](https://github.com/caseyschindler123/Brasswake/actions/runs/48600057289) |
| Isolated poker rule | Exercised an equivalent evaluator across all 8,192 possible rank masks. A deliberately broken ace-low straight failed the existing ranking check. | Six suites, 69 discovered cases per profile, 207 total (14.6% of full). The hosted run tracks all six shard outcomes. [Hosted diagnostic](https://github.com/caseyschindler123/Brasswake/actions/runs/48600057229) |
| Shared movement | Changed a shared movement input on a disposable branch. Checked real movement rules and independently discovered the selected browser inventory. | Seventeen rule checks passed. All 474 IDs per profile were selected. The full integrated run supplies the separate execution measurement. |
| Failed browser and repair | On phone WebKit an intentional one-cell SQL expectation change made a real query check fail with expected 43 and actual 42. Restored the original expectation on the same branch. | The failed job retained a trace and screenshot. The subsequent diagnostic artifact records one successful execution of the same case and its save/reopen. Both retained artifacts have matching game contents. The unrelated 1,421 case/profile combinations stayed outside this drill. [Expected failure](https://github.com/caseyschindler123/Brasswake/actions/runs/48600606517) · [Corrected case](https://github.com/caseyschindler123/Brasswake/actions/runs/48601235315) |

The controlled failure also exposed a real local/host discrepancy. Windows checked out the web manifest with an extra carriage return. That changed the version fingerprint embedded in the game. Pinning the manifest to LF produced the same HTML, content-addressed game bundle, service worker and complete 4,574-entry offline manifest on Windows and Linux. The measured HTML hash was `d3d68f4fa08b30dfd29a25ef73ecf5e8a2cbef1326515fdbfbc788bcdbe2c4bd`. The release marker separately identifies the source used for each build.

## Running the process

1. **Give the developer a testable assignment.** Specify the exact base revision, affected systems, dependencies, acceptance criteria, checks, evidence and remaining risks. For a farm transaction, for example, identify the stock change, wallet change, failed transaction and saved state expected on reload. The developer commits the change and runs the structured evidence plan against that clean commit. The queue checks the recorded commands, outcomes and artifact identities. Manual observations stay labeled as such. [Developer handoff](../../.agents/skills/brasswake-developer/SKILL.md)
2. **Inspect what the integration will test.** From the repository root, run `node game/test/impact-plan.js --base <live-sha> --head <candidate-sha>`. Read the reasons, domains, core groups, browser suites and profiles. Check the combined changes and their interactions. A published game with incomplete hosted acceptance or an unresolved scheduled failure requires comprehensive coverage. A branch containing a small fixture fix on top of a substantial pending release still has a substantial live-to-candidate difference. [Review and release commands](05_CODING_WORKFLOW.md#combined-review-and-approval)
3. **Reproduce one red result.** Install the pinned Node version and run `npm ci` inside `game`. Use `npm run test:install` for the local browsers and `npm run build` for the local package. From the root, run `node game/test/browser-check.js run --profile phone-webkit --failed <retained-job.log>` or choose a single case ID. Preserve the failed output before changing the fixture. Use a controlled wrong answer, invalid state or other negative case to show the repaired test can still detect the original regression. If the local machine cannot reproduce hosted behavior, use an exact-case GitHub diagnostic. [Browser command guide](BROWSER_DEVELOPMENT.md)
4. **Choose the next run from the evidence.** A dependency installation failure on an unchanged SHA can use GitHub’s failed-job rerun. The final workflow accepts earlier successful jobs only from the same run with matching source, plan and immutable archive. A code or fixture edit needs a new diagnostic against the edited source. Resolve known failures and verify the integrated work before requesting final verification. [Branch runner and artifact contract](plans/2026-12-10-branch-verification-runner.md)
5. **Read progress and approve the right artifact.** The Actions selection summary shows the planned work. Run `node game/test/ci-metrics.js status <run-id> --metadata-only` to see job stages quickly. Omit the flag for case-level timings and failures. The final receipt records source, attempt, archive and required jobs. The coordinator supplies those identifiers to Casey. After approval, the publisher verifies them and the live baseline, uploads the tested archive, then exercises the public game. An upload with a failed public smoke stays open for recovery. [Metrics definitions](../test/ci-metrics.md)
6. **Respond to regressions.** Keep scheduled comprehensive checks and compare their results against the published version. A failing or canceled scheduled result prevents a subsequent release from relying on a healthy selective baseline. Investigate by SHA, profile, case, artifact and trace. If a release affects save formats, worker behavior or other stateful logic, prepare a tested forward fix. The rollback tooling accepts only its recorded compatible source and safe content paths, checks transitions, and uses the same approval boundary. [Release and recovery instructions](05_CODING_WORKFLOW.md#commit-ci-and-publication)

## Maintaining coverage

When a team adds a module or fixture, update its ownership and indirect consumers in the impact registry and test an example in which it changes together with another system. Keep unknown dependencies on full verification until the relationship has evidence. Each proposed browser-to-Node move needs a matching failure control at the lower layer and a surviving native assertion for any player-visible behavior. Review the slowest cases and same-source mixed outcomes from the metrics snapshots after major releases. Track incidents per case and profile. A setup failure, unfinished case and executed regression have different meanings.

The 69 cases selected for the poker experiment included shared venue and practice journeys. A review found little payoff from removing two profile executions and additional value in exercising real public practice controls. The large `game.js` and `scene_b.js` composition files remain major dependencies. Moving one tested rule at a time allows comparison of actual game behavior and makes future narrowing defensible.

## Release authority

GitHub records the repository-owner account that dispatches publication. Agents sharing the owner account cannot supply independent proof of Casey’s personal decision through account identity alone. The release coordinator must retain Casey’s explicit approval of the exact verification and archive. At the start of this project the Pages environment allowed main and had no required reviewer. A separately controlled identity and environment reviewer would strengthen that boundary. [GitHub environment protection](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)

The original release and all pending queue registrations remain recoverable. The prior verified rollback target is distinct from the current live game. The source and save-compatibility restrictions on recovery continue to apply.
