# Earned regional campaigns

For the released level and XP system, use the [progression release balance replay](progression-release.md). The creature combat tools below test encounter routes and mechanics. Results drawn from archived characters describe their recorded loadouts and source revision.

For a custom matchup, paired build comparison, action trace or two-hour hunt, use [Custom combat studies](matchups.md).

## Fishing market controls

Run the finite-route check from the repository root with Node 24.

~~~powershell
node game/test/balance/fishing-market.cjs --out work/fishing-market.json
~~~

The replay uses the current checkout’s quote and catch rules with a bounded captured route fixture. It covers starter, expert, optimized local tackle, same-day exhaustion, fresh regions and date rollover. Omit the output option for console results only. The [December 8 study](../../docs/studies/2026-12-08-fishing-market.md) records the matched comparison, inputs and native receipt checks.

## Whole-world creature combat acceptance

Run these commands from the repository root with Node 24. Build the revision you want to measure, then set `$env:BW_TEST_PORT = '31902'` and run `node game/test/server.js` in a separate terminal. Capture current geometry and spawns from that build. Replay using the same checkout so the snapshot and runtime rules stay paired. Node uses the browser combat callbacks, as in the campaign studies below.

```powershell
node game/test/balance/creature-route-snapshot.cjs work/creature-routes-input.json http://localhost:31902
node game/test/balance/creature-routes.cjs work/creature-routes-input.json work/creature-routes.json 32 805901
node game/test/balance/creature-survival.cjs work/creature-survival.json 1000 604219
# With the archived release-*-saves.jsonl cohort available
node game/test/balance/creature-earned.cjs <checkpoint-dir> work/creature-earned.json 64 716831
```

The snapshot records the local build receipt, physical obstruction and opacity,
spawn IDs and positions, and stair or objective approaches for every floor.
It also captures eight surface roads and all 14 retained camps. The runner can replay archived 24-camp snapshots with their original source.
Keep a copy of the input alongside the results so the same paths can be
replayed after a rules change. Recapture when terrain or spawn placements change. The [study record](../../docs/plans/2026-12-04-world-creature-combat.md) identifies the earlier mixed-build snapshot and the seeds used for the published comparison.

The route runner follows a terrain-valid route each way and replays a pair of
equal-length exposed and covered paths from the same tile whenever the layout
supports that comparison. It reports ranged launches, geometric contacts, HP
lost, deaths and timeouts. Exposure replays use fixed running speed and omit
body blocking. The separate pack comparison exercises a natural add and two
already-engaged creatures at full or 55% HP for each region with a suitable
pair. The survival runner covers matched gear with skill offsets, incorrect
SQL, Mend, late draughts and six consecutive pulls with carried wounds and
supplies. Twenty modeled seconds per query are spent outside the combat clock.
The earned-gear check replays every ready swords, archery and magery campaign
checkpoint for regions 3, 5 and 7 and records the input hashes. It carries
the equipment and resources from those checkpoints into the encounter.
Use the browser movement and dungeon component checks for native input, fog, stair transitions and recovery. Use `npm run test:dungeons` from `game/` for continuous first-to-last-floor expedition evidence after prepared entry. Neither field replays nor prepared browser entry measure what a new player earns before the dungeon.

## Historical use-based regional campaigns

Reproduce the estate balance studies from their recorded pre-level checkout using a common seed block. The commands and results below preserve that study’s practice-based rules. For current progression pacing and eligible XP, use the linked level-era replay above.

```powershell
node game/test/balance/two-region.cjs 12 8 160 1729 work/estate-casual.jsonl --regions=8 --workbench --hunt-style=casual
node game/test/balance/two-region.cjs 12 8 160 1729 work/estate-optimal.jsonl --regions=8 --workbench --hunt-style=optimal
node game/test/balance/two-region.cjs 6 8 160 1729 work/estate-spending.jsonl --regions=8 --workbench --hunt-style=casual --estate-spending
```

The hunt styles select quarry through the runtime practice matrix. Casual outings sometimes choose open country or deeper floors. The focused policy chooses stronger local practice and alternates between surface and dungeon when comparable. Both continue through skill 100 after the Council. Append `--start-skill=0` for the early-game stress cohort. The spending variant deducts a clear-ground cottage and stall, a modest extension and successive home upgrades while holding a reserve. Its household spending is separate from expedition costs and assumes the player already found suitable land. The JSONL output includes regional checkpoints, quarry outcomes, sale income and drops at acquisition. Its metadata gives the source fingerprint, seed block, cohort size and pacing policy.

