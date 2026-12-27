'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Workbench = require('../../src/menu_sql_workbench');

function insert(sql, value, kind = 'character', start = sql.length, end = start) {
  const field = {
    value: sql, selectionStart: start, selectionEnd: end,
    setRangeText(text, from, to) {
      this.value = this.value.slice(0, from) + text + this.value.slice(to);
      this.selectionStart = this.selectionEnd = from + text.length;
    }
  };
  Workbench.editQuery(field, value, kind);
  return field.value;
}

test('question values come only from visible text and are safely quoted', () => {
  const question = 'Show pay times 12 as annual_salary, plus 100. Keep "Harbor Gull" and “O’Brien” on 2025-11-21.';
  const values = Workbench.promptValues(question);
  assert.deepEqual(values.map(item => item.sql), ['12','annual_salary','100',"'Harbor Gull'","'O''Brien'","'2025-11-21'"]);
  for (const item of values) assert.equal(question.slice(item.start,item.end),item.label);
  assert.deepEqual(Workbench.promptValues('Name that result balance. Use -0.75 before June 1, 2025.')
    .map(item => item.sql), ['balance','-0.75',"'2025-06-01'"]);
  assert.deepEqual(Workbench.promptValues('Return names as text, from A to Z. End with a space.'), []);
  assert.deepEqual(Workbench.promptValues('Hold the blank as it meets the stone. Sort as asked.'), []);
  assert.deepEqual(Workbench.promptValues('Name the second result column usable.').map(item => item.sql), ['usable']);
  assert.deepEqual(Workbench.promptValues('Add a shipping option numbered 7 named Standard, with rate 4.')
    .map(item => item.sql), ['7', "'Standard'",'4']);
  assert.deepEqual(Workbench.promptValues('Keep records listed at Denver DC.').map(item => item.sql), ["'Denver DC'"]);
  assert.deepEqual(Workbench.promptValues("animal = 'Harbor Gull' AND watch >= 5.").map(item => item.sql), ["'Harbor Gull'",'5']);
});

test('reuse aliases from draft only, excluding quotes, comments and casts', () => {
  const sql = 'SELECT a AS total, CAST(b AS TEXT) AS "Whole Cost", \'AS fake\' FROM t as x -- as y\nORDER BY total';
  assert.deepEqual(Workbench.aliases(sql), ['total', '"Whole Cost"', 'x']);
  assert.deepEqual(Workbench.aliases('SELECT a AS total, b AS TOTAL, w AS '), ['total']);
});

test('shortcut formatting accounts for both sides of the selection and protects SQL data', () => {
  assert.equal(insert('SELECT a', '-'), 'SELECT a - ');
  assert.equal(insert('SELECT a  b', '-', 'character', 9), 'SELECT a - b');
  assert.equal(insert('SELECT a-b', 'net', 'word', 9,10), 'SELECT a- net ');
  assert.equal(insert('SELECT ⟦columns⟧ FROM t', 'amount', 'word', 7,16), 'SELECT amount FROM t');
  assert.equal(insert('SELECT amount ', ','), 'SELECT amount, ');
  assert.equal(insert('SELECT amount, paid ', 'FROM', 'clause'), 'SELECT amount, paid\nFROM ');
  assert.equal(insert('SELECT t ', '.'), 'SELECT t.');
  assert.equal(insert('SELECT t.', '*'), 'SELECT t.* ');
  assert.equal(insert('SELECT COUNT(', '*'), 'SELECT COUNT(*');
  assert.equal(insert('SELECT COUNT(*', ')'), 'SELECT COUNT(*)');
  assert.equal(insert('SELECT ', '-'), 'SELECT -');
  assert.equal(insert('SELECT -', '0.75', 'word'), 'SELECT -0.75 ');
  assert.equal(insert('SELECT a < ', '='), 'SELECT a <= ');
  assert.equal(insert('SELECT a ', '>=', 'clause'), 'SELECT a >= ');
  assert.equal(insert("SELECT 'abc", '-'), "SELECT 'abc-");
  assert.equal(insert('SELECT 1 -- here', '-'), 'SELECT 1 -- here-');
  assert.equal(insert('SELECT "name', '+'), 'SELECT "name+');
  assert.equal(insert('SELECT 1 /* test', '*'), 'SELECT 1 /* test*');
  assert.equal(insert('SELECT a WHERE a = ', "'O''Brien'", 'word'), "SELECT a WHERE a = 'O''Brien' ");
});
