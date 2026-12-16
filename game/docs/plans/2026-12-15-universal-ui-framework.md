# Universal UI and navigation implementation plan

15 December 2026 · Complex · Isolated development underway · Publication held

[Route and interaction register](2026-12-15-ui-routes.md) · [Implementation handoff and browser test audit](2026-12-15-ui-preflight.md)

**Outcome.** Players learn one way to find an activity, compare options, act and return. The same controls and navigation rules work throughout Brasswake. One implementation, reviewed in stages, ships as one verified game package. The first proof is selling oats on a crowded phone. The last proof covers every reachable menu, including failure and return paths.

**Why complex.** Closing a sheet can currently retire a fight or clear pending state. A redraw can lose an NPC service. A stale merchant selection can change household money or inventory. Those risks require coordinated changes to navigation, transaction boundaries and the tests that protect them.

## Scope and authority

- Casey authorized preparation now and implementation as soon as the prior release is verified and the starting SHA is confirmed. The coordinator keeps the project separate from the active Dojo, SQL, loot, profession bags, dungeon and policy release. Its existing owner retains all review, fixes, selection and publication.
- Planning snapshot — verified main `c7f5649dfe5e5f2d39e5828a0e4c6cc2fa5a824d`. The published game recorded for that snapshot is `9694b4bc0a2e253d472bac545d95402792191b78`. The other project’s `e0bf522f8cb73d995edb7fd5089d6e501363fdee` is a pending reference only. See the running record for the verified development baseline. Never import that candidate into this project.
- Keep save compatibility, ownership, prices, rewards, progression calculations, timers, quests, dialogue meaning, control schemes and offline play. Deliberate behavior changes are explicit quantities, eligible multi-item transactions, clearer routes and predictable return behavior. Any change to game rules discovered along the way needs a separate decision.
- Casey reserved one personal review at Gate 3 after all five working references are visible. Casey completed that review and authorized the full build with equal space for Gear and Items. The coordinator owns the final integrated gallery review. Casey delegated automatic selection and verification of this project and necessary fixes. Publication still requires explicit approval of the exact verified candidate and archive.
- Go covers the listed builder chats and isolated checkouts once the starting SHA is confirmed. Follow coordinator policy `eeb73c0eb38790bb26322100bf4bda940441ed67` and the matching installed skill. Use Astra 6.3 (`gpt-6.3-astra`) for all planning and review. Use Sol 6.2 (`gpt-6.2-sol`) for approved coding and fixes unless Casey explicitly changes that choice. Verify each assignment and switch. No silent fallback.

## Player-facing contract

### Where things live

| Destination | Primary content | Entry and return rule |
| --- | --- | --- |
| Bag | Paper doll, Gear, Items and Profession kits on one screen | Preserve source container, category, scroll and focused instance. A Field Satchel opened from Bag goes back to Bag. |
| Character | Skills, Attributes, Techniques, Stats and development | Proposed replacement label for the Skills hub. Deep links choose the appropriate section. Equipment actions use the same item details as Bag. |
| Journal | Active, Completed, Story, Discoveries | Owns tasks. Route HUD task shortcuts, quest links and View tasks here. Back from a task restores its actual caller. |
| Ledger | **Progress** by default, Lessons, Sandbox including Tables reference, Exams | Owns SQL mastery. A practice link selects its lesson or query. Returning restores the initiating progress card and any draft. |
| Map | Map, waypoints, destination details | Minimap expands here. Back collapses details before leaving the map. Preserve pan, zoom and selected marker. |
| Settings | Preferences, controls, accessibility, audio, saves and account actions | Keep session and destructive save actions separate from everyday options. Return to the invoking screen. |

Keep HUD entry points discoverable with the same label and icon as their destinations. Show contextual actions only where relevant. Put the most likely quest or service first at an NPC. Group secondary services under consistent verbs such as Buy, Sell, Services, Learn, Practice, Jobs and Talk. Use direct entry for a sole obvious service. Avoid extra category screens and empty tabs. Provide a reason for a relevant locked action.

**Ledger acceptance.** Opening Ledger immediately answers “What is my household’s SQL mastery, what improves next, and how do I practice?” Show the current rank and title, the 0–VIII progression with introductory work clearly grouped, next requirement, benefit and one practice action. Derive each value from the existing rules. Distinguish lesson completion, automatic SQL rate, exam readiness, accuracy and boosts. Include new, mid-rank, locked, eligible and capped fixtures. Preserve the mounted editor, draft, selection, result position and chart state across keyboard resize and return. Verify that opening a task never resets Ledger to Lessons.

### The same controls on every page

