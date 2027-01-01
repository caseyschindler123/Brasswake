'use strict';
const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,scene,checkpoint,reloadField,muteUnsupported}=require('./player.cjs');
const Adventurers=require('../../src/adventurers');
const Law=require('../../src/criminal_law');
const Levels=require('../../src/character_levels');

// A combat effect can start after the query sound and the first page load.
// Let the real queue drain before a scripted reload interrupts its fetches.
async function finishCombatAudio(page) {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(()=>{
    const {loading,queued}=Sound.status().effects;
    return loading.length===0 && queued.length===0;
  },undefined,{timeout:12000});
}

async function loadedNamedPortrait(page, area, slug){
  const portrait=area.locator('img[src="art/p/named/'+slug+'.webp"]');
  await page.waitForFunction(image=>image.complete&&image.naturalWidth>0,await portrait.elementHandle(),{timeout:8000});
}

// Locate a real outdoor lane where wildlife and unrelated travelers cannot dominate the case.
async function quietLane(page, length, clearance, pursuit=false, witness=false) {
  return page.evaluate(({length,clearance,pursuit,witness})=>{
    const world=Scene.debug().world, start=Scene.pos();
    const danger=world.ents.filter(e=>!e.dead && (e.kind==='mon' || e.adventurer || e.watchId));
    const open=([x,y])=>{
      const i=y*world.w+x;
      return x>=2 && y>=2 && x<world.w-2 && y<world.h-2 && world.seen[i] &&
        world.forageReach[i] && !Geography.inTown(x,y,4) && !world.townPublic[i] && !world.solid[i] && !world.occ.has(i) &&
        world.t[i]!==4 &&
        !world.blds.some(b=>x>=b.x-3 && x<=b.x+b.w+3 && y>=b.y-3 && y<=b.y+b.h+3) &&
        !danger.some(e=>Math.hypot(x-e.x,y-e.y)<clearance ||
          e.home?.length===2 && Math.hypot(x-e.home[0],y-e.home[1])<clearance+4);
    };
    // Keep an observed duel out from under trees without removing scenery
    // or changing the sites of the other criminal encounters.
    const trees=witness&&world.props.filter(p=>!p.kind||/tree|shrub|pine|palm|bush|rock/i.test(p.kind));
    for(let r=32;r<(witness?182:100);r+=2)for(let i=0;i<=r;i+=2)
      for(const [dx,dy] of [[r,i],[-r,i],[r,-i],[-r,-i],[i,r],[i,-r],[-i,r],[-i,-r]]){
        const lane=Array.from({length},(_,j)=>[start[0]+dx+j,start[1]+dy]);
        if(!lane.every(open) || !Scene.safePosition(lane[0],1)?.every((v,j)=>v===lane[0][j]))continue;
        if(witness){
          const [x,y]=lane[3];
          let free=true;
          for(let u=x-3;u<=x+5&&free;u++)for(let v=y-2;v<=y+5;v++){
            if(world.solid[v*world.w+u]||world.fo[v*world.w+u]||world.o[v*world.w+u]){free=false;break;}
          }
          if(!free||trees.some(p=>Math.hypot(p.x-x,p.y-y)<5))continue;
        }
        if(pursuit){
          // A traveler one tile east can flee southeast. Keep the diagonal and
          // both corners of each step clear through the approach to nine tiles.
          const [x,y]=lane[2];
          const steps=Array.from({length:6},(_,j)=>[x+j+1,y+j+1]);
          if(!steps.every(([u,v])=>open([u,v]) && open([u-1,v]) && open([u,v-1])))continue;
        }
        return lane;
      }
    throw Error('No clear outdoor lane for the criminal encounter fixture.');
  },{length,clearance,pursuit,witness});
}

