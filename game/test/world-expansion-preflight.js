const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { auditRange } = require('./browser-fixture-audit');
const { discover } = require('./browser-shard');
const { needsPackage, selectedMatrix } = require('./ci-verify');
const { rangePlan } = require('./impact-plan');
const { PROFILES, SCENES } = require('./scope-policy');
const { normalizeSuites } = require('./ui-suites');
const { readJson, requireEvidence } = require('./verification-receipt');

const browser = 'game/test/browser/';
const workflow = '.github/workflows/verify.yml';
const expansionSuite = 'world-expansion';
const exactSha = /^[a-f0-9]{40}$/;
const sharedConsumers = {
  'game/src/scene_b.js': ['first-day', 'journeys', 'living-world', 'playability', 'venues'],
  'game/src/interaction-rules.js': ['first-day', 'journeys', 'living-world', 'venues'],
  'game/src/movement.js': ['joystick', 'living-world', 'world-travel'],
  'game/src/farm.js': ['journeys', 'playability'],
  'game/src/navigation.js': ['cartography', 'world-travel'],
  'game/src/worlds.js': ['worlds', 'cartography', 'world-travel'],
};
const contracts = [
  ['overworld', 'relocation preserves map destinations discovery and travel'],
  ['overworld', 'Four Fords preserves NPC routes schedules and services'],
  ['entrances', 'all eight exterior approaches and entrances work in both directions'],
  ['dungeons', 'dungeon journeys preserve reciprocal stairs progression and return pads'],
  ['dungeons-marsh', 'native marsh journeys traverse all nine reciprocal links and one full tomb approach'],
  ['dungeons-forge', 'native Forge journeys cross six reciprocal links and reach both deep refuges'],
  ['dungeons-halls', 'native Halls journeys cross six ways and approach the Archivist before the press'],
  ['dungeons-halls', 'the east-facing Record Stores stair reverses and the Cistern winch reads from the span'],
  ['biomes', 'Aldermoot seams remain walkable through viewport changes'],
  ['overworld', 'Four Fords water routes preserve vessels ferries and dry access'],
  ['overworld', 'retired sites leave no stale destinations or references'],
].map(([fixture, title]) => ({ file: `${browser}${expansionSuite}-${fixture}.js`, title }));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function inspect(base, revision, { cwd, expansion = false }) {
  assert([base, revision].every(sha => exactSha.test(sha || '')), 'Use exact base and candidate Git commit SHAs.');
  git(cwd, 'merge-base', '--is-ancestor', base, revision);
  const audit = auditRange(base, revision, cwd);
  const selection = rangePlan(base, revision, { cwd });
  const includeExpansion = expansion || selection.files.some(file => file.startsWith(browser + expansionSuite + '-'));
  const workflowBlob = git(cwd, 'rev-parse', revision + ':' + workflow);
  const baseWorkflowBlob = git(cwd, 'rev-parse', base + ':' + workflow);
  return {
    ...audit, expansion: includeExpansion, contracts: includeExpansion ? contracts : [],
    verification: { workflow, workflowBlob, baseWorkflowBlob, selection,
      scope: true, core: true, package: needsPackage(selection),
      browser: selectedMatrix(selection), aggregate: true },
  };
}

function requirements(audit) {
  const requests = [];
  for (const file of audit.verification.selection.files) {
    for (const suite of sharedConsumers[file] || []) requests.push({ suite, reason: `${file} shared consumer` });
  }
  for (const { name, cases } of audit.families) {
    for (const { file, titles } of cases) requests.push({ file, titles, reason: name });
  }
  for (const { file, controls, casesIn } of audit.controls) {
    for (const consumer of casesIn) requests.push({ file: consumer, reason: `${file} uses changed controls ${controls.join(', ')}` });
  }
  for (const { file, casesIn } of audit.fixtures) {
    for (const consumer of casesIn) requests.push({ file: consumer, reason: `${file} fixture consumer` });
  }
  for (const item of audit.contracts) requests.push({ ...item, suite: expansionSuite, reason: 'World expansion contract' });
  if (audit.unclassifiedRuntime.length || audit.unresolvedFixtures.length ||
      [...audit.controls, ...audit.fixtures].some(item => !item.casesIn.length) && !audit.hostedSuites.length) {
    requests.push({ reason: 'Representative browser coverage for the unclassified or unresolved boundary' });
  }
  return PROFILES.flatMap(profile => requests.map(item => ({ profile, ...item })));
}

function caseKey({ file, title }) {
  return `${file}\0${title}`;
}

function missingCoverage(audit, selected) {
  return requirements(audit).filter(item => !selected.some(observed => item.profile === observed.profile &&
    (!item.suite || observed.consumerSuites.includes(item.suite)) && (!item.file || item.file === observed.file) &&
    (!item.title || item.title === observed.title) &&
    (!item.titles || item.titles.some(title => observed.title.includes(title)))))
    .map(item => [item.profile, item.file, item.title || item.titles?.[0], item.reason].filter(Boolean).join(' · '));
}

