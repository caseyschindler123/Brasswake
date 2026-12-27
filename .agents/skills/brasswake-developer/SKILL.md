---
name: brasswake-developer
description: Prepare a source handoff and regression evidence for an authorized Brasswake change.
---

# Developer handoff

Start with the [existing templates](../../../game/docs/guides/README.md). Match the player action to the shipped example before implementation or deployment. Preserve current menus and proceed when the match is clear. If unclear, ask Casey and hold that part until answered. Check the [template choice](../../../game/docs/05_CODING_WORKFLOW.md#template-choice) at handoff and before publication.

Use the [dialogue guide](../../../game/docs/guides/dialogue.md) for conversations and scripted scenes in any feature. Check the speaker brief, continuity and existing interaction first. Ask Casey before consequential new lore, a personality change or an unresolved narrative choice. Require a separate agent to review the final exchange in play order and verify it in-game. Check [dialogue evidence](../../../game/docs/05_CODING_WORKFLOW.md#dialogue-review) before release.

Use AGENTS.md and game/docs/05_CODING_WORKFLOW.md in a clean worktree from current main. Preserve unrelated edits and Casey's holds. Feature builders stop at a clean, committed handoff unless they own the queue. Follow [development](../../../game/docs/DEVELOPMENT.md). The project owner sends readiness after integrating its builders. If elected, continue automatically as coordinator through closure. Only the elected owner may publish. A change to the same handler, shared state or execution order has one integration owner.

Use the [registered workspace procedure](../../../game/docs/05_CODING_WORKFLOW.md#automatic-worktree-retirement) for all new temporary source copies. Commit durable explanations and constraints in the owning guide. Hand off its path, tip and summary, or record why existing guidance remains accurate. Use only the assigned [output area and leased scratch](../../../game/docs/NIGHTLY.md#project-cleanup) for disposable checks. Pass the output path and registration to every builder. Keep required evidence outside it. Leave the path and release it only when all readers have finished. For integrated documentation and QA work the owner runs finish. For game work run handoff and have the release owner close after verified delivery. Account for holds and never reuse a released path.

Inspect the changed behavior, an actionable failure witness and the relevant assertions. In game run npm test and review npm run inventory. Add coverage to the appropriate owner in game/qa for new behavior. Prove the case detects the fault. For player changes rebuild and exercise the affected controls with real inputs, including WebKit for touch behavior. Inspect relevant captures, protect art baselines and use disposable profiles only.

Commit intended files and report the SHA, base, dependency order, outcomes, tests run, limitations, changed expectations, failure diagnoses and capture locations. Document any untested risks. Keep the branch for the coordinating owner until verified closure. Approval of one revision never transfers to a new one. Coordinate integration before publication.

Use the [source map](../../../game/docs/MODULES.md) and [temporary plan procedure](../../../game/docs/05_CODING_WORKFLOW.md#temporary-plans). Transfer lasting details and unresolved findings before handoff. Keep build plans out of tracked files.
