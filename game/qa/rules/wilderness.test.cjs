'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Population = require('../../src/wilderness_population');
const Species = require('../../src/wilderness_species');
const Families = require('../../src/wilderness_groups');
const Calendar = require('../../src/world_calendar');
const Farm = require('../../src/farm');
const Field = require('../../src/farm_field');
const Guide = require('../../src/field_journal');
const Worlds = require('../../src/character_worlds');
const Snapshots = require('../../src/progression_snapshots');
const {account} = require('../continuity/data.cjs');

Guide.installWilderness(Species);

// A synthetic public road, one blocked strip, fields on the western half,
// woods to the east and an existing authored encounter beside the road.
function survey() {
  const w=768, h=96, n=w*h;
  const m={
    w,h,b:new Uint8Array(n).fill(1),fo:new Uint8Array(n),reg:new Uint8Array(n).fill(4),
    t:new Uint8Array(n),pal:{2:{liquid:'lava'}},terr:[{x:395,y:48}],
    worldRouteLedger:new Map([['inland',{id:'inland',kind:'towns',
      path:Array.from({length:w},(_,i)=>[i,48])}]])
  };
  for(let y=0;y<h;y++)m.fo.fill(1,y*w+w/2,(y+1)*w);
  return m;
}
const legal=(x,y)=>y!==48 && (x<312||x>350);
const enemies=(region,hab)=>region===4&&hab==='forest'?['b403']:[];
const fit=(m,seed,extra)=>Population.fit(m,{seed,legal,roster:Species.forRegion,enemies,...extra});

test('a surveyed road retains its authored encounter while filling legal verges across seeds',()=>{
  const m=survey();
  const first=fit(m,51);
  assert.deepEqual(fit(m,51),first);
  assert.notDeepEqual(fit(m,91),first);
  assert.deepEqual(fit(m,51,{legal:()=>false}),[]);
  const opportunities=new Set();
  for(let seed=51;seed<63;seed++){
    const homes=fit(m,seed);
    assert.ok(homes.some(t=>t.x<312)&&homes.some(t=>t.x>400),'both sides of the reserve');
    for(const [i,t] of homes.entries()){
      opportunities.add(t.type);
      assert.ok(legal(t.x,t.y));
      for(const old of [...m.terr,...homes.slice(0,i)]){
        assert.ok(Math.hypot(old.x-t.x,old.y-t.y)>=17,'keep distance even across cell seams');
      }
      if(t.type==='monster'){
        assert.equal(t.tpl,'b403');
        assert.equal(t.hab,'forest');
      }
      if(t.type!=='animal')continue;
      const p=Species.get(t.tpl);
      assert.ok(p.ready&&p.surface&&p.habitats.includes(t.hab));
      assert.ok(t.n>=p.group[0]&&t.n<=p.group[1]);
      assert.ok(t.range>=p.roam[0]&&t.range<=p.roam[1]);
    }
  }
  assert.deepEqual(opportunities,new Set(['animal','forage','monster']));
  assert.deepEqual(m.terr,[{x:395,y:48}]);
});

test('waterfowl need a suitable shore, and lava cannot turn a meadow into a pond',()=>{
  const m=survey(), i=48*m.w+90;
  const ground=()=>Population.habitat(m,90,48);
  assert.equal(ground(),'open');
  m.t[i+1]=4;
  m.b[i+1]=2;
  assert.equal(ground(),'open');
  m.b[i+1]=0;
  assert.equal(ground(),'coast');
  m.b[i+1]=1;
  assert.equal(ground(),'water');
  assert.ok(!Species.forRegion(4,'coast').includes(Species.get('a16')));
  // Deliberately return the duck even on dry land to exercise placement's
  // own water constraint, separately from species selection.
  const ducks={roster:()=>[Species.get('a16')],enemies:()=>[]};
  m.t.fill(0);
  assert.ok(fit(m,77,ducks).every(t=>t.type==='forage'));
  for(let x=0;x<m.w;x++)m.t[49*m.w+x]=4;
  const wet=Array.from({length:8},(_,seed)=>fit(m,seed,ducks)).flat().filter(t=>t.type==='animal');
  assert.ok(wet.length>0);
  for(const t of wet){
    assert.equal(t.aquatic,true);
    assert.equal(t.hab,'water');
    assert.equal(t.mode,'flock');
    assert.ok(Math.abs(t.y-49)<=3);
  }
});

