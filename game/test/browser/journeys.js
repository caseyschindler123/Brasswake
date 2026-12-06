const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
require('./farm');
const {screenshot,observeErrors}=require('./flow');
const {speech,clickWorld,learnMovement,person,query,visit,beginnerFight,roadFarewell,finishGuidedDay,beginnerAnswer}=require('./first-day-helper');

// Retain action traces, DOM snapshots and named screenshots without
// encoding gameplay frames throughout a multi-minute real-time journey.
const journey = test.extend({ trace: { mode: 'retain-on-failure', screenshots: false } });

for (const [path,look] of [['warrior',0],['thief',2],['mage',4],['crafter',6]]) journey('a new player meets Tamsin, learns SQL and completes the guided day without skipping · '+path,async({page},info)=>{
  journey.setTimeout(750000);const errors=observeErrors(page),stats={fixture:false,steps:0,queries:0,solveVisibleFight:beginnerFight,fullSurfaceJourney:true};
  await page.waitForLoadState('networkidle');
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();await chooseCreationAppearance(page,'New Reader',['warrior','thief','mage','crafter'][Math.floor(look/2)],String(look%2));await page.locator('[data-a=begin]').click();
  await require('./intro-helper').fullArrival(page,info,screenshot);await expect(page.locator('[data-a=conceal]')).toHaveCount(0);await page.waitForTimeout(500);await speech(page);await learnMovement(page,stats);
  await person(page,'folk',stats);if(await page.evaluate(()=>__bw.S.gd<3)){await speech(page);await person(page,'folk',stats);}await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(3);await speech(page);await page.waitForTimeout(500);await speech(page);
  await person(page,'dojo',stats);await expect.poll(()=>page.evaluate(()=>Scene.inHall())).toBe(1);
  await person(page,'odalys',stats);await speech(page,'[data-a=odx][data-n="1"]');
  await speech(page,'[data-a=odx][data-n="2"]');
  const spar=page.locator('#fight.lesson-spar');
  for(const [i,columns] of [['1','opening'],['2','opening, guard'],['3','*']]){
    await expect(spar.locator('b')).toContainText(i+'/3');
    await spar.getByRole('button',{name:'Attack',exact:true}).click();
    await expect(spar.locator('[data-schema-table=openings]')).toBeVisible();
    await spar.getByRole('button',{name:'Write',exact:true}).click();
    for(let chunk=0;chunk<3;chunk++)await spar.getByRole('button',{name:'Next SQL step'}).click();
    await expect(spar.locator('#sql')).toHaveValue('SELECT '+columns+' FROM openings');
    await spar.getByRole('button',{name:'Run',exact:true}).click();
    await expect(spar.locator('th')).toHaveCount(i==='1'?1:i==='2'?2:3);
    if(i==='1')await screenshot(page,info,'sparring-sql-result');
    await spar.getByRole('button',{name:'Watch strike'}).click();
    await expect(spar.locator('.f-result')).toContainText('strikes');
    if(i!=='3')await spar.getByRole('button',{name:'Next turn'}).click();
  }
  const gold=await page.evaluate(()=>__bw.S.gold);
  await spar.getByRole('button',{name:'Try the dummy'}).click();
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(gold+25);
  await expect(page.locator('#sql')).toHaveCount(0);
  await page.locator('[data-a=practicepage]').click();
  await page.getByRole('button',{name:'Write',exact:true}).click();
  await query(page,'SELECT unit_price FROM items');
  await expect(page.locator('#q-out')).toContainText('Not yet');
  await query(page,'SELECT name FROM items');stats.queries++;
  await expect(page.locator('#enc')).toContainText('Your first ability');
  expect(await page.evaluate(()=>!!__bw.S.seen['intro.practice'])).toBe(true);
  await screenshot(page,info,'safe-first-ability');
  await page.locator('#enc [data-a=qleave]').last().click();
  await finishGuidedDay(page,info,stats,path==='mage',path==='thief');
  expect(stats.steps).toBeGreaterThan(10);expect(errors).toEqual([]);
  if(process.env.BW_EARNED_GUIDED_SAVE==='1'){
    const account=await page.evaluate(()=>{
      if(!__bw.save())throw Error('Could not persist the earned checkpoint');
      return JSON.stringify(__bw.A);
    });
    const checkpoint=info.outputPath('earned-guided-checkpoint.json');
    fs.writeFileSync(checkpoint,account);
    await info.attach('earned-guided-checkpoint',{path:checkpoint,contentType:'application/json'});
  }
});
