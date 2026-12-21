# W8 coverage across combat and public careers

December 21, 2026. Complex study-only comparison on integrated source `1bd0dd2993be569d3e6910f89b26b0437f924749`. Different routes turn the same foreground minutes into SQL, travel, paid work, and sales in different proportions. The [matched-start controls](seasons-matched.md) and [earlier income study](seasons-income.md) retain their cases and evidence.

## Replay

The independently seeded cases use 20113, 69073, and 118409. The acquisition reads the exact Git revision into a local snapshot and runs one case at a time. Use fresh output paths.

~~~powershell
$acquire = 'game/test/balance/seasons-acquire.cjs'
$sha = '1bd0dd2993be569d3e6910f89b26b0437f924749'
foreach ($mode in 'sessions','annual','botanical') {
    node $acquire coverage $mode $sha "work/w8-coverage/$mode.json"
    node $acquire run "work/w8-coverage/$mode.json" final . $sha "work/w8-coverage/$mode"
}
node game/test/balance/seasons-coverage-summary.cjs work/w8-coverage/summary.json work/w8-coverage/sessions/arm.json work/w8-coverage/annual/arm.json work/w8-coverage/botanical/arm.json
node game/test/balance/rural-income-study.cjs work/w8-coverage/rural-prepared.json . $sha 60
~~~

The summary compares settled receipts, XP, level and rank at the same 30-, 60-, and 120-minute checkpoints and through hours 60 and 70. It also retains intermediate checkpoints, cash by source, after-capital rates, public wage timing by tier, and paired slower-minus-steady seed distributions. Steady responses take 20 seconds. Slower responses take 35 seconds. Both use 90% correct answers, and neither adds a per-prompt interruption. Travel, review, combat, and SQL all consume the same foreground budget. The combat clock can finish after the last in-flight action beyond the final sampling boundary. Checkpoints exclude cash and XP after their cutoff.

Swords, fencing, and magery use their creation kits and native skill sheets. The archery route begins as a Warrior with the real sword, preserves the Warrior's starting skills, and has zero Archery. It switches when a public stallkeeper's actual quote is affordable or a native drop supplies a bow. Until then it hunts with the sword and saves for the bow ahead of optional gear and draughts. The prior synthetic starting bow and skill reassignment remain visible in the older controls. All physical trade paths retain the matched market travel and cost assumptions. These routes bypass interactive introduction, while preserving the native 30g opening purse and omitting the introduction payment and reward.

Public careers use native creation sheets. Smithing starts at 40, carpentry and alchemy at 30, and stealing at 25. The remaining job skills start at zero on the Crafter sheet. The replay pays actual employer stock stages, allocates earned points, and records the first wage and first wage in each subsequent tier only after settlement. Desk and return times are explicit. Credit follows the earlier local measurement of approximately 62 seconds of movement for one minute of credited work.

## 30–120 minutes of play

At the 120-minute checkpoint, steady public careers earned a median 249–535g/h, compared with 224–481g/h under slower SQL. The rank-zero public jobs earned their first 4g after a median 1.7 minutes steady or 2.0 minutes slower. The native-skills group began at the local tier and earned the first payment after 6.9–7.5 minutes steady or 7.1–8.3 minutes slower. All steady public paths reached level 4 by two hours. The slower smith reached level 3, and the other careers reached level 4.

| Combat intention | Steady g/h after 30m / 60m / 120m | Slower g/h after 30m / 60m / 120m |
|---|---:|---:|
| Swords | 130 / 152 / 142 | 100 / 106 / 119 |
| Fencing | 276 / 217 / 186 | 130 / 161 / 135 |
| Archery, including fallback sword time | 180 / 171 / 172 | 140 / 124 / 122 |
| Magery | 358 / 275 / 249 | 148 / 205 / 169 |

All four combat intentions had a median level of 3 at two hours. The legal archery route had two bow-equipped seeds by then. Rates above include the third seed's continued sword play, while the report labels bow acquisition separately.

## Annual cash and progression

