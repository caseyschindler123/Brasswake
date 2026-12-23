# World movement · mountain alignment

22 December 2026 · Complex · Local implementation · Source parent `02417690d77264d317e38b87fff0d97f61639a55`

The risk is closing a pass, covering an entrance or stranding an existing character by changing terrain to match a painting. Keep the final traversable world fixed. Make the visible rock meet the player's actual stopping boundary on every exposed side. Keep passable flats legible, preserve mountain relief and retain the current phone budgets.

**Hold.** Implementation and focused local verification approved. The coordinator owns shared documents, test registration, integration, comparison clips and release. Casey must personally approve side-by-side clips before any deployment. Keep publication and ready registration held. Use synthetic characters and existing art only.

## What the starting source shows

- [MountainTerrain](../../src/mountain_terrain.js) classifies cardinal components, chooses artwork and buckets ranges. [Scene construction](../../src/scene_b.js) opens unreserved type 9 ground. `rockSilhouette` scales a 32 × 32 alpha profile into **world x and y**. It tests three x offsets and two y offsets per tile. Clearance uses any intersecting profile bit. Fitting may grow the height to 1.4×, then road and camp fitting can remove paintings. A fallback anchor may block even when no new profile cell was stamped.
- [The camera](../../src/scene_tallyport_view.js) projects a world offset from the base to logical pixels (16(dx − dy), 8(dx + dy)) at equal grade. For a point d tiles above the bottom of a source painting, collision treats dy as −d. The rock draw projects the base centre once, shears the horizontal axis and keeps the painting upright. At horizontal offset dx its pixel offset is (16dx, 8dx − 16d). The projected ground point lies **16d farther right and 8d lower**. The bottom endpoints agree even when a whole flank misses. Tall pixels can legitimately stand above ground. The defect to measure is exposed ground contact.
- [Existing travel tests](../../test/browser/world-travel.js) check actual lower endpoints, player stops, route preservation, fitted heights and protected cells. The audit reuses the stamping profile. Its reach snapshot precedes road and entrance work. The blocked switch draws transformed solid tiles without local grade or ownership. None independently measures the nearest visible rock at each final collision edge.

### Reproducible Highwatch witness

Read-only Node calculation on the starting source. Use the Highwatch terrain fixture in the north Tallyport travel test. Read `ArtData.scen.boulders` (80 × 84 backing pixels), divide dimensions by 48 for tiles, centre at x = 1590.5, set bottom = 446, no flip. Run the source `rockSilhouette` with the boulders profile. It returns (1590,444), (1591,444), (1589,445), (1590,445), (1591,445), matching the existing assertion.

Relative to the projected base those cell centres have logical screen x values 24, 40, −8, 8, 24. The complete image spans only −13⅓ to +13⅓. Even the leftmost point of the (1591,444) diamond is at +24. Grade changes vertical position only. With those five blockers alone, [Movement.advanceOnFoot](../../src/movement.js) from (1591,447) heading (0,−1) for three tiles stops at (1591,445.6600001). The leading edge midpoint at radius 0.16 projects to x ≈ +16. Check the entire contact segment and neighbouring paintings in the real scene before judging that approach.

Equal-grade diagnostic overlay at two logical pixels per sample, x = −32 through +50. Each row projects the five blocked diamonds against the sheared packed **profile**, using inverse ground and draw transforms separately. `B` is blocked only, `#` both, `P` painting only, and `.` neither. The upper painting can overhang. This is a geometry control without other scenery, live depth or decoded alpha.

```text
 -26 ...............PPPP.......................
 -24 ..............PPPPPP......................
 -22 ............PPPPPPPP......................
 -20 ...........P#PPPPPPP........B.............
 -18 ..........#####PPPPPP.....BBBBB...........
 -16 ........BB#######PPPP...BBBBBBBBB.........
 -14 ......BBBB#########PPPBBBBBBBBBBBBB.......
 -12 .....BBBBBB###########BBBBBBBBBBBBBBB.....
 -10 .......BBBB###########BBBBBBBBBBBBBBBBB...
  -8 .........BBB##########BBBBBBBBBBBBBBBBBBB.
  -6 ...........BB#########BBBBBBBBBBBBBBBBBBBB
  -4 .............B########BBBBBBBBBBBBBBBBBBBB
  -2 ...............########BBBBBBBBBBBBBBBBBBB
   0 .................#####BBBBBBBBBBBBBBBBBB..
   2 ...................BB#BBBBBBBBBBBBBBBB....
   4 .....................BBBBBBBBBBBBBBB......
   6 .......................BBBBBBBBBBB........
   8 .........................BBBBBBB..........
  10 ...........................BBB............
```

