# Wildlife and encounters

[Creature creation guide](../guides/creatures.md) · Start with the existing example before extending this system.

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#wildlife-and-taming) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Use the animal’s identity to bind taming, discoveries and rewards. A shared SQL exercise can serve several species. Follow [professions](../systems/professions.md#stalls-and-taming) for paid attempts and [creature animation](../CREATURE_ANIMATION.md) for fitting.

**Code**  [wilderness_population.js](../../src/creatures/wilderness_population.js) · [wilderness_species.js](../../src/wilderness_species.js) · [wilderness_groups.js](../../src/creatures/wilderness_groups.js) · [scene_wilderness.js](../../src/scene_wilderness.js)

**Checks**  [wilderness.test.cjs](../../qa/rules/wilderness.test.cjs) · [wilderness-combat.test.cjs](../../qa/rules/wilderness-combat.test.cjs) · [living-wilderness.cjs](../../qa/journey/living-wilderness.cjs)

## Finding animals

**Living Wilderness.** On the road from Four Fords to Tallyport, look beyond the road edge for forage, moving groups and avoidable threats. Empty stretches are normal. Desert herds need open sand twelve tiles from home in all four cardinal directions. The final ridge pass protects those four surveyed tiles along with the home. Each world has its own territories. Members graze, regroup, keep their distance and react to threats. Protective adults can turn toward danger and shelter their young. Predators may stalk nearby prey. Quietly approach a herd from the edge.

**Finding animals.** Look for bison on the open plains, ducks on ponds, capybaras on Brackwater banks, monitors on volcanic ground and caribou in colder country. Watch for the rarer anaconda or jaguar around the marsh and for magical creatures in the right weather. Each group shares a daily activity roll. Some homes have visiting days, so search another stretch of suitable habitat or come back at another time. A family near the traveler stays in view when the schedule changes. Clearing a site or reloading the game cannot reroll its schedule.

**Discovery.** The first clear sighting saves a pencil and watercolor study for that character. The notice and creature book show the same drawing. Open the notice with the book to read the entry. Further observations fill in regional and group details. The 226 species include ordinary animals and non-humanoid threats. Shared spellings and older animal IDs use one page.

**Taming.** Approach a calm roaming animal within offering distance, select it and choose **Tame**. Break pursuit first. Carry the taming kit and the right food, meet its skill requirement, leave room in the stable and answer the trust questions. One successful taming takes one member into care without a kill. The rating describes required skill. Rarity describes how often the species appears. For dangerous dungeon species, seek their outdoor counterparts. A protected encounter, an owned animal or a story boss cannot be taken from its role. Special crafting drops remain deferred.

## Population and respawn

- Eight regional plant families share the existing painted trees and ground details. Grass, reeds and shrubs stay rooted and still. Seasonal changes affect the shape of each patch. Foreground foliage reveals nearby actors. See [field art](../03_ART_STYLE.md).

- **Population:**
  - The current camp survey has 13 lairs and one hunting ground. Keep their protected entries, 32 exits, guard areas and two water approaches clear. Territory lives and discovery stay with each named site.
  - The countryside retains all 56 homesteads, 56 roaming people, 88 points of interest, 13 lairs and 73 fishing sites (including the guided pier). Stable IDs preserve discovery, rewards and errand targets. Find/delivery directions and target names update to the actual moved sites without resetting progress.
  - **Regional wildlife** (`WILD` in quests.js, `host.wild`): each region has four wildlife creatures tagged by habitat (coast, water, open, forest). Every other animal spawn picks from the region's list for its habitat, in place of the common animals.
  - Wreckers’ Beach has a Circle 3 chief, the Bog Witch is Circle 4, the Marauder War Camp’s chief is Circle 6, and the Dragon Roost and Troll Hollow leaders are Circle 8. Their entrances and outer hunts give players room to scout and turn back.

- **Respawn** (`respT`):
  - camps 150–300 s
  - lair guards 480 s
  - lair leaders 900 s
  - At a named site, empty slots refill in their own spawn area once it is beyond the visible play area.
  - ore and herb nodes 240 s
