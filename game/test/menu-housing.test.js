const { test } = require('node:test');
const assert = require('node:assert/strict');
const MenuHousing = require('../src/menu_housing');

const scope = { worldId: 'world', characterId: 'player', sessionId: 'visit-1' };
const stock = [
  { id: 'cottage', label: 'Cottage', price: 80, affordable: true, dimensions: '5 × 5 · 1 floor',
    details: 'Blueprint weight 1' },
  { id: 'manor', label: 'Manor', price: 900, affordable: false }
];

test('architect exposes regional stock, details and a token-bound split payment', () => {
  const entry = { ...scope, pageId: 'estate.architect' };
  let live = { ...scope, available: true, title: 'Architect', balance: 120, stock };
  let payments = 0;
  const menu = MenuHousing.create({
    housingContext: () => live,
    showBlueprintDetails: (parent, detailsId) => ({ status: 'ok', changes: { ...parent, detailsId } }),
    quoteBlueprint: (parent, id) => {
      assert.equal(parent.sessionId, scope.sessionId);
      assert.equal(id, 'cottage');
      live = { ...live, quote: {
        token: 'quote-1', title: 'Buy Cottage blueprint', confirmable: true,
        payment: '30 gold from your purse · 50 gold from your bank', price: 80, icon: 'blueprint-cottage'
      } };
      return live.quote;
    },
    openHousing: (pageId, changes) => ({ status: 'ok', changes: { ...changes, pageId } }),
    buyBlueprint: (parent, token) => {
      assert.equal(parent.quoteToken, token);
      payments++;
      live = { ...live, quote: null };
      return { status: 'ok', receipt: 'One blueprint' };
    }
  });
  const rows = menu.view(entry).rows;
  assert.equal(rows[0].note, '5 × 5 · 1 floor');
  assert.equal(menu.view(entry).listKind, 'catalogue');
  assert.deepEqual(menu.view(entry).balance, { amount: 120, label: 'Available' });
  assert.equal(rows[1].enabled, false);
  assert.equal(menu.dispatch('quoteestate', 'manor', entry).status, 'rejected');
  const detail = menu.dispatch('estate-details', 'cottage', entry).changes;
  assert.equal(menu.view(detail).details, 'Blueprint weight 1');
  const next = menu.dispatch('quoteestate', 'cottage', entry).changes;
  assert.equal(next.pageId, 'estate.quote');
  const quote = menu.view(next);
  assert.equal(quote.detailIcon, 'blueprint-cottage');
  assert.equal(quote.dock.summary, 'Purse 30 · Bank 50');
  assert.equal(quote.dock.actions[0].accessibleLabel,
    'Buy blueprint · 30 gold from your purse, 50 gold from your bank');
  assert.deepEqual(quote.dock.amount, { amount: 80, sign: '−' });
  assert.equal(menu.dispatch('confirmestate', 'stale-quote', next).status, 'rejected');
  live = { ...live, quote: { ...live.quote, confirmable: false, reason: 'Funds changed.' } };
  assert.equal(menu.view(next).dock.actions[0].reason, 'Funds changed.');
  assert.equal(menu.dispatch('confirmestate', 'quote-1', next).status, 'rejected');
  live = { ...live, quote: { ...live.quote, confirmable: true } };
  assert.equal(menu.dispatch('confirmestate', 'quote-1', { ...next, sessionId: 'old' }).status, 'rejected');
  assert.equal(menu.dispatch('confirmestate', 'quote-1', next).receipt, 'One blueprint');
  assert.equal(menu.dispatch('confirmestate', 'quote-1', next).status, 'rejected');
  assert.equal(payments, 1);
});

