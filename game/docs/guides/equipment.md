# Add a weapon, armor or enchantment

[All guides](README.md) · [Equipment and crafting](../systems/equipment.md) · [Combat](../systems/combat.md) · [Inventory](../systems/inventory.md) · [Trade](../systems/economy.md)

## Choose a starting point

Start with the closest item a player can already obtain. Trace its source through `makeItem` in [game.js](../../src/game.js) and [EquipmentRules](../../src/equipment_rules.js). Keep the instance `id` separate from its design and from `equipment.v`, the saved format version.

| Change | Where to start | What to carry through |
| --- | --- | --- |
| Weapon shape | Copy a `WV` row with the same motion. Longsword uses `{ v: 1, n: 'Longsword', w: 'swords', k: 'sword', s: 'swing', g: 1 }`. | Reserve an unused variant `v` across gameplay and art. Check the skill `w`, minimum grade `g`, icon and material pool. A forced variant must survive every filter before selection. |
| Armor | `GN.armor` picks by grade. `craftShapes` and `craftTemplate` supply workbench choices. | Follow `options.archetype` through icon, defense, Learn and material inference. Check [outfit resolution](../../src/character_identity.js) against the stable base name. Metal body armor also affects movement. |
| Bonus or enchantment | Follow `power` from `ENCHANTMENTS` through eligibility, `breakdown` and `attack`. | Set the stat, five levels, compatible slots and skill exceptions. Wire a new stat into its real consumer and comparison. Keep quote validation and payment together at the workbench. |

For each new shape, register its [fit](assets.md) before drawing. Add its variant and skill or normalized shape name to [ItemMass](../../src/item_mass.js) with grams and a supported material. Check `price`, `worth` and insurance in game.js. A positive integer `shopBasis` caps appraisal at three quarters of that basis, rounded down. Preserve it through changes to the same item.

## Worked example

Use these existing designs in a disposable localhost player check with a normal roster. The fixed roll selects the lowest base and Standard quality. These calls construct samples without adding them to the Bag.

```js
const sample = { source: 'shop', random: () => 0, luck: 0 }
const sword = window.__bw.makeItem('uncommon', 3, 'weapon', 'swords',
  { ...sample, id: 'test-blade', variant: 1, material: 'steel' })
const robe = window.__bw.makeItem('rare', 3, 'armor', null,
  { ...sample, id: 'test-robe', archetype: 'Travelling Robe', material: 'linen' })
```

- **Longsword** starts at `12 + 2 × 3 + 0 = 18`. Steel adds 3 for `stats.dmg = 21`. Power I adds 3 more for a **24% weapon bonus** on swords attacks. It contributes nothing to fencing. At 99% of 1,430 g the sword weighs 1,416 g before and after enchanting.
- **Travelling Robe** starts at `11 + ceil(3 / 2) = 13` defense. The robe halves that to 7 rounded up. Linen adds 1 for 8 defense. The Rare base gives 7 Learn. Verify the [robe cut](../character-assets/gear.md#travelling-robe) survives the material change. The forced archetype isolates the workbench rule. It does not demonstrate merchant availability.

## Template

```text
[ ] Copy <existing item> from <loot, merchant, recipe or reward>. Player action <...>. Refusal <...>.
[ ] Slot <...>. Instance id <...>. Weapon v/w/k/s/g or armor archetype <...>. Base name <...>. Icon <...>.
[ ] Circle <...>. Base rarity and roll <...>. Material family/rank <...>. Quality <...>. Expected breakdown <...>.
[ ] Effect id/stat <...>. Levels I–V <...>. Eligible items <...>. Cap <...>. Quote, cost and stale result <...>.
[ ] Matching attack or incoming hit <...>. Mismatch <...>. Zero SQL power <...>. Comparison value <...>.
[ ] Base grams × material percent <...>. Price, resale and insurance <...>. Equip requirement <...>.
[ ] Register id and evidence <...>. Bag, bank, doll, field and action fit <...>. Unchanged control <...>.
[ ] Saved inventory id and equipped reference <...>. Older item <...>. Reload and restore result <...>.
[ ] Rule test <...>. Real player journey <...>. Failure caught <...>. Captures and device limits <...>.
```

## Verification

1. Extend [rule checks](../../qa/rules/boundaries.test.cjs) with the calculated totals. Test a wrong skill and zero query power. Compare physical and magical hits with Warding at the mitigation cap. Change the item after `enchantQuote` and prove the stale confirmation spends nothing. Replacing an effect starts at I.
2. Follow [carry checks](../../qa/rules/carry_load.test.cjs) and the [Bag journey](../../qa/journey/carry.cjs). Acquire through the intended route, inspect, equip, compare and use the item. Count its mass once. Confirm an unaffordable purchase leaves both inventories unchanged. Inspect the [menu](menus.md) on phone and desktop.
3. With [synthetic saves](../systems/saves.md), reload and export/restore. Match `S.eq[slot]` to one `S.inv` entry. Check protection and totals. Pass an older physical item through `migrate` twice and verify its legacy stats survive exactly once. Follow the [scope checks](../05_CODING_WORKFLOW.md#scope-based-criteria).

## Decision log

- 2026-12-27. Pair fixed Longsword and Travelling Robe rolls with acquisition, fitting and recovery checks for future equipment changes.
