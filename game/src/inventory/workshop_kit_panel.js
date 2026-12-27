/* Model for the common profession kit renderer. */
const WorkshopKitPanel = (() => {
  const domain = typeof WorkshopKits === 'undefined' ? require('./workshop_kits') : WorkshopKits;
  const stockId = ref => ref.store + '/' + ref.id;
  function extraRefs(kitId) {
    const all = Array.from({ length: 8 }, (_, index) => ({ store: 'mats', id: String(index + 1) }));
    return kitId === 'alchemy'
      ? [...all, { store: 'farmGoods', id: domain.specimen }, { store: 'tonics', id: 'tonics' }]
      : [...all, { store: 'mats', id: 'sigil' }];
  }
  function getKitView(kitId, context) {
    const { actor, worldId, inventory, stockName, recipes, recipeQuote, materialName } = context;
    const kit = domain.kits[kitId];
    if (!kit) return null;
    const view = inventory.view(actor, worldId, kitId, extraRefs(kitId));
    const tool = domain.benchTool(context, kitId);
    const items = view.rows.map(row => ({
      group: row.kitId === kitId ? row.group : 'shared',
      selected: row.ref.store === 'tools' && tool && !tool.loan ? row.ref.id === tool.id : undefined,
      id: stockId(row.ref), name: stockName(row), icon: row.item?.icon || context.stockIcon?.(row.ref) || (row.ref.store === 'tonics' ? 'draught' :
        row.ref.store === 'farmGoods' ? 'herbs' : row.ref.id === 'sigil' ? 'sigil' : 'mat' + row.ref.id),
      count: row.count,
      ...(row.item?.group === 'tools' ? {actions: [{id: 'workshop-equip', label: 'Equip', ref: stockId(row.ref)}]} : {}),
      ...(row.ref.store === 'tonics' ? {actions: [{id: 'workshop-drink', label: 'Drink', ref: stockId(row.ref), reason: context.drinkReason}]} : {})
    }));
    const work = recipes(kitId).map(({recipe, variant}) => {
      const quote = recipeQuote(recipe, variant);
      const inputs = domain.costs(recipe, variant);
      const ingredients = Object.entries(inputs.success).map(([key, amount]) =>
        amount + ' ' + (key === 'material' ? materialName : key === 'sigil' ? 'Brass Sigil' : 'Bladderwrack'));
      const destination = recipe.gear ? 'Bag' : kitId === 'alchemy' ? 'Alchemist’s Case' : 'Crafted furnishings';
      const reason = !context.atBench ? 'Approach a workbench.' : quote.reason;
      return {
        id: variant || recipe.id, name: variant ? 'Healing Draught with Bladderwrack' : recipe.name,
        icon: context.recipeIcon?.(recipe) ?? (recipe.ic || (recipe.gear ? 'hammer' : 'draught')),
        description: ingredients.join(' · ') + ' · ' + quote.batches + ' batches from your supplies · ' + destination +
          (quote.summary ? ' · ' + quote.summary : ''),
        actions: [{id: 'workshop-start', label: recipe.gear ? 'Configure at workbench' : 'Start work', ref: variant || recipe.id, reason}]
      };
    });
    return {
      id: kitId, tier: view.tier, hint: 'Visit a workbench to receive your ' + kit.name + '.',
      setup: {id: 'active-tool', label: 'Active tool', items: tool?.loan ? [{id: 'loan-' + tool.id,
        name: tool.name + ' (workbench loan)', icon: tool.icon}] : []},
      tabs: [{id: 'stock', label: 'Stock'}, {id: 'recipes', label: kitId === 'alchemy' ? 'Recipes' : 'Patterns'}],
      groups: [
        {id: 'tools', tabId: 'stock', label: 'Tools', items: items.filter(item => item.group === 'tools'),
          capacity: {used: view.used?.tools ?? 0, max: view.limits?.tools ?? 0}},
        {id: 'supplies', tabId: 'stock', label: 'Carried stock', items: items.filter(item => item.group === 'supplies'),
          capacity: {used: view.used?.supplies ?? 0, max: view.limits?.supplies ?? 0}},
        {id: 'shared', tabId: 'stock', label: 'Shared materials', items: items.filter(item => item.group === 'shared')},
        {id: 'work', tabId: 'recipes', label: 'Workbench', mode: 'list', items: work}
      ]
    };
  }

  function action(context, op, ref) {
    if (!domain.kits[context.kitId]) return false;
    if (op === 'workshop-equip') {
      const rows = context.inventory.view(context.actor, context.worldId, context.kitId).rows;
      const row = rows.find(row => row.item?.group === 'tools' && stockId(row.ref) === ref);
      return row && context.commit(() =>
        context.inventory.select(context, context.kitId, domain.toolSlot, row.ref).ok || 'That tool is no longer carried.');
    }
    if (op === 'workshop-drink' && context.kitId === 'alchemy' && ref === 'tonics/tonics') return context.drink();
    if (op === 'workshop-start') {
      const row = context.recipes(context.kitId).find(({recipe, variant}) => (variant || recipe.id) === ref);
      return row && context.start(row.recipe, row.variant);
    }
    return false;
  }

  return { getKitView, action };
})();
if (typeof module !== 'undefined') module.exports = WorkshopKitPanel;
