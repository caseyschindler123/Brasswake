'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const Population = require(sourcePath('wilderness_population'));
const Species = require('../../src/wilderness_species');
const Families = require(sourcePath('wilderness_groups'));
const Calendar = require('../../src/world_calendar');
const Farm = require('../../src/farm');
const Field = require('../../src/farm_field');
const Guide = require('../../src/field_journal');
const Worlds = require('../../src/character_worlds');
const Snapshots = require('../../src/progression_snapshots');
const {account} = require('../continuity/data.cjs');

Guide.installWilderness(Species);

test('deliberate attacks share the current outdoor sighting with taming and protect reserved lives',()=>{
  const Dungeons=require('../../src/dungeons');
  for(const species of ['a2','courser','marsh-boar']){
    const e={species,kind:'farmwild',farmEntity:true,x:3,y:2,life:4};
    const sight={life:4,pos:[3,2],until:80};
    const farm={time:5,sightings:{[species]:sight},draws:{}};
    assert.ok(Field.huntable(farm,e));
    const profile=Dungeons.combatProfile({kind:'mon',inst:{tpl:species,wilderness:true},fieldHunt:species,r:2});
    assert.equal(profile.wildlife,true);
    for(const changes of [{life:2},{paid:true},{x:4},{owner:'guest'},{caveId:'chapel'},{kind:'fieldcat'},{kind:'estateanimal'},{kind:'stock'},{storyVisitor:true}]){
      assert.equal(Field.huntable(farm,{...e,...changes}),false);
    }
    sight.attempt={owner:'other'};
    assert.equal(Field.huntable(farm,e),false);
    delete sight.attempt;
    Field.retire(farm,species);
    assert.equal(Field.huntable(farm,e),false);
    assert.equal(farm.draws[species].next,farm.time+Farm.day);
  }
});

test('all 226 guide entries have obtainable offerings and populated taming exercises',async()=>{
  const Tasks=require('../../src/farm_tasks');
  const SQL=await require('sql.js/dist/sql-asm.js')();
  const ids=Object.keys(Species.species);
  assert.equal(ids.length,226);
  assert.equal(Object.keys(Farm.animals).length,38,'legacy population pools remain separate');
  assert.deepEqual(Guide.entries('creatures').map(([id])=>id).sort(),ids.sort());
  const schemas=new Map();
  try{
    for(const id of ids){
      const p=Species.get(id),a=Farm.animals[id];
      assert.ok(p.ready&&p.tameable,id);
      assert.equal(a.gate,p.gate,id);
      assert.ok(Farm.foodInfo(Farm.foodKey(a)),id);
      for(let variant=0;variant<12;variant++){
        const query=Tasks.taming(id,a.circle,variant);
        const independent=Tasks.at(a.circle,variant);
        assert.equal(query.id,independent.id,id);
        assert.equal(query.r,a.circle);
        assert.equal(query.northline,true);
        assert.doesNotMatch(query.ask+' '+query.sql,/wildlife_signs|farm_records|feeding_signs/i);
        if(schemas.has(query.id))continue;
        const db=new SQL.Database();
        schemas.set(query.id,db);
        db.run(query.practiceSetup);
        const result=db.exec(query.sql);
        assert.ok(query.kind==='dml'?db.exec(query.check).length:result[0]?.values.length,query.id+' must not accept an empty answer');
      }
    }
  }finally{for(const db of schemas.values())db.close();}
});

test('seasonal field visits keep protected lives distinct, even after reservation and reloading',()=>{
  const owner={uid:'ranger'}, farm=Farm.create();
  for(const p of Object.values(Species.species).filter(p=>p.site)){
    const member=liveMember(p),key=member.lifeKey;
    for(const bad of [
      {kind:'stock'},{owned:true},{camp:true},{lead:true},{lair:'H1'},
      {lifeKey:key.replace('::',':H1:')},{lifeKey:key.replace(':0:0',':1:0')},
      {lifeKey:key.slice(0,-1)+'99'},{region:9},{species:'b104'}
    ])assert.equal(Farm.reserveWild(farm,owner,{...member,...bad}),null,p.id);
    const page=view(farm,owner,member);
    assert.ok(Field.tameState(farm,owner,page),p.id);
    page.entity.terr={camp:'H1'};
    assert.equal(Field.tameState(farm,owner,page),null);
    assert.equal(Guide.record(owner,{book:'creatures',id:p.id,source:'farm:'+p.id,
      generation:6,kind:'seen',site:{space:'world',x:84,y:57,region:p.region}}).changed,false,p.id);
    assert.equal(Guide.record(owner,{book:'creatures',id:p.id,source:Guide.wildSource(p.id,'r'+p.region+'-80-56'),
      generation:6,kind:'seen',groupSize:1,site:{space:'world',x:84,y:57,region:p.region}}).firstConfirmation,true,p.id);
  }
  const saved=Farm.normalize(farm);
  assert.equal(Object.keys(saved.sightings).length,60);
  for(const [key,v] of Object.entries(saved.sightings))assert.equal(v.wildKey,farm.sightings[key].wildKey);
  assert.equal(Guide.wildSource('b104','r1-80-56'),null);
  assert.equal(Guide.wildSource('pony','r4-80-56'),null);
});

