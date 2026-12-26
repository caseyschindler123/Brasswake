# Mounted field fit

[Released field fit](../../RELEASE_HISTORY.md#movement-and-audio), measured 22 December 2026. Applies to motion/mounted, motion/ride, motion/gallop, surface/rider and all fourteen [mount records](../mount.md). The [method review](../w34-reviews.json) identifies the source. The existing Highwatch decision covers the original profile. Casey approved the [seven integrated motion comparisons](../../plans/2026-12-22-world-movement.md) on `c91fe0f9` on December 22. The [published renderer](../../../src/character_field.js) shipped December 23 UTC. This approval covers the reviewed clips. Physical handset profiling remains separate.

## Ground and rider

The [field renderer](../../../src/character_field.js) uses the [W34 compositor](../../../src/character_sources.js) and draws a 564 × 516 canvas with three source pixels per registered pixel, x right and y down. The field grid is 188 × 172 at 48 px per tile. Draw the entire source at one third scale into a trimmed canvas with an integer origin. Keep one destination pixel of padding. The origin in the untrimmed grid has x = 94. Use the following y values for both free and ridden animals.

| Subject | S | SW | W | NW | N | NE | E | SE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| All ten horses | 121 | 129 | 136 | 127 | 127 | 127 | 136 | 129 |
| Marsh hart, hill ram, snow elk, Glasshorn | 136 | 136 | 136 | 136 | 136 | 136 | 136 | 136 |

The previous 0.46 scale moved the registered shoe 1.38 pixels per ground pixel. On the male Highwatch E walk, samples 1–8, the visible supporting shoe moved 12.63 px in world space. With the new fit it moved 0.98 px. Track the center of the lowest contiguous opaque run on the selected shoe, alpha above 127, with the same floor datum. Add sample index × 48 × gait stride / 32 to its relative x coordinate. Compare the maximum and minimum within each support. The browser control checks both bodies within two pixels. Never bridge gallop suspension.

| Highwatch E, male tunic, Chromium | One-based support samples | Comparison baseline, px | Released fit, px |
| --- | --- | --- | --- |
| Walk | 1–8, 9–16, 17–24, 25–32 | 12.63, 11.87, 14.17, 12.15 | 0.98, 0.98, 0.15, 0.98 |
| Gallop | 1–8, 13–16, 17–24, 25–32 | 11.80, 5.58, 13.54, 10.82 | 0.80, 0.64, 0.92, 1.14 |

The source control checks the hip-relative painted hand against the rein and the near sole against the stirrup in all 128 Highwatch E rider samples. The registered strap ends 0.8 px left and 1.5 px above the sole. A deliberate two-pixel hand displacement fails. The method comparison checks the interior pixels of every mounted, saddled and free row at one phase per heading against an independent full-grid draw. This covers the other breeds, mirrors, tack overlap and bareback turns. It does not track every other shoe through every support interval.

## Fit and loading

Compare the same short-haired standard tunic actor in S and E. At five rows from the crown, count the widest continuous opaque span at alpha above 128, starting at the first row at least three pixels wide. Across 24 run slots and 32 walk samples the median fifth-row span is 10 px running and 11 px riding on both bodies. The prior rider was 14 px in both views. The head projection itself uses a nominal 80-unit seated figure versus 72 running. The side head reference is 14 versus 12.6 px. Preserve the registered grip and seat together. The torso is upright in walk and leans forward in gallop. Bent arms and the saddle obscure some torso boundaries, so the comparison boards remain necessary.

Use `CharacterField.riding` for the player. A cold gait or bearing can reuse one prior mounted frame only while the full look and breed match and that frame remains in the bounded cache. Keep requesting the current phase. Direct `mount` calls still return null on missing art. Initial mounting without a prior frame, cache eviction and an appearance change can still require the scene fallback. Test a withheld image for three draws each at SE walk to gallop, SE to E gallop and E gallop to W walk. Then release it and check the current frame.

The coordinator's integrated phone trial retained the mounted actor in 172 of 172 gallop sequence frames and 190 of 190 profile frames. The original lost three and nine frames respectively. The opening case used Highwatch SE at 30 Hz. After 12 idle and 35 walk frames, the first three gallop frames showed the on-foot actor. The source under review is `89dedf43d3e3af1e9662fac403b03128dc4f249e`. Those counts describe the isolated trial. The integrated approval above covers the subsequent comparison clips.

In one Chromium sample of Highwatch E walk, 32 frames occupied 1,956,544 bytes against 3,667,792 before. After initial decode the median and p95 of the other 31 compositions changed from 4.8 and 7.1 ms to 2.8 and 5.9 ms. Each of 8,192 warm lookups returned its cached image. These are local renderer samples, not device frame rates.
