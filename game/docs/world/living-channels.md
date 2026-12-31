# Living channels

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#living-channels) · [Movement](movement.md) · [Fishing](../systems/fishing.md)

New surveys carry water around broad bends in the meadow, beside roots in the woods and through narrow rock controls in the uplands. On a bend, cross the gravel shelf or look down the steeper outer bank into the run. Streams stay wadeable across their full width, including their sheltered fishing pockets. Existing saves keep their original terrain.

**Code**  [living_channels.js](../../src/world/living_channels.js) · [geography.js](../../src/geography.js) · [hydrology.js](../../src/hydrology.js) · [water_depth.js](../../src/world/water_depth.js)

**Checks**  [living-channels.test.cjs](../../qa/rules/living-channels.test.cjs) · [travel.test.cjs](../../qa/rules/travel.test.cjs)

## Select the survey

Select the active world’s revision before surface generation. Only an explicit true value passed to `Geography.selectWaters` selects revised channels. A missing or legacy choice uses the original atlas. Use the returned atlas, also available through `Geography.waterAtlas()`, for currents and river rendering. Existing hydrology maps retain their own profile function during a switch. Never assign a revision using a character’s position.

Hand-authored controls run downstream. Reverse the first seven tributaries for fitting and return them to source order for the normal geography pass. Preserve original stream widths and Highwatch width stations through curve subdivision. Retain the existing receiver search, terminal pool brush and one-cell diagonal corner rule. Keep the Haverly bridge tangent, Kell rock spur and receiving water at tributary mouths intact. If a shape change moves a crossing or splits a reach, pin the approach and fit the curve again. Check the running channel independently from the terminal pool.

In revised worlds the woodland path north of Tallyport stays clear through the eastern fork and the short walk beside it. The existing path fitter removes only scattered trees and loose stones. Keep protected terrain, residents and buildings in place.

## Read the bed

Apply `LivingChannels.fitBed` after the base bed and shore colors exist. The fit compares upstream and downstream tangents over several stations, then assigns gravel to the inside shelf and a steep drop to the outer ledge. It leaves the deeper central lane, protected decks and fords alone. Bed material and depth use the existing packed water field. The same field supplies localized walking grade, wading and swimming transitions and the visible water color.

Only the sheltered side pockets of streams 01, 05, 18, 24, 26, 38 and 39 have a fishing exception. Add the East Tarn stair and Four Fords pool tail to the same sparse landing index. Each profile requires the correct water body, connected wet cover and a clear surface. An ice-covered landing returns to the usual ice rules. The ordinary line, gear, timing, stock and patch checks still apply. A wet tile alone never proves that a cast is available.

## Decision log

- 2026-12-31. Keep the Tallyport fork open when changes in the water outline shift the woodland scatter. Check both turns and the adjacent crossing on foot.

- 2026-12-31. Preserve old geography and fit revised routes once per selected survey. Keep the physical bed and the sheltered fishing windows separate so a pocket can remain shallow enough to cross.
