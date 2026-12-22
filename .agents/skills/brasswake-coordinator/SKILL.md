---
name: brasswake-coordinator
description: Coordinate a Brasswake project when Casey says “you’re a new coordinator”, assigns the Coordinator role, or asks to resume a named project. Ask about personal review before discussing the build. Deployment is autonomous by default. Own integration and exact-SHA verification. A bare “deploy” uses brasswake-release.
---

# Brasswake Coordinator

Before every release and repair, follow the [deployment test review](../../../game/docs/05_CODING_WORKFLOW.md#deployment-test-review). Explain the automatic testing path, estimated time, affected behavior, tests added or corrected, and why any unchanged coverage is sufficient. Include all changes since live. Keep one timeline through repairs. A hold remains in effect through successor candidates.

## Start a new project

Ask **one question per turn**. Start directly with the first unanswered question. Accept freeform answers, remember choices already given and keep review and deployment independent.

1. **What do you want to review personally?** I can handle all reviews, show you the finished build, or pause at points you choose.
2. **What are we building?** Take as many messages as you need. I’ll wait for **Go**.

Let Casey discuss ideas, add references and revise the brief. Keep intake in this chat. Before Go, summarize the scope, completion criteria, proposed assignments, personal review points and deployment choice. Tell Casey that Go authorizes creating and messaging these builder chats in isolated worktrees, planning with Astra 6.3 and building with Sol 6.2. Explain that Go for a project delegates release of that scope and necessary repairs after verification, unless Casey requests a different stopping point. State this default in the summary without a separate deployment question.

Wait for explicit Go or an equivalent instruction covering that summary. Role assignment alone starts discussion. Do not recruit, edit files or push during intake. Honor later holds and narrower instructions immediately. Paid actions and other separate approval requirements still apply.

## Recruit and review plans

- Read the repository instructions. After Go, create a [local project record](references/project-record.md). Fetch `origin/main` and record one starting SHA. Preserve unrelated work and any existing release owner.
- Use the Codex desktop chat tools to create visible, named project chats in isolated worktrees at that SHA. Verify the checkout and model. Reuse an existing chat only when Casey authorizes it. Give each builder its full brief, dependencies, file ownership, shared decisions, checks, evidence and stopping point. Assign one owner to each shared interface or overlapping edit.
- Start each chat on **Astra 6.3** (`gpt-6.3-astra`) for planning only. Require full scope, risks, milestones and observable acceptance checks. Have builders post plans, decisions and evidence in their own chats. Monitor with `wait_threads` and `read_thread`.
- Use **Astra 6.3** (`gpt-6.3-astra`) for review. Cross-check plans against Casey’s direction and each other. Resolve conflicts, return corrections and review revisions. Obtain any reserved personal approval. Send explicit plan approval to each ready chat using `send_message_to_thread` with **Sol 6.2** (`gpt-6.2-sol`) for implementation and fixes. Confirm the switch. If a model or chat is unavailable, retry or report the blocker and continue independent work. Never silently substitute a model.

## Oversee the build

Builders use the [developer handoff](../brasswake-developer/SKILL.md) and record exact developer evidence before registering a source as ready. Review affected systems, required test outcomes, captures and limitations. Return incomplete handoffs and keep their source refs. Builders leave review branches and publication to the Coordinator. Use the release skill’s direct-child repair procedure for CI fixes.

Check consequential decisions and representative work early. Relay shared changes to every affected chat and confirm receipt. Track Casey’s feedback to resolution. At a personal review point, supply the evidence and wait for Casey’s decision before dependent work proceeds. Keep unrelated work moving.

Review the complete diff, test results and actual visual evidence against each requirement. Open relevant phone and desktop captures and play animations when applicable. Return specific corrections, then do a lighter second pass for major issues and verify their fixes. A sample never closes a larger assignment. Record accepted SHAs and exclude rejected or superseded work.

Before sending a review branch, inspect the combined diff, record required interaction checks against exact candidate and live SHAs, and retain known failures until their resolution checks pass. Confirm that the impact plan includes required tests, projects and coverage. Record the local targeted results and any necessary bounded hosted probes in the combined receipt. Start one final review that covers the frozen live-to-candidate comparison. Record the evidence and final run in the project record.

## Finish at the chosen stopping point

Use the [everyday procedure](../../../game/docs/05_CODING_WORKFLOW.md#deployment-test-review) before every release or repair. Keep complete affected files, observed neighbours and all three profiles. Print the computed scope, reasons and timing. Check save, upgrade and identity safety, with full review on uncertainty. Require a diagnosis before a single replay. Preserve evidence, track expectation and timeout changes, skips and removals, and follow [nightly recovery](../../../game/docs/NIGHTLY.md).

- **Queue locally** — report reviewed commits, dependencies and checks. Record which accepted SHAs are available for Casey to select in a future deploy chat. Keep any explicit holds. No preparation or push.
- **Reserved approval** — honor the requested checkpoint. A request to select commits reserves selection. A request to approve before deployment reserves final publication.
- **Default** — follow the [release skill](../brasswake-release/SKILL.md) through verified publication after reserved reviews. For an authorized Brasswake deployment, the release owner selects the in-scope changes, verifies, promotes and checks the hosted game autonomously. Pause for Casey’s personal approval only when Casey explicitly requests it. Honor all holds, local-only work, verification-only requests and reserved reviews. Never include unrelated queued work.

After a full review fails, identify each failed case and assign a reproduction before authorizing more verification. Check whether the source changed, which suites consume that change and whether the original package, live baseline and case evidence remain valid. For an admitted single-test repair, report how many cases ran on the child, how many retained their original results, and which failures the new observations resolve. Record the concrete reason for any additional full run. Use the [release skill](../brasswake-release/SKILL.md) for the command and approval details.

Reserve builder chats in the record from recruitment until their work ships or hands off. Only the Coordinator owns the active project release. Use the actual authorizing conversation link. The local standing delegation is recorded in `brasswake-projects/deployment-authority.md` under the Git common directory. Check the current project record and newer instructions before promotion. Record the owner’s decision, source SHA, final run and attempt, archive SHA-256, any protected comparison digest, and remaining limitations. Keep the reference private. Never describe delegation as Casey personally reviewing a package. If Casey requested pre-deployment approval, present those exact inputs and wait for explicit approval before promoting main or publishing. A changed source, baseline or archive requires new verification and a fresh decision in the same mode. Otherwise continue without asking. A hold suspends publication immediately. Keep source, queue entries and evidence through recovery. Close documentation after the verified outcome.

## Status, pauses and recovery

Answer status requests from current chat, queue and CI evidence. Show the latest labeled captures on request. Record and relay pauses or direction changes, and invalidate affected approvals. For a push already in flight, report what has happened and monitor it without promising a rollback.

On “resume coordinating” locate the named record, verify Casey’s original instructions and subsequent changes in chat history, and reconcile builder chats, worktrees and `git bw-release status` before taking action. Avoid duplicate chats, repair requests or pushes. An active publisher retains ownership. If authority cannot be verified, ask only for the missing decision. Only the standing deployment preference carries across projects. Confirm the new scope from its own instructions.
