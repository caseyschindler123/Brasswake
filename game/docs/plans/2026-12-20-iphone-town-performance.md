# iPhone town performance

## Scope and baseline · 20 December 2026 UTC

Complex. Sharing canvases across different animation ticks risks incorrect foot contacts, stale equipment, and disposal of images still in use. Scene rendering must preserve occlusion, light, gesture targeting and the new overhead names. No art replacement, lower resolution, reduced population, animation skipping, simulation throttling or extra cache allowance.

The [menu release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) published 5bf29c542af6acb309e7d94c0d8d3ff943d12db6. The isolated build from its documentation child 80891e88b4bca4631c6791d796ef602805019f17 reproduced the hosted HTML SHA-256 d7e0f079356436c147c06d239bb338b84cc46e4a52f818850cd89ae5bcb0aeee. Earlier measurements preceded the new zoom, labels, touch corrections and retry behavior. They inform priorities only.

## Milestones and acceptance

1. Baseline identity verified. Refresh performance with the published artwork and default zoom on Windows WebKit, 390 × 720, DPR 3. Use synthetic characters only. Record the browser version, surface dimensions and verified movement endpoints. Test the wilderness and eight towns including the relocated Four Fords approach at (1088, 1670).
2. Planned character work. Test exact raster reuse for equivalent unarmed motion while retaining all 24 timing slots, appearance, anchors, soles, gait, attack and equipment state. Compare pixels and metadata against the original. Exercise misses, retry, eviction and limits. Follow the [character register](../character-assets/README.md).
3. Planned scene work. Profile remaining drawing, visibility, lighting and label costs. Accept only measurable improvements that preserve draw order, interactions, combat and timing. Check day and night, desktop and phone captures, movement and overlapping targets.
4. Planned integration. Compare paired runs on the same host with alternating order. Separate arrival, stationary, first walk and immediate repeat. Measure five tiles out and back. Target 25% lower median town walking frame intervals and 60% fewer intervals over 100 ms per walking minute. Report p95 and travel time, open-area controls, misses, invalid samples and regressions. Check repeated visits, rotation, menus, SQL and combat. Emulated timings cannot establish physical iPhone touch latency, memory pressure or thermal performance.
5. Planned review. Record focused checks and clean exact-source receipts, review the combined diff and evidence and register eligible sources locally. No promotion or publication without approval of an exact verified package.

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

## Status

Plan approved and initial baseline captured. Desktop Chromium and phone WebKit Tallyport captures reviewed. Implementation and paired verification pending. Unpublished.
