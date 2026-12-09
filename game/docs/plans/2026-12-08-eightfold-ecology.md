# Ecology and discovery on the eightfold world

**Status.** Implementation on the local expanded-world checkpoint `0d418b76286764a2a62bbcf65a6e338e72a26595`. Coordinated publication and the combined replay are pending.

## Rules

- World geometry supplies water profiles and actual reachable shore and hull positions. Use the named Kell and Haverly inflows, Four Fords outlet, the Tallyport river and brackish mouth, distinct wilderness pool IDs and the existing coast and offshore site keys.
- The 66 timed fish use the existing catalog, tackle, legal depth and time windows. Plant and fungus IDs, yields, household ownership and the once-per-life record are kept. Wild nodes stay outside finished town ground and require a real walking approach or a reachable landing.
- Timed field leads show a reachable compatible water profile, travelling mode and any required specialist rig. A report adds no personal heat. The current map displays observations from the expanded grid. The guide retains earlier sightings and catches in their original heat bins under an earlier-map panel. Older catch totals with unknown coordinates remain location-free.
- Existing named farm slots drive migration by their saved region or ecology route. Preserve live patch IDs, cooldown times, harvest inventory, tamed animals and outstanding attempts.
- The guides reuse approved plates and the available Bellwater Tench cutout. The seven approved offshore plates are supplied by the art lane. Atlantic Sailfish and Yellowfin Tuna still need species illustrations.

## Checks

Run the focused core suite and `node test/eightfold-ecology.cjs http://localhost:<port> <receipt.json>` from the game checkout against the combined visual fixture. The geometry scan proves real candidate draws for 66 fish and exterior coverage for 24 fungi and 32 other harvestables. Native control replays exercise the Tallyport coast and Brackwater Freshwater Pocket, catches, repeated heat, v10 repair and Reid's route on the expanded map.

## Shared changes

Ecology owns the water-profile classification hunks in `geography.js`, `boat_routes.js` and the outlet tag in `scene_world.js`. Navigation geometry and vessel handling stay with the world and boat owners. Guide changes are limited to `field_journal.js`, `field_guide_view.js`, the field report formatter in `game.js`, and guidance and raster sampling in `scene_b.js`. The farm coordinate migration uses `world_expansion_save.js`. The exact world and fishing owner’s branches should be combined before selecting the full gate.

## Checkpoint evidence

The generated 2,176 × 3,264 surface provided 74 legal profile combinations, actual candidate draws for all 66 fish, both slots on each named forage ground, eight legacy crop habitats, and a reachable match for every fishing lead. The native coast and Freshwater Pocket catch journey passed at 390×720 and 1280×800. The focused core group passed 108 tests. Six expanded geography and boat fixture failures reproduced on the untouched world checkpoint. The combined release gate still applies.
