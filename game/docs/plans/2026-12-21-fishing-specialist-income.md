# Fishing specialist pay on the integrated candidate

21 December 2026 · Complex · Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)

## Audit

The archived ordinary shore model in [the seasons study](../../test/balance/seasons-study.md) passed a location identifier such as `f1-0` as the pricing category. The live reservation uses `site` or `pooled`. The unrecognized identifier fell back to the commodity price. On the same three archived seeds, the recorded run reproduced 6g/h and correcting only the price argument raised the median to 31g/h. The archive also uses a fixed coastal schedule, 30g of opening cash, and earned rank changes. Its result is evidence about that cohort.

A separate failure blocked ordinary sales in the live harbor counter at the pinned parent. Its catch-detail screen referenced an undefined variable after quoting the catch. The browser control landed the fish but the detail screen stayed closed. The correction uses the reviewed quote to display the buyer limit. The new browser case checks the locked catch value, reviewed price, purse increase, inventory removal and buyer debit.

## Fishing terms

Fresh ordinary catches use a flatter shore quote through rank 45 and a higher opening value. Offshore stock earns more at high rank, including Grandmaster rank above 100. The reservation fixes mass, quality, base price and catch provenance. The local buyer still applies season and its finite gold and species budgets. The shared buyer key is unchanged. The gold budget rises by 45g per 12 productive minutes, and the species maximum stays 12 per interval. The allowance and school timers, gear and auger prices, and charter terms retain their existing limits.

Historical stock keeps its reservation price. Guided catches, protected records, Collector terms, and legacy charter catches keep their earlier pricing. These changes leave generic market rules, work contracts and XP awards in their original owners.

## Fixed-rank annual replay

Run the [independent fishing replay](../../test/fishing-income-replay.cjs) with Node 24. It uses a [public runtime fixture](../../test/fixtures/fishing-income-public.json) measured on parent `991d61287c86af8b131c9665f0823f138bb1d370`. The fixture records legal cast profiles, quota identities and dry buyer-approach path lengths. It omits world coordinates and private material.

The replay calls the native quota, reservation, bite, hook, landing, catch and buyer settlement rules. It uses the live odds function with stated SQL grades and models time for movement, SQL, gear checks, buyer visits and holding unsold stock. The route policy uses measured dry approaches, estimated connections between banks, and timed policies for ice and offshore travel. Owned offshore equipment is required. Sales after a full hold or buyer limit depend on the next legal visit. Unsold catch carries zero realized income. The main replay has no sleep, wages, charter income, bonus finds, loans or earned XP. Its upfront equipment and boat costs are a separate cash deduction.

~~~powershell
$env:FISH_INCOME_SEEDS='76103,91009,23773'
node game/test/fishing-income-replay.cjs > work/fish-income-final-replay.json
$env:FISH_INCOME_SQL_SECONDS='30'
$env:FISH_INCOME_SQL_ACCURACY='.70'
node game/test/fishing-income-replay.cjs > work/fish-income-slower-replay.json
~~~

The results below are medians of 60 foreground hours per seed at 90% correct SQL and 20 seconds per answer. Ranges are the minimum and maximum of those three runs. The legacy column uses the same route policies and the old prices and budgets with a working sale review. The master bands come from the [combined plan](2026-12-20-seasons-and-rebalance.md#earnings-and-advancement-targets).

| Skill and route | Band g/h | Legacy net | Candidate net and seed range | Net after equipment | Winter net | 70% and 30-second net |
|---|---:|---:|---:|---:|---:|---:|
| 0, Tallyport banks | 200–300 | 26 | 256 (248–258) | 256 | 322 | 184 |
| 35, Tallyport banks | 350–500 | 458 | 442 (417–444) | 441 | 527 | 321 |
| 55, Four Fords banks | 550–750 | 933 | 688 (685–701) | 686 | 810 | 517 |
| 80, Highwatch banks and winter ice | 800–1,100 | 1,417 | 1,009 (1,004–1,010) | 1,001 | 1,284 | 729 |
| 95, owned offshore boat | 1,150–1,450 | 1,262 | 1,420 (1,410–1,442) | 1,167 | 1,617 | 1,105 |
| 110, owned offshore boat | 1,450–1,850 | 1,358 | 1,700 (1,697–1,701) | 1,420 | 1,726 | 1,479 |

In the candidate rank-zero replay, fish caught at dawn realized a median 1,896g during the year and night catches realized 3,729g. At rank 80 those figures were 7,302g and 14,347g. Its representative winter seed attempted 114 ice casts. Rank-110 catches made during a matching seasonal run realized 5,298g over the year. These figures use the phase of the catch and actual simulated sale receipts. A run catch can also count toward a phase subtotal.

The fully funded offshore rows spend 15,200g and 16,800g at entry. The after-equipment column charges those purchases across the first year. It does not establish the elapsed time to earn and buy a hull. Employer work is a separate fallback. The existing supplied-work study reported about 149g/h in its rank-zero cohort and 693g/h at rank 95. Those receipts are outside this replay.

## Limits

The archived cohort, fixed-rank schedules and native browser sale answer different questions. The annual results do not measure a real player's completed travel, SQL execution or sixty-hour fleet journey. A slower answer and accuracy profile still falls below the proposed band at several stages. Ground rotation depends on reachable stances and standard buyer access. Final geography, longer device visits, optimization, startup routes and matched combat results remain part of combined verification.
