# Equipped sprite corrections

20 December 2026 · Local implementation and visual checks complete · Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)

The seasons coordinator owns integration, lighting review and publication. The master and world plans at `3b06a3d1` assign these six corrections to the sprite owner. The isolated base is `d3a72cc519f8686426fb26cef30fd2bcb0a3b850`, which includes the verified iPhone release `35fba632`.

This is complex because the same projected pose drives the head fit, arm material, primary grip and opposite hand across multiple items. A repair can erase a real limb, restore a second face or cache one character's appearance on another. Preserve the [registered methods](../character-assets/w34-methods.md), measured contacts and bounded caches. No paid work or new design pass.

## Milestones

1. **Base verified.** Reproduced the original observations from `5bf29c54` on the pinned base. Kept paired failures and neighboring controls at identical scale, actor, equipment, direction and phase. Review frames are one-based and runtime keys are zero-based.
2. **Register and reproduce.** Record new measurements and gaps against [walk, run and slash](../character-assets/motion.md), [body](../character-assets/body.md), [hair](../character-assets/hair.md) and [gear](../character-assets/gear.md). Key each fit by route, source, sex, direction, authored key and reflection. Use the actual crop and transform. Earlier 176-pixel gait landmarks guide the comparison only. Record occluded points explicitly. Preserve approved studies and original hash controls.
3. **Establish the corrected complete poses.** Compare the following cases before extending each repair across its shared routes. Keep the original lower body, weapon-side grip, hand occlusion, gait timing, ground and torso registration.

| Case | Method and observable result |
| --- | --- |
| W walk and run | Match the approved whole-body swing at contact, passing pose and reversal. Use the registered same-body, same-phase free shoulder through fingers in the complete painted cell. Verify 14 blade29 and 11 haft29 IDs on both bodies. The hand must travel relative to the hip in opposition to the legs without a detached elbow. |
| NW walk and run | Fit the 11 haft29 IDs to their own rear-quarter perspective. Use the 14 far30 routes as unchanged controls. Preserve near/far overlap and the reflected half-cycle. |
| Skin | Register exposed neck, arm and finger regions per source pose before tinting. Preserve folds, leather, gloves, trim and metal. Check the near-palm restoration after head composition. Compare Dark and Light against Standard in the same pose, including raised and torso-crossing hands. |
| Female rear arm | Carry explicit action and pose information into identity cleanup. Protect the painted arm when removing loose hair. Compare source alpha with the final silhouette on east runs and mirrored west poses, including shields and different hair lengths. |
| SW strike | Start with 6196 key 4 (frame 5), adjacent keys and all aliases. Derive the head from registered skull landmarks independently of the overhead fist. Restore only the occluding hand. Require one moving head, attached wrist and unchanged attack timing. |
| Off-hand | Track the actual second palm or forearm through the complete cycle. Resolve item pivot and depth using the same transform as the body. Check book, orb and four shields with primary gear, alone and on swaps. Keep intentional stows and two-hand support. Verify N orb and NW book separation cases. |

4. **Verify integration.** Run all 2,128 W30 routes and 20,080 keys with the original painter control intact. Separately test the composed game output, including both bodies, eight headings, all affected weapon IDs, all skin profiles, six garment cuts and legal off-hand combinations. Compare unarmed controls, 12 walk and 14 run keys, 24 time samples, wraparound, weighted attacks and equipment transitions. Recheck 6194 S/SE/NW, 6220, 6367, 6402, fishing, mounted travel and rescue swimming (four frames per heading, hidden gear and return). Preserve paper-doll fits.
5. **Hand off.** Open matched 390×720, 844×390 and desktop 1280×800 captures, play complete loops and inspect contact sheets at native size and enlarged. Include Chromium and WebKit, explicitly recording emulation limits. Compare cold and warm costs, evictions, retained bytes and package size against the pinned control. Provide repeatable actor presets for combined daylight, night, weather, water and equipment transition checks. Keep the combined checks pending until reviewed in the integrated candidate.

## Local status

The [measurement record](../character-assets/measurements/equipped-field-poses.md) records the controls, implementation limits, reviewed input digests and evidence for milestones 2 through 4. Milestone 5 has phone and desktop captures, local Chromium and WebKit checks and replay presets. The coordinator owns the combined performance comparison, weather and lighting inspection, hosted verification and publication. No physical iPhone result is claimed.

## Change boundaries and proof

Use `game/tools/character-armed/runtime.js` and regenerate `game/src/character_armed.js` with the existing builder. Scope `game/src/character_identity.js` changes to measured poses. Keep field raster reuse, scene, UI, game logic, world, lighting, build infrastructure and generated coordinates untouched. Use existing approved sources. If a new packed input is required, record the source, method and dimensions before production, then verify the packer output independently. No ad hoc changes to distribution files.

Extend focused assertions in `game/test/character-armed.test.js` and the actual rendered gameplay checks in `game/test/browser/arming.js`. Check bank, checklist, ActorRig, identity, field raster, appearance, painted release, mounts and rescue consumers. Preserve the original tests and deadlines. Run the actual scope selection and honor full fallback. Link affected register entries to local evidence with source revision and gaps. Regenerate affected bank records and checklist through their tools. Keep historical approvals separate.

Deliver exact clean source, parent comparison, checks, case IDs, profiles, captures, failures, skips and device limits through the installed developer evidence and ready workflow after approval. No independent deployment.
