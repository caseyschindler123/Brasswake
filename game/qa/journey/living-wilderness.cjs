'use strict';

const assert = require('node:assert/strict');
const {account, key} = require('../continuity/data.cjs');
const {controls, scene, checkpoint, reloadField} = require('./player.cjs');

// Seed prerequisite inventory once in the runner's disposable context. After
// that every load (including reload) must read what play actually saved.
async function traveler(ctx) {
  const {page,url} = ctx;
  const origin = new URL(url).origin;
  assert.equal(new URL(url).hostname,'localhost');
  const seed = account(), home = seed.worlds[0], owner = home.slots[0];
  home.farm = {v:1,books:{},stable:{capacity:1,animals:{}}};
  owner.food = {fish:2};
  owner.professionInventory = {v:1,owner:owner.uid,worldId:0,revision:0,deathSerial:0,
    kits:{taming:{tier:1}},tools:{},supplies:{}};
  await page.addInitScript(({key,origin,seed})=>{
    if (window!==top || location.origin!==origin || sessionStorage.getItem('wild-visitor')) return;
    if (localStorage.length) throw Error('Wildlife requires a fresh synthetic origin');
    localStorage.setItem(key,JSON.stringify(seed));
    sessionStorage.setItem('wild-visitor','1');
  },{key,origin,seed});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const {use} = controls(ctx);
  async function enter(){
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
    await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    await scene(page);
    assert.deepEqual(await page.evaluate(()=>[__bw.A.world,__bw.S.uid]),[0,'c90000']);
  }
  await enter();
  return enter;
}

// Target a calm, unclaimed bird on its own generated quay. Only place the
// traveler. Do not manufacture a sighting, select a target or freeze any actors.
function approachGull() {
  const {world} = Scene.debug();
  for (const e of world.ents) {
    if (e.kind!=='mon'||!e.terr?.starterGulls||e.dead||e.dying!=null||
        e.npcHunter||e.tx!=null||e.inst.tpl!=='b102') continue;
    for (const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]) {
      const x=e.x+dx,y=e.y+dy,i=y*world.w+x;
      if (!world.seen[i]||world.solid[i]||world.occ.has(i)||world.t[i]===4) continue;
      Scene.hop(x,y);
      if (Scene.sight(e)&&Scene.farmOfferReach(e))
        return {member:e.lifeKey,source:Scene.wildernessObservation(e).source};
    }
  }
  throw Error('No calm Harbor Gull beside a passable quay tile');
}

async function savedStudy(page,source) {
  return page.evaluate(({key,source})=>{
    const record=JSON.parse(localStorage.getItem(key));
    const w=record.worlds[record.world],s=w.slots[w.cur],f=w.farm;
    const study=s.fieldJournal?.pages['creatures:b102'];
    const group=study?.events.filter(e=>e.source===source) || [];
    return {
      owner:s.uid,fish:s.food?.fish,observations:study?.total,
      events:group.map(e=>e.kind),birds:Object.values(f.stable.animals).map(a=>[a.species,a.earned.owner]),
      other:w.slots[4].fieldJournal?.pages['creatures:b102']?.total||0,
      otherWorld:record.worlds[1].slots[0].fieldJournal?.pages['creatures:b102']?.total||0
    };
  },{key,source});
}

// The creature and food belong to the encounter. Only the assigned
// business request belongs in the SQL instructions.
async function answer(ctx) {
  const {page}=ctx;
  const {use}=controls(ctx);
  const ask=page.locator('#enc .taming-query-lead .ask:visible');
  await ask.waitFor();
  const words=(await ask.innerText()).replaceAll('’',"'").replaceAll('‘',"'").replace(/\s+/g,' ');
  const task=await page.evaluate(()=>({sql:__bw.Q.task.sql,prompt:__bw.Q.task.ask,northline:__bw.Q.task.northline}));
  assert.ok(task.northline && words.includes(task.prompt.replaceAll('’',"'").replaceAll('‘',"'").replace(/\s+/g,' ')),words);
  assert.doesNotMatch(words,/wildlife_signs|Harbor Gull/i);
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.fill(task.sql);
  await use(page.locator('#enc button[data-fn="run"]:visible'));
}

