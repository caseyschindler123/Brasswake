# Brasswake: art style and art pipeline

Last updated December 31, 2026. This guide owns image style, source preparation, packing and visual review. The [measured town method](TOWN_DESIGN.md) and [dungeon design](DUNGEON_DESIGN.md) own spatial rules. [Release history](RELEASE_HISTORY.md) records verified source identities and review limits.

Use the [artwork review protocol](ART_REVIEW_PROTOCOL.md) for source, fit and play-scale evidence. The [verification workflow](05_CODING_WORKFLOW.md) distinguishes direct scene captures, ordinary movement and real audio or save checks. Choose coverage by the change and preserve the relevant physical entrance, grounded placement, and packed-art checks.

## Authored images

Every in-game image must use authored artwork. This includes objects, characters, props, fixtures, icons, interface ornament, projectiles and effects. Never create these images programmatically, even for a temporary fallback. Code may load, crop, position, project, animate and composite finished artwork. Keep an existing authored image while a replacement is pending. If none exists, flag the missing art and leave it pending.

For example, a wall rack has a painted wooden frame. Fit the inventory weapon to that frame and project both along the wall. Removing the weapon reveals the same empty frame. See [the housing fit](systems/housing.md#weapon-racks-and-armor-stands).

## The look in one paragraph

Bright, colourful medieval fantasy in clear daylight. Realistic proportions, nothing cartoonish, nothing grim. The world is seen top-down from a raised camera, from above and slightly in front, so roofs and front walls both show. Tallyport, all eight dungeon interiors and the area around owned estates use a diagonal 2:1 projection. See [Measured town design](TOWN_DESIGN.md). Characters, creatures and props are a detailed hand-painted pixel look. Portraits, story scenes and the paper-doll figure are hand-painted illustration. The reference point Casey keeps returning to is Ultima Online: humans who look like real people, gear you can see on the body, a world that feels lived in.

Every prompt starts with the global style line kept in `art_prompts.json`:

> Art for a 2D top-down fantasy role-playing game. Bright, colorful medieval fantasy in clear daylight. Realistic proportions, nothing cartoonish, nothing grim. No text, no borders, no watermarks, no drop shadows.

## Rules for every image

- **One finish standard for every visible game element:** shape, texture, lighting, perspective, scale and connection to its surroundings must meet the approved painted style. Apply this standard to all finished paintings and their placement. Jambs, lintels, corners, flashing, coping, signs, stair housings and roof junctions need the same care as characters, props, terrain and interface ornament. Inspect actual game-size and native-resolution images before accepting them; compare world objects with an adult and their supporting construction.
- **Keep entrances visible:** buildings have fitted regional door surrounds with no entrance awnings or canopies. Framing sits outside the real aperture and moving leaf. Grade-level thresholds meet the land; stairs belong to actual changes of level.
- **Every staircase shows support, direction and connection to another level.** Give ascents walls, landings or an exposed supporting structure that follows the stair outline. Fit descents into floor openings with thickness, a readable rim and treads visibly below grade. Vary the construction with the place and its use. Use low foreground rims where a full retaining face would hide the opening. Match the surrounding material, wear, light and perspective, and compare with an adult at actual phone/desktop size. Check this spatial logic as well as alpha, joins, dimensions and visibility beneath fixed HUD labels. Move collision, interaction and reciprocal landings with relocated stairs.

- **No text** anywhere: no letters, numbers or signs with writing. A shop sign is a picture, such as crossed staves or a tankard.
- **Transparent sheets have nothing behind the subject.** Every transparent-background sheet must carry both lines below. If a prompt is missing them, ask Casey before changing the prompt master:
  - No ground, no shadow, no grass, nothing behind the character or object.
  - No glow, haze or backdrop.

  Haze and glow reaching the frame have broken slicing more than once.
- **Separate pieces on one sheet are evenly spaced, none touching**, each centred in its cell. Nothing crosses from one cell into the next.
- **Same camera in every piece:** raised, from above and slightly in front, about 35°.
- **Even daylight:** soft light from the upper left, no cast shadows on the ground.
- **Colours the game recolours stay neutral.** Dyeable cloth is plain off-white. Metal is plain steel grey. House walls are pale off-white and roofs mid grey. Grips are natural brown leather or wood, never coloured. The game tints these areas.
- **References:** a section with `need_ref` uses a reference image for style, size and camera. When a second reference only shows style, the prompt says not to copy its person or gear.

Town stairs use two registered paintings of one flight. From below, raised timber rails and visible risers lead to the upper landing. From above, a flush stone lip surrounds steps descending into shadow. The same landing coordinates drive floor transitions and saved positions. The source receipt and packing script are in `arttools/venue_stairs_inputs.json` and `arttools/venue_stairs.py`.

## Wilderness camps

Twenty-four painted exterior landmarks use eight built-in ImageGen sheets. The original PNG names, source hashes, crops and prompts are in [the source receipt](../../arttools/wilderness_inputs.json). Replay `arttools/wilderness_art.py <raw-dir>` with Pillow 13.0 against the archived PNGs. It derives the standalone transparent WebPs and art dimensions from the recorded sources. The scene uses authored ground contacts and spawn homes for each site.

## Art previews

Use the [artwork production and review protocol](ART_REVIEW_PROTOCOL.md) to connect the selected reference, packed source, renderer proof and Casey's decision. Its family table covers characters, wearables, mounts, creatures, scenery, interface and effects.

Show art concepts directly in chat. Use a gameplay screenshot for scenery when judging how it fits the map. Use the saved phone approval ledger for the entire character-art register. Preserve existing decisions, include pending proof requests and keep the affected views independently reachable. Other general art can use a direct chat preview.

## Curating world-object artwork

Every recognizable world object must look like finished Brasswake artwork. This includes horse stalls, gates, rails, furniture, gaming tables, chairs, troughs and other building fittings. Select a suitable accepted painted asset or create a properly authored asset that matches the established raised camera, realistic proportions, materials, lighting, detail and scale. New art is not accepted merely because generation succeeded.

Do not ship flat rectangles, plain polygons, generic canvas boxes or other placeholder-quality stand-ins as finished world-object artwork. A functional horse holder is still unfinished if its timber, joinery, ironwork, perspective or relationship to the horse looks crude. Procedural collision, placement, masking, recolouring, terrain joins, effects and interface symbols remain appropriate uses of code; they do not excuse replacing a recognizable physical furnishing with an uncurated primitive.

Codex owns curation before release. Inspect the actual source cut and the assembled object at native scale, 390×720 and desktop dimensions, beside the actors and neighbouring accepted art. Check silhouette, depth, texture, grain, transparency, joins, contact with the floor and foreground/background overlap. For stalls, the horse must stand naturally inside the structure with readable body/legs and correctly overlapping rails. Reject or replace art that looks like a placeholder, even when collision and browser assertions pass. Screenshot capture alone is not visual acceptance.

Missing or loading art must not silently reveal a crude production fallback. Preload required fixture assets or keep their presentation pending. Prototype stand-ins belong only in disposable development views and must be removed before publication. Casey is not assigned routine curation or QA; a direct rejection from Casey overrides an earlier agent acceptance and holds that artwork's release until corrected.

## People

**First strike props.** The [practice sheet](../art/dj/first-strike.webp) uses a two-by-two arrangement. Read across each row for the whole dummy, burst, stump and letter. Match the red target and oak foot to the field [dojo sheet](../art/dj/dp.webp). Register all three dummy states at the base. The shadow stays on the mat. A short flash clears as the [nine painted fragments](../art/dj/strike-debris.webp) lift away, spin, land and bounce. The first six cells hold the sack, arm, torn cloth, timber, cloth and rope. The last three supply loose straw and a splinter. Check the broken base and scattered pieces again after the player wakes. The scene retains the existing field cast and the replacement practice target.

**Pilgrimage close views.** Anchor each painted performer at the same contact point used in the field. Use the saved appearance, distance gait and directional poses. Keep props in the same plane as the hand or floor they touch. Keep the SQL level above the actors as the camera moves. The initial sleeve and rope exchanges stay in the ship view. Keep choices outside the picture. Inspect approach, contact and recovery in [motion review](character-assets/motion.md).

**Field movement.** Compare the [mounted rider](character-assets/measurements/mounted-field-fit.md) and [swimmer](character-assets/measurements/playable-swim-fit.md) to the same person running at the same camera scale. Keep planted hooves steady during support. On foot in water, keep the surface against the legs at rest, omit the dry shadow and show small splashes on contact.

Start with the [sprite production handbook](character-assets/SPRITE_PRODUCTION.md) and [character register](character-assets/README.md). Preserve adult proportions near seven heads tall, the distinct male and female silhouettes, the complete painted figure and the same anatomy through each action. Use the elevated camera for gameplay. Check the frontal doll, turn, walk and Marigold appearance with the same saved look.

Use the distance-driven 12-key walk and 14-key run in 24 playback slots. Keep the authored action timing and grip from [the approved controls](character-assets/w34-methods.md). Fit the whole head by bearing. Check Standard waves, Light straight cuts and Dark coiled and gathered styles on the corresponding skull. Preserve separate cloth, metal, leather, hair, skin and trim ownership under dye and lighting changes.

Named dialogue illustrations use their own paintings, including Reid Wagner’s nursery portrait. Compare the illustration selected for the speaker with the resolved town actor and the original artwork, checking face, age, hair, headwear, skin and visible clothing. Creation and services can use a fitted frontal portrait. World speech selects eligible speakers before drawing a portrait. [Illustrated actors](character-assets/person.md) · [Conversation and portrait selection](../src/game.js)

## Shared directional NPCs

Human services, teachers, rivals, Tamsin, residents, travellers and dojo fighters share the painted figures. The fitted identity system gives generated residents both loose and gathered cuts through stable appearance seeds. Named NPCs retain their saved appearance choices. Stable skin, hair and clothing palettes reflect each town, with gray or white hair on older residents. Brackwater tends toward deeper skin tones, Kell and Highwatch toward lighter tones and blond hair, and Aldermoot has the widest mix. Authored builds and heights remain independent of gameplay.

World frames compose lazily through bounded caches and generated ground/head/hand slots. Stationary staff turn toward the player. Human wandering may use diagonals when both cardinal clearances permit. Seated residents use an authored seated pose, and dojo mats sort behind fighters. Inspect native contact sheets plus actual 390×720 and desktop scenes; captured screenshots must be opened. Browser emulation cannot establish physical-iPhone approval.

## Creatures

Painted directional cels use a fixed ground origin and the approved standing body. Travel advances by world distance. Attack preparation, release and recovery follow the encounter's clocks. Keep the native wolf gait and the existing insect cycles. Use the [creature animation guide](CREATURE_ANIMATION.md) for commission, packing and verification.

The shipped creature controller reuses painted facings and distance-driven gaits. Alert, preparation and release move the body around the registered support point, with distinct weight shifts for casting, heavy blows, leaps and dragon attacks. Keep feet, flight baseline, shadow and selection bounds registered. Human opponents use their fitted action frames.

Species-specific releases include physical shots, travelling spells, breath cones, a lightning line and aimed area effects. For example, the Rivet Thrower fires a physical shot, the Crystal Seer uses a lightning line, and the Ashwing Dragon hurls a slower bursting fireball. Use body pose, gathered magic, the released effect and its impact to communicate danger. Keep predictive ground marks and tactical coaching out of ordinary encounters. Solid cover stops a shot and damage resolves at impact. Passive, tamed and stable actors follow their own activity paths. [Creature attack definitions](../src/combat/creature_attacks.js)

Cinder Drakes and Ashwing Dragons have separate painted bodies and five authored headings. Their three opposite headings mirror the corresponding paintings. The packer registers the bearing claws to a common origin so wings and tails can extend around the feet without lifting the creature off its shadow. Variant humanoids can use existing fitted equipment, while other related forms use the accepted family sprite at a species-specific scale. The [source receipt](../../arttools/monster_family_sources.json) records the four built-in ImageGen sources, their prompts, hashes and ground points. Replay with `python arttools/monster_families.py <raw-dir>`.

**Regional taming.** The encounter layers a transparent profile over an animal-free habitat. Ground poses use the opaque support pixels of each profile to align the feet and shadow on the habitat's ground point. Water, perch and overhead poses use independent placement. The three selected Brackwater paintings and 21 additional framings of existing scenery cover eight regions.

Existing four-direction walk sheets keep their painted gait phases, with a foreshortened side profile on diagonal steps. The directional creature atlases add five native paintings for creatures previously drawn from a single image. Opposite headings mirror where the silhouette allows it. Nineteen creatures with handed weapons or other asymmetric equipment have three independent right-facing paintings. The sheets preserve the original foot or flight baseline across headings. Each of the 86 species in these atlases has a short movement cycle in all eight bearings. Footed creatures alternate their visible contacts, while hoppers tuck, the bat folds its wings, and the wraith and swimming creatures move their trailing cloth, body or tentacles. Phase follows actual distance travelled. Heads, held items and tap targets stay registered. Surface and dungeon actors load the relevant atlas on first visibility and cache the articulated frames within a 12 MiB budget. The reproducible source and placement records are in `arttools/creature_facings_inputs.json` and `arttools/creature_facings.py`.

- **Layout:** a 2×2 grid. Full body, three-quarter side view facing left. Realistic and painted in bright daylight colours. They can look dangerous but not gory or frightening.
- **Fallen versions** (N) sit in the same grid positions as their living sheet. **Walk sheets** (Q) are optional.
- **Size:** packing makes every creature fill the same cell, so size is set in code (`MSC` in scene_a.js, where 1 = a grown man). A new creature needs a scale entry, judged against real life and kept readable on a phone:

  | Creature | Scale |
  |---|---|
  | rat, rabbit, hare | 0.3 |
  | gull, crab, moth | 0.35–0.4 |
  | fox, beetle | 0.4–0.5 |
  | wolf, boar, sheep | 0.5–0.6 |
  | deer | 0.8 |
  | people | 0.83 |
  | golems | 1.1–1.2 |
  | giants, wyvern, dragon | 1.4–1.6 (capped, to limit upscaling blur) |

  Examiners (bosses) use their own larger sheet.

## Buildings, homes, places

All eight architect styles use registered foundations and regional material profiles for four house tiers. Aldermoot also offers the castle, for 33 blueprints. The shared outdoor camera projects roofs, openings, floor cutaways, doors, physical stall rails, cultivated plots and placement previews. Use the standing player for scale. Keep stairs, furnishings and collision tied to the same plan as the façade. Existing irregular homes can keep their original footprint and door clearance. The shared modular kit renders legacy paintable houses.

The household sheets supply reusable surface textures. Roof profile and pitch vary by town, while the tier sets storeys and window rows. The castle uses a stone terrace, twin slate rooflines and four crenellated towers. Catalog and placement previews use measured geometry. Older closed and open facades are archived with their source crops. Their foundation traces and door registrations remain in the runtime.

Physical stalls use projected rails and posts with retained soil and bedding. The old property fence sprites and flat stable kit are archived. Open house approaches use the common surface reveal. Projected fascia and gable assemblies follow the roof, and window bays vary by floor. Authored cedar, limestone, wattle and pine, rooted crop clumps and Four Fords diagonal fittings use the [housing catalog source record](reference/housing-catalog-art-sources.md). [Town Design](TOWN_DESIGN.md#owned-estate-geometry) owns the current exterior and placement rules.

- **Mountain ranges (U):** a whole massif filling a wide image. Its foot thins out to nothing so it can sit on any ground. No sky, no ground.
- **Ground textures (V):** seamless and tileable, seen from directly above, no single large feature, even light. The left edge matches the right and the top matches the bottom.
- **Interiors (DI and the like):** the floor fills the picture and the back wall is a band across the top fifth, with a doorway in the middle of the bottom edge. They're empty, because the game places people and props.

## Items, icons, interface

**Journal shortcut.** The Journal uses a curled parchment with a red seal, visually distinct from the Ledger’s closed leather book. Use the transparent [96-pixel scroll](../art/i/journal.webp) with the other standalone menu icons. The painted silhouette supplies the edges. The button supplies the frame. Keep the shared page sprite intact.

- **Item icons (H, HI):** 4×4 grids, painted, fully transparent around each icon. Weapons and armour come in four grades: plain iron, polished steel, blue-silver, gold-trimmed.
- **Menu interface (UI, UJ, UK):** frames, buttons and panels seen straight on, flat, with no perspective or text. Clean crisp edges, in the same bright fantasy style. The skin is parchment windows, oak and leather buttons, wax-seal close buttons, and a scroll speech box with a medallion portrait. The fonts are Cinzel for titles, IM Fell English for speech, and Alegreya Sans for body text.
- **Story and title art (J, DJ, I backdrops):** wide, hand-painted, bright and inviting. Battle backdrops keep the lower third as open ground.

**Town names in prompts:** `art_prompts.json` still uses the old town names in some bank and dojo prompts. The pictures carry no text, so nothing needs redoing. Ask Casey before changing those names in the prompt master; packing does not change prompts.

## Spell effects

Use the [painted attack sheet](ARTWORK.md#directional-combat-art) for cast, projectile, impact and blade effects. Orient each attack along its screen path after projecting both ends through the current camera. Reversing the shot also reverses the trail. A targetless cast uses the actor’s facing. Keep swings, gliding lunges and retrievals on existing body performances. The hero stays visible as a muted silhouette while hidden. Preserve readable silhouettes, cover and reduced effects. Keep green healing cues and the fallback for legacy effects.

The [field renderer](../src/rendering/field_motion.js) asks [the equipment adapter](../src/rendering/field_look.js) for the painted clip before warming or showing a strike. Keep the original technique for combat, audio and effects. Axes and maces share the sword family’s one-handed and heavy strokes with their own held item. Impale uses the fencing lunge. Additional spells use the basic casting motion with the equipped focus. Verify all 90 combat actions against the 45 existing clips in each bearing.

## Generating art

### Aldermoot card-room upper floor

The expanded Aldermoot casino uses a 28×15 footprint. The facade composes the existing limestone, roof, upper windows and original door around the wider entrance. The landmark packer regenerates the facade and registers its door overlay with the traced ground contacts.

The upper floor is a gallery. A 12×4 opening framed by a rail exposes the actual downstairs tables and furnishings. The upstairs floor mask blocks movement into the opening and keeps a continuous aisle around it. Ten full-size poker tables reuse the downstairs table painting at its native playing scale. Six chairs define each full-size table. Weekday cash games use four tables with variable attendance. Ground-floor poker uses the gallery scale except at the measured Tallyport table. Keep an open seat and a clear route to each dealer. Dealers stand at the aisle edge with a clear approach. Warm wood upstairs and pale stone below make the change in level visible through the rail. On the street-facing edge, the raised gallery sill, visible wall face and shadow above the paving use the same elevation cue as the dojo cutaway. Verify the exterior sightline from inside as well as the facade from the street. The final table and registration are near the landing. Future layout changes must verify the facade, aperture, staircase, room sightlines, table scale and accessible aisles together on desktop and phone.

### Custom building footprints

For every new ImageGen walk-in building, register the original full-resolution closed façade first. Record its crop, packed size, scale, world origin and painted sill. Draw the ground contact in native packed pixels. Trace the lowest structural wall across the entire front and around each visible side, including curved drums, recessed wings and annexes. Follow the supported floor at a stilt building. Leave roof overhangs, cast shadows, projecting trim, steps and plinths outside the indoor footprint. Mark the two inner jambs on the traced sill. Author the concealed rear edge once by continuing the visible side returns, and identify it as inferred in the review overlay.

Register the open-door edit to the same jambs and sill and composite the aperture over the original. Keep every other exterior pixel fixed. Store the per-façade front, jamb segment and rear trace with its stable ID in `src/landmark_footprints.js`. The cutaway floor clip, wall bases and physical foot clearance all use this polygon. The coarse route grid comes from the trace. Independent collision rectangles and a generic outline fitted to the whole illustration produce false walls at eaves and corners.

Review a native-scale, fixed-origin overlay for every asset. Inspect the painted contact, both jambs, both visible returns and the authored rear separately. Compare the cutaway floor’s alpha boundary with the registered path. Walk against and along the wall on both sides, try a diagonal at a corner, cross the painted threshold in both directions and walk to each service and stair. Exercise old saves when existing geometry changes. Open actual phone and desktop scene captures as well as the registered overlays. The all-town walk-in venue browser checks attach native PNGs when run with `BW_LANDMARK_PROOF=1`. Cyan marks the visible front contact, pink marks the painted jamb opening, and amber marks the authored side and rear continuation.

### Frontal landmark artwork

Frontal dojo, bank and card-room façades use dedicated raised illustrations. In measured Tallyport, the renderer reuses approved painted materials on measured walls, roof planes, openings and interior surfaces. The approved regional materials and door offsets are in the The `Interiors.landmarkPlan` masks follow the lowest drum or side walls of each illustration. Roof tiers and eaves project over the street. For frontal landmarks, the painted sill fixes the south aperture and the cutaway floor and walls fade in with entry. For measured Tallyport, the open aperture previews the room, the exterior shell leaves the opening clear, and the occupied walls keep their full height with a local foreground reveal. On the dojo study floor an opening in the deck reveals the actual ground-floor equipment. The upper deck edge and its shadow establish the storey height. The supplied brass database icon also supplies the Apple touch and manifest icon images. Full-sized art remains outside the committed packed asset tree.

The built-in image generator supplied a closed exterior and a matched open-door edit for each building. `arttools/town_landmark_inputs.json` records the original source hashes, alpha crops and threshold registration. `arttools/town_landmark_doors.json` records the edited sources and the approved aperture mask inside each original frame. The packer publishes a compact transparent door patch over each original façade, keeping the roof, sill and surrounding walls fixed. Replay `arttools/town_landmark_art.py` with Pillow 12, `--raw-dir` for the closed sources and `--open-dir` for the unmodified door edits.

### Whole-world vegetation kit (2026-11-25)

The original kit shipped at `3c80162`. See [release history](RELEASE_HISTORY.md#whole-world-living-landscape). The eight regional sheets each contain two tree species at four ages and eight undergrowth or debris pieces. The prompts live in `arttools/landscape_prompts.json`. The packer in `arttools/landscape_art.py` records the source hashes and crops, removes transparent fringe and derives ground contact from the opaque base. It writes `art/landscape/region-*.webp` and the generated [cut and anchor register](../src/artlandscape.js). The original eight built-in image runs and their source archive remain unchanged.

Kell keeps its pale birch and older mushroom art alongside two additional giant mushroom silhouettes, an olive shelfcap and a russet inkcap. Mature mushroom variants are selected from stable ground coordinates and share the same planted foot and terrain behavior. Highwatch uses four painted street-rock silhouettes with independent shape and scale variation at registered positions. The [catalog scenery source record](reference/town-catalog-scenery-sources.md) contains the prompts, anchors and atlas recipe.

### Static seasonal vegetation

Use stable mainland transition patches for ground, tree families and map palettes. The two nearest mainland anchors define a band whose width varies across the world. Elevation, moisture and two scales of landscape noise break up the boundary. Preserve the surveyed region for rules and encounters, the existing northern climate, riverbank treatment, water, island identities and all physical footprints.

The [placement module](../src/rendering/landscape.js) chooses a habitat at each planted foot. It uses the northern transition through pale birch to mature Kell caps, favors willow and alder along fresh water and keeps apple rows on existing accessible farm trunks. Dry snags and stunted ridge conifers retain their original obstacle cells. In Haverly, alternate sparse deadwood with thorn, cactus and sandstone at the same foot. Rocky patches favor weathered stone. Lowland soil loses green as autumn advances and takes a cool tint under settled snow. Every decorative plant, including fallen fruit, is scenery. Only the existing physical trees, bushes and solid props block travel. Gathering belongs to the separate resource layer.

Each row identifies one packed sheet. The first species occupies `tree0` through `tree3` and the second occupies `tree4` through `tree7`, in sapling, young, mature and veteran order. Detail names follow their numeric IDs from left to right. The generated register above gives each exact source rectangle and foot in pixels at three samples per logical pixel. Packed cost belongs to the whole shared sheet.

| Region and substrate | Tree pair | detail0–3 | detail4–7 | WebP bytes |
|---|---|---|---|---:|
| 1 Coastal soil | Oak, silver birch | Hazel, dog rose, fern, salt grass | Leaves, roots, log, stump | 509,178 |
| 2 Water margins | Willow, black alder | Bog myrtle, bramble, cattails, sedge | Wet leaves, roots, log, stump | 560,304 |
| 3 Dry scrub | Holm oak, cypress | Rosemary, rockrose, dry fern, gold grass | Dry leaves, roots, log, stump | 381,278 |
| 4 Temperate meadow | Oak, apple | Hawthorn, rose, fern, field flowers | Leaves, roots, log, firewood | 522,332 |
| 5 Volcanic and exposed soil | Ash, rowan | Heather, juniper, wiry grass, flowers | Litter, roots, branch, stump | 433,640 |
| 6 Damp Kell soil | Giant cap, pale birch | Small cap, fern, moss, grass | Litter, roots, log, stump | 348,886 |
| 7 Cold high ground | Scots pine, spruce | Juniper, heather, fern, alpine grass | Needles, roots, log, stump | 439,614 |
| 8 Formal gardens and woods | Beech, lime | Box, flowering bush, fern, garden flowers | Copper leaves, roots, log, firewood | 556,766 |

The [scene painter](../src/scene_landscape.js) recomposes the registered oak, birch, alder and apple crowns above the same lower forks. The [seasonal renderer](../src/scene_environment.js) extends the exposed bark into bare twig silhouettes. If a summer painting conceals its limbs, fit coastal birch branches to the host's painted root. The table also applies to the two Kell catalog caps. No foliage sways.

| Material | Spring | Summer | Autumn | Winter and snow |
|---|---|---|---|---|
| Broadleaf crowns | New growth and some visible branches | Full green, varied shoulder and gaps | Staggered gold and rust, copper beech | Bare branches, some retained beech leaves |
| Apples, rowan and bramble | Blossom on fruit marks | Green, then ripe pigment | Ripe fruit and painted apple windfalls | Bare tree or dormant shrub |
| Evergreen trees | Fresh tips | Full needles or leaves | Evergreen | Keep needles. Restore snow to Highwatch paint with local accumulation |
| Grass, rushes and ferns | Short shoots | Filled drifts and seed heads | Straw | Stubble shortens under snow |
| Shrubs and flower beds | Fresh leaves and blooms | Full leaves and scattered flowers | Fading flowers and turning leaves | Annual accents disappear. Solid bushes keep their shape |
| Kell mushrooms | Scattered small caps | Giant caps | Small colonies and giant caps | Giant caps persist |
| Litter, wood, roots and snags | Light litter | Light litter | Heavier leaf fall | Residual litter. Highwatch wood regains snow with accumulation |

Keep clipped box in tended areas. Shorten verges, leave active paths and occupied cells open, and sort foreground clumps by the foot. Tall plants share the player and fighter reveal. Meadow and straw drifts use 120 × 66 pixels and rushes 93 × 81, anchored centrally at 91% height. Three variants of each occupy 280,476 RGBA bytes. The maximum additional base and alternate crown rasters total 4,642,656 RGBA bytes if all are visited. These are separate from the 4 MiB seasonal and dormant crop cache, which builds one new image per frame. The 110-detail limit per 16 × 16 chunk remains. Added packed artwork costs zero bytes.

### Cartography (2026-11-23)

Three new Sunburst/high transparent sheets keep their original CA01–03 names. CA01 contains sixteen map-shop fittings and blank direction-sign parts; CA02 contains the Grand Atlas table, case, closed table and portable furnishing icon; CA03 contains eight distinct regional wall charts and eight regional accessories. Root reviewed the raw contacts. Decorative chart artwork has no labels; the interactive map renders actual game geography and text.

`arttools/cartography_art.py` uses recorded source hashes/component crops from `arttools/cartography_art_inputs.json` and produces `game/src/artcartography.js` plus `game/art/cartography/{props,atlas,regional}.webp`. The 36 pieces total 146,968 packed bytes. Master prompts, generation script, model, quality and older sources/atlases are unchanged. The approved CA01 sample was inspected before CA02/03; no rerolls were needed.

Untouched originals, new-only prompts and usage receipts are archived under `C:/Users/caseys/source/SQL Game/kit/cartography_2026_11_23/`; `out/` is the replay input. A replay from that archive reproduced the three WebPs and generated JS exactly. New output is independently packed; the accepted manifest contains 525 files. Doors, awnings, medical fittings, stairs and storey joinery combine existing regional materials in code so their dimensions match structural tile masks.

Rebuild with pinned Pillow 12: `python -I arttools/cartography_art.py --raw-dir <archived-out-directory>`. Use `--out-dir` and `--js` for isolated replay. Never hand-edit generated atlas coordinates.

### Dungeon kit (2026-11-22)

The November 22 release `dungeon-rebuild-2026-11-22` added an independent dungeon kit. Its 15 raw sheets used the original names DT01–08 (opaque 2×2 material sheets), DP01–03 (transparent 4×4 prop/barrier sheets) and DM01–04 (transparent 2×2 creature sheets). The isolated run used [its prompt file](../../arttools/dungeon_prompts.json), the same global style and a byte-identical copy of the existing `make_art.py` with its model and quality settings unchanged. Casey authorized that run. The master prompts and existing raw output were preserved. The first terrain, prop and creature sheets were visually inspected before the rest of the run. All 15 succeeded.

The packer `arttools/dungeon_art.py` reads recorded source hashes and crops from `arttools/dungeon_art_inputs.json`. It packs the retained 32 material textures and 32 transparent props into `game/art/dun/kit.webp`, and 16 living creatures into `game/art/dun/mobs.webp`. It generates `game/src/artdungeon.js`. Materials use reviewed repeat crops and edge cross-fades; connected-component masks retain silhouettes crossing nominal cell boundaries. Props stay isolated, alpha is preserved, and sprite scales come from `Dungeons.species`. Existing atlases are not repacked. No additional walking/fallen sheets are claimed; creatures without fallen art use the existing rotated living-sprite fallback.

Original raw PNGs, the unchanged generation script and its new-only prompt file are archived in `C:\Users\caseys\source\SQL Game\dungeon_2026-11-22`; working copies remain in ignored `work/dungeon-art/out`. The separate directory avoids collisions with the older dojo DP sheets. Reproduce the accepted output in the pinned Pillow 12 environment:

```powershell
work/.venv-live/Scripts/python.exe -I arttools/dungeon_art.py work/dungeon-art/out
```

The dungeon release brought the accepted manifest to 514 files; the subsequent world release added eight atlases. `arttools/packed_manifest.json` is authoritative for the current asset inventory. The dungeon release's deterministic replay matched all three atlas hashes and the generated coordinates. All material, prop, barrier and creature contact sheets were opened and reviewed for that release. Dungeon materials repeat across rooms and use separate wall, liquid, bridge and decoration layers. Layout changes use tile data.

Use the approved image-generation workflow for the requested asset family. In the legacy source archive, the generator is `kit/make_art.py` and current raw output belongs in `kit/out/`. The art rebuild reads existing inputs.

1. **Use the master prompt base:** `SQL Game/kit/art_prompts.json`. `art/base/art_prompts.json` is a read-only snapshot. The tracked snapshot preserves the original prompt base. Keep any later sections and Casey’s prompt fixes in the master archive.
2. **Ask before changes:** do not change `art_prompts.json`, the image script's model or its quality settings without Casey's approval. Do not put API keys in files or chat.
3. **Test first:** make a small test kit before a full image run. Obtain Casey's explicit go-ahead before any paid full run. Fix pipeline problems in the pipeline; never regenerate existing art to hide a packing or slicing defect.
4. **Keep output names:** sections have an id, name, size, background, brief with an `{item}` slot, and items. Output names are `<ID><nn>[_q]`. Never rename output files or overwrite, move, edit or delete existing raw art during a rebuild.
5. **Legacy ZIPs:** extract each into its own new empty directory under ignored `work/`, never into SQL Game. Treat uploads as untrusted and run Python with `-I`. The original inventory recorded 22 ZIPs under `work/extracted/`.

### Bilge Vaults approach and interiors

The Bilge surface entrance uses one painted harbor berm with a recessed lantern, descending stairs and a riverside winch. The earlier Rope Cellars, Flooded Stores and Drowned Court used coordinated interior paintings, including the quay wreck and harbour memorial. The released diagonal Bilge uses measured interior stairs, walls and its own landmarks. The blue coil still marks the optional high-locker route.

### Seven paired dungeon approaches and keeper landmarks

The earlier seven-dungeon build packed 39 paintings, including matching surface faces, keeper landmarks and 18 painted floor links. Those interior paintings are historical sources. The 32 released diagonal floors use 24 measured interior connections and region-specific scene materials. Build a solid landform or structure behind every outdoor opening. Match the surrounding terrain, anchor the painted sill to the walkable approach, and keep existing water and occupied features intact. Keep the ground beneath actors readable and judge silhouette and scale at the playing camera.

The eight outdoor entrances use individual transparent paintings with registered dry sills. Their silhouettes identify a harbor cellar, sluice, barrow, root passage, foundry, geode, ice gallery and civic archive. Preserve the road and crossing tiles around each entrance. Solid placement checks for a short bypass and fades the painting when it overhangs the player on the rear approach. Replay the new paintings, sign boards and vial with `python -I arttools/surface_art.py <raw-dir>`. Source hashes are in `arttools/surface_art_inputs.json`. The ten raw paintings are archived under `Documents/Brasswake Art Sources/gameplay-surface-art-2026-12-01`.

The [expedition artwork receipt](../../arttools/dungeon_expedition_art_inputs.json) records the original prompts, source hashes and reviewed splits for the former approach paintings. Its interior portal paintings and gate atlas were retired in the December 5 release.

### Diagonal dungeon materials

The [measured place briefs](DUNGEON_DESIGN.md) describe the location palettes, signature silhouettes, light and use. Each region uses a built-in ImageGen reference sheet with a landmark, fixture, walkable material and wall material. Exact prompts, immutable source names, hashes and crops are in the [diagonal art register](../../arttools/dungeon_diagonal_inputs.json). The [packer](../../arttools/dungeon_diagonal_art.cjs) writes the separate material and scene cuts under `game/art/dun/diagonal/`. It uses the locked Chromium browser and the original archived PNGs under `Documents/Brasswake Art Sources/diagonal-dungeons-2026-12-04`.

The 32 diagonal floors and 24 paired stair connections share the same projection. Project wall returns, bridge edges and stair flights from the measured outline. Run masonry courses over consecutive bays. Use broken natural heights and tracked texture offsets in rock. The stair renderer applies floor texture to treads and puts shaded wall material on the risers, cheeks and aperture. Keep landmark and fixture contacts on their registered footprints. Only player-dependent foreground pieces fade.

## Packing art into the game

**Where art lives:**

| Data | Location | Committed? |
|---|---|---|
| Master prompts, image script, raw PNGs | External source archive (`kit/art_prompts.json`, `kit/make_art.py`, `kit/out/`) | No; read-only during rebuilds. |
| Prompt snapshot and recorded cuts | `art/base/art_prompts.json`, `art/sliced/manifest.json` | Yes; preserve both. |
| Pipeline and manifests | `arttools/` | Yes. |
| Extracted ZIPs, sliced pieces, logs and local environments | ignored `work/` | No. |
| Packed game art, fonts, music | `game/art/` | Yes. Fonts and `mu/` are left alone. |
| Built site art | `game/dist/art/`, published by GitHub Pages | The [build](../build.js) copies [eligible artwork](../character-package.cjs). Publish the verified package through the [release workflow](05_CODING_WORKFLOW.md#commit-ci-and-publication). |
| Playable artifact preview | Published `art/**` at live build `1795364400-6a70` | Separate from the repo; publish only when requested. |

Follow [Rebuild art](../../REBUILD_ART.md) for the pinned commands, raw sheet IDs, crop rules, output locations and hash checks. The legacy pass runs slice, UI, main atlases, dojo objects and rewards, base bodies and the interior kit. Preserve the original crop boxes, contact points and cleanup. DS01–37 remain required at preflight. DI01–08 and DJ01–02 are historical. For current human fits use [sprite production](character-assets/SPRITE_PRODUCTION.md#files-and-reproducibility). The [other packers](../../REBUILD_ART.md#replay-the-owning-packer-for-newer-art) handle later material, creatures and venues.

**Baseline and validation:** use Pillow 12.0.0 and the versions in `arttools/requirements.txt`. `verify_art.py` lists exact matches, missing/extra files and hash differences. The accepted local output hashes and image dimensions live in `arttools/packed_manifest.json`; the old live manifest stays available for comparison. Require unchanged generated `art*.js`, dimensions consistent with original packer geometry, and a visual check of title, town, fight, bag, paper doll, dungeon, dojo and room at 390×720. The historical live hash reference contains no image bytes. Measure pixel differences only when the actual reference images are available. No raw image or generation setting is changed to settle an encoding difference.

**New art:** add the needed packer input and game hook, keep the new sections' numbering, and inspect contact sheets and phone screenshots before shipping. Check facing per row, scale against the hero, sprite alignment and leftover glow. Stand-in generators remain available for testing hooks before approved art arrives. Packing is local and does not require Casey to upload old raw art again.

## Music and sound effects

**Wildlife, monster and riding sounds.** Use the species recordings for calls and reactions. Use recorded horse contacts for both the player and nearby riders. Give recognizable calls to wildlife, separate enemy attack sounds from the 26 shared injury and defeat families, and use sparse, quiet ambient calls. Resolve dungeon species and art before generic loot templates. Keep horse contacts brief and quieter on grass than paving. No changes to horse art, frame timing, movement or combat rules. The original eight creature sounds remain available for actors without a matching identity.

**Seasonal Suno score.** One instrumental take per piece. Ask for sparse acoustic string playing with natural rests and a small dynamic range. Keep dungeons especially quiet. Avoid vocals, drums and dramatic builds. The 56 entries cover 24 town arrivals, 16 seasonal wilderness tracks, eight dungeons, three venues, title, Examiner, a reserved combat track and two cues. Each location edit fades into silence. The playback gain is 0.62 before the device volume. See the [audio tools](../../arttools/music/README.md) for reproducible preparation and the [arrival policy](02_GAMEPLAY.md).

**ElevenLabs sound effects.** The generated effects include four footstep samples per surface. Casts combine a rod swish, quiet line and small splash into one sample. Catch and empty-line feedback play after settlement. The timed fishing inputs stay silent. The three fishing samples warm alongside the other common sounds. Music, mute behavior, load limits and saved preferences stay the same. The effect catalog records generation IDs and prompts for generated sounds, with frame ranges and levels.

**[Recorded effects](../../arttools/music/README.md).** Use the approved CC0 recordings for wooden doors, hoof contacts, streams, rivers and surf. Keep a horse’s surface and stride audible. Use stereo position and distance for passing riders. Keep loop seams quiet, preserve the field sound during playback and fade it with distance. Keep the combined effects below 10 MiB and keep the listening sources outside the game.

### Field recordings

Select real birds by habitat and phase. Keep distinct phrases, natural pitch, irregular rests and gentle fades. Reduce background noise in each bird excerpt before mixing. Check the call at a matched foreground level and listen for lost first notes, clipped tails or metallic trills. Blend wind and rain by the surfaces nearby. Preserve the source, recordist, license, edits and excerpt mapping for every clip in the [catalog](../../arttools/music/field.json) and [credits](../art/field/credits.txt). Keep each adaptation under the corresponding source license.

### Historical music and effects

**Suno restoration (released `b0a4067`):** Casey prefers the original Suno music. All eight towns, Bilge Vaults, Sunken Sluice and regular battles use their previously shipped Suno sources. The other 17 Stable Audio themes/cues and all effects, including the quiet CC0 footsteps, remain in place. `restore_suno.py` recovers eight exact historical loops and prepares the three earliest songs from their original Git bytes, inside their former playback regions; no generation or service download is needed. Original model/prompt/song links for those earliest three are unavailable and are not invented. `history/soundtrack-before-seasonal-2026-12-22.json` preserves the mixed-source inventory; `history/soundtrack-before-suno-2026-11-26.json` preserves the replaced catalog.

The Suno restoration is released and verified at `b0a4067`: 11 former Suno contexts retain their original music, alongside 17 Stable Audio themes/cues and the existing effects. See [release history](RELEASE_HISTORY.md#character-guidance-vendor-sales-and-restored-suno-music). The preceding complete classical music/effect batch is released and verified at `e6075e4`. [release history](RELEASE_HISTORY.md#complete-classical-music-and-sound-effects) record exact source, Actions, hosted checks and limitations. The earlier Stable Audio replacement remains historical evidence.

- **Source:** the prepared soundtrack combines 11 restored Suno themes and 17 Stable Audio 3 themes/cues. Effect identities, origins and output hashes are authoritative in `arttools/music/effects.json`; they cover footsteps, doors, combat, eight spell cast/impact pairs, activities, creatures, environmental cues and feedback. Raw downloads, C2PA originals and private account/credit evidence stay under ignored `work/`. The classical batch retains exact generated prompts/source/archive/output hashes in its catalogs and `classical_batch_prompts.json`; earlier catalogs remain under `history/`.
- **Previous footstep refresh (released at `cb5546e`; [verification](RELEASE_HISTORY.md#new-player-onboarding-regional-sql-practice-and-subtle-footsteps)):** use 20 short CC0 single-contact samples: four each for stone, wood, soft soil, snow and sand. [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) supplies concrete/wood/grass/snow; [Fantozzi, sliced by qubodup](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone), supplies sand. `prepare_footsteps.py` records exact original archive/source hashes, license and trims, and preserves every other sound. Samples peak at no more than -18 dBFS before playback; sample playback gains are approximately grass .048, sand .118, snow .151, dirt .168, wood .302 and paving .420 before the effects volume setting. Grass shares the soft-ground samples at a much lower level. Snow applies to snowy ground, sand to sandy shores, and existing room, paving, quay, shingle and timber priorities remain. Most contacts last 0.09–0.21 seconds; sand retains a quiet grit release below the 1/3-second running-contact interval. Cold synthesis follows the same quiet hierarchy. Source/archive license notices are in `arttools/music/licenses/`; technical checks do not establish subjective realism.
- **Character entry** prepares the enabled starting track and first-action samples before enabling gameplay. Give these samples priority over background sounds for the first three seconds of play within the existing cache limits. See the for timing and recovery.
- **Retained classical sound:** the Stable Audio tracks request lyrical violins, violas and cellos with flute, oboe, clarinet and bassoon, regional motifs and restrained phrasing beneath reading and play, without percussion, rock backbeat, voices or electronic instruments. The restored Suno recordings retain their original arrangements. Isolated effects request responsive attacks and complete short decays. These are production goals, not a claim that the agent heard or aesthetically approved the output.
- **Historical classical batch:** the released expanded the Tallyport trial to every existing music/effect destination. That batch used the approved 76 BPM 3/4 Tallyport source and 26 qualifying 8/16-bar loops; the Suno restoration supersedes 11 of those entries. Victory/death remain resolving one-shot cues. Rejected music takes and a duplicate Sampler pad are retained locally, excluded from accepted sources.
- **Complete set:** eight town themes, eight dungeon themes, four shared wilderness themes, two combat themes, tavern, dojo, card room, title, victory and death. The first 26 repeat; victory/death play once. Venue themes now play in their actual contexts. With music muted, generated musical victory/death buffers can play on the effects bus; immediate synthesis remains the loading/failure fallback.
- **Preparation and provenance:** `prepare_stable_audio.py`, `restore_suno.py`, pinned requirements, `soundtrack.json`, `effects.json` and `test_soundtrack.py` define preparation and integrity. Retained Stable Audio and the three earliest Suno songs use measured 8/16-bar recurrence and a 200 ms seam blend; eight restored Suno loops preserve their historical selection and 400 ms blend. All music retains a copied decoder safety tail, constant-gain normalization near -18 LUFS and true-peak headroom. Beat/chroma recurrence is a heuristic; listening remains necessary to assess musical joins. Historical MIDI sources/tools remain editable; `history/soundtrack-2026-11-22.json` records the eight exact restored Suno selections and earlier MIDI work.
- **Output and levels:** music uses 44.1 kHz stereo 192 kb/s MP3 loops and PCM16 WAV cues under `game/art/mu/`. Effects use mono 22.05 kHz PCM16 WAV under `game/art/fx/`, with leading inactivity removed, brief onset/end fades, a short silent tail and per-role peak/RMS ceilings. Footsteps and UI remain quieter than combat; environmental cues are subdued. Downstream headroom cannot establish that saturation in a raw generated source is inaudible.
- **Browser behavior:** two music buffers plus a bounded effect LRU (24 entries/4 MiB), two effect loads, a 16-request effect queue and 12 simultaneous samples. A missed/cold sample responds immediately through synthesis, warms the cache and never replays the completed event later. Muting/hidden tabs stop effects and cancel requests; context changes stop old environmental samples. Audio settings remain device-local, independent of saves.
- **Verification:** re-decode actual files for music loudness/peak/seam/tail and effect timing/level/non-silence checks. Runtime/browser tests cover routes, sample playback, loading failures, bounded resources and independent persistent mute on phone Chromium, phone WebKit and desktop. Subjective listening, speaker balance and physical iPhone playback remain unverified.

## Modular buildings, regional interiors and working harbours

### Whole exterior and hull paintings

For [fixed buildings](TOWN_DESIGN.md#fitted-exteriors-and-occupancy), use a single registered painting for walls, closed panes and roof. The [artwork index](ARTWORK.md#painted-buildings-and-vessels) maps each remaining plan ID to one of 290 files outside the harbour set. Compare the two visible faces with a player on the actual threshold. Check the far edge against the parcel, including rear wings hidden by the cutaway. Refit an apparent extra storey, a leaning opening or a bent roof before accepting the piece.

For [vessels](world/movement.md#vessel-artwork), register complete views to the measured waterline. Keep a separate pilot layer and occlude only the part behind the rail. Use the same painted hull for the vessel slot. The former skiff and workboat PNG banks stay in source and are excluded from packaging. Keep the 64 original files in `arttools/previous-fleet/` with their [original hashes](../../arttools/previous-fleet/original-manifest.json). Register only current packed artwork in the [packed manifest](../../arttools/packed_manifest.json). Verify hashes and dimensions before staging. Verify the opening ship, tender, cargo, ferry and combat deck independently from the five steerable classes.

### Painted modular world architecture

This historical release at `639f24e` introduced the underlying modular art kit. For present-day geometry and production, use [Town Design](TOWN_DESIGN.md) and [Dungeon Design](DUNGEON_DESIGN.md). [Original rollout and verification](RELEASE_HISTORY.md#painted-modular-world-and-dungeon-architecture)

The modular fallback and interiors cover all eight regional families: Tallyport plaster/oak/clay, Brackwater weathered timber/reed, Haverly warm carved sandstone, Four Fords brick/oak/thatch, Cinderwick basalt/copper, Kell cave masonry/slate, Highwatch stone/timber/snow-edged slate and Aldermoot pale carved masonry/bronze. Shared geometry constructs walls, convex/recessed corners, directional eaves, roofs, fitted caps/terminals/valleys and matching upper storeys. Entrances use regional carved surrounds; no canopy covers their leaf. Mounted service plaques use regional wood and a recognizable symbol shared with the map. Chimneys sample the roof height and overlap its painted lip.

Indoor storey stairs show the same timber flight from either end. The lower landing shows the raised rails and ascending treads. The upper landing shows a stone-rimmed opening and treads dropping below the floor. Both views register to the physical stair and its existing landing.

Town/civic/dojo and landmark footprints use the shared layered renderer. Small countryside structures and owned homes flatten the same component renderer into cached facades; they do not substitute a whole-building illustration. Country facades participate in the existing 32 MiB building budget. Owned homes preserve material choice, recolouring, the L-shaped option and rounded tower silhouette; their existing logical footprint and legacy clearance policy remain authoritative. Authored civic plans and roles remain; their old fixed building illustrations are replaced by the shared regional roof construction.

All eight dungeon themes and 28 floors use painted wall faces, coping, returns, piers, joined display recesses and direction-specific stair artwork. The stair-support correction fits each painted ascent proportionally inside 44×44 logical pixels within a 48×48 supported wall recess, using the surrounding painted wall courses and coping at their existing scale. Its travel entity moves into the north perimeter wall with reciprocal dry landings; continuous backing occupies existing solid mass. Descents/surface hatches retain 50×34 proportional bounds, with at least 24 pixels of visible height in the accepted kit. One Highwatch corner cell becomes dry landing; existing routes, floor atlas pixels, gates and expedition rules remain. This correction is released at `359f497`. Decorative surface-pad rock blocks were removed so the new entrance has a clear, honest apron. Wall props remain inside their supporting solid cells; near-wall recess shoulders fill their existing three-by-two-cell solid buffer.

Eight new built-in transparent component sheets supply sixteen authored pieces per region. Reproducible crops/derivatives produce the 224-piece kit in eight independent `art/architecture/region-*.webp` atlases and generated `src/artarchitecture.js`. The new-only prompts are `arttools/architecture_prompts.json`; source hashes, crop rectangles, aperture recipe and alpha cleanup are `arttools/architecture_inputs.json`. Existing master prompts, generation script/settings, raw art and older atlas coordinates are unchanged. A weathered valley strip reuses the approved pilot's preserved PNG. Original filenames and exact prompts are archived under `C:/Users/caseys/source/SQL Game/architecture_2026_11_25/`; replay with `python -I arttools/architecture_art.py --raw-dir <archive>/out` in the pinned art environment. Rebuilds validate inputs before replacing each output and never call image generation.

The accepted replay matched all eight atlases/generated metadata/manifest. All 590 older packed entries stayed unchanged. Exports have two-pixel transparent padding; alpha review uses light, dark, pink and green backgrounds. Opened phone/desktop captures cover every region and dungeon theme, plus owned house shapes, all door facings, upper-room stairs and native-resolution joins. Browser emulation does not establish physical-iPhone validation.

`arttools/world_art.py` packs 551 pieces from 56 source sheets into eight `game/art/world/*.webp` atlases (4,018,958 bytes) and generates `src/artworld.js`. Inputs: 20 new WF/WC/WR sheets plus 36 existing harbour, capital, market, coast, floor and furniture sheets. New WF01–08 are regional fronts; WC01–08 are coping, posts, corners, side-door frames and foundations; WR01–04 are clay, slate, thatch and copper roof fields, edges, ridges, hips and valleys. Each new sheet is a transparent 1024² 4×4 grid. Connected components are assigned by their nominal cell centre so shifted roof tips remain whole. Structural joins and placements come from code, independently of sprite alpha bounds.

`arttools/world_art_inputs.json` records every source hash, crop and component for replay. Rebuild with the pinned Python environment: `python -I arttools/world_art.py --new-dir <approved-new-output> --legacy-dir <original-kit-output>`. The normal command verifies the source receipt before writing; `--record` is only for accepting a reviewed new source set. Raw images remain local/read-only and no prior packed assets are replaced. Existing `kit_pack.py` remains for the original interior kit.

Casey approved up to $20 for this run. The two-image comparison and all 20 production sheets total an estimated $1.218326 from returned usage at public standard rates; this is not a settled invoice. Production retained `gpt-image-2.5-sunburst`, high quality, transparent 1024² settings. The comparison demonstrated a closed painted doorway in Mini; Sunburst produced usable transparent openings. Master prompts and original art settings were unchanged. The new raw sheets, prompts and usage receipts are also archived, without overwriting existing art, in `C:/Users/caseys/source/SQL Game/kit/world_modular_2026_11_22/` (`out/` is the replay input). Scratch reviews remain under ignored `work/building-cost-test-2026-11-22/`.

- **Packing (`arttools/kit_pack.py`):** `python3 -I arttools/kit_pack.py <raw dir> ...` writes `game/art/kit/k1.webp` (1024 wide, about 110 KB) and `src/artkit.js` (`ArtData.kit.k1`: name → hi-res rect). It holds Tallyport's textures, pre-scaled to game size (`t_floor` KT05 at 0.16, `t_flag` KT06 at 0.16, `t_wall` KT04 cropped 54–972 × 28–999 at 0.20, `t_stone` KT02 at 0.13), the KF01 furniture as `f_<name>` (0.33, hearth 0.36, rug 0.40, kegs 0.31, shelf and cupboard 0.30, bed 0.32) and the KW01 wall pieces as `w_<name>` (0.26). Pieces are cut by shape and grouped by 256 px grid cell. The names, in sheet order, are in the script. The new regional interior subset is packed into `art/world/interiors.webp` by `world_art.py`.

- **Interiors, towns 2–8 (generated 2026-11-22):** KI, 28 opaque textures, four per town in town order (inside wall, floor, second floor, wall top for low and side walls); KG, 7 furniture sheets, one per town, with the same 16 pieces in the same grid positions as KF01, restyled in the town's materials. The briefs ask for posts and beams to be cut through the middle at the image edges, to avoid the KT01 seam problem. Tallyport's interior uses KT04–06, KT02 for wall tops, and KF01.
- **Tallyport outside pieces (KT01, KT03, KP01):** kept for player houses and repairs; not needed for town buildings.
- **Interior wall pieces (KW, requested):** 8 sheets, one per town with Tallyport first, 16 pieces each in a fixed order: windows, a back-room doorway, wall lamp, banner, shelves, painting, pots, weapon rack, antlers, notice board, herbs, coat peg, curtain, candle shelf, mirror. They keep back walls from looking empty.
- **Harbour source set:** KH, 4 textures (quay paving and dock planks from above; sea wall and pier side seen straight on); KB, 2 ships at 1536×1024 (three-master, cog), side-on with the bow left, hull cut at the waterline; KD, one sheet of 16 dock props including a small fishing boat and a rowboat. The existing water, sand and pier-plank ground textures (V8, V14, V15, V19) and the D15 fishing props stay in use.
- **Capital and world source set:** KC, 4 landmarks at 1536×1024 (council palace, temple, lighthouse, city gate); KS, 6 sheets of 4 buildings (12 specialist shops, an inn, stables, warehouse, merchants' guildhall, a row of townhouses, and wall towers, a side gate and a guardhouse); KM, 2 sheets of market stalls and plaza pieces; KR, 1 sheet of shop fittings for shop interiors in any town; KX, 5 textures (city wall face, plaza paving, shingle, black volcanic sand, tidal rock); KQ, 1 sheet of coast and island props; and a ferry added to KB. Capital style: white marble and pale honey stone, bronze domes, blue-slate roofs, blue-and-gold cloth (fits Aldermoot). Existing marble paving and cobbles (V16, V7), volcanic rock (V13) and cliff ranges (U2) stay in use.
- **The run:** all of the above went out as one file (`brasswake_tileset_run.json`), 70 images: KI 28, KG 7, KW 8, KH 4, KB 3, KD 1, KC 4, KS 6, KM 2, KR 1, KX 5, KQ 1. All 70 came back on 2026-11-22. The PC agent moved the `out/KF01.png` reference from KG, KW and KR section refs to each item's refs, because the script reads section refs from the refs folder; the prompt text is unchanged.
- **Run results and how each odd one is used (no rerolls):**
  - Every transparent sheet has the right piece count, except KM02 and KQ01, which show 17: one cell on each holds a pair (potted cypresses, two palms). Cut pieces by grid cell, grouping shapes whose centres fall in the same cell. Faint haze below alpha 60 covers 1–12% of each sheet; clamp it as with KF01.
  - **Wall faces tile sideways only.** KI01 (moss low down), KI21 (panelling on the bottom third) and the other inside walls are drawn as one band, anchored to the floor line and repeated left to right, so a band low down is fine.
  - **KI04** (Brackwater wall top) came back as a plank wall face. Low and side walls show mostly their face from this camera, so it is used as is.
  - **KI28** (Aldermoot wall top) came back as walnut parquet with marble trim. Not used; Aldermoot's wall tops use the existing marble paving V16.
  - **KH01** (quay): rows 0–690 are the paving (cross-fade top to bottom like KT); rows 690–792 are a quay edge strip with mooring rings, laid along the waterline. The water below row 792 is dropped.
  - **KH03** (sea wall face): rows 0–741, anchored at the waterline, repeated sideways. The water band is dropped.
  - **KH04** (pier side): rows 0–167 are a pier edge strip, deck with pilings along it, laid along a pier's water-side edge. The rest is water and is dropped.

- **Textures (KT, opaque):** seamless and tileable, seen straight on: outside wall, wall base, roof, inside wall, two floors. The game draws walls, roofs and floors from them in code, so a building of any size needs no new image. Timber framing is asked for on a fixed grid (posts every quarter width) so it lines up when tiled.
- **Pieces (KP, transparent):** doors closed and open, windows, shop window with awning, chimney, steps, flower box, lantern, picture signs. Seen straight on, as if set in a front wall.
- **Furniture (KF, transparent):** tavern, shop, bank and home furniture, from the usual raised camera, sized against a grown man.
- **Assembly proof:** the approved modular production followed an opened phone/desktop construction proof with townhouse, side-entry warehouse and courtyard inn. Actual game verification covers phone Chromium, phone WebKit emulation and desktop; this is not a real iPhone check.
- **Style:** match the existing building art (`ref_buildings.png`). Casey rejected LPC pixel art and the cartoony hand-painted packs as off-style.
- **Tallyport source kit** (KT01–06, KP01, KF01): the interior subset is packed by `kit_pack.py`. Source-processing rules:
  - Textures don't wrap as delivered. KT01 has a timber post on both edges and KT04 wraps badly top to bottom. Fix: crop from mid-post to mid-post (KT01 x 22–1002, y 22–1005; KT04 x 54–972, y 28–999), then cross-fade 16 px (timber) or 48 px (stone, roof, floors) across each edge. After that all six tile without a visible seam.
  - KP and KF pieces don't sit on an even 4×4 grid, so cut them by connected shape (alpha ≥ 200), not by 256 px cells. Objects come back at alpha 250–254 with a faint haze below alpha 60 around them. Clamp the alpha to remove it.
  - Scales that looked right in a mock at 48 px per tile: wall texture 0.22, stone 0.13, roof 0.15, inside wall 0.20, floor 0.16, door 84 px tall, furniture about 0.3–0.36.

## Moving water

World water uses world-aligned texture and broken crests over the existing shoreline art. Ordinary water has low contrast at the edges. Rapids build through accelerating riffles, reach broken whitewater and disperse back into calmer water. At a confluence, use the receiving channel’s current to blend the surfaces. Still water has local ripples. Keep rain distinguishable from surface detail.

Draw surface texture below actors, decks and interaction markers. Fade it at banks and exclude covered surfaces and stable ice. Leaves and twigs use the same current as boats where the shared hydrology is prepared. Reduced effects keeps a steady current pattern and visible rapid contrast. The moving layer uses reusable, low-resolution rasters with a fixed cache limit. Review actual motion alongside stills.

## Art checks to retain

- The largest mountain ranges are upscaled up to 2.7× on a phone.
- Worn cloaks, gloves and footwear use the shipped painted layers. Check the clasp beneath loose hair, independent hand finish and sole contact on the wearer. [Wearable fit register](character-assets/gear.md)

## Marigold deck

The Marigold uses the diagonal town projection and the painted three-master’s timber strakes. Solid timber sides with a lighter top cap follow both long edges, the bow and the stern. Keep the deck crew readable above the rail, the rescue rope over the cap and the single docking opening aligned with the gangplank.

The timber-side correction shipped December 8. Hosted Chromium captures at 390 × 720 and 1280 × 800 show the rescue rope over the rail and the clear gangplank opening. [Verified release](RELEASE_HISTORY.md#marigold-timber-sides)

The earlier overhead artwork remains reproducible from `arttools/prologue_prompts.json` and `arttools/prologue_art_inputs.json`. Run `arttools/prologue_art.py` to replay it in `work/archived-prologue-art/` or another archive directory. The original arrival, rescue and dock-crowd illustrations remain available as source art for historical review. [Release History](RELEASE_HISTORY.md)

## Living places and actor readability

**Outdoor tournaments.** At the start of an official bout the caller steps up beside two moving flags. The signals rise clear of the fighting ground. At the gate the opponent steps away after a recorded result. The flags cross for a new mark or title as a seal lands on the road book. The next background bout waits until the call ends. Choosing to watch a bout starts it immediately. Keep these movements separate from the cached stands and leave the player in control.

Buildings and dungeon masonry use the regional component system above. Service plaques share their symbols with discovered map destinations. Natural ground feathers through texture masks. Across every town and the wilderness, grass, sand and exposed rock should meet in a continuous fade, including after a player returns to an area. Shallows deepen gradually along a shelving shore. Deep water can meet the bank directly at a steep drop or a working quay. Fit outdoor construction materials beside a standing adult at the playing camera. Ordinary cobbles read as boot-sized stones, long deck boards have distinct seams that stay readable at phone size, and dressed quay stones read larger than street cobbles. Aldermoot’s cut plaza tiles retain their original full-size repeat. Constructed paving ends in fitted masonry courses with joined corners and restrained relief. On the waterfront, the seawall texture forms a retaining face under the beveled coping. Timber rims and end boards finish exposed plank decks. The painted dirt of a path blends directly into the adjoining ground. Flat gray rock blends at its edges and reads as walkable ground. Raised cliff faces and boulders show where movement stops. Subdued smoke follows fitted chimneys. Dungeon landmarks use measured contacts and readable silhouettes. Fixed furnishings can use wall recesses or stand on an appropriate platform. Keep floor details low-contrast behind actors. Visible-only drips, ripples and motes preserve readability.

Use the current fitted actor and its authored gait phases for gameplay. Separate actors on dry ground with shadows and a thin, low-opacity dark edge. Twelve-pixel overhead names follow the rendered silhouette. Record physical iPhone review separately.

## App icon and venue fittings

Pilgrimage ships the original, undiscovered seal as the home-screen icon. Keep later discoveries out of app artwork. See the [verified release](RELEASE_HISTORY.md#pilgrimage).

Before Pilgrimage, `arttools/app_icon.py` deterministically authors the brass-bound ledger mark at 180, 192 and 512 pixels. Full-bleed opaque teal and inset book/emblem remain readable under phone masks. These are new assets rather than changes to an accepted art baseline.

The stable and casino fittings use a new curated painted sheet, packed by `arttools/venue_fittings.py` into `art/venues/fittings.webp` and generated `src/artvenues.js`. Its source receipt and prompt record preserve the original filename, SHA-256, crops and game-size bounds. Stalls compose separate timber back/sides, horses and an open iron-hinged foreground gate in depth order; hay racks and troughs use matching materials. Painted poker, blackjack and wheel tables, stools, a runner and small service trays provide the finished venue furnishings. Other room accents reuse accepted painted regional rugs, chests, herbs and stairs. Required fittings preload with the scene; missing art stays pending rather than exposing a primitive fallback. For the shipped result see [release history](RELEASE_HISTORY.md).



Use the three leather covers in `art/profession-books/` as the actual guide controls. Keep the title readable separately. The tackle illustrations and additional catch plates live under `art/fishing/`, and the two workshop sets in `art/workshop/` distinguish the three tiers. The worn pole retains the existing character rig and cast poses. These menu and catalog additions leave character coordinates unchanged.

## Creature field studies

**Living Wilderness.** A trained observer working quickly leaves open contours, construction circles and corrections visible. Put a few dark strokes around characteristic features and leave most of the paper bare. Use a small wash of a characteristic color such as the drake’s green head. Avoid polished, fully colored plates, traced sprites and monochrome filters. Use the same study on discovery and in the guide. Keep portraits used in care, riding and the field separate.

The [source receipt](../../arttools/creature_sketches.json) identifies 18 built-in ImageGen sheets and crops for 226 individual studies. To rebuild, place sharp 0.34.5 on NODE_PATH and run `node arttools/creature_sketches.cjs <original-folder>` from the repository root. The original PNGs remain in the local generated image archive. [The packer](../../arttools/creature_sketches.cjs) checks their hashes and the journal roster before writing 432 px WebP files. Review the assembled studies at discovery and page sizes. Preserve the palette of each animal, including the two horse breeds.

## Reading earlier source records

Original prompt and source labels describe the inputs used at the time of production. Git revision 00855c2d preserves the earlier context. For active work use these references.

| Input | Current reference |
| --- | --- |
| [Plate order](../../arttools/field_guide_plate_plan.json) | [Field registration](artwork/field.md#field-guide-and-crop-registration) |
| [Landmark inputs](../../arttools/town_landmark_inputs.json) | [Town palette](#town-landmark-palette) |
| [Classical batch](../../arttools/music/classical_batch_prompts.json) | [Audio](systems/audio.md) and [release evidence](RELEASE_HISTORY.md#complete-classical-music-and-sound-effects) |

## Town landmark palette

The original frontal paintings used these materials. For the packed registration, grade and openAt values use [landmark art](../src/artlandmarks.js) and [footprints](../src/landmark_footprints.js).

| Town | Large dojo with three stacked cylindrical tiers | Bank | Casino |
| --- | --- | --- | --- |
| Tallyport | Shipyard timber and brass hoops echo the supplied wave emblem | Quayside counting house with a stone base and broad teller window | Sailcloth awning over a painted dockside card hall |
| Brackwater | Reed-clad drums on a raised timber foundation | Marsh counting house on pilings, with a broad landing | Low lantern-lit gaming pavilion on the boardwalk |
| Haverly | Pale plaster, oak rings and warm shingle caps | Wool-market stone bank with a weighing porch | Timber market hall with woven awnings |
| Four Fords | Riverstone drums with bridge-timber bands | Bridgehead bank with arched public entrance | Carters' gaming hall facing the crossing |
| Cinderwick | Dark masonry and hammered copper bands | Assay bank with a heavy stone vault wing | Copper-roofed gaming hall with warm-lit windows |
| Kell | Locally cut stone drums with restrained crystal inlay | Rock-cut bank with a recessed counting window | Faceted stone-front gaming gallery |
| Highwatch | Weathered stacked stone with snow-shedding tier caps | Thick-walled mountain treasury with a sheltered entrance | Warm timber lodge with a deep eave |
| Aldermoot | Formal dressed-stone drums and civic metalwork | Council treasury with a columned entry | Formal gaming salon opening onto the central district |

## Brackwater taming reference

The approved study used three 1024 × 512 plates for the reed bank, willow wood and tidal inlet, with a 73 × 78 hart layer. The encounter uses the 410 × 440 profile art/f/F12_2.webp. [Habitat framing](../src/taming_habitats.js) owns all 24 views and pose contacts.

## Decision log

- 2027-01-02. Archive the original boat banks intact outside the packed tree and verify the 346 new paintings including the fountain.
- 2027-01-02. Fit complete exterior and vessel paintings against human scale. Preserve the room and rider as active layers and check the finished contact in play.

- 2027-01-01. Blend mainland survey edges in world space. Keep the original landscape descriptors outside transition patches.

- 2026-12-31. Require authored artwork for every in-game image. This supersedes earlier permission to draw details and effects in code.

- 2026-12-30. Preserve every combat action ID during targeting. Map only the drawing request to existing sword, point, bow and casting clips for the held equipment, including preloaded strikes. Movement and the directional effects distinguish new attacks.
- 2026-12-30. Aim painted releases and impacts through the game camera and keep body timing independent of damage.

- 2026-12-29. Match ground-floor poker scale to the gallery where the floor permits. Preserve the surveyed Tallyport table and reuse the painted fittings.

- 2026-12-28. Allow up to the new 10 MiB boundary for effects while retaining the existing quality checks.

- 2026-12-28. Reuse registered paintings for rooted, still vegetation and local seasonal changes. Keep art, movement, creature spawns and harvest eligibility separate.

- 2026-12-27. Keep the original landmark palette and approved habitat dimensions with the visual rules.

- 2026-12-27. Match the body of each bird call during cleanup so quiet gaps stay quiet.

- 2026-12-27. Preserve individual licenses and natural variation in the environmental recordings.

- 2026-12-26. Use original ImageGen paintings for the letter, training dummy, break and debris. Retain the painted actors, floor contacts and existing field atlas. Check the phone and desktop impact with the shock front in motion.

- 2026-12-26. Keep the legacy replay recipe in [Rebuild art](../../REBUILD_ART.md). Check the filtered release inventory separately from the source banks.

- 2026-12-26. Recorded outdoor sounds. Use the approved real recordings for water, doors and mounts. Keep the licensed sources and loop cuts reproducible.

- 2026-12-26. The stadium signals reuse the fitted town cast and painted book and seal. Show the award only after the result saves.
- 2026-12-26 · Frame story actions with the current painted cast. Preserve the world position, equipment and profile when a close view ends.
- 2026-12-25. Use the [sprite handbook](character-assets/SPRITE_PRODUCTION.md) and the to trace each fitted part to its source and retain the approved view. The [movement release](RELEASE_HISTORY.md#movement-and-audio) establishes the running character as the scale control for the rider and swimmer.

- 2026-12-25. Complete the creature book in loose pencil and sparse color. Use the approved shoulder, coat and scale studies as the reference for [directional world paintings](CREATURE_ANIMATION.md).

- 2026-12-23 · Planned Pilgrimage release. Build eight outdoor venues with the scene projection, local surface textures, regional colours, tiered stands and a visible entry aisle. Inspect rail alignment, sightlines, crowd depth, cloth movement and the raster budget at phone and desktop play scale.

- 2026-12-23 · Planned Pilgrimage artwork. Casey chose the undiscovered original for the home-screen icon. Keep the journal and final design out of all public art. Use `game/art/app/seal.png` as the square opaque master, resized to 180, 192 and 512 pixels. For the 512 maskable icon use a centred 440-pixel copy with 36 pixels of extended edge on each side. The earlier book generator is for the prior release only. Verify installed masks after handoff.

- **2026-12-24 · Shipped December 25.** Replace the painted game frames on the original 59 creature pages with individual loose pencil studies with restrained color. Casey found the first fully rendered color pass too perfect. All 226 creature pages use the lighter linework.

- 2026-12-23 · [Movement and audio](RELEASE_HISTORY.md#movement-and-audio). Casey approved the movement clips. Preserve the on-foot scale reference for riders and swimmers.

- 2026-12-22 · Casey requested individual creature sounds, injury and defeat reactions, hoofbeats and distant wildlife. Keep the 5 MiB total effects limit and include this follow-up with the music and movement release.

- 2026-12-22 · Casey requested one downloaded Suno take per piece. Use calendar-based town and wilderness arrivals with long quiet intervals. Keep the original takes outside the offline game.

- 2026-12-22 — Use restrained ElevenLabs effects throughout the game. Preserve the short, quiet footfalls and keep the timed hook challenge free of audio hints. The records the production pass and verification.

- 2026-12-21 — The seasons release derives winter canopies from registered foliage cuts and traced root anchors. Crop dormancy follows the farm rule, including greenhouse exceptions. Vision marks draw over atmospherics, and attack warnings draw over both.

- 2026-12-22 · Use the running character as the scale reference for riding and swimming. Align the waterline to the registered feet across idle, travel and rod poses.

- 2026-12-21 — Journal shortcut. A standalone wax-sealed scroll replaces the bright page in the exploration menu. The other three shortcuts keep their original paintings.

- 2026-12-21. W7 replaces overworld sparkle and streak effects with world-aligned ripples and broken whitewater. The shared water surface, ice and current queries drive the integrated renderer. See the [verified release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods).

- 2026-12-19. W34 release review. Split the reserved headgear space above and below the unhelmeted creation figure. Keep the original canvas scale and the equipped W23 pose. Verify the opening frame before any turn, and check all browser image fixtures against the [registered bank](character-assets/character-bank.json).

- 2026-12-19 UTC. [W34 release](RELEASE_HISTORY.md#w34-player-and-npc-art). Use the [character method register](character-assets/w34-methods.md), locked source inputs and [checklist](character-assets/W34_CHECKLIST.md) before extending a fit. Reuse the whole W30 grip motion across garments. Keep W23 hands, the directional W26 clothing sequence and W10 planted contacts. Archive excluded art outside the runtime package. The private study retains the earlier review history.

- 2026-12-14 · Enlarge existing dialogue portraits and keep the teacher’s plate above her rendered head. Use the existing run cycle for Reid. Preserve the vertical reference controls beside battle SQL text.
- 2026-12-14 · Register the 70 new PNGs independently of the existing packed baselines and check the rendered covers, gear and merchant portraits at phone and desktop sizes.

- 2026-12-12. Reuse measured conifer art with warm needle colors and vary the northern ground materials, foliage, snowfall and chart wash by stable world position.

- 2026-12-09. Fit the final painted rock silhouettes clear of river banks, road approaches and bridge decks. Keep exposed ground open where a removed painting supplied the only collision.

- 2026-12-08. Root distinct painted forage cels in the world and show four painted growth stages on owned plots. Use the same root anchor on both world projections and keep the nursery recognisable as a teaching bed.

- 2026-12-08. Casey approved the exact Atlantic Sailfish and Yellowfin Tuna PNGs for both catch and guide. The guide may also reuse the existing Bellwater Tench catch PNG. Reference the same packed image from both surfaces for each of these species. [Approved sources and SHA-256 hashes](../../arttools/central_lake_shared_fish_sources.json)

- 2026-12-08. Casey approved both illustrations for seven new Central Lake fish. Reuse each approved transparent PNG in the catch panel and its paired transparent WebP in guide lists and entries. The art record identifies each pair by species and file hash.

- 2026-12-08. Casey approved the exact 52 Central Lake catch cutouts from the existing species paintings. Keep the catch image distinct from its guide plate so each surface can retain its approved edges, contrast and framing. The Central Lake record lists the packed revisions and remaining planned coverage.
- 2026-12-08. Retire the overhead deck and three superseded arrival and rescue illustrations from the game bundle. Retain their sources and replay receipts. The live Marigold uses the painted three-master atlas.

- 2026-12-08. Outdoor guides resolve species-specific fish, mushroom and forage plates consistently across reports and firsthand records. Creature pages use their matching encounter art. Reid’s nursery dialogue uses Casey’s approved portrait. [Verified release](RELEASE_HISTORY.md#reid-wagner-outdoor-lessons-and-coastal-exploration)

- 2026-12-08. Restore the raised timber sides to the Marigold’s existing deck outline. Sort the solid faces against the actors, lead the rescue rope over the cap, and leave one opening at the docked gangplank. [Verified release](RELEASE_HISTORY.md#marigold-timber-sides)

- 2026-12-08. Illustrated human actions shipped with complete painted poses and measured palms, forefeet and floor registration. The Watchman shoulder and grip proof and both directions of the Haverly jab passed visual review. [Verified release](RELEASE_HISTORY.md#level-based-progression-and-illustrated-human-combat)

- 2026-12-06. Housing catalog feedback adds projected eave and join depth, designed private window rhythms, lower-contrast shutters and siding, rooted crop clumps, and diagonal Four Fords fittings.

- 2026-12-05 — Document the released household geometry, diagonal dungeon materials, combat cues and fitted creation preview. Keep selected art proofs scoped to the source, view and revision.

- 2026-12-04: Retire the legacy bank and dojo exterior atlases and the superseded expedition paintings and gate atlas. Keep the measured town landmarks, painted outdoor dungeon entrances, and the materials, props and creatures still used by the diagonal dungeon scenes. The connected architecture kit replaces the original regional, rural and paintable-home façades. The old collision dimensions and estate door fractions remain as numeric registrations for existing worlds. Walk-in estate images still serve the building catalogue and the level-camera façade.

- 2026-12-04. Animate creature preparation and release around the existing support point and keep target bounds registered to the base art. The current sprite library supplies the poses through runtime articulation.

- 2026-12-04 — Give each dungeon regional material planes and a distinct landmark. Use the same measured surfaces when painting flights, openings, caps and retaining edges.

- 2026-12-04. Tallyport hangs service signs perpendicular to solid frontage piers. East-facing timber leaves align with their wall and sit above the threshold. Clip projected timber fascia at the stone quay and seat the dock ladder on the water lip. Project waterfront supports, platforms, ladders and caps from physical planes. Vary tile lips and material repairs with the use and exposure of the building. [Town design](TOWN_DESIGN.md)

- 2026-12-04 — The character register distinguishes shipped doll pivots, directional sockets and historical armory-board coordinates. Use the packed consumer for each surface and retain the exact scope of each approval. [Fit lookup](character-assets/README.md#which-fit-to-use)

- 2026-12-04. Tallyport's open doors show the registered room. Keep the full thickness of occupied walls visible and apply a feathered reveal to surfaces that obscure the character. Model the vessels' bows, gunwales and decks along their moorings, with upright masts. Give the dojo stair treads a visible leading edge at playing scale. [Town design](TOWN_DESIGN.md)

- 2026-12-03 — Casey approved the measured Tallyport plan, south and east entrances, restrained wear and human-scale floors, with a round two-door dojo. Use the [town method](TOWN_DESIGN.md) for future towns. Tallyport shipped on December 4 UTC.

- 2026-12-03. Casey’s preview review established visible thickness for inside and outside walls, glass and sills free of repeated room tableaux, and grid-aligned chimney, sign and dock faces. An occupied upper level must match the storey visible from the street. Keep vegetation out of buildings and their cutaways.

- 2026-12-03. Paint the young Cinder Drake and adult Ashwing Dragon as distinct sizes and silhouettes. Register the load-bearing feet per heading and preserve that ground origin during motion.

- 2026-12-03. Casey selected the square-on cottage camera and a single-roof keep. Estate blueprint art follows the same camera as regional town banks.

- 2026-12-03. Casey requested a separately painted north–south fence because the skewed side runs looked rotated in the phone view. The fence renderer now uses the perpendicular painting at the actual property-edge anchors.

- 2026-12-03. Rebuilt the 33 sellable estate façades at character scale, with matching door edits registered to the foundation used for in-world cutaways. Open shoreline fence runs end at dry-land posts.

- 2026-12-02: Casey selected the layered Brackwater example for future taming encounters. The habitat provides regional variety and the separate animal profile allows movement without repainting the scene.

- 2026-12-02. Casey approved the revised Cloth Hood and authorized deployment of the built character artwork. Remove superseded production pixels, references and outputs when their replacements are integrated. Retain historical comparisons in the review ledger. The records the reviewed sources and outstanding combat painting coverage.

- 2026-12-02 — Fit long outer hair on a low cloth shoulder as well as a raised pauldron. Compare free and compressed hair with the same bald wearer and preserve the natural spaces between strands. [Fitting guide and review evidence](character-assets/measurements/loose-shoulder-contact.md)
- 2026-12-02 — Casey expanded the saved phone ledger to all character art so review can happen incrementally. Agents can retrieve an individual flag immediately and return its revised proof under the same stable ID. This supersedes the earlier gallery scope for character art.
- 2026-12-01 — The post-31 artwork audit reconciled the repair register with scoped chat decisions and gallery revisions. Retain the selected silhouette, its consumer and proof revision, and the bounds of each visual approval. [Audit and remaining gaps](character-assets/pilots/framework-audit-2026-12-01.md)

- 2026-12-01 — Casey limited the phone approval gallery and its tests to worn gear and mounts. Other art uses direct image previews.

- 2026-12-01 — Casey selected the historical Leather Cap silhouette on the dark man's paper doll. The cap covers the ears with enough room that they sit inside the band. Preserve the original registered shape in this view. The exposed-ear candidate was rejected. [Leather Cap pilot](character-assets/pilots/leather-cap.md)

- 2026-12-01 — Casey designated the character art master register as the starting point for human pictures, movement, wearables, fits and mounts. Keep measurements and requirements under stable IDs. The phone ledger records decisions on individual proof revisions.

- 2026-12-01 (local character candidate). Casey selected the original Cloth Hood face opening. Reuse the archived front-quarter lining and measure the rear-diagonal hem against each worn shoulder. The [worn shoulder guide](character-assets/measurements/cloth-hood-shoulder-fit.md) records the offset convention, the preserved artwork and Casey’s subsequent approval of revision `2569ac9479c98534`.

- 2026-12-01. The subsequently approved frontal mail coif uses the actual painted pauldron contact on each wearer. Verify both the supported span and the depth of the skirt. A skirt trimmed to the collar can pass a floating-pixel check while missing the shoulders entirely. The [coif measurements](character-assets/measurements/mail-coif-shoulder-fit.md) and [cape and sleeve checks](character-assets/measurements/shared-cape-and-shoulder-fit.md) apply to future local fittings.

- 2026-12-01. For the local character review, compare the exact flagged edition and frame with the new consuming renderer. Check fitted heads on opposing backgrounds, including the nape in rear views. Test gloves at the cuff, palm and fingertips and boots through the lifted-foot phase. Check closed book carry against the upper arm in ordinary movement and the open book separately during use. The records the applications and the game publication hold.

- 2026-12-01, local examination cards awaiting review. Varrick Stone opens the First Circle with his slate. The Grand Audit depicts the three seated councillors together, with the burgundy-clad representative matching the single world actor. Compare the historical encounter figure, new illustration, current actor and actual 170 px examination card. These two items have a separate approval batch from named dialogue.

- 2026-12-01, local illustrated-portrait candidate awaiting approval. For every named portrait comparison, retrieve the original stylized painting by its historical picture ID, the new illustration from the live dialogue or story image, and the town sprite from the same actor. Keep this order on the phone. A fitted paper doll serves as a drawing reference. It cannot substitute for either portrait. Two speakers may share a historical painting and still need independent illustrations.

- 2026-12-01, local named portrait redraws awaiting review. Begin a fresh head-and-shoulders composition from each actor’s rendered appearance. Use the actor for complexion, hair silhouette, headwear and garment color. Give each speaker an individual face, age, expression and pose informed by their role. The earlier color-only treatment preserved the wrong facial design. Check Jory Long’s ear and sideburn overlap. Check the weight and continuous shoulder drape of Calla Vane’s and the Archivist Under’s hoods. Review the previous picture, actual local dialogue image and town sprite together at detail and dialogue size.

- 2026-12-01, portrait repaint candidate awaiting review. Twenty named speakers with the Dark complexion have individually repainted versions of their original dialogue illustrations. Match exposed face, ears, neck and hands to the town complexion while retaining the original expression, age, clothing, equipment and composition. Review the original, the repaint and the town sprite together. Select the repaint by character name and current complexion. Hob Sedge and Nym Sable share an original picture ID and require independent results.

- 2026-12-01, local material and cape revision awaiting review. Compare the actual doll, walking sprite and running sprite together. Shirt dyes and exposed-skin tones use registered material boundaries on both bodies. Check highlights and shadow in the same sleeve, elbow, wrist and hand, and inspect the split hem over the trousers. The original portraits govern Tamsin, Hesper and Odalys’s light complexions. Pim wears short hair. For Sorrel, fit a continuous travelling cape at the shoulders and let the facing determine which layer covers the other. Never bake the previous actor’s limb silhouette into the cloth. The process and source recipes are in [the production guide](../../character-studies/production/README.md#body-material-and-cape-proofs).

- 2026-12-01, regional cast revision awaiting review. Brackwater uses a 90% Dark profile weight for generated residents and seven Dark profiles among its eight named portraits. Tallyport and Aldermoot also include more dark-skinned named residents. Check actual world placements and named casts independently. Keep the same casting when a resident travels. Audit the dye fill on cloth beside the neckline, across the chest and down to the waist, and protect skin, leather and trim. Review each named hairstyle against the story reference and the eight world headings. Brick is bald, Bo and Pip have short hair, and Sorrel wears the travelling cloak.

- 2026-12-01, local candidate awaiting approval. The 71 named speaker pictures now resolve from their individual world appearances, including Ilva’s story close-up, Tamsin and the captain. Hob Sedge and Nym Sable share a legacy picture ID and require independent portrait decisions. The regional palette shapes the population while each traveller keeps their own identity.

- 2026-12-01. Each dungeon opening belongs to a physical exterior. The Bilge quay supports a dock building above its vault stair. The Sunken Sluice cuts into a waterfront embankment, and the Old Barrows enters a turf-covered burial ridge near grave markers. The Tanglewarren opens beneath mature trees on a rooted bank. Slagdeep has a freight works against the volcanic ridge. The Crystal Vaults enter a shale outcrop, the snow shed enters a snow-covered ridge, and the bronze records door opens into the capital archive building. The blocked footprint extends behind the threshold, with dry ground in front for entry and return. Use the existing packed paintings and materials for these settings.
- 2026-11-30 playtest. Give the Old Barrows an enclosed passage behind the painted doors, using the matching reverse painting for the recess. Draw small oasis pools beneath the hero. Retain depth overlap for upright vegetation.

- November 30, 2026. Use the standing adult as the scale reference for town paving and timber. Keep the length of a board distinct from its face width and preserve the original size of Aldermoot’s plaza tiles. Taller mountains rise from their existing bases where approaches and routes stay clear.

- November 30, 2026. Natural terrain transitions should hide the tile grid on first approach and return visits. Blend path dirt and flat rock through their own textures. Reserve fitted borders for constructed surfaces. The coast can vary in depth according to the terrain.

- November 29, 2026. Keep the same grass fade on both sides of a terrain chunk boundary. Wait for shallow-water art before caching a painted shoreline chunk so the fade appears on first approach.
- November 29, 2026. Use a continuous texture fade where shoreline grass meets sand so the transition reads as a natural shore.
- 2026-11-29: Use a matched ImageGen ascent and floor opening for town interiors, including both views of each bank cellar.
- 2026-11-29 — Give every creature a basic travel animation in each heading. Species with authored walk sheets retain their painted phases. Directional still paintings articulate their visible feet, wings or trailing body, with fitted joints and equipment anchors.

- On November 29, 2026, Casey approved fitted timber edges on surface bridges, a continuous fade along natural shores, and finished edges where stone paving meets water. Shared terrain rules apply these finishes throughout the surface world. Visual review covered all eight towns. [Verified waterfront release](RELEASE_HISTORY.md#timber-crossings-and-shoreline-edges)

- 2026-11-29: Paint both faces of the seven surface openings with matching local landmarks. Give the 18 floor links their own shared paintings and each keeper a landmark sized for the playing camera. Pack expedition paintings independently.

- 2026-11-29: Casey restored existing named-NPC dialogue paintings and chose text-only speech for speakers without one. Exposed blocking mountain edges use a shaded rock face along the collision edge to distinguish them from passable trails.
- 2026-11-29 — Casey accepted the six-character fitting method and requested a plan before further building. The plan records the outstanding face-on hair proof, the complete style and equipment inventory, and the checks for movement, saves and human NPCs.

- 2026-11-29 — Casey requested distinct default hair textures for the six character designs and a natural Afro silhouette for the Dark presets. The loose Afro and low puff are in local visual review.

- 2026-11-29: Casey accepted the corrected side temple and rear-quarter nape and requested a repeatable fit review. Record a lossless layer-reuse check, pose-specific coverage measurements and visual comparison at both scales before expanding a long-hair build.

- 2026-11-29: Casey approved the local Steel Helm fit and requested a single under-headwear version per long hairstyle. Compare both items against identical registered strands before expanding the wardrobe.

- 2026-11-29: Casey approved all six bareheaded profiles through the six views and requested a local Steel Helm fitting against those guides.

- 2026-11-29: Bilge establishes a hybrid dungeon scenery approach. Reuse accepted harbor and architectural cuts around authored water edges, circulation and focal pieces. Judge scale from playable camera views before producing additional artwork.

- 2026-11-29 — The fitted appearance release packs dedicated front and rear quarter headwear and registered shaggy and braid strands. The crown fits adjust hair coverage while preserving the approved face, temples and existing wardrobe.

- 2026-11-29: Register each custom ImageGen building’s foundation, jambs and authored rear in packed pixels. The registered polygon supplies the cutaway and movement boundary. Verify it against the closed art at native resolution and through play.

- 2026-11-28: Use the player-supplied stacked brass database and wave for Home Screen artwork and the three-tier dojo silhouette. Each town’s three central landmarks use their regional materials and a floor plan with matching entrances. Casey requested matching open-door paintings at the existing jambs and sills and visible, walkable stair flights along the side walls.

- 2026-11-28 — Casey accepted the local ponytail and loose-hair headwear fit and requested the full build plan. Carry the measured face and collar, shared skull seat, in-place hair painting, compressed hair and isolated dyes into the production specification. The plan adds the three skin palettes and identifies the views, bodies and equipment still to qualify.

- 2026-11-28 — Casey replaced the alternate head art with complete painted figures. Men have shoulder-length or short hair. Women have the existing ponytail or loose long hair. Older NPCs use gray or white hair, and towns have distinct population palettes.

- 2026-11-28 — Published both standard painted bodies with the approved heads, six outfits and frontal paper dolls. The renderer registers painted boot landmarks to the existing support and flight phases. [Verified combined release](RELEASE_HISTORY.md#landscape-controls-bag-and-painted-characters)

- 2026-11-28 — Casey requested short, long and shaggy hair for men, and three more choices for women. Added cropped hair, loose waves and a bun. The character rollout applies the painted bodies, fitted heads and portraits to players and human NPCs, including human dungeon and surface enemies. Saved legacy style IDs resolve to a painted appearance. [Verified rollout](RELEASE_HISTORY.md#fitted-characters-and-hairstyles)
- 2026-11-27 — Casey authorized building and publishing the rest of the two-body wardrobe and kept new hair and beard styles deferred. Fit the six outfits to the approved bodies, reuse action and item art where it fits, and retain the existing appearance IDs. Coordinate the candidate with the landscape release through one Pages publisher.

- 2026-11-27 — Casey approved the full steel plate fit on both bodies and kept the painted characters in preview. The next proof keeps those proportions for leather, split linen and Tempered Steel. [Side proof and review assets](../../character-studies/outfit-material-study/README.md)

- 2026-11-27 — Casey accepted the two-body, eight-direction painted tunic cycles and right-handed sword carry. Reuse symmetric poses by phase and resolve the weapon hand after mirroring. The first complete outfit study uses individually painted plate poses and separate frontal paper dolls. [Method, scope and preview evidence](PAINTED_DIRECTIONAL_EQUIPMENT.md)

- 2026-11-27 — Casey approved the painted female side walk and run as a reference for future movement studies. Reuse the method of pairing a phase-by-phase motion guide with an approved character drawing, then review the loop at town scale. These two GIFs are local previews. [Production recipe](PAINTED_MOVEMENT_REFERENCE.md)

- 2026-11-26: Casey prefers the original Suno music, including battles. Restore its 11 former contexts, retaining the other 17 newer themes/cues and the existing effects/quiet footstep mix. Reuse existing source bytes and keep provenance and technical loop/level checks. Released and verified at `b0a4067`; release history owns exact evidence and limitations.

- 2026-11-26: Published the continuous fitted-body painted sprite pipeline with eight native equipment headings and true frontal paper dolls. Six profiles and every gear identity retain semantic material/dye masks; opened native and integrated phone/desktop captures after fit corrections. Release history records scope, provenance and device limits.

- 2026-11-26: Casey approved the corrected fitted-model walking/running pilot and authorized full wardrobe, combat, seating and paper-doll production through deployment. Every physical gear identity is included. Keep native eight-facing body/equipment banks, distinct fitted builds, a separately fitted frontal doll and dye/material masks. This supersedes the earlier pilot-only publication hold below.

- 2026-11-26: Casey requested one fitted body/plate model before expansion.
  Shared anatomy must survive both the face-on paper doll and elevated game
  camera. The local painted-surface pilot corrected atlas registration and
  shoulder coverage; gauntlets, rigid plate articulation and precise linen dye
  masks remain review work. The prior assembled-part set is visually rejected
  and unshipped. Keep all game publication held at this checkpoint.

- 2026-11-26: Casey selected a painted 2D finish after rejecting the earlier smooth 3D appearance, and authorized the complete wardrobe/head/action/paper-doll set through deployment. Fit all six profiles separately; retain environmental scale, restrained Mixamo-guided locomotion, independent robe drape, clothing dye and special-material surfaces. New-only built-in sources and corrections are archived with their native filenames and exact prompts; older accepted art/settings remain unchanged.

- 2026-11-26: Casey rejected the generated footsteps' texture and prominence. Use isolated CC0 footfalls and a subtle material-dependent mix: near-silent grass, soft dirt/sand/snow and slightly more audible wood/paving. Preserve contact timing and all non-footstep audio. Add dedicated sand/snow samples and terrain selection; keep original source/license provenance and archive the replaced footstep entries. Publication evidence belongs in release history.

- 2026-11-25: Released the curated complete-head/horse/venue fitting kit, material-derived finishes and Home Screen icon at `f8dc391`. Source/native and actual phone/desktop curation passed; source packing is reproducible and prior art records remain intact. [Release history](RELEASE_HISTORY.md#equipment-horses-and-lived-in-towns) records final CI/hosted evidence and physical-device limits.

- 2026-11-25: Casey rejected the candidate stable's crude horse-holder artwork. Require curated, style-matched finished art for recognizable world objects, including stable joinery and gaming furniture. Agent source/in-scene inspection at native, phone and desktop scales is a release gate; passing interaction tests cannot approve placeholder-quality visuals. Procedural logic/terrain/effects/UI remain appropriate without excusing uncurated physical-object stand-ins.

- 2026-11-25: Released the complete classical music/effect batch at `e6075e4`: all 28 music entries and 64 effects, with prior landscape/recovery preserved. Core, 63 selected CI browser cases, Pages and six hosted flows passed. Independent source/HTML and all 92 served audio hashes matched. Release history retains exact evidence, prompts and subjective-listening/physical-device limits.

- 2026-11-25: Casey requested all music and SFX in one pass, expanding the unpublished single-town trial. Prepare one complete classical, percussion-free soundtrack plus isolated game effects with exact role mappings and existing credits only. Coordinate with the active scenery publisher and retain the exact-commit deployment gate.

- 2026-11-25: Casey approved generating and deploying one Tallyport classical-music test after rejecting its rock-like drumming. Use the reviewed percussion-free strings/woodwinds prompt, one take and existing credits, prepare a metre-aware 3/4 loop, preserve the old provenance and every other asset, and verify through focused audio coverage and hosted checks. Publication status is recorded in release history after the exact-commit gate passes.

- 2026-11-25: Verified the whole-world living-landscape release at `3c80162` with core, all 495 browser cases and six CI hosted flows. Physical navigation, saves and gameplay RNG remain intact. Current descriptions now mark the vegetation kit as shipped; release history retains the exact hash, repaired fixture failures and hosted CDN availability limits.

- 2026-11-25: The living-landscape audit requires explicit ground-contact anchors derived from opaque base pixels. Preserve the visible root position through scale, mirror and wind transforms so asymmetric crowns remain aligned with existing collision. Packed images stay unchanged.

- 2026-11-25: Casey authorized the entire living-landscape pass across all eight regions: diverse species/ages, undergrowth and ground integration, natural patches, signs of use, restrained movement and readable actors. Develop in an isolated worktree and wait for concurrent publishers.

- 2026-11-25: Verified combined supported-stair/grounded-locomotion recovery at `359f497`: full CI, Pages and hosted checks passed. Current descriptions now reflect wall-supported ascents, relocated arrivals and the rebuilt gait. Release history records exact source/hash, prior repaired failures and the independent offline CDN 503 limitation; the landscape release is recorded separately.

- 2026-11-25: Casey rejected the freestanding dungeon ascent and authorized supported wall recesses, matching masonry and relocated interaction/arrival points. Every stair must show its support, direction and connection to another level. Inspect this spatial logic at real phone/desktop size; successful scale/alpha assertions do not approve it.

- 2026-11-25: Built the full human rig/wardrobe and captured walk/run rebuild, released at `359f497`. Keep old art immutable, add a reproducible offline bake and derive travel from the new stride at 132/180 steps/min. Physical flight and visible contact replace the timing-only head/flight patch as the operating solution.

- 2026-11-25: Casey expanded the grounded-cadence job to a full human locomotion rebuild: proportions, posture, arm/leg action, weight transfer and ground contact. Rebuilt pose motion determines stride and travel speed at target 132 walking / 180 running steps/min. The earlier timing-only prototype is locally verified but not the final visual solution. Prove one character on moving ground before broad outfit/direction integration; keep deployment isolated from the active town/dungeon rollout.

- 2026-11-25: Casey wants footfalls equivalent to travel speed and permits slower movement. The preliminary cadence prototype retained painted stride lengths; Casey subsequently expanded the job to replace the entire operating gait. Original art, prompts, settings and earlier coordinates/assets remain unchanged; the released rebuild adds new generated art and calibration.

- 2026-11-25: Released painted modular architecture at `639f24e`: full 456-case CI, deployment and six CI hosted flows passed; independent source/hash and all six hosted flows passed. Release history records exact identity, visual review, repaired candidates, costs and device limits.

- 2026-11-25: Casey requires the same detailed finish standard for every visible game element, including code-drawn details and interface ornament. Check actual size, perspective, texture, lighting, connection and adult comparison before acceptance; modular construction does not justify flat filler.

- 2026-11-25: Casey approved the working modular pilot, removed entrance awnings because they block doors, and authorized the full-world/dungeon implementation through testing and deployment. Apply the same painted construction/scale standard to every regional part, use fitted visible door surrounds, and retain gameplay/save ownership. New regional components are isolated from existing raw art and generation settings; the full exact-commit release gate is required.

- 2026-11-24: Published character motion, intro/menu continuity and world presentation at `d3850c3`. Core, all 450 browser cases, deployment and six CI hosted flows passed; independent source/hash and all six public flows were verified. Release history preserves the input-paced audio recheck, failed candidates and physical-device/subjective limits.

- 2026-11-24: Casey requested believable UO-inspired motion and natural transitions rather than another overlay-only size adjustment. Visually review one original character sample before broader coverage. Reuse original painted sources, calibrate their real head/foot pixels, restore flight, use connected roof volumes and blend material textures. No paid image generation, source art edits, prompt changes, generated-coordinate edits or art-baseline refresh.

- 2026-11-24: Published the verified Stable Audio replacement at `eb8f960`. All music/effect contexts, dedicated venue tracks, independent mute/fallbacks, cache revalidation and bounded sample playback are shipped, with the surface-respawn and complete-ring house-recovery repairs. Release history preserves exact-commit CI, hosted hash/flow evidence and subjective-listening/physical-device limits.

- 2026-11-24: Casey lifted the audio implementation hold and requested thorough deployment. Replace every music entry with the captured Stable Audio sources and add all 64 prepared effect samples. Keep source originals/history, explicit prompt/hash provenance, conservative levels, contextual venue routing and immediate synthesis fallback. Technical preparation and browser checks do not establish subjective listening or real-device sound quality; release evidence is tracked in release history.

- 2026-11-24: Published the living-places/actor presentation in combined source `8602fa5`, verified by Actions 45434557202 and hosted checks. All 526 packed assets remain unchanged. Phone/desktop town, creation, name, building and dungeon captures were opened; physical iPhone Home Screen/audio/performance approval remains unavailable.

- 2026-11-24: Casey extended the browser source pass to game sound effects. Captured 64 raw sources: 52 individual effects and 12 footstep variations across stone, wood and soil. Separate opening/closing doors and spell cast/impact files have explicit destinations; support/UI alternatives await later selection. Local receipts retain single-effect prompts, original mapping, hashes and technical checks; exact footstep-pack prompt text was not retained. No subjective listening is claimed. Preparation, implementation and deployment remain on hold; the shipped audio is unchanged and this status update stays local.

- 2026-11-24: Casey authorized browser generation/download of the complete replacement music set using his existing credits, limited the current pass to music, and withheld implementation. Captured 28 Stable Audio WAV sources with a shared fantasy-game production brief, loop instructions for 26 themes and short one-shot victory/death prompts. Source files, exact submitted prompts, hashes and private credit evidence stay local; game assets/code and deployment are unchanged. Loop/mix preparation and subjective quality are not yet approved. Status documentation remains local under the hold.

- 2026-11-24: Casey requested a plan for browser-operated Stable Audio music and effects, replacing the existing Suno tracks as well as local MIDI for consistent production. Plan all 28 entries with explicit fantasy-game/loop prompts and a bounded one-month credit envelope. This is planned only; no purchase, generation or game deployment is authorized by the planning request.

- 2026-11-24: Casey authorized richer buildings/towns/dungeons and requested subtle actor visibility after reviewing an early outline. Reuse existing art and code-drawn architecture/effects; keep collision readable, avoid darkening dungeons to simulate depth, and preserve immutable generated assets. Full paid image runs still require separate approval.

- 2026-11-23: Casey authorized modular human NPCs using the hero body/animation system, varied skin/hair/facial hair/clothes/colors and occupational accessories. Release aec11c0 uses existing packed layers with bounded lazy composition; no paid art was generated. Eight directions, actual motion, skin/cloth isolation and dojo layering passed browser checks and phone/desktop visual review. Hosted captures were also opened; [release history](RELEASE_HISTORY.md#skills-attributes-and-directional-npcs) records deployment evidence.


- 2026-11-23: The three new cartography atlases shipped in verified source 17441a1. Durable-source replay, pinned art-tool checks, all packed hashes and actual phone/desktop/hosted visual inspection passed; the accepted originals, prior atlases and approved generation settings are preserved.

- 2026-11-23: Candidate `cartography-travel-and-grand-atlas` adds three approved new CA sheets and three independent atlases for map shops, regional charts, blank trail signs and the installed Grand Atlas. The existing Sunburst/high configuration, master prompts, originals and previous packed output are preserved. Raw and packed sheets were reviewed; durable-source receipt replay matches generated coordinates and all atlases exactly. Structural doors/stairs and fittings use fitted regional materials in code. No existing art was regenerated to fix layout defects.

- 2026-11-23: Context cleanup distinguishes the historical 514-file dungeon baseline from the current 522-file manifest, including eight world atlases. RELEASE_HISTORY.md preserves verified release identities; no art generation, packing or verification was rerun for this documentation correction.

- 2026-11-22: Candidate `story-first-day-2026-11-22` corrects held paper-doll equipment with renderer-owned, hand-inspected palm/grip/angle/scale metadata over existing atlases. Foreground finger curls overlap grips; shields/orbs/books use calibrated offhand poses. Both doll canvases wait for their own assets and reject stale appearance paints. All 20 weapons and five offhands across ten body/outfit figures receive composition tests and visual contact-sheet inspection. No raw/packed art, generated coordinate files, prompts or generation settings change; world-animation pivots remain unchanged.

- 2026-11-22: Release `dungeon-rebuild-2026-11-22` adds 15 approved dungeon source sheets and three separately packed atlases, with recorded input hashes/crops and generated coordinates. The existing script, model, quality, master prompts and old assets are unchanged. Full contacts were visually reviewed and replayed byte-for-byte. The dungeon atlases bring the packed baseline to 514 files.

- 2026-11-22: `soundtrack-2026-11-22`: Casey authorized using existing music and composing missing themes locally. Kept 11 Suno themes (3 existing, 8 downloaded), added 17 original editable MIDI scores and rendered all new assets locally. No additional exports or paid music generation.

- 2026-11-22: Release `magic-and-sound-2026-11-22` uses code-native canvas magic effects with distinct silhouettes for all eight spell Circles and rare variants. Existing sprite art is retained; no paid image generation, art-master change or asset-baseline update. Phone and desktop screenshots are part of release verification.

- 2026-11-22: GitHub Actions deploys only built game/dist from committed packed art. Raw images and slices remain local; CI checks the accepted packed manifest and never invokes the image script or raw-art rebuild.

- 2026-11-22: Accepted the rebuilt local packed-art baseline after all four generated coordinate JS files matched byte-for-byte and eight 390x720 views showed no missing art, obvious misalignment or wrong-facing rows. Of 486 asset files, 484 match the old live hashes; mobs.webp and icons.webp retain their original geometry and are accepted as encoding/library differences. No raw art, prompts, image script, model, quality setting, fonts or music changed.

- 2026-11-22: The local agent owns image generation with the existing script, local packing and these master docs. Raw art stays in SQL Game; packed output is committed in `game/art/`. A small test kit and Casey's approval before paid full runs remain required; prompts, model and quality settings require approval to change. Existing art is never regenerated to fix pipeline defects.

- 2026-11-22: Tallyport interior packed into `art/kit/k1.webp` by the new `kit_pack.py`; live in pass 29 (`1795364400-6a70`).
- 2026-11-22: Tile-set run (70 images) received. No rerolls: KI28 is replaced by the existing V16 marble paving, and KH01, KH03 and KH04 are cropped to the strips listed under the building kit. Wall-face textures tile sideways only and anchor to the floor or waterline.
- 2026-11-22: Capital, market, shop-fitting, coast and ferry art added to the single run (now 70 images), after Casey asked for an island world and a large capital port city.
- 2026-11-22: One art run requested for every planned tile set: interiors for towns 2–8 (KI, KG), interior wall pieces for all eight towns (KW), and the harbour (KH, KB, KD). Casey asked for a real port at Tallyport and for a single run.
- 2026-11-22: Kit used for interiors only; painted building outsides stay. Interior art requested for towns 2–8 as new sections KI (textures) and KG (furniture) so existing KT/KF numbering is untouched.
- 2026-11-22: Building kit planned (KT textures, KP pieces, KF furniture), generated in the current painted style. Casey rejected free LPC art and Daniel Thomas's hand-painted packs as off-style; Ultima Online's art is EA's and isometric. Tallyport's material line corrected to clay tile roofs, matching the shipped art and the C prompt.
- 2026-11-21: Two body types (a man and a woman) with layered hair, beards, head gear, outfits, dyes and weapons, in place of one sprite set per hero. Chosen by Casey to cut image count and look more like UO.
- 2026-11-21: Creature sizes are set in code (`MSC`), because the packed art is normalised.
- 2026-11-21: Rare dyes shimmer or glow, done in code over the cloth mask, so they need no new art.
- 2026-11-21: Towns renamed (see 02_GAMEPLAY.md). Prompts were left unchanged, per the rule against editing the prompt base without asking.
- 2026-11-21: Music comes from Suno, chosen by Casey (he has no recorded tracks, and Suno runs on his phone). First batch: Tallyport, the Bilge Vaults, combat.
- 2026-11-21: Paths are marked durable or session-only. New art goes into new atlases so the old ones never need repacking. The master prompt base is the copy on Casey's PC.
- 2026-11-22: Casey authorized modular exterior construction and up to $20 for autonomous production after the story deployment. Kept Sunburst/high settings; packed the 20-sheet run with existing regional interiors, capital and harbour art. Whole-component crop replay fixes shifted roof fragments without rerolls or changing raw art. The earlier interiors-only decision is superseded for settlement buildings.

- 2026-11-23: Boat-intro/writing candidate: Casey authorized necessary new intro graphics. Generate one empty Marigold hull/deck and integrate existing dynamic characters with reproducible new-only packing.

- 2026-11-24: Published the verified boat-intro/writing release, source `d516ce1`. Current behavior is described above; exact commit, Actions, hosted hash and verification limits are recorded in `RELEASE_HISTORY.md`.

- 2026-11-24: Final living-places visual review found arrival titles colliding with world stair labels. Use a brief opaque, width-fitted title plate below the persistent corner labels; retain the existing fade and scene interactions.

- 2026-11-25: Candidate uses material-derived painted finishes, a code-authored Home Screen ledger icon and a new-only built-in horse sheet. Casey replaced the independent large-paperdoll beard/hair approach with a smaller curated collection of complete generated heads to improve anatomical coherence and simplify selection. Preserve source identities and image-generation settings; track new sources and final release evidence in the artwork register and release history.

- 2026-12-03. Casey selected option 2 for the equipped frontal paper doll and approved the subsequent elbow and hand proportion correction on both bodies. Register the whole bent arm from the actual sleeve, apply each finish to its own material, keep blades upright, and compare the opposite arm on the full figure. See [Frontal equipped arm and grip](character-assets/measurements/frontal-equipped-grip.md).

- 2026-12-04. Walk and run use native per-pose arm material guides for both bodies in tunic, robe, leather and mail. Register each exposed wrist against its own painted cuff and compare all three skin tones with the same shirt dye through the entire motion. See [Skin and sleeve registration](character-assets/measurements/gait-arm-materials.md).