async function bountyBoard(ctx) {
  const {page,url}=ctx, {use,button}=controls(ctx);
  const owner=account(), world=owner.worlds[0], thief={id:'n:128',life:0,role:'thief',level:12};
  world.slots[0].gd=-1;
  world.slots[0].progression.xp=Levels.table[9].totalXp;
  world.adventurers=Adventurers.normalize(null,1);
  const quarry=Adventurers.describe(world.adventurers.people[128]).name;
  world.criminalLaw=Law.fresh();
  Law.propertyCrime(world.criminalLaw,thief,90);
  const warrant=Law.warrantFor(world.criminalLaw,thief);
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin || sessionStorage.getItem('bounty-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.setItem('bounty-check','1');
  },{owner,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  await scene(page);
  const guard=await page.evaluate(()=>{
    const map=Scene.debug().world, host=__bw.HOST, start=Scene.pos();
    const guards=Scene.watchActors().filter(e=>e.watchRegion===1 && e.watchBeat.length===1 && !e.watchEngaged)
      .sort((a,b)=>Math.hypot(a.x-start[0],a.y-start[1])-Math.hypot(b.x-start[0],b.y-start[1]));
    for(const e of guards)for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){
      const at=[e.x+dx,e.y+dy], [x,y]=at;
      if(!map.townPublic[y*map.w+x] || map.occ.has(y*map.w+x) ||
          !Scene.safePosition(at,1)?.every((v,i)=>v===at[i]))continue;
      Scene.hop(...at);
      if(Scene.outdoors() && Scene.sight(e) && Number.isFinite(Scene.debug().interactionDistance(e)) &&
          host.humanFacts(null,e).watch)return e.watchId;
    }
    throw Error('Could not reach a guard at an open town post.');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const label=page.locator('.npc-nameplate[data-watch="'+guard+'"]');
  assert.equal(await label.locator('b').innerText(),'Guard');
  assert.equal(await label.getAttribute('aria-label'),'Guard, Town guard, Circle VIII, Level 70');
  assert.ok(await page.evaluate(()=>Scene.watchActors().every(e=>e.name==='Guard'&&
    e.watchKit.weapon.v===1&&e.watchKit.weapon.stats.dmg>60&&e.watchKit.armor.stats.def>26&&
    Object.values(e.watchKit).length===6&&Object.values(e.watchKit).every(it=>
      it.tier===8&&it.rarity==='legendary'&&it.equipment.material==='starsteel'&&it.equipment.quality==='masterwork'))));
  await use(label);
  await use(label.and(page.locator('[aria-pressed=true]')));
  await use(button('Bounty board'));
  const filter=page.locator('#registered-menu select:visible, #registered-menu button[data-menu-section="thieves"]:visible').first();
  await filter.waitFor();
  if(await filter.evaluate(element=>element.tagName==='SELECT'))await filter.selectOption('thieves');
  else await use(filter);
  await use(page.getByRole('button',{name:'View warrant for '+quarry}));
  await checkpoint(ctx,'bounty-dossier');
  await use(button('Accept bounty'));
  await page.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].criminalBounty?.warrantId===id,
    {key,id:warrant.id},{timeout:8000});
  const accepted=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].criminalBounty,key);
  assert.equal(accepted.warrantId,warrant.id);
  assert.equal(accepted.target.id,thief.id);
  assert.equal(accepted.target.life,0);
  await use(button('Drop bounty'));
  await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].criminalBounty,key);
  const dropped=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].criminalBounty,key);
  assert.equal(dropped,undefined);
  await use(button('Back'));
  const murdererTab=page.locator('#registered-menu select:visible, #registered-menu button[data-menu-section="murderers"]:visible').first();
  await murdererTab.waitFor();
  if(await murdererTab.evaluate(element=>element.tagName==='SELECT'))await murdererTab.selectOption('murderers');
  else await use(murdererTab);
  await use(page.getByRole('button',{name:'View warrant for Pate Jackal'}));
  await loadedNamedPortrait(page,page.locator('#registered-menu'),'pate-jackal');
  await checkpoint(ctx,'murderer-bounty-dossier');
  await use(button('Close'));
  // A murderer crossing a watch post must be challenged without a player attack or call.
  const crossing=await page.evaluate(id=>{
    const watch=Scene.watchActors().find(g=>g.watchId===id&&g.watchRegion===1);
    const m=Scene.debug().world, actor=__bw.A.worlds[0].adventurers.people[207];
    const [px,py]=Scene.pos();
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const x=watch.x+dx,y=watch.y+dy,i=y*m.w+x;
      if(m.occ.has(i)||m.solid[i]||!m.townPublic[i]||Math.hypot(x-px,y-py)<.95)continue;
      Object.assign(actor,{at:[x,y],scene:0,lodged:false,wait:60});
      return actor.id;
    }
    throw Error('No open crossing next to the selected watch post.');
  },guard);
  await page.waitForFunction(id=>Scene.watchActors().some(g=>g.watchEngaged?.victim.id==='n:'+id),crossing,{timeout:8000});
  assert.ok(await page.evaluate(id=>Scene.watchActors().filter(g=>g.watchEngaged?.victim.id==='n:'+id).length<=2,crossing));
  assert.equal(await page.evaluate(id=>Scene.watchActors().some(g=>g.watchEngaged?.victim.id==='n:'+id&&g.chase>0),crossing),false,
    'The watch pursuing an NPC does not mark the player as pursued.');
  await checkpoint(ctx,'watch-intervention');
  const paymentLane=await quietLane(page,2,16);
  await page.evaluate(lane=>{
    const actor=__bw.A.worlds[0].adventurers.people[145];
    actor.at=lane[1];
    actor.scene=0;
    actor.wait=60;
    actor.targetMemory=null;
    Scene.hop(...lane[0]);
  },paymentLane);
  const pay=page.getByRole('button',{name:/^Pay \d+ gold$/});
  try { await pay.waitFor({timeout:15000}); }
  catch(error){
    const diagnostic=await page.evaluate(()=>{
      const e=Scene.ents().find(actor=>actor.adventurer?.id===145), host=__bw.HOST;
      const rt=Scene.debug().adventurers.runtime.get(145);
      return {player:Scene.pos(),bandit:e&&[e.x,e.y],memory:e?.adventurer?.targetMemory,
        action:rt?.engagement?.action,watch:e&&Geography.inTown(e.x,e.y,2),sight:e&&Scene.sight(e),
        demands:host.humanLaw().demands,materialized:!!e,facts:e&&host.humanFacts(e,null),active:host.combatRunning(),
        interior:Scene.inInterior(),guide:__bw.S.gd,firstDay:__bw.S.firstDay?.stage,
        settled:Scene.viewSettled(),hp:__bw.S.hp,recovery:!!__bw.S.deathPending};
    });
    throw new Error('No shakedown in the road fixture '+JSON.stringify(diagnostic),{cause:error});
  }
  assert.equal(await page.evaluate(()=>Scene.viewSettled()),true,'The bandit waits until the scene is visible.');
  const demand=Number((await pay.innerText()).match(/\d+/)[0]);
  const {carried,level,expected}=await page.evaluate(()=>{
    const world=__bw.A.worlds[0], level=__bw.HOST.humanRef(null).level;
    return {carried:__bw.S.gold,level,expected:CriminalLaw.demandAmount(level,Adventurers.describe(world.adventurers.people[145]).greed)};
  });
  assert.equal(level,10);
  assert.ok(demand>=5 && demand<=15,'A level 10 bandit victim is asked for 5 to 15 gold.');
  assert.equal(demand,expected,'The bandit still demands the level-scaled amount at the boundary.');
  await checkpoint(ctx,'bandit-payment');
  const livePayment=()=>page.evaluate(()=>{
    const w=__bw.A.worlds[0];
    return {gold:__bw.S.gold,purse:w.adventurers.people[145].purse,
      demand:w.criminalLaw.demands.at(-1)?.result,warrant:w.criminalLaw.people['n:145']?.warrant||null,
      fees:w.criminalLaw.people['n:145']?.thefts||0,claim:__bw.S.criminalBounty||null};
  });
  const pending=await livePayment(), saved=await page.evaluate(key=>localStorage.getItem(key),key);
  await page.evaluate(key=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===key){
        Storage.prototype.setItem=set;
        window.qaDeclinedBanditWrite=true;
        throw new DOMException('QA bandit payment write denied','QuotaExceededError');
      }
      return set.call(this,name,value);
    };
  },key);
  await use(pay);
  await page.waitForFunction(()=>window.qaDeclinedBanditWrite && !document.querySelector('#save-warning').hidden,
    null,{timeout:8000});
  assert.deepEqual(await livePayment(),pending,'A rejected write rolls back both purses, the demand and warrant state.');
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),saved,'The failed payment leaves the stored save intact.');

  await use(pay);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).worlds[0].criminalLaw.demands.at(-1)?.result==='paid',
    key,{timeout:8000});
  const paid=await page.evaluate(key=>{
    const w=JSON.parse(localStorage.getItem(key)).worlds[0];
    return {gold:w.slots[0].gold,purse:w.adventurers.people[145].purse,
      demand:w.criminalLaw.demands.at(-1)?.result,warrant:w.criminalLaw.people['n:145']?.warrant||null,
      fees:w.criminalLaw.people['n:145']?.thefts||0,claim:w.slots[0].criminalBounty||null};
  },key);
  assert.ok(paid.warrant?.kind==='property','The accepted fee creates exactly one corresponding property warrant.');
  assert.deepEqual(paid,{gold:carried-demand,purse:pending.purse+demand,demand:'paid',
    warrant:paid.warrant,fees:pending.fees+1,claim:pending.claim});
  assert.deepEqual(await livePayment(),paid,'The retried payment and property warrant agree with the save.');
  const lane=await quietLane(page,10,14,true);
  const witness=await page.evaluate(lane=>{
    const sword=__bw.makeItem('common',1,'weapon','swords',{random:()=>.25,id:'qa-sword'});
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon=sword.id;
    const roster=__bw.A.worlds[0].adventurers;
    const citizen=roster.people.find(a=>a.id>=64&&a.id<128&&Adventurers.describe(a).disposition==='cautious');
    if(!citizen)throw Error('No cautious traveler for the pursuit fixture.');
    citizen.at=lane[2];
    citizen.scene=0;
    citizen.wait=60;
    citizen.hp=10;
    Scene.hop(...lane[1]);
    return {uid:__bw.S.uid,id:citizen.id};
  },lane);
  await page.waitForFunction(id=>Scene.debug().viewSettled &&
    Scene.ents().some(e=>e.adventurer?.id===id && !e.dead),witness.id);
  const citizenName=await page.evaluate(id=>Scene.ents().find(e=>e.adventurer?.id===id).name,witness.id);
  const citizen=page.locator('.npc-nameplate').filter({hasText:citizenName});
  await use(citizen);
  await use(citizen.and(page.locator('[aria-pressed=true]')));
  await use(button('Attack'));
  await use(button('Attack anyway'));
  await use(page.locator('#combat-bar').getByRole('button',{name:/^Attack/}));
  const editor=page.getByRole('textbox',{name:'SQL query'});
  try { await editor.waitFor({timeout:8000}); } catch(error) {
    const diagnostic=await page.evaluate(id=>{
      const e=Scene.ents().find(actor=>actor.adventurer?.id===id), h=__bw.HOST;
      const choices=__bw.Combat.snapshot()?.actions || [];
      return {here:!!e,facts:e&&h.humanFacts(null,e),selected:e&&__bw.Combat.selected(e),
        active:h.combatRunning(),choices:choices.map(a=>[a.id,a.reason]),fight:__bw.F?.st};
    },witness.id);
    throw new Error('The human attack did not open SQL '+JSON.stringify(diagnostic),{cause:error});
  }
  await editor.fill('SELECT 1');
  await use(button('Run'));
  await page.waitForFunction(witness=>__bw.A.worlds[0].criminalLaw.incidents.some(i=>
    i.attacker.id==='p:'+witness.uid && i.victim.id==='n:'+witness.id && i.crime==='attack'),witness,{timeout:8000});
  const crime=await page.evaluate(witness=>{
    const law=__bw.A.worlds[0].criminalLaw;
    return law.incidents.find(i=>i.attacker.id==='p:'+witness.uid&&i.victim.id==='n:'+witness.id)?.crime;
  },witness);
  assert.equal(crime,'attack','A first deliberate strike records an offense even if its SQL fails.');
  const pursue=page.locator('#combat-context').getByRole('button',{name:'Pursue',exact:true});
  await pursue.waitFor({timeout:12000});
  await page.waitForFunction(id=>{
    const person=Scene.ents().find(e=>e.adventurer?.id===id);
    const range=person&&Scene.combatFacts(person);
    return range?.lineOfFire && range.distance>=3 && range.distance<9;
  },witness.id,{timeout:8000});
  const position=await page.evaluate(()=>{
    const {P}=Scene.debug();
    return {x:P.fx,y:P.fy};
  });
  await use(pursue);
  const stop=page.locator('#combat-context').getByRole('button',{name:'Stop pursuit',exact:true});
  await stop.waitFor();
  await page.waitForFunction(({x,y})=>{
    const {P}=Scene.debug();
    return Math.hypot(P.fx-x,P.fy-y)>.15;
  },position,{timeout:5000});
  await use(stop);
  await stop.waitFor({state:'hidden'});
}

