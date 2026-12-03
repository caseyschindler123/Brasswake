# Estate fence art and one-tile building setback

**Status – implementation under verification, December 3, 2026.** Main `6fbdb6d4473cd19905fbeb70bcfb90471ddfe5ae` was rechecked after the [walk-in estate release](2026-12-03-walk-in-estates-and-coastal-property.md) passed hosted verification.

## Player experience

- A north–south run uses its own raised-camera split-rail drawing. The two posts stand upright and the rails recede along the land grid. East–west runs, stall fronts, gate openings and shoreline ends align with the same timber posts and material.
- A new estate needs a complete one-tile ring outside its foundation, including the four corners. The ring has to be legal, connected dry building land. It counts toward the included yard. The existing parcel solver adds the remaining entitlement, including free coastal redistribution. Land rails follow the owned boundary beyond the walking ring. Shore edges farther out retain the existing open waterline treatment.
- Water, bog, mountain, road, protected access, other parcels and immovable obstructions in the ring reject the site. The placement ghost highlights the obstruction and explains the setback. A removable tree or rock in the ring uses the existing per-object fee and is cleared atomically on confirmation. An existing stall or working farm tile blocks a footprint change that would consume its clearance.
- Existing homes keep their exact land, fences, access, contents and farm. A new placement, paid upgrade or chosen re-site must fit the additional clearance. Reading or automatically refitting an older saved home keeps its compatibility rules. The save shape stays the same.

## Build and verification

- [x] Confirmed the preceding Pages revision and current main. Traced the side-fence skew in `scene_estates.js`, the shared `fence-kit.webp` consumer and the quote, confirmation, restore and relocation paths.
- [x] Packed a new built-in painting as the north–south rail and matching gate and terminal post. Reviewed the assembled coastal fence, corners and gates at 390×720 and 1280×800. The old horizontal sprite remains in its original orientation.
- [x] Reserved the ring before filling the starter yard and used the same checks in preview and confirmation. Clearance uses the existing component IDs, charges and save transaction. The data shape for existing homes stays the same. The free move searches additional offsets so a stall previously beside a wall can move with its animal and leave the new path clear.
- [x] Pure checks cover all 33 design IDs, six blocked ring positions, the four corners, reserved cells and a paid clearance on the walking route. Local gameplay rejected a dry foundation with water in its ring, confirmed a valid coastal cottage, and walked the full perimeter with the joystick in all three browser profiles. The prior-cottage in-place refit and obstructed-stall move also passed in those profiles.
- [ ] Run the applicable exact-commit matrix and publish with the standard release workflow. Verify the public commit, HTML and side-fence image, inspect the live setback and an older parcel, then close the release record.

The stride-based production-map sample found 387 coastal cottage anchors, 243 homestead anchors, 265 great house anchors, 115 manor anchors and 160 castle anchors. It also found 2,097 inland castle anchors and 64 spaced castle examples. These figures are sampled placement candidates before player claims. They use the complete setback and reachable-gate rules.
