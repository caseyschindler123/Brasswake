'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const Fish = require('../../src/fishing_supply');
const Boats = require('../../src/personal_boats');
const Cargo = require('../../src/boat_cargo');
const Farm = require('../../src/farm');
const Seasons = require('../../src/farm_seasons');
const Careers = require(sourcePath('career_contracts'));
const Orders = require('../../src/advancement_orders');
const Rewards = require('../../src/advancement_rewards');
const Levels = require('../../src/character_levels');
const minute = 60000;

test('kit grants carry each guide without charging or sharing personal discoveries',()=>{
  const journal=require('../../src/field_journal'), inventory=require('../../src/profession_inventory');
  const farm={books:{}}, actor={uid:'guide-reader',gold:100}, other={uid:'other'};
  const ctx={actor,worldId:2,farm};
  for(const [book,kitId] of Object.entries(journal.guideKits)){
    assert.equal(journal.owned(farm,book,null,actor,2),false);
    const tool={id:'starter-'+kitId,kitId,group:'tools',name:'Starter tool'};
    const quote=inventory.quote(ctx,{kind:'grant',kitId,tool});
    assert.ok(quote.ok);
    assert.ok(inventory.apply(ctx,quote).ok);
    assert.equal(actor.gold,100);
    assert.equal(journal.owned(farm,book,null,actor,2),true);
    assert.equal(journal.owned(farm,book,null,actor,1),false);
    assert.equal(journal.owned(farm,book,null,other,2),false);
    assert.equal(journal.owned(farm,book,null,structuredClone(actor),2),true);
    assert.equal(inventory.quote(ctx,{kind:'book',bookId:book}).ok,false);
  }
  assert.deepEqual(farm.books,{});
  assert.equal(journal.owned({books:{plants:true}},'plants'),true);
});

test('a researched page charges once and becomes a report only after binding in its own kit',()=>{
  const journal=require('../../src/field_journal'), inventory=require('../../src/profession_inventory');
  const market=require('../../src/interface/profession_merchant_view');
  journal.installWilderness(require('../../src/wilderness_species'));
  journal.installEcology(require('../../src/outdoor_ecology'));
  journal.installFishing(require('../../src/fishing_catalog'));
  const actor={uid:'reader',gold:99};
  const context=kitId=>({actor,worldId:0,kitId});
  const stock=day=>market.fieldPageProducts({context,inventory,journal},1,day);
  for(let region=1;region<=8;region++) {
    const pages=journal.research(region,1);
    assert.equal(pages.length,3);
    assert.ok(pages.every(row=>!row.entry.site && row.entry.tierName!=='Legendary'));
  }
  assert.equal(stock(1).length,3);
  assert.notDeepEqual(stock(1).map(p=>p.id),stock(2).map(p=>p.id));
  const product=stock(1)[0],code=product.id.slice('study:'.length),page=journal.leaf(code);
  assert.equal(product.quote().available,false);
  const kits=inventory.normalize(actor,0).kits={taming:{tier:1},field:{tier:1}};
  assert.equal(product.apply().status,'rejected');
  actor.gold=200;
  assert.equal(product.quote().amount,100);
  assert.equal(product.apply().status,'committed');
  assert.equal(actor.gold,100);
  assert.equal(product.apply().status,'rejected');
  assert.equal(actor.gold,100);
  const ref={store:'fieldLeaves',id:code};
  assert.equal(inventory.bindPage(context('field'),'field',ref).ok,false);
  assert.equal(inventory.bindPage({...context('taming'),worldId:1},'taming',ref).ok,false);
  kits.taming.banked=true;
  assert.equal(inventory.bindPage(context('taming'),'taming',ref).ok,false);
  delete kits.taming.banked;
  assert.equal(journal.page(actor,page.book,page.id).status,'unrecorded');
  assert.equal(inventory.bindPage(context('taming'),'taming',ref).ok,true);
  assert.equal(inventory.bindPage(context('taming'),'taming',ref).ok,false);
  assert.equal(product.quote().available,false);
  const saved=structuredClone(actor), report=journal.knowledge(saved,page.book,page.id);
  assert.equal(report.status,'reported');
  assert.equal(report.total,0);
  assert.deepEqual(report.cells,[]);
  assert.equal(journal.leaves(saved).find(row=>row.code===code).read,true);
  assert.equal(journal.page({uid:'other'},page.book,page.id).status,'unrecorded');
});

