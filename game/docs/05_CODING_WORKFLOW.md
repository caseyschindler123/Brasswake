# Brasswake development and release

## Start here

Follow [parallel development](DEVELOPMENT.md) for project intake, ready work and automatic coordination. Follow the [release runbook](RELEASE.md) for the exact commands and interruption handling. The [documentation index](README.md) maps each topic to its owner.

## Classify and scope

Investigations stay read-only. Start work on Casey's instruction and preserve unrelated edits. State the observable behavior, risk, affected systems, checks and stopping point. Default to simple. For consequential uncertainty, especially ownership, migrations, combat balance or publication, keep the milestones, evidence and remaining risks in a [temporary plan](#temporary-plans). Use a clean worktree based on current main. Follow the [project instructions](PROJECT_INSTRUCTIONS.md) and the relevant topic owner.

Before creating a worktree or large output, check free space against estimated peak use. In the existing project record, name the owner, the sources to keep, temporary paths and when to retire them. Reuse the project's clean worktree and locked tools where possible.

## Scope-based criteria

Apply the [performance review](BROWSER_DEVELOPMENT.md#performance-review) when scoping the work and reviewing the full change. Flag new repeated work, retained resources and blocking operations. Record the bound and affected check in the existing handoff. Reuse the same player action or a small rule test. Keep wall-clock comparisons local to affected changes.

| Work | Before handoff |
|---|---|
| Documentation | Review wording, links, status and whitespace. A docs-only push has no publication. |
| Tooling | Exercise the affected commands with passing and failing controls. Trial a changed workflow on a nonpublishing branch. |
| A rule, data table or SQL | Run the developer checks. Prove a relevant boundary and its opposite against production behavior. |
| Gameplay, layout, inputs or presentation | Run the affected player journeys. Inspect relevant 390×720 and desktop captures, plus landscape when affected. Record device limits. |
| Field movement, scenery, terrain, effects, visible characters or world controls | Check [shared placement](artwork/field.md#shared-camera-and-world-placement) and [walking in motion](BROWSER_DEVELOPMENT.md#field-motion). For changes to drawing cost, caching or per-frame work, compare [paired frame timing](BROWSER_DEVELOPMENT.md#field-timing) before handoff. |
| Save, identity, storage, offline or migration | Include recovery, cross-world isolation, interrupted writes and real load-and-play. Use synthetic data in a disposable browser context. Never access personal saves. |
| Shared or uncertain change | Include all potentially affected cases and cross-system interactions. Add missing coverage before sending it to GitHub. |

## Commands and selection

Use Node from the root version file. In `game/`, run `npm ci` and install locked engines once with `npx playwright install chromium webkit`. Reuse matching installations. Linux machines without system dependencies can use the pinned image in [Examine](../../.github/workflows/examine.yml).

- `npm test` runs the rules, service worker fault models, saves and infrastructure controls, with no game build. For one file, use `node --test qa/rules/sql.test.cjs`.
- For a registered worktree prefer the [managed package](NIGHTLY.md#project-cleanup). A direct `npm run build` writes the local package and must match the exact handoff commit. `npm run dev` serves it only on [loopback](http://localhost:4173/Brasswake/). Use a clean browser profile. See [player checks](BROWSER_DEVELOPMENT.md).
- `npm run inventory` shows the actual checks by profile and mode. `npm run play -- phone-webkit new-arrival` exercises one case on a built package. Rebuild after edits. Partial results never count as a release.
- `npm run check` builds, validates packaged assets, runs developer checks and plays the normal journeys on all three profiles. `npm run full` also includes stress and fault scenarios. A specific device argument limits either local command. Run sequentially on constrained machines.
- `node qa/storage.cjs report` forecasts cleanup without writing. The [storage policy](NIGHTLY.md#storage) explains what the next check or `npm run storage` will reclaim. Protect needed evidence before running checks. Keep the gameplay tester, private studies, approvals and unique outputs outside disposable storage.
- For a temporary local build, use `npm run storage -- preview` from `game/`. After the last reader stops, run `npm run storage -- release-preview <preview-directory-name>`. Only explicitly released, unchanged previews qualify after 72 hours. Reclamation runs on use. No timer removes workspaces.

## Preserve player coverage

Add a real player check for each lasting feature. Exercise its failing state before release and keep its protections when changing the implementation. Compare the result of `node game/qa/coverage.cjs` with [the recorded journeys](../qa/journeys.json) and record deliberate additions. The developer suite checks every profile and mode. Candidate verification compares that record with the deployed one. An omitted check, narrower device list or move out of regular or public play fails verification.

Keep existing checks unless Casey explicitly authorizes replacing the behavior. For each approved replacement, record the authority privately and add a `replacements` entry to the rolling release review for each affected profile and mode. Use `removed` for the prior profile/mode/name, `replacement` for the new journey name in the same group and `decision` for the ISO date and reason. Review the actual actions and assertions in both cases. Names alone cannot prove equivalent behavior.

## Deployment test review

Before each candidate or repair, inspect the entire diff from the published commit, including unrelated-looking changes already on main. Check the author's instructions, held work, dependencies and observed defects. Record the file groups, changed player outcomes, implicated check names and profiles, proof of a failure on bad input, local results and any untested edge in the project record. Explain any edits to expectations, assets, thresholds, timeouts or registration. Do not relax an assertion to get a pass.

Use the complete release inventory on every candidate. All devices run in parallel on GitHub. The desktop worker also runs the pure rules, fault controls and art verification. One author checks the change locally and one exact combined revision goes through remote review. An existing green run applies only to the identical source, baseline and package. Add tests where the inventory does not cover a changed behavior. Reserve real interactions for controls, rendering, persistence and integration, including the normal first session. Practice shortcuts cannot establish that a player earned an unlock.

## Template choice

For a menu change, identify the player action and the existing page that performs it. Trace entry from the actual character or location. A new vendor role, item type or building does not justify a new buying screen. Follow the [vendor guide](guides/menus.md) for retail. In the review, name the available tabs and verify them on the actual shop, including return from inspection and sale review. A passing transaction test alone cannot catch a route to the wrong menu. If a genuinely new interaction has no clear match, resolve the template choice before building it.

At intake, implementation and release, start with the [development guides](guides/README.md). Trace the intended player action to a working example. Reuse it without routine approval. Preserve existing menus. When the fit is unclear after inspection, **ask Casey** which interaction to use. Stop the affected change before implementation or publication, give a concise choice and keep unrelated work moving. Record the answer privately. Never infer it from a passing test or elapsed time.

The draft suggests an owner and a file for direct edits to known templates. Verify those suggestions. For each distinct pattern in a game change, add one entry to the top-level `templates` array in the rolling review. The following entry illustrates a full vendor. Use the actual guide ID, a tracked example linked by that guide and a specific reason. Repeat for other affected patterns.

```json
{
  "templates": [
    {
      "guide": "menus",
      "example": "game/src/interface/menu_market.js",
      "reason": "Players buy stock and review a basket of sales at one counter."
    }
  ]
}
```

For unrelated work such as a service worker repair, use one entry with `guide` set to `none`, an empty `example` and the technical reason. A new pattern requested by Casey needs a documented example in the relevant guide. Include the agreed scope without private correspondence. Never mark an unresolved choice as unrelated. The release owner checks the actual fit and any user decision. The [validator](../qa/guides.cjs) rejects missing, unlinked, repeated and unfinished entries. Documentation and QA alone need no rolling review.

## Dialogue review

Apply the [scene guide](guides/dialogue.md) to new or changed dialogue, scripted actions, narration, choices, generated variants and resumed exchanges anywhere in the game. At intake, trace the current route and read the speaker brief, examples and continuity. Routine writing can proceed. Check existing authority before consequential new lore or a personality change. Ask Casey about an unapproved change or ambiguous narrative choice before proceeding with that part.

1. Stage the integrated production inputs and writing references. Run `node game/qa/docs.cjs draft`. Known dialogue modules propose the `dialogue` template. Inspect the entire diff, including shared files. If the script lives elsewhere, use `node game/qa/docs.cjs draft-dialogue` and supply the closest example from the dialogue guide alongside other applicable templates. For unrelated scripts or data explain why the exchange is unaffected in `dialogue.unaffected`. Keep the generated revision and reassess the explanation if inputs change. Never use that field for scene work.
2. Send a second agent who authored none of the change the staged revision, assembled dialogue in play order, route details and reference links. Ask for an independent reading before sharing the writer’s opinion. Request specific evidence for naturalness, voice, knowledge, choices and consequences, including alternate and interrupted routes. Return findings to the writer and have the reader recheck the repaired scene. Do not self-approve. Hold the affected release if the reader is unavailable, findings remain or an answer is outstanding.
3. Verify each affected scene in-game and record a new, specific scene and route observation plus limitations in [story coverage](STORY_COVERAGE.md). Use the actual inventory and [scope criteria](#scope-based-criteria). Keep private identities, assignments, user decisions, original reports and captures outside the public review.
4. Complete the draft’s `dialogue` object for the entire batch. A shared reviewer must be independent of all its writers. When integrating several projects, reconcile their reviews against the final assembled scenes. The coordinator verifies the actual reviewer and evidence before candidate review and publication. The [checker](../qa/dialogue-review.cjs) can check the record and revision. Only an independent reader can evaluate the writing.

| Field | Release evidence |
| --- | --- |
| `revision` | Have the reader return the generated fingerprint with their verdict. It covers the live baseline, production changes and writing references. If it changes, ask the reader to recheck the final revision. Never copy an old verdict onto a new draft. |
| `writers`, `reviewer` | List all writer aliases in an array and one distinct reader alias. Use short lowercase labels such as `writer-a` and `reader-b`. Record the mapping privately. |
| `verdict`, `authority` | Use `approved` only after the reader clears findings. Use `routine` for ordinary work or `confirmed` after verifying Casey’s decision. |
| `coverage` | Quote new text from the coverage register naming the scene and routes checked. |
| `reading`, `play` | Summarize concrete findings and resolutions, then separately give player actions, profiles, observed results and limits. Include every changed scene. |

## Documentation before publication

Check the entire difference from the **published** game, including earlier work on main. Read the [topic index](README.md#current-game-references). For each changed behavior follow the player from prerequisites to result, including refusal, save and reload where relevant. Check the actual controls, rewards, values and exceptions. Search the current guides for former terms, aliases, numbers and links. Replace or remove obsolete passages wherever repeated. Update the index, cross-references, relevant architecture and dated decisions. Preserve the historical record and distinguish unfinished projects from current rules.

The release owner stages the integrated changes, runs `node game/qa/docs.cjs draft` from the repository root and uses its output to replace **one** rolling `game/docs/release-review.json`. Keep the generated live revision and input fingerprint. Complete the [template choice](#template-choice) first. Split the generated paths into one entry per distinct behavior. Repeat shared files as needed. Packed assets share one path. Each entry names a guide relative to game/docs and explains the observed behavior, supporting check and other places searched in `why`. Cite distinctive, exact Markdown excerpts of at least twelve characters.

| Situation | before | after |
| --- | --- | --- |
| Replaced rule | Former wording from the live revision | New wording in the owning guide |
| New behavior | Empty string | New wording |
| Removed behavior | Obsolete wording | Empty string |
| Existing rule restored or no behavior change | Existing rule | The same rule, with a specific explanation in the rationale |

For example, when entry moves from day 1 to day 2, quote the sentence giving day 1 and its replacement. Search the travel, schedule and gameplay references for other promises about day 1. Name each distinct obsolete instruction. Scope an excerpt to the rule it describes so unrelated uses of a number remain valid.

Use `02_GAMEPLAY.md` for player rules and the relevant [owner guide](../qa/docs.cjs) for other contracts. Add a new dated bullet under `## Decision log` for a changed rule. Keep current rules in topic sections. Stage the review and guides, then run `node game/qa/docs.cjs check`. After a production repair compare the new draft and refresh the affected entries. QA-only repairs leave the production fingerprint unchanged. Documentation and tooling alone still receive link and writing-mirror checks.

Both the local operator and GitHub check the committed revision before review and delivery. A failed check stops publication. The release owner must compare the text with verified behavior, look for contradictions in other wording, and reject inaccurate rationales or unrelated citations. No automatic check can establish the truth of a description. After hosted success, update release history, remove temporary release labels and follow [temporary plan retirement](#temporary-plans). Use the [release procedure](#commit-ci-and-publication).

## Development and release selection

Finish implementation by committing intended files, reporting the SHA, measured checks, limitations, dependencies and holds to the owner. Retain source branches until integrated. Review unmerged work with `git worktree list`, `git branch --no-merged origin/main` and the relevant project records. Integrate only authorized sources into one clean branch using Git. Resolve overlaps against current main and review the cumulative diff. Avoid merging retired tooling from older branches. The [private queue](DEVELOPMENT.md#queue-commands) records the exact ready tips and elects one writer. Use one combined integration PR for the selected scopes.

## Coordinated pull requests

The [deployment coordinator](../../.agents/skills/brasswake-deployment-coordinator/SKILL.md) opens a pull request to main for the authorized branch, including documentation closure. Check the exact head, base, full diff, review requirements and mergeability. Record the PR in the project record and link it from the verified release entry for a game change. Keep unrelated work and superseded proposals separate.

For a game change, prepare the integration commit locally from the pinned main and PR head. Preserve both parents when merging. Run the [release procedure](#commit-ci-and-publication) on that exact integration commit. Immediately before publishing, recheck the open PR, its head, base, required approvals, checks, holds and main. Where permitted, the release operator can fast-forward main to the reviewed integration commit that includes the PR head. Confirm GitHub records the PR as merged. If repository rules require a platform merge, follow those rules and review the resulting exact main commit before dispatching Pages. A changed head or base requires reconciliation and a fresh integrated review.

For documentation alone, review the proposed text, links and whitespace, merge the reviewed PR and verify the resulting tree against the expected files. Skip Pages. Confirm that any differences from the public build are understood before starting another release.

## Commit, CI and publication

The [release skill](../../.agents/skills/brasswake-release/SKILL.md) owns commands. A clear request to implement the scope grants deployment authority unless Casey sets an earlier stopping point. An authorized owner continues autonomously unless Casey reserves personal review, selection or a hold. Honor later holds across repairs. A local hold blocks the operator in all worktrees of this clone. If a dispatch is already in flight, explicitly stop it on GitHub and verify what reached Pages. A paused publisher is never an invitation to take over.

1. Check public identity, selected main and candidate. Submit a nonpublishing review. Watch all jobs and investigate failures immediately as other checks finish. Preserve the original diagnostic.
2. The review requires all three results, ordered named assertions, consistent package hashes and the actual tar. Review the full SHA, public baseline, run, tar SHA-256 and remaining limits. Record the owner decision before publication, including any required personal approval.
3. Publish only the tested tar. A fast-forward main push alone never deploys. The separate [delivery workflow](../../.github/workflows/deliver.yml) rechecks current main, review and live before Pages. It then checks the actual served game on all three profiles.
4. For a tooling-only change with identical production inputs, verify the live hashes and reviewed tooling commit, then fast-forward main without publishing. For a changed game, wait for every hosted job and read the public receipt. Close the release record and retire the workspace only after success.

## Recover from a failed or interrupted check

Classify product defects, invalid assumptions, timing, missing evidence, environment failures and superseded results separately. Reproduce the smallest case first. One same-input diagnostic replay after a recorded diagnosis is the maximum. A diagnostic cannot authorize a release. Resolve all failures, including previously intermittent cases, on the new exact revision. An interrupted candidate needs a fresh complete proof. Inspect GitHub before resubmission. Never blindly repeat a dispatch.

If already live, preserve the public state. Correct the underlying failure. A hosted-only failure may rerun only failed hosted jobs after checking identity and cause. Never republish to retry a browser. For recovery to older code, check save and offline compatibility first, retain the new safeguards, and prepare a forward commit restoring compatible game files from a verified source. Rehearse old and new saves and interrupted updates on disposable profiles. Follow the same exact release path. A rollback of application code cannot recover lost player data.

## Verification and release records

Keep a single entry in [release history](RELEASE_HISTORY.md) per verified publication with date, source, Actions links, archive and public HTML hashes, method, coverage and remaining limits. Keep private approvals and diagnostics out of tracked files. Delete reviewed temporary branches only when covered by retained commits, never a held source.

## Temporary plans

A simple task needs no plan file. For complex work use the exact `plan` path returned by `node game/qa/release.cjs open <key>`. Each registered copy gets its own `work/bw-qa/<id>/plan.md` outside Git. Record the milestones, checks and risks there. Keep coordination and release status in the owner's private record across handoffs. A requested standalone deliverable or protected review belongs outside disposable output.

Before releasing the copy, move lasting rules, constraints, rationale, reproduction steps and verification limits to their [topic](README.md#current-game-references). Preserve art measurements and approval scope in the register. Record unresolved findings in [open issues](OPEN_ISSUES.md). Confirm the destinations in the committed tip and have the owner check the transfer. End the temporary file with these four lines, using the exact guide passed to handoff or finish.

```text
## Handoff
Reference game/docs/systems/inventory.md
Open issues none
Ready to retire
```

Use `Reference unchanged` only when guidance stays accurate and give the reason in the handoff summary. For unresolved findings replace the third line with `Open issues game/docs/OPEN_ISSUES.md`. A missing or mismatched confirmation blocks handoff. The tool checks paths and fingerprints. The owner verifies meaning. After handoff, leave the file alone.

The existing [retirement procedure](#automatic-worktree-retirement) removes that file with its verified workspace and reports the plan count. Game work waits for confirmed public delivery and closure. Tooling waits for verified integration. Failed delivery, active siblings, protected output and changed files retain their safeguards. An interrupted cleanup uses the same sealed inventory. Never sweep by age, put plans in Git or create an archive. Treat retired local plans as unrecoverable.

### Source and guide registration

Choose the [primary owner](MODULES.md) by behavior. Add each new source file once under that heading and remove obsolete entries in the same change. For a new topic use one of `systems`, `world`, `story` or `artwork`. Register it in [docs.cjs](../qa/docs.cjs), add one [topic row](README.md#current-game-references) and a map section with a Guide, a Check and the preferred source folder. Link back to its Modules from the topic. Open with the current behavior. Include **Code** and **Checks** lines with direct links, exceptions, recovery and a dated Decision log. Link every new document from the index or a guide reachable through it. Stage the changes and run `node game/qa/docs.cjs check`. The same ownership checks run at PR staging and release verification.

## Completion and boundaries

Record total elapsed time to verified live, including repair cycles. Aim for seconds for a small local change, five minutes for feature feedback, and ten, thirty or sixty minutes to live for a small fix, ordinary release or major change. Investigate overruns. No budget permits skipping a required assertion. Require a distinct failure mode for every new costly startup. Prefer extending a related journey or exercising pure code. Physical phone and human judgment limitations must be explicit. Preserve art baselines, credentials and Casey's paid-generation approvals.

At handoff, account for each temporary path. After verified integration, retire only authorized outputs and clean worktrees the project created. Check ignored files, links, other users of the path and the recovery source first. Preserve drafts, original assets, saves and required evidence. Record what remains, why, and who will revisit it. The [QA cleanup limits](NIGHTLY.md#storage) cover test output only.

Before removing historical output, follow the [local reference library](ARTWORK.md#local-reference-library). Check guide citations, review records, evidence manifests, filenames and content hashes. A browser-generated filename, old date or test directory alone cannot establish that a capture is disposable. Preserve the identified evidence, related measurements and approval limits together. Check that each retained item opens and matches its recorded content before releasing the working copy. If a reference is missing, record the gap in the owning guide.

### Automatic worktree retirement

Use this procedure for **each new temporary source workspace**, including documentation, tests and tooling. The integration owner runs completion as part of finishing the job. The owner of the copy must first release it. There is no age sweep. Keep standing controls, private studies, original artwork, user data, evidence and the game tester outside the registered area.

1. From the repository root of a separate control checkout, fetch and verify main. Run `node game/qa/release.cjs open <project>` with a unique project key. Record each ID, owner, path, branch and base before assigning the copy. Start from remote main or an authorized local main ahead only in non-game inputs. The control checkout must have clean tracked files. Its unrelated untracked work stays in place. Record the output path too. Follow [project cleanup](NIGHTLY.md#project-cleanup) for builds, custom scripts, diagnostics and captures. Keep dependency installations separate.
2. Before handoff, put durable decisions, behavior, failed approaches worth remembering, reproduction steps, review limits and recovery instructions in the relevant [current reference](README.md). Replace conflicting guidance and add the dated decision in that guide. Keep private materials local. Record safe identifiers, measurements and approval scope in the register. A plan, chat, branch or local report alone cannot serve as the current reference. Include evidence for removals and an explicit record of uncertainties.
3. Commit and verify the guide with the work. List the guide paths, exact source tip, evidence and outstanding limits in the handoff. For the commands below, use the primary tracked guide path under `game/docs/` and a quoted, specific summary. When no lasting rule or current guide changed, use `unchanged` and explain why. Confirm all people, processes, other chats and shared readers have left the path. Leave it yourself. Never reopen a released copy.
4. Choose the matching completion below. Confirm each referenced decision actually reached main and the result covers each ID. A change in SHA, owner, readiness, evidence, hold or checkout contents requires review. For a held copy retain the branch and record the ID with a reason and owner. Stop before removing a copy another owner still needs.

**Documentation and QA tooling.** After approved integration, from the exact local main run the following once per registered ID. This command records handoff and automatically removes that eligible workspace. It checks local main contains the tip and remote main, compares the game inputs to the public receipt, verifies served HTML and the documentation, and checks the cited guide against main. It neither pushes nor publishes. For other tooling outside this scope use a separate integration review.

```sh
node game/qa/release.cjs finish <project> <id> <full-tip-sha> <guide-or-unchanged> "<summary>" [owner batch]
```

**Game releases.** For the later release record, use a [separate documentation key and finish](RELEASE.md#close). A game key stops accepting new workspaces when its source is pinned. When the game owner has finished, record the exact tip and reference from the control checkout. After delivery, all hosted checks and the release documentation merge, the release owner runs close from a clean checkout of current remote main. It verifies the delivery and removes eligible owner-released copies for that project. Keep the full live SHA, delivery link and public HTML hash in the newest release entry.

```sh
node game/qa/release.cjs handoff <project> <id> <full-tip-sha> <guide-or-unchanged> "<summary>"
node game/qa/release.cjs complete <owner> <batch> <delivery-run-id>
```

For pre-queue deliveries only, use the original `close <full-live-sha> <delivery-run-id> <project>` against the matching newest release. For a verified deferred copy follow [storage](NIGHTLY.md#storage).

Both routes hold older handoffs lacking reference evidence and any later edits to the cited or changed current guides for manual review. Plans, studies and the release log do not count as current guides. Both routes use only registered IDs under `work/bw-disposable/`. They check ancestry, recovery objects, directory identity, contents, ignored files, links, locks and Git configuration. Only the exact disabled sparse defaults qualify when a worktree config exists. A squash or cherry-pick may require manual review. Exit 2 means a copy was held. Exit 1 means closure failed. Inspect the receipts under `brasswake-delivery/temporary/` in the common Git directory before any recovery. Never force removal, clear an unexplained lock or republish to retry cleanup. Recover from the recorded commit on main at a fresh path. Verified new registrations remove merged temporary branches. Preserve a moved or still active branch for review.

## Decision log

- 2026-12-31. Review repeated work and memory ownership during scoping and handoff. Extend existing checks without adding a release stage.

- 2026-12-29. Check moving layers on the same path and field performance under comparable load. Static captures missed phone-only shimmer.

- 2026-12-29. Require retail menu review from the vendor entry point through the actual visible tabs and return path.

- 2026-12-27. Require a separate reading and in-game evidence for changed scripts. Check shared files explicitly.

- 2026-12-27. Require a reasoned template choice for game reviews and ask Casey when the fit is ambiguous.

- 2026-12-27. Keep complex plans in registered output. Require committed references and issue transfer before verified retirement. Check the module map at staging and release.

- 2026-12-27. Route the release record through documentation completion before closing the game batch. Preserve the original ancestry checks for every game handoff.

- 2026-12-27. Include a checked output and branch receipt with every new registered retirement. Report protected or pending results and keep deployment success separate from cleanup status.

- 2026-12-27. Compare every candidate with the published player coverage and require explicit, tested replacements.

- 2026-12-27. Elect a single delivery owner, review one integration PR for compatible work and bind retirement to the verified result.

- 2026-12-26. Treat the local reference library and its source map as durable material. Inspect the owning evidence records before disposing of historical test files.

- 2026-12-26. Add owned output expiry and read-only reporting. A stale registration needs owner review. Age cannot authorize deleting source.

- 2026-12-26. Require a lasting reference or recorded reason at handoff. Extend registered retirement to integrated documentation and QA tooling with verified unchanged game inputs. Check all tracked Markdown links.

- 2026-12-26. Start at the [current project map](../../README.md#find-the-current-files). Before removing a historical copy, check the individual paths, their owners and dependencies. Verify recovery and protect [character source material](character-assets/template-recovery.md). Keep required diagnostic evidence and label any discarded intermediate frames. A clean Git status alone cannot establish whether ignored files are disposable.

- 2026-12-26. Recognize Git’s complete checkout defaults during owner handoff and verified closure. Keep custom workspace settings protected.
- 2026-12-25. Register temporary source trees at creation and retire released copies automatically at verified local game release closure.

- 2026-12-25. Track temporary storage from project start through closure in the existing record.

- 2026-12-25. Track named projects through a pull request, exact review, public proof and a documentation closure.

- 2026-12-25. Check current and retired documentation against the published game before review and delivery.

- 2026-12-25. Use independent rule checks, player journeys and restore tests, immutable build verification, an explicit publishing decision and a [pinned nightly](NIGHTLY.md).
