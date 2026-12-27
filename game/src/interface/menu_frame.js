/* Shared presentation and menu action inputs. Persistent changes belong to the game dispatcher. */
const MenuFrame = (() => {
  function header(title, escape, back = '') {
    return `<header class="menu-frame-header">${back}<h2 id="menu-frame-title">${escape(title)}</h2></header>`;
  }

  function back(label, command) {
    return `<button type="button" class="menu-back" aria-label="${label}" title="${label}" ${command}><span aria-hidden="true">←</span></button>`;
  }

  function gearDrop(source, target) {
    if (!source || !target) return null;
    if (source.worn) {
      return target.kind === 'bag' ? { action: 'unequip', data: { s: source.slot, id: source.id } } : null;
    }
    if (target.kind === 'character' || (target.kind === 'slot' && target.slot === source.slot)) {
      return { action: 'equip', data: { id: source.id } };
    }
    return null;
  }

  function workingDraftKey(world, actor, tab, item) {
    return JSON.stringify([world, actor, tab, item || null]);
  }

  return { header, back, gearDrop, workingDraftKey };
})();