async function bilgeSanctuary(ctx){
  const started = Date.now();
  let visits = 0;
  const {page,url}=ctx, {use,button}=controls(ctx);
  const owner=account(), slot=owner.worlds[0].slots[0];
  slot.gd=-1;
  // Cross the actual sill first. The later reload also exercises a saved visit.
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin || sessionStorage.getItem('bilge-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.setItem('bilge-check','1');
  },{owner,key,origin:new URL(url).origin});
  async function enter(){
    ctx.log('Bilge visit '+(++visits)+' at '+(Date.now()-started)+' ms');
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  }
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await enter();
  await page.waitForFunction(()=>Scene.debug().viewSettled,undefined,{timeout:60000});
  await page.evaluate(()=>{
    const {x,y}=Scene.debug().world.surfaceEntrances.get(1);
    Scene.hop(x+1,y+1);
  });
  await page.waitForFunction(()=>Scene.viewSettled());
  await page.keyboard.down('ArrowUp');
  try{
    await page.waitForFunction(()=>Scene.inDungeonMap(),undefined,{timeout:8000});
  }finally{await page.keyboard.up('ArrowUp');}
  const conversation=page.locator('#registered-menu > .menu-ui-surface-conversation:visible');
  const introduction=conversation.filter({hasText:'The Red Widow'});
  const plate=page.locator('.npc-nameplate[data-standing="murderer"]').filter({hasText:'The Red Widow'});
  const passage=introduction.getByRole('button',{name:'Conversation text'});
  const heading=introduction.getByRole('heading',{name:'The Red Widow',exact:true});
  const receipt=()=>page.evaluate(key=>!!JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].metRedWidow,key);
  const read=async (control,text)=>{
    await page.waitForFunction(({node,text})=>node.textContent.includes(text),
      {node:await control.elementHandle(),text},{timeout:8000});
  };
  await introduction.waitFor({timeout:60000});
  await scene(page);
  assert.equal(await page.getByRole('dialog').filter({hasText:'The Red Widow'}).count(),0);
  await loadedNamedPortrait(page,introduction,'the-red-widow');
  const inFrame=async()=>page.waitForFunction(({panel,label})=>{
      const visitor=Scene.ents().find(e=>e.storyVisitor);
      const head=label.getBoundingClientRect(), sheet=panel.getBoundingClientRect();
      return visitor?.rendered && visitor.npcLook?.murderer && label.dataset.standing==='murderer' &&
        head.width>0 && head.left>=0 && head.right<=innerWidth+1 && head.top>=0 && head.bottom<=sheet.top;
    },{panel:await introduction.elementHandle(),label:await plate.elementHandle()},{timeout:8000});
  await inFrame();
  assert.equal(await plate.locator('.creature-circle').textContent(),'VIII');
  assert.match(await plate.locator('.human-level').textContent(),/70/);
  await read(passage,'Five innocent lives earn you one.');
  assert.equal(await heading.evaluate(title=>title.scrollWidth<=title.clientWidth+1),true);
  assert.doesNotMatch(await introduction.innerText(),/creatures can still hurt you/i);
  const skipRect=await button('Skip introduction').boundingBox();
  const nextRect=await button('Next passage').boundingBox();
  assert.ok(skipRect?.height>=44 && nextRect?.height>=44);
  assert.ok(skipRect.y+skipRect.height+8<=nextRect.y,'Skip needs a separate target above the reading control');
  await checkpoint(ctx,'bilge-widow-arrival');
  await use(button('Close'));
  await introduction.waitFor({state:'hidden'});
  assert.equal(await receipt(),false,'closing leaves the meeting unrecorded');
  await plate.waitFor();
  await use(plate);
  if(!await introduction.isVisible())await use(plate);
  await introduction.waitFor();
  await finishCombatAudio(page);
  await reloadField(page);
  await enter();
  await introduction.waitFor({timeout:60000});
  await read(passage,'Five innocent lives earn you one.');
  await use(button('Next passage'));
  await read(passage,'copper in your pocket.');
  await use(button('Previous passage'));
  await read(passage,'Five innocent lives earn you one.');
  await use(button('Next passage'));
  await read(passage,'copper in your pocket.');
  await use(button('Next passage'));
  await read(passage,'deeper floors.');
  assert.match(await passage.innerText(),/creatures can still hurt you.*level ten/i);
  await inFrame();
  assert.equal(await heading.evaluate(title=>title.scrollWidth<=title.clientWidth+1),true);
  await use(button('Next passage'));
  await read(passage,'more interesting conversation.');
  await page.evaluate(key=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(this===localStorage && name===key){
        Storage.prototype.setItem=set;
        document.body.dataset.widowWriteFailed='yes';
        throw new DOMException('Synthetic write failure','QuotaExceededError');
      }
      return set.call(this,name,value);
    };
  },key);
  await use(button('Finish conversation'));
  // WebKit may dispatch the synthetic touch click after tap() resolves.
  await page.locator('body[data-widow-write-failed="yes"]').waitFor();
  assert.equal(await page.locator('body').getAttribute('data-widow-write-failed'),'yes');
  assert.equal(await receipt(),false,'a failed write leaves the visit pending');
  assert.equal(await introduction.isVisible(),true);
  await use(button('Skip introduction'));
  await introduction.waitFor({state:'hidden'});
  assert.equal(await receipt(),true);
  await page.waitForFunction(()=>!Scene.ents().some(e=>e.storyVisitor),undefined,{timeout:10000});
  await finishCombatAudio(page);
  await reloadField(page);
  await enter();
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  await scene(page);
  assert.equal(await introduction.count(),0,'Reloading the same character cannot replay the introduction.');
  const facts=await page.evaluate(()=>{
    const ordinary=Scene.ents().filter(e=>e.kind==='mon' && !e.dead);
    return {floor:__bw.DG?.f,tutorial:!!__bw.DG?.tutorial,protected:__bw.HOST.humanFacts(null,null).protected,
      worldHasMonsters:ordinary.length>0};
  });
  assert.deepEqual(facts,{floor:0,tutorial:false,protected:true,worldHasMonsters:true});
  // Exercise the same first-descent warning on a resumed deeper-floor save.
  await page.evaluate(()=>sessionStorage.setItem('bilge-next-floor','1'));
  await page.addInitScript(({key,origin})=>{
    if(window!==top || location.origin!==origin || !sessionStorage.getItem('bilge-next-floor'))return;
    sessionStorage.removeItem('bilge-next-floor');
    const account=JSON.parse(localStorage.getItem(key));
    account.worlds[0].slots[0].dungeon={r:1,f:1,tutorial:false};
    localStorage.setItem(key,JSON.stringify(account));
  },{key,origin:new URL(url).origin});
  await finishCombatAudio(page);
  await reloadField(page);
  await enter();
  const warning=conversation.filter({hasText:'Leaving protected territory'});
  await warning.waitFor({timeout:60000});
  assert.equal(await warning.locator('.menu-ui-portrait-image').count(),0);
  await read(warning.getByRole('button',{name:'Conversation text'}),'below the first floor.');
  await use(warning.getByRole('button',{name:'Finish conversation',exact:true}));
  await warning.waitFor({state:'hidden'});
  assert.ok(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].warnedBilgeDescent,key));
}

