# Artwork production and review

Use this alongside [art direction](03_ART_STYLE.md), the [character art register](character-assets/README.md) and the [release workflow](05_CODING_WORKFLOW.md). The register owns human, wearable and mount requirements. Other visual families use their existing art-style section, source receipt and consuming scene. This protocol connects those records through production and review.

Use the [fit lookup](character-assets/README.md#which-fit-to-use) to identify the surface before copying coordinates. For a frontal primary item, compare the registered pivot and arm on the actual outfit before checking fingers, blade and offhand in the composed Bag.

## Start with the wearing or viewing intent

Find the latest explicit decision for this asset, surface and view. Identify the selected painting, the rejected example when one exists, and the visible difference Casey cared about. A rule about a frontal mail mantle, a particular Leather Cap, or the rear of a cloth hood applies only to its recorded scope. When two sources disagree, preserve the older decision as history, give the superseding proof and explain which views changed. A generic limit cannot silently replace a selected silhouette.

For each changed part, record its stable identifier, the consumer that draws it, the coordinate system and the source revision. Keep the applicable scale, origin, axes, left/right convention and alpha threshold with the numbers. Distinguish physical measurements, a sampled observation, a target and an allowed tolerance. Link the actual inherited fit for a finish or dye. Track icon-only, procedural, individually measured, inherited and still-unmeasured uses explicitly when adding or revising a record. Preserve the source receipt, original archive locator, input hashes and rebuild entry point. An archive available on only one machine is a recovery dependency.

## Choose the smallest proof that exposes the risk

For generated art, retain the selected reference, prompt/settings receipt and original output alongside the packed result. Follow the existing authorization for generation and settings changes. For an external model or image, retain its exact source and applicable attribution or license with its intended use, including use as a motion reference.

| Art family | Show and check |
| --- | --- |
| Heads, hair, hats and clothing | Compare the registered bare painting, isolated layer, packed placement and worn result. Inspect the ear edge or rear exit with loose and compressed hair where applicable. Check both matte backgrounds for fringe. Check the affected doll and gameplay projections independently. |
| Human movement, weapons and shields | Record display frame, renderer request/time, authored pose and heading. Sample the midpoint of each authored duration when checking a full cycle. Compare equipped and unequipped frames at identical origin, phase and camera. Inspect grip, near/far hand, weapon/shield crossings, knees, shoulders, and foot contact where affected. |
| Named portraits and materials | Resolve the actual actor and surface. Compare historical and current illustrations with the current town actor or paper doll. Record identity, complexion, clothing and hair ownership and the item's carried/readied state. For dyes, test the intended surface and adjacent skin, hair, trim or clothing for unwanted changes. |
| Mounts and other creatures | For a mount compare wild/saddled and mounted versions on matching headings and phases. Check ground origin, displacement per cycle, contact, rider seat and tack occlusion. For a creature, check scale, heading, contact and its actual encounter action. See [creature and mount direction](03_ART_STYLE.md). |
| Terrain, architecture, scenery and props | Inspect the source cut and the assembled scene at play scale. Select adjacent tiles, doorway, shoreline, rails, furniture, footprint or moving actor that reveals seams or incorrect depth. Use the registered entrance/ground point for interactions. Show the actual approach or cutaway when that behavior is part of the change. |
| Icons, interface, illustrations and effects | Use the consuming inventory cell, menu state, story presentation or effect over the actual scene. Check legibility at its smallest intended size. For animation check onset, impact, end and repeat as applicable. Record procedural parameters and the consuming code revision when no bitmap exists. |

Review a measured scene at the actual opening or approach. Include the near surface that should hide a drop, an exposed face for comparison, and a moving actor at the boundary. Check landings from both directions and either edge. For creature preparation and release, inspect whether the pose and effect are readable with the normal HUD. For creation, compare the live preview, the actor on the Marigold and the same appearance after a checkpoint reload. [Measured town rules](TOWN_DESIGN.md) · [Dungeon visual rules](DUNGEON_DESIGN.md)

If the proof looks wrong, reproduce the exact view first. Disable one contributing layer or compare with a bare/no-item control. Inspect source paint, alpha or material mask, atlas rectangle and final layering until the first change in appearance is located. Record the implicated shared component and list its actual consumers. Test the affected cases plus a control that should retain its pixels. Crop-level agreement establishes registration. The final composed image establishes what the player sees.

Use a known bad and selected example for a recurring defect. Include an independent positive requirement when one failure test can pass a visibly wrong design. For example, a coif with no floating pixels can still lack cloth on the shoulders. Inspect for continuous contact on both pauldrons while retaining ring pitch. Keep numerical results and Casey’s visual decision separate.

## Carry a decision into the next build

Record these facts in the owning entry or a linked evidence note for each changed proof. Apply them to the changed part only.

| Fact | Evidence to retain |
| --- | --- |
| What was built | Asset ID, source and packed revisions, renderer version, pose/view, affected siblings and an explicit control. Identify unreconciled sources. |
| What was checked | Rule and units, expected/actual result, tested combinations, known gaps, and an image or frame strip from the named surface. Record device emulation accurately. |
| What Casey reviewed | Every character-art register entry belongs in the existing phone ledger, including entries awaiting a proof. Provide independent decisions for independently reviewable designs and motions. Group their labeled angles and frames under the decision. Other general artwork uses direct chat images unless Casey requests a ledger batch. For a chat decision retain the proof hash or immutable reference, date, scope and the accepted or rejected feature. Keep private feedback in its existing access boundary. |
| What changed later | Superseded proof and reason, exactly which component changed and whether it needs fresh review. An unchanged portrait can retain its approval while a new motion comparison awaits review. Reconstruct old decisions from the original revision and proof bytes. A link that opens the latest card is a navigation aid. |
| Where it exists | Distinguish source worktree, packed candidate, review-site version and published game source. Follow the existing release workflow when a game release is authorized. |

At a handoff, compare the proposed register revision with current main, the live review catalog and outstanding chat decisions. Match each original flag by batch, item and proof revision. Check the actual reviewer's decision at that revision and preserve unreviewed siblings and later additions separately. When a gallery revision changes during the operation, refresh the snapshot before reporting totals. Keep candidate-only design findings identified as such. [Worked audit of the 31-flag batch](character-assets/pilots/framework-audit-2026-12-01.md)
