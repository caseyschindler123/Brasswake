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

async function checkReidFollows(page,stats){
  const route=await page.evaluate(()=>{
    const {map:m,P,movementClear}=Scene.debug(),reid=Scene.find(e=>e.lessonRole==='reid');
    const queue=[[P.x,P.y]],seen=new Set([P.y*m.w+P.x]);
    for(let i=0;i<queue.length;i++){
      const [x,y]=queue[i];
      if(Math.hypot(x-P.x,y-P.y)>=5 && Math.hypot(x-reid.fx,y-reid.fy)>=5)return {to:[x,y],from:[reid.fx,reid.fy]};
      for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){
        const X=x+dx,Y=y+dy,cell=Y*m.w+X;
        if(Math.abs(X-P.x)>8||Math.abs(Y-P.y)>8||seen.has(cell)||m.solid[cell]||m.occ.has(cell)||m.venueRoofs?.has(cell)||!movementClear(x,y,X,Y))continue;
        seen.add(cell);queue.push([X,Y]);
      }
    }
    throw Error('No clear walking lane near Reid');
  });
  await walk(page,route.to,stats,false);
  await expect.poll(()=>page.evaluate(({from,to})=>{
    const reid=Scene.find(e=>e.lessonRole==='reid');
    return Math.hypot(reid.fx-from[0],reid.fy-from[1])>1 && Math.hypot(reid.fx-to[0],reid.fy-to[1])<3;
  },route)).toBe(true);
}

async function finishNewGuidedDay(page,info,stats,study){
  await expect(page.locator('#enc')).toContainText('Hesper Coyle');
  await expect(page.locator('#enc')).toContainText(/first bout.*open/i);
  await page.locator('[data-a=qleave]').last().click();
  await speech(page);
  if(study)await earnedDojoReadiness(page,info,stats);
  await visit(page,'hallexit',stats);
  await expect(page.locator('#say:not([hidden]) .say-name')).toContainText('Tamsin');
  await talkToTamsin(page,stats);
  await expect(page.locator('#say')).toContainText(/gulls/i);
  await speech(page,acknowledge);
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
      return {life:e.lifeKey,home:e.home,approach,reachable:!!m.forageReach[y*m.w+x] && !!approach};
    });
  });
  expect(shore).toHaveLength(3);
  expect(new Set(shore.map(gull=>gull.life)).size).toBe(3);
  expect(shore.every(gull=>gull.life && gull.reachable), JSON.stringify(shore)).toBe(true);
  stats.onConversation=async()=>{
    if(await page.evaluate(()=>__bw.S.firstDay.approach))return;
    await advanceToPassage(page,'Attack');
    const instructions=page.locator('#say-text');
    await expect(instructions).toContainText(/tap.*gull.*name/i);
    await expect(instructions).toContainText(/close/i);
    await expect(page.locator('#fight')).toBeHidden();
    await screenshot(page,info,'harbor-gull-approach');
    await speech(page,acknowledge);
  };
  for(let count=1;count<=3;count++){
    const id=await visit(page,'mon',stats,{r:1,species:'b102'});
    expect(await page.evaluate(()=>__bw.S.firstDay.approach)).toBe(true);
    delete stats.onConversation;
    await beginnerFight(page,stats,{targetId:id,preserveDialogue:true});
    await expectGulls(page,count);
  }
  const oldWeapon=await page.evaluate(()=>__bw.S.firstDay.oldWeapon);
  expect(oldWeapon).toBeTruthy();
  expect(await page.evaluate(()=>__bw.S.gk)).toBeFalsy();
  await talkToTamsin(page,stats);
  await speech(page,acknowledge);
  const gift=await page.evaluate(()=>__bw.S.gk);
  expect(gift).toBeTruthy();
  expect(gift).not.toBe(oldWeapon);
  await speech(page);
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const coach=page.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=item][data-id="'+gift+'"]').click();
  await page.locator('[data-a=equip]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.eq.weapon)).toBe(gift);
  await talkToTamsin(page,stats);
  await expect(page.locator('#say')).toContainText(/sell|stallkeeper/i);
  await speech(page,acknowledge);
  await page.locator('#nav [data-t=hero]').click();
  if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=skilltab][data-id=stats]').click();
  await expect(page.getByRole('heading',{name:'New arrival',exact:true})).toBeVisible();
  await page.locator('#nav [data-t=bag]').click();
  if(await coach.isVisible())await coach.click();
  await expect(page.locator('#doll')).toBeVisible();
  await expect(page.locator('.bag-worn [data-a=item]').first()).toBeVisible();
  await screenshot(page,info,'equipped-weapon-after-three-gulls');
  await page.locator('#view .pclose').click();

  await visit(page,'stallkeep',stats,{r:1});
  await page.locator('#sheet [data-a=sellcommon]').click();
  await expect(page.locator('#sheet')).toContainText('Choose goods to sell');
  await expect(page.locator('#sheet')).toContainText('Tap the price');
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
  await speech(page,'#say [data-a=reidlesson][data-id=water]');
  await speech(page);
  await checkReidFollows(page,stats);
  await visit(page,'farmnursery',stats,{r:1});
  await page.getByRole('button',{name:'Water row 2'}).click();
  await expect(page.locator('#enc #sql')).toBeVisible();
  await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  await expect(page.locator('#enc')).toContainText('Row 2 watered');
  await page.locator('#enc [data-a=qleave]').first().click();
  expect(await page.evaluate(()=>ReidLessons.completed(__bw.S,'water'))).toBe(true);
  await talkToTamsin(page,stats);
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
