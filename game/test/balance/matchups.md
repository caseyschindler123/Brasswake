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
| `wrongRate`, `mistake` | Imperfect-answer probability and mode. Choose wrong, partial, close, syntax, repairFailed, hint, shape, shown or streak. The submission adapter models syntax repairs and assistance. |
| `heal`, `healThreshold`, `bandages`, `tonics`, `gold` | None, bandage, spell or draught policy, health fraction for healing and starting inventory. Spell healing needs an equipped healing technique. |
| `study`, `service` | Encounter or hunt. In a hunt select field or town service. |

Each encounter uses the same seed block. In a custom array all later encounters compare with the first encounter. Named `matched` pairs bandages with no bandages for the same discipline and range. `accuracy` compares each mistake probability with the same discipline’s accurate control. `cutoffs` probes each current level at its XP threshold and one XP below, and reports budgets and individual ceilings. `hunts` exercises field and town policies, and `full` executes these four named groups.

The combat harness runs the game’s combat callbacks with real item, creature and technique definitions. On startup it executes an authored SQL task plus three altered answers against the current SQLite grader. Each simulated submission reuses an observed quality for its grade. `--query-seconds` supplies a fixed reading clock. Difficulty uses the current version 1 death bands. Risk intervals count unresolved safety timeouts conservatively. The default design hypotheses are 0–1% routine deaths, 5–25% challenge deaths, at least 95% two-hour survival and a paired five-percentage-point win-rate improvement. A policy JSON such as `{"advantage":{"minGain":0.10}}` overrides that target with `--policy=<path>`. See [the shared grade definitions](study-grades.cjs).

Hunts repeat fresh instances of the chosen opponent, carrying the character and world forward. Five seconds separate fights. Town service adds a minute every fifth kill, heals if wounded and affordable, and purchases five bandages if fewer than four remain and the purse covers the price. Each service costs three gold times the opponent’s region. Reported net gold subtracts modeled services from fight coins, uses the full two-hour denominator and stops at first death, escape or safety timeout. Map travel, traffic, corpse recovery, sales and resupply pathfinding are outside this model. Use the [regional progression replay](progression-release.md) for earned routes, gates and economy. Current-era kills earn XP. Passive rank change and earned XP are separately reported.

## Decision log

December 8, 2026 — Reconciled the paired study, hunt statistics and replay from PR #3 (`6813c874`) with the current engine, SQL grader and level-based progression. Current level thresholds replace old per-creature fractional training cutoffs. Earned progression, full-world creature acceptance, fishing and economy remain in their maintained suites linked from the [balance index](README.md).
