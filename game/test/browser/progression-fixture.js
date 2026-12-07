const assert = require('node:assert/strict');
const CharacterLevels = require('../../src/character_levels');
const CharacterWorlds = require('../../src/character_worlds');

function fixtureAccount() {
  return Object.assign(CharacterWorlds.fresh(), {v:10, era:CharacterLevels.ERA});
}

function fixtureCharacter(fields, {level=1, skills}={}) {
  const {name,path='warrior'}=fields;
  const start=CharacterLevels.newProgression(path);
  const character={
    v:8,wv:3,tallyportLayout:1,regionalLayout:1,
    uid:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),path,look:0,region:1,
    tut:3,g:'done',gd:99,...start,...fields,
  };
  character.progression.xp=CharacterLevels.table[level-1].totalXp;
  if(skills)character.sk={...skills};
  assert.equal(CharacterLevels.view(character).ok,true,'Invalid save fixture for '+name);
  return character;
}

module.exports={fixtureAccount,fixtureCharacter};
