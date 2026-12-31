# Houses and furnishings

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#housing-and-furnishings) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A home belongs to a household. Moving a table or replacing a building must preserve the objects on display and who owns them. See [professions](professions.md) for plots and [prices](economy.md#9-spending-the-sinks) for blueprints and upgrades.

**Code**  [estates.js](../../src/estates.js) · [housing_furnishings.js](../../src/world/housing_furnishings.js) · [furnishing_geometry.js](../../src/world/furnishing_geometry.js) · [menu_housing.js](../../src/interface/menu_housing.js) · [scene_estates.js](../../src/scene_estates.js)

**Checks**  [world.test.cjs](../../qa/rules/world.test.cjs) · [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs)

## 10. Houses

- **Buying.** Each of the eight architects sells four original home designs in the local style. The Aldermoot architect also sells the castle. Buy a blueprint from your purse and bank, then open it from your bag. Drag the translucent home onto legal countryside. Each tree or loose rock moved for construction costs 100 gold. Water, bog, mountains, paths, towns and fixed objects block construction. The confirmation shows the total before spending.
- **Walk-in homes.** Walk through the door as it opens. The roof lifts and the near wall drops to a 0.48 m sill. Room dividers retain 0.64 m of height. The visible floor changes when the player’s feet reach the framed stair opening. Rear walls keep their full height. Pictures, lamps and other wall furniture retain their original mounting plane. The cutaway follows the painted foundation. The cottage is 5×5, the homestead is 7×6, the great house is 9×7, the manor is 12×9 and the castle is 18×14. A great house has two floors. A manor and the castle have three, linked by physical stairs. The castle is a single roofed keep with an enclosed great hall on its ground floor. Newly constructed player homes have empty rooms ready to furnish.
- **Open ground.** A new home requires a one-tile dry, buildable setback on every side and corner and a clear approach to the door. The ground stays open and there is no yard purchase. At the home, choose a separate square to till or a site for a stall. An in-place house upgrade previews the price difference and any construction clearance.
- **Existing homes.** Earlier homes retain their contents, registered plots, cultivated crops, bought stalls and valid saved positions. Saved parcel limits remain readable for compatibility. They no longer enclose or reserve the ground. A smaller historical house can update in place if its foundation and approach fit. When the site is constrained, preview free relocation with its crops and stalls. [Save compatibility](../systems/saves.md)
- **Home features and fittings**
  - a chest (10–40 slots through manor, 60 in the castle) whose contents survive death and are shared by all your characters
  - a bed for full health once fitted
  - a trophy shelf
  - paint
  - an optional teleport pad (1 rune)
- **Upgrades:**
  - The feather bed grants one hour of rested XP bonus. Rest and study each add 2.5%. Learning equipment adds up to 10%. The combined bonus is capped at 12.5%.
  - The garden gives 2 food and 2–3 of the region's material once a day.

### Player furnishings

**Stone counters.** Cinderwick and Aldermoot Stonemasons offer the Marble plinth for 95 gold, Carved stone bench for 145 and Marble fountain for 360. Purchases enter the furnishings bag. Show local blueprints opens the Architect’s service with its usual local design and eligibility checks.

New houses start empty, with their architecture and stairs ready. Visit the regional woodworker through the town shop, then choose **Furnish** inside a house. Tap the floor or wall to aim, or select a tabletop or shelf. Rotate, nudge and check the preview before placing. Recover a small or obscured item from **On this floor**. Moving a table carries its contents. Picking it up offers to pack the complete group.

Existing houses keep their fitted rooms and previously purchased upgrades. Household storage stays accessible inside empty houses. A placed bed enables sleep, and the crafted study shelf enables study. The display retains the exact item, its condition and ownership. Stacked goods return to their original inventory family and quantities. Items that move to recovery during replacement or abandonment are available under **Household recovery** in the Bag.

## Entrance and recovery

**Walk-in estates.** Each blueprint keeps its registered door aperture, footprint and floor profile. The diagonal renderer paints walls, roofs, stairs, stall rails and crops on the same surface coordinates. Placement quotes the footprint and one-tile construction clearance against actual world obstacles, house/stall approaches and registered farm squares. Only the physical buildings and farm installations claim ground. Device saves may still carry historic land and gate data. Those fields have no part in placement, rendering or collision. The saved home supplies the instance and origin. Layout 2 uses the town cutaway and stairs on the surface map. Estate-aware progress saves home, layout, local floor position and exterior landing. Prior interior positions recover to a safe landing after conversion. Relocation preserves household contents and moves crops, furrows, worker assignments and stalls with the home.

