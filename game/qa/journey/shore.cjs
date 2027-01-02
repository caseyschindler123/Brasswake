'use strict';

const assert = require('node:assert/strict');
const {key} = require('../continuity/data.cjs');
const {controls, checkpoint, enter} = require('./player.cjs');

// Locate two real shores on the generated surface. A moving body, a water
// tile and insufficient funds are different reasons for a disabled preview.
function surveyCoast() {
  const {world:m} = Scene.debug();
  const [cx,cy] = Scene.towns()[1];
  const blueprint = Estates.plan('1-cottage');
  const {w,h} = blueprint;
  let dry, wet;
  // The empty setback around the lot doesn't protect the player standing
  // beyond its southern door. Detection reaches 6.5 tiles. Allow room for
  // creatures to wander while the camera settles and the bag opens.
  const threats=m.ents.filter(e=>e.agg && !e.dead);
  const water = cell => {
    const [x,y] = Estates.xy(cell);
    return m.t[y*m.w+x] === 4;
  };
  const inspect = (x,y) => {
    const i = y*m.w+x;
    if (x<6 || y<6 || x+w+6>=m.w || y+h+6>=m.h || m.reg[i]!==1 || m.t[i]>1 || !m.seen[i]) return;
    // Stay away from moving traffic throughout the interface interaction.
    let coastal = false;
    for (let v=y-4;v<y+h+4;v++) for (let u=x-4;u<x+w+4;u++) {
      if (m.occ.has(v*m.w+u)) return;
      if (u>=x-3 && u<x+w+3 && v>=y-3 && v<y+h+3 && m.t[v*m.w+u]===4) coastal=true;
    }
    if (!coastal) return;
    const quote = Scene.estateFits({kind:'house',blueprint,x,y});
    if (!wet && quote.why==='setback' && quote.errors.some(e=>e.why==='setback' && water(e.key))) wet={x,y};
    if (dry || quote.why || quote.price<=0 || quote.price>__bw.S.gold) return;
    const [a,b] = Estates.xy(quote.entrance);
    const approach = (b+1)*m.w+a;
    if (threats.some(e=>Math.hypot(e.fx-a,e.fy-(b+1))<12)) return;
    if (m.seen[approach] && !m.solid[approach] && m.t[approach]<=1)
      dry={x,y,price:quote.price,approach:[a,b+1]};
  };
  for (let radius=24;radius<=360 && !(wet&&dry);radius+=2) {
    for (let d=-radius;d<=radius && !(wet&&dry);d+=2) {
      inspect(cx+d,cy+radius);
      inspect(cx+d,cy-radius);
      inspect(cx+radius,cy+d);
      inspect(cx-radius,cy+d);
    }
  }
  if (!dry || !wet) throw Error('Missing dry clearing or wet setback on this coast');
  Scene.warp(...dry.approach);
  const lot={kind:'house',blueprint,x:dry.x,y:dry.y};
  const arrival=Scene.estateFits(lot);
  if (arrival.why || arrival.price!==dry.price) throw Error('Lot changed on arrival '+JSON.stringify(arrival.errors));
  // Occupy exactly one dry border tile for one synchronous quote. The
  // temporary occupant cannot survive into rendering or a save.
  const square = Estates.cell(dry.x-1,dry.y-1);
  const index = (dry.y-1)*m.w+dry.x-1;
  if (m.occ.has(index)) throw Error('Proposed corner already occupied');
  try {
    m.occ.set(index,{kind:'visitor',solid:1});
    const interrupted=Scene.estateFits(lot);
    if (interrupted.why!=='setback'||!interrupted.errors.some(e=>e.key===square))
      throw Error('A body entering the clearance ring must invalidate the quote');
  } finally {
    m.occ.delete(index);
  }
  return {dry,wet};
}

// Walk all four sides through the current scene's foot and wall collision
// functions, including the exact south-facing threshold.
function walkRing() {
  const {world,movementTile,movementClear} = Scene.debug();
  const {x,y,w,h,gate,land} = __bw.S.homes[0];
  if (gate || land) throw Error('Starter cottage must have an open perimeter');
  for (const cell of Estates.setback(x,y,w,h)) {
    const [u,v]=Estates.xy(cell);
    if (world.t[v*world.w+u]>1 || world.solid[v*world.w+u]) throw Error('Impassable border '+cell);
  }
  const foot = {x:x-1,y:y+h,fx:x-1,fy:y+h};
  // Along the back wall allow for the offset between the body and feet.
  const north=y-1.18;
  for (const [u,v] of [[x-1,north],[x+w,north],[x+w,y+h],[x-1,y+h]]) {
    const dx=u-foot.fx,dy=v-foot.fy;
    Movement.advanceOnFoot(foot,dx,dy,Math.hypot(dx,dy),movementTile,undefined,movementClear);
    if (Math.hypot(foot.fx-u,foot.fy-v)>.001) throw Error('Blocked coastal walk to '+[u,v]+' from '+[foot.fx,foot.fy]);
  }
}

