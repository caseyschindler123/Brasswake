# Farming, wild harvesting and animal taming

**Design plan · November 29, 2026 · Planned, not built**

A player spots a pale-antlered hart in Brackwater and wants to bring it home. The creature guide identifies its required food. The player can search the wetlands for that plant, hunt a creature that carries its seeds, or return to a patch their farmer planted earlier. Finding one wild plant presents a choice. Take the food and try for the hart today, or collect seed and grow enough for several outings.

## The farm and its three skills

A house unlocks the option to buy adjoining farmland with household gold, one tile at a time. Show the tile and its price before purchase. The farmer clears and tills the tile, plants seed, tends the crop and chooses when to harvest. The existing paid house garden keeps its daily food and regional material reward. The new plots give the player crops they choose and cultivate.

| Character skill | What the player learns by doing it | What mastery opens |
| --- | --- | --- |
| Farming | Prepare soil, sow seed and raise crops on purchased tiles. | More demanding varieties, reliable propagation and tools for tending whole rows. |
| Harvesting | Use SQL to gather produce or collect seed from a mature plant, at home or in the wild. | Rarer plants and better yields from a successful harvest. |
| Animal Taming | Approach an eligible creature, offer its required food and use SQL to earn its trust. | More elusive species with higher skill and SQL Circle requirements. |

The house, plots and farm stable belong to the household in that world. Skill belongs to the character doing the work. A supporting character can make a career of all three skills, while an adventurer can leave found seeds in the shared chest and take provisions on the next trip. Fit profession gains into the existing use-based skill controls and total cap.

**Suggested pacing.** A new homeowner should be able to afford one tile and common seed on the first visit. Crops advance during play on any character in the household and stay harvestable when ripe. Tile choice should matter as the farm grows. Grain favors open ground, reeds favor damp ground, and a later irrigation furrow could water two adjoining rows. Row tools should let a skilled farmer spend more time deciding what to grow and less time repeating individual taps.

## Seed rarity, food and magical crops

- **Common seed** gives a farmer a dependable livelihood. Buy oats, grow them, then choose between eating the crop, selling it, filling a baker's order, saving seed or setting aside feed for a pony.
- **Uncommon and rare seed** connects particular habitats, creatures and plants. Several species may carry the same seed. List the actual source species and let each drop reflect where and how that creature lives. Many varieties also grow wild, so a farmer can build a collection through fieldwork.
- **Ultra-rare seed** can grow into a plant worth tending for one distinctive reward. Example crops include duskflower for a permanent special clothing dye, glassbell for a single-use magical ability to reveal tracks, and silverthorn for a temporary blessing on a weapon or piece of armor. Saving seed postpones that reward and gives the farmer a chance to grow another generation. Tune propagation so that finding the first specimen and becoming skilled enough to sustain it both matter.

## Wild plants and the harvest

Wild plants appear at random suitable locations within their native regions. Common plants should turn up on an ordinary outing. Rare plants reward learning the habitat and recognizing their silhouettes. A discovered patch stays in place so the player can return with their farmer. After collection, a future patch can appear elsewhere in suitable terrain.

Inspect a mature plant to see its identity, Harvesting requirement and available harvests. For a species such as dusk clover, choose **Gather sprig** for usable food or **Collect seed** to propagate it. The SQL challenge uses the plant's Harvesting Circle and the familiar battle query and answer-feedback flow. A stronger answer can yield more usable material. A missed answer should leave an opportunity to try again. **Successful seed collection removes the plant** and awards the seed once. On the farm the purchased tile remains available for replanting. Whether a food harvest allows regrowth can vary by crop and should be visible before picking.

## Taming and new wildlife

Each tameable species has a rarity, common range, minimum Animal Taming skill, taming SQL Circle and exact required food. Show the requirements on inspection. Check skill, food and a free stall before spending the offering. An eligible player offers the food and answers an encounter query. SQL answer quality affects trust gained, following the battle system. A poor approach can make the animal retreat, giving the player a reason to track it again. Keep routine stable care quick.

Build the new animals, seed-carrying creatures and plants together. Give each animal a recognizable portrait and field silhouette, habitat, behavior and reason to seek it. The examples below illustrate progression. Names, regions and Circles are provisional.