test('a remote sandy coast can support a sea animal when a nearby pier cannot',()=>{
  const {fitWildernessSites}=require('../../src/scene_wilderness_sites');
  const w=720,h=96,n=w*h,bank=w*48+631;
  const m={w,h,reg:new Uint8Array(n).fill(1),t:new Uint8Array(n),
    b:new Uint8Array(n),fo:new Uint8Array(n),sites:[{kind:'fish',r:1,x:55,y:48}],terr:[]};
  m.t[bank]=5;
  m.t[bank+1]=4;
  const options={catalog:{...Species,species:{keelbreaker:Species.get('keelbreaker')}},
    population:Population,legal:(map,x,y)=>map.t[y*w+x]===5,
    shore:(map,t)=>t.wetOnly&&t.aquatic&&t.hab==='coast'};
  m.wilderness=[];
  fitWildernessSites(m,0,options);
  assert.deepEqual(m.wilderness.map(t=>[t.tpl,t.x,t.y]),[['keelbreaker',631,48]]);
  m.wilderness=[];
  m.terr.push({r:1,x:630,y:48,lair:'H1'});
  fitWildernessSites(m,0,options);
  assert.deepEqual(m.missingWildSites,['keelbreaker']);
  assert.equal(m.wilderness.length,0);
});

test('field sites are stable, sparse, local and give absent species independent opportunities',()=>{
  const {fitWildernessSites,wildSiteActive}=require('../../src/scene_wilderness_sites');
  const width=320,w=8*width,h=320,n=w*h;
  const m={w,h,reg:new Uint8Array(n),b:new Uint8Array(n),t:new Uint8Array(n),
    fo:new Uint8Array(n),sites:[],terr:[],wilderness:[]};
  for(let r=1;r<=8;r++){
    const start=(r-1)*width;
    m.sites.push({kind:'home',r,x:start+80,y:135},{kind:'fish',r,x:start+120,y:64},
      {kind:'lair',r,x:start+210,y:160});
    m.terr.push({tpl:'l14',r,x:start+215,y:165,lair:'owned',lead:true});
    for(let y=0;y<h;y++){
      const i=y*w+start;
      m.reg.fill(r,i,i+width);
      m.b.fill(r===7?10:1,i,i+width);
      m.fo.fill(1,i+175,i+width);
      if(y>=60&&y<=67||y>=280&&y<=287){
        m.t.fill(4,i,i+width);
        if(r===1)m.b.fill(0,i,i+width);
      }
      if(r===5||r===3)m.b.fill(9,i,i+150);
      if([5,6,7].includes(r))m.b.fill(11,i+220,i+width);
    }
  }
  const first={r:4,x:1040,y:80,tpl:'a2',type:'animal'};
  const stranded={r:4,x:1070,y:110,tpl:'a16',type:'animal',aquatic:true};
  const authored=structuredClone(m.terr);
  const legal=(map,x,y,r)=>map.reg[y*w+x]===r&&map.t[y*w+x]===0&&x%width>=15;
  const shore=(map,t)=>['coast','water'].includes(t.hab)&&t!==stranded;
  const run=(overrides={})=>{
    m.wilderness=[first,stranded];
    fitWildernessSites(m,27,{catalog:Species,population:Population,legal,shore,...overrides});
    return m.wilderness.slice(2);
  };
  const fitted=run();
  assert.deepEqual(m.terr,authored);
  assert.deepEqual(fitted,run());
  assert.equal(fitted.filter(t=>Species.get(t.tpl).site).length,60);
  assert.equal(fitted.filter(t=>t.tpl==='a2').length,0);
  assert.equal(fitted.filter(t=>t.tpl==='a16').length,1);
  assert.ok(fitted.some(t=>t.condition==='extensive'));
  assert.ok(fitted.some(t=>t.tpl==='orchidmaw'&&t.hab==='water'));
  assert.ok(m.missingWildSites.includes('polar-bear'),'no north coast in this map');
  for(const [i,t] of fitted.entries()){
    const p=Species.get(t.tpl);
    assert.ok(t.wildSite&&t.wilderness&&t.agg&&!t.lair&&!t.lead&&!t.species);
    assert.ok(legal(m,t.x,t.y,t.r)&&p.regions.includes(t.r)&&Population.matches(p,t.r,t.hab));
    assert.ok([...authored,first,stranded,...fitted.slice(0,i)].every(q=>Math.hypot(t.x-q.x,t.y-q.y)>=20));
    assert.equal(t.condition,p.condition||undefined);
    assert.ok(t.n>=p.group[0]&&t.n<=p.group[1]);
    const days=Array.from({length:t.visitPeriod},(_,absoluteDay)=>wildSiteActive(t,{absoluteDay}));
    assert.equal(days.filter(Boolean).length,1);
    if(p.tier>=4)assert.ok(days.length>=6);
    if(p.condition==='extensive')for(const [dx,dy] of [[12,0],[-12,0],[0,12],[0,-12]]){
      assert.equal(Population.habitat(m,t.x+dx,t.y+dy),'desert');
    }
  }
  assert.ok(run({shore:()=>false}).every(t=>!t.aquatic));
  assert.deepEqual(run({legal:()=>false}),[]);
});

