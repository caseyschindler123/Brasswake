# Music and sound effects

[All topics](../README.md#current-game-references) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Choose music by place and time. Route action sounds through the same volume and mute controls, including fallbacks when the requested effect is still loading. See [the score and effect sources](../../../arttools/music/README.md).

**Code**  [audio.js](../../src/audio/audio.js) · [effects.js](../../src/rendering/effects.js)

**Checks**  [incident-audio.test.cjs](../../qa/rules/incident-audio.test.cjs) · [riding-sound.test.cjs](../../qa/rules/riding-sound.test.cjs) · [water-sound.test.cjs](../../qa/rules/water-sound.test.cjs) · [coast-sound.cjs](../../qa/journey/coast-sound.cjs)

## Local cues

**Water.** A stream, river or breaking wave grows louder as you approach the water and fades as you walk away. The sounds blend where flowing water meets the sea. A town visit alone no longer triggers a splash. Fishing and dungeon drips keep their own cues.

**Town sound.** Crowd noise fades with the distance to multiple visible townspeople. One nearby resident alone is silent. The sound eases away when you leave the group.

## Score, effects and controls

- **Sound** (`src/audio/audio.js`): contextual music, recorded outdoor sounds and generated effects; the complete classical refresh is verified at `e6075e4`, tracked in the [batch plan](../plans/2026-11-25-classical-audio-batch.md).
  - **[Suno score](../plans/2026-12-22-suno-score.md).** Eight towns each use a morning theme from dawn to 11 am, a daytime theme from 11 am to dusk, and a night theme from dusk to dawn. Each pair of regions shares four wilderness themes by season. Each dungeon has a theme. The tavern, dojo and card room have separate music.
  - Outdoor transitions require five continuous seconds and crossfade over 1.6 seconds. The theme plays once. A change of hour or season during a visit leaves the music alone. A return after less than 20 minutes away resumes an interrupted theme or preserves silence. A new arrival after 20 minutes away on the audio clock can start a fresh theme. Returning to the title clears visit history.
  - The title starts on a gesture. Ordinary fights preserve area playback. Victory and death cues take priority. Music and effects have independent controls. The short cues can play through effects when music is muted. Hidden tabs stop playback. Two music requests and two cached buffers keep loading bounded.
  - Effects: prepared samples cover varied sword/fencing/bow attacks, hit/hurt/miss, creature voices, healing, transactions, rare rewards, query grades and quiet clicks. Crafting distinguishes smithing/alchemy/failure; fishing distinguishes casting/catch/empty line. Footsteps use quiet surface-dependent samples for grass, dirt, sand, snow, wood and stone. Grass remains softer than dirt. Each walking surface has four footstep samples. See [Art Style](../03_ART_STYLE.md#music-and-sound-effects) for recording guidance. Wooden doors have separate opening and closing sounds. Failed purchases and quiet passive recovery retain their current behavior.
  - Magic retains all eight spell identities and existing rare emphasis. Cast and impact samples are separate; spells/arrows still travel 0.26 seconds before hit/miss presentation. Misses fizzle; healing stays separate from damage flashes. No progression, damage or save rules change.
  - **[Wildlife and monster sounds](../plans/2026-12-22-wildlife-audio.md).** Species choose the call, and related creatures share injury and defeat recordings. Only damaging hits that leave the target alive request an injury sound. Ranged hits wait for impact. Misses, theft and healing have no injury sound. Nearby prey and farm animals can call as you approach. Stock responds on interaction. Hooves follow the horse’s stride and the ground underfoot. Nearby mounted travellers get louder as they approach, pass to your left or right and fade away. Standing horses are quiet.
  - Distant wildlife uses pairs of regions, with a day and night choice and substitutions for winter frogs and crickets. After about 48 seconds outdoors, later opportunities are spaced 65–110 seconds apart. They require quiet wilderness, respect reduced effects and stop when the music or a fight starts.
  - Subdued harbour/market/hearth/cave/drip/draft cues play at existing 10–17 second active-world opportunities, with the shared seven-second cooldown. They stop across context changes and obey effects mute; continuous ambience remains planned.
  - Effects use a 24-entry/4 MiB LRU, at most two downloads, 16 queued requests and 12 sample voices. Cold samples give immediate synthesis, load for a subsequent event and never produce delayed duplicate feedback. Frequent world cues remain throttled.
  - Settings → Sound gives music and effects separate 0–100% sliders beside their on/off switches. Defaults are 45% for music and 70% for effects. The sliders update the live mix. Muting preserves the chosen level, and both settings are saved on the device. Audio unlocks on touch or keyboard input. The game requests an iOS 17+ playback session. Subjective listening and physical iPhone silent-switch behavior remain unverified.

## Decision log

- 2026-12-27. Keep distance cues, playback priorities and fallback behavior together. The soundtrack sources retain their own preparation records. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
