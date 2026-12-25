# Painted horses

The painted bay is the movement and camera reference for Brasswake horses. The released herd contains ten original breeds. Each has a wild body, a removable saddle, eight gameplay headings, and standing, walking and galloping views. Compare the versions at the same phase using the [breed register](character-assets/mount.md) and [painted field guide](../../character-studies/horse-herd/field-guide.jpg).

## Build a horse

1. **Start with the approved projections.** Take the standing bay from the first column of each of the five body rows. Keep the order south, southeast, east, northeast and north. Provide this strip to the painter. The game mirrors the three eastern views for westward travel. A designation that depends on an anatomical left/right marking would need separately authored western projections.
2. **Paint one wild animal.** Use the same animal, distinctive coat pattern, head, mane, tail and fetlock treatment in all five views. Keep all four hooves and both ears within the frame. Use the elevated game camera, transparent background and soft upper-left light. Start with bare back and face. For this set the built-in image generator received the approved template and one breed description per turnaround. The exact prompt is the prompt file with `BREED` replaced by the catalog’s `appearance` text. [Template](../../character-studies/horse-herd/template.png) · [Prompt](../../character-studies/horse-herd/prompt.txt) · [Breed catalog](../../character-studies/horse-herd/breeds.json)
3. **Register the bare body.** Isolate five connected silhouettes from the original alpha. Align the hoof line, withers and head to the bay’s native 168 × 152 frame and ground origin (84, 117). Keep the distinctive standing build. Inspect at game size and enlarged on light and dark terrain. For a cream-contaminated source edge, measure transparency against adjacent real pigment before shrinking. Retain genuine light manes and stockings.
4. **Transfer the paint through the approved gait.** The saddle and bit landmarks seed registration between each bay pose and its standing reference. Dense tracking carries coat markings over the moving body. Use the approved moving leg and tail silhouettes with pigment sampled separately from the breed’s legs and tail. Preserve the tucked gallop pose and trim the bare topline across the withers where the reference carried a saddle. The underlying eight paintings per gait keep the bay’s motion. Four lower-leg samples per painting supply 32 visible phases per gait.
5. **Plant the shoe in world space.** Stage motion at the renderer’s 48 native pixels per world tile. At calibration speed a walk travels 3.119 tiles/s with a 1.064-second cycle. A gallop travels 5.302 tiles/s with a 7/12-second cycle. Use the packed walk and gallop distances per cycle at other speeds. Advance both animation and hoof sounds from actual distance after collision handling. Count four hoof contacts per cycle. The visible supporting shoe stays within two native pixels across sampled positions in each support interval. Both side headings share the level ground line at y = 116. [Packed bay stride and ground registration](../src/artmount.js)
6. **Fit removable tack.** Trace the saddle and pad on the approved five projections. Transfer them around the current seat, preserving the pommel and cantle above the bare back. Fit the side girth to the visible underside of each horse’s barrel. Pack saddle alpha independently from coat alpha. Wild and saddled versions draw the same body in the same position. For a rider, use the existing seat, bit, facing and front-neck occlusion from that phase.
7. **Verify the encoded result.** Check the packed WebP, including the seated overlap and the transparent area between legs. Track painted hoof colors through all 40 support intervals per breed. Use the opaque center of the hoof to distinguish similarly colored stockings where translucent edges cross another limb. Compare tack coverage for every pose and compare the two versions at the same phase. Review the gallop suspension, all eight headings and a change of gait. Inspect phone-width and desktop captures before requesting approval.

## Rebuild and render

Keep the ten raw breed turnarounds, five bay sheets, southeast painting and intermediate southeast strip in the private source archive. Its `paint/` directory holds the ten breed PNGs. Its `bay/` directory holds the seven bay inputs named in the [bay receipt](../../arttools/mount_art_inputs.json). The repository keeps the five measured rig JSON files, the projection template, the field guide and the [breed source and output hashes](../../character-studies/horse-herd/manifest.json). The production atlases live under `game/art/mount/`.

The verified local archive on Casey's workstation is `C:/Users/CaseySchindler/Documents/source/Brasswake/work/character-rollout/work/review/painted-horse-sources`. An archive copied to another machine uses the same two subdirectories. Source verification only needs Python. Packing uses NumPy, Pillow and `opencv-python-headless==4.12.0.88`. Use the pinned Pillow encoder for byte-identical WebPs.

```powershell
$horseArchive = 'C:/Users/CaseySchindler/Documents/source/Brasswake/work/character-rollout/work/review/painted-horse-sources'
python arttools/horse_sources.py --source-archive $horseArchive
python arttools/test_horse_breeds.py --source-archive $horseArchive
```

To reproduce the atlases from verified sources, run the bay packer first. The herd uses its registered output as the movement template.

```powershell
python arttools/mount_art.py --source-archive $horseArchive
python arttools/horse_breeds.py --source-archive $horseArchive
python character-studies/horse-herd/board.py
node --test game/qa/rules/graphics.test.cjs
```

On checkouts without the private archive, `python arttools/test_horse_breeds.py` runs the packed-pixel hoof, tack, atlas size and output hash checks.

Each breed occupies one lossless WebP. The top portion follows the bay layout, including the front-neck masks and ground-corrected leg bands. The bottom five rows store optional saddle overlays. The renderer loads a requested breed on demand and retains up to two breed sheets in its image cache. The ten sheets together add 23,933,150 compressed bytes to the local offline build. [Rendering code](../src/mount_view.js)

```js
await MountView.preload(false, breed).decode();
MountView.unridden({ breed, saddled: false, direction, moving, running, cycle });
MountView.unridden({ breed, saddled: true, direction, moving, running, cycle });
MountView.frame(rider, { breed, direction, moving, running, cycle });
```

## Local verification · December 1, 2026

The packed checks covered 400 support intervals and saddle placement in 850 source poses. Chromium exercised 5,200 synchronized wild/saddled pairs across all headings and composed 240 rider frames. The local review was opened at 390 × 720 and 1280 × 800. The [mount register](character-assets/mount.md) records the reviewed sheets and their hashes.

## Game integration

The stablekeeper sells the painted bay and ten selectable breeds at the same price. The riding slot stores one selected horse. Farm and stable inventories have separate records. A named breed is saved on purchase and retained on dismount, reload and import. Existing horse saves use the bay. Outdoor livestock use their region's wild coat, and stable displays show the saddled regional horse. The riding renderer requests only the selected coat. The saved rider and the regional display use at most two variant atlases in a single region.
