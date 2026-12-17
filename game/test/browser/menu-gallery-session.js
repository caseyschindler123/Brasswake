'use strict';

const fs = require('node:fs/promises');
const {expect} = require('@playwright/test');
const {registeredPage, closeRegisteredPage} = require('./menu-helpers');
const {chooseWorld, openSettings, sessionAction, sessionField, classChoice, backSession} = require('./session-ui');
const {fixtureAccount, fixtureCharacter} = require('./progression-fixture');
const {waitForSavedCharacter} = require('./intro-helper');

const deviceKey = 'brasswake.acct.v10';
const slot = (page, name) => sessionAction(page, 'play').filter({hasText: name});

function savedAccount() {
  const account = fixtureAccount();
  const first = account.worlds[0], second = account.worlds[1];
  first.main = first.cur = second.main = second.cur = 0;
  first.slots[0] = fixtureCharacter({name: 'Gallery Ada'});
  first.slots[1] = fixtureCharacter({name: 'Gallery Bryn'});
  second.slots[0] = fixtureCharacter({name: 'Gallery Cora'});
  return account;
}

async function boot({page, installRouteProbe}, raw) {
  if (raw !== undefined) {
    await page.addInitScript(({key, raw}) => {
      const seeded = key + '.gallery-seeded';
      if (sessionStorage.getItem(seeded)) return;
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
      sessionStorage.setItem(seeded, '1');
    }, {key: deviceKey, raw});
  }
  await installRouteProbe(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout: 45000});
}

async function capture({page, info, readRouteEvidence, inspectMenu, captureMenu}, id, pageId, state) {
  const menu = registeredPage(page, pageId);
  await expect(menu).toBeVisible();
  const route = await readRouteEvidence(page);
  expect(route.entry.pageId).toBe(pageId);
  const inspection = await inspectMenu(menu);
  return {id, route, state, capture: await captureMenu(menu, inspection, page, info, {id, variant: 'default'})};
}

async function startup(context, sample, fixture, result, caller = null) {
  const {page, info, readRouteEvidence, writeStartupObservation} = context;
  const {entry: after} = await readRouteEvidence(page);
  const entry = sample.route.entry;
  if (result === 'terminal-entry') expect(after).toBeNull();
  else expect(after.instanceId).toBe((result === 'guarded' ? entry : caller).instanceId);
  await writeStartupObservation(page, info, {
    id: sample.id, variant: 'default', fixture, ...sample.capture,
    observation: {entry, caller, after, result, state: sample.state}
  });
}

async function recordWorld(context, sample, fixture, before, caller, back, close) {
  const {page, info, auditCoverage, readRouteEvidence, writeObservation} = context;
  const {entry, pages, captured: scene} = sample.route;
  const {actions} = await readRouteEvidence(page);
  const observation = {id: sample.id, entry, caller, back, scene, close,
    actions: actions.slice(before.actions.length)};
  expect(auditCoverage({list: () => pages}, [sample.id], [observation])).toEqual([]);
  await writeObservation(page, info, {
    id: sample.id, variant: 'default', fixture, ...sample.capture, observation
  });
}

