const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const { screenshot } = require('./flow');
const { waitForSavedCharacter } = require('./intro-helper');
const { open: openDev } = require('./dev-helper');
const { fixtureAccount, fixtureCharacter } = require('./progression-fixture');
const { chooseCreationAppearance, chooseWorld, sessionAction } = require('./session-ui');

const route = (page, id) => page.locator('[data-menu-page="' + id + '"]:visible');
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('brasswake.acct.v10')));
const scopeChanged = 'The active character or world changed.';

async function approachTownContact(page, kind) {
  await page.evaluate(kind => {
    const target = Scene.find(entity => entity.kind === kind && entity.r === 1);
    if (!target) throw Error('Missing Tallyport contact: ' + kind);
    const { map } = Scene.debug();
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const x = target.x + dx, y = target.y + dy, cell = y * map.w + x;
      if (x < 0 || y < 0 || x >= map.w || y >= map.h ||
          map.solid[cell] || map.t[cell] === 4 || map.occ.has(cell)) continue;
      Scene.hop(x, y);
      return;
    }
    throw Error('No open approach to ' + target.name);
  }, kind);
}

async function watchScopeNotices(page) {
  await page.locator('#toast').evaluate((root, message) => {
    window.testScopeNotices = [];
    new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.textContent === message || node.textContent === '') window.testScopeNotices.push(node.textContent);
        }
      }
    }).observe(root, { childList: true });
  }, scopeChanged);
}

test('a fresh character boards the Marigold without a stale session notice', async ({ page }) => {
  await page.goto('/index.html?visual_test=1');
  await watchScopeNotices(page);
  await sessionAction(page, 'new').first().click();
  await chooseCreationAppearance(page, 'Aster', 'mage');
  await sessionAction(page, 'begin').click();
  await waitForSavedCharacter(page);
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase', 'rescue');
  const account = await stored(page);
  expect(account.worlds[0].slots[0].name).toBe('Aster');
  expect(await page.evaluate(() => window.testScopeNotices)).toEqual([]);
});

test('world selection dismisses its own picker and still warns about a genuinely stale picker', async ({ page }) => {
  await page.goto('/index.html?visual_test=1');
  await watchScopeNotices(page);
  await chooseWorld(page, 1);
  const expectedNotices = await page.evaluate(() => window.testScopeNotices.slice());
  const stale = route(page, 'start.world').getByRole('button', { name: 'World 1', exact: true });
  await stale.focus();
  await expect(stale).toBeFocused();
  // Simulate a world change outside the picker while its old controls are still mounted.
  await page.evaluate(() => CharacterWorlds.select(__bw.A, 2));
  await page.keyboard.press('Enter');
  await expect(route(page, 'start.world')).toHaveCount(0);
  await expect(page.locator('#toast').getByText(scopeChanged, { exact: true }).last()).toBeVisible();
  expect(await page.evaluate(() => __bw.A.world)).toBe(2);
  expect((await stored(page)).world).toBe(1);
  const allNotices = await page.evaluate(() => window.testScopeNotices);
  expect(allNotices.slice(expectedNotices.length)).toEqual([scopeChanged]);
  expect(expectedNotices).toEqual([]);
});

