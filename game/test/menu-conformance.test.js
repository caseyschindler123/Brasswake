
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {sourceInventory, scopedBridgeMarkers} = require('./menu-bridge-inventory');
const {readSource, scanSources, auditSources, auditControls, auditPresentation} = require('./menu-conformance');

const file = 'game/src/menu-audit-fixture.js';
const sources = text => new Map([[file, text]]);
const baseline = readSource(path.resolve(__dirname, '../..'), {includeSparse: true});

test('actual source matches the enumerated legacy inventory', () => {
  const {legacy, bridges} = sourceInventory(baseline);
  assert.deepEqual(auditSources(baseline, legacy, bridges), []);
});

for (const [rule, source] of [
  ['legacy-dispatch', 'sheet(html); closeSheet(); ACT.buy(); SH.shop();'],
  ['shell-reference', 'const panel = document.getElementById("view");'],
  ['shell-write', 'menuRoot.replaceChildren(control);'],
  ['legacy-control', 'control.dataset.a = "buy";'],
  ['delegated-input', 'document.addEventListener("pointerdown", activate);'],
  ['raw-menu-markup', 'const page = "<section data-menu-page=rogue>";'],
  ['raw-button', 'const button = "<button>Rogue</button>";'],
  ['inline-control-size', 'const link = \'<a style="width:20px">Buy</a>\';'],
]) {
  test('source audit flags a new ' + rule, () => {
    assert.match(auditSources(sources(source), [])[0], new RegExp(rule));
  });
}

test('source audit flags feature-local menu CSS', () => {
  const css = new Map([['game/src/menu-audit-fixture.css', '[data-menu-action] { min-height: 18px }']]);
  assert.match(auditSources(css, [])[0], /shell-selector/);
});

const sharedCss = 'game/src/menu_components.css';
const compactPage = '.menu-ui-page[data-menu-density="compact"] { --menu-row: 44px; }';
const narrowActions = ".menu-ui-actions[data-menu-overflow='narrow'] { grid-auto-flow: row; }";
const alwaysSections = '.menu-ui-sections[data-menu-overflow="always"] .menu-ui-tabs { display: none; }';

test('the shared renderer can use the approved density and overflow selectors', () => {
  const css = [compactPage, narrowActions, alwaysSections].join('\n');
  assert.deepEqual(auditSources(new Map([[sharedCss, css]]), []), []);
});

test('identical renderer selectors in a feature stylesheet are still flagged', () => {
  const css = [compactPage, narrowActions, alwaysSections].join('\n');
  const failures = auditSources(new Map([['game/src/fishing.css', css]]), []);
  assert.equal(failures.length, 3);
  for (const failure of failures) assert.match(failure, /fishing\.css:\d shell-selector/);
});

test('the shared renderer still flags unapproved hooks and legacy shell selectors', () => {
  const css = [
    '.menu-ui-page[data-menu-density="compact"], #sheet { min-height: 18px; }',
    '.menu-ui-sections[data-menu-overflow="always"] [data-menu-action] { min-height: 18px; }',
    '.menu-ui-page[data-menu-density="tiny"] { --menu-row: 18px; }',
    '.feature[data-menu-overflow="always"] { display: none; }',
  ].join('\n');
  const failures = auditSources(new Map([[sharedCss, css]]), []);
  assert.deepEqual(failures.map(failure => failure.split(' — ')[0]),
    [1, 2, 3, 4].map(line => sharedCss + ':' + line + ' shell-selector'));
});

test('measured sections and known coins are allowed only in the shared renderer', () => {
  const approved = [
    '.menu-ui-sections[data-menu-overflow="always"]:not([data-menu-measured]) .menu-ui-tabs,',
    '.menu-ui-sections[data-menu-measured="picker"] .menu-ui-tabs { display: none; }',
    '.menu-ui-coin[data-menu-coin="5"] { --coin-crop: 1%; }',
  ];
  const audit = (file, lines) => auditSources(new Map([[file, lines.join('\n')]]), []);
  assert.deepEqual(audit(sharedCss, approved), []);
  assert.equal(audit('game/src/fishing.css', approved).length, 3);
  assert.equal(audit(sharedCss, [
    approved[0] + ' #sheet',
    '.menu-ui-coin[data-menu-coin="6"] { --coin-crop: 1%; }',
    '.menu-ui-tabs[data-menu-measured="picker"] { display: none; }',
    '.menu-ui-sections[data-menu-measured="arbitrary"] { display: none; }',
  ]).length, 4);
});