async function sketchTame(ctx) {
  const {page,log}=ctx;
  const {use,see}=controls(ctx);
  const enter=await traveler(ctx);
  assert.equal(await page.evaluate(()=>__bw.S.fieldJournal?.pages['creatures:b102']?.total||0),0,
    'Remote gull should not be recorded before reaching the quay');
  const tame=page.locator('#combat-bar [data-slot="7"]');
  await use(tame);
  const picker=page.locator('[data-menu-page="character.loadout"]:visible');
  await picker.waitFor();
  const skill=picker.locator('button[data-menu-section="skill"]');
  if (await skill.isVisible()) await use(skill);
  else await picker.locator('select.menu-ui-picker').selectOption('skill');
  await use(picker.locator('[data-menu-action="character.loadout"][data-menu-target*="tame"]'));
  await picker.waitFor({state:'hidden'});
  assert.equal(await tame.getAttribute('data-id'),'tame');
  assert.equal(await tame.getAttribute('aria-disabled'),'true');
  assert.equal(await tame.locator('.action-art .ico:not(.none)').count(),1);
  const target=await page.evaluate(approachGull);
  log('Generated encounter '+JSON.stringify(target));
  const card=page.locator('button.wildlife-sketch').filter({hasText:'Harbor Gull'});
  await card.waitFor();
  assert.match(await card.textContent(),/New creature.*Open field sketch/);
  await use(card);
  const detail='[data-menu-page="bag.guide.entry"]:visible';
  await see(detail+' .study-left',/Harbor Gull/);
  await see(detail+' .study-right',/Sightings/);
  const mapButton=page.locator(detail+' .study-book [data-menu-action="guide.map"]');
  assert.equal(await page.locator(detail+' .field-study summary').count(),0);
  assert.ok(await mapButton.evaluate(button=>{
    const content=button.closest('.menu-ui-content'),book=button.closest('.study-book');
    const bounds=book.getBoundingClientRect(),box=button.getBoundingClientRect();
    return content.scrollHeight<=content.clientHeight+1&&box.bottom<=bounds.bottom&&box.top>=bounds.top;
  }),'The complete guide and map button fit on the page');
  await use(mapButton);
  await see('.field-atlas .field-records',/Discovered\s*·\s*1/);
  await see('.field-atlas .field-records',/Taming\s*·\s*Beginner/);
  await use(page.locator('[data-menu-page="bag.guide.map"]:visible [data-menu-action="back"]'));
  const sketch=page.locator(detail+' figure.creature-paper img[alt="Harbor Gull illustration"]');
  await sketch.waitFor();
  assert.match(await sketch.getAttribute('src'),/creature-sketches\/b102\.webp$/);
  assert.ok(await sketch.evaluate(async node=>{
    await node.decode();
    return node.naturalWidth>0 && node.naturalHeight>0;
  }));
  await sketch.scrollIntoViewIfNeeded();
  await checkpoint(ctx,'harbor-gull-sketch');
  assert.deepEqual(await savedStudy(page,target.source),{owner:'c90000',fish:2,observations:1,
    events:['seen'],birds:[],other:0,otherWorld:0});
  await use(page.locator(detail).getByRole('button',{name:'Close',exact:true}));
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  // Different flock members can share a name. Match the live label's screen
  // anchor, since ordinary surface animals may have no DOM creature ID.
  const match=await page.waitForFunction(member=>{
    const label=Scene.debug().labels.find(t=>t.plate&&t.e.lifeKey===member);
    if(!label)return null;
    // Match the painted center of the actual hit box. Browsers store
    // transform inputs as floats, so allow only sub-layout-unit noise.
    const stage=document.querySelector('#stage canvas.game').getBoundingClientRect();
    const matches=Array.from(document.querySelectorAll('button.creature-plate')).filter(b=>{
      const box=b.getBoundingClientRect();
      return Math.abs(box.left+box.width/2-stage.left-label.x)<.01&&
        Math.abs(box.top+box.height/2-stage.top-label.y)<.01;
    });
    if(matches.length>1)throw Error('Ambiguous creature contact');
    return matches[0]||null;
  },target.member);
  const plate=match.asElement();
  assert.match(await plate.getAttribute('aria-label'),/Harbor Gull/);
  await use(plate);
  await match.dispose();
  await see('#combat-target',/Harbor Gull/);
  await checkpoint(ctx,'harbor-gull-quay');
  assert.equal(await page.locator('#combat-context :is([data-id="wildtame"],[data-id="tame"],[data-id="steal"],[data-id="snoop"],[data-id="brace"],[data-id="backstab"])').count(),0);
  assert.equal(await tame.getAttribute('aria-disabled'),'false');
  await use(tame);
  await see('#registered-menu',/Optional SQL/);
  await see('#registered-menu',/5 more correct first answers without Assist/);
  await use(page.getByRole('button',{name:/^Offer Fish\b/i}));
  const next=page.locator('#enc button[data-a="farmnext"]:visible');
  for (const [i,percent] of [34,68,100].entries()){
    // The newly opened food panel lays out the habitat artwork before
    // accepting touch. Read the visible state after the illustration loads.
    await next.waitFor();
    await page.waitForFunction(()=>[...document.querySelectorAll('#enc .taming-card img')].every(img=>img.complete));
    await page.locator('.sql-scroll-opening, .sql-scroll-motion').first().waitFor({state:'hidden'});
    if(ctx.profile.startsWith('phone'))await checkpoint(ctx,'offer-'+i);
    log('Offering '+(i+1)+' at '+await next.getAttribute('data-stamp'));
    await use(next);
    await answer(ctx);
    await see('#enc .taming-meter.tamed',new RegExp(percent+'%'));
    const state=await savedStudy(page,target.source);
    assert.equal(state.fish,1,'Only the first submission spends fish');
    assert.equal(state.birds.length,i===2?1:0);
    assert.equal(state.observations,1);
  }
  await see('#enc',/Harbor Gull is tamed and has a place in your stable/);
  await checkpoint(ctx,'harbor-gull-stable');
  await use(page.locator('#enc button[data-a="qleave"]:visible'));
  const expected={owner:'c90000',fish:1,observations:1,events:['seen','tame'],
    birds:[['b102','c90000']],other:0,otherWorld:0};
  assert.deepEqual(await savedStudy(page,target.source),expected);
  await reloadField(page);
  await enter();
  assert.equal(await tame.getAttribute('data-id'),'tame');
  assert.deepEqual(await page.evaluate(()=>__bw.S.quickbar.slots[7]),{kind:'skill',id:'tame'});
  await page.waitForFunction(source=>Scene.debug().world.ents.some(e=>
    e.terr?.starterGulls&&!e.dead&&Scene.sight(e)&&e.rendered&&
    Scene.wildernessObservation(e)?.source===source),target.source);
  assert.deepEqual(await savedStudy(page,target.source),expected);
  assert.deepEqual(await page.evaluate(member=>{
    const {S,A}=__bw, farm=A.worlds[A.world].farm;
    const info=FieldJournal.knowledge(S,'creatures','b102');
    return [info.total,info.tamed,Object.keys(farm.stable.animals).length,
      Boolean(farm.sightings['wild:b102']),Scene.debug().world.ents.some(e=>!e.dead&&e.lifeKey===member)];
  },target.member),[1,1,1,false,false]);
  assert.equal(await card.count(),0);
  log('Gull sighting, one serving, three SQL submissions and single stable transfer survived reload');
}

