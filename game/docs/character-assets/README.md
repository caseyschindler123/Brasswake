# Character art master register

[Detailed W34 checklist](W34_CHECKLIST.md) · [W34 approved methods and required controls](w34-methods.md) · [Integration status](../plans/2026-12-19-character-integration.md)

Use this register when planning, generating, fitting, packing, changing or reviewing any human image, movement, wearable or mount in Brasswake. It defines the visual requirements and identifies the measurement set for each build. [Search the phone register](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/assets.html) · [Open the approval ledger](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html)

| Subject | Records |
| --- | --- |
| Wearables and held items | [Armor, clothing, footwear, gloves, cloaks, headwear, weapons, shields, off-hands, jewelry, dojo items and relics](gear.md) |
| Human figures | [Body and face templates](body.md) · [Hair and buzz roots](hair.md) · [Illustrated portraits and named actors](person.md) |
| World cast | [Service and occupation fittings](role.md) · [Additional cast and placement census](cast.md) · [Human encounter templates](encounter.md) |
| Animation | [Actions and outstanding movement requirements](motion.md) · [Walk and run measurements by body and heading](gait.md) · [Skin and sleeve boundaries by pose](measurements/gait-arm-materials.md) · [Presentation requirements](surface.md) |
| Mounts and color | [Horse breeds, tack, rider and ground contact](mount.md) · [Material finishes](finish.md) · [Cloth dyes and hair colors](dye.md) |
| Technical evidence | [Measurement files](measurements/) · [Source revisions and hashes](sources.md) |

### Still Hand Circle masters

