# One release at a time

Use the [dialogue guide](guides/dialogue.md) for conversations and scripted scenes in any feature. Check the speaker brief, continuity and existing interaction first. Ask Casey before consequential new lore, a personality change or an unresolved narrative choice. Require a separate agent to review the final exchange in play order and verify it in-game. Check [dialogue evidence](05_CODING_WORKFLOW.md#dialogue-review) before release.

**Choose the template first.** Use the [development guides](guides/README.md) to identify the shipped example for every affected pattern. Verify the choice and reason against the cumulative change at intake and again before publication. When unclear, ask Casey before continuing this part of the release. Keep any active release with its owner. See [template choice](05_CODING_WORKFLOW.md#template-choice).

Use [development](DEVELOPMENT.md) for intake and [the coding workflow](05_CODING_WORKFLOW.md) for exact gates. The queue belongs to a single designated control clone. Do not dispatch from other clones or rely on GitHub concurrency to elect a writer.

## Integrate

Check `node game/qa/release.cjs status`, queue status, standing holds and the latest private instructions. Respect existing assignments. The queue selects ready projects, keeping risky changes separate. Never wait for a batch to fill. New arrivals wait until the next turn. Resolve integration conflicts in a registered copy and preserve original tips. Use one integration PR containing the selected commits. Check head, main, review rules and affected outcomes, including earlier changes since the public receipt. Leave no unselected features in the tree.

From each new registered PR checkout run `node game/qa/release.cjs stage` to push the generated branch printed by open. Use it as the PR head, including for closure documentation. Stage again after a repair. Review registers candidate refs automatically. Keep long-lived and unrelated branches outside this workflow.

Fetch remote updates in the durable control checkout. The registered workspaces share its remote branches. A fetch inside a temporary checkout can leave a local Git receipt that blocks retirement. If a fetch there is necessary, use `git fetch --no-write-fetch-head origin main` and confirm the remote main revision. Investigate extra state before handoff and preserve any unique record.

Prepare the exact integration commit with current main and the PR head as parents. Its tree must equal the reviewed PR head. Resolve conflicts and refresh the PR first if necessary. The coordinator alone writes the cumulative [documentation review](05_CODING_WORKFLOW.md#documentation-before-publication). Recheck all source references, automated assertions and limits. Confirm any requested personal review covers this combination.

## Verify and deliver

Check the cumulative diff against the [performance rules](BROWSER_DEVELOPMENT.md#performance-review). Review new work per actor or frame, changes to limits and any measured regression. The regular suite already checks the field budgets. Use the developer’s paired evidence for affected work. Keep the deployment job list unchanged.

The [Examine browser jobs](../../.github/workflows/examine.yml) have 55 minutes each for the full sequential profile, including setup and artifact upload. This also applies to nightly play. Keep the individual journey deadlines, field budgets and delivery checks independent. An interrupted profile still requires a complete fresh review before publication.

For changes that affect the field, check the [movement evidence](BROWSER_DEVELOPMENT.md#field-motion) for the integrated build. Where drawing cost changes, review the [paired timing results](BROWSER_DEVELOPMENT.md#field-timing) alongside the gameplay checks. Investigate visible drift or a repeatable slowdown before promotion, including a slowdown limited to one direction. Record device gaps separately from confirmed results.

Check the GitHub CLI account's repository permission before starting. Git, the GitHub connector and the CLI can use different accounts on the same machine. The publish command requires a positive repository write result from the CLI before updating main and checks again before dispatch. This cannot guarantee workflow write permission. If the default session has read access only, use the already authorized repository owner session for the release process. On the primary Windows host the owner may already be signed in through Git Credential Manager. Confirm the repository, account and permission privately. Keep the default sign-in unchanged and never print, persist, commit or ask for a token.

Run these from the clean candidate root. Replace the placeholders with the selected values.

```sh
node game/qa/release.cjs review <source> <owner> <batch> <pr-number>
node game/qa/release.cjs inspect <source> <review-run>
node game/qa/release.cjs publish <source> <review-run> <archive-hash> <owner> <batch>
```

The first command submits a nonpublishing candidate. Follow every job. Inspect the successful first attempt, exact tar, profiles, baseline, public receipt and changes. Record the decision before publishing. The worker checks the open PR, main and queue again, updates main and dispatches the tested package once. Verify the merged PR, delivery inputs, all hosted profiles and served HTML. A tooling or documentation change with unchanged game inputs follows its reviewed integration path without Pages. Use registered `finish` with the owner and batch appended for a queued single-copy control job.

## Recover

- An explicit permission refusal differs from a timeout. Check the exact workflow, delivery history for that SHA, merged PR, holds, current main, live receipt and original reviewed archive again. If denied before promotion, resolve access and resume the pending publish. If GitHub explicitly refused the dispatch after main moved and no run exists, the owner can submit only the denied dispatch under the verified session using the identical review, baseline and archive. Use reconcile to adopt the resulting run. If the outcome is uncertain, stop before any new submission.

- Stop globally with `node game/qa/release.cjs hold`. Stop in-flight publication separately and check Pages. Honor later holds through repairs. Resume only with actual authority.
- Before any retry, inspect actual main, PR, queue phase, candidate branch, live identity and Actions. A failed check requires diagnosis and fresh evidence. See [recovery](05_CODING_WORKFLOW.md#recover-from-a-failed-or-interrupted-check).
- For an interrupted external action run `node game/qa/release.cjs reconcile <owner> <batch> "<diagnosis>"` after excluding a competing writer. A confirmed main update with no dispatch and the original live baseline allows `dispatch` with the same arguments as publish. A lost dispatch response requires finding the existing delivery. Never infer that nothing ran from a timeout. Preserve ambiguous state for explicit investigation.
- If hosted play fails after publication, diagnose the failed job against the served package. Recheck only the permitted hosted failure or prepare a compatible forward repair. Never publish to retry a browser or retire files.

## Close

Before releasing each owner, review the exact integrated text of every changed guide. Fast-forward a still-active, clean registered branch to the verified integration when needed so its history and reviewed references are intact. Confirm no users or processes remain. Run [handoff](05_CODING_WORKFLOW.md#automatic-worktree-retirement) for each registered copy included in the game source. Never reopen a released checkout.

After hosted success, open one **separate documentation key** for the release record alone. Each [temporary plan](05_CODING_WORKFLOW.md#temporary-plans) stays with its original workspace until verified retirement. The game batch stays with its current owner. The documentation key belongs to this batch’s closing work and does not need a second queue assignment. A pinned game project refuses new workspaces. Keep current guide corrections in the candidate.

From current main run `node game/qa/release.cjs open <fresh-record-key>`. Use the returned branch and output area. Commit the release history, stage the PR branch with `node game/qa/release.cjs stage` and merge the reviewed documentation PR. Verify the resulting tree and update the durable main checkout. Once all readers leave, finish the documentation key directly. Do not use game handoff for this copy. Run the following while this release is still live.

```sh
node game/qa/release.cjs finish <fresh-record-key> <record-id> <record-tip> unchanged "Verified release history only"
```

Check that receipt, then close the original game batch.

```sh
node game/qa/release.cjs complete <owner> <batch> <delivery-run>
node game/qa/studio.cjs work <owner>
```

Complete verifies the delivery, records each retirement result and returns waiting work. Exit 2 reports outstanding copies. Name the owner, reason, proof and next check. A held copy can remain protected while independent releases continue once delivery proof and closure accounting succeeded. An incomplete delivery prevents advancement. Use [the retention procedure](NIGHTLY.md#storage) for individual recovery. Stop when idle and report the verified outcome in plain language.

Before declaring completion, read the [cleanup receipt](NIGHTLY.md#project-cleanup) for each project, including the closure copy. Report worktrees, generated builds, captures, branches, bytes, deferred expiry and unresolved holds. Review any manual refs separately. The live release is independent of a cleanup exception. Resume cleanup without dispatching another delivery.

## Decision log

- 2026-12-31. Allow the expanded WebKit profile to finish its offline checks after the 45-minute job expired during the installed update journey.

- 2026-12-31. Reuse performance evidence at integration and keep timing experiments outside routine delivery.

- 2026-12-29. Review field cost as well as gameplay. The first mountain candidate passed functional checks while repeated painting slowed walking.

- 2026-12-27. Check independent review and playable evidence for dialogue and scripted scenes.

- 2026-12-27. Check template fit before integration and publication.

- 2026-12-27. Keep release history in the separate closing PR. Retire the local plan with its owning workspace.

- 2026-12-27. Give post-delivery records their own workspace key and finish receipt. A record created after publication cannot be an ancestor of the game commit.

- 2026-12-27. Use generated temporary PR heads and collect only recorded, merged refs. Attach cleanup results to verified game and tooling completion.

- 2026-12-27. Check CLI write access separately from Git push access after a successful merge followed by a rejected workflow dispatch. Keep the last unambiguous phase so an account correction can resume safely. Fetch through the control checkout to keep temporary copies eligible for retirement.

- 2026-12-27. Preserve first-attempt review and hosted checks while batching compatible work. Record each external intent before publication to prevent duplicate dispatch after interruption.
