# Farming, wild harvesting and animal taming

**Design plan · November 29, 2026 · Planned, not built**

**Balance review.** The numbers below are proposed first-playtest settings. The reference points already in Brasswake are a 300-gold cottage, a 650-gold personal riding horse, a 700-gold garden, a 1,500-gold permanent bless deed, and a 700-point character skill budget. Roughly 22 gold in total value from a Circle I kill is a useful comparison for a farm's working day. These are different activities and the farm can run during adventuring. [Existing gameplay rules](../02_GAMEPLAY.md)

A player spots a pale-antlered hart in Brackwater and wants to bring it home. The creature guide identifies its required food. The player can search the wetlands for that plant, hunt a creature that carries its seeds, or return to a patch their farmer planted earlier. One successful harvest gives the player a fresh sprig to offer the hart today and seeds to grow more at home.

## The farm and its three skills

A house unlocks the option to buy adjoining farmland with household gold, one tile at a time. Show the tile and its price before purchase. The farmer clears and tills the tile, plants seed, tends the crop and chooses when to harvest. The existing paid house garden keeps its daily food and regional material reward. The new plots give the player crops they choose and cultivate.

| Character skill | What the player learns by doing it | What mastery opens |
| --- | --- | --- |
| Farming | Prepare soil, sow seed and raise crops on purchased tiles. | More demanding varieties, reliable propagation and tools for tending whole rows. |
| Harvesting | Use one SQL harvest to gather both seeds and a plant sample from a mature plant, at home or in the wild. | Rarer plants and better yields from a successful harvest. |
| Animal Taming | Approach an eligible creature, offer its required food and use SQL to earn its trust. | More elusive species with higher skill and SQL Circle requirements. |

The house, plots and farm stable belong to the household in that world. Skill belongs to the character doing the work. A supporting character can make a career of all three skills, while an adventurer can leave found seeds in the shared chest and take provisions on the next trip. Fit profession gains into the existing use-based skill controls and total cap.

**Suggested pacing.** A new homeowner should be able to afford one tile and common seed on the first visit. Tended crops advance during play on any character in the household and stay harvestable when ripe. Grain favors open ground, reeds favor damp ground, and a later irrigation furrow could water two adjoining rows.

## Crop care and hired farmhands

Every planted crop needs care to reach maturity. Show the next chore on the plot so the farmer can see what is holding up growth. For example, oats need water after sowing and weeding once the shoots appear. Dusk clover could need a second watering as its buds open. A missed chore pauses the crop at that stage. Completing it resumes growth. Ripe plants wait for the player's SQL harvest, and wild plants mature in their native habitat.

A smallholder can tend every tile personally. As the farm expands, the household can **hire farmhands for a daily wage** and assign each one a set of plots. Show each worker's wage and the number of tiles they can tend before hiring. A paid hand handles watering and weeding on assigned plots while the player explores or plays another household character. The player chooses what to plant and performs the harvest, including the risk on poisonous species.

**Farm prices and care timings.** A workday is 12 minutes of active world play in this household. Pause it in SQL, menus and the background. A housing deed unlocks tiles priced at 12 gold for the first, 24 each for tiles 2–4, 48 each for 5–8, and 80 each thereafter. Count tiles across the household. Sowing uses one seed and 1 gold of growing supplies. An oat seed costs 3 gold, so the first sowing after the cottage costs 16 gold. Water on sowing and clear weeds halfway through the listed growing time. For demanding varieties (skill 45+), add a final care step at three quarters. Clover needs its second watering halfway through. Overdue care stops the stage clock. One hand costs 12 gold per shift and tends up to two designated tiles, including care due while the owner is elsewhere. Assignments cannot overlap. Manual care has no tile limit. At Farming 30, a row tool tends up to four adjacent due plots in one action. At 60, a 40-gold furrow supplies water to two adjoining tiles. The value of either upgrade is saved trips.

**Proposed wage rule.** A workday counts household play time. Show the total daily payroll and pay each hand from household gold at the start of their shift. When funds run short, show which workers are off duty. The farmer can cover those plots personally or fund another shift. Time away from the game accrues no wage bill. Tune wages and work capacity against crop sale prices so a second pair of hands can make a larger farm worthwhile.

## Farmers' market stands

