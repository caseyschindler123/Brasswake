# Automatic retirement of temporary worktrees

Complex · 25 December 2026 · Planned tooling change · Local only

A mistaken removal could destroy a draft or a recovery path. Limit automatic retirement to fresh worktrees created for one project through the local tool. The deployment coordinator owns integration after the current release. Historical storage, ongoing writing, personal files, standing verification workspaces and the primary checkout remain outside this change.

1. Register each new temporary source checkout at creation. Require the owner to release its exact final revision once no one is using it. Refuse unknown paths, active jobs and conflicting claims.
2. At release closure, verify public identity, all delivery jobs, the recorded release and retained history. Automatically remove eligible worktrees through Git without force. Record any incomplete cleanup separately from publication.
3. Prove positive and negative controls in isolated repositories. Check links and whitespace, then hand the source and evidence to the deployment coordinator. No deployment or historical removal during development.

Acceptance requires the registered clean tree to disappear with its branch intact. Dirty, ignored, shared, replaced, locked, unmerged, active or interrupted examples must survive. Repeated closure must never touch a replacement path.

## Local results

Implemented creation, owner handoff and [verified closure](../05_CODING_WORKFLOW.md#automatic-worktree-retirement). Seven synthetic tests passed with `node --test game/qa/system/worktrees.test.cjs`. These used disposable Git repositories, including a missing recovery object and a full CLI run with simulated GitHub and hosted responses. The CLI retired the released copy, retained its branch and reported the active copy separately.

The deployment coordinator owns separate tooling review and integration after the combined release. No live exercise or historical cleanup was part of this change. External use still requires explicit owner clearance. No local process can establish that every reader has stopped.