## Approved milestones

1. **Freeze the baseline and reproduce in play.** Use synthetic characters and the same compiled geography for both revisions. In the existing `rock_audit=1` path retain placement IDs, exact fitted cells, anchors, overlaps, removals and other owners. In tests join these to the finished world after entrances, roads, stairs and cave pads. Compare what actually blocks using `movementTile`, `movementClear` and swept radius checks. Distinguish solid terrain, dynamic occupants, scenery, structures and water. Fail on missing ownership or an unexplained change. Record all eight regions, formations by size, every placed range and prop by kind, flip, height and scale, overlaps, grade, map edges and fallback cases. Count rejected and retained pieces separately. Include unprofiled pine and legacy catalog rocks as distinct controls. Check missing or late art and the no-range path. Use actual counts from this base.
2. **Measure independently.** For every final exposed boundary against reachable ground, sample the segment and corners at backing-pixel resolution using the actual camera, local grade and zoom. Compare projected solids with decoded, transformed rock alpha, including flips, clipping, overlap and depth. Reuse per-image masks in tests and sweep local bounds in batches. Compare the analytic result with intercepted canvas transforms and isolated draw replays at real stops. Overlay projected blocked diamonds, exposed edge, visible rock, swept player corners, leading contact and any uncovered interval. Separate upright overhang from ground-level obstruction. Retain normal frames too. Require the old Highwatch control to expose the gap. A hidden draw, transparent padding, shadow, unrelated foreground or red debug tint cannot supply contact.
3. **Fit the visible base to final rock-owned ground.** First prototype a compact contour from exposed runs of the existing fitted cells and retained anchors. Use the same camera and local grade as the floor. Fit a continuous lower band of existing rock texture within that contour and join it to the upright relief, retaining the registered base, scale, flip and original silhouette above the join. Keep the original range and terrain endpoint checks. Resolve front and rear ordering locally with rock-only segments where a single centre depth hides the player on a clear flank. Check culling against the union of visible relief and contact bounds. Avoid duplicate edges at shared cells. Reject repeated tiles, smear, seams, pop-in, opaque flat fills and blanket fades. No global translation can repair a depth-dependent gap. If the prototype cannot meet appearance, depth, clearance or cost gates, return measured failures for review before changing collision or expanding scope.
4. **Verify and hand off.** Repeat the inventory, capture fixtures, route and save comparisons, and phone measurements below. Record before and after results, failures, skips, unresolved limits and exact reviewed revision. Update [Mountains and optional caves](../MOUNTAINS_AND_CAVES.md) and its dated log only for a verified change to the rule. Keep unshipped behavior labelled planned. Release remains held.

## Acceptance and coordinator capture fixtures

- Zero unexplained exposed blockers, missing visible contacts, ghost solids after removal or new painted ground across a walkable lane. Require visible material adjoining each exposed edge within raster rounding, initially one backing pixel. Use the existing profile opacity threshold of 144/255 as a starting diagnostic and independently inspect antialiasing and faint isolated pixels. Freeze the measurement against the original failure and known aligned controls before implementation. Keep existing endpoint tolerances and assertions. Log every exception by placement and coordinate. Unresolved misses block acceptance.
- Require identical final fixed solids, reachable cells, route edges, scenery placements, entrance IDs and pads, bridge and water masks, cave alternatives and Highwatch saddle continuity. Compare local passage connectivity as well as global reach. Exercise doors, stairs both ways, dungeon sills, cave entry and return, dry recovery, freeze and thaw, town and camp approaches and flat-rock chart paths. Load synthetic baseline surface, near-edge, interior and cave saves on the candidate and verify position, region, floor, interaction and return. No schema change, teleport or recovery workaround.
- **Highwatch terrain** — (1591,447) → (1591,446), hold north against (1591,445). Probe the exposed east side of (1591,444) from (1593,444) via (1592,444) only if the finished map confirms a clear approach. Pair with the opposite exposed side of the same cluster. **Highwatch lane control** — (1559,418) → (1558,418), hold west against (1557,418). Preserve the separate one-cell catalog draw in `scene_regional_diagonal.js`.
- **Range and passage** — retain the nearest two-cell approach north of Tallyport from the existing test, then traverse laterally. Pair front and rear approaches to a flipped tall range, a ridge, a cliff and a small outcrop. Include a graded or stair-adjacent edge, the saddle pinch, a cave mouth, a shoreline neighbour and an open three-tile flat-rock lane. Resolve unconfirmed coordinates deterministically from the baseline, pin them for both builds and send the coordinator IDs, start, heading, edge, expected stop, retreat, camera, zoom and time of day before recording. Report unavailable approaches explicitly.
- Use real held joystick and keyboard input after setup, including diagonal glance, slide, sustained push, retreat and return. Check fractional feet, swept corners, movement distance, legal lateral travel and foreground visibility through the full approach. No position writes during travel or clearing blockers to pass. Use the [character register](../character-assets/README.md) for pose and foot references. Capture matched clean and annotated frames at 390 × 720, 844 × 390 and 1280 × 800. Open and inspect them. The coordinator produces the synchronized clips.
- Preserve range buckets and bounded culling. No full-world scans per frame, gameplay pixel reads, per-rock canvases or added cache allowance. Compare alternating baseline and candidate WebKit runs on the same host at 390 × 720, DPR 3 and default zoom. Record arrival, idle, five tiles out and back, repeat and rotation at dense Highwatch, Tallyport and an open control. Compare frame median, p95, intervals over 100 ms per minute, travel time, draw calls, retained bytes and cold work. Preserve existing chunk and cache limits. Investigate any repeatable regression. Emulation cannot certify physical iPhone performance.

