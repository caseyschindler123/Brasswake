# Two-body character art

Use the [current character register](../../game/docs/character-assets/README.md) for fit selection. The full-figure and extracted-hair recipes below reproduce earlier source packets. The current renderer composes fitted identities, wardrobe, material ownership and the [equipped arm](../../game/docs/character-assets/measurements/frontal-equipped-grip.md) on the underlying body. Replay the owning packer for the specific layer.

## Original full-figure production pass

This pass used the approved lean man and woman with their original curly and tied-back hair. It contains tunic, split robe, leather, mail, standard plate and Knight’s Plate. Each outfit has 128 unique walk and run paintings across the two bodies, five painted views each for standing and sitting, and two separately painted frontal dolls. The renderer mirrors the appropriate half-stride and restores the anatomical grip after mirroring. The packer registers sole points on the painted contours using the fitted gait as a guide. The renderer uses those points for visible contact and equipment alignment while retaining the existing stride and projected clearance.

The color and finish-mask bands share each packed page. Cloth dye, leather and metal finishes, skin and hair color reuse the paintings. Fixed fittings keep their paint. Held items, shields, jewelry and named slot items use the game catalog. The six fitted outfits now serve every human character. Build widths follow the bodies and equipment sockets while the original skull scale stays fixed. Combat preserves the fitted 12-phase body poses and item sockets and draws colors sampled from these outfit paintings. The separately painted side action sheets remain source studies.

The hairstyle rebuild retains the original short hair and ponytail figures and adds shoulder-length and loose long figures. New paintings include the hair, neckline and clothing contact in each full pose. The renderer selects the body page and applies hair, skin and clothing colors through material masks. Frontal portraits derive from the complete dolls.

The shaggy cut and low braid use an extracted strand sheet with five world views and a separate frontal doll fit for each cut. The existing full painted pose supplies the face and body. A separate atlas holds the seven headwear shapes in both diagonal views. Sides, back, front and paper dolls retain their measured fittings. The shared head anchor sets size and position, and the crown fit controls which hair edges compress under enclosing items.

The fishing cast opens a query sheet. Production and gathering interactions also use their existing query interfaces. World workers that carry a book, hammer or staff keep those existing attachments. The production pass adds no new world interaction states.

## Replay the original source packets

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
## Cloth Hood fitting

For the Cloth Hood, restore the archived shell and front-quarter lining, then fit the lower folds to each rear-quarter shoulder. See the [worn shoulder guide](../../game/docs/character-assets/measurements/cloth-hood-shoulder-fit.md). Use a fresh output directory for the replay.

```sh
python character-studies/production/restore_cloth_hood.py <reviewed-coif-packet> <four-headwear-fits-archive> <output-packet>
node arttools/install_six_character_pack.cjs <output-packet> --check
```

## Body material and cape proofs

The released character renderer uses native-pixel ownership masks for linen, exposed skin and protected details. The tunic and robe traces are measured on their own source paintings. The registration tool transfers those boundaries to each body and movement frame. Edge refinement is limited to the immediate contour. The game decodes the resulting mask when it loads a painted frame. The same mask drives ordinary dye and cloth effects.

Run `python character-studies/production/body-materials.py` with Node, Pillow, NumPy and OpenCV available. Inspect the original cloth beside a saturated dye on both paper dolls. Check the split hem over the trousers, protected belt, sleeve rolls, crook of the elbow, wrists and knuckles. Compare the fitted face and exposed arms in town lighting. A shared appearance identifier proves identity routing, but a proof must also show the rendered pixels. The baked set covers tunic, robe, leather and mail in the doll, still poses and locomotion. Combat garment layers have their own source masks.

Build each cape from two registered pieces. The back drape uses uninterrupted cloth from the painted garment. The travelling drape uses the robe folds in `travelling-cape.py`. For the front mantle, `cape_mantles.py` records the clasp centre, both shoulder edges, neckline opening and folded edge from each original inventory painting. The two production packers add its colour and material rows to the corresponding drape atlas. Register the fastening at the collar and let the folded panels cover the outer shirt seam. The loose hair pass covers the mantle, and the far half of the mantle turns out of view in profile. The royal and relic hems reach about knee level on the standing doll.

For approval, show long hair on both bodies, then repeat with a ponytail and short hair so the painted neck opening and garment overlap can be seen. Compare worn and unequipped frames on the same native-pixel origin in all eight directions through each authored walk and run phase. On front and profile views, opaque body pixels below the shoulder panels retain their original paint. Rear views show the back drape above the torso, with hair, held gear and the moving arm contours visible. A named NPC who wears the same layer needs a new movement comparison.

## Integration of reviewed fit layers

The six-profile packet is the base for the final integration. After installing the reviewed hood packet, restore the dark man's frontal cap and the photographed compressed shaggy locks from its selected worn comparison. Then append the reviewed grip layers. The cap restoration checks out the original painted tile by immutable Git object. The ordinary verification command uses the checked-in masks and runs without Git history.

```sh
python character-studies/production/verify_leather_caps.py --restore
python character-studies/production/pack_paper_grips.py --install
python character-studies/production/verify_leather_caps.py
python character-studies/production/pack_paper_grips.py
python character-studies/production/pack-shoulders.py
node --test game/test/fitted-head-integration.test.js
```

The release carries 577 fitted entries. The original 564 include six rear hood linings. The additional entries comprise twelve registered paper-doll hand components and one historical covered-hair correction. The latter applies only to the dark man's frontal doll wearing the Leather Cap with shaggy hair. The selected study includes the ring of hair at each ear. The surviving free-hair, hood and coif layers retain their own registered paint.

The earlier plate study register describes 20 single-hand, pole and bow fits for the two authored standard plate wearers. Resolve an equipped item through its armory study ID. Four stacked-hands/crossbow studies use separate two-handed poses. All 24 primary items now take their frontal equipped pose from `ArtData.paperHand`. The earlier `paperGrips` data retain their study scope. The motion bank covers 768 authored walk/run frames across the six clothing families. Each frame carries distinct foreground shoulder and old-head-removal masks. The eight painted side-hair joins extend the compressed hair behind the moving near shoulder.