test('an identification can show Nell’s note without leaking a sealed habitat',()=>{
  const view=require('../../src/interface/field_guide_view');
  const doc={createElement:()=>({children:[],dataset:{},append(node){this.children.push(node);}})};
  const note=require('../../src/story/kell_archive').facts({detail:'Identification result',durationMs:3600000});
  const sheet=view.spreadView(doc,{book:'plants',name:'Liberty Cap',rank:'Identified by Nell Vesper',
    note,facts:[['Habitat','Hidden marsh']],stats:[['Gathered',0]]});
  const read=node=>[node.textContent,...node.children.flatMap(read)].filter(Boolean);
  const text=read(sheet);
  assert.ok(text.includes('Identified by Nell Vesper'));
  assert.ok(note.length>0&&note.every(line=>text.includes(line)));
  assert.ok(!text.includes('Hidden marsh'));
});

test('guide index keeps sealed names hidden and limits each spread to eight sketches',()=>{
  const view=require('../../src/interface/field_guide_view');
  const rows=Array.from({length:11},(_,id)=>({id,label:id===10?'Unknown':'Trout '+id,known:id<10,confirmed:id<8}));
  const first=view.index(rows),last=view.index(rows,{all:true,start:80});
  assert.equal(first.entries.length,8);
  assert.equal(first.discovered,8);
  assert.equal(first.order.length,10);
  assert.equal(last.page,1);
  assert.equal(last.entries.length,3);
  assert.equal(last.entries.at(-1).known,false);
  assert.ok(!last.order.includes(10));
  assert.equal(view.index(rows,{query:'Trout 9'}).entries[0].id,9);
  assert.equal(view.index(rows,{query:'Unknown'}).entries.length,0);
});

test('fishing ground refills on personal play time while cell depletion is shared', () => {
  const world = {}, anne = {uid:'anne'}, jo = {uid:'jo'};
  for (let i=1; i<=4; i++) assert.equal(Fish.spend(world, anne, 'bay', 1).n, i);
  assert.equal(Fish.spend(world, anne, 'bay', 2), null);
  assert.equal(Fish.left(world, jo, 'bay', 2), 4);
  assert.equal(Fish.reserveCell(world, '7,4'), true);
  Fish.advance(world, jo, 2*minute-1);
  assert.equal(Fish.reserveCell(world, '7,4'), false);
  Fish.advance(world, jo, 1);
  assert.equal(Fish.reserveCell(world, '7,4'), true);
  Fish.advance(world, anne, 6*minute-1);
  assert.equal(Fish.left(world, anne, 'bay', 2), 0);
  world.fishingSupply = Fish.normalize(JSON.parse(JSON.stringify(world.fishingSupply)));
  Fish.advance(world, anne, 1);
  assert.equal(Fish.left(world, anne, 'bay', 2), 1);
  Fish.advance(world, anne, 18*minute);
  assert.equal(Fish.left(world, anne, 'bay', 2), 4);
});

test('skiff purchase, berth occupancy, cargo weight, identity and stale transfers', () => {
  const actor = { uid:'anne', gold:599, bandages:2000 };
  const berth = [4,4,4,5];
  const purchase = () => Boats.purchase(actor, 1, Boats.docks[0], berth);
  assert.equal(purchase(), null);
  actor.gold++;
  actor.boats = purchase();
  assert.equal(purchase(), null);
  const load = { boatId:1, revision:0, from:'pack', to:'hold', selection:{id:'bandages',count:1666} };
  const cargo = Cargo.applyTransfer(actor, 1, load);
  assert.equal(cargo.usedMg, 49980000);
  assert.equal(cargo.freeMg, 20000);
  assert.equal(actor.bandages, 334);
  const saved = structuredClone(actor);
  assert.equal(Cargo.applyTransfer(actor, 1, load).reason, 'stale');
  assert.equal(Cargo.applyTransfer(actor, 1, { ...load, revision:1, selection:{id:'bandages',count:1} }).reason, 'full');
  const unload = { boatId:1, revision:1, from:'hold', to:'pack', selection:{id:cargo.entryId,count:1666} };
  assert.equal(Cargo.applyTransfer(actor, 2, unload).reason, 'boat');
  assert.equal(Cargo.applyTransfer({ ...actor, uid:'jo' }, 1, unload).reason, 'boat');
  assert.deepEqual(actor, saved);
  assert.equal(Cargo.applyTransfer(actor, 1, unload).ok, true);
  assert.equal(Cargo.view(actor, 1, 1).usedMg, 0);
  assert.equal(actor.bandages, 2000);
});

