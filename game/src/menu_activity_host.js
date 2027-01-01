/* Scope and command validation for activities presented by the shared shell. */
const MenuActivityHost = (() => {
  const Dungeon = typeof module !== 'undefined' && module.exports
    ? require('./menu_activity_dungeon') : MenuActivityDungeon;
  const Dojo = typeof module !== 'undefined' && module.exports
    ? require('./menu_activity_dojo') : MenuActivityDojo;
  const Boats = typeof module !== 'undefined' && module.exports
    ? require('./menu_activity_boats') : MenuActivityBoats;
  const Fishing = typeof module !== 'undefined' && module.exports
    ? require('./menu_activity_fishing') : MenuActivityFishing;
  const Games = typeof module !== 'undefined' && module.exports
    ? require('./menu_activity_games') : MenuActivityGames;
  const Loot = typeof module !== 'undefined' && module.exports ? require('./menu_activity_loot') : MenuActivityLoot;
  const Combat = typeof module !== 'undefined' && module.exports
    ? require('./menu_activity_combat') : MenuActivityCombat;
  const Curriculum = typeof module !== 'undefined' && module.exports
    ? require('./profession_curriculum') : ProfessionCurriculum;
  const rejected = reason => ({ status: 'rejected', reason });
  const scopeKeys = ['actorId', 'worldId', 'sessionId'];

  function create(host) {
    const definitions = new Map([...Dungeon.pages, ...Dojo.pages, ...Boats.pages, ...Fishing.pages, ...Games.pages, ...Loot.pages, ...Combat.pages, ...Curriculum.pages].map(page => [page.id, page]));
    const shell = () => host.shell();
    const sameScope = (left, right) => scopeKeys.every(key => left[key] === right[key]);

    function read(entry) {
      if (!entry || !sameScope(entry, host.scope())) return null;
      const definition = definitions.get(entry.pageId);
      if (!definition) return null;
      const facts = host.readers[entry.pageId]?.(entry.params?.subject, entry);
      if (!facts || facts.contextId !== entry.params.contextId) return null;
      if (facts.workspaceId != null && !host.workspaces?.[entry.pageId]) return null;
      return { definition, facts };
    }

    function actionTarget(facts, action) {
      return JSON.stringify([facts.contextId, action.id, action.target, action.revision]);
    }

    let roulette;
    function rouletteWorkspace(entry, facts) {
      const id = 'roulette:' + entry.instanceId;
      if (roulette?.id !== id) {
        const workspace = Games.wheelWorkspace(id, {
          activate(actionId, target, turn) {
            const offer = liveOffer(entry);
            const action = offer?.facts.actions.find(candidate =>
              candidate.id === actionId && candidate.target === target && candidate.revision === turn);
            if (!action) return;
            const result = dispatch(actionId, actionTarget(offer.facts, action), entry);
            if (result?.reason) host.feedback?.(result.reason);
            if (liveOffer(entry)) shell().refresh();
          },
          finish(turn) {
            if (!read(entry) || !host.finishRoulette(entry.params.subject, turn)) return;
            if (liveOffer(entry)) shell().refresh();
          }
        });
        roulette = workspace;
      }
      roulette.update(facts.roulette);
      return roulette;
    }

    function rouletteTouchBinding(entry) {
      if (entry?.pageId !== 'games.wheel' || roulette?.id !== 'roulette:' + entry.instanceId) return null;
      const offer = liveOffer(entry);
      if (!offer?.facts.roulette || offer.current.section !== entry.section) return null;
      return roulette.touchInput(offer.facts.roulette);
    }

    function inputSurface(entry) {
      const binding = rouletteTouchBinding(entry);
      if (!binding) return null;
      return {
        surface: binding.surface, identity: binding.identity, input: 'native',
        replayTouchControl(active, button) {
          if (active?.instanceId !== entry.instanceId || active.section !== entry.section) return false;
          const live = rouletteTouchBinding(active);
          return live?.identity === binding.identity && live.surface === binding.surface && live.accepts(button);
        }
      };
    }

    function view(entry) {
      const data = read(entry);
      if (!data) return { message: 'This activity is no longer available.' };
      const { definition, facts } = data;
      const actions = (facts.actions ?? []).flatMap(action => {
        if (facts.roulette && action.id !== 'games.wheelSpin') return [];
        const declared = definition.actions.find(candidate => candidate.id === action.id);
        if (!declared) return [];
        return [{ id: declared.id, targetId: actionTarget(facts, action),
          label: action.label ?? declared.label, role: declared.role, enabled: !action.reason, reason: action.reason,
          ...(facts.surface === 'poker-table' ? { tableAction: action.tableAction } : {}) }];
      });
      const rows = facts.rows?.filter(row => row.action).map(({ action, ...row }) => ({
        ...row, id: actionTarget(facts, action), actionId: action.id,
        enabled: !action.reason, reason: action.reason
      }));
      const report = facts.rows?.filter(row => !row.action)
        .map(row => [row.group, row.label, row.note].filter(Boolean).join(' · '));
      const dojoSheet = Dojo.isConversation(entry.pageId, facts);
      return { title: facts.title, layout: dojoSheet ? 'sheet' : facts.layout,
        surface: dojoSheet ? 'conversation' : facts.surface, tableHeader: facts.tableHeader, balance: facts.balance, detailAmount: facts.detailAmount,
        summary: facts.summary, message: facts.message, rows, listKind: facts.listKind,
        ...(facts.cargoGrid ? {inventory:{layout:'grid',groups:[{id:'contents',label:facts.cargoGrid,
          rowIds:rows.map(row=>row.id),fillVisible:true,emptyLimit:12}]}} : {}),
        details: [facts.details, ...(report ?? [])].filter(Boolean).join('\n'),
        workspace: facts.roulette ? rouletteWorkspace(entry, facts)
          : facts.workspaceId == null ? undefined : host.workspaces?.[entry.pageId]?.(facts.workspaceId, facts),
        ...(facts.actionLayout === 'choices' ? { actionLayout: 'choices', actions }
          : { dock: actions.length ? { actions } : undefined }) };
    }

    function liveOffer(entry) {
      const current = shell().current();
      if (!entry || !current || current.instanceId !== entry.instanceId || current.pageId !== entry.pageId ||
          !sameScope(current, entry)) return null;
      const data = read(current);
      return data ? { ...data, current } : null;
    }

    const offeredActions = facts => [
      ...(facts.actions ?? []), ...(facts.rows ?? []).flatMap(row => row.action ? [row.action] : [])
    ];

    function targetFor(entry, id, target) {
      const offer = liveOffer(entry);
      if (!offer?.definition.actions.some(candidate => candidate.id === id)) return null;
      const matches = offeredActions(offer.facts).filter(action =>
        action.id === id && Object.is(action.target, target));
      return matches.length === 1 && !matches[0].reason ? actionTarget(offer.facts, matches[0]) : null;
    }

    function dispatch(id, target, entry) {
      const data = liveOffer(entry);
      if (!data) return rejected('This activity is no longer available.');
      const declared = data.definition.actions.find(candidate => candidate.id === id);
      const offered = offeredActions(data.facts).find(action =>
        action.id === id && actionTarget(data.facts, action) === target);
      if (!declared || !offered || offered.reason) {
        return rejected(offered?.reason ?? 'This action is no longer available.');
      }
      const command = host.commands[declared.command];
      return command ? command(data.current.params.subject, offered.revision, offered.target) : rejected('This action is unavailable.');
    }

    function open(pageId, subject, contextual = false, section) {
      if (!definitions.has(pageId)) return rejected('Unknown activity.');
      const facts = host.readers[pageId]?.(subject, { section });
      if (!facts || facts.contextId == null) return rejected('This activity is no longer available.');
      const entry = { pageId, ...(section ? { section } : {}), params: { subject, contextId: facts.contextId } };
      return contextual && shell().current() ? shell().push(entry) : shell().open(entry);
    }

    const pages = [...definitions.values()].map(({ workspace, guarded, sections = [], ...page }) => ({
      ...page, owner: 'J', availability: entry => Boolean(read(entry)), provider: view,
      sections, inputMode: workspace ? 'workspace' : 'menu',
      exitPolicy: guarded ? { close: 'guarded', guard: (entry, request) =>
        host.requestExit?.[entry.pageId]?.(entry.params.subject, request) ??
          { status: 'blocked', reason: 'Finish this activity before leaving.' } } : { close: 'scene' },
      slots: workspace ? ['details', 'dock', 'workspace'] : ['details', 'dock']
    }));
    return { open, targetFor, inputSurface, providers: [{ create: () => ({ pages, view, dispatch,
      discard: (entry, details) => host.discard?.[entry.pageId]?.(entry.params.subject, details, entry)
    }) }] };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityHost;
