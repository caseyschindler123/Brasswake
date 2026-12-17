const { test } = require('node:test');
const assert = require('node:assert/strict');
const MenuPlacesHost = require('../src/menu_places_host');

function fixture(kind = 'farmmarket', initialWorld = 'world', workspaceFactory) {
  let actor = { uid: 'player' };
  let vendor = { kind, r: 1, name: 'Contact', sub: 'Novice' };
  let world = initialWorld;
  let reachable = true;
  let lesson = { active: 'oats', gathered: true };
  let current;
  let serial = 0;
  let returnService;
  let placement;
  let quote;
  let openedLegacyChild;
  const stack = [];
  const calls = [];
  function enter(entry) {
    if (Object.hasOwn(entry, 'worldId') && entry.worldId !== world) return { status: 'stale' };
    current = structuredClone({ actorId: actor.uid, worldId: world, sessionId: 'router-session',
      ...entry, instanceId: ++serial });
    stack.push(current);
    return { status: 'ok' };
  }
  const route = {
    current: () => structuredClone(current),
    open: entry => { stack.length = 0; return enter(entry); },
    push: enter,
    refresh: () => ({ status: 'ok' }),
    invalidate: () => ({ status: 'ok' })
  };
  const bridge = MenuPlacesHost.create({
    current: () => ({ actor, world, vendor }), entities: () => [vendor],
    serviceFacts: () => ({ reachable, serviceOpen: true, reid: lesson,
      curriculumEligible: true, townQuest: { id: 'local', phase: 'ready', label: 'Local task' } }),
    route: () => route, canOpenContact: () => reachable,
    legacy: {
      open: (caller, resume, run) => {
        openedLegacyChild = { caller, run };
        returnService = resume;
        route.push({ pageId: 'legacy.child' });
        return run();
      },
      runService: (command, subject, reply) => {
        calls.push(['service', command, subject, reply]);
        return { status: 'ok' };
      },
      resume: caller => {
        if (stack.at(-2)?.instanceId !== caller.instanceId ||
            stack.at(-1)?.pageId !== 'legacy.child') return { status: 'stale' };
        stack.pop();
        current = stack.at(-1);
        return { status: 'ok' };
      }
    },
    estate: {
      architect: (_vendor, entry) => ({
        available: true, balance: 600,
        stock: [
          { id: 'cottage', label: 'Cottage', icon: 'blueprint-cottage',
            dimensions: '5 × 5 · 1 floor', affordable: true, price: 500 },
          { id: 'manor', label: 'Manor', icon: 'blueprint-manor',
            dimensions: '9 × 9 · 2 floors', affordable: false, price: 900 }
        ],
        details: entry.detailsId === 'manor' ? 'Manor · 9 × 9' : undefined,
        quote
      }),
      showDetails: (_vendor, detailsId, { contactId, npcId }) =>
        route.push({ pageId: 'estate.architect', contactId, npcId, detailsId }),
      issueQuote: id => (quote = { token: 'q1', title: id, confirmable: true }),
      confirmQuote: token => { calls.push(['buy', token]); quote = null; return { status: 'ok' }; },
      preview: () => placement,
      workspace: workspaceFactory ?? (() => ({ mount: () => calls.push(['mount']), dispose: () => calls.push(['dispose']) })),
      cancel: identity => { calls.push(['cancel', identity]); placement = null; },
      confirm: (identity, id) => {
        calls.push(['place', identity, id]);
        placement = null;
        return { status: 'ok' };
      }
    }
  });
  const [town, housing] = bridge.providers.map(provider => provider.create());
  return {
    bridge, route, town, housing, calls,
    contact: caller => bridge.beginContact(vendor, caller),
    townOpen: () => bridge.openTown(vendor, ['First encounter'], [
      { id: 'place', label: 'This place', payload: { k: 'place' } }
    ]),
    context: () => bridge.contactFields(route.current()),
    resume: () => returnService(),
    rerun: () => openedLegacyChild.run(),
    replaceVendor: () => { vendor = { ...vendor }; },
    replaceActor: () => { actor = { ...actor }; },
    changeWorld: () => { world = 'elsewhere'; },
    away: () => { reachable = false; },
    complete: () => { lesson = { active: null }; },
    place: (identity, quoteId) => {
      placement = { available: true, identity, quoteId, kind: 'house', title: 'House', confirmable: true };
    },
    changeSite: quoteId => { placement.quoteId = quoteId; },
    clearPreview: () => { placement = null; }
  };
}

