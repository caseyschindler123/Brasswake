# UI preparation and implementation handoff

15 December 2026 · [Project plan](2026-12-15-universal-ui-framework.md) · [Route and interaction register](2026-12-15-ui-routes.md)

## Start conditions and division of work

Preparation uses `c7f5649dfe5e5f2d39e5828a0e4c6cc2fa5a824d`. The other release is still pending in this snapshot. Its repaired candidate `e6ebc170e258795aff795cb37e1e05049b592370` supersedes the earlier planning reference for comparison only. Confirm published SHA, successful hosted verification, final main including closure, and the handoff from the release owner. Fetch and pin the actual starting SHA, reconcile the differences and run the original journeys there before modifying the game. A green review by itself cannot advance the gate.

The main game directory at the preparation revision contains 5,625 tracked files totaling about 451 MiB before dependencies, checkout overhead or generated outputs. Use small isolated source checkouts for nonvisual work, and reserve room for an exact packaged checkout, captures and tests. Recheck free space before each wave. Avoid replicating build outputs or deleting unrelated data. Pause only work that cannot fit safely.

| Sequence | Responsible leads and deliverables | Dependencies and exit |
| --- | --- | --- |
| 1 | A inventories shell writes and publishes the registration API. C documents the root stack and guards. M maps existing workflow selection and captures baseline test IDs. | Start with reviewed plans at the frozen SHA. One owner of `game.js`, shell and build wiring (A), one owner of shared browser helpers (M). |
| 2 | B owns shared CSS and coin display. L supplies isolated gallery fixtures and conformance checks. A and C integrate one empty, one scrollable and one protected page. | Require schema rejection, missing-action negative test, focus return, keyboard and touch tests before features consume the API. |
| 3 | D/H implement direct sale and stand. E implements Bag and kit return. F implements mastery. G implements conditional NPC. I implements placement. | Use separate modules and feature tests. Request shell hooks from A. One writer for basket operations (D), farm adapter (H), NPC contributions (G) and navigation (C). |
| 4 | Coordinator assembles all five references for the single personal checkpoint. | Actual before/after pairs, responsive evidence and action outcomes. Wait for Casey’s visual review before further rollout. |
| 5 | E/F/G/H/I finish remaining surfaces. J owns activity-specific lifecycles. K owns account, roster and recovery. M and L reconcile every state and case as waves land. | Coordinator reviews every handoff, integrates approved sources, removes temporary adapters, verifies full selection and prepares one candidate when ready. |

## Proposed contract to lock before fan-out

| Shared unit | Required data | Invariant and failure example |
| --- | --- | --- |
| Page | `id, owner, family, title, sections, provider, actions, exitPolicy, inputMode, fixtures` | Reject unknown families, duplicate IDs, unsafe page exits, raw HTML and arbitrary per-feature header dimensions. |
| Entry | `pageId, callerId, actorId, worldId, entityId, section, focusId, scroll, draftKey` | Validate scope on every resume. Back restores its caller. A vanished row focuses its nearest valid neighbor. A changed world invalidates the stack. |
| Action | `id, label, targetId, role, enabled, reason, command` | Resolve the current target at activation. A short label may change without changing identity. Duplicate or unreachable actions fail the manifest audit. |
| Offer | `serviceId, hostId, targetId, group, priority, eligibility` | Recompute when the host or state changes. Keep one matching service per target regardless of how many providers contributed. |
| Basket | `mode, hostId, payerId, recipientId, sourceId, destinationId, quoteId, lines` | Key lines by stable item or lot ID. Quantities are positive bounded integers. Derive totals from current prices. Stale quotes need deliberate resubmission. |
| Result | `status, changes, receipt, nextFocusId, reason` | Apply and persist an accepted command once. Rejection leaves gameplay state unchanged. Preserve correctable selection and surface the exact blocking reason. |
| Workspace | `mount, suspend, resume, requestExit, dispose` | Preserve editor, canvas and input ownership. Closing the top dialog must never settle the underlying activity. |

**Default hierarchy.** World → Bag, Character, Journal, Ledger, Map or Settings. Journal → Active, Completed, Story or Discoveries. Ledger → Progress, Lessons, Sandbox (including Tables) or Exams. Bag → Items, Equipment or Kits. NPC → applicable quest action, primary services, then optional learning, jobs and conversation. A contextual link can open a deep destination directly. Back returns to the real caller even when different from the default hierarchy. A selected basket remains explicit on navigation. Ask before discarding an affected draft or selection.

