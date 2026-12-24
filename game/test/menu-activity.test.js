const assert = require('node:assert/strict');
const { test } = require('node:test');
const Dojo = require('../src/dojo');
const Tournament = require('../src/menu_activity_dojo');
const Activity = require('../src/menu_activity_host');
const Games = require('../src/menu_activity_games');
const Registry = require('../src/menu_registry');

test('a changed destination, frame or scope rejects a displayed return action', () => {
  let scope = { actorId: 'actor', worldId: 'world', sessionId: 'session' };
  let frame;
  let revision = 'port';
  const commands = [];
  const host = Activity.create({
    scope: () => scope,
    shell: () => ({
      current: () => frame,
      open: entry => {
        frame = { ...scope, ...entry, instanceId: 1 };
        return { status: 'ok' };
      }
    }),
    readers: {
      'dungeon.interaction': () => ({
        contextId: 'floor:pad',
        title: 'Return pad',
        actions: [{ id: 'dungeon.return', revision }]
      })
    },
    commands: {
      'dungeon.return': (subject, destination) => {
        commands.push([subject, destination]);
        return { status: 'ok' };
      }
    }
  });
  const provider = host.providers[0].create();
  const registry = Registry.create();
  provider.pages.forEach(registry.register);
  registry.validate();

  assert.equal(host.open('dungeon.interaction', 'pad').status, 'ok');
  const entry = frame;
  const target = provider.view(frame).dock.actions[0].targetId;
  revision = 'harbor';
  assert.equal(provider.dispatch('dungeon.return', target, entry).status, 'rejected');
  const fresh = provider.view(frame).dock.actions[0].targetId;
  assert.equal(provider.dispatch('dungeon.return', fresh, { ...entry, instanceId: 2 }).status, 'rejected');
  assert.equal(provider.dispatch('dungeon.return', fresh, entry).status, 'ok');
  scope = { ...scope, actorId: 'new-actor' };
  assert.equal(provider.dispatch('dungeon.return', fresh, entry).status, 'rejected');
  assert.deepEqual(commands, [['pad', 'harbor']]);
});

test('short Dojo entries use world-visible sheets while practice and populated boards retain room', () => {
  const scope = { actorId: 'actor', worldId: 'world', sessionId: 'session' };
  const facts = { contextId: 'hall' };
  const board = { contextId: 'hall', region: 1, gold: 25 };
  let bracket;
  const readers = Object.fromEntries(Tournament.pages.map(({ id }) => [id, () => facts]));
  readers['dojo.tournament'] = () => Tournament.readBoard({ ...board, bracket });
  const provider = Activity.create({ readers, scope: () => scope }).providers[0].create();
  const view = pageId => provider.view({ ...scope, pageId, params: { contextId: 'hall' } });
  for (const page of ['dojo.controls', 'dojo.training', 'dojo.dialogue', 'dojo.rank', 'dojo.result', 'dojo.tournament']) {
    assert.equal(view(page).layout, 'sheet', page);
    assert.equal(view(page).surface, 'conversation', page);
  }
  assert.match(view('dojo.tournament').dock.actions[0].label, /25 gold/);
  bracket = Dojo.enterBracket({ name: 'Reader', gold: 25 }, 1, () => 0.5);
  assert.match(view('dojo.tournament').details, /Your next bout/);
  for (const page of ['dojo.note', 'dojo.advancement', 'dojo.practice', 'dojo.tournament']) {
    assert.equal(view(page).layout, undefined, page);
    assert.equal(view(page).surface, undefined, page);
  }
});

test('the board displays the real fee and reveals only reached bracket rounds', () => {
  const actor = { name: 'Reader', gold: 25 };
  const input = { contextId: 'hall', region: 1, gold: actor.gold };
  assert.equal(Tournament.readBoard({ ...input, gold: 24 }).actions[0].reason, 'You need 25 gold.');
  const bracket = Dojo.enterBracket(actor, 1, () => 0.5);
  const opening = Tournament.readBoard({ ...input, bracket });
  assert.equal(opening.rows.length, 8);
  assert.equal(opening.rows[0].note, 'Your next bout');
  assert.equal(opening.actions[0].id, 'dojo.continue');
  bracket.round++;
  const continued = Tournament.readBoard({ ...input, bracket });
  assert.equal(continued.rows.length, 12);
  assert.equal(continued.rows[0].note, 'Reader advances');
  assert.equal(continued.actions[0].revision, 1);
  assert.equal(Tournament.readBoard({ ...input, region: 2, bracket }).actions[0].reason,
    'You have an active bracket at another dojo.');
});


test('loose drops vary by corpse, keep reachable centers and preserve partial positions', () => {
  const {satchelFor, liveParts, readLoot} = require('../src/menu_activity_loot');
  let seed=137;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const count of [1,2,4,5,8,10,12,16,22]) {
    for(let run=0;run<25;run++){
      const body={}, parts=Array.from({length:count},(_,index)=>({k:'mat',t:index,n:index+2}));
      const bag=satchelFor(body,parts,rng);
      assert.notDeepEqual(satchelFor({},parts,rng).points,bag.points);
      const {points,size}=bag;
      for (const p of points) {
        assert.ok(p.x>0 && p.x<100 && p.y>0 && p.y<100);
        for(const q of points)if(p!==q)assert.ok(Math.hypot((p.x-q.x)*[2,2.12,2.16][size],
          (p.y-q.y)*[.76,1.11,1.45][size])>p.hit/2+3,'no icon center is covered');
      }
      const snapshot=structuredClone(points);
      const claim={L:parts};
      assert.ok(liveParts(claim,structuredClone(parts)));
      assert.ok(!liveParts(claim,[{...parts[0],n:999},...parts.slice(1)]));
      const input={contextId:4,title:'Wharf Rat',revision:'one',satchel:bag,parts:parts.map(p=>({
        label:'Drop '+p.t,count:p.n,detail:'Crafting material'
      }))};
      const initial=readLoot(input);
      assert.equal(initial.rows.length,count);
      assert.equal(initial.message,undefined);
      assert.deepEqual(initial.actions,[]);
      assert.ok(initial.rows.every(row=>row.action.id==='loot.take'&&!row.selected));
      assert.equal(readLoot(input,0),null);
      const selected=readLoot({...input,selected:0});
      assert.equal(selected.message,'Drop 0 · Crafting material');
      assert.equal(selected.rows.filter(r=>r.selected).length,1);
      parts[0].taken=true;
      const rest=parts.slice(1);
      assert.ok(liveParts(claim,rest));
      assert.equal(satchelFor(body,rest,rng),bag);
      assert.deepEqual(bag.points,snapshot);
    }
  }
});