test('one-source quotes omit the empty source and preserve the full accessible amount', () => {
  const entry = { ...scope, pageId: 'estate.quote', quoteToken: 'q1' };
  for (const [purse, bank, source] of [['4,000', '0', 'Purse'], ['0', '4,000', 'Bank']]) {
    const menu = MenuHousing.create({
      housingContext: () => ({
        ...scope, available: true, quote: { token: 'q1', price: 4000, confirmable: true,
          payment: purse + ' gold from your purse · ' + bank + ' gold from your bank' }
      })
    });
    const { dock } = menu.view(entry);
    assert.equal(dock.summary, source + ' 4,000');
    assert.equal(dock.actions[0].accessibleLabel, 'Buy blueprint · 4,000 gold from your ' + source.toLowerCase());
    assert.deepEqual(dock.amount, { amount: 4000, sign: '−' });
  }
});
test('placement refreshes quote, rejects stale clicks and cancels without a commit', () => {
  const entry = { ...scope, pageId: 'estate.placement' };
  const workspace = { id: 'preview-1', mount() {}, dispose() {} };
  let live = { ...scope, available: true, placement: {
    title: 'Cottage', workspace, workspaceLabel: 'Building site', kind: 'house', confirmLabel: 'Build here',
    quoteId: 'invalid-tile', confirmable: false, reason: 'Keep the entrance clear.', summary: 'Keep the entrance clear.'
  } };
  let commits = 0;
  let cancels = 0;
  const menu = MenuHousing.create({
    housingContext: () => live,
    confirmPlacement: (snapshot, quoteId) => {
      assert.equal(snapshot.sessionId, live.sessionId);
      assert.equal(quoteId, live.placement.quoteId);
      live = null;
      commits++;
      return { status: 'ok' };
    },
    cancelPlacement: () => { live = null; cancels++; return { status: 'ok' }; }
  });
  const guard = menu.pages.find(page => page.id === entry.pageId).exitPolicy.guard;
  const invalid = menu.view(entry);
  assert.equal(invalid.workspace, workspace);
  assert.equal(invalid.workspaceLabel, 'Building site');
  assert.equal(invalid.message, undefined);
  assert.equal(invalid.dock.summary, 'Keep the entrance clear.');
  assert.equal(invalid.dock.actions[0].enabled, false);
  assert.equal(invalid.dock.actions[0].reason, 'Keep the entrance clear.');
  assert.equal(guard(entry).reason, 'Discard this placement preview?');
  live.placement.summary = 'Site · 200 gold';
  assert.equal(menu.view(entry).message, 'Keep the entrance clear.');
  assert.equal(menu.dispatch('estate-place', 'invalid-tile', entry).status, 'rejected');
  live.placement = { ...live.placement, confirmable: true, reason: undefined,
    quoteId: 'valid-tile', summary: 'Site · 200 gold' };
  assert.equal(menu.view(entry).dock.summary, 'Site · 200 gold');
  assert.equal(menu.dispatch('estate-place', 'invalid-tile', entry).status, 'rejected');
  const exit = guard(entry);
  assert.equal(exit.status, 'confirm');
  assert.equal(cancels, 0);
  const fresh = { ...live, sessionId: 'preview-2' };
  live = fresh;
  assert.equal(exit.discard().status, 'rejected');
  assert.equal(guard(fresh).status, 'confirm');
  const currentExit = guard(fresh);
  assert.equal(currentExit.discard().status, 'ok');
  assert.equal(currentExit.discard().status, 'rejected');
  assert.equal(cancels, 1);
  assert.equal(commits, 0);
  const reopened = { ...entry, sessionId: 'preview-3' };
  live = { ...fresh, sessionId: reopened.sessionId };
  assert.equal(menu.dispatch('estate-place', 'valid-tile', reopened).status, 'ok');
  assert.equal(menu.dispatch('estate-place', 'valid-tile', reopened).status, 'rejected');
  assert.equal(commits, 1);
});

