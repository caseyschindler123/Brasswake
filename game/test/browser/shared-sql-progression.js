const {test, expect} = require('@playwright/test');
const {fixtureAccount, fixtureCharacter} = require('./progression-fixture');
const {observeErrors} = require('./flow');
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
