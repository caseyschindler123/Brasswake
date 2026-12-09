# Overnight fishing and boat economy signoff

Keep the tested bluewater rates, hull prices, Fishing XP and daily allowances. Include the bounded charter return and touch fix and verify a phone return, unload and market sale on the final integrated build. The five-tile reach can advance with exact range and interaction checks. The next tuning decision should focus on first-hull access and what the higher-priced hulls unlock.

## Two-hour benchmark and housing

![Two-hour fishing and boat economy](boat-economy-comparison.png)

The control contains 384 paired 120-minute replays with 20-second SQL and 10% fully wrong. Best alternatives operate at the same earned rank. The model sells ordinary fish, retrieves hold coins and deducts tackle. Kept gear, one-time charter, collectors, static salvage and Watershed deliveries are outside ordinary net. Existing paths use verified shore and berth legs.

| Rank and owned hull | Price | Hold | Median gold / 2h | Best cheaper route | Paired advantage | Cottage at that rate | Mean epic+ over 2h |
|---|---:|---:|---:|---:|---:|---:|---:|
| 20 Skiff | 600g | 50 kg | 448g | 109g | 339g | 17.86h | 0.00 |
| 45 Riverboat | 2,400g | 100 kg | 1,355g | 1,381g | -20g | 5.90h | 0.00 |
| 70 Lugger | 6,000g | 150 kg | 2,285g | 2,277g | 17g | 3.50h | 0.02 |
| 100 Offshore | 14,000g | 800 kg | 3,549g | 3,492g | 78g | 2.25h | 0.41 |

An estate cottage costs 4,000g. A functional starter stall adds 400g. The homestead, great house, manor and castle cost 14,000g, 32,000g, 60,000g and 150,000g. The skiff is 15% of a cottage, the riverboat 60%, the lugger 150%, and the offshore boat equals a homestead. The four hulls cost 23,000g. Houses can use banked and carried gold. Ordinary fish sales credit the carried purse. Active hours assume successive dates with fresh allowances.

Incremental cash recovery was 3.54h for the skiff, absent at the riverboat median, 424h for the lugger and 297h for offshore. The riverboat’s shallow access and anchoring, lugger’s shelf access and 150 kg hold, and offshore’s 800 kg hold and trophy grounds are the actual reasons to invest. A uniform seam or shelf premium increases receipts disproportionately where more fish already sell and can raise substitutes, too. The proposed premium scenarios failed to make both midtier roles a reliable cash upgrade.

Matched on the final trophy-first circuit, the new sale prices add 411g per 120 minutes (P10–P90 208–718g). The best older offshore policy already found profitable alternatives, leaving a 15g increase between the best old and new offshore medians. The final trophy-first policy beat the best cheaper substitute in 54.9% of paired trials (95% Wilson interval 50.0–59.9%).

## Five-tile reach and local activity

![Five-tile cast visibility and timed reach](boat-five-tile-comparison.png)

The survey uses exact implementing source 45a365a8 on packaged map 9a6819f8. Both arms keep the eight-neighbor water clearance, shore line, occupied hull, and named and regional quota routing. Green shares represent 96 native patch phases per stance. The timed arm is modeled. Moving checks a neighboring stance three tiles away and pays a search and walking allowance. Its legal union is an opportunity bound.

| Activity | Earlier → five tiles, any reachable green | Reachable paid keys | Six-minute casts, fixed | 30-minute casts, fixed | 30-minute refill wait, fixed seconds |
|---|---:|---:|---:|---:|---:|
| Tallyport bank | 76.0% → 76.0% | 1 → 1 | 4 → 4 | 4 → 4 | 24 → 15 |
| Reid’s pier | 17.7% → 69.8% | 1 → 1 | 2 → 4 | 4 → 4 | 552 → 57 |
| Outside bank | 28.1% → 75.0% | 2 → 2 | 3 → 8 | 8 → 8 | 1,002 → 27 |
| Tallyport quay | 42.7% → 53.1% | 2 → 2 | 8 → 8 | 8 → 8 | 219 → 150 |
| Kell riverbank | 66.7% → 75.0% | 2 → 2 | 8 → 8 | 8 → 8 | 171 → 30 |
| Charter berth | 37.5% → 62.5% | 2 → 2 | 4 → 4 | 4 → 4 | 135 → 30 |
| Four Fords riverboat | 58.3% → 76.0% | 1 → 1 | 4 → 4 | 4 → 4 | 108 → 9 |
| Warm-shelf lugger | 82.3% → 85.4% | 9 → 9 | 3 → 14 | 9 → 36 | 1,593 → 462 |
| Warm-current offshore | 49.0% → 85.4% | 9 → 9 | 3 → 6 | 10 → 30 | 1,578 → 1,167 |
| Highwatch shelf | 83.3% → 83.3% | 9 → 9 | 6 → 13 | 21 → 36 | 1,332 → 363 |

| Same shore stance, 30-minute control | Casts/hour equivalent fixed, earlier → five | Casts/hour equivalent moving, earlier → five | Moving time with five tiles, scan / walk / fishing incl. SQL / refill / quota idle |
|---|---:|---:|---:|
| Tallyport bank | 8 → 8 | 8 → 8 | 0.3% / 0.0% / 2.7% / 0.2% / 95.0% |
| Reid’s pier | 8 → 8 | 8 → 8 | 0.3% / 0.0% / 2.7% / 3.0% / 92.3% |
| Outside bank | 16 → 16 | 16 → 16 | 0.7% / 0.0% / 5.7% / 1.3% / 90.9% |
| Tallyport quay | 16 → 16 | 16 → 16 | 0.7% / 0.2% / 5.7% / 6.0% / 85.7% |
| Kell riverbank | 16 → 16 | 16 → 16 | 0.7% / 0.0% / 6.4% / 1.7% / 90.4% |