function checkPlan(plan, audit, listCases) {
  assert(plan?.version === 1 && plan.kind === 'combined' && plan.base === audit.base && plan.revision === audit.revision &&
    Array.isArray(plan.checks), 'Use the versioned combined receipt plan for the inspected base and candidate.');
  const selected = [];
  const inventory = new Map();
  const executed = new Set();
  const declaredSuites = new Set(requirements(audit).map(item => item.suite).filter(Boolean));
  function collect(profile, suites) {
    const key = JSON.stringify([profile, suites]);
    if (!inventory.has(key)) inventory.set(key, listCases(profile, suites));
    return inventory.get(key);
  }
  for (const check of plan.checks.filter(item => item.required && item.type === 'browser')) {
    const suites = normalizeSuites(check.suites);
    assert(PROFILES.includes(check.profile) && Array.isArray(check.cases), 'Use registered suites, a supported profile and exact cases.');
    const scope = JSON.stringify([check.profile, suites]);
    const collected = collect(check.profile, suites);
    // The receipt runner selects by title suffix and verifies exact files in
    // its report. Detect a different match before starting the browsers.
    const titles = check.cases.map(item => item.title);
    const matched = collected.filter(test => titles.some(title => test.title.endsWith(title))).map(caseKey).sort();
    assert.deepEqual(matched, check.cases.map(caseKey).sort(),
      `${check.profile} must register exactly the requested cases in those suites (${check.id}): ${titles.join(', ')}.`);
    const relevant = suites.filter(suite => declaredSuites.has(suite));
    // The journey umbrella also registers the first-day fixtures. Remove those
    // identities when proving ownership by the long journey suite.
    const suiteCases = new Map(relevant.map(suite => {
      const own = collect(check.profile, normalizeSuites([suite])).map(caseKey);
      const inherited = suite === 'journeys' ? new Set(collect(check.profile, ['first-day']).map(caseKey)) : new Set();
      return [suite, new Set(own.filter(key => !inherited.has(key)))];
    }));
    for (const item of check.cases) {
      const key = caseKey(item);
      const evidenceKey = scope + key;
      assert(!executed.has(evidenceKey), `${check.profile} repeats an equivalent required check: ${item.file} · ${item.title}`);
      executed.add(evidenceKey);
      const consumerSuites = relevant.filter(suite => suiteCases.get(suite).has(key));
      selected.push({ ...item, profile: check.profile, suites, consumerSuites, check: check.id });
    }
  }
  const missing = missingCoverage(audit, selected);
  assert(!missing.length, 'Combined preflight is missing required cases.\n' + missing.join('\n'));
  return selected;
}

function checkExecution(receipt, audit, selected) {
  const passing = new Map(receipt.results.filter(result => result.status === 'passed').map(result => [result.id, result]));
  const packages = new Set();
  const observed = [];
  for (const check of receipt.plan.checks.filter(item => item.required && item.type === 'browser')) {
    const result = passing.get(check.id);
    assert.equal(result?.runtime?.length, 2, 'A passing local browser check needs its verified package and manifest: ' + check.id);
    packages.add(result.runtime.map(item => item.sha256).join(':'));
    for (const item of result.completed.filter(candidate => candidate.status === 'passed')) {
      const listed = selected.find(test => test.check === check.id && caseKey(test) === caseKey(item));
      assert(listed, `The ${check.id} receipt contains an unlisted case.`);
      observed.push(listed);
    }
  }
  assert(packages.size <= 1, 'Combined browser checks used different packages.');
  const missing = missingCoverage(audit, observed);
  assert(!missing.length, 'Combined receipt is missing passed cases.\n' + missing.join('\n'));
}

function listCases(profile, suites) {
  return discover(['--project=' + profile], profile, {
    BW_LIVE: '0', BW_UI_SESSION_PROFILE: '', BW_UI_SUITES: JSON.stringify(suites),
    BW_SCENES: JSON.stringify(SCENES), BW_SCENE_PROFILES: JSON.stringify(PROFILES), BW_UI_WORKERS: '1',
  }).cases.map(test => ({ ...test, file: browser + test.file }));
}

function main(args) {
  const [baseFlag, base, headFlag, revision, ...flags] = args;
  const expansion = flags[0] === '--expansion';
  const [mode, planPath, ...extra] = expansion ? flags.slice(1) : flags;
  assert(baseFlag === '--base' && headFlag === '--head' && !extra.length &&
    (mode === '--run' || mode === '--plan' ? Boolean(planPath) : !planPath && [undefined, '--sealed'].includes(mode)),
  'Use --base <full SHA> --head <full SHA> [--expansion] [--plan <JSON> | --run <JSON> | --sealed].');
  const cwd = path.resolve(__dirname, '../..');
  const audit = inspect(base, revision, { cwd, expansion });
  if (!mode) return console.log(JSON.stringify({ ...audit, requirements: requirements(audit) }, null, 2));
  assert(git(cwd, 'rev-parse', 'HEAD') === revision && !git(cwd, 'status', '--porcelain', '--untracked-files=normal'),
    'Run preflight from a clean checkout of the exact candidate.');
  const previous = mode === '--sealed' ? requireEvidence('combined', revision, base, { cwd }) : undefined;
  const plan = previous?.plan || readJson(planPath);
  const selected = checkPlan(plan, audit, listCases);
  if (mode === '--run') {
    // Never produce an active combined receipt without its deployment-path binding.
    execFileSync(process.execPath,[path.join(__dirname,'release-queue.js'),'evidence',path.resolve(planPath)],
      { cwd, stdio:['ignore','inherit','inherit'] });
  }
  const receipt = mode === '--plan' ? undefined : previous || requireEvidence('combined', revision, base, { cwd });
  if (receipt) checkExecution(receipt, audit, selected);
  console.log(JSON.stringify({ ...audit, selected, ...(receipt ? { receipt: receipt.file, seal: receipt.seal } : {}) }, null, 2));
}

if (require.main === module) main(process.argv.slice(2));
module.exports = { checkExecution, checkPlan, contracts, inspect, listCases, missingCoverage, requirements };
