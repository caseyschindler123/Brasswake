const {test, expect} = require('@playwright/test');
const {fixtureAccount, fixtureCharacter} = require('./progression-fixture');
const {observeErrors, screenshot, waitForWorldRequests} = require('./flow');
const {clickWorld, speech} = require('./first-day-helper');
const {waitForSavedCharacter} = require('./intro-helper');
const {walk} = require('./dungeon-helper');

const saveKey = 'brasswake.acct.v10';
const conceptId = 'sort';
const actorIds = ['shared-sql-smith', 'shared-sql-novice'];
const failureDebit = 3; // Fine gear costs six Circle I materials and spoils half on failure.
const sheet = page => page.locator('#sheet');
const query = page => page.locator('#enc');
const run = page => query(page).locator('#kb [data-fn=run]');
const leave = page => query(page).locator('.q-foot [data-a=qleave]');

function saveFixture() {
  const account = fixtureAccount();
  const world = account.worlds[0];
  world.main = world.cur = 0;
  for (const [slot, name] of ['Mara Quay', 'Tobin Quay'].entries()) {
    world.slots[slot] = fixtureCharacter({
      name, uid: actorIds[slot], path: 'crafter', gold: 60, mats: {1: 12}, pages: {c1: 1},
      seen: {hero: 1, ledger: 1, shop: 1, bag: 1}
    }, {skills: slot === 0 ? {smith: 8} : {}});
  }
  return account;
}

async function enterSlot(page, slot) {
  await expect(page.locator('#artload')).toBeHidden({timeout: 45000});
  await page.locator('#title [data-a=playslot][data-i="' + slot + '"]').click();
  await waitForSavedCharacter(page);
  await expect.poll(() => page.evaluate(() => __bw.S?.uid)).toBe(actorIds[slot]);
}

async function visitContact(page, kind) {
  const target = await page.evaluate(kind => {
    const [x, y] = Scene.pos();
    const distance = entity => Math.hypot(entity.x - x, entity.y - y);
    const candidates = Scene.ents().filter(entity => entity.kind === kind && entity.r === 1 && !entity.hidden);
    const entity = candidates.sort((a, b) => distance(a) - distance(b))[0];
    if (!entity) throw Error('No nearby Tallyport contact for ' + kind);
    return {at: [entity.x, entity.y], name: entity.name};
  }, kind);
  await walk(page, target.at, {steps: 0, fullSurfaceJourney: true}, true);
  const nearby = page.locator('#world-contact').and(page.getByRole('button', {name: target.name, exact: true}));
  if (await nearby.isVisible()) await nearby.click();
  else await clickWorld(page, target.at, kind);
  if (await page.locator('#say').isVisible()) {
    await speech(page);
    if (!await sheet(page).isVisible()) await clickWorld(page, target.at, kind);
  }
  await expect(sheet(page), target.name + ' opened its service').toBeVisible();
}

async function snapshot(page, source = 'live') {
  return page.evaluate(({source, saveKey, conceptId}) => {
    const account = source === 'disk' ? JSON.parse(localStorage.getItem(saveKey)) : __bw.A;
    const world = account.worlds[0];
    const actor = source === 'disk' ? world.slots[0] : __bw.S;
    const journal = world.learningHistory;
    return {
      introduced: world.learning?.introduced?.[conceptId] === true,
      totals: LearningHistory.concept(journal, conceptId).totals,
      readiness: world.learning?.evidence?.[conceptId] || null,
      events: (journal?.history || []).filter(row => row.targets.includes(conceptId)),
      stock: actor.mats?.[1] || 0,
      sigils: actor.mats?.sigil || 0,
      xp: actor.progression.xp,
      gold: actor.gold,
      inventory: actor.inv.map(item => item.id)
    };
  }, {source, saveKey, conceptId});
}

