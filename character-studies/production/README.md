# Two-body character art

This pass uses the approved lean man and woman with their original curly and tied-back hair. It contains tunic, split robe, leather, mail, standard plate and Knight’s Plate. Each outfit has 128 unique walk and run paintings across the two bodies, five painted views each for standing and sitting, and two separately painted frontal dolls. The renderer mirrors the appropriate half-stride and restores the anatomical grip after mirroring. The packer registers sole points on the painted contours using the fitted gait as a guide. The renderer uses those points for visible contact and equipment alignment while retaining the existing stride and projected clearance.

The color and finish-mask bands share each packed page. Cloth dye, leather and metal finishes, skin and hair color reuse the paintings. Fixed fittings keep their paint. Held items, shields, jewelry and named slot items use the game catalog. The six fitted outfits now serve every human character. Build widths follow the bodies and equipment sockets while the original skull scale stays fixed. Combat preserves the fitted 12-phase body poses and item sockets and draws colors sampled from these outfit paintings. The separately painted side action sheets remain source studies.

The hairstyle rebuild retains the original short hair and ponytail figures and adds shoulder-length and loose long figures. New paintings include the hair, neckline and clothing contact in each full pose. The renderer selects the body page and applies hair, skin and clothing colors through material masks. Frontal portraits derive from the complete dolls.

The shaggy cut and low braid use an extracted strand sheet with five world views and a separate frontal doll fit for each cut. The existing full painted pose supplies the face and body. A separate atlas holds the seven headwear shapes in both diagonal views. Sides, back, front and paper dolls retain their measured fittings. The shared head anchor sets size and position, and the crown fit controls which hair edges compress under enclosing items.

The fishing cast opens a query sheet. Production and gathering interactions also use their existing query interfaces. World workers that carry a book, hammer or staff keep those existing attachments. The production pass adds no new world interaction states.

## Rebuild and inspect

Run from the repository root with Node, Python and the packages in [requirements.txt](../requirements.txt). The original [source receipts](sources.json) identify the approved paintings and guides. The [hairstyle receipt](hairstyle-sources.json) records the new full figures and the exact action reference images and positions. The archived references are part of the input.

```sh
python character-studies/production/pack-movement.py work/painted-character-packet
python character-studies/production/install.py work/painted-character-packet
python character-studies/production/pack-hairstyles.py character-studies/production/hairstyle-sources.json <source-archive> work/painted-cuts --install
python character-studies/production/pack-action-finishes.py
node arttools/check_packed_art.js
python character-studies/production/movement.py work/painted-character-review E
```

For the fitted hair and headwear atlases, supply the archived files named in [the hair receipt](../../arttools/fitted_hair_sources.json) and [the headwear receipt](../../arttools/fitted_headwear_sources.json). After installing the game's Playwright Chromium browser, use the commands below to compare the atlas files and generated indexes to the tracked versions. Omit `--check` when intentionally installing a revised, reviewed atlas.

```sh
node arttools/fitted_hair_pack.cjs <source-archive> --check
node arttools/fitted_headwear_pack.cjs <source-archive> --check
```

Substitute `SE`, `NE`, `N`, `S`, `W`, `SW` or `NW` for the last argument to capture that heading. The strict pack requires all outfit families, movement cells, everyday poses and dolls. The install writes the runtime index, WebP pages and the packed-art manifest. The initial pack adds approximately 4.6 MB of compressed art and keeps the fitted source and composed-frame cache limits. [Equipment coverage by stable ID](equipment-coverage.json) is regenerated with `node character-studies/production/inventory.cjs`.
## Body material and cape proofs

The local portrait candidate uses native-pixel ownership masks for linen, exposed skin and protected details. The tunic and robe traces are measured on their own source paintings. The registration tool transfers those boundaries to each body and movement frame. Edge refinement is limited to the immediate contour. The game decodes the resulting mask when it loads a painted frame. The same mask drives ordinary dye and cloth effects.

Run `python character-studies/production/body-materials.py` with Node, Pillow, NumPy and OpenCV available. Inspect the original cloth beside a saturated dye on both paper dolls. Check the split hem over the trousers, protected belt, sleeve rolls, crook of the elbow, wrists and knuckles. Compare the fitted face and exposed arms in town lighting. A shared appearance identifier proves identity routing, but a proof must also show the rendered pixels. The baked set covers tunic, robe, leather and mail in the doll, still poses and locomotion. Combat garment layers have their own source masks.

The travelling cape uses an uninterrupted cloth panel sampled from the unoccluded folds of the paper-doll robe. Its source recipe is `travelling-cape.py`. The fitted collar follows the pose and the hem trails during movement. Front, front-quarter and profile views put the cape under the assembled actor. Rear views put it over the torso and under the head and held gear. Keep arm and hand silhouettes out of the cape artwork. Compare equipped and unequipped figures on the same native-pixel origin through all eight walk and run phases in all directions. Fully opaque front and profile pixels should match exactly.
