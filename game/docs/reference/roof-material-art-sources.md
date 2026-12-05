# Regional roof material sources

OpenAI built-in ImageGen produced four raster source sheets for the eight Brasswake regions. Each sheet contains two materials and four separately painted conditions in the order new, maintained, weathered and repaired. The source credit, complete prompts, dimensions and SHA-256 hashes are recorded in the [packing receipt](../../../arttools/roof_material_inputs.json). Original images are archived under `work/regional-batch/housing-evidence/37-baked-roofs/sources`.

| Source sheet | Roof families |
| --- | --- |
| `coast.png` | Tallyport dockside clay and Brackwater split timber |
| `roads.png` | Haverly straw thatch and Four Fords muted clay and stone |
| `works.png` | Cinderwick pitted iron and Kell mineral slate |
| `heights.png` | Highwatch heavy pine shakes and Aldermoot refined mineral tiles |

With Python and Pillow, run `python -I arttools/roof_material_pack.py <source-directory>` from the checkout. The packer checks the original hashes, crops the eight cells per sheet, feathers the texture borders and writes one four-column WebP per family under `game/art/roofs/`. The packing manifest records each file's dimensions, bytes and checksum. The build includes every file in the offline manifest.

Each roof paints its selected variant in measured metres along the actual slope. Public lots use their existing stable condition roll. House blueprints supply the base family and condition to stock thumbnails, land previews and finished houses. Snow and other deposited material use the separate roof-weather painter and the actual parcel climate. The condition table keeps clean, maintained, repaired and weathered houses available.