test('seasonal farming charges once, pauses in winter and resumes at the next chore', () => {
  const farm = Farm.create(), bag = {'seed:oats':1};
  farm.gold = 101;
  assert.equal(Farm.claimTile(farm, 'home', '2,3'), true);
  assert.equal(Farm.claimTile(farm, 'home', '2,3'), false);
  const tile = farm.parcels.home.tiles['2,3'];
  const winter = { region:1, calendar:{season:'winter'} };
  const spring = { region:1, calendar:{season:'spring'}, weather:{kind:'rain',intensity:.5} };
  assert.equal(Farm.sow(farm, tile, bag, 'oats', 100, winter), false);
  assert.equal(Seasons.conditions('oats', {greenhouse:true}, winter).canSow, true);
  assert.equal(Seasons.conditions('barley', {}, { ...winter, region:7 }).canSow, true);
  assert.equal(Farm.sow(farm, tile, bag, 'oats', 100, spring), true);
  assert.equal(farm.gold, 0);
  assert.deepEqual(bag, {});
  const matured = [];
  const play = (env,minutes) => Farm.advance(farm, minutes*minute, plant => matured.push(plant.life), {atPlot:()=>env});
  play(spring, 3);
  assert.equal(tile.crop.wateredBy, 'rain');
  play(winter, 12);
  assert.equal(tile.crop.elapsed, 3*minute);
  play(spring, 6);
  assert.equal(tile.crop.elapsed, 6*minute);
  assert.equal(Farm.tend(tile.crop, 'anne'), true);
  play(spring, 7);
  play(spring, 7);
  assert.deepEqual(matured, [tile.crop.life]);
});

test('master career stage receipts pay once and earn a single character-bound level unlock', () => {
  const actor = { uid:'anne', ...Levels.newProgression('crafter'), inv:[] };
  actor.progression.xp = 93000;
  actor.sk.farming = 95;
  const context = { actorId:actor.uid, worldId:1, inventoryRevision:0 };
  const state = Careers.fresh();
  let time = 0;
  for (let contract = 1; contract <= 8; contract++) {
    assert.equal(Levels.readGuaranteedCap(actor, 55, context).ok, false);
    const job = Careers.accept(state, actor, 'farming', 4, 1, time);
    assert.ok(job);
    assert.equal(Careers.settle(state, actor.uid, job.id, 0, 1, time), null);
    for (let stage = 0; stage < 3; stage++) {
      // Leave room between visits for regional buyer funds to refresh.
      time += 12*minute;
      Careers.credit(state, actor.uid, 640000);
      const settle = uid => Careers.settle(state, uid, job.id, stage, 1, time);
      assert.equal(settle('jo'), null);
      const receipt = settle(actor.uid);
      assert.equal(receipt.amount, [266,267,267][stage]);
      assert.equal(settle(actor.uid), null);
      const earned = Rewards.careerAdvancement(job, receipt, 95);
      if (stage < 2) assert.equal(earned, null);
      else {
        assert.equal(earned.minutes, 32);
        actor.advancementGuarantee = Rewards.creditGuarantee(actor.advancementGuarantee, 50, earned);
        assert.deepEqual(Rewards.creditGuarantee(actor.advancementGuarantee, 50, earned), actor.advancementGuarantee);
      }
    }
    assert.equal(job.paid, 800);
    assert.equal(actor.advancementGuarantee.minutes, Math.min(240, 32*contract));
  }
  assert.equal(Levels.readGuaranteedCap(actor, 55, { ...context, actorId:'jo' }).ok, false);
  const unlock = Levels.readGuaranteedCap(actor, 55, context);
  assert.equal(unlock.ok, true);
  Object.assign(actor, unlock.delta);
  assert.equal(Levels.view(actor).unlockedCap, 55);
  assert.equal(Levels.view(actor).xp, 93000);
  assert.equal(Levels.readGuaranteedCap(actor, 55, context).ok, false);
});

test('a sponsored issue requires distinct output, work and review before one payout', () => {
  const state = Orders.fresh(), actor = { uid:'anne', sk:{smith:95} };
  const target = { recipient:actor.uid, skill:'smith', skillTier:1 };
  const order = Orders.accept(state, 'fittings', actor, target, 0, 8, 0, true);
  const issue = id => Orders.serviceOrder(state, actor.uid, 'uncommon', id, true, 0);
  assert.equal(issue('helm'), true);
  assert.equal(issue('helm'), false);
  assert.equal(issue('mail'), true);
  const settle = () => Orders.settle(state, actor.uid, 24*minute, order.draw);
  assert.equal(Orders.credit(state, actor.uid, 'profession', 24*minute - 1), true);
  assert.equal(Orders.progress(order, 24*minute).ready, false);
  Orders.credit(state, actor.uid, 'profession', 1);
  assert.equal(settle(), null);
  order.review = true;
  const receipt = settle();
  assert.equal(receipt.payout, 375);
  assert.equal(receipt.reward, 'retrain');
  assert.deepEqual(receipt.target, target);
  assert.equal(settle(), null);
});

