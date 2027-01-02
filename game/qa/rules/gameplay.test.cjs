'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');

test('Harbour Card Room has a clear south entrance into one fitted gaming hall',()=>{
  const town=require('../../src/tallyport_plan');
  const hall=town.buildings.find(b=>b.id===5),ground=hall.levels.find(l=>l.name==='Ground');
  assert.deepEqual([hall.w,hall.h],[14,7]);
  assert.deepEqual(hall.doors.map(d=>[d.side,d.k,d.span]),[['S',7,2]]);
  assert.deepEqual(ground.rooms.map(r=>[r.x,r.y,r.w,r.h]),[[0,0,14,7]]);
  const clear=fit=>fit.every(([,x,y,w,h])=>x>=0&&y>=0&&x+w<=14&&y+h<=7&&
    (y+h<=4||x+w<=7||x>=9));
  assert.ok(clear(ground.fit));
  assert.ok(!clear([...ground.fit,['Blocked threshold',7,6,1,1]]));
  for(const x of [7,8])assert.ok(town.spurs.some(s=>s.path.some(([u,v])=>u===hall.x+x&&v===hall.y+7)));
});

const Levels = require('../../src/character_levels');
const Battle = require('../../src/battle_rules');
const Combat = require(sourcePath('live_combat'));
const Dungeon = require('../../src/dungeon_progress');
const Story = require(sourcePath('ilva_story'));
const Transitions = require(sourcePath('world_transitions'));
const Farm = require('../../src/farm');
const Markets = require('../../src/regional_markets');
const Calendar = require('../../src/world_calendar');
const Cast = require('../../src/fishing_cast');
const Find = require('../../src/fishing_rewards');
const Navigation = require(sourcePath('navigation'));
const Movement = require(sourcePath('movement'));

test('starting characters, level thresholds, capped XP and story rewards', () => {
  for (const preset of ['warrior', 'thief', 'mage', 'crafter']) {
    const player = { uid: 'a', ...Levels.newProgression(preset) };
    assert.equal(Levels.view(player).level, 1);
    for (const [xp, level] of [[51,1],[52,2],[178,2],[179,3],[92999,49],[93000,50]]) {
      player.progression.xp = xp;
      assert.equal(Levels.view(player).level, level);
    }
    player.progression.xp = 92999;
    const award = { type:'award-xp', actorId:'a', source:'story', isMain:true, milestone:1 };
    assert.equal(Levels.apply(player, { ...award, actorId:'b' }).code, 'wrong-actor');
    const result = Levels.apply(player, award);
    assert.equal(result.receipt.acceptedXp, 1);
    assert.ok(result.receipt.overflowXp > 0);
    assert.equal(player.progression.xp, 92999);
    Object.assign(player, result.delta);
    assert.equal(player.progression.xp, 93000);
    assert.equal(Levels.apply(player, award).code, 'duplicate-event');
  }
});

test('skill spending binds the quote to player, world, inventory and requested effect', () => {
  const player = { uid:'a', ...Levels.newProgression('warrior') };
  const context = { actorId:'a', worldId:1, inventoryRevision:2 };
  const request = { type:'allocate', context, skills:{ swords:2 } };
  assert.equal(Levels.quote(player, request).code, 'insufficient-points');
  player.progression.xp = 52;
  const { quoteToken } = Levels.quote(player, request);
  const operation = { ...request, quoteToken };
  for (const change of [{ worldId:2 }, { inventoryRevision:3 }]) {
    assert.equal(Levels.apply(player, { ...operation, context:{ ...context, ...change } }).code, 'stale-quote');
  }
  assert.equal(Levels.apply(player, { ...operation, skills:{ swords:1 } }).code, 'stale-quote');
  assert.equal(Levels.apply(player, { ...operation, context:{ ...context, actorId:'b' } }).code, 'wrong-actor');
  const applied = Levels.apply(player, operation);
  assert.equal(player.sk.swords, 40);
  Object.assign(player, applied.delta);
  assert.equal(player.sk.swords, 42);
  assert.equal(Levels.view(player).skill.unspent, 6);
  assert.equal(Levels.apply(player, operation).code, 'stale-quote');
});