test('a sole rare candidate can leave a patch vacant and weather does not reroll a family',()=>{
  const jaguar=Species.get('jaguar');
  assert.equal(Population.pick([jaguar],()=>.01),jaguar);
  assert.equal(Population.pick([jaguar],()=>.5),null);
  assert.equal(Population.pick([Species.get('a1')],()=>.5).name,'Rabbit');
  const family={type:'animal',schedule:'lake-bend',activity:'day',hab:'water',aquatic:true};
  const visible=(day,phase,weather,p=family)=>{
    const clock=Calendar.snapshot({elapsedMs:Calendar.phaseStart(day,phase)});
    return Population.active(p,clock,{kind:weather});
  };
  let rested=0, wetOnly=0, daylightOnly=0;
  for(let day=0;day<120;day++){
    const dry=visible(day,'day','clear');
    const night=visible(day,'night','clear');
    const rain=visible(day,'day','rain');
    const ash=visible(day,'day','ash');
    assert.equal(dry,visible(day,'day','clear',{...family,x:70,y:20,n:12}));
    assert.ok(!night||dry);
    assert.ok(!dry||rain);
    assert.ok(!ash||dry);
    assert.ok(!visible(day,'day','rain',{...family,aquatic:false})||dry);
    if(!dry)rested++;
    if(rain&&!dry)wetOnly++;
    if(dry&&!night)daylightOnly++;
  }
  assert.ok(rested>0&&wetOnly>0&&daylightOnly>0);
  assert.equal(visible(10,'night','ash',{type:'monster'}),true);
});

test('a moving guardian can finish a step, but its replacement must warn again before defending',()=>{
  const guardian={slot:0,x:12,y:10}, other={slot:1,x:9,y:10}, calf={slot:2,x:10,y:11,young:true};
  const family={members:[calf,other,guardian],threat:{x:14,y:10},mode:'defend',dt:.25};
  let state;
  const run=()=>{
    const result=Families.step(state,family);
    state=result.state;
    return result.moves;
  };
  const wait=phase=>{
    const visited=[];
    for(let i=0;i<30;i++){
      const moves=run();
      visited.push(state.phase);
      if(state.phase===phase)return {moves,visited};
    }
    assert.fail('Expected '+phase+' after '+visited.join(', '));
  };
  const initial=wait('gather');
  assert.equal(initial.visited[0],'alert');
  assert.equal(initial.moves.get(calf.slot).action,'shelter');
  assert.equal(state.guard,guardian.slot);
  guardian.tx=13;
  assert.equal(run().has(guardian.slot),false);
  assert.equal(state.guard,guardian.slot);
  guardian.busy=true;
  assert.equal(run().has(guardian.slot),false);
  assert.equal(state.phase,'alert');
  const replacement=wait('defend');
  assert.ok(replacement.visited.includes('warn'));
  assert.equal(state.guard,other.slot);
  assert.equal(replacement.moves.get(calf.slot).action,'shelter');
  family.threat.hidden=true;
  wait('recover');
  wait('graze');
  assert.equal(state.guard,null);
  assert.equal(run().get(calf.slot).action,'follow');
});

test('frightened animals take distinct legal steps past a bank and never target a protected traveler',()=>{
  const members=[0,1,2,3].map(slot=>({slot,x:6,y:5+slot}));
  const blocked=(x,y)=>x===8&&y!==6;
  const options={members,home:[6,6],range:10,allowed:(x,y)=>!blocked(x,y),
    mode:'flock',threat:{x:3,y:6,protected:true},dt:.25};
  let {state}=Families.step(null,options);
  assert.equal(state.phase,'graze');
  options.threat.protected=false;
  let traveled=false;
  for(let tick=0;tick<13;tick++){
    const result=Families.step(state,options);
    state=result.state;
    const occupied=new Set(members.map(e=>e.x+','+e.y));
    for(const e of members){
      const move=result.moves.get(e.slot);
      if(!move.step)continue;
      const [dx,dy]=move.step;
      const x=e.x+dx, y=e.y+dy;
      assert.ok(Math.max(Math.abs(dx),Math.abs(dy))===1);
      assert.ok(!blocked(x,y)&&!blocked(e.x,y)&&!blocked(x,e.y));
      assert.ok(!occupied.has(x+','+y));
      occupied.add(x+','+y);
      if(move.action==='flee'){
        traveled=true;
        assert.ok(Math.hypot(x-3,y-6)>=Math.hypot(e.x-3,e.y-6));
      }
      e.x=x;e.y=y;
    }
  }
  assert.ok(traveled);
  for(const e of members)e.dead=true;
  assert.equal(Families.step(state,options).state,null);
});