async function creationJourney(context) {
  const {page} = context;
  const fixture = 'new-world-creation';
  await boot(context);
  const roster = registeredPage(page, 'start.world');
  const newCharacter = sessionAction(page, 'new').first();
  await expect(sessionAction(page, 'play')).toHaveCount(0);
  await expect(newCharacter).toBeEnabled();
  const empty = await capture(context, 'M001', 'start.world', 'roster.empty');
  await page.keyboard.press('Escape');
  await expect(roster).toBeVisible();
  await startup(context, empty, fixture, 'guarded');
  await newCharacter.click();

  const details = registeredPage(page, 'start.character');
  const name = details.getByRole('textbox', {name: 'Name', exact: true});
  const characterClass = classChoice(page, 'mage');
  await expect(sessionAction(page, 'appearance')).toBeDisabled();
  await name.fill('Gallery Ada');
  await characterClass.click();
  await expect(sessionAction(page, 'appearance')).toBeEnabled();
  const named = await capture(context, 'M003', 'start.character');
  await sessionAction(page, 'appearance').click();

  const appearance = registeredPage(page, 'start.appearance');
  await expect(appearance.getByRole('heading', {name: 'Your appearance'})).toBeVisible();
  const preview = appearance.locator('[data-session-preview]');
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate(canvas =>
    canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]
  )).toBeGreaterThan(0);
  const dressed = await capture(context, 'M004', 'start.appearance');
  await backSession(page);
  await expect(name).toHaveValue('Gallery Ada');
  await expect(characterClass).toHaveAttribute('aria-pressed', 'true');
  await startup(context, dressed, fixture, 'back', named.route.entry);
  const back = details.getByRole('button', {name: 'Back', exact: true});
  await back.press('Enter');
  const discard = page.getByRole('alertdialog', {name: 'Discard your unsaved entries?'});
  await discard.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(name).toHaveValue('Gallery Ada');
  await back.click();
  await discard.getByRole('button', {name: 'Leave', exact: true}).click();
  await expect(roster).toBeVisible();
  await expect(newCharacter).toBeFocused();
  await startup(context, named, fixture, 'back', empty.route.entry);

  await newCharacter.click();
  await name.fill('Gallery Ada');
  await characterClass.click();
  await sessionAction(page, 'appearance').click();
  await sessionAction(page, 'begin').click();
  await expect(page.locator('#onboard')).toContainText('Hold on', {timeout: 45000});
  await expect.poll(() => page.evaluate(() => {
    const {S} = __bw;
    return S.prologue?.name || S.name;
  })).toBe('Gallery Ada');
}

async function deletionJourney(context) {
  const {page} = context;
  const fixture = 'three-characters-in-two-worlds';
  await boot(context, JSON.stringify(savedAccount()));
  const roster = registeredPage(page, 'start.world');
  await expect(slot(page, 'Gallery Ada')).toContainText('Main character');
  await expect(slot(page, 'Gallery Bryn')).toContainText('Supporting character');
  await chooseWorld(page, 1);
  await expect(slot(page, 'Gallery Cora')).toBeVisible();
  await expect(slot(page, 'Gallery Ada')).toHaveCount(0);
  await chooseWorld(page, 0);
  const populated = await capture(context, 'M002', 'start.world', 'roster.populated');
  await page.keyboard.press('Escape');
  await startup(context, populated, fixture, 'guarded');

  const chooseCharacter = sessionAction(page, 'deletePicker');
  await chooseCharacter.click();
  const picker = registeredPage(page, 'start.delete');
  const candidate = picker.getByRole('button', {name: /Gallery Bryn/});
  await expect(candidate).toBeEnabled();
  const choices = await capture(context, 'M005', 'start.delete');
  await candidate.click();
  const warning = registeredPage(page, 'start.delete.warning');
  await expect(warning.getByRole('heading', {name: 'Delete Gallery Bryn?'})).toBeVisible();
  await expect(sessionAction(page, 'backup')).toBeEnabled();
  const characterWarning = await capture(context, 'M006', 'start.delete.warning', 'delete.character');
  await backSession(page);
  await expect(candidate).toBeFocused();
  await startup(context, characterWarning, fixture, 'back', choices.route.entry);
  await backSession(page);
  await expect(chooseCharacter).toBeFocused();
  await startup(context, choices, fixture, 'back', populated.route.entry);

  const deleteWorld = sessionAction(page, 'deleteWorld');
  await deleteWorld.click();
  await expect(warning.getByRole('heading', {name: /Delete World 1/})).toBeVisible();
  const worldWarning = await capture(context, 'M007', 'start.delete.warning', 'delete.world');
  await sessionAction(page, 'verify').click();
  const verify = registeredPage(page, 'start.delete.verify');
  const phrase = sessionField(page, 'phrase');
  await expect(verify).toContainText('DELETE WORLD 1');
  const verification = await capture(context, 'M008', 'start.delete.verify');
  const original = await page.evaluate(key => localStorage.getItem(key), deviceKey);
  await phrase.fill('DELETE WORLD 2');
  await sessionAction(page, 'delete').click();
  await expect(verify).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), deviceKey)).toBe(original);
  await backSession(page);
  await expect(warning).toBeVisible();
  await startup(context, verification, fixture, 'back', worldWarning.route.entry);
  await backSession(page);
  await expect(deleteWorld).toBeFocused();
  await startup(context, worldWarning, fixture, 'back', populated.route.entry);
  await expect(roster).toBeVisible();
  await expect(slot(page, 'Gallery Ada')).toBeVisible();
  await expect(slot(page, 'Gallery Bryn')).toBeVisible();
}