- **Creature loot** (`creature_loot.js`): surface and dungeon drops follow the actual species, including lair leaders and dungeon creatures that share another creature’s SQL exercise. Birds and crabs yield meat; wolves, deer and similar game yield meat and hides; small furred predators yield hides. Wildlife descriptions specify meat, hide or no useful drop. Insects, leeches and spiders currently have no harvestable resource. Magical creatures and constructs yield regional material; people, armed humanoids and equipped undead can carry gold, gear and scrolls. Only these carriers offer theft and special dye drops. Gilded animals and beast leaders never acquire purses, weapons, scrolls or sigils through reward bonuses. Tamsin supplies the guided weapon upgrade; the first creature follows its ordinary loot profile. Chests and rival wagers keep their separate rewards. Existing saved corpses retain their contents.
- **Corpses:** unlooted ones stay 300 s and looted ones 90 s. Your own body uses the [personal recovery window](../systems/inventory.md#6-death).
- **Creature size:** sprite scale is relative to a standing adult. Small creatures such as Harbor Gulls have a visibility floor of about half a traveler. Body scale varies among adults. Young animals are smaller, and the longest species are fitted along their length. At the Dragon Roost, Cinder Drakes use 1.15 and adult Ashwing Dragons use 1.76.

Smugglers’ Cove and the Dragon Roost have wider grounds, two side approaches and several separate encounter pockets. Sentries and young dragons can be hunted from the edge. The hookmen and adult dragons occupy deeper ground. The named leaders keep their daily reward identity. Mixed hunting routes also run through Wreckers’ Beach, the Bog-Iron Wash, the Marauder War Camp, Wyvern Cliffs, the Cracked Kiln, the Brass Barracks and the Archive Wardens. Cartographers can mark these hunts. Each ordinary creature has its own respawn slot and uses the established ordinary loot rolls.

Surface wildlife, farm animals and dungeon creatures can move and face all eight directions. Livestock graze in the open part of their homestead yard. A diagonal step needs clearance on both sides of the corner. Pursuing and returning creatures travel at their movement speed in tiles per second. Facing also determines which side counts as behind the creature. Creatures visibly step, hop, flap or undulate as they travel. They settle into the resting pose for their current heading when movement stops.

## Species and territories

**Living Wilderness.** [Species](../../src/wilderness_species.js) supplies canonical identity and traits. [Population](../../src/creatures/wilderness_population.js) fits additional homes after protected routes, using independent world-seeded draws. [Groups](../../src/creatures/wilderness_groups.js) proposes moves. [Scene](../../src/scene_wilderness.js) enforces local occupancy, compatible banks, weather and group rest. Territories share activity, while lives and taming reservations remain per member. Keep existing authored keys and farm rolls stable. Award first-sighting notices after the character journal saves successfully. [The site survey](../../src/scene_wilderness_sites.js) fills missing regional homes on compatible ground. Some of these are outdoor counterparts of dangerous creatures. A natural encounter keeps its actual species for artwork, taming and combat while its exercise uses a regional SQL template. Never use a template or shared illustration as the ownership key. Reject protected encounters and preserve pending offers during activity changes.

### Following the terrain

Look for oryx, gazelles and wild camels in northeastern Haverly. A herd needs accessible dry ground twelve tiles out in all four directions. Each aquatic family needs room along one continuous bank. Schools and pods require open water. Forest, exposed stone, high snow and dry scrub follow the [habitat survey](../MOUNTAINS_AND_CAVES.md#habitat-survey). The Ash Phoenix needs a rocky ledge inside the volcanic ash zone. A wind-sensitive group can become active in strong wind even when the sky stays clear.

Generate the original survey first. Resolve each unsuitable home against the final surface while keeping the original species, group size, slot and schedule. The 192 older countryside groups use the same activity and placement rules. Their original anchors remain available for gathering and travel. Named hunts and monster camps keep their own assignments. Derive creature lives, paid taming reservations and journal group keys from the original region and coordinates. Use current coordinates for weather, region sightings and guide directions. Never serialize a second population or roll again on load.

See [the full surface check](../../qa/rules/field.cjs) and [the unreachable herd control](../../qa/rules/wilderness.test.cjs).

**Hunting claims.** Surface camps keep at least half their ordinary creatures free. A traveler must leave your selected target, guided creatures and existing claims alone. If the hunter breaks off, wounds and costs stand. See the [hunt rules](dungeons.md) and [traveler combat](../systems/combat.md#traveler-combat).

**Outdoor encounters.** Select a free wild sighting and use Attack to hunt or Tame to make an offer. Selection alone stays peaceful. The same life can leave one body or join the stable. A kill uses the existing replacement timer for that sighting. Owned animals, livestock, the Dock Cat, cave contacts and animals with an active taming offer retain their separate interactions.

## Decision log

- 2027-01-01. Use the existing Attack control for available wild sightings. Taming and combat consume the same animal.

- 2026-12-31. Use shared traveler tactics for field hunts.

- 2026-12-31. Preserve the desert range after wildlife placement. Late ridge growth could close a checked tile for a camel, gazelle or oryx. Reserve those cells without moving the herd or changing the world’s random sequence.

- 2026-12-28. Start the painted wildlife check at least twelve tiles from threats so a live hunt cannot interrupt the initial camera check. Retain the ordinary camera, living animal, four frames and original time limit.

- 2026-12-28. Project roaming wildlife onto shared habitats and retain survey identities across moves.

- 2026-12-27. Connect the existing rules to the creature creation example and checks.

- 2026-12-27. Tie discovery and taming to actual species and member identity. Use the shared guide for personal recovery. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
