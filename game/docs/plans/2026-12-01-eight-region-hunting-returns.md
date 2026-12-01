# Hunting returns and readiness across eight regions

**December 1, 2026 · Pre-build study.** A specialist trained the same damage discipline from Tallyport to Aldermoot using basic attacks throughout. On the slower candidate, the median character meeting the final skill and gear benchmark took **384 ordinary kills in 42 outings** when allowed to enchant earned gear. There were 168 final qualifiers in 192 runs. Of the original 192, **122 met the benchmark at every town**. Among those continuously qualifying runs, the median was 369 kills, 41 outings and 497 field minutes. The campaign advances geographically after each regional observation so misses remain visible. [Design and regional targets](2026-12-01-hunting-progression-and-cartographers.md)

## How much local hunting buys readiness?

The target primary skills are 50, 60, 68, 75, 83, 89, 95 and 97. They sit inside the proposed regional bands. Ordinary regional gear is the discipline-specific median earned set at that skill in an independent no-workbench calibration. Aldermoot uses the 75th percentile to represent a strong set. These are candidate readiness measurements, not mandatory counters at doors. A live-combat ranked dojo does not exist yet. This table estimates time to arrive prepared for **both** regional fights; the next section tests the published keeper independently.

Medians below use runs that met both criteria locally. Kills, outings and minutes are **additional in this region**; gold and item counts are cumulative at the checkpoint before the local keeper. “Met” includes the full denominator. Everyone continued even after a miss. A missed target means the character had reached the skill but still fell short of the gear comparison after eight extra outings. Each outing contains up to ten wins; combat SQL assumes 20 seconds per submission. Time includes recovery, town returns and between-target allowances, and excludes regional exercises, actual map navigation and the boss bouts.

| Region | Skill | Kills | Outings | Field min p50 / p90 | Met / 192 | Spendable gold | Rare-grade finds | Equipped weapon / body magic |
|---|---|---|---|---|---|---|---|---|
| Tallyport | 50.1 | 43 | 5 | 52 / 68 | 192 | 609 | 1 | I / I |
| Brackwater | 60.1 | 47 | 5 | 58 / 82 | 188 | 1,718 | 3 | I / I |
| Haverly | 68.1 | 41 | 5 | 53 / 73 | 186 | 3,243 | 5 | II / II |
| Four Fords | 75 | 37 | 4 | 45 / 57 | 191 | 5,327 | 7 | III / II |
| Cinderwick | 83 | 60 | 6 | 80 / 111 | 153 | 9,556 | 10 | III / II |
| Kell | 89 | 51 | 6 | 68 / 96 | 166 | 13,880 | 13 | IV / II |
| Highwatch | 95 | 61 | 7 | 90 / 117 | 172 | 19,643 | 16 | IV / II |
| Aldermoot | 97 | 22 | 3 | 42 / 57 | 168 | 23,243 | 19 | V / II |

The earlier 49-outing estimate modeled ten useful lives per 20-minute trip and went to each regional training ceiling. This run stopped at challenge-ready skill and gear, used real useful damage and equipped learning bonuses, and timed the simulated attacks and recovery. Across final qualifiers, the central 80% took **38–54 outings and 6.6–12 field hours**. Human exploration, extra pulls, downtime, retries and time learning SQL remain additional.

## Can the current game actually enforce that progression?

For each policy, 48 seeds in each of four disciplines provided 3,072 arrival and end-of-budget character snapshots. Four paired repeats against each regional **story keeper and outdoor Examiner** produced 24,576 fights per policy. Each fight used a separate rested clone. The Examiner is an existing field opponent and does not stand in for a new dojo master. Arrival includes the first half of local lessons, one ordinary shop visit and restocking, before local hunting.