| Element | Standard at normal text size |
| --- | --- |
| Header | One 44 CSS px row. Back at the leading edge when a parent exists, one concise title, optional Help and one Close at the trailing edge where leaving is allowed. Title 19 px, 17 px on narrow layouts. No stacked subtitle or decorative second band. |
| Tabs | 44 px targets, equal widths in a group, one row where possible. Move overflow to an accessible section picker with the current section visible. |
| Actions | Primary 48–52 px high using one shared size per group. Secondary at least 44 px. Equal height **and** width for sibling buttons, independent of label length. Use equal grid tracks, never intrinsic button widths. |
| Lists | Continuous ruled parchment with 50–52 px standard rows or 44–45 px compact rows. Wrap long names and size sibling rows equally. Align icon, short name, count, price and selection. Put explanations in details. |
| Appearance | Thin illustrated frame, wax-seal Close, consistent Back. Use underlined headings for sections, ink checks and subtle tint for selected records, oak for ordinary commands and leather for the commit action. Distinct destructive action with confirmation. No reliance on color or icon alone. |

Use a shared density rule based on usable height, including landscape safe areas and the software keyboard. Keep orientation changes in the same interaction. Use two columns where reading order and width allow. Scroll the content region, keep critical totals and actions reachable, and reserve space so a dock never covers the last row. Never shrink a touch target below 44 × 44 CSS px.

Use short visible verbs with accessible names. Preserve full names in accessible text and details. At larger text sizes allow reflow and scrolling. For dialogue and exam options wrap to the tallest sibling or use equal full-width answer rows with room for the complete answer. Keep price, destination, irreversible consequences and blocking reasons visible before commitment. Support visible focus, keyboard activation, logical traversal, focus return, readable contrast and reduced motion.

### Back, Close and activity safety

- Back pops one layer. Close exits the owning menu stack to its invoking scene. Escape or supported device Back dismisses the top transient first, then acts as Back, then requests Close at the root. Help, item details, confirmations and expanded views have explicit parents. A root has no fake Back button.
- Example — Bag → Field Satchel → item. Back restores the satchel slot, then the kit icon in Bag. Close returns to the scene. A satchel opened from another service returns to that service on Back. Use one Close instead of a second differently labelled exit.
- The router must consult the activity exit guard before discarding drafts, abandoning a fight, leaving an exam, ending a timed game or cancelling placement. Show the actual consequence and a safe way to continue. A blocked exit explains why. Generic navigation never accepts a purchase, awards a prize or retires a combatant.
- Route input in priority order through modal, focused editor, page, active activity and world. Consume the opening or dismissal gesture once. Test held keys, repeat taps, scrolling, drag cancellation, pointer capture loss and touches crossing into the world.

### Inventory grids and merchant lists

Approved direction for the full build after revision 5. Working game verification remains open.

- **Label the group once.** In inventory, equipment and kit grids, use artwork with quantity or equipped markers. Omit permanent names beneath individual icons. Reveal names and details on tap or focus. Give each slot an accessible name including its item, quantity or empty state. Keep keyboard access and equal targets at least 44 CSS px square.
- **Balance Gear and Items.** Keep worn equipment on the paper doll. Put unequipped wearables in Gear and non-wearables in Items. Give both grids equal available height regardless of contents. Each scrolls independently and keeps its own position on return. Show empty wells while space remains. Preserve drag, tap and keyboard equip. Keep the doll visible beside the grids in landscape and above them in portrait.
- **Show actual capacity.** Put slots used and total in the Bag header beside the purse. Count each inventory instance once, including worn equipment and trophies. Separate stacks and profession goods keep their existing limits. Reveal the breakdown on activation. Indicate Full in text at capacity. Verify 8, 42 and 60 of 60, including equipping without changing the total.
- **Keep kits compact.** Pin the five profession icons below Items. Use quiet 12 px section headings, 36 px artwork, 44 px targets and approximately 3 px gaps. Keep unowned kits in place as silhouettes with an accessible hint. Return focus to the originating kit icon on Back.
- **Make free space visible.** Show the kit tier once. Give each compartment one used/total count and draw a well for every slot the tier provides, including empty ones. Separate poles, lures and catches in the Tackle Box. Show optional shared bait in its own area without using a lure slot. Separate tools from seeds and specimens in the Field Satchel. Compare starter and upgraded kits with empty, partial and full groups.
- **Keep the merchant list stable.** Keep the same panel height for a given viewport and orientation regardless of item count. Even a single Oat Seed or Oat Bundle uses the standard ruled row with icon, short name, quantity, price and selection. Pin the basket total and action when selected. Connect the raised active Buy, Sell or Services tab to the whole panel. Recess and visually separate inactive tabs. In landscape, place both service columns inside that shared panel.
- **Use one Close control.** Center the gold X within the red seal artwork. Keep its 44 px target fixed. On press, lower the artwork about 2 px and soften the shadow. Use brightness alone for reduced motion. Cancel on slide-off and honor existing dismissal guards. Back still returns one level.

## Reference transaction and currency

