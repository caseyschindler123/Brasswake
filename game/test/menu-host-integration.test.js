'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/game.js'), 'utf8');

function loadHostFunction(name, context, closing = "\n  }") {
  let start = source.indexOf('\n  function ' + name + '(');
  if (start < 0) start = source.indexOf('\n  async function ' + name + '(');
  assert.ok(start >= 0, name + ' exists');
  const end = source.indexOf(closing, start);
  assert.ok(end > start, name + ' has a body');
  return vm.runInNewContext('(' + source.slice(start, end + closing.length) + '\n)', context);
}

test('the third gull leaves its satchel open until the player finishes before Tamsin offers the gift', () => {
  const S={path:'warrior',gd:5,firstDay:{stage:'reward',gulls:3,directions:true,approach:true}};
  const offers=[];
  const c={S,sceneOwner:S,LB:{satchel:{}},settlingCreatureVictory:false,document:{hidden:false},
    tab:'world',HOST:{inputBlocked:()=>false},Q:null,F:null,DU:null,PL:null,rankedBout:null,
    Scene:{traveling:()=>false},activePursuit:()=>false,boatActive:()=>false,castRuntime:null,
    ReidLessons:{state:()=>({atPier:false})},GD:[],FirstDay:require('../src/first_day'),
    guidePresentation:null,tamsin:()=>({name:'Tamsin'}),SB:null,
    firstDayTalk(speaker,offer){offers.push([speaker.name,offer.id]);c.SB={};}};
  const present=loadHostFunction('presentGuideConversation',c);
  present();
  assert.deepEqual(offers,[]);
  assert.equal(c.guidePresentation,null);
  c.LB=null;
  present();
  c.SB=null;
  present();
  assert.deepEqual(offers,[['Tamsin','gull-reward']]);
});

test('live creature pickup rechecks the exact drop, capacity, actor, life and expiry at the second tap', () => {
  const S={hp:5,inv:[],gold:0}, A={world:'harbor'};
  const reward={id:'one',name:'Glove',huntFind:true};
  const source={gold:5,meat:2,items:[reward]};
  const e={kind:'corpse',decay:10,loot:source};
  const entry={pageId:'loot',params:{subject:1}};
  let current=entry;
  const calls=[];
  const c={S,A,MenuActivityLoot:require('../src/menu_activity_loot'),Scene:{ents:()=>[e]},
    currentMenuEntry:x=>x===current, jMenuId:()=>1,staleDevice:()=>false,choosingBoost:false,
    FieldJournal:{leaf:()=>null},
    registeredMenus:{current:()=>current,invalidate:reason=>{assert.equal(reason,'');current=null;}},
    grant(one){calls.push(one); S.gold+=one.gold||0; S.inv.push(...one.items);return one;},
    lootDone(){if(c.LB.L.every(p=>p.taken))c.LB=null;}
  };
  for(const name of ['lootParts','lootTake','currentSatchel','activeSatchel','tapSatchel']){
    c[name]=loadHostFunction(name,c,name==='lootParts'?'return L; }':name==='lootTake'?'return g; }':'\n  }');
  }
  const claim=c.LB={owner:S,worldId:A.world,e,source,L:c.lootParts(source),satchel:{}};
  assert.ok(c.tapSatchel(0));
  assert.ok(c.tapSatchel(1));
  assert.equal(claim.selected,1);
  assert.equal(calls.length,0);
  for(const [object,key,bad] of [[S,'hp',0],[A,'world','another'],[e,'decay',0],[e,'empty',true],
      [source,'meat',3],[e,'loot',{...source}],[c,'choosingBoost',true],[c,'staleDevice',()=>true],
      [c.Scene,'ents',()=>[]],[entry.params,'subject',7],[claim,'owner',{}]]) {
    const original=object[key];
    object[key]=bad;
    assert.equal(c.tapSatchel(1),false,key);
    object[key]=original;
    assert.equal(calls.length,0);
  }
  assert.ok(c.tapSatchel(1));
  assert.equal(calls[0].meat,2);
  assert.equal(c.tapSatchel(1),false);
  assert.equal(claim.selected,undefined);
  assert.ok(c.tapSatchel(0) && c.tapSatchel(0));
  assert.equal(S.gold,5);
  assert.equal(c.tapSatchel(0),false);
  S.inv.length=60;
  assert.ok(c.tapSatchel(2) && c.tapSatchel(2));
  assert.equal(source.items[0],reward);
  assert.match(claim.notice,/Make room/);
  S.inv.pop();
  assert.ok(c.tapSatchel(2));
  assert.equal(S.inv[59],reward);
  assert.equal(source.items.length,0);
  assert.equal(current,null);
  assert.equal(calls.length,3);
});

test('SQL invitation expires after five seconds, cannot claim loot and reopens only on a matching defeat', () => {
  const button={dataset:{},replaceChildren(a,b,d){this.text=a+b.textContent+d;},setAttribute(){}};
  const timers=[],opened=[],task={ask:'Which captains?'},ent={};
  const fight={live:true,ent,task,sqlReview:{task,ok:true},queryPower:1,res:{grade:'correct'}};
  const c={S:{},A:{world:'home'},sceneUp:true,tab:'world',choosingBoost:false,
    sqlExpiry:null,sqlInvitation:null,sqlReading:null,previousAnswer:null,
    startupPending:false,registeredLegacy:null,staleDevice:()=>false,document:{createElement:()=>({})},
    $:id=>{assert.equal(id,'#combat-sql-feedback');return button;},
    clearTimeout(){},setTimeout(fn,delay){assert.equal(delay,5000);timers.push(fn);},
    registeredMenus:{current:()=>({pageId:'loot'})},activeSatchel:()=>true,jMenuId:()=>8,
    openJActivity(...args){opened.push(args);return {status:'ok'};},Scene:{pause(){}},
    LB:Object.freeze({selected:1}),lootTake:()=>assert.fail('SQL must never claim an item')
  };
  for(const name of ['dismissSqlInvitation','canReadCombatSql','offerCombatSql','canInspectCombatSql','inspectCombatSql'])
    c[name]=loadHostFunction(name,c);
  c.offerCombatSql(fight);
  assert.equal(button.text,'SQL ✓ 100%');
  timers.shift()();
  assert.equal(button.hidden,true);
  c.inspectCombatSql();
  assert.deepEqual(opened,[]);
  c.offerCombatSql({live:true,instant:true,ent:{}},true);
  assert.equal(button.hidden,true);
  c.offerCombatSql({live:true,instant:true,ent},true);
  assert.equal(button.hidden,false);
  c.A.world='away';
  c.inspectCombatSql();
  assert.deepEqual(opened,[]);
  c.A.world='home';
  c.inspectCombatSql();
  timers.shift()();
  assert.equal(button.hidden,true);
  assert.deepEqual(opened,[['combat.details',8,true]]);
  assert.equal(c.sqlReading.review.task.ask,task.ask);
  assert.equal(c.LB.selected,1);
});

test('SQL reviews only show the reference on an eligible settled receipt', () => {
  const context = {
    SqlAssist: require('../src/sql_assist'),
    esc: text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    Q: null
  };
  for (const name of ['rememberSqlResult', 'sqlReviewHTML', 'resultExplanation', 'sqlRetryReview']) {
    context[name] = loadHostFunction(name, context);
  }
  const task = { sql: 'SELECT reference_answer FROM lesson' };
  const session = { task };
  const draft = 'SELECT <submitted>';
  const grade = { err: 'Syntax near <submitted>' };
  context.rememberSqlResult(session, draft, grade);
  const retry = context.sqlRetryReview(session);
  retry.explain();
  assert.match(retry.state().explanation, /Syntax near <submitted>/);
  assert.doesNotMatch(retry.state().explanation, /reference_answer/);
  assert.doesNotMatch(context.resultExplanation(session, false), /reference_answer/);
  assert.match(context.resultExplanation(session, true), /Worked solution.*reference_answer/);
  assert.match(context.resultExplanation(session, true), /&lt;submitted&gt;/);

  session.sqlReviewSettled = false;
  assert.doesNotMatch(context.resultExplanation(session), /reference_answer/);
  session.task = { ...task };
  assert.equal(context.resultExplanation(session), '');
  assert.equal(retry.state().explainLabel, '');
  for (const restricted of [
    { mode: 'duel' }, { mode: 'watch' }, { ent: { rankedOpponent: true } },
    { opponent: { trial: true } }, { kind: 'contract' }, { orderId: '12' }, { sponsor: {} }, { inspection: {} }
  ]) {
    const opportunity = { ...restricted, task };
    assert.equal(context.rememberSqlResult(opportunity, draft, grade), undefined);
    assert.equal(context.resultExplanation(opportunity), '');
  }
  const successful = { task };
  context.rememberSqlResult(successful,'SELECT number FROM orders',{ok:true});
  const explanation = context.resultExplanation(successful);
  assert.ok(explanation.indexOf('FROM orders reads rows') < explanation.indexOf('<pre'));
  assert.match(explanation, /SELECT number keeps only that column/);
});

test('a lesson draft replacement clears feedback and leaves the attempted grade intact', () => {
  const clear = loadHostFunction('clearEditedSqlFeedback', {});
  const reveal = loadHostFunction('revealSqlFeedback', {});
  const question = { sqlReview: { sql: 'SELECT order_date FROM orde' }, syntaxError: true, assistTier: 3 };
  let cleared = 0;
  const feedback = { replaceChildren() { cleared++; }, getBoundingClientRect: () => ({top:174}) };
  clear(question, question.sqlReview.sql, feedback);
  assert.equal(cleared, 0);
  clear(question, 'SELECT order_date FROM orders', feedback);
  assert.equal(cleared, 1);
  assert.equal(question.sqlReview, undefined);
  assert.equal(question.syntaxError, true);
  assert.equal(question.assistTier, 3);

  const pane = { scrollTop: 26, clientTop: 1, getBoundingClientRect: () => ({top:6}) };
  reveal(pane, feedback);
  assert.equal(pane.scrollTop, 189);
});

test('registered Character Skills exposes the original ordered groups', () => {
  const MenuCharacter = require('../src/menu_character');
  const Progression = require('../src/progression');
  const declaration = name => {
    const match = source.match(new RegExp('  const ' + name + ' = (\\[[\\s\\S]*?\\n  \\]);'));
    assert.ok(match, name + ' exists');
    return vm.runInNewContext(match[1]);
  };
  let draft, stat;
  const readCharacter = loadHostFunction('registeredCharacter', {
    RPG: Progression.skills,
    SKILL_GROUPS: declaration('SKILL_GROUPS'),
    STAT_ROWS: declaration('STAT_ROWS'),
    S: { sk: { magery: 30 }, attr: {} },
    progressionView: () => ({ skill: { unspent: 3, caps: { magery: 45 } }, stat }),
    characterDraft: () => draft,
    characterRetrainSelection: () => null,
    characterReviewForEntry: () => null,
    SqlMastery: { title: () => ({ current: 'Apprentice' }) },
    activeLearningWorld: () => null,
  });
  const menu = MenuCharacter.create({ readCharacter });
  const entry = { pageId: 'character', section: 'skills' };
  const skills = menu.view(entry).rows;
  const groups = [
    ['Combat', ['swords', 'fencing', 'archery', 'tactics', 'parrying', 'anatomy', 'healing']],
    ['Magic', ['magery', 'eval', 'meditation', 'resisting']],
    ['Crafting & Gathering', ['smith', 'alchemy', 'carpentry', 'inscription', 'fishing', 'farming', 'harvesting', 'taming']],
    ['Thievery', ['hiding', 'stealth', 'stealing', 'lockpicking']],
  ];
  assert.deepEqual(Array.from(skills, row => [row.group, row.id]),
    groups.flatMap(([group, ids]) => ids.map(id => [group, id])));
  const magery = skills.find(row => row.id === 'magery');
  assert.equal(magery.count, 30);
  assert.equal(magery.inlineActions[0].label, '+');
  assert.equal(menu.view({ pageId: 'character.detail',
    params: { sourceSection: 'skills', recordId: 'magery' } }).subtitle, 'Magic');
  const attributes = menu.view({ ...entry, section: 'attributes' }).rows;
  assert.deepEqual(Array.from(attributes, row => [row.id, row.group]),
    [['str', undefined], ['dex', undefined], ['int', undefined]]);
  assert.equal(menu.view(entry).pointBudget.attributes, 0);
  stat = { unspent: 2, ceiling: 40 };
  draft = { kind: 'skills', values: { magery: 2, swords: 1 } };
  const skillPreview = menu.view(entry);
  assert.equal(skillPreview.rows.find(row => row.id === 'magery').count, 32);
  assert.equal(skillPreview.rows.find(row => row.id === 'magery').inlineActions[0].enabled, false);
  assert.deepEqual({ ...menu.view({ ...entry, section: 'attributes' }).pointBudget }, { skills: 0, attributes: 2 });
  draft = { kind: 'stats', values: { str: 1 } };
  assert.deepEqual({ ...menu.view(entry).pointBudget }, { skills: 3, attributes: 1 });
  const strength = menu.view({ ...entry, section: 'attributes' }).rows[0];
  assert.equal(strength.note, '+1');
  assert.equal(strength.count, 1);
});

test('HUD sync defers and coalesces resize writes while tracking live menu changes immediately', () => {
  const frames = [], writes = [], observed = new Set();
  const map = {}, placement = {};
  const stage = { inert: false };
  let page = map, entry = { pageId: 'map' }, top = 46, inset = '', delivering = false, exposed = true;
  let resize, mutate;
  const nav = { inert: false, getBoundingClientRect: () => ({ bottom: top }) };
  const host = {
    hidden: false,
    style: {
      getPropertyValue: () => inset,
      setProperty(_, value) {
        assert.equal(delivering, false, 'never write the HUD inset during ResizeObserver delivery');
        writes.push(inset = value);
      },
      removeProperty() { writes.push(inset = ''); }
    },
    querySelector: () => page,
    toggleAttribute(_, active) { this.switches = active; }
  };
  const start = source.indexOf("    const nav = $('#nav');\n    let observedPage");
  const end = source.indexOf('    const dialog = coachDialog();', start);
  assert.ok(start >= 0 && end > start);
  let choosing=false;
  const S={}, A={world:'home'};
  const LB={owner:S,worldId:A.world,satchel:{}};
  const activeSatchel=loadHostFunction('activeSatchel',{S,A,LB,jMenuId:()=>7,currentMenuEntry:e=>e===entry});
  vm.runInNewContext(source.slice(start, end), {
    activeSatchel,
    get choosingBoost(){return choosing;},
    $: id => ({ '#nav':nav, '#stage':stage, '#app':{getBoundingClientRect:()=>({top:0})} })[id],
    registeredHost: host,
    registeredMenus: { current: () => entry },
    hudSwitchPage: current => current?.pageId === 'map' ? page : null,
    hudSwitchIsExposed: () => exposed,
    ResizeObserver: class {
      constructor(listener) {
        resize = () => {
          delivering = true;
          try { listener(); } finally { delivering = false; }
        };
      }
      observe(target) { observed.add(target); }
      unobserve(target) { observed.delete(target); }
    },
    MutationObserver: class {
      constructor(listener) { mutate = listener; }
      observe() {}
    },
    requestAnimationFrame: callback => frames.push(callback)
  });

  assert.deepEqual(writes, ['46px']);
  assert.deepEqual([...observed], [nav, host, map]);
  assert.equal(host.switches, true);
  assert.equal(nav.inert, false);
  assert.equal(stage.inert, true);

  top = 50;
  resize();
  resize();
  assert.equal(frames.length, 1);
  assert.deepEqual(writes, ['46px']);
  frames.shift()();
  assert.deepEqual(writes, ['46px', '50px']);

  exposed = false;
  mutate([{ attributeName: 'class', target: { matches: selector => selector === '.cmap-frame' } }]);
  assert.equal(nav.inert, true);
  resize();
  page = placement;
  entry = { pageId: 'estate.placement' };
  mutate([{ target: host }]);
  assert.deepEqual([...observed], [nav, host, placement]);
  assert.equal(stage.inert, false);
  assert.equal(host.switches, false);
  assert.deepEqual(writes, ['46px', '50px', '']);
  frames.shift()();
  assert.deepEqual(writes, ['46px', '50px', '']);
  assert.equal(frames.length, 0);
  choosing=true;
  mutate([{target:host}]);
  assert.equal(stage.inert,true);
  choosing=false;
  mutate([{target:host}]);
  assert.equal(stage.inert,false);
  entry={pageId:'loot',params:{subject:7}};
  mutate([{target:host}]);
  assert.equal(stage.inert,false);
  choosing=true;
  mutate([{target:host}]);
  assert.equal(stage.inert,true);
  choosing=false;
  A.world='other';
  mutate([{target:host}]);
  assert.equal(stage.inert,true);
});

test('healer offers individual bandages at the regional rate through the final carry slot', () => {
  const S = { gold: 30, bandages: 998, tonics: 1 };
  const vendor = { kind: 'healer', r: 1 };
  const offer = loadHostFunction('healerOffer', { S });
  assert.equal(offer(vendor, 'town-bandages').maximum, 1);
  S.bandages = 999;
  assert.equal(offer(vendor, 'town-bandages').maximum, 0);
  S.bandages = 994;
  const bandage = offer(vendor, 'town-bandages');
  assert.equal(bandage.maximum, 5);
  assert.equal(bandage.price, 3);
  assert.equal(bandage.priceDivisor, 5);
  assert.equal(offer({ ...vendor, r: 2 }, 'town-draught').price, 20);
  assert.equal(offer(vendor, 'town-draught').maximum, 3);
  S.gold = 2;
  assert.equal(offer(vendor, 'town-bandages').maximum, 3);
  S.gold = 0;
  assert.equal(offer(vendor, 'town-bandages').maximum, 0);
  assert.match(offer(vendor, 'town-draught').description, /Restores 30 health/);
  assert.equal(offer(vendor, 'unknown'), null);
});

test('dojo scroll rows compare the live skill cap with all four offered caps', () => {
  const context = {
    progressionView: () => ({ unlockedCap: 50, atCap: false }),
    CharacterLevels: require('../src/character_levels'),
    S: { gold: 50000, inv: [] }, A: {}, staleDevice: () => false, Scene: { inHall: () => 1 }, here: () => 1,
    RPG: [['swords', 'Swords'], ['farming', 'Farming']], skCap: () => 110, rpgName: () => 'Swords',
    AdvancementRewards: require('../src/advancement_rewards'), gearMassRef: item => item,
    weightLabel: () => 'Weight 17 g'
  };
  const read = loadHostFunction('dojoAdvancementFacts', context);
  const rows = Array.from(read(1, 'power').rows);
  assert.deepEqual(rows.map(row => row.label), ['105 Swords', '110 Swords', '115 Swords', '120 Swords',
    '105 Farming', '110 Farming', '115 Farming', '120 Farming']);
  assert.equal(rows[7].action.target, 'mastery:4:farming');
  assert.match(rows[0].note, /12000 gold · Weight 17 g · Current cap 110 · Scroll cap 105/);
  assert.match(rows[3].note, /48000 gold · Weight 17 g · Current cap 110 · Scroll cap 120/);
  assert.equal(rows[3].action.target, 'mastery:4:swords');
});

test('combat keys edit the active selection and keep original SQL clause spacing', () => {
  const context = { SqlEd: require('../src/sqled') };
  for (const name of ['queryInsertion', 'insertIntoQuery', 'upWord', 'insertListedQuery', 'editCombatQuery'])
    context[name] = loadHostFunction(name, context);
  const editor = {
    value: 'select wheat',
    selectionStart: 7,
    selectionEnd: 12,
    setRangeText(value, start, end) {
      this.value = this.value.slice(0, start) + value + this.value.slice(end);
      this.selectionStart = this.selectionEnd = start + value.length;
    }
  };
  context.editCombatQuery(editor, 'height', 'word');
  assert.equal(editor.value, 'select height ');
  context.editCombatQuery(editor, 'FROM', 'clause');
  assert.equal(editor.value, 'select height\nFROM ');
  context.editCombatQuery(editor, 'vendors', 'word');
  context.editCombatQuery(editor, ',', 'character');
  assert.equal(editor.value, 'select height\nFROM vendors, ');
  editor.selectionStart = 7;
  editor.selectionEnd = 13;
  context.editCombatQuery(editor, '', 'delete');
  assert.equal(editor.value, 'select \nFROM vendors, ');
  assert.equal(editor.selectionStart, 7);
});

