# Pre-build audit of hunting, skill and spendable gold

**December 1, 2026.** This audit supports the [regional build plan](2026-12-01-hunting-progression-and-cartographers.md). The simulations and paper calculations ran before game implementation. Study checkout `6813c87` and verified main `381e4f9` share game source tree `e0161664360b0ea456c5c33a8e42626404e74814`. The tested game uses its published healing, attack and loot rules. All money below is game gold. Regional budgets, fight outcomes and uninterrupted hunts answer different questions.

## 1. Story controls, ranked combat and mastery

The [eight-region hunting returns study](2026-12-01-eight-region-hunting-returns.md) follows individual characters across all eight towns on the slower 2.35× candidate. It adds earned gear and resale receipts, a paid enchanting comparison and direct story-keeper replays to the budget estimates here.

Earlier matched-seed Journal runs under these rules gave 128/128 death-free warriors and 116/128 mages on the eight-mark route with 25% combat SQL errors, earned gear, up to six affordable draughts and no optional kills. Both finished at median 40.9 primary skill from 40. With bandages only the mage cleared 0/128. The genuine browser warrior opening ended at 40.2 before its first mark. A separate historical **earned training** journey went all the way to 100 with eight marks and onward to 120 using scrolls. The difference is the amount and kind of content played. Adding a hard 95-skill entry check would leave the existing story route far short. [Earlier earned-campaign records](2026-11-29-combat-progression-loot-and-homeownership.md)

The new audit of the **Council** and **Glacier Seer** used four disciplines, 32 conditions, 256 fights each and a second independent block of 256. The following are wins per 512 starts. All other outcomes were deaths in the primary Council block. Across wins and losses in that block, a skill-95 Council fight took a median of 11–17 queries depending on build. Winners used a mean of 1.0–2.1 draughts. Median elapsed time was about 3:55–6:06 including answers.

| Opponent and skill | Swords | Fencing | Archery | Magery |
|---|---:|---:|---:|---:|
| Council, 45 | 30 | 247 | 10 | 4 |
| Council, 85 | 385 | 498 | 335 | 308 |
| Council, 90 | 418 | 504 | 378 | 365 |
| Council, 95 | 479 | 511 | 460 | 453 |
| Council, 100 | 501 | 512 | 501 | 505 |
| Glacier Seer, 95 | 512 | 512 | 512 | 512 |
| Glacier Seer, 115 | 512 | 512 | 512 | 512 |
| Glacier Seer, 120 | 512 | 512 | 512 | 512 |

All cases used basic actions, the study’s leather kit, three draughts at half HP, normal starting range, 10% independently wrong SQL and 20 seconds per submission. Melee stood, ranged builds kited on open ground. The synthetic specialist fixture scales support skills and sets developed attributes above 40. These are controlled build comparisons. They do not describe an earned 45-skill fencer in a narrow room. At 45, fencing won 124/256 and 123/256 on independent blocks. Investigate its strike count, matchup, support skills and gear interaction before increasing all Council damage. The Seer shows the value of separating an eligible ordinary training target from a 120-caliber **challenge**. Keep some sustainable mastery hunting.

## 2. Where a cartographer can send players today

A program inspected all 32 authored floor populations, excluding lieutenants, bosses and harmless wildlife. Entries give observed ordinary hostile combat Circles from lowest to highest. A range may skip intermediate values. The last column is an available ordinary training ceiling on IV. Check actual public approaches and station-level risk before advertising a specific hunt.

| Dungeon | Floor I | Floor II | Floor III | Floor IV | Max ordinary training on IV |
|---|---|---|---|---|---:|
| Bilge Vaults | I | I–III | V–VII | VIII | 105 |
| Sunken Sluice | II | III–IV | II–VI | VIII | 105 |
| Old Barrows | II–III | III–IV | V–VI | VIII | 110 |
| Tanglewarren | I–IV | IV | V–VI | VIII | 110 |
| Slagdeep | I–III | III–IV | V–VI | VIII | 115 |
| Crystal Vaults | I–II | III–IV | VI | VIII | 115 |
| Ice Halls | I–II | III–IV | VII | VIII | 120 |
| Sealed Stacks | I–II | III–IV | VII–VIII | VIII | 120 |

