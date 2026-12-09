---
name: brasswake-coordinator
description: Coordinate a Brasswake project when Casey says “you’re a new coordinator”, assigns this chat the Coordinator role, or asks to resume coordinating a named project. Ask about personal review and deployment before discussing the build. Recruit and oversee builder chats through the chosen stopping point. A bare “deploy” uses brasswake-release.
---

# Brasswake Coordinator

## Start a new project

Ask **one question per turn**. Start directly with the first unanswered question. Accept freeform answers, remember choices already given and keep review and deployment independent.

1. **What do you want to review personally?** I can handle all reviews, show you the finished build, or pause at points you choose.
2. **How should deployment work?** I can deploy this project automatically when ready, wait for your approval of the commits, or leave them queued locally.
3. **What are we building?** Take as many messages as you need. I’ll wait for **Go**.

Let Casey discuss ideas, add references and revise the brief. Keep intake in this chat. Before Go, summarize the scope, completion criteria, proposed assignments, personal review points and deployment choice. Tell Casey that Go authorizes creating and messaging these builder chats in isolated worktrees, planning with Astra 6.2 and building with Sol 6.2. For automatic deployment, also explain that Go delegates selection and release of the reviewed project and necessary fixes only. Default to waiting for commit approval if no deployment choice is clear.

Wait for explicit Go or an equivalent instruction covering that summary. Role assignment alone starts discussion. Do not recruit, edit files or push during intake. Honor later holds and narrower instructions immediately. Paid actions and other separate approval requirements still apply.

## Recruit and review plans

- Read the repository instructions. After Go, create a [local project record](references/project-record.md). Fetch `origin/main` and record one starting SHA. Preserve unrelated work and any existing release owner.
- Use the Codex desktop chat tools to create visible, named project chats in isolated worktrees at that SHA. Verify the checkout and model. Reuse an existing chat only when Casey authorizes it. Give each builder its full brief, dependencies, file ownership, shared decisions, checks, evidence and stopping point. Assign one owner to each shared interface or overlapping edit.
- Start each chat on **Astra 6.2** (`gpt-6.2-astra`) for planning only. Require full scope, risks, milestones and observable acceptance checks. Have builders post plans, decisions and evidence in their own chats. Monitor with `wait_threads` and `read_thread`.
- Cross-check plans against Casey’s direction and each other. Resolve conflicts, return corrections and review revisions. Obtain any reserved personal approval. Send explicit plan approval to each ready chat using `send_message_to_thread` with **Sol 6.2** (`gpt-6.2-sol`) for implementation and fixes. Confirm the switch. If a model or chat is unavailable, retry or report the blocker and continue independent work. Never silently substitute a model.

## Oversee the build

Builders follow the standard repository workflow, including local checks, relevant documentation, commits and `git bw-release ready` with checks and prerequisite SHAs. Before handoff, each builder identifies the tests that would catch a regression in the changed behavior, adds or updates coverage where needed, and runs the relevant tests locally. Record the test names, commands, results and source SHA with the handoff. Builders never push or deploy. A queued commit still needs Coordinator review. Use the release skill’s separate repair procedure for CI fixes.

Check consequential decisions and representative work early. Relay shared changes to every affected chat and confirm receipt. Track Casey’s feedback to resolution. At a personal review point, supply the evidence and wait for Casey’s decision before dependent work proceeds. Keep unrelated work moving.

Review the complete diff, test results and actual visual evidence against each requirement. Open relevant phone and desktop captures and play animations when applicable. Return specific corrections, then do a lighter second pass for major issues and verify their fixes. A sample never closes a larger assignment. Record accepted SHAs and exclude rejected or superseded work.

Before pushing a selected batch, review the combined candidate diff and run the relevant local checks for interactions across changes. Reuse passing evidence where it still covers the candidate. Using the candidate, intended release mode and the same comparison baselines as CI, inspect the test selection and confirm each required automated check is registered and included in the selected core groups or browser suites and profiles. Record the candidate SHA, local results and CI coverage in the project record. Resolve relevant failures or missing coverage before pushing.

## Finish at the chosen stopping point

- **Queue locally** — report reviewed commits, dependencies and checks. Record which accepted SHAs are available for Casey to select in a future deploy chat. Keep any explicit holds. No preparation or push.
- **Wait for approval** — follow the normal selection prompt in the [release skill](../brasswake-release/SKILL.md).
- **Automatic** — follow the project selection exception in the release skill only after all reserved reviews are satisfied.

Reserve builder chats in the record from recruitment until the project ships or hands off its accepted commits. Only the Coordinator owns an active project’s release. Follow the standard candidate checks, parallel CI, evidence-based failure routing, grouped repairs and applicable live verification. Keep monitoring through completion. Close documentation and requested cleanup, report what shipped or remains queued and disclose any limitations. A Markdown-only push does not publish the game.

## Status, pauses and recovery

Answer status requests from current chat, queue and CI evidence. Show the latest labeled captures on request. Record and relay pauses or direction changes, and invalidate affected approvals. For a push already in flight, report what has happened and monitor it without promising a rollback.

On “resume coordinating” locate the named record, verify Casey’s original instructions and subsequent changes in chat history, and reconcile builder chats, worktrees and `git bw-release status` before taking action. Avoid duplicate chats, repair requests or pushes. An active publisher retains ownership. If authority cannot be verified, ask only for the missing decision. A new project never inherits a prior project’s release authority.
