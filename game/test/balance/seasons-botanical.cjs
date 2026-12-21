'use strict';

const assert = require('node:assert/strict');
const Buyers = require('../../src/forage_buyers');
const Markets = require('../../src/regional_markets');

const stalls = ['farmmarket', 'stallkeep'];

function botanicalSales(actor, farm, Farm, trace, context, play, remaining) {
  const market = Markets.fresh();
  const routed = new Map();
  function route(progress, source, quality, rank, career, order) {
    const id = progress.lot;
    assert(!routed.has(id), 'A botanical life was harvested twice');
    const reserved = career?.evidence?.id === String(id) || order?.evidence?.some(row => row.id === String(id));
    const recorded = Buyers.record(actor, progress, source, {...context(), quality, rank, career, order});
    assert(!reserved || !recorded, 'An order-reserved harvest was registered for appraisal');
    if (reserved) {
      routed.set(id, 'order');
      trace.outcome('lots-reserved-from-appraisal', 1);
    } else if (recorded) {
      routed.set(id, 'appraisal');
      trace.outcome('lots-listed-for-appraisal', 1);
    }
  }
  function visit(force = false) {
    if (remaining() < 53000) return false;
    const [best, count] = stalls.map(kind => [kind,
      Buyers.offers(actor, market, kind, context()).filter(row => row.available).length])
      .sort((a, b) => b[1] - a[1])[0];
    if (!count || !force && count < 3) return false;
    play(45000, 'walk');
    trace.outcome('buyer-visits', 1);
    for (const {lot} of Buyers.offers(actor, market, best, context())) {
      if (remaining() < 8000) break;
      const reviewed = Buyers.quote(actor, market, best, context(), lot.life);
      if (!reviewed?.available) {
        trace.outcome('appraisals-denied', 1);
        continue;
      }
      assert.equal(routed.get(lot.life), 'appraisal', 'Appraisal must consume a distinct, unreserved life');
      play(8000, 'desk');
      const opening = actor.gold, stock = actor.farmGoods[reviewed.item.key];
      const paid = Buyers.settle(actor, market, best, context(),
        {life: lot.life, period: reviewed.market.period, price: reviewed.market.price}, Farm.change);
      if (!paid) {
        assert.equal(actor.gold, opening, 'A refused appraisal changed cash');
        assert.equal(actor.farmGoods[reviewed.item.key], stock, 'A refused appraisal consumed stock');
        trace.outcome('appraisal-reviews-expired', 1);
        continue;
      }
      assert(!Buyers.quote(actor, market, best, context(), lot.life), 'Paid appraisal remained available');
      routed.set(lot.life, 'paid');
      trace.gold('sale', 'purse', paid.cash, context().calendar.season);
      trace.outcome('appraisals-paid', 1);
      if (lot.onShift) {
        trace.outcome('on-shift-sample-sales', 1);
        trace.outcome('on-shift-sample-gold', paid.cash);
      }
    }
    return true;
  }
  function clearBag(career, order) {
    if (Farm.size(actor.farmGoods) <= 70 || remaining() < 8000) return;
    const keep = {};
    for (const lot of Buyers.lots(actor, farm.time)) {
      const key = Buyers.product(lot.species).key;
      keep[key] = (keep[key] || 0) + 1;
    }
    if (career?.evidence) {
      const key = Buyers.product(career.evidence.species).key;
      keep[key] = (keep[key] || 0) + 1;
    }
    for (const species of order?.produce?.species ?? []) {
      const key = Farm.sample(species);
      keep[key] = (keep[key] || 0) + order.produce.count;
    }
    let cleared = 0;
    for (const [key, quantity] of Object.entries(actor.farmGoods)) {
      const excess = Math.max(0, quantity - (keep[key] || 0));
      if (!excess) continue;
      assert(Farm.change(actor.farmGoods, key, -excess));
      cleared += excess;
    }
    if (cleared) {
      play(8000, 'desk');
      trace.outcome('unsold-units-cleared', cleared);
    }
  }
  return {route, visit, clearBag,
    delivered(id) {
      assert.equal(routed.get(Number(id)), 'order', 'A delivery must consume its separately reserved life');
      routed.set(Number(id), 'delivered');
    }};
}

module.exports = {botanicalSales};
