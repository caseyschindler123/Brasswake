# Combat progression, the economy and house purchase

**Historical proposal from November 29, 2026.** The pending work and use-based awards below describe the original design checkpoint. Current character progression uses [levels and point allocation](../02_GAMEPLAY.md#4-characters-skills-and-paths).

This build owns combat progression, ordinary gold and equipment drops, deed pricing, house purchase and placement. Its handoff is an owned, placed home in the selected world. The [standalone profession plan](2026-11-29-farm-professions-technical-spec.md) owns all farm interfaces and seed integration. The [combined design](2026-11-29-farming-harvesting-and-taming.md) records regional balance assumptions.

Combat implementation is complex because the shared award contract spans multiple paths. Combat and deed implementation and verification remain pending.

The [combat economy and homeownership build and test plan](2026-11-29-combat-progression-loot-and-homeownership.md) is the implementation reference for this scope. It reconciles the four-floor proposal with the regional income model and owns the release checks.

## 1. Combat progression and hostile loot

1. Trace each award from a submitted SQL action through damage, skill gain, corpse creation and collection. Cover live combat, legacy callers, repeated and multi-hit attacks, NPC participation, defense/support and encounter restoration. Separate the foe's actual training Circle from the region it occupies and the SQL Circle of the move. [Combat controller](../../src/combat/combat_controller.js) · [Progression rules](../../src/progression.js)
2. Implement the final **60% of the original heavy-grind rate** once. From skill 40 on, an ordinary hostile's exact primary allowance is 0.60 × (ceiling − entry) divided by 78 for I–IV or 98 for V–VIII. Elites, lieutenants, keepers and Examiners award twice that allowance. Keep the faster novice catch-up below 40 with the slowdown applied once. Award useful damage against starting HP, cap credit per enemy life, and preserve fractional progress. Boosts apply only to eligible credit. Wrong answers, overkill and damage by another actor grant no personal damage credit.
3. Enforce the hard ceiling per skill before awarding primary or associated support practice. Clamp gains to the ceiling even with Study, rest and learning gear. Preserve the 700 total, skill modes, targets, earned power-scroll caps, and SQL learning records. Verify a maximum-skill swordsman can still learn novice Fencing from the same appropriate creature. Proposed Circle 0 introductory practice ends at 10.
4. Set ordinary per-swing accuracy near 75% at entry skill, with about two percentage points per skill point and the proposed 35–95% clamp before equipment. Compare current health with 15% lower HP on ordinary V–VIII dungeon foes. Record offensive submissions, recovery, consumables and deaths before adopting the HP adjustment.
5. Resolve loot by authored disposition and encounter role. Ordinary hostiles roll gold at 65%, and independently roll equipment at 12% on the surface or 20% in a dungeon. Start with 40% weapons and 60% defensive gear when equipment drops. Use the existing purse scale, regional equipment generator and natural resources. Test double purses and a 50% equipment roll for elites and keepers. Award each lair's daily hoard on leader defeat, including the Red Dragon rune roll. A provoked gull still gives only natural drops. Stationary keepers qualify as hostiles. Preserve the Examiner award and pickpocket eligibility. [Species loot](../../src/combat/creature_loot.js) · [Dungeon resolution](../../src/world/dungeon_play.js)

| Opponent Circle | I | II | III | IV | V | VI | VII | VIII |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Recommended entry skill | 40 | 53 | 62 | 70 | 78 | 85 | 91 | 96 |
| Hard training ceiling | 53 | 62 | 70 | 78 | 85 | 91 | 96 | 100 |

**Exit checks.** A specialist starting at 40 averages about 43 after the modeled Tallyport clear. From that first-clear balance, eight groups of ten existing ordinary enemies and one existing elite, plus four ordinary kills, bring that skill to 53. Repeating Circle I at 53 grants zero. The final point from 99 to 100 takes about 41 ordinary Circle VIII kills. Test partial damage, target healing, escape, reload, character switch, death and genuine respawn. Verify loot eligibility on a passive gull, Tanglewarren spider, keeper and lair leader, and count duplicate payouts. A full sweep and several shorter trips should give equal credit for equal work.

**Open design decision.** Existing power scrolls allow skill above 100. Inventory existing genuinely higher-rated endgame encounters and identify how an eligible character could earn 100–120 under the new ceilings. Document the choice before releasing the combat change. Preserve existing progress while resolving it. Land and save preparation can proceed independently.

## 2. Deed prices and campaign economics

Implement the new prices at both the banker's quote and purchase. The log bases in gold are cottage 5,000, porch cottage 8,000, two-storey 12,000, L-shaped 16,000, longhouse 20,000, round tower 23,000, tower house 27,000, workshop 30,000, keep 56,000 and manor 80,000. Use the existing timber ×1.25 and stone ×1.5 multipliers and nearest-ten deed rounding. The stone manor is 120,000. The intermediate prices are first-playtest settings. Keep previously purchased deeds redeemable, and preserve owned homes and their improvements. [House catalogue](../../src/quests.js) · [Banker and housing flows](../../src/game.js)

**Exit checks.** Verify all 30 shape/material quotes, insufficient funds, a stale or repeated purchase, and redemption of an old deed with a new price. Replay lean, ordinary and exhaustive paths through all eight regions. Record first-clear and repeat income separately, gold actually received, resale receipts, unsold gear, supplies, insurance and major purchases. Include a zero-start weapon user and a mixed-answer run. Reference cumulative balances on the modeled ordinary route are 2,515 after Tallyport, 5,921 after Brackwater, 10,258 after Haverly and 54,534 after Aldermoot. A saver can buy the cottage in Brackwater. A 650-gold horse and two rare upgrades at 192 and 224 gold leave about 4,855 there. Treat these as calibration points, and investigate material differences before adjusting prices. Track crafting, maps and resale as balance findings for separate decisions.

## Placed-home handoff and release

Demonstrate purchase and placement of a cottage, reload and reopen the same home by ID on a supporting character. Record its world, stable home identity, storage and the implementing commit. Preserve existing home, chest, paid garden, bank, deed and personal horse behavior. Verify normal combat loot and collection around any shared defeat-path edits.

Casey's November 29 ownership update assigns the household wallet, clock, migration, farm land and creature seed-roll integration to the [standalone profession build and test plan](2026-11-29-farm-professions-technical-spec.md). That plan carries the original 20-gold funding and 12-gold land fixture. Existing placed homes can enter its first milestone independently of the combat balance rollout.

Run the affected progression, loot, deed and campaign checks. Open 390×720 and desktop captures for combat feedback, deed quotes and home placement. Coordinate one publisher per game release, monitor exact-commit Actions, verify hosted commit, HTML hash and affected flows, and record evidence and limitations. [Repository workflow](../05_CODING_WORKFLOW.md)