**Market example.** Direct trade uses Buy and Sell. Services owns stand management, books and supplies where available. Show a quest action for Reid separately and keep conditional fish, learning and job offers reachable. The Sell list contains compatible goods only. Display the item, held amount, current limit and unit price. Details opens independently. Quantity adjustments operate on the focused selection and do not change sibling dimensions. Show the household total and final action in the dock. Do not introduce a second buyer to fill out the list.

**Proposed component acceptance.** Measure CSS pixels at default text size after fonts settle. Use one 44 px title row, 19 px title or 17 px when narrow, a 44 px minimum hit area and equal sibling widths and heights with at most 1 px rounding difference. A heading never drives button width. Plain lists use 52 px rows, compact lists 44 px. Tabs share the available width. Use 48 px primary buttons on compact screens and 52 px otherwise. Verify usable bounds with cutouts on either side. Enlarge text and permit reflow without truncating critical decisions. Every page has one accessible heading, no duplicate Close and only one active focus scope.

## Single visual checkpoint

Capture the same actor, world, content and viewport before and after. For new interactions pair the closest prior flow with a clearly labelled new state. At 390×720, 844×390 and 1280×800 show all five comparisons side by side per activity. Include 320×640 and 640×320 stress evidence. Keep device limitations explicit. Collect approval and corrections together.

| Reference | Paired captures and live interaction | Reject if |
| --- | --- | --- |
| Farmers’ Market | Seven oats, direct sale of one then fresh case of five, stand listing, mixed basket at a compatible shop. Show eight fixture rows in portrait and two landscape columns at rest. | The stand Units field controls direct sale, wallet or remaining allowance is wrong, the last row is obscured or a stale basket partially settles. |
| Bag | Enter Kits, open Field Satchel, choose a row and go Back twice. Repeat from an NPC and rotate while scrolled. | Close behaves like Back, focus jumps to the first row or an unrelated item changes. |
| Ledger | Open from HUD, inspect household mastery and next benefit, practice, return. Show keyboard, score detail and capped state. | Lessons replaces Progress on fresh entry, drafts vanish or rate is described as accuracy. |
| Conditional NPC | Show the farm market during Reid’s gathered-oats objective and again after completing it. Also exercise a town quest giver before and after acceptance. | Ordinary trade completes the lesson, an offer is duplicated, or talk, quest and service actions vanish on refresh. |
| Housing | Quote, preview, rotate, cancel with no charge, then complete a valid placement once. | An overlay places an object, the quote is stale, a charge repeats or world input leaks through the controls. |

## GitHub testing preparation

The historical count of 43 files used a narrower initial search. This pass scanned all 76 tracked files under browser checks at the preparation SHA. It found 59 with a literal root ID on 1,157 lines. Of these, 49 use `#sheet` or `#view`. A separate check for legacy shell selectors found 30 files including `worlds checks` outside that set. The union is **60 files to inspect**. Of these, 24 have changes in the repaired pending candidate. The pending root scan found 1,191 lines across 59 files. Recount against the frozen baseline. These counts describe references. They do not predict failures. Dynamic selectors, role-only locators and calls through helpers require additional review.

### First test cases to trace

| Preparation source under browser checks | Protected outcome and migration |
| --- | --- |
| `farm.js` lines 306–320 | Retain seed purchase, rental, Units, Ask per unit, Stock, day advance, Sold 1, two remaining and reload. Scope inputs to the stand. Add a separate direct baker test with seven oats and the daily cap. |
| `reid lessons checks` lines 294–297 | Keep the quest action, seed choice and lesson completion. Exercise a normal sale separately and prove it cannot complete the quest. |
| `landscape ui checks` lines 897–901 | Replace reliance on the first tab in the old close strip with the unique Close for the active surface. Preserve the cutout boundary and touch assertions. |
| `level progression checks` lines 59–61 and `cartography.js` lines 270–273 | Close through the current owner and verify the expected destination and world input. A visible stage can coexist with an overlay. Assert the overlay is gone. |
| `worlds checks` line 274 | Preserve the save import path, code entry and restore assertions even though this selector was absent from the root scan. |
| Pending `shared sql progression checks` lines 281–289 | Recheck on main. Preserve mastery row focus, accessible automatic-rate label, grid and trace evidence across rotation. Avoid coupling the test to a decorative heading selector. |

Review shared helpers first. Keep a valid root or geometry assertion if it still expresses the behavior. Prefer unique role and name within a page, then stable IDs when content repeats. For every replaced locator deliberately remove the target in a controlled fixture and verify the test fails. Preserve meaningful screenshots, behavior, suite membership, matrix and shard coverage. Inspect `pages.yml`, `verify.yml` and `browser-check.yml` for path and selection effects. Leave approval, publication and repair safeguards intact. Use the plan’s full verification procedure on the final candidate.

### File triage