| Region | Keeper, workbench arrival wins | Keeper, workbench after hunting wins | Keeper, no workbench arrival wins | Median keeper seconds, workbench arrival → after hunting |
|---|---|---|---|---|
| Tallyport | 768/768 | 768/768 | 768/768 | 116 → 105 |
| Brackwater | 768/768 | 768/768 | 768/768 | 94 → 84 |
| Haverly | 768/768 | 768/768 | 768/768 | 106 → 105 |
| Four Fords | 768/768 | 768/768 | 768/768 | 84 → 84 |
| Cinderwick | 768/768 | 768/768 | 768/768 | 105 → 84 |
| Kell | 768/768 | 768/768 | 768/768 | 126 → 104 |
| Highwatch | 768/768 | 768/768 | 768/768 | 169 → 146 |
| Aldermoot | 768/768 | 768/768 | 768/768 | 211 → 188 |

The current keeper tests tell us whether the earned equipment and skill suffice for a fresh duel. They do not measure reaching the room safely while wounded or fighting through adds. Characters in these tests already trained through earlier regions. The same arrival results do not apply to a fresh character running straight to Aldermoot. The fixed-loadout ladder makes that distinction visible: the 16,384-fight Examiner matrix produced Council deaths of 430/512 at skill 50, 272/512 at 70, 154/512 at 85 and 36/512 at 95. In regional order, skill-70 deaths were 0, 0, 0, 0, 1, 60, 153, 272 per 512 starts. That fixture kept the leather kit, whereas the campaign equipped and sold actual drops. Four repeats of one saved state are correlated.

**Design decision.** Keep training optional in form and necessary in effect. Use the same earned snapshots at arrival, halfway to readiness and at readiness for the regional dungeon approach, keeper and future live dojo. Compare injury, supplies, retreat, victory probability and time. Tune the first meaningful obstacle that a premature build bypasses. Avoid stretching HP just to add prompts. In particular, preserve the planned absolute skill-45 Council boundary, the skill-85/decent-gear final dojo loss, and the challenging 95+ strong-gear fight. The door to a dungeon stays open. Basic attacks alone won every tested keeper encounter.

## Coin, resale and spending

**Where to tune first.** Four Fords took a median 45 field minutes, followed by 80 in Cinderwick. Cinderwick also had the lowest gear-target coverage with a workbench, 153/192. Test a second viable on-tier hunting ground there and compare the existing golem camp with a faster, lower-income choice. Highwatch carried most of the final skill climb. Aldermoot took only three local outings at the median because entrants had already trained to about 95. Give the final master its intended difficulty without imposing an extra kill quota. Before slowing practice again, measure the actual journey from bank to camp to boss and back.

| Region | Earned coin and first-time cash | Of which ordinary hunt coin | Vendor proceeds | Total purchases and service | Of which enchanting | Wallet before keeper | Closing wallet, all runs |
|---|---|---|---|---|---|---|---|
| Tallyport | 496 | 406 | 239 | 174 | 70 | 609 | 915 |
| Brackwater | 1,670 | 1,084 | 727 | 733 | 105 | 1,718 | 2,279 |
| Haverly | 3,251 | 1,858 | 1,305 | 1,444 | 285 | 3,243 | 4,029 |
| Four Fords | 5,439 | 2,814 | 1,984 | 2,242 | 570 | 5,327 | 6,453 |
| Cinderwick | 9,047 | 4,737 | 3,099 | 2,708 | 680 | 9,556 | 11,159 |
| Kell | 12,990 | 6,688 | 4,071 | 3,404 | 1,130 | 13,880 | 15,566 |
| Highwatch | 18,032 | 9,605 | 5,291 | 3,909 | 1,200 | 19,643 | 21,636 |
| Aldermoot | 21,946 | 10,786 | 6,079 | 5,021 | 2,020 | 23,243 | 24,397 |

Each simulated wallet reconciles exactly from 55 starting gold plus collected coin and sales minus spending. The independently calculated table medians can differ when added. The last column includes that town’s story keeper, Examiner and remaining lessons through region VII; it uses all runs. Gold is liquid wealth before optional purchases like a house or horse. The simulator equips useful items and sells spare non-unique gear for native vendor value on return to town. It skips hide/material resale, dojo entry fees and prizes, jackpot items and optional vault chests. The final qualifying wallet’s p10–p90 was 20,266–27,765, and median workbench spend was 2,020. One future dojo entry per region at today’s 15 × Circle would cost 540 gold in total before retries or prizes.