test('the shared actions list hook accepts only its reviewed selector', () => {
  const allowed = '.menu-ui-actions[data-menu-action-layout="list"] .menu-ui-button';
  const audit = (file, selector) => auditSources(new Map([[file, selector + ' { display: grid; }']]), []);
  assert.deepEqual(audit(sharedCss, allowed), []);
  assert.match(audit('game/src/fishing.css', allowed)[0], /shell-selector/);
  for (const selector of [
    allowed.replace('="list"', '="custom"'),
    allowed.replace('.menu-ui-actions', '.feature-actions'),
    allowed + ', #sheet',
    '.menu-ui-page[data-menu-page="estate.architect"] .menu-ui-icon',
    '.menu-ui-page[data-menu-family="merchant"]',
  ]) assert.match(audit(sharedCss, selector)[0], /shell-selector/);
});

test('exact exemptions survive line shifts but flag copied, changed and removed callers', () => {
  const text = 'sheet(html);';
  const [finding] = scanSources(sources(text));
  const exemption = {...finding, count: 1, owner: 'A', retireBy: '5', reason: 'Legacy shell fixture'};
  assert.deepEqual(auditSources(sources('\r\n  ' + text), [exemption]), []);
  assert.match(auditSources(sources(text + '\n' + text), [exemption])[0], /:2 legacy-dispatch/);
  assert.match(auditSources(sources('sheet(otherHtml);'), [exemption])[0], /legacy-dispatch/);
  assert.match(auditSources(sources(''), [exemption])[0], /Stale exemption/);
  assert.match(auditSources(sources(text), [exemption, exemption])[0], /Duplicate exemption/);
});

test('a reviewed bridge marker is bound to its file and occurrence', () => {
  const game = 'game/src/game.js';
  const text = "$('#stage').inert = choosingBoost || active && !liveLoot && entry.pageId !== 'estate.placement';";
  const code = new Map([[game, text]]);
  const {bridges} = sourceInventory(code);
  const marker = bridges.find(entry => entry.file === game && entry.excerpt === text);
  assert.ok(marker);
  assert.match(auditSources(new Map([[game,text.replace('choosingBoost || ', '')]]),[],[marker])[0],/shell-reference/);
  assert.match(auditSources(new Map([[game,text.replace('!liveLoot', 'liveLoot')]]),[],[marker])[0],/shell-reference/);
  assert.deepEqual(auditSources(code, [], [marker]), []);
  assert.match(auditSources(sources(text), [], [marker])[0], /shell-reference/);
  assert.match(auditSources(new Map([[game, text + '\n' + text]]), [], [marker])[0], /:2 shell-reference/);
  assert.match(auditSources(new Map([[game, text.replace('estate.placement', 'estate.storage')]]), [], [marker])[0],
    /shell-reference/);
});

test('a scoped adapter must retain its guard and can bind each finding only once', () => {
  const game = 'game/src/game.js';
  const start = '  function currentQuestion() {';
  const end = '  function resumeQuestion() {';
  const guard = '    if (!activeQuestion()) return;';
  const lookup = "    return $('#enc');";
  const body = [start, guard, lookup, '  }'].join('\n');
  const protectedSource = ['// Scene workspace', body, end, '  }', ''].join('\n');
  const [{fingerprint}] = scanSources(sources(lookup));
  const reviewed = [{start, end, digest: createHash('sha256').update(body).digest('hex'),
    markers: [fingerprint], reason: 'Current question surface'}];
  const audit = (text, file = game) => auditSources(new Map([[file, text]]), [],
    scopedBridgeMarkers(game, text, reviewed));

  assert.deepEqual(audit(protectedSource), []);
  assert.match(audit(protectedSource.replace(guard, '    if (false) return;'))[0], /shell-reference/);
  assert.match(audit(protectedSource.replace(guard, ''))[0], /shell-reference/);
  assert.match(audit(protectedSource + lookup)[0], /shell-reference/);
  assert.match(audit(protectedSource, file)[0], /shell-reference/);
  assert.equal(audit(protectedSource + protectedSource).filter(message => message.includes('shell-reference')).length, 2);

  const target = ['  function attachedQuestion() {', '    return mountQuestion();', '  }'].join('\n');
  const withTarget = protectedSource + target + '\n  function releaseQuestion() {\n  }\n';
  const linkedReview = [{...reviewed[0], companion: {
    start: '  function attachedQuestion() {', end: '  function releaseQuestion() {',
    digest: createHash('sha256').update(target).digest('hex'),
  }}];
  assert.equal(scopedBridgeMarkers(game, withTarget, linkedReview).length, 1);
  assert.deepEqual(scopedBridgeMarkers(game, withTarget.replace('mountQuestion()', 'openOtherPage()'), linkedReview), []);
  assert.deepEqual(scopedBridgeMarkers(game, protectedSource, linkedReview), []);
});

