const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

const rules = require('../src/pilgrimage_expeditions');
const depths = require('../src/pilgrimage_expeditions_depths');
const dungeons = require('../src/dungeons');
const diagonal = require('../src/dungeon_diagonal');
const progress = require('../src/dungeon_progress');
const attacks = require('../src/creature_attacks');
const transactions = require('../src/world_transaction');
const battle = require('../src/battle_rules');

test('regional expedition geometry never replaces the dungeon identity for charts or saves',()=>{
  for(let r=1;r<=8;r++)for(const {f} of dungeons.get(r).floors){
    const layout=dungeons.build(r,f);
    assert.equal(dungeons.mapRegion({layout,r}),r);
    assert.equal(dungeons.specialLayout(layout),false);
  }
  const layout=dungeons.build(depths.ID,0);
  assert.equal(dungeons.specialLayout(layout),true);
  assert.equal(dungeons.mapRegion({layout,r:depths.SURFACE}),depths.ID);
});

const author = {uid:'c1', name:'The First Writer'};
const support = {uid:'c2', name:'A Second Writer'};
const calendar = {year:2,season:'autumn',day:8};
const day = '2026-12-23';
const receipt = {author, calendar};
const newWorld = () => rules.normalizeWorld(null, {slots:[author,support]});
const placement = region => ({homeId:'h1',floor:region%2,surfaceId:'display-'+region});
const verifyPlacement = () => true;

function earn(shared, region) {
  return rules.recordDeepDefeat(shared,{region,floor:3,deepBoss:true,day,author});
}
function source(shared, id, signer = author) {
  return rules.recordSource(shared,{source:id,author:signer,calendar});
}
function activities(shared) {
  for(const [kind,subject] of [['fishing','fish-bellwater-tench'],['vision','dreamveil'],['taming','courser']]){
    assert.ok(rules.recordActivity(shared,{...receipt,kind,subject,settled:true}).ok);
  }
}
function solve(sharing) {
  activities(sharing);
  for(let region=1; region<=8; region++){
    assert.ok(earn(sharing,region).ok);
    assert.ok(rules.placeTrophy(sharing,region,placement(region),verifyPlacement).ok);
  }
  assert.ok(rules.compareTrophies(sharing,receipt,'h1',verifyPlacement).ok);
  assert.ok(rules.awardTitle(sharing,{author,awardId:'title-c1'}).ok);
  for(const id of ['f10-copy','f11','f08-copy','f07-copy'])assert.ok(source(sharing,id,support).ok);
  assert.ok(rules.finishWorkshop(sharing,{...receipt,mode:'independent',smithing:60,signature:'name',settled:true}).ok);
  assert.ok(rules.fitStay(sharing).ok);
}

test('regional encounters separate permanent household entitlement from three fighter seals and date', () => {
  const shared = newWorld();
  for(let region=1;region<=8;region++){
    const def = dungeons.get(region);
    const run = {};
    const p = progress.ensure(run,region,day);
    const e = dungeons.build(region,3).entities.filter(item=>item.deepBoss);
    assert.equal(e.length,1);
    assert.ok(progress.defeat(p,{...e[0],floor:3},1000));
    assert.ok(earn(shared,region).ok);
    assert.equal(rules.vaultStatus(p,region).state,'seals');
    assert.deepEqual(rules.vaultStatus(p,region).missing,def.floors.slice(0,3).map(f=>f.name));
    assert.equal(earn(shared,region).ok,false);
    for(let floor=0;floor<3;floor++){
      const seal = dungeons.build(region,floor).entities.find(e=>e.lieutenant);
      assert.ok(progress.defeat(p,{...seal,floor},1000));
    }
    assert.equal(rules.vaultStatus(p,region).state,'ready');
    progress.claim(p,'vault');
    assert.equal(rules.vaultStatus(p,region).state,'collected');
    assert.equal(rules.vaultStatus(progress.ensure(run,region,'2026-12-24'),region).state,'seals');
    assert.ok(rules.viewTrophy(shared,region));
    assert.ok(rules.regionalApproach(rules.normalize(null,author),region));
    for(let floor=0;floor<3;floor++)assert.ok(rules.regionalReading(region,floor)?.fullText);
    assert.equal(rules.regionalReading(region,3),null);
    assert.ok(rules.regionalReading(region,3,{vaultOpened:true})?.fullText);
  }
});

