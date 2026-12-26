# Recover and use the art templates

Use a complete, clean checkout. Start with the [sprite production handbook](SPRITE_PRODUCTION.md) for the drawing method. Run these read-only checks at the repository root before extending a design and after moving a source library.

```sh
node game/tools/characters/templates.cjs
node --test game/qa/system/templates.test.cjs game/qa/rules/graphics.test.cjs
```

The [checker](../../tools/characters/templates.cjs) compares tracked studies, tools, reference material and register files with this commit, including sparse omissions. It checks the character bank's paintings by SHA-256, the [renderer inputs](renderer-revisions.md), six bare heads in six views and the short sword control numbers. Use the recorded **source revision** as well as the current checkout when investigating a changed template. A file deliberately removed from Git on a later revision no longer appears in that revision's tree.

## Find the right fit

| Starting point | Use this control |
| --- | --- |
| Face, hair or hat | Pick the matching [bald profile](body.md), then [hair](hair.md) and the [cap fixture](pilots/leather-cap.md). For the [woman-dark doll](measurements/head-woman-dark.md), the crown at (82, 10) plus the head crop origin (135, 64) gives (217, 74) on the original sheet. Recalculate for each elevated bearing. Check [jaw and nape](measurements/world-jaw-nape-20261201.md) and the current [identity renderer](../../src/character_identity.js). |
| Frontal sword | In the [bank](character-bank.json), `gear/w0` drawing 4069 is the grip control. Look up `CharacterBank.data('folio/arms/data.json').items.w0`. Its 96 × 354 sword uses (48, 299) on the item. The anatomical right hand appears on the left of the image. The [portrait renderer](../../src/character_portrait.js) applies the clothing, build, finger masks and angle. |
| Frontal body | Run the [fitting test](../../qa/system/templates.test.cjs). On the 300 × 450 tunic at build 0 the right palm is about (99, 214) for the man and (103, 218) for the woman. The [December 3 hand chart](measurements/frontal-equipped-grip.md) and [older pivot](measurements/grip-w0.md) use earlier paintings. Even at the same display size those values differ. |
| Moving weapon, shield or sleeves | Start with [equipped field poses](measurements/equipped-field-poses.md) and the [armed painter](../../tools/character-armed/runtime.js). Compare carry, south, southeast and northwest walk, run and attack separately. Match blade direction, palm contact and finger overlap. Compare both bodies and all headings. |
| Rod, saddle or water | Keep the [cast axis](measurements/2026-12-08-fishing-cast-fit.md), [mounted fit](measurements/mounted-field-fit.md), [swimming plane](measurements/playable-swim-fit.md) and [reference landmarks](../../qa/rules/reference/character-fit-landmarks.json) with the matching motion clips. |
| Animals and locations | [Creature animation](../CREATURE_ANIMATION.md) distinguishes native geometry, directional painted frames and Wilderness paintings. Keep the Blender source, drawings, anchors, measurements, scale overrides, source receipts and approved comparison clips. For [buildings and world objects](../03_ART_STYLE.md), retain original sheets, masks, footprint and door guides, source manifests, packers and generated coordinates together. |

## Keep the private sources

A checkout can run the game without the private production folders. Preserve the complete study, including ignored files, the matching viewer, original motion files and licenses, original paintings, prompts, masks, model settings, receipt archives and the [review ledger](../ART_REVIEW_PROTOCOL.md). Keep approvals and flagged examples attached to their original revisions. Protect the separate original world, animal, portrait and item sources even if the character checks pass.

For a W34 baseline check set `$STUDY` to the private study checkout at the revision named in the bank and `$PLAYER` to the original player study folder. Keep its hidden site checkout. The short `w32/dist` folder lacks the viewer's bearing and wardrobe data.

```powershell
$W32_DIST = Join-Path $PLAYER 'w32/site/.sites-checkout/dist'
$W33_WORK = Join-Path $PLAYER 'w33'
node game/tools/characters/templates.cjs --study "$STUDY" "$W32_DIST" "$W33_WORK"
```

This reads only the declared inputs. It checks the approved reference hashes, selected paintings, route assignments, listed viewer dependencies, selected W33 review files, casting digest and source evidence revisions. It checks presence for additional sources including the W23 hand library, W26 grip and storage exports, prompt packets, readers and `Soldier.glb` beside `w33`. The private scripts never run.

If the check stops, preserve both copies and investigate the first difference. Keep the full source locations in private recovery records. Never publish private paths or originals. A pass leaves unlisted inputs, actual rendering, permission to reuse, reviewer approval and physical-device comparison to separate checks. Before replacing a source archive, [replay the pack](SPRITE_PRODUCTION.md#files-and-reproducibility) in isolation and compare the approved controls. No command here authorizes deletion.
