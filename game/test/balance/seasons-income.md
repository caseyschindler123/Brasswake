# W8 independent earned income and progression

December 21, 2026. Local study of integrated game source `f883015e992d892af0fdc29bfffbd10e7266f1f0`. This is a pre-tuning checkpoint for combat, mage costs, and rural income. The independent seeds are 45107, 65309, and 112129. Prior published and geography comparisons remain in the original study and evidence.

## Replay

Run from the Brasswake checkout with the existing locked game dependencies. The runner snapshots the specified Git revision and executes one case at a time. Use fresh output paths.

~~~powershell
$tool = 'game/test/balance/seasons-acquire.cjs'
$sha = 'f883015e992d892af0fdc29bfffbd10e7266f1f0'
node $tool income sessions work/w8-income/sessions.json
node $tool run work/w8-income/sessions.json final . $sha work/w8-income/run-sessions
node $tool income sustained work/w8-income/sustained.json
node $tool run work/w8-income/sustained.json final . $sha work/w8-income/run-sustained
node game/test/balance/seasons-income-summary.cjs work/w8-income/summary.json work/w8-income/run-sessions/arm.json work/w8-income/run-sustained/arm.json
~~~

The contractual and specialist replays execute native SQL graders and game transactions. A 20-second base response, a paired 30-second response, and a 30-second response with a 45-second foreground interruption after every three attempts distinguish SQL time from interruptions. The latter earns zero work credit and advances no buyer or employer time. Active movement, desk handling, failed submissions, rest, and buyer waits enter foreground time. Annual windows total only events posted by hour 60 or 70. A run ending earlier lacks that window. Prepared ranks begin with a valid allocated sheet and are separate from level-one careers.

The browser tests on the pinned source gave 60 seconds of credit for about 62 seconds of movement on each of two public routes. Blocked input earned zero. Moving, returning to the desk, checking the wall, and submitting the reference took 80.6–82.2 seconds total, with 4g settled. The browser's submission operation lasted about one second. Its automated reference entry measures UI overhead and the transaction, while the replay adds a player's response time. The separate workshop test used staged credit and materials to exercise a live craft and handover. It consumed the actual crafted item, paying 119g including a 68g allowance.

Botanical specialty stages earn XP at harvest and pay at handover after consuming one genuine sample. The ledger records supply wages, field delivery wages, and allowances separately. Remaining bag stock and unmonetized surplus receive zero sale value. Appraisals consume one native lot sample and obey local price review, finite per-buyer demand, and expiry. The replay uses public placements with modeled search and travel. The ordinary stand visit cadence and product mix differ from the appraisal route, so this contrast measures route outcomes. It does not identify the buyer's isolated price effect.

Combat is the current coached land campaign with real fight settlement and modeled travel, answers and decisions. Operating income deducts operating costs. Capital purchases remain separate, so the comparison should use the retained cash postings for total affordability. The capped run budget gives censored results when a campaign falls short of its end gate. The campaign starts after the introduction with an uncommon weapon and does not support the same browser observation coverage as issued work.

## Results

All ten supplied careers had the same median first-hour curve at 169g/h and 170 accepted XP/h. Alchemy's 5-, 15-, 30-, 60-, and 120-minute rates were 48, 148, 140, 169, and 167g/h. The first earned level took 22.7 minutes on the base route, above the 10–20-minute target. Slower answers alone brought the first-hour median to 165g and 165 accepted XP, and adding interruptions brought it to 136g and 137 accepted XP.

| Earned path | Horizon | Operating g/h | Accepted XP/h | End level and rank |
|---|---:|---:|---:|---|
| Farming, issued work | 60h | 573 | 1,045 | L41, rank 93 |
| Smithing, issued work | 70h | 621 | 1,154 | L46, rank 98 |
| Foraging, specialty contracts | 60h | 476 | 342 | L23, rank 73 |
| Foraging, dedicated appraisals | 60h | 423 | 91 | L12, rank 62 |

The earned botanical route delivered a median 125 real samples. Median receipts were 14,459g for issued work and 14,118g for deliveries, including 1,554g in allowances. Under current rules this mix earns more slowly than supplied farming or smithing even with wages from both types of work. The earned appraisal route settled a median 790 transactions and recorded 174 denied quotes. Its seasonal net ranged from 291g/h in winter to 522g/h in summer. The two rank-95 prepared appraisal runs that finished the full year yielded a median 1,252g/h. A third prepared run failed after exhausting health from poison. This route models no healing or recovery purchases, and the annual window excludes that failed run.

