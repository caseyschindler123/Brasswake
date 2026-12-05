# Tallyport measured rebuild

Requested December 3, 2026. Released and verified December 4, 2026 UTC. [Measured town design](../TOWN_DESIGN.md) owns current authoring rules. See the [shipped streets and interiors follow-up](2026-12-04-tallyport-streets-and-interiors.md) for changes to door composition, maps, signs, landings and performance.

Keep Tallyport on the existing world grid. Rebuild the 18 approved parcels and 24 levels with their measured rooms, doors, paths and furniture. Fit the round dojo into the approved 13 × 7 lot, preserving its two entrances and working gallery. Keep all harbour and regional connections. The shared risk is registration of the camera, movement, interaction, floors, stairs and saved places.

- [x] Register the surveyed plan and its geometry invariants as reproducible source. Resolve the round perimeter against dojo routes, landings and furniture.
- [x] Connect parcels, public ground, staff, signs, stairs and fittings to the running game. Preserve stable service identities, old saves and other regions.
- [x] Render the town and harbours on a 2:1 camera, including raised architecture, round hall, local cutaways, ships, stairs, fittings, actors and hit testing.
- [x] Document the repeatable town design method, shared dimensions, source art and acceptance checks.
- [x] Review camera movement, door approaches, service use and all levels in-game. Open relevant 390 × 720 and desktop captures and exercise the full release suite.
- [x] Publish the exact tested commit, verify live interactions, and record the source, Actions run, date, HTML hash and limitations.

## Verification in the release worktree

The generated-world audit checked all 18 parcels, 24 floors, 26 entrances and their individual door leaves. Movement checks crossed all six stair connections in both directions and restored each secondary floor. The registered workshop anvil stays at (4,1). Both cart-door leaves admit a player who turns along the wall.

Desktop and 390 × 720 captures cover the training hall, gallery, bank, square, quay and stables. Browser checks also covered the map-room plaque, all three casino dealers, native screen-direction controls, both dojo flanks and the infirmary save/export/restore flow. A desktop canvas audit retained all 18 sealed exteriors together at 19,998,688 bytes within their 32 MiB cache. Test devices included Chromium and emulated phone WebKit.

A fresh warrior completed Tamsin’s full guided day through the cellar and road farewell on desktop Chromium. The public-build walkthrough reads the visible Town chart, walks from the pier to the pupils’ entrance and completes Davy Pruitt’s sorting lesson.

## Preview corrections

Casey requested visible construction depth on both sides of walls, a chimney aligned with the roof, clean east windows on the card room, tree exclusion and a dojo gallery matching its narrower exterior. The updated register preserves the 13 × 7 ground parcel and uses a 10 × 5 upper drum with a western stair enclosure. The 4 × 1 desk shifts one module east. Desktop and 390 × 720 captures verified the recessed east windows, masonry flues, wall sections and upper gallery. The stable and a restored woodland cottage showed zero marked outdoor plant pixels on the tested floor and rear wall, with nearby vegetation visible. The harbour review checked raised deck edges, cargo and gangways. The full local core checks passed.

The first main run held publication after a banker tap landed during the fade and an NPC motion sample caught a random rest. The revised fixtures wait for the painted actor and sample its normal walking steps. The gallery, other service floors and quay walk have independent cases with the original time budgets. In paired 390 × 720 software Chromium captures, excluding fully offscreen costume cells and reusing measured silhouette bounds reduced mean frame times from 42.6 to 25.9 ms in the square and from 42.0 to 30.2 ms in the bank. The before-and-after game canvases matched byte for byte. [First release gate](https://github.com/caseyschindler123/Brasswake/actions/runs/47292248054)

The second gate found that the castle test supplied a seven-tile aisle as one joystick step. Registering each tile preserved the per-tile budget, both stair flights and the upstairs save. WebKit reached all three card-room dealers but timed out during the final town screenshot wait. Two unchanged local WebKit replays and the final exact-commit suite completed that scenario. [Second release gate](https://github.com/caseyschindler123/Brasswake/actions/runs/47302489561)

The published town and its public walkthrough passed on December 4. The [release record](../RELEASE_HISTORY.md#measured-tallyport-town-and-harbour) identifies the commit, HTML hash, browser coverage and device limits.