async function cottage(ctx) {
  const {page,log} = ctx;
  const {use,button,see} = controls(ctx);
  const images = new Set();
  page.on('response', r => {
    if (r.ok() && r.url().endsWith('/art/estates/household-materials.png')) images.add(r.url());
  });
  await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(4096);
    // The depth painter retains the first drawImage it sees. Install before
    // scene startup, but record only world draws after the menu closes.
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    let field=null;
    const seen=new Set();
    proto.drawImage=function(source,...args){
      const result=draw.call(this,source,...args);
      if(field&&this.canvas===field&&source instanceof HTMLImageElement&&source.src.startsWith('data:'))
        seen.add(source.src);
      return result;
    };
    window.watchFittedPaint=()=>{
      field=document.querySelector('#stage canvas.game');
      return {seen,stop(){field=null;proto.drawImage=draw;delete window.watchFittedPaint;}};
    };
  });
  await enter(ctx,'Mara',{gold:4000,deeds:[{blueprint:'1-cottage',uid:'shore-deed'}]});
  const {dry,wet} = await page.evaluate(surveyCoast);
  log('Live lot '+JSON.stringify(dry)+' and wet control '+JSON.stringify(wet));
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await use(button('Bag'));
  const deed=page.locator('[data-menu-page="bag.items"]:visible button[data-menu-action="bag.inspect"][data-menu-target*="shore-deed"]:visible');
  const report=page.locator('[data-menu-page="estate.deed"]:visible');
  const openDeed=async()=>{
    await use(deed);
    await deed.and(page.locator('[data-bag-inspected]')).waitFor();
    assert.match(await page.locator('[data-menu-page="bag.items"]:visible .menu-inventory-preview').innerText(),/blueprint/i);
    assert.equal(await report.isVisible(),false);
    await use(deed);
  };
  const previewDeed=report.locator('[data-menu-action="preview-deed"]');
  await deed.waitFor();
  // Reproduce the blocked blueprint with a real pursuit in the paused
  // scene. End only the chase we started, then reopen the very same deed.
  const pursuer=await page.evaluateHandle(()=>{
    const e=Scene.find(a=>a.kind==='mon' && a.agg && !a.dead && !a.engaged && !a.chase && a.combat?.phase!=='chase');
    if (!e) throw Error('Expected a live creature for the pursuit control');
    Scene.chase(e);
    return e;
  });
  await openDeed();
  assert.equal(await report.getByRole('status').innerText(),'Lose your pursuer before building.');
  assert.equal(await previewDeed.isDisabled(),true);
  assert.deepEqual(await page.evaluate(()=>[__bw.S.gold,__bw.S.homes.length,__bw.S.deeds.length]),[4000,0,1]);
  await pursuer.evaluate(e=>Scene.endChase(e));
  await pursuer.dispose();
  await use(report.getByRole('button',{name:'Close',exact:true}));
  await use(button('Bag'));
  await openDeed();
  await previewDeed.waitFor();
  assert.equal(await previewDeed.isEnabled(),true,await report.innerText());
  log('Pursuit blocked building until the threat ended');
  await use(previewDeed);
  const menu = '[data-menu-page="estate.placement"]:visible';
  const place = page.locator(menu+' [data-menu-action="estate-place"]');
  await place.waitFor();
  const preview = site => page.evaluate(({x,y}) => {
    const ghost = Scene.ghostNow();
    if (ghost?.kind!=='house') throw Error('Missing deed preview');
    Scene.ghost({...ghost,x,y});
    __bw.HOST.ghostMoved();
    return Scene.ghostNow().quote.why;
  },site);
  assert.equal(await preview(wet),'setback');
  await see(menu,/Leave one buildable square/);
  assert.equal(await place.isDisabled(),true);
  assert.deepEqual(await page.evaluate(()=>[__bw.S.gold,__bw.S.homes.length,__bw.S.deeds.length]),[4000,0,1]);
  assert.equal(await preview(dry),null);
  await use(place);
  await page.waitForFunction(()=>__bw.S.homes.length===1);
  const saved=await page.evaluate(k=>{
    const w=JSON.parse(localStorage.getItem(k)).worlds[0];
    const a=w.slots[0];
    return [w.homes.length,w.homes[0].x,w.homes[0].y,w.homes[0].deedUid,a.gold,a.bank.gold,a.deeds.length];
  },key);
  assert.deepEqual(saved,[1,dry.x,dry.y,'shore-deed',4000-dry.price,2040,0]);
  await page.evaluate(walkRing);
  await use(page.locator('[data-menu-page="bag.items"]:visible').getByRole('button',{name:'Close',exact:true}));
  await page.waitForFunction(()=>performance.getEntriesByType('resource')
    .some(e=>e.name.endsWith('/art/estates/household-materials.png')));
  const atlas=await page.evaluate(()=>performance.getEntriesByType('resource')
    .find(e=>e.name.endsWith('/art/estates/household-materials.png')).name);
  assert.ok(images.has(atlas),'Missing successful response for installed house materials');
  await checkpoint(ctx,'coastal-home');
  // Install an empty pair in the new cottage. Use the owner's actual Furnish
  // controls to fit, replace and check the persisted inventory transfer.
  await page.evaluate(()=>{
    const s=__bw.S,home=s.homes[0];
    Scene.hop(home.x+2,home.y+2);
    __bw.HOST.moved(...Scene.pos(),false,false);
    const floor=Scene.householdContext().floor;
    for(const [key,kind,x,y] of [['mount-weapon-1','wall',1.5,.5],['mount-armor-2','floor',3.5,1.5]]){
      const {name,shape,icon}=HousingFurnishings.catalogItem(key);
      const piece={id:key,owner:s.uid,name,shape,icon,payload:{store:'houseGoods',key,quantity:1},
        transform:{floor,kind,x,y,turn:0,...(kind==='wall'?{face:'north'}:{})}};
      const reason=Scene.householdCheck(piece);
      if(reason)throw Error(reason);
      home.furnishings.pieces.push(piece);
    }
    Scene.householdUpdate(home);
    s.inv.push(__bw.makeItem('common',1,'weapon','swords',{id:'display-axe',variant:3}),
      __bw.makeItem('legendary',3,'weapon','archery',{id:'display-crossbow',variant:27}),
      __bw.makeItem('common',1,'armor',null,{id:'display-robe',archetype:'Travelling Robe'}));
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled&&performance.getEntriesByType('resource')
    .some(e=>e.name.endsWith('/art/estates/household-displays.png')));
  await use('#furnish-entry');
  const room=page.locator('[data-menu-page="estate.furnish"]:visible');
  const fit=async (mount,item)=>{
    await use(room.locator('[data-menu-action="choose-mount"][data-menu-target="'+mount+'"]'));
    const choice=id=>room.locator('[data-menu-action="fit-item"][data-menu-target*="'+id+'"]');
    await choice(item).waitFor();
    assert.equal(await choice(item==='display-robe'?'display-axe':'display-robe').count(),0);
    await use(choice(item));
    await room.locator('[data-menu-action="choose-mount"][data-menu-target="'+mount+'"]').waitFor();
    return page.evaluate(k=>{
      const w=JSON.parse(localStorage.getItem(k)).worlds[0];
      return {bag:w.slots[0].inv.map(i=>i.id).filter(id=>id.startsWith('display-')),
        mounted:w.homes[0].furnishings.pieces.filter(p=>p.transform.kind==='fitted').map(p=>p.payload.value.id)};
    },key);
  };
  assert.deepEqual((await fit('mount-weapon-1','display-axe')).mounted,['display-axe']);
  assert.deepEqual(await fit('mount-weapon-1','display-crossbow'),
    {bag:['display-robe','display-axe'],mounted:['display-crossbow']});
  assert.deepEqual(await fit('mount-armor-2','display-robe'),
    {bag:['display-axe'],mounted:['display-crossbow','display-robe']});
  await use(room.getByRole('button',{name:'Close',exact:true}));
  // The menu closes before the first fitted frame can decode. Check both
  // inventory paintings on a real draw before taking the evidence capture.
  const painted=await page.evaluate(async()=>{
    const items=__bw.S.homes[0].furnishings.pieces.filter(p=>p.transform.kind==='fitted')
      .map(p=>p.payload.value);
    const {seen,stop}=window.watchFittedPaint();
    try {
      for(let frame=0;frame<120;frame++){
        await new Promise(requestAnimationFrame);
        const wanted=items.map(item=>CharacterPortrait.equipmentIcon(item));
        if(wanted.length===2 && wanted[0]!==wanted[1] && wanted.every(icon=>seen.has(icon)))return true;
      }
      return false;
    } finally { stop(); }
  });
  assert.ok(painted,'Both the actual crossbow and robe are painted after leaving Furnish');
  await checkpoint(ctx,'fitted-displays');
}

