const test = require('node:test');
const assert = require('node:assert/strict');
const MenuSession = require('../src/menu_session');
const MenuSessionHost = require('../src/menu_session_host');
const MenuSessionForms = require('../src/menu_session_forms');
const views = require('../src/menu_session_views');
const registry = require('../src/menu_registry');

function harness(pageId, data, params = {}) {
  let scope = { actorId: null, worldId: 'world-2', sessionId: 4 };
  let entry = { ...scope, pageId, instanceId: 12, params };
  let state = data;
  let commandResult = { status: 'ok', params: { ticketId: 'ticket-a' } };
  const calls = [];
  const game = {
    scope: () => scope, current: () => entry, available: () => true, read: () => state,
    route(intent) { calls.push(intent); return { status: 'ok' }; },
    execute(command) { calls.push(command); return commandResult; }
  };
  const { host } = MenuSessionHost.create(game, views);
  const provider = MenuSession.create(host, { create: () => ({ update() {}, read: () => ({}) }) });
  return {
    calls, provider, entry, view: () => provider.view(entry),
    dispatch: (action, target, values) => provider.dispatch('session.' + action, target, entry, values),
    setState: value => { state = value; },
    setResult: value => { commandResult = value; },
    changeScope: key => { scope = { ...scope, [key]: 'changed' }; }
  };
}

const roster = {
  worldId: 'world-2', slots: [
    { id: 'slot-1', uid: 'ada', name: 'Ada', role: 'Main character' },
    { id: 'slot-2', role: 'Supporting character' },
    { id: 'slot-3', role: 'Supporting character', reason: 'Unavailable' }
  ]
};

test('registers all session surfaces with declared destinations and unique fixtures', () => {
  const { provider } = harness('start.world', roster);
  const index = registry.create();
  for (const page of provider.pages) index.register(page);
  index.validate();
  assert.equal(index.list().length, 18);
  assert.equal(index.get('settings.saves.import').inputMode, 'workspace');
  assert.equal(index.get('start.world').exitPolicy.guard(null, { operation: 'close' }).status, 'blocked');
  assert.equal(index.get('start.world').exitPolicy.guard(null, { operation: 'open' }), undefined);
});

test('an actorless roster routes by stable identity and rejects disabled or removed slots', async () => {
  const h = harness('start.world', roster);
  assert.equal(h.view().section, 'world-2');
  assert.equal((await h.dispatch('new', 'slot-3')).status, 'rejected');
  assert.equal((await h.dispatch('new', 'slot-2')).status, 'ok');
  assert.deepEqual(h.calls.pop(), {
    type: 'push', pageId: 'start.character', params: { targetId: 'slot-2' }, returnFocusId: 'slot-2'
  });
  h.setState({ ...roster, slots: [] });
  assert.equal((await h.dispatch('play', 'ada')).status, 'rejected');
  assert.deepEqual(h.calls, []);
});

test('the roster explains why world deletion is disabled until loading finishes', async () => {
  const h = harness('start.world', { ...roster, busy: true });
  const deleteWorld = () => h.view().actions.find(action => action.id === 'session.deleteWorld');
  assert.equal(deleteWorld().enabled, false);
  assert.equal(deleteWorld().reason, 'World is loading.');
  assert.equal((await h.dispatch('deleteWorld', roster.worldId)).status, 'rejected');
  assert.deepEqual(h.calls, []);

  h.setState({ ...roster, busy: false });
  assert.equal(deleteWorld().enabled, true);
  assert.equal(deleteWorld().reason, undefined);
  assert.equal((await h.dispatch('deleteWorld', roster.worldId)).status, 'ok');
  assert.equal(h.calls[1].pageId, 'start.delete.warning');
});

test('world, actor and session changes prevent a stale action', async () => {
  for (const key of ['worldId', 'actorId', 'sessionId']) {
    const h = harness('start.world', roster);
    h.changeScope(key);
    assert.equal((await h.dispatch('play', 'ada')).status, 'rejected');
    assert.deepEqual(h.calls, []);
  }
});