test('only a mounted current live SQL prompt resumes scene rendering', () => {
  const task = { id: 'task', tables: [], schemaOnly: true };
  const fight = { id: 'fight', task, live: true, st: 'prompt' };
  const calls = [];
  let paused = true;
  const context = {
    F: fight, sceneUp: true, sqlHelp: () => null, combatAssistAvailable:loadHostFunction('combatAssistAvailable', {SqlAssist:require('../src/sql_assist')}), jMenuId: value => value.id,
    combatReferenceCommands: () => [],
    editCombatQuery() {},
    QueryFeedback: { repairView() {} },
    MenuActivityCombat: {
      queryWorkspace: id => ({
        id: 'combat-query:' + id,
        mount: slot => calls.push(slot)
      })
    },
    livePaused: () => paused,
    Scene: { resume: () => calls.push('render') }
  };
  const read = loadHostFunction('registeredFightWorkspace', context);
  assert.equal(read('stale-task'), undefined);
  const workspace = read('fight-task');
  assert.equal(read('fight-task'), workspace);
  assert.deepEqual(calls, []);
  workspace.mount('editor');
  assert.deepEqual(calls, ['editor', 'render']);

  paused = false;
  workspace.mount('unpaused');
  paused = true;
  fight.st = 'after';
  workspace.mount('result');
  fight.st = 'prompt';
  fight.live = false;
  workspace.mount('turn-based');
  fight.live = true;
  fight.task = { ...task };
  workspace.mount('old-task');
  fight.task = task;
  context.F = { ...fight };
  workspace.mount('old-fight');
  assert.deepEqual(calls, [
    'editor', 'render', 'unpaused', 'result', 'turn-based', 'old-task', 'old-fight'
  ]);
});

test('world contact uses the registered directory or the named scene action', () => {
  const visits = [];
  const contact = { kind: 'banker', directory: true };
  const context = {
    registeredPlacesOpenServices: entity => {
      if (!entity.directory) return false;
      visits.push(['directory', entity]);
      return true;
    },
    presentBanker: entity => visits.push(['banker', entity]),
    presentTownFolk: entity => visits.push(['folk', entity]),
    presentVenueFolk: entity => visits.push(['venuefolk', entity]),
    presentDojoDummy: entity => visits.push(['dummy', entity]),
    SH: { unrelated: () => assert.fail('Unknown actor kind invoked a scene handler') },
    registeredResult: result => result,
    registeredPlayer: { openDailyDrills: () => 'daily-drills' },
    DP: { interact: entity => visits.push(['dungeon', entity]) }
  };
  const interact = loadHostFunction('interactWithSceneEntity', context);
  const actors = ['banker', 'folk', 'venuefolk', 'dummy'].map(kind => ({ kind }));
  const gate = { kind: 'dgate' };
  interact(contact);
  actors.forEach(interact);
  interact(gate);
  assert.equal(interact({ kind: 'board' }), 'daily-drills');
  assert.equal(interact({ kind: 'toString' }), undefined);
  assert.equal(interact({ kind: 'unrelated' }), undefined);
  assert.equal(interact(undefined), undefined);
  assert.deepEqual(visits, [['directory', contact], ...actors.map(actor => [actor.kind, actor]), ['dungeon', gate]]);
});

test('guide departure requires a fresh confirmation from the same conversation and guide step', () => {
  const guide = { kind: 'guide', name: 'Tamsin' };
  const actor = { gd: 6, firstDay: { stage: 'hunt' } };
  const speech = { speaker: guide, turn: 1, done: true, read: true, i: 1, parts: ['Look', 'There'],
    opts: [{ a: 'gskip', t: 'Skip the rest of the guide' }] };
  let skips = 0, stale = false;
  const ok = () => ({ status: 'ok' });
  const context = {
    S: actor, CE: guide, SB: speech, staleDevice: () => stale, gOn: () => true, gid: () => actor.firstDay.stage,
    menuRejected: () => ({ status: 'rejected' }), menuOk: ok, registeredMenus: { refresh: ok },
    Q: null, F: null, DU: null, registeredPlacesVisit: () => ({ speech, id: 'test' }),
    registeredRivalTheft: () => null, MenuDialogue: require('../src/menu_dialogue'),
    gSkip() { skips++; context.SB = null; }
  };
  context.guideSkipReply = loadHostFunction('guideSkipReply', context);
  const reply = loadHostFunction('registeredPlacesReply', context);
  const project = loadHostFunction('registeredPlacesConversation', context);
  const choose = (choice, turn) => reply({ a: 'gskip', d: { choice, turn } }).status;
  assert.equal(choose('leave', 1), 'rejected');
  assert.equal(choose(), 'ok');
  const original = speech.turn;
  const confirmation = project({});
  assert.match(confirmation.passages[0], /guide ends here/);
  assert.deepEqual(confirmation.replies.map(option => option.label), ['Keep guiding me', 'End guide']);
  assert.equal(confirmation.replies[1].payload.d.turn, original);
  assert.equal(choose(), 'rejected');
  assert.equal(reply(confirmation.replies[0].payload).status, 'ok');
  assert.equal(project({}).passages[1], 'There');
  assert.equal(speech.i, 1);
  assert.equal(speech.guideSkip, undefined);
  assert.deepEqual(actor, { gd: 6, firstDay: { stage: 'hunt' } });
  assert.equal(choose(), 'ok');
  assert.equal(choose('leave', original), 'rejected');
  stale = true;
  assert.equal(choose('leave', speech.turn), 'rejected');
  stale = false;
  actor.firstDay.stage = 'sell';
  assert.equal(choose('leave', speech.turn), 'rejected');
  actor.firstDay.stage = 'hunt';
  assert.equal(skips, 0);
  assert.equal(choose('leave', speech.turn), 'ok');
  assert.equal(choose('leave', speech.turn), 'rejected');
  assert.equal(skips, 1);
});

test('explicit Close dismisses an automatic guide prompt while invalidation lets it retry', () => {
  const actor = { firstDay: { stage: 'hunt', directions: false } };
  const presentation = { actor, id: 'gull-hunt' };
  const speech = { automaticGuide: presentation };
  const entry = { placesVisitId: 'guide' };
  const visits = new Map();
  const noop = () => {};
  const context = {
    S: actor, SB: speech, guidePresentation: presentation, sceneUp: false,
    placesVisits: visits, menuScope: noop, registeredPlacesTravel: noop,
    registeredPlacesGuidance: noop, registeredPlacesGuidanceCommands: noop,
    registeredPlacesConversation: noop, registeredPlacesConversationCommands: noop,
    registeredPlacesDirectService: noop, registeredPlacesEstate: noop,
    registeredPlacesEstateCommands: noop, configureRegisteredFurnishing: noop,
    scheduleRegisteredReturn: noop
  };
  context.closeSay = loadHostFunction('closeSay', context);
  const { discard } = loadHostFunction('registeredPlacesRollout', context)().dialogue;

  visits.set('guide', { speech });
  discard(entry, { reason: 'close' });
  assert.equal(context.SB, null);
  assert.equal(context.guidePresentation, presentation);
  assert.equal(visits.has('guide'), false);
  assert.deepEqual(actor.firstDay, { stage: 'hunt', directions: false });

  context.SB = speech;
  visits.set('guide', { speech });
  discard(entry, { reason: 'invalidate' });
  assert.equal(context.SB, null);
  assert.equal(context.guidePresentation, null);
});

test('resident offer becomes stale only after acceptance commits, and the caller loses the old offer', async () => {
  const date = '2026-12-16';
  const vendor = { kind: 'home', hid: 'resident', name: 'Resident' };
  const actor = { er: { a: {} } };
  const offer = { id: vendor.hid, what: 'Deliver a note, then return', beginnerDeliveryDay: date };
  const args = { id: vendor.hid, date, beginner: 'yes' };
  const greeting = { pageId: 'dialogue.resident', instanceId: 1 };
  const offerPage = { pageId: 'dialogue.resident', instanceId: 2 };
  const visits = new Map([
    [greeting, { vendor, speech: { speaker: vendor, parts: ['Hello'], opts: [
      { a: 'eroffer', t: 'An errand' }, { a: 'song', t: 'A song' }
    ] } }],
    [offerPage, { vendor, speech: { speaker: vendor, parts: [offer.what], opts: [
      { a: 'eraccept', t: 'I will do it', d: args }, { a: 'erdefer', t: 'Not today' }
    ] } }]
  ]);
  const notices = [];
  let finishSave;
  let invalidations = 0;
  const context = {
    CE: vendor, S: actor, A: { world: 1 }, Q: null, F: null, DU: null,
    dayKey: () => date, farmReach: () => true, registeredPlacesReach: () => true,
    activeErrand: job => Boolean(job), registeredPlacesVisit: entry => visits.get(entry),
    homeErrandOffer: () => actor.er.a[vendor.hid] ? null : offer,
    MenuDialogue: require('../src/menu_dialogue'),
    toast(text) { notices.push(text); },
    Scene: { refresh: () => {} },
    beginnerDeliveryCommit: change => new Promise(resolve => {
      finishSave = success => resolve(success ? change() : false);
    }),
    registeredMenus: { invalidate(reason) {
      assert.equal(reason, '');
      assert.equal(read(offerPage), null);
      invalidations++;
    } }
  };
  context.registeredRivalTheft = loadHostFunction('registeredRivalTheft', context);
  const read = loadHostFunction('registeredPlacesConversation', context);
  const accept = loadHostFunction('acceptResidentErrand', context, '\n    }');
  const labels = entry => Array.from(read(entry).replies, reply => reply.label);

  const failed = accept(args);
  assert.deepEqual(labels(offerPage), ['I will do it', 'Not today']);
  finishSave(false);
  assert.equal(await failed, undefined);
  assert.equal(invalidations, 0);
  assert.deepEqual(labels(greeting), ['An errand', 'A song']);

  const saved = accept(args);
  assert.deepEqual(labels(offerPage), ['I will do it', 'Not today']);
  finishSave(true);
  assert.equal(await saved, true);
  assert.equal(actor.er.a[vendor.hid], offer);
  assert.equal(invalidations, 1);
  assert.deepEqual(labels(greeting), ['A song']);
  assert.deepEqual(notices, ['The errand could not be saved.', 'Errand taken: Deliver a note']);
});

test('specialist stock initializes before opening and keeps the service directory as its caller', () => {
  const vendor = { kind: 'specialist', name: 'Fletcher' };
  const directory = { pageId: 'services.town' };
  const fields = { npcId: 'fletcher', contactId: 'market-contact' };
  const visit = { vendor, directory: true };
  const calls = [];
  const opened = { status: 'ok' };
  let reachable = true;
  let current = directory;
  const context = {
    registeredContactAllowed: (entity, pageId) => reachable && entity === vendor && pageId === 'shop.specialist',
    marketSpecialty: entity => entity === vendor,
    countryMerchantState(entity, initialize) {
      assert.equal(entity, vendor);
      assert.equal(initialize, true);
      calls.push('stock initialized');
      return { stock: { items: [] } };
    },
    registeredMenus: { current: () => current },
    registeredPlacesVisit: entry => entry === directory ? visit : null,
    registeredPlaces: {
      contactFields(entry) {
        assert.equal(entry, directory);
        return fields;
      },
      beginContact(entity) {
        assert.equal(entity, vendor);
        return fields;
      }
    },
    closeSay: () => {},
    menuRejected: reason => ({ status: 'rejected', reason }),
    shopFeatureHost: {
      push: (...args) => { calls.push(['push', ...args]); return opened; },
      open: (...args) => { calls.push(['open', ...args]); return opened; }
    }
  };
  for (const name of ['openPlacesShop', 'presentSpecialist']) {
    context[name] = loadHostFunction(name, context);
  }
  const commands = loadHostFunction('registeredPlacesConversationCommands', context)();
  assert.equal(commands.reply(directory, 'primary', {}), opened);
  assert.deepEqual(calls.splice(0), ['stock initialized', ['push', vendor, 'shop.specialist', fields]]);

  reachable = false;
  assert.equal(commands.reply(directory, 'primary', {}).status, 'rejected');
  assert.deepEqual(calls, []);

  reachable = true;
  current = null;
  assert.equal(context.presentSpecialist(vendor), opened);
  assert.deepEqual(calls, ['stock initialized', ['open', vendor, 'shop.specialist', fields]]);
});

test('native lesson example retains the focused toggle and ignores a hidden or stale question', () => {
  const events = [];
  let click, unavailable = false;
  const button = {
    addEventListener: (type, handler) => { assert.equal(type, 'click'); click = handler; },
    focus: options => { assert.equal(options.preventScroll, true); events.push('focus'); }
  };
  const block = {
    isConnected: true,
    ownerDocument: {
      createElement: name => name === 'button' ? button : {
        set innerHTML(html) { this.content = { firstElementChild: { childNodes: [html] } }; }
      }
    },
    closest: () => unavailable,
    append: control => assert.equal(control, button),
    replaceChildren: (example, control) => {
      assert.equal(control, button);
      events.push(example);
    }
  };
  const lesson = { change: ['Newest first'] };
  const context = {
    ready: true, Q: { step: 'sort-demo' }, S: {}, A: { world: {} },
    staleDevice: () => false,
    lessonDemo: (record, changed) => {
      assert.equal(record, lesson);
      return changed ? 'descending' : 'original';
    }
  };
  loadHostFunction('bindNativeLessonExample', context)(block, lesson);
  assert.equal(button.textContent, 'Newest first');
  click();
  assert.equal(button.textContent, 'Restore example');
  unavailable = true;
  click();
  assert.equal(button.textContent, 'Restore example');
  unavailable = false;
  click();
  assert.equal(button.textContent, 'Newest first');
  context.Q = { step: 'sort-demo' };
  click();
  assert.deepEqual(events, ['descending', 'focus', 'original', 'focus']);
});

test('cargo replies advance only the current saved beat and hand off to the native editor', () => {
  const actor = { seen: { 'intro.deckBeat': 'comfort' } };
  const calls = [];
  const context = {
    S: actor, cargoLesson: { owner: actor }, SB: { opts: [{ a: 'cargostep' }] },
    deckLines: { comfort: ['', '', 'turn'], laugh: ['', '', 'done'] },
    menuOk: () => ({ status: 'ok' }),
    menuRejected: reason => ({ status: 'rejected', reason }),
    registeredMenus: {
      current: () => ({ pageId: 'dialogue.story' }),
      close() { calls.push('close speaker'); return { status: 'ok' }; }
    },
    save: () => calls.push(['save', actor.seen['intro.deckBeat']]),
    acknowledgeCargo: () => calls.push('acknowledge'),
    openCargoEditor: () => calls.push('open native editor')
  };
  const advance = loadHostFunction('advanceCargo', context);
  assert.equal(advance('done').status, 'rejected');
  assert.deepEqual(calls, []);
  assert.equal(advance('turn').status, 'ok');
  assert.deepEqual(calls, ['close speaker', ['save', 'turn'], 'open native editor']);
  assert.equal(advance('turn').status, 'rejected');
  actor.seen['intro.deckBeat'] = 'laugh';
  assert.equal(advance('done').status, 'ok');
  assert.deepEqual(calls.slice(-2), ['close speaker', 'acknowledge']);
});

test('workshop chat keeps its merchant contact and registered return to the goods', () => {
  const merchant = { kind: 'stallkeep', name: 'Merchant' };
  const contact = { contactId: 'workshop-contact', npcId: 'merchant' };
  const visits = [];
  const context = {
    FAST: () => true, CE: merchant, SB: null, registeredLegacy: null, GOSSIP: ['Rumor'], TALK: { bark: ['Greeting'], hint: [] },
    pick: rows => rows[0],
    registeredContactAllowed: (vendor, page) => vendor === merchant && page === 'shop.workshop-supplies',
    Scene: { ents: () => [merchant] },
    registeredStoryActions: new Set(['talk']),
    registeredMenus: { current: () => ({ pageId: 'shop.workshop-supplies', ...contact }) },
    registeredPlacesVisit: () => null,
    bye: { a: 'closesheet' }, S: {}, $: selector => { assert.equal(selector, '#sheet'); return {}; },
    FirstDay: require('../src/first_day'),
    registeredPlacesOpen: (pageId, visit, fields) => {
      visits.push({ pageId, visit, fields });
      return true;
    }
  };
  for (const name of ['beginSpeech', 'openPlaceSpeech', 'registeredPlacesSpeak']) {
    context[name] = loadHostFunction(name, context);
  }
  context.presentPlaceSpeech = loadHostFunction('presentPlaceSpeech', context);
  loadHostFunction('presentMerchantChat', context)(merchant, contact);
  assert.equal(visits.length, 1);
  assert.equal(visits[0].pageId, 'dialogue.story');
  assert.equal(visits[0].fields, contact);
  assert.equal(visits[0].visit.vendor, merchant);
  assert.equal(visits[0].visit.speech.opts[0].t, 'Back to the goods');
  assert.equal(visits[0].visit.speech.opts[0].a, 'talk');
});

test('combat free repair marks the original token and expands long SQL without revealing a solution', () => {
  const QueryFeedback = require('../src/query_feedback');
  class Node {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.attributes = {};
      this.listeners = new Map();
    }
    append(...children) { this.children.push(...children); }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(type, listener) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(listener);
    }
    get text() {
      return (this.textContent ?? '') + this.children.map(child => typeof child === 'string' ? child : child.text).join('');
    }
    find(predicate) {
      for (const child of this.children) {
        if (typeof child === 'string') continue;
        if (predicate(child)) return child;
        const found = child.find(predicate);
        if (found) return found;
      }
    }
  }
  const document = { createElement: tag => new Node(tag) };
  const error = 'Near "SELEC": syntax error.';
  const solution = 'SELECT order_date FROM orders';
  const broken = "SELECT '<unsafe>' FROM orders ORDER SELEC order_date";
  const repair = yours => QueryFeedback.repairView(document,
    QueryFeedback.prepare({ sql: solution }, yours, { err: error }, null, true));
  const short = repair(broken);
  assert.equal(short.find(node => node.attributes.role === 'alert').text, 'One free fix. ' + error);
  assert.equal(short.find(node => node.tag === 'mark').text, 'SELEC');
  assert.equal(short.find(node => node.tag === 'pre').text, broken);
  assert.equal(short.find(node => node.tag === 'details'), undefined);
  assert.ok(!short.text.includes(solution));

  const longText = '/* ' + 'long note '.repeat(20) + '*/\n' + broken;
  const long = repair(longText);
  const preview = long.find(node => node.className === 'query-repair-preview');
  const disclosure = long.find(node => node.tag === 'details');
  const summary = disclosure.find(node => node.tag === 'summary');
  assert.notEqual(preview.text, longText);
  assert.equal(preview.find(node => node.tag === 'mark').text, 'SELEC');
  assert.equal(summary.text, 'Full query');
  disclosure.open = true;
  disclosure.listeners.get('toggle').forEach(listener => listener());
  assert.equal(summary.text, 'Show less');
  assert.equal(preview.hidden, true);
  assert.equal(disclosure.find(node => node.tag === 'pre').text, longText);
  assert.ok(!long.text.includes(solution));

  const Loot = require('../src/menu_activity_loot');
  assert.equal(Loot.queryDisclosure, QueryFeedback.queryDisclosure);
  const result = Loot.queryDisclosure(document,
    QueryFeedback.prepare({ sql: solution }, broken, { err: error }, null, true), true);
  assert.equal(result.open, true);
  assert.equal(result.find(node => node.tag === 'summary').text, 'Show less');
  assert.equal(result.find(node => node.className === 'query-solution').find(node => node.tag === 'pre').text, solution);
});

