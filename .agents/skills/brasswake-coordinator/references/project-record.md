# Local Coordinator project record

Store one record per project under `brasswake-projects/<project-slug>/record.md` inside the directory returned by `git rev-parse --path-format=absolute --git-common-dir`. Choose a unique slug. This location persists across worktrees in the same clone. Keep private chat IDs, authorization references and local evidence paths out of tracked documents. Update the record at decisions, handoffs, reviews and release milestones.

## Brief and authority

- Project, Coordinator chat and host, starting main SHA
- Scope, exclusions, acceptance criteria and shared design decisions
- Casey’s Go and original chat references, personal review points and their outcomes
- Project scope, autonomous release by default, any explicit request to approve before deployment, reserved selection or reviews, and later holds

## Reference and closure

For each source ID record the guide, summary or no-change rationale, commit, integration check, owner release and retirement receipt. Name the owner and reason for any hold. Keep the durable reference in the main project.

## Queue and continuity

Link each assigned project ID in the [private queue](../../../../game/docs/DEVELOPMENT.md). Keep the latest authority, exclusions, original feature SHA, integration batch, acceptance evidence and named owner here. The queue stores the turn and current phase. Before changing owner confirm the former writer stopped and reconcile unfinished effects.

## Assignments

| Deliverable | Chat and host | Worktree and branch | Owned files and dependencies | Plan approval and model | Current stage |
|---|---|---|---|---|---|

## Review

| Requirement or feedback | Owner | Evidence and checks | Correction and recheck | Accepted source SHAs and prerequisites |
|---|---|---|---|---|

## Release and recovery

Record main and live baselines, authorized sources, exclusions and dependencies. Keep the private decision, developer checks, failing cases and resolution, exact candidate and review, attempt, archive hash, publication link, hosted evidence, limitations and next action. Preserve ongoing holds, the active owner and current assignments.
