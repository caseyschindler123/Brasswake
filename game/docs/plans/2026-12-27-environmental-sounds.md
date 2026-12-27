# Environmental sounds

Complex · [verified December 27, 2026](../RELEASE_HISTORY.md#environmental-sounds). The mixer must keep footsteps, water, entry and combat responsive while changing habitats and loading a larger selection offline.

- [x] Check the eight regions, daylight clock, preview selection, live baseline and inventory.
- [x] Prepare attributed field recordings. Keep the complete published effects library below 5 MiB and verify lossless recovery of compressed creature samples.
- [x] Match calls to local cover, region, season and daylight. Vary phrases and positions. Fade rain and wind with weather, vegetation and shelter.
- [x] Check wrong habitats and seasons, repetition, stale sounds, limits, controls and offline access. Review phone and desktop play.
- [x] Review the combined package, verify hosted play and record delivery.

[Sound rules](../systems/audio.md) · [Audio preparation](../../../arttools/music/README.md)

Local checks passed for 294 tests, three coastal browser profiles, Chromium decoding of every field clip and two offline scenarios. The build packed 5,111,053 bytes of effects. Windows WebKit lacked a running audio context. Physical iPhone listening remains unverified.

The full review confirmed the coastal bird and rain loop played in all three browser profiles, including phone WebKit. All hosted checks passed and the public field recordings matched the reviewed package.
