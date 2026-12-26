# Source inventory

For field registrations start with the [production handbook](SPRITE_PRODUCTION.md), [bank](character-bank.json) and [method inputs](method-lock.json). Imported receipts below retain the provenance of reviewed images.

Hashes identify the imported reference revision. Runtime catalogs own equippability and gameplay behavior. Dated studies are design evidence; a source file or automated fit check does not establish approval.

```json
{
 "w34Jobs": {
  "source": "game/docs/character-assets/character-bank.json · jobs and sourceDecisions by stable ID. W34_CHECKLIST.md records task views and revisions. Study revisions identify inputs only.",
  "revision": "f5df5675b74eddec35353244b82fbf7471368550"
 },
 "fieldMounts": {
  "source": "game/src/character_data.js · CharacterData.data.mounts",
  "revision": "b39a0ae9635bc7443481083c1778cd8029c38a20",
  "scope": "W33 horse rows 9000–9119 and bareback species rows 4521–4568. See measurements/mounted-field-fit.md for field registration."
 },
 "namedPortraitFiles": {
  "source": "codex/named-portrait-review ed9b12b, game/art/p/named/<person slug>.webp. Digest of sorted UTF-8 lines: slug, one ASCII space, lowercase file SHA-256, LF.",
  "sha256": "b70e9d51d69fe7145b9e958cb1e787d70e6e4845ab116f8c195be19fb6964a50"
 },
 "reidPortraitFile": {
  "source": "game/art/p/named/reid-wagner.webp, Casey-approved likeness drawing packed to 352 by 352 with parchment corners.",
  "sha256": "061ee43c7f4749500adc73cae853544157efd74617355fc723e188db4e8efe7d"
 },
 "gear": {
  "source": "character-studies/production/equipment-coverage.json, candidate",
  "sha256": "1c5b805452a4fd4b8cc5c1a005e7edb8499e5ae2b886481c4cae9f5093f82864"
 },
 "rosterSnapshot": {
  "source": "Art review / character-approval/complete/inventory.json",
  "sha256": "ff49260731de6b1f4b3393d48439cbc1e0a147880e9e971e5b4a4dd2f0b5d528"
 },
 "directional": {
  "source": "Directional kit / catalog.json",
  "sha256": "c887187e15e4ff1d9fd3bd99014c4f6bf842659f47bdf8e266e92e1eeb2b475f"
 },
 "grip": {
  "source": "Armory / fit-measurements.json",
  "sha256": "45b5c69717abb9a8b77611923cd666c5f46d7cc199e74e6d89f466d9277272d4"
 },
 "manSockets": {
  "source": "Armory / wardrobe/man-sockets.json",
  "sha256": "4d120f2984fd207db8f953c367d01023f2b530c35c593226c78eaf746b4c4198"
 },
 "womanSockets": {
  "source": "Armory / wardrobe/woman-sockets.json",
  "sha256": "aa27f78279ea1bff306d3211e33a0a8c6bf7febe69bbeb37969e9107f18fcea1"
 },
 "head": {
  "source": "Approved head measurements / measurements.json",
  "sha256": "a58bacda81429e2f5f41259666571ecfa921c0939758ceb67e84fb92f49e654c"
 },
 "bald": {
  "source": "Bareheaded 36 / measurements.json",
  "sha256": "d322eb5861bf4484efeebcdbdc0e77a88fd480d52ca2853c1bc48b95521a55a5"
 },
 "hair": {
  "source": "Six-character production / hair-registration.json",
  "sha256": "a03ce9c4a79b6ee995646b478de29b417d3ea1c0829657dd0705de7efddc7661"
 },
 "buzz": {
  "source": "Bald registration / registration.json",
  "sha256": "6dc18798b6cddbc9601a08b216632acacca678be4359e9c586c94feea1e3dcb1"
 },
 "cap": {
  "source": "Six-view Leather Cap / fit-checks.json",
  "sha256": "1438dd93ba0a7085d771b0eed756de62785d694e02d31f595254972bcdf48e3c"
 },
 "wizard": {
  "source": "Six-view Wizard’s Hat / fit-checks.json",
  "sha256": "284a5c50892f46d63b185439d94cec1b2c3376586fd24a7924205f8a88a192ed"
 },
 "helm": {
  "source": "Steel Helm 36 / fit-guides.json",
  "sha256": "f582d234a2400a10127ad3aaf893f73deb2dc1fc02bde00a633bf441dc73cd37"
 },
 "otherHats": {
  "source": "Four headwear fits / checks.json",
  "sha256": "9813a70c00ff19e264414882d4d6facd6c95f17fbdd5c816b2b4b0994ed457d3"
 },
 "runAnchor": {
  "source": "Front run head motion / registration.json",
  "sha256": "36185bb1bffaa17f57184de5ab38ce282942bc1293ee6e51f8e1060ccae1d9a5"
 },
 "breeds": {
  "source": "Character studies / horse-herd/breeds.json",
  "sha256": "69dbfcf4e1cda81ad5e560b8ce8ae28ec26ae433ee634e2c70a1f7770e5aeee3"
 },
 "horseAtlas": {
  "source": "Character studies / horse-herd/manifest.json",
  "sha256": "b7414e59ea3098adbee5019b734b8dc2687dbcceb5a1619cfe1a65c77df0723b"
 },
 "portraits": {
  "source": "Named dialogue and town actor capture at local candidate 645e86c",
  "sha256": "679111ea43849b89d8924d980545c1790155b238c0a612cbf0055bc3bb6aaa08"
 },
 "views": {
  "source": "Character approval / complete/catalog.json",
  "sha256": "4be3e6bb2019c372cdc434c6ae3133da7da80d02488828113702aff2275c1fc1"
 },
 "castProfiles": {
  "source": "Named portrait casting register / historical painting IDs",
  "sha256": "1c63564c5bc80c226e63c3d3a4ea1042a6998239691e5283ee1d6602b1a9e48e"
 },
 "runtimeProfiles": {
  "source": "game/src/character_profiles.js",
  "sha256": "969bb51b26bd70511cb412c0ada416ab2a565fa9a4d6b4b4a726d4a2e78d1569"
 },
 "materials": {
  "source": "game/src/equipment_rules.js",
  "sha256": "64ad5f670aca4fda5194bd3b3a1da11c66e1ec8aef83a855f72a8061f749b609"
 },
 "palette": {
  "source": "game/src/game.js at 5c3563e; DYES and HAIRC",
  "sha256": "61e0fdf9397673a393e6f7331408d5faedfc4c312cc1b6893ee155ee17639955"
 },
 "horseMethod": {
  "source": "character rollout / game/docs/PAINTED_HORSES.md",
  "sha256": "dfa712ebb7b71b4770feccc49ce9df2468e37363da5f30fc82aaa079c4aa9ab0"
 },
 "shield-pose": {
  "source": "Equipment study / shield-block/registration.json",
  "sha256": "ee56da22fe764d6483f712cadd8262dc74e43aa8128d57c3dfdc665f7d7ef91a"
 },
 "sword-grip": {
  "source": "Equipment study / shield-block/sword-pair/grip-registration.json",
  "sha256": "f1e4dc4796647b616046dd6ee2f2ec385c6f617edf8bc190e42a8850c5f066d8"
 },
 "crossings": {
  "source": "Equipment study / shield-block/sword-pair/overlap-regression.json",
  "sha256": "7676eab3688b4ad61c2378dd97ee4c02692c7dbd35d591c1cebbcf444f704510"
 },
 "casting": {
  "source": "game/src/npc_appearance.js at 5c3563e",
  "sha256": "3eaf8a793847fd5bf8b881fd6694dedf9969d4833dea973dd33226517bafba95"
 },
 "outfitBanks": {
  "source": "Six-profile shoulder review / body.json",
  "sha256": "2f463d88581b55c695695b0d0ed1198ef8a411f9c70f24f0a9bf643328ce7894"
 },
 "directionChecks": {
  "source": "Directional equipment / proof/turn-checks.json",
  "sha256": "1d566b0850f83a624f44427ee0e72da888d96c5f41b031534319a03c0ca0d902"
 },
 "pose-man-mail-run": {
  "source": "Directional equipment / poses/man-mail-run.json",
  "sha256": "a177c8c561326bfb48d292980d0c5ced19c4eeb0393a87fa6794078fcf0037dc"
 },
 "pose-man-mail-walk": {
  "source": "Directional equipment / poses/man-mail-walk.json",
  "sha256": "41ff31669651146302ed531b2450839fa30a0aaaba69b2660306fb080998635f"
 },
 "pose-man-plate-slash": {
  "source": "Directional equipment / poses/man-plate-approvedslash.json",
  "sha256": "461625a00d3c3372fcc9752fc49878d72e00368f0ca0536411c3bbe7ada87d6a"
 },
 "pose-man-plate-thrust": {
  "source": "Directional equipment / poses/man-plate-approvedthrust.json",
  "sha256": "6889e995432f515c77afdfad246cb56933e85341611fe2df7dc6de5e6230b240"
 },
 "pose-man-plate-run": {
  "source": "Directional equipment / poses/man-plate-run.json",
  "sha256": "1c3a45791171f3c5930074f846ecafdf83ca1fee18365c62e2e030c191dea995"
 },
 "pose-man-plate-walk": {
  "source": "Directional equipment / poses/man-plate-walk.json",
  "sha256": "35923d4328630e2f7ae676b9a93fa06e2c6711739891a1659a9a531ca2bc4452"
 },
 "pose-man-robe-run": {
  "source": "Directional equipment / poses/man-robe-run.json",
  "sha256": "f578379cfa69a06614cf818b5a15b53f56032a14ba85620ea24565f7feeca4b7"
 },
 "pose-man-robe-walk": {
  "source": "Directional equipment / poses/man-robe-walk.json",
  "sha256": "25e533fde3b37e4f69676adc95733d39f6e11432896feef0af77b56a1d1198d8"
 },
 "pose-woman-mail-run": {
  "source": "Directional equipment / poses/woman-mail-run.json",
  "sha256": "e93402d19bb23fffdf7e0d4cabed07e7758029c47a84a78913c55f73ef76508e"
 },
 "pose-woman-mail-walk": {
  "source": "Directional equipment / poses/woman-mail-walk.json",
  "sha256": "1f83b1ca26d717da2546866001a6a0586dd9c8e8024677d97b8aa6083e27c287"
 },
 "pose-woman-plate-slash": {
  "source": "Directional equipment / poses/woman-plate-approvedslash.json",
  "sha256": "93633534d60284d193c1b15f32f31abaefeb5512e2536eb5866a873ea2e71a98"
 },
 "pose-woman-plate-thrust": {
  "source": "Directional equipment / poses/woman-plate-approvedthrust.json",
  "sha256": "b9389d095b17a30c31a258f1a7b9710305f2b7eb4e0a01913548f133b9c983a4"
 },
 "pose-woman-plate-run": {
  "source": "Directional equipment / poses/woman-plate-run.json",
  "sha256": "1b626cb7bc727038e4904032128d8f91c93d1c545cc5f09007ba900a3d3eb385"
 },
 "pose-woman-plate-walk": {
  "source": "Directional equipment / poses/woman-plate-walk.json",
  "sha256": "c1f1039914cfcc8b5f4f2e0a9d6037f15d4bf9668efb05ec3242dbc2443e1514"
 },
 "pose-woman-robe-run": {
  "source": "Directional equipment / poses/woman-robe-run.json",
  "sha256": "12dad5a3ecb0a627826736fa787a89098ae0d89d23607ac7d8c55568406e6c09"
 },
 "pose-woman-robe-walk": {
  "source": "Directional equipment / poses/woman-robe-walk.json",
  "sha256": "e6566ebcb4af1ee7907986b68c33b80f9f1016976c7d79e427b4bb0611db566f"
 },
 "equippedPaperHand": {
  "source": "game/src/artpaperhand.js at f46ebe4. SHA-256 of the Git blob contents with LF line endings. Rebuild with character-studies/production/pack-paper-hand.cjs.",
  "sha256": "5f07eb14b4165ffca3529d1a47d33d912dfcc0f1daa9645b01d6ee66e99ecb25"
 },
 "packedGear": {
  "source": "game/src/artpaintedgear.js. Packed source rectangles and nominal lengths. SHA-256 of the Git blob contents with LF line endings.",
  "sha256": "4546179cc6cf7da70354dcc741162d4c2599e61f50fcfc83007267e6d7782dd4"
 },
 "fittedIdentity": {
  "source": "game/src/artfittedidentities.js (Git blob bytes with LF line endings). Contains packed tile rectangles, destinations, registration and compatibility grips.",
  "sha256": "d97881486c5a05ce1b2a2c7f3649725fe9dde85e6c6db87cf56e31a3395959dd"
 },
 "gaitMaterials": {
  "source": "game/src/artbodymaterials.js at 25bd260, UTF-8 with LF line endings",
  "sha256": "d597242763e354909ca82492a02764954dd15982571ae67b751fe2013b5bc838"
 }
}
```
