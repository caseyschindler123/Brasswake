# Automatic retirement of temporary worktrees

Complex · 25 December 2026 · Release tooling for new projects

A mistaken removal could destroy a draft or a recovery path. Limit automatic retirement to fresh worktrees created for one project through the local tool. Historical storage, ongoing writing, personal files, standing verification workspaces and the primary checkout remain outside this change.

1. Register each new temporary source checkout at creation. Require the owner to release its exact final revision once no one is using it. Refuse unknown paths, active jobs and conflicting claims.
2. At release closure, verify public identity, all delivery jobs, the recorded release and retained history. Automatically remove eligible worktrees through Git without force. Record any incomplete cleanup separately from publication.
3. Prove positive and negative controls in isolated repositories. Check links and whitespace, then hand the source and evidence to the deployment coordinator. No deployment or historical removal during development.

Acceptance requires the registered clean tree to disappear with its branch intact. Dirty, ignored, shared, replaced, locked, unmerged, active or interrupted examples must survive. Repeated closure must never touch a replacement path.

## Local results

Implemented creation, owner handoff and [verified closure](../05_CODING_WORKFLOW.md#automatic-worktree-retirement). Seven synthetic tests passed with `node --test game/qa/system/worktrees.test.cjs`. These used disposable Git repositories, including a missing recovery object and a full CLI run with simulated GitHub and hosted responses. The CLI retired the released copy, retained its branch and reported the active copy separately.

The coordinator repeated all seven checks after integration with the [combined release](../RELEASE_HISTORY.md#spoken-replies-and-level-protection). The release validator also accepted the actual delivery, five successful jobs, public receipt, served HTML and release record without removing a workspace. Only disposable fixtures exercised removal. A project owner must confirm all readers have stopped using a source tree before handoff.
