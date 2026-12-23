const {expect}=require('@playwright/test');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');
const {screenshot}=require('./flow');
const {walk}=require('./dungeon-helper');
const {drivePath}=require('./movement');
const {speech,speechPanel,speechName,speechText,registeredSpeech,visit,beginnerFight,earnedDojoReadiness,advanceToPassage}=require('./first-day-helper');

const acknowledge='#say [data-a=firstdayadvance]';

async function talkToTamsin(page,stats){
  if(!await speechPanel(page).isVisible())await visit(page,'guide',stats);
  await expect(speechName(page)).toContainText('Tamsin');
}

async function expectGulls(page,count){
  const state=await page.evaluate(()=>{
    const actor=__bw.S;
    const objectives=FirstDay.trackedObjectives(actor,{isMain:true});
    const task=objectives.tasks.find(entry=>entry.progress?.total===3);
    return {gulls:actor.firstDay.gulls,progress:task?.progress,action:task?.action};
  });
  expect(state.gulls).toBe(count);
  expect(state.progress).toMatchObject({current:count,total:3,complete:count===3});
  if(count===3)expect(state.action).toMatch(/talk to Tamsin/i);
}

async function followReidToNursery(page,stats,{reidStart,stand}){
  expect(reidStart,'Reid begins away from the teaching beds').not.toEqual(stand);
  const reidFeet=()=>page.evaluate(()=>{
    const reid=Scene.find(e=>e.lessonRole==='reid');
    return [reid.fx,reid.fy];
  });
  await expect.poll(reidFeet,{message:'Reid starts leading toward the teaching beds'}).not.toEqual(reidStart);
  await walk(page,stand,stats,true);
  const player=await page.evaluate(()=>Scene.pos());
  expect(Math.abs(player[0]-stand[0])+Math.abs(player[1]-stand[1]),'Player walks beside the teaching beds').toBe(1);
  await expect.poll(reidFeet,{message:'Reid reaches his place beside the teaching beds'}).toEqual(stand);
}

async function openTeachingBeds(page,info,stats){
  const nursery=await page.evaluate(()=>{
    const {world,movementTile,movementClear}=Scene.debug();
    const e=Scene.find(e=>e.kind==='farmnursery'&&e.r===1&&e.teachingGarden);
    if(!e)throw Error('Missing Tallyport teaching nursery');
    const stand=[e.x,e.y],street=[e.x,e.y-1];
    if([street,stand].some(([x,y])=>world.t[y*world.w+x]===4||movementTile(x,y))||
      !movementClear(...street,...stand)||!movementClear(...stand,...street))
      throw Error('No clear Quay Street approach to the teaching nursery');
    return {street,stand,name:e.name};
  });
  await walk(page,nursery.street,stats,false);
  const step=async at=>{
    await drivePath(page,[at],false);
    await expect.poll(()=>page.evaluate(()=>Scene.pos())).toEqual(at);
    stats.steps++;
  };
  const teaching=page.getByRole('heading',{name:'Teaching bed care sheet',exact:true});
  const say=speechPanel(page);
  const services=registeredPage(page,'services.town');
  const visitNursery=services.getByRole('button',{name:'Visit nursery',exact:true});
  const contact=page.locator('#world-contact').and(page.getByRole('button',{name:nursery.name,exact:true}));
  const activate=button=>info.project.use.hasTouch?button.tap():button.click();
  for(let attempt=0;attempt<2;attempt++){
    // Stand at the nursery so a passerby has to reach the same tile to compete
    // for the contextual control. Let native locator actionability resolve it.
    await step(nursery.stand);
    await activate(contact);
    await expect(teaching.or(say)).toBeVisible();
    if(await teaching.isVisible())return;
    if(await visitNursery.isVisible()){
      await expect(services.getByRole('heading',{name:nursery.name,exact:true})).toBeVisible();
      await activate(visitNursery);
      await expect(teaching).toBeVisible();
      return;
    }
    if(attempt)break;
    // The first contact can still bring up the active guide's activity reminder.
    await expect(speechName(page)).toHaveText('Tamsin');
    await expect(speechText(page)).toHaveText('“Pick something you’d like to try with Reid. Come and tell me how it went.”');
    await speech(page);
    await expect(say).toBeHidden();
    await step(nursery.street);
  }
  await expect(teaching).toBeVisible();
}

