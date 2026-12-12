# Frontal equipped arm and grip

Casey approved the December 3 option 2 bent elbow with the subsequent proportion correction. This entry covers the stationary frontal paper doll, both body templates, all six outfits and the 24 primary weapons. Each equipped item retains its reviewed painting and measured handle. Resting hands, the closed book, cradled orb, shield poses and world motions retain their own registrations.

## Native coordinates

The canvas is 300 × 450, origin upper left. The right hand appears on the viewer's left. Angles below are the projected shoulder-to-elbow tilt from vertical. Use the upper arm of the actual wearer at the sleeve seam, even when exchanging outfits.

| Body | Shoulder reference | Elbow | Grip center | Upper-arm tilt | Tunic upper-arm breadth |
| --- | --- | --- | --- | --- | --- |
| Man | (104,113) | (94.2,174.1) | (129.9,188.1) | 9.1° | 22 px at y=156 |
| Woman | (116,128) | (104.0,180.4) | (131.7,191.3) | 12.9° | 17 px at y=164 |

The earlier woman's elbow was at (95.4,177.2), with a 22.7° tilt. The earlier man's projected fist spanned 29.2 px. The reviewed span is 32.2 px. Compare the open hand by anatomical landmarks. Spread fingertips and a closed fist give different bounding boxes.

## Production lookup

The [packed hand index](../../../src/artpaperhand.js) owns both the per-outfit body registrations and normalized item pivots. [PaperHand.fit](../../../src/paper_hand.js) scales the grip horizontally about x=150 with the body. Height and the vertical coordinate use native doll pixels. The [armory index](../../../src/artreviewedarmory.js) supplies the item painting, study alias, physical length and eight world projections. Its older paper angles describe the armory study. Apply the fitted pivot and angle in the [paper draw path](../../../src/painted_gear.js).

```json
{
 "canvasPx": [
  300,
  450
 ],
 "origin": "upper left",
 "fitKey": "outfit-bodyIndex-sideIndex",
 "outfits": [
  "tunic",
  "robe",
  "leather",
  "mail",
  "plate",
  "knight"
 ],
 "bodyIndex": [
  "man",
  "woman"
 ],
 "sideIndex": [
  "anatomical right",
  "anatomical left"
 ],
 "baseGripPx": {
  "man": [
   129.9,
   188.1
  ],
  "woman": [
   131.7,
   191.3
  ]
 },
 "nominalPxPerCm": 2.25,
 "frontalRotationRadians": 0,
 "productionIndex": "game/src/artpaperhand.js",
 "fitCollection": "fits",
 "itemCollection": "weapons"
}
```

## Source, pack and draw

The editable transparent [arm sheet](../../../../character-studies/production/guides/equipped-arm/raised-arms.png) contains twelve 82 × 104 columns in tunic, robe, leather, mail, plate and knight order, man then woman. Four rows hold the raised arm, its material ownership, bare closed fingers and armored closed fingers. The neutral registration begins at (70,113). The sample sword was removed from the shipping art. The mail column uses the wearer's ring sleeve. Knight's plate retains the accented upper armor.

Run `node character-studies/production/pack-paper-hand.cjs <directory-containing-sharp>` from the checkout. It reconstructs the removal masks for both sides of each original outfit, uses the two resting palm landmarks for left-side bow placement, measures eleven cross-sections of each handle and records atlas dimensions and SHA-256. Widen the body layer, fingers and socket together. Only the physical item and its own pivot determine item size, subject to paper-doll canvas clearance.

The everyday arm is removed inside its registered outline. Garment, skin and metal each take the wearer's finish. A glove or gauntlet supplies a closed foreground hand, and its resting counterpart stays on the other arm. Draw the raised arm, palm, item and crossing fingers in that order. Loose hair falls behind the upright blade. Preserve the face where broad equipment overlaps it. Shield and support gear keep their foreground order. Cloth effects follow the sleeve onto the bent arm.

## Verification

Check both bodies at native size and with enlarged elbow and palm crops, all outfits, both hand sides, skin tones, builds, dyed sleeves, gloves, gauntlets, a shield and long hair. Equip, swap, unequip and reload through the Bag. Check for a second glove below the raised arm against a bare-glove control and inspect consecutive visible blade pixels alongside long hair. Record release or review evidence against the precise source revision.

## Plate Glass Orb

The proposed frontal plate fit puts the Glass Orb and its supporting gauntlet in one painted left-hand cradle. It reuses the front plate tiles from the published carry atlas, [packed pose index](../../../src/artcharacterposes.js), and the native frontal plate base. The new [registration](../../../src/character_poses.js) replaces the original hanging forearm within the body layer. Horizontal scale follows the body build about x=150. Armor and glove finishes apply to their parts of the crop, while the glass keeps its source color. The existing painted fingers cover the glass, and the primary weapon retains its own hand. If the primary item uses the left-hand bow grip, the doll keeps that grip and the prior orb fallback.

| Body | Source rectangle in atlas pixels | Ball target in 300 × 450 doll pixels at standard build |
| --- | --- | --- |
| Man | (2, 404, 94, 130) | (185, 177) |
| Woman | (2, 270, 78, 130) | (185, 188) |

The source is `game/art/character-poses/carry-plate.webp` at `40f3b76d`, SHA-256 `653e75793da5c92de2b2d42209452f67f1eba904c32cbd645c6b0ba5dc51ab67`. The existing tunic and leather cradle and the independent world-carry registrations retain their own proofs.

The local Chromium comparison reused the archived guided-release runtime and substituted the candidate pose and frontal compositor. Both bodies were inspected in the Bag across 390 × 720, 844 × 390 and 1280 × 800. In the paired 300 × 450 man fixture with plate, cloak and right-hand sword, all 5,572 changed pixels fell within x=162–236 and y=146–258. That proof covers the new arm and orb overlap. The integrated runtime, other finishes and exact review revision remain pending. Robe, Mail and Knight’s Plate retain their earlier resting-palm placement and need separate worn fits.
