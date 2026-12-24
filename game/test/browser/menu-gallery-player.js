'use strict';

const {expect} = require('@playwright/test');
const {plannedCases} = require('../menu-route-coverage');
const {historical, variants} = require('../menu-route-crosswalk');

const hud = (page, name) => page.locator('#nav').getByRole('button', {name, exact: true});
const heading = (menu, name) => expect(menu.getByRole('heading', {name, exact: true})).toBeVisible();
const backButton = menu => menu.getByRole('button', {name: 'Back', exact: true});
const mapped = id => historical[id] && variants(historical[id]).some(([variant, expected]) =>
  variant === 'default' && expected.kind === 'page');

async function sweep(page, info, fixture, helpers) {
  const {openGallery, inspectMenu, captureMenu, installRouteProbe, readRouteEvidence, expectSceneRestored,
    registeredPage, closeRegisteredPage, auditCoverage, writeObservation} = helpers;
  await installRouteProbe(page);
  await openGallery(page);
  const records = [];
  const menu = id => registeredPage(page, id);

  async function enter(opener, id, {root = false} = {}) {
    const before = await readRouteEvidence(page);
    if (root) expect(before.entry).toBeNull();
    await opener.click();
    const active = menu(id);
    await expect(active).toBeVisible();
    const visited = await readRouteEvidence(page);
    expect(visited.entry.pageId).toBe(id);
    expect(visited.entry.callerInstanceId ?? null).toBe(before.entry?.instanceId ?? null);
    if (root) await expect(backButton(active)).toHaveCount(0);
    return {active, opener, caller: before.entry, firstAction: before.actions.length,
      scene: visited.captured, back: null};
  }

  async function record(id, view) {
    const {entry, pages, actions} = await readRouteEvidence(page);
    expect(entry.pageId).toBe(await view.active.getAttribute('data-menu-page'));
    const capture = await captureMenu(view.active, await inspectMenu(view.active), page, info, {id, variant: 'default'});
    expect(capture.inspection.controls.length).toBeGreaterThan(0);
    records.push({id, view, pages, capture, entry, actions: actions.slice(view.firstAction)});
  }

  async function back(view) {
    await backButton(view.active).click();
    await expect(view.opener).toBeFocused();
    const observed = (await readRouteEvidence(page)).entry;
    expect(observed?.instanceId).toBe(view.caller.instanceId);
    expect(observed.pageId).toBe(view.caller.pageId);
    expect(observed.section).toBe(view.caller.section);
    view.back = observed;
  }

  async function finish(root, {alreadyClosed = false} = {}) {
    if (!alreadyClosed) {
      await closeRegisteredPage(root.active);
      await expect(root.opener).toBeFocused();
    }
    const close = await expectSceneRestored(page, root.scene);
    for (const item of records.splice(0)) {
      const {view, id, entry, pages, actions, capture} = item;
      if (view.caller) expect(view.back?.instanceId).toBe(view.caller.instanceId);
      const observation = {id, entry, caller: view.caller, back: view.back, actions, scene: view.scene, close};
      if (mapped(id)) {
        expect(auditCoverage({list: () => pages}, [id], [observation])).toEqual([]);
        await writeObservation(page, info, {id, variant: 'default', fixture, ...capture, observation});
      } else {
        // Retain the executed state separately so the register cannot credit an unmapped route.
        await info.attach(id + '-pending-crosswalk', {
          body: JSON.stringify({id, variant: 'default', fixture, ...capture, observation}),
          contentType: 'application/json'
        });
      }
    }
  }

  return {enter, record, back, finish};
}

async function tasks(page, info, helpers) {
  const run = await sweep(page, info, 'tracked-task-hud', helpers);
  const tracked = page.locator('#tracked-task');
  await page.evaluate(() => { __bw.S.trackedTask='dojo-return'; __bw.render(); });
  await expect(tracked).toHaveAccessibleName(/Current task/);
  const current = await run.enter(tracked, 'journal.active', {root: true});
  await heading(current.active, 'Current tasks');
  await expect(current.active.locator('button[data-menu-action="journal.inspect"]').first()).toBeVisible();
  await run.record('M023', current);
  await run.finish(current);
}