**Farmers’ Market.** Make direct sales a Sell list. Keep stand inventory, units, price, rental and stand results in Services. Reid’s seed lesson is a separate learning action. The earlier confusing case showed a stand Units value of 1 alongside a baker sale of five oats and a stand count of Sold 0. Separate those records and name the buyer and payee in the receipt.

1. With seven oats, empty applicable daily usage and the existing baker offer of 2 gold each, show seven owned and five available to sell today. Allow choosing one through five. Selling one leaves six and credits two household gold. In a fresh fixture selling five leaves two, credits ten, consumes the allowance and leaves the stand count unchanged.
2. A row tap toggles an eligible item with a visible check. Use the item illustration as a separate, named 44 × 44 px inspection target with keyboard access. Remove the repeated visible Details button. Inspection must leave selection and scroll intact. Start at one. Provide quantity controls and Max in a stable dock or quantity sheet. Preserve other selections and list position. Select all names its eligible scope and respects limits. Clear removes selections. Never carry a hidden selection between buyer, tab, container or filter contexts without a visible summary and deliberate resolution.
3. Show the sticky action only for a nonempty basket. Include distinct item count, units, total and Buy or Sell. Make payer, recipient, inventory destination, fees or charter share explicit where applicable. Reconfirm destructive or exceptional choices. Show one receipt and refresh the same tab with focus restored.
4. Support mixed eligible lines within a compatible transaction. Exclude equipped, reserved, unique or quest items where existing rules protect them. Keep special exchanges, services and stand consignments on their dedicated flows. Use eight representative fixture goods for layout and a real eligible merchant for mixed purchases and sales. Preserve actual stock and the baker’s existing offer.
5. Before applying, re-read actor, reach, buyer, day, stock, price, ownership, capacity, funds, eligibility, daily limits and shared constraints for the whole basket. Calculate one validated change set. Apply once through the owning game operation, including counters, events and persistence. Reject stale or duplicate submissions without partial effects. Explain which line changed and retain valid choices for correction. Test last-line failure, simultaneous use of shared capacity, double tap, day rollover, cancellation and save/reload.

**Currency.** Use the approved Design 02 thin, worn metallic compass coins. Proposed display thresholds are zero as a numeral only, 1 emblem coin, 2–9 a few coins, 10–39 a small pile, 40–99 a larger stack and 100+ a full pile. Always show the exact number and an accessible gold label. Select by the amount displayed, including line price, balance and basket total. Use 24 px inline and 32 px in details. Keep collectible icons separate. Test both sides of each boundary and large balances.

Recover the reviewed source by SHA-256 `33d4330805d15c3ef88cf5332607e28a3d80ac1ba3dd8e138e6c45c5aac49922` and compare to `gold-review-02.png`. Check silhouettes on parchment at display size, package transparently through the normal art pipeline and verify offline. Preserve art baselines. No paid regeneration is authorized. If the source is unavailable, flag the missing asset for review before substitution. Local design references include `before.png`, `market-list-portrait.png` and `market-list-landscape.png`. Capture fresh evidence from the actual game for acceptance.

## Framework that enforces the standard

Keep the existing JavaScript and offline package. Extend the shared menu frame, inventory presentation and profession navigation helpers. Start from [architecture](../01_ARCHITECTURE.md) and [gameplay](../02_GAMEPLAY.md). Prefer small modules with explicit build order over a new runtime dependency.

| Contract | Implementation and proof |
| --- | --- |
| Page registry | Each page declares a stable ID, owner, family, title, entry points, sections, availability, provider, actions, input mode, return policy, supported states and test fixtures. Validate uniqueness, known destinations, required labels, reachable exit and allowed slots at build time. Resolve contextual returns at runtime. |
| Page families | Merchant, inventory, report, directory, field guide, character and activity. Compose with standard lists, item cards, documents, dashboards, dialogue, forms, confirmations and workspaces. New pages select a family and supply data. Only the shared renderer emits chrome, rows, common buttons and layout classes. |
| Providers and commands | Providers return view data with stable entity IDs, eligibility and disabled reasons. Commands re-resolve targets against current game state, validate and return a result or recoverable error. Use existing gameplay owners for consequences. Never use array positions, visible labels or DOM text as identity. Escape player and save-derived text. |
| Routing | Keep a transient stack of page ID, caller, section, parameters, focused ID, scroll and local draft reference. Define enter → show → suspend → resume → request exit → exit → dispose. Refresh by stable keys. If the actor, reach, world or session changes, invalidate stale actions and return to the nearest valid parent with feedback. Never persist live callbacks or DOM in saves. |
| Activity workspace | Register specialized canvases, editors, boards, charts, maps and timed controls in designated content slots. Declare input capture, pause rules, commit, cancel, resume and cleanup. Keep common navigation outside the workspace. A temporary cinematic or combat lock must declare how control returns. |
| Styling and diagnostics | Shared tokens control geometry, typography, emphasis, density, safe areas and focus. A development inspector reports route, owner, actions, focus, target dimensions, overflow and exit guard. Gallery fixtures use real renderers in isolated state. Exclude fixtures and inspector from the release package. |