test('the champion result retains the story, progress, artwork and Carry on', async () => {
  const data = { artwork: true, journal: 4, queries: 187, grandmasters: 2, skills: 16, rares: 3, totalRares: 12 };
  const h = harness('session.champion', data);
  const page = h.provider.pages.find(({ id }) => id === h.entry.pageId);
  assert.deepEqual(page.slots, ['details']);
  const result = h.view();
  assert.equal(result.subtitle, 'The Trials are won');
  assert.equal(result.portrait, 'session-champion');
  assert.match(result.details, /Tallyport has a voice on the council again/);
  assert.match(result.details, /4 of the 8 pages of Ilva’s journal/);
  assert.match(result.details, /Queries run · 187\nSkills at Grandmaster · 2 of 16\nNamed rares found · 3 of 12/);
  assert.equal(result.note, 'The world stays open.');
  assert.equal(result.actions[0].label, 'Carry on');
  assert.equal((await h.dispatch('carryOn')).status, 'ok');
  assert.equal(h.calls[0].type, 'carryOn');
  h.setState({ ...data, journal: 8, artwork: false });
  assert.match(h.view().details, /You have all eight pages/);
  assert.equal(h.view().portrait, undefined);
});

test('the champion schedule claims the result once and waits for a free scene', () => {
  let ended = false, attempts = 0;
  const timers = [];
  const game = {
    scope: () => ({ actorId: 'ada', worldId: 0, sessionId: 'run-a' }),
    claimChampion() {
      if (ended) return false;
      ended = true;
      return true;
    },
    openChampion() { return { status: ++attempts === 1 ? 'blocked' : 'ok' }; }
  };
  const session = MenuSessionHost.create(game, views, (callback, delay) => timers.push({ callback, delay }));
  session.scheduleChampion();
  session.scheduleChampion();
  assert.equal(ended, true);
  assert.deepEqual(timers.map(timer => timer.delay), [500]);
  timers.shift().callback();
  assert.deepEqual(timers.map(timer => timer.delay), [250]);
  timers.shift().callback();
  session.scheduleChampion();
  assert.equal(attempts, 2);
  assert.deepEqual(timers, []);
});

test('a queued champion result cannot open for a different actor, world or session', () => {
  for (const key of ['actorId', 'worldId', 'sessionId']) {
    let source = { actorId: 'ada', worldId: 0, sessionId: 'run-a' };
    let show;
    const session = MenuSessionHost.create({
      scope: () => source,
      claimChampion: () => true,
      openChampion: () => assert.fail('The stale champion result must not open')
    }, views, callback => { show = callback; });
    session.scheduleChampion();
    source = { ...source, [key]: 'changed' };
    show();
  }
});

test('deletion warning only advances with the live ticket and never executes delete', async () => {
  const warning = { kind: 'world', label: 'World 2', ticketId: 'ticket-a', consequences: 'World 1 stays safe.' };
  const h = harness('start.delete.warning', warning);
  assert.equal((await h.dispatch('verify', 'ticket-old')).status, 'rejected');
  assert.equal((await h.dispatch('delete', 'ticket-a')).status, 'rejected');
  assert.equal((await h.dispatch('verify', 'ticket-a')).status, 'ok');
  assert.equal(h.calls[0].type, 'verify');
  assert.equal(h.calls[1].pageId, 'start.delete.verify');
});

