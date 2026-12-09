---
name: brasswake-battle-study
description: Run repeatable local Brasswake combat studies for custom encounters, paired builds, SQL mistakes, battle replays, healing, XP, drops and two-hour hunts.
---

# Brasswake battle study

If the question identifies a creature, build and tactic, resolve them directly with the current checkout’s catalog. If no matchup is supplied, ask which to study. Work in the checkout’s ignored `work/` directory. Follow [the maintained runner instructions](../../../game/test/balance/matchups.md).

Run from `game/`. Use `npm run test:balance -- --suite=custom --case=<cases.json> --out=<new-study-directory> --seed=1729 --query-seconds=20` for an encounter or hunt. The first encounter is the baseline for the later encounters on the same seeds. For a detailed one-battle action trace, pass one case and `--suite=replay --trials=1`. For the named analyses use `matched`, `accuracy`, `cutoffs`, `hunts` or `full`. Use an explicit `--policy` for changed grade targets.

Report the revision, the actual loadout, seed block, SQL response clock, sample size, grades and uncertainty. Provide deaths, wins, escapes, timeouts, median elapsed time, damage, heals per win, gold and earned XP. For a hunt, give survival over two hours, kills and net gold per scheduled hour. Credit observed ranks separately from XP and state how field supply, trips to town and the SQL answer profile were modeled. Link the cases and results. Design or tuning changes need a separate request.
