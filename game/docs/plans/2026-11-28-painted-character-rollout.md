# Painted character rollout

Started 2026-11-28. Casey requested six additional hairstyles and the same painted treatment for every human player and NPC through publication.

## Scope and acceptance

- Add short, long and shaggy styles for men, and cropped hair, loose waves and a bun for women. Retain the approved curly and tied-back styles. Reuse fitted head layers across outfits, poses, paper dolls and portraits.
- Resolve old saved style identifiers deterministically to the closest supported painted style. Keep character progression, equipment, color, identity and world movement. Preserve build variation through the new renderer. Headwear must stay attached and give no route back to the earlier body and head sprites.
- Cover creation, the appearance editor, the world including named and generic NPCs, equipped paper dolls, mounted characters, human combat and dialogue portraits. Verify normal save and load as well as prepared visuals before removing fallback paths.
- Keep geometry, gear behavior and asset cache limits stable. Verify that the normal human render paths use the new art or defer drawing while its assets load.

## Milestones

- [x] Paint and register the six style additions. Opened the 390×720 and 1280×800 captures for proportions, collar seams, equipment and hairstyles. Opened the encounter and headwear contact sheet.
- [x] Integrate the painted bodies and heads across players, human services and civilians, and human dungeon and surface encounters. Preserve saved style IDs, hair and skin colors, headwear and height. Existing bearded styles share a fitted beard appearance.
- [x] Review gameplay, portrait, equipment, action and movement coverage. The local Chromium and WebKit creation, save migration and gait checks passed across the three browser profiles. The painted wardrobe, equipment and NPC checks passed on phone Chromium.
- [x] Published the exact source `c2eb5aaf33055e309e737d9a21d29f6addc69b52` through [Actions](https://github.com/caseyschindler123/Brasswake/actions/runs/46176701644). Full core/build, all 720 browser cases and all six hosted flows passed. Opened phone and desktop captures from the public character flow and verified the served HTML hash. The [release record](../RELEASE_HISTORY.md#fitted-characters-and-hairstyles) records the exact hash, dates, CDN recovery and device limitation.

The hairstyle pages add 829,870 compressed bytes. The compositor uses the existing bounded frame and body-page caches. The same hairstyle sheet serves each body’s outfits, builds, colors, paper dolls, portraits and movement. The action rig keeps the fitted pose geometry and draws outfit finishes sampled from the body paintings.

An enlarged review found that the baked ponytail could remain behind a cropped head in side and three-quarter views. The corrected fitting restores the collar and removes the visible tail before compositing the new hairstyle. The walk/run browser check compares the actual side-profile pixels with the original ponytail. Opened side and rear comparisons across the wardrobe before queuing the correction.

The complete grip matrix caught clipped crossbows and translucent fingers on wider paper dolls. The paper renderer now fits the equipped item within the doll bounds and keeps the painted finger cores in front of the grip. All 780 combinations passed on phone Chromium, phone WebKit and desktop Chromium. The mount and human-encounter tests also passed across those profiles.

The first GitHub run also exposed two fixture problems. A battle test could start the player diagonally behind a blocked tile, and the directional NPC audit replayed a zero-progress pose while advancing the fixture's frame number. The fixtures now use a clear cardinal approach and consistent stride samples. The existing gameplay, visible-pixel and cache assertions remain in force. All 36 query-feedback cases and the three directional NPC cases passed locally.
