'use strict';

const {test, expect} = require('@playwright/test');
const {screenshot, observeErrors} = require('./flow');
const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage} = require('./menu-helpers');
const {auditCoverage, auditActorCoverage} = require('../menu-route-coverage');
const {historical, actors, variants, auditDeclarations} = require('../menu-route-crosswalk');
const {installRouteProbe, readRouteEvidence, expectSceneRestored} = require('./menu-route-probe');

function checkProductionDeclarations(registry) {
  const report = {};
  for (const [type, records] of Object.entries({routes: historical, actors})) {
    const declared = {};
    const pending = [];
    for (const [id, spec] of Object.entries(records)) {
      const mapped = {};
      for (const [variant, expected] of variants(spec)) {
        const key = variant === 'default' ? id : id + '.' + variant;
        if (expected.kind === 'page') mapped[variant] = expected;
        else pending.push({key, kind: expected.kind, ...(expected.reason ? {reason: expected.reason} : {})});
      }
      if (Object.keys(mapped).length) declared[id] = {variants: mapped};
    }
    expect(auditDeclarations(registry, declared)).toEqual([]);
    report[type] = {
      declaredPageVariants: Object.entries(declared).flatMap(([id, spec]) =>
        variants(spec).map(([variant]) => variant === 'default' ? id : id + '.' + variant)),
      pending,
    };
  }
  return report;
}

async function openGallery(page) {
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(() => window.Dev || document.documentElement.dataset.devError, null, {timeout: 45000});
  expect(await page.evaluate(() => document.documentElement.dataset.devError)).toBeUndefined();
}


async function hudJourney({page}, info, matrix = false) {
  test.setTimeout(90000);
  const errors = observeErrors(page);
  await installRouteProbe(page);
  await openGallery(page);
  const {pages} = await readRouteEvidence(page);
  const declarations = checkProductionDeclarations({list: () => pages});
  await info.attach('named-menu-declarations', {
    body: JSON.stringify(declarations, null, 2), contentType: 'application/json',
  });
  const journey = [
    {name: 'Bag', id: 'bag.items'},
    {name: 'Ledger', id: 'ledger.progress'},
    {name: 'Journal', id: 'journal'},
  ];
  for (const {name, id} of matrix ? journey.filter(step => step.id === 'journal') : journey) {
    const opener = page.locator('#nav').getByRole('button', {name, exact: true});
    const before = await readRouteEvidence(page);
    await opener.click();
    const menu = registeredPage(page, id);
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('heading', {name, exact: true})).toBeVisible();
    await expect(menu.getByRole('button', {name: 'Back', exact: true})).toHaveCount(0);
    const inspection = await inspectMenu(menu);
    expect(inspection.pageId).toBe(id);
    expect(inspection.controls.filter(control => control.actionId === 'close')).toHaveLength(1);
    expect(inspection.focus).not.toBeNull();
    await info.attach(id + '-inspection', {
      body: JSON.stringify(inspection, null, 2), contentType: 'application/json',
    });
    await screenshot(page, info, id + '-gallery');
    const captured = matrix ? await captureMenu(menu, inspection, page, info) : null;
    const visited = await readRouteEvidence(page);
    await closeRegisteredPage(menu);
    await expect(opener).toBeFocused();
    if (id === 'journal') {
      const close = await expectSceneRestored(page, visited.captured);
      const observed = {entry: visited.entry, caller: before.entry, back: null, scene: visited.captured, close};
      const liveRegistry = {list: () => pages};
      expect(auditCoverage(liveRegistry, ['M024'], [{id: 'M024', ...observed}])).toEqual([]);
      expect(auditActorCoverage(liveRegistry, ['journal'], [{id: 'journal', ...observed}])).toEqual([]);
      const missingLauncher = {list: () => pages.map(definition => definition.id === 'journal'
        ? {...definition, entryPoints: definition.entryPoints.filter(point => point !== 'journal')} : definition)};
      expect(auditActorCoverage(missingLauncher, ['journal'], [{id: 'journal', ...observed}]))
        .toContain('journal: missing entry point journal');
      if (matrix) {
        expect(errors).toEqual([]);
        await writeObservation(page, info, {id: 'M024', fixture: 'dev-hud-journal', ...captured,
          observation: observed});
      }
      await info.attach('observed-journal-route', {
        body: JSON.stringify({exercisedRoutes: ['M024'], exercisedActors: ['journal'], observed}, null, 2),
        contentType: 'application/json',
      });
    }
  }
  expect(errors).toEqual([]);
}

