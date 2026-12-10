---
name: brasswake-release
description: Queue verified Brasswake changes, validate an exact selected batch, and publish its verified package only after Casey approves it. Use for Brasswake deploy, release, Full test, recovery and CI repair handoffs.
---

# Brasswake release

Read the [repository workflow](../../../game/docs/05_CODING_WORKFLOW.md#commit-ci-and-publication) from a current Brasswake checkout. When installed separately, use the same path from the repository root. The shared alias uses locally installed queue tooling. In an isolated tooling checkout use `node game/test/release-queue.js`; install a reviewed revision only when adopting it for the real clone.

## Select and verify

1. Run `git bw-release list` in a fresh release chat. Identify any active owner and read the current project's holds in its local record. Show ready entries with source SHAs, dependencies and evidence status, legacy and unregistered entries, and unpublished main changes. Obtain Casey's selection before preparing a batch. A Coordinator with verified project delegation may select within that delegation after reserved reviews. Selection authorizes review, with publication handled separately.
2. Check exact developer receipts and freeze the selection with `prepare --quick <main> <live> <sources...>` or `prepare --full ...`. Review the exact combined delta and run the affected interaction checks. Use `evidence <plan.json>` on the exact candidate with kind `combined` and the frozen live base. Include unresolved failures. Legacy ready entries need exact developer evidence before selection. Keep ready entries and active source refs when Casey pauses the batch.
3. Run `push <candidate> targeted` to send the review ref. Resolve missing coverage and failures on the exact targeted run. Run `push <candidate> final <targeted-run> <attempt>` after targeted verification passes. **Full test** for a staged full batch follows this same non-publishing path. Reuse verified artifact evidence and retain all applicable final checks.

## Obtain approval and publish

Show Casey the exact candidate SHA, final verification run and attempt, verified archive SHA-256 and relevant remaining limits. Wait for explicit approval of that candidate and artifact. An earlier choice of commits or automatic review does not authorize this step.

Run `git bw-release promote <candidate> <final-run> <attempt> <archive-sha256-or-none> <approval-conversation-link>` after approval. The queue checks the final evidence, fast-forwards main when required, and requests the owner-only `publish-approved.yml` workflow with the source, run, attempt and archive SHA-256. The workflow stages the verified package. If a dispatch may already have been accepted, inspect `git bw-release status` before any further action.

Verify hosted identity and the applicable player flows through the exact publication run. Run `finish <candidate> <publication-run> <attempt>` after the hosted game has matching playable evidence. A documentation or tooling batch without a game delta finishes against its recorded final verification. Capture receipts, update the verified release history and retain held entries. A released batch's verified documentation closure can reuse its evidence.

## Failures and recovery

Follow `git bw-release status` through all selected jobs. Identify failure owners by exact job log, captured assertion and affected paths, then use `route <candidate> <job> <paths...>`. Use the Codex desktop to deliver bounded repair requests only with verified human authorization. The repair owner uses an isolated exact checkout, records developer evidence and returns one direct-child fix without registering a new feature. Track handoffs with `sent`; use `probe` and `probe-recover` only for supported exact failed jobs and recipients.

Apply reviewed repairs with `repair <candidate> <fix-shas...>`, refresh the combined preflight and repeat targeted and final verification for the new revision. A superseding revision or changed live base needs a new approval. An already held game can be adopted by its release owner with `resume-held <old-sha> <tooling-successor-sha>` only when its game inputs match. Draw attention to any added scope before adopting it.

For an authorized rollback, show main, live and the fully verified receipt. `rollback <main> <live>` prepares a forward recovery candidate using its established package and saved-state constraints. Run the ordinary preflight, review phases and explicit approval-only publication. If save compatibility or recovery provenance is uncertain, favor a reviewed forward fix.
