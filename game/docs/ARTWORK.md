# Artwork

[Asset production guide](guides/assets.md) · Start with the existing example before extending this system.

Use this page to find the source, fit and approval for a change. Paths start at the repository root. Each file stays with the tool or record that owns it.

Follow the [authored image rule](03_ART_STYLE.md#authored-images) for every in-game image. The [weapon rack and armor stand register](systems/housing.md#weapon-racks-and-armor-stands) covers the six fixture paintings and their fit with separate inventory art.

## Find the design

| Subject | Start here |
|---|---|
| People, clothing, weapons, portraits and riders | Open the [character register](character-assets/README.md) first. Follow the subject’s measurements and [renderer revision](character-assets/renderer-revisions.md). |
| Armed movement and casts | [Field movement](character-assets/field-movement.md) records the fitted sources and [recovery command](../tools/characters/field.cjs). Keep field pairs under `game/art/characters/field/`. |
| Animals and monsters | Use [creature animation](CREATURE_ANIMATION.md) for the family, gait and anchors. Check the [mount fit](character-assets/measurements/mounted-field-fit.md) for riders. |
| Scenery, buildings and props | Use [art direction](03_ART_STYLE.md), the [town](TOWN_DESIGN.md) or [dungeon](DUNGEON_DESIGN.md) guide and the [owning packer](../../REBUILD_ART.md). |
| Outdoor plants and tree silhouettes | See the [seasonal vegetation inventory](03_ART_STYLE.md#static-seasonal-vegetation) for habitat, seasonal paint, collision role and cost. The [generated cut register](../src/artlandscape.js) owns bounds and feet. |
| Approved examples and unresolved issues | Follow the [review protocol](ART_REVIEW_PROTOCOL.md). Match the exact revision, pose and view before relying on a prior approval. |

## Where files belong

| Material | Home and handling |
|---|---|
| Original artwork and private studies | Keep the private source library outside the game checkout. Preserve original names, folders, ignored inputs, licenses, prompts, masks, motion sources, viewer and approval evidence together. Keep private locations out of Git. |
| Tracked templates and evidence | Keep [character studies](../../character-studies/README.md), fitting records in [character-assets](character-assets/README.md), [reference material](reference/) and [test controls](../qa/rules/reference/) at their recorded paths. Preserve earlier revisions for comparison. |
| Recipes and input records | [arttools](../../arttools/) contains packers and manifests. [Character tools](../tools/) build the fitted bank. Root `art/` holds the prompt snapshot and historical cut manifest. |
| Game assets | Add new packed files to the owning family under `game/art/`. For people and mounts use the [character bank folders](character-assets/SPRITE_PRODUCTION.md#files-and-reproducibility) under `game/art/characters/`. Leave generated coordinates to the packers. |
| Temporary files | Put disposable slices and previews in the current job’s designated work area. Preserve unique inputs and review evidence separately before cleanup. Only the build writes `game/dist/art/`. |

For a new family, record its stable IDs, source hashes, packer, destination and runtime consumer in the owning guide or manifest. Link that guide here. Reuse shared files through their recorded routes. Matching pixels alone do not establish that a path can be removed.

## Local reference library

On the primary machine, start at `work/Library/README.md`. Search `work/Library/INDEX.tsv` for the old relative path, subject or filename. Each row identifies the source, original path, location in the library and Git blob ID of the original bytes. Several rows can point to a single file. Use the source number to distinguish revisions. The index covers the historical transfer. Check the current register and packer for authoritative inputs.

The library is private, ignored by Git and absent from fresh checkouts. Consult it from the primary project. Keep it out of temporary workspaces, automated expiry and publication. Never run old code from the library as a recovery step. Use a reviewed current tool. If a named historical file has moved, locate its row and check the recorded bytes and approval scope before relying on it.

Before retiring a file, check every original name, its content hashes, guide links and review records. Keep the supporting measurements and any files needed to reconstruct a package. A newer screenshot can replace a routine check only when it covers the same view and the earlier one has no separate evidentiary use. Keep cited comparisons and failure records. The December 26 curation records in the common Git directory under `brasswake-projects/curation-1226` identify retired names and the sources of recoverable package members. They do not restore deleted screenshots or original archive containers.

| Material | Start in the library |
| --- | --- |
| Body, equipment and hair studies | `Artwork/review/T519/` |
| Combat source package and pose evidence | `Artwork/human-combat-proof/T356/` |
| Fishing measurements | `Artwork/rod-motion-audit/T211/` and the [recording exception](character-assets/measurements/2026-12-08-fishing-cast-fit.md) |
| Landmark sources and comparisons | `Artwork/landmark-art/T604/` |
| Variants found only in preview builds | `Artwork/Packed variants/` |

Keep the independent source library, the private study checkout and approved source locations in place. A migrated study is historical evidence. Only the register can establish which revision Casey approved. Local verification and recovery records for the transfer live under `brasswake-projects/library-1226` in the common Git directory.

## Open kits and tackle

The Bag and bank share five transparent 701 × 561 interiors in `game/art/ui/open-{fishing,field,taming,alchemy,crafting}.webp`. The lid shelf carries real equipment controls. The collection scrolls below it. Keep the gauge outside the illustration. Source masters are the original transparent 1402 × 1122 Tackle Box and a 2 × 2 sheet in field, taming, alchemy, crafting order. SHA-256 prefixes are `91f737f6cd82c719` and `42b993e43e1b9cff`.

A separate six-column transparent sheet (`7ad987af477fb7b3`) supplies the 45 authored rig PNGs in `game/art/fishing/gear/`, the Channel Herring cutout, and `ui/crook.webp` and `ui/pack.webp`. The first thirteen families each have three grades. The last six rigs are plain, heavy, heavy advanced, survey, flooded jerkbait and island jig. The final row ends with the fish, crook and backpack. Crop only the source cells and preserve alpha. Inspect the equipment shelf, dark loose slots and light vendor inspection at phone scale. The crook icon leaves the character grip and held-object master intact. Shipped hashes are in the packed manifest.

## Town trade paintings

The [packing recipe](../../arttools/town_trade.cjs) reads seven private original PNGs identified by the [source hashes and prompts](../../arttools/town_trade_inputs.json). Use sharp 0.34.5 with their directory as the argument. Only three WebPs ship. The [Tamsin record](character-assets/person.md#tamsin) covers the named portrait and the corresponding five full-length views. In `game/art/venues/town-trade.webp` each of six columns uses a 192 px square with a bottom anchor. Index from zero across rows. Slots 0–15 hold inventory, 16–31 workstations and 32–47 desks for the matching trade. Slots 48–56 hold the complete forge kit. Slots 57–59 are the stone furnishings. Only the three stone pieces still serve as furniture from this sheet. The earlier shop displays remain archived in slots 0–56. Keep the public doorway, staff and customer clear in both projections.

## What ships

The [build](../build.js) applies the [character selection](../character-package.cjs) before hashing, copying and listing files for offline use. It keeps comparison banks out of the package. The [retired path check](../retired-art.js) rejects selected files with superseded paths.

At `3a57dc82`, the selection split the 6,627 tracked files in `game/art/` into 3,075 eligible files (366.69 MiB, including fonts and audio) and 3,552 historical comparison files (296.75 MiB). No tracked path matched the retired path check. The separate `character-studies/` tree included 25 files in `earlier-studies/`. These are Git file sizes at that revision. The private inventory was outside this count.

Count sources with `git ls-tree -lr HEAD -- game/art`. Count shipped files from the built offline manifest. [Audio packaging](01_ARCHITECTURE.md#field-recordings-and-creature-voices) excludes eight retired calls and compresses creature voices, cave ambience and the market loop losslessly. Before changing a source location, follow [template recovery](character-assets/template-recovery.md) and [rebuild verification](../../REBUILD_ART.md). Stop on missing inputs or unexplained changes. An excluded file may still be the only surviving fit or comparison.

## Coastal walking frames

[Scene cuts](../src/scene_a.js) can take the first walking frames from [mobwalk-coast.webp](../art/mobwalk-coast.webp). The small sheet contains all 16 cells of each of six rows from [mobwalk.webp](../art/mobwalk.webp). In order, `b102`, `b103`, `b104`, `a2`, `a4` and `a5` occupy zero-based source rows 1, 2, 3, 34, 36 and 37 in [ArtData](../src/artdata.js). Preserve the original atlas for fallback, its cache coordinates and the existing native creature animations.

From the repository root run `python -B arttools/pack.py --mobwalk-coast` to rebuild only this sheet from the shipped atlas. The [packer](../../arttools/pack.py) checks the source digest first. For an isolated comparison set `BW_OUT` to a managed scratch folder containing a copy of `mobwalk.webp`. Copy each decoded 1,600 × 88 RGBA strip without a mask or resizing into a 1,600 × 528 image. Save lossless WebP with `method=6` and `exact=True`. Pillow 13.0.0 and libwebp 1.6.0 produced 843,916 bytes. The full legacy rebuild keeps its [pinned dependencies](../../arttools/requirements.txt) and packs this sheet after encoding the original atlas when all six row registrations match.

Check the [packed hashes](../../arttools/packed_manifest.json) with `node arttools/check_packed_art.js`. Compare all 96 native 100 × 88 cells and both diagonal projections after the 1:1 canvas cut. Chromium 159 and Windows WebKit 27.2 matched all RGBA values in these checks. A PNG control changed translucent edge colors in Chromium. One decoded copy of the small sheet uses 3,379,200 RGBA bytes. The browser may also retain the original atlas.

## Fitted shop art

Seven original sheets supply 77 pieces for the town and rural plans. The two newest sheets add 18 furnishings for the training halls, offices, households and stores. The household sheet faces left in the source and has a translucent pale background. Its packing entry isolates connected pixels at alpha 242 and reflects each piece before projection. The other sheets keep the original alpha 72 cut. Use the [packing recipe](../../arttools/workshop.cjs) with the directory of originals named in [the input register](../../arttools/workshop_inputs.json). It verifies the hashes, isolates the paintings by alpha, packs eight columns of 224 px cells with a two-pixel inset, and writes `game/art/venues/workshop.webp`, the packed manifest and [ShopPaint](../src/shop_paint.js). Keep the source PNGs and prompts outside the distributed assets.

[Shop fittings](../src/scene_shop_fittings.js) place the front corner on the near corner of the floor rectangle. Each visible face follows its own projected ground edge. Mirror the long axis for a counter running north to south. Reserve the same rectangle for walking and project the workbench hit area from the plan. Check both orientations with the seller, player and foreground edge visible.

## Field menu icons

The transparent 4 × 3 sheet `game/art/ui/book-covers.webp` contains Swordsmanship, Axes, Maces and Fencing in row one. Row two contains Archery, Magery, Thievery and Fishing Waters. The last row contains the herbalist and creature guides, Quests and the oat bundle. The painted spread is `game/art/ui/open-tome.webp`. Both are scaled from built-in ImageGen originals, respectively `exec-d9914063-9d8c-41f3-93c8-0922cc044828.png` and `exec-0dc874d7-e449-43e8-95b4-0589752ae238.png`. Check at 44 px on dark leather and at open-book size in both orientations.

Bag, Character and Quests use the approved Option A row in `game/art/i/shortcut-menu.webp`. The guided voyage reuses the book for Ledger. Keep the private menu study originals unchanged. [Navigation](../src/game.js) selects tokens and [menu layout](../src/interface/menu_quickbar.css) frames the three squares at play size.

Pack the first third of `gear.png` (SHA-256 `5b6957719bdb669ae88690575fdffd83595a6978d4756eedd9320241428d81d1`) to a transparent 384 × 128 canvas, high smoothing. Draw the `maze.png` mark (SHA-256 `0ff6c209724466774d49ab549df599115ed4962e08f9e49e2e19f557130e5c43`) over the third tile. Its circle has center (53.5%, 49%) and diameter 63% of the tile. Use screen blending with brightness 1.4 and contrast 1.25, clipping to the circle. Export once as WebP at quality 0.95. Chromium 159.0.8154.6 produced the 32,090-byte sheet. Check the three final targets at landscape and portrait play sizes.

## Directional combat art

The shipped [combat-effects.png](../art/combat-effects.png) is an original 1254 × 1254 transparent sheet selected in the December 30 effects review. The four rows are fire, ice, poison and steel. Cell edges are 0, 314, 627, 941 and 1254. Each spell row provides a cast, two rightward flight paintings and an impact. The steel row has two blade sweeps and two contact frames. Its source digest is in [the packed manifest](../../arttools/packed_manifest.json).

**Live actions.** Keep the four-row painting for older battles and cold starts. The approved ability viewer supplies the [action atlas](../art/ability-fx/actions.webp). The [field guide](artwork/field.md#painted-combat-actions) covers scene registration, time and camera controls. The [combat painter](../src/rendering/effects.js) uses the original flying axe, rapier and arrow paintings. The character keeps the registered [field performance](character-assets/field-movement.md#release-and-contact).

**Private reconstruction.** The local art archive `Brasswake-Mix-C/Art-Source` retains the 17 approved WebPs, their input digests and `pack.cjs`. The source set comes from `abilities-site/dist/art`. Leave the viewer, study backgrounds, portraits, controls and motion reels out of the package. Work from a registered checkout. Copy the recipe to the managed scripts folder and run it through `qa/temporary.cjs` from the game directory with the original art directory and an empty managed output directory. The recipe verifies every input before drawing. Compare the result against the [packed manifest](../../arttools/packed_manifest.json) and run `node ../arttools/check_packed_art.js` from the game directory.

**Packing.** Chromium 159.0.8154.6 at WebP quality 0.89 produced 1,226,796 bytes from 2,815,378 input bytes. The 1,664 × 1,768 sheet has 16 columns of 104 px cells. The two-pixel inset leaves 100 px square cuts. Index from zero across rows. Cells 0–124 are the five `fx` sheets, 125–140 the `flames` sequence, 141–204 the four `motion` sheets, 205–252 the three `more` sheets and 253–262 the ten used contact and dust cells from `steel`. Keep the original emission curve and edge fade. The remaining strip holds four 200 × 38 arrow cuts, the 22 × 98 axe and the 12 × 98 rapier with their own alpha. One decoded RGBA copy occupies about 11.2 MiB. Browser and GPU overhead is additional.

## Shop signs

The [service catalogue](../src/world/service_places.js) indexes 34 painted timber emblems in the 6 × 6 shop-signs.webp atlas. Each face is 112 × 112. Leave both final cells spare. Copy full cells into the scene cache at first use and lift daylight brightness by 24%, contrast by 13% and saturation by 28% where supported. Keep map pins on the same cells. Project each board at the [common physical size](TOWN_DESIGN.md#projecting-building-signs).

Use the original built-in ImageGen paintings. For the atlas use column edges 0, 212, 419, 624, 830, 1038, 1247 and row edges 0, 210, 421, 630, 841, 1049, 1261. Inset one pixel and pack with high smoothing at WebP quality 0.91. For the inspection view, halve the plain walnut board and the finished Harbor Counting House sign to 768 × 512. The seven other bank signs use the first seven cells of the 1536 × 1024 regional sheet in reading order. Crop 492 × 322 from x = 10 + 512 × column and y = 7 + 341 × row. Keep the gold portrait, local name and both services in each painting. Encode inspection art at quality 0.93. See [packed hashes](../../arttools/packed_manifest.json). Keep the bank lettering accessible through the image description. Other premises use the authored board, whole emblems and live service text.

## Painted buildings and vessels

Use the [town guide](TOWN_DESIGN.md#fitted-exteriors-and-occupancy) for the grid, functional door openings, attached roofs and review requirements. The 18 measured buildings and architect use `art/landmarks/tally-1.webp` through `tally-19.webp`. The [regional register](../src/scene_regional_diagonal.js) maps each remaining plan ID to one of 290 files under `art/places/`. The ship fountain uses `art/landmarks/ship-fountain.webp` at 384 × 303. Its spouts and pool are static. The same authored snow atlas supplies the winter overlay. Keep the modular kit for interactive rooms, estates and loading or failure recovery.

The [fleet](world/movement.md#vessel-artwork) uses `art/fleet/` for the player hulls, Marigold, merchant cog, ferry, crossing and smugglers’ ship. The former skiff and workboat PNG banks stay in source and are excluded from packaging. Keep the 64 original files in `arttools/previous-fleet/` with their [original hashes](../../arttools/previous-fleet/original-manifest.json). Register only current packed artwork in the [packed manifest](../../arttools/packed_manifest.json). Verify hashes and dimensions before staging. Inspect each hull, pilot, mast and ramp against the operational footprint. Register the entire painted view and use the existing depth split for the player. Keep the moving hull independent of the terrain cache.

## Painted shore sheets

Keep the original built-in ImageGen sheets and generation receipts private. The two transparent 1254 × 1254 sources contain six rows each. The [terrain renderer](artwork/field.md#painted-water-edges) samples the original row coordinates at half scale. Draw each whole source into a clear 627 × 627 canvas with high smoothing and export WebP quality 0.95. Chromium 159.0.8154.6 produced the packed files below. Verify their bytes with the [packed inventory](../../arttools/packed_manifest.json). No replacement of existing ground textures is required.

| Packed file | Source SHA-256 | Packed bytes |
| --- | --- | --- |
| `game/art/g/shore-bank.webp` | `5e4d401a0152925292d93fb82be7d304c771dd49fba15fecfd7ab36ba7220ebc` | 265,764 |
| `game/art/g/shore-coast.webp` | `fc2a395d88f50b8309d0833843275eee3c54fc7e0027be20637ba6caf5b66b75` | 237,290 |
| `game/art/g/shore-inland.webp` | `224204cbb0e62eed4283af50e2a09ff332e92e6bacd832395099150e5b60b122` | 87,224 |

For the companion inland sheet, crop the 1536 × 1024 transparent painting from x 18 with width 1500 and height 144 at y 133, 365, 594 and 825. Fit each row to 627 × 60 with high smoothing and export the assembled 627 × 240 WebP at quality 0.93. Rows carry grass, pebbles, mud and sand in that order.

## Bank counter artwork

The [bank counter](systems/inventory.md#bank) uses [a painted strongbox](../art/ui/bank-box.webp) with walnut edges, brass fittings and an empty teal interior. Keep the original 1363 × 1154 transparent PNG outside the package. Its SHA-256 is `b5303c7a9e8a41e50ed0f55bd4fcb03c0d5db6b7ab1a42bbe610c8e1cad7ea89`. Resize to width 760 with sharp 0.35.5 and encode as WebP, quality 88, effort 5. The packed 760 × 643 image is 108,216 bytes. Keep the [manifest](../../arttools/packed_manifest.json) entry aligned with the encoded file.

## Decision log

- 2027-01-02. Archive the original boat banks intact outside the packed tree and verify the 346 new paintings including the fountain.
- 2027-01-02. Register 309 fitted exteriors and 36 whole vessel paintings. Preserve original artwork and independent review records privately. Keep registration, movement and state separate from the image.

- 2027-01-01. Reuse the same empty kit paintings in ordinary and counter views. Preserve distinct tackle, fish and carried-tool silhouettes and keep all quantities and controls live.

- 2027-01-01. The bank has a dedicated painted box. Preserve the leather backpack on the other side.

- 2027-01-01. Keep full, angled emblem paintings in the street and complete named bank paintings on inspection.

- 2027-01-01. Preserve the original bank and coast sheets and pack a separate low inland shoreline painting.

- 2026-12-31. Index painted household displays and the project-wide rule for missing images.

- 2026-12-31. Pack a lossless copy of six [coastal walking rows](#coastal-walking-frames) to reduce first-use drawing work. The stadium route uses `a5` in the sixth row. Keep the original paintings, atlas and frame registrations.

- 2026-12-31. Record two bank and coastal sheets, including the source hashes and packing settings.

- 2026-12-31. Pack the approved viewer paintings once for field actions and creature attacks. Preserve the earlier combat sheet, all character poses and the original source files.

- 2026-12-31. Use `game/art/ui/journal-mark.svg` for the small tab and keep the detailed seal for the paper. The owner's ink in `game/art/ui/journal-scrawl.webp` comes from built-in ImageGen original `exec-52a11472-a750-47c0-a8c7-7a273e00b16f.png`, packed at 1296 px wide with alpha and WebP quality 0.96. Center each pocket book using its painted bounds inside its 128 px cell.

- 2026-12-31. Use individually illustrated covers for the seven tomes and three guides. Match the Quest book to the journal seal and preserve the alpha channel on the oats.

- 2026-12-30. Register the new painted material sheet separately from the character and legacy effect atlases.

- 2026-12-30. Reuse the approved textured bag with sword and scroll, character medallion and maze book on the existing field buttons. Keep source studies out of the shipped game.

- 2026-12-29. Identify the paired field pages and registrations as current distribution inputs.

- 2026-12-29. Planned 60 compact field pages and their registrations. The [package filter](../character-package.cjs) leaves earlier armed sheets with the comparison sources and excludes them from both downloads.

- 2026-12-28. Keep cells 0–58 in their original order. Pack the two additional sheets after them with a separate cut for the mirrored household art.

- 2026-12-28. Keep the ten-second market WAV as the source and ship its deflated bytes.

- 2026-12-28. Fit counters, stocked cases and work surfaces to their measured floor rectangles. Keep the previous trade paintings for recovery.

- 2026-12-28. Use separate display, work and sales paintings at the town counters. Keep the smile, gathered hair, blue shirt and rope consistent across Tamsin’s paintings.

- 2026-12-27. Keep the eight landscape sheets and register seasonal reuse with art direction.
- 2026-12-28. Retain the original cave WAV in the source inventory and ship its deflated bytes.

- 2026-12-27. Connect the existing rules to the asset production example and checks.

- 2026-12-27. Count published audio from the built manifest and retain original WAVs for reproducibility.

- 2026-12-26. Verify all retained library files against the catalog after curation. Keep each source path and recovery dependency with its review record.

- 2026-12-26. Catalog private historical references in the primary project by original path and content. Keep approvals and their measurements tied to the actual source revision.

- 2026-12-26. Use one artwork index across production, private sources and historical comparisons. Preserve existing paths so packers, fitting records and reviewed examples still resolve.
