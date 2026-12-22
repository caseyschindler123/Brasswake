# Brasswake coding workflow

## Coordinator chats

When Casey says **“you’re a new coordinator”** or asks to resume coordinating a Brasswake project, follow the [Coordinator skill](.agents/skills/brasswake-coordinator/SKILL.md). For a new project ask about personal review first and **“What are we building?”** last, one question at a time. Wait for Go. Only the Coordinator releases that project. For an authorized Brasswake deployment, the release owner selects the in-scope changes, verifies, promotes and checks the hosted game autonomously. Pause for Casey’s personal approval only when Casey explicitly requests it. Honor all holds, local-only work, verification-only requests and reserved reviews. Never include unrelated queued work.

## Investigate by default

Treat ideas, questions, investigations and requests for recommendations as read-only. Start implementation when Casey explicitly asks to build, fix or change something. Agreement with a proposal is feedback. A request to update documentation or save a plan authorizes that artifact only.

## Start every implementation task

1. Inspect status and preserve unrelated work. Use an isolated worktree for independent implementation. For game changes read [Project Instructions](game/docs/PROJECT_INSTRUCTIONS.md), [Architecture](game/docs/01_ARCHITECTURE.md) and the relevant topic docs. For docs or Codex rules read the affected instructions and [Coding Workflow](game/docs/05_CODING_WORKFLOW.md). Reuse context already read.
2. Default to **simple**. State the classification, one concrete reason, the approach and observable acceptance criteria. Identify the affected systems and tests that can catch a regression. Choose complex only for a named consequential risk or unresolved design decision. Save complex plans in `game/docs/plans/` and keep their milestones, checks and release status current. Casey can override classification.
3. For human artwork, animation, wearables, held items, portraits or mounts, use the [character art register](game/docs/character-assets/README.md) before designing or generating. Add a missing requirement there, follow the applicable measurements and update the same record with evidence and the review revision.

## Required completion gates

Use the everyday selector during single-player pre-release. Preserve full review for save storage, migrations, character identity or uncertain save safety. Restore full mode before inviting other players. Follow [nightly recovery](game/docs/NIGHTLY.md) and the release priority rules. One justified replay per same-input failure.

Before every deployment or repair, the owner follows the [deployment test review](game/docs/05_CODING_WORKFLOW.md#deployment-test-review). Compare every changed behavior since live to the actual GitHub checks. Add missing coverage, correct obsolete fixtures and explain unchanged coverage. Report the automatic path, estimated time and escalation reasons. Preserve all holds and failure evidence.

- Let affected behavior determine checks. Documentation-only edits need wording and link review and `git diff --check`. Tooling needs focused checks for the affected automation. Game changes use the [scope matrix and actual selection](game/docs/05_CODING_WORKFLOW.md#scope-based-criteria). Preserve relevant failures and the conservative fallback for unknown scope. Open relevant 390×720 and desktop captures for visual changes and record device limits.
- Update the topic owner and dated decision log when behavior, a lasting decision or a current/planned description changes. Link release evidence from one [verified release record](game/docs/RELEASE_HISTORY.md). Mark unshipped features as planned. Leave generated art coordinates and `game/dist/` to their build tools.
- After focused local checks, commit only the intended files and run the required checks on that exact clean source with `git bw-release evidence <plan.json>`. Register passing evidence and a review summary with `git bw-release ready`, subject to Casey's holds. Include failed, skipped and unfinished checks in the evidence.
- The release owner lists and freezes selected sources, verifies the assembled candidate, and records the required local checks and any bounded hosted probes. Run one final verification on a review branch. Record the authorization and verify the exact green candidate and package. Promote and publish autonomously unless Casey explicitly reserved approval, in which case wait for approval of those exact inputs. Record the published commit, Actions link, HTML hash and material limitations after hosted verification. [Release workflow](game/docs/05_CODING_WORKFLOW.md#commit-ci-and-publication)
- Report classification, outcome, actual checks, commit or local-only status, applicable deployment, and material limitations. Reuse passing evidence when it still covers the change.

## Boundaries

Honor Casey's approval requirements for paid image runs and generation settings. Protect credentials and unrelated work. Preserve release gates, assertions and art baselines. The main agent delegates bounded independent work only when it materially helps and owns the integrated result. [Completion and boundaries](game/docs/05_CODING_WORKFLOW.md#completion-and-boundaries)