test('a refreshed loot list cannot apply a previous part index to a different item', () => {
  const { readLoot } = require('../src/menu_activity_loot');
  let frame;
  let revision = 1;
  const scope = { actorId: 'actor', worldId: 'world', sessionId: 'session' };
  const picked = [];
  const activity = Activity.create({
    scope: () => scope,
    shell: () => ({ current: () => frame, open: entry => {
      frame = { ...entry, ...scope, instanceId: 1 };
      return { status: 'ok' };
    } }),
    readers: { loot: subject => readLoot({ contextId: subject, title: 'Wolf', revision,
      parts: [{ label: revision === 1 ? 'Meat' : 'Hide' }] }) },
    commands: { 'loot.take': (subject, rev, index) => {
      picked.push([subject, rev, index]);
      return { status: 'ok' };
    } }
  });
  activity.open('loot', 'wolf-1');
  const provider = activity.providers[0].create();
  const [first] = provider.view(frame).rows;
  revision++;
  const [fresh] = provider.view(frame).rows;
  assert.equal(provider.dispatch('loot.take', first.id, frame).status, 'rejected');
  assert.equal(provider.dispatch('loot.take', fresh.id, frame).status, 'ok');
  assert.deepEqual(picked, [['wolf-1', 2, 0]]);
});

test('Combat Details exposes the comparison immediately and only corpse loot folds the SQL review', () => {
  const { feedbackWorkspace } = require('../src/menu_activity_loot');
  const document = { createElement(tag) {
    return { tag, ownerDocument: document, children: [], append(...items) { this.children.push(...items); },
      setAttribute() {}, addEventListener() {} };
  } };
  const victory = { power: .85, comparison: { message: 'Check the order.' }, compareOpen: true };
  for (const loot of [false, true]) {
    const slot = document.createElement('div');
    const view = feedbackWorkspace('fight', victory, loot ? { collapseForLoot: true } : undefined);
    view.mount(slot);
    const [region] = slot.children;
    const review = view.reviewSlot();
    if (loot) {
      assert.equal(review, region.children[0]);
      assert.equal(review.tag, 'details');
      assert.equal(review.children[0].tag, 'summary');
      assert.ok(!review.open);
    } else {
      assert.equal(review, undefined);
      assert.equal(region.children[0].className, 'query-power');
    }
    const comparison = (review ?? region).children.at(-1);
    assert.equal(comparison.className, 'query-disclosure');
    assert.equal(comparison.open, true);
  }
});

test('loot inspection projects comparison and preserves the guarded take action', () => {
  const { pages, readLoot } = require('../src/menu_activity_loot');
  const equipment = { comparison: { key: 'mitigation', rows: [{ label: 'Magical damage' }] }, breakdown: [] };
  const parts = [{ label: 'Shield', inspect: true, equipment, details: 'Weight 3 kg', takeReason: 'This loot has expired.' }];
  const loot = { contextId: 'body', title: 'Wolf', revision: 5, expired: true, parts };
  const item = readLoot(loot, 0);
  assert.equal(pages.find(page => page.id === 'loot.item').workspace, true);
  assert.ok(item.workspaceId);
  assert.equal(item.equipment, equipment);
  assert.equal(item.details, 'Weight 3 kg');
  assert.deepEqual(item.actions, [{ id: 'loot.take', target: 0, revision: 5, reason: 'This loot has expired.' }]);
  assert.equal(readLoot(loot).workspaceId, undefined);
  assert.equal(readLoot({ ...loot, parts: [{ ...parts[0], taken: true }] }, 0), null);
});

test('boat quotes distinguish hulls and recheck available berths in charter review', () => {
  const { readOffer } = require('../src/menu_activity_boats');
  const input = { dock: { id: 'pier' }, gold: 600, charterOffered: true,
    countBerths: hull => hull === 'coastal-skiff' ? 1 : 0, formatWeight: mg => mg / 1000000 + ' kg' };
  const seller = readOffer('boats.seller', input);
  const {classes} = require('../src/personal_boats');
  assert.equal(seller.listKind, 'catalogue');
  assert.deepEqual(seller.rows.map(row => [row.action.id, row.action.target, row.price]),
    classes.map(model => ['boats.buy', model.id, model.price]));
  assert.equal(seller.rows.find(row => row.action.target === 'coastal-skiff').action.reason, undefined);
  assert.equal(seller.rows.find(row => row.action.target === 'riverboat').action.reason, 'No berth is free for this boat.');
  assert.deepEqual(seller.actions.map(action => action.id), ['boats.reviewCharter']);
  const unaffordable = readOffer('boats.seller', { ...input, gold: 599 });
  const skiff = unaffordable.rows.find(row => row.action.target === 'coastal-skiff');
  assert.equal(skiff.price, 600);
  assert.equal(skiff.action.reason, 'Not enough gold.');
  assert.equal(readOffer('boats.charter', { ...input, charterOffered: false }), null);
  const finished = readOffer('boats.charter', { ...input, charterOffered: false, charterCompleted: true });
  assert.equal(finished.contextId, 'pier');
  assert.equal(finished.actions, undefined);
  assert.equal(readOffer('boats.charter', { ...input, countBerths: () => 0 }).actions[0].reason, 'No berth is free for this boat.');
});

test('roulette quotes are scoped to the turn, selection and affordable stake', () => {
  const { readWheel } = require('../src/menu_activity_games');
  const input = { contextId: 'wheel', turn: 7, gold: 9, baseStake: 4, choice: 'red' };
  const spin = view => view.actions.filter(action => action.id === 'games.wheelSpin');
  const model = readWheel(input);
  assert.equal(model.actions.filter(action => action.id === 'games.wheelSelect').length, 49);
  assert.deepEqual(model.actions.filter(action => action.id === 'games.wheelChip').map(action => action.target), [1, 2, 5]);
  const shown = spin(model);
  assert.deepEqual(shown.map(action => action.target), [1]);
  assert.equal(shown[0].reason, undefined);
  const quote = (overrides) => spin(readWheel({ ...input, ...overrides }))[0];
  assert.equal(quote({ multiplier: 5 }).reason, 'You need more carried gold.');
  assert.notEqual(shown[0].revision, quote({ multiplier: 2 }).revision);
  assert.notEqual(shown[0].revision, quote({ turn: 8 }).revision);
  assert.notEqual(shown[0].revision, quote({ choice: 'black' }).revision);
  for (const net of [140, -8, 0]) {
    const settled = { ...input, gold: 200 + net, result: { net } };
    const inMotion = readWheel({ ...settled, spinning: true });
    assert.equal(inMotion.balance.amount, 200);
    assert.ok(inMotion.actions.every(action => action.reason));
    assert.equal(readWheel(settled).balance.amount, 200 + net);
  }
});