async function character(page, info, helpers) {
  const {registeredAction, selectRegisteredSection} = helpers;
  const run = await sweep(page, info, 'developer-character-with-earned-points', helpers);
  await page.evaluate(() => {
    __bw.S.progression.xp = CharacterLevels.table[5].totalXp;
    __bw.render();
  });
  const overview = await run.enter(hud(page, 'Character'), 'character', {root: true});
  const record = await run.enter(registeredAction(overview.active, 'character.inspect', 'swords'), 'character.detail');
  await expect(record.active.getByRole('heading', {name: /Sword/})).toBeVisible();
  await run.record('M037', record);
  await run.back(record);
  await run.finish(overview);

  const root = await run.enter(page.locator('#hud [data-a="progression"]'), 'character', {root: true});
  const before = await page.evaluate(() => __bw.S.sk.swords || 0);
  const detail = await run.enter(registeredAction(root.active, 'character.inspect', 'swords'), 'character.detail');
  await registeredAction(detail.active, 'character.command', 'add-point').click();
  await expect(detail.active).toContainText('1 staged');
  expect(await page.evaluate(() => __bw.S.sk.swords || 0)).toBe(before);
  await run.record('M038', detail);
  await run.back(detail);
  const review = await run.enter(registeredAction(root.active, 'character.review'), 'character.review');
  await expect(registeredAction(review.active, 'character.command', 'confirm-points')).toBeEnabled();
  await expect(review.active).toContainText(/Sword/);
  await run.record('M039', review);
  await run.back(review);
  await registeredAction(root.active, 'character.command', 'reset-points').click();
  await expect(registeredAction(root.active, 'character.review')).toHaveCount(0);
  expect(await page.evaluate(() => __bw.S.sk.swords || 0)).toBe(before);

  await selectRegisteredSection(root.active, 'stats', 'character.section');
  await expect(registeredAction(root.active, 'character.inspect', 'weapon')).toContainText('Weapon discipline');
  await run.record('M042', root);
  await selectRegisteredSection(root.active, 'development', 'character.section');
  await heading(root.active, 'Character development');
  await expect(registeredAction(root.active, 'character.inspect', 'stat-budget')).toContainText('Unspent attribute points');
  await run.record('M043', root);
  await selectRegisteredSection(root.active, 'attributes', 'character.section');
  const available = await page.evaluate(() => CharacterLevels.view(__bw.S).stat.unspent);
  await expect(root.active.locator('[data-menu-section=attributes] .menu-ui-point-budget')).toHaveText(available + ' available');
  await expect(registeredAction(root.active, 'character.inspect', 'str')).toBeVisible();
  const attribute = await run.enter(registeredAction(root.active, 'character.inspect', 'str'), 'character.detail');
  await heading(attribute.active, 'Strength');
  await run.record('M044', attribute);
  await run.back(attribute);
  await run.finish(root);

  const hudSlot = page.getByRole('button', {name: /^Slot 1:/});
  const slot = await run.enter(hudSlot, 'character.loadout', {root: true});
  await heading(slot.active, 'Action slot 1');
  await selectRegisteredSection(slot.active, 'utility', 'character.loadoutSection');
  await run.record('M045', slot);
  await run.finish(slot);
}

