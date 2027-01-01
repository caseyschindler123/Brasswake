'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname,'../../src');
const workbench = 'menu_sql_workbench.js';
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const independent = source =>
  /<textarea\b|\b(?:createElement|node|el|element)\s*\(\s*['"`]textarea['"`]|\.contentEditable\s*=\s*['"]?true/i.test(source);

test('SQL entry points share the workbench, including story, combat, practice and work', () => {
  const scripts = JSON.parse(read('bundle.json')).scripts;
  assert.equal(scripts.filter(file=>file===workbench).length,1);
  const editors = scripts.filter(file=>independent(read(file)));
  assert.deepEqual(editors,[workbench],'Review new text entry surfaces. SQL belongs in MenuSqlWorkbench.');
  const adapters = ['menu_activity_games.js','menu_activity_combat.js','pilgrimage_play.js','game.js'];
  for (const file of adapters) {
    const source = read(file);
    if(file==='pilgrimage_play.js')assert.match(source,/Battle\.queryWorkspace\('pilgrimage:'/);
    else assert.match(source,/\b(?:MenuSqlWorkbench|Workbench)\.create\(/,file);
    if(file==='game.js')assert.match(source,/lesson\?MenuActivityCombat\.queryWorkspace:MenuSqlWorkbench\.create/);
    assert.doesNotMatch(source,/\bapplyEdit\s*[:(]/,'Activities cannot replace the SQL insertion rules in '+file);
  }
  assert.doesNotMatch(read(workbench),/session\.applyEdit|Game keyboard|combat-query-keys\b/);
});

test('a second editor is detected without flagging selectors', () => {
  assert.ok(independent("const area=document.createElement('textarea')"));
  assert.ok(independent("slot.innerHTML='<textarea class=query></textarea>'"));
  assert.ok(independent("const input=node('textarea', 'custom-sql')"));
  assert.ok(!independent("slot.querySelector('textarea').value"));
  assert.ok(!independent("input.closest('[contenteditable=true]')"));
});
