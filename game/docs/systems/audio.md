# Music and sound effects

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#music-and-effects) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Choose music by place and time. Route action sounds through the same volume and mute controls, including fallbacks when the requested effect is still loading. See [the score and effect sources](../../../arttools/music/README.md).

**Code**  [audio.js](../../src/audio/audio.js) · [effects.js](../../src/rendering/effects.js)

**Checks**  [incident-audio.test.cjs](../../qa/rules/incident-audio.test.cjs) · [riding-sound.test.cjs](../../qa/rules/riding-sound.test.cjs) · [water-sound.test.cjs](../../qa/rules/water-sound.test.cjs) · [coast-sound.cjs](../../qa/journey/coast-sound.cjs)

## Entering play

Finish regional artwork and nearby character preparation before starting timed destination sound requests. Resolve the destination from the restored scene and keep both checks under the loading screen.

Title music warms in the background. Online, the character picker warms only the menu click among effects. An idle offline picker can load field sounds from its installed copy.

After world construction, the loading screen stays up through scene preparation and the subsequent check for enabled sounds. Wait for decoded music, nearby water, market and weather loops, the local room cue and initial effects (click, doors, combat, fishing, steps and hooves). Skip muted and zero-volume channels. The mixer holds the destination loops until it checks the live location again and starts the applicable loops. The ordinary effect cache retains its size. Click, doors, swing, hit, steps and hooves have priority for three seconds. Animal calls and occasional room sounds keep their own timing.

With Web Audio available, keep the cover over the first draw until the restored location’s music and required loops start on a running audio context. Recheck the destination after waiting. A recording that decodes but fails to start still blocks entry. Release partial loops and retry without repeating a character transition or landing. An intentionally finished theme needs no restart. This check cannot detect the device’s speaker or silent switch.

There is no deadline for the complete set. The first two attempts give each recording eight seconds to download and decode. Further attempts allow 30 seconds per recording. Keep the completed buffers, including the applicable loops outside the rolling cache. While visible, retry automatically with delays from one to ten seconds. **Retry** and reconnection can wake a waiting retry. Returning to the character picker cancels the request. No recovery action changes the saved volume or mute settings.

Selecting a character or pressing **Begin** activates the existing mixer immediately. A suspended context gets one silent frame during that gesture. Only actual destination playback and ready effects can release the loading cover. Story cards over the Marigold keep the ship’s coastal music.

If the browser blocks resume or it stalls for 1.5 seconds, offer **Tap to enter** on the same cover. The button also works with the keyboard. A later activation or a return from the background rechecks playback automatically. If the browser lacks Web Audio, explain the limitation and keep entry blocked whenever the destination needs sound. Players can use **Back to characters** and **Sound settings** to change the usual Music and Effects preferences themselves. A device that fails to create its context keeps retrying. Deliberately muted and zero-volume channels need no playback. Direct Practice links work before any gesture.

Visibility, page return, focus and trusted input can resume audio. A device interruption triggers a resume attempt. A closed context can be rebuilt on the next activation. Failed ambience starts release their voices so fresh location updates can try again without interrupting movement.

## Local cues

**Footsteps.** Walking and running use the existing sand recordings on all beaches, including shingle. Hooves still strike shingle as stone. Snow, stone paths, wooden floors and other surfaces keep their own sounds.

**Taps and rewards.** SQL workbench keys use the menu click at 22% of its usual gain, including the fallback when the recording is unavailable. Holding Delete gives one tap. Effects volume and mute apply. Selecting or taking a stack in the loot satchel is quiet. Selling no longer plays the coin flourish, including hides, scrolls and charter goods. Purchases, chests and rare finds keep their own cues.

**Water.** A stream, river or breaking wave grows louder as you approach the water and fades as you walk away. The sounds blend where flowing water meets the sea. A town visit alone no longer triggers a splash. Fishing and dungeon drips keep their own cues.

**Town sound.** A quiet market murmur fades with distance from a group of visible townspeople. The ten-second recording starts at a random point on each new visit to a group. A half-second crossfade joins the ends. At equal distance the average level is about 11 dB lower than the former short loop. One nearby resident alone is silent. The sound eases away when you leave the group.

## Birds and weather

The [bird table](../../src/audio/field_sound.js) checks region, nearby habitat, season and daylight together. The eight regions share 27 species and 76 real excerpts. A stretch without matching birds stays quiet.