test('keyboard Close returns to Notice board before and after saving a daily drill', async ({ page }) => {
  await openDev(page);
  await page.evaluate(() => {
    __bw.S.stats.ok = Math.max(4, __bw.S.stats.ok);
  });
  await approachTownContact(page, 'board');
  const contact = page.getByRole('button', { name: 'Notice board', exact: true });
  const board = route(page, 'ledger.lessons.drillList');
  const open = async () => {
    await contact.focus();
    await page.keyboard.press('Enter');
    await expect(board).toBeVisible();
  };
  const close = async () => {
    await board.getByRole('button', { name: 'Close', exact: true }).press('Enter');
    await expect(board).toHaveCount(0);
    await expect(contact).toBeFocused();
  };

  await open();
  await close();
  await open();
  const collect = board.locator('[data-menu-action="ledger.command"][data-menu-target="collect"]');
  if (await collect.count()) await collect.click();
  const drills = board.locator('button[data-menu-action="open.ledger.lessons.drill"]');
  await expect(drills).toHaveCount(5);
  await drills.first().click();
  const drill = route(page, 'ledger.lessons.drill');
  await drill.getByRole('button', { name: 'Begin drill', exact: true }).click();
  const encounter = page.locator('#enc'), editor = encounter.locator('#sql');
  await expect(editor).toBeEditable();
  await editor.fill(await page.evaluate(() => __bw.Q.task.sql));
  await encounter.locator('#kb [data-fn="run"]').click();
  await expect(encounter.locator('.q-body')).toContainText('Drill done');
  await expect.poll(async () => {
    const account = await stored(page);
    const world = account?.worlds[account.world];
    return world?.slots[world.cur]?.rounds?.tasks.filter(task => task.done).length;
  }).toBe(1);
  await encounter.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(encounter).toBeHidden();
  await drill.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(board).toContainText('1 of 5 drills complete');
  await close();
});

test('Town nursery restores the real mouse and keyboard launcher without borrowing touch focus', async ({ page }, info) => {
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(() => window.Dev || document.documentElement.dataset.devError, null, { timeout: 45000 });
  expect(await page.evaluate(() => document.documentElement.dataset.devError)).toBeUndefined();
  await approachTownContact(page, 'farmnursery');
  const contact = page.getByRole('button', { name: 'Town nursery', exact: true });
  const nursery = route(page, 'services.town');
  const close = async () => {
    await expect(nursery.getByRole('heading', { name: 'Town nursery', exact: true })).toBeVisible();
    await nursery.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(nursery).toHaveCount(0);
    await expect(contact).toBeVisible();
  };

  await contact.click();
  await close();
  await expect(contact).toBeFocused();

  await contact.press('Enter');
  await close();
  await expect(contact).toBeFocused();

  await contact.evaluate(button => { button.blur(); button.click(); });
  await close();
  await expect(contact).not.toBeFocused();

  if (info.project.use.hasTouch) {
    await contact.evaluate(button => {
      button.addEventListener('click', () => {
        window.nurseryNativeFocus = document.activeElement === button;
      }, { capture: true, once: true });
    });
    await contact.tap();
    await close();
    if (await page.evaluate(() => window.nurseryNativeFocus)) await expect(contact).toBeFocused();
    else await expect(contact).not.toBeFocused();
  }
});

