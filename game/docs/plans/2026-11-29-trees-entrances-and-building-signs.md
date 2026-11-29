# Visible tree trunks, town entrances and building signs

**Status** — Complete. Published on November 29, 2026 at `42d0ba75bdc0fa630836d279eb5eb47d2be498ff` after the verified seven-dungeon release and its documentation closure. [Release evidence](../RELEASE_HISTORY.md#tree-visibility-town-entrances-and-building-signs)

## Town entrances

The original Tallyport Map Room was physically reachable, but the dojo's painted tiers covered its south door. The dojo stays at (329, 922). The available sides of the original lot sit in its silhouette. The Map Room moved seven tiles east to a south-facing doorway and a paved approach from the eastern street. Its saved service identity retains the original address.

New settlement parcels check whether their projected structure would cover a neighboring entrance and whether existing structures cover their own entrances. The assembled layouts also check authored and secondary doors. Where an ordinary door needs clearance, its plan moves the opening to another position on the same wall or an accessible side. The same plan updates collision, door art and street connections. The audit covers all eight towns, Tallyport's harbour buildings and the capital districts.

## Trees and signs

Foliage blends out when it covers nearby characters or usable entrances. The lower trunk and roots stay visible at the same ground anchor the movement system uses. The renderer feathers the transition using the existing tree art, including mirrored and scaled specimens.

Service plaques mount beside their doors and share the map's symbols. The dojo has crossed practice swords, the Map Room has a compass rose, the bank has scales and the card room has playing cards. Taps go to the visible plaque face first. Its padded touch area yields to direct hits on other features. Opaque foreground art blocks inspection, and nearby labels shift clear of the plaques.

## Verification

- Local core and focused desktop Chromium, landscape phone Chromium and phone WebKit checks passed. The final layout audit covered 222 doors. Each landing was reachable, and pixel samples against all 24 landmark facades showed no opaque overlap with the tested openings and landings. All 11 Tallyport service types opened their own information panels.
- Opened tree and street captures at 844×390 and 1280×800. At 390×720 the game displayed its rotation prompt. Mobile coverage used browser emulation.
- Exact-commit core, all 12 browser jobs, Pages and all six hosted checks passed. The first hosted attempt timed out on a map tap during the rescue-to-dojo flow. The deploy-job recheck passed on the same source. [Actions 46309652677](https://github.com/caseyschindler123/Brasswake/actions/runs/46309652677)
- Independent hosted checks matched the HTML SHA-256 `b807c97a9939693274eb524e999ddef4c9a410bd9b2de591d68d88db07a62ecc`. A disposable character walked from the eastern street to the Map Room, tapped the compass plaque, entered the doorway and returned to the street. The hosted capture was opened.