async function townWork(ctx) {
  const {page} = ctx;
  const {use,button,see} = controls(ctx);
  const cancelled=[];
  page.on('requestfailed',r=>cancelled.push([r.url(),r.failure()?.errorText]));
  const play = await enter(ctx,'Luca',{gold:140});

  const town = page.locator('[data-menu-page="dialogue.town"]:visible');
  const job = town.locator('[data-menu-action="townquest"]');
  const talk = async index => {
    // Position beside the current town resident. Resolve the same in-range
    // contact as the world interaction and then operate the visible menus.
    await page.evaluate(i=>{
      const actor=Scene.find(e=>e.kind==='npc' && e.r===1 && e.i===i);
      if (!actor) throw Error('Missing town worker '+i);
      for (const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]) {
        Scene.hop(actor.x+dx,actor.y+dy);
        if (Scene.farmReach(actor) && Scene.theftFacts(actor)?.distance<=2.5) {
          __bw.HOST.interact(actor);
          return;
        }
      }
      throw Error('No reachable approach to worker '+i);
    },index);
    await town.waitFor();
  };
  const reply = async label => {
    const speech=page.locator('[data-menu-page="dialogue.story"]:visible');
    await speech.waitFor();
    await page.waitForFunction(()=>__bw.SB?.read);
    while (!await page.evaluate(()=>__bw.SB.done)) {
      const turn=await page.evaluate(()=>__bw.SB.turn);
      await use(speech.getByRole('button',{name:'Next passage',exact:true}));
      await page.waitForFunction(old=>__bw.SB?.read && __bw.SB.turn>old,turn);
    }
    const choice=speech.getByRole('button',{name:label,exact:true});
    await use(choice);
    await choice.waitFor({state:'hidden'});
  };
  const state = () => page.evaluate(k=>{
    const w=JSON.parse(localStorage.getItem(k)).worlds[0];
    const actor=w.slots[0];
    return [actor.townQuests?.['landing-stage'], actor.gold, actor.ilvaWork?.[1]||0, w.slots[4].gold];
  },key);
  const reload = async () => {
    // A view may have reached networkidle earlier. Canvas outfits use
    // detached images and can request another layer on the next draw.
    await page.waitForLoadState('networkidle');
    // Pause only after the view settles. The final draw can start another
    // layer during pause itself. Drain it before checking the five frames.
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    await page.evaluate(()=>Scene.pause());
    // A promise is truthy to waitForFunction in the pinned runner, even
    // when it resolves to false. Poll synchronously once per animation frame.
    const settled=await page.waitForFunction(()=>{
      const art=CharacterBank.status(),fx=Sound.status().effects;
      const prev=window.shoreStable;
      const ready=Scene.debug().viewSettled && !art.pending &&
        !fx.loading.length && !fx.queued.length && Array.from(document.images).every(i=>i.complete);
      const frames=ready ? (prev?.revision===art.revision ? prev.frames+1 : 1) : 0;
      window.shoreStable={revision:art.revision,frames};
      return frames>=5 && {frames,art};
    },undefined,{polling:'raf'});
    const {art,frames}=await settled.jsonValue();
    assert.equal(frames,5,'Require five consecutive stable animation frames');
    assert.equal(art.pending,0,'Character layers still in flight at reload');
    assert.deepEqual(art.failed,[]);
    ctx.log('Reload after character layers settled at revision '+art.revision);
    await page.reload({waitUntil:'domcontentloaded'});
    await play();
  };
  const perform = async (label,sql,roll,outcome,path,result) => {
    await talk(1);
    await use(job);
    await reply(label);
    const task=await page.evaluate(()=>({sql:__bw.Q.task.sql,northline:__bw.Q.task.northline}));
    assert.ok(task.northline,'Town work must use the common business curriculum');
    await page.getByRole('textbox',{name:'SQL query'}).fill(sql??task.sql);
    // Fix the dice during this work decision only. The engine still grades
    // the actual SQL and computes success and settlement itself.
    await page.evaluate(n=>{
      if (__bw.Q?.kind!=='town-quest') throw Error('Expected the work prompt');
      const random=Math.random;
      window.restoreShoreRoll=()=>{ Math.random=random; delete window.restoreShoreRoll; };
      Math.random=()=>__bw.Q?.kind==='town-quest' && __bw.Q.step==='turn' ? n : random();
    },roll);
    try {
      await use(button('Run'));
      await see('#enc',outcome);
      await page.locator('#enc .rollline .g-'+(sql===null?'correct':'wrong')).waitFor();
    } finally {
      await page.evaluate(()=>window.restoreShoreRoll());
    }
    await require('./town-work-scene.cjs')(ctx,path,result);
    await use(button('Continue'));
    await page.locator('#enc').waitFor({state:'hidden'});
    assert.equal(await page.locator('.town-work-scene').count(),0);
  };

  const quests=page.locator('[data-menu-page="journal.tasks"]:visible');
  const landing=quests.locator('[data-menu-row="town.landing-stage"]');
  const closeQuests=async()=>{
    await use(quests.getByRole('button',{name:'Close',exact:true}));
    await quests.waitFor({state:'hidden'});
  };
  const section=async name=>{
    const tab=quests.locator('[data-menu-section="'+name+'"]');
    if(await tab.isVisible())await use(tab);
    else await quests.locator('select.menu-ui-picker').selectOption(name);
  };
  await use(button('Quests'));
  await quests.waitFor();
  assert.equal(await landing.count(),0,'An unaccepted job must not appear in Quests');
  await section('discoveries');
  assert.doesNotMatch(await quests.innerText(),/How to play|Road book|Secure the landing stage/);
  await section('story');
  await quests.locator('.journal-tracing image').waitFor({state:'attached'});
  assert.equal(await quests.locator('.journal-tracing path').count(),0);
  await checkpoint(ctx,'quest-watermark');
  await closeQuests();

  await talk(2);
  await use(job);
  await reply('Offer to help');
  await reply('Finish conversation');
  await use(button('Quests'));
  await quests.waitFor();
  if(!await landing.isVisible()) await use(quests.locator('summary').filter({hasText:'Town work'}));
  await use(landing.locator('[data-menu-action="journal.inspect"]'));
  const detail=page.locator('[data-menu-page="journal.detail"]:visible');
  await use(detail.locator('[data-menu-action="journal.cancel"]'));
  await use(detail.locator('[data-menu-action="journal.keep"]'));
  assert.deepEqual(await state(),[{phase:'accepted'},140,0,115]);
  await use(detail.locator('[data-menu-action="journal.cancel"]'));
  await checkpoint(ctx,'quest-restart');
  await use(detail.locator('[data-menu-action="journal.confirm"]'));
  await quests.waitFor();
  assert.equal(await landing.count(),0);
  assert.deepEqual(await state(),[undefined,140,0,115]);
  await closeQuests();

  await talk(2);
  await use(job);
  await reply('Offer to help');
  await reply('Finish conversation');
  assert.deepEqual(await state(),[{phase:'accepted'},140,0,115]);
  await perform('Bolt on another cleat','SELECT 1',.99,/Try again/,'brace','retry');
  assert.deepEqual(await state(),[{phase:'accepted',retried:true},140,0,115]);
  // A correct SQL answer can still lose the skill roll.
  await perform('Bolt on another cleat',null,.99,/Try again/,'brace','retry');
  assert.deepEqual(await state(),[{phase:'accepted',retried:true},140,0,115]);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await perform('Tie the dock to the shore',null,.02,/Work done/,'line','done');
  const worked=[{phase:'worked',path:'line'},140,1,115];
  assert.deepEqual(await state(),worked);
  await checkpoint(ctx,'shore-work-done');
  await reload();
  assert.deepEqual(await state(),worked);
  await talk(2);
  await use(job);
  await reply('Collect 25 gold');
  const paid=[{phase:'completed',path:'line'},165,1,115];
  assert.deepEqual(await state(),paid);
  // A paused payout dialogue can leave the arrival banner on screen.
  await reply('Finish conversation');
  await page.locator('[data-menu-page="dialogue.story"]:visible').waitFor({state:'hidden'});
  assert.deepEqual(await state(),paid);
  await reload();
  await talk(2);
  assert.equal(await job.count(),0);
  assert.deepEqual(await state(),paid);
  assert.deepEqual(cancelled,[],'Town work must finish with no failed requests');
}

module.exports = [
  {name:'shore-cottage', localOnly:true, run:cottage},
  {name:'shore-town-work', localOnly:true, run:townWork, timeout:180000}
];
