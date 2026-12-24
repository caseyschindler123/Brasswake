const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage} = require('./menu-helpers');
const { expect } = require('@playwright/test');

function observeErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  page.on('requestfailed', request => errors.push(request.url() + ': ' + request.failure()?.errorText));
  return errors;
}

async function dismissCoach(page) {
  const button = page.locator('[data-a="coachok"]');
  if (await button.isVisible()) await button.click();
}

async function warmCharacterPickerAudio(page) {
  // Start the real audio warmup before the slot click starts the world asset load.
  await page.locator('[data-menu-page="start.world"]:visible').getByRole('heading', {name: 'Brasswake', exact: true}).click();
  await expect.poll(() => page.evaluate(() => Sound.status().effects)).toMatchObject({
    cached: expect.arrayContaining(['s_hit', 's_hurt', 's_bow']),
    loading: [],
    queued: [],
  });
}

async function screenshot(page, info, name) {
  const file = info.outputPath(name + '.png');
  await page.screenshot({ path: file, animations: 'disabled' });
  await info.attach(name, { path: file, contentType: 'image/png' });
}

async function playerFlow(page, info) {
  const settled = waitForWorldRequests(page);
  const {sessionPage, sessionAction, sessionField, backSession, openSettings, chooseCreationAppearance} = require('./session-ui');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await expect(page.locator('#st-load')).toBeHidden({ timeout: 45000 });
  await expect(sessionPage(page, 'start.world').getByRole('heading', {name: 'Brasswake', exact: true})).toBeVisible();
  await screenshot(page, info, 'title');
  await sessionAction(page, 'new').first().click();
  await chooseCreationAppearance(page,'Release Tester',"mage");
  await sessionAction(page, 'begin').click();
  await require('./intro-helper').skipArrival(page,'Release Tester');
  await expect(sessionPage(page, 'start.world')).toBeHidden();
  await expect(page.locator('#stage canvas').first()).toBeVisible();
  await expect(page.locator('#hud')).toContainText('Release Tester');
  await screenshot(page, info, 'world');

  await page.locator('#nav [data-t="ledger"]').click();
  await dismissCoach(page);
  const ledger = registeredPage(page, 'ledger.progress');
  const sandbox = ledger.locator('[data-registered-activity="sandbox"]');
  await expect(ledger).toBeVisible();
  await expect(ledger.getByRole('heading', {name: 'Ledger', exact: true})).toBeVisible();
  await expect(ledger.locator('#sql,#kb')).toHaveCount(0);
  await selectRegisteredSection(ledger, 'sandbox', 'ledger.section', sandbox);
  await sandbox.locator('#sql').fill('/* release check; */ SELECT 42 AS release_check; -- finished;');
  await sandbox.getByRole('button',{name:'Run',exact:true}).click();
  await expect(sandbox.locator('#con-out')).toContainText('release_check');
  await expect(sandbox.locator('#con-out td').first()).toHaveText('42');
  await screenshot(page, info, 'sql-result');
  await closeRegisteredPage(ledger);
  await page.locator('#nav [data-t="ledger"]').click();
  await selectRegisteredSection(ledger, 'lessons', 'ledger.section');
  const firstSql = ledger.getByRole('button', {name: 'First SQL lesson', exact: true});
  await expect(firstSql, 'The Lessons catalogue preserves the original SQL reference').toBeVisible();
  await firstSql.click();
  const reference = registeredPage(page, 'ledger.lessons.intro');
  await expect(reference.getByRole('heading', {name: 'Your first SQL queries', exact: true})).toBeVisible();
  const tables = reference.locator('table.res');
  await expect(tables.first()).toContainText('101');
  await expect(reference).toContainText('SELECT chooses columns');
  await expect(tables).toHaveCount(4);
  for (const table of await tables.all()) await expect(table).toBeVisible();
  await screenshot(page, info, 'odalys-sql-reference');
  await reference.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(reference).toBeHidden();
  await expect(ledger).toBeVisible();
  await expect(firstSql).toBeFocused();
  await closeRegisteredPage(ledger);
  await page.getByRole('button', {name: 'Open map', exact: true}).click();
  await dismissCoach(page);
  const map = registeredPage(page, 'map');
  await expect(map).toContainText('Walking charts the terrain around you');
  const chart = map.locator('.cmap-frame');
  const travel = map.getByRole('button', {name: /^Travel(?: to |$)/});
  for (const name of ['Town', 'Region', 'World']) {
    const mode = map.getByRole('button', {name, exact: true});
    await mode.click();
    await expect(mode).toHaveAttribute('aria-pressed', 'true');
    await expect(chart.locator('img')).toBeVisible();
    await expect(travel).toHaveCount(0);
  }
  await map.getByRole('button', {name: 'Zoom in', exact: true}).click();
  await expect(chart).toHaveAttribute('data-zoom', '1');
  await map.getByRole('button', {name: 'Zoom out', exact: true}).click();
  await expect(chart).toHaveAttribute('data-zoom', '0');
  await expect(map.locator('.ferry-routes polyline')).toHaveCount(0);
  await expect(map.getByRole('button', {name: 'Aldermoot · Capital', exact: true})).toHaveCount(0);
  await screenshot(page, info, 'world-map-exploration');
  await closeRegisteredPage(map);


  await page.locator('#nav [data-t="bag"]').click();
  await dismissCoach(page);
  const bag = registeredPage(page, 'bag.items');
  await expect(bag).toBeVisible();
  await expect(bag.getByRole('heading', {name: 'Bag', exact: true})).toBeVisible();
  await closeRegisteredPage(bag);
  await page.locator('#nav [data-t="hero"]').click();
  await dismissCoach(page);
  const characterMenu = registeredPage(page, 'character');
  const characterRows = characterMenu.locator('[data-menu-row]');
  const rowIds = () => characterRows.evaluateAll(rows => rows.map(row => row.dataset.menuRow).sort());
  await expect.poll(rowIds, { message: 'Character Skills contains exactly the 23 game skills' }).toEqual([
    'alchemy', 'anatomy', 'archery', 'carpentry', 'eval', 'farming', 'fencing', 'fishing',
    'harvesting', 'healing', 'hiding', 'inscription', 'lockpicking', 'magery', 'meditation',
    'parrying', 'resisting', 'smith', 'stealing', 'stealth', 'swords', 'tactics', 'taming',
  ]);
  await selectRegisteredSection(characterMenu, 'attributes', 'character.section');
  await expect.poll(rowIds, { message: 'Character Attributes contains exactly the three attributes' })
    .toEqual(['dex', 'int', 'str']);
  await closeRegisteredPage(characterMenu);
  for (const [id, name] of [['hp', 'HP'], ['mana', 'Mana'], ['stamina', 'Stamina']]) {
    await expect(page.locator(`#hud [data-resource=${id}]`).getByRole('meter', { name })).toBeVisible();
  }
  const pointDetail = registeredPage(page, 'character.detail');
  const pointReview = registeredPage(page, 'character.review');
  const openDevelopment = () => page.locator('#hud [data-a=progression]').click();
  const stageAndConfirm = async (skill, line) => {
    if (line.startsWith('Reclaim')) {
      await registeredAction(characterMenu, 'character.batch').click();
      const batch = registeredPage(page, 'character.retrainBatch');
      await batch.getByRole('spinbutton', { name: /^Magery/ }).fill('2');
      await registeredAction(batch, 'character.command', 'batch-reclaim').click();
    } else {
      await characterMenu.locator('summary').filter({ hasText: 'Crafting & Gathering' }).click();
      const add = registeredAction(characterMenu, 'character.command', JSON.stringify([skill,'add-point']));
      await add.click();
      await add.click();
    }
    const preview = registeredAction(characterMenu,'character.inspect',skill);
    if (line.startsWith('Reclaim')) await expect(preview).toContainText('2 staged');
    else {
      await expect(preview.locator('.menu-ui-row-note')).toHaveText('+2');
      await expect(preview.locator('.menu-ui-count')).toHaveText('32');
    }
    await characterMenu.getByRole('button', {name: 'Review changes', exact: true}).click();
    await expect(pointReview).toContainText(line);
    await registeredAction(pointReview, 'character.command', 'confirm-points').click();
  };
  await openDevelopment();
  await selectRegisteredSection(characterMenu, 'development', 'character.section');
  await registeredAction(characterMenu, 'character.inspect', 'retrain-creation').click();
  await registeredAction(pointDetail, 'character.command', 'reclaim').click();
  await stageAndConfirm('magery', 'Reclaim 2 in Magery');
  await closeRegisteredPage(characterMenu);
  await openDevelopment();
  await stageAndConfirm('alchemy', 'Invest 2 in Alchemy');
  await closeRegisteredPage(characterMenu);
  await openSettings(page);
  await sessionAction(page, 'saves').click();
  await sessionAction(page, 'backup').click();
  await sessionAction(page, 'copyPage').click();
  const code = await sessionField(page, 'code').inputValue();
  const account = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  expect(account).toMatchObject({v:10,era:1});
  expect(account.worlds).toHaveLength(3);
  const world = account.worlds[account.world], character = world.slots[world.cur];
  expect(character).toMatchObject({
    name: 'Release Tester', v: 8, uid: expect.stringMatching(/\S/),
    horse: { owned: false, mounted: false },
  });
  expect(character).toMatchObject({sk:{magery:38,alchemy:32},progression:{era:1,correctionRemaining:8}});
  await backSession(page);
  await backSession(page);
  await sessionAction(page, 'import').click();
  await sessionField(page, 'code').fill(code);
  await sessionAction(page, 'load').click({noWaitAfter:true});
  await require('./intro-helper').waitForSavedCharacter(page);
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#hud')).toContainText('Release Tester');
  // Import can select town music on a later audio tick, after an earlier networkidle event.
  // Let the restored scene actually start its theme before intentionally unloading it.
  if (await page.evaluate(() => Sound.pref().mu && Sound.state() === 'running')) {
    await expect.poll(() => page.evaluate(() => Sound.status())).toMatchObject({
      playing: 'm_tallyport', loading: [],
    });
  }
  await page.waitForLoadState('networkidle');
  await settled();
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const roster = sessionPage(page, 'start.world');
  const play = sessionAction(page, 'play').filter({hasText: 'Release Tester'});
  await expect(play).toContainText('Release Tester');
  await roster.locator('[data-menu-section][aria-current="true"]').click();
  await expect(roster.locator('.menu-ui-message')).toBeEmpty();
  await expect(play).toBeVisible();
  await expect(play).toBeEnabled();
  await play.focus();
  await expect(play).toBeFocused();
  // The slot starts an in-page scene load. Observe entry through the existing
  // readiness check rather than waiting for browser navigation after Enter.
  await play.press('Enter', { noWaitAfter: true });
  await require('./intro-helper').waitForSavedCharacter(page);
  await expect(page.locator('#hud')).toContainText('Release Tester');
  await openDevelopment();
  await expect(characterMenu.getByRole('heading', {name: 'Character development', exact: true})).toBeVisible();
  await expect(registeredAction(characterMenu, 'character.inspect', 'magery')).toContainText('38');
  await characterMenu.locator('summary').filter({ hasText: 'Crafting & Gathering' }).click();
  await expect(registeredAction(characterMenu, 'character.inspect', 'alchemy')).toContainText('32');
  await selectRegisteredSection(characterMenu, 'development', 'character.section');
  await expect(registeredAction(characterMenu, 'character.inspect', 'retrain-creation')).toContainText('8');
  await closeRegisteredPage(characterMenu);
  await screenshot(page, info, 'restored-character');
}

// A navigation lifecycle event can predate later sprite and footstep fetches.
// Start observing before entry and wait for this world's last requests before a deliberate reload.
function waitForWorldRequests(page) {
  const pending = new Set();
  let changed = Date.now();
  page.on('request', request => { pending.add(request); changed = Date.now(); });
  const finished = request => { pending.delete(request); changed = Date.now(); };
  page.on('requestfinished', finished);
  page.on('requestfailed', finished);
  return () => expect.poll(() => pending.size === 0 && Date.now() - changed >= 550).toBe(true);
}

module.exports = { observeErrors, playerFlow, screenshot, waitForWorldRequests, warmCharacterPickerAudio };
