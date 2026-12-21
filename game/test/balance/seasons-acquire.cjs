'use strict';

const assert = require('node:assert/strict');
const {mkdirSync, readFileSync, writeFileSync, copyFileSync} = require('node:fs');
const {join, resolve, relative, isAbsolute, dirname} = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync, spawnSync} = require('node:child_process');

const root = resolve(__dirname, '../../..');
const dependencies = join(root, 'game', 'node_modules');
const drivers = [
  'progression-release-combat.cjs', 'progression-release-professions.cjs',
  'seasons-native-ledger.cjs', 'seasons-ledger.cjs', 'seasons-study.cjs',
  'seasons-compare.cjs', 'seasons-routes.cjs', 'seasons-acquire.cjs', 'seasons-browser.cjs',
  'seasons-route-import.cjs', 'seasons-fishing.cjs', 'seasons-field.cjs', 'seasons-career.cjs',
  'seasons-career-cases.cjs', 'seasons-play-clock.cjs', 'seasons-confirmation-cases.cjs', 'seasons-income-cases.cjs',
  'seasons-matched-cases.cjs', 'seasons-combat-market.cjs', 'seasons-coverage-cases.cjs', 'seasons-botanical.cjs'
];
const identity = value => createHash('sha256').update(value).digest('hex');
const digest = (folder, files) => identity(JSON.stringify([...files].sort().map(file =>
  [file, identity(readFileSync(join(folder, file)))])));
const harness = () => digest(__dirname, drivers);
const git = (folder, args) => execFileSync('git', args, {cwd: folder, encoding: 'utf8'}).trim();

function evidencePath(destination) {
  const work = join(root, 'work');
  const target = resolve(destination);
  const child = relative(work, target);
  assert(child && !child.startsWith('..') && !isAbsolute(child), 'Use a new evidence folder under the assigned work directory');
  return target;
}

function jobFolder(destination) {
  const target = evidencePath(destination);
  mkdirSync(dirname(target), {recursive: true});
  mkdirSync(target);
  return target;
}

function snapshot(source, revision, target, useBrowser) {
  assert.match(revision, /^[a-f0-9]{40}$/, 'Specify the exact source SHA');
  assert.equal(git(source, ['rev-parse', revision + '^{commit}']), revision);
  const entries = useBrowser ? ['game'] : ['game/src', 'game/test/balance', 'game/package-lock.json'];
  const archive = join(target, 'source.tar');
  const folder = join(target, 'source');
  mkdirSync(folder);
  git(source, ['archive', '--format=tar', '--output=' + archive, revision, ...entries]);
  const unpack = spawnSync('tar', ['-xf', archive, '-C', folder], {encoding: 'utf8'});
  assert.equal(unpack.status, 0, unpack.stderr || 'Cannot extract frozen source');
  const files = git(source, ['ls-tree', '-r', '--name-only', revision, '--', 'game/src']).split('\n');
  return {folder, files, archive};
}

function fingerprint(frozen, revision, plan, browserBundle) {
  const {folder, files} = frozen;
  const rules = {};
  for (const name of ['geography', 'economics']) {
    const paths = plan.fingerprints[name];
    assert(Array.isArray(paths) && paths.length && new Set(paths).size === paths.length, 'Declare unique files for ' + name);
    assert(paths.every(file => files.includes(file)), 'Unknown ' + name + ' comparison source');
    rules[name] = digest(folder, paths);
  }
  return {revision, harness: digest(join(folder, 'game/test/balance'), drivers), bundle: browserBundle
    ? identity(readFileSync(browserBundle)) : digest(folder, files), ...rules};
}

function installDrivers(folder) {
  const output = join(folder, 'game/test/balance');
  for (const file of drivers) copyFileSync(join(__dirname, file), join(output, file));
  return output;
}

function bindLandScene(engine) {
  const marker = 'const Scene=io.scene, DP=io.dungeon';
  assert.equal(engine.split(marker).length, 2, 'Land replay host marker changed');
  return engine.replace(marker, 'const Scene={isSwimming:()=>false,...io.scene}, DP=io.dungeon');
}

