'use strict';

const {historical, actors, variants, auditDeclarations} = require('./menu-route-crosswalk');

// Route crosswalk recorded from the project plan on 2026-12-15.
// Columns are historical/provisional case, lead and proposed route.
const plan = `
M001 K start.world
M002 K start.world
M003 K start.character
M004 K start.character
M005 K start.delete
M006 K start.delete
M007 K start.delete
M008 K start.delete
M009 G dialogue.story
M010 G dialogue.story
M011 G dialogue.story
M012 G dialogue.story
M013 G dialogue.story
M014 G dialogue.story
M015 G dialogue.story
M016 G dialogue.story
M017 G dialogue.story
M018 G dialogue.story
M019 G dialogue.story
M020 G dialogue.activity
M021 G journal.letter
M022 C world.controls
M023 F journal.active
M024 F journal
M025 I map
M026 I map
M027 I map
M028 I map
M029 I map
M030 I map
M031 I travel.ferry
M032 I map.atlas
M033 I map.cartographer
M034 I map.chart
M035 I map.hunting
M036 E character.skills
M037 E character.skills
M038 E character.skills
M039 E character.skills
M040 E character.skills
M041 E character.techniques
M042 E character.stats
M043 E character.attributes
M044 E character.attributes
M045 E character.techniques
M046 E bag.equipment
M047 E bag.equipment
M048 E bag.equipment
M049 E bag.equipment
M050 E bag.items
M051 E bag.items
M052 E bag.finds
M053 E bag.finds
M054 E bag.finds
M055 E bag.items
M056 E bag.items
M057 E bag.items
M058 E bag.guides
M059 E bag.items
M060 E bag.items
M061 F ledger.progress
M062 F ledger.lessons
M063 F ledger.sandbox
M064 F ledger.sandbox
M065 F ledger.sandbox
M066 F ledger.sandbox.tables
M067 F ledger.sandbox.tables
M068 F ledger.sandbox.tables
M069 F ledger.exams
M070 F ledger.help
M071 F ledger.lessons
M072 F ledger.lessons
M073 F ledger.lessons
M074 F ledger.lessons
M075 F ledger.lessons
M076 F ledger.lessons.reader
M077 F ledger.lessons.practice
M078 F ledger.lessons.reader
M079 F ledger.lessons.drill
M080 F ledger.lessons.drill
M081 J dojo.controls
M082 J dojo.training
M083 J dojo.training
M084 J dojo.training
M085 J dojo.advancement
M086 J dojo.practice
M087 J dojo.practice
M088 J dojo.practice
M089 J dojo.practice
M090 J dojo.tournament
M091 J dojo.tournament
M092 J combat
M093 J combat
M094 J combat.help
M095 J combat.help
M096 J combat.answer
M097 J combat.details
M098 J combat.details
M099 J combat.details
M100 J loot
M101 J loot
M102 J loot
M103 J loot
M104 J dungeon
M105 J dungeon
M106 J dungeon
M107 D shop.equipment
M108 D shop.equipment
M109 D shop.equipment
M110 D shop.equipment
M111 D services.bank
M112 G shop.healer
M113 G services.town
M114 D shop.travel
M115 D shop.travel
M116 G town.harbor
M117 F ledger.lessons.drillList
M118 G town.rivals
M119 G town.rivals
M120 G town.rivals
M121 G dialogue.resident
M122 G dialogue.resident
M123 G dialogue.resident
M124 D shop.resident
M125 G dialogue.town
M126 G dialogue.town
M127 H profession.workbench
M128 H profession.workbench
M129 H profession.workbench
M130 H profession.workbench
M131 H profession.orders
M132 H profession.scrolls
M133 J boats.seller
M134 J boats.seller
M135 J boats.cargo
M136 J boats.cargo
M137 J fishing.practice
M138 J fishing.kit
M139 J fishing.kit
M140 J fishing.records
M141 J fishing.counter
M142 J fishing.water
M143 J fishing.cast
M144 J fishing.cast
M145 J fishing.cast
M146 J fishing.result
M147 H market
M148 H market
M149 H field.lesson
M150 H field.shop
M151 H field.shop
M152 H field.teaching
M153 H field.guide
M154 H field.guide
M155 H field.guide
M156 H field.guide
M157 H field.guide
M158 H field.guide
M159 H field.guide
M160 H field.guide
M161 H field.reports
M162 H farm
M163 H farm.plot
M164 H farm.plot
M165 H farm.plot
M166 H farm.workers
M167 H farm.storage
M168 H farm.stable
M169 H farm.cargo
M170 H farm.animal
M171 H farm.animal
M172 H market.services.stand
M173 H field.taming
M174 H field.taming
M175 I estate.architect
M176 I estate.architect
M177 I estate.placement
M178 I estate.manage
M179 I estate.storage
M180 I estate.manage
M181 I estate.shop
M182 I estate.furnish
M183 I estate.furnish
M184 I estate.placement
M185 I estate.recovery
M186 J games
M187 J games.poker.rules
M188 J games.poker
M189 J games.poker.history
M190 J games.tournament
M191 J games.wheel.analysis
M192 J games.wheel
M193 J games.blackjack
M194 J games.blackjack
M195 J games.blackjack
M196 F ledger.exams.areas
M197 F ledger.exams
M198 F ledger.exams.feedback
M199 K settings
M200 K settings
M201 K settings.saves
M202 K settings.saves
M203 K settings.saves
M204 K settings.saves
M205 K settings.saves
M206 K dev.practice
M207 K dev.practice
P01 F ledger.progress
P02 E bag.kits
P03 J loot
P04 J dojo.tournament
P05 J dungeon
P06 D market
P07 H market.services.stand
`;
// Planned IDs and fixture names are independent of the runtime registry.
// An integration supplies observed fixture records and explicitly opts
// migrated cases into enforcement. The baseline has no migrated cases.
function plannedCases() {
  return plan.trim().split(/\r?\n/).map(line => {
    const [id, owner, route] = line.split(' ');
    return {id, owner, route};
  });
}

