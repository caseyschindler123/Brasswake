# Brasswake: gameplay reference

This guide covers the current rules, progression and player controls. See the [story bible](STORY_BIBLE.md) for continuity, [writing rules](04_WRITING_STYLE.md) for player-facing copy and [release history](RELEASE_HISTORY.md) for verified builds and limitations.

[Seasons and livelihoods](#seasons-and-livelihoods) · [Characters](#2-accounts-and-characters) · [World](#3-world) · [Dungeons](#dungeons) · [Skills](#4-characters-skills-and-paths) · [Combat](#5-combat-and-covert-work) · [Housing](#10-houses) · [Farming](#household-farming-foraging-and-taming) · [Boat intro](#boat-intro) · [Planned work](#13-planned-not-built) · [Decision log](#decision-log)

Start with the relevant action below. Its guide owns the rule, exceptions, source links and checks. Use the [topic index](README.md#current-game-references) for a compact table.

## 1. Premise and goals

- **The game in one line:** a single-player, top-down fantasy RPG in the spirit of Ultima Online, where SQL powers combat, skilled work and lessons. As the household masters a Circle, more ordinary actions can resolve automatically. It teaches SQL from zero to window functions and writes. The game is the motivation; the queries are the work.
- **Design goals Casey has set:**
  - Preserve the long climb to Grandmaster, the value of earned gold and housing, and the risk of losing carried gear.
  - Optional side content is welcome. The main story stays focused.
  - Phone play supports portrait and landscape touch controls.
- **Story.**
  - Tamsin rescues you aboard the Marigold. On the Pilgrimage you can earn seven marks and compete for the title at Aldermoot.
  - A household can explore the dungeons in any order. Shared discoveries and optional work never determine eligibility for the title.
  - On arrival, [walk with Tamsin](story/arrival.md#walking-ashore-with-tamsin) or go directly to the monastery. Your [blessed starter weapon](systems/inventory.md#6-death) stays safe in the Bag and when equipped.
  - Odalys Brine teaches you the First Circle.
  - Tamsin introduces the ship’s tools and the first query on the crossing.
  - Sorrel Ashby competes on the same circuit.

## Pilgrimage progression

[Marks, discoveries, dialogue and first strike](story/pilgrimage.md)

### Optional town work

[Local jobs and payment receipts](story/pilgrimage.md#optional-town-work)

### Opening conversations and lesson notes

[The crossing, deck tools and first query](story/arrival.md#opening-conversations-and-lesson-notes)

## Seasons and livelihoods

[Calendar, weather, sleep and seasonal changes](world/calendar.md)

See [wages and orders](systems/professions.md#orders-and-wages), [fishing](systems/fishing.md) and [combat actions](systems/combat.md#choosing-an-action).

## Character equipment · 19 December 2026 UTC

[Armor pace, motion and reach](world/movement.md#movement-and-reach)

**Field appearance.** While travelling on foot, your equipped weapon and shield ride on your back. A pursuer or a live fight brings them into use, even while you walk or run. Two-handed attacks can leave a shield on the back. [Field poses and exceptions](artwork/characters.md#field-equipment-and-actions)

## 2. Accounts and characters

[Worlds, household membership and character creation](systems/characters.md)

[Backup and restore](systems/saves.md#backups-and-restore)

### Developer Mode

[Temporary practice and editor examples](systems/characters.md#developer-mode)

### Deletion

[Character and world deletion](systems/saves.md#deletion)

## 3. World

Tallyport’s market square has a ship fountain. The Harbour Card Room opens south toward the evening court. The bank, inn and Exchange have moved. Walk into all four cliffside cottages in Blackwake and the cargo and work buildings at wilderness camps. The [settlement guide](world/settlements.md) covers the public services. Reach the larger tournament room upstairs in Aldermoot. You can get to the registration desk and all ten dealers even with every chair taken.

Follow the marked road bends between settlements. Cross larger streams on bridges or wade at a trail ford. Keep to the clear channel under a raised bridge or through an opening span when sailing. Follow the surface path out of town for seven regional dungeons. The [Sealed Stacks](DUNGEON_DESIGN.md#longer-dungeon-approaches) remain inside the capital.

New and returning characters share the revised [river bends and stream pockets](world/living-channels.md) and [24 island landings](world/living-islands.md). An existing world [upgrades automatically](systems/saves.md) when you enter the field. Keep your character, belongings and discoveries. A traveler displaced by a new channel resumes on dry ground. Follow a town fishing bank on the map and inspect the green water for [seasonal signs and rare catches](systems/living-fisheries.md).

[Regions, Circles and public buildings](world/settlements.md)

[Wildlife](world/wilderness.md) · [Water and boats](world/movement.md#water-and-boats) · [Regional sound](systems/audio.md)

### Cartography, manual movement and lived-in towns

[Travel, waypoints, ferries and horses](world/movement.md)

### Crime and bounties

[Watch, pursuit, warrants and rewards](systems/law.md)

### Dungeons

[Regional floors, seals, vaults and safe return](world/dungeons.md)

## 4. Characters, skills and paths

[Classes, points and level ceilings](systems/characters.md#4-characters-skills-and-paths)

### Attributes and resources

[Attributes, health, mana and stamina](systems/characters.md#attributes-and-resources)

## 5. Combat and covert work

[Combat actions, accuracy, resources and SQL power](systems/combat.md)

### Battle interface

[Battle controls and slots](systems/combat.md#battle-interface)

[Action queries and the keyboard](systems/menus.md#query-workspace)

### Hiding, Stealth and Stealing

[Concealment, detection and theft](systems/combat.md#hiding-stealth-and-stealing)

### Backstab and repeat approaches

[Approach, wounds and recovery](systems/combat.md#backstab-and-repeat-approaches)

## 6. Death

[Drop rules, insurance and personal remains](systems/inventory.md#6-death)

## 7. Rewards (the faucets)

[Rewards, loot rolls and trade](systems/economy.md)

[Opening a satchel](systems/inventory.md#loot-and-retrieval)

### Character appearance

[Body and hair choices](systems/characters.md#character-appearance)

## 8. Items

[Gear, comparisons, crafting and enchantment](systems/equipment.md)

[Bag, profession kits and bank](systems/inventory.md)

### Item weight

[Carrying limits, timed drops and older characters](systems/inventory.md#item-weight)

## 9. Spending (the sinks)

[Services, consumables and major purchases](systems/economy.md#9-spending-the-sinks)

### Riding horses

[Stable, ownership and mounted travel](world/movement.md#riding-horses)

## Town trade

The [regional catalog](systems/economy.md#buying-and-selling) keeps basic gear available at every forge. Inspect the item and compare its stats before buying. Public towns also offer featured gear, jewelry, a daily provision pack and a local Hint Key. Matching counters share the same limits.

## 10. Houses

[Buying and placing a home](systems/housing.md)

### Player furnishings

[Furnishing and recovering displayed goods](systems/housing.md#player-furnishings)

### Household farming, foraging and taming

[Farm wallet, growth, gathering and stalls](systems/professions.md#household-farming-foraging-and-taming)

### Household SQL mastery

[Independent practice, personal checks and household benefits](systems/sql-mastery.md)

**Northline pilot.** Learn at a monastery or open Ledger → Progress and choose a Circle. Practicing can improve several skills in one query. A filtered join can demonstrate both the join and the filter. The company reports are separate from your adventure.

**Progress.** The Actions column and work benefits belong to the household. Choose a learner in a Circle to see personal attempts, practice gaps and checks. The highlighted work rate includes any permanent award. At the monastery, guided answers can score a bout. Independent practice builds mastery.

**In combat**, tap Attack to repeat and tap the highlighted button again to stop. [Next SQL](systems/combat.md#choosing-an-action) counts offensive actions remaining against this Circle. At zero the next action opens a question. An independent answer deals normal damage. Assist lowers damage and eligible XP. The five refill sizes are 5, 10, 15, 60 and 120.

## 11. Monasteries

[Lessons, readiness, tournaments and eligibility](story/dojos.md)

## 12. Other systems

[Commands and SQL practice](systems/sql-mastery.md#practice-and-commands) · [Card room and exam study](systems/card-room.md) · [Music and effects](systems/audio.md)

[Birds and weather](systems/audio.md#birds-and-weather) change with local cover and the seasons. Daylight determines which birds can call. Rain sounds different under trees and near water.

### Rod equipment and casting range

[Weapon slot and safe casting](systems/fishing.md)

### Fishing schools and trophy catches

[Schools and catches](systems/fishing.md#fishing-schools-and-trophy-catches)

### Professional work

[Workshops, contracts and wages](systems/professions.md#professional-work)

### Journal task tracking

[Track, untrack and return to an objective](systems/menus.md#journal-task-tracking)

## Landscape play and character menus

[Screen layout, orientation and input](systems/menus.md#landscape-play-and-character-menus)

## Boat intro

[The Marigold and arrival ashore](story/arrival.md#boat-intro)

## Reid’s outdoor lessons

[Reid’s earlier teaching route](story/arrival.md#reids-outdoor-lessons)

## World expansion play changes

[Expanded instructions and task controls](systems/menus.md#query-workspace)

[Teaching garden](story/arrival.md#reids-outdoor-lessons)

## Automatic first-day conversations

[Current and earlier first-day triggers](story/arrival.md#automatic-first-day-conversations)

### Earlier first-day routes

[Compatibility checkpoints and acknowledgements](story/arrival.md#earlier-first-day-routes)

## Shared menus and field changes

[Cast timing and charter terms](systems/fishing.md#timing-and-outcomes)

[Waypoints](world/movement.md#maps-and-waypoints) · [Field taps](systems/professions.md#household-farming-foraging-and-taming)

## Universal menus and navigation

[Menu stack, keyboard, touch and journal](systems/menus.md)

## 13. Planned, not built

- Duel opponent speed needs playtest tuning.
- Mining, lumberjacking, cooking, scouting, poisoning, mace fighting, wrestling and bard disciplines remain deferred.
- Additional idle creature calls remain planned.

## Preparing for a fight

Use [Bag and Character](systems/menus.md#quickbar-and-abilities) to set eight shortcuts. The weapon or active casting book determines the attack. [Combat and covert work](systems/combat.md) explains spell windups, stealth and shared recovery. [Official bouts](story/dojos.md#official-bout-limits) have separate time and attack allowances.

Use the painted shortcuts to check recovery or change the loadout. Tap the time and weather for the [calendar](world/calendar.md). If monsters surround you, cast Force Wave at one in reach to push nearby ordinary monsters back and open an escape route.

A creature variant keeps its base XP at every character level. After a hunt, compare [specialist offers](systems/economy.md) or buy [display kits](systems/housing.md#weapon-racks-and-armor-stands) for the home. A fitted item leaves your Bag until you take it down.

## Decision log

- 2027-01-02. Open the camp and cove interiors, move the harbour market and add longer approaches to the regional descents.

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2027-01-01. Bring revised inland waters, island landings and fishing grounds to existing worlds during ordinary play.

- 2026-12-31. Keep terrain selection with the household and connect fishing hints to water players can reach.

- 2026-12-31. Connect field shortcuts, the calendar and Force Wave to their play guides.

- 2026-12-30. Connect equipment, field actions, official bouts, specialist trade and reusable displays in the gameplay overview.

- 2026-12-29. Confirm the released travel and combat poses for equipped weapons and shields.

- 2026-12-29. Recorded the planned distinction between travel carry and combat carry. Equipment bonuses, movement cost and reach stay the same.

- 2026-12-29. Show the household’s effective work rate and distinguish the selected learner’s practice from bout points and character training.

- 2026-12-28. Planned for Northline. Connect lessons, independent business practice and battle frequency through the same Circle evidence.

- 2026-12-27. Make the walk and glove purchase optional. Keep the first weapon available after defeat.
- 2026-12-27. Plan permanent forge basics and daily stock through the existing merchant controls.

- 2026-12-27. Describe the seasonal birds and weather players can hear in the field.

- 2026-12-27. Keep each current rule in its linked topic guide. Preserve [earlier gameplay decisions](reference/gameplay-decisions.md) as dated evidence.
