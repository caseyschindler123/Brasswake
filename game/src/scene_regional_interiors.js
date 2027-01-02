  // Atlas indices 20–27 are regional trade workstations. Frame and floor
  // selections are independent so the same work can happen in a different room.
  const regionalTrade = [0,9,20,21,22,23,24,25,26];
  const regionalInteriorsByUse = {
    bank: [['desk','cabinet','vault','bench'],'chart','runner'],
    casino: [['settle','chest'],'painting',null],
    civic: [['trade','bench','cabinet','reader','mapChest'],'chart','runner'],
    palace: [['dais','publicBench','publicBench','publicBench','publicBench',
      'council','reader','mapChest','archive'],'painting','runner'],
    guild: [['trade','desk','bench','cabinet','mapChest'],'chart','runner'],
    tavern: [['dining','hearth','settle'],'painting','rug'],
    inn: [['dining','hearth','settle','tea'],'painting','runner'],
    work: [['trade','cargo','bench','chest'],'chart',null],
    shop: [['cabinet','trade','chest'],'chart',null],
    healer: [['cabinet','settle','desk','chest'],'painting','rug'],
    dojo: [['bench','cabinet','gear','chest'],'chart',null],
    stable: [['cargo','bench','gear','chest'],'chart',null],
    cartographer: [['chartTable','cabinet'],'chart','rug'],
    architect: [['trade','cabinet'],'chart','runner'],
    temple: [['bench','cabinet','bench','reader'],'painting','runner'],
    warehouse: [['cargo','desk','cabinet','cargo','bench'],'chart',null],
    house: [['bed','chest'],'painting','rug'],
    cottage: [['chest','settle'],'painting',null],
  };
  const regionalUpperByUse = {
    tavern: [['bed','bedside','chest'],'painting','rug'],
    healer: [['cabinet','bench','chest'],'painting','runner'],
    bank: [['vaultStack','reader','archive','vault','mapChest'],'chart','runner'],
    dojo: [['cabinet','desk','bench'],'chart','runner'],
    casino: [['cabinet'],'painting','runner'],
  };
  const regionalCivicUpper = [null,null,
    [['trade','cargo','bench','trade','chest'],'chart',null],
    [['trade','desk','archive','cargo','mapChest'],'chart','runner'],
    [['bed','chest','bench','bed','gear'],'painting','rug'],
    [['trade','vault','desk','trade','vaultStack'],'chart',null],
    [['reader','archive','archive','archive','reader','cart','mapChest'],'chart','runner'],
    [['trade','gear','mapChest','reader','hearth','gear','bench'],'chart','rug'],
    [['reader','archive','vault','mapChest','archive','desk'],'chart','runner'],
  ];
  const regionalCivicGround = {
    2:[['trade','cargo','bench','chest'],'painting',null],
    3:[['trade','desk','cabinet','bench'],'chart','runner'],
    4:[['gear','settle','bench','chest'],'chart','rug'],
    5:[['trade','vault','cabinet','desk'],'chart',null],
    6:[['reader','cabinet','cart','mapChest'],'chart','runner'],
    7:[['chartTable','hearth','settle','gear'],'chart','rug'],
  };
  const civicGroundPurpose=['','Exchange cargo and record harbour traffic','Sort and bundle marsh reeds',
    'Weigh and register fleece lots','Rest between crossings and repair harness','Receive and secure ore samples',
    'Receive readers and move the collections','Warm travellers and record the weather','Receive petitions and hear the council'];
  const roomPurpose={bank:'Count deposits and consult account records',casino:'Play cards and wait for an open seat',
    guild:'Speak to the Circle master and ask about the Trials',palace:'Receive petitions and hear the council',
    tavern:'Eat supper and sit by the fire',inn:'Receive travellers and serve meals',work:'Work at trade benches and sort tools',
    shop:'Consult samples and sort stock',healer:'Treat patients and prepare supplies',dojo:'Train and consult lesson notes',
    stable:'Tend horses and store tack',cartographer:'Read route charts and consult maps',architect:'Review building plans and survey notes',
    temple:'Gather for services and read in quiet',warehouse:'Receive and tally freight',house:'Rest and work at home',cottage:'Rest and store household goods'};
  const upperPurpose={tavern:'Prepare a room for an overnight guest',healer:'Rest and tend patients',
    bank:'Check stored ledgers and secure deposits',dojo:'Copy lessons and store training equipment',casino:'Read the tables and wait to play'};
  const regionalHomeDesigns = [
    [['chest','tea'],'painting','rug'], [['settle','cabinet'],'chart',null],
    [['bed','chest'],'painting','runner'], [['tea','bench'],'painting',null],
    [['cabinet','chest'],'chart','rug'], [['settle','hearth'],'painting',null],
    [['bed','bench'],'painting',null], [['trade','chest'],'chart',null],
  ];
  const regionalCityShops = {
    Stationer: [['desk','cabinet'],'chart','runner'],
    'Print shop': [['bookbinder','cabinet'],'chart',null],
    'Dye merchant': [['cargo','trade'],'painting',null],
    'Linen shop': [['trade','chest'],'painting','runner'],
    Bookbinder: [['bookbinder','cabinet'],'painting',null],
    'Map seller': [['chartTable','cabinet'],'chart','runner'],
    'Aldermoot Map Room': [['chartTable','cabinet','desk'],'chart','rug'],
  };
  // Image index, horizontal painted scale in tiles, visible height in
  // metres, width and depth of physical furniture in tiles.
  const regionalInteriorPieces = {
    desk:[12,1.35,1.24,.82,.72], cabinet:[19,.85,1.62,.77,.47],
    bedside:[13,.94,.95,.76,.62],
    trade:[0,1.34,1.28,.85,.74], bookbinder:[27,1.34,1.28,.85,.74],
    dining:[10,1.46,1.21,.86,.78], tea:[13,1.14,1.07,.82,.77],
    chartTable:[8,1.43,1.30,.88,.79], bed:[14,1.24,1.66,.82,.89],
    bench:[11,1.13,.97,.85,.56], settle:[11,1.13,1.02,.85,.56],
    chest:[15,.69,.72,.63,.53], cargo:[18,1.02,1.05,.85,.68],
    vault:[17,1.08,.95,.82,.63], hearth:[5,1.0,1.40,.88,.70],
    dais:[36,3.02,2.78,2.56,1.15], council:[37,2.55,1.66,1.86,.94],
    publicBench:[11,1.93,.70,1.86,.60],
    reader:[38,1.83,1.38,1.65,.86], mapChest:[39,1.09,1.08,.85,.68],
    gear:[40,1.10,1.56,.76,.65], vaultStack:[41,1.48,1.10,.91,.82],
    archive:[42,1.02,1.40,.83,.56], cart:[43,.87,1.08,.64,.55],
  };

  // These reference points describe where the intentional clusters belong.
  // The fitter can slide a piece within the same room to keep a route clear.
  const regionalFeatureAnchors = {
    'building-8-313-143:0': [[15,8],[12,10],[19,10],[12,12],[19,12],
      [25,6],[26,4],[27,10],[26,2]],
  };

  function regionalInteriorDesign(b, venue) {
    if (venue) return regionalUpperByUse[venue.type] || regionalCivicUpper[b.r];
    if(b.slot==='civic'&&regionalCivicGround[b.r])return regionalCivicGround[b.r];
    if (regionalCityShops[b.name]) return regionalCityShops[b.name];
    if (b.name === 'City Workshop') {
      const crafts = ['bookbinder','trade','desk','cargo','chartTable','cabinet'];
      return [[crafts[Math.floor(hash(b.x,b.y,73)*crafts.length)],'chest'],'chart',null];
    }
    if (b.slot === 'house'||b.slot === 'cottage') return regionalHomeDesigns[Math.floor(hash(b.x,b.y,41)*regionalHomeDesigns.length)];
    return regionalInteriorsByUse[b.cartographer?'cartographer':b.slot] || regionalInteriorsByUse.shop;
  }

  function regionalInteriorPiece(key, b) {
    const [art, width, height, span, depth] = regionalInteriorPieces[key];
    const image=key==='trade'?regionalTrade[b.r]:key==='cabinet'&&[3,4,6].includes(b.r)?42:art;
    return {key, art:image, width, height, span, depth};
  }

  function furnishingSettingsFor(use, id, variant=0) {
    const compact=id==='compact-table';
    if(use==='chart')return compact?[['map',0,0]]:[['navigation-chart',-.21,0],['desk-compass',.48,-.13]];
    if(use==='dining')return compact?(variant%2?[['meal',0,0]]:[['cup',-.12,.04]]):
      variant%3===0?[['meal',-.22,.03],['cup',.24,-.14]]:
      variant%3===1?[['plate',.04,.04],['cup',.46,.02]]:[];
    if(use==='tea')return variant%2?[['cup',-.15,.02],['cup',.19,-.10]]:[['book-open',-.04,0]];
    if(use==='bedside')return variant%2?[['study-lantern',-.20,-.08],['book-open',.12,.06]]:
      [['study-lantern',-.19,-.08],['cup',.14,.06]];
    if(use==='work')return compact?[['drafting-tools',0,0]]:
      variant%2?[['drafting-tools',-.31,.11],['ink-parchment',.30,-.06]]:[['drafting-tools',.07,.04]];
    if(use==='copy')return compact?[['ink-parchment',0,0]]:
      [['ink-parchment',-.15,.04],['book-open',.34,-.07],['study-lantern',-.49,-.19]];
    if(use==='study')return compact||variant%2?[['book-open',-.02,.08]]:
      [['book-open',-.28,.02],['rolled-chart',.39,-.11]];
    if(use==='empty')return [];
    return compact||variant%2?[['ink-parchment',-.01,.04]]:
      [['book-open',-.25,.10],['ink-parchment',.27,-.11]];
  }

  function regionalTableUse(key, b) {
    if(key==='bedside')return 'bedside';
    if(key==='chartTable')return 'chart';
    if(key==='tea'||key==='dining'||key==='council')return key==='council'?'records':key;
    if(key==='reader')return 'study';
    return b.cartographer?'chart':b.slot==='healer'?'study':'records';
  }

  // Bounds in the local axes of each public floor. Rows are ordered by
  // region, starting at Brackwater. Keep the clerk's standing place, the
  // stair approach, and the gallery opening independent of the fittings.
  const regionalUpperPlans={
    dojo:[
      [['shrine',1.25,1.29,1.64,.84],['cushion',1.54,2.65,.98,.95],['cushion',1.54,4.06,.98,.95],
        ['scrollShelf',3.42,.67,2.13,.72],['studyDesk',6.08,.66,1.94,.93],['lectern',9.35,1.14,1.08,.90],['gearChest',3.19,5.44,1.69,.73]],
      [['scrollShelf',2.41,.68,2.07,.72],['studyDesk',5.05,1.11,2.11,.87],['lectern',8.04,.60,.98,.96],
        ['shrine',1.09,2.06,.80,1.86],['cushion',2.37,2.50,.97,.98],['seat',2.48,5.18,1.98,.72],['gearChest',6.97,5.36,1.89,.78]],
      [['studyDesk',2.36,1.08,1.90,.92],['scrollShelf',4.72,.56,2.06,.68],['scrollShelf',6.93,.56,2.06,.68],
        ['shrine',1.06,2.54,.74,1.90],['cushion',2.32,3.03,1,1],['lectern',3.47,5.31,.97,.87],['seat',6.13,5.36,2.08,.79]],
      [['gearChest',2.21,1.09,1.71,.77],['shrine',4.53,.69,1.77,.84],['studyDesk',6.82,.73,1.92,.94],
        ['scrollShelf',9.27,.98,1.76,.65],['cushion',1.60,2.71,1,1],['cushion',1.60,4.17,1,1],['seat',3.32,5.42,2.05,.78]],
      [['scrollShelf',1.30,1.39,.73,1.94],['scrollShelf',1.30,3.48,.73,1.91],['lectern',3.19,1.14,1,.89],
        ['studyDesk',5.40,1.15,1.98,.88],['shrine',8.36,.85,1.92,.75],['cushion',3.25,5.22,1,1],['cushion',4.87,5.22,1,1],['seat',7.45,5.29,1.69,.71]],
      [['shrine',2.55,.80,1.81,.79],['scrollShelf',4.90,.59,2.18,.69],['lectern',7.68,.63,1,.92],
        ['cushion',2.24,2.51,1,1],['cushion',2.24,3.94,1,1],['studyDesk',4.31,5.22,2.10,.96],['uniform',7.07,5.27,1.64,.80]],
      [['scrollShelf',2.64,.94,2.14,.72],['studyDesk',5.19,.93,2.06,.96],['lectern',8.17,.90,1.04,.89],
        ['shrine',.71,2.33,.82,2.14],['cushion',2.07,2.34,1,1],['cushion',2.07,3.89,1,1],
        ['seat',3.21,5.35,1.83,.71],['seat',6.45,5.35,1.83,.71]]
    ],
    // Each inn has a different stair return. The Glowworm has a second
    // recess beyond the post, while the Reed has only a single sleeping bay.
    tavern:[
      [['linenBed',.27,3.29,.95,2.04],['gearChest',1.52,5.78,1.80,.86],['washstand',2.00,3.18,.95,.94]],
      [['linenBed',.25,3.26,1.00,2.10],['linenBed',3.65,.32,2.13,.98],['gearChest',1.38,5.55,1.86,.83],['washstand',2.03,3.38,.94,.96]],
      [['linenBed',.22,1.44,1.86,.94],['linenBed',2.46,5.71,2.08,.98],['washstand',3.24,.35,.98,.90],['gearChest',2.65,4.49,1.81,.81]],
      [['linenBed',.32,3.21,2.04,.97],['linenBed',.32,5.68,2.04,.97],['washstand',3.38,1.21,.99,1],['gearChest',4.52,.29,1.92,.85]],
      [['linenBed',2.65,.24,2.04,.99],['washstand',2.03,4.59,.92,.99],['gearChest',4.98,3.29,1.68,.79]],
      [['linenBed',3.51,.26,2.06,.98],['linenBed',.25,4.33,1,2.10],['hearth',1.38,3.26,1.58,.82],['gearChest',2.38,5.70,1.74,.80]],
      [['linenBed',.21,1.36,1.86,.92],['linenBed',2.51,5.65,2.11,.99],['studyDesk',2.72,.24,1.86,.85],['washstand',2.42,4.31,.95,.94]]
    ],
    healer:[
      [['linenBed',.29,1.24,.93,2.05],['linenBed',1.65,.24,2.06,.96],['remedy',1.57,3.84,1.76,.84],['washstand',.29,3.72,.92,.95]],
      [['linenBed',.28,.28,2.05,.97],['linenBed',.28,3.70,2.05,.97],['remedy',.27,1.60,.74,1.80],['washstand',2.86,.23,.98,.94]],
      [['linenBed',.26,.28,.98,2.06],['linenBed',.28,3.73,2.10,.97],['remedy',1.71,.21,1.89,.78],['washstand',2.83,3.64,.90,1]],
      [['linenBed',.26,1.43,.99,2.07],['linenBed',1.46,3.75,2.07,.97],['remedy',1.60,.27,1.96,.78],['washstand',.32,.26,.97,.92]],
      [['linenBed',1.32,.24,2.09,.98],['linenBed',1.32,3.76,2.09,.98],['remedy',.28,1.05,.72,1.95],['washstand',.24,3.36,.86,.93]],
      [['linenBed',.29,.23,2.05,.95],['linenBed',.29,3.76,2.05,.95],['washstand',.25,1.59,.96,.98],['remedy',2.72,3.04,.88,1.64]],
      [['linenBed',.32,1.27,.98,2.06],['linenBed',1.60,3.69,2.07,1.00],['washstand',.31,3.68,1,1],['remedy',1.55,.26,2.11,.83]]
    ],
    bank:[
      [['strongbox',.70,1.13,1.06,.93],['scrollShelf',2.14,.56,2.08,.72],['studyDesk',3.36,2.05,1.96,.89],['cargo',.74,3.63,1.74,.84],['gearChest',3.03,3.84,1.79,.77]],
      [['scrollShelf',.39,1.26,.72,2.11],['strongbox',2.40,.70,1.10,.94],['strongbox',3.77,.70,1.10,.94],
        ['studyDesk',3.48,2.59,1.99,.96],['cargo',.48,4.44,1.94,.98],['scrollShelf',2.95,4.92,2.18,.72]],
      [['scrollShelf',.58,.53,2.09,.71],['scrollShelf',2.82,.53,2.08,.71],['strongbox',.58,1.85,1.10,.96],
        ['studyDesk',3.75,1.89,2.02,.93],['gearChest',1.01,3.76,1.78,.80],['cargo',3.20,3.64,1.68,.91]],
      [['strongbox',.54,.61,1.17,.96],['ingots',2.11,.56,1.66,.81],['scrollShelf',.45,1.98,.71,2.06],
        ['studyDesk',2.57,2.02,1.89,.91],['strongbox',2.53,3.58,1.11,.94]],
      [['scrollShelf',.42,.97,.76,2.05],['scrollShelf',.42,3.24,.76,2.05],['strongbox',2.21,.68,1.15,.89],
        ['strongbox',3.61,.68,1.15,.89],['studyDesk',3.09,2.40,2.14,.94],['lectern',2.36,4.52,1.02,.90],['gearChest',4.12,4.71,1.88,.84]],
      [['uniform',.84,.83,1.66,.71],['scrollShelf',3.06,.55,2.22,.73],['strongbox',.84,2.05,1.06,.94],
        ['studyDesk',3.24,2.06,2.08,.94],['gearChest',1.15,3.61,1.76,.82]],
      [['strongbox',.75,1.44,1.14,.87],['strongbox',.75,2.64,1.14,.87],['scrollShelf',2.30,.78,2.08,.72],
        ['studyDesk',3.27,2.28,1.96,.91],['lectern',2.49,4.30,1,.92],['scrollShelf',4.02,4.73,2.09,.76]]
    ],
    civic:[
      // Brackwater. Drying stock and two facing weaving benches around the light court.
      [['stock:clothier',.45,.33,2.15,.80],['stock:clothier',2.74,.33,2.15,.80],['bench',1.05,2.35,2.14,.82],
        ['tools',6.15,.30,2.09,.72],['studyDesk',8.41,.42,2.04,.88],['bench',.40,4.68,.79,2.13],['bench',10.80,4.68,.79,2.13],
        ['sacks',.83,10.28,1.96,1.10],['packing',3.47,9.48,2.04,1.05],['cargo',6.13,10.57,1.83,.95]],
      // Haverly. Receiving, weighing, records and baled wool.
      [['sacks',.40,.42,1.94,.98],['sacks',2.62,.42,1.94,.98],['stock:clothier',.31,2.02,.80,1.84],
        ['packing',2.09,3.65,2.01,.98],['tools',5.26,.31,1.98,.77],['studyDesk',8.29,.28,1.97,.96],
        ['scrollShelf',5.65,6.83,2.13,.76],['cargo',4.47,5.04,1.93,.90],['seat',8.18,5.54,1.85,.83]],
      // Four Fords. Bunks for drivers with their kit and a shared supper.
      [['linenBed',.28,.29,2.15,1],['linenBed',.28,2.78,2.15,1],['linenBed',.28,5.13,2.15,1],
        ['washstand',3.46,.35,1,.94],['gearChest',.36,7.28,.86,1.91],['hearth',2.23,8.79,1.95,.86],
        ['banquet',4.37,7.26,2.18,1.10],['caskRack',6.60,8.75,1.78,.86]],
      // Cinderwick. Test hearth, blanks, ore samples and locked assayer's notes.
      [['hearth',.41,.35,2.08,.99],['ingots',.31,1.94,.86,1.69],['tools',3.07,.27,2.16,.77],
        ['strongbox',6.23,.28,1.12,.96],['studyDesk',3.67,2.44,2.05,.94],['bench',8.82,3.46,.79,2.13],
        ['packing',4.26,5.58,2.11,.98],['cargo',7.60,7.81,1.90,.96],['sacks',3.77,10.28,1.79,.95]],
      // Kell. Keep both narrow sides of the court clear for circulation.
      [['scrollShelf',.42,.31,2.16,.78],['scrollShelf',2.79,.31,2.16,.78],['scrollShelf',5.16,.31,2.16,.78],
        ['lectern',8.38,.46,.96,.94],['studyDesk',1.31,2.44,1.96,.88],['studyDesk',5.22,2.44,1.96,.88],
        ['scrollShelf',.25,4.71,.75,2.18],['scrollShelf',.25,7.11,.75,2.18],['scrollShelf',9.94,5.09,.73,2.18],
        ['seat',1.13,10.65,2.04,.83],['studyDesk',4.49,10.52,2.16,.98],['scrollShelf',2.81,11.91,2.17,.72]],
      // Highwatch. Weather observations at the chart, dispatches at the desk.
      [['seaChart',.38,.33,2.18,1.02],['lectern',.41,2.03,.98,.92],['scrollShelf',.35,3.94,.76,2.12],
        ['studyDesk',3.81,7.32,1.91,.97],['uniform',.41,8.18,.81,2.00],['hearth',2.27,10.66,1.84,.94],
        ['seat',4.81,9.48,1.94,.81],['gearChest',5.63,10.87,1.76,.81]],
      // Aldermoot. West stacks, central reading desks, and secure records at the clerk's end.
      [['scrollShelf',3.07,.40,2.17,.84],['scrollShelf',5.47,.40,2.17,.84],['scrollShelf',2.42,1.97,.78,2.15],
        ['scrollShelf',2.42,4.38,.78,2.15],['scrollShelf',2.42,6.79,.78,2.15],['lectern',4.88,4.12,1,.95],
        ['studyDesk',5.82,2.14,2.12,.96],['studyDesk',5.82,6.53,2.12,.96],['studyDesk',5.82,9.34,2.12,.96],
        ['scrollShelf',10.73,5.36,2.09,.72],['scrollShelf',13.01,5.36,2.09,.72],['scrollShelf',17.15,5.36,2.09,.72],
        ['scrollShelf',19.43,5.36,2.09,.72],['seaChart',14.92,8.31,2.22,1.14],['lectern',15.42,11.17,1.03,.98],
        ['seat',10.17,8.07,2.15,.89],['seat',19.43,8.07,2.15,.89],['cargo',12.93,14.25,2.08,.96],
        ['seat',6.55,12.36,2.12,.84],['seat',21.55,12.32,2.08,.84],['strongbox',22.51,1.28,1.18,.97],
        ['strongbox',22.51,2.56,1.18,.97],['uniform',24.11,.32,2.16,.83],['studyDesk',26.67,.37,2.04,.96],
        ['scrollShelf',28.82,3.88,.77,2.16],['scrollShelf',28.82,6.31,.77,2.16],['studyDesk',24.47,6.41,2.09,.98],
        ['studyDesk',24.47,9.17,2.09,.98],['gearChest',26.33,11.56,1.93,.92]]
    ]
  };

  function regionalFittedFloor(room,plan){
    room.shopFittings=[];
    for(const [art,x,y,w,h] of plan){
      // A waiting bench uses the projected palace seat. The workshop
      // atlas bench has a vise and tools and belongs only in work areas.
      if(art==='seat')room.furniture.push({p:'catalog',x:x+w/2,y:y+h,fit:['Waiting bench',w,h,.70]});
      else room.shopFittings.push({art,x,y,w,h});
    }
    floorSolids.delete(room);
  }

  function fitRegionalInterior(m, b, room=b, venue=null) {
    // Camp structures come in four uses. Keep the entry aisle open even
    // in the smallest four-tile shed. No attendant or trade service lives here.
    if (b.camp && b.enter && !venue) {
      const west=['gearChest',.38,.36,1.58,.77];
      const plan={
        shed:[west],
        work:[['forge',.35,.32,2.12,1.12],['tools',3.32,.35,2.21,.60],['anvil',.51,2.62,1.14,.73]],
        warehouse:[['caskRack',.38,.32,1.80,.82],['sacks',b.w-1.35,.50,.84,1.76],
          ['cargo',.44,b.h-1.46,1.76,.82]],
        hall:[west,['seaChart',b.w-2.58,.38,2.04,.98],['banquet',.65,2.84,2.08,1.10],
          ['seat',.72,4.28,1.94,.81]]
      };
      room.furniture=[];
      regionalFittedFloor(room,plan[b.slot]);
      return;
    }
    if (b.r===1 || !b.enter || b.home || b.measured || room.interiorDressing) return;
    const [uses,frame,rug] = regionalInteriorDesign(b,venue);
    const purpose=venue?(upperPurpose[venue.type]||venue.name):
      b.slot==='civic'?civicGroundPurpose[b.r]:roomPurpose[b.cartographer?'cartographer':b.slot];
    const {w,h} = room;
    const original=room.furniture||[];
    if(venue&&regionalUpperPlans[venue.type]){
      const plan=regionalUpperPlans[venue.type][b.r-2];
      regionalFittedFloor(room,plan);
      const seed=Math.floor(hash(b.x,b.y,venue.floor+915)*0x1000000);
      const carpets=venue.type==='dojo'?[{x:3.45,y:1.46,w:3.95,h:1.26}]:[];
      room.interiorDressing={frame,seed,carpets,purpose,pieces:[],uses:plan.map(([art])=>art),
        legacyTables:new Map(),legacyCases:new Map(),seats:new Set(),chairLayouts:new Map()};
      return;
    }
    if(!venue&&b.slot==='shop'){
      // The chest beside the counter leaves room for a foot to round the aisle corner.
      const chest=original.find(p=>p.p.endsWith('_chest')&&p.x===4&&p.y===3);
      if(chest)chest.x+=.16;
    }
    const groundId=venue?null:b.plan.id;
    const glowworm=groundId==='building-6-591-442';
    const turnDiningTable=groundId==='building-4-337-711'||groundId==='building-8-303-213';
    const recessedGuildhall=groundId==='building-6-610-427'||groundId==='building-7-628-165';
    if(groundId&&b.slot==='tavern'&&groundId!=='building-3-539-767'){
      const stool=original.find(p=>p.p.endsWith('_stool')&&p.x===3.5&&p.y===4.75);
      if(stool){
        stool.x=4.15;
        stool.y=4.05;
      }
    }
    if(glowworm){
      const stool=original.find(p=>p.p.endsWith('_stool')&&p.x===2&&p.y===3);
      if(stool)stool.x=2.22;
    }
    const cell=(x,y)=>(room.y+y)*m.w+room.x+x;
    const forbidden=new Set((room.furniture||[]).map(f=>cell(Math.floor(f.x),Math.floor(f.y))));
    for(const p of m.reserved||[]) forbidden.add(p);
    const starts = venue ? [m.entry] : room.plan.doors.map(d=>[d.inside.x,d.inside.y]);
    const floor=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&room.plan.tiles[y*w+x]===Buildings.FLOOR;
    const open=(x,y)=>floor(x,y)&&!m.solid[cell(x,y)]&&!m.occ.has(cell(x,y));
    const step=(x,y,nx,ny)=>venue ?
      (!room.foundation||LandmarkFootprints.footClear(room.foundation,x,y,nx,ny,Movement.radius,true)) :
      landmarkStepClear(m,b.x+x,b.y+y,b.x+nx,b.y+ny);
    function reach(start) {
      const work=[start], seen=new Set([cell(...start)]);
      for(const [x,y] of work)for(const [dx,dy] of chartSteps){
        const nx=x+dx,ny=y+dy,i=cell(nx,ny);
        if(seen.has(i)||!open(nx,ny)||!step(x,y,nx,ny))continue;
        seen.add(i);work.push([nx,ny]);
      }
      return seen;
    }
    const staff=venue ? m.ents.map(e=>[e.x-b.x,e.y-b.y]) : [];
    if(!venue)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(floor(x,y)&&m.occ.get(cell(x,y))?.solid)staff.push([x,y]);
    }
    const approaches=(seen,[x,y])=>chartSteps.some(([dx,dy])=>seen.has(cell(x+dx,y+dy))&&step(x+dx,y+dy,x,y));
    const roof=regionalShape(room), lots=[], legacyCases=new Map(), legacyTables=new Map();
    const tavernPilot=b.r===4&&b.slot==='tavern'&&!venue;
    const opaqueBays=roof.bays.filter(bay=>!bay.front&&!bay.court&&!bay.door&&!bay.passage);
    function addWallCase(piece,target,caseStock,id='wall-bookcase'){
      const seen=starts.map(reach);
      const candidates=opaqueBays.map(wall=>{
        const inward=wall.normal.map(value=>-value);
        const face=p=>p.map((value,i)=>value+.13*inward[i]);
        const pose=BW_FURNISHINGS.againstWall(id,face(wall.a),face(wall.b),inward,target||[4,1]);
        if(!pose||lots.some(p=>p.wall&&(p.wall===wall||Math.hypot(p.x-pose.x,p.y-pose.y)<.97)))return null;
        const profile=BW_FURNISHINGS.footprint(id,pose);
        // Use the wall strip itself so the new case consumes no walking cell.
        if(profile.some(([x,y])=>open(Math.floor(x),Math.floor(y))))return null;
        const access=[.44,.77,1.08,1.38].map(d=>cell(Math.floor(pose.x+d*inward[0]),Math.floor(pose.y+d*inward[1])));
        const approach=access.find(i=>seen.some(route=>route.has(i)));
        return approach==null?null:{...piece,...pose,wall,approach,cells:[],furnishingId:id,caseStock};
      }).filter(Boolean);
      const [x,y]=target||[4,1];
      candidates.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
      if(!candidates.length)return null;
      lots.push(candidates[0]);
      return candidates[0];
    }
    const seed=Math.floor(hash(b.x,b.y,(venue?.floor||0)+915)*0x1000000);
    const anchors=regionalFeatureAnchors[b.plan.id+':'+(venue?.floor||0)];
    const residence=b.slot==='house'||b.slot==='cottage';
    const drawingRoom=residence&&w*h>=70&&!venue;
    const hadBed=original.some(f=>/_bed$/.test(f.p)||/guest bed/i.test(f.fit?.[0]||''));
    const roomWide=w*h>=85 || ['tavern','inn'].includes(b.slot)&&w*h>=48;
    const tight=w<6||h<5;
    const requested=drawingRoom?[
      ...(hadBed?[]:['bed']), 'bedside', seed%2?'reader':'tea', 'settle', 'chest',
    ]:residence&&!tight&&w*h>=48 ?
      [...new Set([...uses,seed%3===0?'reader':'tea','chest','bench'])] : uses;
    const limit=anchors||drawingRoom?requested.length:tight?1:roomWide||residence&&w*h>=48?5:3;
    function bedPose(x,y){
      for(const wall of opaqueBays){
        if(wall.normal[1]>-.999||Math.abs(y-wall.a[1]-1)>.05)continue;
        const a=[wall.a[0],wall.a[1]+.13],b=[wall.b[0],wall.b[1]+.13];
        const pose=BW_FURNISHINGS.againstWall('guest-bed',a,b,[0,1],[x+.5,y+.5]);
        if(!pose)continue;
        const points=BW_FURNISHINGS.footprint('guest-bed',pose);
        if(points.every(([px,py])=>px>=x&&px<x+1&&py>=wall.a[1]+.12&&py<y+1))return {...pose,wall};
      }
      return null;
    }
    const omitted=[];
    for(const [ordinal,key] of requested.entries()) {
      if(ordinal>=limit){
        omitted.push({piece:key,reason:'Room capacity reserves circulation before optional furnishings'});
        continue;
      }
      if(key==='hearth'||b.slot==='palace'&&!venue&&key==='archive')continue;
      let piece=regionalInteriorPiece(key,b);
      const bed=lots.find(p=>p.key==='bed');
      const working=lots.find(p=>p.key==='desk'||p.key==='trade'||p.key==='cargo');
      const target=anchors?.[ordinal]||(key==='bed'?[Math.max(1,w-3),1]:
        key==='bedside'&&bed?[bed.x-1,Math.max(1,bed.y)]:
          key==='chest'&&bed?[bed.x+1,Math.max(1,bed.y)+.1]:
          drawingRoom&&(key==='reader'||key==='tea'||key==='settle')?[2+(key==='settle'?2:0),Math.min(3,h-2)]:
            b.slot==='warehouse'&&working?[working.x+1.4,working.y]:null);
      if(key==='archive'||key==='cabinet'){
        const stock=key==='cabinet'?'ledgers':
          ['folios','books','scrolls'][(seed+ordinal)%3];
        if(addWallCase(piece,target,stock)||addWallCase(piece,target,stock,'narrow-bookcase'))continue;
        omitted.push({piece:key,reason:'No opaque bay with a clear approach',substitute:'chest'});
        piece=regionalInteriorPiece('chest',b);
      }
      const table=['desk','chartTable','dining','tea','reader','bedside','council'].includes(key);
      const furnishingId=table&&key!=='council'?(key==='reader'?'reading-table':key==='bedside'||key==='tea'||key==='desk'&&tight||key==='dining'&&tight?
        'compact-table':key==='dining'?'dining-table':key==='chartTable'&&!tight?'drafting-desk':
          tight?'compact-table':'work-table'):null;
      if(furnishingId){
        const [[left],[right]]=BW_FURNISHINGS.get(furnishingId).outline;
        piece.span=right-left;
      }
      const across=Math.ceil(piece.span),along=Math.ceil(piece.depth);
      const fixed=target&&b.slot==='palace'&&(key==='dais'||key==='publicBench');
      const before=starts.map(reach), access=before.map(seen=>staff.filter(at=>approaches(seen,at)));
      const choices=[];
      for(let y=1;y+along<h;y++)for(let x=1;x+across<w;x++){
        if(fixed&&(x!==target[0]||y!==target[1]))continue;
        const cells=[];
        for(let yy=y;yy<y+along;yy++)for(let xx=x;xx<x+across;xx++)cells.push([xx,yy,cell(xx,yy)]);
        if(cells.some(([xx,yy,i])=>!open(xx,yy)||forbidden.has(i)||!before.some(seen=>seen.has(i))||
          m.doorApproaches?.has(i)||m.venueStairs?.has(i)||m.venueGroundLandings?.has(i)||
          starts.some(([sx,sy])=>sx===xx&&sy===yy)||
          b.slot==='palace'&&xx>=15&&xx<=17&&yy>=(key==='dais'?10:8)||
          roof.partitions.some(p=>p.x===xx&&p.y===yy)))continue;
        const cx=x+across*.5,cy=y+along*.5;
        const sleep=key==='bed'?bedPose(x,y):null;
        // The visible volume needs floor underneath it. Narrow upper
        // galleries, voids and the backs of partitions do not support a
        // sprite that is wider than its focus tile.
        const pad=piece.width>1.2?.10:.035;
        const outline=roof.points;
        if(outline&&[-1,1].some(dx=>[-1,1].some(dy=>!LandmarkFootprints.contains(outline,
          cx+dx*(piece.span/2+pad),cy+dy*(piece.depth/2+pad)))))continue;
        const clearance=key==='archive'||key==='cabinet'||key==='gear'?.22:.12;
        if(roof.partitions.some(p=>Math.abs(cx-p.x-.5)<piece.span/2+.365+clearance&&
          Math.abs(cy-p.y-.5)<piece.depth/2+.365+clearance))continue;
        const wideFace=key==='archive'||key==='cabinet'||key==='gear';
        const wall=wideFace&&roof.bays.some(s=>!s.front&&!s.court&&!s.door&&s.normal[1]<-.94&&
          cx>=Math.min(s.a[0],s.b[0])-.1&&cx<=Math.max(s.a[0],s.b[0])+.1&&cy-s.a[1]<2);
        const edge=Math.min(x,w-across-x,y,h-along-y);
        const priority=target ? Math.hypot(x-target[0],y-target[1])*2.7 :
          ['dining','tea','chartTable','reader'].includes(key)?Math.abs(edge-2)*.8:edge;
        const neighbor=lots.length?Math.min(...lots.map(f=>Math.hypot(f.x-cx,f.y-cy))):0;
        const clustering=ordinal?Math.abs(neighbor-2.05)*.6:0;
        choices.push({cx,cy,sleep,cells,score:priority+clustering+hash(x,y,seed+ordinal*31)*.9-(wall?.7:0)-(sleep?14:0)});
      }
      choices.sort((a,c)=>a.score-c.score);
      const priorCount=lots.length;
      for(const {cx,cy,sleep,cells} of choices){
        const indices=cells.map(row=>row[2]);
        for(const i of indices)m.solid[i]=1;
        const after=starts.map(reach);
        const approach=cells.flatMap(([x,y])=>chartSteps
          .filter(([dx,dy])=>step(x+dx,y+dy,x,y))
          .map(([dx,dy])=>cell(x+dx,y+dy))).find(k=>after.some(seen=>seen.has(k)));
        if(approach!=null&&after.every((seen,n)=>seen.size===before[n].size-indices.filter(i=>before[n].has(i)).length&&
          access[n].every(at=>approaches(seen,at))&&lots.every(p=>!before[n].has(p.approach)||seen.has(p.approach)))){
          const use=tavernPilot&&key==='dining'?'empty':regionalTableUse(key,b);
          const settings=furnishingId?furnishingSettingsFor(use,furnishingId,seed+ordinal):undefined;
          const nearBankLanding=!venue&&b.slot==='bank'&&key==='desk'&&
            m.venueGroundLandings?.has(cell(Math.floor(cx)+1,Math.floor(cy)));
          const turn=!venue&&b.slot==='tavern'&&key==='dining'&&[5,7].includes(b.r)?1:0;
          const nearBrackwaterChart=groundId==='building-2-655-994'&&key==='chartTable';
          const fittedX=nearBankLanding?cx-.45:nearBrackwaterChart?cx+.55:cx;
          lots.push({...piece,x:sleep?.x??fittedX,y:sleep?.y??cy+.035,
            turn,sleep,approach,cell:indices[0],cells:indices,furnishingId,settings});
          for(const i of indices)reserveFloorFurniture(m,room,i);
          break;
        }
        for(const i of indices)m.solid[i]=0;
      }
      if(lots.length===priorCount)omitted.push({piece:piece.key,reason:'No footprint retains the required approaches'});
    }
    if(uses.includes('hearth')){
      // A wall hearth may occupy the shallow perimeter strip that is
      // already solid. Its firebox opens to the interior aisle.
      for(const bay of roof.bays){
        if(bay.front||bay.court||bay.door||bay.passage||bay.normal[1]>-.94||bay.length<.84)continue;
        const [x,y]=regionalMix(bay.a,bay.b,.5), back=y+.38;
        if(floor(Math.floor(x),Math.floor(back))&&!m.solid[cell(Math.floor(x),Math.floor(back))])continue;
        if(!floor(Math.floor(x),Math.floor(back+.77)))continue;
        const hearth=regionalInteriorPiece('hearth',b);
        lots.push({...hearth,x,y:back,wall:bay});
        break;
      }
    }
    if(b.slot==='palace'&&!venue&&!addWallCase(regionalInteriorPiece('archive',b),[27.5,.13],'ledgers'))
      omitted.push({piece:'palace document case',reason:'No opaque bay with a clear approach'});

    for(const item of original){
      const kind=item.p.replace(/^f\d+_/,'');
      const label=item.fit?.[0]||item.label||'';
      if(drawingRoom&&kind==='rtable'&&lots.some(p=>p.key==='reader'||p.key==='tea')){
        const reserved=!!m.solid[cell(Math.floor(item.x),Math.floor(item.y))];
        legacyCases.set(item,{x:item.x,y:item.y-.36,mounted:false,domestic:true,hidden:!reserved});
        omitted.push({piece:'Second household table',reason:'The sitting area already has a reading surface',
          substitute:reserved?'Low storage in the reserved cell':null});
        continue;
      }
      if(/^(shelf|cupboard|map_cabinet|scroll_rack)$/.test(kind)||/shel(?:f|ves)|roll rack|cabinet/i.test(label)){
        const stock=/roll|scroll|map/i.test(kind+' '+label)?'scrolls':/ledger|cabinet|cupboard/i.test(kind+' '+label)?'ledgers':'books';
        const near=[item.x,item.y-.42];
        const mounted=addWallCase(regionalInteriorPiece('cabinet',b),near,stock)||addWallCase(regionalInteriorPiece('cabinet',b),near,stock,'narrow-bookcase');
        // Preserve the legacy cell reservation with storage that suits an aisle.
        legacyCases.set(item,{x:near[0],y:near[1],mounted:!!mounted});
        if(!mounted)omitted.push({piece:label||kind,reason:'The original storage has no opaque bay',substitute:'chest'});
      }
      if(!/^(ltable|rtable|chart_counter)$/.test(kind)&&!/desk|meeting table|work bench|chart table/i.test(label))continue;
      const id=kind==='ltable'?'dining-table':kind==='chart_counter'?'drafting-desk':'compact-table';
      const use=kind==='chart_counter'||/draft|chart/i.test(label)?'chart':
        b.slot==='tavern'||b.slot==='inn'?'dining':b.slot==='work'||b.slot==='warehouse'?'work':kind==='rtable'?'tea':'records';
      const shallowEntry=b.slot==='guild'&&starts.some(([,y])=>y===2);
      const pose={x:glowworm&&kind==='rtable'?.64:item.x,
        y:item.y-(kind==='ltable'?(shallowEntry?.10:.48):.36)};
      if(kind==='ltable'){
        // Keep the serving aisles and the full widths of the recessed entrances clear.
        if(turnDiningTable)Object.assign(pose,{x:2.32,y:4.80,turn:1});
        if(recessedGuildhall)Object.assign(pose,{x:4.85,y:2.50});
      }
      const setting=tavernPilot&&kind==='ltable'?
        [['meal',-.22,.03],['cup',.18,-.15],['plate',.37,.12]]:furnishingSettingsFor(use,id,seed+legacyTables.size);
      legacyTables.set(item,{...pose,id,use,settings:setting});
    }
    const trayUse={venue_meal:'dining',venue_records:'records',venue_tools:'work'};
    for(const item of original){
      const use=trayUse[item.p];
      if(!use)continue;
      const supports=[...legacyTables.values()].filter(table=>table.use===use);
      const host=supports.sort((a,b)=>Math.hypot(a.x-item.x,a.y-item.y)-Math.hypot(b.x-item.x,b.y-item.y))[0];
      if(host&&!tavernPilot)host.settings=furnishingSettingsFor(use,host.id,0);
      else if(!host){
        const table=lots.find(piece=>piece.settings);
        const storage=use==='work'&&[...legacyCases.values()][0];
        if(table)table.settings=furnishingSettingsFor(use,table.furnishingId,0);
        else if(storage)storage.settings=[['drafting-tools',0,0]];
        else omitted.push({piece:item.p,reason:'No suitable surface in reach of the service area',substitute:'Existing service fixture without a loose tray'});
      }
    }

    // Compact houses often have no spare blocking cell. Dress their existing
    // pieces in place and use the wall for the focal artwork.
    const existing=(room.furniture||[]).find(f=>/(?:_shelf|_bed|_chest|_hearth|_ltable|_cupboard|_rtable)$/.test(f.p)||
      /Guest bed|Chest|shelves|Drafting desk/.test(f.fit?.[0]||''));
    let replacement=null;
    let wallStorage=null;
    if(!replacement&&existing&&!legacyCases.has(existing)&&!legacyTables.has(existing)&&(tight||!lots.length)){
      const form=existing.fit?.[0]||existing.p;
      const key=/bed/i.test(form)?'bed':/_hearth/.test(form)?'hearth':
        /shelf|shelves|cupboard/.test(form)?'cabinet':/chest/i.test(form)?'chest':'desk';
      const piece=regionalInteriorPiece(key,b);
      const capacity=existing.fit?.[1]||piece.span;
      replacement={source:existing,...piece,width:Math.min(piece.width,capacity*1.46),x:existing.x,y:existing.y-.25};
    }else if(!replacement&&!lots.length){
      // The smallest cottage has no free furniture square. Shelving hangs
      // on its own wall bay and leaves the interior walking mask intact.
      wallStorage=roof.bays.find(s=>!s.front&&!s.court&&!s.door&&!s.passage&&s.length>=.74);
    }
    const center=lots.find(p=>/dais|reader|dining|tea|desk|bed|chartTable/.test(p.key))||replacement||lots[0];
    const carpets=[];
    const supportsCarpet=(x,y,w,h)=>{
      const well=m.galleryWell;
      for(let yy=Math.floor(y);yy<Math.ceil(y+h);yy++)for(let xx=Math.floor(x);xx<Math.ceil(x+w);xx++){
        const i=cell(xx,yy);
        if(!floor(xx,yy)||roof.partitions.some(p=>p.x===xx&&p.y===yy)||
          well&&xx>=well.x&&xx<well.x+well.w&&yy>=well.y&&yy<well.y+well.h||
          m.venueStairs?.has(i)||starts.some(([sx,sy])=>sx===xx&&sy===yy))return false;
      }
      return true;
    };
    const cover=(at,w,h)=>{
      if(!at)return;
      for(const offset of [.6,1.15,0,-.7]){
        const x=at.x-w/2,y=at.y-h/2+offset;
        if(!supportsCarpet(x,y,w,h)||carpets.some(q=>Math.abs(q.x-x)<(q.w+w)*.4&&Math.abs(q.y-y)<(q.h+h)*.4))continue;
        carpets.push({x,y,w,h});
        break;
      }
    };
    if(drawingRoom){
      const living=lots.find(p=>p.key==='reader'||p.key==='tea');
      cover(living,2.55,2.12);
      if(!carpets.length)cover(living,1.8,1.3);
    }
    if(rug&&tavernPilot){
      const table=legacyTables.get(original.find(f=>f.p==='f4_ltable'));
      // Keep the guest clear of the stair and the door.
      if(table)cover({x:table.x+.65,y:table.y-.80},1.86,1.90);
    }else if(rug){
      if(anchors){
        // The palace already has a correctly projected ceremonial runner.
        // Keep its audience floor unified and dress only the clerk group.
        if(b.slot!=='palace')cover(center,1.85,rug==='runner'?2.45:1.55);
        const secondary=lots.filter(p=>p!==center&&['reader','council','trade','bench'].includes(p.key));
        for(const p of secondary.slice(0,b.slot==='palace'?1:2))cover(p,1.45,1.18);
      }else{
        const group=lots.find(p=>p.furnishingId&&p.settings)||center||[...legacyTables.values()][0];
        cover(group,rug==='runner'?2.05:2.85,rug==='runner'?3.35:2.35);
        if(!carpets.length)cover(group,1.65,1.95);
        if(!carpets.length)cover(group,1.25,1.12);
      }
    }
    let activityMount=null;
    const surfacesPlaced=lots.some(p=>p.furnishingId)||legacyTables.size||legacyCases.size;
    if(!surfacesPlaced&&!carpets.length){
      if(residence){
        const homeFocus=replacement||center||{x:w*.5,y:h*.45};
        cover(homeFocus,1.65,1.35);
        if(!carpets.length)cover(homeFocus,1.05,.89);
        if(!carpets.length){
          const near=[...starts[0]||[]];
          const reachable=near.length?reach(near):new Set();
          for(let y=1;y<h-1&&!carpets.length;y++)for(let x=1;x<w-1&&!carpets.length;x++){
            if(reachable.has(cell(x,y))&&supportsCarpet(x+.12,y+.06,.76,.88))carpets.push({x:x+.12,y:y+.06,w:.76,h:.88});
          }
        }
      }
      if(!carpets.length){
        const kind={stable:'tack',dojo:'study-chart',healer:'sconce',casino:'sconce'}[b.slot]||
          (residence?'household':'study-chart');
        activityMount={kind,near:center?[center.x,center.y]:[w*.45,h*.5]};
        if(!opaqueBays.some(bay=>bay.length>=.6))
          omitted.push({piece:'Activity wall detail',reason:'No solid wall wide enough for the activity mount'});
      }
    }
    const seats=new Set();
    if(venue){
      for(const e of m.ents)if(e.venueSeated)seats.add((e.y-b.y)*w+e.x-b.x);
    }else for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(m.occ.get(cell(x,y))?.venueSeated)seats.add(y*w+x);
    }
    const chairLayouts=new Map();
    const tables=(room.furniture||[]).filter(f=>f.p==='venue_poker'||f.p==='venue_blackjack'||f.p==='venue_wheel');
    for(const chair of room.furniture||[]){
      if(chair.p!=='venue_seat'||!tables.length)continue;
      const x=chair.x,y=chair.y-.38;
      const nearest=tables.reduce((best,t)=>Math.hypot(t.x-x,t.y-.68-y)<Math.hypot(best.x-x,best.y-.68-y)?t:best);
      const dx=nearest.x-x,dy=nearest.y-.68-y,distance=Math.hypot(dx,dy);
      // The empty end seats tuck under the short ends of the capital
      // tables, leaving a full aisle past both rows and the stair return.
      const outer=venue?.type==='casino'&&(x===1.5||x===25.5);
      const tuck=venue?.type==='casino'&&distance ? (outer?.52:Math.min(.30,distance*.12))/distance : 0;
      const railSeat=venue?.type==='casino'&&x===24.5&&y>12;
      chairLayouts.set(chair,{x:railSeat?24.02:x+dx*tuck,y:y+dy*tuck,heading:NpcAppearance.direction(dx,dy)});
    }
    if(venue?.type==='casino'){
      // Preserve the ten active poker tables, their seat layouts and the
      // central light well. Service is along the two short end walls.
      regionalFittedFloor(room,[
        ['caskRack',.35,5.69,.81,1.92],['banquet',2.38,6.28,2.14,1.06],['seat',5.05,6.39,1.88,.74],
        ['strongbox',26.55,5.64,1,.94],['studyDesk',23.58,6.53,2.03,.88],['uniform',26.77,7.28,.78,1.87]
      ]);
    }
    room.interiorDressing={
      frame, rugKind:rug, carpets, focal:center, pieces:lots, replacement,
      seed, purpose, uses:requested, seats, chairLayouts, wallStorage, tavernPilot, legacyTables, legacyCases, omitted, activityMount, drawingRoom,
    };
  }