## File boundaries and checks

| Proposed path | Owned work after approval |
| --- | --- |
| `game/src/mountain_terrain.js` | Pure rock contour and bounds helpers as needed |
| `game/src/scene_tallyport_view.js` | Rock positioning inside the rock branch only |
| `game/src/scene_b.js` | Rock helpers, rock placement, rockContact layer and rock drawing branches only |
| `game/test/mountain-contact.test.js` | New geometry, flips, height, ownership, clipping, bucket and failing-control cases |
| `game/test/browser/mountain-contact.js` | New inventory, rendered contact, real approach and preservation cases |
| `game/docs/MOUNTAINS_AND_CAVES.md` | Topic rule and decision if changed |
| `game/docs/plans/2026-12-22-movement-terrain.md` | This local plan and milestone status |

No actor, water, camera-wide, movement, routing, entrance, save, asset or shared test edits. Escalate any required change outside these boundaries. Stay in the assigned worktree. No further delegation.

From `game/`, run `node --test test/mountain-contact.test.js test/mountains-caves.test.js test/movement.test.js`. Coordinator to register the [core cases](../../test/mountain-contact.test.js) and [browser cases](../../test/browser/mountain-contact.js) and confirm selection on `phone-chromium`, `phone-webkit` and `desktop-chromium`. Retain complete affected files including `world-travel` (passes, flat rock, north Tallyport, saddle, cave save and crossings), `joystick`, `regional-towns` and `world-buildings`. Reconcile actual case IDs, neighbours, canary and broad sample with the [workflow](../05_CODING_WORKFLOW.md#deployment-test-review). Everyday estimate 30–60 minutes for the automatic path. Escalate to comprehensive review on save or identity uncertainty or missing trusted baseline.

## Local implementation and evidence

1. The initial live inventory found 1,049 formations and 205 ranges. The 4,698 profiled props include 1,295 boulder paintings. Across the 4,903 retained paintings, 136,337 cell references cover 116,666 distinct solid cells. No cell on these paintings reopened during later fitting. All their cell grades were zero. The original proposed Highwatch approach via (1592,444) was occupied. The east and west sides of the largest range provide stronger controls.
2. A 34-tile painting hid the player over traversable ground at (1783,366), (255,1369) and (1147,2226). A held northward run from (1815,355) on the original build stopped at y = 351.6600001 with zero visible player pixels. Compare two draws at a fixed time, omitting only the hero image in the second draw. Count material changes over the central 24 × 60 backing pixels. On the Cinderwick eastward run from (252,1372) through (279,1372), probe after x = 264.5 because the original character is still partly visible at x = 264.
3. Ground is clipped to the surviving cells. A second upright painting follows the projected front edge. Use the existing visibility setting only when the crest is in front of the character. The first trial put the stone surface over the player and the second had conspicuous repeated grey details. The revised surface draws below actors, uses the regional stone palette, and keeps the crest and its local reveal separate. A bounded cache holds geometry for up to 96 paintings. The audit path reads every retained placement. Normal play has no new canvas, pixel readback or per-frame world scan.
4. Local checks use one page and an ignored wrapper pending shared test registration. The original five-cell reproduction, 798 profile-overlay samples and baseline failure are retained. Final fixed solidity, region and reachable arrays matched the control by length, count and rolling checksum. Seasonal and populated boards can differ between synthetic accounts. The tests do not claim byte-for-byte identity of those boards.

### Focused results

- All 14 Node cases passed. Phone Chromium exercised the Cinderwick run and both Highwatch flanks. At x = 264.527 on the run, 612 central backing pixels showed the moving hero. At (1815,351.6600001) the corrected result was 674. On the west side the player remained visible when pushing north from (1783,371) against the crest at (1783,365). The inventory tested three points just inside and outside each of 71,610 exposed edges, including shared owners. No missed samples, reopened contacts, absent paintings or transparent stone crops. This checks the ground clip and the decoded stone separately. Runtime composition is sampled on the selected approaches.
- Desktop Chromium passed the existing two-region mountain passages, flat-rock routes and raised obstacles, and the north Tallyport and Highwatch registration test. Opened clean and blocked captures. At the Highwatch boulder from (1591,447), the two rock draws touching the sample both precede the hero at y = 445.6600001. The hero changed 684 sampled pixels during the draw and 500 remained distinguishable in the completed scene. The foreground plant and other scenery can partially cover the feet. Their ordering remains unchanged.
- Windows WebKit 27.2 at 390 × 720 and DPR 3 showed 663 player pixels at the eastern stop. Five tiles out and back twice reached every endpoint on both builds. The Cinderwick baseline median / p95 frame intervals were 73 / 109 and 75 / 95 ms. The revised measurements were 85 / 125 and 78 / 95 ms. Highwatch west measured 81 / 110 and 79 / 100 ms before, then 94 / 118 and 95 / 116 ms. Scene draw calls on arrival rose from 216 to 231 and from 183 to 194 respectively. Host load varied substantially. Physical iPhone memory, thermal and frame pacing remain unverified. Keep the timing difference visible in combined review.
- Remaining combined checks include exact shared discovery, all-profile travel, doors, stairs, cave and save journeys, seasonal water controls, matched performance review and Casey's personal clip approval. No ready registration, release selection, promotion or deployment.

### Highwatch west performance follow-up

Casey approved the seven clips before this follow-up. In the terrain parent `d3a41889c829b5b5a81dbe67c3a2a5ea4bceca29`, the renderer copies the full visible crest through the shared reveal buffer even when the radial mask covers a small part. The follow-up crops the shared reveal on integer backing pixels and paints the rest directly. It uses the existing compositor for smaller faces and retains the same reveal center, radius and opacity. The rock renderer allocates no additional canvas.

Windows WebKit 27.2, 390 × 720, DPR 3, default zoom 2.2. Drove from (1783,371) to (1783,366) and back using the same movement control on each lap. Alternated the terrain parent and crop paths in the same scene and ran the unchanged source separately.

| Source or order | Median frame interval in ms | p95 in ms |
| --- | --- | --- |
| Shared starting source `02417690` | 58, 58 | 76, 67 |
| Terrain parent, crop, crop, terrain parent | 63, 61, 80, 64 | 81, 80, 138, 70 |
| Crop, terrain parent, terrain parent, crop | 60, 62, 62, 59 | 78, 70, 69, 67 |

Every lap reached both endpoints. In a fixed-frame comparison at the start, 24 frames spent 374–388 ms in rock reveal calls before the change and 259–260 ms with it. At the turnaround the difference was smaller. Fresh arrival at the approach grew shared scratch from zero to 1,883,736 bytes on the parent and to 182,280 bytes on the crop. The largest copy at the start shrank from 338,742 to 45,570 backing pixels. Arrival in the two cold samples first drew at 138 and 137 ms respectively. The crop reduced typical frame intervals by 2–3 ms in the matched runs. The long frame tail varied. Physical iPhone timing remains unverified.

Compared the full canvas at fixed time with reveal radii 16, 32 and 64 and gradient opacity samples 0%, 20%, 80% and 95%. The original draw compared with itself gave identical pixels. The largest difference along the crop boundary was 3 RGB levels out of 255 in WebKit and 2 in desktop Chromium. The largest whole-frame differences were 3 and 4 levels respectively. Cinderwick matched pixel for pixel. Opened the portrait and desktop comparisons and saw no seam or change in the revealed route. Each measured lap preserved the visible hero within one sampled pixel of its paired terrain parent. All five terrain browser cases and 14 Node checks passed. Shared registration and publication remain separate from this local follow-up.
