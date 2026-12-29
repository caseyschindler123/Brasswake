'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const Poker = require('../../src/poker');
const Chips = require('../../src/poker_chips');
const Games = require('../../src/menu_activity_games');

function verify(state, hand) {
  const live = hand.over ? hand.in.map(() => 0) : hand.in;
  assert.deepEqual(state.stacks.map(Chips.total), hand.stack);
  assert.deepEqual(state.wagers.map(Chips.total), live);
  assert.equal(Chips.total(state.center), hand.over ? 0 : hand.pot - live.reduce((a,b) => a+b));
  const piles = [...state.stacks, ...state.wagers, state.center];
  assert(piles.flat().every(n => Number.isSafeInteger(n) && n >= 0));
  assert.equal(piles.map(Chips.total).reduce((a,b) => a+b), hand.start.reduce((a,b) => a+b));
}

function move(state, hand, kind, to) {
  const amount = kind === 'raise' ? to - hand.in[hand.to] : kind === 'call' ? Poker.legal(hand).call : 0;
  const count = Chips.commit(state, hand, hand.to, amount);
  Poker.act(hand, kind, to);
  Chips.settle(state, hand);
  verify(state, hand);
  return count;
}

test('buy-in, blind, raise increment and denomination changes stay local to the wager', () => {
  const hand = Poker.deal(2, [200,200,200], 0), state = Chips.start(hand);
  verify(state, hand);
  assert.deepEqual(state.events.map(e => [e.kind,e.seat,e.count]), [['blind',1,1],['blind',2,2]]);
  assert.equal(Chips.describe(state, 0), '10 × 1 · 18 × 5 · 4 × 25');
  assert.equal(move(state, hand, 'raise', 35), 3);
  assert.equal(Chips.describe(state, 0), '10 × 1 · 16 × 5 · 3 × 25');
  assert.throws(() => Chips.commit(state, hand, hand.to, 201), RangeError);
  verify(state, hand);
  const next = Poker.deal(2, [200,200,200], 0), bets = Chips.start(next);
  move(bets, next, 'raise', 10);
  move(bets, next, 'raise', 20);
  move(bets, next, 'fold');
  assert.deepEqual(bets.events, []);
  assert.equal(move(bets, next, 'raise', 45), 3);
  assert.equal(bets.events[0].amount, 35);
  assert.equal(Chips.total(bets.wagers[0]), 45);
  assert.throws(() => Chips.commit(bets, next, 0, 35), /turn/);
  move(bets, next, 'fold');
  assert.deepEqual(bets.events.map(e => e.kind), ['sweep','award']);
});

test('same value can move one or twenty chips, breaking the smallest chip only when necessary', () => {
  const hand = Poker.deal(2, [100,100,100], 0);
  for (const [index, count] of [[3,1],[1,20]]) {
    const state = Chips.start(hand);
    state.stacks[0].fill(0)[index] = count;
    assert.equal(Chips.commit(state, hand, 0, 100), count);
    assert.equal(Chips.total(state.stacks[0]), 0);
  }
  const short = Poker.deal(2, [5,100,100], 0), chips = Chips.start(short);
  move(chips, short, 'call');
  assert.equal(Chips.describe(chips, 0), '3 × 1');
  const call = Poker.deal(4, [5,100,100], 0), change = Chips.start(call);
  assert.equal(Chips.commit(change, call, 0, 3), 3);
  assert.equal(Chips.describe(change, 0), '2 × 1');
});

test('an all-in side pot splits, sweeping and paying once, including interrupted and legacy hands', () => {
  const hand = Poker.deal(2, [5,10,20], 0);
  hand.full = [32,36,40,44,48]; // All players share a royal flush.
  hand.hole = [[1,2],[3,4],[5,6]];
  let state = Chips.start(hand);
  move(state, hand, 'raise', 5);
  move(state, hand, 'raise', 10);
  state = JSON.parse(JSON.stringify(state));
  const old = Chips.start(hand);
  verify(old, hand);
  assert.deepEqual(old.events, []);
  move(state, hand, 'call');
  assert.deepEqual(state.events.map(e => e.kind), ['bet','sweep','award','award','award']);
  assert.deepEqual(state.events.slice(2).map(e => e.amount), [5,10,10]);
  const paid = structuredClone(state);
  Chips.settle(state, hand);
  assert.deepEqual(state, paid);
  assert.throws(() => Chips.commit(state, hand, 0, 1), RangeError);
  const initial = Poker.deal(2, [1,2], 0);
  verify(Chips.start(initial), initial);
});

test('deep tournament bets collect once per street and a profile suppresses all game actions', () => {
  for (let n=2; n<=6; n++) {
    const hand = Poker.deal(5000, Array(n).fill(635781), 0), state = Chips.start(hand);
    const options = {contextId:'cash',workspaceId:'felt',hand,names:hand.start.map(String),size:10000};
    assert(Games.readPoker(options).actions.length > 0);
    assert.deepEqual(Games.readPoker({...options, profile:true}).actions, []);
    while (hand.street === 0) move(state, hand, 'call');
    assert.equal(state.events.at(-1).kind, 'sweep');
    verify(Chips.start(hand), hand);
    move(state, hand, 'check');
    assert.deepEqual(state.events, []);
    move(state, hand, 'raise', 627983);
    while (!hand.over) move(state, hand, 'call');
    assert.deepEqual(Games.readPoker({...options, profile:true}).actions, []);
  }
});
