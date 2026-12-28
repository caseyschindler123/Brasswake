// Inside Scene. Fit supplementary territory only after roads and protected
// approaches are final. Never renumber surveyed hunt and farm territories.
function wildernessGround(m,x,y,r){
  const i=y*m.w+x;
  return x>=3&&y>=3&&x<m.w-3&&y<m.h-3&&(m.t[i]<=1||r===1&&m.t[i]===5)&&!m.keep[i]&&m.seen[i]&&
    !m.pilgrimageSiteCells?.has(i)&&!m.pilgrimageCells?.has(i)&&
    !m.stairApproaches?.has(i)&&!m.campSpawnCells?.has(i)&&!m.fixedCampCells?.has(i)&&
    !m.landmarkCells?.has(i)&&!m.rockTravelLandings?.has(i)&&!m.estates?.building.has(i)&&
    wildSurfaceGround(m,r,x,y);
}
// Derive one connected shoreline for a family, with at least one reachable
// bank. This also keeps a bird on its own pond when two ponds almost touch.
function shoreHabitat(m,t){
  const wet=new Set(),dry=new Set(),frontier=[];
  function water(x,y){
    const i=y*m.w+x;
    return x>2&&y>2&&x<m.w-3&&y<m.h-3&&m.reg[i]===t.r&&m.t[i]===4&&
      (m.b[i]===0)===(t.hab==='coast')&&m.pal[m.b[i]]?.liquid!=='lava'&&
      !m.doorApproaches.has(i)&&!m.bridgeWater?.has(i)&&!m.fixedCampCells?.has(i)&&
      Math.hypot(t.x-x,t.y-y)<=t.range;
  }
  const first=forageSearch([t.x,t.y],3,(x,y)=>water(x,y)&&D4.some(([dx,dy])=>
    wildernessGround(m,x+dx,y+dy,t.r)));
  if(!first)return null;
  wet.add(first[1]*m.w+first[0]);frontier.push(first);
  for(let n=0;n<frontier.length&&n<160;n++){
    const [x,y]=frontier[n];
    for(const [dx,dy] of D4){
      const u=x+dx,v=y+dy,i=v*m.w+u;
      if(!wet.has(i)&&water(u,v)){
        wet.add(i);frontier.push([u,v]);
      }else if(wildernessGround(m,u,v,t.r))dry.add(i);
    }
  }
  if(t.wetOnly)dry.clear();
  if(wet.size+dry.size<t.n)return null;
  return {wet,dry,center:first};
}
function residentAnimal(t){
  return !t.camp&&!t.lair&&!t.hab&&!t.name&&/^a\d+$/.test(t.tpl)&&WildernessSpecies.get(t.tpl);
}
function fitWilderness(m,atlas){
  const seed=host.wildernessSeed?.()??0;
  m.wilderness=WildernessPopulation.fit(m,{
    seed,legal:(x,y,r)=>wildernessGround(m,x,y,r),
    roster:(r,hab)=>WildernessSpecies.forRegion(r,hab,true),
    enemies:(r,hab)=>host.tpls(r).filter(id=>host.hunts(id)&&
      (host.habitat(id)===hab||hab==='snow'&&host.habitat(id)==='open'||hab==='open'&&host.habitat(id)==='road'))
  });
  fitWildernessSites(m,seed,{survey:true});
  WildernessPopulation.townEdges(m,seed,(x,y,r)=>wildernessGround(m,x,y,r));
  // Complete the original seeded survey before projecting it onto the new terrain.
  m.ecology=atlas;
  // Original residents must take part in the route survey. Withdraw only
  // the provisional actors and their retry slots before the first frame.
  // Their anchors can still host gathering, travel and job targets.
  const local=new Set(m.terr.filter(residentAnimal));
  m.ents=m.ents.filter(e=>{
    if(e.kind!=='mon'||!local.has(e.terr))return true;
    const i=e.y*m.w+e.x;
    if(m.occ.get(i)===e)m.occ.delete(i);
    return false;
  });
  if(m.respawn)m.respawn=m.respawn.filter(o=>o.node||!local.has(o.terr));
  const residents=Array.from(local,t=>{
    const p=WildernessSpecies.get(t.tpl);
    return {...t,resident:true,wilderness:true,type:'animal',hab:WildernessPopulation.habitat(m,t.x,t.y),
      activity:p.activity,mode:WildernessPopulation.behavior(p),range:t.rad+2,aquatic:p.pose==='water',
      schedule:seed+':local:'+t.r+':'+t.x+':'+t.y};
  });
  m.roaming=m.wilderness.concat(residents);
  WildernessPopulation.resettle(m,WildernessSpecies,(x,y,r)=>wildernessGround(m,x,y,r),t=>shoreHabitat(m,t),TOWN,WorldWeather);
  m.wildernessGroups=new Map();
  for(const t of m.roaming){
    if(t.type==='forage')continue;
    if(t.aquatic){
      t.shore=shoreHabitat(m,t);
      if(!t.shore)continue;
    }
    if(t.type==='animal')t.resting=!wildGroupActive(t,host.calendar?.(),atlas);
    for(let slot=0;slot<t.n;slot++){
      const life=wildLife(t,slot);
      if(life.delay||!spawnMon(m,t,slot,life))
        (m.respawn||=[]).push({t:life.delay||10,node:false,terr:t,slot});
    }
  }
}
function wildGroupActive(t,calendar,atlas){
  const sight=host.wildAttempt?.(WildernessSpecies.canonical(t.tpl));
  const [x,y]=t.lifeOrigin||[t.x,t.y];
  if(sight?.attempt&&sight.wildKey?.startsWith(['wild',t.lifeRegion??t.r,x,y,'',t.tpl,0,''].join(':')))return true;
  if(t.wildSite&&!wildSiteActive(t,calendar))return false;
  if(calendar&&(!WildlifeSeasons.activity(t.tpl,{calendar,region:t.r}).eligible||
     WildlifeSeasons.regionFor(t.tpl,t.r,{calendar})!==t.r))return false;
  return WildernessPopulation.active(t,calendar,host.weather?.(t.r,t.x,t.y,atlas));
}
// Rest is not death. Only withdraw an entire unobserved group. Preserve its
// individual life keys and any existing delayed respawns for missing members.
function updateWildActivity(m,dt){
  m.activityCheck=(m.activityCheck||0)-dt;
  if(m.activityCheck>0)return;
  m.activityCheck=8;
  const calendar=host.calendar?.();
  const far=e=>Math.hypot(P.fx-e.x,P.fy-e.y)>Math.max(32,Math.hypot(vw,vh)/T+8);
  const withdrawn=new Set();
  for(const t of m.roaming||m.wilderness||[]){
    if(t.type!=='animal'||t.aquatic&&!t.shore)continue;
    const active=wildGroupActive(t,calendar);
    if(active){t.resting=false;continue;}
    if(t.resting||!far(t))continue;
    const members=[...(m.wildernessGroups.get(t)?.members.values()||[])].filter(e=>!e.dead&&e.dying==null);
    if(members.some(e=>!far(e)||e.busy||e.pinned||e.engaged||e.chase>0||e.returning||
      host.combatSelected?.(e)||['chase','return','attack'].includes(e.combat?.phase)))continue;
    t.resting=true;
    for(const e of members){
      const k=e.y*m.w+e.x;
      if(m.occ.get(k)===e)m.occ.delete(k);
      withdrawn.add(e);
      (m.respawn||=[]).push({t:15,node:false,terr:t,slot:e.slot});
    }
    m.wildernessGroups.delete(t);
  }
  if(withdrawn.size)m.ents=m.ents.filter(e=>!withdrawn.has(e));
}
function wildernessSpawn(m,t,slot,life){
  if(t.resting)return;
  const roll=WildernessPopulation.random(life.lifeKey+':'+life.generation);
  const saved=Object.values(host.farmPatches?.()||{});
  // Visit the whole patch once. A single valid bank must stay reachable.
  const start=Math.floor(roll()*121);
  for(let n=0;n<121;n++){
    const candidate=(start+37*n)%121;
    const x=t.x+candidate%11-5,y=t.y+Math.floor(candidate/11)-5;
    const cell=y*m.w+x;
    const wet=t.shore?.wet.has(cell);
    if(t.shore&&!wet&&!t.shore.dry.has(cell))continue;
    if(wet&&Hydrology.iceAt(m,x,y)!=='open')continue;
    if((!wet&&!wildernessGround(m,x,y,t.r))||m.occ.has(cell)||
       saved.some(p=>p.pos?.[0]===x&&p.pos[1]===y))continue;
    if(P&&map===m&&Math.abs(P.fx-x)*T<vw/2+2*T&&Math.abs(P.fy-y)*T<vh/2+2*T)continue;
    if(!wet&&t.type==='animal'&&WildernessPopulation.habitat(m,x,y)!==t.hab)continue;
    if(t.type==='monster'&&D4.some(([dx,dy])=>m.keep[(y+dy)*m.w+x+dx]))continue;
    return [x,y];
  }
}
function attachWildMember(m,t,e){
  if(!t.wilderness||!t.mode)return;
  if(!m.wildernessGroups.has(t))m.wildernessGroups.set(t,{members:new Map(),next:0});
  const group=m.wildernessGroups.get(t);
  group.members.set(e.slot,e);
  e.young=t.young&&e.slot>=Math.floor(t.n*.7);
  const roll=WildernessPopulation.random(e.lifeKey+':size:'+e.lifeGeneration);
  e.wildSize=e.young ? .58+roll()*.07:.95+roll()*.1;
  e.range=t.range;
}
function wildernessStepClear(e,dx,dy){
  const shore=e.terr.shore;
  if(!shore)return npcStepClear(e,dx,dy);
  const x=e.x+dx,y=e.y+dy,k=y*map.w+x;
  return !heroOverlaps(x,y)&&!map.occ.has(k)&&!map.estates?.building.has(k)&&
    (shore.wet.has(k)?Hydrology.iceAt(map,x,y)==='open':shore.dry.has(k)&&wildernessGround(map,x,y,e.r));
}
// A preview tags the actor for the menu. It does not reserve the animal.
function hasWildOffer(e){
  if(!e.wildSpecies)return false;
  const sight=host.wildAttempt?.(e.wildSpecies);
  return !!sight?.attempt&&sight.wildKey===e.lifeKey&&sight.wildGeneration===e.lifeGeneration;
}
function herdIntent(e){
  const t=e.terr,group=map.wildernessGroups.get(t);
  if(!group)return;
  if(group.next<=map.wildernessClock){
    const dt=Math.min(.5,Math.max(.2,map.wildernessClock-(group.next-.25)));
    group.next=map.wildernessClock+.25;
    const members=[...group.members.values()].filter(a=>!a.dead&&a.dying==null);
    let threat=!host.hidden?.()&&members.some(a=>Math.hypot(a.fx-P.fx,a.fy-P.fy)<8&&sight(a))?P:null;
    if(!threat&&(t.mode==='pack'||t.mode==='ambush')){
      // Observe and stalk nearby prey without resolving combat, loot or kills.
      threat=map.ents.find(a=>a.terr?.type==='animal'&&a.terr!==t&&a.terr.mode!=='pack'&&
        a.terr.mode!=='ambush'&&!a.dead&&!a.hidden&&!a.busy&&!a.engaged&&!hasWildOffer(a)&&
        a.dying==null&&Math.hypot(a.x-e.x,a.y-e.y)<8&&clearSight(a.fx,a.fy,e.fx,e.fy));
    }else if(!threat)threat=map.ents.find(a=>a.kind==='mon'&&a.terr!==t&&!a.dead&&!a.hidden&&
      (a.agg||a.terr?.mode==='pack'||a.terr?.mode==='ambush')&&
      a.dying==null&&Math.abs(a.x-e.x)<16&&Math.abs(a.y-e.y)<16&&
      members.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<7&&clearSight(a.fx,a.fy,b.fx,b.fy)));
    const result=WildernessGroups.step(group.state,{
      members,dt,threat,mode:t.mode,home:t.shore?.center||[t.x,t.y],range:t.range,seed:t.x+':'+t.y,
      preferred:t.shore?(x,y)=>t.shore.wet.has(y*map.w+x):undefined,
      allowed:(x,y)=>t.shore?(t.shore.wet.has(y*map.w+x)?Hydrology.iceAt(map,x,y)==='open':
        t.shore.dry.has(y*map.w+x)&&wildernessGround(map,x,y,t.r)):wildernessGround(map,x,y,t.r)&&
        (!['coast','water','rock','desert'].includes(t.hab)||WildernessPopulation.habitat(map,x,y)===t.hab),
      clear:wildernessStepClear
    });
    group.state=result.state;
    group.moves=result.moves;
  }
  const intent=group.moves.get(e.slot);
  if(!intent)return;
  group.moves.delete(e.slot);
  e.run=intent.run;
  e.wildAction=intent.action;
  if(intent.face)faceActor(e,...intent.face);
  if(!intent.step||!wildernessStepClear(e,...intent.step))return;
  const [dx,dy]=intent.step;
  faceActor(e,dx,dy);
  sit(map,e,e.x+dx,e.y+dy);
  e.tx=e.x;e.ty=e.y;
}
function wildernessObservation(e){
  if(e.kind!=='mon'||e.dead||!e.terr||e.terr.lair||e.terr.lead||e.dying!=null)return null;
  const id=WildernessSpecies.canonical(e.inst.tpl);
  const t=e.terr;
  const p=WildernessSpecies.get(id);
  if(!p?.ready||!(p.surface||p.site&&t.wildSite))return null;
  const [x,y]=t.lifeOrigin||[t.x,t.y];
  const source=FieldJournal.wildSource(id,'r'+(t.lifeRegion??t.r)+'-'+x+'-'+y);
  if(!source)return null;
  // An individual respawn must not count the surviving herd again.
  const generation=t.n===1?e.lifeGeneration||0:
    Math.min(...Array.from({length:t.n},(_,slot)=>wildLife(t,slot).generation));
  return {id,source,generation,activity:e.wildAction,habitat:t.hab};
}
