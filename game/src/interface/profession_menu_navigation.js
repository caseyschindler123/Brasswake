const ProfessionMenuNavigation = (() => {
  function capture(container, control) {
    return {scroll: container?.scrollTop || 0, focusKey: control?.dataset.focusKey};
  }

  function restore(container, {scroll = 0, focusKey} = {}) {
    if (!container) return;
    const target = focusKey && [...container.querySelectorAll('[data-focus-key]')]
      .find(node => node.dataset.focusKey === focusKey && !node.disabled);
    (target || container.querySelector('[data-profession-focus]'))?.focus({preventScroll: true});
    container.scrollTop = scroll;
  }

  function create() {
    let scope = null;
    let frames = [];
    function clear() {
      scope = null;
      frames = [];
    }
    function current(actor, world) {
      if (scope?.actor !== actor || scope?.world !== world) clear();
      return frames.at(-1);
    }
    return {
      begin(actor, world, origin, kitId) {
        scope = {actor, world, origin};
        frames = [{kitId}];
        return frames[0];
      },
      current,
      origin: () => scope?.origin,
      push(actor, world, changes, view) {
        const active = current(actor, world);
        if (!active) return;
        active.view = view;
        const next = {...active, ...changes, view: undefined};
        frames.push(next);
        return next;
      },
      back(actor, world) {
        if (!current(actor, world) || frames.length < 2) return;
        frames.pop();
        return frames.at(-1);
      },
      clear
    };
  }

  return {capture, restore, create};
})();
if (typeof module !== 'undefined') module.exports = ProfessionMenuNavigation;
