# Dungeon play and recovery

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#dungeons-and-entrances) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Keep expedition progress separate from the surface return. A rebuilt floor may need a new safe landing while keeping its rewards and shortcuts. [Dungeon Design](../DUNGEON_DESIGN.md) owns construction and [inventory](../systems/inventory.md#6-death) owns recovery after defeat.

**Code**  [dungeon_play.js](../../src/world/dungeon_play.js) · [dungeon_progress.js](../../src/dungeon_progress.js) · [dungeon_diagonal.js](../../src/dungeon_diagonal.js) · [dungeon_expeditions.js](../../src/dungeon_expeditions.js)

**Checks**  [world.test.cjs](../../qa/rules/world.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [index.cjs](../../qa/continuity/index.cjs)

### Dungeons

The first ordinary floor of the Bilge Vaults protects people from human attacks and theft. Monsters remain dangerous. The Red Widow explains the protection on the first eligible visit. In the conversation update, she approaches in her Death Robe and speaks one passage at a time. You can close the conversation and speak to her again. Finish or skip the introduction to send her on her way. The first descent to Floor 2 carries its own warning.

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
- **Navigation.** Cross the marked doorway or stair threshold to reach its reciprocal landing. A clear crossing preserves side-to-side position and lets you turn back immediately. Ascents lead into dark openings above their upper landings. Between floors, one stair caption shows the destination floor and combat Circle, plus a mastery recommendation where applicable. The field keeps the arrival name and pursuit warning. Read the floor’s combat Circle on the map or stairs. The upper left no longer repeats the difficulty while you walk. The rotated, top-down map reveals nearby terrain as you walk and marks surveyed destinations, floor names and seals. A waypoint follows surveyed passages on its own floor and avoids unrequested crossings. Nearby taps use the shared unobstructed reach check.
- **Inhabitants.** Each floor starts with three ordinary species. Expanded hunting floors add species in separate approaches and pockets. A creature’s SQL Circle determines the question pool. Species, variants and deeper floors can differ in encounter difficulty, danger and attacks. Kill XP uses the danger of the actual encounter. Ordinary creatures return after five minutes. Seal bearers and bosses need fifteen minutes.
- **Adventurers.** A traveler’s disposition and permanent identity shape their pace and the way they search. Cautious travelers follow walls when they can and pause to look around at turns. Bolder hunters cross open floors and range farther while scouting. Each outing can favor a different approach and hunting site. A route preference only breaks a tie between equally promising steps. Travelers check the solid bases of dungeon fixtures even when planning offscreen. Skill limits, blocked steps, protected encounters, combat and the return trip keep their own rules. [Traveler movement](../../src/scene_adventurers.js)
- **Idle creatures.** Rats favor edges, crabs sidestep, guards pace a short beat, spiders wait, spirits drift and wolves prowl. Slow creatures and ambush hunters stay within one tile of home. More active species can use a second tile when clear of nearby packs, spawn sites, stairs and fixtures. They keep their original home for pursuit and return. The [movement rules](../../src/world/dungeon_movement.js) apply to ordinary hunting groups on all 32 floors. Guided encounters, keepers and bosses keep their existing behavior.
- **Dungeon combat.** Creatures use the same movement, sight, pursuit, attack timing and SQL pause as on the surface. The eight deep bosses show their wind-up through pose or effects. The painted Guard, Ashwing and other registered creatures show attack preparation and release through their directional motion. Walls and closed solid gates stop sight and shots. Water and hazardous ground can stop feet while allowing fire across them. [Creature animation](../CREATURE_ANIMATION.md)
- **Keepers and vaults.** Main and supporting characters can explore independently. The keeper floors from Tallyport through Aldermoot are 1, 1, 2, 2, 3, 3, 3 and 4. The first three floors each offer one seal. A keeper on one of those floors also holds that seal. Three seals and the deep boss open the final vault. The Clockwork Archivist fills both boss roles in Aldermoot and pays a single defeat reward. The seals, deep boss credit for the chest and reward claims reset on the device’s local date. The household earns its [trophy](../../src/pilgrimage_expeditions.js) on the first deep boss defeat even if the winner still needs seals. Neither the trophy nor the vault is required for tournament entry. At the entrance, a character can choose a shortcut to a deeper floor they have already reached.
- **Mastery.** The Borrower’s Wraith waits off the main route on Sealed Stacks Floor IV. Its optional chamber is separate from the story and vault.
- **Persistence:** mapped passages, opened shortcuts, read notes, kill/respawn times, unexpired corpse contents, seals and reward claims save per character and dungeon. Compact discovery bits reduce exploration storage across the fifteen character slots; older discovery arrays are read and compacted automatically. Expired corpse records are removed while live loot remains. Reload and save-code import restore the floor and a safe position; leaving returns to the surface entrance. Dungeon deaths leave belongings at that surface entrance for the [personal recovery window](../systems/inventory.md#6-death). The transition to expanded layout revision 7 clears old floor discovery tiles, preserves reached floors and stable progress, and moves the returning character and any live enemy loot to the safe arrival of their respective floors. Current-layout saves retain safe fractional positions.
- **Starter-cellar practice.** The Bilge entrance offers **Practice in the starter cellar** when the character has completed the first-day stage, has the meeting with Tamsin recorded and has yet to claim the optional chest. Every combat action against that guardian uses the single-column or all-columns selection taught on the first day. Defeat the guardian to unlock the chest. Leaving before claiming it preserves the practice checkpoint. Characters on the historical late guide retain their cellar and chest step. Other dungeon encounters use their usual questions.

## Watching an expedition

Travelers choose a hunting ground before departure. A Grandmaster usually heads straight through the stairways to Floor 4. A passing hunter leaves creatures on the way down alone. When the chosen destination has no suitable prey, lawful hunters can change floors, try a safer region or travel to a surface hunting ground. [Travel plans](../../src/scene_adventurers.js)

| Hunter | Planned hunting time in active minutes |
| --- | --- |
| Beginner | 15–25 |
| Intermediate | 20–35 |
| Advanced | 25–45 |
| Grandmaster | 30–60 |

The clock starts at the hunting ground. Hunters move between suitable sites, rest to recover health and mana, and take their earnings home. Serious injuries, a full bag or an epic or legendary find can end a hunt early. Matching supplies stack in groups of twelve. Equipment gets first choice of an open slot. Excess goods from a visible kill remain on the body.

An adventurer compares skill with the highest of encounter difficulty, creature rank and the local danger skill. A target can be up to 30 points easier. Depending on temperament a traveler risks an opponent two to eight points stronger. Hit chance and attack strength vary independently. A weak or failed strike costs its normal recovery. NPCs do not open SQL panels, pause combat or show SQL messages. [Combat and cargo](../../src/adventurers.js)

Each floor admits one active monster hunter per ten ordinary hostiles, rounded down with at least one place. Passing travelers do not occupy a hunting place. NPCs can start a fight only if at least 70% of the ordinary hostile population on the floor and in that district will remain free. Each surface hunting camp keeps at least half. Creatures selected by the player, ongoing fights, guided encounters, seals, keepers and bosses are reserved. These limits apply to NPCs. Players can keep hunting.

A remote hunter fights an individual simulated opponent over time. It can spend mana, take wounds, retreat or carry a kill home without consuming a live spawn or earning player credit. When the hunter comes into view, an eligible matching creature must be available to continue the fight. Losing a live claim ends that attempt without a second reward. Save the hunt time, site and delay until the next search. A distant group can prepare one new dungeon layout per roster update. [Hunt checks](../../qa/rules/traveler-hunts.test.cjs)

**Floor preparation.** When an exact unweighted anchor is clear, the compiler can use it directly. Fallbacks retain row order and score ties. Only known rectangular fixtures completely outside the swept foot bounds skip edge checks. Existing floor identities, room membership, spawn positions and collision geometry stay unchanged.

## Saved floors and retired entrances

- **Dungeon state:** `S.dungeon` is the active `{layout,r,f,x,y,back,tutorial}` expedition; `S.dungeons[r]` stores a version, local reward day, compact explored-tile bitsets per floor, opened gates, read notes, kill timestamps, unexpired corpse contents, daily floor seals, keeper unlock and claimed container ids. `DG` is an ephemeral game adapter for the current expedition. Scene receives plain progress data through HOST and never reads S. `save()` snapshots explored terrain/corpses and current position; reload/import/cloud replacement/slot selection restore a valid floor and safe coordinate.
- **Dungeon spatial revision.** [DungeonDiagonal.revisionFor](../../src/dungeon_diagonal.js) adds one to the base revision of 6 when all four expanded floors are registered. All eight regional dungeons qualify for revision 7. Read the regional revision through `Dungeons.revision(r)`. Keep world-grid coordinates for movement and use the measured diagonal plan for render geometry. Old tile fog clears at first load while visited floors, stable gates, notes, kills, seals and earned claims persist. An older expedition resumes on its own floor’s safe arrival landing. Unexpired enemy loot moves to the floor’s landing, including orphan corpse records on authored floors. Valid current saves retain fractional feet positions. Movement and sight/fire use separate masks. Water and hazard cells can stop feet while allowing sight and shots, and closed solid gates block both. `Dungeons.roomAt` uses actual chamber membership. [Measured dungeon design](../DUNGEON_DESIGN.md)
- **Paired openings.** Eight surface connections and 24 internal connections keep stable pair IDs. Endpoints share measured apertures, crossing lines, reciprocal landings and validated clearance for the actor’s full radius. Dungeon waypoints stay on their current floor and avoid stair activation bands. Render foreground rims low enough to reveal traversable descents.

**Sealed arch.** The [sealed arch decision](#sealed-arch-scope) retires the internal expedition. `showPilgrimageSeal` pauses the surface and checks ownership before resuming on dismissal. [DungeonPlay](../../src/world/dungeon_play.js) blocks entry and discards a retired room reference on restore. Preserve the saved surface position and household discoveries.

## Sealed arch scope

The 23 December decision supersedes the earlier manuscript. Dismiss the plate in place without progress, hints or travel. The island remains deferred pending separate authorization. Keep solutions and coordinates out of reports. Review revealing captures privately.

## Expedition timing evidence

A local synthetic study of 384 dungeon expeditions with simplified rarity rolls averaged 19.9, 21.7, 28.7 and 40.9 active hunting minutes from Beginner to Grandmaster. Five hunters died. This measures trip length in simulation. Device performance and player encounter frequency remain unmeasured.

**Floor crop.** The [diagonal renderer](../../src/scene_dungeon_diagonal.js) takes the 289-pixel square beginning at row 22 of the 289 × 320 second-region floor painting. The first 22 rows contain transparent pixels. Ground quadrants, raised stone, stairs and doorway trim share the opaque crop. Leave other regions and alternate sheets intact. Verify the [crop checks](../../qa/rules/field-hud.test.cjs) and inspect the entrance at play scale.

## Decision log

- 2027-01-02. The [longer approaches](../DUNGEON_DESIGN.md#longer-dungeon-approaches) keep seven descents outside town and the Sealed Stacks on the capital’s northwest edge. Use the fitted landing when leaving the floor. Keep the existing pair ID, expedition state and earned claims.

- 2026-12-31. Exclude the transparent margin on the second region’s stone sheet without changing dungeon geometry or its save revision.

- 2026-12-31. Remove the repeated floor difficulty strip and its collision reservation. Keep the [dungeon movement check](../../qa/journey/dungeon-movement.cjs) on the live overlay and leave stair captions, question pools and combat unchanged.

- 2026-12-31. Use scheduled monster fights and exclusive claims when the player approaches.

- 2026-12-28 · Reduce the cost of the first floor visit while retaining one cold layout per distant group and immediate visible trips. Preserve [clearance and all 32 return routes](../../qa/rules/dungeon-movement.test.cjs).

- 2026-12-27. Preserve the sealed arch boundary and distinguish the synthetic timing study from observed play.

- 2026-12-27. Give each expedition an intended destination and an active time budget. Reserve prey by district and floor so a long NPC hunt leaves creatures for the player. Check [hunts, combat, supplies and limits](../../qa/rules/expedition-hunting.test.cjs) and [the passing Grandmaster](../../qa/journey/dungeon-movement.cjs).

- 2026-12-27. Derive dungeon habits from existing identities and species. Keep route preferences separate from combat and save data. Check [all floors](../../qa/rules/dungeon-movement.test.cjs) and [two visible hunters](../../qa/journey/dungeon-movement.cjs) when changing routes or territory.

- 2026-12-27. Use the shared recovery rules for the death timer and the expedition record for floor and return coordinates. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