Each town has a rentable farmers' market stand in its main square. A household can operate one stand in each town at the same time. Each has its own daily rent, stock and sales record. Before renting, show the town's rent, the going price for each crop and seed, and an estimate of how many units shoppers usually buy in a market day.

1. **Stock and price the stand.** Bring crops and seeds to the square. For each listing, choose the quantity and set the asking price in gold per unit. A sprig and its seeds have separate prices, and each town remembers its own listings. Stock moves out of the character's bag. Restocking keeps the asking price. Repricing applies to future sales at this stand.
2. **Let shoppers buy.** Purchases occur over the paid day while any character in the household is playing, including while the farmer is out of town. Each purchase removes the units sold from that stand and credits the household the displayed sale price per unit. An empty shelf earns nothing until restocked.
3. **Return and restock.** At the stand, show units sold, units left, gold earned, and rent paid since the last visit. The player can bring another load, withdraw unsold goods or close the stand. A pack pony gives a large harvest a practical route to market.

**Proposed rental rule.** Use the farmhand workday clock for rent and sales. Opening pays for the first day. Show the next day's rent and let the player turn renewal off. If the next day is unpaid, sales pause and the stock remains available to reclaim or sell after reopening. Time away from the game advances neither charges nor sales.

### Balancing rent and wages against actual sales

Each town has a local reference price for each crop and seed. Where a plant grows abundantly, shoppers can usually get it cheaply. Where it grows rarely and buyers want it, they will pay more. Use the species' regional availability and local demand to set that reference. For example, dusk clover from the Brackwater wetlands could fetch a premium in dry Cinderwick. The same sprig at the same asking price could therefore sell sooner in Cinderwick.

Within one town, raising an item's asking price slows its expected sales. Lowering the price helps it move faster, up to the number of local buyers. When the player edits a price, show the local going rate and an estimated sales pace at the new price. The player can compare towns before deciding where to take a rare harvest.

Use units shoppers buy over a full crop cycle to set the wage. Account for days spent growing, failed harvests, seeds kept for replanting, and local demand. A worker should be affordable from the extra goods their plots can regularly bring to market. Adding a stand in a second town makes sense when sales there can cover its own rent. Test this first with ordinary crops so the business can support itself before the player finds a rare seed.


**Market rules for the first playtest.** Charge 8 gold per stand per workday. For each good, multiply its base price by 0.75 where plentiful, 1 in an ordinary market, or 1.5 where scarce and wanted. Show the reference to the nearest quarter-gold. Players quote whole gold per unit, minimum 1. With asking price P and local reference R, the expected units bought in a day are the base demand times `max(0, min(1.25, 2 − P/R))`. Demand reaches zero at twice the local reference. Show that outcome before listing. For an ordinary market use 10 bundles of oats per day, 6 other staple samples, 3 specialist samples, 1 magical sample and 2 seeds of each species. Seeds use half a sample's base price, except oat seeds at 1 gold. Keep market references and quantities separate for seed and produce.

Spread buying opportunities through the day. Limit the town to 80 gold of farm purchases per workday across all listings and stands in that household's version of the town. A sale needs stock, a willing buyer and enough remaining budget. A good priced above 80 gold has no funded buyer. Rotate eligible listings so a shelf of oats cannot always take the first buyers. Retain fractional demand between updates. Empty shelves do not accumulate missed customers. Changing a price can affect only future buying time. Reopening, changing character or reloading preserves elapsed rent, town spending and sales already paid. These rules keep trade proportional to what the farmer can produce, transport and actually sell.

**A farm ledger for one ordinary town.** Assume timely care and replanting, 80% full, 10% usable and 10% failed oat harvests. Full yields three bundles, usable two and failure zero. One tile therefore produces 2.6 bundles per workday on average. These are steady-state operating figures with seed carried over and starting capital excluded. The farmer reserves seed before listing. The examples allow household play elsewhere during growth and sales.

| Oat farm and asking price | Expected bundles sold/day | Sales gold | Growing supplies | Rent | Wages | Net gold/day |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Two tiles, hand-tended, 4 gold | 5.2 | 20.8 | 2 | 8 | 0 | 10.8 |
| Four tiles, two assigned to a worker, 4 gold | 10 | 40 | 4 | 8 | 12 | 16 |
| Same farm, 6 gold | 5 | 30 | 4 | 8 | 12 | 6 |
| Same farm, 4 gold, all tended by the player | 10 | 40 | 4 | 8 | 0 | 28 |