test('normalization migrates proven equipment, field experiences and authorship once into the owning household', () => {
  const shared = rules.normalizeWorld(null,{slots:[
    {...author, vault:{1:1}, fishingRecords:{v:1,owner:author.uid,legacyWorld:'0',worlds:{0:{
      tallies:{'fish-bellwater-tench':{landed:1}},
    },1:{tallies:{'fish-bellwater-tench':{landed:4}}}}}, dungeons:{2:{claimed:{vault:true}}}},
    {...support, dungeonTrophies:{3:'A proven trophy'}, visionExperiences:{'white-stag-bell':true}},
  ]},0);
  assert.equal(rules.viewTrophy(shared,1),null);
  assert.equal(rules.viewTrophy(shared,2).credit,author.name);
  assert.equal(rules.viewTrophy(shared,3).credit,support.name);
  const personal=rules.normalize(null,support);
  const facts=rules.ledger(shared,personal,support.uid);
  assert.equal(facts.found.length,2);
  assert.equal(facts.found[0].entries[0].date,null);
  assert.equal(facts.found[1].entries[0].author,support.name);
  assert.equal(rules.ledger(newWorld(),personal,support.uid).found.length,0);
  const saved=JSON.parse(JSON.stringify(shared));
  assert.deepEqual(rules.normalizeWorld(saved,{slots:[{uid:'new',name:'New occupant'}]},0),shared);
});

test('a trophy stays packed during an unavailable route and a stale or blocked move does not displace it', () => {
  const shared=newWorld();
  earn(shared,1);
  const host = { current:()=>true, blocked:()=>false, reachable:()=>true, safe:()=>true,
    entrance:id=>({id,region:1,position:[12,18]}) };
  assert.equal(rules.travelTrophy(shared,1,host).ok,false);
  assert.equal(rules.placeTrophy(shared,1,placement(1),()=>false).ok,false);
  assert.ok(rules.placeTrophy(shared,1,placement(1),verifyPlacement).ok);
  assert.ok(rules.travelTrophy(shared,1,host).ok);
  for(const blocked of [
    {current:()=>false},{reachable:()=>false},{safe:()=>false},{blocked:()=>true},{entrance:()=>null},
  ]) assert.equal(rules.travelTrophy(shared,1,{...host,...blocked}).ok,false);
  assert.deepEqual(rules.viewTrophy(shared,1).placement,placement(1));
  rules.reconcileTrophies(shared,()=>false);
  assert.equal(rules.viewTrophy(shared,1).placement,null);
  assert.ok(rules.placeTrophy(shared,1,{...placement(1),homeId:'h2'},verifyPlacement).ok);
  assert.equal(rules.normalizeWorld(shared,{homes:[]}).trophies[1].placement,null);
});

test('illustrated leaves distinguish a signed lead from a later firsthand account and retain both', () => {
  const shared = newWorld();
  const personal=rules.normalize(null,author);
  assert.equal(rules.ledger(shared,personal).last,null);
  assert.equal(source(shared,'f04-copy').ok,false);
  assert.ok(source(shared,'f01-copy',support).ok);
  assert.ok(source(shared,'f04-copy',support).ok);
  assert.equal(rules.recordActivity(shared,{...receipt,kind:'fishing',subject:'fish-bellwater-tench',settled:false}).ok,false);
  assert.equal(source(shared,'f01').ok,false);
  activities(shared);
  const book=rules.ledger(shared,personal,author.uid);
  const first=book.found[0];
  assert.equal(first.id,1);
  assert.deepEqual(first.entries.map(e=>[e.kind,e.author]),[['lead',support.name],['firsthand',author.name]]);
  assert.ok(first.entries.every(e=>e.drawing));
  assert.equal(book.last,1);
  assert.ok(book.comparison.drawings.length>=3);
  assert.equal(book.pin,null);
  assert.ok(rules.readLeaf(shared,personal,4).ok);
  assert.equal(rules.ledger(shared,personal).last,4);
});

