# Housing catalog art sources

Created for Brasswake with OpenAI's built-in ImageGen. The three original PNGs and their exact prompts, dimensions and SHA-256 digests are recorded in [the source receipt](../../../arttools/catalog_household_inputs.json). Casey's local evidence folder keeps the originals. Runtime ships three bounded WebP atlases.

| Atlas | Subjects | Placement |
| --- | --- | --- |
| catalog-walls | Brackwater cedar, Four Fords limestone, Haverly wattle and Highwatch pine | Wall-local coordinates keep the courses continuous across visible slices. Brackwater cedar uses softened seam highlights and staggered board ends. Eaves and supports use the measured roof line. |
| catalog-plants | Oat and carrot growth stages, dusk clover, pear shrub, barley and glassbell | Individual roots follow both cultivated grooves, with soil visible between the rows. Small scale and mirroring differences are stable by ground square. |
| catalog-interiors | Four Fords bed, round table, stool, chest, shelf and bench | Each sprite stands on the original fitting's foot anchor and uses the original collision cell. The same surface appears through the live aperture. |

Repack from the verified local originals with `python -I arttools/catalog_household_pack.py <source-directory>`. The pack command verifies the original hashes and updates only these three asset entries. Run `node arttools/check_packed_art.js` and the offline build checks after repacking.
