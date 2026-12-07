# Player house furnishings

Published December 7, 2026 UTC. New builds start empty and regional woodworkers supply the furnishings. The shared placement system preserves inventory records and quantities. [Overnight Iteration release record](../RELEASE_HISTORY.md#overnight-iteration)

## Milestones

- Separate new empty construction from fitted legacy homes. Preserve original partitions, installed benefits, paint, stored gear and saved floor.
- Add regional shop stock and route item transfers through the character's existing inventory families. Coordinate shared support dimensions and quarter-turn transforms with World Interiors.
- Add floor, wall and support placement, previews and recovery. Verify attached pieces, ownership, movement, stair approaches and save rollback.
- Exercise purchases and editing in a browser using the player controls. Capture an empty house, the cup preview and the table with its cup after placement. Exercise reconnect-free play after a verified offline download.
- Record local evidence and queue the housing commit with its explicit geometry dependency. Release verification belongs to the Coordinator.

## Woodworker catalog

Each regional shop carries the common stock and its own local piece. Prices use carried gold. Purchased quantities appear under Furnishings in the Bag.

| Stock | Price | Placement |
| --- | ---: | --- |
| Wooden cup | 8 | Floor or support |
| Stool | 20 | Floor |
| Chair | 32 | Floor |
| Woven rug | 45 | Floor |
| Wooden chest | 55 | Floor |
| Shelf | 60 | Floor, two named shelves |
| Bench | 65 | Floor |
| Dining table | 90 | Floor, tabletop |
| Writing desk | 120 | Floor, desktop |
| Bed | 160 | Floor |
| Framed landscape | 48 | Wall |
| Tallyport tally desk | 140 | Floor, desktop |
| Brackwater reed basket | 38 | Floor |
| Haverly wool rug | 68 | Floor |
| Four Fords traveller’s bench | 84 | Floor |
| Cinderwick copper lamp | 72 | Floor, wall or support |
| Kell bookstand | 88 | Floor, two named shelves |
| Highwatch weather chart | 74 | Wall |
| Aldermoot seal desk | 175 | Floor, desktop |

### Item catalog coverage

Picking up an item returns it to its original inventory family. The editor lists stack quantities and allows placing one or more in the same display. A deed, power scroll or equipment piece occupies one placement.

| Carried item | Eligible keys and variants | Geometry and art |
| --- | --- | --- |
| Equipment and physical trophies | Every unequipped inventory record, including all weapons, shields, armor, headwear, gloves, boots, cloaks, rings, charms, relics, unique gear and physical rare finds | Floor or a fitting support. Weapons use a long footprint. Large gear uses a wide footprint. Equipment retains its art key and full item record. |
| Woodworker stock | All common and regional rows above | Furniture uses the house's regional fittings and shared support art. Portable goods use their painted icon or painted cup. |
| Carpentry | Crafted chest, feather bed, study shelf | Floor. A new house applies the corresponding benefit while the piece is placed. |
| Food and fish | Meat, fish, fine fish, marsh pike, cheese, pie, honey, cider, loaf, eggs, herbs, apple, chicken | Floor or support. Painted food icon. |
| Medicine | Bandage, healing draught | Floor or support. Painted roll or bottle. |
| Materials | Eight regional crafting materials, hides, Brass Sigils | Floor or support. Painted materials or a material bundle. |
| Dyes | Every named dye in the existing dye catalog | Floor or support. Bottle footprint. |
| Farm inventory | Seed and crop stacks for every crop registered in Farm | Floor or support. Painted seed or produce icon. |
| Pages and scrolls | Every carried page ID, power scroll instance, Scroll of Study and prepared scroll | Floor or support. Painted scroll. |
| Deeds and utility tokens | Every shape/material deed and estate blueprint, bless deed, teleport rune, hint key | Floor or support. Painted deed, rune or key. |

Equipped items appear after being taken off. Gold, unlocked abilities, owned mounts and non-inventory collection records remain in their existing systems.

## Save and recovery rules

- New construction initializes an empty versioned placement list. Old homes retain their legacy fittings and installed benefits. Their first furnishing edit records that legacy origin so a second load reconstructs the same room.
- A placement carries the originating inventory family or complete record and the character UID. Changing a support moves all attached pieces. Packing an occupied support returns the full group together after checking space and ownership.
- Upgrading a footprint shows how many new placements will go to recovery before construction. Abandoning a house puts its placements and shared chest contents in world recovery. The atlas returns to its uninstalled state. A house providing farm storage, plots or stalls must stay available for those records.
- Recovery remains in the Bag after the last house is gone. A character can retrieve their own placed items and shared chest items. Failed writes, stale saves and insufficient capacity leave the source and destination consistent.

## Repeatable local walkthrough

From `game/`, set `PLAYWRIGHT_BROWSERS_PATH` to the installed browser directory, `BW_TEST_PORT` to a free localhost port, and `BW_UI_SUITES` to `["housing-furnishings"]`. Run `npm run build` and `npx --no-install playwright test --grep "household furnishings"`. For a portrait WebKit offline run, set `BW_HOUSING_PORTRAIT=1`, `BW_HOUSING_OFFLINE=1` and add `--project=phone-webkit`. The browser fixture prepares a safe site and an exact sword, then uses the player-facing shop, placement and recovery controls.

## Local verification

- Full core verification passed with `npm run verify -- --defer-ui`. Final source also passed the isolated build and 53 focused geometry, housing, movement, service and compatibility tests during development.
- The browser walkthrough passed in desktop Chromium, 844×390 Chromium, 390×720 Chromium, and 390×844 WebKit. The WebKit run downloaded the offline copy, reopened with network access disabled, and completed pickup, estate upgrade, abandonment and recovery. Phone dimensions were emulated.
- The walkthrough uses an actual deed to build an empty home, purchases furnishings, anchors a cup, rotates and moves its table, mounts wall art, and compares the original and recovered sword record. It checks failed writes, full bags, funds, and recovery after the final house is removed.
- The empty house, cup preview and anchored cup were captured and inspected on desktop and phone. The browser report includes the two sword records.
