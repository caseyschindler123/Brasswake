  /* Scene adapters for the saved regional roster. Only nearby travelers get actors. */
  const TRAVEL_RADIUS = 20;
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
      const service=kind=>{
        const e=world.ents.find(e=>e.kind===kind&&e.r===r);
        const at=adventurerPoint(world,e&&pointOf(e),3,(x,y)=>
          !chartRouteOpen(world,x,y)||world.doorApproaches?.has(y*world.w+x));
        return at&&{at,e};
      };
      const camps=world.terr.filter(t=>t.r===r&&t.name&&t.name!=='The Green'&&!t.lair&&!t.stray&&t.hab&&t.n>0);
      camps.sort((a,b)=>walkDistance(pointOf(a),square)-walkDistance(pointOf(b),square));
      const fields=camps.slice(0,8).flatMap(camp=>{
        const at=adventurerPoint(world,pointOf(camp),8,(x,y)=>!chartRouteOpen(world,x,y));
        return at?[{camp,at}]:[];
      });
      const neighboring=Geography.roadLinks.filter(pair=>pair.includes(r)).map(pair=>pair.find(n=>n!==r));
      const ferry=world.ferries.filter(f=>f.from.r===r||f.to.r===r).map(f=>f.from.r===r?f.to.r:f.from.r);
      return {square,stall:service('stallkeep'),bank:service('banker'),inn:service('tavern'),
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
    planning.navigate=Navigation.create(w,h,(x,y)=>!solid[y*w+x]);
    planning.portals=layout.entities.filter(e=>e.kind==='dtravel');
    const entry=layout.entry;
    planning.targets=layout.entities.filter(e=>e.kind==='dmon'&&!e.tutorial&&!e.lieutenant&&!e.deepBoss)
      .map(e=>({e,dist:walkDistance(pointOf(e),entry)})).sort((a,b)=>a.dist-b.dist);
    expeditionMaps.set(id,planning);
    return planning;
  }

  function adventurerItinerary(a, look) {
    const towns=adventurerRegions(), home=towns[look.region], trip=Adventurers.outing(a,home.neighbors);
    const {destination:r,kind,floor}=trip, town=towns[r];
    const pick=(list,salt)=>list[Math.floor(Adventurers.roll(a,salt)*list.length)];
    const route=[];
    const stop=(scene,at,action,data={})=>{if(at)route.push({scene,at,action,...data});};
    stop(0,town.square,'pass');
    if(kind==='dungeon'&&town.entry){
      stop(0,town.entry,'enter',{next:Adventurers.scene(r,0)});
      for(let f=0;f<=floor;f++){
        const id=Adventurers.scene(r,f), d=adventurerDungeon(id);
        if(f===floor){
          const eligible=d.targets.filter(({e})=>adventurerRisk(look,e));
          // Favor a reachable opponent near the incoming end of this expedition.
          const candidates=eligible.slice(0,Math.min(5,eligible.length));
          for(const {e} of [pick(candidates,17),...candidates].filter(Boolean)){
            const at=adventurerPoint(d,pointOf(e),2,(x,y)=>x===e.x&&y===e.y);
            if(!at||!d.navigate.route(d.layout.entry,at))continue;
            stop(id,at,'hunt',{target:e});
            break;
          }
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
      const eligible=town.fields.filter(({camp})=>adventurerRisk(look,{inst:{tpl:camp.tpl}}));
      const field=pick(eligible.slice(0,a.trip===0?2:5),31);
      if(field)stop(0,field.at,'hunt',{target:field.camp});
      else stop(0,pick(town.points,42)?.at||town.fields[0]?.at,'look');
    }else if(kind==='explore'){
      const first=pick(town.fields.slice(0,5),133), second=pick(town.points,39);
      stop(0,first?.at,'look');
      stop(0,second?.at,'look');
    }else{
      stop(0,town.inn?.at,'look',{service:town.inn?.e});
      stop(0,town.stall?.at,'look',{service:town.stall?.e});
    }
    stop(0,home.stall?.at,'sell',{service:home.stall?.e});
    stop(0,home.bank?.at,'bank',{service:home.bank?.e});
    stop(0,home.square,'rest');
    return route;
  }

  function adventurerPortalPoint(d,e){
    return adventurerPoint(d,e.flight?.landing||[e.x,e.y+1],3) || d.layout.entry;
  }

  function adventurerRisk(look,e){
    const p=Dungeons.combatProfile(e);
    return !p.special&&p.hostile&&p.diff<=look.skill+8;
  }

  function travelerEvent(roster,a,kind, visible) {
    a.event={kind,time:roster.clock};
    if(visible)host.wildSettled?.();
  }

  function travelerActivity(e,txt) {
    floats.push({e,txt,col:'#f1ce86',born:performance.now(),t:0,dx:0});
  }

  function travelerRuntime(view,a){
    let rt=view.runtime.get(a.id);
    if(!rt||rt.life!==a.life||rt.trip!==a.trip){
      const look=Adventurers.describe(a);
      rt={life:a.life,trip:a.trip,look,route:adventurerItinerary(a,look)};
      view.runtime.set(a.id,rt);
    }
    return rt;
  }

  function travelerRelease(e) {
    if(!e)return;
    if(e.quarry?.npcHunter===e)e.quarry.npcHunter=null;
    e.quarry=null;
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
    if(rt)rt.path=null;
  }

  function travelerActor(view,a,rt,e){
    if(e)return e;
    const near=adventurerPoint(map,a.at,3,(x,y)=>blocked(x,y)||heroOverlaps(x,y));
    if(!near)return null;
    const {look}=rt;
    const loc=world.reg[near[1]*world.w+near[0]];
    e=addEnt(map,{kind:'adventurer',r:map.dungeon?map.r:loc||look.region,x:near[0],y:near[1],
      name:look.name,adventurer:a,outfit:look.outfit,carried:look.gear,mounted:false,solid:0,
      sub:look.mage?'Mage':'Warrior',wander:1,rest:0});
    view.actors.set(a.id,e);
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
      const beginnerFloor=stop.scene&&Adventurers.depth(stop.scene)===0&&rt.look.tier===0;
      a.hunt=a.hunt||(beginnerFloor?39:19)+Adventurers.roll(a,50)*22;
      return;
    }
    if(stop.action==='sell'){
      const gold=Adventurers.sell(a,host.adventurerWorth);
      if(gold&&e)travelerActivity(e,'Sold · '+gold+' gold');
      if(gold)travelerEvent(view.roster,a,'sold',!!e);
    }
    if(stop.action==='bank'){
      const {gold,stacks}=Adventurers.deposit(a);
      if((gold||stacks)&&e)travelerActivity(e,'Deposit');
      if(gold||stacks)travelerEvent(view.roster,a,'banked',!!e);
    }
    if(stop.action==='rest'){
      a.trip++;
      a.leg=0;
      a.returning=false;
      a.hp=rt.look.hp;
      a.mana=rt.look.mana;
      a.wait=14+Adventurers.roll(a,80)*45;
      rt.path=null;
      return;
    }
    a.wait=stop.action==='pass'?.5:2+Adventurers.roll(a,28+a.leg)*4;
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

  function travelerHunt(view,a,rt,stop,e,dt){
    const look=rt.look;
    a.hunt=Math.max(0,a.hunt-dt);
    if(a.hp<look.hp*(.06+Adventurers.roll(a,71)*.23)||a.bag.length>=Adventurers.capacity||!a.hunt){
      travelerRetreat(a,rt,e);
      return;
    }
    if(!e){
      if(a.rb)return;
      a.rb=true;
      const target=stop.target.inst||stop.target.species ? stop.target : {r:stop.target.r,inst:{tpl:stop.target.tpl}};
      if(!adventurerRisk(look,target))return;
      const chance=Adventurers.roll(a,50+a.leg);
      const profile=Dungeons.combatProfile(target);
      const cost=Math.round((9+profile.diff*.37)*(.75+chance));
      a.hp=Math.max(0,a.hp-cost);
      if(!a.hp)travelerDeath(view,a,null);
      else if(chance>.16)Adventurers.receive(a,host.adventurerLoot(target));
      return;
    }
    e.mounted=false;
    const available=foe=>foe?.kind==='mon'&&!foe.dead&&foe.dying==null&&!foe.tutorial&&!foe.lieutenant&&!foe.deepBoss&&
      !foe.inst?.lair&&!foe.busy&&!foe.engaged&&!foe.returning&&!foe.chase&&!host.combatSelected?.(foe)&&
      foe.combat?.phase!=='chase'&&!(foe.combat?.bleedTime>0)&&
      (!foe.npcHunter||foe.npcHunter===e)&&adventurerRisk(look,foe)&&
      (a.scene?walkDistance(pointOf(foe),stop.at)<18:foe.terr===stop.target);
    let foe=e.quarry;
    if(!available(foe)){
      travelerRelease(e);
      foe=null;
      let nearest=13;
      for(const other of map.ents){
        if(!available(other))continue;
        const distance=Math.hypot(other.fx-e.fx,other.fy-e.fy);
        if(distance<nearest&&clearSight(e.fx,e.fy,other.fx,other.fy)){nearest=distance;foe=other;}
      }
      if(foe){a.rb=true;e.quarry=foe;foe.npcHunter=e;e.nextHit=.35;e.nextCounter=.8;}
    }
    if(!foe){
      rt.scout=(rt.scout||0)-dt;
      if(rt.scout<=0){
        const spots=D4.filter(([dx,dy])=>npcStepClear(e,dx,dy)&&walkDistance([e.x+dx,e.y+dy],stop.at)<6);
        const turn=spots.find(([dx,dy])=>e.dir===LiveCombat.heading(dx,dy))||spots[0];
        if(turn)combatMove(e,[e.x+turn[0],e.y+turn[1]],dt,2.3);
        rt.scout=1.2+Math.random()*1.6;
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
    }else if(e.nextHit<=0){
      const state=combatState(foe);
      if(!state)return;
      faceActor(e,foe.x-e.x,foe.y-e.y);
      const damage=Math.round((11+look.skill*.22)*(casting?1.3:1)*(.82+Math.random()*.36));
      if(casting)a.mana-=7;
      FX.swing(e,foe,casting?'spell':'hit');
      FX.hit(foe,'−'+damage,casting?'#a4d8ff':'#e8be8a');
      host.wildDamage?.(foe,state,damage);
      state.hp=Math.max(0,state.hp-damage);
      e.nextHit=casting?1.6:1;
      if(state.hp<=0&&(!a.scene||host.adventurerDefeat?.(foe))){
        const loot=host.adventurerLoot(foe,state.profile);
        corpse(foe,loot);
        e.toCollect=foe;
        e.quarry=null;
        foe.npcHunter=null;
        a.hunt=Math.max(a.hunt,12);
        travelerEvent(view.roster,a,'kill',true);
        return;
      }
    }
    if(foe.tx!=null)return;
    if(distance<=1.5&&sight){
      if(e.nextCounter>0)return;
      const profile=Dungeons.combatProfile(foe);
      const damage=Math.round((5+profile.diff*.23)*(look.mage?1.25:1)*(.65+Math.random()*.95));
      faceActor(foe,e.x-foe.x,e.y-foe.y);
      FX.swing(foe,e,'hit');FX.hit(e,'−'+damage,'#e8be8a');
      a.hp=Math.max(0,a.hp-damage);
      e.nextCounter=1.35;
      if(!a.hp)travelerDeath(view,a,e);
    }else if(e.nextCounter<=0){
      const next=LiveCombat.pathStep(pointOf(foe),pointOf(e),(x,y)=>
        blocked(x,y,foe)||heroOverlaps(x,y),{range:1.01,maxNodes:140,edgeClear:creatureEdgeClear});
      if(next)combatMove(foe,next,dt,2.65);
    }
  }

  function travelerDeath(view,a,e) {
    a.wait=180;
    a.body=!!e;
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
    e.decay=a.wait;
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
    Adventurers.receive(a,body.loot||{});
    for(const key of Object.keys(body.loot||{}))delete body.loot[key];
    emptied(body);
    e.toCollect=null;e.collectWait=0;
    e.rest=1.6;
    const rt=view.runtime.get(a.id);
    rt.harvested=(rt.harvested||0)+1;
    if(rt.harvested>=2)travelerRetreat(a,rt,e);
    travelerActivity(e,'Loot collected');
    travelerEvent(view.roster,a,'collected',true);
  }

  function travelerPath(a,stop,rt) {
    const d=a.scene?adventurerDungeon(a.scene):null;
    const nav=d?d.navigate:world.cartography.navigator;
    const ferry=d?[]:world.cartography.ferryLinks;
    const result=nav.route(a.at,stop.at,ferry,d?5000:25000,{rejectEnclosedGoal:!d});
    if(!result)return null;
    const path=result.path.slice(1);
    if(result.boarding){
      const link=ferry.find(f=>f.id===result.boarding.route);
      rt.landing=link[result.boarding.side==='from'?'to':'from'];
    }else rt.landing=null;
    return path;
  }

  function travelerWalk(view,a,rt,stop,e,dt){
    const speed=e?.mounted ? 4.3 : a.scene?2.9:3.25;
    const distance=walkDistance(a.at,stop.at);
    const radius=stop.action==='pass'||stop.action==='rest'?2:stop.action==='hunt'?1:0;
    if(distance<=radius){
      rt.landing=null;
      travelerArrival(view,a,rt,stop,e);
      return;
    }
    if(!rt.path){
      rt.path=travelerPath(a,stop,rt);
      if(!rt.path){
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
        if(!a.rb){a.rb=true;a.wait=6;rt.path=[];return;}
        a.at=rt.landing.slice();a.rb=false;
        if(e)travelerRemove(view,map,a,e);
        travelerEvent(view.roster,a,'ferry',!!e);
      }else travelerArrival(view,a,rt,stop,e);
      return;
    }
    if(e){
      rt.credit=0;
      const next=rt.path[0];
      if(!npcStepClear(e,next[0]-e.x,next[1]-e.y)){
        rt.blocked=(rt.blocked||0)+dt;
        if(rt.blocked<.55)return;
        const alternate=LiveCombat.pathStep(pointOf(e),rt.path[Math.min(5,rt.path.length-1)],
          (x,y)=>blocked(x,y,e)||heroOverlaps(x,y),{range:0,maxNodes:90,edgeClear:creatureEdgeClear});
        if(alternate){rt.path=null;combatMove(e,alternate,dt,speed);}
        else if(rt.blocked>3.5){rt.path=null;rt.blocked=0;a.wait=.75;}
        return;
      }
      rt.blocked=0;
      rt.path.shift();
      combatMove(e,next,dt,speed);
      return;
    }
    rt.credit=(rt.credit||0)+dt*speed;
    while(rt.credit>=1&&rt.path.length){
      a.at=rt.path.shift();
      rt.credit--;
    }
  }

  function travelerPursuit(view,a,rt,e,dt) {
    travelerRelease(e);
    rt.path=null;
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

  function adventurersChangingScene(next,x,y) {
    const view=adventurerView;
    if(!view||view.map!==map||map===next||!P)return;
    const destination=sceneNumber(next), source=sceneNumber(map);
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
    if(!a.hp){
      a.wait=Math.max(0,a.wait-dt);
      travelerBody(view,a);
      if(!a.wait){
        view.bodies.delete(a.id);
        view.roster.people[a.id]=Adventurers.fresh(a.id,a.seed,a.life+1);
      }
      return;
    }
    const rt=travelerRuntime(view,a);
    if(!a.at){
      const home=adventurerRegions()[rt.look.region],slot=a.id%16, angle=slot*Math.PI/8;
      const start=[home.square[0]+Math.round(Math.cos(angle)*5),home.square[1]+Math.round(Math.sin(angle)*5)];
      a.at=adventurerPoint(world,start,4,(x,y)=>!chartRouteOpen(world,x,y))||home.square.slice();
      // Some people are already out on their first trip when this world opens.
      if(!a.life&&[3,6,7,8,10,12,14,15].includes(slot)){
        const index=rt.route.findIndex(s=>s.action==='hunt');
        if(index>=0){
          const first=rt.route[index];
          a.leg=index;
          a.scene=first.scene;
          a.at=first.scene?adventurerDungeon(first.scene).layout.entry.slice():first.at.slice();
        }
      }
    }
    const stop=rt.route[a.leg];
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
        combatMove(e,null,dt,e.mounted?4.3:2.9);
        if(e.tx==null)a.at=pointOf(e);
        return;
      }
      const indoor=map.landmarkProximity?.has(e.y*map.w+e.x);
      e.mounted=rt.look.mounted&&!a.scene&&!a.hunt&&!e.toCollect&&!indoor&&!Geography.inTown(e.x,e.y,1)&&
        (stop.action!=='enter'||walkDistance(pointOf(e),stop.at)>4);
      if(e.rest>0)return;
      if(e.toCollect){travelerCollect(view,a,e,dt);return;}
    }
    if(a.wait>0){
      a.wait=Math.max(0,a.wait-dt);
      if(e&&stop.service)faceActor(e,stop.service.x-e.x,stop.service.y-e.y);
      return;
    }
    if(a.hunt){
      travelerHunt(view,a,rt,stop,e,dt);
      return;
    }
    if(stop.action==='sell'&&!a.bag.some(g=>g.item||g.key==='hide')||stop.action==='bank'&&a.purse<=8&&!a.bag.length){
      travelerNext(a,rt);
      return;
    }
    if(e&&stop.service&&walkDistance(pointOf(e),stop.at)<=1)faceActor(e,stop.service.x-e.x,stop.service.y-e.y);
    if(e&&walkDistance(pointOf(e),a.at)){
      a.at=pointOf(e);
      rt.path=null;
    }
    travelerWalk(view,a,rt,stop,e,dt);
  }

  function stepAdventurers(dt) {
    if(!world||!host.combatEnabled?.()||locked||!host.combatRunning?.()||map.ship)return;
    const roster=host.adventurerRoster?.();
    if(!roster)return;
    const curr=sceneNumber(map);
    if(!adventurerView||adventurerView.map!==map||adventurerView.roster!==roster){
      const old=adventurerView;
      if(old)for(const [id,e] of old.actors)travelerRemove(old,old.map,{id},e);
      if(old?.map===map&&old.roster!==roster)for(const [id,e] of old.bodies)travelerRemove(old,old.map,{id},e);
      adventurerView={map,roster,scene:curr,actors:new Map(),bodies:new Map(),runtime:old?.roster===roster?old.runtime:new Map(),
        elapsed:0,last:roster.people.map(()=>roster.clock),batch:0};
    }
    const view=adventurerView;
    roster.clock+=dt;
    const speedTick=(id,e)=>{const elapsed=roster.clock-view.last[id];view.last[id]=roster.clock;stepTraveler(view,roster.people[id],elapsed,e);};
    if(P.venueFloor)for(const [id,e] of view.actors)travelerRemove(view,map,{id},e);
    else if(curr>=0){
      for(const a of roster.people){
        let e=view.actors.get(a.id);
        const close=a.scene===curr&&a.at&&walkDistance(a.at,[P.x,P.y])<TRAVEL_RADIUS+(e?8:0);
        if(!close&&e){travelerRemove(view,map,a,e);e=null;}
        if(!close||!a.hp)continue;
        const rt=travelerRuntime(view,a);
        if(!e){
          e=travelerActor(view,a,rt,e);
          rt.path=null;
          view.last[a.id]=roster.clock-dt;
        }
        if(e)speedTick(a.id,e);
      }
    }
    view.elapsed+=dt;
    if(view.elapsed<.075)return;
    view.elapsed=0;
    for(let n=0;n<8;n++){
      const id=view.batch++%roster.people.length;
      if(!view.actors.has(id))speedTick(id,null);
    }
  }
