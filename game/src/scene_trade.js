  // Keys are public sign types. Values are persisted building identities, never lot indices.
  const tradeAddresses=[null,
    // Tallyport
    {smith:'building-1-334-937', stable:'stable-1', bank:'bank-1',
      healer:'building-1-302-914', tavern:'building-1-317-949', architect:'architect-1',
      jeweler:'building-1-335-913', books:'civic-1', fishmonger:'building-1-302-953',
      carpenter:'building-1-302-970', shop:'building-1-342-924', tools:'building-1-302-970',
      cartographer:'building-1-323-913', guild:'building-1-311-923', dojo:'dojo-1',
      casino:'casino-1'},
    // Brackwater
    {smith:'building-2-614-1029', stable:'stable-2', bank:'bank-2',
      healer:'building-2-619-1029', tavern:'building-2-605-1015', architect:'architect-2',
      jeweler:'building-2-637-1028', books:'building-2-629-1028', fishmonger:'building-2-607-1026',
      carpenter:'civic-2', shop:'building-2-642-1025', tools:'civic-2',
      cartographer:'building-2-614-1000', guild:'building-2-629-1028', dojo:'dojo-2',
      casino:'casino-2'},
    // Haverly
    {smith:'building-3-584-765', stable:'stable-3', bank:'bank-3',
      healer:'building-3-584-785', tavern:'building-3-539-767', architect:'architect-3',
      jeweler:'building-3-547-778', books:'civic-3', carpenter:'building-3-552-782',
      shop:'building-3-542-778', tools:'building-3-552-782', cartographer:'building-3-566-740',
      guild:'building-3-561-749', dojo:'dojo-3', casino:'casino-3'},
    // Four Fords
    {smith:'building-4-363-717', stable:'stable-4', bank:'bank-4',
      healer:'building-4-336-684', tavern:'building-4-337-711', architect:'architect-4',
      jeweler:'building-4-334-718', fishmonger:'building-4-331-712',
      carpenter:'building-4-344-683', shop:'building-4-373-694', tools:'building-4-344-683',
      cartographer:'building-4-351-678', books:'building-4-351-678', guild:'building-4-343-692', dojo:'dojo-4',
      casino:'casino-4'},
    // Cinderwick
    {smith:'building-5-118-511', stable:'stable-5', bank:'bank-5',
      healer:'building-5-87-537', tavern:'building-5-113-519', architect:'architect-5',
      jeweler:'civic-5', fishmonger:'building-5-117-537', carpenter:'building-5-102-537',
      shop:'building-5-123-522', tools:'building-5-102-537', cartographer:'building-5-96-499',
      guild:'building-5-103-511', dojo:'dojo-5', casino:'casino-5',
      mason:'civic-5'},
    // Kell
    {smith:'building-6-620-440', stable:'stable-6', bank:'bank-6',
      healer:'building-6-605-412', tavern:'building-6-591-442', architect:'architect-6',
      jeweler:'building-6-630-413', books:'civic-6', carpenter:'building-6-591-412',
      shop:'building-6-613-440', tools:'building-6-591-412', cartographer:'building-6-607-447',
      guild:'building-6-610-427', dojo:'dojo-6', casino:'casino-6'},
    // Highwatch
    {smith:'building-7-616-149', stable:'stable-7', bank:'bank-7',
      healer:'building-7-617-142', tavern:'building-7-649-145', architect:'architect-7',
      jeweler:'building-7-637-172', books:'civic-7', fishmonger:'building-7-648-169',
      carpenter:'building-7-629-172', shop:'building-7-642-159', tools:'building-7-629-172',
      cartographer:'building-7-627-131', guild:'building-7-628-165', dojo:'dojo-7',
      casino:'casino-7'},
    // Aldermoot
    {smith:'building-8-275-184', stable:'stable-8', bank:'bank-8',
      healer:'building-8-304-187', tavern:'building-8-303-213', architect:'architect-8',
      jeweler:'building-8-379-229', books:'building-8-369-167', carpenter:'building-8-262-230',
      shop:'building-8-350-216', tools:'building-8-354-193', cartographer:'building-8-275-204',
      guild:'building-8-317-192', dojo:'dojo-8', casino:'casino-8',
      clothier:'building-8-357-167', mason:'building-8-394-204', stationer:'building-8-309-167',
      printer:'building-8-321-167', dye:'building-8-345-167', mapSeller:'building-8-381-167'},
    // Blackwake
    {smith:'blackwake:smith', stable:'blackwake:stable', bank:'blackwake:bank',
      healer:'blackwake:healer', tavern:'blackwake:tavern', architect:'blackwake:builder',
      market:'blackwake:market', guild:'blackwake:guild', ferry:'blackwake:broker'},
  ];
  const tradeRoles={
    smith:['weaponsmith','armorer'],stable:['stablekeeper'],bank:['banker'],healer:['healer','apothecary'],
    tavern:['innkeeper'],architect:['architect'],jeweler:['jeweler'],books:['bookseller'],fishmonger:['fishmonger','tackle'],
    carpenter:['carpenter'],shop:['provisioner'],tools:['tools'],cartographer:['cartographer'],mason:['stonemason'],
    clothier:['clothier'],stationer:['stationer'],printer:['printer'],dye:['dye'],mapSeller:['mapSeller'],
    market:['stallkeeper','provisioner'],guild:[],dojo:[],casino:[],ferry:[]
  };
  const tradeLabel=role=>({tackle:'Tackle Dealer',tools:'Tool Merchant',mapSeller:'Map Seller',dye:'Dye Merchant',
    farm:'Farm Supplier',nursery:'Nursery Keeper',boatseller:'Boat Seller',ferry:'Ferryman'}[role]||role[0].toUpperCase()+role.slice(1));
  function tradeDoor(b){
    return (!b.measured&&b.plan.doors.find(d=>d.side==='south'))||b.plan.doors[0];
  }
  // Reserve both sides of the sale. Prefer an indoor counter in a staffed hall, or a
  // hatch beside the entrance when the floor belongs to a resident or a compact forge.
  function tradePitch(m,b,anchor,side,reachable,occupied,protectedRoad){
    const d=b&&tradeDoor(b),east=d&&['east','west'].includes(d.side);
    const x0=b?b.x+d.outside.x:anchor.x,y0=b?b.y+d.outside.y:anchor.y;
    const inside=b&&!b.blackwake&&!['cottage','house'].includes(b.slot)&&
      !(b.slot==='tavern'&&[4,6,8].includes(b.r))&&
      !(b.tradeTypes.includes('smith')&&b.r!==8);
    // Loose counters on the green need a clear frontage. For this camera,
    // equal x-y means two customers or signs would occupy the same column.
    const neighbors=!b&&m.ents.filter(e=>e.r===anchor.r&&!e.venueId&&e.tradeRole&&
      Math.abs(e.x-x0)<=13&&Math.abs(e.y-y0)<=13);
    const options=[];
    const open=(x,y,room)=>{
      const i=y*m.w+x;
      return (reachable[i]||b?.blackwake&&m.blackwake.townCells.has(i))&&chartOpen(m,x,y)&&
        !occupied.has(i)&&!m.doorApproaches.has(i)&&
        (room?b.plan.tiles[(y-b.y)*b.w+x-b.x]===Buildings.FLOOR&&x>b.x&&x<b.x+b.w-1&&y>b.y&&y<b.y+b.h-1:
          !m.venueRoofs.has(i)&&!m.landmarkCells.has(i));
    };
    for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){
      const x=x0+dx,y=y0+dy,room=inside&&x>b.x&&x<b.x+b.w-1&&y>b.y&&y<b.y+b.h-1;
      if(!open(x,y,room)||protectedRoad?.has(y*m.w+x))continue;
      const across=east?-dy:dx,along=east?dx:dy;
      let frontage=0;
      if(!b){
        if(!m.townPublic[y*m.w+x])frontage+=4;
        if(neighbors.some(e=>Math.hypot(x-e.x,y-e.y)<2||
          Math.abs(x-e.x-y+e.y)<2&&Math.abs(x-e.x+y-e.y)<6))frontage+=16;
        for(let step=1;step<=5;step++){
          const front=(y+step)*m.w+x+step;
          if(m.venueRoofs.has(front)||m.landmarkCells.has(front)){frontage+=14-step;break;}
        }
      }
      for(const [u,v] of [[0,1],[1,0],[0,-1],[-1,0]]){
        if(!open(x+u,y+v,room)||!landmarkStepClear(m,x,y,x+u,y+v)||
          buildingFloorHit(m,null,x,y,x+u,y+v,.015,true))continue;
        const inset=room?Math.min(5,Math.floor((east?b.w:b.h)/2)):0;
        const score=frontage+(room?-30:0)+Math.abs(across-side*1.6)+2*Math.abs(along+inset)+(u+v<0?1:0);
        options.push({x,y,room,customer:[x+u,y+v],score});
      }
    }
    options.sort((a,c)=>a.score-c.score);
    if(!b||b.blackwake)return options[0];
    // Measured stairs and guest tables can divide an otherwise open floor.
    const from=[x0,y0];
    let reserved;
    const route=Navigation.create(m.w,m.h,(x,y)=>(x!==reserved.x||y!==reserved.y)&&chartRouteOpen(m,x,y),
      (x,y,u,v)=>landmarkStepClear(m,x,y,u,v)&&!buildingFloorHit(m,null,x,y,u,v,Movement.radius));
    for(const o of options){
      reserved=o;
      if(route.route(from,o.customer,[],300))return o;
    }
    return options.find(o=>!o.room)||options[0];
  }

  function fitTradeCounters(m,reachable){
    const lots=new Map(m.blds.map(b=>[b.plan?.id,b]));
    const occupied=new Set(m.ents.concat(m.props).map(e=>e.y*m.w+e.x));
    // Preserve the fitted road, shoulders and both corner cells used by
    // each diagonal step when placing solid counters and serving hatches.
    const roads=new Set();
    for(const {path,area} of m.worldRouteLedger.values()){
      for(const [x,y] of area)roads.add(y*m.w+x);
      for(let i=0;i<(path?.length||0);i++){
        const [x,y]=path[i], [u,v]=path[i-1]||path[i];
        roads.add(y*m.w+x);
        if(u!==x&&v!==y){roads.add(y*m.w+u);roads.add(v*m.w+x);}
      }
    }
    const grand=['weaponsmith','armorer','fletcher','bookseller','apothecary','baker','fishmonger','clothier',
      'carpenter','stonemason','jeweler','provisioner'];
    m.tradeStalls=[];
    m.walkSigns=new Map();
    for(let town=1;town<=9;town++){
      const local=m.ents.filter(e=>town===9?e.blackwakeService:e.r===town&&!e.blackwakeResident);
      function staff(e,role,b){
        e.tradeIdentity=e.name;e.tradeTown=town;e.tradeRole=role;
        if(e.shopDesk)faceActor(e,e.tradeCustomer[0]-e.x,e.tradeCustomer[1]-e.y);
        e.name=town===9&&role==='stallkeeper'?'Fence':town===9&&role==='architect'?'Builder':tradeLabel(role);
        if(b){
          e.tradeSide=b.tradeNames.length?1:-1;
          b.tradeNames.push(e.name);
        }
        if(['farm','nursery'].includes(role)){
          const look=NpcAppearance.describe({...e,kind:'stallkeep'});
          e.npcLook={...look,key:JSON.stringify(look)};
          e.obj=null;e.ok=null;
        }
        if(town===1){
          const d=b&&tradeDoor(b);
          m.walkSigns.set(role,b?[b.x+d.outside.x,b.y+d.outside.y]:[e.x,e.y]);
        }
        return e;
      }
      function hire(role,b,anchor,side){
        const pitch=harbourCounter(m,b,role)||tradePitch(m,b,anchor,side,reachable,occupied,b?null:roads);
        if(!pitch)throw Error('No staffed counter for '+town+' '+role);
        const {x,y,room,customer}=pitch;
        occupied.add(y*m.w+x);occupied.add(customer[1]*m.w+customer[0]);
        const e=addEnt(m,{kind:role==='provisioner'?'shopkeep':'specialist',name:tradeLabel(role),r:b?.r||town,x,y,solid:pitch.desk?1:0,
          venueId:room?b.plan.id:undefined,tradeCustomer:customer,tradeFront:!room,shopDesk:pitch.desk,
          ...(town===9?{blackwakeResident:true,blackwakeService:b.plan.id.split(':')[1]}:{})});
        return staff(e,role,b);
      }
      for(const [type,id] of Object.entries(tradeAddresses[town])){
        const b=lots.get(id);
        if(!b)throw Error('Missing trade address '+id);
        b.tradeTypes??=[];b.tradeNames??=[];b.tradeRoles??=[];
        b.tradeTypes.push(type);
        const team=local.filter(e=>town===9?'blackwake:'+e.blackwakeService===id:e.venueId===id);
        for(const role of tradeRoles[type]){
          const worker=team.find(e=>!e.tradeRole&&['shopkeep','specialist','stablekeep','healer','banker','tavern',
            'architect','cartographer','stallkeep'].includes(e.kind));
          if(worker){
            const seat=harbourCounter(m,b,role);
            if(seat){
              worker.solid=1;
              measuredSiting(m,worker,[seat.x,seat.y]);
              worker.shopDesk=seat.desk;
              worker.tradeCustomer=seat.customer;
            }
            if(role==='innkeeper'&&[4,6,8].includes(town)){
              // A guest at the dining table leaves only the landing. Use the
              // public serving hatch rather than blocking the top of the steps.
              const pos=tradePitch(m,b,null,1,reachable,occupied,roads);
              if(pos){
                sit(m,worker,pos.x,pos.y);
                worker.fx=worker.x;worker.fy=worker.y;worker.tradeCustomer=pos.customer;
                if(!pos.room){delete worker.venueId;worker.tradeFront=true;}
                occupied.add(pos.y*m.w+pos.x);
              }
            }
            staff(worker,role,b);
          }
          else hire(role,b,null,b.tradeRoles.length?1:-1);
          b.tradeRoles.push(role);
        }
        if(town===1){
          const d=tradeDoor(b);
          m.walkSigns.set(type,[b.x+d.outside.x,b.y+d.outside.y]);
        }
      }
      if(town===9){
        for(const e of local)if(!e.tradeRole)staff(e,({broker:'passage Broker',guild:'guild Contact',wharf:'boatman'})[e.blackwakeService]);
        continue;
      }
      const stall=local.find(e=>e.kind==='stallkeep');
      // Markets predate the fitted route ledger. Retain their usual spots
      // unless a counter would obstruct the actual walk in this world.
      function marketStaff(e,role){
        const cell=e.y*m.w+e.x;
        if(roads.has(cell)||m.occ.has(cell)&&m.occ.get(cell)!==e){
          const pos=tradePitch(m,null,e,-1,reachable,occupied,roads);
          if(!pos)throw Error('No roadside counter for '+town+' '+role);
          const awning=e===stall&&m.props.find(p=>p.kind==='stall'&&p.x===e.x&&p.y===e.y);
          sit(m,e,pos.x,pos.y);e.fx=e.x;e.fy=e.y;
          if(awning){
            awning.x=e.x;awning.y=e.y;
            if(awning.measuredBox)awning.measuredBox=[e.x,e.y,1,1];
          }
          e.tradeCustomer=pos.customer;
          occupied.add(e.y*m.w+e.x);
          occupied.add(pos.customer[1]*m.w+pos.customer[0]);
        }
        return staff(e,role);
      }
      if(town!==1)m.props.push({kind:'stall',x:stall.x,y:stall.y,r:town,solid:0});
      const market=[];
      for(const [kind,role] of Object.entries({stallkeep:'stallkeeper',farmmarket:'farm',farmnursery:'nursery',
        ferry:'ferry'})){
        const e=local.find(e=>e.kind===kind);
        if(!e)continue;
        if(role==='ferry')staff(e,role);
        else market.push(marketStaff(e,role));
      }
      m.tradeStalls.push({type:'market',e:stall,team:market});
      if(town===1){
        m.walkSigns.set('market',[stall.x,stall.y]);
        m.walkSigns.set('fieldBooks',m.walkSigns.get('bookseller'));
      }
      if(town===3||town===6){
        const fish=hire('fishmonger',null,stall,-1);
        m.tradeStalls.push({type:'fishmonger',e:fish,team:[fish,hire('tackle',null,fish,-1)]});
      }
      if(town===5){
        const books=hire('bookseller',null,stall,1);
        m.tradeStalls.push({type:'books',e:books,team:[books]});
      }
      if(town===8){
        const team=local.filter(e=>e.kind==='specialist'&&Number.isInteger(e.specialty));
        for(const e of team){marketStaff(e,grand[e.specialty]);e.tradeMarket=true;}
        const fish=team.find(e=>e.tradeRole==='fishmonger');
        team.push(hire('tackle',null,fish,1));
        m.tradeStalls.push({type:'market',e:fish,team,grand:true});
      }
    }
    fitRegionalShops(m,reachable);
    // A counter stays put even though the attendant uses the human renderer.
    // Reserve it before selecting any customer squares, so a neighbouring
    // pitch cannot use a second shop's counter as its public approach.
    for(const {team} of m.tradeStalls)for(const e of team){
      if(e.venueId||e.shopDesk)continue;
      const cell=e.y*m.w+e.x;
      if(m.occ.has(cell)&&m.occ.get(cell)!==e)throw Error('Occupied stall at '+[e.x,e.y]);
      e.streetCounter=true;
      e.solid=1;
      m.occ.set(cell,e);
    }
    // Keep visitors, door landings and the watch clear of open counters.
    for(const {team} of m.tradeStalls)for(const e of team){
      if(e.venueId)continue;
      const visitor=chartSteps.map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>{
        const i=y*m.w+x;
        return reachable[i]&&chartOpen(m,x,y)&&!m.shopCustomers.has(i)&&
          !m.doorApproaches.has(i)&&!m.venueRoofs.has(i)&&!m.stairApproaches.has(i)&&
          !m.landmarkCells.has(i)&&(!occupied.has(i)||e.tradeCustomer?.[0]===x&&e.tradeCustomer?.[1]===y)&&
          landmarkStepClear(m,x,y,e.x,e.y);
      });
      if(!visitor)continue;
      e.tradeCustomer=visitor;
      m.shopCustomers.add(visitor[1]*m.w+visitor[0]);
      e.tradeSide=visitor[0]>e.x?1:-1;
      faceActor(e,visitor[0]-e.x,visitor[1]-e.y);
    }
  }

  function tradePainting(tile){
    const file='venues/town-trade.webp';
    return img(file)?.ok?cut(file,tile%6*192,Math.floor(tile/6)*192,192,192):null;
  }
  function tradeDisplay(e,list,gx,gy,z,scale,now){
    if(e.shopDesk)return;
    const role=e.tradeRole;
    if(e.dead||e.hidden||!ShopPaint['desk:'+(sharedGoods[role]||role)])return;
    // Open markets use a single narrow stall along the customer-facing edge.
    const [sx,sy]=tallyView.project(gx,gy,z);
    const side=e.tradeSide||-1;
    const pitch=side>0?{x:gx+.08,y:gy-.55,w:.46,h:1.1}:{x:gx-.55,y:gy+.08,w:1.1,h:.46};
    const {paint}=shopPiece({...pitch,art:'desk:'+role},tallyView.project,z);
    list.push([gx+gy+.04,null,paint]);
    if(e.tradeMarket||e.tradeFront||['farm','nursery','stallkeeper'].includes(role)){
      const type=({bookseller:'books',provisioner:'shop',stonemason:'mason',stallkeeper:'market',tackle:'fishmonger'})[role]||role;
      if(ServicePlaces.types[type]){
        const sign=serviceSign(type,e.r);
        streetPlaque(list,gx+gy+.05,sign,sx+side*15*scale,sy-21*scale,side>0?-.5:.5);
      }
    }
  }
