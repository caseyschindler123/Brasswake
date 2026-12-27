# Rewards, prices and trade

[Menus and vendors guide](../guides/menus.md) · Start with the existing example before extending this system.

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#trade-and-rewards) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Credit only the actor or household that earned the payment. Recheck the offer when confirming so stale quotes cannot turn a moved item into gold. See [professions](professions.md) for wages and [inventory](inventory.md#bank) for deposits.

**Code**  [creature_loot.js](../../src/combat/creature_loot.js) · [advancement_rewards.js](../../src/advancement_rewards.js) · [menu_market_host.js](../../src/interface/menu_market_host.js) · [menu_trade.js](../../src/interface/menu_trade.js) · [game.js](../../src/game.js)

**Checks**  [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [livelihood.test.cjs](../../qa/rules/livelihood.test.cjs)

## 7. Rewards (the faucets)

Named dungeon keepsakes roll at one in 500 eligible ordinary kills. Deep-boss weapons, armor and trophies retain their independent rolls. Ordinary gear can still carry early enchantments, with fewer items receiving the Rare grade over a full campaign.

- **Hostile creatures.** Ordinary hostiles roll independently for gold at 65% and gear at 12% on the surface or 20% in a dungeon. Equipment is 40% weapons and 60% armor, shields, headwear, gloves, footwear or cloaks. The base purse follows the creature’s Circle. Circles I and II add two gold to the original base. Dungeon gold is 40% higher. Elites, seal bearers and keepers have a guaranteed double purse and a 50% gear roll. Passive wildlife keeps its natural drops if provoked. Corpse collection pays each component once.
- **Steal:** (12 × circle + 8) purse gold and double materials; selecting an identified prize gives that item at half gold and −15 effective skill. Rewards are limited to one successful lift per living creature.
- **Elites:** a sigil, plus 1.5% bless deed and 6% Scroll of Study. Combat page rewards are removed; rare Techniques follow the [dojo drop rules](../story/dojos.md).
- **Lair leader**, once per day per character: +40 × Circle gold, a rare-or-better item, a chance at a rune, and a 20% chance of a Scroll of Study.
- **Competition marks.** An official victory advances the entrant’s Road book. Watching a match or practicing does not award marks.
- **Advancement drops.** Eligible elite, lieutenant and story keeper kills can produce a separate advancement roll. Retraining Scrolls start in Circle III, Combined Skill-Cap Tomes in V, usable Power Scrolls in VII and Level-Cap Tomes in VIII. Finite profession orders and dojo purchases also supply advancement items. A Scroll of Study gives a temporary XP bonus.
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

- **Sell values:** items sell to vendors at sum(stats) × 3 + {4, 12, 35, 90, 250} by rarity. Shop prices are {20, 60, 160, 420, 1200} × (1 + 0.2 × tier).
- **Selling:** approach a stallkeeper or travelling trader and choose Sell goods. Select an individual unequipped piece, all unworn common gear, hides, or one spare already-learned ability scroll, then review the named goods and total before confirming. Equipped and named unique gear are kept. Bag/item screens direct players to a vendor; proximity, character/world, vendor and the quoted goods are rechecked when confirming. Hides remain 3 gold each and duplicate scrolls 20 × Circle each.

Vendor receipts contribute to spendable gold when the sale occurs. Equipped and unsold items stay in inventory.

- At a merchant, Buy, Sell and Services are tabs over one list. A single eligible crop uses the same row as a longer list. Change quantities or select several eligible rows, review the total and settle once. Show the relevant purse or household balance and keep daily limits visible. A sale of five eligible oat bundles at two gold each credits ten household gold.

- Always pair a coin illustration with its numeric value. The five positive ranges are 1, 2–9, 10–39, 40–99 and 100 or more. A different pile size never changes a price.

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
| Retraining Scroll / Combined Skill-Cap Tome | 1,500 / 15,000 gold |
| Individual Power Scroll, tiers 105 through 120 | 12,000 / 24,000 / 36,000 / 48,000 gold |
| Level-Cap Tome, levels 55 through 70 | 50,000 / 75,000 / 100,000 / 125,000 gold |
| Architect blueprints | Cottage 4,000, homestead 14,000, great house 32,000, manor 60,000, Aldermoot castle 150,000 |
| House upgrades | extra chest 400 × n (up to 4 more), feather bed 900, garden 700, paint 40 a coat |
| Card room and games | the stakes |

## Comparing advancement studies

Match map, route, earned gear and SQL ability. Count travel, returns, menus, failures and recovery as foreground time, excluding sleep jumps. Subtract recurring costs from realized sales and payments. Separate capital costs, unsold goods, one-time rewards and capped XP. In the two-seed swords study, both 60- and 120-second returns missed the 55–70 hour level-50 target with the proposed XP change. Both slower runs earned less. Keep the existing curve and measure actual return trips before retuning.

## Decision log

- 2026-12-27. Connect the existing rules to the menus and vendors example and checks.

- 2026-12-27. Preserve the return-time comparison and measurement limits.

- 2026-12-27. Identify first exercise payments by the selected world’s shared paid record and separate legacy gift flags from earnable rewards. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
