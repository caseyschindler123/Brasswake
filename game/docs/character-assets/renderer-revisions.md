# Renderer inputs for the marked mantle

The [December 26 game](https://github.com/caseyschindler123/Brasswake/commit/1c65a25464354dcec1499706bbd6635c0efbd316) used the same 1,189 production paintings as W34. The [earlier lock](method-lock.json) identifies the original controls at revision 3944b8a5. The eight unique files in that lock appear in fourteen checks. Five files still match directly. The remaining three incorporate [the Murderer changes](https://github.com/caseyschindler123/Brasswake/commit/b2ce638f).

The [next release](../RELEASE_HISTORY.md#living-story-and-named-encounters) at `71a31377` kept all eight files identical. All fourteen input checks match the earlier lock with the three recorded revisions. Its 48 [named portraits](person.md#named-murderer-portraits) are separate from the field paintings.

The [playtest release](../RELEASE_HISTORY.md#playtest-improvements-and-adjustable-sleep) at `f5df5675` retains the same character renderer sources and packed character art as `71a31377`. This source comparison adds no visual approval.

For these releases, compare the raw Git blob bytes of each file below to its SHA-256. Use the earlier lock for the other five files. Recheck each occurrence of a shared input. Preserve both records. If a later revision differs, identify the change and test its actual poses before recording a new reference.

| File | SHA-256 at 1c65a254 |
| --- | --- |
| [character_armed.js](../../src/character_armed.js) | `b52c2f2512cce5821450f2d04ca515e1b5a44513fc17b220aeee5a23368f28b4` |
| [character_field.js](../../src/character_field.js) | `e19c552193c37b84efe2e8c114b1d06c1246c8f6395b5186a0f39a7e94c69f48` |
| [character_identity.js](../../src/character_identity.js) | `b8597e9738639ea393bdfbd343fef8ab75893da559ebdc0930823aad54926335` |

The [pose checks](w34-methods.md#later-renderer-changes) cover standing, seated and water transitions. This table records file identity only. The original review scope, physical-device limits and pending approvals remain unchanged.

## Field equipment and movement

**Released 29 December 2026.** Compare the [field movement register](field-movement.md) with the original [W34 lock](method-lock.json). Keep the three earlier changes above for the marked mantle. Apply the following replacements for the field build. Each digest is for the LF source as stored in Git.

| File | Field SHA-256 |
| --- | --- |
| [character_armed.js](../../src/character_armed.js) | `7401c5c35302e18c73a902c18b27d6081c80f5425e2f553f34f9679bcd3a0917` |
| [character_field.js](../../src/character_field.js) | `cccc2c40ada63740a5639ad503b2fd479d1966a6dad34e82d94acda2f46f32d6` |
| [character_data.js](../../src/character_data.js) | `38feb570ba3426a40a5a5e5918c3b784ad0f1d86f889ec978750208e2110b7be` |
| [character_bank.js](../../src/character_bank.js) | `64478648134de35a717414f335ed4e0953aa37f14df2b87acad44c9d6ed63ae3` |

The earlier field digest stops matching before this study. The study checkout at `78cd6b99` already includes the 108-pixel and contact changes at `8f47b096` and `fd94d92d`. Its field digest is `97e9a1ba71df0131cfe3804bff58e26efdfb3d5e466b4a83201b344d0b315fad`. The new compositor adds two carry states, shared attack sequences, a fitted cast and held-equipment depth. The route table excludes retired sheets. Readiness accounts for painting jobs. Verify the field pairs with the [field checker](../../tools/characters/field.cjs) separately from the historical control set.

The earlier armed renderer also changed at `8f47b096`. Its placement metadata now exposes the source canvas for the detail pass. That single change precedes the new field work. The comparison inputs for appearance, portrait, roster and source finishing still match the previous records.

## Field working surfaces

The pre-change comparison at `e0e844ab` includes the decode limit, timeout handling, field face selection and warmups in `1fecaf9d`, `a585f9c4`, `dd0f5256` and `f4505f98`. Those changes postdate the earlier field input table. The following raw source revisions keep the current bank digest and update only the private fitting surfaces in the three drawing modules. The [armed template](../../tools/character-armed/runtime.js) and its production copy keep the same W30 painting block.

| File | SHA-256 | SHA-256 at e0e844ab |
| --- | --- | --- |
| [character_field.js](../../src/character_field.js) | `e32edde46636c98d31fd0b1b5d34130cb77e3766bc19bdf9297fe58d3ad4d609` | `9f2d533060c2a7c7b42fbc4b4f20f9c7c447545a3dce284c3acc4c4787b9963f` |
| [character_identity.js](../../src/character_identity.js) | `3e14f635becc652fe3ed28eb821defe13fd99157a91977b18e462f876cf11ab7` | `af0dcf4d90609cb470990db195e448146f868a700f0e0d5b4f0e25ada7184f83` |
| [character_bank.js](../../src/character_bank.js) | `c2d5a24598c7bdbc1d7d9c8f3ffdce1c812589b1d15b6cdef7f4c05f9c27282b` | `c2d5a24598c7bdbc1d7d9c8f3ffdce1c812589b1d15b6cdef7f4c05f9c27282b` |
| [character_armed.js](../../src/character_armed.js) | `d3a3e08e5194794b8123b18f8ba54bea9b15dc334831fdb1094c7e2a0381b436` | `7401c5c35302e18c73a902c18b27d6081c80f5425e2f553f34f9679bcd3a0917` |

Recheck the source at both stages. The field rendering changes in `d37a69bb` and `b1ba7938` reuse only unshared crops, head fittings and cloak donors. Preserve the frame and its detail, all anchors, contact points, materials and held-item placements. Compare retained poses after turnover as well as immediate output. This register records the renderer inputs. Original artwork approvals and registrations remain unchanged.

## Compact W26 movement sources

Preserve the original compressed bytes, W30 painting block and registration in every case. The [bank](../../src/character_bank.js) and [painter](../../src/rendering/field_painter.js) use one set of movement bounds. For each unique Walk or Run file in the cloth table, split the original 224 × 272 cells in source order. Take the union of every nonzero alpha sample in the file in cell coordinates. Extend all four edges by two pixels within the cell. The stored rectangle gives left, top, width and height. Restore the same offset before reflection, fitting and dye. A source replacement requires fresh bounds and full pixel checks, even if dimensions match.

Across 69 files the 4,480 gait cells occupy about 522 MiB packed versus 1,041 MiB at full dimensions if each file is decoded once. The packed result retains the original 12 and 14 phases. Keep all 23 turn sources whole. Their 230 native cells matched after trimming, but resampling during a transformed cloak fitting could change pixels. Keep the full transformed attack panel for the same reason.

Compared the same synthetic bodies, clothing and mark in Chromium and WebKit against `7aa8cc55`. All 2,977 pose, detail and contact comparisons per engine matched, including 33 retained poses. The worker and page checks covered 294 body and glove fits and 3,608 frames each. The comparison reuses the released W30 block from Git. No private viewer rebuild or new art approval is implied.

| Renderer input | SHA-256 |
| --- | --- |
| [character_bank.js](../../src/character_bank.js) | `edf59f3f3a90c839260442560d3e108c2f3233ec53fff3282bcede1a2a138d9e` |
| [character_field.js](../../src/character_field.js) | `bdd5dcf4950d867536f6c5832e8b04f29ee69ec075e9eddaf58daefa5814b186` |
| [character_armed.js](../../src/character_armed.js) | `5602604996eaab72b8e75a91fe5cd36fb736360f6bd70158b32fa7f4171d32dd` |
| [field_painter.js](../../src/rendering/field_painter.js) | `0a30f4cb2d0f9da1412fbe404eff36e9190021cada3c1eb24251d030a9451ee6` |
| [field_strips.js](../../src/rendering/field_strips.js) | `afbba2069d3159c2cb5e2d84d9ed7fcac32850f8f324401d8a58eea7a4020bc3` |

## Bag artwork readiness

The Bag waits for the promise of its current paper doll. The portrait request, cache, drawing order, fitted pixels, scale and return value stay the same. A new opening has its own canvas. Check the first reveal and close while the sheet is outstanding in the [carry journey](../../qa/journey/carry.cjs).

| Renderer | SHA-256 |
| --- | --- |
| [character_portrait.js](../../src/character_portrait.js) | `7667bcca350bcb9bbc56892faa6f1ff16616b52d0e56ff9b493bc104b2d9f568` |

## Clothing measurements and dye

The main renderer and the field painter can stop after the first complete crown run when the pose supplies body height. Keep the highest qualifying pixel and the full run midpoint. An unknown height still needs the bottom row. Compare the original normalized row coordinate before reading tint pixels. Preserve each renderer’s own hem limits and the painter’s separate travel materials.

Against the [previous release](../RELEASE_HISTORY.md#distant-travel-clothing-storage-and-bag-preview), Chromium and WebKit each matched 14,268 measurement cases from 4,756 native cells in 115 Walk, Run, Turn and Portrait sheets. Compare known height, inferred height and fractional placement for each cell. With a sample dye and material ramp, each renderer matched its own prior RGBA output on measured cells. These checks cover fitting inputs and finished tint pixels. They do not extend art approvals or measure phone frame rate.

| Renderer | SHA-256 |
| --- | --- |
| [character_identity.js](../../src/character_identity.js) | `00f95121f08c6d5dc67d29525cef4bf1db7bb1c9f9e2e6182d15f6f0da484046` |
| [field_painter.js](../../src/rendering/field_painter.js) | `0daa791db2a452a9823a678deb08e207a713c828f47d8bd6ba3e04d6e4c3bb9a` |

## Decision log

- 2026-12-30. Record the two fitting revisions after comparing each to its own previous measurement and dye output. Keep the original artwork and earlier locks.

- 2026-12-30. Expose completion of an existing doll request for the Bag preview without scheduling a second render.

- 2026-12-30. Record the gait rectangles, fitted sources and original transformed donors separately from earlier registrations.

- 2026-12-30. Matched the original image and detail pixels, anchors and metadata in 4,462 synthetic cases per browser across desktop Chromium and WebKit, including 117 retained-pose checks per engine. The integrated renderer passed all 14 input checks, 1,189 painted asset checks and 6,720 field registrations. The private W32 study was unavailable. The released W30 painting block matched byte for byte.

- 2026-12-30. Register the private working surfaces. Retain the earlier input records and check the field paintings independently.

- 2026-12-29. Confirm the field build revisions as shipped. Preserve the earlier reference digests.

- 2026-12-29. Separated the planned field inputs from the mantle review. Retained original registrations and test evidence. Check actor placement, clothing, grip and foot contact in both view sizes before accepting another drawing revision.