Search exact IDs `sheet, view, say, title, fight, enc, coach, odq, stage` prefixed with `#` and followed by neither a word character nor a hyphen. Count a line once per file. Legacy checks cover `.sheet-x`, `.view-close`, `#sheet-body`, `.menu-back` and `.menu-frame-header`. Pending marks any file change in the comparison. The last three columns give the first root-matching line with positional selection, text access or an input action on that line. They are reading aids. A dash means no match in that heuristic.

| File | Lines | Pending | Legacy | Position | Text | Input |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| arming checks | 1 | – | – | – | – | – |
| backstab.js | 14 | yes | yes | – | 17 | 24 |
| battle boundaries checks | 2 | – | – | – | 58 | 58 |
| battle release checks | 8 | – | yes | – | – | 29 |
| battle risk checks | 17 | yes | yes | 455 | 466 | 398 |
| cartography.js | 112 | – | yes | 71 | 69 | 49 |
| creature attacks checks | 1 | – | – | – | – | – |
| deletion checks | 12 | – | yes | – | 19 | 104 |
| dev mode checks | 1 | yes | – | – | – | – |
| dungeon helper checks | 19 | yes | – | 9 | 296 | 154 |
| dungeons.js | 22 | yes | – | – | 936 | 530 |
| equipment checks | 29 | yes | yes | – | – | 46 |
| farm.js | 44 | – | yes | 177 | 41 | 177 |
| first day helper checks | 41 | yes | yes | 452 | 164 | 110 |
| first day migration checks | 27 | – | – | – | 92 | 41 |
| first day checks | 58 | yes | yes | 93 | 38 | 68 |
| fishing fixture checks | 4 | – | – | – | – | – |
| flow checks | 21 | yes | yes | 44 | 37 | 20 |
| guided gulls checks | 25 | – | – | 157 | 11 | 124 |
| hosted practice checks | 27 | yes | – | – | 79 | 90 |
| household diagonal checks | 11 | – | – | 689 | – | – |
| housing furnishings checks | 10 | – | yes | – | 16 | 15 |
| intro helper checks | 21 | yes | yes | – | 54 | 40 |
| journeys checks | 2 | yes | – | – | 48 | – |
| joystick checks | 12 | – | yes | – | – | – |
| landscape ui checks | 47 | yes | yes | 897 | 742 | 34 |
| learning boundaries checks | 37 | yes | yes | – | 82 | 150 |
| learning.js | 19 | yes | – | 97 | – | 42 |
| level progression checks | 31 | – | yes | 46 | 124 | 38 |
| live combat checks | 40 | yes | yes | – | 567 | 7 |
| live checks | 17 | yes | yes | 357 | 355 | 91 |
| living world checks | 19 | – | yes | – | 734 | 696 |
| mounts.js | 13 | – | yes | – | 123 | 25 |
| music checks | 1 | – | – | – | – | – |
| npc appearance checks | 21 | – | – | – | 433 | – |
| offline flow checks | 23 | – | yes | – | 15 | 12 |
| offline restart checks | 9 | – | yes | – | 37 | 36 |
| offline.js | 6 | – | yes | – | 49 | 49 |
| painted release checks | 1 | – | – | – | – | 263 |
| playability checks | 58 | yes | – | 461 | 66 | 100 |
| profession curriculum checks | 10 | – | yes | 182 | – | 38 |
| prologue.js | 6 | – | – | – | 108 | – |
| query feedback checks | 10 | yes | yes | 182 | 424 | 77 |
| regional towns checks | 4 | – | – | 271 | – | 52 |
| reid lessons checks | 74 | yes | – | 293 | 231 | 293 |
| riverboat fishing checks | 5 | – | – | – | – | 217 |
| settlements checks | 7 | – | – | – | 86 | 81 |
| shared field gameplay checks | 4 | – | – | – | – | 166 |
| shared sql progression checks | 21 | yes | – | – | 252 | 32 |
| skill system checks | 37 | yes | yes | 431 | 141 | 45 |
| sound checks | 1 | – | – | – | – | – |
| story flow checks | 3 | – | – | – | – | 117 |
| ui checks | 14 | – | – | 98 | 97 | 40 |
| venues checks | 33 | yes | yes | 1450 | 650 | 115 |
| world buildings checks | 15 | – | yes | – | 1927 | 197 |
| world expansion dungeons checks | 5 | – | – | – | 40 | 70 |
| world expansion entrances checks | 1 | yes | – | – | – | – |
| world expansion overworld checks | 1 | – | – | 31 | – | 31 |
| world travel checks | 23 | – | yes | – | 438 | 83 |
| worlds checks | 0 | – | yes | – | – | – |
