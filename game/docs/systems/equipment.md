# Equipment and crafting

[Equipment creation guide](../guides/equipment.md) · Start with the existing example before extending this system.

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#equipment-and-crafting) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Use this guide for generating, comparing and equipping gear. A preview uses an ordinary attack so two weapons can be compared under the same conditions. See [combat](combat.md) for live encounters, [inventory](inventory.md) for carried weight and [movement](../world/movement.md) for armor pace.

**Code**  [equipment_rules.js](../../src/equipment_rules.js) · [equipment_screen.js](../../src/inventory/equipment_screen.js) · [equipment_view.js](../../src/inventory/equipment_view.js) · [skill_crafting.js](../../src/economy/skill_crafting.js)

**Checks**  [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [carry.cjs](../../qa/journey/carry.cjs)

## 8. Items

You can try another weapon or put it back in your Bag while safe. Every successful change leaves the full 0.75 seconds of recovery when play resumes. The quickbar still respects the timer. An active fight or pursuit prevents the Bag from bypassing it. Casting, swimming, pending questions and a stale save still block a change.

The coordinated equipment, horse, town-interaction, appearance and deletion release is live at `f8dc391`. [Release evidence](../RELEASE_HISTORY.md#equipment-horses-and-lived-in-towns)

- **Slots:** weapon, shield, head, armor, hands, feet, cloak, ring, charm, relic.
- **Gear and repeated menu actions.** Gear shows its slot, applicable combat skill and level requirement, bonuses, weight and equipped state in a shared format. Inspect shop gear to compare it with the worn build before buying, including when short on gold. The Field Guide returns focus to the selected entry when you go back.
- **Equipment and menu controls.** Owned equipment keeps Equip and Insure beneath the stats. The Insure button shows the fee per fall and its adjacent help explains bank payment. Field Guide entries and other framed detail menus put a compact back arrow beside the title when they can return to a parent. The close button dismisses the menu. The SQL Sandbox keeps Browse tables in the toolbar.

- **Rarity** weights common 60 / uncommon 26 / rare 10 / epic 3.3 / legendary 0.7, with the top three scaling up with luck. Newly generated Masterwork equipment or equipment made of Circle VIII materials displays at Rare or higher. The initial roll still sets the physical base.
- **Weapons:** the base damage bonus is [6, 12, 20, 30, 42] by base rarity + 2 × tier + 0–3. Material, craftsmanship and enchantment contributions are stored independently. A weapon only improves its associated combat skill. The `WV` table in [game.js](../../src/game.js) lists the available variants across six combat skills. Preserve their numeric IDs. A higher displayed rarity earned through magic does not recalculate the physical base.
- **Materials:** five ranks are eligible at Circles 1, 3, 4, 6 and 8. Metal: Iron / Steel / Tempered Steel / Moonsteel / Starsteel (+0/3/5/8/11 damage or defence points). Wood: Ash / Yew / Walnut / Blackwood / Ironwood (+0/3/5/8/11). Leather: Tanned / Waxed / Boiled / Laminated / Riveted (+0/2/4/6/8). Cloth: Wool / Linen / Silk / Brocade / Quilted Silk (+0/1/3/5/7). Bone, crystal and glass retain their own appropriate shapes. Old Silvered/Gilded/Oak finishes remain recognizable on legacy equipment. Actual materials control painted icons, held equipment, paperdoll surfaces and moving outfits, preserving source shading and skin.
- **Craftsmanship:** Standard adds nothing; Fine adds 12%, Exceptional 25%, Masterwork 40% of the physical base plus material contribution, rounded up. Physical-gear workmanship never multiplies magic or economic affixes. Rings and charms retain their separate legacy Exceptional crafting rule, which increases their existing affixes by 25%. Successful crafting rolls workmanship using actual skill, query quality, difficulty and rare Pattern-page eligibility. Masterwork needs skill 70 and a fully correct answer. Material is an explicit crafting choice; armour construction includes leather, mail, plate and robes. Robes have half the generated base defence rounded up and add `3 + 2 × base-rarity index` to the Learn bonus (Common starts at 0). Each Learn point adds 0.25 percentage points to eligible RPG XP awards, up to 10% from the Learn bonus.
- **Active hand.** The stored weapon family still selects art, generation and materials. For combat the [variant lookup](../../src/techniques.js) maps 0–2, 28 and 30 to swords, 3–4 to axes, 5–6 to maces, 7, 14–16, 29 and 31 to fencing, 25–27 to archery and 8–13 to the staff family. This includes the old wand and quarterstaff. A legacy item with no numeric variant uses its original family and recognized axe or mace name. The [one-time review](characters.md) preserves pre-split handling until confirmed.
- **Spellbook.** Select the book for casting, leaving the main hand clear. Carrying it or wearing it alongside a sword does not enable magic. The book serves as a casting implement. It does not grant ordinary shield defense or improve a staff attack a second time.
- **Armor burden.** Actual equipment determines [stealth, mana regeneration and casting delay](combat.md#action-costs-and-timers). Body contributes 60% and head, hands, feet and shield each contribute 10%. Multiply by piece type. Empty slots, cloth, circlets, orbs and books contribute zero. Leather contributes 0.12, wood or studded leather 0.30, chain and coifs 0.62, and plate and other metal pieces 1.0. A complete leather kit without a shield gives 0.108. Cloaks, jewelry, appearance settings and weapons have no weight in this calculation.
- **First weapon.** The [blessed starter](inventory.md#6-death) keeps its original discipline and power. The enchanting bench excludes it. Existing improvements survive migration.
- **Magic I–V:** eligibility begins at Circles 1/3/4/6/8. Compatible weapon effects are Power, Embers, Slaying (undead), Precision, and Focus on magical implements. Armour/shields/head/hands/feet/cloaks support Protection, Warding, Vitality, Focus, Quieting and Endurance. There is one main enchantment per item. The exact values and eligibility are owned by `EquipmentRules.ENCHANTMENTS`. All offensive bonuses obey attack accuracy, the matching skill and SQL power; zero useful query power cannot inflict magical damage. Embers is 1.5× against frost creatures and 0.5× against fire creatures. Precision adds chance points before the 95% cap. Warding joins equipment defence only against magic, still capped at 60%; Vitality/Endurance raise actual maximum health/stamina through normalization, recovery and reload. Focus saves mana up to half the original spell cost. Quieting adds actual hiding-chance points before SQL scaling and the normal cap.
- **Drops:** monster/region Circle limits material ranks and maximum enchantment level. Ordinary magical-item chances by Circle are 8/10/13/17/22/28/34/40%, before bounded luck (maximum 60); luck increases the chance up to 1.5× and weights higher eligible levels, never unlocking a forbidden rank. Lower magic levels remain more common within every pool. Existing item-drop rates, boss guarantees and crafting/covert-page rewards remain. Shops provide unenchanted stock; adventuring supplies naturally enchanted equipment and crafting materials.
- **Enchanting:** approach a workbench, choose an item and a compatible effect. Application is guaranteed for the shown gold/components, with no destruction. Upgrades I–V cost 35/90/180/360/700 gold, 2/4/6/8/10 materials of Circle 1/3/4/6/8 respectively, plus 0/1/2/3/4 sigils. A different effect replaces the current enchantment at I. Exact quote, item, character and live service must still match before any charge; repeat/stale taps cannot spend twice. Magic I/II/III/IV–V promotes overall rarity to at least uncommon/rare/epic/legendary without multiplying base stats.
- **Item details:** numerical base/material/workmanship/magic/legacy/total contributions. Weapon comparison uses the current character, basic attack, actual skill/accuracy/strike count and runtime rounded damage. It shows expected damage per query, recovery DPS and net change, assuming fully correct basic SQL against an ordinary, unarmoured foe. The estimate excludes SQL time, special techniques, movement and live pressure. Weapons list their actual damage bonuses. Embers also shows the adjusted percentages against frost and fire creatures. Armour compares capped physical/magical mitigation.
- **Saved equipment.** Current-era equipment keeps its identity, bonuses and protection across saves. The item sheet lists historical-style effective bonuses under Legacy when present.

- **Armour and other gear:**
  - Armour and shields give defence.
  - Head, hands, feet and cloak give smaller defence.
  - Cloaks and wizard hats add luck or learn.
  - Thief's Gloves (30% of hand drops) add deftness, which helps stealing and half of hiding.
  - The shield slot can roll a Glass Orb or Spellbook, which adds learn.
  - Rings, charms and relics roll gold, learn or luck.

### Forge patterns

The [catalog](../../src/economy/town_trade.js) uses fixed rolls and the ordinary equipment breakdown for both preview and delivery. Basic gear starts at level 1. Regional and featured gear require level 1 through Cinderwick, 20 at Kell and Highwatch and 32 at Aldermoot. Featured equipment uses Exceptional quality. The Marsh weapons and Watch scholar’s robe use a higher base roll to distinguish otherwise identical rounded bonuses. Compare matching names by stats across all four days. Preserve the name, paid cost and individual reference price during enchantment. See [trade](economy.md#buying-and-selling) for appraisal.

## Recipes and dyes

- **Crafting** at a workbench: a query against the recipe's difficulty.
  - Failing ruins half the materials.
  - Recipes, in materials and sigils:
    - Hint Scroll 3/0
    - Healing Potion 5/0
    - uncommon gear 6/0
    - rare 12/1
    - epic 20/4
    - legendary 30/12 (circle 5+)
- **Special dyes** come in single-use vials. Take them from eligible creature loot or starter and vault chests. The Bag shows each color and quantity alongside supplies and other items. Spare equipment shares that grid. Open the named rare collection and dungeon finds there too. Use a vial on clothing, or choose weapon glow for a glowing dye. The chosen effect lasts until replaced. Older saves retain their equipped effects and receive one vial for each collected color.

## Decision log

- 2027-01-01. Keep profession tools in dedicated positions above the collection. The Bag counts worn gear at full weight.

- 2027-01-01. The Bank portrait opens equipped slots. A confirmed **Unequip and deposit** removes that physical piece and its equipped effect together. See [bank transfers](inventory.md#bank).

- 2027-01-01. Use the same Healing Potion name as the Bag for the five-material recipe.

- 2026-12-30. Let a player fit and remove gear in the paused Bag while safe. Verify both directions of the drag and retain the field delay.
- 2026-12-30. Preserve artwork families and original item IDs while deriving the active combat skill, casting role and armor burden from real gear. Include the cast and basic damage multipliers in equipment comparisons.

- 2026-12-27. Prevent new enchants on the character’s protected starter while retaining previously paid upgrades.
- 2026-12-27. Plan fixed base rolls for regional patterns and retain material, slot and equip checks.

- 2026-12-27. Use the live weapon table for variants and the equipment guide for worked examples.

- 2026-12-27. Document equipment rolls and comparison assumptions together. Keep carrying and protection rules with the inventory owner. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
