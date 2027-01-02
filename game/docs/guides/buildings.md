# Add a building

[All guides](README.md) · [Settlements](../world/settlements.md) · [Town design](../TOWN_DESIGN.md) · [Housing](../systems/housing.md) · [Movement](../world/movement.md)

## Choose a starting point

- **Public venue.** Start with a matching use in [Interiors](../../src/interiors.js). In [scene_venues.js](../../src/scene_venues.js), follow `venueSetup` to the existing slot or use `venueParcel` for a new lot. For a regional refit use the [staffed rooms](../../src/scene_regional_shops.js) with the existing door and each storey’s local floor. Pass a stable plan ID and retain the service ID when moving a venue. [worldGrownBuilding](../../src/scene_world.js) can refuse wet, occupied or protected land. Resolve the siting conflict before placing staff.
- **Measured town building.** Follow the town's own survey. For a custom painted façade, register the foundation and jambs in [LandmarkFootprints](../../src/landmark_footprints.js) using the [footprint procedure](../03_ART_STYLE.md#custom-building-footprints). Keep the door opening, cutaway, collision and floor on the same outline.
- **Household home.** Start with a blueprint in [Estates](../../src/estates.js). Use [estateFloorPlan and estateStairFit](../../src/scene_estates.js), preserve the dry setback, door approach and stored contents, and test relocation. Household access and permission to move an item differ. Recheck the current world and character at confirmation in [game.js](../../src/game.js). Every linked piece must pass [editableBy](../../src/world/housing_furnishings.js) before moving the group.

## Worked example

The [shipped Tallyport](../RELEASE_HISTORY.md#measured-tallyport-town-and-harbour) Harbour Monastery has a round shell, a smaller gallery and two ways out.

1. Match the 13 × 7 monastery in [rebuildTallyport](../../src/scene_tallyport_layout.js). Parcel 3 selects `slots[3 - 1]`. A new measured parcel also needs a matching seeded building, dimensions and slot. Preserve `b.plan.id`. The survey converts coordinates before placement.
2. In [TallyportPlan](../../src/tallyport_plan.js), use parcel-local offsets. The south entrance spans bays 6 and 7. The east door sits at bay 4. Each level lists rooms, links between indexed rooms and fixed fittings. Map fitting labels in `measuredArt`. Reserve door approaches and seats with `measuredProtected` and `measuredSeat` before adding [staff](npcs.md).
3. [MeasuredFloor.compile](../../src/world/measured_floor.js) clips rooms to the outline and builds partitions, openings and collision edges. The exact room name `Stair hall` produces a flight. Ground starts at y=0 with offset 2, upper at y=1 with offset 1. Both yield local (0,2), width 1.28 and run 3. The upper well occupies 4 × 2 at (4,3).
4. Trace `measuredStairs` from the ground approach (0,5) to (0,1) upstairs. In [scene_venues.js](../../src/scene_venues.js), `venueLandingX` checks both shapes, the player's radius and destination occupancy before the floor changes. Keep `venueState` and `restoreVenue` paired for upper (1) and cellar (−1) saves. Store local feet and the ground return separately.

Adapt this check in [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) to catch a door left at the old address when a parcel moves.

```js
test('Monastery exits meet the street after survey placement', () => {
  const hall = require('../../src/tallyport_plan').buildings.find(b => b.id === 3)
  const exits = hall.doors.map(d => [d.side, d.out[0] - hall.x, d.out[1] - hall.y, d.span])
  assert.deepEqual(exits, [['S', 6, 7, 2], ['E', 13, 4, 1]])
})
```

## Template

Copy into the task brief. Fill one floor and route row per level.

```text
[ ] Use <service/home> in <region> with <slot>, <plan ID>, <service or home ID> and <old address>
[ ] Owner <public/household> | enter <who> | use <action + guard> | edit <owner check> | refusal <result>
[ ] Parcel <survey x,y,w,h> | dry approach <tiles> | setback <tiles> | protected route <start → door>
[ ] Door [<S/E>, <bay>, <span>, <use>] | sill <height> | outside and inside <cells>
[ ] Floor <name,height> | rooms [[name,x,y,w,h]] | links [[fromIndex,toIndex,side,x,y]] | fit [[label,x,y,w,h]]
[ ] Flight <start x,y + width,run> | mouths <from → to> | upper opening <bounds> | collision <shape + radius>
[ ] Route <door → staff → stairs → exit> | fixed blockers <boxes> | art <shell, roof, jambs, cutaway>
[ ] Restore <v,id,r,f,x,y,back> | retired position <safe fallback> | test <blocked case + clear control>
```

## Verification

For a permanent lot, follow the [whole exterior example](../../src/scene_regional_diagonal.js) and [review procedure](../TOWN_DESIGN.md#fitted-exteriors-and-occupancy). Start with the road, terrain, parcel, rooms, furniture and traffic. Finish every fixture before the final assignment of residents and visitors. Reconcile people and routes after every change. Check one attached roof, square door heads and glazing against a standing character on each storey. Have an independent reviewer measure each revision against the dimensioned plan before accepting it.

Extend [door depth checks](../../qa/rules/gameplay.test.cjs) and [estate access checks](../../qa/rules/world.test.cjs) as applicable. [Grounds](../../qa/journey/grounds.cjs) checks the monastery guard blocks eastward movement at (1,2) and permits it at (1,3). Add an actual walk from the street. Use the service, ascend and descend on both rails and the centre, reverse on the last tread, reload upstairs and leave. Try a blocked landing and a retired save position. Inspect the threshold, stair guard and roof reveal at 390×720 and desktop. For homes, verify a second character cannot remove another's display.

### Fitting an occupied level

Use the [Monastery and Exchange](../TOWN_DESIGN.md#harbour-room-plans) as the first comparison. Mark the door leaves, staff positions, clear space on both sides of each opening, stair lips and any gallery well. Assign fittings to individual rooms, keeping the public walk and work area clear. Fit a cellar or upper floor against its own footprint. Check exits and the [green guides](../systems/menus.md) with the floor occupied. Trace the visible steps from both ends with a climber at each rail.

### Furnishing a shop

Use the Harbour Workshop in [TallyportPlan](../../src/tallyport_plan.js) as the example. Start from the thresholds, place the staff, reserve an approach to each station, then fit the equipment. Specify the [painted piece](../ARTWORK.md#fitted-shop-art) in the sixth field of the measured fitting. [Regional plans](../../src/scene_regional_shops.js) use the same floor axes with fractional bounds. Remove the former reservation and clear its floor cache when replacing an object. Test every counter from the door in both directions, confirm that an obstacle blocks contact and check the actual purchase and reload.

## Decision log

- 2027-01-02. Check the occupied plan and independently measure each fitted exterior.

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2026-12-28. Include openings, work areas, wells and public circulation when fitting each occupied level.

- 2026-12-28. Check the customer and seller positions against every physical fitting.

- 2026-12-27. Use the Harbour Training Hall to connect measured plans, stair clearance and restore checks. Keep household permissions with the housing owner.
