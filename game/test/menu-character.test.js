
const assert = require('node:assert/strict');
const test = require('node:test');
const MenuCharacter = require('../src/menu_character');
const MenuRegistry = require('../src/menu_registry');

test('point rows preview a draft immediately without spending or changing a retraining rank', () => {
  const model = { rows: [{ id: 'swords', label: 'Swordsmanship', count: 32, points: { staged: 2 },
    group: 'Combat', note: 'Cap 50' }], pointBudget: { skills: 1, attributes: 2 }, inlinePoints: true };
  const menu = MenuCharacter.create({ readCharacter: () => model });
  const entry = { pageId: 'character', section: 'skills', instanceId: 1 };
  const view = menu.view(entry);
  assert.equal(view.collapsibleGroups, true);
  assert.deepEqual(view.pointBudget, { skills: 1, attributes: 2 });
  assert.equal(view.rows[0].count, 34);
  assert.equal(view.rows[0].note, '+2');
  assert.equal(model.rows[0].count, 32);
  model.rows[0].points.staged = 0;
  assert.equal(menu.view(entry).rows[0].count, 32);
  model.rows[0].points.staged = 1;
  model.retraining = true;
  assert.equal(menu.view(entry).rows[0].count, 32);
  assert.equal(menu.view(entry).pointBudget, undefined);
});

test('Character retains real source identity through inspection and revalidates point commands', () => {
  const calls = [];
  const spend = { id: 'spend', operation: 'points.stage', label: 'Add point', ref: { id: 'arms', amount: 1 } };
  const record = { id: 'arms', label: 'Arms', count: 30, actions: [spend] };
  const host = {
    available: () => true,
    readCharacter: section => ({ rows: section === 'skills' ? [record] : [] }),
    guardCharacter: () => ({ status: 'confirm', key: 'draft', reason: 'Discard point changes?' }),
    route: intent => { calls.push(intent); return { status: 'ok' }; },
    execute: intent => { calls.push(intent); return { status: 'ok' }; }
  };
  const menu = MenuCharacter.create(host);
  const entry = { pageId: 'character', section: 'skills' };
  assert.equal(menu.view(entry).rows[0].count, 30);
  menu.dispatch('character.inspect', 'arms', entry);
  const detail = { ...calls.pop() };
  assert.equal(menu.view(detail).title, 'Arms');
  menu.dispatch('character.command', 'spend', detail);
  assert.deepEqual(calls.pop(), {
    type: 'character.command', operation: 'points.stage', ref: { id: 'arms', amount: 1 },
    section: 'skills', recordId: 'arms', returnFocusId: 'spend'
  });
  spend.reason = 'No points available';
  assert.equal(menu.view(detail).dock.actions[0].enabled, false);
  assert.equal(menu.dispatch('character.command', 'spend', detail).reason, spend.reason);
  spend.operation = 'unknown';
  assert.equal(menu.view(detail).dock, undefined);
  assert.equal(menu.pages[0].exitPolicy.guard(entry, {}).status, 'confirm');
});

test('inline points and a two-rank retraining form dispatch guarded draft commands', () => {
  const commands = [];
  const row = id => ({ id, label:id, count:40, points:{max:10,staged:0}, actions:[
    {id:'add-point',label:'Add point',operation:'points.stage',ref:{id,amount:1}}
  ] });
  const model = { rows:[row('magery'),row('alchemy')], inlinePoints:true };
  const menu = MenuCharacter.create({
    available:()=>true, readCharacter:()=>model,
    route:intent=>commands.push(intent), execute:intent=>{commands.push(intent);return {status:'ok'};}
  });
  const entry = {pageId:'character',section:'skills',instanceId:1};
  const plus = menu.view(entry).rows[0].inlineActions[0];
  assert.equal(menu.dispatch(plus.id,plus.targetId,entry).status,'ok');
  assert.deepEqual(commands.pop().ref,{id:'magery',amount:1});
  model.rows[0].actions[0].reason = 'No unspent points';
  assert.equal(menu.dispatch(plus.id,plus.targetId,entry).status,'rejected');
  model.retraining = true;
  menu.dispatch('character.batch',null,entry);
  const batch = {...commands.pop(),instanceId:2};
  const view = menu.view(batch);
  const document = {createElement:()=>({append(){}})};
  view.workspace.mount({ownerDocument:document,append(){}});
  const {inputs} = view.workspace;
  inputs.get('magery').valueAsNumber = 2;
  inputs.get('alchemy').valueAsNumber = 3;
  assert.equal(menu.dispatch('character.command','batch-reclaim',batch).status,'ok');
  assert.deepEqual(commands.pop().ref.values,{magery:2,alchemy:3});
  inputs.get('alchemy').valueAsNumber = -1;
  assert.equal(menu.dispatch('character.command','batch-reclaim',batch).status,'rejected');
  assert.equal(commands.length,0);
});

