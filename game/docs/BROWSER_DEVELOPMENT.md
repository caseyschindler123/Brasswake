# Player checks

Start in `game/` with [locked dependencies](05_CODING_WORKFLOW.md#commands-and-selection). In a registered worktree use the [managed build and scratch tools](NIGHTLY.md#project-cleanup). Elsewhere run `npm run build`. Then run `npm run inventory` and `npm run play -- phone-chromium query-retry`. The case filter is a substring. Use `phone-webkit` or `desktop-chromium` for the other profiles. Inspect the actual plan printed before execution. Rebuild after source changes.

For local visual review set `BW_CAPTURES=1` for the command. Open the PNGs in the reported results directory, check controls and readability at 390×720 and 1280×800, then clear that setting. Phone emulation cannot establish physical iPhone performance, audio policy, browser chrome, or storage durability on a real device.

Use [journeys](../qa/journey/index.cjs) for player actions. Prefer named controls, an expected visible state, real inputs and assertions against the resulting inventory, balance, story state or stored identity. Keep stable prerequisites in the same journey when safe. Check unsuccessful actions as well as success. Seeded practice covers specific activities quickly. Preserve the unseeded character creation and load paths.

Use [continuity](../qa/continuity/index.cjs) for synthetic storage. Avoid private saves. A claimed recovery must perform a real reload or restart and compare field values. Deliberate failure injection is limited to the named check. Scope expected network failures to the exact URL, cause and deliberate fault period.

A new scenario exports a unique name and an async function in its owner's case list. Standard checks run in the local and release inventories. A deep check runs in release and nightly. Set hosted only for production-safe journeys with isolated user data. A case limited to a specific engine must give its exact profiles. Never mark unexecuted evidence as passing. [Delivery and diagnosis](05_CODING_WORKFLOW.md#scope-based-criteria).

## Limits of prepared journeys

The shore-cottage journey starts with a deed. It leaves architect purchase, cross-region placement and saved pier reactions after a catch unverified. The night-alchemy journey opens the workbench to avoid overlapping Close and Leave controls in WebKit. That route leaves their disambiguation untested.

The [bounty board journey](../qa/journey/bounty.cjs) needs an open escape diagonal as well as a clear starting lane. A cautious traveler can flee southeast from a tile east of the player. Check both corners at each step. [Pursuit](systems/law.md) pauses behind cover, so a straight row alone cannot establish the movement check.

The level-nine protection journey must load a save with a legacy demand. Capture the stored bytes during the same browser operation that saves the synthetic demand. Load those bytes once before the game boots on reload. Check the demand ID at both boundaries. A live law tick can otherwise clear it before reload and leave the migration untested.

## Decision log

- 2026-12-28. Verify the legacy demand in storage and at reload before testing level-nine protection in play.

- 2026-12-28. Survey the escape path before the player starts pursuit. Keep the normal attack, movement and stop controls and the original time limits.

- 2026-12-27. Record the untested edges of the prepared shore and alchemy journeys.

- 2026-12-27. Use the registered output area for local player checks and custom diagnostic sessions. Keep the player and gameplay tester profiles separate.
