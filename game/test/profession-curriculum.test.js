const assert = require('node:assert/strict');
const {before, test} = require('node:test');
const initSQL = require('sql.js/dist/sql-wasm-inline.js');
const Curriculum = require('../src/profession_curriculum.js');
const Learning = require('../src/learning.js');
const coverage = require('./fixtures/profession-curriculum/coverage.json');

let SQL;
before(async () => { SQL = await initSQL(); });

const catalog = Curriculum.catalog();
const circles = coverage.circles.flat();
const circleFor = id => coverage.circles.findIndex(concepts => concepts.includes(id)) + 1;
const independent = catalog.variants.filter(variant => variant.presentation === 'ordinary');
const build = (conceptId, options = {}) => Curriculum.buildTask({
  conceptId, profession: 'farming', variantId: 'dispatch', seed: 'dispatch-2', ...options
});
const correct = (task, answer = task.sql) => {
  const result = Curriculum.grade(task, answer, SQL);
  assert.equal(result.ok, true, task.id + ' | ' + (result.err || result.msg || result.why || ''));
  assert.equal(result.resultMatch, true, task.id);
  return result;
};

test('catalog covers the original concept dictionary and every roster skill', () => {
  assert.deepEqual(catalog.concepts.map(concept => concept.id), circles);
  assert.deepEqual(circles, Learning.CONCEPTS.map(concept => concept.id));
  assert.deepEqual(Object.fromEntries(catalog.professions.map(p => [p.id, p.skills])), coverage.professionSkills);
  assert.equal(new Set(catalog.professions.flatMap(p => p.datasets.map(data => data.key))).size, 26);
  assert.equal(catalog.variants.filter(variant => variant.presentation === 'guided').length, 1);
  assert.equal(catalog.variants.filter(variant => variant.presentation === 'practical').length, 1);
  assert.ok(independent.length >= 3);
  assert.ok(new Set(independent.map(variant => variant.datasetSlot)).size >= 2);
});

for (const profession of catalog.professions) {
  test(profession.label + ' supports all eight Circles through examples, practical quests and independent work', () => {
    assert.ok(profession.access.repeatable);
    assert.equal(profession.access.region, 1);
    assert.equal(profession.access.fallbackHostKind, 'farmnursery');
    assert.equal(profession.access.campaignClear, false);
    assert.equal(profession.access.ownership, false);
    for (const conceptId of circles) {
      const tasks = catalog.variants.map(variant => Curriculum.buildTask({
        conceptId, profession: profession.id, presentation: variant.presentation, variantId: variant.id,
        datasetKey: profession.datasets[variant.datasetSlot].key, seed: 6029
      }));
      assert.equal(new Set(tasks.map(task => task.presentationId)).size, tasks.length);
      assert.equal(new Set(tasks.map(task => Learning.annotate(task).fingerprint)).size, tasks.length);
      const [example, practical, ...ordinary] = tasks;
      assert.equal(example.lesson.code, example.sql);
      assert.ok(example.lesson.body.length);
      assert.ok(example.lesson.example.length);
      assert.equal(practical.activity, 'practical-quest');
      assert.ok(practical.ask.includes(profession.fieldWork));
      assert.notEqual(example.datasetKey, practical.datasetKey);
      assert.ok(new Set(ordinary.map(task => task.datasetKey)).size >= 2);
      for (const task of tasks) {
        assert.equal(task.circle, circleFor(conceptId), task.id);
        assert.deepEqual(task.targetConceptIds, [conceptId], task.id);
        assert.equal(task.binding, profession.id, task.id);
        assert.equal(!!task.requiredMethod, task.role !== 'ordinary', task.id);
        assert.ok(task.ask.includes(task.objective.text), task.id);
        assert.ok(task.ret && task.tables.length > 1 && task.expectedResult.sql, task.id);
        assert.deepEqual(Curriculum.preview(task, task.tables[0], SQL).cols, task.columns[task.tables[0]]);
        const reference = correct(task);
        assert.deepEqual(reference.demonstratedConceptIds, [conceptId], task.id);
        assert.ok(reference.want.rows.length, task.id);
        const alternative = Curriculum.grade(task, task._alternative, SQL);
        assert.equal(alternative.resultMatch, true, task.id + ' alternative | ' + (alternative.err || alternative.msg || ''));
        assert.equal(alternative.ok, task.role === 'ordinary' || alternative.methodEvidence.demonstrated, task.id);
        const erroneous = Curriculum.grade(task, 'SELECT NULL', SQL);
        assert.equal(erroneous.resultMatch, false, task.id);
        assert.deepEqual(erroneous.demonstratedConceptIds, [], task.id);
      }
    }
  });
}

