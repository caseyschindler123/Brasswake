'use strict';

const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// These historical audit receipts are produced by game/test/path-playthroughs.js.
// Regenerate with: node earned-characters.cjs /path/warrior-report.json /path/mage-report.json
function fromReport(file) {
  const bytes = fs.readFileSync(file);
  const report = JSON.parse(bytes);
  const s = report.final;
  assert.equal(report.mode, 'compressed economy journey');
  assert.equal(report.route, 'ordinary');
  assert.equal(report.errors.length, 0);
  assert.ok(!report.failure);
  assert.ok(['warrior', 'mage'].includes(s.path));
  const discipline = s.path === 'mage' ? 'magery' : 'swords';
  assert.equal(s.equipment.weapon.w, discipline);
  assert.equal(s.sk[discipline], 70);
  assert.equal(s.marks, 3);
  const eq = {}, inv = [];
  for (const [slot, item] of Object.entries(s.equipment)) {
    assert.equal(item.slot, slot);
    eq[slot] = item.id;
    inv.push(item);
  }
  const character = {
    path: s.path, sk: s.sk, attr: s.attr, hp: s.hp, mana: s.mana, stamina: s.stamina,
    bandages: s.bandages, tonics: s.tonics, gold: s.gold, bank: { gold: s.bank },
    pages: Object.fromEntries(s.pages.map(id => [id, 1])), stats: s.stats, inv, eq,
    skillModes: s.modes, skillTargets: s.targets, attrModes: s.statModes, attrTargets: s.statTargets,
    uid: 'fixture-' + s.path, prepared: 0, streak: 0, combatFractions: {},
    techniques: { v: 1, legacyMigrated: true, learned: {}, equipped: [null, null, null, null], dojo: {}, supply: 'bandage' },
  };
  return {
    label: 'Earned Circle III ' + s.path, discipline, character,
    source: { revision: report.metadata.commit, htmlSha256: report.metadata.htmlSha256,
      driverSha256: report.metadata.auditDriverSha256, reportSha256: crypto.createHash('sha256').update(bytes).digest('hex'),
      report: require('node:path').basename(file), seed: report.seed, route: report.route, recovery: report.recovery,
      marks: s.marks, shortcuts: report.shortcuts,
      reconstructed: 'Equipped inventory and page map reconstructed from the audit snapshot. Unequipped inventory, skill fractions, prepared scrolls, streak, power scrolls, gifts, temporary buffs and technique knowledge/slots were unrecorded. Use basic actions, empty slots and unboosted practice. The saved ending HP, mana, stamina and supplies are retained.' },
  };
}

function earnedCharacters() {
  return structuredClone(require('./earned-characters.json'));
}

if (require.main === module) {
  const fixtures = process.argv.slice(2).map(fromReport);
  assert.deepEqual(fixtures.map(f => f.character.path).sort(), ['mage', 'warrior']);
  process.stdout.write(JSON.stringify(fixtures, null, 2) + '\n');
}
module.exports = { earnedCharacters };