test('Tavern entry choices use the conversation sheet and live hands use the full table', () => {
  const scope = { actorId: 'actor', worldId: 'world', sessionId: 'session' };
  const input = { contextId: 'tavern', turn: 7, gold: 9, baseStake: 4 };
  let hand;
  const host = Activity.create({
    scope: () => scope,
    readers: {
      'games.blackjack': () => Games.readBlackjack({ ...input, hand })
    },
    workspaces: { 'games.blackjack': (id, facts) => Games.blackjackWorkspace(id, facts.blackjack) }
  });
  const view = pageId => host.providers[0].create()
    .view({ ...scope, pageId, instanceId: 1, params: { contextId: input.contextId } });
  const sheet = view('games.blackjack');
  assert.equal(sheet.layout, 'sheet');
  assert.equal(sheet.surface, 'tavern');
  assert.equal(sheet.actionLayout, 'choices');
  assert.equal(sheet.dock, undefined);
  assert.ok(sheet.actions.some(action => action.enabled));
  assert.ok(sheet.actions.some(action => !action.enabled && action.reason));
  hand = { dl: [0, 49], me: [4, 8], bet: 5, over: false };
  const table = view('games.blackjack');
  assert.equal(table.layout, undefined);
  assert.equal(table.surface, 'blackjack-table');
  assert.match(table.details, /facedown card/);
  assert.ok(table.workspace);
  assert.deepEqual(table.dock.actions.map(action => action.label), ['Hit', 'Stand', 'Double']);
});

test('roulette felt sends visible choices and reveals only the committed pocket', async () => {
  class Element {
    children = [];
    dataset = {};
    attributes = {};
    isConnected = true;
    append(node) { this.children.push(node); }
    contains(node) { return this === node || this.children.some(child => child.contains(node)); }
    setAttribute(name, value) { this.attributes[name] = value; }
    getAttribute(name) { return this.attributes[name]; }
    closest() { return this.hiddenOrInert ? this : null; }
    addEventListener(type, callback) { this[type] = callback; }
    remove() { this.isConnected = false; }
  }
  const slot = new Element();
  slot.ownerDocument = { createElement: () => new Element() };
  const activation = [], reveals = [], finished = [];
  let disposed = 0;
  const workspace = Games.wheelWorkspace('wheel', {
    activate: (...args) => activation.push(args),
    finish: turn => finished.push(turn)
  }, {
    mount: () => ({ update: update => reveals.push(update), suspend() {}, resume() {}, dispose: () => disposed++ })
  });
  const input = { contextId: 3, turn: 0, gold: 100, baseStake: 2, choice: 'number:0' };
  const model = changes => Games.readWheel({ ...input, ...changes }).roulette;
  const update = changes => workspace.update(model(changes));
  update();
  workspace.mount(slot);
  const [root] = slot.children;
  const [stage, layout, chips] = root.children;
  const [wager, outcome] = stage.children[1].children;
  assert.equal(wager.textContent, '0 · 35:1');
  assert.equal(outcome.textContent, '\u00a0');
  assert.equal(chips.children[1].textContent, '4');
  assert.equal(chips.children[1].attributes['aria-label'], '4 gold');
  const [numbers, outside] = layout.children;
  assert.equal(numbers.children.length, 37);
  assert.equal(outside.children.length, 12);
  assert.equal(outside.children[0].textContent, 'Col 1');
  assert.equal(outside.children[0].attributes['aria-label'], 'Column 1, pays 2 to 1');
  assert.equal(reveals[0].pocket, null);
  const red = outside.children.find(control => control.dataset.rouletteBet === 'red');
  const touch = workspace.touchInput(model());
  assert.equal(touch.surface, root);
  assert.equal(touch.accepts(red), true);
  assert.equal(touch.accepts(chips.children[1]), true);
  assert.equal(touch.accepts(stage), false);
  assert.equal(touch.accepts(new Element()), false);
  red.disabled = true;
  assert.equal(touch.accepts(red), false);
  red.disabled = false;
  red.hiddenOrInert = true;
  assert.equal(touch.accepts(red), false);
  red.hiddenOrInert = false;
  red.isConnected = false;
  assert.equal(touch.accepts(red), false);
  red.isConnected = true;
  outside.children.splice(outside.children.indexOf(red), 1);
  assert.equal(touch.accepts(red), false);
  outside.children.push(red);
  update();
  assert.equal(workspace.touchInput(model()).identity, touch.identity);
  update({ multiplier: 2 });
  assert.equal(workspace.touchInput(model()), null);
  assert.notEqual(workspace.touchInput(model({ multiplier: 2 })).identity, touch.identity);
  workspace.suspend();
  assert.equal(workspace.touchInput(model({ multiplier: 2 })), null);
  workspace.resume();
  red.click();
  chips.children[1].click();
  assert.deepEqual(activation, [['games.wheelSelect', 'red', 0], ['games.wheelChip', 2, 0]]);
  const result = { pocket: 23, color: 'red', hit: true, net: 4 };
  update({ choice: 'red', multiplier: 2, turn: 1, spinning: true, result });
  assert.equal(red.attributes['aria-pressed'], 'true');
  assert.equal(workspace.touchInput(model({ choice: 'red', multiplier: 2, turn: 1, spinning: true, result })), null);
  assert.equal(touch.accepts(red), false);
  red.click();
  assert.equal(activation.length, 2);
  assert.equal(numbers.children[23].dataset.winning, undefined);
  assert.equal(reveals.at(-1).pocket, 23);
  assert.equal(reveals.at(-1).animate, true);
  assert.equal(outcome.textContent, 'Spinning…');
  reveals.at(-1).onFinish();
  await Promise.resolve();
  assert.deepEqual(finished, [1]);
  update({ choice: 'red', multiplier: 2, turn: 1, result });
  assert.equal(numbers.children[23].dataset.winning, 'true');
  assert.equal(reveals.at(-1).animate, false);
  assert.equal(outcome.textContent, '23 red · +4 gold');
  const callback = reveals.at(-1).onFinish;
  workspace.dispose();
  assert.equal(workspace.touchInput(model({ choice: 'red', multiplier: 2, turn: 1, result })), null);
  callback();
  await Promise.resolve();
  assert.deepEqual(finished, [1]);
  assert.equal(disposed, 1);
});

test('roulette commits the one selected wager before revealing and rolls back a failed save', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const game = fs.readFileSync(require.resolve('../src/game.js'), 'utf8');
  const casino = fs.readFileSync(require.resolve('../src/casino.js'), 'utf8');
  const start = game.indexOf('  function whSpin('), end = game.indexOf('\n  }', start);
  assert.ok(start >= 0 && end > start);
  let draws = 0, commits = 0, canSave = false;
  const actor = { gold: 100 };
  const session = { owner: actor, world: 1, r: 1, bb: 2, choice: 'number:0', multiplier: 2, turn: 0, net: 0 };
  const vmContext = vm.createContext({
    S: actor, A: { world: 1 }, WH: session, dayKey: () => 'today', toast: () => {},
    draw: () => { draws++; return 0; },
    farmCommit(change) {
      commits++;
      const before = structuredClone(actor);
      const result = change();
      if (canSave && result === true) return true;
      actor.gold = before.gold;
      if (before.wheel) actor.wheel = before.wheel;
      else delete actor.wheel;
      return 'Save failed.';
    }
  });
  const spin = vm.runInContext(casino + '\nHouse.seed(draw);\n(' + game.slice(start, end + 4) + ')', vmContext);
  assert.equal(spin({ m: 1, turn: 0 }), false);
  assert.equal(commits, 0);
  assert.equal(spin({ m: 2, turn: 0 }), 'Save failed.');
  assert.deepEqual(actor, { gold: 100 });
  assert.equal(session.result, undefined);
  assert.equal(session.turn, 0);
  canSave = true;
  assert.equal(spin({ m: 2, turn: 0 }), true);
  assert.equal(actor.gold, 240);
  assert.equal(actor.wheel.last.net, 140);
  assert.equal(actor.wheel.last.pocket, 0);
  assert.equal(session.result.pocket, 0);
  assert.equal(session.spinning, true);
  assert.equal(spin({ m: 2, turn: 0 }), false);
  assert.equal(spin({ m: 2, turn: 1 }), false);
  assert.equal(commits, 2);
  assert.equal(draws, 2);
});

