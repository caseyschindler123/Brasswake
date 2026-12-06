# Regional creature art review and implementation plan · 5 December 2026

**Historical roster audit.** The [regional release](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion) shipped the approved essential sets. Optional or superseded proposals below remain historical. The [animation guide](../CREATURE_ANIMATION.md) owns current production practice.

Planning baseline c09035be9f4c3a13f8d723c7f01ea135224f447b. Review by the regional release coordinator before implementation. The regional-batch directory contains the evidence named below. No gameplay changes, instructional overlays, save migrations or independent publication.

## Decision and evidence

Start with Grey Wolf b403. Prove one complete moving, biting animal in the Tanglewarren before producing Winter Wolf l21, Rime Wolf d71 and Great White Wolf l24. Include Ink Hound l29 for silhouette and contrast. Reuse the motion skeleton for Furnace Hound d51 only with its own proportions and armor. Preserve its existing distinctive finish. Next address the projected fox a4, deer a2 and small winged drakes l13. Stage those separately so a weak second family cannot hold up or dilute the wolves. Keep insects, bats, humans, mounts and both newer dragon families unchanged.

The supplied dungeon-evidence/35-rooted-continuous-motion/desktop-4-0-ascent.png is the gameplay reference. See creature-detail.png at original pixel scale. Region 4 floor index 0 contains d41 Root Crawler, burrow-bat using a29 and b403. The small brown upright forms are bats. The grey animals are about 53 by 48 screen pixels in this view, already substantial beside the standing adult. The nose, chest, rear and tail describe a single steep descending line. Pale forelegs dangle over the ochre stone with little separation of near and far paws. All three repeat the same silhouette. The crawler shows the top and side of each overlapping shell, shaded underside, warm rim highlights and many distinct contacts across the floor. Terrain detail exposes the difference. Increasing resolution or size alone leaves the perspective wrong.

### What draws the animal

* Dungeons.species and quests supply identity. scene_a.js monSprite resolves rated aliases through spec.art and keeps their scale. artMob tries dungeonMob, then loaded mobwalk, then painted turns, then generic atlas. scene_dungeon.js only intercepts DungeonArt.mobs keys. Grey uses mobwalk.webp row 15, 100 × 88 cells, four views × four poses. Its catalogue still is F04_3. The procedural wolf is a fallback. MSC and the dungeon definition both specify .59.
* scene_b.js chooses the direction row or a side row and advances e.walk modulo frame count. Missing diagonals use projectCreatureProfile with x compression .82 and vertical shear ±.25. Front and back are narrow head-on and tail-on. Left and right are readable profiles. Both near diagonals tip the nose down, both far diagonals tip it up, without exposing the opposite shoulder, chest or pelvis. Four leg changes preserve this error. The unregistered row uses changing bounds for interaction. readableCreatureScale enforces 14 logical pixels on the shortest visible frame, so padding or taller cells alone cannot set scale.
* paintedCreatureTurns resolves MonsterFamilyArt then CreatureFacingArt. Five views expand by reflection, eight use both sides. d41, d71, l21, l24 and l29 have real diagonal silhouettes. Their rear views have depth, but winter coats merge legs, the white leader has a heavy rounded neck and nearly uniform pale value, and Ink Hound loses its face and legs against dark ground. Mirroring reverses highlights. d51 has better warm edge separation. Registered anchors enable a generic human shadow. Use a fitted animal footprint for the new families.
* CreatureMotion.frame synthesizes eight distance phases for painted bearings. Trot alternates deformed limb regions, with limited articulation of shoulder and hock. Scuttle suits the low segmented crawler. Stationary chasing actors receive CreatureMotion.pose, a four-step scanline deformation weighted toward the top during windup and strike. Grey lacks a trot entry and normally gets generic strike. Winter wolves compress then stretch, with no jaw articulation. No real weight transfer or bite is painted.

### Audit coverage and priorities

