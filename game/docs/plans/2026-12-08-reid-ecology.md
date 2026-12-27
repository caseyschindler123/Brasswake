# Reid Wagner outdoor ecology

The expanded ecology catalog and profession rewards shipped with the outdoor update. [Verified release](../RELEASE_HISTORY.md#reid-wagner-outdoor-lessons-and-coastal-exploration)

## Regional routes and catalog keys

**112 distinct entries: 56 fish, 24 mushrooms and 32 other forage plants.** Retain the 32 original fish and eight farm crops. New normal-play discoveries comprise 24 fish, 24 mushrooms and 24 plants. Stable IDs below are shared with lessons, guides and art. Existing fish log labels and farm keys remain readable. Source codes give the regional range and the route to prove for each species. These are proposed habitat placements. Exact walkable tiles and boat tracks need evidence from the integrated world.

| Route | Region | Proposed route from a public entry | Habitat |
|---|---|---|---|
| P | Tallyport | walk from the nursery to the public pier and harbor bank | salt harbor |
| H | Tallyport | walk from the nursery to its hedge, verge and timber-yard edge | hedge and fallen wood |
| C | Tallyport | launch at the first pier, sail to the visible outer cove and land on its public beach | salt cove and wrack line |
| L | Tallyport | walk from the nursery to a sheltered freshwater pond | sheltered lake |
| B | Brackwater | leave the boardwalk by the public reed bank | brackish marsh |
| I | Brackwater | launch from the island quay and land at the wooded islet | brackish inlet and wooded landing |
| V | Haverly | walk from town to the hill stream and its wooded slope | river and woodland |
| F | Four Fords | walk to the ferry reach, field margin and floodplain woods | river and floodplain |
| K | Cinderwick | walk to the sheltered sea inlet beside the Cinderwick quay and the ash verge | salt inlet and ash verge |
| R | Cinderwick | sail from the island quay to the outer reef and its dry rock landing | salt reef |
| Q | Kell | walk from the public cavern approach to the surface pool and wooded margin | sheltered lake and damp woodland |
| W | Highwatch | walk from town to the open meltwater bank and sheltered woodland | cold lake and foothill |
| D | Highwatch | sail from the coastal landing to the outer shelf | deep offshore |
| A | Aldermoot | walk from the gate to the public garden and riverbank | river and mulch beds |
| O | Tallyport | sail beyond the outer cove into open water | deep offshore |

At a source, cast into eligible water using the existing SQL interaction, or walk up to a visible live patch and resolve its Foraging SQL. C, U, R and X mean common, uncommon, rare and ultra-rare. New fish use gates 0/20/45 for C/U/R; mid or deep casts are required for U/R. Native fish keep their existing regional pools at all named waters. The route listed for each native species is a representative proof approach in its region. Open sea O/D requires an occupied boat. C/I/R water can be fished from the boat or from a reachable open bank at the landing. Regional tables and new habitat tables both allow common catches. The near/mid/deep cast choice still sets SQL difficulty.

### Fish

| Stable ID | Species | Source routes | Rarity | Output or use |
|---|---|---|---|---|
| `fish-harbor-sprat` | Harbor Sprat | P | C | Fish |
| `fish-dock-perch` | Dock Perch | P | C | Fish |
| `fish-sea-bass` | Sea Bass | P | U | Fine fish |
| `fish-brass-scaled-wrasse` | Brass-scaled Wrasse | P | R | Collector |
| `fish-mud-minnow` | Mud Minnow | B | C | Fish |
| `fish-reed-perch` | Reed Perch | B | C | Fish |
| `fish-marsh-pike` | Marsh Pike | B | U | Marsh pike |
| `fish-ghost-eel` | Ghost Eel | B | R | Collector |
| `fish-stream-dace` | Stream Dace | V | C | Fish |
| `fish-golden-rudd` | Golden Rudd | V | C | Fish |
| `fish-fell-trout` | Fell Trout | V | U | Fine fish |
| `fish-sun-carp` | Sun Carp | V | R | Collector |
| `fish-river-roach` | River Roach | F | C | Fish |
| `fish-ferry-bream` | Ferry Bream | F | C | Fish |
| `fish-great-pike` | Great Pike | F | U | Fine fish |
| `fish-old-whiskers` | Old Whiskers | F | R | Collector |
| `fish-ash-loach` | Ash Loach | K | C | Fish |
| `fish-cinder-perch` | Cinder Perch | K | C | Fish |
| `fish-furnace-trout` | Furnace Trout | K | U | Fine fish |
| `fish-ember-koi` | Ember Koi | K | R | Collector |
| `fish-blind-cavefish` | Blind Cavefish | Q | C | Fish |
| `fish-pale-loach` | Pale Loach | Q | C | Fish |
| `fish-lantern-eel` | Lantern Eel | Q | U | Fine fish |
| `fish-glimmerfin` | Glimmerfin | Q | R | Collector |
| `fish-ice-smelt` | Ice Smelt | W | C | Fish |
| `fish-snow-char` | Snow Char | W | C | Fish |
| `fish-frost-salmon` | Frost Salmon | W | U | Fine fish |
| `fish-glacier-ghostfish` | Glacier Ghostfish | W | R | Collector |
| `fish-ink-minnow` | Ink Minnow | A | C | Fish |
| `fish-paper-carp` | Paper Carp | A | C | Fish |
| `fish-scholars-sturgeon` | Scholar’s Sturgeon | A | U | Fine fish |
| `fish-the-footnote` | The Footnote | A | R | Collector |
| `fish-three-spined-stickleback` | Three-spined Stickleback | L, B | C | Bait |
| `fish-tench` | Tench | L, Q | U | Fine fish |
| `fish-crucian-carp` | Crucian Carp | L, Q | C | Fish |
| `fish-channel-herring` | Channel Herring | C, O | C | Fish |
| `fish-sand-goby` | Sand Goby | C, P | C | Bait |
| `fish-common-dab` | Common Dab | C, P | C | Cook |
| `fish-atlantic-mackerel` | Atlantic Mackerel | O, I | C | Cook |
| `fish-blue-whiting` | Blue Whiting | O, D | U | Fine fish |
| `fish-porbeagle` | Porbeagle | O, D | R | Collector |
| `fish-european-flounder` | European Flounder | B, I | C | Cook |
| `fish-thinlip-mullet` | Thinlip Mullet | B, I | U | Fine fish |
| `fish-shoal-smelt` | Shoal Smelt | I, C | C | Bait |
| `fish-brown-trout` | Brown Trout | V, F | U | Cook |
| `fish-bullhead` | Bullhead | V, F | C | Bait |
| `fish-barbel` | Barbel | F, A | U | Fine fish |
| `fish-grayling` | Grayling | V, A | R | Trade |
| `fish-brook-lamprey` | Brook Lamprey | V | C | Bait |
| `fish-copper-pollock` | Copper Pollock | R, O | U | Fine fish |
| `fish-ballan-wrasse` | Ballan Wrasse | R, C | U | Cook |
| `fish-dragonet` | Dragonet | R, C | R | Trade |
| `fish-arctic-cisco` | Arctic Cisco | W, Q | C | Cook |
| `fish-lake-whitefish` | Lake Whitefish | W, Q | U | Fine fish |
| `fish-lantern-halibut` | Lantern Halibut | D, O | R | Collector |
| `fish-black-scabbardfish` | Black Scabbardfish | D, O | U | Cook |

### Mushrooms

| Stable ID | Species | Source routes | Rarity | In-game use |
|---|---|---|---|---|
| `fungus-oyster` | Oyster | H, C | C | Cook |
| `fungus-shaggy-inkcap` | Shaggy Inkcap | H, F | C | Dye |
| `fungus-chanterelle` | Chanterelle | V, F | C | Cook |
| `fungus-hedgehog` | Hedgehog | V, Q | U | Cook |
| `fungus-lions-mane` | Lion’s Mane | Q, H | R | Trade |
| `fungus-hen-of-the-woods` | Hen of the Woods | F, V | U | Cook |
| `fungus-black-trumpet` | Black Trumpet | W, Q | R | Dye |
| `fungus-morel` | Morel | K, F | U | Cook |
| `fungus-liberty-cap` | Liberty Cap | B, V | R | Study XP |
| `fungus-wavy-cap` | Wavy Cap | A | R | Mastery |
| `fungus-velvet-shank` | Velvet Shank | C, I | C | Cook |
| `fungus-wood-blewit` | Wood Blewit | I, Q | U | Dye |
| `fungus-turkey-tail` | Turkey Tail | H, C, I | C | Dye |
| `fungus-dryads-saddle` | Dryad’s Saddle | F, A | C | Craft |
| `fungus-birch-polypore` | Birch Polypore | W, Q | U | Craft |
| `fungus-artists-conk` | Artist’s Conk | Q, F | R | Craft |
| `fungus-saffron-milkcap` | Saffron Milkcap | K, W | U | Dye |
| `fungus-penny-bun` | Penny Bun | V, W | U | Cook |
| `fungus-cauliflower-fungus` | Cauliflower Fungus | W, V | R | Trade |
| `fungus-scarlet-elfcup` | Scarlet Elfcup | B, I | U | Dye |
| `fungus-fairy-ring-champignon` | Fairy Ring Champignon | H, A | C | Cook |
| `fungus-parasol` | Parasol | F, A | U | Trade |
| `fungus-sulphur-tuft` | Sulphur Tuft | C, I | U | Dye |
| `fungus-violet-webcap` | Violet Webcap | Q, A | R | Dye |

### Other forage

| Stable ID | Species | Source routes | Rarity | In-game use |
|---|---|---|---|---|
| `plant-oats` | Oats | H, B, F, K, Q, W, A | C | Eat, seed, baker, market, pony |
| `plant-clover` | Dusk clover | B | U | Seed, hart offering |
| `plant-carrot` | Hill carrot | V | C | Eat, seed, ram offering |
| `plant-pear` | Ember pear | K | U | Seed, courser offering |
| `plant-barley` | Frost barley | W | U | Eat, seed, elk offering |
| `plant-silverthorn` | Silverthorn | Q | R | Seed, equipment protection |
| `plant-duskflower` | Duskflower | B | X | Seed, violet dye |
| `plant-glassbell` | Glassbell | W | X | Seed, tracks or glasshorn |
| `plant-blackberry` | Blackberry | H, F | C | Cook |
| `plant-sea-beet` | Sea beet | C, I | C | Cook |
| `plant-rock-samphire` | Rock samphire | R, C | U | Trade |
| `plant-sorrel` | Sorrel | H, V | C | Cook |
| `plant-wild-mint` | Wild mint | H, F | C | Cook |
| `plant-sea-lettuce` | Sea lettuce | C, I | C | Bait |
| `plant-dulse` | Dulse | C, R | C | Dye |
| `plant-bladderwrack` | Bladderwrack | C, R | C | Craft |
| `plant-sea-kale` | Sea kale | C, I | U | Cook |
| `plant-reedmace` | Reedmace | B, F | C | Craft |
| `plant-bog-myrtle` | Bog myrtle | B, I | U | Dye |
| `plant-water-mint` | Water mint | B, F | C | Bait |
| `plant-bilberry` | Bilberry | V, W | C | Dye |
| `plant-hazelnut` | Hazelnut | V, H | U | Cook |
| `plant-wild-garlic` | Wild garlic | F, V | C | Cook |
| `plant-flax` | Flax | F, A | U | Craft |
| `plant-madder` | Madder | K, A | R | Dye |
| `plant-weld` | Weld | K, F | U | Dye |
| `plant-nettle` | Nettle | Q, H | C | Craft |
| `plant-wood-sorrel` | Wood sorrel | Q, V | C | Cook |
| `plant-juniper` | Juniper | W, K | U | Trade |
| `plant-crowberry` | Crowberry | W, Q | U | Dye |
| `plant-woad` | Woad | A, F | R | Dye |
| `plant-sea-aster` | Sea aster | I, R | U | Trade |

The eight original plants keep their current Foraging gates in table order (0, 15, 30, 45, 60, 75, 85, 95), crop inventory keys, carrier drops and seed sources. New plant and mushroom gates are C 0, U 15 and R 45. Rarity and progression gates are independent of visible-firsthand identification. Give new named harvests one specimen on usable/full SQL, zero on failure. Apply bag and stale-life guards before resolution. Shore crops and mushrooms use dry approach tiles. No harvesting submerged plants from the helm.

## Uses, settlement and stocking

- Common native Fish restores 12 HP and supports taming and legacy jobs. Fine fish and Marsh pike restore 26 HP, and Marsh pike keeps its specialist offering key. Collector automatically pays the native 34 gold × region on eligible named collector catches. All eligible substitute fish must debit the same outcome and payment allowance. Every row has one output; discovery is a side effect of the same settlement.
- New Cook specimens can enter a proposed kitchen recipe: two eligible culinary specimens for one serving equivalent to existing 12-HP food. Craft uses two eligible samples at the workshop for one bandage. Dye uses two same-species eligible samples for one cosmetic application through the existing garment dye flow, using a mapped existing hue. Bait spends one specimen at cast settlement to favor a selected common habitat species on an already-successful common catch. It changes neither grade nor bite odds. Trade uses existing market stand inventory, rent and demand settlement, with a proposed 4g reference and one unit of demand per household day per new trade species. No extra order/advancement rolls for these conversions. Study specimens are character-bound with no sale value. Fields assign only game uses and provide no real-world preparation advice.
- Keep existing wild oats. Below 0.7 quality yields nothing; usable gives two bundles and one seed; full gives three bundles and one seed plus a 25% chance of another. Eating, sowing, market listing, pony feed and baker orders use the existing inventory keys. Baker buys five bundles per 12-minute farm day at 2 farm gold each. A farm stand, vendor, kitchen or baker transaction never confirms a wild observation.
- Discovery grounds draw exclusively from the 73 inherited quota buckets, with four casts per bucket per local date. Shore and boat access share habitat quotas.
- New waters use a fixed existing regional site ID selected by habitat. Verify a named site ID against canonical coordinates before honoring it. Preserve f1-pier and the other 72 named keys. Offshore islands supply region explicitly. The native two independent decisions are landing success and grade/reward selection. Preserve those draws and thresholds; on a successful non-treasure native grade allocate half to the legacy pool and half to a matching habitat pool, falling back to legacy if empty. Choose eligible habitat species evenly within grade. Use the original common choice for legacy species. At skill 70 the deep treasure interval already covers the rare interval; mid-water retains rare access. Never pay both an automatic collector price and a trade specimen. New Trade fish occupy an eligible grade without extra collector payment.
- Separate new land patches from the six inherited crop lives and six-minute foreground respawn. Two bounded new mushroom slots and two new plant slots per source, one life each; no rerolls on leaving or reload. First Tallyport H stocks Oyster, Shaggy Inkcap, Blackberry and Sorrel alongside existing oats; first voyage C stocks Velvet Shank, Turkey Tail, Sea beet and Sea lettuce. Subsequent eligible slots independently draw common 70%, uncommon 24%, rare 5%, blank 1%; if a grade has no eligible species use common or leave blank. Rare Liberty Cap is one of the eligible rare results only; Wavy Cap has an absolute 1% chance in A, taken from the rare budget. Choose uniformly within other populated grades. Persist blanks and next times. Sample every source with seeded draws, including first spawn, respawn and after reload. New field settlements share one XP-bearing action per region per six foreground minutes. Further harvests still produce specimens. One slot per category at the nursery and first voyage cove always rolls a skill-zero species. Require skill-zero opening variety even for a player who stays ashore.

## Magical rewards and progression

Liberty Cap study consumes one specimen for +2.5% outcome XP for five real minutes. Use a character-owned absolute expiry and the existing study contribution to AdvancementRewards. An active shelf or mushroom study blocks another mushroom debit; a shelf activated afterward overlaps within the same study slot. Gear, rest and study retain the 12.5% total ceiling, integer final rounding, and zero XP at a level cap. Store the mushroom expiry in `ecologyStudyUntil` and keep shelf or scroll study in `boost`. Test both orders, expiry at the boundary and reload while active/expired.

Wavy Cap study requires an active-world personal wild specimen, an actual rare fish landing, level 55, Fishing 100, eligible first Fishing mastery and a correct Circle VIII study. Consume one bound specimen through the validated first 100→105 Fishing mastery operation and save a character/world receipt atomically. No transfer, extra stat/skill allocation, vendor payout or combined-cap increase. Existing 105+ mastery makes study ineligible without debit; subsequent 110 needs the normal scroll. Ordinary Farming, Foraging and Taming remain at 100. First scroll value is 12,000g; compare normal mastery acquisition time with the field route including travel, eligibility and rarity. Duplicate UI submissions, two open sessions, stale character/world and reload must not create two grants. Keep the one-time check on the authoritative progression state as well as the discovery receipt.

## Ownership and integration contract

| Owner | Proposed interface and exact hook |
|---|---|
| Boats | `fishableWater(map,actor,target)` returns null or `{worldId,region,habitat,groundId,access,waterTile,stance,boatId}`. Record actual water and stance. Validate active hull identity, navigable water or adjacent reachable bank, permission and interior/lava/covered-water exclusions. Ground ID is independent of player, hull and exact cast tile. |
| Lessons | `hasEquippedRod(actor)` verifies durable equipped rod. `ReidLessons.record(character,event)` owns quest credit. Tamsin supplies a usable rod before the optional cast. Preserve guided saves and skip. Submit resolved cast even when empty, landed species separately. Use the same transaction ID for the two distinct event kinds. |
| Ecology | Own `SH.fish`, `fishOpen`, `fiRun`, cast/fiagain (game.js 4811, 4147, 4151, 5766). Require equipped rod and current water when opening, repeating and settling. Revalidate bound actor, world, rod, hull, target and remaining allowance before any stats, XP or debit. Keep grading, native attempts, outcome-based profession XP, legacy fish counts and native order hooks. Award fishing XP on a landed catch. Publish a landing only after a real named fish settles. |
| Ecology | Own new catalogs/rules and tests, species item routing, crop/forage settlement (game.js 5451; FarmField.resolve), population adapter (5533), XP hook (285) and mastery integration through CharacterLevels’ validated first-tier operation (473). Coordinate changes to shared files before editing. Expose `OutdoorEcology.species(id)`, `forRegion(region,category)`, `catchForGrade(context,grade,draw)`. Expose one stable illustration key per species matching its catalog ID; art owner maps reviewed artwork to the keys. |
| Guides | `FieldJournal.record(slot,event)` owns deduplication and firsthand confirmation. Envelope carries worldId, characterUid, book, species, kind, source, generation/actionId, mapSpace, region, position, siteId, plus boatId for a boat catch. Use landed at the actual water tile and seen at the actual visible live patch. Reports can precede confirmation. Never infer tiles from old fish totals. Render loops produce no awards or repeated observations. |
| Coordinator | Public map registration, build order, save envelope, shared topic/decision and eventual release record. Preserve v10 and unrelated state. No map/save registration or paid art work during planning. |

## Acceptance and evidence

1. Verify all 112 unique IDs, all table joins, every route’s nonzero accessible population, original crop/food outputs and all 32 display-name fish counts. Record proof per species with reachable entry, approach tile, water or live patch, gear/skill, region, deterministic positive-probability branch and output. For boat routes log launch, boat ID, navigated tiles, landing and a return to the same hull. The source routes above are proof specifications, not measured coordinates.
2. Exercise all 73 legacy waters and compare daily treasure-capable cast capacity, native collector ceiling and expected gold against baseline under movement, reboarding, switching and local midnight. Test 0/20/45/70 Fishing thresholds, revalidation on repeat/settlement, habitat payouts and valid incorrect SQL outcomes. Check the three-fish catch return, separate inspection commission, legacy edible-fish errands, animal offerings, six crop slots and baker settlement.
3. Play from a fresh character on foot and through the first voyage. Land different common fish in salt and lake water, see and harvest two mushrooms and two plants ashore, then return with different skill-zero island finds. Verify firsthand position and owned art key, old guide purchases, report-before-confirmation, empty cast, already-completed lesson and display-only legacy counts. Other household characters retain distinct confirmations.
4. Save fixtures cover old v10, character switch, depleted ground, occupied boat, pending attempt, study expiry and completed reward. Compare unrelated wallets, crop jobs, houses, techniques, progression, other characters and inventory before/after. Inspect the normal equip, cast, keyboard, harvest, use and guide screens at 390×720 and desktop. Record device limits. Run scope-selected tests and repeat per-source reachability on the combined world.
5. The generated scene requires a reachable cast stance and connected pool for each named site. The world-travel coverage enumerates nine sites per region plus the pier. The audits below record habitat reach, catch eligibility and the scope of native play evidence.

### Source anchors

[Regional fish, shops and food](../../src/quests.js) · [Fishing settlement and profession hooks](../../src/game.js) · [Farm and crop tables](../../src/farm.js) · [Field lives](../../src/farm_field.js) · [Baker, market and dye](../../src/interface/farm_screen.js) · [Regional geography](../../src/geography.js) · [Water](../../src/world/water_depth.js) · [World site placement](../../src/scene_b.js) · [Mastery](../../src/character_levels.js) · [XP and reward prices](../../src/advancement_rewards.js) · [Orders](../../src/advancement_orders.js) · [Profession economy study](2026-12-07-progression-profession-economy.md)

### Local implementation checkpoint

The fishing-grade comparison enumerates every habitat, reward grade and catalog selection. It preserves native treasure branches and XP eligibility. Each habitat substitution has at most the equivalent native grade cash and food value, counting marketable fish specimens. Temporary and permanent study specimens stay in the acquiring character’s bag. New trade specimens share one daily sale per species across the household’s stands.

The independent no-travel stress check estimated 325→640 XP/hour in Brackwater and 225→441 in Aldermoot before limiting new field awards. The shared allowance caps the extra field awards at ten per hour per region, with only the first new success in each window earning XP. The original six crop slots continue paying native XP. Integrated equal-time routes and live-world per-species reachability remain unverified. The generated-world ecology audit reports walking, connected boat reach, legal casting water and quota evidence for these checks.
### Browser and compatibility evidence

A Chromium fixture served the native current shell and ecology runtime from the lane, with the boat geometry and guide/rod interfaces supplied by their owning lanes. At 390×720 and 1280×800 it landed a Sand Goby by submitting the actual pier SQL task, used one of four pier attempts and displayed the named result. The generated-world audit found 73 valid legacy casting stances and a usable boat berth in all eight regions. Cinderwick retained f5-0 through f5-8 after relocating the nine markers to reachable banks beside non-lava water. The audit joined all 112 nonzero species tables to a valid generated ground or patch. It verifies geometry and stock together. A complete player journey to every ground, WebKit and physical devices remain outside this fixture.

The ten historical-save tests passed with the ecology source loaded in the current VM only. The previous-reader fixture preserved paid crops, stalls, holds and households with deep equality. Empty farm ecology ledgers are omitted and used ledgers survive normalization.
### Native Wavy Cap check

Chromium ran the native Fishing, farm goods, SQL and advancement screens at source bf0de2e0. The fixture started at level 55 and Fishing 100 with one Wavy Cap, and used a deterministic landing draw. The study refused before a rare landing and left the specimen in the bag. A Mid water SQL cast landed a Brass-scaled Wrasse and the collector paid the native 34 gold. A correct Circle VIII query then consumed the specimen and unlocked Fishing 105 once. Study deltas were 0 gold, 0 XP, 0 trained Fishing points and 0 unspent points. The serialized v10 slot contained Fishing 105, an owner/world receipt and no remaining specimen. Inventory contained no transferable study scroll. The same character was refused on a repeat attempt even with another specimen, and the existing tier-two scroll raised the cap to 110 after advancing the fixture to level 60.