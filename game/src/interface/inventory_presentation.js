/* Shared inventory markup. Callers own stock, prices, focus restoration and every transfer. */
const InventoryPresentation = (() => {
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const attr = (key, value) => value == null ? '' : ` ${key}="${escape(value)}"`;
  const reasonText = item => item.reason ? `<small class="inventory-reason">${escape(item.reason)}</small>` : '';
  const quantityText = item => item.quantity > 1 ? ` <span>×${escape(item.quantity)}</span>` : '';
  const title = item => escape(item.name) + quantityText(item);
  const focusKey = item => item.key ?? item.command?.data?.id ?? item.command?.data?.key;
  const label = (item, action) => [
    [action, item.name].filter(Boolean).join(' '),
    item.quantity > 1 ? item.quantity + ' units' : null,
    item.price?.label, item.reason
  ].filter(Boolean).join(', ');

  function button(content, {command, disabled, selected, key, name, classes, descriptionId}) {
    const data = Object.entries(command?.data || {})
      .filter(([key]) => key !== 'a' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key))
      .map(([key, value]) => attr('data-' + key, value)).join('');
    return `<button type="button"${attr('class', classes)}${attr('data-a', command?.action)}${data}` +
      attr('data-inventory-key', key) + attr('aria-label', name) + attr('aria-describedby', descriptionId) + attr('aria-pressed', selected) +
      (disabled ? ' disabled' : '') + `>${content}</button>`;
  }

  function collection(items, {label, emptyText}, classes, render, tag = 'ul') {
    if (!items.length) return emptyText ? `<p class="cap2">${escape(emptyText)}</p>` : '';
    return `<${tag} class="${classes}"${attr('role', tag === 'div' && label ? 'group' : null)}${attr('aria-label', label)}>${items.map(render).join('')}</${tag}>`;
  }

  // iconHTML, detailsHTML and price.html are trusted markup from existing game renderers.
  function slotGrid(items, {chest = false, ...options} = {}) {
    const base = chest ? 'lb-cell' : 'cell';
    return collection(items, options, chest ? 'lb-grid' : 'grid', item => {
      if (item.empty) return `<span class="${base} gone" aria-hidden="true"></span>`;
      const classes = item.rarity ? base + ' rar-' + item.rarity : base;
      const content = (item.iconHTML || '') + (chest || !item.iconHTML ? `<small>${title(item)}</small>` : quantityText(item)) +
        (item.detailsHTML || '') + reasonText(item);
      if (!item.command) return `<span${attr('class', classes)}>${content}${!chest && item.iconHTML ? `<span class="vh">${escape(item.name)}</span>` : ''}</span>`;
      return button(content, {...item, classes, key: focusKey(item), name: label(item, item.actionLabel)});
    }, 'div');
  }

  function quantityChooser({id, label = 'Quantity', max, value = 1, actionLabel, command, disabled, reason, key} = {}) {
    if (!Number.isSafeInteger(max) || max < 1) return '';
    const amount = Number.isSafeInteger(value) && value >= 1 && value <= max ? value : 1;
    const input = `<label>${escape(label)} <input${attr('id', id)} type="number" min="1" max="${max}" step="1" ` +
      `value="${amount}" inputmode="numeric"${disabled ? ' disabled' : ''}></label>`;
    const action = command ? button(escape(actionLabel), {
      command, disabled, key, classes: 'btn sm', name: [actionLabel, reason].filter(Boolean).join(', ')
    }) : '';
    return `<div class="row inventory-quantity">${input}${action}${reasonText({reason})}</div>`;
  }

  function compactList(items, options = {}) {
    return collection(items, options, 'goods', item => {
      const action = item.quantityInput ? quantityChooser({
        ...item.quantityInput, actionLabel: item.actionLabel, command: item.command, disabled: item.disabled,
        reason: item.reason, key: focusKey(item)
      }) : item.command ? button(escape(item.actionLabel), {
        ...item, name: label(item, item.actionLabel), classes: 'btn sm', key: focusKey(item)
      }) : '';
      return `<li class="good">${item.iconHTML || ''}<div><b>${title(item)}</b>${item.detailsHTML || ''}` +
        (item.quantityInput && action ? '' : reasonText(item)) + `</div>${action}</li>`;
    });
  }

  function merchantRows(items, options = {}) {
    return collection(items, options, 'merchant-products', item => {
      const price = item.price ? `<span>${item.price.html ?? escape(item.price.label ?? '')}</span>` : '';
      const body = `${item.iconHTML || ''}<b>${title(item)}</b>${price}`;
      const control = item.command ? button(body, {
        ...item, classes: 'merchant-product', key: focusKey(item), name: label(item, item.actionLabel)
      }) : `<div class="merchant-product">${body}</div>`;
      return `<li>${control}${item.detailsHTML || ''}${reasonText(item)}</li>`;
    });
  }

  return {slotGrid, compactList, merchantRows, quantityChooser};
})();
if (typeof module !== 'undefined') module.exports = InventoryPresentation;
