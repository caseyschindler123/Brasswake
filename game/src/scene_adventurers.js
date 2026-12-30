  /* Scene adapters for the saved regional roster. Only nearby travelers get actors. */
  const TRAVEL_RADIUS = 20;
  const TRAVEL_BATCH_SECONDS=.075,REMOTE_ROUTES_PER_FRAME=2;
  const TRAVEL_LIMIT=25000,TRAVEL_SLICE=512,TRAVEL_BURST=2048,TRAVEL_HISTORY=3;
  let adventurerView = null;
  const expeditionMaps = new Map();
  const walkDistance = (a,b) => Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
  const pointOf = e => [e.x,e.y];
  const sceneNumber = m => m === world ? 0 : m.dungeonFloor && !m.tutorial ? Adventurers.scene(m.r,m.f) : -1;

  function adventurerPoint(m, at, radius, avoid) {
    if (!at) return null;
    at=at.map(Math.round);
    for (let d=0;d<=radius;d++) for(let dy=-d;dy<=d;dy++){
      const dx=d-Math.abs(dy);
      for(const x of dx?[at[0]-dx,at[0]+dx]:[at[0]]){
        const y=at[1]+dy;
        if(x<1||y<1||x>=m.w-1||y>=m.h-1||m.solid[y*m.w+x]||avoid?.(x,y))continue;
        return [x,y];
      }
    }
    return null;
  }

  function adventurerRegions() {
    if(world.adventurerRegions)return world.adventurerRegions;
    const chart=world.cartography;
    return world.adventurerRegions=Array.from({length:9},(_,r)=>{
      if(!r)return null;
      const square=chart.named.get('town'+r)?.at;
      const service=(kind,role)=>{
        const e=world.ents.find(e=>e.r===r&&(role?e.tradeRole===role:e.kind===kind));
        const at=adventurerPoint(world,e&&pointOf(e),3,(x,y)=>
          !chartRouteOpen(world,x,y)||world.doorApproaches?.has(y*world.w+x));
        return at&&{at,e};
      };
      const camps=world.terr.filter(t=>t.r===r&&t.name&&!t.starterGulls&&!t.lair&&!t.stray&&t.hab&&t.n>0);
      camps.sort((a,b)=>walkDistance(pointOf(a),square)-walkDistance(pointOf(b),square));
      const fields=camps.slice(0,16).flatMap(camp=>{
        const at=adventurerPoint(world,pointOf(camp),8,(x,y)=>!chartRouteOpen(world,x,y));
        return at?[{camp,at}]:[];
      });
      const neighboring=Geography.roadLinks.filter(pair=>pair.includes(r)).map(pair=>pair.find(n=>n!==r));
      const ferry=world.ferries.filter(f=>f.from.r===r||f.to.r===r).map(f=>f.from.r===r?f.to.r:f.from.r);
      return {square,stall:service('stallkeep'),bank:service('banker'),inn:service('tavern'),
        armor:service(null,'armorer'),
        bench:world.props?.find(p=>p.r===r&&p.kind==='f1_bench'&&p.measuredBox),
        entry:chart.named.get('stairs'+r)?.at, fields, neighbors:[...new Set([...neighboring,...ferry])],
        points:chart.destinations.filter(d=>d.r===r&&d.kind==='poi'&&d.at&&walkDistance(d.at,square)>10)};
    });
  }

  function adventurerDungeon(id) {
    if(expeditionMaps.has(id))return expeditionMaps.get(id);
    const r=1+Math.floor((id-1)/4), f=Adventurers.depth(id), layout=Dungeons.build(r,f);
    const {w,h}=layout, solid=Uint8Array.from(layout.tiles,t=>+(t!==Dungeons.FLOOR&&t!==Dungeons.BRIDGE));
    for(const e of layout.entities){
      if(e.kind==='dgate'||e.kind==='dsecret')for(const [x,y] of e.cells||[])solid[y*w+x]=1;
      if(['dtravel','keeper','dcache','ltable','chest'].includes(e.kind))solid[e.y*w+e.x]=1;
    }
    const planning={w,h,r,f,solid,layout};
    // Use the same painted fixture footprints when planning offscreen as when
    // taking a live step. A dry tile alone can still pass through a solid base.
    for(const {x,y} of layout.fixtures){
      if(!DungeonDiagonal.fixtureClear(layout,x,y,x,y))solid[y*w+x]=1;
    }
    planning.navigate=Navigation.create(w,h,(x,y)=>!solid[y*w+x],
      (x,y,nx,ny)=>DungeonDiagonal.fixtureClear(layout,x,y,nx,ny));
    planning.portals=layout.entities.filter(e=>e.kind==='dtravel');
    const entry=layout.entry;
    planning.targets=layout.entities.filter(e=>e.kind==='dmon'&&!e.tutorial&&!e.lieutenant&&!e.deepBoss)
      .map(e=>({e,profile:Dungeons.combatProfile(e),dist:walkDistance(pointOf(e),entry),approaches:[]}))
      .filter(({profile})=>!profile.special&&profile.hostile).sort((a,b)=>a.dist-b.dist);
    planning.districts=new Map();
    for(const {e} of planning.targets){
      planning.districts.set(e.huntDistrict,(planning.districts.get(e.huntDistrict)||0)+1);
    }
    expeditionMaps.set(id,planning);
    return planning;
  }

  // Only the static part is cached. A saved trip always rebuilds the same
  // legs even if another hunter has moved in since the trip began.
  function huntingSites(a,look,style,id) {
    const d=adventurerDungeon(id), side=Math.floor(Adventurers.roll(a,91+id)*4);
    const eligible=d.targets.filter(({e,profile})=>adventurerRisk(look,e,profile));
    const index=Math.floor(Adventurers.roll(a,17)*eligible.length);
    const sites=[],districts=new Set();
    for(let i=0;i<eligible.length&&sites.length<style.sites;i++){
      const {e,approaches}=eligible[(i+index)%eligible.length];
      if(districts.has(e.huntDistrict))continue;
      if(approaches[side]===undefined){
        const [dx,dy]=D4[side];
        const at=adventurerPoint(d,[e.x+dx,e.y+dy],1,(x,y)=>x===e.x&&y===e.y)||
          adventurerPoint(d,pointOf(e),2,(x,y)=>x===e.x&&y===e.y);
        approaches[side]=at&&d.navigate.route(d.layout.entry,at)?at:null;
      }
      if(!approaches[side])continue;
      districts.add(e.huntDistrict);
      sites.push({at:approaches[side],target:e});
    }
    return sites;
  }

  function fieldTarget(camp){
    return {r:camp.r,species:camp.species,inst:{tpl:camp.tpl,wilderness:camp.type==='animal'},terr:camp};
  }

  function adventurerItinerary(a, look, style, background=null) {
    // Building a new floor is expensive. Distant travelers may defer a trip
    // until their next visit in the roster batch. Visible ones never wait.
    const ready=id=>{
      if(!background||expeditionMaps.has(id))return true;
      if(background.plannedAt===background.roster.clock)return false;
      background.plannedAt=background.roster.clock;
      return true;
    };
    const towns=adventurerRegions(), home=towns[look.region], trip=Adventurers.outing(a,home.neighbors);
    let {destination:r,kind,floor}=trip, town=towns[r], sites=[];
    const pick=(list,salt)=>list[Math.floor(Adventurers.roll(a,salt)*list.length)];
    const route=[];
    const base=look.homeSite==='blackwake' && world.blackwakeTraveler ?
      {...world.blackwakeTraveler,square:world.blackwakeTraveler.home} : home;
    const stop=(scene,at,action,data={})=>{if(at)route.push({scene,at,action,intent:trip.intent,...data});};
    if(kind==='home'){
      const activity=trip.homeActivity;
      const site={tavern:base.inn,home:{at:base.square},shop:base.stall,fish:{at:base.dock},
        social:{at:base.square},equip:base.armor||base.stall}[activity];
      stop(0,site?.at||base.square,'linger',{service:site?.e,activity});
      if(activity==='shop'||activity==='equip')stop(0,base.bank?.at,'bank',{service:base.bank?.e});
      stop(0,base.square,'rest');
      return route;
    }
    if(kind==='road'){
      const waypoints=town.points.filter(point=>point.at&&walkDistance(point.at,town.square)>14);
      const landmark=pick(waypoints,673);
      const roadside=landmark&&adventurerPoint(world,landmark.at,4,(x,y)=>!chartRouteOpen(world,x,y)||
        world.doorApproaches?.has(y*world.w+x));
      stop(0,roadside || town.fields[0]?.at,'linger');
      stop(0,base.square,'rest');
      return route;
    }
    const scouting=trip.intent==='huntPeople'||trip.intent==='theft';
    const fieldSites=area=>{
      const fields=(area.fields||[]).filter(({camp})=>adventurerRisk(look,fieldTarget(camp))).slice(0,style.sites);
      const first=pick(fields,31);
      return first?[first,...fields.filter(field=>field!==first)].map(({at,camp})=>({at,target:camp})):[];
    };
    if(kind==='field'&&!scouting){
      sites=fieldSites(town);
      if(!sites.length&&look.role==='adventurer'){
        for(let region=r-1;region>0&&!sites.length;region--)sites=fieldSites(towns[region]);
        if(!sites.length){kind='dungeon';floor=look.tier;}
      }
    }
    if(kind==='dungeon'&&!scouting){
      // Check the actual encounters before leaving home. In a region too
      // difficult even at the entrance a beginner can take a training trip.
      const training=look.tier===0?1:look.tier===1?4:look.tier===2?5:r;
      const regions=look.role==='adventurer'?[...new Set([r,Math.max(training,r-1),training])]:[r];
      search:for(const region of regions){
        if(region!==r&&Adventurers.roll(a,107)<.65){
          sites=fieldSites(towns[region]);
          if(sites.length){kind='field';break;}
        }
        const depths=new Set([floor,look.tier,Math.max(0,look.tier-1),0]);
        for(const depth of depths){
          if(!ready(Adventurers.scene(region,depth)))return null;
          sites=huntingSites(a,look,style,Adventurers.scene(region,depth));
          if(!sites.length)continue;
          r=region;
          town=towns[r];
          floor=depth;
          break search;
        }
      }
      if(!sites.length)kind='explore';
    }
    // Keep the approach leg on older saves without sending hunters through
    // the market on their way out. Blackwake traders leave by their own berth.
    const approach=kind==='dungeon'?town.entry:kind==='field'?sites[0]?.at:null;
    stop(0,approach||(look.homeSite==='blackwake'?base.square:town.square),'pass');
    if(kind==='dungeon'&&town.entry){
      stop(0,town.entry,'enter',{next:Adventurers.scene(r,0)});
      for(let f=0;f<=floor;f++){
        if(!ready(Adventurers.scene(r,f)))return null;
        const id=Adventurers.scene(r,f), d=adventurerDungeon(id);
        if(f===floor){
          if(scouting){
            const site=pick(d.targets.filter(({dist})=>dist>7),233);
            const destination=site&&adventurerPoint(d,pointOf(site.e),3,(x,y)=>x===site.e.x&&y===site.e.y);
            stop(id,destination||d.layout.entry,'linger');
            const second=pick(d.targets.filter(({dist,e})=>dist>8&&e!==site?.e),739);
            if(second){
              const next=adventurerPoint(d,pointOf(second.e),3,(x,y)=>x===second.e.x&&y===second.e.y);
              if(next&&d.navigate.route(destination||d.layout.entry,next))stop(id,next,'linger');
            }
            continue;
          }
          stop(id,sites[0].at,'hunt',{target:sites[0].target,sites});
        }else{
          const portal=d.portals.find(e=>e.to===f+1);
          if(portal)stop(id,adventurerPortalPoint(d,portal),'stairs',{portal,next:id+1});
        }
      }
      for(let f=floor;f>=0;f--){
        const id=Adventurers.scene(r,f), d=adventurerDungeon(id);
        const portal=d.portals.find(e=>e.to===f-1);
        if(portal)stop(id,adventurerPortalPoint(d,portal),'stairs',{portal,next:f===0?0:id-1,outside:town.entry});
      }
    }else if(kind==='field'){
      if(sites.length)stop(0,sites[0].at,'hunt',{target:sites[0].target,sites});
      else if(scouting)stop(0,pick(town.fields,31)?.at,'linger');
      else stop(0,pick(town.points,42)?.at||town.fields[0]?.at,'look');
    }else if(kind==='explore'){
      const first=pick(town.fields.slice(0,5),133), second=pick(town.points,39);
      stop(0,first?.at,'look');
      stop(0,second?.at,'look');
    }else{
      stop(0,town.inn?.at,'look',{service:town.inn?.e,activity:'tavern'});
      stop(0,town.stall?.at,'look',{service:town.stall?.e,activity:'shop'});
    }
    stop(0,base.stall?.at,'sell',{service:base.stall?.e});
    stop(0,base.bank?.at,'bank',{service:base.bank?.e});
    stop(0,base.square,'rest');
    return route;
  }

  function adventurerPortalPoint(d,e){
    return adventurerPoint(d,e.flight?.landing||[e.x,e.y+1],3) || d.layout.entry;
  }

  function adventurerRisk(look,e,p=Dungeons.combatProfile(e)){
    if(p.special||!p.hostile||e.tutorial||e.inst?.lair)return false;
    const gap=Adventurers.huntRank(p)-look.skill;
    return gap>=-30&&gap<=({fearless:8,brave:7,pragmatic:5,cautious:3,cowardly:2}[look.disposition]??5);
  }

  function travelerEvent(roster,a,kind, visible) {
    a.event={kind,time:roster.clock};
    if(visible)host.wildSettled?.();
  }

  function travelerActivity(e,txt) {
    floats.push({e,txt,col:'#f1ce86',born:performance.now(),t:0,dx:0});
  }

  // Departure windows apply only at home. Dusk never interrupts an active
  // expedition, changes its chosen route, or advances any encounter clock.
  function travelerOut(view,a,look){
    if(a.layLow>view.roster.clock)return false;
    if(!view.time)return true;
    const {minuteOfDay:m,sunrise,sunset,absoluteDay}=view.time;
    const offset=(a.id*41+absoluteDay*13+a.seed)%120;
    if(look.homeSite==='blackwake'){
      return a.id%4===0||m>=sunset-50+offset||m<sunrise-45+offset;
    }
    if(look.role==='thief'){
      return a.id<136?m>=sunrise+offset&&m<sunset+offset:m>=700+offset||m<120+offset;
    }
    // A regular shift follows the individual, not the trip. Only the small
    // daily variation changes when they sleep or finish another expedition.
    const slot=a.id%16, habit={id:a.id,seed:a.seed,life:a.life,trip:0};
    const drift=Math.floor(Adventurers.roll(habit,880+absoluteDay)*41)-20;
    const start=Math.floor(Adventurers.roll(habit,875)*60)+drift;
    if(slot===7||slot===15)return m>=sunset-155+(slot-7)*18+start||m<sunrise-55+start;
    const depart=sunrise+(slot===0?-240:slot===1?-175:-118+((slot*5)%14)*19)+start;
    const retire=sunset-160+Math.floor(Adventurers.roll(habit,876)*240)+drift+(look.tier>=2?65:0);
    return m>=depart&&m<retire;
  }

  // Give each public traveler a separate starting and resting place. Guards
  // and travelers have no solid footprint, so route clearance alone would
  // let several of them start on a single tile.
  function travelerHomePoint(a,look,square){
    if(!world.travelerHomes){
      const streets=new Map();
      for(const e of world.ents)if(e.npcLook&&!e.adventurer&&e.r){
        if(!streets.has(e.r))streets.set(e.r,[]);
        streets.get(e.r).push(e.watchPost||pointOf(e));
      }
      world.travelerHomes={streets,spots:new Map()};
    }
    const {streets,spots}=world.travelerHomes;
    if(spots.has(a.id))return spots.get(a.id);
    if(!streets.has(look.region))streets.set(look.region,[]);
    const occupied=streets.get(look.region);
    const angle=a.id*2.399963, radius=7+(a.id*7)%12;
    const home=[square[0]+Math.cos(angle)*radius,square[1]+Math.sin(angle)*radius];
    const find=(gap,edge=false)=>adventurerPoint(world,home,10,(x,y)=>{
      const i=y*world.w+x;
      if(world.townPublic?.[i]!==look.region||world.doorApproaches?.has(i)||
          world.stairApproaches?.has(i)||world.venueGroundLandings?.has(i)||world.shopCustomers?.has(i)||world.occ?.has(i)||
          !chartRouteOpen(world,x,y))return true;
      if(edge&&![i-1,i+1,i-world.w,i+world.w].some(k=>world.solid[k]||world.venueRoofs?.has(k)))return true;
      return occupied.some(([u,v])=>Math.abs(u-x)+Math.abs(v-y)<gap||
        gap>2&&Math.abs(u+v-x-y)<2&&Math.abs(u-v-x+y)<5);
    });
    const at=find(4,true)||find(4)||find(2)||find(1)||square;
    occupied.push(at);
    spots.set(a.id,at);
    return at;
  }

  function restAfterTimeSkip(view){
    const target=host.humanContract?.()?.target;
    const law=host.humanLaw?.();
    for(const a of view.roster.people){
      if(!a.hp||a.lodged||!a.at||a.leg||a.scene||a.returning||a.hunt||a.voyage||a.landing||a.pursuit)continue;
      const rt=view.runtime.get(a.id),e=view.actors.get(a.id);
      if(!rt?.homeAt||walkDistance(a.at,rt.homeAt)>2||travelerOut(view,a,rt.look)||
        rt.engagement||rt.evading||e?.busy||e?.chase||e?.quarry||e?.toCollect||
        e&&(e===selectedNpc||host.combatSelected?.(e)))continue;
      const id='n:'+a.id;
      if(target?.id===id||law?.incidents?.some(i=>i.until>law.clock&&(i.attacker.id===id||i.victim.id===id)))continue;
      if(restingTravelers.get(a)?.visit==='poker')endPokerVisit(a);
      restingTravelers.delete(a);
      if(e)travelerRemove(view,view.map,a,e);
      a.lodged=true;
    }
  }

  // Town pauses use the existing wait and leg. A visit replaces a stop's
  // destination without inserting a new leg into a saved expedition.
  const visitSeconds={sell:[20,40],bank:[8,18],shop:[30,60],equip:[30,90],
    tavern:[120,300],social:[30,90],bench:[60,180],fish:[90,195],forage:[20,48],poker:[150,300]};
  const townBreaks=['tavern','equip','social','bench','shop','home'];
  const restingTravelers=new WeakMap();
  function visitDuration(a,activity){
    const [lo,hi]=visitSeconds[activity];
    return lo+(hi-lo)*Adventurers.roll(a,527+a.leg);
  }
  // Use the same set of interests on later trips, with an occasional change
  // of plans. No extra legs or saved map coordinates for a hobby.
  function travelerBreak(a,r){
    const slot=a.id%16;
    if(!a.trip||Adventurers.roll(a,883)<.64){
      if([3,5,11].includes(slot))return 'fish';
      if([2,6,8,14].includes(slot))return 'forage';
      if([4,9,10,12,15].includes(slot)&&typeof PokerRoom!=='undefined'&&PokerRoom.canVisit(a,r))return 'poker';
    }
    return townBreaks[(a.id+a.trip)%townBreaks.length];
  }
  function outdoorVisit(a,town,r,activity,open){
    const fishing=activity==='fish';
    // Index places on demand. Keep plant references only for this map and
    // recheck availability. Never acquire a fishing ground or harvest a crop.
    if(!town.outings){
      const fish=[],plants=[],reserved=new Set();
      for(const e of world.ents){
        if(e.r!==r)continue;
        if(e.fid&&e.castAt){
          fish.push(e);
          reserved.add(e.castAt[1]*world.w+e.castAt[0]);
        }else if(e.kind==='farmplant'&&!e.caveId&&!e.teachingGarden&&walkDistance(pointOf(e),town.square)<=110)plants.push(e);
      }
      plants.sort((a,b)=>walkDistance(pointOf(a),town.square)-walkDistance(pointOf(b),town.square));
      fish.sort((a,b)=>Number(b.fid==='f1-pier')-Number(a.fid==='f1-pier')||
        walkDistance(a.castAt,town.square)-walkDistance(b.castAt,town.square));
      town.outings={fish,plants:plants.slice(0,12),reserved};
    }
    const {fish,plants,reserved}=town.outings,sites=fishing?fish:plants;
    const start=fishing?0:Math.floor(Adventurers.roll(a,887)*Math.min(5,sites.length));
    for(let j=0;j<sites.length;j++){
      const site=sites[(start+j)%sites.length];
      if(!fishing&&(site.hidden||site.dead||site.depleted))continue;
      const [u,v]=fishing?site.castAt:pointOf(site),options=[];
      for(let y=v-2;y<=v+2;y++)for(let x=u-2;x<=u+2;x++){
        const i=y*world.w+x,d=Math.abs(x-u)+Math.abs(y-v);
        if(!d||d>(fishing?2:1)||reserved.has(i)||world.venueRoofs?.has(i)||!open(x,y))continue;
        if(fishing){
          if(world.t[i]!==6&&!world.regionalDecks?.has(i))continue;
          if(!BoatRoutes.castWater(world,site.x,site.y)||!BoatRoutes.shoreCastClear(world,x,y,site.x,site.y))continue;
        }
        options.push([x,y]);
      }
      if(options.length)return {at:options[Math.floor(Adventurers.roll(a,888)*options.length)],host:site};
    }
  }
  function planTownVisit(view,a,rt,stop){
    if(stop.planned||stop.scene||rt.look.role!=='adventurer'||rt.look.homeSite==='blackwake')return;
    stop.planned=true;
    const town=adventurerRegions()[rt.look.region];
    let activity=stop.activity||stop.action;
    if(stop.action==='rest'){
      if(a.hp<=rt.look.hp*.30||!rt.route.some(s=>s.action==='sell')||!travelerOut(view,a,rt.look))return;
      activity=travelerBreak(a,rt.look.region);
    }
    if(activity==='home'&&stop.action==='linger')activity='bench';
    if(!visitSeconds[activity])return;
    const occupied=new Set();
    for(const guard of world.townWatch?.values()||[]){
      if(guard.r!==rt.look.region)continue;
      occupied.add(guard.y*world.w+guard.x);
      for(const [x,y] of guard.watchBeat||[])occupied.add(y*world.w+x);
    }
    for(const other of view.roster.people){
      if(other===a||other.scene||!other.at||other.lodged||!other.hp)continue;
      const next=view.runtime.get(other.id)?.route?.[other.leg];
      occupied.add(other.at[1]*world.w+other.at[0]);
      if(next?.visit)occupied.add(next.at[1]*world.w+next.at[0]);
    }
    const open=(x,y)=>{
      const i=y*world.w+x;
      return !occupied.has(i)&&!world.occ.has(i)&&!world.doorApproaches?.has(i)&&
        !world.stairApproaches?.has(i)&&!world.venueGroundLandings?.has(i)&&!world.shopCustomers?.has(i)&&
        !world.solid[i]&&chartRouteOpen(world,x,y)&&npcWanderDestination(world,x,y);
    };
    if(activity==='fish'||activity==='forage'){
      const site=outdoorVisit(a,town,rt.look.region,activity,open);
      if(site){
        Object.assign(stop,{originalAt:stop.at,visit:activity,...site});
        return;
      }
      activity='social';
    }
    const bench=activity==='bench'&&town.bench;
    const service=stop.service||({tavern:town.inn,equip:town.armor,shop:town.stall})[activity]?.e||
      (activity==='poker'&&world.pokerChairs?.find(e=>e.r===rt.look.region&&e.pokerTable===0));
    if(!bench&&!service&&activity!=='social')return;
    const options=[];
    if(bench){
      // Approach the south side. The bench itself stays solid.
      for(let x=bench.x;x<bench.x+bench.measuredBox[2];x++)
        if(open(x,bench.y+1))options.push([x,bench.y+1]);
    }else{
      const [u,v]=service?pointOf(service):town.square;
      const roof=world.venueRoofs?.get(v*world.w+u);
      for(let y=v-3;y<=v+3;y++)for(let x=u-3;x<=u+3;x++){
        const d=Math.abs(x-u)+Math.abs(y-v),i=y*world.w+x;
        if(d<2||d>3||world.venueRoofs?.get(i)!==roof||(!roof&&world.townPublic?.[i]!==rt.look.region))continue;
        if(activity==='poker'&&world.pokerChairs.some(p=>p.x===x&&p.y===y))continue;
        if(open(x,y))options.push([x,y]);
      }
    }
    if(!options.length)return;
    stop.originalAt=stop.at;
    const neighbor=activity==='social'&&view.roster.people.find(other=>other!==a&&other.wait>5&&other.hp&&
      !other.scene&&!other.lodged&&other.at&&walkDistance(other.at,town.square)<=4);
    stop.at=neighbor&&options.find(p=>walkDistance(p,neighbor.at)===1)||
      options[Math.floor(Adventurers.roll(a,534+a.leg)*options.length)];
    stop.visit=activity;
    stop.host=service||{x:town.square[0],y:town.square[1]};
  }

  function endTownVisit(e){
    if(!e)return;
    restingTravelers.delete(e.adventurer);
    if(!e.travelerActivity)return;
    if(e.travelerActivity==='bench'){delete e.venueSeated;delete e.ay;}
    delete e.travelerFocus;
    delete e.travelerActivity;
  }
  function beginTownVisit(view,e,stop){
    if(!e)return;
    const activity=stop.visit||stop.activity;
    if(activity)e.travelerActivity=activity;
    const target=stop.host||stop.service;
    if(target){
      e.travelerFocus=target;
      faceActor(e,target.x-e.x,target.y-e.y);
    }
    if(stop.visit==='fish'||stop.visit==='forage')e.mounted=false;
    if(stop.visit==='forage'&&!target?.depleted)travelerActivity(e,'Foraging');
    if(stop.visit==='bench'){
      faceActor(e,0,1);
      e.venueSeated=true;e.ay=-.62;
    }else if(activity==='social'){
      for(const other of view.actors.values()){
        if(e===other||other.busy||other.dead||other.chase||other.tx!=null||other.venueSeated||
          other.travelerActivity&&other.travelerActivity!=='social'||
          view.runtime.get(other.adventurer?.id)?.engagement||
          !other.adventurer?.wait||other.adventurer.pursuit||walkDistance(pointOf(other),pointOf(e))>3)continue;
        if(!travelerSight(e,other))continue;
        faceActor(e,other.x-e.x,other.y-e.y);
        faceActor(other,e.x-other.x,e.y-other.y);
        e.travelerFocus=other;
        other.travelerFocus=e;
        break;
      }
    }
  }

  // Aim toward the square, or a passerby on this side of the street. A
  // conversation ends when the other person walks off. No per-frame search.
  function travelerWatch(view,a,e){
    if(e.busy||e.chase||e.dead||e.tx!=null||a.pursuit||a.scene||e.venueSeated||
      e.travelerActivity&&e.travelerActivity!=='social')return;
    if(e.nextLook>view.roster.clock)return;
    e.nextLook=view.roster.clock+7+10*Adventurers.roll(a,900+Math.floor(a.wait));
    const peer=e.travelerFocus;
    if(peer?.adventurer&&!peer.dead&&peer.tx==null&&peer.adventurer.wait&&
        view.actors.get(peer.adventurer.id)===peer&&walkDistance(pointOf(e),pointOf(peer))<=3)return;
    delete e.travelerFocus;
    const square=adventurerRegions()[a.region].square;
    let [x,y]=square;
    if(Adventurers.roll(a,901+Math.floor(a.wait))<.55){
      for(const other of view.actors.values()){
        const d=Math.abs(e.x-other.x)+Math.abs(e.y-other.y);
        if(d>0&&d<=5&&!other.dead&&travelerSight(e,other)){
          x=other.x;y=other.y;break;
        }
      }
    }
    if(x!==e.x||y!==e.y)faceActor(e,x-e.x,y-e.y);
  }

  function travelerRuntime(view,a,background=false){
    let rt=view.runtime.get(a.id);
    if(!rt||rt.life!==a.life||rt.trip!==a.trip){
      const look=Adventurers.describe(a);
      const style=DungeonMovement.traveler(a,look);
      const route=adventurerItinerary(a,look,style,background?view:null);
      if(!route)return null;
      rt={life:a.life,trip:a.trip,look,style,route};
      const rest=rt.route.find(stop=>stop.action==='rest');
      if(rest&&look.homeSite!=='blackwake'){
        // Spread rest over the public streets rather than piling up at one
        // marker. Keep the stop index stable for existing saved itineraries.
        rest.at=rt.homeAt=travelerHomePoint(a,look,rest.at);
      }
      view.runtime.set(a.id,rt);
    }
    return rt;
  }

  function travelerRelease(e) {
    if(!e)return;
    if(e.quarry?.npcHunter===e)e.quarry.npcHunter=null;
    e.quarry=null;
  }

  // Only the current surface leg can survive an interruption. The actor
  // reserves its next tile before its foot arrives, so return that one
  // step to a departing actor's path while the saved foot is still behind.
  function pauseTravelerRoute(rt,leaving){
    const plan=rt.plan;
    if(!plan||!rt.path){rt.path=null;return;}
    const at=leaving?.adventurer?.at;
    if(at&&leaving.tx===plan.x&&leaving.ty===plan.y&&Math.abs(at[0]-plan.x)+Math.abs(at[1]-plan.y)===1){
      rt.path.unshift([plan.x,plan.y]);
      plan.x=at[0];plan.y=at[1];
    }
    plan.paused=true;
  }

  function travelerRemove(view,m,a,e) {
    if(!e)return;
    travelerRelease(e);
    const i=e.y*m.w+e.x;
    if(m.occ.get(i)===e)m.occ.delete(i);
    const index=m.ents.indexOf(e);
    if(index>=0)m.ents.splice(index,1);
    view.actors.delete(a.id);
    const rt=view.runtime.get(a.id);
    if(rt){
      pauseTravelerRoute(rt,e);
      if(rt.engagement?.action==='case')rt.engagement=null;
      rt.evading=null;
    }
  }

  function travelerActor(view,a,rt,e){
    if(e)return e;
    const near=adventurerPoint(map,a.at,3,(x,y)=>blocked(x,y)||heroOverlaps(x,y));
    if(!near)return null;
    const {look}=rt;
    const loc=world.reg[near[1]*world.w+near[0]];
    e=addEnt(map,{kind:'adventurer',r:map.dungeon?map.r:loc||look.region,x:near[0],y:near[1],
      name:look.name,adventurer:a,outfit:look.outfit,carried:look.gear,mounted:false,solid:0,
      sub:look.mage?'Mage':'Warrior',travelerProfile:look,
      lifeKey:'traveler:'+a.id,lifeGeneration:a.life,wander:1,rest:0});
    view.actors.set(a.id,e);
    const visit=restingTravelers.get(a);
    if(visit&&a.wait&&!a.pursuit&&!a.scene&&!walkDistance(near,visit.at))beginTownVisit(view,e,visit);
    else if(!a.scene&&look.role==='adventurer'&&look.homeSite!=='blackwake'&&!a.pursuit){
      const dest=a.wait?adventurerRegions()[look.region].square:rt.route[a.leg]?.at;
      if(dest)faceActor(e,dest[0]-e.x,dest[1]-e.y);
    }
    return e;
  }

  function travelerNext(a,rt) {
    a.leg++;
    a.hunt=0;
    a.rb=false;
    rt.path=null;
  }

  function travelerArrival(view,a,rt,stop,e) {
    if(stop.action==='enter'||stop.action==='stairs'){
      const from=a.scene;
      const destination=stop.next;
      if (destination && !Adventurers.canEnter(view.roster, a, destination)) {
        if(from&&destination<from){a.wait=.5;return;}
        const exit=rt.route.findIndex((s,i)=>i>a.leg&&s.scene===a.scene&&
          (a.scene ? s.action==='stairs'&&s.next<a.scene : ['sell','bank','rest'].includes(s.action)));
        if(exit>=0){
          a.leg=exit;
          a.wait=2;
          rt.path=null;
        }else travelerNext(a,rt);
        return;
      }
      if(from && (!destination || destination===Adventurers.scene(1,0)))Adventurers.recordExit(view.roster,a,from);
      a.scene=stop.next;
      a.at=stop.portal?.arrival || (a.scene ? adventurerDungeon(a.scene).layout.entry : stop.outside);
      if(a.scene){
        const d=adventurerDungeon(a.scene);
        a.at=adventurerPoint(d,a.at,4)||d.layout.entry;
      }
      a.wait=1.15;
      travelerNext(a,rt);
      const next=rt.route[a.leg];
      if(a.returning&&next?.scene!==a.scene){
        const i=rt.route.findIndex((s,i)=>i>=a.leg&&s.scene===a.scene);
        if(i>=0)a.leg=i;
      }
      if(e){
        travelerRemove(view,map,a,e);
        if(from!==a.scene)travelerEvent(view.roster,a,stop.action,true);
      }
      return;
    }
    if(stop.action==='hunt'){
      if(a.hunt)return;
      if(a.scene){
        const limit=Math.max(1,Math.floor(adventurerDungeon(a.scene).targets.length/10));
        const hunting=view.roster.people.filter(other=>other.scene===a.scene&&other.hp>0&&other.hunt>0);
        if(hunting.length>=limit){travelerRetreat(a,rt,e);return;}
      }
      a.hunt=Adventurers.huntSeconds(a,rt.look.tier);
      a.site=0;
      a.search=0;
      rt.path=null;
      return;
    }
    if(stop.action==='sell'){
      const gold=Adventurers.sell(a,host.adventurerWorth,(good,ordinary)=>
        host.adventurerSale?.(a,stop.service?.r||rt.look.region,good,ordinary));
      if(gold&&e)travelerActivity(e,'Sold · '+gold+' gold');
      if(gold)travelerEvent(view.roster,a,'sold',!!e);
    }
    if(stop.action==='bank'){
      const {gold,stacks}=Adventurers.deposit(a);
      if((gold||stacks)&&e)travelerActivity(e,'Deposit');
      if(gold||stacks)travelerEvent(view.roster,a,'banked',!!e);
    }
    if(stop.action==='rest'){
      const retiring=!travelerOut(view,a,rt.look);
      if(retiring&&e&&(e.busy||e.chase||rt.evading||rt.engagement||a.pursuit||
        host.combatSelected?.(e)||streetInView(e))){
        // Linger in sight. A watch pursuit or an interaction can still interrupt.
        e.rest=2;
        return;
      }
      if(rt.look.homeSite==='blackwake'&&a.awaySince!=null){
        const fraction=rt.look.habits.homeBias;
        const away=Math.max(0,view.roster.clock-a.awaySince);
        a.homeRest=Math.min(3600,away*fraction/(1-fraction));
        delete a.awaySince;
      }
      a.trip++;
      a.leg=0;
      a.returning=false;
      a.hp=rt.look.hp;
      a.mana=rt.look.mana;
      const lunch=view.time&&Math.abs(view.time.minuteOfDay-720)<75;
      a.wait=(rt.look.role==='thief'?150:lunch?120:60)+Adventurers.roll(a,80)*120;
      if(stop.visit&&!retiring){
        a.wait=visitDuration(a,stop.visit);
        restingTravelers.set(a,stop);
        if(stop.visit==='poker'&&beginPokerVisit(a)){
          if(e)travelerRemove(view,map,a,e);
        }else{
          // If the last seat just filled, stop briefly to watch the game.
          if(stop.visit==='poker')a.wait=visitDuration(a,'social');
          beginTownVisit(view,e,stop);
        }
      }
      if(retiring){
        a.lodged=true;
        if(e)travelerRemove(view,map,a,e);
      }
      rt.path=null;
      return;
    }
    a.wait=stop.action==='pass'?.5:stop.action==='linger'?35+Adventurers.roll(a,28+a.leg)*45:2+Adventurers.roll(a,28+a.leg)*4;
    if(!a.scene&&rt.look.role==='adventurer'&&rt.look.homeSite!=='blackwake'){
      const activity=stop.visit||stop.activity||stop.action;
      if(visitSeconds[activity])a.wait=visitDuration(a,activity);
      if(stop.visit)restingTravelers.set(a,stop);
      beginTownVisit(view,e,stop);
    }else if(e&&stop.activity)e.travelerActivity=stop.activity;
    travelerNext(a,rt);
  }

  function travelerRetreat(a,rt,e) {
    travelerRelease(e);
    a.returning=true;
    const i=rt.route.findIndex((stop,i)=>i>=a.leg&&stop.scene===a.scene&&
      (a.scene ? stop.action==='stairs'&&stop.next<a.scene : ['sell','bank','rest'].includes(stop.action)));
    if(i>=0)a.leg=i;
    a.hunt=0;
    rt.path=null;
  }

  const huntReserve=.70;
  function quarryFree(foe,hunter){
    return foe?.kind==='mon'&&!foe.dead&&!foe.hidden&&foe.dying==null&&!foe.tutorial&&!foe.lieutenant&&
      !foe.mastery&&!foe.deepBoss&&!foe.challengeBoss&&!foe.inst?.lair&&!foe.busy&&!foe.engaged&&
      !foe.returning&&!foe.chase&&(!foe.npcHunter||foe.npcHunter===hunter)&&
      foe.combat?.phase!=='chase'&&!(foe.combat?.bleedTime>0)&&!host.combatSelected?.(foe);
  }

  // Count unclaimed monsters, including earlier reservations in this frame.
  // A cleared entrance is protected even when distant chambers are full.
  function findQuarry(a,e,site,look){
    const dungeon=a.scene&&adventurerDungeon(a.scene);
    const district=site.target.huntDistrict;
    let available=0,local=0,nearest=13,quarry=null;
    for(const other of map.ents){
      if(!dungeon&&other.terr!==site.target)continue;
      if(!quarryFree(other,e))continue;
      const profile=Dungeons.combatProfile(other);
      if(profile.special||!profile.hostile)continue;
      available++;
      if(dungeon&&other.huntDistrict!==district)continue;
      local++;
      if(!adventurerRisk(look,other,profile))continue;
      const distance=Math.hypot(other.fx-e.fx,other.fy-e.fy);
      if(distance<nearest&&clearSight(e.fx,e.fy,other.fx,other.fy)){
        nearest=distance;
        quarry=other;
      }
    }
    if(dungeon){
      if(available<=Math.ceil(dungeon.targets.length*huntReserve)||
          local<=Math.ceil(dungeon.districts.get(district)*huntReserve))return null;
    }else if(local<=Math.ceil(site.target.n/2))return null;
    return quarry;
  }

  function counterDamage(look,profile){
    return Math.round((5+profile.diff*.23)*(look.mage?1.25:1)*(.65+Math.random()*.95));
  }

  function finishHuntEncounter(a,sites){
    a.search=75+Math.random()*60;
    a.site=(a.site+1)%sites.length;
  }

  function huntAway(view,a,look,target,retreatAt){
    const profile=Dungeons.combatProfile(target);
    if(!adventurerRisk(look,target,profile))return;
    // Resolve one bounded, abstract duel. It cannot kill a map spawn, open
    // a seal or provide a second reward on switching scenes.
    let hp=profile.combat?.hp||profile.fixedHealth||60,elapsed=.35,counter=.8;
    for(let turns=0;turns<24&&a.hp>retreatAt;turns++){
      const casting=look.mage&&a.mana>=7;
      if(casting)a.mana-=7;
      hp-=Adventurers.huntDamage(look,profile,casting);
      if(hp<=0){
        Adventurers.receive(a,host.adventurerLoot(target,undefined,a));
        return;
      }
      elapsed+=casting?1.6:1;
      while(counter<=elapsed){
        counter+=profile.combat?.interval||1.35;
        a.hp=Math.max(0,a.hp-counterDamage(look,profile));
        if(!a.hp){travelerDeath(view,a,null);return;}
      }
    }
  }

  function travelerHunt(view,a,rt,stop,e,dt){
    const look=rt.look;
    const retreatAt=look.hp*({fearless:.06,brave:.12,pragmatic:.18,cautious:.24,cowardly:.30}[look.disposition]??.18);
    a.hunt=Math.max(0,a.hunt-dt);
    if(!a.hunt||a.hp<=retreatAt||a.bag.length>=Adventurers.capacity||
        a.bag.some(g=>g.item&&['epic','legendary'].includes(g.item.rarity))){
      travelerRetreat(a,rt,e);
      return;
    }
    const sites=stop.sites;
    if(!sites[a.site])a.site=0;
    const site=sites[a.site];
    let foe=e?.quarry;
    if(foe&&!quarryFree(foe,e)){
      travelerRelease(e);
      foe=null;
    }
    if(!foe){
      if(a.search>0){
        a.search=Math.max(0,a.search-dt);
        a.hp=Math.min(look.hp,a.hp+dt*look.hp/100);
        a.mana=Math.min(look.mana,a.mana+dt*look.mana/90);
        return;
      }
      if(e&&walkDistance(a.at,pointOf(e))){a.at=pointOf(e);rt.path=null;}
      if(!rt.scouting&&walkDistance(a.at,site.at)>1){
        travelerWalk(view,a,rt,{...site,scene:a.scene,action:'hunt'},e,dt);
        return;
      }
      rt.path=null;
      if(!e){
        rt.scouting=0;
        finishHuntEncounter(a,sites);
        huntAway(view,a,look,a.scene?site.target:fieldTarget(site.target),retreatAt);
        return;
      }
      e.mounted=false;
      rt.scout=(rt.scout||0)-dt;
      if(rt.scout>0)return;
      foe=findQuarry(a,e,site,look);
      if(foe){
        rt.scouting=0;
        e.quarry=foe;
        foe.npcHunter=e;
        e.huntBlocked=0;
        e.nextHit=.35;
        e.nextCounter=.8;
        finishHuntEncounter(a,sites);
      }
    }
    if(!foe){
      rt.scouting=(rt.scouting||0)+1;
      if(rt.scouting>4){
        rt.scouting=0;
        a.site=(a.site+1)%sites.length;
        a.search=sites.length>1?6:30;
      }else{
        const style=a.scene?rt.style:null;
        const spots=D4.filter(([dx,dy])=>npcStepClear(e,dx,dy)&&
          walkDistance([e.x+dx,e.y+dy],site.at)<=(style?.radius??5));
        const turn=style?DungeonMovement.scout(map,e,spots,style):
          spots.find(([dx,dy])=>e.dir===LiveCombat.heading(dx,dy))||spots[0];
        if(style)e.scoutStep=turn;
        if(turn)combatMove(e,[e.x+turn[0],e.y+turn[1]],dt,2.3,false);
        rt.scout=style?style.scout*(1+Math.random()*.6):1.2+Math.random()*1.6;
      }
      return;
    }
    e.nextHit-=dt;e.nextCounter-=dt;
    const distance=Math.hypot(foe.fx-e.fx,foe.fy-e.fy);
    const casting=look.mage&&a.mana>=7;
    const reach=casting?4.2:1.15;
    const sight=clearSight(e.fx,e.fy,foe.fx,foe.fy);
    const blockedFor=(actor,x,y)=>blocked(x,y,actor)||heroOverlaps(x,y)||!creatureEdgeClear(actor.x,actor.y,x,y);
    if(casting&&distance<1.45&&e.nextHit>0){
      const step=D4.map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>
        !blockedFor(e,x,y)&&Math.hypot(foe.x-x,foe.y-y)>distance&&clearSight(x,y,foe.x,foe.y));
      if(step){combatMove(e,step,dt,2.65);return;}
    }
    if(distance>reach||!sight){
      const next=LiveCombat.pathStep(pointOf(e),pointOf(foe),(x,y)=>blocked(x,y,e)||heroOverlaps(x,y),
        {range:1.05,maxNodes:170,edgeClear:creatureEdgeClear});
      if(next)combatMove(e,next,dt,2.75);
      e.huntBlocked=e.tx==null?(e.huntBlocked||0)+dt:0;
      if(e.huntBlocked>2){
        travelerRelease(e);
        return;
      }
    }else if(e.nextHit<=0){
      const state=combatState(foe);
      if(!state){travelerRelease(e);return;}
      faceActor(e,foe.x-e.x,foe.y-e.y);
      const damage=Adventurers.huntDamage(look,Dungeons.combatProfile(foe),casting);
      if(casting)a.mana-=7;
      FX.swing(e,foe,casting?'spell':'hit');
      FX.hit(foe,damage?'−'+damage:'miss',casting?'#a4d8ff':'#e8be8a');
      if(damage)host.wildDamage?.(foe,state,damage);
      const before=state.hp;
      state.hp=Math.max(0,before-damage);
      e.nextHit=casting?1.6:1;
      if(state.hp<=0){
        if(a.scene&&!host.adventurerDefeat?.(foe)){
          state.hp=before;
          travelerRelease(e);
          return;
        }
        const loot=host.adventurerLoot(foe,state.profile,a);
        corpse(foe,loot);
        e.toCollect=foe;
        e.quarry=null;
        foe.npcHunter=null;
        travelerEvent(view.roster,a,'kill',true);
        return;
      }
    }
    if(foe.tx!=null)return;
    if(distance<=1.5&&sight){
      if(e.nextCounter>0)return;
      const profile=Dungeons.combatProfile(foe);
      const damage=counterDamage(look,profile);
      faceActor(foe,e.x-foe.x,e.y-foe.y);
      FX.swing(foe,e,'hit');FX.hit(e,'−'+damage,'#e8be8a');
      a.hp=Math.max(0,a.hp-damage);
      e.nextCounter=profile.combat?.interval||1.35;
      if(!a.hp)travelerDeath(view,a,e);
    }else if(e.nextCounter<=0){
      const next=LiveCombat.pathStep(pointOf(foe),pointOf(e),(x,y)=>
        blocked(x,y,foe)||heroOverlaps(x,y),{range:1.01,maxNodes:140,edgeClear:creatureEdgeClear});
      if(next)combatMove(foe,next,dt,2.65);
    }
  }

  function travelerDeath(view,a,e) {
    if(!a.corpse&&!Adventurers.die(a,!!e))return;
    if(a.event?.kind==='death')return;
    if(a.scene)Adventurers.recordExit(view.roster,a,a.scene);
    if(e){
      travelerRelease(e);
      e.id=undefined;
      a.at=pointOf(e);
      corpse(e,Adventurers.remains(a));
      e.name=Adventurers.describe(a).name+', dead';
      e.decay=180;
      view.actors.delete(a.id);
      view.bodies.set(a.id,e);
    }
    travelerEvent(view.roster,a,'death',!!e);
  }

  function travelerBody(view,a){
    if(!a.body||a.scene!==view.scene||!a.at||view.bodies.has(a.id)||
      walkDistance(a.at,[P.x,P.y])>TRAVEL_RADIUS)return;
    const look=Adventurers.describe(a);
    const e=addEnt(map,{kind:'adventurer',r:map.dungeon?map.r:look.region,x:a.at[0],y:a.at[1],
      name:look.name,adventurer:a,outfit:look.outfit,carried:look.gear,solid:0});
    corpse(e,Adventurers.remains(a));
    e.decay=a.corpse?.seconds ?? Math.min(180,a.wait);
    view.bodies.set(a.id,e);
  }

  function travelerCollect(view,a,e,dt){
    const body=e.toCollect;
    if(body.empty||body.dying!=null){e.toCollect=null;return;}
    if(walkDistance(pointOf(e),pointOf(body))>1){
      const next=LiveCombat.pathStep(pointOf(e),pointOf(body),(x,y)=>blocked(x,y,e)||heroOverlaps(x,y),
        {range:.1,maxNodes:80,edgeClear:creatureEdgeClear});
      if(next){combatMove(e,next,dt,2.5);return;}
      if((e.collectWait=(e.collectWait||0)+dt)<3)return;
      e.toCollect=null;e.collectWait=0;
      return;
    }
    const left=Adventurers.receive(a,body.loot||{});
    for(const key of Object.keys(body.loot||{}))delete body.loot[key];
    if(Object.keys(left).length)Object.assign(body.loot,{gold:0,mats:{},items:[],scrolls:[]},left);
    else emptied(body);
    e.toCollect=null;e.collectWait=0;
    e.rest=1.6;
    travelerActivity(e,'Loot collected');
    travelerEvent(view.roster,a,'collected',true);
  }

  function travelerLinks(rt){
    const publicFerry=world.cartography.ferryLinks;
    const privateFerry=rt.look.homeSite==='blackwake' ? world.blackwakeTraveler?.ferryLinks||[] : [];
    return [...publicFerry,...privateFerry.map(link=>({...link,id:link.id||'private:9:'+link.region}))];
  }
  function travelerConditions(nav,links){
    return JSON.stringify([world.hydrology?.iceRevision,links.map(link=>[link.id,link.from,link.to,
      link.duration,link.fromWater,link.toWater,nav.walkable?.(...link.from),nav.walkable?.(...link.to)])]);
  }
  function travelStats(){
    return {searches:0,expansions:0,completed:0,cap:0,invalid:0,enclosed:0,exhausted:0,
      reusedFailures:0,checked:0,resumedPaths:0,slices:0,maxSlice:0,queued:0,forced:0,stale:0,peakPages:0,
      peakQueue:0,maxFrameWork:0};
  }
  function advanceTravelSearch(stats,job,budget){
    const before=job.expanded,checked=job.checked;
    job.advance(budget);
    const work=job.expanded-before+job.checked-checked;
    stats.expansions+=job.expanded-before;
    stats.checked+=job.checked-checked;
    if(budget!==Infinity){
      stats.slices++;
      stats.maxSlice=Math.max(stats.maxSlice,work);
    }
    if(job.reason){
      stats.peakPages=Math.max(stats.peakPages,job.peakPages);
      if(job.reused)stats.reusedFailures++;
      else if(job.reason==='found')stats.completed++;
      else stats[job.reason]++;
    }
    return work;
  }
  function travelerPath(a,stop,rt,view,prepared) {
    const d=a.scene?adventurerDungeon(a.scene):null;
    const nav=d?d.navigate:world.cartography.navigator;
    const ferry=d?[]:travelerLinks(rt);
    const preferStep=d&&!a.returning?
      DungeonMovement.preference(d,rt.style,Adventurers.roll(a,317+a.leg)):undefined;
    let result;
    if(prepared)result=prepared.job.result;
    else if(!d&&nav.search&&view?.routeStats){
      const job=nav.search(a.at,stop.at,ferry,TRAVEL_LIMIT,{rejectEnclosedGoal:true});
      view.routeStats.searches++;
      advanceTravelSearch(view.routeStats,job,Infinity);
      result=job.result;
    }else result=nav.route(a.at,stop.at,ferry,d?5000:TRAVEL_LIMIT,{rejectEnclosedGoal:!d,preferStep});
    rt.plan=null;
    if(!result)return null;
    const path=result.path.slice(1);
    if(!d&&nav.canStep&&path.length){
      rt.plan={nav,stop,goal:stop.at.slice(),x:a.at[0],y:a.at[1],conditions:prepared?.conditions||travelerConditions(nav,ferry)};
    }
    if(result.boarding){
      const link=ferry.find(f=>f.id===result.boarding.route);
      if(!link)return null;
      rt.landing=link[result.boarding.side==='from'?'to':'from'];
      rt.sailingTime=link.duration;
      rt.seaLink=link.fromWater&&link.toWater?{link,side:result.boarding.side}:null;
    }else{
      rt.landing=null;
      rt.seaLink=null;
    }
    return path;
  }

  // A single sidestep followed by a fresh long route can lead straight
  // back to the blocked tile. Keep the bypass and the original ferry leg.
  const travelerCourtesy=.55, travelerRetry=3.5;
  function travelerBypass(e,path){
    const free=(x,y)=>!blocked(x,y,e)&&!heroOverlaps(x,y)&&!map.estates?.building.has(y*map.w+x)&&
      (map!==world||chartRouteOpen(map,x,y));
    // Four steps ahead leaves room for two sideways steps even on the
    // open street, within the existing 90-node local search budget.
    let join=Math.min(3,path.length-1);
    while(join>0&&!free(...path[join]))join--;
    if(!join)return false;
    const bypass=Companion.route(pointOf(e),path[join],free,90,0,
      (x,y,nx,ny)=>creatureEdgeClear(x,y,nx,ny)&&!buildingFloorHit(map,e.venueFloor,x,y,nx,ny,Movement.radius));
    if(!bypass.length||!npcStepClear(e,bypass[0][0]-e.x,bypass[0][1]-e.y))return false;
    path.splice(0,join+1,...bypass);
    return true;
  }

  function abandonTravelerVisit(stop){
    stop.at=stop.originalAt;
    delete stop.visit;delete stop.host;
  }

  function remoteWalk(a,rt,stop){
    return a.hp>0&&!a.scene&&!a.lodged&&!a.wait&&!a.voyage&&!a.landing&&!a.rb&&!a.pursuit&&
      !a.hunt&&(!a.returning||['sell','bank','rest'].includes(stop.action))&&
      !rt.path&&!rt.engagement&&!rt.evading;
  }

  function atTravelerBerth(a,rt){
    const at=link=>!walkDistance(a.at,link.from)||!walkDistance(a.at,link.to);
    return world.cartography.ferryLinks.some(at)||
      rt.look.homeSite==='blackwake'&&world.blackwakeTraveler?.ferryLinks?.some(at);
  }

  function beginRemoteSearch(view,work,nav){
    const {a,rt,stop,start}=work,links=travelerLinks(rt),history=view.routeHistory;
    work.nav=nav;
    work.goal=stop.at.slice();
    work.conditions=travelerConditions(nav,links);
    // Remember only the first substantial failure of a normal leg.
    // The last retry is always a fresh search, even on unchanged ground.
    const index=rt.failures===1?history.findIndex(h=>h.rt===rt&&h.stop===stop&&h.nav===nav&&
      !walkDistance(start,h.start)&&!walkDistance(work.goal,h.goal)&&work.conditions===h.conditions):-1;
    const retry=index<0?null:history.splice(index,1)[0];
    if(retry)view.routeTrace=retry.trace;
    const trace=retry||(!rt.failures&&!stop.visit)?(view.routeTrace??=new Uint32Array(TRAVEL_LIMIT)):null;
    work.job=nav.search(start,work.goal,links,TRAVEL_LIMIT,{rejectEnclosedGoal:true,trace,retry});
    view.routeStats.searches++;
  }

  // Estimate each prefix's worst remaining expansions and divide over
  // the frames left until its last traveler is due. Start sharing that
  // load on arrival, leaving two roster groups for uneven frame times.
  function remoteAllowance(view,dt){
    const n=view.roster.people.length,first=view.batch%n;
    const frames=Math.ceil(TRAVEL_BATCH_SECONDS/Math.max(.001,dt));
    let work=0,allowance=TRAVEL_SLICE;
    for(const {a,job} of view.pendingWalks){
      const groups=Math.floor((a.id-first+n)%n/8);
      work+=TRAVEL_LIMIT-(job?.expanded||job?.checked||0);
      const left=Math.max(1,(groups-1)*frames);
      allowance=Math.max(allowance,Math.ceil(work/left));
    }
    return Math.min(allowance,TRAVEL_BURST);
  }

  // Only the head owns a live search. A new batch can run behind it, but
  // never process the same traveler twice, or bring a stale walk on screen.
  function finishRemoteWalks(view,dt,here,afterBatch=false){
    const pending=view.pendingWalks;
    if(!pending?.length)return;
    const nav=world.cartography.navigator,stats=view.routeStats,n=view.roster.people.length;
    const batch=!afterBatch&&view.elapsed+dt>=TRAVEL_BATCH_SECONDS,first=view.batch%n;
    const allowance=remoteAllowance(view,dt);
    stats.peakQueue=Math.max(stats.peakQueue,pending.length);
    let urgent=view.map!==map||batch&&!nav.search?pending.length:0;
    for(let i=pending.length-1;i>=urgent;i--){
      const {a,start,reach}=pending[i];
      if(batch&&(a.id-first+n)%n<8||map===world&&walkDistance(start,here)<=reach)
        urgent=nav.search?i+1:pending.length;
    }
    while(pending.length){
      const due=urgent>0;
      if(due)urgent--;
      const work=pending[0],{a,rt,stop,start,elapsed}=work;
      if(view.roster.people[a.id]!==a||view.runtime.get(a.id)!==rt||rt.life!==a.life||rt.trip!==a.trip||
          rt.route[a.leg]!==stop||!a.at||walkDistance(a.at,start)||view.actors.has(a.id)||!remoteWalk(a,rt,stop)){
        work.job?.cancel();stats.stale++;pending.shift();continue;
      }
      if(!due&&(view.routeWork>=allowance||view.routeStarts>=REMOTE_ROUTES_PER_FRAME))break;
      view.routeStarts++;
      if(work.job&&(work.nav!==nav||walkDistance(stop.at,work.goal)||!nav.walkable(...start)||!nav.walkable(...work.goal)||
         work.conditions!==travelerConditions(nav,travelerLinks(rt)))){
        work.job.cancel();work.job=null;stats.stale++;
      }
      if(nav.search){
        if(!work.job)beginRemoteSearch(view,work,nav);
        const {job}=work;
        if(due)stats.forced++;
        view.routeWork+=advanceTravelSearch(stats,job,due?Infinity:allowance-view.routeWork);
        stats.maxFrameWork=Math.max(stats.maxFrameWork,view.routeWork);
        if(!job.reason)break;
        if(!rt.failures&&!stop.visit&&job.expanded>=TRAVEL_SLICE&&['cap','exhausted'].includes(job.reason)){
          const history=view.routeHistory;
          history.push({nav,rt,stop,start,goal:work.goal,conditions:work.conditions,
            reason:job.reason,expanded:job.expanded,trace:view.routeTrace});
          view.routeTrace=history.length>TRAVEL_HISTORY?history.shift().trace:null;
        }
      }
      pending.shift();
      travelerWalk(view,a,rt,stop,null,elapsed,work.job?work:null);
    }
  }

  function travelerWalk(view,a,rt,stop,e,dt,prepared){
    const speed=e?.mounted ? 4.3 : a.scene?(a.returning?2.9:rt.style.speed):
      e&&Geography.inTown(e.x,e.y,1)?ActorRig.speed(false):3.25;
    const distance=walkDistance(a.at,stop.at);
    const radius=stop.visit?0:stop.action==='pass'||stop.action==='rest'?2:stop.action==='hunt'?1:0;
    if(distance<=radius){
      rt.landing=null;
      travelerArrival(view,a,rt,stop,e);
      return;
    }
    const plan=rt.plan;
    if(rt.path&&plan&&(plan.paused||!rt.path.length&&rt.landing)){
      const nav=world.cartography.navigator;
      if(plan.nav===nav&&plan.stop===stop&&!a.scene&&plan.x===a.at[0]&&plan.y===a.at[1]&&!walkDistance(plan.goal,stop.at)&&
          nav.walkable(...a.at)&&nav.walkable(...stop.at)&&plan.conditions===travelerConditions(nav,travelerLinks(rt))&&
          (!rt.path.length||nav.canStep(...a.at,...rt.path[0]))){
        if(plan.paused)view.routeStats.resumedPaths++;
        plan.paused=false;
      }else{
        rt.path=null;
        view.routeStats.stale++;
      }
    }
    if(!rt.path){
      const reach=TRAVEL_RADIUS*2+(rt.credit||0)+dt*speed;
      if(view.walkBatch&&!e&&distance>=TRAVEL_RADIUS*2&&remoteWalk(a,rt,stop)&&
          (map!==world||walkDistance(a.at,view.walkBatch.here)>reach)&&!atTravelerBerth(a,rt)&&
          (world.cartography.navigator.search||!rt.failures&&view.walkBatch.searches++>=REMOTE_ROUTES_PER_FRAME)){
        view.pendingWalks.push({a,rt,stop,start:a.at.slice(),elapsed:dt,reach});
        view.routeStats.queued++;
        return;
      }
      rt.blocked=0;
      rt.path=travelerPath(a,stop,rt,view,prepared);
      if(!rt.path){
        if(stop.visit){
          abandonTravelerVisit(stop);
          return;
        }
        rt.failures=(rt.failures||0)+1;
        const ground=a.scene?adventurerDungeon(a.scene):world;
        if(ground.solid[a.at[1]*ground.w+a.at[0]]!==0){
          const near=adventurerPoint(ground,a.at,5,(x,y)=>!a.scene&&!chartRouteOpen(ground,x,y));
          if(near){a.at=near;if(e)travelerRemove(view,map,a,e);return;}
        }
        if(rt.failures>=3){
          if(stop.scene===0&&['sell','bank','rest'].includes(stop.action))travelerNext(a,rt);
          else travelerRetreat(a,rt,e);
          rt.failures=0;
        }
        a.wait=2;
        return;
      }
      rt.failures=0;
    }
    if(!rt.path.length){
      rt.path=null;
      if(rt.landing){
        const sea=rt.seaLink;
        if(sea&&beginTravelerVoyage(view,a,rt,sea.link,sea.side,e))return;
        if(!a.rb){a.rb=true;a.wait=rt.sailingTime||6;a.landing=rt.landing.slice();rt.path=[];return;}
        a.at=rt.landing.slice();a.rb=false;
        delete a.landing;
        if(e)travelerRemove(view,map,a,e);
        travelerEvent(view.roster,a,'ferry',!!e);
      }else travelerArrival(view,a,rt,stop,e);
      return;
    }
    if(e){
      rt.credit=0;
      const next=rt.path[0];
      if(!npcStepClear(e,next[0]-e.x,next[1]-e.y)){
        const before=rt.blocked||0;
        rt.blocked=before+dt;
        // Check the next step on every tick. Search only once per courtesy
        // interval while someone stands in the way.
        if(rt.blocked<=travelerRetry&&Math.floor(before/travelerCourtesy)===Math.floor(rt.blocked/travelerCourtesy))return;
        if(!travelerBypass(e,rt.path)){
          if(rt.blocked>travelerRetry){
            if(stop.visit)abandonTravelerVisit(stop);
            rt.path=null;rt.blocked=0;a.wait=.75;
          }
          return;
        }
      }else if(a.scene&&!a.returning&&rt.style.pause&&rt.path.length>1){
        const after=rt.path[1];
        if(after[0]!==e.x && after[1]!==e.y && Math.random()<.45)e.rest=rt.style.pause+1/speed;
      }
      rt.blocked=0;
      const step=rt.path.shift();
      if(rt.plan){rt.plan.x=step[0];rt.plan.y=step[1];}
      combatMove(e,step,dt,speed,false);
      // A long frame can finish a whole step without an in-flight tick.
      if(e.tx==null)a.at=pointOf(e);
      return;
    }
    rt.credit=(rt.credit||0)+dt*speed;
    while(rt.credit>=1&&rt.path.length){
      // A route can span a thaw or a new obstruction. Spend movement credit
      // only on a legal next step, including when resuming out of view.
      if(rt.plan&&(rt.plan.nav!==world.cartography.navigator||!rt.plan.nav.canStep(...a.at,...rt.path[0]))){
        rt.path=null;
        view.routeStats.stale++;
        return;
      }
      a.at=rt.path.shift();
      if(rt.plan){rt.plan.x=a.at[0];rt.plan.y=a.at[1];}
      rt.credit--;
    }
  }

  function travelerPursuit(view,a,rt,e,dt) {
    if(host.humanFacts?.(e,null)?.protected){
      a.pursuit=null;
      e.chase=0;
      e.npcRun=false;
      return;
    }
    travelerRelease(e);
    pauseTravelerRoute(rt);
    e.chase=Math.max(0,a.pursuit.until-view.roster.clock);
    if(!e.npcRun){
      e.mounted=false;
      e.npcRun=true;
      rt.strikeAt=view.roster.clock+.7;
      rt.pursuitStepAt=0;
      rt.lastSeen=[P.x,P.y];
    }
    const speed=ActorRig.speed(true)*1.06;
    if(e.tx!=null){
      combatMove(e,null,dt,speed);
      if(e.tx==null)a.at=pointOf(e);
      return;
    }
    const distance=Math.hypot(e.fx-P.fx,e.fy-P.fy);
    const range=rt.look.mage&&a.mana>=7?3.7:1.28;
    const visible=distance<15&&!host.visibility?.().hidden&&clearSight(e.fx,e.fy,P.fx,P.fy);
    if(visible)rt.lastSeen=[P.x,P.y];
    if(distance<=range&&visible){
      if(rt.strikeAt>view.roster.clock)return;
      faceActor(e,P.fx-e.fx,P.fy-e.fy);
      if(range>2)a.mana-=7;
      rt.strikeAt=view.roster.clock+(range>2?2:1.45);
      host.adventurerStrike?.(e,rt.look,range>2);
      return;
    }
    if(rt.pursuitStepAt>view.roster.clock)return;
    rt.pursuitStepAt=view.roster.clock+.16;
    const next=LiveCombat.pathStep(pointOf(e),rt.lastSeen,
      (x,y)=>blocked(x,y,e)||heroOverlaps(x,y),{range:1.2,maxNodes:280,edgeClear:creatureEdgeClear});
    if(next)combatMove(e,next,dt,speed);
  }

  const PERCEPTION_RANGE=10;
  function travelerSight(e,target) {
    const person=target||P;
    return person&&!person.dead&&!person.hidden&&
      (person.venueFloor||null)===(e.venueFloor||null)&&
      (!target ? !host.visibility?.().hidden : target.dying==null)&&
      Math.hypot(person.fx-e.fx,person.fy-e.fy)<=PERCEPTION_RANGE&&clearSight(e.fx,e.fy,person.fx,person.fy);
  }
  function travelerWalkTo(a,rt,e,at,dt,speed,escapeFrom=null) {
    if(e.tx==null&&rt.pathRefresh>0)return !escapeFrom||e.humanFleeing;
    let next;
    if(e.tx==null){
      rt.pathRefresh=.22;
      const impassable=(x,y)=>blocked(x,y,e)||heroOverlaps(x,y);
      if(at)next=LiveCombat.pathStep(pointOf(e),at,impassable,
        {range:1.15,maxNodes:160,edgeClear:creatureEdgeClear});
      if(!next && escapeFrom){
        const distance=([x,y])=>Math.hypot(x-escapeFrom.fx,y-escapeFrom.fy);
        const start=distance(pointOf(e));
        for(const [dx,dy] of ACTOR_STEPS){
          const x=e.x+dx,y=e.y+dy;
          if(impassable(x,y) || !creatureEdgeClear(e.x,e.y,x,y) ||
              dx && dy && (impassable(x,e.y)||impassable(e.x,y)))continue;
          const step=[x,y];
          if(distance(step)>start && (!next||distance(step)>distance(next)))next=step;
        }
      }
      if(!next)return false;
    }
    e.npcRun=speed>ActorRig.speed(false);
    combatMove(e,next,dt,speed,e.npcRun);
    if(e.tx==null)a.at=pointOf(e);
    return true;
  }
  function travelerEscape(a,rt,e,from,dt) {
    e.mounted=false;
    travelerRelease(e);
    const origin=from||P, start=pointOf(e), threat=pointOf(origin);
    // A nearby exit can end a chase. A distant home stop cannot guide a local sprint.
    const escape=rt.route.find(s=>s.scene===a.scene && walkDistance(start,s.at)<=8 &&
      walkDistance(s.at,threat)>walkDistance(start,threat) &&
      (a.scene ? s.action==='stairs'&&s.next<a.scene : ['sell','bank','rest'].includes(s.action)));
    if(escape?.action==='stairs' && walkDistance(start,escape.at)<=1){
      travelerArrival(adventurerView,a,rt,escape,e);
      rt.engagement=null;
      e.humanFleeing=false;
      return true;
    }
    e.humanFleeing=travelerWalkTo(a,rt,e,escape?.at,dt,ActorRig.speed(true),origin);
    return e.humanFleeing;
  }
  function travelerFight(view,a,rt,e,target,dt) {
    const ref=host.humanRef?.(target), person=target||P;
    if(!ref||ref.dead||!person||person.dead||host.humanFacts?.(e,target)?.protected)return false;
    const engagement=rt.engagement;
    const visible=travelerSight(e,target);
    if(visible){
      engagement.lastSeen=pointOf(person);
      engagement.seenAt=view.roster.clock;
    }
    if(engagement.flee&&travelerEscape(a,rt,e,target,dt))return true;
    if(engagement.avoid || CriminalLaw.murderProtected(ref.level) &&
        !CriminalLaw.eligibility(host.humanLaw(),host.humanRef(e),ref,host.humanFacts(e,target)).ok)return false;
    const pursue=at=>{
      engagement.chasing=(engagement.chasing||0)+dt;
      if(engagement.chasing>12)return false;
      return travelerWalkTo(a,rt,e,at,dt,ActorRig.speed(true)*1.08);
    };
    if(!visible){
      if(!engagement.lastSeen||view.roster.clock-engagement.seenAt>3)return false;
      return pursue(engagement.lastSeen);
    }
    travelerRelease(e);
    e.mounted=false;
    const casting=rt.look.mage&&a.mana>=7;
    const range=casting?3.7:1.28;
    if(Math.hypot(e.fx-person.fx,e.fy-person.fy)>range)return pursue(pointOf(person));
    if(e.tx!=null){
      combatMove(e,null,dt,ActorRig.speed(true));
      if(e.tx==null)a.at=pointOf(e);
      return true;
    }
    if(engagement.strikeAt>view.roster.clock)return true;
    if(rt.look.mage&&a.mana>=9&&a.hp<rt.look.hp*.55&&a.hp>rt.look.hp*.2&&
      (rt.healAt||0)<view.roster.clock){
      const healed=Math.min(rt.look.hp-a.hp,Math.round(8+rt.look.skill*.12));
      a.hp+=healed;
      a.mana-=9;
      rt.healAt=view.roster.clock+12;
      engagement.strikeAt=view.roster.clock+2;
      FX.hit(e,'+'+healed,'#9be0da');
      return true;
    }
    const targetSkill=target?.travelerProfile?.skill || (30+ref.level*1.2);
    const odds=Math.max(.25,Math.min(.9,.67+(rt.look.skill-targetSkill)/250));
    const damage=Math.random()<odds?Math.round((6+rt.look.skill*.11)*(casting?.9:1)*
      (target?Adventurers.attackPower(rt.look,targetSkill):1)):0;
    const result=host.humanIntent?.(e,target,'attack',{damage,casting});
    if(!result||result.ok===false)return false;
    engagement.strikeAt=view.roster.clock+(casting?2:1.45);
    if(casting)a.mana-=7;
    faceActor(e,person.fx-e.fx,person.fy-e.fy);
    FX.swing(e,target||'me',casting?'spell':'swords');
    const impact=result.damage??damage;
    FX.hit(target||'me',impact?'−'+impact:'miss',impact?'#f08070':'#f1ce86');
    return true;
  }

  function travelerEngage(view,rt,opponent,options={}) {
    const previous=rt.engagement;
    const same=previous?.id===opponent.other.id&&previous.life===opponent.other.life;
    rt.engagement={target:opponent.target,id:opponent.other.id,life:opponent.other.life,
      strikeAt:same?previous.strikeAt:view.roster.clock+.55,
      until:options.until,action:options.action,
      avoid:options.avoid,chasing:same?previous.chasing:0,
      lastSeen:same?previous.lastSeen:null,seenAt:same?previous.seenAt:0,
      flee:options.flee||same&&previous.flee};
  }

  function travelerWitness(view,a,rt,e,current,ref,options) {
    const place=host.humanPlace?.();
    const clock=current.clock;
    const incidents=Object.values(current.incidents||{}).filter(entry=>entry.until>clock);
    for(const {target,other} of options){
      if(!place?.hidden&&place?.place&&
          (['thief','bandit','murderer'].includes(other.role)||['wanted','murderer'].includes(other.standing)))
        rememberTravelerSighting(a,e,target,other,place,current.clock);
      const incident=incidents.find(entry=>entry.crime&&entry.attacker?.id===other.id&&entry.attacker.life===other.life&&
        options.some(({other:v})=>entry.victim?.id===v.id&&entry.victim.life===v.life));
      if(!incident)continue;
      const facts=host.humanFacts?.(e,target);
      if(facts?.watch)host.humanIntent(e,target,'report',{incidentId:incident.id});
      else if(place && !place.hidden){
        const reports=a.crimeMemory ||= [];
        if(!reports.some(report=>report.id===incident.id)){
          reports.push({id:incident.id,target:{id:other.id,life:other.life},
            at:current.clock,place:place.place,region:place.region,detail:incident.crime});
          if(reports.length>3)reports.shift();
        }
      }
      if(incident.crime==='theft'||rt.engagement||incident.victim?.id===ref.id||!facts||facts.protected)continue;
      const victim=options.find(({other:v})=>entryMatches(incident.victim,v));
      if(!victim)continue;
      const odds=Adventurers.rescueChance(rt.look.altruism)*(other.level>rt.look.level+15?.25:1);
      const salt=Array.from(String(incident.id)).reduce((sum,char)=>sum*31+char.charCodeAt(0),0);
      if(Adventurers.roll(a,salt)>=odds)continue;
      const result=host.humanIntent(e,target,'defend',{victim:victim.target});
      if(result&&result.ok!==false){
        travelerActivity(e,'Get behind me!');
        travelerEngage(view,rt,{target,other},{until:incident.until});
      }
    }
    if(rt.engagement)return;
    const danger=options.find(({other,target})=>(other.role==='murderer'||other.standing==='murderer')&&
      !host.humanFacts?.(e,target)?.protected&&(other.level>rt.look.level+14||a.roleMemory?.killer===other.id&&a.roleMemory.until>view.roster.clock));
    if(danger&&rt.look.disposition!=='fearless'){
      if(travelerSight(e,null)&&(view.warnAt||0)<=view.roster.clock&&['heroic','helpful','cowardly'].includes(rt.look.altruism)){
        travelerActivity(e,'Murderer! Run!');
        view.warnAt=view.roster.clock+20;
      }
      travelerEngage(view,rt,danger,{flee:true,avoid:true,until:view.roster.clock+6});
    }
  }

  function rememberTravelerSighting(a,e,target,other,place,clock) {
    const memory=(a.witnessMemory ||= []);
    const index=memory.findIndex(lead=>entryMatches(lead.target,other)&&lead.place===place.place&&
      lead.region===place.region&&clock-lead.at<30);
    if(index>=0){
      const [lead]=memory.splice(index,1);
      lead.at=clock;
      memory.push(lead);
      return;
    }
    const result=host.humanIntent(e,target,'sighting',{region:place.region,place:place.place,detail:'seen'});
    const lead=result?.lead||result;
    if(!lead?.id)return;
    if(memory.length===3)memory.shift();
    memory.push({id:lead.id,target:{id:other.id,life:other.life},at:clock,region:place.region,
      place:place.place,detail:'seen'});
  }

  function entryMatches(entry,ref) {
    return entry?.id===ref.id&&entry.life===ref.life;
  }

  const murdererTaunts = {
    honorable:'You’re too green for me. At level 10, some of my kind will call you fair game.',
    duelist:'You couldn’t give me much of a fight yet. At level 10, you’re fair game.',
    bloodthirsty:'You’re barely worth drawing steel for. At level 10, you’re fair game.',
    bully:'You’re wasting my time, pup. At level 10, you’re fair game.',
    opportunist:'I’ve got better ways to spend the afternoon. At level 10, you’re fair game.'
  };

  function travelerMurdererTaunt(view,e,look,player) {
    if(!player || !CriminalLaw.murderProtected(player.level) || e.quarry ||
        Math.hypot(e.fx-P.fx,e.fy-P.fy)>5)return;
    const now=view.roster.clock, previous=e.murdererTauntContact;
    if(entryMatches(previous,player) && now-previous.at<8){previous.at=now;return;}
    if(host.humanFacts?.(e,null)?.protected)return;
    const line=murdererTaunts[look.archetype]||murdererTaunts.opportunist;
    if(showMurdererTaunt(e,line))e.murdererTauntContact={id:player.id,life:player.life,at:now};
  }

  function facesTraveler(person,other){
    const direction=person===P ? Object.keys(FACING_D8)[P.d8]||P.dir : person.dir;
    const vector=DIRV[direction];
    if(!vector)return false;
    const dx=other.fx-person.fx,dy=other.fy-person.fy;
    return vector[0]*dx+vector[1]*dy>.55*Math.hypot(dx,dy)*Math.hypot(...vector);
  }
  function travelerTheftRisk(thief,victim){
    const sees=(w,r)=>!w.dead&&!w.dying&&!w.hidden&&w!==victim&&w!==thief&&
      (w.venueFloor||null)===(thief.venueFloor||null)&&
      Math.hypot(thief.fx-w.fx,thief.fy-w.fy)<=r&&clearSight(w.fx,w.fy,thief.fx,thief.fy);
    const watch=map===world&&Array.from(world.townWatch?.values()||[]).some(w=>sees(w,8));
    let witnesses=0;
    for(const other of map.ents){
      if((other.adventurer||['folk','resident','traveller','banker','stallkeep','shopkeep'].includes(other.kind))&&
         sees(other,6)&&++witnesses>=5)break;
    }
    return {watch,witnesses,behind:thief===P?behind(victim):facesTraveler(victim,{fx:2*victim.fx-thief.fx,fy:2*victim.fy-thief.fy})};
  }

  function thiefOpportunity(view,a,rt,e,law,options){
    const clock=view.roster.clock, day=host.townTime().absoluteDay;
    const threat=options.find(o=>o.other.standing==='murderer'||
      law.incidents.some(i=>i.crime==='attack'&&i.until>law.clock&&entryMatches(i.attacker,o.other)));
    if(threat){
      travelerEngage(view,rt,threat,{flee:true,avoid:true,until:clock+6});
      return;
    }
    if(rt.engagement || rt.route[a.leg]?.intent!=='theft'||e.mounted||a.returning||
       (rt.observeAfter||0)>clock||!Pickpockets.available(a,day,clock,law))return;
    rt.observeAfter=clock+25+Math.random()*35;
    const candidates=[];
    for(const o of options){
      const person=o.target||P;
      if(!['adventurer','hunter','player','bandit'].includes(o.other.role)||person.tx!=null||person.moving||
         !Pickpockets.canTry(a,day,clock,law,o.other)||host.humanFacts(e,o.target).protected)continue;
      const distance=Math.hypot(e.fx-person.fx,e.fy-person.fy);
      if(distance>7||o.other.level>rt.look.level+20)continue;
      const risk=travelerTheftRisk(e,person);
      if(risk.watch||risk.witnesses>3)continue;
      const score=8-distance+(risk.behind?2:0)-risk.witnesses+(person.quarry||person.adventurer?.returning?4:0);
      candidates.push({o,score});
    }
    const best=candidates.sort((x,y)=>y.score-x.score)[0];
    if(!best||Math.random()>(best.o.target?.adventurer?.returning ? .75 : .38))return;
    travelerEngage(view,rt,best.o,{action:'case',until:clock+35});
    Object.assign(rt.engagement,{observe:5+Math.random()*10,origin:pointOf(best.o.target||P)});
    e.mounted=false;
    pauseTravelerRoute(rt);
  }

  function caseTraveler(view,a,rt,e,target,ref,dt){
    const job=rt.engagement, person=target||P, clock=view.roster.clock;
    if(view.scene!==a.scene||!travelerSight(e,target)||person.moving||person.tx!=null||
       person.x!==job.origin[0]||person.y!==job.origin[1]||host.humanFacts(e,target).protected)return false;
    if(e.tx!=null){
      combatMove(e,null,dt,ActorRig.speed(false),false);
      if(e.tx==null)a.at=pointOf(e);
      return true;
    }
    faceActor(e,person.x-e.x,person.y-e.y);
    if((job.observe-=dt)>0)return true;
    if(Math.hypot(e.fx-person.fx,e.fy-person.fy)>1.45){
      if(job.phase)return false;
      return travelerWalkTo(a,rt,e,pointOf(person),dt,ActorRig.speed(false));
    }
    if(facesTraveler(person,e))return false;
    if(!job.phase){
      job.phase='snoop';
      job.remaining=2+Math.random()*2;
    }
    if((job.remaining-=dt)>0)return true;
    const risk=travelerTheftRisk(e,person);
    if(risk.watch||risk.witnesses>3)return false;
    const result=host.humanIntent(e,target,job.phase,{victim:ref,risk,choice:job.choice});
    if(result?.choice&&job.phase==='snoop'){
      job.choice=result.choice;
      job.phase='theft';
      job.remaining=2+Math.random()*2;
      return true;
    }
    if(result?.notice){
      travelerRetreat(a,rt,e);
      travelerEngage(view,rt,{target,other:ref},{flee:true,avoid:true,until:clock+10});
      return true;
    }
    return false;
  }


  function travelerPerception(view,a,rt,e) {
    const current=host.humanLaw?.(),ref=host.humanRef?.(e);
    if(!current||!ref||ref.dead||!host.humanIntent)return;
    if(rt.look.role==='adventurer' && a.crimeMemory?.length){
      const watch=Array.from(world.townWatch?.values()||[]).find(guard=>!guard.dead&&travelerSight(e,guard));
      if(watch)host.humanIntent(e,watch,'deliver report');
    }
    const nearby=[...view.actors.values()].filter(target=>target!==e&&travelerSight(e,target));
    if(travelerSight(e,null))nearby.push(null);
    const options=nearby.flatMap(target=>{
      const other=host.humanRef(target);
      return other&&!other.dead?[{other,target}]:[];
    });
    for(const entry of Object.values(current.incidents||{})){
      if(!entryMatches(entry.victim,ref)||entry.until<=current.clock)continue;
      const enemy=options.find(value=>entryMatches(entry.attacker,value.other));
      if(!enemy)continue;
      const flee=rt.look.role==='thief'||a.hp/rt.look.hp<=Adventurers.fightThreshold(rt.look,enemy.other.level);
      travelerEngage(view,rt,enemy,{flee,until:entry.until});
      return;
    }
    const role=rt.look.role;
    if(map===world&&world.townWatch&&['murderer','thief','bandit'].includes(role)){
      const pursuer=Array.from(world.townWatch.values()).find(g=>!g.dead&&
        entryMatches(g.watchEngaged?.victim,ref)&&travelerSight(e,g));
      if(pursuer){
        rt.engagement=null;
        rt.evading=pursuer;
        return;
      }
      rt.evading=null;
    }
    if(e.humanHostile){
      const provoked=options.find(o=>entryMatches(e.humanHostile.target,o.other));
      if(provoked && e.humanHostile.until>current.clock && !host.humanFacts?.(e,provoked.target)?.protected){
        travelerEngage(view,rt,provoked,{action:'attack',until:view.roster.clock+Math.min(25,e.humanHostile.until-current.clock)});
        return;
      }
      if(e.humanHostile.until<=current.clock)e.humanHostile=null;
    }
    if(role==='thief'){
      thiefOpportunity(view,a,rt,e,current,options);
      return;
    }
    if(role==='bandit' && !rt.engagement){
      const refused=current.demands.find(d=>entryMatches(d.bandit,ref) &&
        ['fight','flight'].includes(d.result) && d.until>current.clock);
      const target=refused && options.find(o=>entryMatches(refused.victim,o.other)&&!CriminalLaw.murderProtected(o.other.level));
      if(target && !host.humanFacts?.(e,target.target)?.protected){
        travelerEngage(view,rt,target,{action:'attack',until:view.roster.clock+18});
        return;
      }
    }
    if(role==='adventurer'){
      travelerWitness(view,a,rt,e,current,ref,options);
      return;
    }
    if(rt.engagement)return;
    const privateConflict=e.blackwakeSuspicion>=1 && Object.values(current.incidents||{}).find(entry=>
      entryMatches(entry.attacker,ref)&&entry.until>current.clock&&entry.victim?.id===host.humanRef(null)?.id);
    const player=privateConflict&&options.find(value=>entryMatches(privateConflict.victim,value.other));
    if(player){
      travelerEngage(view,rt,player,{action:'attack',until:view.roster.clock+18});
      return;
    }
    if(role==='murderer')travelerMurdererTaunt(view,e,rt.look,options.find(o=>o.target===null)?.other);
    if(role==='bandit'){
      const demand=Object.values(current.demands||{}).find(entry=>entryMatches(entry.bandit,ref)&&
        ['fight','flight'].includes(entry.result)&&entry.until>current.clock&&entry.id!==rt.respondedDemand);
      const victim=demand&&options.find(value=>entryMatches(demand.victim,value.other)&&!CriminalLaw.murderProtected(value.other.level));
      if(victim&&!host.humanFacts?.(e,victim.target)?.protected){
        rt.respondedDemand=demand.id;
        travelerEngage(view,rt,victim,{action:'attack',until:view.roster.clock+18});
        return;
      }
    }
    const intent=rt.route[a.leg]?.intent||rt.route[a.leg-1]?.intent;
    const hunting=role==='murderer'&&intent==='huntPeople';
    if(role==='murderer'&&(!hunting||!map.dungeonFloor&&Geography.inTown(e.x,e.y,1)))return;
    if(role==='bandit'&&(a.scene||Geography.inTown(e.x,e.y,2)))return;
    const candidate=options.filter(({other,target})=>{
      const facts=host.humanFacts?.(e,target);
      if(!facts||facts.protected)return false;
      if(role==='hunter')return !!facts.warrant;
      if((hunting || role==='bandit') && CriminalLaw.murderProtected(other.level))return false;
      if(role==='bandit'&&candidateDemand(current,ref,other))return false;
      if(['thief','bandit','murderer'].includes(other.role)){
        return hunting && other.role!=='murderer' && Adventurers.roll(a,1000+Number(other.id.slice(2)))<.18;
      }
      return ['player','adventurer','hunter'].includes(other.role);
    }).sort((first,second)=>walkDistance(pointOf(first.target||P),pointOf(e))-
      walkDistance(pointOf(second.target||P),pointOf(e)))[0];
    if(!candidate)return;
    const past=(a.targetMemory||[]).filter(entry=>entry.until>view.roster.clock);
    if(past.some(entry=>entry.person===candidate.other.id))return;
    if(role==='bandit'&&candidate.other.level<rt.look.level-20&&Adventurers.roll(a,347)<.88)return;
    a.targetMemory=[...past,{person:candidate.other.id,until:view.roster.clock+80}].slice(-4);
    if(hunting&&Math.random()>=Adventurers.murderChance(rt.look,candidate.other.level))return;
    travelerEngage(view,rt,candidate,{action:role==='bandit'?'shakedown':'attack',
      until:view.roster.clock+18});
  }

  function candidateDemand(current,ref,target) {
    return Object.values(current.demands||{}).some(entry=>entryMatches(entry.bandit,ref)&&
      entryMatches(entry.victim,target)&&entry.until>current.clock);
  }

  function travelerHumanStep(view,a,rt,e,dt) {
    rt.pathRefresh=Math.max(0,(rt.pathRefresh||0)-dt);
    if((rt.perceptionAt??0)<=view.roster.clock){
      rt.perceptionAt=view.roster.clock+1+Adventurers.roll(a,331);
      travelerPerception(view,a,rt,e);
    }
    if(rt.evading){
      if(rt.evading.watchEngaged&&!rt.evading.dead&&map===world&&
          travelerEscape(a,rt,e,rt.evading,dt))return true;
      rt.evading=null;
      e.humanFleeing=false;
    }
    const engagement=rt.engagement;
    if(engagement){
      const {target}=engagement,ref=host.humanRef?.(target),person=target||P;
      const loaded=!target||view.actors.get(target.adventurer?.id)===target;
      if(ref&&entryMatches(engagement,ref)&&!ref.dead&&loaded&&!(engagement.until<=view.roster.clock)){
        if(engagement.action==='case'){
          if(caseTraveler(view,a,rt,e,target,ref,dt))return true;
          rt.observeAfter=view.roster.clock+90;
        }else if(engagement.action==='shakedown'){
          if(travelerSight(e,target)){
            if(Math.hypot(e.fx-person.fx,e.fy-person.fy)>1.8)
              return travelerWalkTo(a,rt,e,pointOf(person),dt,ActorRig.speed(false));
            if(!target && engagement.action==='shakedown' && !viewSettled())return true;
            const result=host.humanIntent(e,target,engagement.action);
            if(['fight','flight'].includes(result?.result)){
              travelerEngage(view,rt,{target,other:ref},{action:'attack',until:view.roster.clock+18});
              return true;
            }
          }
        }else if(travelerFight(view,a,rt,e,target,dt))return true;
      }
      rt.engagement=null;
      e.humanFleeing=false;
      pauseTravelerRoute(rt);
    }
    if(rt.look.homeSite==='blackwake'&&e.blackwakeSuspicion>=.5&&travelerSight(e,null)&&
      Math.hypot(P.fx-e.fx,P.fy-e.fy)>3){
      return travelerWalkTo(a,rt,e,pointOf(P),dt,ActorRig.speed(false));
    }
    if(rt.tipUntil>view.roster.clock&&rt.nextTip>view.roster.clock&&travelerSight(e,null)&&
      Math.hypot(e.fx-P.fx,e.fy-P.fy)>1.35){
      return travelerWalkTo(a,rt,e,pointOf(P),dt,ActorRig.speed(false));
    }
    if(rt.look.role==='adventurer'&&['heroic','helpful','cowardly'].includes(rt.look.altruism)&&
      (rt.nextTip||0)<=view.roster.clock&&travelerSight(e,null)){
      rt.nextTip=view.roster.clock+2;
      const contract=host.humanContract?.();
      if(contract){
        const result=host.humanIntent?.(e,null,'tip',{target:contract.target,
          distance:Math.hypot(e.fx-P.fx,e.fy-P.fy)});
        if(result?.approach){
          travelerRelease(e);
          pauseTravelerRoute(rt);
          if(!rt.tipUntil)rt.tipUntil=view.roster.clock+5;
          if(rt.tipUntil<=view.roster.clock){rt.tipUntil=0;rt.nextTip=view.roster.clock+20;return false;}
          return travelerWalkTo(a,rt,e,pointOf(P),dt,ActorRig.speed(false));
        }
        rt.tipUntil=0;
      }
    }
    return false;
  }

  function adventurersChangingScene(next,x,y) {
    const view=adventurerView;
    if(!view||view.map!==map||map===next||!P)return;
    const destination=sceneNumber(next), source=sceneNumber(map);
    const safe=Adventurers.scene(1,0);
    if(destination===safe||source===safe||destination<0){
      for(const e of view.actors.values()){
        const a=e.adventurer;
        if(a.pursuit?.uid===host.adventurerTarget?.())a.pursuit=null;
        const rt=view.runtime.get(a.id);
        if(rt?.engagement?.target===null)rt.engagement=null;
      }
      return;
    }
    if(destination<0||source<0)return;
    const portal=map.ents.find(e=>walkDistance(pointOf(e),pointOf(P))<=5&&
      (source===0?e.kind==='stairs'&&Adventurers.scene(e.r,0)===destination:
        e.kind==='dtravel'&&(e.to<0?0:Adventurers.scene(map.r,e.to))===destination));
    if(!portal)return;
    for(const e of view.actors.values()){
      const a=e.adventurer;
      if(a.pursuit?.uid!==host.adventurerTarget?.()||walkDistance(pointOf(e),pointOf(portal))>7)continue;
      const at=adventurerPoint(next,[x,y],4,(xx,yy)=>next.occ.has(yy*next.w+xx));
      if(!at)continue;
      a.scene=destination;
      a.at=at;
      view.runtime.get(a.id).path=null;
    }
  }

  function stepTraveler(view,a,dt,e) {
    if(restingTravelers.get(a)?.visit==='poker'&&(!a.wait||!a.hp||a.pursuit||a.lodged)){
      restingTravelers.delete(a);
      endPokerVisit(a);
    }
    if(e?.travelerActivity&&(!a.wait||!a.hp||a.pursuit||e.tx!=null||e.chase))endTownVisit(e);
    if(e?.travelerActivity==='forage'&&e.travelerFocus?.depleted){
      endTownVisit(e);
      a.wait=Math.min(a.wait,2);
    }
    if(!a.hp){
      if(a.event?.kind!=='death')travelerDeath(view,a,e);
      a.wait=Math.max(0,a.wait-dt);
      if(a.corpse){
        a.corpse.seconds=Math.max(0,a.corpse.seconds-dt);
        if(!a.corpse.seconds){
          delete a.corpse;
          a.body=false;
          const body=view.bodies.get(a.id);
          if(body){
            travelerRemove(view,map,a,body);
            view.bodies.delete(a.id);
          }
        }
      }
      if(a.body)travelerBody(view,a);
      if(!a.wait){
        const body=view.bodies.get(a.id);
        if(body)travelerRemove(view,map,a,body);
        view.bodies.delete(a.id);
        view.roster.people[a.id]=Adventurers.respawn(a);
      }
      return;
    }
    const firstHunt=!a.at&&a.id<Adventurers.lawfulCount&&!a.life&&[3,6,7,8,10,12,14,15].includes(a.id%16);
    if(!e&&(a.lodged||!a.at&&!firstHunt)){
      const look=view.runtime.get(a.id)?.look||Adventurers.describe(a);
      if(!travelerOut(view,a,look)){
        a.wait=Math.max(0,a.wait-dt);
        if(a.homeRest>0)a.homeRest=Math.max(0,a.homeRest-dt);
        return;
      }
      delete a.lodged;
    }
    const rt=travelerRuntime(view,a,!e&&!a.voyage);
    if(!rt)return;
    if(a.voyage){
      advanceTravelerVoyage(view,a,rt,dt);
      return;
    }
    if(!a.at){
      const fallback=adventurerRegions()[rt.look.region];
      const home=rt.look.homeSite==='blackwake'&&world.blackwakeTraveler ? {square:world.blackwakeTraveler.home} : fallback;
      const slot=a.id%16, angle=slot*Math.PI/8;
      const start=[home.square[0]+Math.round(Math.cos(angle)*5),home.square[1]+Math.round(Math.sin(angle)*5)];
      a.at=rt.homeAt?.slice()||adventurerPoint(world,start,4,(x,y)=>!chartRouteOpen(world,x,y))||home.square.slice();
      if(!firstHunt&&rt.look.role==='adventurer'&&rt.homeAt){
        // Someone is already heading to market while others are still
        // deciding to leave. Avoid a common timer on first entering town.
        const early=slot===0||slot===4;
        a.wait=early?2+slot*3+9*Adventurers.roll(a,526):
          Math.max(a.wait,20+((slot*7)%13)*9+24*Adventurers.roll(a,526));
      }
      // Some people are already out on their first trip when this world opens.
      if(firstHunt){
        const index=rt.route.findIndex(s=>s.action==='hunt');
        if(index>=0){
          const first=rt.route[index];
          a.leg=index;
          a.scene=first.scene;
          a.at=first.at.slice();
          a.wait+=((slot*7)%16)*6+12*Adventurers.roll(a,529);
        }
      }
    }
    const stop=rt.route[a.leg];
    if(a.homeRest>0){
      a.homeRest=Math.max(0,a.homeRest-dt);
    }
    if(a.rb&&a.landing&&a.wait<=0){
      a.at=adventurerPoint(world,a.landing,5,(x,y)=>!chartRouteOpen(world,x,y))||a.at;
      a.rb=false;
      delete a.landing;
      rt.path=null;
      rt.landing=null;
      if(e)travelerRemove(view,map,a,e);
      travelerEvent(view.roster,a,'ferry',!!e);
      return;
    }
    if(a.pursuit){
      if(view.roster.clock>=a.pursuit.until){
        a.pursuit=null;
        if(e){e.chase=0;e.npcRun=false;}
        travelerRetreat(a,rt,e);
        travelerEvent(view.roster,a,'gave up',!!e);
        return;
      }else if(a.pursuit.uid===host.adventurerTarget?.()){
        if(e)travelerPursuit(view,a,rt,e,dt);
        return;
      }
    }
    if(e&&e.chase){e.chase=0;e.npcRun=false;}
    if(e&&travelerHumanStep(view,a,rt,e,dt)){
      if(e.travelerActivity)endTownVisit(e);
      return;
    }
    if(!stop||stop.scene!==a.scene){
      if(a.scene){
        const d=adventurerDungeon(a.scene), portal=d.portals.find(p=>p.to===d.f-1);
        if(portal){
          travelerWalk(view,a,rt,{scene:a.scene,at:adventurerPortalPoint(d,portal),action:'stairs',
            portal,next:d.f?a.scene-1:0,outside:adventurerRegions()[d.r].entry},e,dt);
        }
      }else{
        a.trip++;a.leg=0;a.returning=false;rt.path=null;
      }
      return;
    }
    if(e){
      e.rest=Math.max(0,e.rest-dt);
      if(e.tx!=null){
        const walking=!e.quarry&&!e.toCollect;
        const town=!a.scene&&Geography.inTown(e.x,e.y,1);
        const speed=e.mounted?4.3:town?ActorRig.speed(false):a.hunt||e.toCollect?2.75:
          !a.scene?3.25:a.returning?2.9:rt.style.speed;
        combatMove(e,null,dt,speed,!walking||!!e.mounted);
        if(e.tx==null)a.at=pointOf(e);
        return;
      }
      const indoor=map.landmarkProximity?.has(e.y*map.w+e.x);
      e.mounted=rt.look.mounted&&!a.scene&&!a.hunt&&!e.toCollect&&!e.travelerActivity&&!indoor&&!Geography.inTown(e.x,e.y,1)&&
        (stop.action!=='enter'||walkDistance(pointOf(e),stop.at)>4);
      if(e.rest>0)return;
      if(e.toCollect){travelerCollect(view,a,e,dt);return;}
    }
    if(a.wait>0){
      a.wait=Math.max(0,a.wait-dt);
      // The saved leg already points to the next destination. Keep facing
      // the person at this stop until it is actually time to leave.
      if(!a.wait){
        if(restingTravelers.get(a)?.visit==='poker')endPokerVisit(a);
        restingTravelers.delete(a);
        if(e?.travelerActivity)endTownVisit(e);
      }else if(e&&!a.scene&&!a.hunt&&rt.look.role==='adventurer'&&rt.look.homeSite!=='blackwake'&&
        Geography.inTown(e.x,e.y,1))travelerWatch(view,a,e);
      return;
    }
    // A resumed hunt can lose its approach when a fixture closes a route.
    if(a.hunt&&stop.action!=='hunt')a.hunt=0;
    if(a.hunt){
      travelerHunt(view,a,rt,stop,e,dt);
      return;
    }
    if(stop.action==='sell'&&!a.bag.some(g=>g.item||g.page||g.key==='hide')||stop.action==='bank'&&a.purse<=8&&!a.bag.length){
      travelerNext(a,rt);
      return;
    }
    if(!a.scene&&(stop.activity||stop.action==='rest'||stop.action==='sell'||stop.action==='bank'))
      planTownVisit(view,a,rt,stop);
    if(e&&stop.service&&walkDistance(pointOf(e),stop.at)<=1)faceActor(e,stop.service.x-e.x,stop.service.y-e.y);
    if(e&&walkDistance(pointOf(e),a.at)){
      a.at=pointOf(e);
      rt.path=null;
    }
    if(rt.look.homeSite==='blackwake'&&a.awaySince==null&&
      (!world.blackwake||!world.blackwake.townCells.has(a.at[1]*world.w+a.at[0]))) a.awaySince=view.roster.clock;
    travelerWalk(view,a,rt,stop,e,dt);
  }

  function stepAdventurers(dt) {
    if(!world||!host.combatEnabled?.()||locked||!host.combatRunning?.()||map.ship)return;
    const roster=host.adventurerRoster?.();
    if(!roster)return;
    const curr=sceneNumber(map),here=pointOf(P);
    const same=adventurerView?.roster===roster&&adventurerView.world===world;
    if(same){
      adventurerView.routeWork=0;
      adventurerView.routeStarts=0;
      finishRemoteWalks(adventurerView,dt,here);
    }else adventurerView?.pendingWalks?.[0]?.job?.cancel();
    if(!same||adventurerView.map!==map){
      const old=adventurerView;
      if(old)for(const [id,e] of old.actors)travelerRemove(old,old.map,{id},e);
      if(old)for(const [id,e] of old.bodies)travelerRemove(old,old.map,{id},e);
      adventurerView={map,roster,scene:curr,actors:new Map(),bodies:new Map(),runtime:same?old.runtime:new Map(),
        routeStats:same?old.routeStats:travelStats(),routeHistory:[],routeWork:0,routeStarts:0,
        elapsed:0,last:roster.people.map(()=>roster.clock),batch:0,world,pendingWalks:[]};
    }
    const view=adventurerView;
    roster.clock+=dt;
    const before=view.time;
    if(map===world&&world.streetHours)view.time=world.streetHours.time;
    else if(!(view.nextHourCheck>roster.clock)){
      view.time=host.townTime?.();
      view.nextHourCheck=roster.clock+1;
    }
    if(before&&view.time&&before!==view.time&&
      Math.abs((view.time.absoluteDay-before.absoluteDay)*1440+view.time.minuteOfDay-before.minuteOfDay)>30)
      restAfterTimeSkip(view);
    const sailed=new Set();
    const speedTick=(id,e)=>{const elapsed=roster.clock-view.last[id];view.last[id]=roster.clock;stepTraveler(view,roster.people[id],elapsed,e);};
    if(P.venueFloor)for(const [id,e] of view.actors)travelerRemove(view,map,{id},e);
    else if(curr>=0){
      for(const a of roster.people){
        if(a.lodged||typeof pokerSeated==='function'&&pokerSeated(a))continue;
        if(curr===0&&a.voyage&&walkDistance(a.voyage.at,here)<=32){
          speedTick(a.id,null);
          sailed.add(a.id);
          continue;
        }
        let e=view.actors.get(a.id);
        const close=a.scene===curr&&a.at&&!a.landing&&!a.voyage&&walkDistance(a.at,here)<TRAVEL_RADIUS+(e?8:0);
        if(!close&&e){travelerRemove(view,map,a,e);e=null;}
        if(!close)continue;
        if(!a.hp){
          if(e&&!e.dead)speedTick(a.id,e);
          continue;
        }
        const rt=travelerRuntime(view,a);
        if(!e){
          e=travelerActor(view,a,rt,e);
          pauseTravelerRoute(rt);
          view.last[a.id]=roster.clock-dt;
        }
        if(e)speedTick(a.id,e);
      }
    }
    view.elapsed+=dt;
    if(view.elapsed<TRAVEL_BATCH_SECONDS)return;
    view.elapsed=0;
    view.walkBatch={here,searches:0};
    for(let n=0;n<8;n++){
      const id=view.batch++%roster.people.length;
      if(!view.actors.has(id)&&!sailed.has(id))speedTick(id,null);
    }
    view.walkBatch=null;
    if(view.pendingWalks.length&&world.cartography.navigator.search)finishRemoteWalks(view,dt,here,true);
  }