test('market contract preserves the opaque target through rendering and restores the original frame', () => {
  const f = fixture();
  assert.equal(f.bridge.openContact(f.contact()), true);
  const frame = f.route.current();
  const [lesson, fish] = f.bridge.services(f.context());
  assert.equal(lesson.prominent, true);
  assert.equal(lesson.sectionId, 'quest');
  assert.equal(fish.prominent, false);
  assert.equal(fish.icon, 'fish');
  const targetId = { ...fish, id: 'service', targetId: fish.id }.targetId;
  assert.equal(f.bridge.performService(targetId, structuredClone(f.context())).status, 'ok');
  assert.deepEqual(f.calls[0].slice(0, 3), ['service', 'fishcounteroffer', 'catch']);
  assert.equal(f.resume().status, 'ok');
  assert.deepEqual(f.route.current(), frame);
  assert.equal(f.resume().status, 'rejected');
  assert.equal(f.bridge.performService(lesson.id, f.context()).status, 'ok');
  f.complete();
  assert.equal(f.rerun().status, 'rejected');
  assert.equal(f.resume().status, 'ok');
  assert.deepEqual(f.bridge.services(f.context()).map(item => item.id).includes(lesson.id), false);
});

for (const change of ['replaceVendor', 'replaceActor', 'changeWorld', 'away', 'complete']) {
  test('market revalidates the lesson after ' + change, () => {
    const f = fixture();
    f.bridge.openContact(f.contact());
    const context = f.context();
    const [lesson] = f.bridge.services(context);
    f[change]();
    assert.equal(f.bridge.performService(lesson.id, context).status, 'rejected');
    assert.deepEqual(f.calls, []);
  });
}

test('new visits replace NPC targets and stale legacy returns cannot reopen the old menu', () => {
  const f = fixture();
  f.bridge.openContact(f.contact());
  const [old] = f.bridge.services(f.context());
  f.bridge.performService(old.id, f.context());
  f.bridge.openContact(f.contact());
  const [next] = f.bridge.services(f.context());
  assert.notEqual(next.id, old.id);
  assert.equal(f.bridge.performService(old.id, f.context()).status, 'rejected');
  assert.equal(f.resume().status, 'rejected');
});

test('town keeps the first encounter dialogue and dispatches the original reply payload', () => {
  const f = fixture('npc');
  f.contact();
  assert.equal(f.townOpen(), true);
  const frame = f.route.current();
  const view = f.town.view(frame);
  assert.equal(view.summary, 'First encounter');
  assert.equal(view.subtitle, 'Novice');
  assert.equal(view.actionLayout, 'choices');
  assert.deepEqual(f.town.view(structuredClone(frame)), view);
  const reply = view.actions.find(action => action.id === 'town-talk');
  assert.equal(f.town.dispatch(reply.id, reply.targetId, frame).status, 'ok');
  assert.deepEqual(f.calls, [['service', 'town-talk', 'place', { k: 'place' }]]);
});

test('a nested town reply keeps its live contact and never adopts an expired one', () => {
  for (const change of ['replaceVendor', 'replaceActor', 'changeWorld']) {
    const f = fixture('npc');
    const original = f.contact();
    assert.equal(f.townOpen(), true);
    const caller = f.route.current();
    assert.deepEqual(f.contact(caller), original);
    assert.equal(f.town.view(caller).summary, 'First encounter');

    f[change]();
    assert.notDeepEqual(f.contact(caller), original);
    assert.deepEqual(f.bridge.services(caller), []);
  }
});

test('architect quote retains numeric router world and global session and buys only once', () => {
  const f = fixture('architect', 1);
  f.bridge.openContact(f.contact());
  assert.equal(f.housing.dispatch('quoteestate', 'cottage', f.route.current()).status, 'ok');
  const quote = f.route.current();
  assert.equal(quote.sessionId, 'router-session');
  assert.equal(quote.worldId, 1);
  assert.equal(quote.pageId, 'estate.quote');
  assert.equal(f.housing.dispatch('confirmestate', 'q1', quote).status, 'ok');
  assert.equal(f.housing.dispatch('confirmestate', 'q1', quote).status, 'rejected');
  assert.deepEqual(f.calls, [['buy', 'q1']]);
});