test('Haverly is the only dune basin and excludes marsh, lakes, coast and summit stone',()=>{
  const Atlas=require('../../src/world/habitat_atlas');
  const w=1760,h=1728,n=w*h,x=1690,y=1653,i=y*w+x;
  const m={w,h,b:new Uint8Array(n).fill(9),reg:new Uint8Array(n).fill(3),o:new Uint8Array(n),
    t:new Uint8Array(n),fo:new Uint8Array(n),terr:[],sites:[],missingWildSites:[],props:[]};
  const lake=i-48,sea=i-96,stone=i-8,marsh=i+32;
  m.t[lake]=4;m.b[lake]=12;m.t[sea]=4;m.b[sea]=0;m.t[stone]=9;
  m.reg.fill(2,marsh-4,marsh+5);
  m.reg[1652*w+x+32]=2;
  m.ecology=Atlas.create(m,{inTown:()=>false,freshwaterAt:()=>({bodyId:'central-lake',habitat:'lake-cove'})},{field:()=>.5});
  const a=m.ecology;
  assert.equal(a.at(x,y),'desert');
  assert.equal(a.palette(i),9);
  assert.equal(a.at(x-8,y),'ridge');
  assert.equal(a.at(x-48,y),'lake');
  assert.equal(a.at(x-96,y),'coast');
  assert.notEqual(a.palette(i-46),9);
  assert.notEqual(a.palette(i-94),9);
  assert.notEqual(a.at(x+32,y),'desert');
  assert.notEqual(a.palette(marsh),9);
  assert.equal(a.altitude(-4,-7),a.altitude(0,0));
  m.props=[{kind:'sc_cactus1',solid:1,x:x+32,y},{kind:'sc_cactus0',solid:1,x,y}];
  Atlas.dress(m);
  assert.equal(m.props[0].solid,1);
  assert.equal(m.props[0].kind,'bush');
  assert.equal(m.props[1].kind,'sc_cactus0');
  assert.deepEqual(Species.get('oryx').regions,[3]);
  const herd={x:20,y:20,r:1,hab:'desert',tpl:'oryx',type:'animal',condition:'extensive',schedule:'first',n:5};
  m.wilderness=[{...herd}];
  const legal=(x,y,r)=>x>=0&&y>=0&&x<w&&y<h&&m.reg[y*w+x]===r&&!m.t[y*w+x];
  Population.resettle(m,Species,legal);
  const t=m.wilderness[0];
  assert.deepEqual([t.r,t.hab,t.schedule,t.n,t.lifeRegion,t.lifeOrigin],[3,'desert','first',5,1,[20,20]]);
  for(const [dx,dy] of [[0,0],[12,0],[-12,0],[0,12],[0,-12]]){
    assert.ok(legal(t.x+dx,t.y+dy,t.r));
    assert.equal(Population.habitat(m,t.x+dx,t.y+dy),'desert');
  }
  m.wilderness=[{...herd}];
  Population.resettle(m,Species,()=>false);
  assert.deepEqual(m.missingWildSites,['oryx']);
  assert.equal(Population.suitable({condition:'storm'},{phase:'day'},{kind:'clear',wind:.61}),true);
});