test('menu gallery · packaged HUD opens real Bag and Ledger fixtures', ({page}, info) => hudJourney({page}, info));

test('menu gallery · Bag keeps the paper doll and fixed kits with independent grids', async ({page}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({width: 390, height: 720});
  await openGallery(page);
  const capacity = await page.evaluate(() => {
    const starting = __bw.S.inv.length;
    for (let i = starting; i < 42; i++) Dev.grant({slot: 'weapon', equip: i === starting});
    const {inv, eq} = __bw.S;
    const trophies = inv.filter(item => item.trophy).length;
    const worn = inv.filter(item => !item.trophy && Object.values(eq).includes(item.id)).length;
    return {used: inv.length, worn, unworn: inv.length - worn - trophies, trophies};
  });
  expect(capacity.used).toBe(42);
  expect(capacity.worn).toBeGreaterThan(0);
  const opener = page.locator('#nav [data-t="bag"]');
  await opener.click();
  const bag = registeredPage(page, 'bag.items');
  await expect(bag.getByRole('heading', {name: 'Bag', exact: true})).toBeVisible();
  const capacityControl = bag.locator('button.menu-ui-capacity');
  await expect(capacityControl).toHaveText('42/60 slots');
  await expect(capacityControl).toHaveAccessibleName('42 of 60 inventory slots used. View capacity details');
  await expect(capacityControl).toBeEnabled();
  await capacityControl.click();
  const breakdown = registeredPage(page, 'bag.capacity');
  await expect(breakdown.getByRole('heading', {name: 'Inventory capacity', exact: true})).toBeVisible();
  await expect(breakdown.getByText('42 of 60 slots used', {exact: true})).toBeVisible();
  await expect(breakdown).toContainText('Worn ' + capacity.worn + ' · Unworn ' + capacity.unworn + ' · Trophies ' + capacity.trophies);
  await expect(breakdown).toContainText('Worn gear, unworn gear and trophies count toward this limit.');
  await expect(breakdown).toContainText('Items and profession kits use separate storage.');
  await breakdown.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(capacityControl).toBeFocused();

  const inventory = bag.locator('[data-inventory-layout="bag"]');
  const groups = inventory.locator('[data-inventory-group]');
  await expect(groups).toHaveCount(3);
  const gear = inventory.locator('[data-inventory-group="gear"] .menu-inventory-grid');
  const items = inventory.locator('[data-inventory-group="items"] .menu-inventory-grid');
  const kits = inventory.locator('[data-inventory-group="kits"]');
  let portraitKitsY;
  for (const [width, height] of [[390, 720], [844, 390]]) {
    await page.setViewportSize({width, height});
    const doll = inventory.locator('.menu-inventory-doll');
    await expect(doll).toBeVisible();
    await expect(doll.getByRole('heading', {level: 3, name: 'Worn gear', exact: true})).toBeVisible();
    await expect(kits).toBeInViewport({ratio: 1});
    const groupIds = await groups.evaluateAll(nodes => nodes.map(node => node.dataset.inventoryGroup));
    expect(groupIds).toEqual(['gear', 'items', 'kits']);
    await expect(inventory.getByRole('heading', {level: 3})).toHaveCount(4);
    const headings = groups.getByRole('heading', {level: 3});
    await expect(headings).toHaveText(['Gear', 'Items', 'Profession kits']);
    for (const heading of await headings.all()) await expect(heading).toHaveCSS('font-size', '12px');
    await expect(gear).toHaveCSS('overflow-y', 'auto');
    await expect(items).toHaveCSS('overflow-y', 'auto');
    const [a, b] = await Promise.all([gear.boundingBox(), items.boundingBox()]);
    expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1);
    const kit = kits.getByRole('button', {name: /Tackle Box/});
    await expect(kit.locator('.menu-inventory-art')).toHaveCSS('width', '36px');
    const target = await kit.boundingBox();
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.height).toBeGreaterThanOrEqual(44);
    await screenshot(page, info, 'bag-revision-5-' + width);
    if (width === 390) portraitKitsY = (await kits.boundingBox()).y;
  }

  await page.setViewportSize({width: 390, height: 720});
  await expect(kits).toBeInViewport({ratio: 1});
  await expect.poll(async () => (await kits.boundingBox())?.y).toBeCloseTo(portraitKitsY, 0);
  const originalItems = await items.evaluate(node => node.scrollTop);
  const originalKits = await kits.boundingBox();
  await gear.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect.poll(() => gear.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  expect(await items.evaluate(node => node.scrollTop)).toBe(originalItems);
  expect((await kits.boundingBox()).y).toBeCloseTo(originalKits.y, 0);

  const last=gear.locator('button[data-menu-action="bag.inspect"]').last();
  await last.scrollIntoViewIfNeeded();
  const scrollTop=await gear.evaluate(node=>node.scrollTop);
  await last.click();
  await closeRegisteredPage(registeredPage(page,'bag.item'));
  await expect(last).toBeFocused();
  await expect(bag.locator('[data-bag-inspected]')).toHaveCount(1);
  await expect(last.locator('.menu-inventory-art')).toHaveCSS('filter',/drop-shadow/);
  expect(await gear.evaluate(node=>node.scrollTop)).toBe(scrollTop);
  await screenshot(page,info,'bag-inspected-gear');

  const kit = kits.getByRole('button', {name: /Tackle Box/});
  await kit.click();
  const tackle = registeredPage(page, 'bag.kit');
  await expect(tackle.getByRole('heading', {name: 'Tackle Box', exact: true})).toBeVisible();
  await tackle.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(kit).toBeFocused();
  await closeRegisteredPage(bag);
  await expect(opener).toBeFocused();
});

