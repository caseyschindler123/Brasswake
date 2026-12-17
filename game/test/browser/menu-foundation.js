const {test, expect} = require('@playwright/test');
const {screenshot, observeErrors} = require('./flow');
const {auditPresentation} = require('../menu-conformance');

const title = 'menu foundation · shared shell preserves controls, focus and guarded exits';

async function installFixture(page, useMarket = false) {
  await page.evaluate(useMarket => {
    const host = document.createElement('div');
    host.id = 'menu-foundation-host';
    host.className = 'menu-ui-host';
    Object.assign(host.style, {position: 'fixed', inset: '0', zIndex: '100000'});
    const launcher = document.createElement('button');
    launcher.textContent = 'Open menu fixture';
    Object.assign(launcher.style, {position: 'fixed', top: '12px', left: '12px', zIndex: '100001'});
    host.hidden = true;
    document.body.append(launcher, host);

    const state = {details: [], disposals: 0, restored: []};
    window.menuFoundationState = state;
    const dock = ['left', 'right'].map(id => ({id, label: id === 'left' ? 'Left' : 'Right'}));
    const sections = Array.from({length: 6}, (_, i) => ({
      id: 'section-' + i, label: 'Inventory section ' + (i + 1), actionId: 'section',
    }));
    const rows = Array.from({length: 30}, (_, i) => ({
      id: 'row-' + i, label: 'Item ' + i, icon: 'fixture-item', group: 'Fixture items', actionId: 'select', detailsActionId: 'details',
      ...(i === 0 ? {enabled: false, reason: 'Reserved fixture item'} : {}),
    }));
    const editor = document.createElement('textarea');
    editor.setAttribute('aria-label', 'Fixture draft');
    const decide = () => ({
      status: 'confirm', key: editor.value, reason: 'Discard this fixture draft?',
    });
    const action = (id, label, role = 'secondary', destination) =>
      ({id, label, command: id, role, ...(destination ? {destination} : {})});
    const registry = MenuRegistry.create();
    const define = (id, title, provider, extras) => registry.register({
      id, title, owner: 'fixture', family: 'directory', entryPoints: ['fixture'],
      sections: [], availability: () => true, provider, actions: [], inputMode: 'menu',
      exitPolicy: {close: 'scene'}, states: ['ready'], fixtures: ['foundation'], ...extras,
    });
    define('fixture.empty', 'Empty fixture', () => ({
      summary: 'No rows', actionLayout: 'choices', actions: [{id: 'open-list', label: 'Open list'}],
    }), {actions: [action('open-list', 'Open list', 'secondary', 'fixture.list')]});
    define('fixture.list', 'Scrollable fixture', () => ({
      compact: true, listKind: 'inventory', rows, actionLayout: 'list',
      actions: [{id: 'service', label: 'Fixture service', icon: 'fixture-service'}], dock: {actions: dock},
    }), {
      sections, slots: ['dock'], actions: [
        action('section', 'Section', 'section'), action('select', 'Select', 'secondary', 'fixture.protected'),
        action('details', 'Details'), action('service', 'Fixture service'), ...dock.map(item => action(item.id, item.label)),
      ],
    });
    define('fixture.protected', 'Protected fixture', () => ({
      workspace: {
        id: 'fixture-draft', mount: target => target.append(editor),
        dispose: () => { state.disposals++; editor.remove(); },
        requestExit: () => editor.value ? decide() : {status: 'allow'},
      },
    }), {inputMode: 'workspace', slots: ['workspace']});

    const marketHost = {
      context: () => ({
        actor: 'fixture-actor', world: 'fixture-world', vendor: 'fixture-stall', vendorName: 'Fixture Stallkeeper',
        day: 1, balance: 50, bagSpace: 8, hides: 0, gear: [],
        stock: [
          {id: 'sword', label: 'Fine Iron Longsword', icon: 'fixture-sword', price: 8},
          ...(useMarket === 'single' ? [] : [
          {id: 'shield', label: 'Iron Tower Shield', icon: 'fixture-shield', price: 7},
          ]),
        ],
      }),
      services: () => [],
      selectSection: id => shell.selectSection(id),
      openDetails: offer => { state.details.push(offer.id); },
    };
    const shell = MenuShell.create({
      document, host, registry, components: MenuComponents, navigation: MenuNavigation,
      providers: useMarket ? [MenuMarket] : [],
      providerHost: marketHost,
      renderArt(slot, key) {
        const art = document.createElement('canvas');
        art.dataset.fixtureArt = key;
        art.width = art.height = 24;
        const context = art.getContext('2d');
        context.fillStyle = '#76512f';
        context.fillRect(4, 4, 16, 16);
        slot.append(art);
      },
      scope: () => ({worldId: 'fixture-world', actorId: 'fixture-actor', sessionId: 'fixture-session'}),
      captureScene: () => 'fixture-scene',
      suspendLegacy: () => { launcher.hidden = true; host.hidden = false; },
      restoreScene: scene => {
        state.restored.push(scene);
        host.hidden = true;
        launcher.hidden = false;
        launcher.focus();
      },
      execute: (declaration, targetId) => {
        if (declaration.id === 'details') state.details.push(targetId);
        if (declaration.destination) shell.push({pageId: declaration.destination});
      },
    });
    launcher.addEventListener('click', () => shell.open(useMarket
      ? {pageId: 'shop.stallkeeper', section: 'buy'}
      : {pageId: 'fixture.empty'}));
    // Exercise the shell's normalized input contract independently of the
    // eventual game's keyboard listener and Dev scenario API.
    for (const type of ['keydown', 'keyup']) document.addEventListener(type, event => {
      if (event.key !== 'Escape') return;
      const result = shell.dispatchInput({type, code: event.code, action: 'dismiss', target: event.target});
      if (result.consumed) event.preventDefault();
    }, true);
  }, useMarket);
}