The runtime roster has at least one ordinary hostile in each region’s own combat Circle with room to train both in the wilderness and in a dungeon at regional entry skill. For Cinderwick, the only matching ordinary surface species is the Slag Golem. Late-region entrances have abundant low-tier creatures; assigning a high rating from the town number alone would mislead people. Four example upper-limit failures for a practice recommendation are Cinderwick’s Ember Moth at 78 (ceiling 62), Kell’s Violet Shade at 85 (78), Highwatch’s Snow Ghost at 91 (70), and every current creature for a player already at 120. In the first three cases all four builds collected gold while gaining zero primary skill in the control hunts. [Dungeon populations and combat profiles](../../src/dungeons.js) · [Skill ceilings and useful-damage credit](../../src/progression.js)

## 3. Measured hunting economy and danger

3,328 two-hour sessions, 88 conditions. Each cell below is mean net gold per **scheduled hour**. It includes failed sessions and subtracts paid rest and bandages. Four specialties used real combat and carried wounds and resources across fights. Town policy returns every five wins, spending 60 seconds per visit and 15 seconds between targets. Each hunt began with 30 gold and four bandages. At 10% wrong SQL and 20 seconds per submission, basic targets were much easier to sustain near town than in the field. Equipment, support skills and movement are synthetic. The runner omits actual map transit, traffic, resale and unrecovered death losses. A p50 of 95 kills in two hours on a fixed rat route is not a forecast for exploring a new floor.

| Region and selected quarry | Swords | Fencing | Archery | Magery | Median two-hour kills, min–max across builds |
|---|---:|---:|---:|---:|---:|
| Tallyport · Wharf Rat | 339 | 353 | 338 | 321 | 84–98 |
| Brackwater · Marsh Goblin | 496 | 518 | 520 | 472 | 85.5–98 |
| Haverly · Hill Gremlin | 591 | 619 | 639 | 575 | 85–99 |
| Four Fords · Road Bandit | 737 | 776 | 804 | 735 | 85.5–98 |
| Cinderwick · Slag Golem | 665 | 885 | 635 | 593 | 59.5–83 |
| Kell · Deep Shade | 967 | 1,094 | 926 | 751 | 73–97.5 |
| Highwatch · Spire Gargoyle | 890 | 1,134 | 1,059 | 966 | 70–91 |
| Aldermoot · Gilt Sprite | 706 | 956 | 1,008 | 899 | 58–76 |

**Pacing and alternatives.** Brackwater’s 224-gold rare-priced item represents about 26–29 minutes of this goblin policy before spending elsewhere and assuming matching stock. Four Fords’ 288 represents 21–24 minutes. At Cinderwick a mage’s 320 costs about 32 minutes versus about 22 minutes for a fencer. The earlier 62-to-137-query example alternated targets across regions; it cannot establish a town-wide spike. This audit independently finds a drop in output for the golem route. Compare two alternative camps at equivalent skill, actual gear and route time before altering the species.

**Reliability.** The baseline had 32 starts per cell. On independent checks, Tallyport field-only swords survived 0/96 two-hour hunts while archery survived 96/96. Kell mage with town returns finished 77/96. Aldermoot sword finished 72/96. Fencing there finished 75/96 with 21 stalled runs and zero deaths. A town recommendation must consider sustained success, resource exhaustion and stalls. Calling the last route safe based only on deaths would be misleading. In Aldermoot’s deep Charter Wraith hunt at skill 115.1, physical builds averaged 2,072–2,128 gold/hour and mages 1,575 in the initial block. Mage completion was 20/32, then 70/96 with 1,448 gold/hour. The dungeon repeat harness reused a generation identity which suppresses practice after its first life; omit its skill figures. New spawn identity is a prerequisite for the future earned-mastery test.

## 4. Regional skill and purchasing-power experiment

