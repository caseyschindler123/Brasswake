# Professions and household work

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#work-and-farming) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

The calendar can advance while a job stays paused. Require the actual work and a valid owner for each paid stage. Use [fishing](fishing.md) for water access and catches, [inventory](inventory.md) for kit custody and [SQL mastery](sql-mastery.md) for automatic checks.

**Code**  [career_contracts.js](../../src/economy/career_contracts.js) · [rural_careers.js](../../src/rural_careers.js) · [profession_work.js](../../src/profession_work.js) · [farm.js](../../src/farm.js) · [farm_field.js](../../src/farm_field.js) · [field_journal.js](../../src/field_journal.js)

**Checks**  [livelihood.test.cjs](../../qa/rules/livelihood.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [playfeedback.test.cjs](../../qa/rules/playfeedback.test.cjs) · [workday.cjs](../../qa/journey/workday.cjs)

## Orders and wages

**Pay and progression.** Employer work starts with supplied materials. Inspect the required activity, goods and stages before accepting. Correct work pays the current stage once. A failed save preserves the unpaid stage. The advancement rules include earned cap tomes and scrolls through rank 120 for Farming, Foraging and Taming. The combined skill budget remains 700.

**Deliveries.** An order for your own goods shows how much of the payment covers materials and delivery. Take off equipment before handing it over. Making the item awards XP. The buyer pays for it once and credits a qualifying completed contract toward the next cap. Changing to supplied work releases the delivery allowance and keeps wages already earned.

**Wild harvests.** A local preserver or herbal buyer can pay for recent work. Keep a sample from the harvest. Each buyer accepts up to three lots per 12 minutes of field time. Bought stock alone cannot establish a harvest. Independent work earns both a sample payment and a survey fee. During a town order or nursery shift the wage covers fieldwork, so a separate find earns sample value only. The terms follow the sample even after you finish or cancel the job. A specimen pledged to an order cannot also earn an appraisal.

**Nursery jobs.** Take one apprentice shift or one town order at a time. A shift pays 25 gold for verified local work. The person who accepted it must do the walking. Town orders keep their rank-based terms. If an older save has several open jobs, finish the town order first, then the earlier nursery job.

### Professional work

Follow the [SQL question guide](sql-mastery.md#writing-a-sql-question) for profession assignments. Spell out missing values, required columns and which records to match. When the lesson tests table aliases, ask for a short name for each table. Keep the example query in the guided lesson.

**Business practice.** A recipe, field, animal or job determines access and difficulty. Practice uses independent company records, including Northline staging feeds. The same answer quality has the same effect regardless of the returned rows. A job spends its own materials and awards its own results. See [work benefits](sql-mastery.md#work-and-noncombat-checks).

The workbench displays the [business question](../04_WRITING_STYLE.md#instructions-and-sql) independently of its commission. Name the relevant source, requested columns, units, thresholds and ordering in the task itself. Keep job instructions with the order. Identify practice writes before the player runs them. Check both dispatch and receipt feeds through all six variants in the [SQL checks](../../qa/rules/sql.test.cjs).

**Crafting and paid work.** Review the base success chance with correct SQL, inputs and failure costs before crafting. Paid work shows the active stage after acceptance. The movement requirement counts time spent travelling. Leaving a menu open cannot complete a shift.

Workbench Carpentry crafts storage chests (6 regional materials, difficulty 25), feather beds (12, difficulty 45) and study shelves (8, difficulty 35). Inscription crafts prepared spell scrolls (3, difficulty 30). Regional work adds five difficulty per later region, capped at 95. Success consumes full materials and creates the furnishing/scroll; spoiled work consumes half rounded up. Install furniture through the actual owned-house panel. Chests add ten storage slots up to five crafted expansions; beds use the existing well-rested effect; shelves grant the study XP bonus for ten minutes and can be used again after it expires. Existing paid house upgrades remain available.

### Household farming, foraging and taming

A Field Satchel can hold a mixed harvest beyond 100 units. Its [weight allowance](inventory.md#item-weight) covers the total carried stock. A high-yield harvest that could slow movement asks you to choose again within ten seconds. Leave it alone to keep the plot intact. A batch counts the combined sample and seed projection. Storage chests and animal cargo retain their own rules.

A world household starts with an empty farm wallet. At an owned home, move gold explicitly between the household and a character’s carried cash or bank. The wallet pays for tilling, growing supplies, wages, market rent and stable stalls. The baker and farm stands pay into that balance. Each world has independent household property, books and operating time.

From the household farm at an owned home, choose a clear countryside square. Tilling a new square costs 100 gold once from the farm wallet. Previously bought plots retain their preparation, and a previously registered rough or clear plot can finish preparation without the new fee. Adjacent squares show aligned diagonal rows. Crops and watered ground show where the work was done. Oat seed costs 3, and planting takes one seed and 1 gold. Water new crops and weed them halfway. Overdue care pauses growth. A ripe crop waits for its SQL harvest. A paid farmhand tends two assigned plots for 12 gold per active workday. At Farming 30, tend adjoining plots together. At 60, a 40-gold furrow waters two plots.

**Nursery stock.** After a personal harvest and the required Farming level, one replacement seed per crop per household workday is available from the local nursery. Pay household gold. Brackwater has dusk clover at Farming 15 for 8 gold, Haverly hill carrot at 30 for 6, Cinderwick ember pear at 45 for 12, Kell silverthorn at 75 for 24 and Highwatch frost barley at 60 for 14. Duskflower and glassbell remain discoveries. The Farm Supplier keeps oat seed and the field and taming kit services. Tool Merchants and Apothecaries share brewing kit ownership.

Check [regional weather](../world/calendar.md#regional-weather) at each saved plot even when its owner travels. For owned ground, apply the plot’s cell offset to the estate origin. A rental uses its town nursery. Sowing, frost dormancy, growth and wet soil use that same location. Rain of intensity 0.25 or higher can meet a watering chore during active farm time. Sleep still grants no labor.

An active workday is 12 minutes of eligible visible play in the household. SQL, menus, character selection and closed sessions pause it. The baker buys five oat bundles per workday at 2 gold each. Eight towns offer individual stalls for 8 gold per paid interval. Sellers carry their own stock, set per-unit prices and recover unsold stock in person. Local reference rates and the 80-gold town spending limit govern sales. An unpaid stand retains its goods for recovery.

A successful SQL harvest yields seeds and a sample from farm crops. Foraging yields seeds and samples from wild crops or a specimen from other wild plants and fungi. Wild plants, mushrooms and gatherable materials are found on reachable ground outside town streets, yards and harbour districts. A foraging patch replenishes after six active minutes. The nursery and player plots use their supplied or cultivated crops. A submitted harvest or foraging query consumes the plant even if it fails. Silverthorn and glassbell can inflict lethal poison on failure. Previews show the damage and probability. Creature seeds are linked to actual species. Brackwater's Fen Toad carries dusk clover, the Dusk Moth carries duskflower, and Highwatch's Ice Wisp carries glassbell. All three farm skills use the character’s current skill budget. The town nursery offers supplied exercises, with two successful jobs per profession per household workday.

The Hoe tills and plants through field taps on eligible plots. At the farmhouse, one SQL answer settles a selected group of ready crops from the same Circle. Each crop retains its own result and receipt. A Shepherd’s crook starts eligible taming with the appropriate bait, skill and stall requirements. The card room offers single-zero roulette and standard blackjack. Separate SQL practice does not use a live wager.

## Learning with Reid

After the monastery, meet Reid Wagner in the Tallyport square. He follows the player during each lesson. Any one success unlocks Tamsin’s farewell. The remaining choices stay available. When all six are complete, say goodbye to Reid to start his travels. Earlier graduates stay on the road.

Choose a lesson to pin the destination and collect a missing kit once. Open the Bag, select the kit and equip the indicated tool. Existing selections count. The container is blessed. Recover missing contents or withdraw a banked kit before returning. A pause clears the escort and restores the earlier pin unless the player has since changed it. Select the same lesson again to continue. The character keeps items, completed receipts, the planted crop and the cat’s trust across interruptions. A paid wild animal attempt and the Dock Cat’s practice record remain separate.

| Activity | Kit and actual completion |
| --- | --- |
| Fishing | Choose a pole and lure in the Tackle Box. At the end of the pier tap green water and set the hook. The first marker holds at the centre. A private Harbor Sprat avoids daily stock and lure loss. Only the character’s confirmed pier landing counts. See [fishing](fishing.md). |
| Foraging | Use the Field Satchel. Gather wild oats on the verge beyond the gate. A successful SQL harvest gives seed and bundles. The practice patch remains available on failure. The market quiz is retired. A saved successful harvest counts. |
| Farming | Use the Field Satchel and hoe at the nursery. Plant the supplied oat seed in Row 2, then water the planted row through the care sheet and SQL exercise. The nursery covers seed and planting cost. The introduction explains weeding halfway to harvest. Permanent plots use the property rules above. |
| Alchemy | Equip the mortar in the Alchemist’s Case. At the Harbour Workshop choose the supplied Healing Potion recipe. A correct query gives one potion. The Bag and Alchemist’s Case show the same stack. |
| Crafting | Equip the hammer in the Artisan’s Toolbox. Build a storage chest from the supplied recipe in Equipment at the same workbench. The ordinary carpentry reward goes to the character’s fittings. Smithing uses the same kit. Inscription and paid careers remain in the existing workshops and profession curriculum. |
| Taming | Equip the crook. Read the Dock Cat’s free entry in the Tamer’s Kit. On the quay use the supplied fish and SQL to build trust, using Soothe to recover Patience. The cat stays on the quay. Wild companions need their own stall. |

**Development rule.** Extend [ReidLessons](../../src/learning/reid_lessons.js) and the real activity together. Reuse the registered kit, recipe, nursery and taming controls. Select one visible next action from current ownership, tool selection and receipts. Never pay for previewing a menu. Preserve old completion, revalidate the active character and world at settlement and test a stale or failed submission. The supplied workshop variants use the normal recipe and reward, require correct SQL and cost no personal materials. They do not change ordinary success rolls or mastery. Exercise [real kit actions](../../qa/journey/walk-ashore.cjs) and [receipt boundaries](../../qa/rules/livelihood.test.cjs) after any change.

## Field guides and discovery

**Field guides.** The Tamer’s Kit includes the Field Guide to Creatures, the Field Satchel includes the Herbalist’s Atlas and the Tackle Box includes Fishing Waters. This applies to existing kits too. Open the illustrated book inside the kit. The Dock Cat keeps her introductory entry.

**Reading.** Discovered lists personal observations, identified specimens and reports. Only personal observations count toward the discovery total. Show all adds faint unknowns. Search or turn a spread to find an entry. Tap its sketch for the main facts and personal counts. View map sits on the page below the counts. The range map also holds detailed reports and earlier sightings. Turn to adjacent known entries or go Back to the same search and spread.

**Loose pages.** Regional Booksellers rotate a researched page for each guide each market day. A page costs 100 carried gold and requires the corresponding kit. Pages already known, carried, bound or awaiting recovery cannot be bought again. Drag a loose page onto its book in the kit or choose Add to Book. Binding grants a report without counting a personal encounter. Bound pages survive death.

Ask traveling fishers, foragers and tamers for local news. A saved lead gives a short overhead notice and a field note. Repeating it grants no extra credit. Use View map on the species page for its [personal map layer](../world/movement.md#habitat-layers) and independent personal markers. Reports can narrow an estimate. Only observations create personal markers. Sightings are white and landings, harvests and tames are green. Select a cluster to see individual events and dates and set a waypoint. Older counts without exact coordinates stay unplaced. Return to the same species with Back.

**Birdwatching.** Open Map layers, expand Birds and choose Birdwatching. This reader uses the same species search, spreads, page turns and View map action as the three kit guides. It needs no kit, purchase or loose pages. Listen plays a recorded call through Effects. A character's hearing history stays separate from visual sightings, taming and combat. See [birds and weather](audio.md#birds-and-weather) for recording rules.

**Kell.** The [Crystal Archive](../TOWN_DESIGN.md#kell-and-the-crystal-archive) keeps its crystal trade. Nell Vesper identifies mushrooms on the terrace at any hour. You keep the specimen. Visit the east court in the evening to meet the residents. The town and its neighboring groves concentrate several visionary species that also grow elsewhere. An optional vision can highlight nearby forage or animal traces. A character can have only one active effect. Reading a guide or sharing an account does not award mastery.

Duskflower petals dye clothing violet. Glassbell flowers reveal nearby tracks for 90 active seconds or feed a glasshorn. Silverthorn resin protects one piece from the next death for up to 12 active minutes.

## Stalls and taming

Place each new 2×3 stable stall on suitable open countryside for 400 gold plus necessary clearance. Previously paid capacity remains available alongside physical stalls. Each space holds one animal. Animals assigned to physical stalls appear inside their pens. A ridden mount keeps its space reserved. A companion at home can move to another vacant physical stall.

Approach a wild animal with the required Taming skill, its preferred food and a free stall. The first submitted Tame answer spends one offering and reserves the stall. Graded SQL fills Tamed while each attempt spends Patience. Soothe spends an additional serving of the preferred food to restore Patience. Reach 100% Tamed to stable the animal. If Patience reaches zero first, the animal retreats and frees the reservation. A paid attempt resumes with its original owner and progress. Riding keeps the stall reserved. Named release frees it and preserves discovery.

**Historical migration.** The December 3 estate release records the one-time removal of pre-estate lots, cultivation, stalls, obsolete deeds and unfinished taming offers. Portable goods, household gold, guides and separate riding horses carried forward.

## Saved work and reservations

Keep [crop checkpoint recovery](saves.md#write-protection) limited to fields that can change. Current progression grants no practice at maturity. Reject abandonment if the selected home no longer belongs to the active world’s list.

Legacy household guide purchases remain in the world farm. New guide access follows the carried kit and requires no purchase flag. `FieldJournal` stores character notes, encounters, older area totals and page state. `FieldTravelers` selects local reports and rare reunions using a character and day key. Scene habitat checks and the cartography view supply the range and personal layers without granting exploration. `ReidLessons` owns lesson completion and departure. The kit navigation session is transient and checked against the current actor and world on return.

The profession build stores an optional version-1 `world.farm` record. It owns household gold and elapsed active time, parcels keyed by stable home and local cell, worker pay intervals, town leases and listings, field generations, seed counters, books, reservations and stable occupants. `Farm` and `FarmField` own rule transitions. `FarmScreen` validates UI sessions. Scene derives live interaction targets from those records through HOST. `S.farmGoods`, skills and temporary gear effects belong to the character. New farm data requires a reader that understands `world.farm`. A registered farm square is the durable proof of a paid or grandfathered claim. First till records the household debit and registered plot identity together. On load physical registered stall IDs determine physical capacity and the optional `legacyCapacity` field carries the earlier paid abstract spaces. Current normalization clamps aggregate capacity to these sources and preserves occupants and valid reservations.

Regional taming stores a versioned paid-attempt payload inside each relevant sighting. A sighting life and attempt generation identify the encounter. A monotonic revision guards the next answer, Soothe, and leaving. The first answered turn saves the serving and stall reservation together. The stored turn, bars and plate restore with the same owner.

## Taming settlement

At 100 Tamed and zero Patience together, taming wins. In a paid field attempt, Soothe spends one serving to restore up to 30 Patience without advancing the turn or awarding skill. A spook or confirmed abandonment releases the reservation for a two-active-minute retreat.

## Decision log

- 2027-01-01. Replace collection counters with weight and review a heavy harvest before submitting the work.

- 2027-01-01. Share the personal map camera with the guide readers. Keep recorded observations and manual waypoint selection independent of saved habitat pins. Reuse the reader for Birdwatching without adding a profession or a sale.

- 2027-01-01. Move Reid to the square, separate crafting from alchemy, and guide six optional activities through the live Bag and activity menus.
- 2027-01-01. Keep the full illustration, compact facts, records and View map together on the open guide. An identification before the first sighting shows Nell’s note directly without revealing a sealed range. The companion chart holds extended observations.

- 2027-01-01. Include field guides in existing and new kits, share the tome layout and sell individual reports as bindable pages.

- 2026-12-31. Avoid cloning a whole carer at maturity and guard stale estate references.

- 2026-12-31. Describe missing data and practice table constraints in plain language. Keep the assigned technique, fixtures and independent grading intact.

- 2026-12-29. Remove repeated work-order instructions, name the relevant staging feed and match the shipping label to the expected update.

- 2026-12-28. Planned for Northline. Keep the entire profession catalog independent of SQL subject matter, including gathering, taming and tutorials.

- 2026-12-27. Gate planned replacement seed by personal harvest and shared workday. Keep garden jobs and teaching beds available.

- 2026-12-28. Plot weather uses the estate origin and saved local cell for both field taps and household actions. Keep the legacy plot origin and the nursery rental position.

- 2026-12-27. Record simultaneous taming outcomes and field reservations.

- 2026-12-27. Review household work, personal orders and their distinct spending rules alongside saved reservations. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
