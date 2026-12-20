const {chooseCreationAppearance, sessionAction}=require('./session-ui');
const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
require('./farm');
const {screenshot,observeErrors}=require('./flow');
const {speech,person,query,beginnerFight,finishLegacyGuide,readFirstSql,expectSparringOrders,watchOdalysStrike}=require('./first-day-helper');

const {finishNewGuidedDay}=require('./guided-gulls');

// Retain action traces, DOM snapshots and named screenshots without
// encoding gameplay frames throughout a multi-minute real-time journey.
const journey = test.extend({ trace: { mode: process.env.BRASSWAKE_LOCAL_BROWSER_TRACE === 'off' ? 'off' : 'retain-on-failure', screenshots: false } });

for (const [path,look] of [['warrior',0],['thief',2],['mage',4],['crafter',6]]) journey('a new player meets Tamsin, learns SQL and completes the guided day without skipping · '+path,async({page},info)=>{
  journey.setTimeout(750000);const errors=observeErrors(page),stats={fixture:false,steps:0,queries:0,solveVisibleFight:beginnerFight,fullSurfaceJourney:true};
  await page.waitForLoadState('networkidle');
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page, 'new').first().click();await chooseCreationAppearance(page,'New Reader',['warrior','thief','mage','crafter'][Math.floor(look/2)],String(look%2));await sessionAction(page, 'begin').click();
  await require('./intro-helper').fullArrival(page,info,screenshot);await expect(page.locator('[data-a=conceal]')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(3);await speech(page);
  await person(page,'dojo',stats);await expect.poll(()=>page.evaluate(()=>Scene.inHall())).toBe(1);
  await person(page,'odalys',stats);await speech(page,'[data-a=odx][data-n="1"]');
  await watchOdalysStrike(page);
  await speech(page,'[data-a=odx][data-n="2"]');
  const spar=page.locator('#fight.lesson-spar');
  for(const [i,columns] of [['1','order_id'],['2','order_id, order_date'],['3','*']]){
    await expect(spar.locator('.f-head b')).toContainText(i+'/3');
    await spar.getByRole('button',{name:'Attack',exact:true}).click();
    await expectSparringOrders(spar);
    await spar.getByRole('button',{name:'Write',exact:true}).click();
    for(let chunk=0;chunk<3;chunk++)await spar.getByRole('button',{name:'Next SQL step'}).click();
    await expect(spar.locator('#sql')).toHaveValue('SELECT '+columns+' FROM orders');
    await spar.getByRole('button',{name:'Run',exact:true}).click();
    const headings=columns==='*'?['order_id','customer_id','order_total','order_date']:columns.split(', ');
    await expect(spar.locator('th')).toHaveText(headings);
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
  await readFirstSql(page);
  await query(page,'SELECT order_total FROM orders');
  await expect(page.locator('#q-out')).toContainText('Not yet');
  await require('./first-day-helper').finishFirstSql(page);stats.queries++;
  await expect(page.locator('#enc')).toContainText('Your first ability');
  expect(await page.evaluate(()=>!!__bw.S.seen['intro.practice'])).toBe(true);
  await screenshot(page,info,'safe-first-ability');
  await finishNewGuidedDay(page,info,stats,path==='thief');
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

for(const fish of [false,true])journey('legacy first-day return to Odalys through the road farewell · '+(fish?'cast':'skip fishing'),async({page},info)=>{
  journey.setTimeout(750000);
  const errors=observeErrors(page),stats={fixture:false,steps:0,queries:0,solveVisibleFight:beginnerFight,fullSurfaceJourney:true};
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  // A pre-update character has sold their old weapon and finished the first practice.
  await f.evaluate(()=>{
    __bw.ACT.closesheet();
    const actor=__bw.S;
    delete actor.firstDay;
    actor.gd=8;actor.tut=2;actor.met['1.0']=1;actor.seen['intro.practice']=1;
    actor.pos=Scene.pos();
    if(!__bw.save())throw Error('Could not save the historical guide checkpoint');
    __bw.ACT.reset();
  });
  await sessionAction(f, 'play').filter({hasText: 'Visual Tester'}).click();
  await require('./intro-helper').waitForSavedCharacter(f);
  await finishLegacyGuide(f,info,stats,fish);
  expect(errors).toEqual([]);
});
