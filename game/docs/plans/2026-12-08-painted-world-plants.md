# Painted world forage and farm crops

**Status.** Implemented locally for the combined release. Based on d645938b4b3a753029930e6f81a9c422d565eb9b. Creative sign-off and combined verification are pending.

## Audit

| Game surface | Baseline source | Planned artwork |
| --- | --- | --- |
| Wild oats, six other wild crop shapes and Ember Pear | Eight flat canvas recipes in `FarmArt`; straight stems, repeated leaves and flat fruit or seed shapes | Unique mature cels selected by the existing crop IDs. The oat panicles hang from separate grain stems with a low rooted cluster. |
| 24 harvestable fungi | Flat shelf, cup, cap, chimney and coral constructions shared across species | Individual silhouettes and natural light, including thin brackets, flared cups, clustered caps, teeth and gills. |
| 24 other harvestable plants | Four berry, sprig, rosette and wrack constructions shared across species | Individual painted forms with readable leaves, fruit, flowers or shoreline fronds. |
| Town nursery teaching bed | Shared cabbage scenery from the places atlas | Two rooted young clumps flank a newly sprouted row at the existing nursery position. The teaching lesson remains a supplied bed. |
| Owned farm plots | Six household crop shapes; Oats and Hill Carrot had two paintings each; Silverthorn and Duskflower fell back to flat canvas forms. The other crop stages shared a resized image. | Four individually painted stages per crop at the existing elapsed-time thresholds; the world-plot and diagonal row paths share the same cells. |
| Herbalist’s Atlas, inventory and lesson rewards | Separate guide plates, inventory surfaces and profession behavior | Existing guide plates, discovery, inventory, crop yield and XP rules. Farm plot portraits show the same growth stage as the world crop. |

Decoration at homesteads and on dungeon floors has separate world-object IDs and can be checked as a control. Preserve world interaction bounds, existing profession records and v10 state.

## Milestones and acceptance

1. Inspect all 56 world species and four visible stages of all eight crops at atlas and game scale. Record precise originals, selected cells and packed hash.
2. Capture the dedicated oats verge, a coastal plant, a fungus, the town nursery and an owned parcel in the baseline and candidate at 390 × 720 and 1280 × 800. Use a local save fixture for the owned crops and validate the revealed regions through the actual renderer.
3. Replay the source packer, validate every world ID and growth slot, check packed and offline integrity, and run affected farm, ecology, journal and Reid checks. Reuse standard tests for the gate, crop maturity and state.
4. Present creative proof to the Coordinator. Register the scoped source with its combined prerequisite after creative sign-off and local checks. Publication remains with the combined release.

Source receipts and the pinned packer are [in arttools](../../../arttools/farm_plant_art_sources.json). The [wild forage placement plan](2026-12-08-town-wild-forage.md) owns location and habitat rules.

## Source and layout

Eleven sheets from the included image tool supplied the selected art. The receipt stores original filenames, SHA-256 values, source rectangles and prompts. The new atlas fits each silhouette in a 96-pixel cell with ground contact at (48, 84). The rooted contact follows the foliage down to soil or bark. Open plots retain two planted locations in the furrow and a single location for Ember Pear. Bark remains visible under bracket fungi such as Oyster, Turkey Tail and Artist’s Conk. The nearby leaf reveal keeps the active wild contact visible, including Reid’s dedicated lesson patch at its original spot. The legacy static scenery remains with its original atlas.

Replay `python -I arttools/farm_plant_art.py --raw-dir <original-image-directory>` with Pillow 13. The source images stay local and the generated cells resolve through the existing stable IDs. Separate billed generation cost was zero.
