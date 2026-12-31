'use strict';
const assert = require('node:assert/strict');

// This input deliberately doesn't call a factory in the game under test. Three
// characters share a display name. Neither a name nor a slot identifies one.
const key = 'brasswake.acct.v10';
const history = key + '.before-update';
function actor(n, name) {
  return {
    uid: 'c' + (90000 + n), name, v: 8, path: 'warrior', look: 0, tut: 3, intro: 1,
    app: {body: 0, build: 0, skin: 1, hair: 5, hc: 1, wear: 0, hat: -1, beard: -1},
    gold: 110 + n, bank: {gold: 2040 + n, items: []}, bandages: n + 2, dyeU: ['pearl'],
    sk: {swords: 40, healing: 30}, attr: {str: 60, dex: 35, int: 25},
    progression: {
      era: 1, revision: 3, xp: n + 10, unlockedCap: 50, combinedTomes: 0, skillScrolls: {},
      correctionRemaining: 10, retraining: {}, xpReceipts: {'kill:forest': {through: 2, pending: [4]}},
      storyClaims: [1]
    }
  };
}
function account() {
  return {v: 10, era: 1, rev: 15, at: 1700000000000, world: 0, worlds: [0, 1, 2].map(w => ({
    era: 1, estateVersion: 1, landmarkSurvey: 1, cur: 0, main: 0, homes: [],
    cmds: {intro: 2}, codex: {}, paid: {}, djp: {},
    slots: [actor(w, ['Aster', 'Rill', 'Cove'][w]), null, null, null, actor(5 + w, 'Rowan')]
  }))};
}
function preserved(actual, expected) {
  const project = a => ({
    world: a.world, era: a.era, version: a.v, worlds: a.worlds.map(w => ({
      cur: w.cur, main: w.main, intro: w.cmds.intro,
      slots: w.slots.map(s => s && {
        uid: s.uid, name: s.name, bank: s.bank.gold, gold: s.gold, bandages: s.bandages,
        progression: s.progression, sk: s.sk, attr: s.attr, path: s.path
      })
    }))
  });
  assert.deepEqual(project(actual), project(expected), 'account, world and character continuity');
}
function duringFight(){
  const Travelers=require('../../src/adventurers');
  const save=account(),r=save.worlds[0].adventurers=Travelers.normalize(null,1);
  r.clock=50;
  const a=r.people[7],b=r.people[175];
  a.at=[1004,2015];b.at=[1007,2015];
  a.mana-=10;
  a.combat={at:49,ready:51,shared:54,seq:8,stamina:12};
  a.action={seq:8,id:'magery.fireball',target:'n:175',life:b.life,impact:51};
  b.hp-=4;
  r.encounterSerial=3;
  r.encounters=[{id:3,scene:0,seed:1,rng:1634,start:45,
    members:[a,b].map(t=>({id:t.id,life:t.life,seenAt:49,next:51,last:t.at}))}];
  return save;
}
module.exports = {key, history, account, preserved, duringFight};