Hiring and planting two extra tiles must generate more than 14 gold in additional daily sales to improve household income. At 4 gold per bundle that takes four additional whole sales. Against the two-tile example the gain averages 5.2 gold per day. The two extra tiles cost 48 gold and repay that investment in about ten paid days. A hand also buys the owner's time even when all four tiles were already productive. The 6-gold listing leaves 5.4 unsold bundles a day on average. Pay the growing cost on all four tiles even when those goods sit on the shelf.

**Failure and surplus.** At 50% full, 10% usable and 40% wrong, a four-tile farm supplies only 6.8 bundles. Under the seed rules below it also needs 1.1 replacement seeds per day on average. At ordinary prices it earns 27.2 gold and spends 4 on growing, 8 on rent, 12 on wages and 3.3 on seed, a small operating loss. Offer a standing baker's order for up to five oat bundles per household workday at 2 gold each, delivered in person with immediate payment. It gives a one-tile farmer a buyer before renting a stand makes sense. Sell merchant oat seed at 3 gold, the highest price at which even a scarce-town oat seed listing could approach a sale. This closes the easy shop-to-stand resale loop.

**When to travel.** Dusk clover with a base of 8 gold has a reference of 6 in Brackwater and 12 in a scarce market such as Cinderwick. Four sprigs carried to a new stand and listed at 12 can sell about three on the first paid day, for 36 gross and 28 after rent, before growing costs and travel time. One sprig alone earns only 4 after the same rent. Preview the likely units sold alongside price and rent. Eight stands would cost 64 gold every workday even with empty shelves. Audit the total across towns against the actual time needed to supply them.

## Seed rarity, food and magical crops

- **Common seed** gives a farmer a dependable livelihood. Harvest oats for seed to replant and grain to eat, sell, deliver to a baker or set aside for a pony.
- **Uncommon and rare seed** connects particular habitats, creatures and plants. Several species may carry the same seed. List the actual source species and let each drop reflect where and how that creature lives. Many varieties also grow wild, so a farmer can build a collection through fieldwork.
- **Ultra-rare seed** can grow into a plant worth tending for one distinctive reward. Example crops include duskflower for a permanent special clothing dye, glassbell for a single-use magical ability to reveal tracks, and silverthorn for a temporary blessing on a weapon or piece of armor. The sample provides the magical ingredient, and the seeds give the farmer a chance to grow another generation. A failed harvest can cost the farmer their last specimen.

## Wild plants and the harvest

**Proposed crop catalogue.** Gates are real skill points. The same minimum applies to sowing (Farming) and gathering (Harvesting), assessed separately. A player may harvest a wild species before learning to grow it. Times are active minutes with chores completed as soon as they come due. Prices are ordinary-market gold per sample. All names and figures in the catalogue are proposals.

| Crop | Rarity | Skill / harvest SQL | Minutes | Base gold | Source and use |
| --- | --- | --- | ---: | ---: | --- |
| Oats | Common | 0 / I | 12 | 4 | Merchant seed, Four Fords verges. Food, baker's order, pony feed. |
| Dusk clover | Uncommon | 15 / II | 18 | 8 | Brackwater banks and sluice crawlers. A sprig tames a marsh hart. |
| Hill carrot | Common | 30 / III | 18 | 6 | Haverly slopes and burrow hares. Food and hill-ram feed. |
| Ember pear | Uncommon | 45 / IV | 24 | 12 | Cinderwick terraces and ash beetles. Fruit for a cinder courser. |
| Frost barley | Uncommon | 60 / V | 24 | 14 | Highwatch clearings and snow grouse. Food for a snow elk. |
| Silverthorn | Rare | 75 / VI | 36 | 24 | Kell margins and cave moths. Hazardous. Resin blesses one weapon or armor piece. |
| Duskflower | Ultra-rare | 85 / VII | 48 | 36 | Shaded Brackwater pools and reed moths. Permanent violet clothing dye. |
| Glassbell | Ultra-rare | 95 / VIII | 48 | 40 | Highwatch sheltered ledges and frost wisps. Hazardous. Tracking magic or food for a glasshorn. |

