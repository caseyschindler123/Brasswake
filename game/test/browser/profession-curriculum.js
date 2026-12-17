const {test, expect} = require('@playwright/test');
const {registeredPage,registeredAction,closeRegisteredPage,selectRegisteredSection} = require('./menu-helpers');
const {sessionPage,returnToCharacters,chooseWorld} = require('./session-ui');
const {writeFile} = require('node:fs/promises');
const {fixtureAccount, fixtureCharacter} = require('./progression-fixture');
const {observeErrors, screenshot} = require('./flow');
const {clickWorld, speech} = require('./first-day-helper');
const {waitForSavedCharacter} = require('./intro-helper');
const {walk} = require('./dungeon-helper');
const coverage = require('../fixtures/profession-curriculum/coverage.json');

const SHEET = '#sheet';
const QUERY = '#enc';
const book = page => page.locator(SHEET);
const ordinaryEncounter = page => page.locator(QUERY+':visible');
const board = page => registeredPage(page,'profession.curriculum');
const circlePage = page => registeredPage(page,'profession.curriculum.circle');
const professionQuery = page => registeredPage(page,'profession.curriculum.query');
const encounter = page => ordinaryEncounter(page).or(professionQuery(page));
const finished = page => ordinaryEncounter(page).locator('.q-foot [data-a=qleave]').or(
  professionQuery(page).getByRole('button',{name:'Continue',exact:true})
);
const feedback = page => ordinaryEncounter(page).locator('#q-out').or(professionQuery(page).getByRole('alert'));
const actorNames = ['Mara Northwind', 'Rowan Keeper of the Quayside Records', 'Mara Northwind'];
const uids = ['curriculum-mara', 'curriculum-rowan', 'curriculum-other-mara'];

async function recordProof(info, name, data) {
  const file = info.outputPath(name + '.json');
  await writeFile(file, JSON.stringify(data, null, 2) + '\n');
  await info.attach(name, {path: file, contentType: 'application/json'});
}

function household() {
  const account = fixtureAccount();
  const crafter = {path: 'crafter', gold: 60, look: 6, mats: {1: 12}, pages: {c1: 1},
    seen: {hero: 1, ledger: 1, shop: 1, bag: 1}};
  account.worlds[0].main = account.worlds[0].cur = 0;
  account.worlds[1].main = account.worlds[1].cur = 0;
  account.worlds[0].slots[0] = fixtureCharacter({...crafter, name: actorNames[0], uid: uids[0]});
  account.worlds[0].slots[1] = fixtureCharacter({...crafter, name: actorNames[1], uid: uids[1], gold: 23});
  account.worlds[1].slots[0] = fixtureCharacter({...crafter, name: actorNames[2], uid: uids[2], gold: 7});
  return account;
}

async function play(page, slot, uid) {
  await registeredAction(sessionPage(page,'start.world'),'session.play',uid).click();
  await waitForSavedCharacter(page);
  const ready = await page.evaluate(() => ({
    uid: __bw.S?.uid,
    playable: !!(Scene.pos() && !Scene.debug().map.pending && Engine.runRead('SELECT 1').rows?.length),
  }));
  expect(ready).toEqual({uid, playable: true});
}

async function boot(page) {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({contentType: 'text/css', body: ''}));
  await page.addInitScript(account => {
    const save = 'brasswake.acct.v10';
    if (!localStorage.getItem(save)) localStorage.setItem(save, JSON.stringify(account));
    localStorage.setItem('brasswake.sound', JSON.stringify({mu: 0, fx: 0}));
  }, household());
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout: 45000});

  await play(page, 0, uids[0]);
  expect(await page.evaluate(() => ({v: __bw.A.v, region: Scene.region(), hall: Scene.inHall(),
    level: CharacterLevels.view(__bw.S).level, bosses: Object.keys(__bw.S.boss || {}), homes: (__bw.S.homes || []).length})))
    .toEqual({v: 10, region: 1, hall: 0, level: 1, bosses: [], homes: 0});
}

