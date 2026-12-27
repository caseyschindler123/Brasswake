/* Conditional actor menu contributions. The host owns live contact checks and effects. */
const MenuServices = (() => {
  const fishHosts = new Set(['boatseller', 'farmmarket', 'stallkeep', 'shopkeep']);
  const curriculumHosts = new Set(['farmnursery', 'stallkeep', 'farmmarket', 'bench', 'healer',
    'specialist', 'cartographer', 'master', 'student', 'odalys']);
  const offer = (id, label, sectionId, icon) => ({ id, label, sectionId, icon, role: 'secondary' });
  const oats = offer('reidoats', 'Show your oats to the baker', 'quest', 'book_craft');
  const brew = offer('reidbrew', 'Brew with the workshop’s supplies', 'quest', 'draught');
  const fish = offer('fishcounteroffer', 'Fish market', 'services', 'fish');
  const sponsored = offer('ordersponsorbench', 'Issued workshop order', 'jobs', 'scroll');
  const curriculum = offer('curriculum', 'Profession lessons and jobs', 'learn', 'book_craft');
  const inspection = offer('orderinspect', 'Inspect for your order', 'jobs', 'scroll');
  const quest = offer('townquest', 'Town quest', 'quest', 'scroll');
  const talk = offer('town-talk', 'Talk', 'talk');

  const scope = context => context && [context.worldId, context.characterId,
    context.actorId, context.contactId];
  const validScope = context => scope(context)?.every(id => typeof id === 'string' && id.length);
  const sameScope = (a, b) => validScope(a) && validScope(b) &&
    scope(a).every((id, index) => id === scope(b)[index]);
  const declaration = ({ id, label, role }) => ({ id, label, role, command: id });
  const rejected = reason => ({ status: 'rejected', reason });

  function collect(context) {
    if (!validScope(context) || !context.reachable || !context.serviceOpen) return [];
    const { kind, region, reid, sponsoredOrderId, inspectionId, townQuest } = context;
    const actions = [];
    const seen = new Set();
    function add(definition, subject = '', label = definition.label) {
      const targetId = JSON.stringify([...scope(context), definition.id, subject]);
      if (seen.has(targetId)) return;
      seen.add(targetId);
      const action = { ...declaration(definition), label, icon: definition.icon, targetId, enabled: true };
      actions.push({ sectionId: definition.sectionId, action });
    }

    if (kind === 'npc' && townQuest) {
      const label = townQuest.phase === 'worked' && townQuest.title
        ? 'Report back · ' + townQuest.title : townQuest.title || townQuest.label;
      add(quest, [townQuest.id, townQuest.phase], label);
    }
    if (context.lessonBench && reid?.active === 'tonic') add(brew, 'tonic');
    if (kind === 'farmmarket' && region === 1 && reid?.active === 'oats' && reid.gathered) add(oats, 'oats');
    if (fishHosts.has(kind)) add(fish, 'catch');
    if (curriculumHosts.has(kind) && context.curriculumEligible) add(curriculum);
    if (kind === 'bench' && sponsoredOrderId) add(sponsored, sponsoredOrderId);
    if (inspectionId) add(inspection, inspectionId);
    for (const option of context.talkOptions ?? []) add(talk, option.id, option.label);
    return actions;
  }

  // A supplies live snapshots and delegates commands to the existing interaction owners.
  // D/H use the same collect and activate paths through the host's services API.
  function current(host, entry) {
    const live = host.serviceContext(entry);
    return sameScope(entry, live) && live.reachable && live.serviceOpen ? live : null;
  }

  function perform(host, entry, targetId, expectedActionId) {
    const live = current(host, entry);
    const action = collect(live).find(item => item.action.targetId === targetId)?.action;
    if (!action || (expectedActionId !== undefined && action.id !== expectedActionId)) {
      return rejected('This option is no longer available.');
    }
    return host.runService(action.command, live, JSON.parse(action.targetId).at(-1));
  }

  function create(host) {
    function view(entry) {
      const live = current(host, entry);
      if (!live) return { title: 'Town conversation', message: 'Speak to the townsfolk again.' };
      return {
        title: live.actorName, subtitle: live.actorRole, summary: live.dialogue,
        actionLayout: 'choices', actions: collect(live).map(item => item.action)
      };
    }

    function dispatch(actionId, targetId, entry) {
      return perform(host, entry, targetId, actionId);
    }

    const pages = [{
      id: 'dialogue.town', owner: 'G', family: 'directory', title: 'Town conversation',
      entryPoints: ['npc'], sections: [], availability: entry => current(host, entry)?.kind === 'npc',
      provider: view, actions: [quest, brew, oats, fish, curriculum, sponsored, inspection, talk].map(declaration),
      inputMode: 'menu', exitPolicy: { close: 'scene' },
      states: ['first', 'repeat', 'quest', 'working', 'report', 'complete', 'unavailable'],
      fixtures: ['town-first-meeting', 'town-quest-before', 'town-quest-after'], slots: []
    }];

    return { pages, view, dispatch, collect, activate: (entry, targetId) => perform(host, entry, targetId) };
  }

  // Context can carry the two adapters when called without a provider instance.
  function activate(context, actionId) {
    return perform(context, context, actionId);
  }

  return { create, collect, activate };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuServices;