async function bountySettlement(ctx) {
  const {page,url}=ctx, {use,button}=controls(ctx);
  const owner=account(), world=owner.worlds[0], slot=world.slots[0];
  slot.gd=-1;
  const soundEvents=[];
  page.on('requestfinished',req=>{if(req.url().includes('/s_grade_'))soundEvents.push(req.url())});
  const target={id:'n:135',life:0,role:'thief',level:4};
  world.adventurers=Adventurers.normalize(null,1);
  world.criminalLaw=Law.fresh();
  const warrant=Law.propertyCrime(world.criminalLaw,target,90);
  slot.criminalBounty={target,warrantId:warrant.id,leads:{}};
  const name=Adventurers.describe(world.adventurers.people[135]).name;
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin || sessionStorage.getItem('settlement-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.setItem('settlement-check','1');
  },{owner,key,origin:new URL(url).origin});
  async function enter(){
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
    await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
    await scene(page);
  }
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await enter();
  const lane=await quietLane(page,6,16);
  const gold=await page.evaluate(lane=>{
    const roster=__bw.A.worlds[0].adventurers;
    const actor=roster.people[135];
    const witness=roster.people.find(candidate=>candidate.id>=64&&candidate.id<128&&
      ['heroic','helpful'].includes(Adventurers.describe(candidate).altruism));
    if(!witness)throw Error('No eligible witness fixture.');
    // Leave the western approach to the player clear of the quarry.
    actor.at=lane[4];actor.scene=0;actor.wait=60;
    actor.targetMemory=[{person:'p:'+__bw.S.uid,until:roster.clock+90}];
    witness.at=lane[0];witness.scene=0;witness.wait=60;
    const sword=__bw.makeItem('common',1,'weapon','swords',{random:()=>.25,id:'qa-warrant-sword'});
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon=sword.id;
    // The same real scene updates handle sight, approach and delivery.
    Scene.hop(...lane[3]);
    return {amount:__bw.S.gold,witnessId:witness.id,initialDistance:3};
  },lane);
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  try {
    await page.waitForFunction(({witnessId,initialDistance})=>{
      const e=Scene.ents().find(entity=>entity.adventurer?.id===witnessId);
      const sighting=__bw.S.criminalBounty?.leads?.sighting;
      return !!e && Scene.theftFacts(e)?.distance<initialDistance-1 && sighting?.speaker===e.name &&
        e.adventurer.witnessMemory?.some(lead=>lead.target.id==='n:135' && 'sighting:'+lead.id===sighting.key);
    },gold,{timeout:18000});
  } catch(error) {
    const state=await page.evaluate(({witnessId})=>{
      const entities=Scene.ents(), host=__bw.HOST;
      const witness=entities.find(e=>e.adventurer?.id===witnessId);
      const target=entities.find(e=>e.adventurer?.id===135);
      const world=__bw.A.worlds[0], memory=world.adventurers.people[witnessId].witnessMemory;
      const range=e=>e&&{distance:Scene.theftFacts(e)?.distance,ref:host.humanRef(e)};
      return {witness:range(witness),target:range(target),memory:memory?.map(m=>m.target),
        publicContact:witness&&target&&host.humanFacts(witness,target),
        lawClock:world.criminalLaw.clock,rosterClock:world.adventurers.clock,
        contract:host.humanContract()?.target,received:__bw.S.criminalBounty?.leads?.sighting?.speaker,
        sightings:world.criminalLaw.sightings.filter(lead=>lead.target.id==='n:135').length,
        combat:host.combatRunning(),selected:__bw.Combat.snapshot()?.id};
    },gold);
    throw new Error('The witness did not approach and deliver the sighting '+JSON.stringify(state),{cause:error});
  }
  const plate=page.locator('.npc-nameplate').filter({hasText:name});
  await use(plate);
  await use(plate.and(page.locator('[aria-pressed=true]')));
  await use(button('Attack'));
  await use(page.locator('#combat-bar').getByRole('button',{name:/^Attack/}));
  await page.getByRole('textbox',{name:'SQL query'}).waitFor();
  const query=await page.evaluate(()=>__bw.F?.task?.sql);
  assert.ok(query,'A live combat question supplies an answer in the disposable profile.');
  await page.getByRole('textbox',{name:'SQL query'}).fill(query);
  await page.evaluate(()=>{
    const e=__bw.F.ent;
    e.adventurer.hp=e.combat.hp=1;
    window.restoreBountyRandom=Math.random;
    Math.random=()=>.035;
  });
  async function claim() {
    await use(button('Run'));
    await page.waitForFunction(({key,gold,reward})=>{
      const w=JSON.parse(localStorage.getItem(key)).worlds[0];
      return w.slots[0].gold===gold+reward && w.adventurers.people[135].hp===0;
    },{key,gold:gold.amount,reward:warrant.amount},{timeout:12000});
  }
  try {
    // The page can already have reached networkidle before the player answers.
    // Observe the real sound transfer before Run and finish both checks before reload.
    await Promise.all([
      page.waitForEvent('requestfinished',{
        predicate:req=>req.url()===url+'art/fx/s_grade_correct.wav',timeout:12000
      }),
      claim()
    ]);
    ctx.log('Correct-answer sound downloaded and warrant paid before reload');
  } catch(error) {
    const state=await page.evaluate(key=>{
      const w=JSON.parse(localStorage.getItem(key)).worlds[0];
      return {gold:w.slots[0].gold,hp:w.adventurers.people[135].hp,claim:w.slots[0].criminalBounty,
        fight:__bw.F && {stage:__bw.F.st,message:__bw.F.pline,grade:__bw.F.res?.grade}};
    },key);
    throw new Error('Warrant settlement did not complete '+JSON.stringify({...state,soundEvents,error:error.message,status:await page.evaluate(()=>Sound.status().effects)}),{cause:error});
  } finally {
    await page.evaluate(()=>{Math.random=window.restoreBountyRandom;delete window.restoreBountyRandom;});
  }
  const permitted=await page.evaluate(key=>!!ProgressionSnapshots.accountFrom(JSON.parse(localStorage.getItem(key))),key);
  assert.equal(permitted,true,'The post-claim bytes pass the standard progression reader.');
  await finishCombatAudio(page);
  await reloadField(page);
  await enter();
  const saved=await page.evaluate(key=>{
    const w=JSON.parse(localStorage.getItem(key)).worlds[0], actor=w.adventurers.people[135];
    return {gold:w.slots[0].gold,closed:w.slots[0].criminalBounty.closed,life:actor.life,
      body:!!actor.corpse,warrant:!!w.criminalLaw.people['n:135'].warrant};
  },key);
  assert.deepEqual(saved,{gold:gold.amount+warrant.amount,closed:true,life:0,body:true,warrant:false});
}