async function visitContact(page, kind) {
  const target = await page.evaluate(kind => {
    const [x, y] = Scene.pos();
    const candidates = Scene.ents().filter(entity => entity.kind === kind && entity.r === 1 && !entity.hidden);
    candidates.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    const actor = candidates[0];
    if (!actor) throw Error('Missing public Tallyport contact ' + kind);
    return {id: actor.id, at: [actor.x, actor.y], name: actor.name, kind};
  }, kind);
  const stats = {steps: 0, fullSurfaceJourney: true};
  await walk(page, target.at, stats, true);
  const nearby = page.locator('#world-contact');
  const namedContact = nearby.and(page.getByRole('button', {name: target.name, exact: true}));
  if (kind === 'farmnursery' || kind === 'stallkeep') {
    // Nearby adventurers can overlap the nursery's label. Approach from a
    // different open side when the contextual button names someone else.
    const sides = await page.evaluate(([x, y]) => {
      const {map, movementClear} = Scene.debug(), here = Scene.pos();
      return [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]].filter(([a, b]) => {
        const tile = b * map.w + a;
        return (a !== here[0] || b !== here[1]) && !map.solid[tile] && !map.occ.has(tile) && movementClear(a, b, x, y);
      });
    }, target.at);
    for (const side of [null, ...sides]) {
      if (side) await walk(page, side, stats, false);
      if (!await namedContact.isVisible()) continue;
      await namedContact.click();
      const surface = registeredPage(page,kind==='farmnursery'?'services.town':'shop.stallkeeper');
      if (await surface.isVisible()) break;
      const dialogue = registeredPage(page,'dialogue.story').or(registeredPage(page,'town.dialogue'));
      if (await dialogue.isVisible()) await closeRegisteredPage(dialogue);
      if (await page.locator('#say').isVisible()) await speech(page);
    }
  } else if (await namedContact.isVisible()) await namedContact.click();
  else await clickWorld(page, target.at, kind);
  const id={farmnursery:'services.town',bench:'services.town',farmmarket:'market',stallkeep:'shop.stallkeeper'}[kind];
  if(id)await expect(registeredPage(page,id),'The normal contact interaction opened the '+target.name+' service').toBeVisible();
  else await expect(book(page),'The normal contact interaction opened the '+target.name+' service').toBeVisible();
  expect(await page.evaluate(() => Scene.inHall())).toBe(0);
  return {...target, walkedSteps: stats.steps};
}

