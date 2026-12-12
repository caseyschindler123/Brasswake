/* Floor survey in planning bays. Each character represents a 2 × 2 or 3 × 3 bay.
   A return, B descent or terminal court, g shortcut, v control, s secret,
   h concealed opening, c cache, l note, q SQL record, K main landmark,
   k secondary landmark, X solid cover, = deck, ~ deep water or drop,
   ! hazardous ground, + open shaft or pale daylight, . ordinary ground.
   Digits identify encounter areas in arrival-to-depth order. */
const DungeonDiagonalPlans = [
 [
  ['The loading bays open onto a cargo basin. The suspended cradle is visible down the first loading lane.', 3.8, 3.6, `
   A...      c.
   ....      h#
   .1..     .s
   .X.2=g==....
   ....~~~~.3....
   .k..==~~.K..l.
   ..3.~==~.4..q.
   ...X~~~~..5..v
   ..2.~~~~....##
   ....======....
     .4...X...6.B
  `],
  ['Two bonded quays handle the flooded stores. A brake across the basin works the old gangway.', 4.4, 4.2, `
   A..      ...B
   ....g====v...X
   .1..~~~~~~.7..
   .X..~~~~~~.6..
   .2..~K~~~~.5.k
   ....~~!!~~....
   .3..~~~~~~.4..
   ..l.k..=.....s.
    ..X.........h#
          ....##c.
  `],
  ['The court kept the cargo hearings above the water line. Cross the witnesses’ dais or follow the wall.', 5.2, 4.7, `
        A...
        .1..
    ...g.v2...
    ..3~~~~.4...
    .l.~~K~....X
    .k.~~=~.5...
    ...=====..6.
    X.7..B....s.
     ....    #h#
             .c.
  `],
  ['The keel catches the light before the bell platform. Dry ribs screen the deep boss.', 6.6, 5.3, `
   A...
   ..1.g..2...  .c
   .X.~~~~...3..s.
   .k.~~K~..X..v.
   ..4.~~==..5...
   l...~~~..6...=
   ..X...=.......=
   ...7...X...8...
      ...!..B....
  `],
 ],
 [
  ['The gatehouse straddles the control channel. Two bridges serve the wheel and story court.', 5.8, 3.9, `
   A...1..2........
   ....==..=..=..g
   ~~~~==~~=~~=~~=
   ~K~~==~~=~~=~~=
   ~~~~==~~=~~=~~=
   .3...4...5...v.
   ..l..X...X....6.
      .q...7.B.s.c
  `],
  ['Service galleries alternate between the moving water and machinery. The return lock is at the upper bank.', 4.4, 5, `
   A...g==v.....c
   ..1.~~~~~..s..
   .X..~~K~~.7..k
   .2..~~~~~.6...
   ....===~~.....
   .3..~~=~~.5...
   ....~~~~=.X...
   .l....4.==....
     .X......B..
  `],
  ['The reservoir banks curve around a broad rooted island. The descent is near the pump apron.', 8, 5.1, `
      A...
     .1...2..
    ..k~~~......
   ...~~K~~..l.X.
   .3.~~...=....4.
   ...=..5.~~.6...
    ..~~~..~~..s.
     ..~~~~~~..c
      .......gv.
       ..7..B#.
  `],
  ['The black weir spans the whole spillway. Sheltered pier faces give the approach to the boss cover.', 9, 6, `
   A..1...g2...k....
   .l..=~~=~~~~..s.c
   .X..=~~=~K~~.3..
   ....=~~=~~~~...4.
   ..5.=~~=~~~~.v..
   ....=~~=====....
   ..6...X.....7...
        ....8...B..
  `],
 ],
 [
  ['The heron tomb opens off a short avenue. A roof fall lights the gathering chamber ahead.', 2.4, 2.85, `
          .c
          .s
     .k.  .+.
     .3....2...
     .X..K+....
     .  .4.....
   A.1.....X.l.
     .  .5.B.6.
     . .X....v.
     ....g.....
  `],
  ['The centre aisle gives onto the royal niche. A pair of short family wings frame the keeper.', 3.6, 3.25, `
      .k. .c..
      .3. .s..
   A.1.2...4...B
   ..X...K....q.
   .....5..X....
   .l.   .6..7..
   ..    ...X.v.
   ..g..........
  `],
  ['The ceiling opens above a shared burial court. The eastern tombs sit beyond the collapsed lintel.', 4.4, 3.9, `
      .A..
    ..1....  .c
    .X.+.....s.
   .2.+++..3...
   .l.+K+....X.
   ......4....B
   .5.  .6.....
   ..g.    .7.v
     ...k......
  `],
  ['Low ossuary bays give way to the bier court. A column on each approach breaks the Pallbearer’s sightline.', 2.9, 4.2, `
   .k.  .X..c.
   .2.  .6..s.
   ..X........
   A.1...3..K.B
   ...X....X.g#
   .l......4.v.
    .5.....7...
     ..8.......
  `],
 ],
 [
  ['A root crown spans two clearings. The stream follows the slope while the high path skirts the bank.', 5.5, 3.6, `
       .c...
     ...s...4.
    .3..k~~....
   ...K~~~~~~.5.
   A.1..~~~=~...
   ..2.=~~~=.6.B
    .l..~~.....v
     .....g.....
       .X......
  `],
  ['The silk galleries occupy lobes between the roots. Look through the exposed gap to the brood chamber.', 4.1, 4, `
      .A..
    ....1.gk.
    .l..~~..2....
   ..X...~...3.X..
    .4..K~~~...s..
     .X..==~.....c
    .....~~..v...
    ..5.........B
      ..6.....7.
  `],
  ['The limestone throat narrows and then releases into the wyrm’s clay bowl.', 7, 5.2, `
    A...1..
       ...2..k
         ..3..
    .c...X.~~....
    .s.4..g~~~...
    ..X...~~~K..B
    .5....=~...6.
     ..l....7.v..
       ..........
  `],
  ['Taproot chasm exposes the undercut bank. Narrow dry ledges reconnect under the great root.', 9, 7.2, `
    A...1...2....
     ....~~~..k..
   .c.s.~~~~~~.3.
   .....~~K~~~...
    ..4.~~~~~=...
     ....=~~~....
    .l..~~..5#X..
    ...6...v.g.B.
       ......#7.
  `],
 ],
 [
  ['The quenching floor is broad and cool. The service staircase sits in the hoist-house recess.', 4.6, 4.1, `
   A....1.......B
   .X...2..K..7..
   .l.~~~~~~~....
   ...~~=~~~~.6..
   .3....=..4....
   .X.~~~!~~~XX..
   ...~~==~~~....
   .c.s..5..g.v..
  `],
  ['The casting floor wraps a rectangular furnace. Two bridges tie the high deck to the workers’ apron.', 7.6, 5, `
   A..1....2.g....
   ..k.===...#===v
   .l..=!!!!!.=...
   .3..=!!K!!.=..4
   ..X.=!!!!!.=...
   ....=!!!!!.=..B
   .5..===....=...
   ...s..c....6.7.
  `],
  ['The air route runs through brick bellows rooms. The inspection wing allows a shorter retreat past the vents.', 4.5, 4.6, `
       .c.s...
   A.1..X..3...
   .l...2....4..
     ....!!..X..
     .K..!!..v..
   .5g..=..6....
   ..X..=......B
   ....q....7...
  `],
  ['An open crucible has a central poured lip and a broad inspection apron around the deep boss.', 8, 6.4, `
   A..1....g.2...
   ..X.!!!!!!!.k.
   .l..!!K!!!!..3
   .4..!!!!!!!...
   ....=!!!!!....
   .5..=======..B
   .c.s...X...v..
      ..6.....7..
  `],
 ],
 [
  ['From the survey cleft the split geode is visible across the still pool. Both shores reach the ring stair.', 7.5, 4.1, `
   A...1g..2......
    ...X...k...3..
     ..~~~.K~.....
    .l.~~~~~~~.4..
   ....~~~~=~~....
   .s..~~~~==...X.
   .c..5...=.B.6.v
    ......=..7....
      ..........
  `],
  ['Two resonance halls meet at a narrow fault. The silent shelf hides a chime among lower mineral fans.', 9, 5.1, `
   A....1..2..
   ..k..X.....
    .....g3...
      ..K...
        ....
     ....4...5..
    ..X.......B..
   .c.s.l.....v..
    ..........6.
  `],
  ['A cold well folds two dry rims toward the sentinel’s shelf. Wet stone and reflection mark the false door.', 8.5, 6.2, `
     A...1....
    .......2...
   ..l.~~~~~~...
   .3..~K~~~~...4
   ....~~~===....
   .q..=~~~~~..B.
   .5..=~~~~~....
   ..v.g....6....
     ...X..7.s.c
  `],
  ['Dark shale gives way to a bright seam. Loose splinters screen the upper prism bank and the deep boss.', 10.2, 6.9, `
   A.1...
    ...2.X.....
     ...!...k.....
     ....!..K..3...
    ...4.g==~......
    .l...~~~~...5..
   .c.s....X.....B.
    ......6.....v..
       .....7....
  `],
 ],
 [
  ['The sled gallery hugs a fissure between the stores and sheltered dark rock.', 4.8, 3.8, `
   A..1g.k...  .c
    ..X...2..  .s
     ..~K~...  ..
     ..~~~.....3.
    ...=~~.4.....
   .l...~~...X...
   ....5......v.B
     .......6....
  `],
  ['Strong ice shelves line the cistern. A chain fixes the only deck across the centre of the drop.', 7.8, 5.2, `
   A...1...2...k..
   ..X..~~~~~~~~..
   .l...~~~~~~~~.3
   .q...~~~K~~~~..
   .4....=~~~~~~..
   ......=========
   ..c.s.~~~~~~~.5
    ..6.~~~....vgB
      .......7...
  `],
  ['Wind cuts a stepped route along the ravine. The upright frozen cascade marks the return turn.', 6, 6, `
    A...1....
     ....2.....
      ~~~....3...
     ~~K~~~~....4.
    ~~~~~~~~==....
   ..5.~~~~~~...X.
   .......6.~..gv.
   .c.s.l...=.....
     .......7..B.
  `],
  ['The winter court opens behind a narrow fissure and exposed snow benches.', 8.5, 7, `
   A..1.
    ....
     ....g...2..
    .....~~K~....
   .3...~~~~~.....
   ...X..~==..X...
   .l.....4.....B.
   .5...X.....v...
    .c.s...6.....
  `],
 ],
 [
  ['A public reading court surrounds the brass catalogue. Map references and repairs have short lateral wings.', 4.6, 3.9, `
     .3.k.  .B..
   A.1.......7..
   ....X..X.....
   ..2....K.....
   .l...X...X.6.
   .........4#g#
   .c.s...5...v.
      .........
  `],
  ['Short deed aisles face a shared cross aisle. The lifting grille gives copyists a guided route back.', 3.6, 4, `
   A..1..g2....B.
   ....X..X....7.
   .l..X..X....v.
   .3.........6..
   ....X..X.X....
   .4..X..X.X....
   ......5.......
      .k.K..s.c
  `],
  ['The red desk bridges public access and the permit shelves. A short staff wing hangs above the reading floor.', 4, 4.6, `
   A...1.....2.
   .X.....X....
   .l..K..3..v.
   ....4.....g#
   .q.......X..
   .5....=.....
    ...X.....6.
    .c.s...7...
        .....B.
  `],
  ['The old charter store has a supervised custody court. The borrower’s collection occupies the quiet side wing.', 5.6, 4.9, `
   A..1..g2..k..
   ..X.X.#...X..
   .l....3K.....
   .X....X....B.
   ..4..=..X....
   .....=....5v.
   .............
   .c.s..X....6.
  `],
 ]
];