// The plan retains historical route names. Only use the exact aliases that
// the reference providers declare. Workspace-only states await their bridge.
const sectionRoutes = new Map([
  ['bag.equipment', {pageId: 'bag.items', section: 'equipment'}],
  ...['progress', 'lessons', 'sandbox', 'exams'].map(section =>
    ['ledger.' + section, {pageId: 'ledger.progress', section}]),
]);
const destination = route => sectionRoutes.get(route) ?? {pageId: route};
const sameEntry = (entry, expected) =>
  entry?.pageId === expected.pageId &&
  (expected.section === undefined || (entry.section ?? null) === expected.section);

function sceneFailure(expected, {entry, caller, back, scene, close, gesture, outcome}, key) {
  if (entry !== null || caller !== null || back !== null || close !== null ||
      typeof scene !== 'string' || !scene || gesture !== expected.gesture || outcome !== expected.outcome) {
    return key + ': expected scene gesture ' + expected.gesture + ' without a menu';
  }
}

function observedProtectedExit(proof, instanceId) {
  const {before, after, savedDungeonUnchanged} = proof ?? {};
  return savedDungeonUnchanged === true && Number.isSafeInteger(instanceId) &&
    before?.instanceId === instanceId && after?.instanceId === instanceId &&
    Number.isSafeInteger(before.floor) && before.floor >= 0 && before.floor === after.floor &&
    Array.isArray(before.tile) && Array.isArray(after.tile) && before.tile.length === 2 && after.tile.length === 2 &&
    before.tile.every((coordinate, axis) => Number.isSafeInteger(coordinate) && coordinate === after.tile[axis]);
}