test('the guided hunt keeps five actions with the help tier through its final strike', () => {
  const sequence = Combat.basicSequence();
  Combat.bindSequence(sequence, 0);
  Combat.fillSequence(sequence, 2);
  for (let i=5;i>0;i--) {
    assert.equal(sequence.pips,i);
    assert.equal(sequence.assistTier,2);
    Combat.commitBasic(sequence);
  }
  assert.equal(sequence.assistTier,0);
  Combat.fillSequence(sequence,1);
  Combat.bindSequence(sequence, 1);
  assert.equal(sequence.pips,0);
  const grades = ['wrong', 'partial', 'close', 'correct'];
  assert.deepEqual(grades.map(g => Battle.gradedOdds(50, 50, g, .75).p), [3,20,30,50]);
  assert.equal(Battle.rankAccuracy(0, 100, 1), 50);
  assert.equal(Battle.rankAccuracy(0, 100, 2), 0);
  assert.equal(Battle.intent({role:'brute'}, 0).swings, 0);
  assert.equal(Battle.intent({role:'brute'}, 1).id, 'crushing-blow');
});

test('paused combat never spends recovery time and moving only slows certain weapons', () => {
  for (const [weapon, remaining] of [['swords',2], ['axes',2], ['maces',2], ['magery',1.65], ['archery',1.65], ['support',1]]) {
    const state = Combat.recovery(2, weapon);
    Combat.advanceRecovery(state, 60, false, true);
    assert.equal(state.remaining, 2);
    Combat.advanceRecovery(state, 1, true);
    assert.equal(state.remaining, remaining);
    Combat.advanceRecovery(state, 3, false);
    assert.equal(state.remaining, 0);
  }
});

test('dungeon requires seals and boss, grants one claim per day and remembers the story keeper', () => {
  const player = {};
  const run = Dungeon.ensure(player, 1, 4);
  const lieutenant = { id:'turnkey', lieutenant:true, floor:0 };
  assert.equal(Dungeon.defeat(run, lieutenant, 100), true);
  assert.equal(Dungeon.defeat(run, lieutenant, 101), false);
  assert.equal(Dungeon.canVault(run, 2), false);
  assert.equal(Dungeon.defeat(run, { id:'keeper', kind:'keeper', deepBoss:true, storyKeeper:true }, 110), true);
  assert.equal(Dungeon.canVault(run, 2), true);
  assert.equal(Dungeon.canVault(run, 3), false);
  assert.equal(Dungeon.claim(run, 'vault'), true);
  assert.equal(Dungeon.claim(Dungeon.ensure(player, 1, 4), 'vault'), false);
  const tomorrow = Dungeon.ensure(player, 1, 5);
  assert.equal(Dungeon.canVault(tomorrow, 2), false);
  assert.equal(tomorrow.storyKeeper, true);
  assert.equal(Dungeon.alive(tomorrow, lieutenant, 100 + Dungeon.IMPORTANT_RESPAWN), true);
});

test('farm sowing, crop care and harvest cannot spend a seed twice', () => {
  const farm = Farm.create(), bag = { 'seed:oats':2 }, plot = { soil:'tilled' };
  farm.gold = 2;
  assert.equal(Farm.sow(farm, plot, bag, 'oats', 100), true);
  assert.equal(Farm.sow(farm, plot, bag, 'oats', 100), false);
  assert.equal(farm.gold, 1);
  assert.deepEqual(bag, { 'seed:oats':1 });
  assert.equal(Farm.tend(plot.crop, 'gardener'), true);
  assert.equal(Farm.tend(plot.crop, 'gardener'), false);
  assert.deepEqual(Farm.harvest('oats', 1, .2), { seeds:2, samples:3, hit:0 });
  assert.equal(Farm.harvest('oats', .5, .2).samples, 0);
});

