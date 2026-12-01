---
name: brasswake-battle-study
description: Run repeatable Brasswake combat experiments in the local developer environment from a natural-language matchup. Use for battle difficulty, build or tactic comparisons, SQL mistakes, healing, time, skill gain, drops and two-hour hunt survival.
---

# Brasswake battle study

If invoked without a matchup, ask what Casey wants to test. A creature, character build and a change to compare are usually enough. When the request gives those details, go straight to execution. Surface consequential assumptions with the results.

## Run the experiment

1. Use the Brasswake checkout containing `game/test/balance/run.cjs`. Prefer the current checkout when it contains the suite. During branch integration, `git worktree list` can locate the local `codex/battle-balance-suite` checkout. Run commands from its `game/` directory. Resolve opponent IDs and names with `node -e "console.table(require('./test/balance/catalog.cjs').opponents().map(e=>({id:e.id,name:e.name})))"`. The same module exposes `weapons()`, `techniques()` and `gearKits`.
2. Use the maintained runner and its documented scenario fields in `game/test/balance/README.md`. For a named suite such as `matched`, `accuracy`, `cutoffs` or `full`, run `npm run test:balance -- --suite=<name> --out=<study-directory>`. Install locked dependencies with `npm ci` if needed.
3. For an individual question, create a named local study directory under the checkout’s ignored `work/` and save the resolved input as `cases.json` there. Pass that directory explicitly so a new experiment preserves earlier results. Run `npm run test:balance -- --suite=custom --case=<cases-path> --out=<study-directory> --seed=1729 --query-seconds=20`. Supply an object or an array. The first encounter is the baseline for paired win-rate comparisons. Every encounter uses the same seed set. A hunt case uses `"study":"hunt"` and `"service":"field"` or `"town"`. Default sample sizes are 1,000 per encounter and 160 per hunt. Use a larger independent seed block to confirm important outliers. Use `--suite=replay` with one case and one trial for a specific action trace.
4. For example, “Does a trained mage survive bandits by keeping distance?” maps to the following array. It holds gear, skill, mistake probability, opening range and healing constant.

```json
[
  {"label":"standing","opponent":"b401","discipline":"magery","skill":70,"kit":"leather","wrongRate":0.1,"start":"normal","tactics":"stand","heal":"bandage"},
  {"label":"kiting","opponent":"b401","discipline":"magery","skill":70,"kit":"leather","wrongRate":0.1,"start":"normal","tactics":"kite","heal":"bandage"}
]
```

## Interpret the result

Read the recorded grading version, effective targets, revision, RNG seed and SQL clock. Use the runner's difficulty and balance labels, 95% intervals and paired comparison. Keep the same grading version and effective targets across comparisons. A user-specified target belongs in a separate policy JSON passed with `--policy`. Name the override. The runner README documents the standard and its provenance, including UO Outlands creature rewards and tracking and research on agents with different play styles. The numerical thresholds are Brasswake design hypotheses.

For encounter results give deaths out of starts, wins, escapes/timeouts if present, gross damage taken, mean heals per win, SQL submissions and median elapsed time. Give skill credit per 100 submissions and gold per start when relevant. For repeated grinding report two-hour survival, kills and net gold per scheduled hour, with the route and resupply assumptions. Link the case file and output. Human SQL entry time, reaction times and map traffic need separate observations. For an unsupported mechanic, identify the missing game rule or scenario coverage before interpreting a grade. Keep tuning a separate user decision.