creature-walk.png shows every legacy walk row in four directions. creature-roster.png shows the five principal views of every painted entry. creature-right.png supplies the independent opposite views in manifest order. creature-extra.png covers remaining generic atlas keys. These are normalized inspection sheets, unsuitable for judging relative gameplay scale. The inventory below also resolves every dungeon species, including named, seal and deep variants. Human encounter overrides in npc_appearance.js include b401, l01–08, l30–32, d22/d52/d62/d72 and named overrides. The static rows do not establish the quality of those rigs. s4 belongs to the mount workflow.

creature-{ID}.png for b403, d71, l21, l24, l29, d41, a4, a2, b101 and l13 samples the actual projection, gait and pose functions in one offline Edge worker. Rows are f/dl/l/ul/b/ur/s/dr. Columns show eight steps (legacy poses repeated twice), half and full anticipation, full and half strike. creature-phase.png compares near-left phases. Synthetic melee states isolate deformation, including on passive animals. These are source-scale samples without camera, world translation or combat scheduling. Live foot slip, phone readability and attack timing remain acceptance checks.

| Group | Finding and action |
| --- | --- |
| a4, a2 | Broadside faces and thin dangling legs persist across diagonals. Use dedicated fox and cervid geometry and separate gait timing. Preserve passive behavior. |
| l13 | Near and far diagonals retain the same broadside wing and muzzle, with very little change across steps. Author a small drake turn and grounded wing fold, preserve alias colors and attack types. Compare l14 before extending. |
| b101, a1/a3/a6/a7/a8, b205 | Same projection risk. Rat shows conspicuous pink feet, but rounded and low bodies conceal more of the error. Check at real size first. |
| l22, a20/a33, s5/a40, a35 | Native turns, related fur, paws or thin legs. Inspect gait and contrast beside replacements. Keep distinct sitting, pet and wildlife forms. |
| b103/b203/b503/b504, l10/l11, d41/d42, a31/b506 | Preserve. Compact shells and distributed contacts are useful controls even where legacy projection exists. |
| Birds, reptiles, aquatic animals, spirits, constructs, humanoids, keepers and remaining bosses | No evidence for blanket replacement. Preserve flight, float, asymmetric equipment and existing registered rigs. Review low-contrast k4 and dark b405 in their own scenes before any future work. |
| Named aliases | Some identities borrow visibly different anatomy, e.g. rime-mammoth uses l12 and iron-mantis uses d41. Separate content-art backlog. Do not replace a shared base to fix one alias. |

## Production and integration order