test('workshop proof and free retry are shared across slots, while bench use and rematches are personal', () => {
  const shared=newWorld();
  assert.equal(rules.depthVisibility(shared).named,false);
  assert.equal(rules.fitStay(shared).ok,false);
  solve(shared);
  assert.equal(rules.tryDoor(shared).reason,'unset');
  ['Eye','Hoof','Bell'].forEach((symbol,i)=>rules.setWheel(shared,i,symbol));
  assert.equal(rules.tryDoor(shared).ok,false);
  assert.ok(rules.setWheel(shared,0,'Wave').ok);
  assert.ok(rules.tryDoor(shared).ok);
  assert.equal(rules.depthVisibility(shared).named,false);
  const first=rules.normalize(null,support);
  const entered=rules.enterDepths(shared,first);
  assert.ok(entered.ok);
  assert.equal(rules.depthVisibility(shared).named,true);
  assert.equal(rules.depthFloor(shared,first,entered.visit,1).ok,false);
  assert.ok(rules.liftGrate(shared,first,entered.visit).ok);
  assert.ok(rules.depthFloor(shared,first,entered.visit,1).ok);
  assert.equal(rules.recoverDepths(shared,first,entered.visit,{safe:true}).ok,false);
  assert.equal(rules.finishDepthExercise(shared,first,entered.visit,{ok:false}).ok,false);
  assert.ok(rules.finishDepthExercise(shared,first,entered.visit,{ok:true}).ok);
  assert.ok(rules.recoverDepths(shared,first,entered.visit,{safe:true}).ok);
  const reloaded=rules.normalize(first,support);
  assert.equal(rules.recoverDepths(shared,reloaded,entered.visit,{safe:true}).ok,false);
  assert.ok(rules.depthFloor(shared,reloaded,entered.visit,2).ok);
  assert.ok(rules.recordDepthDefeat(shared,reloaded,{author:support,visit:entered.visit,settled:true}).first);
  assert.ok(rules.setSpill(shared,{...receipt,setting:'later'}).deferred);
  assert.equal(rules.claimDepthPrizes(shared,()=>false).ok,false);
  let loot;
  assert.ok(rules.claimDepthPrizes(shared,items=>{loot=items;return true;}).ok);
  assert.deepEqual(loot.map(item=>item.slot||item.kind),['shield','furnishing']);
  assert.equal(rules.claimDepthPrizes(shared,()=>true).ok,false);
  assert.ok(rules.setSpill(shared,{...receipt,setting:'open'}).ok);
  assert.ok(rules.setSpill(shared,{...receipt,author:support,setting:'closed'}).ok);
  assert.equal(shared.challenge.revisions[0].author.name,support.name);
  assert.ok(rules.recordDepthDefeat(shared,reloaded,{author:support,visit:entered.visit,settled:true,rematch:true,day}).ok);
  assert.equal(rules.recordDepthDefeat(shared,reloaded,{author:support,visit:entered.visit,settled:true,rematch:true,day}).ok,false);
  const second=rules.normalize(null,author);
  assert.ok(rules.enterDepths(shared,second).ok);
  assert.ok(rules.depthFloor(shared,second,second.visit.number,1).ok);
  assert.ok(rules.recoverDepths(shared,second,second.visit.number,{safe:true}).ok);
  assert.deepEqual(rules.normalizeWorld(JSON.parse(JSON.stringify(shared))),shared);
});

test('discarding a staged save leaves every expedition receipt and prize eligible for retry', () => {
  let active=newWorld();
  const owner={world:'w1',actor:author.uid};
  const ticket=transactions.prepare(owner,{},'test');
  const draft=()=>structuredClone(active);
  const stage=candidate=>earn(candidate,3).ok;
  const install=candidate=>{active=candidate;};
  const broken=transactions.commit({ticket,owner:()=>owner,draft,stage,install,write:()=>{throw Error('full');}});
  assert.equal(broken.reason,'write');
  assert.equal(rules.viewTrophy(active,3),null);
  assert.equal(transactions.commit({ticket,owner:()=>owner,draft,stage,install,write:()=>{}}).ok,true);
  assert.ok(rules.viewTrophy(active,3));
  assert.equal(transactions.commit({ticket,owner:()=>({...owner,actor:support.uid}),draft,stage,install,write:()=>{}}).reason,'stale');
});

