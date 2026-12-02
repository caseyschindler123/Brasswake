# Eight-region hunting implementation and release

Status: released and verified on 2026-12-02 UTC at `816d03f15a570e0c286b9ee02f8d8d8e9c273e08`. The core gate, all twelve browser shards, the release aggregate, GitHub Pages deployment and all eight hosted checks passed. An independent public check at 03:57 UTC matched the commit, HTML SHA-256 `4b28e8a658dd731e153cbb8815c9a31ed03cfc49f5bfc67237535d99ff564e6d` and the versioned game script. [Release Actions 46797256390](https://github.com/caseyschindler123/Brasswake/actions/runs/46797256390)

1. Integrate the verified early Dev slice with current main. Extend actual hunt sites, floor signs, keeper opposition and personal ranked progression through Aldermoot.
2. Qualify the main character for the Grand Audit with the prior seven marks and the final dojo. Preserve completed endings and legacy household tournaments. Prove that the early-skill Council and underprepared final-dojo controls cannot chip through the fight.
3. Add repeatable dungeon-specific rewards and an optional combat mastery challenge. Keep ordinary earning, equipment routes, resource caps and existing story/vault access viable.
4. Run the all-region carried campaign, early and late difficulty boundaries, multi-pull retreat sensitivity, economy and rare checks, and actual player-facing phone/desktop verification. Record achieved ranges and limitations.
5. Verify current release ancestry and the full gate. Push one integrated game revision, monitor exact commit Actions and the hosted release receipt, and update the release record.

[Full design, gates and pre-build evidence](2026-12-01-hunting-progression-and-cartographers.md)

## Candidate decisions

- Carry the same damage discipline, goods and money through all eight towns. All eight masters offer personal, nonlethal ranked bouts. A won bout opens the next rank. Travel, dungeon floors, keeper chambers and lessons stay accessible. The Grand Audit requires the first seven marks and the Aldermoot rank on the main character. Older Council winners retain their completion. The endgame guards apply to direct hits and ongoing damage, so a low-skill build cannot chip through over time. Late clean hits can finish a lightly equipped skill-50 character.
- Most eligible practice in a primary damage discipline below 100 uses 2.35× the old rate. On-tier prey in Cinderwick and Highwatch uses 3.25× and 3.35× respectively. These exceptions address the longest observed hunting gaps. Attribute growth, support gain, creature ceilings, caps and post-100 practice rates follow their existing rules. In Tallyport and Brackwater, successful Recover doubles mana only while safely disengaged. The ordinary skill thresholds remain benchmarks, and new techniques are optional.
- The cartographer gives discipline-specific local hunts from authored species with reachable public waypoints. Floor signs describe through-route danger. Deep vault rooms, early keeper routes and the optional Aldermoot Borrower’s Wraith have distinct purposes. The new side encounter on Floor IV recommends 118–120 and leaves the story and existing vault requirements intact.
- Each dungeon has a repeatable ordinary keepsake, rare weapon, rare body armor and collector trophy. Eligible ordinary kills roll the keepsake at 1/250. Eligible deep bosses roll weapon and armor independently at 1/1,000 each and the trophy at 1/10,000. The keepsakes and trophies have collection records. Conventional gear and workbench upgrades underpin progression. Every special find keeps its source record and stays on the corpse if the bag is full.

## Supplemental combat experiments

The repeatable Brackwater matchup replayed a ready save at full or 55% HP, 10% or 25% SQL mistakes, and contact or normal range. In two independent 128-character batches, the injured mage at normal range lost 24/32 and 23/32 when focusing the Reed Guardian. Clearing the Marsh Goblin first reduced those losses to 8/32 and 10/32. The cartographer now teaches this choice. A sprint down the tested route escaped every early pull even after a third patrol joined. The third patrol dealt no damage to the continuous sprinter. That result measures an unobstructed escape once the player commits, and natural encounter frequency still requires field observation.

The separate Dev experiments compared instant healing to linear healing over five active seconds, fast correct SQL damage, and a 30% stronger starter Spark. The linear heal reduced deaths in some solo fights by freeing time for attacks. On a three-caster retreat it caused 50 deaths out of 240, versus zero with instant healing. The Spark test used the experimental healing rules. The regional release candidate uses the currently published healing, speed and Spark rules. These mechanics remain separate Dev balance experiments.

## Carried campaign

All 32 seeded specialists reached reliable readiness in every region and beat the Council. The cohort uses eight characters per discipline, starts at skill 40 after the guide, equips earned equipment, buys or sells at the local stall, and improves two equipped slots at the ordinary workbench when it can pay. There are up to eight kills per outing, 20 seconds per SQL submission and a 10% chance of a wrong answer. At readiness, each of two seed blocks requires at least 10 paired keeper and dojo wins in 12 attempts.

| Region | First keeper / dojo outings | Ready outings / kills | Skill | Hunt min p50 / p90 | Gold available including bank | Cumulative rare-grade hunt items | Equipped weapon / body enchantment |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tallyport | 4 / 4 | 4 / 32 | 48.8 | 46 / 55 | 443 | 1 | 0 / 0 |
| Brackwater | 4 / 5 | 6 / 48 | 58.9 | 62 / 69 | 1,183 | 2 | 0 / 0 |
| Haverly | 3 / 2 | 3 / 24 | 63.9 | 35 / 42 | 1,410 | 3 | II / II |
| Four Fords | 2 / 4 | 4 / 32 | 70.7 | 39 / 60 | 2,628 | 5 | III / III |
| Cinderwick | 4 / 7 | 8 / 64 | 78.8 | 81 / 100 | 5,114 | 9 | III / III |
| Kell | 4 / 5 | 6 / 48 | 83.9 | 74 / 129 | 6,974 | 12 | IV / IV |
| Highwatch | 8 / 7 | 8 / 64 | 91.1 | 113 / 130 | 9,242 | 14 | IV / IV |
| Aldermoot | 3 / 6 | 8 / 64 | 96.6 | 129 / 142 | 12,328 | 18 | V / IV |

The median individual spent 587 minutes hunting across 49 outings and finished the Council at 96.7 skill with 12,923g. The full model spent a median 2,245 minutes because it challenged each available opponent early and retried after each outing until the first victory. Those totals include town activities and travel allowances. The fixed SQL clock, modeled practice, replacement routes and assumed corpse retrieval are study settings. A player who follows advice and skips premature fights can avoid many of those attempts. Haverly was the shortest stop. Cinderwick still asks for more preparation for its dojo than for the keeper, particularly for fencing. Highwatch was the most demanding region before Aldermoot.

On the authored paths with stairs and supplies carried through each fight, 17/256 arrival characters and 254/256 ready characters defeated the keeper. The two ready deaths were a Highwatch fencer who used all three draughts during the boss fight and an Aldermoot archer who reached the Archivist on 44 HP with no draughts. Median successful approaches ran from 10–13 minutes in the first two towns to 40.5 in Highwatch and 48.9 in Aldermoot. The route study assumed stationary, sequential pulls and unopened shortcuts. The separate Brackwater study measures overlapping pursuers.

Two earlier 64-character cohorts compared ordinary workbench access with acquisitions alone under the same seeds. Both finished the campaign without a named weapon, named armor or collector trophy. The no-workbench cohort took 50 outings and 609 hunt minutes at the median versus 49 and 587 with the workbench. Median spendable funds at finish were 15,463g versus 12,943g. This comparison predates the last Aldermoot guard adjustment. The 5,000g cottage plus resupply reserve first became affordable in Cinderwick, Kell or Highwatch across these upgrade-buying routes. A dedicated house-saving route remains a separate question. By Haverly, 28/32 final-cohort characters could fund a 650g horse, two illustrative upgrades and a resupply reserve. That calculation uses actual cash and assumes matching stock.

The companion two-hour field study ran 160 sessions per region at each of 10% and 25% mistakes, sharing the same earned outfits between arms. All 2,560 modeled sessions survived, with a 95% Wilson lower bound of 97.7% within each 160-session group. At 10% mistakes the median kill counts ranged from 73 to 94. Average net banked coin after supplies ranged from 338g/hour on Wharf Rats to 1,484g/hour on Frost Harpies. This is a steady, solo-pull route with supplies and wounds carried within each sortie and no sale proceeds. Confidence intervals describe seeded runs that reused characters. Natural packs, body loss and human travel are separate risks.

## Endgame boundaries

| Fixture | Result |
|---|---|
| Final dojo, skill 85, median and strong earned gear, perfect SQL | 0/1,024 wins |
| Final dojo, skill 95, strong earned gear, 10% wrong | Swords 37/128 · fencing 42/128 · archery 36/128 · magery 45/128 |
| Final dojo, skill 98, both gear bands | 1,024/1,024 wins |
| Council, skill 45, both gear bands, perfect SQL, entry bypass in study | 0/1,024 wins |
| Skill 50 sword user, common weapon, leather, full health, perfect SQL | One landed hit ended each of 216 fights across the final dojo, Archivist and Council. |
| Skill 120 veteran, strong earned kit, Tallyport Wharf Rat, Gull and Crab | 1,445/1,536 cleared in one correct submission. |
| Optional Borrower’s Wraith, enchanted fixture, 10% wrong | Skill 95 won 0/256. Skill 120 won 204/256, ranging from 42/64 for magery to 62/64 for fencing. |

The native rank and Council access paths were exercised on carried characters. The guard applies to ordinary attacks, skills, prepared spells, bleed and riposte through the live damage pipeline. The threshold study deliberately bypasses the Council entry condition to test combat separately.

The skill-95 estimate depends on the particular earned gear sampled. A second test on the smaller final cohort gave 41, 46, 27 and 28 out of 128 respectively. The archer and mage estimates were below the 25% target, with confidence intervals spanning it. The exact 85/45/98 boundary outcomes reproduced. The close-to-target performance does not imply identical win rates for every rare or upgraded loadout.

Tests with a skill-40 basic melee kit and perfect SQL produced 121/128 deaths against the Barnacle Guard on Floor II, and 128/128 against either the Wreck Diver on Floor III or the Anchor Crab on Floor IV. All deaths were on the first landed hit. On open ground, optimal ranged movement could still beat those isolated creatures. Authored corridors and a second pursuer remove much of that space. The floor route and pack tests retain this distinction.

Current reproduction commands and sample policies are in the [balance runner instructions](../../test/balance/README.md).

## Vault correction

The first push applied the optional mastery guard to the existing deep vault guardians. The Cinderwick walking expedition exhausted its query budget on the Foundry Master with a skill-100 mage. In a matched combat comparison on three existing bosses (Cinderwick, Kell and Highwatch) and all four disciplines, the original source cleared 0/768 perfect-SQL attempts at skill 100 with the enchanted fixture and three draughts. Confining the guard to the new Aldermoot side encounter yielded 768/768 under the same settings. The correction preserves vault guardian telegraphs and practice ceilings. The standard Cinderwick and Highwatch phone browser cases passed on the corrected preview, including the actual vault claim, reload and return.

## Examiner re-entry verification

The earlier workflow also showed that the First Circle Examiner's re-entry test exhausted its fixed follow-up budget with the existing skill-44 fixture. All three browser profiles reproduced a failure with that fixture on the corrected game build. A prepared skill-54 fencer passed twice in each profile. The test still requires a nonlethal first Backstab, persistent wounds and committed SQL phase after disengaging, and a subsequent victory with the same follow-up action budget.

## Guided journey corrections

The old phone WebKit thief run clicked Odalys instead of Hesper during the SQL lessons. The guided test now walks to the side of the master and checks the name on the actual contact control and dialogue. The next release attempt cleared the core and eleven of twelve browser jobs. Its last WebKit shard showed the guided crafter spending four bandages in one opening against a Wharf Rat, without using the opening for an attack. The guided combat runner now returns to its attack plan after one instant heal per SQL action. The journey still uses the ordinary player controls, supplies and earned progression under the existing deadlines. The corrected crafter and thief journeys passed on all three local browser profiles and in the final exact-commit CI.

## Continuous dungeon walks

The corrected build completed full phone Chromium expeditions in Cinderwick, Kell, Highwatch and Aldermoot, including vault claim, reload and the walk back out. Brackwater, Haverly and Four Fords had completed the same walk in the earlier candidate. In the exact corrected Tallyport walk, the prepared mage ran critically low on mana and died on Floor III while approaching a note. The standard component checks separately cover all eight vaults in three browser profiles. A continuous route can pull much more opposition than the sequential route model, and the test's route tries to visit every objective in one trip.
