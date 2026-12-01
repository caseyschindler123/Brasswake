# November 30 playtest changes

Complex. Walking across a dungeon threshold changes the shared movement and arrival contract. A transition on spawn or a trigger behind a blocked cell would strand the player.

## Implementation

- [x] Direct interactions. Tap a visible person, object, or its name to use it within reach. Preserve keyboard activation, target identity, line of sight, shop actions and guided play. Attach dialogue to its speaker without moving the camera. Native body and name taps, overlapping guide, venue signs and camera position passed browser checks. The full warrior first day passed after separating building sign metadata from scenery height.
- [x] Navigation and phone layout. The waypoint card follows the pin through maximum zoom and pan. Chromium, WebKit and desktop chart checks passed. Mobile rotation checks recovered from late portrait measurements, verified the canvas size and activated the map by its displayed touch coordinates. Reviewed portrait, landscape and desktop captures.
- [x] Doorways and scenery. Register the painted opening with a walkable threshold and return landing. Walk into or out of a dungeon once per crossing. Retain visited-floor shortcuts and guided entry. Give the Barrows door a recessed interior. Show the dojo ground floor through the upstairs gallery. Review ground, soft vegetation and solid props against their painted bases.
- [x] Combat. Resolve aggro and attacks independently for nearby hostile creatures. Tune close-range awareness and damage against representative hero attacks. Preserve safe areas, passive wildlife, telegraphs and paused SQL time. Desktop and phone checks observed two enemies hit a running player.
- [x] Queries and healing. Vary prompts within each Circle while preserving the draft on resuming the same action. Apply the base bandage, draught or mage heal immediately, offer one optional 25 percent boost, charge once, and show the full correct answer for a failed committed query. Dismissing Details clears the result bar. The rule tests and three browser profiles checked base healing, the single bonus, query diversity and the complete solution.

## Verification and release

Local checks covered all eight dungeons across their four floors, including centered crossings, safe return positions, loot and visited-floor shortcuts. The warrior, thief, mage and crafter completed the first day through normal inputs. A production-mode rehearsal walked through both faces of the Barrows after using a bandage, verified that the boost offer closed on crossing, and set a waypoint on the zoomed dungeon map. The full local core gate passed. Phone screenshots and input checks used browser emulation.

- [x] Run focused rules and browser checks. Exercise real movement through the doorway both ways, simulate a lone enemy and a pack, and test repeated phone rotation and actual touch hits.
- [x] Open and inspect phone and desktop scene captures. Review the final diff, master documentation, Decision log and any intentional changes to tests.
- The first exact-commit run exposed a second WebKit click on a neighboring nameplate, a creature label displaced by the target panel, and older checks that assumed mandatory SQL healing or passable barrels. The repaired input paths passed in both phone browsers. The dungeon checks still compare every floor cell, and the combat checks assert actual health and supply costs.
- [ ] Integrate after the terrain release owner finishes. Check the exact main commit in CI, hosted commit and HTML hash, and relevant live player flow. Record the release and remaining device limitations.
- December 1 hosted verification. The playtest source passed 915 browser cases and published. Repeated offline checks encountered transient HTTP 503 responses on different assets. A separate download verified all 3,108 files and cold-restored a save. Retry an individual 502, 503 or 504 twice within its original timeout. Keep integrity checks, permanent-error reporting, resumable partial files and previous-version recovery. Recheck the full public pack and the asynchronous arrival screen.
