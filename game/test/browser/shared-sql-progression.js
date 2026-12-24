const {test, expect} = require('@playwright/test');
const {fixtureAccount, fixtureCharacter} = require('./progression-fixture');
const {observeErrors, screenshot, waitForWorldRequests} = require('./flow');
const {clickWorld, speech} = require('./first-day-helper');
const {waitForSavedCharacter} = require('./intro-helper');
const {walk} = require('./dungeon-helper');
const {sessionPage, chooseWorld} = require('./session-ui');
const {registeredPage, registeredAction, selectRegisteredSection} = require('./menu-helpers');

const saveKey = 'brasswake.acct.v10';
const conceptId = 'sort';
const actorIds = ['shared-sql-smith', 'shared-sql-novice'];
const failureDebit = 3; // Fine gear costs six Circle I materials and spoils half on failure.
const contactRoutes = { bench: 'profession.workbench', stallkeep: 'shop.stallkeeper', farmnursery: 'services.town' };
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
  await sessionPage(page,'start.world').locator('[data-menu-action="session.play"][data-menu-target="'+actorIds[slot]+'"]').click();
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
  if (await nearby.isVisible()) {
    // Use the native mobile gesture. A traced WebKit mouse down/up pair
    // can span the game's 500ms hold boundary even with no requested delay.
    if (kind==='farmnursery' && test.info().project.use.hasTouch) await nearby.tap();
    else await nearby.click();
  } else await clickWorld(page, target.at, kind);
  const surface = registeredPage(page, contactRoutes[kind]);
  const conversation = registeredPage(page, 'dialogue.town').or(registeredPage(page, 'dialogue.story'));
  if (await conversation.isVisible()) {
    await speech(page);
    if (!await surface.isVisible()) await clickWorld(page, target.at, kind);
  }
  const service = registeredPage(page,'services.town');
  if(kind==='bench' && await service.isVisible())
    await service.getByRole('button',{name:'Open workbench',exact:true}).click();
  await expect(surface, target.name + ' opened its service').toBeVisible();
  return surface;
}