test('replacement seed requires a personal harvest and spends the shared local workday',()=>{
  const farm=Farm.create(), actor={harvestedCrops:{}};
  farm.gold=50;
  for(const [region,id,skill,price] of [[2,'clover',15,8],[3,'carrot',30,6],[5,'pear',45,12],
    [6,'silverthorn',75,24],[7,'barley',60,14]]){
    const quote=(owner=actor,household=farm)=>Farm.replacementSeed(household,owner,region,id,skill);
    assert.equal(Farm.replacementSeed(farm,actor,1,id,100),null);
    assert.match(quote().reason,/Harvest/);
    actor.harvestedCrops[id]=true;
    assert.match(Farm.replacementSeed(farm,actor,region,id,skill-1).reason,/Farming/);
    assert.deepEqual(quote(),{price,reason:null});
    const older={fieldJournal:{pages:{['plants:plant.'+id]:{events:[{kind:'harvest',quantity:1}]}}}};
    assert.deepEqual(quote(older),{price,reason:null});
    farm.seedOrders[id]=Farm.currentDay(farm);
    assert.match(quote(older,Farm.normalize(farm)).reason,/workday/);
    farm.time+=Farm.day;
    assert.equal(quote(older).reason,null);
  }
  assert.equal(Farm.replacementSeed(farm,actor,2,'duskflower',100),null);
  assert.equal(Farm.replacementSeed(farm,actor,7,'glassbell',100),null);
  assert.equal(Farm.replacementSeed(farm,actor,1,'oats',100),null);
});

test('remote plots use their saved cells for independent frost and rain checks',()=>{
  const farm=Farm.create(), bag={'seed:oats':2};
  farm.gold=500;
  const spring={region:6,calendar:{season:'spring'}};
  const tiles=['-3,2','11,0'].map(cell=>{
    assert.ok(Farm.claimTile(farm,'home',cell));
    const t=farm.parcels.home.tiles[cell];
    assert.ok(Farm.sow(farm,t,bag,'oats',100,spring));
    return t;
  });
  Farm.advance(farm,3*minute,()=>assert.fail('early maturity'),{atPlot(home,tile,cell){
    assert.equal(home,'home');
    assert.equal(tile,farm.parcels[home].tiles[cell]);
    return {...spring,weather:{kind:cell==='-3,2'?'rain':'snow',intensity:.55}};
  }});
  assert.equal(tiles[0].crop.wateredBy,'rain');
  assert.equal(tiles[1].crop.elapsed,0);
});

test('plot weather resolves blueprint and legacy offsets and the correct town rental',()=>{
  const game=require('node:fs').readFileSync(sourcePath('game'),'utf8');
  const source=game.slice(game.indexOf('  function ruralEnvironment('),game.indexOf('  const farmState='));
  const homes={old:{r:3,x:40,y:84,w:2,h:4},local:{r:7,blueprint:'7-cottage',x:31,y:29}};
  const project=new Function('Estates','homeById','Scene','calendarWeather',
    source+'return ruralEnvironment')(require(sourcePath('estates')),id=>homes[id],
      {surfaceNursery:r=>r===6?{x:42,y:71}:null},(...site)=>site);
  const at=hid=>project({hid,r:1,x:2,y:3,cell:'-3,2'},{season:'spring'}).weather;
  assert.deepEqual(at('old'),[3,41,92]);
  assert.deepEqual(at('local'),[7,28,31]);
  assert.deepEqual(at('lease:6:actor'),[6,42,71]);
});