test('ranked Hesper’s actual offer stays registered and stale characters cannot accept it', () => {
  const hesper = { name: 'Hesper Coyle', kind: 'master', r: 1 };
  const visits = [];
  const actor = { dj: { 1: { ranked: true } }, seen: {} };
  const context = {
    FAST: () => true, CE: hesper, S: actor, registeredLegacy: null, FirstDay: require('../src/first_day'),
    TownDialogue: require('../src/town_dialogue'), SliceTrials: require('../src/slice_trials'),
    isMain: () => true, knowsCorin: () => false, staleDevice: () => false,
    bye: { t: 'Goodbye', a: 'closesheet' }, SB: null, guidePresentation: null, sceneUp: false,
    $: selector => { assert.equal(selector, '#sheet'); return {}; },
    Scene: { ents: () => [hesper], theftFacts: () => ({ distance: 1 }) },
    registeredMenus: { current: () => null }, registeredPlacesVisit: () => null,
    scheduleRegisteredReturn() {}, renderHud() {}, save() {},
    menuOk: () => ({ status: 'ok' }),
    registeredPlacesOpen: (pageId, visit) => { visits.push({ pageId, ...visit }); return true; }
  };
  const actions = source.match(/const registeredStoryActions = (new Set\(\[[\s\S]*?\]\));/);
  context.registeredStoryActions = vm.runInNewContext(actions[1], context);
  for (const name of ['beginSpeech', 'closeSay', 'dlg', 'openPlaceSpeech', 'registeredPlacesSpeak',
    'sponsorshipSource', 'sponsorshipOffer', 'acceptSponsorship', 'deferSponsorship', 'registeredPlacesReply']) {
    context[name] = loadHostFunction(name, context);
  }
  assert.equal(context.sponsorshipOffer(), true);
  const offer = visits[0];
  assert.equal(offer.pageId, 'town.rivals');
  assert.equal(offer.vendor, hesper);
  assert.deepEqual(Array.from(offer.speech.opts, option => option.t), ['Represent Tallyport', 'Decide later']);
  context.registeredPlacesReply(offer.speech.opts[1]);
  assert.equal(actor.seen['town.sponsor.hesper'], 1);
  assert.equal(actor.trialsSponsor, undefined);

  assert.equal(context.sponsorshipOffer(), true);
  const accept = visits.at(-1).speech.opts[0];
  context.staleDevice = () => true;
  context.registeredPlacesReply(accept);
  assert.equal(actor.trialsSponsor, undefined);
  context.staleDevice = () => false;
  context.Scene.theftFacts = () => ({ distance: 3 });
  context.registeredPlacesReply(accept);
  assert.equal(actor.trialsSponsor, undefined);
  context.Scene.theftFacts = () => ({ distance: 1 });
  context.registeredPlacesReply(accept);
  assert.equal(actor.trialsSponsor, 'hesper');
  assert.equal(visits.at(-1).pageId, 'town.rivals');
  const visitCount = visits.length;
  context.registeredPlacesReply(accept);
  assert.equal(visits.length, visitCount);

  assert.equal(context.dlg(hesper, 'Unsupported', [{ a: 'unregistered' }]), false);
  assert.equal(context.SB, null);
  assert.equal(visits.length, visitCount);
  context.registeredPlacesOpen = () => false;
  assert.equal(context.dlg(hesper, 'Rejected by the router', []), false);
  assert.equal(context.SB, null);
});

test('Reid separates five illustrated activities from conversation and rechecks reach', () => {
  const ReidLessons = require('../src/reid_lessons');
  const MenuGuidance = require('../src/menu_guidance');
  const CE = {lessonRole:'reid', name:'Reid Wagner'};
  const actor = {tut:1,reidLessons:{v:1,oats:true,active:'water'}};
  const entry = {pageId:'dialogue.activity',npcId:'reid-1'};
  const visit = {vendor:CE,replies:['catGood','catOnly']};
  const calls = [];
  let reachable = true;
  const context = {
    CE, S:actor, F:null, Q:null, DU:null, ReidLessons,
    farmReach:e=>e===CE && reachable,
    registeredPlacesVisit:e=>e===entry?visit:null,
    reidSelect:id=>calls.push(['lesson',id]),
    reidReplyOptions:ids=>ids, dlg:(e,line,ids)=>calls.push(['talk',e,ids]),
    menuOk:()=>({status:'ok'})
  };
  const read = loadHostFunction('registeredPlacesGuidance',context);
  const commands = loadHostFunction('registeredPlacesGuidanceCommands',context)();
  const [picker] = MenuGuidance.create({bind:(_,pages)=>pages});
  const view = picker.project(read(entry));
  assert.equal(view.layout,'sheet');
  assert.equal(view.surface,'activities');
  assert.deepEqual(Array.from(view.actions,action=>action.targetId),[...Object.keys(ReidLessons.titles),'talk']);
  assert.ok(view.actions.every(action=>action.icon));
  assert.equal(view.actions[0].label,'Foraging ✓');
  assert.equal(view.actions[2].accessibleLabel,'Farming, in progress');
  assert.equal(view.actions[5].label,'Talk to Reid');
  assert.deepEqual(calls,[]);
  commands.activity(entry,'talk');
  assert.deepEqual(calls,[['talk',CE,visit.replies]]);
  commands.activity(entry,'water');
  assert.deepEqual(calls[1],['lesson','water']);
  reachable=false;
  assert.equal(read(entry),null);
});

test('the live letter resolves authored portraits for each passage independently', () => {
  const vmContext = {
    S: { letter:0 }, F:null, Q:null, DU:null,
    illustratedSpeakers: new Set(['Odalys Brine','Ilva Thorne'])
  };
  const entry = { pageId:'journal.letter' };
  const authored = fs.readFileSync(path.join(__dirname, '../src/ilva_text.js'), 'utf8');
  const letter = vm.runInNewContext(authored + '\nIlvaText;').letter;
  const visit = { id:'letter', letter, passage:0 };
  vmContext.registeredPlacesVisit = current => current === entry ? visit : null;
  const handler = loadHostFunction('registeredPlacesGuidance', vmContext);
  assert.equal(handler(entry).portrait, undefined);
  visit.passage = 1;
  assert.equal(handler(entry).portrait, 'named-portrait:Odalys Brine');
  visit.passage = 2;
  assert.equal(handler(entry).portrait, 'named-portrait:Ilva Thorne');
  visit.passage = 0;
  assert.equal(handler(entry).portrait, undefined);
  vmContext.S.letter = 1;
  assert.equal(handler(entry), null);
});

function nativeWorkbenchFixture({ sandbox = false, submitted = [], focus = [] } = {}) {
  const doc = {
    createElement: tag => new Node(tag),
    createElementNS: (namespaceURI, tag) => Object.assign(new Node(tag), { namespaceURI })
  };
  class Node {
    constructor(tag) {
      Object.assign(this, { tag, ownerDocument: doc, children: [], dataset: {}, attrs: {},
        listeners: new Map(), className: '', classList: { toggle() {} }, isConnected: true });
    }
    get childElementCount() { return this.children.length; }
    append(...nodes) {
      for (const node of nodes) { node.parent = this; this.children.push(node); }
    }
    prepend(...nodes) { for (const node of nodes) node.parent = this; this.children.unshift(...nodes); }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    setAttribute(key, value) { this.attrs[key] = String(value); }
    hasAttribute(key) { return Object.hasOwn(this.attrs, key); }
    getAttribute(key) { return this.attrs[key] ?? null; }
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
    setRangeText(text, start, end) {
      this.value = this.value.slice(0, start) + text + this.value.slice(end);
      this.setSelectionRange(start + text.length, start + text.length);
    }
    matches(selector) {
      if (selector === '[hidden]') return Boolean(this.hidden);
      if (selector === '[inert]') return Boolean(this.inert);
      if (selector.startsWith('.')) return this.className.split(' ').includes(selector.slice(1));
      const attribute = /^(\w+)?\[([\w-]+)(?:="([^"]*)")?\]$/.exec(selector);
      if (!attribute) return this.tag === selector;
      const [, tag, name, value] = attribute;
      return (!tag || this.tag === tag) &&
        (value === undefined ? this.hasAttribute(name) : this.getAttribute(name) === value);
    }
    closest(selectors) {
      return selectors.split(/, */).some(selector => this.matches(selector)) ? this : this.parent?.closest(selectors);
    }
    *descendants() { for (const child of this.children) { yield child; yield* child.descendants(); } }
    querySelectorAll(selector) {
      const tokens = selector.split(' ');
      return [...this.descendants()].filter(node => tokens.length === 1 ? node.matches(selector) :
        node.matches(tokens.at(-1)) && node.parent?.closest(tokens[0]));
    }
    querySelector(selector) {
      if (selector.startsWith('#')) return [...this.descendants()].find(node => node.id === selector.slice(1));
      if (selector.startsWith('[')) return [...this.descendants()].find(node => node.matches(selector));
      return this.querySelectorAll(selector)[0];
    }
    contains(node) { return this === node || [...this.descendants()].includes(node); }
    addEventListener(type, fn, capture = false) {
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), { fn, capture }]);
    }
    dispatch(type, fields = {}) {
      const event = { target: this, detail: 0, defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; }, ...fields };
      const path = [];
      for (let node = this; node; node = node.parent) path.push(node);
      for (const capture of [true, false]) {
        for (const node of capture ? path.slice().reverse() : path) {
          if (event.stopped) break;
          event.currentTarget = node;
          for (const listener of node.listeners.get(type) ?? []) {
            if (listener.capture === capture) listener.fn(event);
          }
        }
      }
      return event;
    }
    click() { if (!this.disabled) this.dispatch('click'); }
    focus(options) { doc.activeElement = this; focus.push(options?.preventScroll); }
    blur() { if (doc.activeElement === this) doc.activeElement = null; }
  }
  const slot = doc.createElement('div');
  slot.className = 'legacy-sql-workbench';
  const view = doc.createElement('section');
  view.append(slot);
  const frame = sandbox ? { pageId: 'ledger.progress', section: 'sandbox' } : null;
  const task = { sandbox, schemaOnly: true };
  const context = {
    document: doc, $: selector => view.querySelector(selector),
    MenuSqlWorkbench: require('../src/menu_sql_workbench'),
    MenuInput: { isTouchReplay: event => event.replayed === true },
    jMenuId: () => 1, nativeWorkbenchBySlot: new WeakMap(), ready: true,
    Q: sandbox ? null : { kind: 'town-quest', step: 'turn', draft: 'SELECT FROM' },
    S: {}, A: { world: 0 }, ODX: null, DU: null, FI: null, WH: null, BJ: null, PK: null, F: null,
    COLS: {}, KB: { task, tables: [], run: 'Run', sys: false },
    con: { sql: '' },
    registeredMenus: { current: () => frame }, registeredLegacy: undefined,
    activeSandboxView: () => view, combatReferenceCommands: () => [],
    editCombatQuery(editor, text) {
      editor.setRangeText(text, editor.selectionStart, editor.selectionEnd);
    },
    hlTables: () => new Set(), SqlEd: require('../src/sqled'), vvFit() {},
    sqlHelp: () => null, saveLessonDraft() {}, runTownWork: sql => submitted.push(['work', sql]),
    runLearning: sql => submitted.push(['lesson', sql])
  };
  const start = source.indexOf('  function runNativeSql(');
  const end = source.indexOf('  function handleNativeSqlKey(', start);
  vm.runInNewContext(source.slice(start, end), context);
  context.incompleteSql = loadHostFunction('incompleteSql', context);
  context.runQ = loadHostFunction('runQ', context);
  context.hlSync = loadHostFunction('hlSync', context);
  const mount = loadHostFunction('drawNativeWorkbench', context);
  function open(kind, draft) {
    if (!sandbox) context.Q = { kind, step: 'turn', draft };
    const next = doc.createElement('div');
    next.className = slot.className;
    view.replaceChildren(next);
    mount(next);
    return { editor: next.querySelector('textarea'),
      button: label => next.querySelectorAll('button').find(node =>
        (node.getAttribute('aria-label') ?? node.textContent) === label) };
  }
  return { context, open };
}

test('native Run click submits town work and Ledger practice through the real query router', () => {
  const submitted = [];
  const { context, open } = nativeWorkbenchFixture({ submitted });
  let controls = open('town-quest', 'SELECT FROM');
  controls.editor.focus();
  const press = controls.button('Run').dispatch('pointerdown', { button: 0, detail: 1 });
  assert.equal(press.defaultPrevented, false);
  assert.equal(context.document.activeElement, controls.editor);
  assert.deepEqual(submitted, []);
  controls.button('Run').dispatch('click', { detail: 1 });
  assert.equal(context.document.activeElement, controls.editor);
  controls = open('learning', 'SELECT role FROM sales_staff');
  controls.button('Run').click();
  controls.button('Run').disabled = true;
  controls.button('Run').dispatch('click', { detail: 1 });
  controls = open('town-quest', 'SELECT sku FROM stock');
  assert.equal(controls.editor.dispatch('keydown', { key: 'Enter', ctrlKey: true }).defaultPrevented, true);
  context.registeredMenus.current = () => ({ pageId: 'bag.items' });
  controls.editor.dispatch('keydown', { key: 'Enter', ctrlKey: true });
  controls.button('Run').click();
  assert.deepEqual(submitted, [['work', 'SELECT FROM'], ['lesson', 'SELECT role FROM sales_staff'],
    ['work', 'SELECT sku FROM stock']]);
});

test('SQL clause insertion replaces a selected token without moving it to another line', () => {
  const context = { SqlEd: require('../src/sqled') };
  for (const name of ['queryInsertion', 'insertIntoQuery', 'upWord', 'insertListedQuery', 'editCombatQuery']) {
    context[name] = loadHostFunction(name, context);
  }
  const field = {
    value: 'SELECT name replace_me items', selectionStart: 12, selectionEnd: 22,
    setRangeText(text, start, end) {
      this.value = this.value.slice(0, start) + text + this.value.slice(end);
      this.selectionStart = this.selectionEnd = start + text.length;
    }
  };
  context.editCombatQuery(field, 'FROM', 'clause');
  assert.equal(field.value, 'SELECT name FROM  items');
  assert.equal(field.selectionStart, 17);
  field.value = 'SELECT name';
  field.selectionStart = field.selectionEnd = field.value.length;
  context.editCombatQuery(field, 'FROM', 'clause');
  assert.equal(field.value, 'SELECT name\nFROM ');
});

test('native SQL Help exposes a named region without changing the focused draft', () => {
  const { context, open } = nativeWorkbenchFixture();
  const { editor, button } = open('town-quest', 'SELECT 17');
  const slot = editor.closest('.legacy-sql-workbench');
  const help = slot.querySelector('[aria-label="Query help"]');
  assert.equal(help.getAttribute('role'), 'region');
  assert.equal(help.hidden, true);
  context.queryHelpForNative = loadHostFunction('queryHelpForNative', context);
  context.kbView = loadHostFunction('kbView', context);
  const draw = loadHostFunction('drawNativeWorkbench', context);
  context.kbDraw = () => draw(slot);
  context.fitAll = () => {};
  context.kbFocus = () => editor.focus({ preventScroll: true });
  context.queryReferenceHTML = () => '<h3>Help with this query</h3>';
  editor.focus();
  editor.setSelectionRange(8, 8);
  button('Help').click();
  assert.equal(help.hidden, false);
  assert.equal(button('Help').getAttribute('aria-pressed'), 'true');
  assert.match(help.innerHTML, /Help with this query/);
  assert.equal(context.document.activeElement, editor);
  assert.equal(editor.value, 'SELECT 17');
  assert.deepEqual([editor.selectionStart, editor.selectionEnd], [8, 8]);
  button('Help').click();
  assert.equal(help.hidden, true);
});

test('the registered SQL owner only replays live authored controls from its current workspace', () => {
  const { context, open } = nativeWorkbenchFixture();
  const { editor, button } = open('town-quest', 'SELECT ');
  const surface = editor.closest('.sql-workbench');
  const page = editor.closest('.legacy-sql-workbench');
  const entry = { pageId: 'combat.query', instanceId: 7 };
  page.dataset.menuPage = entry.pageId;
  const find = page.querySelector.bind(page);
  page.querySelector = selector => selector === '.sql-workbench:not([hidden], [inert])' ? surface : find(selector);
  let active = true;
  context.currentMenuEntry = candidate => active && candidate === entry;
  context.registeredActivity = {};
  context.registeredHost = { querySelector: () => page, contains: node => node === page };
  const input = loadHostFunction('registeredActivityInput', context);
  const binding = input(entry);
  const tables = button('Tables');
  assert.equal(binding.identity, surface);
  assert.equal(binding.replayTouchControl(entry, tables), true);
  assert.equal(binding.replayTouchControl(entry, editor), false);
  assert.equal(binding.replayTouchControl(entry, button('Help')), false);
  assert.equal(binding.replayTouchControl({ ...entry }, tables), false);
  tables.setAttribute('aria-disabled', 'true');
  assert.equal(binding.replayTouchControl(entry, tables), false);
  tables.setAttribute('aria-disabled', 'false');
  button('Show keys').click();
  button('Symbols').click();
  const prior = button('>=');
  assert.equal(binding.replayTouchControl(entry, prior), true);
  button('Letters').click();
  assert.equal(binding.replayTouchControl(entry, prior), false);
  surface.inert = true;
  assert.equal(binding.replayTouchControl(entry, tables), false);
  surface.inert = false;
  active = false;
  assert.equal(binding.replayTouchControl(entry, tables), false);
});

test('SQL focus preserves the selection and the game keyboard only opens explicitly', () => {
  const { open } = nativeWorkbenchFixture();
  const { editor, button } = open('town-quest', 'SELECT 42');
  const keyboard = editor.closest('.sql-workbench').querySelector('.combat-query-keys');
  const press = { pointerType: 'touch', pointerId: 2, isPrimary: true, button: 0, clientX: 30, clientY: 40 };
  editor.focus();
  editor.setSelectionRange(7, 9);
  editor.dispatch('pointerdown', press);
  editor.dispatch('pointerup', press);
  editor.dispatch('click', { detail: 1 });
  assert.equal(editor.inputMode, 'none');
  assert.equal(keyboard.hidden, true);
  assert.equal(button('Symbols').hidden, true);
  assert.deepEqual([editor.selectionStart, editor.selectionEnd], [7, 9]);
  button('Show keys').click();
  assert.equal(keyboard.hidden, false);
  assert.equal(button('Symbols').hidden, false);
  button('q').click();
  assert.equal(editor.value, 'SELECT q');
  assert.equal(editor.inputMode, 'none');
  button('Hide keys').click();
  assert.equal(keyboard.hidden, true);
});

test('the shared SQL workbench hands Assist the exact draft and rejects unfilled guided SQL before Run', () => {
  const { open } = nativeWorkbenchFixture();
  const { editor: fixtureEditor } = open('town-quest', '');
  const doc = fixtureEditor.ownerDocument;
  const slot = fixtureEditor.closest('.legacy-sql-workbench');
  const original = { sql: '  SELECT 42 ', start: 7, end: 10, scrollTop: 4, scrollLeft: 5 };
  const guided = { sql: 'SELECT ⟦field⟧ FROM orders', start: 7, end: 14, scrollTop: 0 };
  let originalDraft, changed, showingGuide = false, explaining = false;
  const workbench = require('../src/menu_sql_workbench').create('test-assist', {
    draft: () => '',
    edit() {},
    help: {
      initial: () => original,
      state: () => ({
        assistLabel: 'Assist I', assistDetail: 'Show a starting point',
        restoreLabel: showingGuide ? 'Restore my SQL' : null,
        gaps: showingGuide ? [{ label: 'Choose a field' }] : [],
        explainLabel: 'Explain SQL',
        explanation: explaining ? 'SELECT chooses columns.' : null
      }),
      assist(draft) {
        originalDraft = draft;
        showingGuide = true;
        return guided;
      },
      restore() {
        showingGuide = false;
        return originalDraft;
      },
      changed(draft) { changed = draft; },
      beforeRun: draft => !draft.sql.includes('⟦'),
      explain() { explaining = true; }
    }
  });
  const host = doc.createElement('div');
  slot.append(host);
  workbench.mount(host);
  const editor = host.querySelector('textarea');
  const button = name => host.querySelectorAll('button').find(button => button.textContent === name);
  button('Assist I').click();
  assert.deepEqual(
    [originalDraft.sql, originalDraft.start, originalDraft.end, originalDraft.scrollTop, originalDraft.scrollLeft],
    [original.sql, original.start, original.end, original.scrollTop, original.scrollLeft]
  );
  assert.equal(editor.value, guided.sql);
  assert.equal(editor.selectionStart, guided.start);
  assert.equal(editor.selectionEnd, guided.end);
  assert.equal(workbench.beforeRun(), false);
  editor.value = 'SELECT id FROM orders';
  editor.dispatch('input');
  assert.equal(changed.sql, editor.value);
  assert.equal(workbench.beforeRun(), true);
  button('Explain SQL').click();
  assert.equal(button('Explain SQL').getAttribute('aria-expanded'), 'true');
  button('Restore my SQL').click();
  assert.deepEqual([editor.value, editor.selectionStart, editor.selectionEnd], [original.sql, original.start, original.end]);
});