**Integration seams to resolve first**

1. Inventory all callers of `sheet(html, frame)`, `closeSheet`, `ACT`, direct writes to `#view`, appended NPC controls and delegated pointer handlers in `game/src/game.js`. Include title, stage, speech, fight, encounter, coach and other overlay roots. Split visual dismissal from gameplay cleanup before migrating callers.
2. Replace post-render service insertion with registered contributions keyed by actor, service and context. Recompute on open, action, refresh and return. Preserve deterministic priority, deduplicate by ID and check eligibility again at activation. Test service presence after buying, quest advancement and walking away.
3. Build on `menu_frame.js`, `inventory_presentation.js`, `profession_menu_navigation.js` and `profession_merchant_view.js`. Isolate legacy callers behind a temporary adapter. Separate feature modules before overlapping work starts. Register JavaScript and CSS in `game/build.js` and verify packaged behavior with networking disabled.
4. Prevent full redraws from replacing active editors, losing selection, stealing focus or duplicating listeners. Make disposable subscriptions and a single action dispatch path explicit. Test repeated open/close and refresh cycles for duplicate actions and retained input locks.

**Enforcement.** Maintain a checked-in page manifest and a temporary, enumerated list of legacy callers with migration owner and milestone. Add static checks for unregistered entry points, raw menu HTML, inline control sizing, feature-owned header or button overrides, direct shell writes and bypasses of routing. Allow reviewed renderer code and registered workspace interiors only. Make the list shrink with each migration. Unknown callers fail. At runtime compare declared actions with reachable controls, accessible names, destination IDs, sibling geometry and focus behavior. Prove the checks catch a rogue button and a missing return route. Require zero legacy callers, no dual navigation paths and no open exceptions for ordinary pages at cutover. A new page family requires a documented need, reviewed shared renderer, gallery fixtures and conformance coverage.

## Complete migration register

Seed the inventory from the [earlier menu work](2026-12-11-shared-menus-and-gameplay.md) and the historical review register. These are **207 states in 15 families**, including variants of pages. Establish actual coverage again at the new baseline. Never assume an old screenshot proves current behavior.

| Historical states | Count | Family and lead | Essential acceptance beyond shared checks |
| --- | ---: | --- | --- |
| M001–M008 | 8 | Start and characters · K | New, continue, character choice, naming, guest access and cancel preserve the correct session. |
| M009–M021 | 13 | Guidance and dialogue · G | Coach anchors follow controls. Dialogue, quest choices, tutorials and skips resume exactly once. |
| M022–M035 | 14 | World and navigation · I/C/F | HUD, Journal, map, markers, destination links and return restore world input safely. |
| M036–M045 | 10 | Character and skills · E | Overview leads to skill, attribute and technique details. Preview and actual spend remain distinct. |
| M046–M060 | 15 | Bag and equipment · E | Equip, compare, use, move, split, full bags, unavailable items and kit returns preserve identity. |
| M061–M080 | 20 | Ledger and SQL · F | Progress opens first. Lessons, practice, queries, references, feedback and exams remain accessible. |
| M081–M091 | 11 | Dojo and tournaments · J | Enrollment, brackets, costs, interruptions and rewards keep the right match and participant. |
| M092–M106 | 15 | Combat and dungeons · J | Fight overlays, loot, defeat, floor transitions and retreat resolve exactly once. |
| M107–M126 | 20 | Town services · G/D | NPCs, bank, shops, trainers, travel, books and conditional services retain all routes after actions. |
| M127–M132 | 6 | Crafting and orders · H | Materials, quantities, recipe eligibility, orders, cancellation and output destination agree. |
| M133–M146 | 14 | Fishing and boats · J | Casting, tackle, timed inputs, docks, purchases and boarding survive overlays and rotation. |
| M147–M174 | 28 | Farming and wildlife · H/D | Market, stand, nursery, farm books, harvesting and animal care preserve limits and ownership. |
| M175–M185 | 11 | Homes and estates · I | Housing lists, storage, placement, rotation, confirm and cancel respect bounds and costs. |
| M186–M198 | 13 | Games and exams · J/F | Rules, wagers, answers, timers, results, retry and exit cannot duplicate settlement. |
| M199–M207 | 9 | Settings and saves · K | Preferences, historical saves, import, export, failed loads, account changes and destructive prompts recover safely. |

For each state record the legacy ID, current path, actor or fixture, prerequisites, replacement page and action IDs, parent, owner, test cases, before/after evidence and disposition. Preserve IDs when pages merge and justify each retirement with a replacement path or proof of removal. Assign new IDs for missing states, including new mastery, bags, loot and dungeon variants once verified on main. Include onboarding, guest restrictions, empty, locked, full, error, maximum content, interrupted and restored states.

