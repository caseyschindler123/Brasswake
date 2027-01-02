  /* Public buildings keep their surface address. Upper rooms use local tile coordinates. */
  function venuePosition(m, b, want, actor, reserved = []) {
    const choices = [];
    for (let y = 1; y < b.h - 1; y++) for (let x = 1; x < b.w - 1; x++) {
      const xx = b.x + x, yy = b.y + y, i = yy * m.w + xx, occupant = m.occ.get(i);
      if (b.plan.tiles[y * b.w + x] !== Buildings.FLOOR || m.solid[i] || (occupant && occupant !== actor)
        || reserved.some(p => p[0] === xx && p[1] === yy)) continue;
      if (b.plan.doors.some(d => x === d.inside.x && y === d.inside.y)) continue;
      const approaches = chartSteps.filter(([dx, dy]) => chartOpen(m, xx + dx, yy + dy));
      if (!approaches.length) continue;
      choices.push({ at: [xx, yy], score: Math.abs(x - want[0]) + Math.abs(y - want[1]) });
    }
    choices.sort((a, b2) => a.score - b2.score);
    return choices.length ? choices[0].at : null;
  }

  function venueSeat(m, b, actor, want) {
    if (!b || !actor) return;
    const currentX = actor.x - b.x, currentY = actor.y - b.y;
    const sameRoom = currentX >= 0 && currentY >= 0 && currentX < b.w && currentY < b.h &&
      b.plan.tiles[currentY * b.w + currentX] === Buildings.FLOOR && !m.solid[actor.y * m.w + actor.x];
    const at = venuePosition(m, b, sameRoom ? [currentX, currentY] : want, actor);
    if (!at) return;
    sit(m, actor, at[0], at[1]); actor.fx = actor.x; actor.fy = actor.y;
    actor.venueId = b.plan.id;
  }

  function venueFit(b, pieces, keep = false) {
    const fitted = pieces.map(([piece, x, y]) => ({
      p: piece.startsWith('!') ? piece.slice(1) : 'f' + b.r + '_' + piece, x, y,
    }));
    b.furniture = keep ? b.furniture.concat(fitted) : fitted;
  }

  function venueReach(m, b, blocked = -1) {
    const open = (x,y) => y * m.w + x !== blocked && Buildings.walkable(b.plan,x-b.x,y-b.y) && chartOpen(m,x,y);
    const queue = b.plan.doors.map(d => [b.x + d.inside.x, b.y + d.inside.y]).filter(([x,y]) => open(x,y));
    const reached = new Set(queue.map(([x,y]) => y*m.w+x));
    for (let i = 0; i < queue.length; i++) {
      const [x,y] = queue[i];
      const walls=m.pavedWallSteps?.get(y*m.w+x)||0;
      for (let step=0;step<chartSteps.length;step++) {
        if(walls&(1<<step))continue;
        const [dx,dy]=chartSteps[step];
        const nx = x+dx, ny = y+dy, index = ny*m.w+nx;
        if (reached.has(index) || !open(nx,ny)) continue;
        reached.add(index); queue.push([nx,ny]);
      }
    }
    return reached;
  }

  function venueResident(m, b, [name, sub, want, dir, venueLine, venueSeated], kind = 'venuefolk') {
    const before = venueReach(m,b);
    const residents = m.ents.filter(e => e.venueId === b.plan.id);
    const spots = [];
    for (const i of before) {
      const x = i % m.w - b.x, y = Math.floor(i / m.w) - b.y;
      if (b.plan.tiles[y*b.w+x] !== Buildings.FLOOR || b.plan.doors.some(d => d.inside.x === x && d.inside.y === y)) continue;
      if (b.furniture.some(f => !f.p.startsWith('venue_') && Math.floor(f.x) === x && Math.floor(f.y) === y)) continue;
      spots.push({ i, score: Math.abs(x-want[0]) + Math.abs(y-want[1]) });
    }
    spots.sort((a,c) => a.score-c.score);
    for (const {i} of spots) {
      const after = venueReach(m,b,i), x = i % m.w, y = Math.floor(i / m.w);
      const approach = (xx,yy) => chartSteps.some(([dx,dy]) => after.has((yy+dy)*m.w+xx+dx));
      if (after.size !== before.size-1 || !approach(x,y) || residents.some(e => !approach(e.x,e.y))) continue;
      const e = addEnt(m,{kind,r:b.r,x,y,name,sub,dir,venueLine,venueSeated,venueId:b.plan.id,
        venueActivity:dir, spr:folkSprite(null,name+'-'+b.r)});
      venueResidentLook(e);
      if (venueSeated) b.furniture.push({p:'venue_seat',x:x-b.x+.5,y:y-b.y+.91});
      return e;
    }
    return null;
  }

  function venueResidentLook(e) {
    const look = NpcAppearance.describe({ ...e, kind:'folk', venueId:e.id||e.venueId });
    if (look) e.npcLook = { ...look, key:JSON.stringify(look) };
  }

  function venueRestoreFittings(m, b) {
    const furnished = new Map(), reserved = [];
    for (const f of b.furniture) {
      furnished.set(f.p, (furnished.get(f.p) || 0) + 1);
      reserved.push([b.x + Math.floor(f.x), b.y + Math.floor(f.y)]);
    }
    // A recessed frontage may remove a rectangle's old fixture anchor. Fit
    // the service counter first, then return the remaining stock to unused floor.
    const priority = { bankctr: 3, counter: 3, bar: 3, barend: 2, strongbox: 1 };
    const pieces = ROOMS[b.slot].fur.slice().sort((a,c) => (priority[c.p] || 0) - (priority[a.p] || 0));
    for (const f of pieces) {
      const p = 'f' + b.r + '_' + f.p, count = furnished.get(p) || 0;
      if (count) { furnished.set(p, count - 1); continue; }
      const at = venuePosition(m, b, [f.x, f.y], null, reserved);
      if (!at) continue;
      reserved.push(at);
      b.furniture.push({ p, x: at[0] - b.x + .5, y: at[1] - b.y + .75 });
    }
  }

  function venueCapitalAvenue(x,y) {
    const [cx,cy] = TOWN[8], dx = x-cx, dy = y-cy;
    if (Math.abs(dx)>80 || Math.abs(dy)>65) return false;
    // The capital's established north/south avenues and cross streets.
    return [-76,-31,-1,29,76].some(v=>dx>=v&&dx<=v+2) || [-61,-29,21,61].some(v=>dy>=v&&dy<=v+2);
  }
  const venueOverlapsForecourt=(a,x,y,w,h)=>x<a.x+a.w&&x+w>a.x&&y<a.y+a.h&&y+h>a.y;

  function venueParcel(m, r, slot, w, h, options) {
    const [cx, cy] = TOWN[r];
    const capitalParcel = (i,x,y) => r === 8 && m.t[i] === 3 && m.surface[i] === 3
      && !venueCapitalAvenue(x,y) && Math.abs(x-cx)>11;
    // Keep the streets, old story locations and claimed sites. Nearest viable
    // parcels get first choice, with the public entrance facing the town road.
    const search = (northwest,southeast,shore = false) => {
      const candidates = [];
      const bottom=Math.min(m.h-h-2,cy+southeast),right=Math.min(m.w-w-2,cx+southeast);
      for (let y = Math.max(2,cy-northwest); y < bottom; y++) for (let x = Math.max(2,cx-northwest); x < right; x++) {
        const dx = x + (w >> 1), dy = y + h;
        if (!chartOpen(m, dx, dy) || !m.seen[dy * m.w + dx]) continue;
        let okay = true;
        for (let yy = y - 1; yy <= y + h && okay; yy++) for (let xx = x - 1; xx <= x + w; xx++) {
          const i = yy * m.w + xx, tile = m.t[i];
          const land = tile <= 1 || (shore && tile === 5) || capitalParcel(i,xx,yy);
          if (m.reg[i] !== r || !land || (m.solid[i] ? !m.o[i] : !m.seen[i])
            || (m.keep[i] && !Geography.inTown(xx, yy, 3))) { okay = false; break; }
        }
        if (okay) candidates.push({ x, y, score: Math.abs(dx - cx) + Math.abs(dy - cy) });
      }
      candidates.sort((a, b) => a.score - b.score);
      for (const { x, y } of candidates) {
        if (m.props.some(p => p.x >= x - 1 && p.x <= x + w && p.y >= y - 1 && p.y <= y + h)) continue;
        const b = worldGrownBuilding(m, x, y, w, h, slot, r, options);
        if (b) return b;
      }
      return null;
    };
    const moved=r===4&&lakefront.parcels[options.id];
    if(moved){
      const b=worldGrownBuilding(m,...moved.at,w,h,slot,r,options);
      if(!b)throw Error('Obstructed public parcel '+options.id+' in region '+r);
      return b;
    }
    const b = search(65,58) || search(92,88,true) || search(124,121,true);
    if (b) return b;
    throw new Error('No ' + slot + ' parcel in ' + host.regionName(r));
  }

  function venueCivicOptions(r) {
    const {name,shape,w,h} = Interiors.civic[r];
    // Discovery and saved waypoints retain the original surveyed address when a hall moves.
    const addresses=['314:901','717:1029','563:742','345:659','59:508','580:408','628:166'];
    const serviceId='service:'+r+':civic:'+addresses[r-1];
    return {name,serviceId,shape:shape === 'court' ? 'courtyard' : shape === 'L' ? 'L' : 'rect',
      diagram:shape === 'gallery' ? Interiors.diagram(w,h,[[0,h-2,3,2],[w-3,h-2,3,2]]) : undefined,
      id:'civic-'+r};
  }

  function venueCivic(m, r) {
    return m.blds.find(b => b.r === r && b.slot === (r === 8 ? 'palace' : 'civic'));
  }

  function venueCasino(m, r, title, original) {
    const {w,h,stations} = Interiors.casinoFor(r), [cx,cy] = TOWN[r];
    const b = m.blds.find(b=>b.r===r&&b.slot==='casino') ||
      venueParcel(m,r,'casino',w,h,{name:title,id:'casino-'+r,doors:['south'],diagram:Interiors.landmarkPlan('casino',r).diagram});
    b.name=title;
    b.serviceId = r===4?lakefront.parcels[b.plan.id].serviceId:'service:'+r+':casino:'+(cx+3)+':'+(cy-10);
    b.roofFamily = Interiors.civic[r].roof;
    venueStreet(m,b);
    venueFit(b,[['rtable',11.4,5.4],['bench',12.2,5.55],['strongbox',8.15,1.5],
      ['shelf',2.5,1.7],
      ...stations.map(({key,table:[x,y]})=>['!venue_'+key,x,y])]);
    for(const station of stations)
      for(const [x,y] of station.footprint)reserveFloorFurniture(m,b,(b.y+y)*m.w+b.x+x);
    for (const {key,name,dealer,facing,seats} of stations) {
      const [x,y] = dealer;
      let e;
      if (key === 'poker') {
        e = original;
        venueSeat(m,b,e,dealer);
      } else e = addEnt(m,{ kind:'casino', r, x:b.x+x, y:b.y+y, name:name+' dealer', venueId:b.plan.id,
        ak:original.ak, pt:original.pt, spr:folkSprite(original.ak,key+'-'+r) });
      Object.assign(e,{station:key,sub:name,dir:facing,venueActivity:facing});
      for (const [seat, [sx,sy,dir]] of seats.entries()) {
        const patron = addEnt(m,{kind:'venuefolk', id:'casino-patron-'+r+'-'+key+'-'+seat, r, x:b.x+sx,y:b.y+sy,
          name:'Card room patron', sub:key==='wheel'?'Watching the wheel':'Playing '+name, dir, venueId:b.plan.id,
          venueLine:key==='wheel' ? 'I like to watch the wheel turn. I’ll leave the betting to someone else.'
            : 'I’m in the middle of a hand. The dealer can find you a seat when it’s done.',
          venueSeated:true, venueActivity:dir, spr:folkSprite(null,key+'-patron-'+r+'-'+seat)});
        venueResidentLook(patron);
        if(key==='poker'){
          Object.assign(patron,{pokerTable:0,pokerSeat:seat,hidden:true});
          (m.pokerChairs ||= []).push(patron);
        }
        b.furniture.push({p:'venue_seat',x:sx+.5,y:sy+.91});
      }
      m.lights.push({x:b.x+x+.5,y:b.y+y-.65,r:28,c:1});
    }
  }

  // The street simulation consults this index before showing an adventurer.
  // A pinned cash hand still owns its chair if the town visit ends mid-deal.
  const pokerTravelers=new WeakMap();
  function pokerSeated(a) {
    return a.life!=null && pokerTravelers.get(world.pokerChairs)?.get(a.id)===a.life;
  }
  function beginPokerVisit(a) {
    const account=host.pokerAccount?.();
    if(!account || !PokerRoom.arrive(account,a))return false;
    seatPokerChairs(world.pokerChairs);
    if(pokerSeated(a))return true;
    PokerRoom.depart(account,a);
    return false;
  }
  function endPokerVisit(a) {
    const account=host.pokerAccount?.();
    if(account && PokerRoom.depart(account,a))seatPokerChairs(world.pokerChairs);
  }

  function seatPokerChairs(chairs) {
    const account=host.pokerAccount?.();
    if(!account || !chairs?.length)return;
    const weekend=CapitalPoker.weekend(new Date())!==null;
    const tables=new Map();
    const travelers=new Map();
    for(const e of chairs){
      const table=e.pokerTable;
      if(table && weekend) {
        if(e.pokerId||e.weekendName&&e.weekendName!==e.name){
          delete e.pokerId;
          delete e.pokerActor;
          if(e.weekendName){e.name=e.weekendName;venueResidentLook(e);}
          e.rendered=null;
        }
        e.hidden=!e.weekendName;
        continue;
      }
      const key=e.r*10+table;
      if(!tables.has(key))tables.set(key,PokerRoom.lineup(account,e.r,table));
      const occupant=tables.get(key).find(p=>p.seat===e.pokerSeat);
      e.hidden=!occupant;
      if(!occupant){
        delete e.pokerId;
        delete e.pokerActor;
        e.rendered=null;
        continue;
      }
      const guest=occupant.actor.adventurer;
      if(guest)travelers.set(guest.id,guest.life);
      if(occupant.id===e.pokerId)continue;
      const look=NpcAppearance.describe(occupant.actor);
      e.pokerId=occupant.id;
      e.pokerActor=occupant.actor;
      e.name=occupant.name;
      e.npcLook={...look,key:JSON.stringify(look)};
      e.rendered=null;
    }
    pokerTravelers.set(chairs,travelers);
  }

  function updatePokerRooms(people) {
    const account=host.pokerAccount?.();
    if(!account)return;
    PokerRoom.residents(account,people.filter(({e})=>streetResident(e)));
    seatPokerChairs(world.pokerChairs);
    for(const venue of world.venues.values()) {
      if(venue.room?.pokerChairs)seatPokerChairs(venue.room.pokerChairs);
    }
  }

  function venueStable(m,r,name) {
    const {w,h,stalls} = Interiors.stable;
    const b = venueParcel(m,r,'stable',w,h,{name,id:'stable-'+r,doors:['south']});
    b.serviceId='service:'+r+':stable';
    b.roofFamily = r===2 || r===3 ? 3 : 1;
    b.stalls = stalls;
    venueStreet(m,b);
    venueFit(b,[['chest',9.6,5.2],['kegs',1.8,5.5]]);
    for(const [x,y] of stalls) for(let xx=x;xx<=x+1;xx++) m.solid[(b.y+y)*m.w+b.x+xx] = 1;
    const e = venueResident(m,b,['Stable keeper','Sells horses',[8,5],'l'], 'stablekeep');
    if (!e) throw new Error('No fitting stable keeper position in ' + host.regionName(r));
  }

  const VENUE_STOREY_HEIGHT = 38;

  // Use the original reserved parcels. The atlas keeps the surveyed site,
  // even where the south door needs a neighbouring bay for its dry approach.
  function fitRuralLandmarks(m){
    m.ruralLandmarks=new Map();
    for(const b of m.blds){
      const site=b.ruralSite;
      if(!site)continue;
      const {pk,id,name,r}=site;
      const shrine=pk==='shrine',tower=pk==='tower';
      b.x=site.x-2;b.w=5;b.h=shrine?4:5;b.by=(b.y+b.h)*T-1;
      const offset=[2,3,1].find(dx=>chartOpen(m,b.x+dx,b.y+b.h));
      if(offset==null)throw Error('No clear landmark approach for '+id);
      worldBuilding(m,b,{id,name,doors:[{side:'south',offset}]});
      b.furniture=[];
      const door=b.plan.doors[0];
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        const cell=(b.y+y)*m.w+b.x+x;
        m.venueRoofs.set(cell,b);
        m.landmarkCells.set(cell,b);
      }
      b.approach=[b.x+door.outside.x,b.y+door.outside.y];
      for(const p of [door,door.inside,door.outside]){
        const i=(b.y+p.y)*m.w+b.x+p.x;
        m.doorApproaches.add(i);m.keep[i]=1;
      }
      m.ruralLandmarks.set(id,b);
      if(shrine){
        regionalFittedFloor(b,[['shrine',2.92,.56,1.44,.91],['seat',.72,.69,1.52,.52]]);
        b.bench=addEnt(m,{kind:'poi',pid:id,pk,r,name,sub:'Rest',
          x:b.x+1,y:b.y+1,solid:0,venueId:id,ruralSite:site});
        continue;
      }
      const floor=tower?1:-1,x=b.x+1,y=b.y+2;
      const v={id,type:pk,r,name:tower?'Observation deck':'Tower cellar',building:b,
        floor,stair:{x,y},street:[x,y+floor],landing:[x,y-floor]};
      m.venues.set(id,v);
      m.venueStairs.set(y*m.w+x,v);
      if(tower)b.storeyLift=VENUE_STOREY_HEIGHT;
      regionalFittedFloor(b,[[tower?'scrollShelf':'caskRack',2.88,.96,1.01,.63]]);
    }
  }

  function ruralUpper(m,v,b){
    const {pk,id,r,name}=v.building.ruralSite;
    const chest=pk==='ruin',opened=chest&&host.ruinSearched(id);
    b.furniture=[];
    regionalFittedFloor(b,chest?[[r%2?'cargo':'caskRack',3.06,2.88,1.22,.69]]:[['seaChart',2.93,.38,1.63,.81]]);
    const e=addEnt(m,{kind:'poi',pid:id,pk,r,name,sub:chest?(opened?'Inspect chest':'Open chest'):'Survey',
      ok:chest?(opened?'chestopen':'chest'):null,
      x:3,y:1,venueFloor:v,venueId:id,ruralSite:v.building.ruralSite});
    e.x+=v.building.x;e.y+=v.building.y;e.fx=e.x;e.fy=e.y;
    return m;
  }

  function insideRuralLandmark(e){
    const b=world?.ruralLandmarks?.get(e.pid);
    if(!b||map!==world||P.venueSteps)return false;
    if(e.pk==='shrine')return !P.venueFloor&&buildingContainsPlayer(b)&&b.bench===e;
    const floor=world.venues.get(e.pid);
    return !!floor&&P.venueFloor===floor&&floor.room?.ents.includes(e);
  }

  function useRuralFixture(e){
    if(!insideRuralLandmark(e)||!Number.isFinite(interactionDistance(e)))return;
    if(e.pk==='ruin'&&host.ruinSearched(e.pid)){
      e.ok='chestopen';e.obj=spr(e.ok,e.r);e.sub='Inspect chest';
    }else if(e.pk==='shrine'&&!host.mounted?.()){
      if(!world.occ.has(e.y*world.w+e.x)&&playerMovementClear(P.fx,P.fy,e.x,e.y)){
        P.path=[];P.moving=false;
        P.x=P.fx=e.x;P.y=P.fy=e.y;
        P.restSeat=e;P.d8=0;
      }
    }
  }

  function venueGroundStair(m,b,type,name,floor=1) {
    if(!b)return;
    const id=b.plan.id, candidates=[];
    const preferredY=b.h-(floor<0?5:3);
    for(let y=2;y<b.h-2;y++)for(let x=1;x<b.w-1;x++){
      const open=[y-1,y,y+1].every(yy=>b.plan.tiles[yy*b.w+x]===Buildings.FLOOR&&chartOpen(m,b.x+x,b.y+yy));
      if(open)candidates.push({x,y,score:Math.abs(x-(b.w-2))+Math.abs(y-preferredY)});
    }
    candidates.sort((a,c)=>a.score-c.score);
    if(!candidates.length)throw Error('No stair run for '+b.name);
    const {x,y}=candidates[0], wx=b.x+x, wy=b.y+y;
    const v={id,type,r:b.r,name,building:b,floor,stair:{x:wx,y:wy},street:[wx,wy+floor],landing:[wx,wy-floor]};
    if(floor===1&&!b.townLandmark)b.storeyLift=VENUE_STOREY_HEIGHT;
    m.venues.set(id,v);
    m.venueStairs.set(wy*m.w+wx,v);
  }

  function venueStreet(m, b) {
    const door = b.plan.doors.find(d => d.side === 'south') || b.plan.doors[0];
    if (!door) return;
    const x = b.x + door.outside.x, y = b.y + door.outside.y, first = y * m.w + x;
    const margin = 72, queue = [first], parent = new Map([[first, -1]]);
    const inside = new Set();
    for (const other of m.blds) {
      if (Math.abs(other.x - x) > margin + other.w || Math.abs(other.y - y) > margin + other.h) continue;
      for (let yy = 0; yy < other.h; yy++) for (let xx = 0; xx < other.w; xx++) {
        if (!other.modular || Buildings.contains(other.plan, xx, yy, true))
          inside.add((other.y + yy) * m.w + other.x + xx);
      }
    }
    const buildable = (xx, yy) => {
      const i = yy * m.w + xx;
      return chartOpen(m, xx, yy) && !inside.has(i) && m.reg[i] === b.r && [0,1,2,3,5,6].includes(m.t[i]);
    };
    const paving = b.r === 2 ? 6 : [3,4,7].includes(b.r) ? 2 : 3;
    const pave = i => {
      // A connecting walk must leave an existing road, bridge or quay intact.
      if (m.t[i] > 1 && m.t[i] !== 5) return;
      m.t[i] = paving; m.keep[i] = 1; m.o[i] = 0;
      if (m.surface) m.surface[i] = b.r === 8 ? 3 : 0;
    };
    let road = null;
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head], xx = i % m.w, yy = Math.floor(i / m.w);
      if (m.keep[i] && (m.townPublic?.[i] === b.r || m.t[i] === 2 || (b.r === 8 && m.t[i] === 3 && venueCapitalAvenue(xx,yy)))) {
        road = i; break;
      }
      for (const [dx,dy] of chartSteps) {
        const nx = xx + dx, ny = yy + dy, ni = ny * m.w + nx;
        if (parent.has(ni) || Math.abs(nx - x) + Math.abs(ny - y) > margin || !buildable(nx,ny)) continue;
        queue.push(ni); parent.set(ni,i);
      }
    }
    if (road !== null) for (let i = road; i !== -1; i = parent.get(i)) pave(i);
    // A reed landing is narrow; carriers and carts need a wider apron.
    const half = [3,4,8].includes(b.r) ? 4 : b.r === 2 ? 1 : 2;
    for (let yy = y; yy < y + (b.r === 4 ? 4 : 2); yy++) for (let xx = x - half; xx <= x + half; xx++)
      if (buildable(xx,yy)) pave(yy * m.w + xx);
    b.street = { at: [x,y], joins: road === null ? null : [road % m.w, Math.floor(road / m.w)], paving };
  }

  function venueSetup(m) {
    m.venues = new Map();
    m.venueStairs = new Map();
    for (let r = 1; r <= 8; r++) {
      const [cx, cy] = TOWN[r], nick = Interiors.districts[r], civicSpec = Interiors.civic[r];
      const core = m.blds.filter(b => b.r === r && (b.townCore||Math.abs(b.x-cx)<=26&&Math.abs(b.y-cy)<=21) && !b.cartographer);
      const bySlot = slot => core.find(b => b.slot === slot) || m.blds.find(b=>b.r===r&&b.slot===slot&&b.townLandmark);
      const entity = (kind, i) => m.ents.find(e => e.r === r && e.kind === kind && (i === undefined || e.i === i));
      const titles = { guild: nick + ' Guildhall', bank: r === 3 ? 'Wool Bank' : nick + ' Counting House', casino: nick + ' Card Room',
        shop: nick + ' Provisioners', work: nick + ' Workshop', healer: nick + ' Infirmary',
        tavern: host.tavern(r), dojo: nick + ' Monastery' };
      for (const b of core) {
        if ((b.slot === 'house' || b.slot === 'cottage') && b.modular && b.plan.shape === 'rect' && (b.x + b.y + r) % 3 !== 0) {
          const diagram = Interiors.frontage(b.slot, b.w, b.h, r + b.x);
          worldBuilding(m,b,{ id:b.plan.id, name:b.name, doors:b.plan.doors.map(d=>d.side), diagram });
          b.roofFamily = (b.x + r) % 2 ? civicSpec.roof : r === 2 || r === 3 ? 3 : 1;
          continue;
        }
        if (!(b.slot in titles)) continue;
        const original = b.plan;
        const doors = original ? original.doors.map(d => d.side) : ['south'];
        const diagram = Interiors.frontage(b.slot, b.w, b.h, r);
        if (!b.townLandmark && (diagram || !b.modular)) worldBuilding(m, b, { id: original && original.id,
          name: titles[b.slot], doors, diagram });
        b.name = titles[b.slot];
        b.roofFamily = b.slot === 'bank' || b.slot === 'guild' ? (r === 5 || r === 8 ? 4 : 2)
          : b.slot === 'work' || b.slot === 'dojo' ? (r === 2 || r === 3 ? 3 : 1) : civicSpec.roof;
        const use = Interiors.roomUses[b.slot];
        if (use) {
          venueFit(b, use.pieces.filter(([,x,y])=>Buildings.walkable(b.plan,Math.floor(x),Math.floor(y))), !!ROOMS[b.slot]);
        }
      }
      const civic = venueCivic(m, r);
      if (!civic) throw new Error('Missing civic venue in ' + host.regionName(r));
      civic.civic = true; civic.roofFamily = civicSpec.roof;
      venueStreet(m, civic);
      const furnishings = civicSpec.fittings.map((p, i) => {
        const at = venuePosition(m, civic, [i === 2 ? 1 : 2 + i, i === 2 ? civic.h - 3 : 2]) || [civic.x + 2, civic.y + 2];
        return [p, at[0] - civic.x + .45, at[1] - civic.y + .9];
      });
      venueFit(civic, furnishings);
      for (const [kind, slot, want] of [
        ['healer','healer',[3,2]], ['banker','bank',[4,1]], ['tavern','tavern',[5,2]],
        ['shopkeep','shop',[4,1]], ['registrar','guild',[4,2]], ['bench','work',[2,1]],
      ]) venueSeat(m, bySlot(slot), entity(kind), want);
      const workshop = bySlot('work');
      if (workshop) workshop.venueBench = entity('bench');

      // First-day Odalys and Tamsin keep their original meetings. The other
      // chapter masters receive visitors in their guildhalls.
      if (r !== 1) venueSeat(m, bySlot('guild'), entity('npc', 0), [2,2]);
      const assignments = [null, ['guild', 'civic'], ['guild', 'civic'], ['guild', 'civic'], ['civic', 'civic'],
        ['civic', 'guild'], ['civic', 'civic'], ['civic', 'civic'], ['guild', 'civic']];
      const stances = {5:[[4,3],[3,2]],6:[[2,3],[4,3]]};
      assignments[r].forEach((slot, j) => venueSeat(m, slot === 'civic' ? civic : bySlot(slot),
        entity('npc', j + 1), stances[r]?.[j]||[2 + j, 3]));
      const keeper = venuePosition(m, civic, [2, 2]);
      if (keeper) addEnt(m, { kind: 'folk', r, x: keeper[0], y: keeper[1], venueId: civic.plan.id,
        name: civicSpec.role, sub: civic.name, venueLine: Interiors.civicLines[r],
        spr: folkSprite(AD && AD.chars.extra.registrar, civicSpec.role) });
      for(const slot of ['dojo','bank']){
        const b=bySlot(slot);
        if(!b)continue;
        venueStreet(m,b);
        if(slot==='dojo')dojoFurnishings(m,b);
      }
      for (const slot of ['bank','shop','tavern']) {
        const room = bySlot(slot);
        if (room) venueRestoreFittings(m, room);
      }
      for (const [slot,use] of Object.entries(Interiors.roomUses)) {
        const room = bySlot(slot);
        if (room) venueResident(m,room,use.resident);
      }
      venueResident(m,civic,['Hall assistant','Sorting the hall’s deliveries',[civic.w-3,3],'l',
        'If you’re here on business, you can speak to the keeper. I’m getting these deliveries out of the way.']);
      venueCasino(m,r,titles.casino,entity('casino'));
      venueStable(m,r,nick+' Stables');
      venueGroundStair(m,bySlot('tavern'),'tavern','Guest rooms');
      venueGroundStair(m,bySlot('healer'),'healer','Recovery ward');
      venueGroundStair(m,civic,'civic',civicSpec.room);
      venueGroundStair(m,bySlot('bank'),'bank','Records cellar',-1);
      venueGroundStair(m,bySlot('dojo'),'dojo','Study gallery');
      if(r===8) {
        const casino = bySlot('casino');
        venueGroundStair(m,casino,'casino','Aldermoot poker room');
        const up = m.venues.get(casino.plan.id);
        const x = up.street[0]-1, y = up.street[1];
        if(chartOpen(m,x,y)) venueResidentLook(addEnt(m,{kind:'capitalpoker',r,x,y,name:'Poker room schedule',venueId:up.id,spr:folkSprite(null,'capital-host')}));
      }
    }
    townRepairEntrances(m);
    m.publicVenueDistrict = new Set();
    rebuildTallyport(m);
    m.venueRoofs = new Map();
    m.doorApproaches = new Set();
    for (const b of m.blds) if (b.modular && b.enter) {
      for (const door of b.plan.doors) {
        for (const p of [door.outside,door,door.inside])for(let k=0;k<(door.span||1);k++){
          const xx=b.x+p.x+(door.side==='south'?k:0),yy=b.y+p.y+(door.side==='east'?k:0);
          m.doorApproaches.add(yy*m.w+xx);
        }
        // A broad tree crown can hide the whole front door from the street
        // even when its trunk stands several walkable tiles away.
        const x=b.x+door.outside.x,y=b.y+door.outside.y;
        for(let yy=y;yy<y+6;yy++)for(let xx=x-3;xx<=x+3;xx++){
          const i=yy*m.w+xx;
          if(m.o[i]>=1&&m.o[i]<=3){
            m.o[i]=0;
            m.solid[i]=0;
            m.fo[i]=0;
          }
        }
      }
      for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++)
        if (b.plan.roof[y * b.w + x]) m.venueRoofs.set((b.y + y) * m.w + b.x + x, b);
      if (b.stalls || b.slot === 'casino' || b.townLandmark) {
        // Carry the town ambience across the new premises and their immediate forecourt.
        for (let y = b.y; y < b.y + b.h + (b.townLandmark?6:3); y++) for (let x = b.x - 1; x <= b.x + b.w; x++)
          m.publicVenueDistrict.add(y * m.w + x);
      }
    }
    for (const e of m.ents) if (e.wander && m.doorApproaches.has(e.y * m.w + e.x)) venueClearDoor(m,e);
  }

  function venueClearDoor(m, e) {
    const origin = e.y * m.w + e.x, region = m.reg[origin];
    const queue = [[e.x,e.y]], visited = new Set([origin]);
    let nearest = null, street = null;
    for (let head = 0; head < queue.length && !street; head++) {
      const [x,y] = queue[head];
      for (const [dx,dy] of chartSteps) {
        const nx = x + dx, ny = y + dy, i = ny * m.w + nx;
        if (visited.has(i) || Math.abs(nx-e.x) + Math.abs(ny-e.y) > 14 || !chartOpen(m,nx,ny) || m.reg[i] !== region) continue;
        visited.add(i); queue.push([nx,ny]);
        if (m.doorApproaches.has(i) || (e.roam && (nx < e.roam[0] || ny < e.roam[1] || nx > e.roam[2] || ny > e.roam[3]))) continue;
        const at = [nx,ny];
        if (!nearest) nearest = at;
        if (!m.venueRoofs.has(i) && (m.t[i] === 2 || m.t[i] === 3 || (e.wander === 3 && m.t[i] === 6))) {
          street = at; break;
        }
      }
    }
    const at = street || nearest;
    if (!at) return;
    sit(m,e,at[0],at[1]);
    e.fx = e.x; e.fy = e.y; e.tx = e.ty = null;
  }

  function venueHiddenEntity(e) {
    if (!e || !world || map !== world || !world.venueRoofs) return false;
    const i=e.y*world.w+e.x;
    const estate=world.landmarkCells?.get(i);
    if(estate?.walkInEstate&&e.kind==='estateinterior')return estate.fa>.5;
    const room = world.venueRoofs.get(i);
    return !!(room && room.fa > .5 && !room.inside &&
      !(P && buildingContainsPlayer(room)));
  }

  const dojoAt=(b,x,y)=>[b.x+x,b.y+y];
  let occupiedDojo=null;
  function currentDojo(){
    if(map!==world||!P)return null;
    const b=world.landmarkCells?.get(P.y*world.w+P.x);
    if(b?.slot!=='dojo')return null;
    return buildingContainsPlayer(b)?b:null;
  }
  function dojoPosition(b, x, y, actor) {
    if(b.measured)return measuredDojoPosition(b,x,y,actor);
    const want=dojoAt(b,x,y);
    const previous=actor && actor.y*world.w+actor.x;
    const occupied=actor && world.occ.get(previous)===actor;
    if(occupied)world.occ.delete(previous);
    try {
      const reachable=venueReach(world,b);
      let at=null,distance=Infinity;
      for(const i of reachable){
        const xx=i%world.w,yy=Math.floor(i/world.w);
        if(P.x===xx&&P.y===yy ||
          b.plan.tiles[(yy-b.y)*b.w+xx-b.x]!==Buildings.FLOOR ||
          b.plan.doors.some(d=>xx===b.x+d.inside.x&&yy===b.y+d.inside.y))continue;
        const away=Math.abs(want[0]-xx)+Math.abs(want[1]-yy);
        if(away>=distance)continue;
        if(!chartSteps.some(([dx,dy])=>reachable.has((yy+dy)*world.w+xx+dx)&&
          landmarkStepClear(world,xx+dx,yy+dy,xx,yy)))continue;
        at=[xx,yy];distance=away;
      }
      return at;
    } finally {
      if(occupied)world.occ.set(previous,actor);
    }
  }
  function dojoActor(b, actor, dynamic=false) {
    const at=dojoPosition(b,actor.x,actor.y);
    if(!at)return null;
    const [x,y]=at;
    return addEnt(world,{...actor,x,y,r:b.r,venueId:b.plan.id,dojoDynamic:dynamic});
  }
  function dojoRoster(b, fill) {
    world.ents=world.ents.filter(e=>{
      if(!e.dojoDynamic||e.venueId!==b.plan.id)return true;
      const i=e.y*world.w+e.x;
      if(world.occ.get(i)===e)world.occ.delete(i);
      return false;
    });
    for(const actor of fill.filter(e=>!e.spar))dojoActor(b,actor,true);
    const pair=fill.filter(e=>e.spar);
    if(pair.length!==2){
      for(const actor of pair)dojoActor(b,actor,true);
      return;
    }
    const [first,second]=pair;
    const spots=[[first.x,first.y],[6,4],[5,5]].find(([x,y])=>
      [[x,y],[x+1,y-1]].every(([lx,ly])=>{
        const [xx,yy]=dojoAt(b,lx,ly),index=yy*world.w+xx;
        if(P.x===xx&&P.y===yy||world.occ.has(index)||world.solid[index])return false;
        const at=dojoPosition(b,lx,ly);
        return at?.[0]===xx&&at[1]===yy;
      }));
    if(spots){
      const [x,y]=spots;
      const a=dojoActor(b,{...first,x,y},true), c=dojoActor(b,{...second,x:x+1,y:y-1},true);
      if(a)faceActor(a,1,-1);
      if(c)faceActor(c,-1,1);
    }else{
      // Keep both teachers available when the drill stance is occupied.
      for(const actor of pair)dojoActor(b,{...actor,spar:0},true);
    }
  }
  function updateDojo() {
    const b=currentDojo();
    if(b===occupiedDojo)return;
    if(occupiedDojo){
      if(world)dojoRoster(occupiedDojo,[]);
      host.dojoLeft?.();
    }
    occupiedDojo=b;
    if(b){
      dojoRoster(b,host.dojoRoster(b.r));
      host.dojoEntered?.(b.r);
    }
  }
  function moveDojoActor(actor,x,y) {
    const b=currentDojo();
    if(!b||actor.venueId!==b.plan.id)return;
    const at=dojoPosition(b,x,y,actor);
    if(!at)return;
    sit(world,actor,...at);
    [actor.fx,actor.fy]=at;
    actor.tx=actor.ty=null;
  }
  function dojoFurnishings(m,b){
    venueFit(b,Interiors.dojo.fittings);
    for(const [x,y,key] of Interiors.dojo.props){
      const [xx,yy]=dojoAt(b,x,y);
      if(!Buildings.walkable(b.plan,xx-b.x,yy-b.y))continue;
      m.props.push({x:xx,y:yy,kind:'dj_'+key,r:b.r,solid:1,venueId:b.plan.id});
      m.solid[yy*m.w+xx]=1;
    }
    m.solid[(b.y+5)*m.w+b.x+9]=1;
    const add=actor=>{
      const [x,y]=dojoAt(b,actor.x,actor.y);
      addEnt(m,{...actor,x,y,r:b.r,venueId:b.plan.id});
    };
    add({kind:'bracket',x:3,y:4,name:'Bracket board',sub:'The tournament',ok:'dj_board'});
    for(const [i,y] of [[0,2],[1,3],[2,4]])add({kind:'dummy',i,x:2,y,name:'Training dummy',sub:'Practice',ok:'dj_dummy'});
  }

  function venueRoomSpot(m, want) {
    const options = [];
    let open = 0;
    for (let y=1; y<m.h-1; y++) for (let x=1; x<m.w-1; x++) {
      if (!chartOpen(m,x,y)) continue;
      open++;
      if (m.reserved?.has(y*m.w+x)) continue;
      options.push({ x, y, score:Math.abs(x-want[0])+Math.abs(y-want[1]) });
    }
    if (open <= 2) return null;
    options.sort((a,b)=>a.score-b.score);
    // Try the furniture or attendant at the requested end of the room. Keep
    // smaller wards and the narrow galleries navigable as each piece is added.
    for (const p of options) {
      const trial = p.y*m.w+p.x;
      m.solid[trial]=1;
      const seen = new Set([m.entry[1]*m.w+m.entry[0]]), queue=[m.entry];
      for(let head=0;head<queue.length;head++) {
        const [x,y]=queue[head];
        for(const [dx,dy] of chartSteps) {
          const nx=x+dx,ny=y+dy,i=ny*m.w+nx;
          if(seen.has(i)||!chartOpen(m,nx,ny))continue;
          queue.push([nx,ny]); seen.add(i);
        }
      }
      m.solid[trial]=0;
      if (seen.size === open-1 && m.ents.every(e=>chartSteps.some(([dx,dy])=>seen.has((e.y+dy)*m.w+e.x+dx)))) return [p.x,p.y];
    }
    return null;
  }

  function venueUpper(mother) {
    const { type, r } = mother, spec = Interiors.upper(mother.building), { w, h } = spec, n = w * h;
    const m = { w, h, r, venue: mother, t: new Uint8Array(n), b: new Uint8Array(n).fill(r), reg: new Uint8Array(n).fill(r),
      solid: new Uint8Array(n), keep: new Uint8Array(n), o: new Uint8Array(n), occ: new Map(), pal: [],
      chunks: new Map(), ents: [], props: [], blds: [], lights: [], terr: [], dungeon: false };
    m.pal[r] = Object.assign({}, BIO[r], { amb: 0, fx: null, liquid: 'none' });
    const b = { x:0,y:0,w,h,r,slot:'upper',by:h*T-1,belowGround:mother.floor<0,townLandmark:type==='dojo'?'dojo':undefined };
    worldBuilding(m, b, { id: mother.id + '-upper', name: mother.name, diagram: spec.diagram, doors: spec.doors, foundation:mother.building.foundation });
    b.indoor = true; b.inside = true; b.fa = 0; b.room.fl = 'floor'; m.blds.push(b);
    for (let i=0; i<n; i++) m.solid[i] = b.plan.tiles[i] === Buildings.FLOOR ? 0 : 1;
    const {building,stair,landing}=mother;
    const protectedCells=new Set([stair, {x:landing[0],y:landing[1]}].map(p=>(p.y-building.y)*w+p.x-building.x));
    const flight=venueFlight(mother), localY=building.y*T-mother.floor*VENUE_STOREY_HEIGHT;
    for(let y=1;y<h-1;y++){
      const foot=(y+1)*T+localY;
      if(foot>flight.top-4&&foot<flight.bottom+31){
        const column=stair.x-building.x;
        protectedCells.add(y*w+column);
        if(type!=='casino')protectedCells.add(y*w+column-1);
      }
    }
    if(mother.stairEdges){
      const side=mother.stairEdges[0]<stair.x-.5?-1:1;
      for(const yy of [stair.y,landing[1]])protectedCells.add((yy-building.y)*w+stair.x+side-building.x);
    }
    m.entry=[landing[0]-building.x,landing[1]-building.y];
    m.solid[(stair.y-building.y)*w+stair.x-building.x]=1;
    if(building.ruralSite)return ruralUpper(m,mother,b);
    // An open well in the centre of the study gallery overlooks the mats
    // and equipment below. Reserve it before fitting the scribe and desks.
    if(type==='dojo'||type==='casino'){
      // Leave a continuous spectator aisle between the open well and
      // the south dealers, even with every tournament chair in use.
      const opening=type==='casino'?{x:8,y:6,w:12,h:2}:{x:4,y:3,w:4,h:2};
      m.galleryWell={...opening,props:world.props.filter(p=>p.venueId===mother.id)};
      const well=m.galleryWell;
      for(let y=well.y;y<well.y+well.h;y++)for(let x=well.x;x<well.x+well.w;x++)m.solid[y*w+x]=1;
    }
    if (type==='casino') {
      b.pokerGallery=true;
      m.reserved=protectedCells;
      const fittings = [];
      const order = [[23,10],[3,2],[8,2],[13,2],[18,2],[23,2],[3,10],[8,10],[13,10],[18,10]];
      const add = (want,name,table,dir='b') => {
        const at=venueRoomSpot(m,want);
        if(!at)throw Error('No reachable position for '+name);
        const dealer = addEnt(m,{kind:'capitalpoker',r,x:at[0],y:at[1],name,table,venueId:mother.id,
          dir,venueActivity:dir,spr:folkSprite(null,'capital-poker-'+(table||0))});
        venueResidentLook(dealer);
        m.reserved.add(at[1]*w+at[0]);
      };
      const labels = ['Low stakes','Mid stakes','High stakes','High roller'];
      for (const [x,y] of order) {
        for(let yy=y;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++)reserveFloorFurniture(m,b,yy*w+xx);
        fittings.push(['!venue_poker',x+.5,y+1.75]);
      }
      const chairs = [[-2,0,'s'],[-2,1,'s'],[2,0,'l'],[2,1,'l'],[-1,2,'b'],[1,2,'b']];
      for(const [table,[x,y]] of order.entries()){
        // Turn each outer pair onto the north side of its table. This
        // keeps both end aisles clear without removing seats or changing IDs.
        const places=y!==10?chairs:x===3?[[-1,-1,'f'],[1,-1,'f'],...chairs.slice(2)]:
          x===23?[...chairs.slice(0,2),[-1,-1,'f'],[1,-1,'f'],...chairs.slice(4)]:chairs;
        for(const [seat,[dx,dy,dir]] of places.entries()){
          const sx=x+dx,sy=y+dy,index=sy*w+sx;
          if(m.solid[index]||protectedCells.has(index))throw Error('Poker chair overlaps a protected cell');
          fittings.push(['!venue_seat',sx+.5,sy+.91]);
          m.reserved.add(index);
          const usuallySeated=table!==4 && table!==8 && (seat===table%4 || seat===4+table%2);
          if(table>=4&&!usuallySeated)continue;
          const id='capital-patron-'+table+'-'+seat, name=CapitalPoker.name(null,Math.min(59,1+table*6+seat));
          const patron=addEnt(m,{kind:'venuefolk',id,r,x:sx,y:sy,name,dir,venueId:mother.id,
            solid:+usuallySeated,
            venueSeated:true,venueActivity:dir,spr:folkSprite(null,id),venueLine:'The dealer can find you a seat.'});
          venueResidentLook(patron);
          if(table<4)Object.assign(patron,{pokerSeat:[2,1,3,4,0,5][seat],pokerTable:table+1,
            weekendName:usuallySeated?name:null,hidden:!usuallySeated});
        }
      }
      order.forEach(([x,y],i)=>add([x,y===10?9:y+2],labels[i] || 'Poker table '+(i+1),i+1,y===10?'f':'b'));
      add([25,13],'Capital Open registration');
      venueFit(b,fittings);
      for(const e of m.ents){e.x+=building.x;e.fx=e.x;e.y+=building.y;e.fy=e.y;e.venueFloor=mother;}
      m.pokerChairs=m.ents.filter(e=>e.pokerSeat!=null);
      seatPokerChairs(m.pokerChairs);
      return m;
    }
    const attendant = type === 'dojo' ? Interiors.dojo.attendants[r-1] : type === 'healer' ? 'Ward attendant' : type === 'tavern' ? 'Inn attendant' : 'Records clerk';
    const venueLine = type === 'bank' ? 'I keep the records down here. The teller can help you upstairs.'
      : type === 'healer' ? 'The clean wraps are by the beds. The healer sees new patients downstairs.'
      : type === 'tavern' ? 'The keeper serves supper downstairs. It’s quieter up here once the guests settle in.'
        : type === 'dojo' ? 'Students leave their lesson notes here. I keep them in order so you can look up anything you missed downstairs.'
          : 'I keep the records for ' + mother.building.name + ' here. The stairs lead back to the public hall.';
    m.reserved=protectedCells;
    const staff = venueRoomSpot(m,type==='dojo'?[8,2]:[w-2,2]);
    if (staff) addEnt(m,{ kind:'folk', x:staff[0],y:staff[1],r,name:attendant,sub:mother.name,job:type==='dojo'?'Monastery scribe':undefined,dojoStudy:type==='dojo',venueLine,
      spr:folkSprite(AD && AD.chars.extra.tavern,attendant + r) });
    // The regional room plan supplies its own solids after placing the
    // attendant. Never reserve the old generic furniture underneath it.
    if(r===1||!regionalUpperPlans[type]){
      const furnishings = [];
      const pieces = type === 'tavern' ? ['bed','bed','chest','rtable','stool'] : type === 'healer' ? ['bed','bed','cupboard']
        : type==='bank'?['shelf','shelf','strongbox','rtable']: [...Interiors.civic[r].fittings,'shelf','bench'];
      const positions = type==='civic'&&r===3?[[2,1],[5,1],[4,2],[7,1],[7,2]]:
        [[1,1],[w-2,1],[w-2,h-2],[2,h-3],[3,h-2]];
      const layout = type === 'dojo' ? Interiors.dojo.gallery : pieces.map((piece,i)=>[piece,...positions[i]]);
      layout.forEach(([piece,x,y])=>{
        const at=venueRoomSpot(m,[x,y]);
        if (!at) return;
        if(piece==='stool')m.solid[at[1]*w+at[0]]=1;
        else reserveFloorFurniture(m,b,at[1]*w+at[0]);
        furnishings.push([piece,at[0]+.5,at[1]+.9]);
      });
      if (type==='healer') furnishings.push(['!venue_medicine',w-1.6,1.45]);
      if (type==='dojo') furnishings.push(['!venue_records',4.3,1.8]);
      venueFit(b,furnishings);
    }else b.furniture=[];
    for(const e of m.ents){e.x+=building.x;e.fx=e.x;e.y+=building.y;e.fy=e.y;e.venueFloor=mother;}
    return m;
  }

  function venueRoom(v){
    if(v.room)return v.room;
    const room=v.room=v.measuredLevel?measuredUpper(v):v.type==='estate'?estateUpper(v):venueUpper(v);
    if(!v.building.ruralSite&&v.r>1&&v.type!=='estate')fitRegionalInterior(room,v.building,room.blds[0],v);
    return room;
  }
  function fitRegionalStairWidths(m){
    m.wideVenueStairs=new Map();
    for(const v of m.venues.values()){
      if(v.measuredFlight||v.type==='estate')continue;
      const b=v.building,old=v.stair;
      const upper=Buildings.compile({...Interiors.upper(b),id:v.id+'-stair-fit'});
      const tile=(plan,x,y)=>plan.tiles[(y-b.y)*b.w+x-b.x];
      const open=(x,y)=>tile(b.plan,x,y)===Buildings.FLOOR&&tile(upper,x,y)===Buildings.FLOOR&&
        chartOpen(m,x,y)&&!m.doorApproaches.has(y*m.w+x);
      const clearFlight=(x,y)=>[y-1,y+1].every(yy=>regionalGradeClear(m,x,y,x,yy));
      const well=v.type==='dojo'?{left:b.x+4,right:b.x+8,top:b.y+3,bottom:b.y+5}:null;
      const inWell=(x,y)=>well&&x>=well.left&&x<well.right&&y>=well.top&&y<well.bottom;
      const fits=[],openRuns=[];
      for(let y=b.y+2;y<b.y+b.h-2;y++)for(let x=b.x+1;x<b.x+b.w-1;x++){
        if(v.type==='casino'&&x!==old.x)continue;
        if(!open(x,y)||!clearFlight(x,y)||!venueReach(m,b,y*m.w+x).has((y+v.floor)*m.w+x))continue;
        if([y-1,y,y+1].every(yy=>open(x,yy)&&!inWell(x,yy)))
          openRuns.push({x,y,cost:Math.abs(x-old.x)+Math.abs(y-old.y)});
        for(const side of [1,-1]){
          if(![y-1,y,y+1].every(yy=>tile(b.plan,x+side,yy)===Buildings.WALL&&
            tile(upper,x+side,yy)===Buildings.WALL&&open(x,yy)&&!inWell(x,yy)))continue;
          const wide=v.type!=='casino'&&clearFlight(x-side,y)&&
            [y-1,y,y+1].every(yy=>open(x-side,yy)&&!inWell(x-side,yy));
          if(v.type==='casino'&&y<old.y-1)continue;
          const cost=Math.abs(x-old.x)+Math.abs(y-old.y);
          fits.push({x,y,side,wide,cost});
        }
      }
      fits.sort((a,b)=>Number(b.wide)-Number(a.wide)||a.cost-b.cost);
      // When the wall-side fit fails, a guardrail defines the exposed run.
      const fit=fits[0]||openRuns.sort((a,b)=>a.cost-b.cost)[0];
      if(!fit){v.stairRail=true;continue;}
      const {x,y,side,wide}=fit;
      m.venueStairs.delete(old.y*m.w+old.x);
      v.stair={x,y};
      v.street=[x,y+v.floor];
      v.landing=[x,y-v.floor];
      m.venueStairs.set(y*m.w+x,v);
      v.stairRail=!side;
      if(wide){
        // Keep passage space on the room-facing side where an approach
        // occupies the same aisle as a service or an upstairs exit.
        const wall=x+side*.5,aisle=wall-side*1.28;
        v.stairEdges=[Math.min(wall,aisle),Math.max(wall,aisle)];
        m.wideVenueStairs.set(y*m.w+x-side,[v]);
      }
    }
  }

  function venueStairMouths(v){
    const direction=Math.sign(v.landing[1]-v.street[1]);
    return [v.street[1]+direction*.5,v.landing[1]-direction*.5];
  }

  function venueStairEdges(v){
    if(v.measuredFlight)return [v.building.x+v.measuredFlight.x-.5,
      v.building.x+v.measuredFlight.x+v.measuredFlight.w-.5];
    return v.stairEdges||[v.stair.x-.5,v.stair.x+.5];
  }

  function venueStairFrom(v,floor){
    return floor===v?v.landing:(floor||null)===(v.parent||null)?v.street:null;
  }

  function venueStairFootLimits(v,radius){
    const [left,right]=venueStairEdges(v);
    // Keep a tangent foot corner on the flight side of a rounded tile edge.
    const inset=radius+1e-9;
    return [left+inset,right-inset];
  }

  function venueFlightsNear(x,y){
    const index=y*world.w+x;
    return world.wideVenueStairs?.get(index)||world.measuredStairs?.get(index)||
      (world.venueStairs.has(index)?[world.venueStairs.get(index)]:[]);
  }

  function venueStairEntry(flight,x,y,nx,ny,radius){
    const from=venueStairFrom(flight,P.venueFloor);
    if(!from)return false;
    const mouth=venueStairMouths(flight)[P.venueFloor===flight?1:0];
    const sign=Math.sign(flight.stair.y-from[1]);
    const [left,right]=venueStairEdges(flight);
    // Allow a small correction where the player is already facing into
    // the tread. The visible side still blocks a pass across the opening.
    const inset=Math.max(0,radius-.075);
    return (y-mouth)*sign<=0&&(ny-mouth)*sign>0&&
      (ny-y)*sign>=Math.abs(nx-x)*.55&&nx>=left+inset&&nx<=right-inset;
  }

  function venueStairStepClear(x,y,nx,ny,radius=Movement.radius){
    if(map!==world||!world.venueStairs)return true;
    if(P.venueSteps){
      const [left,right]=venueStairFootLimits(P.venueSteps,radius);
      return nx>=left&&nx<=right;
    }
    const crossing=venueFlightsNear(Math.round(nx),Math.round(ny)).filter(flight=>{
      if(!venueStairFrom(flight,P.venueFloor))return false;
      const [first,last]=venueStairMouths(flight),[left,right]=venueStairEdges(flight);
      return nx>=left&&nx<=right&&ny>Math.min(first,last)&&ny<Math.max(first,last);
    });
    return !crossing.length||crossing.some(flight=>venueStairEntry(flight,x,y,nx,ny,radius));
  }

  function venueProgress(v){
    const [from,to]=venueStairMouths(v);
    return clamp((P.fy-from)/(to-from),0,1);
  }
  function venueLift(){
    if(P?.venueSteps){
      const v=P.venueSteps, from=v.parent?.floor||0;
      return VENUE_STOREY_HEIGHT*(from+(v.floor-from)*venueProgress(v));
    }
    return (P?.venueFloor?.floor||0)*VENUE_STOREY_HEIGHT;
  }
  function revealedVenue(){
    if(P?.venueSteps){
      const v=P.venueSteps,progress=venueProgress(v),parent=v.parent||null;
      // Switch the cutaway when the boots project inside the opening.
      // On the upper plane each metre of drop shifts both coordinates
      // by TALLY_METRE / T. The opposite lip is south of the high lip.
      const ascending=v.floor>0,remaining=ascending?1-progress:progress;
      const rise=Math.abs(tallyElevation(v)-(parent?tallyElevation(parent):v.building.householdEntry?.deck||0));
      const south=Math.max(...venueStairMouths(v)),right=venueStairEdges(v)[1];
      const through=remaining*rise*TALLY_METRE/T<=Math.min(right-P.fx,south-P.fy)-.06;
      return through===ascending?v:parent;
    }
    return P?.venueFloor||null;
  }
  function venueBlocks(x,y,continuous=false){
    if(map!==world)return null;
    const climb=P?.venueSteps, upper=P?.venueFloor;
    if(climb){
      const [left,right]=venueStairEdges(climb);
      return x+.5<=left||x-.5>=right||
        y<Math.min(climb.street[1],climb.landing[1])||y>Math.max(climb.street[1],climb.landing[1]);
    }
    const approaches=venueFlightsNear(x,y).map(v=>venueStairFrom(v,upper)).filter(Boolean);
    // A cold restore has no approach direction until the player is placed.
    if(approaches.length)return !continuous&&(!P||!approaches.some(at=>P.y===at[1]));
    if(upper){
      if(x===upper.stair.x&&y===upper.stair.y)return P.x!==upper.landing[0]||P.y!==upper.landing[1];
      if(continuous&&!upper.measuredLevel&&upper.type!=='estate'){
        const room=venueRoom(upper).blds[0],xx=x-upper.building.x,yy=y-upper.building.y;
        // A coarse rim cell may contain floor on the inside of a surveyed wall.
        // The continuous wall strip keeps the feet inside the painted surface.
        if((room.regionalOutline||room.foundation?.points)&&xx>=0&&xx<room.w&&yy>=0&&yy<room.h&&
          room.plan.tiles[yy*room.w+xx]===Buildings.WALL&&!regionalShape(room).partitionCells.has(yy*room.w+xx))return false;
      }
      if(continuous&&upper.measuredLevel?.drum){
        const room=venueRoom(upper),xx=x-upper.building.x,yy=y-upper.building.y;
        // A sampled cell can straddle the curved perimeter. Its real wall stops
        // the circular feet. Keep the cell mask for furniture, the well and saves.
        if(xx>=0&&yy>=0&&xx<room.w&&yy<room.h&&!room.blds[0].plan.roof[yy*room.w+xx])return false;
      }
      return venueCollision(upper,x,y).solid&&!floorFurnitureReservation(world,upper,x,y);
    }
    return null;
  }
  function venueCollision(v,x,y){
    const room=venueRoom(v), xx=x-v.building.x, yy=y-v.building.y;
    const open=xx>=0&&xx<room.w&&yy>=0&&yy<room.h, i=yy*room.w+xx;
    return {solid:!open||!!room.solid[i],occupant:open?room.occ.get(i):null};
  }
  function venueLandingX(stair,floor,x,y){
    const [landingX,landingY]=floor===stair?stair.landing:stair.street;
    const b=stair.building,radius=Movement.radius;
    const shapeFor=venue=>{
      const room=venue?venueRoom(venue).blds[0]:b;
      return room.measuredCollision||room.regionalOutline||room.foundation;
    };
    const source=P.venueFloor,fromShape=shapeFor(source),toShape=shapeFor(floor);
    const mouths=venueStairMouths(stair);
    const lip=clamp(y,Math.min(...mouths),Math.max(...mouths));
    const clear=(shape,fx,fy,nx,ny,sealed)=>!shape||LandmarkFootprints.footClear(
      shape,fx-b.x,fy-b.y,nx-b.x,ny-b.y,radius,sealed);
    const solid=(tx,ty)=>{
      const i=ty*world.w+tx;
      const cell=floor?venueCollision(floor,tx,ty):{solid:world.solid[i],occupant:world.occ.get(i)};
      return (cell.solid&&!floorFurnitureReservation(world,floor,tx,ty))||
        (cell.occupant&&!cell.occupant.wander&&cell.occupant.solid!==0&&!actorFootprint(cell.occupant));
    };
    for(let i=0;i<=8;i++){
      const center=x+(landingX-x)*i/8;
      if(!clear(fromShape,x,y,center,y,!!source)||!clear(toShape,center,y,center,landingY,!!floor))continue;
      if(!Movement.clear(center,landingY,solid))continue;
      if(buildingFloorHit(world,source,x,lip,center,lip,radius,false,stair)||
        buildingFloorHit(world,floor,center,lip,center,landingY,radius))continue;
      if(b.home&&!householdCanStand(b.home,floor?.floor||0,center-b.x+.5,landingY-b.y+.5))continue;
      return center;
    }
    return null;
  }
  function moveOnStairs(oldX,oldY){
    if(map!==world||!world.venueStairs)return;
    if(world.bridgePassages&&!P.venueFloor&&!P.venueSteps){
      const before=Math.round(oldX)+Math.round(oldY)*world.w,x=Math.round(P.fx),y=Math.round(P.fy);
      if(before!==x+y*world.w){
        const passage=world.bridgePassages.get(x+y*world.w);
        if(P.underBridge?passage!==P.underBridge:passage?.ends.includes(before)){
          P.underBridge=passage||null;
          host.waterFooting?.(passage?'underpass':null);
          host.waterMoved?.(x,y);
        }
      }
    }
    if(!P.venueSteps){
      const flight=venueFlightsNear(Math.round(P.fx),Math.round(P.fy)).find(v=>
        venueStairEntry(v,oldX,oldY,P.fx,P.fy,Movement.radius));
      if(!flight)return;
      const [left,right]=venueStairFootLimits(flight,Movement.radius);
      P.fx=clamp(P.fx,left,right);
      P.venueSteps=flight;
      venueRoom(flight);
    }
    const stair=P.venueSteps,progress=venueProgress(stair);
    if(progress>0&&progress<1)return;
    const floor=progress>=1?stair:stair.parent||null;
    const changed=floor!==(P.venueFloor||null);
    const nextX=venueLandingX(stair,floor,P.fx,P.fy);
    if(nextX===null){
      P.fx=oldX;P.fy=oldY;
      P.x=Math.round(oldX);P.y=Math.round(oldY);
      return;
    }
    P.fx=nextX;
    P.x=Math.round(P.fx);P.y=Math.round(P.fy);
    P.venueSteps=null;
    if(changed){P.venueFloor=floor;if(stair.type==='tower')size();host.venueChanged?.();}
  }
  function venueStairFace(flight){
    const [left,right]=venueStairEdges(flight),[first,last]=venueStairMouths(flight);
    const fromUpper=P.venueFloor===flight;
    const nearBottom=fromUpper?flight.street[1]:first;
    const nearTop=fromUpper?last:flight.landing[1];
    const grade=regionalElevation(world,flight.stair.x,flight.stair.y);
    const deck=flight.building.householdEntry?.deck||0;
    const bottom=tallyElevation(flight.parent)||deck,top=tallyElevation(flight);
    return [[left,nearBottom,bottom],[right,nearBottom,bottom],[right,nearTop,top],[left,nearTop,top]]
      .map(([x,y,z])=>sceneGroundPoint(x+.5,y+.5,z+grade));
  }

  function tapVenueStair(px,py){
    if(map!==world||P.venueSteps)return false;
    for(const flight of world.venues.values()){
      const approach=venueStairFrom(flight,P.venueFloor);
      if(!approach||Math.hypot(P.fx-approach[0],P.fy-approach[1])>10)continue;
      const face=venueStairFace(flight);
      if(!tallyPointInFace(px/zoom,py/zoom,face))continue;
      const route=venueStairRoute(flight,approach);
      if(!route)return false;
      P.path=route;
      P.run=false;
      return true;
    }
    return false;
  }

  function venueStairRoute(flight,approach){
    const b=flight.building,[x,y]=approach,step=Math.sign(flight.stair.y-y);
    const queue=[[P.x,P.y]],parents=new Map([[P.y*world.w+P.x,null]]);
    for(const from of queue){
      const [fx,fy]=from;
      if(fx===x&&fy===y){
        const route=[];
        for(let at=from;at;at=parents.get(at[1]*world.w+at[0]))route.unshift(at);
        const last=(P.venueFloor===flight?flight.street:flight.landing)[1];
        for(let yy=y+step;yy!==last+step;yy+=step)route.push([x,yy]);
        // Re-centre a fractional approach before committing to the flight.
        if(Math.hypot(P.fx-P.x,P.fy-P.y)<.02)route.shift();
        return route;
      }
      for(const [dx,dy] of chartSteps){
        const nx=fx+dx,ny=fy+dy,index=ny*world.w+nx;
        if(parents.has(index)||nx<b.x||ny<b.y||nx>=b.x+b.w||ny>=b.y+b.h||
          venueFlightsNear(nx,ny).some(v=>venueStairFrom(v,P.venueFloor))||
          playerBlocked(nx,ny)||!playerMovementClear(fx,fy,nx,ny))continue;
        parents.set(index,from);
        queue.push([nx,ny]);
      }
    }
    return null;
  }

  function venueState(){
    const estate=(map?.estateRoom||map?.estates?.building.size)&&estateInteriorState();
    if(estate)return estate;
    const v=P&&(P.venueSteps||P.venueFloor);
    if(!v||map!==world)return null;
    const b=v.building;
    if(P.venueSteps&&venueProgress(v)<.5)return null;
    const x=(P.venueSteps?v.landing[0]:P.x)-b.x,y=(P.venueSteps?v.landing[1]:P.y)-b.y;
    return {v:1,id:v.id,r:v.r,f:v.floor,x,y,back:v.street.slice()};
  }
  function restoreVenue(data){
    if(!world?.venues||!data)return false;
    if(data.id.startsWith('estate:')){
      const home=world.blds.find(b=>b.home?.id===data.id.slice(7))?.home;
      return !!home&&enterEstate(home,data.f,home.layout===2&&data.layout!==2?null:[data.x,data.y]);
    }
    const v=world.venues.get(data.id);
    if(!v||v.r!==data.r||data.f!==v.floor)return false;
    const room=venueRoom(v), b=v.building;
    const upper=room.blds[0],{x,y}=data;
    const shape=upper.measuredCollision||upper.regionalOutline||upper.foundation;
    const usable=(xx,yy)=>xx>=0&&xx<room.w&&yy>=0&&yy<room.h&&
      (!room.solid[yy*room.w+xx]||floorFurnitureReservation(world,v,xx+b.x,yy+b.y))&&
      !room.occ.has(yy*room.w+xx)
      &&!venueFlightsNear(xx+b.x,yy+b.y).some(stair=>{
        if(!venueStairFrom(stair,v))return false;
        const [left,right]=venueStairEdges(stair),center=xx+b.x;
        return center+Movement.radius>left&&center-Movement.radius<right;
      })
      &&!floorSolidHit(upper,v,xx+.5,yy+.5,xx+.5,yy+.5,Movement.radius)
      &&(!shape||LandmarkFootprints.footInside(shape,xx,yy)&&
        LandmarkFootprints.footClear(shape,xx,yy,xx,yy,Movement.radius,true));
    let at=v.landing;
    if(Number.isInteger(x)&&Number.isInteger(y)){
      if(usable(x,y))at=[x+b.x,y+b.y];
      else if(x>=0&&x<room.w&&y>=0&&y<room.h){
        // Older saves may be on the former roof rim or a moved gallery desk.
        let best=Infinity;
        const [lx,ly]=[v.landing[0]-b.x,v.landing[1]-b.y];
        const positions=[[lx,ly]],seen=new Set([ly*room.w+lx]);
        for(let i=0;i<positions.length;i++){
          const [xx,yy]=positions[i],distance=(xx-x)**2+(yy-y)**2;
          if(distance<best&&usable(xx,yy)){best=distance;at=[xx+b.x,yy+b.y];}
          for(const [dx,dy] of chartSteps){
            const nx=xx+dx,ny=yy+dy,key=ny*room.w+nx;
            if(seen.has(key)||!usable(nx,ny)||
              shape&&!LandmarkFootprints.footClear(shape,xx,yy,nx,ny,Movement.radius,true)||
              floorSolidHit(upper,v,xx+.5,yy+.5,nx+.5,ny+.5,Movement.radius))continue;
            seen.add(key);
            positions.push([nx,ny]);
          }
        }
      }
    }
    go(world,...v.street);
    P.venueFloor=v;
    [P.x,P.y]=[P.fx,P.fy]=at;
    if(v.type==='tower')size();
    return true;
  }
  function casinoGalleryFront(g,b,x,upperSill,groundSill) {
    const width=b.w*T-6, left=x+3, depth=groundSill-upperSill;
    const wall=architecturePiece(b.r,'wall_plain');
    const trim=architecturePiece(b.r,'eave_front');
    g.save();
    // The upper edge sits above a complete wall face. Leave a shadow on
    // the street so the gallery never appears to meet the paving.
    const shade=g.createLinearGradient(0,groundSill,0,groundSill+9);
    shade.addColorStop(0,'#30221980');
    shade.addColorStop(1,'#30221900');
    g.fillStyle=shade;
    g.fillRect(left,groundSill,width,9);
    g.beginPath();g.rect(left,upperSill,width,depth);g.clip();
    if(wall)for(let dx=0;dx<width;dx+=T*2)g.drawImage(wall,left+dx,upperSill,T*2,depth);
    g.fillStyle='#30241b70';
    g.fillRect(left,upperSill,width,depth);
    if(trim)g.drawImage(trim,left,upperSill,width,6);
    g.restore();
    g.fillStyle='#574632';
    g.fillRect(left,upperSill-4,width,4);
    g.fillStyle='#e2c38e';
    g.fillRect(left,upperSill-4,width,1);
  }

  function venueFloorLayers(g,list,ox,oy){
    const v=revealedVenue();
    if(!v)return;
    const b=v.building, upper=venueRoom(v).blds[0], view=worldView(upper);
    const x=b.x*T,y=b.y*T-v.floor*VENUE_STOREY_HEIGHT;
    const well=venueRoom(v).galleryWell;
    if(well){
      // Draw the actual hall below, including the equipment against its back
      // wall. The upper deck occludes it everywhere except the opening and
      // the exposed front edge of the storey.
      const ground=worldView(b),gx=x-ox,gy=b.y*T-oy;
      g.drawImage(ground.floor,gx,gy,b.w*T,b.h*T);
      for(const a of [...ground.walls,...ground.furniture].sort((a,b)=>a.sortY-b.sortY)){
        g.globalAlpha=a.front?.24:1;
        g.drawImage(a.image,gx+a.x,gy+a.y,lw(a.image),lh(a.image));
      }
      g.globalAlpha=1;
      for(const prop of well.props){
        const s=spr(prop.kind,prop.r);
        if(s?.c)g.drawImage(s.c,prop.x*T+8-s.ax-ox,prop.y*T+15-s.ay-oy,lw(s.c),lh(s.c));
      }
      const left=gx+well.x*T,top=y-oy+well.y*T,width=well.w*T,height=well.h*T;
      g.save();
      g.beginPath();g.rect(gx,y-oy,b.w*T,b.h*T);g.rect(left,top,width,height);g.clip('evenodd');
      g.drawImage(view.floor,gx,y-oy,b.w*T,b.h*T);
      g.restore();
      // Timber fascia and reflected shadow show the thickness of the deck.
      const beam=architecturePiece(b.r,'eave_front');
      if(beam)g.drawImage(beam,left,top,width,5);
      const shadow=g.createLinearGradient(0,top,0,top+height);
      shadow.addColorStop(0,'#1c181aa8');shadow.addColorStop(.65,'#221b1b38');shadow.addColorStop(1,'#1a17152b');
      g.fillStyle=shadow;g.fillRect(left,top,width,height);
      if(beam)g.drawImage(beam,left,top+height-2,width,4);
      if(v.type==='casino') {
        // Thin rails keep the ground-floor games visible through the well.
        g.save();
        g.strokeStyle='#3a2922';g.lineWidth=3;
        g.strokeRect(left,top-3,width,height);
        g.strokeStyle='#c4a06a';g.lineWidth=1;
        g.strokeRect(left,top-4,width,height);
        for(let x=left;x<=left+width;x+=T){
          g.beginPath();g.moveTo(x,top-4);g.lineTo(x,top+3);
          g.moveTo(x,top+height-4);g.lineTo(x,top+height+3);g.stroke();
        }
        g.restore();
      }
    }else if(v.type==='estate'){
      list.push([b.y*T+999,view.floor,x,y]);
    }else g.drawImage(view.floor,x-ox,y-oy,b.w*T,b.h*T);
    if(v.type==='casino')casinoGalleryFront(g,b,x-ox,y-oy+b.h*T,b.y*T-oy+b.h*T);
    for(const a of view.walls.concat(view.furniture)){
      list.push([b.y*T+a.sortY+1000,a.image,x+a.x,y+a.y,false,1,0,a.front?.16:1]);
    }
  }
  function venueFlight(v){
    const low=(v.stair.y+.5)*T+15+(v.floor<0?VENUE_STOREY_HEIGHT:0)-(v.parent?.floor||0)*VENUE_STOREY_HEIGHT;
    return {center:v.stair.x*T+T/2,bottom:low,top:low-T-VENUE_STOREY_HEIGHT};
  }

  function venueStairArt(descending){
    const name=descending?'venues/descent.webp':'venues/ascent.webp';
    if(!have(name))return null;
    const art=IMG[name].im;
    art.hr=1;
    return art;
  }

  function venueStairLayers(b,list){
    if(b.walkInEstate){
      const viewingRoom=revealedVenue();
      if(!b.inside&&viewingRoom?.building!==b)return;
      for(const v of b.estateStairs){
        if(viewingRoom===v||viewingRoom===v.parent)drawVenueFlight(v,list,viewingRoom===v);
      }
      return;
    }
    const v=world?.venues?.get(b.plan.id);
    if(!v||(!b.inside&&revealedVenue()!==v))return;
    const viewingRoom=revealedVenue()===v;
    const above=v.floor>0?viewingRoom:!viewingRoom;
    drawVenueFlight(v,list,above);
  }
  function drawVenueFlight(v,list,above){
    const {center,top,bottom}=venueFlight(v);
    // Standing above the stair, the opening occupies floor space. During
    // traversal the exposed full flight follows the hero's change in height.
    const opening=above&&!P.venueSteps;
    const art=venueStairArt(opening);
    if(!art)return;
    const height=lh(art),width=lw(art);
    const y=opening?top-3:bottom-height+1;
    const depth=Math.min(v.street[1],v.landing[1])*T+7+(revealedVenue()?1000:0);
    list.push([depth,art,center-width/2,y]);
  }

  const venueArt = new Map();
  const venueSitting = new WeakMap();
  function venueSeatedFrame(image) {
    if (venueSitting.has(image)) return venueSitting.get(image);
    const {width,height} = image, {top,bottom} = actorBounds(image);
    const hips = Math.round(top + (bottom-top)*.58);
    const lower = Math.round(Math.min(6*K,(bottom-hips)*.55));
    if (width === 0 || lower < 1) return image;
    const c = mk(width,height), g = c.getContext('2d');
    c.hr = 1; c.originX = image.originX; c.originY = image.originY;
    if (image.anchor) c.anchor = [image.anchor[0]+lower,...image.anchor.slice(1)];
    g.drawImage(image,0,0,width,hips,0,lower,width,hips);
    g.drawImage(image,0,hips,width,height-hips,0,hips+lower,width,height-hips-lower);
    venueSitting.set(image,c);
    return c;
  }

  function venueIdleFacing(e, still) {
    if (!e.venueActivity || e.busy > 0) return still;
    const base = {f:0,l:2,b:4,s:6}[e.venueActivity];
    const phase = Math.floor((performance.now() + (e.x*619 + e.y*191) % 7300) / 1500) % 6;
    return (base + (phase === 4 ? 1 : phase === 5 ? 7 : 0)) % 8;
  }

  const VENUE_SURFACE_FITTINGS = {
    tavern: { tray:'venue_meal', support:'ltable', height:.7, offset:-4 },
    bank: { tray:'venue_records', support:'bankctr', height:.39, offset:1 },
    guild: { tray:'venue_records', support:'ltable', height:.7, offset:-4 },
    work: { tray:'venue_tools', height:.66, offset:3 },
  };
  const VENUE_TRAYS = new Set(Object.values(VENUE_SURFACE_FITTINGS).map(fitting => fitting.tray));

  function venuePiece(kind) {
    if (typeof VenueArt === 'undefined' || !VenueArt.at[kind]) return null;
    if (!IMG[VenueArt.image]) img(VenueArt.image);
    return artRect(VenueArt.image, VenueArt.at[kind]);
  }

  function venueFittedProp(kind, r) {
    if (kind === 'venue_medicine') {
      const source = kitPiece('w_herbs');
      if (!source && !IMG['kit/k1.webp']) img('kit/k1.webp');
      return [source, 17, 18];
    }
    if (kind === 'venue_training_mat') return [worldPiece('f'+r+'_rug') || worldPiece('f1_rug'), 38, 23];
    if (kind === 'venue_stock') return [worldPiece('f'+r+'_chest') || worldPiece('f1_chest'), 20, 16];
    return [null, 0, 0];
  }

  function venueProp(kind, r) {
    if (VENUE_TRAYS.has(kind)) return {c:null};
    const painted = venuePiece(kind);
    if (painted) return painted;
    const [source, w, h] = venueFittedProp(kind, r);
    const key = kind + '/' + r + (source ? '/painted/' + artVer : '');
    if (venueArt.has(key)) return venueArt.get(key);
    if (source) {
      const scale = Math.min(w*K/source.width, h*K/source.height);
      const c = mk(Math.round(source.width*scale), Math.round(source.height*scale)); c.hr = 1;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(source,0,0,c.width,c.height);
      const art = {c, ax:c.width/K/2, ay:c.height/K-1, source};
      venueArt.set(key,art);
      return art;
    }
    return {c:null};
  }

  const venueDoorArt = new Map();
  function venueDoorImage(r, side, frame) {
    const painted=architecturePiece(r,'door');
    const key = 'door/' + r + '/' + side + '/' + frame+(painted?'/painted/'+artVer:'');
    if (venueDoorArt.has(key)) {
      const art=venueDoorArt.get(key);venueDoorArt.delete(key);venueDoorArt.set(key,art);return art;
    }
    const value = BuildingView.doorLeaf(Interiors.timber[r], side, frame, painted);
    venueDoorArt.set(key, value);
    // Under 6 MiB, independent of the number of settlements visited.
    if(venueDoorArt.size>96)venueDoorArt.delete(venueDoorArt.keys().next().value);
    return value;
  }

  function venueFittingLayer(list, kind, middle, feet, sortY = feet) {
    const art = venuePiece(kind);
    if (art) list.push([sortY,art.c,middle-art.ax,feet-art.c.height/K]);
  }

  function venueSurfaceLayers(b, list) {
    const fitting = VENUE_SURFACE_FITTINGS[b.slot];
    if (!fitting || !b.furniture?.some(f => f.p === fitting.tray)) return;
    const support = b.furniture.find(f=>f.p.endsWith('_'+fitting.support));
    const bench = b.venueBench;
    const art = support ? worldPiece(support.p) || worldPiece('f1_'+fitting.support) : bench?.obj?.c;
    if (!art) return;
    const x = support ? (b.x+support.x)*T : (bench.x+.5)*T;
    const feet = support ? (b.y+support.y)*T : (bench.y+1)*T;
    const tabletop = feet - art.height/K*fitting.height;
    venueFittingLayer(list,fitting.tray,x+fitting.offset,tabletop,feet+.2);
  }

  function venueStableLayers(b, list) {
    for (const [i,[x,y]] of b.stalls.entries()) {
      const middle = (b.x+x+1)*T;
      const gate = (b.y+y+.98)*T;
      const hooves = (b.y+y+.42)*T;
      venueFittingLayer(list,'venue_stall_back',middle,gate,hooves-4);
      venueFittingLayer(list,'venue_hay_rack',middle+5,gate-13,hooves-3);

      // Open alpha between the painted rails reveals the standing horse.
      if (i === 1) venueFittingLayer(list,'venue_trough',middle-T*.77,gate+.08*T);
      const display=Mounts.stall(b.blackwake ? 0 : b.r,i);
      if (display && typeof MountView !== 'undefined') {
        const horse = MountView.standing(i === 0 ? 1 : 2,{breed:Mounts.coat(display.breed),saddled:true,prize:display.grade==='prize'});
        if (horse) {
          const scale = .72;
          list.push([hooves,horse,middle-horse.originX/K*scale,hooves-horse.originY/K*scale,false,scale]);
        }
      }
      venueFittingLayer(list,'venue_stall_gate',middle,gate);
    }
  }

  function venueDoors(b, list, customFacade=false) {
    if (!map || !P || !b.plan) return;
    if (b.indoor) {
      if (map.venue) venueOpenAir(b,list);
      return;
    }
    if (!b.measured && b.slot === 'casino' && b.fa < 1) {
      venueFittingLayer(list,'venue_runner',(b.x+b.w/2+.5)*T,(b.y+b.h-1.4)*T,b.y*T);
    }
    if (!b.measured && b.fa < 1) {
      if (b.stalls) venueStableLayers(b,list);
      venueSurfaceLayers(b,list);
    }
    if (!b.measured && b.storeyLift && b.fa > .01) venueUpperWalls(b,list);
    const now = performance.now();
    if (!b.doorMotion) b.doorMotion = b.plan.doors.map(() => ({ amount:0, open:false, last:now }));
    for (const [index,d] of b.plan.doors.entries()) {
      const motion=b.doorMotion[index], x=b.x+d.x,y=b.y+d.y;
      let open=Math.hypot(P.fx-x,P.fy-y)<1.65;
      if(!open){
        const cells=[d,d.inside,d.outside].filter(Boolean);
        const touches=(fx,fy)=>cells.some(p=>Math.abs(b.x+p.x-fx)<.57&&Math.abs(b.y+p.y-fy)<.57);
        for(const p of cells){
          const e=map.occ.get((b.y+p.y)*map.w+b.x+p.x);
          if(e?.npcLook&&!e.venueFloor&&(touches(e.fx,e.fy)||e.tx!=null&&touches(e.tx,e.ty))){
            open=true;break;
          }
        }
      }
      if (open!==motion.open && Math.hypot(P.fx-x,P.fy-y)<4) emit('door', open ? 'opening' : 'closing');
      motion.open=open;
      const dt=Math.min(.12,Math.max(0,now-motion.last)/1000); motion.last=now;
      motion.amount=clamp(motion.amount+(open?1:-1)*dt*5.2,0,1);
      if(customFacade)continue;
      const art=venueDoorImage(b.r,d.side,Math.round(motion.amount*8));
      const wx=x*T+(d.side==='east'?T:d.side==='west'?0:T/2);
      const wy=y*T+(d.side==='south'?T:0);
      list.push([wy+(d.facing.x?T:0)+.65,art.c,wx-art.ax,wy-art.ay,false,1,0,b.inside && d.side!=='north'?.45:1]);
      venueEntrance(b,d,list,wx,wy);
    }
  }

  function venueOpenAir(b, list) {
    if(b.estateCourt)return;
    if (b.openAir === undefined) {
      b.openAir = null;
      const tiles = b.plan.tiles, sample = (x,y) => x>=0 && y>=0 && x<b.w && y<b.h ? tiles[y*b.w+x] : Buildings.VOID;
      if (tiles.includes(Buildings.COURT) || tiles.includes(Buildings.VOID)) {
        const c = mk(b.w*T,b.h*T), g = c.getContext('2d');
        for (let y=0; y<b.h; y++) for (let x=0; x<b.w; x++) {
          const tile=sample(x,y);
          if (tile!==Buildings.COURT && tile!==Buildings.VOID) continue;
          g.fillStyle=tile===Buildings.COURT ? '#373b39' : '#1b2025';
          g.fillRect(x*T,y*T,T,T);
          if (tile===Buildings.COURT) {
            for(const [dx,dy] of chartSteps) {
              if(sample(x+dx,y+dy)===Buildings.COURT)continue;
              const xx=x*T+(dx>0?T-2:0), yy=y*T+(dy>0?T-2:0);
              g.fillStyle='#292c2b';g.fillRect(xx,yy,dx?2:T,dy?2:T);
              g.fillStyle='#a99675';g.fillRect(xx,yy,dx?1:T,dy?1:T);
            }
          }
        }
        b.openAir=c;
      }
    }
    if(b.openAir)list.push([-1,b.openAir,b.x*T,b.y*T]);
  }

  function venueUpperWalls(b, list) {
    for(const wall of worldView(b).upperWalls)
      list.push([b.by+.45,wall.image,b.x*T+wall.x,b.y*T+wall.y,false,1,0,b.fa]);
  }