A separate 512-seed calculator evaluated five policies with no change to the game. Start at skill 40 and 55 gold after the credited opening. Train to the next region’s entry skill and stop at 98 in VIII. For each region use the runtime’s full-credit, ordinary, on-tier rate; compare 1×, 2× and 2.6× below 100. Count whole useful lives and whole outings. The worked route splits kills almost evenly between wilderness and dungeon, rolls real hostile coin, credits clean first-time Journal exercises and one Examiner purse per region, then buys one rare-priced upgrade and pays one dojo entry. Each outing budgets one healer draught (10 × region), a town rest (3 × region) and five bandages (3 × region). The cash projection excludes dojo prizes, keeper loot, vendor/overflow sales, deaths, household transfers, rare jackpots and learning/gold perks. Regional charges are booked at settlement; cash availability at each individual transaction remains an earned-play check. Matching shop stock is assumed for the budget.

**Candidate 2.6× · Ten qualifying kills per trip · 20 minutes per outing.** Median field coin and closing purse are rounded. First-time gold is the clean regional lessons plus first Examiner only. Outgo includes the upgrade, entry and proposed supply budget. Independent medians can differ by a few gold when summed.

| Region | Skill entry→exit | Qualifying kills / outings | Field coin | First-time gold | Rare gear price | Total outgo | Cumulative closing cash |
|---|---|---:|---:|---:|---:|---:|---:|
| Tallyport | 40→53 | 50 / 5 | 474 | 310 | 192 | 287 | 552 |
| Brackwater | 53→62 | 50 / 5 | 709 | 640 | 224 | 414 | 1,480 |
| Haverly | 62→70 | 50 / 5 | 864 | 880 | 256 | 541 | 2,681 |
| Four Fords | 70→78 | 50 / 5 | 1,106 | 1,288 | 288 | 668 | 4,412 |
| Cinderwick | 78→85 | 63 / 7 | 1,669 | 1,462 | 320 | 955 | 6,580 |
| Kell | 85→91 | 63 / 7 | 1,964 | 1,720 | 352 | 1,114 | 9,154 |
| Highwatch | 91→96 | 63 / 7 | 2,238 | 1,840 | 384 | 1,273 | 11,993 |
| Aldermoot | 96→98 | 32 / 4 | 1,305 | 1,456 | 416 | 1,048 | 13,699 |

| Rate / productive kills per outing / healer draught budget | Outings | Field hours at assumed pace | Closing gold p10 / median / p90 |
|---|---:|---:|---:|
| Current 1× / 10 / 1 | 112 | 37.3 | 24,456 / 25,359 / 26,222 |
| 2× / 10 / 1 | 60 | 20.0 | 15,158 / 15,753 / 16,381 |
| 2.6× / 10 / 1 | 45 | 15.0 | 13,135 / 13,699 / 14,174 |
| 2.6× / 6 / 2 | 75 | 25.0 | 7,727 / 8,290 / 8,766 |
| 2.6× / 14 / 1 | 34 | 11.3 | 13,999 / 14,562 / 15,038 |

The latter two policies hold total kills at 421 and change how much work and resupply a trip accomplishes. At 15–25 minutes per trip the middle 45-outing route spans 11.25–18.75 hours of field play, before first-time story and other activities. Skill 98 is the budget model’s chosen endpoint, not a predicted distribution of natural finishes. Measure the latter on free-choice earned journeys.

**What passes on paper.** All eight regions under the middle budget settle with positive funds after an ordinary upgrade. Ordinary money and equipment suffice without a single collectible. The native rare gear prices are 192–416, epic 504–1,092, comparable insurance is 20% of the shop quote per insured item per fall, five bandages are 3 × Circle, and a healer draught is 10 × Circle. Country vendors may charge 7 × Circle and peddlers 8 × Circle. Gear rarity and tier set its price; region alone gives no guarantee of a matching roll. Regional maps cost 600–2,700 and the horse costs 650. Hunt advice must be free.

