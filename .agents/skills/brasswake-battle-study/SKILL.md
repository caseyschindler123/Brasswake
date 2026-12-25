---
name: brasswake-battle-study
description: Investigate Brasswake combat rules and actual player encounters with reproducible inputs.
---

# Battle study

Use current live combat, enemy and equipment rules from game/src. Record the revision, monster, player build, loadout, seed, terrain, SQL grade, timing assumptions and action sequence. If the requested matchup is ambiguous ask only for the missing decision. Stay read-only for investigations.

Run the relevant game/qa/rules files for combat boundaries. From game use npm run build and npm run play -- desktop-chromium combat-miss for the real workbench and damage check. For a custom study use isolated synthetic state and the actual production functions, with identical seeds and starting resources for comparisons. Preserve one action trace for every surprising result. Bound temporary output. Identify which actions were simulated. Use real journeys to verify UI and persistence independently.

Report deaths, wins, escapes, timeouts, median time, damage, healing, earned XP, loot, gold and remaining supplies as applicable. Distinguish measured outcomes from forecasts. State travel, rest, supply and query assumptions for extended hunts. Balance changes require Casey's instruction.