test('farm SQL earns independent evidence on its own terms and uses a replayable identity', () => {
  const {request, actor, sqlResult, rpgOutcomes} = coverage.independentFarmReceipt;
  const task = Curriculum.buildTask(request);
  assert.equal(task.activity, 'harvest');
  assert.equal(task.role, 'ordinary');
  assert.equal(task.datasetKey, 'harvest_receipts');
  assert.equal(task.access.route, 'host');
  assert.deepEqual(Curriculum.buildTask(request), task);
  for (const rpgOutcome of rpgOutcomes) {
    const reopened = JSON.parse(JSON.stringify(task));
    const response = correct(reopened);
    const result = {resultMatch: response.resultMatch, demonstratedConceptIds: response.demonstratedConceptIds};
    assert.deepEqual({actor, result, rpgOutcome}, {actor, result: sqlResult, rpgOutcome});
  }
  assert.notEqual(Curriculum.buildTask({...request, seed: 'crop-receipt-3'}).presentationId, task.presentationId);
});

test('same-profession independent jobs can provide three first attempts with two data keys and two variants', () => {
  const state = Learning.fresh();
  const a = build('filter', {variantId: 'dispatch'});
  const b = build('filter', {variantId: 'audit'});
  const c = build('filter', {variantId: 'reconcile'});
  for (const task of [a, b, c]) {
    const result = correct(task);
    assert.deepEqual(result.demonstratedConceptIds, ['filter']);
    Learning.record(state, task, {ok: true, first: true, assisted: false, sql: task.sql});
  }
  assert.equal(Learning.ready(state, 'filter'), true);
  assert.equal(new Set(state.evidence.filter.attempts.map(entry => entry.data)).size, 2);
  assert.equal(new Set(state.evidence.filter.attempts.map(entry => entry.variant)).size, 3);
});
test('equivalent business results give focus evidence only when the method changes the answer', () => {
  const ordinary = build('outer');
  const practical = build('outer', {presentation: 'practical', variantId: 'work-order'});
  const rowsOnly = correct(ordinary, ordinary._alternative);
  assert.deepEqual(rowsOnly.demonstratedConceptIds, []);
  const guided = Curriculum.grade(practical, practical._alternative, SQL);
  assert.equal(guided.resultMatch, true);
  assert.equal(guided.why, 'must');
  assert.equal(guided.methodMatch, false);

  const unused = build('cte');
  const unusedSql = 'WITH ignored AS (SELECT * FROM produce_batches) ' + unused._alternative;
  const hiddenKeyword = '/* WITH related AS (SELECT * FROM produce_batches) */ ' + unused._alternative;
  const unrelated = build('case');
  const padded = unrelated._alternative + " WHERE (SELECT CASE WHEN 'CASE' = 'CASE' THEN 1 ELSE 0 END) >= 0";
  for (const [task, sql] of [[unused, unusedSql], [unused, hiddenKeyword], [unrelated, padded]]) {
    const answer = correct(task, sql);
    assert.deepEqual(answer.demonstratedConceptIds, []);
  }

  const correlated = build('correlated');
  const ornament = 'SELECT o.id, o.packed_units FROM produce_batches o ' +
    'JOIN (SELECT p.warehouse, AVG(p.packed_units) AS mean FROM produce_batches p GROUP BY p.warehouse) averages ON averages.warehouse = o.warehouse ' +
    'WHERE o.packed_units > averages.mean AND (1 OR EXISTS (SELECT 1 FROM produce_batches unused WHERE unused.id = o.id))';
  assert.deepEqual(correct(correlated, ornament).demonstratedConceptIds, []);
  const aliases = build('relation-alias');
  assert.deepEqual(correct(aliases, aliases._alternative).demonstratedConceptIds, []);
  const namedFrame = build('frame');
  const answer = namedFrame.sql.replace(
    'OVER (PARTITION BY warehouse ORDER BY opened_on, id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)',
    'OVER trailing'
  ) + ' WINDOW trailing AS (PARTITION BY warehouse ORDER BY opened_on, id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)';
  assert.deepEqual(correct(namedFrame, answer).demonstratedConceptIds, ['frame']);
  const resultName = build('alias');
  assert.equal(Curriculum.grade(resultName, resultName.sql.replace('AS usable', 'AS other'), SQL).why, 'columns');
});

