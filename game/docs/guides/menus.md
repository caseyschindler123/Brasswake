# Extend a menu or vendor

[All guides](README.md) · [Menus and input](../systems/menus.md) · [Buying and selling](../systems/economy.md#buying-and-selling) · [Writing controls](../04_WRITING_STYLE.md#menus-and-controls)

## Choose a starting point

Find the same player action in the game first. If a vendor only changes identity or stock, feed that data to the existing host. Keep its page, CSS, navigation, touch targets and confirmation flow. Ask Casey when the interaction still fits several patterns or requires a new one.

| What the player needs | Existing page and implementation | Preserve |
| --- | --- | --- |
| Recover before play or after a drawing fault | [Loading cover](../../src/shell.html) and [entry controls](../../src/game.js) | Show one status and focused actions. Keep the scene inert until the player can resume. |
| Buy stock, sell items and open services at the same counter | `shop.stallkeeper` in [MenuMarket](../../src/interface/menu_market.js), [market host](../../src/interface/menu_market_host.js) | Buy, Sell, Services. Character purse and bag. Review sale before settlement. |
| Sell crops or buy seeds for the household | `market` in [MenuMarket](../../src/interface/menu_market.js) | Household wallet, farm capacity, buyer allowance and daily limits |
| Choose a service or inspect one offer at a time | `shop.travel`, `shop.resident` or `shop.specialist` in [MenuShop](../../src/interface/menu_shop.js), [shop host](../../src/interface/menu_shop_host.js) | Inspect, then `shop.offer`. Use `shop.sales` for the travelling merchant’s separate sale list. |
| Buy treatment or supplies | `shop.healer` and `shop.healer.review` | Buy and Services only. Preserve the itemized purchase review. |
| Inspect equipment, compare or go back | [Bag](../../src/interface/menu_bag.js) and [equipment view](../../src/inventory/equipment_view.js) | Actual equipped item, skill and weight. The item window’s X restores the Bag selection and scroll. |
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
4. For a single offer use the catalogue flow instead. Inspect opens `shop.offer`. A changed quote disables confirmation. Preserve comparisons and the destination for new [gear](equipment.md).

## Template

Use this checklist with the existing page. Copy the [synthetic host](../../qa/guide-vendors.cjs) for a test of additional inventory or eligibility. Its sample stock and prices are illustrative.

```text
[ ] Player action <browse, buy, sell, inspect or service> and existing page <ID, caller, host>
[ ] Vendor <identity, region, hours and reach> and owner <actor or household>
[ ] Offer <stable ID, label, art, count, price, disabled reason> and limit <capacity or allowance>
[ ] Selection <single or basket> and confirmation <page, quote revision, save guard>
[ ] Result <balance, item destination and receipt> and failure <no mutation, explanation>
[ ] Navigation <Back, Close, scroll, pending exit> and verification <device, control, new case>
```

## Verification

- Run `node --test game/qa/system/guides.test.cjs game/qa/rules/boundaries.test.cjs` with project dependencies available. The [trade checks](../../qa/rules/boundaries.test.cjs) exercise stale prices and buyer changes. Compare no stock, one row, a long list, insufficient funds, full inventory, a changed price and a repeated tap.
- In a registered workspace run `node game/qa/temporary.cjs game/qa/guide-preview.cjs`. The [preview](../../qa/guide-preview.cjs) renders six states with existing providers, components and styles. It writes temporary captures to `shots` and reports clipping with a nonzero exit. See [known findings](../OPEN_ISSUES.md). The samples use synthetic data and representative icons. They do not open a save, exercise purchases or replace player journeys.
- Enter from the actual NPC, check portrait and landscape touch, desktop keyboard and pointer, return focus and disabled explanations. Verify money, destination, reload and interrupted saves. Run [scope checks](../05_CODING_WORKFLOW.md#scope-based-criteria) for all affected systems.

## Decision log

- 2026-12-28. Reuse the loading cover and its retry control for audio and drawing recovery outside a menu.

- 2026-12-28. Reuse the Bag’s item sheet and Close seal for inspection over the visible Bag. Keep the navigation controls of separate reviews and profession kits.

- 2026-12-27. Use existing page families, shared rendering and host transactions. Separate full stalls from single offers when selecting the example.
