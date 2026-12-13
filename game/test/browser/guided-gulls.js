const {expect}=require('@playwright/test');
const {screenshot}=require('./flow');
const {walk}=require('./dungeon-helper');
const {speech,visit,beginnerFight,query,earnedDojoReadiness,advanceToPassage}=require('./first-day-helper');

const acknowledge='#say [data-a=firstdayadvance]';

async function talkToTamsin(page,stats){
  if(!await page.locator('#say').isVisible())await visit(page,'guide',stats);
  await expect(page.locator('#say .say-name')).toContainText('Tamsin');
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
    const {movementTile,movementClear}=Scene.debug();
    const e=Scene.find(e=>e.kind==='farmnursery'&&e.r===1&&e.teachingGarden);
    if(!e)throw Error('Missing Tallyport teaching nursery');
    const street=[e.x,e.y-1];
    if(movementTile(...street)||!movementClear(...street,e.x,e.y))
      throw Error('No clear Quay Street approach to the teaching nursery');
    return {street,name:e.name};
  });
  await walk(page,nursery.street,stats,false);
  const touch=Boolean(info.project.use.hasTouch);
  let point;
  await expect.poll(async()=>{
    point=await page.evaluate(({name,touch})=>{
      const contact=document.querySelector('#world-contact');
      if(!contact.hidden&&contact.getAttribute('aria-label')===name){
        const rect=contact.getBoundingClientRect();
        const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
        if(contact.contains(document.elementFromPoint(x,y)))return {x,y};
      }
      const {labels,interactionDistance}=Scene.debug();
      const target=labels.find(({e,plate})=>!plate&&e.kind==='farmnursery'&&e.r===1&&e.teachingGarden);
      if(!target||!Number.isFinite(interactionDistance(target.e)))return null;
      const stage=document.querySelector('#stage'),rect=stage.getBoundingClientRect();
      const y=target.y-4;
      const clearance=touch?[-18,0,18]:[0];
      for(const fraction of [0,-.24,.24,-.42,.42]){
        const x=target.x+target.width*fraction;
        const hit=labels.findLast(t=>!t.plate&&Math.abs(x-t.x)<=t.width/2&&
          y>=(t.band?.top??t.y-12)&&y<=(t.band?.bottom??t.y+3));
        if(hit!==target)continue;
        const unobstructed=clearance.every(dy=>clearance.every(dx=>{
          const element=document.elementFromPoint(rect.left+x+dx,rect.top+y+dy);
          return element instanceof HTMLCanvasElement&&element.parentElement===stage;
        }));
        if(unobstructed)return {x:rect.left+x,y:rect.top+y};
      }
      return null;
    },{name:nursery.name,touch});
    return Boolean(point);
  },{message:'The named nursery contact or an unobstructed painted caption is reachable'}).toBe(true);
  // Send the native input at the checked viewport point before a guide moves.
  if(touch)await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  await expect(page.getByRole('heading',{name:'Teaching bed care sheet',exact:true})).toBeVisible();
}