async function protectedService(ctx) {
  const {page,url}=ctx, {use,button}=controls(ctx);
  const owner=account(), world=owner.worlds[0], slot=world.slots[0];
  slot.gd=9; // Legacy mandatory bank step.
  world.adventurers=Adventurers.normalize(null,1);
  world.criminalLaw=Law.fresh();
  world.criminalLaw.people['p:'+slot.uid]={active:5,lifetime:5};
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin || sessionStorage.getItem('safe-service-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.setItem('safe-service-check','1');
  },{owner,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await muteUnsupported(ctx);
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.getByText(/Let’s stop at the bank/).waitFor({timeout:60000});
  await use(button('Finish conversation'));
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  await scene(page);
  const banker=await page.evaluate(()=>{
    const entity=Scene.ents().find(e=>e.kind==='banker'&&e.r===1);
    if(!entity)throw Error('The bank has no staff.');
    const map=Scene.debug().map;
    const at=[[entity.x-1,entity.y],[entity.x+1,entity.y],[entity.x,entity.y+1],[entity.x,entity.y-1]]
      .find(([x,y])=>!map.solid[y*map.w+x] && !map.occ.has(y*map.w+x));
    if(!at)throw Error('The bank has no open approach.');
    const hostile=__bw.A.worlds[0].adventurers.people[160];
    hostile.at=[entity.x,entity.y+1];hostile.scene=0;hostile.wait=60;
    Scene.hop(...at);
    return entity.name;
  });
  await page.waitForFunction(()=>Scene.ents().some(e=>e.adventurer?.id===160) && Scene.debug().viewSettled);
  const gate=await page.evaluate(()=>{
    const red=Scene.ents().find(e=>e.adventurer?.id===160);
    const h=__bw.HOST;
    return {player:h.humanRef(null).standing,red:h.humanRef(red).standing,barred:h.humanFacts(red,null).protected};
  });
  assert.deepEqual(gate,{player:'murderer',red:'murderer',barred:true});
  const marker=page.locator('.npc-nameplate[data-standing="murderer"]:visible').first();
  await marker.waitFor({timeout:6000});
  assert.match(await marker.getAttribute('aria-label'),/Murderer.*Circle.*Level/);
  await checkpoint(ctx,'criminal-standing');
  const contact=page.locator('.npc-nameplate').filter({hasText:banker});
  await use(contact);
  await page.evaluate(()=>{
    const s=__bw.S;
    s.inv.push({id:'probe-ring',name:'Garnet Ring',ic:'ring_1',slot:'ring',stats:{},rarity:'common',tier:1});
    s.eq.ring='probe-ring';
    const lure={store:'supplies',id:'spinner-basic',owner:s.uid,worldId:0};
    s.professionInventory={v:1,owner:s.uid,worldId:0,revision:1,deathSerial:0,
      kits:{fishing:{tier:1,selection:{lure}}},tools:{},
      supplies:{[lure.id]:{count:2,item:{kitId:'fishing',id:lure.id,group:'supplies',name:'Spinner'}}}};
    const fish={id:'fish-channel-herring',massMg:150000,catchId:'catch-3',quote:2};
    s.fishingRecords={v:1,owner:s.uid,worlds:{0:{stock:{[fish.catchId]:fish},tallies:{},sequence:3}}};
  });
  await use(contact);
  await use(button('Open the bank'));
  await page.locator('#registered-menu').filter({hasText:/Bank|Deposit/}).waitFor();
  const stillRed=await page.evaluate(()=>__bw.HOST.humanRef(null).standing);
  assert.equal(stillRed,'murderer');
  const counter=page.locator('[data-bank-counter=true]');
  const bag=counter.locator('[data-inventory-group=bag]'),bank=counter.locator('[data-inventory-group=bank]');
  await bag.waitFor({timeout:5000});
  async function checkBankLayout() {
    const [a,b]=await Promise.all([bag.boundingBox(),bank.boundingBox()]);
    const {width,height}=page.viewportSize();
    if (width<height) assert.ok(a.y+a.height<=b.y,'Bank box follows the bag in portrait');
    else assert.ok(a.x+a.width<=b.x,'Bank box sits beside the bag in landscape');
    assert.ok(b.height>110&&b.width>140);
    const artwork=bank.locator('img.bank-art');
    assert.match(await artwork.getAttribute('src'),/bank-box\.webp/);
    await artwork.evaluate(image=>image.decode());
    assert.equal(await artwork.evaluate(image=>image.naturalWidth),760);
    await page.locator('#registered-menu[data-quickbar]').waitFor();
    assert.ok(await page.locator('#combat-bar').isVisible());
    assert.equal(await button('Withdraw').count(),0);
    assert.equal(await button('Deposit').count(),0);
  }
  await checkBankLayout();
  await checkpoint(ctx,'bank-counter');
  const stock=(area,label)=>area.locator('[data-menu-row][aria-label*="'+label+'"]');
  assert.equal(await stock(bag,'Spinner').count(),0);
  assert.equal(await stock(bag,'Herring').count(),0);
  assert.equal(await stock(bag,'Garnet Ring').count(),0);
  await use(button('Equipped items'));
  await use(stock(bag,'Garnet Ring'));
  await use(button('Cancel'));
  assert.equal(await page.evaluate(()=>__bw.S.eq.ring),'probe-ring');
  await use(stock(bag,'Garnet Ring'));
  await use(button('Unequip and deposit'));
  await stock(bank,'Garnet Ring').waitFor();
  assert.ok(!await page.evaluate(()=>__bw.S.eq.ring));
  await use(button('Back to Bag'));
  await use(stock(bag,'Tackle Box'));
  await bag.locator('img[src$="open-fishing.webp"]').evaluate(image=>image.decode());
  assert.equal(await bag.locator('[data-menu-row]').count(),2);
  assert.match(await stock(bag,'Spinner').locator('img').getAttribute('src'),/gear\/spinner\.png$/);
  assert.match(await stock(bag,'Herring').locator('img').getAttribute('src'),/channel-herring\.png$/);
  await use(stock(bag,'Spinner'));
  await use(button('Unassign and deposit'));
  await stock(bank,'Spinner').waitFor();
  assert.equal(await page.evaluate(()=>__bw.S.professionInventory.supplies['spinner-basic'].count),1);
  await use(stock(bag,'Herring'));
  await use(button('Deposit'));
  await stock(bank,'Herring').waitFor();
  assert.equal(await stock(bag,'Herring').count(),0);
  await use(stock(bank,'Herring'));
  await use(button('Withdraw'));
  await stock(bag,'Herring').waitFor();
  await use(button('Back to Bag'));
  const money=()=>page.evaluate(()=>[__bw.S.gold,__bw.S.bank.gold]);
  const initial=await money();
  await use(bag.locator('[data-menu-row="bag:gold"]'));
  const picker=page.locator('[data-menu-page="services.bank"] .menu-ui-actions.menu-ui-steppers:visible');
  assert.equal(await picker.getByRole('button',{name:'Deposit',exact:true}).count(),1);
  assert.equal(await picker.getByRole('button',{name:'Withdraw',exact:true}).count(),0);
  const bounds=await picker.boundingBox(),anchor=await bag.locator('[data-menu-row="bag:gold"]').boundingBox();
  assert.ok(bounds.width<=265 && bounds.height<165,'Compact quantity picker');
  assert.ok(bounds.y+bounds.height<=anchor.y || bounds.y>=anchor.y+anchor.height ||
    bounds.x+bounds.width<=anchor.x || bounds.x>=anchor.x+anchor.width,'Picker leaves its stack exposed');
  await checkpoint(ctx,'bank-quantity');
  const input=picker.getByLabel('Quantity',{exact:true}).and(picker.locator('input'));
  await input.fill('2');
  await use(button('Cancel'));
  assert.deepEqual(await money(),initial);
  await use(bag.locator('[data-menu-row="bag:gold"]'));
  assert.equal(await input.inputValue(),'1');
  await use(button('Deposit'));
  await page.waitForFunction(gold=>__bw.S.gold===gold-1,initial[0],{timeout:4000});
  assert.deepEqual(await money(),[initial[0]-1,initial[1]+1]);
  await use(bank.locator('[data-menu-row="bank:gold"]'));
  await use(button('Withdraw'));
  await page.waitForFunction(gold=>__bw.S.gold===gold,initial[0],{timeout:4000});
  assert.deepEqual(await money(),initial);
  const drag=async(from,to,x,y)=>{
    const a=await from.boundingBox(),b=await to.locator('.menu-inventory-grid').boundingBox();
    assert.ok(a && b && b.width>60 && b.height>48);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await page.mouse.down();
    await page.mouse.move(b.x+x*b.width,b.y+y*b.height,{steps:8});
    await page.mouse.up();
  };
  const supply=area=>area.locator('[data-menu-row*="bandages"]');
  const quantity=await page.evaluate(()=>__bw.S.bandages);
  await drag(supply(bag),bank,.75,.7);
  await supply(bank).waitFor({timeout:4000});
  assert.equal(await page.evaluate(()=>__bw.S.bandages),0);
  await drag(supply(bank),bank,.18,.3);
  await page.waitForFunction(()=>__bw.S.bank.layout?.bank?.some(([id,x])=>id.includes('bandages')&&x<.3),null,{timeout:4000});
  await use(button('Organize Bank box'));
  await drag(supply(bank),bag,.3,.8);
  await supply(bag).waitFor({timeout:4000});
  assert.equal(await page.evaluate(()=>__bw.S.bandages),quantity);
  assert.deepEqual(await money(),initial);
  await checkpoint(ctx,'bank-returned');
  if (ctx.profile.startsWith('phone')) {
    const size=page.viewportSize();
    await page.setViewportSize({width:size.height,height:size.width});
    await use(button('Organize Bag'));
    await checkBankLayout();
    await checkpoint(ctx,'bank-landscape');
    await drag(supply(bag),bank,.72,.75);
    await supply(bank).waitFor({timeout:4000});
    await drag(supply(bank),bag,.7,.75);
    await supply(bag).waitFor({timeout:4000});
    assert.equal(await page.evaluate(()=>__bw.S.bandages),quantity);
    await page.setViewportSize(size);
  }
  const layout=await page.evaluate(k=>{
    const slots=JSON.parse(localStorage.getItem(k)).worlds[0].slots;
    if (slots.slice(1).some(s=>s?.bank?.layout)) throw Error('Another character received a layout');
    return slots[0].bank.layout;
  },key);
  assert.ok(layout.bag.some(([id])=>id.includes('bandages')));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  // A gold deposit advances the legacy tour. Resume the next stop before checking play.
  await page.getByText(/Come up the harbour tower/).waitFor({timeout:60000});
  await use(button('Finish conversation'));
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  assert.deepEqual(await page.evaluate(()=>__bw.S.bank.layout),layout);
  assert.equal(await page.evaluate(()=>__bw.S.bandages),quantity);
  assert.deepEqual(await money(),initial);
}

async function shakedownLoss(ctx) {
  const {page,url}=ctx, {use}=controls(ctx);
  const owner=account(), slot=owner.worlds[0].slots[0];
  slot.gd=-1;slot.gold=1;slot.hp=1;
  slot.progression.xp=Levels.table[9].totalXp;
  owner.worlds[0].adventurers=Adventurers.normalize(null,1);
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin || sessionStorage.getItem('shakedown-loss-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    // This scenario owns recovery and attribution. Ordinary journeys keep their native audio settings.
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
    sessionStorage.setItem('shakedown-loss-check','1');
  },{owner,key,origin:new URL(url).origin});
  async function enter(){
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  }
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await enter();
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  const lane=await quietLane(page,2,16);
  const initial=await page.evaluate(lane=>{
    const bandit=__bw.A.worlds[0].adventurers.people[145];
    bandit.at=lane[1];bandit.scene=0;bandit.wait=60;bandit.targetMemory=null;
    Math.random=()=>.91;
    Scene.hop(...lane[0]);
    __bw.S.pos=lane[0];
    return {purse:bandit.purse,life:__bw.S.humanLife||0};
  },lane);
  const offer=page.getByRole('button',{name:/^Offer 1 gold/});
  await offer.waitFor({timeout:15000});
  const quote=await offer.innerText();
  const savedQuote=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0].criminalLaw.demands.at(-1),key);
  const owed=await savedQuote();
  assert.equal(owed.result,'');
  await reloadField(page,ctx.log);
  await enter();
  try { await offer.waitFor({timeout:30000}); } catch(error) {
    const state=await page.evaluate(()=>{
      const bandit=Scene.ents().find(e=>e.adventurer?.id===145), host=__bw.HOST;
      return {pending:__bw.A.worlds[0].criminalLaw.demands.at(-1)?.result,
        distance:bandit&&Scene.theftFacts(bandit)?.distance, active:host.combatRunning(), settled:Scene.debug().viewSettled,
        hp:__bw.S.hp, menu:document.querySelector('#registered-menu')?.innerText.slice(0,160)};
    });
    throw new Error('The pending shakedown did not reopen '+JSON.stringify(state),{cause:error});
  }
  assert.equal(await page.evaluate(()=>Scene.viewSettled()),true,'A restored offer leaves the settled scene visible.');
  assert.equal(await offer.innerText(),quote,'Reloading preserves the exact pending offer.');
  assert.deepEqual(await savedQuote(),owed,'The quote ID and roll survive reload unchanged.');
  await page.evaluate(()=>{Math.random=()=>.035;});
  await use(offer);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].deathPending,key);
  const loss=await page.evaluate(key=>{
    const world=JSON.parse(localStorage.getItem(key)).worlds[0], player=world.slots[0];
    return {purse:world.adventurers.people[145].purse,life:player.humanLife,
      body:!!player.remains,result:world.criminalLaw.demands.at(-1)?.result};
  },key);
  assert.equal(loss.purse,initial.purse,'Rejection did not transfer carried gold.');
  assert.equal(loss.life,initial.life+1);
  assert.equal(loss.body,true);
  await finishCombatAudio(page);
  await reloadField(page,ctx.log);
  await enter();
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  const restored=await page.evaluate(()=>({life:__bw.S.humanLife,hp:__bw.S.hp,body:!!__bw.S.remains}));
  assert.equal(restored.life,loss.life);
  assert.ok(restored.hp>0 && restored.body,'The player returns alive and their unclaimed body persists.');
}