async function finishNewGuidedDay(page,info,stats,study){
  await expect(page.locator('#enc')).toContainText('Hesper Coyle');
  await expect(page.locator('#enc')).toContainText(/first bout.*open/i);
  await expect(page.locator('#enc')).toContainText('Tamsin is waiting outside.');
  await page.locator('[data-a=qleave]').last().click();
  const speaker=speechName(page);
  await expect(page.locator('#enc')).toBeHidden();
  const hearDirections=async()=>{
    await expect(speaker).toContainText('Tamsin');
    const action=await page.evaluate(()=>__bw.Combat.snapshot().actions[0].name);
    expect(['Attack','Spark']).toContain(action);
    const direction='Tap a gull to select it, then tap '+action+'.';
    await advanceToPassage(page,direction);
    const route=await page.evaluate(()=>Scene.inHall())?'Leave the dojo and follow the arrow to the waterfront.':'Follow the arrow to the waterfront.';
    await expect(speechText(page)).toContainText(route+' '+direction);
    await expect(speechText(page)).toContainText(direction);
    await speech(page,acknowledge);
  };
  if(await speaker.isVisible()){
    if((await speaker.textContent()).includes('Tamsin'))await hearDirections();
    else await speech(page);
  }
  if(study)await earnedDojoReadiness(page,info,stats);
  await visit(page,'hallexit',stats);
  if(!await page.evaluate(()=>__bw.S.firstDay.directions)){
    await talkToTamsin(page,stats);
    await hearDirections();
  }
  await expect.poll(()=>page.evaluate(()=>__bw.S.firstDay.directions)).toBe(true);
  await huntQuayGulls(page,info,stats);
  const oldWeapon=await page.evaluate(()=>__bw.S.firstDay.oldWeapon);
  expect(oldWeapon).toBeTruthy();
  expect(await page.evaluate(()=>__bw.S.gk)).toBeFalsy();
  await talkToTamsin(page,stats);
  await speech(page,acknowledge);
  const gift=await page.evaluate(()=>__bw.S.gk);
  expect(gift).toBeTruthy();
  expect(gift).not.toBe(oldWeapon);
  await expect(page.getByRole('button',{name:'Open my bag'})).toBeVisible();
  await speech(page,acknowledge);
  const coach=page.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  const bag=registeredPage(page,'bag.items');
  const gear=bag.getByRole('region',{name:'Gear',exact:true});
  const giftRow=registeredAction(gear,'bag.inspect',JSON.stringify(['items','gear',gift]));
  await giftRow.click();
  await registeredPage(page,'bag.item').getByRole('button',{name:'Equip',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.eq.weapon)).toBe(gift);
  await talkToTamsin(page,stats);
  await expect(speechPanel(page)).toContainText(/sell|stallkeeper/i);
  await speech(page,acknowledge);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  const settings=registeredPage(page,'settings');
  await expect(settings).toContainText('New arrival');
  await closeRegisteredPage(settings);
  await page.locator('#nav [data-t=bag]').click();
  if(await coach.isVisible())await coach.click();
  const giftName=await page.evaluate(id=>__bw.S.inv.find(item=>item.id===id)?.name,gift);
  expect(giftName).toBeTruthy();
  const worn=bag.getByRole('region',{name:'Worn gear',exact:true});
  const weapon=worn.getByRole('button',{name:'Weapon: '+giftName+', equipped',exact:true});
  await expect(weapon).toBeVisible();
  await expect(weapon).toHaveAttribute('data-gear-slot','weapon');
  await expect(weapon).toHaveAttribute('data-id',gift);
  await screenshot(page,info,'equipped-weapon-after-three-gulls');
  await closeRegisteredPage(bag);

  await visit(page,'stallkeep',stats,{r:1});
  const shop=registeredPage(page,'shop.stallkeeper');
  await selectRegisteredSection(shop,'sell','section');
  await expect(registeredAction(shop,'toggle',gift)).toHaveCount(0);
  await expect(page.locator('#coach')).toBeHidden();
  const sell=registeredAction(shop,'toggle',oldWeapon);
  const oldWeaponName=await sell.locator('.menu-ui-row-label').innerText();
  await sell.click();
  await expect(sell).toHaveAttribute('aria-pressed','true');
  await registeredAction(shop,'review-sale').click();
  const saleReview=registeredPage(page,'market.sale-review');
  const confirmSale=registeredAction(saleReview,'confirm-sale');
  await expect(confirmSale).toBeEnabled();
  const proceeds=saleReview.locator('.menu-ui-dock-amount');
  await expect(proceeds).toHaveAttribute('aria-label', /^\+[\d,]+ gold$/);
  const gold=(await proceeds.getAttribute('aria-label')).replace(/[+,]/g,'');
  await confirmSale.click();
  await expect(saleReview).toBeHidden();
  await expect(shop).toBeVisible();
  await expect(shop.getByRole('status')).toHaveText('Sold '+oldWeaponName+' for '+gold+'.');
  await closeRegisteredPage(shop);
  await expect.poll(()=>page.evaluate(()=>__bw.S.firstDay.stage)).toBe('introduction');
  expect(await page.evaluate(({oldWeapon,gift})=>({
    oldWeaponHeld:__bw.S.inv.some(it=>it.id===oldWeapon),
    giftHeld:__bw.S.inv.some(it=>it.id===gift),equipped:__bw.S.eq.weapon,
  }),{oldWeapon,gift})).toEqual({oldWeaponHeld:false,giftHeld:true,equipped:gift});
  await talkToTamsin(page,stats);
  await advanceToPassage(page,'Reid');
  await speech(page,acknowledge);

  await visit(page,'reidactor',stats,{lessonRole:'reid'});
  await expect(speechName(page)).toContainText('Reid');
  const nurseryRoute=await page.evaluate(()=>{
    const reid=Scene.find(e=>e.lessonRole==='reid');
    return {reidStart:[reid.fx,reid.fy],stand:TallyportPlan.nursery.stand};
  });
  await speech(page,'#say [data-a=reidlesson][data-id=water]');
  await advanceToPassage(page,'Follow me into the garden');
  await expect(speechText(page)).toContainText('Visit nursery. Pick the row marked Water due.');
  await registeredSpeech(page).getByRole('button',{name:'Follow Reid',exact:true}).click();
  await expect(speechPanel(page)).toBeHidden();
  await followReidToNursery(page,stats,nurseryRoute);
  await openTeachingBeds(page,info,stats);
  const teachingBeds=registeredPage(page,'field.teaching');
  const rowTwo=registeredAction(teachingBeds,'farm-command','2');
  await expect(rowTwo).toHaveAccessibleName('Row 2 · Oats · Water due');
  await rowTwo.click();
  await expect(page.locator('#enc #sql')).toBeVisible();
  const watering = page.locator('#enc .sql-workbench');
  const runWater = watering.locator('.combat-query-field [data-fn=run]');
  await expect(watering.getByRole('button',{name:'Assist',exact:true})).toBeVisible();
  await expect(runWater).toBeInViewport({ratio:1});
  await watering.locator('textarea').fill(await page.evaluate(()=>__bw.Q.task.sql));
  if(info.project.use.hasTouch)await runWater.tap();
  else await runWater.click();
  const wateringResult=page.getByRole('region',{name:'SQL work',exact:true}).locator('#enc');
  await expect(wateringResult).toContainText('Row 2 watered');
  await wateringResult.getByRole('button',{name:'Continue',exact:true}).click();
  expect(await page.evaluate(()=>ReidLessons.completed(__bw.S,'water'))).toBe(true);
  await expect(page.locator('#enc')).toBeHidden();
  await expect(rowTwo).toHaveAccessibleName('Row 2 · Oats · Damp after watering · Watered');
  await expect(rowTwo).toBeDisabled();
  await closeRegisteredPage(teachingBeds);
  await talkToTamsin(page,stats);
  await advanceToPassage(page,'Bilge Vaults');
  await advanceToPassage(page,'Drowned Knight');
  await advanceToPassage(page,'Admiral of the Wrecks');
  await advanceToPassage(page,'more practice');
  await screenshot(page,info,'tamsin-after-reid-activity');
  await speech(page,acknowledge+'[data-step=trackvault]');
  await speech(page);
  await expect(page.locator('#tracked-task')).toContainText('Enter the Bilge Vaults on Floor 1');
  await expect.poll(()=>page.evaluate(()=>({tut:__bw.S.tut,stage:__bw.S.firstDay.stage,guide:!!Scene.guideEnt()}))).toEqual({tut:3,stage:'done',guide:false});
}

