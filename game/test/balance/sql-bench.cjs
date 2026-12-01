'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const Engine = require('../../src/engine');
const Learning = require('../../src/learning');
const AdvancedSQL = require('../../src/advanced_sql');
const QueryFeedback = require('../../src/query_feedback');
const World = require('../../src/world');

// Run the actual submission adapter. Only the editor, rendering, learning log,
// eligibility and final handoff to combat are replaced with local observations.
function submissionHarness() {
  const source = fs.readFileSync(path.join(__dirname, '../../src/game.js'), 'utf8');
  const body = source.match(/^  function runLiveSQL\(\)\s*\{[\s\S]*?^  \}/m);
  assert.ok(body, 'Cannot find runLiveSQL in game.js');
  const env = {
    Engine, QueryFeedback, ready: true, staleDevice: () => false,
    $: () => ({ value: env.input }), drawFightRepair: () => { env.repairs++; },
    recordLearning() {}, trainSql() {},
    Combat: { commitEligibility: () => ({ ok: true }), resolve: () => { env.commits++; } },
  };
  const submit = vm.runInNewContext(body[0] + '\nrunLiveSQL', env);
  return (task, inputs, { target = 'enemy', boosting = false, hint = 0, shown = false } = {}) => {
    env.S = { stats: { q: 0, ok: 0 }, streak: 0 };
    env.F = { task, kc: task.r, live: true, st: 'prompt', round: 0, definition: { target }, hint, shown, boosting };
    env.repairs = 0; env.commits = 0;
    for (const sql of inputs) {
      env.input = sql;
      submit();
    }
    const f = env.F, result = f.res;
    return { grade: result?.grade ?? null, ok: result?.ok ?? false, quality: result?.quality ?? null,
      power: f.queryPower ?? null, submissions: env.S.stats.q, commits: env.commits, repairs: env.repairs,
      hint, shown };
  };
}

const quote = name => '"' + name.replaceAll('"', '""') + '"';

function mutations(task, correct) {
  if (task.kind === 'dml') return {};
  const sql = task.sql.trim().replace(/;$/, '');
  const { rows, cols } = correct.want;
  const answers = {};
  if (rows.length >= 2) {
    const limit = Math.min(rows.length - 1, Math.ceil(rows.length * .6));
    answers.partial = 'SELECT * FROM (' + sql + ') LIMIT ' + limit;
  }
  if (cols.length > 1 && new Set(cols).size === cols.length) {
    answers.close = 'SELECT ' + [...cols].reverse().map(quote).join(', ') + ' FROM (' + sql + ')';
  } else if (task.order?.length && rows.length > 1) {
    const column = task.order[0] + 1;
    const asc = 'SELECT * FROM (' + sql + ') ORDER BY ' + column;
    answers.close = Engine.grade(task, asc).grade === 'close' ? asc : asc + ' DESC';
  }
  return answers;
}

async function sqlBench() {
  if (!Engine.ready()) Engine.init(await require('sql.js/dist/sql-asm.js')(), World);
  const submit = submissionHarness();
  const circles = [], profiles = {};
  for (let circle = 0; circle <= 10; circle++) {
    const observed = {}, presented = [];
    for (let seed = 1; seed <= 24; seed++) {
      const task = circle > 8 ? AdvancedSQL.next(circle, seed, presented)
        : Learning.next(Learning.fresh(), { circle, beginnerCreature: !circle, seed, presented });
      if (!task || presented.includes(task.sql)) continue;
      presented.push(task.sql);
      const correct = Engine.grade(task, task.sql);
      assert.ok(correct.ok, 'Reference failed for ' + (task.id || task.variant));
      const answers = { correct: task.sql, wrong: 'SELECT NULL', ...mutations(task, correct) };
      for (const [name, sql] of Object.entries(answers)) {
        if (observed[name]) continue;
        const grade = Engine.grade(task, sql);
        if (grade.grade !== name) continue;
        observed[name] = { question: task.id || task.variant, reference: task.sql, sql, grade: name,
          quality: grade.quality, reason: grade.why ?? null, kind: task.kind || 'read' };
      }
      function profile(name, inputs, assistance = {}) {
        if (profiles[name]) return;
        const attack = submit(task, inputs, assistance);
        const self = submit(task, inputs, { ...assistance, target: 'self' });
        const boost = submit(task, inputs, { ...assistance, target: 'self', boosting: true });
        assert.equal(attack.commits, 1);
        assert.equal(attack.submissions, inputs.length);
        const { power, ...rest } = attack;
        profiles[name] = { ...rest, attackPower: power, selfPower: self.power, boostPower: boost.power,
          question: task.id || task.variant, circle };
      }
      for (const [name, sql] of Object.entries(answers)) {
        if (observed[name]?.sql === sql) profile(name, [sql]);
      }
      const syntax = 'SELECT FROM';
      assert.ok(Engine.grade(task, syntax).err);
      if (!profiles.repaired) {
        const firstError = submit(task, [syntax]);
        assert.equal(firstError.commits, 0);
        assert.equal(firstError.repairs, 1);
        assert.equal(firstError.submissions, 1);
        profile('repaired', [syntax, task.sql]);
        profile('repairFailed', [syntax, syntax]);
        profile('hint', [task.sql], { hint: 1 });
        profile('shape', [task.sql], { hint: 2 });
        profile('shown', [task.sql], { shown: true });
      }
      if (Object.keys(observed).length === 4) break;
    }
    assert.ok(observed.correct && observed.wrong, 'No correct/wrong benchmark at Circle ' + circle);
    circles.push({ circle, questionsTried: presented.length, observed });
  }
  assert.ok(profiles.partial && profiles.close, 'No real imperfect-answer profiles');
  return { circles, profiles };
}

if (require.main === module) {
  sqlBench().then(result => console.log(JSON.stringify(result, null, 2))).catch(error => {
    console.error(error); process.exitCode = 1;
  });
}
module.exports = { sqlBench };
