
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

// Deliberately lexical. Catch reviewed spellings without executing game code.
// Root references are tracked even when read-only so aliases cannot be
// introduced silently. A moved line keeps its fingerprint within the file.
const roots = 'sheet(?:-body)?|view|say|title|fight|enc|coach|odq|stage';
const rootReference = new RegExp('(?:["\x27\x60]#(?:' + roots +
  ')(?![\\w-])|getElementById\\(\\s*["\x27](?:' + roots + ')["\x27])');
const cssRoot = new RegExp('#(?:' + roots + ')(?![\\w-])|\\.(?:sheet-x|view-close|menu-back|menu-frame-header)\\b|\\[data-menu-[\\w-]+');
const rules = {
  'legacy-dispatch': /\b(?:sheet|closeSheet)\s*\(|\b(?:ACT|SH)\s*(?:[.[]|=\s*\{)|\bMenuFrame\s*\./,
  'shell-reference': rootReference,
  'shell-selector': cssRoot,
  'legacy-control': /\bdata-a\s*=|\.(?:sheet-x|view-close|menu-back|menu-frame-header)\b|\bdataset\.a\b/,
  'delegated-input': /(?:\bdocument|\bwindow)\s*\.\s*addEventListener\s*\(\s*['"](?:click|pointerdown|pointerup|touchstart|keydown)['"]/,
  'shell-write': /\b(?:sheetBody|bagView|menuRoot)\s*\.\s*(?:innerHTML|outerHTML|insertAdjacentHTML|replaceChildren|append(?:Child)?)\b/,
  'raw-menu-markup': /<[\w-]+\b[^>]*\bdata-menu-(?:page|family|section|row|action|target|group)\s*=/i,
  'raw-button': /<button\b/i,
  'inline-control-size': /<(?:button|a|input)\b[^>]*\bstyle\s*=\s*['"][^'">]*\b(?:min-|max-)?(?:width|height|padding)\s*:/i,
};

// Supplement intentionally omitted sparse files from the current index. A
// missing ordinary file is never restored silently. No historical ref is read.
function addSparseSources(root, sources) {
  const git = (args, options) => execFileSync('git', args, {
    cwd: root, maxBuffer: 32 * 1024 * 1024, ...options,
  });
  const omitted = git(['ls-files', '-t', '-z', '--', 'game/src'], {encoding: 'utf8'})
    .split('\0').filter(row => /^S .+\.(?:[cm]?js|html|css)$/.test(row))
    .map(row => row.slice(2)).filter(file => !sources.has(file));
  if (!omitted.length) return;
  const blobs = git(['cat-file', '--batch'], {input: omitted.map(file => ':' + file + '\n').join('')});
  let offset = 0;
  for (const file of omitted) {
    const end = blobs.indexOf(10, offset);
    const [, kind, length] = blobs.toString('ascii', offset, end).split(' ');
    if (end < 0 || kind !== 'blob' || !/^\d+$/.test(length)) throw Error('Missing index source: ' + file);
    const start = end + 1;
    offset = start + Number(length) + 1;
    if (blobs[offset - 1] !== 10) throw Error('Truncated index source: ' + file);
    sources.set(file, blobs.toString('utf8', start, offset - 1));
  }
}

function readSource(root, {includeSparse = false} = {}) {
  const sources = new Map();
  function read(dir) {
    for (const entry of fs.readdirSync(path.join(root, dir), {withFileTypes: true})) {
      const file = dir + '/' + entry.name;
      if (entry.isDirectory()) read(file);
      else if (entry.isFile() && /\.(?:[cm]?js|html|css)$/.test(file)) {
        sources.set(file, fs.readFileSync(path.join(root, file), 'utf8'));
      }
    }
  }
  read('game/src');
  if (includeSparse) addSparseSources(root, sources);
  if (!sources.has('game/src/game.js') || !sources.has('game/src/shell.html')) {
    throw Error('Menu audit requires the game source and shell.');
  }
  return sources;
}

// Only the shared renderer can use these established layout hooks.
// Strip each approved attribute before testing the rest of the line so
// a legacy shell selector on the same rule still triggers the audit.
function shellSelectorText(file, text) {
  if (file !== 'game/src/menu_components.css') return text;
  return text
    .replace(/(\.menu-ui-page)\[data-menu-density=(["'])compact\2\]/g, '$1')
    .replace(/(\.menu-ui-sections)\[data-menu-overflow=(["'])(?:always|narrow)\2\]:not\(\[data-menu-measured\]\)/g, '$1')
    .replace(/(\.menu-ui-(?:actions|sections))\[data-menu-overflow=(["'])(?:always|narrow)\2\]/g, '$1')
    .replace(/(\.menu-ui-sections)\[data-menu-measured=(["'])picker\2\]/g, '$1')
    .replace(/(\.menu-ui-actions)\[data-menu-action-layout=(["'])list\2\]/g, '$1')
    .replace(/(\.menu-ui-rows)\[data-menu-list-kind=(["'])(?:trade|progress|catalogue)\2\]/g, '$1')
    .replace(/(\.menu-ui-row)\[data-menu-row-selected=(["'])true\2\]/g, '$1')
    .replace(/(\.menu-ui-chrome)\[data-menu-action=(["'])close\2\]/g, '$1')
    .replace(/(\.menu-ui-coin)\[data-menu-coin=(["'])[1-5]\2\]/g, '$1');
}

function scanSources(sources) {
  const findings = [];
  for (const [file, source] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    const lines = source.split(/\r?\n/);
    lines.forEach((line, index) => {
      const text = line.trim();
      if (!text || /^(?:\/\/|\/\*|\*|<!--)/.test(text)) return;
      const css = file.endsWith('.css');
      const matches = Object.entries(rules).filter(([rule, pattern]) => css
        ? rule === 'shell-selector' && pattern.test(shellSelectorText(file, text))
        : rule !== 'shell-selector' && pattern.test(text));
      if (!matches.length) return;
      // The tracked-task HUD launcher still routes to Journal. Only its old
      // spoken destination varies across the reviewed rollout snapshots.
      const fingerprintText = file === 'game/src/shell.html'
        ? text.replace('id="tracked-task" type="button" data-a="trackedtask" aria-description="Opens Ledger Tasks"',
          'id="tracked-task" type="button" data-a="trackedtask" aria-description="Opens Journal"')
        : text;
      const fingerprint = createHash('sha256').update(fingerprintText).digest('hex').slice(0, 20);
      findings.push({
        file, line: index + 1, fingerprint,
        context: [lines[index - 1]?.trim(), lines[index + 1]?.trim()].join('\n'),
        rules: matches.map(([rule]) => rule),
        excerpt: text.slice(0, 108),
      });
    });
  }
  return findings;
}

function auditSources(sources, exceptions, bridgeMarkers = []) {
  const failures = [];
  const remaining = new Map();
  function register(entries, kind) {
    for (const entry of entries) {
      const key = entry.file + ':' + entry.fingerprint + (kind === 'bridge marker' && entry.context ? ':' + entry.context : '');
      if (!entry.owner || !entry.retireBy || !entry.reason ||
          !Number.isSafeInteger(entry.count) || entry.count < 1) {
        failures.push('Incomplete ' + kind + ': ' + key);
      }
      if (remaining.has(key)) failures.push('Duplicate ' + kind + ': ' + key);
      remaining.set(key, {count: entry.count, kind});
    }
  }
  register(exceptions, 'exemption');
  register(bridgeMarkers, 'bridge marker');
  for (const finding of scanSources(sources)) {
    const key = finding.file + ':' + finding.fingerprint;
    const record = remaining.get(key + ':' + finding.context) ?? remaining.get(key);
    const rawMarkup = finding.rules.some(rule =>
      rule === 'raw-button' || rule === 'raw-menu-markup' || rule === 'inline-control-size');
    if (record?.count && (record.kind !== 'bridge marker' || !rawMarkup)) record.count--;
    else failures.push(finding.file + ':' + finding.line + ' ' +
      finding.rules.join(', ') + ' — ' + finding.excerpt);
  }
  for (const [key, {count, kind}] of remaining) {
    if (count > 0) failures.push('Stale ' + kind + ' (' + count + '): ' + key);
  }
  return failures;
}

// Collect reachable provider controls. The browser adapter normalizes the
// active section picker or tabs to section action/target pairs and audits
// shell chrome separately.
function auditControls(page, view, controls) {
  const failures = [];
  const declarations = new Set(page.actions.map(action => action.id));
  const key = ({id, targetId}) => JSON.stringify([id, targetId ?? null]);
  const expected = new Map();
  function expectControl(action) {
    const pair = key(action);
    if (!declarations.has(action.id)) failures.push('Undeclared view binding: ' + pair);
    if (expected.has(pair)) failures.push('Duplicate view binding: ' + pair);
    expected.set(pair, action);
  }
  for (const section of page.sections) expectControl({id: section.actionId, targetId: section.id});
  for (const action of [...(view.actions ?? []), ...(view.dock?.actions ?? [])]) expectControl(action);
  // The inventory renderer owns one illustrated button per populated well.
  const wells = new Set();
  for (const group of view.inventory?.groups ?? []) {
    for (const id of group.rowIds ?? []) {
      if (wells.has(id)) failures.push('Duplicate inventory well: ' + id);
      wells.add(id);
    }
  }
  for (const row of view.rows ?? []) {
    if (wells.delete(row.id)) {
      expectControl({id: row.detailsActionId ?? row.actionId, targetId: row.id, enabled: row.enabled});
    } else {
      expectControl({id: row.actionId, targetId: row.id, enabled: row.enabled});
      if (row.detailsActionId) expectControl({id: row.detailsActionId, targetId: row.id});
    }
  }
  for (const id of wells) failures.push('Missing inventory row: ' + id);
  const counts = new Map();
  for (const control of controls) {
    const pair = key(control);
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
    const action = expected.get(pair);
    if (!action || !declarations.has(control.id)) failures.push('Unexpected control: ' + pair);
    else if ((action.enabled === false) !== (control.disabled === true)) {
      failures.push('Wrong availability: ' + pair);
    }
    if (!control.name?.trim()) failures.push('Unnamed control: ' + pair);
  }
  for (const pair of expected.keys()) {
    const count = counts.get(pair) ?? 0;
    if (count !== 1) failures.push('Expected one rendered control for ' + pair + ', found ' + count);
  }
  return failures;
}

// The adapter observes semantic roles from the rendered page. This leaves
// palette and geometry checks to a browser running the shared stylesheet.
function auditPresentation(view, rendered) {
  const failures = [];
  const listKinds = ['trade', 'inventory', 'progress', 'catalogue'];
  const actionLayouts = ['list', 'choices'];
  for (const [field, allowed] of [['listKind', listKinds], ['actionLayout', actionLayouts]]) {
    if (view[field] === undefined) continue;
    if (!allowed.includes(view[field])) failures.push('Unsupported ' + field + ': ' + view[field]);
    else if (rendered[field] !== view[field]) failures.push('Wrong rendered ' + field + ': ' + rendered[field]);
  }

  const rows = view.rows ?? [];
  const expected = new Map(rows.map(row => [row.id, row]));
  const seen = new Set();
  for (const observed of rendered.rows ?? []) {
    const {id, label, inspection} = observed;
    const row = expected.get(id);
    if (!row || seen.has(id)) {
      failures.push('Unexpected rendered row: ' + id);
      continue;
    }
    seen.add(id);
    if (label !== row.label) failures.push('Changed visible row name: ' + id);
    if (row.selected !== undefined && row.selected !== observed.selected) {
      failures.push('Wrong selection state: ' + id);
    }
    if (!row.detailsActionId && inspection) failures.push('Unexpected inspection: ' + id);
    if (row.detailsActionId && (!inspection || inspection.actionId !== row.detailsActionId ||
        inspection.targetId !== id || !inspection.name?.includes(row.label) ||
        !inspection.illustrated || inspection.visibleLabel?.trim())) {
      failures.push('Expected illustrated, individually named inspection: ' + id);
    }
  }
  for (const id of expected.keys()) if (!seen.has(id)) failures.push('Missing rendered row: ' + id);
  const groups = [...new Set(rows.map(row => row.group).filter(Boolean))];
  const headings = rendered.headings ?? [];
  if (groups.length !== headings.length ||
      groups.some((group, index) => headings[index].label !== group || !headings[index].heading)) {
    failures.push('Row groups require ordered semantic headings');
  }
  return failures;
}

module.exports = {readSource, scanSources, auditSources, auditControls, auditPresentation};
