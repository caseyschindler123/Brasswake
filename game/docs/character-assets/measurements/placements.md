# Actor placement census

Historical world snapshot from the cited inventory. For live placement use the current town layout and scene population, including the [measured Tallyport plan](../../TOWN_DESIGN.md). The snapshot includes repeated people, procedural residents and encounter actors; these 571 placements are not 571 unique human portrait commissions.

**Card rooms, 2026-12-28.** The [casino station](../../../src/interiors.js) has six poker chairs, a separate dealer and one open place for the player. The measured [Tallyport refit](../../../src/scene_tallyport_layout.js) uses two rear chairs in its 5×5 poker bay. Putting the second rear patron by the east wall forced a seat into the wheel bay. Verify the reserved doorway cells and six distinct positions with the [placement check](../../../qa/rules/poker-room.test.cjs). For live attendance use the [settlement schedule](../../world/settlements.md#daily-routines). The street appearance seed or lawful adventurer's identity supplies both the seated figure and the portrait. Existing artwork and historical measurements remain unchanged.

For the other ground floors use the [gallery table size](../../../src/scene_regional_diagonal.js) of 2.48×1.46 tiles. Where the rear wing is recessed, place the felt against the wall at y=3 and shift the left chairs to rows 3 and 4. The old anchor would place a chair on the wall and push a patron into the table.

Source: Art review / character-approval/complete/inventory.json (SHA-256 ff49260731de6b1f4b3393d48439cbc1e0a147880e9e971e5b4a4dd2f0b5d528).

```json
[
 {
  "id": "9f1bd44dcc5f4c8cdd03",
  "name": "Odalys Brine",
  "region": "1",
  "role": "Master of the First Circle",
  "x": 314,
  "y": 925
 },
 {
  "id": "c4752119e24719f53636",
  "name": "Pim Underhill",
  "region": "1",
  "role": "Student",
  "x": 313,
  "y": 926
 },
 {
  "id": "ca9994b44bd5340a08a8",
  "name": "Wex Carrow",
  "region": "1",
  "role": "Harbormaster",
  "x": 302,
  "y": 939
 },
 {
  "id": "50d9ef7a9bf7d57b3e56",
  "name": "Tavern keeper",
  "region": "1",
  "role": "The Brass Anchor",
  "x": 328,
  "y": 951
 },
 {
  "id": "9f4f7e2e480924cb0e3f",
  "name": "Clerk of the Trials",
  "region": "1",
  "role": "Marks",
  "x": 315,
  "y": 925
 },
 {
  "id": "625552b1624d08a43e01",
  "name": "Stallkeeper",
  "region": "1",
  "role": "Buys and sells",
  "x": 314,
  "y": 934
 },
 {
  "id": "ca591cf7e9006b5e480f",
  "name": "Healer",
  "region": "1",
  "role": "Mends and sells draughts",
  "x": 305,
  "y": 915
 },
 {
  "id": "e57bd230a4d46e2e40ae",
  "name": "Shopkeeper",
  "region": "1",
  "role": "Buys and sells",
  "x": 343,
  "y": 917
 },
 {
  "id": "4958d0647bbedba9ce42",
  "name": "Banker",
  "region": "1",
  "role": "Your gold and goods, kept safe",
  "x": 300,
  "y": 923
 },
 {
  "id": "f7f9d00161e844d8532f",
  "name": "Croupier",
  "region": "1",
  "role": "Poker",
  "x": 318,
  "y": 940
 },
 {
  "id": "8e87ce8ea3c517f853ea",
  "name": "Dregan Vosk",
  "region": "1",
  "role": "Candidate",
  "x": 322,
  "y": 932
 },
 {
  "id": "49ab4ff758c94c6707af",
  "name": "Porter",
  "region": "1",
  "role": "Townsfolk",
  "x": 313,
  "y": 930
 },
 {
  "id": "2bf644bee4fb82067a31",
  "name": "Baker",
  "region": "1",
  "role": "Townsfolk",
  "x": 331,
  "y": 931
 },
 {
  "id": "1c031bbe02d28d4ee171",
  "name": "Weaver",
  "region": "1",
  "role": "Townsfolk",
  "x": 304,
  "y": 937
 },
 {
  "id": "46148daced25352b7ebf",
  "name": "Farmer",
  "region": "1",
  "role": "Townsfolk",
  "x": 327,
  "y": 933
 },
 {
  "id": "06eed209bdc3286bb991",
  "name": "Cooper",
  "region": "1",
  "role": "Townsfolk",
  "x": 319,
  "y": 930
 },
 {
  "id": "44aa06665941e897d7fb",
  "name": "Mason",
  "region": "1",
  "role": "Townsfolk",
  "x": 308,
  "y": 939
 },
 {
  "id": "de3ad35d51a198b18857",
  "name": "Herder",
  "region": "1",
  "role": "Townsfolk",
  "x": 339,
  "y": 933
 },
 {
  "id": "f322dcb9e1596da4d524",
  "name": "Tinker",
  "region": "1",
  "role": "Townsfolk",
  "x": 307,
  "y": 936
 },
 {
  "id": "9ea8008600ea6255f412",
  "name": "Varrick Stone",
  "region": "1",
  "role": "Examiner",
  "x": 351,
  "y": 924
 },
 {
  "id": "73f6daad3458473c2c18",
  "name": "Ilse Fenn",
  "region": "2",
  "role": "Master of the Second Circle",
  "x": 632,
  "y": 1031
 },
 {
  "id": "83043cd088822a0ad9fa",
  "name": "Hob Sedge",
  "region": "2",
  "role": "Student",
  "x": 632,
  "y": 1032
 },
 {
  "id": "381c7fb55ee5e36a431f",
  "name": "Tam Osk",
  "region": "2",
  "role": "Reedwarden",
  "x": 626,
  "y": 1004
 },
 {
  "id": "8a551fc5ff3ff6cf5968",
  "name": "Tavern keeper",
  "region": "2",
  "role": "The Sunken Reed",
  "x": 608,
  "y": 1017
 },
 {
  "id": "3b1f5e0174f86390915c",
  "name": "Clerk of the Trials",
  "region": "2",
  "role": "Marks",
  "x": 634,
  "y": 1031
 },
 {
  "id": "7728d9b5cd8a1468d608",
  "name": "Stallkeeper",
  "region": "2",
  "role": "Buys and sells",
  "x": 634,
  "y": 1023
 },
 {
  "id": "5f7d890682bed0263a6f",
  "name": "Healer",
  "region": "2",
  "role": "Mends and sells draughts",
  "x": 624,
  "y": 1032
 },
 {
  "id": "e36f0b8934bea06f2a50",
  "name": "Shopkeeper",
  "region": "2",
  "role": "Buys and sells",
  "x": 644,
  "y": 1026
 },
 {
  "id": "9a022b021136c1b8f5b6",
  "name": "Banker",
  "region": "2",
  "role": "Your gold and goods, kept safe",
  "x": 613,
  "y": 1011
 },
 {
  "id": "9067553e1ad2b2415019",
  "name": "Croupier",
  "region": "2",
  "role": "Poker",
  "x": 641,
  "y": 1010
 },
 {
  "id": "2997b562310a68e3ca62",
  "name": "Sister Calloway",
  "region": "2",
  "role": "Candidate",
  "x": 642,
  "y": 1022
 },
 {
  "id": "f03e47ea20c4228cf393",
  "name": "Baker",
  "region": "2",
  "role": "Townsfolk",
  "x": 633,
  "y": 1008
 },
 {
  "id": "331d89581c6bdbc1b613",
  "name": "Weaver",
  "region": "2",
  "role": "Townsfolk",
  "x": 628,
  "y": 1011
 },
 {
  "id": "b35ae04599b5d7191ad0",
  "name": "Farmer",
  "region": "2",
  "role": "Townsfolk",
  "x": 627,
  "y": 1007
 },
 {
  "id": "92772b5d580896e78124",
  "name": "Cooper",
  "region": "2",
  "role": "Townsfolk",
  "x": 626,
  "y": 1005
 },
 {
  "id": "6ffeb069897ce2f62e3d",
  "name": "Maud Tallow",
  "region": "3",
  "role": "Master of the Third Circle",
  "x": 563,
  "y": 751
 },
 {
  "id": "5563804a0d8d74b4ce82",
  "name": "Abbot Fenwright",
  "region": "3",
  "role": "Keeper of the fell chapel",
  "x": 563,
  "y": 752
 },
 {
  "id": "693b6796a2b468e926a8",
  "name": "Tessaly Roe",
  "region": "3",
  "role": "Shepherd",
  "x": 567,
  "y": 759
 },
 {
  "id": "91396a9506c25b16989b",
  "name": "Tavern keeper",
  "region": "3",
  "role": "The Golden Fleece",
  "x": 544,
  "y": 770
 },
 {
  "id": "721c9c8502f12402a62f",
  "name": "Clerk of the Trials",
  "region": "3",
  "role": "Marks",
  "x": 565,
  "y": 751
 },
 {
  "id": "aee632a68bee70900c3c",
  "name": "Stallkeeper",
  "region": "3",
  "role": "Buys and sells",
  "x": 563,
  "y": 770
 },
 {
  "id": "3d69e23acc35dd9d2d52",
  "name": "Healer",
  "region": "3",
  "role": "Mends and sells draughts",
  "x": 587,
  "y": 787
 },
 {
  "id": "734a5768f3da568fff99",
  "name": "Shopkeeper",
  "region": "3",
  "role": "Buys and sells",
  "x": 545,
  "y": 779
 },
 {
  "id": "01e602c74d417fca3a3d",
  "name": "Banker",
  "region": "3",
  "role": "Your gold and goods, kept safe",
  "x": 553,
  "y": 762
 },
 {
  "id": "4bf02bde5f5bebea6c92",
  "name": "Croupier",
  "region": "3",
  "role": "Poker",
  "x": 580,
  "y": 759
 },
 {
  "id": "a756e37c58ce788013f8",
  "name": "Old Pell Marrow",
  "region": "3",
  "role": "Candidate",
  "x": 572,
  "y": 772
 },
 {
  "id": "4d75cfed77f44ceb95a8",
  "name": "Weaver",
  "region": "3",
  "role": "Townsfolk",
  "x": 590,
  "y": 764
 },
 {
  "id": "11c2e2e78f650ed2e0f7",
  "name": "Farmer",
  "region": "3",
  "role": "Townsfolk",
  "x": 559,
  "y": 780
 },
 {
  "id": "0f8c2c9db40b9cda4c6b",
  "name": "Cooper",
  "region": "3",
  "role": "Townsfolk",
  "x": 582,
  "y": 763
 },
 {
  "id": "f2ddd67c23fefeffc722",
  "name": "Mason",
  "region": "3",
  "role": "Townsfolk",
  "x": 550,
  "y": 775
 },
 {
  "id": "d23549e2463d8d82df47",
  "name": "Herder",
  "region": "3",
  "role": "Townsfolk",
  "x": 570,
  "y": 760
 },
 {
  "id": "baf1077ce21cab962b6b",
  "name": "Tinker",
  "region": "3",
  "role": "Townsfolk",
  "x": 582,
  "y": 771
 },
 {
  "id": "41da30feff91f8f80146",
  "name": "Miller",
  "region": "3",
  "role": "Townsfolk",
  "x": 574,
  "y": 757
 },
 {
  "id": "8805a5162e3fb59251de",
  "name": "Carter",
  "region": "3",
  "role": "Townsfolk",
  "x": 561,
  "y": 764
 },
 {
  "id": "32fa8bf91789148454f7",
  "name": "Tobin Ash",
  "region": "4",
  "role": "Master of the Fourth Circle",
  "x": 344,
  "y": 695
 },
 {
  "id": "74262659bc2e6489045f",
  "name": "Corwin Dale",
  "region": "4",
  "role": "Student",
  "x": 345,
  "y": 695
 },
 {
  "id": "e9889cb628214bd90cb1",
  "name": "Bly Hobb",
  "region": "4",
  "role": "Wagonmaster",
  "x": 351,
  "y": 712
 },
 {
  "id": "a050fe026924284a36c6",
  "name": "Tavern keeper",
  "region": "4",
  "role": "The Waystone",
  "x": 342,
  "y": 714
 },
 {
  "id": "a12ed0d2cfd69a00b484",
  "name": "Clerk of the Trials",
  "region": "4",
  "role": "Marks",
  "x": 346,
  "y": 694
 },
 {
  "id": "949e394fe333fa0d90d0",
  "name": "Stallkeeper",
  "region": "4",
  "role": "Buys and sells",
  "x": 346,
  "y": 701
 },
 {
  "id": "c9ac9db1dd5be82a9732",
  "name": "Healer",
  "region": "4",
  "role": "Mends and sells draughts",
  "x": 339,
  "y": 686
 },
 {
  "id": "00d5d5d2a4160edd6e75",
  "name": "Shopkeeper",
  "region": "4",
  "role": "Buys and sells",
  "x": 375,
  "y": 695
 },
 {
  "id": "e2cb9a4d7462bf6147ad",
  "name": "Banker",
  "region": "4",
  "role": "Your gold and goods, kept safe",
  "x": 334,
  "y": 695
 },
 {
  "id": "b25e1122ede4837fc780",
  "name": "Croupier",
  "region": "4",
  "role": "Poker",
  "x": 357,
  "y": 692
 },
 {
  "id": "41ce1306ebab725a04f1",
  "name": "Jessamy Crane",
  "region": "4",
  "role": "Candidate",
  "x": 352,
  "y": 702
 },
 {
  "id": "3cac698c81c74d4864e2",
  "name": "Farmer",
  "region": "4",
  "role": "Townsfolk",
  "x": 354,
  "y": 706
 },
 {
  "id": "48ceeb8078d05e409986",
  "name": "Cooper",
  "region": "4",
  "role": "Townsfolk",
  "x": 362,
  "y": 696
 },
 {
  "id": "bacdb857f59335e89de0",
  "name": "Mason",
  "region": "4",
  "role": "Townsfolk",
  "x": 336,
  "y": 702
 },
 {
  "id": "50089185ff49b83c61de",
  "name": "Herder",
  "region": "4",
  "role": "Townsfolk",
  "x": 341,
  "y": 700
 },
 {
  "id": "6d575b5a27b27820ab51",
  "name": "Tinker",
  "region": "4",
  "role": "Townsfolk",
  "x": 365,
  "y": 697
 },
 {
  "id": "615c06c9e2da80377734",
  "name": "Miller",
  "region": "4",
  "role": "Townsfolk",
  "x": 347,
  "y": 694
 },
 {
  "id": "1cc27c9bc782b29ffd56",
  "name": "Carter",
  "region": "4",
  "role": "Townsfolk",
  "x": 341,
  "y": 707
 },
 {
  "id": "1dbcd67c5b76bc1af0fc",
  "name": "Chandler",
  "region": "4",
  "role": "Townsfolk",
  "x": 351,
  "y": 703
 },
 {
  "id": "1c28eacc74fbe05821af",
  "name": "Brannoch Reeve",
  "region": "5",
  "role": "Master of the Fifth Circle",
  "x": 105,
  "y": 513
 },
 {
  "id": "90a6b551c54fef036007",
  "name": "Ysolt Karn",
  "region": "5",
  "role": "Forgemistress",
  "x": 123,
  "y": 513
 },
 {
  "id": "4fe76e16cba055836b56",
  "name": "Sefa Lund",
  "region": "5",
  "role": "Student",
  "x": 105,
  "y": 514
 },
 {
  "id": "72e87a0dbcf9ff432a7a",
  "name": "Tavern keeper",
  "region": "5",
  "role": "The Crucible",
  "x": 118,
  "y": 510
 },
 {
  "id": "9010fe80e281953a60c2",
  "name": "Clerk of the Trials",
  "region": "5",
  "role": "Marks",
  "x": 107,
  "y": 513
 },
 {
  "id": "3d9892a4c1c2f748b0ef",
  "name": "Stallkeeper",
  "region": "5",
  "role": "Buys and sells",
  "x": 91,
  "y": 519
 },
 {
  "id": "85ba78079c1aff2e39f3",
  "name": "Healer",
  "region": "5",
  "role": "Mends and sells draughts",
  "x": 94,
  "y": 539
 },
 {
  "id": "9f485b3568d840b063d6",
  "name": "Shopkeeper",
  "region": "5",
  "role": "Buys and sells",
  "x": 134,
  "y": 522
 },
 {
  "id": "fd42a7a1f758416f81f4",
  "name": "Banker",
  "region": "5",
  "role": "Your gold and goods, kept safe",
  "x": 94,
  "y": 512
 },
 {
  "id": "ba2274474256a4d5fd60",
  "name": "Croupier",
  "region": "5",
  "role": "Poker",
  "x": 115,
  "y": 526
 },
 {
  "id": "9eebb10cda4507189f1b",
  "name": "Master Ilgrave",
  "region": "5",
  "role": "Candidate",
  "x": 102,
  "y": 522
 },
 {
  "id": "4ff4dc87b0e9f3a665f1",
  "name": "Fisher",
  "region": "5",
  "role": "Townsfolk",
  "x": 79,
  "y": 518
 },
 {
  "id": "67d38227da17f2033ad7",
  "name": "Porter",
  "region": "5",
  "role": "Townsfolk",
  "x": 98,
  "y": 520
 },
 {
  "id": "ce8b1ef0501b60f5498d",
  "name": "Baker",
  "region": "5",
  "role": "Townsfolk",
  "x": 91,
  "y": 518
 },
 {
  "id": "1709312cdbebbbd19317",
  "name": "Weaver",
  "region": "5",
  "role": "Townsfolk",
  "x": 101,
  "y": 517
 },
 {
  "id": "fa8a650453ae7ac40a3f",
  "name": "Farmer",
  "region": "5",
  "role": "Townsfolk",
  "x": 104,
  "y": 514
 },
 {
  "id": "980eeadb0ddf16f0ab59",
  "name": "Cooper",
  "region": "5",
  "role": "Townsfolk",
  "x": 108,
  "y": 530
 },
 {
  "id": "8e7aeb9fa5b28839bf69",
  "name": "Mason",
  "region": "5",
  "role": "Townsfolk",
  "x": 103,
  "y": 519
 },
 {
  "id": "8b4756c9ac1c9571b8e6",
  "name": "Herder",
  "region": "5",
  "role": "Townsfolk",
  "x": 87,
  "y": 520
 },
 {
  "id": "59ce006a3673939c8ff8",
  "name": "Nym Sable",
  "region": "6",
  "role": "Master of the Sixth Circle",
  "x": 612,
  "y": 429
 },
 {
  "id": "df9cc505d6bf7646ed30",
  "name": "Orrin Dusk",
  "region": "6",
  "role": "Crystal cutter",
  "x": 621,
  "y": 442
 },
 {
  "id": "f1e7e646f0e006d318ce",
  "name": "Marrow Pike",
  "region": "6",
  "role": "Deacon of the deep chapel",
  "x": 612,
  "y": 413
 },
 {
  "id": "33c344bc1aaea579a404",
  "name": "Tavern keeper",
  "region": "6",
  "role": "The Glowworm",
  "x": 594,
  "y": 444
 },
 {
  "id": "930e9dd91c8383cfff29",
  "name": "Clerk of the Trials",
  "region": "6",
  "role": "Marks",
  "x": 614,
  "y": 429
 },
 {
  "id": "19ff8627fd67377bf3b4",
  "name": "Stallkeeper",
  "region": "6",
  "role": "Buys and sells",
  "x": 610,
  "y": 436
 },
 {
  "id": "cb81dc8ba664dfdb09b0",
  "name": "Healer",
  "region": "6",
  "role": "Mends and sells draughts",
  "x": 625,
  "y": 414
 },
 {
  "id": "eeb162443af62e3f2ae5",
  "name": "Shopkeeper",
  "region": "6",
  "role": "Buys and sells",
  "x": 615,
  "y": 440
 },
 {
  "id": "dbf011b51d807aea6f5b",
  "name": "Banker",
  "region": "6",
  "role": "Your gold and goods, kept safe",
  "x": 595,
  "y": 427
 },
 {
  "id": "b286ea142ebf621c71e3",
  "name": "Croupier",
  "region": "6",
  "role": "Poker",
  "x": 625,
  "y": 426
 },
 {
  "id": "8bce9980458f75fbe2c9",
  "name": "The Archivist Under",
  "region": "6",
  "role": "Candidate",
  "x": 612,
  "y": 432
 },
 {
  "id": "34e30b6f6b8be7d5bf11",
  "name": "Porter",
  "region": "6",
  "role": "Townsfolk",
  "x": 607,
  "y": 434
 },
 {
  "id": "61708a04f86fd811f9d9",
  "name": "Baker",
  "region": "6",
  "role": "Townsfolk",
  "x": 589,
  "y": 420
 },
 {
  "id": "0fe2057f2968bdc80c40",
  "name": "Weaver",
  "region": "6",
  "role": "Townsfolk",
  "x": 616,
  "y": 440
 },
 {
  "id": "99853b594e4dc9b13f50",
  "name": "Farmer",
  "region": "6",
  "role": "Townsfolk",
  "x": 626,
  "y": 430
 },
 {
  "id": "63a7c209001be600fafb",
  "name": "Cooper",
  "region": "6",
  "role": "Townsfolk",
  "x": 600,
  "y": 420
 },
 {
  "id": "510e85155db378cb9599",
  "name": "Mason",
  "region": "6",
  "role": "Townsfolk",
  "x": 617,
  "y": 440
 },
 {
  "id": "98dbfdaf99197674d036",
  "name": "Herder",
  "region": "6",
  "role": "Townsfolk",
  "x": 626,
  "y": 429
 },
 {
  "id": "ab55a2fc5897b8194ec0",
  "name": "Tinker",
  "region": "6",
  "role": "Townsfolk",
  "x": 599,
  "y": 434
 },
 {
  "id": "7ca126b391e694f47135",
  "name": "Maren Holt",
  "region": "7",
  "role": "Master of the Seventh Circle",
  "x": 630,
  "y": 168
 },
 {
  "id": "2fe56a653d337a6ef92b",
  "name": "Calla Vane",
  "region": "7",
  "role": "Tower keeper",
  "x": 639,
  "y": 139
 },
 {
  "id": "db7b87f7689e7e100b23",
  "name": "Hale Verity",
  "region": "7",
  "role": "Sales factor",
  "x": 627,
  "y": 145
 },
 {
  "id": "87194e0cddac0b86e366",
  "name": "Tavern keeper",
  "region": "7",
  "role": "The Warm Hearth",
  "x": 654,
  "y": 147
 },
 {
  "id": "c84a23ee17ddb15c05be",
  "name": "Clerk of the Trials",
  "region": "7",
  "role": "Marks",
  "x": 632,
  "y": 168
 },
 {
  "id": "b1dd3b46957c9449f3db",
  "name": "Stallkeeper",
  "region": "7",
  "role": "Buys and sells",
  "x": 644,
  "y": 152
 },
 {
  "id": "fcef76035d728de3d1ad",
  "name": "Healer",
  "region": "7",
  "role": "Mends and sells draughts",
  "x": 620,
  "y": 143
 },
 {
  "id": "c254d9be865dc57ddb74",
  "name": "Shopkeeper",
  "region": "7",
  "role": "Buys and sells",
  "x": 644,
  "y": 167
 },
 {
  "id": "06e39a076a177b23c0fe",
  "name": "Banker",
  "region": "7",
  "role": "Your gold and goods, kept safe",
  "x": 627,
  "y": 143
 },
 {
  "id": "c3a318527ae5c9368be1",
  "name": "Croupier",
  "region": "7",
  "role": "Poker",
  "x": 652,
  "y": 158
 },
 {
  "id": "7f1dcecc64e2b39c6ea5",
  "name": "Lady Oriel Vant",
  "region": "7",
  "role": "Candidate",
  "x": 642,
  "y": 152
 },
 {
  "id": "c7ca134c35eace3cea08",
  "name": "Baker",
  "region": "7",
  "role": "Townsfolk",
  "x": 629,
  "y": 150
 },
 {
  "id": "54eb15bc32996f24b7f3",
  "name": "Weaver",
  "region": "7",
  "role": "Townsfolk",
  "x": 650,
  "y": 147
 },
 {
  "id": "2eb2ddbb38302ef00315",
  "name": "Farmer",
  "region": "7",
  "role": "Townsfolk",
  "x": 642,
  "y": 139
 },
 {
  "id": "e8d752d6d21284b340ed",
  "name": "Cooper",
  "region": "7",
  "role": "Townsfolk",
  "x": 632,
  "y": 153
 },
 {
  "id": "8f9c2d6168a16dd0b824",
  "name": "Mason",
  "region": "7",
  "role": "Townsfolk",
  "x": 636,
  "y": 152
 },
 {
  "id": "8c71fa576de65da12a08",
  "name": "Herder",
  "region": "7",
  "role": "Townsfolk",
  "x": 628,
  "y": 151
 },
 {
  "id": "9121d45af9594d5c515a",
  "name": "Tinker",
  "region": "7",
  "role": "Townsfolk",
  "x": 639,
  "y": 156
 },
 {
  "id": "99e14c305adeeb0b9e43",
  "name": "Miller",
  "region": "7",
  "role": "Townsfolk",
  "x": 644,
  "y": 143
 },
 {
  "id": "7620703062fc73346845",
  "name": "Bryn Okoro",
  "region": "8",
  "role": "Master of the Eighth Circle",
  "x": 320,
  "y": 194
 },
 {
  "id": "a70bac0947345249953b",
  "name": "Lune Farrow",
  "region": "8",
  "role": "Scrivener",
  "x": 320,
  "y": 195
 },
 {
  "id": "5230412c6d1741bac685",
  "name": "Petra Voss",
  "region": "8",
  "role": "Archivist",
  "x": 315,
  "y": 146
 },
 {
  "id": "5b586db3c3d1a4877f85",
  "name": "Tavern keeper",
  "region": "8",
  "role": "The Blotted Page",
  "x": 308,
  "y": 216
 },
 {
  "id": "5a9aaa79976e9aa1f7da",
  "name": "Clerk of the Trials",
  "region": "8",
  "role": "Marks",
  "x": 322,
  "y": 194
 },
 {
  "id": "ba469d0ded10167c0e36",
  "name": "Stallkeeper",
  "region": "8",
  "role": "Buys and sells",
  "x": 326,
  "y": 209
 },
 {
  "id": "b46ef8bde271a3e03a86",
  "name": "Healer",
  "region": "8",
  "role": "Mends and sells draughts",
  "x": 306,
  "y": 188
 },
 {
  "id": "d2cef3c84c7491ea4426",
  "name": "Shopkeeper",
  "region": "8",
  "role": "Buys and sells",
  "x": 352,
  "y": 217
 },
 {
  "id": "a32fa7629835fe7bee23",
  "name": "Banker",
  "region": "8",
  "role": "Your gold and goods, kept safe",
  "x": 309,
  "y": 193
 },
 {
  "id": "aea26cc028bd8c425d8f",
  "name": "Croupier",
  "region": "8",
  "role": "Poker",
  "x": 341,
  "y": 193
 },
 {
  "id": "4126dbcaa2a077d11484",
  "name": "Scrivener Hale Quarto",
  "region": "8",
  "role": "Candidate",
  "x": 332,
  "y": 202
 },
 {
  "id": "b1cce68fef37ac4900be",
  "name": "Weaver",
  "region": "8",
  "role": "Townsfolk",
  "x": 321,
  "y": 200
 },
 {
  "id": "789f42f6328ca44f9f19",
  "name": "Farmer",
  "region": "8",
  "role": "Townsfolk",
  "x": 318,
  "y": 190
 },
 {
  "id": "6466b300c59659878404",
  "name": "Cooper",
  "region": "8",
  "role": "Townsfolk",
  "x": 336,
  "y": 185
 },
 {
  "id": "33229e1bbabe1ec2e1e6",
  "name": "Mason",
  "region": "8",
  "role": "Townsfolk",
  "x": 349,
  "y": 205
 },
 {
  "id": "2144b42f0eb53ea8e665",
  "name": "Herder",
  "region": "8",
  "role": "Townsfolk",
  "x": 316,
  "y": 186
 },
 {
  "id": "c2d7318541c28b1eb7c8",
  "name": "Tinker",
  "region": "8",
  "role": "Townsfolk",
  "x": 333,
  "y": 208
 },
 {
  "id": "0db77898ee6ce02bbf89",
  "name": "Miller",
  "region": "8",
  "role": "Townsfolk",
  "x": 346,
  "y": 194
 },
 {
  "id": "a3b37c954485728250b2",
  "name": "Carter",
  "region": "8",
  "role": "Townsfolk",
  "x": 336,
  "y": 202
 },
 {
  "id": "eb4c10c81bfa762ad069",
  "name": "The Council",
  "region": "8",
  "role": "Examiner",
  "x": 336,
  "y": 175
 },
 {
  "id": "930c5c3893b058101aed",
  "name": "Weaponsmith",
  "region": "8",
  "role": "Grand Market",
  "x": 309,
  "y": 217
 },
 {
  "id": "432f5b916a1cb0c058bd",
  "name": "Armourer",
  "region": "8",
  "role": "Grand Market",
  "x": 317,
  "y": 217
 },
 {
  "id": "aad0867471c6fb780406",
  "name": "Fletcher",
  "region": "8",
  "role": "Grand Market",
  "x": 325,
  "y": 217
 },
 {
  "id": "a7208b07cca4a56fb456",
  "name": "Bookseller",
  "region": "8",
  "role": "Grand Market",
  "x": 333,
  "y": 217
 },
 {
  "id": "102b3c3a40c5ab9fbc4b",
  "name": "Apothecary",
  "region": "8",
  "role": "Grand Market",
  "x": 341,
  "y": 217
 },
 {
  "id": "5dd9a45f2e1485ece729",
  "name": "Baker",
  "region": "8",
  "role": "Grand Market",
  "x": 349,
  "y": 217
 },
 {
  "id": "6c352f5c7a4d4e3a51fb",
  "name": "Fishmonger",
  "region": "8",
  "role": "Grand Market",
  "x": 309,
  "y": 226
 },
 {
  "id": "dc21edb784ce84f46329",
  "name": "Clothier",
  "region": "8",
  "role": "Grand Market",
  "x": 317,
  "y": 226
 },
 {
  "id": "8f979fe814cd7ab25700",
  "name": "Carpenter",
  "region": "8",
  "role": "Grand Market",
  "x": 325,
  "y": 226
 },
 {
  "id": "e9acfc0868ad602f648b",
  "name": "Stonemason",
  "region": "8",
  "role": "Grand Market",
  "x": 333,
  "y": 226
 },
 {
  "id": "81b0fd7934da17b18552",
  "name": "Jeweller",
  "region": "8",
  "role": "Grand Market",
  "x": 341,
  "y": 226
 },
 {
  "id": "3fb9cac2ea5c0ce12486",
  "name": "Provisioner",
  "region": "8",
  "role": "Grand Market",
  "x": 349,
  "y": 226
 },
 {
  "id": "9b7ea81e2d0f7411bd11",
  "name": "Market visitor",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 142
 },
 {
  "id": "fe13873335e3d66f7155",
  "name": "City resident",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 142
 },
 {
  "id": "6caf6de8d5b66486af14",
  "name": "Messenger",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 151
 },
 {
  "id": "dd42f8396cd62aec0ae1",
  "name": "Merchant",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 160
 },
 {
  "id": "2b1b9c483df58efa4269",
  "name": "Dockworker",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 169
 },
 {
  "id": "7eb2ac16a764c7e6100f",
  "name": "City watch",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 169
 },
 {
  "id": "5b7e063e35d9d751e3f3",
  "name": "Market visitor",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 178
 },
 {
  "id": "29a5e97c4ed79d1c1e20",
  "name": "City resident",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 178
 },
 {
  "id": "305abb561ed14bbb9386",
  "name": "Messenger",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 178
 },
 {
  "id": "c09835ba0d5b433b2222",
  "name": "Merchant",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 187
 },
 {
  "id": "9a7783350a02e46c0455",
  "name": "Dockworker",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 187
 },
 {
  "id": "d9e80b7018076bad45f6",
  "name": "City watch",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 187
 },
 {
  "id": "6e0abb2bd089fbca023a",
  "name": "Market visitor",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 196
 },
 {
  "id": "19457d90e99a50e9fdb7",
  "name": "City resident",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 196
 },
 {
  "id": "1c3408ae7eb245922ff2",
  "name": "Messenger",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 196
 },
 {
  "id": "dc4e60cc714bba8d104c",
  "name": "Merchant",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 205
 },
 {
  "id": "fad87db9fc7bf7e8fbbe",
  "name": "Dockworker",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 205
 },
 {
  "id": "438ad960c13165b88605",
  "name": "City watch",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 214
 },
 {
  "id": "ca6841e60db38e70a381",
  "name": "Market visitor",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 214
 },
 {
  "id": "bf1a01c9416fa8dfc4c3",
  "name": "City resident",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 214
 },
 {
  "id": "a44e9329d1b4d20f99f3",
  "name": "Messenger",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 223
 },
 {
  "id": "9a3816dff9d1e562d3c1",
  "name": "Merchant",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 223
 },
 {
  "id": "0fb5d366da57524719a6",
  "name": "Dockworker",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 223
 },
 {
  "id": "8ac430985efd230e34cb",
  "name": "City watch",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 232
 },
 {
  "id": "ee11d730412f0ea454cb",
  "name": "Market visitor",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 232
 },
 {
  "id": "7594d3cbf8cba61e430e",
  "name": "City resident",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 232
 },
 {
  "id": "3adfd0440d0d67f2780a",
  "name": "Messenger",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 241
 },
 {
  "id": "62851ade32f988fe4c71",
  "name": "Merchant",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 241
 },
 {
  "id": "12e72001a1ca34bac88b",
  "name": "Dockworker",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 241
 },
 {
  "id": "e5824700c2b120cdd9d2",
  "name": "City watch",
  "region": "8",
  "role": "Aldermoot",
  "x": 300,
  "y": 250
 },
 {
  "id": "46f60e4170f9f5a66670",
  "name": "Market visitor",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 250
 },
 {
  "id": "98bfae8e81b11afbd02c",
  "name": "City resident",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 250
 },
 {
  "id": "3814d512edb05e0decf2",
  "name": "Messenger",
  "region": "8",
  "role": "Aldermoot",
  "x": 360,
  "y": 259
 },
 {
  "id": "4d751dfe4e661f6b2016",
  "name": "Merchant",
  "region": "8",
  "role": "Aldermoot",
  "x": 331,
  "y": 259
 },
 {
  "id": "96ae6e962e412ecc42b8",
  "name": "Porter",
  "region": "1",
  "role": "Harbour crew",
  "x": 291,
  "y": 937
 },
 {
  "id": "79a7d4ef91f246f5f408",
  "name": "Dockworker",
  "region": "1",
  "role": "Harbour crew",
  "x": 284,
  "y": 938
 },
 {
  "id": "f4fceaa5f56e040d5d8e",
  "name": "Ferryman",
  "region": "1",
  "role": "Free crossing",
  "x": 289,
  "y": 973
 },
 {
  "id": "9b28b229d56bdeb041d3",
  "name": "Ferryman",
  "region": "2",
  "role": "Free crossing",
  "x": 537,
  "y": 1022
 },
 {
  "id": "c5818d48b0e3f3cce7f7",
  "name": "Ferryman",
  "region": "2",
  "role": "Free crossing",
  "x": 622,
  "y": 929
 },
 {
  "id": "837d32dda93beceb5cb4",
  "name": "Ferryman",
  "region": "3",
  "role": "Free crossing",
  "x": 614,
  "y": 873
 },
 {
  "id": "0b940374882427e0cbb6",
  "name": "Ferryman",
  "region": "4",
  "role": "Free crossing",
  "x": 204,
  "y": 708
 },
 {
  "id": "6fab7850204d7dafef9d",
  "name": "Ferryman",
  "region": "5",
  "role": "Free crossing",
  "x": 178,
  "y": 608
 },
 {
  "id": "8d62b9782a54e36d101b",
  "name": "Ferryman",
  "region": "5",
  "role": "Free crossing",
  "x": 152,
  "y": 412
 },
 {
  "id": "494f17b8655f099b999b",
  "name": "Ferryman",
  "region": "8",
  "role": "Free crossing",
  "x": 249,
  "y": 296
 },
 {
  "id": "eeed9f4e2c004a3d60f7",
  "name": "Wayfarer",
  "region": "1",
  "role": "Trades on the road",
  "x": 327,
  "y": 854
 },
 {
  "id": "4d0672f806ad881890fd",
  "name": "Wayfarer",
  "region": "4",
  "role": "Trades on the road",
  "x": 333,
  "y": 777
 },
 {
  "id": "bc51a6f2e8dea566a7c9",
  "name": "Wayfarer",
  "region": "1",
  "role": "Trades on the road",
  "x": 404,
  "y": 912
 },
 {
  "id": "0e4cdc60406f56e15ddc",
  "name": "Wayfarer",
  "region": "3",
  "role": "Trades on the road",
  "x": 498,
  "y": 779
 },
 {
  "id": "b771d0b5fd84e11333da",
  "name": "Wayfarer",
  "region": "3",
  "role": "Trades on the road",
  "x": 588,
  "y": 657
 },
 {
  "id": "cdea4276edce84f9c041",
  "name": "Wayfarer",
  "region": "6",
  "role": "Trades on the road",
  "x": 608,
  "y": 543
 },
 {
  "id": "75ce1fbaed00c198eb60",
  "name": "Wayfarer",
  "region": "4",
  "role": "Trades on the road",
  "x": 335,
  "y": 536
 },
 {
  "id": "b8cf313d5408c359b73d",
  "name": "Wayfarer",
  "region": "8",
  "role": "Trades on the road",
  "x": 335,
  "y": 370
 },
 {
  "id": "619195d09b510b4f153f",
  "name": "Wayfarer",
  "region": "7",
  "role": "Trades on the road",
  "x": 662,
  "y": 257
 },
 {
  "id": "2b1112554b2f49113426",
  "name": "Carter",
  "region": "6",
  "role": "On the road",
  "x": 604,
  "y": 538
 },
 {
  "id": "5839f1cc0e972be7469d",
  "name": "Pilgrim",
  "region": "3",
  "role": "On the road",
  "x": 577,
  "y": 854
 },
 {
  "id": "34eb33b390a11d33c05c",
  "name": "Peddler",
  "region": "1",
  "role": "On the road",
  "x": 329,
  "y": 876
 },
 {
  "id": "00ea666d9332c6573088",
  "name": "Courier",
  "region": "6",
  "role": "On the road",
  "x": 644,
  "y": 359
 },
 {
  "id": "1f77242e21d72fcae4bb",
  "name": "Drover",
  "region": "3",
  "role": "On the road",
  "x": 605,
  "y": 659
 },
 {
  "id": "8aa66d7012a7d5c8afea",
  "name": "Tinker",
  "region": "8",
  "role": "On the road",
  "x": 412,
  "y": 223
 },
 {
  "id": "f1b03ddf0ab8c76c9df8",
  "name": "Carter",
  "region": "4",
  "role": "On the road",
  "x": 331,
  "y": 535
 },
 {
  "id": "05a84e73dc94c0692e89",
  "name": "Pilgrim",
  "region": "4",
  "role": "On the road",
  "x": 380,
  "y": 740
 },
 {
  "id": "40f7757fbc473d6d7ba8",
  "name": "Peddler",
  "region": "3",
  "role": "On the road",
  "x": 500,
  "y": 776
 },
 {
  "id": "23dcff761c74770ebb1e",
  "name": "Courier",
  "region": "5",
  "role": "On the road",
  "x": 153,
  "y": 437
 },
 {
  "id": "b4610f51f9cd7ae0cc68",
  "name": "Drover",
  "region": "1",
  "role": "On the road",
  "x": 328,
  "y": 827
 },
 {
  "id": "c936bfa48027295cff7c",
  "name": "Tinker",
  "region": "6",
  "role": "On the road",
  "x": 644,
  "y": 385
 },
 {
  "id": "e38dc4bad5df5b595b1e",
  "name": "Carter",
  "region": "3",
  "role": "On the road",
  "x": 604,
  "y": 725
 },
 {
  "id": "facbd301ba5267f9d624",
  "name": "Pilgrim",
  "region": "7",
  "role": "On the road",
  "x": 515,
  "y": 200
 },
 {
  "id": "fd2ea0cc443a7397ee81",
  "name": "Peddler",
  "region": "3",
  "role": "On the road",
  "x": 541,
  "y": 797
 },
 {
  "id": "79cdc02ceb49597913f0",
  "name": "Courier",
  "region": "4",
  "role": "On the road",
  "x": 331,
  "y": 604
 },
 {
  "id": "81f4a1f9a69c3620f92f",
  "name": "Drover",
  "region": "6",
  "role": "On the road",
  "x": 643,
  "y": 330
 },
 {
  "id": "0ddfa08642880e396b6c",
  "name": "Tinker",
  "region": "8",
  "role": "On the road",
  "x": 331,
  "y": 401
 },
 {
  "id": "d3fd4cad0ef3496e1891",
  "name": "Carter",
  "region": "4",
  "role": "On the road",
  "x": 372,
  "y": 645
 },
 {
  "id": "a99e86b7f1e2266e7c72",
  "name": "Pilgrim",
  "region": "6",
  "role": "On the road",
  "x": 586,
  "y": 596
 },
 {
  "id": "6daa78bc62b7e5a5c23d",
  "name": "Peddler",
  "region": "4",
  "role": "On the road",
  "x": 331,
  "y": 629
 },
 {
  "id": "00be6e07f24cc64a18ac",
  "name": "Courier",
  "region": "3",
  "role": "On the road",
  "x": 576,
  "y": 857
 },
 {
  "id": "2e75d9f2a4f0d38b4dad",
  "name": "Drover",
  "region": "6",
  "role": "On the road",
  "x": 605,
  "y": 591
 },
 {
  "id": "5f6541c240bae35c2d64",
  "name": "Tinker",
  "region": "4",
  "role": "On the road",
  "x": 328,
  "y": 773
 },
 {
  "id": "8aea03487fc8f0c4a545",
  "name": "Carter",
  "region": "4",
  "role": "On the road",
  "x": 330,
  "y": 495
 },
 {
  "id": "b64a62bd33ed19df2396",
  "name": "Pilgrim",
  "region": "3",
  "role": "On the road",
  "x": 577,
  "y": 864
 },
 {
  "id": "04bfd9027f4e40c8fdce",
  "name": "Peddler",
  "region": "4",
  "role": "On the road",
  "x": 330,
  "y": 613
 },
 {
  "id": "9183c2367597f41a6718",
  "name": "Courier",
  "region": "8",
  "role": "On the road",
  "x": 475,
  "y": 200
 },
 {
  "id": "6566633e40da30a58f9e",
  "name": "Drover",
  "region": "5",
  "role": "On the road",
  "x": 152,
  "y": 509
 },
 {
  "id": "4e75458e623f8c0fb6a4",
  "name": "Tinker",
  "region": "8",
  "role": "On the road",
  "x": 411,
  "y": 348
 },
 {
  "id": "524a35fb75b97936521a",
  "name": "Carter",
  "region": "3",
  "role": "On the road",
  "x": 587,
  "y": 669
 },
 {
  "id": "6f66e6dcfb3eb4b4e1cb",
  "name": "Pilgrim",
  "region": "3",
  "role": "On the road",
  "x": 506,
  "y": 909
 },
 {
  "id": "bffda39f2de2698796f9",
  "name": "Peddler",
  "region": "7",
  "role": "On the road",
  "x": 521,
  "y": 200
 },
 {
  "id": "9561ff1712e5633709e4",
  "name": "Courier",
  "region": "3",
  "role": "On the road",
  "x": 573,
  "y": 677
 },
 {
  "id": "3a090c13d7be3ba18156",
  "name": "Drover",
  "region": "1",
  "role": "On the road",
  "x": 470,
  "y": 909
 },
 {
  "id": "cfadc6e4a5e7a53c6a4a",
  "name": "Tinker",
  "region": "6",
  "role": "On the road",
  "x": 554,
  "y": 420
 },
 {
  "id": "efe4add385837d7b8f0d",
  "name": "Carter",
  "region": "3",
  "role": "On the road",
  "x": 516,
  "y": 884
 },
 {
  "id": "096694f7f43e4ac444fe",
  "name": "Pilgrim",
  "region": "6",
  "role": "On the road",
  "x": 605,
  "y": 596
 },
 {
  "id": "45b3b08b00e005069244",
  "name": "Peddler",
  "region": "4",
  "role": "On the road",
  "x": 330,
  "y": 543
 },
 {
  "id": "1e46ec79c60d71307481",
  "name": "Courier",
  "region": "3",
  "role": "On the road",
  "x": 612,
  "y": 770
 },
 {
  "id": "4977f0aba04e75c681fc",
  "name": "Drover",
  "region": "6",
  "role": "On the road",
  "x": 431,
  "y": 420
 },
 {
  "id": "1949b5e21b5db3a06b80",
  "name": "Tinker",
  "region": "3",
  "role": "On the road",
  "x": 542,
  "y": 799
 },
 {
  "id": "1570d5bf5f75f0de3a75",
  "name": "Carter",
  "region": "6",
  "role": "On the road",
  "x": 644,
  "y": 378
 },
 {
  "id": "c3c263dc8b3a1976e559",
  "name": "Pilgrim",
  "region": "5",
  "role": "On the road",
  "x": 152,
  "y": 455
 },
 {
  "id": "e5c32e9913931f0c3232",
  "name": "Mabb the Fisher",
  "region": "1",
  "role": "Fisher",
  "x": 333,
  "y": 988
 },
 {
  "id": "017aeae245df166b3d05",
  "name": "Oswin the Beekeeper",
  "region": "1",
  "role": "Beekeeper",
  "x": 384,
  "y": 970
 },
 {
  "id": "5e198cd8d0db10a78b20",
  "name": "Petra the Farmer",
  "region": "1",
  "role": "Farmer",
  "x": 355,
  "y": 1012
 },
 {
  "id": "082e03508a17770884cb",
  "name": "Garrick the Hunter",
  "region": "1",
  "role": "Hunter",
  "x": 296,
  "y": 897
 },
 {
  "id": "6a711b4b5199a9631e58",
  "name": "Linnet the Woodcutter",
  "region": "1",
  "role": "Woodcutter",
  "x": 368,
  "y": 889
 },
 {
  "id": "a82717f8d3662f054b35",
  "name": "Dunstan the Shepherd",
  "region": "1",
  "role": "Shepherd",
  "x": 424,
  "y": 950
 },
 {
  "id": "0f055f88bd4df5b00e64",
  "name": "Ysolde the Hermit",
  "region": "1",
  "role": "Hermit",
  "x": 342,
  "y": 900
 },
 {
  "id": "27c8c23033588e54074f",
  "name": "Silas the Minstrel",
  "region": "1",
  "role": "Minstrel",
  "x": 420,
  "y": 979
 },
 {
  "id": "cbe7a4d3094b6296fb21",
  "name": "Posy the Pilgrim",
  "region": "1",
  "role": "Pilgrim",
  "x": 256,
  "y": 881
 },
 {
  "id": "8c265c6886229f621551",
  "name": "Godwin the Forager",
  "region": "1",
  "role": "Forager",
  "x": 435,
  "y": 975
 },
 {
  "id": "2714924fcbe80e2df5e8",
  "name": "Elspeth the Tinker",
  "region": "1",
  "role": "Tinker",
  "x": 422,
  "y": 935
 },
 {
  "id": "b180f52b26744f236b1e",
  "name": "Hamo the Minstrel",
  "region": "1",
  "role": "Minstrel",
  "x": 425,
  "y": 930
 },
 {
  "id": "8e0a420810af3b59830a",
  "name": "Juniper the Pilgrim",
  "region": "1",
  "role": "Pilgrim",
  "x": 386,
  "y": 1011
 },
 {
  "id": "88d3eebafbc06131b7fc",
  "name": "Lambert the Forager",
  "region": "1",
  "role": "Forager",
  "x": 322,
  "y": 898
 },
 {
  "id": "c7a6e06bfe6de729c3d1",
  "name": "Oswin the Herbalist",
  "region": "2",
  "role": "Herbalist",
  "x": 642,
  "y": 1057
 },
 {
  "id": "5e94236cc711119486a8",
  "name": "Petra the Trapper",
  "region": "2",
  "role": "Trapper",
  "x": 715,
  "y": 1048
 },
 {
  "id": "5d18004c0ba60fc3e030",
  "name": "Garrick the Fisher",
  "region": "2",
  "role": "Fisher",
  "x": 614,
  "y": 980
 },
 {
  "id": "efbb1a9d428fa200ea2c",
  "name": "Linnet the Beekeeper",
  "region": "2",
  "role": "Beekeeper",
  "x": 707,
  "y": 1021
 },
 {
  "id": "77e64fc4f8f0ecb4b729",
  "name": "Dunstan the Farmer",
  "region": "2",
  "role": "Farmer",
  "x": 676,
  "y": 1031
 },
 {
  "id": "3ecc26bb2e7af85475c7",
  "name": "Ysolde the Hunter",
  "region": "2",
  "role": "Hunter",
  "x": 571,
  "y": 1028
 },
 {
  "id": "be81615ab114dc6e0cfb",
  "name": "Corwin the Woodcutter",
  "region": "2",
  "role": "Woodcutter",
  "x": 583,
  "y": 1066
 },
 {
  "id": "0e8cd97fcfff72efa11f",
  "name": "Posy the Pilgrim",
  "region": "2",
  "role": "Pilgrim",
  "x": 607,
  "y": 1008
 },
 {
  "id": "2091c606df22b014f562",
  "name": "Godwin the Forager",
  "region": "2",
  "role": "Forager",
  "x": 633,
  "y": 1058
 },
 {
  "id": "52f8860730a1ab2a3f12",
  "name": "Elspeth the Tinker",
  "region": "2",
  "role": "Tinker",
  "x": 611,
  "y": 1045
 },
 {
  "id": "2db3a710c676e52b5a33",
  "name": "Hamo the Minstrel",
  "region": "2",
  "role": "Minstrel",
  "x": 655,
  "y": 1074
 },
 {
  "id": "c298c93c4aa378c947c7",
  "name": "Juniper the Pilgrim",
  "region": "2",
  "role": "Pilgrim",
  "x": 626,
  "y": 949
 },
 {
  "id": "7f78af2369b5a89579a9",
  "name": "Lambert the Forager",
  "region": "2",
  "role": "Forager",
  "x": 620,
  "y": 1042
 },
 {
  "id": "7f6b2a687a7cd4d73657",
  "name": "Nettie the Tinker",
  "region": "2",
  "role": "Tinker",
  "x": 582,
  "y": 1062
 },
 {
  "id": "b709392399544e2f0ca3",
  "name": "Petra the Miner",
  "region": "3",
  "role": "Miner",
  "x": 640,
  "y": 777
 },
 {
  "id": "defcae246ef317437002",
  "name": "Garrick the Miller",
  "region": "3",
  "role": "Miller",
  "x": 545,
  "y": 684
 },
 {
  "id": "e21acb7a6c3eda9c874d",
  "name": "Linnet the Herbalist",
  "region": "3",
  "role": "Herbalist",
  "x": 500,
  "y": 722
 },
 {
  "id": "81b2435477ff0cb708b1",
  "name": "Dunstan the Trapper",
  "region": "3",
  "role": "Trapper",
  "x": 590,
  "y": 853
 },
 {
  "id": "ae1cc48ef4e4bb6e2030",
  "name": "Ysolde the Fisher",
  "region": "3",
  "role": "Fisher",
  "x": 474,
  "y": 790
 },
 {
  "id": "e84087e6b4cdff31db93",
  "name": "Corwin the Beekeeper",
  "region": "3",
  "role": "Beekeeper",
  "x": 496,
  "y": 694
 },
 {
  "id": "786292b49ea8c33baaf5",
  "name": "Bryony the Farmer",
  "region": "3",
  "role": "Farmer",
  "x": 557,
  "y": 719
 },
 {
  "id": "c90b39aed793cbb84b8c",
  "name": "Godwin the Forager",
  "region": "3",
  "role": "Forager",
  "x": 530,
  "y": 770
 },
 {
  "id": "3af617dd6f78b086f244",
  "name": "Elspeth the Tinker",
  "region": "3",
  "role": "Tinker",
  "x": 579,
  "y": 728
 },
 {
  "id": "211ca2f0959b364266e3",
  "name": "Hamo the Minstrel",
  "region": "3",
  "role": "Minstrel",
  "x": 492,
  "y": 792
 },
 {
  "id": "33d1d29700b3733742ba",
  "name": "Juniper the Pilgrim",
  "region": "3",
  "role": "Pilgrim",
  "x": 609,
  "y": 735
 },
 {
  "id": "f4b6a405d52c70404a55",
  "name": "Lambert the Forager",
  "region": "3",
  "role": "Forager",
  "x": 518,
  "y": 675
 },
 {
  "id": "a47a92be0055c92c83be",
  "name": "Nettie the Tinker",
  "region": "3",
  "role": "Tinker",
  "x": 533,
  "y": 766
 },
 {
  "id": "b2180ae4753053ec19a6",
  "name": "Osric the Minstrel",
  "region": "3",
  "role": "Minstrel",
  "x": 573,
  "y": 807
 },
 {
  "id": "3b5d7010518e0acfe5e1",
  "name": "Garrick the Shepherd",
  "region": "4",
  "role": "Shepherd",
  "x": 257,
  "y": 661
 },
 {
  "id": "27bb4b2af043fbfd4f66",
  "name": "Linnet the Hermit",
  "region": "4",
  "role": "Hermit",
  "x": 358,
  "y": 661
 },
 {
  "id": "ba8c08b2526c29f02135",
  "name": "Dunstan the Miner",
  "region": "4",
  "role": "Miner",
  "x": 366,
  "y": 738
 },
 {
  "id": "57935f0d91454f4544ff",
  "name": "Ysolde the Miller",
  "region": "4",
  "role": "Miller",
  "x": 400,
  "y": 636
 },
 {
  "id": "b998212d8d12eb52dd38",
  "name": "Corwin the Herbalist",
  "region": "4",
  "role": "Herbalist",
  "x": 310,
  "y": 606
 },
 {
  "id": "f6c0715e45f815cc0795",
  "name": "Bryony the Trapper",
  "region": "4",
  "role": "Trapper",
  "x": 400,
  "y": 752
 },
 {
  "id": "8b8bd5fc682c4a2befa2",
  "name": "Wat the Fisher",
  "region": "4",
  "role": "Fisher",
  "x": 243,
  "y": 743
 },
 {
  "id": "9e7f38e039f457f808bd",
  "name": "Elspeth the Tinker",
  "region": "4",
  "role": "Tinker",
  "x": 304,
  "y": 740
 },
 {
  "id": "264bf3f05f17e5ded861",
  "name": "Hamo the Minstrel",
  "region": "4",
  "role": "Minstrel",
  "x": 301,
  "y": 711
 },
 {
  "id": "038a1d150a86f53ef636",
  "name": "Juniper the Pilgrim",
  "region": "4",
  "role": "Pilgrim",
  "x": 395,
  "y": 801
 },
 {
  "id": "91bc604d8b1c44e9d664",
  "name": "Lambert the Forager",
  "region": "4",
  "role": "Forager",
  "x": 343,
  "y": 785
 },
 {
  "id": "236bb0f156911ad41399",
  "name": "Nettie the Tinker",
  "region": "4",
  "role": "Tinker",
  "x": 416,
  "y": 683
 },
 {
  "id": "310643d3ff2d3903982b",
  "name": "Osric the Minstrel",
  "region": "4",
  "role": "Minstrel",
  "x": 371,
  "y": 792
 },
 {
  "id": "039afbcc31682ba66dac",
  "name": "Primrose the Pilgrim",
  "region": "4",
  "role": "Pilgrim",
  "x": 288,
  "y": 666
 },
 {
  "id": "a8bf23ca37d09e9b21b0",
  "name": "Linnet the Hunter",
  "region": "5",
  "role": "Hunter",
  "x": 78,
  "y": 454
 },
 {
  "id": "39c5a4fc92dd362a6a43",
  "name": "Dunstan the Woodcutter",
  "region": "5",
  "role": "Woodcutter",
  "x": 61,
  "y": 529
 },
 {
  "id": "7ec79376005f9e9256c5",
  "name": "Ysolde the Shepherd",
  "region": "5",
  "role": "Shepherd",
  "x": 166,
  "y": 520
 },
 {
  "id": "7b70c6279481d45a20f7",
  "name": "Corwin the Hermit",
  "region": "5",
  "role": "Hermit",
  "x": 106,
  "y": 481
 },
 {
  "id": "52fa191ffbd0e98b0d0f",
  "name": "Bryony the Miner",
  "region": "5",
  "role": "Miner",
  "x": 115,
  "y": 597
 },
 {
  "id": "8af43ec68da81a83447e",
  "name": "Wat the Miller",
  "region": "5",
  "role": "Miller",
  "x": 36,
  "y": 556
 },
 {
  "id": "fd66ba11a24eb18aee95",
  "name": "Marigold the Herbalist",
  "region": "5",
  "role": "Herbalist",
  "x": 119,
  "y": 417
 },
 {
  "id": "133ad55f67b912c3a618",
  "name": "Hamo the Minstrel",
  "region": "5",
  "role": "Minstrel",
  "x": 51,
  "y": 543
 },
 {
  "id": "f8dae31658ccd1addba5",
  "name": "Juniper the Pilgrim",
  "region": "5",
  "role": "Pilgrim",
  "x": 39,
  "y": 575
 },
 {
  "id": "2f82157483e80f2d3991",
  "name": "Lambert the Forager",
  "region": "5",
  "role": "Forager",
  "x": 139,
  "y": 428
 },
 {
  "id": "7fe885ec9e6c3cc70987",
  "name": "Nettie the Tinker",
  "region": "5",
  "role": "Tinker",
  "x": 137,
  "y": 479
 },
 {
  "id": "53894b3e85fc72a5bea0",
  "name": "Osric the Minstrel",
  "region": "5",
  "role": "Minstrel",
  "x": 61,
  "y": 546
 },
 {
  "id": "2062151432846e817d6f",
  "name": "Primrose the Pilgrim",
  "region": "5",
  "role": "Pilgrim",
  "x": 78,
  "y": 555
 },
 {
  "id": "141f68f44f5217b77b47",
  "name": "Quill the Forager",
  "region": "5",
  "role": "Forager",
  "x": 102,
  "y": 621
 },
 {
  "id": "e2984d8cdae5f1f701ca",
  "name": "Dunstan the Beekeeper",
  "region": "6",
  "role": "Beekeeper",
  "x": 624,
  "y": 495
 },
 {
  "id": "f73d89ccd28512c29d98",
  "name": "Ysolde the Farmer",
  "region": "6",
  "role": "Farmer",
  "x": 520,
  "y": 519
 },
 {
  "id": "407fcc03ee10ab70b7ae",
  "name": "Corwin the Hunter",
  "region": "6",
  "role": "Hunter",
  "x": 545,
  "y": 394
 },
 {
  "id": "e88982e68c9a88091dc9",
  "name": "Bryony the Woodcutter",
  "region": "6",
  "role": "Woodcutter",
  "x": 550,
  "y": 500
 },
 {
  "id": "72529e8699c6daee8442",
  "name": "Wat the Shepherd",
  "region": "6",
  "role": "Shepherd",
  "x": 706,
  "y": 355
 },
 {
  "id": "716d95086b74a8071342",
  "name": "Marigold the Hermit",
  "region": "6",
  "role": "Hermit",
  "x": 660,
  "y": 473
 },
 {
  "id": "42669ec7fbc6f77af31c",
  "name": "Tobias the Miner",
  "region": "6",
  "role": "Miner",
  "x": 595,
  "y": 314
 },
 {
  "id": "3483441601ab2d4a2cc5",
  "name": "Juniper the Pilgrim",
  "region": "6",
  "role": "Pilgrim",
  "x": 615,
  "y": 317
 },
 {
  "id": "c293eafb3dc911cb5d6e",
  "name": "Lambert the Forager",
  "region": "6",
  "role": "Forager",
  "x": 691,
  "y": 358
 },
 {
  "id": "480d5c38658559ae36d0",
  "name": "Nettie the Tinker",
  "region": "6",
  "role": "Tinker",
  "x": 592,
  "y": 477
 },
 {
  "id": "92487d5e2c64ef5686ac",
  "name": "Osric the Minstrel",
  "region": "6",
  "role": "Minstrel",
  "x": 655,
  "y": 485
 },
 {
  "id": "3c59ea1c2c3b6d34baf3",
  "name": "Primrose the Pilgrim",
  "region": "6",
  "role": "Pilgrim",
  "x": 715,
  "y": 392
 },
 {
  "id": "4030cee9896a69b06cda",
  "name": "Quill the Forager",
  "region": "6",
  "role": "Forager",
  "x": 578,
  "y": 437
 },
 {
  "id": "a136d25ce28001c37862",
  "name": "Tamsin the Tinker",
  "region": "6",
  "role": "Tinker",
  "x": 659,
  "y": 388
 },
 {
  "id": "edd5bdd9f53b66fdfff2",
  "name": "Ysolde the Trapper",
  "region": "7",
  "role": "Trapper",
  "x": 678,
  "y": 158
 },
 {
  "id": "3e72736f261aee318ba5",
  "name": "Corwin the Fisher",
  "region": "7",
  "role": "Fisher",
  "x": 543,
  "y": 93
 },
 {
  "id": "f9042d1658478c7ccb5c",
  "name": "Bryony the Beekeeper",
  "region": "7",
  "role": "Beekeeper",
  "x": 595,
  "y": 178
 },
 {
  "id": "4b9f246243f5d110d16d",
  "name": "Wat the Farmer",
  "region": "7",
  "role": "Farmer",
  "x": 528,
  "y": 186
 },
 {
  "id": "48e871a495500083d352",
  "name": "Marigold the Hunter",
  "region": "7",
  "role": "Hunter",
  "x": 635,
  "y": 106
 },
 {
  "id": "000a492a4c2862e0890c",
  "name": "Tobias the Woodcutter",
  "region": "7",
  "role": "Woodcutter",
  "x": 565,
  "y": 187
 },
 {
  "id": "10ff283da6781445b6db",
  "name": "Hazel the Shepherd",
  "region": "7",
  "role": "Shepherd",
  "x": 556,
  "y": 230
 },
 {
  "id": "51cf9725b840a186a1c2",
  "name": "Lambert the Forager",
  "region": "7",
  "role": "Forager",
  "x": 596,
  "y": 259
 },
 {
  "id": "6fe854c45b5dac931ce7",
  "name": "Nettie the Tinker",
  "region": "7",
  "role": "Tinker",
  "x": 701,
  "y": 163
 },
 {
  "id": "604f907e0495cdad0f11",
  "name": "Osric the Minstrel",
  "region": "7",
  "role": "Minstrel",
  "x": 695,
  "y": 148
 },
 {
  "id": "2f3342b0cdf7cd83228e",
  "name": "Primrose the Pilgrim",
  "region": "7",
  "role": "Pilgrim",
  "x": 650,
  "y": 241
 },
 {
  "id": "5044223ee6c2372b6554",
  "name": "Quill the Forager",
  "region": "7",
  "role": "Forager",
  "x": 656,
  "y": 104
 },
 {
  "id": "7506589b56690d0510d4",
  "name": "Tamsin the Tinker",
  "region": "7",
  "role": "Tinker",
  "x": 663,
  "y": 98
 },
 {
  "id": "e8ac9aee1f64434d0ba7",
  "name": "Hobb the Minstrel",
  "region": "7",
  "role": "Minstrel",
  "x": 684,
  "y": 146
 },
 {
  "id": "a1f4436be35e0a3e46d1",
  "name": "Corwin the Miller",
  "region": "8",
  "role": "Miller",
  "x": 315,
  "y": 90
 },
 {
  "id": "7f615f1cc59e0db70757",
  "name": "Bryony the Herbalist",
  "region": "8",
  "role": "Herbalist",
  "x": 268,
  "y": 276
 },
 {
  "id": "e205c2122cc7611bc3b6",
  "name": "Wat the Trapper",
  "region": "8",
  "role": "Trapper",
  "x": 461,
  "y": 208
 },
 {
  "id": "471c812527e5b5a65857",
  "name": "Marigold the Fisher",
  "region": "8",
  "role": "Fisher",
  "x": 260,
  "y": 120
 },
 {
  "id": "973be7deee70b20d35f2",
  "name": "Tobias the Beekeeper",
  "region": "8",
  "role": "Beekeeper",
  "x": 291,
  "y": 111
 },
 {
  "id": "b8cdf21868453783c122",
  "name": "Hazel the Farmer",
  "region": "8",
  "role": "Farmer",
  "x": 345,
  "y": 117
 },
 {
  "id": "075256d0d2d2bd85e399",
  "name": "Ned the Hunter",
  "region": "8",
  "role": "Hunter",
  "x": 369,
  "y": 295
 },
 {
  "id": "350add0c3a1b0ac1a28e",
  "name": "Nettie the Tinker",
  "region": "8",
  "role": "Tinker",
  "x": 446,
  "y": 191
 },
 {
  "id": "59b890b74767be36694b",
  "name": "Osric the Minstrel",
  "region": "8",
  "role": "Minstrel",
  "x": 378,
  "y": 98
 },
 {
  "id": "80ec505b00b133cf4b18",
  "name": "Primrose the Pilgrim",
  "region": "8",
  "role": "Pilgrim",
  "x": 437,
  "y": 176
 },
 {
  "id": "767a4812be59c897758e",
  "name": "Quill the Forager",
  "region": "8",
  "role": "Forager",
  "x": 340,
  "y": 86
 },
 {
  "id": "1ca93f230e3158437ecc",
  "name": "Tamsin the Tinker",
  "region": "8",
  "role": "Tinker",
  "x": 437,
  "y": 206
 },
 {
  "id": "472e768a362902c95fc8",
  "name": "Hobb the Minstrel",
  "region": "8",
  "role": "Minstrel",
  "x": 273,
  "y": 98
 },
 {
  "id": "200fc7caf6418572e0f1",
  "name": "Tansy the Pilgrim",
  "region": "8",
  "role": "Pilgrim",
  "x": 286,
  "y": 98
 },
 {
  "id": "8a7fe880a2861eb5b581",
  "name": "Cartographer",
  "region": "1",
  "role": "Tallyport Map Room",
  "x": 327,
  "y": 916
 },
 {
  "id": "e54a576524839b2818db",
  "name": "Cartographer",
  "region": "2",
  "role": "Brackwater Map Room",
  "x": 659,
  "y": 997
 },
 {
  "id": "f3095ba1b0a64c64b4f1",
  "name": "Cartographer",
  "region": "3",
  "role": "Haverly Map Room",
  "x": 570,
  "y": 742
 },
 {
  "id": "a1664908a99eb85f61ff",
  "name": "Cartographer",
  "region": "4",
  "role": "Four Fords Map Room",
  "x": 350,
  "y": 677
 },
 {
  "id": "e3c974890af17913b773",
  "name": "Cartographer",
  "region": "5",
  "role": "Cinderwick Map Room",
  "x": 105,
  "y": 503
 },
 {
  "id": "7774f0691d3a432e1f53",
  "name": "Cartographer",
  "region": "6",
  "role": "Kell Map Room",
  "x": 615,
  "y": 452
 },
 {
  "id": "2c081d97745864202c0f",
  "name": "Cartographer",
  "region": "7",
  "role": "Highwatch Map Room",
  "x": 631,
  "y": 134
 },
 {
  "id": "0e32604ac91c51a860ee",
  "name": "Cartographer",
  "region": "8",
  "role": "Aldermoot Map Room",
  "x": 367,
  "y": 207
 },
 {
  "id": "c8f1ea22085a082f5a41",
  "name": "Harbour clerk",
  "region": "1",
  "role": "Harbour Exchange",
  "x": 302,
  "y": 938
 },
 {
  "id": "e3201fb52de55f178599",
  "name": "Guest",
  "region": "1",
  "role": "Waiting for supper",
  "x": 325,
  "y": 953
 },
 {
  "id": "bf58db305de82eb03fac",
  "name": "Depositor",
  "region": "1",
  "role": "Counting a deposit",
  "x": 300,
  "y": 925
 },
 {
  "id": "5748c75466bff2adadd2",
  "name": "Shop assistant",
  "region": "1",
  "role": "Sorting the stock",
  "x": 345,
  "y": 918
 },
 {
  "id": "b4e7fe5160fdf286226c",
  "name": "Patient",
  "region": "1",
  "role": "Waiting for the healer",
  "x": 303,
  "y": 914
 },
 {
  "id": "a360c3faa867b44f5bfd",
  "name": "Company clerk",
  "region": "1",
  "role": "Checking the rolls",
  "x": 316,
  "y": 925
 },
 {
  "id": "3948ed638540f7dd76c9",
  "name": "Apprentice",
  "region": "1",
  "role": "Sorting tools",
  "x": 338,
  "y": 939
 },
 {
  "id": "32925efa80f251b2e81b",
  "name": "Pupil",
  "region": "1",
  "role": "Waiting to practise",
  "x": 334,
  "y": 924
 },
 {
  "id": "2319ad2a6057dc98923f",
  "name": "Hall assistant",
  "region": "1",
  "role": "Sorting the hall’s deliveries",
  "x": 309,
  "y": 941
 },
 {
  "id": "e8f37c731dcbbf7f8b9d",
  "name": "Card room patron",
  "region": "1",
  "role": "Playing Poker",
  "x": 316,
  "y": 939
 },
 {
  "id": "37c7908f6a07fc319f6b",
  "name": "Card room patron",
  "region": "1",
  "role": "Playing Poker",
  "x": 320,
  "y": 938
 },
 {
  "id": "ebe5e0c012575ba8d465",
  "name": "Blackjack dealer",
  "region": "1",
  "role": "Blackjack",
  "x": 326,
  "y": 940
 },
 {
  "id": "bb2c94fd55ab0350a974",
  "name": "Card room patron",
  "region": "1",
  "role": "Playing Blackjack",
  "x": 323,
  "y": 938
 },
 {
  "id": "c72b6c6275c1f169b538",
  "name": "Card room patron",
  "region": "1",
  "role": "Playing Blackjack",
  "x": 327,
  "y": 939
 },
 {
  "id": "06466987b718e94c3631",
  "name": "Wheel dealer",
  "region": "1",
  "role": "Wheel",
  "x": 321,
  "y": 940
 },
 {
  "id": "56c7831e2a6c15cd3404",
  "name": "Card room patron",
  "region": "1",
  "role": "Watching the wheel",
  "x": 322,
  "y": 939
 },
 {
  "id": "a205031c271b50d109a3",
  "name": "Stable keeper",
  "region": "1",
  "role": "Sells horses",
  "x": 322,
  "y": 906
 },
 {
  "id": "68afeb067c5e5dfa6e43",
  "name": "Reedworker",
  "region": "2",
  "role": "Reedworkers’ Hall",
  "x": 626,
  "y": 1003
 },
 {
  "id": "680ae36ede527c117b5d",
  "name": "Guest",
  "region": "2",
  "role": "Waiting for supper",
  "x": 605,
  "y": 1018
 },
 {
  "id": "2e660eefa604f06a74de",
  "name": "Depositor",
  "region": "2",
  "role": "Counting a deposit",
  "x": 613,
  "y": 1013
 },
 {
  "id": "d3a0abfb45f1d952c0ec",
  "name": "Shop assistant",
  "region": "2",
  "role": "Sorting the stock",
  "x": 646,
  "y": 1027
 },
 {
  "id": "5783e0bb54b3b94ed81b",
  "name": "Patient",
  "region": "2",
  "role": "Waiting for the healer",
  "x": 622,
  "y": 1031
 },
 {
  "id": "3b541f4aa3180677d673",
  "name": "Company clerk",
  "region": "2",
  "role": "Checking the rolls",
  "x": 635,
  "y": 1031
 },
 {
  "id": "6bb96f941950bb6511b8",
  "name": "Apprentice",
  "region": "2",
  "role": "Sorting tools",
  "x": 618,
  "y": 1031
 },
 {
  "id": "412cab078da566ee5c7a",
  "name": "Pupil",
  "region": "2",
  "role": "Waiting to practise",
  "x": 654,
  "y": 1011
 },
 {
  "id": "e0d921f2d442309c66f8",
  "name": "Hall assistant",
  "region": "2",
  "role": "Sorting the hall’s deliveries",
  "x": 633,
  "y": 1004
 },
 {
  "id": "eac94b85caa039ad94e1",
  "name": "Card room patron",
  "region": "2",
  "role": "Playing Poker",
  "x": 639,
  "y": 1009
 },
 {
  "id": "f1d79621f24b57e4f219",
  "name": "Card room patron",
  "region": "2",
  "role": "Playing Poker",
  "x": 643,
  "y": 1008
 },
 {
  "id": "5f92da4dac71ecd7ea87",
  "name": "Blackjack dealer",
  "region": "2",
  "role": "Blackjack",
  "x": 649,
  "y": 1010
 },
 {
  "id": "3193221176ba283d4c34",
  "name": "Card room patron",
  "region": "2",
  "role": "Playing Blackjack",
  "x": 646,
  "y": 1008
 },
 {
  "id": "0afa68e22f4c117f0859",
  "name": "Card room patron",
  "region": "2",
  "role": "Playing Blackjack",
  "x": 650,
  "y": 1009
 },
 {
  "id": "6a8702f39da022276046",
  "name": "Wheel dealer",
  "region": "2",
  "role": "Wheel",
  "x": 644,
  "y": 1010
 },
 {
  "id": "17b70e34cd79d60c337b",
  "name": "Card room patron",
  "region": "2",
  "role": "Watching the wheel",
  "x": 645,
  "y": 1009
 },
 {
  "id": "66cd98804f81aee139ca",
  "name": "Stable keeper",
  "region": "2",
  "role": "Sells horses",
  "x": 685,
  "y": 1015
 },
 {
  "id": "e95c3ff0ca6909467b02",
  "name": "Wool factor",
  "region": "3",
  "role": "Wool Market",
  "x": 567,
  "y": 758
 },
 {
  "id": "4ac63c2d116dc25a395a",
  "name": "Guest",
  "region": "3",
  "role": "Waiting for supper",
  "x": 541,
  "y": 772
 },
 {
  "id": "7228e013b816847882b4",
  "name": "Depositor",
  "region": "3",
  "role": "Counting a deposit",
  "x": 553,
  "y": 764
 },
 {
  "id": "a46cb41496fa2efc3cb3",
  "name": "Shop assistant",
  "region": "3",
  "role": "Sorting the stock",
  "x": 547,
  "y": 780
 },
 {
  "id": "cc014f8e34b1fd53055a",
  "name": "Patient",
  "region": "3",
  "role": "Waiting for the healer",
  "x": 585,
  "y": 786
 },
 {
  "id": "740c553536a9394f15cf",
  "name": "Company clerk",
  "region": "3",
  "role": "Checking the rolls",
  "x": 566,
  "y": 751
 },
 {
  "id": "516792b5135a1dbad59f",
  "name": "Apprentice",
  "region": "3",
  "role": "Sorting tools",
  "x": 599,
  "y": 767
 },
 {
  "id": "d3f4f818d0824584c1eb",
  "name": "Pupil",
  "region": "3",
  "role": "Waiting to practise",
  "x": 590,
  "y": 775
 },
 {
  "id": "0c97755aa6a7d5b5de7e",
  "name": "Hall assistant",
  "region": "3",
  "role": "Sorting the hall’s deliveries",
  "x": 576,
  "y": 759
 },
 {
  "id": "6d69c9175587b8ac51a5",
  "name": "Card room patron",
  "region": "3",
  "role": "Playing Poker",
  "x": 578,
  "y": 758
 },
 {
  "id": "0e2c24d40d30ea16b993",
  "name": "Card room patron",
  "region": "3",
  "role": "Playing Poker",
  "x": 582,
  "y": 757
 },
 {
  "id": "25e7202679c3445bf206",
  "name": "Blackjack dealer",
  "region": "3",
  "role": "Blackjack",
  "x": 588,
  "y": 759
 },
 {
  "id": "4f48108c760905997ac5",
  "name": "Card room patron",
  "region": "3",
  "role": "Playing Blackjack",
  "x": 585,
  "y": 757
 },
 {
  "id": "6c76b91b05b167d38703",
  "name": "Card room patron",
  "region": "3",
  "role": "Playing Blackjack",
  "x": 589,
  "y": 758
 },
 {
  "id": "455dd8443214d19410bd",
  "name": "Wheel dealer",
  "region": "3",
  "role": "Wheel",
  "x": 583,
  "y": 759
 },
 {
  "id": "106d197c77c32ae99778",
  "name": "Card room patron",
  "region": "3",
  "role": "Watching the wheel",
  "x": 584,
  "y": 758
 },
 {
  "id": "d3d7c0d5fb403bdc8260",
  "name": "Stable keeper",
  "region": "3",
  "role": "Sells horses",
  "x": 572,
  "y": 732
 },
 {
  "id": "83dbbdf745366ceff733",
  "name": "Stable steward",
  "region": "4",
  "role": "Carters’ Rest",
  "x": 351,
  "y": 711
 },
 {
  "id": "f0ed88a780f0be2603c3",
  "name": "Guest",
  "region": "4",
  "role": "Waiting for supper",
  "x": 339,
  "y": 715
 },
 {
  "id": "1d5237f2ee034e7a3c90",
  "name": "Depositor",
  "region": "4",
  "role": "Counting a deposit",
  "x": 334,
  "y": 697
 },
 {
  "id": "08fa46e36051522bf141",
  "name": "Shop assistant",
  "region": "4",
  "role": "Sorting the stock",
  "x": 377,
  "y": 696
 },
 {
  "id": "cdc53b27af0bd97ed567",
  "name": "Patient",
  "region": "4",
  "role": "Waiting for the healer",
  "x": 337,
  "y": 685
 },
 {
  "id": "d30e67d863fb5aad9a1a",
  "name": "Apprentice",
  "region": "4",
  "role": "Sorting tools",
  "x": 367,
  "y": 719
 },
 {
  "id": "b444a85018c618cfa283",
  "name": "Pupil",
  "region": "4",
  "role": "Waiting to practise",
  "x": 368,
  "y": 707
 },
 {
  "id": "1ed174e592d88cb7dc3c",
  "name": "Hall assistant",
  "region": "4",
  "role": "Sorting the hall’s deliveries",
  "x": 357,
  "y": 715
 },
 {
  "id": "29c2238d880902234767",
  "name": "Card room patron",
  "region": "4",
  "role": "Playing Poker",
  "x": 355,
  "y": 691
 },
 {
  "id": "c626db472f01cdc4bbb3",
  "name": "Card room patron",
  "region": "4",
  "role": "Playing Poker",
  "x": 359,
  "y": 690
 },
 {
  "id": "c4c7e755fb75fbc828cf",
  "name": "Blackjack dealer",
  "region": "4",
  "role": "Blackjack",
  "x": 365,
  "y": 692
 },
 {
  "id": "1f60e16cf8a750c19f91",
  "name": "Card room patron",
  "region": "4",
  "role": "Playing Blackjack",
  "x": 362,
  "y": 690
 },
 {
  "id": "6c7bc8d11cd4fc8a6f07",
  "name": "Card room patron",
  "region": "4",
  "role": "Playing Blackjack",
  "x": 366,
  "y": 691
 },
 {
  "id": "f9ab945ef3d707a69331",
  "name": "Wheel dealer",
  "region": "4",
  "role": "Wheel",
  "x": 360,
  "y": 692
 },
 {
  "id": "1573458876c7c1dc2822",
  "name": "Card room patron",
  "region": "4",
  "role": "Watching the wheel",
  "x": 361,
  "y": 691
 },
 {
  "id": "05e07aa2979eaf1e8f2f",
  "name": "Stable keeper",
  "region": "4",
  "role": "Sells horses",
  "x": 351,
  "y": 667
 },
 {
  "id": "7185fd43f9295cb52948",
  "name": "Assayer",
  "region": "5",
  "role": "Copper Assay House",
  "x": 78,
  "y": 504
 },
 {
  "id": "4b63069d89ba37799ddc",
  "name": "Guest",
  "region": "5",
  "role": "Waiting for supper",
  "x": 115,
  "y": 512
 },
 {
  "id": "b770246a1bfc81034151",
  "name": "Depositor",
  "region": "5",
  "role": "Counting a deposit",
  "x": 94,
  "y": 514
 },
 {
  "id": "aee3e7804f5bc7a11d34",
  "name": "Shop assistant",
  "region": "5",
  "role": "Sorting the stock",
  "x": 136,
  "y": 523
 },
 {
  "id": "2f6ae8023a0f4ee51bd3",
  "name": "Patient",
  "region": "5",
  "role": "Waiting for the healer",
  "x": 92,
  "y": 538
 },
 {
  "id": "83626a3b19a73719148a",
  "name": "Company clerk",
  "region": "5",
  "role": "Checking the rolls",
  "x": 108,
  "y": 513
 },
 {
  "id": "10490c05e9934ec84b4b",
  "name": "Apprentice",
  "region": "5",
  "role": "Sorting tools",
  "x": 125,
  "y": 513
 },
 {
  "id": "a2da9546041dbcdb7357",
  "name": "Pupil",
  "region": "5",
  "role": "Waiting to practise",
  "x": 76,
  "y": 527
 },
 {
  "id": "f5195fdbcac1092dbb2e",
  "name": "Hall assistant",
  "region": "5",
  "role": "Sorting the hall’s deliveries",
  "x": 83,
  "y": 505
 },
 {
  "id": "739d80f28f5bf34776c1",
  "name": "Card room patron",
  "region": "5",
  "role": "Playing Poker",
  "x": 113,
  "y": 525
 },
 {
  "id": "e8fc1360eb2942388404",
  "name": "Card room patron",
  "region": "5",
  "role": "Playing Poker",
  "x": 117,
  "y": 524
 },
 {
  "id": "446805452f20c3a38a55",
  "name": "Blackjack dealer",
  "region": "5",
  "role": "Blackjack",
  "x": 123,
  "y": 526
 },
 {
  "id": "d27d1a0c5c6aa2f7c9dd",
  "name": "Card room patron",
  "region": "5",
  "role": "Playing Blackjack",
  "x": 120,
  "y": 524
 },
 {
  "id": "38f116671d07d01a7387",
  "name": "Card room patron",
  "region": "5",
  "role": "Playing Blackjack",
  "x": 124,
  "y": 525
 },
 {
  "id": "93b8b990336a43ee4d06",
  "name": "Wheel dealer",
  "region": "5",
  "role": "Wheel",
  "x": 118,
  "y": 526
 },
 {
  "id": "1a76e66696749be8124d",
  "name": "Card room patron",
  "region": "5",
  "role": "Watching the wheel",
  "x": 119,
  "y": 525
 },
 {
  "id": "18899b37699eee433996",
  "name": "Stable keeper",
  "region": "5",
  "role": "Sells horses",
  "x": 103,
  "y": 556
 },
 {
  "id": "fddd1ba3322838977f03",
  "name": "Archive keeper",
  "region": "6",
  "role": "Crystal Archive",
  "x": 612,
  "y": 412
 },
 {
  "id": "181e97b51085a0dcc2ba",
  "name": "Guest",
  "region": "6",
  "role": "Waiting for supper",
  "x": 593,
  "y": 446
 },
 {
  "id": "2ab82c5f584b165b0081",
  "name": "Depositor",
  "region": "6",
  "role": "Counting a deposit",
  "x": 595,
  "y": 430
 },
 {
  "id": "ac1c313d54ae8d1ad0b9",
  "name": "Shop assistant",
  "region": "6",
  "role": "Sorting the stock",
  "x": 617,
  "y": 441
 },
 {
  "id": "c7e711bf18540dd94a4e",
  "name": "Patient",
  "region": "6",
  "role": "Waiting for the healer",
  "x": 623,
  "y": 413
 },
 {
  "id": "8b8f406f7fdfe6ee4093",
  "name": "Company clerk",
  "region": "6",
  "role": "Checking the rolls",
  "x": 615,
  "y": 429
 },
 {
  "id": "f055d4fd8899e8cc8823",
  "name": "Pupil",
  "region": "6",
  "role": "Waiting to practise",
  "x": 596,
  "y": 412
 },
 {
  "id": "6840a62aa966281a9cde",
  "name": "Hall assistant",
  "region": "6",
  "role": "Sorting the hall’s deliveries",
  "x": 618,
  "y": 413
 },
 {
  "id": "5754713d2fc8c7ec88bd",
  "name": "Card room patron",
  "region": "6",
  "role": "Playing Poker",
  "x": 623,
  "y": 425
 },
 {
  "id": "d27f0fd501add79d7872",
  "name": "Card room patron",
  "region": "6",
  "role": "Playing Poker",
  "x": 627,
  "y": 424
 },
 {
  "id": "12e130466e9092e63130",
  "name": "Blackjack dealer",
  "region": "6",
  "role": "Blackjack",
  "x": 633,
  "y": 426
 },
 {
  "id": "0b0195ed59ca1e3b1b52",
  "name": "Card room patron",
  "region": "6",
  "role": "Playing Blackjack",
  "x": 630,
  "y": 424
 },
 {
  "id": "1356bdb59b748803600e",
  "name": "Card room patron",
  "region": "6",
  "role": "Playing Blackjack",
  "x": 634,
  "y": 425
 },
 {
  "id": "6029bd4f7e457a22a6d1",
  "name": "Wheel dealer",
  "region": "6",
  "role": "Wheel",
  "x": 628,
  "y": 426
 },
 {
  "id": "940671a4559390f84bad",
  "name": "Card room patron",
  "region": "6",
  "role": "Watching the wheel",
  "x": 629,
  "y": 425
 },
 {
  "id": "8bf47fff08be5d1a6d19",
  "name": "Stable keeper",
  "region": "6",
  "role": "Sells horses",
  "x": 619,
  "y": 465
 },
 {
  "id": "aeb9c5aa89853d33331f",
  "name": "Watch officer",
  "region": "7",
  "role": "Watch Lodge",
  "x": 639,
  "y": 138
 },
 {
  "id": "a9b49d4d7fc370aa4deb",
  "name": "Guest",
  "region": "7",
  "role": "Waiting for supper",
  "x": 651,
  "y": 149
 },
 {
  "id": "15d132ddfd86874efdb2",
  "name": "Depositor",
  "region": "7",
  "role": "Counting a deposit",
  "x": 628,
  "y": 145
 },
 {
  "id": "12cf12c481f7d9de070d",
  "name": "Shop assistant",
  "region": "7",
  "role": "Sorting the stock",
  "x": 646,
  "y": 168
 },
 {
  "id": "941070e29235918d5eb9",
  "name": "Patient",
  "region": "7",
  "role": "Waiting for the healer",
  "x": 618,
  "y": 142
 },
 {
  "id": "df4b34d84e036258761a",
  "name": "Company clerk",
  "region": "7",
  "role": "Checking the rolls",
  "x": 633,
  "y": 168
 },
 {
  "id": "dbea74cd7ec77e194ef8",
  "name": "Apprentice",
  "region": "7",
  "role": "Sorting tools",
  "x": 615,
  "y": 151
 },
 {
  "id": "3d9033682f5959a029fd",
  "name": "Pupil",
  "region": "7",
  "role": "Waiting to practise",
  "x": 620,
  "y": 157
 },
 {
  "id": "3a94879a7f6799bd4a64",
  "name": "Hall assistant",
  "region": "7",
  "role": "Sorting the hall’s deliveries",
  "x": 644,
  "y": 144
 },
 {
  "id": "8cf916dc077f649e28ce",
  "name": "Card room patron",
  "region": "7",
  "role": "Playing Poker",
  "x": 650,
  "y": 157
 },
 {
  "id": "9642a87dc67c78e935e3",
  "name": "Card room patron",
  "region": "7",
  "role": "Playing Poker",
  "x": 654,
  "y": 156
 },
 {
  "id": "a34ee31374121ce39591",
  "name": "Blackjack dealer",
  "region": "7",
  "role": "Blackjack",
  "x": 660,
  "y": 158
 },
 {
  "id": "ccc8f27307e5c826fbf9",
  "name": "Card room patron",
  "region": "7",
  "role": "Playing Blackjack",
  "x": 657,
  "y": 156
 },
 {
  "id": "bc9be57f4afe682b6c68",
  "name": "Card room patron",
  "region": "7",
  "role": "Playing Blackjack",
  "x": 661,
  "y": 157
 },
 {
  "id": "f4cf0dcda97eba467541",
  "name": "Wheel dealer",
  "region": "7",
  "role": "Wheel",
  "x": 655,
  "y": 158
 },
 {
  "id": "5f833e037ff5b0294c9b",
  "name": "Card room patron",
  "region": "7",
  "role": "Watching the wheel",
  "x": 656,
  "y": 157
 },
 {
  "id": "00281f02c6a8f76478af",
  "name": "Stable keeper",
  "region": "7",
  "role": "Sells horses",
  "x": 645,
  "y": 131
 },
 {
  "id": "8afefeb55313294edf1f",
  "name": "Council archivist",
  "region": "8",
  "role": "Council Palace",
  "x": 315,
  "y": 145
 },
 {
  "id": "f1c823488dc9df7b6a2d",
  "name": "Guest",
  "region": "8",
  "role": "Waiting for supper",
  "x": 305,
  "y": 217
 },
 {
  "id": "04d45432aad9b4bb9af9",
  "name": "Depositor",
  "region": "8",
  "role": "Counting a deposit",
  "x": 309,
  "y": 195
 },
 {
  "id": "fe9d5788585db39cff1b",
  "name": "Shop assistant",
  "region": "8",
  "role": "Sorting the stock",
  "x": 354,
  "y": 218
 },
 {
  "id": "a669366df0bb768aaf94",
  "name": "Patient",
  "region": "8",
  "role": "Waiting for the healer",
  "x": 304,
  "y": 187
 },
 {
  "id": "f766688062646a1e83b3",
  "name": "Company clerk",
  "region": "8",
  "role": "Checking the rolls",
  "x": 323,
  "y": 194
 },
 {
  "id": "471a7bdc0ce943a8df6c",
  "name": "Apprentice",
  "region": "8",
  "role": "Sorting tools",
  "x": 357,
  "y": 192
 },
 {
  "id": "7e56589221156544386a",
  "name": "Pupil",
  "region": "8",
  "role": "Waiting to practise",
  "x": 353,
  "y": 205
 },
 {
  "id": "4dcf06b2c9d296770f76",
  "name": "Hall assistant",
  "region": "8",
  "role": "Sorting the hall’s deliveries",
  "x": 342,
  "y": 146
 },
 {
  "id": "f66d24c7af9382180681",
  "name": "Card room patron",
  "region": "8",
  "role": "Playing Poker",
  "x": 339,
  "y": 192
 },
 {
  "id": "879f5a7b45601c2a0da7",
  "name": "Card room patron",
  "region": "8",
  "role": "Playing Poker",
  "x": 343,
  "y": 191
 },
 {
  "id": "735ad0d51667a38d9bcb",
  "name": "Blackjack dealer",
  "region": "8",
  "role": "Blackjack",
  "x": 349,
  "y": 193
 },
 {
  "id": "a267ed31c9184b9ecf20",
  "name": "Card room patron",
  "region": "8",
  "role": "Playing Blackjack",
  "x": 346,
  "y": 191
 },
 {
  "id": "43034258a59af4f1baac",
  "name": "Card room patron",
  "region": "8",
  "role": "Playing Blackjack",
  "x": 350,
  "y": 192
 },
 {
  "id": "7c822e6fdbb1253cbcd8",
  "name": "Wheel dealer",
  "region": "8",
  "role": "Wheel",
  "x": 344,
  "y": 193
 },
 {
  "id": "dea7af639022a7789700",
  "name": "Card room patron",
  "region": "8",
  "role": "Watching the wheel",
  "x": 345,
  "y": 192
 },
 {
  "id": "5fada8c03974666adfee",
  "name": "Stable keeper",
  "region": "8",
  "role": "Sells horses",
  "x": 290,
  "y": 245
 },
 {
  "id": "daa6b2fb8dc315ef8fc2",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 385,
  "y": 771
 },
 {
  "id": "80d50114f81395574de7",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 397,
  "y": 761
 },
 {
  "id": "5466f32cc06b4036fdca",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 378,
  "y": 761
 },
 {
  "id": "f5e32a6bd6b32cccf4d1",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 386,
  "y": 750
 },
 {
  "id": "3d75f04139d48c40de31",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 394,
  "y": 770
 },
 {
  "id": "a7bd142181c284e0dec3",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 312,
  "y": 735
 },
 {
  "id": "86480218f05e76274885",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 322,
  "y": 740
 },
 {
  "id": "30848501fb6b103e975f",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 317,
  "y": 740
 },
 {
  "id": "0ca95c23a602b31746c6",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 323,
  "y": 750
 },
 {
  "id": "6bbd3d4ddc6e59f9c5bc",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 326,
  "y": 743
 },
 {
  "id": "0dff0a652c18352c96a5",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 283,
  "y": 627
 },
 {
  "id": "f995e04e6a180147e112",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 337,
  "y": 666
 },
 {
  "id": "be78e081d5ed8bcbe2b1",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 349,
  "y": 745
 },
 {
  "id": "bbbc3d21ae0f55c03d45",
  "name": "Road Bandit",
  "region": "4",
  "role": "mon",
  "x": 255,
  "y": 745
 },
 {
  "id": "df8db57582fa568bd6b9",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 437,
  "y": 850
 },
 {
  "id": "b836ed670803b246a36a",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 441,
  "y": 849
 },
 {
  "id": "b53b082ae6eb966e9503",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 443,
  "y": 853
 },
 {
  "id": "a11df6354136a73691cf",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 435,
  "y": 851
 },
 {
  "id": "9f1ce166819d10956ab0",
  "name": "Bandit Crossbowman",
  "region": "1",
  "role": "mon",
  "x": 439,
  "y": 852
 },
 {
  "id": "e595678c12f68388c4bc",
  "name": "Smuggler Captain",
  "region": "1",
  "role": "mon",
  "x": 437,
  "y": 851
 },
 {
  "id": "b5abb4827a12370fa801",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 345,
  "y": 1061
 },
 {
  "id": "e39558abd9ab1d700785",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 350,
  "y": 1063
 },
 {
  "id": "46efb6f108453715de28",
  "name": "Smuggler",
  "region": "1",
  "role": "mon",
  "x": 347,
  "y": 1057
 },
 {
  "id": "f8294f11ab569923a677",
  "name": "Bandit Chief",
  "region": "1",
  "role": "mon",
  "x": 347,
  "y": 1059
 },
 {
  "id": "14926bb651b6781be1b6",
  "name": "Bog Witch",
  "region": "2",
  "role": "mon",
  "x": 597,
  "y": 992
 },
 {
  "id": "455627e412b75bd72dfe",
  "name": "Bandit Crossbowman",
  "region": "3",
  "role": "mon",
  "x": 458,
  "y": 819
 },
 {
  "id": "f38e15b80478c31a00d4",
  "name": "Bandit Crossbowman",
  "region": "3",
  "role": "mon",
  "x": 455,
  "y": 825
 },
 {
  "id": "2e5f81a682d387ad8eb7",
  "name": "Bandit Crossbowman",
  "region": "3",
  "role": "mon",
  "x": 462,
  "y": 821
 },
 {
  "id": "25a9ee341c1f0af2f303",
  "name": "Marauder",
  "region": "3",
  "role": "mon",
  "x": 459,
  "y": 822
 },
 {
  "id": "93453474289e84deded5",
  "name": "Bandit Chief",
  "region": "3",
  "role": "mon",
  "x": 458,
  "y": 821
 },
 {
  "id": "f26a6c46e0b0d76591d8",
  "name": "Marauder",
  "region": "3",
  "role": "mon",
  "x": 683,
  "y": 686
 },
 {
  "id": "fbc8d7905ba9fcb9aad5",
  "name": "Marauder",
  "region": "3",
  "role": "mon",
  "x": 686,
  "y": 688
 },
 {
  "id": "5a4a9c7e3606b8d0eea1",
  "name": "Marauder Archer",
  "region": "3",
  "role": "mon",
  "x": 685,
  "y": 688
 },
 {
  "id": "c60213de9478b99e4bcf",
  "name": "Marauder Archer",
  "region": "3",
  "role": "mon",
  "x": 687,
  "y": 687
 },
 {
  "id": "b89736274589be7f1552",
  "name": "Marauder Warchief",
  "region": "3",
  "role": "mon",
  "x": 686,
  "y": 685
 },
 {
  "id": "2c29dc1866b1edc4422f",
  "name": "Marauder",
  "region": "4",
  "role": "mon",
  "x": 432,
  "y": 795
 },
 {
  "id": "3e9c39ac98e87d4be7cb",
  "name": "Marauder",
  "region": "4",
  "role": "mon",
  "x": 426,
  "y": 794
 },
 {
  "id": "3b2ae12a7b3eacf75be0",
  "name": "Marauder",
  "region": "4",
  "role": "mon",
  "x": 428,
  "y": 796
 },
 {
  "id": "a218a62232e90683d000",
  "name": "Marauder",
  "region": "4",
  "role": "mon",
  "x": 432,
  "y": 797
 },
 {
  "id": "7147f364149c3aa6c5aa",
  "name": "Marauder Archer",
  "region": "4",
  "role": "mon",
  "x": 430,
  "y": 791
 },
 {
  "id": "f46e8a6aece6dd8399f5",
  "name": "Marauder Archer",
  "region": "4",
  "role": "mon",
  "x": 427,
  "y": 797
 },
 {
  "id": "36065dac5a43b2b2be20",
  "name": "Marauder Archer",
  "region": "4",
  "role": "mon",
  "x": 429,
  "y": 797
 },
 {
  "id": "df76419bc619146ee210",
  "name": "Marauder Warchief",
  "region": "4",
  "role": "mon",
  "x": 430,
  "y": 793
 },
 {
  "id": "1848b74918a4d5694538",
  "name": "Marauder",
  "region": "4",
  "role": "mon",
  "x": 392,
  "y": 668
 },
 {
  "id": "9e62716fd4ea5a317667",
  "name": "Marauder",
  "region": "4",
  "role": "mon",
  "x": 392,
  "y": 669
 },
 {
  "id": "2eb1655222be56f8ba4f",
  "name": "Bandit Crossbowman",
  "region": "4",
  "role": "mon",
  "x": 394,
  "y": 674
 },
 {
  "id": "2089435121e6a196c1b8",
  "name": "Bandit Crossbowman",
  "region": "4",
  "role": "mon",
  "x": 392,
  "y": 671
 },
 {
  "id": "2766c1bdffb6d0b11a94",
  "name": "Bandit Chief",
  "region": "4",
  "role": "mon",
  "x": 395,
  "y": 669
 },
 {
  "id": "2aac903e5e69a0e8628e",
  "name": "Marauder Archer",
  "region": "7",
  "role": "mon",
  "x": 522,
  "y": 149
 },
 {
  "id": "fb68f61c0f334165a6e6",
  "name": "Marauder Archer",
  "region": "7",
  "role": "mon",
  "x": 527,
  "y": 150
 },
 {
  "id": "e757568f7f4e4ffc4909",
  "name": "Cloaked Archivist",
  "region": "8",
  "role": "mon",
  "x": 442,
  "y": 256
 },
 {
  "id": "7f10a5a58597898e727c",
  "name": "Cloaked Archivist",
  "region": "8",
  "role": "mon",
  "x": 437,
  "y": 261
 },
 {
  "id": "bb0ed00142eaaa2adac6",
  "name": "Archivist Guard",
  "region": "8",
  "role": "mon",
  "x": 443,
  "y": 260
 },
 {
  "id": "ca1e391053dda8d5b3d6",
  "name": "Archivist Guard",
  "region": "8",
  "role": "mon",
  "x": 439,
  "y": 261
 },
 {
  "id": "b00052fa5474b0d1d83f",
  "name": "Chief Archivist",
  "region": "8",
  "role": "mon",
  "x": 438,
  "y": 258
 },
 {
  "id": "caf06272f206b4d4b629",
  "name": "Tamsin",
  "region": "Marigold",
  "role": "Deckhand, the Marigold",
  "x": 10,
  "y": 18
 },
 {
  "id": "d164ddd5d57ed0751709",
  "name": "Bram Tull",
  "region": "Marigold",
  "role": "Captain of the Marigold",
  "x": 10,
  "y": 28
 },
 {
  "id": "1ccf60328b3ab5ed7a23",
  "name": "Deckhand",
  "region": "Marigold",
  "role": "Crew of the Marigold",
  "x": 6,
  "y": 20
 }
]
```