**Household entry.** On a cold load, the scene checks a safe ground position before creating the player and restoring the saved floor. Respect ground-floor furniture and reserve stair treads until the arriving player has an approach direction. The interior tests exercise this order without a prior player.

**Coastal estate recovery.** The restore path checks open sea, water beneath raised terrain and freshwater landworks before placing an existing estate. It uses the normal estate siting check to recover the foundation, entrance and attached plots and stalls on dry ground. Recovery stays on the recorded landmass when the saved origin is on land. An origin in open water searches for a usable shore, preferring the recorded region.

**Household furnishings.** Homes own a versioned placement list with character ownership, exact inventory payloads and floor-local transforms. Tabletop and shelf placements reference a parent and a named support. New homes initialize an empty list, and existing houses retain the legacy layout on first edit. Account normalization retains world-level recovery even after the world has zero homes. A furnishing transaction replaces affected home and recovery records so a failed device write restores the inventories and scene state together.

## Support geometry

[Furnishing geometry](../../src/world/furnishing_geometry.js) measures in tiles from the center of the base. Check every corner of a prop against its named support. Turn the base, support and contents together in quarter turns. Rugs and supported props add no floor obstacle.

## Weapon racks and armor stands

Buy **empty** display kits at a woodworker. The rack goes on a wall and the stand goes on the floor. Choose the finish for its appearance. It changes neither equipment statistics nor a specialist’s price for the displayed item.

| Finish | Weapon rack | Armor stand |
| --- | ---: | ---: |
| Oak | 500g | 1,500g |
| Ornate | 2,500g | 5,000g |
| Masterwork | 5,000g | 10,000g |

The three painted finishes are oak, red walnut (Ornate) and gilded blue-black wood (Masterwork). The rack and weapon follow the wall angle together. Armor sits on the shoulders with the pedestal visible below the hem.

Choose **Furnish** inside the home. Place the kit, then open **Furnish** again and choose **Fit gear to** for that fixture. The placing character must own the fixture. Choose an unequipped weapon or torso armor of the matching type in that character’s Bag. A displayed item leaves the Bag, so a shortcut stays in its slot and cannot equip it. A second fit returns the original item before the new layout is installed. Take an individual item down or confirm packing the entire linked group. Return needs room for the contents. Stale choices, a wrong floor or another owner cannot exchange items.

The [furnishing rules](../../src/world/housing_furnishings.js) store the complete item as a linked placement on the same floor. Stats, protection, theft, original purchase and identity travel with it. Moving or packing includes its support. Household recovery uses the same payload. The [custody checks](../../qa/rules/boundaries.test.cjs) cover full Bags, stale actions and refitting.

### Display artwork

The [scene painter](../../src/scene_estates.js) loads the [transparent fixture sheet](../../art/estates/household-displays.png) on first use. This 1536 × 1024 RGBA PNG ships unchanged in the [packed inventory](../../../arttools/packed_manifest.json). Its SHA-256 is `a9a20264d27806fcb69d61f1b19bea840abdc5bcdd1e5cd1382e314a58f3d255`. The 512 px columns follow the finish number in `mount-weapon-0` through `mount-weapon-2` and `mount-armor-0` through `mount-armor-2`. Each plaque uses 480 × 272 px starting at (16, 48) within its column. Each stand uses 384 × 632 px starting at (64, 336).

Keep the equipment as a separate [inventory painting](../../src/character_portrait.js) so changing the fitted item replaces only that layer. The broad axe faces blade up. Turn the crossbow sideways. A robe covers the outer hanger ends above row 184 of the stand crop. The pedestal remains full width. The dark wooden wand has low contrast on oak. The [projection tests](../../qa/rules/graphics.test.cjs) check the four wall turns, crops and independent layers. The [coastal cottage journey](../../qa/journey/shore.cjs) fits a broad axe, swaps it for a crossbow and fits a robe through Furnish, checking the saved inventory.

## Decision log

- 2026-12-31. Use the painted fixtures with separately fitted equipment and the original household ownership and recovery rules.

- 2026-12-30. Separate the price of collectible display hardware from equipment appraisal and keep each displayed original in household custody.

- 2026-12-28. Use the shared stair drawing and cutaway heights in walk-in homes. Preserve the original save position during a climb and every owner-selected furnishing.

- 2026-12-28. Use low occupied edges for walk-in player homes. Retain the saved backing walls, stairs, floor assignments and owner permissions.

- 2026-12-27. Plan identical stone furnishings and local Architect access at the two stone counters.

- 2026-12-27. Record rotation and support geometry checks.

- 2026-12-27. Distinguish available fittings from the contents of a new home. Check restoration on both empty and fitted floors. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