test('the shared closeSheet spelling is counted separately inside the return adapter', () => {
  const game = 'game/src/game.js';
  const code = new Map([[game, 'closeSheet();\ncloseSay();\ncloseSheet();\nreturn visit.resume();']]);
  const {legacy, bridges} = sourceInventory(code);
  const marker = bridges.find(entry => entry.file === game && entry.context);
  const exemption = {...legacy.find(entry => entry.file === game && entry.fingerprint === marker.fingerprint), count: 1};
  assert.deepEqual(auditSources(code, [exemption], [marker]), []);
  code.set(game, 'closeSheet();\ncloseSheet();');
  assert.match(auditSources(code, [exemption], [marker])[0], /:2 legacy-dispatch/);
  assert.match(auditSources(code, [exemption], [marker])[1], /Stale bridge marker/);
});

test('a bridge marker cannot exempt newly authored raw controls', () => {
  const code = sources('const raw = \'<button data-a="buy">Buy</button>\';');
  const [finding] = scanSources(code);
  const marker = {...finding, count: 1, owner: 'A', retireBy: '5', reason: 'Negative control'};
  assert.match(auditSources(code, [], [marker])[0], /raw-button/);
});

test('the Journal HUD launcher accepts its reviewed spoken description and rejects new controls', () => {
  const file = 'game/src/shell.html';
  const hud = baseline.get(file).split(/\r?\n/).find(line => line.includes('id="tracked-task"'));
  assert.ok(hud);
  const {legacy} = sourceInventory(baseline);
  const approved = legacy.filter(entry => entry.file === file && entry.reason.startsWith('Scene HUD launchers'));
  assert.equal(approved.length, 1);
  const check = markup => auditSources(new Map([[file, markup]]), approved);
  const earlier = hud.replace('Opens Journal', 'Opens Ledger Tasks');
  const current = earlier.replace('Opens Ledger Tasks', 'Opens Journal');
  assert.deepEqual(check(earlier), []);
  assert.deepEqual(check(current), []);
  assert.match(check(current.replace('Opens Journal', 'Opens settings'))[0], /raw-button/);
  assert.match(check(current + '<button data-a="other">Other</button>')[0], /raw-button/);
});

test('any change to the standalone game source selects the integrated inventory', () => {
  const changed = new Map(baseline).set('game/src/game.js',
    baseline.get('game/src/game.js') + '\n// fixture mutation');
  assert.ok(sourceInventory(changed).bridges.length > 0);
});

const page = {
  actions: ['section', 'select', 'details', 'sell', 'optional'].map(id => ({id})),
  sections: [{id: 'goods', actionId: 'section'}],
};
const view = {
  rows: [
    {id: 'oats', actionId: 'select', detailsActionId: 'details'},
    {id: 'wheat', actionId: 'select', enabled: false},
  ],
  dock: {actions: [{id: 'sell'}]},
};
const controls = [
  {id: 'section', targetId: 'goods', name: 'Goods'},
  {id: 'select', targetId: 'oats', name: 'Oats'},
  {id: 'details', targetId: 'oats', name: 'Oats details'},
  {id: 'select', targetId: 'wheat', name: 'Wheat', disabled: true},
  {id: 'sell', name: 'Sell'},
];

test('render audit accepts repeated action IDs with distinct targets and conditional declarations', () => {
  assert.deepEqual(auditControls(page, view, controls), []);
});

test('render audit rejects swapped targets, unnamed controls and wrong availability', () => {
  const changed = controls.map((control, i) => i === 1 ? {...control, targetId: 'wheat', name: ''} : control);
  const result = auditControls(page, view, changed);
  assert.ok(result.includes('Wrong availability: ["select","wheat"]'));
  assert.ok(result.includes('Unnamed control: ["select","wheat"]'));
  assert.ok(result.includes('Expected one rendered control for ["select","wheat"], found 2'));
  assert.ok(result.includes('Expected one rendered control for ["select","oats"], found 0'));
});

