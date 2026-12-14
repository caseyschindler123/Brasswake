const ProfessionMerchantView = (() => {
  const presentation = typeof module === 'undefined' ? InventoryPresentation : require('./inventory_presentation.js');
  const view = typeof module === 'undefined' ? ProfessionKitView : require('./profession_kit_view.js');

  function renderProductList(rows) {
    return presentation.merchantRows(rows, {label: 'Goods for sale', emptyText: 'No goods in stock.'});
  }

  function purchaseBlockers({price, gold, reason, available = true}) {
    const shortfall = Math.max(0, price - gold);
    return [
      shortfall ? `You need ${shortfall} more gold.` : '',
      reason || (available ? '' : 'This item is unavailable.')
    ].filter(Boolean);
  }

  function renderProductDetail({description, comparison, amount, gold, reason, available, priceHTML, offerId}) {
    const blockers = purchaseBlockers({price: amount, gold, reason, available});
    return `<div class="profession-merchant-detail">${description}${view.comparison(comparison)}
      ${blockers.map(blocker => `<p>${view.escape(blocker)}</p>`).join('')}
      <div class="row"><button type="button" class="btn solid" data-a="shopbuycommit" data-id="${view.escape(offerId)}"${blockers.length ? ' disabled' : ''}>
      Buy for ${priceHTML} gold</button></div></div>`;
  }

  function createOfferSession() {
    let stock = null;
    let review = null;
    let sequence = 0;
    function valid(context, session = stock) {
      return !!stock && session === stock && context.actor === stock.actor &&
        context.world === stock.world && context.vendor === stock.vendor && context.inReach;
    }
    return {
      open({actor, world, vendor}) {
        review = null;
        stock = {actor, world, vendor};
        return stock;
      },
      valid,
      invalidate() {
        stock = null;
        review = null;
      },
      review(context, product, terms) {
        if (!valid(context)) return;
        review = {id: String(++sequence), product, terms};
        return review;
      },
      consume(context, id, product, terms) {
        if (!valid(context) || review?.id !== id) return false;
        const offer = review;
        review = null;
        return offer.product === product && offer.terms === terms;
      }
    };
  }

  return {renderProductList, renderProductDetail, purchaseBlockers, createOfferSession};
})();
if (typeof module !== 'undefined') module.exports = ProfessionMerchantView;