async function settingsJourney(context) {
  const {page, readRouteEvidence, expectSceneRestored} = context;
  const fixture = 'tallyport-saved-characters';
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {configurable: true, value: () => false});
  });
  await boot(context, JSON.stringify(savedAccount()));
  await slot(page, 'Gallery Ada').click();
  await waitForSavedCharacter(page);
  const opener = page.getByRole('button', {name: 'Settings', exact: true});
  const before = await readRouteEvidence(page);
  await openSettings(page);
  const settings = registeredPage(page, 'settings');
  const initial = await readRouteEvidence(page);
  const volume = settings.getByRole('slider', {name: 'Music volume', exact: true});
  await expect(volume).toHaveAttribute('aria-valuetext', /%$/);
  const settingsSample = await capture(context, 'M199', 'settings');
  await volume.focus();
  await volume.press('End');
  await expect(volume).toHaveAttribute('aria-valuetext', '100%');
  await volume.press('Home');
  await expect(volume).toHaveAttribute('aria-valuetext', '0%');
  expect(await page.evaluate(() => Sound.pref().muVolume)).toBe(0);

  const offlineLauncher = sessionAction(page, 'offline');
  await offlineLauncher.click();
  const offline = registeredPage(page, 'settings.offline');
  await expect(offline.getByRole('heading', {name: 'Offline play', exact: true})).toBeVisible();
  await expect(sessionAction(page, 'offlineHelp')).toBeEnabled();
  const offlineSample = await capture(context, 'M200', 'settings.offline');
  await sessionAction(page, 'offlineHelp').click();
  await expect(registeredPage(page, 'settings.offline.help')).toContainText('airplane mode');
  await backSession(page);
  await backSession(page);
  await expect(offlineLauncher).toBeFocused();
  const offlineBack = (await readRouteEvidence(page)).entry;

  const savesLauncher = sessionAction(page, 'saves');
  await savesLauncher.click();
  const saves = registeredPage(page, 'settings.saves');
  const savesCaller = (await readRouteEvidence(page)).entry;
  const backupLauncher = sessionAction(page, 'backup');
  await backupLauncher.click();
  const backup = registeredPage(page, 'settings.saves.backup');
  await expect(backup.getByRole('button', {name: 'Save file', exact: true})).toBeEnabled();
  const backupSample = await capture(context, 'M201', 'settings.saves.backup');
  const pendingBackup = page.waitForEvent('download');
  await sessionAction(page, 'saveFile').click();
  const backupFile = await pendingBackup;
  expect(backupFile.suggestedFilename()).toMatch(/^Brasswake-save-/);
  const portable = await fs.readFile(await backupFile.path(), 'utf8');
  expect(JSON.parse(Buffer.from(portable.trim(), 'base64').toString('utf8')).worlds[0].slots[0].name).toBe('Gallery Ada');

  await sessionAction(page, 'copyPage').click();
  const code = registeredPage(page, 'settings.saves.code');
  const saveCode = code.getByRole('textbox', {name: 'Save code', exact: true});
  const exported = JSON.parse(Buffer.from(await saveCode.inputValue(), 'base64').toString('utf8'));
  expect(exported.worlds[0].slots[0].name).toBe('Gallery Ada');
  await expect(sessionAction(page, 'copy')).toBeEnabled();
  const codeSample = await capture(context, 'M202', 'settings.saves.code');
  await sessionAction(page, 'copy').click();
  await expect(code.getByRole('status')).toContainText(/Save code (copied|selected)/);
  await backSession(page);
  await expect(sessionAction(page, 'copyPage')).toBeFocused();
  const codeBack = (await readRouteEvidence(page)).entry;
  await backSession(page);
  await expect(backupLauncher).toBeFocused();
  const backupBack = (await readRouteEvidence(page)).entry;

  const loadLauncher = sessionAction(page, 'import');
  await loadLauncher.click();
  const load = registeredPage(page, 'settings.saves.import');
  await expect(load.getByRole('heading', {name: 'Load save', exact: true})).toBeVisible();
  const loadSample = await capture(context, 'M203', 'settings.saves.import');
  const saved = await page.evaluate(key => localStorage.getItem(key), deviceKey);
  await load.getByLabel('Choose a save file').setInputFiles({
    name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid')
  });
  await expect(load.getByRole('status')).toContainText('not a valid Brasswake save');
  expect(await page.evaluate(key => localStorage.getItem(key), deviceKey)).toBe(saved);
  await backSession(page);
  await expect(loadLauncher).toBeFocused();
  const loadBack = (await readRouteEvidence(page)).entry;
  await expect(saves).toBeVisible();
  await backSession(page);
  await expect(savesLauncher).toBeFocused();
  await closeRegisteredPage(settings);
  await expect(opener).toBeFocused();
  const close = await expectSceneRestored(page, initial.captured);
  await recordWorld(context, settingsSample, fixture, before, null, null, close);
  await recordWorld(context, offlineSample, fixture, before, settingsSample.route.entry, offlineBack, close);
  await recordWorld(context, backupSample, fixture, before, savesCaller, backupBack, close);
  await recordWorld(context, codeSample, fixture, before, backupSample.route.entry, codeBack, close);
  await recordWorld(context, loadSample, fixture, before, savesCaller, loadBack, close);
}