test('season and productive-time changes invalidate old offers and preserve buyer budgets', () => {
  const state = Markets.fresh();
  const offer = { buyer:'mill', product:'crop:oats', time:0, budget:45, max:5,
    base:10, group:'grain', calendar:{ season:'spring', day:5 } };
  const quote = Markets.quote(state, offer);
  assert.equal(quote.price, 11);
  assert.equal(quote.max, 4);
  const winter = { ...offer, calendar:{ season:'winter', day:5 } };
  const later = { ...offer, time:720000 };
  for (const other of [winter, later, { ...offer, buyer:'bakery' }]) {
    assert.equal(Markets.charge(state, other, 1, quote), false);
  }
  assert.deepEqual(state.buyers, {});
  assert.equal(Markets.charge(state, offer, 4, quote), true);
  assert.equal(Markets.charge(state, offer, 1, quote), false);
  assert.equal(Markets.balance(state, 'mill', 719999, 45).gold, 1);
  assert.equal(Markets.balance(state, 'mill', 720000, 45).gold, 45);
});

test('sleep cannot be replayed or repay itself, and ten played days change the season', () => {
  const calendar = Calendar.fresh(37);
  const preview = Calendar.sleepPreview(calendar, 'night');
  assert.equal(Calendar.sleepCommit(calendar, preview), true);
  assert.equal(Calendar.sleepCommit(calendar, preview), false);
  assert.equal(Calendar.snapshot(calendar).phase, 'night');
  const debt = calendar.sleepDebtMs;
  Calendar.advance(calendar, Calendar.DAY, 0);
  assert.equal(calendar.sleepDebtMs, debt);
  assert.equal(Calendar.sleepPreview(calendar, 'dawn').ok, false);
  for (let i = 1; i < 10; i++) Calendar.advance(calendar, Calendar.DAY, Calendar.DAY);
  assert.equal(Calendar.snapshot(calendar).season, 'summer');
  assert.equal(Calendar.sleepPreview(calendar, 'dawn').ok, true);
});

test('only a landed, kept catch can use its reserved find', () => {
  assert.equal(Cast.hookChance(100, 0, Cast.SWEEP), 0);
  assert.ok(Cast.hookChance(100, 0, Cast.SWEEP / 2) > .9);
  const candidate = { id:'fish-harbor-sprat', kind:'bite', find:Find.reserve(() => 0) };
  const cast = { status:'landed', id:'angler:cast:1', skill:10, candidate, context:{region:1} };
  const receipt = { kept:true, rareRigAwarded:false, collectorOpportunity:false };
  const loot = Find.select(cast, receipt);
  assert.equal(loot.kind, 'coins');
  assert.equal(loot.count, 1);
  assert.deepEqual(Find.select(structuredClone(cast), receipt), loot);
  assert.equal(Find.select({ ...cast, status:'lost' }, receipt), null);
  assert.equal(Find.select(cast, { ...receipt, kept:false }), null);
  assert.equal(Find.select(cast, { ...receipt, collectorOpportunity:true }), null);
});