async function bag(page, info, helpers) {
  const {registeredAction} = helpers;
  const run = await sweep(page, info, 'developer-equipped-armor-and-carried-supplies', helpers);
  const fixture = await page.evaluate(() => {
    Dev.skills({swords: 40});
    Dev.resources({hp: 20});
    const worn = Dev.grant({slot: 'armor', equip: true});
    const spare = Dev.grant({slot: 'armor', equip: false});
    const ring = Dev.grant({slot: 'ring', equip: false});
    const {S} = __bw;
    S.bandages = 3;
    S.tonics = 2;
    delete S.eq.ring;
    S.farmGoods = {...S.farmGoods, 'seed:oats': 7};
    S.houseGoods = {...S.houseGoods, stool: 1};
    S.deeds = [...(S.deeds ?? []), {blueprint: '1-cottage', uid: 'gallery-cottage'}];
    const tome = AdvancementRewards.item('combined', {id: 'gallery-tome'});
    const retrain = AdvancementRewards.item('retrain', {id: 'gallery-retrain'});
    S.inv.push(tome, retrain);
    if (!__bw.save()) throw Error('Could not save gallery inventory');
    return {worn: worn.id, spare: spare.id, ring: ring.id, tome: tome.name, retrain: retrain.name};
  });
  const root = await run.enter(hud(page, 'Bag'), 'bag.items', {root: true});
  const wielded = root.active.locator('.menu-inventory-doll [data-gear-slot="armor"]');
  await expect(wielded).toHaveAttribute('data-id', fixture.worn);
  const equipped = await run.enter(wielded, 'bag.item');
  await expect(equipped.active).toContainText('Equipped');
  await expect(equipped.active.getByRole('button', {name: 'Take off', exact: true})).toBeVisible();
  await run.record('M047', equipped);
  await run.back(equipped);

  const spare = root.active.locator('.menu-inventory-slot[data-id=' + JSON.stringify(fixture.spare) + ']');
  const comparison = await run.enter(spare, 'bag.item');
  await comparison.active.locator('.menu-ui-workspace-disclosure > summary').filter({hasText: 'Equipment details'}).click();
  await expect(comparison.active.locator('[data-equipment-mitigation]').getByRole('row', {name: /Physical damage/})).toBeVisible();
  await run.record('M048', comparison);
  await run.back(comparison);
  await expect(spare).toHaveAttribute('data-bag-inspected','');
  await expect(spare.locator('.menu-inventory-art')).toHaveCSS('filter',/drop-shadow/);
  await expect(root.active.locator('[data-bag-inspected]')).toHaveCount(1);

  const ring = await run.enter(root.active.locator('.menu-inventory-doll [data-gear-slot="ring"].empty'), 'bag.slot');
  await heading(ring.active, 'Ring');
  const choice = registeredAction(ring.active, 'bag.slot.inspect', String(fixture.ring));
  await expect(choice).toBeVisible();
  await run.record('M049', ring);
  const ringDetail = await run.enter(choice, 'bag.item');
  await expect(ringDetail.active.getByRole('button', {name: 'Equip', exact: true})).toBeVisible();
  await run.back(ringDetail);
  await run.back(ring);

  const beforeRetrain = await page.evaluate(() => __bw.S.sk.swords);
  const scroll = await run.enter(root.active.getByRole('button', {name: fixture.retrain, exact: true}), 'bag.item');
  const reclaim = await run.enter(scroll.active.getByRole('button', {name: 'Reclaim skill points', exact: true}), 'character');
  await heading(reclaim.active, 'Retrain points');
  await expect(reclaim.active.locator('.menu-ui-summary')).toContainText('reclaimable');
  await run.record('M040', reclaim);
  await run.back(reclaim);
  await run.back(scroll);
  expect(await page.evaluate(() => __bw.S.sk.swords)).toBe(beforeRetrain);

  const bandages = root.active.getByRole('button', {name: /^Bandages.*Quantity 3/});
  const supply = await run.enter(bandages, 'bag.item');
  await heading(supply.active, 'Bandages');
  await expect(supply.active).toContainText('Use a bandage to recover health');
  await run.record('M050', supply);
  await run.back(supply);

  const tome = await run.enter(root.active.getByRole('button', {name: fixture.tome, exact: true}), 'bag.item');
  await heading(tome.active, fixture.tome);
  await expect(tome.active).toContainText('Skill allowance');
  await expect(tome.active.getByRole('button', {name: 'Read', exact: true})).toBeVisible();
  await run.record('M055', tome);
  await run.back(tome);

  const oatSeed = registeredAction(root.active, 'bag.inspect', JSON.stringify(['items', 'farm', 'seed:oats']));
  await expect(oatSeed).toHaveAccessibleName(/seed.*Quantity 7/i);
  await run.record('M056', root);
  const pouch = await run.enter(oatSeed, 'bag.item');
  await expect(pouch.active.locator('.menu-ui-summary')).toHaveText('Quantity 7');
  await expect(pouch.active.locator('.menu-ui-details')).toContainText('Weight');
  await run.record('M057', pouch);
  await run.back(pouch);

  const furnishing = await run.enter(registeredAction(root.active, 'bag.inspect',
    JSON.stringify(['items', 'furnishing', 'stool'])), 'estate.fitting');
  await heading(furnishing.active, 'Stool');
  await expect(furnishing.active).toContainText('Open Furnish inside your house to place it.');
  await run.record('M059', furnishing);
  await run.back(furnishing);
  const blueprint = await run.enter(registeredAction(root.active, 'bag.inspect',
    JSON.stringify(['items', 'deed', 'gallery-cottage'])), 'estate.deed');
  await expect(blueprint.active.getByRole('heading', {name: /cottage blueprint/i})).toBeVisible();
  await expect(registeredAction(blueprint.active, 'preview-deed', 'gallery-cottage')).toBeEnabled();
  await run.record('M060', blueprint);
  await run.back(blueprint);

  const tonic = registeredAction(root.active, 'bag.inspect', JSON.stringify(['items', 'supplies', 'tonic']));
  const draught = await run.enter(tonic, 'bag.item');
  await heading(draught.active, 'Healing Draught');
  await expect(draught.active.getByRole('button', {name: 'Drink', exact: true})).toBeEnabled();
  await run.record('M051', draught);
  await run.back(draught);
  await expect(tonic).toHaveAttribute('data-bag-inspected','');
  await expect(root.active.locator('[data-bag-inspected]')).toHaveCount(1);
  await expect(spare).not.toHaveAttribute('data-bag-inspected','');
  const before = await page.evaluate(() => ({hp: __bw.S.hp, count: __bw.S.tonics}));
  await tonic.click();
  await draught.active.getByRole('button', {name: 'Drink', exact: true}).click();
  await expect(page.locator('#combat-result')).toContainText('Restored 30 health.');
  expect(await page.evaluate(() => ({hp: __bw.S.hp, count: __bw.S.tonics})))
    .toEqual({hp: before.hp + 30, count: before.count - 1});
  await page.getByRole('button', {name: 'Dismiss healing result', exact: true}).click();
  await run.finish(root, {alreadyClosed: true});
}

