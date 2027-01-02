# Verified release history

Entries run newest first and use UTC dates. A later documentation commit can advance main without changing the game. The [public receipt](https://caseyschindler123.github.io/Brasswake/release.json) identifies the current deployment.

Each entry records the shipped source, verification and known limits. Earlier releases remain historical. For original engineering evidence cited by earlier entries, consult Git history at 00855c2d. The November 23 reconciliation used existing receipts and Actions runs. Ignored logs and captures supplement these records.

## Country roads and Kell harbour

On 2027-01-02 UTC [PR #173](https://github.com/caseyschindler123/Brasswake/pull/173) shipped `f06c1a6a96b44ac930403b71b799ec8367157966`. The [road survey](WORLD_ROUTES.md#placement-roads-and-final-trails) removed duplicate tracks west of Central Lake and across the mainland. Kell’s high bridge lets riverboats pass beneath the harbour road. [Returning travelers](world/movement.md) can recover on nearby banks where retired causeways once crossed water or lava. The private ferry painting starts loading at route selection.

Two independent reviews covered the full mapped network. The surveyed world lost 7,376 of 63,524 road, paving and board cells. All 135 registered routes remained connected in both directions. Counts can vary by world. [Examine](https://github.com/caseyschindler123/Brasswake/actions/runs/53280172915) verified the repaired ferry journey and the package. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/53285596454) passed hosted desktop Chromium and emulated phone Chromium and WebKit. Physical devices were untested. Large Aldermoot exteriors retain their current resolution.

Public HTML SHA-256 `cb11885644f43b2a44c0feab91b0fd62281aa4145532c3dd8edced56c7eb073c`.

## Rebuilt towns, roads and painted boats

On 2027-01-02 UTC [PR #171](https://github.com/caseyschindler123/Brasswake/pull/171) shipped `0a9d41aab63d5524125d6d400752b9cdbdcf9976`. Explore [309 fitted exteriors](TOWN_DESIGN.md), the Tallyport market, Aldermoot’s tournament gallery and the new camp and cove interiors. The [road network](world/movement.md) has softer bends and longer dungeon approaches. Some earlier roads still parallel newer routes, including west of Central Lake. The painted fleet keeps its existing boarding controls and standing pilot.

All 1,056 local checks, 1,058 release checks, 229 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53263552307) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53268481758) passed. Separate local checks covered 317 entrances, 58 stair routes, 824 fixed assignments and 141 long or interrupted trips. Earlier reviews caught an incomplete artwork inventory and an observer that missed cottage equipment draws. A transient HTTP 503 for an unchanged hoofstep sound interrupted the first hosted desktop run. After the public file matched its packaged hash again, only that hosted job ran a second time on the same release. The repaired cottage test observes the world canvas from startup and counts both paintings after the menu closes within the same 120 frames. No deadlines, budgets or exclusions changed. Local walking improved overall, with some doorway pauses and slower offshore play in emulated WebKit. Checks used synthetic saves and browser profiles. Physical devices remain untested.

Tested archive SHA-256 was `8e240e0752c0cd701c7aa2b742bae3cb2c6211253186422f827fa273dd204c6b`. Package SHA-256 was `b0c03749dd9513105053376b6f49eea4a64659a211e7bffc37e8aba79d7c3577`. Served HTML SHA-256 was `c1e77016d9aa972d26f089e16bfef919d27fed88023737c30131ebd9121390cd`.

## Floating downstream and paddling quiet water

On 2027-01-02 UTC [PR #169](https://github.com/caseyschindler123/Brasswake/pull/169) shipped `7941e92ccce78d6ccc0ecf505812a23547fd1d1c`. Raise the anchor and release the controls with no plotted route to [drift through bends](world/movement.md#water-and-boats). Steer across Central Lake. A canoe can enter calm water wherever the hull fits and settle in Stream 20’s end pool. Watch for the Kell rapids below Stream 16. The five [gorge fishing spots](systems/fishing.md#quiet-water-below-rapids) still require a riverboat.

All 1,030 local tests, 1,032 release tests, 229 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53240920410) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53246353326) passed. The first hosted desktop run missed the combat feedback button when the repeating attack reopened the SQL editor. The desktop job alone passed on its second attempt against the same live archive. The canoe checks now cover actual clearance, open pools and their seller rating. No deadlines, budgets or exclusions changed. Route timing used accelerated simulation. Browser checks used synthetic saves and emulated phones. Physical devices and personal saves were untested.

Tested archive SHA-256 was `f99dea5279c8f43f24ba1d13e0f25d13f9173238569df7cc395ff24a0ec601fa`. Package SHA-256 was `54952867c9c93c0af5a7faf9ef3b69decb286386aef2eeeea851f99172ea20a7`. Served HTML SHA-256 was `643cf51d194e29bf414833653e65cc16d2015cc46ab440425374a58931da680d`.

## Winding rivers, mountain pools and personal boats

On 2027-01-02 UTC [PR #167](https://github.com/caseyschindler123/Brasswake/pull/167) shipped `685d702fb22917dadf3512ddd581155985a8ea3c`. The [water survey](world/living-channels.md#riverfleet-survey) reshapes 42 streams and eight river courses, lengthens the Highwatch mountain passages and rounds Central Lake while retaining the Four Fords waterfront. Returning characters enter the revised geography in their existing worlds. The upgrade checks saved positions before committing the household.

Look for calmer water below 31 rapids. Five [gorge pools](systems/fishing.md#quiet-water-below-rapids) require a riverboat. Choose an owned boat beside Bag, check the water rating and watch stability above the anchor and hold. A capsize returns the crew and cargo to the launch. A fish market can buy a catch straight from a stowed hold. New rentals have ended. Active charters can still return.

All 1,029 local checks, 1,031 release checks, 229 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53214029441) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53220054094) passed. Tested archive SHA-256 was `598358f2c6fc55cc11eec8902b31b70811f8310b8d7212f973003a1ffb028961`. Package SHA-256 was `fdabd8700121ebaf28d89afb7b28a9add1ece87509c532148496c0c7d40c97e8`. Served HTML SHA-256 was `76289d2a76ecebe739f9cc058fa1a9ab6a7f514f6ba1cb98f29e43c875937753`.

Review caught three missing art registrations, blocked approaches and slow WebKit entries. The repair retained the journey deadlines, checked both walking directions and reduced repeated lake and mountain scans. The migration test starts two tiles farther east because the previous location stayed dry. Tests used synthetic households and emulated phones. Windows WebKit lacked Web Audio. Linux WebKit passed the full profile. Paired field tests kept the 95th percentile frame interval at 33.4 ms. Physical phones and personal saves were untested. The canoe uses a shortened skiff painting.

## Loose profession kits and the Four Fords waterfront

On 2027-01-01 UTC [PR #164](https://github.com/caseyschindler123/Brasswake/pull/164) shipped `b41dbfaba4ff66a683b5b3f763254e1a84f14499`. Open any of the five [profession kits](systems/inventory.md#bag-and-kits) to move loose goods across the lining. Only equipment uses slots. A meter shows how much the collection adds to the Bag. At the bank, open a kit to deposit one stack, select **Whole kit** to store it together or tap the portrait to bank worn equipment. Herring, lures and the crook have distinct artwork.

Purse coins weigh 8 g each. The Provisioner sells three permanent backpack upgrades that scale with Strength. Eligible [purchases](systems/economy.md#buying-and-selling) can draw from the personal bank. [Cash poker](systems/card-room.md) offers a choice of funding source and settles to that bank. Four Fords has level waterfront walks, seven fishable piers and six moored boats. The world map blends mainland region colors, and lesson directions use Monastery.

All 1,004 local checks, 229 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53194805917) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53201124845) passed. Tested archive SHA-256 was `7df5f74318c1ffbdb868bd9e8a24abc5758141dadc421b8c8b99fafd09fd3ea5`. Package SHA-256 was `9dbce2df5fe76aa4d7f23a1f77e9dd1799d9ea9e34487be87e8a51d74d04b8cd`. Served HTML SHA-256 was `14748e21f82c8cac3b8d7c9c155895e3597aeb1408146193a7ea135a450d188b`.

The harvest check now verifies both stacks in the Field Satchel and again after unpacking. After WebKit canceled three requests, destination audio preparation moved after scene warmup. The loading screen still requires playback. One local phone comparison measured 0.32 seconds more for this step. Paired walks kept the 95th percentile frame interval at 33.3 ms. Tests used synthetic characters and emulated phones. Windows WebKit lacked Web Audio. Linux WebKit verified playback. Physical phones, individual saves and long-term economy pacing remain unmeasured.

## Living Waters for existing worlds and walkable landmarks

On 2027-01-01 UTC [PR #162](https://github.com/caseyschindler123/Brasswake/pull/162) shipped `110125742e7a01bb755486509bb48501b1e6c0b3`. Existing [households](systems/saves.md) adopt Living Waters on entry. The upgrade keeps their characters, possessions and discoveries together and checks positions against the revised channels, banks and island landings. If placement or saving fails, the prior household stays intact.

Enter a [ruined tower](TOWN_DESIGN.md) to search the cellar, climb a watchtower to survey the region or rest inside a shrine. The 24 sites retain discovery and reward history. Weathered posts are gone. Previously collected pages remain readable. Mountain edges and dungeon walls block movement more consistently, and terrain blends across mainland borders.

[Map layers](world/movement.md#habitat-layers) show known animals, birds, fish and forage. Pin a species from a field guide to keep its areas on the map and see nearby ones on the minimap. Birdwatching remembers calls and places. Wild encounters distinguish hunting from taming. The Bag gauge shows carried weight. [Combat](systems/combat.md) keeps basic attacks repeating after a missed query, offers one repair, recognizes close answers and shows kill XP for four seconds. [Cash games](systems/card-room.md) fill more seats, size bets after calling and offer refills to 100 big blinds between hands.

All 986 local checks, 229 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53140878736) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53144817679) passed. Tested archive SHA-256 was `4c132bd69148cac4c271ff0d07d215544340af62f211aac83c0b7857df850b12`. Package SHA-256 was `78275f09ca4a2f6594a279f82142ba4dcf2b4a7f945a7b1ca9fe07b6372145ad`. Public HTML SHA-256 was `239079ff56ded2dacf60830467fb53ef44f7f90feb8ef9516e1ec06b9e44ecb8`.

Earlier reviews exposed a stale town census and a lost Listen tap in WebKit. The survey checks rural sites separately and keeps the original town counts. Linux WebKit verified one activation and the saved Curlew recording. Windows WebKit lacked Web Audio. The paired phone walk averaged 51.6 FPS against 52.3 before the change, with no frames over 100 ms. Testing used synthetic saves and emulated phones. Physical devices, speaker output and individual player saves were outside these checks.

## First day, SQL lessons and character sound

On 2027-01-01 UTC [PR #160](https://github.com/caseyschindler123/Brasswake/pull/160) shipped `35e9aed166b89e715e0fb242b1027711cbd5f3bd`. Begin and Play start [sound](systems/audio.md) before revealing the world. A female main character meets the male Tamsin. Both appearances share one script. The [first day](story/arrival.md) takes the player from a complete query on deck to changing a column with Odalys, using Assist and starting The Pilgrimage. The walking tour uses the Armorer’s real counter and the bridge ramp. Tamsin offers the waterfront walk at the monastery. Reid teaches [six activities](systems/professions.md) from the square, including crafting. One completes the guided introduction.

All 44 [SQL lessons](systems/sql-mastery.md) have step-by-step teaching and a Quick Reference. [Teaching examples](04_WRITING_STYLE.md) use Business Central fields after the first four orders. Practice uses the battle editor. The new reading steps preserve the existing Assist and SQL Mastery rules.

All 972 local checks, 223 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53119957112) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53123435589) passed. Tested archive SHA-256 was `e514e4436a444f10d8a10526302c6a8a72a0e3c6107016aa961e0573a31df7b1`. Package SHA-256 was `93738246fab45a7ff5b45b4861c8f39a78694e13a740b0f7599775f5d9f69181`. Public HTML SHA-256 was `2e7c20b1149d70996d560c5484498ef0a459a78d4f93d9ca227883f237a6d2e4`.

A fresh Mage played from character creation through the offer after the monastery without a reload at 844 × 390. Separate combat and profession checks used prepared states. Three paired walks at 115% zoom held the 95th percentile frame time at 33.4 ms on both profiles. Phone frames over 50 ms increased on the main route and desktop saw fewer. The tests used synthetic saves and emulated phones. Physical keyboards, speaker output and learning outcomes with new players remain unverified.

## Quay crossings, banking, field guides and map zoom

On 2027-01-01 UTC [PR #158](https://github.com/caseyschindler123/Brasswake/pull/158) shipped `4212ec95b35684cca9983d014f64ab3859a5bf0c`. The [map](world/movement.md) opens near the traveler and zooms from world terrain to discovered shop doors. Fixed bridges admit pedestrians on the dry bank below. [Market counters](TOWN_DESIGN.md) stay clear of walking routes. The Dock Cat keeps to the quay. A tap anywhere on an open shop sign closes it.

The [bank](systems/inventory.md#bank) supports dragging in either direction and transferring part of a stack. Three [field guides](systems/professions.md) open inside their kits with illustrated entries and an on-page map button. Booksellers sell research pages for 100 gold and skill tomes for 500 gold at rank 45.

All 956 local checks, 214 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53105991263) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53110356318) passed. The tested archive SHA-256 was `c64ee4750ab12cc9e159e45b08f5a24fd0984669026218f1da9c8d0d267cd52b`. Public HTML SHA-256 was `32253ac0486a7102b53e1faaa2110d86c434c652cf71f8de9c59a3d619f88f38`.

In local phone-sized Chromium with input scheduled at 60 Hz, the median interval between map updates was 16.7 ms for both dragging and pinching. Across three paired walks at 115% zoom the 95th percentile frame took 33.4 ms on both profiles before and after. Desktop saw more frames over 50 ms and phone saw fewer. No frame exceeded 100 ms in those walks. Tests used synthetic saves and emulated phone browsers. Physical phone performance and thermals remain unmeasured.

## Walking through towns and wilderness

On 2027-01-01 UTC [PR #155](https://github.com/caseyschindler123/Brasswake/pull/155) shipped `1b03c00a4158e70619abe1876a5e8ff8a97f0db3` as `ab056723`. [Walking scenery](artwork/field.md#terrain-and-frame-cost) reuses nearby objects in drawing order and shares water checks within a frame. [Field controls](world/movement.md#water-and-boats) skip distant boat queries and redundant pursuit and tracking checks. Artwork, zoom, simulation, frame rate policy and cache limits are unchanged.

All 950 local checks, 6,907 art comparisons, 214 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53079233264) and 27 [hosted journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53083535623) passed. The tested archive SHA-256 was `105325a5c167a7b0db60e4fab6451ab52e3cd96f0039bb1545d33b067a3efa6f`. Public HTML SHA-256 was `f29be80276aa99c41aed3824abfadfc3354aadc5ebc095754a699330aed90fcd`.

On a 10-minute Tallyport loop at 123% zoom in desktop Chromium with a 390 × 797 phone viewport, average FPS rose from 46.32 to 49.54. Browser CPU time fell 7.8% per frame and 1.4% per second. Two reversed pairs of shorter wilderness walks used 11.8% less CPU time per second. Windows WebKit showed less than 1% average FPS change on both short routes. A separate instrumented town comparison varied by run and averaged 4.6% lower FPS and 1.3% higher CPU time per second. These tests cannot establish iPhone temperature, battery life or the cause of the [white-screen restarts](OPEN_ISSUES.md).

## Town signs, Booksellers and shorelines

On 2027-01-01 UTC [PR #153](https://github.com/caseyschindler123/Brasswake/pull/153) shipped `6e3e74ceb7139be521ac81c679dd0cf0aca53a46`. [Town entrances](world/settlements.md) have clearer approaches, painted shop signs and solid dock cargo. The [Bookseller](systems/economy.md) sells blessed tomes for 1,000 gold at skill rank 50. Shops can filter traded goods. [Character details](systems/menus.md) preview point changes. The field keeps creature names and the reveal aligned, recovers interrupted joystick gestures and matches chart materials to the terrain. [Inland shores](artwork/field.md#painted-water-edges) use low banks on quiet water.

All 943 local checks, 6,907 art comparisons and 214 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53070047317) passed. After two public receipt timeouts before promotion, [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/53074559128) published the tested archive once. All 27 hosted journeys passed. Public HTML SHA-256 was `5a253391a5029383ac4f17f1ae4e4391d3aa2342fc6f36cfe70fcfe1fdbb9e72`.

Tests used desktop Chromium and phone-sized Chromium and WebKit. Physical phones remain untested. An optional desktop capture run exceeded its screenshot allowance after play. The standard trade walkthrough passed and the bank was captured separately. Game check budgets and deadlines stayed unchanged.

## Living Waters, fishing and terrain