test('the three new layouts are dry, connected, physically clear and preserve surface and combat identity', () => {
  const ids=new Set();
  for(let f=0;f<3;f++) {
    const m=dungeons.build(depths.ID,f);
    assert.equal(m.r,depths.SURFACE);
    assert.equal(m.expedition,depths.ID);
    const queue=[m.entry];
    const canWalk=(x,y)=>[1,4].includes(m.tiles[y*m.w+x]);
    const done=new Set([m.entry.join()]);
    for(const [x,y] of queue)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const p=[x+dx,y+dy];
      if(canWalk(...p)&&!done.has(p.join())){done.add(p.join());queue.push(p);}
    }
    for(const e of m.entities) {
      assert.equal(ids.has(e.id),false);
      ids.add(e.id);
      assert.ok(done.has([e.x,e.y].join()),e.id+' is stranded');
      if(e.kind==='dtravel'&&e.to>=0) {
        const other=dungeons.build(depths.ID,e.to);
        for(const offset of [-.6,0,.6]) {
          const landing=diagonal.arrival(e.destinationFlight,offset);
          assert.ok(diagonal.clearDisc(landing,(x,y)=>![1,4].includes(other.tiles[y*other.w+x])));
        }
      }
    }
  }
  const final=dungeons.build(depths.ID,2);
  const boss=final.entities.find(e=>e.challengeBoss);
  const hp=dungeons.encounter(boss,(r,d,m)=>({hp:battle.health(r,m)})).foe.hp;
  for(let region=1;region<=8;region++){
    const regional=dungeons.build(region,3).entities.find(e=>e.deepBoss);
    assert.ok(hp>dungeons.encounter(regional,(r,d,m)=>({hp:battle.health(r,m)})).foe.hp);
  }
  const opening=attacks.select(boss,{},{});
  assert.equal(attacks.choose(opening,5,{round:0,hp,max:hp}).type,'line');
  assert.equal(attacks.choose(opening,5,{round:1,hp,max:hp}).type,'shot');
  assert.equal(attacks.choose(opening,5,{round:2,hp:hp/3,max:hp}).followup.type,'shot');
});

test('equipped benefits keep their first use across a serialized encounter and bound refunds', () => {
  const personal=rules.normalize(null,author);
  const opportunity={equipped:'u_w6',encounter:'encounter-1',kind:'spell',success:true,independence:true,cost:4,power:1};
  assert.equal(rules.encounterEffect(personal,{...opportunity,independence:false}),null);
  assert.deepEqual(rules.encounterEffect(personal,opportunity),{mana:1});
  const reloaded=rules.normalize(JSON.parse(JSON.stringify(personal)),author);
  assert.equal(rules.encounterEffect(reloaded,opportunity),null);
  assert.equal(rules.encounterEffect(reloaded,{...opportunity,encounter:'other',cost:1}),null);
  assert.equal(rules.relicWork(reloaded,{equipped:'u_w5',day,success:true,baseMaterials:1,eligible:true}),null);
  assert.deepEqual(rules.relicWork(reloaded,{equipped:'u_w5',day,success:true,baseMaterials:4,eligible:true}),{refund:1});
});

test('DungeonPlay exposes a single staged deep victory and remains retryable after the write rejects', () => {
  const src=fs.readFileSync(require.resolve('../src/dungeon_play'),'utf8');
  const script=vm.runInNewContext(src+'\nDungeonPlay', {Dungeons:dungeons,DungeonProgress:progress,
    PilgrimageExpeditionDepths:depths,PilgrimageExpeditions:rules,setTimeout,clearTimeout});
  let run, state={region:3,dungeons:{},dungeon:null}, shared=newWorld(), allowed=false;
  const adapter=script.create({
    state:()=>state,run:()=>run,setRun:next=>{run=next;},day:()=>day,now:()=>10_000,
    scene:{debug:()=>({map:null}),pos:()=>[16,18],enterDungeon(){}},
    close(){},hud(){},save(){},guideId:()=>'',toast(){},
    expeditionState:()=>({shared,personal:rules.normalize(null,author)}),
    deepDefeat({region,stage}){
      const candidate=structuredClone(state), candidateShared=structuredClone(shared);
      if(!stage(candidate)||!earn(candidateShared,region).ok||!allowed)return false;
      state=candidate;
      shared=candidateShared;
      return true;
    },
  });
  adapter.enter(3);
  adapter.floor(3);
  const boss=dungeons.build(3,3).entities.find(e=>e.deepBoss);
  assert.equal(adapter.victory(boss),false);
  assert.equal(adapter.current().deepBoss,undefined);
  assert.equal(rules.viewTrophy(shared,3),null);
  allowed=true;
  assert.equal(adapter.victory(boss),true);
  assert.equal(adapter.current().deepBoss,true);
  assert.ok(rules.viewTrophy(shared,3));
  assert.equal(adapter.victory(boss),false);
});

