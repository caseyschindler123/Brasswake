# Character art master register

The [artwork index](../ARTWORK.md) maps the source library, study files and packed outputs. Use the [local catalog](../ARTWORK.md#local-reference-library) to find a moved study by its original relative path. Check the [missing fishing recording](measurements/2026-12-08-fishing-cast-fit.md) before citing travel evidence.

**[Start here · Sprite production handbook](SPRITE_PRODUCTION.md)** · [Required controls](w34-methods.md) · [Job checklist](W34_CHECKLIST.md) · [Image database](character-bank.json) · [Recover and check templates](template-recovery.md)

Use this register before drawing a person, wearable, action or mount. The handbook governs how to build. The records identify the subject and its proof. Use the shipped renderer to resolve the coordinate system and check the generated bank for current pixels. Earlier measurements belong only to the exact fixture and revision they describe. Never mix a reference crop, a native drawing and a field registration.

| Subject | Records |
| --- | --- |
| Field movement | [Stowed and drawn equipment, guard, attack and fishing frames](field-movement.md) · [Runtime selection](../artwork/characters.md#field-equipment-and-actions) |
| Wearables and held items | [Armor, clothing, footwear, gloves, cloaks, headwear, weapons, shields, off-hands, jewelry, dojo items and relics](gear.md) |
| Human figures | [Body and face templates](body.md) · [Hair and buzz roots](hair.md) · [Illustrated portraits and named actors](person.md) |
| World cast | [Service and occupation fittings](role.md) · [Additional cast and placement census](cast.md) · [Human encounter templates](encounter.md) |
| Animation | [Actions and outstanding movement requirements](motion.md) · [Walk and run measurements by body and heading](gait.md) · [Skin and sleeve boundaries by pose](measurements/gait-arm-materials.md) · [Presentation requirements](surface.md) |
| Mounts and color | [Horse breeds, tack, rider and ground contact](mount.md) · [Material finishes](finish.md) · [Cloth dyes and hair colors](dye.md) |
| Technical evidence | [Measurement files](measurements/) · [Source revisions and hashes](sources.md) |

### Town watch

All 64 posts use the shared Guard label. The original identity still sets each face and body. [NPC appearance](../../src/npc_appearance.js) fits the same Circle VIII Starsteel items used by the [town watch](../systems/law.md#watch-and-witnesses) through the existing player equipment renderer. Use the Knight’s Plate fit with the longsword, tower shield, helm, gauntlets and sabatons. The shield keeps its painted secondary colors. [Roster and pose checks](../../qa/rules/town-hours.test.cjs) cover both bodies and the eight shield bearings. No source artwork or coordinates changed.

### Still Hand Circle masters

The names below identify the robe fittings in the [roster](../../src/character_roster.js). For current monastery lessons use the [campaign teacher list and eligibility checks](../../src/pilgrimage_campaign.js). The first region includes Odalys and Hesper. Use the actual speaker and encounter when selecting a portrait.

The Still Hand fitting assigns the existing [Travelling Robe](gear.md#travelling-robe) fit to Odalys Brine, Ilse Fenn, Maud Tallow, Tobin Ash, Brannoch Reeve, Nym Sable, Maren Holt and Bryn Okoro. Their named body profiles, hairstyles, skin tones and cloth palettes carry over. The independent dojo masters retain their existing outfits. Published named portraits remain in their original records. Check the actual speaker and field combination before extending its review scope.

## Which fit to use

| Surface | Production authority |
| --- | --- |
| Actor and head | [Identity](../../src/character_identity.js) resolves the underlying look, files, correction and bearing. Use the [roster](../../src/character_roster.js) for named overrides. Compare a bald control with the occupied hairline and exposed skin. |
| Frontal paper doll | [Portrait](../../src/character_portrait.js) owns the W23 palm and W26 clothing transforms, outfit offsets, foreground fingers, shield strap and inventory crop. Use [the item procedure](SPRITE_PRODUCTION.md#people-and-equipment). |
| Field, armed and casting | [CharacterField](../../src/character_field.js) selects the actual pose. Use [the equipped measurements](measurements/equipped-field-poses.md) and [the armed template](../../tools/character-armed/runtime.js) for both hands and layer order. Check the [town camera](../TOWN_DESIGN.md) before judging a bearing. |
| Fishing | Use the [current keys and axis](SPRITE_PRODUCTION.md#gait-riding-and-water) and [dated study record](measurements/2026-12-08-fishing-cast-fit.md). Separate cast, carry and accessory proofs. |
| Horse or bareback rider | [Mounted field fit](measurements/mounted-field-fit.md) gives the scale, heading origins, shoe intervals and cold-load rules. |
| Wading, swimming or rescue | [Water fit](measurements/playable-swim-fit.md) gives the immersion plane and playable stroke. The rescue keeps its own registration and timing. |
| Monsters and other animals | [Creature animation](../CREATURE_ANIMATION.md) owns family-specific sources, frame counts, anchors, packers and checks. For a rideable animal also use the mounted field fit. |

## Build from an entry

Follow [one control through production](SPRITE_PRODUCTION.md#start-with-one-control). Add missing requirements before artwork. On completion record the source digest, measurements, supported views, known gaps and reviewed revision in the same entry. Follow the [review protocol](../ART_REVIEW_PROTOCOL.md) for actual consumer captures. Use the [phone register](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/assets.html) and [approval ledger](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html) for authorized review batches. Link each stable ID in the ledger’s assetIndex. Leave missing proof visible and flaggable. Verify the [register against the review snapshot](pilots/register-check.md) when publishing it. Site, local proof and game release revisions have independent status.

## Reading and maintaining the data

Each section contains one JSON object per fenced block. The stable `id`, `group`, `title`, `spec`, `requires`, `fits`, `sources` and `review` fields are the build contract. The optional `gap` names an unresolved requirement. Link measurement files relative to this directory and source keys to [the source inventory](sources.md). Add a new category to the subject table above so the phone browser can discover it. Edit the category records here. The phone register and approval proofs have separate publication and revision histories.

**Evidence has a scope.** A paper-doll grip measurement verifies that fixture. A plate slash study supplies a reference for that weapon, outfit and action. Neither certifies every body, angle or movement. A family proof, a historical approval and a current item-specific approval are different facts. An empty review list means that no review revision is linked. An empty fit list means no numeric fit has been linked to this record. Some entries, such as colors, intentionally inherit their fit from the underlying item.

When changing a gameplay catalog or adding art, compare its affected IDs against this directory. Check that each applicable ID resolves to one entry, aliases resolve to the same design, required views are represented or marked open, linked files exist, and every review link resolves to the intended item and revision. Historical records keep their IDs when a source is superseded.

## Decision log

- 2026-12-31. [Mounted field drawing](../artwork/characters.md#motion-and-cache-reuse) keeps the original bank and all routes. Verified ten stride sheets at 1680 × 5072, ten turn sheets at 1344 × 4068 and six rider sheets at 2304 × 1152. Chromium and WebKit agreed on native crops and sampled scaling through the original intermediate canvas. Direct fractional scaling changed Chromium pixels and stays on its original path. This was a renderer comparison with the existing art. Physical iPhone verification remains open.

- 2026-12-29. Point to the released field movement register for equipment poses and casts.

- 2026-12-29. Recorded the planned eight-bearing field set, frame counts and hand, foot and appearance checks. Kept earlier approval scopes and original renderer evidence separate.

- 2026-12-26. Linked the private historical source catalog and the fishing recording exception. Existing measurement and approval limits still apply.

- 2026-12-26. Resolve the displayed cut, garment and action through the [renderer](renderer-revisions.md). Keep study revisions, item measurements and personal approvals separate. The [hair](hair.md) and [wardrobe](gear.md) records include designs outside character creation.

- 2026-12-26. [Check template recovery](template-recovery.md) from both the game checkout and the private source material before retiring a working copy that might contain the last usable art inputs. Preserve the original review evidence independently.
