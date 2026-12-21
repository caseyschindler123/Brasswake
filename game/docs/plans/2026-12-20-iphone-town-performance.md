# iPhone town performance

## Scope and baseline · 20 December 2026 UTC

Complex. Sharing canvases across different animation ticks risks incorrect foot contacts, stale equipment, and disposal of images still in use. Scene rendering must preserve occlusion, light, gesture targeting and the new overhead names. No art replacement, lower resolution, reduced population, animation skipping, simulation throttling or extra cache allowance.

The [menu release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) published 5bf29c542af6acb309e7d94c0d8d3ff943d12db6. The isolated build from its documentation child 80891e88b4bca4631c6791d796ef602805019f17 reproduced the hosted HTML SHA-256 d7e0f079356436c147c06d239bb338b84cc46e4a52f818850cd89ae5bcb0aeee. Earlier measurements preceded the new zoom, labels, touch corrections and retry behavior. They inform priorities only.

## Milestones and acceptance

1. Baseline identity verified. Refresh performance with the published artwork and default zoom on Windows WebKit, 390 × 720, DPR 3. Use synthetic characters only. Record the browser version, surface dimensions and verified movement endpoints. Test the wilderness and eight towns including the relocated Four Fords approach at (1088, 1670).
2. Completed character work. Test exact raster reuse for equivalent unarmed motion while retaining all 24 timing slots, appearance, anchors, soles, gait, attack and equipment state. Compare pixels and metadata against the original. Exercise misses, retry, eviction and limits. Follow the [character register](../character-assets/README.md).
3. Completed scene work. Profile remaining drawing, visibility, lighting and label costs. Accept only measurable improvements that preserve draw order, interactions, combat and timing. Check day and night, desktop and phone captures, movement and overlapping targets.
4. Completed integration. Compare paired runs on the same host with alternating order. Separate arrival, stationary, first walk and immediate repeat. Measure five tiles out and back. Target 25% lower median town walking frame intervals and 60% fewer intervals over 100 ms per walking minute. Report p95 and travel time, open-area controls, misses, invalid samples and regressions. Check repeated visits, rotation, menus, SQL and combat. Emulated timings cannot establish physical iPhone touch latency, memory pressure or thermal performance.
5. Completed review. Record focused checks and clean exact-source receipts, review the combined diff and evidence and register eligible sources locally. No promotion or publication without approval of an exact verified package.

## First post-menu baseline

On 20 December Windows WebKit 27.2 ran a single exploratory circuit with a synthetic warrior, default zoom 2.2, 60 idle intervals and two ten-tile return walks per stop. All 18 walks reached the five-tile turnaround and returned to their starting position. Towns had a 56.5 ms median of the 16 walking medians, with 36 intervals over 100 ms in 135.149 seconds (16.0 per minute). Wilderness walk medians were 46 and 44 ms with no such intervals. Use paired repeats for decisions because individual visits vary.

| Start | Direction | First median / p95 (ms) | Repeat median / p95 (ms) |
| --- | --- | --- | --- |
| Wilderness (1034, 2143) | East | 46 / 58 | 44 / 50 |
| Tallyport (989, 2109) | East | 53 / 79 | 52 / 69 |
| Brackwater (1659, 2705) | South | 52 / 74 | 49 / 56 |
| Haverly (1392, 1910) | West | 57 / 92 | 49 / 67 |
| Four Fords (1088, 1670) | East | 58 / 94 | 50 / 57 |
| Cinderwick (343, 1314) | West | 65 / 100 | 59 / 76 |
| Kell (1552, 1110) | East | 60 / 100 | 56 / 77 |
| Highwatch (1529, 425) | East | 55 / 84 | 58 / 80 |
| Aldermoot (925, 725) | East | 61 / 86 | 58 / 73 |

## First integrated trial · 20 December 2026 UTC

The local Windows WebKit 27.2 test ran three circuits of eight towns and the countryside at 390 × 720 and DPR 3. Each circuit used fresh browser contexts, alternating build order and matching routes. Arrival includes the hop and settling frames. Earlier destinations can warm shared assets. Each stop included 60 stationary intervals and two verified ten-tile return walks. The harness drives paths directly, so this test cannot measure touch latency.

