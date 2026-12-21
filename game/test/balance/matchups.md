# Custom combat studies

Run commands from `game/` with the locked dependencies installed (`npm ci`). The [sample](matchup-example.json) compares a mage standing and kiting against the same bandit and includes a separate two-hour town-service rat hunt. Give a new directory in the checkout’s ignored `work/` for each study. Without `--out`, each invocation creates a unique directory there.

```powershell
npm run test:balance -- --suite=custom --case=test/balance/matchup-example.json --out=../work/matchup-example --seed=1729 --query-seconds=20 --trials=4
(Get-Content test/balance/matchup-example.json -Raw | ConvertFrom-Json)[0] | ConvertTo-Json | Set-Content ../work/matchup-example/one.json
npm run test:balance -- --suite=replay --case=../work/matchup-example/one.json --out=../work/matchup-example/replay --seed=1729 --trials=1
npm run test:balance -- --suite=full --out=../work/matchup-example/full --trials=1
```

The trial overrides above keep the examples short. Default samples are 1,000 starts per encounter and 160 two-hour sessions per hunt. Increase or independently repeat samples for narrower intervals. A single trial supplies a trace for diagnosis. The runner writes the resolved cases, measured results, grading policy, Git revision, local source changes, seed and observed SQL profiles to JSON, plus a Markdown summary. For new questions, find real opponent IDs with `node -e "console.table(require('./test/balance/catalog.cjs').opponents().map(({id,name})=>({id,name})))"`. The catalog also exports `weapons()`, `techniques()` and `gearKits`.

| Case fields | Meaning |
| --- | --- |
| `opponent`, `label`, `target` | Exact catalog ID, study label and the `routine` or `challenge` death target. |
| `discipline`, `skill`, `level` | Swords, fencing, archery or magery, using lowercase IDs. Supply a whole rank from 0 to 120. The default level is the lowest that legally supports the kit and rank. The build uses starting attributes and leaves unused points banked. |
| `kit`, `variant`, `enchantment`, `gearSeed`, `technique` | Deterministic item factory and current catalog. Kits are bare (weapon only), leather, plate, enchanted, shield and robe. A specific technique must meet its current rank requirement. |
| `character` | Optional living, current-era character snapshot. Its investments, equipment, supplies and purse take precedence. Keep those case overrides absent. The report reads its effective discipline from the equipped weapon. |
| `start`, `startTiles`, `startSide`, `tactics` | Contact, normal or edge opening, optional exact range and cardinal side, stand/dodge/kite tactic. Use lowercase values. |
| `reactionSeconds`, `missedWarnings`, `inputSeconds`, `stepSeconds` | Active seconds before a dodge, proportion of missed windups, delay before action inputs and simulation step in seconds. Missing a windup uses a seeded stream independent of combat and SQL. Defaults reproduce scripted input at a 0.05 s step. A larger simulation step models coarse updates. |
| `specialized`, `mastered` | Spend the selected level’s earned points through CharacterLevels and use the equipped armor’s running multiplier, or start with a completed household SQL mastery ledger. Each policy is independent and defaults to false. Supply a legal level and primary rank. |
| `wrongRate`, `mistake` | Imperfect-answer probability and mode. Choose wrong, partial, close, syntax, repairFailed, hint, shape, shown or streak. The submission adapter models syntax repairs and assistance. |
| `heal`, `healThreshold`, `bandages`, `tonics`, `gold` | None, bandage, spell or draught policy, health fraction for healing and starting inventory. Spell healing needs an equipped healing technique. |
| `study`, `service` | Encounter or hunt. In a hunt select field or town service. |

Each encounter uses the same seed block. In a custom array all later encounters compare with the first encounter. Named `matched` pairs bandages with no bandages for the same discipline and range. `accuracy` compares each mistake probability with the same discipline’s accurate control. `cutoffs` probes each current level at its XP threshold and one XP below, and reports budgets and individual ceilings. `hunts` exercises field and town policies, and `full` executes these four named groups.

Set `pairGroup` on custom rows to compare each case with the first encounter or first hunt in that group. Grouped hunts report the difference in net gold per scheduled hour with a 95% paired bootstrap interval. Deaths and other incomplete sessions still count.

`counter` sidesteps like `dodge` and steps back from contact attacks. It exercises the live evasive opening, mana cost, recovery and damage callbacks. These solo hunts reuse a catalog opponent. For finite camp and progression comparisons use the earned campaign harness and record its travel and market assumptions.

For a funded hunt with finite surface opportunities, set `camp` to one site or a pair in the opponent’s region. The runner uses that site's authored ordinary slots, the runtime respawn interval and a unique generation per slot. A pair requires `routeSeconds` at unarmored running pace. The rotation leaves an exhausted camp only when enough slots will be ready at arrival in the other camp. The default threshold is six, configurable with `minRotation`.

Use `service: "as-needed"` to carry healing supplies, use field healing between fights, and visit the healer only when wounded or short of supplies. Set `serviceSeconds` to the round trip at unarmored running pace or to a map of camp IDs to those times. The runner applies the outfit’s native running multiplier. It reports combat, SQL, travel, service, field healing, respawn waiting, mana and brace counts. Set `brace: true` to take the native shield action after noticing a visible eligible windup. Set `kit: "light-shield"` for leather with a shield. These cases collect native coin drops. Short local repositioning and looting still use the documented between-encounter budget, and the route durations need verification on the integrated map.

The combat harness runs the game’s combat callbacks with real item, creature and technique definitions. On startup it executes an authored SQL task plus three altered answers against the current SQLite grader. Each simulated submission reuses an observed quality for its grade. `--query-seconds` supplies a fixed reading clock. Difficulty uses the current version 1 death bands. Risk intervals count unresolved safety timeouts conservatively. The default design hypotheses are 0–1% routine deaths, 5–25% challenge deaths, at least 95% two-hour survival and a paired five-percentage-point win-rate improvement. A policy JSON such as `{"advantage":{"minGain":0.10}}` overrides that target with `--policy=<path>`. See [the shared grade definitions](study-grades.cjs).

Hunts repeat fresh instances of the chosen opponent, carrying the character and world forward. Five seconds separate fights. Town service adds a minute every fifth kill, heals if wounded and affordable, and purchases five bandages if fewer than four remain and the purse covers the price. Each service costs three gold times the opponent’s region. Reported net gold subtracts modeled services from fight coins, uses the full two-hour denominator and stops at first death, escape or safety timeout. Map travel, traffic, corpse recovery, sales and resupply pathfinding are outside this model. Use the [regional progression replay](progression-release.md) for earned routes, gates and economy. Current-era kills earn XP. Passive rank change and earned XP are separately reported.

## Decision log

December 8, 2026 — Reconciled the paired study, hunt statistics and replay from PR #3 (`6813c874`) with the current engine, SQL grader and level-based progression. Current level thresholds replace old per-creature fractional training cutoffs. Earned progression, full-world creature acceptance, fishing and economy remain in their maintained suites linked from the [balance index](README.md).
