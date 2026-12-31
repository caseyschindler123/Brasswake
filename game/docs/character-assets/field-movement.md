# Field movement and attack register

**Released 29 December 2026.** See [verified field equipment and actions](../RELEASE_HISTORY.md#field-equipment-and-actions). Earlier art approvals, scope limits, rejection evidence and local source custody remain with the [master register](README.md). See [runtime composition](../artwork/characters.md) and [W34 methods](w34-methods.md).

## Selection

Use the Bellwarden Longsword example in the [asset guide](../guides/assets.md) and the weapon and garment examples in [equipment](../guides/equipment.md). Keep the existing appearance resolver, gait clocks, body conventions, glove slots and named actors. The attack bodies follow the measured joint guides. Clothing is fitted to that shared body. Project blades, grips and shields through the same camera as the wrist chain. The item and the lead hand can change sides. Never mirror the finished actor to produce a second bearing.

| Family | Required references | Test |
| --- | --- | --- |
| Free gait | W26 turn, walk and run, W10 projected contact | Both bodies, twelve walk and fourteen run poses, western half-cycle |
| Stowed gait | Same originals plus shoulder sling and back attachment | Side, front and rear occlusion, shield face and reverse, visible hilt |
| Drawn gait | Same stride and fitted upper body, off-hand constraints | Projected grips, no duplicated free forearm, planted soles independent of the cloak |
| Ordinary attack and tools | 52 body atlases, 26 families, both bodies | Eight compass headings, 14 keys, registered lead and rear boots, two wrists, head, belt and pivot |
| High and low aim | Eight further atlases | Both bows and crossbows, high and low release |
| Skills | 45 technique entries sharing motion families | Respect weapon-specific timings and grip compatibility |
| Fishing | Two-hand launch plus the active line and tackle | Reach, release, settled hold, bite, reduced motion, recovery and reel |

## Measurements and recovery

The art root is [field](../../art/characters/field/). Each compact WebP has one JSON companion with cells in N, NE, E, SE, S, SW, W, NW order. Coordinates are pixels relative to the crop. Body plates use a reference height of 72 pixels at 178 projected centimetres. The rasterizer preserves 72-pixel field coordinates and composes equipment at higher resolution for the 108-pixel detail pass. Thin shafts use premultiplied coverage. Directional head masks and belt records originate on the high-resolution master. The original fitted sprites use the reversed set of five recurring poses for heads only. Their turn cells include custom plume and beard allowances.

The 60 pages and 60 registration files occupy 14,387,903 bytes. The 6,720 slots feed 377 ordinary and technique routes, or 84,448 slot assignments across two bodies, eight bearings and fourteen frames. Reusing a slot does not constitute a new source painting. Field inputs reuse 359 existing image mappings. The additional cloak mappings reuse the turn and walking donors. Keep palette, wrist, sole and depth records with their exact source revision.

From the game directory run `node tools/characters/field.cjs` to verify the reviewed pages against the packed manifest, dimensions, clock and pose registrations. Check the private export by passing the path to the studio's assets directory. For recovery from that verified set only, append `--restore`. This operation checks the entire input before writing. Changing a source requires a fresh human inspection, new compact registration and digest, and the usual artwork review. Preserve the studio's originals, rejected attempts and original comparison views. The SHA-256 of its source list is `2fb94b5b6c00ef77b0faa26931d98cad44a462f8f0f440d71bd58c86aaa1b850`.

The [package selector](../../character-package.cjs) excludes 209 former armed body images, 16,865,812 bytes, from distribution. Preserve the source-only files and their signatures for the [W34 template checks](template-recovery.md). The surviving 980 character originals remain available at 1,170 aliases. Existing hit, training, seated, cinema, water, rider, portrait and fishing controls still have active callers.

## Evidence and limits

Three independent reviews checked the joint and grip projections, natural gait and weapon carry, and appearance transfer. On the compact body pass the masked far sleeve required a correction at female west descent key 2 and male north jab keys 6 and 7, counted from zero. The local source study checked the ordinary and technique route assignments. It also exercised 195 compatible equipment selections in both carries over 162,240 travel frames. This is test coverage, separate from personal approval or visual review of every possible dye and hairstyle combination.

The integrated review checked directional guard, stowed, drawn, attack and spell poses. A drift check compared 1,248 matched clothed gait pairs and reported identical planted contacts after moving sole selection ahead of cloak composition. The initial fishing check measured less than one field pixel of transverse error on the projected hand and tip markers before the live tackle overlay. Character identity can be occluded by the board, raised hands or rear cloak. Very small cuffs, edge pixels and foreshortened grips remain the most sensitive regions at 72 pixels. Phone coverage uses browser emulation. Physical-device review is outstanding.

## Appearance continuity

**Fitting sources.** The [field painter](../../src/rendering/field_painter.js) uses the entire two-body turn. Keep it at native resolution. The cut page contributes three cells from the 852 × 256 strip starting at y 512. Pack the doll’s 72 × 72 fist and 88 × 72 palm side by side, with the second body on the next row. These samples go into the same 855 × 1024 fitting before any dye or metal treatment. A single turn, cut and doll then occupy 4.79 MiB of source pixels instead of 11.90 MiB at four bytes per pixel. The fitted canvas still occupies 3.34 MiB. These figures describe pixel dimensions. Browser decoding and graphics memory can overlap.

Close only private decoded donors after copying the native samples. Keep in-flight requests available until settlement so a robe and its trousers can use the same doll even if the six-file cache turns over. The [field art checks](../../qa/rules/field-art.test.cjs) cover both sets of hand registrations, a rejected source, retry and shared loading.

For a moving cloak, keep up to two sets of 116-pixel-wide fold samples across changes of pace. Preserve the painted row and western half-cycle for every key. The two sets use at most 0.85 MiB in place of a 13.95 MiB walk page or 16.27 MiB run page. An attack releases those samples and uses the original turn image. A cropped copy changed interpolated pixels in a Chromium comparison.

The travelling and drawn poses use the same head selection, hair tint and garment color. Keep each exact woven dye and each complete material ramp in the cache key. A shirt dye must not cross into armor. The stock plate treatment preserves the warm trim while cooling the broad steel surfaces to match the walking master. The cloak uses a continuous back panel for attacks and the folds of its stride for movement. Attach it to shoulder and belt before placing the shield. The woman's travelling walk uses the ordinary tinted cape donor to match the other bearings.

The cloak comparison covered 880 poses and preserved their registered contacts. Direct fabric masks on Chromium and 224 WebKit samples showed no detached patches, enclosed holes or clipping. The independent hair and fabric comparison covered 336 raster samples. Exact shirt colors can still read differently in shadow or behind a shield.

**Equipment recovery.** A failed equipment request or closed painter can reuse a completed stowed frame only for the same appearance, loadout, bearing and gait sample. Without a match, draw the fitted body with its own identity. Ordinary loading keeps the existing guard and back mount rules. An invalid transfer still closes the painter. A later entry can start a fresh one once rejected jobs settle. Optional brush preparation must never answer a completed job again.

The [field art checks](../../qa/rules/field-art.test.cjs) inject a missing stowed weapon, a closed painter, a change of direction and weapon, missing identity, a late interrupt and a failed scratch read. These synthetic checks establish frame selection and job handling. The artwork, measurements and approval scope remain unchanged.

## Rod and support hand

The registration of a bent tip alone does not fix the angle at the handle. The first combined scene check measured up to 1.25 field pixels of separation at the rear palm. The [cast](../systems/fishing.md#two-handed-cast) uses the two projected palms to set the rigid portion. The projected free end controls the rest. Recheck release, foreshortening, the bite and the hooked pull when changing either hand or fitting. The short view along the pole can hide much of its length.

## Release and contact

**Planned · field overlay.** The [action sheet](../ARTWORK.md#directional-combat-art) adds projected props over the existing painted performance. Preserve the source registrations, grips, near-hand masks, direction and gait. Resolve the normal attack token with the opponent bearing, using the current facing for a self action. The gathering phase occupies the first half of the cast. On bow release, continue at 60% of the painted action so the nocked frame has already passed.

[The painter](../../src/rendering/effects.js) uses projected field pixels with the ground point as origin, positive x right and positive y down. A right-facing arrow measures 10.6 field pixels along the shaft, or 11.55 for Siege Shot. Its tip sits at 95.9% of the crop width. The axe and rapier are 11.4 and 12.2 field pixels long, respectively. A leftward axe needs the opposite cutting edge and a downward haft at contact. Turn only the airborne prop. Composite the landed prop over the sparks so the shaft remains visible against fur.

**Inspection.** Local renderer revision `7ee67447` used Chromium 159.0.8154.6 with a synthetic actor. The private proof set `Brasswake-Mix-C/Art-Source/review-7ee67447` contains the Fireball and Axe Hurl combat frames, staged controls and hash list. The landing frame `b-live-axes.axe-hurl-impact.png` has SHA-256 `06784d2d79e1095355f724252a91097cb5b34fca31415cdbcaa538a021d690ee`. Both actions used a three-tile starting distance and registered zero additional legacy shots. The 390 × 720 Whirlwind, 844 × 390 Force Wave and 1280 × 800 Volley views are staged pose checks. The [controls](../../qa/rules/field-hud.test.cjs) exercise all eight flight bearings. Physical phones and individual outfits across every bearing have not been visually verified.

## Decision log

- 2026-12-31. Planned. Retain the source poses and register projected projectiles separately. Keep the landed axe above debris after spotting a low-contrast shaft on the first creature contact.

- 2026-12-30. Store compact native cut, hand and moving cloak sources. Keep full turn images for transformed attacks and share overlapping requests during the same fitting.

- 2026-12-29. Planned recovery for missing stowed equipment and protection against duplicate replies from brush preparation. Kept failed equipment distinct from an ordinary pending pose.

- 2026-12-29. Confirm the shipped action set and retain the original registration and recovery evidence.

- 2026-12-29. During repeated changes of direction in a crowded scene, a backlog could leave the character without visible equipment while guard was loading. Limit background gait requests to 16 of the existing 24 slots. When available, retain the current bearing's matching back mount until the guard or moving hands are ready. Pending images have separate cache keys. A completely new loadout can still require its first fitting.

- 2026-12-29. Matched the metal below the hairline to the rest of the backplate. The former warm tint left a tan shoulder and back on the north-facing orb, book and descending cut. Checked the original finish and controls in 36 views. Kept separate steel and Gothic finishes.

- 2026-12-29. Registered the shaft against both hands after measuring the full rod and tackle overlay.

- 2026-12-29. Matched drawn hair, dyes and equipment finishes to travel. Closed gaps at the west and southwest shoulder and removed stray fabric below the legs.

- 2026-12-29. Planned the field bank, equipment and posture review. Kept the former bank and its historical outcomes distinct from this revision.
