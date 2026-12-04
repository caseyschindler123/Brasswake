# Six-character visual asset ledger

This is a dated study or implementation record. Current production measurements and per-view exceptions are indexed in the [character fit register](../character-assets/README.md#which-fit-to-use).

**Planning inventory, November 29, 2026.** Use this alongside the [production sequence](2026-11-29-six-character-production.md). Counts below refer to distinct designs, registered fits or review renders as specified. Several fits may reference one painting. Paint sessions, atlas pages and decoded image memory depend on the packing layout and actual fit corrections.

## Identity and style register

Each row names the two primary styles in the latest six-character study. The last column preserves looks people can already select or have saved. Treat the men’s gathered style as an additional fit. The proof uses the internal labels `loose` and `pony`; these labels alone do not identify a saved hairstyle.

| Identity key | Primary loose | Primary gathered | Additional existing cut to fit to this face |
| --- | --- | --- | --- |
| `man-standard` | Shoulder-length, soft waves | Low wavy ponytail | Short waves; ear-length shaggy waves |
| `man-dark` | Rounded natural Afro, dense tight coils | Low coiled puff | Short close coils; longer, shaped shaggy coils |
| `man-light` | Very straight shoulder-length hair | Very straight low ponytail | Short straight cut; ear-length straight shag |
| `woman-standard` | Long, soft waves | Low wavy ponytail | Low braid with softly wavy roots |
| `woman-dark` | Rounded natural Afro, dense tight coils | Low coiled puff | Low braid with tightly coiled roots |
| `woman-light` | Very straight loose long hair | Very straight low ponytail | Low braid with straight roots |

**Proposed compatibility policy.** Keep each published key and its creation availability. Men’s `shoulder` resolves to the matching primary loose cut for the selected identity. `short` and `shaggy` keep separate silhouettes. Introduce an explicit male gathered key and round-trip it. Women’s `long` and `ponytail` resolve to their two primary rows; `braid` retains a distinct braid. Preserve missing-key defaults (men’s `shoulder`, women’s `ponytail`), legacy numeric skin mapping, stored hair colors, height, build and equipment. Check any older numeric style fields against actual save fixtures before writing a conversion. All seven dyes remain available to every cut. This budgets **12 primary + 9 compatibility = 21 identity/style pairs**. The nine extra fits and their textures are planning assumptions for save compatibility, outside the approved texture study. [Published hairstyle IDs](../../src/painted_two_body.js) · [Appearance normalization and palette code](../../src/painted_character_view.js)

## Views and source inventory

Use these six view keys in each identity row. `doll` is a straight-on standing inventory painting. `south` is the elevated, face-on world camera. `southeast` is front quarter, `east` is a true profile, `northeast` is rear quarter and `north` is back. The world renderer also displays southwest, west and northwest. Each mirrored heading needs a checked mapping, including phase, anatomical side and asymmetric accessories.

| Asset or data delivered with the art | Exact coverage | Existing source and production disposition |
| --- | --- | --- |
| Identity masters | 6 full-figure six-view sources, 36 registered bareheaded views | Archive all approved source figures. Each view retains the full pose, clean edit crop, measured grid, facial/neck/shoulder landmarks and source hash. These six faces define identity. |
| Universal skull/headwear fit guides | 36, one for each identity/view | Promote the approved guides with skull path, crown, seat, brow clearance, openings and neckline. All items use this guide. Do not derive a new head shape to suit an old piece of gear. |
| Primary hair | 12 pairs × 6 views × 2 states = **144** | For each row deliver uncovered and compressed. Existing current-texture control files cover 36 compressed states (all six identities, both styles, E/NE/N) and 12 uncovered states (both Dark identities, both styles, E/NE/N). Recheck these 48. Supply the other **96** state entries, with older sources reusable only after comparison to the selected texture. |
| Compatibility hair | 9 additional pairs × 6 × 2 = **108** | Build or register both states for each short, shaggy or braid entry. For short hair an identical state may be linked if the uncovered silhouette and the item swap both pass. |
| Hair paint and masks for each state | Each of the 252 state entries must resolve each applicable component | Clean scalp/ear/nape underpainting, restored clothing where old hair was baked in, rear hair, foreground strands, tie/binding where visible, hair-only dye coverage and fixed-color binding coverage. Record empty or shared layers explicitly. Provide separate pose-specific shoulder/collar occluders. Preserve neutral alpha around fine strands. |
| Complexion and body skin | 6 approved face masters; 3 complexion references with light, middle and shadow samples; exposed-skin masks for each distinct body/outfit/pose source that exposes skin | Match the body to the painted face. Mask ears, neck, chest, forearms, hands and legs where visible. Preserve pupils, lips, teeth, brows, highlights, shaded contours, gloves, boots and trim. Store masks with their source frames. Check joins with sleeves, gorgets, wrists and boot tops. |
| Hair dyes | 7 named palettes × 21 pairs = 147 style/color controls | Black, Brown, Auburn, Blond, Grey, White and Light brown. Original brown is the lossless neutral control. Use dye masks on uncovered and compressed hair; retain painted strand/coil highlights and shadows. Produce review swatches and composites from the palettes. |
| Equipment paint and masks | 7 silhouettes × 6 cameras = **42 design views**; 7 × 36 = **252 identity/view fits** | See the item register below. Include color/alpha, dyeable finish or fixed-material channels, opening/occlusion mask, front/rear ordering as needed and anchor metadata. Test shared paintings against each skull. |
| Frontal doll / portraits | 6 identities × 6 wardrobe families = 36 base doll fits. Every style, color and relevant head item composes on them | Use the measured frontal doll and clothing layers. Derive the current 120 × 120 human portrait from that composition, check hair/brim bounds and named portrait routing. Share the result with dialogue and other portrait consumers; record any supported bespoke human portrait separately. |
| Runtime pages and previews | Indexed color pages, semantic masks, attachment/occlusion data, palette tables, preload/offline manifest and review boards listed below | Register every logical key to an atlas rectangle, existing shared entry or documented hidden item. Only unique source art and masks need shipping. Contact sheets, enlarged crops, animations for review and measurement grids stay in the review archive. |

### Primary hair outstanding by view

Figures count logical states across six identities and two styles per view. “Existing” means present in the current texture study and still subject to production review. A zero indicates no new-texture source credited for that view. Earlier single-character proofs can supply references.

| View | Uncovered existing / required | Compressed existing / required | Remaining |
| --- | ---: | ---: | ---: |
| Frontal doll | 0 / 12 | 0 / 12 | 24 |
| South | 0 / 12 | 0 / 12 | 24 |
| Southeast | 0 / 12 | 0 / 12 | 24 |
| East | 4 / 12 | 12 / 12 | 8 |
| Northeast | 4 / 12 | 12 / 12 | 8 |
| North | 4 / 12 | 12 / 12 | 8 |
| **Total** | **12 / 72** | **36 / 72** | **96** |

## Equipment register

Replace the old character-worn headwear art from the approved skull templates. Use existing item IDs, iconography, silhouettes and materials for identification. Existing inventory icons stay in use where their item design still matches; record a replacement icon if production changes an item’s recognizable design. Each row below spans the doll and five world cameras on all six identities.

| Item and ID | Paint or reuse | Occlusion and critical visual check |
| --- | --- | --- |
| Bareheaded | Use the uncovered primary or compatibility painting | All face landmarks visible as the haircut allows. Check hairline, profile, nape and silhouette in the portrait and world figure. |
| Leather Cap, `head-0` | 6 design views, 36 fits. The current cap study has 18 registered E/NE/N examples. Verify its material against the catalog leather before promoting those, then supply doll/S/SE. | Compressed state. Natural crown, sloping band, contact shadow and connection to the lower rear edge. |
| Mail Coif, `head-1` | 6 new-template design views, 36 fits | Compressed state. Size the face opening, ear coverage and mail skirt at the gorget. Record when the skirt hides a tie or hair exit. |
| Steel Helm, `head-2` | Reuse the approved 6-view design and 36 registered helmet layers | Compressed state. Keep brow stand-off, side cheek plate, temple coverage and rear guard. Gilded Helm, generic helmet and supported crafted finishes reuse geometry. |
| Cloth Hood, `head-3` | 6 new-template design views, 36 fits | Compressed state. Paint inside shadow, face opening, folds and front/back shoulder drape. Establish which hair the drape covers. |
| Wizard’s Hat, `head-4` | 6 new-template design views, 36 fits | Compressed state at the crown. Fit brim to brow, test eye visibility and prevent tip/brim clipping in dolls, portraits and motion. |
| Silver Circlet, `head-5` | 6 new-template design views, 36 fits | Open band on uncovered hair. Separate bands/locks at crossings while preserving crown volume. Gilded Circlet and applicable finishes reuse geometry. |
| Gale’s Laurel, `dojo-8` | 6 new-template design views, 36 fits | Open ornament. Register leaf direction and front/back strands. Preserve the existing suppression rule when another head item occupies the slot. |
| Examiner’s Monocle, `relic-u_b1` | Separate accessory outside the 252 fits. 36 placement/visibility entries. Reuse the catalog artwork wherever it passes at the fitted eye. | Check the equipped eye on frontal, side, mirrored and rear headings. Honor existing facing rules, frame/chain order and obstruction by headwear. |

The five rows for coif, hood, wizard’s hat, circlet and laurel account for 30 design views requiring new-template artwork and 180 registered fits. For the cap and headwear variants, trace every item alias through the actual catalog at integration. Inspect material shifts separately from geometry. [Equipment inventory](../../../character-studies/production/equipment-coverage.json) · [Equipped item renderer and aliases](../../src/painted_gear.js)

## Wardrobe and action inventory

| Family | Inputs to reuse | Fit/output coverage |
| --- | --- | --- |
| Outfits | Tunic, split robe, leather, mail, plate, Knight’s Plate on both body types | Retain painted full-body sources, sleeves, guards and belts. For each source that contains baked hair, restore the newly exposed scalp, skin, collar, shoulder or backplate on that exact pose. Reuse by reference across identities when contours agree. Inspect high armor, cloth drape, cloak/no cloak, gloves, boots, shields, held gear and jewelry. Check cloth dyes, leather finishes, metal including Tempered Steel, and fixed trim. |
| Build and height | Average, muscular and heavy with the supported height values | Reuse measured body transforms; carry skull seat, hand, collar and gear anchors with the body while preserving adult head proportions. Test observed height extremes and the default. |
| Standing and sitting | Two states × five authored world views × six identities = 60 identity/state/view registrations before outfit-specific overlaps | Review all eight displayed headings. Include seated NPCs and raised collars. Record the visible neck and hair-to-upper-back overlap for each distinct garment. |
| Walking and running | Two gaits × eight headings × eight displayed phases × six identities = 768 displayed pose registrations before wardrobe and style | Reuse the actual source/flip/phase mapping. Each existing outfit has 128 unique gait paintings across the two body types. Transfer skull, eyes, nape and style roots phase by phase. Supply separate tail/strand and shoulder overlap where the source pose demands it. Keep the puff’s motion compact, loose lengths mobile and the ground-contact sequence intact. |
| Actions and reactions | `swing`, `swingtwo`, `thrust`, `thrusttwo`, `cast`, `bow`, `crossbow`, `book`, `block`, `hit`, `fall` | Enumerate the existing directional frame bank for each state, including the 12 phase slots used by action sources. Register each displayed direction and pose. Preserve weapon sockets, support hand, shield occlusion, head inclination and falling silhouette. Check source reuse per frame and distinct intersections per outfit. |
| Riding, ship and activity appearances | Existing rider/mount alignment, human crews/encounters and carried book, tool or staff | Follow the human renderer wherever these contexts reuse standing, seated or action poses. Record the reused state and any saddle, mount or implement occlusion. Check casting/fishing and profession interfaces through the player flow that actually displays the character. |
| NPC wardrobe and identity | Existing stable descriptors, outfits and equipped catalog items | Inventory Tallyport, Brackwater, Haverly, Four Fords, Cinderwick, Kell, Highwatch and Aldermoot. Include residents, teachers/students, vendors, workers, travellers, guards, rivals, dojo fighters, Tamsin, other named speakers and human enemies/bosses, including ship/interior/dungeon appearances. Audit named and generated IDs separately. Use existing regional weighting and named overrides. Brackwater tends darker, Kell/Highwatch tend lighter with more blond hair, Aldermoot is mixed, and older characters can wear grey or white. Keep identities stable across scenes. Derive images from the same character definition. |

An individual pose correction gets a key containing the identity, body source, outfit or shared garment group, state, heading, phase, affected style/state and layer. Preserve its clean underpainting, revised paint, registration and review. This keys every conditional correction to a failing pose without budgeting a fresh full-body image for every dye, NPC or action. [Existing movement, actions and packing](../../../character-studies/production/README.md) · [World facing and pose mapping](../../src/painted_two_body.js) · [NPC identities and regional weights](../../src/npc_appearance.js)

## Review and delivery inventory

1. **Identity board.** Six rows, one per person, with all six cameras, grids on/off, full figure, enlarged head/neck and native town scale. Keep the approved bareheaded source alongside the dressed result.
2. **Face-on proof board.** All 108 primary combinations from step 3, with separate frontal doll, world south and front-quarter controls. Start on the doll. Compare uncovered, cap and Steel Helm on the same person, dye and pose.
3. **Style and dye board.** All 21 identity/style pairs in both hair states and all seven dyes. Include a clearly labeled neutral brown control. Show a swatch at the roots, midtones and highlights beside the actual hair. Check skin, gear and cloth masks in the unscaled lossless source.
4. **Headwear board.** Every identity and style in all six static views, both open ornaments, five enclosing items and the uncovered control. The primary matrix contains 12 × 6 × 8 × 7 = **4,032** resolved appearances. The compatibility extension adds 9 × 6 × 8 × 7 = **3,024**, for **7,056** checks. Laurel represents its worn state here; separately exercise suppression, aliases, finishes and monocle overlays. Use generated review pages with a contact-sheet index for all fits and inspect enlarged groups wherever outlines or masks differ.
5. **Motion and garment board.** Standing, sitting, eight-heading walk/run loops, all supported action banks and riding. Pair small playback with enlarged playback and phase stepping. Show both shoulder extremes, left/right turns and loop wrap. Index by identity, style, outfit, gear, state and direction. A base-frame reference plus an explicit shared-fit record covers identical geometry.
6. **Consumer and NPC boards.** Creation, load/returning save, equipment doll, town actors, NPC dialogue, ship, interior, dungeon, riding and human combat, with current and legacy save fixtures. Produce an all-human roster audit and contact sheets by town and named character, including nearby NPCs in contrasting outfits and hair colors. Compare representative NPC sprites directly to their generated portraits.
7. **Packing and release receipts.** A reconciled per-asset manifest, source and mask hashes, transformation and atlas mappings, retired asset references, clean replay checks, first/last frame captures, package and cache measurements and browser/live evidence. Record true missing inputs or intentional item invisibility explicitly; unresolved lookups cannot count as coverage.

**Counting rule.** 252 hair states and 252 headwear fits are separate inventories. The 7,056 combinations are composite checks. Neither number prescribes separate PNG files or paid image generations. Use one registered source across items, colors, NPCs or poses only where visual inspection and lossless comparisons support it.