test('deletion dispatch only submits the still-live ticket and typed phrase once', async () => {
  const h = harness('start.delete.verify', { kind: 'world', ticketId: 'ticket-a', phrase: 'DELETE WORLD 2' },
    { ticketId: 'ticket-a' });
  let resolve;
  h.setResult(new Promise(done => { resolve = done; }));
  const first = h.dispatch('delete', 'ticket-a', { phrase: 'DELETE WORLD 2' });
  assert.equal((await h.dispatch('delete', 'ticket-a', { phrase: 'DELETE WORLD 2' })).status, 'busy');
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.calls[0], {
    type: 'delete', targetId: 'ticket-a', params: { ticketId: 'ticket-a' }, values: { phrase: 'DELETE WORLD 2' }
  });
  resolve({ status: 'ok' });
  await first;
});

test('file validation is separate from save replacement and application errors survive dispatch', async () => {
  const h = harness('settings.saves.import', {});
  assert.equal((await h.dispatch('checkFile', undefined, { code: 'file' })).status, 'ok');
  assert.equal(h.calls[0].type, 'checkFile');
  assert.equal(h.calls[0].values.code, 'file');
  h.setResult({ status: 'rejected', reason: 'Invalid save' });
  assert.equal((await h.dispatch('load', '', { code: 'invalid' })).reason, 'Invalid save');
  assert.equal(h.calls[1].type, 'load');
});

test('settings keep preference adjustments available in practice and hide save actions', async () => {
  const h = harness('settings', { practice: true, sound: { mu: true, fx: true }, units: 'metric', reveal: [] });
  assert.equal((await h.dispatch('saves')).status, 'rejected');
  assert.equal((await h.dispatch('preference', 'metric', { units: 'metric' })).status, 'ok');
  assert.equal((await h.dispatch('preference', 'muVolume', { muVolume: '35' })).status, 'ok');
  assert.equal((await h.dispatch('preference', 'forged', { forged: '99' })).status, 'rejected');
  assert.equal(h.calls.length, 2);
});

test('offline status and practice options expose only offered actions', async () => {
  const offline = harness('settings.offline', { show: true, disabled: true, title: 'Downloading', note: 'Keep open', label: 'Downloading…' });
  assert.equal((await offline.dispatch('download')).status, 'rejected');
  assert.equal((await offline.dispatch('offlineHelp')).status, 'ok');
  const practice = harness('dev.practice.options', { id: 'fishing', label: 'Fishing', options: [] });
  assert.equal((await practice.dispatch('practiceStart', 'other')).status, 'rejected');
  assert.equal((await practice.dispatch('practiceStart', 'fishing')).status, 'ok');
});

const settingsData = {
  practice: false, units: 'metric', sound: { mu: true, fx: false, muVolume: 45, fxVolume: 70 },
  reveal: [
    { id: 'radius', label: 'Reveal radius', min: 16, max: 64, value: 32, unit: ' px' },
    { id: 'transparency', label: 'Obstruction transparency', min: 0, max: 95, value: 80, unit: '%' }
  ],
  frameTiming: true
};

test('settings separate native preferences from session and diagnostics rows', async () => {
  const h = harness('settings', settingsData);
  const {form, rows, actions} = views.view('settings', settingsData);
  assert.equal(actions, undefined);
  assert.equal(form.layout, 'settings');
  assert.deepEqual(form.groups.map(group => group.label), ['Sound', 'Environment', 'Character visibility']);
  assert.deepEqual(form.fields.filter(field => field.group === 'environment')
    .map(({id,type,value}) => [id,type,value]), [
    ['brighterNights','checkbox',false], ['reducedEffects','checkbox',false]
  ]);
  assert.deepEqual(rows.map(row => [row.id, row.group]), [
    ['saves', 'Session'], ['offline', 'Session'], ['characters', 'Session'], ['frame-report', 'Diagnostics']
  ]);
  assert.equal((await h.dispatch('preference', 'imperial', { units: 'metric' })).status, 'rejected');
  assert.equal((await h.dispatch('preference', 'radius', { radius: '65' })).status, 'rejected');
  assert.equal((await h.dispatch('preference', 'mu', { mu: true })).status, 'ok');
  assert.equal(h.calls.length, 0, 'A repeated toggle value must not reverse the current state');
  assert.equal((await h.dispatch('preference', 'mu', { mu: false })).status, 'ok');
  assert.deepEqual(h.calls[0].values, { mu: false });
  assert.equal((await h.dispatch('saves', 'saves')).status, 'ok');
  assert.equal(h.calls[1].pageId, 'settings.saves');
});

