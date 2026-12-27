# Dungeon play and recovery

[All topics](../README.md#current-game-references) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Keep expedition progress separate from the surface return. A rebuilt floor may need a new safe landing while keeping its rewards and shortcuts. [Dungeon Design](../DUNGEON_DESIGN.md) owns construction and [inventory](../systems/inventory.md#6-death) owns recovery after defeat.

**Code**  [dungeon_play.js](../../src/world/dungeon_play.js) · [dungeon_progress.js](../../src/dungeon_progress.js) · [dungeon_diagonal.js](../../src/dungeon_diagonal.js) · [dungeon_expeditions.js](../../src/dungeon_expeditions.js)

**Checks**  [world.test.cjs](../../qa/rules/world.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [index.cjs](../../qa/continuity/index.cjs)

### Dungeons

The first ordinary floor of the Bilge Vaults protects people from human attacks and theft. Monsters remain dangerous. The Red Widow explains the protection on the first eligible visit. In the [conversation update](../plans/2026-12-26-murderer-conversations.md), she approaches in her Death Robe and speaks one passage at a time. You can close the conversation and speak to her again. Finish or skip the introduction to send her on her way. The first descent to Floor 2 carries its own warning.

Each ordinary regional floor has a note. The fourth-floor note stays sealed until you open the vault. You can then read it on the same visit. When several entry options are available, the entrance menu still mentions a travel note guarded by the keeper. The [current floor layout](../DUNGEON_DESIGN.md#expanded-floors-and-deep-hunts) omits that pedestal.

The eight regional dungeons each have four floors with a distinct roster on each floor. The [sealed arch](../story/pilgrimage.md) only shows the seal. Tap or dismiss it to stay where you are. Discoveries never open a passage. Earlier levels support campaign encounters and the deepest floors support Grandmaster hunts in every region. The [measured dungeon redesign](../DUNGEON_DESIGN.md) uses diagonal views, visible landmarks, physical cover and short routes between areas. The game keeps the guided Bilge starter cellar and optional dungeon practice forms. Physical wayfinding cues appear before the exercise.

| Dungeon | Floors |
|---|---|
| Bilge Vaults | Rope Cellars; Flooded Stores; Drowned Court; Keel Graveyard |
| Sunken Sluice | Gatehouse; Reed Channels; Root Reservoir; Black Weir |
| Old Barrows | Outer Tombs; Kings’ Passage; Burial Court; Ossuary |
| Tanglewarren | Rootways; Silk Galleries; Wyrm Hollow; Taproot Chasm |
| Slagdeep | Cooling Works; Foundry; Ventworks; Crucible |
| Crystal Vaults | Shard Caves; Resonant Galleries; Mirror Wells; Crystal Heart |
| Ice Halls | Lower Galleries; Frozen Cistern; Wind Passages; Winter Court |
| Sealed Stacks | Closed Reading Rooms; Record Stores; Restricted Wing; Old Archive |

## Entrances, keepers and rewards

- **Exploration:** floors have loops, optional branches, readable discoveries, hidden caches and controls that open shortcuts. Controls and secret-door props can be investigated nearby; their gates always have dry bypasses. Water, lava and hazardous crossings are blocked except for their walkable bridges. They do not inflict unavoidable damage. New textures and props distinguish flooded cellars, sluices, barrows, root tunnels, foundries, crystal caves, ice halls and archive rooms.
- **Navigation.** Cross the marked doorway or stair threshold to reach its reciprocal landing. A clear crossing preserves side-to-side position and lets you turn back immediately. Ascents lead into dark openings above their upper landings. Between floors, one stair caption shows the destination floor and combat Circle, plus a mastery recommendation where applicable. The HUD labels the current floor and chamber clear of nearby actor names. The rotated, top-down map reveals nearby terrain as you walk and marks surveyed destinations, floor names and seals. A waypoint follows surveyed passages on its own floor and avoids unrequested crossings. Nearby taps use the shared unobstructed reach check.
- **Inhabitants.** Each floor starts with three ordinary species. Expanded hunting floors add species in separate approaches and pockets. A creature’s SQL Circle determines the question pool. Species, variants and deeper floors can differ in encounter difficulty, danger and attacks. Kill XP uses the danger of the actual encounter. Ordinary creatures return after five minutes. Seal bearers and bosses need fifteen minutes.
- **Dungeon combat.** Creatures use the same movement, sight, pursuit, attack timing and SQL pause as on the surface. The eight deep bosses show their wind-up through pose or effects. The painted Guard, Ashwing and other registered creatures show attack preparation and release through their directional motion. Walls and closed solid gates stop sight and shots. Water and hazardous ground can stop feet while allowing fire across them. [Creature animation](../CREATURE_ANIMATION.md)
- **Keepers and vaults.** Main and supporting characters can explore independently. The keeper floors from Tallyport through Aldermoot are 1, 1, 2, 2, 3, 3, 3 and 4. The first three floors each offer one seal. A keeper on one of those floors also holds that seal. Three seals and the deep boss open the final vault. The Clockwork Archivist fills both boss roles in Aldermoot and pays a single defeat reward. The seals, deep boss credit for the chest and reward claims reset on the device’s local date. The household earns its [trophy](../../src/pilgrimage_expeditions.js) on the first deep boss defeat even if the winner still needs seals. Neither the trophy nor the vault is required for tournament entry. At the entrance, a character can choose a shortcut to a deeper floor they have already reached.
- **Mastery.** The Borrower’s Wraith waits off the main route on Sealed Stacks Floor IV. Its optional chamber is separate from the story and vault.
- **Persistence:** mapped passages, opened shortcuts, read notes, kill/respawn times, unexpired corpse contents, seals and reward claims save per character and dungeon. Compact discovery bits reduce exploration storage across the fifteen character slots; older discovery arrays are read and compacted automatically. Expired corpse records are removed while live loot remains. Reload and save-code import restore the floor and a safe position; leaving returns to the surface entrance. Dungeon deaths leave belongings at that surface entrance for the [personal recovery window](../systems/inventory.md#6-death). The transition to expanded layout revision 7 clears old floor discovery tiles, preserves reached floors and stable progress, and moves the returning character and any live enemy loot to the safe arrival of their respective floors. Current-layout saves retain safe fractional positions.
- **Starter-cellar practice.** The Bilge entrance offers **Practice in the starter cellar** when the character has completed the first-day stage, has the meeting with Tamsin recorded and has yet to claim the optional chest. Every combat action against that guardian uses the single-column or all-columns selection taught on the first day. Defeat the guardian to unlock the chest. Leaving before claiming it preserves the practice checkpoint. Characters on the historical late guide retain their cellar and chest step. Other dungeon encounters use their usual questions.

## Saved floors and retired entrances

- **Dungeon state:** `S.dungeon` is the active `{layout,r,f,x,y,back,tutorial}` expedition; `S.dungeons[r]` stores a version, local reward day, compact explored-tile bitsets per floor, opened gates, read notes, kill timestamps, unexpired corpse contents, daily floor seals, keeper unlock and claimed container ids. `DG` is an ephemeral game adapter for the current expedition. Scene receives plain progress data through HOST and never reads S. `save()` snapshots explored terrain/corpses and current position; reload/import/cloud replacement/slot selection restore a valid floor and safe coordinate.
- **Dungeon spatial revision.** [DungeonDiagonal.revisionFor](../../src/dungeon_diagonal.js) adds one to the base revision of 6 when all four expanded floors are registered. All eight regional dungeons qualify for revision 7. Read the regional revision through `Dungeons.revision(r)`. Keep world-grid coordinates for movement and use the measured diagonal plan for render geometry. Old tile fog clears at first load while visited floors, stable gates, notes, kills, seals and earned claims persist. An older expedition resumes on its own floor’s safe arrival landing. Unexpired enemy loot moves to the floor’s landing, including orphan corpse records on authored floors. Valid current saves retain fractional feet positions. Movement and sight/fire use separate masks. Water and hazard cells can stop feet while allowing sight and shots, and closed solid gates block both. `Dungeons.roomAt` uses actual chamber membership. [Measured dungeon design](../DUNGEON_DESIGN.md)
- **Paired openings.** Eight surface connections and 24 internal connections keep stable pair IDs. Endpoints share measured apertures, crossing lines, reciprocal landings and validated clearance for the actor’s full radius. Dungeon waypoints stay on their current floor and avoid stair activation bands. Render foreground rims low enough to reveal traversable descents.

**Sealed arch.** [The scope correction](../plans/pilgrimage/EXPEDITIONS.md#december-23-scope-correction--controlling-decision) retires the internal expedition. `showPilgrimageSeal` pauses the surface and checks ownership before resuming on dismissal. [DungeonPlay](../../src/world/dungeon_play.js) blocks entry and discards a retired room reference on restore. Preserve the saved surface position and household discoveries.

## Decision log

- 2026-12-27. Use the shared recovery rules for the death timer and the expedition record for floor and return coordinates. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