// Fix the lane using the generated bridge's wet footprint, then establish a
// genuine swimming approach with the same footing reader as a returning save.
function launchSwimmer() {
  const {world:m}=Scene.debug();
  // Sample the actual wet footprint in both directions. Harbour has
  // shallow lips. Require a clear connected channel and retain the deck.
  const spans=m.raisedBridges.filter(b=>b.bridgeTreads&&!b.moving);
  if(spans.length!==19||!spans.some(b=>b.name==='Kell harbour bridge'))
    throw Error('Fixed bridge inventory changed: '+spans.length);
  for(const sign of [1,-1]){
    const heading=sign===1?4:0;
    for(let j=0;j<5;j++){
      const y=sign===1?1234+j:1239-j;
      const boat={x:1533,y,hull:'riverboat',id:1,heading};
      if(!BoatRoutes.navigableStep(m,boat,1533,y,1533,y+sign,heading,[]))
        throw Error('No riverboat passage under Kell harbour bridge at '+y);
    }
  }
  const survey=[];
  for(const b of spans){
    const across=b.knots[0][1]===b.knots[1][1];
    const stride=across?m.w:1;
    const cells=new Set(b.steps.filter(([,z,wet])=>wet).map(([i])=>i));
    const lanes=[];
    for(const i of cells){
      if(cells.has(i-stride))continue;
      const line=Array.from({length:b.width+2},(_,n)=>i+stride*(n-1));
      const pass=line.every((j,n)=>{
        const s=WaterLocomotion.sample(m,j%m.w,Math.floor(j/m.w),{});
        const deck=n!==0&&n!==line.length-1;
        return !!s.deck===deck&&s.ice==='open'&&s.kind!=='lava'&&
          ['swim','wade'].includes(WaterLocomotion.mode(s,false,deck))&&
          (deck?cells.has(j)&&WaterLocomotion.channel(m,j)&&WaterLocomotion.mode(s,false)==='walk':
            m.t[j]===4&&!m.o[j]);
      });
      if(pass)lanes.push(line);
    }
    if(!lanes.length)throw Error('No open channel under '+b.name);
    survey.push([b.name,lanes.length]);
  }
  const bridge=m.raisedBridges.find(b=>b.name==='North street bridge');
  if(!bridge?.bridgeTreads||bridge.moving)throw Error('Expected a fixed North street span');
  const y=Math.min(...bridge.steps.map(([i])=>Math.floor(i/m.w)));
  const lanes=bridge.steps.filter(([i,,wet])=>wet&&Math.floor(i/m.w)===y).map(([i])=>i%m.w);
  const centre=(Math.min(...lanes)+Math.max(...lanes))/2;
  const right=lanes.sort((a,b)=>Math.abs(a-centre)-Math.abs(b-centre)).find(x=>{
    for(let off=-1;off<=bridge.width;off++){
      const i=(y+off)*m.w+x,deck=off>=0&&off<bridge.width;
      const data=WaterLocomotion.sample(m,x,y+off,{});
      if(deck!==!!data.deck||data.depth!=='deep'||data.ice!=='open')return false;
      if(deck?!WaterLocomotion.channel(m,i):m.t[i]!==4)return false;
      if(m.o[i]||m.boatObstacles?.has(i))return false;
    }
    return true;
  });
  if(right===undefined)throw Error('No continuous deep water through North street');
  const from=[right,y-1],to=[right,y+bridge.width];
  __bw.S.waterFooting='swim';
  Scene.load(from,1,true);
  if(!Scene.isSwimming())throw Error('Character could not start in deep water');
  return {from,to,deck:[right,y],survey};
}

