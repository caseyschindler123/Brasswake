const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const IlvaStory = require('../src/ilva_story.js');
const Dojo = require('../src/dojo.js');
const Content = require('../src/quests.js');

const marks = () => Object.fromEntries(Array.from({length:8}, (_, i) => [i+1, 1]));
const restore = slot => JSON.parse(JSON.stringify(slot));

test('story prerequisites work in either order and survive restore', () => {
  const first = {letter:1, boss:marks(), ilvaWork:{1:1,2:1,3:1}};
  assert.equal(IlvaStory.stage(first), 'archive');
  assert.equal(IlvaStory.claim(first, 8, true), true);
  assert.equal(IlvaStory.stage(restore(first)), 'ready');
  const second = {letter:1, ilvaWork:{1:1,2:1,3:1}};
  assert.equal(IlvaStory.claim(second, 8, true), true);
  assert.equal(IlvaStory.stage(restore(second)), 'trials');
  second.boss = marks();
  assert.equal(IlvaStory.stage(restore(second)), 'ready');
});

test('story choices are Main-only and one-time across restore', () => {
  const slot = {letter:1, tabs:{8:1}, boss:marks(), ilvaWork:{1:1,2:1,3:1}};
  assert.equal(IlvaStory.choose(slot, 'stay', false), false);
  assert.equal(IlvaStory.choose(slot, 'invalid', true), false);
  assert.equal(IlvaStory.choose(slot, 'stay', true), true);
  const saved = restore(slot);
  assert.equal(IlvaStory.stage(saved), 'complete');
  assert.equal(IlvaStory.choose(saved, 'home', true), false);
  assert.equal(saved.ending, 'stay');
  assert.equal(IlvaStory.stage({ending:'home'}), 'complete');
  assert.equal(IlvaStory.choose({boss:marks(), archive:1}, 'home', true), false);
});

test('regional work is required and duplicate or alternate-character work is ignored', () => {
  const slot = {letter:1, archive:1, boss:marks(), ilvaRevision:1};
  assert.equal(IlvaStory.stage(slot), 'work');
  assert.equal(IlvaStory.observe(slot, 1, false), false);
  assert.equal(IlvaStory.observe(slot, 1, true), true);
  assert.equal(IlvaStory.observe(slot, 1, true), false);
  assert.equal(IlvaStory.observe(slot, 9, true), false);
  IlvaStory.observe(slot, 2, true);
  assert.equal(IlvaStory.stage(restore(slot)), 'work');
  IlvaStory.observe(slot, 3, true);
  assert.equal(IlvaStory.stage(restore(slot)), 'ready');
  assert.equal(IlvaStory.claim(slot, 8, false), false);
  assert.equal(IlvaStory.claim(slot, 1, true), true);
  assert.equal(IlvaStory.claim(slot, 1, true), false);
});

test('legacy earned story results and legitimate old ranks survive migration', () => {
  const legacy = {letter:1, tabs:{8:1}, boss:marks(), tw:{t12:1}};
  const migrated = IlvaStory.normalize(restore(legacy),legacy);
  assert.equal(IlvaStory.stage(migrated), 'ready');
  assert.equal(IlvaStory.stage(IlvaStory.normalize({ending:'home'}, {ending:'home'})), 'complete');
  const ranks = {dj:{2:{ranked:true}}, boss:marks()};
  assert.deepEqual(IlvaStory.memories(IlvaStory.normalize(restore(ranks),ranks)), [2]);
});

test('regional conversation order survives restore and excludes duplicate or unknown regions', () => {
  const slot={ilvaRevision:1};
  for (const r of [7,2,7,4]) IlvaStory.observe(slot,r,true);
  assert.deepEqual(IlvaStory.memories(slot),[7,2,4]);
  const saved=restore(slot);
  saved.ilvaWorkOrder.push(9,2);
  assert.deepEqual(IlvaStory.memories(IlvaStory.normalize(restore(saved),saved)),[7,2,4]);
});

test('dojo dialogue covers each master, specialist and travelling fighter', () => {
  assert.equal(Dojo.SAY.filter(s=>s.hi && s.win && s.rank && s.ilva.length===2).length,8);
  assert.equal(new Set(Dojo.STUDENT_GREETING.flat()).size,24);
  assert.equal([0,1,2].filter(i=>Dojo.travellerLine(i,0)).length,3);
  assert.ok(Dojo.travellerResult(0,true));
  assert.ok(Dojo.travellerResult(2,false));
  assert.equal(Dojo.travellerResult(1,false),'');
});

test('Sorrel acknowledges precisely the history available to the conversation', () => {
  assert.match(Dojo.sorrelLine(), /I’m from Highwatch/);
  assert.doesNotMatch(Dojo.sorrelLine({ met: true }), /you got me|I remember our final/i);
  assert.match(Dojo.sorrelLine({ met: true, wonHere: true }), /you got me/i);
  assert.match(Dojo.sorrelLine({ met: true, lostHere: true }), /I remember our final/i);
  assert.match(Dojo.sorrelLine({ wonFinal: true, wins: 1 }), /You won in Aldermoot/);
  assert.doesNotMatch(Dojo.sorrelLine({ wonFinal: true, wins: 7 }), /every town/);
  assert.match(Dojo.sorrelLine({ wonFinal: true, wins: 8 }), /every town/);
  assert.equal(Dojo.NOTES.length, 7);
});

test('the release keeps one writing standard and seven examiners before the council', () => {
  assert.deepEqual(fs.readFileSync(path.join(__dirname, '../STYLE.md')), fs.readFileSync(path.join(__dirname, '../docs/04_WRITING_STYLE.md')));
  assert.equal(Content.BOSSES.length, 8);
  assert.ok(Content.BOSSES.slice(0, 7).every(b => b.epithet === 'Examiner of '+Content.REGIONS[b.r-1].name));
  assert.equal(Content.BOSSES[7].epithet, 'The Eighth Trial');
  assert.equal(Content.DUNGEONS[5].name, 'The Crystal Vaults');
  assert.match(Content.DUNGEONS[5].blurb, /Crystal Sentinel/);
  assert.match(Content.BOSSES[5].name, /Lich/);
});
