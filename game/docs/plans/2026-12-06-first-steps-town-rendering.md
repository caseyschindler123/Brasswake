# First Steps town movement and rendering

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

- Base `cad86c7`
- Owner Town Movement & Rendering
- Local handoff through the Brasswake release queue

Actor silhouettes also drive interaction and building depth controls what appears in front of the player. This work therefore needs moving visual checks alongside performance and movement tests.

## Implementation

- Compare the same camera routes in all eight towns, first visit and repeat, using Edge at 844×390. Retain timing data, motion clips, and 390×720 and desktop captures. Keep diagnostic readbacks out of the timing passes.
- Store the existing building opacity threshold in a packed index when painting measured shells and regional roof rasters. Charge the index to each cache's memory budget. Keep door holes, clipped rooms and roof depth in the original geometry.
- Use a common town camera translation aligned to backing pixels. Rasterize fading foreground inside a scratch canvas while drawing the exterior of the reveal directly. Measure the projection through moving eaves, door leaves, and room previews.
- Keep composed actor frames within explicit count and byte limits. Charge the possible outline, mask, and mirror to the frame budget. Let incomplete frames retry when their assets arrive. Keep character sheet loading local to the character renderer so it does not invalidate building rasters.
- Keep up to 70 recently used surface chunks across ordinary relocations. Trim after the visible ground is requested. Restrict terrain blend readbacks to the region where the opacity stencil can touch the pixels.
- Allow active town movement to process a second swept step when a 50 ms frame is missed, with a 100 ms total cap and the normal controls and collision checks.
- Compare ground distance, projected displacement and stride phase for both bodies in all eight directions with the same build and bonuses. Verify normal collision and contact calibration. The authored stride can differ by body while the movement step uses the same ground speed.

## Verification

### Edge landscape timings

Headless desktop Edge, 844×390 at device scale 1. The fixture loads the normal game. It then pans two tiles out and back at each arrival using the same direction before and after. The two builds run in separate contexts in one browser and alternate order by town. First and repeat have 61 drawn frames each. The table gives frame interval median / p95 / worst in milliseconds. Readback diagnostics ran on a third pass. The Tallyport startup fixture already touches nearby ground, so its first measured pass includes the effect of retaining those chunks. Separate live walking samples cover normal simulation.

| Town | Start cell | First before | First after | Repeat before | Repeat after |
| --- | --- | --- | --- | --- | --- |
| Tallyport | 310, 931 | 53.7 / 141 / 564.1 | 52.6 / 143.5 / 390 | 35.6 / 53.7 / 54 | 35.5 / 36.4 / 53.8 |
| Brackwater | 629, 1020 | 36 / 160.2 / 1017.9 | 53.2 / 303.7 / 878.8 | 34.8 / 36.1 / 36.5 | 35.6 / 54.1 / 143.1 |
| Haverly | 564, 773 | 18.2 / 70.9 / 426.2 | 35.1 / 89 / 428.1 | 18 / 35.7 / 36.5 | 18.1 / 36 / 36.3 |
| Four Fords | 342, 703 | 35.2 / 89.9 / 604.3 | 35.5 / 88.8 / 482.5 | 18.1 / 36.1 / 36.2 | 35 / 36.2 / 53.4 |
| Cinderwick | 94, 518 | 34.8 / 106.5 / 639.8 | 35.3 / 89.1 / 640.6 | 18 / 36 / 53.1 | 18 / 35.8 / 36.6 |
| Kell | 604, 435 | 35.8 / 375.2 / 871.1 | 36.3 / 355.8 / 799.3 | 18 / 35.7 / 35.8 | 18.1 / 36 / 36.2 |
| Highwatch | 636, 153 | 35.2 / 123.9 / 764.8 | 36.2 / 125 / 928.7 | 18.1 / 35.8 / 36.2 | 35.5 / 36.2 / 36.6 |
| Aldermoot | 322, 205 | 18.1 / 160.6 / 515.5 | 18.2 / 161.2 / 571.5 | 17.9 / 35.5 / 52.8 | 18 / 35.8 / 36.2 |

Tallyport repeat p95 fell from 53.7 ms to 36.4 ms, and its worst first-pass interval fell from 564.1 ms to 390.0 ms. Tallyport shell probe readbacks went from 60 to zero in the diagnostic pass. First-pass p95 improved in Four Fords, Cinderwick, and Kell. Cold spikes remain, and Brackwater, Haverly, and Highwatch warrant further attention. Cached actor frames reached 642 and 15.4 MiB during the run, including conservative space for outlines and masks.

### Live walking through crowded streets

Three real requestAnimationFrame walks at each architect approach, using the normal four-tile waypoint path out and back. Both builds covered 4.00 tiles each pass. Samples ran after the focused browser suites. The table gives the median across the three runs.

| Town | Start cell | Route seconds before | Route seconds after | Frame p95 ms before | Frame p95 ms after | Frames over 50 ms before | Frames over 50 ms after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tallyport | 322, 929 | 7.34 | 3.41 | 142.8 | 106.4 | 67 | 46 |
| Haverly | 562, 760 | 5.14 | 3.33 | 106.5 | 72.1 | 66 | 44 |

Live travel gains combine lower frame times and less lost simulation time. In an induced 80 ms frame the old loop processed 50 ms and lost 37.5% of the expected ground, while both bodies in the new loop matched the 80 ms distance. A 160 ms stall still processes only 100 ms to bound catch-up.

### Source of the stalls

On the crowded Tallyport route, composed character frames fell from 224 to 53 on repeat. Time inside that work fell from 1,431 to 385 ms across 61 frames. The first pass built eight terrain chunks instead of 20 because already painted chunks stayed in the cache. On the crowded Haverly first pass, terrain chunk painting fell from 992 to 496 ms and regional roof work from 513 to 123 ms across the route. Foreground reveal readbacks in the Haverly diagnostic pass went from 145 to zero.

These diagnostics include timing hooks, shape generation, and locally scheduled asset loads. The timing tables use separate uninstrumented passes.

### Movement parity

The joystick checks ran the normal movement step for thirty 1/60-second steps per body, pace, and heading from the same level Tallyport cell. Both builds matched paired ground and screen displacement to floating-point precision. Ground distances were 0.6142 tiles walking and 1.5595 tiles running. Screen distances ranged from 13.90 to 27.80 CSS pixels walking and 35.29 to 70.58 running across projected headings. Walk cycles reached 0.484 and 0.508 for the two bodies, and run cycles reached 0.714 and 0.750. Those phases follow each body’s authored stride with the same travel pace.

### Local checks

The final build passed 59 focused Node tests, eight phone Chromium tests, and two phone WebKit tests. The browser checks covered circular reveals, live window occlusion, crossing real doors, camera alignment, terrain blends, and walking all eight headings. The terrain pixel hashes matched exactly at the eight sampled arrival chunks. The motion recordings and the 390×720, 844×390, and 1280×800 captures were reviewed locally. The eight-town timing run uses desktop Edge, with phone dimensions supplied by the fixture. Physical phone performance remains unverified.