async function recoveryJourney(context) {
  const {page} = context;
  const unreadable = '{ unreadable gallery save';
  await boot(context, unreadable);
  const recovery = registeredPage(page, 'settings.saves.recovery');
  await expect(recovery.getByRole('heading', {name: 'Save needs recovery', exact: true})).toBeVisible();
  const recoverySample = await capture(context, 'M205', 'settings.saves.recovery');
  const pending = page.waitForEvent('download');
  await sessionAction(page, 'rawBackup').click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('Brasswake-recovery.txt');
  expect(await fs.readFile(await download.path(), 'utf8')).toBe(unreadable);

  await sessionAction(page, 'import').click();
  const restore = registeredPage(page, 'settings.saves.import');
  await restore.getByLabel('Choose a save file').setInputFiles({
    name: 'gallery-recovery.txt', mimeType: 'text/plain',
    buffer: Buffer.from(Buffer.from(JSON.stringify(savedAccount())).toString('base64'), 'ascii')
  });
  await expect(restore.getByRole('status')).toContainText('Choose Load');
  expect(await page.evaluate(key => localStorage.getItem(key), deviceKey)).toBe(unreadable);
  await sessionAction(page, 'load').click();
  await waitForSavedCharacter(page);
  expect(await page.evaluate(() => __bw.S.name)).toBe('Gallery Ada');
  await startup(context, recoverySample, 'unreadable-device-save', 'terminal-entry');
}

