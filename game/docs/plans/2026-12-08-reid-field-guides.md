# Reid Wagner’s field guides

The illustrated books, sealed pages and personal discoveries are integrated locally. The [coordinated project plan](2026-12-08-reid-outdoor-exploration.md) tracks acceptance and publication.

## Books and evidence

Before this update, the farm shop charged 40 household gold for Herbalist’s Atlas and 60 for Field Guide to Creatures. The new shop sells those books and Fishing Waters for five carried gold each. Existing household entitlements carry forward. The shop, Bag and detail links use the same book and species IDs. Characters can accumulate encounter records before buying the guide.

Reid points to the Dock Cat at the quay. Tapping the animal opens the illustrated page without a book, payment, food or stall. The bookseller can record a lead. Personally seeing the real cat confirms it, including when the player reaches it before speaking to Reid.

[CharacterWorlds](../../src/character_worlds.js) clones each character slot within its world. Store an additive fieldJournal there and retain the v10 envelope. Keep farm.books at household scope. Farm.discoveries proves a household tame only. S.fishlog is character-specific and keyed by display name: migrate known names once before the first new landing, retaining historical counts with unknown position. Preserve unknown keys and all unrelated fields. Give each of Content.FISH’s 32 species a permanent ID and explicit legacy alias. Preserve canonical farm animal and crop IDs even when copy changes.

## Public interfaces and ownership

Propose FieldJournal.record(slot,event), returning changed and firstConfirmation. Bind the producer to the current world and character, then validate its book, species, kind (report, seen, landed), source, generation and optional map space, region, position and site ID. A report is idempotent by specialist/clue and never paints personal heat. Seen accepts actual animals/plants; landed accepts named fish. FieldJournal.page(slot,book,species) supplies status, rarity, hints, personal counts, historical totals and observed cells. FieldJournal.hints(region,availableSites) supplies specialist copy. View open(book,species?) rechecks ownership on every route. Lessons read firstConfirmation and own their existing reward guard. The journal awards no XP, goods, skill or quest credit.

[FarmField.populate](../../src/farm_field.js) creates offscreen patches and roaming sightings. Emit when an eligible entity first enters actual unobstructed onscreen sight during play, including initial arrival. Cache the current visible set and persist the greatest observed life per independent reusable spawn slot. Existing farm patches supply farmKey/life and animals species/life. Multiple simultaneous ecology actors require separate source slots. Suppress repeat frames, re-entry, reload, harvest, tame, item grants and stale callbacks. A new life counts, including in a previously visited cell.

In [fiRun](../../src/game.js), instrument the committed named species sp. The broader caught flag includes treasure, and the ordinary-food branch misses good and collector-sold rare fish. Use fid/day/cast ordinal for shore deduplication, with the write in the catch save. Boats supply a durable resolved landing ID, species and projected position through the same hook. Coordinate stable water site IDs, monotone landing counters and projection with boats before implementation. Choosing a rod, reading a page, opening a cast, or receiving fish as loot never records a landing.

Keep sparse bounded cell counts per species and map space. Overlay personal count intensity and numbers on the illustrated map, with a legend and equivalent text list. Reported range uses a distinct mark. Show rarity, food, habitat or cast advice; rare reports show the species illustration, rarity and search lead. A firsthand record updates the status and map. Agree species illustration IDs and coordinate extents with the art owner; Casey reviews new images and paid runs.

Own new game/src/field_journal.js and field_guide_view.js, guide portions of farm_screen.js, guide rule/UI tests and this plan. Request coordinator assignment of narrow integration sections in game.js, scene_b.js, style.css, build order and gameplay reference/decision log. Ecology owns placements, boats own catch resolution, lessons own Reid dialogue, and art owns approved assets.

## Specialist subjects

Offer one short line at a time. Fill location and direction from actual reachable sites in the active map. Validate habitat against the integrated ecology placements. Use current animal/food and crop pairings and the live regional fishing table.

| Town | Animal, habitat and food | Harvestable lead | Fishing-water lead |
| --- | --- | --- | --- |
| Tallyport | Dock Cat, quay, small fish | Oats on open verges | Cast near the guided pier for Harbor Sprat |
| Brackwater | River Otter, shallow bends, Marsh Pike | Dusk clover on wet banks | Cast beyond the bank at Fishing 20 for Marsh Pike |
| Haverly | Hill ram, grassy slopes, Hill carrot | Hill carrot on open slopes | Near-bank cast for Stream Dace |
| Four Fords | Pack pony, fields, oats | Oats in meadows | Near-bank cast for Ferry Bream |
| Cinderwick | Mouflon, terraces, Ember pear | Ember pear on dry terraces | Near-bank cast for Ash Loach |
| Kell | Olm, limestone shallows, fish | Silverthorn on cavern margins | Near-bank cast for Blind Cavefish |
| Highwatch | Snow elk, snowy clearings, Frost barley | Frost barley in clearings | Beyond the bank at Fishing 20 for Frost Salmon |
| Aldermoot | White Pigeon, cobbled lanes, oats | Oats on open verges | Beyond the bank at Fishing 45 for The Footnote |