test('craft output art uses the existing item renderer and never draws live randomness', () => {
  const unexpectedDraw = () => assert.fail('preview consumed live randomness or an item ID');
  const context = vm.createContext({ EquipmentRules: require('../src/equipment_rules'),
    rid: unexpectedDraw, rnd: unexpectedDraw, rint: unexpectedDraw, pick: unexpectedDraw });
  vm.runInContext(source.slice(source.indexOf('  const SLOTS ='), source.indexOf('  const worth =')), context);
  const start = source.indexOf('  const craftOutputPreviews =');
  const end = source.indexOf('  function startShopCraft(', start);
  const { preview, fitting, previews } = vm.runInContext(source.slice(start,end) +
    '\n({ preview:craftOutputIcon, fitting:renderCraftFitting, previews:craftOutputPreviews })', context);
  const itemIcon = item => item.ic + ' · ' + (item.equipment?.material ?? 'none');
  const render = loadHostFunction('renderShopFeatureArt', { craftOutputPreviews:previews, renderCraftFitting:fitting, itemIcon });
  const art = [];
  const classes = [];
  const slot = { ownerDocument:{ createElement: () => ({style:{},setAttribute(){}}) }, append: node => art.push(node),
    firstElementChild:{ classList:{ add: name => classes.push(name) } } };
  for (const [gearSlot, template, material, expected] of [
    ['armor',{name:'Plate Cuirass'},'steel','armor_3'], ['armor',{name:'Chain Shirt'},'steel','armor_2'],
    ['armor',{name:'Leather Jerkin'},'waxed','armor_1'], ['armor',{name:'Travelling Robe'},'linen','cloak_1'],
    ['shield',{name:'Wooden Shield'},'yew','shield_1'], ['head',{name:'Steel Helm'},'steel','hq3'],
    ['hands',{name:'Leather Gloves'},'waxed','hq7'], ['feet',{name:'Leather Boots'},'waxed','hq10'],
    ['cloak',{name:'Wool Cloak'},'linen','hq12'], ['ring',{name:'Ring'},undefined,'ring_3'],
    ['charm',{name:'Ring'},undefined,'charm_3']
  ]) {
    const selection = { slot:gearSlot, template, material };
    const recipe = { id:'uncommon', gear:true };
    const key = preview(recipe,3,selection);
    assert.equal(preview(recipe,3,selection),key);
    assert.equal(render(slot,key),true);
    assert.equal(slot.innerHTML,expected + ' · ' + (material ?? 'none'));
  }
  for (const [w, material] of [['swords','steel'],['fencing','steel'],['archery','yew'],['magery','yew']]) {
    for (const id of ['uncommon','rare','epic','legendary']) {
      const key = preview({ id, gear:true },6,{slot:'weapon',template:{w},material});
      const item = previews.get(key);
      assert.ok(item.ic && Number.isInteger(item.v));
      assert.equal(item.w,w);
      assert.equal(item.equipment.material,material);
      assert.equal(item.equipment.baseRarity,id);
    }
  }
  assert.deepEqual(classes,[]);
  const sword = preview({id:'uncommon',gear:true},3,{slot:'weapon',template:{w:'swords'},material:'steel'});
  assert.equal(render(slot,sword),true);
  assert.deepEqual(classes,['craft-weapon-art']);
  assert.equal(preview({id:'tonic'},1),'draught');
  assert.equal(preview({id:'scroll'},1),'hintkey');
  assert.equal(preview({id:'spellscroll',ic:'scroll_spell'},1),'scroll_spell');
  for (const id of ['chest','bed','shelf']) assert.equal(render(slot,preview({id},1)),true);
  assert.deepEqual(art.map(node=>node.style.backgroundPosition),['0% 100%','0% 0%','50% 100%']);
  assert.equal(new Set(art.map(node=>node.style.backgroundImage)).size,1);
  assert.match(art[0].style.backgroundImage,/estates\/catalog-interiors\.webp/);
});

test('workshop art resolves the registered alchemy and crafting illustration keys', () => {
  const assets = [];
  const slot = { ownerDocument: { createElement: tag => { assert.equal(tag, 'img'); return {}; } },
    append: node => assets.push([node.src, node.alt]) };
  const WorkshopKits = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '../src/workshop_kits.js'), 'utf8') + '\nWorkshopKits');
  const renderArt = loadHostFunction('renderShopFeatureArt', { WorkshopKits });
  assert.equal(renderArt(slot, 'workshop-alchemy-2'), true);
  assert.equal(renderArt(slot, 'workshop-crafting-3'), true);
  assert.equal(renderArt(slot, 'workshop-alchemy-9'), false);
  assert.equal(renderArt(slot, 'sword'), false);
  assert.deepEqual(assets, [[WorkshopKits.art('alchemy', 2), ''], [WorkshopKits.art('crafting', 3), '']]);
  assert.notEqual(assets[0][0], assets[1][0]);
});