async function murderFloor(ctx) {
  const {page,url}=ctx, {use,button}=controls(ctx);
  const owner=account(), slot=owner.worlds[0].slots[0];
  slot.gd=-1;
  slot.progression.xp=Levels.table[8].totalXp;
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin)return;
    if(sessionStorage.getItem('murder-floor-check')){
      const legacy=sessionStorage.getItem('murder-floor-legacy');
      if(legacy!==null){
        sessionStorage.removeItem('murder-floor-legacy');
        localStorage.setItem(key,legacy);
        window.qaLegacyDemand=JSON.parse(localStorage.getItem(key)).worlds[0].criminalLaw.demands.at(-1).id;
      }
      return;
    }
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
    sessionStorage.setItem('murder-floor-check','1');
  },{owner,key,origin:new URL(url).origin});
  async function enter(){
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
    await page.waitForFunction(()=>Scene.viewSettled(),{},{timeout:60000});
  }
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await enter();
  const lane=await quietLane(page,5,16);
  const before=await page.evaluate(({lane,key})=>{
    const world=__bw.A.worlds[0], bandit=world.adventurers.people[145];
    const actor=Adventurers.describe(bandit), host=__bw.HOST;
    bandit.at=lane[1];bandit.scene=0;bandit.wait=60;bandit.targetMemory=null;
    Scene.hop(...lane[0]);
    // The old save format permitted this demand to be opened against the same level-9 character.
    const player=host.humanRef(null);
    const old=CriminalLaw.shakedown(world.criminalLaw,{...actor,id:'n:145',life:bandit.life},
      {...player,level:10},{scene:'surface'},0,.9);
    if(!old || !__bw.save())throw Error('Could not persist the old demand fixture.');
    // A live law tick can remove the obsolete demand before the next browser
    // command. Preserve this exact save across the departing page's final write.
    const legacy=localStorage.getItem(key);
    sessionStorage.setItem('murder-floor-legacy',legacy);
    const savedId=JSON.parse(legacy).worlds[0].criminalLaw.demands.at(-1).id;
    return {id:old.id,savedId,level:player.level,clock:world.criminalLaw.clock,hp:__bw.S.hp,gold:__bw.S.gold,purse:bandit.purse};
  },{lane,key});
  assert.equal(before.level,9);
  assert.equal(before.savedId,before.id);
  await reloadField(page,ctx.log);
  assert.equal(await page.evaluate(()=>window.qaLegacyDemand),before.id,'Reload must start with the old demand.');
  await enter();
  await page.waitForFunction(({clock})=>{
    const bandit=Scene.ents().find(e=>e.adventurer?.id===145);
    const reach=bandit&&Scene.theftFacts(bandit);
    return reach?.lineOfFire && reach.distance<=2 && __bw.HOST.humanLaw().clock>=clock+4;
  },before,{timeout:12000});
  assert.equal(await page.getByRole('button',{name:/^(Pay|Offer) \d+ gold/}).count(),0);
  const after=await page.evaluate(()=>{
    const w=__bw.A.worlds[0],host=__bw.HOST,player=host.humanRef(null);
    const bandit=Scene.ents().find(e=>e.adventurer?.id===145);
    const acted=host.humanIntent(bandit,null,'attack',{damage:500});
    return {acted,eligible:!host.humanFacts(bandit,null).protected,
      demands:w.criminalLaw.demands.filter(d=>CriminalLaw.same(d.victim,player)).length,
      hp:__bw.S.hp,gold:__bw.S.gold,purse:bandit.adventurer.purse,life:player.life};
  });
  assert.deepEqual(after,{acted:false,eligible:true,demands:0,hp:before.hp,gold:before.gold,purse:before.purse,life:0});

  const name=await page.evaluate(lane=>{
    const young=__bw.A.worlds[0].adventurers.people[19];
    young.at=lane[3];young.scene=0;young.wait=60;
    Scene.hop(...lane[4]);
    return Adventurers.describe(young).name;
  },lane);
  await page.waitForFunction(()=>Scene.viewSettled());
  const plate=page.locator('.npc-nameplate').filter({hasText:name});
  await use(plate);
  await use(plate.and(page.locator('[aria-pressed=true]')));
  await page.getByText('Protected from unprovoked attacks until level 10.').waitFor();
  assert.equal(await page.locator('#registered-menu').getByRole('button',{name:'Attack',exact:true}).count(),0);
  await checkpoint(ctx,'murder-floor');
  await use(button('Leave'));
  const meeting=await quietLane(page,2,16);
  await page.evaluate(lane=>{
    const murderer=__bw.A.worlds[0].adventurers.people[165];
    murderer.at=lane[1];murderer.scene=0;murderer.wait=60;
    Scene.hop(...lane[0]);
  },meeting);
  const taunt=page.locator('#npc-murderer-taunt');
  await taunt.filter({hasText:'At level 10, you’re fair game.'}).waitFor({timeout:12000});
  assert.match(await taunt.innerText(),/Nessa Hollow.*barely worth drawing steel/);
  assert.equal(await taunt.getAttribute('role'),'status');
  assert.equal(await taunt.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  assert.equal(await page.locator('#registered-menu:visible').count(),0,'The taunt must leave play in the world.');
  assert.equal(await page.evaluate(()=>__bw.S.hp),before.hp,'The murderer spoke without injuring the player.');
  await checkpoint(ctx,'murderer-taunt');
  // Brief loss of a nameplate used to cancel the whole warning.
  await page.evaluate(async()=>{
    const e=Scene.ents().find(actor=>actor.adventurer?.id===165);
    const hidden=e.hidden;
    try{
      e.hidden=true;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    }finally{e.hidden=hidden;}
  });
  assert.match(await taunt.innerText(),/At level 10/);
  await page.waitForFunction(()=>document.querySelector('#npc-murderer-taunt')?.textContent==='');
  const murdererPlate=page.locator('.npc-nameplate[data-standing="murderer"]').filter({hasText:'Nessa Hollow'});
  const menus=page.locator('#registered-menu');
  await use(murdererPlate);
  await use(murdererPlate.and(page.locator('[aria-pressed=true]')));
  await loadedNamedPortrait(page,menus,'nessa-hollow');
  await use(menus.getByRole('button',{name:'Talk',exact:true}));
  const speech=menus.locator('.menu-ui-surface-conversation:visible').filter({hasText:'Nessa Hollow'});
  await loadedNamedPortrait(page,speech,'nessa-hollow');
  await checkpoint(ctx,'murderer-roaming-conversation');
  await use(speech.getByRole('button',{name:'Finish conversation',exact:true}));
  await speech.waitFor({state:'hidden'});
}

