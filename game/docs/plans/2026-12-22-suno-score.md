# A quiet Suno score for Brasswake · 22 December 2026

Complex · local implementation · unpublished. Based on 913b2e64. The risks are accidental repeat downloads, unwanted restarts at town borders and increased memory use on phones.

- [x] Audit the current library, retain the ElevenLabs effects and confirm Premier has enough downloads for one version of every new piece. Keep alternates private and out of the game.
- [x] Prepare 24 town arrivals, 16 regional seasonal wilderness pieces, eight dungeons and eight special tracks or cues. Record hashes and isolate private sources.
- [x] Use the world calendar on arrival, keep the five-second boundary check and allow extended silence. Preserve boss and cue priority, device settings, two-buffer caching and offline play.
- [x] Exercise mapping, natural completion, short returns, interrupted cues, mute and transitions. The first quiet-departure test caught the boundary timer resetting during silence. Reset it only when the silent destination changes. All 41 focused music and effects checks passed.
- [x] Verify the 56 original downloads against their hashes. Prepared music totals 47,116,559 bytes, up from 26,069,912. The game includes 54 MP3s and two WAVs. It keeps the regular combat recording in reserve so ordinary encounters preserve area music.
- [x] All 17 audio tests pass. A clean rebuild reproduced every prepared file, both catalogs used by playback and the runtime metadata. Use measured MP3 durations for one-shots and retain the historical renderer guard.
- [ ] Complete the release checks on the selected batch. Check the local developer receipt for decoded audio, browser profiles and packaged file verification. Emulation cannot establish physical device sound quality.
- [ ] Await a selected release and record verification separately.

[Music policy](../03_ART_STYLE.md) · [Architecture](../01_ARCHITECTURE.md) · [Workflow](../05_CODING_WORKFLOW.md)