test('the ash phoenix needs a volcanic ledge within reach of the ash front',()=>{
  const weather=require('../../src/world_weather');
  const w=96,h=96,n=w*h;
  const m={w,h,b:new Uint8Array(n).fill(5),reg:new Uint8Array(n).fill(5),
    t:new Uint8Array(n),fo:new Uint8Array(n),terr:[],sites:[],missingWildSites:[]};
  const t={x:12,y:14,r:5,hab:'rock',tpl:'ash-phoenix',type:'animal',condition:'volcanic',schedule:'ash'};
  m.wilderness=[t];
  m.ecology={at:()=>'ridge',habitat:x=>x>=60?'volcanic':'forest',moisture:()=>.2,altitude:()=>.5};
  const legal=(x,y)=>x>=6&&y>=6&&x<w-6&&y<h-6;
  assert.equal(weather.ashPossible(5,weather.site(5,m.ecology,t.x,t.y)),false);
  Population.resettle(m,Species,legal,null,null,weather);
  assert.equal(weather.ashPossible(5,weather.site(5,m.ecology,t.x,t.y)),true);
  assert.deepEqual(t.lifeOrigin,[12,14]);
  assert.deepEqual(m.missingWildSites,[]);
});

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
    const verge=new Set(homes.filter(t=>Math.abs(t.y-48)<=8).map(t=>t.type));
    assert.deepEqual(verge,new Set(['forage','animal','monster']),'missing road category for seed '+seed);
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