async function steer(ctx,destination,positioning=false) {
  const {page,profile}=ctx;
  const {x,y,stamina}=await page.evaluate(([[u,v],positioning])=>{
    const box=document.querySelector('#stage').getBoundingClientRect();
    const [dx,dy]=Scene.projectWater(u+.5,v+.5);
    const x=box.left+dx,y=box.top+dy;
    if(!document.elementFromPoint(x,y)?.closest('#stage'))throw Error('Water target is obstructed');
    if(!Scene.isSwimming())throw Error('Crossing started out of the water');
    const {P,world}=Scene.debug();
    if(!positioning&&world.steppedBridgeWater.has(P.y*world.w+P.x))throw Error('Swimmer drifted under the deck before input');
    return {x,y,stamina:__bw.S.stamina};
  },[destination,positioning]);
  if(profile.startsWith('phone'))await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  return stamina;
}

async function cross(ctx,destination) {
  const {page}=ctx;
  const stamina=await steer(ctx,destination);
  // Capture the first observed deck frame atomically. Never wait for the
  // assertion to become true (treading water alone spends stamina).
  const frame=await page.waitForFunction(()=>{
    const {P,world}=Scene.debug();
    if(!world.steppedBridgeWater.has(P.y*world.w+P.x))return false;
    return [!!WaterLocomotion.sample(world,P.fx,P.fy,{}).deck,
      Scene.isSwimming(),__bw.S.waterFooting,__bw.S.stamina];
  });
  const under=await frame.jsonValue();
  await frame.dispose();
  ctx.log('First observed deck frame '+JSON.stringify({destination,stamina,under}));
  assert.deepEqual(under.slice(0,3),[true,true,'swim']);
  assert.ok(under[3]<stamina,'Swimming to the deck must cost stamina');
  await checkpoint(ctx,'water-level-'+destination.join('-'));
  await page.waitForFunction(([tx,ty])=>{
    const {P,world}=Scene.debug();
    return Scene.isSwimming()&&!world.steppedBridgeWater.has(P.y*world.w+P.x)&&
      Math.hypot(P.fx-tx,P.fy-ty)<.7;
  },destination);
}

async function river(ctx) {
  const {page,log}=ctx;
  await traveler(ctx);
  const lane=await page.evaluate(launchSwimmer);
  log('North street lane '+JSON.stringify(lane));
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  // Current can move the actor under the bridge during the arrival banner.
  // Swim back to the original deep cell with real input before measuring.
  await steer(ctx,lane.from,true);
  await page.waitForFunction(([x,y])=>{
    const {P,world}=Scene.debug();
    return Scene.isSwimming()&&!world.steppedBridgeWater.has(P.y*world.w+P.x)&&
      Math.hypot(P.fx-x,P.fy-y)<.15;
  },lane.from);
  await cross(ctx,lane.to);
  await cross(ctx,lane.from);
  // The same deck cell must also support a pedestrian without a swim flag.
  const dry=await page.evaluate(([x,y])=>{
    Scene.hop(x,y);
    const {P,world}=Scene.debug();
    return [P.x,P.y,!!WaterLocomotion.sample(world,P.x,P.y,{}).deck,Scene.isSwimming()];
  },lane.deck);
  assert.deepEqual(dry,[...lane.deck,true,false]);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await checkpoint(ctx,'bridge-deck');
  // The full seven-tile swim tap fits in the desktop field of view.
  // The endpoint is dry and clear, but a direct line cuts through the ridge.
  if(ctx.profile==='desktop-chromium'){
    await page.evaluate(()=>{
      __bw.S.waterFooting='swim';
      Scene.load([543,1747],4,true);
    });
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    await steer(ctx,[550,1745]);
    const proof=await page.waitForFunction(()=>{
      const {P}=Scene.debug();
      if(Math.abs(P.fy-1745)<.5+Movement.radius && P.fx>546.5-Movement.radius && P.fx<549.5+Movement.radius)
        throw Error('Swim-to-shore tap crossed a solid ridge');
      return !P.path.length&&!P.swim&&[P.x,P.y];
    });
    assert.deepEqual(await proof.jsonValue(),[550,1745]);
    await proof.dispose();
    await checkpoint(ctx,'split-shingle-bank');
  }
}

