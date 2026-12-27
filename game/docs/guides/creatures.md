# Add a creature

[All guides](README.md) · [Wildlife](../world/wilderness.md) · [Combat](../systems/combat.md) · [Taming](../systems/professions.md#stalls-and-taming) · [Creature animation](../CREATURE_ANIMATION.md)

## Choose a starting point

- **Roaming wildlife.** Add a row in [WildernessSpecies](../../src/wilderness_species.js). Choose an unused canonical ID, region digits with home first, ground tags, rarity tier, taming gate, food, group, temperament and measured size. Alias only true synonyms. [Quests](../../src/quests.js) fills missing `MONSTERS` names and descriptions. [Farm](../../src/farm.js) adds eligible wild offers as non-enumerable entries so farm rolls stay stable.
- **Dungeon or scripted opponent.** Trace a matching [dungeon](../world/dungeons.md) species through [Dungeons](../../src/dungeons.js), its encounter placement, [movement](../../src/world/dungeon_movement.js), [attack selection](../../src/combat/creature_attacks.js) and [loot](../../src/combat/creature_loot.js). Keep the SQL template, species and saved spawn slot separate. An outdoor counterpart needs its own eligibility checks. A natural Ashwing Dragon cannot inherit the dungeon dragon's fire attack or hunting rewards.
- **New motion.** Choose the existing native, illustrated or wilderness pipeline in [Creature animation](../CREATURE_ANIMATION.md). Follow [asset preparation](assets.md) for approved inputs. Preserve the ground pivot, adult scale, bearings, movement phases and attack contact. Use the packer to update generated coordinates.

## Worked example

Follow the Plains Bison from [Living Wilderness](../RELEASE_HISTORY.md#living-wilderness). Adapt this existing row inside the species catalog. Replace the ID before adding a row.

```js
add('bison', 'Plains Bison', 3, 'open', 2, 60, 'clover', 'herd',
  [6, 16], 'defensive', 1.1, 'On open grassland, watch for dust behind the herd.',
  { length: 1.7, roam: [70, 180], reason: 'A bull may charge when you approach a calf.' })
```

1. [Population](../../src/creatures/wilderness_population.js) fits open ground in region 3. Tier 2 sets selection weight. Gate 60 and clover govern taming. Check the [site survey](../../src/scene_wilderness_sites.js) for missing homes. A herd shares a daily activity draw. Each member keeps its own life key.
2. `behavior` explicitly includes bison in `circle`. A different protective, defensive species normally gets `defend`. [Group AI](../../src/creatures/wilderness_groups.js) needs young and a free adult for protection. [The scene](../../src/scene_wilderness.js) checks occupancy and terrain before taking a proposed step.
3. `Dungeons.combatProfile` sees `inst.tpl='bison'` and `inst.wilderness=true`. At 1.1 high and 1.7 long it qualifies as large. It can fight without hunting the player. In region 3, [the wild profile](../../src/creature_combat_profiles.js) gives Circle 3, 100 HP, 21–32 damage and a 1.05 second windup.
4. Assign `game` in `CreatureLoot` for meat and hide. An ordinary bison yields one hide and one or two meat. The wilderness filter excludes carried gold, gear and scrolls. Check the [packed motion entry](../../src/artwildernessmotion.js) and [scene lookup](../../src/scene_a.js) alongside the separate [field study](../../src/field_guide_art.js).

## Template

```text
[ ] add(<id>, <name>, <region digits>, <ground tags>, <tier>, <gate>, <food>, <social>, [min,max], <temperament>, <height>, <habitat text>, <options>)
[ ] Identity <canonical + aliases> | sprite <id> | journal <study> | encounter <natural/site/scripted> | SQL <template>
[ ] Home <region + legal terrain> | schedule <activity/condition> | member <slot + life key> | respawn <trigger>
[ ] Group <mode, roam, young> | approach <reaction> | obstacle <refused step> | retreat <return point>
[ ] Combat <hostile or defensive or passive> | Circle <n> | HP <n> | damage <range> | notice/windup/interval <values>
[ ] Loot <profile + amounts> | prohibited drops <list> | tame <food, gate, stable space> | protected refusal <case>
[ ] Motion <pipeline + pivot> | height/length <player units> | eight bearings <proof> | hit or release <frame + time>
[ ] Reload <member, pending offer, journal, corpse> | stale claim <refusal> | rules <case> | player journey <action + result>
```

## Verification

Extend [wildlife rules](../../qa/rules/wilderness.test.cjs) and [combat rules](../../qa/rules/wilderness-combat.test.cjs). Compare the natural and scripted versions after serialization. Force a valuable loot roll and prove the natural version cannot claim equipment. Check balance with [all four builds](../systems/combat.md#creature-balance-checks).

In [Living Wilderness](../../qa/journey/living-wilderness.cjs), approach, observe and open the journal. On separate lives, tame one and fight another. Confirm a stale offer cannot take a replacement. Reload and verify the same discovery and remaining corpse contents. Inspect turns, diagonal clearance, windup, contact and cold-load fallback on 390×720 WebKit and desktop. Record any device limits.

## Decision log

- 2026-12-27. Trace the Plains Bison through population, group defense, combat, drops and motion. Use the Ashwing Dragon to check separation from scripted encounters.