const Lessons=require(sourcePath('reid_lessons'));
const Cat=require(sourcePath('dock_cat_practice'));
const Field=require('../../src/farm_field');
test('Reid restores prior tracking on pause, saves the seed and needs a real watering before graduation',()=>{
  const actor={uid:'a',trackedTask:'town.work',firstDay:{stage:'activity'}};
  const water={type:'water',row:2,care:1};
  assert.equal(Lessons.select(actor,'water'),'water');
  assert.equal(actor.trackedTask,'lesson.water');
  assert.equal(Lessons.record(actor,water),false);
  assert.equal(Lessons.bed(actor)[1].crop,null);
  assert.equal(Lessons.sow(actor,Farm),true);
  assert.equal(Lessons.sow(actor,Farm),false);
  assert.equal(actor.farmGoods,undefined);
  Lessons.select(actor,null);
  assert.equal(actor.trackedTask,'town.work');
  const restored=JSON.parse(JSON.stringify(actor));
  Lessons.select(restored,'water');
  const crop=Lessons.bed(restored)[1].crop;
  assert.equal(Farm.chore(crop).kind,'Water');
  assert.ok(Farm.tend(crop,restored.uid));
  assert.equal(Lessons.record(restored,{...water,row:1}),false);
  assert.equal(Lessons.record(restored,{...water,care:crop.care}),true);
  assert.equal(restored.trackedTask,'first-day');
  assert.equal(Lessons.state(restored).active,null);
  assert.equal(Lessons.record(restored,water),false);
  assert.equal(Lessons.graduated(restored),false);
  assert.equal(Lessons.completed(actor,'water'),false);
});
test('Reid checks the right receipt for all six lessons, preserves a new pin and respects historic graduation',()=>{
  const actor={uid:'a',trackedTask:false,eq:{weapon:'starter-rod'}};
  assert.deepEqual(Object.keys(Lessons.titles).sort(),Object.keys(Lessons.kits).sort());
  assert.equal(Lessons.kits.tonic,'alchemy');
  assert.equal(Lessons.kits.crafting,'crafting');
  Lessons.select(actor,'oats');
  assert.equal(Lessons.record(actor,{type:'wild-harvest',speciesId:'pear',samples:1}),false);
  assert.equal(Lessons.record(actor,{type:'wild-harvest',speciesId:'oats',samples:0}),false);
  assert.equal(Lessons.record(actor,{type:'wild-harvest',speciesId:'oats',samples:2}),true);
  assert.equal(actor.trackedTask,false);
  Lessons.select(actor,'tonic');
  assert.equal(Lessons.record(actor,{type:'crafting'}),false);
  assert.equal(Lessons.record(actor,{type:'tonic'}),true);
  assert.equal(Lessons.record(actor,{type:'tonic'}),false);
  Lessons.select(actor,'fishing');
  assert.equal(Lessons.state(actor).atPier,true);
  Lessons.issueRod(actor);
  const receipt={fid:'f1-pier',destination:{access:'shore',owner:'a',world:1},species:'fish-harbor-sprat',sequence:1,castId:'1:a:cast:1'};
  assert.equal(Lessons.record(actor,{type:'pier-landing',receipt:{...receipt,castId:'1:other:cast:1'}}),false);
  assert.equal(Lessons.record(actor,{type:'pier-landing',receipt}),true);
  Lessons.select(actor,'taming');
  assert.equal(Lessons.state(actor).atPier,false);
  Lessons.record(actor,{type:'cat'});
  const page={entity:{kind:'fieldcat',species:'a11',r:1,life:1}};
  const start=Cat.request(actor,0,page);
  assert.equal(Cat.resolve(actor,0,start,0,Field.tameBars).practice,false);
  assert.equal(Cat.resolve(actor,0,start,1,Field.tameBars),null);
  assert.equal(Cat.soothe(actor,0,Cat.request(actor,0,page)),true);
  assert.equal(Cat.soothe(actor,0,Cat.request(actor,0,page)),false);
  let result;
  for(let i=0;i<5&&!result?.practice;i++)result=Cat.resolve(actor,0,Cat.request(actor,0,page),1,Field.tameBars);
  assert.equal(result.practice,true);
  assert.equal(Lessons.record(actor,{type:'cat-training',species:'a11',success:result.practice}),true);
  Lessons.select(actor,'water');
  Lessons.sow(actor,Farm);
  assert.equal(Lessons.record(actor,{type:'water',row:2,care:1}),true);
  const old=structuredClone(actor);
  old.reidLessons.departed=true;
  assert.equal(Lessons.departed(old),true);
  assert.equal(Lessons.depart(actor),false);
  Lessons.select(actor,'crafting');
  actor.trackedTask='unrelated';
  assert.equal(Lessons.record(actor,{type:'crafting'}),true);
  assert.equal(actor.trackedTask,'unrelated');
  assert.equal(Lessons.depart(actor),true);
  assert.equal(Lessons.depart(actor),false);
  const legacy={reidLessons:{v:1,gathered:2,active:'oats'}};
  Lessons.captureHistoricPier(legacy);
  assert.equal(Lessons.completed(legacy,'oats'),true);
  assert.equal(Lessons.state(legacy).active,null);
});
