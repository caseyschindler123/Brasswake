# Fishing progression and loot balance

December 8, 2026. The progression and starter creation stay as they are for Central Lake cargo. Like-for-like starting ranks close the early activity gap. Moving to fresh water reduces calendar waits, and owning a skiff brings the long progression close to Warrior in active hours. No starter focus, creation option or general Fishing XP multiplier is planned for this release.

The baseline uses integrated source `3033e3f0dad2f32d05e3eac8b95d269679defd12`. The tables combine sampled game geometry and real runtime settlement, with simulated player actions and travel. The full campaigns were not timed human playthroughs. The [combined cargo and sale comparison](#combined-cargo-and-sale-comparison) records the first timed and named custody replays. The [fishing catch and cargo settlement plan](2026-12-08-fishing-cargo-settlement.md) owns the gameplay and release checks.

The [expanded-map equal-time comparison](#expanded-map-equal-time-comparison) records the later field, workshop, combat and riverboat evidence.

## What advances

Era-1 Fishing points come from character XP and normal point allocation. The individual Fishing ceiling starts at 45, and a new Crafter has spent all 70 starting points on Smithing 40 and Carpentry 30. The existing one-time correction can move at most 10 of those points to Fishing. Warrior starts at Swordsmanship 40 and Healing 30. A focused Crafter with Fishing 40 and Carpentry 30 is a study counterfactual. It would pass the same 70-point and per-skill limits, and would retain the existing Crafter appearance, attributes, 30g, starter equipment and optional Reid guide. It was not added.

| Fishing rank | Hero level and cumulative XP gate if retaining the default Crafter allocation | With a 10-point corrected start |
| --- | ---: | ---: |
| 20 | 4 / 384 XP | 3 / 179 XP |
| 45 | 7 / 1,462 XP | 6 / 1,026 XP |
| 70 | 20 / 14,133 XP | 20 / 14,133 XP |
| 95 | 42 / 65,198 XP | 42 / 65,198 XP |
| 100 | 50 / 93,000 XP | 50 / 93,000 XP |

At hero level 50 the unopened level cap accepts 0 further XP. A level-cap tome opens character leveling, and the appropriate Fishing Power Scroll still governs skill above 100. Existing qualifying orders and advancement drops have their own source and eligibility checks. At levels 20, 42 and 50 a mixed build can keep Healing 30 and carry both Swords and Fishing at 70, 95 or 100, respectively, leaving 62, 201 or 260 ordinary points for other skills. That is a legal allocation after earning the XP. A mixed build can change combat pace and route availability.

[Character level and point rules](../../src/character_levels.js), [profession XP and equipment requirements](../../src/advancement_rewards.js), [advancement order eligibility](../../src/advancement_orders.js).

## Time from a fresh character

Times are active hours and date counts are local calendar opportunities, with up to two hours per date. All Fishing campaigns include 10 estimated minutes for world entry and rod access. Both studied professions include that allowance in the matched tables. The main Fish scenarios use 20-second SQL, 90% correct, 10% fully wrong and a separate 4% hook timeout. The player returns to a buyer and spends actual time on travel, sales, retries and waiting for active water. The default fleet buys the first skiff for 15g from the 30g carried purse when it reaches the quay. A second boat bought later is also 15g. The hand-tied rig costs no gold to replace. No household subsidy, premium gear or other profession XP was assumed.

| Route and initial Fishing rank | Rank 20 | Rank 45 | Rank 70 | Rank 95 | Rank 100 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shore, 0 | 14.52h / 19d | 19.09h / 25d | 35.13h / 50d | 78.85h / 105d | 106.25h / 138d |
| Fleet, 0 | 5.13h / 13d | 9.82h / 19d | 25.81h / 43d | 45.80h / 74d | 59.35h / 85d |
| Shore, 10 | 4.31h / 6d | 8.08h / 11d | 24.71h / 36d | 68.44h / 91d | 95.54h / 124d |
| Fleet, 10 | 2.06h / 5d | 5.57h / 9d | 22.43h / 35d | 42.38h / 66d | 55.86h / 77d |
| Fleet, 10, nearby water | 3.30h / 2d | 7.67h / 4d | 27.43h / 14d | 48.71h / 42d | 62.17h / 53d |
| Fleet, 40 counterfactual | At creation | 0.53h / 2d | 19.99h / 31d | 40.12h / 62d | 53.60h / 73d |

Corrected fleet at 10s / 20s / 30s SQL reaches rank 100 in 53.17 / 55.86 / 58.87 active hours and 75 / 77 / 79 chosen route dates. The 20s rank-100 median has a 95% CI of roughly 55.5–56.1h, with a central 80% outcome range of 53.8–57.9h. At 60% correct plus 15% hook timeout, the same route took 100 active hours and 141 dates. Four available hours each date instead of two left the local-rotation result near 77 dates. More active time helped with travel to fresh water, which took the nearby-water route to 53 dates. Both are route results. World-wide the physical allocation is up to 292 attempts per date across 73 buckets. The 2,505-attempt corrected-route median would need at least nine dates even if a player could reach and spend each of the 292 every date. Nine dates is an arithmetic floor on that attempt count, not a playable expectation.

The measured path assumptions include Tallyport shelf-break, Highwatch cold shelf, north-port shore water and the Tallyport–Brackwater ferry. The first legal warm-current hook species in the sampled starter route require Fishing 70. Catch availability, failures, broken rigs and finite patch time matter alongside rank. Unused time in a daily session is available for other play and is excluded from foreground active hours. Native timing establishes the controls and passages, while model time also depends on input attention and site discovery.

| Matched starter comparison, including estimated arrival | Hero level 2 | Hero level 5 | Hero level 10 | Hero level 20 | Skill rank 45 | Skill rank 100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fishing 0, fleet | 1.25h | 6.68h | 13.55h | 25.81h | 9.82h | 59.35h |
| Fishing 40, fleet counterfactual | 0.53h | 2.93h | 7.84h | 19.99h | 0.53h | 53.60h |
| Swordsmanship 0, legal off-discipline control | 2.51h | 15.55h | 22.31h | 32.34h | 18.28h | 70.10h |
| Swordsmanship 40, common sword and 30g | 0.60h | 6.02h | 10.41h | 20.38h | 0.60h | 58.94h |

Central 90% rank-45 ranges were 8.31–11.41h from Fishing 0, 0.35–0.65h from Fishing 40, 16.78–21.10h from Swordsmanship 0 and 0.57–0.70h from Swordsmanship 40. Fishing uses 320 streams per career case and the matched combat campaign uses 24. Warrior routes use actual combat callbacks and earned allocations in the campaign harness. The closely matched rank-100 times leave little reason to accelerate repeatable XP. For context, doubling timed kept-fish XP throughout made the corrected Fishing route reach 100 in 28.38h. Limiting the same change to hero levels below 7 gave 52.88h and cut the rank-45 median to 3.01h. Neither was selected.

## Wallet and sales

Starting purse is 30g for each. A 192-stream early Warrior run used the reachable Tallyport Wharf Rat route, current combat settlement, normal common equipment and supplies, and an actual merchant route at the current prices. The first fishing session includes the 15g skiff purchase, actual catch quotes and return/sale time. No amount in carried or household stock is counted twice.

| Total elapsed including assumed 10-minute arrival | Fishing 0 | Fishing 10 | Fishing 40, local fleet | Fishing 40, actively roaming | Warrior 40, sell unworn loot | Warrior 40, keep equipment upgrades |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 30 minutes | 35g | 87g | 426g (283–611) | 426g | 214g (155–351) | 189g (149–292) |
| 120 minutes | 35g | 87g | 431g (287–645) | 1,352g (979–1,692) | 1,197g (986–1,488) | 1,066g (921–1,320) |

Parentheses are central 90% outcome ranges. Warrior paid a median 6g for supplies in the first 30 minutes and had 31–56g of equipped sell value excluded from the purse. Early cash is materially higher with a Fishing 40 start because the existing rank-sensitive prices, candidate pool and landing odds already respond to rank. Without that creation change, the existing starter choice preserves its progression in cash and equipment.

For the 120-minute regional Fishing policy the below rates use real first-sale price rules and reserve time for actual sale. Starting-rank 0 on shore spent no start capital, while the other zero-start row includes its new boat on that session. Cap-locked heroes receive none of the nominal post-cap XP.

| Fixed Fishing rank | Net spendable gold/hour, median (p10–p90) | Nominal character XP/hour | Landed per 2h |
| --- | ---: | ---: | ---: |
| 0 shore | 5 (0–10) | 4 | 2 |
| 0 first skiff | 2.5 (−5–7.5) | 8 | 4 |
| 20 | 66.5 (32–115) | 30 | 4 |
| 45 | 165 (68–243.5) | 112.5 | 5 |
| 70 | 265 (187.5–363.5) | 489.5 | 11 |
| 95 | 826.5 (618.5–1,022) | 1,247.5 | 22 |
| 100 | 871.5 (660.5–1,083) | 1,270 | 22 |

A separate repeatable established three-port specialist reached about 1,449g/hour with stocked boats and a mixed regional route, against mature Warrior ordinary and deep-hunt examples near 1,486 and 1,584g/hour. This higher benchmark uses different gear, sites and travel. After delivery of a catch to an existing order it cannot also be sold at the market. A cash pearl from Deep Salvage is an alternative from the same shared quota. Native control receipts confirmed a 238g Collector halibut on sale, a 280g physical Deep Salvage pearl after one quota debit, and equal 111g book prices at two buyers in the later rank-sensitive pricing case. Those were prepared settlement tests across feature revisions. Use the tables above for estimated earnings.

[Current catch and first-sale rules](../../src/fishing_catalog.js), [individual catch ownership and sales](../../src/fishing_records.js), [current market replay](../../test/balance/fishing-market.cjs).

## Conditional finds and money

At rank 100 in eligible high-tier water, the candidate also grants a single find on some verified ordinary kept hook fish. The simulated table yields 12% small coin, 8% basic supply, 6% practical enchanted equipment and 3.5% rare-or-better equipment, holding the catch in every eligible outcome. The existing protected exceptions are shown in the [cargo settlement plan](2026-12-08-fishing-cargo-settlement.md). The estimate below excluded actual Collector payouts, so it bounds a stricter implementation that excludes an open Collector opportunity before a sale sample. Exclude misses, releases, legends, surveys, rare rig claims and legacy salvage. Early water uses lower rank brackets so a high-rank actor cannot farm final-tier finds at the starting quay. No extra reward is applied to either a failed timed cast or another route's settlement.

At a regional median of 22 eligible catches per two hours, the test yielded a mean 6.83g in small coins, 1.76 supplies, 1.22 practical pieces and 0.77 rare-or-better pieces, including 0.62 epic-or-legendary pieces. At an estimated 30 eligible catches the corresponding expectation is 0.84 epic-or-legendary pieces, between mature Warrior samples of 0.80 at the Paper Mill and 1.19 at the Archive per two hours. The Archive also offers actual progression items through its separate route gates.

Practical magic used a real level-I affix, and the rare branch targeted 20% rare, 75% epic and 5% legendary after material and enchantment promotion. In 2,500 source-generated items per branch and sampled rank, practical and rare branches at Fishing 100 averaged 60g and 171g vendor value. At their intended hero level all sample pieces passed the equip-level requirement. About 81% of the sample was compatible with a sword user, including armor, and whether a piece improves the current build depends on the player's gear. Holding all pieces leaves a mean +3.41g/h in coin at rank 100. Selling every piece at book price after successful return to a buyer bounds the increase at roughly +106g/h. For ranks 0, 20, 45 and 70 the corresponding full-resale bounds are about +0.3 / +1 / +4 / +20g/h. Supplies are kept as utility in those estimates. Neither vendor value nor equipment utility is also counted as a gold reward.

No boat-capacity deduction was applied to this baseline. The high-tier route landed median 20.15kg of ordinary fish and p90 about 51kg during two hours, with a candidate 4.2kg of average extra gear before cargo and visit timing. Aggregate mass landed is not peak simultaneous load. The combined comparison below adds explicit overflow, return and sale time with the production capacities.

## Repeat the compact checks

From the repository root, run:

```text
node game/test/balance/fishing-progression.cjs 320
node game/test/balance/fishing-market.cjs
```

The first command emits the historical Fishing comparison, hero gates, low-rank wallet cases and SQL sensitivity from the current checkout's catalog, odds, economics and level rules. It uses the small ordered [native route input fixture](../../test/balance/fishing-progression-route-fixture.json), with measured and estimated approach periods identified above. Run on this study branch for the baseline formulas or use the same trace inputs on an integrated checkout for comparison. Results are deterministically seeded and written to standard output. It is a replay of the historical shore and capacity assumptions. New cargo, reserve/loss effects and full Warrior campaign measurements need their separate native/settlement checks. The independent [combat campaign harness](../../test/balance/progression-release-combat.cjs) runs actual combat, gear pricing and XP logic. [Progression test guide](../../test/balance/progression-release.md).

## Combined cargo and sale comparison

The first integration with both timed settlement and dock transfer was `e98a4065be22672efe405dfb0b11b7359c085a27`. The custody build `535478283415ba0b0fb7401314ae1aec22b769c0` gives the same practical timed-catch results and also supports dock redemption of named salvage. The matched custody replay uses `790672c41b8c0641dc3963f227b9e00dbf7a1cbd`, including the corrected eligibility of an overflow choice. The skiff, lugger and offshore boat admit exactly 50,000,000 mg, 150,000,000 mg and 800,000,000 mg respectively. Purchase prices of 15g / 300g / 1,500g are separate from the recurring owned-hull numbers.

### Native evidence

The native desktop South Cove case landed a 214 g Reed Perch and three 8 g coins in the original skiff. It added zero gold to the carried purse and no stock to the personal pack. The custody revision's phone case began at exactly 50 kg, replaced a held 2 kg Sun Carp with those same two new entries, and saved 48.238 kg with neither a second cast charge nor a second award. The overflow sheet appeared 87 ms after landing. After a deliberate reload, the automated selection and confirmation took 284 ms and the resulting save and display took another 298 ms. The roughly 0.67-second total is a lower bound for automation and runtime processing. It excludes reload delay and human attention.

The completed South Cove desktop receipt on `790672c4` kept the same 214,000 mg Reed Perch ID and 5g quote through its original hull, disembarking, unloading and sale. The three-tile sail took 828 ms, moving from berth to dry ground took 698 ms, and unloading took 454 ms from tap to pack. The market sale consumed the catch 538 ms after the sale tap and raised the purse from 55g to 60g. The three 8,000 mg bonus coins remained aboard. The fixture placed the actor adjacent to the seller for the final interaction, so this verifies real sale settlement and supplies no walking estimate. A separate run on the same source recorded 810 ms sailing, 671 ms to dry ground, 1,270 ms ashore to unload selection, and 616 ms from that tap to pack. The model uses those latter unload inputs and the independent measured offshore routes. Sale receipt SHA-256 `f82b210d4a1f35dcd48e42e2c0abd1ae377b199312b77f662f5cc99398772449`.

### Route replay

The paired runs use 640 player streams per case, 20-second SQL with 10% wrong, real grade, species, find and mass rules, and authored path measurements. Highwatch's return leg is 59 seconds and the sampled warm-current leg is 48 seconds. Cash requires a visit to the real buyer. The middle input scenario allows 8 seconds to reach and open the dock operation, 5 seconds per unloaded row, 8 seconds for an overflow decision and 4 more seconds per selected replacement. The slow case uses 14 / 10 / 15 / 6 seconds. Both are simulated player input allowances. The lower end uses 1.270 seconds to select after reaching the dock and 0.616 seconds per unload, with 0.669 seconds for the scripted overflow path. At lower / practical / slow input, the Northern skiff return medians were 2,902 / 2,896 / 2,877g per two hours. The three clocks all produced the same median for the Highwatch deep Strip and warm-current skiff-return routes because much of the available local quota was already used. The selective policy preserves packed catches, Collector fish and legendary fish. Selecting up to three other fish only proceeds when the incoming item's quote is at least 5g more than the removed catches. The return policy leaves the ground near 72% load when another trip fits in the session. It uses the same regional quota after returning.

| Established route and hull | Previous no-weight median | Release incoming when full | Selectively keep the better catch | Return early and unload |
| --- | ---: | ---: | ---: | ---: |
| Northern circuit, skiff | 2,907g | 2,895g | 2,895g | 2,896g (2,327–3,457) |
| Highwatch deep Strip, skiff | 1,103g | 901g | 943g | 1,076g (782–1,339) |
| Highwatch deep Strip, lugger | 1,103g | 1,091g | 1,091g | 1,103g |
| Tallyport warm current, skiff | 790g | 102g | 102g | 378g (170–582) |
| Tallyport warm current, lugger | 790g | 306g | 306g | 658g |
| Tallyport warm current, offshore boat | 790g | 786g | 786g | 790g |

All cells show median ordinary sale proceeds per 120 minutes. Parentheses give the p10–p90 range for the skiff return policy. The Northern skiff's return policy at 30 minutes was 959g (667–1,266), and Highwatch deep Strip was 1,000g (642–1,268). The early return trades sailing time for more sellable fish. It preserves the ordinary Northern route and recovers most of the lost Highwatch cash on a skiff. Warm-current oversized catches can exceed a skiff even with an empty hold. Returning or rearranging a skiff does not close that gap. The occasional marine giant still gives the largest hull a distinct purpose. A separate rank-zero southern session median moved from 20g to 21g with small finds and the same underlying sale proceeds.

In the 120-minute Northern skiff case, actual unlocked finds brought median spendable cash to 2,902g, including unloaded coins. Roughly 0.88 Epic-or-better pieces were retained per trial. Mean total book proceeds would be about 3,193g if every retained piece were also sold. That is an upper bound before extra gear-sale interaction and only counts optional loot once. The exact selector at high-tier rank 100 and 22 eligible catches produces 6.62g in direct coins, 1.76 supplies, 1.33 practical pieces, 0.77 rare-or-better pieces including 0.61 Epic-or-better, and approximately 4.88 kg of total additional physical cargo per two-hour window. The associated all-sold book ceiling is 108.10g/hour, and holding the gear leaves only 3.31g/hour in coin.

### Named salvage remains a separate route

On `53547828`, boat pearls and old coins are measured items with a locked dock price. Loose chest gold is still an immediate purse award once. Chest gear and scrolls stay physical and have no cash value counted while held. A 4,000-stream unit replay of the four real-date Highwatch `f7-5` slots at Fishing 100 and 20-second SQL yielded a mean 118.81g after redemption (95% confidence interval 114.20–123.42, median 0g, p90 280g). The mean immediate chest portion was 24.86g and 93.96g remained in the hold before resale. The replay exercised the actual custody and price calls and rejected a second redemption. The named site was already confirmed through the native shore path. The aboard route assumption is conditional on separately verified reach and redemption on the exact playable candidate. Named slots replace the same timed opportunity, so these figures are not added to the fishing circuit.

Source provenance on the final custody replay includes `game.js` SHA-256 `89800d1144cdcf5b31025037339790a1b772d5792f316e5a0e1daaf4ce126b60`, `boat_cargo.js` SHA-256 `9ba5bcb20a3432a2172968b47efaebd91310a7fd45b278dde76f52c3c9800b89`, and `fishing_rewards.js` SHA-256 `d223e59df3e92f6d5453270b9f25d6278357fb13e344dc58149d4e6916baff05`. All 32 focused cargo, landing, reward, item-mass and personal-boat checks passed on that custody revision.

### Balance decision

December 8, 2026. The coordinator approved retaining the tested find bands and protected exclusions, the three hull prices and exact allowances above, and current Fishing XP and creation allocations. Player unit preferences only affect display. Rerun the numeric checks on the complete release candidate. The modeled established Northern skiff spends about 1,451g/hour after ordinary sales and unloading physical coins, about 2–8% below the mature Warrior samples at 1,486–1,584g/hour. Optional gear remains separately useful or saleable. Selling every extra would raise the modeled mean to about 1,597g/hour before additional merchant interactions. The beginner circuit gains just 1g at the two-hour median, and the Northern specialist's 0.88 Epic-or-better pieces per two hours sit between the comparable Warrior samples of 0.80 and 1.19.

Keep the distinction between hero XP, allocated Fishing and calendar opportunity. The current fleet reaches Fishing 100 in a modeled 55.86 active hours with the optional 10-point correction, or 59.35 starting at 0. The matched Warrior reaches Swordsmanship 100 in 58.94 active hours. These include the same assumed arrival time. The default corrected fishing route takes a modeled 77 played dates. Seeking fresh nearby water lowers that to 53 dates while raising active time to 62.17 hours. The shore-only route takes about 95.54 active hours, which reflects geography and finite local water. These durations and the career cash rates are modeled. The South Cove receipt verifies the keep, unload and buyer transaction on one real catch.

## Expanded-map equal-time comparison

December 8, 2026. Verified locally for the planned combined release. Official preview `f6d741a98f95d1eb0d76d337f66101a41d29bc18`, HTML SHA-256 `7b2140afd8e8833ea5820cf04160b2e3cae20ce08c282a547c993d4193653de4`. Retain the current starter allocations, character XP, timed find bands, sale prices, hull allowances and local refill windows. The river survey maps reach segments to existing daily grounds. All 73 named allowances, four paid casts per allowance and the 292-attempt world total are preserved. Local 2×2 patches can refill without renewing a paid daily allowance. A player's stationary bank can occasionally reach two paid grounds at a segment seam.

### Matched operating windows

Baseline 20 seconds per query with 10% fully wrong answers, 30 and 120 wall minutes including travel and buyer time. Ranked actors start with lawful gear, skill investment and access for the listed policy. The table shows modeled operating cash credited by valid sellers or reward rules after consumables and fines. Gear capital, property and original cash precede those figures. Kept loot and priced stock stay separate. Except for the labeled Thief means, amounts are medians. `P` is the player's purse and `H` is household gold.

| Track and study rank | 30-minute net gold | 120-minute net gold | Nominal character XP over 120 minutes |
| --- | ---: | ---: | ---: |
| Fishing shore, 0 / 45 | 5 / 136 P | 10 / 403 P | 8 / 28 |
| Fishing skiff, 70 / 100 | 592 / 971 P | 1,831 / 2,930 P | 2,225 / 3,511 |
| Foraging, 0 / 45 / 100 | 67 / 30 / 139 H | 310 / 158 / 608 H | 365 / 2,700 / 1,898 |
| Farming, 0 / 45 / 100 | 27 / −16 / −16 H | 140 / 96 / 236 H | 174 / 975 / 1,410 |
| Taming, 0 / 45 / 100 | 0 P | 0 P | 178 / 1,593 / 1,923 with gathered food |
| Swordsmanship, 40 / 45 / 100 | 237 / 255 / 635 P | 1,108 / 1,132 / 2,550 P | 77 / 358 / 6,614 |
| Archery, 10 / 45 / 100 | 157 / 243 / 587 P | 729 / 1,054 / 2,593 P | 51 / 334 / 6,739 |
| Magery, 40 / 45 / 100 | 230 / 214 / 373 P | 962 / 971 / 1,609 P | 66 / 309 / 4,326 |
| Blacksmithing, 40 / 45 / 100 | 255 / 258 / 343 P | 1,353 / 1,374 / 1,723 P | 798 / 798 / 798 |
| Stealing, 25 / 45 / 100, 12 fresh carriers total, mean | Depends on carrier arrival | 196 / 350 / 857 P | 72 / 606 / 2,025 |
| Lockpicking, 0 / 45 / 100, five eligible caches, mean | 75 / 301 / 601 P before food | Same five real-date caches | 35 / 390 / 1,090 |

Fishing and melee rank-100 cash ranges were 2,374–3,526g and 2,151–2,959g (central 80%). The Fishing100 median contained 2,918g ordinary fish sale proceeds before adding coins in each lane. Held gear averaged 1.86 practical enchanted pieces and 0.83 epic or better pieces in two hours. Selling every piece raised the modeled combined median to 3,223g before additional merchant interaction. Comparable modest Warrior routes averaged approximately 0.80 to 1.19 epic-or-better pieces. Use either a piece's retained utility or its actual resale in a comparison.

The 120-minute purchased workshop tests produced kept consumables and furniture. Alchemy 30/45/100 made 3/8/20 healing draughts for 90/180/360g and 21/35/70 nominal XP. Carpentry 30/45/100 made 2/4/9 chests for 90/180/360g and 14/28/63 XP. An alternative shelf policy made 1/2/6 shelves. Inscription 0/45/100 made 2/8/18 prepared scrolls for 90/180/360g and 14/56/126 XP. Active work generally ended within 3–19 minutes once the initial material float was spent. Advanced commissioned deliveries can yield cash and consume their eligible outputs. Household land, feed, maturity, care and seller clocks remain separate from the purse. Four working farm plots and one reused companion stall each assume property already financed. The ordinary tame retains or releases a companion and has no general sales wage. Theft throughput depends on unseen approaches and genuinely fresh carriers. Hiding and Stealth support entry and avoidance. Fencing, Tactics, Anatomy, Parrying, Healing, Evaluating Intelligence, Meditation and Resisting Spells keep separate skill investments.

At the ordinary level cap, the rank-100 studies accept zero of the nominal XP above. A Level-Cap Tome can open acceptance while the hero has headroom. Ranks come from allocated points and the individual cap. On 320 expanded-road lanes, Fishing 0 with later fleet purchase reached 20/45/70/95/100 at 5.11/9.87/25.37/45.14/59.13 active hours. The supported 10-point correction made it 2.08/5.69/22.02/41.70/55.64 hours. The rank-100 central 90% bands were 56.02–62.60 and 52.93–58.58 hours. The earlier matched Swordsmanship campaign reached 100 at 58.94 hours. The chosen fleet policies used 85 and 77 local played dates. Staying in a smaller nearby range took 68.28 hours and 56 dates from the corrected start. The starts include ten minutes for access and differ in real initial skill points, sword, rod and boat needs. In fixed-rank Fishing100 the 10/20/30-second SQL windows returned 2,967/2,930/2,904g with the same median 76 attempts. No general XP or starter change followed these comparisons.

### Native travel, custody and river allocation

- An earlier seven-minute Highwatch clock on `d95b3014` recorded 14 casts across four existing ground keys, six landed fish sold in three real dock visits and a 358g purse gain. The actor spent 58.08% on fishing input and resolution, 10.16% on scouting and local sailing, 21.55% stationary without green, 4.59% on dock-return sails and 5.45% unloading and selling. This clock starts beside a stocked working route. The two-hour Northern estimate includes dry travel between three ports and loads adjudicated by the saved hull capacity.
- The rank-zero Tallyport staying control exhausted one named ground in four attempts. In six minutes, 271.53 seconds of blank water followed the final paid debit. A separate physically walked seven-minute Tallyport clock used two ground keys, five casts and no sale. The rank-45 moving lake control used four casts on one key and made one catch without a buyer visit. These receipts distinguish moving within the same allowance from reaching a different one.
- The exact combined geometry associates the Kell and Haverly canonical reaches with three existing quota keys apiece. Four Fords uses three native keys plus the Tally reach and an exact named marker. On the same 240-second rank-45 protocol, a moving Four Fords hull spent five attempts on two keys and kept three fish. The local anchor and bank each spent four on one key and kept one fish. Moving Kell used six attempts across two keys and kept two fish. An independently chosen official Kell seam bank made seven casts across two keys without moving, kept two fish quoted at 132g and gained 3g before any fish sale. A later exact Haverly route physically reached a second key. A useful stationary seam can make early play efficient, while traveling gives more options after depletion.
- The combined candidate uses a 120g riverboat and a 100,000,000 mg hold. Its inland speed is 3.8 tiles/s, open-sea speed is 3.4 compared with 4.4 for earlier hulls, and unanchored nominal drift is 0.42 tiles/s. Physical anchor and cast inputs on the exact package preserved the anchored position and debited the intended existing key. A real Tallyport circuit took 99.75 seconds after boarding to reach the upper channel, and kept a 972,000 mg fish with a locked 135g quote. Its first return waypoint at the bend did not move the hull. A corrected trip sailed out in 96.46 seconds, spent four existing casts, then took 100.84 seconds of sailing to return to the working berth and disembark. Its random outcomes yielded an empty hold. The two traces verify the return utility and valued landing separately. Tallyport and Haverly's modeled legal hull trips require roughly 69 and 183 seconds per leg before actions, respectively. Cargo capacity estimates use exact internal masses. Existing boat purchase and full hull rules remain as above.

Local play receipts used disposable saves, ordinary world geometry, known starting assets and actual native input. They do not use the player's live save. The released behavior must carry forward the actor/world cast receipt, local-day debits and original hull custody through reload. Held fish earn no resale gold until the appropriate buyer consumes them. Existing orders and named salvage draw from their own documented eligibility, sometimes with the same allowance. A catch delivered for a Watershed payment is consumed. Keep one-time payouts out of recurring rates and compare wallet gold separately from household funds and gear.

### Replay and limits

The tracked market and progression commands above reproduce the underlying settlement and XP rules. On an exact checkout use `node game/test/balance/fishing-market.cjs --samples 420`, `node game/test/balance/fishing-progression.cjs 320`, and the [combat comparison harness](../../test/balance/progression-release-combat.cjs). The expanded comparison additionally uses sampled collision paths, actual buyer locations, a 1.5-second successful reel and the measured 48-period rotation. The private QA receipts retain source and HTML hashes, layout fixtures, seeds and every timestamp. `eightfold-provisional-market.cjs 1dd51d05 native-sellers 20 1.5` with `BW_FISH_STOCK_WINDOW=after` replays the expanded earning case with those archived inputs. `native-fishing-time-use.cjs` selects the exact local package, route, seconds, query time and seed. `riverboat-geometry-probe.cjs` records native collision, reach and quota eligibility. The main field and combat rules were checked at `209fe29d`, the thief gates at `7cab323d`, and the named river allocation at the combined revision above. Human reaction, seller paths after new navigation and simultaneous multi-enemy pressure remain material route variances.
