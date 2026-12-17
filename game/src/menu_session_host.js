/* Bounds session commands to the current menu and game scope. */
const MenuSessionHost = (() => {
  const scopeKeys = ['actorId', 'worldId', 'sessionId'];
  const sameScope = (a, b) => !!a && !!b && scopeKeys.every(key => a[key] === b[key]);

  function create(game, views = MenuSessionViews, schedule = setTimeout) {
    const available = entry => sameScope(entry, game.scope()) &&
      game.available(entry.pageId, entry.params ?? {});
    function current(entry) {
      const active = game.current();
      return sameScope(entry, active) && available(entry) && active.instanceId === entry.instanceId &&
        active.pageId === entry.pageId && active.section === entry.section;
    }
    const checked = (entry, run) => current(entry) ? run() :
      { status: 'rejected', reason: 'This menu changed. Open it again.' };
    function scheduleChampion() {
      const source = game.scope();
      if (!source?.actorId || !game.claimChampion()) return;
      function present() {
        if (!sameScope(source, game.scope())) return;
        if (game.openChampion().status === 'blocked') schedule(present, 250);
      }
      schedule(present, 500);
    }

    return {
      scheduleChampion,
      host: {
        available,
        isCurrent: current,
        read: entry => available(entry) ? views.view(entry.pageId, game.read(entry.pageId, entry.params ?? {})) : null,
        route: (intent, entry) => checked(entry, () => game.route(intent, entry)),
        execute: (command, entry) => checked(entry, () => game.execute(command, entry)),
        changed: entry => { if (current(entry)) game.refresh?.(entry); },
        preview: (...args) => game.preview?.(...args)
      }
    };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSessionHost;