test('menu gallery · guided fishing equips the starter pole through the real kit', async ({page}) => {
  test.setTimeout(90000);
  await openGallery(page);
  const {prepareFishingKit, equipStarterPole} = require('./first-day-helper');
  await prepareFishingKit(page);
  await equipStarterPole(page);
  await closeRegisteredPage(registeredPage(page, 'bag.items'));
  await expect(page.locator('#nav [data-t="bag"]')).toBeFocused();
});

async function fishingJourney({page}, info, matrix = false) {
  test.setTimeout(90000);
  await installRouteProbe(page);
  await openGallery(page);
  const {prepareFishingKit} = require('./first-day-helper');
  await prepareFishingKit(page, {equip: true});

  const bagLauncher = page.locator('#nav').getByRole('button', {name: 'Bag', exact: true});
  await bagLauncher.click();
  const bag = registeredPage(page, 'bag.items');
  const kitLauncher = registeredAction(bag, 'bag.openKit', 'fishing');
  await expect(kitLauncher).toHaveAccessibleName(/Tackle Box.*Tier 1/i);
  const root = await readRouteEvidence(page);
  await kitLauncher.click();
  const kit = registeredPage(page, 'bag.kit');
  await expect(kit.getByRole('heading', {name: 'Tackle Box', exact: true})).toBeVisible();
  const entered = await readRouteEvidence(page);
  const occupiedArt = matrix ? await inspectOccupiedArt(kit) : null;
  const captured = matrix ? await captureMenu(kit, await inspectMenu(kit), page, info) : null;
  const pole = kit.locator('[data-inventory-group="poles"]').getByRole('button', {name: /Split-cane Pole/i});
  await pole.click();
  const detail = registeredPage(page, 'bag.item');
  await expect(detail.getByRole('heading', {name: 'Split-cane Pole', exact: true})).toBeVisible();
  await detail.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(pole).toBeFocused();
  await kit.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(kitLauncher).toBeFocused();
  const returned = await readRouteEvidence(page);
  await closeRegisteredPage(bag);
  await expect(bagLauncher).toBeFocused();
  const bagClose = await expectSceneRestored(page, root.captured);
  const kitObserved = {
    id: 'M139', entry: entered.entry, caller: root.entry, back: returned.entry,
    actions: returned.actions.slice(root.actions.length), scene: root.captured, close: bagClose,
  };
  const registry = {list: () => root.pages};
  expect(auditCoverage(registry, ['M139'], [kitObserved])).toEqual([]);

  const wrongReturn = {...kitObserved, back: {...kitObserved.back, instanceId: kitObserved.back.instanceId + 1}};
  expect(auditCoverage(registry, ['M139'], [wrongReturn]))
    .toContain('M139: Back must reach the registered caller instance and section');
  const noDispatch = {...kitObserved, actions: kitObserved.actions.filter(action => action.actionId !== 'bag.inspect')};
  expect(auditCoverage(registry, ['M139'], [noDispatch])).toContain('M139: missing observed command bag.kit/bag.inspect');

  if (matrix) {
    await writeObservation(page, info, {id: 'M139', fixture: 'guided-starter-fishing-kit', ...captured,
      observation: kitObserved, occupiedArt});
    expect(occupiedArt.filter(item => !item.rendered), 'Each occupied pole and lure well renders its art').toEqual([]);
    return;
  }

  // Position the disposable character, then call the same contact dispatcher
  // used by scene input. The target is a live mapped actor, not a menu fixture.
  const contactCaller = await readRouteEvidence(page);
  const actor = await page.evaluate(() => {
    const pier = Scene.find(entity => entity.kind === 'fish' && entity.fid === 'f1-pier');
    if (!pier?.castAt) throw Error('The mapped fishing contact has no casting stance');
    Scene.hop(...pier.castAt);
    const live = Scene.find(entity => entity.kind === 'fish' && entity.fid === pier.fid);
    if (!live || !Scene.fishingInspectableAt(live.x, live.y)) throw Error('The fishing contact is out of reach');
    __bw.HOST.interact(live);
    return {kind: live.kind, fid: live.fid};
  });
  const fishing = registeredPage(page, 'fishing.practice');
  await expect(fishing).toBeVisible();
  const fishingVisit = await readRouteEvidence(page);
  await expect(fishing.getByRole('button', {name: 'Back', exact: true})).toHaveCount(0);
  await closeRegisteredPage(fishing);
  const fishingClose = await expectSceneRestored(page, fishingVisit.captured);
  const fishObserved = {id: actor.kind, entry: fishingVisit.entry, caller: contactCaller.entry, back: null,
    scene: fishingVisit.captured, close: fishingClose};
  expect(auditActorCoverage(registry, ['fish'], [fishObserved])).toEqual([]);
  const wrongContact = {...fishObserved, entry: root.entry};
  expect(auditActorCoverage(registry, ['fish'], [wrongContact])).toContain('fish: expected route fish');

  await info.attach('observed-menu-routes-and-actor', {
    body: JSON.stringify({
      exercisedRoutes: ['M139'], exercisedActors: [actor.kind],
      entryContact: actor.fid, observations: [kitObserved, fishObserved],
    }, null, 2), contentType: 'application/json',
  });
}
test('menu gallery · registered Kit commands and a live fishing contact satisfy coverage',
  ({page}, info) => fishingJourney({page}, info));

