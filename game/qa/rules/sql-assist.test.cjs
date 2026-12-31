'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Assist = require('../../src/learning/sql_assist');

const reference = 'SELECT name, city FROM customers WHERE balance > 100 ORDER BY city';
const start = sql => Assist.update(Assist.create('prompt'), {sql, start:2, end:5, scrollTop:7, direction:'backward'});
const apply = (state, answer=reference) => Assist.reveal(state, answer, Assist.preview(state, answer));
const text = state => Assist.draft(state).sql;

test('Assist adds missing clauses without replacing entered columns, comments or aliases', () => {
  const source = '-- WHERE 2\nselect C.Name /* city later */ from customers AS C; -- saved';
  const original = start(source);
  const one = apply(original);
  assert.match(text(one), /^-- WHERE 2\nselect C.Name, ⟦columns⟧ \/\* city later \*\/ from customers AS C WHERE ⟦condition⟧ ORDER BY city; -- saved$/);
  assert.deepEqual(Assist.draft(Assist.toggle(one)), Assist.draft(original));
  const second = apply(one);
  assert.equal(text(second),text(one).replace('⟦columns⟧','city'));
  assert.deepEqual(second.original, original.original);
  assert.equal(Assist.blocked(second),true);
  assert.equal(text(Assist.restore(second,'prompt')),text(second));
  assert.equal(text(Assist.restore(second,'other prompt')),'');
});

test('Assist keeps edits between hints, completes partial filters, and preserves an alternative already typed', () => {
  const one = apply(start('SELECT name, city FROM cus WHERE balance >'));
  assert.equal(text(one),'SELECT name, city FROM customers WHERE balance > ⟦condition⟧ ORDER BY city');
  const edited = Assist.update(one,{sql:text(one).replace('⟦condition⟧','120 - 20')});
  assert.equal(text(apply(edited)),text(edited));
  const alternate = 'select name AS guest, city FROM customers WHERE 100 < balance ORDER BY city ASC;';
  assert.equal(text(apply(start(alternate))),alternate);
  const swapped = Assist.update(Assist.toggle(one), {sql:'select name, city from customers where balance > 104'});
  assert.match(text(apply(swapped)),/^select name, city from customers where balance > /);
});

test('Assist does not separate a table from its qualifier or confuse embedded keywords with clauses', () => {
  const answer = 'SELECT p.name, p.city FROM customers AS p WHERE p.city = \'FROM\' ORDER BY p.name';
  const one = apply(start('select c.name, c.city FROM customers c -- keep me'),answer);
  assert.equal(text(one),'select c.name, c.city FROM customers c WHERE ⟦condition⟧ ORDER BY c.name -- keep me');
  const other = "select coalesce(name, 'WHERE') as customer, city FROM customers /* ORDER BY */";
  assert.ok(text(apply(start(other))).includes("coalesce(name, 'WHERE') as customer, city"));
  const missing = apply(start('SELECT name, city WHERE balance > 100;'));
  assert.equal(text(missing),'SELECT name, city FROM customers WHERE balance > 100 ORDER BY city;');
});

test('Only the missing or incorrect name changes, even with quoted names and a qualified list', () => {
  const answer = 'SELECT p.name, p.street, p.city FROM customers AS p WHERE p.balance > 100 ORDER BY p.city';
  for (const list of ['c.Name, c.city', 'c.Name, c.streeet, c.city']) {
    const one = apply(start('select ' + list + ' from [customers] c where c.balance > 10'), answer);
    const two = apply(one, answer);
    assert.equal(text(two),'select c.Name, c.street, c.city from [customers] c where c.balance > ⟦condition⟧ ORDER BY c.city');
  }
  const right = 'SELECT "name", [city] FROM [customers] WHERE balance > 100 ORDER BY city';
  assert.equal(text(apply(start(right))),right);
});

test('Unsafe splices stay in the guided copy with a clue, without executing a statement', () => {
  for (const source of ["SELECT 'unfinished", 'SELECT count(', 'SELECT a FROM t; DELETE FROM t;',
    'WITH c AS (SELECT * FROM customers) SELECT * FROM c', 'SELECT name FROM (SELECT * FROM customers)']) {
    const one = apply(start(source));
    assert.equal(text(one),source);
    assert.ok(one.clue);
    assert.equal(text(apply(one)),source);
  }
});

test('Empty prompts keep progressive examples, prices and the explicit full-answer gate', () => {
  const one = apply(start(''));
  assert.equal(text(one),'SELECT ⟦columns⟧ FROM customers WHERE ⟦condition⟧ ORDER BY city');
  const two = apply(one);
  assert.equal(text(two),'SELECT name, city FROM customers WHERE ⟦condition⟧ ORDER BY city');
  const offer = Assist.preview(two,reference);
  assert.equal(offer.xp,55);
  assert.equal(Assist.reveal(two,reference,offer),null);
  assert.equal(text(Assist.reveal(two,reference,offer,{confirmFull:true})),reference);
  assert.equal(Assist.reveal(Assist.update(two,{sql:'select 1'}),reference,offer,{confirmFull:true}),null);
});
