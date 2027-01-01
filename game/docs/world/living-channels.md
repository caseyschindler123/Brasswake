# Living channels

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#living-channels) · [Movement](movement.md) · [Fishing](../systems/fishing.md)

Water winds around broad bends in the meadow, beside roots in the woods and through narrow rock controls in the uplands. On a bend, cross the gravel shelf or look down the steeper outer bank into the run. Streams stay wadeable across their full width, including their sheltered fishing pockets. [Returning characters](../systems/saves.md) keep their current worlds and gain the same channels.

**Code**  [living_channels.js](../../src/world/living_channels.js) · [geography.js](../../src/geography.js) · [hydrology.js](../../src/hydrology.js) · [water_depth.js](../../src/world/water_depth.js)

**Checks**  [living-channels.test.cjs](../../qa/rules/living-channels.test.cjs) · [travel.test.cjs](../../qa/rules/travel.test.cjs)

## Select the survey

Every surface generation starts with `Geography.selectWaters(true)`. Use the returned atlas, also available through `Geography.waterAtlas()`, for currents and river rendering. The original atlas remains available for comparison checks. On the original atlas, (948, 1986) was dry ground. Check that a walker there reaches the new stream bank when another character in the same world enters play.

Surveyed control points run downstream. Reverse the first seven tributaries for fitting and return them to source order for the normal geography pass. Preserve original stream widths and Highwatch width stations through curve subdivision. Retain the existing receiver search, terminal pool brush and one-cell diagonal corner rule. Keep the Haverly bridge tangent, Kell rock spur and receiving water at tributary mouths intact. If a shape change moves a crossing or splits a reach, pin the approach and fit the curve again. Check the running channel independently from the terminal pool.

In revised worlds the woodland path north of Tallyport stays clear through the eastern fork and the short walk beside it. The existing path fitter removes only scattered trees and loose stones. Keep protected terrain, residents and buildings in place.

## Riverfleet survey

The second survey moves 42 stream courses, three main rivers, the Highwatch trunk, its three feeders and the western fork of Four Fords. Keep Streams 06, 15 and 25 and the two engineered Tallyport reaches fixed. The fitter indexes bends along the first survey and maps Highwatch width stations back to the original points. Changing the number of knots in the first fit requires rechecking every downstream index. Keep the West Tarn brook one cell wide even after subdivision.

The Highwatch relief follows the trunk for roughly 296 tiles at Slate Narrows and 620 more around Split Tooth and White Stair. The two shorter Kell reaches follow roughly 161 and 84 tiles. These lengths include the open approaches. Check both banks, the full keel sweep and the channel between each pool and its downstream exit. A centerline clear of land alone cannot establish passage.

Central Lake uses 76 shoreline points in the new survey. Round the exposed western, northern and eastern headlands while keeping the Four Fords waterfront and the dock at (1137,1615) next to open water. Use the same basin for the chart, movement and fish habitat.

The Four Fords bend above Tallyport leaves room for the woodland walk at x=1004. Keep the stadium turn at (1020,2063) clear of scattered trees. For a chest inside a surveyed stadium or its entrance margin, use the same local search as for a house. Keep the region, chest ID, opened state and random sequence. At the Tallyport woodland fork, walk both directions through the southeast entrance. Keep the outside corner of the short east path clear of shifted trees and loose stone. Retain cliff, building and property priority.

The ten dry ledges in `LivingChannels.gorges` pair with adjacent launch water. Check reachable footing after mountain placement and both skiff headings after hydrology. Keep the launches outside the restricted fishing lanes. Deeper cuts extend at most three cells through the adjacent gravel bank. Preserve protected water, deeper runs and wadeable streams. For each upper and lower berth, use the dry ledge as the landing face in `BoatRoutes.suitableLanding`. Sweep five cells toward midstream and back with `BoatRoutes.skiffRouteStep`. Repeat after fitting final current and hull rules.

## Read the bed

Apply `LivingChannels.fitBed` after the base bed and shore colors exist. The fit compares upstream and downstream tangents over several stations, then assigns gravel to the inside shelf and a steep drop to the outer ledge. It leaves the deeper central lane, protected decks and fords alone. Bed material and depth use the existing packed water field. The same field supplies localized walking grade, wading and swimming transitions and the visible water color.

Only the sheltered side pockets of streams 01, 05, 18, 24, 26, 38 and 39 have a fishing exception. Add the East Tarn stair and Four Fords pool tail to the same sparse landing index. Each profile requires the correct water body, connected wet cover and a clear surface. An ice-covered landing returns to the usual ice rules. The ordinary line, gear, timing, stock and patch checks still apply. A wet tile alone never proves that a cast is available.

## Decision log

- 2027-01-01. Fill lakes by scanline using the same cell centres and depth passes. Reuse the open sea pigment outside private and freshwater cells. During entry, group short survey steps within eight milliseconds and check cancellation again before installing the world.

- 2027-01-01. Round Central Lake’s exposed banks and retain the existing dock. Move the outer bank west to preserve the walk to the stadium. Verify all six circuits against the generated surface.

- 2027-01-01. Keep wider breaks through Highwatch stone for overland access at both ends. Retain Stream 19’s terminal pool beside the trunk, preserve every outlet and keep all 31 crest and pool pairs on open water.

- 2027-01-01. Build the destination survey before validating anyone's saved position, including in worlds with the earlier surface stamp.

- 2026-12-31. Keep the Tallyport fork open when changes in the water outline shift the woodland scatter. Check both turns and the adjacent crossing on foot.

- 2026-12-31. Preserve old geography and fit revised routes once per selected survey. Keep the physical bed and the sheltered fishing windows separate so a pocket can remain shallow enough to cross.
