# Tallyport and Brackwater campaign

Run the study from the repository root with Node 24.

~~~powershell
node game/test/balance/two-region.cjs 32 24 14 181001 work/recovery-study/candidate.json --recovery=candidate
~~~

The positional arguments specify campaigns per build, paired battles per batch, maximum outings per region, first seed and output path. Pass `--start-skill=0` for a cold start with the same equipment and town preparation. The main sample starts at primary skill 40 for each archetype. Archery and fencing substitute their chosen skill and weapon for the warrior starting package.

For a matched recovery comparison, repeat with `--recovery=previous` and `--recovery=reserve`, giving each output a different filename. Previous reproduces the original recovery amount and tops up before every pull. Reserve keeps the original amount but waits until mana falls below half before topping up in the field. Candidate uses the same reserve policy with the playable increased mana return for a successful safe Recover. All three top up at town and before solo boss attempts.

### Testing simultaneous monsters and guard feedback

~~~powershell
node game/test/balance/pack.cjs --saves work/recovery-study/candidate-saves.jsonl --out work/extra-pulls
node game/test/balance/trial-feedback.cjs work/recovery-study/previous-saves.jsonl work/recovery-study/feedback.json
node --test game/test/balance/pack.test.cjs
~~~

The pack study loads each carried arrival and ready state onto its actual regional dungeon floor. It compares single and double pulls, injured and prepared starts, retreat timing, ranged movement in Brackwater, and full versus partial mage mana. `results.json` groups outcomes by route, build and stage. `pairs.jsonl` records each matched outcome, including both creatures' attacks, kills, heals, time, and how a retreat ended. The guard replay counts when the explanatory weak-hit message first appeared in each challenge fight. The [two-region follow-up report](../../docs/plans/2026-12-01-recovery-and-extra-pulls.md) gives the parameters and interpretation.

## Records

- The output JSON contains study settings, the starting runtime source hash and pooled counts with quartiles per build and region. Reached-only quartiles have separate reached and censored counts. Brackwater reports the number of characters eligible to continue from the original cohort.
- The adjacent JSONL contains the per-seed earned and zero-hunt journeys. Each arrival and outing checkpoint includes battle results, health, skill, equipment, time and purse changes. It records item pickups by source, rarity and enchantment level.
- The adjacent `-saves.jsonl` contains each earned arrival and first reliable state in the form `{ discipline, seed, r, stage, state, snapshot, elapsedSeconds }`.

## Measurements

- Each character completes a fixed subset of first-time regional exercises, sees one stall stock, equips gear selected by a combat-stat score, sells surplus gear, and resupplies at the healer. Tallyport begins after the introductory lesson with Tamsin’s uncommon weapon. The policy uses ordinary attacks, carries up to three draughts, and heals at 50% health. Melee stands and ranged attempts to kite.
- An outing takes up to eight single-target kills. Surface and entrance-floor dungeon trips alternate. Damage-based practice uses the run’s actual progression rules. Surface advice determines the modeled creature roster. The arena uses the same native dungeon encounter and persistent death/respawn rules. Modeled ordinary deaths add three minutes of travel and successful corpse recovery.
- The campaign attempts each challenge once at arrival and once after each outing until the first win. The keeper attempt comes first. It can improve the save state before the actual dojo attempt. Keeper rewards and gains carry forward. Ranked dojo bouts preserve resources and award only the rank. The earned campaign continues to Brackwater after both actual wins in Tallyport. The zero-hunt control intentionally walks north even after an unsuccessful Tallyport arrival attempt.
- Readiness uses independently copied keeper and dojo starts from the same rested checkpoint. The first checkpoint with at least 80% paired wins in each of two distinct seed batches is the readiness milestone. Probe time, loot and practice stay on the disposable copies. Within each batch the same seeds are used for all checkpoints and disciplines.
- Every battle question costs 20 modeled wall-clock seconds and carries a 10% chance of an executable wrong answer. The engine runs the browser’s action and combat callbacks with seeded wrong/correct grades. The static ground-floor dojo model uses the authored footprint, walls and props. Field and keeper fights use one target at a time on open ground. Dynamic students, stair and door transitions, and spectators require a browser playthrough.
- Hunt minutes include hunting, between-target travel, replenishment and recovery. Safe mana recovery uses the actual Recover action and its Meditation training. Each submission uses the same time and error policy as combat, with an independent seed stream. Stamina regenerates during walking or waiting. Regional minutes also include town exercises and any earlier challenge attempts. Whole-campaign time adds both regions and the road. The travel offsets are stated in the result. Natural multi-enemy pursuit, winding paths and actual human reading and control add variability.
