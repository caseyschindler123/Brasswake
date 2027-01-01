# Characters and progression

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#characters-and-progression) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Choose a world before creating or loading a character. A supporting character can contribute to household discoveries without inheriting the main character’s story. See [saves](saves.md) for deletion and restore, [monasteries](../story/dojos.md) for training.

**Code**  [character_worlds.js](../../src/character_worlds.js) · [character_levels.js](../../src/character_levels.js) · [advancement_rewards.js](../../src/advancement_rewards.js) · [advancement_orders.js](../../src/advancement_orders.js) · [character_profiles.js](../../src/character_profiles.js)

**Checks**  [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [household.cjs](../../qa/journey/household.cjs) · [arrival.cjs](../../qa/journey/arrival.cjs)

## World and character selection

- **Three independent worlds**, each with five slots (`CharacterWorlds.count=3`, `NSLOT=5`): one story main and four supporting characters, fifteen total. They use the same geography with separate stories, households and progress. The first character in each world is its main; supporting slots require an existing main. Deleting a main allows the next new character to carry that world's story; existing supporters remain supporting.
- **Main character only.** The official draw, marks, title, personal writings under Quests, private conversations and personal objectives belong to the entrant.
- **Supporting characters.** Enter ashore, explore, practice, watch bouts and meet people as visitors. They contribute household findings without inheriting the entrant’s conversations or competition record.
- **Shared within each world:** houses, chests, household gold and gear, the named-rare codex, learned commands, the installed Grand Atlas and shared first-time exercise awards. The teaching system also shares introduced techniques and readiness within each world.
- **Per character:** RPG level, XP, skill and attribute investments, gear, bag, bank, learned abilities and eight flexible shortcuts for actions, skills, items and weapons alongside fixed Attack and Recover, crafting/covert pages, purse, dailies, errands, rumors, exploration and business discovery. Combat Techniques and banks stay with their character. SQL learning history is shared within the world.
- **Selection and creation.** Pick a world and an empty slot. Enter a name and choose a class, then choose body, skin tone, hair style and hair color. Hairstyle labels stay the same when skin tone changes. On a phone, the name field follows the visible panel while typing with the native keyboard. Turn the character or play the walk in the preview. Back returns to the name and class, and Begin saves the character and prepares the scene. The main begins with the Marigold rescue and a supporting character arrives ashore in Tallyport. During rescue, open Character menu for save controls or Return to characters. Ashore, use Skills and Return to characters. World changes retire active scene entities and pending actions.

### Character appearance

Creation offers three cuts per body, including Shaggy for men and Low braid for women, seven hair colors, and Standard, Dark and Light skin tones. The default remains shoulder-length for men and ponytail for women. Existing saves retain equipment, clothing dyes and hair color. The numeric skin from earlier saves selects the matching preset, with the untouched source complexion as Standard.

**First weapon.** Main and additional characters each receive one [blessed starter weapon](inventory.md#6-death). Warriors choose swords, axes, maces or archery, Thieves start with fencing, Mages with magery and Crafters with swords.

**Warrior training.** Choose Sword, Axe, Mace or Bow under Starting weapon on the appearance screen. All four start with 40 points in the selected weapon and 30 Healing. Sword remains the default. This choice applies only to new Warriors. The [Weaponsmith](economy.md#buying-and-selling) offers a permanent 20-gold Ash short bow for anyone learning later.

## 4. Characters, skills and paths

**Spend points.** A green plus on the level button signals unspent points. The Skills and Attributes tabs show separate available counts. Expand or collapse each skill group independently. Pressing + previews the new rank and shows a small green +N alongside the name. Use − or Reset to undo. Review and confirm to spend.

See [character appearance](../systems/characters.md#character-appearance) for the full selection. The full painted figure keeps its hairstyle throughout movement, actions, portraits and the Bag paper doll. Change worn headwear and clothing through equipment slots in the Bag. The painted system has 24-sample distance-paced walks and runs, seated poses and illustrated weapon, casting, block, hit and fall actions in all eight directions. Actor silhouettes retain the softened subpixel edge and ground shadow.

New Character starts with a name field and one text option for each class. Next opens the appearance controls and live preview. New main and supporting characters use the standard build. Back keeps the current choices, and Begin creates the character in the chosen slot. The main character gives Tamsin their chosen name in dialogue. Older ship checkpoints with a pending name still show the name field.

- **Paths:** Each path starts with invested skills, a weapon where applicable, a basic attack or Spark, and crafting or covert notes as listed. Monastery teaching unlocks combat Techniques. The character starts with no special Technique equipped.

| Path | Starting skills | Weapon | Legacy notes / basic access |
|---|---|---|---|
| Warrior | swords, axes, maces or archery 40, healing 30 | sword, axe, mace or bow | a1 |
| Thief | fencing 30, stealing 25, hiding 15 | rapier | a1, h1 |
| Crafter | smith 40, carpentry 30 | sword | a1, c1 |
| Mage | magery 40, alchemy 30 | spell | s1 |

- **Character development.** A new character starts at level 1 with 70 skill points and 120 attribute points already allocated by its starting path. The initial level cap is 50. Defeating an eligible enemy, completing eligible professional work and earning a first-time story milestone award RPG XP. Spend the points earned from levels on any eligible skill or attribute. Using a skill leaves its rank unchanged until you invest or reclaim points. Correct SQL followed by failed work can still contribute to the household’s SQL record.
- **Budgets.** Level 50 grants 490 ordinary skill points and 225 attribute points at 93,000 cumulative XP. Level 70 grants 570 and 245 at 235,500 XP. An unused allocation stays available. Individual skill and attribute ceilings also rise with level.
- **Attributes.** Strength, Dexterity and Intelligence share the top row. Level and retraining shows experience, corrections, scrolls and remaining charges. Activity and equipment statistics follow below.
- **Skills view.** Bind a skill by tapping or dragging its icon beside the name. Collapsing a group keeps its header in place even near the end of the scroll. Use retraining points appears only with a starting correction or remaining skill charges. Shadows pages still qualify their actions. Thievery now shows the assignable skill tiles. The highest circle wins, with a rare page preferred in a tie. The 26 skills appear under Combat, Magic, Crafting & Gathering, and Thievery, in that order. Under Thievery, invest in [Snooping](combat.md#hiding-stealth-and-stealing) to inspect a traveler’s backpack and in Stealing to take a chosen item. Characters with no Snooping investment start at zero. They can try the action with a Shadows page. Existing points, starting paths and retraining costs stay the same.
- **Weapon review.** Open Transfer Swordsmanship points under Attributes → Level and retraining. An existing hero with a qualifying axe or mace in inventory, personal bank or remains and invested Swordsmanship keeps the old weapon handling pending review. The one-time review can keep Swordsmanship or redirect some of the original points into the represented disciplines. No extra points are created. Confirming checks individual ceilings, existing investments and Power Scrolls again, increments the progression revision and preserves the creation correction and retraining charges. New heroes start with separate skills. See [weapon variants](equipment.md).
- **Spending and retraining.** Choose Skills or Attributes in Character, or tap the level badge to preview and confirm whole-point changes. A new character has a ten-skill-point correction. A retraining scroll reclaims up to ten skill points or two attribute points into the corresponding pool. A partially used scroll keeps its mode and remaining charges with that character. A save that leaves progression unchanged keeps a point-only review valid. If you spend points elsewhere, review the change again. Using an unbound scroll requires that same scroll in your bag at confirmation.
- **First earned level.** The level badge gives one slow pulse once it is available to the character, with a steady outline for reduced motion. Character development shows how to choose where to invest and confirm the points until the first investment is saved. The player can keep playing and spend them later.
- **Titles:** Neophyte 30, Novice 40, Apprentice 50, Journeyman 60, Expert 70, Adept 80, Master 90, Grandmaster 100, then Grandmaster+ 110, Elder 115, Legendary 120.
- **Combat and power.** Each of the 245 ranked variants awards a fixed XP base before assistance and earned bonuses. A Wharf Rat gives 6 and an ordinary outdoor Tome Golem gives 74. An elite Tome Golem gives 100. Creature and dungeon depth select the row. Unlisted encounters use their danger rating. XP stops at the current character cap. Skill investment, equipment and learned Techniques determine which actions a character can use. Check the rank on each ability. For example, Cross Cut requires Swordsmanship 45.
- **Advancement items.** Combined Skill-Cap Tomes add ten spendable skill points when the full ten fit within the 700-point budget. Sequential Level-Cap Tomes unlock levels 55, 60, 65 and 70. Every skill, including Farming, Foraging and Taming, can reach 120. Use Power Scrolls in order at 105, 110, 115 and 120. Above level 50, each level lets you spend points on one more rank per skill within the unlocked ceiling.
- **SQL learning.** The household Ledger tracks introductions, independent attempts and readiness across the professions. A warrior and a crafter in the same world contribute to the same learning record while keeping their own RPG levels and allocations.

- Keep the first level-up prompt pending while a menu is open so players can see it when they return to the world.

- **Character advancement.** `CharacterLevels` owns each character’s progression state, investments, cap unlocks and retraining. `AdvancementRewards` supplies XP for eligible settled kills, professional work and first-time story milestones. `game.js` binds reward identity to the qualifying outcome and commits allocations through Character development. Whole-point allocation or reclaim changes ranks. SQL assessment and readiness remain world-owned. Legacy gain helpers and old balance fixtures serve historical comparison.

### Attributes and resources

Allocate STR, DEX and INT in whole points. Each has a floor of 10 and a level-dependent ceiling up to 100. Reducing an attribute clamps current resources at their new maxima. Raising a maximum leaves recovery to the normal gameplay action.

| Path | STR | DEX | INT |
|---|---|---|---|
| Warrior | 60 | 35 | 25 |
| Thief | 35 | 60 | 25 |
| Crafter | 45 | 40 | 35 |
| Mage | 25 | 35 | 60 |

- Maximum health: `50 + round(STR/2)`; maximum mana `round(INT)`; maximum stamina `round(DEX)`.
- Physical power scalar: `.9 + STR×.002 + Tactics×.002 + Anatomy×.0008`.
- Spell power scalar: `.9 + INT×.0015 + Evaluating Intelligence×.0025`.
- Spells use catalog mana costs with bounded Focus equipment savings. A prepared spell scroll funds one committed spell when selected or mana is insufficient. Opening/cancelling costs neither.
- Stamina recovers 3 per active second on land, including movement. Swimming suspends that gain. Walking spends no stamina. Passive mana regeneration is `(.6 + .02 × Meditation) × (1 − .98 × armor burden)` per active second on land. Countercast, Mana Siphon and certain relics can return mana during [combat](combat.md#recovery-damage-and-supplies).
- Recover restores up to `round(8 + Meditation×.2 + INT×.08)` base mana and 12 stamina. The first two regions double the mana return outside combat and pursuit. Dragon’s Eye can increase it further. Multiply the mana return by `1 − .88 × armor burden` before the final rounding. Gains stop at the resource maximum. SQL, menus and background time pause active recovery. House sleep restores all resources.

### Developer Mode

Open **Developer Mode** from the character list to try an activity with a temporary character. The preset can set up a battle build and opponent, place you near fishable water or take you to a real workshop, lesson, job or dungeon. Use the activity’s usual controls to open and run its SQL. The riverboat starts in current, with an optional nearly full hold. Drop the anchor to stay in place and cast when a natural ripple appears.

**Fill correct**, **Fill partial** and **Fill incorrect** write examples into the editor. The shared SQL workspace keeps these options alongside the keyboard controls and puts table previews in the scrollable Tables pane. Run the query to see the activity’s grade and outcome. Exercises that grade only correct and incorrect offer those two choices. The open Ledger sandbox offers example SQL to edit. Retry recreates the selected setup, and changing activities or returning to the character list discards the temporary progress.

The describes disposable practice documents. The package uses the ordinary save and cloud paths for normal gameplay. Practice selects memory before audio and account startup and uses the installed worker’s existing index and pinned assets.

## Practice isolation and level data

[PracticeBoot](../../src/core/practice_boot.js) selects memory before account startup even for invalid practice URLs. Duplicate parameters, fragments and unknown activities or choices return to the picker. Clear memory on pagehide and reload a restored history document. Check that a normal tab can keep saving during practice.

The [level schedule](../../src/character_levels.js) owns cumulative XP, point budgets and skill and stat ceilings.

## Decision log

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2026-12-31. Show STR, DEX and INT with the same stage, undo, review and confirm behavior as Skills. Leave controls disabled at the cap or without points.

- 2026-12-31. Keep attribute values together. Show available corrections on Skills and preserve the one-time weapon transfer under Level and retraining. Keep ability training sources on individual cards.

- 2026-12-30. Separate Axe Fighting and Mace Fighting with point-neutral review, matching starter and recovery receipts and [shared armor burden](combat.md#action-costs-and-timers).

- 2026-12-29. Distinguish passive recovery on land from Recover, safe-region bonuses and conditional combat mana returns.

- 2026-12-27. Remember the discipline and exact item granted to every new character.
- 2026-12-27. Plan permanent basic weapons for characters learning a second combat skill.

- 2026-12-27. Keep the practice startup boundary and current level schedule discoverable.

- 2026-12-27. Separate Snooping from Stealing so players can train discovery and lifting independently. Older saves keep every invested point. See the [rank and inventory checks](../../qa/rules/snooping.test.cjs).

- 2026-12-27. Keep creation, starting weapons and character progression together so the class table includes both Warrior options. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
