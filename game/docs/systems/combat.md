# Combat and covert work

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#combat-and-stealth) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Separate the chance to hit from the strength of a SQL answer. The player can study a query without losing time to an attack. Between actions, enemies keep their own schedules. See [dojos](../story/dojos.md) for learning a Technique and [inventory](inventory.md#6-death) for a fall.

**Code**  [live_combat.js](../../src/combat/live_combat.js) · [combat_controller.js](../../src/combat/combat_controller.js) · [battle_rules.js](../../src/battle_rules.js) · [scene_combat.js](../../src/scene_combat.js) · [backstab.js](../../src/combat/backstab.js) · [query_feedback.js](../../src/query_feedback.js)

**Checks**  [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [boost.test.cjs](../../qa/rules/boost.test.cjs) · [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [boost.cjs](../../qa/journey/boost.cjs)

[Choosing an action](#choosing-an-action) · [SQL and accuracy](#accuracy-and-sql-power) · [Damage](#recovery-damage-and-supplies) · [Controls](#battle-interface) · [Concealment](#hiding-stealth-and-stealing) · [Backstab](#backstab-and-repeat-approaches)

## Encounters

**Skills and supplies.** Target details omit the obsolete skill training limit. The prepared healing supply shows its count and is unavailable when empty. In Character, confirm or reset staged skills before spending attributes and vice versa. The first dungeon conversation separates the option to skip from advancing the text. Completing a pickup or crossing closes its menu without a second warning about the closed menu.

**Guided SQL and loot.** The shared SQL editor shows guided fields as outlined, tinted slots. Tap one to select the full field for typing, a shortcut or deletion. Run points to any unfinished field in the editor and preserves the attempt. Wrong answers and syntax errors still go through grading. The table key has a grid symbol and distinct color. Casting shows the SQL verdict separately from damage or XP. Tap the brief SQL prompt to review an answer independently of the creature’s loot. See [rewards](../systems/economy.md) for pickup and recovery.

Hostile creatures brace, cast or draw back before an attack and recover after the release. Physical shots and travelling spells use the same world sightlines as the player. Moving creatures use distance-driven gaits and turn across eight bearings. Passive wildlife can flee, and tamed or stabled animals keep their household behavior. Shots can lead a player who is moving steadily. Moving out of the attack’s path or reaching solid cover can prevent the hit. The combat clock advances the flight and impact, including bursts, breath, lines and aimed marks. Pausing for SQL, menus, loading or a backgrounded tab pauses these clocks. An Ashwing Dragon fires across open ground and breathes a cone nearby. Seers, witches, archers and mechanical throwers use distinct attacks where they fit the encounter. Consult the for regional coverage.

**Creature balance.** Ordinary hostile encounters use fixed, placement-specific combat profiles. Physical rank, health, mana, damage, defense and recovery are independent of SQL Circle, training and reward danger. Take a clear escape route before crossing into a stronger pocket. Physical armor, warding, positioning and active healing counter different threats. Casters with a finite mana pool pause to recover before resuming. Authored encounter requirements, objectives and trial phases keep their existing rules.

Defeating a qualifying opponent settles XP once for that life, using the encounter’s danger. Each qualifying defeat in a multi-enemy fight is counted separately. Collecting a corpse, escaping or retrying the same settlement cannot award that kill again.

## Choosing an action

**Selection and repetition.** Tap a creature to select it without attacking. A pursuer can fill an empty selection. Deliberately switching stops Attack, even when both creatures share a Circle. Tap Attack or Spark to start repeating on that target. Tap the pressed button again to stop during approach or recovery. Losing eligibility, escaping, killing the target, cancelling SQL, revealing a full answer, a failed final answer or reloading also stops repetition. A Technique alone cannot start it.

**Next SQL.** The target shows its Circle numeral, health bar and number of offensive actions left. Zero means the next eligible offensive action opens SQL. Ordinary targets in each Circle share a separate balance for that character in that world. Attack, Spark, offensive Techniques and Backstab draw from the same balance. A miss or several swings cost one action. Bleed and other secondary effects retain their source and consume no additional action.

**Questions.** The workbench shows the tested Circle, which may be lower than the target’s. The controller shuffles 100 presentations for each enemy Circle independently. Read each row from Circle 0 through that enemy’s Circle. The [learning system](sql-mastery.md) chooses a short business problem within the drawn Circle. The percentages stay fixed as mastery improves.

| Enemy | Presentations from 0 upward |
|---|---|
| 0 | 100 |
| I | 25, 75 |
| II | 10, 20, 70 |
| III | 6, 12, 17, 65 |
| IV | 4, 8, 12, 16, 60 |
| V | 3, 6, 9, 12, 15, 55 |
| VI | 2, 5, 7, 10, 12, 14, 50 |
| VII | 2, 4, 6, 8, 10, 12, 13, 45 |
| VIII | 2, 3, 5, 7, 8, 10, 12, 13, 40 |

**Commitment.** Combat stops during SQL. Cancel without cost and resume the same problem, draft, repair and highest help tier even after switching weapons, actions or targets. An execution error permits one repair. A successful answer refills the enemy Circle with 5, 10, 15, 60 or 120 actions according to its current stage, immediately using one action. A higher stage does not top up an existing balance. An invalidated target or lost resources after grading leave the result for the next deliberate legal action. Guided, ranked, trial and boss encounters retain their own prompts and do not use ordinary balances.

| Answer | Damage | Share of eligible kill XP |
|---|---|---|
| Independent | Normal | 100% |
| First Assist | 95% | 85% |
| Second Assist | 90% | 70% |
| Full reveal | 85% for one action only | 55% |
| Final partial or wrong | Graded quality for one action only, zero on complete failure | Weighted by damage and help |

The highest help tier follows the entire balance through its last action. Weight kill XP once by actual damage dealt to that enemy. A committed failure spends normal resources and recovery. Recovery, Bandage, Draught, Mend, Hide, Reveal, Brace, Guard, Ward and Riposte preparation use their own eligibility checks without SQL. Steal and Snoop retain their independent checks.

**Combat.** A mage can move out of a committed attack and keep a clear line to the enemy. A diamond marks a three-second opening for a countercast. A targeted spell can spend that opening once for reduced mana cost and stronger damage. The first unassisted, fully correct countercast that costs mana and deals damage restores three or five mana against that enemy. Standing in an attack gives up the opening and exposes the caster to the hit.

Equip a sword and shield with Parrying 25 to use Brace Shield. Time it during a visible direct attack. It costs eight stamina, protects against that attacker’s current blow for up to 1.5 seconds and recovers in 3.5 seconds. Move clear of marked ground or cones. A concealed fencer can walk into Backstab range.

## Accuracy and SQL power

Query power and battle comparisons shipped as `9853ea2`, independently verified on 2026-11-24 UTC. [release history](../RELEASE_HISTORY.md#sql-answer-power-and-battle-comparisons) preserve verification and UX observations.

- **Difficulty:** `min(100,(Circle−1)×12+8+elite8+boss14)`. See [dungeon combat](../world/dungeons.md) for floor and role modifiers.
- **Attack accuracy:** `max(35,clamp(10,95,50+2×(skill−difficulty)))`, independent of grade. Hint 1 costs 15 percentage points, precision adds 20, capped at 95%. SQL quality sets power separately. Covert/crafting/fishing retain grade-scaled odds.
- **Query power:** correct results and required technique/order give 100%. Right rows with incorrect sorting give 85%; swapped columns 75%; a missing required technique 70%. Other read results earn their matching-row share over the larger result size when at least half matches, capped at 90% until fully correct; extra/missing/duplicate records count against this share. Lower overlap, wrong shape, and failed execution give 0%. Write tasks measure progress beyond the unchanged initial check state; no-op statements earn 0%. This is useful task progress, not character similarity or a claim that invalid SQL partly executed. Named rules live in `Engine.QUALITY` and `QueryFeedback.RULES`.
- **Hints and showing.** Outside the ordinary attack rules above, a second shape hint caps attack or effect power at 60%. Showing an attack answer allows 5% demonstration power. Shown support work has no useful effect on a required check. The first support hint scales that effect to 60%. A second execution error commits the answer as incorrect.
- **Choosing battle questions.** A fresh action draws from its eligible Circle and favors questions the player has not recently seen, including a question they opened and backed out of. Reopening the same prepared action restores its question and draft. Beginner shore creatures use simple projections. Guided encounters and scripted boss phases have their own selections. The [ordinary catalogue](../../src/learning.js) and [advanced catalogue](../../src/advanced_sql.js) own the available examples.
- **Query feedback.** The first execution error leaves one editable draft and keeps the solution hidden. The shared editor selects one identifiable error or moves the caret to the end. Use the shortcuts or device keyboard to fix it, then tap **Run**.
- **Optional review.** After the attack, tap the brief SQL feedback prompt to see the corrected query. Open **Explain** for the written feedback. After defeating a creature, review the last available answer independently of its loot. Reading, dismissing or ignoring the prompt leaves the loot untouched. Theft keeps its own success-chance feedback.

Verified SQL battle-feedback release ([release evidence](../RELEASE_HISTORY.md#sql-answer-power-and-battle-comparisons)): `query_feedback.js` supplies escaped battle comparisons, a bounded token-difference view, one verified small correction (or a labelled reference solution), compact/full SQL disclosure and named hint/show power caps. `Engine.grade` supplies result-based `quality`; `game.js` applies it to attack damage separately from skill-based accuracy. Comparisons are temporary encounter state, with no save change. Read-task overlap penalizes missing/extra/duplicate rows; write-task progress subtracts unchanged baseline rows so a no-op earns no power. Existing full-correct contract and lesson gates remain.

## Recovery, damage and supplies

- Short action recovery and offensive Technique recovery are separate. Each offensive Technique starts a six-second shared timer that survives changing equipment and pauses with combat. A successful burst uses basic short recovery. Cross Cut and Fireball use 2× power. Final Stroke costs 17 stamina for 2.3× power, keeping a damage advantage over Cross Cut at 7 stamina. Basic attacks remain available after short recovery. Melee recovery pauses during movement without resetting progress; archery advances at 35% while moving; casting/support recovery advances normally. Physical recovery receives a bounded `1−min(120,DEX)×.002` factor. Basic recovery is sword 1.5 s, fencing 1.15 s, archery 1.6 s, Spark 1.3 s. Technique-specific durations/costs live in `Techniques.catalog`; these are initial balance defaults. INT retains mana capacity and modest existing spell-power scaling.

- The finite baseline provides basic attack/Spark, Recover and one prepared supply type (bandage or draught). Spark costs 3 mana before bounded Focus savings. Basics use opponent SQL Circle, without the former page-Circle power/under-tier penalty. Stamina recovers 3 points per active second; attacks give no free mana rebate. Recover restores the existing Meditation/INT amount with a 3 s recovery. A bandage or draught consumes one supply. Supplies and Mend share a five-second healing recovery independent of weapon recovery. Mend spends its normal mana. Food remains safe recovery after escape.

- Four shared Technique slots hold attacks, healing, protection and utility across disciplines. Dojo knowledge is permanent and per character; real skill and matching physical equipment gate equipping/use. Magic does not require a staff. Equipment, supply selection and loadout changes require safety. Falling below a requirement preserves knowledge and the slot, but disables use. The development sheet shows the character’s current skill budget and individual ceilings.

- Magery's learning sequence is Frost Dart (50, slowing), Mend (60), Ward (70), Sunlance (80, piercing magical defenses), Fireball (90, burst), Force Wave (92, displacement), Mana Siphon (95, caster-only mana drain), Crystal Shard (98, exposure) and Rewrite (100, disruption). Unwrite is a rare stronger disruption spell at 95. Ward improves with Inscription, offense with Evaluating Intelligence, recovery with Meditation, and hostile magic defense with Resisting Spells. Costs/ranges/coefficients are catalog-owned. Useful protection lasts five active seconds. Control immunity lasts four active seconds after an interruption, preventing repeated permanent locks. Healing/protection require equipped slots.

- Aggressive enemies notice a visible hero within 2.5 tiles in 0.45 seconds. Farther out, awareness fills over 2.2 seconds within the ordinary 6.5-tile detection range. Direct attacks engage immediately. Engaged tracking can continue to 12 tiles; losing sight/distance for 3 seconds starts awareness loss at 20 points/s. Ordinary home leashes are 24 tiles. Return restores full health and blocks attacks until home, preventing repeated free shots at a resetting enemy. Town shelter still protects the player. Natural running away replaces Flee. Species profiles distinguish melee, ranged/casting, fast skirmishers and slow brutes; attacks have visible wind-ups and recheck range/sight at release. Ordinary ranged creatures release attacks along a committed trajectory and damage at contact or at the defined mark, line or cone impact.

- Movement, sight and fire share physical geometry but have separate masks. Combat uses dungeon `opaque` when available, otherwise solid geometry with surface water transparent. Closed solid gates/walls block shots and sight; supercover traversal seals diagonal corner gaps equally for enemies/player. Pursuers use bounded path searches around obstacles/last sightings. Lunges need a clear single-step approach and actually move the character.

- **Damage and timing:** an opening query commits the first action without an attached enemy retaliation. Remaining attacks have their own costs and timing. Basic Swordsmanship/Archery/Magery use two strikes, Fencing three; Backstab uses two. Damage is `(base + skill/8) × technique power × equipment scalar × physical/spell power × query power`, rounded per successful strike. Basics have power 1, without page scaling/under-tier penalties. Base ranges remain swords 9–13, fencing 6–10, archery 7–11, magery 8–12. Zero power does no damage. Ordinary dungeon armor multiplies physical damage by .8; pierce bypasses it. Exposure lasts four active seconds, consumed by the next attack for 1.2× damage and armor bypass. Existing creature-profile equipment interactions remain. Ordinary health remains `round((30+6×Circle)×role/elite multiplier×1.6)`. Guided first targets have 18 health.

- **Enemy damage:** live wind-ups release attacks after range/LOS checks. Each hostile resolves its own hit for 6–10 + 2×Circle, modified by the attack. Animals and tutorial-safe opponents use a 3–6 base roll. Several nearby attackers can hit a moving hero if each has range and sight when its attack lands. Accuracy is `clamp(35,85,round(50+(difficulty−combat skill)×.65+intent accuracy))`. Armor reduction caps at 60%, Resisting Spells reduces magic up to 35%, shield Parrying remains skill/DEX based. Intent cycles use timed enemy attacks independently of committed player queries. Brute preparation does no damage; Siphon drains once on a real hit.

- **Support:** Characters start with four bandages. Five cost 3 × Circle gold. Bandages restore `round(6+Healing×.3+Anatomy×.12)` base health. Draughts restore up to 30 base health. Bandages and draughts spend one item and work immediately. Mend uses mana. They share a five-second healing cooldown during active play. Active pursuit blocks food, walking health recovery, out-of-combat recovery and rest, including through paused menus. Second Wind retains 20% healing. Invest points in support skills such as Healing, Parrying or Resisting Spells to improve their effects.

- **Recover:** outside combat, Recover is available when mana or stamina is below its maximum. Invested Meditation improves the base mana restored. In Tallyport and Brackwater, Recover doubles its mana return while clear of combat and pursuit. Stamina still gains up to 12. At full resources, Recover directs you to free dojo practice.

### Battle interface

**Action bar refresh.** The action bar reads the scene once per combat snapshot. Attacks keep the selected target and support actions still use the strongest pursuer. The controller shares sight, footing and pause checks only within that snapshot. Stealing checks the actual speaker separately. The Technique Book still requests the complete catalog. Requests, approaches and final commitments check live conditions again.

Only settled idle creatures with zero awareness, no windup and no active return or pursuit anchor may skip distant detection work. Strike timers still run first. The ordinary movement pass processes decay and dying actors before skipping distance checks for stationary bystanders and fixtures. Alert, chase, leash and return transitions keep their ordinary update order.

The top-left gear opens character settings beside the HP, Mana and Stamina meters. The [exploration shortcuts](../systems/menus.md#journal-task-tracking) open Bag, Character, Journal and Ledger. Below the top bar on the right, basic actions sit beside four numbered slots for learned Techniques or Hide. Steal and Backstab retain their contextual openings. The upper-left minimap opens the full map, and the joystick midway down the left edge controls movement. Close a menu with × to return to the world. Bag shows worn equipment and the paper doll beside inventory and carried gold. The [Character menu](../../src/interface/menu_character.js) includes Skills, Attributes, Techniques, Statistics and Development. Unavailable actions keep their slot and show the reason. The Techniques tab shows learned knowledge, requirements, effects, resource costs and shared cooldowns, with four-slot equip and clear controls and safe supply selection.

### Hiding, Stealth and Stealing

Any character can attempt Hide after the first SQL lesson from Skills or an optional action slot. The action checks concealment immediately. Hide becomes Reveal in its slot while concealed. Hiding determines concealment chance: `clamp(0,95,35+Hiding×.7−difficulty×.25−heavyArmor20)×quality`. A successful setup grants `3+floor(Stealth/8)` concealed walking steps (skill bounded at 120), consumed per tile of actual distance and displayed in the HUD, and a translucent hero. Running, teleporting, an offensive action or close detection reveals the character. Walls block sight. Higher Stealth reduces the close detection range; ordinary facing/alert behavior still applies outside concealment. SQL panels pause detection. Concealment is temporary and never restored by reloading/importing a save.

A concealed approach can open a Backstab opportunity. A character can also approach from behind without Hiding to attempt theft. A qualifying successful theft earns profession XP. Against creatures and rivals a theft query chooses an easier purse or an identified equipment prize (−15 effective Stealing, half the purse gold). The attempt reveals the thief. Failure retains existing Circle-scaled gold fines and pursuit behavior. Rival prize pages remain part of their theft reward.

**Snooping.** Learn a Book of Shadows page and get beside a traveler. Hide, approach from behind or wait until they are fighting a creature. Select their name and use **Snoop**. Opening the bag uses Snooping and requires no SQL. Higher skill and concealment help. The target’s level, nearby witnesses and guards who can see you increase the risk. A failed opening alerts the traveler and can draw guards even though you took nothing. Protected encounters, including the first ordinary floor of the Bilge Vaults, stay protected.

**Choosing a lift.** Close the backpack to walk away, or choose one item and adjust the amount for coins and stacks. The bag shows the weight, the chance with correct SQL and the chance of escaping notice. Larger and heavier loads are harder to take. Stealing and one Shadows query determine whether you take the selected amount. A separate check decides whether anyone noticed, even if your hand came away empty. Detection breaks concealment and starts pursuit. [Crime and bounties](law.md) covers guard responses. A caught snoop or a resolved lift uses the one attempt on that traveler’s current life.

The [backpack](../../src/snooping.js) lists the traveler’s actual eligible cargo and purse. Their bank, worn items and protected goods stay out of reach. The action checks the same character, world, traveler, life, reach and goods again before transfer. The crime record, purse and cargo change together. A failed save rolls them back. See the [rule checks](../../qa/rules/snooping.test.cjs) and [player journey](../../qa/journey/bounty.cjs).

### Backstab and repeat approaches

Backstab is the thief’s primary ambush attack. Any character can use it with Stealth 10, an equipped Fencing weapon, an owned Shadows page, 8 stamina and a fresh concealed rear approach to an adjacent living hostile target with clear sight. Basic Fencing supplies the combat prerequisite. Invest in Stealth through Character development. The starting correction can free points already assigned to other skills. Light Leather avoids the 20-point heavy-armour concealment penalty.

- A rear approach must actually move toward this target from the hiding origin. The rear arc is at least 120 degrees away from the target's facing; the rear check allows at most 1.6 tiles and ordinary engagement must also pass the shared unobstructed contact check. The short nearby cue says **Behind target** or **Backstab ready**, with the full target in its accessible label. Eligible Backstab is a contextual action outside the four learned slots.
- One SQL query uses Fencing at opponent Circle and delivers two thrusts, each `2.5 + min(120,Stealth)/120` times basic damage on a correct answer. Partial quality scales the extra damage. Wrong SQL deals no damage. Shown answers have demonstration power without the ambush multiplier. The Ledger tracks the result and whether the answer was shown. Accuracy, armor and support use the normal battle rules.
- Commitment spends 8 stamina, reveals even on a miss and starts shared recovery. Enemies resume independent live clocks; no automatic response/resource rebate. An invalid opening rejects before a SQL attempt is recorded. Opening SQL preserves target facing/position. One concealment cannot fuel another attack.
- After commitment the thief can run, break observation and Hide again. An alerted/pursuing enemy with sight within 6.5 tiles blocks Hide. Concealed rear detection stays `max(.45,.85−Stealth/300)`, frontal `max(.65,1.7−Stealth/120)`. Running reveals; short step budgets make cover/positioning important.
- Wounds and separate player-query/enemy-attack phases belong to the active character and exact entity for the live scene session. Brief retreat/re-entry retains them; full return restores a fresh enemy. Death, character/world replacement, reload or entity/floor replacement clears them. Paused queries/menus/background time cannot expire them. No persistent wounded-monster subsystem is added.
- Ambush/direct attack engages that entity. Neutral inspection can back away; engaged enemies physically pursue under awareness/leash rules. Re-entry adds no flat damage tax or fresh encounter before full return.
- Rewards require a real victory. Backstab/escape/re-entry grants no kill, seal, mark or corpse loot early. A successful purse or prize lift exhausts that living creature's theft rewards, while ordinary combat loot remains available; a genuine new spawn has fresh pockets. Full surface reload still regenerates the population under the existing lifecycle.

Optional surface treasure and dungeon caches offer Lockpicking with disarming or Tactics to force the lock, through SQL. Difficulty is `min(95,12+(region−1)×10+floor×2)`; odds `clamp(10,95,50+2×(skill−difficulty)+disarm15)×quality`. Failed attempts cost a little health, capped to leave one health; successful openings persist for the day. Existing story keys, lieutenant seals, keeper requirements and vault rewards remain separate.

The four equipped slots, optional hideSlot, learned Techniques, dojo records and prepared supply stay on the character. The character’s scoped `offense` record holds per-Circle balances, help, source receipts, shuffle order, pending presentations, recent questions and active recovery timers. Switching worlds or characters clears transient intent. Ordinary balances survive death, rest, retreat and reload. Pilgrimage bouts isolate the saved record. Migrate a valid legacy assisted remainder once in its own Circle and discard old combat bonus preferences. Retain private drafts from obsolete combat prompts separately. The guided gull still uses its own five-action lesson. Awareness and enemy wounds remain temporary.

## Creature balance checks

Take stats from [combat profiles](../../src/creature_combat_profiles.js). Audit actual spawn identities, gear and all four builds with standing, dodge and escape cases.

## Decision log

- 2026-12-28. Reuse the creature badge, resource meter, existing action row and pressed-state controls. Replace the five-pip ordinary sequence and combat boosts with fixed cumulative question draws, persistent offensive balances, assisted damage and a shared six-second Technique timer. See the [controller tests](../../qa/rules/boost.test.cjs) and [live journey](../../qa/journey/boost.cjs).
- 2026-12-28 · Keep action checks live while sharing reads for each display refresh. Skip player checks for idle creatures that cannot gain awareness. See the [combat tests](../../qa/rules/boost.test.cjs) and [wildlife checks](../../qa/rules/wilderness-combat.test.cjs).

- 2026-12-27 (superseded). Let players choose Auto Boost before an attack sequence. Count the opening action once, preserve earned power across ordinary kills and keep healing independent. Retain assisted XP shares while restoring ordinary damage. Check the optional, required, reveal and capped-healing cases in [combat rules](../../qa/rules/boost.test.cjs).

- 2026-12-27. Use actual profiles and spawn identities for balance comparisons.

- 2026-12-27. Let a player inspect eligible cargo and walk away before committing to one SQL lift. Evaluate discovery separately so an empty-handed attempt can still attract the watch.

- 2026-12-27. Select the problem in the editable draft during the free fix. Format verified solutions for display and leave submissions and grading untouched. See [SQL checks](../../qa/rules/sql.test.cjs) and [battle controls](../../qa/journey/index.cjs).

- 2026-12-27. Review paused choices, graded actions and enemy timing together. Keep dojo eligibility with training and item loss with recovery. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