test('successive routes reuse cleared pages and ferry distances but read current links and blockers',()=>{
  const {runInNewContext}=require('node:vm');
  const {readFileSync}=require('node:fs');
  let pages=0,mins=0;
  const math=Object.create(Math);
  math.min=(...values)=>{mins++;return Math.min(...values);};
  const Nav=runInNewContext(readFileSync(sourcePath('navigation'),'utf8')+'\nNavigation',{
    Math:math,Int32Array:class extends Int32Array{constructor(size){super(size);pages++;}}
  });
  const closed=new Set();
  const open=(x,y)=>x%4!==3&&!closed.has(y*20+x);
  const ferries=Array.from({length:4},(_,i)=>({id:'public'+i,from:[4*i+2,1],to:[4*i+4,1]}));
  const navigator=Nav.create(19,3,open);
  const check=(links=ferries,limit=57)=>{
    const args=[[0,1],[18,1],links,limit];
    const result=structuredClone(navigator.route(...args));
    assert.deepEqual(result,Navigation.create(19,3,open).route(...args));
    return result;
  };
  assert.equal(check().boarding.route,'public0');
  const first=mins,initial=pages;
  mins=0;
  ferries[0].id='private';
  assert.equal(check().boarding.route,'private');
  assert.ok(mins<first,'unchanged ferry coordinates should reuse the lower bounds');
  assert.equal(pages,initial,'a second search should reuse its scratch pages');
  assert.equal(check(ferries,2),null);
  closed.add(22);
  assert.equal(check(),null);
  closed.clear();
  ferries[0].from[1]=0;
  assert.deepEqual(check().path.at(-1),[2,0]);
  assert.equal(check(ferries.slice(1)),null);
  assert.equal(check(ferries.reverse()).boarding.route,'private');
});

test('sliced searches preserve exact tile order and keep simultaneous player routes independent',()=>{
  const closed=(x,y)=>x===64&&y!==45||x===40&&y<35;
  const nav=Navigation.create(130,90,(x,y)=>!closed(x,y));
  const links=[{id:'west',from:[38,53],to:[91,74]}];
  const tasks=[[[3,33],[115,31],links],[[115,45],[2,41],[]],[[30,11],[91,72],links]];
  const expected=tasks.map(args=>nav.route(...args));
  const jobs=tasks.map(args=>nav.search(...args));
  let calls=0;
  while(jobs.some(j=>!j.reason)){
    for(const j of jobs){
      const before=j.expanded;
      j.advance(37);
      assert.ok(j.expanded-before<=37);
    }
    if(!calls++)assert.deepEqual(nav.route(...tasks[1]),expected[1]);
    assert.ok(calls<500);
  }
  assert.deepEqual(jobs.map(j=>j.result),expected);
  const cancelled=nav.search(...tasks[0]);
  cancelled.advance(20);cancelled.cancel();cancelled.advance();
  assert.equal(cancelled.reason,'cancelled');
  assert.equal(cancelled.result,null);
  const north=Navigation.create(2176,3264,()=>true).search([150,2520],[150,520]);
  north.advance();
  assert.ok(north.peakPages<=65,'a northbound route reuses adjacent rows');
});

test('invalid, exhausted, enclosed and capped searches are distinct and directed edges invalidate a retry',()=>{
  const nav=Navigation.create(160,160,(x,y)=>x!==73);
  const check=(job,reason)=>{
    job.advance();assert.equal(job.reason,reason);assert.equal(job.result,null);
  };
  check(nav.search([0,0],[73,0]),'invalid');
  check(nav.search([0,0],[74,0]),'exhausted');
  const island=Navigation.create(160,160,(x,y)=>Math.abs(120-x)+Math.abs(100-y)!==1);
  check(island.search([0,0],[120,100],[],5000,{rejectEnclosedGoal:true}),'enclosed');
  let open=false;
  const gate=Navigation.create(300,120,()=>true,(x,y,u,v)=>x!==151||u!==152||open&&v===60);
  const trace=new Uint32Array(2000);
  const args=[[50,60],[221,60],[],2000];
  const job=gate.search(...args,{trace});
  check(job,'cap');
  const retry={trace,reason:job.reason,expanded:job.expanded};
  const same=gate.search(...args,{trace,retry});
  check(same,'cap');assert.equal(same.checked,2000);assert.equal(same.expanded,0);
  open=true;
  const fresh=gate.search(...args,{trace,retry});
  fresh.advance();
  assert.equal(fresh.reason,'found');
  assert.deepEqual(fresh.result,gate.route(...args));
});

