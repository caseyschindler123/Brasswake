const { test, expect } = require('@playwright/test');
const {collectSatchel}=require('./satchel-helper');
const { observeErrors, screenshot } = require('./flow');
const { registeredPage: menu, registeredAction } = require('./menu-helpers');
const action = (f, id) => f.locator('button[data-menu-action=' + JSON.stringify(id) + ']:visible');
const combat = f => menu(f, 'combat');
const editor = f => combat(f).getByRole('textbox', {name: 'SQL query', exact: true});
const loot = f => menu(f, 'loot');
const feedback = f => menu(f, 'combat.details').or(loot(f)).getByRole('region', {name: /^Query (feedback|comparison)$/});

async function toggleReview(disclosure, info, open) {
  const summary = disclosure.locator(':scope > summary');
  if (info.project.use.hasTouch) await summary.tap();
  else await summary.press('Enter');
  await expect(disclosure).toHaveJSProperty('open', open);
}

async function waitForRequiredBasic(f, attack, {allowVictory = false} = {}) {
  const prompt = editor(f);
  await expect(allowVictory ? prompt.or(loot(f)) : prompt).toBeVisible({timeout: 15000});
  if (allowVictory && await loot(f).isVisible()) return false;
  await expect(editor(f)).toBeVisible();
  return true;
}

async function openRequiredBasic(f, attack) {
  await attack.click();
  await waitForRequiredBasic(f, attack);
}

async function dismiss(f) { const b = f.locator('[data-a=coachok]'); if (await b.isVisible()) await b.click(); }
async function choosePage(f, { needsMultiRowLimit = false, newConcept = false } = {}) {
  const attack=f.locator('#combat-bar [data-id="basic.swords"]');
  if(await f.evaluate(()=>__bw.Combat.snapshot().sequence.repeating)){
    await waitForRequiredBasic(f,attack);
  }else{
    await expect(attack).toHaveAttribute('aria-disabled','false',{timeout:15000});
    await openRequiredBasic(f,attack);
  }
  await dismiss(f);
  expect(await f.evaluate(()=>__bw.F.kc)).toBe(1);
  // Prepare an actual seeded curriculum question at the relevant boundary.
  // Actions still grade and resolve through the real SQL/combat controller.
  await f.evaluate(({needsMultiRowLimit,newConcept})=>{
    // The syntax/scroll case deliberately starts with an unseen concept.
    // Opening the initial random action may already have introduced LIMIT.
    if(newConcept)__bw.A.learning=Learning.fresh();
    const task=Array.from({length:64},(_,i)=>Learning.next(__bw.A.learning,{circle:1,family:window.feedbackFamily,seed:i+1})).find(t=>!needsMultiRowLimit||Number(/\bLIMIT\s+(\d+)$/i.exec(t?.sql||'')?.[1])>=3);
    if(!task)throw Error('No suitable real curriculum task');
    Object.keys(__bw.F.task).forEach(k=>delete __bw.F.task[k]);Object.assign(__bw.F.task,window.feedbackTip||task);
    __bw.Combat.cancel();__bw.Combat.begin('basic.swords');
  },{needsMultiRowLimit,newConcept});
  await dismiss(f);
}
async function game(page) {
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  return page.frames().find(f => f.url().includes('visual_test=1'));
}
async function fixture(page, tpl = 'b101', fast = false, options = {}) {
  const f = options.readyForInput
    ? await require('./surface-fixture').openTallyport(page,{readyForInput:true})
    : await game(page);
  await f.evaluate(({ tpl, fast, theft, withTip, family }) => {
    Sound.setMu(false); window.__bwFast = fast;
    const s = __bw.S; s.tut = 2; s.gd = 99; s.pages = { a1: 1 }; s.hp = __bw.maxHp();
    const sword=__bw.makeItem('common',1,'weapon','swords');s.inv.push(sword);s.eq.weapon=sword.id;
    s.sk.swords=60;
    s.progression.xp=CharacterLevels.table[9].totalXp;
    Progression.normalize(s);
    const {world}=Scene.debug();
    const adjacent=e=>[[1,0],[-1,0],[0,-1],[0,1]]
      .map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>{
        const cell=y*world.w+x;
        return x>=0&&x<world.w&&y>=0&&y<world.h&&!world.solid[cell]&&!world.occ.has(cell);
      });
    const e=Scene.find(e=>e.kind==='mon'&&e.r===1&&e.inst.tpl===tpl&&!e.inst.elite&&!e.inst.lair&&adjacent(e));
    if(!e)throw Error('No reachable '+tpl+' for the query feedback fixture');
    const start=adjacent(e);
    e.wander=0;e.tx=e.ty=null;e.fx=e.x;e.fy=e.y;
    if (theft) {
      s.pages.h1 = 1;
      Object.assign(e, { unseen: true, engaged: false, forced: false, chase: 0, agg: 0, pocketsEmpty: false });
    }
    Scene.warp(...start);
    const reach=Scene.combatFacts(e);
    if(!reach?.melee||!reach.lineOfFire)throw Error('The query feedback encounter needs a clear adjacent tile');
    __bw.HOST.interact(e);window.feedbackFamily=family;window.feedbackEnemy=e.id;
    if (withTip) {
      // Use Odalys's actual Ledger prompt in a disposable encounter.
      window.feedbackTip = FirstDay.tasks.find(t => t.tip && !t.practice);
      Learning.introduce(__bw.A.learning ||= Learning.fresh(), ['select']);
    }
  }, { tpl, fast, theft: options.theft, withTip: options.withTip, family: options.family || 'limit' });
  await dismiss(f); await choosePage(f, options);
  return f;
}
async function submit(f, sql) {
  if (sql !== undefined) await editor(f).fill(sql);
  await action(f, 'combat.submit').click();
  await f.waitForTimeout(450);
}
async function settled(f) { await f.waitForFunction(() => __bw.LB?.victory || (__bw.F && !__bw.F.busy), null, { timeout: 25000 }); }
async function details(f) {
  const summary = f.locator('#combat-result').getByRole('button', {name: 'Details', exact: true});
  if (await summary.isVisible()) await summary.click();
  await expect(feedback(f)).toBeVisible();
}
async function closeDetails(f) {
  const close = menu(f, 'combat.details').getByRole('button', {name: 'Close', exact: true});
  if (await close.isVisible()) await close.click();
}
async function next(f, question) {
  await closeDetails(f);
  await choosePage(f, question);
}
const back = (f, id) => menu(f, id).getByRole('button', {name: 'Back', exact: true});
const resources = f => f.evaluate(() => {
  const s = __bw.S, fight = __bw.F;
  return {
    round: fight.round, foe: fight.foe.hp, shown: fight.shown, hint: fight.hint, assistTier: fight.assistTier,
    hp: s.hp, mana: s.mana, stamina: s.stamina, bandages: s.bandages, prepared: s.prepared, tonics: s.tonics,
    streak: s.streak, correct: s.stats.ok, sk: s.sk, attr: s.attr, skills: s.skills
  };
});
async function finish(f) {
  // Complete the prepared comparison encounter with reproducible combat rolls.
  // Both sides still respond normally; the grading and feedback assertions
  // above this helper keep their original query and result coverage.
  await f.evaluate(() => { window.__feedbackFinishRandom = Math.random; Math.random = () => .01; });
  try {
    await closeDetails(f);
    const attack=f.locator('#combat-bar [data-id="basic.swords"]');
    for (let i = 0; i < 8; i++) {
      if(await f.evaluate(()=>!__bw.LB?.victory&&!__bw.Combat.snapshot().sequence.repeating)){
        await expect(attack).toHaveAttribute('aria-disabled','false',{timeout:15000});
        await attack.click();
      }
      if(!await waitForRequiredBasic(f,attack,{allowVictory:true}))break;
      await submit(f, await f.evaluate(() => __bw.F.task.sql)); await settled(f);
    }
    expect(await f.evaluate(() => !!__bw.LB?.victory)).toBe(true);
    expect(await f.evaluate(() => __bw.S.hp)).toBeGreaterThan(0);
    await expect(loot(f)).toBeVisible();
  } finally {
    await f.evaluate(() => { Math.random = window.__feedbackFinishRandom; delete window.__feedbackFinishRandom; });
  }
  await dismiss(f);
  await collectSatchel(loot(f));
}

