'use strict';

const assert = require('node:assert/strict');
const Engine = require('../../src/engine');
const Learning = require('../../src/learning');
const World = require('../../src/world');

// Observe actual answers to an authored task once, then replay their grading in seeded fights.
async function referenceGrades() {
  if (!Engine.ready()) Engine.init(await require('sql.js')(), World);
  const task = Learning.next(Learning.fresh(), {circle:2, seed:2, presented:[]});
  const correct = Engine.grade(task, task.sql);
  assert(correct.ok && correct.want.rows.length >= 2 && correct.want.cols.length >= 2, 'Update the multi-row, multi-column reference task');
  const sql = task.sql.trim().replace(/;$/, '');
  const columns = [...correct.want.cols].reverse().map(column => '"' + column.replaceAll('"','""') + '"');
  const answers = {
    correct:sql,
    close:'SELECT ' + columns.join(', ') + ' FROM (' + sql + ')',
    partial:'SELECT * FROM (' + sql + ') LIMIT ' + Math.ceil(correct.want.rows.length*.6),
    wrong:'SELECT NULL'
  };
  const profiles = {};
  for (const [expected, answer] of Object.entries(answers)) {
    const actual = Engine.grade(task, answer);
    assert.equal(actual.grade, expected, 'Actual grade for ' + answer);
    profiles[expected] = {task:task.id, variant:task.variant, sql:answer, grade:actual.grade, quality:actual.quality};
  }
  return profiles;
}
module.exports = {referenceGrades};
