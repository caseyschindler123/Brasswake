# Wild forage outside towns

**Status.** Approved for the Central Lake integration on 2026-12-08. Implementation starts at `9a5685b88c605257581e914445f8ed1e143c0148` on the `8dd738fb` lineage. Publication and exact combined-source verification are pending.

## Placement

Use the finished settlement footprint in every surface region. It combines the authored city bounds with the occupied civic ground, venue forecourts, named wards, and district boxes. A potential wild site also needs the correct region, dry terrain, a clear approach, and the walking or landing connection. Regional material nodes use this test for their first spawn and for later respawns. Cultivated crops and the nursery’s supplied teaching bed use their existing rules. Ploughed homestead scenery and decorative mushrooms are props. Dungeon floors retain their own coordinates.

Reserve saved patch positions before choosing new sites. Move a live patch with its species, slot and life intact. Move a depleted patch with its existing replenishment deadline intact. Withhold a patch until its habitat has a legal position. Existing journal sightings retain their location and life. Fresh wildlife and forage use the household’s own world and clock.

Reid’s oats use a dedicated slot with its primary site at (351, 902), nine walking steps outside the Haverly gate at (349, 909). Reid’s short directions and the Tallyport bookseller point to the verge. The label and wording can be reviewed with Casey's final dialogue. Aldermoot’s ecology ground lies beyond the south gate. The three boat grounds use landing-connected dry terrain, including the island surfaces reserved by the boat layout.

## Owned source

- `farm_field.js` for wild populations and patch identity, and `field_journal.js` for the dedicated oat sighting source.
- `scene_b.js` for surface footprint, material spawns, reachable placements, and field refresh.
- `game.js` for wild patch host hooks, plant field reports, and Reid’s oat guidance.
- `outdoor_ecology.js` for forage habitat wording and `practice_scenarios.js` for the Developer Mode Reid target.
- `test/outdoor-ecology.test.js`, `test/reid-lessons.test.js`, and `test/browser/reid-lessons.js` for relocation, historical saves, legal ground in eight towns, and the oats-to-baker journey. Keep the fishing interaction overlap fixture in `test/browser/farm.js` on valid exterior ground.

## Acceptance

- Check zero harvestable wild nodes inside town after first load, new generation, active replenishment, crossing a household workday, and importing a legacy v10 save.
- Check a moved living specimen yields once and retains historical journal heat. Check a competing legal neighbor keeps its site and the previous town tile loses contact.
- Audit an exterior reachable ground for all 56 land species, including Pier Skerry, Reed Cove, and Black Sand Islet.
- Walk out the Haverly gate, complete the harvest SQL, return to the baker, and exercise the nursery on 390×720 and desktop. Keep the guided-day oat journey reachable before the first fight.

## Local verification

The focused geography, farm, ecology, journal, Reid and practice groups passed 55 tests. The SQL contract runner passed. Chromium at 390×720 and 1280×800 walked through the Haverly gate, harvested the dedicated oat patch, returned to the baker and used the nursery teaching bed. The eight-region survey found exterior sources for all 56 land species. The saved-patch scenario passed on both layouts, exercising v10, a competing neighbor, historical heat, replenishment across a workday and the material-node timer. A fresh guided arrival also walked to the oats and harvested them before the first fight on desktop Chromium. The full scope selector still applies to the integrated candidate.
