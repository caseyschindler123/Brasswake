# Playtest follow-up · 26 December 2026

Complex. Verified live on December 26, 2026 UTC. See the [release record](../RELEASE_HISTORY.md#playtest-improvements-and-adjustable-sleep). Partial pickups during live combat cross character, inventory, save and menu ownership. Keep the stopped study and its profiles separate. Use synthetic fixtures for development.

- [x] Use the same bag for personal, adventurer and creature loot. Inspect and collect each stack. Preserve leftovers, capacity, protection, expiry and save ownership. Close after moving over one tile from opening. Never equip received gear. Check failed writes, stale input and reload.
- [x] Explain pending allocations, disable empty healing supplies, remove target training limits, show crafting cost and odds at commitment, reveal active accepted work, separate introductory controls and preview rest timing. Successful transactions should close cleanly while errors remain visible.
- [x] Partner branch covers wall sliding, entrances, crossings, interaction reach, direct bearings and nearby targets, area and pursuit display, rendering investigation and practice variety without rerolls. Preserve combat range and exploration.
- [x] Integrate local revisions and verify rules, browser actions and phone and desktop captures. Record device and investigation limits. Release the combined changes after selection.

## Development evidence

The combined branch includes 8ee193a9 by ancestry. Its partner checks covered 189 entrances, 135 route checks, the four bridge spans in both directions, contact through open ground, pursuit and tracking a moving person. The old fixed-seed practice check returned one question 16 times. A synthetic desktop session on the revised code produced 15 distinct opening offers on one topic. It simulated help on the first answer and used fixture answers for credit checks. Rotation is scoped to the current session and topic. There is no reroll button.

The combined runtime at b18f4ae7 is unchanged through the additional checks. At 645eab8a all 241 developer checks across 39 files passed. All nine inventory groups were reviewed. The earlier phone and desktop checks covered the shared bag, reopening, gear left unequipped after reload, empty healing, paid work, crafting and rest. Phone WebKit also covered the final bag layout, refused writes, partial collection and more than 16 stacks. Desktop Chromium covered holding a movement key after focusing the bag. Checked the new character flow on desktop and the work and rest screens again in phone Chromium. A new character keeps its chosen starting loadout. Subsequent gear goes into inventory.

The first keyboard check exposed a blocked movement key, then a nested building-cache frame on close. Keep field input active for this bag and finish drawing before dismissing it. The cache assertion remains in place. A WebKit check sampled feedback too soon after touch and now waits for the result. The separate historical report of a blank world remains unconfirmed. Forced drowning, respawn and three trips on desktop before and after the partner changes retained a visible scene. The nested frame failure does not establish a cause for that earlier report.

The first dungeon prompt was checked in phone and desktop Chromium. Reviewed 390 by 720 and 1280 by 800 captures. The original playthrough remains stopped. These are targeted checks with disposable characters and emulated viewports. No physical phone, full release suite, hosted verification or publication is claimed.

At ce932db1 one continuous pointer drag on the joystick stopped a synthetic player against a real exterior for four frames. Keeping the stick angled into the wall moved the player over 1.35 tiles along the wall, then over 0.8 tiles in reverse. Steering outward released the player without lifting the pointer. The measured gap stayed 0.16 tiles at all three checkpoints on desktop Chromium, phone Chromium and phone WebKit. The first sustained-contact check sampled the approach too early. The final test waits within the page for four stable frames before turning. This tests one straight wall directly. It does not establish that all artwork lines up with every collision edge.

## Adjustable sleep

Changing the wake time affects shared world transitions and persistent rest limits. This shipped together with the other playtest changes.

- [x] Replace phase choices with an eight-hour default and one-hour steps from 1 to 24 game hours at all sleep sites. Show current time, wake time and relevant missed events. Keep camp healing separate.
- [x] Recheck ownership, events, elapsed time and availability on confirmation. Keep daily limits and active play requirements. Explain blocked sleep on request.
- [x] Verify elapsed time, midnight, blocked attempts, save failures, stable controls and touch layouts on disposable profiles. Review the guides and record the local handoff.

The hourly calendar test failed on the old phase selector. It covers all 24 durations, the last evening of the year, invalid input, stale confirmation, same-day limits and active time. The first browser check caught a missing menu slot registration. After the fix, phone Chromium showed the wake time advancing one minute along with the current time. At 559e7c56 a simulated storage refusal on desktop kept the original clock running without applying the skip. Retrying saved exactly one nine-hour sleep. The rest limit survived a reload.

At 559e7c56 phone WebKit read the collapsed explanation just before the tap took effect. The failure capture showed the expanded text. The journey now waits for the changed labels and checks the text after opening and closing details. No timeout or assertion was relaxed. At e1e62e6e all 242 developer checks across 39 files passed and the inventory listed nine groups. The workday journey passed on phone Chromium, phone WebKit and desktop Chromium. It checks a 9 PM start, adjusting to nine hours and back to eight, waking at 5 AM tomorrow, the persisted time and the blocked second sleep.

Reviewed lodging and blocked screens at 390 by 720 and 1280 by 800. A separate phone Chromium check covered the campfire healing button and an upcoming Tallyport snowfall. The warning was visible for eight hours and absent for one hour in a 720 by 390 landscape view. The bed uses the same selector and retains its household checks. No separate house walkthrough was run. All checks used synthetic data and emulated viewports. The local build contained 3,086 files with HTML SHA-256 99ce266ff0de092c42631bbcc6dbd14d52e63014b4cc7e88fb1efbc64b9822d9. The release record covers the full review and hosted checks.