// Observe the real scene's outgoing mix and the browser's gain envelopes.
// Preserve every input and return value. The context is private to this case.
function listen() {
  const reports=[], ramps=[];
  const send=Sound.sfx;
  const native=window.AudioParam?.prototype.setTargetAtTime;
  const params=new WeakSet();
  let mixing=false;
  if (native) AudioParam.prototype.setTargetAtTime=function(target,at,constant) {
    if(mixing)params.add(this);
    if(params.has(this))ramps.push({target,constant});
    return native.call(this,target,at,constant);
  };
  const people=()=>{
    const {P,world}=Scene.debug();
    return world.ents.filter(e=>e.npcLook&&!e.venueFloor&&!e.dead&&!e.dying&&!e.hidden&&
      !e.inst&&!e.agg&&!e.npcHunter&&Math.hypot(e.fx-P.fx,e.fy-P.fy)<9&&Scene.sight(e));
  };
  Sound.sfx=function(name,amount) {
    if(name!=='crowd')return send.apply(this,arguments);
    reports.push({amount,n:people().length,town:Scene.musicContext().town});
    mixing=true;
    try{return send.apply(this,arguments);}
    finally{mixing=false;}
  };
  window.wildMix={people,reports,ramps,restore(){
    Sound.sfx=send;
    if(native)AudioParam.prototype.setTargetAtTime=native;
  }};
}

// Locate real, dry Tallyport streets. Prefer a fixed resident for the quiet
// control and an open lane with several nearby townspeople for the walk.
function street(single) {
  const {world:m}=Scene.debug(),[cx,cy]=Scene.towns()[1];
  const actors=m.ents.filter(e=>e.npcLook&&!e.inst&&!e.agg&&!e.venueFloor&&!e.dead&&
    !e.hidden&&Math.hypot(e.fx-cx,e.fy-cy)<110&&Geography.inTown(e.x,e.y));
  const dry=(x,y)=>{
    const i=y*m.w+x;
    return Geography.inTown(x,y)&&m.seen[i]&&!m.solid[i]&&m.t[i]!==4&&!m.occ.has(i)&&!m.o[i];
  };
  const sites=[];
  for(const e of actors) {
    for(const [dx,dy] of [[0,2],[-2,0],[0,-2],[2,0],[0,4],[-4,0],[0,-4],[4,0]]) {
      const x=e.x+dx,y=e.y+dy;
      if(!dry(x,y)||(!single&&!dry(x+1,y-1)))continue;
      const n=actors.filter(a=>Math.hypot(x-a.fx,y-a.fy)<9).length;
      if(single||n>=2)sites.push({x,y,n});
    }
  }
  sites.sort((a,b)=>single?a.n-b.n:b.n-a.n);
  for(const p of sites.slice(0,40)){
    Scene.hop(p.x,p.y);
    const {P}=Scene.debug(),n=wildMix.people().length;
    if(!Scene.musicContext().town||P.x!==p.x||P.y!==p.y)continue;
    if(single?n===1:n>=2){
      wildMix.reports.length=0;
      return {x:p.x,y:p.y,n};
    }
  }
  throw Error('No suitable Tallyport street for '+(single?'a lone resident':'several residents'));
}

async function crowd(ctx) {
  const {page,log,profile}=ctx;
  await traveler(ctx);
  await page.evaluate(listen);
  try {
    log('Lone resident '+JSON.stringify(await page.evaluate(street,true)));
    await page.waitForFunction(()=>wildMix.reports.some(s=>s.n===1&&s.town));
    const single=await page.evaluate(()=>wildMix.reports.find(s=>s.n===1&&s.town));
    assert.equal(single.amount,0,'One resident must not start a crowd');
    await page.evaluate(()=>{wildMix.ramps.length=0;});
    const busy=await page.evaluate(street,false);
    log('Busy street '+JSON.stringify(busy));
    await page.waitForFunction(()=>Scene.debug().viewSettled&&wildMix.reports.some(s=>s.n>=2&&s.amount>0));
    await checkpoint(ctx,'market-street');
    await page.keyboard.down('ArrowRight');
    try{
      await page.waitForFunction(({x,y})=>{
        const {P}=Scene.debug();
        return Math.hypot(P.fx-x,P.fy-y)>.5;
      },busy);
    }finally{await page.keyboard.up('ArrowRight');}
    const native=profile!=='phone-webkit';
    if(native)await page.waitForFunction(()=>wildMix.ramps.some(r=>r.target>0));
    const incoming=await page.evaluate(()=>({state:Sound.state(),reports:wildMix.reports,ramps:wildMix.ramps}));
    assert.ok(incoming.reports.every(r=>r.amount>=0&&r.amount<=1));
    assert.ok(incoming.reports.every(r=>r.n>1||!r.amount));
    log('Crowd approach '+JSON.stringify(incoming));
    await page.evaluate(()=>{wildMix.ramps.length=0;});
    await page.evaluate(street,true);
    await page.waitForFunction(()=>wildMix.reports.some(s=>s.n===1&&s.amount===0));
    if(native||incoming.ramps.some(r=>r.target>0)){
      const fade=await page.evaluate(()=>wildMix.ramps.find(r=>r.target===0));
      assert.ok(fade,'Crowd did not release when the group dispersed');
      for(const ramp of [...incoming.ramps,fade]){
        assert.ok(ramp.target>=0&&ramp.target<=.24,'Crowd exceeded the effects ceiling');
        assert.equal(ramp.constant,.35,'Crowd gain did not ease toward its target');
      }
      assert.ok(incoming.ramps.some(r=>r.target>0&&incoming.reports.some(s=>Math.abs(.24*s.amount-r.target)<1e-6)));
      log('Web Audio attack and release envelopes observed');
    }else log('WebKit silent path. Verified scene proximity only, no native audio claim.');
  }finally{await page.evaluate(()=>wildMix.restore());}
}