async function fixedKits(page, info, helpers) {
  const run = await sweep(page, info, 'bag-pinned-profession-kit-compartment', helpers);
  const root = await run.enter(hud(page, 'Bag'), 'bag.items', {root: true});
  const kits = root.active.locator('[data-inventory-group="kits"]');
  await expect(kits).toHaveAccessibleName('Profession kits');
  const kitOpener = kits.locator('button[data-menu-action="bag.openKit"]').first();
  await expect(kitOpener).toBeInViewport();
  await run.record('P02', root);
  const kit = await run.enter(kitOpener, 'bag.kit');
  await expect(kit.active.getByRole('heading', {level: 2})).toBeVisible();
  await run.back(kit);
  await run.finish(root);
}

async function collections(page, info, helpers) {
  const {registeredAction, readRouteEvidence} = helpers;
  const run = await sweep(page, info, 'bag-finds-and-owned-field-guide', helpers);
  const fixture = await page.evaluate(() => {
    const {S, A} = __bw;
    const farm = A.worlds[A.world].farm ||= Farm.create();
    const context = {actor: S, worldId: A.world, farm, kitId: 'field', inventory: ProfessionInventory};
    if (!ProfessionInventory.view(S, A.world, 'field').tier && !FieldKits.grant(context, FarmField.tools.hoe)) {
      throw Error('Could not grant Field Satchel fixture');
    }
    farm.books.plants = true;
    const find = CreatureLoot.dungeonFinds[0];
    (S.huntFinds ||= {})[find.id] = true;
    if (!__bw.save()) throw Error('Could not save collection fixture');
    return {find: find.name, rares: Content.UNIQUES.map(({id, name, src}) => ({id, name, clue: src}))};
  });
  const root = await run.enter(hud(page, 'Bag'), 'bag.items', {root: true});
  const namedCollection = root.active.getByRole('button', {name: 'Named rare collection', exact: true});
  const named = await run.enter(namedCollection, 'bag.finds');
  await heading(named.active, 'Named rares');
  const rareCount = fixture.rares.length;
  await expect(named.active.locator('.menu-ui-summary')).toHaveText('0 of ' + rareCount + ' discovered');
  await expect(named.active.getByRole('button', {name: /^Clue · /})).toHaveCount(rareCount);
  await expect(named.active.locator('[data-menu-row] .menu-ui-icon:visible')).toHaveCount(0);
  for (const record of fixture.rares) {
    await expect(registeredAction(named.active, 'bag.finds.inspect', record.id)).toHaveAccessibleName('Clue · ' + record.clue);
    await expect(named.active.getByText(record.name, {exact: true})).toHaveCount(0);
  }
  const [firstRare, secondRare] = fixture.rares;
  const rareEntry = registeredAction(named.active, 'bag.finds.inspect', firstRare.id);
  await expect(rareEntry).toBeVisible();
  await run.record('M052', named);
  const rare = await run.enter(rareEntry, 'bag.finds.entry');
  await heading(rare.active, 'Undiscovered named rare');
  expect((await readRouteEvidence(page)).entry.params.recordId).toBe(firstRare.id);
  await expect(rare.active.locator('.menu-ui-details')).toHaveText(firstRare.clue);
  await expect(rare.active.locator('.menu-ui-detail-art')).toBeHidden();
  await expect(rare.active.getByText(firstRare.name, {exact: true})).toHaveCount(0);
  await run.record('M053', rare);
  await run.back(rare);
  expect(secondRare.clue).not.toBe(firstRare.clue);
  const another = await run.enter(registeredAction(named.active, 'bag.finds.inspect', secondRare.id), 'bag.finds.entry');
  await heading(another.active, 'Undiscovered named rare');
  await expect(another.active.locator('.menu-ui-details')).toHaveText(secondRare.clue);
  await expect(another.active.locator('.menu-ui-detail-art')).toBeHidden();
  await run.back(another);
  await run.back(named);

  await page.evaluate(() => {
    for (const {id} of Content.UNIQUES) __bw.S.codex[id] = Date.now();
  });
  const discovered = await run.enter(namedCollection, 'bag.finds');
  await expect(discovered.active.locator('.menu-ui-summary')).toHaveText(rareCount + ' of ' + rareCount + ' discovered');
  await expect(discovered.active.getByRole('button', {name: /^Clue · /})).toHaveCount(0);
  const discoveredEntry = registeredAction(discovered.active, 'bag.finds.inspect', firstRare.id);
  await expect(discoveredEntry).toHaveAccessibleName(firstRare.name);
  await expect(discoveredEntry.locator('.menu-ui-icon')).toBeVisible();
  const discoveredDetail = await run.enter(discoveredEntry, 'bag.finds.entry');
  await heading(discoveredDetail.active, firstRare.name);
  await expect(discoveredDetail.active.locator('.menu-ui-detail-art')).toBeVisible();
  await expect(discoveredDetail.active.locator('.menu-ui-details')).toHaveText(firstRare.clue);
  await run.back(discoveredDetail);
  await run.back(discovered);

  const dungeon = await run.enter(root.active.getByRole('button', {name: 'Dungeon finds', exact: true}), 'bag.finds');
  await heading(dungeon.active, 'Dungeon finds');
  await expect(dungeon.active.locator('[data-menu-row]').filter({hasText: fixture.find})).toBeVisible();
  await run.record('M054', dungeon);
  await run.back(dungeon);

  const kit = await run.enter(registeredAction(root.active, 'bag.openKit', 'field'), 'bag.kit');
  await heading(kit.active, 'Field Satchel');
  await expect(kit.active.getByRole('button', {name: /^Hoe/})).toBeVisible();
  const guide = await run.enter(registeredAction(kit.active, 'bag.readGuide', 'plants'), 'bag.guides');
  await heading(guide.active, 'Herbalist’s Atlas');
  await expect(guide.active.locator('[data-menu-row]').first()).toBeVisible();
  await run.record('M058', guide);
  await run.back(guide);
  await run.back(kit);

  await run.finish(root);
}

