# Audio readiness at character entry · 23 December 2026

Complex · implemented in isolation · planned for the Tallyport hotfix. The destination is available while the roster still selects title music, and playback may require a user gesture. Slow or stalled audio preparation can otherwise expose gameplay too early or block entry indefinitely.

- [x] Reproduce early input release when graphics are ready and destination audio is still pending. Add a regression check for the entry boundary.
- [x] Use the restored scene and world calendar to prepare one destination track and a bounded set of first-action effects alongside scene warmup. Use the existing effects cache and one contact per surface for feet and hooves. The other variants and contextual sounds load during play.
- [x] Wait for enabled channels and an unlocked context. When preparation fails or reaches ten seconds, show sound retry and **Continue without waiting**. If playback needs a gesture, show **Enable sound**. Recovery reuses the prepared scene. Disabled channels and unsupported audio can proceed directly.
- [x] Keep cached versions available through the release service worker. Keep music at two load slots and two decoded tracks, and effects at two load slots and a 24-entry, 4 MiB cache.
- [x] Run the focused entry, routing, effects and offline worker checks. Check fetch and decode delay, no audio, mute, cancellation, retry and the option to continue. See the developer handoff for the negative control and exact run.
- [ ] Confirm the integrated cold-entry delay, readiness at the first action, failure controls, saved-character entry and offline cache path on the three browser profiles. Review the 390×720 and desktop loading and recovery captures. Check concurrent offline download with the existing full-release pack job.
- [x] Correct the fault-injection fixtures after the combined preview. Desktop requests reached the service worker before the test could intercept them. The three fault cases use isolated contexts with service workers blocked. Offline and production sound tests still exercise normal worker behavior. When the browser exposes no audio constructor, the fault cases verify successful entry, the intended character and preserved preferences. Supported browsers must exercise the delayed requests and both recovery controls.
- [x] Reproduce a missing first stone step after music retry under cache pressure. In the original code, two nearby animals and harbour ambience evicted the sample. Prefer other buffers for eviction during preparation and for three seconds after successful entry. This covers the initial nearby voice updates without delaying play. Continue, cancellation, mute, hiding and a replacement entry clear the previous priority. The 24-buffer and 4 MiB limits still apply.
- [ ] Verify the correction with the original WebKit retry and offline assertions. A simulated eviction demonstrates a real failure mode. The first WebKit alert alone does not identify the exact order of loads.
- [ ] Record the verified combined release and its limits.

[Architecture](../01_ARCHITECTURE.md) · [Audio policy](../03_ART_STYLE.md) · [Coding workflow](../05_CODING_WORKFLOW.md)
