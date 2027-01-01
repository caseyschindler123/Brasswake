# Combat and covert work

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#combat-and-stealth) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Separate the chance to hit from the strength of a SQL answer. The player can study a query without losing time to an attack. Between actions, enemies keep their own schedules. See [monastery training](../story/dojos.md) for learning an ability and [inventory](inventory.md#6-death) for a fall.

**Code**  [live_combat.js](../../src/combat/live_combat.js) · [combat_controller.js](../../src/combat/combat_controller.js) · [battle_rules.js](../../src/battle_rules.js) · [scene_combat.js](../../src/scene_combat.js) · [backstab.js](../../src/combat/backstab.js) · [query_feedback.js](../../src/query_feedback.js)

**Checks**  [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [boost.test.cjs](../../qa/rules/boost.test.cjs) · [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [boost.cjs](../../qa/journey/boost.cjs)

[Choosing an action](#choosing-an-action) · [SQL and accuracy](#accuracy-and-sql-power) · [Damage](#recovery-damage-and-supplies) · [Controls](#battle-interface) · [Concealment](#hiding-stealth-and-stealing) · [Backstab](#backstab-and-repeat-approaches)

## Encounters

**Field posture.** [Equipment and actions](../artwork/characters.md#field-equipment-and-actions) explains when a weapon is carried or drawn. Target selection may prepare artwork. The combat controller alone decides when a strike starts, connects and ends. Rendering stores no stance or target in the save.

**Skills and supplies.** Bind each supply independently and check its remaining count on the action bar. The [Character menu](characters.md) lets you review skill and attribute allocations before spending points.

**Guided SQL and loot.** The shared SQL editor shows guided fields as outlined, tinted slots. Tap one to select the full field for typing, a shortcut or deletion. Run points to any unfinished field in the editor and preserves the attempt. Wrong answers and syntax errors still go through grading. The table key has a grid symbol and distinct color. Casting shows the SQL verdict separately from damage or XP. Tap the brief SQL prompt to review an answer independently of the creature’s loot. See [rewards](../systems/economy.md) for pickup and recovery.

Hostile creatures brace, cast or draw back before an attack and recover after the release. Physical shots and travelling spells use the same world sightlines as the player. Moving creatures use distance-driven gaits and turn across eight bearings. Passive wildlife can flee, and tamed or stabled animals keep their household behavior. Shots can lead a player who is moving steadily. Moving out of the attack’s path or reaching solid cover can prevent the hit. The combat clock advances the flight and impact, including bursts, breath, lines and aimed marks. Pausing for SQL, menus, loading or a backgrounded tab pauses these clocks. An Ashwing Dragon fires across open ground and breathes a cone nearby. Seers, witches, archers and mechanical throwers use distinct attacks where they fit the encounter. See [species and territories](../world/wilderness.md#species-and-territories) and [dungeon inhabitants](../world/dungeons.md).

**Creature balance.** Ordinary hostile encounters use fixed, placement-specific combat profiles. Physical rank, health, mana, damage, defense and recovery are independent of SQL Circle, training and reward danger. Take a clear escape route before crossing into a stronger pocket. Physical armor, warding, positioning and active healing counter different threats. Casters with a finite mana pool pause to recover before resuming. Authored encounter requirements, objectives and trial phases keep their existing rules.

Defeating a qualifying opponent settles XP once for that life, using the [fixed variant award](characters.md) or the fallback danger rating. Each qualifying defeat in a multi-enemy fight is counted separately. Collecting a corpse, escaping or retrying the same settlement cannot award that kill again.

## Choosing an action

**Selection and repetition.** Tap a creature to select it. A pursuer can fill an empty selection. Tap the fixed Attack button (Swing, Thrust, Shoot, Chop, Strike or Spark) to approach and repeat on that target. The button stays pressed and highlighted. Tap it again to stop during approach or recovery. Deliberately switching targets stops repetition, even within the same Circle. Losing eligibility, escaping, killing the target, cancelling SQL and reloading also stop repetition. A Technique alone cannot start it.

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

**Exceptions.** Ordinary balances cover eligible creatures in Circles 0–VIII. Other opponents can show the numeral and health bar without a Next SQL count. Guided encounters, ranked opponents, guards, keepers, trials and bosses use separate prompts. The guided gull’s Next SQL counter reads the separate five-action lesson balance. Basic attacks repeat until stopped. Select the next gull and choose Attack to use any remainder. Step clear before using Recover. Outside ordinary allowances, a basic attack uses the opponent’s SQL Circle. Learned offensive Techniques normally add one Circle and rare ones add two, except at Circle 0. Authored lessons and boss phases can supply their own questions.

| Answer | Damage | Share of eligible kill XP |
|---|---|---|
| Correct without Assist | Normal | 100% |
| First Assist | 95% | 85% |
| Second Assist | 90% | 70% |
| Full reveal | 85% for one action only | 55% |
| Final partial or wrong | Graded quality for one action only, zero on complete failure | Weighted by damage and help |

The highest Assist tier used stays with the balance until spent. Full reveal and final failures grant only the current action. Failed answers still spend resources and start recovery. A repeating basic attack stays selected. The first wrong or partial submission on an ordinary offensive question keeps the draft and feedback for one repair. The second miss or full reveal retires that question. Assisted or repaired successes do not count as independent mastery. Kill XP floats above the hero for four seconds, fading during the last second. Another award merges and restarts the display. Kill XP uses the damage actually dealt to that enemy at each tier. For example, equal damage with no Assist and Assist II yields 85% of eligible kill XP. A repaired answer can refill without earning independent first-answer mastery credit.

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

- **Query power.** A correct result with the required order and technique gives 100%. Incorrect sorting gives 85%, swapped columns give 75% and a missing required technique gives 70%. For other reads, divide matching rows by the larger result size. At least half must match for partial credit, capped at 90%. Extra, missing or duplicate records reduce that share. Lower overlap, wrong shape and failed execution give 0% on the result grade. Combat separately recognizes narrow mistakes in an executed read with matching structure. A changed comparison or AND versus OR can earn 40%, a missing filter 25%, a wrong sort direction 55% and a missing descending direction plus a missing tie-break column 50%. Keep a better result score. Neither mastery nor the saved result changes. Write tasks measure progress beyond the initial check state. An unchanged result earns 0%. See [result grading](../../src/engine.js) and [query feedback](../../src/query_feedback.js).
- **Assistance.** The live Assist tiers use the [damage and XP table](#choosing-an-action). Assist III reveals the full answer. A correct ordinary reveal still has full query quality before the 85% damage factor. Where the older Hint and Show controls apply instead, a second shape hint caps query power at 60% and Show sets demonstration power to 5%. Some encounters disable help.
- **Choosing battle questions.** A fresh ordinary prompt favors short business problems outside the recent history. The [ordinary catalogue](../../src/learning.js) and [advanced catalogue](../../src/advanced_sql.js) supply examples. Guided encounters and scripted boss phases have their own selections.
- **Query feedback.** The first execution error leaves one editable draft and keeps the solution hidden. The shared editor selects one identifiable error or moves the caret to the end. Use the shortcuts or device keyboard to fix it, then tap **Run**.
- **Optional review.** After the attack, tap the brief SQL feedback prompt to see the corrected query. Open **Explain** for the written feedback. After defeating a creature, review the last available answer independently of its loot. Reading, dismissing or ignoring the prompt leaves the loot untouched. Theft keeps its own success-chance feedback.

## Recovery, damage and supplies

### Action costs and timers

The [Technique catalog](../../src/techniques.js) owns costs, range and recovery. Physical attacks use stamina. Spark uses mana before Focus savings. A prepared spell scroll can fund a committed spell when selected or mana is insufficient. Cancelling SQL spends neither.

| Basic attack | Cost | Range in tiles | Short recovery | Strikes | Base roll per strike | Skill added |
|---|---|---|---|---|---|---|
| Swing | 3 stamina | 1.35 | 1.5 s | 2 | 9–13 | Swordsmanship / 8 |
| Thrust | 3 stamina | 1.35 | 1.15 s | 3 | 6–10 | Fencing / 16 |
| Shoot | 3 stamina | 5 | 1.6 s | 2 | 7–11 | Archery / 8 |
| Chop | 3 stamina | 1.35 | 1.7 s | 2 | 9–13 | Axe Fighting / 8 |
| Strike | 3 stamina | 1.35 | 1.65 s | 2 | 9–13 | Mace Fighting / 8 |
| Spark | 3 mana | 4.5 | 0.7 s cast + 0.55 s | 2 | 8–12 | Magery / 8 |

**Ability groups.** The [catalog](../../src/techniques.js) defines six basics and 84 learned actions including Backstab. Inspect actions under Character → Abilities. A learned, eligible ability can be used without a shortcut. Holding an unrelated weapon blocks casting even with a prepared scroll. Use a staff, the existing wand in the staff family, or a [spellbook selected for casting](equipment.md). The same check applies to defensive spells. An empty hand cannot attack.

**Recovery.** Physical recovery uses the multiplier `1−min(120,DEX)×.002`. Manual movement pauses melee recovery and advances archery and magic recovery at 35% speed. Automatic closing permits melee recovery. Stamina recovers three points per active second on land. Support clocks advance while moving. SQL, menus that pause combat and background time halt the clocks.

Each learned action sets a shared ability timer of 3–12 active seconds in addition to ordinary recovery. A miss, an interrupted cast and a zero-power answer still pay. Another basic can begin after ordinary recovery. Weapon changes stop repeating, require 0.75 seconds and preserve both timers. You can try another weapon in the paused [Bag](equipment.md#8-items) while safe. The last change leaves the full recovery delay for the field. Items, skills and Recover have separate clocks. Reload preserves remaining time and discards transient damage and cast intent. A pre-commit refusal spends nothing.

- Cross Cut spends 7 stamina for 1.70× damage and starts five seconds of shared recovery. Final Stroke spends 17 for 2.80× below one-quarter health or 1.55× otherwise. Its ten-second commitment survives switching to a staff. Judgment uses 2.40× against an exposed target or 1.80× otherwise. It consumes exposure once.
- Fireball requires Magery 60, ten base mana and a 1.35-second cast for 1.75× fire damage. Meteor requires Magery 100, 22 mana, a 2.2-second cast and a 0.6-second marked delay. It commits the shared timer for 12 seconds. Movement during a cast or a damaging hit interrupts it. Moving between casts remains possible.
- Force Wave requires a legal enemy within 3.5 tiles. Its single 0.90× neutral hit remains tied to that enemy. After the 0.55-second base cast, one ring centered on you pushes every eligible ordinary monster in sight within 3.5 tiles outward by up to three tiles. The outer row moves first. A blocked path ends the push. Stagger lasts 0.75 seconds even if a wall prevents movement. The ring respects control immunity and excludes protected encounters, bosses, people and claimed creatures. It costs nine base mana and commits five seconds of shared recovery. The other monsters grant no damage credit, skill gains or extra rewards.
- Painted effects use the actual windup, aim and landing. Arrows take distance divided by 32 seconds, clamped to 0.06–0.18 seconds. A miss stays silent. Interrupted casts clear their light and [sound](audio.md#recorded-contacts-and-spells) together. Follow-up pulses, retrievals and jumps use their own contact events.
- Verify the source, target life, scene, hostility, range and sight before impact. Cleave uses a 120° arc. Whirlwind can strike four distinct targets. Poison refreshes a single dose. Leaving a cloud or blizzard stops remaining pulses. Impale and Axe Hurl briefly interrupt eligible targets, close along a walkable path, then deal half the initial damage on retrieval. A blocked path, an interruption or a dead or claimed target prevents retrieval damage. The weapon always stays owned.
- Creature reactions use stable species keys. Most pairings are neutral. Ashwing Dragons, Bellows Drakes and Cinder Drakes absorb fire and take 1.5× cold damage. A raw 20 fire hit against one heals up to 20 HP before any death or credit check. Selected skeletons resist poison and take extra light or blunt damage. Read discovered reactions in Ledger.
- Armor burden A is the weighted sum of the [actual worn slots](equipment.md), from 0 to 1. Passive mana returns at `(.6 + .02 × Meditation) × (1 − .98 × A)` per active second on land. Re-evaluate the gear for each interval. The cast multiplier is `1 + .5 × max(0,(A − .12)/.88)`. Spell power starts at `1.34 + .002 × Magery`. Against hostile creatures outside trials, add `(1 − A) × (.52 + .003 × Magery)`. Protection affects the next eligible hit and expires within five seconds. Interruptions confer four seconds of control immunity.

**Mana returns.** Ordinary attacks provide no automatic mana refund. [Countercast](#choosing-an-action), specific relic effects and Mana Siphon can return mana. A damaging Mana Siphon hit against a magical opponent restores up to `round(10×query power)` mana to the caster. The opponent keeps its mana.

### Pursuit and damage

- Aggressive enemies notice a visible hero within 2.5 tiles in 0.45 seconds. Farther out, the creature profile or attack sets notice time. The defaults are 2.2 seconds and a 6.5-tile detection range. Long-range attacks can extend this range. Direct attacks engage immediately. Engaged tracking can continue to 12 tiles; losing sight/distance for 3 seconds starts awareness loss at 20 points/s. Ordinary home leashes are 24 tiles. Return restores full health and blocks attacks until home, preventing repeated free shots at a resetting enemy. Town shelter still protects the player. Natural running away replaces Flee. Species profiles distinguish melee, ranged/casting, fast skirmishers and slow brutes; attacks have visible wind-ups and recheck range/sight at release. Ordinary ranged creatures release attacks along a committed trajectory and damage at contact or at the defined mark, line or cone impact.

- Movement, sight and fire share physical geometry but have separate masks. Combat uses dungeon `opaque` when available, otherwise solid geometry with surface water transparent. Closed solid gates/walls block shots and sight; supercover traversal seals diagonal corner gaps equally for enemies/player. Pursuers use bounded path searches around obstacles/last sightings. Lunges need a clear single-step approach and actually move the character.

**Player damage.** Each strike rolls separately. Start with the base roll plus the skill contribution in the table. Multiply by technique power, [equipment](../../src/equipment_rules.js), [physical or spell power](characters.md#attributes-and-resources), query power and the Assist factor. Apply relevant timing, target defense, ambush and encounter modifiers before rounding each successful strike. Positive power gives at least one damage per hit before encounter adjustments. Zero power deals none. Basic power is 1 for sword and magic, 1.10 for Fencing and Archery, and 1.13 for axe and mace. The drawn question’s Circle adds no damage multiplier.

**Defense.** Against a profiled creature the [mitigation rule](../../src/battle_rules.js) uses armor for physical damage or `0.65×armor + ward` for magic. Reduction is `min(60%, defense/(80+defense))`. The same rule applies to incoming damage from that creature. Piercing and exposure bypass creature armor. Sunlance also bypasses ward. An exposing strike opens the target for up to `4×query power` active seconds. The next attack consumes the opening for 1.2× damage and armor bypass.

**Enemy damage.** The opening query commits an action. Enemies attack on their own schedules, with range and sight checked at release. Several attackers can hit a moving hero. Profiled creatures roll their own damage range. Without a profile, the usual roll is 6–10 plus twice the encounter’s danger Circle, with a 2-point boss bonus. Animals and tutorial-safe foes use 3–6 as the base. A zero danger Circle falls back to the encounter’s base combat Circle for this roll. Intent, attack power, trial rules and protection can change the result. A shield can parry physical attacks. Resisting Spells further reduces magical damage. Brute preparation deals no damage. A hostile mana drain triggers on a real hit.

### Healing and recovery

**Healing.** Characters start with four bandages. Five cost 3 × Circle gold. Bind each supply independently. A bandage restores `round(6+Healing×.3+Anatomy×.12)` base health and a draught restores up to 30. Each spends one item immediately. Mend costs 12 base mana and restores `round(8+Magery×.4)` base health. All three require missing health. Regeneration restores up to 20 HP over five seconds. Life Drain heals one quarter of damage dealt, up to 12 HP. These heals share a five-second lock. Healing spells also pay ability recovery. Active pursuit blocks food, walking health recovery, out-of-combat recovery and rest, including through paused menus. Second Wind retains 20% healing.

**Recover.** Use it when mana or stamina is below maximum. It takes three seconds to recover from the action. The [base return](characters.md#attributes-and-resources) depends on Meditation and INT. In the first two regions, outside combat and pursuit, Recover doubles its mana return. Dragon’s Eye can add 25% rounded to the nearest point, up to eight more mana. Armor scales that mana return by `1 − .88 × A`. Stamina gains up to 12. All gains stop at the resource maximum.

### Battle interface

Keep the target, Circle and action allowance in the battle controls. The [workbench](menus.md#query-workspace) shows the business question once. Include the required result columns and sort order in that question. Readiness help, requested hints and feedback still appear when applicable.

**Action bar refresh.** The action bar reads the scene once per combat snapshot. Attacks keep the selected target and support actions still use the strongest pursuer. The controller shares sight, footing and pause checks only within that snapshot. Stealing checks the actual speaker separately. The Technique Book still requests the complete catalog. Requests, approaches and final commitments check live conditions again.

Only settled idle creatures with zero awareness, no windup and no active return or pursuit anchor may skip distant detection work. Strike timers still run first. The ordinary movement pass processes decay and dying actors before skipping distance checks for stationary bystanders and fixtures. Alert, chase, leash and return transitions keep their ordinary update order.

The [exploration shortcuts](menus.md#journal-task-tracking) open Equipment, Character and Quests. The fixed Attack and Recover controls sit beside eight optional shortcuts. Assign, replace or clear learned abilities, active skills, useful items and weapons. A locked, unavailable shortcut keeps its place and explains what is missing. Open a skill tome from the Bag to inspect rank, source, equipment, cast and recovery.

### Hiding, Stealth and Stealing

Any character can attempt Hide after the first SQL lesson from Skills or an optional action slot. The action checks concealment immediately. Hide becomes Reveal in its slot while concealed. Hiding chance is `clamp(0,95,35 + .7 × Hiding − .25 × difficulty + Quieting − 25 × A) × quality`. A successful setup grants `max(1, round((3 + floor(Stealth/6)) × (1 − .65 × A)))` quiet steps. The muted silhouette stays visible to its player. Heavier gear can cut the allowance. Taking it off does not refund spent travel. Quiet Step adds two steps once per Hide, increasing both the remaining balance and maximum so the action cannot manufacture an approach. Running, teleporting, an offensive action or close detection reveals the character. Walls block sight. Higher Stealth reduces the close detection range; ordinary facing/alert behavior still applies outside concealment. SQL panels pause detection. Concealment is temporary and never restored by reloading/importing a save.

A concealed approach can open a Backstab opportunity. A character can also approach from behind without Hiding to attempt theft. A qualifying successful theft earns profession XP. Against creatures and rivals a theft query chooses an easier purse or an identified equipment prize (−15 effective Stealing, half the purse gold). The attempt reveals the thief. Failure retains existing Circle-scaled gold fines and pursuit behavior. Rival prize pages remain part of their theft reward.

**Snooping.** Read a shadow scroll from the Bag or inscribe it in the Thievery Tome. Get beside a traveler. Hide, approach from behind or wait until they are fighting a creature. Add **Snoop** to the quickbar from Character → Skills → Snooping. Select the traveler’s name and use the shortcut. Selecting or inspecting someone no longer offers a separate Snoop button. Steal still targets creatures and rivals. Opening the bag uses Snooping and requires no SQL. Higher skill and concealment help. The target’s level, nearby witnesses and guards who can see you increase the risk. A failed opening alerts the traveler and can draw guards even though you took nothing. Protected encounters, including the first ordinary floor of the Bilge Vaults, stay protected.

**Choosing a lift.** Close the backpack to walk away, or choose one item and adjust the amount for coins and stacks. The bag shows the weight, the chance with correct SQL and the chance of escaping notice. Larger and heavier loads are harder to take. Stealing and one Shadows query determine whether you take the selected amount. A separate check decides whether anyone noticed, even if your hand came away empty. Detection breaks concealment and starts pursuit. [Crime and bounties](law.md) covers guard responses. A caught snoop or a resolved lift uses the one attempt on that traveler’s current life.

The [backpack](../../src/snooping.js) lists the traveler’s actual eligible cargo and purse. Their bank, worn items and protected goods stay out of reach. The action checks the same character, world, traveler, life, reach and goods again before transfer. The crime record, purse and cargo change together. A failed save rolls them back. See the [rule checks](../../qa/rules/snooping.test.cjs) and [player journey](../../qa/journey/bounty.cjs).

### Backstab and repeat approaches

Backstab is the thief’s primary ambush attack. Any character can use it with Stealth 10, an equipped Fencing weapon, an owned Shadows page, 8 stamina and a fresh concealed rear approach to an adjacent living hostile target with clear sight. Basic Fencing supplies the combat prerequisite. Invest in Stealth through Character development. The starting correction can free points already assigned to other skills. Effective Stealth E is the invested rank × (1 − .75 × A).

- Move at least 0.9 tiles from the hiding origin and close the distance to the target by more than half a tile. The rear arc starts 120 degrees from its facing. The rear check allows 1.6 tiles, but commitment also requires clear melee contact within 1.35 tiles. The nearby cue says **Behind target** or **Backstab ready**. Backstab is both contextual and assignable.
- Against ordinary enemies, Backstab spends one action from the same balance as Attack. At zero, it uses the same Circle draw. Each of two independent thrusts gets `2.5 + E/120`. The first committed ambush against a routine target life adds `.018 × min(E,Hiding,Fencing)`. The target life record consumes the bonus on a miss too. Partial quality scales both query power and the multiplier’s excess above 1. A wrong answer with zero power deals no damage. A correct Assist III reveal keeps the ambush multiplier and applies the one-action 85% damage factor. The older Show demonstration suppresses the ambush multiplier.
- Commitment spends eight stamina, reveals the attacker even on a miss and starts 2.4 seconds of base recovery plus the shared six-second ability timer. Opening SQL pauses the target’s movement and facing. An invalid opening fails before recording a SQL attempt. One concealment permits one ambush.
- After commitment the thief can run, break observation and Hide again. An alerted/pursuing enemy with sight within 6.5 tiles blocks Hide. Concealed rear detection stays `max(.45,.85−E/300)`, frontal `max(.65,1.7−E/120)`. Running reveals; short step budgets make cover/positioning important.
- Wounds and separate player-query/enemy-attack phases belong to the active character and exact entity for the live scene session. Brief retreat/re-entry retains them; full return restores a fresh enemy. Death, character/world replacement, reload or entity/floor replacement clears them. Paused queries/menus/background time cannot expire them. No persistent wounded-monster subsystem is added.
- Ambush/direct attack engages that entity. Neutral inspection can back away; engaged enemies physically pursue under awareness/leash rules. Re-entry adds no flat damage tax or fresh encounter before full return.
- Rewards require a real victory. Backstab/escape/re-entry grants no kill, seal, mark or corpse loot early. A successful purse or prize lift exhausts that living creature's theft rewards, while ordinary combat loot remains available; a genuine new spawn has fresh pockets. Full surface reload still regenerates the population under the existing lifecycle.

Optional surface treasure and dungeon caches offer Lockpicking with disarming or Tactics to force the lock, through SQL. Difficulty is `min(95,12+(region−1)×10+floor×2)`; odds `clamp(10,95,50+2×(skill−difficulty)+disarm15)×quality`. Failed attempts cost a little health, capped to leave one health; successful openings persist for the day. Existing story keys, lieutenant seals, keeper requirements and vault rewards remain separate.

The eight shortcuts, learned abilities, reaction observations and monastery training stay on the character. Legacy equipped slots, Hide position and prepared supply inform initial conversion. The character’s scoped `offense` record holds per-Circle balances, help, source receipts, shuffle order, pending presentations, recent questions and active recovery timers. Switching worlds or characters clears transient intent. Ordinary balances survive death, rest, retreat and reload. Pilgrimage bouts isolate the saved record. Migrate a valid legacy assisted remainder once in its own Circle and discard old combat bonus preferences. Retain private drafts from obsolete combat prompts separately. The guided gull still uses its own five-action lesson. Awareness and enemy wounds remain temporary.

## Creature balance checks

Take stats from [combat profiles](../../src/creature_combat_profiles.js). Audit actual spawn identities, gear and all four builds with standing, dodge and escape cases.

## Balance checks for the integrated rules

Play time varies with route and SQL practice. A local trial compared seven builds on eight fixed seeds per policy. Character XP reached 93,000 at a median of 38.8 hours for efficient play and 68.8 hours for leisurely play at the same regular SQL standard. Faster answers reduced the efficient median to 33.7 hours. Beginners with frequent failed queries still had a median level of 35 at the 100-hour stop. Keep that group in follow-up measurements.

| Efficient, regular SQL | Combat damage per second | Deaths per campaign | Gold kept per hour |
| --- | ---: | ---: | ---: |
| Sword and plate | 31.1 | 8 | 2,126 |
| Staff and robe | 39.8 | 90.5 | 2,424 |
| Fencing and stealth | 44.1 | 38.5 | 2,319 |

The damage column measures fighting time. Including time to prepare a rear approach brings fencing and stealth to 29.4. Gold is the ending balance per elapsed hour with operating expenses and modeled losses. Large discretionary purchases and specialist settlements have [separate checks](economy.md). The 280 campaigns used the game controllers, synthetic accounts, modeled field routes and sampled answers. They are distinct from live browser journeys. Of 13,536 recorded high-Circle carrier victories, 36 produced a rare technique scroll. These routes often completed monastery training before encountering a potential early discovery.

In separate three-opponent Grand tests, no level 38 entry won in 336 trials with both limits active. At 50, 328 of 336 won. Those are controlled opponents and loadouts. Recheck the entire bracket, options to rest, SQL failures, a second attacker and blocked movement after changes to timing or recovery.

## Traveler combat

A traveler projectile belongs to the current hunt. Retire a shot when its hunt no longer owns it, including after death or restore. A resolved player action stores its quality for defense practice. Recovery checks for a pursuer only while a nonzero quality is pending. The next enemy damage calculation uses this value as a fallback and clears it. Losing the last pursuer also clears it.

A traveler keeps the weapon, outfit and training determined by their identity. A new life restores health and mana with that same build. Trips, victories, purchases and scrolls never raise a skill. [TravelerTactics](../../src/combat/traveler_tactics.js) checks the learned list, required skills, equipment, burden, resources and recovery. A basic move remains available subject to its costs. The number beside each specialty is its minimum primary skill.

| Visible weapon | Basic | Eligible specialties |
| --- | --- | --- |
| Sword | Swing | Cross Cut 45, Pommel Strike 80, Final Stroke 100 |
| Axe | Chop | Split 45, Fell 95 |
| Hammer | Strike | Knock 45, Set Guard 80 |
| Book or crystal staff | Spark | Flame Touch and Frost Dart 45, Mend and Fireball 60, Ward and Ice Lance 70 |
| Rapier or bow | Fencing or archery basic | Test fighters only, Stop Thrust or Pinning Shot |

A stable specialty limits which advanced spells each caster learns. Other techniques stay outside the assignment list. In particular, a move needing a second lawful target cannot be substituted for a single strike. See [eligibility and negative cases](../../qa/rules/traveler-tactics.test.cjs).

Travelers judge danger from visible opponents, injuries, equipment and nearby help. A caster can lead a moving target, wait for an opening or spend mana on protection. Committing faces the opponent and spends resources. Release and impact recheck the target, contact and sight. One power roll and a separate hit check govern the strike. Interruption removes that cast's cue. A miss keeps its cost. Watching leaves the player's controls available.

An arriving observer sees the remaining cast or flight without replaying its start. If a player's attack loses its original human incident before release or impact, it cannot hit. A primary strike uses its existing armor and exposure calculation once, then consumes applicable traveler protection. A cached target follows wounds and healing from the traveler's own turn. A pending lethal outcome remains with the player settlement until it commits or rolls back.

[Human encounters](../../src/scene_traveler_encounters.js) keep one record when the party comes into view, moves away or returns. Actors appear together inside the existing 20-tile range and stay until outside 28. A long stalemate ends after committed actions resolve. The [hunt path](../../src/scene_traveler_hunts.js) shares traveler tactics and uses creature windups, shots and exclusive claims. See [claims](../world/dungeons.md), [criminal law](law.md) and [save boundaries](saves.md).

## Decision log

- 2027-01-01. Match the training cross-reference to the Monastery name. Combat eligibility rules are unchanged.

- 2027-01-01. Keep a repeating attack through SQL errors. Allow one repair and award bounded combat power for specific readable mistakes. Hold merged kill XP for four seconds.

- 2027-01-01. Planned for integration. Display remaining guided actions on the live target without spending ordinary allowances.

- 2026-12-31. Retire orphaned shots and skip the defense practice pursuit scan when no quality is pending.

- 2026-12-31. Use fixed traveler training and one timed action path for visible and distant opponents.

- 2026-12-31. Center Force Wave on the mage, keep one damage target and stagger nearby ordinary monsters. Align painted actions and recorded contacts with the live controller.

- 2026-12-31. Use a dedicated Snoop shortcut to inspect travelers. Keep the opening risk, Shadows page requirement and separate lift intact.

- 2026-12-30. Keep field swap recovery in force after safe equipment changes in the Bag. Verify that a pursuit, an active question or a stale save still blocks the corresponding action.
- 2026-12-30. Retain the level schedule and balance regional difficulty, armor risk, fixed rewards and official attack allowances together.

- 2026-12-30. Unify commitment, movement, flight and recovery across 90 actions. Use stable creature lives for the ambush bonus and species keys for reactions. Verify [controller scenarios](../../qa/rules/boost.test.cjs) and [weapon migration, timing and geometry](../../qa/rules/field-abilities.test.cjs). The local [combat-cast-retrieve journey](../../qa/journey/boost.cjs) selects a Wharf Rat, submits SQL for Fireball, changes hands in the fixture and taps Axe Hurl. Its high-health target reserves a step at zero speed. Bounded rolls isolate retrieval and action costs from miss chance.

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

- 2026-12-27. Review paused choices, graded actions and enemy timing together. Keep monastery eligibility with training and item loss with recovery. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
