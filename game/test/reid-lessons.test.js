const test = require('node:test');
const assert = require('node:assert/strict');
const Reid = require('../src/reid_lessons');
const Farm = require('../src/farm');

test('an old real pier cast credits only its owner and only once the rod is equipped', () => {
  const returning = { fishd: { 'f1-pier': { day: 'old', n: 1 } }, eq: { weapon: 'sword' } };
  const sibling = { fishd: { 'f1-other': { day: 'today', n: 4 } } };
  for (const actor of [returning, sibling]) {
    Reid.captureHistoricPier(actor);
    Reid.select(actor, 'fishing');
    assert.equal(Reid.issueRod(actor), true);
    assert.equal(Reid.issueRod(actor), false);
    Reid.syncFishing(actor);
    assert.equal(Reid.completed(actor, 'fishing'), false);
    (actor.eq ??= {}).weapon = 'starter-rod';
    Reid.syncFishing(actor);
  }
  assert.equal(Reid.completed(returning, 'fishing'), true);
  assert.equal(Reid.completed(sibling, 'fishing'), false);
  assert.deepEqual(returning.eq, { weapon: 'starter-rod' });
  assert.deepEqual(returning.fishd, { 'f1-pier': { day: 'old', n: 1 } });
  // A different shore uses the pier's quota. Loading that count again cannot grant credit.
  sibling.fishd['f1-pier']={ day:'today',n:1 };
  const reopened=JSON.parse(JSON.stringify(sibling));
  Reid.captureHistoricPier(reopened);
  Reid.syncFishing(reopened);
  assert.equal(Reid.completed(reopened,'fishing'),false);
  assert.equal(Reid.record(reopened,{type:'pier-cast',siteId:'f1-other'}),false);
  assert.equal(Reid.completed(reopened,'fishing'),false);
  assert.equal(Reid.record(sibling, { type: 'pier-cast', siteId: 'f1-other' }), false);
  assert.equal(Reid.record(sibling, { type: 'pier-cast', siteId: 'f1-pier' }), true);
  assert.equal(Reid.record(sibling, { type: 'pier-cast', siteId: 'f1-pier' }), false);
  assert.equal(Reid.completed(sibling, 'fishing'), true);
});

test('settled lesson receipts survive save and review without repeated claims', () => {
  const actor = {};
  Reid.select(actor, 'oats');
  assert.equal(Reid.record(actor, { type: 'oats-buyer' }), false);
  assert.equal(Reid.record(actor, { type: 'wild-harvest', speciesId: 'plant.oats', samples: 2 }), true);
  Reid.select(actor, null);
  const restored = JSON.parse(JSON.stringify(actor));
  Reid.select(restored, 'oats');
  assert.equal(Reid.record(restored, { type: 'oats-buyer' }), true);
  assert.equal(Reid.record(restored, { type: 'oats-buyer' }), false);
  assert.equal(Reid.state(restored).active, null);
  for (const type of ['water', 'tonic']) {
    Reid.select(restored, type);
    const event={type,row:2,care:1};
    assert.equal(Reid.record(restored,event),true);
    assert.equal(Reid.record(restored,event),false);
  }
  assert.equal(Reid.state(actor).gathered, 2);
});

test('the care sheet has one waterable oat row and uses normal crop care', () => {
  const rows = Reid.bed();
  const dry = rows.filter(({crop}) => Farm.chore(crop).kind === 'Water');
  assert.equal(dry.length, 1);
  assert.equal(Farm.tend(dry[0].crop, 'reader'), true);
  assert.equal(Farm.chore(dry[0].crop).kind, 'Weed');
  const actor={};
  Reid.select(actor,'water');
  assert.equal(Reid.record(actor,{type:'water',row:1,care:1}),false);
  assert.equal(Reid.record(actor,{type:'water',row:2,care:dry[0].crop.care}),true);
  const loaded=JSON.parse(JSON.stringify(actor));
  const tended=Reid.bed(loaded).find(({row})=>row===2);
  assert.deepEqual({care:tended.crop.care,damp:tended.damp},{care:1,damp:true});
  const sibling=Reid.bed({}).find(({row})=>row===2);
  assert.equal(Farm.chore(sibling.crop).kind,'Water');
  assert.equal(sibling.damp,false);
});

test('guided oats expose one real patch without drawing unrelated fields or wildlife', () => {
  const field = require('../src/farm_field');
  const farm = Farm.create();
  const old = {id:'carrot',pos:[40,40],life:Farm.nextId(farm)};
  farm.patches['1:0'] = old;
  let changes=0;
  const site = () => [351,902];
  const changed = () => { changes++; };
  const [oats] = field.populateLessonOats(farm,site,changed);
  assert.equal(oats.crop,'oats');
  assert.equal(changes,1);
  assert.equal(farm.patches['1:0'],old);
  assert.deepEqual(farm.draws,{});
  const actor={sk:{},farmGoods:{}};
  const req=field.taskRequest(farm,actor,'harvest',{view:'wild',entity:oats},'');
  assert.equal(field.resolve(farm,actor,req,1,.5,()=>{}).progress.specimen,'oats');
  assert.deepEqual(field.populateLessonOats(farm,site,changed),[]);
  assert.equal(changes,1);
});

