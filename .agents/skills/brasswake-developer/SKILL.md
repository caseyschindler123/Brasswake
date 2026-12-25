---
name: brasswake-developer
description: Prepare a source handoff and regression evidence for an authorized Brasswake change.
---

# Developer handoff

Use AGENTS.md and game/docs/05_CODING_WORKFLOW.md in a clean worktree from current main. Preserve unrelated edits and Casey's holds. Never push a project owner's work.

For a [registered temporary source copy](../../../game/docs/05_CODING_WORKFLOW.md#automatic-worktree-retirement), arrange checks in the project's reusable verification checkout at the same commit. Once all use ends, leave the source checkout and release its ID and exact tip via `release.cjs handoff` from the durable checkout. Report holds and never reuse a released path.

Inspect the changed behavior, an actionable failure witness and the relevant assertions. In game run npm test and review npm run inventory. Add coverage to the appropriate owner in game/qa for new behavior. Prove the case detects the fault. For player changes rebuild and exercise the affected controls with real inputs, including WebKit for touch behavior. Inspect relevant captures, protect art baselines and use disposable profiles only.

Commit intended files and report the SHA, base, dependency order, outcomes, tests run, limitations, changed expectations, failure diagnoses and capture locations. Document any untested risks. Keep the branch for the coordinating owner. Approval of one revision never transfers to a new one. Coordinate integration before publication.
