const { test } = require('node:test');
const assert = require('node:assert/strict');
const MenuRegistry = require('../src/menu_registry');
const MenuDialogue = require('../src/menu_dialogue');
const MenuPlacesHost = require('../src/menu_places_host');

function fixture(area, pageId, first) {
  let scope = { actorId: 'p1', worldId: 1, sessionId: 'play' };
  let state = { available: true, ...first };
  const entry = { ...scope, pageId };
  const calls = [];
  const command = id => (frame, target) => {
    calls.push([id, frame.pageId, target]);
    return { status: 'ok' };
  };
  const ids = ['continue', 'reply', 'acknowledge', 'activity', 'board', 'stay-ashore', 'destination', 'chart',
    'buy-chart', 'buy-atlas', 'preview-deed', 'transfer', 'read-survey', 'inspect', 'move', 'pack', 'household', 'confirm-abandon', 'hunt', 'discipline'];
  const rollout = Object.fromEntries(['dialogue', 'guidance', 'travel', 'estate'].map(name => [name, {
    scope: () => scope,
    read: frame => name === area && frame.pageId === pageId ? state : null,
    commands: Object.fromEntries(ids.map(id => [id, command(id)]))
  }]));
  const place = MenuPlacesHost.create({ rollout, current: () => ({}) });
  const bindings = place.providers.map(({ create }) => create());
  const registry = MenuRegistry.create();
  for (const binding of bindings) for (const page of binding.pages) registry.register(page);
  registry.validate();
  return {
    entry, registry, calls, change: patch => { state = { ...state, ...patch }; },
    switchWorld: () => { scope = { ...scope, worldId: 2 }; },
    provider: bindings.find(binding => binding.pages.some(page => page.id === pageId))
  };
}

test('furnishing inspection declares the weight details slot for the registered renderer', () => {
  const f = fixture('estate', 'estate.fitting', {
    title: 'Stool', icon: 'stool', weight: 'Weight 2 lb'
  });
  const page = f.registry.get('estate.fitting');
  assert.deepEqual(page.slots, ['details']);
  assert.deepEqual(f.provider.view(f.entry), {
    title: 'Stool', detailIcon: 'stool', details: 'Weight 2 lb',
    note: 'Open Furnish inside your house to place it.'
  });
  assert.deepEqual(page.actions, []);
  f.switchWorld();
  assert.equal(page.availability(f.entry), false);
});

test('dialogue shows live speaker and gates replies until the final passage', () => {
  const f = fixture('dialogue', 'dialogue.story', {
    speaker: { name: 'Tamsin', sub: 'Guide', portrait: 'tamsin' },
    passages: ['First paragraph', 'Second paragraph'], passage: 0, turnId: 'page-1',
    replies: [{ id: 'accept', label: 'Choose a hometown' }]
  });
  const { provider, entry } = f;
  const first = provider.view(entry);
  assert.deepEqual([first.title, first.subtitle, first.portrait, first.summary],
    ['Tamsin', 'Guide', 'tamsin', 'First paragraph']);
  assert.equal(first.layout, 'sheet');
  assert.deepEqual(first.dock.actions.map(action => action.id), ['continue']);
  assert.equal(provider.dispatch('reply', 'accept', entry).status, 'rejected');
  assert.equal(provider.dispatch('continue', 'page-1', entry).status, 'ok');
  f.change({ passage: 1, turnId: 'page-2' });
  assert.deepEqual(provider.view(entry).dock.actions.map(action => action.id), ['previous', 'reply']);
  assert.equal(provider.dispatch('continue', 'page-1', entry).status, 'rejected');
  assert.equal(provider.dispatch('reply', 'accept', entry).status, 'ok');
  f.switchWorld();
  assert.equal(provider.dispatch('reply', 'accept', entry).status, 'rejected');
  assert.deepEqual(f.calls.map(call => call[0]), ['continue', 'reply']);
});

