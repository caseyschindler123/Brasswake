/* Production provider composition. Game-owned state enters through host adapters. */
const MenuManifest = (() => {
  function create({ market, places, player, activity, session, shop }, modules = {
    MenuMarket, MenuBag, MenuLedger,
    MenuShop: typeof MenuShop === 'undefined' ? undefined : MenuShop,
    MenuSession: typeof MenuSession === 'undefined' ? undefined : MenuSession
  }) {
    return [
      { create: () => modules.MenuMarket.create(market) },
      ...places.providers,
      { create: () => ({ ...modules.MenuBag.create(player.host), discard: player.disposeFrame }) },
      { create: () => ({ ...modules.MenuLedger.create(player.host), discard: (entry, details) => {
        // The player host retains Ledger workspaces through section switches.
        if (details.reason !== 'section') player.disposeFrame(entry);
      } }) },
      player.journal,
      ...(player.character ? [player.character] : []),
      ...(market.providers ?? (shop ? [{ create: () => modules.MenuShop.create(shop) }] : [])),
      ...(activity?.providers ?? []),
      ...(session ? [{ create: () => ({
        ...modules.MenuSession.create(session.host),
        dispatchSection: (section, entry) => entry.pageId === 'start.world'
          ? session.selectWorld?.(section, entry) : undefined
      }) }] : [])
    ];
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuManifest;
