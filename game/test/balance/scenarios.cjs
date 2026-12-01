'use strict';

const { WEAPONS } = require('../../src/battle_rules');
const Progression = require('../../src/progression');
const catalog = require('./catalog.cjs');

const roles = ['swords', 'archery', 'magery'];
const mistakeRates = [0, .25, .5, .75, 1];
const defaults = Object.freeze({
  opponent: 'b401', discipline: 'swords', skill: 40, kit: 'leather',
  start: 'normal', tactics: 'stand', heal: 'bandage', healThreshold: .5,
  bandages: 4, wrongRate: .5, mistake: 'wrong',
});

function* scenarios(group) {
  const spec = (values, n, target = 'challenge') => ({ ...defaults, ...values, group, n, target });
  if (group === 'matched') {
    for (const heal of ['bandage', 'none']) for (const discipline of roles) {
      for (const start of ['contact', 'normal']) yield spec({ discipline, start, heal }, 1000);
    }
  } else if (group === 'accuracy') {
    for (const discipline of roles) for (const wrongRate of mistakeRates) {
      yield spec({ discipline, wrongRate }, 1000);
    }
  } else if (group === 'roster') {
    for (const enemy of catalog.opponents()) {
      const entry = enemy.ceiling > 100 ? enemy.ceiling - 5 : Progression.combatEntries[enemy.circle];
      for (const discipline of Object.keys(WEAPONS)) for (const wrongRate of mistakeRates) {
        yield spec({ opponent: enemy.id, skill: Math.max(1, entry), discipline, wrongRate }, 12);
      }
    }
  } else if (group === 'equipment') {
    for (const discipline of Object.keys(WEAPONS)) for (const skill of [40, 70, 95]) {
      for (const kit of catalog.gearKits) for (const wrongRate of mistakeRates) {
        yield spec({ opponent: 'b803', discipline, skill, kit, wrongRate }, 128);
      }
    }
    for (const weapon of catalog.weapons()) yield spec({
      opponent: 'b401', discipline: weapon.w, skill: 95, variant: weapon.v, kit: 'plate',
    }, 64);
  } else if (group === 'techniques') {
    for (const technique of catalog.techniques()) for (const wrongRate of [0, .5]) {
      yield spec({ opponent: 'b803', discipline: technique.discipline,
        skill: Math.max(70, technique.requirement), technique: technique.id,
        heal: technique.effect === 'heal' ? 'spell' : 'bandage', wrongRate }, 48);
    }
  } else if (group === 'tactics') {
    for (const discipline of roles) for (const opponent of ['b104', 'b401', 'b803']) {
      for (const tactics of ['stand', 'dodge', 'kite']) for (const wrongRate of [0, .25, .5]) {
        yield spec({ discipline, opponent, tactics, skill: 70, wrongRate }, 128,
          wrongRate === 0 ? 'routine' : 'challenge');
      }
    }
    for (const mistake of ['wrong', 'partial', 'close', 'syntax', 'repairFailed', 'hint', 'shape', 'shown', 'streak']) {
      for (const discipline of roles) yield spec({ discipline, mistake }, 128);
    }
    for (const heal of ['none', 'bandage', 'draught', 'spell']) {
      yield spec({ discipline: 'magery', skill: 70, opponent: 'b803',
        technique: heal === 'spell' ? 'magery.healing' : undefined, heal }, 128);
    }
    for (const startTiles of [3.5, 3.99, 4, 4.49, 4.5]) {
      yield spec({ discipline: 'magery', startTiles, wrongRate: 1, heal: 'none' }, 12);
    }
  } else throw Error('Unknown scenario family ' + group);
}

function huntScenarios() {
  const skilled = roles.flatMap(discipline => ['b101', 'b401'].flatMap(opponent =>
    ['field', 'town'].map(service => ({
      ...defaults, discipline, opponent, skill: 70, wrongRate: .1,
      tactics: discipline === 'swords' ? 'dodge' : 'kite', service,
    }))));
  const control = skilled.filter(c=>c.opponent==='b401'&&c.service==='field')
    .map(c=>({...c,tactics:'stand'}));
  return [...skilled,...control];
}

module.exports = { scenarios, huntScenarios, mistakeRates, defaults };