async function dismissCoach(page) {
  const coach = page.locator('[data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
}

async function dismissSheet(page) {
  if (await book(page).isVisible()) await book(page).locator('.sheet-x').click();
  await expect(book(page)).toBeHidden();
}

async function leaveJob(page) {
  if (await professionQuery(page).isVisible()) {
    const button = professionQuery(page).getByRole('button',{name:/^(Continue|Back)$/});
    await button.first().click();
    await expect(professionQuery(page)).toHaveCount(0);
    if (await circlePage(page).isVisible()) {
      const focus = circlePage(page).locator('button[data-menu-action="curriculum.task"]:focus');
      await expect(focus,'Closing SQL restores the selected lesson').toBeVisible();
      await circlePage(page).getByRole('button',{name:'Back',exact:true}).click();
    }
    if (await board(page).isVisible()) await closeRegisteredPage(board(page));
    if (await registeredPage(page,'services.town').isVisible()) await closeRegisteredPage(registeredPage(page,'services.town'));
    for (const id of ['market','shop.stallkeeper']) {
      const contact = registeredPage(page,id);
      if (await contact.isVisible()) await closeRegisteredPage(contact);
    }
    return;
  }
  const leave = ordinaryEncounter(page).locator('.q-foot [data-a=qleave], .q-head [data-a=qleave]').last();
  await expect(leave).toBeEnabled();
  await leave.click();
  await expect(ordinaryEncounter(page)).toBeHidden();
}

async function submit(page, sql) {
  if (await professionQuery(page).isVisible()) {
    await professionQuery(page).getByRole('textbox',{name:'SQL query'}).fill(sql);
    await professionQuery(page).getByRole('button',{name:'Run',exact:true}).click();
    return;
  }
  await ordinaryEncounter(page).locator('#sql').fill(sql);
  await ordinaryEncounter(page).locator('#kb [data-fn=run]').click();
}

async function history(page, concept) {
  return page.evaluate(id => {
    const state = __bw.A.learningHistory;
    return {world: __bw.A.world, actor: __bw.S.uid, startedAt: state?.startedAt,
      recent: (state?.history || []).filter(row => row.targets?.includes(id)),
      summary: LearningHistory.concept(state, id).totals,
      readiness: __bw.A.learning.evidence[id] || null,
      introduced: __bw.A.learning.introduced[id] === true};
  }, concept);
}

async function currentTask(page) {
  return page.evaluate(() => {
    const {task, kind='curriculum', owner, world} = __bw.curriculumQuestion || __bw.Q;
    return {mode: task.presentation, profession: task.profession, concept: task.conceptId, table: task.tables[0],
      related: task.tables[1], sql: task.sql, kind: task.kind, route: task.access?.route, owner: owner.uid,
      workshop: kind, world, circle: task.circle, datasetKey: task.datasetKey};
  });
}

async function selectContext(page, profession) {
  await expect(board(page)).toBeVisible();
  const choices = board(page).locator('button[data-menu-action="curriculum.context"]:visible');
  if (!await choices.count()) return;
  const target = await choices.evaluateAll((buttons,id) =>
    buttons.find(button => JSON.parse(button.dataset.menuTarget)[2] === id)?.dataset.menuTarget,profession);
  expect(target, 'This instructor offers ' + profession).toBeTruthy();
  await registeredAction(board(page),'curriculum.context',target).click();
}

async function openBoard(page, kind = 'farmnursery') {
  const contact = await visitContact(page, kind);
  const surface = {farmmarket:'market',stallkeep:'shop.stallkeeper'}[kind] || 'services.town';
  if(kind==='farmmarket'||kind==='stallkeep')await registeredAction(registeredPage(page,surface),'section','services').click();
  const host=registeredPage(page,surface);
  const entry = host.getByRole('button', {name: 'Profession lessons and jobs', exact: true});
  await expect(entry, contact.name + ' offers the profession SQL board within normal reach').toBeVisible();
  await entry.click();
  return contact;
}

async function offer(page, profession, concept, mode = 'ordinary') {
  const circle = await page.evaluate(id => {
    const world = __bw.A.worlds[__bw.A.world];
    return Math.max(1, ProfessionLearning.catalog(world).find(group => group.concepts.some(concept => concept.id === id)).circle);
  },concept);
  const label = ['','I','II','III','IV','V','VI','VII','VIII'][circle];
  const circleButton = board(page).getByRole('button',{name:'Circle ' + label,exact:true});
  await expect(circleButton).toBeVisible();
  await selectContext(page,profession);
  const binding = () => circleButton.getAttribute('data-menu-target');
  await expect.poll(async () => JSON.parse(await binding())?.[3], {
    message: 'The Circle opens in the requested ' + profession + ' context'
  }).toBe(profession);
  await registeredAction(board(page),'curriculum.circle',await binding()).click();
  const option = circlePage(page).locator('button[data-menu-action="curriculum.task"]').filter({visible:true});
  const id = await option.evaluateAll((choices,request) => choices.find(choice => {
    const action=JSON.parse(choice.dataset.menuTarget)[2];
    return action.concept===request.concept && action.mode===request.mode;
  })?.dataset.menuTarget,{concept,mode});
  expect(id,'The selected Circle offers this lesson and mode').toBeTruthy();
  await registeredAction(circlePage(page),'curriculum.task',id).click();
  await expect(professionQuery(page)).toBeVisible();
  const task = await currentTask(page);
  expect(task.profession, 'The opened lesson uses the selected practice context').toBe(profession);
  return task;
}

async function ledger(page, concept) {
  await page.locator('#nav [data-t=ledger]').click();
  await dismissCoach(page);
  const root=registeredPage(page,'ledger.progress');
  await selectRegisteredSection(root,'lessons','ledger.section');
  await registeredAction(root,'open.ledger.lessons.reader',concept).click();
  await registeredAction(registeredPage(page,'ledger.lessons.reader'),'open.ledger.lessons.history','history').click();
  const report=registeredPage(page,'ledger.lessons.history');
  await expect(report).toBeVisible();
  return report;
}
async function returnCharacters(page) {
  const report=registeredPage(page,'ledger.lessons.history');
  if(await report.isVisible())await closeRegisteredPage(report);
  await dismissSheet(page);
  await returnToCharacters(page);
}

test('profession curriculum · Tallyport customer counter offers all trades without a campaign clear', async ({page}, info) => {
  test.setTimeout(160000);
  const errors = observeErrors(page);
  await boot(page);
  let contact = await openBoard(page);
  expect(contact.walkedSteps).toBeGreaterThan(0);
  const evidence = [];
  for (const profession of Object.keys(coverage.professionSkills)) {
    await expect(board(page).locator('button[data-menu-action="curriculum.context"]:visible').first()).toBeVisible();
    const task = await offer(page, profession, 'transaction');
    expect(task, profession).toMatchObject({mode: 'ordinary', profession, concept: 'transaction', circle: 8,
      kind: 'dml', route: 'customer-service', owner: uids[0], world: 0});
    expect(await page.evaluate(() => Scene.region())).toBe(1);
    await expect(professionQuery(page).getByText(/(?:practice|disposable) copy/)).toBeVisible();
    await expect(encounter(page).locator('[data-lesson-example], .first-technique')).toHaveCount(0);
    expect((await history(page, 'transaction')).introduced).toBe(false);
    evidence.push({profession, datasetKey: task.datasetKey, host: contact.id || contact.kind + ':' + contact.at.join(','), route: task.route});
    if (profession === 'cartography') {
      await submit(page, task.sql);
      await expect(finished(page)).toBeVisible();
      expect((await history(page, 'transaction')).recent.at(-1)).toMatchObject({
        actor: uids[0], profession: 'cartography', role: 'ordinary', verdict: 'correct',
        assisted: false, demonstrated: ['transaction']
      });
    }
    await leaveJob(page);
    if (profession !== 'cartography') contact = await openBoard(page);
  }
  expect(new Set(evidence.map(row => row.datasetKey)).size).toBe(13);
  await recordProof(info, 'profession-counter-coverage', evidence);
  expect(errors).toEqual([]);
});


async function assignment(page) {
  return page.evaluate(() => __bw.S.curriculumPractical ? structuredClone(__bw.S.curriculumPractical) : null);
}

async function materialState(page) {
  return page.evaluate(() => ({xp: __bw.S.progression.xp, material: __bw.S.mats[1] || 0,
    items: __bw.S.inv.map(item => item.id), gold: __bw.S.gold}));
}

// Fix only the next live workbench random draw. The public bench, editor,
// material debit, item creation, XP and practice settlement all run as usual.
async function workbenchRoll(page, draw) {
  await page.evaluate(draw => {
    const previous = Math.random;
    window.proofWorkbenchRoll = {count: 0, clear: () => { Math.random = previous; }};
    Math.random = () => {
      if (!window.proofWorkbenchRoll.count && /\bdrawForgeOutcome\b/.test(new Error().stack || '')) {
        window.proofWorkbenchRoll.count++;
        Math.random = previous;
        return draw;
      }
      return previous();
    };
  }, draw);
}

async function nativeForge(page, rollsHigh) {
  await visitContact(page, 'bench');
  await registeredPage(page,'services.town').getByRole('button',{name:'Open workbench',exact:true}).click();
  const craft = registeredAction(registeredPage(page,'profession.workbench'),'inspect','uncommon');
  await expect(craft).toBeEnabled();
  await craft.click();
  await registeredAction(registeredPage(page,'profession.recipe'),'run','uncommon').click();
  await expect(encounter(page)).toBeVisible();
  const sql = await page.evaluate(() => __bw.Q.task.sql);
  await workbenchRoll(page, rollsHigh ? .999999 : 0);
  try {
    await submit(page, sql);
    await expect(finished(page)).toBeVisible();
  } finally {
    const count = await page.evaluate(() => {
      const roll = window.proofWorkbenchRoll;
      roll.clear();
      delete window.proofWorkbenchRoll;
      return roll.count;
    });
    expect(count).toBe(1);
  }
  await leaveJob(page);
  await closeRegisteredPage(registeredPage(page,'profession.recipe'));
}

test('issued workshop order keeps escrow and issued quantities through registered SQL and return', async ({page},info) => {
  test.setTimeout(90000);
  const errors = observeErrors(page);
  await boot(page);
  const orderId = await page.evaluate(() => {
    const {A,S} = __bw, world = A.worlds[A.world];
    S.sk.smith = 100;
    const orders = world.advancementOrders ||= AdvancementOrders.fresh();
    const order = AdvancementOrders.accept(orders,'fittings',S,
      {recipient:S.uid,skill:'smith',skillTier:1,levelTier:1},world.farm?.time ?? 0,8,0,true);
    if (!order) throw Error('The smith could not accept the issued fittings order.');
    __bw.save();
    return order.id;
  });
  await visitContact(page,'bench');
  const services = registeredPage(page,'services.town');
  const issued = registeredPage(page,'profession.issued');
  await services.getByRole('button',{name:'Issued workshop order',exact:true}).click();
  await expect(issued.getByRole('heading',{name:'Matched equipment issue'})).toBeVisible();
  await issued.getByRole('button',{name:'Back',exact:true}).click();
  await services.getByRole('button',{name:'Open workbench',exact:true}).click();
  await registeredAction(registeredPage(page,'profession.workbench'),'inspect','uncommon:sponsored').click();
  const review = registeredPage(page,'profession.recipe');
  await expect(review.getByRole('button',{name:'Review issued materials',exact:true})).toBeEnabled();
  await registeredAction(review,'run','uncommon:sponsored').click();
  const recipe = issued.locator('button[data-menu-action="curriculum.craft"]');
  await expect(issued.getByRole('heading',{name:'Matched equipment issue'})).toBeVisible();
  await expect(recipe).toContainText('0 / 2 complete · 24 issued materials');
  const settlement = () => page.evaluate(() => {
    const {A,S} = __bw, order = A.worlds[A.world].advancementOrders.active[S.uid];
    return {id:order.id, units:order.sponsor.uncommon, escrow:order.escrow, attempts:order.sponsorAttempts,
      gold:S.gold, material:S.mats[1], items:S.inv.map(item => item.id)};
  });
  const initial = await settlement();
  await recipe.click();
  await expect(professionQuery(page)).toBeVisible();
  const task = await currentTask(page);
  expect(task).toMatchObject({profession:'smith',mode:'ordinary',owner:uids[0]});
  await submit(page,'SELECT FROM');
  await expect(professionQuery(page).getByRole('alert')).toContainText('SQL error');
  expect(await settlement()).toEqual(initial);
  await page.evaluate(() => {
    const previous = Math.random;
    window.restoreIssuedRoll = () => { Math.random=previous; };
    Math.random = () => /settleIssuedQuestion/.test(new Error().stack || '') ? 0 : previous();
  });
  try { await submit(page,task.sql); }
  finally { await page.evaluate(() => { window.restoreIssuedRoll(); delete window.restoreIssuedRoll; }); }
  await expect(professionQuery(page)).toContainText('Work accepted');
  await professionQuery(page).getByRole('button',{name:'Continue',exact:true}).click();
  await expect(recipe).toContainText('1 / 2 complete · 18 issued materials');
  await expect(recipe).toBeFocused();
  const settled = await settlement();
  const [receipt] = settled.attempts;
  expect(settled).toEqual({...initial,id:orderId,units:18,attempts:[receipt],escrow:[{id:receipt,recipe:'uncommon'}]});
  await screenshot(page,info,'issued-workbench-return');
  await closeRegisteredPage(issued);
  expect(await settlement()).toEqual(settled);
  expect(errors).toEqual([]);
});

test('profession curriculum · a correct workbench query can fail the craft and leave its practical assignment open', async ({page}, info) => {
  test.setTimeout(160000);
  const errors = observeErrors(page);
  await boot(page);
  await openBoard(page, 'bench');
  const project = await offer(page, 'smith', 'outer', 'practical');
  expect(project).toMatchObject({profession: 'smith', mode: 'practical', concept: 'outer'});
  await submit(page, equivalentOuter(project));
  await expect(feedback(page)).toContainText('The records match');
  expect(await assignment(page)).toBeNull();
  expect((await history(page, 'outer')).recent.at(-1)).toMatchObject({role: 'practical', verdict: 'partial', demonstrated: []});
  await submit(page, project.sql);
  await expect(finished(page)).toBeVisible();
  expect(await assignment(page)).toMatchObject({profession: 'smith', concept: 'outer', earned: false});
  await leaveJob(page);

  const before = await materialState(page);
  await nativeForge(page, true);
  const spoiled = await materialState(page);
  expect(spoiled.xp).toBe(before.xp);
  expect(spoiled.items).toEqual(before.items);
  expect(spoiled.material).toBeLessThan(before.material);
  expect(await assignment(page)).toMatchObject({profession: 'smith', concept: 'outer', earned: false});
  expect((await history(page, 'outer')).summary.practiced).toBe(0);
  const wrongOutcome = await page.evaluate(() => __bw.A.learningHistory.history.filter(record =>
    record.profession === 'smith' && record.activity === 'craft' && record.rpg === 'failure'));
  expect(wrongOutcome.length).toBeGreaterThan(0);
  expect(wrongOutcome.at(-1)).toMatchObject({actor: uids[0], verdict: 'correct', rpg: 'failure'});
  const report=await ledger(page, wrongOutcome.at(-1).targets[0]);
  await expect(report).toContainText('1 unsuccessful actions');
  await closeRegisteredPage(report);

  await nativeForge(page, false);
  const completed = await materialState(page);
  expect(completed.xp).toBeGreaterThan(before.xp);
  expect(completed.items.length).toBe(before.items.length + 1);
  expect(await assignment(page)).toMatchObject({profession: 'smith', concept: 'outer', earned: true,
    completedActivity: 'craft'});

  const desk = await openBoard(page, 'bench');
  await board(page).getByRole('button',{name:'Submit physical work',exact:true}).click();
  expect(await assignment(page)).toBeNull();
  const practiced = await history(page, 'outer');
  expect(practiced.summary.practiced).toBe(1);
  expect(practiced.recent.at(-1)).toMatchObject({kind: 'practiced', actor: uids[0], profession: 'smith', activity: 'craft'});
  await recordProof(info, 'workbench-outcomes', {desk, before, spoiled, completed,
    failedReceipt: wrongOutcome.at(-1), practicalReceipt: practiced.recent.at(-1)});
  expect(errors).toEqual([]);
});

test('profession curriculum · effective mana or stamina recovery fulfills an Arcane guided job once', async ({page}) => {
  test.setTimeout(150000);
  const errors = observeErrors(page);
  await boot(page);
  const recover = page.locator('#combat-bar [data-a=combatbegin][data-id=recover]');
  const result = page.locator('#combat-result');

  async function takeJob() {
    await openBoard(page);
    const job = await offer(page, 'arcane', 'select', 'practical');
    await submit(page, job.sql);
    await expect(encounter(page)).toContainText('Query complete');
    await leaveJob(page);
    const project = await assignment(page);
    expect(project).toMatchObject({profession: 'arcane', concept: 'select', earned: false});
    return project;
  }

  async function setDeficits(mana, stamina) {
    await page.evaluate(({mana, stamina}) => {
      // Freeze passive recovery until the actual Recover action opens SQL.
      Scene.pause();
      const actor = __bw.S;
      actor.mana = Progression.maxMana(actor) - mana;
      actor.stamina = Progression.maxStamina(actor) - stamina;
      __bw.render();
    }, {mana, stamina});
  }

  async function tryRecover({mana, stamina, sql, grade, message}) {
    await dismissCoach(page);
    await expect.poll(() => page.evaluate(() => __bw.Combat.snapshot().recovery.ready)).toBe(true);
    await setDeficits(mana, stamina);
    await recover.click();
    await dismissCoach(page);
    const combat = registeredPage(page,'combat');
    await combat.getByRole('textbox',{name:'SQL query'}).fill(sql || await page.evaluate(() => __bw.F.task.sql));
    await combat.locator('button[data-menu-action="combat.submit"]').click();
    await dismissCoach(page);
    await expect(result).toContainText(message);
    expect(await page.evaluate(() => __bw.F.res.grade)).toBe(grade);
    expect(await page.evaluate(() => __bw.Combat.cancel())).toBe(true);
  }

  async function submitJob() {
    await openBoard(page);
    await selectContext(page,'arcane');
    const handIn = board(page).getByRole('button', {name: 'Submit physical work', exact: true});
    await handIn.click();
    await expect(handIn).toHaveCount(0);
    expect(await assignment(page)).toBeNull();
  }

  const staminaJob = await takeJob();
  await setDeficits(0, 0);
  await expect(recover).toHaveAttribute('aria-disabled', 'true');
  expect(await page.evaluate(() => __bw.Combat.begin('recover'))).toBe(false);
  expect(await assignment(page)).toEqual(staminaJob);

  await tryRecover({mana: 0, stamina: 15.7, sql: 'SELECT -987654321', grade: 'wrong',
    message: 'The query gives no useful effect.'});
  expect(await assignment(page)).toEqual(staminaJob);
  await tryRecover({mana: 0.3, stamina: 0, grade: 'correct', message: 'Recovered 0 mana and 0 stamina.'});
  expect(await assignment(page)).toEqual(staminaJob);
  expect((await history(page, 'select')).summary.practiced).toBe(0);

  await tryRecover({mana: 0, stamina: 15.7, grade: 'correct', message: 'Recovered 0 mana and 12 stamina.'});
  const completed = await assignment(page);
  expect(completed).toMatchObject({key: staminaJob.key, earned: true, completedActivity: 'meditate'});
  await tryRecover({mana: 0, stamina: 15.7, grade: 'correct', message: 'Recovered 0 mana and 12 stamina.'});
  expect(await assignment(page)).toEqual(completed);
  expect((await history(page, 'select')).summary.practiced).toBe(0);
  await submitJob();
  expect((await history(page, 'select')).summary.practiced).toBe(1);

  await closeRegisteredPage(board(page));
  if (await registeredPage(page,'services.town').isVisible()) await closeRegisteredPage(registeredPage(page,'services.town'));
  const manaJob = await takeJob();
  expect(manaJob.key).not.toBe(staminaJob.key);
  await tryRecover({mana: 15, stamina: 0, grade: 'correct', message: 'Recovered 15 mana and 0 stamina.'});
  expect(await assignment(page)).toMatchObject({key: manaJob.key, earned: true, completedActivity: 'meditate'});
  await submitJob();

  const practiced = await history(page, 'select');
  expect(practiced.summary.practiced).toBe(2);
  const receipts = practiced.recent.filter(row => row.kind === 'practiced');
  expect(receipts).toHaveLength(2);
  for (const receipt of receipts) {
    expect(receipt).toMatchObject({actor: uids[0], profession: 'arcane', activity: 'meditate'});
  }
  expect(errors).toEqual([]);
});

test('profession curriculum · a keeper teaches a worked example and records the completed lesson', async ({page}) => {
  test.setTimeout(150000);
  const errors = observeErrors(page);
  await boot(page);
  await openBoard(page, 'stallkeep');
  const lesson = await offer(page, 'taming', 'select', 'guided');
  await expect(encounter(page).locator('[data-lesson-example]')).toBeVisible();
  await expect(encounter(page).locator('[data-lesson-example]')).toContainText('SELECT');
  await expect(professionQuery(page).getByRole('table')).toBeVisible();
  expect((await history(page, 'select')).summary.learned).toBe(0);
  await professionQuery(page).getByRole('button',{name:'Try it',exact:true}).click();
  await submit(page, lesson.sql);
  await expect(finished(page)).toBeVisible();
  expect((await history(page, 'select')).summary).toMatchObject({learned: 1, applied: 0});
  await leaveJob(page);
  expect(errors).toEqual([]);
});

test('profession curriculum · a keeper assigns an Eighth Circle tracking record to a character without a stall', async ({page}, info) => {
  test.setTimeout(150000);
  const errors = observeErrors(page);
  await boot(page);
  const contact = await openBoard(page, 'stallkeep');
  const tracking = await offer(page, 'taming', 'transaction');
  expect(tracking).toMatchObject({profession: 'taming', circle: 8, mode: 'ordinary', kind: 'dml'});
  await submit(page, tracking.sql);
  await expect(finished(page)).toBeVisible();
  const state = await page.evaluate(() => ({stalls: Object.keys(__bw.A.worlds[0].farm?.stable?.stalls || {}),
    animals: Object.keys(__bw.A.worlds[0].farm?.stable?.animals || {}), goods: __bw.S.farmGoods || {}}));
  expect(state).toEqual({stalls: [], animals: [], goods: {}});
  const outcome = (await history(page, 'transaction')).recent.at(-1);
  expect(outcome).toMatchObject({actor: uids[0], profession: 'taming', role: 'ordinary', assisted: false,
    demonstrated: ['transaction'], verdict: 'correct'});
  await recordProof(info, 'keeper-tracking-outcome', {contact, state, outcome});
  await leaveJob(page);
  expect(errors).toEqual([]);
});


function equivalentOuter(task) {
  return 'SELECT o.id FROM ' + task.table + ' o WHERE NOT EXISTS (SELECT 1 FROM ' +
    task.related + ' d WHERE d.pattern_id = o.id)';
}

async function correctOuter(page, task, comment = '') {
  await submit(page, task.sql + comment);
  await expect(finished(page)).toBeVisible();
  const latest = (await history(page, 'outer')).recent.at(-1);
  expect(latest).toMatchObject({verdict: 'correct', demonstrated: ['outer']});
  await leaveJob(page);
  return latest;
}

async function hintForRetry(page) {
  await professionQuery(page).getByRole('button',{name:'Show a nudge',exact:true}).click();
  await expect.poll(() => page.evaluate(() => __bw.curriculumQuestion.hint)).toBeGreaterThan(0);
  await expect(professionQuery(page).getByRole('textbox',{name:'SQL query'})).toBeFocused();
}

test('profession curriculum · the Ledger preserves method, assistance and transcript evidence within the world', async ({page}, info) => {
  test.setTimeout(180000);
  if (info.project.use.hasTouch) await page.setViewportSize({width: 390, height: 720});
  const errors = observeErrors(page);
  await boot(page);

  await openBoard(page);
  const equivalent = await offer(page, 'farming', 'outer');
  await submit(page, equivalentOuter(equivalent));
  await expect(finished(page)).toBeVisible();
  let report = await history(page, 'outer');
  expect(report.recent.at(-1)).toMatchObject({actor: uids[0], role: 'ordinary', verdict: 'correct',
    assisted: false, demonstrated: []});
  expect(report.summary).toMatchObject({alternative: 1, applied: 0, learned: 0, practiced: 0});
  await leaveJob(page);

  // HTML inside a legitimate SQL comment must be displayed literally and
  // retained only up to the declared receipt limit.
  const htmlComment = ' /* <img src=missing-curriculum-pixel> ' +
    'customer notes '.repeat(50) + '*/';
  await openBoard(page);
  const direct = await offer(page, 'farming', 'outer');
  const unaided = await correctOuter(page, direct, htmlComment);
  expect(unaided).toMatchObject({actor: uids[0], assisted: false, retry: false, sqlTruncated: true});
  expect(unaided.sql).toEqual((direct.sql + htmlComment).slice(0, unaided.sql.length));
  expect(unaided.sql.length).toBeLessThan((direct.sql + htmlComment).length);

  await openBoard(page);
  const repair = await offer(page, 'farming', 'outer');
  await submit(page, 'SELECT FROM');
  await expect(professionQuery(page).getByRole('alert')).toContainText('SQL error');
  const beforeHint = await history(page, 'outer');
  const rejected = beforeHint.recent.at(-1);
  expect(rejected).toMatchObject({actor: uids[0], verdict: 'error', assisted: false, retry: false});
  await hintForRetry(page);
  const assisted = await correctOuter(page, repair);
  expect(assisted).toMatchObject({actor: uids[0], assisted: true, retry: true});
  expect(assisted.id).not.toBe(rejected.id);
  report = await history(page, 'outer');
  expect(report.readiness).toEqual(beforeHint.readiness);
  expect(report.summary).toMatchObject({attempts: 4, correct: 3, error: 1, assisted: 1, repaired: 1, applied: 1,
    alternative: 1, learned: 0, practiced: 0});

  await returnCharacters(page);
  await play(page, 1, uids[1]);
  expect((await history(page, 'outer')).summary).toEqual(report.summary);
  const partnerBefore = await materialState(page);
  expect(partnerBefore.gold).toBe(23);
  await openBoard(page);
  const partnerJob = await offer(page, 'harvesting', 'outer');
  const partner = await correctOuter(page, partnerJob);
  expect(partner).toMatchObject({actor: uids[1], profession: 'harvesting', actorName: actorNames[1]});

  const reportPanel=await ledger(page,'outer');
  const details=reportPanel.locator('.menu-ui-details');
  await expect(details).toContainText(actorNames[0]);
  await expect(details).toContainText(actorNames[1]);
  const records=(await history(page,'outer')).recent;
  expect(records.filter(row=>row.verdict==='correct' && !row.demonstrated?.includes('outer'))).toHaveLength(1);
  expect(records.filter(row=>row.demonstrated?.includes('outer'))).toHaveLength(3);
  await expect(details).toContainText('<img src=missing-curriculum-pixel');
  await expect(details.locator('img')).toHaveCount(0);

  await screenshot(page, info, 'ledger-transcript');
  const fitsTranscript = await details.evaluate(element => element.scrollWidth<=element.clientWidth+1 ||
    ['auto','scroll'].includes(getComputedStyle(element).overflowX));
  expect(fitsTranscript,'The transcript wraps or scrolls within its visible block').toBe(true);
  const countFor=async name=>(await details.innerText()).split('\n').filter(line=>line.includes(name)).length;
  const filterBy=(dimension,id)=>registeredAction(reportPanel,'open.ledger.lessons.history',dimension+':'+id).click();
  await filterBy('actor',uids[1]);
  await expect.poll(()=>countFor(actorNames[1])).toBe(1);
  expect(await countFor(actorNames[0])).toBe(0);
  await filterBy('profession','farming');
  await expect.poll(()=>countFor(actorNames[0])).toBe(4);
  expect(await countFor(actorNames[1])).toBe(0);
  await filterBy('profession','harvesting');
  await expect.poll(()=>countFor(actorNames[1])).toBe(1);

  const viewport = page.viewportSize();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  await screenshot(page, info, info.project.use.hasTouch ? 'ledger-390x720' : 'ledger-desktop');
  await expect(details,'Recent accuracy uses the selected profession').toContainText('1 of 1 correct');
  const fromWorldOne = await history(page, 'outer');
  expect(fromWorldOne.summary).toMatchObject({attempts: 5, correct: 4, applied: 2});

  await returnCharacters(page);
  await chooseWorld(page,1);
  await play(page, 0, uids[2]);
  const separate = await history(page, 'outer');
  expect(separate).toMatchObject({world: 1, actor: uids[2], recent: []});
  expect(separate.summary.attempts).toBe(0);
  const emptyReport=await ledger(page,'outer');
  await expect(emptyReport).toContainText('0 attempts · 0 correct');
  await expect(emptyReport).not.toContainText(actorNames[1]);
  await returnCharacters(page);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout: 45000});
  await chooseWorld(page,0);
  await play(page, 1, uids[1]);
  expect(await history(page, 'outer')).toEqual(fromWorldOne);
  await recordProof(info, 'ledger-world-evidence', fromWorldOne);
  expect(errors).toEqual([]);
});