async function chooseRecipe(page, id, section = 'equipment') {
  const bench = registeredPage(page, 'profession.workbench');
  if (!await bench.isVisible()) await visitContact(page, 'bench');
  await selectRegisteredSection(bench, section, 'section');
  await registeredAction(bench, 'inspect', id).click();
  const review = registeredPage(page, 'profession.recipe');
  return {review, craft: registeredAction(review, 'run', id)};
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

  const nursery = await visitContact(page, 'farmnursery');
  await nursery.getByRole('button',{name:'Profession lessons and jobs',exact:true}).click();
  const board = registeredPage(page,'profession.curriculum');
  const circle = registeredPage(page,'profession.curriculum.circle');
  const practice = registeredPage(page,'profession.curriculum.query');
  const circleContext = async () => JSON.parse(await board.locator(
    'button[data-menu-action="curriculum.circle"]:visible').first().getAttribute('data-menu-target'))?.[3];
  const chooseContext = async profession => {
    const choices = board.locator('button[data-menu-action="curriculum.context"]:visible');
    await expect(choices.first()).toBeVisible();
    const target = await choices.evaluateAll((buttons,id) =>
      buttons.find(button => JSON.parse(button.dataset.menuTarget)[2] === id)?.dataset.menuTarget,profession);
    expect(target).toBeTruthy();
    await registeredAction(board,'curriculum.context',target).click();
    await expect.poll(circleContext).toBe(profession);
  };
  await chooseContext('farming');
  const group = await page.evaluate(id=>{
    const world=__bw.A.worlds[__bw.A.world];
    return Math.max(1,ProfessionLearning.catalog(world).find(group=>group.concepts.some(concept=>concept.id===id)).circle);
  },conceptId);
  const circleName='Circle '+['','I','II','III','IV','V','VI','VII','VIII'][group];
  await board.getByRole('button',{name:circleName,exact:true}).click();
  await circle.getByRole('button',{name:/Sorting rows · Learn/}).click();
  const question = await page.evaluate(()=>{
    const {task}=__bw.curriculumQuestion;
    return {concept:task.conceptId,table:task.datasetKey,profession:task.profession,sql:task.sql};
  });
  expect(question).toMatchObject({concept:conceptId,profession:'farming',table:'planting_orders'});
  await expect(practice).toContainText(/sort|order/i);
  await practice.getByRole('button',{name:'Try it',exact:true}).click();
  await practice.getByRole('textbox',{name:'SQL query'}).fill(question.sql);
  await practice.getByRole('button',{name:'Run',exact:true}).click();
  await expect(practice).toContainText('Correct query');
  const taught = await snapshot(page);
  expect(taught.introduced).toBe(true);
  expect(taught.totals.learned).toBe(1);
  expect(taught.events.filter(event => event.kind === 'learned')).toMatchObject([
    {actor: actorIds[0], profession: 'farming', targets: [conceptId]}
  ]);
  await practice.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(practice).toHaveCount(0);
  await circle.getByRole('button',{name:'Back',exact:true}).click();
  await expect.poll(circleContext).toBe('farming');
  await chooseContext('smith');
  await board.getByRole('button',{name:circleName,exact:true}).click();
  await expect(circle.getByRole('button',{name:/Sorting rows · Practice.*Introduced/})).toBeVisible();
  await expect(circle.getByRole('button',{name:/Sorting rows · Learn/})).toHaveCount(0);

  await page.reload();
  await enterSlot(page, 1);
  const noviceOffer = await chooseRecipe(page, 'uncommon');
  expect((await snapshot(page)).totals.learned).toBe(1);
  await expect(noviceOffer.craft).toBeDisabled();
  await expect(noviceOffer.review).toContainText(/Blacksmithing\s+8|8\s+Blacksmithing/i);
  await expect(query(page)).toBeHidden();

  await page.reload();
  await enterSlot(page, 0);
  const bench = await visitContact(page, 'bench');
  await expect(registeredAction(bench, 'inspect', 'uncommon')).toHaveAccessibleName(/\d+\s*%/);
  const {craft: fineGear} = await chooseRecipe(page, 'uncommon');
  await expect(fineGear).toBeEnabled();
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
    await expect(overview).toBeVisible();
  }
  const overview = registeredPage(page, 'ledger.progress');
  const circlePage = registeredPage(page, 'ledger.circle');
  const row = circle => registeredAction(overview, 'ledger.circle', 'circle-' + circle);
  const inlinePractice = registeredAction(circlePage, 'ledger.practice', 'select');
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
  await expect(overview.locator('[data-menu-row]')).toHaveCount(9);
  if(!desktop){
    const sizes=await overview.locator('.menu-ui-tabs button:visible').evaluateAll(tabs=>tabs.map(tab=>tab.getBoundingClientRect().height));
    expect(sizes).toHaveLength(4);
    expect(sizes.every(height=>height>=44)).toBe(true);
  }
  await expect(row(0)).toHaveAccessibleName(/Unattempted/);
  await row(0).click();
  await expect(circlePage.getByRole('heading',{name:'Circle 0 · Read columns',exact:true})).toBeVisible();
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
  const calculations=circlePage.locator('.menu-ui-workspace-disclosure');
  if (!(await calculations.evaluate(node=>node.open))) await calculations.locator('summary').click();
  await circlePage.locator('[data-a=masterychart]').click();
  await expect(circlePage.locator('canvas.mastery-trace')).toBeVisible();
  await circlePage.locator('.mastery-cell.mastery-current').click();
  await expect(circlePage.locator('.mastery-cell-detail')).toContainText('+20% bonus');
  await circlePage.locator('.mastery-grid-wrap').evaluate(chart=>chart.scrollIntoView({block:'center'}));
  await page.screenshot({path:info.outputPath('mastery-grid-'+info.project.name+'.png')});
  await circlePage.getByRole('button',{name:'Back',exact:true}).click();
  await expect(row(0)).toBeFocused();
  await expect(row(0)).toHaveAccessibleName(/100% automatic.*Mastered/);
  await overview.getByRole('heading',{name:'Ledger',exact:true}).evaluate(heading=>heading.scrollIntoView({block:'center'}));
  await page.screenshot({path:info.outputPath('mastery-overview-'+info.project.name+'.png')});
  if(!desktop){
    await page.setViewportSize({width:720,height:390});
    await row(0).click();
    if (!(await calculations.evaluate(node=>node.open))) await calculations.locator('summary').click();
    await expect(circlePage.locator('canvas.mastery-trace')).toBeVisible();
    await circlePage.locator('.mastery-grid-wrap').evaluate(chart=>chart.scrollIntoView({block:'center'}));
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
  await chooseWorld(page,1);
  // Selecting a slot prepares its world in place. Use the character entry
  // contract, then check the active identity before checking mastery isolation.
  const other=registeredAction(sessionPage(page,'start.world'),'session.play','mara-other');
  await expect(other).toHaveRole('button');
  await expect(other).toHaveAccessibleName(/^Other Mara/);
  await other.click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.A.world,__bw.S.uid])).toEqual([1,'mara-other']);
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
  const recipe = registeredPage(page, 'profession.recipe');
  const bench = registeredPage(page, 'profession.workbench');
  const boost = registeredAction(bench, 'toggle-boost', 'workbench-boost');
  const boostedRow = registeredAction(bench, 'inspect', 'uncommon');
  async function returnToBench() {
    if (await recipe.isVisible()) await recipe.getByRole('button',{name:'Back',exact:true}).click();
    if (!await bench.isVisible()) await visitContact(page,'bench');
  }
  async function forge(){
    if (await recipe.isVisible()) return registeredAction(recipe, 'run', 'uncommon');
    return (await chooseRecipe(page, 'uncommon')).craft;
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

  await returnToBench();
  await boost.click();
  await expect(boost).toHaveAttribute('aria-pressed','true');
  await expect(boost).toHaveText('SQL Boost');
  await expect(boostedRow).toHaveAccessibleName(/SQL boost \+20% success chance/);
  expect.soft(await boostedRow.getAttribute('data-sql-bonus')).toBe('20');
  expect.soft(await boostedRow.evaluate(node=>getComputedStyle(node,'::before').animationName)).toBe('sql-gold-sheen');
  if(info.project.name!=='desktop-chromium')await page.setViewportSize({width:390,height:720});
  await page.screenshot({path:info.outputPath('sql-work-armed-'+info.project.name+'.png')});
  craft=await forge();
  await craft.click();
  await expect(query(page)).toContainText('Optional SQL boost');
  const decision=()=>page.evaluate(()=>({receipt:__bw.Q.workDecision.receipt,
    bonus:__bw.Q.workDecision.bonusPercent,solution:__bw.Q.task.sql}));
  const first=await decision();
  expect(first.bonus).toBe(20);
  await registeredPage(page,'profession.activity').getByRole('button',{name:'Back',exact:true}).click();
  const discard=page.getByRole('alertdialog',{name:'Leave this SQL activity?'});
  await discard.getByRole('button',{name:'Leave',exact:true}).click();
  await expect(query(page)).toBeHidden();
  await returnToBench();
  await expect(boost).toHaveAttribute('aria-pressed','true');
  await expect(boostedRow).toHaveAccessibleName(/SQL boost \+20% success chance/);
  craft=await forge();
  await craft.click();
  expect(await decision()).toEqual(first);
  await query(page).locator('#sql').fill(first.solution);
  await run(page).click();
  await expect(query(page)).toContainText('Craft succeeded');
  await expect(query(page)).toContainText('SQL boost');
  expect(await tally()).toMatchObject({materials:before.materials-12,count:26,questions:before.questions+1,gear:before.gear+2});
  await finishQuery(page);
  await returnToBench();
  await expect(boost).toHaveAttribute('aria-pressed','false');
  await expect(boostedRow).not.toHaveAccessibleName(/SQL boost/);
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
  const bench = registeredPage(page, 'profession.workbench');
  const recipe = registeredPage(page, 'profession.recipe');
  async function returnToBench() {
    if (await recipe.isVisible()) await recipe.getByRole('button',{name:'Back',exact:true}).click();
    if (!await bench.isVisible()) await visitContact(page, 'bench');
  }
  const automaticCraft=async(id,cost,property,section)=>{
    await returnToBench();
    const {craft} = await chooseRecipe(page, id, section);
    const before=await snapshot();
    await craft.click();
    await expect(query(page)).toContainText('Craft succeeded');
    await expect(query(page).locator('#sql')).toHaveCount(0);
    const after=await snapshot();
    expect(after[property]).toBeGreaterThan(before[property]);
    expect(after).toEqual({...before,[property]:after[property],materials:before.materials-cost,automatic:true});
    await finishQuery(page);
  };
  await automaticCraft('tonic',5,'tonics','alchemy');
  await automaticCraft('chest',6,'furniture');
  await automaticCraft('spellscroll',3,'prepared');

  await returnToBench();
  await selectRegisteredSection(bench, 'alchemy', 'section');
  const before=await snapshot();
  await bench.getByRole('button', {name: /SQL boost/i}).click();
  await (await chooseRecipe(page, 'tonic', 'alchemy')).craft.click();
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
  const bag = registeredPage(page, 'bag.items');
  const kitPage = registeredPage(page, 'bag.kit');
  const panel = registeredPage(page, 'bag.item');
  const bench = registeredPage(page, 'profession.workbench');
  const kitBack = kitPage.getByRole('button', {name: 'Back', exact: true});
  const close = surface => surface.getByRole('button', {name: 'Close', exact: true});
  const chooseKit = id => bag.locator('.menu-inventory-slot[data-menu-row=' + JSON.stringify(id) + ']');
  const tab = id => registeredAction(kitPage, 'bag.kitTab', id);
  const row = (group, id) => registeredAction(kitPage, 'bag.inspect', JSON.stringify([group, id]));
  const tool = id => row('tools', 'tools/' + id);
  const recipe = id => row('work', id).and(kitPage.locator('.menu-ui-row-main'));
  const initial=await state();
  expect(initial).toMatchObject({gold:312,salt:20,specimen:1,draughts:0,alchemy:{tier:0},crafting:{tier:0}});

  await page.locator('#nav [data-t=bag]').click();
  await expect(chooseKit('alchemy')).toHaveAccessibleName(/ · Unowned$/);
  await expect(chooseKit('alchemy')).toHaveText('');
  await expect(chooseKit('crafting')).toHaveAccessibleName(/ · Unowned$/);
  await expect(chooseKit('crafting')).toHaveText('');
  await close(bag).click();
  await visitContact(page,'bench');
  const issued=await state();
  expect(issued).toEqual({...initial,
    alchemy:{tier:1,tool:'brewing-mortar',carried:['brewing-mortar'],limits:[1,4]},
    crafting:{tier:1,tool:'trade-hammer',carried:['trade-hammer'],limits:[1,4]}});
  await bench.getByRole('button',{name:'Open Artisan’s Toolbox',exact:true}).click();
  await expect(kitPage.getByRole('heading',{name:'Artisan’s Toolbox',exact:true})).toBeVisible();
  await expect(tool('trade-hammer')).toHaveAccessibleName('Trade hammer · Quantity 1 · Equipped');
  await expect(tool('trade-hammer')).toHaveAttribute('aria-pressed','true');
  await tab('recipes').click();
  await recipe('chest').click();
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
  await expect(kitPage.or(panel)).toHaveCount(0);
  await visitContact(page,'bench');
  await expect(bench.getByRole('button',{name:'Open Artisan’s Toolbox',exact:true})).toBeVisible();

  async function openAlchemy() {
    await selectRegisteredSection(bench, 'alchemy', 'section');
    await bench.getByRole('button',{name:'Open Alchemist’s Case',exact:true}).click();
    await expect(kitPage.getByRole('heading',{name:'Alchemist’s Case',exact:true})).toBeVisible();
  }
  await openAlchemy();
  await expect(tool('brewing-mortar')).toHaveAccessibleName('Brewing mortar · Quantity 1 · Equipped');
  await expect(tool('brewing-mortar')).toHaveAttribute('aria-pressed','true');
  const specimen = row('shared', 'farmGoods/specimen:plant-bladderwrack');
  await expect(specimen).toHaveAccessibleName(/Bladderwrack.*Quantity 1/);
  await tab('recipes').click();
  await recipe('tonic-bladderwrack').click();
  await expect(panel).toContainText('4 Salt Crystal · 1 Bladderwrack');
  await expect(panel).toContainText(/1 batch(?:es)? from your supplies/);
  await screenshot(page,info,'workshop-bladderwrack-recipe');
  await panel.getByRole('button',{name:'Start work',exact:true}).click();
  await submitWorkshop(0);
  const brewed={...issued,salt:10,chests:1,specimen:0,draughts:1,displayedDraughts:[1]};
  expect(await state()).toEqual(brewed);
  await finishQuery(page);
  await expect(kitPage.or(panel)).toHaveCount(0);
  await visitContact(page,'bench');
  await openAlchemy();
  await expect(specimen).toHaveCount(0);
  await expect(row('supplies', 'tonics/tonics')).toHaveAccessibleName(/Healing Draught.*Quantity 1/);
  await kitBack.click();
  await expect(close(bench)).toBeVisible();
  await close(bench).click();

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
  await selectRegisteredSection(bench, 'alchemy', 'section');
  await expect(bench).toContainText('Brewing mortar · Workbench loan');
  expect(await state()).toEqual({...brewed,alchemy:missing});
  await close(bench).click();

  const supplies = registeredPage(page, 'shop.workshop-supplies');
  const offer = registeredPage(page, 'shop.offer');
  const buy = offer.getByRole('button', {name: 'Buy', exact: true});
  const backToSupplies = offer.getByRole('button', {name: 'Back', exact: true});
  async function openSupplier() {
    const shop = await visitContact(page, 'stallkeep');
    await selectRegisteredSection(shop, 'services', 'section');
    await shop.getByRole('button', {name: 'Workshop supplies', exact: true}).click();
  }
  for(const [label,kitId] of [['Alchemist’s Case','alchemy'],['Artisan’s Toolbox','crafting']]){
    await openSupplier();
    await registeredAction(supplies, 'inspect', kitId + '-tier-2').click();
    await expect(offer.getByRole('heading', {name: 'Journeyman’s ' + label, exact: true})).toBeVisible();
    await expect(offer).toContainText('Supply stacks 4 → 8');
    await expect(offer.locator('.menu-ui-dock')).toContainText(/150/);
    await expect(buy).toBeEnabled();
    const before=await state();
    await buy.click();
    await expect.poll(state).toEqual({...before,gold:before.gold-150,
      [kitId]:{...before[kitId],tier:2,limits:[2,8]}});
    await expect(buy).toHaveCount(0);
    await backToSupplies.click();
    await close(supplies).click();
  }

  await openSupplier();
  await registeredAction(supplies, 'inspect', 'brewing-mortar').click();
  await expect(offer).toContainText('Tool None equipped → Brewing mortar');
  await expect(offer.locator('.menu-ui-dock')).toContainText(/12/);
  await expect(buy).toBeEnabled();
  await buy.click();
  await expect(buy).toHaveCount(0);
  await backToSupplies.click();
  const equip=supplies.getByRole('button',{name:'Equip tool',exact:true});
  await expect(equip).toBeVisible();
  const purchased=await state();
  expect(purchased).toMatchObject({gold:0,alchemy:{tier:2,tool:null,carried:['brewing-mortar']}});
  await equip.click();
  await expect.poll(state).toEqual({...purchased,alchemy:{...purchased.alchemy,tool:'brewing-mortar'}});
  await close(supplies).click();

  await page.locator('#nav [data-t=bag]').click();
  await expect(chooseKit('alchemy')).toHaveAccessibleName(/ · Tier 2$/);
  await expect(chooseKit('alchemy')).toHaveText('');
  await expect(chooseKit('crafting')).toHaveAccessibleName(/ · Tier 2$/);
  await expect(chooseKit('crafting')).toHaveText('');
  await screenshot(page,info,'workshop-upgraded-kits');
  expect(errors).toEqual([]);
});