async function taskAnswer(page, profession, table) {
  const question = await page.evaluate(() => {
    const {task} = __bw.Q;
    return {concept: task.conceptId, table: task.datasetKey, profession: task.profession, sql: task.sql};
  });
  expect(question).toMatchObject({concept: conceptId, profession, table});
  await expect(query(page)).toContainText(/sort|order/i);
  return question.sql;
}

async function finishQuery(page) {
  await leave(page).click();
  await expect(query(page)).toBeHidden();
}

test('profession curriculum · shared sorting carries from a farming lesson into a paid forge failure and reload', async ({page}) => {
  test.setTimeout(180000);
  const errors = observeErrors(page);
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({contentType: 'text/css', body: ''}));
  await page.addInitScript(({account, key}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(account));
    localStorage.setItem('brasswake.sound', JSON.stringify({mu: 0, fx: 0}));
  }, {account: saveFixture(), key: saveKey});
  await page.goto('/index.html?visual_test=1');
  await enterSlot(page, 0);
  expect((await snapshot(page)).introduced).toBe(false);

  await visitContact(page, 'farmnursery');
  await sheet(page).locator('[data-a=curriculum][data-curriculum-host]').click();
  await sheet(page).getByLabel('Practice context').selectOption('farming');
  const lesson = sheet(page).locator('[data-a=curriculumtask][data-id=sort][data-profession=farming][data-mode=guided]');
  const group = lesson.locator('xpath=ancestor::details[1]');
  if (await group.count() && !await group.evaluate(element => element.open)) await group.locator('summary').click();
  await lesson.click();
  const farmingSql = await taskAnswer(page, 'farming', 'planting_orders');
  await query(page).locator('[data-a=qturn]').click();
  await query(page).locator('#sql').fill(farmingSql);
  await run(page).click();
  await expect(query(page)).toContainText('Correct query');
  const taught = await snapshot(page);
  expect(taught.introduced).toBe(true);
  expect(taught.totals.learned).toBe(1);
  expect(taught.events.filter(event => event.kind === 'learned')).toMatchObject([
    {actor: actorIds[0], profession: 'farming', targets: [conceptId]}
  ]);
  await finishQuery(page);
  const context=sheet(page).getByLabel('Practice context');
  await expect(context).toHaveValue('farming');
  await context.selectOption('smith');
  const sorting=sheet(page).locator('[data-sql-concept=sort]');
  await expect(sorting).toContainText('Introduced');
  await expect(sorting.getByRole('button',{name:'Learn',exact:true})).toHaveCount(0);
  const sortingCircle=sorting.locator('xpath=ancestor::details[1]');
  if(!await sortingCircle.evaluate(element=>element.open))await sortingCircle.locator('summary').click();
  await expect(sorting.getByRole('button',{name:'Practice',exact:true})).toBeVisible();

  await page.reload();
  await enterSlot(page, 1);
  await visitContact(page, 'bench');
  const fineGear = sheet(page).locator('[data-a=craft][data-id=uncommon]');
  expect((await snapshot(page)).totals.learned).toBe(1);
  await expect(fineGear).toBeDisabled();
  await expect(sheet(page)).toContainText(/Blacksmithing\s+8|8\s+Blacksmithing/i);
  await expect(query(page)).toBeHidden();

  await page.reload();
  await enterSlot(page, 0);
  await visitContact(page, 'bench');
  await expect(fineGear).toBeEnabled();
  await expect(fineGear.locator('xpath=ancestor::li[1]')).toContainText(/\d+\s*%/);
  const beforeWork = await snapshot(page);
  await fineGear.click();
  const forgeSql = await taskAnswer(page, 'smith', 'forge_batches');
  await expect(query(page).locator('#sql')).toBeVisible();
  await expect(query(page).locator('[data-a=qturn]')).toHaveCount(0);

  await query(page).locator('#sql').fill('SELECT FROM');
  await run(page).click();
  await expect(query(page)).toContainText('SQL error');
  const afterSyntax = await snapshot(page);
  expect(afterSyntax).toMatchObject({
    stock: beforeWork.stock, sigils: beforeWork.sigils, xp: beforeWork.xp, inventory: beforeWork.inventory,
    readiness: beforeWork.readiness
  });
  expect(afterSyntax.events.at(-1)).toMatchObject({profession: 'smith', verdict: 'error', rpg: null});

  await query(page).locator('#sql').fill(forgeSql);
  const clickResult = await run(page).evaluate(button => {
    const previous = Math.random;
    let outcomeDraws = 0;
    Math.random = () => {
      if (!outcomeDraws && /\bdrawForgeOutcome\b/.test(new Error().stack || '')) {
        outcomeDraws++;
        return .999999;
      }
      return previous();
    };
    try {
      button.click();
      // A second dispatch on the original control must leave the new result alone.
      button.click();
      return outcomeDraws;
    } finally {
      Math.random = previous;
    }
  });
  expect(clickResult).toBe(1);
  await expect(query(page)).toContainText('Correct query');
  await expect(query(page)).toContainText(/Craft failed/i);
  await expect(query(page)).toContainText(/\b3\b.*(?:used|lost|crystals?)|(?:used|lost).*\b3\b/i);
  const failed = await snapshot(page);
  expect(failed).toMatchObject({
    introduced: true, stock: beforeWork.stock - failureDebit, sigils: beforeWork.sigils,
    xp: beforeWork.xp, inventory: beforeWork.inventory, gold: beforeWork.gold, readiness: beforeWork.readiness
  });
  expect(failed.totals).toMatchObject({
    learned: 1, attempts: afterSyntax.totals.attempts + 1, correct: afterSyntax.totals.correct + 1,
    rpgFailed: afterSyntax.totals.rpgFailed + 1
  });
  expect(failed.events).toHaveLength(afterSyntax.events.length + 1);
  expect(failed.events.at(-1)).toMatchObject({
    actor: actorIds[0], profession: 'smith', activity: 'craft', verdict: 'correct',
    demonstrated: [conceptId], retry: true, rpg: 'failure'
  });
  await expect.poll(() => snapshot(page, 'disk')).toEqual(failed);

  await page.reload();
  await enterSlot(page, 0);
  expect(await snapshot(page)).toEqual(failed);
  await expect(query(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('shared SQL progression · Ledger practice masters both Circle 0 forms across characters and reload', async ({page}, info) => {
  test.setTimeout(180000);
  const errors=observeErrors(page), settleWorldRequests=waitForWorldRequests(page);
  const desktop=info.project.name==='desktop-chromium';
  if(!desktop)await page.setViewportSize({width:390,height:720});
  const account=saveFixture();
  account.worlds[1].main=account.worlds[1].cur=0;
  account.worlds[1].slots[0]=fixtureCharacter({name:'Other Mara',uid:'mara-other',seen:{ledger:1,hero:1}});
  await page.addInitScript(({account,key})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },{account,key:saveKey});
  await page.goto('/index.html?visual_test=1');
  await enterSlot(page,0);

  async function openMastery(){
    await page.locator('#nav [data-t=ledger]').click();
    await page.locator('#view [data-a=lsub][data-s=mastery]').click();
  }
  const overview=page.locator('#view .mastery-bars');
  const row=circle=>page.locator('#view [data-a=masterycircle][data-circle="'+circle+'"]');
  const inlinePractice=page.locator('#view [data-a=masterypractice][data-id=select]');
  const counts=()=>page.evaluate(()=>{
    const world=__bw.A.worlds[__bw.A.world], state=world.sqlMastery;
    return {attempts:state.circles[0].attempts,beginner:state.beginner,title:SqlMastery.title(world).current,
      masteredAt:state.circles[0].masteredAt,xp:__bw.S.progression.xp,gold:__bw.S.gold};
  });
  const submit=async sql=>{
    await query(page).locator('#sql').fill(sql);
    await run(page).click();
  };
  const closePractice=async()=>{
    await query(page).locator('[data-a=qleave]').last().click();
    await expect(query(page)).toBeHidden();
    await expect(inlinePractice).toBeFocused();
  };
  const workBefore=await counts();
  await openMastery();
  await expect(overview.locator('li')).toHaveCount(9);
  if(!desktop)expect(await page.locator('#view .ledger-tabs button').evaluateAll(tabs=>new Set(tabs.map(tab=>tab.getBoundingClientRect().top)).size)).toBe(2);
  await expect(row(0)).toHaveAccessibleName(/Unattempted/);
  await row(0).click();
  await expect(page.locator('#view h2')).toHaveText('Circle 0 · Read columns');
  await inlinePractice.click();
  await expect(query(page)).toContainText('Independent practice');
  await expect(query(page).locator('[data-lesson-example]')).toHaveCount(0);
  const repair=await page.evaluate(()=>__bw.Q.task.sql);
  await submit('SELEC FROM');
  await expect(query(page)).toContainText('That query did not run');
  await submit(repair);
  await expect(query(page)).toContainText('This answer is practice only');
  await closePractice();
  expect((await counts()).attempts).toBe(0);

  for(let i=0;i<10;i++){
    await inlinePractice.click();
    await submit(await page.evaluate(()=>__bw.Q.task.sql));
    await expect(query(page)).toContainText('Attempt counted toward mastery');
    await closePractice();
  }
  const mastered=await counts();
  expect(mastered).toMatchObject({attempts:10,title:'Apprentice',xp:workBefore.xp,gold:workBefore.gold});
  expect(mastered.beginner.named).toHaveLength(2);
  expect(mastered.beginner.all).toHaveLength(2);
  expect(mastered.masteredAt).toBeGreaterThan(0);
  await page.locator('#view [data-a=masterychart]').click();
  await expect(page.locator('#view canvas.mastery-trace')).toBeVisible();
  await page.locator('#view .mastery-cell.mastery-current').click();
  await expect(page.locator('#view .mastery-cell-detail')).toContainText('+20% bonus');
  await page.locator('#view .mastery-grid-wrap').evaluate(chart=>chart.scrollIntoView({block:'center'}));
  await page.screenshot({path:info.outputPath('mastery-grid-'+info.project.name+'.png')});
  await page.locator('#view [data-a=masteryback]').click();
  await expect(row(0)).toBeFocused();
  await expect(row(0)).toHaveAccessibleName(/100% automatic, Mastered/);
  await page.locator('#view .mastery-panel h2').evaluate(heading=>heading.scrollIntoView({block:'center'}));
  await page.screenshot({path:info.outputPath('mastery-overview-'+info.project.name+'.png')});
  if(!desktop){
    await page.setViewportSize({width:720,height:390});
    await row(0).click();
    await expect(page.locator('#view canvas.mastery-trace')).toBeVisible();
    await page.locator('#view .mastery-grid-wrap').evaluate(chart=>chart.scrollIntoView({block:'center'}));
    await page.screenshot({path:info.outputPath('mastery-grid-landscape-'+info.project.name+'.png')});
  }

  await settleWorldRequests();
  await page.reload();
  await enterSlot(page,1);
  const support=await counts();
  expect(support).toMatchObject({attempts:10,title:'Apprentice',masteredAt:mastered.masteredAt});
  expect(await page.evaluate(()=>__bw.A.worlds[0].slots.every(slot=>!slot?.sqlMastery))).toBe(true);
  await settleWorldRequests();
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=worldpick][data-i="1"]').click();
  await page.locator('#title [data-a=playslot][data-i="0"]').click();
  await waitForSavedCharacter(page);
  expect(await counts()).toMatchObject({attempts:0,title:'Untrained',masteredAt:null});
  await settleWorldRequests();
  expect(errors).toEqual([]);
});


