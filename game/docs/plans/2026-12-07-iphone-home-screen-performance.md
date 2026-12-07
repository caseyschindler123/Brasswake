# iPhone Home Screen frame timing

Published December 7, 2026 UTC. The narrower patch shipped. The timing evidence uses desktop-hosted WebKit. Physical iPhone 14 Home Screen behavior and sustained 60 Hz remain unverified. [Overnight Iteration release record](../RELEASE_HISTORY.md#overnight-iteration)

## Runtime

- The world and overlay keep their established backing scales through rotation and zoom. Resize only the canvases whose backing dimensions changed.
- Calculate creature sight when awareness or pursuit can use it. Chasing creatures retain their sight checks at every distance. Check combat-label geometry before tracing sight. Reject offscreen labels before doing their height and occlusion calculations.
- Settings → Frame timing starts a local capture. Play, reopen Frame timing and choose **Stop and copy report**. Capture holds up to 3,600 active scene intervals in memory. A pause or visibility change breaks the interval chain. Clipboard fallback exposes the selectable report. The report includes a build ID and the start and end viewport, canvas backing sizes and safe-area values. No route, save or character fields are included.

The first prototypes also changed cold-chunk painting, minimap cache retention and window and actor culling. Those experiments remain out of the final patch. The narrower patch kept Brackwater’s repeated-walk p95 within 1 ms of baseline in both quiet-host rounds at 11% utilization (78 → 79 ms and 76 → 75 ms). Idle p95 improved from 74 → 69 ms and 77 → 73 ms. It finished both routes at the same endpoint in 8.32–8.36 seconds.

## Benchmark

Build the two revisions to separate output directories. Start `node test/server.js` for each with `BW_DIST` set to its build and `BW_TEST_PORT=0` to allocate a loopback port. Set `PLAYWRIGHT_BROWSERS_PATH` to the installed browser directory and run `node test/iphone-frame-times.cjs URL URL` from `game/`. The default measures three repeats in each orientation and alternates build order by town and repeat. `BW_FRAME_RUNS`, `BW_FRAME_VIEW` and `BW_FRAME_TOWNS` select smaller local samples. `BW_FRAME_SCREENSHOTS` optionally writes captures after the timed walk.

A fresh touch context starts a character and skips the guided arrival. Tallyport terrain near landfall can already be warm. The benchmark relocates to a town, records the arrival through the end of the banner and fade, then follows an out-and-back path twice in the scene loop. The report includes the actual cells and distance, delivered frame intervals, median, p95, worst and the number over 50 ms. Relocation is a test fixture. The movement step still checks clearance and advances the actor normally. A timed pass excludes screenshots and instrumentation. The optional diagnostic pass uses `BW_FRAME_DIAGNOSTICS=1` with `?frame_diagnostics=1` on both URLs.

The target is sustained 60 Hz with no repeatable intervals above 50 ms on the physical iPhone 14. Desktop WebKit reproduces the requested CSS sizes and DPR. iOS Home Screen compositor behavior, physical safe areas, thermals and clipboard authorization require physical-device review.

The submitted source passed five WebKit tests covering copied reports through rotation and simulated visibility changes, moving camera alignment, workers seen through apertures, the circular doorway reveal and dungeon walls blocking awareness. The build and 56 focused Node cases passed. The rejected terrain experiment’s lattice comparison matched 124,416 direct noise samples at the eight arrival cells and the negative grid margin.

### All-town comparison

One exploratory pass per build, orientation and town in Windows Playwright WebKit 27.2 on an AMD Ryzen AI 9 HX PRO 370 with Radeon 890M. This first prototype used an opaque world context. Build runs were consecutive and overlapped other local checks, so changes in host load can affect the comparison. Values are median / p95 / worst frame interval in milliseconds. The benchmark reused the same nominal 10-tile route in each pair. Measured repeat distance was 9.96–10.00 tiles in the baseline and 9.89–10.00 tiles in the prototype. Distance is sampled from actor position at delivered callbacks.

| Town | Viewport | Arrival | Repeated walk | Repeat intervals over 50 ms |
| --- | --- | --- | --- | --- |
| Tallyport | 390×844 | 107 / 163 / 929 → 92 / 121 / 715 | 119 / 142 / 152 → 115 / 131 / 142 | 84 → 84 |
| Brackwater | 390×844 | 129 / 163 / 873 → 106 / 157 / 807 | 88 / 110 / 166 → 89 / 154 / 185 | 95 → 94 |
| Haverly | 390×844 | 77 / 95 / 548 → 117 / 179 / 817 | 73 / 90 / 98 → 124 / 168 / 208 | 111 → 84 |
| Four Fords | 390×844 | 90 / 112 / 642 → 116 / 166 / 825 | 84 / 119 / 254 → 98 / 119 / 273 | 98 → 86 |
| Cinderwick | 390×844 | 97 / 120 / 607 → 117 / 263 / 803 | 89 / 111 / 121 → 110 / 126 / 146 | 95 → 85 |
| Kell | 390×844 | 95 / 124 / 448 → 132 / 231 / 624 | 76 / 98 / 105 → 118 / 144 / 157 | 110 → 92 |
| Highwatch | 390×844 | 99 / 161 / 673 → 100 / 194 / 698 | 96 / 114 / 251 → 137 / 175 / 409 | 89 → 84 |
| Aldermoot | 390×844 | 96 / 132 / 576 → 125 / 164 / 870 | 90 / 105 / 131 → 90 / 119 / 172 | 93 → 94 |
| Tallyport | 844×390 | 119 / 144 / 1198 → 91 / 112 / 876 | 117 / 148 / 171 → 91 / 119 / 143 | 84 → 92 |
| Brackwater | 844×390 | 137 / 202 / 989 → 152 / 288 / 998 | 137 / 173 / 182 → 149 / 185 / 212 | 84 → 84 |
| Haverly | 844×390 | 85 / 136 / 787 → 98 / 152 / 1108 | 92 / 120 / 127 → 96 / 116 / 127 | 91 → 88 |
| Four Fords | 844×390 | 103 / 133 / 752 → 83 / 112 / 577 | 161 / 244 / 529 → 80 / 98 / 203 | 84 → 103 |
| Cinderwick | 844×390 | 172 / 213 / 1007 → 138 / 202 / 1202 | 149 / 184 / 207 → 125 / 154 / 169 | 84 → 84 |
| Kell | 844×390 | 139 / 206 / 546 → 83 / 129 / 414 | 111 / 154 / 230 → 80 / 101 / 150 | 94 → 110 |
| Highwatch | 844×390 | 141 / 201 / 793 → 73 / 95 / 505 | 159 / 188 / 389 → 79 / 108 / 218 | 84 → 101 |
| Aldermoot | 844×390 | 124 / 195 / 890 → 72 / 94 / 461 | 135 / 159 / 253 → 91 / 116 / 132 | 84 → 91 |

Tallyport improved in both orientations. Haverly’s portrait p95 increased from 90 to 168 ms and Brackwater’s landscape p95 increased from 173 to 185 ms. All candidate samples had recurring intervals over 50 ms. Smaller counts can reflect fewer delivered frames, so compare the intervals and total route times as well.

An alternating portrait rerun put Tallyport’s repeated-walk p95 at 100 → 107 ms and Haverly’s at 122 → 175 ms. The measured repeat distance was 9.93 → 9.93 tiles in Tallyport and 9.95 → 9.97 in Haverly. Tallyport repeat elapsed time was 8.38 → 8.41 seconds, and Haverly was 8.93 → 12.80 seconds. Both runs ended on their starting cells. The two arrival chunk hashes matched before and after in both towns. These runs leave the 60 Hz target open.

### DPR and render costs

`node test/iphone-render-profile.cjs URL URL` reuses one seeded playable state and profiles stationary views at 390×844. `BW_PROFILE_MODE=matched` alternates the normal baseline, revised candidate and a candidate with scene-only backing reduced from three to two pixels per logical unit. The cap exists in the diagnostic fixture. `BW_PROFILE_MODE=surfaces` keeps the browser at DPR 3 and varies the overlay backing independently to separate it from the world surface. The lower-resolution overlay is a diagnostic configuration. `BW_PROFILE_MODE=verify` alternates uninstrumented native-scale builds, waits up to 30 seconds per scenario for host utilization at or below 25%, and records observed load and route completion.

| Device DPR | Haverly idle p95 | Brackwater idle p95 | Tallyport idle p95 | Mean draw range | Mean simulation range |
| --- | --- | --- | --- | --- | --- |
| 1 | 47 ms | 48 ms | 48 ms | 18.6–23.9 ms | 4.4–5.1 ms |
| 1.5 | 55 ms | 54 ms | 72 ms | 20.6–27.9 ms | 4.0–4.6 ms |
| 2 | 55 ms | 60 ms | 56 ms | 22.7–27.0 ms | 4.0–5.4 ms |
| 3 | 77 ms | 84 ms | 90 ms | 22.3–30.1 ms | 4.2–5.2 ms |

The world canvas was 582×1200 at DPR 1, 2 and 3, and 585×1200 at DPR 1.5 due to a one-CSS-pixel stage width rounding difference. The overlay grew from 388×799 at DPR 1 to 1164×2397 at DPR 3. Warm draw time included actor-frame composition (3–10 ms mean per frame at DPR 3) and silhouettes (about 7 ms mean per frame). Each baseline 36-frame idle sample called the sight-line function 92,520 times. Instrumented stacks are inclusive, and time outside the markers includes browser scheduling and presentation. The difference cannot identify GPU time.

At fixed browser DPR 3 in Haverly, blank-page p95 was 16–17 ms while game idle p95 was 74 ms with native overlay backing. Reducing only overlay backing to DPR 2 or 1 produced p95 of 93 and 89 ms. The synchronous overlay-clear call averaged at most 0.03 ms per frame. With the world reduced to 388×800 and the overlay retained at 1164×2397, idle p95 was 70 ms and mean draw time fell from 19.0 to 16.3 ms. Host-wide CPU load ranged from 11% to 14%. The renderer string exposed by WebGL was “Apple GPU” on this Windows installation, so it cannot establish the Canvas 2D backend.

The cap made fine roof patterns coarser in Haverly and did not consistently improve walking. The two alternating rows per town below record the original p95 comparison at native overlay DPR, with a fixed 10-tile path. Host load ranged from 11% to 74%. The cap and the trial of an opaque world context remain outside production.

| Town | Baseline walk p95 | Revised walk p95 | Scene-only cap walk p95 |
| --- | --- | --- | --- |
| Haverly | 100 / 108 ms | 90 / 121 ms | 125 / 140 ms |
| Brackwater | 82 / 77 ms | 99 / 108 ms | 88 / 147 ms |
| Tallyport | 137 / 94 ms | 73 / 90 ms | 72 / 161 ms |

The revised Haverly stationary diagnostic made zero sight-line calls in its 36-frame sample and averaged about 3.0 ms simulation time. The baseline tested sight against all creatures, including those outside notice range. Chasing, combat displays and contact checks retain sight for applicable targets. The narrower revision also skips offscreen label height and occlusion work.

The uninstrumented native-scale rerun used alternating build order, 11%–22% observed host utilization and the same seeded state. Across both rounds every 10-tile route returned to the starting cell. The candidate sampled 9.95–10.00 tiles and took 8.35–8.45 seconds. The baseline sampled 9.97–10.00 tiles and took 8.35–8.53 seconds. Haverly’s earlier 12.80-second result did not recur after revision.

| Town | Baseline idle p95 | Revised idle p95 | Baseline walk p95 | Revised walk p95 |
| --- | --- | --- | --- | --- |
| Haverly | 72 / 87 ms | 72 / 71 ms | 81 / 105 ms | 75 / 74 ms |
| Brackwater | 82 / 78 ms | 75 / 70 ms | 83 / 90 ms | 105 / 73 ms |
| Tallyport | 88 / 88 ms | 97 / 80 ms | 82 / 93 ms | 80 / 85 ms |

Every broad-candidate idle and walk interval in these three routes exceeded 50 ms. Terrain stayed capped at 70 chunks, and composed actors stayed within the 16 MiB budget. These local WebKit results establish repeatable Haverly and Tallyport walk p95 improvements and a mixed Brackwater walk result for that candidate.

### Narrow patch and shell-strip check

Two further uninstrumented rounds alternated the baseline and narrow patch at 10%–11% host utilization. Every route covered the full nominal 10 tiles and returned to its starting cell. Sampled candidate distance was 9.96–10.00 tiles. Haverly took 8.40 seconds in each candidate run, and Tallyport took 8.47 seconds. All measured candidate frames still exceeded 50 ms.

| Town | Idle p95 baseline → candidate | Walk p95 baseline → candidate | Worst walk interval baseline → candidate |
| --- | --- | --- | --- |
| Haverly | 77 → 74, 76 → 69 ms | 78 → 73, 82 → 73 ms | 90 → 81, 92 → 78 ms |
| Brackwater | 74 → 69, 77 → 73 ms | 78 → 79, 76 → 75 ms | 88 → 95, 89 → 87 ms |
| Tallyport | 76 → 72, 81 → 78 ms | 75 → 72, 78 → 72 ms | 94 → 158, 135 → 145 ms |

Tallyport’s two candidate peaks landed 3.60 and 3.86 seconds into the route. The baseline completed those two walks in 8.36 seconds each. That tail and the recurring slow frames remain relevant even with the p95 improvement.

An isolated Tallyport comparison switched only the new shell-strip cull. Both full routes ran at 10%–12% host utilization. With the cull, repeat p95 was 80 and 78 ms, and the worst frames were 205 and 87 ms. With all strips drawn, p95 was 78 and 77 ms, and worst was 81 and 84 ms. Completion time was 8.33–8.38 seconds with all strips and 8.39–8.45 with the cull. The submitted patch retains the original shell-strip drawing. Its walk samples still exceeded 50 ms in this environment.

## Furnishing integration

Use identical populated interiors and furniture placements on both sides of the renderer comparison. `BW_FRAME_PILOT_INTERIORS=1` selects the upper Pilots’ chart loft and Crystal Archive gallery from the local furnishing pilot. The same room inventory and collision are present with and without the renderer patch. Keep static room cache validity tied to instance, floor, artwork and the room's layout revision. Animate doors and residents and update placement previews independently. The layout and acceptance of the integrated workload remain with the Coordinator.

The matched public-room pilot used `eb859ff4` on both sides. The Tallyport route fixture found no two-step straight path across the upper landing, so it measured 60 stationary intervals. Repeat p95 was 64 → 71 ms. Kell’s gallery had seven pieces and supported the moving route. Repeat p95 was 80 → 73 ms across a nominal 10 tiles, with 9.99 → 9.98 sampled tiles and both walks ending on the same upper floor.

The matched housing builds used integrated source `12dc2ecf` and the same source with the renderer patch. The merge preserves the housing-specific paint callback before applying image culling. Housing replaces the home reference and evicts that home’s aperture rasters on a successful furnish edit.

Both DPR 3 WebKit portrait tests passed. The fixture placed a table and cup, moved and rotated the table, and compared the table transform and cup record again after reload. It placed a wall frame and a sword as extra furnishings before reloading. At each checkpoint the fixture placed the same resident in the room, confirmed the resident rendered, and checked that the character could reach the resident from inside while the wall blocked reach from outside. The resident is a test fixture recreated after reload. The test also kept the existing item recovery and save-failure assertions.

| Occupied home, 390×844 | Baseline median / p95 / worst | Candidate median / p95 / worst |
| --- | --- | --- |
| Table and cup before the move | 130 / 184 / 281 | 118 / 142 / 155 |
| Table and cup after the move and turn | 123 / 137 / 164 | 119 / 144 / 231 |
| After reload with four pieces | 118 / 140 / 203 | 86 / 112 / 139 |

Each occupied-home sample contains 60 delivered frame intervals while inspecting the room. All 60 exceeded 50 ms in every sample. The timing captures exclude editing and save/load time. The narrower patch also passed the exact housing test on `12dc2ecf`, including move, rotation, reload, resident visibility, item recovery and rollback from a failed save. Its p95 values were 68, 76 and 71 ms across the three checkpoints under a later host load. Compare the matched values above for the first experiment and treat the later housing samples as absolute timings.
