# Early-region recovery and accidental pulls

Local Dev follow-up to the Tallyport and Brackwater slice. Preserve the earned-skill curve, spell damage and keeper/dojo tuning while testing two changes.

1. Compare a safe mana-recovery adjustment with the previous campaign on its original seeds. Verify that combat HP and damage stay consistent and that the improvement is visible over a whole hunt.
2. Show a player whose correct attack is visibly struggling against a regional guard why the attack did little. Verify the message and the opportunity to concede or retreat.
3. Use carried arrival and ready characters from all four builds. Compare single pulls with an accidental second attacker, including an injured/retreat case. Both enemies must share the game clock, target and player resources. Report genuine failures, escapes and kills separately.
4. Run focused rule and browser checks, inspect the phone and desktop presentation, then retain reproducible commands and results on the local branch.

## Earned progression

Median of 32 seeded characters per build. Each starts at 40 in its primary damage skill, carries its own equipment and purse into Brackwater, and spends 20 seconds per SQL submission with a 10% error chance. An outing allows up to eight kills. “Ready” is the first checkpoint where the same character wins both a solo keeper and a ranked dojo bout in at least 80% of 24 paired trials, twice on different seeds. Individual first wins can come sooner.

| Region and build | First keeper / dojo, outings | Ready outings / kills | Ready skill | Hunting minutes, median (middle half) | Gold on hand | Equipped weapon damage / armor |
|---|---:|---:|---:|---:|---:|---:|
| Tallyport swords | 4 / 4 | 4 / 32 | 48.6 | 40.1 (39.1–47.3) | 441 | 17 / 17 |
| Tallyport fencing | 4 / 3 | 4 / 32 | 47.9 | 37.8 (36.8–38.2) | 385 | 16 / 16 |
| Tallyport archery | 5 / 4 | 5 / 40 | 49.8 | 51.5 (50.7–52.3) | 440 | 16 / 20 |
| Tallyport magery | 4 / 4 | 5 / 40 | 49.8 | 54.2 (45.1–55.0) | 413 | 17 / 18 |
| Brackwater swords | 5 / 5 | 6 / 48 | 58.4 | 62.7 (60.2–69.8) | 1,068 | 17 / 36 |
| Brackwater fencing | 5 / 6 | 6 / 48 | 57.4 | 57.3 (55.6–64.8) | 1,089 | 18 / 38 |
| Brackwater archery | 5 / 6 | 6 / 48 | 59.4 | 66.7 (64.7–75.5) | 1,112 | 18 / 35 |
| Brackwater magery | 5 / 5 | 6 / 48 | 58.5 | 67.5 (65.3–76.8) | 996 | 19 / 33 |

All 128 characters reached readiness in both regions. No character won both arrival probes together. Hunt minutes exclude town tasks, travel between regions and challenge attempts. With those regional activities counted, median time to readiness ranged from 135–151 minutes in Tallyport and 217–235 minutes in Brackwater. Keeper deaths are possible before readiness. Ordinary single-target campaign hunts produced zero deaths under this policy.

### What changed mage downtime

| Region | Original top-up after every pull | Original recovery, wait for half mana | Double safe recovery, wait for half mana |
|---|---:|---:|---:|
| Tallyport hunt minutes / recovery submissions to readiness | 67.0 / 64 | 55.7 / 37 | 54.2 / 25 |
| Brackwater hunt minutes / recovery submissions to readiness | 83.3 / 79 | 69.9 / 44 | 67.5 / 29 |

Most of the time saving came from waiting until half mana. Doubling the return on a safe Recover removed another 12 and 15 median submissions in the respective regions. The submission count includes town and challenge preparation as well as outings, so multiplying the count change by 20 seconds will not give the hunt-time change. The previous-policy run reproduced the earlier campaign summary exactly. The adjustment leaves the player in control of when to recover. Pursuit and ranked bouts use ordinary recovery. HP, damage, stamina gain and the regional skill curve retain their previous values.

### Weak-hit feedback

The original saved cohort supplied 512 arrival fights and 512 ready fights, evenly split between the two regions and the keeper/dojo. A correct, full-strength, nonlethal hit now explains a severe guard penalty and reports its actual damage. The player sees Concede in the dojo or directions to move away from a keeper. All 512 losing arrivals saw the cue, typically on SQL submission two. Only two of the 511 ready wins saw it, both on the same Brackwater character. It indicates a difficult matchup and can appear in a winnable fight.

Conceding at the first cue would have saved a median 5m31s in Tallyport and 5m52s in Brackwater among those losing arrival bouts. For keepers, the median remaining time until defeat was 5m46s and 9m04s. Actual time saved depends on completing a physical retreat.

## Accidental second pulls

7,936 encounters replayed the adjusted campaign's 512 saved checkpoints. Single and double pulls start from the same character, position and random seed. Each scenario places ordinary enemies at their authored position or on a reachable point within their patrol. The second monster has to see and pursue the player. Both share the live combat clock, which pauses during SQL. Ordinary entrance-floor camps paired a Shore Crab with a Wharf Rat or a Bog Leech with a Marsh Goblin. The keeper comparisons paired the Drowned Knight with a Wharf Rat or the Reed Guardian with a Marsh Goblin.

The table shows deaths among **ready** characters who stand, fight the keeper first and use carried draughts at half health. Each cell gives single-keeper deaths → keeper-plus-add deaths out of the same 32 characters. Prepared characters start rested with a 10% SQL error rate. Injured characters start at 55% HP and make 25% SQL errors. Those two stresses were changed together.

