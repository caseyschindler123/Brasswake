# Combat and covert work

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#combat-and-stealth) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Separate the chance to hit from the strength of a SQL answer. The player can study a query without losing time to an attack. Between actions, enemies keep their own schedules. See [dojos](../story/dojos.md) for learning a Technique and [inventory](inventory.md#6-death) for a fall.

**Code**  [live_combat.js](../../src/combat/live_combat.js) · [combat_controller.js](../../src/combat/combat_controller.js) · [battle_rules.js](../../src/battle_rules.js) · [scene_combat.js](../../src/scene_combat.js) · [backstab.js](../../src/combat/backstab.js) · [query_feedback.js](../../src/query_feedback.js)

**Checks**  [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [boost.test.cjs](../../qa/rules/boost.test.cjs) · [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [boost.cjs](../../qa/journey/boost.cjs)

[Choosing an action](#choosing-an-action) · [SQL and accuracy](#accuracy-and-sql-power) · [Damage](#recovery-damage-and-supplies) · [Controls](#battle-interface) · [Concealment](#hiding-stealth-and-stealing) · [Backstab](#backstab-and-repeat-approaches)

## Encounters

**Field posture.** [Equipment and actions](../artwork/characters.md#field-equipment-and-actions) explains when a weapon is carried or drawn. Target selection may prepare artwork. The combat controller alone decides when a strike starts, connects and ends. Rendering stores no stance or target in the save.

**Skills and supplies.** Your prepared supply shows how many uses remain. At zero, prepare another supply after reaching safety. The [Character menu](characters.md) lets you review skill and attribute allocations before spending points.

**Guided SQL and loot.** The shared SQL editor shows guided fields as outlined, tinted slots. Tap one to select the full field for typing, a shortcut or deletion. Run points to any unfinished field in the editor and preserves the attempt. Wrong answers and syntax errors still go through grading. The table key has a grid symbol and distinct color. Casting shows the SQL verdict separately from damage or XP. Tap the brief SQL prompt to review an answer independently of the creature’s loot. See [rewards](../systems/economy.md) for pickup and recovery.

Hostile creatures brace, cast or draw back before an attack and recover after the release. Physical shots and travelling spells use the same world sightlines as the player. Moving creatures use distance-driven gaits and turn across eight bearings. Passive wildlife can flee, and tamed or stabled animals keep their household behavior. Shots can lead a player who is moving steadily. Moving out of the attack’s path or reaching solid cover can prevent the hit. The combat clock advances the flight and impact, including bursts, breath, lines and aimed marks. Pausing for SQL, menus, loading or a backgrounded tab pauses these clocks. An Ashwing Dragon fires across open ground and breathes a cone nearby. Seers, witches, archers and mechanical throwers use distinct attacks where they fit the encounter. See [species and territories](../world/wilderness.md#species-and-territories) and [dungeon inhabitants](../world/dungeons.md).

**Creature balance.** Ordinary hostile encounters use fixed, placement-specific combat profiles. Physical rank, health, mana, damage, defense and recovery are independent of SQL Circle, training and reward danger. Take a clear escape route before crossing into a stronger pocket. Physical armor, warding, positioning and active healing counter different threats. Casters with a finite mana pool pause to recover before resuming. Authored encounter requirements, objectives and trial phases keep their existing rules.

Defeating a qualifying opponent settles XP once for that life, using the encounter’s danger. Each qualifying defeat in a multi-enemy fight is counted separately. Collecting a corpse, escaping or retrying the same settlement cannot award that kill again.

## Choosing an action

**Selection and repetition.** Tap a creature to select it. A pursuer can fill an empty selection. Tap Attack or Spark to approach and repeat on that target. The button stays pressed and highlighted. Tap it again to stop during approach or recovery. Deliberately switching targets stops repetition, even within the same Circle. Losing eligibility, escaping, killing the target, cancelling SQL, committing a full reveal or a failed final answer, and reloading also stop repetition. A Technique alone cannot start it.

**Next SQL.** An ordinary target shows its Circle numeral, health bar and remaining offensive actions. Each character keeps a separate balance for each enemy Circle in that world. Attack, Spark, offensive Techniques and Backstab share it. One committed action costs one, including a miss or an attack with multiple strikes. Bleed and other secondary effects keep their source without spending another action. At zero, the next eligible action opens SQL unless an already graded result is waiting.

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

**Commitment.** Combat pauses during SQL. Cancel without cost. The same enemy Circle restores the problem, draft, repair and highest Assist tier even if you change target, weapon or action. One execution error permits a repair. A second commits a failed answer. If the target or resources become unavailable after grading, the next deliberate legal action in that Circle uses the saved result.

A correct answer with no Assist or with Assist I or II refills the **enemy** Circle according to its [household mastery stage](sql-mastery.md#offensive-actions). The allowance is 5, 10, 15, 60 or 120 actions, including the opening action. For example, answering a Circle I question against a Circle IV enemy when the household is proficient in IV leaves 59 Circle IV actions. The evidence belongs to the question’s skills. The Circle I balance stays unchanged. Improving a stage takes effect at the next refill.

**Exceptions.** Ordinary balances cover eligible creatures in Circles 0–VIII. Other opponents can show the numeral and health bar without a Next SQL count. Guided encounters, ranked opponents, guards, keepers, trials and bosses use separate prompts. The guided gull has its own five-action lesson. Outside ordinary allowances, a basic attack uses the opponent’s SQL Circle. Learned offensive Techniques normally add one Circle and rare ones add two, except at Circle 0. Authored lessons and boss phases can supply their own questions.

| Answer | Damage | Share of eligible kill XP |
|---|---|---|
| Correct without Assist | Normal | 100% |
| First Assist | 95% | 85% |
| Second Assist | 90% | 70% |
| Full reveal | 85% for one action only | 55% |
| Final partial or wrong | Graded quality for one action only, zero on complete failure | Weighted by damage and help |

The highest Assist tier used stays with the balance until spent. Full reveal and final failures grant only the current action. Failed answers still spend resources and start recovery. Kill XP uses the damage actually dealt to that enemy at each tier. For example, equal damage with no Assist and Assist II yields 85% of eligible kill XP. A repaired answer can refill without earning independent first-answer mastery credit.

Recover, Bandage, Draught, Mend, Hide, Reveal, Brace Shield, Iron Guard, Ward and Riposte preparation have their own eligibility checks. They require no SQL and spend no offensive actions. Snoop opens a bag without SQL. Stealing from it has a separate check.

**Countercast.** Move clear of a committed attack while keeping a clear line to the enemy. A diamond marks a three-second opening. With Magery 25 or higher, one targeted spell can spend it for extra power and a two-mana discount, down to one mana. A positive-power countercast shortens action recovery by 0.4 seconds. The first unassisted, full-quality countercast against that enemy that spends mana and deals damage restores three or five mana, up to the maximum.

**Brace Shield.** Equip a sword and shield and reach Parrying 25. Brace during a visible direct attack outside trials. It costs eight stamina, protects against that attacker’s current blow for up to 1.5 seconds and recovers separately in 3.5 seconds. Move clear of marked ground or cones.

## Accuracy and SQL power

**Ordinary opponents.** Look up the [combat profile](../../src/creature_combat_profiles.js) for the placement and danger band. Use the character’s attacking skill against the creature’s rank. For incoming attacks, compare the creature’s rank against the character’s current weapon skill. The [rank curve](../../src/battle_rules.js) interpolates between these points.

| Defender’s advantage in points | −20 or less | 0 | 8 | 15 | 20 | 30 | 35 or more |
|---|---|---|---|---|---|---|---|
| Base chance to hit | 95% | 75% | 50% | 25% | 15% | 5% | 0% |

Danger I has a 50% base floor. Apply action, equipment and intent modifiers as appropriate, then limit the final chance to 0–100%. A precision attack adds 20 percentage points. SQL quality affects power separately.

For example, the surface Marsh Goblin and its danger II counterpart in the second region’s dungeon both have rank 52. The surface profile has 94 HP and rolls 22–29 damage. The dungeon profile has 73 HP and rolls 14–20. At skill 52, the starting hit chance is 75% in either direction against both.

**Other encounters.** [Dungeon and creature rules](../../src/dungeons.js) select fixed health, danger, training difficulty and trial rules where applicable. With no combat profile, an opposed trial can set both accuracy and power. Other eligible hostiles can use [practice matching](../../src/progression.js) below skill 100. The remaining cases use skill against encounter difficulty. The ordinary fallback for incoming accuracy is `clamp(35,85,round(50+(difficulty−skill)×.65+intent accuracy))`. Trial rules can override it.

- **Query power.** A correct result with the required order and technique gives 100%. Incorrect sorting gives 85%, swapped columns give 75% and a missing required technique gives 70%. For other reads, divide matching rows by the larger result size. At least half must match for partial credit, capped at 90%. Extra, missing or duplicate records reduce that share. Lower overlap, wrong shape and failed execution give 0%. Write tasks measure progress beyond the initial check state. An unchanged result earns 0%. See [result grading](../../src/engine.js) and [query feedback](../../src/query_feedback.js).
- **Assistance.** The live Assist tiers use the [damage and XP table](#choosing-an-action). Assist III reveals the full answer. A correct ordinary reveal still has full query quality before the 85% damage factor. Where the older Hint and Show controls apply instead, a second shape hint caps query power at 60% and Show sets demonstration power to 5%. Some encounters disable help.
- **Choosing battle questions.** A fresh ordinary prompt favors short business problems outside the recent history. The [ordinary catalogue](../../src/learning.js) and [advanced catalogue](../../src/advanced_sql.js) supply examples. Guided encounters and scripted boss phases have their own selections.
- **Query feedback.** The first execution error leaves one editable draft and keeps the solution hidden. The shared editor selects one identifiable error or moves the caret to the end. Use the shortcuts or device keyboard to fix it, then tap **Run**.
- **Optional review.** After the attack, tap the brief SQL feedback prompt to see the corrected query. Open **Explain** for the written feedback. After defeating a creature, review the last available answer independently of its loot. Reading, dismissing or ignoring the prompt leaves the loot untouched. Theft keeps its own success-chance feedback.

## Recovery, damage and supplies

### Action costs and timers

The [Technique catalog](../../src/techniques.js) owns costs, range and recovery. Physical attacks use stamina. Spark uses mana before Focus savings. A prepared spell scroll can fund a committed spell when selected or mana is insufficient. Cancelling SQL spends neither.

| Basic attack | Cost | Range in tiles | Short recovery | Strikes | Base roll per strike | Skill added |
|---|---|---|---|---|---|---|
| Sword | 3 stamina | 1.35 | 1.5 s | 2 | 9–13 | Swordsmanship / 8 |
| Fencing | 3 stamina | 1.45 | 1.15 s | 3 | 6–10 | Fencing / 16 |
| Bow | 3 stamina | 5 | 1.6 s | 2 | 7–11 | Archery / 8 |
| Spark | 3 mana | 4.5 | 1.3 s | 2 | 8–12 | Magery / 8 |

**Short recovery.** Physical durations use `1−min(120,DEX)×.002` as a multiplier. Manual movement pauses melee recovery and advances archery recovery at 35% speed. Automatically closing to melee range lets melee recovery advance. Casting and support recovery advance normally. Stamina recovers three points per active second on land, including while moving. Swimming suspends that gain.

**Offensive Techniques.** Committing one starts a shared six-second timer, even on a miss or zero-power answer. Backstab counts. Changing equipment preserves the timer. It advances during movement and pauses with combat. Once short recovery ends, basics are available. Another offensive Technique needs both timers clear.

A burst with positive query power uses its discipline’s basic short recovery even if every strike misses. At zero power it uses the Technique’s own duration. Cross Cut costs 7 stamina and Fireball costs 10 mana for 2× power. Final Stroke costs 17 stamina for 2.3× power.

- Four shared Technique slots hold attacks, healing, protection and utility across disciplines. Dojo knowledge is permanent and per character; real skill and matching physical equipment gate equipping/use. Magic does not require a staff. Equipment, supply selection and loadout changes require safety. Falling below a requirement preserves knowledge and the slot, but disables use. The development sheet shows the character’s current skill budget and individual ceilings.

Magery unlocks Frost Dart (45, slowing), Mend (60), Ward (70), Sunlance (80, piercing magical defenses), Fireball (90, burst), Force Wave (92, displacement), Mana Siphon (95), Crystal Shard (98, exposure) and Rewrite (100, disruption). Unwrite is a rare stronger disruption spell at 95. Ward improves with Inscription, offensive spells with Evaluating Intelligence, recovery with Meditation, and hostile magic defense with Resisting Spells. Protection lasts up to five active seconds. Control immunity lasts four active seconds after an interruption. Equip a learned spell before use.

**Mana returns.** Ordinary attacks provide no automatic mana refund. [Countercast](#choosing-an-action), specific relic effects and Mana Siphon can return mana. A damaging Mana Siphon hit against a magical opponent restores up to `round(10×query power)` mana to the caster. The opponent keeps its mana.

### Pursuit and damage

- Aggressive enemies notice a visible hero within 2.5 tiles in 0.45 seconds. Farther out, the creature profile or attack sets notice time. The defaults are 2.2 seconds and a 6.5-tile detection range. Long-range attacks can extend this range. Direct attacks engage immediately. Engaged tracking can continue to 12 tiles; losing sight/distance for 3 seconds starts awareness loss at 20 points/s. Ordinary home leashes are 24 tiles. Return restores full health and blocks attacks until home, preventing repeated free shots at a resetting enemy. Town shelter still protects the player. Natural running away replaces Flee. Species profiles distinguish melee, ranged/casting, fast skirmishers and slow brutes; attacks have visible wind-ups and recheck range/sight at release. Ordinary ranged creatures release attacks along a committed trajectory and damage at contact or at the defined mark, line or cone impact.

- Movement, sight and fire share physical geometry but have separate masks. Combat uses dungeon `opaque` when available, otherwise solid geometry with surface water transparent. Closed solid gates/walls block shots and sight; supercover traversal seals diagonal corner gaps equally for enemies/player. Pursuers use bounded path searches around obstacles/last sightings. Lunges need a clear single-step approach and actually move the character.

**Player damage.** Each strike rolls separately. Start with the base roll plus the skill contribution in the table. Multiply by technique power, [equipment](../../src/equipment_rules.js), [physical or spell power](characters.md#attributes-and-resources), query power and the Assist factor. Apply relevant timing, target defense, ambush and encounter modifiers before rounding each successful strike. Positive power gives at least one damage per hit before encounter adjustments. Zero power deals none. Basics have power 1. The drawn question’s Circle adds no damage multiplier.

**Defense.** Against a profiled creature the [mitigation rule](../../src/battle_rules.js) uses armor for physical damage or `0.65×armor + ward` for magic. Reduction is `min(60%, defense/(80+defense))`. The same rule applies to incoming damage from that creature. Piercing and exposure bypass creature armor. Sunlance also bypasses ward. An exposing strike opens the target for up to `4×query power` active seconds. The next attack consumes the opening for 1.2× damage and armor bypass.

**Enemy damage.** The opening query commits an action. Enemies attack on their own schedules, with range and sight checked at release. Several attackers can hit a moving hero. Profiled creatures roll their own damage range. Without a profile, the usual roll is 6–10 plus twice the encounter’s danger Circle, with a 2-point boss bonus. Animals and tutorial-safe foes use 3–6 as the base. A zero danger Circle falls back to the encounter’s base combat Circle for this roll. Intent, attack power, trial rules and protection can change the result. A shield can parry physical attacks. Resisting Spells further reduces magical damage. Brute preparation deals no damage. A hostile mana drain triggers on a real hit.

### Healing and recovery

**Healing.** Characters start with four bandages. Five cost 3 × Circle gold. Prepare one supply type in safety. A bandage restores `round(6+Healing×.3+Anatomy×.12)` base health and a draught restores up to 30. Each spends one item immediately. Mend costs 12 base mana and restores `round(8+Magery×.4)` base health. All three require missing health and share a five-second recovery independent of weapon and offensive Technique recovery. Active pursuit blocks food, walking health recovery, out-of-combat recovery and rest, including through paused menus. Second Wind retains 20% healing.

**Recover.** Use it when mana or stamina is below maximum. It takes three seconds to recover from the action. The [base return](characters.md#attributes-and-resources) depends on Meditation and INT. In the first two regions, outside combat and pursuit, Recover doubles its mana return. Dragon’s Eye can add 25% rounded to the nearest point, up to eight more mana. Stamina gains up to 12. All gains stop at the resource maximum.

### Battle interface

Keep the target, Circle and action allowance in the battle controls. The [workbench](menus.md#query-workspace) shows the business question once. Include the required result columns and sort order in that question. Readiness help, requested hints and feedback still appear when applicable.

**Action bar refresh.** The action bar reads the scene once per combat snapshot. Attacks keep the selected target and support actions still use the strongest pursuer. The controller shares sight, footing and pause checks only within that snapshot. Stealing checks the actual speaker separately. The Technique Book still requests the complete catalog. Requests, approaches and final commitments check live conditions again.

Only settled idle creatures with zero awareness, no windup and no active return or pursuit anchor may skip distant detection work. Strike timers still run first. The ordinary movement pass processes decay and dying actors before skipping distance checks for stationary bystanders and fixtures. Alert, chase, leash and return transitions keep their ordinary update order.

The top-left gear opens character settings beside the HP, Mana and Stamina meters. The [exploration shortcuts](menus.md#journal-task-tracking) open Bag, Character, Journal and Ledger. Portrait phones place combat actions along the bottom. The landscape layout can place them in a rail on the right. Basic actions sit beside four slots for learned Techniques or Hide. Steal and Backstab appear when relevant. Unavailable actions keep their slots and show the reason. Tap the minimap to open the full map. Use the joystick to move.

In the [Character menu](../../src/interface/menu_character.js), open Techniques to review requirements, effects, costs and shared cooldowns, assign or clear slots and choose a supply in safety.

### Hiding, Stealth and Stealing

Any character can attempt Hide after the first SQL lesson from Skills or an optional action slot. The action checks concealment immediately. Hide becomes Reveal in its slot while concealed. Hiding determines concealment chance: `clamp(0,95,35+Hiding×.7−difficulty×.25−heavyArmor20)×quality`. A successful setup grants `3+floor(Stealth/8)` concealed walking steps (skill bounded at 120), consumed per tile of actual distance and displayed in the HUD, and a translucent hero. Running, teleporting, an offensive action or close detection reveals the character. Walls block sight. Higher Stealth reduces the close detection range; ordinary facing/alert behavior still applies outside concealment. SQL panels pause detection. Concealment is temporary and never restored by reloading/importing a save.

A concealed approach can open a Backstab opportunity. A character can also approach from behind without Hiding to attempt theft. A qualifying successful theft earns profession XP. Against creatures and rivals a theft query chooses an easier purse or an identified equipment prize (−15 effective Stealing, half the purse gold). The attempt reveals the thief. Failure retains existing Circle-scaled gold fines and pursuit behavior. Rival prize pages remain part of their theft reward.

**Snooping.** Learn a Book of Shadows page and get beside a traveler. Hide, approach from behind or wait until they are fighting a creature. Select their name and use **Snoop**. Opening the bag uses Snooping and requires no SQL. Higher skill and concealment help. The target’s level, nearby witnesses and guards who can see you increase the risk. A failed opening alerts the traveler and can draw guards even though you took nothing. Protected encounters, including the first ordinary floor of the Bilge Vaults, stay protected.

**Choosing a lift.** Close the backpack to walk away, or choose one item and adjust the amount for coins and stacks. The bag shows the weight, the chance with correct SQL and the chance of escaping notice. Larger and heavier loads are harder to take. Stealing and one Shadows query determine whether you take the selected amount. A separate check decides whether anyone noticed, even if your hand came away empty. Detection breaks concealment and starts pursuit. [Crime and bounties](law.md) covers guard responses. A caught snoop or a resolved lift uses the one attempt on that traveler’s current life.

The [backpack](../../src/snooping.js) lists the traveler’s actual eligible cargo and purse. Their bank, worn items and protected goods stay out of reach. The action checks the same character, world, traveler, life, reach and goods again before transfer. The crime record, purse and cargo change together. A failed save rolls them back. See the [rule checks](../../qa/rules/snooping.test.cjs) and [player journey](../../qa/journey/bounty.cjs).

### Backstab and repeat approaches

Backstab is the thief’s primary ambush attack. Any character can use it with Stealth 10, an equipped Fencing weapon, an owned Shadows page, 8 stamina and a fresh concealed rear approach to an adjacent living hostile target with clear sight. Basic Fencing supplies the combat prerequisite. Invest in Stealth through Character development. The starting correction can free points already assigned to other skills. Light Leather avoids the 20-point heavy-armour concealment penalty.

- Move at least 0.9 tiles from the hiding origin and close the distance to the target by more than half a tile. The rear arc starts 120 degrees from its facing. The rear check allows 1.6 tiles, but commitment also requires clear melee contact within 1.35 tiles. The nearby cue says **Behind target** or **Backstab ready**. Backstab appears outside the four learned slots.
- Against ordinary enemies, Backstab spends one action from the same balance as Attack. At zero, it uses the same Circle draw. Each of two thrusts has a full ambush multiplier of `2.5 + min(120,Stealth)/120`. Partial quality scales both query power and the multiplier’s excess above 1. A wrong answer with zero power deals no damage. A correct Assist III reveal keeps the ambush multiplier and applies the one-action 85% damage factor. The older Show demonstration suppresses the ambush multiplier.
- Commitment spends eight stamina, reveals the attacker even on a miss and starts three seconds of base Fencing recovery plus the shared six-second offensive Technique timer. Opening SQL pauses the target’s movement and facing. An invalid opening fails before recording a SQL attempt. One concealment permits one ambush.
- After commitment the thief can run, break observation and Hide again. An alerted/pursuing enemy with sight within 6.5 tiles blocks Hide. Concealed rear detection stays `max(.45,.85−Stealth/300)`, frontal `max(.65,1.7−Stealth/120)`. Running reveals; short step budgets make cover/positioning important.
- Wounds and separate player-query/enemy-attack phases belong to the active character and exact entity for the live scene session. Brief retreat/re-entry retains them; full return restores a fresh enemy. Death, character/world replacement, reload or entity/floor replacement clears them. Paused queries/menus/background time cannot expire them. No persistent wounded-monster subsystem is added.
- Ambush/direct attack engages that entity. Neutral inspection can back away; engaged enemies physically pursue under awareness/leash rules. Re-entry adds no flat damage tax or fresh encounter before full return.
- Rewards require a real victory. Backstab/escape/re-entry grants no kill, seal, mark or corpse loot early. A successful purse or prize lift exhausts that living creature's theft rewards, while ordinary combat loot remains available; a genuine new spawn has fresh pockets. Full surface reload still regenerates the population under the existing lifecycle.

Optional surface treasure and dungeon caches offer Lockpicking with disarming or Tactics to force the lock, through SQL. Difficulty is `min(95,12+(region−1)×10+floor×2)`; odds `clamp(10,95,50+2×(skill−difficulty)+disarm15)×quality`. Failed attempts cost a little health, capped to leave one health; successful openings persist for the day. Existing story keys, lieutenant seals, keeper requirements and vault rewards remain separate.

The four equipped slots, optional hideSlot, learned Techniques, dojo records and prepared supply stay on the character. The character’s scoped `offense` record holds per-Circle balances, help, source receipts, shuffle order, pending presentations, recent questions and active recovery timers. Switching worlds or characters clears transient intent. Ordinary balances survive death, rest, retreat and reload. Pilgrimage bouts isolate the saved record. Migrate a valid legacy assisted remainder once in its own Circle and discard old combat bonus preferences. Retain private drafts from obsolete combat prompts separately. The guided gull still uses its own five-action lesson. Awareness and enemy wounds remain temporary.

## Creature balance checks

Take stats from [combat profiles](../../src/creature_combat_profiles.js). Audit actual spawn identities, gear and all four builds with standing, dodge and escape cases.

## Decision log

- 2026-12-29. Confirm that the shipped guard and attack poses follow the existing combat clock.

- 2026-12-29. Planned transient cues for the attack family and guard pose. Retained the combat clock, reach and damage rules.

- 2026-12-29. Show each report once. Removed the repeated result summary without changing attack or assist rules.

- 2026-12-29. Use placement profiles for ordinary combat comparisons. Document hit and damage rules separately, including Fencing’s skill contribution, shared allowances, Assist, Backstab and recovery exceptions. Mana Siphon restores the player’s mana without reducing the target’s pool.

- 2026-12-28. Reuse the creature badge, resource meter, existing action row and pressed-state controls. Replace the five-pip ordinary sequence and combat boosts with fixed cumulative question draws, persistent offensive balances, assisted damage and a shared six-second Technique timer. See the [controller tests](../../qa/rules/boost.test.cjs) and [live journey](../../qa/journey/boost.cjs).
- 2026-12-28 · Keep action checks live while sharing reads for each display refresh. Skip player checks for idle creatures that cannot gain awareness. See the [combat tests](../../qa/rules/boost.test.cjs) and [wildlife checks](../../qa/rules/wilderness-combat.test.cjs).

- 2026-12-27 (superseded). Let players choose Auto Boost before an attack sequence. Count the opening action once, preserve earned power across ordinary kills and keep healing independent. Retain assisted XP shares while restoring ordinary damage. Check the optional, required, reveal and capped-healing cases in [combat rules](../../qa/rules/boost.test.cjs).

- 2026-12-27. Use actual profiles and spawn identities for balance comparisons.

- 2026-12-27. Let a player inspect eligible cargo and walk away before committing to one SQL lift. Evaluate discovery separately so an empty-handed attempt can still attract the watch.

- 2026-12-27. Select the problem in the editable draft during the free fix. Format verified solutions for display and leave submissions and grading untouched. See [SQL checks](../../qa/rules/sql.test.cjs) and [battle controls](../../qa/journey/index.cjs).

- 2026-12-27. Review paused choices, graded actions and enemy timing together. Keep dojo eligibility with training and item loss with recovery. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