## What actually accumulates

All columns are counts or levels **before** the current keeper, across local qualifying characters. Rare, epic and legendary are mutually exclusive item grades at acquisition. The grade includes native material, workmanship and enchantment promotions. Random regional exercise rewards and battle loot count; purchases, first Examiner relics and later upgrades at the bench do not inflate the drop count. Named relics from earlier Examiners are counted separately. Magic finds include any weapon discipline and six defensive slots. The highest natural level is the highest seen across the journey; it can belong to an item the character sells.

| Region | Rare / epic / legendary | Rare from ordinary hunting | Previous named relics | Magic weapons / defensive pieces found | Best natural magic W / armor | Best currently worn armor magic |
|---|---|---|---|---|---|---|
| Tallyport | 1 / 0 / 0 | 1 | 0 | 0 / 0 | — / — | I |
| Brackwater | 3 / 1 / 0 | 2 | 1 | 1 / 1 | I / I | I |
| Haverly | 5 / 1 / 0 | 3 | 2 | 1 / 2 | I / I | II |
| Four Fords | 7 / 2 / 0 | 4 | 3 | 2 / 3 | I / I | II |
| Cinderwick | 10 / 3 / 0 | 7 | 4 | 3 / 6 | II / II | II |
| Kell | 13 / 4 / 1 | 9 | 5 | 5 / 8 | II / II | II |
| Highwatch | 16 / 5 / 1 | 12 | 6 | 7 / 12 | II / III | II |
| Aldermoot | 19 / 6 / 1 | 13 | 7 | 8 / 14 | III / III | III |

By the final checkpoint the typical qualifying hunter had seen **19 rare-grade finds** (p10–p90 13–25), kept 4 equipped rare-grade pieces, and worn 4 enchanted items of any rarity. The existing rare grade is common enough to serve as ordinary progression. A first Council mark supplies the eighth named Examiner relic after this checkpoint. Proposed exceptionally rare dungeon weapons and collectibles have no published drop table. As an illustration only, designate one ordinary quarry per dungeon and give it one independent 1-in-1,000 roll. At the median 63 eligible kills across eight dungeons, the chance of finding even one is about 6.1%. The affordability model assumes no such item.

## Does using the workbench change the result?

| Region | Target met, found/shop gear | Target met, workbench | Outings, found/shop → workbench | Gold, found/shop → workbench | Worn weapon/body magic, found/shop |
|---|---|---|---|---|---|
| Tallyport | 189/192 | 192/192 | 5 → 5 | 698 → 609 | — / — |
| Brackwater | 175/192 | 188/192 | 5 → 5 | 1,891 → 1,718 | — / — |
| Haverly | 157/192 | 186/192 | 5 → 5 | 3,855 → 3,243 | — / — |
| Four Fords | 155/192 | 191/192 | 4 → 4 | 6,486 → 5,327 | — / — |
| Cinderwick | 119/192 | 153/192 | 6 → 6 | 11,159 → 9,556 | — / — |
| Kell | 125/192 | 166/192 | 6 → 6 | 16,339 → 13,880 | — / — |
| Highwatch | 118/192 | 172/192 | 6 → 7 | 22,893 → 19,643 | — / — |
| Aldermoot | 82/192 | 168/192 | 3 → 3 | 27,617 → 23,243 | — / midpoint of none and I |

The two policies use the same seeds, region targets, one stall visit per region and eight-outing extension. In the no-workbench policy 35/192 met all eight regional targets and 82/192 qualified in Aldermoot. Final qualifiers had median 10 magic weapon and 16.5 magic defensive finds, including items for other builds. A character can rationally wield an unenchanted weapon with better damage. Workbench users paid native prices with collected gold, regional materials and sigils to improve the equipped weapon or body armor. The comparison does not establish that every player needs enchanting.