async function huntQuayGulls(page,info,stats){
  await expectGulls(page,0);
  const shore=await page.evaluate(()=>{
    const {world:m,movementClear}=Scene.debug();
    return m.ents.filter(e=>e.terr?.starterGulls && FirstDay.gull(e)).map(e=>{
      const [x,y]=e.home;
      const direction=[[0,1],[0,-1],[1,0],[-1,0]].find(([dx,dy])=>{
        const nx=x+dx,ny=y+dy,cell=ny*m.w+nx;
        return m.forageReach[cell] && !m.solid[cell] && m.t[cell]!==4 &&
          movementClear(x,y,nx,ny) && movementClear(nx,ny,x,y);
      });
      const approach=direction ? [x+direction[0],y+direction[1]] : null;
      return {life:e.lifeKey,generation:e.lifeGeneration,home:e.home,approach,reachable:!!m.forageReach[y*m.w+x] && !!approach};
    });
  });
  expect(shore).toHaveLength(3);
  expect(new Set(shore.map(gull=>gull.life)).size).toBe(3);
  expect(shore.every(gull=>gull.life && gull.reachable), JSON.stringify(shore)).toBe(true);
  stats.onConversation=async()=>{
    if(await page.evaluate(()=>__bw.S.firstDay.approach))return;
    await expect(speechName(page)).toContainText('Tamsin');
    const action=await page.evaluate(()=>__bw.Combat.snapshot().actions[0].name);
    expect(['Attack','Spark']).toContain(action);
    await advanceToPassage(page,'then tap '+action);
    const instructions=speechText(page);
    await expect(instructions).toHaveText('“There’s one! Move closer, tap the gull to select it, then tap '+action+'.”');
    await expect(page.locator('#fight')).toBeHidden();
    await expectGulls(page,0);
    await screenshot(page,info,'harbor-gull-approach');
    await speech(page,acknowledge);
  };
  const originalSolver=stats.solveVisibleFight;
  const shoreLives=new Map(shore.map(({life,generation})=>[life,generation]));
  const defeated=new Set();
  let verifiedGuidedQueries=0, verifiedAutomatic=false;
  const householdSql=f=>f.evaluate(()=>{
    const {A}=__bw, world=A.worlds[A.world];
    return {score:SqlMastery.summary(world,0),learning:world.learning,history:world.learningHistory,commands:world.cmds};
  });
  const fightOnShore=async(f,s,targetId)=>{
    const target=await f.evaluate(id=>{
      const enemy=id ? Scene.find(e=>e.id===id) : __bw.F?.ent||Scene.find(e=>e.id===__bw.Combat.snapshot().target?.id);
      return enemy&&{id:enemy.id,life:enemy.lifeKey,generation:enemy.lifeGeneration,gull:FirstDay.gull(enemy)};
    },targetId||null);
    if(!targetId&&!target?.gull)return originalSolver(f,s);
    expect(target?.gull,'the selected opponent is an eligible Harbor Gull').toBe(true);
    expect(shoreLives.has(target.life),'the selected gull is one of the three original shore lives').toBe(true);
    expect(target.generation,'the original gull has not respawned').toBe(shoreLives.get(target.life));
    expect(defeated.has(target.life),'each original shore life is defeated once').toBe(false);
    if(stats.onConversation)await stats.onConversation();
    expect(await f.evaluate(()=>__bw.S.firstDay.approach)).toBe(true);
    delete stats.onConversation;
    const carried=await f.evaluate(()=>__bw.Combat.snapshot().actions[0].pipCount);
    let before, spentCarry=false;
    await beginnerFight(f,s,{targetId:target.id,preserveDialogue:true,
      beforeQuery:async frame=>{
        if(!await frame.evaluate(()=>!!__bw.F?.guidedGull))return;
        before=await householdSql(frame);
      },
      afterQuery:async frame=>{
        if(!before)return;
        expect(await householdSql(frame)).toEqual(before);
        before=null;
        // Observe the HUD and combat state on one frame. The next automatic
        // strike can finish the gull between separate browser round trips.
        const {sequence,filled,pressed,queries}=await frame.evaluate(()=>({
          sequence:__bw.Combat.snapshot().sequence,
          filled:document.querySelectorAll('#combat-bar .combat-basics .attack-pips .filled').length,
          pressed:Array.from(document.querySelectorAll('#combat-bar [data-id^="basic."]'),b=>b.getAttribute('aria-pressed')),
          queries:__bw.S.stats.q
        }));
        expect(sequence).toMatchObject({pips:4,bonusPercent:0,armed:false,canArm:false});
        await expect(frame.locator('#combat-bar .combat-sql-control')).toBeHidden();
        if(sequence.repeating){
          expect(filled).toBe(4);
          expect(pressed).toEqual(['true']);
          // This wait leaves the Attack control untouched while the weapon recovers.
          await frame.waitForFunction(()=>__bw.Combat.snapshot().sequence.pips<4,{},{timeout:15000});
          expect(await frame.evaluate(()=>__bw.S.stats.q)).toBe(queries);
          verifiedAutomatic=true;
        }
        verifiedGuidedQueries++;
      },
      afterCarriedAttack:(before,after)=>{
        expect(before.target).toBe(target.id);
        expect(after.queries).toBe(before.queries);
        spentCarry=true;
        verifiedAutomatic=true;
      }});
    if(carried>0)expect(spentCarry,'the next selected gull can spend remaining attacks without SQL').toBe(true);
    const receipt=await f.evaluate(life=>__bw.S.combatLives[life],target.life);
    expect(receipt).toMatchObject({generation:target.generation,guidedGull:true});
    defeated.add(target.life);
    await expectGulls(f,defeated.size);
  };
  // Walking to a gull can force a real fight with a different gull blocking the route.
  // Check credit after either victory before continuing to the next opponent.
  stats.solveVisibleFight=fightOnShore;
  try {
    while(defeated.size<shoreLives.size){
      const lifeKey=await page.evaluate(()=>{
        const hunt=FirstDay.trackedObjectives(__bw.S,{isMain:true}).tasks.find(t=>t.stepId==='hunt');
        const at=Scene.taskDestination(hunt.target,true);
        return Scene.find(e=>FirstDay.gull(e)&&e.fx===at[0]&&e.fy===at[1])?.lifeKey;
      });
      expect(shoreLives.has(lifeKey),'the live objective points to a quay gull').toBe(true);
      const id=await visit(page,'mon',stats,{r:1,species:'b102',lifeKey});
      await fightOnShore(page,stats,id);
    }
  } finally {
    stats.solveVisibleFight=originalSolver;
    delete stats.onConversation;
  }
  expect(verifiedGuidedQueries).toBeGreaterThan(0);
  expect(verifiedAutomatic,'an earned attack committed without opening another query').toBe(true);
}

module.exports={finishNewGuidedDay,huntQuayGulls};