For renewal, each successful harvest pays one planting seed and at least one sample. Full common/uncommon harvests have a 25% chance of one extra seed, rare 10%, ultra-rare 5%. Oat yields are defined in the ledger. Other common/uncommon crops give two samples on a full answer and one on usable. Rare and ultra-rare crops give one on either success. At the ledger's answer mix the expected seed return per planting is 1.10 for staples, 0.98 for rare and 0.94 for ultra-rare. At the last rate ten planted seeds average 9.4 returned for the next planting. This supports a skilled grower while keeping exploration valuable. Recheck these rates at high player accuracy, including income from selling surplus seed.

Give each region six wild patches in reachable habitat. When a patch is consumed, refill that slot at a different suitable tile after six active minutes. Use 65% common, 27% uncommon, 7% rare and 1% ultra-rare. Give every region a common forage crop and return the weight of absent rarities to that common pool. Roll and save the identity once. An unpicked plant persists. On designated seed carriers, roll once per defeated individual, with proposed chances of 20%, 10%, 4% and 2% for their assigned seed band. Without a guarantee, a 2% drop averages 50 eligible encounters and roughly one player in eight still has none after 100. For each ultra-rare seed, guarantee it on the 50th eligible defeat since the household last received that carrier drop. This puts the theoretical mean near 32 defeats and bounds the worst case at 50. Record known carriers in both books. Tilling, character swaps and reloading grant no new rolls.

Wild plants appear at random suitable locations within their native regions. Common plants should turn up on an ordinary outing. Rare plants reward learning the habitat and recognizing their silhouettes. A discovered patch stays in place so the player can return with their farmer. After a harvest succeeds or fails, a future patch can appear elsewhere in suitable terrain.

Approach a mature wild or cultivated plant to see its name, Harvesting Circle and a single **Harvest** action. Choosing Harvest opens the plant's SQL challenge. Resolve the submitted answer once using the familiar battle feedback.

- **Success.** Award seeds and a sample of that species together, then remove the plant. For dusk clover the sample is a fresh sprig. Strong answers may improve the yield.
- **Failure.** Remove the plant and award nothing. This applies to every species. The purchased farm tile remains available for replanting.
- **Poison.** A failed harvest of certain rare species can also poison the harvester. Poison can kill the character through the game's normal death rules. Show this risk beside Harvest and in the plant's atlas entry. The chance and severity are balance decisions.

Use the existing battle answer power. Exactly 100% is full, 70% to below 100% is usable, and below 70% fails. Resolve on submission. Backing out before submitting leaves the same plant and question. Offer free practice at the appropriate dojo. Keep revealed solutions in practice. There is no extra random fumble on a correct harvest. For a failed silverthorn harvest, propose a 25% chance of 18 HP poison damage. For glassbell, use 35% and 30 HP. Apply one immediate hit through normal HP and death handling and tell the player the odds and damage before Harvest. At 30 HP or less and a 10% failure rate, a glassbell attempt carries a 3.5% chance of death. At full starter health one such hit is survivable. Resolve removal, damage and rewards once, including across death and reload.

**Magical sample use.** A duskflower dyes one garment permanently in its species color. A glassbell sample funds one 90-active-second reveal of nearby creature tracks, or one glasshorn offering. Silverthorn protects one designated piece for one death or 12 active minutes, whichever comes first. Consume the sample on application. Allow one plant-protected item per character. A permanent blessing takes precedence and cannot be overwritten. Show the expiry before use. This gives expeditions an economic use for resin while preserving the 1,500-gold permanent deed.

## Taming and new wildlife

Each tameable species has a rarity, common range, minimum Animal Taming skill, taming SQL Circle and exact required food. Show the requirements on inspection. Check skill, food and a free stall before spending the offering. An eligible player offers the food and answers an encounter query. SQL answer quality affects trust gained, following the battle system. A poor approach can make the animal retreat, giving the player a reason to track it again. Keep routine stable care quick.

Build the new animals, seed-carrying creatures and plants together. Give each animal a recognizable portrait and field silhouette, habitat, behavior and reason to seek it. The examples below illustrate progression. Names, regions and Circles are provisional.