test('render audit rejects undeclared and unbound controls, and missing reachable controls', () => {
  const rogue = {id: 'rogue', name: 'Rogue'};
  assert.deepEqual(auditControls(page, view, [...controls, rogue, {id: 'optional', name: 'Optional'}]), [
    'Unexpected control: ["rogue",null]', 'Unexpected control: ["optional",null]',
  ]);
  assert.deepEqual(auditControls(page, view, controls.slice(0, -1)), [
    'Expected one rendered control for ["sell",null], found 0',
  ]);
  assert.ok(auditControls(page, {...view, actions: [rogue]}, controls)
    .includes('Undeclared view binding: ["rogue",null]'));
});

const tradeView = {
  listKind: 'trade', actionLayout: 'list',
  rows: [{id: 'longsword', label: 'Fine Iron Longsword', count: 2, group: 'Weapons',
    selected: true, detailsActionId: 'inspect'}],
};
const tradeRender = {
  listKind: 'trade', actionLayout: 'list', headings: [{label: 'Weapons', heading: true}],
  rows: [{id: 'longsword', label: 'Fine Iron Longsword', selected: true,
    inspection: {actionId: 'inspect', targetId: 'longsword',
      name: 'Inspect Fine Iron Longsword', illustrated: true, visibleLabel: ''}}],
};

test('menu presentation keeps ruled-list and action roles independent', () => {
  assert.deepEqual(auditPresentation(tradeView, tradeRender), []);
  assert.deepEqual(auditPresentation(tradeView, {...tradeRender, listKind: 'catalogue', actionLayout: 'choices'}),
    ['Wrong rendered listKind: catalogue', 'Wrong rendered actionLayout: choices']);
  assert.deepEqual(auditPresentation({...tradeView, listKind: 'cards', actionLayout: 'bar'}, tradeRender),
    ['Unsupported listKind: cards', 'Unsupported actionLayout: bar']);
});

test('menu presentation rejects lost names, state and semantic group headings', () => {
  const row = {...tradeRender.rows[0], label: 'Sword', selected: false};
  const headings = [{label: 'Weapons', heading: false}];
  assert.deepEqual(auditPresentation(tradeView, {...tradeRender, rows: [row, row], headings}), [
    'Changed visible row name: longsword', 'Wrong selection state: longsword',
    'Unexpected rendered row: longsword', 'Row groups require ordered semantic headings',
  ]);
});

test('art inspection rejects visible Details, generic names and wrong targets', () => {
  const [row] = tradeRender.rows;
  for (const changes of [
    {visibleLabel: 'Details'}, {name: 'Details'}, {illustrated: false}, {targetId: 'other'}, {actionId: 'select'},
  ]) {
    const rows = [{...row, inspection: {...row.inspection, ...changes}}];
    assert.deepEqual(auditPresentation(tradeView, {...tradeRender, rows}),
      ['Expected illustrated, individually named inspection: longsword']);
  }
});

test('Gate 3 shared visual selectors remain scoped to their renderer classes and file', () => {
  const approved = [
    '.menu-ui-rows[data-menu-list-kind="trade"] .menu-ui-row-copy',
    '.menu-ui-row[data-menu-row-selected="true"] .menu-ui-check::after',
    '.menu-ui-chrome[data-menu-action="close"]',
  ];
  const audit = (file, selectors) => auditSources(new Map([[file, selectors.join('\n')]]), []);
  assert.deepEqual(audit(sharedCss, approved), []);
  assert.equal(audit('game/src/fishing.css', approved).length, 3);
  assert.equal(audit(sharedCss, [
    '.menu-ui-rows[data-menu-list-kind="cards"]',
    '.menu-ui-rows[data-menu-row-selected="true"]',
    '.menu-ui-chrome[data-menu-action="submit"]',
    approved[0] + ' [data-menu-page="bag.items"]',
  ]).length, 4);
});

