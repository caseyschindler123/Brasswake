'use strict';

const {expect} = require('@playwright/test');

// Tap into the production shell creation call in this page's test response.
// The observers forward each call and keep only serializable evidence.
async function installRouteProbe(page) {
  await page.route(/\/vendor\/game-[a-f0-9]{64}\.js(?:\?|$)/, async route => {
    const response = await route.fetch();
    const body = await response.text();
    const marker = '    registeredMenus = MenuShell.create({';
    if (body.split(marker).length !== 2) throw Error('Expected one production menu shell bootstrap');
    const observed = body.replace(marker, '    window.observeMenuShell(MenuShell);\n' + marker);
    await route.fulfill({response, body: observed});
  }, {times: 1});
  await page.addInitScript(() => {
    window.observeMenuShell = module => {
      delete window.observeMenuShell;
      const create = module.create;
      module.create = options => {
        module.create = create;
        const actions = [];
        const captured = [];
        const restored = [];
        const shell = create({
          ...options,
          providers: options.providers.map(provider => ({
            create(host) {
              const live = provider.create(host);
              if (!live.dispatch) return live;
              return {
                ...live,
                dispatch(id, target, entry) {
                  // Provider dispatch receives the command key after the shell's action guards.
                  actions.push({pageId: entry.pageId, actionId: id, command: id, targetId: target, enabled: true});
                  return live.dispatch(id, target, entry);
                },
              };
            },
          })),
          captureScene(source) {
            const scene = options.captureScene(source);
            captured.push(JSON.stringify(scene));
            return scene;
          },
          restoreScene(saved, details) {
            const result = options.restoreScene(saved, details);
            restored.push(JSON.stringify(saved));
            return result;
          },
        });
        window.readMenuRouteEvidence = () => ({
          entry: shell.current() ?? null,
          pages: options.registry.list().map(({id, entryPoints, sections, actions, states, fixtures}) =>
            ({id, entryPoints, sections, actions, states, fixtures})),
          actions: actions.slice(),
          captured: captured.at(-1) ?? null,
          restored: restored.at(-1) ?? null,
        });
        return shell;
      };
    };
  });
}

async function readRouteEvidence(page) {
  return page.evaluate(() => window.readMenuRouteEvidence());
}

async function expectSceneRestored(page, invokingScene) {
  await expect(page.locator('#registered-menu')).toBeHidden();
  await expect(page.getByRole('button', {name: 'Open map', exact: true})).toBeVisible();
  const after = await readRouteEvidence(page);
  expect(after.entry).toBeNull();
  expect(after.restored).toBe(invokingScene);
  return after.restored;
}

module.exports = {installRouteProbe, readRouteEvidence, expectSceneRestored};
