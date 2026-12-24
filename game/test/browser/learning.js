const { test, expect } = require('@playwright/test');
const { fixtureAccount, fixtureCharacter } = require('./progression-fixture');
const SqlEd = require('../../src/sqled');
const { open: openDev } = require('./dev-helper');
const { observeErrors, screenshot, warmCharacterPickerAudio } = require('./flow');
const { clickWorld } = require('./first-day-helper');
const { waitForSavedCharacter } = require('./intro-helper');
const { returnToCharacters } = require('./session-ui');
const { walk } = require('./dungeon-helper');
const { registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage } = require('./menu-helpers');

const action = (page, name, panel = '') => page.locator(panel + ' [data-a="' + name + '"]');
const run = page => page.locator('#kb [data-fn="run"]');
const lesson = page => page.locator('#enc .q-body');
const specialistMenu = page => registeredPage(page, 'ledger.lessons.specialist');
const practiceMenu = page => registeredPage(page, 'ledger.lessons.practice');
const nativeSql = page => page.locator('#enc #sql');
const sqlTokens = sql => SqlEd.tokens(sql).filter(([type]) => type !== 'ws')
  .map(([type, value]) => [type, type === 'w' ? value.toUpperCase() : value]);

async function expectSql(pre, sql) {
  await expect(pre).toBeVisible();
  expect(sqlTokens(await pre.textContent())).toEqual(sqlTokens(sql));
}

async function prepareHall(page, region) {
  await page.waitForFunction(() => !!Engine.runRead('SELECT 1').rows?.length, null, { timeout: 10000 });
  await page.evaluate(r => Scene.enterHall(r), region);
  await page.waitForFunction(r => Scene.inHall() === r && Scene.region() === r, region, { timeout: 8000 });
}

async function meet(page, index) {
  const expected = await page.evaluate(i => {
    const region = Scene.inHall();
    const student = Scene.find(e => e.kind === 'student' && e.i === i);
    if (!student) throw Error('Missing specialist ' + region + '.' + i);
    const spec = Learning.specialists(region)[i];
    __bw.HOST.interact(student);
    return { ...spec, name: student.name };
  }, index);
  const services = registeredPage(page, 'services.town');
  await expect(services.or(specialistMenu(page)).or(page.locator('dialog[data-story-scene]'))).toBeVisible();
  if (await services.isVisible()) {
    await expect(services.getByRole('heading', { name: expected.name, exact: true })).toBeVisible();
    await services.getByRole('button', { name: 'Talk to the student', exact: true }).click();
  }
  await require('./first-day-helper').studentGreeting(page,expected.name);
  await expect(specialistMenu(page).getByRole('heading', { level: 2, name: expected.title, exact: true })).toBeVisible();
  await expect(registeredAction(specialistMenu(page), 'ledger.command', 'mixed'))
    .toHaveAccessibleName('Practice ' + expected.title);
  return expected;
}

async function openGuidedLesson(page, concept) {
  await registeredAction(specialistMenu(page), 'open.ledger.lessons.reader', concept).click();
  const reader = registeredPage(page, 'ledger.lessons.reader');
  await registeredAction(reader, 'open.ledger.lessons.practice', 'practice').click();
  const begin = registeredAction(practiceMenu(page), 'ledger.command', 'practice');
  const review = registeredAction(practiceMenu(page), 'ledger.command', 'review');
  await expect(begin).toBeVisible();
  if (await review.isVisible()) {
    await expect(begin).toHaveAccessibleName('Practice');
    await expect(review).toHaveAccessibleName('Review worked example');
    await review.click();
  } else {
    await expect(begin).toHaveAccessibleName('Begin guided lesson');
    await begin.click();
  }
  await expect(page.locator('#enc')).toBeVisible();
}

async function startMixedPractice(page) {
  await registeredAction(specialistMenu(page), 'ledger.command', 'mixed').click();
  await expect(nativeSql(page)).toBeVisible();
}

