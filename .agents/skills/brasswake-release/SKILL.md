---
name: brasswake-release
description: Queue verified Brasswake changes, validate an exact selected batch, and publish its verified package only after Casey approves it. Use for Brasswake deploy, release, Full test, recovery and CI repair handoffs.
---

# Brasswake release

Read the [repository workflow](../../../game/docs/05_CODING_WORKFLOW.md#commit-ci-and-publication) from a current Brasswake checkout. When installed separately, use the same path from the repository root. The shared alias uses locally installed queue tooling. In an isolated tooling checkout use `node game/test/release-queue.js`; install a reviewed revision only when adopting it for the real clone.

## Select and verify

1. Run `git bw-release list` in a fresh release chat. Identify any active owner and read the current project's holds in its local record. Show ready entries with source SHAs, dependencies and evidence status, legacy and unregistered entries, and unpublished main changes. Obtain Casey's selection before preparing a batch. A Coordinator with verified project delegation may select within that delegation after reserved reviews. Selection authorizes review, with publication handled separately.
2. Check exact developer receipts and freeze the selection with `prepare --quick <main> <live> <sources...>` or `prepare --full ...`. Review the exact combined delta and run the affected interaction checks. Use `evidence <plan.json>` on the exact candidate with kind `combined` and the frozen live base. Include unresolved failures. Legacy ready entries need exact developer evidence before selection. Keep ready entries and active source refs when Casey pauses the batch.
3. Run the required local checks and resolve any known failures on the exact candidate. Use the exact-case browser diagnostic only for a needed hosted probe. Its verification scope is one profile and up to six Playwright case IDs. Include any required probe in the combined receipt. Run `push <candidate>` once to start final verification on its review ref. **Full test** for a staged full batch uses this same non-publishing path and the frozen live comparison.

## Obtain approval and publish

Show Casey the exact candidate SHA, final verification run and attempt, verified archive SHA-256 and relevant remaining limits. Wait for explicit approval of that candidate and artifact. An earlier choice of commits or automatic review does not authorize this step.

Run `git bw-release promote <candidate> <final-run> <attempt> <archive-sha256-or-none> <approval-conversation-link>` after approval. The queue checks the final evidence and fast-forwards main when required. For a changed package, it submits the source, verification run and attempt, and archive SHA-256 to owner-only `publish-approved.yml`. Use the exact publication run ID returned by the request. If the verified HTML, offline manifest and service worker already match the live game, close the approved revision as verification-only. When a final run lacks a package for changed game paths, prepare full verification to produce the package before asking for approval.

If a local reservation stopped before submission, use `git bw-release promote-recover <candidate>` to release that reservation. If GitHub definitively rejected the POST, correct the cause and repeat the original approved command. For an unknown submission, inspect `git bw-release status` and reconcile the GitHub outcome with the release owner before any further action. A missing run in the list does not establish rejection.

Verify hosted identity and the applicable player flows through the exact publication run. Run `finish <candidate> <publication-run> <attempt>` after the hosted game has matching playable evidence. A documentation or tooling batch without a game delta finishes against its recorded final verification. Capture receipts, update the verified release history and retain held entries. A released batch's verified documentation closure can reuse its evidence.

## Failures and recovery

Follow `git bw-release status` through all selected jobs. Identify failure owners by exact job log, captured assertion and affected paths, then use `route <candidate> <job> <paths...>`. Use the Codex desktop to deliver bounded repair requests only with verified human authorization. The repair owner uses an isolated exact checkout, records developer evidence and returns one direct-child fix without registering a new feature. Track handoffs with `sent`; use `probe` and `probe-recover` only for supported exact failed jobs and recipients.

For an infrastructure failure with the same source, preserve the original evidence and rerun the failed jobs on their original run after diagnosing the cause. For a code repair, establish what changed and run the affected checks first. A passing standalone replay alone cannot explain an intermittent failure.

When the reviewed repair verifier is installed, a single edited test body can qualify for a narrower final review. The complete parent run must account for every selected case. Obtain its original failure, verify that the rebuilt game bytes match, and run the complete affected browser suite across all required profiles on the repaired source. The independent comparison must also show that the repaired test catches a deliberately missing action. Inspect the counts and run identities of the cases replayed and the earlier results retained. Use `push <candidate> --repair-proof <successful-comparison-run> <attempt>` with a fresh combined receipt. For this path include the comparison SHA-256 in Casey's approval and append that digest to the ordinary promote command. Keep the historical failure visible. Changes to game behavior, shared test helpers, configuration or unverifiable evidence need a broader review. Record the reason before selecting `--full`. The rollout plan tracks activation and independent validation.

Apply reviewed repairs with `repair <candidate> <fix-shas...>` and refresh the exact combined preflight. A superseding revision or changed live base needs a new approval. An already held game can be adopted by its release owner with `resume-held <old-sha> <successor-sha>` when its protected inputs match. For approved input changes, pass `--supplement <sha> ...` in reviewed order. First record developer evidence on each supplement and an adoption receipt from the held SHA to the successor that names those supplements. The patch projection must match all protected input changes. The archive keeps the original hold stamp. Use the current verified published SHA for the successor's combined receipt and final comparison. Keep the batch on hold and retain the original ready records.

For an authorized rollback, show main, live and the fully verified receipt. `rollback <main> <live>` prepares a forward recovery candidate using its established package and saved-state constraints. Run the ordinary preflight, final verification and explicit approval-only publication. If save compatibility or recovery provenance is uncertain, favor a reviewed forward fix.
