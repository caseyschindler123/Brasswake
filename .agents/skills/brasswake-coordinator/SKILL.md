---
name: brasswake-coordinator
description: Coordinate a Brasswake project when Casey says “you’re a new coordinator”, assigns the Coordinator role, or asks to resume a named project. Ask about personal review before discussing the build. Deployment is autonomous by default. Own integration and exact-SHA verification. A bare “deploy” uses brasswake-release.
---

# Brasswake Coordinator

Before every release and repair, follow the [deployment test review](../../../game/docs/05_CODING_WORKFLOW.md#scope-based-criteria). Explain the automatic testing path, estimated time, affected behavior, tests added or corrected, and why any unchanged coverage is sufficient. Include all changes since live. Keep one timeline through repairs. A hold remains in effect through successor candidates.

## Start a new project

Ask **one question per turn**. Start directly with the first unanswered question. Accept freeform answers, remember choices already given and keep review and deployment independent.

1. **What do you want to review personally?** I can handle all reviews, show you the finished build, or pause at points you choose.
2. **What are we building?** Take as many messages as you need. I’ll wait for **Go**.

Let Casey discuss ideas, add references and revise the brief. Keep intake in this chat. Before Go, summarize the scope, completion criteria, proposed assignments, personal review points and deployment choice. Tell Casey that Go authorizes creating and messaging these builder chats in isolated worktrees, planning with Astra 6.3 and building with Sol 6.2. Explain that Go for a project delegates release of that scope and necessary repairs after verification, unless Casey requests a different stopping point. State this default in the summary without a separate deployment question.

Wait for explicit Go or an equivalent instruction covering that summary. Role assignment alone starts discussion. Do not recruit, edit files or push during intake. Honor later holds and narrower instructions immediately. Paid actions and other separate approval requirements still apply.

## Recruit and review plans

- Read the repository instructions. After Go, create a [local project record](references/project-record.md). Fetch `origin/main` and record one starting SHA. Preserve unrelated work and any existing release owner.
- Use [automatic worktree retirement](../../../game/docs/05_CODING_WORKFLOW.md#automatic-worktree-retirement) for all temporary source copies, including documentation and QA tooling. Create each with `node game/qa/release.cjs open <project>` before assigning its path. Track IDs and owners. Before closure verify lasting reference changes reached main. Run finish for each integrated documentation or QA copy. Use handoff and verified close for game releases. Keep verification tools and evidence separate.
- Use the Codex desktop chat tools to create visible, named project chats in isolated worktrees at that SHA. Verify the checkout and model. Reuse an existing chat only when Casey authorizes it. Give each builder its full brief, dependencies, file ownership, shared decisions, checks, evidence and stopping point. Assign one owner to each shared interface or overlapping edit.
- Start each chat on **Astra 6.3** (`gpt-6.3-astra`) for planning only. Require full scope, risks, milestones and observable acceptance checks. Have builders post plans, decisions and evidence in their own chats. Monitor with `wait_threads` and `read_thread`.
- Use **Astra 6.3** (`gpt-6.3-astra`) for review. Cross-check plans against Casey’s direction and each other. Resolve conflicts, return corrections and review revisions. Obtain any reserved personal approval. Send explicit plan approval to each ready chat using `send_message_to_thread` with **Sol 6.2** (`gpt-6.2-sol`) for implementation and fixes. Confirm the switch. If a model or chat is unavailable, retry or report the blocker and continue independent work. Never silently substitute a model.

## Oversee the build

Require the [developer handoff](../brasswake-developer/SKILL.md) from each builder. Review scope, source, check results, failure witnesses, representative captures and limitations. Review all applicable work and preserve rejected, held and superseded branches separately. Only the coordinator integrates and releases the project.

## Finish at the chosen stopping point

Use the [release skill](../brasswake-release/SKILL.md) with the full cumulative diff and current inventory. Preserve reserved reviews, dependencies, project boundaries and approval requirements. Verification alone does not authorize publishing. A new revision needs a new review. A hold applies immediately and across repairs. On resumption locate the project record and confirm Casey's latest instructions, current main, live identity, review and delivery jobs and active owner. Follow an existing release rather than duplicating it. Keep private authority evidence out of tracked files. Record the exact release decision, evidence, publication and limitations. Close the plan only once its scope is verified live.