test('point projection uses real quote data and keeps confirmation separate from the draft', () => {
  const { fixtureCharacter } = require('./browser/progression-fixture');
  const DevelopmentPresentation = require('../src/development_presentation');
  const character = fixtureCharacter({ name: 'Mara' }, { level: 5 });
  const model = DevelopmentPresentation.points(character, { mode: 'stats', changes: { dex: 1 }, context: { actorId: character.uid, worldId: 0, inventoryRevision: 0 } });
  assert.equal(model.canApply, true);
  const record = MenuCharacter.pointRecords(model, { label: id => id, previewEffects: ['Health rises'] });
  assert.notEqual(record.review.confirm.ref.quoteToken, undefined);
  assert.match(record.review.details, /dex · \d+ → \d+/);
  assert.match(record.review.details, /Health rises/);
  const calls = [];
  const menu = MenuCharacter.create({
    available: () => true, readCharacter: () => record,
    route: intent => { calls.push(intent); return { status: 'ok' }; },
    execute: intent => { calls.push(intent); return { status: 'ok' }; }
  });
  const root = { pageId: 'character', section: 'attributes' };
  assert.equal(menu.dispatch('character.review', null, root).status, 'ok');
  const preview = calls.pop();
  assert.equal(menu.view(preview).dock.actions[0].label, 'Confirm');
  assert.equal(menu.dispatch('character.command', 'confirm', preview).status, 'ok');
  assert.equal(calls.pop().ref.quoteToken, model.quote.quoteToken);
});

function setup() {
  const calls = [];
  const model = {
    preferredDiscipline: 'archery',
    rows: [
      { id: 'action-slot-2', label: 'Slot 3', slot: 2 },
      { id: 'archery.pinning-shot', label: 'Pinning Shot', discipline: 'archery', actions: [
        { id: 'slot-2', label: 'Assign to slot 3', operation: 'technique.assign',
          ref: { id: 'archery.pinning-shot', slot: 2 }, reason: 'Requires 60 Archery.' }
      ] },
      { id: 'hide', label: 'Hide', discipline: 'utility' }
    ],
    actions: [{ id: 'supply-draught', label: 'Draught', operation: 'technique.supply', ref: 'draught' }]
  };
  const host = {
    readCharacter: () => model, available: () => true,
    route: (intent, entry) => calls.push({ intent, entry }),
    execute: (intent, entry) => calls.push({ intent, entry })
  };
  const character = MenuCharacter.create(host);
  return { character, model, calls };
}

test('Character declares a slot-specific registered picker and offers only its current discipline', () => {
  const { character, calls } = setup();
  const registry = MenuRegistry.create();
  character.pages.forEach(registry.register);
  registry.validate();
  const root = { pageId: 'character', section: 'techniques' };
  assert.equal(character.view(root).rows[0].actionId, 'character.loadout');
  character.dispatch('character.loadout', 'action-slot-2', root);
  const { intent } = calls.pop();
  assert.deepEqual(intent, { type: 'push', pageId: 'character.loadout', section: 'archery', params: { slot: 2 } });
  const picker = { pageId: intent.pageId, section: intent.section, params: intent.params };
  assert.equal(registry.get(picker.pageId).availability(picker), true);
  assert.equal(registry.get(picker.pageId).availability({ ...picker, params: { slot: 4 } }), false);
  assert.deepEqual(character.view(picker).rows.map(row => row.id), ['archery.pinning-shot']);
  assert.equal(character.dispatch('character.inspect', 'hide', picker).status, 'rejected');
  character.dispatch('character.inspect', 'archery.pinning-shot', picker);
  assert.deepEqual(calls.pop().intent.params, { sourceSection: 'techniques', recordId: 'archery.pinning-shot', slot: 2 });
  character.dispatch('character.loadoutSection', 'utility', picker);
  assert.deepEqual(calls.pop().intent, { type: 'section', section: 'utility' });
});

test('Character rechecks live slot qualifications and passes typed supply preferences', () => {
  const { character, model, calls } = setup();
  const page = { pageId: 'character.detail',
    params: { sourceSection: 'techniques', slot: 2, recordId: 'archery.pinning-shot' } };
  const command = model.rows[1].actions[0];
  assert.equal(character.view(page).dock.actions[0].enabled, false);
  assert.equal(character.dispatch('character.command', 'slot-2', page).reason, 'Requires 60 Archery.');
  assert.deepEqual(calls, []);
  delete command.reason;
  character.dispatch('character.command', 'slot-2', page);
  assert.deepEqual(calls.pop().intent, { type: 'character.command', operation: 'technique.assign',
    section: 'techniques', ref: command.ref, recordId: 'archery.pinning-shot', returnFocusId: 'slot-2' });
  character.dispatch('character.command', 'supply-draught', { pageId: 'character', section: 'techniques' });
  assert.equal(calls[0].intent.operation, 'technique.supply');
  assert.equal(calls[0].intent.ref, 'draught');
});
