---
name: brasswake-deployment-coordinator
description: Coordinate Brasswake releases from named development chats, take over an authorized deployment queue, or check its status. Use the project coordinator for new design intake and the release skill for individual verification and publishing commands.
---

# Brasswake deployment coordinator

Start from Casey's named project and the latest instructions. A status request is read-only. Resolve the exact chat title, host and project, then read its decisions, plans, unpublished changes and outstanding holds. Check earlier turns for changes after the written plan. Do not ask for already settled choices. Resolve ambiguity before assigning work. Message named owners only with Casey's permission. Preserve any existing release owner and follow its running work.

## Resume and reconcile

- Read the current remote main versions of AGENTS.md, game/docs/05_CODING_WORKFLOW.md, game/docs/NIGHTLY.md and .agents/skills/brasswake-release/SKILL.md. A worktree may be many revisions behind. Check Git status, remote refs, live receipt and served HTML, active Actions, holds and open PRs. Use a clean separate worktree on current main. Protect local changes.
- Keep one private queue in the Git common directory at brasswake-projects/deployment-coordinator/record.md, shared across local worktrees. Record the ordered scopes, owner chat IDs, authority and exclusions, review points, baseline, branches, PRs, check results, active job links, failures, deployed SHA and next action. Use the local project record convention in .agents/skills/brasswake-coordinator/references/project-record.md. Recover history from those records and GitHub if the chat changes. Reconcile the actual state before repeating any side effect. Keep personal details out of Git.
- Start a persistent goal only on request. Resume from the first unfinished authorized step. Honor pauses, spending and review restrictions across repairs. Escalate concrete unresolved decisions. Never infer approval from time elapsed.

## Integrate one release at a time

1. Compare old projects with current gameplay, art register, persistence, ownership, story, controls, tests and offline behavior. Review the scope against the original decisions. Keep unrelated and deferred work separate. Have the named owner adapt implementation, evidence, topic guides and plan on a clean branch. Follow the developer handoff and review actual results, including required captures.
2. Reconcile the entire proposed change with the published revision. Require documentation for new and removed rules and the rolling review described in the coding workflow. Review the PR diff and preserve failures. Never merge a historical PR just to clear the list. Record prior direct integrations as such.
3. Open a PR to main for each coordinated change. Follow the exact-commit procedure in game/docs/05_CODING_WORKFLOW.md. Pin base and head, check branch protections and required reviews, preserve the PR head in the integrated history, and test the exact commit destined for main. A merge that changes the SHA requires fresh verification of that SHA before publication. Confirm GitHub marked the PR merged. No force updates.
4. Follow the release skill through the exact archive, publication and public checks. Keep the owner engaged through repairs. Distinguish ready, in review, merged, served and verified live. Never publish again because a hosted test failed. Close records and plans through a documentation PR and verify main has no unexplained differences from live.
5. Verify that durable decisions and measurements reached the owning references in main. For documentation and QA projects without game changes use the registered finish procedure. For a game delivery, complete the release skill's [local closure](../../../game/docs/05_CODING_WORKFLOW.md#automatic-worktree-retirement) for every registered project after the documentation merge. Confirm owners and jobs are finished before closing. Account for each returned ID and any holds in the project record. Historical cleanup remains separate.
6. Report the outcome in plain language with PR and verification links, timing, blockers, limitations and the next queued project. Advance in Casey's order only after the preceding scope reaches its agreed stopping point.

If cleanup was requested, verify no outstanding work before giving an all-clear. Check branches, worktrees, unique or untracked content, original assets, backups and running processes. Preserve the last recovery path. Require independent review and a clean reconstruction without deletion candidates, honor any pre-deletion approval, and compare the retained build and tests again afterward. Cleanup authority is separate from deployment authority.