function formDOM() {
  const document = { createElement: tag => new Element(tag) };
  class Element extends EventTarget {
    constructor(tag) {
      super();
      this.tagName = tag.toUpperCase();
      this.ownerDocument = document;
      this.children = [];
      this.dataset = {};
      this.style = {};
      this.attributes = new Map();
      this.value = '';
    }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    getAttribute(name) { return this.attributes.get(name); }
    get options() { return this.children; }
  }
  const root = document.createElement('div');
  function find(match, node = root) {
    if (match(node)) return node;
    for (const child of node.children) {
      const result = find(match, child);
      if (result) return result;
    }
  }
  return {root,find};
}

test('mounted native preferences keep associated labels, current units and live values', async () => {
  const dom = formDOM();
  const data = { ...settingsData, sound: { ...settingsData.sound }, reveal: settingsData.reveal.map(control => ({ ...control })) };
  const changes = [];
  let workspace;
  workspace = MenuSessionForms.create('settings', {}, () => views.view('settings', data).form,
    { changed: () => workspace.update() }, (id, target, values) => {
      changes.push([id, target, values]);
      const reveal = data.reveal.find(control => control.id === target);
      if (Object.hasOwn(data.sound, target)) data.sound[target] = values[target];
      else if (reveal) reveal.value = values[target];
      else data.units = target;
      return {status:'ok'};
    });
  workspace.mount(dom.root);
  const units = dom.find(node => node.dataset.sessionField === 'units');
  const volume = dom.find(node => node.dataset.sessionField === 'muVolume');
  const toggle = dom.find(node => node.dataset.sessionField === 'mu');
  const visibleValue = field => dom.find(node => node.children.includes(field)).children.at(-1).textContent;
  assert.equal(units.value, 'metric');
  assert.equal(units.options.find(option => option.value === units.value).textContent, 'Grams and kilograms');
  assert.equal(dom.find(node => node.htmlFor === volume.id).textContent, 'Music volume');
  assert.equal(toggle.checked, true);
  assert.equal(visibleValue(toggle), 'On');
  const sliderCases = [
    ['muVolume', '45%', '44', '44%'],
    ['fxVolume', '70%', '69', '69%'],
    ['radius', '32 px', '33', '33 px'],
    ['transparency', '80%', '79', '79%']
  ];
  for (const [id, initial, next, spoken] of sliderCases) {
    const slider = dom.find(node => node.dataset.sessionField === id);
    assert.equal(visibleValue(slider), initial);
    assert.equal(slider.getAttribute('aria-valuetext'), initial);
    slider.value = next;
    slider.dispatchEvent(new Event('input'));
    assert.equal(visibleValue(slider), spoken);
    assert.equal(slider.getAttribute('aria-valuetext'), spoken);
  }
  toggle.checked = false;
  toggle.dispatchEvent(new Event('input'));
  units.value = 'imperial';
  units.dispatchEvent(new Event('input'));
  await Promise.resolve();
  assert.deepEqual(changes.map(([id,target]) => [id,target]), [
    ...sliderCases.map(([id]) => ['session.preference', id]),
    ['session.preference','mu'], ['session.preference','imperial']
  ]);
  assert.equal(visibleValue(toggle), 'Off');
  assert.equal(units.value, 'imperial');
  assert.equal(dom.find(node => node.dataset.sessionField === 'muVolume'), volume);
});