/* Expanded plans describe tile ranges [x,y,width,height]. Shapes are painted in
   order, so a dock can cross a water cut and a wall can interrupt a sightline.
   Stops and spawn homes are measured tile coordinates. Packs belong to a
   named district, and an individual home never moves when another is added. */
DungeonDiagonalPlans.expansion = {
  '1:0': {
    w:94,h:66, purpose:'A straight ropewalk splits two freight circuits. Cross the loading basin or circle behind the storehouses.',
    shapes:{
      '.':[[6,4,14,17],[12,17,16,36],[6,29,26,31],[26,8,21,20],
        [25,29,46,10],[43,7,41,19],[64,17,23,35],[56,37,31,23],
        [10,51,55,10],[31,10,8,45],[24,22,11,7],[76,47,11,13],[50,6,11,10],[83,25,7,18]],
      '~':[[39,23,25,15],[39,38,22,13],[25,42,9,9],[69,9,11,9]],
      '=':[[38,30,29,5],[33,44,6,6],[38,50,24,4],[68,15,14,3],[61,40,5,7]],
      'X':[[10,27,9,2],[6,42,8,3],[21,35,7,4],[27,15,4,6],[41,12,8,3],
        [68,23,6,4],[80,22,4,5],[67,39,4,8],[74,46,8,3],[44,55,7,2],[64,54,6,3],[46,32,2,3],[51,6,2,10],[59,6,2,10],[53,14,2,2],[57,14,2,2],[51,6,10,1]],
      'K':[[47,26,6,4]],
    },
    marks:{A:[10,4],B:[83,58],g:[46,30],h:[55,14],s:[50,17],v:[73,34],c:[56,9],l:[77,51],q:[71,50],k:[14,22],T:[82,52],N:[79,53]},
    entries:{cache:[44,10],locked:[85,26],refuge:[11,57]},
    districts:[
      {id:'rope-bins',name:'Rope Bins',anchor:[16,35],retreat:[22,25],packs:[
        [['b101',15,34],['b101',18,34],['b103',16,37]],
        [['b101',9,36],['b103',10,39],['b101',11,35]],
        [['d11',14,45],['b101',15,48],['d11',17,46]]]},
      {id:'warehouse',name:'Tar Warehouse',anchor:[35,18],retreat:[38,29],packs:[
        [['b101',36,12],['b101',38,11],['b103',39,14]],
        [['d11',31,23],['d11',32,20],['b103',33,22]],
        [['b103',43,19],['d11',46,19]]]},
      {id:'salt-landing',name:'Salt Landing',anchor:[23,49],retreat:[38,57],packs:[
        [['b103',24,44],['b101',21,46],['b103',22,43]],
        [['b103',25,52],['b101',26,54],['b101',28,53]],
        [['d11',34,49],['b103',35,47]]]},
      {id:'crane',name:'Crane Footing',anchor:[76,32],retreat:[57,32],packs:[
        [['d11',67,28],['b101',66,30],['d11',70,30]],
        [['d11',77,27],['b103',79,29],['b101',77,30]],
        [['d11',85,36]]]},
      {id:'watch',name:'Watch Post',anchor:[76,54],retreat:[61,48],packs:[
        [['b103',74,42],['b101',77,43],['b103',80,41]],
        [['d11',73,55],['b101',75,52],['d11',77,53]],
        [['b103',82,45]]]},
    ],
  },

  '1:1': {
    w:120,h:88,purpose:'Bonded quays run beside the flooded customs yard. Two timber crossings join the public quay and an old chain locker branches from the dry end.',
    shapes:{
      '.':[[5,7,25,18],[12,19,29,50],[8,30,28,27],[10,54,35,26],[30,68,43,11],
        [49,62,27,18],[76,10,36,28],[79,30,32,44],[70,67,45,11],[93,68,19,15],
        [38,9,39,14],[46,12,23,23],[65,25,21,19],[64,45,18,18],[93,7,20,17]],
      '~':[[38,25,18,46],[56,34,18,29],[73,41,11,20],[22,37,10,15],[98,40,13,11],
        [62,68,13,9],[74,23,5,17]],
      '=':[[36,21,43,4],[34,59,48,4],[53,24,4,8],[73,34,8,4],[59,66,9,4],[69,75,11,3],[19,44,16,4]],
      'X':[[14,20,9,2],[26,23,3,11],[11,40,8,5],[19,51,5,4],[12,64,9,3],[27,60,3,8],
        [43,13,5,6],[51,25,2,8],[57,19,2,2],[57,23,2,2],[57,15,2,4],[57,25,2,8],
        [76,18,7,3],[85,28,4,8],[95,30,3,8],[103,32,9,3],[80,48,9,3],
        [98,52,3,9],[105,57,6,4],[81,64,4,8],[96,65,14,3],[53,71,5,6],
        [103,7,2,10],[113,7,2,10],[105,7,8,2],[105,15,3,2],[110,15,3,2]],
      'K':[[55,39,8,8]],
    },
    marks:{A:[9,7],B:[107,81],g:[57,21],h:[108,15],s:[106,19],v:[75,22],c:[110,11],
      l:[40,73],k:[[96,57],[32,70]],L:[91,62]},
    entries:{cache:[33,26],locked:[104,69],refuge:[38,72]},
    districts:[
      {id:'bonded-quay',name:'Bonded Quay',anchor:[20,33],retreat:[12,16],packs:[
        [['d11',14,28],['l04',13,31],['b104',17,30]],
        [['l04',20,34],['l04',23,35],['b104',21,32]],
        [['d12',32,36],['d12',32,40]],
        [['b104',32,49]]]},
      {id:'cargo-sheds',name:'Cargo Sheds',anchor:[24,63],retreat:[37,67],packs:[
        [['l04',13,55],['l04',16,57],['b104',14,58]],
        [['cove-sentry',21,61],['l04',22,63]],
        [['d12',23,73],['d12',26,72]],
        [['b104',15,71],['b104',14,74]]]},
      {id:'customs-yard',name:'Customs Yard',anchor:[67,27],retreat:[42,23],packs:[
        [['l04',48,11],['l04',51,12],['b104',53,13]],
        [['b104',53,27],['b104',56,31]],
        [['d12',64,19],['d12',66,18]],
        [['l04',68,27],['b104',70,29]]]},
      {id:'brake-house',name:'Brake House',anchor:[91,33],retreat:[82,24],packs:[
        [['l04',83,13],['l04',85,15],['b104',85,12]],
        [['d12',90,24],['d12',93,25]],
        [['b104',99,28],['b104',100,30]],
        [['l04',91,43],['d12',94,44]]]},
      {id:'chain-locker',name:'Chain Locker',anchor:[102,70],retreat:[84,77],packs:[
        [['barnacle-warden',104,54],['d12',106,55]],
        [['d12',93,57],['b104',92,55]],
        [['l04',100,71],['l04',102,73],['b104',99,74]],
        [['d12',65,65],['d12',65,77]]]},
    ],
  },
  '1:2': {
    w:108,h:100,purpose:'The drowned hearing court has three wide spokes around the dais. A dry outer gallery links the records, crypt and bailiff rooms.',
    shapes:{
      '.':[[9,9,20,27],[24,12,45,18],[61,15,29,16],[83,19,17,29],[90,40,12,43],
        [71,65,28,19],[62,75,30,18],[32,76,44,15],[13,64,26,23],
        [9,38,24,32],[5,26,21,22],[26,26,14,16],[31,31,31,13],
        [37,43,35,25],[30,63,33,19],[60,49,32,25],[66,30,14,23],[83,87,12,9]],
      '~':[[33,28,15,10],[38,39,23,13],[66,30,14,12],[71,42,19,11],
        [25,49,14,10],[29,59,11,13],[44,67,15,13],[66,67,18,10],[75,78,14,7]],
      '=':[[35,32,17,4],[40,49,24,4],[66,41,5,15],[27,59,21,4],
        [47,76,4,9],[65,65,20,4],[83,79,12,5],[85,50,7,9]],
      'X':[[14,17,8,3],[23,21,3,14],[13,30,3,7],[13,45,11,3],[11,57,7,3],[17,68,3,9],
        [31,19,3,7],[43,18,8,3],[58,18,2,6],[58,26,2,12],[58,15,2,3],[50,37,7,3],
        [64,23,5,4],[73,18,3,7],[84,29,10,3],[83,40,4,5],[92,52,3,5],
        [91,64,5,4],[80,69,4,8],[70,84,3,5],[62,81,3,5],[25,79,5,3],[35,69,3,6],
        [43,56,3,7],[51,59,6,3],[62,55,4,8],[66,56,3,6],[74,57,5,3],
        [86,85,2,6],[89,85,5,2],[79,15,2,9],[90,12,2,12],[79,12,13,2],[81,22,4,2],[87,22,3,2]],
      'K':[[52,42,6,6]],
    },
    marks:{A:[15,9],B:[92,94],g:[58,24],h:[85,22],s:[84,26],v:[61,25],c:[86,17],
      l:[35,86],k:[45,55],L:[83,86]},
    entries:{cache:[29,17],locked:[15,73],refuge:[55,88]},
    districts:[
      {id:'witness-aisle',name:'Witness Aisle',anchor:[30,29],retreat:[16,15],packs:[
        [['wreck-diver',18,26],['wreck-diver',19,29],['bell-wraith',17,28]],
        [['drowned-bailiff',28,35],['wreck-diver',28,38]],
        [['bell-wraith',35,23],['bell-wraith',38,24],['wreck-diver',36,22]]]},
      {id:'writ-rooms',name:'Writ Rooms',anchor:[54,24],retreat:[45,15],packs:[
        [['wreck-diver',44,26],['wreck-diver',47,27],['bell-wraith',46,25]],
        [['drowned-bailiff',53,22],['drowned-bailiff',54,24]],
        [['bell-wraith',55,34],['bell-wraith',57,36],['wreck-diver',54,35]]]},
      {id:'chapel-crypt',name:'Chapel Crypt',anchor:[14,61],retreat:[23,64],packs:[
        [['bell-wraith',15,53],['bell-wraith',18,55],['wreck-diver',16,54]],
        [['bell-wraith',12,65],['bell-wraith',14,66]],
        [['drowned-bailiff',22,73],['wreck-diver',23,76],['wreck-diver',24,72]]]},
      {id:'dais',name:'Dais Approach',anchor:[49,58],retreat:[42,67],packs:[
        [['drowned-bailiff',44,52],['wreck-diver',45,54]],
        [['bell-wraith',52,53],['bell-wraith',55,54],['wreck-diver',53,55]],
        [['drowned-bailiff',59,64],['drowned-bailiff',60,66],['bell-wraith',62,65]]]},
      {id:'bailiffs-court',name:'Bailiff’s Court',anchor:[90,43],retreat:[97,33],packs:[
        [['drowned-bailiff',86,35],['wreck-diver',86,37],['wreck-diver',88,36]],
        [['bell-wraith',96,43],['bell-wraith',98,45],['wreck-diver',95,46]],
        [['drowned-bailiff',97,59],['drowned-bailiff',98,61],['bell-wraith',96,62]]]},
      {id:'penalty-gallery',name:'Penalty Gallery',anchor:[76,86],retreat:[58,88],packs:[
        [['drowned-bailiff',40,81],['wreck-diver',41,83],['wreck-diver',43,82]],
        [['bell-wraith',60,75],['bell-wraith',62,76],['wreck-diver',60,77]],
        [['drowned-bailiff',76,86],['drowned-bailiff',77,88],['bell-wraith',75,89]]]},
    ],
  },
  '1:3': {
    w:160,h:112,purpose:'Three broken hulls divide the inner dock. A high promenade reaches the Admiral without crossing the hunting shores.',
    shapes:{
      '.':[[7,4,20,17],[13,17,33,40],[30,13,56,20],[79,13,43,17],[114,13,33,47],
        [24,36,15,49],[37,62,52,23],[35,74,28,24],[61,79,35,17],[86,67,53,34],
        [118,52,25,25],[87,51,22,20],[59,31,22,37],[43,44,21,22],[105,32,14,24],
        [123,89,21,15],[139,72,9,11],[19,51,15,23],[39,28,16,13],[93,26,18,13]],
      '~':[[36,34,23,28],[81,32,25,20],[80,54,8,13],[49,70,30,12],[65,85,19,10],
        [115,67,12,18],[96,82,28,15],[129,66,11,12],[139,40,8,12],[21,78,12,10]],
      '=':[[44,40,18,4],[79,40,14,4],[79,80,19,5],[114,71,16,4],[118,90,16,5],
        [96,94,23,4],[79,55,10,4],[40,75,20,5],[97,50,9,10],[53,55,8,4]],
      'X':[[18,23,14,3],[32,16,3,12],[29,43,8,3],[46,20,6,4],[58,24,7,4],
        [60,33,3,6],[63,46,9,4],[71,53,4,9],[54,64,5,10],[40,86,12,3],
        [71,75,9,4],[88,71,5,7],[99,63,8,2],[108,57,3,8],[111,77,3,7],
        [130,78,11,3],[95,89,3,8],[124,59,7,4],[140,56,4,7],[120,30,3,10],
        [120,45,8,3],[131,17,3,11],[135,84,8,3],[67,13,2,11],[67,26,2,7]],
      'K':[[54,32,5,6],[73,34,5,6],[106,85,7,6]],
    },
    marks:{A:[11,4],B:[139,22],g:[67,24],h:[45,16],s:[43,18],v:[73,17],c:[49,14],l:[21,14],q:[70,29],k:[29,51],T:[141,22]},
    entries:{cache:[49,14],locked:[136,94],refuge:[78,46]},
    districts:[
      {id:'anchor-beach',name:'Anchor Beach',anchor:[25,34],retreat:[21,19],packs:[
        [['anchor-crab',20,31],['anchor-crab',22,33],['anchor-crab',24,31]],
        [['wreck-siren',26,36],['wreck-siren',29,36]],
        [['keelbreaker',26,48],['anchor-crab',24,51],['anchor-crab',23,47]]]},
      {id:'riven-bow',name:'Riven Bow',anchor:[43,30],retreat:[31,22],packs:[
        [['anchor-crab',41,19],['anchor-crab',42,22],['anchor-crab',40,22]],
        [['wreck-siren',46,31],['wreck-siren',50,30],['anchor-crab',48,32]],
        [['keelbreaker',44,42],['anchor-crab',45,40],['anchor-crab',46,41]]]},
      {id:'siren-shoals',name:'Siren Shoals',anchor:[66,58],retreat:[78,45],packs:[
        [['wreck-siren',65,37],['wreck-siren',66,39]],
        [['wreck-siren',68,51],['wreck-siren',65,53],['anchor-crab',67,55]],
        [['wreck-siren',63,61],['wreck-siren',66,63]],
        [['keelbreaker',75,65],['anchor-crab',78,64],['anchor-crab',79,66]]]},
      {id:'copper-hold',name:'Copper Hold',anchor:[50,82],retreat:[36,81],packs:[
        [['anchor-crab',43,70],['anchor-crab',45,72],['anchor-crab',42,74]],
        [['keelbreaker',51,82],['wreck-siren',49,84]],
        [['anchor-crab',46,92],['anchor-crab',49,93],['anchor-crab',51,92]]]},
      {id:'broken-bell',name:'Broken Bell',anchor:[88,87],retreat:[98,74],packs:[
        [['anchor-crab',68,83],['anchor-crab',70,83],['anchor-crab',72,83]],
        [['wreck-siren',85,81],['wreck-siren',88,84],['anchor-crab',86,85]],
        [['keelbreaker',91,93],['anchor-crab',88,93],['anchor-crab',90,95]]]},
      {id:'toll-wreck',name:'Toll Wreck',anchor:[113,48],retreat:[116,35],packs:[
        [['wreck-siren',107,37],['wreck-siren',108,40]],
        [['anchor-crab',113,44],['anchor-crab',114,46],['anchor-crab',110,46]],
        [['keelbreaker',116,57],['wreck-siren',114,59]]]},
      {id:'leviathan-trench',name:'Leviathan Trench',anchor:[131,86],retreat:[114,81],alternate:[141,65],find:{species:'keelbreaker',name:'Leviathan’s Copper Tag',rate:500},packs:[
        [['keelbreaker',113,73]], [['keelbreaker',125,72]], [['keelbreaker',129,80]],
        [['keelbreaker',142,74]], [['keelbreaker',146,79]], [['keelbreaker',132,83]],
        [['keelbreaker',131,89]], [['keelbreaker',137,99]], [['keelbreaker',128,101]],
        [['wreck-siren',107,95],['wreck-siren',109,96]],
        [['wreck-siren',124,96],['wreck-siren',121,99]]]},
      {id:'admirals-dock',name:'Admiral’s Dock',anchor:[136,34],retreat:[145,30],packs:[
        [['anchor-crab',124,22],['anchor-crab',126,24],['wreck-siren',125,26]],
        [['keelbreaker',131,33],['anchor-crab',129,34],['wreck-siren',132,35]]]},
    ],
  },
};

// The bundle loads these regional modules before the measured register.
const measuredRegions = [
  typeof DungeonPlansMarsh === 'undefined' ? require('./dungeon_plans_marsh') : DungeonPlansMarsh,
  typeof DungeonPlansForge === 'undefined' ? require('./dungeon_plans_forge') : DungeonPlansForge,
  typeof DungeonPlansHalls === 'undefined' ? require('./dungeon_plans_halls') : DungeonPlansHalls,
];
for(const region of measuredRegions)Object.assign(DungeonDiagonalPlans.expansion,region.expansion);

if (typeof module !== 'undefined') module.exports = DungeonDiagonalPlans;
