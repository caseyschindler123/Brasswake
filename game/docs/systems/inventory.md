# Inventory and recovery

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#bag-and-item-weight) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A character can keep more gear than they can move with. Dropping a stack, storing it and recovering it after a fall each have a different owner and clock. Check [equipment](equipment.md) for item bonuses and [housing](housing.md) for household property.

**Code**  [carry_load.js](../../src/carry_load.js) · [item_mass.js](../../src/item_mass.js) · [profession_inventory.js](../../src/profession_inventory.js) · [menu_activity_loot.js](../../src/menu_activity_loot.js) · [menu_bag.js](../../src/interface/menu_bag.js) · [menu_bank.js](../../src/interface/menu_bank.js)

**Checks**  [carry_load.test.cjs](../../qa/rules/carry_load.test.cjs) · [playfeedback.test.cjs](../../qa/rules/playfeedback.test.cjs) · [carry.cjs](../../qa/journey/carry.cjs) · [corpse-bag.cjs](../../qa/journey/corpse-bag.cjs)

[Bag and kits](#bag-and-kits) · [Weight and drops](#item-weight) · [Bank](#bank) · [Satchels](#loot-and-retrieval) · [Death](#6-death) · [Transfers](#ownership-and-interrupted-actions)

## Bag and kits

The leather Bag fills the space below or beside the character parchment and stays fixed over the field. Drag any item aside to uncover what is underneath. Eight pockets sit on the flap above the loose items. Narrow bags use two rows of four. Carried kits and tomes get first choice on the first visit. Any item can take a pocket. Dragging reveals the borders until release or cancellation. Occupied pockets swap with the source unless the receiving kit or tome accepts the contents. Move an item into the loose area to leave a pocket empty. Organize at the upper left spreads only the loose items across the available area. Items can overlap even after organizing a very full bag. One tap opens a preview above the item. Tap outside to dismiss it or tap the same item again for details. Selecting gear from an empty slot equips it immediately. After equipping or taking off gear, return to the Bag unless a guided step takes over. Fractional positions live on the character. Owned, carried profession kits appear among ordinary items. Their assigned stacks point to the original stores to preserve weight and counts. Drag water mint to the Tackle Box to select bait. Use **Return to backpack** to carry a stack loose. Reid supplies missing kits during the appropriate introductory lesson. Alchemy uses the Alchemist’s Case. Crafting uses the Artisan’s Toolbox. [Reid’s lessons](professions.md#learning-with-reid) keep those grants separate. A banked kit stays in the bank.

Each public Bookseller sells blessed skill tomes for 500 gold each when the associated skill reaches rank 45. Buy one per character. Existing grants remain in tomeSkills. Thievery accepts rank 45 in Hiding, Stealth, Snooping or Stealing. Prior Hiding or Stealth books open the same index. Its five trainable moves retain their individual skill requirements, including Fencing for blade moves. Backstab uses shadow pages. Open its detail for active and missing pages. Legacy arms and magic scrolls retain their original discipline mappings. The ordinary learned-technique record provides the contents. A loose technique scroll shows a sealed roll on the leather. Open its details to see the individual action painting. Inscribing a matching scroll uses the same rank, provenance and save checks as reading it. A duplicate, mismatched or under-rank scroll stays in the bag. The protected book contains knowledge, so it creates no extra stack of scrolls.

On first opening, the [Bag frame](../../src/interface/menu_inventory.js) shows “Opening bag…” in the existing preview. Dimmed slot outlines hold their places. Items, worn gear, counts and portrait appear together after the icon sheets, individual images and paper doll settle. A missing image does not block the others. After 1.5 seconds the player can use the Bag even if a request is still pending. Close stays available throughout. Selection, scrolling, equipment updates and returning from inspection do not restart the preview.

**Dropped items.** Tap an item on the ground or choose **Pick up nearby** from the weight meter. A small parchment card points to the item. It shows the Bag painting, name and healing value or weight. For a drop at your feet the card opens below the marker when space permits. **Pick up** takes the selected amount. **Leave** or a tap outside closes the card without taking anything or moving you. With a stack, use − or + to change the amount. A partial pickup leaves the remainder selected. Use **Next item** for a mixed pile. The original timers and ownership checks still apply. Bodies keep the [loot satchel](#loot-and-retrieval).

**Quickbar.** Drag an eligible item onto the visible bar or use the Bag inspection sheet to add an eligible weapon, casting book or useful consumable to any of [eight slots](menus.md#quickbar-and-abilities). The [inventory resolver](../../src/inventory/quickbar_inventory.js) also supplies the Item and Weapon tabs. Food, medicinal herbs, bandages, potions, usable crops, study scrolls and beneficial mushrooms follow their native counts. A depleted stack can refill. Whole catches use their individual catch IDs. A packed, consigned, pending or aboard catch is unavailable. Weapons require the exact carried item ID. Moving the weapon to the bank or a display, selling it or losing it disables the reference. Acquiring a lookalike cannot revive it.

Assigning a reference never consumes or equips anything. An activation rechecks ownership, eligibility, available health, item recovery and any stricter source condition. Preserve the existing use and persistence path, including the fishing transaction for catches and the farm commit for harvested items. A weapon swap uses the same transaction and lock as equipping from the Bag. [Tests](../../qa/rules/quickbar.test.cjs) exercise stale ownership and the boundary between assignment and use.

- In Bag, keep the paper doll and equipment available while browsing. Spare gear, kits, tomes and supplies share one fixed leather bag. Check weight beside the handle. Label both occupied and empty slots, including Head and Weapon. Show names on inspection and provide accessible names for icons. Equipment supports drag and drop, tap and keyboard input.
- The Bag stays visible behind a smaller window when inspecting a carried or worn item. Tap the X in the upper right to close only the item window. The same items return in their saved positions. A finger can move inside the X target. Leaving the button cancels the press. Inventory dragging retains its own threshold.
- Only gear such as tools, poles and lures uses tiered positions. Books and bait are controls. Catches, ingredients, offerings, loose pages and other collections share the open lining in each of the five kits. Collections use weight alone. Loose items can be dragged, stacked and organized in all five kits, including at the bank. Scroll at the edge of a large collection. **Organize** separates piles again. The Bag and bank remember manual placements separately in the character’s optional `kitLayouts` field. Coordinates and stacking order never move stock or change an assignment. The meter turns red at the allowance and keeps counting above it. Only the Bag total can slow movement. Bait stays separate from lure slots.

**Profession kits.** Open the Bag. Tap the compact icons for the Tackle Box, Field Satchel, Tamer’s Kit, Alchemist’s Case or Artisan’s Toolbox. Choose tools, tackle and supplies there. Equipping a pole marks the selected rod and announces the change. Opening the household farm provides a starter Field Satchel and hoe to a farmer who needs one. Buy and sell in person. The same harvested ingredient can appear in several recipes and kits and is spent once. Each container has two upgrades.

- **Carried items.** Tap a loose or pocketed item to preview its name, stack count and a short description. Tap the same item again to open its details. There is no time limit between taps. Choosing a different item switches the preview. Enter or Space on a focused item follows the same steps. Tap outside to dismiss the small preview. Worn gear, profession kits and bank transfers keep their own controls.
- **Supplies.** A food or potion preview shows how much health it can restore. Open the details to eat or drink and see why an action might be unavailable. Dark bread heals up to 12 HP and a Healing Potion up to 30. Only missing health is restored and one item is consumed. Food guidance accepts full health without requiring damage.

### Item weight

**What reaches the Bag.** Add equipment, loose goods, full-weight tools, lure stacks and purse coins at 8 g each. Each carried kit gets its own allowance. Deduct that allowance once from its eligible goods and charge the following share of the remainder. Round the charge once to milligrams. Use the display unit only when formatting the result.

| Collection | Basic, improved, master (lb) | Excess to Bag |
| --- | --- | --- |
| Tackle Box, kept fish | 20, 50, 100 | 20% |
| Field Satchel, plants, seeds and harvest | 3, 6, 12 | 35% |
| Tamer’s Kit, eligible food | 2, 4, 6 | 100% |
| Alchemist’s Case, reagents and healing supplies | 2, 4, 6 | 100% |
| Artisan’s Toolbox, materials | 6, 12, 20 | 100% |

For example, 30 lb of kept fish adds 2 lb in a basic box. The pole and tackle count separately. A packed hide uses 900 g before the allowance, a loose one 1,400 g. Selecting a bait or offering points to the original item. A packed order, consignment, pending catch, hold or bank deposit keeps its separate custody. Only the kit physically carrying the stack can reduce its load. Returning it to the backpack restores the full charge. See the [weight tests](../../qa/rules/kit-weight.test.cjs).

**Personal settlement.** Choose the purse or personal bank for a cash visit. Buy-ins and refills use only that account. A town sale offers a bank destination, including a direct sale from a boat hold. The Provisioner shows the purse-first split for a major purchase. Stored gold uses no inventory slot.

**Backpacks.** The Provisioner sells Trail, Expedition and Wayfarer upgrades in order for 150, 750 and 3,000 gold. Full speed starts at 80 lb and gains 0.5, 1 or 1.5 lb per point of current Strength up to 100. The upgrade replaces the previous multiplier. Riding keeps the same load. The [personal payment rules](economy.md#buying-and-selling) cover the deductions. A cash poker visit uses the chosen funding source and settles the remaining stack to the personal bank.

Physical goods have a unit weight. Equipment weight comes from the original shape and material. Workmanship, rarity and magic effects leave that weight as it was. A measured fish keeps its landing weight. Older named fish without a measured weight use the species’ reference weight for cargo, marked as an estimate. Old fish provisions use their own unit weight. Gold coins have a unit weight when handled as physical cargo. Bank balances, skills and other character counters stay outside cargo weight.

Weight-limited storage accepts a load at exactly its limit. An unrecognized item keeps its original ownership and uses. Its weight is unknown, so it cannot enter weight-limited storage. An unknown item keeps its place in the Bag and adds no weight until its weight is known. Gear details, owned stacks, trades, loot and storage rows show the weight of the item or stack on offer. Settings → Weight units changes all item, catch, personal best and cargo labels together. The default is pounds and ounces. Grams and kilograms are available as a device preference. A practice activity starts with the device choice and keeps any override inside that activity.

The slim gauge under Bag fills to the current full-speed limit. Green shifts to yellow near three quarters and red at the limit. The exact carried weight remains available in Bag and on the button description. A slowdown or STOP still has its separate badge.

**Carrying and dropping items.** The starter Bag carries 80 lb at full speed. Each extra pound slows walking and running by two percentage points. At 20 lb over your limit you move at 60% speed. At 40 lb over you stop. The Bag still opens so you can lighten the load. Extra gear no longer triggers an automatic sale.

Worn and spare equipment, tools, food, carried fish, supplies, materials and furniture add weight. A stack selected in two profession kits counts once. Knowledge, quest documents, bank deposits, household storage and cargo aboard a boat stay out of this total. A dockside consignment stays at the dock. Equipment limits still apply.

The Worn Gear heading disappears on short screens to leave room for every slot. Tap the weight meter to find the heaviest stacks or pick up nearby drops.

Choose **Drop** and an amount to leave something at your feet. Remove worn gear first. Confirm rare, epic, legendary, unique, insured or blessed equipment before dropping it. Essential quest items stay with you. Dropping the last of a selected supply clears the kit selection. Tap a pile to take items back. Later drops at the same spot keep separate timers. Dropping something inside your house starts the same timer as dropping it outside. Use a chest for lasting storage.

| Dropped goods | Time before disappearance |
|---|---|
| Meat, fish and other food | 5 minutes |
| Herbs, seeds and harvested ingredients | 10 minutes |
| Materials, hides, potions, other supplies and furniture | 15 minutes |
| Ordinary equipment and tools | 30 minutes |
| Rare, epic, legendary and unique equipment | 60 minutes |

These are real minutes. Closing the game leaves the clock running. Items keep their full usefulness until they disappear. Personal remains use the [death timer](#6-death).

If the change leaves a returning character above the full-speed limit, they can send goods to the bank from the Bag until they reach that limit. This one-time option keeps existing belongings safe. Return to a bank to collect them.

## Bank

- The **Bank box** sits below the **Bag** in portrait and beside it in landscape. Drag an item across to move it. Dragging a stack moves it all. Gold uses no item slot.
- Tap a stack for a small picker beside it. Type a quantity or use **−**, **+** or **All**. Confirm with **Deposit** from the Bag or **Withdraw** from the Bank box. You can also drag the adjusted amount. The picker handles one transfer at a time. Tap the selected item again, tap empty space or choose **Cancel** to clear it. **Inspect** opens item details. **Protection** stays in the header when the picker is closed.
- Drag within a container to arrange it. Items can overlap. Move the top item aside or choose **Organize** on that side to spread the stacks out. The bank remembers its own arrangements. Open a kit to select one catch, tool or stack. Use **Whole kit** to deposit its contents together. Tap the portrait for worn gear. It leaves the field Bag and its top pockets in place. Stored goods have no weight limit. Withdrawn goods count toward your usual carried load.
- All portable goods can be stored, including food, materials, catches, gear, supplies, loose pages, maps and packed profession kits. Review **Unequip and deposit** or **Unassign and deposit** in the picker. A restricted item explains the lock. A failed deposit leaves the item and its assignment intact. Stored items stay unavailable until withdrawn. The Bank has 60 non-gold slots per character. Packed kits reserve space for their contents. The portable Grand Atlas stays shared within its world. Learned progress stays with its owner.

## Loot and retrieval

**Stolen goods.** A pickpocket can take one spare piece of ordinary gear, some gold or part of a carried stack of materials, meat, bandages or Healing Potions. Banked, equipped, insured, blessed, unique, quest and reserved gear stay safe. The actual goods move into the thief’s possession. If the thief dies before selling or banking them, check the body. Taking the goods once removes them from the saved remains. [Pickpocket rules](../../src/pickpockets.js) · [Crime and bounties](law.md)

- **Loot and Bag selection.** The worn satchel opens on a kill. Tap any lootable body to reopen it, including an adventurer or your own character. Tap an item to inspect it and preview your load. Tap it again to take the stack. To take less, use − or + to set the amount first. The count wraps between one and the full stack. Any remainder stays on the body until its original expiry. Use **Next pile** when more than sixteen stacks remain across several piles. A new character begins with the selected starting weapon. Later pickups, purchases and rewards never equip themselves. Extra gear adds weight. Pickpockets can take eligible spare gear. Movement and combat continue. Moving more than one tile from where the satchel opened closes it. A blocked step or small adjustment leaves it open. Unclaimed items remain until expiry. A low glint marks unclaimed creature loot. Taking the last item clears the glint without a floating icon. Ordinary treasure and purchases retain their own sound. Guide speech waits until the bag closes. The regular Bag highlights the item you just inspected when you return from details.

## 6. Death

**Creature defeat.** A defeated creature leaves its usual body and loot. Certain living creatures also leave a momentary dark red mark.

**Profession recovery.** After first-day protection ends, carried supplies, loose pages, catches and selected tools can drop on the body. The container, tier, owned books, bound pages, knowledge and records survive. Recover what fits and return for remaining goods before the body expires. Household storage, stabled animals and cargo aboard a boat remain separate.

- **Guided first day.** The modern guide protects against fall losses until Tamsin’s farewell or the guide is skipped. Preserved historical guides retain their bank checkpoint. Speak to the banker, choose Open the bank, then deposit gold to advance that older route. Ordinary death and recovery rules apply after the protected guide stages.
- **Blessed starter weapon.** The first weapon stays with its owner when worn or carried, including when a fishing pole takes its place. Unequip it to deposit it at the bank. It stays there until you withdraw it for free. It cannot be sold, dropped, given away, shipped, stored in a shared chest, consumed or enchanted. It never incurs insurance fees or uses another deed. Other gear follows its usual rules.
- **Older characters.** A verified original on a body returns to the Bag once, with its previous improvements. If no original can be verified, ask a public Weaponsmith for a free, bound replacement. The original discipline applies where known. Otherwise choose a sword, bow, fencing weapon or magical implement once. Existing weapons stay untouched. [Starter identity](../../src/inventory/starter_weapon.js) is specific to the character and item.
- **What drops.** Your gold and ordinary Bag contents stay on the body, along with worn gear lacking blessing or paid insurance. Uniques are always blessed.
  - You wake at the town healer and ordinarily have 10 real minutes to get back. The [legacy body gift](economy.md) extends this to 30 minutes when present. Dying again before that replaces the old body.
  - Tap your body to open its satchel. Pick up each stack separately. Recovered gear stays in the Bag until you equip it. Recovered gold keeps its original amount.
- **Bless deed** (`BLESS_C` 1500 at any banker): blesses one item for good. Rare drops:
  - elite: 1.5%
  - vault chest: 6%
- **Insurance.** Deduct 20% of the single-item reference price per fall from the bank. Round to the nearest gold with a minimum of 5. For retail gear use the regular price before discounts. Blessed starters stay free. If the bank cannot pay, the insured item drops.
- Bless and insure from the item sheet, or from the banker's "Protect your gear" section.

## Ownership and interrupted actions

**Carried weight and timed piles.** `CarryLoad` reads each physical row from `ProfessionInventory.listCarried` once, plus crafted furniture and older unboxed tackle. Weight comes from `ItemMass` in integer milligrams. The bag, equipment slots and profession selections are views of the same items. Current-format slots retain v10 and gain optional character fields `carryVersion` and `carryStore`. Mark new characters at version 1. After profession normalization, the first upgrade offers bank relief to existing characters over 80 lb. Keep relief deposits separate from timed pickups and end that option once the character reaches the normal limit.

The pile store binds owner and world, keeps a monotonic serial for pile and stack IDs, and gives each timed payload an absolute deadline. Stack splits preserve the original deadline and invalidate the previous selection. Recheck proximity, active world, character, amount and expiry before transfer. The save transaction owns both sides. Reject an expired or repeated claim, retain items on refusal, and prune expired entries and empty piles. Keep the existing death and cargo records separate.

**Profession inventory.** The profession project keeps v10. Each character owns kit tiers, tool and supply stores, selected references and a revision in `professionInventory`. Resolve references against the current character, world and authoritative stack. Quote and apply inside the owning save transaction. Invalidate stale selections, preserve capacity during upgrades and recover only quantities actually accepted. Shared farm goods, materials, food, field pages, catches and boat cargo retain their existing owners. A pending landing has one claim and one journal event through release, exchange or death.

- **Death transaction:** a fatal fight drops belongings and records `S.deathPending` plus the healer surface position before saving the defeat screen. Reload resolves that pending wake before restoring any dungeon. Normal waking clears it without charging or dropping equipment twice. Surface returns materialize only the current slot's saved remains. Movement autosaves are throttled/debounced, page hide/visibility flushes the latest state, and export snapshots discoveries before serializing the account.

**Creature loot satchel.** See the [verified release](../RELEASE_HISTORY.md#creature-loot-and-sql-feedback). `menu_activity_loot.js` keeps a temporary layout per creature corpse. Its random sequence runs independently of reward rolls. The registered loot page routes both taps through the same validated action. `game.js` checks actor, world, current body, expiry and contents again before using the existing transfer logic. Only a live creature satchel permits movement and combat through the menu. `scene_b.js` shares one pending animation frame between the scene loop and a resume triggered inside combat. Opening an offensive question pauses combat. Optional combat SQL review retains its own answer for inspection and returns to the underlying page. Layouts, highlights and prompts stay out of saves.

**Closing a satchel during movement.** A live satchel can close as the player moves. Queue that dismissal after the active frame. Resuming a running scene inside its own draw must leave the frame and its building cache intact. Retain the nested cache assertion. The movement check exercises this interaction independently of the earlier intermittent report after travel.

## Dropped food scope

NPC scavenging and wildlife eating dropped food remain deferred pending separate design review. See the tiers in [profession inventory](../../src/profession_inventory.js) for tool limits, supply stacks, personal catches and upgrade gold.

**Traveler loot.** A scroll that stays in overflow keeps its source with it. A traveler can carry the original for sale without learning it. Human winners leave the defeated traveler's possessions to the existing corpse and recovery rules. [Custody checks](../../qa/continuity/traveler-combat.test.cjs)

## Decision log

- 2027-01-01. Count physical stock once and charge excess collection weight separately per kit. Use the Bag’s loose placement and drag behavior for collections at the counter and in the field. Preserve unlimited collectible counts, equipment positions, individual deposits and the bank’s 60-slot reservation check.

- 2027-01-01. Show the normal carrying limit under Bag with the same measured weight as the movement penalty.

- 2027-01-01. Issue one activity kit at a time. Choose a tool through the Bag. Use Healing Potion for the existing tonic stack.
- 2027-01-01. All seven skill tomes cost 500 carried gold at rank 45. Keep existing grants, including legacy Thievery books.
- 2027-01-01. The [bank counter](../../src/interface/menu_shop.js) now pairs an item with its transfer amount. The standing Withdraw dock and multi-item selection were removed. [Bank checks](../../qa/rules/bank-counter.test.cjs) cover stale amounts, partial transfers and storage limits. The [banker journey](../../qa/journey/bounty.cjs) uses both orientations, directions, rearrangement and reload.

- 2027-01-01. Keep one protected book per discipline and retain all existing grants when moving sales to the Bookseller.

- 2026-12-31. Anchor [loose pickup](../../src/menu_activity_loot.js) to the painted field marker. Keep quantity controls and the existing transfer checks. [Carry checks](../../qa/journey/carry.cjs) cover outside taps, leaving the item, full and single pickups and reaching a drop from the weight meter.

- 2026-12-31. Show carried and stored stacks side by side and accept free placement. Use the same guarded transaction for a dragged stack and a quantity chosen by tapping. Test both directions at the [banker](../../qa/journey/bounty.cjs) and check stale quotes and full storage in [counter rules](../../qa/rules/bank-counter.test.cjs).

- 2026-12-31. Retain scroll provenance through partial traveler loot pickup.

- 2026-12-31. Keep eight regular pocket references per character, remove missing items and preserve empty spaces. The close seal sits in the portrait and the load control sits beside the bag handle.

- 2026-12-31. Constrain placements to one visible bag. Reuse the equipment transaction from the slot picker and leave the original detail page on a successful move. Group techniques by discipline for the tome and by skill for rank checks.

- 2026-12-30. Use a single reveal for each new Bag. Exercise delayed artwork with the same carried items, controls and return path.

- 2026-12-30. Planned for integration. Resolve shortcuts against live Bag stock and exact gear and catch identities. Keep assignment separate from activation and preserve native transactions.

- 2026-12-28. Planned for Northline. Keep the creature satchel live until a committed action needs a query.

- 2026-12-28. Keep the Bag in place and disable its controls during inspection. Use the existing Close seal for the return. The [carry journey](../../qa/journey/carry.cjs) checks touch, keyboard focus, scrolling and Drop.

- 2026-12-27. Keep the issued starter safe in the Bag, isolate older claims and leave ordinary death and insurance rules in place.
- 2026-12-27. Use the regular single-item price for planned retail insurance and the paid price for sale limits.

- 2026-12-27. Point capacity checks at the runtime tiers and clarify dropped food scope.

- 2026-12-27. Move stolen goods directly and preserve supplies on the thief’s body so recovery returns the original amount and spare item.

- 2026-12-27. Use the visible Back button boundary for item return on touch screens. Check the combined Bag and weight display on the public site.

- 2026-12-27. Keep the creature loot cue on the ground until collection. Preserve personal recovery and chest markers.
- 2026-12-27. Preview carried items in the Bag before opening details. Keep the grid in place for the second tap and read the selected item from the current Bag each time. The preview stays out of saves. Keep a gear drag on its source while crossing between the paper doll and the shared item grid. Resolve the drop at the release point.

- 2026-12-27. Separate timed piles, personal remains and bank limits. Keep the original stack deadline when taking part of a pile. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
