# Brasswake development and release

## Classify and scope

Investigations stay read-only. Start work on Casey's instruction and preserve unrelated edits. State the observable behavior, risk, affected systems, checks and stopping point. Default to simple. For consequential uncertainty, especially ownership, migrations, combat balance or publication, keep the milestones, evidence and remaining risks in a dated plan. Use a clean worktree based on current main. Follow the [project instructions](PROJECT_INSTRUCTIONS.md) and the relevant topic owner.

## Scope-based criteria

| Work | Before handoff |
|---|---|
| Documentation | Review wording, links, status and whitespace. A docs-only push has no publication. |
| Tooling | Exercise the affected commands with passing and failing controls. Trial a changed workflow on a nonpublishing branch. |
| A rule, data table or SQL | Run the developer checks. Prove a relevant boundary and its opposite against production behavior. |
| Gameplay, layout, inputs or presentation | Run the affected player journeys. Inspect relevant 390×720 and desktop captures, plus landscape when affected. Record device limits. |
| Save, identity, storage, offline or migration | Include recovery, cross-world isolation, interrupted writes and real load-and-play. Use synthetic data in a disposable browser context. Never access personal saves. |
| Shared or uncertain change | Include all potentially affected cases and cross-system interactions. Add missing coverage before sending it to GitHub. |

## Commands and selection

Use Node from the root version file. In `game/`, run `npm ci` and install locked engines once with `npx playwright install chromium webkit`. Reuse matching installations. Linux machines without system dependencies can use the pinned image in [Examine](../../.github/workflows/examine.yml).

- `npm test` runs the rules, service worker fault models, saves and infrastructure controls, with no game build. For one file, use `node --test qa/rules/sql.test.cjs`.
- `npm run build` writes the local package. `npm run dev` serves it only on [loopback](http://localhost:4173/Brasswake/). Use a clean browser profile. See [player checks](BROWSER_DEVELOPMENT.md).
- `npm run inventory` shows the actual checks by profile and mode. `npm run play -- phone-webkit new-arrival` exercises one case on a built package. Rebuild after edits. Partial results never count as a release.
- `npm run check` builds, validates packaged assets, runs developer checks and plays the normal journeys on all three profiles. `npm run full` also includes stress and fault scenarios. A specific device argument limits either local command. Run sequentially on constrained machines.
- `npm run storage` reports and reclaims owned test output. [Retention and recovery](NIGHTLY.md) describes limits.

## Deployment test review

Before each candidate or repair, inspect the entire diff from the published commit, including unrelated-looking changes already on main. Check the author's instructions, held work, dependencies and observed defects. Record the file groups, changed player outcomes, implicated check names and profiles, proof of a failure on bad input, local results and any untested edge in the project record. Explain any edits to expectations, assets, thresholds, timeouts or registration. Do not relax an assertion to get a pass.

Use the complete release inventory on every candidate. All devices run in parallel on GitHub. The desktop worker also runs the pure rules, fault controls and art verification. One author checks the change locally and one exact combined revision goes through remote review. An existing green run applies only to the identical source, baseline and package. Add tests where the inventory does not cover a changed behavior. Reserve real interactions for controls, rendering, persistence and integration, including the normal first session. Practice shortcuts cannot establish that a player earned an unlock.

## Development and release selection

Finish implementation by committing intended files, reporting the SHA, measured checks, limitations, dependencies and holds to the owner. Retain source branches until integrated. Review unmerged work with `git worktree list`, `git branch --no-merged origin/main` and the relevant project records. Integrate only authorized sources into one clean branch using Git. Resolve overlaps against current main and review the cumulative diff. Avoid merging retired tooling from older branches. The local branch and project record identify ready work.

## Commit, CI and publication

The [release skill](../../.agents/skills/brasswake-release/SKILL.md) owns commands. A deployment requires Casey's authorization for that scope. An authorized owner continues autonomously unless Casey reserves personal review, selection or a hold. Honor later holds across repairs. A local hold blocks the operator in all worktrees of this clone. If a dispatch is already in flight, explicitly stop it on GitHub and verify what reached Pages. A paused publisher is never an invitation to take over.

1. Check public identity, selected main and candidate. Submit a nonpublishing review. Watch all jobs and investigate failures immediately as other checks finish. Preserve the original diagnostic.
2. The review requires all three results, ordered named assertions, consistent package hashes and the actual tar. Review the full SHA, public baseline, run, tar SHA-256 and remaining limits. Record the owner decision before publication, including any required personal approval.
3. Publish only the tested tar. A fast-forward main push alone never deploys. The separate [delivery workflow](../../.github/workflows/deliver.yml) rechecks current main, review and live before Pages. It then checks the actual served game on all three profiles.
4. For a tooling-only change with identical production inputs, verify the live hashes and reviewed tooling commit, then fast-forward main without publishing. For a changed game, wait for every hosted job and read the public receipt. Close the release record and plan only after success.

## Recover from a failed or interrupted check

Classify product defects, invalid assumptions, timing, missing evidence, environment failures and superseded results separately. Reproduce the smallest case first. One same-input diagnostic replay after a recorded diagnosis is the maximum. A diagnostic cannot authorize a release. Resolve all failures, including previously intermittent cases, on the new exact revision. An interrupted candidate needs a fresh complete proof. Inspect GitHub before resubmission. Never blindly repeat a dispatch.

If already live, preserve the public state. Correct the underlying failure. A hosted-only failure may rerun only failed hosted jobs after checking identity and cause. Never republish to retry a browser. For recovery to older code, check save and offline compatibility first, retain the new safeguards, and prepare a forward commit restoring compatible game files from a verified source. Rehearse old and new saves and interrupted updates on disposable profiles. Follow the same exact release path. A rollback of application code cannot recover lost player data.

## Verification and release records

Keep a single entry in [release history](RELEASE_HISTORY.md) per verified publication with date, source, Actions links, archive and public HTML hashes, method, coverage and remaining limits. Keep private approvals and diagnostics out of tracked files. Delete reviewed temporary branches only when covered by retained commits, never a held source.

## Completion and boundaries

Record total elapsed time to verified live, including repair cycles. Aim for seconds for a small local change, five minutes for feature feedback, and ten, thirty or sixty minutes to live for a small fix, ordinary release or major change. Investigate overruns. No budget permits skipping a required assertion. Require a distinct failure mode for every new costly startup. Prefer extending a related journey or exercising pure code. Physical phone and human judgment limitations must be explicit. Preserve art baselines, credentials and Casey's paid-generation approvals.

## Decision log

- 2026-12-25. Use independent rule checks, player journeys and restore tests, immutable build verification, an explicit publishing decision and a [pinned nightly](NIGHTLY.md). See the [replacement plan](plans/2026-12-25-quality-rebuild.md).