test('an errand keeps its reward, exact price context, refusal and disabled reason', () => {
  const options = [
    { t: 'I will do it', a: 'eraccept', d: { id: 'resident', date: 'today' } },
    { t: 'Not today', a: 'erdefer' },
    { t: 'A song', a: 'song', n: '3 gold · restores 12 health' },
    { t: 'Trade', a: 'ctrade', off: true, n: 'Stock unavailable.' }
  ];
  const replies = MenuDialogue.replies(options);
  const f = fixture('dialogue', 'dialogue.resident', {
    passages: ['An errand'], note: 'Reward · 5 gold', replies
  });
  const view = f.provider.view(f.entry);
  assert.equal(view.note, 'Reward · 5 gold / A song · 3 gold · restores 12 health');
  assert.equal(view.dock, undefined);
  assert.deepEqual(view.actions.map(action => action.label), options.map(option => option.t));
  assert.equal(view.actions.at(-1).reason, 'Stock unavailable.');
  assert.equal(f.provider.dispatch('reply', replies[3].id, f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('reply', replies[1].id, f.entry).status, 'ok');
  assert.deepEqual(f.calls, [['reply', 'dialogue.resident', replies[1].id]]);
});

test('trusted vendor reply names reach the action without changing visible text or target', () => {
  const purchase = { t: 'Healing Draught · 10 gold', a: 'town-draught', d: { c: 10 },
    accessibleLabel: 'Healing Draught · 10 gold · Weight 1 lb' };
  const options = [purchase, { ...purchase, accessibleLabel: 'Duplicate label' },
    { t: 'Talk', a: 'talk' }, { t: 'Rumor', a: 'rumor', accessibleLabel: 123 }];
  const replies = MenuDialogue.replies(options);
  const f = fixture('dialogue', 'services.town', { speaker: { name: 'Healer' }, replies });
  const actions = f.provider.view(f.entry).actions;

  assert.deepEqual(actions.map(action => [action.label, action.accessibleLabel]), [
    [purchase.t, purchase.accessibleLabel], ['Talk', undefined], ['Rumor', undefined]
  ]);
  assert.equal(actions[0].targetId, MenuDialogue.replies([{ ...purchase, accessibleLabel: undefined }])[0].id);
  assert.equal(f.provider.dispatch('reply', actions[0].targetId, f.entry).status, 'ok');
  assert.deepEqual(f.calls, [['reply', 'services.town', actions[0].targetId]]);
  assert.equal(MenuDialogue.vendorChoices([{ name: 'Healing Draught', price: '10 gold',
    accessibleLabel: purchase.accessibleLabel, a: purchase.a }])[0].accessibleLabel, purchase.accessibleLabel);
});

test('first-day activity choices and unread letter acknowledgment use explicit actions', () => {
  const activity = fixture('guidance', 'dialogue.activity', {
    title: 'Choose an activity', prompt: 'Where do you want to go?',
    activities: [{ id: 'fishing', name: 'Fishing' },
      { id: 'unavailable', name: 'Available later', reason: 'Finish the introduction.' }]
  });
  assert.equal(activity.provider.view(activity.entry).actions.length, 2);
  assert.equal(activity.provider.dispatch('activity', 'unavailable', activity.entry).status, 'rejected');
  assert.equal(activity.provider.dispatch('activity', 'fishing', activity.entry).status, 'ok');
  const letter = fixture('guidance', 'journal.letter', {
    title: 'A letter', from: 'Tamsin', text: 'Meet me at the harbor.', acknowledgment: 'unread-1'
  });
  assert.deepEqual(letter.calls, []);
  assert.equal(letter.provider.view(letter.entry).summary, 'Meet me at the harbor.');
  assert.equal(letter.provider.view(letter.entry).portrait, undefined);
  letter.change({ from:'Odalys Brine', portrait:'named-portrait:Odalys Brine' });
  assert.equal(letter.provider.view(letter.entry).portrait, 'named-portrait:Odalys Brine');
  letter.change({ from:'Ilva Thorne', portrait:'named-portrait:Ilva Thorne' });
  assert.equal(letter.provider.view(letter.entry).portrait, 'named-portrait:Ilva Thorne');
  assert.equal(letter.provider.dispatch('acknowledge', 'unread-1', letter.entry).status, 'ok');
  letter.change({ acknowledgment: null });
  assert.equal(letter.provider.dispatch('acknowledge', 'unread-1', letter.entry).status, 'rejected');
});

test('ferry shows the original conversation and only accepts the live ticket for either reply', () => {
  const trip = { name: 'Brackwater', ticket: 'ride-1', cost: 0 };
  const f = fixture('travel', 'travel.ferry', { name: 'Ferryman', trip });
  const view = f.provider.view(f.entry);
  assert.equal(view.title, 'Ferryman');
  assert.equal(view.layout, 'sheet');
  assert.equal(view.surface, 'conversation');
  assert.equal(view.actionLayout, 'choices');
  assert.equal(view.summary, 'I can take you to Brackwater whenever you’re ready. It’s a free crossing.');
  assert.deepEqual(view.actions.map(({id, targetId}) => [id, targetId]),
    [['board', trip.ticket], ['stay-ashore', trip.ticket]]);

  f.change({ trip: { ...trip, ticket: 'ride-2', reason: 'Lose your pursuer before boarding.' } });
  for (const action of ['board', 'stay-ashore']) {
    assert.equal(f.provider.dispatch(action, trip.ticket, f.entry).status, 'rejected');
  }
  assert.equal(f.provider.dispatch('board', 'ride-2', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('stay-ashore', 'ride-2', f.entry).status, 'ok');
  f.change({ trip: { ...trip, ticket: 'ride-3' } });
  assert.equal(f.provider.dispatch('board', 'ride-3', f.entry).status, 'ok');
  f.switchWorld();
  assert.equal(f.provider.dispatch('stay-ashore', 'ride-3', f.entry).status, 'rejected');
  assert.deepEqual(f.calls, [['stay-ashore', 'travel.ferry', 'ride-2'], ['board', 'travel.ferry', 'ride-3']]);
});

test('map retains its typed workspace and dispatches only displayed destinations', () => {
  const workspace = { id: 'atlas', mount() {}, dispose() {} };
  const atlas = fixture('travel', 'map.atlas', { workspace, sites: [{ id: 'port', name: 'Tallyport' }] });
  assert.equal(atlas.provider.view(atlas.entry).workspace, workspace);
  assert.equal(atlas.provider.dispatch('destination', 'port', atlas.entry).status, 'ok');
  assert.equal(atlas.provider.dispatch('destination', 'unlisted', atlas.entry).status, 'rejected');
});

test('storage capacity blocks transfer while leaving inspection available', () => {
  const f = fixture('estate', 'estate.storage', { capacity: '8 / 8', items: [
    { id: 'herb-stack', name: 'Herb', count: 3, group: 'In bag', reason: 'The chest is full.' }
  ] });
  assert.equal(f.provider.view(f.entry).rows[0].count, 3);
  assert.equal(f.provider.dispatch('transfer', 'herb-stack', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('inspect', 'herb-stack', f.entry).status, 'ok');
  f.change({ items: [] });
  assert.equal(f.provider.dispatch('inspect', 'herb-stack', f.entry).status, 'rejected');
});

test('only the current explicit abandon confirmation can retire a house', () => {
  const f = fixture('estate', 'estate.manage', { name: 'Cottage', commands: [{ id: 'abandon' }] });
  assert.equal(f.provider.dispatch('confirm-abandon', 'old', f.entry).status, 'rejected');
  f.change({ confirmation: { token: 'confirm-1', consequence: 'The house and its furnishings will be lost.' } });
  assert.equal(f.provider.dispatch('confirm-abandon', 'old', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('confirm-abandon', 'confirm-1', f.entry).status, 'ok');
  assert.deepEqual(f.calls, [['confirm-abandon', 'estate.manage', 'confirm-1']]);
});

test('the legacy house model keeps equipped gear out and applies both capacity limits', () => {
  const { storageFacts } = require('../src/menu_estate_storage');
  const state = storageFacts({
    home: { name: 'Cottage', chest: [{ id: 'kept', name: 'Cup' }] },
    bag: [{ id: 'worn', name: 'Equipped sword' }, { id: 'free', name: 'Spare sword' }],
    equipped: { weapon: 'worn' }, chestCapacity: 1, bagCapacity: 2,
    describe: item => ({ icon: item.id })
  });
  assert.equal(state.capacity, '1 / 1 chest slots');
  assert.deepEqual(state.items.map(item => [item.id, item.direction, item.reason]),
    [['kept', 'take', 'Your bag is full.'], ['free', 'store', 'The chest is full.']]);
});

test('the hunting directory limits actions to offered disciplines and available sites', () => {
  const f = fixture('travel', 'map.hunting', { advice: 'Try the coast.',
    disciplines: [{ id: 'swords', label: 'Swords', selected: true }, { id: 'archery', label: 'Archery' }],
    sites: [{ id: 'marked', name: 'The cove', active: true }, { id: 'available', name: 'The marsh' }]
  });
  assert.equal(f.registry.get('map.hunting').inputMode, 'menu');
  assert.equal(f.provider.view(f.entry).rows[0].reason, 'Waypoint set.');
  assert.equal(f.provider.dispatch('hunt', 'marked', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('hunt', 'available', f.entry).status, 'ok');
  assert.equal(f.provider.dispatch('discipline', 'nonexistent', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('discipline', 'archery', f.entry).status, 'ok');
});

test('actor families expose the expected live conditional services in every town', () => {
  const Services = require('../src/menu_services');
  const actorMatrix = {
    boatseller: ['fishcounteroffer'], shopkeep: ['fishcounteroffer'],
    stallkeep: ['fishcounteroffer', 'curriculum'], farmmarket: ['fishcounteroffer', 'curriculum'],
    bench: ['curriculum', 'ordersponsorbench'], farmnursery: ['curriculum'],
    healer: ['curriculum'], specialist: ['curriculum'], cartographer: ['curriculum'],
    master: ['curriculum'], student: ['curriculum'], odalys: ['curriculum'],
    fish: ['orderinspect'], farmwild: ['orderinspect']
  };
  for (const region of [1, 2, 3, 4, 5, 6, 7, 8]) for (const [kind, expected] of Object.entries(actorMatrix)) {
    const context = { kind, region, reachable: true, serviceOpen: true, worldId: 'world',
      actorId: kind + '-' + region, characterId: 'player', contactId: 'visit',
      curriculumEligible: true, sponsoredOrderId: 'order', inspectionId: ['fish', 'farmwild'].includes(kind) ? 'order:site' : null };
    assert.deepEqual(Services.collect(context).map(entry => entry.action.id), expected, kind + ' · ' + region);
    assert.deepEqual(Services.collect({ ...context, reachable: false }), []);
  }
});

test('the map from the scene must carry its live visit through registered navigation', () => {
  const scope = { actorId: 'character', worldId: 0, sessionId: 'session' };
  const workspace = { id: 'personal-map', mount() {}, dispose() {} };
  let mapPage, active;
  const route = {
    current: () => active,
    open(entry) {
      const candidate = { ...scope, ...structuredClone(entry) };
      if (!mapPage.availability(candidate)) return { status: 'stale' };
      active = candidate;
      return { status: 'ok' };
    }
  };
  const host = MenuPlacesHost.create({
    route: () => route,
    rollout: {
      travel: { scope: () => scope, commands: {},
        read: entry => entry.placesVisitId === 'visit-1' ? { available: true, workspace } : null }
    }
  });
  const travel = host.providers.at(-1).create();
  mapPage = travel.pages.find(page => page.id === 'map');
  assert.equal(route.open({ pageId: 'map' }).status, 'stale');
  assert.equal(host.openArea('map', { placesVisitId: 'visit-1' }).status, 'ok');
  assert.equal(travel.view(active).workspace, workspace);
});

test('world location reports show directions without exposing travel or replaying a reward', () => {
  const f = fixture('travel', 'map.location', {
    title: 'Architect directions', description: 'Roadside sign',
    rows: [{ id: '0', label: 'Architect', note: 'North' }]
  });
  assert.deepEqual(f.registry.get('map.location').entryPoints, ['map-location', 'landmark', 'poi', 'roadsign']);
  const report = f.provider.view(f.entry);
  assert.equal(report.title, 'Architect directions');
  assert.equal(report.summary, 'Roadside sign');
  assert.deepEqual(report.rows, [{ id: '0', label: 'Architect', note: 'North' }]);
  assert.equal(f.provider.dispatch('destination', '0', f.entry).status, 'rejected');
  assert.deepEqual(f.calls, []);
  f.switchWorld();
  assert.equal(f.registry.get('map.location').availability(f.entry), false);
});
test('owned deed review binds a single placement intent and rejects stale or blocked starts', () => {
  const f = fixture('estate', 'estate.deed', {
    id: 'local-deed', title: 'Tallyport cottage blueprint', dimensions: '3 × 2 building', icon: 'blueprint-1-cottage'
  });
  assert.equal(f.provider.view(f.entry).detailIcon, 'blueprint-1-cottage');
  assert.equal(f.provider.dispatch('preview-deed', 'other-deed', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('preview-deed', 'local-deed', f.entry).status, 'ok');
  f.change({ reason: 'Step onto dry ground to place a home.' });
  assert.equal(f.provider.view(f.entry).dock.actions[0].enabled, false);
  assert.equal(f.provider.dispatch('preview-deed', 'local-deed', f.entry).status, 'rejected');
  f.change({ reason: undefined });
  f.switchWorld();
  assert.equal(f.provider.dispatch('preview-deed', 'local-deed', f.entry).status, 'rejected');
  assert.deepEqual(f.calls, [['preview-deed', 'estate.deed', 'local-deed']]);
});
test('a bag chart only offers the owned regional survey and an unplaced atlas cannot travel', () => {
  const f = fixture('travel', 'map.document', { title: 'Brackwater map', description: 'Regional survey', surveyId: '2' });
  assert.equal(f.provider.view(f.entry).dock.actions[0].targetId, '2');
  assert.equal(f.provider.dispatch('read-survey', '1', f.entry).status, 'rejected');
  assert.equal(f.provider.dispatch('read-survey', '2', f.entry).status, 'ok');
  f.change({ title: 'Grand Atlas of Brasswake', surveyId: undefined });
  assert.equal(f.provider.view(f.entry).dock, undefined);
  assert.equal(f.provider.dispatch('read-survey', '2', f.entry).status, 'rejected');
  assert.deepEqual(f.calls, [['read-survey', 'map.document', '2']]);
});

test('paced final speech gates the same registered replies until the passage is read', () => {
  const f = fixture('dialogue', 'dialogue.story', {
    passages: ['Final greeting'], passage: 0, paced: true, read: false, turnId: 'visit:0',
    replies: [{ id: 'accept', label: 'Accept' }]
  });
  assert.equal(f.provider.view(f.entry).workspace.atSummary, true);
  assert.equal(f.provider.dispatch('reply', 'accept', f.entry).status, 'rejected');
  f.change({read:true});
  assert.equal(f.provider.dispatch('reply', 'accept', f.entry).status, 'ok');
  assert.deepEqual(f.calls, [['reply','dialogue.story','accept']]);
});

test('speech reveals two characters per tick at normal speed, with pause, scroll and reduced motion', async () => {
  for (const reduced of [false, true]) {
    let tick, time=0;
    const commands = [];
    const body = new EventTarget();
    Object.assign(body, {
      isConnected: true, classList: { add() {}, remove() {} },
      ownerDocument: { defaultView: {
        performance:{now:()=>time},
        setInterval(fn, ms) { assert.equal(ms, 18); tick = fn; return 1; },
        clearInterval() { tick = undefined; },
        matchMedia: () => ({matches:reduced}), queueMicrotask
      } },
      setAttribute(name,value) { this[name] = value; },
      removeAttribute(name) { delete this[name]; }
    });
    const entry = { instanceId: 1 };
    const create = read => MenuDialogue.speechWorkspace({
      line: 'Hi! Welcome.', turn: 'p:0', entry, read,
      command: (...args) => commands.push(args)
    });
    let workspace = create(false);
    workspace.mount(body);
    assert.equal(body['aria-label'], 'Conversation text');
    assert.equal(body['aria-description'], 'Hi! Welcome.');
    assert.equal(body.textContent, '');
    if (reduced) {
      assert.equal(tick, undefined);
      await Promise.resolve();
    } else {
      tick();
      assert.equal(body.textContent, 'Hi');
      workspace.suspend();
      assert.equal(tick, undefined);
      body.dispatchEvent(new Event('click'));
      assert.deepEqual(commands, []);
      time+=5000;
      workspace.resume();
      time+=54;
      tick();
      assert.equal(body.textContent,'Hi! Welc');
      while (tick) tick();
    }
    assert.equal(body.textContent, 'Hi! Welcome.');
    assert.deepEqual(commands, [['readPassage', 'p:0', entry]]);
    workspace.dispose();
    workspace = create(true);
    workspace.mount(body);
    Object.assign(body, {scrollHeight:120,clientHeight:80,scrollTop:0});
    body.dispatchEvent(new Event('click'));
    assert.equal(body.scrollTop, 56);
    assert.equal(commands.length, 1);
    body.dispatchEvent(new Event('click'));
    assert.deepEqual(commands.at(-1), ['speechBody','p:0',entry]);
    workspace.dispose();
    body.dispatchEvent(new Event('click'));
    assert.equal(commands.length, 2);
  }
});

test('furnished rooms expose Household and full chests still permit gear inspection', () => {
  const room = fixture('estate', 'estate.furnish', { items: [], packable: [] });
  assert.ok(room.provider.view(room.entry).actions.some(action => action.id === 'household'));
  assert.equal(room.provider.dispatch('household', null, room.entry).status, 'ok');
  const chest = fixture('estate', 'estate.storage', { items: [{
    id: 'sword', name: 'Sword', direction: 'store', note: 'Steel weapon', reason: 'The chest is full.'
  }] });
  assert.equal(chest.provider.view(chest.entry).rows[0].note, 'Store · Steel weapon');
  assert.equal(chest.provider.dispatch('transfer', 'sword', chest.entry).status, 'rejected');
  assert.equal(chest.provider.dispatch('inspect', 'sword', chest.entry).status, 'ok');
});