- At Four Fords and the large Highwatch lakes, listen for common loons in spring through autumn. They favor dawn, dusk and calm nights. One to three wails sound 5 to 15 seconds apart. Dawn sequences rest for 60 to 120 seconds. Ice, fishing holes, inlets and outlets do not count as open lake.
- Spring and summer red-winged blackbirds sing at wet reeds and marsh banks. Bare surf beaches favor shorebirds.
- American crows call from roads, roofs and fields in recorded groups of two to five caws. The occasional single answer comes from another perch.
- Northern woods and cliffs carry ravens with occasional lower replies. Cinderwick keeps its own raven calls. A red-tailed hawk can call occasionally over dry desert and scrub by day.

Each bird phrase has been cleaned to reduce the background that used to rise and fall with the call. Rain and wind play separately. The recordings keep their original pitch and timing. Other birds can remain audible where calls overlap. See [how the recordings are prepared](../../../arttools/music/README.md#prepare-the-field-recordings).

The first opportunity comes after 5 to 12 seconds. Some singers wait for more light at dawn. One opportunity costs 10 to 20 seconds at dawn, 23 to 46 by day, 19 to 38 at dusk or 48 to 96 at night. Winter extends those intervals by 65%. Extra phrases and quieter answers spend future opportunities. The tawny owl’s two clips form one hoot, with the second starting 4.23 seconds after the first.

Each species rests independently. Recordings shuffle until the available takes run out. Singers stay fixed throughout a sequence. Walking away changes direction and volume. A late first download expires after three seconds. Moving out of range or losing the habitat cancels pending phrases. Shelter, ash, strong wind and heavy precipitation silence birds. Cloud, mist and light precipitation soften them.

**Returning singers.** Keep at most one recent perch per eligible resident profile for three minutes of audio time. Give it a species-specific chance to take a normal opportunity after the usual rest. Recheck weather, season, phase, owner and habitat with each call. Returning singers and familiar places compete within the existing sound budget. A thrush can repeat a phrase before changing takes. Nightingales can sing at spring dawn. A second owl can answer after both parts of the first hoot. Passing calls such as hawks and autumn curlew flights leave no resident.

**Birdwatching.** A valid effects voice must advance past its scheduled onset to count. Muted effects, preloads, preview playback and starts canceled before confirmation give no credit. The game has no equivalent bird caption event. Save one observation per local session through the batched map checkpoint. Group by character, world, species, region and 24-tile cell. Keep the latest 48 cells per species with first and last date, season and phase, encounter count and recording reference. Merge flight curlew, winter coal tit and thermal raven profiles with their species. Only approximate heard areas reach the [map](../world/movement.md#habitat-layers).

Rain blends between exposed ground, foliage and water. In ordinary weather, a breeze rustles nearby leaves, pines and snowy branches for up to four seconds at a time. The timing varies within each 24-second interval, with at least ten seconds between swells. Calm air is quiet. Only high wind (strength 0.75 or higher) or a wind event sustains the tree sound. Tree wind peaks at 28% of the former full wind gain. Reeds still follow the exposed wind. Deciduous rustle weakens in autumn and stops in winter. Up to three layers play together with brief overlaps during fades. Ordinary shelter reduces the mix to 18%. Reduced effects and pursuit suppress these sounds. Birds and weather share the Effects control. Calls soften under music. Sound settings link to the [field recording credits](../../art/field/credits.txt). No playback state enters saves.

See the [field tests](../../qa/rules/field-sound.test.cjs) and [coastal and lake play check](../../qa/journey/coast-sound.cjs).

## Score, effects and controls

- **Sound** (`src/audio/audio.js`): contextual music, recorded outdoor sounds and generated effects; the complete classical refresh is verified at `e6075e4`, tracked in the
  - **Suno score.** Eight towns each use a morning theme from dawn to 11 am, a daytime theme from 11 am to dusk, and a night theme from dusk to dawn. Each pair of regions shares four wilderness themes by season. Each dungeon has a theme. The tavern, monastery and card room have separate music.
  - Outdoor transitions require five continuous seconds and crossfade over 1.6 seconds. The theme plays once. A change of hour or season during a visit leaves the music alone. A return after less than 20 minutes away resumes an interrupted theme or preserves silence. A new arrival after 20 minutes away on the audio clock can start a fresh theme. Returning to the title clears visit history.
  - The title starts on a gesture. Ordinary fights preserve area playback. Victory and death cues take priority. Music and effects have independent controls. The short cues can play through effects when music is muted. Hidden tabs stop playback. Two music requests and two cached buffers keep loading bounded.
  - Effects: prepared samples cover varied sword/fencing/bow attacks, hit/hurt/miss, creature voices, healing, transactions, rare rewards, query grades and quiet clicks. Crafting distinguishes smithing/alchemy/failure; fishing distinguishes casting/catch/empty line. Footsteps use quiet surface-dependent samples for grass, dirt, sand, snow, wood and stone. Grass remains softer than dirt. Each walking surface has four footstep samples. See [Art Style](../03_ART_STYLE.md#music-and-sound-effects) for recording guidance. Wooden doors have separate opening and closing sounds. Failed purchases and quiet passive recovery retain their current behavior.
  - The older duel presentation uses eight spell identities and a 0.26 second flight. Live combat uses the committed windup and actual travel distance. Healing stays separate from damage flashes.
  - **Wildlife and monster sounds.** Species choose the call, and related creatures share injury and defeat recordings. Only damaging hits that leave the target alive request an injury sound. Ranged hits wait for impact. Misses, theft and healing have no injury sound. Nearby prey and farm animals can call as you approach. Stock responds on interaction. Hooves follow the horse’s stride and the ground underfoot. Nearby mounted travellers get louder as they approach, pass to your left or right and fade away. Standing horses are quiet.
  - Local harbour, market, hearth, cave, drip and indoor draft cues stop across context changes and obey effects mute. Outdoor birds and weather follow the rules above.
  - Effects use a 24-entry/4 MiB LRU, at most two downloads, 16 queued requests and 12 sample voices. Older cues can use immediate synthesis while their sample loads. A completed request never replays a past hit. Frequent world cues remain throttled.
  - Settings → Sound gives music and effects separate 0–100% sliders beside their on/off switches. Defaults are 45% for music and 70% for effects. The sliders update the live mix. Muting preserves the chosen level, and both settings are saved on the device. Audio unlocks on touch or keyboard input. The game requests an iOS 17+ playback session. Subjective listening and physical iPhone silent-switch behavior remain unverified.

## Checking a busy mixer

In the [water and mixer tests](../../qa/rules/water-sound.test.cjs), wait for each compressed voice to decode before measuring a full cache. A single event loop turn can leave both download slots occupied. Check immediate fallback and absence of delayed replay separately with two downloads held open.

## Loop review

In the [Stable Audio preparation tool](../../../arttools/music/prepare_stable_audio.py), filter joins by phraseSimilarity ≥ 0.80 and energyLogMismatch ≤ 0.5 before ranking. A higher-scoring failed join can hide a valid one.

## Effects budget

### Recorded contacts and spells

The [controller](../../src/combat/combat_controller.js) owns the timing. The [mixer](../../src/audio/audio.js) reads the matching start and length in 22,050 Hz mono frames from the bank identified by the action key. Charge clips stretch to the committed windup. Movement, loss of the target or interruption stops that voice. Only a resolved contact can trigger its impact. Suppress the older swing and impact pair for these actions while keeping creature reactions and damage text.

- An arrow makes no sound at draw, release or on a miss. A successful Volley has one tightly spaced cluster. A throw and a successful retrieval are separate events.
- Follow-up strikes, jumps and floor effects use confirmed combat events. Blizzard follows the three pulses. Multiple victims on the same pulse share one sound. An absorbed attack does not claim a damaging hit.
- The silver latch and gold open shackle share a small bank that warms when the field opens. Keep it within the existing buffer and byte limits. World entry takes priority. Only a manual change plays a click. Walking, doors, wildlife, weather, water and music retain their own sources.
- Prepare usable quickbar actions on layout and availability changes once the field is open and audio is running. Keep the hidden roster quickbar out of the queue. Warm contact, basic attacks and recovery with the latch when field audio becomes available. Give at most two newly selected banks a short eviction preference. Keep entry protection, loading limits, mute and the Effects channel. If a clip is cold, use a prepared fallback where available or stay quiet. Never play a late cue.
- The [source catalog](../../../arttools/music/effects.json) records the physical recordings and generated accents. [Controller checks](../../qa/rules/boost.test.cjs) cover timing, interrupted casts and retrieval. [Mixer checks](../../qa/rules/riding-sound.test.cjs) verify every contact, frame range, mute and table cue.

**Poker chips.** Blinds, calls, bets and raises share one short clay stack with a small gain variation. Three staggered contacts blend recorded wood and ice with a clay accent. The stack and felt tap occupy separate ranges in one bank. The blinds share one cue. Fast Play softens it. Each accepted check plays a soft, unpitched tap on felt through Effects. An accepted fold layers two brief paper flicks over a soft slide using the shared noise buffer. Fast Play reduces the fold’s gain. Preload the stack at the table. Collection, payout, slider previews, redraw and restore stay silent. See the [card room](card-room.md) and [source catalog](../../../arttools/music/effects.json).

Keep the source WAV inventory below 10 MiB (10,485,760 bytes). The [build](../01_ARCHITECTURE.md#build-test-publish) independently requires the packaged effects, field recordings and credits together to stay below 10 MiB. Music is separate. See [audio preparation](../../../arttools/music/README.md) and the [boundary tests](../../qa/rules/field-sound.test.cjs).

## Decision log

- 2027-01-01. Use the Monastery name for the training venue. Its music selection is unchanged.

- 2027-01-01. WebKit canceled the first Tallyport, door and swing requests during a cold arrival. Separate the initial timed requests from scene warmup. Keep original gesture activation, stall limits, sound recovery and the final playback check. A canceled character must never start destination requests after warmup.

- 2027-01-01. Let eligible local singers return after a pause, preserving global call spacing and species rests. Record heard areas separately from field sightings and keep reader playback outside the field scheduler.

- 2027-01-01. Activate the mixer on the original character gesture. Keep recovery on the loading cover and require enabled destination sound even when the browser lacks Web Audio.

- 2026-12-31. Give each fold one quiet brush of cards through Effects. Reuse the bounded noise mixer and keep the existing bank size.

- 2026-12-31. Layer edited recordings with generated accents for combat and poker. Defer combat audio until field activation, bind playback to confirmed actions and preserve footsteps, doors, creature voices, weather, birds and music.

- 2026-12-29. Mix three clay contacts into one short wager cue. Use filtered noise for the fingertip and felt to remove the drum sound on checks.

- 2026-12-29. Verify actual playback before entering a character and retry while visible. The [recovery journey](../../qa/continuity/index.cjs) holds a recording and rejects a destination start. The [mixer tests](../../qa/rules/water-sound.test.cjs) cover delayed activation, cancellation, slow progress and unavailable devices. Physical iOS playback remains unverified.

- 2026-12-29. Use one short stack for all wager sizes and a separate light knock for checks. Avoid a second menu click on a poker action.

- 2026-12-29. Choose the poker landing from the actual chip transfer and keep sweeps separate from menu clicks.

- 2026-12-28. Raise the preparation and build thresholds to 10 MiB. This changes no playback settings or recordings.

- 2026-12-28. Check decoded sound and browser activation before opening play. Isolate mixer failures from the game loop. The following day’s playback check superseded the original fallback.

- 2026-12-28. Use a longer, softer market recording with a varied starting point. Leave silence between ordinary tree rustles and keep high winds audible at a lower level.

- 2026-12-28. Overlap destination audio with regional art preparation without changing mixer limits or readiness checks.

- 2026-12-28. Prepare enabled destination audio under the character loading screen to avoid silence on arrival. Preserve gesture recovery, failure handling and saved levels. Use sand for both walking and running on shingle without changing hooves or snow.

- 2026-12-28. Keep recorded phrases intact and give sequences a fixed location, separate replies and a shared limit on call frequency.

- 2026-12-27. Record loop acceptance criteria before ranking.

- 2026-12-27. Keep audio recovery off the loading cover. Check both denied activation and recovery after a later gesture. Leave speculative network requests for footsteps and doors out of the character picker so world generation cannot stall their downloads.

- 2026-12-27. Separate the quiet SQL key sound and routine collection and sales from purchase and reward sounds.

- 2026-12-27. Separate checks for full sample playback and feedback during pending downloads.

- 2026-12-27. Reduce background noise in all 57 recorded phrases while preserving the local weather mix and bird selection rules.

- 2026-12-27. Use recorded birds and weather with local cover, daylight and seasonal limits. Reserve action voices for direct feedback.

- 2026-12-27. Keep distance cues, playback priorities and fallback behavior together. The soundtrack sources retain their own preparation records. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
