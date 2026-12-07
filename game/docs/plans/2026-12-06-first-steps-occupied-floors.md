# First Steps occupied floors and foreground roofs

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

Based on integrated commit `86a68bb`. Review references include gallery floors 062, 104, 125, and 197, apartment floor 166, and partial roof coverage in floors 046 and 112.

## Render changes

The lower hall floor is drawn at its own elevation inside the gallery opening. The opening shows the original floor material and registered mats through a shadowed recess. Front walls and doors support the raised gallery at the actual landing elevation. The stair and well collision masks follow the existing venue plan.

An occupied regional room supplies a projected silhouette to overlapping foreground layers. Regional roofs keep their exterior texture outside that silhouette, and roof slices reuse one clip path per frame. The clip follows the active level and clears when the player leaves. Native door and stair entry, real window previews, and furniture placement still use their existing systems.

## Verification

Baseline captures reproduced the two defects through the native joystick, starting at the exterior entry tiles. Paired verification alternates the two builds in normal game views without the visual-test query flag. The focused regression also checks that the upper deck raster has no lower-floor extension and that the apartment cutaway clears again on exit.

### Native entry and settled frame timing

Paired desktop Edge captures used 1280×800 and normal game rendering. Each route began at the exterior approach, walked through the door with the native joystick, and climbed the native stair for galleries. The test alternated before and after order. Timings are a 39-interval sample after entering, without recording video. The videos were recorded on separate native runs.

| Room | Before median ms | Before p95 ms | After median ms | After p95 ms |
| --- | --- | --- | --- | --- |
| Four Fords cottage | 16.7 | 33.4 | 16.7 | 33.5 |
| Four Fords gallery | 16.7 | 17.3 | 16.7 | 17.2 |
| Kell gallery | 16.7 | 33.4 | 33.4 | 50.0 |
| Highwatch Map Room | 33.3 | 33.5 | 50.0 | 66.7 |
| Highwatch gallery | 33.3 | 33.5 | 33.4 | 50.1 |
| Aldermoot apartment | 16.8 | 33.5 | 16.8 | 33.4 |
| Aldermoot gallery | 33.3 | 33.4 | 33.3 | 33.4 |

The Aldermoot apartment stayed near 33.5 ms p95. Short samples varied in Kell and Highwatch. The maximum observed roof cache remained below its existing 16 MiB budget.

Three additional alternating Highwatch Map Room samples used 95 intervals apiece. The p95 was 33.4–33.5 ms before and 33.5 ms after. Hardware and workload variance still affect the short, settled scene measurements. These samples do not represent a physical phone.

### Local tests and evidence

The build, 54 focused Node tests, eight Chromium checks, and two WebKit checks passed. Coverage included the new native entrance and exit regression, physical stair round trips, real windows, measured door reveals, and facade continuity. Captures cover all seven flagged views. Before and after clips show the native Four Fords stair climb and Aldermoot apartment entry.

The queue handoff builds on the town rendering work and the integrated regional interior art. Furniture and chart placement are outside this change.
