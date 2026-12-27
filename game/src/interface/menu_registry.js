/* Declarations shared by the build audit and the runtime menu shell. */
const MenuRegistry = (() => {
  const families = new Set(['merchant', 'inventory', 'report', 'directory', 'fieldGuide', 'character', 'activity']);
  const inputModes = new Set(['menu', 'workspace']);
  const roles = new Set(['primary', 'secondary', 'destructive', 'section']);
  const slots = new Set(['details', 'dock', 'workspace']);

  function requireValue(condition, message) {
    if (!condition) throw new TypeError(message);
  }

  const isId = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(value);
  const isLabel = value => typeof value === 'string' && value.trim().length > 0;
  const fields = (record, allowed) => record && typeof record === 'object' &&
    Object.keys(record).every(key => allowed.includes(key));
  const references = (list, name, key = value => value) => {
    requireValue(Array.isArray(list), name + ' must be an array');
    const ids = list.map(key);
    requireValue(ids.every(isId), name + ' requires stable IDs');
    requireValue(new Set(ids).size === ids.length, name + ' contains duplicate IDs');
    return ids;
  };

  function create() {
    const pages = new Map();

    function register(page) {
      requireValue(fields(page, ['id', 'owner', 'family', 'title', 'entryPoints', 'sections', 'defaultSection', 'availability',
        'provider', 'actions', 'inputMode', 'exitPolicy', 'states', 'fixtures', 'slots']), 'Unknown page field');
      requireValue(isId(page.id) && isId(page.owner), 'Page requires a stable ID and owner');
      const prefix = page.id + ' ';
      requireValue(!pages.has(page.id), prefix + 'is already registered');
      requireValue(families.has(page.family) && isLabel(page.title), prefix + 'requires a family and title');
      requireValue(typeof page.provider === 'function' && typeof page.availability === 'function',
        prefix + 'requires provider and availability functions');
      requireValue(inputModes.has(page.inputMode), prefix + 'has an unknown input mode');
      const exits = page.exitPolicy;
      requireValue(fields(exits, ['close', 'guard']) && ['scene', 'guarded'].includes(exits.close) &&
        (exits.close === 'guarded' ? typeof exits.guard === 'function' : exits.guard === undefined),
      prefix + 'requires a scene or guarded exit');

      const entries = references(page.entryPoints, prefix + 'entry points');
      const states = references(page.states, prefix + 'states');
      const fixtures = references(page.fixtures, prefix + 'fixtures');
      requireValue(entries.length && states.length && fixtures.length, prefix + 'requires entries, states and fixtures');
      const pageSlots = references(page.slots ?? [], prefix + 'slots');
      requireValue(pageSlots.every(slot => slots.has(slot)), prefix + 'declares an unknown slot');
      requireValue(pageSlots.includes('workspace') === (page.inputMode === 'workspace'),
        prefix + 'workspace slot and input mode must agree');

      references(page.sections, prefix + 'sections', section => section?.id);
      requireValue(page.defaultSection === undefined || page.sections.some(section => section.id === page.defaultSection),
        prefix + 'defaults to an unknown section');
      for (const section of page.sections) {
        requireValue(fields(section, ['id', 'label', 'actionId']) && isLabel(section.label) && isId(section.actionId),
          prefix + 'section requires a label and action');
      }
      references(page.actions, prefix + 'actions', action => action?.id);
      for (const action of page.actions) {
        requireValue(fields(action, ['id', 'label', 'role', 'command', 'destination']) &&
          isLabel(action.label) && roles.has(action.role) && isId(action.command),
        prefix + 'action requires a label, role and command ID');
        requireValue(action.destination === undefined || isId(action.destination), prefix + 'has an invalid destination ID');
      }
      for (const section of page.sections) {
        requireValue(page.actions.some(action => action.id === section.actionId && action.role === 'section'),
          prefix + 'section references a missing section action');
      }
      const record = Object.freeze({
        ...page, exitPolicy: Object.freeze({ ...exits }),
        entryPoints: Object.freeze(entries), states: Object.freeze(states),
        fixtures: Object.freeze(fixtures), slots: Object.freeze(pageSlots),
        sections: Object.freeze(page.sections.map(section => Object.freeze({ ...section }))),
        actions: Object.freeze(page.actions.map(action => Object.freeze({ ...action })))
      });
      pages.set(record.id, record);
      return record;
    }

    function validate() {
      for (const page of pages.values()) {
        for (const action of page.actions) {
          requireValue(action.destination === undefined || pages.has(action.destination),
            page.id + ' action ' + action.id + ' targets unknown page ' + action.destination);
        }
      }
    }

    return { register, validate, get: id => pages.get(id), list: () => [...pages.values()] };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuRegistry;
