# Release verification receipts and preflight

Status: implemented and locally verified. Source starts at `c04fedc671a775585520cd46a49d42ccada383ad`. Combined integration and the pending game publication remain open. Casey's publication hold is active.

Free-text check summaries can currently create ready records and a candidate can proceed to the expensive release path without an execution record for its assembled source. This lane changes the local queue and review guidance. The selector and GitHub workflow have separate owners.

## Milestones and acceptance

1. Implement a machine-local receipt runner and verifier. A plan records the exact revision and comparison, affected systems, declared acceptance checks, risks and known failures. Git supplies the changed paths. Only the runner's allowlisted commands and their parsed outcomes count as automated evidence. The receipt binds logs and reports to the revision with hashes and a clone-local integrity seal. Missing, altered or superseded evidence blocks advancement. A missing, failed, skipped or interrupted required check cannot count as pass.
2. Require developer receipts on new or upgraded ready records and revalidate them before assembly. Existing queue entries keep their owner, dependencies, summary and visibility. Legacy summaries remain usable as review context while release eligibility requires exact verification. Verify the combined receipt against the active candidate and live baseline before pushing its targeted review branch. Require matching targeted evidence for final review, and a matching final proof and the owner's approval for promotion.
3. Verify sandbox queues and receipts for valid handoffs, altered artifacts, stale receipt tooling, wrong SHA/comparison, skipped or empty selection, interrupted/failed checks, unresolved prior failures, legacy adoption and combined release blocking. Validate the repository and installed workflow guidance with the skill-creator validator. Use disposable Git repositories, and keep production refs, workflows and publication untouched.

## Coordination

The receipt module owns local evidence and queue enforcement. The selector and workflow owners retain their inputs, job inventory and publish credentials. The queue gates the targeted branch `codex/verify/probe/<frozen-live-sha>/<candidate-sha>` on the combined receipt. The runner must use that verified ancestor as the diagnostic coverage base. The final branch remains `codex/verify/final/<candidate-sha>` or `codex/verify/full/<candidate-sha>`. The queue checks both receipts, their raw `bw-selection` bytes and the same candidate/comparison before promotion.

The approval workflow is owner-only and receives `source`, `verification_run`, `verification_attempt` and `package_sha256` (the game tar SHA-256). Casey approves the verified SHA and archive explicitly. The queue records the conversation reference. A changed revision or live baseline returns to verification and approval.

## Local verification

- Fourteen queue tests passed against disposable bare Git remotes. Coverage includes missing and legacy developer evidence, wrong SHA and comparison, stale runner, altered or missing artifacts, failed, skipped and empty execution, blocked final review while failures remain open, review pushes that leave main unchanged, held-batch continuity, and final and hosted evidence authentication.
- Twenty-three adjacent repair, scope and workflow tests passed using the existing locked dependencies. Tracked and installed developer, Coordinator and release skills passed the skill validator.
- No production queue state, shared Git alias, workflows, remote branches or Pages were changed by this lane. The installed release guidance records the active hold. The combined hosted review still needs the runner to wire the tested `frozenTargetedBase(ref, source)` helper or its equivalent to the diagnostic comparison. Then the Coordinator can verify the complete flow without publishing.