// A fitted route, including both town approaches. Measure actual actors
// and reserved forage sites separately. This is not a visibility counter.
function routeCensus(){
  const {world:m}=Scene.debug();
  const path=m.worldRouteLedger.get(1).path;
  const wild=m.ents.filter(e=>e.kind==='mon'&&!e.dead&&!e.hidden&&!e.terr?.lair);
  const forage=m.wilderness.filter(t=>t.type==='forage');
  const gathered=m.ents.filter(e=>e.kind==='farmplant'&&e.farmKey?.startsWith('verge:')&&
    path.some(([x,y])=>Math.max(Math.abs(x-e.x),Math.abs(y-e.y))<=8));
  const rows=path.map(([x,y])=>{
    const near=t=>Math.max(Math.abs(t.x-x),Math.abs(t.y-y))<=8;
    const present=wild.filter(near);
    return [present.some(e=>WildernessSpecies.get(e.inst.tpl)?.kind==='animal'),
      present.some(e=>e.agg),forage.some(near)];
  });
  const survey=observations=>{
    let gap=0,longest=0;
    const coverage=[0,0,0];
    for(const row of observations){
      gap=row.some(Boolean)?0:gap+1;
      longest=Math.max(longest,gap);
      row.forEach((yes,i)=>{if(yes)coverage[i]++;});
    }
    return {coverage,longest,points:observations.length};
  };
  const empty=survey(rows.map(()=>[false,false,false]));
  const targets=m.ents.filter(e=>e.terr?.wilderness&&e.terr.type==='animal'&&!e.dead);
  const sites=[];
  for(let j=path.length-1;j>=0;j--){
    const [x,y]=path[j];
    const nearby=targets.filter(e=>Math.hypot(x-e.fx,y-e.fy)<5.5);
    if(nearby.length&&!m.occ.has(y*m.w+x)&&!m.solid[y*m.w+x])
      sites.push([x,y,nearby.map(e=>e.lifeKey)]);
  }
  return {sample:survey(rows),empty,sites,verges:gathered.length,seed:__bw.A.worlds[__bw.A.world].calendar.seed};
}

async function road(ctx){
  const {page,profile,log}=ctx;
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  await traveler(ctx);
  const {sample,empty,sites,seed,verges}=await page.evaluate(routeCensus);
  log('Four Fords to Tallyport '+JSON.stringify({seed,sample,empty,verges}));
  assert.ok(verges>0,'No actual harvestable verge plant near the road');
  const covered=s=>s.points>500&&s.coverage.every(n=>n>0)&&s.longest<s.points/3;
  assert.equal(covered(empty),false);
  assert.ok(covered(sample),'A route category is missing or a third of the road is empty');
  assert.ok(sample.coverage[0]<sample.points/2,'Wildlife should leave quiet stretches');
  assert.ok(sites.length);
  const target=await page.evaluate(sites=>{
    const {world:m}=Scene.debug();
    for(const [x,y,keys] of sites){
      Scene.hop(x,y);
      const actor=m.ents.find(e=>keys.includes(e.lifeKey)&&Scene.sight(e));
      if(actor)return {key:actor.lifeKey,name:actor.name};
    }
  },sites);
  assert.ok(target,'No clear line of sight from road to added animal');
  await page.waitForFunction(key=>Scene.debug().world.ents.some(e=>e.lifeKey===key&&
    e.rendered&&!e.dead&&Scene.sight(e)),target.key);
  const note=page.locator('.wildlife-sketch').filter({hasText:target.name});
  await note.waitFor();
  log('From the road '+target.name);
  await checkpoint(ctx,'four-fords-wildlife');
}

