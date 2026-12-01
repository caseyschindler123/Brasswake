# Battle balance study

From `game/` with Node 24 and the locked dependencies installed, run:

```shell
npm ci
npm run test:balance:checks
npm run test:balance
npm run test:balance -- --suite=full
```

The default run compares a skill-40 warrior, archer and mage against the same Road Bandit with 50% fully wrong SQL. It uses common weapons and a fixed leather body piece. Each build starts at contact and at its normal whole-tile opening range, attacks as soon as ready, and stands its ground while the bandit pursues. Each healing case starts with four bandages and uses one at or below half health. Paired control fights disable healing. The archer substitutes Archery for the warrior’s starting Swordsmanship. The mage retains its own profession stats and healing skill.

The full run writes `work/battle-balance/Report.md`, `Roster.md`, and named JSON files at the repository root. The index records runtime revision, harness digest, seeds, case counts, trial counts, settings and result hashes. Review grades in the JSON alongside their uncertainty intervals. The default full sweep uses small samples to discover outliers across the roster and larger samples for the matched fights. The independent Battle balance study workflow exercises all scenarios on relevant pushes and pull requests. Run it manually for the full statistical sample and downloadable artifact.

## Select a study

| Family | Measurement |
| --- | --- |
| `matched` | Six openings plus six matched healing controls. Includes an event trace from each first seed. |
| `accuracy` | The same three normal-range builds at all five SQL mistake rates, with 1,000 fights per cell by default. |
| `healing` | Replay each matched seed at all five bandage allowances from zero through four. Count the smallest allowance that won under this policy and the seeds that lost at every allowance. |
| `roster` | All discovered surface, gilded, wildlife, lair, dungeon and Examiner encounters with all primary disciplines and 0%, 25%, 50%, 75%, 100% wrong SQL. Opponent Circle selects the entry profile. |
| `equipment` | Starter, trained and veteran specialists with weapon only, leather, plate, an enchanted weapon, shield or robe. Also exercise each authored weapon variant. |
| `techniques` | All learned technique definitions, equipped on eligible builds. A basic attack fills gaps in eligibility, range or resources. |
| `tactics` | Standing, dodging and ranged kiting. Also covers partial/close results, syntax repair, failed repair, help, shown solutions, streaks, healing spells, bandages and draughts. Sub-tile openings are diagnostics. |
| `hunts` | Two-hour routes against rats or bandits with state carried across wins. Battle stops on death, escape or safety timeout. The clock includes SQL, 15 seconds between targets, and 60 seconds per scheduled town visit. Town routes visit after five wins and spend available gold at the local healer. |
| `cutoffs` | Below, at and above each creature’s actual ceiling wherever legal, including mastery above 100. |
| `sql` | Real engine grades on generated questions across Circles 0–X and the production submission path for repairs and assistance. |
| `earned` | Historical earned warrior and mage gear, skills, attributes and remaining supplies from completed Circle III campaign checkpoints. The JSON records reconstruction choices, source revisions and hashes. |
| `economy` | Actual coin/item collection, repeated pickups, finite supplies, lost equipment, insurance, recovered and expired corpses, and practice across a genuine respawn. |

Set `--trials=500` to override the per-case sample count, `--seed=1729` for the first seed and `--query-seconds=20` for time spent per SQL submission. Output paths passed to `--out` resolve from the working directory. A full run with `--trials=1` is for integration coverage only.

### Replay or add a case

Use `--suite=custom --case=cases.json --out=../work/my-study` for a requested matchup. Supply a JSON object or an array of objects. Each encounter after the first receives a paired win-rate comparison against the first encounter. Include `"study":"hunt"` and `"service":"field"` or `"town"` to measure the same build on a two-hour route. Results are saved to `custom.json`. Version 1 of the grading standard uses the bands and targets below. Compare the recorded version, effective targets, game revision and scenario assumptions across runs.

Save this example as a JSON file anywhere in your working directory. Run `npm run test:balance -- --suite=replay --case=bandit.json --seed=1729` to see the action and resource trace in `replay.json`. The row also records the exact equipment, skills, opening distance and grade. To quantify a new case, pass `--trials=1000`.