async function criminalSnooping(ctx) {
  const {page,url}=ctx, {use}=controls(ctx);
  const owner=account(), world=owner.worlds[0], slot=world.slots[0];
  Object.assign(slot,{gd:-1,pages:{a1:1,h1:1},sk:{snooping:30,stealing:40},
    quickbar:{v:1,slots:[{kind:'skill',id:'snoop'},...Array(7).fill(null)]}});
  world.adventurers=Adventurers.normalize(null,1);
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top||location.origin!==origin||sessionStorage.getItem('snoop-check'))return;
    if(localStorage.length)throw Error('Expected a fresh synthetic origin.');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.setItem('snoop-check','1');
  },{owner,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  await scene(page);
  const lane=await quietLane(page,5,15);
  await page.evaluate(lane=>{
    const person=__bw.A.worlds[0].adventurers.people[16];
    const item=__bw.makeItem('common',1,'weapon','swords',{random:()=>.25,id:'qa-spare'});
    Object.assign(person,{at:lane[2],scene:0,lodged:false,wait:100,purse:84,bag:[{key:'bandages',n:5},{item}]});
    Scene.hop(...lane[1]);
  },lane);
  await page.waitForFunction(()=>Scene.debug().viewSettled&&Scene.ents().some(e=>e.adventurer?.id===16&&e.rendered));
  const name=await page.evaluate(()=>{
    const e=Scene.ents().find(e=>e.adventurer?.id===16);
    e.npcFacing=6;
    if(!Scene.behind(e))throw Error('Need a rear approach.');
    window.restoreSnoopRandom=Math.random;
    Math.random=()=>.035;
    return e.name;
  });
  try {
    await use(page.locator('.npc-nameplate').filter({hasText:name}));
    assert.equal(await page.locator('#combat-context [data-id="snoop"],#combat-context [data-id="steal"],[data-menu-action="bounty.snoop"]').count(),0);
    const action=page.locator('#combat-bar [data-slot="0"][data-id="snoop"]');
    // Tapping selects the contact before the next HUD paint. The previous
    // slot also says Snoop, but only the selected traveler has odds.
    await page.locator('#combat-bar [data-id="snoop"][aria-label*="% unnoticed"]').waitFor();
    assert.equal(await action.getAttribute('data-kind'),'skill');
    const box=await action.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    try {
      await page.locator('#quick-detail span').filter({hasText:/^\d+% unnoticed$/}).waitFor();
    } finally { await page.mouse.up(); }
    assert.equal(await page.locator('[data-menu-page="snoop.bag"]').count(),0);
    assert.equal(await page.evaluate(()=>__bw.Combat.contactIs(Scene.ents().find(e=>e.adventurer?.id===16))),
      true,'The nameplate must select the intended traveler');
    assert.match(await action.getAttribute('aria-label'),/Snoop/);
    assert.match(await action.getAttribute('aria-label'),/\d+% unnoticed/);
    assert.equal(await action.getAttribute('aria-disabled'),'false');
    await use(action);
    assert.ok(await page.locator('[data-menu-page="snoop.bag"]').isVisible(),await page.locator('#toast').innerText());
    const menu=page.locator('[data-menu-page="snoop.bag"]');
    await menu.waitFor();
    assert.equal(await page.locator('textarea:visible').count(),0);
    assert.equal(await menu.locator('[data-menu-action="snoop.select"]').count(),3);
    await use(menu.locator('[data-menu-action="snoop.select"][data-menu-target="1"]'));
    await use(menu.locator('[data-menu-action="snoop.more"]'));
    const lift=menu.locator('[data-menu-action="snoop.lift"]').filter({hasText:/Steal Bandage ×2/});
    assert.match(await lift.innerText(),/Steal Bandage ×2/);
    await checkpoint(ctx,'snoop-bag');
    await use(lift);
    const query=page.getByRole('textbox',{name:'SQL query'});
    const answerLift=async()=>{
      await query.waitFor();
      const task=await page.evaluate(()=>({sql:__bw.F.task.sql,northline:__bw.F.task.northline,id:__bw.F.ent.adventurer.id}));
      assert.equal(task.id,16,'Only the selected traveler can be targeted');
      assert.ok(task.northline,'The attempted lift must use a business exercise');
      await query.fill(task.sql);
    };
    await answerLift();
    await page.evaluate(key=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(name,value){
        if(name===key&&JSON.parse(value).worlds[0].adventurers.people[16].theft){
          Storage.prototype.setItem=set;
          window.beforeDeclinedLift=localStorage.getItem(key);
          throw new DOMException('QA lift write denied','QuotaExceededError');
        }
        return set.call(this,name,value);
      };
    },key);
    await use(page.locator('[data-menu-action="combat.submit"]:visible'));
    await page.waitForFunction(()=>window.beforeDeclinedLift&&!__bw.F);
    assert.deepEqual(await page.evaluate(key=>{
      const actor=__bw.A.worlds[0].adventurers.people[16];
      return [__bw.S.bandages,actor.bag[0].n,!!actor.theft,!!actor.pursuit,localStorage.getItem(key)===window.beforeDeclinedLift];
    },key),[2,5,false,false,true],'A failed save preserves the target, player and on-disk account');
    assert.equal(await page.evaluate(()=>__bw.Combat.contactIs(Scene.ents().find(e=>e.adventurer?.id===16))),true,
      'The failed lift must preserve the contact before the skill timer expires');
    // The bag opened successfully before the separate lift failed. Its two
    // seconds of skill recovery pause while the menu or query is open.
    await page.waitForFunction(()=>__bw.Combat.skillLeft()===0);
    await page.locator('#combat-bar [data-id="snoop"][aria-disabled="false"]').waitFor();
    assert.equal(await action.getAttribute('aria-disabled'),'false','Snoop must remain available on the same target after rollback');
    await use(action);
    await menu.waitFor();
    await use(menu.locator('[data-menu-action="snoop.select"][data-menu-target="1"]'));
    await use(menu.locator('[data-menu-action="snoop.more"]'));
    assert.match(await lift.innerText(),/Steal Bandage ×2/);
    await use(lift);
    await answerLift();
    await use(page.locator('[data-menu-action="combat.submit"]:visible'));
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).worlds[0].adventurers.people[16].theft,key);
    const result=await page.evaluate(key=>{
      const w=JSON.parse(localStorage.getItem(key)).worlds[0], player=w.slots[0],target=w.adventurers.people[16];
      return [player.sk.snooping,player.bandages,player.gold,target.purse,target.bag[0].n,target.bag[1].item.id,
        !!target.pursuit,w.criminalLaw.incidents.length];
    },key);
    assert.deepEqual(result,[30,4,110,84,3,'qa-spare',false,0]);
  }finally{
    await page.evaluate(()=>{Math.random=window.restoreSnoopRandom;delete window.restoreSnoopRandom;});
  }
}