test('Capital table details retain the field size, active tables and paid places', () => {
  const tableNote = '60 left · 10 tables · 6 paid · Table 1';
  const input = {
    contextId: 'capital', workspaceId: 'hand', hand: { sb: 10, bb: 20, pot: 30, over: true },
    number: 1, result: 'The hand is complete.', tableNote
  };
  const tournament = Games.readPoker({ ...input, tournament: true });
  assert.match(tournament.details, /60 left · 10 tables · 6 paid/);
  assert.match(tournament.details, /The hand is complete/);
  assert.ok(!tournament.tableHeader.includes(tableNote));
  const cash = Games.readPoker({ ...input, tableNote: 'Session 30 gold' });
  assert.ok(cash.tableHeader.includes('Session 30 gold'));
  assert.doesNotMatch(cash.details, /tables · 6 paid/);
  const readingPrompt = 'Join rehearsal to signals on their shared key.';
  const reading = Games.readPoker({ ...input, tournament: true, reading: true, readingPrompt });
  assert.equal(reading.instructions, 'One submission. ' + readingPrompt);
  assert.match(reading.handContext, /60 left · 10 tables · 6 paid/);
});

test('blackjack keeps the dealer card hidden and uses the live turn for decisions', () => {
  const { readBlackjack } = require('../src/menu_activity_games');
  const hand = { dl: [0, 49], me: [4, 8], bet: 5, over: false };
  const input = { contextId: 'table', turn: 9, gold: 4, baseStake: 5, hand };
  const shown = readBlackjack(input);
  assert.match(shown.details, /2♠ and a facedown card/);
  assert.doesNotMatch(shown.details, /A♥/);
  assert.deepEqual(shown.blackjack.dealer, [0, null]);
  assert.equal(shown.blackjack.dealerTotal, 'showing 2');
  assert.equal(shown.actions.find(action => action.target === 'double').reason, 'You need more gold to double.');
  assert.ok(shown.actions.every(action => action.revision === 9));
  const ended = readBlackjack({ ...input, turn: 10, hand: { ...hand, over: true, res: 'lose', net: -5 } });
  assert.match(ended.details, /A♥/);
  assert.deepEqual(ended.blackjack.dealer, [0, 49]);
  assert.equal(ended.blackjack.net, -5);
  assert.notEqual(ended.workspaceId, shown.workspaceId);
  assert.ok(shown.actions.every(action => action.id !== 'games.blackjackPractice'));
  assert.equal(ended.actions.filter(action => action.id === 'games.blackjackBet' && action.revision === 10).length, 4);
  assert.equal(ended.actions.filter(action => action.id === 'games.blackjackMove').length, 0);
  assert.ok(ended.actions.some(action => action.id === 'games.blackjackPractice' && action.revision === 10));
});

test('eligible battle prompts have one Assist action and Run and no immediate answer action', () => {
  const {readFight,pages}=require('../src/menu_activity_combat');
  const prompt={contextId:'fight',revision:'turn-1',stage:'prompt',workspaceId:'battle',
    question:'Show the dates.',helpText:'Reference',answerConsequence:'Reduced power',assistAvailable:true};
  const actions=readFight('combat',prompt).actions;
  assert.deepEqual(actions.map(action=>action.id),['combat.help','combat.assist','combat.submit']);
  assert.equal(pages.find(page=>page.id==='combat').actions.find(action=>action.id==='combat.assist').label,'Assist');
  assert.deepEqual(readFight('combat',{...prompt,assistAvailable:false,shownAnswer:true}).actions.map(a=>a.id),
    ['combat.help','combat.submit']);
});

test('a combat answer requires a current prompt and an explicit confirmation command', () => {
  const { readFight } = require('../src/menu_activity_combat');
  const prompt = { contextId: 'fight', revision: 'round-1', stage: 'prompt',
    workspaceId: 'sql-round-1', question: 'Choose a column.', answerConsequence: 'Showing the answer ends the attempt.' };
  const fight = readFight('combat', prompt);
  assert.equal(fight.workspaceId, 'sql-round-1');
  assert.equal(fight.surface, 'workbench');
  assert.ok(fight.actions.some(action => action.id === 'combat.answer'));
  assert.ok(!fight.actions.some(action => action.id === 'combat.confirmAnswer'));
  assert.equal(fight.message, undefined);
  assert.equal(readFight('combat', { ...prompt, shownAnswer: true, answerRevealed: true }).message,
    'Shown answer · no practice');
  const confirm = readFight('combat.answer', prompt);
  assert.equal(confirm.actions[0].id, 'combat.confirmAnswer');
  assert.equal(readFight('combat.answer', { ...prompt, shownAnswer: true }), null);
  assert.equal(readFight('combat.answer', { ...prompt, stage: 'after' }), null);
});

test('a combat prize confirmation reaches the registered view alongside the remaining target', () => {
  const { readFight } = require('../src/menu_activity_combat');
  const entry = { pageId: 'combat', instanceId: 'theft', params: { subject: 'rival', contextId: 'rival' } };
  const activity = Activity.create({
    scope: () => ({}),
    readers: {combat: () => readFight('combat', {
      contextId: 'rival', stage: 'prompt', workspaceId: 'query', selection: 'Selected prize',
      prizes: [{id:'purse', label:'Purse · easier'}]
    })},
    workspaces: {combat: () => ({id:'query'})}
  });
  const view = activity.providers[0].create().view(entry);
  assert.equal(view.message, 'Selected prize');
  assert.equal(view.surface, 'workbench');
  assert.equal(view.dock.actions.find(action => action.id === 'combat.prize').label, 'Purse · easier');
  assert.equal(view.workspace.id, 'query');
});

test('guarded combat exits require a live consequence decision', () => {
  const activity = Activity.create({ scope: () => ({}), shell: () => ({}), readers: {}, commands: {} });
  const combat = activity.providers[0].create().pages.find(page => page.id === 'combat');
  assert.equal(combat.exitPolicy.close, 'guarded');
  assert.equal(combat.exitPolicy.guard({ params: { subject: 'fight' } }, { method: 'close' }).status, 'blocked');
});