async function sandbox(page, info, helpers) {
  const {registeredAction, selectRegisteredSection} = helpers;
  const run = await sweep(page, info, 'developer-ledger-and-real-sandbox-tables', helpers);
  const root = await run.enter(hud(page, 'Ledger'), 'ledger.progress', {root: true});
  await heading(root.active, 'Ledger');
  await expect(root.active.getByRole('button', {name: /^Circle 0/})).toBeVisible();
  await expect(root.active).toContainText('SQL mastery');
  await run.record('M061', root);
  await expect(root.active.locator('.menu-ui-subtitle')).toContainText('0/9 mastered');
  await expect(root.active.locator('.menu-ui-summary')).toContainText('Next: Novice');
  const titles = await run.enter(registeredAction(root.active, 'ledger.titles'), 'ledger.titles');
  await heading(titles.active, 'Household SQL titles');
  await expect(titles.active).toContainText('Master of the Ledger');
  await expect(titles.active).toContainText('Master through Circle VIII');
  await run.back(titles);
  await run.record('P01', root);

  const workspace = root.active.locator('[data-registered-activity="sandbox"]');
  await selectRegisteredSection(root.active, 'sandbox', 'ledger.section', workspace);
  const editor = workspace.locator('#sql');
  await expect(editor).toBeVisible();
  await run.record('M063', root);
  const help = await run.enter(workspace.getByRole('button', {name: 'Help', exact: true}), 'ledger.help');
  await heading(help.active, 'Sandbox help');
  await expect(help.active).toContainText('practice copy of the Great Ledger');
  await run.record('M070', help);
  await run.back(help);
  await expect(editor).toBeVisible();
  await editor.fill('SELECT 42 AS gallery_proof;');
  await editor.evaluate(node => node.setSelectionRange(7, 9));
  await run.record('M064', root);

  const browser = await run.enter(root.active.getByRole('button', {name: 'Browse tables', exact: true}), 'ledger.sandbox.tables');
  await heading(browser.active, 'Tables');
  const customers = browser.active.getByRole('button', {name: 'customers', exact: true});
  await expect(customers).toBeVisible();
  await run.record('M066', browser);
  await expect(browser.active.getByRole('button', {name: 'orders', exact: true})).toBeVisible();
  await expect(customers).toBeEnabled();
  await run.record('M067', browser);
  const preview = await run.enter(customers, 'ledger.sandbox.table');
  await expect(preview.active.locator('table tbody tr').first()).toBeVisible();
  await run.record('M068', preview);
  await run.back(preview);
  await run.back(browser);
  await expect(editor).toHaveValue('SELECT 42 AS gallery_proof;');
  expect(await editor.evaluate(node => [node.selectionStart, node.selectionEnd])).toEqual([7, 9]);
  await workspace.getByRole('button',{name:'Run',exact:true}).click();
  await expect(workspace.locator('#con-out td')).toHaveText('42');
  await run.record('M065', root);
  await run.finish(root);
}