// Restore two existing lives mid-incident. From this point onward movement,
// impacts, costs and claims run in the ordinary field loop.
async function observeTravelers(ctx){
  const {page,url}=ctx,{use}=controls(ctx),owner=account();
  owner.worlds[0].slots[0].gd=-1;
  await page.addInitScript(({owner,key,origin})=>{
    if(window===top&&location.origin===origin&&!localStorage.length)
      localStorage.setItem(key,JSON.stringify(owner));
  },{owner,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  const lane=await quietLane(page,6,13,false,true);
  const initial=await page.evaluate(lane=>{
    const host=__bw.HOST,world=__bw.A.worlds[0],roster=Adventurers.normalize(null,1);
    const [mage,opponent]=[roster.people[7],roster.people[175]];
    mage.at=lane[2];opponent.at=lane[5];
    mage.hp-=5;
    const law=host.humanLaw();
    const entry=CriminalLaw.commit(law,host.humanRef({adventurer:mage}),
      host.humanRef({adventurer:opponent}),{scene:'surface',watch:false});
    if(!entry)throw Error('Missing initial incident');
    roster.encounterSerial=1;
    // Reproducible hit (quality .74, accuracy .19). The other fighter
    // is recovering, so the first impact tests delivery to a stationary target.
    roster.encounters=[{id:1,scene:0,seed:1,rng:1300,start:0,incident:entry.id,
      members:[mage,opponent].map((a,i)=>({id:a.id,life:a.life,next:1+i*3,seenAt:0,last:a.at}))}];
    world.adventurers=Adventurers.normalize(roster,1);
    Scene.hop(...lane[1]);
    return {gold:__bw.S.gold,mana:mage.mana,hp:mage.hp,incident:entry.id};
  },lane);
  await page.waitForFunction(()=>Scene.debug().adventurers?.roster===__bw.A.worlds[0].adventurers);
  await page.waitForFunction(()=>{
    const r=Scene.debug().adventurers.roster,cast=r.people[7].action;
    return cast?.id==='magery.fireball'&&r.clock-cast.start>=(cast.release-cast.start)*.35;
  },undefined,{timeout:10000});
  const cast=await page.evaluate(()=>{
    const view=Scene.debug().adventurers,a=view.roster.people[7];
    return {both:[7,175].every(id=>!!view.actors.get(id)?.rendered),hp:a.hp,mana:a.mana,
      incident:view.roster.encounters[0]?.incident,seq:a.combat.seq,cost:Techniques.get('magery.fireball').mana};
  });
  assert.equal(cast.both,true);
  assert.equal(cast.incident,initial.incident);
  assert.equal(cast.hp,initial.hp);
  assert.equal(cast.mana,initial.mana-cast.cost);
  assert.equal(cast.seq,1);
  await checkpoint(ctx,'traveler-cast');
  await page.waitForFunction(()=>Scene.debug().adventurers.roster.people[7].combat?.seq>=2);
  const after=await page.evaluate(()=>{
    const view=Scene.debug().adventurers,foe=view.roster.people[175];
    return {gold:__bw.S.gold,damage:Adventurers.describe(foe).hp-foe.hp,
      selected:[7,175].some(id=>__bw.HOST.combatSelected(view.actors.get(id))),
      open:!!__bw.F};
  });
  assert.ok(after.damage>0,'The observed spell must land on its intended victim');
  assert.equal(after.gold,initial.gold);
  assert.equal(after.selected,false);
  assert.equal(after.open,false);
  await scene(page);
}

module.exports=[
  {name:'criminal-traveler-duel',run:observeTravelers,localOnly:true,timeout:120000},
  {name:'criminal-snooping',run:criminalSnooping,localOnly:true,timeout:120000},
  {name:'criminal-bounty-board',run:bountyBoard,localOnly:true,timeout:120000},
  {name:'criminal-bilge-sanctuary',run:bilgeSanctuary,localOnly:true,timeout:150000},
  {name:'criminal-warrant-settlement',run:bountySettlement,localOnly:true,timeout:150000},
  {name:'criminal-protected-service',run:protectedService,localOnly:true,timeout:120000},
  {name:'criminal-murder-floor',run:murderFloor,localOnly:true,timeout:150000},
  {name:'criminal-shakedown-loss',run:shakedownLoss,localOnly:true,timeout:150000}
];
