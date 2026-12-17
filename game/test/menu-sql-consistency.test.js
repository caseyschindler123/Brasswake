'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');
const {auditEditors, readSources, galleryEditors, registered} = require('./menu-sql-inventory');

const sources = readSources(path.join(__dirname, '..', 'src'));

test('all production SQL routes use the shared editor', () => {
  assert.deepEqual(auditEditors(sources).findings, []);
});

test('a new editor in a feature or session file fails the inventory', () => {
  for (const file of ['new_feature.js', 'menu_session_views.js', 'menu_activity_games.js']) {
    const mutated = {...sources, [file]: (sources[file] ?? '') + '\nconst extra = document.createElement("textarea");'};
    assert.ok(auditEditors(mutated).findings.some(issue => issue.startsWith(file + ':')));
  }
});

test('an alternate contenteditable editor fails the inventory', () => {
  for (const code of ['<div contenteditable="true"></div>', 'editor.contentEditable = true;',
    'editor.setAttribute("contenteditable", "true");']) {
    const report = auditEditors({...sources, 'alternate-editor.js': code});
    assert.ok(report.findings.some(issue => issue.startsWith('alternate-editor.js:')));
  }
});

test('a shared workbench may construct just one native editor', () => {
  const report = auditEditors({...sources, 'menu_sql_workbench.js':
    'node("textarea"); document.createElement("textarea"); editor.contentEditable = true;'});
  assert.ok(report.findings.includes('menu_sql_workbench.js: expected exactly one shared textarea, found 2'));
  assert.ok(report.findings.some(issue => issue.includes('unreviewed editable control')));
});

test('a shared shortcut cannot bypass the registered action or hardcode a combat action', () => {
  for (const source of [
    'ACT.run(); button.dataset.menuAction === session.submitAction;',
    'button.dataset.menuAction === "combat.submit";',
  ]) {
    const report = auditEditors({...sources, 'menu_sql_workbench.js': 'node("textarea"); ' + source});
    assert.ok(report.findings.includes(
      'menu_sql_workbench.js: keyboard submission must resolve the activity-owned registered button'));
  }
});

test('a new caller cannot reuse the legacy template or compatibility adapter', () => {
  for (const call of ['kbHTML(task, 1, "Run")', 'MenuActivityGames.sqlPracticeWorkspace(id, session)']) {
    const game = sources['game.js'] + '\n  function newPrompt() { return ' + call + '; }';
    assert.ok(auditEditors({...sources, 'game.js': game}).findings.some(issue => issue.includes('newPrompt')));
  }
});

test('a closed nested callback preserves its owning workspace and cannot acquire its own editor', () => {
  const snippet = [
    '  function dojoPracticeWorkspace(id) {',
    '    function opponent() {',
    '      return null;',
    '    }',
    '    return MenuActivityGames.sqlPracticeWorkspace(id, session);',
    '  }',
  ].join('\n');
  const findings = code => auditEditors({'game.js': code}).findings.filter(issue =>
    /unexpected SQL activity adapter|dojoPracticeWorkspace: missing reviewed SQL editor call/.test(issue));
  assert.deepEqual(findings(snippet), []);
  const mutated = snippet.replace('return null;', 'return MenuActivityGames.sqlPracticeWorkspace(id, session);');
  assert.match(findings(mutated).join('\n'), /unexpected SQL activity adapter call in opponent/);
});

test('a registration redirected away from the reviewed editor mount fails', () => {
  const game = sources['game.js'].replace(
    /(['"]fishing\.landing['"]\s*:\s*)hookedFishingWorkspace\b/, '$1unreviewedWorkspace');
  assert.notEqual(game, sources['game.js']);
  assert.ok(auditEditors({...sources, 'game.js': game}).findings.some(issue =>
    issue.startsWith('fishing.landing: missing reviewed workspace mount')));
});

test('a new native question kind and a silently removed mastery path fail the inventory', () => {
  const game = sources['game.js'].replace("title:'Fishing mastery'", "title:'Unknown practice'") +
    '\n  openQ({kind:"unreviewed", title:"Another SQL prompt"});';
  const {findings} = auditEditors({...sources, 'game.js': game});
  assert.ok(findings.includes('openQ: untracked question unreviewed'));
  assert.ok(findings.some(issue => issue.startsWith('fishing mastery:')));
});

test('the default audit rejects a restored native textarea', () => {
  const game = sources['game.js'] + '\n  const fixture = \'<textarea id="sql" rows="1"></textarea>\';';
  const report = auditEditors({...sources, 'game.js': game});
  assert.ok(report.findings.some(issue => issue.startsWith('game.js:') && issue.includes('unreviewed editable control')));
});

test('every native projection must connect to the shared mount', () => {
  const mutations = [
    ['kbHTML', 'legacy-sql-workbench'],
    ['drawQ', 'kbDraw()'],
    ['drawGuidedTechnique', 'kbDraw()'],
    ['drawCargoEditor', 'drawNativeWorkbench('],
    ['drawLessonSpar', 'class="spar-watch" inert'],
    ['vLedger', 'sandbox: true'],
    ['renderLedgerWorkspace', 'mountSandboxWorkspace(view)'],
    ['mountSandboxWorkspace', 'drawNativeWorkbench('],
    ['kbDraw', 'drawNativeWorkbench(slot)'],
    ['drawNativeWorkbench', 'workbench.mount(slot)'],
    ['drawNativeWorkbench', 'readOnly: Boolean(spar || cargo)'],
  ];
  for (const [name, witness] of mutations) {
    const definition = new RegExp('^  function ' + name + '\\([^\\n]*\\{\\r?\\n[\\s\\S]*?^  }', 'm');
    const game = sources['game.js'].replace(definition, body => body.replace(witness, 'brokenConnection'));
    assert.notEqual(game, sources['game.js'], name + ': mutation witness');
    assert.ok(auditEditors({...sources, 'game.js': game}).findings.some(issue =>
      issue.startsWith(name + ': missing shared SQL path')), name);
  }
});

test('registered adapters cannot drop their shared factory or add another direct create call', () => {
  for (const file of ['menu_activity_combat.js', 'menu_activity_games.js']) {
    const code = sources[file].replace('return Workbench.create(', 'return alternate.create(');
    assert.notEqual(code, sources[file], file);
    assert.ok(auditEditors({...sources, [file]: code}).findings.some(issue =>
      issue.startsWith(file + ':') && issue.endsWith('must delegate to the shared workbench')));
  }
  const game = sources['game.js'] + '\n  function newPrompt() { return MenuSqlWorkbench.create(id, options); }';
  assert.ok(auditEditors({...sources, 'game.js': game}).findings.includes(
    'game.js: expected only the fishing and native shared editor factories'));
});

test('only explicitly reviewed editable gallery cases run shared-editor assertions', () => {
  const routes = new Set(registered.map(([route]) => route));
  assert.deepEqual([...new Set(galleryEditors.values())].filter(route => !routes.has(route)), []);
  assert.equal(galleryEditors.get('M093'), 'combat');
  assert.equal(galleryEditors.get('M145'), 'fishing.landing');
  assert.equal(galleryEditors.has('M144'), false, 'Cast waiting state has no SQL editor');
});