**What remains out of balance or unproven.** The ordinary no-sale route first affords a 5,000-gold cottage at Cinderwick. Omitting the first two rare upgrades gives a modeled Brackwater saver about 1,896, still 3,104 short. A historical earned run including confirmed sales and a longer grind left a saver at 6,111 in Brackwater and the horse-and-two-upgrade spender at 4,506. The historical ordinary route also reached 100 and eight marks with 53,096 gold in one run. Those older outcomes include other income, greater training volume and compressed travel/respawns. This model does not show that the live house is overpriced or 2.6× breaks every saver. It shows the price of shortening training and relying on coin alone. Before adopting a multiplier, run cloned earned saves with normal sales, no sales and unlucky gear; with and without the 650 horse and 192/224 upgrades. Reconcile sale receipts, depleted inventory, insurance and unrecovered losses. If housing moves late, first test a discoverable profitable camp, improved sale opportunities or a slower rate. Keep merchant stock, crafting, maps, home and Atlas meaningful after the story. [Historical reference and reconciled ledgers](2026-11-29-combat-progression-loot-and-homeownership.md)

## 5. Mastery and rare-drop tails

The current unboosted post-100 rules require **250, 300, 375 and 500** full-credit ordinary lives for 100→105→110→115→120, respectively. That is 1,425 eligible lives with the required scrolls and enough total skill room. At ten useful lives per 20-minute outing this is about **47.5 hours of hunting** before scroll acquisition, losses, discovery and travel outside outings. A historical earned replay reported 167/202/249/337 deep-floor hunts for the four bands and substantial variance in acquiring the final scroll. Treat those results as route-specific. To avoid a circular dependency, provide a survivable eligible quarry below each band’s top and a separate optional encounter tuned for a character near the top. Verify scroll supply, combat difficulty and skill eligibility independently. Existing Circle VIII SQL can serve all four bands.

| Single named item chance per eligible kill | Chance per ten eligible kills | Eligible kills for 50% / 90% chance of one | Proposed use |
|---|---:|---:|---|
| 1 in 250 | 3.93% | 173 / 575 | Targeted unusual find |
| 1 in 1,000 | 1.00% | 693 / 2,302 | Exceptional weapon or armor |
| 1 in 10,000 | 0.10% | 6,932 / 23,025 | A few extraordinary collectibles |

At 30 eligible kills/hour, an individual 1-in-1,000 item takes about 23 hours for a 50% chance and 77 for a 90% chance. At one eligible boss per hour those same probabilities take 693 and 2,302 hours. Set the per-source rate using actual eligible opportunities, and check the **combined** chance of any named drop after more items enter a pool. Keep high-roll sale proceeds out of required progress and avoid diluting existing target odds silently when adding new items. The current named chest has 20% base and guarantees an uncollected regional item by five eligible openings. Maintain that separately from genuinely rare repeat drops.

## Revised pace and endgame targets

The slower candidate gives **49 outings and 16 hours 20 minutes** to skill 98, up from 45 outings and 15 hours. The field budget uses 2.35× published pre-100 practice, the same 512 seeds and ten qualifying kills per outing. Regional trip counts are 6/6/6/6/7/7/7/4. Median Brackwater and Aldermoot closing balances are about 1,577 and 14,711 gold with the same purchases and no sales. A 2.30× alternative took 52 trips as partially filled regional outings round upward. Acquiring stronger gear or making repeated dojo attempts adds time.

With perfect SQL, common starter weapons, leather, three draughts, normal starting range and ranged kiting, skill-45 Council wins per 256 starts were **29 swords, 165 fencing, 8 archery and 2 magery**. At skill 50, standing in contact at full HP with no healing, the first damaging enemy hit downed the character in **0 of 3,041 fights with a landed hit** out of 3,072 starts. The greatest first hit observed from the Council, Clockwork Archivist and Glacier Seer was 35, 31 and 24 HP respectively. Physical fixtures had 93 HP and the mage had 73. The remaining fights ended before the enemy dealt damage. These results measure published combat.