test('practice launchers expose only the fixed actions used by shipped scenarios', () => {
  const launches = [];
  const scope = { actorId: 'student', worldId: 1, sessionId: 'practice' };
  const entry = { ...scope, pageId: 'bag.items', instanceId: 1 };
  const shell = { current: () => entry };
  const activity = require('../src/menu_activity_host').create({
    scope: () => scope, shell: () => shell,
    readers: { 'loot.lock': () => ({ contextId: 'chest-1', actions: [
      { id: 'loot.unlock', target: 'force', revision: 2 }
    ] }) },
    commands: { 'loot.unlock': (...args) => { launches.push(args); return { status: 'ok' }; } }
  });
  const provider = activity.providers[0].create();
  const control = {
    dataset: { menuAction: 'loot.unlock' }, disabled: false,
    getAttribute: () => null, closest: () => null,
    click: () => provider.dispatch(control.dataset.menuAction, control.dataset.menuTarget, entry)
  };
  const context = {
    PracticeBoot: { active: true, departed: () => false },
    registeredMenus: shell, currentMenuEntry: active => active === entry,
    registeredHost: { querySelectorAll: () => [control] },
    registeredActivity: activity,
    registeredPlayer: { host: { route(intent, caller) { launches.push(intent.params.rowId); assert.equal(caller, entry); } } },
    farmScreen: { bagStacks: () => [{ key: 'specimen:fungus-wavy-cap' }] },
    routeHudDestination: ({ t }) => launches.push(t),
    ACT: { savefile: () => assert.fail('A practice launcher accessed an unrelated action') }
  };
  context.activatePracticeMenuAction = loadHostFunction('activatePracticeMenuAction', context);
  const run = loadHostFunction('runPracticeScenarioAction', context);
  const scenarios = fs.readFileSync(path.join(__dirname, '../src/practice_scenarios.js'), 'utf8');
  const requested = [...scenarios.matchAll(/\bact\('([a-z]+)'/g)].map(([, id]) => id);
  assert.ok(requested.length >= 25);
  for (const id of requested) assert.ok(run.toString().includes("case '" + id + "'"), id);

  run('tab', { t: 'bag' });
  run('farmgood', { k: 'specimen:fungus-wavy-cap' });
  assert.throws(() => run('farmgood', { k: 'missing' }), /Practice action unavailable/);
  assert.throws(() => run('savefile'), /Practice action unavailable/);
  assert.throws(() => run('lockwork', { kind: 'force' }), /Practice action unavailable/);
  entry.pageId = 'loot.lock';
  entry.params = { contextId: 'chest-1', subject: 'treasure' };
  control.dataset.menuTarget = provider.view(entry).dock.actions[0].targetId;
  run('lockwork', { kind: 'force' });
  assert.throws(() => run('lockwork', { kind: 'lock' }), /Practice action unavailable/);
  control.disabled = true;
  assert.throws(() => run('lockwork', { kind: 'force' }), /Practice action unavailable/);
  context.PracticeBoot.active = false;
  run('tab', { t: 'ledger' });
  assert.deepEqual(launches, ['bag', JSON.stringify(['items', 'farm', 'specimen:fungus-wavy-cap']), ['treasure', 2, 'force']]);
});

test('hosted poker selects one live quoted buy-in through the registered command', () => {
  const Activity = require('../src/menu_activity_host');
  const scope = { actorId: 'student', worldId: 1, sessionId: 'practice' };
  const commands = [];
  const subject = { region: 1, table: 0 };
  let entry, revision = 2, activeScope = scope, denied = false, opened;
  const shell = {
    current: () => entry,
    open: frame => { entry = { ...scope, ...frame, instanceId: 3 }; return { status: 'ok' }; }
  };
  const host = Activity.create({
    scope: () => activeScope, shell: () => shell,
    readers: { 'games.poker.rules': () => ({ contextId: 'tallyport', actions: [
      { id: 'games.pokerSit', target: 40, revision, reason: denied ? 'Need more gold' : undefined },
      { id: 'games.pokerSit', target: 100, revision }
    ] }) },
    commands: { 'games.pokerSit': (...args) => { commands.push(args); return { status: 'ok' }; } }
  });
  const provider = host.providers[0].create();
  host.open('games.poker.rules', subject);
  const actual = provider.view(entry).dock.actions[0];
  const bare = { dataset: { menuAction: actual.id, menuTarget: '40' },
    getAttribute: () => null, closest: () => null, click: () => assert.fail('Unbound buy-in') };
  const button = { ...bare, dataset: { menuAction: actual.id, menuTarget: actual.targetId },
    click: () => provider.dispatch(actual.id, actual.targetId, entry) };
  const context = {
    PracticeBoot: { active: true, departed: () => false },
    registeredMenus: shell, registeredActivity: host,
    currentMenuEntry: frame => activeScope === scope && frame === entry,
    registeredHost: { querySelectorAll: () => [bare, button] },
    pkRules: (region, table) => { opened = { region, table }; host.open('games.poker.rules', opened); }
  };
  context.activatePracticeMenuAction = loadHostFunction('activatePracticeMenuAction', context);
  const run = loadHostFunction('runPracticeScenarioAction', context);
  run('pksit', { r: 1, n: 40 });
  assert.deepEqual(commands, [[subject, 2, 40]]);
  revision++;
  assert.throws(() => run('pksit', { r: 1, n: 40 }), /Practice action unavailable/);
  revision--;
  denied = true;
  assert.throws(() => run('pksit', { r: 1, n: 40 }), /Practice action unavailable/);
  denied = false;
  activeScope = { ...scope, worldId: 2 };
  assert.throws(() => run('pksit', { r: 1, n: 40 }), /Practice action unavailable/);
  assert.equal(host.targetFor(entry, actual.id, 40), null);
  activeScope = scope;
  run('pksit', { r: 8, table: 1, n: 40 });
  assert.deepEqual(opened, { region: 8, table: 1 });
  assert.deepEqual(commands.at(-1), [opened, 2, 40]);
});

test('delegated native actions require a live surface and reject registered or inherited actions', () => {
  const menu = () => {};
  const journal = () => {};
  let active;
  const context = {
    nativeActionSurface: 'native surface', registeredMenus: { current: () => active },
    registeredLegacy: undefined, PracticeBoot: { active: false }, openHudJournal: journal,
    currentMenuEntry: entry => entry === active,
    ACT: { menu }
  };
  context.$ = selector => selector === '#nav' ? { contains: control => Boolean(control.closest('#nav')) } : null;
  context.registeredHost = { hasAttribute: () => false };
  context.S = {};
  context.A = {world:'home'};
  context.LB = {owner:context.S,worldId:'home',satchel:{}};
  context.jMenuId = () => 7;
  context.activeSatchel = loadHostFunction('activeSatchel',context);
  context.fieldLootInput = loadHostFunction('fieldLootInput',context);
  context.currentHudSwitchControl = loadHostFunction('currentHudSwitchControl', context);
  const resolve = loadHostFunction('nativeMenuAction', context);
  const button = (id, selectors, attached = true) => ({
    isConnected: attached, dataset: { a: id },
    closest: selector => selectors.includes(selector) ? true : null,
    hasAttribute: key => key === 'data-document-navigation'
  });
  assert.equal(resolve(button('menu', ['native surface'])), menu);
  assert.equal(resolve(button('menu', [])), undefined);
  assert.equal(resolve(button('menu', ['native surface'], false)), undefined);
  assert.equal(resolve(button('constructor', ['native surface'])), undefined);
  assert.equal(resolve(button('menu', ['native surface', '[hidden], [inert], #registered-menu'])), undefined);
  assert.equal(resolve(button('journal', ['native surface', '#nav'])), journal);

  active = { pageId: 'bag.items' };
  assert.equal(resolve(button('menu', ['native surface'])), undefined);
  context.registeredLegacy = { caller: active };
  assert.equal(resolve(button('menu', ['native surface'])), menu);
  active = { pageId: 'bag.items' };
  assert.equal(resolve(button('menu', ['native surface'])), undefined);
  context.registeredLegacy = undefined;
  context.PracticeBoot.active = true;
  assert.equal(resolve(button('menu', ['native surface', '#practice-bar'])), menu);
  active = {pageId:'loot',params:{subject:7}};
  const field = button('menu',['native surface','#combat-bar,#combat-context,#combat-target,#stage,#combat-result']);
  assert.equal(resolve(field), menu);
  assert.equal(resolve(button('menu',['native surface','#nav'])), undefined);
  context.A.world='other';
  assert.equal(resolve(field), undefined);
});

test('player commands require the currently active entry and live session identity', () => {
  let scope = { actorId: 'hero', worldId: 'home', sessionId: 'menu-session-1' };
  const entry = { ...scope, instanceId: 4, pageId: 'ledger.progress', section: 'sandbox' };
  const matches = loadHostFunction('currentMenuEntry', {
    registeredMenus: { current: () => entry }, menuScope: () => scope
  });

  assert.equal(matches({ ...entry }), true);
  for (const [field, value] of Object.entries({
    actorId: 'rival', worldId: 'other', sessionId: 'old', instanceId: 2,
    pageId: 'bag.items', section: 'exams'
  })) {
    assert.equal(matches({ ...entry, [field]: value }), false, field);
  }
  scope = { ...scope, sessionId: 'menu-session-2' };
  assert.equal(matches(entry), false);
});

test('a queued trade cannot mutate an identically named world on a replaced account', async () => {
  let continueTrade;
  let writes = 0;
  const context = {
    S: { uid: 'hero' }, A: { world: 'home' },
    staleDevice: () => false,
    farmCommit: change => { writes++; return change(); },
    fishingExclusive: commit => new Promise(resolve => { continueTrade = () => resolve(commit()); })
  };
  const transaction = loadHostFunction('castTransaction', context);
  const receipt = { status: 'committed' };
  const valid = transaction(() => receipt);
  continueTrade();
  assert.equal(await valid, receipt);
  assert.equal(writes, 1);

  const pending = transaction(() => assert.fail('stale transaction ran'));
  context.A = { ...context.A };
  continueTrade();
  assert.equal(await pending, null);
  assert.equal(writes, 1);
});

test('Bag capacity counts inventory instances, including equipped gear and trophies', () => {
  const portrait = fs.readFileSync(path.join(__dirname, '../src/character_portrait.js'), 'utf8');
  const inventoryArt = vm.runInNewContext(portrait + '\nCharacterPortrait.iconKey', {
    CharacterIdentity: require('../src/character_identity')
  });
  const equipped = { id: 'coat', slot: 'armor', name: 'Leather Coat', ic: 'coat' };
  const trophy = { id: 'trophy', name: 'Trophy', ic: 'trophy', trophy: true };
  const rod = { id: 'rod', name: 'Loan rod', ic: 'rod', rarity: 'common' };
  const bag = loadHostFunction('registeredBag', {
    S: { inv: [equipped, trophy], eq: { armor: 'coat' }, gold: 17, scr: {}, bandages: 9 },
    SLOTS: ['armor'], FOOD: {}, SPECIAL: [], RAR: ['common'],
    inventoryArt, bagGear: () => [equipped, trophy, rod],
    bagSlotName: slot => slot, bagGearRecord: () => ({}), bagReviewRow: row => row, bagSupplyRecord: () => ({}),
    progressionView: () => ({ level: 2 }), equipmentRequirement: () => 1,
    have: () => 0, farmScreen: { bagStacks: () => [] },
    FieldJournal: { leaves: () => [] }, CMap: { ownedRegions: () => [], atlasCustody: () => null },
    HousingFurnishings: { recovery: () => [] }, houseWorld: () => ({})
  })();
  assert.equal(bag.capacity.used, 2);
  assert.equal(bag.capacity.max, 60);
  assert.equal(bag.equipment[0].id, 'coat');
  assert.equal(bag.equipment[0].icon, 'gear/armor-leather');
  assert.equal(bag.otherItems.find(item => item.id === 'bandages').icon, 'bandages');
  assert.equal(bag.spareGear.find(item => item.id === 'trophy').icon, 'trophy');
  assert.deepEqual(Array.from(bag.spareGear, item => item.id), ['rod', 'trophy']);
  assert.ok(bag.otherItems.some(item => item.id === 'bandages' && item.count === 9));
});

test('registered equipment gestures expire when the item, slot or active route changes', () => {
  const gear = { id: 'sword', slot: 'weapon' };
  const actor = { eq: {} };
  const entry = { pageId: 'bag.items', instanceId: 4 };
  const node = { isConnected: true };
  const host = { hidden: false, contains: item => item === node, querySelector: () => null };
  let active = entry;
  const context = {
    S: actor, $: () => ({ hidden: true }), registeredHost: host,
    currentMenuEntry: frame => frame === active,
    registeredLegacy: null, gearById: id => id === gear.id ? gear : null
  };
  const current = loadHostFunction('gearDragIsCurrent', context);
  const drag = { actor, entry, surface: host, item: node, source: { ...gear, worn: false } };
  assert.equal(current(drag), true);
  actor.eq.weapon = gear.id;
  assert.equal(current(drag), false);
  drag.source.worn = true;
  assert.equal(current(drag), true);
  active = { ...entry, instanceId: 5 };
  assert.equal(current(drag), false);
  active = entry;
  host.querySelector = () => ({});
  assert.equal(current(drag), false);
});

test('Journal follow destinations come from live incomplete tasks and preserve selection', () => {
  const selected = { taskId: 'guide', status: 'active', target: { kind: 'npc', role: 'guide' } };
  const completed = { taskId: 'delivery', status: 'complete', target: { kind: 'npc', role: 'banker' } };
  const journal = loadHostFunction('registeredJournalTasks', {
    trackedTasks: () => ({ rows: [selected, completed], selected })
  })();
  assert.equal(journal.selected, journal.rows[0]);
  assert.equal(journal.rows[0].destination, selected.target);
  assert.equal(journal.rows[1].destination, undefined);
});

test('a rejected dungeon command leaves the activity open', () => {
  let accepted = false;
  let closes = 0;
  const command = loadHostFunction('registeredDungeonCommand', {
    DP: { runActivity: (operation, subject, revision) => accepted &&
      operation === 'dungeon.return' && subject === 'return-pad' && revision === 2 },
    registeredMenus: { current: () => ({}), close: () => { closes++; } },
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  });
  assert.equal(command('dungeon.return', 'return-pad', 2).status, 'rejected');
  assert.equal(closes, 0);
  accepted = true;
  assert.equal(command('dungeon.return', 'return-pad', 2).status, 'ok');
  assert.equal(closes, 1);
});

test('Character point drafts keep Back to the caller and guard root exit', () => {
  const root = { pageId: 'character', instanceId: 8 };
  const detail = { pageId: 'character.detail', instanceId: 9, callerInstanceId: 8 };
  const guard = loadHostFunction('registeredCharacterGuard', {
    characterDraft: () => ({ kind: 'skills', values: { swords: 1 } })
  });
  assert.equal(guard(detail, { operation: 'back', destination: root }), undefined);
  assert.equal(guard(root, { operation: 'section' }), undefined);
  assert.equal(guard(root, { operation: 'close' }).status, 'confirm');
  assert.equal(guard({ ...root, callerInstanceId: 7 }, { operation: 'back', destination: { instanceId: 7 } }).status, 'confirm');
  assert.equal(guard(detail, { operation: 'close' }), undefined);
  assert.equal(guard(root, { operation: 'open', destination: { instanceId: 10 } }).status, 'confirm');
});

test('a roster scope is actorless and expires when the same character enters play', () => {
  const actor = { uid: 'hero' };
  const context = {
    S: actor, A: { world: 0 },
    registeredStartup: true, menuOwner: undefined, menuAccount: undefined, menuTitle: undefined, menuSerial: 0
  };
  const scope = loadHostFunction('menuScope', context);
  const roster = scope();
  assert.equal(roster.actorId, undefined);
  assert.equal(roster.worldId, 0);
  context.S = { uid: 'selected' };
  assert.equal(scope().sessionId, roster.sessionId);
  context.registeredStartup = false;
  assert.equal(scope().actorId, 'selected');
  assert.notEqual(scope().sessionId, roster.sessionId);
});

test('inactive HUD destinations preserve the live scene and the suspended caller', () => {
  const actor = { path: 'warrior' };
  const settled = { st: 'after' };
  const calls = [];
  let stale = true;
  const context = {
    S: actor, sceneOwner: actor, sceneUp: true, F: settled, Q: null, DU: null, ODX: null,
    rankedBout: null, DG: null, NAV: [['world'], ['map'], ['bag']],
    registeredPlayer: {}, registeredLegacy: undefined, registeredMenus: { current: () => undefined },
    registeredPlaces: { supportsArea: id => id === 'map' },
    openingPresentation: () => false, staleDevice: () => stale,
    hasResolvedCombat: () => context.F === settled,
    registeredPlacesOpen: id => { calls.push(id); return true; },
    routeRegisteredPlayerTab: ({ t }) => calls.push(t),
    returnFromRegisteredLegacy: () => { calls.push('resume'); return { status: 'stale' }; },
    retireCombatResult: () => { calls.push('retire'); context.F = null; },
    recordRegisteredMenuVisit: id => calls.push('visit-' + id),
    menuOk: () => ({ status: 'ok' }),
    unCoach: id => calls.push('clear-' + id)
  };
  context.canOpenHudDestination = loadHostFunction('canOpenHudDestination', context);
  context.registeredPlacesOpenMap = loadHostFunction('registeredPlacesOpenMap', context);
  const route = loadHostFunction('routeHudDestination', context);
  route({ t: 'bag' });
  route({ t: 'map' });
  assert.deepEqual(calls, []);
  assert.equal(context.F, settled);

  stale = false;
  context.registeredLegacy = {};
  route({ t: 'bag' });
  assert.deepEqual(calls, ['resume']);
  assert.equal(context.F, settled);

  context.registeredLegacy = undefined;
  route({ t: 'map' });
  assert.deepEqual(calls, ['resume', 'retire', 'map', 'visit-map', 'clear-map']);
  assert.equal(context.F, null);
});

test('a guarded HUD replacement does not record a tutorial visit', () => {
  let result = { status: 'pending' };
  let visits = 0;
  const recordRegisteredMenuVisit = loadHostFunction('recordRegisteredMenuVisit', {
    Prologue: { viewed: () => { visits++; return {}; } },
    S: { prologue: {} }, boatActive: () => true,
    document: { querySelector: () => null }, save: () => true
  });
  const open = loadHostFunction('routeRegisteredPlayerTab', {
    registeredPlayer: { openBag: () => result }, recordRegisteredMenuVisit, registeredResult: () => {}
  });
  assert.equal(open({ t: 'bag' }), true);
  assert.equal(visits, 0);
  result = { status: 'ok' };
  assert.equal(open({ t: 'bag' }), true);
  assert.equal(visits, 1);
});

test('an equipped slot opens its registered record using the live instance', () => {
  const item = { id: 'sword-14', slot: 'weapon' };
  const actor = { eq: { weapon: item.id } };
  const detail = loadHostFunction('equippedDetailIntent', {
    S: actor, SLOTS: ['weapon', 'armor'], gearById: id => id === item.id ? item : null
  });
  const intent = detail('weapon');
  assert.equal(intent.pageId, 'bag.item');
  assert.equal(intent.params.sourceSection, 'equipment');
  assert.equal(intent.params.rowId, '["equipment","gear","sword-14"]');
  assert.equal(detail('armor'), undefined);
  actor.eq.weapon = 'gone';
  assert.equal(detail('weapon'), undefined);
});

test('menu launch captures the activated control even when touch does not focus it', () => {
  const context = { menuLauncher: undefined };
  const withLauncher = loadHostFunction('withMenuLauncher', context);
  const bag = { id: 'hud-bag' }, nested = { id: 'nested' };
  withLauncher(bag, () => {
    assert.equal(context.menuLauncher, bag);
    assert.throws(() => withLauncher(nested, () => {
      assert.equal(context.menuLauncher, nested);
      throw new Error('nested action failed');
    }), /nested action failed/);
    assert.equal(context.menuLauncher, bag);
  });
  assert.equal(context.menuLauncher, undefined);
});

test('Sandbox table links include character data and reject unknown table identities', () => {
  const names = ['orders', 'my_skills', 'bestiary', 'my_bag', 'my_materials', 'recipes'];
  const ledger = loadHostFunction('registeredLedger', {
    sandboxTableNames: () => names,
    Engine: { atlas: () => [{ name: 'orders', note: 'Receipts', cols: [
      { name: 'order_id', type: 'INTEGER', pk: true }
    ] }] }
  });
  const directory = ledger('ledger.sandbox.tables');
  assert.deepEqual(Array.from(directory.rows, row => row.id), names);
  assert.equal(ledger('ledger.sandbox.table', { recordId: 'orders' }).details, 'order_id · INTEGER · Key');
  assert.equal(ledger('ledger.sandbox.table', { recordId: 'my_bag' }).title, 'my_bag');
  assert.equal(ledger('ledger.sandbox.table', { recordId: 'unlisted' }), undefined);
});

test('Ledger owner reads and commands run through the active entry', () => {
  const entry = { pageId: 'ledger.exams.practice', params: { recordId: 'services' } };
  const model = { title: 'Exam practice' };
  let commands = 0;
  let live = true;
  const read = loadHostFunction('registeredLedger', {
    registeredLedgerRecord: (page, params, frame) => {
      assert.equal(page, entry.pageId);
      assert.equal(params, entry.params);
      assert.equal(frame, entry);
      return model;
    }
  });
  assert.equal(read(entry.pageId, entry.params, entry), model);
  const execute = loadHostFunction('registeredPlayerCommand', {
    currentMenuEntry: () => live,
    registeredLedgerCommand: (intent, frame) => {
      assert.equal(intent.operation, 'exam.answer');
      assert.equal(frame, entry);
      commands++;
      return { status: 'ok' };
    },
    menuRejected: reason => ({ status: 'rejected', reason })
  });
  const intent = { type: 'ledger.command', operation: 'exam.answer' };
  assert.equal(execute(intent, { entry }).status, 'ok');
  live = false;
  assert.equal(execute(intent, { entry }).status, 'rejected');
  assert.equal(commands, 1);
});

test('Bag commands revalidate the real slot, inventory container, and action reference', () => {
  const sword = { id: 'one-sword', slot: 'weapon' };
  const actor = { eq: {} };
  const potion = { id: 'tonic', container: 'supplies', inspect: { id: 'supply', ref: { k: 'tonic' } } };
  const valid = loadHostFunction('liveBagCommand', {
    S: actor, SLOTS: ['weapon'], gearById: id => id === sword.id ? sword : undefined,
    registeredBag: () => ({ items: [potion], equipment: [] }),
    sameBagAction: loadHostFunction('sameBagAction', {})
  });
  const equip = { type: 'bag.action', operation: 'equip', ref: { id: sword.id } };
  assert.equal(valid(equip), true);
  assert.equal(valid({ ...equip, ref: { ...equip.ref, s: 'armor' } }), false);
  actor.eq.weapon = sword.id;
  assert.equal(valid(equip), false);
  assert.equal(valid({ ...equip, operation: 'unequip', ref: { id: sword.id, s: 'weapon' } }), true);
  const inspect = { type: 'bag.inspect', operation: 'supply', ref: { k: 'tonic' },
    itemId: 'tonic', container: 'supplies' };
  assert.equal(valid(inspect), true);
  assert.equal(valid({ ...inspect, container: 'gear' }), false);
  assert.equal(valid({ ...inspect, ref: { k: 'unknown' } }), false);
});

test('registered drops finish inside the input fence and apply the live item exactly once', () => {
  const host = {}, world = {};
  const entry = { pageId: 'bag.items', instanceId: 4 };
  const drag = { id: 5, entry, preview: {}, surface: host,
    source: { id: 'i16807', slot: 'hands', worn: false } };
  const context = { document: world, registeredHost: host, equipmentDrag: drag };
  context.gearDragForEvent = loadHostFunction('gearDragForEvent', context);
  context.cancelGearDrag = () => { throw new Error('cancel callback not installed'); };
  context.performance = { now: () => 100 };
  context.gearDragIsCurrent = active => active === drag;
  context.gearTargetAt = (_event, surface) => surface === host ? { kind: 'slot', slot: 'hands' } : null;
  const frameSource = fs.readFileSync(path.join(__dirname, '../src/menu_frame.js'), 'utf8');
  context.MenuFrame = vm.runInNewContext(frameSource + '\nMenuFrame');
  context.registeredResult = () => {};
  let equipped;
  context.registeredPlayer = { host: { execute(intent, frame) {
    assert.equal(frame, entry);
    assert.equal(intent.operation, 'equip');
    equipped = intent.ref.id;
  } } };
  // The event owner and finish handler must share drag state, as they do at runtime.
  context.cancelGearDrag = () => { context.equipmentDrag = null; };
  const finish = loadHostFunction('finishGearDrag', context);
  const release = { currentTarget: host, pointerId: 5, type: 'pointerup' };
  finish({ ...release, currentTarget: world });
  assert.equal(equipped, undefined);
  finish({ ...release, type: 'pointercancel' });
  assert.equal(equipped, undefined);
  context.equipmentDrag = drag;
  finish(release);
  assert.equal(equipped, 'i16807');
  equipped = undefined;
  finish(release);
  assert.equal(equipped, undefined);
});

test('registered menus guard combat results from implicit HUD retirement', () => {
  let active = {};
  let cancels = 0;
  const retire = loadHostFunction('retireCombatResult', {
    registeredMenus: { current: () => active }, registeredLegacy: null,
    hasResolvedCombat: () => true, Combat: { cancel: () => { cancels++; } }
  });
  retire();
  assert.equal(cancels, 0);
  active = undefined;
  retire();
  assert.equal(cancels, 1);
});

test('external activity input requires the live entry and a connected, identified surface', () => {
  const surface = { isConnected: true };
  let active = true;
  const binding = { surface, identity: 'cast-1', input: 'native' };
  const input = loadHostFunction('registeredActivityInput', {
    currentMenuEntry: () => active,
    registeredActivity: { inputSurface: () => binding },
    registeredHost: { querySelector: () => null }
  });
  assert.equal(input({}), binding);
  active = false;
  assert.equal(input({}), null);
  active = true;
  surface.isConnected = false;
  assert.equal(input({}), null);
});

test('Bag touch recovery accepts only mounted slots with current equipment identity', () => {
  const entry = {pageId:'bag.items', instanceId:5};
  const item = {id:'staff', slot:'weapon'};
  const actor = {eq:{weapon:item.id}};
  const equipped = {dataset:{gearSlot:'weapon', id:item.id}, matches:()=>true, closest:()=>null};
  const empty = {dataset:{gearSlot:'feet'}, matches:()=>true, closest:()=>null, classList:{contains:()=>true}};
  const gear = {isConnected:true, closest:()=>null, contains:node=>node===equipped || node===empty};
  const page = {dataset:{menuPage:'bag.items'}, querySelector:selector=>selector==='.registered-equipment' ? gear : null};
  let active = true;
  const input = loadHostFunction('registeredActivityInput', {
    currentMenuEntry:()=>active, registeredActivity:null, registeredHost:{querySelector:()=>page},
    S:actor, SLOTS:['weapon','feet'], gearById:id=>id===item.id ? item : undefined
  });
  const binding = input(entry);
  assert.equal(binding.input,'native');
  assert.equal(binding.surface,gear);
  assert.equal(binding.replayTouchControl(entry,equipped),true);
  assert.equal(binding.replayTouchControl(entry,empty),true);
  assert.equal(binding.replayTouchControl(entry,{...equipped}),false);
  assert.equal(binding.replayTouchControl({...entry,instanceId:6},equipped),false);
  equipped.dataset.id='old-staff';
  assert.equal(binding.replayTouchControl(entry,equipped),false);
  equipped.dataset.id=item.id;
  active=false;
  assert.equal(binding.replayTouchControl(entry,equipped),false);
  active=true;
  gear.isConnected=false;
  assert.equal(input(entry),null);
});

test('the rival conversation renders and starts theft only for the current eligible contact', () => {
  const rival = {kind:'rival', name:'Dregan Vosk'};
  const actor = {}, account = {world:'tallyport'};
  const entry = {pageId:'town.rivals', placesVisitId:'rival-1'};
  const speech = {speaker:rival, parts:['A challenge'], i:0, done:true, opts:[]};
  const visit = {id:entry.placesVisitId, pageId:entry.pageId, vendor:rival, speech,
    actor, account, world:account.world};
  let current = true, selected = rival, reachable = true;
  let descriptor = {ready:true};
  const starts = [];
  const context = {
    S:actor, A:account, CE:rival, SB:speech, F:null, Q:null, DU:null, registeredLegacy:null,
    placesVisits:new Map([[visit.id, visit]]), staleDevice:() => false,
    currentMenuEntry:candidate => current && candidate === entry,
    registeredPlacesReach:candidate => reachable && candidate === rival,
    Combat: {
      contactIs:candidate => candidate === selected,
      descriptor:id => id === 'steal' ? descriptor : null,
      request:id => { starts.push(id); return true; }
    },
    MenuDialogue:require('../src/menu_dialogue'),
    menuRejected:reason => ({status:'rejected',reason}), menuOk:() => ({status:'ok'})
  };
  for (const name of ['registeredPlacesVisit', 'registeredRivalTheft'])
    context[name] = loadHostFunction(name, context);
  const conversation = loadHostFunction('registeredPlacesConversation', context);
  const start = loadHostFunction('startRegisteredRivalTheft', context);
  const readSteal = () => conversation(entry).replies.find(option => option.payload.a === 'rival-steal');
  const reply = readSteal();
  assert.equal(reply.label, 'Steal from Dregan Vosk');
  assert.equal(reply.reason, undefined);

  descriptor = {ready:false, reason:'Learn a page from the Book of Shadows.'};
  assert.equal(readSteal().reason, descriptor.reason);
  assert.equal(start(entry, reply.payload.d).status, 'rejected');
  descriptor = {ready:true};
  assert.equal(start(entry, {...reply.payload.d, visitId:'old-visit'}).status, 'rejected');
  speech.done = false;
  assert.equal(start(entry, reply.payload.d).status, 'rejected');
  speech.done = true;
  current = false;
  assert.equal(start(entry, reply.payload.d).status, 'rejected');
  current = true;
  selected = {};
  assert.equal(readSteal(), undefined);
  assert.equal(start(entry, reply.payload.d).status, 'rejected');
  selected = rival;
  reachable = false;
  assert.equal(start(entry, reply.payload.d).status, 'rejected');
  reachable = true;
  account.world = 'other';
  assert.equal(start(entry, reply.payload.d).status, 'rejected');
  account.world = 'tallyport';
  assert.deepEqual(starts, []);
  assert.equal(start(entry, reply.payload.d).status, 'ok');
  assert.deepEqual(starts, ['steal']);
});

test('the rival fight closes its own dialogue before a combat route can replace it', () => {
  const rival = {kind:'rival'}, actor = {}, account = {world:'tallyport'};
  const entry = {pageId:'town.rivals'};
  const visit = {vendor:rival, speech:{speaker:rival}, actor, account, world:account.world};
  let active = entry, outcome = 'blocked', closeCalls = 0;
  const context = {
    S:actor, A:account, CE:rival,
    registeredPlacesVisit:() => visit,
    currentMenuEntry:candidate => candidate === active,
    registeredPlacesReach:candidate => candidate === rival,
    staleDevice:() => false,
    registeredMenus: {
      current:() => active,
      close() { closeCalls++; if (outcome === 'ok') active = undefined; return {status:outcome}; }
    }
  };
  const leave = loadHostFunction('leaveRivalConversationForCombat', context);
  assert.equal(leave({kind:'rival'}), false);
  assert.equal(closeCalls, 0);
  assert.equal(leave(rival), false);
  assert.equal(active, entry);
  outcome = 'ok';
  assert.equal(leave(rival), true);
  assert.equal(active, undefined);
  active = entry;
  visit.world = 'other';
  assert.equal(leave(rival), false);
});

test('native Ledger practice and drills suspend their registered caller until the question settles', () => {
  for (const operation of ['lesson.practice', 'drill.begin']) {
    const entry = { pageId: 'ledger.lessons.practice', instanceId: 12 };
    const queue = [];
    const host = { hidden: false, inert: false };
    let focusMoves = 0;
    const focus = { isConnected: true, focus: () => { focusMoves++; } };
    let returns = 0;
    let launches = 0;
    const rejected = { status: 'rejected', reason: 'This question is unavailable.' };
    const context = {
      registeredLegacy: null, registeredHost: host,
      registeredMenus: { current: () => entry, invalidate: () => false, refresh: () => ({ status: 'ok' }) },
      document: { activeElement: focus }, currentMenuEntry: frame => frame === entry,
      Q: null, tab: 'world', queueMicrotask: callback => queue.push(callback),
      menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason }),
      legacyVisible: () => Boolean(context.Q), scheduleCoachResume: () => {}
    };
    context.openRegisteredLegacy = loadHostFunction('openRegisteredLegacy', context);
    context.resumeRegisteredLegacy = loadHostFunction('resumeRegisteredLegacy', context);
    context.scheduleRegisteredReturn = loadHostFunction('scheduleRegisteredReturn', context);
    context.openRegisteredLedgerQuestion = loadHostFunction('openRegisteredLedgerQuestion', context);
    const onReturn = () => { returns++; };
    const execute = loadHostFunction('registeredPlayerCommand', context);
    const intent = { type: 'ledger.command', operation };
    context.registeredLedgerCommand = (_intent, _frame, { openQuestion }) =>
      openQuestion(() => {
        assert.equal(host.hidden, true);
        assert.equal(host.inert, true);
        return rejected;
      });
    assert.equal(execute(intent, { entry, onReturn }), rejected);
    assert.equal(host.hidden, false);
    assert.equal(host.inert, false);
    queue.shift()();
    assert.equal(returns, 0);
    assert.equal(focusMoves, 1);
    context.registeredLedgerCommand = (command, frame, { openQuestion }) => {
      assert.equal(command, intent);
      assert.equal(frame, entry);
      const result = openQuestion(() => {
        assert.equal(host.hidden, true);
        assert.equal(host.inert, true);
        launches++;
        context.Q = {};
        return { status: 'ok' };
      });
      return result.status === 'ok' ? { ...result, deferFocus: true } : result;
    };
    const result = execute(intent, { entry, onReturn });
    assert.equal(result.status, 'ok');
    assert.equal(result.deferFocus, true);
    assert.equal(launches, 1);
    queue.shift()();
    assert.equal(host.hidden, true);
    assert.equal(returns, 0);
    context.Q = null;
    context.scheduleRegisteredReturn();
    queue.shift()();
    assert.equal(host.hidden, false);
    assert.equal(host.inert, false);
    assert.equal(returns, 1);
    assert.equal(focusMoves, 2);
    context.scheduleRegisteredReturn();
    assert.equal(queue.length, 0);
  }
});

