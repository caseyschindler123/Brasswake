# Rewards, prices and trade

[Menus and vendors guide](../guides/menus.md) · Start with the existing example before extending this system.

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#trade-and-rewards) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Credit only the actor or household that earned the payment. Recheck the offer when confirming so stale quotes cannot turn a moved item into gold. See [professions](professions.md) for wages and [inventory](inventory.md#bank) for deposits.

**Code**  [creature_loot.js](../../src/combat/creature_loot.js) · [advancement_rewards.js](../../src/advancement_rewards.js) · [menu_market_host.js](../../src/interface/menu_market_host.js) · [menu_trade.js](../../src/interface/menu_trade.js) · [game.js](../../src/game.js)

**Checks**  [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [livelihood.test.cjs](../../qa/rules/livelihood.test.cjs)

## 7. Rewards (the faucets)

Named dungeon keepsakes roll at one in 500 eligible ordinary kills. Deep-boss weapons, armor and trophies retain their independent rolls. Ordinary gear can still carry early enchantments, with fewer items receiving the Rare grade over a full campaign.

- **Hostile creatures.** Ordinary hostiles roll independently for gold at 65% and gear at 12% on the surface or 20% in a dungeon. Equipment is 40% weapons and 60% armor, shields, headwear, gloves, footwear or cloaks. The base purse follows the creature’s Circle. Circles I and II add two gold to the original base. Dungeon gold is 40% higher. On live player hunts an ordinary Tome Golem doubles the rolled gold. An unaided direct spell or first fresh rear ambush that takes at least half a full-health opponent’s HP in the opening hit yields 40% more gold against ordinary rank 60+ hostiles. Armor burden must be at most .22 on commitment and impact. Empty pockets, tutorial creatures, wildlife, protected variants and NPC hunts do not qualify. A failed gold roll remains empty. This does not raise XP, gear or scroll chances. Elites, seal bearers and keepers have a guaranteed double purse and a 50% gear roll. Passive wildlife keeps its natural drops if provoked. Corpse collection pays each component once.
- **Steal:** (12 × circle + 8) purse gold and double materials; selecting an identified prize gives that item at half gold and −15 effective skill. Rewards are limited to one successful lift per living creature.
- **Elites:** a sigil, plus 1.5% bless deed and 6% Scroll of Study. Combat page rewards are removed; rare Techniques follow the [monastery drop rules](../story/dojos.md).
- **Lair leader**, once per day per character: +40 × Circle gold, a rare-or-better item, a chance at a rune, and a 20% chance of a Scroll of Study.
- **Competition marks.** An official victory advances the entrant’s pilgrimage. Watching a match or practicing does not award marks.
- **Advancement drops.** Eligible elite, lieutenant and story keeper kills can produce a separate advancement roll. Retraining Scrolls start in Circle III, Combined Skill-Cap Tomes in V, usable Power Scrolls in VII and Level-Cap Tomes in VIII. Finite profession orders and monastery purchases also supply advancement items. A Scroll of Study gives a temporary XP bonus.
- **Dungeon vault chest.** A full deep hunt pays 260 gold, Circle VIII rare-or-better gear and the existing material, sigil, scroll and dye rolls. A first successful hunt records the deep boss on the trophy shelf. Named rares retain regional pity. Hidden caches pay 10 × region Circle + 8 gold, two materials and an uncommon-or-better item.
- **Exercises (contracts):** 84 in all, 9–12 per circle.
  - First completion **per world household**: (15 × circle + 10) gold × 1.2 if clean (−0.25 with hint 2, ×0.25 at hint 3), 1 material, 30% item.
  - Repeats teach but pay nothing.
- **Daily drills:** five per day at (8 × circle + 6) gold each, plus a chest for all five.
- **Bounties:** 33.
- **Errands:** hunt, find, deliver and bring, for country folk. Ysolde offers a 10-gold note delivery on quiet dates when the nearby beginner route has no scheduled delivery or discovery errand. It is available after the guided introduction, below Fishing 20, before buying a boat.
- **Rumors:** one per tavern after 5 exercises, leading to a named rare and a rare crafting pattern.

- **Rivals:** one per region, who duels you or steals from you.
- **Luck:** gear luck + 3 per streak step, up to 10 steps.
- **Legacy gifts.** An existing character can retain gift flags in `S.tw`. The [game adapter](../../src/game.js) still reads them. The earlier Lost Ledger gold schedule is historical.

- **Reward feedback:** earned gold uses the existing gold-pile icon and actual credited `+amount gold`, including bonuses/rounding, in result panels and positive-gain notifications. Transfers and body recovery retain their own descriptions. Repeated unpaid exercises show no new payout.

## Buying and selling

**Personal payments.** The Provisioner offers the next backpack in Buy. The Trail Backpack costs 150 gold, Expedition 750 and Wayfarer 3,000. Each purchase upgrades the same character’s Bag permanently. The full-speed limits are 80 lb plus 0.5, 1 or 1.5 lb per point of current character Strength, capped at 100 Strength. The stop threshold stays 40 lb above that limit. Compare capacity and cost at the counter. Payment and the new tier save together. Using the [forge sample](#forge-affordability), the three prices correspond to roughly 22 Circle I wins, 52 Circle IV wins and 118 Circle VIII wins respectively. The first two prices match the non-fishing kit upgrade steps.

Backpacks, profession kit upgrades, skill tomes, stable mounts and boats show a purse-first split. Individual gear, secondhand goods, book pages, stone furnishings and fishing supplies also use this split from 100 gold. Review the purse balance, bank balance and each deduction. A changed split requires review. Deposited gold is available even when all bank item positions are full. Farm money and other characters’ balances stay separate. Skiff rentals have ended. Existing charters can still settle.

Choose purse or bank at the sale review. Check projected Bag weight after removing the goods and before taking gold. This also applies to charter proceeds, the secondhand exchange, fish counter and direct sales from a hold. Only the player's net proceeds can be deposited. Dealer budgets, catcher shares and consignment claims settle in the same transaction. See the [settlement checks](../../qa/rules/counter-settlement.test.cjs) and [town journey](../../qa/journey/town-trade.cjs).

**Town trade.** The [town catalog](../../src/economy/town_trade.js) selects stock by role, town and local calendar day. Check the contact’s identity, reach and opening hours again at settlement. Ordinary goods use the purse. The basket checks space after spending the coins, at 8 g each. Farm stands, crop payments and replacement seeds use household gold. The Map Seller and Cartographer share ownership. The Printer shows unlocked lesson notes. The Dye Merchant previews clothing on the character or shows a weapon glow swatch. Applying the color consumes one owned vial.

| Public town | Regional weapon or jerkin | Featured weapon or coat | Jewel | Daily pack |
| --- | ---: | ---: | ---: | ---: |
| Tallyport | 40 | 70 | 55 | 10 |
| Brackwater | 75 | 135 | 95 | 14 |
| Haverly | 110 | 200 | 140 | 20 |
| Four Fords | 150 | 270 | 195 | 25 |
| Cinderwick | 210 | 380 | 270 | 29 |
| Kell | 275 | 495 | 360 | 33 |
| Highwatch | 345 | 620 | 455 | 38 |
| Aldermoot | 435 | 785 | 575 | 43 |

- **Permanent stock.** Every forge keeps four 20-gold weapons and basic armor from 8 gold. Public towns also carry regional gear. Blackwake uses basic gear only. Public jewelers offer rings and amulets for gold, skill gain or luck. Featured jewelry has a second bonus and costs twice the regular price.
- **Daily limits.** The local calendar date determines the day number, counting 1 January 1970 as day one. The four-day sequence pairs sword, fencing, bow and magic weapons with a coat, kite shield, travelling cloak and scholar’s robe. Each character can buy one of each featured weapon, armor piece and jewel per town per day. The same rule applies to the provision pack of two dark breads and an apple and the Hint Key shared by Bookseller, Hermit and Tinker. A second counter or a return to a previous date uses the same record. Sleep leaves the rotation unchanged.
- **Regional supplies.** Multiply base food prices by 1 + 0.45 × (Circle − 1) and round half up. The Wayfarer charges 8 × Circle for a potion and 3 × Circle for a ration. The ordinary town and countryside prices below apply to local remedies, keys and materials.
- **Resale.** Appraise earned gear at three times the sum of stats plus 4, 12, 35, 90 or 250 by rarity. For retail gear use the lower of appraisal and 75% of the actual purchase price rounded down. Carry that cost through upgrades. Free grants pay nothing. Keep equipped items, protected starters and uniques out of quick sales.
- **Buyers.** Stallkeepers and Provisioners accept mixed eligible goods. The Weaponsmith buys unworn weapons and the Armorer buys unworn protection. All four share the existing local buyer account. Hides start at 3 gold and known spare ability scrolls pay 20 × Circle. Review the goods and total before selling. Preserve charter shares, seasonal quotes, travelling trader rules and private fences.

Vendor receipts contribute to spendable gold when the sale occurs. Equipped and unsold items stay in inventory.

- At retail counters, show Buy, Sell and Services in that order where available. With only one section, open it directly. Buy uses a basket for supplies and an individual offer for gear and other purchases that require inspection. For multiple units of one supply, show the quantity in the basket summary and receipt. The Armorer, Weaponsmith and travelling Wayfarer use the shared Sell basket and sale review. The Wayfarer keeps a separate buyer account and can accept stolen gear. Rural buyers retain their whole-lot hide quotes and the Fishmonger opens the catch picker from Sell. The harbour lesson highlights the actual glove stock in Buy, then the individual offer and the matching Bag item. The single gift covers at least the current price, with a ten-gold minimum. See the [retail template](../guides/menus.md).
- At the household market a single eligible crop uses the same row as a longer list. Change quantities or select several eligible rows, review the total and settle once. Show the relevant purse or household balance and keep daily limits visible. A sale of five eligible oat bundles at two gold each credits ten household gold.

- Always pair a coin illustration with its numeric value. The five positive ranges are 1, 2–9, 10–39, 40–99 and 100 or more. A different pile size never changes a price.

### Secondhand counters

**Stock filters.** Open Buy at a participating specialist. **All** includes normal inventory and purchases from players and travelers. **Shop Stock** shows the regular catalogue. **Traded Goods** shows only the original items other sellers delivered or listed. A plain scroll and an exceptional weapon follow the same rule. Open the item for its seller and time remaining. Return from review to keep the selected filter. A new visit opens All. Finish or clear a basket before hiding its contents. Filters never add stock, alter prices or change settlement.

**Skill tomes.** Each public Bookseller keeps all seven [skill tomes](inventory.md) in Shop Stock alongside researched pages. The price is 500 carried gold per tome once the matching skill reaches 45. Check the best of Stealth, Hiding, Snooping and Stealing for Thievery. Preview a gray book to see the requirement or previous ownership. A purchase binds one blessed copy to that character. A failed save restores the purse and the prior books. Advancement items and the monastery page counter remain separate.

Every public town has four independent positions. One serial follows a listing everywhere it appears. Open **Buy** to review another seller’s offer and **Sell** to review immediate payment, list an item, withdraw it or collect the proceeds. The [registered merchant review](../guides/menus.md) retains the active counter and shows the terms for one item. A listing is never a new copy of the ordinary catalog. Regional stock also includes permanent sword, axe and mace choices at the same regional weapon price.

| Position | Specialist | Shared access |
| --- | --- | --- |
| Weapon | Weaponsmith, including staves | Fletcher for bows |
| Armor | Armorer, including off-hands | Clothier for cloth and leather |
| Scroll | Bookseller for unused studies, prepared scrolls, pages, techniques and advancement items | Monastery page counter for techniques and advancement |
| Collectible | Jeweler | Documented physical dungeon keepsakes and trophies only |

**Custody.** One original must leave the seller’s bag. A traveler carries proof from its own monster kill through the normal route and sale stop. A successful dealer payment replaces that item's ordinary appraisal. Inspections, visits, rests, poker and leisure stops generate nothing. Stolen items cannot enter the exchange. The existing Wayfarer fence remains separate. Exclude worn or shortcut-bound items, protected starters, quest goods, insured or blessed equipment, charter units, personal awards and partly used charges. Returning a found item to storage preserves its identity. A purchased find gives no personal discovery credit.

**Hunting flow.** Only a completed monster kill can create that hunt's loot. The hunter must still carry an eligible original to a matching dealer and visit a bank to deposit coins. A human victory, cancelled claim, town fishing stop or foraging break creates no supply. Compare kills, deliveries, payments and deposits separately when measuring market effects.

In four matched synthetic worlds of 90 active minutes each, timed hunts produced 7,404 kills against 8,793 on the earlier instant simulation. Dealer payments fell from 56 to 50. Gold varied with the items sold. These are local observations from development. Supply varies by world. Keep the source and buyer checks intact when evaluating supply.

**Reading scrolls.** Sell a first copy or spare without changing what the character knows. An unused purchased page enters the bag. The original skill and secondary requirements still apply on learning a technique. Level and power tiers remain sequential. Older physical power scrolls become the equivalent native tier only on a completed sale. Keep the charter share and the older spare-page route intact. New nonpersonal page drops prefer missing pages, then permit copies. Personal mastery claims stay with the original hero.

**Pricing.** [Appraisal](../../src/economy/market_appraisal.js) compares rolled stats and usable magic with local alternatives. Display hardware has no effect. At the reference rolls, the Kingmaker Bow at 51 receives a 1,075 gold bid and 1,290 ask. The Glass Surveyor’s Spear at 65 receives 645 and 774. The White Hart Longbow at 51 receives 675 and 810. A stronger alternative can lower the quote. An unmatched named piece requires a funded order. The resale cap for bought goods is 75% of cost, rounded down, including specialist resale. Stack units with multiple costs use the lowest basis first. The four rare techniques have trial bids of 1,970 for Kingsfall, 1,095 for Mirror Riposte, 2,905 for Gale Shot and 2,750 for Unwrite.

**Funding and time.** [World stock](../../src/economy/world_market.js) starts with a revolving 4,000 gold balance per public town. It never resets by date. Dealers ask the rounded bid plus 20%. Consignment pays nothing up front. High-value items, advancement goods, collectibles and named finds lacking a price match need a local patron with sufficient uncommitted deposits. One patron can never pledge the same balance twice. A player purchase releases that reservation. Otherwise maturity checks the named traveler again, debits the bank once on sale and retires the item to private use. Unmatched dealer stock closes at zero recovery. A failed consignment returns the exact item for collection. Withdraw before settlement or collect from a corresponding specialist in any town. No self-purchase or second payout.

An offer lasts 10–30, 30–90, 90–180 or 180–480 active minutes according to demand. Useful effects count against the permanent substitute, and later markets turn over more quickly. The first town keeps listings open at least 30 minutes. Full menus, SQL pauses, suspended play, sleep, a closed app and playing another world never move these timers. Ordinary featured stock retains its local-date rule.

**Calibration.** Replaying 3,643 historical candidate arrivals across 16 synthetic worlds for 46.5 active hours each with 500 gold initially deposited per traveler and no additional deposits produced 35.4% active-time gear coverage and 20.1% magic weapon coverage. The median posting lasted 77 minutes. With empty patron banks there were no timed receipts. These are projections from the earlier candidate list and main stat, with a fixed catalog day per seed. Actual journeys, buyer balances and visit coverage can differ. Keep the [settlement checks](../../qa/rules/world-market.test.cjs) and [real counter journey](../../qa/journey/secondhand.cjs) with the [counter adapter](../../src/economy/market_counter.js).

## 9. Spending (the sinks)

| Sink | Cost |
|---|---|
| Pages per book per circle | 10, 60, 100, 140, 180, 220, 260, 300 |
| Healing Potion | 7 × circle |
| Five bandages | 3 × circle |
| Material | 6 × circle |
| Hint key | 22 × circle (one a day) |
| Rest at the tavern / healer | 4 × circle / 3 × circle |
| Shop gear | Fixed forge and jewelry prices above |
| Bless deed | 1,500 |
| Insurance | 20% of the single-item reference price per fall, nearest gold with a minimum of 5 |
| Retraining Scroll / Combined Skill-Cap Tome | 1,500 / 15,000 gold |
| Individual Power Scroll, tiers 105 through 120 | 12,000 / 24,000 / 36,000 / 48,000 gold |
| Level-Cap Tome, levels 55 through 70 | 50,000 / 75,000 / 100,000 / 125,000 gold |
| Architect blueprints | Cottage 4,000, homestead 14,000, great house 32,000, manor 60,000, Aldermoot castle 150,000 |
| House upgrades | extra chest 400 × n (up to 4 more), feather bed 900, garden 700, paint 40 a coat |
| Card room and games | the stakes |

### Forge affordability

A 2026-12-27 rules sample used 20,000 [ordinary hostile rolls](../../src/combat/creature_loot.js) per setting and Circle. Round each purse to the nearest gold. Ignore bonuses, gear drops, elites and failed fights. Charge one potion and five bandages per ten wins. This costs 10 × Circle in town, or 11 × Circle with a road potion. The table divides the posted weapon and jerkin total by net gold per win.

| Circle | Pair, gold | Surface net, gold | Surface wins | Surface wins with road potion | Dungeon wins |
| --- | ---: | ---: | ---: | ---: | ---: |
| I | 80 | 6.79 | 11.78 | 11.95 | 8.01 |
| II | 150 | 9.70 | 15.46 | 15.78 | 10.44 |
| III | 220 | 11.26 | 19.54 | 20.08 | 12.89 |
| IV | 300 | 14.29 | 21.00 | 21.60 | 13.80 |
| V | 420 | 17.00 | 24.71 | 25.46 | 16.00 |
| VI | 550 | 19.95 | 27.56 | 28.42 | 17.86 |
| VII | 690 | 23.14 | 29.82 | 30.75 | 19.82 |
| VIII | 870 | 25.48 | 34.14 | 35.25 | 21.99 |

For reproduction, start at 1227. Multiply the previous seed by 1,664,525, add 1,013,904,223 and take the low unsigned 32 bits. Divide by 2³². Use the same stream for surface then dungeon in ascending Circle order. The estimate excludes travel time, losses and recovery beyond these remedies. One 25-gold paid shift covers a basic weapon. Five Circle I drills pay 70 before the chest. Household sales stay in their own wallet. A 3-gold treatment in Circle I costs half the base proceeds from two hides.

## Comparing advancement studies

Match map, route, earned gear and SQL ability. Count travel, returns, menus, failures and recovery as foreground time, excluding sleep jumps. Subtract recurring costs from realized sales and payments. Separate capital costs, unsold goods, one-time rewards and capped XP. In the two-seed swords study, both 60- and 120-second returns missed the 55–70 hour level-50 target with the proposed XP change. Both slower runs earned less. Keep the existing curve and measure actual return trips before retuning.

### Capital spending and livelihoods · December 2026 experiments

Keep home, hull and advancement prices stable while players test the combined rules. The main tradeoff is **how long to postpone a home to afford a higher level cap**. The following are dated study results. They set no new prices, rewards or player restrictions.

The second tuning candidate used seven builds × five SQL and travel profiles × eight seeds. It left a median 72,786 gold after ordinary expenses, compared with 59,642.5 on the earlier tuning pass. Both samples include unfinished runs. Reconcile every hero from 55 gold plus earnings less equipment, upkeep and losses. Debit purchases in sequence at town transitions or close, preserving 2,000 gold through subsequent recorded town and level balances. This uses hindsight, leaves original casualty losses intact and excludes unrecorded dips between checkpoints. It measures buying power. It assumes access to a vendor, legal site and berth, with no extra journey time, combat benefits, resale, free upgrades or spending the same gold twice.

| Priority in the second candidate | Result in 280 runs |
|---|---|
| Cottage, one clearance, basic weapon rack and armor stand | All funded the 6,100 gold total. Median cottage purchase at 11.49 hours |
| Add skiff, 45 gold pole and 50,000 gold Level-Cap Tome | 188 funded the full 56,745. Of 215 reaching level 50, 183 funded it |
| Same goods, tome first | 206 funded the tome, including 190 at level 50. Only 196 afforded a cottage, at a median 36.94 hours among buyers |
| Upgrade by price difference | 180 funded a manor including one clearance. None funded a castle |
| Kingmaker, Gale Shot, cottage, one clearance, highest-priced rack and stand, lugger, pole and tome | 46 could cover 80,316 gold if both rare listings appeared |

The same first-home basket including skiff and tome was affordable in 194 runs without a reserve and 181 with 5,000 held back. Paying for a tome confers no qualification to read it. Earned tomes, lucky finds and actual dealer availability can change the decision. These are simulated debits on earlier campaign traces, separate from live transaction checks. Recheck after major route or XP changes.

**Insurance.** At the 1,290 reference ask, the Kingmaker costs 258 from the bank per covered fall. Six paid falls exceed a 1,500 gold bless deed. Seven earlier fast runs, each replayed with this one item continuously equipped and ten charges replenished only at town visits, produced four runs with at least one unfunded claim. One lost the item on an unrecovered body. This isolates claim exposure. Actual equipment changes, spell requirements and play style affect survival.

**Livelihood pilots.** Compare net gold per elapsed hour, counting travel, queries, retries and consumed inputs. Give unsold goods no cash value and keep household funds separate. These earlier standalone projections cannot be added to campaign income. All proposed changes remain experiments.

| Activity | Observed tradeoff in the model | Decision to test |
|---|---|---|
| Fishing | The same 4.97 catches per hour produced 463 gold by charter versus 417 by skiff. A common quote left the charter at 372 after 45 in fees. One available fishing ground reduced trophy fishing from 2,239 to 439 | Check actual grounds and regional pricing before reducing hull costs |
| Farming | Timely spring oats at rank 60 earned 1,214 on four plots, 1,169 on eight and 28 on four with missed care. Eight left 15 units unsold per wave | Show the care window, remaining household purse and staffing cost |
| Foraging | At rank 95, one ready buyer yielded 858 and two yielded 1,543. Paying only the improvement over the best prior sample in the six-minute window raised two-buyer XP from 126 to 232 per hour with identical cash | Keep each receipt single-use and preserve the on-shift reduction |
| Taming | A third lesson raised pony earnings from 289 to 350. A Glasshorn needed 60 in extra feed for 12 more at sale, reducing hourly earnings from 204 to 174 | Show marginal cost and keep personal mounts viable |
| Workshop and wages | With practiced SQL at rank 90, bought inputs left 1,914 on Circle I swords and a 10,731 loss on Circle VIII. Supplied orders at 170 gold and 203 XP, three per 12 movement minutes, modeled 1,894 gold and 2,262 XP. Master contracts returned 1,123 and 1,908 after failures | Test supplied orders without an item to resell. Preserve earned stages, contract limits and a single elapsed clock |

## Decision log

- 2027-01-01. Recheck the purse and bank before purchase. A fish market can buy a catch from a stowed personal hold after a remote landing. Confirm the original catch and the seller’s current budget before paying. Leave other cargo in place and invalidate stale transfers.

- 2027-01-01. Offer permanent Strength-based backpack upgrades at the Provisioner. Show purse and bank deductions at checkout. Let the player choose where to receive eligible sale proceeds. Preserve one personal Bag and household separation.

- 2027-01-01. Use Healing Potion in the counter and Bag for the same existing item. Keep its prices and saved identity.
- 2027-01-01. Planned for integration. Source the harbour gift and receipt checks from the Armorer’s permanent stock.
- 2027-01-01. Check rank 45 and 500 gold again on purchase. Each kit includes its guide. Booksellers sell individual researched pages.

- 2027-01-01. Sell blessed skill tomes at Booksellers. Filter [traded goods](../../qa/journey/secondhand.cjs) by the origin of the listing independently of item quality.

- 2026-12-31. Use timed hunting with the existing source and settlement checks.

- 2026-12-31. Refer to [Quests](../story/pilgrimage.md#marks-and-discoveries) for the entrant’s personal records and tournament reminders.

- 2026-12-30. Retain existing capital prices and profession rules after separate spending and job pilots. Record conditional rare purchases, missed insurance claims and the cost of delaying a home. Reassess against matched campaigns after progression tuning.

- 2026-12-30. Route proven monster finds through normal traveler settlement, keep separate specialist positions, fund timed orders from real deposits and trade unused scrolls independently of learning. Preserve the existing local calendar and ordinary buyers.

- 2026-12-27. Plan fixed regional stock and shared daily limits. Keep household payments and existing buyer budgets separate from purse purchases.

- 2026-12-29. Share the Stallkeeper’s controls across town, rural and travelling retail while retaining local stock, daily limits and specialized reviews.
- 2026-12-27. Connect the existing rules to the menus and vendors example and checks.

- 2026-12-27. Preserve the return-time comparison and measurement limits.

- 2026-12-27. Identify first exercise payments by the selected world’s shared paid record and separate legacy gift flags from earnable rewards. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
