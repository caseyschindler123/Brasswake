'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {sourcePath}=require('../source.cjs');
const env=require(sourcePath('seasonal_environment')), calendar=require(sourcePath('world_calendar'));
const game=fs.readFileSync(sourcePath('game'),'utf8');

test('night light follows the player without terrain rounding while lamps stay on the ground grid',()=>{
  const beams=[];
  const brush={fillRect(){},clearRect(){},save(){},restore(){},drawImage(){},
    createRadialGradient(x,y,inner,u,v,radius){
      if(this===mask)beams.push({x,y,radius});
      return {addColorStop(){}};
    }};
  const mask={...brush};
  const world={pal:[{}],lights:[{x:11,y:10,r:12}]}, P={fx:10,fy:10};
  const scene={T:16,K:3,TallyportPlan:{tileMetres:1.5},world,map:world,P,vw:240,vh:160,
    host:{},lessonFrame:null,currentDojo:()=>null,townWindowFrame(){},regionalRoofFrame(){},
    onWaterLevel:()=>false,regionalElevation:()=>0,householdGroundElevation:()=>0,
    SeasonalEnvironment:{settings:()=>({})},ambNow:0,curB:0,lightCv:{getContext:()=>mask}};
  const source=['scene_tallyport_view','scene_environment'].map(name=>fs.readFileSync(sourcePath(name),'utf8')).join('\n');
  const paint=require('node:vm').runInNewContext(source+`
    (g,dx,dy,night)=>{
      environmentEmitters.length=0;
      environmentLight.night=night;
      setTallyCamera(P.fx+dx,P.fy+dy,120,80);
      paintEnvironmentLight(g,[],0,0,0,[0,0,20,20]);
    }`,scene);
  paint(brush,0,0,0);
  assert.equal(beams.length,0,'No personal light at noon');
  for(const [x,y,dx,dy] of [[10,10,0,0],[10.041,10.007,0,0],[10.088,10.052,0,0],[10.19,10.06,1.3,-.4]]){
    P.fx=x;P.fy=y;
    beams.length=0;
    paint(brush,dx,dy,1);
    const [player,lamp]=beams;
    assert.equal(player.radius,58);
    assert.ok(Math.abs(player.x-(120-16*(dx-dy)))<1e-8,'Horizontal player light drift');
    assert.ok(Math.abs(player.y-(76-8*(dx+dy)))<1e-8,'Vertical player light drift');
    const snap=n=>Math.round(n*3)/3;
    assert.ok(Math.abs(lamp.x-snap(120+16*(1-x-dx+y+dy)))<1e-8);
    assert.ok(Math.abs(lamp.y-snap(80+8*(20-x-dx-y-dy)))<1e-8);
  }
});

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