test('opening Dojo worked reports use the regional question pool and can be reviewed after introduction', () => {
  const Learning = require('../src/learning');
  const state = Learning.fresh();
  let question;
  const active = { actorId: 'student', worldId: 1 };
  const context = {
    Learning, F: null, DU: null, Q: null, S: { uid: active.actorId, path: 'warrior' }, A: { world: active.worldId },
    Scene: { inHall: () => 1, region: () => 1 }, ready: true, staleDevice: () => false, boatActive: () => false,
    concept: id => Learning.CONCEPTS.find(row => row.id === id), prerequisiteIds: () => ['select'],
    learningState: () => state, tName: () => 'Tallyport', rid: () => 7, workedReportConcepts: ['select', 'arithmetic', 'alias'],
    farmCommit: apply => apply(), introduceConcepts: ids => Learning.introduce(state, ids),
    prepareLearning: task => task, openQ: options => { question = options; },
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  };
  const record = loadHostFunction('registeredLedgerRecord', context);
  const launch = loadHostFunction('registeredLedgerQuestion', context);
  for (const recordId of ['arithmetic', 'alias']) {
    const params = { recordId, regionId: 1, specialistId: '1.0' };
    const commands = record('ledger.lessons.practice', params, active).commands;
    assert.deepEqual(Array.from(commands, command => command.label), ['Begin guided lesson']);
    assert.equal(launch(commands[0]).status, 'ok');
    assert.equal(question.lesson.id, recordId);
    assert.equal(question.specialist, null);
    assert.ok(question.task.concepts.includes(recordId));
    const [practice, review] = record('ledger.lessons.practice', params, active).commands;
    assert.equal(practice.label, 'Practice');
    assert.equal(launch(practice).status, 'ok');
    assert.equal(question.step, 'turn');
    assert.equal(launch(review).status, 'ok');
    assert.equal(question.step, 'learn');
    assert.equal(question.lesson.id, recordId);
  }
  assert.equal(launch({ operation: 'lesson.practice', ref: { id: 'sort', regionId: 1, specialistId: '1.0' } }).status, 'ok');
  assert.equal(question.specialist, '1.0');
});

test('native SQL suspension belongs only to the original live registered entry', () => {
  const entry = {
    pageId: 'ledger.lessons.practice', instanceId: 42, section: undefined,
    actorId: 'student', worldId: 1, sessionId: 'session'
  };
  let active = entry, live = entry;
  const context = {
    registeredLegacy: { caller: entry },
    registeredMenus: { current: () => active },
    menuScope: () => live
  };
  context.currentMenuEntry = loadHostFunction('currentMenuEntry', context);
  const suspended = loadHostFunction('nativeRegisteredCallerSuspended', context);
  assert.equal(suspended({ ...entry }), true);
  assert.equal(suspended({ ...entry, instanceId: 43 }), false);
  live = { ...entry, actorId: 'different student' };
  assert.equal(suspended(entry), false);
  live = entry;
  active = { ...entry, section: 'different' };
  assert.equal(suspended(entry), false);
  active = null;
  assert.equal(suspended(entry), false);
  active = entry;
  context.registeredLegacy = null;
  assert.equal(suspended(entry), false);
});

test('registered farm items preserve live target and consumption rules', () => {
  const actor = { inv: [{ id: 'coat', name: 'Coat', slot: 'armor' }],
    farmGoods: { 'crop:duskflower': 1, 'crop:glassbell': 1 } };
  const menu = { pageId: 'bag.item' };
  const calls = [];
  const context = {
    VisionEffects: require('../src/mushroom_effects'),
    S: actor, F: null, Q: null, DU: null, staleDevice: () => false,
    OutdoorEcology: { item: key => key === 'sample' ? { use: 'Cook' } : null },
    Farm: { change(bag, key, amount) {
      if (!(bag[key] > 0)) return false;
      bag[key] += amount;
      if (!bag[key]) delete bag[key];
      return true;
    } },
    weightLabel: () => '1 lb', farmState: () => ({ time: 900 }),
    farmCommit: change => change(), registeredMenus: { back: () => calls.push('back') },
    render: () => calls.push('render'),
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  };
  context.applyFarmBagUse = loadHostFunction('applyFarmBagUse', context);
  const facts = loadHostFunction('registeredFarmBagRecord', context);
  const consume = loadHostFunction('registeredFarmBagCommand', context);
  const dye = facts('crop:duskflower', 1);
  assert.equal(dye.description, '1 lb');
  assert.equal(dye.actions.length, 1);
  assert.equal(dye.actions[0].ref.target, 'coat');
  assert.equal(facts('sample', 1).actions[0].reason, 'Bring two matching specimens.');
  assert.equal(consume(dye.actions[0], menu).status, 'ok');
  assert.equal(actor.inv[0].farmViolet, true);
  assert.equal(consume(dye.actions[0], menu).status, 'rejected');
  assert.equal(consume(facts('crop:glassbell', 1).actions[0], menu).status, 'ok');
  assert.equal(actor.farmTracks, 90900);
  assert.deepEqual(calls, ['back', 'render', 'back', 'render']);
});

test('a saved fishing outcome resumes its own cast without dismissing another menu', async () => {
  const MenuNavigation = require('../src/menu_navigation');
  const fishingSource = fs.readFileSync(require.resolve('../src/fishing_view'), 'utf8');
  const eventTarget = { addEventListener() {} };
  const { create } = vm.runInNewContext(fishingSource + '\nFishingView', {
    window: eventTarget,
    document: { ...eventTarget, createElement: () => ({ ...eventTarget, setAttribute() {}, append() {} }) },
    performance, matchMedia: () => ({ matches: false }), requestAnimationFrame: () => 1
  });

  for (const outcome of [
    {status:'escaped', text:'The fish slipped away.'},
    {status:'escaped', text:'Fish released.', release:true},
    {status:'landed', text:'Harbor sprat landed.'},
    {status:'escaped', text:'The fish slipped away.', switchesMenu:true}
  ]) {
    const castId = '0:angler:cast:1';
    const S = {uid:'angler'}, A = {world:0};
    const FI = {owner:S, world:A.world, timed:castId, draft:'SELECT 42', task:{sql:'SELECT 42'}};
    const scope = {actorId:S.uid, worldId:A.world, sessionId:'save'};
    const ending = {id:castId, status:outcome.status, text:outcome.text};
    const notices = [], dismissed = [];
    let cast = {id:castId, phase:'sql'}, receipt, resolveSave;
    let unrelatedAvailable = true;
    const castRuntime = create({
      state: () => cast, landing: () => receipt,
      result() { navigation.refresh(); }
    });
    const navigation = MenuNavigation.create({
      scope: () => scope,
      validate(entry) {
        if (entry.pageId === 'fishing.landing') return cast?.id === entry.params.subject;
        if (entry.pageId === 'fishing.cast') return (cast?.id ?? castRuntime.currentResult()?.id) === entry.params.subject;
        return unrelatedAvailable;
      },
      feedback: reason => { if (reason) notices.push(reason); },
      dispose: entry => dismissed.push(entry.pageId)
    });
    const context = {
      S, A, FI, Q:null, timedSqlReview:null, castRuntime, registeredMenus: navigation,
      SqlAssist: require('../src/sql_assist'),
      castingState: () => cast,
      castTransaction: () => new Promise(resolve => { resolveSave = resolve; }),
      currentMenuEntry: entry => entry.instanceId === navigation.current()?.instanceId,
      fiClose(committed) {
        assert.equal(committed, true);
        context.FI = null;
        navigation.refresh();
      },
      toast: reason => notices.push(reason), wakeFishing() {}
    };
    navigation.open({pageId:'fishing.cast', params:{subject:castId}});
    navigation.push({pageId:'fishing.landing', params:{subject:castId}});
    context.incompleteSql = loadHostFunction('incompleteSql', context);
    context.rememberSqlResult = loadHostFunction('rememberSqlResult', context);
    const settle = loadHostFunction('runHookedQuery', context)(outcome.release);
    if (outcome.switchesMenu) {
      navigation.open({pageId:'journal'});
      dismissed.length = 0;
    }
    cast = null;
    if (outcome.status === 'landed') receipt = ending;
    resolveSave({...ending,sqlGrade:outcome.release?null:{ok:true,got:{cols:['value'],rows:[[42]]}}});
    await settle;
    assert.equal(castRuntime.currentResult().text, outcome.text);
    assert.equal(castRuntime.currentResult().sqlGrade, undefined);
    assert.equal(context.timedSqlReview?.review.sql, outcome.release?undefined:'SELECT 42');
    assert.equal(FI.busy, false);
    assert.equal(context.FI, null);
    assert.deepEqual(notices, []);
    if (outcome.switchesMenu) {
      assert.equal(navigation.current()?.pageId, 'journal');
      assert.deepEqual(dismissed, []);
      unrelatedAvailable = false;
      navigation.refresh();
      assert.deepEqual(notices, ['This menu is no longer available.']);
    } else {
      assert.equal(navigation.current()?.pageId, 'fishing.cast');
      assert.equal(navigation.current()?.params.subject, castId);
      assert.deepEqual(dismissed, ['fishing.landing']);
    }
  }
});

test('fishing gear opens the registered Tackle Box or the live pending landing', () => {
  const calls = [];
  let pending;
  const context = {
    S: {}, A: { world: 0 }, staleDevice: () => false,
    gearById: id => id === 'rod' ? { fishingTool: true } : { id },
    menuRejected: reason => ({ status: 'rejected', reason }),
    focusRegisteredControl: (...args) => calls.push(args),
    FishingCast: { pendingLanding: () => pending },
    openProfessionKit: id => calls.push(['kit', id]),
    openJActivity: (...args) => calls.push(args)
  };
  const openTackle = loadHostFunction('openBagFishingTackle', context);
  assert.equal(openTackle('sword').status, 'rejected');
  openTackle('rod');
  pending = { castId: 'cast-1' };
  openTackle('rod');
  const focus = ['bag.itemAction', JSON.stringify(['fishing.tackle', { id: 'rod' }])];
  assert.deepEqual(calls, [focus, ['kit', 'fishing'], focus, ['fishing.pending', 'cast-1', true]]);
});

test('a Bag protection review is bound to the exact offered item and insurance terms', () => {
  const ref = { id: 'coat', insured: false, fee: 18 };
  const review = { itemId: 'coat', container: 'gear', operation: 'gear.insurance', ref };
  const row = { id: 'coat', container: 'gear', actions: [{ id: review.operation, ref,
    review: '18 gold per fall' }] };
  const project = loadHostFunction('bagReviewRow', { sameBagAction: loadHostFunction('sameBagAction', {}) });
  assert.equal(project(row, review).actions[0].id, 'bag.confirm');
  assert.equal(project(row, { ...review, ref: { ...ref, fee: 17 } }).actions.length, 0);
  const item = { id: 'coat' };
  let backs = 0;
  const commit = loadHostFunction('confirmRegisteredBagReview', {
    S: {}, itemById: () => item, insFee: () => 18, farmCommit: change => change(),
    returnToBagAfterUse: () => { backs++; }, render: () => {}, renderHud: () => {}, toast: () => {},
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  });
  assert.equal(commit(review).status, 'ok');
  assert.equal(item.ins, 1);
  assert.equal(commit(review).status, 'rejected');
  assert.equal(backs, 1);
});

test('a dye confirmation consumes one vial and rejects a stale color quote', () => {
  const actor = { dyes: { red: 2 }, app: { dye: 'blue' } };
  const commit = loadHostFunction('confirmRegisteredBagReview', {
    S: actor, spec: id => ({ id, n: 'Red' }), myLook: () => actor.app, farmCommit: change => change(),
    returnToBagAfterUse: () => {}, render: () => {}, renderHud: () => {}, toast: () => {},
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  });
  const ref = { id: 'red', target: 'dye', count: 2, before: 'blue' };
  assert.equal(commit({ operation: 'dye.apply', ref }).status, 'ok');
  assert.equal(actor.app.dye, 'red');
  assert.equal(actor.dyes.red, 1);
  assert.equal(commit({ operation: 'dye.apply', ref }).status, 'rejected');
  assert.equal(actor.dyes.red, 1);
});

test('Character review keeps its quoted token until Back and rejects a changed budget', () => {
  let token = 'original';
  const read = loadHostFunction('characterReviewForEntry', {
    characterPointReview: () => ({ details: token, confirm: { ref: { token } } })
  });
  const draft = {}, entry = { pageId: 'character.review', instanceId: 8 };
  assert.equal(read(draft, 'skills', entry).confirm.ref.token, 'original');
  token = 'changed';
  const stale = read(draft, 'skills', entry);
  assert.equal(stale.confirm.ref.token, 'original');
  assert.match(stale.confirm.reason, /points changed/);
  assert.equal(read(draft, 'skills', { ...entry, instanceId: 9 }).confirm.ref.token, 'changed');
});

test('registered scrolls learn once and return to their Bag caller', () => {
  const actor = { scr: { lesson: 2 } };
  const page = { id: 'lesson', name: 'Lesson' };
  let learned = false;
  let backs = 0;
  const use = loadHostFunction('useRegisteredBagItem', {
    S: actor, pageById: () => page, owned: () => learned,
    farmCommit: change => change(),
    inscribe: () => { learned = true; actor.scr.lesson--; return true; },
    registeredMenus: { back: () => { backs++; } },
    scrollBook: () => 'book', toast: () => {}, render: () => {},
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  });
  const intent = { operation: 'scroll.learn', ref: { id: page.id } };
  assert.equal(use(intent).status, 'ok');
  assert.equal(use(intent).status, 'rejected');
  assert.equal(actor.scr.lesson, 1);
  assert.equal(backs, 1);
});

test('registered food respects pursuit and applies its existing healing amount in the save transaction', () => {
  const actor = { hp: 10, food: { bread: 1 } };
  let danger = true;
  let backs = 0;
  const use = loadHostFunction('useRegisteredBagItem', {
    S: actor, FOOD: { bread: ['Bread', 15] }, foodN: id => actor.food[id], maxHp: () => 30,
    activePursuit: () => danger, F: null,
    farmCommit: change => change(), addFood: (id, amount) => { actor.food[id] += amount; },
    heal: amount => { actor.hp += amount; return amount; },
    registeredMenus: { back: () => { backs++; } },
    Scene: { FX: { heal: () => {} } }, toast: () => {}, render: () => {}, renderHud: () => {},
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  });
  const intent = { operation: 'supply.consume', ref: { id: 'bread' } };
  assert.equal(use(intent).status, 'rejected');
  assert.equal(actor.food.bread, 1);
  danger = false;
  assert.equal(use(intent).status, 'ok');
  assert.equal(actor.hp, 25);
  assert.equal(actor.food.bread, 0);
  assert.equal(backs, 1);
});

test('registered retraining preserves the selected charge and uses the actual point rules', () => {
  const Levels = require('../src/character_levels');
  const Presentation = require('../src/development_presentation');
  const actor = { uid: 'hero', ...Levels.newProgression('warrior') };
  const item = { id: 'scroll-1', advancement: { kind: 'retrain', tier: 1 } };
  const context = { itemById: id => id === item.id ? item : null };
  const retrainSource = loadHostFunction('retrainSource', context);
  const operation = loadHostFunction('characterPointOperation', { retrainSource });
  const op = operation('skills', { swords: 2 }, item.id);
  assert.equal(op.type, 'reclaim');
  assert.equal(op.item, item);
  const quote = Levels.quote(actor, { ...op, context: { actorId: actor.uid, worldId: 0, inventoryRevision: 1 } });
  assert.equal(quote.ok, true);
  assert.equal(quote.receipt.remaining, 8);
  assert.equal(quote.delta.sk.swords, actor.sk.swords - 2);
  assert.equal(actor.progression.retraining[item.id], undefined);

  const routed = [];
  const open = loadHostFunction('openRegisteredRetraining', {
    safeDevelopment: () => true, retrainSource, DevelopmentPresentation: Presentation, S: actor,
    registeredMenus: { push: entry => { routed.push(entry); return { status: 'ok' }; } },
    menuRejected: reason => ({ status: 'rejected', reason })
  });
  assert.equal(open({ id: 'creation', mode: 'stats' }).status, 'rejected');
  assert.equal(open({ id: item.id, mode: 'skills' }).status, 'ok');
  assert.equal(routed[0].pageId, 'character');
  assert.equal(routed[0].params.retrain.id, item.id);
  const root = loadHostFunction('characterRoot', {});
  assert.equal(root({ pageId: 'character', instanceId: 7, callerInstanceId: 6 }), 7);
  assert.equal(root({ pageId: 'character.review', instanceId: 8, callerInstanceId: 7 }), 7);
});

test('registered kit guides validate their live kit, book, and actual unsealed entry', () => {
  const context = {
    S: {}, A: { world: 0 }, farmState: () => ({}),
    ProfessionKitView: { kits: { taming: { book: ['creatures'] } } },
    ProfessionInventory: { view: () => ({ tier: 1 }) },
    FieldJournal: {
      owned: () => true, canOpen: () => true,
      species: (_book, id) => ['dock-cat', 'sealed'].includes(id) ? {} : undefined,
      sealed: (_actor, _book, id) => id === 'sealed'
    }
  };
  context.kellIdentification = loadHostFunction('kellIdentification', context);
  const available = loadHostFunction('registeredGuideAvailable', context);
  const params = { kitId: 'taming', bookId: 'creatures', entryId: 'dock-cat' };
  assert.equal(available(params), true);
  assert.equal(available({ ...params, entryId: 'unknown' }), false);
  assert.equal(available({ ...params, entryId: 'sealed' }), false);
  assert.equal(available({ ...params, bookId: 'plants' }), false);
  let route;
  let focus;
  const launch = loadHostFunction('registeredPlayerCommand', {
    currentMenuEntry: () => true, registeredGuideAvailable: available,
    focusRegisteredControl: (...args) => { focus = args; },
    registeredMenus: { push: next => { route = next; return { status: 'ok' }; } }
  });
  assert.equal(launch({ type: 'kit.guide', ...params }, { entry: {} }).status, 'ok');
  assert.equal(route.pageId, 'bag.guide.entry');
  assert.deepEqual(focus, ['bag.readGuide', 'creatures']);
  assert.equal(launch({ type: 'kit.guide', ...params, entryId: undefined }, { entry: {} }).status, 'ok');
  assert.equal(route.pageId, 'bag.guides');
});

test('registered empty equipment slots list only eligible spare gear for the same slot', () => {
  const entry = { pageId: 'bag.slot', params: { slot: 'hands' } };
  let route;
  const create = loadHostFunction('registeredBagSlot', {
    SLOTS: ['hands', 'head'], bagSlotName: slot => slot,
    currentMenuEntry: candidate => candidate === entry,
    registeredBag: () => ({ spareGear: [
      { id: 'gloves', name: 'Gloves', gearSlot: 'hands' }, { id: 'hat', name: 'Hat', gearSlot: 'head' }
    ] }),
    focusRegisteredControl: () => {},
    registeredMenus: { push: frame => { route = frame; return { status: 'ok' }; } },
    menuRejected: reason => ({ status: 'rejected', reason })
  });
  const slot = create();
  assert.deepEqual(Array.from(slot.view(entry).rows, row => row.id), ['gloves']);
  assert.equal(slot.dispatch('bag.slot.inspect', 'hat', entry).status, 'rejected');
  assert.equal(slot.dispatch('bag.slot.inspect', 'gloves', entry).status, 'ok');
  assert.equal(route.params.rowId, '["items","gear","gloves"]');
});