async function conflictJourney(context) {
  const {page, readRouteEvidence, expectSceneRestored} = context;
  const fixture = 'forked-device-and-account-saves';
  await page.addInitScript(() => {
    const documents = new Map();
    const key = 'data/users/gallery-cloud/acct-progression-v1';
    const db = {
      doc: path => ({
        get: async () => {
          const snapshot = documents.get(path);
          return {exists: !!snapshot, data: () => structuredClone(snapshot)};
        },
        set: async snapshot => { documents.set(path, structuredClone(snapshot)); }
      })
    };
    window.claude = {use: async service => service === 'db' ? db : {id: async () => 'gallery-cloud'}};
    window.galleryCloud = {
      current: () => documents.get(key),
      fork: (base, json) => documents.set(key, {id: 'gallery-remote', parent: base, lineage: [base], json})
    };
  });
  await boot(context, JSON.stringify(savedAccount()));
  await slot(page, 'Gallery Ada').click();
  await waitForSavedCharacter(page);

  const opener = page.getByRole('button', {name: 'Settings', exact: true});
  const before = await readRouteEvidence(page);
  await openSettings(page);
  await sessionAction(page, 'saves').click();
  // Settle a deliberate checkpoint with the scene paused before creating competing saves.
  await sessionAction(page, 'save').click();
  const checkpoint = ({key, fork}) => {
    const raw = localStorage.getItem(key);
    const device = JSON.parse(raw);
    const receipt = JSON.parse(localStorage.getItem(key + '.cloud'));
    const base = galleryCloud.current();
    const world = device?.worlds[device.world];
    const uid = world?.slots[world.cur]?.uid;
    const aligned = !!base && !!receipt && base.id === receipt.id && base.id === receipt.baseId &&
      receipt.rev === device?.rev && base.json === raw;
    const sameOwner = uid === __bw.S.uid && device?.world === __bw.A.world;
    if (fork && aligned && sameOwner) {
      const remote = JSON.parse(base.json);
      remote.rev++;
      remote.worlds[remote.world].slots[world.cur].name = 'Gallery account Ada';
      if (!ProgressionSnapshots.accountFrom(remote)) throw Error('Invalid gallery account fixture');
      galleryCloud.fork(base.id, JSON.stringify(remote));
      __bw.S.bank.gold += 7;
    }
    return {uid, world: device?.world, aligned, sameOwner, checkpointId: base?.id, deviceRev: device?.rev};
  };
  const confirmed = {uid: 'gallery-ada', world: 0, aligned: true, sameOwner: true};
  await expect.poll(() => page.evaluate(checkpoint, {key: deviceKey}), {timeout: 30000}).toMatchObject(confirmed);
  expect(await page.evaluate(checkpoint, {key: deviceKey, fork: true})).toMatchObject(confirmed);

  await sessionAction(page, 'save').click();
  const conflictLauncher = sessionAction(page, 'conflict');
  await expect(conflictLauncher).toBeVisible({timeout: 30000});
  const caller = (await readRouteEvidence(page)).entry;
  await conflictLauncher.click();
  const conflict = registeredPage(page, 'settings.saves.conflict');
  await expect(conflict).toContainText('different progress');
  await expect(conflict.getByRole('button', {name: 'Continue this device', exact: true})).toBeEnabled();
  const remote = conflict.getByRole('button', {name: 'Continue account', exact: true});
  await expect(remote).toBeEnabled();
  const sample = await capture(context, 'M204', 'settings.saves.conflict');
  const pendingBackup = page.waitForEvent('download');
  await conflict.getByRole('button', {name: 'Back up account', exact: true}).click();
  const backup = await pendingBackup;
  const code = await fs.readFile(await backup.path(), 'utf8');
  expect(JSON.parse(Buffer.from(code.trim(), 'base64').toString('utf8')).worlds[0].slots[0].name)
    .toBe('Gallery account Ada');

  const stale = await remote.elementHandle();
  await backSession(page);
  await expect(conflictLauncher).toBeFocused();
  const back = (await readRouteEvidence(page)).entry;
  const savedBranches = () => page.evaluate(key => ({
    device: localStorage.getItem(key),
    receipt: localStorage.getItem(key + '.cloud'),
    account: galleryCloud.current(),
    world: __bw.A.world, uid: __bw.S.uid, bank: __bw.S.bank.gold
  }), deviceKey);
  const beforeStale = await savedBranches();
  await stale.dispatchEvent('click');
  await expect(conflictLauncher).toBeVisible();
  expect(await savedBranches()).toEqual(beforeStale);
  expect(beforeStale).toMatchObject({world: 0, uid: 'gallery-ada', bank: 7});
  await backSession(page);
  await closeRegisteredPage(registeredPage(page, 'settings'));
  await expect(opener).toBeFocused();
  const close = await expectSceneRestored(page, sample.route.captured);
  await recordWorld(context, sample, fixture, before, caller, back, close);
}

