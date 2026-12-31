# Brasswake coding workflow

## Project and authority

For deployment from a named project chat or an existing release queue, use the [Deployment Coordinator skill](.agents/skills/brasswake-deployment-coordinator/SKILL.md). Preserve the active owner and follow the [pull request procedure](game/docs/05_CODING_WORKFLOW.md#coordinated-pull-requests). Status questions stay read-only.

Use the [Coordinator skill](.agents/skills/brasswake-coordinator/SKILL.md) for coordination. An explicit request to implement a change, or Go on a defined brief, delegates its integration, verification, necessary repairs, publication and closure. Personal review is opt-in. Do not ask for routine confirmations or make Casey relay assignments. A role assignment alone opens discussion. Ask only for the missing brief.

## Investigate by default

Ideas, questions, status and recommendations stay read-only. Agreement is feedback. A plan, preview or verification request ends at that deliverable. Respect exclusions, reserved review, paid-work and artwork permissions, holds, irreversible decisions and existing owners. Ask one short question only when authority or an important outcome remains genuinely unresolved.

For implementation, use the [shared queue](game/docs/DEVELOPMENT.md) and [release runbook](game/docs/RELEASE.md). Register each project, record the exact authority and run readiness from the owning chat. The elected coordinator drains the queue through verified closure. A queued change never takes over another active release. Put durable knowledge in the [owning system guide](game/docs/README.md).

## Choose the existing template first

Use [authored artwork](game/docs/03_ART_STYLE.md#authored-images) for every in-game image. Never create images programmatically. Code may load, position, crop, project, animate and composite finished artwork. Leave missing art pending and never draw a substitute.

Before development, handoff and deployment, use the [development guides](game/docs/guides/README.md) to match the actual action to an existing example. Reuse the shipped template and preserve existing menus. If the choice remains unclear, ask Casey and wait for the answer on that part before building or publishing. Record the choice and why it fits at [release review](game/docs/05_CODING_WORKFLOW.md#template-choice). Continue independent work.

Use the [dialogue guide](game/docs/guides/dialogue.md) for conversations and scripted scenes in any feature. Check the speaker brief, continuity and existing interaction first. Ask Casey before consequential new lore, a personality change or an unresolved narrative choice. Require a separate agent to review the final exchange in play order and verify it in-game. Check [dialogue evidence](game/docs/05_CODING_WORKFLOW.md#dialogue-review) before release.

## Start every implementation task

1. Inspect status and preserve unrelated work. Use an isolated worktree at current main. For every new temporary source copy, including documentation and QA tooling, follow [automatic worktree retirement](game/docs/05_CODING_WORKFLOW.md#automatic-worktree-retirement) from creation through verified completion. Use the registered open command before assigning a path. Give each builder its [managed output folder](game/docs/NIGHTLY.md#project-cleanup) for disposable builds, scripts and captures. Run custom Node checks through `game/qa/temporary.cjs`. Use `node game/qa/release.cjs stage` for registered PR branches. Read [Project Instructions](game/docs/PROJECT_INSTRUCTIONS.md), [Architecture](game/docs/01_ARCHITECTURE.md) and relevant topic docs. For docs or instructions also read [Coding Workflow](game/docs/05_CODING_WORKFLOW.md).
2. Default to simple. Report classification, reason, approach and observable acceptance criteria. Use complex for a consequential risk or unresolved decision. Use the registered [temporary plan](game/docs/05_CODING_WORKFLOW.md#temporary-plans) for complex work. Find the [guide](game/docs/README.md#current-game-references) and [module owner](game/docs/MODULES.md) first. Update both indexes when adding owners and map every new source file. Casey can override classification.
3. For human artwork, animation, wearables, held items, portraits or mounts, consult the [character register](game/docs/character-assets/README.md) first. Record missing requirements, measurements, evidence and review revision there. Use the [artwork index](game/docs/ARTWORK.md) for locations, source ownership and what ships.

## Required completion gates

- Apply the [performance review](game/docs/BROWSER_DEVELOPMENT.md#performance-review) to new repeated work, resource retention and blocking calls. Check the affected budget in the existing suite and report any change to limits. Keep paired timing local to affected work.
- Follow [scope criteria](game/docs/05_CODING_WORKFLOW.md#scope-based-criteria). Use the actual inventory. Protect saves, character and world identity, restore/export and interrupted offline updates. Use synthetic data. Preserve failure evidence and approved art baselines. Inspect relevant 390×720 and desktop captures and state device limits.
- Add coverage for changed behavior, prove the failure on bad inputs and preserve real player actions. Disclose any changed assertions, thresholds, timeouts, skips or exclusions. No retries to green.
- Replace obsolete guidance, document new behavior in each affected guide and update its dated decision log. Follow [documentation before publication](game/docs/05_CODING_WORKFLOW.md#documentation-before-publication) for every game release. Mark unshipped work as planned. Leave generated coordinates and game/dist to build tools.
- Put all lasting knowledge in the owning main-project reference. Cite its path and commit at handoff, or explain why no durable guidance changed. Verify it reached main. Complete registered workspace retirement automatically with the matching finish or handoff and close procedure. Report the cleanup receipt, deferred expiry and any hold.
- Commit only intended files. Follow the [developer handoff](.agents/skills/brasswake-developer/SKILL.md). For authorized deployment use the [release skill](.agents/skills/brasswake-release/SKILL.md). Require exact source, tested package, public identity and hosted play. Record one [verified release](game/docs/RELEASE_HISTORY.md) with source, run, date, HTML hash and limitations. Follow [nightly recovery and storage limits](game/docs/NIGHTLY.md).
- Report classification, outcome, checks, commit or local status, deployment and limitations. The main agent owns integration. Delegate bounded independent work when it materially helps.

## Boundaries

Protect credentials and unrelated work. Honor approval requirements for paid image runs and generation settings. Preserve user assets, saves, assertions and art baselines.
