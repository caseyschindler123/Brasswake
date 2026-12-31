'use strict';

const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,scene,checkpoint}=require('./player.cjs');

async function openBattle(ctx,prepare){
  const {page,url,profile}=ctx;
  const {use}=controls(ctx);
  assert.equal(new URL(url).hostname,'localhost');
  if(profile.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const seed=account();
  seed.worlds[0].slots[0].gd=-1;
  prepare?.(seed.worlds[0].slots[0]);
  await page.addInitScript(({seed,key,origin})=>{
    if(window!==top||location.origin!==origin)return;
    if(localStorage.length)throw Error('Combat requires a fresh synthetic origin.');
    localStorage.setItem(key,JSON.stringify(seed));
  },{seed,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await scene(page);
}

async function boostAvailability(ctx){
  const {page,profile}=ctx;
  const {use,see}=controls(ctx);
  await openBattle(ctx);
  const selected=await page.evaluate(()=>{
    const {S,makeItem,Combat}=__bw;
    const sword=makeItem('common',1,'weapon','swords',{source:'starter'});
    S.inv.push(sword);
    S.eq.weapon=sword.id;
    const {world}=Scene.debug();
    for(const enemy of world.ents){
      if(enemy.kind!=='mon'||enemy.inst?.tpl!=='b101'||enemy.inst.elite||enemy.npcHunter||enemy.dead||enemy.dying!=null)continue;
      // A fixture or adventurer under a plate owns that pointer hit. A
      // roaming hunter can also claim an otherwise idle spawn as we enter.
      // Start this single-target exercise in open terrain, away from both.
      if(!enemy.lifeKey||enemy.busy||enemy.tx!=null||enemy.engaged||enemy.returning||
          world.ents.some(e=>e!==enemy&&!e.dead&&
            Math.hypot(e.x-enemy.x,e.y-enemy.y)<(e.kind==='adventurer'?18:3)))continue;
      const adjacent=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[enemy.x+dx,enemy.y+dy]).find(([x,y])=>{
        const index=y*world.w+x;
        return world.seen[index]&&!world.solid[index]&&!world.occ.has(index)&&world.t[index]!==4;
      });
      if(!adjacent)continue;
      Scene.hop(...adjacent);
      const facts=Scene.combatFacts(enemy);
      if(!facts?.melee||!facts.lineOfFire)continue;
      // Travellers can spawn after the hop and claim this rat during the
      // arrival banner. Reserve it only until the real plate selects it.
      enemy.busy=1;
      enemy.wander=enemy.agg=0;
      enemy.tx=enemy.ty=null;
      Object.assign(Combat.enemy(enemy),{hp:600,max:600,cooldown:120});
      return {life:enemy.lifeKey,id:enemy.id};
    }
    throw Error('No visible ordinary Wharf Rat with a clear adjacent tile.');
  });
  assert.ok(selected.life&&selected.id);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const label=page.locator('button.creature-plate[data-creature-id="'+selected.id+'"]');
  await label.waitFor();
  assert.match(await label.getAttribute('aria-label'),/Wharf Rat/);
  await use(label);
  await see('#combat-target',/Wharf Rat/);
  assert.equal(await page.evaluate(()=>__bw.Combat.snapshot().target.id),selected.id);
  const ready=await page.evaluate(({id,life})=>{
    const rat=Scene.debug().world.ents.find(e=>e.id===id&&e.lifeKey===life);
    if(!rat||rat.npcHunter||rat.dead||!rat.busy)return false;
    rat.busy=0;
    return !rat.busy&&__bw.Combat.snapshot().target.id===id;
  },selected);
  assert.ok(ready,'The selected ordinary rat must be free before testing Attack.');
  const attack=page.locator('#combat-bar [data-id="basic.swords"]');
  const next=page.locator('#combat-target .next-sql');
  assert.equal(await page.locator('#combat-bar :is([data-a="combatsql"],.attack-pips,[data-sql-bonus])').count(),0);
  assert.equal(await attack.getAttribute('aria-pressed'),'false');
  assert.equal(await next.textContent(),'Next SQL: 0');
  assert.equal(await page.locator('#combat-target [role=meter]').getAttribute('aria-valuenow'),'600');
  const state=()=>page.evaluate(()=>{
    const {S,Combat,F}=__bw, {target,sequence}=Combat.snapshot();
    const bank=S.offense.banks[target.sqlCircle];
    return {remaining:bank.remaining,repeating:sequence.repeating,prompt:F?.st==='prompt',position:bank.position};
  });
  const saved=()=>page.evaluate(k=>{
    const player=JSON.parse(localStorage.getItem(k)).worlds[0].slots[0];
    return {legacy:'autoBoost' in player,remaining:player.offense.banks[1].remaining};
  },key);
  // Read the same actor and attack row used by the renderer. Keeping the
  // action id across the scene audio wrapper distinguishes two sword moves.
  const technique=()=>page.evaluate(()=>FieldIntent.resolve(Scene.debug().P,{player:true,row:10}).technique);
  await checkpoint(ctx,'attack-selected');
  assert.equal(await technique(),null);
  await page.evaluate(()=>{
    const {A,S}=__bw, world=A.worlds[A.world];
    Learning.introduce(world.learning ||= Learning.fresh(),Learning.CONCEPTS.map(concept=>concept.id));
    S.sk.swords=65;
    const loadout=S.techniques;
    for(const [slot,id] of ['swords.cross-cut','swords.guard-break'].entries()){
      loadout.learned[id]=true;
      loadout.equipped[slot]=id;
      S.quickbar.slots[slot]={kind:'action',id};
    }
    __bw.render();
  });
  await use(attack);
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  await checkpoint(ctx,'attack-open-query');
  const prepared=await page.evaluate(()=>{
    const {F}=__bw;
    return {sql:F.task.sql,required:F.decision.required,foe:F.ent.id};
  });
  assert.equal(prepared.required,true);
  assert.equal(await technique(),null);
  assert.equal(prepared.foe,selected.id);
  assert.equal((await state()).position,1);
  await editor.fill(prepared.sql);
  await use(page.getByRole('button',{name:'Run',exact:true}));
  await page.waitForFunction(()=>__bw.Combat.snapshot().sequence.remaining===4);
  assert.equal(await attack.getAttribute('aria-pressed'),'true');
  await checkpoint(ctx,'attack-pressed');
  assert.equal(await technique(),'basic.swords');
  const collisions=await page.evaluate(()=>{
    const touches=(a,b)=>{
      const x=document.querySelector(a).getBoundingClientRect(),y=document.querySelector(b).getBoundingClientRect();
      return x.width&&y.width&&x.left<y.right&&y.left<x.right&&x.top<y.bottom&&y.top<x.bottom;
    };
    return [
      ['#combat-target .next-sql','#combat-sql-feedback'],
      ['#combat-target .next-sql','#toast'],
      ['#combat-target .target-health','#toast'],
      ['#combat-bar .combat-first-cue','#combat-result'],
      ['#combat-bar .combat-first-cue','#nav .nav-destinations']
    ].filter(([a,b])=>touches(a,b));
  });
  assert.deepEqual(collisions,[]);
  await use(attack);
  const stopped=await state();
  assert.equal(stopped.repeating,false);
  assert.equal(stopped.position,1);
  assert.ok(stopped.remaining>0 && stopped.remaining<=4,'Opening costs one of five.');
  assert.equal(await attack.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await saved(),{remaining:stopped.remaining,legacy:false});
  await page.waitForFunction(()=>__bw.Combat.snapshot().loadout[0].ready);
  await use('#combat-bar [data-id="swords.cross-cut"]');
  await page.waitForFunction(()=>__bw.Combat.snapshot().loadout[0].techniqueRemaining>0);
  assert.equal((await state()).remaining,stopped.remaining-1);
  assert.equal((await state()).repeating,false);
  assert.equal(await page.locator('#combat-bar .technique-locked').count(),2);
  await checkpoint(ctx,'shared-cooldown');
  assert.equal(await technique(),'swords.cross-cut');
  await page.waitForFunction(()=>__bw.Combat.snapshot().actions[0].ready);
  assert.equal(await page.locator('#combat-bar [data-id="swords.guard-break"]').getAttribute('aria-disabled'),'true');
  await use(attack);
  await page.waitForFunction(()=>__bw.F?.st==='prompt');
  assert.equal((await state()).remaining,0);
  assert.equal((await state()).position,2);
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  // Start the next attack with a partial answer. Check the real editor,
  // including a comment whose text must never become a clause boundary.
  const projection=(await page.evaluate(()=>__bw.F.task.sql)).match(/^\s*SELECT\s+(.+?)\s+FROM\b/is);
  assert.ok(projection,'Expected a Circle I query with a projection');
  const working='select /* FROM my notes */ '+projection[1];
  await editor.fill(working);
  const assist=page.locator('[data-menu-action="combat.assist"]:visible');
  const help=page.getByRole('region',{name:'SQL Assist'});
  for(const [tier,cost] of [[1,15],[2,30],[3,45]]){
    await use(assist);
    await help.waitFor();
    const message=await help.innerText();
    assert.ok(message.includes('−'+cost+'% XP'),message);
    assert.ok(message.includes('−'+(tier*5)+'% damage'),message);
    if(tier===3)assert.match(message,/1 action/);
    await checkpoint(ctx,'attack-assist-'+tier);
    await use(help.getByRole('button',{name:tier===3?'Reveal answer':'Use Assist'}));
    await page.waitForFunction(t=>__bw.F?.assistTier===t,tier);
    if(tier<3){
      const guided=await editor.inputValue();
      assert.equal(guided.slice(0,working.length),working);
      assert.match(guided.slice(working.length),/^\s+FROM\b/i);
    }
  }
  assert.equal(await editor.inputValue(),await page.evaluate(()=>__bw.F.task.sql));
  await use(page.getByRole('button',{name:'Run',exact:true}));
  await page.waitForFunction(()=>__bw.F?.st!=='prompt');
  const shown=await state();
  assert.equal(shown.remaining,0);
  assert.equal(shown.repeating,false);
  assert.equal(shown.position,2);
  assert.deepEqual(await saved(),{remaining:0,legacy:false});
}

async function castAndRetrieve(ctx){
  const {page,profile}=ctx,{use,see}=controls(ctx);
  await openBattle(ctx,actor=>Object.assign(actor,{
    progression:{...actor.progression,xp:93000},attr:{str:65,dex:65,int:95},
    sk:{swords:65,axes:80,maces:90,fencing:80,magery:100,hiding:35,stealth:35}
  }));
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  const {id,axe}=await page.evaluate(()=>{
    const {S,makeItem,Combat,Techniques}=__bw;
    const staff=makeItem('common',1,'weapon','magery',{source:'starter'});
    const axe=makeItem('common',1,'weapon','axes',{source:'starter'});
    S.inv.push(staff,axe);
    S.eq.weapon=staff.id;S.mana=95;S.stamina=65;
    const ids=['magery.fireball','axes.axe-hurl'];
    for(const id of ids)Techniques.teach(S,Techniques.get(id).source.dojo);
    S.techniques.equipped=[...ids,null,null];
    S.quickbar={v:1,slots:[...ids.map(id=>({kind:'action',id})),null,null,null,null,null,null]};
    const {world}=Scene.debug();
    // Patrols can occupy every naturally straight three-tile lane. Keep the
    // same live, unclaimed rat and stage it on a free nearby line in its own
    // region. The real controller, visibility, collision and plate still apply.
    function lane(e){
      // A second rat can walk onto the vacated square during SQL, flight or
      // recovery. Check the whole approach, including the player's end.
      const reach=24;
      const nearby=world.ents.filter(o=>o!==e&&!o.dead&&
        Math.max(Math.abs(o.x-e.x),Math.abs(o.y-e.y))<=reach+3+18);
      const clear=(u,v)=>!nearby.some(o=>Math.hypot(o.x-u,o.y-v)<
        (o.kind==='adventurer'?18:o.kind==='mon'||o.wander?12:4));
      for(let radius=0;radius<=reach;radius++){
        for(let x=e.x-radius;x<=e.x+radius;x++)for(let y=e.y-radius;y<=e.y+radius;y++){
          if(Math.max(Math.abs(x-e.x),Math.abs(y-e.y))!==radius)continue;
          if(x<4||y<4||x>=world.w-4||y>=world.h-4)continue;
          if(world.reg[y*world.w+x]!==world.reg[e.y*world.w+e.x]||!clear(x,y))continue;
          const line=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[0,1,2,3].map(i=>[x+dx*i,y+dy*i]))
            .find(tiles=>tiles.every(([u,v])=>{
              const k=v*world.w+u;
              return world.seen[k]&&!world.solid[k]&&(!world.occ.has(k)||world.occ.get(k)===e)&&world.t[k]!==4&&clear(u,v);
            }));
          if(line)return line;
        }
      }
    }
    for(const e of world.ents){
      if(e.kind!=='mon'||e.inst?.tpl!=='b101'||e.inst.elite||!e.lifeKey||e.npcHunter||e.dead||
         e.dying!=null||e.busy||e.engaged||e.returning||e.tx!=null)continue;
      const path=lane(e);
      if(!path)continue;
      const [x,y]=path[0],old=e.y*world.w+e.x;
      if(world.occ.get(old)===e)world.occ.delete(old);
      if(e.solid)world.occ.set(y*world.w+x,e);
      Object.assign(e,{x,y,fx:x,fy:y,home:[x,y]});
      Scene.hop(...path[3]);
      if(!Scene.combatFacts(e)?.lineOfFire)throw Error('Staged rat has no clear line of fire.');
      if(!Scene.combatLunge(e))throw Error('Staged rat has no clear approach.');
      // The stationary rat can reserve a step but never completes it. A throw
      // must free that unvisited square for the player's retrieval to finish.
      e.busy=1;e.wander=e.agg=0;
      const state=Combat.enemy(e);
      Object.assign(state,{hp:1500,max:1500,cooldown:120});
      state.profile.speed=0;
      __bw.render();
      return {id:e.id,axe:axe.id};
    }
    throw Error('No unclaimed Wharf Rat with three clear land tiles.');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await use('button.creature-plate[data-creature-id="'+id+'"]');
  await see('#combat-target',/Wharf Rat/);
  assert.equal(await page.evaluate(()=>{
    const rat=__bw.Combat.targetEntity();
    rat.busy=0;
    return Scene.combatFacts(rat).distance;
  }),3);
  await use('#combat-bar [data-id="magery.fireball"]');
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  await editor.fill(await page.evaluate(()=>__bw.F.task.sql));
  // Limit random rolls to the hit band for these two attacks only. The live
  // controller still resolves SQL, flight, defenses, timers and both effects.
  const hitBand=()=>page.evaluate(()=>{
    window.restoreCombatRandom=Math.random;
    Math.random=()=>.1+.7*window.restoreCombatRandom();
  });
  const restore=()=>page.evaluate(()=>{Math.random=window.restoreCombatRandom;delete window.restoreCombatRandom;});
  await hitBand();
  let hp;
  try{
    await use(page.getByRole('button',{name:'Run',exact:true}));
    const windup=await page.waitForFunction(()=>__bw.Combat.snapshot().casting);
    const cast=await windup.jsonValue();
    assert.equal(cast.id,'magery.fireball');
    assert.equal(cast.total,1.35);
    await page.waitForFunction(()=>!__bw.Combat.inFlight());
    hp=await page.evaluate(()=>{
      const {S,Combat,F}=__bw;
      if(F||S.mana>=90||S.offense.banks[1].remaining!==4||Combat.canSwap())throw Error('Fireball settlement');
      return Combat.targetEntity().combat.hp;
    });
    assert.ok(hp<1500);
  }finally{await restore();}
  assert.ok(await page.evaluate(axe=>{
    const {S,Combat}=__bw;
    S.eq.weapon=axe;Combat.swapped();__bw.render();
    return Combat.swapLeft()>0&&S.offense.technique.remaining>0&&!Combat.descriptor('axes.axe-hurl').ready;
  },axe));
  await page.waitForFunction(()=>__bw.Combat.descriptor('axes.axe-hurl').ready);
  await hitBand();
  try{
    await use('#combat-bar [data-id="axes.axe-hurl"]');
    await page.waitForFunction(()=>__bw.S.offense.banks[1].remaining===3&&!__bw.Combat.inFlight());
    const result=await page.evaluate(()=>{
      const {Combat,S}=__bw,e=Combat.targetEntity();
      return {id:e.id,hp:e.combat.hp,melee:Scene.combatFacts(e).melee,weapon:S.eq.weapon,
        copies:S.inv.filter(i=>i.id===S.eq.weapon).length,prompt:!!__bw.F};
    });
    assert.ok(result.hp<hp);
    assert.deepEqual(result,{id,hp:result.hp,melee:true,weapon:axe,copies:1,prompt:false});
  }finally{await restore();}
  await checkpoint(ctx,'axe-retrieved');
}

module.exports=[
  {name:'boost-availability',run:boostAvailability,localOnly:true,timeout:120000},
  {name:'combat-cast-retrieve',run:castAndRetrieve,localOnly:true,timeout:120000}
];