The hourly equivalent doubles a 30-minute result. Once the listed daily allowance is used, that rate cannot repeat at the same stance. Moving checks nearby positions only, so a sustained itinerary still needs fresh grounds. The fixed offshore warm-current replay uses 30 / 30 / 29 casts at 10 / 20 / 30-second SQL. Search, walk and refill percentages are medians for each category. Dock and shop time use the remaining window.

Every surveyed fixed position retained its paid quota set. The longer cast reaches more portions in those sets.

The existing two-hour mobile model assumes access to pooled patches by moving. Higher local availability helps deliver that throughput in practice, and does not add another local pool to its projections. Holding steady stays quota-constrained. To sustain more casts, move to a different allowance. Offshore school access and cargo capacity remain distinct from the easier access a shore caster gets.

**First hull.** The native rank-zero charter used all four casts and paid 0g. The separate rank-20 quarter-share charter sold two herring and paid 52g. At rank zero the modeled 600g skiff takes 26 played dates and 10.34 hours from the same shore-and-errand route. The faster reach/patch sensitivity preserves 26 dates and reduces active time to 7.21h. A bounded Ysolde errand would move that to 23 dates and 9.22h, or 6.43h with more visible bank portions. The 10g fallback enters the release outlook only when e4150dca or its tested equivalent is integrated.

## Native receipts, rare outcomes and progression

- On 3fcc5ec6, an actual Fishing 100 phone trip sailed, hooked, solved, landed, unloaded and sold the 483.1 kg blue marlin for 416g in 128.139 seconds. A previously locked 92g catch preserves its recorded amount. Wahoo and herring keep their original price rules.
- A matched warm-current conditional replay with advanced rig moved P90 from 11.0% to 16.5%, P99 from 1.76% to 2.49%, and mean landed mass from 50.6 to 59.7 kg. Epic+ per eligible landing moved from 3.5% to 4.4%. Caps, kept whole loot and physical returns lower realized rates. The best-cash Fishing100 route yielded 1.24 practical magic items and 0.41 epic+ per two hours, plus 738 nominal XP. The prior Warrior100 routes gave 2,550–2,585g, 0.73–0.98 epic+ and 3,572–6,614 nominal XP. A mature northern fishing alternative earned 3,511 nominal XP under the earlier cash policy.
- The game snapshots earned Fishing rank as the cast is reserved. Character XP awards ordinary skill allocations through the established level gates. For a Crafter preserving the initial 70 points, the minimum hero levels and XP are 20 at level 4 (384 XP), 45 at level 7 (1,462 XP), 70 at level 20 (14,133 XP), 95 at level 42 (65,198 XP), 100 at level 50 (93,000 XP). At the default full hero cap accepted XP can be zero. A level-cap tome admits further XP within its headroom.
- The charter is once per character and world, zero upfront, with four existing daily casts. Its 25% share floors cumulative eligible proceeds. Repaired ff37a27f and 4ec5bf2c evidence includes waypoint persistence, full native phone touch approach and 96g net from four physical sales. The combined source also carries the later touch correction d3c673af.

## Verification and integration

- 78939915 is the exact before source. e10562d5 is the price-and-route replay source. 0966be50d272a38b76de7774e1f5895407f01f94 validates the hull, housing and skill tables. The 12 key settlement and economic modules are byte-identical to the earlier economic candidate. 117 focused Node tests and the charter-waypoint save test passed on 4ec5bf2c.
- The world package underlying the reach survey is 9a6819f8 with HTML 681e8fee813926851a3b04b3f9d20015df4ae463f2542488286debe3b156a775. Drawbridge documentation records an actual two-direction foot and riverboat check on a8de9fc2. It affects a local Market crossing and its approach.
- Run range boundary checks and native phone return, land, unload and sale on the exact final packaged candidate. The charts separate native patch samples and receipts from seeded economic and timing projections. A single observed sale provides functional evidence, and a full two-hour live human route remains unmeasured.
- Repository records for handoff are game/docs/plans/2026-12-08-fishing-schools-and-trophy-balance.md and game/docs/plans/2026-12-08-starter-skiff-charter.md. This audit made no runtime change and performed no publication.

The same-time [profession comparison](2026-12-08-fishing-progression-study.md) uses each activity's own wallet. At rank 45, the earlier same-time Blacksmith earned 1,374g in the carried purse and the Warrior earned 1,132g. Foraging put 158g into the household and the modeled pear farm put 96g into the household. Ordinary Taming earned the companion and experience. Those activities used earlier pinned rules, and their figures leave active expert commissions and one-time bonuses in separate rows.

To verify a release source on a complete checkout, run the focused landing, school receipts, rewards, charter, cargo, level, estate and bridge suites. Compare the economy files against e10562d5 and confirm the legal cast envelope against 45a365a8. The held-out mixed circuit uses 96 policy-training seeds then 384 evaluation seeds from 0x5c511fc9 with stride 96127. The local clock uses 384 matched seeds from 0x4a90371a with stride 60217, sampled at 96 phases spaced 13.019 seconds on the shared map clock.

The release review index is [central lake and fishing records](2026-12-08-central-lake-and-fishing-records.md).