| Encounter | Preparation and reward |
| --- | --- |
| Wild pack pony | Grow oats and attempt a Circle I tame. A pack pony could carry a larger harvest to market. |
| Brackwater marsh hart | Find dusk clover on a wet bank or plant seed carried by a sluice crawler. Bring a fresh sprig and attempt a Circle III tame. A bonded hart could turn its head toward rare wetland plants. |
| Exceptional mount | Learn its range, raise Animal Taming, cultivate the magical fruit it accepts and complete its higher-Circle encounter. Give it a distinctive appearance and a field ability worth the preparation. |

For the hart, an encounter could ask the player to query sightings from two pools and identify the food the animal ate at both. Use the same distinctive pale antlers in the guide, in the reeds and at the stable. Recognizing it on the next outing is part of the reward.

**Trust and food.** Propose one food unit per encounter, spent on the first submitted query after checking the free stall, skill and food. Start trust at zero. Full power adds 2 trust, usable adds 1, failure ends the encounter and the animal retreats for two active minutes. Submit at most three distinct prompts per encounter. Reaching the target moves the animal to its reserved stall. Otherwise it returns to the wild, trust resets and another attempt needs fresh food. Canceling before the first submission costs nothing. Real skill grants access to the species and SQL determines the result.

| Species | Real Taming / SQL | Required food | Trust | Reason to keep it |
| --- | --- | --- | ---: | --- |
| Pack pony, Four Fords | 0 / I | Oats | 2 | Modest riding pace (1.2× unmounted running), carries 12 extra units of produce or seed. The 650-gold town horse remains the faster early ride. |
| Marsh hart, Brackwater | 30 / III | Dusk clover | 3 | Turns toward a wild wetland plant within 8 tiles. |
| Hill ram, Haverly | 45 / IV | Hill carrot | 3 | Carries 20 farm goods per trip. |
| Cinder courser, Cinderwick | 60 / V | Ember pear | 4 | Distinctive regional mount with the town horse's riding pace. |
| Snow elk, Highwatch | 75 / VI | Frost barley | 4 | Points toward eligible wild tracks within 12 tiles. |
| Glasshorn, Highwatch | 95 / VIII | Glassbell | 5 | Its luminous tracks and silhouette mark a master tame. |

Place at least one common pony on a reachable regional circuit, using the same held individual until tamed or replaced. For rarer species, propose one saved sighting per native region on a 12-minute circuit, drawing from that region's encounter table. Start the hart at 25% per draw and the glasshorn at 10%. Guarantee their own sighting by the sixth and twelfth eligible draw respectively. Show habitat clues in the creature guide. At the 80/10/10 answer mix, an unassisted pony succeeds about 89% of the time and a glasshorn about 70% (three non-failing answers with at least two full). These are encounter odds after finding the animal and bringing its food.

## Character progression and training access

Start all three skills at zero on existing characters and offer the same start to a new supporting farmer. Keep Raise/Lower/Locked, existing boosts, the 700 total and normal 100 individual caps. Three Grandmaster skills use 300 of the 700 points. Use the existing gain curve with activity difficulty equal to its skill gate + 8, capped at 100. Apply the normal STR/DEX affinity to Farming (STR primary), DEX/INT to Harvesting and INT/DEX to Taming. Use the action's actual Circle to practice SQL and keep SQL readiness advisory.

| Skill | One eligible gain | What pays none |
| --- | --- | --- |
| Farming | Once when a personally tended crop reaches maturity, quality 1 to the character who completed the last manual required chore. Credit once per tile and crop. | Empty tilling, repeated watering, automated chores and the passage of time alone. A crop tended entirely by staff earns no Farming gain. |
| Harvesting | One gain per successful submitted harvest, at its battle answer quality and crop difficulty. | Failed harvest, preview, sale and inventory transfer. |
| Animal Taming | One gain per useful trust-building response at its answer quality, once per individual encounter step. | Inspecting, releasing, failed submissions or replaying the same step on the same individual. Release returns the animal to the wild population and gives it no instant re-tame spawn. |

