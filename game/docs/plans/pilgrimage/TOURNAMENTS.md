# Pilgrimage tournaments and monastery grounds

[Integrated plan](../2026-12-22-pilgrimage-release.md) and [verified release](../../RELEASE_HISTORY.md#pilgrimage)

**Released with Pilgrimage.** Complex because a live fight can stop during a save, while its registration and the household clock have different owners. This plan covers physical places, public meetings and combat. The [manuscript](../../pilgrimage/README.md) owns the performances. Use P0–P9, the continuity book and the corresponding M, L, R and V cues by ID. [Campaign](CAMPAIGN.md) owns the main character’s invitation, legacy conversion and durable personal scenes. Competition owns the draw, competition outcomes and eligibility projection used across all interfaces.

## Personal venue review

Casey approved [all eight venues](TOWNS.md#stadium-review-december-24) as shown. Use the approved gallery as the reference. Keep any material revision subject to review.

The final parcel measures 29 by 24 tiles. Keep fallback placement available when a legacy home occupies the preferred parcel.

## Walk from town to the field

Give all eight monasteries working grounds. From the main approach, a player should see a public entrance, find the teaching rooms and practice court, then follow signs along a walkable outdoor route to a separate stadium with its own gate, board, stands and field. Allow direct arrival from town. Keep the teaching hall, common table, guest access and work areas usable on meeting days. Register the practice ring independently so an open draw never consumes it.

Survey generated terrain and lots at the integration revision using [Measured town design](../../TOWN_DESIGN.md). At revision 71685cb6, [venue occupancy](../../../src/scene_venues.js) installs and removes indoor actors, [cartography](../../../src/scene_cartography.js) sends several contacts to the dojo and [gameplay](../../../src/game.js) treats leaving a ranked hall as conceding. Give each actual destination a stable anchor, visible sign and reachable interaction face. Replace indoor assumptions in tracking, scene ownership, roster changes and exits. Crossing a threshold between rounds must preserve registration.

Before painting, draw each proposed parcel and connecting route north-up and projected. Record world origin, extents, elevation, floor IDs, openings, legal slopes, stair landings, door swings, sightlines, collision and usable cover. Measure against the 1.5 m tile and 2:1 camera. Prove a complete lap, a cross-field interception, room to break bow range and clear routes around each obstacle. Reserve crowd circulation outside the rails. Survey roads, service lots, bridges, docks, ferries, water, spawning, homes and expedition returns. Expand onto surveyed adjoining land where necessary. Recheck both travel directions, old saved positions and mounted approaches. Provide safe dismount and horse retrieval outside the field. Final coordinates and capacities require the survey.

| Venue | Local design and increase in scale |
| --- | --- |
| P1 Tallyport | A harbour yard, repaired timber rail and low benches. Keep a clear view across the broad pitch from the street. |
| P2 Brackwater | A reed-edged boardwalk from the house to a dry timber spine, low woven rails and waterside seating. Keep boat traffic clear. |
| P3 Haverly | Follow a grass bank down to a chalk oval. Cut the seating into the hill and leave breathing room at the east edge. |
| P4 Four Fords | Two bridge approaches meet a broad platform. Close the field gates during play, keep public routes open and moor the musicians outside. |
| P5 Cinderwick | Masonry steps, vent grilles and stacked stone seats. Warm light reaches the upper crowd without obscuring attack cues. |
| P6 Kell | Descend into an open quarry with faceted walls and long banks of seats. Pair echoes with visible flags and control reflected glare. |
| P7 Highwatch | Sheltered passages open onto exposed earth, wrapped rails, windblown cloth and high terraces. Dress the approach for the actual season. |
| P8 Aldermoot | Reveal the grand coliseum from the road. Keep the approach playable through the arch to white stairs and multiple galleries. Raise the awning in sections, carrying sunlight and sound across the bowl. |

## A meeting the player can visit

Tie preparations to the next opening. As it approaches, workers set out seating and signs, visitors arrive along real streets and local conversations change. At opening fill the rail first, then terraces, with distinct groups, ushers and late arrivals. Let nearby spectators react to a heavy hit, narrow escape, recovery, yield or upset in time with the action. In Aldermoot carry the response up through the galleries. Between bouts let people move, talk and trade places. After closing disperse them toward town. Reconstruct the appropriate phase directly after sleep, travel or reload. Respect weather, existing jobs and actual attendance. Move each named actor once and use the V substitute when needed. Keep stairs, entrances and ordinary services clear.

Someone walking past an active field can see two fighters move, commit, miss, heal and finish. **Watch a bout** gives a rail view of a live local exhibition. Allow free requests even when registration is closed. Run both sides through the same movement, visibility, costs, recovery, safety and opponent logic as player bouts. Give them their own resources and targets. Neither side can hit a spectator. Preserve the exchange when switching viewpoints. Leaving returns to the gate. Afterward offer draw inspection or return. Keep reported bracket results separate from these unscripted contests.

Show names, times, footwork and a study cue tied to each actual fighter. Let players scout from the stands, inspect the slate and try a free practice bout. On exhibition defeat offer the study cue again. On victory offer another bout. Watching, practice and exhibitions leave awards, teaching, entry, private reactions and pending opponents untouched. No entry fee, practice purse or mark.

## Registration, return and settlement

Use [WorldCalendar](../../../src/world_calendar.js) for every surface. Fresh entries run on days **2, 5 and 8** of each ten-day season from sunrise up to the instant dusk begins. Calculate exact crossings with phaseStart, including drifting daylight. Show venue, year, season, day and time to opening or closing. The optional reminder rolls forward after a miss and reserves nothing. Display the next eligible destination independently. Winter day 8 after closing points to spring day 2 next year. Foreground play and permitted sleep by another household member can advance the date. Offline absence and modal scripted dialogue cannot. The ordinary calendar and board can advance while open. Refresh the displayed window and recheck on acceptance.

Resolve P0a in order on display and again on entry.

1. Supporting characters watch and use their own names in practice or exhibitions. Only the main entrant controls the official slate.
2. Finish an interrupted local public award. Resume a local saved draw at any hour, or track or explicitly withdraw from a draw elsewhere. Allow one active official draw. Leave other sessions running across days.
3. A completed venue offers exhibitions. Otherwise direct unmet L2 and M-07 requirements to their proper contacts, preserving deferral. Point early visitors to the next missing mark and its teacher. Optional scenes, lessons, professions, equipment choices and expeditions never gate entry.
4. Check the local settlement date before the calendar window. Show the next valid date for either refusal. Offer entry or watching. Commit only on entry. Store P0c choices once and respect privacy.

For P1–P7, save two named locals followed by the master. Alternate the locals on successive fresh draws after defeat. Persist order through breaks. Each award immediately opens the next qualification and creates its dated R entry. Seven marks qualify for P8. Use the authored eight-person, three-round bracket, fixed reports, disclosure order and retry roster. Keep the unresolved finalist hidden until the specified result. Offer M-18 before the final. The playable result decides the title.

At every slate allow study, taking the field, returning later and confirmed withdrawal showing the next date and a keep-place option. After either preliminary win allow continuing or taking a break. A tie replays that bell. After an interrupted fight both opponents return rested to the same bell. Resume at the first unanswered beat. Choose first appearances and P9 returns by person, including P8 exceptions. Only refer to observed tactics and present spectators.

Defeat, yield and withdrawal end this draw and bar another entry here on the **settlement date**. Use the first opening strictly afterward everywhere. For example, a day 2 entry lost on day 5 can restart here on day 8. Record the opponent for defeat, the remaining qualification and next date. Preserve earned marks and prior titles. A missed opening costs nothing. On return the road book shows the active slate or next eligible town and full date, independently of private visits. Settle a win once before personal scenes, keep private invitations separate and deliver deferred observations at a quiet moment. After completion continue public meetings, watching, practice and exhibitions without reopening the campaign.

## Fight across the whole field

Replace the current single-master ranked check and indoor spectator loop for these meetings. Adapt [live combat](../../../src/combat/live_combat.js), its [controller](../../../src/combat/combat_controller.js) and [scene geometry](../../../src/scene_combat.js). Start both rested. Use the player's equipment, learned actions and available supplies. Keep ordinary attacks, running, recovery, healing and yield accessible. Pause both fighters, timers, projectiles and hazards for required SQL and hidden play. Bound movement by the outer field. Running laps cannot trigger a wilderness leash, auto-concession or teleport.

Give each study cue a demonstrable behavior. Assign distinct styles to the resident opponents, regional masters and qualified visitors. At the championship let fighters combine lessons from every Circle. Keep regional combat queries within the available teaching range. Make silhouettes, ready poses and movement readable even with the sound off. Melee pursuers predict a crossing from visible motion, take a shorter path around cover and commit to a readable strike that can miss. Ranged fighters seek clear firing lanes, maintain distance, retreat from pressure and change tactics when cornered. Vary guard, feint, burst, reach, pacing, spell use and willingness to hold the middle. Let opponents notice a visible heal, close or attack after a reaction delay, break away to heal themselves and re-engage. Respect movement recovery, finite supplies, stamina, mana and real windups. Preserve existing instant player heals. Allow counterplay during visibly committed opponent preparation. Never read queued inputs. Test repeated circling, blocked routes and exhausted resources for stalls.

Use a temporary combat state isolated from durable inventory. Preserve pre-bout supplies, health, mana, stamina and cooldowns even if an autosave occurs during healing. Resolve simultaneous stops together. On yield or the safety threshold stop damage before death, cancel pursuit, effects and queued inputs, restore both sides and return control safely. No theft, corpse, item expenditure or household damage. Persist the ready bell before fighting. Commit accepted results once via [WorldTransaction](../../../src/world_transaction.js), checking world, entrant, draw, round and revision. Reject stale callbacks. Failed writes leave a retryable result. Reload without a committed outcome returns to that bell. Consume Campaign's converted record once and check old indoor saves for safe landing.

## Presentation and proof

A 12 × 12 tile example spans 768 × 384 pixels at the 64 × 32 reference scale before stands or controls. Fitting that width on a 390 px phone would nearly halve character size. Keep the player centered at readable scale and use a directional warning for offscreen threats. Leave enough visible windup to evade a shot arriving from beyond the viewport. Frame both fighters for watching, with a closer follow view. Fade obstructing foreground structures. Test feet, labels, hit targets, recovery, yield and healing under both thumbs, pinch, rotation and keyboard return. Batch distant spectators, animate nearby individuals and measure frame times, input delay and memory in the fullest stands.

Commission measured architecture, field surfaces, gates, flags, signs, boards, marks, seasonal props and crowd layers. Inventory named portraits, fitted bodies, clothing, weapons, grips, mounted arrival, walk, sprint, turn, aim, heal, stagger, bow, yield, officiating and crowd reactions through the [character register](../../character-assets/README.md). Record missing IDs before production and review actual packed poses, contact and portraits against the same actors. Follow [art review](../../ART_REVIEW_PROTOCOL.md) and existing paid generation controls. Mix local instruments, footfalls by surface, bells, wind, crowd swells and arch acoustics with readable visual equivalents. Verify muted play and offline loading.

Before the joint release, test one millisecond either side of sunrise and dusk and at each crossing. Cover every calendar boundary, entry priority, retry, household switch, interrupted award, migration and failed write. Exercise all eight routes and draws with real controls, including out-of-order visits, one complete minimal route, different builds and postgame returns. Compare watched and playable tactics. Check supplies before and after each exit. Run full save, world, combat and browser coverage under [Coding Workflow](../../05_CODING_WORKFLOW.md). Open 390×720, 844×390 and desktop captures, review motion and audio, and record physical device limits.