test('a traveler can sketch before gaining a kit and recover separate reports, herds and tames',()=>{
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
  const inventory=require('../../src/profession_inventory'), context={actor:same,worldId:0};
  const quote=inventory.quote(context,{kind:'grant',kitId:'taming',tool:{id:'crook',kitId:'taming',group:'tools'}});
  assert.equal(inventory.apply(context,quote).ok,true);
  assert.equal(Guide.canOpen(reopened.worlds[0].farm,same,book,profile.id),true);
  assert.equal(Guide.canOpen(reopened.worlds[0].farm,reopened.slots[0],book,profile.id),false);
  // Older paid household entitlements continue to work independently of kit access.
  reopened.worlds[0].farm.books[book]=true;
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
    lifeKey:['wild',row.region,80,56,'',row.sprite,0,row.site?0:3].join(':'),generation:6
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
  const candidates=Object.values(Species.species).filter(p=>(p.surface||p.site)&&p.ready&&p.tameable);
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

test('On a long town approach only the last legal verge can receive a patch, once',()=>{
  const w=200,h=100,land=new Uint8Array(w*h).fill(1);
  const m={w,h,b:land,reg:land,fo:new Uint8Array(w*h),t:land,terr:[],wilderness:[],
    worldRouteLedger:new Map([[1,{id:1,kind:'towns',path:Array.from({length:160},(_,i)=>[20+i,50])}]])};
  Population.townEdges(m,29,()=>false);
  assert.equal(m.wilderness.length,0);
  const available=(x,y)=>x===116&&y===44;
  Population.townEdges(m,29,available);
  Population.townEdges(m,29,available);
  assert.deepEqual(m.wilderness.map(t=>[t.type,t.x,t.y]),[['forage',116,44]]);
});

test('an unpaid preview cannot hold a distant herd awake or shelter prey after cancellation',()=>{
  const code=require('fs').readFileSync(require.resolve('../../src/scene_wilderness.js'),'utf8');
  const t={x:100,y:100,r:1,type:'animal',tpl:'bison'};
  const e={x:102,y:101,slot:0,wildSpecies:'bison',lifeKey:'wild:1:100:100::bison:0:0',lifeGeneration:2};
  const sight={wildKey:e.lifeKey,wildGeneration:2,attempt:{owner:'visitor'}};
  const m={w:200,wilderness:[t],wildernessGroups:new Map([[t,{members:new Map([[0,e]])}]]),
    occ:new Map([[20302,e]]),ents:[e]};
  const {updateWildActivity,hasWildOffer}=new Function('host','WildernessSpecies','WildernessPopulation','P','vw','vh','T',
    code+';return {updateWildActivity,hasWildOffer}')({wildAttempt:()=>sight},Species,{active:()=>false},{fx:0,fy:0},390,720,48);
  assert.ok(hasWildOffer(e));
  assert.equal(hasWildOffer({...e,lifeGeneration:3}),false);
  updateWildActivity(m,9);
  assert.deepEqual(m.ents,[e]);
  delete sight.attempt;
  assert.equal(hasWildOffer(e),false);
  updateWildActivity(m,9);
  assert.equal(m.ents.length,0);
  assert.equal(m.occ.size,0);
  assert.equal(m.respawn.length,1);
  assert.equal(m.respawn[0].terr,t);
  assert.equal(m.respawn[0].slot,0);
});

test('the online picker never starts speculative field effects before world construction',()=>{
  const audio=require('fs').readFileSync(sourcePath('audio'),'utf8');
  const code=audio.slice(audio.indexOf('function warmEffects('),audio.indexOf('async function finishPickerWarmup('));
  for(const online of [true, false]){
    const requests=[];
    const warm=new Function('src','loadEffect','navigator',
      "const ctx={state:'running'},level=()=>1,document={hidden:false};let entryAudio=null,fxWarmed=false,warmingPicker=false;"+
      code+';return warmEffects')(()=>({title:true,picker:true}),id=>requests.push(id),{onLine:online});
    warm(true);
    if(online)assert.deepEqual(requests,['s_click']);
    else assert.ok(requests.includes('s_step_stone_1') && requests.includes('s_door_close'));
  }
});

test('a late audio unlock leaves the click to entry preparation during world construction',()=>{
  const audio=require('fs').readFileSync(sourcePath('audio'),'utf8');
  const code=audio.slice(audio.indexOf('function warmEffects('),audio.indexOf('async function finishPickerWarmup('));
  const context={title:true,entering:false},requests=[];
  const warm=new Function('src','loadEffect','prepareFoley',
    "const ctx={state:'running'},level=()=>1,document={hidden:false};let entryAudio=null,fxWarmed=false,warmingPicker=false;"+
    code+';return warmEffects')(()=>context,id=>requests.push(id),cue=>requests.push(cue));
  warm();
  assert.deepEqual(requests,['s_click']);
  requests.length=0;
  context.entering=true;
  warm();
  warm(true);
  assert.deepEqual(requests,[]);
  context.entering=false;
  context.title=false;
  warm();
  assert.ok(requests.includes('s_click') && requests.includes('s_hit'));
  for(const cue of ['s_mix_latch','hit','basic.archery','recover'])assert.ok(requests.includes(cue),cue);
});

test('entry drains the activating click even when it starts after the picker closed',async()=>{
  const audio=require('fs').readFileSync(sourcePath('audio'),'utf8');
  const code=audio.slice(audio.indexOf('async function finishPickerWarmup('),audio.indexOf('const ENTRY_EFFECTS'));
  const loads=new Map(),queue=['optional'];
  const finish=new Function('fxLoads','fxQueue','let pickerWarmAt=1,warmingPicker=true,fxWarmed=true;'+code+';return finishPickerWarmup')(loads,queue);
  const click=Promise.withResolvers();
  let ready=false;
  const entry=finish(Promise.resolve()).then(()=>ready=true);
  assert.deepEqual(queue,[]);
  loads.set('s_click',{picker:false,settled:click.promise});
  loads.set('unrelated',{picker:false,settled:new Promise(()=>{})});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ready,false);
  click.resolve();
  await entry;
  assert.equal(ready,true);
});

test('a remote northern ledge offers a marmot home only when legal and unoccupied',()=>{
  const {fitWildernessSites}=require('../../src/scene_wilderness_sites');
  const w=640,h=40,n=w*h;
  const m={w,h,reg:new Uint8Array(n).fill(7),b:new Uint8Array(n).fill(11),t:new Uint8Array(n),
    fo:new Uint8Array(n),sites:[{r:7,x:30,y:20}],wilderness:[],terr:[]};
  const opts={catalog:{...Species,species:{marmot:Species.get('marmot')}},population:Population,
    legal:(map,x,y)=>x===600&&y===20,shore:()=>false};
  fitWildernessSites(m,9999,opts);
  assert.deepEqual(m.wilderness.map(t=>[t.tpl,t.x,t.y]),[['marmot',600,20]]);
  m.wilderness=[];
  m.terr.push({r:7,x:600,y:21});
  fitWildernessSites(m,9999,opts);
  assert.deepEqual(m.missingWildSites,['marmot']);
});