test('wheel analysis keeps study and bet workspaces distinct and reports the rule-engine quote', () => {
  const House = require('../src/casino');
  const { readWheelAnalysis } = require('../src/menu_activity_games');
  const tables = House.wheelTables(House.flaw(1, '2026-12-15'));
  const bet = House.cover({ rows: [[1], [2], [2], [3]] });
  const study = readWheelAnalysis({ contextId: 'wheel-1', mode: 'study', revision: 1, note: tables.note });
  const review = readWheelAnalysis({ contextId: 'wheel-1', mode: 'bet', revision: 2, note: tables.note, bet });
  assert.equal(study.contextId, review.contextId);
  assert.notEqual(study.workspaceId, review.workspaceId);
  assert.equal(study.actions[0].target, 'bet');
  assert.equal(review.actions[0].target, 'study');
  assert.equal(review.actions[1].label, 'Check bet');
  assert.match(review.details, /covers 3 of 36 pockets/);
  assert.ok(review.details.includes(bet.pays.toFixed(2)));
});


test('Fishing Records filters the saved journal without claiming or moving catches', () => {
  const Catalog = require('../src/fishing_catalog');
  const { readRecords } = require('../src/menu_activity_fishing');
  const species = Catalog.species.find(row => row.salinities.includes('fresh') && !row.salinities.includes('salt'));
  const actor = { uid: 'angler', fishlog: { [species.name]: 4 } };
  const snapshot = structuredClone(actor);
  const input = { actor, worldId: 'world', contextId: 'actor-world', formatWeight: String };
  const caught = readRecords({ ...input, filter: 'caught' });
  assert.deepEqual(caught.rows, [{ label: species.name, note: '4 landed' }]);
  assert.ok(caught.actions.some(action => action.target === 'salt'));
  assert.ok(!readRecords({ ...input, filter: 'salt' }).rows.some(row => row.label === species.name));
  assert.deepEqual(actor, snapshot);
});


test('map input leaves ship maps without landmark replay usable and checks capable maps', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game.js'), 'utf8');
  const start = source.indexOf('  function registeredMapLandmarkInput(');
  const end = source.indexOf('\n  }', start);
  const entry = {pageId:'map', instanceId:7};
  const surface = {}, landmark = {};
  let current = entry, mountedPage = true;
  const page = {contains: node => node === surface};
  const visit = {workspace:{mount() {}}};
  const input = vm.runInNewContext(source.slice(start, end + 4) + '\nregisteredMapLandmarkInput', {
    registeredPlacesVisit: candidate => candidate === entry ? visit : null,
    currentMenuEntry: candidate => candidate === current,
    registeredHost: {contains: candidate => candidate === page && mountedPage}
  });
  assert.equal(input(entry, page), null);
  visit.workspace.landmarkInput = () => ({
    surface, identity:surface, input:'native', replayTouchControl: (_entry, button) => button === landmark
  });
  const binding = input(entry, page);
  assert.equal(binding.replayTouchControl(entry, landmark), true);
  assert.equal(binding.replayTouchControl(entry, {}), false);
  assert.equal(binding.replayTouchControl({...entry, instanceId:8}, landmark), false);
  current = null;
  assert.equal(binding.replayTouchControl(entry, landmark), false);
  current = entry;
  mountedPage = false;
  assert.equal(binding.replayTouchControl(entry, landmark), false);
});

test('dungeon landmark touch belongs to the mounted floor and current waypoint', () => {
  const {mapWorkspace, mapTouchInput} = require('../src/menu_activity_dungeon');
  const document = {
    createElement(tag) {
      return {
        tag, ownerDocument: document, style:{}, dataset:{}, attributes:new Map(), children:[], isConnected:true,
        append(...children) { this.children.push(...children.filter(child => typeof child !== 'string')); },
        setAttribute(name, value) { this.attributes.set(name, value); },
        addEventListener() {},
        remove() { this.isConnected = false; },
        contains(node) { return node === this || this.children.some(child => child.contains(node)); },
        closest() { return null; }
      };
    }
  };
  const chart = {r:1, f:0, w:2, h:1, discovered:[1, 0], mini:{toDataURL:() => ''},
    ents:[{id:'exit', name:'Exit to the surface', kind:'dtravel', x:0, y:0}],
    layout:{rooms:[]}};
  let live = true;
  const workspace = mapWorkspace('floor', {chart, definition:{floors:[]}, progress:{}}, [0, 0], () => {}, () => live);
  const slot = document.createElement('div');
  workspace.mount(slot);
  const surface = slot.children[0];
  const walk = node => [node, ...node.children.flatMap(walk)];
  const exit = walk(surface).find(node => node.attributes.get('aria-label') === 'Exit to the surface');
  const slider = walk(surface).find(node => node.type === 'range');
  const from = mapTouchInput(surface);
  assert.equal(from.replayTouchControl(null, exit), true);
  assert.equal(from.replayTouchControl(null, slider), false);
  assert.equal(from.replayTouchControl(null, document.createElement('button')), false);
  exit.disabled = true;
  assert.equal(from.replayTouchControl(null, exit), false);
  exit.disabled = false;
  chart.chartWaypoint = {id:'exit'};
  assert.equal(from.replayTouchControl(null, exit), false);
  assert.notEqual(mapTouchInput(surface).identity, from.identity);
  assert.equal(mapTouchInput(surface).replayTouchControl(null, exit), true);
  live = false;
  assert.equal(mapTouchInput(surface), null);
  live = true;
  workspace.suspend();
  assert.equal(mapTouchInput(surface), null);
  workspace.resume();
  assert.ok(mapTouchInput(surface));
  workspace.dispose();
  assert.equal(mapTouchInput(surface), undefined);
});

test('the dungeon map only lists explored landmarks and keeps rotated positions on the chart', () => {
  const { mapSites, mapPoint, readMap } = require('../src/menu_activity_dungeon');
  const chart = { r: 1, f: 0, w: 4, h: 2, discovered: [1, 1, 0, 0, 0, 0, 0, 0],
    ents: [
      { id: 'wall-cache', name: 'Unseen cache', kind: 'dcache', x: 3, y: 0 },
      { id: 'stairs', name: 'Stairs', kind: 'dtravel', x: 1, y: 0 },
      { id: 'corpse', name: 'Body', kind: 'corpse', x: 0, y: 0 }
    ],
    layout: { name: 'Bilge', diagonal: true, rooms: [{ name: 'Entry', cx: 0, cy: 0 }] } };
  assert.deepEqual(mapSites(chart).map(site => site.id), ['room-0', 'stairs']);
  for (const [x,y] of [[0,0], [3,0], [0,1], [3,1]]) {
    const point = mapPoint(chart,x,y);
    assert.ok(point.x > 0 && point.x < 1 && point.y > 0 && point.y < 1);
  }
  const map = readMap({ contextId: 'floor-0', chart, definition: { name: 'Bilge', floors: [{ name: 'Entry' }] },
    progress: { seen: {}, seals: {} }, objective: 'Find the exit.' });
  assert.match(map.details, /Find the exit/);
  assert.equal(map.actions[0].id, 'dungeon.mapReturn');
});