async function lessons(page, info, helpers) {
  const {registeredAction, selectRegisteredSection} = helpers;
  const run = await sweep(page, info, 'ledger-concept-and-dojo-lesson-records', helpers);
  const journal = await run.enter(hud(page, 'Journal'), 'journal', {root: true});
  const hub = await run.enter(registeredAction(journal.active, 'journal.lessons'), 'ledger.progress');
  await expect(registeredAction(hub.active, 'open.ledger.lessons.intro', 'first-sql')).toBeVisible();
  await expect(registeredAction(hub.active, 'open.ledger.lessons.drillList', 'daily')).toBeVisible();
  await run.record('M074', hub);
  await run.back(hub);
  await run.finish(journal);

  const root = await run.enter(hud(page, 'Ledger'), 'ledger.progress', {root: true});
  await selectRegisteredSection(root.active, 'lessons', 'ledger.section');
  const concept = await run.enter(registeredAction(root.active, 'open.ledger.lessons.reader', 'select'), 'ledger.lessons.reader');
  await expect(concept.active.locator('.menu-ui-details')).toContainText('SELECT');
  const history = await run.enter(registeredAction(concept.active, 'open.ledger.lessons.history', 'history'),
    'ledger.lessons.history');
  await expect(history.active.getByRole('heading', {name: / · History$/})).toBeVisible();
  await expect(history.active).toContainText(/\d+ attempts · \d+ correct/);
  await expect(history.active).toContainText('guided jobs');
  await run.record('M062', history);
  await run.back(history);
  await run.back(concept);

  const prerequisite = await run.enter(registeredAction(root.active, 'open.ledger.lessons.reader', 'filter'), 'ledger.lessons.reader');
  await heading(prerequisite.active, 'Choosing rows with WHERE');
  await expect(prerequisite.active.locator('.menu-ui-details')).toContainText('Earlier lessons');
  await run.record('M078', prerequisite);
  await run.back(prerequisite);

  const dojo = await run.enter(registeredAction(root.active, 'open.ledger.lessons.dojo', 'dojo'), 'ledger.lessons.dojo');
  const lesson = await run.enter(registeredAction(dojo.active, 'open.ledger.lessons.reader', 'select'), 'ledger.lessons.reader');
  await expect(lesson.active.locator('.menu-ui-details')).toContainText('SELECT');
  await expect(registeredAction(lesson.active, 'open.ledger.lessons.practice', 'practice')).toBeVisible();
  await run.record('M076', lesson);
  await run.back(lesson);
  await run.back(dojo);
  await run.finish(root);

  await page.evaluate(() => Scene.enterHall(1));
  await page.waitForFunction(() => Scene.inHall() === 1 && !Scene.debug().map.pending);
  const hallLedger = await run.enter(hud(page, 'Ledger'), 'ledger.progress', {root: true});
  await selectRegisteredSection(hallLedger.active, 'lessons', 'ledger.section');
  const reader = await run.enter(registeredAction(hallLedger.active, 'open.ledger.lessons.reader', 'select'),
    'ledger.lessons.reader');
  const guided = await run.enter(registeredAction(reader.active, 'open.ledger.lessons.practice', 'practice'),
    'ledger.lessons.practice');
  const begin = registeredAction(guided.active, 'ledger.command', 'practice');
  await expect(begin).toBeEnabled();
  await run.record('M077', guided);
  await begin.click();
  const encounter = page.locator('#enc');
  await expect(encounter).toBeVisible();
  const write = encounter.locator('button[data-a="qturn"]');
  if (await write.isVisible()) await write.click();
  const editor = encounter.locator('#sql');
  await expect(editor).toBeEditable();
  await expect(encounter.locator('.ask')).not.toHaveText('');
  await info.attach('M077-guided-sql-editor', {body: await page.screenshot(), contentType: 'image/png'});
  await encounter.locator('.q-head').getByRole('button', {name: /Leave$/}).click();
  await expect(encounter).toBeHidden();
  await expect(guided.active).toBeVisible();
  await run.back(guided);
  await run.back(reader);
  await run.finish(hallLedger);
}

async function approachContact(page, kind, station) {
  const name = await page.evaluate(({kind, station}) => {
    const target = Scene.find(actor => actor.kind === kind && actor.r === 1 &&
      (!station || actor.station === station));
    if (!target) throw Error('Missing Tallyport actor: ' + kind);
    const {map} = Scene.debug();
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const x = target.x + dx, y = target.y + dy, cell = y * map.w + x;
      if (x < 0 || y < 0 || x >= map.w || y >= map.h ||
          map.solid[cell] || map.t[cell] === 4 || map.occ.has(cell)) continue;
      Scene.hop(x, y);
      return target.name;
    }
    throw Error('No open approach for ' + target.name);
  }, {kind, station});
  await page.waitForFunction(() => !Scene.debug().map.pending);
  const contact = page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(name);
  return contact;
}

