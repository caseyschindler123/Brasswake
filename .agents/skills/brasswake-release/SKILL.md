---
name: brasswake-release
description: Verify, publish and recover authorized Brasswake changes with an exact reviewed package.
---

# Release Brasswake

Read current main's AGENTS.md, game/docs/05_CODING_WORKFLOW.md and game/docs/NIGHTLY.md. Use a separate clean worktree from current origin/main. Preserve Casey's holds, excluded work and explicitly reserved decisions. The project owner handles this scope only. Keep existing release ownership. No publication without deployment authority. Never disclose secrets.

From the repository root, use `node game/qa/release.cjs status` to check main, live, the local hold and recent jobs. Inspect the selected project record and new messages. If Casey pauses operations, run `node game/qa/release.cjs hold`, stop any in-flight publisher separately and confirm actual status. Only after Casey authorizes resumption run `node game/qa/release.cjs resume authorized` if a hold is set. This switch is shared by worktrees in this clone. It cannot cancel a remote workflow.

1. Report the in-scope commits and cumulative game changes since live, including anything already on main. Resolve unexpected work before continuing. Compare behavior against `npm run inventory` in game and add missing coverage. Review prior failures and new tests, controls, limits, skips and captures. Run `npm test` and relevant player checks. Keep the exact source, evidence, authorization and baseline in the project record.
2. Use `node game/qa/release.cjs review <full-sha>` in the clean checkout of that commit. Follow the matching Examine Brasswake run for candidate/<full-sha> through every job. A review cannot publish. For failures, preserve logs and the original failing input, diagnose and correct the cause. Test the failure directly and submit the repaired revision. Do not retry to green or overlap multiple candidates for one release.
3. Inspect `node game/qa/release.cjs inspect <full-sha> <review-id>`. Confirm review SHA, attempt one, archive SHA-256, public baseline, all reports and relevant captures. Record the exact decision, scope and circumstances in the local project record. If Casey reserves review wait for that decision. Otherwise proceed under the delegated authority for this release. Tools-only work with no changed game output can fast-forward main without dispatching Pages after verification.
4. Run `node game/qa/release.cjs publish <full-sha> <review-id> <tar-sha256>` only for an authorized game release. It fast-forwards main then dispatches Deliver verified Brasswake on main. Check the resulting Actions run's SHA and inputs. A failure between these operations leaves main ahead. Reconcile main, live and actual workflows before retrying anything. Never force-push or recreate an expired package under earlier approval.
5. Monitor delivery including all hosted profiles. If the site already changed, do not dispatch again. For a confirmed hosted-only infrastructure failure, one diagnosed replay of just the failed hosted jobs can be used while the served identity matches. Otherwise follow the recovery procedure in the coding workflow. Verify the actual release.json and HTML, check all job outcomes, record the publication and close the applicable plan. Keep unresolved failure evidence. Retire temporary release refs after confirmed integration.

Use a forward repair for rollback after explicit approval and proof of save compatibility. Keep the backup restore path and offline protections. Never load a personal save into a test or change player data.
