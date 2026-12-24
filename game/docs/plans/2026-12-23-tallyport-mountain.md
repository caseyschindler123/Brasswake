# Tallyport north road and mountain clearance

## Status

Complex. Implemented locally from `777260f094bb9e83b076b9c70a78045cafdc3a0c`. A mountain fit can misrepresent a walkable lane or break a legal route. Geometry and focused Node checks passed. [Verified release](../RELEASE_HISTORY.md#tallyport-roads-audio-and-save-continuity) on December 24, 2026 UTC. All three profiles passed the north road and ridge checks. The revised mountain artwork remains separate.

## Milestones

1. Compare collision and projected crest coverage independently on fitted route 1 out of Tallyport and across the finished surface. Check open roads with the real movement predicates and confirm that movement rejects the adjacent solid rock.
2. Fit raised mountain artwork against permanent roads and approaches using the final world geometry. Keep the existing collision and registered surface routes unless the reproduced defect establishes a physical gap.
3. Compare positive and negative geometry controls. Recheck both directions on route 1, other road crossings, the Highwatch saddle and flank, Cinderwick, cave landings and Tallyport entrances.
4. After Gameplay clears the test slot, verify native controls on foot and mounted, route following and daylight at 390 × 720 and desktop. Inspect player visibility and the crest edge in captures. Watch for errors and cache growth on the wilderness-to-town approach.
5. Hand the coordinator the isolated revision, checks and open evidence. Publication stays with the coordinator.

## Baseline

The source-level world run found 116,666 distinct fitted rock cells. Every surveyed rock cell rejected the current movement predicate. The geometry run identified a 20-tile-wide range at `(1018, 2014)` whose raised face projects over route 1 around `(1014, 2003–2005)`. The corresponding route ground has no rock collision. The survey uses the packed source's measured 32 × 32 silhouette and excludes raster sampling, live input and phone timing. Record those separately from the geometry results.

## Candidate evidence

- The seeded world comparison generated the same terrain, region and solid masks, and the same 135 route audit records. It covered 24,537 distinct fitted route and shoulder cells. No route cell shared a mountain footprint and every route audit passed.
- Projected opaque crest hits on road and route centers fell from 655 to zero across the survey. This is a geometry result based on the measured source silhouette. The renderer fits 181 of 4,903 paintings. Eleven small props use their detailed ground painting and ledges where a raised face will not fit.
- The actual movement predicates and swept-foot routine traversed `(1013, 2012)` to `(1013, 2002)` and stopped beside the same range at `(1024.34, 1997)`. The browser case runs into that stop from `(1019, 1997)`, samples the painted road and rides back along the fitted route. The Highwatch interior gap at `x=1799, y=350–354` has a separate runner and crest pixel check.
- The north gate test can start at `(1013, 2081)` in wilderness and finish at `(1013, 2094)` in town. The change in `Scene.musicContext()` occurs at `y=2082`. The source test checked movement in both directions from `y=2073` through `y=2094`.
- Twenty-one focused Node tests cover the geometry control, movement, route rules and mountain and cave rules. The integrated checks covered movement on foot and horseback, the lower ledge and the Highwatch gap. The local geometry run provides no evidence about live frame pacing, town arrival memory or physical iPhone rendering.

## Lower mountain edges

Casey's live phone screenshot shows the foothills and lower face crossing the road bend. The upright artwork includes slopes down to the foot of the mountain. The ground pass also adds separate low ledges and a dark outline.

The follow-up world audit sampled 6,587 protected road and landing positions for those ground components. The clipped ground fill had zero hits in both runs. The original renderer produced 393 rear ledge hits, four front ledge hits and 174 outline hits. Clipping those details to the rock footing near roads brought all three counts to zero. The screenshot alone does not locate the exact road tile. The completed browser checks include samples across the width of the north road and a dedicated lower ledge case at `(949,1062)`.

The tree, beach texture and minimap in the reported view most closely match the bend near `(1013,2005)`. The route ledger confirms that position lies between the two original captures. Keep the continuous run and ride, then walk back up the road and capture the full artwork at this estimated position. Check the nine shoulder samples again from this camera angle at phone and desktop sizes.

## Ownership

`game/src/mountain_terrain.js`, mountain helpers and drawing in `game/src/scene_b.js`, Node and browser mountain contact checks, and the mountain topic and this plan. Route generation, movement controls, character animation and shared registration retain their current owners.