test('registered equip and unequip commit through live inventory and preserve first-day return', () => {
  const actor = { eq: {}, gk: 'sword' };
  const item = { id: 'sword', slot: 'weapon' };
  let danger = true;
  let saves = 0;
  let closes = 0;
  const context = {
    S: actor, F: null, gearById: () => item, liveBagCommand: () => true, staleDevice: () => false,
    activePursuit: () => danger, rodCastLocksWeapon: () => false, equipmentRequirement: () => 1,
    progressionView: () => ({ level: 3 }), gid: () => 'equip', firstDayEquipped: () => true,
    farmCommit: change => { saves++; return change(); }, Progression: { normalize: () => {} },
    registeredMenus: { close: () => { closes++; } }, render: () => {},
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason })
  };
  context.commitEquipmentChange = loadHostFunction('commitEquipmentChange', context);
  const equip = loadHostFunction('changeRegisteredEquipment', context);
  const intent = { operation: 'equip', ref: { id: item.id } };
  assert.equal(equip(intent).status, 'rejected');
  assert.equal(saves, 0);
  danger = false;
  assert.equal(equip(intent).status, 'ok');
  assert.equal(actor.eq.weapon, item.id);
  assert.equal(closes, 1);
  assert.equal(equip({ ...intent, operation: 'unequip' }).status, 'ok');
  assert.equal(actor.eq.weapon, undefined);
  assert.equal(saves, 2);
});

test('a coach behind registered loot returns only to the same world and restores focus', () => {
  const queue = [];
  const content = {};
  const focused = [];
  const button = { focus: () => focused.push('coach') };
  const prior = { isConnected: true, closest: () => null, focus: () => focused.push('world') };
  const dialog = { hidden: false, firstElementChild: content, querySelector: () => button };
  let active = { pageId: 'loot' };
  const context = {
    S: { uid: 'hero' }, A: { world: 0 }, tab: 'world', registeredStartup: false, registeredLegacy: null,
    deferredCoach: null, coachReturnFocus: null, coachDialog: () => dialog,
    registeredMenus: { current: () => active }, legacyVisible: () => false,
    document: { activeElement: prior }, queueMicrotask: fn => queue.push(fn)
  };
  for (const name of ['deferCoach', 'suspendCoachForMenu', 'scheduleCoachResume', 'afterCoachDismiss']) {
    context[name] = loadHostFunction(name, context);
  }
  context.suspendCoachForMenu();
  assert.equal(dialog.hidden, true);
  context.scheduleCoachResume();
  queue.shift()();
  assert.deepEqual(focused, []);
  active = null;
  context.scheduleCoachResume();
  queue.shift()();
  assert.equal(dialog.hidden, false);
  assert.deepEqual(focused, ['coach']);
  dialog.hidden = true;
  context.afterCoachDismiss(button);
  assert.deepEqual(focused, ['coach', 'world']);

  dialog.hidden = false;
  context.suspendCoachForMenu();
  context.A.world = 1;
  context.scheduleCoachResume();
  queue.shift()();
  assert.equal(dialog.hidden, true);
  assert.equal(context.deferredCoach, null);
});

test('registered Bag collections distinguish undiscovered clues and retain earned finds', () => {
  let route;
  const { UNIQUES } = require('../src/quests');
  const [first, second] = UNIQUES;
  const actor = { codex: {}, huntFinds: { seal: true } };
  const entry = { pageId: 'bag.finds', params: { collection: 'named' } };
  const create = loadHostFunction('registeredBagFinds', {
    S: actor, UNIQUES,
    CreatureLoot: { dungeonFinds: [
      { id: 'seal', name: 'Recovered seal', region: 1 }, { id: 'other', name: 'Unknown seal', region: 1 }
    ] },
    Dungeons: { districtFinds: () => [], get: () => ({ name: 'Cellar' }) },
    currentMenuEntry: () => true, focusRegisteredControl: () => {},
    registeredMenus: { push: frame => { route = frame; return { status: 'ok' }; } },
    menuRejected: reason => ({ status: 'rejected', reason })
  });
  const provider = create();
  const undiscovered = provider.view(entry);
  assert.equal(undiscovered.summary, '0 of ' + UNIQUES.length + ' discovered');
  const labels = Array.from(undiscovered.rows, row => row.label);
  assert.equal(new Set(labels).size, UNIQUES.length);
  assert.deepEqual(labels, UNIQUES.map(item => 'Clue · ' + item.src));
  assert.ok(undiscovered.rows.every(row => row.icon === undefined));
  for (const { id, name, src } of UNIQUES) {
    assert.ok(labels.every(label => !label.includes(name)));
    assert.equal(provider.dispatch('bag.finds.inspect', id, entry).status, 'ok');
    assert.equal(route.pageId, 'bag.finds.entry');
    assert.equal(route.params.recordId, id);
    const detail = provider.view(route);
    assert.equal(detail.title, 'Undiscovered named rare');
    assert.equal(detail.details, src);
    assert.equal(detail.detailIcon, undefined);
  }

  actor.codex[first.id] = true;
  const partial = provider.view(entry);
  assert.equal(partial.summary, '1 of ' + UNIQUES.length + ' discovered');
  assert.equal(partial.rows[0].label, first.name);
  assert.equal(partial.rows[0].icon, 'u1');
  assert.equal(partial.rows[1].label, 'Clue · ' + second.src);

  for (const { id } of UNIQUES) actor.codex[id] = true;
  const discovered = provider.view(entry);
  assert.equal(discovered.summary, UNIQUES.length + ' of ' + UNIQUES.length + ' discovered');
  assert.deepEqual(Array.from(discovered.rows, row => row.label), UNIQUES.map(item => item.name));
  assert.deepEqual(Array.from(discovered.rows, row => row.icon), UNIQUES.map((_, index) => 'u' + (index + 1)));
  assert.equal(provider.dispatch('bag.finds.inspect', first.id, entry).status, 'ok');
  assert.equal(provider.view(route).title, first.name);
  assert.equal(provider.view(route).details, first.src);
  assert.equal(provider.view(route).detailIcon, 'u1');
  const dungeon = { pageId: 'bag.finds', params: { collection: 'dungeon' } };
  assert.deepEqual(Array.from(provider.view(dungeon).rows, row => row.label), ['Recovered seal']);
  assert.equal(provider.dispatch('bag.finds.inspect', 'other', dungeon).status, 'rejected');
});

test('assembled menu registration accepts the live Bag, guide, equipment slot and collection routes', () => {
  const registry = require('../src/menu_registry').create();
  const bag = require('../src/menu_bag').create({});
  const additions = ['registeredKitGuide', 'registeredBagSlot', 'registeredBagFinds', 'registeredSqlReference'];
  for (const page of bag.pages) registry.register(page);
  for (const factory of additions) {
    assert.ok(source.includes('{ create: ' + factory + ' }'), factory + ' is part of the runtime provider list');
    for (const page of loadHostFunction(factory, {})().pages) registry.register(page);
  }
  assert.doesNotThrow(() => registry.validate());
  assert.equal(registry.get('bag.guides').inputMode, 'workspace');
  assert.equal(registry.get('bag.guide.entry').actions[0].id, 'guide.map');
  assert.equal(registry.get('bag.finds').actions[0].destination, 'bag.finds.entry');
  assert.equal(registry.get('bag.slot').actions[0].destination, 'bag.item');
});

test('restored Bag tabs route once through the registered player on the same actor and world', () => {
  const actor = { uid: 'hero' }, account = { world: 0 };
  const visited = [];
  const scope = {
    S: actor, A: account, sceneUp: true, registeredStartup: false, registeredLegacy: null,
    registeredMenus: { current: () => null }, F: null, Q: null, DU: null,
    restoredPlayerTab: { tab: 'bag', actor, account, world: 0 },
    routeRegisteredPlayerTab: request => { visited.push(request.t); return true; }
  };
  const restore = loadHostFunction('restoreRegisteredPlayerTab', scope);
  assert.equal(restore(), true);
  assert.equal(restore(), false);
  scope.restoredPlayerTab = { tab: 'bag', actor, account, world: 0 };
  account.world = 1;
  assert.equal(restore(), false);
  assert.deepEqual(visited, ['bag']);
});

test('off-site concept review saves the introduction and opens a registered reference', () => {
  const calls = [];
  const lesson = { id: 'join', circle: 4 };
  const context = {
    F: null, DU: null, Q: null,
    concept: id => id === 'join' ? lesson : undefined,
    prerequisiteIds: () => ['select', 'filter'], learningState: () => ({}),
    Learning: { missing: (_state, ids) => ids.filter(id => id === 'filter') },
    introduceConcepts: ids => calls.push(Array.from(ids)), save: () => calls.push('saved'),
    Scene: { inHall: () => false },
    openSqlReference(kind, data) {
      calls.push([kind, data.lessonId, data.regionId, Array.from(data.prerequisites)]);
      return { status: 'ok' };
    }
  };
  const review = loadHostFunction('learnConcept', context);
  assert.equal(review({ id: 'join' }).status, 'ok');
  assert.deepEqual(calls, [['select', 'filter', 'join'], 'saved', ['lesson', 'join', 4, ['filter']]]);
  assert.equal(context.Q, null);
});

test('off-editor SQL references validate table scope and restore the native lesson caller', () => {
  const navigation = require('../src/menu_navigation');
  const scope = { actorId: 'hero', worldId: 1, sessionId: 'session' };
  const actor = { path: 'warrior' };
  const question = { kind: 'learning', task: { tables: ['lesson_orders'], schemaOnly: true } };
  const host = { hidden: true, inert: true };
  const queue = [], calls = [];
  let provider;
  const router = navigation.create({
    scope: () => scope,
    validate: entry => provider?.pages.find(page => page.id === entry.pageId)?.availability(entry) ?? true,
    dispose: entry => provider.discard(entry)
  });
  router.open({ pageId: 'ledger.lessons.practice' });
  const caller = router.current();
  const existing = { caller };
  const focus = { isConnected: true, focus: () => calls.push('focus native Tables') };
  const context = {
    S: actor, A: { world: 1 }, Q: question, ctx: () => question,
    ready: true, staleDevice: () => false, openingPresentation: () => false,
    registeredLegacy: existing, registeredMenus: router, registeredHost: host,
    currentMenuEntry: entry => entry.instanceId === router.current()?.instanceId,
    menuLauncher: focus, document: { activeElement: focus },
    menuRejected: reason => ({ status: 'rejected', reason }), registeredResult: result => result,
    sqlReferenceVisits: new Map(), sqlReferenceSerial: 0,
    queueMicrotask: run => queue.push(run), COLS: { lesson_orders: ['quantity'] },
    Engine: {
      atlas: () => [{ name: 'orders', count: 2, cols: [{ name: 'id', type: 'integer', pk: true }] }],
      peek: () => ({ cols: ['id'], rows: [[1]] })
    },
    World: { TODAY: '2026-12-15' }, tableHTML: () => '<table></table>',
    queryTableData: () => assert.fail('Schema-only reference revealed sample rows')
  };
  context.sqlReferenceVisit = loadHostFunction('sqlReferenceVisit', context);
  provider = loadHostFunction('registeredSqlReference', context)();
  const open = loadHostFunction('openSqlReference', context);
  assert.equal(open('tables').status, 'ok');
  assert.equal(context.registeredLegacy, null);
  assert.equal(host.hidden, false);
  const reference = router.current();
  assert.equal(reference.callerInstanceId, caller.instanceId);
  assert.equal(provider.view(reference).rows[0].label, 'lesson_orders');
  assert.equal(provider.dispatch('reference.atlas', null, reference).status, 'rejected');
  assert.equal(provider.dispatch('reference.table', 'orders', reference).status, 'rejected');
  assert.equal(provider.dispatch('reference.table', 'lesson_orders', reference).status, 'ok');
  assert.equal(provider.view(router.current()).details, 'quantity');
  assert.equal(provider.view(router.current()).workspace, undefined);
  assert.equal(router.back().status, 'ok');
  question.task.schemaOnly = false;
  assert.equal(provider.dispatch('reference.atlas', null, router.current()).status, 'ok');
  assert.equal(provider.view(router.current()).rows[0].label, 'orders');
  assert.equal(provider.dispatch('reference.table', 'orders', router.current()).status, 'ok');
  assert.equal(provider.view(router.current()).details, 'id · integer · Key');
  assert.equal(router.back().status, 'ok');
  assert.equal(router.back().status, 'ok');
  assert.equal(router.back().status, 'ok');
  for (const run of queue) run();
  assert.equal(router.current().instanceId, caller.instanceId);
  assert.equal(context.registeredLegacy, existing);
  assert.equal(host.hidden, true);
  assert.equal(context.Q, question);
  assert.equal(context.sqlReferenceVisits.size, 0);
  assert.deepEqual(calls, ['focus native Tables']);
});

test('a roster request leaves a placement intact until an approved registered exit', () => {
  const { create } = require('../src/menu_navigation');
  const calls = [];
  const scope = { actorId: 'hero', worldId: 1, sessionId: 'session' };
  const draft = { active: true };
  const router = create({
    scope: () => scope,
    requestExit: entry => entry.pageId === 'estate.placement'
      ? { status: 'confirm', key: 'placement', reason: 'Discard this placement?' } : undefined,
    dispose(entry) { assert.equal(entry.pageId, 'estate.placement'); calls.push('discard'); }
  });
  router.open({ pageId: 'estate.placement' });
  const context = {
    PracticeBoot: { active: false }, registeredLegacy: undefined, registeredMenus: router,
    currentMenuEntry: entry => entry.instanceId === router.current()?.instanceId,
    returnFromRegisteredLegacy() { calls.push('resume'); context.registeredLegacy = undefined; return { status: 'ok' }; },
    ODX: null, PL: draft, tab: 'world', closeOpenNativeOverlay() {},
    save: () => calls.push('save'), Scene: { ghost: value => calls.push(value) },
    title: () => calls.push('roster'), render: () => calls.push('render'), menuOk: () => ({ status: 'ok' }),
    menuRejected: reason => ({ status: 'rejected', reason })
  };
  const leave = loadHostFunction('returnCharacters', context);
  context.registeredLegacy = { caller: { instanceId: -1 } };
  assert.equal(leave().status, 'rejected');
  assert.deepEqual(calls, []);
  context.registeredLegacy = { caller: router.current() };
  let confirmation = leave();
  assert.equal(confirmation.status, 'confirm');
  assert.deepEqual(calls, ['resume']);
  assert.equal(context.PL, draft);
  assert.equal(router.resolveExit(confirmation.token, 'cancel').status, 'cancelled');
  assert.equal(router.current().pageId, 'estate.placement');
  assert.equal(context.PL, draft);
  assert.deepEqual(calls, ['resume']);

  confirmation = leave();
  assert.equal(confirmation.status, 'confirm');
  assert.equal(router.resolveExit(confirmation.token, 'confirm').status, 'ok');
  assert.deepEqual(calls, ['resume', 'discard']);
  assert.equal(leave().status, 'ok');
  assert.equal(context.PL, null);
  assert.deepEqual(calls, ['resume', 'discard', 'save', null, 'roster', 'render']);
});

test('restoring a registered scene resumes its settled live fight only when unblocked', () => {
  const actor = { uid: 'hero' };
  const fight = { id: 7, live: true, st: 'after', busy: false };
  let resumed = 0;
  let nativeModal = false;
  const context = {
    sceneUp: true, sceneOwner: actor, S: actor, tab: 'world', registeredLegacy: undefined,
    openingPresentation: () => false, boatActive: () => false, F: fight, jMenuId: record => record.id,
    livePaused: () => fight.st === 'prompt' || fight.busy || fight.over || nativeModal,
    legacyVisible: () => nativeModal,
    Scene: { resume() { resumed++; } }
  };
  const restore = loadHostFunction('resumeSceneAfterMenu', context);
  restore({ fightId: 6 });
  fight.st = 'prompt';
  restore({ fightId: 7 });
  fight.st = 'after';
  fight.busy = true;
  restore({ fightId: 7 });
  fight.busy = false;
  nativeModal = true;
  restore({ fightId: 7 });
  context.S = { ...actor };
  nativeModal = false;
  restore({ fightId: 7 });
  assert.equal(resumed, 0);

  context.S = actor;
  restore({ fightId: 7 });
  assert.equal(resumed, 1);
  context.F = null;
  nativeModal = true;
  restore({ fightId: 7 });
  assert.equal(resumed, 1);
  nativeModal = false;
  restore({});
  assert.equal(resumed, 2);
  let renderedShip = 0;
  context.boatActive = () => true;
  context.boatRender = () => { renderedShip++; };
  restore({});
  assert.equal(renderedShip, 1);
  assert.equal(resumed, 2);
});

test('failed device saves open the in-memory backup from the warning launcher', () => {
  const launcher = { isConnected: true };
  const actor = { uid: 'hero', path: 'blade' };
  const opened = [];
  const receipt = { status: 'ok' };
  const context = {
    $: selector => selector === '#save-warning-backup' ? launcher : undefined,
    deviceSave: { ok: false }, PracticeBoot: { active: false }, loadError: false,
    staleDevice: () => false, openingPresentation: () => false, legacyVisible: () => false,
    sceneUp: true, sceneOwner: actor, S: actor, A: { cur: 0, slots: [actor] },
    tab: 'world', registeredLegacy: undefined,
    registeredMenus: {
      current: () => undefined,
      withLauncher(button, open) {
        assert.equal(button, launcher);
        return open();
      },
      open(entry) {
        opened.push(entry.pageId);
        return receipt;
      }
    }
  };
  const openBackup = loadHostFunction('openSaveWarningBackup', context);
  const click = { currentTarget: launcher };

  assert.equal(openBackup(click), receipt);
  context.deviceSave.ok = true;
  assert.equal(openBackup(click), undefined);
  context.deviceSave.ok = false;
  context.PracticeBoot.active = true;
  assert.equal(openBackup(click), undefined);
  context.PracticeBoot.active = false;
  context.registeredMenus.current = () => ({ pageId: 'bag.items' });
  assert.equal(openBackup(click), undefined);
  context.registeredMenus.current = () => undefined;
  context.sceneOwner = { ...actor };
  assert.equal(openBackup(click), undefined);
  context.sceneOwner = actor;
  assert.equal(openBackup({ currentTarget: { isConnected: true } }), undefined);
  assert.deepEqual(opened, ['settings.saves.backup']);
});

test('the last Study Scroll commits its original bonus before returning to Bag', () => {
  const calls = [];
  const actor = { gscr: 1, boost: 0 };
  const receipt = { status: 'ok' };
  const context = {
    S: actor, staleDevice: () => false, farmCommit: apply => apply(), now: () => 1000,
    registeredMenus: { back: () => calls.push('back') },
    toast: () => calls.push('toast'), render: () => calls.push('render'),
    menuOk: () => receipt, menuRejected: reason => ({ status: 'rejected', reason })
  };
  context.VisionEffects = require('../src/mushroom_effects');
  const read = loadHostFunction('readRegisteredStudyScroll', context);
  assert.equal(read(), receipt);
  assert.deepEqual(actor, { gscr: 0, boost: 1801000 });
  assert.equal(read().status, 'rejected');
  assert.deepEqual(calls, ['back', 'toast', 'render']);
});

test('returning from the registered Map refreshes the saved Marigold Continue gate', () => {
  const Prologue = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '../src/prologue.js'), 'utf8') + '\nPrologue');
  const actor = { prologue: { ...Prologue.fresh(), phase: 'chart', named: true } };
  const events = [];
  const context = {
    Prologue, S: actor, sceneOwner: actor, sceneUp: true, tab: 'world',
    registeredLegacy: undefined, F: null, openingPresentation: () => false,
    legacyVisible: () => false, boatActive: () => true,
    document: { querySelector: () => ({ removeAttribute: () => events.push('clear-highlight') }) },
    save: () => events.push(actor.prologue.phase),
    Scene: { resume: () => assert.fail('The boat must refresh its Continue control') },
    boatRender: () => events.push(Prologue.advance(actor.prologue, 'continue').phase)
  };
  const record = loadHostFunction('recordRegisteredMenuVisit', context);
  const restore = loadHostFunction('resumeSceneAfterMenu', context);
  record('map', { status: 'rejected' });
  assert.equal(Prologue.advance(actor.prologue, 'continue').phase, 'chart');
  record('map', { status: 'ok' });
  assert.deepEqual(events, ['clear-highlight', 'chart']);
  restore({});
  assert.deepEqual(events, ['clear-highlight', 'chart', 'kit']);
  assert.equal(actor.prologue.phase, 'chart');
});