test('profession curriculum · mastered work reuses a canceled question and settles a one-use boost once', async ({page}, info) => {
  test.setTimeout(180000);
  const checks=observeErrors(page);
  const account=saveFixture(), world=account.worlds[0];
  world.sqlMastery.circles[1]={attempts:25,recent:Array(20).fill(1),masteredAt:1700000000000,samples:[[25,20,20,1]]};
  account.worlds[0].slots[0].mats={1:30};
  await page.addInitScript(({account,key})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },{account,key:saveKey});
  await page.goto('/index.html?visual_test=1');
  await enterSlot(page,0);
  async function forge(){
    await visitContact(page,'bench');
    return sheet(page).locator('[data-a=craft][data-id=uncommon]');
  }
  async function deterministicallyPass(){
    await page.evaluate(()=>{
      const native = Math.random;
      Math.random = ()=>/\bdrawForgeOutcome\b/.test(new Error().stack||'')?0:native();
    });
  }
  const tally=()=>page.evaluate(()=>{
    const char=__bw.S;
    return {materials:char.mats[1],count:__bw.A.worlds[0].sqlMastery.circles[1].attempts,
      questions:char.stats.q,gear:char.inv.length};
  });
  const before=await tally();
  let craft=await forge();
  await deterministicallyPass();
  await craft.click();
  await expect(query(page)).toContainText('Craft succeeded');
  await expect(query(page).locator('#sql')).toHaveCount(0);
  expect(await tally()).toMatchObject({materials:before.materials-6,count:25,questions:before.questions,gear:before.gear+1});
  await finishQuery(page);

  craft=await forge();
  const switcher=sheet(page).locator('[data-a=sqlwork]').first();
  await switcher.click();
  await expect(switcher).toHaveAttribute('aria-pressed','true');
  await expect(switcher).toHaveText('SQL Boost');
  await expect(craft).toHaveAttribute('data-sql-bonus','20');
  expect(await craft.evaluate(node=>getComputedStyle(node,'::before').animationName)).toBe('sql-gold-sheen');
  if(info.project.name!=='desktop-chromium')await page.setViewportSize({width:390,height:720});
  await page.screenshot({path:info.outputPath('sql-work-armed-'+info.project.name+'.png')});
  await craft.click();
  await expect(query(page)).toContainText('Optional SQL boost');
  const decision=()=>page.evaluate(()=>({receipt:__bw.Q.workDecision.receipt,solution:__bw.Q.task.sql}));
  const first=await decision();
  await query(page).locator('.q-head [data-a=qleave]').click();
  await expect(query(page)).toBeHidden();
  craft=await forge();
  await expect(craft).toHaveAttribute('data-sql-bonus','20');
  await craft.click();
  expect(await decision()).toEqual(first);
  await query(page).locator('#sql').fill(first.solution);
  await run(page).click();
  await expect(query(page)).toContainText('Craft succeeded');
  await expect(query(page)).toContainText('SQL boost');
  expect(await tally()).toMatchObject({materials:before.materials-12,count:26,questions:before.questions+1,gear:before.gear+2});
  await finishQuery(page);
  craft=await forge();
  await expect(craft).not.toHaveAttribute('data-sql-bonus','20');
  expect(checks).toEqual([]);
});