for (const scenario of ['sorting', 'partial', 'extra', 'syntax']) test(`query feedback · played battle with ${scenario} correction`, async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = observeErrors(page), f = await fixture(page, 'b101', false, {
    family: scenario === 'sorting' ? 'sort' : 'limit',
    needsMultiRowLimit: scenario === 'partial' || scenario === 'extra', newConcept: scenario === 'syntax'
  });
  const correct = await f.evaluate(() => __bw.F.task.sql);
  let wrong;
  if (scenario === 'sorting') {
    wrong = correct.replace(/(\bORDER BY\s+\w+)(?:\s+(ASC|DESC)\b)?/i, (_, first, dir) =>
      first + (dir?.toUpperCase() === 'DESC' ? ' ASC' : ' DESC'));
    expect(await f.evaluate(sql => Engine.grade(__bw.F.task, sql).why, wrong)).toBe('order');
  } else if (scenario === 'partial' || scenario === 'extra') {
    wrong = correct.replace(/\bLIMIT\s+(\d+)$/i, (_, n) => 'LIMIT ' + (Number(n) + (scenario === 'extra' ? 1 : -1)));
    expect(await f.evaluate(sql => Engine.grade(__bw.F.task, sql).why, wrong)).toBe('rowcount');
  } else {
    // Keep the read-only prefix valid so SQLite can locate the misspelled keyword.
    wrong = correct.replace(/\bORDER\s+BY\b/i, 'ORDER SELEC');
    expect(wrong).not.toBe(correct);
    expect(await f.evaluate(sql => Engine.grade(__bw.F.task, sql).err, wrong)).toMatch(/Near "SELEC": syntax error/);
  }
  const before = scenario === 'syntax' && await resources(f);
  const retry = combat(f).getByRole('alert');
  if (scenario === 'syntax') {
    const originalViewport = page.viewportSize();
    await page.setViewportSize({ width:740, height:320 });
    await action(f, 'combat.help').click();
    const helpPage = menu(f, 'combat.help');
    const help = helpPage.locator('.menu-ui-content');
    await expect(helpPage.getByRole('heading', {name:'Query help', exact:true})).toBeVisible();
    await expect(help).toContainText('Reading a table');
    if (info.project.use.browserName === 'webkit' && info.project.use.isMobile) {
      // Playwright cannot send a mouse wheel in mobile WebKit.
      await help.evaluate(body=>body.scrollTop=body.scrollHeight);
    } else {
      await help.hover();
      await page.mouse.wheel(0, 1200);
    }
    await expect.poll(() => help.evaluate(body => body.scrollTop)).toBeGreaterThan(0);
    await back(f, 'combat.help').click();
    await page.setViewportSize(originalViewport);
  }
  await submit(f, wrong);
  expect(await f.evaluate(() => __bw.F.comparison.yours)).toBe(wrong);
  if (scenario === 'syntax') {
    await expect(retry).toContainText(/One free fix.*SELEC.*syntax error/);
    await expect(combat(f).locator('.query-yours mark')).toHaveText('SELEC');
    await expect(combat(f).locator('.query-pair mark:visible')).toHaveText('SELEC');
    expect(before.round).toBe(0);
    expect(await resources(f)).toEqual(before);
    expect(await f.evaluate(() => __bw.F.comparison.solution)).toBeUndefined();
    await expect(f.locator('.query-solution:visible')).toHaveCount(0);
    await expect(editor(f)).toHaveValue(wrong);
    const headingBox = await retry.boundingBox(), questionBox = await combat(f).locator('.activity-combat-query').boundingBox();
    expect(headingBox.y).toBeGreaterThanOrEqual(questionBox.y);
    expect(headingBox.y + headingBox.height).toBeLessThanOrEqual(questionBox.y + questionBox.height);
    const box = await action(f, 'combat.submit').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    await screenshot(page, info, 'query-syntax-fix');
    await submit(f, correct); await settled(f);await details(f);
    await expect(f.locator('.query-power')).toContainText('100% power');
  } else {
    await details(f);
    const full = feedback(f).locator('details');
    if (!await full.evaluate(node => node.open)) await full.locator('summary').click();
    await expect(feedback(f).locator('.query-yours')).toContainText(wrong);
    await expect(full.locator('mark')).not.toHaveCount(0);
    await expect(full.locator('.query-solution b')).toHaveText('Corrected query');
    expect(await f.evaluate(() => Engine.check(__bw.F.task, __bw.F.comparison.solution).ok)).toBe(true);
    // Feedback is present during the ordinary-speed animation, without an acknowledgement.
    await screenshot(page, info, 'query-' + scenario + '-animating');
    await settled(f);
    await expect(f.locator('.query-power')).toContainText(scenario === 'sorting' ? '85% power' : /[5-9]\d% power/);
    const box = await action(f, 'combat.finish').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    await screenshot(page, info, 'query-' + scenario + '-settled');
    await expect(full.locator('.query-solution pre')).toBeVisible();
    await toggleReview(full, info, false);
    await expect(full.locator('.query-solution pre')).toBeHidden();
    await toggleReview(full, info, true);
    await expect(full.locator('.query-solution pre')).toBeVisible();
  }
  expect(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await finish(f);
  expect(errors).toEqual([]);
});

