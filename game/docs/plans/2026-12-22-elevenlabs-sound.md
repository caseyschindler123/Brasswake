# ElevenLabs sound effects · 22 December 2026

**[Published and verified December 23, 2026 UTC](../RELEASE_HISTORY.md#movement-and-audio).** The 72 production effects shipped with the expanded sound library.

**Complex · production effects.** The baseline is `02417690`. The two risks were using free audition material in production and unintentionally adding an audio hint to the timed fishing challenge.

- [x] Confirm the Starter upgrade after Casey lifted the hold. Generate new Sound Effects v3 sources for all roles, including the six early audition prompts. Keep the originals outside the game. One snow step hit the queue limit. Only the missing contact was requested again.
- [x] Replace all 72 catalog destinations. The 140 production candidates include alternate takes for six sounds after listening. The selected 74 distinct inputs include three layers for a single cast, plus four different contacts on each of five surfaces. No original audition files are used. Keep music, progression, saves and offline loading policy unchanged.
- [x] Keep the bite, hook and reel silent. Play cast and settlement samples through the existing effects bus. Provide immediate low-level fallbacks on a cold cache without replaying a stale cue.
- [x] Reproduce all WAVs from the source hashes, synchronize packed metadata and exercise the audio tests. The final effects total 2,041,618 bytes, down from 3,042,152. Both sets use 22,050 Hz mono PCM16.
- [x] Ship with the selected movement and audio release.

## Evidence and limits

The two new fishing checks failed against the silent baseline. The corrected code passed all 67 focused Node tests for audio, effects and fishing. All 16 soundtrack preparation and integrity tests passed with ffmpeg, including levels, file hashes, decay, attack, contact timing and the 5 MiB budget. All 5,827 packed art files matched. The original browser command could not launch any browser because this worktree had no private engines. The installed matching engines were selected with `PLAYWRIGHT_BROWSERS_PATH`. The initial mix passed the 72-file decode, effects-bus and production control checks on phone Chromium, phone WebKit and desktop Chromium. Use the exact source receipt for final checks. Emulation does not establish physical speaker balance or iPhone behavior.

[Sound policy](../03_ART_STYLE.md) · [Workflow](../05_CODING_WORKFLOW.md) · [Preparation](../../../arttools/music/README.md)
