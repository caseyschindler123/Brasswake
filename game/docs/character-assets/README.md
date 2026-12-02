# Character art master register

Use this register when planning, generating, fitting, packing, changing or reviewing any human image, movement, wearable or mount in Brasswake. It defines the visual requirements and identifies the measurement set for each build. [Search the phone register](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/assets.html) · [Open the approval ledger](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html)

| Subject | Records |
| --- | --- |
| Wearables and held items | [Armor, clothing, footwear, gloves, cloaks, headwear, weapons, shields, off-hands, jewelry, dojo items and relics](gear.md) |
| Human figures | [Body and face templates](body.md) · [Hair and buzz roots](hair.md) · [Illustrated portraits and named actors](person.md) |
| World cast | [Service and occupation fittings](role.md) · [Additional cast and placement census](cast.md) · [Human encounter templates](encounter.md) |
| Animation | [Actions and outstanding movement requirements](motion.md) · [Walk and run measurements by body and heading](gait.md) · [Presentation requirements](surface.md) |
| Mounts and color | [Horse breeds, tack, rider and ground contact](mount.md) · [Material finishes](finish.md) · [Cloth dyes and hair colors](dye.md) |
| Technical evidence | [Measurement files](measurements/) · [Source revisions and hashes](sources.md) |

## Build from an entry

Follow the [artwork review protocol](../ART_REVIEW_PROTOCOL.md) when selecting a source, capturing the consumer and recording a decision. The [post-31 audit](pilots/framework-audit-2026-12-01.md) identifies the original defects and coverage gaps. The [December 2 publication record](../RELEASE_HISTORY.md#reviewed-character-art-and-farm-horses) identifies the artwork installed in the game.

1. **Find or add the stable ID.** Use the underlying design or named person. Keep saved IDs and alternative display names in its record. Add a new record before drawing anything that has no existing match. Record whether the change requires an icon, new painting, shared layer, dye, fitted projection, motion or review proof. When a body, outfit, motion or finish is reused, reference that ID.
2. **Read the dimensions in their own coordinate system.** Open the linked fit, choose the matching body, view, item, outfit and phase, and record the source revision. Distinguish physical centimeters, normalized grip coordinates, atlas rectangles and destination pixels. Preserve axes, origin, handedness, camera, pivot, scale, frame timing and occlusion order. If the fit or projection is missing, measure it and update the entry before building that variant. Unresolved or hidden landmarks stay unresolved.
3. **Build from the applicable template.** Use the approved elevated camera for gameplay and the separate frontal paper doll for equipment. Keep scalp roots, free/compressed hair, near and far limbs, and garment layers registered. Named dialogue and story comparisons use the historical illustration, the current illustration from its consumer, and the actual town actor. For mounts compare wild and saddled bodies at the same heading and phase.
4. **Verify what is worn or displayed.** Inspect the packed result enlarged and at game size. For motion, inspect contact, extremes, reversal and recovery. For a new wearable, exercise its applicable poses on both bodies and the extreme fits it supports. Check the shoulders, elbows, knees, grip, opposite hand, shield and weapon crossings. Preserve skin and fixed trim when dyeing.
5. **Update the same record in the change.** Record changed measurements, source hash or commit, supported views, known gaps and the proof Casey reviewed. Link every stable register ID to at least one card in the existing phone ledger's assetIndex. Publish new paintings, body and head templates, motion, equipment, finishes, dyes, portraits and mounts there unless Casey requests a local review. Keep missing proofs visible and flaggable. Record the exact revision, selected view and one-based frame for feedback. Existing group approvals retain their original scope. A changed image, fit or review scope needs fresh evidence. Record release evidence separately when the game ships.

## Reading and maintaining the data

Each section contains one JSON object per fenced block. The stable `id`, `group`, `title`, `spec`, `requires`, `fits`, `sources` and `review` fields are the build contract. The optional `gap` names an unresolved requirement. Link measurement files relative to this directory and source keys to [the source inventory](sources.md). Add a new category to the subject table above so the phone browser can discover it. The phone view reads the category records directly from this repository; edit them here.

**Evidence has a scope.** A paper-doll grip measurement verifies that fixture. A plate slash study supplies a reference for that weapon, outfit and action. Neither certifies every body, angle or movement. A family proof, a historical approval and a current item-specific approval are different facts. An empty review list means that no review revision is linked. An empty fit list means no numeric fit has been linked to this record. Some entries, such as colors, intentionally inherit their fit from the underlying item.

**Baseline and reconciliation.** The initial import reconciles the painted runtime gear catalog and 24 unique relic definitions at `5c3563e`, the local art studies, and the 71 named portrait consumers. Runtime code continues to own gameplay behavior. A candidate measurement, archived view count or roster appearance is evidence from its named source, not a release receipt. The 571 placement records include repeats and encounters. Enchantments, quality tiers and dyed variants reuse the registered design unless they change its silhouette, geometry, materials or action. Keep newly discovered content, missing measurements and unverified uses visible as gaps.

When changing a gameplay catalog or adding art, compare its affected IDs against this directory. Check that each applicable ID resolves to one entry, aliases resolve to the same design, required views are represented or marked open, linked files exist, and every review link resolves to the intended item and revision. Historical records keep their IDs when a source is superseded.

[December 1 local fitting evidence](measurements/2026-12-01-reviewed-fits.md) covers the shared head, nape, extremity and book-carry repairs included in the December 2 release.

The [mail coif shoulder measurements](measurements/mail-coif-shoulder-fit.md) describe the frontal drape for both bodies. The [cloak fastening and sleeve checks](measurements/shared-cape-and-shoulder-fit.md) identify the affected gait and hair layers and their approval evidence. The [Cloth Hood guide](measurements/cloth-hood-shoulder-fit.md) records the restored registration and rear-quarter exception. Use the [portable register check](pilots/register-check.md) to reconcile a checkout with a review-site snapshot.

The [loose-hair shoulder guide](measurements/loose-shoulder-contact.md) records the selected cloth control, profile-specific fits and the approved source tiles from commit 156ce4d.