test(title, async ({page}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({width: 390, height: 720});
  const errors = observeErrors(page);
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(() => window.Dev || document.documentElement.dataset.devError, null, {timeout: 45000});
  expect(await page.evaluate(() => document.documentElement.dataset.devError)).toBeUndefined();
  expect(await page.evaluate(() => [typeof MenuRegistry, typeof MenuComponents, typeof MenuNavigation, typeof MenuShell]),
    'The development package includes the actual menu modules').toEqual(['object', 'object', 'object', 'object']);
  await installFixture(page);

  const launcher = page.getByRole('button', {name: 'Open menu fixture', exact: true});
  const host = page.locator('#menu-foundation-host');
  const active = host.locator('[data-menu-page]:not([hidden]):not([inert])');
  const close = active.getByRole('button', {name: 'Close', exact: true});
  const back = active.getByRole('button', {name: 'Back', exact: true});
  await expect(host).toBeHidden();
  await expect(launcher).toBeVisible();
  await expect(launcher).toBeInViewport({ratio: 1});
  await launcher.click();
  await expect(host).toBeVisible();
  await expect(launcher).toBeHidden();
  await expect(active).toHaveCount(1);
  await expect(active.getByRole('heading')).toHaveText('Empty fixture');
  await expect(active.locator('[data-menu-row]')).toHaveCount(0);
  await expect(back).toHaveCount(0);
  await expect(active.locator('.menu-ui-actions[data-menu-action-layout="choices"]')).toHaveClass(/menu-ui-choices/);
  await expect(close).toHaveCount(1);
  const heading = await active.locator('.menu-ui-header').boundingBox();
  const closeBox = await close.boundingBox();
  const sealImage = await close.evaluate(button => getComputedStyle(button, '::before').backgroundImage);
  expect(sealImage).toMatch(/^url\([^,]+menu-close-seal\.png[^,]*\)$/);
  expect(heading.height).toBe(44);
  expect(closeBox.width).toBeGreaterThanOrEqual(44);
  expect(closeBox.height).toBeGreaterThanOrEqual(44);

  await active.getByRole('button', {name: 'Open list', exact: true}).click();
  await expect(active).toHaveAttribute('data-menu-page', 'fixture.list');
  await expect(active.locator('[data-menu-list-kind="inventory"]')).toBeVisible();
  await expect(active.getByRole('heading', {name: 'Fixture items', exact: true})).toBeVisible();
  const services = active.locator('.menu-ui-actions[data-menu-action-layout="list"]');
  const service = services.getByRole('button', {name: 'Fixture service', exact: true});
  await expect(service.locator('canvas')).toBeVisible();
  await expect(service).not.toHaveClass(/menu-ui-leather/);
  const picker = active.getByRole('combobox', {name: 'Section'});
  await picker.selectOption('section-2');
  await expect(picker).toHaveValue('section-2');

  const disabledRow = active.locator('[data-menu-row="row-0"]');
  const unavailable = disabledRow.locator('[data-menu-action="select"]');
  await expect(unavailable).toHaveAttribute('aria-disabled', 'true');
  await expect(unavailable).toHaveAccessibleName(/Reserved fixture item/);
  await expect(unavailable).not.toHaveCSS('filter', 'none');
  await unavailable.press('Enter');
  await expect(active).toHaveAttribute('data-menu-page', 'fixture.list');
  const row = active.locator('[data-menu-row="row-29"]');
  const select = row.locator('[data-menu-action="select"][data-menu-target="row-29"]');
  const content = active.locator('.menu-ui-content');
  await row.scrollIntoViewIfNeeded();
  const rowBox = await row.boundingBox();
  const contentBox = await content.boundingBox();
  expect(rowBox.y + rowBox.height).toBeLessThanOrEqual(contentBox.y + contentBox.height + 1);
  expect((await select.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const [left, right] = await Promise.all(['Left', 'Right'].map(name =>
    active.getByRole('button', {name, exact: true}).boundingBox()));
  expect(Math.abs(left.width - right.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(left.height - right.height)).toBeLessThanOrEqual(1);
  expect(left.x).toBeGreaterThanOrEqual(0);
  expect(right.x + right.width).toBeLessThanOrEqual(390);
  const inspect = row.getByRole('button', {name: /(?:Details|Inspect).*Item 29/i});
  await expect(inspect).toHaveAttribute('data-menu-action', 'details');
  await expect(inspect).toHaveAttribute('data-menu-target', 'row-29');
  await expect(inspect.locator('canvas')).toBeVisible();
  await expect(inspect).toHaveText('');
  const inspectionBox = await inspect.boundingBox();
  expect(inspectionBox.width).toBeGreaterThanOrEqual(44);
  expect(inspectionBox.height).toBeGreaterThanOrEqual(44);
  await inspect.focus();
  await inspect.press('Enter');
  await expect.poll(() => page.evaluate(() => window.menuFoundationState.details)).toEqual(['row-29']);
  await select.focus();
  const scroll = await content.evaluate(node => node.scrollTop);
  expect(scroll).toBeGreaterThan(0);
  await select.press('Enter');
  await expect(active).toHaveAttribute('data-menu-page', 'fixture.protected');
  await back.click();
  await expect(select).toBeFocused();
  await expect.poll(() => content.evaluate(node => node.scrollTop)).toBe(scroll);
  await expect(picker).toHaveValue('section-2');
  await select.press('Enter');

  const draft = active.getByRole('textbox', {name: 'Fixture draft'});
  await draft.fill('Retain this draft');
  await page.setViewportSize({width: 844, height: 390});
  await expect(draft).toBeFocused();
  await screenshot(page, info, 'menu-foundation-draft-landscape');
  await close.click();
  const confirmation = host.getByRole('alertdialog', {name: 'Discard this fixture draft?'});
  const leave = confirmation.getByRole('button', {name: 'Leave', exact: true});
  await expect(confirmation.getByRole('button', {name: 'Cancel', exact: true})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirmation).toHaveCount(0);
  await expect(draft).toHaveValue('Retain this draft');
  await close.click();
  await confirmation.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(draft).toHaveValue('Retain this draft');
  await close.click();
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toBeInViewport({ratio: 1});
  await expect(leave).toBeVisible();
  await expect(leave).toBeInViewport({ratio: 1});
  await leave.click();

  await expect(active).toHaveCount(0);
  await expect(host).toBeHidden();
  await expect(launcher).toBeVisible();
  await expect(launcher).toBeInViewport({ratio: 1});
  await expect(launcher).toBeFocused();
  expect(await page.evaluate(() => window.menuFoundationState)).toEqual({
    details: ['row-29'], disposals: 2, restored: ['fixture-scene'],
  });
  expect(errors).toEqual([]);
});

test('menu foundation · trade inspection preserves the ruled list and selection', async ({page}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({width: 390, height: 720});
  const errors = observeErrors(page);
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(() => window.Dev || document.documentElement.dataset.devError, null, {timeout: 45000});
  expect(await page.evaluate(() => document.documentElement.dataset.devError)).toBeUndefined();
  expect(await page.evaluate(() => typeof MenuMarket)).toBe('object');
  await installFixture(page, true);
  await page.getByRole('button', {name: 'Open menu fixture', exact: true}).click();

  const active = page.locator('#menu-foundation-host [data-menu-page="shop.stallkeeper"]:not([hidden]):not([inert])');
  await expect(active.getByRole('heading', {name: 'Stallkeeper', exact: true})).toBeVisible();
  const trade = active.locator('[data-menu-list-kind="trade"]');
  await expect(trade).toBeVisible();
  const rows = trade.locator('[data-menu-row]');
  await expect(rows).toHaveCount(2);
  const labels = ['Fine Iron Longsword', 'Iron Tower Shield'];
  const observedRows = [];
  for (const label of labels) {
    const row = rows.filter({has: page.getByText(label, {exact: true})});
    const select = row.locator('[data-menu-action="toggle"]');
    const inspect = row.getByRole('button', {name: new RegExp('(?:Details|Inspect).*' + label, 'i')});
    await expect(inspect).toHaveCount(1);
    await expect(inspect).toBeVisible();
    const id = await row.getAttribute('data-menu-row');
    await expect(inspect).toHaveAccessibleName(new RegExp(label));
    await expect(inspect.locator('canvas')).toBeVisible();
    const {width, height} = await inspect.boundingBox();
    expect(width).toBeGreaterThanOrEqual(44);
    expect(height).toBeGreaterThanOrEqual(44);
    await expect(select).toHaveAttribute('aria-pressed', 'false');
    await inspect.press('Enter');
    await expect(select).toHaveAttribute('aria-pressed', 'false');
    observedRows.push({
      id, label: await row.getByText(label, {exact: true}).textContent(),
      inspection: {
        actionId: await inspect.getAttribute('data-menu-action'),
        targetId: await inspect.getAttribute('data-menu-target'),
        name: await inspect.getAttribute('aria-label'),
        illustrated: await inspect.locator('canvas').isVisible(),
        visibleLabel: await inspect.innerText(),
      },
    });
  }
  expect(auditPresentation({
    listKind: 'trade',
    rows: observedRows.map(({id}, index) => ({id, label: labels[index], detailsActionId: 'details'})),
  }, {listKind: await trade.getAttribute('data-menu-list-kind'), rows: observedRows})).toEqual([]);
  await expect.poll(() => page.evaluate(() => window.menuFoundationState.details))
    .toEqual(observedRows.map(row => row.id));
  const sword = rows.filter({has: page.getByText(labels[0], {exact: true})});
  await sword.locator('[data-menu-action="toggle"]').click();
  await expect(sword.locator('[data-menu-action="toggle"]')).toHaveAttribute('aria-pressed', 'true');
  const checkout = active.locator('[data-menu-action="submit"]');
  const clear = active.locator('[data-menu-action="clear"]');
  await expect(checkout).toHaveAccessibleName('Buy');
  await expect(checkout).toHaveClass(/menu-ui-leather/);
  await expect(clear).not.toHaveClass(/menu-ui-leather/);
  const folderSection = active.locator('.menu-ui-tabs [aria-current="true"]');
  await expect(folderSection).toHaveText('Buy');
  await expect(folderSection).not.toHaveClass(/menu-ui-leather/);
  await expect(folderSection).toHaveCSS('box-shadow', /0px 3px 0px 0px inset/);
  await expect(folderSection).toHaveCSS('background-image', /parch\.webp/);
  await expect(folderSection).toHaveCSS('border-bottom-color', 'rgba(0, 0, 0, 0)');
  await expect(folderSection).toHaveCSS('border-image-source', 'none');
  // Shared CSS draws the bottom rule inside the row without changing its height.
  const bottomRule = /^(?=.*\binset\b)(?:inset )?rgba\(144, 94, 38, 0\.34\d*\) 0px -1px 0px 0px(?: inset)?$/;
  await expect(sword).toBeVisible();
  await expect(sword).toHaveCSS('box-shadow', bottomRule);
  await expect(sword).toHaveAttribute('data-menu-row-selected', 'true');
  await expect(sword.locator('.menu-ui-check')).toBeVisible();
  for (const select of await rows.locator('[data-menu-action="toggle"]').all()) {
    await expect(select).toHaveCSS('border-image-source', 'none');
    await expect(select).toHaveCSS('background-image', 'none');
  }
  await screenshot(page, info, 'menu-foundation-trade-portrait');
  await page.setViewportSize({width: 844, height: 390});
  await expect(sword.locator('[data-menu-action="toggle"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(sword).toHaveCSS('box-shadow', bottomRule);
  await screenshot(page, info, 'menu-foundation-trade-landscape');
  expect(errors).toEqual([]);
});

test('menu foundation · one trade item keeps its panel height while selected', async ({page}) => {
  test.setTimeout(90000);
  await page.setViewportSize({width: 390, height: 720});
  const errors = observeErrors(page);
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(() => window.Dev || document.documentElement.dataset.devError, null, {timeout: 45000});
  expect(await page.evaluate(() => document.documentElement.dataset.devError)).toBeUndefined();
  await installFixture(page, 'single');
  await page.getByRole('button', {name: 'Open menu fixture', exact: true}).click();
  const active = page.locator('#menu-foundation-host [data-menu-page="shop.stallkeeper"]:not([hidden]):not([inert])');
  const rows = active.locator('[data-menu-list-kind="trade"] [data-menu-row]');
  await expect(rows).toHaveCount(1);
  const select = rows.locator('[data-menu-action="toggle"]');
  const dimensions = async () => {
    const {y, height} = await active.boundingBox();
    return [Math.round(y), Math.round(height)];
  };
  for (const size of [{width: 390, height: 720}, {width: 844, height: 390}]) {
    await page.setViewportSize(size);
    await expect(select).toHaveAttribute('aria-pressed', 'false');
    const before = await dimensions();
    await select.click();
    await expect(select).toHaveAttribute('aria-pressed', 'true');
    await expect(active.locator('[data-menu-action="submit"]')).toHaveAccessibleName('Buy');
    expect(await dimensions()).toEqual(before);
    await active.locator('[data-menu-action="clear"]').click();
    await expect(select).toHaveAttribute('aria-pressed', 'false');
    expect(await dimensions()).toEqual(before);
  }
  expect(errors).toEqual([]);
});
