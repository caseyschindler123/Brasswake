# Time, weather and sleep

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#almanac-and-weather) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Separate the world clock from eligible work time and real deadlines. Sleeping advances the calendar without completing [paid work](../systems/professions.md). [Dropped goods](../systems/inventory.md#item-weight) continue to expire with the game closed.

**Code**  [calendar_screen.js](../../src/interface/calendar_screen.js) · [world_calendar.js](../../src/world_calendar.js) · [world_weather.js](../../src/world_weather.js) · [world_transitions.js](../../src/core/world_transitions.js) · [seasonal_surface.js](../../src/world/seasonal_surface.js)

**Checks**  [almanac.cjs](../../qa/journey/almanac.cjs) · [travel.test.cjs](../../qa/rules/travel.test.cjs) · [playfeedback.test.cjs](../../qa/rules/playfeedback.test.cjs) · [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs)

## Seasons and livelihoods

**Fishing clues.** Revised worlds give a water type to check beside each regional run in the Almanac. The forecast covers the region. Use a green patch to confirm a local opportunity, its depth and remaining supply.

See the [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) for the shipped build.

**Time.** A day lasts 90 minutes. Time passes while you read menus and answer SQL. Ten days make a season and four seasons make a year. Without sleep, a year takes 60 hours. The game stops counting while hidden. Characters in the same world share its date. Winter brings one five-minute light snowfall to Tallyport, with colder conditions inland. [Outdoor lighting](../artwork/field.md#outdoor-sunlight) follows the daylight hours of each season. Brighter nights and reduced effects do not change what can be caught or encountered.

**Clock and Almanac.** Just left of HP, the clock shows the hour and minute in AM or PM, followed by two [painted icons](../../art/ui/calendar-sky.webp). The first shows local weather. The second shows spring blossom, summer sunflower, autumn leaf or winter pine. The accessible name includes the date, season, phase and weather in words.

Tap the clock to open the compact **Almanac** in town, in the field or underground. It opens at the current time. Choose a season and day in the current year or drag **Preview time** to check the local weather, phase, sunrise and sunset. The preview uses the same world seed, terrain and weather intervals as the scene. It cannot change the date, grant work credit or enter an event. Diamonds mark [tournaments](../story/dojos.md) on days 2, 5 and 8. The stadium board handles entry.

**Today** returns to the live date and time. Browsing leaves the shared clock running normally. **Details** shows fishing runs for the selected day. The current date, seasonal progress line, marked tournament reminder, local forecast and sleep status stay tied to live time. Each of the next three 24-hour periods can show one upcoming change. Watch for warnings of snow on high passes during lowland rain. Close the Almanac and tap the minimap for the map.

**Rest.** At a campfire, choose **Rest by the fire** to recover health. You can sleep at a safe fire, at a lodging or in a suitable bed. At a lodging, **Sleep** is the first option. Sleep starts at eight hours. Use − and + to choose from 1 to 24 game hours. The current time and wake time advance together while you decide. Check for events you might miss, then tap **Sleep** to confirm. If you have to wait, tap **Why?** for details. Moving through the world and active SQL editing submitted for crafting, farming or paid work earn credit. Practice and idle time do not. Only one sleep can start on a given game day. Before the next sleep, play actively for at least 45 minutes or the length of the skip, whichever is longer. Waiting in a menu advances daylight without paying off this requirement. Sleep does not simulate a paid shift.

**Seasonal work.** Dawn and dusk improve fishing opportunities. Look for spring smelt and herring, summer offshore visitors and autumn salmon. Some fish require night. Barn owls, horseshoe bats and badgers also favor nighttime encounters. Committed attempts keep their original terms. Cold outdoor regions offer fewer wild plants in winter. Check local sowing conditions, dormancy, rain and seed recovery before spending on a new field. Buyers consider training, season and suitability. Clear cargo and dismount before a permanent placement.

## Regional weather

The prevailing fronts cross from west to east. Some reverse. A coastal town can see rain before its inland neighbor, and a high pass can get snow while the valley gets rain. Haverly’s dry basin has its own pattern. Wind can rise under clear skies. Mist favors calm mornings beside rivers and lakes. Ash is confined to volcanic ground. Tallyport’s single winter snowfall melts by the next dawn.

Use [WorldWeather](../../src/world_weather.js) for weather at a known point. The site blends the habitat, exposure, altitude and moisture of nearby eight-tile areas. Each day has six variable windows with clear breaks. The seed, day and position determine the weather without storing an event list. The same projection drives the Almanac, sleep preview, field light, sound, farm plots and creature territories. A temporary cache lasts at most a day and is discarded when the world, seed or terrain changes. Use the regional town for an underground forecast.

The climate profiles specify percentages of elapsed time at low elevation. In each seasonal row the three numbers mean clear sky, rain and falling snow. The rest is dry cloud or mist, with local ash near the volcano. [Travel tests](../../qa/rules/travel.test.cjs) measure 100 seeded years per area against the design values within three percentage points. Tallyport’s five minutes per winter count separately. Test the basin and hills independently. On exposed ridges expect more precipitation and a lower freezing line.

Snow cover can outlast a storm. Only [SeasonalSurface](../../src/world/seasonal_surface.js) and hydrology grant safe footing. The annual pond, lake and thaw boundaries remain at elapsed days 31, 33 and 39. Keep committed casts, holes, boats and swimmers in the transition checks even when crossing a boundary in sleep.

## Shared world calendar and travel

During restore, include dry returns on [retired roadbeds](../WORLD_ROUTES.md#placement-roads-and-final-trails) in the household surface check, including when the household already has the current water revision. Use the existing staged recovery for positions, return points, remains and outdoor adventurers. Preserve genuine water footing, boats and indoor coordinates. Test a return on both former water and lava crossings.

See the [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods). The game owns one calendar per household, shared by its five character slots. [CharacterWorlds](../../src/character_worlds.js) and the [legacy converter](../../src/progression_reset.js) derive the same initial weather seed from the original slot identity and world index. New households choose their own seeds.

- [WorldCalendar](../../src/world_calendar.js) projects the played millisecond count into year, season, local day and phase. [WorldWeather](../../src/world_weather.js) uses the stored seed and calendar for both forecast and live conditions. Changing real time cannot select a night, reroll weather or mature a field.
- [Daily routines](settlements.md#daily-routines) use local time, sunrise and sunset. A sleep or reload updates street attendance and eligibility to set out from home. A traveler already on an expedition keeps the route and continues on active play time. Skipping to morning grants no kills, earnings or credit toward a pursuit. Travelers resting indoors retain their identity, position and remaining rest across saves.
- The foreground clock runs through menus. Combat pauses while the workbench is open. The calendar uses ordinary query timing. Motion, hazard simulation, vision duration, labor, sleep eligibility and paid orders have separate rules. Elapsed time alone cannot settle a stage. The scene reports the share of simulated travel that moved the player. [CareerContracts](../../src/economy/career_contracts.js) projects that share onto bounded foreground time. A stall, a blocked input or a scene change cannot pay a walking stage.
- Sleep uses a registered page with a specific caller. The hourly selector uses the same page at all three sites. The preview refreshes each game minute. Confirmation checks the chosen hours, wake day and minute, and the list of events the player would miss. Preview and commit recheck the camp, bed or lodging, active character, household, safety and storage state. [WorldTransitions](../../src/core/world_transitions.js) orders boundaries on a disposable draft. [WorldTransaction](../../src/world_transaction.js) guards the device write. Live state changes after persistence. Rejected writes leave the wake and payment available for retry.
- [SeasonalSurface](../../src/world/seasonal_surface.js) combines climate, active fishing commitments, holes, vessels and swimmers before hydrology updates. [Scene staging](../../src/scene_seasonal_surface.js) tests the proposed surface on a temporary map. It checks the entire roster, return points and remains before applying a change. The scene remembers a deferred body and rechecks occupants when a swimmer lands or a vessel leaves. Refresh the chart and navigation from the committed surface. Keep undiscovered terrain hidden.

- [Seasonal environment](../../src/scene_environment.js) uses the same projection for daylight, weather, windows and foliage. Display preferences affect the rendering. Interaction eligibility depends on the world clock. The development fixture is restricted to the visual test surface.

## Decision log

- 2027-01-02. Check saved dry returns on retired planks against the live surface before committing the household.

- 2026-12-31. Show water clues alongside the existing regional forecast. The date, season, clock and run eligibility stay under the current calendar.

- 2026-12-30. Use the approved four-column sky and season sheet in the existing clock and registered Almanac. Keep the HUD to time and two icons. Preview a date and minute without altering the shared world. Put progress and the extended readings under Details.

- 2026-12-31. Refer to [Quests](../story/pilgrimage.md#marks-and-discoveries) for the entrant’s personal records and tournament reminders.

- 2026-12-28. Planned for Northline. Remove the discontinued boost selection pause.

- 2026-12-28. The almanac labels days 2, 5 and 8 **Tournament** for all towns. A reminder for Aldermoot names the **Grand Tournament**.

- 2026-12-28. Regional weather shares fronts across the map and samples each location separately. Keep forecast, sleep and the live scene on one projection. Keep ice safety independent of visible snow.
- 2026-12-27. Seasonal sunrise and sunset still control outdoor color and brightness. The clock no longer changes the direction or length of shadows.

- 2026-12-27. Keep departures on the shared calendar and progress on active play time so sleep can change a crowd without running expeditions in the background.

- 2026-12-27. Give the clock its own Almanac in both the overworld and dungeons. Keep the top bar at its existing height and calculate the seasonal marker from the elapsed fraction of the current day. Preview dates without changing the shared calendar, tournament eligibility, fishing rolls or sleep credit.

- 2026-12-27. Use world time for the sun so sleep and a restored world show the right light immediately.

- 2026-12-27. Separate calendar time from productive time and real deadlines when reviewing an interaction. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
