const {test,expect}=require('@playwright/test');
const {chooseCreationAppearance,sessionAction,sessionPage}=require('./session-ui');
const {nameAboard,waitForCharacterEntry,walkAshore}=require('./intro-helper');
const {observeErrors,screenshot,waitForWorldRequests}=require('./flow');
const {openRequiredBasic,submitCombatQuery}=require('./dungeon-helper');
const {closeRegisteredPage,registeredPage}=require('./menu-helpers');
const {speech,speechPanel}=require('./first-day-helper');

test('shared field · a pre-lesson hostile pursues when the player closes Settings',async({page},info)=>{
  test.setTimeout(105000);
  const errors=observeErrors(page);
  const settleWorld=waitForWorldRequests(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Field Reader','warrior');
  await sessionAction(page,'begin').click();
  await nameAboard(page,'Field Reader');
  await page.evaluate(()=>{
    const position=[Prologue.gangplank[0]-1,Prologue.gangplank[1]];
    const s=__bw.S;
    // Prepare the real gangplank checkpoint without taking the skip that
    // completes the shore lesson and tutorial for a returning player.
    s.prologue={...s.prologue,phase:'arrival',pos:position,steps:3,tools:['map','bag','hero','ledger']};
    s.seen['intro.cargo']=1;
    Scene.warp(...position);
    if(!__bw.save())throw Error('Could not save the prepared arrival checkpoint');
  });
  await settleWorld();
  // This explicit reload can cancel optional artwork requested by the old document.
  // Keep request errors before and after reload and any other error during reload.
  const beforeReload=errors.length;
  await page.reload();
  const navigationErrors=errors.splice(beforeReload);
  errors.push(...navigationErrors.filter(error=>!/^http:\/\/localhost:\d+\/art\/.+: (?:net::ERR_ABORTED|Cancelled)$/.test(error)));
  await sessionAction(page,'play').first().click();
  await waitForCharacterEntry(page);
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','arrival');
  await settleWorld();
  await walkAshore(page,info);
  await waitForCharacterEntry(page);
  await settleWorld();

  if(await speechPanel(page).isVisible())await speech(page);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  const panel=sessionPage(page,'settings');
  const settings=panel.getByRole('heading',{name:'Settings',exact:true});
  await expect(settings).toBeVisible();
  const stage=await page.evaluate(()=>{
    const {map,movementClear}=Scene.debug();
    const open=(x,y)=>x>1&&y>1&&x<map.w-1&&y<map.h-1&&
      map.reg[y*map.w+x]===1&&map.seen[y*map.w+x]&&!map.solid[y*map.w+x]&&
      map.t[y*map.w+x]!==4&&!map.occ.has(y*map.w+x)&&!Geography.inTown(x,y);
    const directions=[[1,0],[-1,0],[0,1],[0,-1]];
    const entities=Scene.ents();
    const pursuer=other=>['mon','rival','boss','guard','keeper'].includes(other.kind)&&
      (other.agg||other.chase>0)&&!other.dead&&!other.hidden&&other.dying==null;
    for(const e of entities){
      if(e.kind!=='mon'||!e.agg||!e.wander||e.r!==1||e.dead||e.hidden||e.inst?.elite||
         e.npcHunter||Geography.inTown(e.x,e.y))continue;
      for(const [dx,dy] of directions){
        // Open cells can still be separated by a measured wall or footprint edge.
        const clear=[1,2,3,4].every(n=>{
          const x=e.x+dx*n,y=e.y+dy*n;
          return open(x,y)&&movementClear(x-dx,y-dy,x,y);
        });
        if(!clear)continue;
        const at=[e.x+dx*4,e.y+dy*4];
        // Use one naturally hostile creature. Another pursuer can take the
        // contact tile first and physically block the one this test tracks.
        if(entities.some(other=>other!==e&&pursuer(other)&&
          Math.hypot(other.fx-at[0],other.fy-at[1])<8))continue;
        Scene.warp(...at);
        if(Scene.pos().join()!==at.join()||!Scene.sight(e))continue;
        // Hold the prepared creature's idle wait. Its aggression, sight,
        // navigation, encounter and movement remain those of the real world.
        e.goal=null;e.tx=e.ty=null;e.fx=e.x;e.fy=e.y;e.t=30;
        window.sharedFieldHostile=e;
        return {at,tut:__bw.S.tut,guide:__bw.S.gd,learned:!!__bw.S.met['1.0'],
          reach:InteractionRules.reach,enemy:[e.fx,e.fy]};
      }
    }
    throw Error('No isolated hostile has a clear four-tile countryside approach');
  });
  expect(stage.tut).toBe(0);
  expect(stage.learned).toBe(false);
  expect(stage.guide).toBeGreaterThanOrEqual(0);
  const pursuit=()=>page.evaluate(()=>{
    const e=window.sharedFieldHostile;
    return {feet:[e.fx,e.fy],hunting:!!e.hunt,encounter:!!__bw.F,tut:__bw.S.tut};
  });
  // Observe several live browser frames while the settings mode owns input.
  await page.evaluate(()=>new Promise(resolve=>{let n=12;const frame=()=>--n?requestAnimationFrame(frame):resolve();requestAnimationFrame(frame);}));
  expect(await pursuit()).toEqual({feet:stage.enemy,hunting:false,encounter:false,tut:0});
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await expect(settings).toBeHidden();
  await expect.poll(async()=>{
    const state=await pursuit();
    return state.tut===0&&Math.hypot(state.feet[0]-stage.enemy[0],state.feet[1]-stage.enemy[1])>.25;
  },{timeout:10000,message:'The eligible hostile approaches the player before SQL lessons'}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>{
    const e=window.sharedFieldHostile;
    const distance=Scene.debug().interactionDistance(e);
    return __bw.S.tut===0&&__bw.Combat.selected(e)?distance:Infinity;
  }),{timeout:10000,message:'The same pre-lesson hostile reaches contact and starts the encounter'})
    .toBeLessThanOrEqual(stage.reach);
  await screenshot(page,info,'shared-field-pre-lesson-pursuit');
  expect(errors).toEqual([]);
});

