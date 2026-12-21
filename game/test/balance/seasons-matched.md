# W8 matched starts, time, and realized cash

December 21, 2026. Study-only comparison on integrated source `68719c6c161e7c75c17705c3fa9e13bc079bc7aa`. Earlier controls and the first earned-income comparison remain in [the income study](seasons-income.md).

## Replay

The early and 71-hour cohorts use the same three independent seeds, 16381, 74231, and 91019. The 330-hour cap study uses seed 16381. The acquisition snapshots the supplied source, installs the study files into that snapshot, and runs one case at a time. Supply a fresh output path each time.

~~~powershell
$driver = 'game/test/balance/seasons-acquire.cjs'
$sha = '68719c6c161e7c75c17705c3fa9e13bc079bc7aa'
foreach ($scope in 'early','windows','gates') {
    node $driver matched $scope $sha "work/w8-matched/$scope.json"
    node $driver run "work/w8-matched/$scope.json" final . $sha "work/w8-matched/$scope"
}
node game/test/balance/seasons-matched-summary.cjs work/w8-matched/summary.json work/w8-matched/early/arm.json work/w8-matched/windows/arm.json work/w8-matched/gates/arm.json
~~~

## Controls and accounting

The preset comparisons begin at level 1 and 30g with the native Crafter's 40 Smithing and 30 Carpentry, or the Warrior's 40 Swordsmanship and 30 Healing. Swords starts with the common starter weapon and standard starting consumables. The zero-rank sensitivity clears the entire starting skill sheet on both paths and reserves the 70 unspent creation skill points. Later earned points and natural training can raise the working rank. The combat replay bypasses interactive introduction and assigns the story flags required for the coached route. No 25g introduction payment or uncommon weapon is added to these matched cases. The older post-introduction combat control and scripted-rest work policy remain separately runnable.

Calibrated work uses the observed 60 seconds of credit per roughly 62 seconds of movement, 12 seconds to accept, eight seconds for the return and review, and 20 seconds per SQL response. An uninterrupted case has zero scripted rest. Employer denial, field search, carrying back genuine samples, and buyer time still enter the clock. Botanical deliveries pay once from actual harvested stock. The integrated source allows delivery when the field XP window is exhausted, so the replay preserves the handover and awards zero XP for that harvest. Issued smithing uses employer-owned stock and reports wages. It does not count the issued output as a separate sale.

The paused cases add 45 seconds after each block of three SQL submissions while further responses remain. Work applies it before the next response. Combat counts the actual number of answer attempts and applies the accumulated interruptions at encounter settlement. Interrupted time earns zero employer credit and does not speed surface replenishment or the regional buyer clock. Browser measurements establish work movement and UI response overhead. Human decision and response time remain replay inputs.

The physical combat trade route holds the item in the bag until a public stallkeeper visit. It uses the runtime resale appraisal, the regional merchant budget of 2,500g per 12 productive minutes, and the limit of 24 gear items in that interval. Equipment, reserved, quest, charter and other ineligible items receive no sale receipt. Each eligible sale consumes its specific item once. Retained inventory earns zero cash. The ledger separates coins collected, settled gear, healing and supplies, and purchases. Supply prices follow native town quotes. Capital is deducted in the second cash view.

Travel continues to be modeled. The default charges 120 seconds to return to town, 12 seconds per trade, eight seconds to collect ordinary victory loot, and the campaign's existing outward road, floor, search and recovery times. The early near-market sensitivity removes the 120-second return leg while keeping merchant rules and the other time costs. Ordinary eligible camp and dungeon lives enter the route once per available life. The replay uses the native dungeon alive check and modeled ordinary surface recovery. Each reported ledger owns exactly one seed and one campaign. Its time categories and ending purse reconcile with the events.

The summary records settled cash through hours 1, 5, 10, 20, 40, 60, and 70. A shorter run leaves later windows empty. It preserves native level, rank, XP and cap snapshots and groups time, cash and XP by level and rank band. A horizon may end after the last in-flight combat action, so the report uses the exact checkpoint rather than the entire short overrun.

## Five-hour controls

| Policy | Operating g/h | g/h after capital | Accepted XP/h |
|---|---:|---:|---:|
| Swords, post-introduction legacy control | 714 | 608 | 468 |
| Swords, native preset with legacy sales and supplies | 689 | 565 | 460 |
| Swords, native preset with near-market sensitivity | 457 | 376 | 334 |
| Swords, native preset, physical market | 271 | 209 | 247 |
| Smithing, native preset with scripted rest | 386 | 386 | 152 |
| Smithing, native preset with uninterrupted work | 579 | 579 | 267 |
| Smithing, true zero with uninterrupted work | 344 | 344 | 279 |
| Swords, true zero with uninterrupted work | 60 | 60 | 92 |
| Botanical contracts, true zero with uninterrupted work | 365 | 365 | 176 |