async function finishNewGuidedDay(page,info,stats,study){
  await expect(page.locator('#enc')).toContainText('Hesper Coyle');
  await expect(page.locator('#enc')).toContainText(/first bout.*open/i);
  await page.locator('[data-a=qleave]').last().click();
  const speaker=page.locator('#say:not([hidden]) .say-name');
  await expect(speaker).toBeVisible();
  if((await speaker.textContent()).includes('Tamsin')){
    await expect(page.locator('#say')).toContainText(/gulls/i);
    await speech(page,acknowledge);
  }else await speech(page);
  if(study)await earnedDojoReadiness(page,info,stats);
  await visit(page,'hallexit',stats);
  if(!await page.evaluate(()=>__bw.S.firstDay.directions)){
    await expect(speaker).toContainText('Tamsin');
    await expect(page.locator('#say')).toContainText(/gulls/i);
    await speech(page,acknowledge);
  }
  await expect.poll(()=>page.evaluate(()=>__bw.S.firstDay.directions)).toBe(true);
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
    await expect(page.locator('#say:not([hidden]) .say-name')).toContainText('Tamsin');
    await advanceToPassage(page,'Attack');
    const instructions=page.locator('#say-text');
    await expect(instructions).toContainText(/tap.*gull.*name/i);
    await expect(instructions).toContainText(/close/i);
    await expect(page.locator('#fight')).toBeHidden();
    await expectGulls(page,0);
    await screenshot(page,info,'harbor-gull-approach');
    await speech(page,acknowledge);
  };
  const originalSolver=stats.solveVisibleFight;
  const shoreLives=new Map(shore.map(({life,generation})=>[life,generation]));
  const defeated=new Set();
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
    await beginnerFight(f,s,{targetId:target.id,preserveDialogue:true});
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
      const id=await visit(page,'mon',stats,{r:1,species:'b102'});
      await fightOnShore(page,stats,id);
    }
  } finally {
    stats.solveVisibleFight=originalSolver;
    delete stats.onConversation;
  }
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
  await page.locator('[data-a=item][data-id="'+gift+'"]').click();
  await page.locator('[data-a=equip]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.eq.weapon)).toBe(gift);
  await talkToTamsin(page,stats);
  await expect(page.locator('#say')).toContainText(/sell|stallkeeper/i);
  await speech(page,acknowledge);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await expect(page.locator('#character-settings').getByText('New arrival',{exact:true})).toBeVisible();
  await page.locator('#nav [data-t=bag]').click();
  if(await coach.isVisible())await coach.click();
  await expect(page.locator('#doll')).toBeVisible();
  await expect(page.locator('.bag-worn [data-a=item]').first()).toBeVisible();
  await screenshot(page,info,'equipped-weapon-after-three-gulls');
  await page.locator('#view .pclose').click();

  await visit(page,'stallkeep',stats,{r:1});
  const saleTab=page.locator('#sheet').getByRole('button',{name:'Sell',exact:true});
  await saleTab.click();
  await expect(saleTab).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#sheet [data-a=sellpick][data-id="'+gift+'"]')).toHaveCount(0);
  await expect(page.locator('#coach')).toBeHidden();
  await page.locator('#sheet [data-a=sellpick][data-id="'+oldWeapon+'"]').click();
  await expect(page.locator('#sheet')).toContainText('Review this sale');
  await page.locator('#sheet [data-a=sellconfirm]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.firstDay.stage)).toBe('introduction');
  expect(await page.evaluate(id=>__bw.S.inv.some(it=>it.id===id),oldWeapon)).toBe(false);
  await talkToTamsin(page,stats);
  await advanceToPassage(page,'Reid');
  await speech(page,acknowledge);

  await visit(page,'reidactor',stats,{lessonRole:'reid'});
  await expect(page.locator('#say .say-name')).toContainText('Reid');
  const nurseryRoute=await page.evaluate(()=>{
    const reid=Scene.find(e=>e.lessonRole==='reid');
    return {reidStart:[reid.fx,reid.fy],stand:TallyportPlan.nursery.stand};
  });
  await speech(page,'#say [data-a=reidlesson][data-id=water]');
  await speech(page);
  await followReidToNursery(page,stats,nurseryRoute);
  await openTeachingBeds(page,info,stats);
  await page.getByRole('button',{name:'Water row 2'}).click();
  await expect(page.locator('#enc #sql')).toBeVisible();
  await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  await expect(page.locator('#enc')).toContainText('Row 2 watered');
  await page.locator('#enc [data-a=qleave]').first().click();
  expect(await page.evaluate(()=>ReidLessons.completed(__bw.S,'water'))).toBe(true);
  await expect(page.locator('#say:not([hidden]) .say-name')).toContainText('Tamsin');
  await advanceToPassage(page,'Bilge Vaults');
  await advanceToPassage(page,'Drowned Knight');
  await advanceToPassage(page,'Admiral of the Wrecks');
  await advanceToPassage(page,'training');
  await screenshot(page,info,'tamsin-after-reid-activity');
  await speech(page,acknowledge);
  await speech(page);
  await expect.poll(()=>page.evaluate(()=>({tut:__bw.S.tut,stage:__bw.S.firstDay.stage,guide:!!Scene.guideEnt()}))).toEqual({tut:3,stage:'done',guide:false});
}

module.exports={finishNewGuidedDay};