1. Capture baseline gameplay on the coordinator's current geology and diagonal surface in an isolated preview (217274e or successor). Keep the implementation branch independent. Lock camera, seed, lighting, scale, actor position and timing. Use ground grid intersections and a standing adult to fit an orthographic elevated camera. Derive pitch from the projected ground axes and verify the direction of actual travel in each scene. Do not rotate the world or apply a second diagonal conversion.
2. Build one textured, articulated wolf with a reproducible offline render and painted finish. Use a long tapered muzzle, small triangular ears, deep chest, tucked flank, articulated scapula, elbow, wrist, stifle and hock, compact paws and a relaxed brush tail. Show back planes, overlap far limbs and shorten the spine in depth. Lock a broad upper-left key, soft fill and darker belly and far legs across all eight independent azimuths. Group fur into readable masses. Separate muzzle, eye socket and paws at final scale. No outline halo or baked ground. Grey gets warm grey guard hairs, Winter a cooler saddle, Rime frost accents, Great White a broader pale ruff with shaded undersides, Ink cool edge light and identifiable tendrils. Match the existing adult-relative footprint first. Compare .59 Grey beside .70 Winter and .83 Rime in dungeon scenes. Tune only visual scale after measuring visible bounds.
3. Bake neutral, eight evenly spaced trot phases and articulated attack keys per bearing. Alternate diagonal limb pairs, counter-rotate pelvis and shoulder, lift swing paws and move planted paws backward by projected travel. Match cycle length to e.wd units, starting from the existing 1.45 trot. Keep the projected root fixed. Author four anticipation keys lowering the chest and loading hind legs, contact with extended neck and closing jaw, then three return keys. Reuse neutral at rest. Sample existing windup progress and striking/.34, with contact at release. Preserve existing cast, leap and special timing for aliases. No extra translation, hit prediction or changed attack windows.
4. Extend arttools/monster_families.py and monster_family_sources.json or a dedicated sibling packer. Record source, license/provenance, camera, lighting, rig, frame order, scale, ground pivot, hashes and reproducible command. Generate transparent WebP pages and metadata with eight view rects, common anchor, optional movement/attack rects, stride and footprint. Render oversize, downsample with alpha-aware filtering and pad for tail and lunge. Start around 120 × 104 packed pixels per frame at current atlas density, verify against K and actual device pixels. At 136 frames this is about 6.5 MiB decoded per wolf before padding and cuts. Measure residency, trim with pivot offsets, lazy-load by visible family, reuse pages and bound caches. Avoid duplicating the atlas as permanent cut canvases. Retain original fallback sheets.
5. Resolve opted-in native entries before mobwalk and dungeon fallbacks even for aliases. Always request the visible native page, show the current fallback until decode and refresh cached sprites on readiness. Avoid the current MonsterFamilyArt direct path's assumption that every key has a dungeon spec (l24, a2, a4). Separate art lookup and per-entity scale. Keep existing gait-key coverage, add new IDs and preserve alias tint and native metadata through wrappers. Use native frames before profile projection, procedural gait or scanline pose. Never deform a baked frame twice. Keep other paths byte-for-byte where possible.
6. Use neutral per-bearing bounds for scale, label and tap geometry across all poses. Keep ground pivot and depth anchored through turns, stop, stun and death. Fit one soft oriented contact shadow under the torso and planted paws, replacing the generic registered shadow only for opted-in actors. Preserve occlusion, flash, death, selection and existing corpse art. Check guide portraits, companions, farm and tame interactions for shared consumers. No changes to IDs, spawns, collision, AI, rewards, stats, attack data, controls or saves.
7. Coordinate narrow scene_a/scene_b edits with the surface and housing owners. Keep generated output scoped. Follow 03_ART_STYLE.md and ART_REVIEW_PROTOCOL.md for general creature receipts and direct scene review. Leave character-assets and the phone character ledger untouched unless actual registered human or mount pixels change. Obtain coordinator review of changed revisions. After implementation and local tests, commit and queue with git bw-release ready under the existing release owner. No independent push.

## Acceptance evidence

* Extend game/test/actor-rig.test.js for complete keys, valid rects and pivots, stable neutral bounds, phase wrap, no clipping, finite scale without a dungeon spec, native precedence after delayed load, alias parity and unchanged legacy fallback. Assert no projection or procedural deformation for loaded native frames. Run creature-attacks and creature-loot tests and the repository's normal local checks.
* Add a deterministic Playwright scene fixture beside game/test/browser/live-combat.js and creature-attacks.js. Use one worker on 31912. Wait for native decode and assert the actual selected art and direction. Capture 1280 × 800 desktop and 390 × 720 phone, normal camera and HUD, matched before/after full frames plus 1:1 crops. Repeat the exact ascent composition, an outdoor diagonal woodland, bright snow, dark archive and crowded camp. Keep hero, crawler and bat visible as controls where appropriate.
* Record continuous travel in all eight screen bearings, turns, starts/stops and two cycles, then live windup, contact, recovery, interruption and death. Include cold and warm loads, multiple aliases and companions. Compare planted paw to a fixed floor mark frame by frame. Reject skating, silhouette flips, pivot jumps, stretched faces, clipped tails, detached shadows, mirrored light or drifting labels. Verify tap selection at all phases and unchanged combat event timestamps. Check frame time, decoded bytes and cache release after leaving a crowded scene against baseline.
* Deliver labeled contact sheets, short loops and unscaled gameplay pairs to the coordinator. Require distinct near/far diagonals, readable jaws and near/far paws at phone size, grounded weight transfer and unchanged insect controls. Return any failing family for revision independently.