test('the workshop uses neutral sample data and cannot read the town Ledger',async()=>{
  const World=require('../src/world');
  const Engine=require('../src/engine');
  const init=require('sql.js/dist/sql-asm.js');
  Engine.init(await init(),World);
  const task=Reid.workshopTask();
  assert.deepEqual(task.pattern.rows,[['blue','circle',3],['red','square',2]]);
  assert.deepEqual(Engine.target(task),{cols:['shape','quantity'],rows:[['circle',3],['square',2]]});
  assert.equal(Engine.grade(task,'SELECT shape, quantity FROM samples').grade,'correct');
  assert.equal(Engine.grade(task,'SELECT quantity, shape FROM samples').grade,'close');
  assert.equal(Engine.grade(task,'SELECT colour, quantity FROM samples').grade,'wrong');
  assert.ok(Engine.grade(task,'SELECT name FROM items').err);
  assert.ok(Engine.grade(task,'DELETE FROM samples').err);
  assert.ok(Engine.runRead('SELECT * FROM samples').err);
  assert.equal(Engine.grade({kind:'read',sql:'SELECT name FROM items'},'SELECT name FROM items').grade,'correct');
});

test('Reid reacts to each shore-pier landing after its reel and only once across saved characters',()=>{
  const actor={};
  Reid.accompany(actor,true);
  const receipt={castId:'world:actor:cast:4',sequence:4,fid:'f1-pier',at:4000,species:'sand-goby',destination:{access:'shore'}};
  assert.equal(Reid.reactToLanding(actor,null,5500,1500),null);
  assert.equal(Reid.reactToLanding(actor,receipt,5499,1500),null);
  assert.equal(Reid.reactToLanding(actor,{...receipt,destination:{access:'boat'}},5500,1500),null);
  assert.equal(Reid.reactToLanding(actor,{...receipt,fid:'another-site'},5500,1500),null);
  assert.equal(Reid.state(actor).caughtAtPier,undefined);
  assert.equal(Reid.reactToLanding(actor,receipt,5500,1500).length,2);
  const restored=JSON.parse(JSON.stringify(actor));
  assert.equal(Reid.reactToLanding(restored,receipt,5501,1500),null);
  assert.equal(Reid.reactToLanding(restored,{...receipt,castId:'world:actor:cast:3',sequence:3},5501,1500),null);
  assert.equal(Reid.state(restored).lastPierReaction.castId,receipt.castId);
  Reid.accompany(restored,false);
  assert.equal(Reid.reactToLanding(restored,{...receipt,castId:'world:actor:cast:5',sequence:5},5501,1500),null);
});

test('a restored fishing lesson brings Reid to the pier and preserves a later departure',()=>{
  const actor={reidLessons:{v:1,active:'fishing',pierHistoryChecked:true}};
  Reid.captureHistoricPier(actor);
  assert.equal(Reid.state(actor).atPier,true);
  Reid.accompany(actor,false);
  Reid.captureHistoricPier(actor);
  assert.equal(Reid.state(actor).atPier,false);
});

test('a beginner can complete unpaid teaching with the household’s Farming jobs exhausted',()=>{
  const field=require('../src/farm_field');
  const farm=Farm.create();
  const actor={uid:'new-reader',sk:{farming:0}};
  const nursery={kind:'farmnursery',r:1};
  const teaching={view:'teaching',entity:nursery};
  const ordinary={view:'practice',entity:nursery};
  const paid=field.taskRequest(farm,actor,'job',teaching,'farming:0');
  assert.equal(paid.unpaid,false);
  farm.jobs.farming={day:Farm.currentDay(farm),count:2};
  const before=structuredClone(farm);
  const forbiddenGain=()=>assert.fail('Unpaid practice must never grant a profession skill gain');
  assert.equal(typeof field.taskRequest(farm,actor,'job',ordinary,'farming:0'),'string');
  assert.equal(field.resolve(farm,actor,paid,1,.5,forbiddenGain),null);
  for(const [page,key] of [
    [{view:'teaching',entity:{kind:'farmnursery',r:2}},'farming:0'],
    [teaching,'harvesting:0'],
  ]){
    farm.jobs.harvesting={day:Farm.currentDay(farm),count:2};
    assert.equal(typeof field.taskRequest(farm,actor,'job',page,key),'string');
  }
  delete farm.jobs.harvesting;
  const waiting=field.taskRequest(farm,actor,'job',teaching,'farming:0');
  assert.equal(waiting.unpaid,true);
  assert.equal(field.resolve(farm,actor,waiting,.5,.5,forbiddenGain).practice,undefined);
  const result=field.resolve(farm,actor,waiting,1,.5,forbiddenGain);
  assert.equal(result.practice,true);
  assert.equal(result.progress,undefined);
  Reid.select(actor,'water');
  const crop=Reid.bed(actor).find(row=>row.row===2).crop;
  assert.ok(Farm.tend(crop,actor.uid));
  assert.ok(Reid.record(actor,{type:'water',row:2,care:crop.care}));
  assert.equal(Reid.completed(actor,'water'),true);
  assert.equal(Reid.bed(JSON.parse(JSON.stringify(actor)))[1].damp,true);
  assert.deepEqual(farm,before);
  assert.deepEqual(actor.sk,{farming:0});
  assert.equal(actor.farmGoods,undefined);
});

test('legacy rod selection migrates once while the exact displaced weapon stays in the bag', () => {
  const sword = {id:'sword', stats:{dmg:20}};
  const actor = {inv:[sword], eq:{weapon:sword.id}, fishingRod:{id:'starter-rod', equipped:true}};
  Reid.migrateRod(actor);
  assert.equal(Reid.hasEquippedRod(actor), true);
  assert.deepEqual(actor.fishingRod, {id:'starter-rod'});
  assert.equal(actor.inv[0], sword);
  actor.eq.weapon = sword.id;
  Reid.migrateRod(actor);
  assert.equal(Reid.hasEquippedRod(actor), false);
  assert.equal(actor.eq.weapon, sword.id);
  assert.equal(Reid.issueRod(actor), false);
  assert.equal(Reid.rodItem(actor).slot, 'weapon');
});