| Encounter | Preparation and reward |
| --- | --- |
| Wild pack pony | Grow oats and attempt a Circle I tame. A pack pony could carry a larger harvest to market. |
| Brackwater marsh hart | Find dusk clover on a wet bank or plant seed carried by a sluice crawler. Bring a fresh sprig and attempt a Circle III tame. A bonded hart could turn its head toward rare wetland plants. |
| Exceptional mount | Learn its range, raise Animal Taming, cultivate the magical fruit it accepts and complete its higher-Circle encounter. Give it a distinctive appearance and a field ability worth the preparation. |

For the hart, an encounter could ask the player to query sightings from two pools and identify the food the animal ate at both. Use the same distinctive pale antlers in the guide, in the reeds and at the stable. Recognizing it on the next outing is part of the reward.

## Two purchasable field books

Each book opens to a grid of **portraits with names**. Tapping an entry opens its picture and name, then a world map with its common range highlighted and the regions named in text. Keep the facts underneath as short bullets. Highlight areas broad enough that the player still gets to search the habitat. These overlays provide information and fit alongside existing map exploration and travel purchases.

**Field Guide to Creatures — example entry**

*Marsh hart · map highlights the Brackwater wetlands*

- Rarity — Rare
- Animal Taming skill — Practiced (threshold to tune)
- Taming SQL — Circle III
- Required food — Fresh dusk clover sprig
- Creatures carrying its seed — Sluice crawler

**Herbalist's Atlas — example entry**

*Dusk clover · map highlights wet banks in Brackwater*

- Rarity — Uncommon
- Habitat clue — Pale flowers where the reeds thin out
- Harvesting SQL — Circle II
- Harvest choices — Fresh sprig or viable seed
- Seed carriers — Sluice crawler
- Used to tame — Marsh hart

The creature guide gives the food and its seed sources even if it is the only book owned. With both books, tapping the food opens its plant entry. Back returns to the same creature. The creature guide records species successfully tamed in this household, including animals later released.

## The expandable farm stable

- Buy the stable building with **one stall included**. Buy additional stalls individually, with **no fixed stall limit**. A flat gold price per extra stall is the starting proposal. Set both prices against earnings from actual harvests.
- Show a count such as **2 of 3 stalls occupied**, an animal portrait and name for each occupied stall, and available space. Each tame takes one stall. Riding an animal reserves its stall until it comes home.
- Selecting an animal offers inspection, riding for eligible mounts, and **Release**. Name the individual in the confirmation, for example “Release Fern, your marsh hart, into the wild?” Confirming removes Fern and immediately frees one stall. Canceling keeps her. Her species remains recorded in the guide.
- When full, allow inspection of a wild creature and explain that another stall is needed before the player offers food. Support large collections with a browsable roster. Keep the existing character-owned town horse available under its current ownership and riding rules.

## Suggested build order and player checks

| Stage | A complete experience to try |
| --- | --- |
| 1. First harvest | Buy a tile at an owned house, till it, grow oats, switch characters while they mature, harvest through SQL and sell or share the crop. |
| 2. First tame | Buy the one-stall stable, reserve oats, find a pony, complete the SQL tame and ride it home. Buy a second stall, fill it, release one animal and verify the freed space and retained discovery. |
| 3. First field expedition | Buy the books, select the hart, follow its food entry and find a clover patch within the highlighted range. Try gathering a sprig and collecting seed on separate plants. Follow the crawler route for another seed, grow clover at home and return for the hart. |
| 4. Long-term profession | Expand the farm and stable, add regional animals and seed sources, and grow an ultra-rare specimen. Play through the choice between propagation and its dye, magical ability or equipment blessing. |

When implementation is separately authorized, check that returning to a save preserves crops, collected patches, stalls and discoveries once per household, that worlds stay independent, and that older houses, gardens and horses carry forward. Review the map highlights, short entries and stable roster on phone and desktop.

**Balance decisions for playtesting.** Set tile, book, stable and stall prices alongside crop sale prices and order payouts. Tune growth time, wild spawn and seed-drop frequency, skill thresholds, SQL Circles, food consumption on a failed approach and magical-effect duration. Start with the pony and hart so these numbers can be judged against two full outings before expanding the roster.