On 2027-01-01 UTC [PR #151](https://github.com/caseyschindler123/Brasswake/pull/151) shipped `0c0df742ab18801d6d3a1c0f6ca456e0e339e3c7`. New households have [revised channels](world/living-channels.md), [24 island landings](world/living-islands.md), town fishing banks, seasonal clues and [ten site discoveries](systems/living-fisheries.md). Existing households retain their geography across character slots. Both maps use fitted shore depths, scaled ground textures and [full-size Highwatch arches](MOUNTAINS_AND_CAVES.md).

Two earlier candidates exposed a blocked woodland route, an interrupted swim lane and a missed tap beside a bridge. The fixes preserve the trail and deep approaches and interpret swimmer taps at water level. All 935 local checks and 214 [review journeys](https://github.com/caseyschindler123/Brasswake/actions/runs/53054886462) passed with unchanged journey limits. The release tool paused at merge confirmation. After checking the merged revision and absence of a delivery, the operator resumed at dispatch. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/53060175910) published the reviewed package once. All 27 hosted checks passed. Public HTML SHA-256 was `16b6c624c4f33c4917106f7f8186552ab941d9378e25bbe9db71b61366f31cef`.

Testing used desktop Chromium and phone-sized Chromium and WebKit. Physical phones remain untested. Island bearings indicate a landing and leave steering around shoals to the player. A bank marker does not guarantee an active patch.

## Field shortcuts, loose items and painted displays

On 2026-12-31 UTC [PR #149](https://github.com/caseyschindler123/Brasswake/pull/149) shipped `dd212646f9fdb74296ada0da39807dbe45de8c41`. [Field shortcuts](systems/menus.md#quickbar-and-abilities) use large paintings, category colors and Bag count badges. Hold a shortcut for details without activating it. The [loose-item preview](systems/inventory.md) follows the dropped item and offers Pick up and Leave. A stack keeps its amount controls. The six [household displays](systems/housing.md#weapon-racks-and-armor-stands) fit separate inventory paintings to racks and stands. The [artwork rule](03_ART_STYLE.md#authored-images) requires authored images.

All 906 local developer checks passed. The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/53034185564) passed 214 browser journeys. The release operator paused at merge confirmation, verified the merged commit and resumed before dispatch. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/53039699498) published the tested package once. All 27 hosted checks passed. Public HTML SHA-256 was `d77178a4a202060aa8da0b9cfeb3af09e7ba9adfc58d766fa51d3f6dacbacad2`.

Testing used phone-sized Chromium and WebKit views and desktop Chromium. Physical phones were not tested. The dark wand remains hard to see against oak.

## First-use artwork, crash diagnostics and travel

On 2026-12-31 UTC [PR #147](https://github.com/caseyschindler123/Brasswake/pull/147) shipped `7d4d0b14ac6ca9aea7f085ae0330555d74c2569b` (build `12eef99f`). [Coastal walking frames](ARTWORK.md#coastal-walking-frames) and [mounted sheets](artwork/characters.md#motion-and-cache-reuse) keep native pixels and fallbacks. The [local recorder](01_ARCHITECTURE.md#local-crash-report) observes first draws, temporary artwork, painter replies and page transitions. The release also prepares distant crossings during travel, corrects the stadium test route and repairs pursuit and projectile cleanup, fishing checks, farm recovery, stale home selection and reporting database reuse.

[Initial review](https://github.com/caseyschindler123/Brasswake/actions/runs/53015599425) found an HTML-only horse readiness check. The corrected test checks dimensions and painted pixels for both decoders. Local tests passed 903 checks. [Full review](https://github.com/caseyschindler123/Brasswake/actions/runs/53021150467) passed 214 browser journeys. Four paired 48-second market walks in Chromium at 390 × 797 and 123% zoom compared the other fixes alone with this build. Intervals over 100 ms fell from 11 to zero and pooled FPS rose from 40.91 to 42.39. Two 66-second Windows WebKit pairs were mixed. Pooled FPS went from 10.64 to 10.60 and the worst interval fell from 285 to 271 ms. The [iPhone restart](OPEN_ISSUES.md#home-screen-restart-and-frozen-field) remains open. Desktop browsers cannot establish its cause or verify hardware performance.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/53027068936) published the approved archive once. All 27 hosted checks passed. The served HTML, script, SQL engine, manifests, icon, service worker and six-row walking sheet matched the verified package.

- HTML SHA-256 `687907da21ac43b3a0df91e6d332d4ad1ddf0b4399ee7ceaaf67cc579043eb98`
- Archive SHA-256 `2a6ab801c483c716bfafc948a62bb2d9404362f0953d128ec614b90c1285ad7e`

## Bank transfers, SQL drafts and dungeon labels

On 2026-12-31 UTC [PR #145](https://github.com/caseyschindler123/Brasswake/pull/145) shipped `5acaf949196730f971ba6d8e21a15fcad3cfe312`. The [bank](systems/inventory.md#bank) shows carried and stored items together. Drag a stack across or choose an amount. The [workbench](systems/menus.md#query-workspace) requests the phone keyboard from a focused draft and expands landscape writing space. [Assist](systems/sql-mastery.md#editing-and-grading) builds on existing SQL where it can safely match clauses. The [dungeon field](world/dungeons.md) leaves combat difficulty on the map and stairs.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52970097359) caught a fishing hint that retained a constant in place of requested columns. The repair kept the two-field interaction check and added coverage for constant answers and the near-bank questions. [Full review](https://github.com/caseyschindler123/Brasswake/actions/runs/52976155918) passed 214 browser journeys with matching builds. Local checks passed 872 tests. A single paired field comparison measured 33.4 ms for the 95th percentile frame interval on both versions and both profiles. Desktop Chromium and emulated Chromium and WebKit phones covered input and layout. Physical keyboard appearance remains unverified.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52982891712) published the tested archive. All 27 hosted checks passed. The public HTML, script, SQL engine, manifests, icon and service worker matched the verified package.

- HTML SHA-256 `3da89e80f85c96d479970c5a74417ae613e8c0ee9298484728f9df8d28ad2177`
- Archive SHA-256 `c0ae4a8c371cb5870b244e39e28c35a57b1e583017613c9cc5bff485019030d3`

## Traveler combat, running and fishing feedback

On 2026-12-31 UTC [PR #143](https://github.com/caseyschindler123/Brasswake/pull/143) shipped `d2d17653482831709e2892fe0705fbae323cec4b`. [Travelers](systems/combat.md#traveler-combat) keep their skills and equipment across lives. Human fights continue when the player leaves. Distant hunts take time and must claim an eligible creature to continue in view. Travelers run on fast road and dungeon steps and walk at town pace. [Fishing](systems/fishing.md) shares the battle SQL comparison and omits combat power.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52957885334) passed 862 developer checks and 214 journeys across desktop Chromium and emulated Chromium and WebKit phones. The three builds matched. An earlier WebKit check read Snoop before the target odds appeared. It now verifies the selected traveler and displayed odds before checking the button. A later run stopped at the 45-minute job ceiling. [Examine](RELEASE.md) now allows 55 minutes per profile with the same individual deadlines.

In four local 90-minute comparisons with Poker, all 275 human encounters finished. Monster kills fell from 8,715 to 7,402 and dealer purchases from 53 to 50. Standard walking p95 stayed at 33.4 ms. On phone-sized Chromium, eight deliberately synchronized spell duels raised p95 from 33.4 to 66.7 ms and labels overlapped. A sudden camera jump could show an actor one frame before the casting pose. No physical phone was tested.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52963464247) published the tested archive once. All 27 hosted checks passed. Public HTML, game script, SQL engine, manifests, icon and service worker matched the archive.

- HTML SHA-256 `c6a19c0c41c382fa3d03c57fff2c5564707079c2e1e7b7b3cac1998e5f1016ed`
- Archive SHA-256 `c59dc653b780aca66dd54e0cdcf9e42d1b0451c18890fec5dd4fb7a0a5df07da`

## Poker judgment, cash visits and SQL practice

On 2026-12-31 UTC [PR #141](https://github.com/caseyschindler123/Brasswake/pull/141) shipped `090c4b42a58fcd2a0c4f5fdf13daf971a63bae16`. [Poker opponents](systems/card-room.md) weigh recent public bets and showdowns, forget earlier impressions and can lose focus. Cash players can exhaust a reserve, leave ahead or return from a break. Folding makes a soft card sound. [SQL exercises](systems/sql-mastery.md) describe the work in plain English. The [editor](systems/menus.md) places insert buttons before optional table details.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52933271400) passed 811 developer checks and 208 browser journeys. The three builds matched. Local tests compared 32,400 deals per version and checked 4,800 more hands with cash turnover. These simulations test game behavior only. Direct monastery visits covered all eight exercises, saved drafts and feedback after submission.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52939402788) published the tested archive once. All 27 hosted checks passed across desktop Chromium and emulated Chromium and WebKit phones. Phone Chromium repeated its hosted checks after two HTTP 503 responses for the estate wall catalog during arrival. The recovered asset, public HTML, game script, SQL engine, offline manifest and service worker matched the archive. No physical phone was tested.

- HTML SHA-256 `5b9d7dd6a0e7016cb0a78fa37eda6730cbac0b4080abe4b2219da0cb6fbcc9cf`
- Archive SHA-256 `6a6aa5ad5929d69458dbf080ce879d3fff7446d7aab910e36f7d4b416e492fec`

## Freeform bag, skill tomes and the quest book

On 2026-12-31 UTC [PR #139](https://github.com/caseyschindler123/Brasswake/pull/139) shipped `cf7e1414cfd0f62ca2e397768d79db80f4fd5eec`. The [Bag](systems/inventory.md) keeps eight general pockets over loose items. Players can overlap items, preview worn equipment, choose a shield directly and move supplies into blessed kits. Reid introduces the kits. Monasteries issue skill tomes at rank 50. The [quickbar](systems/menus.md) stays accessible in the menus and accepts assignments while the field lock is hidden. Character points sit alongside attributes and skills. The [quest book](story/pilgrimage.md) keeps accepted work together and preserves paid receipts on cancellation.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52924346873) passed all 208 browser journeys. Earlier checks led to transparent loose scrolls, [protected desert herd ranges](world/wilderness.md) during ridge fitting and explicit waits for Reid’s nameplate and dialogue turns. The original field assertion, time limits and performance budgets remain in force. A separate nursery journey checks starting equipment, repeat visits and a banked pole.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52929760181) passed 27 hosted journeys across desktop Chromium and emulated phones in Chromium and WebKit. The public receipt, served HTML, game script, offline manifest and service worker matched. The local directional comparison at 115% zoom showed a median 95th-percentile frame interval of 33.4 ms for both builds on both profiles. Broader routes varied. No physical phone was tested.

- HTML SHA-256 `cd10a327a5c144a89c51d2ef630bb20e32a18ae5c5018d6f635160e1287b0f8a`
- Archive SHA-256 `9f39d935b286f2f02ddc22efa39f392ab86f97cc1e55bc99d76da385a3de3136`

## Painted combat, recorded effects and the field controls

On 2026-12-31 UTC [PR #137](https://github.com/caseyschindler123/Brasswake/pull/137) shipped `2171206b59f25fbf1bc5e7169381b267efff9450`. [Combat](systems/combat.md) uses directional paintings and the existing character poses. Force Wave pushes nearby eligible monsters up to three open tiles and damages only its original target. The [quickbar](systems/menus.md) has action paintings, radial cooldowns and a two-state lock. The clock opens a compact [Almanac](world/calendar.md). [Recorded combat and poker effects](systems/audio.md) cover 90 actions with 142 clips across 38 banks. Arrow hits sound on contact. Walking, doors, wildlife and environmental recordings are unchanged.

Before publication we stopped [the first build](https://github.com/caseyschindler123/Brasswake/actions/runs/52889490478) after local play caught a silent quickbar latch. A separate latch bank keeps it available under cache pressure. [Roster checks](https://github.com/caseyschindler123/Brasswake/actions/runs/52891887779) then exposed a suspended audio queue. Field sounds now wait for activation. An [Axe Hurl check](https://github.com/caseyschindler123/Brasswake/actions/runs/52897579301) stopped at 1.7 tiles. We reproduced that result with a second rat in the way. The clear-path exercise checks the whole approach and a separate collision test protects occupied cells. Coverage includes delayed activation, the painted lock states and Almanac navigation. The additional Details capture is phone-only. Existing assertions for action outcomes, timing limits and budgets remain in force.

Across six local comparisons at 115% zoom, the median 95th-percentile frame time stayed at 33.4 ms on desktop and emulated phone Chromium. Two desktop frames exceeded 100 ms on one run. A follow-up found no repeatable route slowdown. Local Chromium verified playback starts for all 142 clips. Local Windows WebKit had no audio engine. Physical phones and speaker quality remain unverified.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52902352110) passed 783 checks and 205 browser journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52907603738) passed 27 hosted journeys on desktop Chromium and emulated phones in Chromium and WebKit. The public receipt, HTML and offline manifest matched the reviewed build.

- HTML SHA-256 `3985727bba1426fd1f23264a32e9544b383daf6d185ca09031eb846e987cd39c`
- Archive SHA-256 `c9fffb383ac838054b8f5575bcdb6f2f4212960b5d6c3ba514a52e669125f40a`

## Regional ridges and boardwalks

On 2026-12-31 UTC [PR #134](https://github.com/caseyschindler123/Brasswake/pull/134) shipped `2f0375714e1a3567d206807ce377fb7ea48fec8d` as `bd7b91e3`. Across all eight regions, [mountain faces](MOUNTAINS_AND_CAVES.md#regional-ridge-faces-and-foothills) share a stable draw order and a solid back slope where paths allow. [Long boardwalks](WORLD_ROUTES.md#long-boardwalks) cross on braced piles. Some roads now follow a bank or cross at a narrower point. The small creek crossings keep their previous design.

The first local travel survey caught four routes where a slope obstructed a diagonal step. Reserving both side cells cleared all 135 routes. The crossing survey walked all 77 lanes of 48 long spans in both directions. Three paired Chromium trials at 115% zoom measured 46.67 median FPS before and 45.94 after on an emulated phone. Both measured 33.4 ms at the 95th percentile. Physical phone performance remains unverified. The package grew by 19,347 bytes with no additional files.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52878913269) passed 766 checks and 205 browser journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52884377632) passed 27 hosted journeys across desktop Chromium and emulated phones in Chromium and WebKit. The first hosted phone runs received HTTP 503 for two artwork files during arrival and poker. Both files then served the expected bytes. Only the two affected hosted jobs ran again, with unchanged checks and no second publication. The public receipt, HTML and offline manifest matched the reviewed build.

- HTML SHA-256 `1ea62fea0b6e6178b33a67dcbd95c85804e1b1b83a0e6e6681164cb4bfcf4f5d`
- Archive SHA-256 `81cef52e431a3ef4ee874414ea81caa201c0cd074a9f57a575a64fb3934c24ec`

## Clothing and armor fitting

On 2026-12-31 UTC [PR #132](https://github.com/caseyschindler123/Brasswake/pull/132) shipped `748d7fc89bb2ca3e990f02963ec3cdf42a87ac6a` as `82dd0621`. Both [character renderers](artwork/characters.md#fitting-a-new-pose) skip the scan for the feet when body height is known and read dye pixels only on eligible rows. Artwork, cache limits and eviction order stay the same.

[Comparisons](character-assets/renderer-revisions.md#clothing-measurements-and-dye) matched 4,756 source cells per engine. Over 207 sample poses the median WebKit time for measurement and tinting fell from 135 to 45 ms in the main renderer and 142 to 55 ms in the field painter. Three paired Chromium phone walks at 115% zoom measured 32.96 versus 33.51 median FPS with considerable variation. Physical iPhone speed, heat and crash frequency remain unverified.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52864989304) passed 762 checks and 205 browser journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52870811123) passed 27 hosted journeys across desktop Chromium and emulated phones in Chromium and WebKit. The first hosted WebKit job reported a cancelled click sound request after the stale tab export checks. The served sound matched the package. Only that hosted job ran again, with unchanged assertions and no further publication. The public receipt, HTML and offline version matched.

- HTML SHA-256 `115fb17e7dc9dd06d0e20ae98618c83f6da89c0a87a90fb29e91c4245ffbe869`
- Archive SHA-256 `8ab19eaac9071e3e211b789d937284f0f2e3e17717e7469819f69f658468abc4`

## Distant travel, clothing storage and Bag preview

On 2026-12-30 UTC [PR #130](https://github.com/caseyschindler123/Brasswake/pull/130) shipped `1041041e84258f02d9a50c5ad8ef6db7760c8bb7` as `3d13e042`. [Distant travelers](world/settlements.md) spread route searches across frames and check the next step against current terrain. [Clothing](artwork/characters.md) keeps native movement samples and the original turn sheets. The [Bag](systems/inventory.md#bag-and-kits) opens with dimmed slots, reveals the items and portrait together and allows access after 1.5 seconds if art stalls.

Across two simulated days, traveler updates over 50 ms fell from 2,230 to 179. More work moved into ordinary updates and one simulation diverged at a choice of available stops. In four equipped 300-tile WebKit walks through Tallyport, nominal bytes entering the character image cache fell 41% on average. Estimated peaks were nearly unchanged. Paired Chromium phone emulation measured 47.27 versus 47.09 median FPS. Physical iPhone memory, heat and crash frequency remain unverified.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52844774672) passed 759 checks and 205 browser journeys. The quickbar test waits for the Abilities tab to become active before checking the same full card count. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52850793049) passed 27 hosted journeys across desktop Chromium and emulated phones in Chromium and WebKit. The public receipt, HTML and offline version matched.

- HTML SHA-256 `21a9826c28445279a953dd97f97afd718ca95b8eafd218548ea4200b78366452`
- Archive SHA-256 `b11e79c682757316faae0198e30180e5a5f86e15cd7624f0f118ba6c3d11890f`

## Directional combat, eight shortcuts and regional markets

On 2026-12-30 UTC [PR #128](https://github.com/caseyschindler123/Brasswake/pull/128) shipped `b05d2aac7e35bd9a083f9f30daaa4b1d7d8c9155`. [Combat](systems/combat.md) ties attacks to held weapons, casting time, armor, stealth and recovery. The [painted effects](03_ART_STYLE.md) follow the projected path between attacker and target or use the attacker's facing without a target. The renderer maps 90 actions to existing body clips. [Bag and Character](systems/menus.md) keep eight shortcuts accessible in landscape. [Specialist dealers](systems/economy.md) handle persistent stock, rare gear and scrolls. [Mounting kits](systems/housing.md) are priced separately.

Across 2,296 synthetic campaigns, the standard groups with a regular learning pace reached level 50 in a median 38.7 hours with efficient play and 68.8 hours with leisurely play. The study used game combat with modeled travel, learning and purchasing. Poor play against a mix of harder targets still earned slightly more XP per hour despite lower gold and more deaths. These estimates need comparison with players.

Earlier reviews exposed missing packed shortcuts, outdated journey setup and expectations, missing pose mappings and a blocked second equipment change in the paused Bag. The repairs retained the field swap delay. Local checks passed 740 cases. [Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52835546097) passed 742 checks and all 205 browser journeys on the final candidate. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52841777189) published the examined archive once. The public receipt and served HTML matched at 21:18 UTC. All 27 hosted journeys passed on desktop Chromium and emulated phones in Chromium and WebKit. Local Windows WebKit lacked Web Audio. Release WebKit passed on Linux. No physical phone was tested.

- HTML SHA-256 `2149e4338cc2d4127f273fcb15ea31da343d9ad824a359b0f13cd9e06db22fd7`
- Archive SHA-256 `01e918ebccf7102a47d4604eea8d7b8f15a9cf9c3180ff6472c4520e0ee71653`

## Town routines and returning adventurers

On 2026-12-30 UTC [PR #126](https://github.com/caseyschindler123/Brasswake/pull/126) shipped `331730e0db24c620152738e48cea21add65956cc` as `996e2bff`. [Town life](world/settlements.md) staggers trips, keeps detours past obstacles and turns people toward their work and neighbours. [Guards](systems/law.md) leave arrival points clear when choosing posts. Adventurers can forage or fish without gathering resources, or walk to the [poker room](systems/card-room.md) and play at the same table as the hero.

Local checks passed 698 cases. In matched 90-minute accelerated Tallyport observations, overlapping rapid four-step reversals fell from 15,949 to zero. An additional fresh simulation saw five poker visits, three foraging stops and two fishing stops. These counts depend on the route, funds and day. Staged visits exercised the dealer and private notes through two hands. Across 84 paired phone-sized Chromium walks at 115% zoom, pooled FPS changed from 49.89 to 48.72 with a 33.4 ms 95th percentile frame interval in both. Idle FPS changed from 39.25 to 37.30. Host timing varies. No physical iPhone, thermal or [crash](OPEN_ISSUES.md#home-screen-restart-and-frozen-field) conclusion follows.

Two earlier candidates exposed outfit request cancellations during scripted reload and Stop. The [browser checks](BROWSER_DEVELOPMENT.md) now settle outgoing movement before navigation and preserve the player actions and failure checks. [Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52802997436) passed all 196 journeys on the final source on its first attempt. After confirming the exact merged PR, the coordinator dispatched the examined archive once. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52809146876) passed all 27 hosted journeys on its first attempt. The public receipt, HTML, manifest and runtime matched the tested package.

- HTML SHA-256 `df21c6a37129f2f871834a2fce86f5ba90a8ab874e990e7343425ada8a10746c`
- Archive SHA-256 `1f01470444ee56e2f2d232d6c0185538c8156548dfdf007807fc576eeda979ac`

## Field memory during entry and travel

On 2026-12-30 UTC [PR #124](https://github.com/caseyschindler123/Brasswake/pull/124) shipped `6aba16c289410c071753063d56135f2d95154ced` as `0a2e23e9`. The [field](artwork/field.md#memory-and-walking-comparison-on-30-december-2026) keeps compact vegetation choices and reuses safe ground and walking map surfaces. The [chart](world/movement.md) retains the original colours. [Character fitting](artwork/characters.md) reuses private work surfaces. [Landmark queries](world/settlements.md) keep the same boundaries. The [local crash report](01_ARCHITECTURE.md#local-crash-report) includes painter and terrain observations.

Local checks passed 686 cases and 20 focused player journeys. Across 102 paired Chromium walks on the final build, simulated phone FPS pooled at 47.75 → 49.19. Host performance varied, with four-second walks at 50.18 → 50.20 median FPS. In two separate WebKit comparisons at roughly 700 tiles, cumulative scene canvas allocations fell from 1,056 to 161 MiB and from 1,062 to 155 MiB. Repeat character image admissions increased in one and decreased in the other. These estimates cannot establish device memory or [Home Screen stability](OPEN_ISSUES.md#home-screen-restart-and-frozen-field).

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52732977560) passed 196 journeys on the first attempt. After the PR merge receipt settled, the coordinator confirmed the exact merge and dispatched the examined archive once. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52739116049) passed all 27 hosted journeys on the first attempt. The public receipt and HTML matched. An additional public desktop WebKit R trial completed 120 seconds and 244 tiles with zero reported stalls.

- HTML SHA-256 `29c60bc73209af543ba86bf3257b3d8c8a6f71b095dd242ca9f8f1c474975f93`
- Archive SHA-256 `d9f77573a8ca2ebe295c52aeca789dc6b844863265dd6db125bc6ae0efe39622`

## Town patrols and adventurer stops

On 2026-12-30 UTC [PR #120](https://github.com/caseyschindler123/Brasswake/pull/120) shipped `88c57dc99a5f48528ccd57dfdd92962f58c910e0` as `89f2f3e5`. [Guards](systems/law.md#watch-and-witnesses) spend longer at their posts. [Adventurers](world/settlements.md) linger at shops, the inn and the square. [Resident warmup](artwork/characters.md) skips unused generic face sheets.

In separate three-minute simulated phone Chromium comparisons at (985, 2112), the mean count of moving people within 24 tiles fell from 2.24 to 1.41 at dawn and from 5.44 to 4.24 at noon. Across two pairs of R runs, near 275–279 tiles, the mean estimated cost of repeated sheet admissions fell from 112.8 to 48.3 MiB. Whole-run FPS changed from 13.4 to 12.8 and 14.3 to 15.7. These trials cannot establish actual memory use, heat or [installed iPhone stability](OPEN_ISSUES.md#installed-iphone-field-motion).

The [first candidate](https://github.com/caseyschindler123/Brasswake/actions/runs/52692282052) could not place the WebKit test actor on a clear crossing. The [revised setup](BROWSER_DEVELOPMENT.md#field-motion) checks up to seven rows on either side while keeping the same junction and movement assertions. A forced obstruction passed at row 2035. Local checks passed 668 cases. [Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52698286797) and [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52704117321) passed on their first attempts for the revised source, including all 27 hosted journeys. The public receipt and HTML matched. A public WebKit R trial completed 120 seconds and 283 tiles with zero reported stalls.

- HTML SHA-256 `56a10cc7b3c51b05bf7b65d1ed784ce0b491a7f8784e10adf7a6cbde02b4e508`
- Archive SHA-256 `0ed7ebaf5cea7ef234fa140e5c2cc8497583084b4e5900e34ee863a4ebb05f20`

## Tallyport wall visibility and room depth

On 2026-12-30 UTC [PR #115](https://github.com/caseyschindler123/Brasswake/pull/115) shipped `ef1a1e96c8c1afc9657ad3408308bdb215fd1adf` as `dc5f472c`. [Street openings](world/settlements.md#tallyport-street-views) use one surface until someone crosses them. The renderer checks visible openings before preparing resident artwork and skips distant wall strips beyond the sign and reveal margin.

[Examination](https://github.com/caseyschindler123/Brasswake/actions/runs/52676045533) passed on its first attempt. Local checks covered 658 cases, three movement profiles, town trading and a training hall crossing in Chromium and WebKit. The wall-only comparison matched both canvas layers in 2,704 synthetic cases per engine. At (984, 2111) on a simulated phone at 115%, window storage dropped from 271,768 to 65,564 bytes. Mean draw time in a stationary WebKit test fell from 39.65 to 34.97 ms. Short mixed walks improved and directional walks slowed. Across two paired two-minute R walks per engine, mean FPS moved from 23.45 to 22.8 in Chromium and 7.5 to 7.25 in WebKit. A separate local probe timed out waiting for tile 340. Only one of the eight timed walks reached it. Sustained gains, heat and [Home Screen stability](OPEN_ISSUES.md#home-screen-restart-and-frozen-field) remain unverified on iPhone.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52681543515) passed all 27 hosted journeys. Both phone profiles passed on the first attempt. Desktop sandbox startup received HTTP 503 for the SQL script. After verifying the live identity and byte equality of the recovered asset, only the desktop hosted job was rerun. The public receipt and HTML matched the reviewed package. A new WebKit session selected R on the public site and confirmed movement and saved test results after stopping.

- HTML SHA-256 `7d3588d8ec64aa4b613a1a14950e3ebac62060e380c2c4b43c24e3ce941d414f`
- Archive SHA-256 `25e9363976c6ae7265dcb3df4e7633385ee8b1ee8af43e69340752d4880a2f7f`

## Tallyport room previews and phone comparisons

On 2026-12-30 UTC [PR #112](https://github.com/caseyschindler123/Brasswake/pull/112) shipped `4e3a251e984be3b77ef2bf453fc0c3ab187366fd` as `65947a40`. [Street views](world/settlements.md#tallyport-street-views) prepare cropped room details and keep full room layers for entry. The [interior comparison](systems/menus.md#compare-interiors) runs five walks in alternating order across successive tests. The optional report includes the last interval and repeated character image work.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52662840438) passed 196 browser journeys on the first attempt. Local checks passed 655 developer cases, both orders of all five walks, recovery after simulated renderer loss and entry to the Harbour Training Hall in Chromium and WebKit. At 115% zoom, simulated phone median FPS changed from 45.27 to 43.87 across mixed walks and stayed at 49.93 on directional walks. At 123%, the two full Chromium town comparisons averaged 2,360 recorded building builds with earlier settings and 322 with current settings. These counts omit transient drawing work. The [iPhone restart](OPEN_ISSUES.md#home-screen-restart-and-frozen-field) still needs device testing.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52668746458) passed 27 hosted journeys on the first attempt. Receipt timeouts occurred before promotion. Main and the queue were checked before a single dispatch. The public files matched the tested package. A fresh hosted WebKit session opened the roster, verified all 20 choices, started a comparison and stopped after movement with its results intact.

- HTML SHA-256 `f3883d5ed1eefa7053dd75d0244a3ed16f7224a6725c53287da27711951ae643`
- Archive SHA-256 `68547d596b46b11eda157823836c849cd2b5a5c7073e9b6e88d9f7de49985d60`

## Repeatable phone crash and performance tests

On 2026-12-29 UTC [PR #101](https://github.com/caseyschindler123/Brasswake/pull/101) shipped `0deaed0fe89fa281ea0ceddc5c6e12ffbb7d23f5` as `31b74fc0`. [Crash testing](systems/menus.md#crash-testing) runs the seven Tallyport comparisons, eight performance cases or one selected test in isolated Practice sessions. Each interrupted sequence waits for confirmation. The local report and optional public GitHub draft contain synthetic test data. The [iPhone restart](OPEN_ISSUES.md#home-screen-restart-and-frozen-field) remains under investigation.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52624070100) passed 196 browser journeys on the first attempt, including the new roster, movement and save-isolation check in all three profiles. Local checks covered 646 cases, all eight timed benchmarks, comparison switches and paired 115% field movement. Simulated phone median FPS was 46.52 before and 46.62 after on the standard routes, 51.43 before and 50.48 after on directional routes. These runs cannot measure iOS process memory or establish the cause of a restart.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52629822296) passed 27 hosted journeys on the first attempt. The merged PR receipt arrived after the initial main update. The coordinator confirmed the exact merge before dispatching once. A public WebKit check opened all 15 test choices from the roster. The reviewed package and public files matched.

- HTML SHA-256 `53b0c51feca2cd85bad2e3c7d11391edf0ead7b2ec31c7d61a980fff1d2b6e04`
- Archive SHA-256 `743be9488595f86ede10948167c9228cee51e8a9330ed58fa8b58da356da3fe1`

## Phone launch and field recovery

On 2026-12-29 UTC [PR #99](https://github.com/caseyschindler123/Brasswake/pull/99) shipped `88471a6d25e092e1756aaf9fa7612a92dbb88f9c` as `8929f286`. The active worker checks online game bytes before startup and keeps verified offline installs available. [Update history](systems/saves.md) reads versions 1 and 2 and writes version 2 to protect the account from a newly started older client. Preserve this reader during rollback. Account version 10 and era 1 are unchanged.

The [field](01_ARCHITECTURE.md#local-crash-report) limits cold image requests, protects character drawing after equipment failures and discards stale frame callbacks. The existing Resume cover handles repeated stalls. The recorder keeps older samples and adds image pressure and recovery counters. Local WebKit recovered after two lost callbacks and rotation with an equipped weapon. The [Home Screen restart](OPEN_ISSUES.md#home-screen-restart-and-frozen-field) still needs physical iPhone confirmation. The initial white-screen cause remains unknown.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52593857280) passed 631 checks and 193 journeys on the first attempt, including warrant settlement sound in WebKit. Local Windows WebKit lacked Web Audio and timed out waiting for that sound. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52601270119) verified 27 hosted journeys. Desktop new arrival initially received HTTP 503 for `art/roofs/tallyport.webp`. Three subsequent requests matched the manifest and source. Only the affected desktop job ran again against the same release.

- HTML SHA-256 `2498c99a33e2f212821c99a4858c9af3322f82650a10e45bddb129f58e22e522`
- Archive SHA-256 `a74691af3e5d9cd529c5c311acf687d510dc7ba361e9f1f0b1c1859b32b88427`

## Local crash reports

On 2026-12-29 UTC [PR #97](https://github.com/caseyschindler123/Brasswake/pull/97) shipped `90f846036bc45c92c88bfb5719fa91de74739eca`. [Copy crash report](systems/menus.md#crash-reports) is available in Offline play at character selection, to the right of How it works, and under Diagnostics in Settings. Online play needs no download. The [recorder](01_ARCHITECTURE.md#local-crash-report) keeps observations from up to six launches locally. This release leaves crash recovery unchanged. Physical iPhone Home Screen behavior still needs verification.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52569954665) passed 614 checks and 193 journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52577862919) verified 27 hosted journeys across desktop Chromium and emulated phone Chromium and WebKit. The first desktop run reported a failed network request for `leather-m1.webp` during world-slot-resume. Three direct requests matched the published manifest and source bytes. Only the affected desktop job was rerun. It passed against the same release. The cause of the dropped request remains unknown.

- HTML SHA-256 `8f8c907cf4239e108dbbc69f270c85f026a0606fa3855c9364420e07d16302a1`
- Archive SHA-256 `9e204380c5db5c2de49aef7e3e0f7e651d7ace3281e47559048e409de9f5affe`

## Field equipment and actions

On 2026-12-29 UTC [PR #94](https://github.com/caseyschindler123/Brasswake/pull/94) shipped `6b696b601ed6630a403bddd50fcd07f18f99a561`. The planned [field movement](character-assets/field-movement.md) changes for travel gear, guard, attacks and two-handed casting are live. The package replaced 209 older character files with 60 pairs of action pages and registrations, retaining the source art. It is 1,568,380 bytes smaller than PR #92.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52538518692) passed 611 checks and 193 gameplay journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52545940942) passed 27 hosted journeys across desktop Chromium and emulated phone Chromium and WebKit. Three earlier reviews stopped on WebKit. Some scripted exits interrupted outfit loading. A resource node also obstructed a camera test. The [browser guide](BROWSER_DEVELOPMENT.md) records the added readiness and crossing checks.

In 224 local Chromium walks using the same game files at 115% against PR #88, pooled FPS increased from 47.55 to 53.04 on desktop and from 45.80 to 48.72 on emulated phone. The 95th percentile frame interval stayed within 0.1 ms of 33.4 ms. Frames over 100 ms fell from seven to one and five to two respectively. This comparison covers all three game releases. A newly equipped actor may need time for its first pose. Occlusion in crowds and physical iPhone performance still warrant review.

- HTML SHA-256 `74fc9bb90ddb62b7ea65f983688cca1bfaa8ab1822f55c379a2a6c213d9a1a20`
- Archive SHA-256 `e38a576bfa0873a846aa3c89f56bcc6fa7e5a89204ab1e0d620fc4a2ee590cba`

## Regional mountain faces and foothills

On 2026-12-29 UTC [PR #92](https://github.com/caseyschindler123/Brasswake/pull/92) shipped `6f13404e45f1c6ee32cfc4382ee62269b2620d67`. The [regional relief](MOUNTAINS_AND_CAVES.md) follows existing world contacts in all eight regions. Survey checks found no bridge or road hits or gaps across 4,903 surfaces.

The [original review](https://github.com/caseyschindler123/Brasswake/actions/runs/52503630028) passed, but direct drawing slowed field travel by 39–47%, so that version was never published. The [repaired review](https://github.com/caseyschindler123/Brasswake/actions/runs/52508950100) passed 584 checks and 193 gameplay journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52514720391) passed all 27 hosted journeys on desktop Chromium and emulated phone Chromium and WebKit.

Across 192 paired local Chromium walks against PR #90, reusing nearby surfaces brought desktop FPS from 51.56 to 55.08 and simulated phone FPS from 55.53 to 55.34. Phone FPS on the first route was 11.6% lower, with a 2.1% difference in a separate warm test. The extra mountain surfaces reached 4.22 MiB in the WebKit sample and cleared in open ground. Long slopes can repeat stone details. Physical iPhone performance remains unverified.

- HTML SHA-256 `41ee5133142446cdc70f9e2a7003850600c2d2dea37a59f2a8e65622e68043cc`
- Archive SHA-256 `2867ebee3bd2768121e862a12d3f27a91db5e9d80ed71bd8d1c8bafb3c3c0072`

## Stable field movement and terrain

On 2026-12-29 UTC [PR #90](https://github.com/caseyschindler123/Brasswake/pull/90) shipped `a0ee5d39fc5241f65eb5d94abdc0cb446f59236e`. The planned 29 December changes in [architecture](01_ARCHITECTURE.md) and [field rendering](artwork/field.md) are live. The field shares camera placement across terrain, scenery, people and interactive labels. Projected terrain is reused during travel. Minimum zoom stays at 115%.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52493513892) passed 580 checks and 193 gameplay journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52499475824) passed 27 hosted journeys across desktop Chromium and emulated phone Chromium and WebKit. The review and publication each ran once. During the first hosted WebKit arrival, the server returned HTTP 503 for one weapon image. It then returned HTTP 200 with the exact manifest bytes. Only that hosted WebKit job ran again. The public HTML and all profiles matched the tested package.

Across 288 local Chromium walks against the previous SQL release at 115%, pooled desktop FPS rose from 36.3 to 41.2 and simulated phone FPS from 34.5 to 38.3. The 95th percentile frame time fell from 50 to 33.4 ms on both. Frames over 100 ms rose from 9 to 12 on desktop and fell from 13 to 5 on phone. Physical iPhone motion and a supplemental high-density WebKit reload timeout remain [open checks](OPEN_ISSUES.md).

- HTML SHA-256 `d4ab7431b8d4e4d3f0643462b362c6a1547aef4145d48db91e8742e33e7d96cc`
- Archive SHA-256 `e2ed560390f454aaeb991ee77149e6224185c2f848682f721627317c198c8239`

## SQL questions, keyboard and retail counters

On 2026-12-29 UTC [PR #88](https://github.com/caseyschindler123/Brasswake/pull/88) shipped `69174c6643a27dcb9e4fb1fdc02b58da4894365a`. [SQL questions](systems/sql-mastery.md) give the business request directly. Poker keeps the opponent and attempt limit in the header. The [keyboard switch](systems/menus.md#query-workspace) requests focus during the tap. [Retail counters](guides/menus.md) share the Stallkeeper’s Buy, Sell and Services sections where available.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52485014804) passed 190 journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52491377419) passed 27 hosted checks across desktop Chromium and emulated phone Chromium and WebKit. Both passed on the first attempt. Public HTML and the package matched local verification. Local play also covered all eight monastery assignments, draft recovery, equipment inspection and multi-unit receipts. Touch tests verified focus and typing. No physical iPhone was available to check the on-screen keyboard.

- HTML SHA-256 `95f28d12e8dd06c7805114cb35f0e3468fcdaf8b0b35e649eb82d4a98b273030`
- Archive SHA-256 `da88c9d21c31e7c8e0fa38249390542d8a9e4aa86ff1ed017f61e51f2bbabb4e`

## Poker read feedback, folds and sound

On 2026-12-29 UTC [PR #86](https://github.com/caseyschindler123/Brasswake/pull/86) shipped `e96681159425e5fe5169006be84d182a4f0596e6`. [Poker](systems/card-room.md) clears folded cards from the felt and keeps them in hand history. A missed SQL Read shows a solution and **Explain** compares the queries. Checks use a soft tap and wagers share one short [clay stack](systems/audio.md).

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52476945873) passed 190 gameplay checks. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52482574557) published the verified archive once. Local checks covered Explain by touch, folding, the next deal and Attack feedback. The first hosted run passed poker on all profiles. HTTP 503 errors interrupted new arrivals on a desert image and a hoof sound. Both assets matched the source afterward. Only the affected Chromium jobs ran again. All 27 hosted checks passed across desktop Chromium and emulated phone Chromium and WebKit. Public HTML matched the local build. No physical phone was tested.

- HTML SHA-256 `8888c81048178d17d66b2c4b19d8766844fd7a6fa0ce0cacd4beb434b0d3c39d`
- Archive SHA-256 `29c686d05309906bbc1230e53469202ab6ccf528c06101ab30e52d210ae201e7`

## Clearer poker wager labels

On 2026-12-29 UTC [PR #84](https://github.com/caseyschindler123/Brasswake/pull/84) shipped `d9bdf602ec256e880680346ea6d6a748eb8a2131`. The gold [poker](systems/card-room.md) Bet and Raise button uses dark text without a shadow. Fold and Call retain their previous styling.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52467946077) passed 190 gameplay checks. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52473538325) published the verified archive once. The first hosted run passed poker on all profiles. Desktop lost a clothing image request during arrival. Phone Chromium received HTTP 503 for a farm asset. Both files then matched the source hashes. Only the two affected hosted jobs ran again. All 27 hosted checks passed across desktop Chromium and emulated phone Chromium and WebKit. Public HTML matched the local build. No physical phone was tested.

- HTML SHA-256 `9d06d4dfa3d4b4e574877f18f3bb9e22ee6519e79e7c2db73c7af8fb11c6e6fe`
- Archive SHA-256 `18ae6a0f3f6fbfa5858d7d10c9aa7c2ec107ce9996ce688d9c9893705336f44c`

## Dealer position and poker reads

On 2026-12-29 UTC [PR #82](https://github.com/caseyschindler123/Brasswake/pull/82) shipped `acbfaafd627f9ccd0251bdebd278e142d9058f46`. [Poker](systems/card-room.md) shows a large white dealer button on the felt. Opponent profiles show SQL Read with the required [Circle](systems/sql-mastery.md). A submission or automatic read uses the only read available for the hand, including after a Capital Open save and resume.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52459320448) passed 190 gameplay checks. Local tests covered all six dealer positions at 13 table sizes, a saved query draft, a resumed flop after a spent read and a fresh read on the next deal. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52463477641) published the reviewed archive once. All 27 hosted checks passed across desktop Chromium and emulated phone Chromium and WebKit. Public HTML matched the local build. Testing used synthetic accounts and no physical phones.

- HTML SHA-256 `1eb6a5e82c4162c5184456d5b8f8f5cb56ae4bb66251b516c16bada0b5ca5002`
- Archive SHA-256 `53b8e13f608655dc877f809ac7dc6e09f742dfc564553657cf9bf79ee5522ca7`

## Combat recovery, sound startup and camera movement

On 2026-12-29 UTC [PR #80](https://github.com/caseyschindler123/Brasswake/pull/80) shipped `b7372d210747cb45193d5dc6fd6e31501a52ddfc`. The [field](01_ARCHITECTURE.md) checks its first draw and can recover a lost backdrop without replaying a combat action or clearing an open SQL draft. [Sound](systems/audio.md) retries missing recordings and failed playback under the loading screen. [Camera movement](artwork/field.md) keeps the player, shadow and reveal aligned. Small screens retain less terrain outside the view.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52448925905) passed 190 gameplay journeys. Local checks included 556 automated tests and 24 simulated display interruptions on the reviewed build. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52454658357) published the package once. All 27 hosted journeys passed across desktop Chromium and emulated phone Chromium and WebKit. Desktop Chromium initially reported a failed clothing image request during reload. The served image matched the package and decoded on load and reload. Only the failed desktop job ran again. The [physical iOS interruption](OPEN_ISSUES.md#installed-ios-battle-interruption) remains unconfirmed. Tests used synthetic accounts and did not verify physical speaker output.

- HTML SHA-256 `9d3f05a508c41dedfff6dd470aac4fb238de58e8c02ae1334b67d3a398ccdaa5`
- Archive SHA-256 `933a141b6cb25b6ef53ccbdd2927ee0f47e2a7c75b21079754eb559b60eba13c`

## Poker pacing and automatic deals

On 2026-12-29 UTC [PR #78](https://github.com/caseyschindler123/Brasswake/pull/78) shipped `9fe109bb4f312c985fd5554caaad4b9a0c97e344`. [Poker](systems/card-room.md) keeps the seats in place and shows the final call before collecting wagers. Auto Deal holds exposed cards for three seconds or deals as the uncontested pot reaches the winner. Players can advance early or turn Auto Deal off. Low-stakes opponents have individual starting hands and call more often. [Effects](systems/audio.md) use a small stack for wagers and a light knock for checks.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52442206891) passed 187 gameplay journeys. Local checks covered a saved Capital Open hand, a second playable hand through both deal controls, history during a showdown and one tap per check. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52446573349) published the reviewed archive once. All 27 hosted journeys passed on desktop Chromium and emulated phone Chromium and WebKit. The public HTML matched the local build. Tests used synthetic accounts and browser audio checks. No physical phone or listening panel was involved.

- HTML SHA-256 `28b09aba6349f9fd919621d93daa38f8c9a05de8debce7a81459e87ed3bed514`
- Archive SHA-256 `c077d51c7951ce35161c11e36822364940d32e1ffe3bb033caaf1e7cad82bc19`

## SQL practice credit and combat guidance

On 2026-12-29 UTC [PR #76](https://github.com/caseyschindler123/Brasswake/pull/76) shipped `8e532d9ecf739723e9062c0f25f7768833511a8b`. The [Ledger](systems/sql-mastery.md) separates learner attempts from household work rates. An isolated LIMIT mistake leaves WHERE evidence intact. [Monasteries](story/dojos.md) distinguish bout scoring from mastery and recommend practice from the same evidence as the Ledger. [Combat](systems/combat.md) describes placement profiles and shared offensive allowances. Mana Siphon reports the mana restored to the player.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52430641994) passed 187 gameplay journeys. Local checks reproduced the former 100% work display before transfer, verified the 80% cap and confirmed 100% after passing. A new learner started with separate practice gaps. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52436789746) published the reviewed archive once. All 27 hosted journeys passed across desktop Chromium and emulated phone Chromium and WebKit. The public HTML matched the local package. No physical phone or learner retention study was included.

- HTML SHA-256 `fa47290ce232d6e3a0fa295f5ba4c3130fb478529041844676f3369c40b7fa95`
- Archive SHA-256 `61286dc1593038e5d99fc5821b3a9b36ae34019290473f322912909cd024204c`

## Hold’em regulars, table reads and Fast Play

On 2026-12-29 UTC [PR #74](https://github.com/caseyschindler123/Brasswake/pull/74) shipped `b5dc11240897f81bf93453c6ca3124844de1a389`. The [card rooms](systems/card-room.md) now seat regulars and visitors by local hour. Opponents vary in skill, temperament and pace. Players can watch after folding, switch Fast Play on or off, keep private notes and read one opponent’s apparent confidence per street. The table shows denomination stacks and plays chip sounds from actual transfers.

The [candidate review](https://github.com/caseyschindler123/Brasswake/actions/runs/52419279367) passed 187 journeys. Local checks covered all 24 ground-floor dealers, interrupted cash recovery and a resumed Capital Open hand. Replaying a fold at normal speed, in Fast Play and with mid-hand changes produced the same actions and settlement. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52424840653) published the reviewed archive once. All 27 hosted journeys passed on desktop Chromium and emulated phone Chromium and WebKit. The public HTML and three chip recordings matched the tested files. No physical handset or long-term economy study was included.

- HTML SHA-256 `ba04b2858834b5e850e79cac28f6f07965e6d90d626d05432ab514ead7ac30bc`
- Archive SHA-256 `3846b9afb14d99b40490fa7c17060fbc31ffb70d5eec5e8e85a03b3088862771`

## Northline SQL and combat allowances

On 2026-12-28 UTC [PR #72](https://github.com/caseyschindler123/Brasswake/pull/72) shipped `d3dc5e05ec80081747720700ae05cde9602e1436`. The [SQL course](systems/sql-mastery.md) uses synthetic Business Central reporting data. The [monasteries](story/dojos.md) and Ledger teach the same skills. Personal checks track independent work and [ordinary combat](systems/combat.md#choosing-an-action) counts offensive actions by enemy Circle.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52400917270) exposed an incorrect row count after creating a sandbox table from a query. The repaired [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52406875760) passed 184 gameplay journeys and verified the archive. After confirming the merged revision and original public receipt, [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52412689259) published that archive once. All 24 hosted journeys passed on desktop Chromium and emulated phone Chromium and WebKit. No physical handset or human retention study was included.

- HTML SHA-256 `149f648c4d0d97796ee66e85bfe49789d9217d5482a6dd55f2603a0b628ee904`
- Archive SHA-256 `9a16cef8cf7021ca5fc61da7988df3ebef22a65f5adc5b987cfc59bb1bfd1df4`

## Sound effects budget

On 2026-12-28 UTC [PR #70](https://github.com/caseyschindler123/Brasswake/pull/70) shipped `99871cdc449e65ba737c61c41f5895cd400f6b61`. The [effects budget](systems/audio.md#effects-budget) rose from 5 to 10 MiB for each of the source and published inventories. The package contains 5,223,954 bytes of effects including field recordings and credits. Audio files, playback and game controls stayed the same.

[Review 52392980714](https://github.com/caseyschindler123/Brasswake/actions/runs/52392980714) passed 181 journeys on the first attempt. Two public receipt checks timed out before promotion. After verifying the baseline, [delivery 52398248440](https://github.com/caseyschindler123/Brasswake/actions/runs/52398248440) published the archive once and passed all 24 hosted journeys on desktop Chromium and emulated phone Chromium and WebKit. No physical handset was tested.

- HTML SHA-256 `7e0508e0194052c63e57cc51cbcf7379b10946133cb5e6e4edc025002157a175`
- Archive SHA-256 `2070ca7c83a923f273bbff7d6e78d067a7c1be145e64f6f88fc7ba8b5a0aa264`

## Fitted halls, stairs and entrances

On 2026-12-28 UTC [PR #68](https://github.com/caseyschindler123/Brasswake/pull/68) shipped `71fcadda31941fc3eabd9268ed1e197ca74437a3`. The [Harbour Exchange and monastery](TOWN_DESIGN.md#harbour-room-plans) use fitted work areas and clear landings. The [regional rooms](world/settlements.md) keep paths to attendants and stairs. Stair cutaways now follow the climber’s feet. Lowered walls retain twice their former height. [Door and stair guides](systems/menus.md) mark passages and can be switched off.

[Review 52367375719](https://github.com/caseyschindler123/Brasswake/actions/runs/52367375719) passed 181 journeys on the first attempt for this revision. An earlier candidate stopped when the shopping check reloaded during the coin sound download. A delayed response reproduced the cancellation. The check now waits for the pending effect before reloading and verifying the receipt. [Delivery 52374224259](https://github.com/caseyschindler123/Brasswake/actions/runs/52374224259) published the reviewed archive once. All 24 hosted journeys passed.

- HTML SHA-256 `7e0508e0194052c63e57cc51cbcf7379b10946133cb5e6e4edc025002157a175`
- Archive SHA-256 `46b3966cfad79859fd116d4043b7916d0b5139b944802513cda617b6ed08dafd`

The survey covered 261 lots, 303 floors, 265 connected exterior approaches and 135 world routes. Desktop Chromium and emulated phone Chromium and WebKit used synthetic characters. No physical handset was tested. At the Blotted Page, an overlapping nameplate can receive a tap. The exposed upper steps and joystick both worked.

## Sound readiness and field recovery

On 2026-12-28 UTC [PR #66](https://github.com/caseyschindler123/Brasswake/pull/66) delivered [1602eaed](https://github.com/caseyschindler123/Brasswake/commit/1602eaed760814cdc36dd6ee10b05d6fce5fb630) over `16f819ad`. The loading screen checks the first draw and [enabled destination sound](systems/audio.md#entering-play). It offers activation, retry or temporary silence when needed. A failed field frame gets a redraw without replaying movement. Repeated faults offer Resume. [Local diagnostics](01_ARCHITECTURE.md) stay separate from saves.

[Review 52345569209](https://github.com/caseyschindler123/Brasswake/actions/runs/52345569209) passed all 181 journeys on the first attempt. Desktop Chromium and emulated phone Chromium and WebKit all reported Tallyport music playing when the cover closed. [Delivery 52350619891](https://github.com/caseyschindler123/Brasswake/actions/runs/52350619891) published the verified archive once. All 24 hosted journeys passed after one desktop-only replay. The restore check had canceled a pending SQL download during its deliberate reload. Delaying the same file locally reproduced the cancellation while the restored identity checks passed. The served script matched the package.

- HTML SHA-256 `1a14c18ba183d58f400ba2244806ebcd3275c015b08bb142c2f13ae6c2bb71be`
- Archive SHA-256 `b3e909c57614389d0256b0be533f9dca305a799e0ae0374f63aa7993d4bf6e35`

Synthetic Tallyport walks with sound enabled and disabled in Chromium showed similar character image peaks before eviction. Cache estimates exclude process overhead. No physical iPhone or iPad was available to confirm the cause of the reported full-page blank screen.

## Quieter markets and passing breezes

On 2026-12-28 UTC [PR #64](https://github.com/caseyschindler123/Brasswake/pull/64) delivered [16f819ad](https://github.com/caseyschindler123/Brasswake/commit/16f819ada8dcaa862665f3f925fd94f9662c155d) over `1cb2b182`. The [market murmur](systems/audio.md#local-cues) now plays ten seconds before repeating and starts at a different point on each approach. At equal crowd density it measures about 11 dB quieter. [Tree rustles](systems/audio.md#birds-and-weather) come in short swells with quiet gaps. High winds can still sustain them.

[Review 52332087932](https://github.com/caseyschindler123/Brasswake/actions/runs/52332087932) passed all 178 journeys on the first attempt. [Delivery 52337635487](https://github.com/caseyschindler123/Brasswake/actions/runs/52337635487) published that archive once. All 24 hosted journeys passed across desktop Chromium and emulated phone Chromium and WebKit. Desktop first encountered HTTP 503 responses for a door sound and a failed clothing image request. Both files matched the tested package when checked directly. Only the desktop hosted job ran again.

- HTML SHA-256 `d24a148d4ad57dc50352169dc211dce8cd6e74aa9e625eaf9587408cde6f13a3`
- Archive SHA-256 `7c320fb23da91b898499a2c0331361d807089dd3ea5e420462526027d68df5d1`

The public homepage, index, runtime, market recording and offline manifest matched the reviewed build. Mixer checks measured gain and timing. Listening on physical devices remains unverified.

## Fitted shops and walk-in buildings

On 2026-12-28 UTC [PR #62](https://github.com/caseyschindler123/Brasswake/pull/62) delivered [1cb2b182](https://github.com/caseyschindler123/Brasswake/commit/1cb2b18233ab490657d730b48bc51e702bafef1c) over `783bf0aa`. The [Harbour Workshop and Provisioners](TOWN_DESIGN.md#harbour-trade-approaches) and six regional workshops gained floor space. [Fitted interiors](world/settlements.md#fitted-interiors) give sellers and customers room on opposite sides of the counter. The near walls lower on entry. [Older saves](systems/saves.md#map-migration) recover affected positions at the public entrance once.

[Review 52270958716](https://github.com/caseyschindler123/Brasswake/actions/runs/52270958716) passed 178 journeys on the first attempt. [Delivery 52277096728](https://github.com/caseyschindler123/Brasswake/actions/runs/52277096728) published the tested archive once and passed all 24 hosted journeys across desktop Chromium and emulated phone Chromium and WebKit. The homepage, index and runtime matched the tested package.

- HTML SHA-256 `87d5c076ef49c5d6af9539af3e3cb1e37d31b2aafad0a3379f066b7d8c0502f7`
- Archive SHA-256 `5a0c8a206eba927f2b6e386f723c46f4e3fd5e1178720ceb2d846b744a5d054e`

The floor survey covered 261 lots and 303 levels. All 265 door approaches were reachable. Four existing exterior sightline warnings remain. A separate public check with a synthetic character confirmed the Blacksmith map pin, Tamsin’s gift and one pair of gloves after reloading. Physical phones were untested.

## Field performance, character depth and camera zoom

On 2026-12-28 UTC [PR #60](https://github.com/caseyschindler123/Brasswake/pull/60) delivered [783bf0aa](https://github.com/caseyschindler123/Brasswake/commit/783bf0aa9b796908209c039ff8bcd744755fb023) over `8eedbb07`. [Partial fades](artwork/field.md#motion-and-labels) cover players and bystanders at the correct depth while preserving 108-pixel character detail. The [world camera](systems/menus.md) starts at 115% and stays between 115% and 200%. The game skips offscreen drawing, shares combat and character work, spreads distant route searches and overlaps regional art preparation with entry.

[Review 52255041724](https://github.com/caseyschindler123/Brasswake/actions/runs/52255041724) passed on the first attempt. [Delivery 52260584261](https://github.com/caseyschindler123/Brasswake/actions/runs/52260584261) published the tested archive once and passed all 24 hosted journeys across desktop Chromium and emulated phone Chromium and WebKit. The homepage and index matched the public receipt.

- HTML SHA-256 `2d6d67b32fbd7fbbc5b09d97bef4fd91c8163c36101604d55bacb097a56a1d4f`
- Archive SHA-256 `fed7eda05397508cc9f87c666cf435a5593655c028f4433cfc74022f2bebf5e0`

In [local comparisons](BROWSER_DEVELOPMENT.md#field-timing) of the old and new defaults before the night-light merge, median walking FPS rose from 21.9 to 27.6 on desktop and from 26.0 to 28.1 in a 390×720 Chromium profile at DPR 3. A second set on that phone profile measured 34.3 to 37.4 FPS. Each median used three short trials with synthetic characters. Cold entry varied and was slower on the phone profile in both sets. Physical phone performance, battery use and sustained frame rates remain unmeasured.

## Steady light around the player

On 2026-12-28 UTC [PR #58](https://github.com/caseyschindler123/Brasswake/pull/58) delivered [8eedbb07](https://github.com/caseyschindler123/Brasswake/commit/8eedbb07588248b36d25f35b7a4378a062cdc6d1) over `36296967`. The [player’s night light](artwork/field.md#outdoor-sunlight) follows the character without the rounding used to align scenery. Its brightness and radius stay the same. Lamps and fires still follow the terrain grid.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52247276758) passed 435 rule checks, 19 fault controls and 178 browser journeys. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52253336873) published the tested archive and passed all 24 hosted journeys. The receipt, homepage and index matched. Local straight runs in desktop Chromium and 390×720 WebKit showed no movement in the light mask while the ground scrolled. These checks used synthetic characters and browser profiles. Physical phones and overall scrolling smoothness remain unmeasured.

- Reviewed archive SHA-256 `f9c6633868e8265ef95b2a4ab1b99160a396ac68215e44902ddb6db52cd7f94d`
- Served HTML SHA-256 `c3f6e3db2cbcadb870ecae189f6e339cbacec2b3bcc0cc1ca0ad779920ba4658`

## Character detail, item inspection and tournaments

On 2026-12-28 UTC [PR #56](https://github.com/caseyschindler123/Brasswake/pull/56) delivered [36296967](https://github.com/caseyschindler123/Brasswake/commit/36296967ab716a33336fa0423016a470b53132c8) over `55daa283`. [People](artwork/characters.md) use a 108-pixel gameplay reference at every zoom and fitted source detail in scripted scenes. The [field](artwork/field.md) keeps its terrain density and foreground cover. The [Bag](systems/inventory.md) stays visible while inspecting an item. [Audio](systems/audio.md) waits for enabled destination sounds during loading and uses sand on shingle. The [competition](story/dojos.md) distinguishes regional tournaments from the Grand Tournament.

[Review 52239319571](https://github.com/caseyschindler123/Brasswake/actions/runs/52239319571) passed on the first attempt. [Delivery 52244275199](https://github.com/caseyschindler123/Brasswake/actions/runs/52244275199) published that archive once. All 24 hosted checks passed across desktop Chromium and emulated phone Chromium and WebKit. The public receipt, homepage and index matched HTML SHA-256 `317e4dab97110b38c3473639b16d7c14c2d127cce95967b534343caef7a65763`. Local market timing showed a measurable frame cost, largest in emulated phone Chromium. Checks used synthetic characters and browser profiles. Local WebKit exercised the unavailable audio fallback. Physical phone performance, battery use and device speaker output remain unmeasured.

## Regional habitats, weather and birds

On 2026-12-28 UTC [PR #54](https://github.com/caseyschindler123/Brasswake/pull/54) delivered [55daa283](https://github.com/caseyschindler123/Brasswake/commit/55daa28383f44db6da8033a0687a4d1689ce70bd) over `429b16c4`. The [habitat survey](MOUNTAINS_AND_CAVES.md#habitat-survey) follows the northern uplands, Haverly’s dry basin and Cinderwick’s basalt. [Seasonal plants](03_ART_STYLE.md#static-seasonal-vegetation) reuse existing paintings. All 14 monster camps keep their entrances. [Roaming animals](world/wilderness.md#following-the-terrain) follow suitable ground while their saved identities stay fixed. [Local weather](world/calendar.md#regional-weather) drives forecasts, farm plots and snow cover. [Field sounds](systems/audio.md) include 76 cleaned recordings of 27 bird species with seasonal timing, rests and occasional replies.

The [complete review](https://github.com/caseyschindler123/Brasswake/actions/runs/52227904215) passed on the first attempt for this source. Desktop Chromium ran 60 journeys and the two phone profiles ran 59 each. Earlier candidates exposed two [test setup issues](BROWSER_DEVELOPMENT.md#limits-of-prepared-journeys). The pursuit check now surveys the escape diagonal. The level-nine protection check verifies the legacy demand at save time and on reload. Both retained the original player actions and time limits.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52232859670) published the reviewed archive once and passed 24 hosted checks. The public receipt, homepage and index matched. Tests used synthetic saves and browser profiles. Physical phone performance, battery use and playback through device speakers remain unmeasured.

- Reviewed archive SHA-256 `d533e815192250941e868f303679afcd1a8c45ebdc15b03048b02543281a396d`
- Served HTML SHA-256 `6b397a0008fb6377bf4004fc2da0e35de55e45af886093f2c955221fd1a0748b`

## Town shops and Tamsin’s walk ashore

On 2026-12-28 UTC [PR #52](https://github.com/caseyschindler123/Brasswake/pull/52) delivered [429b16c4](https://github.com/caseyschindler123/Brasswake/commit/429b16c4bb636dd25331f893acd6bffdf25e26a1) over `606b8ea9`. [Town shops](world/settlements.md) share picture signs with the Town map. Staff use role labels, with trade counters, tools and displays. [Stock](systems/economy.md#buying-and-selling) includes permanent basics, regional gear and daily offers. Stables keep local horses and host a rotating, faster visitor. The issued weapon stays blessed through death. [Tamsin](story/arrival.md#walking-ashore-with-tamsin) offers an optional walk, a gift and a choice at the Armorer. Her portrait and field appearance changed together. Named portraits are larger.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52195975178) exposed a stale wharf selector, a blocked Guard target and an Innkeeper on a route. The [second](https://github.com/caseyschindler123/Brasswake/actions/runs/52200244311) exposed an unsafe wildlife observation spot. We corrected the Boatman lookup and both obstructions, added clearance to the observation and kept the four-frame check and time limit. Keyboard play also exposed an illegal shortcut at the bridge. Tamsin now checks the player’s crossing rules. A [subsequent review](https://github.com/caseyschindler123/Brasswake/actions/runs/52204493451) passed game tests but timed out fetching the repository for reconciliation.

The [complete review](https://github.com/caseyschindler123/Brasswake/actions/runs/52210338127) passed 408 rule checks and 178 journeys on its first attempt. Phone WebKit and phone Chromium each ran 59 and desktop Chromium ran 60. [One delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52214813362) published the tested archive and passed 24 hosted checks. A network request for an unchanged Tallyport audio file failed after desktop arrival. We confirmed the public release and file metadata and reran only the failed desktop job. All eight desktop checks passed without another publication. The public receipt, root, index and both Tamsin images matched. A local keyboard walk from a prepared pier save reached all ten stops without repositioning. A separate live touch check from a prepared encounter verified the map, the 10 gold gift, a single 8 gold glove purchase through reload and the local and visiting horse offers. These checks used synthetic saves and emulated phone sizes. Physical phone behavior and long-term economy balance remain unmeasured.

- Reviewed archive SHA-256 `a2efe74ef92367fd497ab2e1efbc7bf86c63e708882eeeaab394d656e8536323`
- Served HTML SHA-256 `6f4ddac8fe21c3c1445b761b6f5106f3d5fcd5f40e5147e021fed1a5c28db2d2`

## Ground shadows and seasonal lighting

On 2026-12-27 UTC [PR #50](https://github.com/caseyschindler123/Brasswake/pull/50) delivered [606b8ea9](https://github.com/caseyschindler123/Brasswake/commit/606b8ea9bfd76dfa602ff879a18e62efd1c03555) over `13cb6766`. Actors keep their close ground shadows. Actors and trees no longer cast extra shadows that stretch across the ground. [Outdoor lighting](artwork/field.md#outdoor-sunlight) still changes with time, season and weather.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52184043611) passed 393 rule checks, 30 paired fault checks and 169 browser journeys across phone WebKit (56), phone Chromium (56) and desktop Chromium (57). After GitHub confirmed the merge, [one delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52187267480) published the tested package and passed all 24 hosted checks. The public receipt and served HTML matched. Local checks found matching colors on the same patch of Tallyport grass in morning, noon, afternoon and night captures before and after the change. Phone profiles used emulation. Physical device performance and battery use remain unmeasured.

- Reviewed archive SHA-256 `a0e14f2bebbf1451dff635a4623a4b4a601ee7f50023dbe16d3d0d32c75f23d5`
- Public HTML SHA-256 `e4153fe7f53478ea1e74df98d2fd7e8a6ecfcd13edb42ff7957cb671312c02dc`

## Full-screen SQL and combat boosts

On 2026-12-27 UTC [PR #46](https://github.com/caseyschindler123/Brasswake/pull/46) delivered [13cb6766](https://github.com/caseyschindler123/Brasswake/commit/13cb676600d37188574c2ca429ad83adaca6911b) over `acae65a0`. The shared SQL editor takes the available screen in battle, lessons, fishing, crafting, the Sandbox and other activities. Players can tap values in a question, select Assist gaps and open their device keyboard. The Sandbox restores the draft when reopened. Explanations for combat corrections open on demand.

Ordinary attacks can carry unused charges to another target in the same Circle. A wrong required answer resolves one graded attack and stops repetition. Auto Boost applies at the next sequence and stays with the character. Healing and other support actions retain their own single-use boosts.

The [first candidate](https://github.com/caseyschindler123/Brasswake/actions/runs/52171921878) timed out checking a coastal sound. QA now observes new shorebird playback before another effect can overwrite the sample name. The [revised review](https://github.com/caseyschindler123/Brasswake/actions/runs/52176748501) passed 391 rule checks and all 169 journeys across phone Chromium (56), phone WebKit (56) and desktop Chromium (57). [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52180948629) used that tested archive and passed all 24 hosted checks. Two clothing requests failed on desktop and a click sound request was canceled in WebKit. The public files matched the tracked files and manifest. Only those two hosted jobs ran again. The published package stayed in place.

- Reviewed archive SHA-256 `2dcddc6c3ce36ab109c3ed6eb290fc96e70f766a8daf55cecb6a06db03cba1b5`
- Public HTML SHA-256 `2bd8d6e91d5b6f6ed05462b7cb6b268dba84fa93314dc5ecfb22824b83671356`

Phone layouts, rotation and a reduced keyboard viewport were checked in emulation. Physical iPhone typing and touch behavior remain unverified.

## Town life, expeditions and the watch

On 2026-12-27 UTC [PR #42](https://github.com/caseyschindler123/Brasswake/pull/42) delivered [acae65a0](https://github.com/caseyschindler123/Brasswake/commit/acae65a0d5daab4f2e4d92dacb27dbdeb3af0dd9) over `5ea6f62b`. Town streets fill toward noon and quiet down after dark. Hunters choose suitable ground and leave local prey for players. Thieves must stop to open a backpack and take something. Players can train Snooping and choose the goods to lift. Guards wear masterwork Starsteel equipment and intervene against visible murderers and wanted suspects.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52155949926) passed 356 rule checks, 30 paired controls and 169 browser journeys across phone Chromium (56), phone WebKit (56) and desktop Chromium (57). [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52159816905) passed all 24 hosted checks. Pages returned HTTP 503 for the unchanged Brackwater roof during the [initial WebKit visit](https://github.com/caseyschindler123/Brasswake/actions/runs/52159816905/job/161290472955). After verifying the served image, HTML and release identity, only the failed hosted job ran again. The published package stayed in place.

- Reviewed archive SHA-256 `8d315f352d8c90734aede453c5c7b4214a32dedf98fbe75b056338eb61128797`
- Public HTML SHA-256 `fff9f57fe38a4d8975e2796bb4b8e48165a93f86016122fbd08cfd8fe06dcf12`

## Almanac, field visibility and installed updates

Verified December 27, 2026 UTC. [PR #38](https://github.com/caseyschindler123/Brasswake/pull/38) delivered [5ea6f62b](https://github.com/caseyschindler123/Brasswake/commit/5ea6f62b6a99ae556d51d7060b566e890708fc33) over `66a0882f`. The hour and season share the existing bar and open the Almanac. The current task leads, the region fades and low rails remain visible. Sound starts in the background. Bag Back accepts small movements inside its boundary. Installed games can prepare verified updates for a later launch. Release checks protect the existing journey inventory.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52117725290) caught two canceled audio requests during tab takeover. The [repaired review](https://github.com/caseyschindler123/Brasswake/actions/runs/52121326400) passed 325 rule tests, 30 paired controls and 166 browser journeys across phone WebKit (55), phone Chromium (55) and desktop Chromium (56). The release command stopped before dispatch while the merge status updated. After confirming the exact merge, unchanged public baseline and no delivery, [one delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52125558095) published the reviewed archive. All 24 hosted journeys passed. Public identity, HTML, manifest, worker and runtime matched. Phone profiles used emulation. Older offline installations may need another connected launch to prepare the update.

- Reviewed archive SHA-256 `8d53c1850697875a54be7371fa69e8238aebe17b1370018695f9fafeabfcdf6d`
- Public HTML SHA-256 `aa7e3bf198b2569203bfb7d61282184c3b518bf64dd51d627d3c512596e06e59`

## Dungeon travelers, daylight and field controls

Verified December 27, 2026 UTC. [PR #36](https://github.com/caseyschindler123/Brasswake/pull/36) delivered [66a0882f](https://github.com/caseyschindler123/Brasswake/commit/66a0882f636faec9cc43f587487ba727c5de5598) over `322c7d97`. Dungeon adventurers take different approaches to hunting and scouting. Idle creatures move by species. Light and shade follow outdoor conditions. The Bag previews a carried item on the first tap and opens it on the second. Routine looting and sales are quieter. The free SQL repair selects the problem in the draft. Formatted solutions sit beside the submitted query in landscape. Interrupted murderer introductions can resume.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52088987773) passed 313 rule tests, 30 paired fault checks and 160 browser journeys across phone WebKit (53), phone Chromium (53) and desktop Chromium (54). The release command stopped before dispatch while GitHub updated the merge status. After confirming the exact merge, unchanged public baseline and absence of any delivery, [one delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52092231147) published the tested archive. All 24 hosted checks passed. The receipt and served HTML matched. The project took about 111 minutes including the wait for the preceding release. Phone profiles used emulation. Battery use, physical phone performance and speaker volume remain unverified.

- Reviewed archive SHA-256 `273e954fe22cbca5ae9440746423cc9be85978f1225cacc89e7a646189d6688e`
- Public HTML SHA-256 `8daa819c3afcad924dcabd7b4358a141e5d5beb0889ee54fbc8410c476a137d4`

## Cleaner regional bird calls

Verified December 27, 2026 UTC. [PR #34](https://github.com/caseyschindler123/Brasswake/pull/34) delivered [322c7d97](https://github.com/caseyschindler123/Brasswake/commit/322c7d97e4937a3f72a442eb356736cb50087773) over `4844323b`. All 57 [bird phrases](systems/audio.md#birds-and-weather) received individual noise reduction. The seven weather clips, playback code and save rules are unchanged.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52075793887) exposed a test that counted voices before compressed sounds finished loading. The [next review](https://github.com/caseyschindler123/Brasswake/actions/runs/52076337484) exposed a roster check that relied on the other tab making no more saves. The revised checks observe actual decoding, immediate fallback, a competing write and a stable handoff after the active tab closes. Both repairs kept the original limits and assertions.

The [full review](https://github.com/caseyschindler123/Brasswake/actions/runs/52079874072) passed 298 rule tests, 30 paired fault checks and 157 browser journeys across desktop Chromium (53), phone Chromium (52) and phone WebKit (52). All three played a coastal bird and rain. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52083855474) published the reviewed archive once and passed 24 hosted checks. The receipt, HTML, offline manifest, all field clips and credits matched. Verification took about 89 minutes including the two test repairs. Overlapping birds can remain audible. Phone profiles used emulation. Physical iPhone listening remains unverified.

- Reviewed archive SHA-256 `5b5d91cece89e40c544900d986119118bc6a72d15104aa4d3a4f3cce4bb92d71`
- Public HTML SHA-256 `a34962e8a45ded9389a96bd8efaf91a4037561d39fa69000be8813f9e318f50c`

## Environmental sounds

Verified December 27, 2026 UTC. [PR #32](https://github.com/caseyschindler123/Brasswake/pull/32) delivered [4844323b](https://github.com/caseyschindler123/Brasswake/commit/4844323b42856a39824b1011d86a71ae1f51b17e) over `bd07527d`. [Birds and weather](systems/audio.md#birds-and-weather) use 57 recorded phrases from 23 species and seven rain and wind layers.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/52069736188) passed 296 rule tests, 30 paired fault checks and 157 journeys across desktop Chromium (53), phone Chromium (52) and phone WebKit (52). Each played the recorded coastal bird and rain loop. After GitHub confirmed the merge, [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52073252625) published the reviewed archive once and passed 24 hosted checks. The public receipt, HTML, offline manifest, 64 field clips, credits and a packed creature voice matched. Verification took about 60 minutes from project registration. Some bird clips retain background noise or other calls, particularly the heron, gull and chaffinch. Phone profiles used emulation. Physical iPhone playback and subjective balance remain unverified.

- Reviewed archive SHA-256 `dc6abeb2f4cee442403db49ab60d4ed0e31bb2640dd714a63fb9d47414e5b6eb`
- Public HTML SHA-256 `77dec02eb3dc6741468e86dbd1fa01cd03ac4611c3fd70300d1ae48219729b32`

## Autonomous development

Verified December 27, 2026 UTC. [PR #29](https://github.com/caseyschindler123/Brasswake/pull/29) delivered [bd07527d](https://github.com/caseyschindler123/Brasswake/commit/bd07527d064882c78e5ac18c6e982f5f3928dee9) over `aca8c071`. All 3,085 offline files, the offline manifest and service worker matched the previous production inputs byte for byte.

After a river test correction, the [full review](https://github.com/caseyschindler123/Brasswake/actions/runs/52058813199) passed 157 journeys across phone Chromium (52), phone WebKit (52) and desktop Chromium (53), plus 30 paired fault checks. The [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52062653735) published the reviewed archive once and passed 24 hosted checks. The [original hosted phone WebKit job](https://github.com/caseyschindler123/Brasswake/actions/runs/52062653735/job/160979534544) received HTTP 503 for an armor image. Two direct downloads matched the package. Only that job ran again. The public receipt and served files matched. Phone checks used emulation. Some local WebKit captures lacked Bag icons. A separate session showed them. Keep the original captures for investigation.

- Reviewed archive SHA-256 `c4e631913ccb963419340a7a9b0cd263b552722e1b2163e0aebf0100e519295b`
- Public HTML SHA-256 `c527c21d0a89453cb6239f3432d85695b67db7990c62d8b96f55a86ff69108e8`

## Carried weight, dropped items and clearer scenes

Verified December 27, 2026 UTC. [PR #27](https://github.com/caseyschindler123/Brasswake/pull/27) delivered [aca8c071](https://github.com/caseyschindler123/Brasswake/commit/aca8c071a75782deda763eec956dd21b11f8260d) over `f5df5675`.

The Bag groups equipment and supplies together, with profession kits above the portrait. Travel slows above 80 lb and stops at 120 lb. Players can drop and reclaim individual stacks. Older characters above the limit can set excess goods aside at the bank. The update also improves visibility at walls and doors, shows the Road book mark and a mastery table, and gives action queries the combat editor layout. Tamsin stays on deck. The monastery scene uses painted props, readable SQL and a clear return to dialogue.

The [full review](https://github.com/caseyschindler123/Brasswake/actions/runs/52036883679) passed 157 journeys across phone Chromium (52), phone WebKit (52) and desktop Chromium (53), with 30 paired fault checks. The [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52040772429) passed 24 hosted checks. The [first phone Chromium job](https://github.com/caseyschindler123/Brasswake/actions/runs/52040772429/job/160909240042) reported a failed request for an existing image during the intro. Two direct downloads matched the expected bytes. Only that hosted job ran again. Pages published once. The public receipt and served files matched the reviewed package. Verification used disposable profiles and simulated phones. No personal saves or physical phones were used.

Archive SHA-256 `2ee0d79dcb05b23afcf31c9c86e8b40271b0213c92da527302f10a2143e5ab3a`. Public HTML SHA-256 `c527c21d0a89453cb6239f3432d85695b67db7990c62d8b96f55a86ff69108e8`.

## Playtest improvements and adjustable sleep

Verified December 26, 2026 UTC. [PR #25](https://github.com/caseyschindler123/Brasswake/pull/25) delivered [f5df5675](https://github.com/caseyschindler123/Brasswake/commit/f5df5675b74eddec35353244b82fbf7471368550) over `25382ed6`.

Players can slide along walls, follow a direct compass bearing and reach a nearby speaker more easily. The update separates pursuit from building names, rotates practice questions, puts equipment in the Bag and lets players recover one stack at a time. It clarifies skill, healing, crafting and job controls. At a bed, lodging or campfire, choose 1 to 24 hours and see when you will wake.

The [review](https://github.com/caseyschindler123/Brasswake/actions/runs/52000335702) passed 151 journeys on phone Chromium (50), phone WebKit (50) and desktop Chromium (51), plus 30 paired fault checks. The [delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/52004579586) passed all 24 hosted checks. Verification used disposable profiles and browser emulation. We fixed a nested draw during loot dismissal. The earlier report of an intermittent blank scene during travel remains unconfirmed.

Public HTML SHA-256 `99ce266ff0de092c42631bbcc6dbd14d52e63014b4cc7e88fb1efbc64b9822d9`.

## Conversations and field sounds

Verified December 26, 2026 UTC. [PR #22](https://github.com/caseyschindler123/Brasswake/pull/22) delivered [0874b0d1](https://github.com/caseyschindler123/Brasswake/commit/0874b0d1845b5957d1cee09dbc2a26e3687ac8c5), replacing `01d6ddcf`. [PR #23](https://github.com/caseyschindler123/Brasswake/pull/23) completed verification with a reload repair in [25382ed6](https://github.com/caseyschindler123/Brasswake/commit/25382ed6e05269795736024be54cccc2328f1c4e).

Scripted replies appear once in the conversation. Tap to read on. Choices, optional questions and actions keep their controls. Creature loot keeps its sparkle without the coin sound. Wooden doors and mounted riders use recorded sounds. Streams, rivers and surf fade with distance. The periodic harbour splash is gone.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/51976432261) caught a missed tap in the crossing. We reproduced it by tapping successive passages in the same place. The readers now accept both taps and protect a newly displayed answer. We checked this with Odalys on both emulated phone browsers. The [combined review](https://github.com/caseyschindler123/Brasswake/actions/runs/51980100237) passed 141 journeys. The [combined delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51983752790) served the reviewed archive, but one of 24 hosted checks failed. After reaching Tallyport, a reload brought up the recovery screen on phone Chromium. We reproduced the warning locally by delaying the two storage notifications from the departing page.

After the repair, a successful departure save prevents a second write from the following hidden event. Other tabs still lose write permission if they see conflicting data. The [repair review](https://github.com/caseyschindler123/Brasswake/actions/runs/51985427918) passed all 142 journeys on phone Chromium (47), phone WebKit (47) and desktop Chromium (48).

The [repair delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51989281780) passed all 24 hosted checks after one [phone Chromium replay](https://github.com/caseyschindler123/Brasswake/actions/runs/51989281780/job/160745932955). Pages had returned HTTP 503 twice for the existing sword swing sound before the rescue. We confirmed the original asset and the served game matched the reviewed files before rerunning that job. The replay left the live build unchanged. Other verification included 232 developer tests, 30 paired fault checks, offline restart, stale tabs and a failed departure write. The checks used disposable characters and browser emulation. Local Windows WebKit had no audio context. The GitHub coastal checks ran with audio.

The public receipt, root, index, app and offline manifests, service worker, SQL library, game bundle, icon and 17 changed effects matched the final local build. HTML SHA-256 was `b544370c198b528f36f160b980bd594a21e1ec0c92560579e9ecb2ff365c380c`. Archive SHA-256 was `b5c2d8439a5249d140c1bc6f3931682644fdc750c7bf6826ef9898fa4e0b36a8`. Package SHA-256 was `148ffe4da709d5ba147cde5a50a992839159ccc73b99878aa3cf0cfa6cd88dc3`.

## The first strike

Verified December 26, 2026 UTC. [PR #20](https://github.com/caseyschindler123/Brasswake/pull/20) merged as [01d6ddcf](https://github.com/caseyschindler123/Brasswake/commit/01d6ddcf5de9a80f19fb22bef8f9852ae1740f53), replacing `71a31377`. The first strike now plays from a small push to the player's collapse without intervening prompts. Players can skip motion, read the full statement afterward and resume at the same conversation. Older saves retain their place. The template review records how to verify and reuse existing art.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/51942833456) passed in 27m 07s. All 135 journeys passed on phone Chromium (44), phone WebKit (45) and desktop Chromium (46). Local verification included 216 developer checks, earlier saves, sound controls, an interrupted performance, the practice mat and the character fit references. Phone checks were emulated. The local Windows WebKit landscape check had no audio context.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51945849930) published the reviewed archive. All 24 hosted checks passed on the first attempt. At 12:18:29 UTC the public receipt, site root, index, app manifest, offline manifest, service worker, SQL library, game bundle and icon matched the local verification build. The public HTML SHA-256 was `adbbde89010f4e25033d77ae7339b6f9ce050925e39408d5cbeaf9fea8fdc4dd`. Archive SHA-256 was `6f27620c15686650af7b40dd06576f609c40b814f4d1af5904b5b1b622f90cf8`. Package SHA-256 was `d42fcd066b6f396de587c26d7cc9f3cfefd1be2e5e526637b79440365f2880f1`.

## Living story and named encounters

Verified December 26, 2026 UTC. [PR #16](https://github.com/caseyschindler123/Brasswake/pull/16) merged as [71a31377](https://github.com/caseyschindler123/Brasswake/commit/71a313773c9c72c8e83e11da819efa6c52cad947), replacing `1c65a254`. The story review connects spoken cues to visible action, including the monastery lesson, entrances, moving equipment, impact and aftermath. SQL is the world’s magical language. Teachers can explain its syntax. Nobody knows why it works. Boost explains its lock and next step. Eligible plots and food offers expose the control. The Bilge Vaults visit and roaming encounters use the standard conversation panel and 48 individual portraits.

In the [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/51918812431) both phones passed. Desktop stopped on an eager Git lookup in an imported delivery module. Moved that lookup to local commands and added a regression check. Separate field checks found missing menu controls and a misleading guided bonus. The [corrected review](https://github.com/caseyschindler123/Brasswake/actions/runs/51921094092) passed on its first attempt in 21m 22s. All 132 journeys passed across phone Chromium (43), phone WebKit (44) and desktop Chromium (45), including restore, interrupted play and offline coverage. Checks also covered 203 developer cases, 6,625 art files, 19 paired fault controls and 11 recovery controls.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51923431191) published once. [Public receipt](https://caseyschindler123.github.io/Brasswake/release.json), site root, index, worker, offline manifest, game bundle and SQL library matched the verified package at 08:45:08 UTC. Two [first-attempt](https://github.com/caseyschindler123/Brasswake/actions/runs/51923431191/attempts/1) arrivals encountered HTTP 503 responses. Desktop stopped at the roster on `mobs.webp`. WebKit reached the bag but recorded an error on `mt/U05.webp`. Both unchanged files subsequently returned 200 and matched the package on ordinary and uncached requests. [Only those hosted jobs ran again](https://github.com/caseyschindler123/Brasswake/actions/runs/51923431191/attempts/2). All 24 public checks passed. The files still matched at 08:55:55 UTC. The visual checks used synthetic characters and emulated devices including 390 × 720, short landscape and desktop. Later scenes used authored positions and samples. No complete earned campaign or physical phone run is claimed. The pre-existing optional site placement issue remains open.

The first review started at 08:00:07 UTC. Verified live took 55m 48s including the repair and public recheck, or 34m 38s from the corrected review. Including development, the work took 1h 41m 56s from the start of the project. The workspace review later verified the same game with updated testing tools.

- HTML SHA-256 `15d9f06a87984a8ece79ee70d79a94f050cabf634841b4b7574ff90915db2bf1`
- Package SHA-256 `fb0b4b2a9b8d8fcf1da5f3804220a0a31f4e7cb9d88907167a3e7ff678e84a67` across 3,084 files
- Reviewed archive SHA-256 `32b3c80ddf72eb21719d5ea4963d39eabe9fffbb215a92645c8ef4bc2b041825`

## Spoken replies and level protection

Verified December 26, 2026 UTC. [PR #11](https://github.com/caseyschindler123/Brasswake/pull/11) merged at [1c65a254](https://github.com/caseyschindler123/Brasswake/commit/1c65a25464354dcec1499706bbd6635c0efbd316), replacing `70e5ed89`. The script revision puts replies on buttons, advances the tour when the requested menu closes, clarifies lessons and keeps the ship visible on resume. Level protection covers players and travelers below level 10. Murderers can warn a nearby protected player without stopping play. The main story remains independent. The game also defers an optional sound download during world construction.

The [earlier review](https://github.com/caseyschindler123/Brasswake/actions/runs/51862593967) passed before the menu request. Only the [updated package](https://github.com/caseyschindler123/Brasswake/actions/runs/51864616328) shipped. Its review took 26m 16s and passed all 126 cases on the first attempt, including the new deck tour. Phone Chromium passed 41, phone WebKit 42 and desktop Chromium 43. The local checks covered 172 developer checks, synthetic saves and phone and desktop layouts. Windows WebKit lacked Web Audio. The GitHub WebKit sound check passed. No physical phone was tested.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51867612301) published once. The [first hosted phone Chromium job](https://github.com/caseyschindler123/Brasswake/actions/runs/51867612301/job/160357484678) completed the restore assertions but the deliberate reload interrupted an image request. The public file matched the package. An isolated trace reproduced canceled image transfers and service worker failures during reload. [Only phone Chromium ran again](https://github.com/caseyschindler123/Brasswake/actions/runs/51867612301/attempts/2). All 24 hosted checks passed. Confirmed the public receipt and both HTML addresses at 00:13:48 UTC, 42m 31s after the updated review began and 1h 00m 30s after the first review began. [PR #12](https://github.com/caseyschindler123/Brasswake/pull/12) makes future restore checks wait for art requests. It changes no game files.

- Archive SHA-256 `e05c080ce88114e46257b18e4be3ebd87814d5253b5fb9ca6759912e74e6426a`
- Package SHA-256 `9b4a9e3d10d8830cba15523f696b1e449773093a797377cbfeb54a50e1f0880e`
- Public receipt, root and index HTML SHA-256 `da2a6affc1ccdd028984a9809d6ff2508d0b53dd42d1b60f6582f1843269332e`

## Murderer System

Verified December 25, 2026 UTC. [PR #7](https://github.com/caseyschindler123/Brasswake/pull/7) merged at [70e5ed89](https://github.com/caseyschindler123/Brasswake/commit/70e5ed89de87464272686471d0efb2ce36cbc849), replacing Living Wilderness `bf72f52f`. The independent feature adds permanent travelers, guards, criminal standing, optional combat and pursuit, witnessed clues, bounty hunting, bandit offers and the painted Death Robe. The main storyline and its requirements remain independent.

The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/51841402904) passed in 24m 47s. All 120 browser cases passed across phone Chromium (39), phone WebKit (40) and desktop Chromium (41). The local handoff included 154 checks and disposable saves for recovery and failed payments. A separate comparison built 384 synthetic traveler records with the previous live code across three worlds. Their identities and bank balances survived migration, reload and respawn.

[Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51844564381) published once. The [first phone Chromium job](https://github.com/caseyschindler123/Brasswake/actions/runs/51844564381/job/160283484677) received HTTP 503 for a character image before SQL practice opened. The restored file matched the packaged image and the same hosted practice link opened in an isolated profile. [Only that job ran again](https://github.com/caseyschindler123/Brasswake/actions/runs/51844564381/attempts/2). All 24 hosted checks passed. Verified at 20:49:14 UTC, 39m 10s after review began, including failure diagnosis and replay. The feature audit and development began earlier, around 18:32 UTC.

- Archive SHA-256 `db0c833220629690d7d148bcd6536a5be825517e67bee9b85a7682c7347e9864`
- Package SHA-256 `9dc74a3c7ac49f05eff4deba93338cb82da8b1b16b27acaa1b300269501e4d8d`
- Public receipt, root and index HTML SHA-256 `ba08a2298712e9cf20db1a24db2d53de76c94300e4f5fb185381d689b178e713`

Phone profiles used emulation. Crowded nameplates can overlap. The mounted fit check covered one horse breed. Travel recovery used a saved approach. Full voyages, long-run earnings and sustained performance remain unmeasured.

## Living Wilderness

Verified December 25, 2026 UTC. [Source bf72f52f](https://github.com/caseyschindler123/Brasswake/commit/bf72f52f230973dd2c1a4b859db0a12e356638bb) replaces `b818be62`. Living Wilderness adds regional encounters and forage, group behavior, 137 painted movement sets, 226 creature studies, discovery and taming. It includes high bridge swimming, proximity-based crowd sound and the Attack and Spark SQL Boost correction. Special crafting drops remain deferred.

[Review 51822754502](https://github.com/caseyschindler123/Brasswake/actions/runs/51822754502) passed on attempt one with 130 checks and 101 journeys across desktop Chromium (34), phone Chromium (33) and phone WebKit (34). The three reports matched the same package. [Delivery 51824510650](https://github.com/caseyschindler123/Brasswake/actions/runs/51824510650) published the reviewed archive once. All 24 public checks passed after [one hosted WebKit replay](https://github.com/caseyschindler123/Brasswake/actions/runs/51824510650/attempts/2). The [first WebKit job](https://github.com/caseyschindler123/Brasswake/actions/runs/51824510650/job/160219700024) completed the stale-tab save and export assertions but reported a canceled click request during the two-tab test. The live 4,894-byte sound matched the archive. An isolated WebKit diagnostic passed on the silent local runner, so it could not identify the precise cancellation timing. Only WebKit ran again. All phones were emulated. Local WebKit checked crowd proximity on a silent path. Chromium verified the audio gain changes. No physical device or listening test.

- Public [receipt](https://caseyschindler123.github.io/Brasswake/release.json), root and index HTML SHA-256 `26c5235cd6dfcfc3cd7bdd19f8d279a57f0ea04bcc48be5f65930791a3348406`
- Reviewed archive SHA-256 `5b7ebb12398229f237fdf1e43c5cf731871c68495b122e4b78f4e5c55ff9ced6`
- Package SHA-256 `159e38dc346b3b370ef2bcbb77d5dc7ab5e60387499006552eb478fbab6a89c0`

## Release documentation checks, 25 December 2026 UTC

[Tooling b356b9dc](https://github.com/caseyschindler123/Brasswake/commit/b356b9dc1485d2a2606fc6d1bd6de597d3e0b29e) passed [all five review jobs](https://github.com/caseyschindler123/Brasswake/actions/runs/51811957174) in 13m 20s. The three profiles passed 86 browser cases with one archive, SHA-256 `61edda51d7d66c430959cd8cc4b236ab1c93ee553b5e7e174ee2ade79c778f6f`. See the for two earlier failures, the reload check repair and the final guide corrections.

Main gained the [release review requirement](05_CODING_WORKFLOW.md#documentation-before-publication). Production inputs were identical. No Pages deployment occurred. The public receipt still identified [Pilgrimage](#pilgrimage) at `b818be62`. The root and index matched its HTML SHA-256 `f7be03f08e826993fa91252c4a864a1ab771cae121309fffeb8e94eb01bf33ee`. Phone browsers used emulation. The first game release using these checks is [Living Wilderness](#living-wilderness).

## Pilgrimage

Verified on December 25, 2026 UTC. [Source b818be62](https://github.com/caseyschindler123/Brasswake/commit/b818be624cffaa4fbb9f5a77cd6c9d2b259389b3) replaced `48d976cd`. The combined release includes the eight towns and venues, personal progression, household discoveries, character and defeat changes, mountain relief, touch handling and ambiguous identity protection. The portal remains closed.

[Examine](https://github.com/caseyschindler123/Brasswake/actions/runs/51795779799) passed on attempt one in 13m 10s. All 86 browser cases passed across phone Chromium (28), phone WebKit (29) and desktop Chromium (29). All three reports matched one archive. [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/51797502167) published that archive and passed all 24 hosted checks on attempt one in 6m 5s. The public receipt, root, index, manifests, worker, SQL engine, game bundle and app icon matched. Local checks included 74 rule and infrastructure checks and targeted play with disposable saves. The full review ran 76 deep checks and 30 paired fault controls.

- Archive SHA-256 `30ef6b596bbf9a248cd498a9d9562df07cc81261c1282aedfcccab28ec8dd61e`
- Package SHA-256 `642bf66358e3de12f8e2027591ad12b0a1000d04f9c41fe43487e0772151cf53`
- Public HTML SHA-256 `f7be03f08e826993fa91252c4a864a1ab771cae121309fffeb8e94eb01bf33ee`

Hosted verification finished at 14:16:25 UTC. The elapsed time was 1h 6m 35s from the restart and about 17h 41m 25s from the first integrated run at 20:35 UTC on December 24. This includes the earlier failed reviews and repairs, pause and workflow replacement. The two repairs covered pursuit during a cottage purchase and pending art and sound requests during reloads. The new inventory does not reproduce every retired scenario. Phone checks used emulation. No physical device, personal save or complete human playthrough was tested.

## Verification rebuild, 25 December 2026 UTC

[Source 08a599a9](https://github.com/caseyschindler123/Brasswake/commit/08a599a943e1f93333d90af1938a4bdae03c6ab3) passed [all five review jobs](https://github.com/caseyschindler123/Brasswake/actions/runs/51788877945) in 8m32s on the first attempt. This is a tooling activation on main. There was no Pages publication. The two prerequisite repairs await Storyline. Live remains 48d976cd at activation.

The archive SHA-256 is 3d9f82c5162ef202b6a04969c5c49c10ef6d843718340014df09857a8adc4cf2. The package digest 6bd9ab36d8f34a152a7c882bda609c19eb823c49526f438ce2d8e6ed099ecd6a matched the local build from committed bytes. All 74 remote journeys passed. All 24 post-publication checks passed in a local rehearsal before line ending normalization. Hosted play remains required on the actual release. Phone checks used emulation.

## Tallyport roads, audio and save continuity

**Verified December 24, 2026 UTC.** [Source 48d976cd](https://github.com/caseyschindler123/Brasswake/commit/48d976cdd156c343104a34bb1e34925f44f6083c) · [Comprehensive review](https://github.com/caseyschindler123/Brasswake/actions/runs/51598369057/attempts/2) · [Publication and hosted checks](https://github.com/caseyschindler123/Brasswake/actions/runs/51627869901/attempts/1)

The mountain edges now leave the road north of Tallyport clear. Character entry waits for destination music and first actions when sound is enabled. A player can retry stalled audio or choose to proceed. Save checks prevent a stale page from acting on a deleted household after detecting an ownership change. A failed device read blocks writes.

The [previous publication](https://github.com/caseyschindler123/Brasswake/actions/runs/51587575756) served the intended files but twice failed a strict check for interrupted requests. The repair lets active picker effects settle before world preparation and checks the selected world and character again. Verification took about 14 hours and 50 minutes from the initial assembly at 02:08 UTC, including diagnosis, repairs and publication. The last candidate entered verification at 13:21 UTC and the hosted checks finished at 16:57 UTC.

- Local verification passed 2,171 core tests, all 417 browser cases in the combined plan and all eight production rehearsals. On each profile the game loaded the intended saved character while another tab downloaded the offline package. All three downloads finished. Chromium played Tallyport music at entry. Local Windows WebKit exercised the unsupported audio path.
- GitHub verified 1,929 passes and 24 existing approved exclusions across three profiles. One targeted replay covered the map restore, victory SQL review and fishing water panel failures on phone WebKit. The fishing panel failed to reopen after rapid input. The underlying cause remains uncertain. No test deadline was extended for the replay.
- All eight public journeys passed. The public root, index, release identity, offline manifest and service worker matched the reviewed package. HTML SHA-256 `69ccd05bb9851e506e98030b28620df09c6769fa3ddced38b77d40d807da7438`.
- The reported interruption on entering town was never reproduced. A conflicting storage event blocks later writes but cannot undo simultaneous writes. Tests used disposable saves and browser profiles. No physical iPhone or exhaustive listening test was performed. The replacement mountain artwork is separate.

## Creature loot and SQL feedback

**Published and verified December 23, 2026 UTC.** [Source 63819bab](https://github.com/caseyschindler123/Brasswake/commit/63819bab0ed07f3f15d30f7dd5702acf51ce50db) · [Comprehensive review](https://github.com/caseyschindler123/Brasswake/actions/runs/51398385636/attempts/1) · [Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/51464803649/attempts/1) · [Hosted verification](https://github.com/caseyschindler123/Brasswake/actions/runs/51464803649/attempts/2)

Creature loot opens in a live satchel. Tap to inspect one highlighted drop, then tap it again to collect that stack. The Bag restores selection and scroll position after inspection. The five-second SQL prompt opens the original question and feedback independently of pickup. The update also keeps the guide clear of a fresh kill, prevents duplicate scene callbacks, protects fishing approaches during generation and saves new map reveals on entry.

- The release build passed 2,100 core tests and eight local publication rehearsals. GitHub passed all 16 jobs on its first attempt in 2 h 4 min. Of 1,917 registrations, 633 phone Chromium, 630 phone WebKit and 630 desktop Chromium cases passed with 24 approved profile skips.
- A Windows crash destroyed the first local checkpoint. A separate recovery tool verified the original reservation, preserved the damaged file and ran the full local plan again. All 606 rule tests and 283 browser cases passed in 2 h 29 min with no inherited passes. Both slow character-entry groups and three interrupted groups passed at their original deadlines. The verified result joined the existing GitHub review.
- The first hosted attempt passed seven journeys. An ambient harbor sound request started 155 ms before a deliberate reload and was canceled during navigation. The public sound returned HTTP 200 and matched the package. One failed-job retry verified all eight journeys with the original request checks. Public HTML matched `43b263b46d5154c6f46a36aedd2e22d5c877e5e25e229927a4b852c7fa24aa8b`. The service worker and offline manifest matched the verified archive `0ced261d7adde379d5e4179ac4f3650d60f54b7e19e9e43b904dfebd120f2475`. Elapsed from release handoff through hosted verification was 16 h 5 min.

[Initial review](https://github.com/caseyschindler123/Brasswake/actions/runs/51288302913) exposed guide and combat timing problems. The [next review](https://github.com/caseyschindler123/Brasswake/actions/runs/51317980943) exposed intermittent offline launch and competing save symptoms. The worker now rechecks a complete offline copy once after a rejected navigation. The original WebKit failure remains unexplained. Saving arrival discoveries immediately removes one delayed write. It does not make independent tabs atomic. The [third review](https://github.com/caseyschindler123/Brasswake/actions/runs/51357605669) exposed a blocked fishing bank and timing failures. The repaired build passed the 73-destination survey, real timed hook, Ward and low-frame-rate rescue cases. Testing used disposable saves and browser profiles. No physical iPhone or exhaustive audio review.

## Movement and audio

**Published and verified December 23, 2026 UTC.** [Source b39a0ae9](https://github.com/caseyschindler123/Brasswake/commit/b39a0ae9635bc7443481083c1778cd8029c38a20) aligns mountain artwork with blocked ground and keeps existing travel routes. The rider, horse and playable swimmer use the running character for scale. Shallow water covers the lower legs, splashes during movement and allows fishing while standing. The movement review records clip approval and the Highwatch performance follow-up.

The score includes 56 pieces with time-of-day arrivals and seasonal wilderness music. The 292 effects combine 72 game sounds and 220 creature, riding and wildlife sounds.

- The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/51216507831) exposed shared test setup, date, canvas selection and source parity issues. The repaired candidate used automatic Everyday selection and kept the superseded nightly failures in scope.
- Local verification passed 377 Node checks and 150 browser cases. A restart interrupted one run. A private browser file mismatch invalidated another, and the changed file could not be identified. The fresh run used neither set of results. After the second fishing hook missed its input window, all five desktop audio cases passed together with unchanged deadlines.
- [Final verification](https://github.com/caseyschindler123/Brasswake/actions/runs/51239510949/attempts/2) passed all 16 jobs. Two phone WebKit cases passed on replay after a dojo timeout and a dropped image request. All 1,173 browser registrations reconciled with 1,157 passes and 16 approved platform exclusions. Archive SHA-256 `b96926aa1510f8e5530dc19f9f272f5f54b02c3000e5ab3e3b43a9fc8041f64f`.
- [Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/51278476727) passed all eight hosted checks on attempt 1. The public release marker, HTML, offline manifest and service worker matched the verified package. HTML SHA-256 `307d530d599eea6b29cd6a0be610006b343e815c6e6cb97f700e6c8b6eb3069a`.
- No physical iPhone test or exhaustive listening review. Highwatch frame times varied in emulation. The complete offline inventory measured 366,624,273 bytes.

## SQL Boost and optional quest tracking

**Published and verified December 23, 2026 UTC.** [Source f974a9d8](https://github.com/caseyschindler123/Brasswake/commit/f974a9d89902d4f5bd0942bf18ae722b67167db9) pauses combat while the player picks a SQL Boost action. Required queries open directly. Optional tasks need an explicit tracking choice. The compact HUD includes level XP, forecast access and a wax-sealed Journal scroll.

- **Local evidence** includes 594 Node tests and 273 browser cases. One two-worker recovery retained 223 passes on this revision and passed all 50 remaining cases after earlier timeouts and laptop sleep. Phone Chromium, phone WebKit and desktop Chromium were exercised. No physical iPhone was tested.
- **Comprehensive coverage** used the [original review](https://github.com/caseyschindler123/Brasswake/actions/runs/51124361898/attempts/2) and [independent Tallyport comparison](https://github.com/caseyschindler123/Brasswake/actions/runs/51174183911) to reconcile all 1,872 browser entries. Of these, 1,848 passed and 24 had approved profile exclusions. The comparison retained 1,722 parent entries and checked 150 on the repaired suite. Its SHA-256 is `524854f63f2a4776734ab416381f25f13d35db2c3cb0e7b37e3fd58993f12a50`.
- **[Final verification](https://github.com/caseyschindler123/Brasswake/actions/runs/51206410869)** passed on the first attempt with the exact comparison, fresh core checks and archive SHA-256 `94305ebd2738ba5395f35554655f543045385f7a62a9f65cb9ef5c2b331f12c8`. The selector and review retirement changes shipped with this batch. Missing earlier WebKit setup receipts kept the full scope and prevented retirement.
- **[Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/51207978526)** passed all eight hosted checks on the first attempt. The public receipt, HTML, offline manifest and service worker matched the verified package. HTML SHA-256 `20795f89861548276d2b3c48c91c5a53090d4f43e3d84f8fae7aab03ab368c33`. Integration through hosted workflow completion took 11 h 2 min 22 s, from December 22 at 13:31:45 to December 23 at 00:34:07 UTC, including repairs and sleep.

## Pre-update save recovery

**Published and verified December 22, 2026.** [Source 36ddc9bd](https://github.com/caseyschindler123/Brasswake/commit/36ddc9bd30d9de7db984d7a624d3a412558f6fa1) protects up to three distinct previous device saves before writing from a new bundle. Use [Your saves](02_GAMEPLAY.md) to export a file before changing devices or clearing storage. A dated backup must be explicitly loaded to restore it.

- Process rollout preceded the game release. The queue chose Comprehensive for storage and identity, with 171 local Node tests and 39 browser cases on three profiles. [Final review](https://github.com/caseyschindler123/Brasswake/actions/runs/51017187435/attempts/2) reconciled 1,860 registrations including 24 existing profile exclusions. Three timing failures across two scenarios led to one exact replay per affected group. Ledger entry on both Chromium profiles and rider import on WebKit passed with 154 previous outcomes retained per group. Archive SHA-256 `6d7a5576283549296a4b1e844e558c4e7cb122436361d421b7e6afd1f34739a8`.
- [Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/51044217861/attempts/1) passed all eight hosted journeys. The public receipt, game script, manifest and worker matched. HTML SHA-256 `2eb6c6f257f5f6731ddd2fc43ccc256f8ae88fafafb7cd5e684190815bfa5dfc`. Staging through hosted completion took 2h 27m 25s.
- Recovery evidence covers generated accounts, quota, interrupted writes, stale tabs and correct selected character. No real player data was used. Phone coverage is emulated. Physical iPhone sharing and storage behavior remain unverified.

## Seasons, world travel and livelihoods

**Published and verified on 2026-12-22 UTC.** [Game source](https://github.com/caseyschindler123/Brasswake/commit/00cbe5f16d765b7e7b79123565868f9ad0007e4e) 00cbe5f16d765b7e7b79123565868f9ad0007e4e combines the calendar, careers and combat, world routes and regional changes, six equipped sprite corrections and earlier browser feedback.

- The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/50912059503) exposed 41 failures in 18 scenarios. The [second review](https://github.com/caseyschindler123/Brasswake/actions/runs/50945900444) exposed six more failures across five jobs. Repairs included saved castle entry and a WebKit layout change that could activate Rest during a tap on a wake time.
- All 89 local groups passed, including 384 browser cases. Timing failures under load required repeating four groups, then one WebKit group. [Full verification](https://github.com/caseyschindler123/Brasswake/actions/runs/50967592123/attempts/2) passed all 16 jobs covering 1,857 browser cases across three profiles. One Ledger entry timed out on a cold start. The exact replay passed with the other 154 results in that shard retained. Archive SHA-256 5f23bd1b2d29ea36542d0ba347efe7bb70c6fcc9f4dbb6cba6a4eab3f232fa57.
- [Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/50990180421/attempts/1) passed all eight hosted journeys on the first attempt, including a cold offline restart and save restoration. HTML SHA-256 e5bba99319b1339388af15444c727d0fb6f63697514c64add2a33f0fef721827. Independent checks matched the public receipt, HTML, game script, offline manifest and service worker.
- Phone coverage used browser emulation. A physical iPhone remains untested. The castle Furnish control can partly cover quest text. Matched runs informed the decision to keep the existing combat XP policy. Modeled earnings and leveling times vary by route and do not establish parity across all careers.

## Town rendering and casting controls

**Published and verified on 2026-12-21 UTC.** [Game source](https://github.com/caseyschindler123/Brasswake/commit/35fba632a938234c8678ee9023bffba54dec0ce2) 35fba632a938234c8678ee9023bffba54dec0ce2 combines town rendering, casting and loot and the verification pilot. The coordinator authorized the exact verified package under standing delegation.

- The [first review](https://github.com/caseyschindler123/Brasswake/actions/runs/50662685502) exposed combat comparison visibility and farm entry timing. The [second review](https://github.com/caseyschindler123/Brasswake/actions/runs/50684263943) exposed an interrupted request at reload and an unsynchronized cross-tab quote. The final two test repairs left game HTML identical. Full local core, 838 focused checks, 101 browser cases and eight local release journeys passed. Earlier incomplete and invalidated runs were retained.
- [Full verification](https://github.com/caseyschindler123/Brasswake/actions/runs/50722813221/attempts/2) passed all 16 jobs. WebKit timed out passing Tallyport cargo on the first attempt. Four local repeats passed. One exact replay passed with the other 144 outcomes retained in that group. The precise stop after releasing the joystick remains uncertain. Archive SHA-256 401c618035c61f30c5ef9b07b849783c09cbb1715556502a38590e76fad67c76.
- [Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/50736046427/attempts/4) passed all eight hosted journeys. The first attempt canceled an image request during an intentional reload. The name draft was restored. Attempts two and three received temporary HTTP 503 responses from GitHub Pages for different artwork. All three affected files matched the build on direct checks. HTML SHA-256 a3697e046ba98c76c2498ad74fe5b0889d70038372449a3dde91abde56b7212e. Public release record, HTML, script, offline manifest and service worker matched independently.
- The eight-town Windows WebKit comparison measured 2.7% higher walking frame rate and 9% fewer stalls per minute over 100 ms. Both targets were missed. Some streets regressed. No physical iPhone measurements. A nested Explain my SQL control missed a touch in a separate WebKit probe and remains open.

## Casting, first lessons and world targeting

**Published and verified on 2026-12-20 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`5bf29c542af6acb309e7d94c0d8d3ff943d12db6`](https://github.com/caseyschindler123/Brasswake/commit/5bf29c542af6acb309e7d94c0d8d3ff943d12db6). The covers the shared SQL editor, first lessons, Assist, Boost, mastery and world targeting. Two independent agent playthroughs before GitHub testing exposed a multi-column caret error and gaps in the directions, terminology and reward feedback. One reviewer used only the controls and screenshots.

[Full verification](https://github.com/caseyschindler123/Brasswake/actions/runs/50620983800) passed all 16 jobs on attempt 1. The local full check passed 1,758 tests. [Publication](https://github.com/caseyschindler123/Brasswake/actions/runs/50632056786) passed on attempt 1 with all eight hosted journeys, including rescue, battle, the dojo, offline reopening and save restoration. The independent check at 13:39 UTC matched the release, game script, offline manifest and service worker. HTML SHA-256 `d7e0f079356436c147c06d239bb338b84cc46e4a52f818850cd89ae5bcb0aeee`. Verified archive SHA-256 `ad2f88330ad438dcd0e397972148a91c0de535f46875186b6330f7270d5f0d3c`.

Earlier runs caught [save and editor regressions](https://github.com/caseyschindler123/Brasswake/actions/runs/50563779687), [outdated test assumptions](https://github.com/caseyschindler123/Brasswake/actions/runs/50577552372), [an interrupted character draw](https://github.com/caseyschindler123/Brasswake/actions/runs/50588592999), [a touch redirected onto a nearby name](https://github.com/caseyschindler123/Brasswake/actions/runs/50598622688) and [a pier lesson invalidated by a changing school](https://github.com/caseyschindler123/Brasswake/actions/runs/50609676856). The final run includes the original player interactions. The [character method review](character-assets/w34-reviews.json) records pose comparisons against the prior painter. An empty read reproduced the drawing error. The original cause of that empty read is uncertain.

Phone checks used browser emulation, including left, right and paired landscape safe areas in WebKit. No physical iPhone was tested. Direction arrows show a bearing and can point across an obstacle. The separate town performance investigation is outside this release.

## W34 player and NPC art

**Published and verified on 2026-12-19 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`f12c5f923a257c2d357cd4e6f77fef6eed38851a`](https://github.com/caseyschindler123/Brasswake/commit/f12c5f923a257c2d357cd4e6f77fef6eed38851a). The covers player and NPC appearances, movement, equipment, portraits, mounts and fishing. The approved archive matched the local build byte for byte, including all 1,189 registered character images. It excludes the retired character paths.

[Full verification, attempt 2](https://github.com/caseyschindler123/Brasswake/actions/runs/50525269553/attempts/2) passed all 16 jobs with 1,701 browser passes and 24 scheduled skips. Only three phone WebKit cases ran again after [attempt 1](https://github.com/caseyschindler123/Brasswake/actions/runs/50525269553/attempts/1). In both farm reloads, the correct character appeared while image requests continued at the timeout. The cloud world switch missed its selection during loading. Its cause remains unconfirmed. No physical phone was tested.

[Publication run 50537234778, attempt 1](https://github.com/caseyschindler123/Brasswake/actions/runs/50537234778/attempts/1) passed all eight hosted checks, including offline recovery, save restoration and the first dojo lesson. Independent checks matched the public script, offline manifest, service worker and one image from each of the twelve character folders. Public HTML SHA-256 `e3e2a81d593839867c8ce74547f583520feebd780bcb00ad5e5b846b3f50cdb6`. Verified archive SHA-256 `976b69a8c2e3652065b2db03b6a2a7046c9feaf520fefadfefcd06dbaa0b4326`.

## Odalys lesson and Skills groups

**Published and verified on 2026-12-19 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`482abce08ab14651701aa58109c0e28dde93fded`](https://github.com/caseyschindler123/Brasswake/commit/482abce08ab14651701aa58109c0e28dde93fded). Odalys shows her opening query during the strike and keeps each student’s query visible with the result. The lesson allows for landscape cutouts, the first dummy uses the battle controls and Skills again has four headings.

[Verification run 50454916337, attempt 2](https://github.com/caseyschindler123/Brasswake/actions/runs/50454916337/attempts/2) passed all 16 jobs. The phone Chromium retry passed the single previously failed case after a fishing spot changed during the original attempt. A clock-controlled replay reproduced that interruption on the existing pier path. This release leaves that limitation in place. Local browser checks covered phone WebKit, phone and desktop Chromium, and simulated cutouts on both sides. No physical iPhone was tested.

[Publication attempt 1](https://github.com/caseyschindler123/Brasswake/actions/runs/50466174613/attempts/1) deployed the game. Two hosted checks failed when an image request returned HTTP 503 and Davy’s temporary nameplate expired during a tap. [Verification without republishing](https://github.com/caseyschindler123/Brasswake/actions/runs/50466174613/attempts/2) passed all 8 hosted checks, including the guided arrival and first dummy lesson. Public HTML SHA-256 `e5bdaca0287f473298c98659f627cfc4716a725190d28fdd67c505f44e7910e6`. Verified archive SHA-256 `90e07d64479b237989e9deb60bd01b2e1c17e5ab33aec58f8453711067e6855a`.

## Shared menus and exam controls

**Published and verified on 2026-12-19 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`d2b891a653c1650f33a7a2f0d4e06c91f5f9b296`](https://github.com/caseyschindler123/Brasswake/commit/d2b891a653c1650f33a7a2f0d4e06c91f5f9b296). Casey approved the exact package from [full verification, attempt 2](https://github.com/caseyschindler123/Brasswake/actions/runs/50420852794/attempts/2). [Publication, attempt 1](https://github.com/caseyschindler123/Brasswake/actions/runs/50447523388/attempts/1) deployed the approved archive and passed 8 hosted checks.

The menu project brought shared navigation and SQL controls to the game. Market lists support quantities and multi-selection. Bag keeps worn equipment, independently scrolling Gear and Items, and profession kits together. Bank and Bag tabs handle transfers, including gold. Fishing stays on the water until a query is needed. MB-800 and MB-820 let players change a selection before submitting it for grading.

Local verification passed 348 contract checks, 358 browser cases and eight release journeys. GitHub passed all 16 jobs with 1,701 browser passes and 24 scheduled skips. The [first attempt](https://github.com/caseyschindler123/Brasswake/actions/runs/50420852794/attempts/1) hit network timeouts fetching historical source files and setting up Node.js. The retry kept 11 passing browser jobs, completed Core and WebKit 2/4, then verified overall coverage. Phone checks used emulated Chromium and WebKit. Physical devices were not tested.

The approved game archive SHA-256 was `24bc78c8f0d5990707fe8e519a10c99da64a7af08d0bdfd1d6309f9030248c45`. The hosted HTML SHA-256 was `5c173fc3c94600df1e8b996a986cfce0980ebf38e947ab4be19c438834e8895f`.

## Dojo lessons and field controls

**Published and verified on 2026-12-15 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`7ee5658bf61e1058bcc4c2588ec056c6eda2ff7e`](https://github.com/caseyschindler123/Brasswake/commit/7ee5658bf61e1058bcc4c2588ec056c6eda2ff7e). Casey approved the exact archive from [full verification, attempt 2](https://github.com/caseyschindler123/Brasswake/actions/runs/49625254438/attempts/2). [Publication, attempt 1](https://github.com/caseyschindler123/Brasswake/actions/runs/49651376184/attempts/1) deployed the package. Seven hosted cases passed. The rescue journey reached the sorting lesson but checked a table inside the closed source section. The job failed and the automatic record step was skipped.

The covers the novice walkthroughs, 44 interactive business examples, guided queries, teacher waypoints and shortcut controls. The gold SQL switch highlights eligible attacks. Bandages and draughts still work immediately. Profession containers follow regular items, loot opens without moving the camera or changing music, and dungeon pursuers wait 90 seconds before walking home. The Bilge Vaults entrance blocks movement along its painted base and stays visible when the player walks behind it.

Local verification passed 1,173 core tests. The final combined checks passed 144 focused logic tests and eight browser cases. GitHub passed all 16 jobs with 1,584 browser passes, 24 scheduled skips and no missing cases. The [first attempt](https://github.com/caseyschindler123/Brasswake/actions/runs/49625254438/attempts/1) caught a desktop click that took longer than the remaining attack recovery. The [unchanged replay](https://github.com/caseyschindler123/Brasswake/actions/runs/49625254438/job/152915181446) passed and retained 132 earlier outcomes in that group. Earlier WebKit failures led to a stable countdown click target and a check for a healing result superseded by a repeating attack. Phone checks used Chromium and WebKit emulation. No physical iPhone was tested.

A [test-only correction](https://github.com/caseyschindler123/Brasswake/commit/0ae5b9c0f2aafa769b2e7a8853a68f83376872b5) verifies the visible report, both date orders and the restored example before continuing through practice and the Ledger. The corrected rescue passed on the public game. A separate full run of live checks against the same published source then passed all eight hosted journeys in 9.3 minutes with one Windows Chromium worker and no skips or retries. This included the download, cold offline restart and save restoration. The final playable receipt matched at 21:46:41 UTC. The local report log has SHA-256 `c17204c627b3eb1162e914c747e34db61a0b9fa723f6a5b60c515f5e3d110ef5`.

All 4,647 archived files matched the local build. The public HTML, game script, offline manifest and service worker matched the approved package. Archive SHA-256 was `951c4a046d3d43edc1bbf501ce8faccd7dfd0d0fb82b2403950f864d96995252`. HTML SHA-256 was `74c2c3cab0a4e5bdd113ff76675cfcc0a2e778c46537278129b73ab85ffc643b`.

[Full verification of the test correction](https://github.com/caseyschindler123/Brasswake/actions/runs/49655684063/attempts/2) passed all 16 jobs on December 16 UTC. The [first attempt](https://github.com/caseyschindler123/Brasswake/actions/runs/49655684063/attempts/1) hit a package repository error during Chromium setup. A WebKit check missed the brief gap between Reid and Tamsin at the pier. Both passed on the unchanged revision. The browser results account for 1,584 passes and 24 scheduled skips. The verified archive has SHA-256 `6ade61f64e8359640ef2f7f6b6e92b4187c7f00047696e84f146117eaf20480f`. Its HTML, offline manifest and service worker matched the public game at 00:45 UTC. The correction requires no further game deployment.

## Phone HUD and SQL Boost

**Published and verified on 2026-12-15 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`9694b4bc0a2e253d472bac545d95402792191b78`](https://github.com/caseyschindler123/Brasswake/commit/9694b4bc0a2e253d472bac545d95402792191b78). Casey approved the exact archive from [full verification, attempt 2](https://github.com/caseyschindler123/Brasswake/actions/runs/49485048398/attempts/2). [Publication and hosted verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49525296165/attempts/1) passed all eight hosted checks.

The phone HUD keeps the scenery full width in landscape. Bag, Skills, Journal and Ledger form a two-by-two menu when space allows. Attack and Spark stay pressed during repeat attacks. Tap again to stop. SQL Boost shows an animated gold preview on eligible actions and steady gold diamonds for earned attacks.

The Local verification passed 1,169 core tests, 18 browser cases and eight release rehearsals. GitHub passed all 16 jobs with 1,572 browser passes and 24 scheduled skips. The two intermittent cases passed on the same archive. The retry retained 260 passes across those two groups. Character movement and the short animation sample can still affect test timing.

All 4,647 archived files matched the local build. The public HTML, offline manifest and service worker matched the package. Archive SHA-256 was `3c8661fe13c0ebe8799b3e6194e73a043b88a6bab399f3908b51250da8aebe9a`. HTML SHA-256 was `9f0bea3f38c728c9fe1a3a67876234282242bc2e17ecf719e9362090bfc911d6`.

The separate preview had physical iPhone feedback. Integrated phone checks used browser emulation. Verify status-bar clarity on a physical iPhone running the published version.

## Profession containers and the guided first day

**Published and verified on 2026-12-14 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) serves [`11b94455f421f98c19bc3208c118d46dc243b785`](https://github.com/caseyschindler123/Brasswake/commit/11b94455f421f98c19bc3208c118d46dc243b785). Casey approved this exact [verified package](https://github.com/caseyschindler123/Brasswake/actions/runs/49376159618/attempts/1) before [publication and hosted verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49396511725/attempts/1).

- The Bag opens five profession containers. Their tiers, books and bound pages survive death. Recover dropped tools and goods from the body. A household pays 100 gold per guide. Reports reveal habitat ranges and personal encounters add separate map markers.
- The introduction keeps the deletion field visible, explains Run, enlarges portraits and aligns Odalys’s name. Tamsin teaches targeting on the open quay. A correct independent query supplies five basic attacks including the first. Gull practice stays outside household mastery.
- Reid gives the first fishing kit and waits at the center of the hook meter. The first catch is a Harbor Sprat. One lesson opens the Bilge Vaults invitation. Finishing all five and saying goodbye lets Reid leave town.

All 16 verification jobs passed with 1,569 browser passes and 24 scheduled skips. Local checks included 1,167 core tests, eight release rehearsals and a byte comparison of all 4,647 archive files. The eight hosted cases passed for audio, offline cold reopen and restore, battle SQL, rival dialogue and Steal, Barrows healing and doors, the Tallyport rescue and dojo, portrait creation and draft recovery, and the exact working release.

Additional hosted checks used disposable 390×720 Chromium saves at separate checkpoints. They covered Reid’s gift, equipping, a zero-skill pier catch across reload, the Floor 1 objective, guide purchase, page binding, a saved lead with a range and no invented pin, Dock Cat practice, farewell and departure across reload, five-kit corpse recovery and shared workshop stock. Rare reunions used controlled local fixtures. Phone testing used emulation. The physical iPhone keyboard remains unverified.

Independent public checks at `2026-12-14T21:27:37.2523263Z` matched the marker, HTML including the game bundle, offline manifest and service worker to the verified build.

| Artifact | SHA-256 |
| --- | --- |
| Approved archive | `c2e6e9eddbf26192449fff3c4fb0b3b601f6fffbc4a18aad87fc6389b5d109f5` |
| Public HTML | `42e3a485b73dc6da52192e80cec6f3bb1a5e98c5aa74ade52e7202d14bfc7188` |
| Offline manifest | `40b661de88b6b26fe3653cc810a6445af01a40d524596a8448b20fc0f1f8e14f` |
| Service worker | `233da6486e8af8f727b4a8a69005db73f323ba332c69bf15e8cac43949009cd1` |

## Exact browser retries

**Verified and adopted on 2026-12-14 UTC.** Workflow revision `155edf812cd2734a6b60a681201a887ed50e02b6` passed [full verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49271943508/attempts/2) with 1,126 core checks, 1,542 browser passes, 24 authorized skips and zero failures. The retry ran one failed case and retained 129 passes in its group. The verified archive SHA-256 was `f2919429d20be676c8ff18fda16200ec777c006207a462616086cfd4edcab13d`.

The release process confirmed identical live contents and skipped publication. At `2026-12-14T13:00:55.918Z` the marker, HTML, offline manifest, service worker and game bundle still matched [the gameplay release](#sql-mastery-combat-and-world-balance) at `11409ee012691af4bbd0a6afd30f60499fb79e1e`. Public HTML SHA-256 remained `7aabe3312e25a57f2f54e56ae1dbc876a514046442c6423851e2cf0e0a875e83`.

## SQL mastery, combat and world balance

**Published and verified on 2026-12-14 UTC.** The [public game](https://caseyschindler123.github.io/Brasswake/) reported source `11409ee012691af4bbd0a6afd30f60499fb79e1e`. Independent checks at `2026-12-14T10:50:15.314Z` matched the public marker, HTML, offline manifest, service worker and game bundle. The verified archive SHA-256 was `1ff501285aa8b4eea9f4a6db3e687d40bc788aaa925a034e1239c6d5d1d8eebe`. The public HTML SHA-256 was `7aabe3312e25a57f2f54e56ae1dbc876a514046442c6423851e2cf0e0a875e83`.

- SQL learning and the Ledger are shared across a household. Profession skills determine what work is available and its chance of success. Tamsin’s introduction and beginner practice remain separate from assessed mastery.
- Combat uses five-attack sequences, independent healing and a gold highlight on boosted ready actions with a reduced-motion alternative. Individual creature stats and the progression audit cover 3,752 placements and exceptions.
- The portrait controls leave more room at the top. All eight regions were surveyed for mountain alignment. Fishing highlights now follow current casting eligibility and move smoothly with the player.

[Full verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49223274061/attempts/3) passed 1,125 core checks and 1,542 browser cases with 24 authorized skips. [Publication and live checks](https://github.com/caseyschindler123/Brasswake/actions/runs/49268335393/attempts/1) passed 8 hosted cases.

The portrait review used emulation. Physical iPhone testing and full-length human balance sessions remain unverified. No character wipe or special migration shipped. Interior minimap tracking and the remaining riverfront building question were deferred.

## World hunting and settlements

**Published and verified.** Publication date 2026-12-13 UTC. The public marker reported `607eee041e0ce737c9fc8abf8f392aaf4132e7b1` and the independently retrieved HTML matched at `2026-12-13T14:46:31.763Z`. Published archive SHA-256 `35bad7dbe192a642f6ca034988398b8cfb1400679a4aa8f883cea8e6fda50262`. Public HTML SHA-256 `b0fde9f80f5047d0a502f6cde5d7d13884278cace6168370d154abf1ac3c7fb5`. [Publication run](https://github.com/caseyschindler123/Brasswake/actions/runs/49123299231/attempts/1)

- Eight dungeons now have 32 distinct floors, 64 repeatable salvage chests and 32 optional town return pads. Deep districts support repeatable hunts and rare finds. All eight entrances have measured approaches, sills and landings.
- Fourteen active camps replace the earlier 24-site layout. Smugglers’ Cove has a playable ship with two gangways. Four Fords moved to the southern lake outlet, with public approaches to its bank, card room and dojo. Northern regions blend their visual terrain and weather across the Aldermoot, Highwatch and Kell routes.
- Query instructions expand and collapse while keeping the draft and controls available. Tapping the playfield task opens its Ledger entry, and Untrack leaves the task available. Reid leads to a physical teaching garden beside Quay Street with the public lane kept clear. Tamsin’s first gull instructions open after movement settles. Chandler’s house occupies a dry parcel.

Full final verification passed 1515 browser cases with 24 registered skips. Local evidence includes the complete selected core and the revised native tutorial, dwelling and entrance checks on all three profiles. Eight standard hosted checks and five additional public expansion probes passed after deployment. [Final verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49108634546/attempts/1)

On a 390×720 emulated phone the one-hour Split Weir trip collected loot from 31 kills, with zero deaths and 25 repeat acquisitions. Two target selections used a fallback. Frame gaps in that run could not be attributed to the game, automation or the shared host. The paired town repeat had no one-second frame gaps. Physical-phone performance remains unmeasured.

## Shared menus, SQL learning and field play

**Published and verified.** Publication date 2026-12-12 UTC. The public marker identified source `9ec3f7d30530a3bbf5fc068465c3e46bca26e81d`, and the independently retrieved HTML matched at `2026-12-12T07:36:48.787Z`. Published archive SHA-256 `e1d2b52dd93d7071f2b4f2445857be90ceef61a65f5bf6d850e8dcd6506d74d0`. Public HTML SHA-256 `dc06f86748af3852f17f5baac8bfaa963a8069dc645c6677712e3a640bf8d216`. All eight hosted checks passed, including the full download, cold offline reopen and save-file restore. [Publication run](https://github.com/caseyschindler123/Brasswake/actions/runs/48947410011)

- The equipment sheet uses a larger worn-character view and shows equipped art only in occupied slots. Tap and drag share equip and unequip rules. Weapon details place Equip, Insure with its fee, and the shared help button in one compact row. Parent navigation sits next to detail titles. The Bag, merchant, character, Sandbox and Ledger layouts use the reviewed portrait and landscape patterns.
- Each SQL concept is learned once and remains available across professions. Profession skill determines available work and success chances. The Ledger keeps SQL results and profession outcomes distinct. All four new-character professions completed the guided day locally, and both older routes continued through Tamsin’s farewell.
- The next task sits over the game, and its arrow points straight to the selected destination. Aggression activates at the start of play. Tamsin starts important conversations when their saved conditions are met. Contact labels have steadier placement, and experience stays visible longer. Fishing uses a silent 1.5-second hook sweep. The release also updates skiff charters, farming, taming, and the live card room.

The initial local preflight missed older walkthroughs affected by the changed controls and guide timing. Under the protected repair comparison, 90 fresh browser checks passed, 1,389 earlier passes were retained, and 24 registered profile skips were reconciled. The exact package passed the final core and coverage gates. Screen checks used emulated phone profiles and portrait and landscape captures. [Full parent run](https://github.com/caseyschindler123/Brasswake/actions/runs/48934308854) · [Protected comparison](https://github.com/caseyschindler123/Brasswake/actions/runs/48944924390) · [Final verification](https://github.com/caseyschindler123/Brasswake/actions/runs/48946506514)

## Guided play, fishing and town usability

**Published and verified.** Publication date 2026-12-11 UTC. Verified public source 73b6336dcea80368af3d1ff978a3d6acac5c3f75. Public marker matched the exact source and HTML at `2026-12-11T13:14:07.430Z`. Candidate HTML SHA256 e799a5ecf6a35139340c8bcc062272ae4ad0feabd5f048a32b0a7ca17c4b75bd. Published archive SHA256 dc28d269d68b4cdc716f6fcb40dda17a3041e96699c13d9a1d9efe05b016edb8. Public HTML SHA256 e799a5ecf6a35139340c8bcc062272ae4ad0feabd5f048a32b0a7ca17c4b75bd. [Publication run](https://github.com/caseyschindler123/Brasswake/actions/runs/48789423660)

This scoped release continues published Eightfold `d30183253184d306e0228876e835cc558cbc23b2` and documentation closure `cb366c414f111142cc74e911a735d0b508fd081e`.

- The original fresh route accepted one surface victory, then continued through weapon sale, more dojo training, banking, the pier, cellar and road farewell. The revised route gives Odalys an independent ranked-return objective and sends the player straight to Tamsin’s three Harbor Gulls. She teaches name selection, approach and Attack before combat. The third victory leads to her once-only weapon gift, equip and sale of the captured original weapon. Reid accompanies a real activity before Tamsin introduces the local dungeon, recommends training and leaves. Later Reid lessons and cellar practice remain optional. Historical late-guide saves keep their checkpoints. Free practice, ranked bouts, sponsorship and paid tournaments retain separate requirements. Gull deaths lose the smoke effect.
- Each character can select a Ledger task to track. The tappable preview above play shows the current instruction and gull counts through 1/3, 2/3 and checked 3/3, then directs the player to Tamsin. The arrow follows the selected destination or usable entrance. Conversation dots represent a pending exchange. Native controls cover overlapping people, task switches, interior travel and restored saves.
- The fishing rod uses the normal Weapon slot and appears during walking and running. Gear selection retains owned weapons. Its subtle five-tile water arc appears while equipped, and active patches remain visible beyond casting reach. New hook sweeps take one second after the five-second bite wait, followed by the existing 1.5-second reel. Saved casts retain their recorded timing and settlement safeguards. Shared Bag, equipment and shop details expose stats, bonuses, restrictions, weight and equipped state. Repeated menu and Field Book actions use consistent placement and sizing.
- The harbor tower has its diagonal presentation and solid cargo footprints. The Brass Anchor and Harbour Workshop sit back from the river with saved-position recovery. The audit checked 272 parcels, 195 entrances and 17 standalone buildings. All 33 estate blueprints rejected wet sites, and 132 saved-estate cases retained contents and access through recovery.
- Two measured pacing repairs bound failed surface-traveler searches and skip interior raster work for entirely offscreen town windows. The traveler comparison retained all 80 paired route results. Same-hardware, opposite-order journeys and fishing-overlay measurements are recorded in the original review.

The selected final candidate is `c7bbd844c6aae60ad7ff6e9631410d4a5e4d1baa`, a direct child of `0e9414b5`. Its saved-loot fixture awaits queued Tamsin dialogue and successful portrait readiness before reload. Developer checks passed all three profiles. The original review covered controls, developer seals and the earlier Reid-follow and named-contact repairs.

| Full run | Core passed | Browser passed | Approved skips | Failed |
| --- | --- | --- | --- | --- |
| [48692440971](https://github.com/caseyschindler123/Brasswake/actions/runs/48692440971) | 1,027 | 1,446 | 24 | 3 |
| [48708732031](https://github.com/caseyschindler123/Brasswake/actions/runs/48708732031) | 1,027 | 1,434 | 24 | 18 |
| [48733324275](https://github.com/caseyschindler123/Brasswake/actions/runs/48733324275) | 1,027 | 1,451 | 24 | 1 |
| [48749881897](https://github.com/caseyschindler123/Brasswake/actions/runs/48749881897) | 1,027 | 1,451 | 24 | 1 |
| [48798557100](https://github.com/caseyschindler123/Brasswake/actions/runs/48798557100) | 1,027 | 1,450 | 24 | 2 |
| [48823358770 attempt 1](https://github.com/caseyschindler123/Brasswake/actions/runs/48823358770/attempts/1) | 1,027 | 1,330 | 22 | 1 |

The last attempt also lacked 123 WebKit cases after setup returned HTTP 403. The WebKit job passed on attempt 2. The parent run retained the desktop migration failure.

The original review recorded failure evidence and seals.

The rod audit on `5244aa20` covered 24 native touch cases across both standard bodies, six actual outfit families and both gaits. Each case observed eight bearings and 24 gait indices in aggregate. Review covered 192 movement crops. Four doorway crossings and two desktop checks passed. Exhaustive bearing-by-phase combinations, accessories, alternate body widths and every-frame video review remain outside that evidence. Physical-phone performance remains unmeasured. Emulated WebKit retains cold hitches, and the isolated window comparison slightly increased whole-journey p95. [Carry evidence](character-assets/measurements/2026-12-08-fishing-cast-fit.md#exact-source-native-carry-audit)

Publication attempt 1 passed seven hosted journeys and failed import’s 15-second click deadline. The trace subsequently showed completed import at 16.799 seconds. Attempt 2 skipped reupload, passed import in 40.4 seconds and failed the rescue doorway, again ending 7/8. Seeded controls reproduced jamb contact and showed native centering succeeds, while missing inward input fails. Both original attempts remain failed historical records. [Publication history](https://github.com/caseyschindler123/Brasswake/actions/runs/48789423660)

Published runtime 73 passed full run 48774143928 attempt 1 with 1,027 core checks, 1,452 browser cases and 24 registered skips, with zero failures or retries across all 12 browser jobs in 94 minutes 9 seconds. Its archive was independently hashed. [Completed gameplay full run](https://github.com/caseyschindler123/Brasswake/actions/runs/48774143928)

All eight actual public journeys passed with repaired harness `644982f7` against published runtime `73b6336d` and HTML `e799a5ec`. Local Windows locked Chromium with one emulated-phone worker passed in 9 minutes 0.3 seconds, with zero skips, retries, errors or unexpected results. Public acceptance was recorded at `2026-12-11T14:01:28.280Z`. The complete report `hosted-fixed-public.json` has SHA256 `e3e514ff280d995ee0efcf64d1043c8e2baf396a8f88fc52fe4eb55267bcfaac`. Current combined verification passed the required diff and saved-loot case under seal `337ee3101f8b3e0b465804cbb04042f6beff0ac7696ee8c8d6932a11fb7984eb`. Full run 48844979507 attempt 1 started at 18:13 UTC on `c7bbd844`. All 16 jobs passed. The twelve browser jobs recorded 1,452 passes and 24 registered skips. [Current full run](https://github.com/caseyschindler123/Brasswake/actions/runs/48844979507). The independently verified candidate archive SHA-256 was 2b0609e9b4439ddeb79a42ecb6ce2a376e369b0855a706b70b85b01a1daa91d7. The release owner promoted the verified revision and closed the queue entry. The release tool confirmed identical live contents. Public evidence retains harness `644982f7` and its Windows runner. Its exercised entry points exclude the three later fixture repairs. Original GitHub publication attempts remain failed.

## Eightfold first-play and release verification

Published December 11, 2026 UTC at `d30183253184d306e0228876e835cc558cbc23b2`. The public release marker and served HTML identified the approved game. The HTML SHA-256 was `d3d68f4fa08b30dfd29a25ef73ecf5e8a2cbef1326515fdbfbc788bcdbe2c4bd` and the verified game archive SHA-256 was `b141bd3fbe5990fb7a5acb439349672cea143036af42898fcbdea7a7a9a5bead`. [Publication run](https://github.com/caseyschindler123/Brasswake/actions/runs/48685552984)

- The release includes the first-play dialogue and dojo work, practice SQL, Bag and book interactions, and bridge and navigation corrections. The in-world performance work requested in the December 9 play notes belongs to the following gameplay batch.
- All 1,014 core checks passed. The three browser profiles accounted for 1,428 scheduled case/profile combinations across 12 parallel jobs. There were 1,404 passes, 24 approved profile skips and zero retries or failures. All 16 GitHub jobs passed in 75m 29s. The phone profiles used emulated devices. [Verification run](https://github.com/caseyschindler123/Brasswake/actions/runs/48674100517)
- The public check on the deployed game confirmed the speaker, portrait and both reply controls at 390×720. Enter activated the scroll cue at 390×195, and touch worked after resizing. The browser loaded the verified HTML and reported zero page errors. The first official public smoke attempt confirmed the HTML but could not launch Chromium for its eight journeys because the install and test processes used different browser directories. [Hosted check](https://github.com/caseyschindler123/Brasswake/actions/runs/48685552984/job/149647914999)

- On December 11, all eight original public cases passed on GitHub in a 6m 21s recovery against the same published package, with zero retries or skips. They covered sound and saved settings, offline download and cold reopen with save-file restore, battle grading, rival dialogue, Barrows healing and traversal, rescue through the dojo, character creation and resume, and ordinary play. The verified tag points to `d3018325`. A separate Windows replay passed five of seven attempted journeys. Two reached the boat controls just after the fixture’s 15-second expectation, at 15.145s and 15.210s. The Windows offline case was deferred because of disk capacity. [Official hosted recovery](https://github.com/caseyschindler123/Brasswake/actions/runs/48688496247)

## Reid Wagner, outdoor lessons and coastal exploration

Published December 8, 2026 UTC at `66fdd516c1f1567a266e970bd5fbfb7294b2f2b9`. All 17 applicable jobs passed, including 12 browser jobs. The checked public receipt identified that source. The independently fetched HTML matched SHA-256 `3b7ecf1302eafd17f28a5ab16f193d29dcaacce43638dafbb2532ca106f653df` at `2026-12-08T23:01:13Z`. The deferred game script matched SHA-256 `9d9100e8d32e66014b58c741ac7d74e12953670eee3e4716aecbb8ead3b176b1`. [GitHub Actions run 48155446202](https://github.com/caseyschindler123/Brasswake/actions/runs/48155446202)

- Two fresh guests played from the public title through Tamsin’s cargo lesson and Odalys’s dojo. Desktop Chromium and 390×720 WebKit each reached Reid at the nursery, watered teaching row 2 using SQL, opened the Dock Cat’s illustrated entry, bought two skiffs and sailed one to the skerry. After reloading, each guest kept the same character, the damp row, the cat entry and both original boat IDs at their separate berths. Both completed the journey with zero observed runtime errors by 23:06:25 UTC. All 112 public guide plates and the approved Reid portrait matched their source files by SHA-256.

- Native Chromium play earned the opening and Odalys checkpoints on `9737bd23`, then completed all four lessons with the same character on `9c28358f`. An ordinary reopen on `c6952aad` retained the draught, damp teaching row, equipped rod and personal Harbor Sprat record. The final workshop exercise reads the displayed pattern from `workshop_recipe`. Its verification is separate from the earlier native brew. A controlled trip restored two skiffs and their independent chart waypoints after a 387-tile voyage.

- Illustrated books retain household entitlement and character-specific encounters. The expanded ecology has 56 fish, 24 mushrooms and 32 other harvestables. The generated-world audit checked their habitats. The approved Reid portrait and guide plates were reviewed in game. Phone checks used WebKit emulation. Physical iPhone input and performance remain unverified. After a cold reload, an unpainted chunk can briefly appear green before the skerry and water textures load. The final captures show the settled terrain. Native play sampled species and regions, with the full catalog covered by habitat and availability checks.

## Marigold timber sides

Published December 8, 2026 UTC at `e5f7edf77d8f6a004ed7c0968ae53855253dc7ba`. All seven applicable quick-publication jobs passed. The public HTML matched SHA-256 `82ec07e28f7f0814f84bd0acda8b14c5514a8bd035f87578a5d8cb0cf44c86ce` and the deferred game script matched `7652b74f9661646af167db30432612995529484ad9b53c1b45b495cb6625c33f`. Independent hosted checks ran at 18:03:37–18:04:56 UTC, with a final identity verification at 18:05:17 UTC. [GitHub Actions run 48124562378](https://github.com/caseyschindler123/Brasswake/actions/runs/48124562378)

- Two disposable Chromium journeys used normal player input at 390×720 and 1280×800. Both completed rescue, walked the deck, met Tamsin, submitted the cargo SQL, reached the gangplank checkpoint at `[15,18]`, and reloaded. Crossing reached the dock at `[288,931]` and opened Tamsin’s welcome naming Odalys. The journeys ended at the dockside welcome. Opened captures at both sizes confirmed the timber side, rescue rope and clear gangplank opening. Phone coverage used browser emulation. [Marigold deck art](03_ART_STYLE.md#marigold-deck)

## Level-based progression and illustrated human combat

Published December 8, 2026 UTC at `24aa71f52ec057d5c659cc8a64b426093d70b6b8`. All 17 applicable jobs passed, including all 12 browser jobs, Pages and the verified-build record. The full release recorded this commit under the `brasswake-fully-verified` tag. [GitHub Actions run 48096514157](https://github.com/caseyschindler123/Brasswake/actions/runs/48096514157)

- Independently checked the public receipt and served bytes at 17:52–17:53 UTC. HTML SHA-256 was `147a66f8b36ec8bf11260d61ef4705a60a4015794e1bbdfef3d82546d73911e0`. The deferred game script matched SHA-256 `b88bfe7187603de89e434e6d5c06dc59258e42d6311409f889b225d3823763b5`.
- The public 390×720 journey opened three empty worlds with five synthetic historical save keys intact. A real SQL cast caught a Harbor Sprat, awarded four XP, and reload restored the new save. The guided Marigold replay showed both of Tamsin’s Hero lines and the Ledger guidance while the character remained at zero XP. These checks used disposable saves in browser emulation. Physical iPhone behavior and performance remain unverified.
- This release introduces outcome-based levels and point allocation, a separate save era, a household SQL Ledger for combat and professions, and guidance for the first earned level. It also integrates the illustrated human action bank and controlled ambient dojo contact. Prepared tests cover signature use, wardrobe and combat actions. Modeled combat and profession pacing remains separate from observed human completion times.

## Building Access

Published December 7, 2026 UTC at `5e2559bff8f903b24931ba4c905ae6fe34496eed`. All seven applicable jobs passed. The quick publication ran from 14:12:57 to 14:19:28 UTC (6 minutes 31 seconds). Hosted checks passed on the exact build and covered playable entry and persistent audio controls. The public receipt and independently fetched HTML matched SHA-256 `ab7768673597291d3b8ee65a1e7e294d8b4a6a825585cd38f85c1ccde72eae6b`. [Quick publication run 47839208245](https://github.com/caseyschindler123/Brasswake/actions/runs/47839208245)

- Doorway trim and reveal cues follow the actual opening. Interior walls and substantial furnishings block movement at their painted footprint. Stairs use directional entry, tread clearance and a separate landing check. Dungeon checks cover substantial fixture bases and reachable bypasses.
- The final local integration passed full core verification, all 84 directed crossings on 42 public flights in desktop and portrait Chromium, and the 17 multi-storey estate blueprints plus a saved furnished Manor on desktop. Route audits reached all 41 flagged endpoints through the actual movement checks. Browser checks included opening wall charts from their painted faces, including touch, and the measured Tallyport west rail. Phone results use emulation. Physical iPhone performance remains unverified.

## Overnight Iteration

Published December 7, 2026 UTC at `ea38cb1158ea00c8ae0b0201bdf1e4882e23f68c`. The full publication ran from 10:54:18 to 12:11:18 UTC (77 minutes). All 17 applicable jobs passed, including 12 browser shards, Pages and the verified-build record. The public receipt and independently fetched HTML matched SHA-256 `ddecde51bbb826729de8c802e542f537e8e7afd0af0e316545544c28738215b1`. The `brasswake-fully-verified` tag points to the same commit. [Full publication run 47804735023](https://github.com/caseyschindler123/Brasswake/actions/runs/47804735023)

- Public furnishings reached all 223 registered floors after the Tallyport chart loft, Kell Readers’ gallery and Four Fords Waystone pilot. The register includes stock furnished residences and excludes player houses, closed exterior lots and non-walkable openings. New player houses start empty. Regional woodworkers sell furniture, and placement, pickup and recovery preserve item identity, ownership and quantities.
- In two local desktop WebKit rounds, the narrow patch improved repeat-walk p95 in Haverly (78/82 → 73/73 ms) and Tallyport (75/78 → 72/72 ms). Brackwater stayed within 1 ms (78/76 → 79/75 ms). Tallyport’s worst intervals increased (94/135 → 158/145 ms), and every candidate interval in these rounds exceeded 50 ms. Physical iPhone 14 Home Screen behavior, performance and sustained 60 Hz remain unverified.
- The first diagnostic overlapped an active source sibling and hit a WebKit cache-path error during bootstrap. The repaired validator passed the exact cases in three parallel diagnostics during the final full gate. [First diagnostic 47802116422](https://github.com/caseyschindler123/Brasswake/actions/runs/47802116422), [Ferry 47804771561](https://github.com/caseyschindler123/Brasswake/actions/runs/47804771561), [Housing 47804768848](https://github.com/caseyschindler123/Brasswake/actions/runs/47804768848), [Dungeon, dojo and travel 47804771111](https://github.com/caseyschindler123/Brasswake/actions/runs/47804771111)
- Quick deployment timings were measured locally. Mobile quick publication through Pages remains untimed. The daily 09:20 UTC cron is configured. Its execution has yet to be observed for this release. Release modes and recovery
- Five postdeploy audits found no newly unused whole image files. All 3,040 tracked game image paths and blobs and 3,150 packed manifest entries matched the First Steps baseline. The renderer audit included dynamic regional atlas cells, shared venue fittings, the Four Fords catalog and legacy homes. The audit covered whole files. No images were deleted.

## First Steps

Published December 7, 2026 UTC at commit `a21c46e38fb094f3a4771a5a4beb0561d512550f`. Hosted verification completed at 07:49:17 UTC. The public receipt and independently fetched HTML matched SHA-256 `5b33e0f992461cbed4b8d4470a80c5772315c3d682e671d1a96eabcb8dd64cad`. [GitHub Actions run 47758522089](https://github.com/caseyschindler123/Brasswake/actions/runs/47758522089)

- Scope, core, build, all 12 browser jobs and Pages passed on the successful attempt. All eight hosted checks passed on the same commit, including the rescue through the visible dojo flow, battle SQL, audio controls and offline cold reopen with save restoration.
- First Steps brings the diagonal Marigold crossing, the cargo query, the painted dojo demonstration and the independent dummy exercise into one guided sequence. The guided return teaches a single alphabetical sort and awards the four starter techniques. The entrance guardian uses the selection forms taught that day. Creation keeps the name field in view during keyboard edits and uses consistent hairstyle labels across skin tones.
- The release adds paved-wall clearance for routes and conversation, steadier town rendering, restored gallery depth, and furnished regional interiors. The eight interactive map charts sit on reachable wall planes. Local interior review covered the Tallyport pilot and all 198 remaining regional floors.
- Phone checks used browser emulation. Native iPhone keyboard behavior, installed Home Screen behavior and physical-device performance remain unverified. Browser timing samples still show cold-frame spikes. Sustained 60 fps remains unverified.

## Regional towns, households, dungeons and creature motion

Published December 6, 2026. The release is `cd398a2af36725bfbe6f4022e020a638c2cef1d0`. The served HTML matched SHA-256 `8c0fc510948829011c1446d30267540788f884b9f9ff8642229c03c5d61d8e9e` at 17:31:28 UTC. Hosted verification completed at 17:35:04 UTC. [GitHub Actions run 47672223587](https://github.com/caseyschindler123/Brasswake/actions/runs/47672223587)

- Scope, core, build and all 12 browser jobs passed on the full attempt. Hosted verification completed on the same commit on attempt two, reusing the successful upstream jobs. It covered standard entry, an arrival and dojo lesson, battle and SQL, persistent audio controls, and offline download, cold reopen and save restoration.
- The release delivers the eight measured town walks, working regional architect shops and revised street signs, shutters and interiors. Household grounds stay open. Existing paid plots and stable assets carry forward. All eight dungeons received revised materials, water frontage, supports and stair portals. Illustrated creature work covers the approved Guard and Ashwing drawings and the essential roster.
- Local review used a 145-frame town, household and dungeon catalog on an earlier integrated build, followed by targeted checks of later changes. Phone coverage used browser emulation. Physical-device performance remains unverified.

## Diagonal world and character entry

Published December 5, 2026. [GitHub Actions run 47521349232](https://github.com/caseyschindler123/Brasswake/actions/runs/47521349232) verified and deployed `dd1c3d9ad05c106d7fde85aaeeb61aed2e25608a`. The batch record covers the four projects, art retirement and checks.

- Core and all 12 browser jobs passed. Of 1,113 browser cases, 1,111 passed. The full household catalog ran on desktop and skipped the two emulated phone profiles by design. The aggregate, Pages and all eight hosted checks passed. Two earlier candidates failed browser checks and were never published.
- At 13:59 UTC, independent public verification matched HTML SHA-256 `62a9c0e63c33094d0ccd70dd7f519f7e013e86ebec1fa7829019be6eef97a6f6` and bundle SHA-256 `3bc00705c3e1497dddce44d77b4ec60d81a77714978b331ea7c00b4ad80ae296`. Inspected standard character setup and the corrected Ice Halls Bucket Winch view at two zoom levels. An occupied cottage kept its pony and planted oats after reload. The household and dungeon checks used prepared local saves on the public game.
- Eight uninterrupted expeditions passed across two local builds with trained characters. Sealed Stacks Floor III remains difficult. Crowded scenes were slower in WebKit. Mobile coverage used emulation. Physical-device performance and a full replay of the historical source art archive remain unverified.

## Tallyport streets and interiors

- Published `25bd260a886ccd474af518f51772531ce68083f8` on December 5, 2026 UTC. Core, all 1,068 browser cases across 12 jobs, the aggregate gate, Pages and all eight hosted checks passed. Independent public verification at 04:48 UTC matched HTML SHA-256 `4d85cbded3c581618de194e9dc7f82e9a486795346c010fae5de792eec47fc37`. [Release Actions 47473069771](https://github.com/caseyschindler123/Brasswake/actions/runs/47473069771)
- The live walkthrough entered the dojo, took the west rail to the smaller gallery, restored the saved upper-floor position and walked back down. It also used both bank stairs, tapped the projecting Card Room sign, entered its east door, checked the crowded interior and confirmed the Town chart stayed top-down. Opened public screenshots of the dojo, east door, quay, occupied room and chart. The accompanying arm-material correction matched 96 public player and NPC render pairs. Mobile tests used browser emulation.
- In the matched Windows WebKit casino walk with eight occupants, frame medians went from 40 ms to 30–31 ms and the 95th percentile from 55–59 ms to 48 ms on the released game code. See [Town design methodology](TOWN_DESIGN.md).

## Tallyport camera, visibility and harbour

- Published `05884c0ad8d576f682548974bfac3d42342f84cb` on December 4, 2026 UTC. The full core suite and all 1,062 browser cases passed across twelve jobs. All eight hosted checks passed, including the zoomed walk from the arrival pier to a dojo lesson, settings persistence and offline save restoration. [Release Actions 47373820644](https://github.com/caseyschindler123/Brasswake/actions/runs/47373820644)
- Independently verified the served HTML SHA-256 `caad1cc002d7d6d7f1641cce102fae438ab734fa9f658a1531dacc678fec05a7` and the game bundle it references. Visual review covered 390×720 and desktop layouts. Pinch checks used browser-emulated mobile input. Physical iPhone testing remains unverified.

## Measured Tallyport town and harbour

- Published `cb47d3e81496b0f19a813ab33c4c2017d168f2f0` on December 4, 2026 UTC. The full core, all 1,044 browser cases across twelve jobs, the aggregate gate and Pages passed. All eight hosted checks passed, including the public pier-to-dojo walk and sorting lesson, cold offline start and save restoration. [Release Actions 47311532731](https://github.com/caseyschindler123/Brasswake/actions/runs/47311532731)
- At 11:20 UTC, the public receipt, HTML SHA-256 `e4114401e682b8a9a5045007275a783b2feb858c3683756ca7c70db79c918faf` and versioned game script matched the release. A rebuild using the source line endings from Git reproduced the public HTML hash. The town has 18 surveyed parcels, 24 floors and six working stair connections. Desktop and 390 × 720 checks covered the wall sections, inset dojo gallery and vegetation around occupied buildings. Phone checks used emulation. See [Town design and dimensions](TOWN_DESIGN.md).

## Equipped paper dolls

- The approved bent-elbow pose reached Pages with Tallyport on 2026-12-04 at `cb47d3e81496b0f19a813ab33c4c2017d168f2f0`. Core, all twelve browser jobs, the aggregate gate, and all eight hosted checks passed. The public HTML matched SHA-256 `e4114401e682b8a9a5045007275a783b2feb858c3683756ca7c70db79c918faf`. [Release Actions 47311532731](https://github.com/caseyschindler123/Brasswake/actions/runs/47311532731)
- The arm atlas matched the production source. A 390×720 Chromium replay in the public Bag equipped an Iron Sword, reloaded the same equipped appearance, then restored the original empty hand on unequip. The twelve body/outfit fittings and 24 primary items were also checked locally across skins and builds.

## Monster families and larger hunting camps

- Published `8576bf32ba212f670f11dd6fde8a6eebed2a462b` on 2026-12-04 after the estate walkthrough and its documentation landed. Full core, all twelve browser jobs, the aggregate and Pages passed. The first publishing attempt timed out during browser installation. The second published and hit the hosted offline-download deadline. The exact-commit retry reused the published build and passed all eight hosted checks, including download, cold offline start, and save restoration. [Release Actions 47254751723](https://github.com/caseyschindler123/Brasswake/actions/runs/47254751723)
- At 04:18 UTC the public release receipt, HTML SHA-256 `9cc446a20ddf45cde62df28e7609dc93cbff727a0a2a0531158d37c78db9f1af`, versioned game bundle and both new dragon atlases matched. The public phone replay loaded a saved character at the Dragon Roost, selected a Cinder Drake, and opened its Circle VI SQL attack. Local checks covered the 20 monster ratings, mixed dungeon pockets, map advice, both camp approaches, ordinary rewards, and save/respawn behavior. Phone checks used emulation.

## Square-on estate façades and Aldermoot Keep

- Published `885b8e107c1cf3b94b96dfe44a51dc594b092331` on December 4, 2026 UTC. Core, all twelve browser jobs, the aggregate gate, Pages, and all eight hosted checks passed on the first attempt. [Release Actions 47239512021](https://github.com/caseyschindler123/Brasswake/actions/runs/47239512021)
- At 02:35 UTC, public HTML matched SHA-256 `5e8cc25ef1f6f4a6c9c518e803cdcc72c35f452b4f9e890d230afb36fe289d85`. All 66 served closed and open-door assets matched the tracked art receipt and the offline manifest. A 390×720 Chromium replay restored the placed Tallyport cottage at (375, 977), 86 owned cells and the pony and marsh hart in separate stalls. The player walked through the front door at (377, 981) and entered ground floor zero with the yard visible. Reviewed phone screenshots from the public build and local screenshots from WebKit and desktop Chromium. Phone testing used emulation.

## Estate fence art and one-tile building setback

- Published `db005d94a34f811973e623699e3a1fba801936df` on 2026-12-03. Core, all 1,011 browser cases across twelve jobs, the aggregate gate and Pages passed. The first hosted attempt timed out after a slow browser install. The exact-commit retry verified the already published build and passed all eight hosted checks, including download, cold offline start and save restoration. [Release Actions 47203657535](https://github.com/caseyschindler123/Brasswake/actions/runs/47203657535)
- At 22:44:35 UTC the independent public replay matched HTML SHA-256 `4b94cab136204fe53f40194d444239af388d9e763ca869708fcc6fb8ea818a15`, the versioned game bundle, and both new fence images against the packed assets and offline manifest. A public save from the preceding release reopened with the same coastal house and land. The same site rejected a new house because one square of the required ring was water. A nearby build kept 65 owned tiles and a full dry ring, which was walked with the native joystick. Reviewed the live fence and local desktop view. Phone checks used browser emulation.

## Walk-in estates and coastal property

- Published `bb5991ef34d347a680344d152e38cf1594b1d444` on 2026-12-03. Core, all 1,008 browser cases across twelve jobs, the aggregate gate, Pages, and all eight hosted checks passed. At 20:35:13 UTC the independently fetched HTML matched SHA-256 `87e3d9ac31594f4f276bfa734fe78a9da3faecd7bf7ee2b2a09226599553380f`. The served game script and all 66 walk-in estate images matched their references. Each image was also present by hash in the 3,150-file offline manifest. [Release Actions 47182666208](https://github.com/caseyschindler123/Brasswake/actions/runs/47182666208)
- The release replaces the separate estate-room view with continuous walk-in buildings, including a 5×5 cottage and an 18×14 castle with three floors and a courtyard. Each of the eight towns has four individually illustrated blueprints. Coastal estates receive the same starter area as inland estates, with spare ground redistributed onto connected dry land. Existing estates refit when they fit safely and otherwise offer a free move with their saved farm.
- The public phone replay bought and placed a coastal cottage, walked and reloaded inside, bought only the dry squares from a drag crossing water, then bought and climbed the castle and reopened its third floor. Reviewed captures show the outside world from the cottage cutaway, the three-square shoreline expansion at 75 gold, and the castle's top landing. Local proofs covered all 33 closed doors, open doors and cutaways. Other local checks covered both castle descents, earlier save refits, free re-siting and animals saved in their stalls. The local release payload restored a third-floor castle save with networking disabled. Phone checks used browser emulation.

## Town estates, working farms and hunt progression

- Released `5dd8e144cfc0ad54cec356c98facd53e3d19a39e` on 2026-12-03 after the regional taming release. Full core and build, 999 browser cases across 12 jobs, the aggregate gate, Pages and all eight hosted checks passed. Hosted checks included downloading the game, reopening offline and restoring a save. At 11:21:50 UTC the downloaded HTML matched SHA-256 `f5594008186db3bfcc82f1596894ef88446eaeec5d55311383b39f26d9713d05`. The independently fetched versioned game script and all 36 estate art files matched their expected hashes. [Release Actions 47081994017](https://github.com/caseyschindler123/Brasswake/actions/runs/47081994017)
- The live game reset the disposable legacy estate once and kept the personal bank, household wallet and owned riding horse. The test bought a cottage from the architect, dragged its preview, placed a physical stall, harvested wild oats by SQL, tamed a prepared Four Fords pony sighting with the harvest and verified that the occupied stall and house interior survived reopening. In a separate seeded live encounter, Swordsmanship rose from 8 to 9 and a Wharf Rat yielded ten gold and one equipment drop.
- The release contains 32 town-style homes, Aldermoot Castle, working fenced parcels, physical stalls, tilled rows, quarry-matched progression, revised ordinary loot, the centred close seal and NPC-operated doors. Phone checks used browser emulation. Seven optional dungeon expeditions passed with the standard prepared mage. Tallyport passed on a better-equipped replay after the default run stalled in automated healing.

## Regional taming and the Field Guide to Creatures

- Released `8b428770961540a4fb548f4299b91f9ce220890b` after the phone-menu and Great Ledger release passed hosted verification. Core, all twelve browser jobs, the aggregate gate, Pages and all 8 hosted checks passed. At 05:15 UTC on 2026-12-03, the independently downloaded HTML matched SHA-256 `41d07f1f982ae983eeacf02b14fb7e6887d04a5d44fdad1586002f4b3ee91c8c` and the versioned game script matched its reference. [Release Actions 47032082780](https://github.com/caseyschindler123/Brasswake/actions/runs/47032082780)
- The guide has 36 tameable species and the encounters use 24 layered habitat views. The live game exposed all 36 guide entries and let a prepared household spend one dusk clover sprig to begin a Marsh hart tame, spend one to Soothe, resume the same encounter after reload, and record one stabled hart and its discovery. Local visual checks covered all 67 compatible animal and habitat pairs, including ground shadow contact. Phone checks used browser emulation. The independent replay used public release bytes through the Windows HTTP client after direct browser requests timed out.

## Phone menus and reading-first Great Ledger

- Released `bd65b229a860582049bdf6b876dc430b92667356` after the portrait release completed. Core verification, all twelve browser jobs, Pages deployment and eight hosted checks passed. At 03:56 UTC on 2026-12-03, the downloaded public HTML matched the release record’s SHA-256 `f9a96d946ee1d36f08cab8ee3dde6964db537ca189614c93a17f299e3305cef4`. [Release Actions 47021044555](https://github.com/caseyschindler123/Brasswake/actions/runs/47021044555)
- The live player flow opened Lessons, entered Sandbox with its keyboard closed, chose Write SQL and ran a query. Hosted checks also exercised Settings and offline save restoration. Local visual review covered 390×720 portrait, 844×390 and 720×320 landscape, and 1280×800 desktop. Phone Chromium and WebKit used emulation.

## Portrait and landscape phone play

- Released `742819be1901dc27e304e132f567cfd333a0f554`. The full core checks, twelve browser jobs, Pages deployment and eight hosted checks passed. At 01:19 UTC on 2026-12-03 the public release record and downloaded HTML matched SHA-256 `3f3841e1879a4b9f5f200fc984b87f4d1af77d9af561d540ae1fc859098b2b03`. The served manifest allows any orientation. [Release Actions 46996818795](https://github.com/caseyschindler123/Brasswake/actions/runs/46996818795)
- On the public game a new character started in portrait, entered a name, rotated into landscape and retained the draft through reload. Local portrait checks covered joystick movement, map and waypoint visibility, equipped gear and SQL editing across rotation. Visual review covered 390×720 portrait, landscape and 1280×800 desktop. Phone checks used browser emulation.

## Reviewed character art and farm horses

- Published `9bd271cb53dbba426964cc7173abcd1ee5e17e3f` on 2026-12-02. Core, all 981 browser cases across twelve jobs, the aggregate gate, Pages and all eight hosted checks passed. The hosted checks included downloading the game, reopening offline and restoring a save. The independently downloaded public HTML matched SHA-256 `60524f50da8a25109c5c2c5497314092b874e4f88c199b9ccabfad945b93f4a3`. [Release Actions 46975789470](https://github.com/caseyschindler123/Brasswake/actions/runs/46975789470)
- The release includes 71 named NPC illustrations, two examiner portraits, six fitted identities, the reviewed wardrobe and headwear, 24 weapon designs and four shields. Desktop and phone-sized Chromium reached Tamsin’s new illustrated dialogue through character creation. An independent public creation and Worn Gear check verified the standard and light women’s approved loose hair on the actual dolls. The two public atlases matched their approved hashes. Chromium and WebKit checks used emulated viewports.
- Farm horses use the painted mount herd in wild encounters, farmyards, the field guide, stalls and riding. The Pack Pony uses Tideglass Grey and the Cinder Courser uses Cinder Draft. On Pages, the Household Farm of a prepared homeowner showed Ember’s Cinder Draft coat. Selecting Ride drew that same breed under the rider and saved the assignment. Shop purchases continue to use personal horse ownership.
- The public offline manifest matched all 3,036 packed artwork hashes. A direct download verified 102 representative public files including every named portrait. All 196 replaced URLs from the preceding published manifest returned HTTP 404. Six additional obsolete source atlas paths also returned 404. The shared gear atlas and livestock sheet retain the current items and animals beside the removed tiles.
- The directional equipment ships on the existing combat bodies. The personalized attack and reaction body paintings that remain open are listed in the [motion register](character-assets/motion.md). The records the fits, source cleanup and local checks.

## Household farming and audio settings

- Published `072daa2ebd261b7848cdfffcdecea75004c531b2` on 2026-12-02. Core, all twelve browser jobs, the aggregate gate, Pages publication and all eight hosted checks passed, including the full offline download, cold reopen and save restore. At 19:09 UTC the independently downloaded public HTML matched SHA-256 `9dbdeb3012cf5ef9255f7b3deaafe60dbfdee5c15bb74e94274f188c211519eb` and the public release record identified the exact commit. [Release Actions 46929582626](https://github.com/caseyschindler123/Brasswake/actions/runs/46929582626)
- Skills → Settings → Sound adds independent volume sliders beside the switches, with 45% default music and 70% default effects. Footsteps gain 20% over the wilderness release. Local and hosted browser checks exercised adjusting levels, mute and reload persistence. Local visual review included phone landscape, a 390×720 narrow layout and desktop. Phone tests used browser emulation.
- The farm release includes household funds, plots, crop care, workers, eight markets, wild plants and creature seed drops, two illustrated guides, six tameable species and expandable stables. On the public build a prepared homeowner deposited 20 gold, bought the first plot and oat seed, sowed and watered it, and kept 4 household gold. The legacy garden and personal purse were checked after the transaction.
- Local browser play covered the first farm sale, the guide-to-mounted-hart journey, stable capacity and release, and lethal harvest save failure and retry. The oats-to-sale journey also passed with the normal game clock. Longer scenarios prepared home and travel locations.

## Wilderness camps and playtest fixes

- Published `b7ec178913a3e7aa206ea51d0e263e14cd0e80d7` on 2026-12-02. Core, all twelve browser jobs, the aggregate gate, Pages publication and all eight hosted checks passed, including the full offline download, cold reopen and save restore. At 13:33 UTC the independently downloaded HTML matched SHA-256 `4afa8c21f68b2753acc79226d6bd3044aaed824ada26351b05eb9c93d22302fd` and the public release record identified the exact commit. [Release Actions 46875849823](https://github.com/caseyschindler123/Brasswake/actions/runs/46875849823)
- Shipped 24 camps with individually painted landmarks across all eight regions, with five optional Circle III to VIII leaders. A fresh hosted character discovered Smugglers’ Cove by walking and submitted a lockpick query in the shared full-screen editor. Local captures covered all 24 camps at 390×720 and 1280×800.
- The world audit checked 1,507 raised rock silhouettes and 3,132 bridge deck tiles. Local movement checks covered mountain passes, solid rock faces and all four ferry routes in both directions, including Brackwater. The audio checks verified the footstep boost and independent controls. Phone coverage used browser emulation.

## Curated dungeon entrances and December gameplay

- Published `22223d4fdd0cfd33327a5aeae1d9f2bdef22c158` on 2026-12-02. Core, all twelve browser jobs and the aggregate gate passed. The live commit, game bundle, ten packed art files and HTML SHA-256 `0f9a2463f5eae23df195492b090f3ccd86f4edec6a325512ba40de37a3dd0068` matched at verification. [Publication Actions 46830210909](https://github.com/caseyschindler123/Brasswake/actions/runs/46830210909)
- The hosted run passed six of eight flows, including the full offline download, cold reopen and save restore. Two walkthroughs needed to use **Done** on the expanded map before reaching the underlying controls. Both corrected flows passed independently against the same live commit, covering the Barrows and the Marigold rescue through the Tallyport dojo lesson.
- Local browser checks entered and returned from all eight dungeons and verified dry paths around the footprints. The Sluice and Crystal Vaults also passed manual movement along the shoreline bypass. Additional checks covered dye pickup and migration, map expansion, timed road arrows, the compact bag and paperdoll drag. Phone checks used browser emulation.

## Aldermoot poker gallery and Capital Open

- Published with the [December gameplay release](#curated-dungeon-entrances-and-december-gameplay).
- Independent hosted phone Chromium verification covered the 28×15 casino, ten tables with 60 chairs and 16 seated patrons, the 12×4 opening, stair access, a 500-gold entry, and resuming the same hand on Monday. Phone and desktop checks of the release candidate covered all four weekday stakes, a final-table payout, street-facing elevation and the 32 MiB building-canvas limit. Phone coverage used emulation.

## Eight-region hunting progression

- Published `816d03f15a570e0c286b9ee02f8d8d8e9c273e08` on 2026-12-02. At 03:57 UTC the independent public check matched the commit, HTML and versioned game script. Hosted HTML SHA-256 was `4b28e8a658dd731e153cbb8815c9a31ed03cfc49f5bfc67237535d99ff564e6d`. Core, all twelve browser shards, the release aggregate, Pages publication and all eight hosted checks passed. Hosted checks included the full offline download, cold reopen and save restore. [Release Actions 46797256390](https://github.com/caseyschindler123/Brasswake/actions/runs/46797256390)
- Shipped open dungeon routes with rising difficulty, local hunting advice and waypoints, personal dojo ranks and Council qualification, dungeon-specific rare drops and the optional Aldermoot mastery encounter. All 32 simulated specialists beat the Council at a median skill of 96.7 after a median of 49 hunts. The standard browser checks covered all eight vaults in three profiles. The separate continuous expedition in Tallyport ended in death on Floor III, and the phone checks used emulation.

## MB-800 Mastery and MB-820 Mastery

- Published `8545aa1f4886ecc898a3233f91cfb5ffcea2daf3` on 2026-12-01. At 22:31 UTC the independent public check matched the commit, HTML and game script. HTML SHA-256 was `52a596941e9139acbe1712ae2e92e63597fc6a93c785b87ec9ce6823bb00295a`. The core gate, 930 browser cases, release aggregate, Pages deployment and hosted checks passed. [Release Actions 46748706743](https://github.com/caseyschindler123/Brasswake/actions/runs/46748706743)
- Played both exams at the published Tallyport casino with a disposable character. The functional consultant game recorded a missed answer and its source. The AL game resumed the same paid question after reload, awarded the correct answer, and retained its area score. Exporting and restoring into a fresh browser profile preserved both study histories. Local play covered all eight dealers, and the 185 distinct Microsoft Learn articles resolved. Difficulty is author assigned. Phone checks used emulation. No live Business Central tenant or AL compiler was used.

## Fixed conversations, selected Steal, touch recovery and dungeon exteriors

- Published `ff9a53bd36a6d56db5b472cd2fd5d9cded814ddd` on 2026-12-01. At 18:50 UTC the hosted commit, HTML and game script matched the release. HTML SHA-256 was `836f1930cdbc01860313fc1974a420f6fce0f967cf7de06c6e62bef647aae143`. The core gate, 927 browser cases and all eight public checks passed. [Release Actions 46700189272](https://github.com/caseyschindler123/Brasswake/actions/runs/46700189272)
- On the published game, tapping a rival’s name opened the fixed reading panel. Inspecting the prize and returning preserved the target. Steal opened the SQL prompt with that rival’s item. All eight outdoor entrances were visually reviewed and tested for entry, exit and recovery of a saved position inside their new terrain or building.
- Phone Chromium and WebKit checks displaced the document by 82 CSS pixels and verified the joystick, a world target and the map at their displayed coordinates. The native-keyboard check preserved a SQL draft during a 64-pixel pan and restored alignment on dismissal. Phone coverage used emulation. The intermittent behavior on a physical iPhone remains unverified.

## November 30 playtest interactions and combat

- Published `e3f4c9f8283e5f02389193ec47a4c52eeb55d813` on 2026-12-01. At 14:29 UTC the public HTML and game script matched the release. HTML SHA-256 was `734cf494544fbab2d87a06fc9a821d324e4ff541e8299152135fbaa31b3b6d17`. The exact-commit core gate, all 915 browser cases and all seven published-game checks passed. [Release Actions 46656617221](https://github.com/caseyschindler123/Brasswake/actions/runs/46656617221)
- On the published game, an injured character used a bandage, walked into the painted Barrows doorway, set a waypoint on the zoomed dungeon chart and walked back out. The public combat check opened the correct SQL solution and dismissed the result bar. Local checks covered rotation and actual tap coordinates in Chromium and WebKit, a running hero taking damage from two enemies, all 32 dungeon floors, the dojo gallery and all four first-day professions. Phone coverage used browser emulation.
- At this release the general question pools for Circles 0 through X contained **12, 42, 30, 17, 19, 28, 26, 22, 45, 6 and 6** examples, respectively. Circle I includes the 12 introductory examples. Seven Circle 0 examples qualify for beginner shore creatures. Guided encounters and scripted boss phases have their own selections. Current totals come from the [ordinary](../src/learning.js) and [advanced](../src/advanced_sql.js) catalogues.
- The [first publication](https://github.com/caseyschindler123/Brasswake/actions/runs/46639856096) exposed intermittent HTTP 503 responses while downloading the 3,108-file offline pack. The final release retries a temporarily unavailable file and verifies its size and hash. The hosted check downloaded the full pack, cold-reopened the game offline and restored an exported save.

## Continuous outdoor terrain and town surface scale

- Published `cf9eb34d3cd22c4cf1a02037b6b2b822633ce362` on 2026-12-01. The public HTML matched SHA-256 `c5e7fd1036fb08f77f7baea86d98c044c88c03a2960df5d562e09731a79ffc33`. Core and all twelve browser jobs passed. [Publication Actions 46606169331](https://github.com/caseyschindler123/Brasswake/actions/runs/46606169331)
- A fresh character revisited the three reported wilderness locations on the published game. Grass, sand and water blended through the former square seams. Directional input carried the character across exposed gray stone and stopped at the raised mountain face. Local appearance checks compared the new cobbles and boards with the character and preserved the original Aldermoot plaza scale. Phone checks used browser emulation.
- The first two hosted attempts reported an incomplete offline download. All six hosted checks passed on the third attempt against the same source. An independent run completed the public download using the in-game retry, cold-reopened the game with the network disabled, ran a SQL query and restored a character from an exported backup.

## Eight distinct towns

- Published and verified `d7fa847da3e4057eb078142ac540f38532d69bc5` on 2026-12-01. GitHub Actions passed the exact-commit core build, all 897 browser cases, Pages publication and all six hosted checks, including the complete offline download, cold reopen and save restore. The live HTML SHA-256 is `45925d393c5480b77a99445fe9400961a3f5e164d15db9464d25f367b90c8a56`. [Publication Actions 46580150223](https://github.com/caseyschindler123/Brasswake/actions/runs/46580150223)
- Eight different plans place banks, card rooms and civic buildings on public streets. Nine mainland links join through designated gates and the four ferry routes connect to the new streets. Local checks walked the 17 distinct road endpoints in both directions and reviewed each town at 390×720 and 1280×800. An independent public check matched the commit and HTML at 07:05 UTC, then used a fresh character to walk from the Marigold landing to Tallyport’s bank, take the ferry, and reach Reedworkers’ Hall from the Brackwater market. Phone checks used browser emulation.

## Regional adventurers

- Published `264fc00f7bc6ff1a2c5d17968f8effa7621cdf76` on 2026-11-30. Worlds have 128 named regional adventurers who travel, hunt, return with loot, sell it and bank the proceeds. Theft provokes a sprinting pursuit for up to 150 seconds of active play. Adventurers and players respect each other's creature claims. Exact-commit core checks, all twelve browser jobs, the aggregate gate, Pages publication and five hosted checks passed. At 02:57:57 UTC on 2026-12-01 an independent public check matched the served commit, bundled script and HTML SHA-256 `e82250b34c35f27a178419f548332c50e4993ac04b464e8b36a3bfb6df421a96`. [Publication Actions 46510222022](https://github.com/caseyschindler123/Brasswake/actions/runs/46510222022)
- Local playtests followed an unforced hunt through the Tallyport sale and bank deposit, a hunter through a dungeon staircase, and a Grandmaster into a floor-4 fight. A fresh character followed Iris Hale through Tallyport on the public game. Browser tests covered fatal encounters, replacement, theft, pursuit and both directions of creature ownership. Phone checks used browser emulation.
- The Actions run reports failure because the hosted copy reported “Download incomplete.” A focused recheck reached 212 of 358 MB at the two-minute cutoff. An independent public run with a longer wait downloaded all 3,108 files without an in-game retry. With the network disabled, it reopened the game in a new tab, verified a cached artwork hash, and exported and restored a character save.

## Four-floor dungeons, campaign economy and homeownership

- Published `3047ba2f18cad4e7357d1d7b31cfdade68952d42` on 2026-11-30. All eight dungeons have four floors, fixed opponents, story tables and daily deep vaults. The release adds the revised combat practice, hostile loot and deed prices, alongside chart controls, dojo galleries, timed NPC labels and continuous shorelines. Core and all 885 browser checks passed in both runs. At 18:00:55 UTC the live commit, bundled script and HTML SHA-256 `536e3a07ac31ed34a4cbd3b5b9afa723dc2737e24d25336c4d2bdd002b59e93d` were verified. The downloaded Actions artifact produced the same HTML hash. [Prepublication Actions 46458654727](https://github.com/caseyschindler123/Brasswake/actions/runs/46458654727) · [Publication Actions 46468986006](https://github.com/caseyschindler123/Brasswake/actions/runs/46468986006)
- Pages published and five automated hosted cases passed. The Actions run reports failure because Pages returned HTTP 503 for an offline asset. That image later matched its manifest hash. Independent public verification completed the 3,108-file pack with the in-game retry, then checked a cold offline restart, asset hashes, SQL, backup and restore. Seven additional hosted checks covered the dungeon stairs, one daily vault payout, bank debit, house contents, map controls, a restored dojo gallery and shoreline movement.

## Shoreline grass fade

- Published `fcc03511b460eb9314c7c81681dd76ffebc00cdc` on 2026-11-30 after the inventory weapon release. The terrain renderer now uses a continuous texture mask where grass meets sand. At 09:46:31 UTC, independent verification matched the served commit, bundled script and HTML SHA-256 `7e0984eed7c95aae2bc4cf7e0419137ad6f65b4ea7b1d8625ae115ff3a8fb62a`. [Actions 46377110006](https://github.com/caseyschindler123/Brasswake/actions/runs/46377110006)
- Core, all twelve browser jobs, the release gate, Pages publication and four hosted checks passed. Opened the shoreline captures from desktop and emulated phone CI. The same-source hosted retry left the Actions run red on rescue-to-dojo and offline download. The rescue-to-dojo scenario then passed unchanged on the public game. The first offline attempt received HTTP 503 for a background image. A later request returned the image with the manifest hash. An independent player flow used the in-game retry to complete the public download, opened the game with the network disabled, ran SQL and restored the saved Magery target from a backup. Local game tests were skipped at Casey’s request.

## Inventory weapon bonuses

- Published `9cd47cdd06f701395a49e2ca93449983b8112c3d` on 2026-11-30 UTC. The Bag shows creature-specific damage percentages directly. At 08:49 UTC the served commit, bundled script and HTML SHA-256 `dbf3167e6937df84dbfed3938d738f94b3cfc43491dddc320470b43ff19a9086` matched. Opening a staged axe in the public Bag showed “+7% damage to undead.” Phone checks used browser emulation. [Actions 46376317876](https://github.com/caseyschindler123/Brasswake/actions/runs/46376317876)
- Core, all twelve browser jobs, the release gate, Pages publication and five hosted checks passed. The Actions run ended red when Pages returned HTTP 503 for a glove image during the offline download. A later public request returned HTTP 200 with the manifest hash. A fresh independent run interrupted the download at 80%, resumed through the normal player control and passed the unchanged hosted offline scenario, including cold reopen, SQL play and save restoration.

## World readability, creature movement and cartography

- Published `dbc0f3b371a5b3a0ee2113dbf2ce4bc97202e2ad` on 2026-11-30 at 06:47 UTC. Indoor stairs have separate ascent and descent art. Creatures move and animate in eight directions. Buildings have dry footprints and front doors, fishing ripples stay offshore, and the higher-resolution charts have a left-side selector and a fixed waypoint indicator. [Actions 46362387252](https://github.com/caseyschindler123/Brasswake/actions/runs/46362387252)
- Core, all twelve browser jobs, the release gate and Pages publication passed. Five of six hosted checks passed in Actions. The sixth stopped when Pages returned HTTP 503 for an existing glove image during the offline download. The same URL later returned HTTP 200 with the manifest hash. A fresh public download completed all 3,108 files (357,748,667 bytes) without a retry. With the network disabled, the game reopened, verified the glove image, and exported and restored a character save. A second public run interrupted the connection after 70% of the download and then passed the existing hosted offline scenario unchanged, including SQL play, saving and backup restoration.
- Independent public verification matched the served commit, HTML SHA-256 `35f53aef3d0494a152167a3d1ddc3f3463ca65c0c2ad225f57c1c3cc9addb6dc`, bundled script and 24 art files. Tallyport’s Town chart rendered at 1176 × 1176. A newly created character set a waypoint in the Map Room and walked outside. The indicator stayed in place across 194 frames while turning about 90 degrees. A farm cow showed three walking poses, all 73 fishing sites had offshore water and a dry casting step, and tapping the pier ripple opened fishing. Characters were staged near the locations. Phone coverage used browser emulation.

## Timber crossings and shoreline edges

- Published `9c0fbb384824f1fbf0d22c6ac5bec413afa3c2ef` on 2026-11-30 UTC after the roaming adventurers release. Exposed planks have timber rims and end boards, natural shallows blend into deeper water, and paved waterfronts have stone coping and retaining faces. The visual review covered all eight towns, including paved waterfronts in Tallyport, Kell and Aldermoot. [Actions 46347798120](https://github.com/caseyschindler123/Brasswake/actions/runs/46347798120)
- Exact-commit core, all twelve browser jobs, the release gate, Pages and all six hosted checks passed. The previous candidate's shoreline fixture omitted the natural bank that drives the fade. The corrected fixture verifies intermediate opacities, continuity across chunk boundaries, and deep water away from shore.
- Independent verification at 04:55:02 UTC matched the served source, HTML SHA-256 `ddd5347c5913406708b94be22d01dcbedbae585b5df945c1a5d7e1532f263c92` and bundled script hash. A new hosted character walked across the Tallyport-area bridge after being staged nearby. Opened hosted captures of the crossing and quay and reviewed local desktop and phone captures. Phone checks used browser emulation.

## Roaming adventurers

- Published `bfb47df1f4ec563204f367733d08fa3d7330fcaf` on 2026-11-30 UTC. The roaming hunters and theft interactions landed in `10f1974`. The release check now waits for the restored town theme before deliberately reloading. [Actions 46335388072](https://github.com/caseyschindler123/Brasswake/actions/runs/46335388072)
- CI passed core, all twelve browser shards, the publication gate and all six hosted checks. At 02:49 UTC it verified the served commit and HTML SHA-256 `d437282a0a0c1e71c2229a53c9be02f243ed05b834fcfb0b7c5091943b4d8b25`. An independent staged encounter on Pages showed Nell Reed riding and fighting a Harbor Gull. A newly created thief tried for her equipment and was caught. Both lethal outcomes and a successful theft were covered by the browser regression. Phone checks used emulation.

## Tree visibility, town entrances and building signs

- Published `42d0ba75bdc0fa630836d279eb5eb47d2be498ff` on 2026-11-29. Tree canopies fade over actors and entrances while roots and lower trunks stay visible. All eight towns protect their entrances from foreground buildings. Tallyport's Map Room is seven tiles east of its former lot, with a clear street approach beside the dojo. Mounted signs share the map symbols and open only where visible. [Actions 46309652677](https://github.com/caseyschindler123/Brasswake/actions/runs/46309652677)
- Exact-commit core, all 12 browser jobs, the release gate, Pages and all six hosted checks passed. The first hosted attempt timed out on a map tap during the rescue-to-dojo flow. The same-source deploy-job recheck passed. Independent verification at 21:50:41 UTC matched the source and HTML SHA-256 `b807c97a9939693274eb524e999ddef4c9a410bd9b2de591d68d88db07a62ecc`. A hosted player walked from the eastern street to the Map Room, read the sign, entered and exited. The local audit covered 222 doors. Opened phone and desktop captures. Mobile checks used browser emulation.

## Seven-dungeon overhaul

- Published `d1e4affb0025ccfd5419dddeca9af396d59dfcc2` on 2026-11-29 across the 25 floors of the Sunken Sluice, Old Barrows, Tanglewarren, Slagdeep, Crystal Vaults, Ice Halls and Sealed Stacks. The release adds seven paired surface openings, 18 themed floor links, seven keeper landmarks and seven optional SQL records. Layout revision 4 preserves earned rewards and live loot and resumes old saves at safe landings. [Actions 46301077213](https://github.com/caseyschindler123/Brasswake/actions/runs/46301077213)
- Exact-commit core, all 12 browser jobs, the release gate, Pages and all six hosted checks passed. Independent verification at 20:49:34 UTC matched the served source, HTML SHA-256 `de151a1350305dcbf02a19a554a57659c38c72616807a9dc918af5a06b876655` and all 39 new WebPs. The public playthroughs used the Sluice and Tanglewarren surface openings, their returns, and both ends of the Sluice service door.
- Floor-component tests covered all 25 redesigned floors, all seven optional SQL records and keeper rewards. All seven movement-driven expeditions passed across candidate builds with prepared characters. Hosted verification passed on the third same-source check. Earlier attempts encountered a delayed arrival action, a canceled soundtrack request and an interrupted offline download. Desktop and landscape captures were reviewed. Mobile coverage used browser emulation. Physical phone performance and first-time recognition remain unmeasured.

## Startup, combat and dialogue

- Published `9bad574e68753f4625f5d6f4c7b422afeda4a817` on 2026-11-29. The lightweight loading screen precedes game download. The picker shows immediate world selection and a thin preparation bar. Attack and Spark run to a valid position, and only boss fights change the area soundtrack. Battle Help provides readable SQL reference. Mountain edges signal blocked terrain, and authored dialogue portraits appear for supported speakers. [Actions 46290355790](https://github.com/caseyschindler123/Brasswake/actions/runs/46290355790)
- Exact-commit core, all twelve browser jobs, the aggregate gate, Pages and all six hosted checks passed. Independent verification at 18:39:02 UTC matched the source, HTML SHA-256 `d71d36f4003793d05349df18c849e2d094bf6917b6fb452a8bec887cc5c0ee89` and the runtime script hash. The public startup check held back the runtime and then SQL, verified the loading view and world tap, and entered the arrival. Opened the public captures and affected local compact phone and desktop captures. Phone checks used browser emulation.

## Fitted character appearance

- Released `13259036d6ccf227bc0be88f9423c3192fb08aa8` on 2026-11-29 with three skin tones, six player cuts, seven hair colors, fitted diagonal headwear and regional NPC palettes. Core, all 786 browser cases across 12 jobs, the release gate, Pages and six hosted checks passed. The character release took the Pages slot after the verified Bilge release and its documentation closure. [Actions 46279493266](https://github.com/caseyschindler123/Brasswake/actions/runs/46279493266)
- Independent verification at 16:35:45 UTC matched the published source, both new art atlases and HTML SHA-256 `a25541e30b1dd79d0d76b200b800b8962b5377f027c438465aab88c9e2679cd2`. The public flow verified both sets of creation choices, visible white hair dye, moving preview and appearance after reopening a saved slot. The flow requested zero retired head assets. Phone verification used browser emulation.

## Bilge Vaults vertical slice

- Published `49841f1a1a1fe7c0a76a3c7634ebece00725aaac` on 2026-11-29. The overhaul covers the harbor entrance and all three Bilge floors, the Drowned Knight's hearing court and an optional SQL cargo clue. It preserves the guided arrival and earned progression. Mirror Wells received a small visual crossing update. Exact-commit core, all 12 browser jobs, the release gate and Pages passed. All six hosted checks passed, including the offline download, cold reopen and save restore. [Actions 46270682928](https://github.com/caseyschindler123/Brasswake/actions/runs/46270682928)
- Independent public verification at 15:31:03 UTC matched the release source and the downloaded HTML SHA-256 `04fc60eadaa0e86d9ae5dc07baee6555fef8d76575f8fce8b62718f7f005b284`. A disposable imported save reached the entrance, opened the Rope Cellars map and returned to the surface on the public build. The local three-floor touch journey used prepared gear and the game's movement, SQL and combat controls. Visual review covered desktop, landscape touch and the portrait prompt. Mobile checks used browser emulation.

## Phone controls, landmark footprints, poker and Circle 0

- Published `9200232594b8818cd8dd509ee76663ecc2f31f73` on 2026-11-29. Core, all 12 browser jobs, release aggregate and Pages publication passed. A delayed dialogue interrupted the first hosted arrival check. The same-source hosted rerun passed all six checks, including offline download and cold reopen. [Actions 46246364071](https://github.com/caseyschindler123/Brasswake/actions/runs/46246364071)
- Verified public source and independently downloaded HTML at 10:25:37 UTC. SHA-256 `19040423b7c25f474823d012edab518900fccc11f0e432b52a52c302f21afafd`. Separate public checks completed the arrival and dojo lesson, opened the Tallyport card room and poker table, inserted a table name and entered repeated letters in battle SQL. Phone testing used browser emulation.
- Inspected native-size overlays of all 24 façades and cutaways. The floor alpha matched its registered mask on fully solid and fully transparent pixels. Hidden rear edges are authored continuations. Phone traversal checked all 24 entrances and 32 stair routes. The records the workflow and test repairs.

## iPhone viewport sizing

- Released `c8ae591e030cd2e35c9565a0d48b0bc0129ecd2c` on 2026-11-29. The touch layout follows the visible width and height and accounts for display insets. Exact-commit core, all 12 browser jobs and deployment passed. The public release receipt and independently downloaded HTML both matched SHA-256 `9798aacad7b2cfaa1c318bf6deea2266775f59ffa3bdf6872bfa38585dec490e`. An independent WebKit check on the public build matched a simulated 712 × 270 visible rectangle and kept the naming control inside it. Checks used browser emulation. [Actions 46237996487](https://github.com/caseyschindler123/Brasswake/actions/runs/46237996487)

## SQL concept wording

- Released the copy correction at `f4a127dcb9709f18cba80c5d21bc6f085cf44d00`. Dojo prerequisites, query help, Ledger lessons, daily drills and learned-command notices explicitly name SQL concepts. The local checks opened the corrected lesson capture, and the published rescue walkthrough asserts the headings in the dojo and Ledger. [Actions 46228186374](https://github.com/caseyschindler123/Brasswake/actions/runs/46228186374)
- The exact commit passed core, all 12 browser jobs, Pages and the six hosted flows. CI reran the affected phone Chromium job after a crafter playthrough stalled when its target moved out of melee range. The first hosted offline download was incomplete, and the hosted-only rerun finished successfully at `2026-11-29T07:13:17Z`. Independent verification at `2026-11-29T07:05:22Z` matched the hosted source, HTML SHA-256 `7a0e90362980d96af11bed28118949b1f0fdd5121efb04be9fada926d1bb0d94`, four launcher icons and three open-door assets. Mobile checks used browser emulation.

## Eight-town landmarks and combat readability

- Completed the complex release at `2754ec65719f68cd1c4bc9b7525d0d95389523d2`. All eight towns have three bespoke walk-in landmarks with matching open-door art. Physical stairs connect 24 upper rooms and eight bank records cellars within the town view. The release includes clearer SQL concepts and combat technique requirements, equipment-specific basic actions, more legible creatures with Circle badges, and the supplied Home Screen icon. [Actions 46221871011](https://github.com/caseyschindler123/Brasswake/actions/runs/46221871011)
- Full core and build verification, all 759 browser cases across 12 jobs, the release gate and Pages passed. The Chromium and WebKit phone profiles and desktop Chromium completed all four profession journeys. All six hosted flows passed at `2026-11-29T04:56:54Z`, including visible rescue and dojo learning, combat SQL, audio and offline reopening. The first candidate held publication while three browser fixtures were corrected.
- Independent verification at `2026-11-29T04:54:22Z` matched the hosted source and HTML SHA-256 `cf89c5b29b5ac5bbca32d2a5c98da7e8b62a63ce2cf1d2179d7244234c687858`. The four launcher icons and three Tallyport open-door assets matched their published hashes. Both Tallyport stair round trips passed on the public build with imported test saves. Opened the hosted floor captures and the local phone and desktop doorway pairs. Mobile coverage used browser emulation.

## Full-figure hairstyles and regional NPCs

- Completed the complex character art rebuild at `b107dfb7b5300d76247701871f34194a28b3d2d5`. Creation offers shoulder-length or short hair for men and the established ponytail or loose long hair for women. The new cuts are painted into the full figures. Human NPCs use their body's default with regional skin and hair colors, gray or white hair for older residents, and varied clothing. The audit covered 507 distinct resident appearances. The reworked art adds 92 packed pages, and the offline package is 345.1 MB. [Actions 46205839493](https://github.com/caseyschindler123/Brasswake/actions/runs/46205839493)
- Full core and build verification, 735 browser cases across the twelve jobs, the release gate and Pages all passed. All four complete profession journeys passed in phone Chromium, phone WebKit and desktop Chromium. All six hosted flows passed at `2026-11-29T01:32:24.353Z`, including offline download, cold reopen and save restoration. Earlier attempts held publication while the test fixtures for startup retry, joystick release and the dungeon entrance were corrected.
- Independent verification matched the exact commit and served HTML SHA-256 `de87d4e76731b182a7e7aebeae7cea1b15636f7880c2fe7c48d9fe0dbc8a7788` at `2026-11-29T01:32:52.734Z`. The local build with the repository's web manifest bytes produced identical HTML and offline manifest. The public phone and desktop flows verified all four animated styles, arrival through normal controls and the Bag paper doll. Four selected public art files matched the manifest. Retired heads produced zero requests. Opened relevant phone and desktop captures. The phone checks used browser emulation.

## Landscape battle workspace and world input

- Completed the complex landscape build at `49c3ba6f5febb93b0a7dc97c18310c1b4e910721`. It ships centered exploration, the full-screen SQL workspace, outlined creature selection, pass-through movement, startup readiness, compact character menus and the revised Tamsin introduction. [Actions 46190361474](https://github.com/caseyschindler123/Brasswake/actions/runs/46190361474)
- Full core and build verification and all 732 browser cases passed across phone Chromium, phone WebKit and desktop Chromium. All four complete profession journeys passed in each profile. The release gate and Pages deployment succeeded. All six hosted flows passed at `2026-11-28T22:22:58.820Z`, including visible arrival and dojo practice, battle SQL, save restoration and cold offline reopening.
- Independent live verification at `2026-11-28T22:20:37.112Z` matched the exact commit and HTML SHA-256 `e083b88c134c574389fb8834b1deec8e5a085d1b66e1efade3db6776e89a7502`. The separately built exact source with repository line endings produced the same HTML digest.
- The first candidate exposed stale interface assertions, overlap with dungeon fixture taps and a moving porter in a browser journey. The repaired release retains the original progression, combat and dungeon assertions. Local captures were reviewed at short landscape, portrait rotation and desktop sizes. Physical iPhone and Home Screen behavior remain unverified.

## Fitted characters and hairstyles

- Completed the complex character art rollout at `c2eb5aaf33055e309e737d9a21d29f6addc69b52`. Both player bodies and all human NPCs use the painted artwork in the world, movement, combat, portraits and paper dolls, including human enemies. Men gained short, long and shaggy hair. Women gained cropped hair, loose waves and a bun. The six hairstyles add 829,870 compressed bytes and share existing outfit and motion assets. [Actions 46176701644](https://github.com/caseyschindler123/Brasswake/actions/runs/46176701644)
- Full core and build verification, all 720 browser cases across twelve jobs, and the publication gate passed. The three browser profiles covered all four complete profession journeys, directional walk and run, save compatibility, human encounters, equipment and the paper-doll grip matrix.
- All six hosted flows passed at `2026-11-28T20:06:50.606Z`, including complete offline download, a cold offline reopen and save-file restoration. The first hosted check encountered HTTP 503 while downloading `art/painted-release/body-20-thrust.webp`. Rerunning the hosted job kept the same publication. A direct request at `2026-11-28T20:08:03.474Z` returned HTTP 200 and matched the manifest bytes and SHA-256.
- Independent verification matched the live commit and HTML SHA-256 `bfa089639fd3612e9460f2be0c826016966c9759eb7b89fdcabd5a7b1e3440d7` at `2026-11-28T20:00:28.129Z`. The exact-source build with the repository line ending for the web app manifest produced the same HTML and offline manifest. Public character creation, animated previews and the Bag paper doll passed in phone and desktop Chromium with zero requests for retired character art. Opened relevant phone and desktop captures. Physical iPhone behavior remains unverified.
- Saved style identifiers and colors are preserved. Older styles resolve to supported painted heads, and existing bearded looks share a fitted beard appearance.

## Landscape controls, Bag and painted characters

- Completed the complex combined release at `4d5367edc990a029f55eb23f978261a1fd9c6546`. The compact landscape HUD has inline resources and icon menus, with the joystick centered on the left and basic actions and four customizable slots high on the right. The minimap opens the map and Tamsin teaches that entry point. Bag combines worn gear, paper doll, inventory and gold. Skills contains progression and the optional Hide shortcut. The two standard bodies use the approved original heads, painted locomotion, frontal dolls and six outfits. [Actions 46129942946](https://github.com/caseyschindler123/Brasswake/actions/runs/46129942946)
- Full core/build, 717 browser cases, all twelve required browser jobs, aggregate and Pages passed on the exact source. All four complete profession journeys passed in phone Chromium, phone WebKit and desktop Chromium. All six hosted flows passed at `2026-11-28T10:56:24.397Z`, covering rescue and map onboarding, SQL and combat, audio, offline download and cold reopen, and save-file restoration. The first two candidates held publication while menu fixtures, boot registration, journey trace overhead and the NPC atlas readiness check were corrected.
- CI verified identity at `2026-11-28T10:53:25.813Z`. Independent verification matched the live source and HTML SHA-256 `dae2324d0fb070b49383a54f2d8fe2011d78f29845406d522b44d9659556a658` at `2026-11-28T10:53:26.138Z`. Independent character verification at `2026-11-28T10:55:12.454Z` checked standing and moving assets for both standard bodies through normal public creation in phone and desktop Chromium. Opened local phone, portrait and desktop evidence, plus hosted boat-map and world captures.
- The action slot is additive within account v9 and character v8. The character set adds about 4.6 MB of compressed art, uses fitted directional combat poses and retains existing alternate builds and head styles. New hair and beard styles remain deferred. Physical iPhone, Home Screen and native keyboard behavior remain unverified.

## Landscape, Techniques, live combat and dungeon redesign

- Classification: complex; complete. Released source `32d5942c16c68687570a5843c2c6ee810faf1758`, [Actions 46100130818](https://github.com/caseyschindler123/Brasswake/actions/runs/46100130818). The coordinated build adds the landscape battle layout, persistent top-right HP/mana/stamina, four equipped Techniques across weapons and Magery, Technique Book, and SQL/reference panels that open when needed and preserve drafts through rotation. Learned techniques and opponent-relative advanced SQL replace combat pages. Live movement, enemy timing, awareness/pursuit, recovery and sight/fire rules support all 28 redesigned dungeon floors. Concurrent creature-loot changes are included; concurrent approved art documentation is preserved in main. No art generation or art baseline change accompanies this release.
- Verification: full core/build, all 708 browser cases (236 per profile in phone Chromium/WebKit at 390×720 and desktop Chromium at 1280×800), all twelve required shards, aggregate and Pages passed. All four complete profession journeys ran in every profile. All six hosted flows passed at `2026-11-28T04:02:55.962Z`, including actual SQL comparison, rescue/dojo, audio controls, complete offline download/cold reopen and save-file restoration. Zero framework retries; required assertions, deadlines and publication guards were retained. The records superseded failures, meaningful fixture repairs and focused evidence.
- Identity and appearance: CI verified source/HTML at `2026-11-28T04:00:24.801Z`; independent verification passed at `2026-11-28T04:01:26.937Z`. HTML SHA-256: `038f8cf5ecf3f30cb4df6bd162810cd27292610f8f28ceb287ce442891d9c3e6`. An additional public landscape flow passed keyboard→Tables→Keyboard and same-session rotation with the draft/resources preserved and no page errors. Opened its 844×390 keyboard/Tables and 390×720 rotated captures, alongside affected local phone, short-height and desktop action/book/results/world views. Reused the successful six CI hosted flows.
- Saves: additive per-character Technique knowledge/four ordered slots remain inside account v9/character v8; legacy pages convert idempotently to ordinary knowledge. Dungeon-local layout revision 2 resets stale discoveries once, preserves earned stable progress/loot, and relocates old active expeditions to the same floor's entrance. Living wounds, recovery, drafts and effects remain session state. This single publication covered gameplay and dungeons.
- Limitations: emulation and automated input checks do not establish physical iPhone, Home Screen or native keyboard behavior. Prepared all-floor components do not establish a complete newly earned 28-floor expedition. Complete optional compressed campaigns, including their legacy covert/shop helpers, were not certified. Human balance/fun remains unverified. Documentation closure changes Markdown only and requires no redeployment.

## Character guidance, vendor sales and restored Suno music

- Classification: simple; complete. Released source `b0a40676e2dd39dcae306de44094e0033640ff3d`, [Actions 45935569351](https://github.com/caseyschindler123/Brasswake/actions/runs/45935569351). The bottom Hero control owns the character menu; skill results show before → after and signed gains; Tamsin explains ability pages; vendors offer reviewed individual sales; the Journal leads with an actionable next step and separates optional records. The same release restores 11 former Suno music contexts while retaining 17 other themes/cues and all 72 effects. Character artwork and locomotion remain assigned to a separate task.
- Verification: full core, all 642 browser cases (214 each in phone Chromium/WebKit at 390×720 and desktop Chromium at 1280×800), aggregate, Pages and all six hosted flows passed with zero framework retries. Hosted verification finished `2026-11-27T04:45:23.762Z`, including ordinary arrival, SQL combat, complete offline download/cold reopen and save-file restoration.
- Identity: CI verified source/HTML at `2026-11-27T04:42:49.870Z`; independent verification passed `2026-11-27T08:47:27.053Z`. HTML SHA-256: `24d7f60b6d5e82f9a7cd99bb5cc727d255c8f8f1b3642aff43b58b4199992903`. Opened affected local phone/desktop captures, WebKit menu/skill captures, and hosted menu, arrival and offline-readiness captures. Reused the successful CI hosted flows.
- Audio evidence: reused the music task’s 16 Python audio checks, 28 Node music tests and 41 browser cases. All 11 served Suno files returned HTTP 200 with catalog-exact SHA-256 and byte lengths at `2026-11-27T08:47:27.114Z`; other music/effect hashes remain intact.
- Superseded UI/audio candidates were cancelled before publication. Ending fixtures now expand Ilva’s story; the pursuit fixture records the leash boundary and waits for actual inward motion before the unchanged exact-anchor deadline. Assertions, deadlines, coverage and art baselines remain intact. Subjective listening and physical-iPhone/Home Screen checks remain unverified. Closure changes Markdown only and requires no redeployment.

## Visible Tamsin intro controls

- Classification: simple layout fix; complex solely for Casey's explicitly approved expedited release-check exception before takeoff. Publication and the requested full follow-up are complete; the is closed. Intro actions stay below the independently scrolling dialogue, so Open Map and Continue remain visible. Existing navigation and saved checkpoints retain their behavior.
- Released source: `d3b1f682d6ddac82abe9806fa5527daab8be8aff`. [Actions 45908625690](https://github.com/caseyschindler123/Brasswake/actions/runs/45908625690) passed assets/actors/world/build/protocol, all 27 selected cases across phone Chromium/WebKit 390×720 and desktop Chromium 1280×800, aggregate, Pages and all six hosted flows. Hosted verification completed `2026-11-26T23:30:11Z`, including public arrival, full offline download/cold reopen and save-file restoration. Zero framework retries or skipped required cases. Earlier held candidates and fixture repairs are retained in the original review.
- Independent source/HTML verification passed `2026-11-26T23:10:02.302Z`. CI reverified identity at `2026-11-26T23:27:12.692Z`. HTML SHA-256: `02efadaf84398c82b42c676ea3cad0d62e394d458692cac1eac1cc2d43313be2`. Opened local phone/WebKit/desktop controls, the 390×568 phone capture, hosted intro controls and successful hosted offline readiness. Reused CI player flows rather than repeating passing hosted checks independently.
- The first hosted attempt passed five flows; GitHub's CDN returned HTTP 503 for `body-5-hands-hands-thief-walk.webp` during offline download. An independent HTTP 200 check matched its committed 23,752 bytes and SHA-256 at `2026-11-26T23:26:31.325Z`. Only the failed deploy/hosted job was rerun; the publication guard avoided republishing and all six flows passed. No assertion, deadline, art baseline or retry policy was weakened.
- Normal coverage was restored at `72ebc09cb55267e25562a4b003030f5df11463f5`. The first full follow-up passed 631/633 cases; repaired Atlas parcel setup and an effect fetch cancelled by deliberate reload without weakening assertions. Final full non-publishing [follow-up 45923951416](https://github.com/caseyschindler123/Brasswake/actions/runs/45923951416), exact source `ba11fb6896b4a43bffdb04a67451a9e9c1c6085b`, passed every core group/build, all 633 browser cases (211 per profile, including all profession journeys) and aggregate at `2026-11-27T02:50:49Z`. Zero framework retries or skipped required cases; deployment was skipped. Game source, art, build and runtime package files at that follow-up source are unchanged from the published source; later concurrent changes are outside this result. The release also repairs the previously observed lazy-frame label crash and aligns old motion/icon fixtures with shipped assets while retaining their original error/pixel checks. Physical iPhone/Home Screen testing and independently played stale offline-client conflicts remain limitations.

## Painted body and equipment facing correction

- Classification: simple renderer correction, upgraded to complex for the explicitly approved temporary release-check exception; complete. Casey requested a ten-minute fix and explicitly authorized focused direction/gear/browser/core-compatibility/hosted checks instead of full journeys.
- Released source: `7954b6b5305999ef6ee5e8df400615955a3d4684`. [Actions 45863194330](https://github.com/caseyschindler123/Brasswake/actions/runs/45863194330) passed assets/actors/build/protocol core groups, all 52 selected browser cases (24 phone Chromium, 24 desktop Chromium, four critical phone WebKit), aggregate, Pages and all six hosted flows. Hosted verification finished at `2026-11-26T17:03:27.798Z`, including complete offline download/cold reopen/save-file restoration. Zero framework retries.
- CI source/HTML verification passed at `2026-11-26T17:01:23.106Z`; independent public verification passed at `2026-11-26T17:01:50.024Z`, within ten minutes of investigation. HTML SHA-256: `58faee355160889933421728b10035c91085e753c77452b283e0ff24006b13de`. Reused successful hosted flows and opened hosted world/offline-ready captures.
- Fix: atlas rows use camera-yaw order `[0,7,6,5,4,3,2,1]`; runtime had indexed them directly as world-facing headings. Resolve both body and fitted layers through sourceDirections while keeping heads and held-equipment depth in logical world directions. This corrects hero/NPC walk/run/idle/sit/actions together. No art, speed, motion timing, save contract or world-size changes.
- Regression/review: committed walk/run foot axes must point along all eight travel headings, and cloak/body sockets agree across every state. Actual composed frames compare all eight walk/run headings and fitted gear against the correct source coordinates in all three profiles. Opened native-size/enlarged phone and desktop directional captures. All ten focused painted tests passed; all 57 workflow/protocol checks passed both with the active exception and after removing its activation file.
- Normal release selection is restored. Full journeys and exhaustive WebKit were outside this release's approved gate; their subsequent full verification is recorded under [visible Tamsin intro controls](#visible-tamsin-intro-controls). Physical iPhone/Home Screen testing remains unverified. Closure changes only documentation and test-policy activation and does not republish unchanged game output.

## Fitted painted characters, complete equipment and source actions

- Classification: complex; complete. Casey authorized every gear identity through deployment, parallel art workers and a bounded session testing exception before leaving WiFi.
- Released source: `0090c8926a0b1baa58bb53f6908c9c40e42d564f`. [Actions 45856344033](https://github.com/caseyschindler123/Brasswake/actions/runs/45856344033) passed full core/build/protocol, all 158 selected browser cases (75 phone Chromium, 75 desktop Chromium, eight critical phone WebKit), aggregate, Pages and all six hosted flows. Hosted verification passed at `2026-11-26T16:40:12Z`, including full download, cold offline reopen, SQL, saving and portable-file restoration. Zero framework retries; a failed deploy-job attempt was rerun as described below.
- Independent hosted source/HTML verification passed at `2026-11-26T16:32:05.316Z`; successful CI recheck at `2026-11-26T16:38:07.979Z`. HTML SHA-256: `e666a3d563d73d27fcf9e7fea8d822a8e2e84b680a07e0ff65c297d05ab4162a`. Reused successful hosted flows and opened hosted world, restored-character, offline-ready and offline-saving captures.
- Shipped: six male/female average/muscular/heavy profiles, thirty fitted tunic/robe/leather/mail/plate combinations, 108 fitted equipment banks and 2,208 lossless WebPs; eight native equipment headings, true frontal paper dolls, restrained source walk/run, sitting and twelve-frame combat actions. Every gear identity, dyes/material colors and authored named/role NPC builds are included. All 632 previously published assets remain byte-identical; current packed inventory is 2,844 files. Offline download is approximately 318 MB.
- Compatibility and review: account v9/character v8 retained with optional `app.build`, including immutable older-reader round trips. Bounded lazy caches, per-profile stride contacts, complete gear identities and asynchronous frame readiness have regressions. Opened all six full wardrobe/action sheets (43,680 composed frames), native and integrated 390×720/desktop/WebKit captures and difficult grip/cloak/material corrections. Raw model/motion sources remain offline.
- Repaired candidates are retained in the original review. The first hosted attempt passed five flows but a CDN HTTP 503 interrupted one cloak download. The failed deploy job alone was rerun; publication guard avoided republishing, and all six flows passed. Independent HTTP 200/exact-byte verification confirmed the affected file. No assertion, deadline, baseline or framework retry policy was weakened.
- Session limits: long profession journeys and exhaustive WebKit combinations were deferred by Casey's approved temporary profile. Its activation file was removed after release; all 56 workflow/protocol checks passed with normal selection restored. The full follow-up originally queued at closure source `613cc35` was superseded; subsequent full verification, including every profession journey/profile, is recorded under [visible Tamsin intro controls](#visible-tamsin-intro-controls). This does not change the earlier release's approved gate. Browser emulation is not physical iPhone/Home Screen testing; subjective art approval and independent stale offline-client conflicts remain limitations. Documentation/test-policy closure does not republish unchanged game output.

## New-player onboarding, regional SQL practice and subtle footsteps

- Classification: complex; complete. Casey authorized implementation through deployment and coordinated the separately checked footstep refresh into one publication.
- Released source: `cb5546ec62ab8b6219eb56cd3f1ef4aaf09671a8`. [Actions 45804611985](https://github.com/caseyschindler123/Brasswake/actions/runs/45804611985) passed full core/build/protocol, all 609 browser cases (203 each on phone Chromium/WebKit 390×720 and desktop Chromium 1280×800), aggregate, Pages and all six hosted flows. Hosted flows passed at `2026-11-26T12:14:08.827Z`; deployment completed at `2026-11-26T12:14:11Z`. Zero framework retries or skipped required cases. Public controls cover boat orientation, native landing, map-guided travel to Davy, prompt-derived SQL practice and retained Ledger review, alongside existing battle/audio/offline/save flows.
- CI identity/HTML verification passed at `2026-11-26T12:12:23.399Z`; independent verification passed at `2026-11-26T12:15:38.635Z`. HTML SHA-256: `864d5572e7c9f7485a43fc9310893639c5a3c1d7cafb33d8d6d04be213e35cec`. Reused successful CI hosted flows. Opened hosted boat-map, dojo lesson/result and loaded Hero captures, plus affected local phone/desktop/WebKit and short-height captures. A fresh public Hero probe confirmed normal asynchronous portrait painting in 194ms after an initial first-paint capture.
- Shipped: all five tabs available and explained aboard; fixed Sunspire origin for new arrivals with legacy continuity preserved; free untimed SQL practice from all 24 regional specialists, Ledger review, prerequisite explanations and advisory SQL readiness separate from character strength. The 44-concept catalog contains 225 authored exercises across 42 families, including current-level variety and isolated writes. Scoped interaction/reach, WASD, query-help/draft/result, shop-icon, resource, banking and guidance repairs are documented in the original review; player nameplates remain absent.
- Save contract: account v9/character v8 remains unchanged. Bounded version-1 world learning is mirrored into optional character snapshots for exact older-reader round trips, without inventing readiness from previous progress. Focused SQLite/family/readiness and actual older-runtime checks passed; the original review covered development evidence, failed/superseded candidates and their repairs. No assertion, deadline, retry policy or art baseline was weakened.
- Footsteps: 20 short licensed CC0 single contacts across soil/wood/stone/sand/snow, with near-silent grass and quiet material gains; movement and contact timing are preserved. The checked preparation/integrity tests passed; 612 unrelated packed assets remain byte-identical and the packed inventory is 632 files. Independent read-only audit at `2026-11-26T12:17:06.587429+00:00` verified HTTP 200 and exact committed SHA-256/byte length for all 20 served footstep files, plus matching release identity/HTML hash.
- Limits: browser WebKit emulation is not a physical iPhone test; actual device/Home Screen behavior, subjective audio realism and real beginner comprehension remain unverified. Deferred/unconfirmed playtest findings are explicitly retained in the original review. Independently played stale-memory/offline client conflicts remain an existing limitation. Documentation-only closure does not republish unchanged game output.

## Equipment, horses and lived-in towns

- Classification: complex; complete. Casey lifted the temporary deployment hold and authorized publication; the validation branch fast-forwarded into main without competing game changes.
- Released source: `f8dc39151a8a06cb3b06ad2cf1423ed00eef3160`. [Actions 45755977379](https://github.com/caseyschindler123/Brasswake/actions/runs/45755977379) passed full core/build/protocol, all 552 browser cases (184 each on phone Chromium/WebKit 390×720 and desktop Chromium 1280×800), the aggregate, Pages deployment and all six hosted flows. Hosted player/SQL, arrival/menu, battle, audio and full offline-download/reopen/save-file restoration flows passed at `2026-11-26T05:47:07Z` UTC. Zero test retries or skipped required cases.
- CI identity/HTML verification passed at `2026-11-26T05:46:02.236Z`; independent identity/HTML verification passed at `2026-11-26T05:48:04.711Z`. HTML SHA-256: `19d4995aa96ca9eca68dd589d14ef2e07951020dc85c98560103b5b9df4186d9`. Reused successful CI hosted flows rather than repeating them independently; opened hosted world, offline-ready and battle captures.
- Shipped: Home Screen icons; 24 curated complete paperdoll heads with fitted headwear and matching small-actor recipes; independent materials, craftsmanship and magic with numerical contributions/DPS comparison, crafting and enchanting; 650-gold character-owned horses at 1.7× running pace; larger casinos with physical game stations/patrons and working stables; painted furnishings and richer civic/service rooms; clickable signs, fitted paving edges and worn dirt paths; two-stage character/world deletion. Recognizable world-object artwork now has a mandatory source/native/phone/desktop curation gate.
- Save contract: account v9/character v8 remains readable by older clients, with optional UID/horse/head/item metadata. Unpublished v9 drafts normalize safely. Three exact-current/older-runtime regressions protect both worlds through actual older load/save/cartography autosaves. Item metadata v1 preserves legacy effective stats. Existing independently played stale-memory multi-tab/offline conflicts remain outside this fix.
- Development evidence reused for unchanged game/art: focused rule/interaction checks, opened native and phone/desktop art captures, and byte-identical source replays. All 617 prior packed records remain unchanged; seven new files bring the inventory to 624. Non-publishing source `87012b8` passed 552 cases in [Actions 45749383268](https://github.com/caseyschindler123/Brasswake/actions/runs/45749383268); the existing publishing workflow then reran its complete required gate on main. Failed/superseded candidates and their repaired fixture/renderer/region/save-compatibility issues are retained in the original review; no assertion, deadline or art baseline was weakened.
- Limits: WebKit emulation is not a physical iPhone test. Actual iPhone installation, touch/audio/silent-switch behavior and independent offline-client conflict resolution remain unverified/existing limitations. The separate new-player onboarding/dojo-teaching workstream is outside this predecessor release.

## Complete classical music and sound effects

- Classification: complex; complete. All music and effects were generated/downloaded before combined game integration. Reused the approved Tallyport source and preserved the verified landscape/recovery source plus closure.
- Released source: `e6075e4d3a6c61bf7931a3fe5c6865ceb4e7c328`. [Actions 45696611535](https://github.com/caseyschindler123/Brasswake/actions/runs/45696611535) passed core/build/protocol, all 63 selected smoke/scenes/sound/music browser cases (21 per phone Chromium, phone WebKit 390×720 and desktop Chromium 1280×800), aggregate, Pages and six hosted player/audio/offline/save flows. Hosted flows passed at 2026-11-25 20:44:46 UTC. Zero retries or skipped required cases. Coverage baseline was verified landscape source `3c8016268a0d839ad61864813ed524c6d596dbb9`; shared/unknown/packaging coverage remains full.
- Independent identity/HTML verified at `2026-11-25T20:44:34.554Z` UTC. HTML SHA-256: `0254738e7673727de01b777e6bd152d2074331ffc85cc0b16a1fbdc79c912906`. All 92 live music/effect files matched exact committed hashes and sizes at `2026-11-25T20:44:16.837361+00:00` UTC, totaling 27,668,465 bytes. Hosted browser flows were verified by CI; the independent command checked identity/HTML without repeating those flows.
- Shipped: 26 natural classical chamber loops with strings/woodwinds and two resolving victory/death cues, plus all 64 distinct effect roles. Prompts exclude percussion, rock backbeat, voices and electronic instruments from music and explicitly request fantasy-game context and seamless whole-phrase loops. Effects include 12 surface footsteps, separate doors, battle, eight spell cast/impact pairs, creatures, activities, ambience and feedback. All destination IDs, event hooks, saves, preferences and cache/voice bounds remain intact. Exactly 92 of 617 assets changed; the other 525 are byte-identical.
- Local evidence: 15 actual-audio/preparation regressions, core verification (including 51 protocol/offline/server checks), and all 63 three-profile audio/scenes/smoke cases passed. Opened phone/desktop sound controls and Tallyport captures. Earlier restricted-server attempts were stopped and rerun with required process/server access. Six rejected music sources and one duplicate Sampler pad remain excluded; accepted replacements pass unchanged recurrence/energy bounds. Eligible loop ranking, 3/4 phrase geometry, exact Sampler provenance and effect-path coverage have regressions. Exact successful prompts/source/archive/output hashes and historical catalogs are tracked; originals/private receipts remain local.
- Limits/costs: technical measurements and browser playback do not establish subjective musical/foley quality or physical-iPhone/silent-switch behavior. Existing Stable Audio credits were used; no purchases, image generation or delegated agents. Main AI, paid-tool dollar charges, CI/Pages billing and separate fixed-subscription allocation are unavailable. Private service balances are excluded from tracked documentation.

## Whole-world living landscape

- Scope: living landscape, with coordination closure. Status: complete; classification complex. Prior recovery and closure were integrated in isolation before publication.
- Released source: `3c8016268a0d839ad61864813ed524c6d596dbb9`. [Actions 45681038767](https://github.com/caseyschindler123/Brasswake/actions/runs/45681038767) passed core, all 495 browser cases (165 per phone Chromium/WebKit 390×720 and desktop Chromium 1280×800), aggregate and Pages publication. Zero Playwright retries or skipped required cases. [Hosted attempt 3](https://github.com/caseyschindler123/Brasswake/actions/runs/45681038767/attempts/3) passed all six public flows and completed 2026-11-25 20:16:56 UTC; it recognized the exact candidate already live and did not republish.
- Final independent identity/HTML verified at `2026-11-25T20:18:17.768Z` (UTC). HTML SHA-256: `fdd3b91f8f694dd8ced32612db4b32746a1e886f087d672761d431f2158d2c1c`. Five standard public flows passed in each independent run. Their offline cases hit confirmed CDN 503s on two older assets, later HTTP 200 with exact committed hashes. A separate public offline/save probe passed every original completion/integrity/cold-reopen/SQL/backup/import/persistence assertion in 56.8s with zero Retry clicks. Opened hosted world, offline-ready and offline-save captures.
- Shipped: eight regional families, two species × four growth stages each, stable individual proportions, bushes/ferns/reeds/grasses, litter/roots/old timber, groves/clearings, gardens/orchard rows, worn approaches, coherent wind and branch birds. Foreground trees reveal nearby actors and entrances. Root anchors preserve ground contact under scale, mirror and wind. Existing physical cells, entity IDs, navigation, gameplay RNG and saves remain; all 609 prior packed records are intact. Eight new atlases contain 128 pieces and total 3,751,998 bytes.
- Local evidence: core checks, 13 landscape regressions, three Python art-tool checks, deterministic archive replay and 617-file packed-art verification passed. Opened all eight regions at phone/desktop size, native kit/contact markers and orchard/garden/wetland captures. Fixture repairs passed 18 NPC/smoke, 24 control/smoke and all four complete WebKit guided-day cases. Earlier candidate `004f018`/run 45663390526 failed three WebKit cases and did not publish; explicit cache saturation and in-page joystick observation repaired them without changing runtime, physical movement, assertions or day deadlines.
- Hosted history/limits: initial CI attempts 1–2 stopped at incomplete offline downloads, while the two independent standard suites were each 5/6. These were not counted as passing runs. Hosted-only rechecks kept source/assertions/deadlines/coverage unchanged; the separate probe's recovery hook was armed but exercised zero Retry clicks. One-shot CDN availability, physical-iPhone performance and existing capital-roof occlusion of rear garden beds remain limits.
- Costs: eight built-in image-generation calls; no CLI/API image runs or new delegated workers. Task-specific AI/image-tool incremental charges, CI/Pages billing and separate fixed-subscription allocation are unavailable. Other concurrent tasks' costs are not attributed here.

## Supported dungeon ascents and grounded human locomotion

- Scope: supported dungeon stairs, grounded locomotion, release coordination. Status: complete combined recovery, classification complex; the landscape release is recorded separately.
- Released source: `359f497d628765790bb77199f4b7c6a9d63a7f4a`. [Actions 45651035378](https://github.com/caseyschindler123/Brasswake/actions/runs/45651035378) passed core/build/protocol, all 462 browser cases (154 per phone Chromium/WebKit 390×720 and desktop Chromium 1280×800 profile), aggregate, Pages deployment and six hosted flows. Zero retries or skipped required cases. Deployment/live job completed 2026-11-25 17:07:03 UTC.
- Independent identity matched at 17:07:08.016 and 17:10:19.944 UTC on 2026-11-25. HTML SHA-256: `f24ada735f087fc750fb0b4e202bb7fbb1a7c99df8bce0ed4e93401d9c3428c3`. Five standard public flows passed. The standard offline flow and two focused one-shot rechecks encountered confirmed CDN HTTP 503s on different assets; two affected assets subsequently returned HTTP 200 with exact manifest hashes. A separate public offline/save probe completed by 17:15:24 UTC with every original completion/cold-reopen/integrity/SQL/backup/import/persistence assertion and zero Retry clicks. CI's unchanged offline case passed. The initial independent suite was 5/6, not 6/6; no source, timeout, assertion or coverage changed for these external failures. Opened hosted world and local phone/desktop captures.
- Shipped: all 28 dungeon ascents now occupy supported perimeter-wall recesses with matching painted courses/coping, dry reciprocal landings, properly mounted torches and HUD clearance. Only Highwatch floor index 1/tile 56,88 adds dry floor; stable IDs, gates, rewards and saves remain. The integrated adult rig/captured gait and ten wardrobe variants derive travel/contact from 132/180 walking/running steps/min. Two bounded music requests preserve healthy background loads under priority cues; UI-click cooldown uses input time when device audio time stalls. Public-label intro routing covers reduced frame throughput. Original artwork and generation settings remain.
- Local final-source evidence: core verification, 25 music checks, 63 three-browser audio/scenes/smoke cases and nine complete crafter/rescue cases passed. Earlier all-theme/all-floor captures, geometry comparisons and gait bake/provenance checks are retained checkpoint evidence in the original reviews. Failed full candidates `6d066cd`/run 45624635612 (ambient request during reload) and `a738797`/run 45632434712 (priority music cancellation and visible-rescue timeout) were diagnosed and repaired; neither published. Repair-only 45632059158 was superseded during core.
- Limits/costs: local one-shot CDN availability, physical-iPhone/performance and Casey's subjective gait approval remain limitations. No new delegated worker or paid-tool/image usage for this stair/recovery correction; the integrated locomotion task used two earlier bounded workers and one existing-agent read-only review. Main/review/delegated AI, CI/deployment billing and separate fixed-subscription allocation are unavailable; attribution across this multi-release chat is unavailable. Earlier architecture image usage belongs to its separate release.

## Painted modular world and dungeon architecture

- Scope: world architecture and dungeon finish. Status: complete, all milestones. Classification: complex.
- Released source: `639f24e897277fe776ba11efcc5f15cb6f40add6`. [Actions 45614464206](https://github.com/caseyschindler123/Brasswake/actions/runs/45614464206) passed core/build/protocol, all 456 browser cases (152 per phone Chromium/WebKit 390×720 and desktop Chromium 1280×800 profile), aggregate, Pages deployment and six hosted flows, with zero retries or skipped required cases. Deployment/live job completed 2026-11-25 13:25:53 UTC.
- Independent verification: exact hosted source/HTML receipt at 2026-11-25 13:26:35.048 UTC, followed by all six original fresh-browser public-control flows passed in 56.4 seconds, completed by 13:28 UTC. Real dependencies remained and hosted debug handles were absent. Opened the hosted world capture; local phone/desktop captures cover all eight building families/dungeon themes, 28 floor records, owned homes, all door facings, courtyard/civic construction and indoor stairs.
- HTML SHA-256: `52540ac83db9106464baf8bbfa2ca249a1e60f032e4a24b3e9506313aa832ac3`.
- Shipped: painted modular walls, weathering, fitted corners, connected roof fields/caps/valleys, directional eaves, integrated chimneys, upper storeys and picture-sign framing across 172 modular structures, 91 countryside facades and owned homes. Fitted door surrounds replace entrance awnings and artificial approach steps. Indoor and dungeon stairs use proportional painted regional pieces; all 28 dungeon floors gain masonry/coping/piers/joined recesses. Material choices/recolouring, existing collision, authored paving, gates, travel anchors, rewards, expeditions and saves remain. Eight component atlases contain 224 pieces; all 590 older packed entries remain unchanged.
- Local evidence: final local verification, focused Node/Python checks, deterministic replay and exact 598-file packed-art verification passed. Three-browser regional construction, named-house materials, native doors, cache ownership and actual painted indoor-stair/save/return cases passed; two WebKit dungeon component cases passed progression/return/reload and unchanged floor pixels. Opened alpha contrast boards and actual phone/desktop/native captures. Fixed the independent cache inventory and pure interior fixture without relaxing assertions, budgets or baselines. Candidates `550be8c`/run 45610727533 and `020b056`/run 45611393800 were cancelled before publication to include the named-material and indoor-stair corrections.
- Limits/costs: prepared visual captures do not establish a naturally played full expedition or physical-iPhone visual/performance behavior. Every regional kit has agent visual review; no claim of human approval of all kits. One bounded dungeon worker and eight built-in image calls were used; main/delegated AI, image/tool, fixed-subscription allocation and CI/deployment dollar billing are unavailable. No CLI/API image generation, original/master-prompt/settings changes or older atlas replacement occurred. Concurrent music/movement tasks were preserved; their costs are not attributed here.

## Character motion, intro and world presentation

- Scope: character motion, intro and world presentation. Status: complete, all milestones. Classification: complex.
- Released source: `d3850c317fa120d813c71fc7ea418f23055ea258`. [Actions 45554307537](https://github.com/caseyschindler123/Brasswake/actions/runs/45554307537) passed core/build/protocol, all 450 browser cases (150 per phone Chromium/WebKit 390x720 and desktop Chromium 1280x800 profile), aggregate, Pages deployment and all six hosted flows, with zero retries or skipped required cases. Deployment/live job completed 2026-11-25 06:37:18 UTC.
- Independent verification completed by 2026-11-25 06:40 UTC: exact hosted commit/HTML receipt at 06:37:33.164 UTC, then all six original fresh-browser public-control flows passed with real dependencies and hosted debug handles absent. Opened hosted intro-menu, Tamsin, world and audio captures; local phone/desktop motion, material boundaries, roofs/chimneys and animated doors were also visually inspected.
- HTML SHA-256: `3fd4c4d6148333e0c0310ef3dd03c98b6a55d57979db65e5b031f219bdad333b`.
- Shipped: deliberate portrait-menu character selection during the intro, preserved identity drafts/checkpoints and automatic saves; SQL introduced as the power behind skilled actions before manifest practice; measured skull/head-layer placement and running contact/flight across existing bodies/directions; connected pitched roof planes with correctly placed chimneys, fitted shaded door leaves and feathered terrain materials. Original art/coordinates, limb poses, movement speeds, collision, shore classification and saves remain.
- Verification repairs: obsolete door-canvas identification, negative initial animation-preview elapsed time and a fixed-delay courtyard collision probe were corrected without relaxing assertions. Failed/cancelled runs 45535632197, 45540898711 and 45545783494 did not publish; their exact results and trace/screenshot evidence remain in the original review. The final held-input helper additionally rejects crossed cells and requires three consecutive stopped frames with identical fractional feet; 18/18 focused repeats passed before the clean full gate.
- Independent first attempt passed five flows but failed an early audio click-serial increment. Its trace/screenshot were inspected; the result is consistent with the existing 25ms audio-clock repeat-click throttle. All six unchanged tests then passed with Playwright `slowMo: 100` through an ignored config. No runtime, assertion, deadline or dependency changes; this does not establish deterministic rapid-input audio verification.
- Limits/costs: original Brasswake art with UO-inspired calibration, without a claim of exact UO animation reproduction or subjective human approval. No physical-iPhone visual/audio/performance test or subjective listening. One bounded building-renderer worker was used; main/delegated AI and CI/deployment billing are unavailable. No paid-tool/image-generation usage. Work stayed isolated until the preceding audio agent completed; its release and closure are preserved.

## Stable Audio soundtrack and generated effects

- Scope: complete soundtrack/effect replacement. Status: complete, all milestones. Classification: complex.
- Released source: `eb8f960a2587b849745f73858013b92933d15ef1`. [Actions 45526104577](https://github.com/caseyschindler123/Brasswake/actions/runs/45526104577) passed required core/build/protocol checks, all 438 browser cases (146 each on phone Chromium/WebKit at 390x720 and desktop Chromium at 1280x800), the aggregate, Pages deployment and all five hosted player/audio/offline flows, with zero retries or skipped required cases.
- Independent verification completed 2026-11-25 02:46 UTC: exact hosted commit/HTML plus all five fresh-browser public-control flows passed; production dependencies remained real and hosted debug handles were absent. All 92 served audio files matched prepared output-catalog hashes and sizes (29,528,911 bytes). Hosted audio/player screenshots were opened.
- HTML SHA-256: `6ce6d01abc28d6f8a8feefc3bd19ae72203743eaf6b3302975216bebe2509d1a`.
- Hosted recheck: two independent attempts passed four flows but offline downloading encountered GitHub Pages HTTP 503 responses for unchanged `art/p/G03_1.webp` and `art/p/DG02_1.webp`. The first trace/screenshot and both network failures were inspected; the first file then returned HTTP 200 with bytes matching the tracked asset. A final fresh run reused all five original hosted tests and assertions, with a bounded public-download-recovery hook armed. All five passed in 1.1 minutes on the unchanged release; no public Retry download click was needed in that passing run. No test assertions, per-test deadlines or automatic retry settings were changed. Transient provider failures can still require the displayed Retry download action.
- Shipped: all 28 music entries replaced by the captured Stable Audio set, with prepared repeating themes, victory/death cues and actual tavern/dojo/cards routing. The 64 generated effects cover four footsteps per material, separate opening/closing doors, combat, spells, activities, creatures, ambience and feedback. Responsive fallback, independent mute, bounded loading/cache/voices, cache revalidation and coherent offline copies remain. Normal saves, progression/damage rules and audio settings keys are unchanged.
- Verification repair: unavailable surface creature/resource placement retains its queued respawn and retries after one second; normal delays, protection and rewards stay unchanged. Pure regression tests and the real theft case deliberately block one placement before requiring recovery. Same-region town/wilderness changes also stop old ambience. Saved-house recovery now searches all four bounded-ring edges, retaining region and safety rules, IDs and contents.
- Local evidence: core/build/protocol checks, 78 integrated focused cases, final 45 audio/smoke cases, 32 targeted units, eight preparation tests, three art-tool tests and all 590 packed assets passed. All 92 originals retain captured hashes. Verification repairs additionally passed nine rescue repeats, 43 protocol checks, ten house-recovery regressions and 18 house browser repeats; core/build passed again. Phone/desktop audio captures were opened. Earlier interrupted local full runs and failed CI at `30147c1`/`2ccfdf5` are retained in the original review; they are not complete passes. Final CI above is the authoritative clean full gate.
- Limits: no subjective musical/foley listening, physical-iPhone silent-switch/audio, speaker balance or device-memory/performance approval. Phrase recurrence and seam/level measurements do not prove human musical/aesthetic quality or inaudibility of saturation in a raw generated source. Exact footstep Sampler prompt text was not retained; source/archive hashes and material identity are preserved. No additional paid generation or purchase occurred in implementation; task-specific AI/subscription allocation and CI billing are unavailable, with no delegated AI agents. Private billing evidence and raw originals stay outside git.

## Offline play and portable saves

- Scope: offline play. Status: complete, all milestones. Classification: complex. The prior publisher handed off after closing the battle/world release; its changes and held local audio edits were preserved.
- Released source: `8b83e29242bd3535088da87bcd412d131b1ef1b7`. [Actions 45484206324](https://github.com/caseyschindler123/Brasswake/actions/runs/45484206324) passed core, all 429 browser cases (143 per phone Chromium/WebKit 390×720 and desktop 1280×800 profile), aggregate, Pages deployment and all four hosted flows, with zero retries or skipped required cases. Deployment/live job completed 2026-11-24 21:42:04 UTC.
- Independent verification: source/hash receipt `2026-11-24T21:42:58.946Z` (UTC), followed by 4/4 fresh-browser hosted flows passed in 46.6s, including offline download, closed-page reopening, actual SQL, device save, file backup while disconnected and file restore. Hosted title/backup/offline-save captures were opened; phone/desktop local screenshots and real persistent-browser restart with its server stopped were also inspected.
- HTML SHA-256: `cae1bd9824ed80952643fb17288cd3c067ae6383e1ddcc3fc8557e20760a5e3d`.
- Shipped: explicit whole-game download with verified progress/readiness and resumable failures; complete-release activation with existing-tab asset isolation; packaged SQL/fonts and all current art/music; title/Hero Save now, truthful storage failure alerts and portable file/code backup/load. Account v9/character v8 and battle rules remain unchanged.
- Local evidence: required full verify passed core and finished 421/423 UI cases; two prepared fixture failures were corrected without runtime/stat/timing changes and rerun (24 existing comparison cases plus 3 corrected adverse-RNG regressions; 12 native escape/compatibility cases). Final offline matrix passed 15/15, and 33 current build/offline/server/workflow checks passed. The exact-commit CI above is the clean complete release gate. Earlier local fingerprints/failures remain identified in the original review.
- Limits: no physical-iPhone Home Screen/native Files chooser/audio/performance or human-learning study. Browser storage remains under browser control; clearing site data removes device progress/downloads, so separate backups remain useful. Detailed ignored logs, browser profiles and images supplement this tracked evidence.

## Worlds, movement, living places and battle risk

- Scope: worlds and living places and battle risk/actions. Status: complete, all milestones. Classification: complex. Battle implementation/validation belonged to Casey's separate audit task; this task integrated and published the combined release.
- Released source: `8602fa54fa1502f693b93e89be297c245be15427`. [Actions 45434557202](https://github.com/caseyschindler123/Brasswake/actions/runs/45434557202) passed required core checks, all 411 browser cases (137 each on phone Chromium/WebKit390x720 and desktop1280x800), aggregate, Pages deployment and all three hosted flows, with zero retries or skipped required cases. Deployment completed 2026-11-24 17:06:22 UTC (09:06:22 PST), while the desktop connection was interrupted.
- Independent publisher verification: source/HTML receipt `2026-11-24T19:49:52.877Z` (11:49:52 PST), followed by 2/2 hosted visible-control rescue/arrival and real SQL/progression/export/import/reload flows (25.7s). Hosted world/arrival captures were opened. The battle owner independently verified identity at `2026-11-24T19:50:25.896Z` and passed 2/2 hosted phone/desktop query-comparison, response and next-action checks (24.5s); both captures were opened. Production SQL dependencies remained real and localhost debug handles were absent.
- HTML SHA-256: `ce38b32880397ff72f29a89ce333761f3afd4fa2789de090d60822ccd09a8799`.
- Shipped: three isolated worlds with one main/four supporting characters each; account v9/character v8 migration; free creation appearance and avatar preview; save/return selection; continuous steering/stopping and distance-based gait/resources; stable head proportions, softened actor edge and anchored twelve-pixel names; essential text/header contrast and installed-app inset; persistent Return control; continuous indoor town music, buffered outdoor changes and location labels. Fitted doors, porches/awnings/window caps, business signs/discovered map symbols, pavement edging, purposeful residents/frontages/smoke and deeper furnished dungeon walls reuse all 526 unchanged packed assets.
- Integrated battle scope: direct tactical actions, single-query exchanges, visible health/intent and role phases, finite bandages/response-costed draughts, meaningful support actions and persistent engagement/pursuit. SQL thinking time and death penalties remain unchanged. The battle owner's focused rules/resource/pursuit/layout evidence and three prepared earned campaigns are recorded in the original review.
- Local/core/focused evidence passed, including world/save isolation, creation, movement/collision/gait, music, keyboard, service discovery, NPC/building/dungeon visuals and corrected full-day routes. Earlier full local commands retain their failures; the final clean complete gate was exact-commit CI. Superseded [88f0003 run](https://github.com/caseyschindler123/Brasswake/actions/runs/45413699533) and [38b435f run](https://github.com/caseyschindler123/Brasswake/actions/runs/45426670144) did not deploy. Repairs retained assertions and covered reachable battle preparation, native fractional lane centring, stable checkpoint reloads and five farewell distance phases across all profiles.
- Limits: no physical-iPhone Home Screen/audio/performance check or human learner/long-session balance study. Hosted battle access/position/Strike were prepared through public save import with normal combat stats/resources. Detailed ignored logs/captures supplement this tracked evidence.

## SQL answer power and battle comparisons

- Interaction notes for SQL battle feedback. Status: complete, all six milestones. Classification: complex.
- Released source: `9853ea269167c6bc4fa7af44d7d09f7315fa15fd`; gameplay implementation: `8a9793452352c754792b5c3bbbe549bf2d52be0e`. The final source adds a test-only joystick event-boundary correction; game HTML is unchanged by that repair.
- Deployment: [Actions 45375146692](https://github.com/caseyschindler123/Brasswake/actions/runs/45375146692), successful core, all 324 browser cases (108 per profile), stable aggregate, Pages deployment and hosted source/hash plus all three UI flows. No retries or skipped required cases. The [superseded run](https://github.com/caseyschindler123/Brasswake/actions/runs/45369173416) failed a pre-existing joystick timing assertion in phone Chromium; its remaining WebKit job was cancelled to unblock the corrected full run. It did not deploy.
- Independent live verification completed 2026-11-24 11:25:06 UTC (America/Los_Angeles: 03:25:06 PST). Source/hash receipt timestamp: `2026-11-24T11:24:18.197Z`. Exact source/hash and all three real hosted flows passed: battle comparison through public save import/visible controls, full rescue/arrival and SQL/progression/export/import/reload. Production dependencies remained intact and hosted debug handles were absent. Opened the hosted battle comparison capture. An earlier independent navigation attempt timed out before battle interaction; the unchanged checks passed sequentially afterward.
- HTML SHA-256: `75f8609d86c130947c18a215ed34b75c9792ec23d2113b2862606694b6a1fa0c`.
- Shipped: result-based query power scales battle damage/effects separately from weapon accuracy; correct/partial/extra-row/sorting answers receive visible strength, while wrong answers have no useful attack. Immediate paired SQL, verified small corrections or labelled reference solutions, highlighted differences and short explanations teach without an acknowledgement. Free-fix snippets retain the phone keyboard; expanded results retain their action footer. Zero-power swings are skipped while retaliation remains. Hint/show learning protections, full-correct lesson/contract gates, saves, assets and runtime dependencies are preserved.
- Local evidence: local verification passed all core checks and 324 browser cases on the gameplay implementation; focused pure grading/correction checks, repeated automated battles and opened 390×720 Chromium/WebKit plus 1280×800 desktop captures informed the recorded fixes. The final test-only repair passed nine focused repetitions (27 interruption events), exact position/no-travel assertions, rebuild HTML equality and diff checks. The final CI independently reran every required check on the released source.
- Limits: prepared mistake battles and agent UX review are not a human learner study or naturally earned campaign; full guided-day cases separately cover normal progression. No physical iPhone test or general proof of SQL equivalence. Detailed ignored logs/screenshots supplement this tracked evidence.

## Marigold rescue and full-script writing review

- Scope: boat intro and writing review. Status: complete, M0–M7. Classification: complex. [Script coverage and limits](STORY_COVERAGE.md).
- Released source: `d516ce18daf1a4b4e9d6639e9b981f668a60451e`. [Actions 45350677507](https://github.com/caseyschindler123/Brasswake/actions/runs/45350677507) passed core, all 300 browser cases (100 per profile), the aggregate gate, Pages deployment and both hosted player flows, with zero retries.
- Independent live verification: `2026-11-24T08:33:12.742Z` (UTC). Exact published source/HTML and two explicitly enabled hosted phone-Chromium flows passed: visible-control rescue through Tallyport, plus real SQL, skills/targets/locks and export/import/reload. Debug handles were unavailable; actual hosted rescue/crossing/gangplank/world/restored captures were opened.
- HTML SHA-256: `6a6cf287a28371554e5ad3156975c7a10a3549ea6bc5d3181104d1b7f82ebbee`.
- Shipped: customized-avatar rescue and walkable Marigold with one new deck asset; saved on-boat name/homeland/reputation conversation; coherent three-day crossing and shore handoff. The full script uses connected ordinary speech and grounded character knowledge. SQL/Ledger, table/row/column/query/result, source/practice records and safe ability application precede independent work; guided encounters, utility work and all guided fishing casts retain taught SELECT/FROM forms. Weapon holding/equip/reload, supplies and readable gold-pile rewards are retained and verified. Account v8/character v7 and older progress are preserved.
- Other checks: clean local verification passed required non-browser checks/build, 526 packed hashes and all 300 browser cases. Twelve ordinary-resource full guided days covered all four professions on 390x720 Chromium/WebKit and 1280x800 desktop; mage took actual fishing and other professions the offered optional skip. Opened affected intro/SQL/weapon/reward/fishing/cellar/farewell captures. New-art packer checks (2) and exact-source replay passed; all 525 older packed outputs stayed unchanged. Generated script review compared 5,334 combinations against baseline gameplay fields.
- Limits: no human beginner study or physical-iPhone test; source review does not claim manual play of every optional story branch. Existing saves resume their own progress. A failed standalone deck-image download needs reload to retry, with visible skip/save exits available; offline/general asset retry is outside this release. Ignored local receipts and screenshots supplement this tracked evidence.

## Backstab and path balance audit

- Scope: warrior, mage and thief playthrough audit. Status: complete, milestones 1–5. Classification: complex. [Campaign results and limitations](PATH_PLAYTHROUGH_AUDIT.md).
- Released source: `dab3b4a5361468ab793b347c0472fcf6ddff5b23`; gameplay implementation: `ae490793c84c2de07e138450c54ca67720d46aee`. Later fixture/CI commits retain that built gameplay.
- Deployment: [Actions 45322676588](https://github.com/caseyschindler123/Brasswake/actions/runs/45322676588), successful core, all 288 browser cases (96 per profile), stable aggregate, Pages deployment and hosted commit/HTML/player-flow verification. Required browser profiles now run in parallel with zero retries and all checks retained. Earlier failed runs did not deploy; their fixture causes and focused repair evidence remain in the original review.
- Independent live verification: 2026-11-24T04:27:56.201Z (UTC). Exact source/hash and one explicitly enabled hosted phone-Chromium real-SQL flow passed, covering twenty skill controls, three stat controls, targets/locks, export/import/reload and unavailable debug handles. Hosted world/restored-character captures were opened.
- HTML SHA-256: `287172c77d4d16fb6b50b3ab590b1767d82b3893891f7e56fb7b6b5d394f0f8d`.
- Shipped: concealed rear-approach Stealth/Fencing Backstab, reveal/retaliation, pursuit/escape/reconcealment and same-living-target wounds/Examiner phase recall for 120 seconds of active world play. SQL questions/menus pause that timer. Busy Flee, repeat theft rewards, caught-theft pursuit and wrong/Shown learning defects were repaired; action odds and support feedback match their rules. No save-format, raster-art, runtime-dependency, starting-stat or gain-curve changes.
- Other checks: clean local verification passed all 288 browser cases, required non-browser checks and 525 packed hashes. Focused pursuit/ownership/active-clock/action and fixture regressions passed; affected 390×720 phone and 1280×800 desktop captures were opened. Parallel-core/selection/release-gate checks passed. Twelve selected compressed earned campaigns completed all eight Trials; an earlier failed thief Council attempt and preparation replay are retained.
- Limitations: compressed automated Trials audit, not a human beginner/long-session study or every optional quest/all 28 floors with each earned build; no real iPhone test. Path query counts include different optional/support content and do not establish equal-content DPS. Hosted UI covers progression/persistence; Backstab loops are verified locally and in exact-commit CI. No paid image generation or art-setting changes. Detailed ignored logs supplement this tracked record.

## Skills, attributes and directional NPCs

- Scope: skills, attributes and directional NPCs. Status: complete, milestones 1–7. Classification: complex.
- Released commit: `aec11c0124479aee5feb0d906f871a15e2a6f1aa`.
- Deployment: [Actions 45237450851](https://github.com/caseyschindler123/Brasswake/actions/runs/45237450851), successful complete release gate, all 243 browser cases (54.3 minutes), deployment, hosted commit/HTML verification and one hosted player-flow case.
- Independent live verification: 2026-11-23 19:22:41.224 UTC. Exact source/hash and one hosted phone-Chromium player-flow case passed with UI explicitly enabled, real SQL and no debug handles. The flow covers twenty skill controls, three attribute controls, targets/locks, export/import and reload. Hosted world and restored-character captures were opened.
- HTML SHA-256: `c3096af4bde8a6c12492fd785f78415f1fc102d34255e52df60d38149c18a1e9`.
- Shipped: twenty skills with a 700-point shared budget; Raise/Lower/Lock and stop targets; independently controlled STR/DEX/INT, health/mana/stamina, warrior/mage support actions, physical concealment/Stealth and prize stealing, optional lockpicking/disarming, Inscription/Carpentry recipes and household benefits. Human NPCs share hero body layers, eight-direction walking and stable varied appearances. Account v8/character v7 migration preserves existing occupied slots and learning history.
- Other checks: local verification passed all 243 browser cases without retries or skips, required non-browser suites and 525 packed hashes. Twenty-three focused pure checks plus targeted combat cancellation, affordability, migration, diagonal movement and NPC material/cache regressions passed. Opened affected 390×720 phone and 1280×800 desktop captures, including skill/combat/stealth and directional NPC/dojo scenes. Development failures were corrected before the clean local and exact-commit CI gates; assertions and art baselines were retained.
- Limitations: no real iPhone test or human learning/natural-progression balance study. Further proposed professions remain planned in the gameplay docs. Existing packed art was reused without image generation or changes to art-generation settings.
- Supporting receipts/logs: `work/live-release.json`, `work/skills-release-verify.log`, `work/skills-ci-release.log` and `work/skills-independent-live.log`; ignored evidence supplements this tracked record.

## Cartography, travel, controls and towns

- Scope: cartography, wayfinding and the Grand Atlas. Status: complete; all eleven scope requirements closed. Classification: complex.
- Released commit: `17441a11ff97e72e3381cff86f59fc2dad23f691`; implementation: `2c5478506223e119a2cbc786cdcd72334300a16c`; saved-landing repair: `87830f6bcc694072a28eb1d1c791333602ab28f1`. Outstanding workflow/context changes were included in ancestor `b401987254c834710bb234781c95842a2f129dec`.
- Full exact-commit CI: [validation 45207089335](https://github.com/caseyschindler123/Brasswake/actions/runs/45207089335), all 210 browser cases and required non-browser/asset checks passed. Branch deployment was correctly skipped. [Main deployment 45218033858](https://github.com/caseyschindler123/Brasswake/actions/runs/45218033858) passed applicable checks, deployment and hosted commit/HTML verification; its test-only diff selected no additional UI.
- Independent live verification: 2026-11-23 16:40 UTC. Exact source/hash plus one hosted phone-Chromium player-flow case passed with `BW_LIVE_UI=true`, real SQL dependency and no debug handles. Local local verification also passed all 210 browser cases; affected phone 390×720, desktop 1280×800 and hosted captures were opened.
- HTML SHA-256: `c1634eb4096cd95e365fe20d69bb36846638fd89e18072badd02012ee4206ba7`.
- Shipped: per-character black exploration maps/minimap, eight free chart/map shops, expensive regional surveys with same-region travel, ferry-aware waypoints and physical signs, capital-only installed household Grand Atlas, joystick-only touch movement with nearby tap interaction, purposeful staffed premises across all eight regions, modular dojo/door construction and audio, 24 saved upper rooms/stairs, and deep harbour water.
- Other checks: 525 packed hashes, twelve pinned art-tool tests, exact durable-source replay of all three new atlases/generated coordinates, and focused purchase/slot/cloud/arrival/door/joystick regressions. Two earlier CI runs each stopped at 209/210 and did not deploy: an actual wandering-creature landing bug was fixed; the later WebKit test-copy readback failure was disproved against the trace's exact opaque PNG and fixed in the test without weakening colour or persistence assertions.
- Limitations: no real iPhone test or human learning/natural-progression balance study. Image generation estimate: $0.166495 new, $1.384821 cumulative of the authorized $20 art allowance; main/delegated AI and CI billing unavailable.
- Supporting metadata receipt: `work/live-release.json`; detailed failed-run traces and local screenshots remain supplementary ignored evidence.

## World and harbours

- Scope: world map, capital and harbours. Status: complete.
- Released commit: `fc139f2b5aa6f34c056d4361e15b3d6804f2d0a6`; implementation commit: `9d345e5fc92363e82d18ee23e71731227f9fc372`.
- Deployment: [Actions 45150959839](https://github.com/caseyschindler123/Brasswake/actions/runs/45150959839), successful build, deploy and live checks. [Repair-branch validation 45143957610](https://github.com/caseyschindler123/Brasswake/actions/runs/45143957610) passed all 165 browser cases on the released commit before main advanced.
- Independent live verification: 2026-11-23 09:59:00.437 UTC; exact commit/hash and one hosted player-flow case passed. Required local/live screenshots were reviewed.
- HTML SHA-256: `f2bc77d0e56ca18b1ec0e3b400ad6b64f9cfd19c68ff5691cb87aa3bdbdbeaf3`.
- Other recorded checks: full local verification with 165 browser cases, ten art-tool tests, 522 packed assets and exact world-art replay. The original CI attempt timed out after 160 passing cases and did not deploy; the successful repair supersedes it.
- Limitations: no real iPhone test. Earlier prepared fixtures do not establish human learning or natural progression balance.
- Supporting receipt: `work/world-rebuild-release.json`.

## Story and first day

- Scope: story, writing and first-day audit. Status: complete, M0–M7.
- Released commit: `3e26592de0e2913ed71854ad27a92849f3f07c58`; implementation commit: `0ba9ab5658ae8c27758915238b4a6d721c3f8c07`.
- Deployment: [Actions 45120834691](https://github.com/caseyschindler123/Brasswake/actions/runs/45120834691), successful build, deploy and live metadata/hash checks. [Repair-branch validation 45117153195](https://github.com/caseyschindler123/Brasswake/actions/runs/45117153195) passed all 135 browser cases on the released commit; deployment was correctly skipped on that branch.
- Independent live verification: 2026-11-23 06:01:31.963 UTC; exact commit/hash and hosted phone-Chromium player flow, including the manifest query, passed.
- HTML SHA-256: `76303483b0d4ec4d7a42fe5abbc0a52264ee44aeb031f9e5e95f282e2a1ca607`.
- Other recorded checks: full local gate with 135 browser cases and review of affected phone/desktop scenes and equipment compositions. Original CI timeout after 119 passing cases was repaired before publication.
- Limitations: no human SQL beginner study and no real iPhone test.
- Supporting receipt: `work/story-first-day-release.json`.

## Dungeon rebuild

- Scope: all eight dungeons. Status: complete.
- Released commit: `5f9812ba15f635442b061551a6a6cec94b2fd673`.
- Deployment: [Actions 45096790415](https://github.com/caseyschindler123/Brasswake/actions/runs/45096790415), successful complete release gate (102 browser cases), deploy and hosted player flow.
- Independent live verification: 2026-11-23 02:19:11.146 UTC; exact commit/hash, hosted player flow, published dungeon atlases and settled reload rendering passed.
- HTML SHA-256: `455a301d9f2e7b8d9c4be687e88a39173af7cb4e46ca03294d585650f7e68b2c`.
- Other recorded evidence: all eight complete UI walking expeditions across 28 floors, 25,542 steps, 137 fights and 138 queries; 22 dungeon regressions, 514 packed assets and five art-tool tests. Local checks were split across focused runs after the compact-save repair; the full final local gate was not reported as passing. Exact-commit CI supplied the complete gate.
- Limitations: prepared high-skill characters and accelerated presentation waits; no natural-progression timing or real iPhone measurement.
- Supporting receipt: `work/dungeon-release-receipt.json`.

## Soundtrack

- Scope: complete soundtrack. Status: complete.
- Released commit: `ec29131e8560b286814a2e43b2e0ff723cec7095`; initial implementation `c1235ee6bf21ce1b29227332b1008ef13eda82c0` failed the cue-duration regression and was corrected before release.
- Deployment: [Actions 45085441217](https://github.com/caseyschindler123/Brasswake/actions/runs/45085441217), successful complete gate (69 browser cases), deploy, exact live metadata/hash check and hosted player flow.
- Independent live verification: 2026-11-23 00:06:41.337 UTC; exact commit/hash, hosted player flow and all 28 published music files passed. An initial page-load timeout was followed by an unchanged passing retry.
- HTML SHA-256: `df38fe30c2333e7213f9284aeccdab4c54ae86f2579088da8166dee3dc24178b`.
- Other recorded checks: full local 69-case browser gate, six audio/MIDI pipeline checks, eleven music regressions and phone/desktop visual review. The release contained 26 MP3 loops and two PCM WAV cues, totalling 29,523,464 bytes; 511 packed assets matched.
- Limitations: real iPhone playback and human speaker/listening assessment remain unverified.
- Supporting receipt: `work/soundtrack-build/work/soundtrack-release.json` (the soundtrack worktree's ignored receipt).

## Magic and sound

- Scope: magic and sound presentation. Status: complete.
- Released commit: `7956eaa5b32b0a5cb63d15d5eed24e35b5046726`.
- Deployment: [Actions 45078384390](https://github.com/caseyschindler123/Brasswake/actions/runs/45078384390), successful build, deployment and hosted player flow.
- Recorded live commit/hash verification: 2026-11-22 22:44:45.532 UTC.
- HTML SHA-256: `870b63dc5ce3259122bbc27e73dd14c5ba565caa8d877f0d56f1332b5e48fbb3`.
- Other recorded checks: local gate with 60 browser cases, four sound/magic regressions, 21 workflow checks, engine/poker/casino suites and 486 packed assets. Affected 390×720 Chromium/WebKit and 1280×800 desktop scenes reviewed.
- Limitations: real iPhone audio, silent switch and speaker mix unverified. The additional music themes planned at this release subsequently shipped in the soundtrack release; continuous ambience remains planned.
- Supporting receipt: `work/magic-and-sound-release.json`.

## Playability audit

- Scope: playability audit and repair. Status: complete.
- Final released commit: `571e888fe89819383ee66880fbf84c24fd8c27dd`.
- Deployment: [Actions 45072455926](https://github.com/caseyschindler123/Brasswake/actions/runs/45072455926), successful full gate (42 browser cases), deployment and live checks.
- Independent live verification: 2026-11-22 21:43:40.103 UTC; exact commit/hash and hosted flow covering creation, commented SQL, navigation, save export/import and reload passed; settled reload rendering was also reviewed.
- HTML SHA-256: `90465ead81a7efa42046279ddbf026c8034af709628388fb4fb2a0c447c4c0f7`.
- Other recorded checks: full local gate, engine/poker/casino suites, 21 workflow checks, 486 packed assets and affected phone/desktop screenshot review.
- Limitations: optional branches were not exhaustive; prepared later-content fixtures do not establish endgame balance. No real iPhone audio/keyboard test.
- Supporting receipt: `work/playability-audit-release.json`.

## Automatic coding workflow

- Scope included the automatic coding workflow. Status: complete. Later process refinements are recorded in the current workflow and decision logs.
- Released commit: `11822f619f9ef78d0a3b4eb936865249080f242e`.
- Deployment: [Actions 45059565665](https://github.com/caseyschindler123/Brasswake/actions/runs/45059565665), successful build, deployment and exact live commit/HTML hash checks; completion recorded 2026-11-22 19:17:35.051 UTC.
- HTML SHA-256 value: unavailable in the retained completion receipt. The receipt records that the check passed; no value was reconstructed or invented during reconciliation.
- Other recorded checks: 21 workflow checks, engine/poker/casino suites, 486 packed assets and unchanged built HTML. Twenty-seven browser cases were discovered; none were run for this framework-only release.
- Limitations: this release did not establish game UI or real-device behavior.
- Supporting receipt: `work/automatic-workflow-release.json`.
