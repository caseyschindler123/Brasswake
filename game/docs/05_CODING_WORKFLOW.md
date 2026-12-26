# Brasswake development and release

## Classify and scope

Investigations stay read-only. Start work on Casey's instruction and preserve unrelated edits. State the observable behavior, risk, affected systems, checks and stopping point. Default to simple. For consequential uncertainty, especially ownership, migrations, combat balance or publication, keep the milestones, evidence and remaining risks in a dated plan. Use a clean worktree based on current main. Follow the [project instructions](PROJECT_INSTRUCTIONS.md) and the relevant topic owner.

Before creating a worktree or large output, check free space against estimated peak use. In the existing project record, name the owner, the sources to keep, temporary paths and when to retire them. Reuse the project's clean worktree and locked tools where possible.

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

## Documentation before publication

Check the entire difference from the **published** game, including earlier work on main. Read the [topic index](README.md#current-game-references). For each changed behavior follow the player from prerequisites to result, including refusal, save and reload where relevant. Check the actual controls, rewards, values and exceptions. Search the current guides for former terms, aliases, numbers and links. Replace or remove obsolete passages wherever repeated. Update the index, cross-references, relevant architecture and dated decisions. Preserve the historical record and distinguish unfinished projects from current rules.

The release owner stages the integrated changes, runs `node game/qa/docs.cjs draft` from the repository root and uses its output to replace **one** rolling `game/docs/release-review.json`. Keep the generated live revision and input fingerprint. Split the generated paths into one entry per distinct behavior. Repeat shared files as needed. Packed assets share one path. Each entry names a guide relative to game/docs and explains the observed behavior, supporting check and other places searched in `why`. Cite distinctive, exact Markdown excerpts of at least twelve characters.

| Situation | before | after |
| --- | --- | --- |
| Replaced rule | Former wording from the live revision | New wording in the owning guide |
| New behavior | Empty string | New wording |
| Removed behavior | Obsolete wording | Empty string |
| Existing rule restored or no behavior change | Existing rule | The same rule, with a specific explanation in the rationale |

For example, when entry moves from day 1 to day 2, quote the sentence giving day 1 and its replacement. Search the travel, schedule and gameplay references for other promises about day 1. Name each distinct obsolete instruction. Scope an excerpt to the rule it describes so unrelated uses of a number remain valid.

Use `02_GAMEPLAY.md` for player rules and the relevant [owner guide](../qa/docs.cjs) for other contracts. Add a new dated bullet under `## Decision log` for a changed rule. Keep current rules in topic sections. Stage the review and guides, then run `node game/qa/docs.cjs check`. After a production repair compare the new draft and refresh the affected entries. QA-only repairs leave the production fingerprint unchanged. Documentation and tooling alone still receive link and writing-mirror checks.

Both the local operator and GitHub check the committed revision before review and delivery. A failed check stops publication. The release owner must compare the text with verified behavior, look for contradictions in other wording, and reject inaccurate rationales or unrelated citations. No automatic check can establish the truth of a description. After hosted success, update release history, remove temporary release labels and close the affected plans. Use the [release procedure](#commit-ci-and-publication).

## Development and release selection

Finish implementation by committing intended files, reporting the SHA, measured checks, limitations, dependencies and holds to the owner. Retain source branches until integrated. Review unmerged work with `git worktree list`, `git branch --no-merged origin/main` and the relevant project records. Integrate only authorized sources into one clean branch using Git. Resolve overlaps against current main and review the cumulative diff. Avoid merging retired tooling from older branches. The local branch and project record identify ready work.

## Coordinated pull requests

The [deployment coordinator](../../.agents/skills/brasswake-deployment-coordinator/SKILL.md) opens a pull request to main for the authorized branch, including documentation closure. Check the exact head, base, full diff, review requirements and mergeability. Record the PR in the project record and link it from the verified release entry for a game change. Keep unrelated work and superseded proposals separate.

For a game change, prepare the integration commit locally from the pinned main and PR head. Preserve both parents when merging. Run the [release procedure](#commit-ci-and-publication) on that exact integration commit. Immediately before publishing, recheck the open PR, its head, base, required approvals, checks, holds and main. Where permitted, the release operator can fast-forward main to the reviewed integration commit that includes the PR head. Confirm GitHub records the PR as merged. If repository rules require a platform merge, follow those rules and review the resulting exact main commit before dispatching Pages. A changed head or base requires reconciliation and a fresh integrated review.

For documentation alone, review the proposed text, links and whitespace, merge the reviewed PR and verify the resulting tree against the expected files. Skip Pages. Confirm that any differences from the public build are understood before starting another release.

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

At handoff, account for each temporary path. After verified integration, retire only authorized outputs and clean worktrees the project created. Check ignored files, links, other users of the path and the recovery source first. Preserve drafts, original assets, saves and required evidence. Record what remains, why, and who will revisit it. The [QA cleanup limits](NIGHTLY.md#storage) cover test output only.

### Automatic worktree retirement

For new game projects, use the local release tool for temporary source worktrees by default. Run these commands at the root of a separate, durable control checkout in the same clone. Respect holds at every step. Only newly registered copies under `work/bw-disposable/` qualify. Existing, personal, writing, evidence, standing deployment and verification workspaces stay outside this process.

1. Fetch main. Run `node game/qa/release.cjs open <project>` for each needed source copy. Use one unique lowercase project key throughout the release. Record the returned ID, branch, base, path and owner in the project record. Keep the generated branch. Use a reusable verification checkout at the exact source commit for builds, dependencies and tests. Keep outputs and evidence out of temporary trees.
2. At final handoff, the owner must confirm all readers, chats, jobs and shared references have finished with that path and all wanted work is committed. Leave the directory. Run `node game/qa/release.cjs handoff <project> <id> <full-tip-sha>` from the control checkout and record the result. This releases that exact copy for removal. Never resume work there. If a need arises, stop closure and lock the tree with `git worktree lock` first. External readers cannot be detected reliably.
3. After delivery, all hosted checks and the release documentation merge, use a clean control checkout at current remote main. The newest release entry must include the full live SHA, a Markdown link to the delivery run and the public HTML SHA-256. Finish each registered project with `node game/qa/release.cjs close <full-live-sha> <delivery-run-id> <project>`. This verifies the release and automatically removes eligible worktrees through Git without force. No hook or background sweep runs. Keep branches for recovery via `git worktree add <fresh-path> <retained-branch>`.
4. Match every ID to the project record. Exit 2 means a copy was held. Exit 1 means closure failed. Record the reason and follow-up owner. Never republish to fix cleanup. Check private receipts under `brasswake-delivery/temporary/` in the Git common directory. Reconcile an interrupted operation or busy lock with the owner before any retry. Never clear it blindly.

Only an exact ancestor of the delivered source with complete local Git objects, matching registration and a clean, fully tracked tree qualifies. Preserve ignored files, extra folders, links, locks, uncertain use, changed history and incomplete handoffs for review. A squash or cherry-pick can leave the original tip outside the delivered history. Tooling-only integrations and historical copies require separate review.

Git can create `config.worktree` in a complete checkout. With the local worktree configuration extension enabled, only the exact disabled defaults for sparse checkout, cone mode and sparse index qualify. Handoff and removal check the same ordinary single-link file. Missing, replaced, customized or linked settings after handoff hold the copy. Leave those settings intact for review.

## Decision log

- 2026-12-26. Start at the [current project map](../../README.md#find-the-current-files). Before removing a historical copy, check the individual paths, their owners and dependencies. Verify recovery and protect [character source material](character-assets/template-recovery.md). Keep required diagnostic evidence and label any discarded intermediate frames. A clean Git status alone cannot establish whether ignored files are disposable.

- 2026-12-26. [Recognize Git’s complete checkout defaults](plans/2026-12-26-current-workspace.md) during owner handoff and verified closure. Keep custom workspace settings protected.
- 2026-12-25. [Register temporary source trees at creation](plans/2026-12-25-automatic-worktree-retirement.md) and retire released copies automatically at verified local game release closure.

- 2026-12-25. Track temporary storage from project start through closure in the existing record. See the [workspace review](plans/2026-12-25-deployment-coordination.md).

- 2026-12-25. Track named projects through a pull request, exact review, public proof and a documentation closure. See the [coordination plan](plans/2026-12-25-deployment-coordination.md).

- 2026-12-25. Check current and retired documentation against the published game before review and delivery. See the [documentation plan](plans/2026-12-25-release-documentation.md).

- 2026-12-25. Use independent rule checks, player journeys and restore tests, immutable build verification, an explicit publishing decision and a [pinned nightly](NIGHTLY.md). See the [replacement plan](plans/2026-12-25-quality-rebuild.md).