const write = (filename, data) => writeFileSync(filename, JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
const read = filename => JSON.parse(readFileSync(filename, 'utf8'));

function writeEvidence(destination, data) {
  const target = evidencePath(destination);
  mkdirSync(dirname(target), {recursive: true});
  write(target, data);
}

function nativeCase(manifestCase) {
  const {recorder} = require('./seasons-native-ledger.cjs');
  const {policy, seed, discipline} = manifestCase;
  const {driver, config = {}} = policy;
  const base = {querySeconds: 20, wrongRate: .1, ...config, seed, samples: 1};
  const trace = recorder('native-replay-with-modeled-travel-and-sql');
  let raw;
  if (driver === 'combat-replay') {
    if (!['swords', 'fencing', 'archery', 'magery'].includes(discipline)) return unavailable('No native combat route for this discipline');
    let recorderUsed = false;
    raw = require('./progression-release-combat.cjs').campaigns({
      policy: 'coached', style: 'optimal', bonuses: 'gear', outings: 140, endOutings: 160,
      endLevel: 50, ...base, discipline, arm: 'candidate'
    }, replaySeed => {
      assert(!recorderUsed && replaySeed === seed, 'A combat ledger must own exactly one campaign');
      recorderUsed = true;
      return trace;
    }).runs[0];
    assert(recorderUsed, 'Native campaign returned no measured ledger');
  } else if (driver === 'farm-replay') {
    if (!['founder', 'financed', 'hybrid'].includes(config.route)) return unavailable('No matching farm replay route');
    raw = require('./progression-release-professions.cjs').professions({
      endLevel: 50, maxHours: 70, sellSurplus: true, ...base
    }, () => trace).runs[0];
  } else if (driver === 'fishing-replay') {
    return require('./seasons-fishing.cjs').fishingCase(manifestCase);
  } else if (driver === 'field-replay') {
    return require('./seasons-field.cjs').fieldCase(manifestCase);
  } else {
    return unavailable(policy.reason ?? ('No executable driver for ' + discipline));
  }
  const target = config.endLevel ?? 50;
  const reached = raw.final.level >= target;
  const observation = trace.result(reached ? 'completed' : 'censored',
    reached ? undefined : 'Native replay stopped before level ' + target + ' at its configured limit');
  return {...observation, finalLevel: raw.final.level,
    ...(config.maxHours && {diagnostics: {finalLevel: raw.final.level, finalRank: raw.final.skill, xp: raw.final.xp,
      counters: raw.counters, clock: raw.clock}})};
}

const unavailable = reason => ({status: 'unavailable', reason, events: []});

function stamp(template) {
  const {caseSeeds, routeSeeds, ...manifest} = template;
  const cases = manifest.cases.flatMap(testCase => {
    if (!caseSeeds || testCase.seed !== undefined) return [testCase];
    return Object.entries(caseSeeds).flatMap(([cohort, seeds]) => seeds.map(seed => ({
      ...testCase, id: testCase.id + '-' + cohort + '-' + seed, seed, cohort
    })));
  });
  for (const [cohort, seeds] of Object.entries(routeSeeds ?? {})) {
    for (const seed of seeds) {
      for (const leg of manifest.routeLegs) {
        const {routeId, direction, mode, season} = leg;
        cases.push({
          id: ['route', routeId, direction, mode, season ?? 'all', cohort, seed].join('-'),
          routeId, seed, discipline: 'travel', cohort, group: 'measured-routes',
          policy: {driver: 'route-import', direction, mode, ...(season && {season})}
        });
      }
    }
  }
  const stamped = {...manifest, cases, version: 1, harness: harness()};
  require('./seasons-study.cjs').validateManifest(stamped);
  return stamped;
}

async function acquire(args) {
  const [manifestPath, name, checkout, revision, destination, routePath] = args;
  assert(manifestPath && ['control', 'geography', 'final'].includes(name) && checkout && revision && destination,
    'Usage: node seasons-acquire.cjs run manifest.json control|geography|final checkout exact-sha work/new-folder [route-observations.json]');
  const manifest = read(manifestPath);
  assert.equal(manifest.harness, harness(), 'Regenerate the manifest for this harness revision');
  require('./seasons-study.cjs').validateManifest(manifest);
  const folder = jobFolder(destination);
  const browserCases = manifest.cases.some(row => row.policy.driver === 'browser');
  const frozen = snapshot(resolve(checkout), revision, folder, browserCases);
  const outputDrivers = installDrivers(frozen.folder);
  const worker = require(join(outputDrivers, 'seasons-acquire.cjs'));
  let browser;
  try {
    if (browserCases || manifest.cases.some(row => ['career-contract', 'specialist-field', 'specialist-fishing'].includes(row.policy.driver))) {
      assert.equal(digest(root, ['game/package-lock.json']), digest(frozen.folder, ['game/package-lock.json']),
        'Acquisition requires the matching locked dependencies in the study checkout');
    }
    if (browserCases) browser = await worker.openBrowser(frozen.folder, dependencies);
    const before = fingerprint(frozen, revision, manifest, browser?.bundle);
    assert.equal(before.harness, manifest.harness, 'Frozen harness differs from declared manifest');
    const imported = routePath && require('./seasons-route-import.cjs').openRoutes(read(routePath), before);
    const engineFiles = [
      'game/test/balance/engine.cjs', 'game/test/balance/progression-release-support.cjs',
      'game/test/balance/catalog.cjs', 'game/test/balance/fishing-progression-route-fixture.json'
    ];
    const originalEngineDigest = digest(frozen.folder, engineFiles);
    const landScene = manifest.cases.some(row => row.policy.landSceneAdapter === true &&
      row.policy.nativeRuntimeRevisions?.includes(revision));
    if (landScene) {
      assert(manifest.cases.every(row => row.policy.driver === 'combat-replay'), 'Land host adapter requires a combat-only manifest');
      const engine = join(frozen.folder, engineFiles[0]);
      writeFileSync(engine, bindLandScene(readFileSync(engine, 'utf8')));
    }
    const engineDigest = digest(frozen.folder, engineFiles);
    const runs = [];
    for (const input of manifest.cases) {
      let result;
      const driver = input.policy.driver;
      if (driver === 'route-import') result = imported ? imported(input) : unavailable('No measured route data supplied');
      else if (driver === 'career-contract') {
        const binding = input.policy.walkSampleCase;
        const sample = binding && manifest.cases.find(row => row.id === binding);
        if (binding && (!sample || sample.policy.driver !== 'route-import')) throw Error('Unknown measured walk case: ' + binding);
        const observation = sample && imported?.(sample);
        if (binding && observation?.status !== 'completed') result = unavailable('Missing usable measured work walk');
        else {
          const walk = observation?.events.find(event => event.type === 'route' && event.mode === 'foot' && event.arrived);
          if (binding && !walk) throw Error('Work cadence requires an observed foot leg');
          const policy = walk ? {...input.policy, config: {...input.policy.config, walkMs: walk.durationMs}} : input.policy;
          result = await worker.nativeCareer({...input, policy}, dependencies);
          if (walk) result.diagnostics = {...result.diagnostics, walkSample: binding, walkSampleMs: walk.durationMs};
        }
      }
      else if (['specialist-field', 'specialist-fishing'].includes(driver)) result = await worker.nativeSpecialist(input, dependencies);
      else if (driver === 'browser') {
        const requested = input.policy.armSteps?.[name];
        const steps = requested ?? input.policy.steps;
        result = await browser.play({...input, policy: {...input.policy, steps}});
      }
      else if (name !== 'control' && driver?.endsWith('-replay') &&
          !input.policy.nativeRuntimeRevisions?.includes(revision)) {
        result = unavailable('The legacy scheduler has no verified integrated seasonal binding for this case');
      } else result = worker.nativeCase(input);
      const run = {...result, caseId: input.id, input};
      require('./seasons-ledger.cjs').measure(run);
      runs.push(run);
      write(join(folder, 'case-' + runs.length + '.json'), run);
      console.log(input.id + ' ' + run.status);
    }
    const after = fingerprint(frozen, revision, manifest, browser?.bundle);
    const output = {...before, name, version: 1, engineDigest, originalEngineDigest,
      replayBinding: landScene ? 'prepared-land-isSwimming-default' : undefined,
      sourceChangedDuringRun: JSON.stringify(before) !== JSON.stringify(after) ||
        engineDigest !== digest(frozen.folder, engineFiles), runs};
    write(join(folder, 'arm.json'), output);
    assert.equal(output.sourceChangedDuringRun, false);
  } finally {
    await browser?.close();
  }
}

async function openBrowser(folder, modules) {
  return require('./seasons-browser.cjs').openBrowser(folder, modules);
}

async function nativeCareer(input, modules) {
  return require('./seasons-career.cjs').careerCase(input, modules);
}

async function nativeSpecialist(input, modules) {
  return input.policy.driver === 'specialist-field'
    ? require('./seasons-field.cjs').specialistCase(input, modules)
    : require('./seasons-fishing.cjs').specialistFishing(input, modules);
}
if (require.main === module) {
  const [action, ...args] = process.argv.slice(2);
  if (action === 'stamp') {
    const [template, output] = args;
    writeEvidence(output, stamp(read(template)));
  } else if (action === 'careers') {
    writeEvidence(args[0], stamp(require('./seasons-career-cases.cjs').careerTemplate()));
  } else if (action === 'confirm') {
    writeEvidence(args[0], stamp(require('./seasons-confirmation-cases.cjs').confirmationTemplate()));
  } else if (action === 'income') {
    writeEvidence(args[1], stamp(require('./seasons-income-cases.cjs').incomeTemplate(args[0])));
  } else if (action === 'matched') {
    writeEvidence(args[2], stamp(require('./seasons-matched-cases.cjs').matchedTemplate(args[0], args[1])));
  } else if (action === 'coverage') {
    writeEvidence(args[2], stamp(require('./seasons-coverage-cases.cjs').coverageTemplate(args[0], args[1])));
  } else if (action === 'confirm-browser') {
    writeEvidence(args[0], stamp(require('./seasons-confirmation-cases.cjs').browserConfirmationTemplate()));
  } else if (action === 'run') {
    acquire(args).catch(error => {
      console.error(error);
      process.exitCode = 1;
    });
  } else if (action === 'routes') {
    const [arm, output] = args;
    writeEvidence(output, require('./seasons-route-import.cjs').exportRoutes(read(arm)));
  } else {
    console.error('Use stamp template.json output.json, careers output.json, confirm output.json, income sessions|sustained output.json, matched early|windows|gates SHA output.json, coverage sessions|annual|botanical|hybrid|bow|bow-audit SHA output.json, run manifest.json arm checkout SHA output-directory [route-observations.json], or routes arm.json output.json');
    process.exitCode = 2;
  }
}

module.exports = {nativeCase, nativeCareer, nativeSpecialist, openBrowser, harness, snapshot, fingerprint, stamp, bindLandScene};