test('poker hand history carries only visible cards until a showdown', () => {
  const { pokerRecord } = require('../src/menu_activity_games');
  const hand = { sb: 1, bb: 2, pot: 3, hole: [[0,4],[48,49],[50,51]], board: [8,12,16], out: [false,false,true] };
  const table = { hand, number: 7, names: ['You','Dealer','Folder'], result: '', log: [], reads: [] };
  const live = pokerRecord(table);
  assert.match(live, /Your cards · 2♠ 3♠/);
  assert.doesNotMatch(live, /A♠|Dealer ·/);
  const showdown = pokerRecord({ ...table, hand: { ...hand, shown: true } });
  assert.match(showdown, /Dealer · A♠ A♥/);
  assert.doesNotMatch(showdown, /Folder ·|A♦|A♣/);
});


test('hosted poker resolves the same current buy-in token as the mounted rules', () => {
  const scope = { actorId: 'actor', worldId: 'world', sessionId: 'session' };
  let entry;
  let enoughGold = true;
  const activity = Activity.create({
    scope: () => scope,
    shell: () => ({current: () => entry, open: next => {
      entry = {...next, ...scope, instanceId: 1};
      return {status: 'ok'};
    }}),
    readers: {'games.poker.rules': () => ({contextId: 'table-1', actions: [
      {id: 'games.pokerSit', target: 40, revision: 2, reason: enoughGold ? undefined : 'Too little gold.'}
    ]})},
    commands: {},
  });
  activity.open('games.poker.rules', {region: 1, table: 0});
  const rendered = activity.providers[0].create().view(entry).dock.actions[0];
  assert.equal(activity.targetFor(entry, 'games.pokerSit', 40), rendered.targetId);
  assert.equal(activity.targetFor({...entry, sessionId: 'old'}, 'games.pokerSit', 40), null);
  assert.equal(activity.targetFor(entry, 'games.pokerSit', 41), null);
  enoughGold = false;
  assert.equal(activity.targetFor(entry, 'games.pokerSit', 40), null);
});

test('game startup composes the real activity host with no arguments and resolves poker bindings', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../src/game.js'), 'utf8');
  const load = name => {
    const start = source.indexOf('\n  function ' + name + '(');
    assert.notEqual(start, -1, name + ' must be defined by the live game source');
    const end = source.indexOf('\n  }', start);
    assert.notEqual(end, -1, name + ' must have a complete body');
    return source.slice(start, end + 4);
  };
  const scope = { actorId:'hero', worldId:'world', sessionId:'session' };
  const actor = { uid: 'hero', gold: 50 };
  const session = { h: {}, buy: 40 };
  let pauses = 0;
  const compiled = vm.runInNewContext([
    'let pokerMenuWorkspace;',
    'const pokerMenuOwners = new WeakMap();',
    ...['createActivityMenuHost', 'readPokerRules', 'pkOpenTable', 'pokerSession',
      'readPokerTable', 'readPokerHistory', 'registeredPokerWorkspace', 'registeredTournament', 'meetingCommands',
      'readDojoPractice', 'dojoPracticeWorkspace', 'registeredFightWorkspace',
      'readHookedFishing', 'hookedFishingWorkspace', 'fishingWaterFacts', 'fishingPracticeFacts', 'readShipCargo', 'casinoDirectoryFacts',
      'dungeonEntranceFacts', 'readRankedOffer', 'readCombatReadiness', 'readDungeonRecord', 'dungeonRecordWorkspace', 'readTreasureLock', 'readSurfaceCache',
      'readFishingPracticeCast', 'fishingPracticeWorkspace', 'readDojoResult'].map(load),
    '({ createActivityMenuHost, readPokerRules, pkOpenTable, pokerSession })'
  ].join('\n'), {
    MenuActivityHost: Activity, MenuActivityDojo: Tournament, MenuActivityGames: Games, menuScope: () => scope, toast: () => {},
    S: actor, A: { world:'world' }, PK: session, jMenuId: () => 1,
    staleDevice: () => false, pkRoom: () => ({ bb:2 }), PK_TITLE: 'Brasswake Hold’em',
    closeSay: () => {}, Scene: { pause: () => { pauses++; } }
  });
  const activity = compiled.createActivityMenuHost();
  const registry = Registry.create();
  activity.providers.flatMap(provider => provider.create().pages).forEach(registry.register);
  registry.validate();
  assert.ok(registry.get('games.poker.rules'));
  const rules = compiled.readPokerRules({ region:1, table:0 });
  assert.equal(rules.actions[0].target, 40);
  assert.equal(rules.surface, 'tavern');
  assert.deepEqual(Array.from(rules.actions, choice => [choice.target, Boolean(choice.reason)]),
    [[40, false], [100, true], [200, true]]);
  compiled.pkOpenTable();
  assert.equal(compiled.pokerSession(1), session);
  assert.deepEqual(Object.keys(session), ['h', 'buy']);
  assert.equal(pauses, 1);
});

test('finishing a committed root loot claim retires only that frame without a stale notice', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game.js'), 'utf8');
  const start = source.indexOf('  function takeRegisteredLootAll(');
  const end = source.indexOf('\n  }', start);
  const actor = {};
  const entry = {pageId: 'loot', params: {subject: 4}};
  const reasons = [];
  const receipt = {items: ['Page']};
  const env = {
    S: actor, A: {world: 1}, jMenuId: () => 4,
    registeredMenus: {current: () => entry, invalidate: reason => reasons.push(reason)},
    currentMenuEntry: frame => frame === entry,
    lootAll() { env.LB.L[0].taken = true; env.LB = null; return receipt; }
  };
  const run = vm.runInNewContext(source.slice(start, end + 4) + '\n takeRegisteredLootAll', env);
  const claim = () => ({owner: actor, worldId: 1, L: [{taken: false}]});
  env.LB = claim();
  assert.equal(run(4), receipt);
  assert.deepEqual(reasons.splice(0), ['']);

  env.LB = claim();
  run(5);
  env.LB = claim();
  entry.callerInstanceId = 7;
  run(4);
  delete entry.callerInstanceId;
  env.LB = claim();
  env.lootAll = () => null;
  assert.equal(run(4), null);
  assert.equal(env.LB.L[0].taken, false);
  env.lootAll = () => receipt;
  run(4);
  assert.deepEqual(reasons, []);
});

test('the live poker wager setter clamps the current hand and rejects stale workspaces', () => {
  const { readFileSync } = require('node:fs');
  const vm = require('node:vm');
  const source = readFileSync(require.resolve('../src/game.js'), 'utf8');
  const start = source.indexOf('  function registeredPokerWorkspace(');
  const end = source.indexOf('\n  }', start);
  const session = { h: { id: 11, to: 0 }, size: 6 };
  let current = { pageId: 'games.poker', params: { subject: 1 } };
  let refreshes = 0;
  const build = vm.runInNewContext([
    'let pokerMenuWorkspace;',
    source.slice(start, end + 4),
    'registeredPokerWorkspace'
  ].join('\n'), {
    PK: session, jMenuId: record => record.id ?? 1, pokerSession: () => session,
    readPokerTable: () => ({}), Poker: { legal: () => ({ canRaise: true, minTo: 4, maxTo: 20 }) },
    registeredMenus: { current: () => current, refresh() { refreshes++; } },
    MenuActivityGames: { pokerWorkspace: (_id, handlers) => ({ ...handlers, update() {} }) }
  });
  const controls = build('1:11:false');
  controls.setSize(21);
  assert.equal(session.size, 20);
  controls.setSize(3);
  assert.equal(session.size, 4);
  current = { pageId: 'games.poker.history' };
  controls.setSize(8);
  current = { pageId: 'games.poker', params: { subject: 1 } };
  session.h.to = 1;
  controls.setSize(8);
  session.h = { id: 12, to: 0 };
  controls.setSize(8);
  assert.equal(session.size, 4);
  assert.equal(refreshes, 2);
});