async function curriculum(page, info, helpers) {
  const {registeredAction} = helpers;
  const run = await sweep(page, info, 'nursery-profession-lesson-circle-and-classroom', helpers);
  const contact = await approachContact(page, 'farmnursery');
  const service = await run.enter(contact, 'services.town', {root: true});
  const board = await run.enter(service.active.getByRole('button', {name: 'Profession lessons and jobs', exact: true}),
    'profession.curriculum');
  await expect(board.active.getByLabel('Practice context')).toBeVisible();
  await run.record('M071', board);
  const circle = await run.enter(board.active.getByRole('button', {name: 'Circle I', exact: true}),
    'profession.curriculum.circle');
  const choices = circle.active.locator('button[data-menu-action="curriculum.task"]');
  await expect(choices.first()).toBeVisible();
  const target = await choices.evaluateAll(rows => rows.find(row => {
    const task = JSON.parse(row.dataset.menuTarget)[2];
    return task?.concept === 'select' && task.mode === 'ordinary';
  })?.dataset.menuTarget);
  expect(target).toBeTruthy();
  await run.record('M072', circle);
  const task = await run.enter(registeredAction(circle.active, 'curriculum.task', target), 'profession.curriculum.query');
  await expect(task.active).toContainText('SELECT');
  await run.record('M073', task);
  await run.back(task);
  await run.back(circle);
  await run.back(board);
  await run.finish(service);
}

async function specialist(page, info, helpers) {
  const run = await sweep(page, info, 'tallyport-dojo-sql-specialist-contact', helpers);
  await page.evaluate(() => Scene.enterHall(1));
  await page.waitForFunction(() => Scene.inHall() === 1 && !Scene.debug().map.pending);
  const contact = await approachContact(page, 'student');
  const directory = await run.enter(contact, 'services.town', {root: true});
  await heading(directory.active, await contact.getAttribute('aria-label'));
  const teacher = await run.enter(
    directory.active.getByRole('button', {name: 'Talk to the student', exact: true}), 'ledger.lessons.specialist');
  const {entry} = await helpers.readRouteEvidence(page);
  const title = await page.evaluate(id => Learning.specialists(1).find(student => student.id === id)?.title,
    entry.params.recordId);
  expect(title).toBeTruthy();
  await heading(teacher.active, title);
  await expect(teacher.active.locator('button[data-menu-action="open.ledger.lessons.reader"]').first()).toBeVisible();
  await run.record('M075', teacher);
  await run.back(teacher);
  await run.finish(directory);
}

async function exams(page, info, helpers) {
  const {registeredAction} = helpers;
  const run = await sweep(page, info, 'tallyport-card-room-free-exam', helpers);
  const contact = await approachContact(page, 'casino', 'poker');
  const directory = await run.enter(contact, 'games.directory', {root: true});
  const exam = await run.enter(directory.active.getByRole('button', {name: /^MB-800 Mastery ·/}), 'ledger.exams.areas');
  await heading(exam.active, 'MB-800 Mastery');
  await expect(exam.active).toContainText('5 of 5 rounds left');
  await run.record('M196', exam);

  const practice = await run.enter(registeredAction(exam.active, 'open.ledger.exams.practice', '800:finance'), 'ledger.exams.practice');
  const play = registeredAction(practice.active, 'ledger.command', 'play');
  await expect(play).toHaveText('Play free round');
  await run.record('M069', practice);
  const gold = await page.evaluate(() => __bw.S.gold);
  await play.click();
  const answers = practice.active.getByRole('radio');
  await expect(answers).toHaveCount(4);
  await run.record('M197', practice);
  const question = await page.evaluate(() => {
    const round = __bw.S.examRound;
    const item = ExamMB800.find(candidate => candidate.id === round.id);
    return {id: round.id, wrong: (item.correct + 1) % item.choices.length};
  });
  const submit = practice.active.getByRole('button', { name: 'Submit answer' });
  const answer = answers.and(practice.active.locator('input[value$=":answer-' + question.wrong + '"]'));
  await expect(submit).toBeDisabled();
  await answer.click();
  await expect(answer).toBeChecked();
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(practice.active).toContainText('Review this answer');
  await expect.poll(() => page.evaluate(() => ({right: __bw.S.examRound?.result?.right, gold: __bw.S.gold})))
    .toEqual({right: false, gold});
  const feedback = await run.enter(registeredAction(practice.active, 'open.ledger.exams.feedback', question.id), 'ledger.exams.feedback');
  await expect(feedback.active).toContainText('Review this answer');
  await expect(feedback.active).toContainText('Correct answer');
  await run.record('M198', feedback);
  await run.back(feedback);
  await run.back(practice);
  await run.back(exam);
  await run.finish(directory);
}

