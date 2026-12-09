# Reid Wagner, outdoor lessons and coastal exploration

Published December 8, 2026 UTC. This plan is complete. [Verified release](../RELEASE_HISTORY.md#reid-wagner-outdoor-lessons-and-coastal-exploration)

## What players should be able to do

After the existing arrival and first SQL lesson, a player can meet Reid at Tallyport’s nursery, inspect a dock cat and open an illustrated entry for free. Reid offers four independent, resumable lessons. The game must credit an earlier real cast. The existing boat arrival and Odalys introduction keep their order.

| Lesson | Player action | Observable result |
| --- | --- | --- |
| Foraging | Find wild oats, use Foraging and take the usable parts to the appropriate specialist | The bag distinguishes planting stock from produce the baker buys. |
| Fishing | Get a rod from Tamsin, equip it and cast from the pier | A prior actual cast counts. A landed fish adds a personal entry and its location. |
| Farming | Read the nursery care sheet, select the dry row and water the shared bed | The row visibly changes and no land purchase is required. |
| Crafting | Use the workshop pattern and supplied materials to make a Healing Draught | A failed attempt can be retried. The first successful bottle remains in the bag. |

Affordable guides cover creatures, harvestables and fish. Each entry includes an illustration, rarity and map. A report can reveal a habitat lead. Only a direct sighting or landed catch confirms it. Specialists in all eight towns offer leads that can be followed in the actual game. Distinct fish, mushroom and other forage catalogs must each provide early, regional and offshore variety. Named rare mushrooms have fictional effects whose caps, duration and one-time awards are checked against the current progression economy.

Each town has a boat seller and usable water. Boats have independent identities and stay at the last navigated or landed position. Sailing uses the walking controls. The player can leave a boat, navigate to its map marker, return to that boat, board again and fish with an equipped rod. Local coves, reefs, beaches and islands must be reachable and reward exploration, including a destination visible from the first pier.

## Ownership and integration decisions

- Preserve v10 worlds, characters, existing farm book ownership, fish counts, XP, property and saves. Add state lazily. A guide already owned by the household remains usable by its members. A personal encounter belongs to the character in its world. Legacy aggregate records cannot manufacture firsthand coordinates or assign another character's observations.
- Record a report separately from personal confirmation. A journal entry uses a stable species identifier. Emit observations when a real animal or plant becomes visible in normal play, and catches when landed. Suppress repeated observations of the same encounter while standing still. Preserve enough location information for later independent observations to change the heat map.
- Use the active world and stable character identity for lesson awards and boat ownership. Persist individual boat IDs, occupied state where applicable, and actual positions. Boarding, landing, character changes and reloads must conserve boats and inventory. Shared household book access does not transfer a character's boat or lesson rewards.
- Tamsin lends or supplies a usable rod through an ordinary item/equipment path. Fishing uses the existing SQL encounter, satisfies the same rod and water rules whether reached from shore or aboard, and records the outcome once. Keep the intro vessel and ferry travel separate from personal boats.
- The five owners cover beginner lessons, guides and regional hints, species and fishing, boats and coasts, and portrait and illustration evidence. Each posts exact source locations before editing shared scene, game action, save, map and build registration code. The coordinator resolves overlapping hooks and integrates the combined tree.
- The portrait uses the foreground man in the supplied reference, with dark brown hair, in the established illustrated named-character style. Keep the private photograph out of the game and review site. Record each reserved art decision on its reviewed revision.

## Approved design and boundaries

The ecology catalog has 56 fish, 24 named mushrooms and 32 other forage plants. The first shore offers salt and freshwater catches, mushrooms, wild oats, blackberries and sorrel at starter skill. The first voyage introduces a salt cove with its own fish, fungi and shore plants. The complete roster records the stable species ID, habitat routes, rarity and actual use. Ordinary fish, food, bait, dyes, saleable produce and workshop supplies share the existing item and reward paths. Survey opportunities require a measured economic limit, including the old daily treasure budget.

Households retain existing guide purchases and can buy any of the three guides for five carried gold. A free leaf opens when the player taps the real dock cat. A rare page identifies its species, illustration and habitat lead while keeping personal sighting and location empty until confirmed. The optional character-owned rod uses a dedicated tool slot and preserves the combat loadout. An earlier resolved pier cast can complete the fishing exercise. An actual landed fish is necessary for personal fish discovery.

The approved boat survey found a connected sea and a public shore approach from every ordinary town entrance. The first Tallyport skerry is proposed near (232,931). Final placement depends on a clear pier sightline, navigable hull clearance, a dry boarding face and a reachable species encounter. Eight local trips and meaningful remote routes require verification in the built game. The plans cover a second berth and distinguish full docks from failed purchases so neither costs the player gold.

Liberty Cap and Wavy Cap have fictional study effects. The short XP contribution shares the existing study ceiling. The lasting option spends a bound specimen once, requires the established mastery qualifications plus a personal rare-fish landing and SQL study, and unlocks the first Fishing mastery tier only. A failed or ineligible attempt preserves the specimen. Confirm duration, rounding, stacking, persistence and reward value against the actual progression economy.

Five owners planned against `24aa71f5`. The integrated source also carries the separately verified Marigold correction and its closeout at `8942f3e3`.

## Local acceptance

A new character used ordinary movement, dialogue and SQL to complete Tamsin’s arrival, Odalys’s first lesson and Reid’s four jobs. The player retained the oat seed, sold three bundles to the baker for six household gold, watered row 2 without buying land, and kept one new bottle after a failed brew and a successful retry. A pier cast made before selecting Fishing counted. Reopening the same character on `c6952aad` preserved all four completions, the damp row, the rod and the fish record. The revised workshop question uses supplied Salt Crystal and the recipe table. Its focused phone and desktop checks are separate from the original playthrough.

All 56 fish, 24 mushrooms and 32 other harvestables had a reachable habitat in the generated-world audit. Actual casts at starter skill produced distinct harbor, lake and skerry catches. All 73 existing fishing sites retained a legal bank and their quota. Each of eight boat sellers had at least two berths and a navigable local voyage. A skiff sailed 387 tiles from Haverly to Brackwater while a second stayed behind. Both markers, positions, waypoint actions and boarding identity survived reload. A separate first voyage verified four charged casts, personal discoveries, landing and reboarding.

The approved portrait and illustrated guides were reviewed in actual dialogue and book screens on 390×720 Chromium and desktop. A prepared rare-page drop exercised looting, reading and reload. A prepared level-55 character completed the Wavy Cap study after landing a qualifying fish and could use the ordinary next mastery scroll afterward. Phone coverage used browser emulation.

## Central Lake continuity gate

The verified live comparison is `66fdd516`. Preserve the arrival with Tamsin, Odalys’s first SQL lesson, then Reid’s optional nursery introduction. Reid offers four independently resumable lessons and the free illustrated Dock Cat entry. The baker, Tamsin, the nursery keeper and the Harbour Workshop remain the appropriate specialists. Use a legal wild-oats patch outside Tallyport and test a safe beginner walk out and back. The supplied teaching bed remains an intentional town service with the existing paid job and unpaid practice rules.

A new fisher gets a free starter rod and hand-tied rig. The pier lesson needs no owned boat, purchase or Fishing rank. A held preview leaves the cast allowance and both lesson cursors alone. A paid cast at the actual pier counts for Reid, including an earlier qualifying cast. Its settled result advances Tamsin’s active pier step even if nothing bites or the fish escapes. Only a landing can record a personal fish discovery and qualify for ordinary rewards. Capacity and cargo outcomes must follow the final landing rules. The optional SQL practice and salvage menu remains available under its own heading. Fishing Waters gives the current minimum Fishing rank and uses highlighted patches for actual catch requirements.

Pending before the joint Central Lake and Developer Mode release are Casey’s final dialogue handoff and a fresh phone and desktop walkthrough on the integrated source. Include the outdoor-placement rules, the working boat, cargo and capacity, and the final loot and landing path together. Exercise skipping and returning, earlier pier credit, hold versus paid cast, miss, escape and keep, and all four lesson reviews after reload. Record exact source and build receipts with the coordinator.

## Review and release gates

1. Approve each source-grounded plan and reconcile species identifiers, encounter triggers, boat/shore queries, item awards, art needs and save ownership here. Record concrete species counts and per-region, habitat, rarity and use catalogs separately for fish, mushrooms and other forage. Verify every regional hint has a reachable target.
2. Review early actual game evidence for Reid’s introduction, a guide/report transition, a real catch, and docking on each shoreline type. Audit distinct use of rare pages, XP stacking, caps and skill study. Check map marker identity across at least two boats and multiple shores.
3. Play from a fresh character through arrival, Odalys, Reid, the cat and all four optional lessons. Exercise skipping and returning, previous casts, crafting retries, refusal without a rod, guides before and after purchase, reports becoming confirmed, repeated observations, regional hints and all mushroom reward paths. Use separate older saves and characters to check compatibility.
4. Prove all eight sellers and routes from ordinary controls, board fishing, walk away, use the correct map marker and reboard, change character, save and reload. Inspect the new portrait, maps, journals, shore transitions and movement on a 390×720 phone and desktop. Record emulation and physical-device limits.
5. Integrate the accepted source commits once. Run the selected full exact-commit CI, check the public game and its receipt, record the published source and HTML hash in release history, and close the plan only after hosted verification.
