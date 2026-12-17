'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {sizes, caseKey, createDiscovery} = require('../menu-gallery-plan');

const providers = {
  player: () => require('./menu-gallery-player'),
  places: () => require('./menu-gallery-places'),
  market: () => require('./menu-gallery-market'),
  activity: () => require('./menu-gallery-activity'),
  session: () => require('./menu-gallery-session'),
};

function missingByLane(missing) {
  return Object.entries(Object.groupBy(missing, row => row.lane)).map(([lane, rows]) =>
    lane + ' (' + rows.length + ')' + (rows.length === 1 ? ': ' + rows[0].key : '')).join(', ');
}

function checkEvidence(directory, cases) {
  const files = fs.readdirSync(directory, {recursive: true})
    .filter(file => path.basename(file) === 'menu-gallery-observation.json');
  const observed = files.map(file => {
    const {id, variant} = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
    return caseKey(id, variant);
  }).sort();
  const expected = cases.map(({id, variant}) => caseKey(id, variant)).sort();
  if (JSON.stringify(expected) !== JSON.stringify(observed))
    throw Error('Gallery fixture must write exactly one observation per case. Expected ' +
      expected.join(', ') + '. Recorded ' + observed.join(', '));
}

function registerGalleryTests(test, own, helpers, {
  partial = false, loaders = providers, warn = console.warn, ownGroups = [],
} = {}) {
  const discovery = createDiscovery();
  const groups = [];
  function registerGroup(lane, {cases, run}) {
    if (!Array.isArray(cases) || !cases.length) throw Error('Empty gallery fixture group in ' + lane);
    const normalized = cases.map(({id, variant = 'default'}) => Object.freeze({id, variant}));
    for (const item of normalized) discovery.add(lane, {...item, run});
    groups.push({cases: Object.freeze(normalized), run});
  }
  const add = (lane, {id, variant, run}) => registerGroup(lane, {cases: [{id, variant}], run});
  for (const config of own) add('checks', config);
  for (const group of ownGroups) registerGroup('checks', group);
  for (const lane of Object.keys(providers)) {
    const provider = loaders[lane]();
    if (typeof provider.register !== 'function') throw Error('Missing register() export in menu-gallery-' + lane);
    const before = groups.length;
    const returned = provider.register(Object.freeze({
      ...helpers,
      addCase: config => add(lane, config),
      addGroup: group => registerGroup(lane, group),
    }));
    if (returned?.then) throw Error('Gallery register() must be synchronous in ' + lane);
    if (groups.length === before) throw Error('No gallery cases registered by ' + lane);
  }

  const missing = discovery.missing();
  const unresolved = discovery.unresolved();
  const problems = [];
  if (missing.length) problems.push('Unregistered gallery cases and variants: ' + missingByLane(missing) +
    '. Run node test/menu-gallery-register.js --plan for the exact case keys.');
  if (unresolved.length) problems.push('Unverified gallery mappings: ' + unresolved.map(({key}) => key).join(', '));
  if (problems.length) {
    const report = problems.join('\n');
    if (!partial) throw Error(report);
    warn(report);
  }
  for (const {cases, run} of groups) for (const [width, height] of sizes) {
    const group = cases.map(({id, variant}) => caseKey(id, variant)).join('+');
    test('menu matrix ' + group + ' ' + width + 'x' + height, async ({page}, info) => {
      await page.setViewportSize({width, height});
      const {id, variant} = cases[0];
      await run({page, info, id, variant, cases, width, height});
      checkEvidence(info.outputDir, cases);
    });
  }
}

function registerSessionCreationTest(test) {
  const {installRouteProbe, readRouteEvidence} = require('./menu-route-probe');
  const {inspectMenu, captureMenu, writeStartupObservation} = require('./menu-gallery-matrix');
  const creationIds = ['M001', 'M003', 'M004'];
  const groups = [];
  providers.session().register({
    installRouteProbe, readRouteEvidence, inspectMenu, captureMenu, writeStartupObservation,
    addGroup: group => groups.push(group),
  });
  const creation = groups.find(({cases}) => cases.map(({id}) => id).join() === creationIds.join());
  if (!creation) throw Error('Missing the gallery hero creation journey');
  test('Hero creation preserves the draft through appearance and guarded return', async ({page}, info) => {
    if (info.project.use.isMobile) await page.setViewportSize({width: 390, height: 720});
    await creation.run({page, info});
    checkEvidence(info.outputDir, creation.cases);
  });
}

module.exports = {registerGalleryTests, checkEvidence, registerSessionCreationTest};