| Discipline | Final targets met, workbench | Skill | Wallet | Rare finds | Worn weapon / strongest worn armor enchant |
|---|---|---|---|---|---|
| swords | 41/48 | 97 | 22,763 | 19 | V / III |
| fencing | 45/48 | 97 | 22,971 | 18 | V / III |
| archery | 38/48 | 97 | 24,264 | 19 | V / III |
| magery | 44/48 | 97 | 23,359 | 20 | V / III |

One actual swords run (seed 150033) met the targets in all eight regions. It was selected for proximity to the pooled median total kills and final wallet. Its kills by region were 42, 49, 44, 41, 86, 41, 67, 25. It arrived at the final trial with 97 Swordsmanship, 23,382 gold, 20 rare-grade finds, and weapon/body enchantments V/I. This is a single coherent inventory. Separate medians in the tables need not describe one individual.

## Study assumptions and reproducibility

- The game source tree was `e0161664360b0ea456c5c33a8e42626404e74814`. The maintained basic-fight runner used native damage, skill fractions, skill ceilings, loot rolls, item magic, item valuation, healing and boss rewards. Only pre-100 primary practice was multiplied by 2.35 inside the disposable campaign process. Synthetic starts give melee/archery specialists 40 in the studied weapon in place of the warrior’s starting Swordsmanship; mages start on the mage path. Everyone begins with common equipment, a matching uncommon guide-skip weapon, two exercise credits and 55 gold. No advanced technique, purchased skill, household funding, free bench components or forced rare drop was used.
- The hunt alternates surface and dungeon encounters, cycling all eligible ordinary on-tier roster entries in each region. Each defeated dungeon spawn gets a new generation. Ten percent of combat answers are wrong, with uniform 20-second prompts, normal opening range, melee standing or ranged kiting, and draughts below half health. Recover mana between pulls. Allow 15 seconds between targets and 60 seconds per town return. Return early at low health with no draughts. A loss assumes successful body recovery, a three-minute delay and a return to town. Quests use clean one-time rewards. Manual exploration, path hazards, crowding, respawn waits, banking and actual human SQL speed can materially change the totals.
- Calibrate using 32 independent no-workbench seeds per discipline at its first skill-target checkpoint. Score the equipped combat gear across slots using 4 points per damage or XP stat, 3 per defense, 2 per precision or vitality, 1.5 per warding, 1 per embers/focus and 0.5 per slaying. Physical defense and incremental magical mitigation respect the native 60% cap. Learning/luck/gold are minor tie-breakers when selecting items. This is an explicitly modeled set score. A real dojo’s survival and output will be the deciding evidence. Evaluate 48 new seeds per discipline per policy (150001–150048; calibration 92001–92032). Gear qualification is checked at town returns after the skill target; misses can still continue geographically. Dojo win percentages are **pending**.
- The shop allows one ordinary regional stock roll, with purchases from the existing purse. The workbench tries Power on the active weapon then Protection on body armor, compatible and affordable through the native quote, retaining a 30 × region cash reserve. It only applies upgrades that increase the simulated set value. Earned sigils and single-use materials are deducted. Unopened dungeon vaults do not produce chests or relics in this route. Crafted enchantments can raise worn magic above the strongest natural find.
- Local reproducibility files live under `work/region-ready/` in the battle-study checkout. From that checkout run `node work/region-ready/campaign.cjs cal 32`, then `node work/region-ready/campaign.cjs eval 48` and `node work/region-ready/campaign.cjs benchgear 48`. Run `node work/region-ready/bench.cjs` for found/shop gear, and `node work/region-ready/bench.cjs work/region-ready/enchanted-checkpoints.jsonl work/region-ready/enchanted-bench.json . work/region-ready/benchgear.json` for the workbench checkpoints. The fixed Examiner curve is in `work/regional-ladder-revision/custom.json`. No live game behavior was modified.