test('route ends at ferry boarding and neither walking nor diagonal paths bypass walls', () => {
  const island = Navigation.create(5, 3, x => x !== 2);
  assert.equal(island.route([0,1], [4,1]), null);
  const ferry = { id:'crossing', from:[1,1], to:[3,1] };
  assert.deepEqual(island.route([0,1], [4,1], [ferry]), {
    path:[[0,1],[1,1]], distance:3, boarding:{route:'crossing', side:'from'}
  });
  const corner = Navigation.create(2, 2, (x, y) => x === y, null, { diagonal:true });
  assert.equal(corner.route([0,0], [1,1]), null);
  const actor = { x:0, y:1, fx:0, fy:1 }, visits = [];
  Movement.advanceOnFoot(actor, 1, 0, 8, x => x === 2, x => visits.push(x));
  assert.deepEqual(visits, [1]);
  assert.ok(actor.fx > 1 && actor.fx + Movement.radius < 1.5);
});

test('the main story needs every trial and distinct memories before one irreversible choice', () => {
  const hero = { letter:true, boss:{} };
  assert.equal(Story.stage(hero), 'archive');
  assert.equal(Story.claim(hero, 8, false), false);
  assert.equal(Story.claim(hero, 8, true), true);
  assert.equal(Story.claim(hero, 8, true), false);
  for (let region = 1; region <= 8; region++) {
    assert.equal(Story.stage(hero), 'trials');
    hero.boss[region] = 1;
  }
  assert.equal(Story.stage(hero), 'work');
  for (const region of [3,5,3]) Story.observe(hero, region, true);
  assert.equal(Story.observe(hero, 7, false), false);
  assert.equal(Story.choose(hero, 'stay', true), false);
  assert.equal(Story.observe(hero, 7, true), true);
  assert.deepEqual(Story.memories(hero), [3,5,7]);
  assert.equal(Story.choose(hero, 'stay', false), false);
  assert.equal(Story.choose(hero, 'home', true), true);
  assert.equal(Story.choose(hero, 'stay', true), false);
  assert.equal(hero.ending, 'home');
  assert.equal(Story.stage(hero), 'complete');
});

test('overlapping world event sources process a crossed boundary only once', () => {
  const world = { calendar:Calendar.fresh(1) };
  const at = world.calendar.elapsedMs;
  const sources = [
    () => [{id:'late',atMs:at+20}, {id:'early',atMs:at+1}],
    () => [{id:'early',atMs:at+1}, {id:'past',atMs:at}, {id:'future',atMs:at+21}]
  ];
  const events = Transitions.between(world, at, at+20, sources);
  const log = [];
  assert.equal(Transitions.stage(world, events, (w, e) => log.push([e.id,w.calendar.elapsedMs])), true);
  assert.deepEqual(log, [['early',at+1],['late',at+20]]);
  assert.deepEqual(Transitions.between(world, at, at+20, sources), []);
});

test('landmark intersections keep the authored side of each wall and both foot offsets',()=>{
  const Wall=require('../../src/landmark_footprints');
  const points=[[-.5,0],[3,0],[2,2],[-.5,2]];
  const delta=1e-10;
  for(const [x,y,inside] of [
    [-.5,0,true],[-.5-delta,0,false],[-.25,.75,true],
    [2.5-delta,1,true],[2.5,1,false],[2.5+delta,1,false],
    [3,0,false],[2,2,false],[.5,2,false],[.5,2-delta,true]
  ]){
    assert.equal(Wall.contains(points,x,y),inside);
    assert.equal(Wall.footInside({points},x-.5,y-15/16),inside);
    assert.equal(Wall.footInside({points,centerFeet:true},x-.5,y-.5),inside);
  }
});

