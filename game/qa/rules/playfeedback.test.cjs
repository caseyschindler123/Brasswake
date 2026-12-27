'use strict';
const {sourcePath} = require('../source.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const Loot=require('../../src/menu_activity_loot');
const Inventory=require('../../src/profession_inventory');
const Menu=require(sourcePath('menu_profession'));
const Calendar=require('../../src/world_calendar');
const fs=require('node:fs');
const game=fs.readFileSync(require.resolve('../../src/game'),'utf8');

test('a body stays open through a one-tile nudge and closes on further displacement',()=>{
  for(const [point,close] of [[[0,0],false],[[1,0],false],[[0.6,0.8],false],[[0.9,0.9],true],[[-1.01,0],true]])
    assert.equal(Loot.walkedAway([0,0],point),close);
});
test('every personal stack stays reachable in an oversized bag and replaced references fail',()=>{
  const parts=Array.from({length:61},(_,entryId)=>({entryId,n:2,k:'personal',label:'Stack '+entryId}));
  const satchel=Loot.satchelFor({},parts);
  assert.equal(Loot.liveParts({L:parts},parts.map(p=>({...p}))),true);
  assert.equal(Loot.liveParts({L:parts},parts.toReversed()),false);
  let page=0;
  const seen=[];
  for(let i=0;i<4;i++){
    const view=Loot.readLoot({contextId:1,parts,page,satchel});
    assert.ok(view.rows.length<=16);
    assert.equal(view.actions[0].id,'loot.more');
    for(const row of view.rows) {
      assert.ok(row.satchelPoint);
      seen.push(row.action.target);
    }
    page=Loot.livePage(parts,page,true);
  }
  assert.deepEqual(seen,parts.map(p=>p.entryId));
  for(const p of parts.slice(0,48))p.taken=true;
  assert.equal(Loot.livePage(parts,0),3);
  assert.deepEqual(Loot.readLoot({contextId:1,parts,satchel}).actions,[]);
});
test('recovery rejects stale, expired and foreign claims and allows a 61st item without equipping it',()=>{
  const item={id:'sword',slot:'weapon',was:'weapon'};
  const actor={uid:'unit',inv:[],eq:{}};
  const c={actor,worldId:1,now:100};
  const body=actor.remains={loot:{items:[item]},until:200};
  const claim=Inventory.dropCarried(c,body);
  const intent={body,entryId:claim.entries[0].id,bodyId:claim.id};
  for(const change of [{worldId:2},{now:201},{actor:{...actor,uid:'other'}}])
    assert.equal(Inventory.recover({...c,...change},intent).ok,false);
  assert.equal(Inventory.recover(c,{...intent,bodyId:claim.id+1}).ok,false);
  actor.inv=Array.from({length:60},(_,i)=>({id:'full'+i}));
  const first = structuredClone(actor.inv);
  assert.equal(Inventory.recover(c,intent).ok,true);
  assert.deepEqual(actor.inv,[...first,{id:'sword',slot:'weapon'}]);
  assert.deepEqual(actor.eq,{});
  assert.equal(Inventory.recover(c,intent).ok,false);
});
test('new equipment remains in the bag with either an empty or occupied slot',()=>{
  const give=new Function('S',game.slice(game.indexOf('function give(it)'),game.indexOf('const attackChance='))+'return give;');
  for(const eq of [{},{weapon:'previous'}]){
    const s={inv:[],eq:{...eq}};
    give(s)({slot:'weapon',id:'award'});
    assert.deepEqual(s.eq,eq);
    assert.equal(s.inv.length,1);
  }
});
test('career review follows accepted and advanced work, keeps stale terms blocked',async()=>{
  const entry={pageId:'profession.order',instanceId:7,params:{subject:'offer',terms:JSON.stringify(['offer','career-accept',[1]])}};
  let rows=[{id:'offer',operation:'career-accept',terms:[1]}];
  const host={snapshot:()=>({rows}),execute:()=>{
    rows=[{id:'active',operation:'career-work',terms:[2],label:'First stage'}];
    return {status:'committed'};
  }};
  const menu=Menu.create(host);
  assert.equal((await menu.dispatch('run','offer',entry)).status,'committed');
  assert.equal(menu.view(entry).title,'First stage');
  rows[0].terms=[3];
  assert.equal((await menu.dispatch('run','active',entry)).status,'rejected');
  rows[0].reason='Walk a little farther';
  const next=menu.view(entry).dock.actions[0];
  assert.equal(next.reason,rows[0].reason);
  assert.equal(next.enabled,false);
});
test('cost, risk and active time agree with work and rest rules',()=>{
  const risk=Menu.craftTerms({correctChance:65,failureCosts:{material:2,specimen:1}},'4 Copper + Bladderwrack');
  assert.match(risk,/65%.*4 Copper.*2 materials.*Bladderwrack/);
  const duration=new Function(game.slice(game.indexOf('function activeDuration('),game.indexOf('function calendarSleepMessage('))+'return activeDuration;')();
  assert.equal(duration(60001),'1m 01s');
  const c=Calendar.fresh(0), wake=Calendar.sleepPreview(c,'night');
  assert.ok(wake.ok);
  assert.equal(wake.nextDebtMs,Math.max(2700000,wake.skipMs));
  Calendar.sleepCommit(c,wake);
  Calendar.advance(c,60000,0);
  assert.equal(c.sleepDebtMs,wake.nextDebtMs);
  Calendar.advance(c,10000,5000);
  assert.equal(c.sleepDebtMs,wake.nextDebtMs-5000);
});

test('hourly sleep crosses midnight and seasons without giving active play credit',()=>{
  const hour=Calendar.DAY/24;
  const c=Calendar.fresh(42);
  c.elapsedMs=39*Calendar.DAY+21*hour+17;
  const before=structuredClone(c);
  for(const invalid of [0,-1,25,1.25,Infinity,NaN,'8',null])assert.equal(Calendar.sleepPreview(c,invalid).ok,false);
  for(let hours=1;hours<=24;hours++){
    const p=Calendar.sleepPreview(c,hours);
    assert.ok(p.ok);
    assert.equal(p.wake.elapsedMs,c.elapsedMs+hours*hour);
    assert.equal(p.wake.minuteOfDay,((21+hours)%24)*60);
    assert.equal(p.wake.absoluteDay,hours>=3?40:39);
    assert.equal(p.nextDebtMs,Math.max(45*Calendar.MINUTE,hours*hour));
  }
  assert.deepEqual(c,before);
  const preview=Calendar.sleepPreview(c,8);
  Calendar.advance(c,100);
  assert.equal(Calendar.sleepCommit(c,preview),false);
  assert.ok(Calendar.sleepCommit(c,Calendar.sleepPreview(c,8)));
  assert.equal(Calendar.snapshot(c).minuteOfDay,300);
  Calendar.advance(c,Calendar.DAY,0);
  assert.equal(Calendar.sleepPreview(c,1).ok,false);
  Calendar.advance(c,45*Calendar.MINUTE,45*Calendar.MINUTE);
  assert.equal(Calendar.sleepPreview(c,1).ok,true);
  const early=Calendar.fresh(42);
  early.elapsedMs=0;
  assert.ok(Calendar.sleepCommit(early,Calendar.sleepPreview(early,1)));
  Calendar.advance(early,45*Calendar.MINUTE,45*Calendar.MINUTE);
  assert.equal(Calendar.sleepPreview(early,1).reason,'You already slept today.');
});