```json
{
  "opponent": "b401",
  "discipline": "magery",
  "skill": 70,
  "kit": "leather",
  "start": "normal",
  "tactics": "kite",
  "heal": "bandage",
  "bandages": 4,
  "healThreshold": 0.5,
  "wrongRate": 0.5,
  "mistake": "wrong"
}
```

Opponent IDs appear in `Roster.md`. Use `variant` for a runtime weapon variant, `technique` for a learned technique ID, or supply an actual character snapshot as `character`. For geometric diagnostics, set `startTiles` and `startSide` (east or west). The roster enumerates authored content at runtime. The equipment and technique sweeps discover their definitions from the game. Extend `scenarios.cjs` for a new movement or resource comparison. Changes to the browser’s private combat callbacks can require updating the source boundaries in `engine.cjs`. Focused tests check discovery, actual use and replay.

### Read the grades

**Difficulty** estimates the probability of dying for a given opponent, build and tactic. Death rates up to 1%, 5%, 25% and 50% correspond to routine, guarded, dangerous and severe. Higher rates are deadly. A row includes the range of labels its uncertainty interval supports, plus wins, escapes and timeouts. A safe escape or a stalled fight can leave zero rewards.

**Balance** compares an interval to an explicit design target. Defaults are 0–1% death for a routine encounter, 5–25% death for a challenge, at least 95% survival for a two-hour hunt, and a five-percentage-point improvement in win rate in paired advantage comparisons. Every combat row is scored against both encounter targets. The designated target appears in the report. The grades are within target, below target, above target and uncertain. Pass `--policy=targets.json` with the fields you want to override, e.g. `{"hunt":{"minSurvival":0.98},"challenge":{"minDeath":0.1,"maxDeath":0.3}}`. These are provisional Brasswake design targets. They do not gate releases.

The 95% intervals use Wilson bounds on independent seeds within each case. Paired comparisons use the outcomes from the same seeds on both sides. Hundreds of comparisons can produce chance outliers. Confirm an outlier on a larger, independently seeded replay before proposing a rule change. For the long-grind goal, use measured two-hour session completion and its interval. Repeated hunts carry wounds, skill progression, mana and supplies.

**SQL time** is a modeling assumption. The default 20 seconds covers reading, entering and submitting each query. A second submission for a repaired syntax error costs additional time. Instant bandaging costs world recovery time and consumes a bandage. The results include 10- and 40-second sensitivity estimates. Wall time advances the study clock while SQL entry pauses the combat clock. These estimates can be calibrated using consenting player timings by Circle and input device.

**Economy** rows show gross coins, coin-drop frequency and the regional replacement value of consumed supplies. Hunt net gold deducts paid healer and bandage purchases. It measures coin flow over the scheduled route. The separate economy study measures reclaiming and abandoning a corpse. Item resale proceeds, player competition, map travel, device latency and the time to retrieve a body require additional observations.

**Dev parity** uses the disposable local build and desktop Chromium. From `game/`, run `npm run build`, install the project browser if needed, and run `node test/balance/parity.cjs`. The bulk runner drives real action, pursuit, damage, practice and loot callbacks on open ground at a fixed 50 ms tick. The study injects grades and skips guide/access gates. It does not measure human reactions, multi-enemy pulls or terrain-specific escape routes.

## Background

Outlands uses creature difficulty to derive expected gold and uses damage contributions in its experience calculation. Its tracker reports incoming damage and gold over measured time. Those ideas inform the creature-level economy report. [Outlands experience gain](https://wiki.uooutlands.com/Experience_Gain) · [Outlands damage tracker](https://wiki.uooutlands.com/Damage_Tracker)

Holmgård and colleagues tested the same content with agents representing different play styles. Brasswake uses explicit, reproducible stand, dodge and kite policies so the effect of player decisions can be inspected. Human sessions supply the eventual calibration for difficulty targets and SQL times. [Automated Playtesting with Procedural Personas](https://arxiv.org/abs/1802.06881)
