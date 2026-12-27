# Development with parallel agents

Use the [dialogue guide](guides/dialogue.md) for conversations and scripted scenes in any feature. Check the speaker brief, continuity and existing interaction first. Ask Casey before consequential new lore, a personality change or an unresolved narrative choice. Require a separate agent to review the final exchange in play order and verify it in-game. Check [dialogue evidence](05_CODING_WORKFLOW.md#dialogue-review) before release.

Start feature work with the [development guides](guides/README.md). Carry the example and reason through handoff. When the choice remains unclear, ask Casey before continuing that part.

## Find the right place

| Need | Destination |
| --- | --- |
| Find a rule or feature | [Topic index](README.md#current-game-references) and [open issues](OPEN_ISSUES.md) |
| Find a file or choose a folder | [Source map](MODULES.md) with the guide and first check |
| Change a rule | Update that guide, its dated decision and affected tests together. Link other guides to it. |
| Add a module or guide | [Registration](05_CODING_WORKFLOW.md#source-and-guide-registration) before PR staging |
| Record a complex task | [Temporary plan](05_CODING_WORKFLOW.md#temporary-plans) in the assigned output. Transfer lasting details before handoff. |
| Preserve visual approvals | [Character register](character-assets/README.md) or [field artwork](artwork/field.md) |
| Verify a release | [Release procedure](RELEASE.md) and [public evidence](RELEASE_HISTORY.md) |

Use [the index](README.md) to find a rule and its checks. Start at [AGENTS.md](../../AGENTS.md). Keep one repository and one delivery queue per designated clone.

## Intake

An explicit implementation request delegates delivery of that scope through hosted verification and cleanup. A Go on a defined proposal does the same. Take normal engineering decisions yourself. Ask about a genuine design ambiguity, a consequential irreversible choice or a separate spending or art permission. Honor the latest instructions even if an older record grants broader authority. Questions stay read-only. Stop at a requested plan, preview, personal review or hold.

## Work ownership

1. Check status, live identity and any existing owner. Create a private [project record](../../.agents/skills/brasswake-coordinator/references/project-record.md) in the common Git directory with the request, boundaries, latest authority, evidence, owner, dependencies and next action. Use a short unique project ID. Use lowercase letters, digits and hyphens for IDs and owners.
2. Register the assignment below. Run [open](05_CODING_WORKFLOW.md#automatic-worktree-retirement) once per temporary checkout. Keep every ID and its assigned output folder. Give each builder the [managed output rules](NIGHTLY.md#project-cleanup). Never borrow an active copy. Read architecture and the affected guide, then run the [scope checks](05_CODING_WORKFLOW.md#scope-based-criteria).
3. One owner resolves any shared state, handler, guide or ordering dependency. Separate functions with independent effects can proceed in parallel. Keep new code with the owning system. Use `game/src/bundle.json` for explicit script and CSS order. Keep current entry points, generated data and tightly coupled inputs stable until their dependencies can move together. Verify module registration, output order, the actual test inventory and representative interactions.
4. Commit intended work and the lasting rules. Record the exact tip, checks, limits and private evidence. Keep the workspace available to the integration owner. Send readiness only for a completed deliverable. The agent that receives the assignment **continues in the same turn** through [release and closure](RELEASE.md). A waiting agent records its dependency and leaves the workspace to the elected owner.

Keep the existing release owner through [documentation closure](RELEASE.md#close). A fresh key for the release record keeps the later documentation commit separate from the pinned game source.

## Queue commands

Run from a current checkout in the same clone. The following commands illustrate one assignment. Replace placeholders before use.

```sh
node game/qa/studio.cjs status
node game/qa/studio.cjs start <project> <owner> "<scope>" "<authority reference>" group
node game/qa/release.cjs open <project>
node game/qa/studio.cjs ready <project> <owner> <tip> "<evidence reference>"
node game/qa/studio.cjs work <owner>
```

- Use `group` for compatible independent gameplay changes, `solo` for isolated or risky work, `control` for a documentation or QA task, and `preview` for a requested review. Append existing dependency IDs after the mode. A dependency must close before selection. Respect any explicit priority by recording the required order.
- A multi-part project owner can submit several ready tips together with `together <owner> <project> <tip> "<evidence>"` and more triples. Each owner is responsible for its own review. A single project may instead use multiple registered copies and one integrated tip.
- Ready wakes the first eligible agent, which collects compatible work immediately. While a batch is active, new arrivals wait for the next selection. Run `work <owner>` on resumption and after closure until idle. It returns the original assignment if already selected. A different chat must respect the owner. The queue persists across sessions in `brasswake-delivery/studio.json` in the common Git directory. The working agent runs the process. No unattended job runs while all agents are offline.
- Use `hold <project> "<reason>"` to block a project. Its owner can `resume <project> <owner> "<new authority>"`. For an explicitly approved preview use `authorize <project> <owner> "<decision>"`, then ready. Use `withdraw <project> <owner> "<reason>"` for canceled, unselected work. Preserve its unique data. Global stops take precedence.
- `return <batch> <owner> "<diagnosis>"` releases the selection before promotion. First record failure evidence and park any held scope. Refresh repaired tips before selecting again. A frozen result cannot be edited. Never reuse its proof after a change.
- Reconcile the named owner, actual jobs, receipts, current Git refs and new instructions before `transfer <old-owner> <new-owner> "<handover evidence>"`. Confirm the former writer has stopped. Time alone never authorizes takeover. A leftover `studio.lock` requires checking its process, recorded state and any interrupted write before manual recovery.

## Writing a guide

Lead with the observable outcome. State the controlling rules, exceptions and recovery steps. Link the dependencies, source and tests. Keep one dated decision explaining each lasting change. Use short headings, direct sentences and concrete examples. Use [release history](RELEASE_HISTORY.md) for verification. Update one owner and link to it. Preserve old anchors. Keep private evidence and volatile counts out of prose. New owners must also pass the guide checks in [docs.cjs](../qa/docs.cjs).

## Decision log

- 2026-12-27. Check independent review and playable evidence for dialogue and scripted scenes.

- 2026-12-27. Carry the selected example from intake to release.

- 2026-12-27. Use one module owner, one current guide and a temporary plan per active copy.

- 2026-12-27. Reject new registrations on a pinned game source and use a separate key for the release record within the existing assignment.

- 2026-12-27. Register each owner's temporary outputs at creation. The next checkout resumes due cleanup without crossing into active projects.

- 2026-12-27. Let the first ready owner coordinate publication, keep routine reviews delegated, and assign one writer for each shared decision.
