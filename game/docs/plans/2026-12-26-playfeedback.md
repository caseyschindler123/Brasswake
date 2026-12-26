# Playtest follow-up · 26 December 2026

Complex. Integrated locally for review. Publication is on hold until Casey selects the batch. Partial pickups during live combat cross character, inventory, save and menu ownership. Keep the stopped study and its profiles separate. Use synthetic fixtures for development.

- [x] Use the same bag for personal, adventurer and creature loot. Inspect and collect each stack. Preserve leftovers, capacity, protection, expiry and save ownership. Close after moving over one tile from opening. Never equip received gear. Check failed writes, stale input and reload.
- [x] Explain pending allocations, disable empty healing supplies, remove target training limits, show crafting cost and odds at commitment, reveal active accepted work, separate introductory controls and preview rest timing. Successful transactions should close cleanly while errors remain visible.
- [x] Partner branch covers wall sliding, entrances, crossings, interaction reach, direct bearings and nearby targets, area and pursuit display, rendering investigation and practice variety without rerolls. Preserve combat range and exploration.
- [x] Integrate local revisions and verify rules, browser actions and phone and desktop captures. Record device and investigation limits. Hold publication for release selection.

## Development evidence

The combined branch includes 8ee193a9 by ancestry. Its partner checks covered 189 entrances, 135 route checks, the four bridge spans in both directions, contact through open ground, pursuit and tracking a moving person. The old fixed-seed practice check returned one question 16 times. A synthetic desktop session on the revised code produced 15 distinct opening offers on one topic. It simulated help on the first answer and used fixture answers for credit checks. Rotation is scoped to the current session and topic. There is no reroll button.

The combined runtime at b18f4ae7 is unchanged through the additional checks. At 645eab8a all 241 developer checks across 39 files passed. All nine inventory groups were reviewed. The earlier phone and desktop checks covered the shared bag, reopening, gear left unequipped after reload, empty healing, paid work, crafting and rest. Phone WebKit also covered the final bag layout, refused writes, partial collection and more than 16 stacks. Desktop Chromium covered holding a movement key after focusing the bag. Checked the new character flow on desktop and the work and rest screens again in phone Chromium. A new character keeps its chosen starting loadout. Subsequent gear goes into inventory.

The first keyboard check exposed a blocked movement key, then a nested building-cache frame on close. Keep field input active for this bag and finish drawing before dismissing it. The cache assertion remains in place. A WebKit check sampled feedback too soon after touch and now waits for the result. The separate historical report of a blank world remains unconfirmed. Forced drowning, respawn and three trips on desktop before and after the partner changes retained a visible scene. The nested frame failure does not establish a cause for that earlier report.

The first dungeon prompt was checked in phone and desktop Chromium. Reviewed 390 by 720 and 1280 by 800 captures. The original playthrough remains stopped. These are targeted checks with disposable characters and emulated viewports. No physical phone, full release suite, hosted verification or publication is claimed.

At ce932db1 one continuous pointer drag on the joystick stopped a synthetic player against a real exterior for four frames. Keeping the stick angled into the wall moved the player over 1.35 tiles along the wall, then over 0.8 tiles in reverse. Steering outward released the player without lifting the pointer. The measured gap stayed 0.16 tiles at all three checkpoints on desktop Chromium, phone Chromium and phone WebKit. The first sustained-contact check sampled the approach too early. The final test waits within the page for four stable frames before turning. This tests one straight wall directly. It does not establish that all artwork lines up with every collision edge.

## Adjustable sleep · approved for local implementation

Changing the wake time affects shared world transitions and persistent rest limits. Keep this part in the same held batch.

- [ ] Replace phase choices with an eight-hour default and one-hour steps from 1 to 24 game hours at all sleep sites. Show current time, wake time and relevant missed events. Keep camp healing separate.
- [ ] Recheck ownership, events, elapsed time and availability on confirmation. Keep daily limits and active play requirements. Explain blocked sleep on request.
- [ ] Verify elapsed time, midnight, blocked attempts, save failures, stable controls and touch layouts on disposable profiles. Review the guides and record the local handoff.
