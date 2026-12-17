'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {PROFILES} = require('./scope-policy');
const {plannedCases, observedProtectedExit} = require('./menu-route-coverage');
const {sizes, plannedVariants} = require('./menu-gallery-plan');
const {indexSuiteObservations, readSuiteObservations} = require('./menu-suite-evidence');

const keyOf = ({id, variant, profile, width, height}) => JSON.stringify([id, variant, profile, width, height]);

function register(revision, observations) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('Use a full packaged revision');
  const plan = plannedVariants();
  const specs = new Map(plan.map(row => [JSON.stringify([row.id, row.variant]), row.expected]));
  const rows = plan.flatMap(({expected, ...state}) => PROFILES.flatMap(profile =>
    sizes.map(([width, height]) => ({
      ...state, profile, width, height, revision,
      declaredRoute: expected.pageId ?? null, observedRoute: null,
      reviewer: null, capture: null, geometry: 'unresolved', reachability: 'unresolved',
      ...(expected.kind === 'scene' && expected.geometry !== 'required'
        ? {geometry: 'not-applicable', exclusion: expected.gesture + ' is a scene gesture'} : {}),
    }))));
  const wanted = new Map(rows.map(row => [keyOf(row), row]));
  const seen = new Set();
  for (const evidence of observations) {
    const key = keyOf(evidence);
    const row = wanted.get(key);
    const expected = row && specs.get(JSON.stringify([row.id, row.variant]));
    if (expected?.kind === 'scene') {
      const scene = evidence.sceneObservation;
      const {inspection} = evidence;
      const panel = expected.nativePanel;
      const measured = inspection && panel && evidence.capture &&
        inspection.id === panel.id && inspection.phase === panel.phase &&
        inspection.viewport?.width === row.width && inspection.viewport?.height === row.height &&
        inspection.panel?.width > 0 && inspection.panel?.height > 0 &&
        Array.isArray(inspection.controls) && (!panel.interactive || inspection.controls.length > 0) &&
        Array.isArray(inspection.findings);
      if (seen.has(key) || evidence.revision !== revision || !evidence.fixture || !evidence.reviewer ||
          (evidence.capture && expected.geometry !== 'required') || (inspection && !measured) || evidence.observation ||
          !scene?.noVisibleRegisteredPage ||
          scene.gesture !== expected.gesture || scene.outcome !== expected.outcome) {
        throw Error('Invalid or duplicate gallery scene observation ' + key);
      }
      seen.add(key);
      Object.assign(row, {fixture: evidence.fixture, reviewer: evidence.reviewer, reachability: 'observed',
        observedGesture: scene.gesture, observedOutcome: scene.outcome, capture: evidence.capture ?? null,
        ...(measured ? {inspection, measuredBy: evidence.measuredBy,
          geometry: inspection.findings.length ? 'findings' : 'observed', disposition: 'awaiting visual review'} :
          {disposition: expected.geometry === 'required' ? 'native panel geometry unresolved' : 'scene gesture observed'}),
      });
      continue;
    }
    const observation = evidence.observation;
    const startup = row?.owner === 'K' && ['back', 'guarded', 'terminal-entry'].includes(observation?.startupResult);
    const missingExitProtection = expected?.exitProtection &&
      !observedProtectedExit(observation?.exitProtection, observation?.entry?.instanceId);
    if (!row || seen.has(key) || evidence.revision !== revision ||
        !evidence.fixture || !evidence.reviewer || !evidence.capture ||
        !evidence.inspection?.controls?.length || !evidence.observation?.entry ||
        evidence.inspection.pageId !== row.declaredRoute ||
        evidence.observation.entry.pageId !== row.declaredRoute ||
        (expected.section !== undefined && (observation.entry.section ?? null) !== expected.section) ||
        ((expected.state ?? expected.fixture) && observation.state !== (expected.state ?? expected.fixture)) ||
        (expected.workspaceEvidence && evidence.inspection.workspaceEvidence !== expected.workspaceEvidence) || missingExitProtection ||
        evidence.inspection.viewport?.width !== row.width ||
        evidence.inspection.viewport?.height !== row.height ||
        !(startup || evidence.observation.restoredScene === true ||
          evidence.observation.scene && evidence.observation.scene === evidence.observation.close) ||
        row.exclusion) throw Error('Invalid or duplicate gallery observation ' + key);
    seen.add(key);
    Object.assign(row, {
      fixture: evidence.fixture, capture: evidence.capture, reviewer: evidence.reviewer,
      observedRoute: evidence.observation.entry.pageId,
      inspection: {...evidence.inspection, controls: evidence.inspection.controls.map(({targetId, label, ...control}) => control)},
      measuredBy: evidence.measuredBy, observedState: {pageId: evidence.observation.entry.pageId,
        section: evidence.observation.entry.section ?? null},
      geometry: evidence.inspection.findings.length ? 'findings' : 'observed',
      reachability: 'observed', occupiedArt: evidence.occupiedArt ?? null,
      ...(startup ? {exitEvidence: observation.startupResult} : {}),
      ...(expected.exitProtection ? {exitEvidence: 'outward input blocked under the modal'} : {}),
      disposition: evidence.occupiedArt?.some(item => !item.rendered) ? 'art failure' : 'awaiting visual review',
    });
  }
  const byOwner = {};
  for (const row of rows) {
    const counts = byOwner[row.owner] ??= {total: 0, unresolved: 0, geometryUnresolved: 0, findings: 0, geometryExclusions: 0};
    counts.total++;
    if (row.reachability === 'unresolved') counts.unresolved++;
    if (row.geometry === 'unresolved') counts.geometryUnresolved++;
    if (row.geometry === 'findings') counts.findings++;
    if (row.exclusion) counts.geometryExclusions++;
  }
  return {revision, reviewers: 'Automated observations; visual approval is separate',
    limit: 'Emulated viewports and inputs. Native hardware has not been exercised.',
    plannedStates: plannedCases().length, combinations: rows.length, observed: seen.size, byOwner, rows};
}

if (require.main === module && process.argv[2] === '--plan') {
  process.stdout.write(JSON.stringify(plannedVariants(), null, 2) + '\n');
} else if (require.main === module) {
  const [revision, ...directories] = process.argv.slice(2);
  if (!directories.length) throw Error('Usage: node test/menu-gallery-register.js <revision> <output directory> [...]');
  const roots = [...new Set(directories.map(directory => path.resolve(directory)))];
  const observations = roots.flatMap(root => fs.readdirSync(root, {recursive: true})
    .filter(file => path.basename(file) === 'menu-gallery-observation.json')
    .map(file => {
      const record = fs.readFileSync(path.join(root, file), 'utf8');
      const evidence = JSON.parse(record);
      if ((!evidence.sceneObservation || evidence.capture) && (typeof evidence.capture !== 'string' ||
          !path.isAbsolute(evidence.capture) || !fs.statSync(evidence.capture).isFile()))
        throw Error('Missing capture for ' + file);
      return evidence;
    }));
  const report = register(revision, observations);
  report.suiteEvidence = indexSuiteObservations(revision, roots.flatMap(readSuiteObservations));
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}

module.exports = {sizes, register};