test('creation, practice and recovery forms place native controls on labelled rows', () => {
  const forms = [
    views.view('start.character', { role: 'Main character', paths: [{id:'mage',label:'Mage'}] }).form,
    views.view('start.appearance', { body:0, skinTone:'standard', hairstyle:'short', hc:0,
      skinTones:[{id:'standard',label:'Standard'}], hairstyles:{0:[{id:'short',label:'Short'}]},
      hairColors:[{id:0,label:'Brown'}] }).form,
    views.view('settings.saves.import', {}).form,
    views.view('settings.saves.code', {code:'a2VlcA=='}).form,
    views.view('start.delete.verify', {kind:'world',phrase:'DELETE WORLD 1',ticketId:'1'}).form,
    views.view('dev.practice', {groups:[]}).form,
    views.view('dev.practice.options', {id:'fishing',label:'Fishing',options:[
      {id:'weather',label:'Weather',choices:[{id:'calm',label:'Calm'}]}
    ]}).form
  ];
  for (const form of forms) {
    const dom = formDOM();
    const workspace = MenuSessionForms.create('session', {}, () => form, {preview: () => () => {}}, () => {});
    workspace.mount(dom.root);
    for (const field of form.fields) {
      const control = dom.find(node => node.dataset.sessionField === field.id);
      if (field.type === 'buttons') {
        assert.equal(control.tagName, 'FIELDSET');
        assert.equal(control.children[0].textContent, field.label);
        assert.deepEqual(control.children[1].children.map(button => button.textContent),
          field.choices.map(choice => choice.label));
        continue;
      }
      const row = dom.find(node => node.children.includes(control));
      assert.equal(row.dataset.sessionControl, field.type);
      assert.equal(row.children[0].htmlFor, control.id);
      assert.equal(row.children[0].textContent, field.label);
    }
    if (form.preview) {
      const preview = dom.find(node => node.className === 'menu-session-preview');
      assert.equal(preview.children[0].tagName, 'CANVAS');
      assert.equal(preview.children[1].getAttribute('role'), 'status');
    }
    if (form.file) {
      const picker = dom.find(node => node.dataset.sessionControl === 'file');
      assert.equal(picker.children[0].htmlFor, picker.children[1].id);
    }
    workspace.dispose();
  }
});

test('the offline workspace retains its progress node and updates verified bytes', () => {
  const dom = formDOM();
  let offline = { title:'Downloading offline copy', show:true, disabled:true, busy:true, bytes:1024, total:3072 };
  const workspace = MenuSessionForms.create('offline', {},
    () => views.view('settings.offline', offline).form, {}, () => {});
  workspace.mount(dom.root);
  const progress = dom.find(node => node.tagName === 'PROGRESS');
  assert.equal(progress.value, 1024);
  assert.equal(progress.getAttribute('aria-label'), 'Offline download progress');
  assert.equal(progress.hidden, false);
  offline = { ...offline, title:'Ready for offline play', show:false, busy:false, bytes:3072 };
  workspace.update();
  assert.equal(dom.find(node => node.tagName === 'PROGRESS'), progress);
  assert.equal(progress.value, progress.max);
  assert.equal(progress.hidden, true);
  assert.equal(dom.find(node => 'sessionOfflineStatus' in node.dataset).textContent, 'Ready for offline play');
});

