
const assert = require('node:assert/strict');
const test = require('node:test');
const MenuJournal = require('../src/menu_journal');

test('Journal sections keep completed tasks, story and discoveries outside active tracking', () => {
  const active = { taskId: 'plant', action: 'Plant oats', group:'Field' };
  const complete = { taskId: 'tend', action: 'Tend crops', status: 'complete' };
  const transactions = [];
  const menu = MenuJournal.create({
    available: () => true,
    readTasks: () => ({ rows: [active, complete], selected: active }),
    readJournal: section => [{ id: 'memory', label: section === 'story' ? 'Ilva’s letter' : 'First harvest',
      details: 'A recorded entry.' }],
    route: intent => { transactions.push(intent); return { status: 'ok' }; },
    trackTask: id => { transactions.push(id); return { status: 'ok' }; }
  });
  const root = { pageId: 'journal', section: 'active' };
  assert.equal(menu.view(root).summary, 'Plant oats');
  menu.dispatch('journal.tasks', null, root);
  const current = transactions.pop();
  assert.equal(current.pageId, 'journal.active');
  assert.deepEqual(menu.view(current).rows.map(row => [row.id, row.selected]), [['plant', true]]);
  const row = menu.view(current).rows[0];
  assert.equal(row.group,'Tracking');
  assert.equal(row.inlineActions[0].id,'journal.untrack');
  assert.equal(menu.dispatch('journal.track','plant',current).status,'rejected');
  assert.equal(menu.dispatch('journal.untrack','plant',current).status,'ok');
  assert.equal(transactions.pop(),false);
  const completed = menu.view({ ...root, section:'completed' }).rows[0];
  assert.equal(completed.id,'tend');
  assert.equal(completed.group,'Completed');
  assert.equal(completed.inlineActions,undefined);
  assert.equal(menu.view({ ...root, section: 'discoveries' }).rows[0].label, 'First harvest');
  menu.dispatch('journal.inspect', 'plant', current);
  const detail = transactions.pop();
  assert.equal(menu.view(detail).dock.actions[0].id, 'journal.untrack');
  menu.dispatch('journal.untrack', 'plant', detail);
  assert.deepEqual(transactions, [false]);
  const story = { ...root, section: 'story' };
  menu.dispatch('journal.inspect', 'memory', story);
  assert.equal(menu.view(transactions.pop()).details, 'A recorded entry.');
  menu.dispatch('journal.lessons', null, root);
  assert.deepEqual(transactions.pop(), { type: 'push', pageId: 'ledger.progress', section: 'lessons' });
  assert.ok(menu.pages.find(page => page.id === 'journal.detail').entryPoints.includes('ltable'));
});
