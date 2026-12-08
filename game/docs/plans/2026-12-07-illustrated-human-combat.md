# Illustrated human combat

The Watchman and Haverly proofs received visual approval on December 7. The human action bank shipped in the [December 8 progression release](../RELEASE_HISTORY.md#level-based-progression-and-illustrated-human-combat). The Haverly contact dependency was `c30e296d4c94e9ed705842ba80c8579d03d06f15`.

Complex because each action needs new paintings and matching anatomy, equipment and contact registration in the normal player and NPC renderers.

## Local proof

- Watchman’s Arming Sword uses the east man and southeast woman paintings in tunic and plate. The east tunic comparison includes the Fluted Iron Shield.
- Clara Penn and Ambrose Tull use painted unarmed drill and recoil phases in the Haverly ring. The two unarmed side bearings reflect the same painting and exchange anatomical hand labels. The drill retains contact at zero-based frame 3.
- Review shoulder continuity, both hands, shirt and plate edges, planted foot, sword grip and fist-to-partner contact in the composed actor and at play size.

The built-in ImageGen PNGs are archived in the checkout’s ignored `work/human-combat-proof/illustrated-human-combat-sources.zip`. The archive contains the registered source PNGs, the receipt, and replay instructions. The [checked-in source receipt](../../../arttools/human_action_proof.json) preserves prompts, hashes, reference locations, crop and socket coordinates, material ownership masks and assignments for each runtime frame. The jab source has a pale matte. The packer removes it and checks opaque alpha and expected material at both palms, both shoulders and the torso. The weapon uses the existing directional Watchman art and pivot.

From the repository root, replay using the host’s Pillow environment:

```powershell
python arttools/pack_human_actions.py work/human-combat-proof arttools/human_action_proof.json --update-manifest
```

From `game`, run `node build.js`, then `node test/server.js`. In a second shell in `game`, run `node test/human-action-proof.cjs`. Set `PLAYWRIGHT_BROWSERS_PATH` to the installed browser directory if it lives outside the checkout. The proof writes composed cels and scene captures under `work/human-combat-proof/captures/`.

Run `python arttools/human_action_proof_media.py work/human-combat-proof/captures` from the root to create GIFs, contact close-ups and action strips. The captures use browser emulation at 390×720 and desktop Chromium at 1280×800.

## Production and checks

The receipt covers 12 combat actions across two bodies, six outfits and eight bearings, plus side-facing dojo jab and recoil. The banks use new body paintings, the existing directional held equipment and the existing customizable head and equipment fittings. Separate fitted short leather and chain transfers retain the pose silhouette. A traced robe hem follows the registered waist and planted feet when the action has no dedicated robe painting. Robe book casts and falls use complete wardrobe paintings. Compatible steel and knight plate entries share an illustrated armored silhouette with separate finishes. Symmetric motions can reflect an approved directional pose and exchange the anatomical socket labels. Four unique drawings are typical. The 12 assigned slots contain explicit holds and recoveries.

The frame packer maps the 12 playback slots to unique drawings and defers parsing geometry by body, outfit and bearing. It shares file references and geometry across held frames and compatible finishes. It owns the human-action entries in the packed art manifest and enforces an 8 MiB decoded ceiling per page. The decoded source cache retains its 48 MiB cap.

The bow uses local aiming drawings while the regular archery query is open. The nocked arrow and taut string meet the draw fingers during preparation. Resolving the query releases the normal projectile and starts the release drawing together. Closing the prompt restores the ordinary stance.

The next source batches use 16-cel sheets organized by bearing or outfit. Local pose estimates supply draft shoulders, wrists and feet to the fit proposal tool. Source alpha, masking and visual inspection determine whether a pose is suitable. The selected fit goes in the receipt so atlas replay needs no landmark model.

The Haverly render passed the dojo contact regression on phone Chromium, phone WebKit and desktop Chromium. The proof captured the live drill clock in both viewport sizes. Desktop Chromium rendered the first illustrated equipped swing after closing the browser, stopping its server and restarting offline. The 67 focused human-art, combat and offline unit tests passed.

The live shield parry draws the illustrated block from both engine labels and preserves HP and damage feedback. A shieldless physical Ward uses block art and still displays landed damage. An ordinary hit draws recoil. Lethal damage shows the equipped player’s fall before the normal wake-up path.

The native robe-book check stages Scrivener Hale Quarto and The Archivist Under through the world NPC action dispatcher and confirms all eight bearings. The book remains attached to the existing equipment rig for both robe bodies. The weapon proof measures the working end and handles of the real painted armory items. Northeast Spear, north Beacon Halberd, and the north and northeast Greatsword and Battle Axe cuts are contact controls. The crossbow uses compact, two-palm aiming and recoil drawings with stock placement measured from the item. Crown clearance and fitted face placement are recorded separately where the west profile needs a small neck adjustment. Leather Boots and the full wardrobe use both forefoot attachments during attack and fall.

## Final local checks

Use the packer’s `--require-complete` and `--coverage` flags with the standard command. The local runtime checks in `game/test/` cover the production action matrix, actual weapon orientation and range grips, equipped overlays, west head continuity, live defenses and defeat, the named robe book callers, and bow preparation and release. The individual proof scripts accept an optional output path. The stopped-server restart check saves the equipped Watchman and records the first illustrated attack after reopening the browser offline. Inspect the phone and desktop captures and verify the packed bytes and bounded canvas caches before marking the candidate ready.

The frozen local HTML SHA-256 is `291d5737e8148b46e1e1614fa569f95637eb5c57ff28e9fdd21e05cc830bb5fc`. The register has 1,152 production action keys and complete Haverly side-pose coverage. The local ranged proof checks the painted weapon pixels and composes all 1,152 crossbow frames in each renderer. The orientation proof checks 272 painted weapon frames. Both pass. The fitted-head proof checks 96 west view samples and confirms head and neck continuity. The Leather Boots and full wardrobe checks confirm both feet on the saved-player and NPC routes. Image generation rejected the north armored man replacement with moderation error `fa5f1d0c-d1c5-4148-90fa-af94477b7001`. Its production pose uses three existing painted armor drawings with the measured aiming pose held through the shot.

The local baseline comparison retained 405.1 MB of cached data at `c30e296d` and 437.4 MB with the illustrated pack. One 390×720 Chromium run rendered its first swing in 198 ms at baseline and the first illustrated swing in 100 ms after stopping the server and restarting the browser offline. Treat those timings as individual observations.

Independent review of the frozen candidate passed 3,456 ranged cases and 4,608 wrist anchors and opened the corrected west head close-ups. The WebKit phone-profile update passed through the game’s offline-copy control, checked all 4,218 cached asset hashes, and drew an illustrated sword swing with the origin server stopped. Phone browser checks use emulation. The full browser selection remains the release gate.

Full core verification passed through `node test/verify.js --defer-ui`. Seventeen focused browser cases passed across phone Chromium, phone WebKit and desktop Chromium. The early `node test/verify.js` browser run stopped after 190 of 1,290 entries. The independently reproduced dojo wardrobe test was sampling an unloaded target-facing atlas page after warming a different heading. The corrected test observes an ordinary cold strike before it expires, then verifies the same outfit and the exact pose numbers after the intended page loads. It passed on all three browser profiles. The [released build](../RELEASE_HISTORY.md#level-based-progression-and-illustrated-human-combat) passed the complete browser gate and applicable hosted checks.