test('query feedback · comparison completion survives unfavorable rolls and restores randomness', async ({ page }) => {
  const errors = observeErrors(page), f = await fixture(page, 'b101', true);
  await f.evaluate(() => {
    window.__feedbackOriginalRandom = Math.random;
    window.__feedbackMisses = () => .999;
    Math.random = window.__feedbackMisses;
  });
  try {
    await submit(f, await f.evaluate(() => __bw.F.task.sql)); await settled(f);
    expect(await f.evaluate(() => !!__bw.F.over)).toBe(false);
    await finish(f);
    expect(await f.evaluate(() => Math.random === window.__feedbackMisses)).toBe(true);
  } finally {
    await f.evaluate(() => {
      Math.random = window.__feedbackOriginalRandom;
      delete window.__feedbackOriginalRandom; delete window.__feedbackMisses;
    });
  }
  expect(errors).toEqual([]);
});

test('query feedback · damage scales with result progress and wrong attacks cannot kill', async ({ page }, info) => {
  const errors = observeErrors(page), f = await fixture(page, 'b101', true);
  await f.evaluate(() => {
    __bw.F.ent.combat.hp=__bw.F.ent.combat.max=__bw.F.foe.hp=__bw.F.foe.max=10000; __bw.F.ent.combat.profile.attackTime=100;
  });
  const progression = () => f.evaluate(() => ({skills:{...__bw.S.sk},stats:{...__bw.S.attr},xp:__bw.S.progression.xp}));
  const beforeProgression = await progression();
  const damage = [];
  for (const kind of ['full', 'half', 'wrong']) {
    if (kind !== 'full') await next(f, { needsMultiRowLimit: kind === 'half' });
    const sql = await f.evaluate(kind => kind === 'wrong' ? 'SELECT -987654321' : kind === 'half' ? __bw.F.task.sql.replace(/LIMIT (\d+)/, (_, n) => 'LIMIT ' + Math.ceil(Number(n) / 2)) : __bw.F.task.sql, kind);
    const before = await f.evaluate(() => { window.__feedbackRandom = Math.random; Math.random = () => .01; return __bw.F.foe.hp; });
    await submit(f, sql); await settled(f);
    damage.push(await f.evaluate(before => { Math.random = window.__feedbackRandom; return { dealt: before - __bw.F.foe.hp, power: __bw.F.queryPower, grade: __bw.F.res.grade }; }, before));
  }
  expect(damage[0].dealt).toBeGreaterThan(0); expect(damage[0].power).toBe(1);
  // Two integer-rounded swings allow at most one point per swing of rounding difference.
  expect(Math.abs(damage[1].dealt - damage[0].dealt * damage[1].power)).toBeLessThanOrEqual(2);
  expect(damage[1].dealt).toBeLessThan(damage[0].dealt);
  expect(damage[2]).toEqual({ dealt: 0, power: 0, grade: 'wrong' });
  expect(await progression()).toEqual(beforeProgression);
  await details(f);await expect(feedback(f)).toContainText('No useful effect');
  await screenshot(page, info, 'query-zero-power');
  expect(errors).toEqual([]);
});

test('registered combat replays WebKit SQL taps at 320px without duplicate edits', async ({ page }, info) => {
  const press = target => info.project.use.hasTouch ? target.tap() : target.click();
  await page.setViewportSize({ width: 320, height: 640 });
  const f = await fixture(page, 'b101', true);
  const workbench = combat(f).getByRole('region', { name: 'Combat SQL workbench' });
  const control = name => workbench.getByRole('button', { name, exact: true });
  const input = editor(f);
  await input.fill('SELECT ');
  await press(control('Tables'));
  await expect(workbench.getByRole('region', { name: 'Tables and columns' })).toBeVisible();
  await press(control('Commands'));
  await expect(workbench.getByRole('region', { name: 'SQL commands' })).toBeVisible();
  await press(control('Show keys'));
  await press(control('Symbols'));
  await expect(control('Letters')).toHaveAttribute('aria-pressed', 'true');
  await input.fill('rank');
  await press(control('>='));
  await expect(input).toHaveValue('rank>=');
  await press(control('1'));
  await expect(input).toHaveValue('rank>=1');
  await press(control('Letters'));
  await expect(control('q')).toBeVisible();
  await press(control('Hide keys'));
  await press(input);
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('inputmode', 'none');
  await page.setViewportSize({ width: 740, height: 320 });
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('rank>=1');
});

