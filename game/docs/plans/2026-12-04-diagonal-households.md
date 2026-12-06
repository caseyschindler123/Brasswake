# Diagonal households

**Later change.** The [regional release](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion) removed property fencing and expansion, while preserving registered household assets. [Current house and farm rules](../02_GAMEPLAY.md#10-houses) supersede the fence and parcel directions below.

Released on December 5, 2026 UTC in [the diagonal world update](../RELEASE_HISTORY.md#diagonal-world-and-character-entry). The build plan and local observations below are historical.

Base e29cdb5. Preserve saved coordinates, footprint traces, doors, stairs, prices and the physical stall/taming contract. Use a shared camera weight near households and during placement. Keep dungeon camera activation independent.

1. Render measured estate geometry and project boundary previews, soil, stalls and actors through the shared outdoor camera. Review an occupied cottage in browser.
2. Apply town material and roof profiles to each blueprint, retaining legacy traces. Exercise upper floors and the castle.
3. Add optional boundary editing to automatic placement. Redistribute included land onto eligible cells and quote voluntary excess and clearance before purchase.
4. Run focused rule and browser checks, open desktop and emulated phone evidence, and register tested commits with the release queue.

## Catalog registration

Every ID below resolves the same placement and finished assembly. Each assembly uses the registered foundation trace and doorway and the tier’s existing furnishing and stair layout. Town profiles select roof form, materials and pitch. Tier changes the mass, storeys and window rows.

| Architect | Cottage | Homestead | Great house | Manor | Castle | Material and roof |
| --- | --- | --- | --- | --- | --- | --- |
| Tallyport | 1-cottage | 1-homestead | 1-great-house | 1-manor | | Lime plaster and clay gable |
| Brackwater | 2-cottage | 2-homestead | 2-great-house | 2-manor | | Grey clapboard and slate saltbox |
| Haverly | 3-cottage | 3-homestead | 3-great-house | 3-manor | | Mossy fieldstone and shingle cross-gable |
| Four Fords | 4-cottage | 4-homestead | 4-great-house | 4-manor | | Clay plaster and clipped thatch gable |
| Cinderwick | 5-cottage | 5-homestead | 5-great-house | 5-manor | | Charred boards and slate shed |
| Kell | 6-cottage | 6-homestead | 6-great-house | 6-manor | | Grey rubble and slate hip |
| Highwatch | 7-cottage | 7-homestead | 7-great-house | 7-manor | | Pine logs and steep shake gable |
| Aldermoot | 8-cottage | 8-homestead | 8-great-house | 8-manor | 8-castle | Cut limestone, twin slate gables and four keep towers |

The original measured traces and current save layout version are still required. Blueprint homes do not require the old exterior raster in the diagonal renderer. The legacy room and old renderer are retained for compatibility. For the new reusable material sheet, the input is the built-in ImageGen output exec-382e2565-86a2-4656-a4c0-fd60738f943f.png, reduced to a 512-by-512 PNG. The original SHA-256 is `bf94cf2030912b66b3fec2d82f87c21fbf3e1ef9811f55154dccd8dc766ffbf4`. Original generated art remains in the local ImageGen record. Reviewed animal, crop and furnishing assets are reused.

The placement bar offers Set fence, Reset fence, and cardinal nudges. Handles move one world axis, the full included allowance is assigned when there is room, and connected tiles beyond the allowance cost 25 gold each. The quote displays blocked placement, clearance and available space before confirmation. Cancel or pointer cancellation retains the current estate and funds. The normal move, mount, paid taming and SQL actions retain their existing checks.

## Exterior finish

The finishing pass tiles the full hip and clipped gable faces. Window trim, sills and shaded glazing sit on the wall planes. The Aldermoot castle has a stone roof terrace, two slate rooflines, four tower heights and crenellations. These exterior layers share the same existing doorway, floor cutaways and standing-level geometry.
