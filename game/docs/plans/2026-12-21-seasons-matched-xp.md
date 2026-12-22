# W8 combat XP with matched town travel

**Study closed 22 December 2026 UTC.** The [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) kept the existing combat XP policy. The experimental adjustment remains a study only.

This follow-up uses the integrated runtime at `a098838336bdf72d03378fd68b462b7ce447e79e` and the existing [matched replay](../../test/balance/seasons-matched.md). It compares the native warrior and crafter presets with 20 seconds per SQL response, 90% correct answers and no scheduled interruptions. Combat uses physical stall sales, timed collection, eligible life recovery and native supply costs. The town return varies while the other modeled travel and trade terms stay fixed.

## Seed 16381

| Replay policy | Level 2, minutes | Level 50, hours | Level 70, hours | Operating g/h at hour 70 | XP/h at hour 70 |
|---|---:|---:|---:|---:|---:|
| Swords, zero-second return | 16.0 | 73.9 | 280.1 | 1,052 | 1,175 |
| Swords, 60-second return | 16.5 | 79.0 | 292.2 | 986 | 999 |
| Swords, 120-second return | 17.5 | 83.4 | 336.3 | 935 | 932 |
| Smithing, native work | 13.9 | 55.2 | 220.6 | 990 | 1,509 |
| Swords, legacy fast control | 14.4 | 58.3 | 218.5 | 1,554 | 1,461 |

Zero return is a sensitivity. The legacy fast control starts after the introduction and uses the legacy sales and supply model. Its value here is detecting changes to prior pacing. The matched cash comparison uses native presets on both paths.

The 120-second route and the fast control both earned most of their base combat XP after level 50 in the same raw enemy reward band of 50–74. That band accounted for 92% and 87% of their respective paced outcome XP before assistance, bonuses and cap clipping. Observed cap losses were 610 XP on the 120-second route and 552 XP on the fast control.

## Bounded probe

The local study wrapper tested a small extra reward on earned kills at levels 20–69. For a raw integer base reward and an existing paced award, the extra was the minimum of 30% of the paced award rounded to an integer, the integer part of (raw minus 28) divided by four, and the integer part of (124 minus raw) divided by four, floored at zero. The wrapper applies only to the study in memory. It awards nothing for time, sales or purchases and excludes low-value kills.

| Replay policy | Level 50, hours | Level 70, hours | Operating g/h at hour 70 | After-capital g/h at hour 70 | XP/h at hour 70 |
|---|---:|---:|---:|---:|---:|
| Swords, zero-second return | 69.6 | 233.3 | 1,024 | 255 | 1,332 |
| Swords, 60-second return | 80.3 | 272.0 | 775 | 731 | 938 |
| Swords, 120-second return | 84.5 | 265.9 | 770 | 714 | 911 |
| Swords, legacy fast control | 56.5 | 215.0 | 1,289 | 538 | 1,486 |

Level 2 occurred at the same time in every pair. Both realistic-return runs entered the level-70 band and reached level 50 later. At 120 seconds, operating income fell from 935g/h to 770g/h and accepted XP fell from 932/h to 911/h through hour 70. The zero-return probe also crossed a cap purchase within the 70-hour window and incurred materially more capital spending. The recorded cash differences come from the changed progression and purchases under the same prices, fees and gold rewards.

## Second seed

| Seed 74231 policy | Level 50 base / probe | Level 70 base / probe | Hour-70 operating g/h base / probe | Hour-70 XP/h base / probe |
|---|---:|---:|---:|---:|
| Swords, 60-second return | 77.3 / 72.8h | 292.6 / 252.6h | 1,038 / 1,046 | 1,060 / 1,208 |
| Swords, 120-second return | 84.4 / 82.6h | 310.4 / 274.3h | 1,006 / 878 | 913 / 907 |
| Swords, legacy fast control | 57.5 / 63.0h | 216.6 / 221.4h | 1,507 / 1,090 | 1,462 / 1,407 |

The second seed reaches level 50 sooner in both realistic-return runs with the probe. Both times still exceed 70 hours. On both seeds, the 120-second probe reduced operating cash through hour 70. The direction of change in the fast control's level-70 time varied by seed.

## Decision

- 2026-12-21. Retain the existing XP policy. The probe misses level 50 for both realistic return assumptions on both seeds. It reduces the 120-second route's operating cash and pushes the first seed's fast control farther below the level-70 band. The next matched comparison needs observed return legs and the actual route choices, sale cadence and earned equipment they support. Use the current ledger for gear, gold, accepted XP and capped XP. The current evidence covers modeled road durations and one combat discipline.
