# Town catalog scenery sources

These three built-in ImageGen runs supplied the new Kell and Highwatch scenery. The original PNG filenames and source hashes are recorded in [the scenery inputs](../../../arttools/town_catalog_scenery_inputs.json). The original files are archived in `work/regional-batch/world-evidence/catalog-fixes/source`. The game uses `art/landscape/catalog-scenery.webp`, which packs two giant fungi and four snow rock clusters. All artwork was generated for Brasswake with the built-in tool. No third-party art was used.

The packer trims transparent padding, cleans RGB spill in partially transparent edges and uses the solid base of each shape to centre its foot. Every cell is 200 × 184 pixels and registers ground contact at (100,172). The packer records the finished atlas dimensions, file size and SHA-256 in the packed manifest. Rebuild with `node arttools/town_catalog_scenery.cjs <original-png-directory> <contact-sheet.png>` using the game's Chromium test browser.

## Exact prompts

### kell-shelfcap

Original file `exec-4ead095a-a03e-4ef4-92d7-1576efb17901.png`.

> Generate a single isolated transparent game sprite for original medieval fantasy RPG Brasswake. A giant mature wild mushroom growing in a cool dim slate mining valley, rare olive-smoke shelfcap. Show a strongly bent cream-gray fluted stem and two offset shallow, broad kidney-shaped caps, olive-gray fading to muted gold brown in the lit lip, subtle realistic gills visible on one side, small chips and age spots. Shape is broad and asymmetrical, like dry botanical fungi, strong recognizable silhouette at 80 pixels high. Full foot visible, alpha clean. 2:1 dimetric camera with elevated ~30 degree viewpoint, grounded real hand-painted isometric game scenery, muted dusty earthy realistic materials, soft upper-left daylight. No platform, no ground plane, tiny dirt only touching foot if needed, no cast shadow, no surrounding grass, no glow, no other objects, no text.

### kell-inkcap

Original file `exec-d8cd8aab-bee1-4ba4-8129-c2bfa66f3813.png`.

> Generate a single isolated transparent game sprite for original medieval fantasy RPG Brasswake. A towering slender wild mushroom growing in a cool slate mining valley. Smoky rust-gray bell with an irregular torn fluted rim, deep aubergine shading and weathered chestnut highlights, two tiny attached fruiting bodies at the base of the tall crooked ivory-gray stem. Distinctively narrow upright silhouette, realistic fibrous gills and root foot. Full foot visible, alpha clean. 2:1 dimetric camera with elevated ~30 degree viewpoint, grounded real hand-painted isometric game scenery, muted dusty earthy realistic materials, soft upper-left daylight. This is a natural fungus with modest color, no fantasy glow. No platform, no ground plane, tiny dirt only touching foot if needed, no cast shadow, no surrounding grass, no other objects, no text.

### highwatch-rockery

Original file `exec-18016956-93c3-4f8d-a818-791df03f16d9.png`.

> Generate one original transparent sprite sheet of the Highwatch architectural rockery kit for a grounded medieval RPG. Exactly four isolated rock cluster tiles in a strict 2 by 2 grid, large clear transparent padding around each and broad empty cross gutter, no divider or text. Upper left low fractured granite ledges three flat lumps; upper right pointed split dark granite block with two smaller offset chips; lower left wide low scattered rubble tuft with sheltered snow; lower right asymmetric linked blue-gray slate outcrop and tan granite cobble. Every silhouette noticeably different, cool weathered stone and varied small pale thin wind-deposited snow in believable niches, some moss if sheltered. Lower southern substrate remains small, ground contact fully visible, transparent backdrop. Fixed raised 2:1 dimetric RPG camera showing tops and two sides, daylight from upper left, realistic original detailed painted game scenery, legible at small scale. No terrain platform, no shadows outside the stones, no grass behind, no UI, no frames, no text.
