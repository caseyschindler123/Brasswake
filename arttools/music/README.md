# Audio preparation

The music catalog contains 56 Suno tracks and cues. The source catalogs retain 280 generated effects, 14 door and hoof recordings, three water loops and 83 field clips. The build excludes the eight superseded distant calls and packs creature voices, cave ambience and the market loop losslessly. Normal game builds use committed audio and need no Python, generation-service login or paid tool. Raw sources stay read-only in ignored `work/`; account and credit receipts are never published.

## Prepare the field recordings

Keep the originals under the filenames in [field.json](field.json). Use ffmpeg 7.1 and a dedicated Python 3.13 environment with NumPy 2.3.5 and SciPy 1.16.3 for these clips. These authoring versions match the listening samples. The preparer checks original hashes and output bytes. The indexer checks the clips and writes the durations, [public credits](../../game/art/field/credits.txt) and packed manifest entries. Preserve the source licenses and attribution when adapting excerpts.

```powershell
python -I arttools/music/prepare_field.py <originals> --ffmpeg <ffmpeg.exe>
node arttools/music/index_field.cjs
```

The 76 bird excerpts retain natural timing. Each isolation recipe sets a frequency band with soft edges in Hz. Optional windows select a time range and fade width in seconds. An exclusion combines a time range with a frequency band. Set the opening adjustment for a moving lower cutoff and sustain for long trills. The gate controls the minimum contrast above the estimated background and depth below the strongest note, each followed by the transition width in dB.

Match the 96th percentile of 40 ms RMS windows to the earlier foreground level, with a peak ceiling of -4 dBFS before encoding. The preparer rejects silent inputs, clipped output, timing errors over 3 ms and decoded foreground differences over 1 dB. Listen to the exported phrases for softer syllables and unwanted sounds between calls. Overlapping birds may remain audible.

Several sources can supply one species. Preserve the four original American crow groups (five, three, four and two caws). Reserve crow and raven take 5 for replies. Keep tawny owl takes 1 and 2 together at their original 4.23 second spacing. The [field scheduler](../../game/src/audio/field_sound.js) pairs them in play.

Seven rain and wind recordings use crossfaded 5.8 second loops with 0.30 second handles. Keep the published effects total including credits below 10 MiB.

## Reproduce the seasonal Suno score

Use the pinned local requirements and ffmpeg 7.1. Keep the original MP3s named by source ID in the private input directory. To restore inputs from the listening archive, use the included track list to match each title to its source ID and copy its bytes to `<sourceId>.mp3`. The preparer verifies each original SHA-256 and checks the complete rebuilt catalog before writing game files.

```powershell
python -I arttools/music/prepare_suno_score.py work/music/suno-2026-12-22 --ffmpeg <ffmpeg.exe>
python -I arttools/music/test_soundtrack.py --ffmpeg <ffmpeg.exe>
```

One selected instrumental per role. The game uses shorter 44.1 kHz stereo edits with fades and a constant gain per track. Two cues use PCM16 WAV and 54 tracks use 96 kb/s MP3. Only the title, Examiner and reserved combat track have decoder safety tails. The catalog records the source, prompt, model, trim, levels and prepared hash. The 28-entry predecessor is in `history/soundtrack-before-seasonal-2026-12-22.json`.

## Reproduce the effects

The planned local combat and poker mixes ship as prepared mono WAV banks. Look up each clip by its action and phase in the recorded-mix entries in [effects.json](effects.json). Frame ranges are relative to that bank. The source keys identify the original CC0 recordings and generated accents in the same catalog. The preparation tool verifies and retains these masters. It never regenerates them from the older provider catalog.

Each clip ends before a silent separator. Update the runtime frame map, the effect catalog and the packed manifest together on a new edit. The [audio guide](../../game/docs/systems/audio.md) owns cold playback, interruption and cue timing.

Use the pinned local requirements and ffmpeg 7.1. Keep the approved audition WAVs and their source notes in separate private water and foley directories. The CC0 recordings are credited in [the effect catalog](effects.json). Its hashes identify the approved excerpts. Keep both folders when retiring a temporary checkout.

Rebuild the three water loops from the approved 24 kHz stream, river and ocean files first. The water script verifies the source hashes and the resulting mono 12 kHz WAVs. The second command rebuilds the door and hoof contacts and requires the other committed effects to match the catalog.

```powershell
python -I arttools/music/prepare_water.py work/audio-auditions-1226/water
python -I arttools/music/prepare_elevenlabs.py --foley work/audio-auditions-1226/foley --ffmpeg <ffmpeg.exe>
python -I arttools/music/test_soundtrack.py EffectAssetTests
node arttools/check_packed_art.js
```

To include the generated sounds, pass the private directory of the original downloads as a positional argument to `prepare_elevenlabs.py` alongside the foley option. Each layer names its file and SHA-256. Use the specified sample rate for frame positions after mono decoding. The end is exclusive. The 148 calls, 52 family reactions, 12 hoof contacts and eight distant cues use 16 kHz. The market loop uses 12 kHz. It overlaps the last 6,000 frames of the chosen 10.5 seconds with the opening using equal-power fades. Play all ten seconds without a padded tail. Other one-shots use 22,050 Hz. The combined WAV inventory must stay below 10 MiB. Check the runtime durations and the packed hashes after rebuilding.