// Inspect an actual fitted home and approach a live member with the ordinary
// camera. The subject, artwork, resting days and authored lives are untouched.
async function wildlifeArt(ctx){
  const {page,log}=ctx;
  await traveler(ctx);
  const observation=await page.evaluate(()=>{
    const {world:m}=Scene.debug();
    const homes=m.wilderness.filter(t=>t.type==='animal');
    const ids=new Set(homes.filter(t=>!t.aquatic||t.shore).map(t=>WildernessSpecies.canonical(t.tpl)));
    const missing=Object.values(WildernessSpecies.species).filter(p=>
      (p.site||p.surface&&p.kind!=='monster')&&!ids.has(p.id)).map(p=>p.id);
    const available=m.ents.filter(e=>e.terr?.type==='animal'&&WildernessMotionArt[e.inst?.tpl]&&
      !e.dead&&!e.agg&&!e.hidden&&!e.terr.resting&&!e.npcHunter);
    // Give the camera time to settle without spawning the observer inside a hunt.
    const threats=m.ents.filter(e=>!e.dead&&(e.agg||e.hunt||e.npcHunter||
      ['rival','boss','guard','keeper'].includes(e.kind)||e.kind==='mon'&&e.terr?.type!=='animal'));
    const near=(x,y,e)=>Math.hypot(x-e.x,y-e.y)<12;
    const rank=e=>e.inst.tpl==='bison'?0:e.inst.tpl==='capybara'?1:e.terr.n>2?2:3;
    for(const e of available.sort((a,b)=>rank(a)-rank(b))){
      for(const [dx,dy] of [[0,3],[3,0],[-3,0],[0,-3],[2,2],[-2,-2]]){
        const x=e.x+dx,y=e.y+dy,i=y*m.w+x;
        if(!m.seen[i]||m.t[i]>1||m.solid[i]||m.occ.has(i))continue;
        if(threats.some(actor=>near(x,y,actor)))continue;
        Scene.hop(x,y);
        if(Scene.sight(e))return {id:e.inst.tpl,life:e.lifeKey,missing,live:available.length,
          clearance:Math.min(...threats.map(a=>Math.hypot(x-a.x,y-a.y))),
          count:ids.size,resting:homes.filter(t=>t.resting).length};
      }
    }
    throw Error('No accessible, awake painterly wildlife');
  });
  log('Regional homes '+JSON.stringify(observation));
  assert.ok(observation.clearance>=12);
  assert.deepEqual(observation.missing,[]);
  assert.ok(observation.resting>0);
  await page.waitForFunction(({life,id})=>{
    const e=Scene.debug().world.ents.find(actor=>actor.lifeKey===life);
    return e?.spr?.native===WildernessMotionArt[id]&&e.rendered?.creature&&Scene.sight(e);
  },observation);
  const proof=await page.evaluate(async({life,id})=>{
    const e=Scene.debug().world.ents.find(actor=>actor.lifeKey===life);
    const entry=e.spr.native;
    const sample=t=>NativeCreatureView.frame(entry,'s',NativeCreatureView.frameIndex(entry,true,t*entry.stride),performance.now());
    const start=performance.now();
    while(!sample(.25)&&performance.now()-start<7000)await new Promise(requestAnimationFrame);
    const images=[0,.26,.51,.76].map(t=>sample(t));
    return {id:Scene.wildernessObservation(e)?.id,frames:new Set(images.map(im=>im?.toDataURL())).size,
      complete:images.every(im=>im&&im.originX===entry.anchor[0]&&im.originY===entry.anchor[1])};
  },observation);
  assert.equal(proof.id,observation.id);
  assert.ok(proof.complete);
  assert.equal(proof.frames,4);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await checkpoint(ctx,'wildlife-body');
}