**NPC audit.** Cross-reference world actor definitions, interaction handlers, merchant inventories, conditional dialogue and post-render additions with the register. Maintain one row per actor × service × relevant condition. Include quest stage, profession level, time, eligibility, guest status and range where they change the options. Walk every route in both directions. Assert order, label, availability, effect, receipt, subsequent options and return after state changes. Shared templates alone cannot close the actor audit.

## Ownership and execution order

These are proposed responsibilities. Schedule only independent work concurrently after verifying disk, dependencies and available review capacity. Each builder submits a bounded plan, owned paths, prerequisites, observable checks and stopping point for review before coding. The coordinator owns integration decisions, evidence review, Casey’s holds, this plan and final verification.

| Lead | Exclusive responsibility | Handoff |
| --- | --- | --- |
| A | Registry, renderers, adapters and shared integration files including game.js, build order and shell wiring | Publish versioned interfaces and extract modules. Apply shared-file requests centrally. |
| B | Shared presentation stylesheet, tokens, responsive components and approved currency assets | Supply geometry fixtures and currency examples to A and L. |
| C | Router, input, focus, lifecycle and HUD route definitions | Provide exit guards and restoration tests to all features. |
| D | Merchant UI, basket validation, shared transaction operations and ordinary shop adapters | Agree farm and specialist provider contracts with H and G. |
| E | Bag, equipment, kits and Character | Supply item selection, comparison and ownership fixtures. |
| F | Journal, Ledger, SQL editor and exams | Own task routing, mastery presentation and editor continuity. |
| G | Actor directory, NPC contributions, dialogue, onboarding and guidance | Maintain the actor audit and route specialty services to their owners. |
| H | Profession, crafting, orders, farming, stand and wildlife providers | Own baker rules and stand separation. Use D for direct transactions. |
| I | Map, travel presentation, estates, storage and placement | Prove workspace gestures, costs and return. |
| J | Activity integration | Split into sequential or disjoint Dojo/combat/dungeon, fishing/boat and games lanes. Give each settlement path one writer. |
| K | Title, character entry, settings, account, saves and offline recovery | Cover session transitions and historical data. |
| L | Development gallery, inspector, state register and conformance checker | Provide isolated fixtures, inventories and violations to M. |
| M | Shared browser helpers, test inventory, impact selection, workflow integration and CI rehearsal | Own shared test infrastructure from kickoff. Feature owners supply their own behavior cases. |

Every shared path has a single writer. Route proposed contract changes through the coordinator and notify affected owners before integration. Keep accepted source SHAs and prerequisites explicit. Never assemble unreviewed tips.

## Milestones and exit criteria

| Gate | Work and dependencies | Evidence required to advance | Status |
| --- | --- | --- | --- |
| 0 · Freeze scope | The local project record is open. Reconcile the other release with verified main and the hosted game. Fetch one starting SHA and use fresh isolated `codex/` worktrees. Check free space for dependencies, builds, browsers, worktrees and captures before allocating each wave. | Record main, live, included changes, holds, models, paths and available capacity. If space is constrained, serialize work and preserve unrelated files. No mixed baselines. | Verified for development |
| 1 · Measure | A/C/G/L/M inventory routes, actors, legacy callers, tests and release inputs. Capture current journeys before changing helpers. | Reconciled register, failing baseline ledger, tested selection map and before gallery. Each gap has an owner. | Baseline measured, route coverage open |
| 2 · Foundation | A/B/C/L/M land contracts, tokens, dispatcher, adapters, test fixtures and enforcement together on an integration branch. | Existing flows still work. A sample declared page passes. Invalid declarations, oversized controls and bypasses fail. Packaged startup works offline. | In progress |
| 3 · Five working references | D/H prove Farmers’ Market, E proves Bag, F proves Ledger, G proves a conditional NPC and I proves housing placement. Exercise all through real entry points. | Compare old and new captures, balances, return paths, drafts and pointer behavior. Resolve design issues in shared code. Wait for Casey to approve the five working references before broad migration. | Casey authorized full rollout. Verify the working screens during integration. |
| 4 · Migrate in waves | First finish HUD, Character, Journal, shops, services and professions. Then complete guidance, world, account, settings, saves and specialized activities. Parallelize disjoint modules only. M updates tests with every migration. | Every wave passes affected journeys, removes its legacy callers and has reviewed captures. Recheck prior references after shared changes. No intermediate game publication. | In progress |
| 5 · Cutover | Remove adapters and obsolete markup, styles, selectors and redirects once equivalent coverage is proven. Reconcile the full register against running code and test discovery. | Zero unexplained states, exits, legacy bypasses or skipped cases. Review the complete integrated gallery, fix findings and repeat affected checks. | In progress |
| 6 · Verify and release | Complete the local and hosted gates below subject to Casey’s selection. | One exact candidate and green review, explicit publication approval, matching hosted evidence and documented closure. | Held |