test('an inventory well binds a single art action and rejects duplicated or missing wells', () => {
  const fixture = {
    inventory: {groups: [{id: 'gear', rowIds: ['blade']}]},
    rows: [{id: 'blade', actionId: 'details', detailsActionId: 'details'}],
  };
  const page = {sections: [], actions: [{id: 'details'}]};
  const controls = [{id: 'details', targetId: 'blade', name: 'Iron blade'}];
  assert.deepEqual(auditControls(page, fixture, controls), []);
  assert.deepEqual(auditControls(page, {...fixture, inventory: {groups: [
    {id: 'gear', rowIds: ['blade', 'missing']}, {id: 'items', rowIds: ['blade']},
  ]}}, controls), ['Duplicate inventory well: blade', 'Missing inventory row: missing']);
});

test('generated map-control attributes do not exempt raw buttons', () => {
  const file = 'game/src/cartography_screen.js';
  const raw = new Map([[file, '<button class="cmap-done" ' + '$' + '{mapControl("cmapdone")}>Done</button>']]);
  const {legacy, bridges} = sourceInventory(raw);
  assert.match(auditSources(raw, legacy, bridges)[0], /cartography_screen\.js:1 raw-button/);
});

test('save warning gets one native launcher only with its reviewed scope and backup route', () => {
  const shell = 'game/src/shell.html';
  const game = 'game/src/game.js';
  const html = '<div id="save-warning" role="alert" hidden>Progress could not be saved. ' +
    '<button id="save-warning-backup" type="button">Back up save</button></div>';
  const binding = "  $('#save-warning-backup').addEventListener('click', openSaveWarningBackup);";
  const handler = [
    '  function openSaveWarningBackup(event) {',
    '    const launcher = event.currentTarget;',
    "    if (launcher !== $('#save-warning-backup') || !launcher.isConnected ||",
    '        deviceSave.ok !== false || PracticeBoot.active || loadError || staleDevice() ||',
    '        !sceneUp || sceneOwner !== S || !S?.path || A?.slots?.[A.cur]?.uid !== S.uid ||',
    "        openingPresentation() || tab !== 'world' || legacyVisible() || registeredLegacy ||",
    '        registeredMenus.current()) return;',
    '    return registeredMenus.withLauncher(launcher,',
    "      () => registeredMenus.open({ pageId: 'settings.saves.backup' }));",
    '  }',
  ].join('\n');
  const check = (script, markup = html) => {
    const actual = new Map([[game, script], [shell, markup]]);
    const {legacy} = sourceInventory(actual);
    return auditSources(new Map([[shell, markup]]),
      legacy.filter(entry => entry.reason.startsWith('Scoped external launcher')));
  };
  const attached = handler + '\n' + binding;
  assert.deepEqual(check(attached), []);
  assert.match(check(handler)[0], /raw-button/);
  assert.match(check(attached.replace('staleDevice()', 'false'))[0], /raw-button/);
  assert.match(check(attached.replace('settings.saves.backup', 'settings.saves.import'))[0], /raw-button/);
  assert.match(check(attached, html + '<button>Unreviewed control</button>')[0], /raw-button/);
});

test('startup sound controls require their guarded, unique bindings and exact loading cover', () => {
  const file = 'game/src/shell.html', game = 'game/src/game.js';
  const shell = baseline.get(file).replace(/\r\n/g, '\n');
  const script = baseline.get(game).replace(/\r\n/g, '\n');
  const findings = (code, html) => {
    const {legacy} = sourceInventory(new Map(baseline).set(game, code).set(file, html));
    return auditSources(new Map([[file, html]]), legacy.filter(item => item.file === file));
  };
  assert.deepEqual(findings(script, shell), []);
  for (const [before, after] of [
    ['!entry?.audioIssue||!entryStillCurrent(entry)', '!entry?.audioIssue'],
    ['if(entry?.audioIssue)finishPreparedEntry(entry);', 'entry.finish();'],
    ['Sound.finishEntry(!request.audioIssue);', 'Sound.finishEntry(true);'],
    ['if (loadError || staleDevice()) {\n      title();', 'if (loadError) {\n      title();'],
  ]) {
    const changed = script.replace(before, after);
    assert.notEqual(changed, script);
    assert.ok(findings(changed, shell).some(line => /raw-button.*startup-sound/.test(line)), before);
  }
  for (const id of ['startup-sound-retry', 'startup-sound-continue']) {
    const extra = script + "\n$('#" + id + "').addEventListener('click', bypass);";
    assert.ok(findings(extra, shell).some(line => line.includes(id)));
    assert.ok(findings(script, shell + '\n<div id="' + id + '"></div>').some(line => line.includes(id)));
    assert.ok(findings(script, shell.replace('id="' + id + '"', 'id="' + id + '" onclick="bypass()"'))
      .some(line => line.includes(id)));
  }
});