test('casino contact uses physical reach for the current dealer, including diagonal approaches', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const InteractionRules = require('../src/interaction_rules');
  const game = fs.readFileSync(require.resolve('../src/game'), 'utf8');
  const start = game.indexOf('  function liveService('), end = game.indexOf('\n  }', start);
  assert.ok(start >= 0 && end > start);
  const contact = { kind: 'casino', x: 2, y: 2, fx: 2, fy: 2 };
  const player = { fx: 1.25, fy: 1.25 };
  const map = { w: 5, h: 5, solid: Array(25).fill(0), occ: new Map([[12, contact]]) };
  let entities = [contact];
  const context = {
    CE: contact,
    Scene: {
      ents: () => entities,
      pos: () => [Math.round(player.fx), Math.round(player.fy)],
      farmReach: entity => Number.isFinite(InteractionRules.distance(player, entity, map, null,
        InteractionRules.reachFor(entity, true)))
    }
  };
  const liveService = vm.runInNewContext('(' + game.slice(start, end + 4) + ')', context);
  assert.equal(Math.abs(1 - contact.x) + Math.abs(1 - contact.y), 2);
  assert.equal(liveService('casino'), true);
  map.solid[7] = 1;
  assert.equal(liveService('casino'), false, 'the wall blocks a diagonal contact');
  map.solid[7] = 0;
  entities = [{ ...contact }];
  assert.equal(liveService('casino'), false, 'a replacement dealer is not the current contact');
  entities = [contact];
  player.fx = 0.25;
  assert.equal(liveService('casino'), false, 'an out-of-range dealer cannot serve the menu');
  player.fx = 1.25;
  const stable = { ...contact, kind: 'stablekeep' };
  context.CE = stable;
  entities = [stable];
  assert.equal(liveService('casino'), false, 'wrong service');
  assert.equal(liveService('stablekeep'), false, 'non-casino reach still uses adjacent tiles');
});

test('each regional Floor Manager supplies the contact name and Games heading', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const Poker = require('../src/poker');
  const scene = fs.readFileSync(require.resolve('../src/scene_b'), 'utf8');
  const game = fs.readFileSync(require.resolve('../src/game'), 'utf8');
  const spawn = scene.split('\n').find(line => line.includes("E('casino', cp[0], cp[1]"));
  assert.ok(spawn, 'shared casino contact declaration');

  function loadFunction(source, name, context) {
    const start = source.indexOf('  function ' + name + '(');
    const end = source.indexOf('\n  }', start);
    assert.ok(start >= 0 && end > start, name);
    return vm.runInNewContext('(' + source.slice(start, end + 4) + ')', context);
  }

  for (let r = 1; r <= 8; r++) {
    let contact, accessibleName, visibleName;
    vm.runInNewContext(spawn, {
      r, AD: null, pool: [], m: {solid: [], occ: new Map()}, ix: () => 0, cx: 0, cy: 0,
      folkSprite: (_, key) => key,
      E(kind, _x, _y, actor) { contact = {kind, r, ...actor}; }
    });
    assert.equal(contact.kind, 'casino');
    assert.equal(contact.spr, 'croup' + r);
    const classes=new Set();
    const label = {style: {}, classList:{
      toggle(name,on) { if (on) classes.add(name); else classes.delete(name); },
      remove(name) { classes.delete(name); }
    }, addEventListener() {}, append(name) { visibleName = name.textContent; },
      setAttribute(key, value) { if (key === 'aria-label') accessibleName = value; }};
    loadFunction(scene, 'renderNpcLabel', {
      npcLabels: new Map(), npcJob: () => null,
      npcLabelLayer: {append() {}}, document: {createElement: tag => tag === 'button' ? label : {}}
    })(contact, 0, 0, false);
    assert.equal(visibleName, 'Floor Manager');
    assert.equal(accessibleName, 'Floor Manager');

    contact.station = 'poker';
    const directory = loadFunction(game, 'casinoDirectoryFacts', {
      S: {gold: 100}, A: {}, staleDevice: () => false, liveService: kind => kind === contact.kind,
      jMenuId: entity => entity.r, CE: contact, Poker, MenuActivityGames: Games, PK_TITLE: 'Brasswake Hold’em'
    })(r);
    assert.equal(directory.title, 'Floor Manager');
    assert.equal(directory.layout, 'sheet');
    assert.equal(directory.rows[0].action.id, 'games.directoryPoker');
  }
});

test('the fish counter settles the exact legacy quote only at the same reached counter', async () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const FishingRecords = require('../src/fishing_records');
  const source = fs.readFileSync(require.resolve('../src/game'),'utf8');
  const start = source.indexOf('  async function settleFishingCounter(');
  const end = source.indexOf('  function fishingSchoolAt(',start);
  assert.ok(start >= 0 && end > start);
  const actor = { uid:'angler', gold:30, food:{fish:1} };
  const quote = FishingRecords.legacyStock(actor,0)[0].quote;
  let reached = true, releaseLock;
  const settle = vm.runInNewContext(source.slice(start,end)+'\nsettleFishingCounter', {
    S:actor, A:{world:0}, FishingRecords,
    liveFishingCounter: subject => subject === 'stall' && reached,
    castingState: () => null, farmCommit: change => change(),
    menuRejected: reason => ({ status:'rejected', reason }), menuOk: () => ({status:'ok'}),
    supportsTimedFishing: () => true,
    fishingExclusive: change => new Promise(resolve => { releaseLock = () => resolve(change()); }),
    registeredMenus: { current: () => null }
  });
  const target = { counter:'stall', id:'fish' };
  let response = settle(target,'sellLegacy',quote);
  reached = false;
  releaseLock();
  assert.equal((await response).status,'rejected');
  assert.equal(actor.food.fish,1);
  assert.equal(actor.gold,30);

  reached = true;
  response = settle(target,'sellLegacy',quote+1);
  releaseLock();
  assert.equal((await response).status,'rejected');
  assert.equal(actor.food.fish,1);

  response = settle(target,'sellLegacy',quote);
  releaseLock();
  assert.equal((await response).status,'ok');
  assert.equal(actor.food.fish,undefined);
  assert.equal(actor.gold,30+quote);

  response = settle(target,'sellLegacy',quote);
  releaseLock();
  assert.equal((await response).status,'rejected');
  assert.equal(actor.gold,30+quote);
});

