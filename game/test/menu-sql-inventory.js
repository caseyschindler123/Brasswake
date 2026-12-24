'use strict';

const fs = require('node:fs');
const path = require('node:path');

const registered = [
  ['combat', 'registeredFightWorkspace', ['prompt']],
  ['fishing.landing', 'hookedFishingWorkspace', ['hooked']],
  ['fishing.practice.query', 'fishingPracticeWorkspace', ['practice']],
  ['profession.curriculum.query', 'curriculumQuestionWorkspace', ['turn']],
  ['dungeon.record', 'dungeonRecordWorkspace', ['prompt']],
  ['dojo.practice', 'dojoPracticeWorkspace', ['prompt']],
  ['games.poker', 'registeredPokerWorkspace', ['reading']],
  ['games.wheel.analysis', 'wheelPracticeWorkspace', ['study', 'bet']],
  ['games.blackjack.count', 'countingWorkspace', ['study']],
];

const native = [
  ['drawQ', ['intro', 'firstpractice', 'learning', 'contract', 'rounds', 'rumor', 'circle-lesson',
    'town-quest', 'curriculum', 'craft', 'skillwork', 'farm']],
  ['drawGuidedTechnique', ['learning.guided']],
  ['drawCargoEditor', ['cargo']],
  ['vLedger', ['ledger.progress.sandbox']],
  ['drawLessonSpar', ['sparring.inert-demo']],
];

function readSources(directory) {
  const sources = {};
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      for (const [name, code] of Object.entries(readSources(absolute))) {
        sources[entry.name + '/' + name] = code;
      }
    } else if (/\.(?:js|html)$/.test(entry.name)) {
      sources[entry.name] = fs.readFileSync(absolute, 'utf8');
    }
  }
  return sources;
}