test('world switching and mounted shop queries keep their exact teardown and input guards', () => {
  const game = 'game/src/game.js';
  const original = baseline.get(game).replace(/\r\n/g, '\n');
  const boundaries = [
    {
      fingerprint: '1301be0c399b82b0e3e1',
      finding: /legacy-dispatch.*discardEncounter\(\); closeSheet\(\); closeSay\(\);/,
      duplicate: 'discardEncounter(); closeSheet(); closeSay();',
      changes: [
        ["    if(outgoing.status!=='ok')return outgoing;", '    // Ignored outgoing save failure.'],
        ["      accepted=saved&&ownership==='current';", '      accepted=saved;'],
        ["    if(outgoing.status!=='ok')return outgoing;\n    DELETE=null;\n    cancelEntry();\n    discardEncounter(); closeSheet(); closeSay();",
          "    DELETE=null;\n    cancelEntry();\n    discardEncounter(); closeSheet(); closeSay();\n    if(outgoing.status!=='ok')return outgoing;"],
        ['if(!Number.isInteger(index) || index<0 || index>=CharacterWorlds.count)return;',
          'if(false)return;'],
        ['    registeredSession.closeStart();\n    CharacterWorlds.select(A,index); loadCur(); cmdBackfill();learningBackfill();',
          '    CharacterWorlds.select(A,index); loadCur(); cmdBackfill();learningBackfill();\n    registeredSession.closeStart();'],
        ["registeredMenus.invalidate(expectedExit?'':undefined);", "registeredMenus.invalidate('');"],
      ],
    },
    {
      fingerprint: '7861202b9a3ff4ef31d8',
      finding: /shell-reference.*const root=\$\('#enc'\)/,
      duplicate: "const root=$('#enc'), home=root.parentNode, sibling=root.nextSibling, position=root.style.position,",
      changes: [
        ['current() && !root.hidden && shopActivityContact(active.vendor)', 'current()'],
        ["hall:record.parent.pageId.startsWith('profession.order')&&!!Scene.inHall()",
          "hall:record.parent.pageId.startsWith('profession.order')"],
        ['active.vendor===vendor && active.actor===S && active.world===A.world &&', 'active.vendor===vendor &&'],
        ["root.addEventListener('pointerdown',pointer);", "document.addEventListener('pointerdown',pointer);"],
        ["root.removeEventListener('pointerdown',pointer);", '// retained listener'],
        ['if(home.isConnected)home.insertBefore(root,sibling?.parentNode===home?sibling:null);',
          'home.append(root);'],
      ],
    },
  ];
  const audit = (text, fingerprint) => {
    const input = new Map([[game, text]]);
    const {legacy, bridges} = sourceInventory(input);
    return {bound: bridges.filter(record => record.fingerprint === fingerprint),
      findings: auditSources(input, legacy.filter(record => record.file === game), bridges.filter(record => record.file === game))};
  };
  for (const {fingerprint, finding, duplicate, changes} of boundaries) {
    const passing = audit(original, fingerprint);
    assert.equal(passing.bound.length, 1);
    assert.ok(!passing.findings.some(message => finding.test(message)));
    for (const [from, to] of changes) {
      const changed = original.replace(from, to);
      assert.notEqual(changed, original, from);
      const rejected = audit(changed, fingerprint);
      assert.equal(rejected.bound.length, 0, from);
      assert.ok(rejected.findings.some(message => finding.test(message)), from);
    }
    const displaced = audit(original + '\n' + duplicate, fingerprint);
    assert.equal(displaced.bound.length, 1);
    assert.ok(displaced.findings.some(message => finding.test(message)));
  }
});

