# Progression release balance replay

Run from the Brasswake checkout root with Node 24. Outputs default to the ignored
work/progression-release-evidence directory. Record the JSON beside the release
evidence, and review reached and censored counts together.

~~~powershell
node --test game/test/balance/progression-release.test.cjs
node game/test/balance/progression-release.cjs combat --discipline=fencing --samples=30 --out=work/progression-release-evidence/fencing.json
node game/test/balance/progression-release.cjs combat --discipline=fencing --samples=30 --arm=previous-fencing --out=work/progression-release-evidence/fencing-old-term.json
node game/test/balance/progression-release.cjs compare --a=work/progression-release-evidence/fencing.json --b=work/progression-release-evidence/fencing-old-term.json --out=work/progression-release-evidence/fencing-pairs.json
node game/test/balance/progression-release.cjs combat --discipline=swords --samples=12 --end-level=70 --end-outings=1500 --out=work/progression-release-evidence/swords-70.json
node game/test/balance/progression-release.cjs combat --discipline=magery --style=casual --query-seconds=30 --wrong-rate=.2 --policy=eligible --funding=household --out=work/progression-release-evidence/mage-challenge.json
node game/test/balance/progression-release.cjs profession --route=founder --samples=12 --out=work/progression-release-evidence/founder.json
node game/test/balance/progression-release.cjs profession --route=financed --orders=active --order-route=granary --samples=12 --end-level=70 --max-hours=500 --out=work/progression-release-evidence/growers.json
node game/test/balance/progression-release.cjs profession --route=hybrid --samples=12 --max-hours=240 --out=work/progression-release-evidence/hybrid.json
node game/test/balance/progression-release.cjs economy --rolls=100000 --histories=5000 --out=work/progression-release-evidence/reward-tails.json
~~~

Keep the same seed, discipline, route, SQL timings, XP policy, outing limit and
funding across arms. The default seed is 1729. Use --arm=previous-camps to
compare the pinned pre-change camp catalog and --bonuses=none or --bonuses=max
to match booster extremes. Each arm runs in its own Node process. The older
fencing arm loads the attack implementation from the named research commit
and applies it to fencing on the current route. The camp arm changes the
authored surface groups only. Neither alters the candidate XP implementation.
For historical context, --archive accepts the research checkout's work
directory with its original progression-final-combat-20261207 results.

Combat runs native gear generation, prices, actions, kills, story XP, dojo
eligibility and advancement receipt settlement. The coached route chooses
to secure each keeper and ranked win before the local Examiner. The eligible
route checks the actual boss admission function without that discretionary
buffer. Each region retains arrival, eligibility, attempt and win clocks.
Before and after win levels use the real settlement result. The prepared
Council rematch is measured on a disposable copy without carrying its rewards
or time. Route travel, loot recovery, seed management, opening placement and
SQL grades are model assumptions. The first technique follows the source's
required teaching score and actual knowledge, equip and action checks. Verify
the real tutor interaction, query entry, deck and mobile action separately.

Farming uses authored supplies, depletion, crop care, buyer quotas, and
nursery rules. The financed start records the household's added funds and
four oat seeds. The founder starts at 30 gold with empty supplies and must
earn the full house and plots price. The hybrid reserves wall time for both
activities and earns its combat points from actual native outcomes at finite
sites. Optional orders use the current native granary or wetland rules and
reserve the required goods before other sales. Order review uses a seeded
independent pass or failure. The model positively measures these connected
paths. Other authored order families still need comparable finite journeys.

The reward-economy output samples the actual catalog and roll function by
source and Circle. Its dry tail is per delivered receipt. Hourly opportunity
supply must come from route observations to convert that tail to hours.
Solo fights and the seeded market routes cannot establish map usability,
browser task delivery or human gameplay pacing.


## Measured pacing and release reruns

The matched diagnosis used six seeds, 1729 through 1734, at 20 seconds
per query and a 10% mistake rate. A financed four-plot farm reached level
50 at a 95.84-hour median. A fixed starting reserve of 12 household seeds
of each crop moved that to 69.89 hours. In the earlier eight-seed founder
cohort, the median home purchase took 26.62 hours and level 50 took 101.96
hours. The scenario charges 4,000 gold for the cottage, 400 for four plots
and 8 for the first lease. A 4,416-gold funded opening leaves 8 after the
lease and build. A prepaid lease retains 16 for the same property. Paid
helpers at 12 gold per workday each could drain the same starter reserve
and slowed these routes.

A strict hybrid with separate 30-minute blocks and the remote camp route
took 152.32 modeled hours to level 50. Native gear purchases alone changed
that to 152.30. Selecting nearby authored camps and budgeting the return
moved it to 117.65. Nearby camps, earned gear purchases and the seed
reserve together reached 100.05 hours. Finite crop, gather and fight results
are observed through runtime rules. Starting stock, routes, walking and
SQL timing are model inputs.

Before the targeted outcome credits, prompt order dispatch delivered 0.81
Granary and 0.78 Wetland receipts per hour after qualification. Each
reached level 70 in one of six traces within 500 hours. The matched
two-minute Wetland counterfactual delivered 2.15/hour and reached level 70
in all six traces, with 265.83 modeled median total hours. Four dedicated
oat plots and four minutes per accepted crop outcome yielded 1.88/hour
for Granary and reached 70 in all six traces, with 309.06 modeled median
total hours. These arms used existing per-order goods, output requirements,
review, table and cooldown. The counterfactual results apply to these two
paths. Separate traces are needed for other professions and actual browser
timing.

Rerun the landed rules with the same routes and leave the work-credit
counterfactual flags at their defaults. Preserve the previous receipts.
Compare the source fingerprints, and use runs where the source stayed
fixed throughout.

~~~powershell
node game/test/balance/progression-release.cjs profession --route=financed --orders=active --order-dispatch=active --order-route=wetland --samples=6 --seed=1729 --end-level=70 --max-hours=500 --out=work/progression-release-evidence/release-wetland.json
node game/test/balance/progression-release.cjs profession --route=financed --orders=active --order-dispatch=active --order-route=granary --granary-plots=4 --samples=6 --seed=1729 --end-level=70 --max-hours=500 --out=work/progression-release-evidence/release-granary.json
~~~


The landed-rule replay reproduced both matched tuning results with the
default work multiplier and no extra outcome credits.

| Native path | Receipts/hour after qualification, median (p10–p90) | Level 50 hours, median (p10–p90) | Level 70 hours, median (p10–p90) | Reached 70 |
|---|---:|---:|---:|---:|
| Wetland | 2.15 (2.07–2.27) | 83.52 (81.32–88.03) | 265.83 (247.45–409.06) | 6/6 |
| Granary with four dedicated oat plots | 1.88 (1.86–1.94) | 95.84 (93.79–99.01) | 309.06 (282.77–461.04) | 6/6 |

These traces execute the native order rules at the order-module SHA-256
shown below. The raw result records the exact combined source fingerprint
and source-change checks. Useful pacing still depends on taking the
documented route and completing genuine work.

~~~text
6e179fc4fbe9152457fbf0cc71dd1b6655b781609997c28375c1752bbe14d048
~~~