async function drills(page, info, helpers) {
  const {registeredAction} = helpers;
  const run = await sweep(page, info, 'tallyport-daily-drill-board', helpers);
  await page.evaluate(() => { __bw.S.stats.ok = Math.max(4, __bw.S.stats.ok); });
  const contact = await approachContact(page, 'board');
  await contact.focus();
  await expect(contact).toBeFocused();
  const board = await run.enter(contact, 'ledger.lessons.drillList', {root: true});
  await heading(board.active, 'Daily drills');
  const collect = registeredAction(board.active, 'ledger.command', 'collect');
  if (await collect.count()) await collect.click();
  await expect(board.active.locator('button[data-menu-action="open.ledger.lessons.drill"]')).toHaveCount(5);
  await expect(board.active).toContainText('0 of 5 drills complete');
  await run.record('M117', board);
  const exercise = await run.enter(board.active.locator('button[data-menu-action="open.ledger.lessons.drill"]').first(),
    'ledger.lessons.drill');
  await run.record('M079', exercise);
  const begin = registeredAction(exercise.active, 'ledger.command', 'begin');
  await begin.click();
  const encounter = page.locator('#enc'), editor = encounter.locator('#sql');
  await expect(editor).toBeEditable();
  const sql = await page.evaluate(() => __bw.Q.task.sql);
  expect(sql).toBeTruthy();
  await editor.fill(sql);
  await info.attach('M079-daily-drill-editor', {body: await page.screenshot(), contentType: 'image/png'});
  await encounter.locator('.q-head').getByRole('button', {name: /Leave$/}).click();
  await expect(encounter).toBeHidden();
  await run.back(exercise);
  await expect(board.active).toContainText('0 of 5 drills complete');

  const retry = await run.enter(exercise.opener, 'ledger.lessons.drill');
  await registeredAction(retry.active, 'ledger.command', 'begin').click();
  await editor.fill(sql);
  await encounter.locator('#kb [data-fn="run"]').click();
  await expect(encounter.locator('.q-steps .on')).toHaveText('Result');
  await expect(encounter.locator('.q-body')).toContainText('Drill done');
  await expect.poll(() => page.evaluate(() => __bw.S.rounds.tasks.filter(task => task.done).length)).toBe(1);
  await info.attach('M080-daily-drill-answer-feedback', {body: await page.screenshot(), contentType: 'image/png'});
  await encounter.getByRole('button', {name: 'Continue', exact: true}).click();
  await expect(encounter).toBeHidden();
  await backButton(retry.active).click();
  await expect(board.active).toBeVisible();
  expect((await helpers.readRouteEvidence(page)).entry.instanceId).toBe(retry.caller.instanceId);
  const completed = await run.enter(board.active.locator('button[data-menu-action="open.ledger.lessons.feedback"]'),
    'ledger.lessons.feedback');
  await expect(completed.active).toContainText('Drill complete');
  await run.record('M080', completed);
  await run.back(completed);
  await expect(board.active).toContainText('1 of 5 drills complete');
  await run.finish(board);
}

const journeys = [
  {ids: ['M023'], run: tasks},
  {ids: ['M037', 'M038', 'M039', 'M042', 'M043', 'M044', 'M045'], run: character},
  {ids: ['M040', 'M047', 'M048', 'M049', 'M050', 'M051', 'M055', 'M056', 'M057', 'M059', 'M060'], run: bag},
  {ids: ['P02'], run: fixedKits},
  {ids: ['M052', 'M053', 'M054', 'M058'], run: collections},
  {ids: ['M061', 'M063', 'M064', 'M065', 'M066', 'M067', 'M068', 'M070', 'P01'], run: sandbox},
  {ids: ['M062', 'M074', 'M076', 'M077', 'M078'], run: lessons},
  {ids: ['M071', 'M072', 'M073'], run: curriculum},
  {ids: ['M075'], run: specialist},
  {ids: ['M069', 'M196', 'M197', 'M198'], run: exams},
  {ids: ['M079', 'M080', 'M117'], run: drills}
];

function register({addCase, addGroup, ...helpers} = {}) {
  if (process.env.BW_MENU_GALLERY_MATRIX !== '1') return;
  const owned = new Set(plannedCases().filter(item => ['E', 'F'].includes(item.owner)).map(item => item.id));
  for (const journey of journeys) {
    const cases = journey.ids.map(id => {
      if (!owned.has(id)) throw Error('Player gallery case is outside E/F scope: ' + id);
      return {id, variant: 'default'};
    });
    const run = ({page, info}) => {
      info.setTimeout(120000);
      return journey.run(page, info, helpers);
    };
    if (cases.length === 1) addCase({...cases[0], run});
    else addGroup({cases, run});
  }
}

module.exports = {register};
