/* The workshop and the kits read the same recipes and carried stock. */
const WorkshopKits = (() => {
  const kits = Object.freeze({
    alchemy: { name: 'Alchemist’s Case', tool: { id: 'brewing-mortar', name: 'Brewing mortar', icon: 'mortar' } },
    crafting: { name: 'Artisan’s Toolbox', tool: { id: 'trade-hammer', name: 'Trade hammer', icon: 'hammer' } }
  });
  const specimen = 'specimen:plant-bladderwrack';
  const alternate = 'tonic-bladderwrack';
  const toolSlot = 'tool';
  const kitFor = recipe => recipe?.id === 'tonic' ? 'alchemy' :
    recipe?.gear || recipe?.skill === 'carpentry' ? 'crafting' : null;
  const starterTool = kitId => kits[kitId] && { ...kits[kitId].tool, kitId, group: 'tools' };
  const art = (kitId, tier) => kits[kitId] && Number.isInteger(tier) && tier >= 1 && tier <= 3
    ? 'art/workshop/' + kitId + '-' + tier + '.png' : '';
  const count = (context, ref) => context.inventory.resolve(context, ref)?.count || 0;
  const costs = (recipe, variant) => variant === alternate && recipe.id === 'tonic'
    ? { success: { material: 4, specimen: 1 }, failure: { material: 2, specimen: 1 } }
    : { success: { material: recipe.mats, ...(recipe.sigils ? { sigil: recipe.sigils } : {}) },
        failure: { material: Math.ceil(recipe.mats / 2) } };
  const refs = circle => ({
    material: { store: 'mats', id: String(circle) },
    sigil: { store: 'mats', id: 'sigil' },
    specimen: { store: 'farmGoods', id: specimen }
  });
  function stock(context, circle) {
    return Object.fromEntries(Object.entries(refs(circle)).map(([key, ref]) => [key, count(context, ref)]));
  }
  function batches(available, inputs) {
    return Math.min(...Object.entries(inputs).map(([key, amount]) => Math.floor((available[key] || 0) / amount)));
  }
  function consume(context, circle, inputs) {
    const sources = refs(circle);
    const entries = Object.entries(inputs).filter(([, quantity]) => quantity > 0);
    if (entries.some(([key, quantity]) => !sources[key] || count(context, sources[key]) < quantity)) return false;
    // Each apply advances inventory revision. Quote each debit against its current revision.
    return entries.every(([key, quantity]) => {
      const quote = context.inventory.quote(context, { kind: 'consume', ref: sources[key], count: quantity });
      return quote?.ok === true && context.inventory.apply(context, quote)?.ok === true;
    });
  }
  function benchTool(context, kitId) {
    if (!kits[kitId]) return null;
    const view = context.inventory.view(context.actor, context.worldId, kitId);
    const ref = view.selection[toolSlot];
    const selected = ref && context.inventory.resolve(context, ref);
    if (selected?.item?.kitId === kitId && selected.item.group === 'tools') return selected.item;
    return context.atBench ? { ...starterTool(kitId), loan: true } : null;
  }
  function acquire(context, kitId) {
    if (!context.atBench || !kits[kitId]) return false;
    const view = context.inventory.view(context.actor, context.worldId, kitId);
    if (view.tier) return true;
    const tool = starterTool(kitId);
    const quote = context.inventory.quote(context, { kind: 'grant', kitId, tool });
    if (!quote?.ok || !context.inventory.apply(context, quote)?.ok) return false;
    const granted = context.inventory.view(context.actor, context.worldId, kitId);
    const row = granted.rows.find(row => row.item?.id === tool.id);
    return !!row && context.inventory.select(context, kitId, toolSlot, row.ref)?.ok === true;
  }

  return { kits, alternate, specimen, toolSlot, kitFor, starterTool, art, costs, stock, batches, consume, benchTool, acquire };
})();
if (typeof module !== 'undefined') module.exports = WorkshopKits;
