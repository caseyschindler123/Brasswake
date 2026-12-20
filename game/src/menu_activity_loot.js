/* Loot presentation from the active corpse or chest claim. */
const MenuActivityLoot = (() => {
  const { queryDisclosure } = typeof module !== 'undefined' && module.exports ? require('./query_feedback') : QueryFeedback;
  const pages = [
    { id:'loot.cache', title:'An old chest', family:'inventory', entryPoints:['cache'], states:['collected'],
      fixtures:['loot.surface-cache'], actions:[] },
    { id:'loot.lock', title:'A locked container', family:'activity', entryPoints:['cache', 'dcache'],
      states:['ready', 'blocked'], fixtures:['loot.trapped-cache'],
      actions:[{ id:'loot.unlock', label:'Open the lock', role:'primary', command:'loot.unlock' }] },
    { id: 'loot', title: 'Loot', family: 'inventory', workspace: true, entryPoints: ['corpse', 'combat.victory'],
      states: ['ready', 'empty', 'full'], fixtures: ['loot.corpse', 'loot.overflow'],
      actions: [
        { id: 'loot.inspect', label: 'Inspect', role: 'secondary', command: 'loot.inspect', destination: 'loot.item' },
        { id: 'loot.take', label: 'Take', role: 'secondary', command: 'loot.take' },
        { id: 'loot.takeAll', label: 'Take all', role: 'primary', command: 'loot.takeAll' }
      ] },
    { id: 'loot.item', title: 'Loot item', family: 'inventory', workspace: true, entryPoints: ['loot.inspect'],
      states: ['ready', 'full'], fixtures: ['loot.gear'],
      actions: [{ id: 'loot.take', label: 'Take', role: 'primary', command: 'loot.take' }] }
  ];

  function readLoot({ contextId, title, revision, parts, receipt, comparison, victoryPower, expired }, index) {
    if (contextId == null) return null;
    if (index != null) {
      const item = parts[index];
      if (!item || item.taken || !item.inspect) return null;
      return { contextId, title: item.label, details: item.details, layout: 'side-sheet',
        equipment: item.equipment, workspaceId: item.equipment ? JSON.stringify([contextId, index]) : undefined,
        actions: [{ id: 'loot.take', target: index, revision, reason: item.takeReason }] };
    }
    const rows = parts.flatMap((part, index) => part.taken ? [] : [{
      label: part.label, icon: part.icon, coinAmount: part.coinAmount, count: part.count, note: part.weight,
      action: { id: part.inspect ? 'loot.inspect' : 'loot.take', target: index, revision,
        reason: part.inspect ? undefined : part.takeReason }
    }]);
    return {
      contextId, title, details: receipt, listKind: 'inventory', rows, surface: 'loot', layout: 'side-sheet',
      workspaceId: comparison || victoryPower != null ? contextId : undefined,
      message: rows.length ? undefined : 'Nothing on it.',
      actions: rows.length ? [{ id: 'loot.takeAll', revision, label: 'Take all', reason: expired ? 'This loot has expired.' : undefined }] : []
    };
  }

  function feedbackWorkspace(id, victory, { collapseForLoot = false } = {}) {
    let node, review;
    return {
      id: 'loot.feedback:' + id,
      mount(slot) {
        const document = slot.ownerDocument;
        node = document.createElement('section');
        const model = victory.comparison;
        const percent = Math.round(Math.max(0, Math.min(1, victory.power ?? 0)) * 100);
        node.setAttribute('aria-label', model?.solution ? 'Query comparison' : 'Query feedback');
        const power = document.createElement('p');
        power.className = 'query-power';
        const tier=victory.attackTier||0;
        const share=victory.xpShare;
        const damage=Math.round(percent*(1-tier*.05));
        power.textContent = tier||share<1
          ? [(tier?'Assist '+tier+' · ':'')+damage+'% damage',share<1?Math.round(100*share)+'% kill XP (rounded)':''].filter(Boolean).join(' · ')
          : percent + '% power · ' + (victory.note || (percent === 100 ? 'Full strength' : percent ? 'Reduced strength' : 'No useful effect'));
        const meter = document.createElement('meter');
        meter.min = 0;
        meter.max = 100;
        meter.value = damage;
        meter.setAttribute('aria-label', tier?'Attack damage':'Query power');
        // Combat Details already opened the review. Only corpse loot needs a toggle.
        if (collapseForLoot) {
          review = document.createElement('details');
          review.className = 'loot-sql-review';
          const toggle = document.createElement('summary');
          const grade = victory.grade;
          toggle.textContent = grade === 'correct' ? '✓ SQL correct' :
            grade === 'wrong' ? '× SQL incorrect' :
            grade === 'close' || grade === 'partial' ? '◐ Partial SQL' : 'SQL feedback';
          review.append(toggle);
          node.append(review);
        }
        const content = review ?? node;
        content.append(power, meter);
        if (model) {
          const explanation = document.createElement('p');
          explanation.textContent = model.error || model.message || '';
          if (explanation.textContent) content.append(explanation);
          content.append(queryDisclosure(document, model, victory.compareOpen));
          if (model.counts) {
            const counts = document.createElement('p');
            counts.textContent = model.counts;
            content.append(counts);
          }
        }
        slot.append(node);
      },
      reviewSlot: () => review,
      suspend() {},
      resume() {},
      requestExit: () => ({ status: 'allow' }),
      dispose() { node?.remove(); }
    };
  }

  return { pages, readLoot, feedbackWorkspace, queryDisclosure };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityLoot;
