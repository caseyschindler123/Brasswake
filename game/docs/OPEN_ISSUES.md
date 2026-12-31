# Open issues

Keep one entry per unresolved finding. Name the owning guide, affected behavior, evidence and closure check. Remove the entry when verified. Put lasting rules and rationale in the guide. See [the topic index](README.md#current-game-references) for ownership.

## Home Screen restart and frozen field

On `34af3a21`, the last recorded Tallyport travel sample preceded the next document’s start by 1.93 seconds. The new document reported history navigation on the same version. Draws advanced through the last sample without a recorded stall or departure. The exact interruption time and cause are unknown. Match OS diagnostics with the restart when available. On that build a blocked stadium waypoint also stopped the automatic comparison. The [corrected circuit](systems/menus.md#crash-testing) restores the test route. The restart during manual play remains unresolved.

At the next character screen choose **Offline play → Copy crash report**. Check the preceding launch’s last [artwork samples and page transitions](01_ARCHITECTURE.md#local-crash-report). A persisted `pageshow` in the same launch identifies a cached return. A new launch with history navigation still needs matching device evidence to distinguish a browser crash, memory termination or ordinary navigation.

For the [memory changes](artwork/field.md#memory-and-walking-comparison-on-30-december-2026), check the running build against [release history](RELEASE_HISTORY.md) before testing. Compare a fresh launch with the first few minutes after **Back to characters**. In one desktop WebKit trial the web process grew briefly after returning to ordinary play and later released memory. Desktop samples cannot identify what survived the navigation or the limit on a phone.

Two completed R trials on release `89f2f3e5` preceded another reported restart in normal play. Compare ordinary character selection with a return from Practice. Use the same camera settings, equipment and route. The isolated trial uses a temporary actor and a new document. On earlier releases three travel histories end with completed frames followed within three seconds by a new boot with history navigation. This supports a page restart. The operating system cause remains unverified.

Use **Compare interiors** after the street preview changes. Compare P with S for room generation and S with R for character work. T and Q separate people from static details behind openings. Repeat in reverse order and verify normal play, entry and exit, and recovery after a restart on the physical phone. The town street route can prepare stadium artwork without circling the stadium. No local memory estimate confirms a device termination.

Use [Crash testing](systems/menus.md#crash-testing) to compare the wide Tallyport route with reduced building, NPC and terrain workloads. Standing still, tight circles and a wilderness run survived on the reported iPhone 14 while longer Tallyport runs restarted with both existing and new characters. Reproduce across repeated trials before drawing conclusions. A clean control pair is inconclusive.

[Local crash report](01_ARCHITECTURE.md#local-crash-report) · [Save and launch checks](systems/saves.md) · 2026-12-29

A sudden white restart can be followed by a different running build, a frozen field, a missing player or a green backdrop after rotation. Abrupt loss of samples during travel does not identify the cause. Automated failures cover a stale online response, dropped frame callback, failed art and lost drawing context. They cannot establish process termination, memory pressure or recovery on physical iOS.

On a physical iPhone, check repeated connected Home Screen launches without an offline download, travel with a weapon on the back, combat, rotation and reentry. Check the running version, visible player, controls and save identity. After an interruption use **Offline play → Copy crash report** before another character selection. Compare launch times with available iOS process diagnostics. Close only after confirming stable play and recovery on the installed app.

## Map tabs with touch in desktop WebKit

During [map](world/movement.md) checks on both `89f2f3e5` and the compact chart candidate, the map opened but tapping Region or World could leave Town selected. The compatibility click was prevented. A mouse click switched modes. Recheck the [menu](systems/menus.md) pointer match for an identifier change between touch and click. Verify Town → Region → World by touch, no duplicate action and ordinary tapping on a physical phone before closing.

## Installed iPhone field motion

[Field rendering and walking comparison](artwork/field.md#terrain-and-frame-cost) · [Motion journey](../qa/journey/field-motion.cjs) · 2026-12-29

Straight travel made grass and paving shimmer on iPhone even when emulated views looked steady. The projected terrain preview looked steady on the phone. The [combined release](RELEASE_HISTORY.md#field-equipment-and-actions) improved pooled FPS and reduced long frames in local Chromium. An earlier shared-machine test showed slower entry and more long frames on the quay. Neither measures the installed display.

Follow the [installed walking check](BROWSER_DEVELOPMENT.md#field-motion) at 115% in portrait and landscape. Close this finding when the integrated Home Screen build shows stable ground, rocks and overhead names with acceptable frame pacing. Record the route and build with the device result.

## Dense display entry and reload

[Browser checks](BROWSER_DEVELOPMENT.md) · [Wilderness encounter](../qa/journey/living-wilderness.cjs) · 2026-12-29

A supplemental 390 × 720 WebKit run at DPR 3 reached the quay after the three gull offerings but the entry banner was still visible at the 90-second journey deadline. Instrumented play completed in 87.6 seconds. Ordinary WebKit completed in 49 seconds. Compare first entry and reentry on a quiet host and a physical phone. Retire this finding after verifying consistent arrival, one stable transfer and no missed controls within the existing budget. Keep the original timeout.

## Installed iOS battle interruption

[Field recovery](01_ARCHITECTURE.md) · [Combat check](../qa/journey/index.cjs) · 2026-12-29

An installed game stopped as the battle SQL editor opened. On reentry the controls appeared over green. An injected draw failure interrupted Attack in phone WebKit before the fix. Clearing the world canvas also reproduces a missing backdrop. Neither establishes the cause of the original device interruption. Check repeated Attack, app switching, return with a draft and character reentry on physical iOS. If interrupted, distinguish a page restart from canvas loss with local diagnostics. Use synthetic characters. Preserve this issue until device evidence is available.

## Dungeon entrance copy

[Dungeon guide](world/dungeons.md) · [Entrance menu](../src/game.js) · Checked 2026-12-27

The multiple-choice entrance menu in dungeonEntranceFacts can still promise a keeper’s travel note. Ordinary floors no longer have that pedestal. Direct descent bypasses this menu. Verify the offered choices and the ordinary floor together, then check direct descent and existing story readings. Keep puzzle details private.

## Art reference gaps

The [template register](character-assets/template-recovery.md) owns the remaining recovery gaps. Revisit the relevant entry before the next affected art or fitting change. Preserve the reviewed measurements and confirm each recovered template against the fitted result.

## Stallkeeper sale on narrow phones

[Vendor guide](guides/menus.md) · [Existing stall](../src/interface/menu_market.js) · Reproduced 2026-12-27

The control reads Review when the quantity actions are visible and retains the accessible name Review sale. Select two hides from Sell and check the five buttons, review and settlement. WebKit at 390 × 720 and Chromium at 844 × 390 and 1280 × 800 passed at the placed Tallyport Provisioner with a synthetic character. Selling two of three hides left one and paid 6 gold. Verify physical device behavior before retiring this finding.

## Decision log

- 2026-12-31. A normal Tallyport run on `34af3a21` ended in a fresh document with the same version. The stadium route correction allows comparisons to resume. Keep the phone restart open.

- 2026-12-30. Keep physical phone stability open after isolated runs passed. Track the separate WebKit touch finding for map tabs.

- 2026-12-29. Separate the early shared-machine result from the combined release comparison and keep the installed display check open.

- 2026-12-29. Keep device motion and dense display startup checks separate from local frame timing and recovery results.

- 2026-12-29. Track the physical iOS check separately from synthetic redraw and recovery tests.

- 2026-12-27. Record the planned narrow-label fix and outstanding physical review.

- 2026-12-27. Record the narrow sale control finding separately from any future menu changes.

- 2026-12-27. Keep unresolved work visible across workspace retirement. Use the owning guide for accepted limitations and deliberately deferred features.