async function marketJourney({page}, info, id) {
  test.setTimeout(90000);
  await installRouteProbe(page);
  await openGallery(page);
  const name = await page.evaluate(() => {
    const {world} = Scene.debug();
    const market = world.ents.find(actor => actor.kind === 'farmmarket' && actor.r === 1);
    if (!market) throw Error('Tallyport market fixture unavailable');
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const x = market.x + dx, y = market.y + dy, index = y * world.w + x;
      if (world.solid[index] || world.occ.has(index) || world.t[index] === 4) continue;
      Scene.hop(x, y);
      if (Scene.farmReach(market)) return market.name;
    }
    throw Error('Cannot reach the Tallyport market fixture');
  });
  await page.waitForFunction(() => !Scene.debug().map.pending);
  const contact = page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(name);
  const before = await readRouteEvidence(page);
  await contact.click();
  const market = registeredPage(page, 'market');
  await expect(market.getByRole('heading', {name: 'Farmers’ Market'})).toBeVisible();
  const expanded = id === 'M148';
  const funds = registeredAction(market, 'funds');
  if (expanded) {
    await selectRegisteredSection(market, 'services', 'section');
    await expect(funds).toHaveAccessibleName('Household funds');
  } else {
    const balance = market.locator('.menu-ui-balance');
    await expect(balance).toBeVisible();
    await expect(balance).toHaveAttribute('aria-label', /^Household [\d,]+ gold$/);
    await expect(market.locator('[data-menu-row]').first()).toBeVisible();
  }
  const caller = await readRouteEvidence(page);
  if (expanded) await funds.click();
  const wallet = registeredPage(page, 'market.services.funds');
  const menu = expanded ? wallet : market;
  if (expanded) {
    await expect(wallet.getByRole('heading', {name: 'Household funds'})).toBeVisible();
    await expect(wallet.getByRole('button', {name: 'Deposit cash', exact: true})).toBeVisible();
  } else await expect(wallet).toHaveCount(0);
  const captured = await captureMenu(menu, await inspectMenu(menu), page, info);
  const entered = await readRouteEvidence(page);
  let back = null;
  if (expanded) {
    await wallet.getByRole('button', {name: 'Back', exact: true}).click();
    await expect(funds).toBeFocused();
    back = (await readRouteEvidence(page)).entry;
  }
  await closeRegisteredPage(market);
  const close = await expectSceneRestored(page, caller.captured);
  const observation = {id, entry: entered.entry, caller: expanded ? caller.entry : before.entry, back,
    actions: entered.actions.slice(caller.actions.length), scene: caller.captured, close};
  expect(auditCoverage({list: () => entered.pages}, [id], [observation])).toEqual([]);
  await writeObservation(page, info, {id, fixture: 'tallyport-public-market', ...captured, observation});
}
async function hudDetailJourney({page}, info, id) {
  test.setTimeout(90000);
  await installRouteProbe(page);
  await openGallery(page);
  const bag = id === 'M046';
  const fixture = bag ? 'dev-bag-worn-and-spare' : 'dev-character';
  if (bag) {
    const inventory = await page.evaluate(() => {
      const worn = Dev.grant({slot: 'weapon', weapon: 'archery', equip: true});
      const spare = Dev.grant({slot: 'weapon', weapon: 'swords', equip: false});
      return {worn: __bw.S.eq.weapon === worn.id, spare: __bw.S.inv.some(item => item.id === spare.id)};
    });
    expect(inventory).toEqual({worn: true, spare: true});
  }
  const opener = page.locator('#nav').getByRole('button', {name: bag ? 'Bag' : 'Character', exact: true});
  const before = await readRouteEvidence(page);
  await opener.click();
  const menu = registeredPage(page, bag ? 'bag.items' : 'character');
  await expect(menu).toBeVisible();
  if (bag) {
    await expect(menu.locator('.menu-inventory-doll')).toBeVisible();
    await expect(menu.getByRole('heading', {name: 'Gear', exact: true})).toBeVisible();
    await expect(menu.getByRole('heading', {name: 'Items', exact: true})).toBeVisible();
    await expect(menu.locator('[data-inventory-group="gear"]').getByRole('button').first()).toBeVisible();
  } else if (id === 'M036') {
    await expect(menu.locator('[data-menu-row]')).toHaveCount(23);
    await expect(registeredAction(menu, 'character.inspect', 'magery')).toBeVisible();
  } else {
    await selectRegisteredSection(menu, 'techniques', 'character.section');
    await expect(registeredAction(menu, 'character.loadout', 'action-slot-0')).toBeVisible();
  }
  const entered = await readRouteEvidence(page);
  await expect(menu.getByRole('button', {name: 'Back', exact: true})).toHaveCount(0);
  const captured = await captureMenu(menu, await inspectMenu(menu), page, info);
  await closeRegisteredPage(menu);
  await expect(opener).toBeFocused();
  const close = await expectSceneRestored(page, entered.captured);
  const observation = {id, entry: entered.entry, caller: before.entry, back: null, scene: entered.captured, close};
  expect(auditCoverage({list: () => entered.pages}, [id], [observation])).toEqual([]);
  await writeObservation(page, info, {id, fixture, ...captured, observation});
}
const {inspectMenu, captureMenu, captureNativePanel, inspectOccupiedArt, writeObservation, writeSceneObservation, writeStartupObservation} = require('./menu-gallery-matrix');
if (process.env.BW_MENU_GALLERY_MATRIX === '1') {
  const {registerGalleryTests} = require('./menu-gallery-lanes');
  const own = [
    {id: 'M024', run: ({page, info}) => hudJourney({page}, info, true)},
    {id: 'M139', run: ({page, info}) => fishingJourney({page}, info, true)},
    ...['M036', 'M041', 'M046'].map(id => ({id, run: ({page, info}) => hudDetailJourney({page}, info, id)})),
    ...['M147', 'M148'].map(id => ({id, run: ({page, info}) => marketJourney({page}, info, id)})),
  ];
  const helpers = {
    openGallery, inspectMenu, captureMenu, captureNativePanel, inspectOccupiedArt, writeObservation, writeSceneObservation, writeStartupObservation,
    registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage,
    installRouteProbe, readRouteEvidence, expectSceneRestored, auditCoverage,
  };
  const {worldCases} = require('./menu-gallery-world');
  registerGalleryTests(test, [...own, ...worldCases(helpers, historical)], helpers, {partial: process.env.BW_MENU_GALLERY_PARTIAL === '1'});
}