| Route | Steady operating g/h, 60h / 70h | Slower operating g/h, 60h / 70h | Steady L / rank at 70h | Slower L / rank at 70h |
|---|---:|---:|---:|---:|
| Swords | 808 / 907 | 464 / 536 | 41 / 93 | 30 / 80 |
| Fencing | 756 / 943 | 455 / 505 | 39 / 90 | 28 / 78 |
| Archery intention, with fallback | 468 / 559 | 138 / 161 | 28 / 78 | 14 / 64 |
| Magery | 838 / 1,027 | 488 / 547 | 39 / 90 | 28 / 78 |
| Farming, foraging, taming, fishing, inscription, locksmith | 913 / 958 | 851 / 900 | 52 / 100 | 51 / 100 |
| Smithing | 936 / 979 | 873 / 920 | 52 / 100 | 51 / 100 |
| Carpentry and alchemy | 932 / 978 | 870 / 917 | 52 / 100 | 51 / 100 |
| Stealing | 933 / 978 | 871 / 918 | 52 / 100 | 51 / 100 |

Through hour 70, accepted XP/h was 828–907 for steady swords, fencing and magery, and 417–491 for slower SQL. Supplied careers earned 1,499–1,504 and 1,459–1,462 XP/h respectively. After capital purchases, the three steady weapon routes earned 855, 916, and 988g/h. The slower equivalents fell to 505, 478, and 518g/h. The experiment holds foreground time and accuracy constant. Longer answers increase the cost of each attempt and delay the gear, ranks, and regions that improve later combat payouts.

All public paths reached level 50 by hour 60 in both response policies. The first Master payment occurred at a median 40.7–41.2 hours steady and 42.9–43.5 hours slower. All public paths were at rank 100 by hour 70. The Grandmaster badge requires rank 105, so it remained outside these samples.

Two archery seeds legally equipped a first bow after 13–16 minutes steady and 18–22 minutes slower. The remaining seed had no bow by hour 70 at either speed. In the bow-acquired subset, median operating cash through hour 70 was 568g/h steady and 192g/h slower. Both rates still include the time spent earning or shopping for the first bow. The legacy switch to an immediate bow and reassigned rank substantially understates this entry risk. A controlled sensitivity with a guaranteed or earlier affordable bow would answer a different question about archery once access is secured.

## Botanical cash and advancement

Sale-only, issued hybrid, and delivery hybrid runs share the same legal creation sheet, field search cadence, and three matched seeds. The issued hybrid credits walking while the character collects or carries genuine harvests. A supplied stage still requires its own SQL and consumes the employer's stock. The delivery hybrid can submit a genuine harvest at the town desk. That sample earns XP at harvest. Native appraisal records reject order-reserved harvest lives, and the audit requires each appraisal to consume a distinct registered life and one real unit of stock. A stale review earns nothing and leaves both stock and cash unchanged.

Prepared rank-95 surveys exercise the native Wetland contract with three distinct public field sites, real held goods, credited travel, SQL review, seeded native reward draws and cap unlocks. Order payouts and independent appraisals remain separate. Eligible Power Scrolls go through the ordinary purchase or earned-use command; capital is charged if a scroll is bought. This separate high-rank start supports advancement mechanics and conditional earning capacity.

| Botanical route | Steady g/h at 60h / 70h | Slower g/h at 60h / 70h | Steady level / rank at 70h | Slower level / rank at 70h |
|---|---:|---:|---:|---:|
| Genuine harvest and appraisals | 430 / 441 | 420 / 425 | 14 / 64 | 13 / 63 |
| Genuine harvest with issued work | 1,541 / 1,615 | 1,284 / 1,334 | 52 / 100 | 50 / 100 |
| Genuine harvest with delivery work | 1,181 / 1,237 | 1,045 / 1,089 | 38 / 88 | 36 / 86 |
| Prepared rank-95 survey, surviving windows | 1,940 / 1,846 | 1,666 / 1,575 | 51 / 101 | 50 / 100 |

