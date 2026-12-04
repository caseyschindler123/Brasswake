# Monster families and larger hunting camps

Status: published and verified on 2026-12-04 UTC at `8576bf32ba212f670f11dd6fde8a6eebed2a462b`. The release was based on the reviewed estate closure `9e16523`, which updated two documentation files from the original review base `885b8e1`. [Release history](../RELEASE_HISTORY.md#monster-families-and-larger-hunting-camps)

## Build

1. Add 20 ordinary monster identities, using the agreed ratings and regional counts. Keep training difficulty, SQL Circle, combat profile, and story reward identity independently authored. Preserve the current skill curve, ordinary drop rules, existing objective IDs, and saved populations.
2. Expand selected floors with authored mixed hunting routes. Keep starter, keeper, seal, vault, and return routes intact. Add optional pocket spawns for difficult adults. Preserve stable keys for each existing population and test once-per-life rewards.
3. Expand the playable Smugglers’ Cove and Dragon Roost. Author separate outer and inner groups, multiple connected approaches, and room to disengage. Keep existing named leaders and validate placements against blocked terrain, roads, wilderness respawn visibility, and existing routes. Add the outdoor regional species in mixed circuits.
4. Use accepted painted creature sources for related forms where the silhouette suits. Produce and record any new drake and adult dragon paintings using the built-in image tool, the existing art style, ground registration, and scale checks. Review encounter art and real gameplay compositions at 390×720 and desktop size.
5. Exercise catalog, stable IDs and rewards, path connectivity, two campsite routes, phone and desktop play, ordinary combat and telegraphs, respawn, travel, and save/reload. Compare equal-seed casual and optimized regional hunts with the base for diversity, time, and cash. Update gameplay/current art documentation.
6. Coordinate with the farming, taming, and harvesting release owner. Keep the candidate isolated while that owner publishes. Re-read and integrate current main, run the applicable local checks and exact-commit CI, monitor the deploy, verify the published source, HTML hash and affected flows, and close this plan and the release record.

## Local evidence

- The source comparison preserved all 32 floor masks and all 1,203 existing dungeon entity records, including their positions, reward keys and combat profiles.
- All 20 additions have explicit ordinary training ratings. The mixed dungeon routes span nine floors. The Cove and Roost each have two dry approaches, and the larger Roost separates its adult dragons into two pockets.
- The two dragon forms each use five separate paintings with registered foot contacts. The source receipt carries the four built-in ImageGen files, prompts and hashes. The packed asset check passed with both new WebP atlases.
- `npm run verify -- --defer-ui` passed the full local core, build, release protocol, and offline/server checks. Browser selection proceeds through the exact-commit release gate.
- Fifteen focused browser cases passed across Chromium mobile, WebKit mobile and Chromium desktop, including camp paths, cartographer waypoints, the drake's live telegraph and SQL victory, one ordinary reward, and save-code restoration of the looted corpse and respawn timer. A direct combat review confirmed ordinary SQL hits against the Barnacle Warden and Sluice Maw. Opened 390 × 720 and desktop captures for the camps, two dragon forms and dungeon rooms. The phone views used emulation.
- Eighteen additional browser regressions passed across the same profiles, covering older dungeon saves and partial loot claims, existing lair approaches, independent pack attacks, and the White Hart's charge. Walked both side approaches at each enlarged camp with the native joystick on phone and desktop.
- The 32 paired campaigns used seeds 1729–1732, four disciplines, and the same casual and optimized policies on the baseline and candidate. All 64 campaign executions cleared eight regions. Medians by region follow. Gold is the gain within that region after modeled expenses, including trial rewards.

| Style and region | Species defeated | Hunt outings | Total hours in region | Net gold |
| --- | ---: | ---: | ---: | ---: |
| Casual Tallyport | 5 → 7 | 14 → 18 | 6.45 → 7.05 | 2,385 → 1,681 |
| Optimized Tallyport | 2 → 4 | 9.5 → 16 | 5.29 → 5.81 | 2,443 → 1,740 |
| Casual Cinderwick | 9 → 13.5 | 37.5 → 23.5 | 14.22 → 8.00 | 12,667 → 4,801 |
| Optimized Cinderwick | 3 → 7 | 26 → 21 | 9.01 → 5.82 | 11,941 → 5,219 |
| Casual Aldermoot | 13 → 16 | 50 → 45 | 18.44 → 16.63 | 21,811 → 19,891 |
| Optimized Aldermoot | 7 → 10 | 46.5 → 37.5 | 16.96 → 16.40 | 23,420 → 19,070 |

The paired median campaign gained 11,847 less gold for casual play and 14,156 less for optimized play. Optimized Brackwater retained a median of one species defeated. These campaigns model solo pulls with earned gear. Browser play separately checks the actual mixed camps, attack telegraphs, SQL and ordinary reward transaction. The simulator does not measure multi-creature aggro or traversal in the new pockets.

A separate skill-30 comparison used the same seeds and four disciplines through Haverly. All 64 executions cleared the three-region route. In Tallyport, the median rose from five to eight defeated species in casual play and three to six in optimized play. Total Tallyport hours went from 10.61 to 10.73 casual and 6.60 to 7.26 optimized.