Across 48 town walks per build, median frame interval rose from 59.5 to 60 ms, median walk p95 from 91.5 to 96.5 ms and median walk duration from 8499.5 to 8519 ms. Stalls rose from 277 in 410.426 seconds to 287 in 411.494 seconds (40.49 to 41.85 per minute). Round rates moved in opposite directions. Countryside medians were 47.5 and 47 ms. Concurrent host work could affect both builds. Neither target was met.

The separate 384-pose cold sequence required 208 compositions after reuse, down from 384. Both warm passes needed zero. See the [review](../character-assets/surface.md) for control coverage. The initial scene pass reduced charge visits, light projections and plate text measurements. The first label change lost width scope. Restoring the local width and checking ordinary label taps resolved that failure.

## Revised trial · 20 December 2026 UTC

Early world prop rejection now encloses both the regional paint bounds and the wider loading area. The scene builder measured warmed prop work in Tallyport at 2.13 → 1.34 ms and Brackwater at 2.06 → 0.96 ms. The world canvas matched in both fixtures. Window setup and painting during two short exterior walks averaged 0.46 ms and 0.10 ms per frame respectively. One Tallyport cache miss took 10 ms. Keep interior views. These limited samples do not measure occupied rooms or every street.

Run `node test/iphone-frame-times.cjs --paired BASELINE_URL CANDIDATE_URL` from game with two loopback full-art servers. Revised HTML SHA-256 d4341e71e9f65b68419a5395b07417e7e0124aa74e081e925ab1f19423d2ea5f. Windows WebKit 27.2, 390 × 720, DPR 3, backing surfaces 534 × 918 and 1170 × 2019 on both builds. Three rounds completed all 27 pairs. Compare only within this run because host conditions varied between trials.

Across 48 town walks on each side, 6847 intervals in 407.237 s became 7024 in 406.950 s, or 16.81 → 17.26 frames/s (+2.7%). Median of walk medians fell 57 → 54.5 ms (4.4%), median p95 85 → 79.5 ms (6.5%) and median p99 119.5 → 114 ms. Walk duration was 8471.5 → 8450.5 ms. Stalls over 100 ms fell from 178 to 162, or 26.23 → 23.88 per minute (9.0%). All rounds improved median interval by 2 ms. Stall rates improved in rounds one and three and worsened in round two. Both targets remain unmet.

| Town | Median ms | p95 ms | Stalls/min |
| --- | ---: | ---: | ---: |
| Tallyport | 57.5 → 54 | 86.5 → 81 | 32.81 → 29.39 |
| Brackwater | 49 → 48 | 65 → 64.5 | 3.56 → 3.57 |
| Haverly | 53 → 52 | 78 → 85 | 25.78 → 28.08 |
| Four Fords | 50.5 → 48.5 | 71.5 → 69 | 11.87 → 10.73 |
| Cinderwick | 60 → 61 | 89.5 → 87 | 37.66 → 28.41 |
| Kell | 56.5 → 53.5 | 88.5 → 80.5 | 20.21 → 14.18 |
| Highwatch | 57.5 → 57.5 | 83.5 → 81 | 27.01 → 26.90 |
| Aldermoot | 64 → 60 | 105 → 104.5 | 50.36 → 49.25 |
| Countryside control | 46.5 → 45.5 | 60 → 57 | 3.47 → 1.17 |

First-walk stalls/min rose 29.98 → 30.30. Immediate repeat stalls/min fell 22.45 → 17.44. Stationary medians fell 55 → 54 ms. Median hop-to-settle time rose 4781 → 4822.5 ms. Arrival p99 rose 442.5 → 474.5 ms. Six walks per town limit local conclusions. Repeat the same circuits on the same physical iPhone in Safari, holding zoom and power mode fixed. Check cold entry, repeat after 20 minutes, rotation, touch response, combat and SQL. Monitor heat, memory warnings and tab reloads.

## Status

The revised trial, 149 focused checks, exact developer evidence and combined review are complete. See the [verified joint release](../RELEASE_HISTORY.md#town-rendering-and-casting-controls) on 21 December 2026 UTC. The isolated second prop and window fixture used Brackwater. The eight-town walking table used the correct locations throughout. Physical iPhone measurements remain open.
