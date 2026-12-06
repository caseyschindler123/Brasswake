# Dungeon catalog feedback

**Released December 6, 2026.** See the [regional release](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion) for exact verification and [Dungeon Design](../DUNGEON_DESIGN.md#water-frontage-stair-portals-and-captions) for current practice.

Casey reviewed the frozen regional catalog at cf3a16a. This follow-up covers dungeon visuals, supports and warning plates. The scope is complex because the same measured portal must agree across 32 physical floors, foreground masks and responsive HUD layouts. The work uses the existing terrain, travel, gates and reward rules.

| View | Acceptance check | Implementation | Verification |
| --- | --- | --- | --- |
| D1-01 | The ascent leads into a visible dark opening at the backing wall. Verify both sorts of bay and all regions. | Register both real wall faces from the A bay. Extend the upper platform from the last riser to its recess. Use thick returns and an upper stone hood where the wall is low. | Checked 32 solid backing walls, eight regional entrances in-game, and 160 native crossings with fractional positions, reversal and reload. |
| D1-04 | Both crane feet seat on one wet masonry pier. Water visibly meets the sides. | Measured the two painted foot contacts and widened the pier within the original solid cell group. Added foot and waterline shading. | Projection check, matched scene, and native-zoom close-up. |
| D2-02 | The wheel sits on one block of bearing masonry with no extra tile square. | Clip the baked paving and carry both supports to a measured mineral-stained bearing. | Matched channel scene and native-zoom close-up. |
| D2-05 | The entrance view shows the same seated wheel from its surveyed approach. | Uses the same support and material policy as Reed Channels and all equivalent Sluice sites. | Matched entrance scene and audit of all liquid-backed landmarks. |
| D4-04 | The root crown meets soil and water at its actual height. | Low irregular clay contact uses the floor geology and shares its elevation with the sprite. | Matched desktop and 390 × 720 Taproot Chasm scenes. |
| D7-02 | The cascade emerges from the water with a low waterline and no high separate pedestal. | The glacier cutout loses its baked pavers and settles against a low non-walkable ice base. | Matched cistern, native-zoom close-up, and both ledge orientations checked. |
| D7-04 | Frosted drawbolt reads as the existing covered-way control. Vault chest has an Ice Halls design. All eight vaults have coherent open and closed art. | Eight transparent chest pairs and one ice bolt use current interactable IDs, placement and saved claim state. | Compared every vault at its surveyed location and applied the saved claim through the scene refresh. Verified nine packed assets in the offline manifest. |
| D6-03 | Every warning fragment is visible at 844 × 390 and narrower sizes. The caption tap area follows the plate. | Use actual HUD bounds, protect the avatar, and wrap at the last separator when there is space for a second line. | Matched 844 × 390 view and native joystick browser case at 844 × 390, 660 × 350, and 390 × 720. |

## Dependencies and ownership

The coordinator integrates the result atop the dungeon shoreline, silhouette and contour sources and owns combined review and deployment. Dungeon rendering and native art packs are owned here. The shared scene changes are limited to fitting dispatch and stair caption placement. The creature project owns creature art, motion and combat. The packed-manifest entries are confined to the dungeon family.

## Evidence and release

Matched in-game frames, original art sources, route receipts and the issue-by-issue audit live in the shared regional-batch workspace. The three [art source receipts](../../../arttools/dungeon_furnishings_inputs.json) record full prompts, hashes and references. Repack with [the dedicated Node tool](../../../arttools/dungeon_furnishings_pack.cjs). Asset source files remain in the local archive.

These captures use disposable fixture accounts and emulated phone viewports. Vault claim photos exercise the saved-state presentation. The native staircase sweep covers floor changes independently of the photos. The coordinator owns release approval and physical-device review.