test('arranged visits provide repeatable local opportunities through normal fishing and taming gates', () => {
  const catalog=require('../src/fishing_catalog');
  const farmRules=require('../src/farm');
  const field=require('../src/farm_field');
  const shared=newWorld();
  assert.equal(rules.arrangeFieldVisit(shared,'fishing').ok,false);
  for(const code of ['f01-copy','f02-copy','f03-copy'])assert.ok(source(shared,code).ok);
  for(const kind of ['fishing','vision','taming'])assert.ok(rules.arrangeFieldVisit(shared,kind).ok);
  const reloaded=rules.normalizeWorld(JSON.parse(JSON.stringify(shared)));
  const fishing=rules.activeFieldVisit(reloaded,'fishing');
  assert.equal(fishing,'fish-bellwater-tench');
  const cove={profile:'lake-cove',skill:20,layer:'bottom',time:.25,access:'shore',tackle:'grain-basic'};
  const rolls={species:.77,legendary:.5};
  assert.notEqual(catalog.candidate(cove,rolls)?.id,fishing);
  assert.equal(catalog.candidate({...cove,fieldVisit:fishing},rolls)?.id,fishing);
  assert.notEqual(catalog.candidate({...cove,fieldVisit:fishing,skill:19},rolls)?.id,fishing);
  assert.notEqual(catalog.candidate({...cove,fieldVisit:fishing,time:.50},rolls)?.id,fishing);
  assert.notEqual(catalog.candidate({...cove,fieldVisit:fishing,tackle:'plain'},rolls)?.id,fishing);
  assert.notEqual(catalog.candidate({...cove,fieldVisit:fishing,profile:'river-run'},rolls)?.id,fishing);
  const site=()=>({pos:[20,20],terrain:'ground'});
  const farm=farmRules.create();
  const courser=rules.activeFieldVisit(reloaded,'taming');
  assert.equal(field.populate(farm,5,site,()=>.99).some(e=>e.species===courser),false);
  farm.time+=farmRules.day;
  const granted=field.populate(farm,5,site,()=>.99,()=>{},undefined,{fieldVisit:courser});
  assert.ok(granted.some(e=>e.species===courser));
  assert.equal(granted.some(e=>e.species==='a28'),false);
  const assets=field.populate(farm,6,()=>[20,20],()=>.99,()=>{},()=>[21,21],
    {calendar:{season:'winter',phase:'night',year:2},fieldVisit:rules.activeFieldVisit(reloaded,'vision')});
  assert.ok(assets.some(e=>e.crop==='fungus-dreamveil' && e.farmKey==='ecology:q:pilgrimage:0'));
  activities(reloaded);
  for(const kind of ['fishing','vision','taming'])assert.equal(rules.activeFieldVisit(reloaded,kind),null);
});

test('the optional workbench grades equivalent joins and SQL NULL with the existing engine', async () => {
  const init=require('sql.js/dist/sql-wasm-inline.js');
  const engine=require('../src/engine');
  const world=require('../src/world');
  engine.init(await init(),world);
  const task=depths.exercise('previous draft');
  assert.equal(task.draft,'previous draft');
  assert.ok(engine.grade(task,task.sql).ok);
  assert.ok(engine.grade(task,"SELECT h.name FROM handover h LEFT JOIN shifts s ON s.name = h.name WHERE s.name IS NULL").ok);
  const wrong='SELECT name FROM handover WHERE name NOT IN (SELECT name FROM shifts)';
  const result=engine.grade(task,wrong);
  assert.deepEqual(result.got.rows,[]);
  assert.equal(result.ok,false);
  assert.ok(depths.closureReason(wrong,result));
  assert.equal(depths.closureReason("SELECT name FROM handover WHERE 1 = 0",result),null);
});