For two-hour survival on the first recommended wilderness quarry in each town, use the earned readiness saves from the eight-region campaign.

~~~powershell
$checkpointFiles = @(Get-ChildItem work/full-hunting/release-*-saves.jsonl | ForEach-Object FullName)
node game/test/balance/field-study.cjs work/full-hunting/field-study.json @checkpointFiles
node game/test/keeper-approach.cjs work/full-hunting/keeper-approaches.json @checkpointFiles
~~~

The field study holds gear fixed, carries wounds and supplies, and budgets town service and recovery between solo pulls. It records clear counts, damage, heals, submissions, terminal outcome and cash net of modeled service through the last bank return. The route test follows actual floor and stair geometry through stationary sequential encounters. Use the pack comparisons below for simultaneous pursuers.

Run the study from the repository root with Node 24.

~~~powershell
node game/test/balance/two-region.cjs 32 24 14 181001 work/recovery-study/candidate.json --recovery=candidate
~~~

The positional arguments specify campaigns per build, paired battles per batch, maximum outings per region, first seed and output path. Pass `--start-skill=0` for a cold start with the same equipment and town preparation. The main sample starts at primary skill 40 for each archetype. Archery and fencing substitute their chosen skill and weapon for the warrior starting package.

The default is the original two-region comparison. To carry one character per seed through eight regions, earn each previous rank and collect the actual Examiner marks required for the Council, run:

~~~powershell
node game/test/balance/two-region.cjs 16 12 22 181001 work/full-hunting/earned.json --regions=8 --workbench
~~~

Omit `--workbench` for a comparison using dropped and purchased gear. The workbench arm buys only eligible weapon/body upgrades from region III onward, with real enchantment costs and earned materials. `--build=magery` or any of `swords`, `fencing`, `archery` runs one independent cohort. Keep the same first seed across builds and variants and use separate output filenames.

Use `node game/test/balance/campaign-report.cjs work/full-hunting/earned.json` for a regional table. Pass all four named build files to combine independent cohorts run in parallel. The report checks source, test policy and duplicate seeds. The report counts ordinary rare-grade drops separately from named finds, shop stock, and one-time Examiner and keeper rewards.

Use `node game/test/balance/dojo-boundary.cjs work/full-hunting/earned-saves.jsonl --trials=128 --seed=204220` to compare median and upper-quartile earned outfits across final-dojo skill bands and the skill-45 Council combat control. You can pass multiple build-specific saves files. The Council probe isolates combat strength. The carried campaign checks the actual entry restrictions.

For a matched recovery comparison, repeat with `--recovery=previous` and `--recovery=reserve`, giving each output a different filename. Previous reproduces the original recovery amount and tops up before every pull. Reserve keeps the original amount but waits until mana falls below half before topping up in the field. Candidate uses the same reserve policy with the playable increased mana return for a successful safe Recover. All three top up at town and before solo boss attempts.

### Testing simultaneous monsters and guard feedback

~~~powershell
node game/test/balance/pack.cjs --saves work/recovery-study/candidate-saves.jsonl --out work/extra-pulls
node game/test/balance/trial-feedback.cjs work/recovery-study/previous-saves.jsonl work/recovery-study/feedback.json
node --test game/test/balance/pack.test.cjs
~~~

The pack study loads each carried arrival and ready state onto its actual regional dungeon floor. It compares single and double pulls, injured and prepared starts, retreat timing, ranged movement in Brackwater, and full versus partial mage mana. `results.json` groups outcomes by route, build and stage. `pairs.jsonl` records each matched outcome, including both creatures' attacks, kills, heals, time, and how a retreat ended. The guard replay counts when the explanatory weak-hit message first appeared in each challenge fight. The [two-region follow-up report](../../docs/plans/2026-12-01-recovery-and-extra-pulls.md) gives the parameters and interpretation.