Changing the starting purse and weapon alone lowered the legacy combat rate by 25g/h. Adding timed trade, loot collection and native merchant settlement lowered it by a further 232g/h in the near-market sensitivity. The 120-second return journey lowered it by another 186g/h under the same merchant policy. Removing the smith's repeated rest raised operating income by 193g/h. Gear sale restrictions and travel feed back into gear purchases, survival and the hunts a player reaches, so the differences apply to whole policies. Early trainee parity claims are especially sensitive to these assumptions.

## Earned cash and progression

Medians at the 60- and 70-hour checkpoints. Operating income includes consumed supplies and healing. After-capital rates deduct gear purchases.

| Start and policy | 60h g/h operating / after capital | 70h g/h operating / after capital | Level / rank at 70h | XP/h through 70h |
|---|---:|---:|---:|---:|
| Smith preset, uninterrupted | 944 / 944 | 988 / 988 | 52 / 100 | 1,506 |
| Swords preset, uninterrupted | 862 / 830 | 936 / 891 | 41 / 93 | 922 |
| Smith preset, interrupted | 884 / 884 | 933 / 933 | 52 / 100 | 1,470 |
| Swords preset, interrupted | 490 / 462 | 574 / 549 | 30 / 80 | 490 |
| Smith zero, uninterrupted | 913 / 913 | 958 / 958 | 52 / 100 | 1,499 |
| Swords zero, uninterrupted | 168 / 126 | 276 / 270 | 25 / 75 | 333 |
| Botanical zero, uninterrupted | 738 / 738 | 770 / 770 | 35 / 85 | 672 |
| Smith zero, interrupted | 851 / 851 | 900 / 900 | 51 / 100 | 1,459 |
| Swords zero, interrupted | 51 / 50 | 65 / 58 | 12 / 62 | 75 |
| Botanical zero, interrupted | 699 / 699 | 731 / 731 | 34 / 84 | 633 |

The matched preset policy reverses the prior annual profession deficit. At 60 hours, operating smith income exceeded swords by 1.3–9.8% across the three matched seeds. The difference between median after-capital rates was about 14%. Their rank and XP still diverge. The interrupted preset swords runs accrued about 18.5 hours of interruption time over the 71-hour replay, compared with about 3.2 hours for smithing. Combat has many more SQL submissions, so the same per-submission interruption changes the two routes by different amounts.

Across the three uninterrupted preset swords runs, 398–465 gear items settled once per campaign. They generated 20,895–24,296g in sales against 52,724–58,379g in collected coins over the full run. Buyer caps never refused a sale on the sampled cadence. Supply and healing cost 10,966–12,330g and gear purchases cost 2,496–4,120g. The median replay spent about 33.5 hours answering SQL, 30 hours in travel, and five hours collecting loot. The zero-start botanical cohort surrendered a median 213 actual samples across its 71-hour session. Allowances contributed a median 2,618g to delivery wages. Unsold stock contributes no projected income.

## Level gates

The 330-hour preset smith earned all four cap unlocks through qualified career receipts without purchasing tomes. It reached the planned level-50 and level-70 timing bands. The preset swords replay used all four earned cap tomes and reached level 69 at the 330-hour boundary. Extending the same seed and policy through a 410-hour ceiling reached level 70 after **336.3 hours**. The extension used four earned cap tomes and finished at Swordsmanship 120. It supplies a completed gate on the same seed.

| Preset path, uninterrupted | L50 | L55 | L60 | L65 | L70 |
|---|---:|---:|---:|---:|---:|
| Smithing | 55.2h | 84.5h | 120.4h | 163.6h | 220.6h |
| Swords | 83.4h | 139.6h | 200.9h | 277.0h | 336.3h in extension |

To replay the extension, keep the swords case from the gates manifest with seed 16381, set `policy.config.maxHours` to 410 and `policy.config.endOutings` to 3300, then stamp that template and use the same acquisition command. The preserved 330-hour run remains censored at level 70.

This evidence isolates the specified paths and timings. Final calibration still needs observed round trips from hunt sites to merchants, realistic variation in player SQL response and survival, and the other combat disciplines. The modeled combat route uses familiar targets, paced pulls, and a coached skill and equipment policy. The matched rural paths cover issued smithing and a botanical mix. They leave open the full self-funded workshop, fishing, taming and hybrid ledgers.

The [expanded W8 study](seasons-coverage.md) adds legal starts for all four combat disciplines, all ten public careers, fixed elapsed response-time comparisons, and separate botanical sale and order receipts.