### Visual and interaction evidence

- Capture 320×640 and 390×720 portrait, 640×320 and 844×390 landscape and 1280×800 desktop. Run geometry and reachability checks across all applicable states and sizes. The historical register alone yields 1,035 state/size combinations before new states or justified exclusions. Track browser profiles separately.
- Use matching saves, actor positions, state and item counts for comparisons. Open relevant 390×720 and desktop captures for every change, plus landscape and smallest-phone evidence for density and header decisions. Exercise touch and keyboard paths in motion, including rotate with a selection, a modal or the SQL keyboard open. Record emulation and physical-device limits.
- Farmers’ Market target at normal text size — eight fixture goods visible at rest at 390×720 in one column and 844×390 in two columns. With a basket or smaller viewport, preserve 44 px targets and scroll access to every row. Measure header height, visible rows, equal sibling dimensions, clipping, safe areas and last-row visibility. Verify selected, disabled, long-name, insufficient-funds, capacity and stale-price states.
- Use the development gallery for comparisons and actual game journeys for reachability and side effects. Attach revision, fixture ID, route, profile, dimensions, observed result, reviewer and disposition. Record before/after step counts for selling oats, finding mastery, returning from a kit, taking a quest and cancelling placement. Investigate any added step unrelated to safety or an explicit choice.
- Coordinator reviews each handoff and the whole integrated change, replays critical interactions, tracks feedback to resolution and conducts a second pass. A representative prototype cannot close other states. Reserve Casey’s requested checkpoints and pause dependent work there.

## GitHub testing migration and release gates

**Preparation started before Gate 1.** The broader source audit flags 60 browser files for review across shell roots and legacy controls. Recount on the new baseline and inspect each use. Include shared helpers, fixtures, snapshots, journey scripts, screenshots, keyboard coordinates, demo saves, selector assertions and workflow filters. Follow the [coding workflow](../05_CODING_WORKFLOW.md), [browser guide](../BROWSER_DEVELOPMENT.md) and [art review protocol](../ART_REVIEW_PROTOCOL.md).

1. **Map intent before edits.** For every affected case record old locator or assumption, protected player behavior, replacement route and assertion, fixture, profile and suite. Run the old case against the baseline. Preserve real failures. Prefer semantic roles, accessible names and stable page/action/entity IDs over nested markup, text fragments, button position or fixed waits. Require one visible target. A test must fail when an expected control disappears.
2. **Move tests with the feature.** Update helpers and expectations in the same migration. Assert the visible path and the outcome. An oats test must check stock, wallet, allowance and stand state. A Ledger test must check household rank, route and editor restoration. Navigation tests must catch a wrong parent, duplicated activation and input leakage. Use deliberately broken fixtures to prove failures and restore passing fixtures. Review visual changes individually. Preserve all meaningful assertions, art baselines, profiles, timeouts and failure evidence.
3. **Teach selection about new modules.** Audit `game/test/impact-graph.js`, `impact-plan.js`, `scope-policy.js`, `select-tests.js`, `ui-suites.js`, `core-inventory.js`, `world-expansion-preflight.js`, `verify.js` and the actual GitHub workflows. Register new modules, CSS, packaged assets, test helpers, cases and suites where required. Shared routing, rendering or unknown scope gets conservative full coverage. Add selection fixtures for shared, feature-only, test-only, art and unknown diffs. Confirm development tooling stays out of the package.
4. **Rehearse locally.** From `game/` run `npm run test:protocol`, focused logic and browser cases, `npm run verify -- --defer-ui`, `npm run test:ui -- --suites=dev-mode` and `npm run test:ui -- --suites=journeys` as applicable. Deferred UI remains outstanding. Run `npm run test:ui -- --full` for integrated coverage. Verify core checks, packed integrity, offline startup, historic saves, test discovery and all scenarios and journeys. Record actual commands, counts, failures and profile results.
5. **Check the exact hosted selection.** From the repository root run `node game/test/world-expansion-preflight.js --base <live> --head <candidate>` and `node game/test/impact-plan.js --base <live> --head <candidate> --full`. Compare intended and actual test IDs across phone Chromium, phone WebKit and desktop Chromium. Reconcile every shard’s union to the selected cases per profile. Detect empty jobs, omissions, unexpected duplication, skips, stale build inputs and a misleading green aggregate. Require the intended full matrix before approval.
6. **Diagnose every red result.** Preserve the original run, attempt, trace, screenshot, assertion and fixture. Separate game regression, obsolete UI assumption, test setup and infrastructure using evidence. Repair the responsible layer and prove the corrected check still fails on the real defect. Rerun infrastructure failures only after diagnosis. No blanket retries, permissive fallback selectors, snapshot churn or reduced gates to obtain green.