The remaining recipes describe earlier batches. Running historical preparation can overwrite the current files.

## Prepare the downloaded sources

Use the pinned `requirements-local.txt` in a local Python environment and an existing compatible ffmpeg binary. From the repository root:

```powershell
python -I arttools/music/prepare_stable_audio.py --ffmpeg <ffmpeg.exe> --music-sources work/music/stable-audio-2026-11-24 --effect-sources work/audio/stable-sfx-2026-11-24
python -I arttools/music/test_soundtrack.py --ffmpeg <ffmpeg.exe>
```

The input folders contain the local source-capture manifests and originals. The preparer verifies original source hashes and makes no service requests. It writes browser assets, both tracked catalogs, the explicit `MUSIC`/`SAMPLES` metadata in `game/src/audio/audio.js`, and audio entries in the packed manifest. It never changes image coordinates or writes `game/dist/`.

`soundtrack.json` records all 28 sources, exact submitted prompts, model, source/output hashes, phrase selection, loop points and measured output levels. It retains no old music entries in shipped playback. `effects.json` records the 64 effects, event destinations, source hashes, exact individual prompts, trimming, fades and levels. Sampler footstep sources retain material/variation identity and archive/source hashes; their exact pack prompt text was not retained. Private account/project URLs are omitted.

Music uses 44.1 kHz stereo 192 kb/s gapless MP3 loops and PCM16 WAV cues. An 8/16-bar onset/chroma/energy recurrence search selects a passage in each 60-second loop source; a 200 ms linear blend leads into its opening, followed by a 1.25-second copied decoder tail. Constant gain targets -18 LUFS with true-peak headroom, followed by actual encoded-output verification. Effects use mono 22.05 kHz PCM16 WAV, leading-inactivity trimming, short onset/end fades, a 25 ms silent tail and per-role peak/RMS ceilings. Short transients use peak and energy bounds rather than integrated LUFS.

Technical recurrence, waveform and browser checks do not establish subjective musical/foley quality. No subjective listening or physical iPhone listening is claimed. Headroom in prepared files does not prove that full-scale raw generated sources have no audible distortion. Originals/C2PA data are retained locally; prepared derivatives intentionally remove vendor metadata.

Use the normal sound/music and hosted audio fixtures for playback evidence. The local Dev playground defaults to muted audio for repeatable setup, so a passing Dev battle does not validate audio routing or samples. See the [environment-use guide](../../game/docs/05_CODING_WORKFLOW.md) for scope and stop conditions.

After preparation, run actual-output Python checks and the packed verifier. Image-packing tests apply when their pipeline is affected. Follow [05_CODING_WORKFLOW.md](../../game/docs/05_CODING_WORKFLOW.md) for current core/build and selected sound/music browser gates; a preparation-only tooling edit uses its affected automation checks and does not publish unchanged audio. Browser coverage decodes music/effect assets and checks routing, playback, persistent mute, fallback and bounded resources. See the scope-based implementation for selected checks and direct Dev scenarios. Technical measurements remain distinct from subjective/physical-device evidence.

The runtime revalidates the ordinary HTTP cache when loading a buffer so same-name replacement files refresh after deployment. Its decoded LRU and coherent offline snapshots still provide cached playback.

## Historical authoring

`history/soundtrack-2026-11-22.json` preserves the previous 25-entry catalog and three retained Suno-track identities. The 17 editable MIDI scores remain in `midi/`; `build_soundtrack.py` retains their deterministic original composition, MIDI reader/writer and instrument renderer. Historical source tests remain active. The old builder refuses to overwrite the replacement catalog.

To audition an edited historical score without touching committed audio:

```powershell
python -I arttools/music/build_soundtrack.py --ffmpeg <ffmpeg.exe> --render-midi arttools/music/midi/m_title.mid work/title-preview.wav
```

`loops.py`, `make_loops.py` and `seam_check.py` preserve the original analysis workflow for reference. They do not supply the shipped replacement soundtrack.

## Decision log

- 2026-12-31. Planned locally. Retain the recorded combat and poker masters by hash and verify the source ranges, headroom and silent gaps alongside the previous effects.

- 2026-12-29. Add one chip, a small cluster and a stack slide at 22,050 Hz. The catalog records the service defaults, source hashes and exact preparation cuts.

- 2026-12-28. Raise both effects checks to 10 MiB. Test the source WAV inventory separately from the compressed and uncompressed files that ship.

- 2026-12-28. Reuse the original second market take for a ten-second continuous loop. Crossfade the join before normalization and omit the one-shot tail.

- 2026-12-28. Add 19 cleaned recordings and retain their individual licenses, recordists and source hashes.

- 2026-12-27. Apply a separate time and frequency mask to each bird and leave the seven weather loops on their original processing path.

- 2026-12-27. Reproduce the field library from verified recordings and include attribution offline.