| Earned alchemy path | Year-one g/h | First 70h g/h | L50 | L70 |
|---|---:|---:|---:|---:|
| Standard response | 573 | 621 | 76.2h | 295.7h |
| Slower SQL | 551 | 602 | 78.1h | 302.0h |
| Slower SQL with interruptions | 520 | 571 | 80.8h | 311.4h |

All nine alchemy runs earned the four level-cap unlocks and reached level 70. The slower and interrupted runs logged a median 18.9 hours of SQL response time to level 70. The interrupted runs logged another 9.4 hours without work credit. Earned rank stopped at 100 because the policy spent no gold on additional skill scrolls. The level-50 target is 55–70 hours and the level-70 target is 220–300 hours. The standard route misses the first target and meets the upper end of the second. The slower and interrupted routes miss both timing bands.

| Current land campaign | First 60h g/h | First 70h g/h | L50 | Median end level |
|---|---:|---:|---:|---:|
| Swords | 1,367 | 1,422 | 58.4h | 55 |
| Fencing | 1,329 | 1,439 | 62.7h | 56 |
| Archery | 1,363 | 1,458 | 63.7h | 55 |
| Magery | 1,309 | 1,403 | 62.1h | 55 |

All 12 combat runs were censored for level 70 under the configured 450 endgame outings. Their level-50 medians beat standard alchemy by 12.5–17.8 hours. Initial-year earned career cash was about 31–44% of the combat medians. The completed prepared appraisal years came close to the combat income band, with a different starting sheet and survival conditions. This cohort does not establish the planned 10% earned annual income parity, 15% timing parity, or a level-70 combat comparison.

Matched by seed against swords at hour 60, the median cash gaps for issued farming, botanical specialty contracts, and dedicated appraisals were −59%, −65%, and −69%. Seed-cluster 95% bootstrap intervals were −62% to −56%, −68% to −63%, and −72% to −68% respectively. The same paired method measured an additional 6.1–6.5 hours to level 70 with slower SQL and another 9.1–9.7 hours with interruptions. These intervals describe variation in the three tested routes under fixed policies.

| Public seasonal session | Summer g/h | Winter g/h | Summer XP/h | Winter XP/h |
|---|---:|---:|---:|---:|
| Botanical specialty contracts, prepared rank 70 | 653 | 631 | 317 | 903 |
| Dedicated appraisal route, earned from level one | 361 | 322 | 186 | 60 |
| Dedicated appraisal route, prepared rank 95 | 1,577 | 1,486 | 449 | 278 |
| Ordinary stand route, prepared rank 95 | 199 | 245 | 992 | 460 |
| Archived public coastal fishing, level one | 6 | 2.5 | 24 | 10 |
| Taming with prepared stall and starter feed | 17.5 | 17.5 | 28 | 28 |

Winter substituted more issued stages in the botanical sessions, which explains why its XP rate rose while sample deliveries fell. Dedicated buyers sold less in winter for both tested ranks. Appraisal economics and harvesting XP need separate tuning because regional XP windows can refuse a reward for an otherwise saleable lot. Fishing updates use the current native buyer budget and seasonal sale quote. The coastal archive covers a few beginner shore approaches. The tamer starts with consumable feed and covers two hours, so the measured receipt rate excludes replacement costs and seasonal annual claims.

### Remaining evidence

The cohort covers all ten supplied careers at the opening, the listed earned length checks, two specialist seasons, and a local observed workshop delivery and movement check. It leaves open long earned fishing and taming, sustained individual mastery scrolls above 100, paid rural inputs and healing recovery, full workshop and rogue delivery ladders, farms and station capital, hybrid cash advantage, commerce competition with more than one actor, complete route coverage, and a matched combat journey through the level-70 gate. Three seeds expose drift and censoring. A larger matched sample is needed to resolve close acceptance margins.

The [matched-start trade and pace study](seasons-matched.md) tests the earlier deficits against uninterrupted work, finite merchant settlement, and calibrated starting sheets on a newer integrated source.
