  // Ground-floor fixtures in parcel-local tiles. A desk is centred between
  // the host and the guest. The longer dimension follows the aisle.
  function shopBay(role,x,y,u,v,span=1.38){
    const deep=Math.abs(u-x)+Math.abs(v-y)===2?.66:.47;
    const w=x===u?span:deep,h=y===v?span:deep;
    return {role,x,y,u,v,desk:{art:'desk:'+role,x:(x+u+1-w)/2,y:(y+v+1-h)/2,w,h}};
  }

  function fitRegionalShops(m,reachable){
    const lots=new Map(m.blds.map(b=>[b.plan?.id,b]));
    const staff=new Map();
    m.shopCustomers=new Set();
    for(const e of m.ents)if(e.tradeTown>1&&!e.tradeMarket)
      staff.set(e.tradeTown+':'+e.tradeRole,e);

    // Retire the generic fitting and its coarse reservation together. Keep
    // walls, doorways, flights, occupants and plotted workstations intact.
    function refit(b,keep=[]){
      // Compact corners are already enclosed by the two returning wall
      // strips. The tile mask also generated a full post diagonally inside
      // each elbow. Open those recesses without changing any outside edge.
      if(b.w<=7&&b.h<=7){
        const shape=regionalShape(b);
        shape.partitions=shape.partitions.filter(({x,y})=>{
          if(![-1,1].some(dx=>[-1,1].some(dy=>!b.plan.tiles[(y+dy)*b.w+x+dx])))return true;
          shape.partitionCells.delete(y*b.w+x);
          m.solid[(b.y+y)*m.w+b.x+x]=0;
          return false;
        });
      }
      const d=b.interiorDressing;
      if(d){
        for(const i of b.furnitureReservations||[])m.solid[i]=0;
        b.furnitureReservations?.clear();
        d.pieces=[];d.replacement=d.focal=d.wallStorage=null;
        d.legacyTables.clear();d.legacyCases.clear();
      }
      b.furniture=b.furniture.filter(f=>keep.includes(f.p.replace(/^f\d+_/,'')));
      if(b.venueBench){
        const e=b.venueBench;
        e.fittedBench=[e.x-.20,e.y+.10,1.40,.64];
        add(b,'bench',e.x-b.x-.20,e.y-b.y+.10,1.40,.64);
      }
      floorSolids.delete(b);
    }
    function add(b,art,x,y,w,h){
      (b.shopFittings??=[]).push({art,x,y,w,h});
      floorSolids.delete(b);
    }
    function seat(b,role,x,y,u,v,desk){
      const town=b.blackwake?9:b.r;
      const e=staff.get(town+':'+role);
      if(!e)throw Error('Missing '+role+' at '+b.plan.id);
      const index=(b.y+y)*m.w+b.x+x;
      // The old mask marks an entire tile around a .13-tile wall. A fixed
      // attendant can use the recess on its inner side. Keep the occupied
      // cell closed to through traffic and the wall edges solid.
      if(b.plan.tiles[y*b.w+x]===Buildings.WALL)m.solid[index]=0;
      e.solid=1;
      regionalMoveOccupant(m,e,b.x+x,b.y+y);
      e.venueId=b.plan.id;
      e.tradeFront=false;
      e.tradeCustomer=[b.x+u,b.y+v];
      m.shopCustomers.add((b.y+v)*m.w+b.x+u);
      e.shopDesk=desk;
      faceActor(e,u-x,v-y);
      if(desk!==true)(b.shopFittings??=[]).push(desk);
      floorSolids.delete(b);
    }
    function serve(b,...args){
      const {role,x,y,u,v,desk}=shopBay(...args);
      if(role==='guild Contact')desk.art='desk:bookseller';
      if(role==='passage Broker')desk.art='desk:cartographer';
      seat(b,role,x,y,u,v,desk);
    }
    function piece(b,key,x,y,id,turn=0,variant=0){
      const p={...regionalInteriorPiece(key,b),x,y,turn};
      if(id==='guest-bed')p.sleep={x,y,turn};
      else if(id){
        p.furnishingId=id;
        p.settings=furnishingSettingsFor(regionalTableUse(key,b),id,variant);
      }
      b.interiorDressing.pieces.push(p);
      b.interiorDressing.focal??=p;
      floorSolids.delete(b);
    }

    // Keep the lesson bench by the tools. The quay hearth clears the deck
    // turn. The bridge has a bevel on its south-west corner.
    const forges={
      'building-2-614-1029':[[1,3,1,4,1.32],[4,3,4,4,1.42],
        ['forge',.17,2.19,1.54,.78],['quench',1.16,1.14,.56,.73],['anvil',2.08,2.11,.86,.68],
        ['tools',1.27,.19,2.48,.53],['blades',.21,3.28,.54,1.86],['armor',4.46,.21,1.28,.64]],
      'building-3-584-765':[[1,2,1,3,1.36],[5,2,5,3,1.79],
        ['forge',.26,.22,1.85,.85],['quench',.25,1.36,.89,.82],['anvil',4.04,1.97,.81,.68],
        ['tools',2.29,.23,1.99,.52],['blades',.20,2.46,.54,1.88],['armor',5.08,.2,2.19,.62]],
      'building-4-363-717':[[2,2,2,3,1.45],[5,2,5,3,1.85],
        ['forge',.22,.22,1.51,.87],['quench',.25,1.31,.68,.71],['anvil',4.03,1.95,.81,.71],
        ['tools',2.14,.21,1.72,.56],['blades',4.33,.23,1.91,.59],['armor',7.15,.93,.58,1.91]],
      'building-5-118-511':[[1,2,1,4,1.48],[5,2,5,4,2.16],
        ['forge',.25,.2,2.34,.86],['quench',.24,1.27,.93,.91],['anvil',3.79,2.05,.84,.62],
        ['tools',3.11,.18,2.36,.67],['blades',.19,3.16,.48,2.11],['armor',7.03,1.13,.71,2.12],['ingots',5.88,.21,1.69,.72]],
      'building-6-620-440':[[1,2,1,3,1.20],[4,2,4,3,1.45],
        ['forge',.26,.23,1.43,.91],['quench',.25,1.37,.67,.64],['anvil',3.29,1.54,.71,.60],
        ['tools',1.96,.21,1.65,.59],['blades',.25,2.65,.55,1.76],['armor',3.99,.20,1.76,.59]],
      'building-7-616-149':[[2,2,2,3,1.82],[6,2,6,3,1.72],
        ['forge',5.39,.22,2.06,.94],['quench',6.97,1.45,.78,.77],['anvil',4.72,1.79,.80,.68],
        ['tools',2.71,.21,2.14,.53],['blades',.24,.24,1.93,.65],['armor',7.21,3.33,.53,1.43],['ingots',.27,1.14,.66,1.28]]
    };
    for(const [id,[smith,armor,...fixtures]] of Object.entries(forges)){
      const b=lots.get(id);
      refit(b);
      const apprentice=m.ents.find(e=>e.kind==='venuefolk'&&e.venueId===id);
      regionalMoveOccupant(m,apprentice,b.x+4,b.y+1);
      apprentice.regionalDuty.home=[apprentice.x,apprentice.y];
      serve(b,'weaponsmith',...smith);
      serve(b,'armorer',...armor);
      for(const f of fixtures)add(b,...f);
    }
    const tools=lots.get('building-8-354-193');
    refit(tools);
    serve(tools,'tools',1,2,2,2,1.14);
    add(tools,'stock:tools',.21,.22,2.19,.50);
    add(tools,'bench',.25,1.02,1.47,.67);
    add(tools,'packing',3.82,1.23,1.86,.63);
    add(tools,'ingots',1.22,3.19,1.39,.57);
    const foundry=lots.get('building-8-275-184');
    refit(foundry);
    serve(foundry,'weaponsmith',2,4,2,6,2.36);
    serve(foundry,'armorer',7,4,7,6,2.59);
    add(foundry,'forge',3.33,.26,2.40,1.27);
    add(foundry,'ingots',6.07,.37,1.60,.64);
    add(foundry,'quench',7.95,.38,1.46,.82);
    add(foundry,'anvil',4.49,2.48,1.26,.86);
    add(foundry,'tools',.21,2.27,2.28,.53);
    add(foundry,'blades',.22,3.09,.60,2.10);
    add(foundry,'armor',9.10,2.37,.61,2.89);
    add(foundry,'bench',6.75,2.37,1.91,.81);

    // Weighing and packing stay on the receiving side, behind the queue.
    // The rear of the Hill and Council shops is interrupted by a side yard.
    const grocers={
      'building-2-642-1025':[[.25,.21,2.40,.52],['barrels',4.38,.28,1.19,.88],[4.98,1.39,.71,1.24]],
      'building-3-542-778':[[.23,.23,1.94,.48],['sacks',2.43,.24,1.16,.66],[.20,1.12,.71,1.45]],
      'building-4-373-694':[[2.79,.20,1.52,.52],['sacks',4.47,.30,1.17,.69],[.22,2.59,1.17,.61]],
      'building-5-123-522':[[1.09,.20,2.04,.54],['oven',3.93,.27,1.63,.94],[.23,1.17,.67,1.44]],
      'building-6-613-440':[[.23,.24,1.96,.56],['barrels',4.03,.27,1.56,.81],[2.68,.24,1.11,.63]],
      'building-7-642-159':[[.29,.22,2.51,.50],['oven',4.18,.20,1.49,1.04],[.21,1.10,.64,1.67]],
      'building-8-350-216':[[1.09,.21,2.43,.47],['barrels',.24,.24,.72,1.19],[.24,1.77,.71,1.32]],
    };
    for(const [id,[shelf,bulk,pack]] of Object.entries(grocers)){
      const b=lots.get(id);
      refit(b);
      serve(b,'provisioner',2,1,2,2,1.79);
      add(b,'stock:provisioner',...shelf);
      add(b,...bulk);
      add(b,'packing',...pack);
    }

    // Residential trades use the two returns of the same parlour. The bed
    // stays in the deep corner, separate from stock and street deliveries.
    const parlours={
      'building-2-607-1026':['fishmonger','tackle', .64,3.06,2.31,.20,1.43,.57],
      'building-3-552-782':['carpenter','tools',.66,3.00,2.16,.22,2.27,.55],
      'building-4-344-683':['carpenter','tools',4.31,3.06,1.21,.21,1.53,.53],
      'building-5-117-537':['fishmonger','tackle',4.29,3.07,1.30,.19,1.44,.60],
      'building-6-591-412':['carpenter','tools',.63,3.08,2.17,.22,1.52,.59],
      'building-7-629-172':['carpenter','tools',4.32,3.12,1.24,.24,1.49,.53],
      'building-7-648-169':['fishmonger','tackle',.61,3.05,2.40,.26,2.14,.53],
    };
    for(const [id,[first,second,bx,by,...shelf]] of Object.entries(parlours)){
      const b=lots.get(id);
      refit(b);
      const left=bx<2;
      serve(b,first,left?1:3,1,left?1:3,2,1.12);
      serve(b,second,2,1,2,2,.81);
      add(b,'stock:'+second,...shelf);
      add(b,'stock:'+first,left?.23:4.03,1.19,.73,.56);
      piece(b,'bed',bx,by,'guest-bed');
    }
    const fordFish=lots.get('building-4-331-712');
    refit(fordFish);
    serve(fordFish,'fishmonger',1,0,1,1,1.26);
    serve(fordFish,'tackle',3,0,3,1,1.33);
    add(fordFish,'stock:fishmonger',.22,.23,.58,1.08);
    add(fordFish,'stock:tackle',4.19,.22,.58,1.47);
    piece(fordFish,'bed',.66,2.10,'guest-bed');
    const copperJoiner=lots.get('building-5-102-537');
    refit(copperJoiner);
    serve(copperJoiner,'carpenter',1,1,1,2,1.35);
    serve(copperJoiner,'tools',3,0,3,1,1.17);
    add(copperJoiner,'stock:carpenter',.20,.22,2.18,.57);
    add(copperJoiner,'stock:tools',4.22,.24,.53,1.44);
    piece(copperJoiner,'bed',.67,3.10,'guest-bed');
    const jewelers={
      'building-2-637-1028':[[1,0,1,1,1.21],[.21,.24,.52,1.39],[4.33,2.10]],
      'building-3-547-778':[[3,1,3,2,1.38],[1.20,.23,1.57,.43],[.78,2.00]],
      'building-4-334-718':[[3,1,3,2,1.51],[1.21,.24,1.27,.59],[1.58,2.73]],
      'building-6-630-413':[[1,1,1,2,1.32],[.26,.19,1.64,.54],[4.24,1.01]],
      'building-7-637-172':[[1,0,1,1,1.29],[.19,.24,.50,1.34],[4.28,2.62]],
    };
    for(const [id,[clerk,shelf,bed]] of Object.entries(jewelers)){
      const b=lots.get(id);
      refit(b);
      serve(b,'jeweler',...clerk);
      add(b,'stock:jeweler',...shelf);
      piece(b,'bed',...bed,'guest-bed');
    }

    // Lodge, assay court and archive share their public routes with story
    // visitors. Keep tables, archives and all authored resident positions.
    const halls={
      'civic-2':[
        ['carpenter',2,7,3,7,1.45],['tools',10,7,10,8,1.49]],
      'civic-3':[['bookseller',8,2,8,4,2.24]],
      'civic-5':[['jeweler',3,5,3,7,1.42],['stonemason',7,5,7,7,2.05]],
      'civic-6':[['bookseller',1,8,2,8,1.73]],
      'civic-7':[['bookseller',1,6,2,6,1.74]],
    };
    for(const [id,bays] of Object.entries(halls)){
      const b=lots.get(id);
      // Leave a way around the counter to the clerk behind it.
      for(const f of b.furniture){
        if(!f.p.endsWith('_counter'))continue;
        if((id==='civic-7'||id==='civic-5')&&f.y===2.85){
          const i=(b.y+2)*m.w+b.x+Math.floor(f.x);
          if(b.furnitureReservations.delete(i))m.solid[i]=0;
          f.x=id==='civic-7'?.78:f.x+1.97;
        }
        f.fit=['Sales counter',.98,.61,1.10];
      }
      for(const p of b.interiorDressing.pieces)if(p.key==='hearth')p.y=.57;
      for(const bay of bays)serve(b,...bay);
    }
    add(lots.get('civic-2'),'stock:tools',11.34,6.13,.45,2.14);
    add(lots.get('civic-3'),'stock:bookseller',8.32,.27,2.69,.60);
    add(lots.get('civic-5'),'stock:jeweler',.19,3.42,1.42,.53);
    add(lots.get('civic-5'),'stock:stonemason',8.94,4.47,.83,2.67);
    add(lots.get('civic-6'),'stock:bookseller',.21,7.24,.54,2.26);
    add(lots.get('civic-7'),'stock:bookseller',.20,5.10,.56,1.94);
    const guild=lots.get('building-2-629-1028');
    refit(guild);
    serve(guild,'bookseller',4,1,4,2,1.31);
    add(guild,'stock:bookseller',3.11,.24,1.53,.55);
    piece(guild,'desk',1.40,1.62,'compact-table');

    // The tellers keep their existing safes and bank staff. The low till
    // crosses the west aisle, clear of the cellar turn and seated clerk.
    const banks=[,,1.24,1.39,1.31,1.21,1.30,1.34,1.36];
    const architects=[,,[2,1,1.05],[2,1,1.18],[1,2,1.06],[2,1,1.19],[2,1,1.17],[2,1,.91],[2,1,1.13]];
    const stables=[,,[4,4,4,5,1.86],[3,4,3,5,2.21],[6,3,6,4,1.64],[4,4,4,5,1.98],[4,4,4,6,1.91],
      [6,4,6,5,1.81],[5,4,5,5,1.78]];
    for(let r=2;r<=8;r++){
      const bank=lots.get('bank-'+r);
      bank.furniture=bank.furniture.filter(f=>f.p.endsWith('_chest'));
      bank.interiorDressing.pieces=bank.interiorDressing.pieces.filter(p=>p.key!=='cabinet');
      add(bank,'stock:banker',.62,1.14,.65,1.67);
      piece(bank,'vaultStack',4.28,1.11);
      serve(bank,'banker',2,1,3,1,banks[r]);
      serve(lots.get('architect-'+r),'architect',1,1,...architects[r]);
      const stable=lots.get('stable-'+r);
      serve(stable,'stablekeeper',...stables[r]);
      add(stable,'stock:stablekeeper',.23,2.53,.55,r===4?1.03:1.42);
    }
    // The chart table, sample maps and individual survey instruments remain
    // with each mapmaker. Keep the chart purchase an adjacent interaction.
    const mapRooms={
      'building-2-614-1000':[4,3,4,4,1.24],
      'building-3-566-740':[4,3,3,3,1.18],
      'building-4-351-678':[4,3,4,4,1.34],
      'building-5-96-499':[4,3,4,4,1.43],
      'building-6-607-447':[4,3,3,3,1.13],
      'building-7-627-131':[4,4,4,5,1.19],
      'building-8-275-204':[4,3,4,4,1.09],
    };
    for(const [id,bay] of Object.entries(mapRooms))serve(lots.get(id),'cartographer',...bay);
    const atlas=lots.get('building-8-275-204');
    atlas.furniture=atlas.furniture.filter(f=>!f.p.endsWith('map_cabinet'));
    const mapRoom=lots.get('building-4-351-678');
    serve(mapRoom,'bookseller',6,4,6,5,1.38);
    add(mapRoom,'stock:bookseller',7.19,3.01,.51,2.32);

    // Keep the cot and existing patient at the west end, treatment at the
    // bedside and a separate dispensary along the north wall. The entire
    // southern approach to the right-hand flight remains clear.
    const wards={
      'building-2-619-1029':[1.53,3.33,1.88],
      'building-3-584-785':[1.36,3.20,2.44],
      'building-4-336-684':[1.48,3.12,2.20],
      'building-5-87-537':[1.67,3.15,2.65],
      'building-6-605-412':[1.57,3.41,1.89],
      'building-7-617-142':[1.19,3.38,2.13],
      'building-8-304-187':[1.69,3.05,2.46],
    };
    for(const [id,[length,x,w]] of Object.entries(wards)){
      const b=lots.get(id);
      refit(b);
      piece(b,'bed',.68,2.86,'guest-bed');
      serve(b,'healer',2,1,2,2,1.08);
      serve(b,'apothecary',4,1,3,1,length);
      add(b,'stock:apothecary',x,.18,w,.43);
      piece(b,'settle',1.91,3.68);
      piece(b,'cabinet',.55,1.42);
    }

    // Keep the seated diners and serving tables. In the split taverns the
    // north bar tucks into its own bay above the landing.
    const bars={
      'building-2-605-1015':[5,3,4,3,1.12],
      'building-3-539-767':[5,2,5,3,1.49],
      'building-4-337-711':[3,2,3,3,1.22],
      'building-5-113-519':[5,2,5,3,1.34],
      'building-6-591-442':[5,4,4,4,1.04],
      'building-7-649-145':[5,2,5,3,1.53],
      'building-8-303-213':[3,2,3,3,1.16],
    };
    for(const [id,bay] of Object.entries(bars)){
      const b=lots.get(id);
      refit(b);
      serve(b,'innkeeper',...bay);
      piece(b,'dining',1.48,b.r===4||b.r===8?4.81:4.52,'dining-table',1,b.r);
      if(b.r===4||b.r===8){
        add(b,'barrels',4.29,3.15,1.28,.64);
        piece(b,'hearth',3.52,.61);
        piece(b,'settle',4.50,5.46);
      }else if(b.r===6){
        add(b,'barrels',2.72,.23,1.42,.72);
        piece(b,'hearth',1.29,.61);
      }else{
        add(b,'barrels',b.r===2?3.39:4.15,1.07,1.18,.75);
        piece(b,'hearth',b.r===2?3.97:4.69,.59);
      }
    }


    // Merchants' Quarter. Freight stays in the long return. Keep the
    // receiving doors and the route to the old ledger desk open.
    const warehouse=lots.get('building-8-262-230');
    serve(warehouse,'carpenter',5,6,5,8,2.76);
    add(warehouse,'stock:carpenter',.28,2.11,.74,3.15);
    add(warehouse,'bench',2.32,2.17,3.21,1.04);
    add(warehouse,'packing',9.01,7.31,2.46,1.28);
    add(warehouse,'barrels',13.26,7.21,1.95,1.31);
    add(warehouse,'sacks',13.25,8.93,1.91,1.12);
    // Keep the sample stock under cover and put work in the side wings.
    const merchants={
      'building-8-394-204':[['stonemason',2,3,2,5,2.64],[.27,1.05,.77,2.77],
        ['bench',1.64,.49,2.87,1.08],['tools',5.97,2.30,2.35,.57],['packing',6.67,5.21,1.47,.95]],
      'building-8-379-229':[['jeweler',1,3,3,3,2.13],[.24,.26,2.91,.58],
        ['bench',3.81,1.26,.82,1.87],['packing',6.06,4.31,1.94,.89]],
      'building-8-309-167':[['stationer',2,2,4,2,2.28],[.22,.28,.66,2.61],
        ['packing',7.22,3.40,2.20,.84],['sacks',10.03,3.42,1.32,.95]],
      'building-8-321-167':[['printer',1,2,3,2,1.94],[.25,.27,2.61,.61],
        ['bench',5.18,1.43,1.21,1.88],['packing',4.24,4.20,1.83,.76]],
      'building-8-345-167':[['dye',2,2,2,4,2.60],[.25,.25,.69,2.55],
        ['barrels',7.27,1.38,1.71,1.06],['bench',9.43,1.33,1.91,.76]],
      'building-8-357-167':[['clothier',4,2,4,4,2.29],[3.24,.19,2.81,.61],
        ['bench',.28,1.29,2.20,.71],['packing',.34,4.28,1.19,1.26]],
      'building-8-369-167':[['bookseller',3,2,3,4,1.43],[.26,.29,2.62,.63],
        ['bench',7.21,1.46,2.34,.91],['packing',9.91,1.44,1.32,.82]],
      'building-8-381-167':[['mapSeller',1,2,2,2,1.63],[.28,.26,2.54,.63],
        ['packing',4.59,4.86,1.85,.78]],
    };
    for(const [id,[bay,rack,...pieces]] of Object.entries(merchants)){
      const b=lots.get(id);
      refit(b);
      serve(b,...bay);
      add(b,'stock:'+bay[0],...rack);
      for(const fitting of pieces)add(b,...fitting);
      if(b.regionalTrade){
        const position=bay[0]==='bookseller'?[4.93,4.10]:bay[0]==='clothier'?[5.89,5.16]:[1.21,4.30];
        piece(b,'tea',...position,'compact-table',0,bay[1]);
      }
    }

    // Built after the regional survey, the private harbour still needs the
    // same roof and threshold indexes. Its sites stay with the private map.
    const privateShops={
      tavern:[[['innkeeper',4,1,4,3,2.72]],['barrels',.39,.32,1.76,.82],['stock:innkeeper',3.05,.19,2.48,.58],['oven',6.33,.33,1.59,1.06]],
      bank:[[['banker',2,1,2,3,2.36]],['stock:banker',.23,.22,2.36,.58],['bench',5.38,1.21,1.92,.83]],
      market:[[['stallkeeper',1,1,1,3,1.96],['provisioner',5,1,5,3,2.28]],['stock:stallkeeper',.33,.22,2.21,.58],
        ['stock:provisioner',4.13,.23,2.45,.61],['sacks',6.84,1.25,.83,1.78],['packing',.47,4.57,1.78,.83]],
      healer:[[['healer',1,1,1,3,1.98],['apothecary',5,1,5,3,2.12]],['stock:apothecary',4.27,.27,2.18,.56],['bench',.53,.23,2.30,.67]],
      smith:[[['weaponsmith',1,2,1,4,2.16],['armorer',5,2,5,4,2.10]],['forge',.36,.32,2.13,1.14],
        ['anvil',2.78,1.63,1.19,.73],['quench',3.19,.25,1.57,.83],['tools',5.03,.27,2.34,.56],
        ['armor',7.06,1.40,.59,2.16],['blades',.25,1.79,.49,1.20]],
      guild:[[['guild Contact',5,1,5,3,2.33]],['stock:bookseller',4.17,.28,2.78,.58],['packing',.31,1.03,1.84,.79]],
      broker:[[['passage Broker',2,1,2,3,2.63]],['stock:cartographer',.28,.28,2.78,.49],['barrels',5.17,.43,1.53,1.05]],
      stable:[[['stablekeeper',6,2,6,4,1.96]],['stock:stablekeeper',.31,2.34,.57,1.86]],
      builder:[[['architect',2,2,4,2,2.56]],['stock:architect',.27,1.22,.73,2.86],['bench',5.66,1.62,2.47,.93],['tools',5.16,.31,2.97,.61]],
    };
    for(const [use,[bays,...pieces]] of Object.entries(privateShops)){
      const b=lots.get('blackwake:'+use);
      for(const [i,roof] of b.plan.roof.entries())if(roof)
        m.venueRoofs.set(b.x+i%b.w+(b.y+Math.floor(i/b.w))*m.w,b);
      for(const d of b.plan.doors)for(const p of [d,d.inside,d.outside])
        m.doorApproaches.add(b.x+p.x+(b.y+p.y)*m.w);
      refit(b,use==='guild'?['rtable','stool']:[]);
      if(use==='tavern')b.furniture.push({p:'f'+b.r+'_ltable',x:1.88,y:4.18},{p:'f'+b.r+'_stool',x:1.67,y:4.82});
      for(const bay of bays)serve(b,...bay);
      for(const fitting of pieces)add(b,...fitting);
    }


    // The small homes have an inset threshold. Use the strip beside it
    // for a bed, with a lamp or a meal on the opposite return. The
    // offsets refer to the existing raised or recessed wall of each home.
    const cottages={
      'building-2-650-1028':[.69,2.69,3.36,1.53,'bedside'],
      'building-2-662-1028':[4.31,2.11,1.10,1.28,'tea'],
      'building-3-560-787':[3.45,1.08,.94,2.11,'bedside'],
      'building-3-571-788':[3.56,1.09,1.24,2.19,'tea'],
      'building-4-366-682':[.67,2.93,3.14,1.19,'tea'],
      'building-5-82-538':[3.76,1.15,.91,2.16,'bedside'],
      'building-5-95-537':[.68,2.74,3.54,1.30,'tea'],
      'building-6-583-413':[3.28,1.06,1.22,1.93,'bedside'],
      'building-6-623-413':[1.69,1.10,3.92,2.40,'tea'],
      'building-7-656-169':[.83,1.03,3.26,1.28,'bedside'],
      'building-8-314-179':[.68,2.30,3.65,1.10,'tea'],
      'building-8-336-178':[3.53,1.13,1.14,2.39,'bedside'],
      'building-8-342-179':[.83,2.63,3.07,1.14,'bedside'],
      'building-8-350-225':[.73,2.41,3.11,1.22,'tea'],
      'building-8-303-143':[3.42,1.13,1.34,2.19,'bedside'],
      'building-8-347-143':[.85,1.23,3.61,2.82,'tea'],
      'building-8-396-143':[4.82,1.02,1.36,1.84,'tea'],
      'building-8-350-151':[2.20,1.09,3.71,3.44,'bedside'],
      'building-8-303-152':[4.78,1.03,1.11,2.65,'tea'],
      'building-8-396-152':[3.81,1.31,1.24,1.42,'bedside'],
    };
    for(const [id,[bx,by,x,y,use]] of Object.entries(cottages)){
      const b=lots.get(id);
      refit(b);
      piece(b,'bed',bx,by,'guest-bed');
      piece(b,use,x,y,'compact-table',0,b.interiorDressing.seed);
    }
    // City rooms have space for a separate reading or dining area.
    // Bed, bedside table, sitting surface, storage. Keep the doorway axis
    // free even in the double-fronted houses on the northern street.
    const houses={
      '275-145':[4.68,1.12,3.53,1.17,2.13,4.48,7.58,5.40,'reader'],
      '290-145':[8.69,1.08,7.44,1.08,2.31,4.36,5.38,1.23,'dining'],
      '363-145':[1.11,1.19,2.30,1.01,5.61,5.09,1.32,5.76,'tea'],
      '275-158':[3.71,1.14,3.27,2.63,1.68,5.34,6.84,5.60,'reader'],
      '290-158':[4.20,1.12,2.89,1.29,2.48,4.31,6.32,4.34,'dining'],
      '260-184':[1.07,1.03,2.33,1.03,5.88,5.18,2.36,6.42,'reader'],
      '290-184':[4.49,1.18,3.31,1.34,1.76,5.26,6.43,5.01,'dining'],
      '394-184':[3.60,1.16,3.61,2.54,1.79,4.86,6.45,5.42,'tea'],
      '260-204':[5.70,1.19,4.32,1.14,2.69,4.78,8.59,5.20,'reader'],
      '290-204':[4.14,1.12,2.95,1.04,6.09,5.26,1.40,5.28,'dining'],
      '363-204':[8.15,1.12,6.80,1.28,2.45,4.43,13.67,2.31,'reader'],
      '379-204':[2.39,1.10,1.24,1.28,1.57,5.32,6.47,5.70,'tea'],
      '290-229':[4.29,1.11,5.61,1.07,7.56,4.32,1.56,5.19,'dining'],
      '340-229':[6.83,1.18,5.46,1.16,1.96,4.47,5.85,4.40,'tea'],
      '363-229':[4.19,1.27,2.98,1.21,1.92,5.38,7.42,4.87,'reader'],
      '394-229':[6.77,1.18,5.48,1.11,2.41,5.55,6.65,5.31,'dining'],
      '340-248':[1.16,1.34,2.48,1.09,6.67,4.06,1.45,5.15,'tea'],
      '363-248':[8.61,1.08,7.34,1.15,2.22,5.14,4.78,1.24,'reader'],
      '394-248':[3.61,1.12,3.59,2.62,1.89,5.63,6.63,5.78,'dining'],
      '357-156':[5.79,1.21,4.49,1.17,1.95,4.29,5.73,4.32,'tea'],
      '393-167':[5.65,1.12,4.29,1.27,1.64,2.84,5.33,3.50,'reader'],
      '381-178':[3.44,1.11,2.21,1.23,1.64,3.64,5.55,4.39,'tea'],
      '381-189':[.87,1.28,2.12,1.26,5.48,4.66,1.48,3.78,'tea'],
      '261-255':[5.84,1.15,4.61,1.19,1.79,3.48,4.39,5.18,'reader'],
      '273-255':[5.89,1.14,4.51,1.13,1.63,4.64,5.56,4.63,'tea'],
      '285-255':[4.33,1.16,3.03,1.14,5.24,4.11,1.33,2.96,'tea'],
      '297-255':[1.26,1.03,2.41,1.28,5.35,4.76,1.39,3.93,'tea'],
      '309-255':[4.81,1.12,3.63,1.27,9.53,2.39,1.33,3.15,'reader'],
      '321-255':[1.22,1.18,2.54,1.31,5.21,3.56,1.43,3.65,'dining'],
    };
    for(const [address,[bx,by,lx,ly,x,y,cx,cy,use]] of Object.entries(houses)){
      const b=lots.get('building-8-'+address);
      refit(b);
      const d=b.interiorDressing;
      piece(b,'bed',bx,by,'guest-bed');
      piece(b,'bedside',lx,ly,'compact-table',0,d.seed);
      piece(b,use,x,y,use==='reader'?'reading-table':use==='tea'?'compact-table':'dining-table',0,d.seed);
      piece(b,'chest',cx,cy);
      d.carpets=[{x:x-.94,y:y-.62,w:1.88,h:1.61}];
    }
    const workshops={
      '260-145':[['bench',.26,2.66,.83,2.18],['tools',.36,.29,2.30,.59],['packing',5.12,4.63,1.84,1.08]],
      '260-158':[['packing',2.29,3.02,2.38,1.17],['sacks',6.51,3.35,1.69,1.07],['barrels',.32,2.65,1.41,.87]],
      '379-248':[['bench',3.11,.57,2.74,.93],['tools',.34,3.16,.59,1.93],['sacks',5.68,4.42,1.67,.89]],
    };
    for(const [address,pieces] of Object.entries(workshops)){
      const b=lots.get('building-8-'+address);
      refit(b);
      for(const p of pieces)add(b,...p);
    }


    // Rural lots are fitted after terrain, wildlife and roads. Keep their
    // original footprint, role, palette and yard owner. A south door at
    // bay two leaves the owner's outside position at bay one undisturbed.
    // Rows follow homestead IDs h<region>-<index>. Each records the rear
    // work surface, its width, the bed wall and the table setting.
    const farms=[null,
      [['stock:tackle',1.72,'E','tea'],['preserves',1.46,'W','tea'],['sacks',1.87,'W','bedside'],
        ['tools',1.55,'E','bedside'],['stock:carpenter',1.80,'W','tea'],['stock:clothier',1.84,'E','tea'],['stock:bookseller',1.42,'W','bedside']],
      [['stock:apothecary',1.79,'E','tea'],['stock:tools',1.48,'W','bedside'],['stock:fishmonger',1.77,'W','tea'],
        ['preserves',1.61,'E','bedside'],['stock:farm',1.72,'E','tea'],['tools',1.82,'W','bedside'],['bench',1.90,'E','tea']],
      [['ingots',1.74,'W','bedside'],['sacks',1.69,'E','tea'],['stock:apothecary',1.46,'W','tea'],
        ['bench',1.79,'W','bedside'],['stock:tackle',1.60,'E','bedside'],['preserves',1.73,'W','tea'],['stock:farm',1.81,'E','bedside']],
      [['stock:clothier',1.42,'W','bedside'],['stock:bookseller',1.65,'E','tea'],['ingots',1.47,'E','bedside'],
        ['sacks',1.58,'W','tea'],['stock:apothecary',1.86,'E','bedside'],['tools',1.35,'W','tea'],['stock:fishmonger',1.82,'E','tea']],
      [['tools',1.65,'W','bedside'],['bench',1.73,'E','tea'],['stock:clothier',1.78,'W','tea'],
        ['stock:bookseller',1.52,'E','bedside'],['ingots',1.82,'W','tea'],['sacks',1.79,'E','bedside'],['stock:apothecary',1.70,'W','bedside']],
      [['preserves',1.89,'E','tea'],['sacks',1.92,'W','tea'],['tools',1.46,'W','bedside'],
        ['stock:carpenter',1.92,'E','bedside'],['stock:clothier',1.56,'W','tea'],['stock:bookseller',1.63,'E','bedside'],['ingots',1.52,'W','tea']],
      [['bench',1.74,'E','bedside'],['stock:tackle',1.64,'W','tea'],['preserves',1.55,'W','bedside'],
        ['stock:farm',1.67,'E','bedside'],['tools',1.83,'W','tea'],['stock:carpenter',1.69,'E','tea'],['stock:clothier',1.73,'E','bedside']],
      [['sacks',1.60,'E','tea'],['stock:apothecary',1.58,'W','bedside'],['stock:tools',1.86,'E','tea'],
        ['stock:fishmonger',1.67,'W','bedside'],['preserves',1.66,'E','tea'],['stock:farm',1.89,'W','tea'],['tools',1.59,'E','bedside']],
    ];
    const yards=new Map();
    for(const site of m.sites)if(site.kind==='home'){
      yards.set((site.y-3)*m.w+site.x-1,site);
      if(site.role==='farmer'||site.role==='shepherd')yards.set((site.y-3)*m.w+site.x+4,site);
    }
    for(const b of m.blds){
      if(b.plan||b.w!==4||b.h!==3)continue;
      const site=yards.get(b.y*m.w+b.x);
      if(!site)continue;
      const annex=site.x+4===b.x;
      const [stock,length,bedWall,setting]=farms[site.r][Number(site.id.split('-')[1])];
      const id='homestead:'+site.id+(annex?':'+b.slot:'');
      const plan=Buildings.compile({id,x:b.x,y:b.y,w:b.w,h:b.h,homestead:true});
      const d=plan.doors[0],cell=(u,v)=>(b.y+v)*m.w+b.x+u;
      b.homesteadId=site.id;
      worldBuilding(m,b,{plan,name:site.name});
      b.furniture=[];
      // The two formerly solid cells can only be entered from this apron.
      for(const [i,roof] of plan.roof.entries())if(roof){
        const index=cell(i%b.w,Math.floor(i/b.w));
        m.venueRoofs.set(index,b);
        if(!m.solid[index])reachable[index]=reachable[cell(d.outside.x,d.outside.y)];
      }
      for(const {x,y} of [d,d.inside,d.outside])m.doorApproaches.add(cell(x,y));
      const east=bedWall==='E';
      if(annex){
        const barn=b.slot==='barn';
        add(b,barn?'sacks':'stock:stablekeeper',.22,.20,length,.64);
        add(b,barn?'packing':'bench',.25,1.21,.78,1.35);
        add(b,barn?'barrels':'sacks',3.05,.40,.71,1.31);
        continue;
      }
      const seed=Math.floor(hash(b.x,b.y,915)*0x1000000);
      b.interiorDressing={pieces:[],frame:'painting',seed,legacyTables:new Map(),legacyCases:new Map(),
        carpets:[{x:1.30,y:1.04,w:1.43,h:.93}],seats:new Set(),chairLayouts:new Map()};
      add(b,stock,east?3.75-length:.25,.21,length,.61);
      piece(b,'bed',east?3.32:.68,1.81,'guest-bed');
      piece(b,setting,east?.77:3.25,1.46,'compact-table',0,seed);
    }

  }