## Art inventory and dungeon crosswalk

Each row names a base art key. The last column lists all matching dungeon species IDs from the 151-entry registry. Human overrides take precedence in applicable scenes. Unlisted priorities remain unchanged.

| Art | Available views | Dungeon IDs |
| --- | --- | --- |
| a09 | 5 painted | — |
| a1 | 4 walk | — |
| a10 | 5 painted | — |
| a11 | 5 painted | — |
| a12 | 5 painted | — |
| a13 | 5 painted | — |
| a14 | 5 painted | — |
| a15 | 5 painted | mire-crocodile |
| a16 | 5 painted | — |
| a17 | 5 painted | — |
| a18 | 5 painted | — |
| a19 | 5 painted | — |
| a2 | 4 walk | — |
| a20 | 5 painted | — |
| a21 | 5 painted | — |
| a22 | 5 painted | — |
| a23 | 5 painted | — |
| a24 | 5 painted | — |
| a25 | 5 painted | — |
| a26 | 5 painted | — |
| a27 | 5 painted | — |
| a28 | 5 painted | — |
| a29 | 5 painted | burrow-bat, chime-bat |
| a3 | 4 walk | — |
| a30 | 5 painted | — |
| a31 | 5 painted | — |
| a32 | 5 painted | — |
| a33 | 5 painted | — |
| a34 | 5 painted | — |
| a35 | 5 painted | deep7 |
| a36 | 5 painted | — |
| a37 | 5 painted | — |
| a38 | 5 painted | — |
| a39 | 5 painted | — |
| a4 | 4 walk | — |
| a40 | 5 painted | — |
| a5 | 4 walk | — |
| a6 | 4 walk | — |
| a7 | 4 walk | — |
| a8 | 4 walk | — |
| ashwing-dragon | 5 painted | ashwing-dragon |
| b101 | 4 walk | b101, cinder-mouse, snow-rat, cellar-rat |
| b102 | 4 walk | — |
| b103 | 4 walk | b103, anchor-crab |
| b104 | 4 walk | b104 |
| b105 | 5 painted | — |
| b201 | 4 walk | b201 |
| b202 | 4 walk | b202, flood-eel, bookworm |
| b203 | 4 walk | — |
| b204 | 4 walk | — |
| b205 | 4 walk | b205 |
| b206 | 5 painted | — |
| b301 | 4 walk | — |
| b302 | 4 walk | b302 |
| b303 | 4 walk | — |
| b304 | 4 walk | b304 |
| b401 | 4 walk | — |
| b402 | 4 walk | — |
| b403 | 4 walk | b403 |
| b404 | 4 walk | b404, bell-wraith |
| b405 | 5 painted | — |
| b501 | 4 walk | b501, iron-ram, slag-ram, dross-breaker |
| b502 | 4 walk | b502, cave-moth, paper-moth |
| b503 | 4 walk | b503, tomb-beetle, quartz-beetle |
| b504 | 4 walk | b504 |
| b505 | 5 painted | — |
| b506 | 5 painted | — |
| b507 | 5 painted | — |
| b601 | 4 walk | b601, echo-hunter |
| b602 | 4 walk | b602 |
| b603 | 4 walk | b603 |
| b604 | 4 walk | b604, drowned-colossus |
| b605 | 5 painted | — |
| b701 | 4 walk | — |
| b702 | 4 walk | b702 |
| b703 | 4 walk | — |
| b704 | 4 walk | b704, whiteout-stalker |
| b801 | 4 walk | — |
| b802 | 4 walk | charter-wraith, borrowers-wraith |
| b803 | 4 walk | — |
| b804 | 4 walk | b804, vault-tome-golem |
| b805 | 5 painted | — |
| boss1 | generic / override | — |
| boss2 | 5 painted | — |
| boss3 | 5 painted | — |
| boss4 | 5 painted | — |
| boss5 | 8 painted | — |
| boss6 | 8 painted | — |
| boss7 | 5 painted | — |
| boss8 | generic / override | — |
| cinder-drake | 5 painted | cinder-drake |
| d11 | 8 painted | d11, seal1-1 |
| d12 | 8 painted | d12, drowned-bailiff, barnacle-warden, deep1, seal1-2 |
| d21 | 5 painted | d21, seal2-1 |
| d22 | generic / override | d22, spore-shepherd, deep2, seal2-2 |
| d31 | 8 painted | d31, oathbound-knight, barrow-champion, deep3 |
| d32 | 8 painted | d32, funeral-bellringer, seal3-0, seal3-2 |
| d41 | 5 painted | d41, root-strangler, blind-burrower, hollowback, iron-mantis |
| d42 | 5 painted | d42, silk-weaver, seal4-0, seal4-2 |
| d51 | 5 painted | d51, cairn-hound, great-cairn-hound, seal5-1 |
| d52 | generic / override | d52, crucible-tender, vent-custodian, seal5-0 |
| d61 | 5 painted | d61, seal6-1 |
| d62 | generic / override | d62, wreck-siren, prism-weaver, deep6, seal6-0 |
| d71 | 5 painted | d71, seal7-1 |
| d72 | generic / override | d72, seal7-0 |
| d81 | 8 painted | d81, iron-librarian, kiln-sentinel, registry-automaton, seal8-1 |
| d82 | 5 painted | d82, redactor, seal8-0, seal8-2 |
| k1 | 8 painted | k1 |
| k2 | 8 painted | k2 |
| k3 | 8 painted | k3 |
| k4 | 5 painted | k4, geode-wyrm, deep4 |
| k5 | 5 painted | k5, walking-furnace, foundry-juggernaut, deep5 |
| k6 | 5 painted | k6, glacier-seer |
| k7 | 8 painted | k7 |
| k8 | 8 painted | k8 |
| l01 | 4 walk | — |
| l02 | 4 walk | — |
| l03 | 4 walk | — |
| l04 | 4 walk | l04, wreck-diver, cove-sentry |
| l05 | 4 walk | — |
| l06 | 4 walk | wreck-hook |
| l07 | 4 walk | — |
| l08 | 4 walk | l08 |
| l09 | 4 walk | reedback-leech, sluice-maw, l09 |
| l10 | 4 walk | l10, silk-hunter, hedge-stalker |
| l11 | 4 walk | l11 |
| l12 | 4 walk | ossuary-giant, rime-mammoth, l12 |
| l13 | 4 walk | root-dragon, bellows-drake, ashwing-wyvern |
| l14 | 4 walk | keelbreaker, weir-hydra |
| l15 | 4 walk | l15 |
| l16 | 4 walk | l16, marrow-stalker |
| l17 | 8 painted | — |
| l18 | 8 painted | — |
| l19 | 5 painted | — |
| l20 | 8 painted | — |
| l21 | 5 painted | l21 |
| l22 | 5 painted | shelf-stalker |
| l23 | 5 painted | l23 |
| l24 | 5 painted | — |
| l25 | 8 painted | — |
| l26 | 8 painted | rivet-thrower |
| l27 | 8 painted | — |
| l28 | 8 painted | brass-bailiff, charter-enforcer |
| l29 | 5 painted | l29 |
| l30 | generic / override | l30 |
| l31 | generic / override | l31 |
| l32 | generic / override | — |
| s1 | 5 painted | — |
| s2 | 5 painted | — |
| s3 | 5 painted | — |
| s5 | 5 painted | — |
| s6 | 5 painted | — |
| s7 | 5 painted | — |
| s8 | 5 painted | — |
| w01 | generic / override | — |
| w02 | generic / override | — |
| w03 | generic / override | — |
| w04 | generic / override | — |
| w05 | generic / override | — |
| w06 | generic / override | — |
| w07 | generic / override | — |
| w08 | generic / override | — |