test('unaffordable blueprint details show the shortfall and only the selected preview', () => {
  const f = fixture('architect', 1);
  f.bridge.openContact(f.contact());
  const list = f.route.current();
  const manor = f.housing.view(list).rows.find(row => row.id === 'manor');
  assert.equal(manor.enabled, false);
  assert.equal(f.housing.dispatch(manor.detailsActionId, manor.id, list).status, 'ok');
  const entry = f.route.current();
  const view = f.housing.view(entry);
  assert.equal(view.details, '300 more gold needed');
  assert.deepEqual(view.rows.map(row => [row.id, row.icon, row.price, row.enabled]),
    [['manor', 'blueprint-manor', 900, false]]);
  assert.equal(view.rows[0].detailsActionId, undefined);
  assert.equal(f.housing.dispatch('quoteestate', 'cottage', entry).status, 'rejected');
  assert.equal(f.housing.dispatch('quoteestate', 'manor', entry).status, 'rejected');
  assert.deepEqual(f.calls, []);
});
test('placement guard tracks quote changes and disposal cancels only its own preview', () => {
  const f = fixture();
  f.place('first', 'q1');
  assert.equal(f.bridge.openPlacement().status, 'ok');
  const entry = f.route.current();
  const workspace = f.housing.view(entry).workspace;
  const guard = f.housing.pages.find(page => page.id === entry.pageId).exitPolicy.guard;
  assert.equal(guard(entry).status, 'confirm');
  const key = guard(entry).key;
  f.changeSite('q2');
  assert.notEqual(guard(entry).key, key);
  assert.equal(f.housing.dispatch('estate-place', 'q1', entry).status, 'rejected');
  assert.deepEqual(f.calls, []);

  f.place('second', 'q3');
  f.bridge.openPlacement();
  const replacement = f.route.current();
  workspace.dispose();
  workspace.dispose();
  assert.deepEqual(f.calls, [['dispose']]);
  assert.equal(guard(replacement).status, 'confirm');
  f.housing.view(replacement).workspace.dispose();
  assert.deepEqual(f.calls.slice(1), [['dispose'], ['cancel', 'second']]);
});

test('scene-only placement workspaces can be discarded before or after the scene clears the ghost', () => {
  const f = fixture('architect', 'world', () => ({ mount() {}, suspend() {}, resume() {} }));
  f.place('guarded', 'q1');
  assert.equal(f.bridge.openPlacement().status, 'ok');
  const guarded = f.route.current();
  const { guard } = f.housing.pages.find(page => page.id === guarded.pageId).exitPolicy;
  const workspace = f.housing.view(guarded).workspace;
  workspace.mount({});
  assert.equal(guard(guarded).status, 'confirm');
  workspace.dispose();
  workspace.dispose();
  assert.deepEqual(f.calls, [['cancel', 'guarded']]);
  assert.equal(guard(guarded).status, 'allow');
  assert.equal(f.housing.view(guarded).workspace, undefined);

  f.place('returning', 'q2');
  assert.equal(f.bridge.openPlacement().status, 'ok');
  const returning = f.route.current();
  const exiting = f.housing.view(returning).workspace;
  exiting.mount({});
  // Returning to characters clears the scene preview before the shell unmounts.
  f.clearPreview();
  exiting.dispose();
  assert.deepEqual(f.calls, [['cancel', 'guarded']]);
  assert.equal(f.housing.view(returning).workspace, undefined);
});

test('placement unmount releases a workspace-owned listener exactly once', () => {
  const surface = new EventTarget();
  const listener = new AbortController();
  let hits = 0, disposals = 0;
  const f = fixture('architect', 'world', () => ({
    mount(target) {
      target.addEventListener('pointermove', () => hits++, { signal: listener.signal });
    },
    dispose() {
      disposals++;
      listener.abort();
    }
  }));
  f.place('with-listener', 'q1');
  assert.equal(f.bridge.openPlacement().status, 'ok');
  const workspace = f.housing.view(f.route.current()).workspace;
  workspace.mount(surface);
  surface.dispatchEvent(new Event('pointermove'));
  workspace.dispose();
  workspace.dispose();
  surface.dispatchEvent(new Event('pointermove'));
  assert.equal(hits, 1);
  assert.equal(disposals, 1);
  assert.deepEqual(f.calls, [['cancel', 'with-listener']]);
});

test('disposing a completed placement does not run cancellation', () => {
  const f = fixture();
  f.place('first', 'q1');
  f.bridge.openPlacement();
  const entry = f.route.current();
  const workspace = f.housing.view(entry).workspace;
  assert.equal(f.housing.dispatch('estate-place', 'q1', entry).status, 'ok');
  assert.equal(f.housing.dispatch('estate-place', 'q1', entry).status, 'rejected');
  workspace.dispose();
  assert.deepEqual(f.calls, [['place', 'first', 'q1'], ['dispose']]);
});

test('the game can keep a protected encounter on its original interaction path', () => {
  const f = fixture('stallkeep');
  f.away();
  assert.equal(f.bridge.openContact(f.contact()), false);
  assert.equal(f.route.current(), undefined);
});