test('the shrine keeps the original service and its rear interaction validates reach and dry return', () => {
  const w=36,h=24, size=w*h;
  const terrain=new Uint8Array(size).fill(1);
  const regions=new Uint8Array(size).fill(5);
  const index=(x,y)=>y*w+x;
  const site={id:'p5-shrine',pk:'shrine',r:5,x:11,y:12};
  const service={kind:'poi',pid:site.id,x:site.x,y:site.y};
  const world={w,h,t:terrain,reg:regions,solid:new Uint8Array(size),keep:new Uint8Array(size),
    occ:new Map([[index(site.x,site.y),service]]),props:[],ents:[service],sites:[site],
    blds:[{slot:'shrine',r:5,x:10,y:10,w:3,h:3}],townPublic:new Uint8Array(size)};
  const raw=fs.readFileSync(require.resolve('../src/scene_pilgrimage_depths'),'utf8');
  const movement={fy:8};
  let reach=1;
  const scene=vm.runInNewContext(raw+'\n({placePilgrimageSites,pilgrimageSite,pilgrimageReturn})',{
    world,map:world,P:movement,TOWN:{4:[30,9]},visibleTarget:()=>true,interactionDistance:()=>reach,
    addEnt:(m,e)=>{const entity={...e,fx:e.x,fy:e.y};m.ents.push(entity);return entity;},
  });
  scene.placePilgrimageSites(world,new Uint8Array(size).fill(1));
  assert.equal(world.occ.get(index(site.x,site.y)),service);
  const rear=scene.pilgrimageSite('pw-site-hinge');
  assert.equal(rear.y,9);
  assert.equal(rear.source,'f11');
  assert.deepEqual(Array.from(scene.pilgrimageReturn(rear.id)),[11,8]);
  reach=Infinity;
  assert.equal(scene.pilgrimageSite(rear.id),null);
  reach=1;
  movement.fy=10;
  assert.equal(scene.pilgrimageSite(rear.id),null);
  world.solid[index(11,8)]=1;
  assert.equal(scene.pilgrimageReturn(rear.id),null);
});

test('the arch reserves dry ground and reacts once per crossing, never on dismissal in place',()=>{
  const w=64,h=64,n=w*h;
  const world={w,h,sites:[],ents:[],props:[],occ:new Map(),keep:new Uint8Array(n),
    pilgrimageSites:new Map(),pilgrimageCells:new Map()};
  const P={fx:0,fy:0};
  let calls=0;
  const host={portal(e){assert.equal(e,world.pilgrimagePortal);calls++;return true;}};
  const raw=fs.readFileSync(require.resolve('../src/scene_pilgrimage_depths'),'utf8');
  const api=vm.runInNewContext(raw+'\n({placePilgrimagePortal,stepPilgrimagePortal})',{
    P,map:world,world,host,TOWN:{5:[12,42]},pilgrimageBout:null,pilgrimageWatch:null,
    wildSurfaceGround:(m,r,x,y)=>x>0 && y>0 && x<w-1 && y<h-1,
    landmarkStepClear:()=>true,addEnt:(m,e)=>{m.ents.push(e);return e;}
  });
  world.keep[25*w+31]=1;
  api.placePilgrimagePortal(world,new Uint8Array(n).fill(1));
  const {x,y,solid}=world.pilgrimagePortal;
  assert.equal(solid,0);
  assert.ok(Math.abs(x-31)>1 || Math.abs(y-25)>1);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)assert.equal(world.keep[(y+j)*w+x+i],1);
  Object.assign(P,{fx:x,fy:y});
  assert.ok(api.stepPilgrimagePortal(x-1,y));
  assert.equal(api.stepPilgrimagePortal(x,y),false);
  P.fx=x+.7;
  assert.equal(api.stepPilgrimagePortal(x,y),false);
  P.fx=x+.4;
  assert.ok(api.stepPilgrimagePortal(x+.7,y));
  assert.equal(calls,2);
});
