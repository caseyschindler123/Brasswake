const assert = require('node:assert/strict');
const {test} = require('node:test');
const CharacterLevels = require('../src/character_levels');
const Dungeons = require('../src/dungeons');
const HuntCharts = require('../src/hunt_charts');
const Learning = require('../src/learning');
const Progression = require('../src/progression');
const WildernessCamps = require('../src/wilderness_camps');

const wilderness = id => ({
  id: 'hunt:1:' + id,
  hunt: {campId: id},
  quarry: [...new Set(WildernessCamps.sites[id].districts.flatMap(([, , , , packs])=>packs.map(([species])=>species)))].map(id =>
    Dungeons.combatProfile(Dungeons.species[id] ? {species: id} : {inst: {tpl: id}}))
});
const tallyport = HuntCharts.camps(1).map(hunt => ({
  id: 'hunt:1:' + hunt.tpl,
  hunt,
  quarry: [Dungeons.combatProfile({inst: {tpl: hunt.tpl}})]
})).concat(['H1', 'L1a'].map(wilderness), {
  id: 'stairs1', kind: 'stairs', quarry: HuntCharts.floorInfo(1, 0).quarry
});

function warrior({level = 1, swords = 40, health = 1, bandages = 4, weapon = 'swords', planFor = 'swords'} = {}) {
  const character = {...CharacterLevels.newProgression('warrior'), eq: {}, inv: [], bandages};
  character.progression.xp = CharacterLevels.table[level - 1].totalXp;
  character.sk.swords = swords;
  character.hp = Math.floor(Progression.maxHp(character) * health);
  assert.equal(CharacterLevels.view(character).ok, true);
  return HuntCharts.profile(character, {weapon, learning: Learning.fresh()}, planFor);
}

test('Tallyport directs novices and underprepared hunters to the shore', () => {
  const cases = [
    warrior(),
    warrior({level: 5, swords: 49}),
    warrior({level: 5, swords: 50, health: .5}),
    warrior({level: 5, swords: 50, bandages: 0}),
    warrior({level: 5, swords: 50, weapon: 'fencing'})
  ];
  for (const profile of cases) {
    const ids = HuntCharts.selectSites(profile, 1, tallyport).map(site => site.id);
    assert.ok(ids.includes('hunt:1:H1'));
    assert.ok(ids.every(id => ['hunt:1:H1', 'hunt:1:b101', 'hunt:1:b102', 'stairs1'].includes(id)));
    assert.match(HuntCharts.advice(1, profile), /Split Weir/);
  }
});

test('a prepared player can mark the Cove when the cartographer recommends its Sentry', () => {
  const profile = warrior({level: 5, swords: 50});
  const sites = HuntCharts.selectSites(profile, 1, tallyport);
  assert.match(HuntCharts.advice(1, profile, sites), /Sentry at the edge of Smugglers/);
  const cove = sites.find(site => site.id === 'hunt:1:L1a');
  assert.ok(cove, 'The actual Cove waypoint must accompany the recommendation');
  assert.notEqual(HuntCharts.guidance(profile, cove.quarry).risk, 'Return challenge',
    'The single-Sentry card should agree with the advice to try that fight');
});

test('the cartographer identifies the beginner gulls as gentle quarry when planning another discipline', () => {
  const profile = warrior({planFor: 'fencing'});
  const green = tallyport.find(site => site.id === 'hunt:1:b102');
  assert.equal(profile.matches, false);
  assert.equal(HuntCharts.guidance(profile, green.quarry).risk, 'Gentler quarry');
});