test('the hosted Practice toolbar admits only its three direct and guarded control bindings', () => {
  const shell = 'game/src/shell.html';
  const game = 'game/src/game.js';
  const input = 'game/src/menu_input.js';
  const toolbarReason = 'Scoped native hosted Practice toolbar';
  const check = (file, mutate) => {
    const candidate = new Map([shell, game, input].map(path => [path, baseline.get(path)?.replace(/\r\n/g, '\n')]));
    if (file) {
      const original = candidate.get(file);
      const changed = mutate(original);
      assert.notEqual(changed, original, 'mutation must change the reviewed source');
      candidate.set(file, changed);
    }
    const {legacy} = sourceInventory(candidate);
    return {approved: legacy.filter(entry => entry.reason === toolbarReason),
      failures: auditSources(new Map([[shell, candidate.get(shell)]]), legacy.filter(entry => entry.file === shell))};
  };
  const positive = check();
  assert.deepEqual(positive.approved.map(entry => [entry.fingerprint, entry.count]), [
    ['a92672f35698733de015', 1], ['a862dbf33b6bcc31e018', 1], ['759f310a17cb5a695c03', 1],
  ]);
  assert.deepEqual(positive.failures, []);

  const changes = [
    [shell, 'id="practice-reset" data-document-navigation', 'id="practice-reset" data-a="practiceretry"'],
    [shell, 'id="practice-activities" data-document-navigation', 'id="practice-activities"'],
    [shell, 'id="practice-exit" data-document-navigation', 'id="practice-exit" data-a="close"'],
    [game, 'practiceControl: button => currentPracticeToolbarControl(button)', 'practiceControl: button => button'],
    [game, '()=>location.reload()', '()=>ACT.practiceretry()'],
    [game, "()=>location.replace(PracticeBoot.url('menu'))", 'exitHostedPractice'],
    [game, 'location.replace(PracticeBoot.url());\n    return menuOk();', 'location.reload();\n    return menuOk();'],
    [game, '!PracticeBoot.active||!practiceRoute||PracticeBoot.departed()', 'false'],
    [game, '!practiceToolbarActions.has(button)||!button.isConnected||!practiceToolbar.contains(button)', 'false'],
    [game, "button.closest('[hidden], [inert], :disabled')||button.getAttribute('aria-disabled')==='true'", 'false'],
    [game, '!event.defaultPrevented&&currentPracticeToolbarControl(event.currentTarget)',
      'currentPracticeToolbarControl(event.target)'],
    [input, 'button#practice-exit, button#practice-activities, button#practice-reset', '#practice-bar button'],
    [input, /button !== practiceControl\(button\)|practiceControl\(button\) !== button/, 'false'],
    [input, '!dialog && !hidden && !area ? practiceSurface(target)', 'true ? practiceSurface(target)'],
    [input, 'start?.practiceButton === end?.practiceButton', 'true'],
    [input, 'ctx?.practiceButton === button', 'true'],
  ];
  for (const [file, from, to] of changes) {
    const {approved, failures} = check(file, value => value.replace(from, to));
    assert.deepEqual(approved, [], String(from));
    assert.ok(failures.some(failure => /raw-button.*practice-/.test(failure)), String(from));
  }

  for (const control of ['<div id=practice-reset></div>', "<span id = 'practice-exit'></span>"]) {
    const duplicate = check(shell, value => value + '\n' + control);
    assert.deepEqual(duplicate.approved, []);
    assert.ok(duplicate.failures.some(failure => /raw-button.*practice-/.test(failure)));
  }
  const extraBinding = check(game, value => value + "\n$('#practice-activities').onclick = other;");
  assert.deepEqual(extraBinding.approved, []);
  const extraButton = check(shell, value => value + '\n<button>Extra</button>');
  assert.equal(extraButton.approved.length, 3);
  assert.match(extraButton.failures[0], /raw-button.*Extra/);
});

