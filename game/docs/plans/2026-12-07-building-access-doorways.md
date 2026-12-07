# Building access doorway rendering

Published December 7, 2026 UTC. [Building Access release record](../RELEASE_HISTORY.md#building-access)

Tallyport uses the measured opening for the leaf, room preview, and door hit face. The other seven towns use the regional opening and share a separate framed-passage case at Reedworkers’ Hall. Household entrances use the traced foundation edge or legacy offset and the raised grade where applicable. The dungeon ascent portal has its own modeled masonry hood. The ship intro uses an open gangplank.

## Local implementation and review

- Door leaves have a visible latch. The fixed shadow and edge follow the projected jambs and lintel. The sill stays on the ground plane. The green cue uses the actual foreground reveal and leaves the actor and upper floors clear.
- The runtime inventory covered 189 registered doors across 181 enterable parcels in eight towns. The Reedworkers’ Hall courtyard passage and household render paths use their own registered openings.
- An entry from an older deed uses the existing doorstep and separate room. Its exterior shows a closed leaf at that doorstep. Its ground-floor exit shows the frame at the registered south opening.
- Inspecting the Haverly dojo’s upper rear corner at the reported contact and at the corrected inner-face clearance distinguished the two cases. At the corrected clearance, the actor was visible with the original wall sort. The physical clearance belongs to the collision change.
- Local captures at 390×720, 1280×800 and 844×390 show the Counting House entrance and partial reveal, the Highwatch stone frontage against snow, and the Reedworkers’ Hall timber frame. The WebKit clip check covered dark and light backgrounds, a partial reveal, three transparency settings and the actor cutout. The 844×390 runs use emulation.
- Local WebKit covered the Counting House reveal, Wool Bank wall and doorway, the Map Room sign and doorway, a raised home sill, an older deed round trip and physical stair restoration. Desktop Chromium passed the household catalog for all 33 blueprints and 59 floors on its isolated run.

Two alternating 844×390 runs in Playwright WebKit 27.2 returned to identical start cells after 9.94–9.97 tiles per repeat. Tallyport repeat p95 was 121 → 167 ms and 226 → 180 ms. Brackwater was 164 → 124 ms and 206 → 211 ms. The reversals and host load leave physical iPhone frame-budget verification open.

The combined doorway and collision smoke passed in phone Chromium and WebKit. It covered lit measured openings, actor clearance at Haverly’s wall and bookcases, and the eight interactive wall charts. Final integration checks opened the chart from its artwork with touch and exercised the west stair rail separately. Phone checks used browser emulation.
