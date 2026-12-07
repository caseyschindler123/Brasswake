# First Steps town performance follow-up

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

The follow-up starts from integrated commit `7b2a6fe`. It depends on the original town rendering change, queued as `0cc12ff`. The normal-game benchmarks use Edge at 844×390 with the visual-test query flag removed.

## Findings and changes

- An active Tallyport waypoint planned three routes in 68 rendered frames. A Haverly arrival with an existing waypoint planned once. The compass already reuses its route while the player follows it. Route guidance stays on that path.
- Edge reported hardware-accelerated Canvas 2D with the Radeon 890M D3D11 renderer. Terrain painting mixed canvas draws and pixel reads. The candidate keeps the overworld chunk and the two Kell blend buffers in software so the renderer can reuse them without transferring each intermediate operation between backends.
- A fully faded overworld entry now paints one missing terrain chunk per draw while the regional asset requests run. Terrain requests, the regular movement step, and the fade timer follow the normal game flow.
- The earlier actor cull allowed a full costume cell in either direction from the actor's feet. For registered idle and movement, screen-space culling now checks the full cell relative to its authored origin. Equipment and hair fit inside that cell. The shadow and painted outline have extra margin. Combat actions keep a conservative envelope, and mounted or currently labeled actors retain their existing culling exception.

## Verification

### Normal-game Edge measurements

Two browser contexts used one Edge process with hardware acceleration at 844×390. The before and after order alternated between towns. Test setup selected the architect approach and the visible benchmark used the ordinary scene loop and waypoint movement. Measurements ran without the visual-test query flag or the timing wrappers used for diagnosis.

The first 30 frames after each arrival are shown as median / p95 / worst intervals in milliseconds. The startup fixture already touched neighboring ground in Tallyport.

| Town | Start cell | Before | After |
| --- | --- | --- | --- |
| Tallyport | 322, 929 | 36 / 71.9 / 242.5 | 53.2 / 72.4 / 155.08 |
| Haverly | 562, 760 | 71.2 / 555.8 / 1116.3 | 54.2 / 196.6 / 482.8 |
| Kell | 632, 440 | 54.3 / 374.4 / 2417.8 | 53.8 / 214.4 / 439.01 |
| Aldermoot | 325, 190 | 35.5 / 125.4 / 1413.7 | 106.1 / 215.1 / 572.5 |

The routine real walk was four tiles out and back. Each figure is the median of three walks.

| Town | Route seconds before | Route seconds after | Frame p95 before | Frame p95 after |
| --- | --- | --- | --- | --- |
| Tallyport | 3.39 | 3.42 | 89.3 | 72.5 |
| Haverly | 3.42 | 3.33 | 73.0 | 88.8 |

The worst sampled arrival frame dropped in all four towns. Aldermoot and Tallyport had a higher first-pass p95, and the walk gains varied by town. Sustained Haverly p95 increased in this run. Cold texture and actor work still produced visible spikes. These samples describe the local Radeon desktop and a phone-sized viewport.

### Focused checks

The build, 78 Node tests, eight Chromium tests, and two WebKit tests passed. Browser coverage included visible worker windows, character rendering, all eight running headings, the Map Room compass, coastal blends, and the Aldermoot plaza.

In separate diagnostic walks, frame composition fell from 231 to 141 calls on a Tallyport repeat and from 87 to 22 on the corresponding Haverly repeat. The per-frame work still depends on the actors visible along each route. The renderer uses the same terrain and character cache limits. These changes leave the movement and game clock code intact. Sixteen induced movement spikes matched the integrated baseline exactly.

Seven of eight sampled terrain chunks matched byte for byte. In the Kell sample, 92.9% of 147,456 pixels matched exactly. Two pixels differed by more than four in any channel and the maximum observed channel delta was five. The Kell landscape captures retained the eaves, cobbles, worn paving edges, and water detail.
