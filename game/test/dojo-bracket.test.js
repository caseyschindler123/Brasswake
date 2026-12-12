const assert = require('node:assert/strict');
const {test} = require('node:test');
const Dojo = require('../src/dojo');

test('first-town entry fits a starter purse and an active entry cannot charge twice', () => {
  assert.equal(Dojo.bracketFee(1),25);
  assert.equal(Dojo.bracketFee(2),30);
  assert.equal(Dojo.bracketFee(0),null);
  assert.equal(Dojo.enterBracket({gold:24},1,() => assert.fail('Unfunded entry changed the bracket')),null);
  const actor = {name:'Reader',gold:30};
  const bracket = Dojo.enterBracket(actor,1,() => .5);
  assert.equal(actor.gold,5);
  assert.equal(bracket.seats.length,16);
  assert.equal(new Set(bracket.seats.map(seat => seat.n)).size,16);
  assert.equal(Dojo.enterBracket(actor,1),null);
  const reloaded = JSON.parse(JSON.stringify({...actor,gold:100}));
  assert.equal(Dojo.enterBracket(reloaded,1),null);
  assert.equal(Dojo.enterBracket(reloaded,2),null);
  assert.equal(reloaded.gold,100);
});

test('the bracket reveals each new round and identifies its won, lost and current matches', () => {
  const actor = {name:'Reader',gold:100};
  const bracket = Dojo.enterBracket(actor,1,() => .5);
  const opening = Dojo.bracketView(bracket);
  assert.deepEqual(opening.map(round => round.length),[8,4,2,1]);
  assert.deepEqual(opening[0][0],{a:0,b:1,winner:null,state:'next'});
  assert.ok(opening.slice(1).flat().every(match => match.a === null && match.b === null));
  for (let round = 1; round < 4; round++) {
    bracket.round = round;
    const restored = JSON.parse(JSON.stringify(bracket));
    const view = Dojo.bracketView(restored);
    assert.deepEqual(view[round - 1][0],{a:0,b:2 ** (round - 1),winner:0,state:'won'});
    assert.deepEqual(view[round][0],{a:0,b:2 ** round,winner:null,state:'next'});
    assert.ok(view[round - 1].every(match => match.winner !== null));
  }
  bracket.out = 1;
  assert.deepEqual(Dojo.bracketView(bracket)[3][0],{a:0,b:8,winner:8,state:'lost'});
  bracket.out = 0;
  bracket.round = 4;
  assert.deepEqual(Dojo.bracketView(bracket)[3][0],{a:0,b:8,winner:0,state:'won'});
  assert.ok(Dojo.enterBracket(actor,1,() => .5),'finished brackets can be re-entered');
});
