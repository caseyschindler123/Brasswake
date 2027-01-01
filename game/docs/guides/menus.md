# Extend a menu or vendor

[All guides](README.md) · [Menus and input](../systems/menus.md) · [Buying and selling](../systems/economy.md#buying-and-selling) · [Writing controls](../04_WRITING_STYLE.md#menus-and-controls)

## Choose a starting point

Find the same player action in the game first. If a vendor only changes identity or stock, feed that data to the existing host. Keep its page, CSS, navigation, touch targets and confirmation flow. Ask Casey when the interaction still fits several patterns or requires a new one.

**For retail, start with the Stallkeeper.** Open `shop.stallkeeper` even if the seller travels, specializes, has only one item or requires equipment comparison. Keep Buy, Sell and Services in that order. Show only the sections supported by this merchant. A single remaining section needs no tab strip. Put stock in Buy, eligible sales in Sell and other activities in Services. A player with nothing to sell can still visit a buyer’s Sell tab.

| What the player needs | Existing page and implementation | Preserve |
| --- | --- | --- |
| Inspect a field shortcut | [Action bar](../../src/interface/menu_quickbar.js) | Use the current binding, stock, odds and cost. Keep a hold distinct from activation or dragging. |
| Inspect a loose item | [Loot activity](../../src/menu_activity_loot.js) | Anchor the compact preview to the drop. Preserve quantity and identity checks and keep the separate corpse satchel. |
| Recover before play or after a drawing fault | [Loading cover](../../src/shell.html) and [entry controls](../../src/game.js) | Show one status and focused actions. Keep the scene inert until the player can resume. |
| Buy stock, sell items and open services at the same counter | `shop.stallkeeper` in [MenuMarket](../../src/interface/menu_market.js), [market host](../../src/interface/menu_market_host.js) | Buy, Sell, Services. Character purse and bag. Review sale before settlement. |
| Sell crops or buy seeds for the household | `market` in [MenuMarket](../../src/interface/menu_market.js) | Household wallet, farm capacity, buyer allowance and daily limits |
| Inspect one item from a local counter | [Shop host](../../src/interface/menu_shop_host.js) routes `shop.resident` and `shop.specialist` through the stall. [MenuShop](../../src/interface/menu_shop.js) owns `shop.offer`. | Keep the stall open behind the review. Back returns to the same trader and section. |
| Trade with the travelling merchant | `shop.travel` routes to `shop.stallkeeper` | Preserve the Wayfarer’s regional rations, draughts, fencing rules, buyer account and charter service. |
| Buy treatment or supplies | `shop.healer` and `shop.healer.review` | Buy and Services only. Preserve the itemized purchase review. |
| Inspect equipment, compare or go back | [Bag](../../src/interface/menu_bag.js) and [equipment view](../../src/inventory/equipment_view.js) | Actual equipped item, skill and weight. The item window’s X restores the Bag selection and scroll. |
| Study a worked query | [First SQL lesson and reader](../../src/interface/menu_ledger.js) | Use the existing Ledger activity for the example. Scope the result disclosure to the reader. Preserve the return to practice and the untouched query editor. |
| Write SQL or switch keyboards | [Shared SQL workbench](../../src/menu_sql_workbench.js) | Open the keyboard on the original touch and preserve the draft and caret. See [Query workspace](../systems/menus.md#query-workspace). |
| Talk, reply or choose an activity | [Places host](../../src/interface/menu_places_host.js), [NPC guide](npcs.md) | Speaker identity, existing dialogue choices, reach and refusal state |

## Worked example

Start with the stallkeeper. Follow `stallkeep` into the [manifest](../../src/interface/menu_manifest.js) and `shop.stallkeeper`. The [registry](../../src/interface/menu_registry.js) owns page and action declarations. The [shell](../../src/interface/menu_shell.js) mounts the page. [Components](../../src/interface/menu_components.js) and their [styles](../../src/interface/menu_components.css) own the controls. Reuse the compact header, Back, Close, type scale, coin amounts, section selector, focus and scrolling. Keep text and numbers separate from the icon.

The existing Sell screen projects this example when two hides are selected. The component decides the column count and button positions from the available space.

```
←   Stallkeeper                          Purse 150   ×
          Buy       [Sell]         Services
    Item                                In bag    Each
    Steel Longsword                        1        24
 ✓  Hides · 2 selected                     3         3
    Select common
    2 hides   +6 gold        −   +   Max   Clear   Review sale
```

1. Project live stock and services from the appropriate host. Use stable item IDs and actual counts, prices, icons, eligibility and reasons. A purchase uses the current bag space. Exclude worn, unique, reserved, quest and charter items from ordinary sales.
2. Let [MenuTrade](../../src/interface/menu_trade.js) maintain the basket and quote. Bind the draft to the navigation instance and direction. Keep the quantity controls and total in the shared dock. Preserve the guarded exit with a draft or pending transaction.
3. The stall’s Buy action submits its basket. Sell opens `market.sale-review` with a specific revision. Confirm once through the host’s save transaction. Recheck the actor, world, session, vendor, reach, wallet, inventory, price, quantity and limits. Show the actual receipt. A stale or failed transaction must leave inventory and money intact.
4. Add quantity purchases to `tradeSupplies` and individual offers to `counterProducts` in [the game](../../src/game.js). Inspect opens `shop.offer` from the stall. A changed quote disables confirmation. Preserve comparisons and the destination for new [gear](equipment.md). Use the existing sale review for unworn gear. Keep special settlements, such as a whole lot of hides or the fish catch picker, under Sell.
5. Route new shops through the market host. Avoid separate purchase lists, a second Sell button, or custom tabs styled to look like the stall. The household market, healer, stable and dedicated service screens have different transactions and keep their own templates.

## Template

Use this checklist with the existing page. Copy the [synthetic host](../../qa/guide-vendors.cjs) for a test of additional inventory or eligibility. Its sample stock and prices are illustrative.

```text
[ ] Player action <browse, buy, sell, inspect or service> and existing page <ID, caller, host>
[ ] Retail <shop.stallkeeper, supported sections in order, return from offer and sale review>
[ ] Vendor <identity, region, hours and reach> and owner <actor or household>
[ ] Offer <stable ID, label, art, count, price, disabled reason> and limit <capacity or allowance>
[ ] Selection <single or basket> and confirmation <page, quote revision, save guard>
[ ] Result <balance, item destination and receipt> and failure <no mutation, explanation>
[ ] Navigation <Back, Close, scroll, pending exit> and verification <device, control, new case>
```

## Verification

- Extend [town trade](../../qa/journey/town-trade.cjs) for new counter types. Check the page reached from the actual NPC and the tab order, including absent tabs. A successful purchase alone misses a vendor opening the wrong screen. Exercise the return from the receipt or review and verify the same items and balance after reload.

- Run `node --test game/qa/system/guides.test.cjs game/qa/rules/boundaries.test.cjs` with project dependencies available. The [trade checks](../../qa/rules/boundaries.test.cjs) exercise stale prices and buyer changes. Compare no stock, one row, a long list, insufficient funds, full inventory, a changed price and a repeated tap.
- In a registered workspace run `node game/qa/temporary.cjs game/qa/guide-preview.cjs`. The [preview](../../qa/guide-preview.cjs) renders six states with existing providers, components and styles. It writes temporary captures to `shots` and reports clipping with a nonzero exit. See [known findings](../OPEN_ISSUES.md). The samples use synthetic data and representative icons. They do not open a save, exercise purchases or replace player journeys.
- Enter from the actual NPC, check portrait and landscape touch, desktop keyboard and pointer, return focus and disabled explanations. Verify money, destination, reload and interrupted saves. Run [scope checks](../05_CODING_WORKFLOW.md#scope-based-criteria) for all affected systems.

### Guided interactions

Use the existing gameplay control and the [tutorial focus owner](../../src/interface/tutorial_focus.js). Resolve one target from the live character, current page, active actor and transaction receipt. Keep intentional exits, settings, movement and necessary edits available. Clear restrictions on pause, owner change and completion. Check a rejected action, a repeated tap, a missing target, reload, reduced motion and restored controls. For SQL, use the [battle query workspace](../../src/menu_activity_combat.js). The instruction summary holds the cue. Do not add a conversation frame, extra keyboard, duplicate table or footer. Compare a battle and a practice turn in landscape with both input modes.

When a change affects a taught item, price, control, route, reward, prerequisite or query, update the instruction and the regression that performs the action in the same change. Use the current stock, character, map and lesson data for values that can change. Check what the player actually receives or sees, including the path after a reload. A menu appearing alone cannot establish that a transaction or lesson succeeded.

## Decision log

- 2027-01-01. Keep each taught action, live value and player test together when gameplay changes.

- 2027-01-01. Require guidance to follow gameplay events inside shipped menus.
- 2027-01-01. Use the first SQL reference as the template for the worked lesson preview.

- 2026-12-31. Reuse the field bar and loose loot activity for quick inspection.

- 2026-12-29. Use the stall for retail across town specialties, rural shops and the Wayfarer. Keep inspection and special settlement as children or actions of the relevant section.

- 2026-12-28. Reuse the loading cover and its retry control for audio and drawing recovery outside a menu.

- 2026-12-28. Reuse the Bag’s item sheet and Close seal for inspection over the visible Bag. Keep the navigation controls of separate reviews and profession kits.

- 2026-12-27. Use existing page families, shared rendering and host transactions. Separate full stalls from single offers when selecting the example.