test('wrong tie policy, missing boundaries, Cartesian results, and memorized rows fail', () => {
  const failures = [
    ['arithmetic', task => task.sql.replace(' - ', ' + ')],
    ['distinct', task => task.sql.replace('DISTINCT ', '')],
    ['filter', task => task.sql.replace('>=', '>')],
    ['boolean', task => task.sql.replace('AND (', 'AND ').replace(/\)$/, '')],
    ['in', task => task.sql.replace(", 'salvage'", '')],
    ['like', task => task.sql.replace("LIKE '", "LIKE '%")],
    ['null', () => "SELECT id FROM produce_batches WHERE COALESCE(inspector, '') = ''"],
    ['agg', task => task.sql.replace('COUNT(inspected_on)', 'COUNT(*)')],
    ['group', task => task.sql.replace(/ GROUP BY .+/, '')],
    ['outer', task => task.sql.replace('LEFT JOIN', 'INNER JOIN')],
    ['self', task => task.sql.replace('parent.id = child.parent_id', 'parent.id = child.id')],
    ['relation-alias', task => task.sql.replace('d.pattern_id = o.id', 'd.id = o.id')],
    ['case', task => task.sql.replace("'urgent'", "'next'")],
    ['coalesce', task => task.sql.replace('COALESCE(inspector,', "COALESCE(NULLIF(inspector, ''),")],
    ['text', task => task.sql.replace('TRIM(raw_code)', 'raw_code')],
    ['rounding', task => task.sql.replace('7.0', '7')],
    ['safe-math', task => task.sql.replace('1.0 * ', '')],
    ['date', task => task.sql.replaceAll('JULIANDAY', 'DATE')],
    ['sub', task => task.sql.replace('AVG', 'MIN')],
    ['exists', task => task.sql.replace('confirmed >= 3', 'confirmed >= 999')],
    ['correlated', task => task.sql.replace(' WHERE n.warehouse = o.warehouse', '')],
    ['derived', task => task.sql.replace('AVG(total)', 'MAX(total)')],
    ['cte', task => task.sql.replace('packed_units - rejected_units', 'packed_units + rejected_units')],
    ['window', task => task.sql.replace('ORDER BY opened_on, id ROWS UNBOUNDED PRECEDING', 'ORDER BY opened_on')],
    ['partition', task => task.sql.replace('PARTITION BY warehouse ', '')],
    ['lag', task => task.sql.replace('LAG(packed_units)', 'LAG(packed_units, 2)')],
    ['union', task => task.sql.replace(' UNION ', ' UNION ALL ')],
    ['sort', task => task.sql.replace('id ASC', 'id DESC')],
    ['limit', task => task.sql.replace('id ASC', 'id DESC')],
    ['between', task => task._alternative.replace('>=', '>')],
    ['having', task => task.sql.replace('>=', '>')],
    ['join', task => task.sql.replace('d.pattern_id = o.id', '1')],
    ['rank', task => task.sql.replace('RANK()', 'ROW_NUMBER()')],
    ['frame', task => task.sql.replace('ROWS BETWEEN 1 PRECEDING AND CURRENT ROW', '')],
    ['select', task => task.sql.replace('product, warehouse', 'warehouse, product')]
  ];
  for (const [concept, wrong] of failures) {
    const task = build(concept);
    const result = Curriculum.grade(task, wrong(task), SQL);
    assert.equal(result.resultMatch, false, concept);
  }
  const task = build('null');
  const target = Curriculum.target(task, SQL);
  const memorized = 'SELECT id FROM produce_batches WHERE id IN (' + target.rows.map(row => row[0]).join(', ') + ')';
  const result = Curriculum.grade(task, memorized, SQL);
  assert.equal(result.resultMatch, false);
  assert.equal(result.why, 'fixture');
});