test('the Marigold Map uses the registered Map visit and keeps its chart mounted', () => {
  const visit = { id: 'boat-visit' };
  const calls = [];
  const root = { querySelector: () => 'sketch', remove: () => calls.push('disposed') };
  const context = {
    registeredPlacesVisit: () => visit, sceneUp: true, S: {}, F: null, Q: null, DU: null,
    boatActive: () => true, document: { createElement: () => root },
    boatChart: zoom => { assert.equal(zoom, true); return 'coastal sketch'; },
    CMap: { mountCompanionChart: chart => calls.push(chart) }
  };
  context.boatMapWorkspace = loadHostFunction('boatMapWorkspace', context);
  const map = loadHostFunction('registeredPlacesTravel', context);
  const entry = { pageId: 'map' };
  const view = map(entry);
  assert.equal(view.title, 'Your map');
  assert.equal(map(entry).workspace, view.workspace);
  view.workspace.mount({ append: node => assert.equal(node, root) });
  assert.equal(root.innerHTML, 'coastal sketch');
  view.workspace.dispose();
  assert.deepEqual(calls, ['sketch', 'disposed']);
});

test('standalone and workbench kit launchers use the registered player host', () => {
  const calls = [];
  const ok = { status: 'ok' };
  const bench = { kind: 'bench' };
  const context = {
    registeredMenus: { current: () => undefined },
    registeredPlayer: { openKit: id => { calls.push(['kit', id]); return ok; } },
    registeredLegacy: undefined, ProfessionKitView: { kits: { field: {}, crafting: {} } },
    F: null, Q: null, DU: null, S: {}, SB: null, staleDevice: () => false,
    nativeOverlayOpen: () => false,
    openProfessionFeature: (page, entity, section) => { calls.push([page, entity, section]); return ok; },
    benchSection: 'equipment', registeredResult: result => result
  };
  const openKit = loadHostFunction('openProfessionKit', context);
  assert.equal(openKit('unknown'), undefined);
  assert.equal(openKit('field'), ok);
  assert.equal(openKit('crafting', bench), ok);
  assert.deepEqual(calls, [['kit', 'field'], ['profession.workbench', bench, 'equipment'], ['kit', 'crafting']]);
});

test('the Bag opens an owned regional map through Places and retains its item launcher', () => {
  const calls = [];
  const context = {
    sceneUp: true, staleDevice: () => false, boatActive: () => false, DG: null, F: null, Q: null, DU: null,
    CMap: { selectOwnedRegion(id) { calls.push(['select', id]); return id === 2; } },
    focusRegisteredControl: (...args) => calls.push(args),
    registeredPlacesOpen: page => { calls.push(['open', page]); return true; },
    menuRejected: reason => ({ status: 'rejected', reason }), menuOk: () => ({ status: 'ok' })
  };
  const openMap = loadHostFunction('openBagRegionalMap', context);
  assert.equal(openMap(5).status, 'rejected');
  assert.equal(openMap(2).status, 'ok');
  context.DG = {};
  assert.equal(openMap(2).status, 'rejected');
  assert.deepEqual(calls, [['select', 5], ['select', 2],
    ['read-survey', '2'], ['open', 'map']]);
});

test('a guide atlas retains its caller and exposes only the selected personal records', () => {
  const detail = { pageId: 'bag.guide.entry', instanceId: 1,
    params: { kitId: 'field', bookId: 'plants', entryId: 'oats' } };
  const record = { date: '2026-12-15', site: { x: 8, y: 12, region: 1 }, kind: 'seen' };
  const calls = [];
  const root = {
    classList: { toggle: (...args) => calls.push(args) },
    querySelector: () => 'chart',
    remove: () => calls.push('disposed')
  };
  let current = detail;
  let pressPin;
  let pinHidden = false;
  const pin = { closest: () => pinHidden ? pin : null };
  const unrelated = { closest: () => null };
  root.isConnected = true;
  root.contains = node => node === pin || node === unrelated;
  const context = {
    registeredGuideAtlasFrames: new Map(),
    document: { createElement: () => root }, registeredGuideAvailable: () => true,
    currentMenuEntry: entry => entry === current,
    registeredMenus: {
      push(next) { current = { ...next, instanceId: 2, callerInstanceId: 1 }; return current; },
      refresh() { return { status: 'ok' }; }
    },
    menuRejected: reason => ({ status: 'rejected', reason }),
    fieldAtlasFacts: () => ({ entry: { name: 'Wild oats' }, clusters: [[record]], mask: 'survey', center: [8, 12] }),
    fieldRecordText: (id, row) => { assert.equal(row, record); return id + ' sighting'; },
    CMap: {
      fieldChart: () => 'map',
      mountCompanionChart(chart, clusters, activatePin) {
        assert.equal(chart, 'chart');
        assert.equal(clusters[0][0], record);
        pressPin = activatePin;
        return new Set([pin]);
      },
      centerField: (...args) => calls.push(args)
    },
    focusRegisteredControl: (...args) => calls.push(args),
    setFieldAtlasWaypoint: (...args) => { calls.push(args); return { status: 'ok' }; }
  };
  context.fieldAtlasPageAvailable = () => true;
  context.openFieldGuideAtlas = loadHostFunction('openFieldGuideAtlas', context);
  const guide = loadHostFunction('registeredKitGuide', context)();
  assert.equal(guide.dispatch('guide.map', 'missing', detail).status, 'rejected');
  const map = guide.dispatch('guide.map', 'oats', detail);
  assert.equal(map.pageId, 'bag.guide.map');
  assert.equal(map.callerInstanceId, 1);
  const workspace = guide.view(map).workspace;
  workspace.mount({ append: node => assert.equal(node, root) });
  const input = loadHostFunction('registeredActivityInput', context);
  const binding = input(map);
  assert.equal(binding.surface, root);
  assert.equal(binding.identity, root);
  assert.equal(binding.input, 'native');
  assert.equal(binding.replayTouchControl(map, pin), true);
  assert.equal(binding.replayTouchControl(map, unrelated), false);
  assert.equal(guide.view(map).rows.length, 0);
  assert.equal(guide.dispatch('guide.waypoint', '0', map).status, 'rejected');
  pressPin(0);
  assert.equal(guide.view(map).rows[0].note, 'oats sighting');
  assert.equal(guide.dispatch('guide.waypoint', '1', map).status, 'rejected');
  assert.equal(guide.dispatch('guide.waypoint', '0', map).status, 'ok');
  guide.dispatch('guide.pins', undefined, map);
  pinHidden = true;
  assert.equal(binding.replayTouchControl(map, pin), false);
  assert.equal(guide.view(map).rows.length, 0);
  assert.equal(guide.dispatch('guide.waypoint', '0', map).status, 'rejected');
  current = detail;
  assert.equal(guide.dispatch('guide.range', undefined, map).status, 'rejected');
  pinHidden = false;
  assert.equal(binding.replayTouchControl(map, pin), false);
  workspace.dispose();
  current = map;
  assert.equal(input(map), null);
  assert.equal(binding.replayTouchControl(map, pin), false);
  assert.deepEqual(calls, [['guide.map', 'oats'], ['chart', 8, 12], ['guide.waypoint', '0'],
    ['plants', 'oats', record], ['hide-pins', true], 'disposed']);
});

test('hosted Sandbox entry opens the registered section and focuses its editor', () => {
  const visits = [];
  const frame = { pageId: 'ledger.progress', section: 'sandbox' };
  const context = {
    PracticeBoot: { active: true, departed: () => false },
    registeredPlayer: { openLedger: section => visits.push(section) },
    registeredResult: result => result,
    registeredMenus: { current: () => frame },
    currentMenuEntry: entry => entry === frame,
    $: () => ({ dataset: { registeredActivity: 'sandbox' },
      querySelector: () => ({ focus: () => visits.push('editor') }) })
  };
  const select = loadHostFunction('selectPracticeLedgerSection', context);
  context.activeSandboxView = loadHostFunction('activeSandboxView', context);
  const focus = loadHostFunction('focusSandboxEditor', context);
  select({ s: 'lessons' });
  select({ s: 'sandbox' });
  focus();
  context.PracticeBoot.active = false;
  select({ s: 'sandbox' });
  context.registeredMenus.current = () => ({ ...frame });
  focus();
  assert.deepEqual(visits, ['sandbox', 'editor']);
});

test('the shared SQL tools use named icons and expose their selected states', () => {
  const { context, open } = nativeWorkbenchFixture({ sandbox: true });
  const { button } = open();
  const commands = button('Commands');
  const tables = button('Tables');
  const keys = button('Show keys');
  assert.ok(keys.closest('.combat-query-symbols').contains(button('Symbols')));
  assert.equal(keys.dataset.fn, 'keys');
  for (const control of [commands, tables, keys]) {
    const [icon] = control.children;
    assert.equal(control.textContent ?? '', '');
    assert.equal(control.title, control.getAttribute('aria-label'));
    assert.equal(icon.tag, 'svg');
    assert.equal(icon.getAttribute('aria-hidden'), 'true');
    assert.ok(icon.children[0].getAttribute('d'));
  }
  commands.dispatch('click');
  assert.equal(commands.getAttribute('aria-pressed'), 'true');
  assert.equal(tables.getAttribute('aria-pressed'), 'false');
  context.KB.list = 'help';
  tables.dispatch('click');
  assert.equal(context.KB.list, 'tables');
  assert.equal(commands.getAttribute('aria-pressed'), 'false');
  assert.equal(tables.getAttribute('aria-pressed'), 'true');
  keys.dispatch('click');
  assert.equal(button('Hide keys'), keys);
  assert.equal(keys.getAttribute('aria-expanded'), 'true');
  keys.dispatch('click');
  assert.equal(button('Show keys'), keys);
  assert.equal(keys.getAttribute('aria-expanded'), 'false');
  assert.ok(button('Symbols'));
  assert.ok(button('Show keys'));
});

test('shared SQL keyboard keeps common symbols available in both key layouts', () => {
  const { editor, button } = nativeWorkbenchFixture({ sandbox: true }).open();
  const comma = button('Comma');
  const common = comma.closest('.combat-query-common-symbols');
  assert.equal(common.getAttribute('aria-label'), 'Common SQL symbols');
  assert.deepEqual(common.children.map(key => key.getAttribute('aria-label')), ['Comma', 'Star', 'Single quote']);
  comma.click();
  button('Show keys').click();
  const letters = button('q').closest('.combat-query-keys');
  assert.deepEqual(letters.children.map(row => row.children.map(key => key.textContent).join('')),
    ['qwertyuiop', 'asdfghjkl', '⇧zxcvbnm⌫']);
  const capital = button('Capital');
  capital.focus();
  capital.click();
  assert.ok(button('Q'));
  button('Q').click();
  button('Symbols').click();
  assert.deepEqual(letters.children.map(row => row.children.length), [10, 10, 10]);
  button('>=').click();
  button('1').click();
  assert.equal(button('Comma'), comma);
  button('Single quote').click();
  button('Letters').click();
  assert.equal(editor.value, ",Q>=1'");
  assert.ok(button('q'));
});

test('pointing at a Sandbox edit key restores editor focus without hijacking keyboard activation', () => {
  const focus = [];
  const { context, open } = nativeWorkbenchFixture({ sandbox: true, focus });
  const { editor, button } = open();
  button('Show keys').dispatch('click', { detail: 1 });
  button('q').dispatch('click', { detail: 1 });
  button('p').dispatch('click');
  button('z').dispatch('click', { replayed: true });
  context.activeSandboxView = () => null;
  button('x').dispatch('click', { detail: 1 });
  assert.equal(editor.value, 'qpz');
  assert.equal(context.con.sql, 'qpz');
  const overlay = editor.closest('.legacy-sql-workbench').querySelector('.combat-query-highlight');
  assert.match(overlay.innerHTML, /qpz<span class="caret">/);
  assert.deepEqual(focus, [true, true]);
});

test('Ledger workspace accepts only controls for the current mounted entry', () => {
  const calls = [];
  const entry = { pageId: 'ledger.progress', section: 'sandbox', instanceId: 3 };
  const view = {
    id: 'view', dataset: { registeredActivity: 'sandbox' },
    querySelector: () => ({ focus: () => calls.push('focus-reset') })
  };
  const context = {
    currentMenuEntry: active => active === entry, PracticeBoot: { active: false },
    runSandboxQuery: mounted => { assert.equal(mounted, view); calls.push('run'); },
    masteryNavigate: () => calls.push('mastery')
  };
  const dispatch = loadHostFunction('routeLedgerWorkspaceClick', context);
  function press(action, caller = entry) {
    const button = { dataset: { a: action }, focus: () => calls.push('focus-reference') };
    dispatch({ currentTarget: view, target: { closest: () => button } }, caller);
  }
  press('savefile');
  press('conrun', { ...entry });
  press('masterycell');
  press('conrun');
  press('conreset');
  press('sandboxhelp');
  view.dataset.registeredActivity = 'mastery';
  press('conrun');
  press('masterychart');
  view.id = '';
  press('masterychart');
  assert.deepEqual(calls, ['run', 'mastery']);
});

test('registered Sandbox examples preserve the editor draft and reject stale or arbitrary queries', () => {
  const queries = [];
  const output = {innerHTML:''};
  const view = {querySelector:selector => selector === '#con-out' ? output : null};
  const {sandboxExamples} = require('../src/menu_ledger');
  const context = {
    activeSandboxView:()=>view, ready:true, boatActive:()=>false, MenuLedger:{sandboxExamples},
    con:{editing:true,sql:'SELECT 42',start:1,end:3},
    heroTables(){}, Engine:{runSandbox:query=>{queries.push(query);return {answer:'sample'};}},
    conHTML:result=>result.answer, renderLedgerWorkspace:(active,kind)=>{
      assert.equal(active,view);assert.equal(kind,'sandbox');
    },
    menuOk:()=>({status:'ok'}),menuRejected:()=>({status:'rejected'})
  };
  const dispatch=loadHostFunction('sandboxControl',context);
  for (const name of Object.keys(sandboxExamples))
    assert.equal(dispatch({operation:'sandbox.example',ref:name}).status,'ok');
  assert.deepEqual(queries,Object.values(sandboxExamples));
  assert.equal(output.innerHTML,'sample');
  assert.deepEqual([context.con.sql,context.con.start,context.con.end],['SELECT 42',1,3]);
  assert.equal(dispatch({operation:'sandbox.editor'}).status,'ok');
  assert.equal(context.con.editing,false);
  assert.equal(dispatch({operation:'sandbox.example',ref:'arbitrary'}).status,'rejected');
  context.activeSandboxView=()=>null;
  assert.equal(dispatch({operation:'sandbox.example',ref:'my_bag'}).status,'rejected');
  assert.equal(queries.length,5);
});

test('render mounts the registered Sandbox without the retired Ledger chrome', () => {
  const selection = [];
  const actions = [];
  const makeNode = () => ({
    children: [], dataset: {},
    classList: { add() {}, toggle() {} },
    append(...nodes) { this.children.push(...nodes); },
    prepend(...nodes) { this.children.unshift(...nodes); },
    focus() { actions.push('focus'); }
  });
  const input = { value: '', setSelectionRange: (...args) => selection.push(args) };
  let queryMounted = false;
  let keyboardDraws = 0;
  const editorSlot = {};
  const view = {
    ...makeNode(), hidden: true, dataset: { registeredActivity: 'sandbox' },
    querySelector(selector) {
      if (selector === '.legacy-sql-workbench') return editorSlot;
      return selector === '#sql' && queryMounted ? input : null;
    }
  };
  const stage = {}, app = makeNode('app'), onboard = {};
  const context = {
    $: selector => ({ '#view': view, '#stage': stage, '#app': app, '#onboard': onboard }[selector]),
    tab: 'ledger', lsub: 'sandbox', S: { seen: { 'intro.cargo': true } },
    con: { editing: true, sql: 'SELECT * FROM orders', start: 3, end: 9, direction: 'backward',
      top: 12, left: 4, scroll: { ledgersandboxEdit: 0 } },
    scheduleRegisteredReturn() {}, boatActive: () => false, openingPresentation: () => false,
    renderHud() {}, renderNav() {}, document: { querySelectorAll: () => [], createElement: makeNode },
    cancelGearDrag() {}, invalidateProfessionCommerce() {}, renderCombatUI() {}, updateHouseholdControls() {},
    clearFurnishing() {}, Scene: { pause() {} },
    vLedger: kind => {
      assert.equal(kind, 'sandbox');
      return '<div class="editor"></div>';
    },
    mountQueryWorkspace: mounted => { assert.equal(mounted, view); queryMounted = true; },
    drawNativeWorkbench: slot => { assert.equal(slot, editorSlot); keyboardDraws++; },
    kbDraw() {}, hlSync() {},
    activeSandboxView: () => view,
    resetSandboxCopy: mounted => { assert.equal(mounted, view); actions.push('reset'); },
    registeredPlayer: { openSandboxReference: page => actions.push(page) },
    registeredResult() {}
  };
  context.mountSandboxWorkspace = loadHostFunction('mountSandboxWorkspace', context);
  context.renderLedgerWorkspace = loadHostFunction('renderLedgerWorkspace', context);
  loadHostFunction('render', context)();
  assert.equal(stage.hidden, true);
  assert.equal(queryMounted, true);
  assert.equal(view.innerHTML, '<div class="editor"></div>');
  const toolbar = view.children[0].children[0];
  const [reset, help] = toolbar.children;
  assert.equal(reset.textContent, 'Reset copy');
  assert.equal(help.textContent, 'Help');
  reset.onclick();
  help.onclick();
  assert.deepEqual(actions, ['reset', 'focus', 'ledger.help']);
  assert.equal(input.value, 'SELECT * FROM orders');
  assert.deepEqual(selection, [[3, 9, 'backward']]);
  assert.equal(input.scrollTop, 12);
  assert.equal(input.scrollLeft, 4);
  assert.equal(keyboardDraws, 1);
});

test('speech body skips typing before advancing and rejects double taps and stale passages', () => {
  let now = 0, refreshes = 0, closes = 0;
  const current = {instanceId:8, placesVisitId:'visit'};
  const speech = {i:0, turn:0, read:false, done:false, parts:['First','Second']};
  const visit = { id:'visit', speech };
  let replies = true;
  let active = current;
  const context = {
    SB: speech, FAST: () => false, performance: { now: () => now },
    registeredMenus: { current: () => active, refresh: () => (++refreshes, {status:'ok'}),
      close: () => (++closes, {status:'ok'}) },
    registeredPlacesVisit: () => visit,
    registeredPlacesConversation: () => ({
      paced: true, turnId: 'visit:' + speech.turn, finishToken: speech.done && !replies ? 'visit' : undefined
    }),
    menuOk: () => ({status:'ok'}), menuRejected: () => ({status:'rejected'})
  };
  const commands = loadHostFunction('registeredPlacesConversationCommands', context)();
  assert.equal(commands.speechBody(current,'visit:0').status,'ok');
  assert.equal(speech.read,true);
  assert.equal(speech.i,0);
  now = 40;
  commands.speechBody(current,'visit:0');
  assert.equal(refreshes,1);
  now = 300;
  commands.speechBody(current,'visit:0');
  assert.equal(speech.i,1);
  assert.equal(speech.done,false);
  assert.equal(commands.readPassage(current,'visit:0').status,'rejected');
  active = {...current,instanceId:9};
  assert.equal(commands.readPassage(current,'visit:1').status,'rejected');
  assert.equal(speech.done,false);
  active = current;
  commands.readPassage(current,'visit:1');
  assert.equal(speech.done,true);
  now = 600;
  commands.speechBody(current,'visit:1');
  assert.equal(closes,0);
  now = 900;
  replies = false;
  commands.speechBody(current,'visit:1');
  assert.equal(closes,1);
});