function restore(data) {
  const accepted=Snapshots.accountFrom(JSON.parse(JSON.stringify(data)));
  assert.ok(accepted,'the new save passes the account boundary');
  return Worlds.normalize(accepted);
}

test('a traveler can sketch before buying the guide and recover separate reports, herds and tames',()=>{
  const profile=Species.get('a35');
  const book='creatures', page=actor=>Guide.knowledge(actor,book,profile.id);
  const source=Guide.wildSource(profile.sprite,'north-pass');
  const observed={book,id:profile.sprite,kind:'seen',source,generation:4,groupSize:2,
    site:{space:'world',region:7,x:133,y:19},date:'2026-12-25',activity:'follow'};
  const save=Worlds.normalize(account()), actor=save.slots[4];
  const farm=save.worlds[0].farm=Farm.create();
  assert.equal(Guide.canOpen(farm,actor,book,profile.id),false);
  assert.equal(Guide.record(actor,{book,id:profile.id,kind:'report',source:'neighbor',region:3}).changed,true);
  assert.deepEqual(page(actor).regions,[3]);
  assert.deepEqual(page(actor).seenRegions,[]);
  assert.equal(Guide.record(actor,observed).firstConfirmation,true);
  const tamed={...observed,kind:'tame',memberId:'1-4',success:true};
  assert.equal(Guide.record(actor,tamed).changed,true);
  const reopened=restore(save), same=reopened.slots[4];
  assert.equal(Guide.record(same,tamed).changed,false);
  assert.equal(Guide.record(same,{...observed,groupSize:7,id:profile.id}).firstConfirmation,false);
  assert.equal(Guide.record(same,{...tamed,memberId:'2-4'}).changed,true);
  assert.equal(page(same).largestGroup,7);
  assert.equal(page(same).total,1);
  assert.equal(page(same).tamed,2);
  assert.equal(page(same).firstSeen.date,observed.date);
  assert.deepEqual(page(same).seenRegions,[7]);
  for(const forged of [
    {...observed,id:'a1'}, {...observed,site:{...observed.site,region:9}},
    {...observed,generation:3,groupSize:12}, {...tamed,memberId:'3-4',success:false}
  ])assert.equal(Guide.record(same,forged).changed,false);
  assert.equal(Guide.record(same,{...observed,generation:5}).changed,true);
  assert.equal(page(same).rank,'Observed');
  assert.equal(Guide.record(same,{...observed,source:Guide.wildSource(profile.id,'south-pass')}).changed,true);
  assert.equal(page(same).studied,true);
  assert.equal(page(same).total,3);
  assert.equal(Guide.buy(same,reopened.worlds[0].farm,book),true);
  assert.equal(Guide.canOpen(reopened.worlds[0].farm,reopened.slots[0],book,profile.id),true);
  assert.equal(page(reopened.slots[0]).total,0,'household books do not share sketches');
  assert.ok(Worlds.select(reopened,1));
  assert.equal(reopened.slots[4].name,same.name);
  assert.notEqual(reopened.slots[4].uid,same.uid);
  assert.equal(page(reopened.slots[4]).total,0);
  assert.equal(Guide.record(reopened.slots[4],observed).firstConfirmation,true);
  assert.equal(page(same).total,3);
});

