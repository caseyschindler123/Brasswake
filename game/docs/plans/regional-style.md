# Regional visual contract · planned for the coordinated build

**Historical visual agreement.** Use [Town Design](../TOWN_DESIGN.md) for current public and private architecture. The [open household ground revision](2026-12-05-open-household-ground-and-catalog.md) superseded the earlier fence and parcel scope.

World owns the surface projection, street plans, workshops, architect NPCs and service signs. Housing owns estate geometry, materials, placement previews, fences, stalls and the architect purchase sheet. Use the same visual grammar independently. No new runtime dependency is required between renderers. Keep the single shared camera in scene_tallyport_view.js. World removes only the obsolete proximity-weight helper in scene_household_diagonal.js. Housing may start now against c09035b.

Use Estates.plan(home.blueprint).style even on a foreign site. Match preview and built finish exactly, including chosen paint. Use blueprint ID plus saved home ID for cosmetic variation, never site region or gameplay RNG. Keep each blueprint's approved bounds, registered entry, collision, clearances and levels. Fit wings, porch, recess and stepped mass inside those bounds. Keep circulation open.

| Style | Shape and materials | Exposure and repair | Stair and entry detail |
|---|---|---|---|
| 1 Tallyport | Dockside timber posts, lime panels, intersecting pitched gables | Salt-grey lower ends, occasional renewed slates | Tarred stringers, pale worn noses, deep oak jamb |
| 2 Brackwater | Raised timber porch on short piles, rain hood, reed or split shingle | Dark flood line below boards, light replacement batten | Cross-grain treads, level plank threshold on the deck |
| 3 Haverly | Low farm roof, long barn ridge and off-center lower wing, ochre plaster | Sun-bleached boards and small rethatched patches | Broad oak treads, limewashed return |
| 4 Four Fords | Stone plinth, deep inn canopy, covered trading bay and bridge piers | Wheel rub at corners, patched clay roofing | Stone bottom step and timber flight |
| 5 Cinderwick | Red fired brick, clerestory vents and stepped chimney stacks | Soot localized downwind of flues, replaced metal panels | Brick risers, iron edges, light firestone sill |
| 6 Kell | Terraced stone masses, slate roofs stepping at abutments | Pale mineral seams below drains | Cut stone treads with inset edge bands |
| 7 Highwatch | Steep paired slopes, deep snowy eaves, sheltered lodge porch | Snow in lee pockets, cleared entry, occasional exposed shingles | Dark timber or rough stone, dry contrasting noses |
| 8 Aldermoot | Dressed stone arcades, strong cornices, marble civic approach | Maintained public stone, restrained repairs in side streets | Dressed stone treads with warm brass or dark inset |

At 64 × 32 project (x,y) to (32(x−y),16(x+y)), height vertical. Use 1.50 m cells and a 1.75 m adult. Keep room heights per registered floor. Make trim, chimney returns, lintels, soffits and recesses solids. Preserve long straight masonry. Soften outlines with contact shadows and localized material changes. Assign clean/new, maintained, repaired and exposed conditions by building use and stable identity. Vary shingle runs and highlight strength. Use moss only on damp sheltered surfaces.

Keep a narrow readable inner jamb on both sides and outdoor light on the exterior sill through the indoor reveal. Mask against the actor silhouette. Leave the aperture clear. Match door leaves, opening previews and touch surfaces to one registered plane. No arrows, glow or text on exits. Clip downward faces against all nearer dry ground on both exposed axes. Clip descending stairs to the upper opening. Confirm both rails, middle, fractional last tread, reversal and save/load for every changed stair family.

Architect contract uses the existing single kind='architect', r=1…8, name=Estates.architect(r), CE actor identity and liveService('architect') guard. World moves the actor inside plan architect-R and registers service:R:architect. Housing owns stock, tier previews, prices, quote token, purse/bank split and stale session guards in game.js. Inspecting the teal gabled sign with ivory drafting compass over a house only describes the service. A purchase requires actual actor reach. Test all 33 local blueprints, foreign placement and older homes. Use actual gameplay at 390×720, 844×390 and 1280×800. Compare a street, house, open sill and stair in the same region.