Use eight practice bands with gates 0, 15, 30, 45, 60, 75, 85 and 95 and the corresponding SQL Circles I–VIII. Each regional nursery offers practice for Farming and Harvesting, and the town stable offers handling work for Taming. The worker may choose any unlocked band, with two distinct paid-in-kind practice jobs per skill per household workday (the venue supplies its own seed or feed). A job gives one normal gain on successful personal work and returns its materials to the venue. Farming jobs complete a real due care stage on a nursery plot, Harvesting jobs use a mature practice plant, and Taming jobs use distinct trust exercises on the venue's animals. Apply the band limit across towns. These jobs let beginners try the profession before homeownership and bridge gaps when the next wild species is rare. Once a character is 25 points above a crop, creature or job's activity difficulty, it stops training that profession but retains its other outcomes. Use independent practice prompts and the existing hint/show training reductions. Personal care on a row can finish several real crops, with one eligible gain per crop and no duplicated credit to helpers.

**Theoretical gain audit.** Using the existing gain formula, proposed bands and stochastic rounding to tenths, 2,000 modeled characters starting at zero averaged the following counts of full-quality eligible uses. Each selected the highest accessible band, had space under 700, and used no boosts. Counts apply separately to each profession.

| Target skill | 15 | 30 | 45 | 60 | 75 | 85 | 95 | 100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cumulative useful actions | 5 | 9 | 16 | 27 | 55 | 108 | 323 | 471 |

At four such gains per 12-minute workday, skill 30 takes about 27 active minutes and 100 about 24 active hours for that skill. Practice jobs alone at two per day would take about 47 active hours to reach 100. These are rate conversions, not observed session lengths. Misses, sparse wildlife, travel, learning SQL and cap settings will change them. Keep the hart at 30 and all routine business available early. Gate the collector's glasshorn at 95. Watch the supply of useful actions from 75 onward before adjusting the shared curve.

## Two purchasable field books

Each book opens to a grid of **portraits with names**. Tapping an entry opens its picture and name, then a world map with its common range highlighted and the regions named in text. Keep the facts underneath as short bullets. Highlight areas broad enough that the player still gets to search the habitat. These overlays provide information and fit alongside existing map exploration and travel purchases.

Price the Herbalist's Atlas at 40 gold and the Field Guide to Creatures at 60 gold, once per household in its own world, at town booksellers. Field inspection always shows the local specimen's required skill, SQL Circle and poison or food requirement. Books buy planning information and the range overlay. The game's paid map surveys retain their travel function.

**Field Guide to Creatures — example entry**

*Marsh hart · map highlights the Brackwater wetlands*

- Rarity — Rare
- Animal Taming skill — 30
- Taming SQL — Circle III
- Required food — Fresh dusk clover sprig
- Creatures carrying its seed — Sluice crawler

**Herbalist's Atlas — example entry**

*Dusk clover · map highlights wet banks in Brackwater*

- Rarity — Uncommon
- Habitat clue — Pale flowers where the reeds thin out
- Farm care — Water after sowing and again when buds open
- Harvesting SQL — Circle II
- Harvest yield — Dusk clover seeds and a fresh sprig
- Seed carriers — Sluice crawler
- Used to tame — Marsh hart

The creature guide gives the food and its seed sources even if it is the only book owned. With both books, tapping the food opens its plant entry. Back returns to the same creature. The creature guide records species successfully tamed in this household, including animals later released.

## The expandable farm stable

- Buy the stable building for **90 gold with one stall included**. Each additional stall costs **60 gold**, with no fixed stall limit. A two-tile farm earning 10.8 gold per workday covers the stable in about nine days or one more stall in six. A player can also finance it by adventuring. The stable is a household asset. One household animal can accompany one active rider at a time. Return or transfer its cargo before releasing it.
- Show a count such as **2 of 3 stalls occupied**, an animal portrait and name for each occupied stall, and available space. Each tame takes one stall. Riding an animal reserves its stall until it comes home.
- Selecting an animal offers inspection, riding for eligible mounts, and **Release**. Name the individual in the confirmation, for example “Release Fern, your marsh hart, into the wild?” Confirming removes Fern and immediately frees one stall. Canceling keeps her. Her species remains recorded in the guide.
- When full, allow inspection of a wild creature and explain that another stall is needed before the player offers food. Support large collections with a browsable roster. Keep the existing character-owned town horse available under its current ownership and riding rules.

## Suggested build order and player checks

