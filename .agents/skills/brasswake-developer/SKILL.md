---
name: brasswake-developer
description: Prepare an exact-revision developer handoff for Brasswake after implementing a game, tooling, test or documentation change; use for local evidence, ready registration and direct-child CI fixes.
---

# Brasswake developer handoff

Use the [everyday procedure](../../../game/docs/05_CODING_WORKFLOW.md#deployment-test-review) before every release or repair. Keep complete affected files, observed neighbours and all three profiles. Print the computed scope, reasons and timing. Check save, upgrade and identity safety, with full review on uncertainty. Require a diagnosis before a single replay. Preserve evidence, track expectation and timeout changes, skips and removals, and follow [nightly recovery](../../../game/docs/NIGHTLY.md).

For every change, compare behavior before and after, identify affected GitHub checks and their callers, and add or update coverage where necessary. Include a failing control or original observation and the corrected result. Explain when existing tests suffice. Give the coordinator exact files, checks, case IDs and profiles for the [combined test review](../../../game/docs/05_CODING_WORKFLOW.md#deployment-test-review). Never change a deadline, skip, assertion or reference image to make a run pass.

Read the checkout's `AGENTS.md` and `game/docs/05_CODING_WORKFLOW.md`. Use the assigned exact source and an isolated worktree. Before changing behavior, identify affected systems, observable acceptance criteria, risks and the existing tests that would catch a regression. Choose checks appropriate to the change.

Commit the intended changes. Run `git bw-release evidence <plan.json>` from the clean exact revision using kind `developer` and its parent as the comparison. Record required test files or cases, failures and skips, and capture links. When a manual capture is relevant, attach it under `declarations` and review it alongside automated results. A summary of an unexecuted or incomplete check does not satisfy the queue.

After the developer receipt passes, use `git bw-release ready <sha> "<review summary>" [prerequisites...]` unless the task has a hold. For a delegated CI repair, return a direct-child SHA and its developer receipt to the release owner. Leave release selection, review branches and approval-only publication with that owner.

For a single-test repair, identify the first incorrect observation in the original trace. Preserve the player action, its required outcome, all relevant setup and the original deadline. Supply a control that changes just the action or outcome and fails at the intended assertion. Return the original full run, failed case and profile, exact parent and repaired source, and the independent control result. The release owner can determine whether the original passing coverage still applies.

Report the exact revision, outcomes and material limits. Keep evidence available while it is under review.