By hour 70 the steady issued hybrid had median receipts of 51,554g in supplied wages and 61,631g in appraisals. Sales alone returned a median 30,884g. The hybrid's faster skill progression increased appraisal prices while walking still met contract terms. This route changes both the wage stream and the future value of each genuine harvest. The steady delivery hybrid supplied a median 185 separate samples over its 71-hour run and awarded XP when the samples were produced.

Three of six prepared surveys ended early from poison while the no-healer policy was active. The two steady survivors settled 174 and 176 surveys by hour 71 and each consumed one earned Power Scroll. The slower survivor settled 142 surveys and consumed none. No purchase was needed in the surviving cases. A consumed scroll raises the allowed Harvesting rank once the level ceiling permits it; reaching the new ceiling still requires earned points. The results establish a native mastery path and expose survival and RNG sensitivity. They offer no estimate of typical time to mastery from rank zero.

The existing rural benchmark on this source yields, after startup capital, means of 1,075g/h for the prepared active farmer, 1,157g/h for prepared active taming, and 951g/h for the active farm-and-tame combination. Starter coastal taming yielded 232g/h in that benchmark. These scheduled rural simulations charge feed, inputs, and operating costs without adding salaries or assigning value to retained stock. The prepared comparisons use rank-95 sheets and a funded household. They describe operating capacity without a complete earned progression path.

## On-shift sample pricing

Source `06a8cc292bfb5aba6ab97412408062357f760d52` stores whether a harvest was gathered on a paid shift. A later cancellation or settlement leaves its recorded status intact. The native quote pays for the sample grade but removes most of the separate fieldwork fee on that harvest. Order-reserved lives remain ineligible for appraisal. The rerun uses the same three seeds, timings, route policies, and fixed checkpoints.

| Botanical path | 70h g/h before / after | After-change wages / appraisals by hour 70 | After-change level / rank |
|---|---:|---:|---:|
| Independent sales, steady | 441 / 441 | 0g / 30,884g | 14 / 64 |
| Issued hybrid, steady | 1,615 / 839 | 51,881g / 6,800g | 52 / 100 |
| Delivery hybrid, steady | 1,237 / 747 | 47,935g / 4,367g | 38 / 88 |
| Independent sales, slower | 425 / 425 | 0g / 29,746g | 13 / 63 |
| Issued hybrid, slower | 1,334 / 706 | 44,068g / 5,467g | 50 / 100 |
| Delivery hybrid, slower | 1,089 / 649 | 41,662g / 3,845g | 35 / 85 |

At 60 hours, the revised steady issued and delivery hybrids earned 815 and 741g/h. The respective slower rates were 690 and 649g/h. All recorded sales on both hybrid policies were classified as on-shift samples in the revised run. The steady delivery hybrid still supplied 185 actual samples per median 71-hour replay. Most of the income correction came from the sample quote. The issued hybrid retained its level and rank advantage over delivery and independent sales.

~~~powershell
$sha = '06a8cc292bfb5aba6ab97412408062357f760d52'
node game/test/balance/seasons-acquire.cjs coverage hybrid $sha work/w8-coverage/hybrid-new.json
node game/test/balance/seasons-acquire.cjs run work/w8-coverage/hybrid-new.json final . $sha work/w8-coverage/hybrid-new
~~~

Append the two arms to the summary command to retain controls and rerun results side by side.

## Affordable bow rerun

The original fallback seed saw no bow in 262 steady and 207 slower stock scans. It never received a quote to accept or refuse. Only 41 hunt wins paid coins at each response speed, out of 1,597 and 1,339 wins respectively. Buying a bow became a stock-access problem in this route. The earlier pilot had also reserved 26g beyond the price and bought additional draughts. The legal-start control removed those two constraints before recording the persistent stock failure.

On `6855e59418a1700f68b168f4b14ce2b36d53376a` all six matched cases bought and equipped a native 24g bow in the first 12 seconds out of the 30g starting purse. This revision also limits resale of bought gear. At hour 70 steady archery earned a median **537 operating g/h** and **510g/h after capital**, at level 29 and rank 79. Slower archery earned **158 operating g/h** and **144g/h after capital**, at level 15 and rank 65. Median SQL time over the full 71-hour runs was about 41.5 hours steady and 54.0 hours slower. Stocking the bow resolved entry for all six cases. Long-run SQL pace, paid hunt opportunities, and progression remain distinct bottlenecks.

