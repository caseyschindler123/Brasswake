const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {speech,clickWorld,query,prepareFishingRod}=require('./first-day-helper');

test('Reid lessons settle through town contacts and ordinary job controls',async({page},info)=>{
  test.setTimeout(150000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  async function select(id){
    const wanted=f.locator('#say [data-a=reidlesson][data-id="'+id+'"]');
    const more=f.locator('#say-more-replies');
    for(let attempt=0;attempt<12;attempt++){
      if(await wanted.isVisible())return wanted.click();
      if(await more.isVisible()&&await more.isEnabled())await more.click();
      else await f.locator('#say-text').click();
    }
    throw Error('Lesson reply unavailable: '+id);
  }
  const dismiss=async()=>{
    const dismissSpeech=f.locator('#say [data-a=saydismiss]');
    if(await dismissSpeech.isVisible())await dismissSpeech.click();
    const close=f.locator('#sheet').getByRole('button',{name:'Close',exact:true});
    if(await close.isVisible())await close.click();
  };
  async function contact(kind, fields={}, viaContext=false){
    await dismiss();
    const target=await f.evaluate(({kind,fields})=>{
      const e=Scene.ents().find(e=>e.kind===kind&&Object.entries(fields).every(([key,value])=>e[key]===value));
      if(!e)throw Error('Missing lesson target '+kind);
      const {map}=Scene.debug();
      const approaches=[];
      for(let y=e.y-3;y<=e.y+3;y++)for(let x=e.x-3;x<=e.x+3;x++)approaches.push([x,y]);
      const distance=([x,y])=>Math.hypot(x-e.x,y-e.y);
      approaches.sort((a,b)=>distance(a)-distance(b));
      for(const [x,y] of approaches){
        const i=y*map.w+x;
        if(map.solid[i]||map.occ.has(i)||map.t[i]===4)continue;
        Scene.hop(x,y);
        if(Scene.farmReach(e))return {at:[e.x,e.y],name:e.name};
      }
      throw Error('No reachable approach for '+kind+' at '+e.x+','+e.y);
    },{kind,fields});
    const context=f.locator('#world-contact');
    await f.waitForFunction(()=>!Scene.traveling());
    if(viaContext){
      await expect(context).toHaveAccessibleName(target.name);
      if(info.project.use.hasTouch)await context.tap();
      else await context.click();
    }else if(await context.isVisible()&&await context.getAttribute('aria-label')===target.name)await context.click();
    else await clickWorld(f,target.at,kind);
  }
  async function submit(){
    await expect(f.locator('#enc #sql')).toBeVisible();
    const sql=await f.evaluate(()=> (__bw.Q||__bw.FI).task.sql);
    await query(f,sql);
  }
  const getState=()=>f.evaluate(()=>({lesson:ReidLessons.state(__bw.S),tool:__bw.S.fishingRod,
    eq:__bw.S.eq,tonics:__bw.S.tonics,mats:__bw.S.mats}));
  await contact('reidactor');
  await expect(f.locator('#say')).toContainText('Reid Wagner');
  await screenshot(page,info,'reid-nursery');
  const quay=await f.evaluate(()=>{
    const actors=Scene.ents();
    const cats=actors.filter(e=>e.kind==='fieldcat'&&e.species==='a11');
    const ship=actors.find(e=>e.place==='marigold');
    const cat=cats[0];
    return {count:cats.length,away:ship&&cat&&Math.hypot(cat.x-ship.x,cat.y-ship.y)};
  });
  expect(quay.count).toBe(1);
  expect(quay.away).toBeGreaterThan(5);
  await contact('fieldcat',{lessonRole:'dockcat'},true);
  await expect(f.locator('#sheet')).toContainText('Dock Cat');
  await expect(f.getByRole('img',{name:'Dock Cat illustration'})).toBeVisible();
  await expect(f.getByRole('img',{name:'Common range: Tallyport'})).toBeVisible();
  const guide=await f.evaluate(()=>typeof FieldJournal==='undefined'?null:{
    status:FieldJournal.page(__bw.S,'creatures','a11').status,
    purchased:!!__bw.A.worlds[__bw.A.world].farm.books.creatures
  });
  if(guide)expect(guide).toEqual({status:'confirmed',purchased:false});
  await screenshot(page,info,'dock-cat-free-entry');
  await contact('reidactor');
  await select('oats');
  await contact('farmplant',{crop:'oats',r:1});
  await f.getByRole('button',{name:/Harvest/}).click();
  await submit();
  await expect(f.locator('#enc')).toContainText('seed');
  await screenshot(page,info,'harvested-oats');
  await f.locator('#enc [data-a=qleave]').first().click();
  await contact('farmmarket',{r:1});
  await f.getByRole('button',{name:'Show your oats to the baker'}).click();
  await f.getByRole('button',{name:'Oat seed',exact:true}).click();
  await expect(f.locator('#sheet')).toContainText('Wild oats lesson complete');
  await contact('reidactor');
  await select('water');
  await f.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    farm.jobs.farming={day:Farm.currentDay(farm),count:2};
    __bw.S.sk.farming=0;
    delete __bw.S.nurseryXP;
    __bw.save();
  });
  const nurseryEconomy=()=>f.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    return {jobs:structuredClone(farm.jobs),wallet:farm.gold,purse:__bw.S.gold,
      skills:structuredClone(__bw.S.sk),progression:structuredClone(__bw.S.progression),nurseryXP:__bw.S.nurseryXP};
  });
  const beforeWater=await nurseryEconomy();
  await contact('farmnursery',{r:1});
  await expect(f.locator('#sheet')).toContainText('as unpaid practice');
  await f.getByRole('button',{name:'Water row 1'}).click();
  await expect(f.locator('#enc')).toBeHidden();
  await f.getByRole('button',{name:'Water row 2'}).click();
  await submit();
  await expect(f.locator('#enc')).toContainText('Row 2 watered');
  await expect(f.locator('#enc')).toContainText('Unpaid practice complete.');
  expect(await nurseryEconomy()).toEqual(beforeWater);
  await screenshot(page,info,'watered-teaching-bed');
  await f.locator('#enc [data-a=qleave]').first().click();
  await contact('farmnursery',{r:1});
  await expect(f.locator('#sheet')).toContainText('Row 2 · Oats · Damp after watering');
  await expect(f.getByRole('button',{name:'Water row 2'})).toHaveCount(0);
  await screenshot(page,info,'teaching-bed-review');
  await contact('reidactor');
  await select('fishing');
  const before=await getState();
  await contact('reidtamsin');
  await speech(f,'#say [data-a=reidissue]');
  await speech(f,'#say [data-a=reidequip]');
  await contact('fish',{fid:'f1-pier'});
  await prepareFishingRod(f);
  await f.locator('[data-a=cast][data-i="0"]').click();
  await submit();
  await expect.poll(async()=>(await getState()).lesson.fishing).toBe(true);
  expect((await getState()).eq).toEqual(before.eq);
  await screenshot(page,info,'pier-cast');
  await f.locator('[data-a=fileave]').last().click();
  await contact('reidactor');
  await select('tonic');
  await contact('bench',{lessonBench:true});
  const stock=await getState();
  for(let attempt=0;attempt<8;attempt++){
    await f.getByRole('button',{name:'Brew with the workshop’s supplies'}).click();
    await expect(f.locator('#enc .ask')).toContainText('ingredient and quantity columns from workshop_recipe');
    await expect(f.locator('#q-body .workshop-pattern')).toHaveText('Healing Draught · 5 × Salt Crystal supplied');
    await f.getByRole('button',{name:'Tables',exact:true}).click();
    await expect(f.locator('#klist table')).toContainText('Salt Crystal');
    await query(f,'SELECT ingredient, quantity FROM workshop_recipe');
    if((await getState()).lesson.tonic)break;
    await f.locator('#enc [data-a=qleave]').first().click();
    await contact('bench',{lessonBench:true});
  }
  await expect(f.locator('#enc')).toContainText('A Healing Draught');
  const done=await getState();
  expect(done.mats).toEqual(stock.mats);
  expect(done.tonics).toBe(stock.tonics+1);
  expect(done.lesson).toMatchObject({cat:true,oats:true,fishing:true,water:{row:2,care:1},tonic:true});
  await screenshot(page,info,'first-healing-draught');
  expect(errors).toEqual([]);
});

