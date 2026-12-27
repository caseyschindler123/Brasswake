# Split-cane fishing rod native fit

## Current cast and earlier evidence

Follow the [sprite handbook](../SPRITE_PRODUCTION.md#gait-riding-and-water) and [CharacterField](../../../src/character_field.js). The renderer uses eight keys per body and source bearing. S, SE, E, NE and N supply the painted views. NW, W and SW reflect their counterparts. Check the right palm, both supports and the independently interpolated rod axis. The shirt uses the tunic source and Knight uses plate. The animation clock normalizes retrieval to the actual outcome and duration. Keep gameplay timing in [FishingCast](../../../src/fishing_cast.js).

The December 8 pilot timings and review states below describe successive versions. See the [combined production fit](#combined-production-fit) for the later eight bearings and [carry audit](#exact-source-native-carry-audit) for travel. Only the recorded north, northeast and south examples received Casey’s personal approval. The [package filter](../../../character-package.cjs) excludes the older rod pilot and fishing action directories.

## Original pilot

The local pilot uses the painted 543 × 66 transparent split-cane rod. The grip center is (87, 19) and the top guide is (539, 12) in the source raster. The scene scales the grip-to-guide axis between the actor's painted palm and the projected rod tip. It bends the source in narrow bands to preserve the wrapped handle, shaft grain and reel. The projected fishing line begins at that same guide and ends at the selected water-cell center.

The directional cast uses the equipped figure's existing painted outfit bank. The crop carries the visible palm sockets from the authored frame. The renderer clips a small patch of the actual hand back over the painted grip and draws a near skiff gunwale over the lower body. The skiff's casting clearance uses the same heading, center, mooring offset and scale as the painted hull.

| Phase | Target moment |
| --- | ---: |
| Wind-up and backswing | Cast 0–350 ms |
| Forward release | 350–700 ms |
| Tackle contacts the selected tile | 850 ms |
| Follow-through | 700–1,180 ms |
| Slack float or line-entry rest | 850–5,000 ms |
| Taut line and timed set | 5,000 ms through the visible 3,000 ms bite window |
| Successful hook lift before the landing query | 300 ms |
| Quiet, broken-line, missed or landed retrieve | Up to 960 ms of world motion |

Reduced motion keeps the ready rod pose and tackle marker stable while preserving the timing pointer. The saved cast and SQL transaction govern the physical outcome.

The visual review uses native Chromium at 390 × 720 and 1280 × 900. Casey approved the rear three-quarter motion reference for fitting on 2026-12-08. The coordinator reviewed the native shore and skiff recordings and approved the four-cel northwest robe cast as a prototype. A second native skiff run used the same pose bank through idle, cast, slack wait, lift, reel and recovery. The rendered pose trace returned to the starting idle sprite without a fallback. The coordinator approved that continuity sequence as the fit reference for northwest robe. The approved clip SHA-256 is `5cb1f980707608916cc9a89ea3cb56d75f7cd0ef55b53fd861a6cdac1e275321`. The remaining outfit and bearing reviews and the production action bank are open.

The dedicated packed fishing actions use the right palm and its recorded shaft axis through whole-body fitting. In the front plate fit, rotate the shaft farther sideways at release from the fixed right palm so the grip and first guide clear the metal gauntlet silhouette. Test this at game size with the same facing and target. The independently painted east and west sleeve fits retain visible near and far palms. The weapon packer verifies connected alpha, skin or glove material at the grip, and arm continuity into the body. Programmatic coverage checks accompany the art bank. The final native proof follows the same equipped actor from idle through the cast, hook, reel and return.

### Native south, west and east cast frames

The December 8 held-frame preview put the same equipped actor on a real South Cove bank or skiff, then showed the four packed cast poses for that actor's facing. The male Plate Cuirass used the south-facing bank shot. The female fitted sleeve used the west-facing bank shot and the east-facing position aboard a skiff. Local Chromium used 390 × 720 on shore and 1280 × 900 on the skiff. Native frame traces confirmed headings 0, 2 and 6, both support anchors and the right palm and shaft data on all twelve frames. The same actor and world position persisted in each preview. The furthest support displacement from that actor's first cast frame was 0.76, 1.21 and 0.79 fitted raster pixels respectively. Trace SHA-256 is `fd4a1125d87e9d3d6e1d84efb16bb0a82aab34ec7b641149c57821710fc82279`.

The south plate finish still shifts from cool steel at idle to warmer metal in the cast. The sleeve poses need their worn skin, hair and outfit layers fitted before a production continuity approval. These held cast frames leave the bite, lift, reel and return art unverified for the three headings. They add no approved production keys to the full 288-key bank.

### Equipped outfit continuity pass

The next local preview processed twenty-four painted cels through the same material and identity compositor as the registered weapon actions. It covers the south Plate Cuirass and both fitted sleeve profiles. The south cast and retrieve retain the equipped iron finish. The west and east actors retain their equipped clothing, hair and selected dark and standard skin respectively. The renderer recorded each heading, the right palm and the intended face and material through the cast, bite, hook, reel and recovery. Aligning the west retrieval sheet with its planted boot baseline reduced that fit's maximum support displacement from 2.63 to 1.64 fitted pixels. South and east measured 1.41 and 0.79 respectively. The held 390 × 720 and 1280 × 900 fit receipt has SHA-256 `c4db9703ee3c3968d89c46097d728dcbf90d9fff6f35e08438944fdda00e71b2`.

All three 390 × 720, 1× recordings now show an actual touch cast, timed hook, SQL landing and return at the same position with the same actor. East uses skiff 1 in the complete skiff pilot. Each proof uses the smaller single bobber and a short surface ripple. The south, west and east clip hashes are respectively `2fcac921925058eae2cc90b3052da130b3eecb007baa3ded8e48d14589061ba8`, `13f7e975f72bc90a170b18594562b59e504ff60b4cff046b50f1df25c691f261` and `a5e833fdb2b843c4bd38f9789c0474b3ab4da835904fe95b840caef65efc8f09`. These three remain local review examples. The other native outfit and bearing combinations remain outside this proof.

## December 8 release refinement

Casey approved the painted upright robed shore motion as the reference. The twelve cropped cels keep the source foot origin and right palm measured in the review. The same rod artwork is visible in equipped idle. The loaded tip bends toward the line after the hook, and the free hand moves at the reel as the float comes toward the actor. The SQL workspace shows a crop of the actual loaded scene and the result follows a 1,500 ms native reel. Other equipped looks keep their own materials and use compatible pose data as it becomes available. The directional fit bank has a separate review.

## Natural action bank staged for review

The combined fit uses one twelve-pose clock for both bodies, six outfits and eight bearings. Each bearing has its own right-hand fit. The fishing registry publishes Cast, Hook and Reel keys through the existing painted outfit compositor. Idle uses the same motion reference. The standard compositor retains equipped hair, skin, headwear, gloves, footwear and cloaks. The active outfit loads its eight bearing atlases at character entry. Viewing a different armor in the bag also starts loading its fishing fit when the rod is equipped.

The private four-bearing review uses manifest SHA-256 `f0aaacf40dc0240a683aafc14058494a56b5c4212bb8fcfa0e97e96f30fea99f`. It contains 48 body and outfit fits for south, west, northwest and east. The joint private package checks 96 fits, 288 action keys and all existing combat action keys. The art remains private while the scoped reviews are open.

### Four-bearing study retained for fitting history

The release record supersedes the open review above. Casey returned the 288-action set because the stroke looked like combat and idle lacked the rod. The local four-bearing notes (T337, base `24af3e0f`, `2026-12-08-fishing-four-bearing-private-fit.md`) identify combined revision `37963cacd848072a4d55a5b64b037cebf58e28bf26456e1c27bf83ecbae98ab1` and 864-image matrix `16fae4c2a4c1cca87a9c377caf5b080248b08e116a6d94be6f42246826fe8c8e`. Keep those references separate from the later accepted production fit.

For comparison, order the source and target boot contacts independently by screen X. Keep each anatomical label attached. Reverse the input order and check the colors still land on the intended boots. Inspect disconnected donor paint and southwest shoulder and crown overshoot. Use the idle figure facing the same way for the robe skirt and boots. Check the leather pigment against that same bearing after repair.

## December 8 northeast lead-step reference

Casey approved the exact northeast man in leather, `northeast-leather-angler-step-and-release.gif`, SHA-256 `fd2969ca61ed976752607bc833387be96cb7baa05ffcbcf3691dc90504b0c95d`, with “looks great!!”. The uninterrupted 224 × 186 native phone crop shows the five-second wait, one landed Reed Perch, the 1,500 ms reel and equipped idle. The actor loads onto the rear foot, plants the lead boot and transfers weight into the stroke. The lure starts paying out at 590 ms, during forward movement. The right palm remains attached to the handle.

The previous 288 action keys were returned for rework. This approval covers the exact pilot and establishes its motion as the reference. The other body, outfit and bearing fits require their own native checks and grouped review before promotion.

### Frontal rod and restored casting direction

The frontal fit lifts the pole beside the right glove both before the cast and through the wait. The stroke dips toward the selected water, line starts to pay out at 590 ms, and the angler raises the rod by 1,110 ms. A shallow near-water target may project close to the boat. The projected target and fishing timers still belong to the original cast.

A native desktop SQL reload initially rendered the wrong resting heading for 124 ms. The restored first world paint now uses the held SQL receipt's target and the equipped hooked pose. In the west-facing leather proof the actor remained at [1252,1568] facing the original [1250,1569] target, retained the syntax draft, and landed a single fish after correction. The same paid sequence finished its reel before feedback. This verification and the 48 private outfit/direction fits are local evidence. Only the exact separately recorded personal decisions count as approvals.

### North tunic approval and south plate review

Casey approved the north-facing woman in a tunic on shore, GIF SHA-256 `c358b3f04fe4b398d683178900e2f6748ee978af5494b78db275ae0c1c3e1e25`. Its waist-grip atlas SHA-256 is `91efc699b2530d5e099e538db22727c7fa740da66c4fe7f1089b0166e5a1f540`. During the north-facing wait the rod direction blends toward (−0.28, −0.96) between 1,030 and 1,270 ms. The other phases keep the original axis.

The south-facing man in plate aboard the skiff went through an initial personal review. The original-scale GIF `south-plate-skiff-fishing-wait-r3.gif` has SHA-256 `02b7808ef6901a020e15df071a521be69a471cd1c3a37d7cb08b30986918ac94`. The 11.60-second recording shows the actual wait, the successful SQL hook and reel, and equipped idle. The rod stays visible at 2.99 and 4.63 seconds into the wait.

Casey approved the revised south cast, `south-plate-skiff-forward-cast-r4.gif`, SHA-256 `f165393ca72bae1084a23b618c61422bfa53878c279875ddbbdbb0729e0b6869`. The reauthored right arm drives a straight handle and a flexing tip toward the tapped float. The exact composed idle head is ten visible pixels wide with an opaque footprint of 123 pixels. The same person retains those measurements in fishing-ready and wait. The visible collar still follows the painted armor and body action. At 852 ms the forward shaft points from the right palm toward the actual float. The normal-speed 10.8-second clip shows one landed fish and a 1,509 ms reel before feedback. Casey authorized the remaining fittings using the three personally reviewed references.

### Combined production fit

The north, northeast, southeast and southwest input manifest has SHA-256 `a911f9be622ca3f4dc54054a59c4d7426aabe8c944a4d74e65b2bec23578a482`. The south, west, northwest and east input manifest has SHA-256 `d8b361db6b002f0d521bfb2c439a9509e727c640bbd71d114cf9d96c6bec1a7c`. The packed registry has SHA-256 `1dc2fb707d06bc9ddcd56dfeff23040b46bb0d9fa0636174805d342ca7573614`.

The eight native casts cover the complete gesture at 1× on phone and desktop, including shore and occupied skiff. The 96 standing comparisons check both bodies and all six outfit families. The south, west, northwest and east cases also passed a full set of 576 staged pose samples with equipped headwear, cloak, gloves and boots. Every pose matched the standing face width and kept an opaque right-hand contact. Two east hooked poses were repainted to clear the face. The front-quarter portrait uses the standing crown-to-collar fit. The handle stays rigid through the first guide while the outer blank bends in each bearing. The first saved SQL frame keeps the right authored heading and the paid cast resumes once.

The normal-speed all-direction review index has SHA-256 `adf848c4a4bcc76f851d4a23d4d154f41a3b212f7b540100974018dfa2554bbe`. It links the eight landed-cast recordings and the local fit evidence. The merged per-fit evidence has SHA-256 `bbbd611f7e41e607f3784377c1966674e61e1d5f4fb22d05fc1ef5399958cd14` and records 1,152 base phase checks and 576 accessory phase checks. The north and east gallery clips both use unobstructed water. The east card also links the actual desktop shore run. Testing used browser phone and desktop viewports. Casey's personal approvals apply to the recorded north, northeast and south examples. Local packing and focused offline manifest checks passed. The [guided-play release record](../../RELEASE_HISTORY.md#guided-play-fishing-and-town-usability) records the combined verification and publication of the retained cast fit.

## December 10 carry fit

The world gait uses the frame palm in crop-local pixels, including its fitted sleeve and glove. The painted rod retains its source grip and guide coordinates. At grip contact, the renderer clips a small patch of the moving hand over the handle. A rear-facing shaft passes behind the actor paint. The one-second set-hook window follows the five-second bite wait for a fresh reservation. Previously reserved casts retain the timing of their saved version. The existing reel uses 1,500 ms.

The packed gait data contains 1,536 right-palm samples across both bodies, all six outfit families, eight bearings and eight phases of each gait. The right palm is visible in 1,374 samples. In 162 samples the hand remains the rod anchor while the actor paint occludes it. A native Tallyport pier check covered touch walking and running at 390 × 720 and keyboard walking at 1280 × 900. The exact-source native audit below completes standard-body coverage across the six outfit families in walking and running.

The local fitted carry proof uses preview HTML SHA-256 0bc50dec77a99911bcfff90c66b7596627a23d258dba7064c98aab7a1899b8bf. Each still sheet includes 96 composed figures with the rod, one sampled gait phase for each body, outfit and bearing. The walk sheet SHA-256 is 9e082eb0f074fbe0efaaf1f2372b7465cc13798aad59b1b398edea3d684bacce. The run sheet SHA-256 is b172b36bd8a54ce7c509376b8dc04c3765aedd22692a7b3ce07842569d27477d. The rod paint registers against its paired bare figure in all 192 stills. These are local technical proofs.

The doorway follow-up used preview HTML SHA-256 b4c0bedfc49ae3fd69a78b24db35dc6eb277a7e7e52602d37a8b60dfef91a572. The 390 × 720 normal-speed Chromium recording, SHA-256 8fcc659159b4a888e4bd38d2649d717f62886a51b32b0d2614884338f4d8ad4b, shows ordinary touch movement into the Brass Anchor. The actor walked in a Plain Robe and ran in an Iron Plate Cuirass, retaining the rod before and after crossing the door. The outdoor sequence captured all eight bearings and all 24 runtime gait indices in each outfit, including 19 occluded right-palm frames in the robe and 24 in plate. The recorded rod remained attached to its right-palm socket. This was a local browser proof.

### Exact-source native carry audit

The audit used source `5244aa20a8f4ad133118124ab217d7f544c5af87` and independently checked served HTML SHA-256 `adf6f871d8e23a577509164ba8db870097d33a4e3e1a53d31fbc2154cdd0c393`. Held-item rendering and gait code remains unchanged through `5825ac81a61cd1f435fc4fc8a16e84b992f1525e`. All 24 cases passed across both standard bodies, Tunic, Travelling Robe, Leather Jerkin, Chain Shirt, Plate Cuirass and Knight’s Plate, and walking and running. Native phone joystick touch ran at ordinary simulation speed. Each case observed all eight bearings and all 24 runtime gait indices in aggregate, with displacement on each movement leg. The receipts recorded 13,644 rod-carry draw calls, including 1,329 occluded-palm calls, with zero missing or nonfinite grips. The aggregate bearing and phase sets establish their individual coverage. Exhaustive bearing-by-phase combinations remain outside this audit.

All 192 native movement crops on six contact sheets were opened, along with individual phone samples and doorway and desktop captures. The rod remained visible and attached in those samples. Four actual outside-to-inside doorway controls covered robe walking and plate running on both bodies and added 384 draw calls without missing grips. Their captures retain the visible Wilderness and camp scene labels. Two true desktop contexts at 1280 × 900 used native mouse movement for a man in a tunic walking and a woman in Knight’s Plate running. Both asserted the actual gait and grip and completed without page errors. The seeded owned Iron Sword stayed byte-identical in the Bag, and rod ownership and Weapon-slot selection persisted.

The original normal-speed phone recording lasted 7 minutes 4.04 seconds at 390 × 720 and 25 fps. Its SHA-256 was `835765f0cc7a49b1374b9910e7f89d97bc7ad2cce04c95d684faa166842a92fb`. **The original recording is missing.** A cleanup classified three browser videos in this audit as disposable, including this one. Preserve that hash for checking any recovered copy. A future capture needs its own revision and review.

The [local library](../../ARTWORK.md#local-reference-library) retains `Artwork/rod-motion-audit/T211/` including `findings.md` and `proof-hashes.json`. The verified motion receipt SHA-256 is `1010c0616b0c777e907b89ea048dc38b178105a01d657de87fcf32b65bddc8cc` and desktop receipt SHA-256 is `4d32a27661c9b9e93916f529739f62de54f7239e0aa50c2da021228f534fa5a5`. The separate walking and running clip at `Artwork/Loose/T208/fishing-brass-anchor-walk-run.webm` covers a different check.

These seeded equipment and interaction checks establish standard-body motion and ownership coverage. They leave accessory, hairstyle, dye, skin and body-width combinations outside the exhaustive matrix. Physical-phone performance and manual inspection of every recorded frame remain unverified. Casey’s earlier personal approvals remain limited to their recorded examples. The earlier composed stills, packed palm checks and cast-art evidence remain separate.

## Original motion reference

The rear three-quarter robe study was approved for motion only. Its SHA-256 is 58de3ffadf04f8c51d52da2602e910967d6575d2bdaeba490a77cce4f3a20c03. Keep the right hand on the rod. In pose two the tip flexes back as the wrist advances.

## Decision log

- 2026-12-27. Distinguish the motion study from approved fitted images.

- 2026-12-26. Recorded the missing normal-speed audit capture, checked both receipts and verified all 18 entries listed by the surviving proof manifest.

- 2026-12-26. Separate the returned four-bearing study from the later production and travel evidence. Keep the original clips and approval limits.
