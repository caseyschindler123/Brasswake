# Brasswake: gameplay reference

This guide covers the current rules, progression and player controls. See the [story bible](STORY_BIBLE.md) for continuity, [writing rules](04_WRITING_STYLE.md) for player-facing copy and [release history](RELEASE_HISTORY.md) for verified builds and limitations.

[Characters](#2-accounts-and-characters) · [World](#3-world) · [Dungeons](#dungeons) · [Skills](#4-characters-skills-and-paths) · [Combat](#5-combat-and-covert-work) · [Housing](#10-houses) · [Farming](#household-farming-harvesting-and-taming) · [Boat intro](#boat-intro) · [Planned work](#13-planned-not-built) · [Decision log](#decision-log)

## 1. Premise and goals

- **The game in one line:** a single-player, top-down fantasy RPG in the spirit of Ultima Online, where every skilled action is an SQL query written on a phone. It teaches SQL from zero to window functions and writes. The game is the motivation; the queries are the work.
- **Design goals Casey has set:**
  - Preserve the long climb to Grandmaster, the value of earned gold and housing, and the risk of losing carried gear.
  - Optional side content is welcome. The main story stays focused.
  - Phone play supports portrait and landscape touch controls.
- **Story.**
  - You are rescued by Tamsin aboard the Marigold and invited to train as Tallyport’s champion. Seven regional Examiners give the first seven marks; the council’s Audit gives the eighth and restores Tallyport’s seat.
  - Ilva Thorne, who came from the same sea, left journal pages and hunted the lost tables of the Ledger.
  - Odalys Brine teaches you the First Circle.
  - Tamsin guides your first day.
  - Sorrel Ashby runs the dojo circuit one town ahead.

## 2. Accounts and characters

- **Three independent worlds**, each with five slots (`CharacterWorlds.count=3`, `NSLOT=5`): one story main and four supporting characters, fifteen total. They use the same geography with separate stories, households and progress. The first character in each world is its main; supporting slots require an existing main. Deleting a main allows the next new character to carry that world's story; existing supporters remain supporting.
- **Main only:** Examiners/marks, Ilva's journal and the masters' memories, Sorrel's notes, Lost Ledger scrolls, the Odalys intro/guide and ending.
- **Supporting characters:** all other activities, including exercises. They arrive ashore with the story introduction and guide skipped.
- **Shared within each world:** houses, chests, household gold and gear, the named-rare codex, learned commands, the installed Grand Atlas and first-time exercise, Great Truth and dojo payouts. The teaching system also shares introduced techniques and readiness within each world.
- **Per character:** skills, gear, bag, bank, technique knowledge/four-slot loadout, crafting/covert pages, purse, dailies, errands, rumors, exploration and business discovery. Knowledge does not transfer between characters; banks remain separate.
- **Selection and creation.** Pick a world and an empty slot. Enter a name and choose a class, then choose body, skin tone, hair style and hair color. Hairstyle labels stay the same when skin tone changes. On a phone, the name field follows the visible panel while typing with the native keyboard. Turn the character or play the walk in the preview. Back returns to the name and class, and Begin saves the character and prepares the scene. The main begins with the Marigold rescue and a supporting character arrives ashore in Tallyport. During rescue, open Character menu for save controls or Return to characters. Ashore, use Skills and Return to characters. World changes retire active scene entities and pending actions.
- **Starting fresh with levels.** The level-based game opens a new save with three empty households on first use. Pre-update characters, household property, items and SQL history stay in their old storage. Later visits reopen the level-based save, including any new characters and shared household history.

### Deletion

The selection screen offers Delete a character and Delete this world. Both require an explicit warning/continue step and then typed target identification: the exact character name or `DELETE WORLD N`. Cancel/mismatch changes nothing. Verification binds account/world/character identity and survives an offered backup of the same character. Character deletion removes its personal bank, possessions, skills and horse, preserving shared homes/storage; removing the main leaves existing supporters in their roles and allows the next new character to be main. World deletion clears its complete household and retains an empty reusable slot among the three worlds. Device persistence precedes any scene rebuild. Linked-account writes are requested immediately and serialized after an older write; late startup reads cannot undo a deletion performed after the read began. Cloud availability and conflicts between independently played offline devices still follow the existing account-wide synchronization limits. A current-era backup can restore the state it contains.

## 3. World

- **Size:** one 768 × 1152 tile map, 16 px per tile. A shaped mainland has estuaries, headlands and coves; Brackwater is a separate southeast marsh island and Cinderwick a separate western volcanic island, each with countryside and its existing dungeon. Six smaller offshore skerries complete the silhouette. Circle order remains a teaching sequence. Each region has a town with:
  - guildhall, shop and stall, tavern, healer, bank, workbench, notice board
  - dojo, card room, registrar
  - a ring of stones holding the Examiner
  - a dungeon entrance

All eight towns use the diagonal surface camera and measured street approaches. Open doors and shutters reveal the furnished room. Foreground sections fade locally where they obscure the player. Business signs hang beside the entrance and use the same symbols as the map. Tap the sign to see the premises name and services, then walk to the relevant staff member or station. Trees fade their canopy around characters and doorways, keeping the trunk and roots readable where they stop movement. [Town Design](TOWN_DESIGN.md)

| # | Region | Circle teaches | Examiner | Dungeon |
|---|---|---|---|---|
| 1 | Tallyport (harbour) | SELECT, ORDER BY, LIMIT, DISTINCT | Varrick Stone | The Bilge Vaults |
| 2 | Brackwater (marsh) | WHERE, AND/OR, IN, BETWEEN, LIKE, NULL | The Marsh Wraith | The Sunken Sluice |
| 3 | Haverly (hills) | COUNT, SUM, AVG, GROUP BY, HAVING | The Fell Hydra | The Old Barrows |
| 4 | Four Fords (farmland) | JOIN, LEFT JOIN, anti-joins, self-joins | The River Kraken | The Tanglewarren |
| 5 | Cinderwick (forge) | CASE, COALESCE, text, dates, safe division | The Brass Warden | Slagdeep |
| 6 | Kell (caverns) | Subqueries, EXISTS, derived tables, CTEs | The Lich of Kell | The Crystal Vaults |
| 7 | Highwatch (snow) | OVER, PARTITION BY, RANK, LAG, running totals | The Frost Sphinx | The Ice Halls |
| 8 | Aldermoot (marble city) | INSERT, UPDATE, DELETE, CREATE, UNION | The Council | The Sealed Stacks |

- **Getting around:**
  - Nothing is locked by region. Roads connect the six mainland towns. Four free, on-demand, two-way ferry routes join Tallyport–Brackwater, Brackwater–Haverly, Four Fords–Cinderwick, and Cinderwick–Aldermoot. Approach a ferryman and choose the destination; a safe quay landing and return service are available with zero gold. World-map lines follow actual open sea around headlands. Regional maps permit travel within their own region; cross-region journeys use roads/ferries unless the household Grand Atlas is used from home.
  - Planned for the Reid Wagner outdoor update, all eight regions have a marked boat seller. A coastal skiff costs 15 carried gold and stays at its last position. Each skiff has its own chart marker and waypoint. Players steer with the usual movement controls, land on an adjacent permanent shore and can fish the local habitat with an equipped rod. Public ferries and the Marigold use their existing travel services. [Personal boats plan](plans/2026-12-08-reid-boats.md)
  - Walking speed is approximately 1.22845 tiles/s and running is 3.11909 tiles/s, controlled by joystick displacement (keyboard arrows or WASD walk). Manual motion is continuous, with immediate steering and stopping at the visible position. Swept body clearance prevents corner cutting and supports sliding. Tile ownership follows position; movement rewards and resources are metered by actual travelled distance; footfalls follow actual planted-foot contacts.
  - **Painted human locomotion:** 24 poses per cycle, from the corrected restrained Mixamo motion on continuous fitted anatomy. Baked stride is 1.269399 walking / 2.183366 running tiles per two-foot cycle, at approximately 116.13 / 171.43 steps/min (1.22845 / 3.11909 tiles/s). Profile-specific stride lengths retain sole contacts on shorter bodies. Actual physical travel drives poses and contact sounds, including diagonals; pace changes preserve phase. Distance costs and relative pursuit speed ratios remain. The older 132/180 cadence release remains historical; [the painted character plan](plans/2026-11-26-painted-character-system.md) records publication evidence.
  - Nearby labels, body taps and contextual controls share an unobstructed 1.35-tile contact range. Supported stairs expose their authored landing faces. A reachable body can take a tap beneath an overlapping out-of-reach label. Ferrymen and cartographers retain direct cardinal pier/counter approaches so an offered action agrees with the boarding or purchase guard.
  - Teleport runes turn into house pads.
- **Whole-world living landscape:** eight regional families with two species and four authored growth stages each, individual proportions, bushes/ferns/reeds/grasses, fallen leaves/needles, roots, old timber/stumps, tended orchard rows/garden patches and worn homestead approaches. Subtle wind and branch wildlife, foreground actor reveal, unchanged physical navigation and saves. Released and verified at `3c80162`; [living-landscape plan](plans/2026-11-25-living-landscape.md).
- **Human residents:** named teachers, services, rivals, Tamsin, countryfolk and dojo fighters share the painted character system. They use each body's default hairstyle with regional skin and hair color palettes, role clothing and job accessories. Older residents can have gray or white hair. `CharacterProfiles` assigns average, muscular or heavy builds and modest authored height variation by identity or occupation. These choices affect presentation. Residents face eight directions, wander diagonally where corner clearance permits, and turn toward the player during nearby interaction. Creatures use their own artwork.
- **Population:**
  - Each region has two named lairs and one named hunting ground. Twenty-four custom landmarks mark these sites. Creatures spawn in separate habitat and guard areas around each landmark. The eight hunting grounds concentrate existing regional monster slots. The established lair identities carry discovery and creature life records forward.
  - The countryside retains all 56 homesteads, 56 roaming people, 88 points of interest, 16 lairs and 73 fishing sites (including the guided pier). Stable IDs preserve discovery, rewards and errand targets. Find/delivery directions and target names update to the actual moved sites without resetting progress.
  - **Regional wildlife** (`WILD` in quests.js, `host.wild`): each region has four wildlife creatures tagged by habitat (coast, water, open, forest). Every other animal spawn picks from the region's list for its habitat, in place of the common animals.
  - Wreckers’ Beach has a Circle 3 chief, the Bog Witch is Circle 4, the Marauder War Camp’s chief is Circle 6, and the Dragon Roost and Troll Hollow leaders are Circle 8. Their entrances and outer hunts give players room to scout and turn back.
- **Regional adventurers.** Each world has 128 named travelers, with 16 based in each town. Most outings stay near home. Travelers can walk around town, ride on outdoor routes, explore landmarks or hunt ordinary creatures. Warriors and mages wear different gear and use different fighting ranges. Beginners can hunt on the first floor of a dungeon. Only Grandmasters hunt on floor 4. A hunter can return with wounds and a full bag, sell hides or spare gear at a stall, and bank the proceeds and other supplies. Travelers leave guided encounters, seals, keepers and vault bosses to players. The player’s selected or engaged creature is reserved for the player. A creature already fighting an adventurer is unavailable to the player until the adventurer lets it go. Their activity advances during active play. A qualified thief can use a Shadows opening to take real gold or cargo once per traveler life. Both a successful theft and a caught attempt make the traveler give chase at a sprint and attack within reach. They give up after 150 seconds of active world time. A fallen traveler can leave carried belongings on their body, and a new traveler of the same experience takes their place after three minutes.
- **Respawn** (`respT`):
  - camps 150–300 s
  - lair guards 480 s
  - lair leaders 900 s
  - At a named site, empty slots refill in their own spawn area once it is beyond the visible play area.
  - ore and herb nodes 240 s
- **Creature loot** (`creature_loot.js`): surface and dungeon drops follow the actual species, including lair leaders and dungeon creatures that share another creature’s SQL exercise. Birds and crabs yield meat; wolves, deer and similar game yield meat and hides; small furred predators yield hides. Wildlife descriptions specify meat, hide or no useful drop. Insects, leeches and spiders currently have no harvestable resource. Magical creatures and constructs yield regional material; people, armed humanoids and equipped undead can carry gold, gear and scrolls. Only these carriers offer theft and special dye drops. Gilded animals and beast leaders never acquire purses, weapons, scrolls or sigils through reward bonuses. Tamsin supplies the guided weapon upgrade; the first creature follows its ordinary loot profile. Chests, rival wagers and Examiner awards keep their separate rewards. Existing saved corpses retain their contents.
- **Corpses:** unlooted ones stay 300 s and looted ones 90 s. Your own body lasts 10 minutes.
- **Creature size:** sprite scale is relative to a standing adult. Most rodents and birds are about 0.3–0.45, wolves 0.6, people 0.83, and frost giants 1.5. At the Dragon Roost, Cinder Drakes use 1.15 and adult Ashwing Dragons use 1.76.

Smugglers’ Cove and the Dragon Roost have wider grounds, two side approaches and several separate encounter pockets. Sentries and young dragons can be hunted from the edge. The hookmen and adult dragons occupy deeper ground. The named leaders keep their daily reward identity. Mixed hunting routes also run through Wreckers’ Beach, the Bog-Iron Wash, the Marauder War Camp, Wyvern Cliffs, the Cracked Kiln, the Brass Barracks and the Archive Wardens. Cartographers can mark these hunts. Each ordinary creature has its own respawn slot and uses the established ordinary loot rolls.

Surface wildlife, farm animals and dungeon creatures can move and face all eight directions. Livestock graze in the open part of their homestead yard. A diagonal step needs clearance on both sides of the corner. Pursuing and returning creatures travel at their movement speed in tiles per second. Facing also determines which side counts as behind the creature. Creatures visibly step, hop, flap or undulate as they travel. They settle into the resting pose for their current heading when movement stops.

### Cartography, manual movement and lived-in towns

Regional surveys and local waypoints govern travel. The [release history](RELEASE_HISTORY.md#cartography-travel-controls-and-towns) records the original cartography rollout.

- Walking reveals a permanent 14-tile radius on the initially black world map and minimap. Exploration is per character, stored in compact four-tile cells. Bought surveys show muted geography; personally explored ground has full colour. Legacy recorded towns/discoveries remain known without inventing historical walked paths.
- Eight physical cartographers offer free local chart consultation, hunting recommendations based on active discipline and SQL readiness, and public destination waypoints. Regional maps cost 600, 900, 1200, 1500, 1800, 2100, 2400 and 2700 gold. A map grants repeat travel to public surface destinations while that character is in its region. Ferries stay free. Secret sites and dungeon interiors remain discoveries.
- The waypoint compass stays beside its distance label. It turns toward the next stretch of traversable ground and directs sea crossings through a ferryman. Passing residents do not interrupt the route. If a fixed obstacle blocks a hunting waypoint approach, the route looks for another walkable spot near its registered stand-off point. A temporarily unavailable path keeps its destination visible while routing retries. Physical road, ferry and capital district signs name the routes they serve.
- The Grand Atlas costs 30,000 gold and is sold only in Aldermoot after that character owns all eight regional maps. It is one shared household furnishing, installed through a house panel. Global destination travel requires interacting with it inside the installed house and owning all eight maps on the using character. It is never usable as a portable map-menu shortcut.
- The eight-direction joystick on the left controls touch movement. Inner displacement walks, outer displacement runs, and release/cancel stops. Empty ground taps do nothing; nearby object taps interact and distant ones ask the player to move closer. Keyboard arrows and house-plot selection remain available.
- **Movement and reach:** WASD also moves the character while the world has focus. Tap a nearby object or its name to interact within reach and line of sight. Walk across the painted sill to enter or leave a dungeon. Touch movement remains on the joystick. Exposed flat rocky ground can be crossed on foot and can carry a chart route. Raised cliffs, mountain ranges and boulders block movement across their painted silhouettes. Mountain ranges and smaller peaks and ridges rise up to 40% taller from the same footprint width and base. Roads, entrances, reserved sites and established passages determine local height limits. The hero walks over small oasis pools and through soft bushes. Tall vegetation can overlap the hero, and barrel clusters block movement at their bases.
- Across all eight regions, service premises have named staff, purpose-built furnishings and varied regional frontages. Doors visibly open and close with sound. Public stairs connect useful upper rooms with persistent positions and safe return. Graded streets and covered walks run through the same terrain the player walks on.
- Each town has a three-tier walk-in dojo, a counting house with a records cellar and a shallow card room. The upstairs dojo gallery overlooks training. Painted foundations and physical stairs define their navigable floors.
- Each town has a distinct public layout and settlement edge. Tallyport has a quay market, Brackwater a raised boardwalk market, Haverly a village green, and Four Fords a widening bridgehead. Cinderwick has a weighing court, Kell has two courts connected by a lane, Highwatch has a sheltered court, and Aldermoot has a commercial square linked to the palace avenue. Banks face the public ground and card rooms open onto it or an adjoining street. Regional roads and ferry walks lead through signed entrances to the same streets shown on town charts. [Regional streets and grades](TOWN_DESIGN.md#regional-streets-grades-and-windows)
- Business picture signs use the same symbol catalogue as persistent discovered service markers. Entering a business records its symbol per character; minimap and larger map retain it. Symbols identify the business, with existing public waypoint/travel rules. The personal chart starts at the top of its panel, with Town, Region and World controls on the left. The personal charts and minimap stay top-down and rotate together as you enter Tallyport. North points up-right in town, aligning the chart with the direction you see the character move. The Town map and minimap draw streets, roof outlines, doorways, bridges and shorelines at local scale. Explored ground and purchased surveys retain their existing visibility rules.
- Town, Region, World, dungeon, wall and Atlas charts support zoom and panning. Tapping a plotted place opens its name and waypoint action beside the marker. The card follows the pin through pan and zoom and fits inside the visible chart. Personal map directories search and sort discovered destinations. Recorded discoveries and owned homes can serve as walking waypoints. Dungeon waypoints follow surveyed passages on the current floor and end when the floor changes. Tamsin's arrival sketch supports zoom during onboarding. Survey ownership and Atlas installation still govern fast travel.
- Approaching a visible non-hostile NPC shows their existing name and job above the character for about five seconds. Walking away and returning or tapping the character brings the label back. Tap the person or their visible name to talk, shop or start a lesson within reach. Nameplates seek space clear of other characters’ tap points. Every world conversation uses a fixed panel at the bottom of the play area. Short greetings and long conversations start in the same place. Longer passages have previous and next controls, and replies and services appear together after the last passage. The camera holds still while the player reads. Tap the body or visible name of a person or creature, then choose Steal on the side action bar. Steal keeps that exact target even if another creature moves closer. The action names its target and shows the reason when a theft is unavailable. Players can page forward and back through long sets of replies. Inspecting a rival’s prize and returning keeps the same rival selected.
- Doors use painted timber, restrained iron fittings and fill structural frames throughout their inward swing. Connected pitched roof planes share ridges, hips and valleys with the footprint; chimneys sit on those slopes. Fitted regional door surrounds replace entrance awnings and artificial approach steps, preserving clear ground-level apertures. Regional window caps, frontage stock and chimneys add depth. Structural collision remains authoritative; the verified [world architecture rollout](plans/2026-11-25-world-architecture.md) records publication.
- Natural material edges feather the actual textures across irregular boundaries such as paths meeting grass and rock meeting grass. Constructed paving has fitted perimeter courses and corners with restrained edge relief. Dirt footpaths blend into the adjoining ground. Generic town residents follow short bounded public routes and pause facing activity. The original croupiers receive visitors at the poker tables in the relocated card rooms.
- A persistent location label distinguishes town from Wilderness; boundary announcements update independently of the music buffer.
- Pale shallows along natural banks blend continuously into deeper water with distance from shore. Working harbour basins retain their deep-water textures. Exposed wooden bridges, piers and boardwalks have timber rims and end boards. Paved waterfronts have fitted stone coping above textured retaining faces.

### Dungeons

Each dungeon has four floors with a distinct roster on each floor. Earlier levels support campaign encounters and the deepest floors support Grandmaster hunts in every region. The [measured dungeon redesign](DUNGEON_DESIGN.md) uses diagonal views, visible landmarks, physical cover and short routes between areas. The original optional SQL records and the guided Bilge starter cellar remain available.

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

- **Exploration:** floors have loops, optional branches, readable discoveries, hidden caches and controls that open shortcuts. Controls and secret-door props can be investigated nearby; their gates always have dry bypasses. Water, lava and hazardous crossings are blocked except for their walkable bridges. They do not inflict unavoidable damage. New textures and props distinguish flooded cellars, sluices, barrows, root tunnels, foundries, crystal caves, ice halls and archive rooms.
- **Navigation.** Cross the marked doorway or stair threshold to reach its reciprocal landing. A clear crossing preserves side-to-side position and lets you turn back immediately. Ascents lead into dark openings above their upper landings. Between floors, one stair caption shows the destination floor and combat Circle, plus a mastery recommendation where applicable. The HUD labels the current floor and chamber clear of nearby actor names. The rotated, top-down map reveals nearby terrain as you walk and marks surveyed destinations, floor names and seals. A waypoint follows surveyed passages on its own floor and avoids unrequested crossings. Nearby taps use the shared unobstructed reach check.
- **Inhabitants.** Each floor starts with three ordinary species. The expanded hunting floors add species in separate approaches and pockets. Related forms have separate practice ratings and may have different attacks even when they share a SQL Circle. A creature keeps its SQL Circle, training rating and training ceiling across locations. Deep routes can independently raise encounter danger. Ordinary creatures return after five minutes. Seal bearers and bosses need fifteen minutes.
- **Dungeon combat.** Creatures use the same movement, sight, pursuit, attack timing and SQL pause as on the surface. The eight deep bosses show their wind-up through pose or effects. The painted Guard, Ashwing and other registered creatures show attack preparation and release through their directional motion. Walls and closed solid gates stop sight and shots. Water and hazardous ground can stop feet while allowing fire across them. [Creature animation](CREATURE_ANIMATION.md)
- **Story and vaults.** The regional keeper guards one lost table for the account’s main character. The keeper floors from Tallyport through Aldermoot are 1, 1, 2, 2, 3, 3, 3 and 4. The first three floors each offer one seal. A keeper on one of those floors also holds that seal. Three seals and the deep boss open the final vault. The Clockwork Archivist fills both boss roles in Aldermoot and pays a single defeat reward. The seals and vault claims reset each local day. The story stays unlocked after defeating the keeper. At the entrance, a character can choose a shortcut to a deeper floor they have already reached.
- **Mastery.** The Borrower’s Wraith waits off the main route on Sealed Stacks Floor IV. Its optional chamber is separate from the story and vault.
- **Persistence:** mapped passages, opened shortcuts, read notes, kill/respawn times, unexpired corpse contents, seals and reward claims save per character and dungeon. Compact discovery bits reduce exploration storage across the fifteen character slots; older discovery arrays are read and compacted automatically. Expired corpse records are removed while live loot remains. Reload and save-code import restore the floor and a safe position; leaving returns to the surface entrance. Dungeon deaths leave belongings at that surface entrance for the existing ten-minute recovery window. The revision 6 transition clears old floor discovery tiles, preserves reached floors and stable progress, and moves the returning character and any live enemy loot to the safe arrival of their respective floors. Current-layout saves retain safe fractional positions.
- **First day.** During the guided visit, a cellar rat at the Bilge entrance guards the nearby starter chest. Every combat action against that guardian uses the single-column or all-columns selection taught on the first day. Defeat the guardian to unlock the chest. Leaving before claiming it preserves this step. Other dungeon encounters use their usual questions.

## 4. Characters, skills and paths

Creation offers body, skin tone, hairstyle and hair colour choices with a turning and walking preview. Men can choose shoulder-length or short hair. Women can choose a ponytail or loose long hair. The full painted figure keeps its hairstyle throughout movement, actions, portraits and the Bag paper doll. Change worn headwear and clothing through equipment slots in the Bag. The painted system has 24-sample distance-paced walks and runs, seated poses and illustrated weapon, casting, block, hit and fall actions in all eight directions. Actor silhouettes retain the softened subpixel edge and ground shadow.

New Character starts with a name field and one text option for each class. Next opens the appearance controls and live preview. New main and supporting characters use the standard build. Back keeps the current choices, and Begin creates the character in the chosen slot. The main character gives Tamsin their chosen name in dialogue. Older ship checkpoints with a pending name still show the name field.

- **Paths:** starting skills, weapon, basic attack/Spark and legacy crafting/covert notes. New combat Techniques come from training, with no initial special equipped.

| Path | Starting skills | Weapon | Legacy notes / basic access |
|---|---|---|---|
| Warrior | swords 40, healing 30 | sword | a1 |
| Thief | fencing 30, stealing 25, hiding 15 | rapier | a1, h1 |
| Crafter | smith 40, carpentry 30 | sword | a1, c1 |
| Mage | magery 40, alchemy 30 | spell | s1 |

- **Character development.** A new character starts at level 1 with 70 skill points and 120 attribute points already allocated by its starting path. Completed battles, professional work and first-time story milestones award XP. The source of XP places no restriction on where the next points can go. Correct SQL followed by failed work can still contribute to the SQL record.
- **Budgets.** Level 50 grants 490 ordinary skill points and 225 attribute points at 93,000 cumulative XP. Level 70 grants 570 and 245 at 235,500 XP. An unused allocation stays available. Individual skill and attribute ceilings also rise with level. [Per-level table](plans/2026-12-07-progression-level-table.md)
- **Spending and retraining.** Open Character development from Skills or the level badge to preview and assign whole points. A new character has a ten-skill-point correction. A retraining scroll reclaims up to ten skill points or two attribute points into the corresponding pool. A partially used scroll keeps its mode and remaining charges with that character.
- **First earned level.** The level badge gives one slow pulse once it is available to the character, with a steady outline for reduced motion. Character development shows how to choose where to invest and confirm the points until the first investment is saved. The player can keep playing and spend them later.
- **Titles:** Neophyte 30, Novice 40, Apprentice 50, Journeyman 60, Expert 70, Adept 80, Master 90, Grandmaster 100, then Grandmaster+ 110, Elder 115, Legendary 120.
- **Combat and power.** Player-attributed kills award XP according to the danger of the opponent. XP stops at the current character cap. Skill investment, equipment and learned Techniques determine which actions a character can use. The first signature requires 50 in its discipline, reachable at level 5.
- **Advancement items.** Combined Skill-Cap Tomes add ten spendable skill points when the full ten fit below 700. Sequential Level-Cap Tomes unlock levels 55, 60, 65 and 70. Beyond level 50, an eligible individual skill can rise one point per level with the corresponding Power Scroll and allocated points. Farming, Harvesting and Taming top out at 100.
- **SQL learning.** The household Ledger tracks introductions, independent attempts and readiness across the professions. A warrior and a crafter in the same world contribute to the same learning record while keeping their own RPG levels and allocations.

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
- Stamina recovers 3 per active second including movement; mana has no passive regeneration or attack rebate. Recover restores `round(8 + Meditation×.2 + INT×.08)` mana and 12 stamina within maxima. Paused SQL/menus/background time grants no resources/skill; walking spends no stamina. House sleep restores all resources.

## 5. Combat and covert work

Hostile creatures brace, cast or draw back before an attack and recover after the release. Physical shots and travelling spells use the same world sightlines as the player. Moving creatures use distance-driven gaits and turn across eight bearings. Passive wildlife can flee, and tamed or stabled animals keep their household behavior. Shots can lead a player who is moving steadily. Moving out of the attack’s path or reaching solid cover can prevent the hit. The active world clock advances the flight and impact, including bursts, breath, lines and aimed marks. Pausing for SQL, menus, loading or a backgrounded tab pauses these clocks. An Ashwing Dragon fires across open ground and breathes a cone nearby. Seers, witches, archers and mechanical throwers use distinct attacks where they fit the encounter. Consult the [world creature combat plan](plans/2026-12-04-world-creature-combat.md) for regional coverage.

Primary combat practice in swords, fencing, archery and magery comes from useful damage to the individual opponent. Practice peaks against a monster rated about eight points above the discipline and tapers on either side. The expected cost grows from five fully credited, ideally matched monsters for 40→41 to thirty for 99→100.

**Live combat.** Movement and enemy attack timing run between actions. Opening an action’s SQL prompt pauses the whole world. Query entry, menus, background and loading advance no combat clocks. A committed wrong answer spends costs and recovery; the first execution error retains its free repair. Returning to the same prepared action restores its question and draft. Switching actions draws from the applicable Circle and accounts for questions already presented. Target toggling cannot erase that budget. No full enemy retaliation is automatically attached to a query. Existing death penalties and unlimited SQL thinking time remain.

Query power and battle comparisons shipped as `9853ea2`, independently verified on 2026-11-24 UTC. The closed [SQL battle feedback plan](plans/2026-11-24-sql-battle-feedback.md) and [release history](RELEASE_HISTORY.md#sql-answer-power-and-battle-comparisons) preserve verification and UX observations.

- **Difficulty:** `min(100,(Circle−1)×12+8+elite8+boss14)`. Dungeon role/floor additions remain as described above.
- **Attack accuracy:** `max(35,clamp(10,95,50+2×(skill−difficulty)))`, independent of grade. Hint 1 costs 15 percentage points, precision adds 20, capped at 95%. SQL quality sets power separately. Covert/crafting/fishing retain grade-scaled odds.
- **Query power:** correct results and required technique/order give 100%. Right rows with incorrect sorting give 85%; swapped columns 75%; a missing required technique 70%. Other read results earn their matching-row share over the larger result size when at least half matches, capped at 90% until fully correct; extra/missing/duplicate records count against this share. Lower overlap, wrong shape, and failed execution give 0%. Write tasks measure progress beyond the unchanged initial check state; no-op statements earn 0%. This is useful task progress, not character similarity or a claim that invalid SQL partly executed. Named rules live in `Engine.QUALITY` and `QueryFeedback.RULES`.
- **Hints and showing:** a second (shape) hint caps attack/effect power at 60%. Showing an attack answer allows only 5% demonstration power and no RPG/attribute/SQL training; shown support work has no useful effect. The first support hint scales effect to 60%; hints still reduce practice. An initial execution error gives one free correction; a second consumes the exchange at zero power.
- **Choosing battle questions.** A fresh action draws from its eligible Circle and favors questions the player has not recently seen, including a question they opened and backed out of. Reopening the same prepared action restores its question and draft. Beginner shore creatures use simple projections. Guided encounters and scripted boss phases have their own selections. The [ordinary catalogue](../src/learning.js) and [advanced catalogue](../src/advanced_sql.js) own the available examples.
- **Query feedback:** a free syntax repair explains the execution error and keeps the draft for another attempt. Show me explicitly states the cost before revealing an answer. Executable results explain whether the problem is column count, order or row values. Partial query power still measures complete matching rows. Reopening help or returning to the same prepared action keeps the draft.
- **Battle comparison:** accepted SQL lowers the input panel and leaves a compact actual outcome in the world. Details pauses play in the ordinary sheet and shows query power, the submitted SQL, a verified small correction or **One correct solution**, result counts and actual practice gains. The free syntax repair stays above the editor. After a committed error, Details includes the correct SQL. Closing Details dismisses the result bar. Zero power has no useful player effect, while enemy timing resumes independently. Theft keeps its own success-chance feedback.
- There is one shared player recovery. Melee recovery pauses during movement without resetting progress; archery advances at 35% while moving; casting/support recovery advances normally. Physical recovery receives a bounded `1−min(120,DEX)×.002` factor. Basic recovery is sword 1.5 s, fencing 1.15 s, archery 1.6 s, Spark 1.3 s. Technique-specific durations/costs live in `Techniques.catalog`; these are initial balance defaults. INT retains mana capacity and modest existing spell-power scaling.

- The finite baseline provides basic attack/Spark, Recover and one prepared supply type (bandage or draught). Spark costs 3 mana before bounded Focus savings. Basics use opponent SQL Circle, without the former page-Circle power/under-tier penalty. Stamina recovers 3 points per active second; attacks give no free mana rebate. Recover restores the existing Meditation/INT amount with a 3 s recovery. A bandage or draught consumes one supply, heals immediately and has a 2.8 s recovery. Mend also heals on tap and charges its normal casting cost. Each offers one optional SQL question for a 25% healing bonus. Food remains safe recovery after escape.

- Four shared Technique slots hold attacks, healing, protection and utility across disciplines. Dojo knowledge is permanent and per character; real skill and matching physical equipment gate equipping/use. Magic does not require a staff. Equipment, supply selection and loadout changes require safety. Falling below a requirement preserves knowledge and the slot, but disables use. The development sheet shows the character’s current skill budget and individual ceilings.

- Magery's learning sequence is Frost Dart (50, slowing), Mend (60), Ward (70), Sunlance (80, piercing magical defenses), Fireball (90, burst), Force Wave (92, displacement), Mana Siphon (95, caster-only mana drain), Crystal Shard (98, exposure) and Rewrite (100, disruption). Unwrite is a rare stronger disruption spell at 95/+2. Ward improves with Inscription, offense with Evaluating Intelligence, recovery with Meditation, and hostile magic defense with Resisting Spells. Costs/ranges/coefficients are catalog-owned. Useful protection lasts five active seconds. Control immunity lasts four active seconds after an interruption, preventing repeated permanent locks. Healing/protection require equipped slots.

- Aggressive enemies notice a visible hero within 2.5 tiles in 0.45 seconds. Farther out, awareness fills over 2.2 seconds within the ordinary 6.5-tile detection range. Direct attacks engage immediately. Engaged tracking can continue to 12 tiles; losing sight/distance for 3 seconds starts awareness loss at 20 points/s. Ordinary home leashes are 24 tiles (Examiners 18). Return restores full health and blocks attacks until home, preventing repeated free shots at a resetting enemy. Town shelter and deliberate Examiner challenge remain. Natural running away replaces Flee. Species profiles distinguish melee, ranged/casting, fast skirmishers and slow brutes; attacks have visible wind-ups and recheck range/sight at release. Ordinary ranged creatures release attacks along a committed trajectory and damage at contact or at the defined mark, line or cone impact.

- Movement, sight and fire share physical geometry but have separate masks. Combat uses dungeon `opaque` when available, otherwise solid geometry with surface water transparent. Closed solid gates/walls block shots and sight; supercover traversal seals diagonal corner gaps equally for enemies/player. Pursuers use bounded path searches around obstacles/last sightings. Lunges need a clear single-step approach and actually move the character.

- **Damage and timing:** one query resolves one player action, with no attached enemy retaliation. Basic Swordsmanship/Archery/Magery use two strikes, Fencing three; Backstab uses two. Damage is `(base + skill/8) × technique power × equipment scalar × physical/spell power × query power`, rounded per successful strike. Basics have power 1, without page scaling/under-tier penalties. Base ranges remain swords 9–13, fencing 6–10, archery 7–11, magery 8–12. Zero power does no damage. Ordinary dungeon armor multiplies physical damage by .8; pierce bypasses it. Exposure lasts four active seconds, consumed by the next attack for 1.2× damage and armor bypass. Existing creature-profile equipment interactions remain. Ordinary health remains `round((30+6×Circle)×role/elite multiplier×1.6)`; Examiners retain 3.5 without extra 1.6, guided first targets 18 health.

- **Enemy damage:** live wind-ups release attacks after range/LOS checks. Each hostile resolves its own hit for 6–10 + 2×Circle (+2 for Examiners), modified by the attack. Animals and tutorial-safe opponents use a 3–6 base roll. Several nearby attackers can hit a moving hero if each has range and sight when its attack lands. Accuracy is `clamp(35,85,round(50+(difficulty−combat skill)×.65+intent accuracy))`. Armor reduction caps at 60%, Resisting Spells reduces magic up to 35%, shield Parrying remains skill/DEX based. Intent cycles use timed enemy attacks independently of committed player queries. Brute preparation does no damage; Siphon drains once on a real hit.

- **Support and practice:** four initial bandages, also added once for legacy characters missing the field; five cost 3×Circle gold. Bandages restore `round(6+Healing×.3+Anatomy×.12)` base health. Draughts restore up to 30 base health. The optional SQL boost uses the original heal’s cost and respects maximum health. Active pursuit blocks food/walking health/out-of-combat recovery/rest, including paused menus. No automatic victory bandage; Second Wind retains 20% healing. Useful actions train their discipline plus bounded .35 support (physical Tactics/Anatomy, magic Evaluating Intelligence; Ward Inscription, Recover Meditation). Each useful committed action grants at most one defensive-practice budget for the first eligible shield/magic attack, including miss/block; wrong/shown/idle attacks grant none. Support practice grants no attributes.

### Battle interface

The top-left gear opens character settings beside the HP, Mana and Stamina meters. In landscape exploration, labeled Bag, Skills, Journal and Ledger buttons sit at the lower right. The two-by-two grid becomes one row on short screens. During conversations and house placement, the shortcuts return to the top bar so the prompts and menus can both be used. Below the top bar on the right, basic actions sit beside four numbered slots for learned Techniques or Hide. Steal and Backstab retain their contextual openings. The upper-left minimap opens the full map, and the joystick midway down the left edge controls movement. Close a menu with × to return to the world. Bag shows worn equipment and the paper doll beside inventory and carried gold. Skills contains Skills, Techniques and Stats. Unavailable actions keep their slot and show the reason. The Techniques tab shows learned knowledge, requirements, effects, resource costs and opponent-relative SQL offsets, with four-slot equip and clear controls and safe supply selection.

Opening the Great Ledger takes you to Lessons. Quest links can open Lost tables directly. Sandbox shows examples and results with the editor closed. Choose **Write SQL** to type or **Hide editor** to return to reading. The draft, selection and latest result stay available when switching Ledger pages or rotating the device.

Choosing an attack, a query-based support action or a healing boost opens a full-screen SQL workspace. The question spans the top. Commands, Tables and Help share the reference panel beside the query, with the game keys below. Arrival instructions remain visible beside the world. World conversations use the fixed reading panel. Draft, caret/selection, formatting and assistance remain tied to the prepared action across view changes, Back/reopen and rotation. Movement and live combat work in both portrait and landscape. Battle SQL uses the game keyboard. Tap the query to place the caret. The keyboard switch explicitly opens the phone keyboard or restores the game keys. Tapping a table name inserts it at the selection, and Fields opens its columns and row preview. Notifications stay bounded and clear of SQL controls and resources.

### Hiding, Stealth and Stealing

Any character can attempt Hide after the first SQL lesson from Skills or an optional action slot. The action opens SQL and useful practice can train Hiding even when concealment fails. Hide becomes Reveal in its slot while concealed. Hiding determines concealment chance: `clamp(0,95,35+Hiding×.7−difficulty×.25−heavyArmor20)×quality`. A successful setup grants `3+floor(Stealth/8)` concealed walking steps (skill bounded at 120), consumed per tile of actual distance and displayed in the HUD, and a translucent hero. Running, teleporting, an offensive action or close detection reveals the character. Walls block sight. Higher Stealth reduces the close detection range; ordinary facing/alert behavior still applies outside concealment. SQL panels pause detection. Concealment is temporary and never restored by reloading/importing a save.

A meaningful concealed approach that gets closer to a nearby hostile target trains Stealth once per setup; stationary time, repeated tiles near an unchanged target and per-frame updates grant no training. Thieves can also approach from behind without requiring Hiding. A theft query chooses an easier purse or an identified equipment prize (−15 effective Stealing, half the purse gold). The attempt reveals the thief. Failure retains existing Circle-scaled gold fines and pursuit behavior. Rival prize pages remain part of their theft reward.

### Backstab and repeat approaches

Backstab is the thief's primary ambush attack. It requires Stealth 10, an equipped Fencing weapon, an owned Shadows page, 8 stamina, and a fresh successful concealed rear approach to an adjacent living hostile target with clear sight. Basic Fencing supplies the combat prerequisite; obsolete Arms-page ownership is removed while Shadows remains the separate covert dependency. These are skill/equipment requirements, not a class restriction. Locked skills can still use it. Dojo lessons can teach the first ten Stealth points with earned gold; they grant no attribute gains. Light Leather armor avoids the existing 20-point heavy-armor concealment penalty.

- A rear approach must actually move toward this target from the hiding origin. It is independent of whichever nearby target granted the once-per-hide Stealth practice. The rear arc is at least 120 degrees away from the target's facing; the rear check allows at most 1.6 tiles and ordinary engagement must also pass the shared unobstructed contact check. The short nearby cue says **Behind target** or **Backstab ready**, with the full target in its accessible label. Eligible Backstab is a contextual action outside the four learned slots.
- One SQL query uses Fencing at opponent Circle and delivers two thrusts, each `2.5 + min(120,Stealth)/120` times basic damage on a correct answer. Partial quality scales the extra damage. Wrong SQL deals none; shown answers have demonstration power with no ambush multiplier. Wrong/shown trains no RPG/attributes/SQL. Accuracy/armor/support rules remain.
- Commitment spends 8 stamina, reveals even on a miss and starts shared recovery. Enemies resume independent live clocks; no automatic response/resource rebate. Invalid openings reject before SQL credit/training. Opening SQL preserves target facing/position. One concealment cannot fuel another attack.
- After commitment the thief can run, break observation and Hide again. An alerted/pursuing enemy with sight within 6.5 tiles blocks Hide. Concealed rear detection stays `max(.45,.85−Stealth/300)`, frontal `max(.65,1.7−Stealth/120)`. Running reveals; short step budgets make cover/positioning important.
- Wounds and separate player-query/enemy-attack phases belong to the active character and exact entity for the live scene session. Brief retreat/re-entry retains them; full return restores a fresh enemy. Death, character/world replacement, reload or entity/floor replacement clears them. Paused queries/menus/background time cannot expire them. No persistent wounded-monster subsystem is added.
- Ambush/direct attack engages that entity. Neutral inspection can back away; engaged enemies physically pursue under awareness/leash rules. Re-entry adds no flat damage tax or fresh encounter before full return. Deliberately challenged Examiners retain pursuit at their rings including Aldermoot.
- Rewards require a real victory. Backstab/escape/re-entry grants no kill, seal, mark or corpse loot early. A successful purse or prize lift exhausts that living creature's theft rewards, while ordinary combat loot remains available; a genuine new spawn has fresh pockets. Full surface reload still regenerates the population under the existing lifecycle.

Optional surface treasure and dungeon caches offer Lockpicking with disarming or Tactics to force the lock, through SQL. Difficulty is `min(95,12+(region−1)×10+floor×2)`; odds `clamp(10,95,50+2×(skill−difficulty)+disarm15)×quality`. Failed attempts cost a little health, capped to leave one health; successful openings persist for the day. Existing story keys, lieutenant seals, keeper requirements and vault rewards remain separate.

## 6. Death

- **Guided first day.** Falls cost nothing through the bank step. Speak to the banker, choose Open the bank, then use Deposit all to advance the guide. After that step, ordinary death and recovery rules apply.
- **What drops:** your gold and bag stay on your body, along with **any worn item that is not blessed or insured**. Uniques are always blessed.
  - You wake at the town healer and have 10 minutes to get back. Dying again before that replaces the old body.
  - Recovered gear goes back into the slot it was worn in, and recovered gold takes no gold bonus.
- **Bless deed** (`BLESS_C` 1500 at any banker): blesses one item for good. Rare drops:
  - Examiner: 30% the first time, 8% after
  - elite: 1.5%
  - vault chest: 6%
  - every dojo master win
- **Insurance:** each insured item costs 20% of its shop price per fall, taken from the bank. If the bank can't pay, that item drops.
- Bless and insure from the item sheet, or from the banker's "Protect your gear" section.

## 7. Rewards (the faucets)

Named dungeon keepsakes roll at one in 500 eligible ordinary kills. Deep-boss weapons, armor and trophies retain their independent rolls. Ordinary gear can still carry early enchantments, with fewer items receiving the Rare grade over a full campaign.

- **Hostile creatures.** Ordinary hostiles roll independently for gold at 65% and gear at 12% on the surface or 20% in a dungeon. Equipment is 40% weapons and 60% armor, shields, headwear, gloves, footwear or cloaks. The base purse follows the creature’s Circle. Circles I and II add two gold to the original base. Dungeon gold is 40% higher. Elites, seal bearers and keepers have a guaranteed double purse and a 50% gear roll. Passive wildlife keeps its natural drops if provoked. Corpse collection pays each component once.
- **Steal:** (12 × circle + 8) purse gold and double materials; selecting an identified prize gives that item at half gold and −15 effective skill. Rewards are limited to one successful lift per living creature.
- **Elites:** a sigil, plus 1.5% bless deed and 6% Scroll of Study. Combat page rewards are removed; rare Techniques follow the separate drop rule below.
- **Lair leader**, once per day per character: +40 × circle gold, a rare-or-better item, a rune chance, 20% Scroll of Study, and a 5% power scroll in circles 6+.
- **Examiner:**
  - First kill: (60 × circle + 40) gold and 2 sigils.
  - Repeat kills: 40% of the gold and 1 sigil.
  - Also: the unique the first time, otherwise a rare or better; the bless chance above; power scrolls in circles 5+ (60% first, 15% repeat); 50% Scroll of Study.
- **Dungeon vault chest.** A full deep hunt pays 260 gold, Circle VIII rare-or-better gear and the existing material, sigil, scroll and dye rolls. A first successful hunt records the deep boss on the trophy shelf. Named rares retain regional pity. Hidden caches pay 10 × region Circle + 8 gold, two materials and an uncommon-or-better item.
- **Exercises (contracts):** 84 in all, 9–12 per circle.
  - First completion **per account**: (15 × circle + 10) gold × 1.2 if clean (−0.25 with hint 2, ×0.25 at hint 3), 1 material, 30% item.
  - Repeats teach but pay nothing.
- **Daily drills:** five per day at (8 × circle + 6) gold each, plus a chest for all five.
- **Bounties:** 33.
- **Errands:** hunt, find, deliver and bring, for country folk.
- **Rumors:** one per tavern after 5 exercises, leading to a named rare and a rare crafting pattern.
- **Lost Ledger Great Truths:** 60 + 30 × index gold, once per account, plus a permanent gift.
- **Sell values:** items sell to vendors at sum(stats) × 3 + {4, 12, 35, 90, 250} by rarity. Shop prices are {20, 60, 160, 420, 1200} × (1 + 0.2 × tier).
- **Selling:** approach a stallkeeper or travelling trader and choose Sell goods. Select an individual unequipped piece, all unworn common gear, hides, or one spare already-learned ability scroll, then review the named goods and total before confirming. Equipped and named unique gear are kept. Bag/item screens direct players to a vendor; proximity, character/world, vendor and the quoted goods are rechecked when confirming. Hides remain 3 gold each and duplicate scrolls 20 × Circle each.

Vendor receipts and overflow sales contribute to spendable gold when the sale occurs. Equipped and unsold items stay in inventory.

### Character appearance

Creation offers three cuts per body, including Shaggy for men and Low braid for women, seven hair colors, and Standard, Dark and Light skin tones. The default remains shoulder-length for men and ponytail for women. Existing saves retain equipment, clothing dyes and hair color. The numeric skin from earlier saves selects the matching preset, with the untouched source complexion as Standard.

## 8. Items

The coordinated equipment, horse, town-interaction, appearance and deletion release is live at `f8dc391`. [Release evidence](RELEASE_HISTORY.md#equipment-horses-and-lived-in-towns) · [Closed plan](plans/2026-11-25-equipment-mounts-and-lived-in-towns.md)

- **Slots:** weapon, shield, head, armor, hands, feet, cloak, ring, charm, relic.
- **Rarity** weights common 60 / uncommon 26 / rare 10 / epic 3.3 / legendary 0.7, with the top three scaling up with luck. Newly generated Masterwork equipment or equipment made of Circle VIII materials displays at Rare or higher. The initial roll still sets the physical base.
- **Weapons:** the base damage bonus is [6, 12, 20, 30, 42] by base rarity + 2 × tier + 0–3. Material, craftsmanship and enchantment contributions are stored independently. A weapon only improves its associated combat skill. Twenty weapon shapes remain across four combat skills. A higher displayed rarity earned through magic does not recalculate the physical base.
- **Materials:** five ranks are eligible at Circles 1, 3, 4, 6 and 8. Metal: Iron / Steel / Tempered Steel / Moonsteel / Starsteel (+0/3/5/8/11 damage or defence points). Wood: Ash / Yew / Walnut / Blackwood / Ironwood (+0/3/5/8/11). Leather: Tanned / Waxed / Boiled / Laminated / Riveted (+0/2/4/6/8). Cloth: Wool / Linen / Silk / Brocade / Quilted Silk (+0/1/3/5/7). Bone, crystal and glass retain their own appropriate shapes. Old Silvered/Gilded/Oak finishes remain recognizable on legacy equipment. Actual materials control painted icons, held equipment, paperdoll surfaces and moving outfits, preserving source shading and skin.
- **Craftsmanship:** Standard adds nothing; Fine adds 12%, Exceptional 25%, Masterwork 40% of the physical base plus material contribution, rounded up. Physical-gear workmanship never multiplies magic or economic affixes. Rings and charms retain their separate legacy Exceptional crafting rule, which increases their existing affixes by 25%. Successful crafting rolls workmanship using actual skill, query quality, difficulty and rare Pattern-page eligibility. Masterwork needs skill 70 and a fully correct answer. Material is an explicit crafting choice; armour construction includes leather, mail, plate and robes. Robes have half the generated base defence rounded up and add 3 + 2 × base-rarity rank skill-gain bonus.
- **Magic I–V:** eligibility begins at Circles 1/3/4/6/8. Compatible weapon effects are Power, Embers, Slaying (undead), Precision, and Focus on magical implements. Armour/shields/head/hands/feet/cloaks support Protection, Warding, Vitality, Focus, Quieting and Endurance. There is one main enchantment per item. The exact values and eligibility are owned by `EquipmentRules.ENCHANTMENTS`. All offensive bonuses obey attack accuracy, the matching skill and SQL power; zero useful query power cannot inflict magical damage. Embers is 1.5× against frost creatures and 0.5× against fire creatures. Precision adds chance points before the 95% cap. Warding joins equipment defence only against magic, still capped at 60%; Vitality/Endurance raise actual maximum health/stamina through normalization, recovery and reload. Focus saves mana up to half the original spell cost. Quieting adds actual hiding-chance points before SQL scaling and the normal cap.
- **Drops:** monster/region Circle limits material ranks and maximum enchantment level. Ordinary magical-item chances by Circle are 8/10/13/17/22/28/34/40%, before bounded luck (maximum 60); luck increases the chance up to 1.5× and weights higher eligible levels, never unlocking a forbidden rank. Lower magic levels remain more common within every pool. Existing item-drop rates, boss guarantees and crafting/covert-page rewards remain. Shops provide unenchanted stock; adventuring supplies naturally enchanted equipment and crafting materials.
- **Enchanting:** approach a workbench, choose an item and a compatible effect. Application is guaranteed for the shown gold/components, with no destruction. Upgrades I–V cost 35/90/180/360/700 gold, 2/4/6/8/10 materials of Circle 1/3/4/6/8 respectively, plus 0/1/2/3/4 sigils. A different effect replaces the current enchantment at I. Exact quote, item, character and live service must still match before any charge; repeat/stale taps cannot spend twice. Magic I/II/III/IV–V promotes overall rarity to at least uncommon/rare/epic/legendary without multiplying base stats.
- **Item details:** numerical base/material/workmanship/magic/legacy/total contributions. Weapon comparison uses the current character, basic attack, actual skill/accuracy/strike count and runtime rounded damage. It shows expected damage per query, recovery DPS and net change, assuming fully correct basic SQL against an ordinary, unarmoured foe. The estimate excludes SQL time, special techniques, movement and live pressure. Weapons list their actual damage bonuses. Embers also shows the adjusted percentages against frost and fire creatures. Armour compares capped physical/magical mitigation.
- **Saved equipment.** Current-era equipment keeps its identity, bonuses and protection across saves. The item sheet lists historical-style effective bonuses under Legacy when present.
- **Armour and other gear:**
  - Armour and shields give defence.
  - Head, hands, feet and cloak give smaller defence.
  - Cloaks and wizard hats add luck or learn.
  - Thief's Gloves (30% of hand drops) add deftness, which helps stealing and half of hiding.
  - The shield slot can roll a Glass Orb or Spellbook, which adds learn.
  - Rings, charms and relics roll gold, learn or luck.
- **Crafting** at a workbench: a query against the recipe's difficulty.
  - Failing ruins half the materials.
  - Recipes, in materials and sigils:
    - Hint Scroll 3/0
    - Healing Draught 5/0
    - uncommon gear 6/0
    - rare 12/1
    - epic 20/4
    - legendary 30/12 (circle 5+)
- **Special dyes** come in single-use vials. Take them from eligible creature loot or starter and vault chests. The Bag shows each color and quantity alongside supplies and other items. Spare equipment has its own grid. The named rare collection and dungeon finds open from the other-items grid. Use a vial on clothing, or choose weapon glow for a glowing dye. The chosen effect lasts until replaced. Older saves retain their equipped effects and receive one vial for each collected color.

## 9. Spending (the sinks)

| Sink | Cost |
|---|---|
| Pages per book per circle | 10, 60, 100, 140, 180, 220, 260, 300 |
| Healing Draught | 7 × circle |
| Five bandages | 3 × circle |
| Material | 6 × circle |
| Hint key | 22 × circle (one a day) |
| Rest at the tavern / healer | 4 × circle / 3 × circle |
| Shop gear | see above; a stall sells up to an epic |
| Bless deed | 1,500 |
| Insurance | 20% of shop price per fall |
| Dojo entry | 15 × circle |
| Retraining Scroll / Combined Skill-Cap Tome | 1,500 / 15,000 gold |
| Individual Power Scroll, tiers 105 through 120 | 12,000 / 24,000 / 36,000 / 48,000 gold |
| Level-Cap Tome, levels 55 through 70 | 50,000 / 75,000 / 100,000 / 125,000 gold |
| Architect blueprints | Cottage 4,000, homestead 14,000, great house 32,000, manor 60,000, Aldermoot castle 150,000 |
| House upgrades | extra chest 400 × n (up to 4 more), feather bed 900, garden 700, paint 40 a coat |
| Card room and games | the stakes |

### Riding horses

Every town has a staffed stable. The stable offers a bay and ten named breeds for 650 gold. A character owns one horse. Breed, ownership and mounted state save with that character and stay isolated across slots/worlds. Hero offers Mount horse / Dismount; mounting requires outdoors and no active pursuit, battle or skill query. A walking horse travels at ordinary running speed. A galloping horse covers 1.7 times that distance, with hoof contacts driven by ground travel. Existing swept collision still prevents crossing walls/corners. Entering a building, dungeon, dojo, upper room, ship or combat dismounts immediately, including synchronous saves. Mounting reveals concealment; hiding requires dismounting. No permanent horse loss, feeding or upkeep charges. The customized rider sits on a directional painted horse with distance-based hoof motion.

## 10. Houses

- **Buying.** Each of the eight architects sells four original home designs in the local style. The Aldermoot architect also sells the castle. Buy a blueprint from your purse and bank, then open it from your bag. Drag the translucent home onto legal countryside. Each tree or loose rock moved for construction costs 100 gold. Water, bog, mountains, paths, towns and fixed objects block construction. The confirmation shows the total before spending.
- **Walk-in homes.** Walk through the door as it opens. The roof and front wall fade and you can still see the yard outside. The cutaway follows the painted foundation. The cottage is 5×5, the homestead is 7×6, the great house is 9×7, the manor is 12×9 and the castle is 18×14. A great house has two floors. A manor and the castle have three, linked by physical stairs. The castle is a single roofed keep with an enclosed great hall on its ground floor. Newly constructed player homes have empty rooms ready to furnish.
- **Open ground.** A new home requires a one-tile dry, buildable setback on every side and corner and a clear approach to the door. The ground stays open and there is no yard purchase. At the home, choose a separate square to till or a site for a stall. An in-place house upgrade previews the price difference and any construction clearance.
- **Existing homes.** Earlier homes retain their contents, registered plots, cultivated crops, bought stalls and valid saved positions. Saved parcel limits remain readable for compatibility. They no longer enclose or reserve the ground. A smaller historical house can update in place if its foundation and approach fit. When the site is constrained, preview free relocation with its crops and stalls. [Save compatibility](01_ARCHITECTURE.md#state-and-saves)
- **What every house has:**
  - a chest (10–40 slots through manor, 60 in the castle) whose contents survive death and are shared by all your characters
  - a bed for full health
  - a trophy shelf
  - paint
  - an optional teleport pad (1 rune)
- **Upgrades:**
  - The feather bed grants one hour of rested XP bonus. Rest and study each add 2.5%. Learning equipment adds up to 10%. The combined bonus is capped at 12.5%.
  - The garden gives 2 food and 2–3 of the region's material once a day.

### Player furnishings

New houses start empty, with their architecture and stairs ready. Visit the regional woodworker through the town shop, then choose **Furnish** inside a house. Tap the floor or wall to aim, or select a tabletop or shelf. Rotate, nudge and check the preview before placing. Recover a small or obscured item from **On this floor**. Moving a table carries its contents. Picking it up offers to pack the complete group.

Existing houses keep their fitted rooms and previously purchased upgrades. Household storage stays accessible inside empty houses. A placed bed enables sleep, and the crafted study shelf enables study. The display retains the exact item, its condition and ownership. Stacked goods return to their original inventory family and quantities. Items that move to recovery during replacement or abandonment are available under **Household recovery** in the Bag. [Prices and placement coverage](plans/2026-12-07-player-furnishings.md)

### Household farming, harvesting and taming

A world household starts with an empty farm wallet. At an owned home, move gold explicitly between the household and a character's carried cash or bank. The wallet pays to till new squares and pays for growing supplies, wages, market rent, guides and stable stalls. The baker and farm stands pay into that same balance. Households in different worlds have independent plots, inventory, books and operating time.

From the household farm at an owned home, choose a clear countryside square. Tilling a new square costs 100 gold once from the farm wallet. Previously bought plots retain their preparation, and a previously registered rough or clear plot can finish preparation without the new fee. Adjacent squares show aligned diagonal rows. Crops and watered ground show where the work was done. Oat seed costs 3, and planting takes one seed and 1 gold. Water new crops and weed them halfway. Overdue care pauses growth. A ripe crop waits for its SQL harvest. A paid farmhand tends two assigned plots for 12 gold per active workday. At Farming 30, tend adjoining plots together. At 60, a 40-gold furrow waters two plots.

An active workday is 12 minutes of eligible visible play in the household. SQL, menus, character selection and closed sessions pause it. The baker buys five oat bundles per workday at 2 gold each. Eight towns offer individual stalls for 8 gold per paid interval. Sellers carry their own stock, set per-unit prices and recover unsold stock in person. Local reference rates and the 80-gold town spending limit govern sales. An unpaid stand retains its goods for recovery.

Cultivated and wild plants each give seeds plus a sample after a successful SQL harvest. A failed submitted harvest consumes the plant. Silverthorn and glassbell can inflict lethal poison on failure. Previews show the damage and probability. Creature seeds are linked to actual species. Brackwater's Fen Toad carries dusk clover, the Dusk Moth carries duskflower, and Highwatch's Ice Wisp carries glassbell. All three farm skills use the character’s current skill budget. The town nursery offers supplied exercises, with two successful jobs per profession per household workday.

The current Herbalist’s Atlas and Field Guide to Creatures cost 40 and 60 household gold, respectively.

**Planned with Reid Wagner.** Herbalist’s Atlas, Field Guide to Creatures and Fishing Waters each cost five carried gold. Household members retain access to books already purchased in their world. The Dock Cat page is free. Guide sightings and catches are personal to each character. Reports provide a habitat lead and the species illustration. Regional surface battles can drop a sealed field page for an uncommon find. Collect the page from the body and read it from the Bag to open its illustration and habitat report. Firsthand encounters confirm an entry and add a mark to its map. Earlier catches appear with unknown locations. Plant offerings link to Herbalist’s Atlas.

Place each new 2×3 stable stall on suitable open countryside for 400 gold plus necessary clearance. Previously paid capacity remains available alongside physical stalls. Each space holds one animal. Animals assigned to physical stalls appear inside their pens. A ridden mount keeps its space reserved. A companion at home can move to another vacant physical stall.

Approach a wild animal with the required Taming skill, its preferred food and a free stall. The first submitted Tame answer spends one offering and reserves the stall. Graded SQL fills Tamed while each attempt spends Patience. Soothe spends an additional serving of the preferred food to restore Patience. Reach 100% Tamed to stable the animal. If Patience reaches zero first, the animal retreats and frees the reservation. A paid attempt resumes with its original owner and progress. Riding keeps the stall reserved. Named release frees it and preserves discovery. [Taming build and release checks](plans/2026-12-02-regional-taming-and-creature-guide.md)

Duskflower petals dye clothing violet. Glassbell flowers reveal nearby tracks for 90 active seconds or feed a glasshorn. Silverthorn resin protects one piece from the next death for up to 12 active minutes.

**Historical migration.** The [December 3 estate release](plans/2026-12-03-estates-farming-and-hunt-progression.md) records the one-time removal of pre-estate lots, cultivation, stalls, obsolete deeds and unfinished taming offers. Portable goods, household gold, guides and separate riding horses carried forward.

## 11. Dojos

Each town’s master offers a ranked live bout. A character earns the next bout by winning the previous town’s rank, starting with Hesper Coyle in Tallyport. The character starts at full strength, uses equipped attacks and carried healing supplies, and regains their original resources on leaving. The first victory records a personal rank. The main character presents the first seven Trial marks and the Aldermoot rank to enter the Grand Audit. Existing Council winners keep their record. The SQL tournament and its household prizes use their own qualification. [Regional progression and release checks](plans/2026-12-01-eight-region-hunting-release.md)

- **In every town:** sparring students, practice dummies, bouts you can watch, and lessons. Ambient partners face one another on adjacent tiles and trade controlled jabs. The defender recoils when the hand reaches the upper body, and both return to guard.
- **Tournament:** 16 seats, 15 × circle gold to enter, 4 bouts, then the master spars you for the prize.
  - Opponents answer in (22,000 + 900 × answer length) ms × [1.6, 1.4, 1.25, 1.1, 0.95] by bout.
  - Their chance of a wrong query by bout: [0.4, 0.32, 0.25, 0.18, 0.12].
- **Prizes**, paid once per household:
  - champion: 120 × circle gold and a token
  - master: 60 × circle gold, the town's prize item, a bless deed, and a power scroll in towns 5–8
- **Story beats:** masters tell the main about Ilva after losing, and Sorrel leaves a note in the next dojo.

**Onboarding.** Each town's three named students now explain their Circle's techniques, show a worked example and offer repeatable practice. Masters offer mixed reviews. In Tallyport, Davy teaches sorting and ties, Ines teaches top and bottom lists, and Bo teaches duplicate removal. Hesper covers calculations and output names. Ledger → Lessons keeps introduced techniques available for review, with links to practice. Town contracts also introduce the techniques they teach.

All eight dojos follow the foundations and doorways of their painted exteriors. The ground level has a central sparring ring, a practice lane with dummies and the bracket board, and seating by the side. An interior stair leads to a study gallery with shelves, a reading table and a named scribe who opens the Ledger to Lessons for review. Live teaching, sparring and tournament interactions remain downstairs.

Teaching bouts are free and untimed. The first to three scored exchanges wins. Independent correct first submissions win a player's exchange, and executable wrong first submissions win the specialist's exchange. Hints, shown answers and syntax retries are available for practice and do not score. Teaching bouts preserve your gear, supplies, gold, health, mana, stamina, RPG skills and attributes, including when you lose or leave. Correct independent queries can build the existing SQL technique records and earn a first-time command reward that the household has yet to receive.

Readiness advises the player when to try the same techniques in the wilderness or dungeons. A technique becomes ready after three unassisted correct first submissions among its latest four distinct scored attempts, covering at least two structures and two datasets. Independent executable mistakes occupy the window. Exact repeats cannot earn duplicate evidence within the window, and later fresh questions can replace early mistakes. Query correctness supplies power while character skills still govern accuracy and other RPG outcomes.

- Win an untimed technique-training bout with three independent scored successes to learn that dojo’s Techniques for swords, fencing, archery and Magery, regardless of current build. On the required first-day return, Odalys asks for item names, then customer names and cities, then vendor names sorted from A to Z. The third round shows a worked example using the preceding table. Three wins teach the four initial techniques and advance the guide. Guided rounds do not count toward mastery readiness. Optional specialist practice and tournaments have their own rules. Requirements are 50/60/70/80/90/92/95/98/100. Dojos 1–7 teach the first seven thresholds and dojo 8 teaches 98 and 100. [Guided return plan](plans/2026-12-06-first-steps-guided-return.md)

- Common surface Harbor Gulls and Shore Crabs around Tallyport have SQL Circle 0. Each attack, including a learned or rare technique, asks for data from one table using only `SELECT` and `FROM`. Three quarters of questions ask for one named column. The rest ask for all columns with `*`. Their health and meat drops follow the ordinary regional rules. Gilded creatures, lair inhabitants and dungeon encounters use their regular Circles.
- Against foes of Circle I and above, ordinary techniques ask opponent SQL Circle +1; exceptional rare techniques require skill 95 and ask +2. Increasing technique tier never increases that offset. Real Circle IX/X questions combine CTEs, joins, grouping and windows; free advanced practice is available at Aldermoot's dojo. Self support uses the highest engaged opponent's Circle or the local Circle when safe, preventing a harmless selected creature from discounting its SQL.

- Legacy owned/bag combat pages convert once to ordinary technique knowledge. They never grant the new rare techniques. Vendors/general finds retain crafting/covert notes; dangerous live victories in Circles V–VIII have a .3% chance of a rare teaching document. Guaranteed old rare spell pages are removed from new starter/vault rewards by the dungeon adapter. Named gear, gold, seals, story and household prize rules remain. Current saves retain each character’s learned Techniques and loadout.

## 12. Other systems

- **SQL editing:** queries may include line (`--`) and block (`/* ... */`) comments. Format retains comments and quoted names; comment punctuation does not create extra statements. The sandbox shows SELECT results even when the query starts with a comment. Combat controls wrap below the title when needed, and feedback/fishing controls use readable colors on dark panels.

- **Modular walk-in buildings** (`Buildings`, `BuildingView`, `scene_world.js`): all eight regional families use painted structural fronts, posts, corners, side walls, matching upper storeys and joined roof sections. Rectangles, L wings and courtyard plans share their real floor cells and front door openings with collision. Roofs and obstructing walls fade while inside; central courtyards remain open. Regional floors and furniture preserve each town's materials. Tavern, shop and bank keepers stand indoors in all eight towns. Public warehouses, the capital inn, palace and temple have explicit entrances. Small countryside facades and dojo halls use the regional component renderer. The diagonal household build fits regional wall and roof materials to the existing estate foundations and shares the physical door, cutaway and stair systems. Indoor and dungeon stairs use painted regional ascent/descent pieces at existing travel points. All 32 dungeon floors retain authored paving, passages, gates, rewards, expeditions and saves beneath painted masonry, coping and recesses.
- **Aldermoot, the capital:** a walled 160×130-tile city envelope with a ceremonial palace, temple garden, gate, harbour, dense houses and workshops. Six districts are Council Terrace, Temple & Gardens, Grand Market, Merchants’ Quarter, Harbour and Residential Wards. Twelve Grand Market specialists sell distinct existing goods/services at existing prices: Weaponsmith, Armourer, Fletcher, Bookseller, Apothecary, Baker, Fishmonger, Clothier, Carpenter, Stonemason, Jeweller and Provisioner. Additional residents, visitors, messengers and dockworkers populate the streets. The council remains the political authority.
- **Tallyport Harbour:** a working waterfront west of the existing novice town core, with a sea-connected basin, stone quays, three substantial wooden piers, warehouses, cargo props and a separate ferry berth. The Marigold is the large three-masted ship beside the arrival pier; a cog and passenger ferry are also visibly moored. Inspecting the Marigold identifies it. The first-day route and guide identities remain intact.
- **Guided first day** (`GD`, Tamsin): Tamsin introduces herself aboard the Marigold, accompanies the player along walkable surface routes, and waits outside the dojo/dungeon. Her queued speech is tied to the current character/objective, waits until arrival and speaking distance, and waits for encounter/results screens and tutorial popups to close before speaking. Stable guide indices preserve existing progress; switching/loading reconciles her presence.
- **Technique teaching.** Dojo bouts teach combat Techniques. Character development shows which skill and equipment each Technique needs. Optional professional lessons use real SQL and keep a separate record of independent attempts.
- **Journal:** Your next step appears first with a return to Adventure. After the guide, an exercise-count objective becomes a suggestion naming an unfinished exercise and the person to speak to. Expandable sections separate optional local SQL practice and named exercise givers, Trials marks, Ilva’s story pages, completed exercises and basic instructions. Ilva’s notes are distinguished from combat Techniques and crafting/covert notes.
- **First SQL lesson.** Aboard the Marigold, Tamsin shows the three-row practice manifest with name, quantity and destination columns. Read the destination column with a real query and give her the result. Ashore, Odalys strikes a training dummy and introduces two students. Their three exchanges show the source table, the query, the result and the strike for one named column, two named columns and all columns. You can pause, replay or skip the match. Choose your starter action and complete an independent query on the dummy to advance to the green. Reaching the independent dummy practice pays 25 gold once. Ledger → Lessons → First SQL lesson keeps the manifest and examples available. Guided skill actions and Tallyport fishing use the taught selection forms. Casting farther still increases physical difficulty. [First Steps SQL plan](plans/2026-12-06-first-steps-sql.md)
- **Supplies:** Bag lists each food/draught name, quantity and healing effect. Tapping opens an Eat/Drink action and explains full health or unavailable use. Dark bread heals up to 12 HP; Healing Draught up to 30. Only missing health is restored and one item is consumed. Food guidance accepts full health without requiring damage.
- **Reward feedback:** earned gold uses the existing gold-pile icon and actual credited `+amount gold`, including bonuses/rounding, in result panels and positive-gain notifications. Transfers and body recovery retain their own descriptions. Repeated unpaid exercises show no new payout.
- **Story continuity:** `docs/STORY_BIBLE.md` records the cast, chronology, Ledger/practice rules and scene knowledge. Ilva’s archive and Trials can be completed in either order; both together record the council’s public admission and reopening of the archive in the Journal. The light appears forty narrative days after the rescue (`2026-06-14` → `2026-07-24`); there is no wall-clock deadline.
- **Recover:** outside combat, Recover starts a SQL question when mana or stamina is below its maximum. Useful restoration can train Meditation. In Tallyport and Brackwater, Recover doubles its mana return while clear of combat and pursuit. Stamina still gains up to 12. At full resources, Recover directs you to free dojo practice.
- **Question variety:** guided Tallyport combat, skillwork and fishing choose among basic SELECT/FROM projections. Regional activities can select different authored problems within the original Circle and question family, with a preference for structures and datasets the player saw less recently. Before an unfamiliar required technique can affect a committed action, the prompt offers a short explanation and a route to safe practice.
- **Fishing:** a skill and a cast screen. Fishing ripples sit in open water. The player can cast from the nearby bank or pier by tapping the ripple. SQL answers decide the catch, and higher skill unlocks rare fish and sunken things.
- **Card room:** each region has five seated patrons and separate dealers for poker, blackjack and the wheel on the ground floor. The casino footprint is 14×7 in the first seven towns and 28×15 in Aldermoot. Walk to the relevant table to join its game. A 12×8 stable adds stalls, two visible horses and a keeper. Taverns, banks, shops, infirmaries, guildhalls, workshops, dojos and civic rooms receive furnishings and residents suited to their work. Visible business signs have a minimum 44 CSS-pixel tap target and identify the premises and its services. Walk up to the staff or station to use a service. Casino discovery keeps its published ID. Stable discovery uses a region ID independent of parcel coordinates. Town maps include discovered outlying venues. The big blind in Brasswake Hold'em ranges from 2 to 500 gold across the eight rooms. Its six seats surround the felt, with the player's cards nearest the bottom, street wagers beside their owners, and shared cards and the pot in the middle. The action panel offers a one-gold slider and blind increments. Opening shortcuts use big blinds, then pot fractions apply after a raise or on later streets. Choosing a size previews the total until the player bets or raises. Hand history shows the active hand and the previous completed hand in the same sitting, including public board cards, the player’s cards, betting and SQL reads. Players can query hand counts in Brasswake Hold'em, past spins at the Crooked Wheel, and cards already dealt from the Count's blackjack shoe.
- **Aldermoot poker gallery.** The upstairs gallery has ten full-size tables, six chairs at each table and sixteen seated patrons across eight tables. The railing overlooks the games below. Weekday blinds are 1/2, 5/10, 25/50 and 100/200 gold. The Capital Open starts on demand on real Saturdays and Sundays with 60 entrants, a 500-gold entry, 2,000 chips and 10/20 blinds. Six places share 30,000 gold. An account can enter once per weekend. The owning character can resume a saved hand after the weekend. [Room and tournament plan](plans/2026-12-01-aldermoot-poker-room.md)
- **MB-800 Mastery and MB-820 Mastery.** The poker dealer at each card room deals Business Central functional consultant and AL developer questions. Choose any exam area or a mixed draw weighted by its Microsoft outline. The account shares a 0–100 mastery score for each of four functional and six developer areas across all worlds and characters. The exam overview is a weighted average. These scores sit outside the 700-point character budget.
- **Rounds and progression.** The first round per device-local calendar day is free across both games. Later rounds cost 3 gold. Both games and all characters share five starts per town per day. Opening a round consumes its seat and saves its question and answer order on the paying character. A returning player can finish it at a casino. A correct easy/medium/hard answer adds 0.5/0.8/1.2 area points and awards 4–6/6–10/10–16 gold. An incorrect answer deducts 0.5/0.4/0.3 points, with a zero floor. Correct easy answers have a 10% bandage chance and medium answers a 10% regional-material chance. For correct hard answers at area mastery 70 or higher, the rare weapon chance is 0.1%, scaled to the highest equipment tier carried or banked. A full bag uses ordinary overflow resale.
- **Study and review.** Area scores below 20 deal easy cases. At 20, 40 and 70 the easy/medium/hard shares are 65/35/0, 30/50/20 and 20/40/40 percent. Eligible draws favor unseen questions and revisit missed material. Each answer explains the decision and links to Microsoft Learn. Ledger → Exam practice keeps first-answer accuracy by area and free review of past mistakes. Questions and explanations are packaged for offline play. Opening an external reference requires connectivity.

- **Rivals:** one per region, who duels you or steals from you.
- **Luck:** gear luck + 3 per streak step, up to 10 steps.
- **Gifts from Great Truths:** gold 10%, luck 10, damage 10%, learn 15%, defence 8%.
- **Bank:** 60 item slots per character.
- **Learned commands** (`CMDS` in quests.js, `A.cmds`, shared within each world):
  - The Commands panel on the query keyboard lists only commands you have been taught. Symbols are always there: `,` `*` `'` on top, and a Symbols button for the rest (`( ) % . ; || + - /`). You can always type any command with the letter keys.
  - **Taught:** opening a lesson (a contract with a lesson, or the intro's Lesson 3 once the blanks are right) adds that lesson's commands to the panel, with a toast "New in Commands: ORDER BY". About 39 lessons add commands.
  - **Learned:** the first correct query (exercise, fight, duel or cast) that uses any command from a lesson marks it learned: toast "Learned ORDER BY! +1 Hint Key" and one Hint Key, once per lesson in each world.
  - Hero tab → "Commands learned · n of 39" lists them; untaught ones show "?".
  - Supporting characters share their world's list. Existing characters were filled in from lessons already seen or done. Lesson examples also add taught command tokens to the keyboard. Prior lesson and command progress can mark related techniques introduced.
- **Sound** (`src/audio.js`): contextual fantasy-game music and generated effects; the complete classical refresh is verified at `e6075e4`, tracked in the [batch plan](plans/2026-11-25-classical-audio-batch.md).
  - Music: acoustic classical strings and woodwinds, with no requested percussion or modern backbeat. The 28 tracks/cues cover eight towns, eight dungeons, four wilderness region pairs, regular/Examiner combat, title, tavern, dojo, card room, victory and death. Combat/dungeon/title keep priority; dedicated venue themes return to the correct location when the venue closes. Outdoor theme candidates settle for five continuous seconds; returning cancels them. Title music starts after a user gesture.
  - Tracks crossfade over 1.6 seconds; combat/cues enter with a shorter handoff. Location/venue music resumes at its saved position after combat or a cue; combat restarts. Victory/death play once before resuming the location. Music and effect mute stay independent. With music muted, generated victory/death cues can play through effects; cold/failed samples retain immediate synthesis feedback. Hidden tabs stop playback and cancel effect loads. Two decoded music tracks are cached. At most two music requests run together so combat/cues can take priority without cancelling a healthy location download; obsolete completions never interrupt the current context.
  - Effects: prepared samples cover varied sword/fencing/bow attacks, hit/hurt/miss, eight creature voice families, healing, transactions, rare rewards, query grades and quiet clicks. Crafting distinguishes smithing/alchemy/failure; fishing distinguishes casting/catch/empty line. Footsteps use quiet surface-dependent samples for grass, dirt, sand, snow, wood and stone. Grass remains softer than dirt. The four variations per sample family and mixer gains are recorded in 03_ART_STYLE.md. Doors distinguish opening and closing. Failed purchases and quiet passive recovery retain their current behavior.
  - Magic retains all eight spell identities and existing rare emphasis. Cast and impact samples are separate; spells/arrows still travel 0.26 seconds before hit/miss presentation. Misses fizzle; healing stays separate from damage flashes. No progression, damage or save rules change.
  - Subdued harbour/market/hearth/cave/drip/draft cues play at existing 10–17 second active-world opportunities, with the shared seven-second cooldown. They stop across context changes and obey effects mute; continuous ambience remains planned.
  - Effects use a 24-entry/4 MiB LRU, at most two downloads, 16 queued requests and 12 sample voices. Cold samples give immediate synthesis, load for a subsequent event and never produce delayed duplicate feedback. Frequent world cues remain throttled.
  - Settings → Sound gives music and effects separate 0–100% sliders beside their on/off switches. Defaults are 45% for music and 70% for effects. The sliders update the live mix. Muting preserves the chosen level, and both settings are saved on the device. Audio unlocks on touch or keyboard input. The game requests an iOS 17+ playback session. Subjective listening and physical iPhone silent-switch behavior remain unverified.

### Professional work

Workbench Carpentry crafts storage chests (6 regional materials, difficulty 25), feather beds (12, difficulty 45) and study shelves (8, difficulty 35). Inscription crafts prepared spell scrolls (3, difficulty 30). Regional work adds five difficulty per later region, capped at 95. Success consumes full materials and creates the furnishing/scroll; spoiled work consumes half rounded up. Install furniture through the actual owned-house panel. Chests add ten storage slots up to five crafted expansions; beds use the existing well-rested effect; shelves grant the study XP bonus for ten minutes and can be used again after it expires. Existing paid house upgrades remain available.

## Landscape play and character menus

The play surface centers the character during free movement. The joystick sits on the left and actions and their customizable slots sit on the right. In landscape exploration, Bag, Skills, Journal and Ledger sit at the lower right and move to the top bar during conversations and house placement. Pinch the world camera from normal view up to twice its normal scale. The menus and controls keep their size. Tap the minimap to open the map. People and creatures are passable to the player. Walls, water, fixtures and locked encounter doors still block movement.

Startup shows a full-screen loading cover while the shell prepares the title. Optional title music can finish loading in the background. The picker puts world choices above their roster and shows local saves before Ledger and regional art finish. World selection starts a quiet preparation strip. Character entry shows a full-screen progress bar and returns to the roster with Try again if a required load fails. Later regions load on approach. The picker also offers manual save, backup, restore and offline download.

Tap an outlined creature nameplate to select it. Selection shades the nameplate red. The action rail shows when moves can be used. Pressing the equipped Attack or Spark runs toward the selected creature when positioning is the only missing condition. It opens the SQL prompt from a valid position. Manual movement cancels the approach. Area music continues through ordinary fights. Active boss fights use the boss theme.

Battle SQL fills the viewport. The question spans the top, Commands, Tables and Help open from the left, the editor sits on the right, and the keyboard is centered below. In Tables, tap a name to insert it or tap Fields to browse its columns and preview rows. Help opens with relevant SQL explanations and examples on unrelated tables. Reading that reference leaves readiness credit intact. Requesting the question tip, query shape or answer counts as assistance where the encounter offers those controls. Common punctuation and Symbols sit beside the keyboard. Run and the action name share the lower right.

The Bag shows the paper doll and worn slots on the left, with item icons, supply counts and gold on the right. Tap an item to inspect, equip or use it. Skills, Techniques and Stats have compact tabs. Skills are grouped into Combat, Magic, Crafting & Gathering, and Thievery. Techniques are grouped by discipline and display their training requirements. Hide is under Utility and can be assigned to an action slot.

## 13. Planned, not built

- Boats beyond the existing ferries remain deferred.
- Duel opponent speed needs playtest tuning.
- Mining, lumberjacking, cooking, scouting, poisoning, mace fighting, wrestling and bard disciplines remain deferred.
- **Further sound effects:** continuous regional ambience, occasional idle creature calls and separate creature death voices remain planned. Town/dungeon/wilderness, combat/title and victory/death music plus occasional contextual ambience are built as described above; dedicated venue themes now play.

## Boat intro

A new main character is hauled aboard the Marigold after choosing their name, former profession and appearance. Reply to Tamsin with the name from creation. An older arrival checkpoint still awaiting a name offers a text field. Tamsin recognizes the character’s reputation from merchant crews and puzzles over a crossing that normally takes weeks. New arrivals come from Sunspire, and older characters keep their established homeland. Walk on the diagonal deck, meet Tamsin and complete the cargo lesson during the three-day journey. Walk across the gangplank to land and begin the dojo objective. Tamsin introduces Odalys Brine, Corin Hale and the Trials. [Marigold plan](plans/2026-12-06-first-steps-marigold.md)

**Onboarding.** Before landfall, Tamsin introduces the Map, Bag, Skills and Ledger. The current control pulses until opened and has a steady outline when reduced motion is enabled. Tap the minimap to see her coastal chart. Close each view with × to return to the deck. The cargo editor temporarily hides the deck conversation and keeps the boat at the cargo checkpoint until you give Tamsin the query result. You can resume a saved draft or result. Ashore, the Journal shows the next objective and the dojo compass points along the walking route. Older dock checkpoints from the opening walk, run and talk steps resume at the dojo objective. Choosing to skip the arrival continues directly to the dock once it is ready. A failed required load preserves the last saved ship checkpoint.

## Reid’s outdoor lessons

Planned for the coastal exploration release. After the first Odalys SQL lesson, Tamsin points out Reid Wagner at Tallyport’s nursery. Meet Reid for four independent jobs. Gather wild oats and show the baker the bundle, equip Tamsin’s starter fishing rod and cast from the pier, water the row named on the nursery care sheet, or brew a Healing Draught at the Harbour Workshop using its supplied pattern and stock. A real prior pier cast counts. You can pause a lesson and return when you are ready. If the household has used its Farming jobs for the day, watering the teaching bed still completes the lesson as unpaid practice. Tap the dock cat to open its free illustrated guide entry. [Lesson plan](plans/2026-12-08-reid-lessons.md)

## Decision log

- 2026-12-08 (planned): Keep book entitlement at household/world scope. Record field reports and firsthand encounters on the active character, and retain legacy catches with unknown locations. Sealed pages collected from regional battles grant a personal report when read. [Field guide plan](plans/2026-12-08-reid-field-guides.md)

- 2026-12-08. Planned. Store outdoor lesson progress and the starter rod on the character in the active world. The rod has its own equipment control. Use normal Harvesting, Fishing, nursery work and Alchemy settlement for the lessons. A household that has used both paid Farming jobs can still water the shared bed for lesson credit. [Lesson plan](plans/2026-12-08-reid-lessons.md)

- 2026-12-08. Outcome-based levels, first-level guidance and the household SQL curriculum shipped together. The new era opens three empty households without changing earlier save storage. [Verified release](RELEASE_HISTORY.md#level-based-progression-and-illustrated-human-combat)

- 2026-12-07. Tie Tamsin’s Skills introduction to XP and the HUD level badge. Cue each character once at the first earned level-up and guide point investment through Character development.

- 2026-12-07. Casey approved character levels and a shared professional SQL curriculum. Completed outcomes award RPG XP, characters choose where to invest points, and households share SQL history earned in the new era. Casey chose a fresh start for existing players. [Design and validation](plans/2026-12-07-character-progression-and-sql-curriculum.md)

- 2026-12-07. Give [ambient dojo partners](plans/2026-12-07-ambient-dojo-contact.md) legal adjacent ring positions and time the recoil to the painted hand contact.
- 2026-12-07. Player furnishings start new houses empty, preserve old furnished rooms and let characters place their own inventory. Confirm the placement against usable floor, wall or support space before taking items from the Bag.

- 2026-12-06. First Steps teaches the manifest query aboard the Marigold, introduces basic selection through a dojo match and keeps the required return and entrance guardian within the taught forms. Implemented locally. [First Steps SQL plan](plans/2026-12-06-first-steps-sql.md), [Guided return plan](plans/2026-12-06-first-steps-guided-return.md)

- 2026-12-06. The Marigold uses Tallyport’s diagonal projection. Walking across its gangplank lands the character and starts Tamsin’s directions to Odalys at the existing dojo guide step. Early dock checkpoints also resume at this step. [Implementation and verification](plans/2026-12-06-first-steps-marigold.md)

- 2026-12-06. The regional release removes estate expansion and perimeter fencing. Land around the house stays open. Each new tilled square has a single 100-gold fee, physical stalls retain their pricing, and saved plots and stall benefits carry forward. [Verified release](RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion)

Dated decisions and proposals are historical records. Refer to the current sections above and [release history](RELEASE_HISTORY.md) for shipped rules and evidence.

- 2026-12-06. Use the same creation hairstyle labels for every skin tone. Keep the name field in the visible panel during native keyboard edits. Implemented locally for First Steps. [Builder record](plans/2026-12-06-first-steps-creation-hair.md)
- 2026-12-06. Use the shared human actions for dojo sparring and retain the named students and their looks as roster data.

- 2026-12-05. Start character creation with name and class, then show a turnable appearance preview. The Marigold dialogue uses the saved name and the standard guided introduction stays available after landfall.
- 2026-12-05. Show the destination floor and combat Circle on measured dungeon stairs. Keep attack coaching out of combat labels and charts. Creature pose, projectiles and impacts supply the cues.
- 2026-12-05. Assign included estate ground in the placement quote. Offer optional fence handles and one-tile nudges, with extra connected land and clearance priced before confirmation.

- 2026-12-04. Give ordinary hostile families readable preparation and release. Resolve creature shots on arrival with physical cover and stagger nearby signature casts that can see one another. Calibrate the Ashwing fireball and Glacier Seer ice bolt independently of melee and skill progression. [World creature combat](plans/2026-12-04-world-creature-combat.md)

- 2026-12-04. Casey chose two-step character creation with a standard build for new characters, plus full-screen startup and character preparation so players can tell when the game is ready and when their selection has registered. Implemented locally for the coordinated release.

- 2026-12-04 — Preserve the 32 floor identities and story, seal, cache and SQL rules through the measured redesign. Let travel teach the layout through landmarks, clear crossings and short optional detours.

- 2026-12-04. Diagonal households keep their original foundations, doors, lots and saves. The optional fence editor preserves automatic placement and lets players buy extra connected dry land at the existing rate. [Implementation and catalog](plans/2026-12-04-diagonal-households.md)

- 2026-12-04. Planned a world-wide creature combat review covering roaming encounters, outdoor hunts, lairs, all 32 dungeon floors and special fights. The build will use existing species and test damage and healing across skills and builds. [Scope and acceptance checks](plans/2026-12-04-world-creature-combat.md)

- 2026-12-04. Tallyport’s charts rotate on a top-down plane. Projecting signs open service information and the dojo gallery and bank stairs require a clear landing. Nearby nameplates leave room to tap other characters. [Tallyport streets and interiors](plans/2026-12-04-tallyport-streets-and-interiors.md)

- 2026-12-04. The Tallyport camera update adds camera-only pinch zoom and an adjustable foreground reveal. Settings stores the reveal size and strength on the device. Learning a Book of Shadows page reserves the Steal action in the basic action bar. Its availability follows the selected target, reach, line of sight and theft opening. [Release plan](plans/2026-12-04-tallyport-camera-polish.md)

- 2026-12-03. Adopted the measured Tallyport plan for the rebuild. Its 18 lots share the existing world grid. Entrances, furnishings and stairs occupy surveyed positions, including the two approaches to the round training hall. See [town design](TOWN_DESIGN.md).

- **2026-12-03 · Monster families and larger hunting grounds.** Add 20 repeatable variants across Tallyport, Brackwater, Haverly, Four Fords, Cinderwick and Aldermoot. Expand nine hunting floors and two camps, with readable dragon breath arcs and ordinary methods for earning loot and practice. [Build and checks](plans/2026-12-03-monster-families-and-larger-camps.md)

- 2026-12-03. The purchasable Aldermoot castle uses a continuous roof over an enclosed great hall, with two upper floors reached by the existing stairs.

- 2026-12-03. Casey requested a one-tile band of usable ground around new estate foundations so the fence has room outside the house. The band counts toward the included yard. Existing parcels keep their saved limits. [Fence and setback plan](plans/2026-12-03-estate-fence-and-setback.md)

- 2026-12-03. Casey chose a 5×5 cottage and preserved the 18×14 castle interior as its exterior footprint. The estate implementation uses the 7×6 homestead, 9×7 great house and 12×9 manor for a progression in furnished space. Coastal lots preserve their included yard area and keep the waterfront open. Existing estates that cannot expand safely can use free relocation.

- 2026-12-03. Casey selected the exponential 30-monster benchmark at 99→100, approved the loot direction, requested higher housing prices and authorized a one-time reset of existing estate property. The release shipped its tested prices and an individual generated exterior for each of the 32 town houses and the capital castle. [Closed estate and hunt plan](plans/2026-12-03-estates-farming-and-hunt-progression.md)

- 2026-12-02. Regional taming assigns a companion stall to each new regional species. River Otters take a Marsh pike caught using the normal Brackwater fishing action. Other offerings use the existing supplies and crop inventories. [Taming build plan](plans/2026-12-02-regional-taming-and-creature-guide.md)

- 2026-12-02. Players can start and continue playing with the phone upright or sideways. Rotating the phone keeps the current activity open.

- 2026-12-02: Casey chose reading-first Ledger entry, a separate Settings gear, and labeled landscape exploration controls beneath the combat actions. [Phone UI plan](plans/2026-12-02-phone-menus-and-ledger.md)
- 2026-12-02: Casey assigned the encounter, wildlife, habitat art and guide to the taming agent and reserved deployment approval for that build. The December 2 updates chat owns the exploration menus and reading-first Ledger. [Taming plan](plans/2026-12-02-regional-taming-and-creature-guide.md) · [Phone UI plan](plans/2026-12-02-phone-menus-and-ledger.md)

- 2026-12-02: The standalone profession build adds an explicit world treasury and a 12-minute active workday. Farm, wild harvesting, market and stable outcomes use the shared world save. Existing personal banks and horses retain their owners. See the [farm implementation plan](plans/2026-11-29-farm-professions-technical-spec.md).

- 2026-12-02. Casey asked for a slightly stronger footstep mix, quieter default music and separate volume controls beside the existing switches. Footsteps gain 20% over the wilderness release. Music defaults to 45% and effects to 70%. Muting keeps the selected level for that device.

- 2026-12-02 — Casey approved all 24 wilderness sites and requested the battle SQL workspace for playable queries, including lockpicking. Raised rock paint must clear bridges and protected sites, with matching collision. Footsteps get a modest surface-dependent boost. [Implementation plan](plans/2026-12-02-wilderness-camps.md)

- 2026-12-01 — The gameplay update builds eight curated entrances with dry approaches and protected road connections. Collected rare dyes become consumable loot. Map zoom expands the viewport, the paperdoll accepts equipment drops, and road signs mark the outgoing paths for ten seconds. Conversation reach increases to 1.75 tiles for eligible dialogue.

- 2026-12-01 — Planned the eight accepted dungeon entrance designs, consumable dye pickups, expanding map viewer, paperdoll equipment drops, road-specific signposts and longer conversation reach. [Gameplay notes build plan](plans/2026-12-01-gameplay-notes-build-plan.md)

- 2026-12-01. Casey set a full-size table requirement for Aldermoot’s poker gallery and asked to see the downstairs casino through an opening like the ones in the dojos.
- 2026-12-01. Casey requested a second floor at the capital casino with weekday cash tables and a ten-table tournament on real weekends.

- **2026-12-01 · Eight-region hunting candidate.** Align story keepers, Examiners and ranked dojo fights with useful regional hunting. Apply 2.35× eligible primary combat practice below 100, with 3.25× for on-tier Cinderwick prey and 3.35× for on-tier Highwatch prey to smooth the largest pacing gaps. The Brackwater cartographer teaches players to clear the extra Marsh Goblin first. Dojo progression, the Grand Audit and repeatable named finds record per character. [Implementation and release plan](plans/2026-12-01-eight-region-hunting-release.md)

- **2026-12-01 · Local Dev follow-up.** In Tallyport and Brackwater, a successful Recover between fights can restore twice its normal mana, capped by the character's maximum. A pursuit or ranked bout uses the regular recovery amount. A correct attack that lands weakly on an exceptionally strong regional guard explains the mismatch and how to leave. [Recovery, guard feedback and simultaneous-pull study](plans/2026-12-01-recovery-and-extra-pulls.md)

- **2026-12-01 · Local Dev experiment.** Tallyport and Brackwater use measured keeper and ranked-dojo difficulty to encourage regional hunting. Local cartographers offer free hunt recommendations and a waypoint. Dungeon signs distinguish physical floor from combat Circle. Pair campaign wins and earned loadouts with independent attempts on the same character before extending the tuning to another town. [Study and current limits](plans/2026-12-01-two-region-dev-slice.md)
- **2026-12-01 · Regional hunting plan.** The Tallyport and Brackwater Dev study supports keeping the early skill curve, doubled safe mana recovery and weak-hit advice as the reference for the next comparison. The plan calls for testing target order, independent starting health and SQL accuracy, and a third patrol during retreat before widening combat tuning. Haverly through Aldermoot retain projected targets pending earned keeper and ranked-dojo journeys. [Full build plan and measured early milestones](plans/2026-12-01-hunting-progression-and-cartographers.md)

- 2026-12-01. Casey renamed the six-seat game Brasswake Hold'em. The table gained street-aware sizing and a previous-hand recap modeled on online poker rooms.
- 2026-12-01. Casey approved full MB-800 and MB-820 casino study games with selectable exam-area mastery, repeat practice, correct-answer prizes and a shared daily town allowance.

- 2026-12-01. Align each town’s wilderness, story-keeper route and ranked dojo to the same expected damage skill and earned gear. Players can prepare by improving their existing weapon or spell discipline. A new move is optional. Compare sustained hunting, coin, item rarity and equipped enchantment levels on the same character at every regional checkpoint.

- 2026-12-01. Plan regional difficulty around earned fighting skill. Keep dungeon descents open, use roughly 95 as a Council balance target, and extend optional deep hunting toward 120 using the existing SQL curriculum. Measure skill, spendable gold, gear affordability and return-trip survival together before implementing new rates. Casey revised the plan toward a slower campaign and progressively harder ranked victories. The proposed final dojo defeats skill-85 builds with decent gear and challenges 95+ specialists in strong gear. Skill 45 cannot win the Council, and an unblocked high-tier hit downs a poorly equipped skill-50 character.

- 2026-12-01. Casey chose one fixed conversation panel for all world speakers. Long passages and sets of replies can be paged without scrolling the speech. Steal belongs on the same action bar as Attack.

- 2026-11-30 playtest. Use the painted object or its name for nearby interactions. The December 1 decision above supersedes this release’s overhead dialogue placement. Keep chart actions beside their selected pins. Cross dungeon thresholds by walking. Make close hostile packs dangerous while preserving time to think during SQL. Healing is immediate with one optional 25% SQL bonus. A completed wrong answer shows a correct solution in Details.

- 2026-11-30: Casey approved a 40% height increase for painted mountain ranges, peaks and ridges wherever the existing roads, entrances, sites and walking routes keep their clearance.

- 2026-11-30: Casey confirmed that exposed flat gray rock is ordinary walking ground. Raised cliffs, mountain ranges and boulders block movement where their painted silhouettes cover the ground.

- 2026-11-30 — Casey requested distinct town squares, historically grounded boundaries, central banks and casinos, and continuous roads from neighboring towns and ferry landings. The eight-town plan records the proposed layouts and verification.

- 2026-11-30 — Casey chose a fresh-game baseline for the town redesign. Verify saves and waypoints created on the redesigned streets.

- 2026-11-30: Casey asked for followable regional adventurers, a larger persistent roster, four-floor skill bands, real cargo and shop and bank stops. Theft triggers a full-speed chase and can lead to a fight. The player and adventurers reserve their own monster targets. The [regional adventurer plan](plans/2026-11-30-regional-adventurer-lives.md) records the local routes and release checks.

- 2026-11-30: Casey requested zoomable charts with direct marker waypoints and a compact searchable directory, timed overhead NPC identification, and dojo interiors that follow their exterior designs. Dojos use ground-floor training zones and a study gallery above.

- 2026-11-30 — The four-floor dungeon and economy release uses fixed species profiles, one useful-health allowance per creature life, and separate story and daily vault rewards. The banker confirms the deed quote, and previously paid deeds redeem at their recorded shape and material. [Build and test plan](plans/2026-11-29-combat-progression-loot-and-homeownership.md)

- 2026-11-29: Show creature-specific weapon bonuses directly in item details so players can read them without selecting a target.

- 2026-11-29: Casey set the build handoff at an owned, placed house. The profession build owns household funding, farm time, tile purchase and saves, creature seed-drop integration and the player journey from first planting to mounted tame. [Standalone profession plan](plans/2026-11-29-farm-professions-technical-spec.md)

- 2026-11-29 — Removed the personal chart heading and moved its view controls to the left to recover chart height. The routed waypoint now turns in a fixed position next to its distance. Surface foot traffic leaves the compass visible.

- 2026-11-29: Casey requested front-facing entrances, dry foundations, offshore fishing ripples, more detailed local maps and eight-direction creature mobility in a single release. Fishing sites retain their discovery and catch identities.

- 2026-11-29: Casey requested one build plan for slower regional combat progression, higher house prices, hostile loot and the complete farm profession. The final planned combat rate is 60% of the original heavy-grind proposal; existing encounters supply the practice. Circle ceilings apply per trained skill. Proposed house prices double the previous design targets.

- 2026-11-29: Casey added rentable farmers' market stands in every town square so households can sell their crops and seeds over time, restock by hand and judge wages against what their farms can earn. Sellers choose prices independently at each stand because local scarcity affects what buyers will pay and higher prices take longer to sell.

- 2026-11-29: Casey added crop maintenance and salaried farmhands to the farming plan so players can care for crops themselves or hire workers to do the tending.

- 2026-11-29: Casey chose species-specific food and SQL requirements for taming, regional map overlays in two field books, and individually purchasable stalls with release and retained species discovery. Casey also chose a single harvest action with paired seed and sample rewards, loss of the plant on any failed harvest and potentially lethal poison from certain rare species.

- 2026-11-29: Add mounted and on-foot hunters to ordinary surface encounters. Their battles can kill either participant, and a thief can risk one attempt at their belongings.

- On November 29, 2026, Casey approved keeping the Tallyport dojo in place where the Map Room can get a clear street entrance. The placement rule protects doorways in all eight towns, and tree fades and signage reflect obstacles and services that players can see.

- 2026-11-29: Casey chose paired entrances and themed floor transitions for a single release of all seven remaining dungeons. Preserve the floor order, earned rewards and curriculum. Connect each optional SQL record to an environmental clue the player can also discover by exploring. [Seven-dungeon plan](plans/2026-11-29-seven-dungeon-overhaul.md)

- 2026-11-29: Casey chose an immediate loading view, a responsive world picker and deferred scene entry. One press of the equipped basic attack approaches a selected creature when it needs range. Ordinary fights retain area music. Battle Help provides free reference and clearly marks optional task assistance. [Build plan](plans/2026-11-29-startup-combat-and-dialogue-polish.md)

- 2026-11-29: Bilge now leads the dungeon redesign as a complete three-floor slice. The authored approach, cargo record, working quays and hearing court express what the harbor was used for. Keep existing progression and payouts, and use landscape as the supported touch play orientation.

- 2026-11-29 — The fitted appearance release gives players six haircuts and three skin tones. Towns weight the three skin tones directly. Brackwater favors Dark, Kell and Highwatch favor Light and blond hair, and Aldermoot uses even weights for general residents. NPCs use both body defaults. Named residents keep their authored appearance between scenes and older residents can have gray or white hair. [Fitted appearance plan](plans/2026-11-28-fitted-character-appearance.md)

- 2026-11-29: Common surface Harbor Gulls and Shore Crabs use Circle 0 questions with one named column or an occasional whole table, even with advanced attacks. Their physical combat and loot still use the regional tier.

- 2026-11-29: Blind Tally seats the player and five regulars around the card-room table. The betting panel sits alongside the hand so chips, cards and legal actions are visible together.

- 2026-11-29: Battle table names insert directly, and Fields opens the column list. Touching the query positions the caret. Native typing uses the explicit keyboard switch. Game keys accept repeated taps independently and preserve the SQL draft across keyboard switches.

- 2026-11-29: Fit the usable dojo, counting house and card room to their painted foundations in all eight towns. Remove the decorative lighthouse from Tallyport Harbour.
- 2026-11-28: Casey approved the regional landmark materials and records cellars in all eight banks. SQL concepts describe query knowledge and combat techniques describe learned moves. Creature silhouettes have a minimum of half an adult hero’s standing height, with a subtle contrast edge and nearby Circle badge.

- 2026-11-28 — Creation has two hairstyles per body. NPCs use their body's default with varied skin, hair color, clothing color and wardrobe. Older residents can have gray or white hair. [Character art plan](plans/2026-11-28-standard-character-art.md)

- 2026-11-28: Casey requested that Tamsin use the same dialogue presentation as other named NPCs and that her walkthrough reflect the approved landscape controls. [Build plan](plans/2026-11-28-battle-workspace-and-world-input.md#intro-preview)
- 2026-11-28: Casey moved quick SQL punctuation and the Symbols toggle into their own rail beside the battle keyboard, leaving room for the learned Commands list. [Build plan](plans/2026-11-28-battle-workspace-and-world-input.md#compact-menus-preview)
- 2026-11-28: Casey approved combining the battle Tables and Columns tools and removing the repeated pane headings to save vertical space. The Tables tool opens the question's table automatically when there is exactly one. [Build plan](plans/2026-11-28-battle-workspace-and-world-input.md#compact-menus-preview)
- 2026-11-28: Casey approved slim character tabs, skill categories, discipline-based Technique groups with existing skill requirements on the cards, and distinct Columns and Tables icons for battle SQL. [Build plan](plans/2026-11-28-battle-workspace-and-world-input.md#compact-menus-preview)
- 2026-11-28: Casey requested a smaller Bag, Skills and Techniques interface with detail on tap. The Bag now uses worn gear slots for headwear and outfit changes. [Build plan](plans/2026-11-28-battle-workspace-and-world-input.md#compact-menus-preview)

- 2026-11-28: Casey requested a startup progress bar before character selection and movement through people and monsters. Nearby creatures use tappable nameplates so selection can lead directly to the action rail. [Build plan](plans/2026-11-28-battle-workspace-and-world-input.md)

- 2026-11-27: Casey moved Journal to the top icon row, centered the joystick down the left edge and raised the right-side actions to the top bar for thumb reach.

- 2026-11-27: Casey approved the landscape release with a tappable minimap and a combined equipment and inventory Bag. Any character can practise Hiding and assign Hide to a shortcut alongside learned Techniques. [Landscape controls and Bag plan](plans/2026-11-27-landscape-controls-and-bag.md)

- 2026-11-27: Casey chose landscape phone play. Keep the character visible beside dialogue and action SQL, and let text wrap or scroll at readable sizes.

- 2026-11-27: Published the coordinated landscape interface, four-slot Technique Book, Magery/live-combat rules and 28-floor spatial redesign after the complete required gate. Current sections describe shipped behavior; [release history](RELEASE_HISTORY.md#landscape-techniques-live-combat-and-dungeon-redesign) records exact UTC identity, automated/public checks and remaining validation.

- 2026-11-27: Implement the landscape shell, persistent top-right resources, four stable technique slots, Technique Book and on-demand SQL/reference views against the authoritative gameplay adapter. Keep portrait/short-height fallbacks, preserve actor/world geometry during rotation and prevent action controls from covering paused activities. Publication remains gated by the combined plan.

- 2026-11-27: Casey authorized globally paused SQL/live movement, discipline-sensitive recovery, LOS/aggro/natural escape and per-character dojo Techniques/Magery. Owning sections now describe candidate source instead of obsolete exchange/page rules; the gameplay plan records focused evidence and the UI coordinator owns publication.

- 2026-11-27: Casey authorized unique dungeon layouts independently of the combat prototype. Preserve story/floor/seal/keeper/starter requirements while introducing regional circulation, real cover, scale contrasts and return routes. Reuse approved art; combat dimensions remain tunable. Per the coordinated technique transition, future starter/vault rewards no longer create guaranteed legacy rare Spell pages; other loot and story rewards retain their existing rules.

- 2026-11-27: The coordinated dungeon candidate consumes shared live enemy profiles and sight/fire rules rather than the former caster response-round count. Retain dungeon health/difficulty, rewards and progression; geometry and revision-2 migration remain candidate behavior until the coordinator verifies and publishes the combined build.

- 2026-11-27: Casey requested loot that fits each enemy. Use explicit species profiles for wildlife, hostile beasts, magical creatures, constructs and carriers; bonuses and theft obey the same restrictions. Preserve chest and earned challenge rewards, and keep the guided equipment upgrade with Tamsin.

- 2026-11-26: Casey requested a full build plan for landscape battle presentation, four equipped Techniques and the Technique Book. Keep HP, mana and stamina visible at the top right; put Tables/Help with the question and use Commands/Fields/reference views in place of letter keys while preserving the SQL draft. Record live-world combat integration and unresolved baseline actions, technique/Magery rules and migration as dependencies. This records planned design only and does not authorize implementation or publication; the [build plan](plans/2026-11-26-landscape-battle-ui.md) owns execution status.

- 2026-11-26: Casey requested one character entry in the bottom-middle Hero control, clearer numerical practice gains, an explained ability-page purchase, vendor-only individual sales, and a journal led by the next action. Keep equipped/named gear protected, review exact goods before selling, and separate optional/reference records from current guidance. Character artwork and locomotion are assigned to a separate task.

- 2026-11-26: Keep boat-intro actions outside the scrolling dialogue so new players can see how to continue without discovering hidden controls below long text.

- 2026-11-26: Released six body profiles, fitted equipment/materials/dyes, matching frontal dolls, authored NPC builds and corrected source walk/run/sitting/battle actions. Preserve physical world dimensions and account-v9/character-v8 compatibility; release history owns verification scope.

- 2026-11-26: Casey chose the full painted body/clothing/action/paper-doll system, with average, muscular and heavy profiles for both sexes. NPC builds must be based on who the person is; authored choices do not change statistics. Keep cloth dye separate from actual armor, glove, boot, headgear and weapon material colors. Use the selected quieter Mixamo walk/run cadence and preserve existing doors/furniture. Release evidence is tracked in the painted character plan.

- 2026-11-25: Casey approved implementing and publishing the reviewed onboarding and dojo plan. The released implementation gives new arrivals a fixed Sunspire origin, teaches the five-tab tray aboard the Marigold, and adds free specialist practice and advisory household readiness in all eight towns. Question selection follows existing regional and encounter identities. The closed plan links verified release evidence.

- 2026-11-25: Released equipment/material/craft/magic comparison and enchanting, riding horses, lived-in premises/signs/terrain, curated heads, Home Screen icons and verified deletion at `f8dc391`. Current sections describe shipped behavior; [release history](RELEASE_HISTORY.md#equipment-horses-and-lived-in-towns) and the closed coordinated plan retain evidence and limits.

- 2026-11-25: Casey requested a full plan before development for boat-wide navigation orientation, an incomplete map, dojo SQL specialists with safe repeatable practice, question diversity at the current learning level and removal of the homeland picker. Preserve the journey's story significance and omit a player label. The initial plan held implementation and publication until Casey approved the work.

- 2026-11-25: Released the complete classical music/effect batch at `e6075e4`: all 28 music entries and 64 effects, with prior landscape/recovery preserved. Core, 63 selected CI browser cases, Pages and six hosted flows passed. Independent source/HTML and all 92 served audio hashes matched. The closed batch plan and release history retain exact evidence, prompts and subjective-listening/physical-device limits.

- 2026-11-25: Casey expanded the unpublished Tallyport trial to all 28 music entries and 64 effects. The classical batch preserves every context, event hook, sound preference, cache bound and save rule; strings and woodwinds replace the score's earlier percussion palette. Generate/download the whole batch before game integration, then publish together after technical/browser checks. The [batch plan](plans/2026-11-25-classical-audio-batch.md) records release status and listening limits.

- 2026-11-25: Casey requested a single Tallyport music test with the approved classical strings/woodwinds brief and no percussion. The candidate keeps town routing and independent music/effects preferences; other town, venue, wilderness and battle tracks stay unchanged. Published status and verification belong in release history.

- 2026-11-25: Verified the whole-world living-landscape release at `3c80162` with core, all 495 browser cases and six CI hosted flows. Physical navigation, saves and gameplay RNG remain intact. Current descriptions now mark the vegetation kit as shipped; the plan and release history retain the exact hash, repaired fixture failures and hosted CDN availability limits.

- 2026-11-25: Managed orchard rows are part of the approved whole-world living-landscape pass. They reuse existing trunks near temperate farms/beekeepers and preserve all collision, navigation and saves. They add scenery rather than a new harvesting/reward mechanic; publication remains owned by the landscape plan.

- 2026-11-25: Casey authorized the entire living-landscape pass across all eight regions: diverse species/ages, undergrowth and ground integration, natural patches, signs of use, restrained movement and readable actors. Develop in an isolated worktree and wait for concurrent publishers; the living-landscape plan owns implementation and release evidence.

- 2026-11-25: Verified combined supported-stair/grounded-locomotion recovery at `359f497`: full CI, Pages and hosted checks passed. Current descriptions now reflect wall-supported ascents, relocated arrivals and the rebuilt gait. Release history records exact source/hash, prior repaired failures and the independent offline CDN 503 limitation; the landscape release is recorded separately.

- 2026-11-25: Recovery release `359f497` removes healthy wilderness-track cancellation during combat entry. Priority music uses one bounded extra request while preserving two decoded buffers, cue behavior and resume positions; genuine failures retain timeout/backoff. No gait, combat, save or progression tuning accompanies the browser-route repair. UI-click throttling follows monotonic input time so a temporarily stalled device audio clock cannot suppress later clicks; world-event timing is retained. The combined release passed full CI/publication and hosted checks; exact evidence and CDN limits are in release history.

- 2026-11-25: Casey rejected the freestanding dungeon ascent and authorized supported wall recesses, matching masonry and relocated interaction/arrival points. Every stair must show its support, direction and connection to another level. Inspect this spatial logic at real phone/desktop size; successful scale/alpha assertions do not approve it. The stair-support plan tracks implementation and release.

- 2026-11-25: Casey expanded the grounded-cadence job to a full human locomotion rebuild: proportions, posture, arm/leg action, weight transfer and ground contact. Rebuilt pose motion determines stride and travel speed at target 132 walking / 180 running steps/min. The earlier timing-only prototype is locally verified but not the final visual solution. Prove one character on moving ground before broad outfit/direction integration; keep deployment isolated from the active town/dungeon rollout. See the expanded grounded-cadence plan.

- 2026-11-25: Casey accepts slower travel so visible footfalls match movement. Target 132 walking and 180 running steps/min, preserve stride distances, derive travel speed and emit sounds at contacts. Retain distance-based costs and relative pursuit pace. Implementation/release status is tracked in the grounded-cadence plan.

- 2026-11-25: Released painted modular architecture at `639f24e`: full 456-case CI, deployment and six CI hosted flows passed; independent source/hash and all six hosted flows passed. The closed rollout plan and release history record exact identity, visual review, repaired candidates, costs and device limits.

- 2026-11-25: Casey approved applying the modular painted finish to the whole world and all dungeons, with visible door framing instead of awnings. Preserve gameplay/layout ownership and improve stair readability; remove obsolete decorative surface-pad obstructions. Publication is authorized after full verification.

- 2026-11-24: Published character motion, intro/menu continuity and world presentation at `d3850c3`. Core, all 450 browser cases, deployment and six CI hosted flows passed; independent source/hash and all six public flows were verified. The closed polish plan and release history preserve the input-paced audio recheck, failed candidates and physical-device/subjective limits.

- 2026-11-24: Casey found the repeated intro exit misleading and the records-only SQL explanation inconsistent with skilled-action magic. Put character selection behind the portrait menu, preserve drafts/checkpoints and automatic saving, and establish the fantasy purpose before using records for practice. The presentation corrections also retain movement speeds, collision, natural-shore depths and saved progress. The completed animation/world-polish plan records verified release evidence.

- 2026-11-24: Published the verified Stable Audio replacement at `eb8f960`. All music/effect contexts, dedicated venue tracks, independent mute/fallbacks, cache revalidation and bounded sample playback are shipped, with the surface-respawn and complete-ring house-recovery repairs. The plan and release history preserve exact-commit CI, hosted hash/flow evidence and subjective-listening/physical-device limits.

- 2026-11-24: Correct saved-house recovery to search every side of its bounded relocation rings; the former search could miss a safe plot north/south of town and reject restoration. Safe existing houses stay fixed, and relocation retains region, clearance, protected terrain, reachability and occupant restrictions. IDs and stored contents are preserved. This verification repair shipped with the audio replacement; the plan and release history record the complete gate.

- 2026-11-24: Audio-release verification exposed an intermittent surface respawn timeout. Preserve failed creature/resource placement requests and retry after one second rather than discarding the slot. Normal spawn delays, placement protection and rewards remain unchanged; pure and actual-world theft regressions cover unavailable placement and later recovery. Also stop old ambience across same-region town/wilderness transitions. This audio-release verification repair is shipped; exact checks and limitations are recorded in the replacement plan and release history.

- 2026-11-24: Casey authorized implementing and deploying the complete captured soundtrack/effect replacement. Dedicated tavern/dojo/cards music and generated per-role effects preserve independent mute, immediate fallback, responsive spell timing and bounded memory/loading. Doors distinguish opening/closing; no save, combat balance or progression change. Release verification is tracked in the audio plan.

- 2026-11-24: Casey authorized the complete worlds/living-places scope and autonomous verification/deployment, with a separate battle audit to integrate before release. Three households isolate story/shared rewards, each with one main and four supporters; banks remain individual. Free creation customization, continuous movement, stable music, readable names/text, fitted buildings/signs/edging, purposeful town activity and dungeon depth are implemented as a release candidate. Existing saves migrate into world one, account v9/character v8. Casey requested a softer actor outline after an early capture. Real iPhone Home Screen verification remains external; release evidence belongs in the linked plan/history.

- 2026-11-24: Casey approved partial SQL power and immediate paired corrections, with iterative automated battles and visual review. Added result-based attack/effect strength, compact verified/reference comparisons, explicit hint/show protections and quicker zero-power exchanges; full-correct lesson/contract completion remains. See the SQL battle feedback plan for evidence and release status.

- 2026-11-23: Casey requested repeatable truncated warrior/mage/thief playthroughs, then added stealth-and-Fencing Backstab as the thief's primary attack. The release implements a real concealed rear approach, committed high-damage thrusts, escape/pursuit and bounded same-target wounds/Examiner phase recall. Reproduced busy-Flee training, repeated theft rewards and missing caught-theft pursuit were repaired. Starting skills, stat presets, caps and gain curves remain unchanged; the closed path playthrough plan and audit preserve campaign results, failures and balance limitations. Release `dab3b4a` passed all 288 local and CI browser cases plus independent hosted verification.

- 2026-11-23: Casey authorized implementation and deployment of the full agreed UO-style skill/attribute and shared directional NPC design. Release `skills-attributes-and-directional-npcs` at aec11c0 adds twenty skills with a 700-point budget, independent STR/DEX/INT and resources, controlled replacement/targets, meaningful support actions, concealed approaches, optional locks and profession recipes. Existing saves migrate without a wipe; SQL learning remains separate. Further proposed professions remain deferred. Required local/CI checks and independent hosted verification passed; the closed plan and [release history](RELEASE_HISTORY.md#skills-attributes-and-directional-npcs) preserve evidence and limitations.


- 2026-11-23: Casey approved the complete cartography/travel plan and autonomous release, then added joystick-only touch movement, nearby screen interactions, purposeful varied buildings across all eight regions, working doors/audio, shared dojo construction, usable stairs and deeper dock water. Regional surveys cost 600–2700 gold and allow same-region travel only. The 30,000-gold capital-only Grand Atlas requires all eight surveys and an installed household table for global travel. Free local consultation, discoverable landmarks, usable ferry waypoints and physical signs remain core requirements. Release `cartography-travel-and-grand-atlas` is complete at 17441a1, with exact-commit validation and independent hosted verification recorded in RELEASE_HISTORY.md.

- 2026-11-23: Context cleanup removes shipped soundtrack coverage from Planned, not built, retaining only unfinished ambience/idle/death effects. Completed release evidence is linked from RELEASE_HISTORY.md. This corrects documentation without changing game behavior.

- 2026-11-22: Candidate `story-first-day-2026-11-22` rebuilds introductory teaching, character/quest prose and state-aware rivalry, clarifies seven regional marks plus the Audit, corrects historical evidence and ending claims, and makes supplies and gold rewards readable. Tamsin follows on the surface and waits at separate-map interiors. The existing balance and guide indices remain; safe practice has no payout/streak penalty, and completed intro replay cannot pay again. The historical archive uses authored event participants and date-consistent generated records.

- 2026-11-22: Dungeon entrance banners, map references and named-rare source descriptions now use the same eight identities as the authored floor catalog. Added a catalog consistency regression; the rebuilt names replace Counting Crypt, Nested Vaults, Hall of Panes and Palimpsest Stacks in player-facing references.

- 2026-11-22: Release `dungeon-rebuild-2026-11-22` rebuilds all eight dungeons as 28 authored, extensible floors using UO's multilevel hunting-ground model. Added 16 species, themed terrain/props, optional shortcuts/secrets/caches, explored maps, daily vault seals and persistent expeditions. Existing characters migrate to account v7/character v6; no wipe. Dungeon hunts no longer crash on victory, and keeper/chest anchors cannot overlap. UI expedition evidence and deployment receipt are tracked in the full rebuild plan.

- 2026-11-22: Soundtrack release `soundtrack-2026-11-22`: Casey chose existing downloaded Suno music plus original locally composed MIDI for missing themes to avoid additional export fees. Completed 28 music contexts/cues; preserved saves, balance and the existing three tracks. MIDI sources remain editable; prepared MP3 loops and PCM WAV cues play in the browser.

- 2026-11-22: Release `magic-and-sound-2026-11-22` gives the eight existing spell Circles distinct images and sounds, stronger rare-page presentation, and arrival-timed projectile impacts. Added creature-family, crafting, fishing, footstep, room-door and transaction feedback. Fixed duplicate healing, weapon sound selection and chase-death cues. These are presentation changes; progression, damage, saves and music tracks are unchanged.

- 2026-11-22: The repeat audit caught a rare dye discovery replacing the bank screen 900ms after a kill. Discovery now uses a non-blocking notification naming the dye and Hero → Appearance. Unlocks still save immediately and drop odds are unchanged. Regression coverage forces the reward during banking so it cannot depend on random luck.
- 2026-11-22: The audit's card-room retest found that poker rejected a leading comment before a valid COUNT and spent the street's read. The follow-up accepts commented counts through the same SQL comment handling as other queries; the one-read-per-street rule is unchanged. Wheel count queries and blackjack actions were also exercised, and the shared painted controls were visually reviewed on phone and desktop.
- 2026-11-22: Release `playability-audit-2026-11-22` repairs valid commented queries being rejected, sandbox SELECT results disappearing after leading comments, and Format corrupting block comments/quoted names. Combat title/buttons wrap on phones; combat error guidance and fishing/card controls have light text on dark backgrounds. Rules, payouts, progression and save format are unchanged. Pages commit/hash are recorded by release.json; artifact preview unchanged.

- 2026-11-22: Pass 29 (`1795364400-6a70`): Tallyport's tavern, shop and bank are walk-in rooms. To give them usable floor space their footprints grew (tavern 6×4 → 7×7, shop 5×4 → 6×5, bank 5×4 → 6×6) and their painted art is scaled up to the new width. Keepers moved indoors; a Shopkeeper was added in the shop. Other towns keep their old layout. Save format unchanged.
- 2026-11-22: Another session published `1795356532-b223` (regional wildlife, new lair creature sets for L6b, L7b, L8a, L8b, new creature and corpse atlases) without updating these docs. Recorded here from the code; pass 29 was built on top of it.
- 2026-11-22: Casey asked for a more interesting world: a shaped landmass with islands, a couple of island towns, and a huge capital port city with a big market and many shops. Art for the capital, market, shop fittings, coast and a ferry added to the single run. Open: whether the capital is Aldermoot or a new city, and which towns sit on islands.
- 2026-11-22: Casey: Tallyport is a port town without much of a port. Harbour art (quay and pier textures, ships, dock props) added to a single art run with all interior sets.
- 2026-11-22: Walk-in buildings: painted outsides stay, and the kit is used for interiors only. A mock showed a kit-built outside looks plainer than the painted buildings, while kit interiors read well. Casey then asked for interior art for all other towns, read as agreeing.
- 2026-11-22: Casey wants to walk into buildings, UO style. Planned as a building kit rendered in the world with roof hiding and a front-wall cutaway (see Planned, not built). Ultima Online's own art was ruled out (EA's copyright, and drawn for a diagonal isometric grid). LPC Revised (free) and Daniel Thomas's 2D Hand Painted packs (paid) were compared; Casey found LPC poor next to the current art and the hand-painted packs too cartoony. The kit will be generated in the current painted style.
- 2026-11-22: Casey asked that commands not appear in the Commands panel until learned, with an achievement like "Learned SELECT!". Built as taught (lesson opened) then learned (first correct use). Casey's reward answer, read as: a Hint Key. Open question left to Casey: unlock on first correct use instead of on the lesson.
- 2026-11-21: Grandmaster should take a long time, like UO. The new curve puts 40→100 at about 420 correct answers. The correct-answer floor went from 60% to 35%, so skill matters.
- 2026-11-21: Worn gear drops on death unless blessed or insured, as Casey asked. Uniques are always blessed (Claude's default, which Casey hasn't objected to).
- 2026-11-21: Respawns moved from about 20 s to minutes. Looted corpses stay 90 s. Creatures scaled to real sizes after Casey reported giant seagulls.
- 2026-11-21: Money sinks added: lessons, power scrolls, Scrolls of Study, priced appearance, house upgrades. Mounts and boats skipped for this build.
- 2026-11-21: Five character slots with a main, as Casey asked. Supporting characters may do exercises. Payouts are once per account. Banks are separate to encourage housing. Old saves were wiped.
- 2026-11-21: Considered renaming the game "Ledger"; kept Brasswake (name collides with the in-world Ledger and a large crypto brand).
- 2026-11-21: Towns renamed, because Casey found both old sets weak (generic landscape compounds, and SQL puns). Old names → new: Reedmere/Sievemarsh → Brackwater; Goldenfell/Abacus Heights → Haverly; The Crossroads → Four Fords; Emberhold/the Assay Forge → Cinderwick; Glimmerdeep/the Underledger → Kell; Frostspire/Windowspire → Highwatch; The Scriptorium → Aldermoot. Tallyport kept. Each name has a quiet nod to its SQL topic: Brackwater (filtering), Haverly (harvest totals), Four Fords (joins), Cinderwick (reshaping), Kell (a well inside the rock: nesting), Highwatch (windows), Aldermoot (a moot is a council). Dojo student Kell Durst renamed Kett Durst.
- 2026-11-21: Audio planned, modelled on UO's per-town, per-dungeon and per-situation music. Casey chose AI-generated music (he has no recorded tracks); Suno, since it runs on his phone.
- 2026-11-21: Pass 26 (`1795324356-c3c6`): first music (Tallyport, the Bilge Vaults, combat) and synthesized effects, with music and effect toggles on the Hero tab.
- 2026-11-22: Casey: the full Symbols group made the Commands panel too large. Now three common symbols (`,` `*` `'`) sit on top of the Commands panel and in the keyboard's bottom row, with the rest behind a Symbols button (Commands panel) or the 123 key (keyboard). The quote beat `=` for the third slot because text filters use it in nearly every WHERE.
- 2026-11-22: World rebuild release candidate (world revision 3): Casey selected Aldermoot as the large capital and Brackwater/Cinderwick as ferry islands. Added the shaped coast, working ports, modular walk-in buildings, six capital districts and existing-goods specialists. This supersedes the earlier interiors-only kit decision. Existing story/content identities and progression are preserved. Release identity is the source commit and HTML hash in release.json.

- 2026-11-23: Boat-intro/writing candidate: use an on-deck rescue and identity conversation, connected speech, explicit beginner teaching and observable rewards; preserve later story/save continuity. Release status is tracked in the boat-intro plan.

- 2026-11-23: The boat-intro teaching pass keeps guided Tallyport combat, utility work and all fishing casts within First Circle SELECT/FROM. Cast depth still changes physical difficulty; normal question Circles return after the guide. Tamsin’s queued speech waits for encounter/results screens and coach panels to close, so optional fishing does not interrupt the learner or introduce untaught SQL.

- 2026-11-24: Published the verified boat-intro/writing release, source `d516ce1`. Current behavior is described above; exact commit, Actions, hosted hash and verification limits are recorded in `RELEASE_HISTORY.md` and the completed boat-intro plan.

- 2026-11-24 (battle-risk implementation decision): Casey authorized the full combat review implementation and coordination with the worlds/living-places agent. Short exchanges, real enemy responses/intent, finite recovery, direct actions and persistent escape replace low-risk first-strike farming and free panel resets. Death penalties remain unchanged; verified combined publication evidence is recorded in release history.

- 2026-11-24: Combined battle/living-places verification caught safe-town sensing skipping the entire NPC update. Restrict safety to aggression and pursuit, preserving ordinary wandering/interpolation and the deliberate Examiner exception. Existing diagonal/corner-blocking and directional-render checks remain required.

- 2026-11-24: Meter concealment from actual travel rather than rounded cell deltas. A tick within the same rounded cell still spends one step; a later two-cell ownership change does not charge twice. Running and teleport reveal safeguards remain intact.

- 2026-11-24: Published the combined worlds/living-places and battle-risk release at `8602fa5`. Three isolated households, free creation appearance, continuous movement, stable town music, service discovery and richer readable environments ship with the battle task's short exchanges, finite recovery, direct actions and persistent pursuit. Death penalties and paused SQL thinking time remain unchanged; exact verification and limits are in release history.

- 2026-11-25: Candidate implements independent materials/workmanship/magic, explicit comparison/enchants, character-owned horses, richer premises, signs/terrain and two-stage deletion as one coordinated release. Compatible character-v8 fields preserve legacy effective gear and add stable identity/horse data; initial unpublished v9 drafts remain readable and account v9 stays compatible. Casey subsequently requested complete generated heads with integrated hair/beards; final art and release evidence remain pending in the plan.
