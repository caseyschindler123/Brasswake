# Reviewed character artwork release

Casey authorized game publication on December 2 and asked to delete production art that has been replaced. The current game baseline is b7ec178 and the local portrait and fitting candidate is ed9b12b. Later main changes include new portrait consumers and a more recent selection for the dark man's frontal Leather Cap.

1. Inventory the actual game artwork and outstanding candidate files, including character movement, mounts, equipment, encounter cards and named portraits. Identify any independently reviewed replacement whose game installation is still pending.
2. Integrate into current main, retain newer gameplay and load the selected cap fit. Reconcile packed files and generated indexes. Trace superseded assets through all consumers, including offline delivery and fallback paths. Remove verified obsolete assets from the shipped game and keep review history available.
3. Run packed-art integrity checks and affected tests. Render the actual compositions at phone and desktop sizes. Check representative game surfaces and confirm that retired assets are absent from the deployable output.
4. Coordinate the main push, verify the exact Actions run and hosted release, check live artwork and HTML hash, then record the release evidence.

## Integration and verification

The integration started from 80a4b81 and ed9b12b. It carries the 71 illustrated named speakers, two examiner cards, regional casting, garment masks, head and hand fits, cloaks, painted equipment and the horse herd. The dark man's frontal Leather Cap uses the historical 5 px bilateral overhang and the matching under-cap locks. The Cloth Hood uses the restored frontal fit and the revised rear-quarter shoulder drape that Casey approved in chat.

The armory has 24 weapons and four shields, including a front, back or edge projection as applicable for each of eight headings. The four additional weapons use additive item IDs. Existing item and save IDs continue to resolve. The stables offer ten reviewed breeds and the bay. Previous bay ownership persists, and a purchased breed stays with the horse across reload and export/import.

Scope of the combat artwork: the weapon and shield drawings are equipped on existing action bodies. Side-camera action studies with baked faces are reference art. Complete personalized paintings for every strike, block, ranged shot, hit and fall remain tracked separately in the [motion register](../character-assets/motion.md). The cumulative phone register also contains requirements without a built proof.

The concurrent farm integration uses the same regional coat in the field guide, on wild horses and on a mounted pony or courser. Other farm species retain their own animal art and travel speeds. The coat cache retains every simultaneously visible breed. Local farm, mount and save compatibility tests passed, along with the farm field-guide and stable journeys in desktop Chromium, phone Chromium and phone WebKit.

The cleanup removes superseded numbered portrait files, the old horse, head banks, 3D human mesh, earlier human movement and paper-doll sheets, and replaced weapon and shield tiles. The production package rejects retired paths. Historical review links remain available. Active body measurements, source attribution and equipment icons with current consumers remain in production or tooling as appropriate.

Local evidence includes the 36-view cap replay, shoulder and hem checks, comparison of both painted hands against their measured equipment grips, actual bag/equipped item flows, all eight travel headings, mounted browser cases and save compatibility. A forced cold decode verified that the paper doll waits until it can paint the orb and supporting fingers. The dojo renderer keeps the nearest loaded frame for the same fighter, action and heading during source loading.

Completed on December 2 at `9bd271cb53dbba426964cc7173abcd1ee5e17e3f`. The public game used the same Cinder Draft coat in the household stable and under its rider. Both approved loose-hair shoulder fits were verified through character creation and Worn Gear. The public offline manifest matched all 3,036 packed art digests, and every retired production URL returned HTTP 404. See the [release evidence and limitations](../RELEASE_HISTORY.md#reviewed-character-art-and-farm-horses).