test('query feedback · long queries expand safely and the second syntax failure spends a turn', async ({ page }, info) => {
  const errors = observeErrors(page), f = await fixture(page, 'b101', true);
  await f.evaluate(() => { __bw.S.streak = 3; });
  const bad = '/* ' + 'a long harmless note '.repeat(16) + ' */\n' + (await f.evaluate(() => __bw.F.task.sql)).replace(/^SELECT/, 'SELEC');
  const workbench = combat(f).getByRole('region', { name: 'Combat SQL workbench' });
  const questionPanel = combat(f).locator('.combat-query-instructions');
  const questionSummary = questionPanel.getByText('Query instructions', { exact: true });
  await expect(questionPanel).toHaveAttribute('open', '');
  await questionSummary.click();
  await expect(questionPanel).not.toHaveAttribute('open', '');
  await questionSummary.press('Enter');
  await expect(questionPanel).toHaveAttribute('open', '');
  const keyboard = workbench.locator('.combat-query-keys');
  await expect(workbench.getByRole('region', { name: 'SQL commands' })).toBeVisible();
  await workbench.getByRole('button', { name: 'Show keys', exact: true }).click();
  const letter = keyboard.getByRole('button', { name: 'q', exact: true });
  const keyBox = await letter.boundingBox();
  const keyboardBox = await keyboard.boundingBox();
  expect(keyBox.width).toBeGreaterThanOrEqual(Math.min(44, Math.floor((keyboardBox.width - 27) / 10)));
  const viewport = page.viewportSize();
  const shortLandscape = viewport.width > viewport.height && viewport.height <= 460;
  expect(keyBox.height).toBeGreaterThanOrEqual(shortLandscape ? 32 : 44);
  await expect(workbench.getByRole('button', { name: 'Space', exact: true })).toBeInViewport({ ratio: 1 });
  await expect(workbench.getByRole('button', { name: 'New line', exact: true })).toBeInViewport({ ratio: 1 });
  await letter.click();
  await expect(editor(f)).toHaveValue('q');
  await workbench.getByRole('button', { name: 'Symbols', exact: true }).click();
  await keyboard.getByRole('button', { name: '1', exact: true }).click();
  await expect(editor(f)).toHaveValue('q1');
  const backspace = workbench.getByRole('button', { name: /^(Delete|Delete last character)$/ });
  await expect(backspace).toHaveCount(1);
  await backspace.click();
  await expect(editor(f)).toHaveValue('q');
  await workbench.getByRole('button', { name: 'Hide keys', exact: true }).click();
  await editor(f).click();
  await expect(editor(f)).toHaveAttribute('inputmode', 'none');
  await expect(editor(f)).toBeFocused();
  await expect(keyboard).toBeHidden();
  await editor(f).press('End');
  await editor(f).pressSequentially('w');
  await expect(editor(f)).toHaveValue('qw');
  await workbench.getByRole('button', { name: 'Tables', exact: true }).click();
  const instructions=combat(f).getByRole('region', {name: 'Tables and columns'}).locator('details').first();
  const toggle=instructions.locator(':scope > summary');
  const input=editor(f);
  await expect(instructions).toHaveAttribute('open','');
  await input.fill(bad);
  await input.evaluate(el=>el.setSelectionRange(8,13));
  await toggle.focus();
  await toggle.press('Enter');
  await expect(instructions).not.toHaveAttribute('open','');
  await expect(toggle).toBeFocused();
  await toggle.press('Space');
  await expect(instructions).toHaveAttribute('open','');
  await expect(instructions.locator('table')).toBeVisible();
  expect(await input.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd])).toEqual([bad,8,13]);
  const before = await resources(f);
  await submit(f, bad);
  expect(await resources(f)).toEqual(before);
  await expect(editor(f)).toHaveValue(bad);
  await expect(f.locator('.query-solution:visible')).toHaveCount(0);
  const retryQuery = combat(f).locator('.query-fix details').filter({has: f.locator('.query-yours')});
  const retryToggle = retryQuery.locator('summary');
  await expect(retryQuery).not.toHaveAttribute('open', '');
  await expect(retryToggle).toHaveText('Full query');
  await retryToggle.click();
  await expect(retryToggle).toHaveText('Show less');
  await expect(f.locator('.query-yours:visible pre')).toHaveText(bad);
  await expect(f.locator('.query-solution:visible')).toHaveCount(0);
  await expect(editor(f)).toHaveValue(bad);
  await expect(retryQuery).toHaveAttribute('open', '');
  await screenshot(page, info, 'query-expanded');
  await retryToggle.click();
  await submit(f, bad); await settled(f);
  const after = await resources(f);
  expect(after.round).toBe(before.round + 1);
  expect(after.streak).toBe(0);
  expect(await f.evaluate(() => __bw.F.queryPower)).toBe(0);
  await expect(f.locator('.query-solution:visible')).toHaveCount(0);
  await details(f);
  const full = feedback(f).locator('details');
  if (!await full.evaluate(node => node.open)) await full.locator('summary').click();
  await expect(full.locator('.query-yours pre')).toHaveText(bad);
  await expect(full.locator('.query-solution pre')).toHaveText(await f.evaluate(()=>__bw.F.task.sql));
  const nextBox = await action(f,'combat.finish').boundingBox();
  expect(nextBox.y + nextBox.height).toBeLessThanOrEqual(page.viewportSize().height);
  await screenshot(page, info, 'query-expanded-result-with-controls');
  await action(f, 'combat.finish').click();
  await expect(menu(f, 'combat.details')).toBeHidden();
  await expect(f.locator('#combat-result')).toBeHidden();
  expect(await f.evaluate(()=>__bw.F)).toBeNull();
  expect(errors).toEqual([]);
});