function auditSceneObservation(observation) {
  const {id, variant = 'default'} = observation;
  const key = variant === 'default' ? id : id + '.' + variant;
  const spec = historical[id];
  const expected = spec && variants(spec).find(([name]) => name === variant)?.[1];
  if (expected?.kind !== 'scene') return [key + ': no declared scene gesture'];
  return [sceneFailure(expected, observation, key)].filter(Boolean);
}
function audit(registry, cases, requiredIds, observations) {
  const failures = [];
  const pages = new Map();
  for (const definition of registry.list()) {
    if (pages.has(definition.id)) failures.push('Duplicate page: ' + definition.id);
    pages.set(definition.id, definition);
  }
  function registered(entry) {
    const definition = pages.get(entry?.pageId);
    return Boolean(definition && (entry.section === undefined ||
      definition.sections.some(section => section.id === entry.section)));
  }

  const required = new Set(requiredIds);
  if (required.size !== requiredIds.length) failures.push('Duplicate required case ID');
  const seen = new Set();
  const contexts = new Set();
  const reviewed = {};
  for (const observation of observations) {
    const {id, entry, caller, back, scene, close, state, actions = []} = observation;
    const testcase = cases.get(id);
    if (!testcase) {
      failures.push('Unknown case: ' + id);
      continue;
    }
    const variant = observation.variant ?? 'default';
    const expected = variants(testcase.spec).find(([name]) => name === variant)?.[1];
    const key = variant === 'default' ? id : id + '.' + variant;
    if (!expected) {
      failures.push(key + ': unknown variant');
      continue;
    }
    const context = JSON.stringify([key, caller?.pageId, caller?.section, scene]);
    if (contexts.has(context)) failures.push('Duplicate observation: ' + key);
    contexts.add(context);
    seen.add(key);
    if (testcase.spec.source) reviewed[id] = testcase.spec;
    if (expected.kind === 'gap') {
      failures.push(key + ': ' + expected.reason);
      continue;
    }
    if (expected.kind === 'scene') {
      const failure = sceneFailure(expected, observation, key);
      if (failure) failures.push(failure);
      continue;
    }

    if (!sameEntry(entry, expected)) failures.push(key + ': expected route ' + testcase.route);
    if (expected.exitProtection && !observedProtectedExit(observation.exitProtection, entry?.instanceId)) {
      failures.push(key + ': outward input must leave the invoking dungeon unchanged under the modal');
    }
    if (!registered(entry)) failures.push(key + ': missing registered entry ' + entry?.pageId);
    for (const [param, value] of Object.entries(expected.params ?? {})) {
      if (entry?.params?.[param] !== value) failures.push(key + ': expected ' + param + ' ' + value);
    }
    if (expected.state && state !== expected.state) failures.push(key + ': expected state ' + expected.state);
    if (expected.fixture && state !== expected.fixture) failures.push(key + ': expected fixture ' + expected.fixture);
    for (const step of expected.commands ?? []) {
      if (!actions.some(action => action.pageId === step.pageId &&
        action.actionId === step.actionId && action.command === step.command &&
        (step.targetId === undefined || action.targetId === step.targetId) &&
        (step.enabled === undefined || action.enabled === step.enabled))) {
        failures.push(key + ': missing observed command ' + step.pageId + '/' + step.command);
      }
    }
    if (expected.callerPageId && caller?.pageId !== expected.callerPageId) {
      failures.push(key + ': expected caller ' + expected.callerPageId);
    }
    if (caller === null) {
      if (entry?.callerInstanceId != null || back !== null) failures.push(key + ': root must have no Back');
    } else if (!registered(caller) || !Number.isSafeInteger(caller.instanceId) ||
      entry?.callerInstanceId !== caller.instanceId || back?.instanceId !== caller.instanceId ||
      !sameEntry(back, caller) || back.section !== caller.section) {
      failures.push(key + ': Back must reach the registered caller instance and section');
    }
    if (typeof scene !== 'string' || !scene || close !== scene) {
      failures.push(key + ': Close must reach the invoking scene');
    }
  }

  for (const id of required) {
    const testcase = cases.get(id);
    if (!testcase) {
      failures.push('Unknown required case: ' + id);
      continue;
    }
    if (testcase.spec.source) reviewed[id] = testcase.spec;
    for (const [variant, expected] of variants(testcase.spec)) {
      const key = variant === 'default' ? id : id + '.' + variant;
      if (!testcase.spec.source && expected.kind === 'page' && !registered(expected)) {
        failures.push(key + ': missing registered route ' + testcase.route);
      }
      if (!seen.has(key)) failures.push('Missing required observation: ' + key);
    }
  }
  return [...new Set([...failures, ...auditDeclarations(registry, reviewed)])];
}

function auditCoverage(registry, requiredIds, observations) {
  const cases = new Map(plannedCases().map(({id, route}) => [
    id, {route, spec: historical[id] ?? {kind: 'page', ...destination(route)}},
  ]));
  return audit(registry, cases, requiredIds, observations);
}

function auditActorCoverage(registry, requiredKeys, observations) {
  const cases = new Map(Object.entries(actors).map(([key, spec]) => [key, {route: key, spec}]));
  return audit(registry, cases, requiredKeys, observations);
}

module.exports = {plannedCases, auditCoverage, auditActorCoverage, auditSceneObservation, observedProtectedExit};
