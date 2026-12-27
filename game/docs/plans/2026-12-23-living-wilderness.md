# Living Wilderness build plan

**Complex · Opened December 23, updated December 25, 2026 · [Shipped in one verified release](../RELEASE_HISTORY.md#living-wilderness). M0–M9 closed. Earlier holds, tasks and verification notes below are historical.** Casey's goal is a quiet world worth exploring. A player can seek a species, sketch it, learn its habits and eventually tame it. A player on an ordinary errand usually sees no animals.

## Decision log and delivery boundary

- **December 23.** Casey ran from Four Fords to Tallyport without seeing forage, animals or monsters until arrival. Also reported blocked swimming beneath high river bridges and town crowds switching abruptly on and off.
- **December 24.** Deliver **one integrated build** covering the empty journeys, regional populations, monsters, group and family behavior, the full roster, creature sizing, individual creature sketches, taming, bridge swimming, the crowd fade and the SQL Boost fix. M0–M9 are internal checkpoints. A pilot, art batch or locally passing fix is insufficient for release. Casey authorized local preparation alongside the active deployment. Hold publication and paid art. Keep separate from the Tallyport hotfix and Storyline work.
- **December 24 · Guide and combat decisions.** Use loose pencil sketches with touches of color throughout the creature guide. The first 59 studies are integrated locally. Plan for one per species in the full roster. Casey also agreed that one SQL Boost answer should satisfy the mandatory check for that ordinary attack sequence. Combat changes are part of this build.
- **December 25 · Storyline verified.** [Hosted run](https://github.com/caseyschindler123/Brasswake/actions/runs/51797502167) verified source `b818be624cffaa4fbb9f5a77cd6c9d2b259389b3` with HTML SHA-256 `f7be03f08e826993fa91252c4a864a1ab771cae121309fffeb8e94eb01bf33ee`. The starting main tip `ad60538f09d83b2e52ed2559c8cd8af414e62b51` adds documentation only. Casey authorized Living Wilderness next. Port game code, artwork and owner records from local preparation through `bf7ea35d` onto this baseline. Retain the Pilgrimage expedition, venue and safety rules. Use only synthetic saves. No paid work.
- **December 25 · Current scope.** Casey approved the built-in image tool for new creature art, with no paid runs. Casey then requested a sample review following the character sprite process. Casey approved the animal samples and authorized full implementation through verified deployment without another approval stop. Keep the complete release together. The development roster is enabled for testing. Do not ship any unsupported profile.
- **Already implemented locally.** Source `be6c1ffb770c433cd106c71c00e285f7ccd95ce4` contains both bridge and crowd changes. Require the patch or verified equivalent in the combined candidate, check main for prior integration and rerun M8 there. The earlier independent delivery proposal is superseded. No release reservation or publication is implied.
- **Deferred.** Special drops, crafting materials, recipes and equipment stay outside this build. Possibilities include viper venom, crocodilian scales, shed antlers and wool. Anacondas are constrictors. Keep current rewards intact. Taming alone grants no new mount, combat, riding, breeding or crafting abilities.

| Checkpoint | Player outcome |
|---|---|
| M0–M1 | Resolve barren routes while leaving ordinary travel quiet |
| M2–M3 | See cohesive herds, families and threats respond to each other |
| M4–M5 | Recognize each region and identify creatures at a readable scale |
| M6–M7 | Discover a distinct sketch for each species, study its habits and learn to tame it |
| M8–M9 | Swim beneath high bridges, hear gradual crowds and answer one SQL question per boosted attack attempt |

## What a good journey feels like

Leaving Four Fords at dawn, the player sees geese feeding at a low bank. A short walk past the last fields reveals a patch of herbs. Deer graze on either side of a clearing. One looks up, then the group breaks toward cover as wolves come through the trees. A quiet stretch follows. Farther south the player can skirt a thicket with Violet Imps, gather mushrooms under the trees or keep to the road. The next trip can have a different mix, different locations and different behavior.

That is an example playthrough. No scripted sequence, guaranteed deer, repeated roadside intervals or mandatory fights. A player should learn where to look by recognizing habitat. A good hunting ground should still be recognizable after a reload.

## Starting evidence and boundaries

- The first report is a player observation. The [route survey](../../src/world/world_route_atlas.js) for link 1 measures about 555 tiles along its bends. A geometric estimate against [town origins](../../src/world_atlas.js) places about 266 tiles outside the ordinary 140-tile placement searches, allowing for their compressed north–south range and rounding. Even including the separate stray searches around historic origins leaves about 137 tiles outside those searches. These are approximate center-placement gaps. They do not measure visible creatures, live fitted distances or harvest availability. Other mainland links also have gaps.
- [Scene generation and movement](../../src/scene_b.js) chooses many animal and monster homes near towns. Strays use historic region origins. Several forage and taming searches reuse those territories. Individuals already have goals and prey can flee. [Wildlife seasons](../../src/wildlife_seasons.js), [regional wildlife](../../src/quests.js), [taming](../../src/taming_catalog.js), [farm field](../../src/farm_field.js) and [outdoor ecology](../../src/outdoor_ecology.js) own different parts of the roster. Audit overlaps before expanding it. Decorative birds in the landscape cannot satisfy a playable wildlife encounter.
- Preserve the [135 routes and 40 traveler fires](../WORLD_ROUTES.md), story and tutorial actors, homes, jobs, guide destinations, named hunts, camps and lairs, rare guarantees, fishing banks, household plots, docks, bridges, stair protections and existing saves. Keep progression and reward authority with current systems. Include all eight regions, coastlines, islands and qualifying desert patches in the same candidate. Leave dungeon, cave and scripted rescue population placement under their owners. Coordinate discovery and eligible taming with them.
- Consequential risks include duplicate lives or rewards across reloads and character switches, mandatory combat on travel routes, unreachable animals, and mobile frame stalls. Numbers below are proposed tuning values. Record observed distributions and refine them before release.

## M0 · Establish a repeatable baseline

1. Before editing gameplay, record the exact source, package, household seed, time, weather, active slot, skills, depletion and camera zoom. Start with a fresh traveler and a returning one. Repeat after gathering or hunting. Check both road directions, a parallel off-road walk and the nearest water. Distinguish empty placement from an inactive region, suppressed spawn, cooldown, visibility, rendering or interaction failure.
2. Read the final fitted ledger from [scene routes](../../src/scene_routes.js). Sample the nine mainland journeys in both directions at walking, running and mounted speeds. Use a fixed set of at least 12 recorded seeds across dawn, day, dusk, night and all seasons, including winter. Automate the broad matrix in a simulation. Replay representative and worst cases with live controls.
3. At each sample log distance since the last visible interaction, longest empty run, distinct groups, available plants, gatherable nodes, able-to-engage enemies, forced pursuits, accessible detours, missing art and placement rejection reasons. Count a herd once. Split visible, reachable and available. Exclude behind-wall objects, exhausted patches, decorative effects and offscreen groups. Use actual scene projection and HUD exclusions for 390×720 and desktop.
4. Record generation time, frame-time percentiles, slowest region boundary, memory, save bytes and time, active actors, path queries and sample loot per ten minutes. Keep a baseline journey trace and the failing control alongside the candidate.

**Exit.** Identify the largest observed gaps, explain the Four Fords result or document remaining uncertainty, and preserve a repeatable regression that detects an empty corridor.

## M1 · Distribute forage, wildlife and monsters across the map

Build a sparse habitat index from the finished terrain after hydrology, bridge fitting, routes, occupation and reserved approaches settle. Start with 32×32-tile search cells and connected patches across cell boundaries. Record surface type, slope, tree cover, distance to fresh or salt water, bank access, depth, cover, road distance, region and legal entrances. Recheck ice, seasonal water, new structures and occupancy at use time. Keep the index out of the save.

- **Pass one.** Reserve authored sites and existing lives. Seed a separate population random stream from stable world identity, habitat patch, category and generation. Leave terrain, quest and loot random streams untouched. Draw suitable home patches across the full eligible area with minimum spacing, a local carrying capacity and bounded placement attempts. Permit occasional clusters and quiet areas. Skip an invalid candidate and retry later in suitable terrain.
- **Pass two.** Compare actual roadside and off-road gaps to the targets below. Add weighted opportunities in nearby suitable clearings, banks or wooded edges when a corridor has a sustained gap. Do not place actors on the road centerline to satisfy a count. Check long routes, intersections and overlapping cell borders for duplication. Include large roadless tracts.
- **Plants and resources.** Grow small related clusters of edible mushrooms in moist shade, herbs near water, flowers and grasses in meadows, berries on woodland margins, reeds on low banks, fallen branches under trees and minerals by exposed rock. Match the current crop and resource catalog first. New resources require a use, art, unlock, price, guide and supply review. Keep individual depletion clocks, patch keys and shared harvest reservations. Lure the player a few steps off the path while keeping the plant reachable.
- **Hostiles.** Mix ordinary regional threats into the same landscape. Allow a patrol near a herd, preserving enough space to notice and avoid it. Reserve safe starts, required approaches, fixed fire pads, protected stairs and town gates. Test enemy detection range against the bypass, including a runner and a new character. Keep existing pursuit rules when a fight is already active.

**Pilot.** Four Fords to Tallyport, then a long northern road and a marsh. Expand to all regions only after checking visibility, access, supplies and encounter pressure. Keep a sparse and a busy seed for regression.

### Occupancy, rarity and search effort

Separate **where a species fits**, **which patches are occupied now** and **where a group is moving**. Leave most eligible patches vacant. Choose a bounded number of resident and visiting groups for each connected habitat, then sample home, roaming extent, membership and next move within its capacity. A large herd consumes more space than a lone browser. Reserve space between groups even across cell borders. Rotate feeding grounds and rest periods. Use the existing world clock for absences, seasonal moves and recovery after hunting. No mandatory animal per cell, fresh roll on approach or visible materialization.

Draw rarity **once per group**. One herd of twelve counts as one opportunity. Keep species abundance, probability of a large gathering, taming difficulty and aggression separate. Use the following observational tiers over the existing scarcity rules. Reconcile existing guarantees and legacy rare entries individually before assigning new weights.

| Tier | Examples | Search experience in suitable conditions |
|---|---|---|
| Common | Rabbit, mallard, gull, squirrel | Usually found on a short targeted walk |
| Familiar | Deer, fox, goose, wild boar | Regularly seen in the right habitat |
| Uncommon | Bison, wild horses, elk, otters | Search several connected feeding or watering areas |
| Scarce | Moose, bear, caiman, eagle | An occasional highlight |
| Rare | Anaconda, jaguar, snow leopard | Several expeditions may be needed |
| Exceptional | Thunderhorn, Mist Stag, Obsidian Drake | Favorable conditions help, a magical herd is rarer still |
| Legendary | Ash Phoenix, great Mire Serpent | Extraordinary even for an informed explorer |

**Ordinary travel.** Sample unpaused moving time at fixed intervals, separate from deliberate searches and lingering at a sighting. Classify each sample once by the most notable visible wildlife. Start with 75% empty of wildlife, 19% solitary or small groups, 5% large herds or flocks and 1% remarkable encounters. Tune toward 70–80%, 15–22%, 4–7% and at most 1% respectively. Record thresholds for substantial groups per species before sampling. Count neither ambient scenery nor a pet. Report monsters and forage independently. A quiet screen can still have a gatherable herb. Never refill a corridor solely because it lacks animals.

**Targeted search.** Compare equal-distance blind walks with searches using the guide, region, hour and habitat. Provisional goals across fresh, independent world samples are at least 8 in 10 successful common-species searches within three suitable patches and a majority finding bison within five sizable Haverly grasslands. Record median and worst time, failed searches, depleted sites and missing habitat separately. Use larger simulation samples for rare tails. Verify jaguars and anacondas are substantially less frequent than bison in their respective habitats and that finding a magical herd is rarer still. No guaranteed sighting or pity spawn for a particular walk. Tune these hypotheses against M0.

## M2 · Make movement depend on species and habitat

These are initial gameplay ranges in world tiles for a group's home territory. Individuals should usually stay much closer to each other. Vary group size and range within the bands. Allow rare solitary sightings and seasonal family groups.

| Species or group | Usual number | Roaming radius | Habitat and movement |
|---|---:|---:|---|
| Deer | 3–8 | 30–90 | Graze near woodland edges, visit water, bound for cover and regroup |
| Elk | 4–10 | 60–120 | Northern clearings and connected forests, seasonal shifts |
| Rabbits, hares | 2–5 | 8–25 | Hedge and meadow shelter, scatter individually |
| Wild boar | 3–7 | 30–70 | Root in woodland, defend when threatened, some lone adults |
| Fox | 1–2 | 40–100 | Farm and forest margins, independent hunting |
| Grey wolves | 2–5 | 60–150 | Patrol woodland edges, stalk as a pack with limited pursuit |
| Mallards | 3–9 | 15–50 | Swim on connected ponds and gentle reaches, rest ashore |
| Geese | 4–12 | 20–60 | Lakes and adjoining low meadows, flock takeoff and return |
| Heron | 1–2 | 10–35 | Wait in shallows, move between fishing spots |
| Otters | 1–4 | 25–80 | Alternate swimming with bank visits along the same water body |
| Mountain goats | 3–7 | 25–70 | Move between connected rocky ledges, respect cliffs |
| Wild horses | 4–10 | 50–120 | Open pasture and drinking stops, distinct from owned mounts |
| Bears | 1–3 | 80–180 | Forest and river cover, typically solitary or with young |
| Bison | 6–16 | 70–180 | Broad grasslands, loose grazing around calves, infrequent road crossings |
| Caribou | 8–20 | 90–220 | Open snowfields and connected seasonal corridors |
| Capybaras | 4–10 | 15–65 | Slow banks, scatter toward water on alarm |
| Jaguar | 1 | 80–180 | Stalk under dense forest cover |
| Anaconda | 1 | 25–85 | Ambush near connected slow channels, signal with ripples |

**Group movement.** Each group owns a stable ID, home patch, current goal, travel corridor and member slots. Choose a reachable grazing, resting, watering or cover destination. Vary individual offsets, head turns, pauses, pace and reaction delays. Start with 2–6 tiles of loose deer spacing. Avoid overlap and queue at narrow passages. Let stragglers catch up without teleporting. If the lead animal dies, is tamed or flees, a survivor can choose the next goal. A solitary survivor remains valid.

**Alarm.** One animal detects a threat through sight or close disturbance. Nearby members notice after staggered delays. Flee along reachable exits with room to separate, then regroup at a safe point. Give exhausted prey a recovery period. Keep existing player pursuit limits, collision, speed, taming and attack eligibility. Verify a group can recover behind an obstacle without jitter, getting stuck or revealing hidden players.

**Water.** Use connected water and shore cells with species-specific fresh/salt, current, bank and depth preferences. A duck can enter a pond and rest on its bank. It cannot walk across a ridge to the next pond. An otter needs a reachable exit. Perching or flight must use appropriate art and valid landing ground. Respect frozen surfaces, lava, solid structures and bridges. Distinguish swimming below a span from walking above it. Keep reachable opportunities for taming and harvesting. Avoid competing decorative and interactive duplicates.

**Exit.** Demonstrate a grazing herd, staggered flight, regrouping after losing a member, a solitary animal, a flock on a pond and a bank-to-water return. Verify group spacing over time, forbidden terrain, blocked goals and boundary crossings. Inspect movement at normal speed, in phone portrait and landscape, and on desktop.

### Shared behaviors and protection of young

Use reusable actions built around a group goal, a local role and a threat assessment. Each species selects grazing, foraging, following, vigilance, fleeing, regrouping, defense, stalking, ambush, patrol, basking, swimming, seasonal movement, scavenging, burrowing, perching or roosting as appropriate. Give each action entry conditions, an interrupt priority, a reachable destination, a timeout and a return to rest. Protect active player interactions first. Share decisions within the group and stagger individual reactions.

| Bison family state | Observable response | Transition |
|---|---|---|
| Graze | Adults spread loosely, calves follow a nearby adult | A member detects a real disturbance |
| Alert | One head rises, then neighboring animals pause | Evaluate distance, approach speed and direction |
| Gather | Calves move inward, nearest adults interpose | If the threat backs off, start recovery |
| Warn | A defender faces the threat, lowers its head and paws | Give the player time and space to withdraw |
| Defend or escape | A short charge or a retreat with escorts. A stampede requires a clear route | Break pursuit at a safe limit and return to the group |
| Recover | Choose a safe meeting point, wait for stragglers and resume feeding | Use a cooldown to prevent repeated charges |

Example group of eleven includes one lead adult, five other adults, two adolescents and three calves. Choose guardians dynamically. Reassign a missing parent or leader and recover safely from blocked paths. Only defend young actually present. Deer lead fawns away, ducks collect ducklings and swim for cover, musk oxen face outward around calves. Test the same reaction to a player, wolf or monster, plus retreat before attack, no young, separated young, loss of guardian and a narrow crossing. Never force an attack on a protected route.

## M3 · Encounters, time and reactions

**Mix.** Start with Grey Wolves on woodland margins, Road Bandits near river crossings, Lantern Ghosts on damp banks, Peddler Shades on isolated roads and Violet Imps in southern thickets. Use existing regional eligibility, combat profiles and loot. Evaluate marsh leeches and frogs, shore crabs, mountain trolls, golems and harpies, and ruin spirits against the actual surface roster before adding them. Keep bosses, quest encounters and dungeon-only species in their authored settings. Preserve reasons to visit named hunts.

For comparison, classify each group once, taking rare highlights first and assigning the remaining groups by type. The earlier proposed mix was 55% peaceful wildlife, 15% defensive or predatory animals, 20% ordinary hostiles, 8% fantastical wildlife and 2% rare or legendary highlights. Break out the rarest sightings separately. This is a diagnostic comparison only. The later quiet-travel and species rarity goals take precedence. Never fill a magical or monster quota.

| Behavior | First implementation | Guard against |
|---|---|---|
| Patrol | A small party walks a connected circuit with pauses and a return route | Blocking both approaches, stacking patrols or following a player to a gate |
| Ambush | Wait near plausible cover with a visible or audible tell and a safe way past | Invisible forced hits, arriving under the player, detection through walls |
| Pack | One scout investigates, limited companions follow, break off at pursuit limits | Every nearby wolf joining, chained aggro or multiplying XP |
| Solitary or rare | Wider home range, occasional excursion into an adjacent compatible habitat | Displacing regional signatures or bypassing rarity and skill gates |

**Interactions.** First simulate warning, stalking, escape and aborted pursuit. A herd can flee before a player sees a wolf. Waterfowl can take off at a disturbance, and scavengers can investigate an existing carcass. Do not consume player-owned remains or create unattended loot, skills, XP, quest credit, seed rolls or extra lives. Start with zero ambient kills. Any later limited predation trial outside this build needs population floors, recovery rates, a per-area cap, protected targets and a demonstrated benefit. Stop if populations collapse or a player loses a committed target.

**Calendar.** Reuse the shared world calendar and current seasonal eligibility. Weight feeding at dawn, water visits by day, cover and predators at dusk, owls and appropriate supernatural encounters at night. Let rain bring out frogs and snails and midday heat send desert mammals into shelter while reptiles bask. Shift migratory birds toward open water in winter. Let storms encourage shelter, spring favor young and plant growth, and winter favor coats and tracks on snow where supported. Avoid instant despawns at a clock boundary. Finish visible movement and preserve active fights, taming attempts and protected targets. Test sleep, pauses, midnight, storms, winter thaw and return from caves and boats.

**Exit.** Show a player-readable chain of cause and effect. Demonstrate safe bypass, a short pursuit, recovery and a subsequent peaceful visit. Compare injuries, deaths, travel times and combat rewards with M0. No passive progression.

## M4 · One species catalog and full regional coverage

Inventory [wildlife and threats](../../src/quests.js), seasonal visitors, existing taming entries, hunt identities, dungeon variants, painted assets and ambient effects. Give each species a canonical ID and explicit aliases across those systems. Preserve a named encounter's own life, quest and loot rules. A scenic flock can remain scenery, but every animal species represented must have an encounter the player can observe and tame. No species exists only as decoration. A duckling belongs to its parent's species.

Every row needs region and habitat constraints, encounter tier, active times and weather, group and family composition, roaming radius, diet, movement and danger responses, juvenile and adult dimensions, art and animation keys, sketch, guide clues, taming rating, food, eligibility and interaction rules. Derive guide ranges, sightings, UI and actual placement from these same rules. Use a validation report for unmapped species, inaccessible habitats, duplicate rewards and missing art. Keep one stable identity when a member wanders across a boundary.

### Regional roster for the combined build

Include the full list below alongside the shared roster. Rows combine existing, underused and new species. Resolve synonyms, regional forms and crossover habitats before counting new art. Keep authored bosses and dungeon populations intact. The encounter sizes below are initial values for suitable space.

| Region and landscape | Natural wildlife and behavior | Fantastical encounters |
|---|---|---|
| Tallyport · sheltered coast and oak woods | Harbour seals, pelicans, Dock Cats and oystercatchers. Sea lions haul out in colonies of 5–15, dolphins travel in pods of 3–8. Sandpipers follow the tide. Harbor Gulls, shore crabs, hermit crabs, sea turtles, raccoons and red squirrels. Keep beginner approaches safe. | Lantern Seals glow after dark. Kelp Ponies retreat into shallows. Shellbacks carry small gardens. |
| Brackwater · tropical flooded interior, reeds and tidal margins | Grey herons, river otters, bullfrogs, mallards, capybara families of 4–10, scarlet ibises, tree frogs, water vipers, monkeys in troops of 4–10, piranha schools, giant river otters, muskrats and water snakes. Caimans or a regional alligator bask along banks. Solitary anacondas favor slow fresh channels and rare jaguars stalk forest margins. Separate tidal and freshwater habitats. Preserve the dungeon Mire Crocodile. | Orchidmaw hides beneath flowering growth. Lantern Frogs gather on wet summer nights. Mire Serpents signal with wakes. Mangrove Walkers blend into roots. |
| Haverly · broad grasslands, hedges and foothills | Hill rams, badgers, grey partridges and stoats. Bison herds of 6–16 with occasional lone bulls, wild horses 4–10, pronghorn 5–12, elk near wooded hills, prairie dog colonies, coyotes, golden eagles, quail and field mice. Keep space for road crossings and retreat. | Thunderhorns gather static before storms, Sunmanes graze at golden hour and Burrowing Drakes hunt around burrows. |
| Four Fords · lakes, rivers and woodland margins | Hedgehogs, barn owls, greylag geese, brown hares, white-tailed deer, beavers, mallards with ducklings, cranes, freshwater and snapping turtles, kingfishers, boar families, black bears, grey wolves, woodpeckers and dragonflies. Transition gradually to coastal species toward Tallyport. | Mist Stags emerge in morning fog. River Kelpies inhabit deeper water. Reed Sprites scatter along banks. |
| Cinderwick · ash, basalt, cliffs and cool springs | Fire salamanders, ravens, rock lizards, mouflon, giant monitors, basalt geckos, volcanic tortoises, scorpions, mountain goats, cliff swallows, black vultures and ash vipers. Use basking rock and cooler refuges. Keep ordinary reptiles clear of lava. | Obsidian Drakes, Magma Tortoises, Cinder Skinks, Furnace Rams and very rare Ash Phoenixes near volcanic activity. Favor magical wildlife here. |
| Kell · mushroom forests above crystal caverns | Keep horseshoe bats, olms, cave crickets and cave moles in suitable cave habitats. Populate the surface with pine martens, porcupines, boar, lynx, stag beetles, glowworms, giant millipedes and flying squirrels. | Sporebacks release spores when startled. Crystal Antler Deer favor secluded mineral groves. Glasswing Moths gather around crystals. Moss Giants move slowly through damp woodland. |
| Highwatch · northern timber, snowfields and ridges | Arctic foxes, snow hares, elk in sheltered groups of 4–10 and ptarmigan. Migrating caribou 8–20, musk oxen 4–9, solitary moose or cow and calf, snowy owls, wolverines, mountain goats, snow leopards, Arctic wolves, eagles, marmots and mountain lions. Polar bears require suitable frozen coastline. | Aurora Wolves on clear aurora nights, Frosthorn Elk and burrowing Snow Wyrmlings. Resolve a rare surface Rime Mammoth variant against the existing dungeon encounter without leaking its rewards or identity. |
| Aldermoot · gardens, old woods and farmland | White pigeons, peacocks, swans and stray terriers in town. Fallow and red deer in separate woodland herds, red foxes, pheasants, red kites, red squirrels, boar, cranes and pine martens in the countryside. | Gilded Stags, statue-like Porcelain Cranes, Marble Lions near ruins and Paperfinches around gardens. |
| Desert · habitat within Tallyport, Haverly, Four Fords, Cinderwick and Aldermoot where generated | Oryx 4–10, gazelles 5–14, wild camels 3–8 on extensive connected terrain only. Fennec foxes, jerboas, sidewinders, desert tortoises, sand monitors, scorpions, vultures, sandgrouse and caracals. Check heat, water access and patch size. Small pockets support small residents. | Dune Rays ripple the sand, Glass Scorpions catch sunlight, Mirage Gazelles appear in extreme midday heat, Sand Wyrms give ground warnings and Sunscale Basilisks bask on exposed rock. |

**Exit.** Demonstrate suitable habitat and a reachable encounter for every entry. Document any missing biome, missing condition such as an aurora, or conflict with an existing creature. Resolve with an appropriate habitat, supported cue or explicitly reviewed roster decision before integration. No silent omissions or miniature herds forced into unusable terrain. Keep the original tutorial and quest destinations valid.

## M5 · Scale, animation and visual audit

November's [readability decision](2026-11-28-town-landmarks-floors-and-combat-readability.md) already sets a half-height minimum. Casey still finds Harbor Gulls small. Inspect `b102` at the quay first. Its [base scale](../../src/scene_a.js) of 0.38 and [renderer](../../src/scene_b.js) floor of 14 world pixels cannot establish the final on-screen ratio by themselves. Measure all existing and new wildlife alongside the standing, unmounted hero at the same depth and zoom. Cover ordinary encounters, tameable actors, companions, stable animals and native animation paths.

| Reference | Provisional visible size relative to standing hero height |
|---|---|
| Mouse, small insect, frog, duck, rabbit, small bird | Minimum 50% visible stature. Harbor Gull 50–55% or larger if the existing approved view requires it |
| Fox, goose, wolf, boar, jaguar | Approximately 50–70% depending on posture |
| Deer, bear | 70–90% for deer, 65–85% for bear on all fours |
| Horse, bison, elk, moose | 100–120% horse and bison, 110–145% elk and 130–165% moose including antlers |
| Mammoth, dragon | 180–230% and 200–350% or more with room for clear approaches |
| Long bodies measured along their natural outline | Otter 60–80%, wolf 80–100%, jaguar 100–130%, monitor 120–180%, alligator 150–250%, extended anaconda 250–400%, great serpent 500–800% |

Use visible painted bounds excluding padding, shadow, equipment, effects, labels and badges. Preserve aspect ratio. Coil or curve long animals naturally and check their resting silhouette and extended length separately. Reconcile any floor conflict in review before changing an existing assertion. Keep one stable scale per individual across facings, moves, zoom changes, taming and reload. Try young at 50–65% of adult size, adolescents 75–90%, adults 95–105% and exceptional adults 110–120%, subject to the readability floor. Distinguish tiny young through markings and posture.

Align taps, nameplates, feet, waterline, shadows and occlusion. Keep reach and collision independent of art scaling. Validate large footprints on banks, bridge approaches, in herds and around stables. Review gulls against sand, timber and pale stone. Capture side-by-side controls of the smallest, largest and longest species with real touch selection, standing, moving and grouped. Reject pulsing, clipping, detached labels and large creatures hiding unavoidable threats.

Follow [creature animation](../CREATURE_ANIMATION.md), [art review](../ART_REVIEW_PROTOCOL.md) and [style](../03_ART_STYLE.md). Inspect existing assets for direction, scale and water contact. Budget idle, travel, flight or swimming, feeding, alarm and applicable combat frames. Use the [character register](../character-assets/README.md) before mount work. Secure Casey's approval for paid runs and generation settings. Build packed atlases through existing tools, retain native-scale evidence and check offline size and fallback. Reuse suitable approved animal calls, limit concurrent calls and preserve effects mute. Art and audio generation are outside this plan's authorization.

## M6 · Discovery and the Field Guide to Creatures

**Target 226 guide drawings for the current [species catalog](../../src/wilderness_species.js).** Count one sketch per distinct species. Aliases share their species’ drawing. The first-sighting notice, guide page and thumbnail use the same study. Track world sprites and animations separately.

| Catalog group | Planned studies | In the local guide | Still to integrate |
|---|---:|---:|---:|
| Surface species | 155 | 48 | 107 |
| Other encounters, including farm and cave species | 71 | 11 | 60 |
| Total | 226 | 59 | 167 |

Four of the 167 have draft studies on the last source sheet, covering the Plains Bison, Capybara, Green Anaconda and Jaguar. Review and pack those when their entries are ready. The other 163 need new drawings. Reconcile these counts against the final roster at M9. Keep unrevealed entries sealed.

**Art direction.** Follow the [field study examples](../03_ART_STYLE.md#creature-field-studies). Leave loose construction lines, confident corrections, unfinished contours and plenty of bare paper. Use restrained color on distinctive features. Preserve a readable silhouette in the small notice. Check each packed sketch against its identity, alias, guide page, discovery notice and offline file. A painted game frame or a filtered copy cannot satisfy this check.

Extend the [existing journal](../../src/field_journal.js), [guide and atlas](../../src/game.js) and [taming catalog](../../src/taming_catalog.js). The current automatic observation path primarily handles farm field actors and the Dock Cat. Ordinary roaming animals and eligible monsters must participate too. Today the journal distinguishes reports and first confirmation, and treats three firsthand observations as well studied. Preserve existing progress.

1. **See it.** Require the live character to see a recognizable creature on screen with clear sight. Reject hidden actors, scenery, other levels, previews, menu frames, remote loading and sightings through walls. No interaction, combat, taming, kill or minimum profession level required.
2. **Sketch it.** On the first personal confirmation per character and species, save the event and show one small, dismissible parchment notice. Reveal a loose pencil study with a few touches of watercolor and a short stroke effect and offer a tap to the entry when available. Never block movement or consume combat input. Queue simultaneous discoveries, defer during danger and respect reduced motion. A previous rumor still allows a first sketch.

   > **New Creature Discovered** · Green Anaconda · Rare · Brackwater
   >
   > You sketch the great serpent in your field guide.

3. **Count encounters.** Record date, region, habitat, position, observed activity and largest group actually seen. One herd visit contributes one observation even if twelve members appear, leave view, split or rejoin. Persist a bounded encounter key using stable group identity and generation or a genuine later visit. Define return distance and elapsed time before implementation. Test camera turns, retries, save and reload, character changes and a successful tame after sighting. No additional credit for the same encounter.
4. **Read it.** Preserve the 100-gold household book, free Dock Cat entry and character-specific notes acquired before purchase. Offer a saved-note acknowledgment if access is locked. Preserve loose pages, travelers' clues and sealed rarities. Keep published illustrations and basic facts for common species separate from the player's own sketch.
5. **Explore.** Add regional discovery totals from the real catalog, global unique species totals, search and filters for habitat, region, rarity, temperament, tamability and discovery state. Count crossover species once globally and distinguish each region personally visited. Avoid leaking a sealed species through filters or totals. Keep existing guide navigation, kit access, atlas return and older map records.

| Knowledge | What the player learns |
|---|---|
| Undiscovered | Published basics for familiar species, mystery page for hidden ones |
| Reported | Traveler clue, region and broad habitat, no personal pin |
| Discovered | First sketch, name, rarity, location, date and taming difficulty |
| Observed | A second independent encounter reveals activity and group habits |
| Well studied | Preserve three firsthand encounters, reveal behavior, warnings, seasonal and habitat preferences |
| Expert knowledge | Further distinct observations of relevant behavior complete the natural history and care notes. Define fair thresholds per species without forcing rare repeats or combat |

Keep **Discovered**, **Studied** and **Tamed** as independent achievements. A page shows the sketch, notes, first seen, count, largest group, food, skill requirement, recorded tames and map. Never hide care information already earned or needed for a valid attempt. A Brackwater fisher might describe a serpent longer than a boat near old river roots. Use known suitable terrain for the gold habitat layer instead of tracking current live actors. Keep dated white sightings and green successful tames separate from leads. A lead can narrow a range without creating a personal pin.

**Exit.** Discover a reported rare animal and an unknown common one before buying the guide. Reopen after purchase, explore a new region, observe a second group and tame one member. Verify a single first notice per species, preserved knowledge after release or death, independent characters, no map spoilers and no duplicated sightings.

## M7 · Universal animal taming and difficulty

Every animal species, including aquatic, aggressive, flying and magical wildlife, must have a real path to taming. Default non-humanoid aggressive creatures to eligible, including drakes, dragons, giant insects, spiders and other beasts. Review spirits, constructs, elementals and ambiguous forms individually. Exclude humanoids such as bandits and goblins. Record exceptions and reasons against the roster. Protect unique quest and boss instances, providing a separate eligible encounter for an animal species where necessary. Check non-humanoid enemies beyond the ordinary wilderness without redistributing dungeon spawns.

Assign the existing skill bands per species using temperament, learning and trust, social disposition, danger, power and magical traits. Record the rationale in the catalog. Rarity controls search effort independently. A rare butterfly can be easy to tame and a familiar boar difficult. These examples are balancing proposals. Compare current gates, foods and SQL Circles first and preserve existing progress.

| Required skill | Rating | Examples |
|---|---|---|
| 0 | Beginner | Dock Cat, rabbit, Harbor Gull, mallard |
| 15 | Easy | Squirrel, goose, tortoise, capybara |
| 30 | Moderate | Deer, fox, raccoon, river otter |
| 45 | Challenging | Wild horse, elk, boar, eagle |
| 60 | Difficult | Bison, wolf, moose, giant monitor |
| 75 | Expert | Bear, caiman or alligator, anaconda, jaguar |
| 85 | Master | Obsidian Drake, Thunderhorn, Aurora Wolf |
| 95 | Grandmaster | Ash Phoenix, Mire Serpent, powerful dragons |

**Decisions before wiring encounters.** Specify safe approach and disengagement for hostiles, legal water and flight access, appropriate food or offering, stable representation for oversized or aquatic animals and treatment of young. Resolve these within this build. Avoid forcing a player to kill a creature to tame it. Reuse the [profession rules](../02_GAMEPLAY.md) for skill, offerings, stall reservation, graded SQL, patience, soothing, retreat, resumption and release. An observed bison herd must offer an eligible individual when its requirements are met.

**Exit.** Validate every eligible species from approach through ownership in controlled tests. Exercise insufficient skill, missing food, full stable, interruption, failed attempt, success, naming, transfer where supported, save, return and release. A successful tame removes exactly one member, transfers its appearance and updates the guide once. Never double-pay a kill, hunt, quest or tame. Preserve the first-day Harbor Gull objective and test replenishment if a gull is tamed. Verify a unique boss cannot be removed to bypass progression.

## M8 · Bridge swimming, crowd sound and SQL Boost

| Report and local source | Required combined verification |
|---|---|
| **Swimming beneath high river bridges.** North Street reproduced the dry deck and grade obstruction. The existing patch keeps swimmers on connected wet cells under a fixed high span and pedestrians on the deck. | Survey all 18 known fixed crossings in both directions, including Harbour's shallow lips. Swim upstream and downstream with native input, wade where appropriate, confirm current, stamina, visibility, dry ramps, banks and save/relaunch at both levels. Preserve sailing clearance, mounts, low crossings and the moving Market bridge. Repeat with nearby waterfowl and a pursuing creature. |
| **Crowd sound starts and stops abruptly.** Retain the market loop. Sample visible townspeople within nine tiles every 0.75 seconds, exclude the strongest contributor and fade toward the remaining distance-weighted total capped at 40% before effects volume. | Walk from no people to one, then several, through a dense market and back out. Verify smooth approach, lingering, retreat and town exit without restarts. Ignore wildlife, companions and monsters. Fade on stale observations and combat. Stop immediately on mute or hidden tab. Check effects volume, repeated entry, sparse streets and separate harbor, cave and wilderness sounds. Listen on an audio-capable client. |

**Evidence to carry forward.** The local fix receipt records 138 focused rules, bridge and effects checks across three profiles, desktop stairs and helm. See the bridge plan in source `be6c1ffb` at `game/docs/plans/2026-12-23-high-bridge-swimming.md`. The original North Street failed control and the shallow Harbour survey are retained there. Prior desktop and emulated phone captures do not prove physical-device behavior or full account relaunch. Windows WebKit exercised silent fallback only. Exercise [water and habitat boundaries](../../qa/rules/wilderness-boundaries.test.cjs) and [player controls](../../qa/journey/living-wilderness.cjs) against the combined changes. Record audible and hosted limitations separately.

### SQL Boost · One question per ordinary attack attempt

**Reproduced and corrected locally on December 25.** With no attacks remaining, a voluntary Boost can settle without granting any attacks. Auto-attack then starts a fresh mandatory roll immediately. Both Attack and Spark produced two questions with zero attacks between them. The five-attack retry counter currently delays another voluntary Boost while allowing the new required roll.

**Agreed behavior.** When the player selects SQL Boost and then Attack or Spark, use one question for both the boost and the mandatory requirement. Reuse a pending required question and its draft. A successful answer covers five basic attacks in total, including the opening strike if it resolves immediately. Resume ordinary mandatory checks when the sequence is spent.

| Answer | Outcome |
|---|---|
| Correct independently | Five attacks with the earned damage bonus |
| Correct with assistance | Five attacks at normal damage, including a correct assisted lesson or corrected query |
| Incorrect on commitment | Apply existing failure consequences once, stop auto-attack and leave the result available for review. Wait for an explicit new attempt. |

Preserve the free syntax repair within the same question. Cancellation grants no attacks and retains the existing draft and roll rules. Keep current eligibility, resource costs, cooldowns, target and Circle boundaries. Preserve the repeat setting on voluntary refresh. Leave unboosted combat, support actions, guided encounters, ranked bouts, authored challenges and taming SQL unchanged.

**Verification.** Add regression cases to the [Boost rules](../../qa/rules/boost.test.cjs) and [player journeys](../../qa/journey/index.cjs). Exercise Attack and Spark with a forced required opening and a voluntary opening followed by a forced required roll. Check correct independent and assisted answers, new lessons, syntax repair, incorrect answers, cancellation, reload and a mid-sequence refresh. Count questions, strikes, damage, costs and remaining attacks. After a correct answer, verify that all five attacks can resolve without a second question. After a failure, verify that another prompt requires a deliberate retry. Check that ordinary rolls resume afterward. Verify the [mastery policy](../../src/sql_mastery.js) and [sequence logic](../../src/combat/live_combat.js) on the combined source.

## Runtime and persistence across milestones

1. **Ownership.** Put habitat eligibility and group decisions in testable rules. Scene supplies terrain queries, actual movement, proximity and rendering. Game and existing character and household systems commit rewards, life changes and harvests. Do not add a second loot or taming pipeline. Start with an in-memory diagnostic switch during development.
2. **Stable lives.** Keep existing territory origins, slot IDs, saved patches and generations verbatim. Assign each new group a stable home ID and each member a slot distinct from its changing coordinates. A group crossing a region changes its location once. Death, taming, ownership transfer, respawn and cooldown each have one authority. Reserve harvested and claimed positions before fitting new ones. An unavailable placement gets a bounded retry. Never replenish on camera movement, reload, clock rollback or character switch.
3. **Persistence decision before M1 implementation.** Prefer deterministic reconstruction of unchanged groups plus sparse records for changes. Preserve location and intent for committed or recently seen groups. Verify whether the existing save can represent this safely. If a new record is needed, specify scope, defaults, versioning, migration, validation and recovery before writing it. Exercise historical saves, multiple slots, different worlds, failed storage writes, offline update, rollback and repeated load. Keep previous readers safe and preserve player deeds, plots and guides.
4. **Nearby.** Full movement, separation, sight, collision and interactions for visible groups plus a camera margin. Pin active fights, current taming, tracked animals and unclaimed loot. Respect the current movement and animation clocks. No full-map search per frame.
5. **Surrounding.** Update group goals at a lower staggered frequency. Budget path searches, cache connected sections and revalidate blocked tiles. Use different wake and sleep distances to prevent oscillation. Keep minimum notice at mounted speed and on camera rotation.
6. **Distant.** Store coarse positions, activity and next transition. Advance using bounded calendar steps when revisited. Reconstruct members on legal cells outside view. Never simulate rewards in the background. Under load, reduce cosmetic movement and distant updates first. Never remove a visible threat, a reserved resource or an active interaction to meet a frame target.

## M9 · Combined acceptance, evidence and release

All thresholds are initial design targets to validate against M0. Keep existing safety, release and performance checks intact. Record baseline, candidate, worst seed, failures, profile, captures and decision for each milestone.

| Gate | Proposed evidence and pass condition |
|---|---|
| Travel | Zero completely empty fresh mainland journeys in the fixed matrix. On Four Fords–Tallyport a typical daylight run shows forage, wildlife and a monster opportunity without requiring combat. Start with a 90th-percentile longest stretch without any visible forage, wildlife or avoidable hostile opportunity below 100 traveled tiles. Inspect every gap over 150 tiles for terrain, view and intended solitude. Report road and off-road results separately. |
| Variety | Different seeds change group composition, ranges and patch positions. A reload of the same save retains depleted lives and avoids rerolls. Compare counts by habitat, time and region so a global average cannot hide a barren route. |
| Legality | No dry-land fish, unreachable ground animals, blocked doors, bridge-level confusion, placements inside protected areas or duplicate group members. All 135 route entries and 40 fire clearings remain usable. |
| Behavior | Observe grazing, regrouping, flocking, individual spacing, shore transitions, predator alarm, pack retreat, seasonal relocation and recovery after obstruction. Test day-to-night changes in view. |
| Balance | Compare low- and high-level characters, fresh and depleted areas, forage and loot per active minute, skill gains, rare sightings, supply, damage and deaths. Investigate shifts over 10% in ordinary earnings and travel time. Verify named targets, guides and early lessons remain attainable. |
| Performance | Compare like-for-like repeated captures against M0 on all three profiles. Target no more than 5% regression in p95 frame time and 10% in peak memory and startup. Report p99 stalls, actor counts, storage growth and offline size. Profile worst-case flocks plus combat. Clearly distinguish emulation from hardware. |

**Verification sequence.** Add deterministic unit and generated-map audits, then controlled scene scenarios and real journeys. Cover [world travel](../../qa/journey/grounds.cjs), [living world](../../qa/journey/living-wilderness.cjs), [farming](../../qa/rules/livelihood.test.cjs), taming, guide and hunt charts, combat, satchels, fishing, mounts, sound, weather, saves, identity and offline startup. Register new tests in their owning suites and confirm discovery. Open phone 390×720, landscape 844×390 and desktop 1280×800 evidence. Follow the [workflow](../05_CODING_WORKFLOW.md) and run the full inventory, including recovery, shared world and identity checks.

**Integration.** Keep each checkpoint independently diagnosable in isolated work. Compare against the same controls after placement, movement, reactions, art, guide and taming changes. Coordinate shared browser capacity and timing with the existing hotfix owner. Stop on invalid placement, lost rewards, forced encounters, save corruption or material mobile stalls. Repair and rerun the affected checks, including recovery with the prior reader. Preserve failure evidence, saved lives, art baselines and legacy identities.

**One release decision.** Synchronize gameplay, architecture, routes, guide and dated owner decisions. Register tested sources and dependencies, including the guide drawings, both existing fixes and the planned SQL Boost correction. Require one integrated candidate covering M0–M9, including all regions, one reviewed guide study per final species and the single-question Attack and Spark checks. Resolve open decisions and missing approvals before selection. No independent feature or fix rollout under this plan. The authorized release owner verifies the exact combined source and hosted journeys and records the published SHA, Actions link, date, available HTML hash and limitations once in [release history](../RELEASE_HISTORY.md). Close the plan and bridge record together when verified.

### December 25 integration record

Local work on `codex/living-wilderness-integrated` starts from the verified main tip above. Keep this branch private until the remaining art, eligibility, behavior and integration work is complete. No public delivery or release claim.

- **World.** [Population](../../src/creatures/wilderness_population.js) respects protected Pilgrimage cells and weather, uses habitat-appropriate regional crops, and assigns wolves off-road pack behavior. A wet-only group cannot choose a dry bank. Fitted road 1 has 569 centers on this map. The synthetic traveler with world seed 3094906509 found wildlife within eight tiles of 100 centers, aggressive creatures near 72 and reserved forage sites near 67. The longest empty gap was 104 centers, compared with all 569 in a deliberately empty control. This measures proximity. The separate landscape player check confirmed a rendered deer and personal sketch notification from the road. Retain the long gap for balancing.
- **Guide and ownership.** [Wilderness rules](../../qa/rules/wilderness.test.cjs) reproduce and prevent reuse of an unpaid offer by a different character. Validated the owner again on grade, soothe and abandon. A stylesheet conflict hid the discovery button below the active canvas. Closing the adjacent journal rule restored activation. WebKit sent a pointer press without a click for the Tame control. Restrict the existing menu touch fallback to the live workspace, offer stamp and eligible controls. The repaired WebKit journey completed all three SQL answers and verified one serving, one stable transfer, one sighting and a reload.
- **Bridge and crowd.** The initial test required deep water three tiles before the deck. The survey showed a shallower approach. Target the immediately adjoining deep cells instead. All 18 fixed spans had at least one wet channel. Checked real taps both directions at North Street, stamina and dry deck. The [browser cases](../../qa/journey/living-wilderness.cjs) measured zero for a lone resident and Chromium gain ramps to 0.4 and back with a 0.35 second time constant. Windows WebKit exercised silent fallback. No physical phone or live listening claim.
- **SQL.** [Boost controls](../../qa/rules/boost.test.cjs) reproduced a missing sequence, immediate repeat and reduced first strike on assisted answers. Covered Attack and Spark with forced and voluntary rolls, ordinary assistance and refresh, missed answers, cancellation, draft repair and ownership of the opening strike.
- **Verification issues.** A clean build initially reported 59 files outside the packed manifest. The packer verifies original sheet hashes, requires byte equality with existing outputs and appends new records without changing old entries. The 6,136-file check passed. Aggregate desktop capture retention crossed the 8 MiB budget after the preceding journeys. Use focused captures and ordinary uncaptured checks within the original limits. The first depletion control omitted the saved patch position. Corrected the fixture to match the harvesting writer. No existing checks, limits or baselines were relaxed.
- **Open.** Complete production movement art, non-surface encounters and taming, seasonal and search balance, full proof and hosted delivery before closing. No unique or quest encounter may be converted into a tame as a shortcut.

### December 25 local verification

The integrated checkpoint `8dc414780ad954110457f914643983ba66d0f387` produced a 370,361,390-byte package with 2,595 files. Local package SHA-256 `32383a313efd6a20fc63e2b57be78607f6d45db924c68a51937578af18d5fb44`. Local HTML SHA-256 `568c6151594934bd2a6dad0f8f08ef2994504861925566d0e3692dfb085334c2`. This is development evidence only. No candidate submission, production receipt or public delivery.

- `npm test` passed 107 checks across 16 files. The packed art verifier accepted all 6,136 files. New tests add coverage without changing existing assertions, thresholds, timeouts or exclusions.
- `npm run check -- desktop-chromium` passed all 20 normal journeys, including first arrival, combat, field work, separate worlds, interruption, recovery and offline relaunch. `npm run play -- phone-chromium wilderness-` and `npm run play -- phone-webkit wilderness-` each passed four focused journeys. These use synthetic local accounts. The deep and hosted matrices remain open.
- The road census across these browser runs measured animals within eight tiles of 99–112 of 569 positions, threats near 73–94 and forage sites near 67. The longest gap was 104–108. Opened 390×720 guide, taming and crossing captures, 844×390 deer notification and 1280×800 guide, crossing and combat captures during integration. The raised landscape notice now clears the hero. Early WebKit shots caught placeholder terrain during scene load. Review settled terrain on the final art pass. No physical-device results.
- Separate desktop controls on the same package confirmed an independent answer on Attack and on Spark delivered a first strike with four boosted strikes left, while an incorrect Attack stopped for review. An overallocated synthetic mage correctly opened recovery. Moving the existing sword allocation to magery fixed the input without altering the reader.
- **Art inventory at the earlier checkpoint.** The 167 missing guide integrations include four existing loose-color studies on the last original sheet, covering Plains Bison, Capybara, Green Anaconda and Jaguar. 163 new drawings remain. Keep the artwork decision open. The single build still requires 107 surface motion sets and support for the other encounter types. Do not publish this checkpoint separately.

### December 24 local engineering record

The isolated branch includes the two fixes from `be6c1ffb` alongside the planned game changes. No push, release claim or hosted verification. Keep the complete build together.

- [Regional catalog](../../src/wilderness_species.js) defines 226 identities. Of 155 surface profiles, 48 have runtime art and 107 still need it. The other 71 entries cover separate encounters. A profile is a design record, not proof of a playable spawn. The guide and taming allow only supported identities. Existing names, owners, quest lives and rewards retain their own keys.
- [Placement](../../src/creatures/wilderness_population.js) fits extra territories with separate draws for road and off-road habitat. [Scene integration](../../src/scene_wilderness.js) handles shoreline membership, saved lives and group rest. Day, dusk, night, dawn and local weather affect one daily draw per group. Visible groups, selected targets and active taming attempts are protected. [Movement](../../src/creatures/wilderness_groups.js) covers herds, flocks, spacing, flight, regrouping and adults guarding young. Full predator and seasonal migrations remain open.
- Early geometry fixtures covered 16 seeds and 96 synthetic routes. All had opportunities in all three categories. 78% of sampled positions had no nearby animal home. Longest empty stretches measured 41 tiles at p90 and 59 at worst. This measures potential homes before activity, visibility and movement.
- The early fitted map diagnostic uses a disposable game, loads all eight regions and samples a square eight tiles each side of every road center. Compare the same map with and without the added actors. An early single-region reading of 228 empty tiles on Four Fords–Tallyport is not a matched control. The initial visual helper stalled at the opening chooser. Use the normal development fixture for repeatable diagnostics.
- Seed 196417 on the rebuilt local game had forage, animals and threats near all nine fitted mainland roads. On the 572-tile Four Fords–Tallyport path the longest gap was 227 tiles excluding supplementary sites and 107 with them. Animals were nearby on 17% of centers. The worst remaining road gap was 128. This geometry sample cannot certify what is visible while running. Check the three gaps over 100, the 234 added plant sites, forage income and loading behavior at region boundaries.
- A missing browser path prevented an initial launch. Using the installed Playwright cache restored it. The item-weight bundle fixture omitted the new catalog dependency. After adding it in runtime order, 556 checks in the affected suite passed. The world suite exposed a missing catalog in its current save fixture and an unnecessary call into herd code during ordinary respawns. After both corrections, 264 checks passed including historical readers. The overlapping focused selection passed 211 checks.
- The pre-activity integration passed 15 browser cases across phone Chromium, phone WebKit and desktop Chromium covering the crowd fade, high bridges, cat sighting, marsh hart and gull. After adding group rest, the fitted map audit passed and six local captures were opened at 390×720, 844×390 and 1280×800. In portrait, trees obscured a deer before a clear sighting. Gulls with raised wings already approach player height at the quay. Keep the small-creature floor and review other poses. These are desktop browser simulations. Physical phones, a listening pass and the full release matrix remain open.
- Local checkpoint `d0b46110` has a passing source receipt for logic and whitespace. The subsequent menu inventory check caught direct screen references. Switched the card to the existing pause and menu checks and retired the unused exemption. All 564 menu checks and eight journal checks passed. Repeat the browser journeys on the final code when the shared runner is free. Use the current inventory on all three profiles because saves and shared runtime files are affected.
- [Gull journey](../../qa/journey/living-wilderness.cjs) checks one new sketch, a fish offer, three SQL answers, one animal in the stable, the remaining flock and unchanged tutorial kills. An earlier manual check confirmed that a full stable blocks the offer. Preserve the discovery and reserved member across relaunch in the final matrix.

**December 24 · Creature illustrations, local only.** Casey rejected the fully rendered color studies as too polished. The revised [sketch set](../../../arttools/creature_sketches.json) uses visible graphite construction lines, unfinished edges and selective watercolor. Require one study per canonical creature for the notice and guide. Check fine marks at phone and desktop sizes, unique identification, sealed entries, legacy aliases and offline availability. All 59 currently available pages have individual drawings. New studies become necessary with new pages. Four extra sketches in the last sheet remain outside the packed game. These illustrations do not supply animation frames or reduce the outstanding surface art count.

**Local art verification · 2026-12-24.** Source `4935275681545a38e25084c917a1123d55929f2e` passed 598 focused Node tests, whitespace review and nine browser cases. Verified 59 distinct studies and matching offline hashes. Opened both packed contact sheets and consumer captures of the Dock Cat at 390×720 and 1280×800, the pony and courser across desktop and 844×390, and the Harbor Gull notice on all three browser profiles. The smallest WebKit preview loses fine pencil detail. Full pages retain the lines and wash. These are emulated browsers, with physical devices and personal art review still pending. This receipt covers the illustration change only. Keep the integrated build on hold.

### December 25 · Animal sprite review 01, visual direction approved

- **December 25 · Website guide.** [Movement samples with the traveler](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/wildlife.html) and the [three wildlife approvals](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html?set=wildlife) are available on the existing review site, version 30, Site source `ded54ff88aff8902aa88e836b328c0f741cdda14`. Native deployment `appgdep_6b2e998c137c8191ae5f40f7a17cab64` succeeded via remote build after the archive transfer timed out. Casey approved the samples in chat. Game delivery remains pending. All 490 prior catalog records were preserved. The initial local ledger required its two existing schema migrations on the disposable preview database. After setup, all three samples opened with the correct ledger controls at 390×720 and 1280×800 in local Chromium. Each has eight distinct side movement frames and eight directional frames paired with a synthetic traveler's standing sprite. No decision was submitted.
- Local review file `Animal-Sprite-Review.html` compares Plains Bison, Capybara and Green Anaconda with their guide sketches and the [painted bay template](../../../character-studies/horse-herd/template.png). Five painted views plus three reflections follow the [horse projection convention](../PAINTED_HORSES.md). Eight side poses per animal are exploratory. The bison needs hoof contact corrections and the snake needs a traveling wave. Check short steps, wet transitions and all combat bearings before production acceptance.
- Opened staged 390×720 and 1280×800 Chromium scenes with the same traveler on grassland and at a riverbank. The first size comparison made the bison too tall. The second used 75% of that scale. A smaller adult represents the calf for size only. The captures use stationary review actors. They do not verify movement, discovery, combat, natural density or actual devices. Verified every tab, image load and frame control at both widths. Local source receipts and scene fixture are in the isolated worktree under `work/wild-review/`.
- Guide pack complete locally. 59 originals unchanged, four unused sketches recovered and 163 new drawings accepted for packing. All 226 outputs are distinct. A second pack reproduced the same bytes. Local `npm test` passed 118 checks across 17 files.
- A synthetic map initially lacked sites for 104 surface profiles. Fitting missing homes exposed eight coastal gaps. The legal shore survey now includes reachable region 1 sand. The repeated survey found 504 supplementary territories with no missing survey homes. This is one map. Full coverage and timing checks remain open.

**Production review criteria.** Check each animal beside the same player, on the actual terrain and in the guide at phone and desktop sizes. Inspect directional silhouettes, motion, feet or waterline, selection and occlusion. Use the established production process only after approval.

| Subject | Size target in player units | Review scene |
|---|---|---|
| Plains Bison | 1.1 high, 1.7 long | Open pasture, six adults and a calf. Read the shoulder hump, spacing and protective turn. |
| Capybara | 0.56 high | Four on a muddy bank. Check the small silhouette as the family enters water. |
| Green Anaconda | 0.5 minimum visible extent, 3.25 long | A single snake among river roots at dusk. Keep the body readable on land and in the water without enlarging the head to player scale. |

| Checkpoint | Local checkpoint before final integration | Evidence requested at that checkpoint |
|---|---|---|
| M0 baseline | Geometry fixtures and fitted map diagnostic | Fitted journeys, failed controls and performance captures |
| M1 populations | Local placement and activity | Occupancy, rarity, guided search, corridor coverage and persistence |
| M2 behavior | Local groups and shore logic | Group and family responses, obstruction, water and boundaries |
| M3 encounters | Local threat placement and shelter | Safety, weather, monster mix, seasons and economy |
| M4 regional roster | 226 profiles defined locally | Complete catalog, alias and habitat audit, exceptional conditions |
| M5 art and size | Three world samples approved, production motion in progress | Approvals, gull comparison, all-species audit and device captures |
| M6 guide | 226 distinct studies packed locally | Reconcile final roster, check devices, deduplication, knowledge, maps and character isolation |
| M7 taming | Supported surface encounters locally | Classification, difficulty, unresolved encounter rules and ownership proof |
| M8 bridge, sound and SQL Boost | Bridge and sound integrated locally from `be6c1ffb`. Double prompt reproduced and corrected locally for Attack and Spark | Verify Attack and Spark, combined regression, full relaunch and audible checks |
| M9 integrated build | Storyline verified and changes reconciled locally | Complete save and performance checks, batch selection, CI, hosted verification and closure |

## Integrated review · December 25, 2026

Casey approved the website samples, all remaining artwork through the built-in image tool, and one release through delivery. No paid runs. The integration includes local engineering `8dc41478`, checkpoints `3bffd006` and `6bbbe5db`, encounter work `6efdc770` and reconciliation `38cb8dac`. The five intervening main revisions through `202fd5da` add Pilgrimage closure, documentation checks, fee and refund guidance and the town reload check. They introduce no further game output. Review covers the entire change since the verified Storyline source above.

- **M0–M4.** Surveyed the fitted map with seeds 3094906509, 0, 1234, 9999, 12, 777, 34, 86, 123, 2026, 8381 and 108. The first run missed one or more of White Pigeon, Stray Terrier and Marmot in seven worlds. Seed 9999 lacked a supplemental animal near the road and 123 lacked a supplemental monster. Added a seeded search of remote dry sites and an extra placement attempt for missing categories on long roads. The same 12 now fit all 201 surveyed species. Each Four Fords route had 1–5 extra animal homes, 1–4 monster opportunities and 5–9 forage sites within eight tiles. The first seed had five actual verge plants near the road. This is a location survey. Day, season, movement and line of sight still determine encounters.
- **M2 and M7.** An unpaid preview was keeping a distant group awake. Cancellation now leaves it eligible to rest while paid reservations remain bound to the right life. Covered by the reservation, group and isolation cases. Natural animals keep their own combat and reward identity. A separate outdoor counterpart makes a dungeon species available without capturing a scripted encounter.
- **M5 and M6.** All 226 drawings are registered. The 137 new directional bodies cover 107 surface additions and 30 further encounter species. Each uses five painted angles plus reflected bearings, four travel phases including neutral and one defensive pose. Corrected the reversed bearings in Dune Ray and Keelbreaker and replaced two ambiguous serpentine silhouettes. Packed art updates add and register the new files. Existing baselines, timeouts and assertions remain in force.
- **M8.** The five wilderness journeys exercise actual road opportunities, painted frames, discovery and saved taming, bridge levels and the crowd envelope. Boost tests force both mandatory and optional openings on Attack and Spark. Two Chromium timing probes saw a canceled `s_click.wav` request. A late button activation could miss the picker handoff before terrain generation. Entry now awaits that bounded load after painting. A late-click unit case and fresh runs in both Chromium profiles and phone WebKit passed.
- **M9 timing sample.** Compared a local rebuild matching live HTML with the integrated development build at 102 packed bodies, before the final habitat search. One settled 360-frame arrival sample per profile, desktop Chromium, phone Chromium and phone WebKit respectively. Live → development p95 frame times were 50 → 50, 33.4 → 33.5 and 81 → 81 ms. P99 was 66.7 → 83.3, 50.1 → 50.1 and 131 → 128 ms. Entry took 16.37 → 16.54, 16.06 → 16.31 and 20.87 → 21.22 seconds. Rough Chromium heap samples were 468 → 468 and 391 → 415 MiB. The browser does not report precise peak device memory. Actor counts grew from about 2,940 to 3,398–3,437. These samples do not establish physical hardware, worst-case flock timing, long-term income balance or every weather and terrain combination.

### Verified release

[Living Wilderness shipped December 25](../RELEASE_HISTORY.md#living-wilderness). Local source `bf72f52f230973dd2c1a4b859db0a12e356638bb` passed 128 checks across 19 files, 6,577 registered art file checks, all five wilderness journeys on each of three browser profiles, the 33-path documentation check and whitespace review. Opened desktop 1280×800, emulated 390×720 and 844×390 views. A landscape capture taken immediately after relocation showed terrain still loading. The settled capture showed the road, the Jerboa and the field-study notice. In the three focused journeys, animals were near 82–98 of 569 sampled positions. Each had five actual harvestable verge plants and a longest combined gap of 89. This census measures nearby opportunities. It cannot guarantee a sighting on every journey.

The integrated offline copy is 402.3 MB, up from 369.1 MB at the Storyline baseline. The published game matched the release, public HTML, manifests, worker, bundle, SQL engine and icon checks. Sixteen additional public files matched their reviewed bytes across the five new animals sampled and the Harbor Gull study. The release record contains the complete CI, delivery and archive evidence. Future crafting drops and device testing remain separate.