async function explain(page, specialist) {
  const concept = specialist.concepts[0];
  await openGuidedLesson(page, concept);
  const expected = await page.evaluate(id => {
    const c = Learning.CONCEPTS.find(c => c.id === id);
    const { task, specialist } = __bw.Q;
    return { title: c.title, code: c.code, exampleRead: /^\s*(SELECT|WITH)\b/i.test(c.code),
      specialist, task: { sql: task.sql, kind: task.kind, concepts: task.concepts, ask: task.ask, ret: task.ret, tip: task.tip } };
  }, concept);
  expect(expected.specialist).toBe(specialist.id);
  expect(expected.task.concepts).toContain(concept);
  await expect(lesson(page).getByRole('heading', { level: 2, name: expected.title, exact: true })).toBeVisible();
  await expectSql(lesson(page).locator('[data-lesson-example]'), expected.code);
  if (expected.exampleRead) {
    await expect(lesson(page).getByText('What it returns', { exact: true })).toBeVisible();
    await expect(lesson(page).locator('.lesson-demo > .tw table.res').first()).toBeVisible();
  }
  await expect(action(page, 'qturn', '#enc')).toBeEnabled();
  return expected.task;
}

async function tryQuestion(page, task) {
  await action(page, 'qturn', '#enc').click();
  const question = page.locator('#enc .combat-query-instructions:visible, #enc .q-body:visible');
  const prompt = await question.evaluate(node => node.matches('.combat-query-instructions'))
    ? [task.ask, task.ret && 'Return ' + task.ret, task.tip].filter(Boolean).join('\n')
    : task.ask;
  await expect(question.locator('.ask')).toHaveText(prompt);
  await expect(question.locator('.practice-safety, .combat-query-ability')).toHaveText('Dojo practice · no resources or RPG rewards');
}

async function answer(page, sql) {
  await page.locator('#sql').fill(sql);
  await run(page).click();
}

async function leavePractice(page) {
  await action(page, 'qleave', '#enc header').click();
  await expect(page.locator('#enc')).toBeHidden();
}

async function vendorRecords(page) {
  return page.evaluate(() => {
    const sql = 'SELECT * FROM vendors ORDER BY vendor_id';
    return { original: Engine.runRead(sql), sandbox: Engine.runSandbox(sql) };
  });
}

for (const region of [1, 2, 3, 4, 5, 6, 7, 8]) {
  test('dojo learning · all three specialists teach and grade in region ' + region, async ({ page }, info) => {
    test.setTimeout(90000);
    const errors = observeErrors(page);
    await openDev(page);
    // Place the character in the production hall for these isolated teaching checks.
    await prepareHall(page, region);
    if (region === 1) {
      const master = await page.evaluate(() => {
        const { x, y, name } = Scene.find(entity => entity.kind === 'master');
        return { at: [x, y], name };
      });
      await walk(page, master.at, {steps: 0, fullSurfaceJourney: true}, true);
      const contact = page.locator('#world-contact').and(page.getByRole('button', { name: master.name, exact: true }));
      if (await contact.isVisible()) await contact.click();
      else await clickWorld(page, master.at, 'master');
      const training = registeredPage(page, 'dojo.training');
      const services = registeredPage(page, 'services.town');
      await expect(services.or(training)).toBeVisible();
      if (await services.isVisible()) {
        await services.getByRole('button', { name: 'Talk to the master', exact: true }).click();
      }
      await training.getByRole('button', { name: /Learn and practice SQL/ }).click();
      const regional = registeredPage(page, 'ledger.lessons.dojo');
      const lessonCount = await page.evaluate(() => new Set(['select', ...Learning.regionConcepts(1)]).size);
      await expect(regional).toContainText('0 of ' + lessonCount + ' concepts ready');
      await expect(regional.locator('[data-menu-action="open.ledger.lessons.specialist"]')).toHaveCount(3);
      await registeredAction(regional, 'open.ledger.lessons.specialist', '1.2').click();
      await expect(specialistMenu(page).getByRole('heading', { level: 2, name: 'Removing duplicates', exact: true })).toBeVisible();
      await closeRegisteredPage(specialistMenu(page));
    }

    const original = region === 8 ? await vendorRecords(page) : null;
    for (let index = 0; index < 3; index++) {
      const specialist = await meet(page, index);
      if (region === 1 && index === 0) {
        const size = page.viewportSize();
        if (info.project.use.hasTouch) await page.setViewportSize({width:390,height:720});
        await screenshot(page, info, 'dojo-student-introduction');
        if (info.project.use.hasTouch) await page.setViewportSize(size);
      }
      const task = await explain(page, specialist);
      if (index === 0 && (region === 1 || region === 8)) {
        await expect(page.locator('#toast > div')).toHaveCount(0);
        await lesson(page).locator('[data-lesson-example]').scrollIntoViewIfNeeded();
        await screenshot(page, info, 'specialist-worked-example-region-' + region);
      }
      await tryQuestion(page, task);
      await answer(page, task.sql);
      await expect(lesson(page)).toContainText('That worked');
      await expect(lesson(page)).toContainText('You 1 · specialist 0');
      await expect(lesson(page)).toContainText('there is no time limit.');
      await expect(lesson(page)).toContainText('RPG skills were unchanged.');
      const state = await page.evaluate(() => ({
        kind: __bw.Q.kind, score: __bw.Q.practiceScore, fight: !!__bw.F, tournament: !!__bw.DU
      }));
      expect(state).toEqual({ kind: 'learning', score: [1, 0], fight: false, tournament: false });
      if (region === 8 && index === 0) {
        expect(task.kind).toBe('dml');
        expect(original.original.rows.length).toBeGreaterThan(0);
        expect(await vendorRecords(page)).toEqual(original);
        await screenshot(page, info, 'safe-write-practice-result');
      }
      await leavePractice(page);
      await expect(registeredAction(practiceMenu(page), 'ledger.command', 'practice')).toBeFocused();
      await closeRegisteredPage(practiceMenu(page));
    }
    expect(errors).toEqual([]);
  });
}