~~~powershell
$sha = '6855e59418a1700f68b168f4b14ce2b36d53376a'
node game/test/balance/seasons-acquire.cjs coverage bow $sha work/w8-coverage/bow-new.json
node game/test/balance/seasons-acquire.cjs run work/w8-coverage/bow-new.json final . $sha work/w8-coverage/bow-new
~~~

## Joined calibration

The matched seeds above also cover an optional Warrior bow start. The choice replaces 40 Swordsmanship with 40 Archery and a common bow. Both retain Healing 30 and the same purse. On `2bb149f7` the trained start reached median level 41 and rank 93 by hour 70. The same purchase-only policy on `593d15e1` reached level 29 and rank 79. All six trained runs supplied the 70-hour checkpoint. They ended before reaching the level-70 ceiling.

The 84 annual replays at `593d15e1` retained the ten public occupations and four combat starts including the sword-to-bow switch. Combat earnings below use that run plus the trained start. Physical return travel and early merchant replenishment still follow the assumptions in the matched study. The first complete wage comparison placed every steady supplied path at level 50 by hour 60. At `f61863b3`, reduced productive XP from level 20 onward narrowed the lead while preserving each stage's pay and early training. We repeated the four starting skill bands and the two mixed foraging routes, then took three smiths through the earned caps. The table gives operating gold per foreground hour.

| Route | Steady 60h | Steady 70h | Slower 70h | Steady level at 70h |
|---|---:|---:|---:|---:|
| Swords | 808 | 907 | 536 | 41 |
| Fencing | 756 | 943 | 505 | 39 |
| Magery | 838 | 1,027 | 547 | 39 |
| Archery from creation | 980 | 1,013 | 624 | 41 |
| Archery from purchase | 460 | 537 | 158 | 29 |
| Supplied Farming, rank 0 | 882 | 935 | 874 | 50 |
| Supplied Stealing, rank 25 | 905 | 954 | 893 | 51 |
| Supplied Alchemy, rank 30 | 910 | 959 | 898 | 51 |
| Supplied Smithing, rank 40 | 909 | 958 | 897 | 51 |
| Gathering with issued stages | 915 | 950 | 785 | 51 |
| Gathering with delivery stages | 814 | 829 | 723 | 36 |

At hour 70 the median across the four trained combat starts was 978g/h. All four supplied starting bands were within 5% of it. At hour 60 the corresponding reference was 823g/h. The difference reached approximately 11%. Longer SQL responses delayed combat more heavily. The results leave gaps for slower players, capital costs, independent gathering without orders and level parity. These simulations cannot establish equal results on every route.

On the initial wage change a working forager retained 10% of the graded value plus the material and quantity adjustments. That removed too much sample value. At `009abf7d` a quarter retained 972g/h for supplied shifts and 831g/h for deliveries at 70 hours. Independent appraisals stayed at 441. The final career XP change gave the last two rows above. The reduced sample term is fixed when picked, so finishing a job cannot create an independent survey fee later.

The three steady smiths took 62.87–65.12 hours to level 50 and 257.89–260.16 hours to level 70. Median times to levels 55, 60 and 65 were 98.11, 140.67 and 191.36 hours. All three reached level 2 in about 14 minutes. See the [long merchant controls](../../docs/plans/2026-12-21-seasons-matched-xp.md) for slower swords results. The chosen changes preserve combat XP and avoid speeding up already fast hunting routes.

Use the replay command above with `coverage trained`, `coverage annual` and `coverage hybrid` on the corresponding integrated source. For the targeted follow-up, take the `annual` template for farming, smithing, alchemy and thief, append the `hybrid` template except sale-only and the smithing case from `matchedTemplate('gates', revision)`, keeping the three coverage confirmation seeds. Stamp with `seasons-acquire.cjs stamp`, run and summarize as above.
