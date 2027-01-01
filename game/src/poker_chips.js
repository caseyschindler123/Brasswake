// A hand's visible chip inventory mirrors Poker. Only the betting engine moves money.
const PokerChips = (() => {
  const values = Object.freeze([1, 5, 25, 100, 500, 1000, 5000, 25000, 100000]);
  const empty = () => values.map(() => 0);
  const total = pile => pile.reduce((sum, count, i) => sum + count * values[i], 0);
  const count = pile => pile.reduce((n, chips) => n + chips, 0);
  const add = (pile, incoming) => incoming.forEach((n, i) => { pile[i] += n; });

  function change(amount) {
    const pile = empty();
    for (let i = values.length - 1; i >= 0; i--) {
      pile[i] = Math.floor(amount / values[i]);
      amount -= pile[i] * values[i];
    }
    return pile;
  }

  function buyIn(amount, bb) {
    // Start with blind change and working chips. At 1/2, 200 buys 10 whites, 18 reds and 4 greens.
    const i = Math.max(1, values.findLastIndex(value => value <= bb * 2.5));
    const small = Math.min(10, Math.floor(amount / (20 * values[i - 1])));
    const working = Math.min(18, Math.floor(.45 * amount / values[i]));
    const left = amount - small * values[i - 1] - working * values[i];
    const large = i + 1 < values.length ? Math.min(4, Math.floor(left / values[i + 1])) : 0;
    const pile = change(large ? left - large * values[i + 1] : left);
    if (large) pile[i + 1] += large;
    pile[i - 1] += small;
    pile[i] += working;
    return pile;
  }

  function take(source, amount) {
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > total(source))
      throw new RangeError('Wager outside chip inventory');
    const moved = empty();
    // Each denomination divides the next. Take an exact bet first, then break only
    // the smallest remaining chip if there was not enough change.
    for (let i = values.length - 1; amount && i >= 0; i--) {
      moved[i] = Math.min(source[i], Math.floor(amount / values[i]));
      amount -= moved[i] * values[i];
      source[i] -= moved[i];
    }
    if (amount) {
      const i = source.findIndex(n => n > 0);
      source[i]--;
      add(source, change(values[i] - amount));
      add(moved, change(amount));
    }
    return moved;
  }

  function record(state, kind, seat, pile) {
    const event = { kind, seat, pile, amount: total(pile), count: count(pile) };
    state.events.push(event);
    return event;
  }

  function wager(state, seat, amount, kind) {
    const pile = take(state.stacks[seat], amount);
    add(state.wagers[seat], pile);
    return record(state, kind, seat, pile).count;
  }

  function start(hand) {
    const state = { stacks: hand.start.map(amount => buyIn(amount, hand.bb)), wagers: hand.start.map(empty),
      center: empty(), street: hand.street, paid: false, events: [] };
    // A legacy checkpoint can already contain closed streets or awards. Rebuild
    // those from the public totals, without generating another transfer.
    const legacy = hand.tot.some((sum, seat) =>
      sum !== Math.min(hand.start[seat], seat === hand.sbp ? hand.sb : seat === hand.bbp ? hand.bb : 0));
    if (legacy) {
      state.stacks.forEach((pile, i) => {
        add(state.center, take(pile, hand.tot[i] - hand.in[i]));
        state.wagers[i] = take(pile, hand.in[i]);
      });
    } else {
      for (const seat of [hand.sbp, hand.bbp]) if (hand.in[seat]) wager(state, seat, hand.in[seat], 'blind');
    }
    settle(state, hand);
    if (legacy) state.events = [];
    return state;
  }

  function commit(state, hand, seat, amount) {
    if (hand.over || state.paid || seat !== hand.to || total(state.stacks[seat]) !== hand.stack[seat])
      throw new RangeError('Out of turn chip transfer');
    state.events = [];
    return amount === 0 ? 0 : wager(state, seat, amount, 'bet');
  }

  function settle(state, hand) {
    if (state.paid || (!hand.over && state.street === hand.street)) return state;
    const gathered = empty();
    for (const pile of state.wagers) add(gathered, pile);
    if (count(gathered)) {
      record(state, 'sweep', -1, gathered).from = state.wagers;
      add(state.center, gathered);
      state.wagers = state.stacks.map(empty);
    }
    state.street = hand.street;
    if (hand.over) {
      hand.won.forEach((amount, seat) => {
        if (!amount) return;
        const pile = take(state.center, amount);
        add(state.stacks[seat], pile);
        record(state, 'award', seat, pile);
      });
      state.paid = true;
    }
    return state;
  }

  const describePile = pile => pile.flatMap((n, i) => n ? [n + ' × ' + values[i]] : []).join(' · ') || '0';
  const describe = (state, seat) => describePile(state.stacks[seat]);
  return { start, commit, settle, values, total, buyIn, describePile, describe };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PokerChips;
