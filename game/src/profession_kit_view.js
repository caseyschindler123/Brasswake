const ProfessionKitView = (() => {
  const kits = Object.freeze({
    fishing: {name: 'Tackle Box', hint: 'Ask Reid about fishing at the Tallyport nursery.', book: ['fishing', 'Fishing Waters', 'fishing-waters']},
    field: {name: 'Field Satchel', hint: 'Start a field lesson, open your farm or visit a farm supplier.', book: ['plants', 'Herbalist’s Atlas', 'herbalists-atlas']},
    taming: {name: 'Tamer’s Kit', hint: 'Ask Reid about the Dock Cat or speak to a stablekeeper.', book: ['creatures', 'Field Guide to Creatures', 'field-guide-to-creatures']},
    alchemy: {name: 'Alchemist’s Case', hint: 'Visit an alchemy workshop.'},
    crafting: {name: 'Artisan’s Toolbox', hint: 'Visit a crafting workshop.'}
  });
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function renderBagSlots(summaries = []) {
    const slots = Object.entries(kits).map(([id, kit]) => {
      const {tier, hint = kit.hint, iconHTML} = summaries.find(summary => summary.id === id) || {};
      return `<button type="button" class="profession-slot" data-tier="${escape(tier || 0)}" data-a="professionkit" data-k="${id}" data-focus-key="kit-${id}">
        ${iconHTML || '<span class="profession-silhouette" aria-hidden="true"></span>'}
        <span><strong>${kit.name}</strong><small>${tier ? 'Tier ' + escape(tier) : 'Unowned'}</small></span>
        ${tier ? '' : `<small>${escape(hint)}</small>`}
      </button>`;
    });
    return `<section class="profession-slots" aria-label="Profession kits">${slots.join('')}</section>`;
  }

  function actionButton(action) {
    return `<div class="profession-action"><button type="button" class="btn" data-a="professionaction" data-op="${escape(action.id)}"
      data-ref="${escape(action.ref)}" data-focus-key="action-${escape(action.id)}-${escape(action.ref)}"${action.reason ? ' disabled' : ''}>${escape(action.label)}</button>
      ${action.reason ? `<small>${escape(action.reason)}</small>` : ''}</div>`;
  }

  function comparison(rows = []) {
    if (!rows.length) return '';
    const body = rows.map(({label, current, candidate}) =>
      `<tr><th scope="row">${escape(label)}</th><td>${escape(current ?? '—')}</td><td>${escape(candidate ?? '—')}</td></tr>`).join('');
    return `<table class="profession-comparison"><thead><tr><th scope="col">Attribute</th><th scope="col">Equipped</th><th scope="col">Selected</th></tr></thead><tbody>${body}</tbody></table>`;
  }

  function groupHTML(group, mode = 'grid') {
    const {capacity, items = []} = group;
    const rows = items.map(item => `<li><button type="button" data-a="professionitem" data-id="${escape(item.id)}" data-focus-key="item-${escape(item.id)}">
      ${item.iconHTML || ''}<strong>${escape(item.name)}${item.count == null ? '' : ' ×' + escape(item.count)}</strong>${item.detailsHTML || ''}
    </button></li>`).join('');
    return `<section class="profession-group"><h3>${escape(group.label)}</h3>
      ${capacity ? `<p class="cap2">${escape(capacity.used)} / ${escape(capacity.max)} used · ${escape(Math.max(0, capacity.max - capacity.used))} free</p>` : ''}
      ${rows ? `<ul class="profession-items" data-mode="${group.mode === 'list' ? 'list' : mode}">${rows}</ul>` : `<p class="cap2">${escape(group.emptyText || 'Empty')}</p>`}
    </section>`;
  }

  function bookImage(id) {
    const cover = Object.values(kits).find(kit => kit.book?.[0] === id)?.book[2];
    return cover ? `<img class="profession-book-image" src="art/profession-books/${cover}.png" width="192" height="240" alt="">` : '';
  }

  function coverHTML(book, [id, title]) {
    if (!book) return '';
    const available = book.owned || book.freeEntryId;
    const image = bookImage(id);
    const content = `${image}<span><strong>${title}</strong><small>${book.owned ? 'Read guide' : book.freeEntryId ? 'Read the free Dock Cat entry' : `${escape(book.price)} gold at ${escape(book.seller || 'a field bookseller')}`}</small></span>`;
    return available ? `<button type="button" class="profession-book" data-a="professionbook" data-id="${id}"
      ${book.owned ? '' : `data-entry="${escape(book.freeEntryId)}"`} data-focus-key="book-${id}">${content}</button>`
      : `<div class="profession-book" data-locked>${content}</div>`;
  }

  function renderKit(model, route = {}) {
    const kit = kits[model.id];
    if (!kit) return '';
    const {setup = [], groups = [], tabs = [], actions = []} = model;
    const selection = tabs.some(tab => tab.id === route.tabId) ? route.tabId : tabs[0]?.id;
    const item = [...setup, ...groups].flatMap(group => group.items || []).find(row => row.id === route.itemId);
    if (item) {
      return `<article class="profession-kit"><h3 tabindex="-1" data-profession-focus>${escape(item.name)}</h3>
        ${item.iconHTML || ''}${item.detailsHTML || ''}${item.description ? `<p>${escape(item.description)}</p>` : ''}
        ${comparison(item.comparison)}<div class="profession-actions">${(item.actions || (item.action ? [item.action] : [])).map(actionButton).join('')}</div></article>`;
    }
    const buttons = tabs.map(tab => `<button type="button" class="btn" data-a="professiontab" data-id="${escape(tab.id)}"
      data-focus-key="tab-${escape(tab.id)}" aria-pressed="${tab.id === selection}">${escape(tab.label)}</button>`).join('');
    return `<article class="profession-kit">
      <h3 tabindex="-1" data-profession-focus>${model.tier ? 'Tier ' + escape(model.tier) : 'Unowned'}</h3>
      ${model.tier ? '' : `<p>${escape(model.hint || kit.hint)}</p>`}
      <div class="profession-setup">${setup.map(group => groupHTML(group)).join('')}</div>
      ${actions.length ? `<div class="profession-actions">${actions.map(actionButton).join('')}</div>` : ''}
      ${buttons ? `<div class="profession-tabs" role="group" aria-label="Kit sections">${buttons}</div>` : ''}
      ${groups.filter(group => !group.tabId || group.tabId === selection).map(group => groupHTML(group)).join('')}
      ${kit.book ? coverHTML(model.book, kit.book) : ''}
    </article>`;
  }

  return {kits, escape, comparison, bookImage, renderBagSlots, renderKit};
})();
if (typeof module !== 'undefined') module.exports = ProfessionKitView;