test('session creation retains the typed name and class when backing out of appearance', async ({ page }) => {
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const roster = route(page, 'start.world');
  await roster.getByRole('button', { name: /new character/i }).first().click();
  const details = route(page, 'start.character');
  await details.getByRole('textbox', { name: 'Name', exact: true }).fill('Aster');
  await details.getByRole('button', { name: 'Mage', exact: true }).click();
  await details.getByRole('button', { name: 'Next', exact: true }).click();
  const appearance = route(page, 'start.appearance');
  await expect(appearance.getByRole('heading', { name: 'Your appearance' })).toBeVisible();
  await appearance.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(details.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Aster');
  await expect(details.getByRole('button', { name: 'Mage', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('unreadable save recovery rejects an invalid file and preserves the original bytes', async ({ page }) => {
  const unreadable = '{ this is not a save';
  await page.addInitScript(raw => {
    if (localStorage.getItem('session-recovery-seeded')) return;
    localStorage.setItem('session-recovery-seeded', 'yes');
    localStorage.setItem('brasswake.acct.v10', raw);
  }, unreadable);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const recovery = route(page, 'settings.saves.recovery');
  await expect(recovery.getByRole('heading', { name: 'Save needs recovery' })).toBeVisible();
  const rawFile = page.waitForEvent('download');
  await recovery.getByRole('button', { name: 'Back up stored save' }).click();
  const downloaded = await rawFile;
  expect(downloaded.suggestedFilename()).toBe('Brasswake-recovery.txt');
  expect(await fs.readFile(await downloaded.path(), 'utf8')).toBe(unreadable);
  await recovery.getByRole('button', { name: 'Load a v10 backup' }).click();
  const restore = route(page, 'settings.saves.import');
  await restore.getByLabel('Choose a save file').setInputFiles({
    name: 'broken.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid')
  });
  await expect(restore.getByRole('status')).toContainText('not a valid Brasswake save');
  await expect(restore.getByRole('textbox', { name: 'Save code' })).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('brasswake.acct.v10'))).toBe(unreadable);

  const historical = fixtureAccount();
  historical.world = 1;
  historical.worlds[0].main = historical.worlds[0].cur = 0;
  historical.worlds[0].slots[0] = fixtureCharacter({ name: 'First Household', v: 9 });
  historical.worlds[1].main = historical.worlds[1].cur = 0;
  historical.worlds[1].slots[0] = fixtureCharacter({ name: 'Recovered Aster', v: 9 });
  const backup = Buffer.from(JSON.stringify(historical), 'utf8').toString('base64');
  await restore.getByLabel('Choose a save file').setInputFiles({
    name: 'historical.txt', mimeType: 'text/plain', buffer: Buffer.from(backup)
  });
  await expect(restore.getByRole('status')).toContainText('Choose Load');
  expect(await page.evaluate(() => localStorage.getItem('brasswake.acct.v10'))).toBe(unreadable);
  await restore.getByRole('button', { name: 'Load', exact: true }).click();
  await waitForSavedCharacter(page);
  const recovered = await stored(page);
  expect(recovered.world).toBe(1);
  expect(recovered.worlds.map(world => world.slots[0]?.name ?? null)).toEqual(['First Household','Recovered Aster',null]);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await expect(route(page,'start.world').getByRole('button', { name: /Recovered Aster/ })).toBeVisible();
});

test('the world deletion warning keeps the original world through a rejected phrase', async ({ page }) => {
  const account = fixtureAccount();
  account.worlds[0].slots[0] = fixtureCharacter({ name: 'Aster' });
  account.worlds[0].main = 0;
  account.worlds[0].cur = 0;
  await page.addInitScript(value => localStorage.setItem('brasswake.acct.v10', JSON.stringify(value)), account);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await route(page, 'start.world').getByRole('button', { name: 'Delete this world' }).click();
  await route(page, 'start.delete.warning').getByRole('button', { name: 'Continue to verification' }).click();
  const verify = route(page, 'start.delete.verify');
  await verify.getByRole('textbox', { name: 'Confirmation' }).fill('DELETE WORLD 2');
  await verify.getByRole('button', { name: 'Permanently delete world' }).click();
  await expect(verify.getByRole('status')).toContainText('Nothing was deleted');
  expect((await stored(page)).worlds[0].slots[0].name).toBe('Aster');
});

const {checkEvidence, registerSessionCreationTest} = require('./menu-gallery-lanes');
registerSessionCreationTest(test);
require('./menu-gallery-places').registerTownServicesTest(checkEvidence);

test('a resumed roster drops a household deleted in a different tab and cannot revive it', async ({ page, context }, info) => {
  if (info.project.use.isMobile) await page.setViewportSize({width:390,height:720});
  test.setTimeout(120000);
  const url='/index.html?visual_test=1';
  const account=fixtureAccount();
  for (const [i,name] of ['Retained Rowan','Deleted Ash'].entries()) {
    account.worlds[i].slots[0]=fixtureCharacter({name});
    account.worlds[i].main=account.worlds[i].cur=0;
  }
  account.world=1;
  await page.addInitScript(value=>{
    if (!sessionStorage.getItem('roster-replacement-seeded')) {
      localStorage.setItem('brasswake.acct.v10',JSON.stringify(value));
      sessionStorage.setItem('roster-replacement-seeded','yes');
    }
    // A suspended document may miss the original storage event.
    addEventListener('storage',event=>event.stopImmediatePropagation(),{capture:true});
  },account);
  await page.goto(url);
  const roster=route(page,'start.world');
  const oldPlay=roster.getByRole('button',{name:/Deleted Ash/});
  await expect(oldPlay).toBeVisible({timeout:45000});
  const oldControl=await oldPlay.elementHandle();
  const editor=await context.newPage();
  try {
    await editor.goto(url);
    await route(editor,'start.world').getByRole('button',{name:'Delete this world'}).click();
    await route(editor,'start.delete.warning').getByRole('button',{name:'Continue to verification'}).click();
    const verify=route(editor,'start.delete.verify');
    await verify.getByRole('textbox',{name:'Confirmation'}).fill('DELETE WORLD 2');
    await verify.getByRole('button',{name:'Permanently delete world'}).click();
    await expect(route(editor,'start.world').getByRole('button',{name:/Deleted Ash/})).toHaveCount(0);
    const removed=await editor.evaluate(()=>localStorage.getItem('brasswake.acct.v10'));
    expect(JSON.parse(removed).worlds[1].slots.every(slot=>slot===null)).toBe(true);

    await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    const recovery=route(page,'settings.saves.recovery');
    await expect(recovery.getByText('The save on this device changed.',{exact:false})).toBeVisible();
    await expect(roster).toHaveCount(0);
    await expect(recovery.getByRole('button',{name:'Back up progress from this tab'})).toBeVisible();
    await expect(recovery.getByRole('button',{name:'Load a v10 backup'})).toHaveCount(0);
    await screenshot(page, info, 'recovery-replaced-world');
    await oldControl.evaluate(button=>{
      if (button.isConnected) throw new Error('The old Play control was not retired');
      button.click();
    });
    expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'))).toBe(removed);

    await page.reload();
    await expect(roster.getByRole('button',{name:/New character/}).first()).toBeVisible({timeout:45000});
    await expect(roster.getByRole('button',{name:/Deleted Ash/})).toHaveCount(0);
    await chooseWorld(page,0);
    await expect(roster.getByRole('button',{name:/Retained Rowan/})).toBeVisible();
    expect((await stored(page)).worlds[1].slots.every(slot=>slot===null)).toBe(true);
  } finally {
    await editor.close();
  }
});

test('a device read failure keeps a valid save untouched until a normal reload can read it', async ({ page }, info) => {
  if (info.project.use.isMobile) await page.setViewportSize({width:390,height:720});
  const account=fixtureAccount();
  account.worlds[0].slots[0]=fixtureCharacter({name:'Saved Rowan'});
  account.worlds[0].main=account.worlds[0].cur=0;
  const before=JSON.stringify(account);
  await page.addInitScript(raw=>{
    const key='brasswake.acct.v10';
    if (sessionStorage.getItem('test-read-recovery')) return;
    sessionStorage.setItem('test-read-recovery','yes');
    localStorage.setItem(key,raw);
    const get=Storage.prototype.getItem;
    window.readsRejected=0;
    Storage.prototype.getItem=function(name) {
      if (this===localStorage && name===key) {
        window.readsRejected++;
        throw new DOMException('Synthetic blocked device read','SecurityError');
      }
      return get.call(this,name);
    };
    window.originalDeviceBytes=()=>get.call(localStorage,key);
  },before);
  await page.goto('/index.html?visual_test=1');
  const recovery=route(page,'settings.saves.recovery');
  await expect(recovery.getByText('Brasswake cannot read device storage.',{exact:false})).toBeVisible({timeout:45000});
  await expect(recovery.getByRole('button',{name:/^(Load a v10 backup|Back up)/})).toHaveCount(0);
  expect(await page.evaluate(()=>window.readsRejected)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>window.originalDeviceBytes())).toBe(before);
  await screenshot(page, info, 'recovery-blocked-read');
  await page.reload();
  await expect(route(page,'start.world').getByRole('button',{name:/Saved Rowan/})).toBeVisible({timeout:45000});
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'))).toBe(before);
});