const protectedState = page => page.evaluate(() => {
  const s = __bw.S;
  return JSON.parse(JSON.stringify({
    hp: s.hp, mana: s.mana, stamina: s.stamina, gold: s.gold, xp: s.progression?.xp,
    equipment: s.eq, inventory: s.inv, food: s.food, tonics: s.tonics,
    mats: s.mats, bank: s.bank, stats: s.stats, attributes: s.attr, skills: s.sk,
    remains: s.remains, death: s.deathPending, streak: s.streak, best: s.best,
    tournament: s.djb, dojo: s.dj, prizes: __bw.A.djp, rpgDeath: s.dead
  }));
});
const mastery = page => page.evaluate(() => JSON.parse(JSON.stringify({
  evidence: __bw.A.learning.evidence, ready: __bw.A.learning.ready, sqlPractice: __bw.S.skills
})));

const practiceAttempts = page => page.evaluate(() =>
  (__bw.A.learningHistory?.history ?? []).filter(row => row.kind === 'attempt' && row.profession === 'dojo'));

test('dojo learning · help preserves a draft, disclosure earns no readiness, and a loss costs nothing', async ({ page }, info) => {
  test.setTimeout(90000);
  const errors = observeErrors(page);
  await openDev(page);
  await page.evaluate(() => {
    Dev.resources({ hp: 17, mana: 5, stamina: 6, gold: 41 });
    __bw.S.streak = 7;
    __bw.S.best = 11;
  });
  await prepareHall(page, 1);
  const specialist = await meet(page, 0);
  const task = await explain(page, specialist);
  await tryQuestion(page, task);
  const before = await protectedState(page);
  const beforeMastery = await mastery(page);
  const beforeAttempts = (await practiceAttempts(page)).length;
  const draft = 'SELECT 42 AS my_draft';
  await page.locator('#sql').fill(draft);
  const helpToggle = page.locator('#enc').getByRole('button', { name: 'Help', exact: true });
  await helpToggle.click();
  const help = page.getByRole('region', { name: 'Query help', exact: true });
  await expect(helpToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(help).toContainText('counts as assisted practice');
  const show = action(page, 'learnshow', '#kb');
  await expect(show).toHaveCount(1);
  await show.click();
  await expect(help.getByRole('heading', { name: 'Practice help', exact: true })).toBeVisible();
  await expectSql(help.locator('pre.code'), task.sql);
  await helpToggle.click();
  await expect(helpToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(help).toBeHidden();
  await expect(page.locator('#sql')).toHaveValue(draft);

  await answer(page, task.sql);
  await expect(lesson(page)).toContainText('You worked through that with help');
  await expect(lesson(page)).toContainText('You 0 · specialist 0');
  expect(await mastery(page)).toEqual(beforeMastery);
  const assisted = (await practiceAttempts(page)).slice(beforeAttempts);
  expect(assisted.length).toBeGreaterThan(0);
  for (const row of assisted) expect(row).toMatchObject({verdict:'correct',assisted:true});

  for (let losses = 1; losses <= 3; losses++) {
    await action(page, 'learnnext', '#enc').click();
    const prior = (await practiceAttempts(page)).length;
    await answer(page, 'SELECT -987654321 AS unrelated_result');
    await expect(lesson(page)).toContainText('You 0 · specialist ' + losses);
    const wrong = (await practiceAttempts(page)).slice(prior);
    expect(wrong.length).toBeGreaterThan(0);
    for (const row of wrong) expect(row).toMatchObject({verdict:'wrong',assisted:false});
  }
  await expect(lesson(page)).toContainText('The bout is finished');
  expect(await protectedState(page)).toEqual(before);
  const afterLossMastery = await mastery(page);
  expect(afterLossMastery.ready).toEqual(beforeMastery.ready);
  expect(afterLossMastery.sqlPractice).toEqual(beforeMastery.sqlPractice);
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await screenshot(page, info, 'free-bout-loss');
  await page.getByRole('button', { name: 'Start another bout' }).click();
  const fresh = await page.evaluate(() => ({
    sql: __bw.Q.task.sql, score: __bw.Q.practiceScore, assisted: __bw.Q.assisted
  }));
  expect(fresh).toMatchObject({ score: [0, 0], assisted: false });
  await answer(page, fresh.sql);
  await expect(lesson(page)).toContainText('You 1 · specialist 0');
  expect(await protectedState(page)).toEqual(before);
  expect((await mastery(page)).sqlPractice).not.toEqual(afterLossMastery.sqlPractice);
  expect(errors).toEqual([]);
});

function twoWorlds() {
  const account = fixtureAccount();
  const saved = name => fixtureCharacter({ name, gd: -1, hp: 29, tabs: { hero: 1 }, seen: { hero: 1 } });
  Object.assign(account.worlds[0], { cur: 0, main: 0 });
  account.worlds[0].slots[0] = saved('Original learner');
  account.worlds[0].slots[1] = saved('Next character');
  Object.assign(account.worlds[1], { cur: 0, main: 0 });
  account.worlds[1].slots[0] = saved('Different world');
  return JSON.parse(JSON.stringify(account));
}

test('dojo learning · switching characters and worlds retires the previous practice draft', async ({ page }) => {
  test.setTimeout(75000);
  const errors = observeErrors(page);
  await page.addInitScript(account => {
    if (!localStorage.getItem('brasswake.acct.v10')) localStorage.setItem('brasswake.acct.v10', JSON.stringify(account));
  }, twoWorlds());
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  if (await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext))) {
    await warmCharacterPickerAudio(page);
  } else {
    expect(await page.evaluate(() => Sound.state())).toBe('none');
  }
  const roster = registeredPage(page, 'start.world');
  const enterSlot = async actorId => {
    // Each in-page switch must reach a playable scene with the chosen owner.
    await registeredAction(roster, 'session.play', actorId).click({noWaitAfter:true});
    await waitForSavedCharacter(page);
    expect(await page.evaluate(()=>__bw.S.uid)).toBe(actorId);
  };
  await enterSlot('original-learner');
  await expect(page.locator('#hud')).toContainText('Original learner');
  const openPractice = async () => {
    await prepareHall(page, 1);
    const specialist = await meet(page, 0);
    await startMixedPractice(page);
    await expect(nativeSql(page)).toHaveValue('');
    return specialist;
  };
  const startDraft = async specialist => {
    await nativeSql(page).fill('SELECT 12345 AS abandoned_draft');
    expect(await page.evaluate(() => __bw.Q.specialist)).toBe(specialist.id);
    const owner = await page.evaluate(() => __bw.Q.owner.uid);
    await expect(nativeSql(page)).toHaveValue('SELECT 12345 AS abandoned_draft');
    await leavePractice(page);
    await expect(registeredAction(specialistMenu(page), 'ledger.command', 'mixed')).toBeFocused();
    await closeRegisteredPage(specialistMenu(page));
    await returnToCharacters(page);
    await expect(roster).toBeVisible();
    return owner;
  };
  const checkRetired = async (expectedName, world, staleOwner) => {
    await expect(page.locator('#enc')).toBeHidden();
    await expect(page.locator('#hud')).toContainText(expectedName);
    const active = await page.evaluate(() => ({
      q: __bw.Q, world: __bw.A.world, owner: __bw.S.uid, sql: document.querySelector('#enc #sql')?.value ?? ''
    }));
    expect(active).toMatchObject({ q: null, world, sql: '' });
    expect(active.owner).not.toBe(staleOwner);
    return openPractice();
  };

  const firstOwner = await startDraft(await openPractice());
  await enterSlot('next-character');
  // Fill the exact blank editor we inspected after switching characters.
  const nextPractice = await checkRetired('Next character', 0, firstOwner);
  const secondOwner = await startDraft(nextPractice);
  await selectRegisteredSection(roster, 'world-2', 'session.world');
  await enterSlot('different-world');
  await checkRetired('Different world', 1, secondOwner);
  await leavePractice(page);
  await closeRegisteredPage(specialistMenu(page));
  expect(errors).toEqual([]);
});