function liveMember(row) {
  return {
    kind:'mon',species:row.id,region:row.region,pos:[84,57],
    lifeKey:['wild',row.region,80,56,'',row.sprite,0,3].join(':'),generation:6
  };
}
function view(farm,actor,member) {
  const reservation=Farm.reserveWild(farm,actor,member);
  assert.ok(reservation,member.species);
  const entity={
    kind:member.kind,wildSpecies:member.species,r:member.region,
    life:reservation.life,lifeKey:member.lifeKey,lifeGeneration:member.generation
  };
  return {view:'tame',entity};
}
function grade(farm,actor,request,quality=1){
  return Field.resolve(farm,actor,request,quality,()=>.5,()=>{});
}

test('each playable species accepts an obtainable offering and grades through to a single companion',()=>{
  const candidates=Object.values(Species.species).filter(p=>p.surface&&p.ready&&p.tameable);
  const book=new Set(Guide.entries('creatures').map(([id])=>id));
  assert.ok(candidates.some(p=>p.sprite==='b102'));
  assert.ok(candidates.some(p=>p.sprite==='b403'));
  assert.ok(candidates.some(p=>p.pose==='water'));
  for(const p of candidates){
    assert.ok(book.has(p.id),p.id);
    const farm=Farm.create();
    const actor={uid:'ranger',sk:{taming:p.gate},food:{fish:1,marshpike:1},meat:1,
      farmGoods:Object.fromEntries(Object.keys(Farm.crops).map(id=>[Farm.sample(id),1]))};
    const page=view(farm,actor,liveMember(p));
    const key=Farm.foodKey(Farm.animals[p.id]);
    assert.ok(Farm.foodInfo(key),p.id);
    const ask=()=>Field.taskRequest(farm,actor,'offer',page,key);
    assert.equal(typeof ask(),'string','no stall available for '+p.id);
    Farm.recordStall(farm,'stall-21','meadow');
    if(p.gate){
      actor.sk.taming--;
      assert.match(ask(),/Animal Taming/);
      actor.sk.taming++;
    }
    const first=ask();
    assert.ok(first.plate,p.id+' has a compatible plate');
    assert.equal(first.circle,p.circle);
    let response=grade(farm,actor,first);
    assert.equal(Farm.foodCount(actor,key),0);
    assert.equal(grade(farm,actor,first),null,'an already graded prompt cannot be paid twice');
    while(response.next){
      assert.ok(response.next.step<10,'playable taming sequence for '+p.id);
      response=grade(farm,actor,response.next);
    }
    assert.equal(response.tamed,true,p.id);
    const stored=Farm.normalize(farm);
    const [companion]=Object.values(stored.stable.animals);
    assert.equal(companion.species,p.id);
    assert.equal(companion.stall,'stall-21');
    assert.equal(companion.earned.owner,actor.uid);
    assert.equal(Farm.occupied(stored),1);
    assert.equal(Field.tameState(stored,actor,page),null);
    assert.equal(grade(stored,actor,first),null);
  }
  for(const p of Object.values(Species.species).filter(p=>p.surface&&!p.ready)){
    assert.equal(book.has(p.id),false);
    assert.equal(Guide.wildSource(p.id,'pending'),null);
  }
});

