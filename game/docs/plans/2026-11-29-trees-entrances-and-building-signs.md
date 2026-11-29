# Visible tree trunks, town entrances and building signs

**Status** — Casey approved building and deploying on November 29, 2026. The local candidate passed core checks and focused Chromium checks. Publication follows the coordinated seven-dungeon release.

The local layout audit checked 222 entrances in all eight towns and found reachable landings with no projected blockers. A separate pixel check sampled each opening and landing against the 24 landmark facades and found no opaque overlap. Landscape phone Chromium, phone WebKit and desktop Chromium passed the focused town layout, cartographer and card-room checks. The Tallyport Map Room test opened the sign, walked through the new door and returned to the street. Map Room and tree captures were opened at phone and desktop sizes. Portrait showed the game's rotation prompt. Exact-commit CI and hosted verification remain part of release.

## 1. Protect the view of every town entrance

- [ ] Start with the Tallyport regression. In the reviewed local build the dojo stands at (329, 922) and its painted upper tiers cover the Map Room's south door at (335, 919). A route reaches the door and a click through the dojo can read the Map Room sign. Record the layout on the implementation revision before changing it.
- [ ] For each usable exterior door, identify its painted opening from sill to lintel, its outside landing and the last two steps from the street along its facing. Require an ordinary walkable route from the street and a clear view of the opening and those steps with buildings in their normal closed exterior state. Apply this to secondary entrances, houses, and civic and commercial buildings in all eight towns, including the harbour and capital districts.
- [ ] Use the same world coordinates, art offsets, scale and drawing order as the renderer. For landmarks use the registered facade, for modular buildings use their assembled walls and roofs. Cache the painted silhouettes, ignoring transparent margins and soft shadows. Check only nearby buildings that draw in front of the protected area. A tall roof can fail several tiles away, while the transparent corner of a curved roof can pass.
- [ ] Check both directions when considering a parcel or changing a door. Can the proposed building hide an existing entrance? Can a neighbor hide the proposed entrance? Apply the rule to authored placements and generated candidates, including late-added Map Rooms. Run a final check on the fully assembled towns to catch additions and door changes made after initial placement. Report the town, entrance and foreground building for every failure.
- [ ] **Keep the Tallyport dojo in place.** Its silhouette covers the available approaches to the original Map Room parcel. The candidate moves the Map Room seven tiles east to a clear south-facing doorway and paves the connection to the eastern street. Its service identity retains the original address for existing saves and waypoints.
- [ ] Repair other failing entrances by the same rule. Check door animation, paving, staff access, map markers, directions, guides and service discovery against the actual public door. Preserve existing destination and discovery IDs when a building moves. Check a returning save at each changed parcel and a previously discovered service.

**Acceptance** — Every usable town entrance passes the completed-layout check. In Tallyport a player can spot the Map Room door from the street with the dojo fully drawn, walk through it, reach the cartographer and return to the street.

## 2. Keep the tree's solid base visible

- [ ] In `landscape.js` and `scene_landscape.js`, replace the whole-tree opacity switch with a canopy fade. Anchor a protected area around the painted lower trunk and roots at the tree's collision tile. Start with the existing art and use per-sprite adjustments where the trunk branches low or sits off-center.
- [ ] Fade the obstructing canopy smoothly when it covers the hero or another subject the current visibility rule protects, including a nearby doorway. Restore it as the subject clears the tree. Draw the solid base at ordinary contrast throughout. Apply the same treatment to planted tree props and generated trees across sizes, flipped sprites and regional variants.
- [ ] Walk behind, alongside and into the base of a tree, then reverse direction. Check a dense stand, a pale trunk on light ground, a dark conifer and a tree beside a door. Use normal movement and verify the trunk stays aligned with the place that stops the hero.

**Acceptance** — From behind the canopy the player can see the hero, point to the blocked ground and steer around it. Passing in front leaves the tree fully visible when nothing behind it needs revealing.

## 3. Mount signs on the building and make visible signs tappable

- [ ] Audit every service type in `service_places.js` against its street sign, fallback art and map symbol. The dojo currently shows a bench, and the Map Room and civic hall both use shelves. Use one recognizable motif per service across street and map. Suggested first pass:

| Service | Motif | Service | Motif |
|---|---|---|---|
| Dojo | Crossed practice swords | Bank | Balance scales |
| Map Room | Compass rose | Card room | Playing cards |
| Provisioner | Market bag | Tavern | Tankard |
| Workshop | Anvil | Healer | Healer's cross |
| Guildhall | Guild shield | Civic hall | Sealed charter |
| Stable | Horseshoe | | |

- [ ] In `scene_services.js`, anchor a painted plaque to a doorpost or hang it from a bracket visibly attached to the wall. Choose a mount to suit the actual facade and door side. Keep the sign clear of the opening door, existing landmark ornament and walking route. Regional materials can vary while the motif stays recognizable at phone size.
- [ ] Use the rendered sign face, depth and visibility for inspection. A direct tap on its visible face opens the premises name and services. Keep the existing 44 CSS-pixel minimum touch target where the sign is visible. Resolve direct hits on visible features before touch padding, and prevent padding from intercepting another sign, a doorway or an actor. Move overlapping name labels clear of the sign where possible. A roof, cutaway or UI panel that hides the sign must also suppress hits through that area.
- [ ] Exercise each service type with a real click and touch. Include taps on the face and its padded edge, two close signs, a passing NPC label, a partly covered sign and a fully hidden sign. Confirm inspection identifies the correct premises and that walking inside still reaches the service.

**Acceptance** — A player can recognize the service from the street, see how the sign attaches, and open the matching information panel on the first tap. Clicking the dojo where the old hidden Map Room sign was cannot open that panel.

## Verification and release when implementation is authorized

- [ ] Add focused regressions for doorway clearance in both placement orders, transparent roof corners, trunk visibility and sign-hit priority. Use the old Tallyport layout as a failing example and the corrected layout as a passing one.
- [ ] Audit all eight assembled towns. Open street-level captures of every repaired entrance and representative tree and sign cases at 390×720, 844×390 landscape and desktop 1280×800. Verify the repaired Tallyport approach using touch movement and desktop controls, with guide overlays dismissed. Record the device or emulator actually used.
- [ ] Review the game diff against these acceptance criteria and follow the repository's affected suites, exact-commit checks and hosted verification for the eventual game release. Record the released revision and evidence in the release history when that work is complete.