test('world interaction · native WASD reaches either side of the dungeon exit at short heights', async ({ page }, info) => {
  test.setTimeout(75000);
  const errors = observeErrors(page);
  if (!info.project.use.hasTouch) await page.setViewportSize({ width: 800, height: 600 });
  await openDev(page);
  for (const side of [-1, 1]) {
    const stairs = await page.evaluate(side => {
      Dev.teleport({ region: 1, dungeon: 0 });
      const e = Scene.find(e => e.kind === 'dtravel' && e.to < 0);
      const {landing,side:across,inward}=e.flight;
      const point=landing.map((v,i)=>v+across[i]*side*.40);
      Scene.hop(...point.map(Math.round));
      const hero=Scene.debug().P;
      [hero.fx,hero.fy]=point;
      const heading=Scene.projectHeading(...inward.map(v=>-v));
      const keys=[heading[0]<0?'a':'d',heading[1]<0?'w':'s'];
      return {keys,id:e.id};
    },side);
    const stick = page.locator('#movement-joystick');
    await expect(stick).toHaveAttribute('aria-disabled', 'false');
    if (side === -1) {
      const at = await page.evaluate(() => {
        const editor = document.createElement('div');
        editor.contentEditable = 'true';
        editor.id = 'movement-test-editor';
        editor.style.cssText = 'position:fixed;left:0;top:0;z-index:1000;background:white;color:black';
        document.body.append(editor);
        editor.focus();
        const { P } = Scene.debug();
        return [P.fx, P.fy];
      });
      await page.keyboard.down('ArrowUp');
      await page.keyboard.press('w');
      try {
        await page.evaluate(() => new Promise(resolve => {
          let frames = 0;
          const wait = () => ++frames >= 8 ? resolve() : requestAnimationFrame(wait);
          requestAnimationFrame(wait);
        }));
        expect(await page.evaluate(() => [Scene.debug().P.fx, Scene.debug().P.fy])).toEqual(at);
        await expect(page.locator('#movement-test-editor')).toHaveText('w');
      } finally {
        await page.keyboard.up('ArrowUp');
        await page.locator('#movement-test-editor').evaluate(el => el.remove());
      }
    }

    await page.waitForFunction(id=>Scene.find(e=>e.id===id)?.rendered,stairs.id);
    const rendered=await page.evaluate(id=>{
      const {map,cam,zoom}=Scene.debug(),e=map.ents.find(e=>e.id===id);
      const stage=document.querySelector('#stage').getBoundingClientRect();
      return e.rendered && {left:(e.rendered.left-cam.x)*zoom,top:(e.rendered.topY-cam.y)*zoom,
        right:(e.rendered.right-cam.x)*zoom,bottom:(e.rendered.bottom-cam.y)*zoom,width:stage.width,height:stage.height};
    },stairs.id);
    expect(rendered).toBeTruthy();
    expect(rendered.left).toBeGreaterThanOrEqual(0);
    expect(rendered.top).toBeGreaterThanOrEqual(0);
    expect(rendered.right).toBeLessThanOrEqual(rendered.width);
    expect(rendered.bottom).toBeLessThanOrEqual(rendered.height);
    if(side===-1)await screenshot(page,info,'short-viewport-side-stair-control');
    for(const key of stairs.keys)await page.keyboard.down(key);
    try{
      await page.waitForFunction(()=>!Scene.inDungeon(),null,{timeout:6000});
    }finally{
      for(const key of stairs.keys)await page.keyboard.up(key);
    }
    await expect.poll(() => page.evaluate(() => Scene.inDungeon())).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('dojo learning · a returning student can explore the worked report and take a fresh challenge', async ({page},info)=>{
  const errors=observeErrors(page);
  await openDev(page); await prepareHall(page,1);
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await meet(page,0);
  await openGuidedLesson(page, 'select');
  const demo=page.locator('#enc .lesson-demo');
  await expect(demo.locator('.res').last().locator('th')).toHaveCount(1);
  await screenshot(page,info,'business-receipts');
  await demo.getByRole('button',{name:'Add the amount'}).click();
  await expect(demo.locator('.res').last().locator('th')).toHaveCount(2);
  await expect(demo.locator('.res').last().locator('tbody tr')).toHaveCount(4);
  await screenshot(page, info, 'business-first-lesson');
  await action(page,'buildreport','#enc').click();
  for(const token of ['SELECT','order_date','FROM','orders']){
    await page.locator('#enc .q-body').getByRole('button',{name:token,exact:true}).click();
  }
  await expect(page.locator('#enc .q-body .res tbody tr')).toHaveCount(4);
  await expect(page.locator('#enc .q-body .res th')).toHaveText('order_date');
  await screenshot(page,info,'business-guided-report');
  await action(page,'qturn','#enc').click();
  await expect(page.locator('#kb [data-fn=keys]')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#kb [data-fn=run]')).toBeInViewport();
  await screenshot(page, info, 'business-first-practice');
  await leavePractice(page);
  await closeRegisteredPage(practiceMenu(page));
  for(const id of ['arithmetic','alias']){
    await meet(page,0);
    await openGuidedLesson(page, id);
    await expect(demo).toHaveAttribute('data-demo',id);
    await leavePractice(page);
    await closeRegisteredPage(practiceMenu(page));
  }
  expect(errors).toEqual([]);
});

test('Ledger lesson keeps its registered caller when native SQL practice closes', async ({ page }, info) => {
  const errors = observeErrors(page);
  if (info.project.use.hasTouch) await page.setViewportSize({width:390,height:720});
  await openDev(page);
  await prepareHall(page,1);
  await page.locator('#nav [data-t=ledger]').click();
  const ledger = page.locator('[data-menu-page="ledger.progress"]:visible');
  await ledger.getByRole('button',{name:'Lessons',exact:true}).click();
  const first = ledger.locator('[data-menu-action="open.ledger.lessons.reader"][data-menu-target="select"]');
  await expect(first).toBeVisible();
  await first.click();
  const reader = page.locator('[data-menu-page="ledger.lessons.reader"]:visible');
  const definition = await page.evaluate(() => {
    const concept=Learning.CONCEPTS.find(row=>row.id==='select');
    return {title:concept.title, code:concept.code};
  });
  await expect(reader.getByRole('heading',{name:definition.title,exact:true})).toBeVisible();
  await expect(reader).toContainText(definition.code);
  const record = reader.getByRole('button',{name:'Record lesson',exact:true});
  if (await record.isVisible()) await record.click();
  await reader.getByRole('button',{name:'Guided practice',exact:false}).click();
  const practice = page.locator('[data-menu-page="ledger.lessons.practice"]:visible');
  await practice.getByRole('button',{name:'Practice',exact:true}).click();
  await expect(page.locator('#enc #sql')).toBeVisible();
  const task = await page.evaluate(() => __bw.Q.task);
  expect(task.concepts).toContain('select');
  await nativeSql(page).fill('SELECT ⟦columns⟧');
  await run(page).click();
  await expect(page.locator('#enc .sql-run-message')).toHaveText('Choose your columns.');
  await expect(page.locator('#enc .sql-run-message')).toBeInViewport();
  await answer(page, task.sql);
  await expect(lesson(page)).toContainText('RPG skills were unchanged');
  await leavePractice(page);
  await expect(practice.getByRole('button',{name:'Practice',exact:true})).toBeFocused();
  await practice.getByRole('button',{name:'Back',exact:true}).click();
  await expect(reader.getByRole('button',{name:'Guided practice',exact:false})).toBeFocused();
  expect(errors).toEqual([]);
});

test('Ledger opens the original First SQL lesson and returns focus to its entry', async ({ page }) => {
  await openDev(page);
  await page.locator('#nav [data-t=ledger]').click();
  const ledger=page.locator('[data-menu-page="ledger.progress"]:visible');
  await ledger.getByRole('button',{name:'Lessons',exact:true}).click();
  const firstSql=ledger.getByRole('button',{name:'First SQL lesson',exact:true});
  await firstSql.click();
  const reference=page.locator('[data-menu-page="ledger.lessons.intro"]:visible');
  await expect(reference.getByRole('heading',{name:'Your first SQL queries',exact:true})).toBeVisible();
  await expect(reference.locator('table.res').first()).toContainText('101');
  await expect(reference).toContainText('SELECT chooses columns');
  await expect(reference.locator('table.res')).toHaveCount(4);
  await reference.getByRole('button',{name:'Back',exact:true}).click();
  await expect(firstSql).toBeFocused();
});
