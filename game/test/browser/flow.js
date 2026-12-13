const {chooseCreationAppearance}=require('./creation-helper');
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
  await page.locator('#title h1').click();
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
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await expect(page.locator('#st-load')).toBeHidden({ timeout: 45000 });
  await expect(page.locator('#title h1')).toHaveText('Brasswake');
  await screenshot(page, info, 'title');
  await page.locator('[data-a="newslot"]').first().click();
  await chooseCreationAppearance(page,'Release Tester',"mage");
  await page.locator('[data-a="begin"]').click();
  await require('./intro-helper').skipArrival(page,'Release Tester');
  await expect(page.locator('#title')).toBeHidden();
  await expect(page.locator('#stage canvas').first()).toBeVisible();
  await expect(page.locator('#hud')).toContainText('Release Tester');
  await screenshot(page, info, 'world');

  await page.locator('#nav [data-t="ledger"]').click();
  await dismissCoach(page);
  await expect(page.locator('#view [data-s=grimoire]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-a="lsub"][data-s="sandbox"]').click();
  await expect(page.locator('#view #sql,#view #kb')).toHaveCount(0);
  await page.getByRole('button',{name:'Write SQL'}).click();
  await page.locator('#view #sql').fill('/* release check; */ SELECT 42 AS release_check; -- finished;');
  await page.locator('[data-a="conrun"]').click();
  await expect(page.locator('#con-out')).toContainText('release_check');
  await expect(page.locator('#con-out td').first()).toHaveText('42');
  await screenshot(page, info, 'sql-result');
  await page.locator('#view .sandbox-header').getByRole('button',{name:'Close'}).click();
  await page.locator('#nav [data-t=ledger]').click();
  await expect(page.locator('#view [data-s=grimoire]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-a=reviewintro]').click();
  await expect(page.locator('#sheet table.res').first()).toContainText('Aster');
  await expect(page.locator('#sheet')).toContainText('SELECT chooses columns');
  await expect(page.locator('#sheet .res')).toHaveCount(4);
  await screenshot(page, info, 'odalys-sql-reference');
  await page.locator('#sheet .sheet-x').click();

  await page.locator('#view .pclose').click();
  await page.locator('#minimap').click();
  await dismissCoach(page);
  await expect(page.locator('#view')).toContainText('Walking charts the terrain around you');
  await expect(page.locator('.cmap-frame img')).toBeVisible();
  await expect(page.locator('[data-a=cmaptravel]')).toHaveCount(0);
  await page.locator('[data-a=cmapview][data-mode=world]').click();
  await expect(page.locator('.ferry-routes polyline')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Aldermoot · Capital', exact: true })).toHaveCount(0);
  await screenshot(page, info, 'world-map-exploration');


  await page.locator('#nav [data-t="bag"]').click();
  await dismissCoach(page);
  await expect(page.locator('#nav [data-t="bag"]')).toHaveAttribute('aria-current', 'page');
  await page.locator('#nav [data-t="hero"]').click();
  await dismissCoach(page);
  await expect(page.locator('#view [data-a=progressdetail][data-stat="0"]')).toHaveCount(23);
  for (const [id, name] of [['hp', 'HP'], ['mana', 'Mana'], ['stamina', 'Stamina']]) {
    await expect(page.locator(`#hud [data-resource=${id}]`).getByRole('meter', { name })).toBeVisible();
  }
  const sheet = page.locator('#sheet');
  await page.locator('#hud [data-a=progression]').click();
  await sheet.locator('summary').filter({hasText:'Retrain'}).click();
  await sheet.locator('[data-a=progression][data-id=creation]').click();
  await sheet.locator('[data-a=progressdetail][data-id=magery]').click();
  await sheet.locator('#progress-count').fill('2');
  await sheet.getByRole('button',{name:'Reclaim',exact:true}).click();
  await expect(sheet).toContainText('Reclaim 2 in Magery');
  await sheet.locator('[data-a=confirmprogress]').click();
  await sheet.locator('[data-a=progressdetail][data-id=alchemy]').click();
  await sheet.locator('#progress-count').fill('2');
  await sheet.getByRole('button',{name:'Invest',exact:true}).click();
  await expect(sheet).toContainText('Invest 2 in Alchemy');
  await sheet.locator('[data-a=confirmprogress]').click();
  await sheet.locator('.sheet-x').click();
  await page.locator('[data-a=skilltab][data-id=attributes]').click();
  await expect(page.locator('#view [data-a=progressdetail][data-stat="1"]')).toHaveCount(3);
  await page.locator('[data-a=charactersettings]').click();
  await page.locator('#view [data-a=backup]').click();
  await sheet.locator('[data-a="export"]').click();
  const code = await page.locator('#savebox').inputValue();
  const account = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  expect(account).toMatchObject({v:10,era:1});
  expect(account.worlds).toHaveLength(3);
  const world = account.worlds[account.world], character = world.slots[world.cur];
  expect(character).toMatchObject({
    name: 'Release Tester', v: 8, uid: expect.stringMatching(/\S/),
    horse: { owned: false, mounted: false },
  });
  expect(character).toMatchObject({sk:{magery:38,alchemy:32},progression:{era:1,correctionRemaining:8}});
  await page.locator('.sheet-x').click();
  await page.locator('#view [data-a="import"]').click();
  await page.locator('#savebox').fill(code);
  await page.locator('[data-a="doimport"]').click({noWaitAfter:true});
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
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const play = page.locator('[data-a="playslot"]');
  await expect(play).toContainText('Release Tester');
  await page.locator('[data-a=worldpick][aria-pressed=true]').click();
  await expect(page.locator('#picker-load [role=status]')).toBeEmpty();
  await expect(play).toBeVisible();
  await expect(play).toBeEnabled();
  await play.focus();
  await expect(play).toBeFocused();
  // The slot starts an in-page scene load. Observe entry through the existing
  // readiness check rather than waiting for browser navigation after Enter.
  await play.press('Enter', { noWaitAfter: true });
  await require('./intro-helper').waitForSavedCharacter(page);
  await expect(page.locator('#hud')).toContainText('Release Tester');
  await page.locator('#hud [data-a=progression]').click();
  await expect(sheet.getByRole('heading', { name: 'Character development', exact: true })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Magery · 38', exact: true })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Alchemy · 32', exact: true })).toBeVisible();
  await sheet.getByText('Retrain', { exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Starting correction · 8 skill points', exact: true })).toBeVisible();
  await sheet.locator('.sheet-x').click();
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