### One release and recovery

Follow the [release skill](../../../.agents/skills/brasswake-release/SKILL.md) in force at execution. Record exact developer evidence and `git bw-release ready` for each accepted source with its dependencies. Keep rejected or superseded revisions out of the selection. If held locally, report the ready set and stop. Otherwise honor the recorded selection authority and confirm the active release owner has finished before preparing this project.

- Freeze main, live and selected sources with `git bw-release prepare --full`. Review the entire combined diff, actual impact plan and critical interactions on that exact candidate. Validate the combined plan with `--plan` in the preflight tool. Record combined evidence against the live base and check execution with `--sealed`. Resolve known failures before starting one nonpublishing final review with `git bw-release push <candidate>`.
- Follow all required jobs. For code failures route a bounded direct-child repair through the owner, refresh the candidate and evidence and repeat the required review. Changed live base, candidate or package invalidates earlier approval. Keep unrelated releases separate.
- Present Casey the exact green SHA, Actions link, run and attempt, archive SHA-256, visual evidence and remaining limitations. Wait for approval of those exact inputs. Promote through the approved workflow only. Track the returned publication run and verify hosted identity, HTML hash, offline manifest, service worker, cached-client upgrade and playable market, Bag, Journal, Ledger and activity return paths.
- If verification fails, stop closure, preserve the prior verified package and diagnostics, and coordinate an approved recovery using the release workflow. Do not silently overwrite main, downgrade saves or republish. Finish only on matching evidence. Update the topic docs, dated decision log, [release history](../RELEASE_HISTORY.md) and this plan with actual outcomes.

## Second visual review

Casey returned the first five references. The revised Stallkeeper ink mockups in portrait and landscape set the design direction. Bring the actual shared renderer and all Gate 3 routes up to that reference before broader migration. No gameplay changes or public release are authorized at this stage.

| Scope | Review task |
| --- | --- |
| Shared shell and controls | Distinguish section headings, list records, dialogue choices and illustrated commands. Preserve touch, focus, keyboard, disabled state and return behavior. |
| Trade | Compare actual eight-item gear selection, oat quantities and receipt. Keep balance, count, daily limit, total and payer legible. Group transfer options under funds and show the stand clearly. |
| Inventory and learning | Keep artwork and quantities aligned. Group kit contents and show capacity once. Put the SQL mastery goal first and keep detailed calculations available. Test the Sandbox draft return. |
| Dialogue, housing and map | Restore speaker context. Make plans inspectable even when unaffordable. Distinguish review, purchase, blocked placement and cancel. |
| Evidence | Inspect the actual revised build separately from tests. Check every shared change on all affected states at both portrait and landscape sizes and desktop. Keep rejected screenshots out of the new candidate. Preserve historical evidence separately. |

## Running record

Keep the project record and this plan current at each gate. For each milestone record source SHAs, checks and counts, evidence locations, reviewer, open issues, Casey’s decisions and next owner. Mark changes as planned until verified in the hosted game.

