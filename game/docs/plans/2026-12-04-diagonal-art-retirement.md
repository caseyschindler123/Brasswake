# Retire superseded diagonal world art

Released on December 5, 2026 UTC in [the diagonal world update](../RELEASE_HISTORY.md#diagonal-world-and-character-entry). The build plan and local observations below are historical.

The later regional cleanup sources remove 70 estate files (9,121,992 offline bytes) and 11 town and dojo images plus three skyline cuts (about 1.85 MB). The closed and open facade images kept in this earlier pass are part of the later removal. Dungeon and creature audits found their checked assets still had live consumers. The cleanup release has its own verification. [Current rebuild paths](../../../REBUILD_ART.md#replay-the-owning-packer-for-newer-art)

## Scope and risk

The diagonal dungeon scenes replace the expedition paintings and flat gate sprites. Measured landmarks replace the old bank and dojo exterior sheets. Some shared atlas dimensions still define collision around older saved homes and rural buildings. Verify rendering and saved positions before retiring those assets. Keep the eight painted dungeon surface entrances and unrelated atlas entries used by the current game.

## Milestones

1. Trace the compiled diagonal dungeons, all town landmark renderers and affected preloads. Remove the superseded files and stop the applicable packers from rebuilding them.
2. Verify the packed and offline inventories, representative phone and desktop scenes, dungeon save recovery and old estate rendering. Confirm there are no missing-art requests and that travel, door use and collision still work.
3. Integrate the completed housing redesign. Move inherited geometry data out of superseded image registrations where required. Verify old saved homes at sites where the retrofit succeeds and at sites where the original footprint is still needed.
4. Commit verified changes locally. The four-project release owner handles publication.

## Local integration results

- Removed 85 packed files. The common-object and mountain scenery atlases also lost the old exit and cave cuts. Preserving the visible pixels of the 40 surviving cuts required lossless encoding for these two atlases. Net packed-art reduction is 7,730,928 bytes.
- Kept the eight painted surface entrances, dungeon materials and creature cuts still selected by the renderer, regional stairs used while entrance images decode, and the 66 walk-in estate images still used by catalogue previews and level-camera façades.
- The combined terrain mask and the modular artwork selection of all 91 small rural buildings matched before and after removal. All 16 bank and dojo landmarks retained their measured foundations. The old dungeon save, old dojo gallery save, two estate retrofit paths, and the displaced legacy house passed browser checks.
- Opened the Old Barrows and Crystal Vaults captures at 390×720 and desktop.
- The 81 focused Node tests, two Python packer tests, all eight selected desktop browser scenarios, and the Chromium phone cold-offline download and reopen passed. The offline manifest contains 3,104 total files after the change. The historical raw image archive was unavailable for a full source replay.