test('a paid wild attempt resumes only on the original member and household after world switches',()=>{
  const data=Worlds.normalize(account());
  const wolf=liveMember(Species.get('b403'));
  for(const world of data.worlds){
    world.farm=Farm.create();
    Farm.recordStall(world.farm,'stall-8','farmhouse');
    world.slots[4].sk.taming=60;
    world.slots[4].meat=1;
  }
  const claimant=data.slots[4], household=data.worlds[0].farm;
  const sheet=view(household,claimant,wolf);
  const order=(f,s,ask)=>Field.taskRequest(f,s,'offer',ask,'food:meat');
  const preview=order(household,claimant,sheet);
  const paid=grade(household,claimant,preview);
  assert.ok(paid.next);
  assert.equal(claimant.meat,0);
  const save=restore(data);
  const home=save.worlds[0].farm, owner=save.slots[4];
  assert.equal(Farm.freeStalls(home).length,0);
  assert.equal(Farm.reserveWild(home,save.slots[0],wolf),null);
  assert.equal(Farm.reserveWild(home,owner,{...wolf,generation:wolf.generation+1}),null);
  assert.equal(Farm.reserveWild(home,owner,{...wolf,lifeKey:wolf.lifeKey.slice(0,-1)+'2'}),null);
  assert.equal(Worlds.select(save,2),true);
  const neighbor=save.slots[4], remote=save.worlds[2].farm;
  assert.equal(neighbor.name,owner.name);
  assert.equal(Farm.occupied(remote),0);
  view(remote,neighbor,wolf);
  assert.equal(grade(remote,neighbor,paid.next),null);
  assert.equal(neighbor.meat,1);
  assert.equal(Farm.occupied(remote),0);
  assert.equal(Worlds.select(save,0),true);
  const resumed=view(home,owner,wolf);
  const current=order(home,owner,resumed);
  assert.equal(current.step,paid.next.step);
  assert.equal(current.life,preview.life);
  assert.equal(grade(home,owner,preview),null);
  const stale=structuredClone(current);
  stale.page.entity.lifeGeneration++;
  assert.equal(grade(home,owner,stale),null);
  const spent=structuredClone(home);
  spent.drops[wolf.lifeKey]={generation:wolf.generation,respawnAt:4000};
  assert.equal(grade(spent,owner,current),null);
  assert.equal(Farm.reserveWild(spent,owner,wolf),null);
  assert.ok(grade(home,owner,current).next);
  assert.equal(owner.meat,0);
  assert.equal(remote.sightings['wild:b403'].attempt,undefined);
});

test('an unpaid offer cannot be graded for a different character with the same member and life serial',()=>{
  const device=Worlds.normalize(account()), gull=liveMember(Species.get('b102'));
  function offer(index){
    Worlds.select(device,index);
    const traveler=device.slots[4], farm=device.worlds[index].farm=Farm.create();
    traveler.food={fish:1};
    farm.stable.capacity=1;
    const page=view(farm,traveler,gull);
    return {traveler,farm,request:Field.taskRequest(farm,traveler,'offer',page,'food:fish')};
  }
  const left=offer(0), right=offer(1);
  assert.equal(left.traveler.name,right.traveler.name);
  assert.notEqual(left.traveler.uid,right.traveler.uid);
  assert.equal(left.request.life,right.request.life);
  assert.equal(left.request.step,0);
  const before=structuredClone(right.farm);
  assert.equal(grade(right.farm,right.traveler,left.request),null);
  assert.deepEqual(right.farm,before);
  assert.equal(right.traveler.food.fish,1);
  assert.ok(grade(right.farm,right.traveler,right.request).next);
  assert.equal(right.traveler.food.fish,undefined);
  assert.equal(left.traveler.food.fish,1);
  const otherTurn=grade(left.farm,left.traveler,left.request).next;
  right.traveler.food.fish=1;
  assert.equal(Field.soothe(right.farm,right.traveler,otherTurn),false);
  assert.equal(Field.abandon(right.farm,right.traveler,otherTurn),false);
  assert.equal(right.traveler.food.fish,1);
  assert.equal(Farm.occupied(right.farm),1);
  assert.equal(Field.soothe(left.farm,left.traveler,otherTurn),false,'no second fish');
  assert.equal(Field.abandon(left.farm,left.traveler,otherTurn),true);
  assert.equal(Farm.occupied(left.farm),0);
});

test('hyphenated wildlife IDs keep their identity across placement, reservation and save recovery',()=>{
  const rows=Object.values(Species.species).filter(p=>p.surface&&p.id.includes('-'));
  assert.ok(rows.some(p=>p.id==='red-squirrel'));
  const owner={uid:'keeper'};
  for(const row of rows){
    const member={...liveMember(row),lifeKey:['wild',row.region,80,56,'',row.id,0,3].join(':')};
    const farm=Farm.create();
    const claim=Farm.reserveWild(farm,owner,member);
    assert.equal(!!claim,row.ready&&row.tameable,row.id);
    if(!claim){
      assert.equal(farm.serial,0,'unavailable species cannot reserve a life');
      continue;
    }
    const loaded=Farm.normalize(farm);
    assert.equal(loaded.sightings['wild:'+row.id].wildKey,member.lifeKey);
    assert.equal(Farm.reserveWild(loaded,owner,member).life,claim.life);
    assert.equal(Farm.reserveWild(loaded,owner,{...member,species:'b102'}),null);
  }
});