function auditEditors(sources) {
  const findings = [];
  const game = sources['game.js'] ?? '';
  const shared = 'menu_sql_workbench.js';
  const permitted = new Map([
    ['menu_session_forms.js', [/node\(\['textarea', 'select'\]\.includes\(type\) \? type : 'input'/]],
    ['menu_session_views.js', [/type: 'textarea', readonly: true/, /type: 'textarea', readonly: true/,
      /form\(\[text\('code', 'Save code', '', \{ type: 'textarea' \}\)\]/]],
  ]);
  const constructor = /<textarea\b|\b(?:createElement|node)\s*\(\s*['"]textarea['"]|\bnode\(\[['"]textarea['"]|\btype:\s*['"]textarea['"]|<[^<>\n]+\bcontenteditable(?:\s|=|>)|\.(?:contentEditable|editContext)\s*=|\.setAttribute\(\s*['"]contenteditable['"]/gi;
  let sharedEditors = 0;
  for (const [file, code] of Object.entries(sources)) {
    const remaining = [...(permitted.get(file) ?? [])];
    for (const match of code.matchAll(constructor)) {
      const start = code.lastIndexOf('\n', match.index - 1) + 1;
      const end = code.indexOf('\n', match.index);
      const line = code.slice(start, end < 0 ? undefined : end);
      const row = code.slice(0, start).split('\n').length;
      const allowed = remaining.findIndex(pattern => pattern.test(line));
      if (file === shared && /(?:<textarea\b|\b(?:createElement|node)\s*\(\s*['"]textarea['"])/.test(match[0])) {
        sharedEditors++;
      } else if (allowed === -1) {
        findings.push(file + ':' + row + ' unreviewed editable control');
      } else {
        remaining.splice(allowed, 1);
      }
    }
  }
  if (sharedEditors !== 1) {
    findings.push(shared + ': expected exactly one shared textarea, found ' + sharedEditors);
  }

  const workbench = sources[shared];
  if (workbench && (/\bACT\s*(?:\.|\[)|\bdispatch(?:Input|Action)?\s*\(/.test(workbench) ||
      !/button\.dataset\.menuAction\s*===\s*session\.submitAction\b/.test(workbench))) {
    findings.push(shared + ': keyboard submission must resolve the activity-owned registered button');
  }

  for (const [route, mount] of registered) {
    const escaped = route.replaceAll('.', '\\.');
    const entry = new RegExp('(?:^|,)\\s*(?:[\\\'"]' + escaped + '[\\\'"]|' + escaped +
      ')\\s*:\\s*(?:\\w+\\s*=>\\s*)?' + mount + '\\b', 'm');
    if (!entry.test(game)) findings.push(route + ': missing reviewed workspace mount ' + mount);
  }

  // Only the named providers may call the old activity adapters. Each can have one editor.
  const providers = new Set(registered.map(([, mount]) => mount));
  const mounts = new Set(native.map(([mount]) => mount));
  const scopes = [];
  for (const [index, line] of game.split('\n').entries()) {
    const declaration = /^( +)(?:function\s+(\w+)\(|const\s+(\w+)\s*=\s*(?:\([^)]*\)|\w+)\s*=>\s*\{)/.exec(line);
    const indent = declaration?.[1].length ?? /^( *)}/.exec(line)?.[1].length;
    if (indent !== undefined) {
      while (scopes.length && scopes.at(-1).indent >= indent) scopes.pop();
    }
    if (declaration) scopes.push({indent, host: declaration[2] ?? declaration[3]});
    const host = scopes.at(-1)?.host;
    const activity = [...line.matchAll(/\b(?:MenuActivityGames\.sqlPracticeWorkspace|MenuActivityCombat\.queryWorkspace|fishingSqlWorkbench)\s*\(/g)];
    for (const call of activity) {
      if (call[0].startsWith('fishingSqlWorkbench') && /^\s*function\s/.test(line)) continue;
      if (!providers.delete(host)) findings.push('game.js:' + (index + 1) + ' unexpected SQL activity adapter call in ' + host);
    }
    const nativeCalls = line.match(/\bkbHTML\s*\(/g) ?? [];
    for (let call = 0; call < nativeCalls.length; call++) {
      if (/\bfunction kbHTML\s*\(/.test(line)) continue;
      if (!mounts.delete(host)) findings.push('game.js:' + (index + 1) + ' unexpected native SQL mount in ' + host);
    }
  }

  for (const mount of providers) findings.push(mount + ': missing reviewed SQL editor call');

  for (const projection of mounts) findings.push(projection + ': missing reviewed SQL projection');

  // These are host projections. They supply the shared workbench with a slot,
  // live activity state, and existing controls for submit and scripted lessons.
  const functionBody = (source, name) => source.match(new RegExp('^  function ' + name + '\\([^\\n]*\\{\\r?\\n([\\s\\S]*?)^  }', 'm'))?.[1] ?? '';
  const requirePath = (name, ...steps) => {
    const code = functionBody(game, name);
    let cursor = 0;
    for (const step of steps) {
      const found = step.exec(code.slice(cursor));
      if (!found) {
        findings.push(name + ': missing shared SQL path ' + step.source);
        return;
      }
      cursor += found.index + found[0].length;
    }
  };
  requirePath('kbHTML', /legacy-sql-workbench/);
  requirePath('drawNativeWorkbench',
    /const workbench = MenuSqlWorkbench\.create\(\s*['"]native:/,
    /readOnly:\s*Boolean\(spar \|\| cargo\)/,
    /workbench\.mount\(slot\)/);
  requirePath('kbDraw', /querySelectorAll\(['"]\.legacy-sql-workbench['"]\)/,
    /drawNativeWorkbench\(slot\)/);
  for (const name of ['drawQ', 'drawGuidedTechnique']) {
    requirePath(name, /\bkbHTML\(/, /\bkbDraw\(\)/);
  }
  requirePath('drawCargoEditor', /\bkbHTML\(/,
    /drawNativeWorkbench\(el\.querySelector\(['"]\.legacy-sql-workbench['"]\)\)/);
  requirePath('drawLessonSpar', /class="spar-watch" inert/, /\bkbHTML\(/, /\bkbDraw\(\)/);
  requirePath('vLedger', /kind === 'sandbox'/, /\bkbHTML\(\{\s*sandbox:\s*true/);
  requirePath('renderLedgerWorkspace', /view\.innerHTML = vLedger\(kind\)/,
    /kind === 'sandbox'\) mountSandboxWorkspace\(view\)/);
  requirePath('mountSandboxWorkspace',
    /drawNativeWorkbench\(view\.querySelector\(['"]\.legacy-sql-workbench['"]\)\)/);
  requirePath('fishingSqlWorkbench', /return MenuSqlWorkbench\.create\(id,/);
  if ((game.match(/\bMenuSqlWorkbench\.create\s*\(/g) ?? []).length !== 2) {
    findings.push('game.js: expected only the fishing and native shared editor factories');
  }
  for (const [file, adapter] of [
    ['menu_activity_combat.js', 'queryWorkspace'],
    ['menu_activity_games.js', 'sqlPracticeWorkspace'],
    ['pilgrimage_play.js', 'studyWorkspace'],
  ]) {
    const factory = functionBody(sources[file] ?? '', adapter);
    if (!factory.includes("require('./menu_sql_workbench') : MenuSqlWorkbench") ||
        !factory.includes('return Workbench.create(')) {
      findings.push(file + ': ' + adapter + ' must delegate to the shared workbench');
    }
  }

  const knownQuestions = new Set(native.flatMap(([, states]) => states));
  for (const match of game.matchAll(/\bopenQ\s*\(\s*\{([^}]*?)\bkind\s*:\s*['"]([\w-]+)['"]/g)) {
    if (!knownQuestions.has(match[2])) findings.push('openQ: untracked question ' + match[2]);
  }
  if (!/title:\s*['"]Fishing mastery['"][^\n]*\n[^\n]*op:\s*['"]masterystudy['"]/.test(game)) {
    findings.push('fishing mastery: review the native mastery path and its inventory entry');
  }
  return {findings};
}

// Each case is a measured frame of a real playable matrix journey.
const galleryEditors = new Map([
  ['M086', 'dojo.practice'], ['M089', 'dojo.practice'],
  ['M093', 'combat'], ['M095', 'combat'], ['M097', 'combat'],
  ['M145', 'fishing.landing'], ['M191', 'games.wheel.analysis'],
  ['M192', 'games.wheel.analysis'], ['M194', 'games.blackjack.count'],
]);

module.exports = {auditEditors, readSources, registered, native, galleryEditors};