Use `--matrix` on Brackwater ready saves to cross 100% and 55% starting HP with 10% and 25% fully wrong SQL. Compare contact with a visible four-tile opening for archery and magery, prioritize the goblin after it notices the player, try movement, and flee after 2.75 or 18 active seconds. Full retreats follow the route to the stair after the first pursuers disengage. The crossing condition includes an authored third patrol on that route. Each output records where and when pursuit began, whether it overlapped, which foe delivered lethal damage, and times including 20 seconds per query.

~~~powershell
node game/test/balance/pack.cjs --matrix --saves work/recovery-study/candidate-saves.jsonl --out work/pack-matrix/main --seed 771201
node game/test/balance/pack.cjs --matrix --saves work/recovery-study/candidate-saves.jsonl --out work/pack-matrix/confirmation --seed 881201
~~~

Read Wilson 95% intervals per seed block. Both blocks reuse the same earned characters. Version 1 grades encounter death risk against the 5–25% challenge interval in hold-and-fight trials. Retreat instead reports deaths and arrivals at the stair as separate results. The scripted route tests a known third patrol and does not measure how often a real expedition creates that situation.

## Records

- The output JSON contains study settings, the starting runtime source hash and pooled counts with quartiles per build and region. Reached-only quartiles have separate reached and censored counts. Each region reports the original cohort separately from eligible entrants. The eight-region run adds p10/p90, Examiner and Council attempts, bank and spendable cash, equipped enchantment level and workbench spend.
- The adjacent JSONL contains the per-seed earned and zero-hunt journeys. Each arrival and outing checkpoint includes battle results, health, skill, equipment, time and purse changes. It records item pickups by source, rarity and enchantment level.
- The adjacent `-saves.jsonl` contains each earned arrival and first reliable state in the form `{ discipline, seed, r, stage, state, snapshot, elapsedSeconds }`.

## Measurements

- Each character completes a fixed subset of first-time regional exercises, sees one stall stock, equips gear selected by a combat-stat score, sells surplus gear, and resupplies at the healer. Tallyport begins after the introductory lesson with Tamsin’s uncommon weapon. The policy uses ordinary attacks, carries up to three draughts, and heals at 50% health. Melee stands and ranged attempts to kite.
- An outing takes up to eight single-target kills. Surface and dungeon trips alternate. After Brackwater the dungeon policy looks for the shallowest floor that offers useful practice at the character's current skill. It adds 45 seconds of modeled travel for each descent. The arena uses the native authored opponent, damage-based practice and the persistent death/respawn ledger. Modeled ordinary deaths add three minutes of travel and successful corpse recovery.
- The campaign attempts each challenge once at arrival and once after each outing until the first win. The keeper goes first. Its rewards and practice carry forward into the real ranked attempt. Ranked dojo bouts restore resources and award rank progress. The earned campaign continues after both actual wins in a region. The zero-hunt control can walk farther after losses. Its disposable rank probes receive prior-rank fixtures, which never carry as earned ranks to the next region.
- From a regional campaign with three or more regions, beating both local challenges also earns up to five attempts on that Examiner. Only earned marks and the earned final rank qualify for the Council. At each departure, spare gold above the next region's healing reserve goes to the bank. Purchases can draw it back down. The model accounts for the banked balance; browser checks exercise the actual bank interface.
- Readiness uses independently copied keeper and dojo starts from the same rested checkpoint. The first checkpoint with at least 80% paired wins in each of two distinct seed batches is the readiness milestone. Probe time, loot and practice stay on the disposable copies. Within each batch the same seeds are used for all checkpoints and disciplines.
- Every battle question costs 20 modeled wall-clock seconds and carries a 10% chance of an executable wrong answer. The engine runs the browser’s action and combat callbacks with seeded wrong/correct grades. The static ground-floor dojo model uses the authored footprint, walls and props. Field and keeper fights use one target at a time on open ground. Dynamic students, stair and door transitions, and spectators require a browser playthrough.
- Hunt minutes include hunting, between-target travel, replenishment and recovery. Safe mana recovery uses the actual Recover action and its Meditation training. Each submission uses the same time and error policy as combat, with an independent seed stream. Stamina regenerates during walking or waiting. Regional minutes also include town exercises and any earlier challenge attempts. Whole-campaign time adds both regions and the road. The travel offsets are stated in the result. Natural multi-enemy pursuit, winding paths and actual human reading and control add variability.