test('shared field · a tapped creature keeps its label and kill XP remains drawn past one second',async({page},info)=>{
  test.setTimeout(100000);
  const errors=observeErrors(page);
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError,null,{timeout:45000});
  expect(await page.evaluate(()=>document.documentElement.dataset.devError)).toBeUndefined();
  const fixture=await page.evaluate(()=>{
    const s=__bw.S;
    Sound.setMu(false);
    Dev.skills({swords:55});
    Dev.attributes({str:60,dex:45,int:25});
    Dev.resources({hp:Progression.maxHp(s),stamina:Progression.maxStamina(s)});
    Dev.grant({weapon:'swords',tier:1,rarity:'common'});
    for(const item of s.inv)delete item.stats?.learn;
    s.boost=s.ecologyStudyUntil=s.rest=0;
    const {world}=Scene.debug();
    const free=(x,y)=>{
      const i=y*world.w+x;
      return world.seen[i]&&!world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4&&!Geography.inTown(x,y);
    };
    const available=world.ents.filter(e=>e.kind==='mon'&&e.r===1&&e.inst?.tpl==='b101'&&
      !e.inst.elite&&!e.tutorial&&!e.dead&&!e.hidden&&!Geography.inTown(e.x,e.y));
    const target=available.map(e=>({e,at:[[e.x+1,e.y],[e.x-1,e.y],[e.x,e.y+1],[e.x,e.y-1]]
      .find(([x,y])=>free(x,y))})).find(row=>row.at);
    if(!target)throw Error('No eligible ordinary rat with a reachable tile');
    for(const e of world.ents)if(e.kind==='mon')e.wander=e.agg=0;
    const {e,at}=target;
    Dev.teleport({region:1,x:at[0],y:at[1]});
    e.id||='shared-field-rat';
    const combat=__bw.Combat.enemy(e);
    combat.hp=1;
    return {id:e.id,xp:CharacterLevels.view(s).xp,kills:s.stats.kills};
  });
  const plate=page.locator(`.creature-plate[data-creature-id="${fixture.id}"]`);
  await expect(plate).toBeVisible();
  const sameNode=await plate.elementHandle();
  await plate.click();
  await expect(plate).toHaveAttribute('aria-pressed','true');
  const stable=await plate.evaluate(async(node,original)=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return node===original&&node.isConnected&&node.getAttribute('aria-pressed')==='true';
  },sameNode);
  await sameNode.dispose();
  expect(stable).toBe(true);
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.swords"]'));
  const query=registeredPage(page,'combat').getByRole('textbox',{name:'SQL query',exact:true});
  await expect(query).toBeVisible();
  const expected=await page.evaluate(()=>{
    const {F}=__bw;
    const points=AdvancementRewards.killXP(F.opponent?.diff??F.diff);
    const draw=CanvasRenderingContext2D.prototype.fillText;
    const random=Math.random;
    const proof=window.sharedFieldXP={points,draw,random,frames:[],start:performance.now()};
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if(text===`+${points} XP`&&this.globalAlpha>0){
        const fx=Scene.debug().effects.floats.find(f=>f.xp===points&&f.born>=proof.start);
        if(fx)proof.frames.push(performance.now()-fx.born);
      }
      return draw.call(this,text,...args);
    };
    Math.random=()=>.01;
    return {points,sql:F.task.sql};
  });
  try {
    expect(expected.points).toBeGreaterThan(0);
    await submitCombatQuery(page,expected.sql);
    await expect.poll(()=>page.evaluate(()=>{
      const s=__bw.S;
      return {xp:CharacterLevels.view(s).xp,kills:s.stats.kills};
    })).toEqual({xp:fixture.xp+expected.points,kills:fixture.kills+1});
    // The victory opens the loot menu. Return to the world without taking anything.
    const loot=registeredPage(page,'loot');
    await expect(loot).toBeVisible();
    await closeRegisteredPage(loot);
    await page.waitForFunction(()=>window.sharedFieldXP.frames.some(age=>age>=1200&&age<2000),null,{timeout:5500});
    await screenshot(page,info,'shared-field-kill-xp');
    await page.waitForFunction(()=>{
      const proof=window.sharedFieldXP;
      return proof.frames.length&&!Scene.debug().effects.floats.some(f=>f.xp===proof.points&&f.born>=proof.start);
    },null,{timeout:5500});
    expect(await page.evaluate(()=>{
      const account=ProgressionSnapshots.accountFrom(JSON.parse(localStorage.getItem(ProgressionSnapshots.DEVICE_KEY)));
      const slot=account?.worlds[__bw.A.world]?.slots.find(s=>s?.uid===__bw.S.uid);
      return {live:CharacterLevels.view(__bw.S).xp,saved:slot?.progression?.xp};
    })).toEqual({live:fixture.xp+expected.points,saved:fixture.xp+expected.points});
  } finally {
    await page.evaluate(()=>{
      const proof=window.sharedFieldXP;
      CanvasRenderingContext2D.prototype.fillText=proof.draw;
      Math.random=proof.random;
      delete window.sharedFieldXP;
    });
  }
  expect(errors).toEqual([]);
});
