# Restore a save from before an update

Complex. An upgrade can irreversibly change a player's only local copy. Keep the raw input independently of normalization and restore only on explicit player action. Preserve the existing supported formats, account ownership, save warning and practice isolation. Each new hosted bundle protects three previous device generations before writing. No external storage or account sync is added.

- Shipped after the verified seasons game. Tests cover missing and corrupt history, failed writes, races, repeated writes, interrupted activation, prior-version characters and worlds.
- Browser proof uses synthetic historical accounts, exports the original bytes, clears only isolated browser state, imports and verifies both worlds and the selected character. Reviewed 390×720 and desktop captures. Real iPhone file sharing and browser quota behavior remain device limitations.
- [Published and verified](../RELEASE_HISTORY.md#pre-update-save-recovery) separately under full review. The prior seasons reader and new reader agreed on the current account and three saved generations in a synthetic two-world recovery check. Automatic rollback remains restricted to proven compatible assets and styles. A changed save reader needs a reviewed recovery release. Keep an external file before clearing device data.

## Tallyport save repair · 2026-12-23 UTC

- [x] Identify separate stale-roster, blocked selection and failed-read behavior in the live revision. The reported Tallyport return to login remains unconfirmed.
- [x] Implement ownership checks at device writes, roster resume and character entry. Confirm import and deletion persistence before replacing account state.
- [x] Verify synthetic deletion across tabs, failed storage reads, delayed entry, historical restore, offline restart and normal reload in the integrated package. Use comprehensive verification for the save reader, identity and deletion.
- [x] Reject character and world switches after a failed outgoing save or ownership change. Preserve the original rider link and active selection. Reject creature pickup during a blocked read and leave the drop for a later valid attempt.
- [Verified release](../RELEASE_HISTORY.md#tallyport-roads-audio-and-save-continuity) on December 24, 2026 UTC. The earlier verified release covers the original pre-update history feature. See the [integration plan](2026-12-23-tallyport-hotfix.md).
