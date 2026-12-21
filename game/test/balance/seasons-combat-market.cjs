'use strict';

const assert = require('node:assert/strict');

const sellable = (actor, item) => !(item.unique || item.quest || item.reserved || item.charter ||
  item.advancement || item.trophy || Object.values(actor.eq).includes(item.id));

function combatMarket(Markets) {
  const markets = Markets.fresh();
  const sold = new Set();
  function sell(actor, item, store, time) {
    assert(actor.inv.includes(item) && !sold.has(item.id), 'Sale must consume a held item once');
    if (!sellable(actor, item)) return null;
    const options = {buyer: 'merchant:' + actor.region + ':stallkeep', product: 'gear',
      time, budget: 2500, max: 24, base: store.worth(item), group: null};
    const quote = Markets.quote(markets, options);
    if (!Markets.charge(markets, options, 1, quote)) return null;
    actor.gold += quote.price;
    actor.inv = actor.inv.filter(entry => entry !== item);
    sold.add(item.id);
    return quote.price;
  }
  return {sell, sellable, count: () => sold.size};
}

module.exports = {combatMarket};
