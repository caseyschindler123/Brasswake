const ProfessionKitView = (() => {
  const kits = Object.freeze({
    fishing: {name: 'Tackle Box', hint: 'Ask Reid about fishing in Tallyport’s town square.', book: ['fishing', 'Fishing Waters', 'fishing-waters']},
    field: {name: 'Field Satchel', hint: 'Start a field lesson, open your farm or visit a farm supplier.', book: ['plants', 'Herbalist’s Atlas', 'herbalists-atlas']},
    taming: {name: 'Tamer’s Kit', hint: 'Ask Reid about the Dock Cat or speak to a stablekeeper.', book: ['creatures', 'Field Guide to Creatures', 'field-guide-to-creatures']},
    alchemy: {name: 'Alchemist’s Case', hint: 'Visit an alchemy workshop.'},
    crafting: {name: 'Artisan’s Toolbox', hint: 'Visit a crafting workshop.'}
  });
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function comparison(rows = []) {
    if (!rows.length) return '';
    const body = rows.map(({label, current, candidate}) =>
      `<tr><th scope="row">${escape(label)}</th><td>${escape(current ?? '—')}</td><td>${escape(candidate ?? '—')}</td></tr>`).join('');
    return `<table class="profession-comparison"><thead><tr><th scope="col">Attribute</th><th scope="col">Equipped</th><th scope="col">Selected</th></tr></thead><tbody>${body}</tbody></table>`;
  }

  return {kits, escape, comparison};
})();
if (typeof module !== 'undefined') module.exports = ProfessionKitView;
