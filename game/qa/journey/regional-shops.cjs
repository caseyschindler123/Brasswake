'use strict';

// Run in the live scene on a synthetic surface save. No teleport or clock
// changes. Walk both directions with the same foot radius and sweep as play.
function regionalShopSurvey(){
  const {map:m,world,movementTile,movementClear}=Scene.debug();
  if(m!==world)throw Error('Regional survey needs the surface');
  let rooms=0,counters=0,homes=0,homesteads=0,outbuildings=0,harbour=0;
  const lots=new Map(m.sites.filter(s=>s.kind==='home').map(s=>[s.id,s]));
  const owners=new Map(m.ents.filter(e=>e.kind==='home').map(e=>[e.hid,e]));
  const at=(x,y)=>y*m.w+x;
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  function walk(x,y,dx,dy){
    const foot={x,y,fx:x,fy:y};
    return Movement.advanceOnFoot(foot,dx,dy,1,movementTile,undefined,movementClear)>.999;
  }
  for(const b of m.blds){
    if(!b.enter||!b.plan||b.home||b.r===1&&!b.blackwake&&!b.homesteadId&&!b.measured)continue;
    const id=b.plan.id;
    const check=(condition,message)=>{if(!condition)throw Error(id+' '+message);};
    const team=m.ents.filter(e=>e.venueId===id&&e.tradeRole);
    for(const role of b.tradeRoles||[])check(team.some(e=>e.tradeRole===role),'missing '+role);
    const house=!b.measured&&['house','cottage'].includes(b.slot)&&!b.tradeRoles?.length;
    if(!team.length&&!house&&!b.homesteadId&&!b.shopFittings)continue;
    const fittings=b.measured?b.measuredLevel.fit.filter(f=>f[5]).map(([,x,y,w,h,art])=>({x:x+.09,y:y+.09,w:w-.18,h:h-.18,art})):b.shopFittings||[];
    const occupied=(f,g)=>f.x<g.x+g.w&&g.x<f.x+f.w&&f.y<g.y+g.h&&g.y<f.y+f.h;
    const clear=parts=>parts.every((p,i)=>p.w>0&&p.h>0&&!parts.slice(0,i).some(q=>occupied(p,q)));
    check(clear(fittings),'overlapping fixtures');
    if(fittings.length)check(!clear([...fittings,fittings[0]]),'duplicate fitting accepted');
    for(const f of fittings){
      const x=b.x+f.x+f.w/2-.5,y=b.y+f.y+f.h/2-.5;
      check(!movementClear(x,y,x,y),'walkable '+f.art);
      for(let v=Math.floor(f.y);v<Math.ceil(f.y+f.h);v++)for(let u=Math.floor(f.x);u<Math.ceil(f.x+f.w);u++)
        check(u>=0&&u<b.w&&v>=0&&v<b.h&&b.plan.roof[v*b.w+u],'unsupported '+f.art);
    }
    const queue=b.plan.doors.map(d=>[b.x+d.outside.x,b.y+d.outside.y]),seen=new Set();
    for(const [x,y] of queue)for(const [dx,dy] of directions){
      const u=x+dx,v=y+dy,i=at(u,v);
      if(seen.has(i)||m.venueRoofs.get(i)!==b||m.venueStairs.has(i))continue;
      const occupant=m.occ.get(i);
      if(occupant&&!occupant.wander&&occupant.kind!=='roadsign')continue;
      if(!walk(x,y,dx,dy)||!walk(u,v,-dx,-dy))continue;
      seen.add(i);
      queue.push([u,v]);
    }
    for(const {inside} of b.plan.doors)
      check(seen.has(at(b.x+inside.x,b.y+inside.y)),'obstructed threshold');
    if(!b.measured&&b.slot==='dojo'){
      const equipment=m.ents.filter(e=>e.venueId===id&&['dummy','bracket'].includes(e.kind));
      check(equipment.length===4,'missing tournament board or targets');
      for(const e of equipment)
        check(directions.some(([dx,dy])=>seen.has(at(e.x+dx,e.y+dy))),'inaccessible '+e.kind+' at '+[e.x,e.y]);
    }
    if(b.homesteadId){
      const site=lots.get(b.homesteadId),owner=owners.get(b.homesteadId);
      check(site&&owner&&owner.x===site.x&&owner.y===site.y&&owner.role===site.role,'displaced homesteader');
      const annex=b.slot==='stable'||b.slot==='barn';
      check(b.x===site.x+(annex?4:-1)&&b.y===site.y-3,'moved yard');
      check(!m.cartography.destinations.some(s=>s.building===b),'spurious service pin');
      check(seen.has(at(b.x+1,b.y+1)),'no route across cabin');
      check(fittings.length>0,'missing local stock');
      if(annex)outbuildings++;
      else{
        const bed=b.interiorDressing.pieces.find(p=>p.sleep);
        check(bed&&!movementClear(b.x+bed.x-.5,b.y+bed.y-.5,b.x+bed.x-.5,b.y+bed.y-.5),'unfitted bed');
        homesteads++;
      }
    }
    if(house){
      const pieces=b.interiorDressing.pieces;
      check(pieces.some(p=>p.sleep)&&pieces.some(p=>p.settings?.length),'missing household fittings');
      homes++;
    }
    if(b.measured){
      for(const e of team){
        const [x,y]=e.tradeCustomer;
        const desk=fittings.find(f=>f.art==='desk:'+e.tradeRole);
        check(desk&&e.shopDesk.cells.length&&m.occ.get(at(e.x,e.y))===e,'unstaffed '+e.tradeRole);
        check(seen.has(at(x,y)),'unreachable customer '+e.tradeRole);
        check(Number.isFinite(InteractionRules.distance({fx:x,fy:y},e,m,null,2)),'blocked service '+e.tradeRole);
        harbour++;
      }
      if(b.measured.id===7){
        const bench=m.ents.find(e=>e.lessonBench&&e.venueId===id);
        check(bench&&directions.some(([u,v])=>seen.has(at(bench.x+u,bench.y+v))),'inaccessible harbour repair');
      }
      continue;
    }
    if(team.length)rooms++;
    for(const e of team){
      check(!e.tradeFront&&fittings.includes(e.shopDesk),'unfitted '+e.tradeRole);
      check(m.occ.get(at(e.x,e.y))===e&&m.venueRoofs.get(at(e.x,e.y))===b,'unseated '+e.tradeRole);
      const [x,y]=e.tradeCustomer;
      check(seen.has(at(x,y))&&m.shopCustomers.has(at(x,y)),'no route to '+e.tradeRole);
      const point={x:(x+e.x+1)/2-b.x,y:(y+e.y+1)/2-b.y,w:.01,h:.01};
      check(occupied(point,e.shopDesk),'misaligned '+e.tradeRole);
      check(Number.isFinite(InteractionRules.distance({fx:x,fy:y},e,m,null,2)),'out of reach '+e.tradeRole);
      counters++;
    }
    if(b.tradeTypes?.includes('smith')){
      for(const art of ['forge','anvil','quench','tools'])
        check(fittings.filter(f=>f.art===art).length===1,'missing or duplicate '+art);
    }
    if(b.venueBench){
      const {x,y}=b.venueBench;
      check(directions.some(([u,v])=>seen.has(at(x+u,y+v))),'inaccessible lesson bench');
    }
  }
  // Check both shoulders and the centre of every regional flight, including
  // the original inn, bookshop and civic cases even when a counter moves.
  for(const id of ['building-4-337-711','building-8-303-213','civic-3'])
    if(!m.venues.has(id))throw Error('Missing flight '+id);
  for(const v of m.venues.values())if(v.r>1&&!v.parent&&v.type!=='estate'){
    const [x,y]=v.street,dir=Math.sign(v.stair.y-y);
    for(const dx of [-.28,0,.28]){
      const u=x+dx,t=y+dir*.45;
      if(!movementClear(u,y,u,t)||!movementClear(u,t,u,y))throw Error(v.id+' furniture blocks stair approach');
    }
  }
  if(!rooms||!counters||!homes)throw Error('Missing regional floor plans');
  if(homesteads!==lots.size||outbuildings!==[...lots.values()].filter(s=>['farmer','shepherd'].includes(s.role)).length)
    throw Error('Missing rural rooms');
  // A path may reach a market and still leave the customer behind a wall,
  // or a sign in the middle of a bridge. Check the actual rendered anchors.
  const assertStreet=(ok,why)=>{if(!ok)throw Error('Town frontage '+why);};
  const pitches=new Set(m.tradeStalls.flatMap(s=>s.team.map(e=>at(e.x,e.y))));
  for(const {id,path,area} of m.worldRouteLedger.values()){
    for(const [x,y] of area)assertStreet(!pitches.has(at(x,y)),'counter on route '+id+' shoulder at '+[x,y]);
    for(let j=0;j<path.length;j++){
      const [x,y]=path[j],[u,v]=path[j-1]||path[j];
      assertStreet(!pitches.has(at(x,y))&&!pitches.has(at(u,y))&&!pitches.has(at(x,v)),
        'counter across route '+id+' at '+[x,y]);
    }
  }
  const ramps=new Set(m.raisedBridges.flatMap(b=>b.steps.map(([i])=>i)));
  for(const {ends,vertical} of new Set(m.bridgePassages.values())){
    for(const [n,i] of ends.entries()){
      const x=i%m.w,y=Math.floor(i/m.w),s=n?-1:1;
      assertStreet(!movementTile(x,y)&&walk(x,y,vertical?s:0,vertical?0:s),'blocked dry passage at '+[x,y]);
    }
  }
  for(const [x,y] of [[991,2098],[1007,2098],[984,2124],[1000,2124]]){
    const bay=m.bridgePassages.get(at(x,y));
    assertStreet(bay&&m.bridgePassages.get(at(x,y+1))===bay,'missing dry passage at '+[x,y]);
    assertStreet(!movementClear(x,y,x,y-1)&&movementClear(x,y,x+1,y),'deck leaks to bank at '+[x,y]);
  }
  const postClear=i=>!ramps.has(i)&&!m.bridgeWater.has(i)&&!m.regionalWaterUnder?.has(i)&&
    !m.venueRoofs.has(i)&&!m.doorApproaches.has(i)&&!m.stairApproaches.has(i)&&!m.shopCustomers.has(i);
  assertStreet(!postClear(at(984,2125)),'accepted Tallyport ramp as a sign site');
  const posts=m.ents.filter(e=>e.kind==='roadsign');
  for(const post of posts)assertStreet(postClear(at(post.x,post.y)),post.name+' on crossing at '+[post.x,post.y]);
  for(const post of posts)if(post.name!=='Warning sign')for(let y=post.y-1;y<=post.y+1;y++)
    for(let x=post.x-1;x<=post.x+1;x++)assertStreet(!m.doorApproaches.has(at(x,y)),post.name+' crowds doorway at '+[x,y]);
  const cottages=m.blds.filter(b=>b.blackwake&&b.slot==='cottage');
  assertStreet(cottages.length===4,'missing cove homes');
  for(const b of cottages){
    const id=b.plan.id;
    assertStreet(b?.enter&&b.plan.doors.length===1,id+' is closed');
    const d=b.plan.doors[0],x=b.x+d.outside.x,y=b.y+d.outside.y,i=at(x,y);
    assertStreet(m.blackwake.ward.has(i)&&m.doorApproaches.has(i)&&walk(x,y,0,-1)&&walk(x,y-1,0,1),id+' misses its lane');
    assertStreet(b.interiorDressing.pieces.some(p=>p.sleep)&&!b.serviceId,id+' lacks a private interior');
  }
  for(const {kind,x,y,building:b,door:d,id} of m.cartography.destinations)if(kind==='service'){
    assertStreet(x===b.x+d.outside.x&&y===b.y+d.outside.y&&!m.solid[at(x,y)]&&!m.venueRoofs.has(at(x,y)),id+' misses its door');
  }
  assertStreet(!m.ents.some(e=>e.kind==='farmbookseller')&&
    m.walkSigns.get('fieldBooks')===m.walkSigns.get('bookseller'),'obsolete book board or directions');
  for(let r=1;r<=8;r++){
    const local=m.ents.filter(e=>e.tradeTown===r);
    for(const name of ['Architect directions','Town signpost'])
      assertStreet(posts.some(e=>e.r===r&&e.name===name&&e.destinations.length),r+' missing '+name);
    for(const role of ['farm','nursery','stallkeeper','bookseller']){
      const e=local.find(e=>e.tradeRole===role);
      assertStreet(e?.tradeCustomer,r+' missing '+role);
      if(role==='stallkeeper')assertStreet(m.props.some(p=>p.kind==='stall'&&p.x===e.x&&p.y===e.y),r+' detached awning');
    }
  }
  const forge=m.blds.find(b=>b.measured?.id===7);
  assertStreet(forge?.measured.signWallOffset===3.06,'Harbour Workshop sign misses the cart door jamb');
  const cat=m.dockCat;
  assertStreet(cat?.quayWalk.length===4&&cat.quayWalk.every(([x,y])=>{
    const i=at(x,y);
    return !movementTile(x,y)&&!m.doorApproaches.has(i)&&!m.venueRoofs.has(i)&&
      m.t[i]!==4&&movementClear(x,y,x,y)&&Math.hypot(x-m.spots.dock[0],y-m.spots.dock[1])<8;
  }),'Dock Cat misses her open quay walk');
  for(const {team} of m.tradeStalls)for(const e of team){
    const [x,y]=e.tradeCustomer,i=at(x,y),why=e.r+' '+e.tradeRole+' at '+[e.x,e.y];
    assertStreet(e.streetCounter&&m.occ.get(at(e.x,e.y))===e&&movementTile(e.x,e.y),why+' walkable stand');
    if(e.r===1)assertStreet(m.walkSigns.get(e.tradeRole)?.join()===e.x+','+e.y,why+' obsolete directions');
    assertStreet(!movementTile(x,y)&&m.shopCustomers.has(i)&&!m.venueRoofs.has(i)&&!m.doorApproaches.has(i)&&
      movementClear(x,y,x,y)&&Number.isFinite(InteractionRules.distance({fx:x,fy:y},e,m,null,2)),why+' blocked customer');
    for(let j=1;j<=3;j++)assertStreet(!m.venueRoofs.has(at(e.x+j,e.y+j)),why+' hidden by roof');
  }
  for(const {kind,x,y} of m.props)if(kind.startsWith('dock_')&&kind!=='dock_7'){
    const solids=m.landmarkProximity.get(at(x,y))?.filter(p=>p.x===x&&p.y===y&&p.harbourCargoCollision);
    assertStreet(solids?.length&&!movementClear(x,y,x,y),kind+' walkable at '+[x,y]);
  }
  return {rooms,counters,homes,homesteads,outbuildings,harbour};
}
// Run last, after the real purchase and reload. Change floors through the
// same cold restore as a saved character, then sweep the approach to staff.
function regionalHallSurvey(){
  const {world:m,movementClear,movementTile,townSolids}=Scene.debug();
  const venues=[...m.venues.values()].filter(v=>v.r>1&&v.type!=='estate');
  let ground=0,upper=0,cellars=0,galleries=0;
  const rural={ground:[],upper:[],cellars:[]};
  const overlap=(f,g)=>f.x<g.x+g.w&&g.x<f.x+f.w&&f.y<g.y+g.h&&g.y<f.y+f.h;
  const steps=[[0,1],[1,0],[-1,0],[0,-1]];
  const walk=(x,y,u,v)=>Movement.advanceOnFoot({x,y,fx:x,fy:y},u,v,1,movementTile,undefined,movementClear)>.999;
  for(const b of m.blds){
    if(!b.enter||!b.plan||b.home||b.measured)continue;
    if(b.plan.id==='architect-1'){
      const actor=m.occ.get((b.y+1)*m.w+b.x+1);
      if(actor?.kind!=='architect'||!b.shopFittings?.includes(actor.shopDesk)||
         actor.tradeCustomer[0]!==b.x+1||actor.tradeCustomer[1]!==b.y+2||
         ![1,-1].every(dy=>walk(b.x+1,b.y+(dy===1?2:3),0,dy)))
        throw Error('Blocked harbour drafting counter');
    }
    if(!b.shopFittings?.length&&!b.interiorDressing?.pieces?.length)throw Error('Empty '+b.plan.id);
    if(b.slot==='dojo'){
      const props=m.townRoomProps.get(b);
      if(!b.shopFittings.some(p=>p.art==='practiceRack')||!b.shopFittings.some(p=>p.art==='shrine')||
         props.length!==1||props[0].kind!=='dj_gong'||b.furniture.filter(f=>f.p==='venue_training_mat').length!==2)
        throw Error('Equipment or training mat drift in '+b.plan.id);
    }
    if(b.ruralSite)rural.ground.push(b.ruralSite.id);
    else ground++;
  }
  for(const v of venues){
    const b=v.building,check=(ok,msg)=>{if(!ok)throw Error(v.id+' '+msg);};
    check(Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor}),'restore failed');
    const state=Scene.venueState(),a=v.room,room=a.blds[0],parts=room.shopFittings;
    const [x,y]=v.landing;
    check(state.id===v.id&&state.x===x-b.x&&state.y===y-b.y&&movementClear(x,y,x,y),'blocked landing');
    for(const dx of [-.28,0,.28]){
      const u=x+dx,t=y+Math.sign(v.stair.y-y)*.45;
      check(movementClear(u,y,u,t)&&movementClear(u,t,u,y),'furniture blocks return to stairs');
    }
    check(parts?.length,'no fitted room');
    const solids=townSolids(room,v).filter(f=>f.furnishing);
    const supported=f=>{
      if(f.w<=0||f.h<=0||a.galleryWell&&overlap(f,a.galleryWell))return false;
      for(let j=Math.floor(f.y);j<Math.ceil(f.y+f.h);j++)for(let i=Math.floor(f.x);i<Math.ceil(f.x+f.w);i++)
        if(i<0||i>=room.w||j<0||j>=room.h||!room.plan.roof[j*room.w+i])return false;
      return true;
    };
    for(const [index,f] of parts.entries()){
      check(supported(f)&&!parts.slice(index+1).some(g=>overlap(f,g)),'unsupported or overlapping '+f.art);
      check(solids.filter(s=>s.points[0][0]===f.x&&s.points[0][1]===f.y&&
        s.points[2][0]===f.x+f.w&&s.points[2][1]===f.y+f.h).length===1,'wrong collision bounds '+f.art);
      for(const e of a.ents)
        check(!overlap(f,{x:e.x-b.x+.5-Movement.radius,y:e.y-b.y+.5-Movement.radius,
          w:2*Movement.radius,h:2*Movement.radius}),'obstructed '+e.name);
    }
    if(a.galleryWell)check(!supported(a.galleryWell),'accepted furniture over open well');
    if(v.type==='dojo'){
      check(a.galleryWell&&['studyDesk','scrollShelf','shrine','cushion'].every(art=>parts.some(p=>p.art===art)),'incomplete gallery');
      check(a.ents.some(e=>e.dojoStudy),'missing scribe');
      galleries++;
    }
    if(v.type==='healer')check(parts.filter(p=>p.art==='linenBed').length===2&&parts.some(p=>p.art==='remedy'),'ward beds or supplies');
    if(v.type==='bank')check(parts.some(p=>p.art==='strongbox')&&parts.some(p=>p.art==='scrollShelf'),'missing vault or records');
    const at=(x,y)=>x<b.x||x>=b.x+a.w||y<b.y||y>=b.y+a.h?-1:(y-b.y)*a.w+x-b.x;
    // A tournament must still work when every seat is taken.
    const tournament=v.id==='casino-8';
    const reserved=tournament?new Set(room.furniture.filter(f=>f.p==='venue_seat')
      .map(f=>Math.floor(f.y)*a.w+Math.floor(f.x))):null;
    if(tournament){
      check(b.w>=28&&b.h>=15&&reserved.size===60&&room.furniture.filter(f=>f.p==='venue_poker').length===10,
        'tournament floor or seating changed');
      check(a.ents.filter(e=>e.kind==='capitalpoker').length===11,'missing registration or dealer');
    }
    const queue=[[x,y]],seen=new Set([at(x,y)]);
    for(const [u,t] of queue)for(const [dx,dy] of steps){
      const i=u+dx,j=t+dy,index=at(i,j);
      if(index<0||seen.has(index)||reserved?.has(index)||a.occ.has(index)||
        i===v.stair.x&&j===v.stair.y)continue;
      if(!walk(u,t,dx,dy)||!walk(i,j,-dx,-dy))continue;
      seen.add(index);
      queue.push([i,j]);
    }
    for(const e of a.ents)if(!e.venueSeated||tournament&&e.kind==='capitalpoker')
      check(steps.some(([dx,dy])=>seen.has(at(e.x+dx,e.y+dy))),'unreachable '+e.name);
    if(b.ruralSite)rural[v.floor<0?'cellars':'upper'].push(v.id);
    else if(v.floor<0)cellars++;
    else upper++;
  }
  for(const ids of Object.values(rural))ids.sort();
  return {ground,upper,cellars,galleries,rural};
}
module.exports={regionalShopSurvey,regionalHallSurvey};