test('a glancing step releases an overlapped foot but cannot tunnel through a jamb',()=>{
  const Wall=require('../../src/landmark_footprints');
  const shape={centerFeet:true,edges:[{a:[0,0],b:[4,0]},{a:[4,0],b:[5,0],door:true},{a:[5,0],b:[8,0]}]};
  const move=(who,dx,dy,distance,sealed=false)=>Movement.advanceOnFoot(who,dx,dy,distance,()=>false,undefined,
    (...s)=>Wall.footClear(shape,...s,Movement.radius,sealed,true),
    (...s)=>Wall.footSlide(shape,...s,Movement.radius,sealed));
  const hero={fx:1,fy:-.64,x:1,y:-1};
  assert.equal(Wall.footClear(shape,1,-.64,1,-.64,.16),false);
  assert.equal(move(hero,0,1,2),0);
  assert.ok(move(hero,1,1,2)>1.35);
  assert.ok(hero.fy<=-.64+1e-10);
  assert.ok(move(hero,0,-1,.12)>.11);
  assert.equal(Wall.footClear(shape,hero.fx,hero.fy,hero.fx,.4,.16,false,true),false);
  for(const sealed of [true,false]){
    const door={x:4,y:-1,fx:4,fy:-1};
    move(door,0,1,1,sealed);
    if(sealed)assert.ok(door.fy<=-.66);
    else assert.ok(Math.abs(door.fy)<1e-8);
  }
  const edge={a:[0,0],b:[4,0]};
  const [x,y]=Wall.tangent(edge,4.1,-.13,0,.05);
  assert.ok(x>0&&y>0&&y<.05);
});

test('talking and selecting creatures across open ground never extend combat or fixture contact',()=>{
  const R=require(sourcePath('interaction_rules'));
  const map={w:8,h:8,solid:new Uint8Array(64),occ:new Map()};
  const hero={fx:2,fy:3};
  for(const kind of ['mon','folk','odalys','tavern','adventurer']){
    const e={kind,fx:4.4,fy:3};
    const reach=R.interactionReach(e,kind==='tavern');
    assert.ok(Number.isFinite(R.distance(hero,e,map,null,reach)));
    assert.equal(R.distance(hero,e,map,null,R.reachFor(e,true)),Infinity);
    map.solid[27]=1;
    assert.equal(R.distance(hero,e,map,null,reach),Infinity);
    map.solid[27]=0;
    assert.equal(R.distance(hero,e,map,null,reach,()=>false),Infinity);
    e.fx=4.51;
    assert.equal(R.distance(hero,e,map,null,reach),Infinity);
  }
  for(const kind of ['corpse','dgate','chest','fish','farmwild'])
    assert.equal(R.interactionReach({kind}),R.reachFor({kind},true));
});

test('practice rotates offers even without submissions and respects the selected topic and credit window',()=>{
  const L=require('../../src/learning');
  const M=require('../../src/sql_mastery');
  const state=L.fresh(),world={sqlMastery:M.fresh()};
  const before=JSON.stringify([world,state]);
  const choose=concept=>L.practice(world,state,{circle:3,concept,exactCircle:true,seed:1});
  const seen=new Set();
  for(let i=0;i<16;i++){
    const id=['agg','group','having'][i%3],task=choose(id);
    assert.ok(task.concepts.includes(id));
    assert.equal(task.r,3);
    assert.equal(task.specialist,'3.'+(i%3));
    if(i<15)assert.equal(seen.has(task.sql),false);
    seen.add(task.sql);
  }
  assert.equal(JSON.stringify([world,state]),before);
  const other={sqlMastery:M.fresh()};
  const credited=other.sqlMastery.circles[3].recentFingerprints=L.pool(3,'3.2').slice(0,2).map(t=>t.fingerprint);
  let last;
  for(let i=0;i<16;i++){
    const t=L.practice(other,state,{circle:3,concept:'having',exactCircle:true,seed:1});
    assert.ok(!credited.includes(t.fingerprint));
    assert.notEqual(t.sql,last);
    L.record(state,t,{ok:i>0,assisted:i===0,sql:t.sql});
    last=t.sql;
  }
  for(const c of L.CONCEPTS){
    const a=L.practice(other,state,{circle:c.circle,concept:c.id,exactCircle:true});
    const b=L.practice(other,state,{circle:c.circle,concept:c.id,exactCircle:true});
    assert.ok(a.concepts.includes(c.id)&&b.concepts.includes(c.id));
    assert.notEqual(a.sql,b.sql,c.id);
  }
});

