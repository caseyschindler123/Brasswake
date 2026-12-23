# Wildlife, monsters and riding · 22 December 2026

**[Published and verified December 23, 2026 UTC](../RELEASE_HISTORY.md#movement-and-audio).** The 220 new effects brought the catalog to 292. The isolated WebKit mute and reload check passed within the original deadline.

Complex · sound expansion based on 7e04ca02. Creature attacks used eight sounds and two weapon fallbacks. Deer and sheep shared the wolf, and the hawk and ooze used a weapon swing. Hooves played footfalls. The principal risks are sounds firing for stale or missed attacks, ambient calls revealing threats and overloading the mobile mixer.

- [x] Audit the 121 creature, lair and boss entries. Keep one call for both Snow Hare records. Keep the existing 72 effects and 56 music files intact.
- [x] Estimate paid Sound Effects v3 use and prepare the calls, family reactions, hoof contacts and distant calls. The final estimate was 959 credits for 220 single-take recordings. Include eight stock calls and 20 specialized dungeon sounds. Keep original files private and verify provenance and timing.
- [x] Route by identity, including nonattacking wildlife. Distinguish actual damage from a miss, guard or defeat. Match horse contacts to terrain. Allow occasional quiet distant sounds only in suitable wilderness contexts.
- [x] Verify preparation and gameplay. The 292 effects use 4,931,074 bytes. All 17 audio checks passed and an isolated rebuild matched every byte, including the original 72 effects. Four new checks failed against the pre-import library. The first campaign run also caught a presentation dependency during boss settlement. Routing defeat through scene effects repaired that failure. All 78 focused tests now pass.
- [x] Verify packaged samples and scene behavior. All 292 effects and 56 tracks match the offline package. Playback, damage, defeat and hoof checks passed on desktop Chromium, phone Chromium and phone WebKit. All three production reload tests retained mute. WebKit decoded all effects on isolated replay after a town load timeout.
- [x] Repair the tracked-tree report overflow in 39de25c6 without changing the gate or size limit. Move stock calls into the host after interaction guards to retain the legacy menu switch verbatim. All 543 menu, eight offline and four illustrated creature checks pass. Include both repairs with c9fd0363.
- [x] Verify the combined build. The simulated WebKit reload had timed out during development. It passed in isolation in 55.136 seconds. Physical iPhone playback and exhaustive listening remain unverified.
- [x] Publish and verify the combined game.

[Audio policy](../03_ART_STYLE.md) · [Project workflow](../05_CODING_WORKFLOW.md)