| Decision or evidence | Current record |
| --- | --- |
| 2026-12-15 · Scope | One integrated implementation authorized with a separate publication decision. Mandatory shared controls, compact headers, concise lists, eligible multi-select and worn metallic currency artwork included. |
| 2026-12-15 · Decisions | One personal checkpoint at Gate 3. Automatic selection and verification delegated. Validate Character label, zero-gold presentation and density in working references. |
| 2026-12-15 · Start | Prior owner released isolated development at `7ee5658bf61e1058bcc4c2588ec056c6eda2ff7e`. Published in [49651376184](https://github.com/caseyschindler123/Brasswake/actions/runs/49651376184) attempt 1. A collapsed table caused one hosted selector failure after deployment. The release owner reports all eight journeys passed independently with the corrected selector. Local build matches the hosted HTML SHA-256 `74c2c3cab0a4e5bdd113ff76675cfcc0a2e778c46537278129b73ab85ffc643b`. Reconcile the separate hosted selector correction and closure before release integration. |
| 2026-12-15 · Baseline | 60 browser files flagged, 25 changed since the initial audit. Before captures for all five references at five viewport sizes in touch-emulated Chromium. Direct sale of five of seven oats credited ten household gold and left stand sales at zero. A slow NPC scene passed on retry. |
| 2026-12-15 · Foundation | The local component and navigation integration passed 32 focused Node tests. An isolated eight-row component probe met the header and density targets. Improve the quantity and price distinction. The initial combined audit flagged legitimate shared CSS. Preserve the detector and check its correction against unauthorized feature CSS. Runtime and full CI verification remain pending. |
| 2026-12-15 · Reference review | Local integration `ff131f1b1761d2427fefc9ef44fceb6972f84ba8`. Component tips for shell `42a2d353`, navigation `d9fdeb93`, trade `11079ca6`, player `86a3722c`, contacts and housing `ff8cc8cf`, checks `917ed8ba`. Astra coordinator review. All 192 focused Node checks passed, including conformance and impact selection. Repaired changed legacy fingerprints and pinned reviewed adapters. Retain negative checks for new bypasses. |
| 2026-12-15 · Visual evidence | Local integration checkout, `work/menu-evidence/review.html`. Six comparisons across five sizes include the architect and map placement. Chromium with touch emulation and disposable saves. Headers measured 44 CSS px. Verified five oats for ten household gold, four-item purchases and sales at a stallkeeper, kit focus, Circle details, Sandbox draft return, dialogue return, blueprint purchase and guarded placement cancellation. The packaged baseline predates the changes. The local preview loads source and Git art on demand. Full packaging, hardware, hosted CI and broader migration remain open. Casey returned this version for revision. |
| 2026-12-15 · Second visual review | Casey returned the first build and approved the illustrated Stallkeeper design as the reference. Reconciled published game `7ee5658b` with closure `d2798d41` in isolation. Local review `35caa62cee69ca6aef74b69ac650751294cb6580`. All 207 focused Node tests and four phone and desktop Chromium foundation cases passed. The new test checks the actual inset row divider and preserves the selection and inspection checks. |
| 2026-12-15 · Revised evidence | Astra reviewed 23 states at 390×720, 844×390, 320×640, 640×320 and 1280×800 in packaged Chromium. Headers measured 44 CSS px. The private viewer includes six comparisons with the published game. Evidence under `work/menu-evidence/r2-review/` in the integration checkout. Confirmed the five-oat sale credits ten household gold, a five-crop stand, four-item purchases and sales, kit and item return, SQL draft restoration, calculation disclosure, NPC return, quote purchase and guarded placement cancellation. Emulated devices only. Casey reviews the revised screens before broader migration. Full GitHub verification and game publication remain pending. |
| 2026-12-15 · Revision 4 mockups | Bag, equipped gear, two Tackle Box tiers, Field Satchel and single-row Buy and Sell. Local Chromium checks covered 10 views at five sizes, 25 comparisons, touch and pointer equip, kit returns, slot inspection, tab changes and Close cancellation. See `work/menu-evidence/mock4-*` in the integration checkout. Simulated interactions only. Casey’s visual review and working verification remain open. |
| 2026-12-15 · Revision 5 and full build | Casey approved the visual direction and authorized full implementation. The final change gives Gear and Items equal space. The private mockups at 8, 42 and 60 slots used passed local Chromium checks in five sizes with simulated touch. They predate that final change. Use integrated base `35caa62c`, including final main `d2798d41`. Review actual gameplay and GitHub selection before proposing publication. |
| 2026-12-15 · Integrated controls | `5f02ea24` passed 21 packaged cases for menu controls, trade lists, Bag, fishing equipment and SQL practice across the three browser profiles. The separate phone WebKit test reproduced and then verified the fix for lost taps. It opened capacity, restored focus, equipped gloves and returned to the HUD. Phone browsers are emulated. |
| 2026-12-15 · CI rehearsal | The first protocol run accounted for all 1,644 discovered cases across the 12 profile shards. Four checks failed. Including the tracked audio and Node fixtures in the isolated checkout and recognizing the new poker dependency fixed all four on `ce69f154`. The full matrix must be rediscovered on the final candidate. Packed-art validation detected two unregistered menu images. After exact registration, all 4,638 files matched on `d30ecfe6`. |
| 2026-12-15 · Active cutover | The two phone engines passed the First SQL lesson reference and return checks. The longer player journey exposed a map that could open the old view when the new renderer failed. A missing region variable, Settings alignment, stale startup selectors, and obsolete test references to combat and crafting were found during integration. Repeat affected playthroughs and check for remaining direct menu callers. Detailed logs and screenshots are in `work/menu-evidence/rollout/` on the integration checkout. This is local evidence only. |
| 2026-12-15 · Full Bag | Packaged Chromium `64a8d7d3` rendered 8, 42 and 60 occupied slots at all five sizes. Viewed 390×720, 844×390 and 1280×800 at 60/60. In portrait Gear and Items each measured 147 px. The last item remained reachable. Correct the screen reader count and apparent spare slots at capacity. |
| 2026-12-15 · Navigation | On `f357db39`, 330 of 331 menu tests passed. The remaining guard found legacy controls. Phone Chromium passed the Ledger reading session, title rotation, save warning and create-to-reload journey. A town quest offered the wrong contact. Keep the between-tab tap check and test fractional hit boundaries separately. No release candidate has been selected. |
| Publication and closure | Held. Record candidate, run, attempt, archive digest, approval, publication run, verified date, hosted hash and limitations here at closure. |