test('victory clears its combat frame before opening corpse loot', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game'),'utf8');
  const load = name => {
    const start=source.indexOf('  function '+name+'(');
    const end=source.indexOf('\n  }',start);
    assert.ok(start>=0 && end>start);
    return source.slice(start,end+4);
  };
  const fight = { id:8, title:'Harbor Gull', foe:{hp:0}, over:true, live:true, act:'fight' };
  const body = { id:'corpse-gull' };
  let current = { pageId:'combat', params:{subject:8} };
  const order = [];
  const nodes = new Map();
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector,{ hidden:true, classList:{remove() {} } });
    return nodes.get(selector);
  }
  const run = vm.runInNewContext([
    load('retireCombatMenu'), load('closeF'), load('finishCorpseVictory'), 'finishCorpseVictory'
  ].join('\n'), {
    F:fight, SB:null, S:{},
    registeredMenus:{ current:()=>current, invalidate(reason){ assert.equal(reason,''); order.push('invalidate'); current=null; } },
    jMenuId:encounter=>encounter.id,
    $:node, Scene:{FX:{lock(){},bars(){},inset(){}},refresh(){}},
    unCoach(){}, closeSheet(){}, fitPanel(){}, render(){}, gainEntries:()=>[],
    hasResolvedCombat:()=>false, toast:()=>order.push('toast'),
    lootOpen(corpse,receipt) {
      assert.equal(current,null,'stale combat no longer owns the menu');
      assert.equal(corpse,body);
      assert.equal(receipt.finalHp,0);
      order.push('loot');
    }
  });
  run(fight,body,[]);
  assert.deepEqual(order,['invalidate','loot']);
  current={pageId:'loot',params:{subject:9}};
  run({...fight,id:10},body,[]);
  assert.deepEqual(order,['invalidate','loot','toast']);
  assert.equal(current.pageId,'loot');
});

test('registered nonlive controls retain scoped weapon maneuvers and support requirements', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const BattleRules = require('../src/battle_rules');
  const source = fs.readFileSync(require.resolve('../src/game'),'utf8');
  const start = source.indexOf('  function fightChoiceRows(');
  const end = source.indexOf('  function stashFightDraft(',start);
  assert.ok(start >= 0 && end > start);
  const player={hp:30,stamina:0,bandages:0,tonics:2,prepared:1};
  const rows = vm.runInNewContext(source.slice(start,end)+'\nfightChoiceRows',{
    S:player, BattleRules, maxHp:()=>60, rv:()=>0, pageSkill:()=> 'swords',
    fightPages:()=>[{id:'strike',book:'arms',name:'Strike',c:1}],
    odds:()=>({p:60}), attackChance:value=>value, resist:()=>.8, bestPage:()=>null
  })({round:2,act:'fight',diff:10,r:2});
  const strike = rows.find(row=>row.label==='Strike');
  assert.equal(strike.note,'60% to hit · 80% damage');
  assert.equal(strike.action.target.stance,'strike');
  assert.equal(strike.action.revision,2);
  assert.equal(rows.find(row=>row.label==='Strike · Cleave').action.reason,'Not enough stamina.');
  assert.equal(rows.find(row=>row.action.target==='bandage').action.reason,'You need a bandage.');
  assert.equal(rows.find(row=>row.action.id==='combat.draught').action.reason,undefined);
  assert.equal(rows.find(row=>row.action.id==='combat.scroll').label,'Use prepared scroll ×1');
});

test('keyboard hit testing selects actual shortcut chips and letter buttons', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game'),'utf8');
  const start = source.indexOf('  function kbPick(');
  const end = source.indexOf('  function kbLog(',start);
  assert.ok(start >= 0 && end > start);
  let time = 1000;
  const pick = vm.runInNewContext(source.slice(start,end)+'\nkbPick',{
    kbLetterT:800, performance:{ now:()=>time }
  });
  const chip = { getBoundingClientRect:()=>({left:10,right:70,top:20,bottom:60,height:40}) };
  const chipTarget = { closest:selector=>['.chips .k','.k'].includes(selector)?chip:null };
  const key = { closest:selector=>['.row .k','.k'].includes(selector)?key:null };
  const keyboard = { querySelector:()=>null, querySelectorAll:()=>[] };

  const result = (x,y,target) => Array.from(pick(keyboard,x,y,target));
  assert.deepEqual(result(25,25,chipTarget),[chip,'chip']);
  assert.deepEqual(result(25,50,chipTarget),[null,'chip low after letter']);
  time = 1200;
  assert.deepEqual(result(25,50,chipTarget),[chip,'chip']);
  assert.deepEqual(result(10,25,chipTarget),[null,'chip edge']);
  assert.deepEqual(result(50,70,key),[key,'on key']);
  assert.deepEqual(result(0,0,chipTarget),[chip,'on key']);
});

test('combat chips update the registered battle log and retain escaped live result events', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game'),'utf8');
  const end = source.indexOf('  function play(steps,done)');
  const start = source.lastIndexOf('  function chip(',end);
  assert.ok(start >= 0 && end > start);
  const fight = { title:'Gull', live:false, chips:'' };
  let updates = 0;
  fight.statusWorkspace = { update(){ updates++; } };
  const chip = vm.runInNewContext(source.slice(start,end)+'\nchip',{
    F:fight, esc:value=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;')
  });
  chip('ouch','−4');
  chip('miss','blocked','Odalys');
  assert.deepEqual(JSON.parse(JSON.stringify(fight.battleLog)),[
    { kind:'ouch', text:'Gull: −4' }, { kind:'miss', text:'Odalys: blocked' }
  ]);
  assert.equal(updates,2);
  assert.equal(fight.chips,'');
  fight.live = true;
  chip('hit','<5>');
  assert.equal(fight.chips,'<span class="sw hit">You: &lt;5&gt;</span>');
  assert.equal(fight.battleLog.length,2);
  assert.equal(updates,2);
});

test('named pier practice survives a passing school while casts remain bound to live water', () => {
  const { waterContext } = require('../src/menu_activity_fishing');
  const pier = { x: 903, y: 2112 };
  const site = { fid: 'f1-pier' };
  const water = { bodyId: 'outer-sea' };
  const school = { ...water, patchId: 'new-school' };
  const lesson = waterContext(pier, water, site);
  assert.equal(lesson, waterContext(pier, school, site));
  assert.notEqual(lesson, waterContext(pier, school, { fid: 'another' }));
  assert.notEqual(lesson, waterContext(pier, school, null));
  assert.notEqual(lesson, waterContext({ ...pier, x: 904 }, water, site));
  assert.notEqual(lesson, waterContext(pier, { ...water, boatId: 1 }, site));
  assert.notEqual(lesson, waterContext(pier, { bodyId: 'lake' }, site));
  assert.notEqual(waterContext(pier, water), waterContext(pier, school));
  assert.notEqual(waterContext(pier, { ...water, reidGuide: true }, site),
    waterContext(pier, { ...school, reidGuide: true }, site));
});
