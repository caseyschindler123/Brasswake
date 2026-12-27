'use strict';

const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,scene,checkpoint}=require('./player.cjs');

async function boostAvailability(ctx){
  const {page,url,profile}=ctx;
  const {use,see}=controls(ctx);
  assert.equal(new URL(url).hostname,'localhost');
  if(profile.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const seed=account();
  seed.worlds[0].slots[0].gd=-1;
  await page.addInitScript(({seed,key,origin})=>{
    if(window!==top||location.origin!==origin)return;
    if(localStorage.length)throw Error('Boost requires a fresh synthetic origin.');
    localStorage.setItem(key,JSON.stringify(seed));
  },{seed,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await scene(page);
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
  assert.ok(ready,'The selected ordinary rat must be free before testing Boost.');
  const boost=page.locator('#combat-bar .combat-sql-control');
  const state=()=>page.evaluate(()=>{
    const {A,S,Combat,F}=__bw, sequence=Combat.snapshot().sequence;
    return {attempts:SqlMastery.summary(A.worlds[A.world],1).attempts, armed:sequence.armed,
      auto:sequence.autoBoost, repeating:sequence.repeating, pips:sequence.pips, bonus:sequence.bonusPercent, combatDecisions:S.combatDecisions||null,
      prompt:F?.st==='prompt'};
  });
  const before=await state();
  assert.equal(before.attempts,0);
  await use(boost);
  await see('#combat-bar .boost-availability',/5 more correct first answers without Assist/);
  assert.deepEqual(await state(),before,'Checking Boost availability cannot draw a query or spend an attack.');
  await checkpoint(ctx,'boost-fresh-circle');

  // Establish only the prior learning prerequisite. The target, tap, question,
  // grading and attack run through the live controls.
  await page.evaluate(()=>{
    const {A}=__bw, world=A.worlds[A.world];
    Learning.introduce(world.learning ||= Learning.fresh(),Learning.CONCEPTS.map(concept=>concept.id));
    world.sqlMastery=SqlMastery.fresh();
    Object.assign(world.sqlMastery.circles[1],{attempts:5,recent:[1,1,1,1,1]});
    __bw.render();
  });
  await use(boost);
  await see('#combat-bar .boost-pause',/Auto Boost off/);
  assert.equal(await page.locator('#combat-bar .boost-availability:visible').count(),0);
  const attack=page.locator('#combat-bar [data-id="basic.swords"][data-sql-bonus="5"]');
  await attack.waitFor();
  await checkpoint(ctx,'boost-choose-attack');
  const ordinary=page.locator('#combat-bar [data-id="basic.swords"]');
  await use(attack);
  const toggled=await state();
  assert.equal(toggled.auto,true);
  assert.equal(toggled.prompt,false);
  assert.equal(toggled.repeating,false);
  assert.equal(toggled.pips,0);
  assert.equal(toggled.armed,false);
  assert.equal(toggled.attempts,5,'Toggling preserves the five seeded attempts.');
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).worlds.map(w=>w.slots.map(c=>c?.autoBoost===true)),key);
  const prefs=await saved();
  assert.equal(prefs[0][0],true);
  assert.equal(prefs.flat().filter(Boolean).length,1,'Only the current character opted in.');
  assert.match(await ordinary.getAttribute('aria-label'),/Auto Boost on/);
  await use(ordinary);
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  await checkpoint(ctx,'boost-open-query');
  const prepared=await page.evaluate(()=>{
    const {F}=__bw;
    return {sql:F.task.sql,required:F.decision.required,boosted:F.boostedBasic,foe:F.ent.id};
  });
  assert.equal(prepared.boosted,!prepared.required,'Auto Boost must not replace a required question.');
  assert.equal(await page.evaluate(()=>__bw.Combat.snapshot().target.id),prepared.foe);
  await editor.fill(prepared.sql);
  await use(page.getByRole('button',{name:'Run',exact:true}));
  await page.waitForFunction(()=>__bw.Combat.snapshot().sequence.bonusPercent===5);
  const after=await state();
  assert.equal(after.armed,false);
  assert.equal(after.prompt,false);
  assert.ok(after.pips>=3&&after.pips<=5,'The earned five-attack sequence is active.');
  assert.equal(after.attempts,6,'The real answer counts once toward mastery.');
  await use(ordinary);
  const stopped=await state();
  assert.equal(stopped.repeating,false);
  assert.ok(stopped.pips>0 && stopped.pips<=4,'The opening commitment uses one of five.');
  await use(boost);
  await see('#combat-bar .boost-pause',/Auto Boost on/);
  await use(ordinary);
  assert.deepEqual(await state(),{...stopped,auto:false},'Switching off leaves earned pips and the repeat setting intact.');
  assert.equal((await saved())[0][0],false);
  assert.equal(await ordinary.locator('.attack-pips.gold .filled').count(),stopped.pips);
  await checkpoint(ctx,'boost-preserved');

  // Re-enable during recovery. There is no race to tap Boost at the next roll.
  await use(boost);
  await use(ordinary);
  assert.deepEqual(await state(),{...stopped,auto:true});
  await page.waitForFunction(()=>__bw.Combat.snapshot().actions[0].ready);
  await use(ordinary);
  await page.waitForFunction(()=>__bw.F?.st==='prompt');
  assert.equal((await state()).pips,0,'Only a fresh sequence can request SQL.');
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  const assist=page.locator('[data-menu-action="combat.assist"]:visible');
  const help=page.getByRole('region',{name:'SQL Assist'});
  for(const [tier,cost] of [[1,15],[2,30],[3,45]]){
    await use(assist);
    await help.waitFor();
    const message=await help.innerText();
    assert.ok(message.includes('−'+cost+'% XP'),message);
    assert.doesNotMatch(message,/% damage/);
    if(tier===3)assert.match(message,/1 attack/);
    await checkpoint(ctx,'boost-assist-'+tier);
    await use(help.getByRole('button',{name:tier===3?'Reveal answer':'Use Assist'}));
    await page.waitForFunction(t=>__bw.F?.assistTier===t,tier);
  }
  assert.equal(await editor.inputValue(),await page.evaluate(()=>__bw.F.task.sql));
  await use(page.getByRole('button',{name:'Run',exact:true}));
  await page.waitForFunction(()=>__bw.F?.st!=='prompt');
  const shown=await state();
  assert.equal(shown.pips,0);
  assert.equal(shown.repeating,false);
  assert.equal(shown.attempts,after.attempts,'A reveal cannot count toward mastery.');
}

module.exports={name:'boost-availability',run:boostAvailability,localOnly:true,timeout:120000};