test('profession curriculum · automatic alchemy, carpentry and inscription leave SQL learning unchanged', async ({page})=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  const account=saveFixture();
  account.worlds[0].sqlMastery.circles[1]={attempts:25,recent:Array(20).fill(1),masteredAt:1700000000000,samples:[[25,20,20,1]]};
  account.worlds[0].slots[0].mats={1:60};
  await page.addInitScript(({account,key})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },{account,key:saveKey});
  await page.goto('/index.html?visual_test=1');
  await enterSlot(page,0);
  await page.evaluate(()=>{
    const native=Math.random;
    Math.random=()=>/\b(drawForgeOutcome|runSkillCraft)\b/.test(new Error().stack||'')?0:native();
  });
  const snapshot=()=>page.evaluate(()=>{
    const {S,A,Q}=__bw,world=A.worlds[A.world];
    return {learning:world.learning||null,history:world.learningHistory||null,commands:world.cmds,
      attempts:SqlMastery.summary(world,1).attempts,queries:S.stats.q,correct:S.stats.ok,
      materials:S.mats[1],tonics:S.tonics,furniture:S.furniture?.chest||0,prepared:S.prepared||0,
      automatic:Q?.workDecision?.reason==='automatic'};
  });
  const automaticCraft=async(selector,cost,property,tab)=>{
    await visitContact(page,'bench');
    if(tab)await sheet(page).locator('[data-a=benchsection][data-id='+tab+']').click();
    const before=await snapshot();
    await sheet(page).locator(selector).click();
    await expect(query(page)).toContainText('Craft succeeded');
    await expect(query(page).locator('#sql')).toHaveCount(0);
    const after=await snapshot();
    expect(after[property]).toBeGreaterThan(before[property]);
    expect(after).toEqual({...before,[property]:after[property],materials:before.materials-cost,automatic:true});
    await finishQuery(page);
  };
  await automaticCraft('[data-a=craft][data-id=tonic]:not([data-variant])',5,'tonics','alchemy');
  await automaticCraft('[data-a=profession][data-id=chest]',6,'furniture');
  await automaticCraft('[data-a=profession][data-id=spellscroll]',3,'prepared');

  await visitContact(page,'bench');
  await sheet(page).locator('[data-a=benchsection][data-id=alchemy]').click();
  const before=await snapshot();
  await sheet(page).locator('[data-a=sqlwork]').first().click();
  await sheet(page).locator('[data-a=craft][data-id=tonic]:not([data-variant])').click();
  await expect(query(page)).toContainText('Optional SQL boost');
  await expect(query(page).locator('#sql')).toBeVisible();
  const answer=await page.evaluate(()=>({sql:__bw.Q.task.sql,teaching:__bw.Q.task.newTeaching}));
  expect(answer.teaching).toBe(true);
  await query(page).locator('#sql').fill(answer.sql);
  await run(page).click();
  await expect(query(page)).toContainText('Craft succeeded');
  const after=await snapshot();
  expect(after.learning).not.toEqual(before.learning);
  expect(after.history.history.at(-1)).toMatchObject({assisted:true,verdict:'correct',rpg:'success'});
  expect(after).toMatchObject({queries:before.queries+1,correct:before.correct+1,attempts:before.attempts,
    materials:before.materials-5,automatic:false});
  expect(errors).toEqual([]);
});