The published Aldermoot master uses a first-to-two SQL race. The **unwinnable at 85 with decent gear** and **hard at 95+ with strong gear** conditions apply to the planned live-combat master. Section 1 measured the Council, a different opponent. For the master, record deaths or nonlethal knockouts, first-attempt clears, win probability after learning the tells, gear strength and the number of attempts to qualify. Validate reachability and worst-case combat bounds separately from random trials. [Revised acceptance criteria](2026-12-01-hunting-progression-and-cartographers.md)

To reproduce the field checks, use the battle-study engine’s `runBattle` with traces and seeds 81201–81456 per condition. For each skill-50 trial read the first positive-damage enemy event and whether HP reached zero. The local driver and data are under `work/low-skill-council-revision` in the battle-study checkout. Add `[2.35,10,1]` and `[2.30,10,1]` to the regional projection profiles to reproduce the pace comparison.

## Reproducing the audit

**Outlands reference.** Its creature catalog lists location, combat attributes, difficulty and expected gold together. Its experience rules also account for a player’s share of damage, and its loot rules allow neglected wilderness and dungeon creatures to accumulate value. Those are useful precedents for measuring camps and giving players alternatives. The skill thresholds, death targets and rare odds in this plan are Brasswake hypotheses. [Outlands creatures](https://wiki.uooutlands.com/Creatures_List) · [Experience gain](https://wiki.uooutlands.com/Experience_Gain) · [Loot](https://wiki.uooutlands.com/Loot)

Use the battle-study checkout with the matching source tree. Local case and output directories are `work/continuity-plan-audit` and `work/continuity-plan-hunts` within that checkout. These ignored artifacts are study evidence. The tables above preserve the assumptions and outcomes in the repository.

From its `game` directory run:

```powershell
$c = '../work/continuity-plan-audit'
npm run test:balance -- --suite=custom --case=$c/cases.json --out=$c --seed=17713 --trials=256 --query-seconds=20
npm run test:balance -- --suite=custom --case=$c/cases.json --out=$c/confirm --seed=51771 --trials=256 --query-seconds=20
node "$c/project.cjs"
$h = '../work/continuity-plan-hunts'
npm run test:balance -- --suite=custom --case=$h/cases-baseline.json --out=$h/baseline --seed=1729 --trials=32 --query-seconds=20
npm run test:balance -- --suite=custom --case=$h/cases-alternates.json --out=$h/alternates --seed=1729 --trials=32 --query-seconds=20
npm run test:balance -- --suite=custom --case=$h/cases-confirmation.json --out=$h/confirmation --seed=64097 --trials=96 --query-seconds=20
node "$h/extract.cjs"
```

For reconstruction, cross the skills in §1 with `examiner:8` and `dungeon:7:glacier-seer` at the stated settings. Hunt IDs in regional order are `b101 b201 b301 b401 b501 b603 b703 b803`; controls are `b502 b602 b704 dungeon:8:charter-wraith`. Use entry skills 40/53/62/70/78/85/91/96 and 115.1 for the mastery control. Earlier regions use leather with starter weapons. Later regions use the plate kit and variant IDs 2/7/27/10 in discipline order swords/fencing/archery/magery. Melee dodge and ranged kite. Restock in town and compare field-only with identical seeds.

The projection uses `ceil((target − entry) / (combatRate × multiplier))` full lives per region, then `ceil(lives / productive kills per outing)`. First-time exercise counts are 7/10/10/12/11/11/10/6, each paying the rounded clean base `1.2 × (15r + 10)`; first Examiner pays `60r + 40`. Each kill rolls `CreatureLoot.hostileRoll` with alternating surface/dungeon starting on the surface, zero luck and no item liquidation. Seed the unsigned 32-bit LCG with 31103 through 31614, multiplier 1664525, increment 1013904223. Use rounded gold per kill. Entry costs `15r` and rare shop gear costs `round(160 × (1 + 0.2r))`. Opening wallet plus earned receipts minus settled expenses equals closing wallet on each individual route. Rare odds use `1 − (1 − p)^n`. The model is an affordability sensitivity calculation; the ranked bout, recommendation UI, candidate practice curve and postgame challenge do not exist as a playable build yet.