test('the work grid uses the awarded rate and practice follows current skill gaps', () => {
  const M = require('../../src/sql_mastery');
  const world = {sqlMastery:M.fresh(),learning:{ready:{select:true}}};
  const record = world.sqlMastery.circles[0];
  Object.assign(record,{attempts:10,recent:Array(10).fill(1)});
  const before = M.summary(world,0);
  assert.equal(before.automaticPercent,80);
  assert.equal(M.workGrid(before)[5][4].automaticPercent,80);
  assert.equal(M.workGrid(before)[5][4].bonusPercent,16);
  assert.equal(M.workGrid(before)[0][0].automaticPercent,0);
  assert.deepEqual(M.studyTopics(world,['select']).missing,['select']);
  record.masteredAt=1;
  record.recent.fill(0);
  const earned=M.summary(world,0);
  assert.equal(M.workGrid(earned)[earned.row][earned.column].automaticPercent,100);
  assert.equal(M.workGrid(earned)[earned.row][earned.column].bonusPercent,20);
  assert.equal(M.workGrid(earned)[0][0].automaticPercent,0);
  assert.equal(M.grid(0)[5][4].automaticPercent,100);
});

test('The mastery grid reports only qualifying results and retains help and Circle routes', () => {
  const ledger = require(sourcePath('menu_ledger'));
  const mastery = require('../../src/sql_mastery');
  const world = {sqlMastery:{circles:[,{attempts:25,recent:Array(20).fill(1),masteredAt:null,samples:[]}]}};
  const row = () => ({...mastery.summary(world,1), topic:'Sort and shape', concepts:[]});
  const model = {available:true, title:{current:'Novice',count:0,prefix:-1}, titles:[{name:'Novice',through:-1}]};
  const surface = ledger.create({available:()=>true,readMastery:()=>({...model,circles:[row()]}),route:r=>r});
  const page = {pageId:'ledger.progress'};
  const grid = surface.view(page);
  assert.equal(grid.summary,undefined);
  assert.equal(grid.actions[0].label,'?');
  assert.deepEqual(grid.rows[0].masteryCells,['25','100%','20+',String(row().allowance)]);
  world.sqlMastery.circles[1].recent[16]=0;
  assert.deepEqual(surface.view(page).rows[0].masteryCells.slice(0,3),['25','95%','3']);
  assert.equal(surface.dispatch('ledger.circle','circle-1',page).params.circle,1);
  const help=surface.dispatch('ledger.titles',null,page);
  assert.match(surface.view(help).details,/Streak/);
});

test('The seal page carries the owner’s ink without a button and shows only earned strokes', () => {
  const journal = require(sourcePath('menu_journal'));
  const entries=[{id:'field-front',label:'Unusual Findings',note:'Owner',details:'Keeper'}];
  const surface=journal.create({available:()=>true,readJournal:()=>entries,route:r=>r});
  const page={pageId:'journal',section:'story'};
  const blank=surface.view(page);
  assert.deepEqual(blank.rows,[]);
  assert.match(blank.note,/I saw this pattern in my dreams/);
  assert.equal(blank.drawings[0].path,'');
  const ink={tracing:true,path:'M0 0 L1 2',description:'One mark'};
  entries.splice(0,1,{id:'road-A',label:'Landing',note:'Day 2',details:'Landed'},
    {id:'field-tracing',label:'Tracings',drawings:[ink],details:'First mark'});
  const found=surface.view(page);
  assert.equal(found.note,blank.note);
  assert.deepEqual(found.drawings,[ink]);
  assert.equal(found.rows[0].note,'Day 2');
  const read=id=>surface.view(surface.dispatch('journal.inspect',id,page));
  assert.equal(read('road-A').details,'Landed');
  assert.equal(read('field-tracing').details,'First mark');
  assert.equal(surface.view({...page,section:'discoveries'}).note,undefined);
});