test('title class buttons keep the chosen draft through suspension and ignore inactive clicks', () => {
  const dom = formDOM();
  const details = views.view('start.character', {
    worldLabel: 'World 2', role: 'Main character',
    paths: ['Warrior', 'Thief', 'Crafter', 'Mage'].map(label => ({id: label.toLowerCase(), label}))
  });
  let refreshes = 0;
  const workspace = MenuSessionForms.create('session', {}, () => details.form, {
    changed: () => { refreshes++; }
  }, () => {});
  workspace.mount(dom.root);
  assert.equal(details.summary, 'World 2 · Main character');
  assert.equal(workspace.read().path, '');
  const group = dom.find(node => node.dataset.sessionField === 'path');
  const buttons = group.children[1].children;
  assert.deepEqual(buttons.map(button => button.textContent), ['Warrior', 'Thief', 'Crafter', 'Mage']);
  buttons[3].dispatchEvent(new Event('click'));
  assert.equal(workspace.read().path, 'mage');
  assert.equal(buttons[3].getAttribute('aria-pressed'), 'true');
  assert.equal(workspace.requestExit().status, 'confirm');
  workspace.suspend();
  buttons[0].dispatchEvent(new Event('click'));
  workspace.resume();
  assert.equal(workspace.read().path, 'mage');
  assert.equal(refreshes, 1);
  workspace.dispose();
  buttons[0].dispatchEvent(new Event('click'));
  assert.equal(refreshes, 1);
});

test('Practice groups start collapsed after the first and search restores manual groups when cleared', async () => {
  let filter = '', current = true;
  const groups = [
    { id:'water', label:'Field and water', scenarios:[{ id:'fish', label:'Fishing' }] },
    { id:'sql', label:'Open SQL', scenarios:[{ id:'lab', label:'Sandbox' }, { id:'plan', label:'Query plan' }] }
  ];
  const entry = {pageId:'dev.practice',instanceId:1};
  const model = views.view('dev.practice',{groups});
  const refreshes = [], routes = [];
  const host = { read:() => model, isCurrent:() => current, changed:frame => refreshes.push(frame),
    route: (...args) => (routes.push(args), {status:'ok'}) };
  const provider = MenuSession.create(host, { create: () => ({ update() {}, read:() => ({filter}) }) });
  const rows = () => provider.view(entry).rows.map(row => [row.id,row.expanded]);
  const dispatch = (action,target) => provider.dispatch('session.'+action,target,entry);
  assert.deepEqual(rows(),[['water',true],['fish',undefined],['sql',false]]);
  assert.equal((await dispatch('scenario','lab')).status,'rejected');
  current = false;
  assert.equal((await dispatch('practiceGroup','sql')).status,'rejected');
  current = true;
  assert.equal((await dispatch('practiceGroup','sql')).status,'ok');
  assert.equal((await dispatch('practiceGroup','water')).status,'ok');
  assert.equal(refreshes.length,2);
  filter = 'fishing';
  assert.deepEqual(rows(),[['water',true],['fish',undefined]]);
  assert.equal((await dispatch('practiceGroup','water')).status,'rejected');
  filter = 'open sql';
  assert.deepEqual(rows(),[['sql',true],['lab',undefined],['plan',undefined]]);
  assert.equal((await dispatch('scenario','lab')).status,'ok');
  assert.equal(routes[0][0].params.targetId,'lab');
  filter = '';
  assert.deepEqual(rows(),[['water',false],['sql',true],['lab',undefined],['plan',undefined]]);
  filter = 'does not exist';
  assert.equal(provider.view(entry).message,'No matching activities.');
});

test('mounted Settings keeps the latest device save success or failure in a stable status region', () => {
  let saveStatus = {text:'Saved on this device at 2:14 PM.',failed:false};
  const dom = formDOM();
  const workspace = MenuSessionForms.create('session', {}, () => ({saveStatus,fields:[]}), {}, () => {});
  workspace.mount(dom.root);
  const status = dom.find(node => node.className === 'menu-session-save-status');
  assert.equal(status.getAttribute('role'),'status');
  assert.match(status.textContent,/2:14 PM/);
  saveStatus = {text:'Progress could not be saved. Back up your save before closing.',failed:true};
  workspace.update();
  assert.match(status.className,/save-error/);
  assert.match(status.textContent,/could not be saved/);
  saveStatus = {text:'Saved on this device at 2:15 PM.',failed:false};
  workspace.update();
  assert.equal(dom.find(node => node.className === 'menu-session-save-status'),status);
  assert.match(status.textContent,/2:15 PM/);
});
