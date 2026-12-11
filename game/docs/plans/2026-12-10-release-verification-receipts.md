# Release verification receipts and preflight

Implementation started at `c04fedc671a775585520cd46a49d42ccada383ad`. The combined evidence gate verified `d3018325`, and Casey approved the published archive. [Eightfold release record](../RELEASE_HISTORY.md#eightfold-first-play-and-release-verification)

Free-text check summaries can currently create ready records and a candidate can proceed to the expensive release path without an execution record for its assembled source. This lane changes the local queue and review guidance. The selector and GitHub workflow have separate owners.

## Milestones and acceptance

1. Implement a machine-local receipt runner and verifier. A plan records the exact revision and comparison, affected systems, declared acceptance checks, risks and known failures. Git supplies the changed paths. Only the runner's allowlisted commands and their parsed outcomes count as automated evidence. The receipt binds logs and reports to the revision with hashes and a clone-local integrity seal. Missing, altered or superseded evidence blocks advancement. A missing, failed, skipped or interrupted required check cannot count as pass.
2. Require developer receipts on new or upgraded ready records and revalidate them before assembly. Existing queue entries keep their owner, dependencies, summary and visibility. Legacy summaries remain usable as review context while release eligibility requires exact verification. Verify the combined receipt against the active candidate and live baseline before pushing one final review branch. Required local targeted checks and any exact-case hosted probes belong in the receipt. Promotion requires matching final proof and the owner's approval.
3. Verify sandbox queues and receipts for valid handoffs, altered artifacts, stale receipt tooling, wrong SHA/comparison, skipped or empty selection, interrupted/failed checks, unresolved prior failures, legacy adoption and combined release blocking. Validate the repository and installed workflow guidance with the skill-creator validator. Use disposable Git repositories, and keep production refs, workflows and publication untouched.

## Coordination

The receipt module owns local evidence and queue enforcement. The selector and workflow owners retain their inputs, job inventory and publish credentials. The queue gates `codex/verify/final/<candidate-sha>` or `codex/verify/full/<candidate-sha>` on the exact combined receipt. Final verification applies the frozen live comparison, and the queue authenticates its raw `bw-selection` bytes before promotion. Optional hosted targeting uses the separate exact-case browser workflow and can satisfy a named preflight probe for one profile and up to six case IDs.

Held-batch adoption preserves original ready refs and the exact historical active stamp. The successor uses the currently verified published SHA as its final coverage base. The default requires equal protected game inputs. Explicit reviewed supplements require exact developer receipts and a combined adoption receipt that binds the ordered supplements to the old and successor SHAs. The queue applies only the protected portions to a temporary Git index and requires their combined result to reproduce the candidate's full protected delta. The read-only run inventory works before the new workflow exists on main.

The approval workflow is owner-only and receives `source`, `verification_run`, `verification_attempt` and `package_sha256` (the game tar SHA-256). Casey approves the verified SHA and archive explicitly. The queue records the conversation reference. A changed revision or live baseline returns to verification and approval.

## Local verification

- Nineteen queue tests passed against disposable bare Git remotes. Coverage includes missing and legacy developer evidence, wrong SHA and comparison, stale runner, altered or missing artifacts, failed, skipped and empty execution, blocked final review while failures remain open, review pushes that leave main unchanged, held-batch continuity, and final and hosted evidence authentication.
- Twenty-three adjacent repair, scope and workflow tests passed using the existing locked dependencies. Tracked and installed developer, Coordinator and release skills passed the skill validator.
- A real read-only inventory and status rehearsal returned the held `c04fedc6` run while the new workflows were absent on fetched main. Every queue ref matched before and after. The real hold's historical live SHA was `66fdd516`. The current published and valid successor baseline is `7cebdabe`. The protected input projection matched the complete real `c04fedc6` → `69b3c646` delta with supplements `f8b6b625`, `fd0b3eb0`, `f81a376e`, and `f55d1a62` in that order.
- The optional hosted evidence checker accepted GitHub run `48601235315`, attempt `1`, for one exact phone WebKit SQL canary on `935b2b92` using a scratch Git directory.
- No production queue state, shared Git alias, workflows, remote branches or Pages were changed by this lane. The installed release guidance records the active hold. The previous mandatory hosted rehearsal was removed to avoid repeating the final CI matrix. The Coordinator can verify the combined flow with the existing final runner and exact-case browser diagnostic contract while publication stays held.

### Promotion recovery

The queue acquires and advances one compare-and-swap reservation before submitting a publication. A pre-submission reservation can be reopened explicitly. A definitive GitHub rejection retains the original approval and permits the same request to retry. A timeout, ambiguous response or old receipt with unknown submission remains blocked against another POST. The [GitHub workflow dispatch API](https://docs.github.com/en/rest/actions/workflows?apiVersion=2026-03-10#create-a-workflow-dispatch-event) returns the run ID used to bind hosted completion. Verify-only closure compares the HTML, offline manifest and service-worker payload hashes against confirmed live content before choosing to dispatch.

The focused tests cover concurrent claims, recovery before submission, main movement, rejected and unknown responses, approval/run/archive binding, and identical-content closeout. They use disposable Git remotes and simulated API results. The runner fingerprint and previous developer receipts remain reusable.
