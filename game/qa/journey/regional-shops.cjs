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
  if(!rooms||!counters||!homes)throw Error('Missing regional floor plans');
  if(homesteads!==lots.size||outbuildings!==[...lots.values()].filter(s=>['farmer','shepherd'].includes(s.role)).length)
    throw Error('Missing rural rooms');
  return {rooms,counters,homes,homesteads,outbuildings,harbour};
}
module.exports={regionalShopSurvey};