test('Attribute cards keep disabled steppers at zero and use the skills review and reset flow', () => {
  const character=require(sourcePath('menu_character'));
  const page={pageId:'character',section:'attributes'};
  const model={pointBudget:{attributes:0,skills:0},inlinePoints:false,rows:[
    ...[['str','Strength'],['dex','Dexterity'],['int','Intelligence']].map(([id,label])=>({
      id,label,count:30,points:{staged:0},actions:[1,-1].map(amount=>({
        id:amount>0?'add-point':'remove-point',label:amount>0?'Add':'Remove',
        operation:'points.stage',ref:{id,amount},reason:'No points'
      }))
    })),{id:'development',label:'Level and retraining'}
  ]};
  const surface=character.create({available:()=>true,readCharacter:()=>model,route:r=>r,execute:r=>r});
  const rows=surface.view(page).rows;
  assert.deepEqual(rows.map(row=>row.label),['STR','DEX','INT','Level and retraining']);
  const use=action=>surface.dispatch(action.id,action.targetId,page);
  for (const row of rows.slice(0,3)) {
    assert.deepEqual(row.inlineActions.map(a=>a.label),['+','−']);
    for (const button of row.inlineActions) {
      assert.equal(button.enabled,false);
      assert.equal(use(button).status,'rejected');
    }
  }
  assert.equal(rows[3].inlineActions.length,0);
  const str=model.rows[0];
  model.inlinePoints=true;
  model.pointBudget.attributes=1;
  str.actions[0].reason=undefined;
  assert.deepEqual(use(surface.view(page).rows[0].inlineActions[0]).ref,{id:'str',amount:1});
  str.points.staged=1;
  model.pointBudget.attributes=0;
  str.actions[0].reason='No points';
  str.actions[1].reason=undefined;
  model.actions=[{id:'reset-points',label:'Reset',operation:'points.reset'}];
  model.review={title:'Review',confirm:{id:'confirm',operation:'points.confirm'}};
  const staged=surface.view(page);
  assert.equal(staged.rows[0].count,31);
  assert.equal(staged.rows[0].inlineActions[0].enabled,false);
  assert.deepEqual(use(staged.rows[0].inlineActions[1]).ref,{id:'str',amount:-1});
  const [reset,review]=staged.dock.actions;
  assert.equal(use(reset).operation,'points.reset');
  const reviewPage=use(review);
  const [confirm]=surface.view(reviewPage).dock.actions;
  assert.equal(surface.dispatch(confirm.id,confirm.targetId,reviewPage).operation,'points.confirm');
});

test('The Training Hall exterior, both pupils door leaves and east exit respect continuous foot depth', () => {
  const floor=require(sourcePath('measured_floor'));
  const hall=require('../../src/tallyport_plan').buildings.find(b=>b.id===3);
  const points=floor.outline(hall,hall.levels.find(level=>level.name==='Ground'));
  const edges=points.map((a,i)=>({a,b:points[(i+1)%points.length]}));
  const origin=hall.x+hall.y;
  for(const [x,y,midpoint] of [[5.84,7.16,13.2],[6.42,7.03,14.055],[13.03,4.22,17.555]]){
    const feet={x:hall.x+x,y:hall.y+y};
    const sort=floor.facadeOrder(hall,edges,feet);
    const depth=feet.x+feet.y;
    const offset=x-y;
    const keys=[-.055,-.04,0,.002].map(delta=>sort(origin+midpoint+delta,offset-.5,offset+.5));
    assert.ok(keys.every(k=>k<depth));
    assert.ok(keys.every((k,i)=>!i||keys[i-1]<k),'Window, shell, leaf and trim keep their order');
    assert.equal(sort(origin+midpoint,offset+4,offset+5),origin+midpoint);
  }
  const behind=floor.facadeOrder(hall,edges,{x:hall.x+6.5,y:hall.y+6.6});
  assert.equal(behind(origin+14,-1,1),origin+14);
});
