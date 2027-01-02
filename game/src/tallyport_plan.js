// Measured Tallyport design. All rectangles are northwest corner, width, depth.
// World X runs east and Y south. Level room and fitting offsets are parcel-local.
const TallyportPlan = ((geography, townPlan) => {
  const tileMetres = 1.5, layoutRevision = 2;
  const riverSetbacks = new Map([[6,[2,2]],[7,[1,2]]]);
  function level(name, height, roomRows, openings, fit, form = {}) {
    const rooms = roomRows.map(([n, x, y, w, h]) => ({ n, x, y, w, h }));
    const links = openings.map(([from, to, side, x, y]) => ({ a: rooms[from], b: rooms[to], side, x, y }));
    return { name, height, rooms, links, fit, ...form };
  }
  function parcel(id, name, x, y, w, h, old, doorRows, levels, form = {}) {
    const doors = doorRows.map(([side, k, span, use]) => {
      const at = side === 'S' ? [x+k, y+h-1] : [x+w-1, y+k];
      const out = [at[0] + Number(side === 'E'), at[1] + Number(side === 'S')];
      const widthMetres = span === 1 ? 1 : 2.4;
      const heightMetres = span === 1 ? 2.05 : 2.4;
      return { side, k, span, use, at, out, widthTiles:widthMetres/tileMetres, heightMetres };
    });
    return { id, name, x, y, w, h, old, doors, levels, ...form };
  }
  const buildings = [
    parcel(1, "Harbour Counting House", 300, 922, 10, 6, [298,922],
      [["S",4,1,"Customers"],["E",1,1,"Staff"]], [
        level("Cellar", 2.4,
          [
            ["Stair hall", 0, 0, 2, 6],
            ["Deed archive", 2, 0, 4, 6],
            ["Strongroom", 6, 0, 4, 6]
          ],
          [[0,1,"E",2,2],[1,2,"E",6,2]],
          [
            ["Deed shelves", 2, 0, 2, 1, "scrollShelf"],
            ["Strongboxes", 8, 1, 1, 2, "strongbox"],
            ["Coin scales", 6, 4, 2, 1, "desk:banker"]
          ]),
        level("Ground", 2.7,
          [
            ["Stair hall", 0, 0, 2, 6],
            ["Tellers & receiving", 2, 0, 8, 2],
            ["Banking hall", 2, 2, 8, 4]
          ],
          [[1,2,"S",5,2],[0,2,"E",2,3]],
          [
            ["Strongboxes", 6, 0, 2, 1, "stock:banker"],
            ["Teller counter", 6, 3, 2, 1, "desk:banker"],
            ["Writing desk", 9, 3, 1, 2, "studyDesk"]
          ]),
        level("Upper", 2.4,
          [
            ["Stair hall", 0, 0, 2, 6],
            ["Clerks’ office", 2, 0, 5, 6],
            ["Meeting room", 7, 0, 3, 6]
          ],
          [[0,1,"E",2,2],[1,2,"E",7,2]],
          [
            ["Meeting table", 7, 1, 2, 1],
            ["Accounts podium", 6, 0, 1, 1, "lectern"]
          ]),
      ]),
    parcel(2, "Harbour Guildhall", 313, 923, 7, 5, [311,923],
      [["S",3,1,"Guild entrance"]], [
        level("Ground", 2.7,
          [
            ["Rolls", 0, 0, 3, 2],
            ["Workshop desk", 0, 2, 3, 3],
            ["Meeting room", 3, 0, 4, 5]
          ],
          [[0,1,"S",1,2],[1,2,"E",3,3]],
          [
            ["Roll cabinet", 0, 0, 2, 1, "scrollShelf"],
            ["Guild register", 0, 2, 1, 2, "studyDesk"],
            ["Meeting table", 4, 1, 2, 2]
          ]),
      ]),
    parcel(3, "Harbour Monastery", 329, 922, 13, 7, [329,922],
      [["S",6,2,"Pupils"],["E",4,1,"Court exit"]], [
        level("Ground", 3,
          [
            ["Stair hall", 0, 0, 2, 7],
            ["Sparring floor", 2, 0, 8, 7],
            ["Equipment", 10, 0, 3, 3],
            ["Odalys", 10, 3, 3, 4]
          ],
          [[0,1,"E",2,3],[1,3,"E",10,4],[1,2,"E",10,1]],
          [
            ["Training dummy", 8, 2, 1, 1],
            ["Practice rack", 3, 0, 2, 1, "practiceRack"],
            ["Hall lectern", 7, 0, 1, 1, "lectern"],
            ["Equipment rack", 10, 0, 2, 1, "armor"],
            ["Spare tunics", 11, 2, 2, 1, "gearChest"],
            ["Master’s desk", 10, 5, 2, 1, "studyDesk"],
            ["Master’s scrolls", 8, 0, 2, 1, "scrollShelf"]
          ]),
        level("Upper", 2.4,
          [
            ["Stair hall", 0, 1, 2, 5],
            ["Study gallery", 2, 1, 7, 5],
            ["Practice room", 9, 1, 3, 5]
          ],
          [[0,1,"E",2,3],[1,2,"E",9,3]],
          [
            ["Study desk", 4, 1, 2, 1, "studyDesk"],
            ["Practice notes", 6, 1, 2, 1, "scrollShelf"],
            ["Reading stand", 3, 1, 1, 1, "lectern"],
            ["Incense table", 9, 2, 2, 1, "shrine"],
            ["Meditation cushion", 9, 4, 2, 1, "cushion"]
          ], {
            drum:{x:1.5,y:1,w:10,h:5,rx:2.5,ry:1.5},
            stairTower:{west:.05,capX:.35,springNorth:2,springSouth:5,shoulderStep:3},
            stairOffset:1,well:{x:4,y:3,w:4,h:2}
          }),
      ], {roundCorners:[3.75,2], stairOffset:2}),
    parcel(4, "Harbour Exchange", 300, 935, 12, 9, [300,936],
      [["E",4,1,"Public counter"],["S",1,2,"Cargo entry"]], [
        level("Ground", 2.7,
          [
            ["Open court", 0, 0, 4, 3],
            ["Weigh room", 0, 3, 4, 6],
            ["Stair hall", 4, 0, 2, 9],
            ["Manifest office", 6, 0, 6, 3],
            ["Exchange hall", 6, 3, 6, 6]
          ],
          [[1,2,"E",4,5],[2,4,"E",6,5],[3,4,"S",8,3]],
          [
            ["Cargo scale", 0, 4, 2, 2],
            ["Weighed goods", 0, 7, 1, 2, "cargo"],
            ["Freight papers", 2, 3, 1, 1, "lectern"],
            ["Manifest rolls", 11, 0, 1, 2, "scrollShelf"],
            ["Dispatch bundles", 10, 7, 2, 1, "cargo"],
            ["Exchange counter", 7, 5, 2, 1, "desk:bookseller"],
            ["Bookcase", 6, 0, 2, 1, "stock:bookseller"],
            ["Printed sheets", 9, 0, 2, 1, "stock:stationer"]
          ]),
        level("Upper", 2.4,
          [
            ["Open court", 0, 0, 4, 3],
            ["Instrument room", 0, 3, 4, 6],
            ["Stair hall", 4, 0, 2, 9],
            ["Pilots’ chart loft", 6, 0, 6, 9]
          ],
          [[2,3,"E",6,4],[1,2,"E",4,5]],
          [
            ["Chart table", 7, 2, 3, 2, "seaChart"],
            ["Sounding tools", 0, 6, 1, 2, "stock:cartographer"],
            ["Route atlas", 11, 1, 1, 2, "scrollShelf"]
          ]),
      ]),
    parcel(5, "Harbour Card Room", 315, 936, 14, 7, [315,936],
      [["S",7,2,"Evening entrance"]], [
        level("Ground", 2.7,
          [["Gaming hall", 0, 0, 14, 7]], [],
          [
            ["Poker table", 1, 1, 3, 2],
            ["Wheel", 6, 1, 2, 2],
            ["House reserve", 0, 0, 2, 1, "strongbox"],
            ["Patron casks", 12, 0, 2, 1, "caskRack"],
            ["Waiting bench", 1, 5, 2, 1],
            ["Waiting bench", 11, 5, 2, 1],
            ["Blackjack table", 10, 1, 3, 2]
          ]),
      ]),
    parcel(6, "The Brass Anchor", 323, 949, 7, 7, [323,949],
      [["E",4,1,"Guests"],["S",3,1,"Kitchen delivery"]], [
        level("Ground", 2.7,
          [
            ["Stair hall", 0, 0, 2, 7],
            ["Pantry", 2, 0, 2, 3],
            ["Kitchen", 2, 3, 2, 4],
            ["Taproom", 4, 0, 3, 7]
          ],
          [[0,2,"E",2,4],[2,3,"E",4,4],[0,1,"E",2,1]],
          [
            ["Cellar stock", 2, 0, 2, 1, "caskRack"],
            ["Tap rack", 4, 0, 2, 1, "stock:innkeeper"],
            ["Tap bench", 4, 2, 2, 1, "desk:innkeeper"],
            ["Kitchen range", 2, 3, 1, 1, "hearth"]
          ]),
        level("Upper", 2.4,
          [
            ["Stair hall", 0, 0, 2, 7],
            ["Landing gallery", 2, 0, 5, 2],
            ["Guest cabin", 2, 2, 2, 5],
            ["Guest chamber", 4, 2, 3, 5]
          ],
          [[0,2,"E",2,4],[2,3,"E",4,4],[1,3,"S",5,2]],
          [
            ["Bunks", 2, 5, 1, 2, "linenBed"],
            ["Guest basin", 4, 6, 2, 1, "washstand"],
            ["Guest bed", 4, 3, 2, 1, "linenBed"]
          ]),
      ]),
    parcel(7, "Harbour Workshop", 332, 936, 6, 4, [334,937],
      [["E",1,2,"Cart doors"]], [
        level("Ground", 2.7,
          [
            ["Repair floor", 0, 0, 9, 6]
          ],
          [],
          [
            ["Smith hearth", 0, 0, 2, 1, "forge"],
            ["Anvil", 2, 1, 1, 1, "anvil"],
            ["Quench tub", 0, 1, 1, 1, "quench"],
            ["Tool rack", 0, 2, 1, 2, "tools"],
            ["Iron and coal", 0, 5, 1, 1, "ingots"],
            ["Repair bench", 1, 4, 2, 1, "bench"],
            ["Helm stand", 3, 0, 2, 1, "armor"],
            ["Sword rack", 3, 5, 2, 1, "blades"],
            ["Sword counter", 6, 4, 1, 2, "desk:weaponsmith"],
            ["Armor counter", 6, 0, 1, 2, "desk:armorer"]
          ]),
      ], {signWallOffset:3.06,refit:{x:1002,y:2115,w:9,h:6,doors:[["E",1,2,"Cart doors"]]}}),
    parcel(8, "Harbour Provisioners", 340, 936, 6, 5, [341,916],
      [["S",2,1,"Customers"],["E",1,1,"Stock"]], [
        level("Ground", 2.4,
          [
            ["Stockroom", 0, 0, 8, 2],
            ["Sales and packing", 0, 2, 8, 4]
          ],
          [[0,1,"S",4,2]],
          [
            ["Sales counter", 1, 3, 2, 1, "desk:provisioner"],
            ["Stock shelves", 2, 0, 2, 1, "preserves"],
            ["Flour sacks", 0, 0, 2, 1, "sacks"],
            ["Cider barrels", 6, 0, 2, 1, "barrels"],
            ["Fruit bins", 0, 2, 1, 2, "stock:provisioner"],
            ["Bread rack", 0, 4, 1, 2, "bread"],
            ["Baking hearth", 7, 3, 1, 1, "oven"],
            ["Packing table", 5, 4, 2, 1, "packing"]
          ]),
      ], {refit:{x:966,y:2101,w:8,h:6,doors:[["S",3,1,"Customers"],["E",2,1,"Stock"]]}}),
    parcel(9, "Harbour Infirmary", 314, 911, 7, 5, [302,913],
      [["E",3,1,"Patients"]], [
        level("Ground", 2.4,
          [
            ["Stair hall", 0, 0, 2, 5],
            ["Treatment and dispensary", 2, 0, 5, 5]
          ],
          [[0,1,"E",2,3]],
          [
            ["Herbal remedies", 2, 0, 2, 1, "stock:healer"],
            ["Treatment desk", 2, 2, 2, 1, "desk:healer"],
            ["Dispensary cabinet", 5, 0, 2, 1, "stock:apothecary"],
            ["Dispensary desk", 5, 2, 2, 1, "desk:apothecary"]
          ]),
        level("Upper", 2.4,
          [
            ["Stair hall", 0, 0, 2, 5],
            ["Recovery ward", 2, 0, 3, 5],
            ["Nurse’s room", 5, 0, 2, 5]
          ],
          [[0,1,"E",2,2],[1,2,"E",5,2]],
          [
            ["Ward bed", 2, 0, 2, 1, "linenBed"],
            ["Dressings", 5, 4, 2, 1, "remedy"],
            ["Ward bed", 2, 4, 2, 1, "linenBed"]
          ]),
      ]),
    parcel(10, "Tallyport Map Room", 323, 910, 8, 7, [323,913],
      [["S",4,1,"Cartographer"]], [
        level("Ground", 2.4,
          [
            ["Chart rolls", 0, 0, 4, 2],
            ["Instruments", 4, 0, 4, 2],
            ["Map gallery", 0, 2, 8, 5]
          ],
          [[0,2,"S",1,2],[1,2,"S",5,2]],
          [
            ["Chart table", 3, 3, 3, 2],
            ["Roll rack", 0, 0, 2, 1, "scrollShelf"],
            ["Coastal charts", 0, 5, 1, 2, "seaChart"],
            ["Chart samples", 5, 0, 2, 1, "desk:cartographer"]
          ]),
      ], {signWallOffset:.42}),
    parcel(11, "Harbour Stables", 314, 901, 12, 8, [314,901],
      [["S",5,2,"Horse doors"],["E",6,1,"Keeper"]], [
        level("Ground", 3,
          [
            ["West stall", 0, 0, 4, 4],
            ["Center stall", 4, 0, 4, 4],
            ["East stall", 8, 0, 4, 4],
            ["Cross-aisle", 0, 4, 8, 4],
            ["Tack & feed", 8, 4, 4, 4]
          ],
          [[0,1,"E",4,1],[0,3,"S",1,4],[1,2,"E",8,1],[2,4,"S",9,4],[3,4,"E",8,7]],
          [
            ["West manger", 1, 0, 2, 1],
            ["Center manger", 5, 0, 2, 1],
            ["East manger", 9, 0, 2, 1],
            ["Saddle rack", 10, 4, 1, 2, "stock:stablekeeper"],
            ["Tack counter", 8, 6, 2, 1, "desk:stablekeeper"],
            ["Feed", 0, 4, 1, 2, "grain"]
          ]),
      ]),
    parcel(12, "Netmaker’s house", 300, 909, 5, 4, [310,915],
      [["S",1,1,"Home"]], [
        level("Ground", 2.4,
          [
            ["Net room", 0, 0, 3, 4],
            ["Bed alcove", 3, 0, 2, 4]
          ],
          [[0,1,"E",3,1]],
          [
            ["Net frame", 0, 0, 2, 1, "stock:tackle"],
            ["Bed", 4, 1, 1, 2, "linenBed"],
            ["Net weights", 0, 2, 1, 1, "cargo"]
          ]),
      ]),
    parcel(13, "Pilot’s cottage", 307, 909, 5, 4, [316,913],
      [["E",2,1,"Home"]], [
        level("Ground", 2.4,
          [
            ["Living room", 0, 0, 3, 4],
            ["Chart nook", 3, 0, 2, 4]
          ],
          [[0,1,"E",3,1]],
          [
            ["Chart desk", 3, 0, 2, 1, "desk:cartographer"],
            ["Bed", 0, 0, 1, 2, "linenBed"],
            ["Basin", 2, 0, 1, 1, "washstand"]
          ]),
      ]),
    parcel(14, "Chandler’s Jewels", 338, 903, 5, 4, [335,909],
      [["S",3,1,"Customers"]], [
        level("Ground", 2.4,
          [
            ["Jewelry workshop", 0, 0, 5, 4]
          ],
          [],
          [
            ["Jewel case", 1, 0, 2, 1, "stock:jeweler"],
            ["Jewel safe", 4, 0, 1, 1, "strongbox"],
            ["Velvet counter", 1, 2, 2, 1, "desk:jeweler"]
          ]),
      ]),
    parcel(15, "Ferryman’s cottage", 341, 910, 5, 4, [341,937],
      [["E",2,1,"Home"]], [
        level("Ground", 2.4,
          [
            ["Sleeping nook", 0, 0, 2, 4],
            ["Hearth room", 2, 0, 3, 4]
          ],
          [[0,1,"E",2,1]],
          [
            ["Bed", 0, 1, 1, 2, "linenBed"],
            ["Fireplace", 2, 0, 2, 1, "hearth"]
          ]),
      ]),
    parcel(16, "Marigold Stores", 300, 953, 13, 9, [300,953],
      [["S",6,2,"Cargo"],["E",1,1,"Tally clerk"]], [
        level("Ground", 3,
          [
            ["Open court", 0, 0, 4, 3],
            ["Rope racks", 0, 3, 4, 6],
            ["Tally office", 4, 0, 9, 3],
            ["Bonded store", 4, 3, 9, 6]
          ],
          [[2,3,"S",8,3],[1,3,"E",4,5]],
          [
            ["Rope rack", 0, 4, 1, 2, "stock:tackle"],
            ["Smoked catch", 5, 3, 2, 1, "stock:fishmonger"],
            ["Fresh catch", 5, 5, 2, 1, "desk:fishmonger"],
            ["Rods and reels", 9, 3, 2, 1, "stock:tackle"],
            ["Tackle counter", 9, 5, 2, 1, "desk:tackle"],
            ["Tally desk", 5, 0, 2, 1],
            ["Bonded crates", 1, 3, 2, 2, "cargo"]
          ]),
      ]),
    parcel(17, "Harbour Warehouse", 320, 970, 12, 9, [320,970],
      [["S",4,2,"Freight"],["E",6,1,"Dispatch"]], [
        level("Ground", 3,
          [
            ["Dry stores", 0, 0, 5, 5],
            ["Barrel store", 5, 0, 7, 5],
            ["Handling floor", 0, 5, 8, 4],
            ["Dispatch", 8, 5, 4, 4]
          ],
          [[0,1,"E",5,2],[0,2,"S",2,5],[1,3,"S",9,5]],
          [
            ["Barrel cradle", 9, 1, 2, 1, "caskRack"],
            ["Lumber", 0, 0, 2, 1, "stock:carpenter"],
            ["Joinery bench", 0, 3, 2, 1, "desk:carpenter"],
            ["Tool store", 6, 0, 2, 1, "stock:tools"],
            ["Tool desk", 6, 3, 2, 1, "desk:tools"],
            ["Dispatch desk", 10, 5, 2, 1]
          ]),
      ]),
    parcel(18, "Harbour Office", 284, 989, 11, 8, [284,989],
      [["S",6,1,"Port business"]], [
        level("Ground", 2.7,
          [
            ["Ledgers", 0, 0, 4, 4],
            ["Harbourmaster", 0, 4, 4, 4],
            ["Permits & arrivals", 4, 0, 7, 8]
          ],
          [[0,1,"S",1,4],[0,2,"E",4,1]],
          [
            ["Ledger shelves", 0, 0, 1, 2, "scrollShelf"],
            ["Watch equipment", 4, 5, 1, 2, "uniform"],
            ["Harbour chart", 0, 5, 1, 2, "seaChart"],
            ["Permits counter", 6, 2, 3, 1]
          ]),
      ]),
  ];
  const roads = [
    ["Quayside",292,908,7,77,"quay"],
    ["North pier",238,931,57,3,"deck"],
    ["Cargo apron",278,931,17,11,"deck"],
    ["Middle pier",238,950,57,3,"deck"],
    ["Ferry pier",238,972,57,3,"deck"],
    ["Town square",306,927,20,15,"paved"],
    ["Market floor",308,929,16,11,"street"],
    ["Landing",299,927,7,6,"street"],
    ["Portico",304,933,2,9,"paved"],
    ["Architect walk",299,940,6,2,"lane"],
    ["Market bridge",326,929,10,3,"street"],
    ["School walk",336,930,16,2,"street"],
    ["Monastery court",349,921,6,7,"court"],
    ["School Lane",349,918,2,12,"lane"],
    ["East Road",346,909,2,11,"street"],
    ["Gate turn",346,907,4,3,"lane"],
    ["Ferry steps",345,911,1,2,"lane"],
    ["North bridge",315,918,36,2,"street"],
    ["Map Room steps",303,916,5,1,"lane"],
    ["Stock lane",307,919,1,8,"lane"],
    ["Clerks’ alley",318,920,1,7,"lane"],
    ["Pilot walk",311,904,2,2,"lane"],
    ["Mews",313,907,15,2,"lane"],
    ["Horse yard",317,909,7,2,"lane"],
    ["Keeper path",327,905,1,2,"lane"],
    ["Cart lane",344,932,3,12,"street"],
    ["Jeweller walk",347,938,6,2,"paved"],
    ["Smithy apron",347,940,4,3,"lane"],
    ["Market exit",309,942,3,2,"lane"],
    ["Harbour Bridge",308,944,41,2,"street"],
    ["Public counter",311,946,2,12,"lane"],
    ["Exchange wharf",299,956,12,3,"quay"],
    ["Stores access",312,958,2,14,"lane"],
    ["Marigold loading",299,971,14,2,"quay"],
    ["Inn stoop",330,956,1,4,"street"],
    ["Evening walk",338,959,11,2,"street"],
    ["Evening court",339,959,9,5,"paved"],
    ["Freight apron",323,978,6,3,"lane"],
  ];
  const nurseryOrigin = [320,937];
  const fixtures = [
    ["Harbor tower",293,929],
    ["Market stall",310,935],
    ["Farmers’ market",314,935],
    ["Town nursery",322,937],
    ["Architect",305,938],
    ["Drill board",323,933],
    ["Trials clerk",323,934],
    ["Workbench",336,934],
    ["Square bench · west end",312,939],
    ["Square bench · east end",313,939],
  ];
  const anchors = [
    ["Arrival", 288, 931],
    ["Ferry", 289, 973],
    ["Fishing stance", 238, 932],
    ["Lookout approach", 293, 930],
    ["Haverly gate", 349, 909],
    ["Four Fords gate", 348, 907],
    ["Monastery approach", 351, 927],
  ];
  const spurs = [
    ["Harbour Counting House / Customers",[[312,927]]],
    ["Harbour Counting House / Staff",[[318,922]]],
    ["Harbour Guildhall / Guild entrance",[[322,927]]],
    ["Harbour Monastery / Pupils",[[342,930]]],
    ["Harbour Monastery / Pupils (second leaf)",[[343,930]]],
    ["Harbour Monastery / Court exit",[[349,927]]],
    ["Harbour Exchange / Public counter",[[311,951]]],
    ["Harbour Exchange / Cargo entry",[[300,956]]],
    ["Harbour Exchange / Cargo entry (second leaf)",[[301,956]]],
    ["Harbour Card Room / Evening entrance",[[343,959]]],
    ["Harbour Card Room / Evening entrance (second leaf)",[[344,959]]],
    ["The Brass Anchor / Guests",[[330,957]]],
    ["The Brass Anchor / Kitchen delivery",[[326,960]]],
    ["Harbour Workshop / Cart doors",[[344,936]]],
    ["Harbour Workshop / Cart doors (second leaf)",[[344,937]]],
    ["Harbour Provisioners / Customers",[[302,927]]],
    ["Harbour Provisioners / Stock",[[307,923]]],
    ["Harbour Infirmary / Patients",[[320,914]]],
    ["Tallyport Map Room / Cartographer",[[305,916]]],
    ["Harbour Stables / Horse doors",[[320,907]]],
    ["Harbour Stables / Horse doors (second leaf)",[[321,907]]],
    ["Harbour Stables / Keeper",[[327,905]]],
    ["Netmaker’s house / Home",[[301,904]]],
    ["Pilot’s cottage / Home",[[311,904]]],
    ["Chandler’s Jewels / Customers",[[351,938]]],
    ["Ferryman’s cottage / Home",[[345,911]]],
    ["Marigold Stores / Cargo",[[305,971]]],
    ["Marigold Stores / Cargo (second leaf)",[[306,971]]],
    ["Marigold Stores / Tally clerk",[[312,963]]],
    ["Harbour Warehouse / Freight",[[324,978]]],
    ["Harbour Warehouse / Freight (second leaf)",[[325,978]]],
    ["Harbour Warehouse / Dispatch",[[332,975]]],
    ["Harbour Office / Port business",[[290,997]]],
    ["Arrival", [[288,931]]],
    ["Ferry", [[289,973]]],
    ["Fishing stance", [[238,932]]],
    ["Lookout approach", [[293,930]]],
    ["Haverly gate", [[349,909]]],
    ["Four Fords gate", [[348,907]]],
    ["Monastery approach", [[351,927]]],
  ].map(([name, corners]) => {
    const path = [corners[0]];
    for (let i = 1; i < corners.length; i++) {
      const [endX, endY] = corners[i];
      let [x, y] = corners[i-1];
      while (x !== endX || y !== endY) {
        x += Math.sign(endX - x);
        y += Math.sign(endY - y);
        path.push([x, y]);
      }
    }
    return { name, corners, path };
  });
  // Preserve a character's location within a relocated parcel on the first load of an older save.
  function relocateSavedPoint(point) {
    if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isInteger)) return point;
    const [x, y] = point;
    const b = buildings.find(({ old: [left, top], w, h }) =>
      x >= left && x < left + w && y >= top && y < top + h);
    if (!b || (b.x === b.old[0] && b.y === b.old[1])) return point;
    return [x + b.x - b.old[0], y + b.y - b.old[1]];
  }

  function relocateRiverfrontPoint(point, expanded, includeApron) {
    if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isInteger)) return point;
    const [x,y] = point;
    for (const b of buildings) {
      const shift = riverSetbacks.get(b.id);
      if (!shift) continue;
      const [left,top] = expanded ? tile(b.x,b.y) : [b.x,b.y];
      const dx = x-left, dy = y-top, [moveX,moveY] = shift;
      const inside = dx>=0 && dx<b.w && dy>=0 && dy<b.h;
      const apron = includeApron && b.doors.some(d => {
        const east = d.side==='E', k = east ? dy : dx;
        return (east ? dx===b.w : dy===b.h) && k>=d.k && k<d.k+d.span;
      });
      if (inside || apron) return [x+moveX,y+moveY];

      // A previous outdoor position can now be inside the moved shell.
      // Use its public entrance for bodies as well as the returning player.
      if (dx>=moveX && dx<moveX+b.w && dy>=moveY && dy<moveY+b.h) {
        const [doorX,doorY] = b.doors[0].out;
        return [left+doorX-b.x+moveX,top+doorY-b.y+moveY];
      }
    }
    return point;
  }

  function migrateSlot(slot, expanded = false) {
    if (!slot || typeof slot !== 'object' || slot.tallyportLayout >= layoutRevision) return;
    function move(point, includeApron) {
      const measured = expanded || slot.tallyportLayout >= 1 ? point : relocateSavedPoint(point);
      return relocateRiverfrontPoint(measured, expanded, includeApron);
    }
    const interiorBack = slot.interior?.back;
    if (slot.pos) {
      const exteriorFallback = Array.isArray(slot.pos) && Array.isArray(interiorBack) &&
        slot.pos[0]===interiorBack[0] && slot.pos[1]===interiorBack[1];
      slot.pos = move(slot.pos, exteriorFallback);
    }
    if (slot.dungeon?.back) slot.dungeon.back = move(slot.dungeon.back);
    if (slot.deathPending?.at) slot.deathPending.at = move(slot.deathPending.at);
    if (interiorBack) slot.interior.back = move(interiorBack, true);
    for (const body of [slot.remains,...Object.values(slot.surfaceBodies||{})]) {
      if (body && typeof body === 'object') [body.x, body.y] = move([body.x, body.y]);
    }
    slot.tallyportLayout = layoutRevision;
  }

  // Surveyed furnishing placements for the pilot. A fitting owns its footprint
  // in the existing measured collision mask. Mounts reserve no floor cells.
  const pilot = {
    1: { Cellar: ['map', 4, 0], Ground: ['map', 7, 0], Upper: ['map', 4, 0] },
    2: { Ground: ['map', 5, 0] },
    3: { Ground: ['map', 11, 0], Upper: ['map', 7, 1] },
    4: { Ground: ['map', 9, 0], Upper: ['map', 7, 0] },
    5: { Ground: ['painting', 8, 0] },
    6: { Ground: ['painting', 5, 0], Upper: ['painting', 4, 0] },
    7: { Ground: ['map', 4, 0] },
    8: { Ground: ['painting', 2, 0] },
    9: { Ground: ['painting', 4, 0], Upper: ['painting', 3, 0] },
    10: { Ground: ['map', 5, 0] },
    11: { Ground: ['map', 10, 0] },
    12: { Ground: ['painting', 3, 0] },
    13: { Ground: ['map', 4, 0] },
    14: { Ground: ['painting', 2, 0] },
    15: { Ground: ['painting', 3, 0] },
    16: { Ground: ['map', 8, 0] },
    17: { Ground: ['map', 10, 5] },
    18: { Ground: ['map', 7, 0] },
  };
  const newFittings = {
    1: {
      Cellar: [['Archive desk', 3, 4, 2, 1], ['Vault chests', 7, 0, 2, 1, 'strongbox'], ['Deed crates', 7, 5, 2, 1, 'cargo']],
      Ground: [['Waiting bench', 5, 5, 2, 1], ['Ledger cabinet', 2, 0, 2, 1]],
      Upper: [['Reference shelf', 3, 0, 2, 1], ['Clerks’ desk', 3, 4, 2, 1], ['Ledger cabinet', 8, 5, 2, 1]],
    },
    2: { Ground: [['Settle', 5, 0, 2, 1]] },
    4: { Upper: [['Reference shelf', 9, 0, 2, 1, 'scrollShelf'], ['Instrument bench', 0, 4, 2, 1],
      ['Chart chest', 1, 7, 2, 1], ['Pilots’ desk', 8, 7, 2, 1], ['Settle', 10, 5, 2, 1]] },
    6: { Ground: [['Supper table', 4, 5, 1, 2, 'banquet'],
      ['Tea table', 6, 3, 1, 1]], Upper: [['Sea chest', 3, 3, 1, 1],
      ['Sea chest', 6, 5, 1, 1], ['Guest desk', 6, 0, 1, 1]] },
    9: { Upper: [['Settle', 5, 0, 2, 1]] },
    12: { Ground: [['Sea chest', 4, 0, 1, 1]] },
    13: { Ground: [['Settle', 1, 3, 2, 1]] },
    14: { Ground: [['Sea chest', 0, 1, 1, 1]] },
    15: { Ground: [['Tea table', 4, 0, 1, 1]] },
    16: { Ground: [['Splicing bench', 1, 7, 2, 1], ['Cargo supplies', 10, 7, 2, 1, 'cargo'],
      ['Ledger cabinet', 8, 0, 2, 1], ['Packing desk', 10, 0, 2, 1]] },
    17: { Ground: [['Splicing bench', 0, 6, 2, 1], ['Cargo supplies', 3, 0, 2, 1, 'cargo'],
      ['Cargo supplies', 10, 3, 2, 1], ['Packing desk', 6, 5, 2, 1], ['Ledger cabinet', 10, 8, 2, 1]] },
    18: { Ground: [['Ledger cabinet', 2, 0, 2, 1], ['Harbourmaster’s desk', 2, 4, 2, 1],
      ['Waiting bench', 9, 4, 2, 1], ['Dispatch desk', 7, 0, 2, 1], ['Chart chest', 9, 6, 2, 1]] },
  };
  // Rugs and lamps are visual layers. Chairs incorporated into a desk grouping
  // fit within its existing reservation so the walking aisle stays open.
  const roomDressing = {
    5: {Ground: {lamps:[[4,0],[9,0]],rugs:[[.65,.85,3.75,2.9],[5.65,.7,2.7,2.8],[9.7,.85,3.65,2.9],[6.4,4.2,3.2,2.25]]}},
    1: {
      Cellar: {lamps:[[4,0],[8,0]], rugs:[[3,3,2,1.1]]},
      Ground: {lamps:[[3,0],[9,0]], rugs:[[3.1,3.1,3.4,1.6]]},
      Upper: {lamps:[[5,0],[9,0]], rugs:[[3,3.1,2.8,1.55],[7.3,3.3,2.2,1.35]]},
    },
    2: {Ground: {lamps:[[2,0],[6,0]],rugs:[[3.6,.8,2.8,2.6]]}},
    3: {
      Ground: {lamps:[[5,0],[9,0]],rugs:[[10.1,3.25,2.3,2.15]]},
      Upper: {lamps:[[3,1],[8,1]]},
    },
    4: {Ground: {lamps:[[0,5],[6,0],[10,0]],rugs:[[6.6,4.5,2.8,2]]},
      Upper: {lamps:[[1,3],[7,0]], rugs:[[6.65,1.75,3.6,2.55],[8,6.25,2.8,1.45]]}},
    6: {
      Ground: {lamps:[[3,0],[5,0]], rugs:[[4.2,1.15,2.4,2.5]]},
      Upper: {lamps:[[2,0],[6,0]], rugs:[[2.28,4.37,1.5,1.65],[4.4,3.25,1.75,2.66]]},
    },
    16: {Ground: {lamps:[[6,0],[10,0],[0,5]], rugs:[[5.1,.85,2.3,1.5]]}},
    17: {Ground: {lamps:[[2,0],[7,0],[10,0]], rugs:[[8.85,6.6,2.2,1.4]]}},
    18: {Ground: {lamps:[[1,0],[5,0],[9,0]], rugs:[[.65,5.75,2.8,1.7],[6.3,3.65,3.3,1.85]]}},
  };
  for (const b of buildings) for (const floor of b.levels) {
    floor.dressing = roomDressing[b.id]?.[floor.name];
    floor.mount = pilot[b.id]?.[floor.name];
    floor.fit.push(...(newFittings[b.id]?.[floor.name] || []));
  }

  const tile=(x,y)=>geography.fromTownSurvey(1,x,y);
  // Final local study lots in world tiles. Retain legacy surveys for identity.
  const lots=new Map([
    [1,[975,2101]],
    [2,[986,2102]],
    [4,[966,2127]],
    [6,[990,2133]],
    [9,[980,2091]],
    [10,[968,2089]],
    [12,[967,2080]],
    [14,[1015,2114]],
    [15,[1007,2089]],
    [16,[966,2142]],
    [17,[987,2149]],
  ]);
  const shifts=new Map([[3,3],[5,-2],[10,-1]]);
  const moved=buildings.map(b=>{
    // The first two surveys still need the original dimensions and door bays.
    // Apply the trade lots in world coordinates only after those translations.
    if(b.refit){
      const {x,y,w,h,doors}=b.refit;
      return parcel(b.id,b.name,x,y,w,h,tile(...b.old),doors,b.levels,{seedSize:[b.w,b.h],signWallOffset:b.signWallOffset});
    }
    const [sx,sy]=riverSetbacks.get(b.id)||[shifts.get(b.id)||0,0];
    const [u,v]=tile(b.x,b.y);
    const [x,y]=lots.get(b.id)||townPlan.destination(1,u+sx,v+sy);
    const dx=x-u,dy=y-v;
    return {...b,x,y,old:tile(...b.old),doors:b.doors.map(d=>({...d,
      at:tile(d.at[0]+dx,d.at[1]+dy),out:tile(d.out[0]+dx,d.out[1]+dy),
    }))};
  });
  const nurseryTile=(dx,dy)=>tile(nurseryOrigin[0]+dx,nurseryOrigin[1]+dy);
  const nursery={
    beds:[1,4].flatMap(x=>[0,1,2].map(row=>({at:nurseryTile(x,row),row:row+1}))),
    fence:[0,5].flatMap(x=>[0,1,2,3].map(y=>nurseryTile(x,y))),
    reid:tile(312,930),
    stand:nurseryTile(3,2),
  };
  // World-tile centres. The path and its walkable verge share one survey.
  // Ground textures follow these bends when the terrain chunk is cached.
  const fountain={x:984,y:2114,diameter:4.35};
  const walks=[
    ["Chart walk",1.55,"cobble",[[965,2097],[968,2097],[972,2096],[974,2097],[978,2098],[982,2098]]],
    ["Stock lane",1.05,"cobble",[[974,2097],[974,2103],[974,2107]]],
    ["North walk",1.25,"cobble",[[977,2098],[978,2094],[977,2090],[979,2087],[983,2088],[987,2087],[990,2088]]],
    ["Netmakers’ path",1.4,"trail",[[965,2088],[968,2084],[971,2085],[973,2087],[976,2087],[978,2086],[979,2084]]],
    ["Infirmary path",1.4,"trail",[[987,2098],[988,2095],[987,2094],[988,2090],[987,2088]]],
    ["Court shortcut",1.4,"cobble",[[1017,2102],[1019,2100],[1020,2097],[1018,2093],[1015,2090],[1014,2088]]],
    ["Jewellers’ bend",1.65,"cobble",[[1017,2119],[1019,2119],[1021,2117],[1022,2114],[1021,2111],[1019,2110],[1017,2110]]],
    ["Smiths’ cut",1.75,"cobble",[[1018,2119],[1017,2121],[1014,2124],[1011,2125]]],
    ["Waterside",2,"trail",[[965,2123],[968,2124],[971,2125],[974,2124],[977,2124]]],
    ["Quay link",1.65,"cobble",[[967,2120],[970,2121],[975,2124],[978,2124]]],
    ["Anchor Lane",2.4,"cobble",[[1004,2125],[1003,2127],[1000,2130],[999,2133],[999,2135],[998,2137],[999,2139],[1004,2141],[1007,2140]]],
    ["Anchor steps",1.35,"cobble",[[993,2140],[995,2141],[998,2140],[999,2139]]],
    ["Sailors’ walk",1.7,"cobble",[[1013,2140],[1016,2140],[1018,2138],[1018,2134],[1018,2131],[1017,2128],[1014,2125]]],
    ["Warehouse road",2.35,"cobble",[[1004,2141],[1004,2144],[1002,2147],[1000,2150],[1000,2154],[1000,2156],[999,2158],[996,2159],[992,2159]]],
    ["Office walk",1.55,"cobble",[[963,2164],[963,2168],[964,2171],[964,2174],[963,2177],[961,2178],[957,2177]]],
    ["Landing fan",1.6,"quay",[[966,2111],[971,2110],[977,2111],[980,2112],[981,2113]]],
    ["Market fork",1.35,"quay",[[984,2110],[984,2109],[987,2108],[989,2107]]],
    ["River walk",1.5,"quay",[[987,2113],[989,2112],[991,2110]]],
    ["Market bend",1.65,"quay",[[983,2116],[981,2117],[978,2120],[977,2123],[978,2124]]],
    ["Freight pitch",1.45,"cobble",[[979,2132],[979,2135],[977,2137],[973,2137],[968,2136]]],
    ["Ferry alley",1.4,"cobble",[[979,2144],[979,2150],[979,2151],[977,2152],[972,2152],[965,2153]]],
  ].map(([name,width,material,points])=>{
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),margin=width/2+1;
    return {name,width,material,points,bounds:[Math.min(...xs)-margin,Math.min(...ys)-margin,
      Math.max(...xs)+margin,Math.max(...ys)+margin]};
  });
  const streets=roads.map(([name,x,y,...details])=>[name,...tile(x,y),...details]);
  // Only clear the land needed by each swept path. Keep existing quay, steps
  // and square materials intact at junctions.
  const claimed=new Set();
  for(const [,x,y,w,h] of streets)for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++)claimed.add(v*65536+u);
  for(const {name,width,points} of walks){
    const radius=width/2+.06;
    for(let k=1;k<points.length;k++){
      const [x,y]=points[k-1],[u,v]=points[k],dx=u-x,dy=v-y;
      for(let i=Math.floor(Math.min(x,u)-radius);i<=Math.max(x,u)+radius;i++){
        for(let j=Math.floor(Math.min(y,v)-radius);j<=Math.max(y,v)+radius;j++){
          const key=j*65536+i;
          if(claimed.has(key))continue;
          const t=Math.max(0,Math.min(1,((i-x)*dx+(j-y)*dy)/(dx*dx+dy*dy)));
          if((i-x-dx*t)**2+(j-y-dy*t)**2>radius*radius)continue;
          claimed.add(key);
          streets.push([name,i,j,1,1,'lane']);
        }
      }
    }
  }
  const feature=([name,x,y])=>[name,...tile(x,y)];
  const walk=spurs.map(({name,corners,path})=>{
    const project=([x,y])=>tile(x,y);
    return {name,corners:corners.map(project),path:path.map(project)};
  });
  return {buildings:moved,roads:streets,walks,fountain,nursery,fixtures:fixtures.map(feature),anchors:anchors.map(feature),
    spurs:walk,migrateSlot,layoutRevision,core:[...tile(294,909),53,36],tileMetres,slabMetres:.25};
})(typeof module==='undefined'?Geography:require('./geography'),
   typeof module==='undefined'?PilgrimageTownPlan:require('./pilgrimage_town_plan'));
if (typeof module !== 'undefined' && module.exports) module.exports = TallyportPlan;