| Build | Tallyport prepared | Tallyport injured | Brackwater prepared | Brackwater injured |
|---|---:|---:|---:|---:|
| Swords | 5 → 11 | 12 → 18 | 0 → 0 | 2 → 5 |
| Fencing | 1 → 3 | 5 → 18 | 0 → 0 | 0 → 4 |
| Archery | 0 → 1 | 5 → 14 | 0 → 0 | 1 → 9 |
| Magery | 1 → 6 | 4 → 13 | 2 → 5 | 8 → 20 |

At arrival, all 128 characters in each region died if they stayed to fight the keeper while injured, with or without the second attacker. On the ordinary camps, every build won every hold-and-fight trial, even injured, at arrival and at readiness. The extra monster still cost time, HP and supplies.

| Enemy and starting condition | Mean damage taken, one → two | Mean draughts used, one → two | Median encounter seconds, one → two |
|---|---:|---:|---:|
| Tallyport camp, prepared | 2.2 → 7.3 | 0 → 0 | 62 → 105 |
| Tallyport camp, injured | 3.0 → 11.4 | 0.41 → 0.76 | 63 → 126 |
| Brackwater camp, prepared | 3.0 → 6.7 | 0 → 0 | 41 → 84 |
| Brackwater camp, injured | 3.9 → 10.6 | 0.39 → 0.67 | 44 → 108 |
| Tallyport keeper, prepared | 128.9 → 142.0 | 2.45 → 2.71 | 402 → 366 |
| Tallyport keeper, injured | 116.6 → 122.9 | 2.91 → 2.93 | 349 → 326 |
| Brackwater keeper, prepared | 117.5 → 133.1 | 2.04 → 2.48 | 522 → 476 |
| Brackwater keeper, injured | 107.6 → 123.2 | 2.80 → 2.97 | 479 → 436 |

Each arm pools 128 arrival and 128 ready snapshots. Times include 20 seconds per submitted query and run until victory or death. Earlier deaths can shorten the median keeper encounter. Among victories alone, an injured Tallyport fight took 415 seconds solo and 433 seconds with a rat. The Brackwater figures were 518 and 537 seconds. Supply use counts actual drinks across all outcomes, including deaths with supplies exhausted.

**Running away.** Starting toward the entrance after 2.75 active seconds let all 256 injured keeper-plus-add cases escape in each region. The keeper and its companion returned home before the stair. Waiting 18 active seconds raised deaths to 68/256 in Tallyport and 9/256 in Brackwater. Of those, 35 and 7 respectively died after actually starting to move. The corresponding solo-keeper late-retreat deaths were 36 and 0. Immediate escape was measured on a known open route with no third pursuer. These totals mix arrival and ready saves, and do not estimate the chance of a random death per hour.

**Ranged and mana sensitivity.** Attempting to kite at contact reduced damage from Brackwater camp pairs. In the Brackwater injured keeper pair, 8/32 ready archers and 22/32 ready mages died with this tactic (9 and 20 standing). At both stages combined, entering a prepared keeper pair on half rather than full mana raised mage deaths from 38 to 39 of 64 in Tallyport and 37 to 41 of 64 in Brackwater. A half-mana threshold for ordinary hunting still leaves a reason to top up before a keeper.

For one Brackwater fencer on arrival, the decision to flee came at 18 active seconds with 12 HP. The character ran almost six tiles before the Reed Guardian landed a lethal hit at 20 seconds. Both enemies were still in pursuit. This trace is reproducible with character seed 181002 and battle seed 23628455.

**Balance decision.** Retain the safe recovery increase and the existing two-region skill curve for the next iteration. These two low-tier camps serve as repeatable grind locations, and a second creature at a keeper gives retreat a measurable value. The clearest class-specific question is Brackwater magery under pressure. Compare keeper-first with killing the goblin first, cross HP and SQL error independently, and include a third patrol on one escape route before tuning global damage or mage HP. Short exposures on known routes cannot establish long-hunt survival or the frequency of accidental pulls.

## Verification and repeatability

From the worktree root, run the following with Node 24. Outputs contain per-seed saves, fights and summaries. Both studies use disposable characters.

~~~powershell
node game/test/balance/two-region.cjs 32 24 14 181001 work/recovery-study/previous.json --recovery=previous
node game/test/balance/two-region.cjs 32 24 14 181001 work/recovery-study/reserve.json --recovery=reserve
node game/test/balance/two-region.cjs 32 24 14 181001 work/recovery-study/candidate.json --recovery=candidate
node game/test/balance/trial-feedback.cjs work/recovery-study/previous-saves.jsonl work/recovery-study/feedback.json
node game/test/balance/pack.cjs --saves work/recovery-study/candidate-saves.jsonl --out work/extra-pulls
node --test game/test/progression.test.js game/test/combat-controller.test.js game/test/slice-trials.test.js game/test/live-combat.test.js game/test/balance/pack.test.cjs
~~~

50 focused tests passed. A repeat of the complete adjusted campaign on the final source reproduced the original candidate summary and byte-identical per-seed journeys and saves. Dedicated browser checks exercised safe and engaged Recover, resource caps, wrong SQL, guard messages, ordinary misses, conceding and movement in the actual keeper scenes. The existing browser pack regression passed on desktop and phone landscape. Desktop Chromium and touch Chromium at 390×720 portrait rotated to 720×390 were inspected. This is a local Dev experiment. Physical-device behavior, three-enemy escape, and human reaction times remain unmeasured.
