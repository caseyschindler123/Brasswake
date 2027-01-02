# Fishing, tackle and catches

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#fishing-and-tackle) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A cast reserves its outcome. Check the existing cast before spending tackle or paying for a find so an interruption cannot award the same catch twice. See [movement](../world/movement.md) for boats and [professions](professions.md) for field guides.

**Code**  [fishing_cast.js](../../src/fishing_cast.js) · [fishing_supply.js](../../src/fishing_supply.js) · [boat_cargo.js](../../src/boat_cargo.js) · [menu_activity_fishing.js](../../src/menu_activity_fishing.js)

**Checks**  [travel.test.cjs](../../qa/rules/travel.test.cjs) · [livelihood.test.cjs](../../qa/rules/livelihood.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [shore.cjs](../../qa/journey/shore.cjs)

### Rod equipment and casting range

Equip the starter fishing rod in the Bag’s Weapon slot. The actor carries it through ordinary interiors. Outdoors, a pale green arc shows the five-tile casting boundary on water and follows the player smoothly. Active green patches stay on their water through player turns and shoreline bends, including spots that need a different casting stance. A cast requires a clear lane and an available portion. A distant cast reports “Out of casting range.” A new hook sweeps for 1.5 seconds after the five-second wait, and a landed catch reels for 1.5 seconds.

**Fishing in shallow water.** Walk into the shallows on foot and stop with the water around your knees. Equip a rod and aim at a fishing spot within the usual shore range. You can set the hook and reel in from there. Once you start swimming, return to shallow water or the bank to cast again.

**Map guidance.** In revised worlds look for your town’s fishing bank on the personal map. Follow the route there, then check for green water and inspect the patch. The eight bank markers guide players to dry ground. The survey checks 73 existing approaches separately. Green patches appear only where the current tackle, water and stock allow a cast. Offshore landmarks lead to more distant sailing destinations as you explore. These are waypoint destinations without fast travel.

**Shoreline fishing.** The line can cross bare shallows to reach a deeper run. The landing tile determines fishing suitability. Look for a green patch beyond the beach wash, beside a reed bed, or along the deeper edge of submerged gravel. Thin wash and surveyed rapid crests are excluded. Revised surveys allow [seven sheltered side pockets](../world/living-channels.md) on otherwise closed streams. See [island access](../world/living-islands.md) and [fishing discoveries](living-fisheries.md). A shallow reed or rocky margin needs adjacent open refuge. Small vegetated ponds and distinct pools at the ends of streams can shelter fish in their own connected pockets. Ice holes keep their existing casting rules.

The [casting checks](../../src/boat_routes.js) use the same surveyed bed as movement. Wading depths count as shallow fishing water. A swimming edge counts as middle water. The deepest band still needs a suitable deep fishing habitat. The [patch builder](../../src/fishing_cast.js) checks the resulting eligibility for each water tile before grouping the highlights. [Station fitting](../../src/scene_cartography.js) preserves a usable dry approach and tries moving the float within range on the same body and reach before searching for another bank. Station IDs, allowance ownership, tackle checks and reserved outcomes stay attached to their original records.

A fishing pole includes the reel, line and bobber. Select a pole, a lure and optional bait. The pole occupies the weapon slot while equipped. Check its weight limit before casting. Read the actual water, shore or boat access, time and useful tackle. No depth selection is required. Starter, Angler’s and Master Angler’s boxes hold 10, 30 and 60 personal catches respectively. Boat cargo still uses weight. A full box lets the player release the new catch or exchange it for a carried catch. Either decision keeps one landing in the journal.

**Bringing a catch to town.** Land on a safe bank and leave the fish in the boat. Go to a fish market on foot and open Catch. Look for the vessel name next to the weight. The ordinary market price and buyer budget apply. The sale removes that exact catch from the stowed hold and credits the seller once. The hold revision and the reviewed terms must still match. A pending catch, packed order or charter load cannot use this shortcut. Unload a fish before eating it or packing it for an order.

New skiff rentals are retired. An existing [rental](../../src/boat_charters.js) can finish its remaining casts and return at the original pier. The owner takes a share only when you sell catches or finds from an older share-based charter.

## Timing and outcomes

**Landing SQL.** The catch sets the assessed Circle. Resolve the saved question ID against the local business catalog. Resume a compatible draft with its owner. An incompatible cast keeps its draft privately and receives a replacement at the same Circle. A resumed cast still has one landing settlement.

**SQL review.** After a graded landing or escape, tap the brief SQL prompt to see the solution. **Explain** opens the question and comparison used after a battle. Practice casts and waiting catches can show the same review with their results. Fishing omits combat power. Repairing a first execution error keeps the solution hidden. The review belongs to the current cast, character and world. Closing it leaves the catch, rewards and skill credit alone. [Paid casts](../../qa/journey/fishing-feedback.cjs) · [Practice](../../qa/journey/night.cjs)

New fishing casts use a silent 1,500 ms hook sweep. The sound library adds a quiet cast and a distinct sound for a catch or an empty line. The bite, hook and reel phases stay silent. The wait, reel and visual cues remain separate. A saved cast retains the exact window it reserved. The rig and water habitat determine which depths can yield fish. Catch stock opens from the Bag, and fishing reports show recorded species and weights. Named fishing stations continue to offer optional SQL practice and salvage. A passing school cannot interrupt a station lesson or its result. A live cast still requires the original patch.

- **Fishing:** equip a pole and lure in the Tackle Box. Tap green water from a reachable bank, pier or boat. The fishing spot determines the habitat. Coastal and offshore fish have different ranges. Tap Set the hook when the marker reaches the target. Higher Fishing skill opens rare fish and sunken finds. A landed named fish adds personal guide evidence.
  - **River fishing.** On the Kell, Haverly and Four Fords rivers, casts from the bank and a riverboat share the same allowance for that fishing ground. Each character has up to four casts per ground. One spent cast returns every six minutes of movement or live combat by that character. Sleeping, reading menus and playing another character leave that allowance unchanged. [Fishing supply rules](../../src/fishing_supply.js)
  - **Fishing finds.** A new timed cast reserves one optional find. A successfully kept, eligible fish can carry physical coins, supplies or equipment. The cast records Fishing rank at reservation. The higher of regional reward tier and the species SQL Circle sets the cap. Tiers 1–2 cap the table at rank 45, tiers 3–5 at 70, and tiers 6 or higher use the recorded rank up to 100. Equipment uses existing materials, enchantments and equip levels. Fishing rules · [Reward selector](../../src/fishing_rewards.js)

### Fishing schools and trophy catches

Work freshwater seams in the riverboat, shelf schools in a lugger or offshore boat, and bluewater trophy schools in the offshore boat. Hold a green patch to inspect its conditions. Each school uses the original local fishing allowance. A rare fish still needs its normal Fishing skill, depth, time and tackle. An ordinary timed catch earns a 15% quality premium at the species’ 90th weight percentile or 35% at the 99th. Only the higher premium applies. The reserved price follows the fish to the buyer, whose offer also depends on season and available funds.

## Supply and ownership

Kept catches use the Tackle Box’s [weight allowance](inventory.md#item-weight). Only poles and lure stacks have equipment slots. At the shore, **Catch waiting** shows the resulting load when keeping a catch would slow you. Keep it if you can still move, replace a kept fish or release the catch. A pending catch stays separate until the choice saves. The boat hold still uses physical weight. The counter can pay the personal bank directly.

**Counters.** Fishmongers sell prepared fish and open the catch market. Tackle Dealers open the existing rig counter. Retain pole, loan and supply eligibility and dock shortcuts. Prepared fish use separate food IDs so buying a meal cannot create a catch, record or charter payment.

- [Fishing supply](../../src/fishing_supply.js) tracks each character’s four casts per ground separately from the household’s two-minute water cell reservations. [Gameplay](../../src/game.js) advances both clocks during eligible movement or live combat. A ground recovers one cast per six active minutes for its owner. Seasonal fishing checks cover migration, switching characters and reopening a save.

## Two-handed cast

The painted [field movement](../character-assets/field-movement.md) places both palms on one rigid handle. The [rod and line](../../src/interface/fishing_view.js) follow the projected tip. Limit extra bend to the outer shaft. The line leaves on the marked release frame of the 1,150 ms motion. The float still lands at 1,070 ms. One-handed fallback art and reduced motion retain their own timing. These visual cues do not open the hook window, spend tackle or select a catch. Check the grips and payout in the [field rules](../../qa/rules/field-art.test.cjs).

## Cast and settlement checks

Reuse the hull pose for each coverage check within a survey. Read it again for direct input. A freeze or thaw must refresh distant fish, meal and casting masks even if the player stayed still. Check pursuit only while there is fishing activity or a result to display.

**Station fitting.** Recheck the original fishing ground on the completed map, including dry reachability and hull obstructions. Try a deeper cast from the same stance and body first. A small connected reed pocket or submerged shingle beside deeper water can keep a station local. A pair of deeper, vegetated wading tiles can shelter fish in a tiny pond. Bare isolated wash cannot. Keep the pier lesson on its own harbour approach. Refit the station only if a local option fails.

**Survey migration.** When an old paid cast needs a replacement stance, search the existing five-tile casting radius around its relocated target. Keep the dry-shore or original vessel checks. Preserve the reserved outcome and remaining cooldown. An unresolved paid cast must leave the original data intact.

Only the live on-foot caster can use a wading origin. Recheck the open shallows, distinct target, range and clear lane on cast. Chart, patch and migration checks still require their original dry footing.

A full hold leaves the paid cast pending on its original hull across reloads and boat changes. Block another cast until that choice is resolved. Check owner, world, boat, cast, cargo revision, catch or extra stage and exact selected entries before releasing or replacing cargo. A sale from a legacy share charter keeps its original contract even after return. Carry fractional quarters between sales, reject stale quotes and settle each sale once.

Compare integer milligrams. [FishingCatalog](../../src/fishing_catalog.js) rounds catch mass once to the species resolution. For ceilings up to 100 g, 2.5 kg, 50 kg and above, use 10, 1,000, 10,000 and 100,000 mg respectively. [FishingRecords](../../src/fishing_records.js) replaces a best only on a strictly heavier catch.

## Quiet water below rapids

Follow the current past the white water. A green patch can open along a quiet bank or in a narrow stream below the drop. Twenty-six of the surveyed pools have a bank approach. The remaining five require a riverboat inside the same basin as the float. A canoe can drift through a quiet basin when there is room, but cannot fish those five patches. Inspect a patch to read the pool name and any seasonal hint. A crest blocks casting from it or into it. Swimming, wading, a bridge, an ice hole or a different hull cannot substitute for an afloat position inside a gorge.

| Basin | Favored resident |
| --- | --- |
| Slate Narrows and White Stair | Snow Char |
| Split Tooth and Shale Chute | Fell Trout |
| Kell Gate | Furnace Trout |

[BoatRoutes](../../src/boat_routes.js) checks the hydrology at tile centers, the open line, the occupied hull and the landing water. The pool name separates patch shapes from the surrounding reach. Keep the usual 54 active seconds per 72-second cycle, shared two-by-two portions, ground allowances and existing discovery rules. An available bank does not promise a bite or continuous stock.

[FishingCatalog](../../src/fishing_catalog.js) applies one relative weight of 1.5 to the eligible favored species. Split Tooth and Kell Gate also give eligible ordinary band-two residents a weight of 1.15. The gorge size roll weights the top tenth of the species curve by 1.25 within the existing rig distribution. These weights change the mix of catches. They do not raise a species maximum or multiply the price. Survey, private and legendary encounters retain their rules. Reserve the result with the cast and settle it once.

## Decision log

- 2027-01-02. Keep the five gorge catches exclusive to the riverboat when canoe navigation reaches the same calm water.

- 2027-01-01. Use the existing [cast and patch](../../src/fishing_cast.js) rules for tail pools. Verify both ends of a gorge cast, cell depletion, resident weights and independent size effects with the [river fishing checks](../../qa/rules/river-fishing.test.cjs).
- 2027-01-01. Use physical weight for fishing records, hold capacity and sale quotes. Charge one fifth of excess boxed fish weight to the Bag.

- 2026-12-31. Plan a dry bank marker per town. Separate discovery and island patch boundaries while preserving ordinary patch identity and shared cell reservations.

- 2026-12-31. Share hull calculations within each survey and invalidate fishing geometry when ice changes.

- 2026-12-31. Use a landing-depth check for both green patches and live casts. Kept the five-tile range and a separate check for clear water between the angler and the float. A blanket shallow-water ban would remove the only available fishing in some small ponds and outlet reaches.

- 2026-12-31. Use battle-style SQL review after fishing settlement.

- 2026-12-29. Planned a two-handed cast with a straight grip through both palms. Kept tackle, selection, landing, bite and settlement rules.

- 2026-12-28. Planned for Northline. Keep fishing setup and verification tables out of a newly saved cast.

- 2026-12-27. Keep prepared fish outside the live catch market.

- 2026-12-27. Record wading, pending cargo, contract and mass checks.

- 2026-12-27. Track catch custody, ground supply and boat capacity separately when verifying a cast. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
