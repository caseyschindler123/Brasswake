# Automated battle balance study

The measurement tooling is implemented. The baseline below uses the game source from `ff9a53b`. The tool runs in a disposable local environment and the baseline precedes any balance tuning.

1. Pin the main revision and record the inputs. Run warrior, archer and mage against the same hostile at 50% completely wrong answers from contact and basic-action range. Compare finite healing supplies with the corresponding no-heal run.
2. Drive the live combat controller and runtime content, skills, damage, recovery, equipment and reward rules. Include all registered creature identities, ordinary and exceptional training ceilings, weapon disciplines and learned attack/support techniques. Expose replay seeds and separate world seconds from SQL time.
3. Exercise the five mistake probabilities, progression boundaries, equipment tiers, different tactics and long hunting sessions. Measure conditional and unconditional healing, time, survival, drops and training. Distinguish measured scenarios from assumed decision and travel times.
4. Produce difficulty estimates and configurable, uncertainty-aware balance grades. Reference Outlands and automated playtesting literature. Keep tuning decisions with Casey.
5. Check deterministic replay, runtime parity, catalog coverage and report invariants, run the full study, then record its invocation, results and limitations. Commit and push the tooling after review.

## Baseline and verification

From `game/`, run `npm run test:balance -- --suite=full` with seed 1729 and the default 20 seconds per SQL submission. The [runner guide](../../test/balance/README.md) describes individual studies. The [battle study skill](../../../skills/brasswake-battle-study/SKILL.md) runs custom encounter and hunt requests against version 1 of the grading standard.

The first comparison is a Circle IV Road Bandit against three skill-40 builds using common weapons and one leather body piece. Characters stand and attack when ready. Each starts with up to four bandages and uses one at or below half health. Each committed query independently has a 50% chance of being fully wrong. Each row uses 1,000 starts with identical seeds across conditions.

| Build and opening | Death with zero / four bandages | Median gross HP lost with four available | Mean bandages per win | Median queries | Median elapsed |
| --- | --- | --- | --- | --- | --- |
| Warrior, contact or normal (1 tile) | 7.5% / 1.1% | 45 | 1.53 | 12 | 4m 18s |
| Archer, contact (1 tile) | 17.7% / 4.0% | 64 | 2.04 | 14 | 5m 09s |
| Archer, normal (5 tiles) | 16.2% / 4.7% | 55.5 | 1.76 | 14 | 5m 08s |
| Mage, contact (1 tile) | 24.3% / 34.0% | 72 | 1.77 | 12 | 4m 26s |
| Mage, normal (4 tiles) | 23.3% / 33.6% | 62 | 1.45 | 12 | 4m 26s |

At normal range and SQL mistake rates of 0%, 25%, 50%, 75% and 100%, observed deaths were respectively 0%, 0%, 1.1%, 29% and 100% for the warrior, 0%, 0.2%, 4.7%, 42.1% and 100% for the archer, and 4.3%, 10.4%, 33.6%, 81% and 100% for the mage. Healing-budget replays cover every allowance from zero through four. The mage has 63 HP and no starting Healing skill. A bandage restores 6 HP and occupies a recovery window. The physical builds have 80 HP and start with Healing 30.

In two-hour skill-70 bandit hunts with 10% wrong SQL, kiting mages finished 160 of 160 field hunts with a median of 100 kills. Standing mages finished zero and died after a median of 31 kills. Kiting archers finished 160 of 160 with a median of 105 kills. Dodging warriors finished zero with starting supplies alone and 160 of 160 with a paid town visit every five victories. A result of 160/160 has a Wilson 95% lower bound of 97.7%. Enemy availability, open terrain, supply access and SQL time are modeled conditions.

The full suite includes 289 encounter variants, 20 weapon variants, 40 techniques and 863 skill-ceiling probes. Roster screening uses 12 starts per small cell. For example, at 50% mistakes a skill-70 warrior earned 25.0 coins per Road Bandit start and 1.30 primary skill per 100 submissions, with an ordinary training ceiling of 78. Recheck individual roster results with larger custom runs before making tuning decisions.

Checks cover the battle study, repository workflow/protocol selection and seven desktop Chromium Dev parity fixtures. The browser reproduced two bandit attacks against a stationary mage at a four-tile opening from either side. At 4.5 tiles the west-side approach registered no attacks over eight active seconds and the east-side approach registered two. The normal-range benchmark uses four whole tiles. The suite records direction and supports explicit fractional openings.

The study changes testing, documentation and a personal skill. The main-branch game release running during development has separate ownership. The pull request provides the integration handoff. Generated report files and the full per-case results are reproducible locally, and the separate study workflow retains its outputs as an artifact.