async function developerJourney(context) {
  const {page, installRouteProbe} = context;
  const fixture = 'hosted-shore-practice';
  await boot(context, JSON.stringify(savedAccount()));
  await installRouteProbe(page);
  await sessionAction(page, 'practiceMode').click();
  const picker = registeredPage(page, 'dev.practice');
  const activity = picker.getByRole('button', {name: 'Shore and boat fishing', exact: true});
  await expect(activity).toBeVisible({timeout: 45000});
  const pickerSample = await capture(context, 'M206', 'dev.practice');
  await page.keyboard.press('Escape');
  await startup(context, pickerSample, fixture, 'guarded');
  await activity.click();

  const options = registeredPage(page, 'dev.practice.options');
  const rank = options.getByRole('combobox', {name: 'Fishing skill', exact: true});
  const position = options.getByRole('combobox', {name: 'Starting position', exact: true});
  await expect(position).toHaveValue('quay');
  await rank.selectOption('45');
  const optionsSample = await capture(context, 'M207', 'dev.practice.options');
  await backSession(page);
  await expect(activity).toBeFocused();
  await startup(context, optionsSample, fixture, 'back', pickerSample.route.entry);

  const original = await page.evaluate(key => localStorage.getItem(key), deviceKey);
  await activity.click();
  await rank.selectOption('45');
  await sessionAction(page, 'practiceStart').click();
  const bar = page.locator('#practice-bar');
  await expect(bar.locator('[data-practice-label]')).toHaveText('Shore and boat fishing', {timeout: 45000});
  await expect(page.getByRole('group', {name: /^Fishing water\./})).toBeVisible();
  await expect.poll(() => page.evaluate(key => {
    const temporary = JSON.parse(PracticeBoot.storage.getItem(key));
    const world = temporary?.worlds[temporary.world];
    return world?.slots[world.cur]?.sk.fishing;
  }, deviceKey)).toBe(45);
  expect(await page.evaluate(key => localStorage.getItem(key), deviceKey)).toBe(original);
  const exit = bar.getByRole('button', {name: 'Exit to title', exact: true});
  const practiceUrl = page.url();
  await exit.evaluate(button => {
    const parent = button.parentNode, next = button.nextSibling;
    button.disabled = true;
    button.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    button.disabled = false;
    button.remove();
    button.click();
    parent.insertBefore(button, next);
  });
  await expect(page).toHaveURL(practiceUrl);
  await expect(bar).toBeVisible();
  await exit.click();
  await expect(registeredPage(page, 'start.world')).toBeVisible({timeout: 45000});
  await expect(slot(page, 'Gallery Ada')).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), deviceKey)).toBe(original);
}

function register({addGroup, ...helpers}) {
  const groups = [
    [['M001', 'M003', 'M004'], creationJourney],
    [['M002', 'M005', 'M006', 'M007', 'M008'], deletionJourney],
    [['M199', 'M200', 'M201', 'M202', 'M203'], settingsJourney],
    [['M204'], conflictJourney],
    [['M205'], recoveryJourney],
    [['M206', 'M207'], developerJourney]
  ];
  for (const [ids, journey] of groups) {
    addGroup({
      cases: ids.map(id => ({id})),
      run(context) {
        context.info.setTimeout(120000);
        return journey({...helpers, ...context});
      }
    });
  }
}

module.exports = {register};
