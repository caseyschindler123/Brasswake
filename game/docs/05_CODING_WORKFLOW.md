# Automatic coding and release workflow

Use this guide to choose local checks, register verified commits and release Casey's selected batch. The [scope-based testing record](plans/2026-11-25-scope-based-testing-and-dev-mode.md), [selective batch-release record](plans/2026-12-04-selective-batch-releases.md) and [release modes and recovery record](plans/2026-12-07-release-modes-and-recovery.md) preserve implementation evidence. The dated decision log records earlier policies.

## Classify and scope

Default to **simple** for understood fixes, presentation, isolated features and routine tooling. Choose **complex** only for a named consequential risk or unresolved design decision, such as a save migration or release-authority change. Keep a plan for complex implementation; Casey's override takes effect immediately. Planning and verification are independent.

Treat ideas, questions, investigations and requests for recommendations as read-only. Start implementation only on Casey's explicit instruction to build, fix or change the requested scope. Agreement with a proposal is feedback. A request to update docs or save a plan authorizes that artifact only.

Before editing, inspect status and relevant instructions. Briefly state the changed behavior, risk, checks and stop condition. Preserve unrelated work. Follow the [release selection procedure](#development-and-release-selection) to finish independent work and select a batch. Honor Casey's local-only, hold-deployment or stop requests.

## Scope-based criteria

| Scope | Required approach |
|---|---|
| Documentation | Review wording/links and git diff --check. No game tests/build/screenshots/deployment. |
| Tooling/registration | Focused protocol/configuration tests, actual discovery and short canary/Dev scenarios. Unchanged fixture extraction must prove callback/helper bodies match verified full source. Changed assertions, scenarios or shared behavioral helpers retain affected/full checks. |
| Reviewed cosmetic atlases | Build/packed integrity, selected scene captures on phone Chromium 844×390 and desktop 1280×800, plus a short canary on all supported profiles. No unrelated profession journeys or core groups. Current automatic mappings cover landscape/architecture/cartography atlases and generated coordinate tables only. |
| Local layout/interaction | Affected interactions/captures; WebKit for CSS/font/compositing/native-input risk. Global CSS, physical anchors, camera/input or unknown impact still select full. |
| Isolated rules/features | Actual rule/boundary tests and prepared real-game scenarios for integration risk. Existing mapped audio/editor/appearance/building/effects/cards families select their core groups and browser consumers. New unknown modules default to full until a reviewed mapping exists. |
| Shared/high risk/unknown | Full core and all browser scenarios/profiles, including journeys. Saves, ActorRig physical speed, movement, world ownership, progression, runtime/offline/packaging and unknown paths retain conservative fallback. |
| Exhaustive validation | Nightly/manual full retains every existing scenario. Extended path/expedition campaigns remain opt-in for relevant balance/progression work. |

Mixed changes union their risks; labels cannot override unknown/high-risk evidence. Preserve known relevant failures until diagnosed/repaired. Never weaken assertions, raise deadlines, add broad retries or refresh art baselines to obtain a pass. Screenshots must actually be opened by Codex before visual success is claimed; Casey is not responsible for routine QA. Recognizable world objects must also pass the source/native-scale/in-scene art curation gate in 03_ART_STYLE.md: interaction assertions and captured screenshots do not approve placeholder-quality physical furnishings. Emulated WebKit is not a physical iPhone test.

## Commands and selection

The matrix describes how to develop efficiently; the selector determines the executable release gate. Current fast automatic paths are limited: tooling/equivalent fixture extraction select `canary,dev-mode`; reviewed landscape/architecture/cartography atlas changes select `canary,scenes`; other mapped feature families retain legacy `smoke` plus affected suites. Their selected core groups are still reduced. Global CSS, monolithic/shared game code and unknown files remain conservative. A Dev scenario passing does not authorize substituting it for a different selected suite.

The [targeted browser development guide](BROWSER_DEVELOPMENT.md) covers repo-root commands for exact identities, suite checks and retained failures.

From game/, install locked dependencies with npm ci only when needed.

- npm run verify -- --defer-ui selects and executes the relevant core groups/build. It defers browser work to exact-commit CI; it does not pretend selected UI passed.
- npm run verify runs selected UI too; --ui explicitly selects full. Combining --ui and --defer-ui is rejected.
- npm run test:protocol checks scope selection, real discovery, equivalent extraction and fail-closed release gates.
- npm run test:ui -- --suites=dev-mode runs the short canary plus direct Dev scenarios; --suites=journeys selects all four profession days and targeted first-day checks.
- npm run test:ui -- --suites=scenes --scenes=paperdoll --capture-profiles=phone-chromium,desktop-chromium captures only that scene in those profiles; the short canary still runs in all profiles. Unknown names are rejected.
- npm run test:ui -- --full runs the complete inventory. Existing test:paths/test:dungeons remain separate earned/compressed campaign tools with their own evidence limits.
- npm run dev serves the existing built game and /__dev on the loopback test server. Run npm run build first when needed. The panel and command scripts are never copied into dist.

Local Playwright runs start their own loopback server on an available port. Set `BW_TEST_PORT` when a caller needs a fixed port. GitHub Actions keeps its configured ports.

These commands select different things: an explicit `test:ui -- --suites=...` adds the short canary; `verify` uses the automatic suite list, which can contain legacy smoke instead. `--scenes` chooses only named visual scenes, and `--capture-profiles` filters only those visual cases. It does not narrow feature tests or canaries. Current CI selects all three browser profiles. The exact candidate matrix uses four shards per profile by default for Everyday and full, two for other moderate and one for other focused plans. Local `--project=<name>` is useful during diagnosis; it does not establish the other required release-profile results. Running `test:ui` without suites/environment selection defaults to the full inventory, so choose a focused command deliberately during iteration.

select-tests.js records selected suites, core groups, scenes and capture profiles. ui-suites.js validates scope metadata and complete full inventory; the aggregate rejects malformed plans and failed/cancelled/skipped selected browser jobs. Current canary covers public character setup, actual SQL and device save/reload in all three profiles. Legacy smoke and every existing scenario remain in full coverage.

Actions selects scope and verifies the published baseline once. Core and the selected browser jobs can then run concurrently once their dependencies pass on the exact candidate. Everyday and full plans default to twelve browser jobs. The reviewed capacity pilot can use eighteen. Selected browser jobs use one worker, zero retries and distinct evidence. Full browser jobs have a 150-minute ceiling. Focused browser jobs have a 90-minute ceiling. Timed Everyday and full runs use measured per-case durations where available, then estimates from file, suite and profile history. The timing ledger records its source runs. Receipts bind the timing data, planned assignment and unsharded inventory, and verify that Playwright collects the assigned case IDs. Other focused plans and full inventories with too few entry-file cases for timed collection use native sharding. Everyday stops if a timed assignment cannot cover every selected case. Discovery checks compare the union and every shard pair with the complete inventory. The aggregate requires scope, core and all selected browser jobs before publication.

Complete profession journeys retain failure traces with action history and DOM snapshots, named checkpoint captures, and failure screenshots. Their traces omit continuous frame images to reduce recording load during real-time movement. Each journey keeps its full path and 750-second deadline.

Actions passes the verification plan between jobs using lossless bounded compression from `selection-transport.js`. The raw `work/test-selection.json` receipt retains every selected path and scope field. Aggregate and hosted consumers accept both legacy JSON and the encoded form, reject malformed/oversize payloads, and apply the same scope and exact-commit validation after decoding. Transport size never justifies dropping file coverage. The encoder keeps the default level-9 output when it fits. If the prefixed value exceeds 96 KiB, it tries smaller deflate blocks with `memLevel: 3` at the same level. It rejects an oversized second result. The decoder and 4 MiB raw limit stay unchanged.

Core groups are selected before execution: assets/build/protocol plus affected engine/audio/actors/world/cards/effects groups; full runs all groups, including offline/server checks. Do not repeat passing unchanged full local and CI runs or hosted flows without a concrete unresolved concern.

Coverage retains game/dependency/packaging changes since verified publication, including failed rollouts. Test-fixture history is compared with verified full source f7988d8 (Actions 45703705378); exact extraction proof checks unchanged scenario/helper text before allowing the short migration gate. Missing history, changed helper behavior, unknown fixtures or unverifiable equivalence retain full. This is bounded provenance reuse, not a blanket exemption for test changes.

The equivalence proof is specific to the recorded dungeon/first-day extraction; it does not certify every future registration edit. Changed first-day fixture code can still select journeys through the conservative existing mapping. Helpers must be imported from side-effect-free helper modules, never from a file that registers scenarios. A new smaller mapping requires reviewed consumers, regressions and an updated selector/gate contract; changing prose or using a `Dev` label cannot create it.

## Local combined browser preflight

For the world expansion, record the exact protocol source and run one combined preflight before the first review CI. The preflight uses the existing version 1 combined evidence plan and sealed runner. An inspect command reports the named journeys, changed controls, transitive browser fixture consumers, planned hosted probes, selected suites and expected jobs for the exact range. Report the workflow blob and reconcile the displayed matrix with the trusted review workflow’s exact baseline and repair mode before dispatch.

```sh
node game/test/world-expansion-preflight.js --base <live-sha> --head <candidate-sha> --expansion
node game/test/world-expansion-preflight.js --base <live-sha> --head <candidate-sha> --expansion --plan <plan.json>
node game/test/world-expansion-preflight.js --base <live-sha> --head <candidate-sha> --expansion --run <plan.json>
node game/test/world-expansion-preflight.js --base <live-sha> --head <candidate-sha> --expansion --sealed
```

Use the exact clean candidate checkout for plan validation, execution or receipt verification. `--plan` checks actual Playwright registration before starting browsers. `--run` validates and seals the existing combined plan, and `--sealed` rechecks a passing receipt against the inspected range. Supply required browser checks with an exact case file and title for each required profile. A declared shared consumer needs a case registered by that consumer suite. Carry original failures and their resolution checks forward in the combined evidence plan. Changed-control detection covers literal action names and imports the dependency graph can resolve. Inspect reported unresolved fixtures, unclassified changes and any dynamic controls directly.

The `world-expansion` browser suite registers the builders’ case files in `game/test/browser/world-expansion.js`. Include all eleven required cases in each supported profile. Cover relocation and current map and travel destinations, Four Fords NPC routes and services, eight exterior entrance round trips, dungeon stairs and return routes, biome seams through viewport changes, water routes, and retired-site references. Required case discovery fails while any of those cases is absent from the selected suites. Collect any related core invariants in the same combined plan. The final shared-risk gate still covers world generation, movement and progression, including journeys and all profiles. Existing save and unknown-impact rules remain in force.

One exact passing case can satisfy multiple requirements in the same profile. Duplicate required runs for the same profile, case and normalized suites are rejected. Suite permutations and distinct profiles retain their coverage. All required native browser checks use the same built source and package, as verified by the existing evidence checks and the recorded package manifest hashes. The exact-candidate CI gate assembles and verifies its own package once for downstream jobs. Use the sealed preflight and exact source identities for coordinator review before CI. The preflight is invoked locally and the [deployment authority](#deployment-authority) rules still govern release.

The installed alias uses the shared queue. The [deployment test review](#deployment-test-review) explains pilot adoption, compatibility checks and the mandatory coverage record.

### Exact core preflight

Before dispatching final verification, derive the impact selection from the exact verified live SHA to the clean candidate SHA. Review the selected systems, core groups and browser consumers. For changed world data or controls, search the registered tests for removed IDs, labels, coordinates and fixed expectations tied to the old behavior. Check added dependencies in the impact graph, including consumers whose fixture files did not change. A corrected expectation needs a passing replay of the behavior and the original failure or a failing control where practical.

For shared gameplay, controls or browser helpers, run the existing impact preflight on the verified live revision and the exact candidate. The expansion option adds the expansion-specific contracts when those are in scope. Retain the report alongside the local case plan.

```powershell
node game/test/world-expansion-preflight.js --base $live --head $candidate
```

Review the reported changed controls and reverse fixture dependencies against actual Playwright registrations. Look up dynamic actions and assembled game markup the static report cannot resolve. When a shared helper changes, audit the behavior its callers rely on even if those files are untouched. Match each prior failure to the original profile, file and exact case title or ID. Compare the number of recognized failures with the complete job summary. Fall back to the actual report and registered ID when a log parser cannot identify an entry such as a visual scene.

A representative check must run on its selected profile. When a mobile-only case is listed in the desktop discovery, use an applicable desktop case for the same behavior and retain the protected suite's registered skip. Keep positive controls and a meaningful failure witness. For a named interaction, exercise the actor-bound control and verify the intended response. Keep nearest-contact coverage in cases that test that behavior. For automatic actions, ensure a scoped deterministic seed covers the actual settlement, including a final hit or payout that occurs after the query closes.

When a correction changes only a test fixture, compare the exact game tree and built artifacts before retaining evidence. Verify the reused case IDs, explain their unaffected paths and replay the edited scenarios and shared consumers. Record newly executed and retained evidence separately. The normal exact protected verification still runs at its selected tier.

Use the actual registered cases when reviewing shared journey helpers. Run each affected new-character profession in every registered browser profile when the helper handles native input. When a settlement or placement rule changes, include affected construction flows and confirm that their fixtures still find a reachable legal plot on the current map.

For changed terrain, doors or contact positions, use the game’s movement checks to validate the actual fixture approach. Replay direct consumers with the current moving residents and guide active. A test for a specific contact should use its visible native control. A test of nearest-contact behavior should keep using the contextual control. When a canvas control is near a DOM label, check the actual input target and include a replay with the overlapping label present. When a test compares rendered pixels, record the same visible subject and camera framing in each sample after HUD layout settles.

When spawns, aggression or combat controls change, check the registered flows that resume the world between inputs. Look for encounter assertions that assume surrounding actors remain paused. Retain the selected action, resources and progression checks. Exercise an actual nearby hit during the open-world interval when it can affect the result, and verify that an unintended change to the selected exchange still fails.

Changes to public roads, teaching sites, the opening journey or saved-character entry can affect hosted-only cases. Read the live suite selection alongside the regular browser matrix. Before final dispatch, rehearse the affected hosted cases against the exact candidate served in release mode. Keep the rescue, travel and resume paths on their real controls and confirm changed placements leave their designated approaches passable.

Run every selected core group with the same runner used in CI. The selector chooses the full inventory when impact is unknown. The following commands show a full batch. Omit `--full` for a quick batch so the selector can use the affected groups. From the exact candidate checkout, set `$live` and `$candidate` to the full SHAs and `$plan` to a path outside the tracked source.

```powershell
node game/test/impact-plan.js --base $live --head $candidate --full | Set-Content -LiteralPath $plan
$env:BW_SELECTION = node -e 'const fs=require("node:fs"); const {encodeSelection}=require("./game/test/selection-transport"); process.stdout.write(encodeSelection(JSON.parse(fs.readFileSync(process.argv[1], "utf8"))));' $plan
node game/test/verify.js --defer-ui --use-selection
Remove-Item Env:BW_SELECTION
```

The regular runner builds the package when selected. For reuse, point `BW_DIST` at a regular prepared package, verify it with `game/test/ci-verify.js`’s `verifyPackage(directory, candidate)`, and add `--prepared-build` to the runner. Retain the exact selection, passing core log, package identity when selected and the separate combined browser receipt. A failing group blocks dispatch. Carry original failures and their resolutions forward. Repeat changed checks on the exact successor and retain the full protected CI and hosted gates.

## Choose the development environment

Use this guide before starting a browser or a long flow. Codex owns automation and visual review. Prefer existing commands/scenarios and finish when the necessary checks pass; do not build a new panel, test framework or duplicate scenario merely to validate a small edit.

| Work being changed | Default development method | Evidence still needed |
|---|---|---|
| Context, plans or instructions | Wording/link review and `git diff --check`; no game environment | Accurate current/planned wording; Markdown-only publication behavior |
| Damage, skill, item or other isolated calculation | Existing small tests of the actual runtime rule/boundaries | A prepared integration scenario only when a changed connection needs it; shared rules still use the broader selected gate |
| Decorative texture, color, icon or equipment appearance | Load the affected visual fixture or Dev equipment preset directly and capture phone/desktop | Actually open relevant captures and check integrity; global CSS, physical anchors and unknown impact stay conservative |
| Battle mechanics or gear interaction | Direct Dev reset/skills/resources/grant/spawn setup, then ordinary battle/equip/SQL controls | Actual resulting state, costs and outcomes; avoid walking a profession day merely to obtain the starting gear/enemy |
| Building appearance/layout | `Dev.building` for real compiler/render layers, furniture and roof preview; existing scene fixtures for the in-world view | Real entry/exit/collision/ownership checks when physical geometry, placement, doors or anchors change; preview alone does not exercise those contracts |
| Creation, learning/progression, earning rewards, navigation or saves | The relevant ordinary player flow, native movement, import/export/reload or earned campaign | Exercise the behavior being claimed. Dev may prepare an initial boundary state, but teleporting/granting progress cannot prove that same travel/earning/save path |
| Music, sound, offline cache or publication | Existing real audio/offline/live suites and asset/manifest checks | Dev starts muted and bypasses normal persistence; use the actual browser/playback/cache/hosted path for these contracts |
| Test registration, Dev tools or CI | Protocol/configuration checks, real discovery, short runner/Dev checks as selected | Prove full inventory/guards remain; run affected real flows when assertions or shared helper behavior changes |

Prepare state directly, wait for actual readiness, exercise the behavior, inspect assertions/captures, and reset between independent scenarios. Do not automate clicks through the Dev panel to perform setup; use the command interface. Reuse an already-proven scenario rather than creating a fresh complete playthrough for every fix. Keep randomness/probability studies in appropriate pure/balance tests; the isolated seeded Dev stream does not make ambient browser-frame timing a physical-device or balance study.

## Local Dev scenarios

/__dev provides a disposable character and optional panel. Automation calls the same window.Dev interface in /__dev/game?visual_test=1:

- reset(seed) restores the known account, clears fight/scene state and resets the real SQL sandbox/RNG.
- skills(values), attributes(values), resources(values) validate actual caps/bounds.
- grant({slot,weapon,rarity,tier,equip,variant}) uses the actual item factory/equip action.
- spawn({monster,count}), battle(id) prepare bounded catalog monsters and enter real combat. Tests then use ordinary combat/SQL controls.
- teleport({region,x,y,dungeon,interior}) uses valid scene/dungeon transitions. It does not prove normal travel or earning access.
- building({region,shape,width,height,doors,furniture}) previews the actual building compiler/render layers; ordinary entrance/collision tests remain relevant when physical layouts change.
- catalog() and snapshot() expose setup options and observable state for repeatable checks.

Dev storage is in-memory and replaces neither player localStorage nor player saves. Audio defaults muted for repeatable scenarios; normal audio suites continue testing actual playback independently. No new commands are inserted into the production build. Dev setup does not establish progression/balance/learning, natural travel, human taste or physical-device behavior.

Call setup commands while no fight/query is active; use `reset(seed)` before preparing another scenario. Current catalogs/bounds are intentional: skills and attributes respect normal individual/total caps; resource setters expose health/mana/stamina/gold; grant creates supported generated equipment (including valid weapon variants/rarity); spawn accepts supported bounty-monster IDs with 1–12 creatures per call. Teleport supports valid region/surface coordinates, zero-based dungeon floors and existing interior IDs/slots. The panel exposes a convenient subset of the command API. It is not an unrestricted editor for every game object, boss, quest flag or consumable. Use normal or existing specialized fixtures when the API does not represent the state being tested.

## Commit, CI and publication

### Release resources and rehearsal

Before preparing a release, use the reviewed candidate queue from a clean tooling checkout. Set TEMP, TMP and TMPDIR to the same stable private folder outside Windows Temp through finish. Run `node game/test/release-queue.js resources <main>`. The assembly check estimates the tracked checkout and a second copy of build inputs on that volume. It leaves at least 512 MiB for working files and requires 512 MiB available memory. The private browser copy and receipt volume are checked again before browser work. A warning indicates low headroom. Reclaim only confirmed disposable work or use a larger private volume. Never delete evidence, active worktrees or profiles to clear a warning.

After the exact package build and verification, use `node game/test/release-queue.js rehearse <candidate>` for the complete local release-mode journeys. Run it as the owner before parallel submission. This reserves the local browser pool, isolates Windows logging and runs the real live tests against a loopback server. The local-only result and Chromium logs stay outside the checkout. Only known logs copied byte-for-byte from that invocation and its empty scratch directory can be cleaned automatically. A failure preserves scratch. Inspect the clean checkout and public evidence separately.

### Local and GitHub responsibilities

For a new ordinary Comprehensive candidate, prepare the complete combined plan first. Start with focused developer checks, the required core and SQL rules, local regression witnesses, save and identity protection and checks that depend on the PC, browser or device. Keep the complete three-profile GitHub suite authoritative for broad regression. Preserve hosted verification and rollback readiness.

From the clean candidate use the matching reviewed queue. Write both JSON files outside the checkout. In PowerShell use UTF-8 without a BOM and check each command succeeded before continuing.

```text
git bw-release local-plan <candidate> <complete.json> > <plan.json>
git bw-release path <candidate> <plan.json>
```

For Comprehensive game and shared fixture changes, compilation includes the actual picker reload, effects bus, delayed audio entry and saved household checks. The plan adds missing registrations and keeps existing groups intact. Mark a required browser group with `rehearsal: true` for the feature's most important early control. Review the rehearsal IDs in `path`. Carry these forward on repairs. A changed registration needs explicit reconciliation.

Inspect the profile, title and reason for each transfer printed on stderr. Keep the full proposal. Mark an explicitly requested local group with `keepLocal: true` before compilation. The compiler preserves it unchanged unless it recognizes a reviewed data audit by Git blob, registration IDs and title, finds a desktop control and a separate local witness in each phone group, and validates all required cases and consumer suites again. The compiled plan embeds the original affected groups. Never trim it by hand. A requested local witness, uncertainty or inconsistent evidence requires keeping the full proposed checks locally. A mapped diagnosis pins its entire browser group and every case in those browser files across profiles. Required Node checks stay intact. Only independent eligible data audits can transfer. Keep the complete plan for ambiguous diagnoses, exact probes, repairs, rollback, pending work and other paths. Preserve the checks on a diagnosed same-input replay and append the reason to the exact plan already in use.

Carry the chosen JSON unchanged through evidence and review. For split coverage the queue binds the decision to the local evidence and requires the exact mandatory pass set across profiles from the final GitHub aggregate. A missing, skipped or substituted mandatory case blocks promotion. When a transfer reveals a failure, record it as a required local regression for the repair. Compare elapsed time and new failure discoveries with [the rollout record](plans/2026-12-23-local-coverage.md).

### Deployment test review

Apply the [early feedback procedure](plans/2026-12-21-early-browser-feedback.md) on each review and repair. The path report requires affected journeys across the three browser profiles, including legacy scenarios for seasonal fishing, combat credit, harbor travel, climate and movement. Match every previous failure to an exact required check in `knownFailures`. Keep those groups small so the existing local runner can prioritize them and preserve other completed groups on an eligible retry. Review any additional failure outside the automatic mapping.

After push, keep the normal status check and run `node game/test/browser-alerts.js <run-id> <saved-path-report.json> --watch <fresh-absolute-journal.ndjson>` from the candidate. Each change flushes directly to the new file. Partial artifact lists report visible alerts and trigger bounded metadata reads. Never use this provisional feed as a final receipt. Read its output during the run. It checks GitHub every minute for the first failure per browser shard. Start diagnosis immediately, keep the other cases running and reconcile the final logs before repair. Each subsequent failed case also emits an inline error. A missing alert, interrupted monitor or upload failure proves nothing. Restart the reader after a connection loss. Only complete verified results count toward promotion.

The verification pilot requires a review on **every proposed release and every repair**. Compare the exact candidate against verified live, including other selected work and unshipped changes. The release owner reports the path, target or measured range, reasons, uncovered behavior and changes to tests in plain language. Never classify by urgency, patch size or project complexity.

1. Use `git bw-release prepare --auto <main> <live> <selected-shas...>` under the usual selection authority. The existing `--quick` option is equivalent. Use `--full` for reserved full checks. Build and install locked dependencies in the clean assembled checkout. Inspect `git bw-release path <candidate>` there, redirecting JSON outside tracked source. The report lists changed files, affected controls, transitive consumers, actual registered browser IDs and titles, profiles, permitted skips, exclusions and required local journeys. The standalone read-only equivalent is `node game/test/deployment-preflight.js <live> <candidate> [--full] [plan.json]`.
2. Review changed rules, controls, labels, coordinates, art and timing against registered tests. Trace dynamic calls, unresolved fixtures and shared helpers manually. Reproduce the original defect or supply a meaningful negative control. For a new behavior add a regression test and enroll it in the selected GitHub inventory. For an intentional behavior change correct stale fixtures and retain unchanged guarantees. When existing tests suffice, identify what they exercise. Never loosen assertions, deadlines, retries, skips, selectors or visual baselines to obtain a pass. Record each prior failure and original profile, case and resolution. Group shared causes, then check every affected case.
3. In the ordinary combined JSON plan, include a `testReview` array. Each row groups related changed files from `testReviewFiles`, describes the behavior and failure witness, and cites actual required local node-test or browser check IDs. All listed files must be covered. An updated decision must include its changed test or workflow file. Every runtime group must name a required non-skipped case in the selected GitHub inventory on each profile. Use a representative desktop interaction for touch-only controls. The operator evaluates the explanation and quality of the witness. The tool enforces coverage and identity, not the meaning of the prose.
4. Apply the [local and GitHub responsibilities](#local-and-github-responsibilities) below before the first full review. Validate with `git bw-release path <candidate> <plan.json>`. A missing case, unresolved required title, missing consumer, missing review or inconsistent profile blocks verification. Run required core and hosted-style checks and inspect captures as usual. Run `git bw-release evidence <plan.json>` from the candidate. For an explicit upgrade of a quick candidate to a full review, also pass `--full` to evidence and push. Never submit a narrower path to resolve a failure.
5. The queue rechecks sealed evidence and exact discovery at push. GitHub independently selects against verified live, checks every job and returns its actual browser inventory digest. The queue compares both scope and inventory before promotion. A coverage discrepancy requires reconciliation. If baseline health forces a broader review, reconcile the baseline and collect matching full evidence. Protected repair comparison retains its stricter independent proof requirements.

Example row for a reviewed, isolated table adjustment. The three check IDs must resolve to real required cases in the plan.

```json
{
  "files": ["game/src/menu_roulette.css"],
  "behavior": "Spacing between controls on the roulette table",
  "decision": "existing",
  "reason": "The three-dealer journey walks to the table, checks all bets and places chips.",
  "witness": "Record the observed pre-fix overlap and the reviewed corrected captures here.",
  "checks": ["table-phone", "table-webkit", "table-desktop"]
}
```

| Automatic path | Minimum scope | Initial planning range |
| --- | --- | --- |
| Everyday | Core including SQL, save and identity checks, play canary, complete affected files, observed neighbours and recorded misses on all three profiles. Unknown changes, stale maps and high fan-out inputs add a committed broad sample. | 30–60 min |
| Comprehensive | Save storage, migrations, character identity, uncertain save safety, public mode, rollback, explicit full or missing trusted baseline. All inventory and profiles. | Measure each release |

These are targets. Compare the [seasons retrospective](plans/2026-12-22-everyday.md) and [ten-release baseline](plans/2026-12-20-deployment-baseline.md). Historical Hotfix and Standard labels remain readable. Documentation alone needs no game deployment. Keep package, authorization, hosted verification and recovery gates.

Use the exact committed [policy](../test/everyday-config.json) and [fallback sample](../test/everyday-sample.json). The sample includes one named case from each of 61 files. Register new feature files, including imported consumers. The selector expands matching feature families, the fixture and journey audit and the nightly neighbour map. It takes the union across profiles and retains explicit misses even above the shared limit. A missing test blocks reconciliation. Check the actual IDs in the preflight report. Full suite names are used for discovery and do not imply execution of every discovered ID. If inspecting a delta reveals any unrecognized storage or identity risk, require full and repair the selector. Change mode to full and verify it before inviting other players.

The [nightly procedure](NIGHTLY.md) covers scheduling, map refresh, autonomous repairs, escalation and reporting. Preserve failures. One same-input replay with written evidence is the limit. After another failure diagnose and repair. Run the new impact selection on a changed candidate. Never rerun unrelated passed work on unchanged inputs. After each release record staging through hosted confirmation with the deployment metrics report.

### Browser setup on GitHub

On revisions with the [browser launcher](plans/2026-12-22-browser-runtime.md), the review and regression matrices check the Node and Playwright versions. Both Chromium profiles retain the locked native installer. WebKit uses the reviewed Linux image and opens a disposable persistent profile twice before testing. Require stored data to survive reopening, a working audio context after a gesture, and successful decoding of a packaged sound and music track. Only transient download failures qualify for one automatic setup retry within the ten-minute setup limit. Keep the first failure in the log. A second outage, wrong digest, package mismatch or failed launch stops that job. No browser case is retried by setup.

For a Playwright upgrade, update the lockfile, Linux AMD64 image manifest digest and configuration ID together. Verify Chromium and WebKit launches, all three profiles, early alerts and final receipts. Check the setup durations and any retry warnings on the next review. Keep same-run recovery on its original workflow. A new workflow first applies to a new revision.

### Parallel verification

Compare the [save and appearance rules](plans/2026-12-22-selector-reads.md) against both sides of the live diff. Preserving the same render lookup or adding a pause condition to an intact load guard can qualify for Everyday. A changed save owner, identity selection, migration, storage access or uncertainty requires Comprehensive. Keep every affected feature, observed neighbour and mandatory check.

Review [Everyday ownership](plans/2026-12-22-everyday-ownership.md) on every change. Check complete browser files against the exact modules in `everyday-config.json`, asset directories and changed declarations in `everyday-ownership.js`. Inspect added and removed lines against both revisions of game.js and scene_b.js. Keep fixture consumers and recorded failures even when no owner matches. Unknown declarations add the broad sample. Register missing owners and exercise a negative control before submission. Do not infer a changed game system from a soundtrack or effect name.

For the reviewed music URL change in `game/src/audio.js`, the adjacent unchanged `function load(id)` starts the audio decoder. The selector recognizes the exact edit and its surrounding lines, independent of line numbers. Other loader matches still require Comprehensive. Keep the complete audio, save, character and SQL checks on all profiles.

For an authorized first Everyday review, `evidence <plan.json> --workers=4` and `parallel <candidate> --everyday --reason "Independent local and GitHub checks"` can overlap under the same prerequisites below. Join with `push <candidate>` without a scope flag. The flag verifies the automatic decision. It cannot reduce a full decision. Keep ordinary sequential submission for other repairs except the transitions below.

An Everyday repair can also overlap after another newly enrolled Everyday build when `history-check` proves every previously selected local case and every GitHub case is still included on its original profile, with no newly skipped witness. Restore missing coverage or use the normal sequential procedure with all known failures. This option gives no credit for earlier results.

Compare the actual GitHub scope with the reservation before estimating completion. For a late failure on an older release, follow [superseded nightly recovery](NIGHTLY.md#when-a-sweep-finishes-after-another-version-goes-live). Wait for complete parent receipts before the repaired review. Run `history-check` and then the checked `parallel --everyday` procedure using the reviewed candidate CLI. Save protections always take precedence.

**Superseded reviews.** Use the release owner's existing GitHub CLI session with Actions write access. On ordinary repairs, `parallel` and `push` automatically check the direct predecessor after submission. Keep monitoring both jobs while the queue waits up to three minutes for GitHub to list the new browser groups. Both reviews must have been reserved by the updated queue, with the same release, owner and live base. It checks both exact first attempts, both successful packages and scope jobs, all three profiles, mandatory local witnesses, unfinished work, alerts and completed failures. A smaller selection, an earlier unverified failure, a failing replacement, a hold, unrelated work or insufficient access leaves both reviews alone. Never apply blanket workflow cancellation.

When the queue reports waiting or kept, resolve the stated issue and use `retire-covered <active-candidate>` to recheck eligibility without dispatching. No run ID is accepted. A recorded request only authorizes one graceful cancellation of the earlier verification. Inspect the old run for its final state and any late failures. Compare final logs to the local record at `refs/brasswake/retirements/<older-candidate>`, add any new failures to the repair plan and retain the original artifacts. Never repeat an uncertain request. A canceled full review cannot supply a complete history for a later reduction to Everyday. Require comprehensive coverage in that situation. Finish the replacement's complete local and GitHub checks before promotion. Track queued jobs and actual elapsed time in the [retirement plan](plans/2026-12-22-review-retirement.md).

For a reclassified automatic repair after a failed full run, check `history-check <candidate> <combined-plan.json>` first. The queue compares all prior full first attempts, requires the same release owner and live base, verifies GitHub inventories and package bindings, and requires every previous local browser case and every remote failure in the mandatory local and GitHub coverage. Review failed core jobs explicitly. Core runs in full. No successful result transfers to the replacement. The queue repeats this check on submission. Missing proof, a changed live base or repeated attempts block the transition. Wait for incomplete jobs, restore omitted coverage or run Comprehensive. Never change a failure or route manually to get a shorter run.

For an authorized full review, run the local and GitHub browser checks concurrently when the release owner has verified the plan, exact developer receipts and prerequisites. This [parallel review](plans/2026-12-21-parallel-verification.md) changes submission timing only. Use the same pinned queue for every command. Keep the sequential path for narrow comparisons, rollback, holds and uncertain inputs.

1. On the frozen candidate review the full path, scope and every prior failure. Start `git bw-release evidence <plan.json> --full --join-pending` with the approved worker count. The four-worker option runs isolated browser groups, preserves one receipt writer and keeps backup restoration exclusive. The default remains two. Changing worker count requires fresh verification.
2. Once the combined writer has passed all non-browser checks and the selected local rehearsal and still has required browser cases pending, the owner may run `git bw-release parallel <candidate> --full --reason "Full review of changed runtime while local browser checks continue"` in another terminal. The tool checks main, live, the active writer, full selection, current results and declared resolutions. It reserves a single full review ref. A pending marker blocks publication even if GitHub finishes first.
3. Watch both runs. Diagnose independent failures immediately. Preserve the local and remote outcomes. A local failure keeps publication blocked. For an eligible interruption repeat the identical evidence command with any required diagnoses appended. A source change requires a successor. If submission was interrupted inspect the reservation and exact remote ref before repeating the same command.
4. With `--join-pending` a successful writer immediately joins the same pending branch. Require `join.joined` true and `join.started` false. It cannot start a review or publish. Check the exit code and JSON result, keeping informational stderr separate. If there was no pending review, inspect the queue. After complete local success without an automatic join use `git bw-release push <candidate> --full` to join the passing local seal to the same remote ref. Verify `joined: true` on first join and `started: false`. A missing ref or changed inputs block the join. Require exact successful GitHub coverage and package verification before promotion as usual. If local testing completed before any reservation, use ordinary push.

### Recover from a failed or interrupted check

On Windows, Git's shell may select GNU tar and fail to read the preceding selection archive with `Cannot connect to C`. Check the queue status, review branch and Actions first to rule out duplicate submission. Read `git config --get alias.bw-release` and verify the installed path against the original pinned queue. In PowerShell confirm that `tar.exe --version` reports bsdtar, then use `node '<verified installed release-queue.js path>'` with the same arguments from the same checkout. Keep all archive and scope checks. Never execute unreviewed alias text or change tools during a batch.

The [stable-input update](plans/2026-12-21-stable-verification-inputs.md) removes the changing Codex tool call ID from both the local test environment and its comparison. The owner, session, known inputs and artifact checks remain in force. For normal recovery use the same evidence command again with the original checks and any required diagnosis.

For a pre-review batch affected by the 4c5cb974 environment mismatch, only the release owner may use `preview-recovery <plan.json> <original-seal> <original-call-id>`. Take the ID from the original execution record. Review the exact pending group, including profile, IDs and titles, and all later results. If the preview proves the original inputs, let any in-flight checks reach a safe boundary, preserve their logs, confirm there are no later failures and stop the redundant writer before using `recover-groups` with the same arguments. The verifier rechecks integrity and acquires both normal locks. Keep the same reviewed tool version for all remaining batch commands. On any conflict preserve the evidence and investigate. Never modify artifacts, process identity or the shared installation to force a match.

Use [the measured recovery plan](plans/2026-12-21-deployment-recovery.md). The live comparison defines what the release must prove. The repair comparison determines which results remain usable. Preserve prior failures, compare the actual profiles and test IDs, and explain any broader run before dispatch.

1. **Local interruption.** Inspect the running owner before starting another process. Let an active writer finish. Repeat the same evidence command on the same clean source and inputs when stopped. Completed, intact passing groups can now carry forward even when another group ended incomplete. A failed check requires a fresh diagnosis in `knownFailures` naming the original group. Keep the check, required status, deadlines, selection, environment and package identical. The runner rechecks new resolution targets, hosted probes and every missing or unsuccessful group. An altered artifact blocks reuse. A changed selection, plan, browser or package requires fresh checks.
2. **GitHub failure on an unchanged build.** Read `retryRoute` from `git bw-release status`. Wait for all jobs, identify the cause, then use the original run’s failed jobs only when eligible. The job verifies the saved inventory and selects the exact failures or falls back to its complete affected group. Inspect the final union of retained and executed results. Diagnose a failed replay instead of looping. A setup failure has no completed browser inventory.
3. **A changed build.** Read `repairRoute` from `git bw-release path <candidate>`. Compare its changed files against the last tested revision as well as the live scope. A direct, isolated test repair can request protected comparison. Verify unchanged game inputs and bytes, assertion strength and dependencies. Only a successful protected proof authorizes retention. If comparison is unavailable, use `push <candidate> --full --reason "specific missing proof"`. The queue saves the reason without changing the sealed test plan. Keep the selected scope for changes to multiple tests, helpers or runtime until a protected comparison covers them. Keep the conservative fallback for uncertainty.
4. **Hosted failure.** Verify public identity first. Record failed URLs, response codes and the result of comparing the bytes with the verified package. Retry the existing hosted job only when justified. All hosted journeys must pass together. Preserve the precise run, attempt and publication gate.

### Pilot operation and migration

- The local runner copies selected browser builds into a private directory, redirects Chromium logs into per-group temporary storage and verifies browser contents before sealing results. A group containing the in-world map backup restore runs alone. Put that case in its own group where practical to let unrelated groups overlap. Continue using the original test deadlines.

- Browser groups run with two isolated workers, one Playwright worker per group and a single receipt writer. Mark a group `"serial": true` for an exclusive resource or `"risky": true` for early diagnosis. Separate output, profiles, ports and cache state. Run evidence again after an interruption with identical inputs. Only validated passing groups are eligible to resume. Review the retained list and prior failures. Never substitute benchmark output for evidence.
- Record the original staged SHA as release ID. Use `node game/test/deployment-metrics.js collect <releaseId>` for completed GitHub attempts, `report` for the scorecard, `forecast Hotfix` for timing and `record <event.json>` for requests, holds, scope changes and follow-up observations. Track a replacement through a continuation record. Include preparation, repairs, review, waiting and seven-day follow-up in comparisons. Missing timings stay unknown.
- Rehearse the same exact clean build using `node game/test/deployment-metrics-benchmark.js run <plan.json> <1|2|3|4>` and save separate JSON reports. Use `--stop-at=323`, then `--resume=<absoluteReceipt>` to exercise recovery. Use `compare <trial.json> ...` for matched trials. See [parallel verification](#parallel-verification) for the four-worker release option. Inspect duration, failures and resource pressure before changing any default.
- Run `node game/test/browser-shard.js --benchmark` to compare actual discovery under four and six shards per profile. Everyday and full default to four. For Everyday also check the exact filtered inventory and recompute savings using its own timing data. Six requires a reviewed GitHub repository variable `BW_BROWSER_CAPACITY` containing JSON with exact `source` SHA, true `reviewed`, `stable`, `storageAndCostApproved`, integer `quota` and `reserved` (at least one other slot plus core and 18 browser slots), and measured `queueMinutes` lower than `savingsMinutes`. Missing evidence, rollback and protected comparison use four. A six-way failed parent requires fresh full review. Setup deadlines are distinct from game deadlines. Only diagnosed transient history transport can recover automatically.
- Inspect `node game/test/install-release-queue.js --check` before migration. Never install during an active release. For the held pilot, use the original queue to assemble the reviewed direct children with their existing developer receipts, then invoke `node game/test/release-queue.js` **from the reviewed successor** in place of the old alias from path selection through completion. Do not mix old and new queue commands after combined evidence. Keep the existing owner and honor the latest holds and review choices. If assembly or adoption is incompatible, stop and reconcile with Casey.
- After release, pause queue writers, check every ready entry and held receipt, then install from a reviewed clean checkout. The installer stages versioned files alongside the existing tools and records prior alias and skill in `restore.json`. Verify the manifest and alias. To roll back, pause writers, restore the previous alias and skill from that record, retain diagnostics and revalidate receipts under the restored runner. Do not remove a running version or modify an issued receipt.

### Verification-only candidates

The [branch verification runner](plans/2026-12-10-branch-verification-runner.md) checks the exact pushed SHA under `codex/verify/**` with read-only permissions. Probe branches and pull requests to main produce diagnostic evidence. Final branch verification selects against the independently verified live baseline, shares one digest-checked package across the selected jobs and records successful evidence for the exact SHA. The verification workflow never deploys. The owner promotes separately under the deployment preference below.

Each selected browser shard records its discovered IDs and actual passed, skipped and failed IDs alongside the usual Playwright list, HTML report and traces. The aggregate requires one result per selected ID with zero retries and compares the disjoint shard union to unsharded discovery for each profile. Only the [recorded profile-specific skips](../test/browser-approved-skips.json) are approved. Review a new skip explicitly before changing that list. A failed shard retains the execution evidence it reached.

### Deployment authority

For an authorized Brasswake deployment, the release owner selects the in-scope changes, verifies, promotes and checks the hosted game autonomously. Pause for Casey’s personal approval only when Casey explicitly requests it. Honor all holds, local-only work, verification-only requests and reserved reviews. Never include unrelated queued work. A request to investigate, write a plan or run tests alone does not authorize publication. An approved project brief covers only that project, its dependencies and necessary repairs.

Use the actual authorizing conversation link. The local standing delegation is recorded in `brasswake-projects/deployment-authority.md` under the Git common directory. Check the current project record and newer instructions before promotion. Record the owner’s decision, source SHA, final run and attempt, archive SHA-256, any protected comparison digest, and remaining limitations. Keep the reference private. Never describe delegation as Casey personally reviewing a package.

If Casey requested pre-deployment approval, present those exact inputs and wait for explicit approval before promoting main or publishing. A changed source, baseline or archive requires new verification and a fresh decision in the same mode. Otherwise continue without asking. An existing hold must be lifted explicitly. A full-test request ends at verification. Paid actions and repository or environment permissions remain separate.

### Development and release selection

For a multi-chat project, start with **“you’re a new coordinator.”** The [Coordinator skill](../../.agents/skills/brasswake-coordinator/SKILL.md) records personal review and selection authority before assigning builders. The Coordinator owns integration and release until handoff.

Use Astra 6.3 (`gpt-6.3-astra`) for planning and review, including resumed work. Check the model before assigning each phase. Builders use Sol 6.2 (`gpt-6.2-sol`) for approved implementation and fixes. If a required model is unavailable, retry or report the blocker. Do not substitute an older Astra model.

### Developer handoff

Work in an isolated checkout. Identify affected systems, observable acceptance criteria, risks and tests that can catch relevant regressions. Commit only the intended files, then run the required checks on the exact clean source. Use `git bw-release evidence /absolute/path/to/plan.json` to record execution and `git bw-release ready <source-sha> "<review summary>" [prerequisite-shas...]` to register it. Store the plan outside the worktree or in an ignored evidence folder. The summary explains the work and limitations. The queue uses the recorded checks for eligibility. Legacy entries keep their owner, summary and prerequisites. The originating owner or authorized adopter can add exact evidence and register the same metadata.

A plan uses version `1`, kind `developer` or `combined`, exact `revision` and `base`, and arrays named `systems`, `risks` and `checks`. A developer base is the source parent. A combined base is the frozen hosted SHA. Each check has an `id`, an `acceptance` criterion and a `required` boolean. Git supplies the affected files. The runner records commands, exits, outcomes and evidence hashes.

| Check type | Additional plan fields |
| --- | --- |
| `diff` | Required in every plan. Runs Git's whitespace check on the exact revision and base. |
| `node-test` | `files` lists tracked `game/test/` files. Optional `minimum` sets the expected number of passing executed tests. |
| `browser` | `profile`, `suites` and `cases` with exact `file` and `title` values. Build the exact revision in `game/dist` first. The runner checks the packaged HTML and bundle and retains the Playwright report and attachments. |
| `hosted-browser` | `profile`, one to six exact `caseIds`, and numeric-string `run` and `attempt`. The runner retrieves the existing `browser-check.yml` diagnostic receipt and Playwright report from GitHub and verifies source, scope and outcome. |

Add `knownFailures` entries with an `id`, `detail` and a required resolution `check` when one exists. Omitting the check keeps the failure open. When a failure requires a hosted replay, record `probe: { profile, caseIds }` and link a matching `hosted-browser` check. Record manual observations in `declarations` with a `detail` and an optional absolute `artifact` path. Automated evidence comes from the runner. Failed, skipped, incomplete, empty, mismatched or altered required evidence blocks advancement. Keep evidence through review and release. The local integrity seal detects overwritten or self-declared receipts within a trusted clone. It cannot authenticate a compromised host or establish Casey's approval.

### Combined review and approval

1. Run `git bw-release list`. Show ready, held and legacy entries and unpublished main changes. Inventory and status read repository run records during bootstrap, including review branches with workflows absent from main. Freeze the requested revisions and prerequisites. Wait for Casey’s choice only for reserved selection or ambiguous scope. Existing release ownership stays in place.
2. Prepare the candidate with `git bw-release prepare --auto <main> <live> <selected-shas...>` or `--full`. Review the combined diff, run affected interaction checks, carry forward unresolved failures and record the combined receipt. Verify that impact selection covers required cases, profiles and interactions. A held batch on main can retain its source metadata through `resume-held <held-sha> <successor-sha>` when protected inputs match. Adoption archives the original stamp and uses the currently verified published SHA for the successor's final comparison. Use `--supplement <sha> ...` for expressly reviewed changes, in patch order. Record developer receipts on those exact commits and a complete combined adoption receipt from held source to successor with the matching `supplements` array. The queued successor also needs its ordinary live-to-candidate combined receipt before final review.
3. Finish the [exact core preflight](#exact-core-preflight), approved local targeted checks and any required exact-case hosted probes. Optional hosted diagnostics use the existing `browser-check.yml` workflow with a bounded profile and case selection. Follow [parallel verification](#parallel-verification) for an eligible full review. Otherwise once the combined receipt passes, run `git bw-release push <candidate>` to start one final verification on the exact review branch. Final verification covers the frozen live-to-candidate comparison and retains the applicable scope and release gates.
4. After final verification passes, follow [deployment authority](#deployment-authority) and record the exact release decision. Then use `git bw-release promote <candidate> <final-run> <attempt> <archive-sha256-or-none> <authorization-conversation-link>`. This can fast-forward main. The queue compares the verified HTML, offline manifest and service worker with trusted live payload hashes. Identical content closes as verification-only. Changed content requires the repository owner's guarded `publish-approved.yml` dispatch with the source, verification run, attempt and archive SHA-256. Pages reuses that package. A final run without a package for changed game paths needs full verification before promotion, so the queue can compare the actual payload.

#### Fixture-only repair publication

For an eligible final receipt on a strict fixture-repair verification ref, include the exact comparison SHA-256 in the owner decision and any requested personal approval. Supply that value as `repair_comparison_sha256` for the owner-only dispatch. Ordinary schema 1 publication keeps its existing inputs. A repair receipt is bound to the original published baseline, the exact candidate and archive, the comparison run and attempt, and the case-by-case provenance.

The read-only preparation job requires the repository administrator's `BW_REPAIR_CONTROL_SHA` to match the head of the independently protected `brasswake-release-control/fixture-reuse-v1` branch. It checks out that SHA separately and reruns the trusted comparison before staging the archive for Pages. An already deployed candidate still requires the same approved comparison and package on recovery. The hosted job checks the existing live bytes and skips deployment when they match that candidate.

An unprotected or missing control branch blocks schema 2. Verify the lock and pin on every use. Changing either requires a separate administrator decision. Follow [deployment authority](#deployment-authority) for each release and keep the repository owner dispatch.
5. Use `git bw-release finish <candidate> <publication-run> <attempt>` after successful guarded publication and matching playable evidence. For a batch that has no game publication, finish against its recorded final verification. A changed source or live baseline needs new evidence and approval.

Keep unpublished drafts, ready entries and run links when a release is paused. A superseding repair preserves its comparison baseline, refreshes its combined evidence and gets one final review. Follow the [release skill](../../.agents/skills/brasswake-release/SKILL.md) for routing, recovery and ownership.

Use `node game/test/install-release-queue.js` to update the shared alias and release skill when adopting reviewed tooling. During development, invoke `node game/test/release-queue.js` from the implementation checkout and run queue tests against their disposable Git remotes.

### Verification and release records

Before an authorized workflow or diagnostic, confirm the active GitHub CLI account has the required access. Publication keeps the exact run ID returned by GitHub. `promote-recover <candidate>` clears a local reservation before submission. An authenticated rejection can be retried with the same approved source, run and package. An ambiguous submission stays blocked against another POST while the release owner reconciles it. Resume a repair diagnostic through its existing exact-run recovery command.

Hosted verification confirms the published SHA, package and applicable player flows. Recovery uses the verified save and package identities, retains its exact rollback inputs and follows the same local preflight, final verification and guarded publication. Use a reviewed forward fix when save or worker compatibility is uncertain.

Open applicable visual captures and record device limits. Record the published SHA, Actions run, verification date, HTML hash and material limitations in [Release History](RELEASE_HISTORY.md). Close an existing plan when its scope ships. The [verification receipt plan](plans/2026-12-10-release-verification-receipts.md) owns this rollout and tooling evidence.

Record the build SHA for local screenshots and prepared saves. For geometry changes, pair native movement or touch evidence with opened captures. For saved-rule changes, exercise the current action and load a historically valid save. Use the [documentation index](README.md#current-game-references) to find existing browser and compatibility coverage.

### Observe before replacing repeated preparation

Each release still uses the [deployment test review](#deployment-test-review). The [exploration suite](../test/exploration.test.js) runs inside the core workflow group. Include it early in local preflight for rule changes. Run focused risk checks first when available. The [nightly procedure](NIGHTLY.md#synthetic-exploration) expands the search. Use reproducible findings to add exact witnesses on every affected profile. Keep save, identity and unknown impacts on Comprehensive.

Browser jobs record passive `browser-cost.json` in test results. Use `node game/test/browser-cost.js <report...>` on files from one attempt and compare profiles with the full execution receipts. Record missing reports. Totals add test time across workers. The four-worker floor assumes perfect distribution and excludes startup, queueing and publication. Continue tracking actual time to first diagnosis and verified hosted play in the deployment timeline. Never extrapolate a best-case estimate from a short diagnostic.

Nested actions and concurrent waits are counted once. Readiness measures identifiable fixture waits. The restore category includes the shared new and saved entry check. Assertions can include waiting for the game. Unclassified time remains visible. Compare cold and proposed preparation on the same package with fresh contexts, unchanged earned actions and deadlines and matching actor, world, state and observations. Keep the original on divergence, a missing control, an unexplained failure or negligible savings. Retain real first boot, touch, rendering, audio, storage, offline restart and hosted checks. No automatic check removal.

### Local recovery for independent cases

The [throughput plan](plans/2026-12-23-verification-throughput.md) is pending separate verification. Use the same reviewed queue for the entire release. Do not use a new runner on an open batch.

Before the first local evidence run, mark a browser group with `"independentCases": true` only after confirming every test uses a fresh context and isolated fixtures. Keep shared setup, serial dependencies, linked journeys and uncertain cases on whole-group recovery. A plan cannot opt in retrospectively.

After a complete run, inspect the original report, logs and attachments. For an isolated transient failure, append one new diagnosis to `knownFailures` with a unique `id`, the exact group in `check`, the evidence and reason in `detail`, and all failed Playwright IDs for this group in `localCaseIds` (one to six). Carry every other field unchanged. Use the original evidence command once. Check the new result's `caseReplay` against the predecessor seal, retained IDs, replayed IDs and complete inventory. The original report and artifacts remain required. Global errors, missing outcomes, previous diagnoses for that group, changed inputs or an exhausted replay cannot receive this partial recovery. Never spend a second attempt to improve a result. Source changes still require the ordinary successor process.

Use the per-profile timing source in `browser-shard-timings.json` only for scheduling. Review the exact run, attempt, source and four disjoint receipts for each profile. Keep only positive durations attached to first-attempt passing cases. Keep fallbacks for missing data and preserve independent discovery and coverage verification. Developer entry can request the same SQL and image bytes during parsing in `/__dev/game`. Verify the real cold shell separately and retain the unchanged startup path if a matched check cannot justify the hints.

## Completion and boundaries

Report classification, outcome, actual checks, commit/local status, applicable deployment status and material limitations. No routine cost attribution. Discuss costs only when requested or needed for paid-action approval; existing paid-image/settings approval boundaries remain unchanged. Never expose credentials, overwrite unrelated work, force-push or bypass sandbox controls. Delegate only bounded independent work when the benefit warrants it; prefer one agent for coupled/simple work.

Before delegating, give the worker a concrete deliverable, owned files, relevant context and a stopping condition. Start with one worker and add another only for separate work with a clear benefit. Keep write ownership distinct. Review and integrate the result. The main agent owns the classification, acceptance criteria, final diff and release follow-through.

### A single failed test late in a release

Start with the failing case, its actual trace and a reproducible explanation. When the same commit hit a confirmed runner problem, rerun the failed jobs in their original run. When a test needs a source change, verify its complete owning suite and check its meaningful failure condition. A reviewed one-test repair can use the protected comparison procedure after installation. Its report identifies the exact prior case results reused and the fresh results on the repaired revision. A change to production code or shared test infrastructure goes back through the impact selector. The decision, command and current rollout status are in the [repair evidence plan](plans/2026-12-10-test-only-repair-evidence.md).

After diagnosis, use GitHub’s **Re-run failed jobs** action on the original verification run. A later browser job can replay the exact failed cases when the original job recorded a complete inventory and the same run, source, plan, profile and package still apply. The final check reconciles the whole inventory using the original results and the successful replay. An unavailable or incomplete result triggers a complete group run. A failed replay blocks verification. The original reports stay available by attempt. A changed revision requires its own verification. Mixed attempts cannot serve as the baseline for a cross-revision comparison. [Exact browser retry plan](plans/2026-12-14-exact-browser-retries.md)

## Decision log

- 2026-12-24. [Storyline release readiness](plans/2026-12-24-release-readiness.md) covers initial shared checks, mapped local witnesses, alert journaling, automatic joining and resource checks. Use the [verified tooling](RELEASE_HISTORY.md#storyline-release-tooling) from the updated source. Keep full review for save and identity changes.

- 2026-12-24. Adopted the [verified tooling release](RELEASE_HISTORY.md#verification-tools-and-browser-setup) after Gameplay. Keep the locked runtime checks, timed assignment, failure evidence, additional rule cases and measured local coverage safeguards. The first save-sensitive deployment still requires Comprehensive verification. The preload experiment remains excluded.

- 2026-12-23. Planned [local and GitHub responsibilities](plans/2026-12-23-local-coverage.md). Allow previously reviewed data audits to avoid duplicate phone runs on the PC only when full GitHub evidence covers every mandatory case. Keep actual audio, physical input, save safety, local failures and visual checks in place.

- 2026-12-23. Pending the separate post-Gameplay tooling release, keep five additional rule checks in the complete core suite. They cover deleting one of several identically named characters, rejecting an expired sleep choice, transferring the final cargo unit, keeping the maximum quantity and preserving the quantity row's markup. Keep the existing combat rank boundary check. These scenarios came from controlled faults in the deployment study. They give no approval to narrow real browser testing.

- 2026-12-23. [Verification throughput](plans/2026-12-23-verification-throughput.md) is planned for a separate tooling review. Keep setup changes isolated, use measured scheduling weights, exercise movement early and require an exact diagnosis for local case reuse.

- 2026-12-23. [Synthetic exploration and timing](plans/2026-12-23-agentic-verification.md) are planned as separate verification tooling. Keep the existing release checks until equivalent coverage has been proved.

- 2026-12-23 · Planned [WebKit setup recovery](plans/2026-12-22-browser-runtime.md). Keep Chromium native, isolate the writable profile and check sound and persistence before the first WebKit case. Provisional alerts can name a nested failed operation and its location. Raw inputs and expected or actual values stay out of the alert.

- 2026-12-22 — After three Ubuntu download stalls, Casey authorized a [preinstalled browser image and bounded setup recovery](plans/2026-12-22-browser-runtime.md) for new reviews. No change to gameplay, case deadlines, test retries, rollback or publication.

- 2026-12-23 · [Movement and audio](RELEASE_HISTORY.md#movement-and-audio). The combined release used automatic Everyday selection with four jobs per profile. The two Windows recovery tools were isolated local tools and did not ship in the game.

- 2026-12-22 — Casey authorized [superseded nightly recovery](NIGHTLY.md#when-a-sweep-finishes-after-another-version-goes-live) for the movement and audio repair. Require all known failures on all three profiles and fresh review. A superseded failed sweep stays red.

- 2026-12-22 — Use exact feature ownership and both sides of shared code edits for Everyday. Keep full owner files, all profiles and the broad fallback. Permit the reviewed six-shard schedule for Everyday under the same capacity controls. No capacity changes approved here.

- 2026-12-22 — Casey approved distinguishing the unchanged music loader beside the cue URL edit from save loading. The Everyday sample follows the expanded 56-track decode test on all three profiles. Verify the complete movement and audio delta against live and use Everyday only when automatically eligible.

- 2026-12-22 · Adding 220 wildlife and riding sounds pushed the full tracked-tree verification plan over its encoded size limit. Preserve every path and reason, the existing stream format and both size limits. Use a second compression setting only for overflow. Verify default byte identity, the full tree, an oversized inventory through the release gate, and rejection of malformed or incompressible inputs.

- 2026-12-22 — Casey approved everyday pre-release checks, comprehensive save protection, a nightly regression sweep and bounded recovery. Keep the exact package, hosted checks, rollback and owner reservations.

- 2026-12-23 — The [Gameplay release](RELEASE_HISTORY.md#sql-boost-and-optional-quest-tracking) used the independently reviewed test repair verifier at `c5581b6f`. Casey authorized a single controlled update. The owner restored and verified protection before updating the matching pin. The local recovery runner stayed separate from the shared installation.

- 2026-12-22 — Casey authorized [retiring superseded verifications](plans/2026-12-22-review-retirement.md) on future submissions. Preserve both ongoing Gameplay reviews, the installed queue and all existing release gates.

- 2026-12-22 — Casey authorized the [read-only selector refinement](plans/2026-12-22-selector-reads.md) as a separately tested process commit with the next Gameplay repair, conditional on covering every known failure. Shared installation remains gated on an idle queue.

- 2026-12-21 — The first nine failed browser jobs in the seasons review took 34–88 minutes from first failing case to final browser summary. Extend the local journey audit and report the first failure of each shard while preserving its original process, exit, full coverage, replay and publication gates. Hosted notification latency awaits measurement.

- 2026-12-21 — Casey authorized four local workers and overlapping the full GitHub review with local browser testing. Preserve the same checks, bind both results to one candidate and require the completed local seal before promotion.

- 2026-12-21 — Use a stable local test environment across tool invocations. Require an authenticated direct history link and exact prior environment reconstruction before recovering a single previously failed group from the earlier runner. All normal preflight, publication and hosted checks remain required.

- 2026-12-21 — Require [repair routing](#recover-from-a-failed-or-interrupted-check), same-source recovery and explicit reasons for overriding a protected comparison. Keep browser diagnostics separate from verified files and preserve the original deployment ID through repairs.

- 2026-12-20 — Casey made autonomous deployment the default for authorized projects. Personal approval before publication is opt-in. The owner still verifies the exact candidate and archive and records delegation. A later explicit hold or narrower instruction prevails.

- 2026-12-20 — Planned release pilot adds mandatory live-to-candidate test review, automated path selection, parallel resumable evidence and independently reconciled browser inventories. The [pilot plan](plans/2026-12-20-deployment-verification.md) records limits and adoption. Existing release authority stays in place. No speed claim before measured hosted releases.

- 2026-12-15. Casey chose Astra 6.3 for all Brasswake planning and review. The Coordinator skill and the installed copy use the same model ID. Sol 6.2 continues to handle implementation and fixes.

- 2026-12-14. Casey authorized exact-case retries on the same build to avoid rerunning successful cases after a diagnosed failure. Keep the complete registered case inventory and verify the original and replay results before approval. [Exact browser retry plan](plans/2026-12-14-exact-browser-retries.md)

- 2026-12-13. Derive local browser replay from the candidate diff and actual case registrations. Account for complete prior failures and transitive fixture consumers, run applicable scenarios for each profile, and verify unchanged game bytes before retaining earlier evidence.

- 2026-12-13. Before final dispatch, run every exact selected core group and verify the package before reusing it. Review changed data and control consumers against the actual registry. The fixture audit now recognizes shared battle and Practice SQL controls, public roads and ferries, and measured dungeon entrances. [Verification and release evidence](RELEASE_HISTORY.md#world-hunting-and-settlements)

- 2026-12-12. Require a locally sealed combined browser preflight for the world expansion before review CI. Use eleven exact journeys across all three supported profiles, audit affected fixture consumers, and retain the existing full shared-risk selection and approval. Use historical case durations and exact inventory checks to balance full shards.

- 2026-12-10. A single repaired test during a major release prompted repeated 92–108 minute verifications. The repair operator now distinguishes unchanged-source retries, reviewed single-test comparisons and broader source changes. The first release-control installation still needs independent verification and Casey's approval to publish.

- 2026-12-10. Give each local Playwright run its own loopback port so a long-lived fixture or a concurrent check cannot intercept the selected package.

- 2026-12-10. The installed release alias and direct queue CLI rediscover the clone from the working directory before running checks. Inherited Git routing and configuration cannot redirect scratch repositories or evidence. Operator transport settings apply to remote Git operations and stay out of test processes.

- 2026-12-10. Require exact browser execution receipts and independent unsharded coverage in branch verification. Pin deliberate skips to a case ID and profile using passing run evidence and the source skip rules. [Implementation and local evidence](plans/2026-12-10-browser-execution-integrity.md)

- 2026-12-10: Separate candidate verification from publication. Use one source-stamped package for the selected checks, retain receipts per browser shard, and require Casey's approval for the independently verified source before promotion.

- 2026-12-10. Record exact developer and combined verification receipts, complete required local checks and any bounded hosted probes before one final review, and require Casey's approval before promoting the verified artifact. Keep existing local queue entries visible during migration. [Verification receipt plan](plans/2026-12-10-release-verification-receipts.md)

- 2026-12-09. Builders run the tests covering each changed behavior locally. Before pushing, the [Coordinator](../../.agents/skills/brasswake-coordinator/SKILL.md) checks interactions on the combined candidate and confirms its CI selection includes the required tests.

- 2026-12-09. Allow 150 minutes for full browser jobs after [Eightfold phone WebKit shard 2](https://github.com/caseyschindler123/Brasswake/actions/runs/48344846019/job/148449409992) completed all 118 cases in a 119m18s job, with 42 seconds left under its previous limit. Its test step took 117m22s and the dungeon file alone took 41.3 minutes. Preserve four shards per profile and the exact names used by repair probes. Focused browser jobs and repair probes keep 90 minutes. Per-case deadlines, zero retries, required evidence and publication checks remain in force.
- 2026-12-09. Apply the 120-minute full-run allowance to every browser job after the [Eightfold repair run](https://github.com/caseyschindler123/Brasswake/actions/runs/48320250865) reached 90 minutes on desktop Chromium shards 2 and 3 and phone Chromium shard 4. Adding the slower passing peer durations for all unreported cases gives 107, 94 and 109 minutes from runner start, rounded up before evidence upload. Every case and observed failure remains required. Keep the 90-minute focused-run allowance and the existing per-case deadlines, evidence and release gate.
- 2026-12-09. Phone Chromium shard 2 first received a 120-minute allowance in full runs. Its [Eightfold job](https://github.com/caseyschindler123/Brasswake/actions/runs/48260718051/job/148153851849) emitted results for 116 of 117 cases before the 90-minute cancellation. The evidence upload took another 82 seconds. The next-longest Chromium job finished in 84m10s. Preserve each case’s deadline, all observed test failures and the exact-commit release gate.
- 2026-12-09. Full phone WebKit jobs received a 120-minute ceiling. In the prior [verified full run](https://github.com/caseyschindler123/Brasswake/actions/runs/48155446202), WebKit shard 2 spent 87m22s running tests and 88m18s overall. Shard 4 took 87m34s overall. Eightfold uses native sharding because the full inventory contains cases without measured timings. The four shards and every selected assertion remain required.

- 2026-12-07. Casey chose a focused deployment route for iterations, full validation on demand, and a full gate before public release. Overnight validation records fully verified playable builds. Recovery remains an explicit release-owner action with save and offline compatibility evidence.

- 2026-12-06. Casey adopted the Coordinator role with independent personal review and deployment choices. Delegated release authority covers one reviewed project and its necessary repairs. Ordinary deploy chats keep explicit batch selection.

- 2026-12-04: Casey chose local commits after testing, explicit batch selection in a fresh deploy chat, parallel CI on the combined candidate and failure handoffs to the originating chats. The deploy chat owns integration and hosted verification. This supersedes the automatic per-task publication rule.

- 2026-11-30. Casey set investigation and recommendations as the default for ideas and questions. An explicit build, fix or change request starts implementation and includes the applicable release. Use isolated task branches and one release owner under the current workflow. A durable GitHub release queue with automatic handoff and per-task release status is planned.

- 2026-11-28: Keep the full Playwright action trace and checkpoint images for complete profession journeys. Disable continuous frame images within those journey traces after the WebKit thief journey reached its final checkpoint at the time limit. Coverage, assertions and deadlines stay the same.

- 2026-11-27: The first failed combined release exceeded WebKit's unchanged 90-minute job limit. Two required shards with one worker each then completed every case, but the heavier WebKit shard took about 84 minutes. Use four deterministic required shards per browser profile for more headroom; heavy journeys run without sharing a runner. Preserve every selected case, profession journey, retry/deadline setting, fail-closed aggregate and publication guard; prove every shard pair disjoint and actual discovery equal to the unsharded inventory. The coordinated landscape/UI plan owns integration and release status.

- 2026-11-26: Casey approved expedited publication of the intro-control fix before takeoff, with full checks afterward. The [intro hotfix plan](plans/2026-11-26-intro-controls-hotfix.md) owns a short-lived baseline/path-bound profile: affected core groups, nine exact cases in all three profiles, all known relevant failures, zero retries and all hosted flows. Remove activation after verified publication and run non-publishing full coverage; normal fallback remains unchanged.

- 2026-11-26: The complete fitted-character asset set produced a 271 KB verification record, above the per-environment-entry limit on Actions Linux runners. Preserve the entire record and raw receipt, compress only inter-job transport, bound decoding and retain identical fail-closed aggregate/hosted checks. Regression coverage includes an actual deployment-sized record and malformed/expanding payload rejection.

- 2026-11-25: Reconcile active context with the implemented selector/CI and add a default environment-use guide. Distinguish direct rule tests, visual captures, Dev setup and ordinary player-flow evidence; document legacy-smoke/three-profile limits and the specific extraction proof. Completed plans retain their original proposal as historical design, with current behavior owned here. This reconciliation changes Markdown only and runs no game checks or deployment.

- 2026-11-25: Implement scope metadata/core groups, direct disposable Dev commands, selected captures, side-effect-free fixture helpers and byte-equivalent registration extraction. Reuse verified full fixture source only when equivalence is established; unknown/shared behavior remains full. No production source change or game publication is required for test-only tooling.

- 2026-11-25: Casey removed mandatory cost attribution from completed-task reports because it was not useful. Remove the active rule and its current-plan references; preserve historical release evidence and earlier decisions. Cost-conscious delegation and approval for paid actions remain unchanged.

- 2026-11-25: Casey requested a full implementation plan and consistent testing documentation after the framework change ran expensive journeys. Record target scope criteria for cosmetic/layout/rules/features/tooling/shared changes and direct resettable Dev scenarios. This is a documentation/planning change only: current executable gates remain in force; reduced selection, registration/helper isolation and unified Dev mode are planned, not built. The [scope-based testing plan](plans/2026-11-25-scope-based-testing-and-dev-mode.md) owns milestones and acceptance evidence. Codex performs routine checks and capture review; Casey is not assigned manual QA.

- 2026-11-25: Casey requested a faster routine path with simple as the default. Require a named consequential risk for complex planning; separate four profession journeys from targeted first-day tests while retaining them in nightly/manual full, risky fallbacks and owning-fixture changes. Add reviewed presentation-only landscape and architecture/cartography atlas mappings and conditional hosted checks; keep three-profile smoke, exact-commit/live-baseline guards, zero retries and mandatory relevant failures. Reuse successful CI hosted evidence and update master docs for changed behavior/lasting decisions rather than every fix. The [framework plan](plans/2026-11-25-proportionate-framework.md) owns validation and non-publication status; unrelated nightly failures remain under their existing repair task.

- 2026-11-25: Casey requested removal of the superseded art-review and building-pilot experiments and investigation of the failed scheduled check. Removed only those two exact registered worktrees after verifying all nine released architecture source-image hashes in the independent archive; other worktrees and stashes remain. The [cleanup and repair plan](plans/2026-11-25-worktree-cleanup-and-nightly-repair.md) records diagnosis, validation and completion. Test-only corrections validate without republishing unchanged game output.

- 2026-11-25: Map prepared `game/art/fx/` samples to the same smoke/scenes/sound/music coverage as music assets and their existing `Sound` loader. Dependency review confirms these are byte replacements with unchanged event routing; the sound suite decodes every one of the 64 assets in all profiles, while core checks retain hashes, metadata and offline inventory. Protocol regression covers all 64 paths and retains full coverage for shared code, fixtures, packaging or missing baseline evidence. This corrects a missing asset-family mapping after the predecessor's full release passed; no known failure, assertion or release gate is waived.

- 2026-11-25: The landscape full gate exposed ambient-dependent NPC cache saturation and long WebKit guided-day fixture traces. Fill both NPC caches explicitly with distinct source frames while retaining exact limits. Observe joystick route progress in-page rather than through thousands of repeated protocol polls; preserve real controls, physical endpoints, interruption/stall guards, existing deadlines, assertions, full coverage and zero retries. Record failed run 45663390526 in the landscape plan and require focused repairs plus a fresh full exact-commit gate. Release `3c80162` subsequently passed all 495 cases and hosted checks; its history records the two hosted-only rechecks after CDN failures on the unchanged, already-published candidate. No repeated game publication or assertion/deadline/coverage changes were needed for those availability checks.

- 2026-11-25: Casey requested explicit coordination of three concurrent agents after the combined dungeon/locomotion gate failed WebKit. Keep development parallel in isolated worktrees, assign both failures and the first recovery release to the building task, use the locomotion task for bounded compatibility review, and publish landscape after integrating verified recovery and closure. Preserve exact-commit checks and live-baseline guards; no executable workflow changes or new game deployment are needed for these assignments.

- 2026-11-24: The complete WebKit profile in the audio replacement run outgrew the 60-minute browser-job budget after reaching case 136; its four full guided-day cases alone took about 21 minutes on the two-worker runner. Raise the browser-job allowance to 90 minutes while retaining all selected cases, per-test deadlines, zero retries and fail-closed publication. The separate visible-rescue fixture overshoot is repaired with stopped short-key movement; the audio plan records the failed run and required fresh gate.

- 2026-11-24: Casey requested shorter, risk-based release checks after repeated long browser runs. Introduce conservative named-suite selection, mandatory three-browser smoke, full fallback for shared/unknown/high-risk changes, nightly non-publishing full coverage and separate publication gating. Preserve every existing case and zero retries. Use focused local work plus one authoritative CI release gate; do not narrow a known failure or duplicate another agent's owned audit. This decision supersedes earlier blanket-full-browser selection descriptions below. Verified in implementation `a48b83d`, [Actions45500355397](https://github.com/caseyschindler123/Brasswake/actions/runs/45500355397):43 protocol checks and27 selected browser cases passed in2m37s; game publication was skipped. The tiered-verification plan retains exact evidence and limits.

- 2026-11-23: The skills/NPC release's exact-commit CI used 54.3 minutes for 243 browser cases and nearly the entire 60-minute build window. Backstab, pursuit, theft integrity and character ownership add further required cases. Increase the build budget to 90 minutes to retain all coverage; deployment remains 15 minutes, with no reduced assertions or test selection.

- 2026-11-23: Cartography release 17441a1 passed all 210 UI cases on an explicitly dispatched validation branch before main advanced. Its final test-only main diff correctly selected no additional UI; independent hosted UI verification was explicitly enabled after deployment. Preserve both the full exact-commit validation and deployment run links in release history. Close plans/master summaries in a later Markdown-only commit without redeploying unchanged game output.

- 2026-11-23: Casey requested correction of stale release plans and current-state summaries. Tracked release history and closed plan milestones now preserve completion across fresh clones; ignored receipts are supporting evidence. Context closure uses document review and diff checks, with no game retesting or deployment. This update was initially held locally; Casey later explicitly authorized including all outstanding infrastructure/context changes with the cartography/game release.

- 2026-11-23: Casey classified the cost-summary rule as simple and requested proportional testing. Planning follows complexity; verification follows affected behavior. Docs/instruction changes use review and a diff check, tooling uses focused checks, and game releases retain their full verification and relevant UI gates. Each completion message reports available task costs honestly; unavailable billing remains unavailable. Casey initially requested a local hold, then explicitly authorized including all outstanding infrastructure/context updates in the now-verified cartography release.

- 2026-11-23: The world/capital release expanded browser coverage to 165 cases. Run `45136774222` passed 160 cases without failures before its 45-minute build limit cancelled the remaining captures. Increased the build budget to 60 minutes; the deployment budget remains 15 minutes and test selection/assertions remain unchanged. Validate the repair branch with a manual workflow run (no comparison SHA, so the full browser suite runs) before advancing main. Independently verify the exact hosted commit, HTML hash and player flow afterward.

- 2026-11-22: The 28-floor dungeon rebuild adds all-floor interaction coverage across phone Chromium, phone WebKit and desktop. Increased the build job limit from 15 to 30 minutes to retain that coverage alongside existing simulations and browser installation. Deployment retains its 15-minute budget; no test selection or assertion is skipped to fit the old limit.

- 2026-11-22: Casey chose automatic Codex classification and automatic deployment for both simple and complex implementation tasks. Complexity determines planning and verification depth. Root AGENTS.md makes the workflow automatic; executable local/CI checks gate release, followed by live commit and browser verification.
- 2026-11-22: Casey required deliberate, cost-effective subagent selection by the main agent and relevant UI testing only. This framework-only change needs tooling verification and live commit/HTML checks, not a game UI pass. Future game changes select browser tests automatically.

- 2026-11-22: The story/first-day release expanded coverage to 135 browser cases. The initial CI run reached 119 passing cases without failures before its 30-minute limit cancelled the job. Increased the build budget to 45 minutes; deployment retains 15 minutes and no assertions or test selection are weakened. For this repair, a manual workflow run on the repair branch has no comparison SHA and therefore forces all browser coverage. Only after that exact commit passes is main advanced; independent hosted UI verification remains required even if main’s infrastructure-only diff selects no browser suite.

- 2026-11-23: The path-audit CI reached midnight UTC during a multi-floor component run: the authored daily reset cleared earlier seals and correctly denied the vault. Give one-day dungeon fixtures an advancing noon calendar; preserve the separate daily-rollover regression and all combat/reward/reload assertions. Browser-regression edits now select full UI validation before publication.

- 2026-11-23: A prepared owner-switch return beside a Sheepdog selected the animal through the native nearest-action control. Keep the same live opponent, choose an unambiguous adjacent tile, wait for scene/UI readiness and verify the exact target before reading fight state. Preserve the ownership/wound assertions; shipped gameplay is unchanged.

- 2026-11-23: Three serial path-audit CI runs each reached 287/288 before a fixture failure; Casey asked why validation took so long. Split all existing browser projects into independent required jobs, retaining the stable aggregate `build` check and fail-closed release selection/dependencies. Local verification stays inline. The story ending fixture waits for world/input readiness and the existing touch-redraw window, uses native phone touch, and asserts the visible reopened archive. No shipped gameplay changed.

- 2026-11-23: A travel fixture’s late old-scene body-sheet request was canceled by deliberate navigation after a network-idle wait. Draw and pause that fixture scene before settling requests and reloading; preserve the strict asset-error and immediate save/landing assertions.

- 2026-11-23: Parallel path-audit release `dab3b4a` passed core, all three 96-case browser profiles, the stable aggregate, Pages deployment and hosted verification in Actions 45322676588. Independent hosted UI verification also passed. Keep all selected checks required; close tracked context with Markdown-only commits after publication. Exact UTC time and HTML hash are in release history.