| Stage | A complete experience to try |
| --- | --- |
| 1. First harvest | Buy a tile, till it, sow and water oats, then leave the shoots unweeded and see their growth pause. Weed the plot, let the oats ripen and harvest through SQL. Sell or share the grain. |
| First hired hand | Assign the oat row to a paid farmhand and go looking for a pony. Return to see the chores completed. Switch characters and reload during the paid day to check the wage was charged once. Let funds run short on the next shift and finish a waiting chore by hand. |
| First market day | Rent a stand, list oats and spare seeds at separate prices, and leave town. Return after a shelf sells out, reconcile sales with household gold, and restock it. In a second town where oats are scarcer, compare the going rate. Raise the oat price at that stand and check that expected sales slow there while the first stand's price and the seed listing stay the same. Switch characters and reload to verify prices persist and each sale and rent charge is counted once. Let the second lease lapse and reclaim its stock while the first stand keeps trading. |
| 2. First tame | Buy the one-stall stable, reserve oats, find a pony, complete the SQL tame and ride it home. Buy a second stall, fill it, release one animal and verify the freed space and retained discovery. |
| 3. First field expedition | Buy the books, select the hart, follow its food entry and find a clover patch within the highlighted range. Harvest the clover once, use the sprig to tame the hart and bring its seeds home. Follow the crawler route for another seed, grow clover at home and return for the hart. |
| 4. Long-term profession | Expand the farm and stable, add regional animals and seed sources, and grow an ultra-rare specimen. Use the sample for its dye, magical ability or equipment blessing, then plant its seeds. Fail a harvest on a hazardous rare species and verify that poison can cause death. |

When implementation is separately authorized, check success and failure on both wild and farm plants. Verify that reloading after either outcome preserves the removal and the correct inventory, including after a fatal poisoning. Check that crops, stalls and discoveries persist per household, that worlds stay independent, and that older houses, gardens and horses carry forward. Review the map highlights, short entries and stable roster on phone and desktop.

## Review verdict and build order

1. **Prove the first hour.** Deliver two tiles, oats, real care stages, one town stand, the baker and one farmhand. A one-tile household can pay 16 gold after buying a cottage, get its first crop in 12 active minutes plus care delays, and sell through the baker without paying rent. The second tile opens a viable stand. Measure actual time spent answering SQL and walking, in addition to the workday clock.
2. **Complete one collection story.** Add both books, dusk clover, its carrier, pony and hart, plus the stable and its release flow. Walk one farmer from zero to the hart's requirements. Verify a household can fund it with either farm income or adventuring. Bring a second character into the same world and verify shared assets and individual skill gains.
3. **Test the business across regions.** Run two-, four- and eight-tile households for at least ten workdays after startup, at both answer mixes in the ledger. Include a scarce-town import, seed sales, early stockouts, excess stock, an unpaid lease and one worker missing a shift. Track gold actually received, every cash expense, leftover stock and minutes of personal labor separately. At the ordinary reference price, the target four-tile staffed farm clears 12–20 gold per day once established. If wages fail the ordinary-crop case, tune them or worker coverage before raising magical crop prices.
4. **Expand the roster and verify mastery.** Add remaining regions, practice bands, special appearances, utilities and poisonous specimens once the first two loops work. Test a high-skill farmer with near-perfect SQL selling across all eight towns. Check the largest sustained household income against adventuring and the time to buy major upgrades. Measure attempts per new species, time to the first safe recovery after losing a rare seed, and eligible gains per hour at 75, 85 and 95. If late skill gain is starved, add accessible on-tier work before changing everyone's progression.

Future implementation needs a household farm record for plots, crop stages, workers and shifts, town stock and prices, clocks, sighting counters, books and stable occupants. Keep personal proficiency and the purchased town horse with the character. Existing worlds start with empty new records. Save each harvest, tame, sale, release or payroll deduction as one transaction. Verify export/import, character switching, death and mid-shift reload cannot duplicate a plant, payment or animal. For a blocked house footprint, provide a farm entrance into a growable parcel tied to that house so plot and stall purchases never overwrite roads or neighboring buildings.

The proposed values are ready for a paper playthrough or prototype. The largest uncertainties are a human player's answer mix, the time spent hauling and doing manual chores, and how much scarce stock eight markets can absorb. A natural session is needed to establish all three.