The local Still Hand build assigns the existing [Travelling Robe](gear.md#travelling-robe) fit to Odalys Brine, Ilse Fenn, Maud Tallow, Tobin Ash, Brannoch Reeve, Nym Sable, Maren Holt and Bryn Okoro. Their named body profiles, hairstyles, skin tones and cloth palettes carry over. The independent dojo masters retain their existing outfits. Published named portraits remain in their original records. Review evidence for the changed gameplay combinations is pending.

## Which fit to use

| Surface | Measurements and consumer |
| --- | --- |
| Bare head and headwear | Six [body profiles](body.md) each have a frontal doll and five canonical world projections. In the 164 × 160 head crop, x increases right and y increases down. Add (14,16) to enter the 192 × 176 fitting grid. Use the entry for that profile and projection in [the packed identity index](../../src/artfittedidentities.js). Check the item-specific [cap exception](pilots/leather-cap.md), [coif mantle](measurements/mail-coif-shoulder-fit.md) and [hood hem and lining](measurements/cloth-hood-shoulder-fit.md). |
| Hair | Use the [buzz roots and individual cuts](hair.md), ear/temple, collar and shoulder landmarks. Enclosing headwear uses the compressed painting. Circlet and laurel use free hair. The dark man's frontal shaggy cap has a dedicated covered-hair tile. The [loose shoulder corrections](measurements/loose-shoulder-contact.md) apply only to their listed profiles, views and states. |
| Equipped frontal doll | On the 300 × 450 doll use the [bent-arm fit](measurements/frontal-equipped-grip.md). The item record gives its game ID and fitted pivot. World action grips, resting-hand rows and the earlier armory-board measurements have their own coordinate systems. Book, orb and shield use their separate carry poses. |
| Walk, run and combat | Use the [gait register](gait.md) and [action requirements](motion.md). Resolve heading, authored phase, foot contact and both palms in the actual runtime pose. Protect the near shoulder and upper arm through the complete cycle. For Tallyport, account for the [town camera](../TOWN_DESIGN.md) when comparing screen direction. |
| Cloth, worn gear and colors | Resolve material ownership from the outfit. Use the [cape/shoulder guide](measurements/shared-cape-and-shoulder-fit.md) for the fastening and near/far panels, [limb rows](measurements/worn-hand-foot-rows.md) for cuffs and soles, and the equipped-arm guide for closed fingers. Validate exposed skin and adjacent fabric separately. |
| NPCs and mounts | For an illustrated speaker use the [person record](person.md) and the current actor resolved by [NPC appearance](../../src/npc_appearance.js). For riding use the [painted bay and herd guide](../PAINTED_HORSES.md) and [breed registrations](mount.md). |

To reconstruct a fitted head layer, look up its eight numbers in the packed identity index. They give source x/y/width/height, destination x/y and destination width/height. Preserve alpha. Westward gameplay projections mirror the corresponding eastward view. The monocle has eighteen face-visible tiles across the six profiles (doll, south and southeast). Its side and rear views have no painted lens.

A dated study documents its own source. When a later fitting changes one projection, keep the previous values with that study and link the replacement from the affected entry. Compare the current generated index, the consumer that selects it, and the scoped approval before using a fit. The [equipped-arm release](../RELEASE_HISTORY.md#equipped-paper-dolls) records the shipped grip. Phone decisions belong to their exact card revisions.

## Build from an entry

Follow the [artwork review protocol](../ART_REVIEW_PROTOCOL.md) when selecting a source, capturing the consumer and recording a decision. The [post-31 audit](pilots/framework-audit-2026-12-01.md) identifies the original defects and coverage gaps. The [December 2 publication record](../RELEASE_HISTORY.md#reviewed-character-art-and-farm-horses) records the December 2 head, wearable, portrait and horse release.

1. **Find or add the stable ID.** Use the underlying design or named person. Keep saved IDs and alternative display names in its record. Add a new record before drawing anything that has no existing match. Record whether the change requires an icon, new painting, shared layer, dye, fitted projection, motion or review proof. When a body, outfit, motion or finish is reused, reference that ID.
2. **Read the dimensions in their own coordinate system.** Open the linked fit, choose the matching body, view, item, outfit and phase, and record the source revision. Distinguish physical centimeters, normalized grip coordinates, atlas rectangles and destination pixels. Preserve axes, origin, handedness, camera, pivot, scale, frame timing and occlusion order. If the fit or projection is missing, measure it and update the entry before building that variant. Unresolved or hidden landmarks stay unresolved.
3. **Build from the applicable template.** Use the approved elevated camera for gameplay and the separate frontal paper doll for equipment. Keep scalp roots, free/compressed hair, near and far limbs, and garment layers registered. Named dialogue and story comparisons use the historical illustration, the current illustration from its consumer, and the actual town actor. For mounts compare wild and saddled bodies at the same heading and phase.
4. **Verify what is worn or displayed.** Inspect the packed result enlarged and at game size. For motion, inspect contact, extremes, reversal and recovery. For a new wearable, exercise its applicable poses on both bodies and the extreme fits it supports. Check the shoulders, elbows, knees, grip, opposite hand, shield and weapon crossings. Preserve skin and fixed trim when dyeing.
5. **Update the same record in the change.** Record changed measurements, source hash or commit, supported views, known gaps and the proof Casey reviewed. Link every stable register ID to at least one card in the existing phone ledger's assetIndex. Publish new paintings, body and head templates, motion, equipment, finishes, dyes, portraits and mounts there unless Casey requests a local review. Keep missing proofs visible and flaggable. Record the exact revision, selected view and one-based frame for feedback. Existing group approvals retain their original scope. A changed image, fit or review scope needs fresh evidence. Record release evidence separately when the game ships.

## Reading and maintaining the data

Each section contains one JSON object per fenced block. The stable `id`, `group`, `title`, `spec`, `requires`, `fits`, `sources` and `review` fields are the build contract. The optional `gap` names an unresolved requirement. Link measurement files relative to this directory and source keys to [the source inventory](sources.md). Add a new category to the subject table above so the phone browser can discover it. Edit the category records here. The phone register and approval proofs have separate publication and revision histories.

**Evidence has a scope.** A paper-doll grip measurement verifies that fixture. A plate slash study supplies a reference for that weapon, outfit and action. Neither certifies every body, angle or movement. A family proof, a historical approval and a current item-specific approval are different facts. An empty review list means that no review revision is linked. An empty fit list means no numeric fit has been linked to this record. Some entries, such as colors, intentionally inherit their fit from the underlying item.

**Baseline and reconciliation.** The initial import reconciles the painted runtime gear catalog and 24 unique relic definitions at `5c3563e`, the local art studies, and the 71 named portrait consumers. Runtime code continues to own gameplay behavior. A candidate measurement, archived view count or roster appearance is evidence from its named source, not a release receipt. The 571 placement records include repeats and encounters. Enchantments, quality tiers and dyed variants reuse the registered design unless they change its silhouette, geometry, materials or action. Keep newly discovered content, missing measurements and unverified uses visible as gaps.

When changing a gameplay catalog or adding art, compare its affected IDs against this directory. Check that each applicable ID resolves to one entry, aliases resolve to the same design, required views are represented or marked open, linked files exist, and every review link resolves to the intended item and revision. Historical records keep their IDs when a source is superseded.

[December 1 local fitting evidence](measurements/2026-12-01-reviewed-fits.md) covers the shared head, nape, extremity and book-carry repairs included in the December 2 release.

The [mail coif shoulder measurements](measurements/mail-coif-shoulder-fit.md) describe the frontal drape for both bodies. The [cloak fastening and sleeve checks](measurements/shared-cape-and-shoulder-fit.md) identify the affected gait and hair layers and their approval evidence. The [Cloth Hood guide](measurements/cloth-hood-shoulder-fit.md) records the restored registration and rear-quarter exception. Use the [portable register check](pilots/register-check.md) to reconcile a checkout with a review-site snapshot.

The [loose-hair shoulder guide](measurements/loose-shoulder-contact.md) records the selected cloth control, profile-specific fits and the approved source tiles from commit 156ce4d.

## Released creation preview and December 4 register audit

The released [creation and return surface](surface.md#character-creation-and-return) uses the fitted frontal doll and the same directional actor as [the Marigold scene](surface.md#ship-and-rescue). The ledger counts below describe the December 4 audit against game source `25bd260` and its review-site revision.

The [public game release](../RELEASE_HISTORY.md#tallyport-streets-and-interiors) includes the [skin and sleeve correction](measurements/gait-arm-materials.md). All 32 walk/run entries link their phase measurements, the shared arm guide and the current comparison. Use the gait card for skin and dye checks. Older correction cards document specific crown, jaw and seam checks. All 24 equipped primary items have six paired outfit views each on the phone ledger, covering both bodies in 144 comparisons.

The December 4, 2026 Pacific audit matched all 357 asset IDs to the public catalog. The register links 126 measurement files and 51 source receipts. Its 573 revision references cover 452 distinct character proofs. Shared comparisons appear on multiple records. Of 489 ledger cards, 29 request missing evidence and eight cover dungeon entrances outside this register.

**75 records have documented coverage gaps.** These include the 29 proof requests. A shared material palette, appearance sample or pose can be available while an individual finish, worn fit or action still needs evidence. The [phone ledger](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html) shows each reviewer's decisions for the displayed revision. Counts of proofs and gaps measure coverage only.

## Earlier source audit at 05884c0

The audited game source was the published `05884c0`. Documentation checkout `7f5604d` carried the same renderer and assets. All 357 register IDs mapped to the served ledger, and all 244 stored proof references matched their card revision. The [register check](pilots/register-check.md) reproduces the ID, fit-file and revision comparison with a fresh catalog. A card match identifies the evidence presented to the reviewer.

Source checks covered all 36 head registrations, the free and compressed variants of 21 profile-specific cuts across six views, all 577 fitted-atlas rectangles, the 32 eight-phase walk/run records, both hand sides for all twelve body/outfit pairs and all 24 primary pivots. The 71 named illustrations matched their size and hash receipt, and the registered looks matched the actor descriptors. The ten breed atlases matched size and hash. Material palettes and cloth/hair colors were compared with their runtime definitions.

That audit recorded 65 gaps. The current register also explicitly marks nine individual finish samples and the placement census that already had proof requests in the ledger.