test('a fresh arrival can gather Reid’s wild oats before the first guided fight',async({page},info)=>{
  test.setTimeout(360000);
  const {chooseCreationAppearance}=require('./creation-helper');
  const {fullArrival}=require('./intro-helper');
  const {person,visit}=require('./first-day-helper');
  const stats={fixture:false,steps:0,queries:0,fullSurfaceJourney:true};
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'Harbour Reader','warrior');
  await page.locator('[data-a=begin]').click();
  await fullArrival(page,info,screenshot,{name:'Harbour Reader',visibleOnly:true});
  await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(3);
  await speech(page);
  await person(page,'dojo',stats);
  await person(page,'odalys',stats);
  await speech(page,'[data-a=odx][data-n="1"]');
  await speech(page,'[data-a=odx][data-n="2"]');
  const spar=page.locator('#fight.lesson-spar');
  const button=name=>spar.getByRole('button',{name,exact:true});
  for(let turn=0;turn<3;turn++){
    await button('Attack').click();
    await button('Write').click();
    for(let chunk=0;chunk<3;chunk++)await button('Next SQL step').click();
    await button('Run').click();
    await button('Watch strike').click();
    if(turn<2)await button('Next turn').click();
  }
  await button('Try the dummy').click();
  await page.locator('[data-a=practicepage]').click();
  await page.getByRole('button',{name:'Write',exact:true}).click();
  await query(page,'SELECT name FROM items');
  await expect(page.locator('#enc')).toContainText('Reid Wagner');
  await page.locator('#enc [data-a=qleave]').last().click();
  await visit(page,'hallexit',stats);
  const expectedStep=await page.evaluate(()=>__bw.S.gd);
  expect(expectedStep).toBe(4);
  await visit(page,'reidactor',stats);
  const oatsReply='#say [data-a=reidlesson][data-id=oats]';
  await speech(page,oatsReply);
  const patch=await page.evaluate(()=>__bw.HOST.guide());
  expect(patch).toBeTruthy();
  const pause=page.getByRole('button',{name:'Pause this lesson'});
  const more=page.getByRole('button',{name:'More replies'});
  for(let attempts=0;attempts<12&&!await pause.isVisible();attempts++){
    if(await more.isVisible()&&await more.isEnabled())await more.click();
    else await page.locator('#say-text').click();
  }
  await pause.click();
  expect(await page.evaluate(()=>ReidLessons.state(__bw.S).active)).toBeNull();
  expect(await page.evaluate(()=>__bw.HOST.guide())).not.toEqual(patch);
  await speech(page,oatsReply);
  const close=page.getByRole('button',{name:'Close conversation'});
  await close.click();
  await expect.poll(()=>page.evaluate(()=>Scene.ents().filter(e=>e.farmEntity).map(e=>e.crop))).toEqual(['oats']);
  await visit(page,'farmplant',stats,{crop:'oats',r:1});
  await page.getByRole('button',{name:/Harvest/}).click();
  const sql=await page.evaluate(()=>__bw.Q.task.sql);
  expect(sql).toMatch(/^SELECT [\w, ]+ FROM farm_records$/);
  await query(page,sql);
  await expect(page.locator('#enc')).toContainText('seed');
  expect(await page.evaluate(()=>__bw.S.gd)).toBe(expectedStep);
  expect(await page.evaluate(()=>ReidLessons.state(__bw.S).gathered)).toBeGreaterThan(0);
  await screenshot(page,info,'oats-during-the-guided-day');
});
