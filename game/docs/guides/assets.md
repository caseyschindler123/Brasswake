# Add or revise artwork and animation

[All guides](README.md) · [Character register](../character-assets/README.md) · [Artwork index](../ARTWORK.md) · [Character rendering](../artwork/characters.md) · [Field rendering](../artwork/field.md)

Start with [authored images](../03_ART_STYLE.md#authored-images). Reuse finished artwork or record a missing source. Never draw game images with code. For interchangeable equipment, keep each fixture and the displayed gear separate and check both the empty and fitted views.

## Choose a starting point

For people, wearables, held items, portraits and mounts, start in the **[character register](../character-assets/README.md)**. Find the same subject, task and camera in the [production handbook](../character-assets/SPRITE_PRODUCTION.md) and [study checklist](../character-assets/W34_CHECKLIST.md). Reproduce one existing view before changing it. Record missing requirements and measurements in the subject entry before drawing.

| Asset | Reusable starting point | First comparison |
| --- | --- | --- |
| Complete vessel | [Skiff and working boats](../../src/scene_personal_boats.js) and [arrival deck](../../src/scene_ship.js) | Register the painted waterline and pilot stance. Have a separate reviewer inspect the [occupied hull](../world/movement.md#vessel-artwork) at both screen sizes. |
| Household equipment displays | [Estate painter](../../src/scene_estates.js) | Compare an empty fixture with a fitted one. Align the wall angle, shoulder line and visible base for [each finish](../systems/housing.md#weapon-racks-and-armor-stands). |
| [NPC](npcs.md), portrait or hair | [Body](../character-assets/body.md), [named actor](../character-assets/person.md) and [roster](../../src/character_roster.js) | Match the speaker and field identity. Compare the bare head and fitted hairline on the same body. |
| [Equipment](equipment.md) or outfit | [Gear](../character-assets/gear.md), `gear/w0` for a weapon or `gear/armor-tunic` for a garment | Reuse the mask for a finish change. Refit a changed outline, grip or hem through the full motion. |
| Rider or [creature](creatures.md) | [Mounted fit](../character-assets/measurements/mounted-field-fit.md) and [creature family](../CREATURE_ANIMATION.md) | Match the ground anchor and phase. Check planted feet, tack and attack reach at play scale. |
| [Building](buildings.md), prop or [menu icon](menus.md) | [Object curation](../03_ART_STYLE.md#curating-world-object-artwork) and [rebuild routes](../../../REBUILD_ART.md) | Compare the cut to its assembled doorway, passing actor or smallest occupied cell. |

Use [template recovery](../character-assets/template-recovery.md) to locate the actual inputs. Preserve original names, hashes, masks, licenses, selected references and prompt receipts privately. Follow [generation permissions](../PROJECT_INSTRUCTIONS.md#standing-rules). Obtain Casey’s approval before a paid full image run or a change to prompts, model or quality.

## Worked example

Trace the Longsword from [weapon variant 1](../../src/painted_gear.js) to [Bellwarden Longsword](../character-assets/gear.md#bellwarden-longsword), `gear/w1`. A longer blade would need new clearance evidence. Use the existing blade as the unchanged control.

1. **Resolve the inputs.** In the [bank](../character-assets/character-bank.json), look up `jobs["gear/w1"]` and `sourceDecisions["gear/w1"]`. The checklist assigns icon to W24 view 2162, grip to W26 view 4079, carry and clearance to W30 view 6201, walk and run to 6202 and 6203, and attack to W29 view 5938. Keep each revision with its task.
2. **Fit the Bag.** [CharacterPortrait](../../src/character_portrait.js) resolves `folio/arms/data.json` in `plan`. The [packed entry](../../src/character_data.js) gives `object-w1.webp` a 67 × 354 canvas and right-hand grip `[33.5, 309]` in source pixels. `hand` applies the outfit offset, body width, −17° rotation and vertical clearance adjustment. Keep the [earlier normalized pivot](../character-assets/measurements/grip-w1.md) with its own fixture. Check fingers in front of the handle and the far edge behind the palm.
3. **Test movement.** Follow [field selection](../../src/character_field.js) and [armed poses](../../src/character_armed.js). Use the [watch uniform check](../../qa/rules/town-hours.test.cjs) for a Knight’s Plate wearer with sword and tower shield. Compare empty and equipped hands at the same origin, zoom and phase. Inspect both bodies and eight headings through carry, walk, run, strike and recovery. Watch the tip cross the shield, knees and ground.
4. **Rebuild the affected route.** Follow [character production](../character-assets/SPRITE_PRODUCTION.md#files-and-reproducibility) for the [bank exporter](../../tools/characters/pack.cjs) and [portrait tool](../../tools/character-portrait/index.cjs). Replay unchanged inputs first. Stop on missing sources or unexplained differences. Update the source job, evidence and routing, regenerate the affected outputs, then compare IDs, aliases, paths, dimensions and hashes. Leave generated tables and `dist` to their tools.

## Template

```text
[ ] Stable id <...>. Aliases <...>. Runtime consumer and action <...>. Closest existing control <...>.
[ ] Source revision and digest <...>. Private locator key <...>. License or generation receipt <...>. Missing inputs <...>.
[ ] Subject entry <...>. Required surfaces <...>. Study view and revision per task <...>. Open gaps <...>.
[ ] Body, outfit, camera, heading <...>. Origin, axes, units and scale <...>. Pivot or ground contact <...>.
[ ] Pose, request time, display frame and duration <...>. Contact interval <...>. Expected, tolerance and observed <...>.
[ ] Producer <...>. Output routes and hashes <...>. Manifest delta <...>. Packaged and offline paths <...>.
[ ] Known failure and control <...>. Composed proof hash <...>. Devices and limits <...>. Unchecked combinations <...>.
[ ] Review id, revision, date and scope <...>. Decision or pending <...>. Superseded proof and reason <...>.
```

## Verification

For an asset drawn in the field, choose its [world anchor](../artwork/field.md#shared-camera-and-world-placement) before changing the artwork. Check it beside a stationary landmark during [vertical and diagonal travel](../BROWSER_DEVELOPMENT.md#field-motion). Check the visible edge, contact shadow and clickable area together.

- Check [graphics](../../qa/rules/graphics.test.cjs) and [packed art](../../../arttools/check_packed_art.js). Compare the [package selection](../../character-package.cjs) and built offline manifest with the [accepted inventory](../../../arttools/packed_manifest.json). Confirm the actual consumer loads through [CharacterBank](../../src/character_bank.js) where applicable. Preserve historical comparison files and approved baselines.
- Inspect 390 × 720, 844 × 390 and desktop captures. Play a full loop, then sample each authored duration at its midpoint and step through contact and wrap. Retain a failing frame, its neighbors and an unchanged direction. Check cold load and a cached outfit swap. Distinguish emulation from physical devices.
- Follow the [review protocol](../ART_REVIEW_PROTOCOL.md). Record measurements, gaps and exact proof revision in the owning entry. Link character decisions to the phone ledger. Keep a changed motion pending until reviewed. A passing test or a checked study box gives no personal approval.

## Decision log

- 2027-01-02. Check occupied boat paintings through steering and docking.

- 2026-12-31. Check for authored sources before planning placement or animation.

- 2026-12-29. Check placement during travel before adjusting artwork to compensate for a moving layer.

- 2026-12-27. Trace the Longsword through task-specific studies, the current portrait transform and field checks so each new fit carries its own evidence.
