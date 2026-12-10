# Eightfold release CI baseline

This record covers the first attempt of 14 exact full Pages candidates on December 9–10, 2026. It uses official job intervals, archived reporter lines and exact selection receipts. It excludes independent repair probes and the second 7ce hosted attempt from the primary totals. The final candidate was canceled by the operator. No candidate in this series obtained the verified hosted receipt. [Reproduce the measurements](ci-metrics.md)

| Candidate | Actions run | Wall minutes | Browser runner hours | Passed | Failed | Skipped | Unreported |
|---|---:|---:|---:|---:|---:|---:|---:|
| f99c5260 | 48260718051 | 107.4 | 15.39 | 1,175 | 204 | 24 | 1 |
| 4bc358c1 | 48320250865 | 92.3 | 15.11 | 1,346 | 5 | 24 | 32 |
| 77cdd859 | 48344846019 | 120.3 | 16.13 | 1,382 | 4 | 24 | 0 |
| ea2038e6 | 48372257127 | 111.5 | 15.83 | 1,384 | 2 | 24 | 0 |
| 025052b4 | 48396570372 | 107.3 | 16.56 | 1,379 | 7 | 24 | 0 |
| e51b4091 | 48417431112 | 116.5 | 16.28 | 1,390 | 2 | 24 | 0 |
| 7cebdabe | 48437285330 | 119.7 | 15.15 | 1,392 | 0 | 24 | 0 |
| d65e6aa5 | 48463360739 | 103.9 | 14.69 | 1,362 | 36 | 24 | 0 |
| cf86cb1d | 48482120407 | 91.5 | 14.95 | 1,397 | 1 | 24 | 0 |
| ee91e8ad | 48496683040 | 120.4 | 15.46 | 1,395 | 3 | 24 | 0 |
| 1591adc5 | 48517877834 | 112.4 | 15.46 | 1,396 | 2 | 24 | 0 |
| c0185628 | 48539211548 | 116.7 | 15.01 | 1,281 | 1 | 22 | 118 |
| c8425782 | 48560218394 | 119.3 | 15.92 | 1,396 | 2 | 24 | 0 |
| c04fedc6 | 48586246202 | 44.6 | 8.82 | 939 | 1 | 16 | 466 |

## Execution costs

The candidate attempts consumed 24h44m of summed wall time during a 32h15m calendar span. Median wall time was 111.5 minutes and p90 was 119.7 minutes. The 168 browser jobs occupied 210h46m, of which 206h50m, or 98.1%, were inside the verification step. Checkout, Node and npm used 58m35s, explicit per-shard game builds used 3m33s, engine installation used 1h55m46s, and evidence upload used 49m41s. Median engine install was 28 seconds and the maximum was 1,012 seconds. Core passed 915 checks on each candidate and its median job time was 4m31s. The verification step includes test-server and test-fixture work, so these stage totals do not isolate renderer CPU time.

Of 19,827 planned browser case-profile executions, 19,210 have terminal reporter markers. They comprise 18,614 passes, 270 failures and 326 skips. The 617 unreported outcomes comprise 466 after c04 cancellation, 118 after c018 engine setup failed, 32 across 4bc capacity cancellations and one on f99. The f99 attachment proved an additional failure without a reporter marker. That case remains in the unreported count.

## Failure concentration and repair coverage

The initial f99 run produced 204 of the 270 failure markers. The leading sources across all attempts were `world-buildings.js` (33), `venues.js` (31), `dungeons.js` (27), `living-world.js` (21) and `regional-towns.js` (21). Later rounds repeatedly exposed fixture placement or lookup, state/readiness races, timeouts, paint controls and offline/browser interactions. Separate failures by profile, file and first failing assertion. Group setup exits, cancellations, hosted transport and game assertions independently.

Repeated passing observations accounted for 185.80 case-hours across 1,401 case-profile identities, or 90.5% of timed case execution. `journeys.js` supplied the slowest profile-specific observations, reaching a 600-second p90. Those totals measure repeated evidence. They do not establish which checks an impact policy may omit. The primary comparisons found 26 mixed-outcome case-profile identities across byte-identical runtime with different fixture-tree fingerprints. No same-SHA mixed pair is inferred from the 14 primary attempts, which have distinct commits.

The repair workflow recorded 53 dispatches using a validator context from these candidates across 12 candidate SHAs. Forty-four succeeded and nine failed; median dispatch wall time was 4m40s. This inventory counts workflow contexts. It does not establish each probe's selected case set. For example, the exact household WebKit and farm Desktop probes each passed before c04. The full c04 partial logs show both repairs passing again and a different timber paint control failing. Addresses for local repair include native engine/profile parity, existing suite-neighbor rehearsal, true slot/scene readiness, stable active-atlas fixtures and scene/PNG/trace review under load. A passing focused probe closes evidence for its selected failure. It does not measure a neighboring scenario, cumulative contention, or hosted asset delivery.

The first 7ce attempt passed all prepublication browser checks and deployed, then passed seven of eight hosted checks. Its separate deploy-job retry did not republish and passed six of eight. Both missed the offline download deadline and the retry also encountered a saved-game interaction before readiness. Local-server cold restore evidence and public remote download evidence cover different paths. The prior verified release stayed in force for verification purposes.