async function useAssist(f, tiers) {
  for (let tier = 1; tier <= tiers; tier++) {
    await action(f, 'combat.assist').click();
    await expect.poll(() => f.evaluate(() => __bw.F.assistTier)).toBe(tier);
    await expect(combat(f)).toContainText('Assist ' + tier);
  }
}

test('query feedback · equivalent SQL gets full power on an independent prompt', async ({ page }) => {
  const errors = observeErrors(page), f = await fixture(page, 'b101', true);
  await f.evaluate(() => { __bw.F.ent.combat.hp=__bw.F.ent.combat.max=__bw.F.foe.hp=__bw.F.foe.max=10000; __bw.F.ent.combat.profile.attackTime=100; });
  const reference = await f.evaluate(() => __bw.F.task.sql);
  const equivalent = 'SELECT * FROM (' + reference + ') AS chosen_items';
  await editor(f).fill(equivalent);
  await expect(action(f, 'combat.answer')).toHaveCount(0);
  await submit(f);
  await settled(f);
  expect(await f.evaluate(() => [__bw.F.res.ok, __bw.F.queryPower, __bw.F.attackAssistTier])).toEqual([true, 1, 0]);
  await expect(menu(f, 'combat.details').getByRole('region', {name: 'Query comparison'})).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const [tier, damageShare, xpShare] of [[1, .95, .85], [2, .90, .70], [3, .85, .55]]) {
  test(`query feedback · Assist ${tier} preserves the full grade and settles five attacks with the stated damage and XP`, async ({ page }, info) => {
    const errors = observeErrors(page), f = await fixture(page, 'b101', true, {readyForInput:true});
    const reference = await f.evaluate(() => __bw.F.task.sql);
    await expect(action(f, 'combat.answer')).toHaveCount(0);
    await action(f, 'combat.help').click();
    await expect(action(f, 'combat.hint')).toHaveCount(0);
    await back(f, 'combat.help').click();
    const beforeAssist = await resources(f);
    await useAssist(f, Math.min(tier, 2));
    if (tier === 3) {
      const assist = action(f, 'combat.assist');
      const confirm = action(f, 'combat.confirmAnswer');
      const answer = menu(f, 'combat.answer');
      const draft = await editor(f).inputValue();
      expect(draft).not.toBe(reference);
      const beforeConfirm = await resources(f);
      await assist.click();
      await expect(confirm).toBeVisible();
      await expect(answer).toContainText('85% damage');
      await expect(answer).toContainText('55% XP');
      await expect(answer).toContainText('No SQL mastery. Normal skill and attribute practice rules apply.');
      await expect(answer).not.toContainText(reference);
      await page.keyboard.press('Control+Enter');
      await expect(confirm).toBeVisible();
      expect(await resources(f)).toEqual(beforeConfirm);
      await expect(answer).not.toContainText(reference);
      await back(f, 'combat.answer').click();
      await expect(confirm).toBeHidden();
      await expect(assist).toBeFocused();
      await expect(editor(f)).toHaveValue(draft);
      expect(await resources(f)).toEqual(beforeConfirm);
      await assist.click();
      await confirm.click();
      await expect(confirm).toBeHidden();
      await expect(combat(f)).toContainText('Assist 3');
      await expect(editor(f)).toHaveValue(reference);
    }
    expect(await resources(f)).toEqual({...beforeAssist, assistTier: tier});

    const setup = await f.evaluate(({damageShare, xpShare}) => {
      const fight = __bw.F, enemy = fight.ent, state = enemy.combat, s = __bw.S;
      const world = __bw.A.worlds[__bw.A.world], circle = fight.kc;
      const w = BattleRules.WEAPONS.swords;
      // Fix the roll and remove equipment bonuses. Native mitigation and rounding still apply.
      s.eq = {weapon: s.eq.weapon};
      s.inv.find(item => item.id === s.eq.weapon).stats = {};
      s.boost = s.rest = s.ecologyStudyUntil = 0;
      const intent = BattleRules.intent({role: fight.drole, boss: false, magic: state.profile.magic, circle: fight.r}, state.round);
      const armor = fight.opponent.combat;
      const physicalFactor = armor ? (1 - BattleRules.rankMitigation(armor.armor, armor.ward, false)) * intent.physicalArmor
        : (fight.drole === 'armored' ? .8 : 1) * intent.physicalArmor;
      const strike = EquipmentRules.attack({skillId:'swords', skill:s.sk.swords, range:w.dmg, swings:w.swings,
        attributeFactor:Progression.physicalFactor(s), physicalFactor});
      const hit = strike.boostedDamage(w.dmg[0], damageShare);
      const hp = hit * w.swings * 4 + 1;
      Object.assign(state, {hp, max:hp, cooldown:120, windup:0});
      Object.assign(fight.foe, {hp, max:hp});
      // Use enough danger XP to make each percentage observable after rounding.
      const danger = 60;
      fight.opponent.diff = danger;
      const full = AdvancementRewards.killXP(danger);
      const random = Math.random, swing = Scene.FX.swing, remainingHp = [], queryCounts = [];
      Math.random = () => .01;
      Scene.FX.swing = function(from, to, ...args) {
        if(from === 'me' && to === enemy) { remainingHp.push(state.hp); queryCounts.push(state.queries); }
        return swing.call(this, from, to, ...args);
      };
      window.feedbackAssistCombat = {remainingHp, queryCounts, state, restore(){
        Math.random = random;
        Scene.FX.swing = swing;
      }};
      return {circle, hit, swings:w.swings, hp, xp:s.progression.xp, kills:s.stats.kills,
        xpAward:Math.round(full * xpShare), queries:state.queries,
        mastery:SqlMastery.summary(world, circle),
        practice:JSON.stringify([s.sk,s.attr,s.skills])};
    }, {damageShare, xpShare});
    try {
      if (tier < 3) await editor(f).fill(reference);
      await action(f, 'combat.submit').click();
      const first = await f.evaluate(() => {
        const fight = __bw.F, {sequence} = __bw.Combat.snapshot();
        return {ok:fight.res.ok, power:fight.queryPower, tier:fight.attackAssistTier,
          strikes:fight.strikes, pips:sequence.pips, bonus:sequence.bonusPercent};
      });
      expect(first).toEqual({ok:true, power:1, tier, strikes:Array(setup.swings).fill(setup.hit), pips:4, bonus:0});
      // Check the actual submitted answer before the remaining automatic strikes.
      const prompt=f.locator('#combat-sql-feedback');
      await expect(prompt).toHaveText('SQL ✓ 100%');
      await expect(feedback(f)).toBeHidden();
      if(info.project.use.hasTouch)await prompt.tap();
      else await prompt.press('Enter');
      const review=menu(f,'combat.details');
      await expect(feedback(f)).toContainText('Assist '+tier+' · '+Math.round(100*damageShare)+'% damage · '+Math.round(100*xpShare)+'% kill XP');
      await expect(feedback(f).locator('.query-power')).toBeVisible();
      await expect(review.locator('.sql-explain summary').first()).toHaveText('Explain my SQL');
      await expect(review.locator('.sql-worked pre')).toHaveText(reference);
      await toggleReview(review.locator('.sql-worked'),info,true);
      await toggleReview(review.locator('.sql-worked'),info,false);
      await closeDetails(f);
      await expect(feedback(f)).toBeHidden();
      await expect(loot(f)).toBeVisible({timeout:15000});
      await expect(loot(f).locator('.loot-sql-review,.query-power')).toHaveCount(0);
      await expect(prompt).toBeHidden();
      const settlement = () => f.evaluate(circle => {
        const {remainingHp, queryCounts, state} = window.feedbackAssistCombat;
        const s = __bw.S, world = __bw.A.worlds[__bw.A.world];
        // Scene.endChase resets queries at death. Check every swing and the reset.
        return {remainingHp, damage:state.damageByAssist, queryCounts, afterDeath:state.queries,
          xp:s.progression.xp, kills:s.stats.kills, mastery:SqlMastery.summary(world, circle),
          practice:JSON.stringify([s.sk,s.attr,s.skills])};
      }, setup.circle);
      const damage = [0, 0, 0, 0]; damage[tier] = setup.hp;
      const perAttack = setup.hit * setup.swings;
      const final = await settlement();
      expect(final).toEqual({
        remainingHp:[setup.hp-perAttack,setup.hp-2*perAttack,setup.hp-3*perAttack,1,0],
        damage, queryCounts:Array(5).fill(setup.queries+1), afterDeath:0, xp:setup.xp+setup.xpAward, kills:setup.kills+1,
        mastery:setup.mastery, practice:setup.practice
      });
      await collectSatchel(loot(f));
      await expect(loot(f)).toBeHidden();
      expect(await settlement()).toEqual(final);
    } finally {
      await f.evaluate(() => {
        window.feedbackAssistCombat.restore();
        delete window.feedbackAssistCombat;
      });
    }
    expect(errors).toEqual([]);
  });
}

test('query feedback · a fully assisted attack cannot switch into theft before committing the exchange', async ({ page }) => {
  const errors = observeErrors(page), f = await fixture(page, 'b104', true, { theft: true });
  await useAssist(f, 2);
  await action(f, 'combat.assist').click();
  await action(f, 'combat.confirmAnswer').click();
  const before=await resources(f);
  expect(before.assistTier).toBe(3);
  expect(Boolean(before.shown)).toBe(false);
  // Back resumes the world. Attribute only real hits from other creatures while the prompt is closed.
  const ambient = await f.evaluateHandle(()=>{
    const host=__bw.HOST, combatHit=host.combatHit, target=__bw.F.ent;
    const loss={hp:0,mana:0};
    host.combatHit=(enemy,...args)=>{
      if(__bw.F||enemy===target)return combatHit(enemy,...args);
      const {hp,mana}=__bw.S;
      const result=combatHit(enemy,...args);
      loss.hp+=hp-__bw.S.hp;
      loss.mana+=mana-__bw.S.mana;
      return result;
    };
    return {loss,restore:()=>{host.combatHit=combatHit;}};
  });
  await combat(f).getByRole('button',{name:'Close',exact:true}).click();
  await expect(f.locator('#combat-bar [data-id=steal]')).toBeVisible();
  await f.locator('#combat-bar [data-id=steal]').click();
  await expect(f.locator('#toast')).toContainText('before switching to theft');
  expect(await f.evaluate(()=>__bw.F)).toBeNull();
  await openRequiredBasic(f,f.locator('#combat-bar [data-id="basic.swords"]'));
  expect(await f.evaluate(()=>({act:__bw.F.act,stage:__bw.F.st,pocketsEmpty:__bw.F.ent.pocketsEmpty}))).toEqual({act:'fight',stage:'prompt',pocketsEmpty:false});
  const loss=await ambient.evaluate(({loss,restore})=>{restore();return loss;});
  await ambient.dispose();
  expect(await resources(f)).toEqual({...before,hp:before.hp-loss.hp,mana:before.mana-loss.mana});
  expect(errors).toEqual([]);
});

test('query feedback · a contextual tip preserves full power and excludes readiness evidence', async ({ page }) => {
  const errors = observeErrors(page), f = await fixture(page, 'b101', true, { withTip: true });
  const task = await f.evaluate(() => {
    const { sql, fingerprint, newTeaching } = __bw.F.task;
    __bw.F.ent.combat.hp=__bw.F.ent.combat.max=__bw.F.foe.hp=__bw.F.foe.max=10000;
    __bw.F.ent.combat.profile.attackTime=100;
    return { sql, fingerprint, newTeaching };
  });
  expect(task.newTeaching).toBe(false);
  await action(f, 'combat.help').click();
  expect(await f.evaluate(()=>!!__bw.F.readinessHelp)).toBe(false);
  await action(f, 'combat.tip').click();
  await back(f, 'combat.help').click();
  await expect(combat(f)).toContainText(await f.evaluate(()=>__bw.F.task.tip));
  await submit(f, task.sql);
  await settled(f);
  expect(await f.evaluate(key => {
    const learning = __bw.A.learning;
    return { power: __bw.F.queryPower, recorded: learning.recent.some(entry => entry.key === key),
      scored: !!learning.evidence.select?.attempts.some(entry => entry.key === key) };
  }, task.fingerprint)).toEqual({ power: 1, recorded: true, scored: false });
  expect(errors).toEqual([]);
});

test('query feedback · a requested contract answer gives reduced pay without SQL practice or keys', async ({ page }) => {
  const errors = observeErrors(page), f = await game(page);
  await f.evaluate(() => {
    const { A: account, S: character } = __bw;
    character.gold = 100;
    character.hints = 0;
    character.eq = {};
    delete character.done.c103;
    delete character.seen.c103;
    delete account.paid.c103;
    delete account.cmds.c103;
    __bw.START.contract({ id: 'c103' });
  });
  await f.locator('[data-a=qturn]').click();
  const query = f.locator('#enc');
  const helpToggle = query.getByRole('button', { name: 'Help', exact: true });
  const help = query.getByRole('region', { name: 'Query help', exact: true });
  await helpToggle.click();
  await expect(helpToggle).toHaveAttribute('aria-pressed', 'true');
  const hint = help.locator('[data-a=hint]');
  for (const label of ['Hint · free', 'Answer shape · 14 gold', 'Show answer · 30 gold']) {
    await expect(hint).toHaveText(label);
    await hint.click();
  }
  const shown = help.locator('.hintbox').last();
  await expect(shown).toContainText('FROM safety_drills');
  await expect(shown).toContainText('ORDER BY trials DESC, id ASC');
  await helpToggle.click();
  await expect(helpToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(help).toBeHidden();
  await expect(query.getByRole('textbox', { name: 'SQL query', exact: true })).toBeVisible();
  await expect(query.getByRole('button', { name: 'New line', exact: true })).toBeVisible();
  const sqlPractice = () => f.evaluate(() => ({
    gold: __bw.S.gold, hints: __bw.S.hints, skills: __bw.S.skills, commands: __bw.A.cmds, completed: __bw.S.done.c103
  }));
  const before = await sqlPractice();
  expect(before.gold).toBe(56);
  expect(before.commands.c103).toBe(1);
  const contract = f.locator('#enc');
  await contract.locator('#sql').fill(await f.evaluate(() => __bw.Q.task.sql));
  await contract.locator('#kb [data-fn=run]').click();
  await expect(contract).toContainText('Exercise done');
  const after = await sqlPractice();
  expect(after.gold - before.gold).toBe(6);
  expect(after.completed.hint).toBe(3);
  expect(after.skills).toEqual(before.skills);
  expect(after.commands).toEqual(before.commands);
  expect(after.hints).toBe(before.hints);
  expect(errors).toEqual([]);
});

test('query feedback · public save import and visible battle controls support release verification', async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  // The local fixture server supplies SQL for this rehearsal; the hosted run
  // uses the production dependency and asserts the absence of debug handles.
  await require('./battle-release').battleRelease(page, info, { hosted: false });
  expect(errors).toEqual([]);
});

test('query feedback · mark a teacher without losing the SQL draft or spending a turn',async({page},info)=>{
  const errors=observeErrors(page), f=await fixture(page,'b101',true,{family:'sort'});
  const draft='SELECT order_id';
  await editor(f).fill(draft);
  const before=await resources(f);
  await f.evaluate(() => {
    __bw.F.task.concepts = ['select', 'sort', 'limit', 'arithmetic', 'filter'];
  });
  await action(f, 'combat.help').click();
  const helpPage = menu(f, 'combat.help');
  const content = helpPage.locator('.menu-ui-content');
  const teachers = content.getByRole('button', { name: /^Mark teacher/ });
  const returnToQuery = back(f, 'combat.help');
  await expect(teachers).toHaveCount(5);
  await expect(returnToQuery).toHaveCount(1);
  await expect(action(f, 'combat.hint')).toHaveCount(0);
  await expect(content.getByRole('heading', { name: 'Sorting rows' })).toBeVisible();
  await expect(content.locator('.menu-ui-group-details').filter({ hasText: 'ORDER BY' }).first())
    .toContainText('Practice example');

  const viewport = page.viewportSize();
  for (const [width, height] of [[320, 640], [390, 720], [844, 390], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await content.evaluate(node => { node.scrollTop = 0; });
    const backTarget = await returnToQuery.boundingBox();
    expect(backTarget.width).toBeGreaterThanOrEqual(44);
    expect(backTarget.height).toBeGreaterThanOrEqual(44);
    expect(backTarget.x + backTarget.width).toBeLessThanOrEqual(width);
    for (const teacher of await teachers.all()) {
      await teacher.scrollIntoViewIfNeeded();
      await expect(teacher).toBeInViewport();
      const geometry = await teacher.evaluate(button => {
        const rect = button.getBoundingClientRect();
        const label = button.querySelector('.menu-ui-row-label');
        const range = label.ownerDocument.createRange();
        range.selectNodeContents(label);
        const rendered = range.getBoundingClientRect();
        return { left: rect.left, right: rect.right, height: rect.height,
          labelFits: rendered.left >= rect.left && rendered.right <= rect.right && rendered.bottom <= rect.bottom,
          scrollsHorizontally: button.closest('.menu-ui-content').scrollWidth >
            button.closest('.menu-ui-content').clientWidth };
      });
      expect(geometry.left).toBeGreaterThanOrEqual(0);
      expect(geometry.right).toBeLessThanOrEqual(width);
      expect(geometry.height).toBeGreaterThanOrEqual(44);
      expect(geometry.labelFits).toBe(true);
      expect(geometry.scrollsHorizontally).toBe(false);
    }
    expect(await returnToQuery.boundingBox()).toEqual(backTarget);
    await content.evaluate(node => { node.scrollTop = 0; });
    await screenshot(page, info, 'query-help-' + width);
  }
  await page.setViewportSize({ width: 320, height: 640 });

  const filter = content.getByRole('button', { name: /^Mark teacher.*Choosing rows with WHERE/ });
  await filter.click();
  const marked = content.getByRole('button', { name: /^Marked for after battle.*Choosing rows with WHERE/ });
  await expect(marked).toBeInViewport();
  expect(await marked.evaluate(button => {
    const label = button.querySelector('.menu-ui-row-label');
    return label.scrollWidth <= label.clientWidth && label.scrollHeight <= button.clientHeight;
  })).toBe(true);
  await screenshot(page, info, 'query-help-marked-320');
  await page.setViewportSize(viewport);
  expect(await f.evaluate(() => __bw.S.sqlLesson)).toBe('filter');
  expect(await resources(f)).toEqual(before);
  const identity = JSON.stringify(',"combat.teacher","sort",');
  const button = menu(f, 'combat.help').locator('[data-menu-action="combat.teacher"][data-menu-target*=' + identity + ']');
  await expect(button).toContainText('Tallyport');
  await button.click();
  await expect(button).toContainText('Marked for after battle');
  await screenshot(page,info,'sort-teacher-marked');
  await back(f, 'combat.help').click();
  await expect(editor(f)).toHaveValue(draft);
  expect(await resources(f)).toEqual(before);
  expect(await f.evaluate(()=>[__bw.S.trackedTask,__bw.S.sqlLesson])).toEqual(['sql-lesson','sort']);
  await combat(f).getByRole('button',{name:'Close',exact:true}).click();
  await f.evaluate(()=>{__bw.Combat.cancel();Scene.enterHall(1);});
  await f.waitForFunction(()=>Scene.inHall()===1);
  await f.evaluate(()=>__bw.HOST.interact(Scene.find(e=>e.kind==='student'&&e.i===0)));
  const lesson = menu(f, 'ledger.lessons.specialist');
  const services = menu(f, 'services.town');
  await expect(services.or(lesson).or(f.locator('dialog[data-story-scene]'))).toBeVisible();
  if (await services.isVisible()) {
    await services.getByRole('button', { name: 'Talk to the student', exact: true }).click();
  }
  await require('./first-day-helper').studentGreeting(f);
  await expect(lesson).toContainText('Your marked lesson');
  const begin = registeredAction(lesson, 'ledger.command', 'suggested');
  await expect(begin).toHaveAccessibleName('Begin lesson');
  await begin.click();
  const query = f.locator('#enc');
  await expect(query.locator('.lesson-demo[data-demo=sort]')).toBeVisible();
  expect(await f.evaluate(() => __bw.S.sqlLesson)).toBeUndefined();
  await query.locator('.q-head [data-a=qleave]').click();
  await expect(query).toBeHidden();
  await expect(begin).toBeFocused();
  expect(errors).toEqual([]);
});

test('registered combat keeps the native SQL editor and Run above the reduced viewport', async ({ page }, info) => {
  const press = target => info.project.use.hasTouch ? target.tap() : target.click();
  const frame = await fixture(page, 'b101', true);
  const panel = combat(frame);
  const input = editor(frame);
  const run = action(frame, 'combat.submit');
  const hideKeys = panel.getByRole('button', { name: 'Hide keys', exact: true });
  if (await hideKeys.isVisible()) await press(hideKeys);
  await press(input);
  await expect(input).toBeFocused();
  await input.pressSequentially('SELECT 42');
  await input.press('ArrowLeft');
  try {
    for (const { width, height, visible } of [
      { width: 390, height: 720, visible: 265 },
      { width: 844, height: 390, visible: 138 }
    ]) {
      // Desktop window resizing reduces the layout viewport itself. A phone keyboard
      // leaves the layout viewport in place and reduces only the visual viewport.
      await page.setViewportSize({ width, height: info.project.use.hasTouch ? height : visible });
      if (info.project.use.hasTouch) {
        await frame.evaluate(size => {
          Object.defineProperty(visualViewport, 'height', { configurable: true, value: size });
          visualViewport.dispatchEvent(new Event('resize'));
        }, visible);
      }
      await expect(input).toBeFocused();
      await expect(input).toHaveValue('SELECT 42');
      expect(await input.evaluate(field => [field.selectionStart, field.selectionEnd])).toEqual([8, 8]);
      await expect.poll(() => input.evaluate(field => {
        const box = field.getBoundingClientRect();
        const body = field.closest('.menu-ui-content').getBoundingClientRect();
        const bottom = Math.min(body.bottom, visualViewport.offsetTop + visualViewport.height);
        return Math.min(box.bottom, bottom) - Math.max(box.top, body.top, visualViewport.offsetTop);
      })).toBeGreaterThanOrEqual(44);
      await expect.poll(() => run.evaluate(button => {
        const box = button.getBoundingClientRect();
        const centre = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return box.bottom <= visualViewport.offsetTop + visualViewport.height + 1 && button.contains(centre);
      })).toBe(true);
      await expect(panel.locator('.combat-query-highlight .caret')).toBeInViewport();
      await screenshot(page, info, 'registered-native-sql-' + width);
    }
  } finally {
    await frame.evaluate(() => {
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
  }
});
