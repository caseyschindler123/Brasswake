'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {sourcePath}=require('../source.cjs');
const env=require(sourcePath('seasonal_environment')), calendar=require(sourcePath('world_calendar'));
const game=fs.readFileSync(sourcePath('game'),'utf8');

test('seasonal sunlight supplies only tint, with warm mornings, neutral noon and warmer afternoons',()=>{
  for(const day of [0,5,15,25,35,39]){
    const sunrise=calendar.phaseStart(day,'day'), sunset=calendar.phaseStart(day,'dusk');
    const sun=(hour,kind='clear',inside=0)=>{
      const elapsed=Math.round(sunrise+(sunset-sunrise)*hour);
      const now=calendar.snapshot({elapsedMs:elapsed});
      const light=env.daylight(now,calendar.phaseStart);
      return env.sunlight(elapsed,sunrise,sunset,light.night,inside,{kind,intensity:1});
    };
    const early=sun(.1), noon=sun(.5), late=sun(.9);
    assert.deepEqual(Object.keys(early).sort(),['morning','warmth']);
    assert.equal(early.morning,true);
    assert.equal(late.morning,false);
    assert.ok(Math.abs(early.warmth-.058*.64)<.00001);
    assert.ok(noon.warmth<.00001);
    assert.ok(Math.abs(late.warmth-.083*.64)<.00001);
    for(const kind of ['rain','mist','snow','ash']){
      assert.ok(Math.abs(sun(.1,kind).warmth-early.warmth*.14)<.00001);
    }
    assert.equal(sun(.1,'clear',.5).warmth,early.warmth/2);
    assert.equal(sun(.1,'clear',1),null);
    assert.equal(env.sunlight(sunset+600000,sunrise,sunset,1,0,{}),null);
  }
});

test('the quest marker distinguishes ordinary corpses from personal and adventurer recoveries',()=>{
  const at=game.indexOf('mark(e) {\n      if(e.kind===\'guide\'');
  const mark=new Function('BRASS','return ({'+game.slice(at,game.indexOf('\n    beforeInteract(e)',at))+'}).mark')('gold');
  const body={kind:'corpse'};
  assert.equal(mark(body),null);
  assert.equal(mark({...body,mine:true})[1],'gold');
  assert.equal(mark({...body,adventurer:{}})[1],'gold');
  assert.equal(mark({...body,mine:true,empty:1}),null);
});

test('sale settlement keeps the guide and HUD, only a purchase sounds coins',()=>{
  const calls=[];
  const at=game.indexOf('afterTrade(result) {');
  const trade=new Function('Sound','renderHud','gEnter','return ({'+game.slice(at,game.indexOf('\n    });',at))+'}).afterTrade')(
    {sfx:name=>calls.push(name)},()=>calls.push('hud'),()=>calls.push('guide'));
  trade({receipt:{direction:'Sold'},advanceGuide:true});
  assert.deepEqual(calls,['guide','hud']);
  trade({receipt:{direction:'Bought'}});
  assert.deepEqual(calls,['guide','hud','coins','hud']);
});

test('special sales and hides keep their receipts without a purchase flourish',()=>{
  const calls=[];
  const at=game.indexOf('afterPurchase(pageId,result) {');
  const purchase=new Function('Sound','renderHud','return ({'+game.slice(at,game.indexOf('\n    });',at))+'}).afterPurchase')(
    {sfx:name=>calls.push(name)},()=>calls.push('hud'));
  purchase('shop.special-sales',{receipt:{amount:12}});
  purchase('shop.resident',{receipt:{sold:true,amount:8}});
  assert.deepEqual(calls,['hud','hud']);
  purchase('shop.resident',{receipt:{amount:10}});
  assert.deepEqual(calls,['hud','hud','hud','coins']);
});

test('only a deliberate close postpones a valid Bilge visit',()=>{
  const close=new Function('deliberate','fitPanel','bilgeSpeechCurrent','scheduleRegisteredReturn',
    'const sceneUp=false, visit={}; let SB={bilge:visit},deferredBilgeSpeech=null;'+
    game.slice(game.indexOf('function closeSay('),game.indexOf('const bye = {'))+
    'closeSay(deliberate);return deferredBilgeSpeech===visit;');
  assert.equal(close(true,()=>{},()=>true,()=>{}),true);
  assert.equal(close(false,()=>{},()=>true,()=>{}),false);
  assert.equal(close(true,()=>{},()=>false,()=>{}),false);
});

test('regional leaf timing and snow painting leave the date and safe ice calendar alone',()=>{
  const north=7,south=2, weather=require(sourcePath('world_weather'));
  const advance=day=>calendar.snapshot({elapsedMs:day*calendar.DAY});
  assert.ok(env.seasons(advance(1),north).spring<env.seasons(advance(1),south).spring);
  assert.ok(env.seasons(advance(20),north).autumn>env.seasons(advance(20),south).autumn);
  assert.equal(advance(1).season,'spring');
  assert.equal(env.snow(advance(35),{},south,calendar.phaseStart),0);
  assert.ok(env.snow(advance(35),{kind:'clear'},north,calendar.phaseStart)>.75);
  const seed=42;
  const snow=weather.eventsBetween({seed},1,30*calendar.DAY,40*calendar.DAY).find(e=>e.kind==='snow');
  const at=elapsedMs=>env.snow(calendar.snapshot({elapsedMs}),weather.at({elapsedMs,seed},1),1,calendar.phaseStart);
  assert.equal(at(snow.atMs),0);
  assert.equal(at(snow.endMs),.24);
  let last=.24;
  for(let elapsed=snow.endMs;elapsed<=snow.thawMs;elapsed+=calendar.MINUTE){
    const layer=at(elapsed);
    assert.ok(layer<=last);
    last=layer;
  }
  assert.equal(at(snow.thawMs),0);
});