test('only furnishing placement accepts a rotation command', () => {
  const entry = { ...scope, pageId: 'estate.placement' };
  let live = { ...scope, available: true, placement: { kind: 'house' } };
  const menu = MenuHousing.create({
    housingContext: () => live,
    rotateFurnishing: () => {
      live = { ...live, placement: { ...live.placement, quoteId: 'turned' } };
      return { status: 'ok' };
    }
  });
  assert.deepEqual(menu.view(entry).actions, []);
  assert.equal(menu.dispatch('furnishrotate', scope.sessionId, entry).status, 'rejected');
  live.placement = { kind: 'furnishing', quoteId: 'original' };
  assert.equal(menu.view(entry).actions[0].targetId, scope.sessionId);
  assert.equal(menu.dispatch('furnishrotate', 'old', entry).status, 'rejected');
  assert.equal(menu.dispatch('furnishrotate', scope.sessionId, entry).status, 'ok');
  assert.equal(menu.view(entry).dock.actions[0].targetId, 'turned');
});

test('furnishing controls dispatch only currently offered surfaces and quantities', () => {
  const entry = { ...scope, pageId: 'estate.placement' };
  const calls = [];
  const floor = { id: 'furnish-target', targetId: 'floor', label: 'Place on Floor' };
  const more = { id: 'furnish-quantity', targetId: 'more', label: '+',
    enabled: false, reason: 'All available items selected.' };
  let controls = [floor, more];
  const menu = MenuHousing.create({
    housingContext: () => ({
      ...scope, available: true, placement: { title: 'Cup', kind: 'furnishing', controls, quoteId: 'q1' }
    }),
    configureFurnishing: (snapshot, id, target) => {
      assert.equal(snapshot.sessionId, scope.sessionId);
      calls.push([id, target]);
      return { status: 'ok' };
    }
  });
  assert.equal(menu.view(entry).actions[1], floor);
  assert.equal(menu.dispatch('furnish-quantity', 'more', entry).status, 'rejected');
  assert.equal(menu.dispatch('furnish-target', 'gone', entry).status, 'rejected');
  assert.equal(menu.dispatch('furnish-target', 'floor', entry).status, 'ok');
  controls = [];
  assert.equal(menu.dispatch('furnish-target', 'floor', entry).status, 'rejected');
  assert.deepEqual(calls, [['furnish-target', 'floor']]);
});

test('furnishing quantity keeps one native input and announces a live tally or rejection', () => {
  const doc = { createElement: tag => ({
    tag, children: [], attrs: {}, listeners: {},
    append(...nodes) { this.children.push(...nodes); },
    setAttribute(key, value) { this.attrs[key] = value; },
    removeAttribute(key) { delete this.attrs[key]; },
    addEventListener(key, listener) { this.listeners[key] = listener; },
    get valueAsNumber() { return this.value ? Number(this.value) : NaN; }
  }) };
  const root = doc.createElement('div');
  root.ownerDocument = doc;
  const choices = [];
  const update = MenuHousing.mountQuantity(root, value => choices.push(value));
  const [label, status] = root.children[0].children;
  const [input] = label.children;
  update({ quantity: 2, max: 3, quantityValid: true });
  assert.equal(input.type, 'number');
  assert.equal(status.attrs.role, 'status');
  assert.equal(status.textContent, '2 of 3 · Ready to place');
  input.value = '';
  input.listeners.input();
  assert.ok(Number.isNaN(choices[0]));
  update({ quantity: NaN, max: 3, reason: 'Enter a quantity from 1 to 3.', quantityValid: false });
  assert.equal(input.value, '');
  assert.equal(input.attrs['aria-invalid'], 'true');
  assert.equal(status.textContent, '3 available · Enter a quantity from 1 to 3.');
  input.value = '1';
  input.listeners.input();
  assert.equal(choices[1], 1);
  update({ quantity: 1, max: 2, quantityValid: true });
  assert.equal(input.max, '2');
  assert.equal(input.attrs['aria-invalid'], undefined);
  assert.equal(label.children[0], input);
});