// Seed only the prior observations. All menu changes and persistence use
// the same actions as a player with a previously filled journal.
async function habitats(ctx){
  const {page,log}=ctx,{button,use}=controls(ctx);
  const play=await require('./player.cjs').enter(ctx,'Mina',{
    professionInventory:{v:1,owner:'c90000',worldId:0,revision:0,deathSerial:0,
      kits:{fishing:{tier:1}},tools:{},supplies:{}}
  });
  await page.evaluate(()=>{
    const actor=__bw.S,fish='fish.dock-perch';
    const site=Scene.fieldSites('fishing',fish,FieldJournal.species('fishing',fish),1)[0];
    const [x,y]=site.at;
    FieldJournal.record(actor,{kind:'landed',book:'fishing',id:fish,source:'pier',generation:1,
      site:{space:'world',region:1,x,y},date:'2026-12-30',access:'shore'});
    const [u,v]=Scene.pos();
    FieldJournal.hear(FieldJournal.atlas(actor,__bw.A.world),'curlew_flight',
      {x:u,y:v,region:1,season:'autumn',phase:'dawn',date:'Year 1, day 3',clip:'field_curlew_flight_2'});
  });
  await use(button('Bag'));
  const kit=page.locator('button[data-menu-action="bag.inspect"][data-menu-target*="profession"][data-menu-target*="fishing"]:visible');
  await use(kit);
  await use('[data-menu-action="bag.readGuide"]:visible');
  await use('[data-menu-action="guide.open"][data-menu-target="fish.dock-perch"]:visible');
  const mapButton='[data-menu-action="guide.map"]:visible';
  await use(mapButton);
  await use(button('Pin to map · Dock Perch'));
  await page.locator('.field-atlas .cmap-continuous .field-pin:visible').waitFor();
  await checkpoint(ctx,'perch-pinned');
  await use('.field-atlas .field-pin:visible');
  await use('[data-menu-action="guide.waypoint"]:visible');
  await page.waitForFunction(()=>__bw.S.cartography.waypoint?.id?.startsWith('field:'));
  const route=await page.evaluate(()=>__bw.S.cartography.waypoint?.id);
  assert.match(route,/^field:/);
  await use(page.locator('[data-menu-page="bag.guide.map"]:visible [data-menu-action="back"]'));
  await page.locator('.study-left').filter({hasText:'Dock Perch'}).waitFor();
  await use(button('Close'));
  await use('#minimap');
  await use(button('Map layers'));
  await use(button('Fish'));
  await page.getByRole('searchbox',{name:'Search fish'}).fill('perch');
  await use(button('Dock Perch'));
  await page.waitForFunction(()=>__bw.S.habitatMap.filters.includes('fishing:fish.dock-perch'));
  await checkpoint(ctx,'known-fish');
  assert.deepEqual(await page.evaluate(()=>__bw.S.habitatMap.filters),['fishing:fish.dock-perch']);
  await use(button('Birds'));
  await use(button('Birdwatching'));
  await use('[data-menu-action="guide.open"][data-menu-target="curlew"]:visible');
  await checkpoint(ctx,'heard-curlew');
  // Like coast-sound, observe the start itself. A later tap or water effect can
  // replace lastSample before WebKit returns from the gesture.
  const listen=button('Listen');
  await listen.evaluate(control=>{
    window.listenTaps=0;
    control.addEventListener('click',()=>window.listenTaps++);
  });
  await listen.evaluate(control=>control.addEventListener('click',()=>{
    if(Sound.state()!=='running')return;
    const proto=AudioBufferSourceNode.prototype,start=proto.start;
    const id='field_curlew_flight_2';
    proto.start=function(...args){
      const before=Sound.status().effects.serial;
      const result=start.apply(this,args);
      if(!args.length&&!this.loop&&Math.abs(this.buffer.duration-FieldClips[id])<.12){
        // playSample records its id and serial immediately after start returns.
        queueMicrotask(()=>{
          const {lastSample,serial}=Sound.status().effects;
          if(serial===before+1&&lastSample===id){
            window.curlewPreview=lastSample;
            proto.start=start;
          }
        });
      }
      return result;
    };
  },{once:true,capture:true}));
  await use(listen);
  await page.waitForFunction(()=>window.listenTaps>0);
  if(await page.evaluate(()=>Sound.state()==='running'))
    await page.waitForFunction(()=>window.curlewPreview==='field_curlew_flight_2');
  await use(mapButton);
  assert.equal(await page.evaluate(()=>window.listenTaps),1);
  await use(button('Pin to map · Curlew'));
  await use(button('Close'));
  await reloadField(page,log);
  await play();
  assert.equal(await page.evaluate(()=>__bw.S.cartography.waypoint?.id),route);
  assert.deepEqual(await page.evaluate(()=>__bw.S.habitatMap.filters),['fishing:fish.dock-perch']);
  await checkpoint(ctx,'nearby-pinned');
  await use('#minimap');
  await use(button('Map layers'));
  await use(button('Clear filters'));
  await page.waitForFunction(()=>!__bw.S.habitatMap.filters.length);
  const saved=()=>page.evaluate(()=>__bw.S.habitatMap);
  const first=await saved();
  assert.deepEqual(first.filters,[]);
  assert.deepEqual(first.pins,['fishing:fish.dock-perch','birds:curlew']);
  assert.equal(first.heard.curlew[0].count,1);
  await use(button('Birds'));
  await use(button('Unpin Curlew'));
  await page.waitForFunction(()=>!__bw.S.habitatMap.pins.includes('birds:curlew'));
  assert.deepEqual((await saved()).pins,['fishing:fish.dock-perch']);
  await use(button('Close map layers'));
  await use(button('Close'));
  await checkpoint(ctx,'nearby');
}
module.exports=[
  {name:'habitat-map',localOnly:true,run:habitats,timeout:120000},
  {name:'wilderness-painted',localOnly:true,run:wildlifeArt},
  {name:'wilderness-road',localOnly:true,run:road},
  {name:'wilderness-sketch-tame',localOnly:true,run:sketchTame},
  {name:'wilderness-river',localOnly:true,run:river},
  {name:'wilderness-crowd',localOnly:true,run:crowd},
];