test('live Story buttons dispatch only their four local commands', () => {
  const source = baseline.get('game/src/game.js');
  const start = source.indexOf('\n  function storyDraw() {');
  const end = source.indexOf('\n  function storyNext() {', start);
  assert.ok(start >= 0 && end > start);
  const makeButton = (action, index) => ({
    dataset: {a: action, i: String(index)},
    isConnected: true,
    closest: () => null,
    addEventListener(type, handle) {
      assert.equal(type, 'click');
      this.click = handle;
    },
  });
  let buttons = [];
  const scene = {
    style: {}, open: true,
    set innerHTML(markup) {
      buttons.forEach(button => { button.isConnected = false; });
      buttons = [...markup.matchAll(/<button[^>]*data-a="([^"]+)"(?: data-i="([0-9]+)")?/g)]
        .map(([, action, index]) => makeButton(action, index));
    },
    querySelectorAll: selector => {
      assert.ok(['button', 'button[data-a]'].includes(selector));
      return buttons;
    },
    contains: target => buttons.includes(target),
    querySelector: selector => ['.tt-box', '.conversation-replies'].includes(selector) ? scene : null,
  };
  const calls = [];
  const actor = {};
  const story = {i: 0, cards: [{t: 'Story'}], actor, world: 1, sessionId: 'story-session'};
  const context = vm.createContext({
    storyScene: scene, STY: story, ART: false, S: actor, A: {world: 1},
    menuScope: () => ({sessionId: 'story-session'}), staleDevice: () => false, PracticeBoot: {active: false},
    esc: text => text, ghost: () => false, speakerPortrait: () => '',
    conversationMarkup: (_speaker, model) => model.body + model.footer,
    storyNext: () => calls.push('continue'), storyReply: option => calls.push(option),
    ilvaChoose: answer => calls.push(answer),
    ACT: new Proxy({}, {get() { assert.fail('Story read from the generic action table'); }}),
  });
  vm.runInContext(source.slice(start, end) + '\nstoryDraw();', context);
  const click = (target, props = {}) => {
    let stopped = false;
    target.click({defaultPrevented: false, stopPropagation: () => { stopped = true; }, ...props});
    assert.equal(stopped, true);
  };
  assert.equal(buttons.length, 1);
  const [continueButton] = buttons;
  click(continueButton);
  story.cards[0] = {t: 'Story', who: 'Ilva', opts: [
    {a: 'ilvaoptiona', t: 'Home'}, {a: 'ilvaoptionb', t: 'Stay'},
    {t: 'Ask a question'}, {a: 'buy', t: 'Unknown command'},
  ]};
  vm.runInContext('storyDraw()', context);
  const [home, stay, reply, unrelated] = buttons;
  for (const target of [continueButton, reply, home, stay, unrelated]) click(target);
  assert.deepEqual(calls, ['continue', 2, 'home', 'stay']);
  calls.length = 0;
  const blocked = [
    [scene, 'open', false], [context, 'storyScene', {}], [context, 'STY', {...story}],
    [story, 'i', 1], [context, 'S', {}], [context.A, 'world', 2],
    [context, 'menuScope', () => ({sessionId: 'different'})], [context, 'staleDevice', () => true],
    [context.PracticeBoot, 'active', true], [reply, 'isConnected', false],
    [scene, 'contains', () => false], [reply, 'closest', () => ({hidden: true})],
    [context, 'ghost', () => true],
  ];
  for (const [object, key, value] of blocked) {
    const prior = object[key];
    object[key] = value;
    click(reply);
    assert.deepEqual(calls, [], key);
    object[key] = prior;
  }
  click(reply, {defaultPrevented: true});
  assert.deepEqual(calls, []);
});

test('Story source bridge rejects a wider command set, missing guard or altered modal scope', () => {
  const file = 'game/src/game.js';
  const source = baseline.get(file);
  const hasStoryMarker = sourceInventory(baseline).bridges.some(row => row.fingerprint === '4061a89f57dfca372eab');
  const substitutions = [
    ["case 'ilvaoptionb': return ilvaChoose('stay');", "default: return ACT[action]?.(button.dataset);"],
    ['!scene.open || storyScene !== scene ||', '!scene.open ||'],
    ['sessionId:menuScope().sessionId', 'sessionId:null'],
    ["const buttonClass = c.who ? 'btn solid' : 'tt-btn';",
      "const buttonClass = c.who ? 'btn solid' : 'tt-btn'; const unregistered = '<button>Extra</button>';"]
  ];
  for (const [from, to] of substitutions) {
    const mutated = source.replace(from, to);
    assert.notEqual(mutated, source);
    const tree = new Map([[file, mutated]]);
    const inventory = sourceInventory(tree);
    const findings = auditSources(tree,
      inventory.legacy.filter(row => row.file === file),
      inventory.bridges.filter(row => row.file === file));
    if (hasStoryMarker) assert.ok(findings.some(line => line.includes('legacy-control — const action = button.dataset.a')), from);
    if (to.includes('ACT[')) assert.ok(findings.some(line => line.includes('legacy-dispatch')), from);
    if (to.includes('<button>')) assert.ok(findings.some(line => line.includes('raw-button')), from);
  }
});