test('write, schema and transaction postconditions protect the ledger and verify real changes', () => {
  const failures = [
    ['insert', task => task.sql.replace('INSERT INTO', 'UPDATE')],
    ['update', task => task.sql + " UPDATE produce_batches SET grade = 'damaged';"],
    ['delete', task => task.sql.replace(" < '2026", " <= '2026")],
    ['create', task => task.sql.replace('NOT NULL', '')],
    ['constraints', task => task.sql.replace('UNIQUE', '')],
    ['view', task => task.sql.replace('CREATE VIEW', 'CREATE TABLE')],
    ['index', task => task.sql.replace('opened_on DESC', 'opened_on ASC')],
    ['transaction', task => task.sql.slice(0, task.sql.indexOf('COMMIT;') + 'COMMIT;'.length)],
    ['transaction', task => task.sql.replace(/BEGIN;[\s\S]+ROLLBACK;/, 'ROLLBACK;')]
  ];
  for (const [concept, wrong] of failures) {
    const task = build(concept);
    const before = Curriculum.preview(task, task.tables[0], SQL);
    assert.equal(Curriculum.grade(task, wrong(task), SQL).resultMatch, false, concept);
    assert.deepEqual(Curriculum.preview(task, task.tables[0], SQL), before);
    assert.deepEqual(correct(task).demonstratedConceptIds, [concept]);
    assert.deepEqual(Curriculum.preview(task, task.tables[0], SQL), before);
  }
  const tx = build('transaction');
  const extraRollbackChange = tx.sql.replace('ROLLBACK;', 'UPDATE seed_stores SET confirmed = 0; ROLLBACK;');
  assert.equal(Curriculum.grade(tx, extraRollbackChange, SQL).resultMatch, false);

  const update = build('update');
  const table = update.tables[0], predicate = update.sql.match(/ WHERE (.+);/)[1];
  const projection = update.columns[table].map(column => column === 'inspector' ?
    "CASE WHEN " + predicate + " THEN 'Rowan' ELSE inspector END" : column);
  const equivalent = 'REPLACE INTO ' + table + ' SELECT ' + projection.join(', ') + ' FROM ' + table +
    "; UPDATE " + table + " SET inspector = 'Rowan' WHERE 0;";
  assert.deepEqual(correct(update, equivalent).demonstratedConceptIds, []);

  const readOnly = build('select');
  assert.equal(Curriculum.grade(readOnly, readOnly.sql + '; DELETE FROM produce_batches;', SQL).resultMatch, false);
  assert.equal(Curriculum.grade(update, 'PRAGMA foreign_keys=OFF; ' + update.sql, SQL).resultMatch, false);
});

test('the rogue work orders address each skill without requiring theft or infiltration', () => {
  const asks = new Set();
  for (const activity of coverage.professionSkills.rogue) {
    const task = build('outer', {profession: 'rogue', activity});
    assert.equal(task.activity, activity);
    assert.equal(task.access.region, 1);
    assert.equal(task.access.ownership, false);
    asks.add(task.ask);
  }
  assert.equal(asks.size, coverage.professionSkills.rogue.length);
});

test('rejects unknown or inconsistent requests', () => {
  assert.equal(build('next-circle'), null);
  assert.equal(build('sort', {profession: 'unknown'}), null);
  assert.equal(build('sort', {activity: 'passively-timed'}), null);
  assert.equal(build('sort', {datasetKey: 'harvest_receipts'}), null);
  assert.equal(build('sort', {presentation: 'guided'}), null);
});