test('workshop kits · open both starter kits, brew with a field ingredient and upgrade at the supplier', async ({page}, info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  const account=saveFixture();
  Object.assign(account.worlds[0].slots[0],{
    gold:312, mats:{1:20}, tonics:0, farmGoods:{'specimen:plant-bladderwrack':1}
  });
  await page.addInitScript(({account,key})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },{account,key:saveKey});
  await page.goto('/index.html?visual_test=1');
  await enterSlot(page,0);

  const state=()=>page.evaluate(()=>{
    const {S,A}=__bw;
    const kit=id=>{
      const view=ProfessionInventory.view(S,A.world,id);
      return {tier:view.tier,tool:view.selection.tool?.id??null,
        carried:view.rows.filter(row=>row.ref.store==='tools').map(row=>row.ref.id),
        limits:[view.limits.tools,view.limits.supplies]};
    };
    const caseView=ProfessionInventory.view(S,A.world,'alchemy');
    return {gold:S.gold,salt:S.mats[1],specimen:S.farmGoods?.[WorkshopKits.specimen]||0,
      draughts:S.tonics,chests:S.furniture?.chest||0,
      displayedDraughts:caseView.rows.filter(row=>row.ref.store==='tonics').map(row=>row.count),
      alchemy:kit('alchemy'),crafting:kit('crafting')};
  });
  const panel=page.locator('#view');
  const kitBack=panel.getByRole('button',{name:'Back',exact:true});
  const close=sheet(page).getByRole('button',{name:'Close',exact:true});
  const chooseKit=id=>panel.locator('[data-a=professionkit][data-k='+id+']');
  const tab=id=>panel.locator('[data-a=professiontab][data-id='+id+']');
  const row=id=>panel.locator('[data-a=professionitem][data-id="'+id+'"]');
  const initial=await state();
  expect(initial).toMatchObject({gold:312,salt:20,specimen:1,draughts:0,alchemy:{tier:0},crafting:{tier:0}});

  await page.locator('#nav [data-t=bag]').click();
  await expect(chooseKit('alchemy')).toHaveAccessibleName(/ · Unowned$/);
  await expect(chooseKit('alchemy')).toHaveText('');
  await expect(chooseKit('crafting')).toHaveAccessibleName(/ · Unowned$/);
  await expect(chooseKit('crafting')).toHaveText('');
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await visitContact(page,'bench');
  const issued=await state();
  expect(issued).toEqual({...initial,
    alchemy:{tier:1,tool:'brewing-mortar',carried:['brewing-mortar'],limits:[1,4]},
    crafting:{tier:1,tool:'trade-hammer',carried:['trade-hammer'],limits:[1,4]}});
  await sheet(page).getByRole('button',{name:'Open Artisan’s Toolbox',exact:true}).click();
  await expect(panel.getByRole('heading',{name:'Artisan’s Toolbox',exact:true})).toBeVisible();
  await expect(row('active-trade-hammer')).toHaveText('Trade hammer');
  await tab('recipes').click();
  await row('chest').click();
  await expect(panel).toContainText('6 Salt Crystal');
  await expect(panel).toContainText('Crafted furnishings');
  await screenshot(page,info,'workshop-toolbox-pattern');

  async function submitWorkshop(draw){
    await expect(query(page).locator('#sql')).toBeVisible();
    await query(page).locator('#sql').fill(await page.evaluate(()=>__bw.Q.task.sql));
    await page.evaluate(draw=>{
      const native=Math.random;
      window.restoreWorkshopDraw=()=>{Math.random=native;};
      Math.random=()=>{
        const stack=new Error().stack||'';
        if(/\bdrawForgeOutcome\b/.test(stack))return draw;
        if(/\brunSharedForge\b/.test(stack))return .999999;
        if(/\brunSkillCraft\b/.test(stack))return draw;
        return native();
      };
    },draw);
    try {
      await run(page).click();
      await expect(query(page)).toContainText('Craft succeeded');
    } finally {
      await page.evaluate(()=>{window.restoreWorkshopDraw();delete window.restoreWorkshopDraw;});
    }
  }

  await panel.getByRole('button',{name:'Start work',exact:true}).click();
  await submitWorkshop(0);
  expect(await state()).toEqual({...issued,salt:14,chests:1});
  await finishQuery(page);
  await kitBack.click();
  await kitBack.click();
  await expect(sheet(page).getByRole('button',{name:'Open Artisan’s Toolbox',exact:true})).toBeVisible();

  await sheet(page).getByRole('button',{name:'Alchemy',exact:true}).click();
  await sheet(page).getByRole('button',{name:'Open Alchemist’s Case',exact:true}).click();
  await expect(panel.getByRole('heading',{name:'Alchemist’s Case',exact:true})).toBeVisible();
  await expect(row('active-brewing-mortar')).toHaveText('Brewing mortar');
  const specimen=row('farmGoods/specimen:plant-bladderwrack');
  await expect(specimen).toContainText('Bladderwrack ×1');
  await tab('recipes').click();
  await row('tonic-bladderwrack').click();
  await expect(panel).toContainText('4 Salt Crystal · 1 Bladderwrack');
  await expect(panel).toContainText(/1 batch(?:es)? from your supplies/);
  await screenshot(page,info,'workshop-bladderwrack-recipe');
  await panel.getByRole('button',{name:'Start work',exact:true}).click();
  await submitWorkshop(0);
  const brewed={...issued,salt:10,chests:1,specimen:0,draughts:1,displayedDraughts:[1]};
  expect(await state()).toEqual(brewed);
  await finishQuery(page);
  await kitBack.click();
  await tab('stock').click();
  await expect(specimen).toHaveCount(0);
  await expect(row('tonics/tonics')).toContainText('Healing Draught ×1');
  await kitBack.click();
  await expect(close).toBeVisible();
  await close.click();

  // Simulate a missing carried tool only. Loan, offers, payment and equip all
  // use the game's ordinary visible controls.
  await page.evaluate(()=>{
    const {S,A}=__bw;
    const context={actor:S,worldId:A.world};
    const ref=ProfessionInventory.view(S,A.world,'alchemy').selection.tool;
    const quote=ProfessionInventory.quote(context,{kind:'consume',ref,count:1});
    if(!ProfessionInventory.apply(context,quote).ok||!__bw.save())throw Error('Could not prepare a missing mortar');
  });
  const missing={...brewed.alchemy,tool:null,carried:[]};
  await visitContact(page,'bench');
  await sheet(page).getByRole('button',{name:'Alchemy',exact:true}).click();
  await expect(sheet(page)).toContainText('Brewing mortar · Workbench loan');
  expect(await state()).toEqual({...brewed,alchemy:missing});
  await close.click();

  const inspect=(name,price=150)=>sheet(page).getByRole('button',{name:name+', '+price+' gold',exact:true}).click();
  const buy=sheet(page).locator('[data-a=shopbuycommit]');
  for(const [label,kitId] of [['Alchemist’s Case','alchemy'],['Artisan’s Toolbox','crafting']]){
    await visitContact(page,'stallkeep');
    await inspect('Journeyman’s '+label);
    const capacity=sheet(page).getByRole('row').filter({has:page.getByRole('rowheader',{name:'Supply stacks'})});
    await expect(capacity.getByRole('cell')).toHaveText(['4','8']);
    await expect(buy).toHaveAccessibleName(/Buy for 150 gold/);
    const before=await state();
    await buy.click();
    await expect.poll(state).toEqual({...before,gold:before.gold-150,
      [kitId]:{...before[kitId],tier:2,limits:[2,8]}});
    await close.click();
  }

  await visitContact(page,'stallkeep');
  await inspect('Brewing mortar',12);
  const toolComparison=sheet(page).getByRole('row').filter({has:page.getByRole('rowheader',{name:'Tool',exact:true})});
  await expect(toolComparison.getByRole('cell')).toHaveText(['None equipped','Brewing mortar']);
  await expect(buy).toHaveAccessibleName(/Buy for 12 gold/);
  await buy.click();
  const equip=sheet(page).getByRole('button',{name:'Equip',exact:true});
  await expect(equip).toBeVisible();
  const purchased=await state();
  expect(purchased).toMatchObject({gold:0,alchemy:{tier:2,tool:null,carried:['brewing-mortar']}});
  await equip.click();
  await expect.poll(state).toEqual({...purchased,alchemy:{...purchased.alchemy,tool:'brewing-mortar'}});
  await close.click();

  await page.locator('#nav [data-t=bag]').click();
  await expect(chooseKit('alchemy')).toHaveAccessibleName(/ · Tier 2$/);
  await expect(chooseKit('alchemy')).toHaveText('');
  await expect(chooseKit('crafting')).toHaveAccessibleName(/ · Tier 2$/);
  await expect(chooseKit('crafting')).toHaveText('');
  await screenshot(page,info,'workshop-upgraded-kits');
  expect(errors).toEqual([]);
});