## Milestones and acceptance

1. Confirm the lane contracts with coordinator. Check fresh and legacy v10, two characters in two worlds, slot replacement, reload and portable import/export, pre-owned books, old fish names and preservation of unrelated fields. Check 0/4/5 gold, stale purchases, free leaf and diet links with missing ownership.
2. Wire sightings and landings through normal play. Verify all eight hint sets against actual spawn/water eligibility. Exercise failed/empty casts, junk, treasure, collector purchase, repeated reports and event grants. Compare seeded SQL outcomes, profession progress, XP, goods and skill to the baseline.
3. Show a reported animal upgraded by sight and a reported fish upgraded by landing. Verify a visible unharvested plant also confirms. Capture before/after maps at 390×720 and 1280×800: two distinct encounters in one cell and one in another produce counts 2 and 1 after reload. Open captures and inspect legend, controls, rare page and keyboard/back behavior. Retain existing 320px layout coverage. Verify integrated boat and lesson routes.
4. Run actual scope selection (npm run verify -- --defer-ui), selected farm, playability and guide browser suites, save compatibility and git diff --check. Record device limits. Integrated runtime, art review and release checks remain pending.

## Development checkpoint

Fishing clues match chart targets to a species’ roster grounds through the classification used for cast settlement. A named shore contact requires a reachable casting step. Boat targets require a public berth and a fishable tile in the connected sailing area. Porbeagle and Lantern Halibut reports use eligible offshore grounds. Mid water at Fishing 45 can yield a rare fish even when the deep-channel cast can return treasure. Report directions are transient. Personal heat takes its position only from an actual landing or sighting.

A character save uses one global landing sequence and one watermark per reusable visible spawn. The current bound is 146 watermarks across the landing sequence, Dock Cat, farm animal catalog, 48 wild crop slots and at most four ecology slots across each of 15 grounds. The catch adapter snapshots historical totals before its first new catch.

Focused journal and v10 checks cover replay, 3,000 earlier catches and sightings, partial v1 data, character and world boundaries, and historical counts without locations. The earlier desktop farm flow passed. The local full scope command stopped at the packed-art check because the sparse lane lacks art tools. Integrated fishing, reachable-route verification and browser captures remain pending.

The species illustration is resolved by its canonical catalog key in both report and confirmed states. The entry shows status and its plate before the map. The art audit resolves all 112 ecology plates to existing unique files and all 36 guide creatures to reviewed art or released sprites.

A normal regional surface battle has a 3% chance to leave one sealed field page for its region. Pick it up from the corpse and read it from the Bag. Reading a page opens the species illustration and habitat report even without the full book. The eight rewards cover wildlife, fish and forage. The report has zero personal observations until a real sighting or catch.

In a local source preview using the QA mirror’s assets, Chromium passed the battle, sealed page pickup, Bag reading, and reload flow on desktop and phone. The 390×720 free Dock Cat journey also passed. A Harbor Sprat plate decoded at 352×352 and displayed at 160 CSS pixels in its phone guide. Each town’s main fishing lead resolved to a reachable named shore contact. Opened captures confirmed the status and plate appear above the map. The preview used development positioning and seeded combat rolls. On combined build c6952aaddb267069d6ed6a5c77261465c967e204, Chromium passed sealed loot and the free Dock Cat journey on desktop and at 390×720. In the phone UI a player bought Fishing Waters, recorded Harbor Sprat, equipped a rod and landed two named catches at the pier through the normal SQL Cast control. The same plate appeared before and after confirmation. The personal map counted two landings at the recorded water location and retained both after reload. Positioning and bite rolls were prepared for reproducibility.

That build exposed a missing Cinderwick fishing clue. The follow-up resolves chart candidates using the same regional-water and quota rules as casting. A browser rerun substituting only those guide functions confirmed all eight shore leads, including Ash Loach at f5-4, and the two optional offshore leads. The Cinderwick follow-up still needs a shared build receipt. Boat fishing itself was outside this proof.

The dedicated field booksellers use reachable public tiles with three legal approaches when space permits. This keeps the Tallyport board clear of Tinker and corrects a shared tile with Herder in Cinderwick. The market entry stays available. A 390×720 Chromium check applied the placement change to the verified c6952aadd runtime and opened the eight dedicated sellers and the Tallyport market route with touch input. Test positioning placed the character on public approach tiles.
