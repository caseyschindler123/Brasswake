# World readability and movement

**Released November 30, 2026 UTC.** The published game and requested player flows were independently verified at `dbc0f3b`. The release record covers the hosted checks, offline download recovery and mobile testing limits. [Release history](../RELEASE_HISTORY.md#world-readability-creature-movement-and-cartography)

## Implementation record

Started November 29, 2026 from main 333ac59 with the bridge publisher active. One integrated release after reconciling its final revision. Complex because shared pursuit, building collision, persistent positions and discovery routes have to agree.

1. Require visible south entrances and dry sites throughout world construction. Verify reachable services, stable identities and safe recovery in existing saves. Keep fish interactions reachable while all painted ripples remain offshore.
2. Implement eight-direction creature roaming, pursuit, return and rendering with grounded diagonals and appropriate mirrored art. Cover corner clearance, directional frames and pace.
3. Render detailed local charts using true geometry and sharp symbols on both views. Preserve discovery, surveys, preview rights, waypoints and regional navigation.
4. Register generated ascent and descent paintings to existing physical flights and inspect each landing, including the bank cellar.
5. Review the integrated diff and master docs, run relevant unit and browser coverage and open phone and desktop captures. Fetch final predecessor changes before pushing main. Monitor exact-commit Actions, verify hosted identity, hash and flows, and record closure.

Development and verification are in progress. The active publisher's follow-up 9c0fbb3 is included. Town stair paintings and the offshore fishing renderer are integrated. All 73 generated fishing sites passed the full ripple clearance check. Normal pier interaction and two-way traversal of all Tallyport stair connections passed on desktop Chromium and landscape phone Chromium, with a separate WebKit stair check. Opened the Tallyport cellar, shaft and fishing captures. The local chart checks cover personal exploration, purchased surveys and hidden dungeon markers. The shared build also has a front entrance and dry parcel audit across the generated world.

Creature roaming, pursuit, return and corner clearance passed focused rule and browser checks. New five-view paintings for still-only sprites are packed. Handed enemies also need independent right-facing views. All eight towns passed normal landmark traversal on desktop, including the map shop and public ferry route. Captures show the same bank flight as a timber staircase from below and a stone-rimmed shaft from above. The former side-door Harbour Office has a clear front door and dry ground on desktop and phone.

Compared legacy Chromium and WebKit saves with the hosted bfb47df build. Both retain all 88 POI identities, names and reward classes, service and guide IDs, and returnable venue identities. Fresh worlds agree on both engines. The shared account format retains an additive survey choice.

Local implementation and visual review are complete. All 19 handed creatures have independent right-facing views. Replaying the archived art reproduced the 22 atlases and registry byte for byte. The full local core gate passed, followed by the final packed-art, build and offline checks and ten integrated browser cases on desktop Chromium and phone WebKit. Casey added visible basic steps in every direction before publication. Extend the existing paintings with movement appropriate to each species, check all bearings, and inspect moving subjects on desktop and phone. The coordinated main release and hosted verification are pending.

The travel animation is integrated. All 688 painted species-and-heading combinations have distinct moving poses. Local gameplay checks covered a trotting cow, an armed scavenger, a bat and the previously animated crab, with contact sheets reviewed on desktop Chromium and emulated phone Chromium and WebKit. The final gait build passed actor-rig, offline and ten integrated browser checks. Complete warrior and thief first days, legacy errand routes, house recovery and the upstream shoreline regression also passed locally.

Watching a farm in the release build exposed a blocked roaming path. The homestead reserves its parcel during generation, which had excluded every adjoining grazing tile. Livestock now walk inside their own yard. The normal renderer showed three moving cow poses during an independently observed walk. All twelve stock, scavenger and bat browser cases passed on the three profiles after this repair.

The verified waterfront release and its closure at 3c5a5ae are incorporated. Casey requested a compact left-side map selector and stable cartographer waypoint after 23fae66 had entered CI. The personal map should devote its height to the chart. The compass should remain in one HUD position, ignore transient foot traffic, turn smoothly at bends and keep its arrival and ferry behavior. Verify the cartographer-to-street walk, mobile and desktop layout, and the final deployed revision.

Local map acceptance passed. On the cartographer-to-street walk the previous arrow moved 676 CSS pixels across the screen. The combined candidate showed zero anchor drift in 236 sampled frames while the bearing turned about 90 degrees. The left-side controls and top-aligned chart passed all three browser profiles, along with waypoint, ferry arrival and character exploration checks. Publication and hosted verification of the combined revision are pending.

During Actions run 46356591945, the desktop door check found a Wharf Rat on a reserved approach to the Harbour Office. Initial spawns, respawns and idle roaming now avoid reserved entrances. The deterministic resource and creature regressions, plus the jamb and walk-through checks on all three browser profiles, passed. The mobile fishing capture also showed a tap during the scene fade. The regression now waits for the player-visible pier fishing prompt, then taps the offshore ripple. It passed on all three profiles.

The WebKit rescue test with 120 ms animation bursts finished its ninth capture and was loading the shore scene when the 60-second aggregate timer expired. A standalone WebKit replay passed in 52 seconds. The deliberately slowed nine-capture case now has a 90-second aggregate budget with its existing per-action and contact deadlines. The revised case passed locally alongside the Harbour Office traversal.

A repeated pier check exposed a fishing destination disappearing when wildlife occupied its sole dry bank during registration. World generation now reserves a structurally reachable casting step before placing wildlife and resources. All nine pier runs and 16 focused unit tests passed. Before-and-after comparisons in Chromium and WebKit preserved 73 fishing sites and 88 landmark identities and locations.
