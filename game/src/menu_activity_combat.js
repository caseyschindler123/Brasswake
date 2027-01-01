/* Query routes share the live fight's state and the existing SQL workspace. */
const MenuActivityCombat = (() => {
  const button = (id, label, role = 'secondary', destination) => ({
    id, label, role, command: id, ...(destination ? { destination } : {})
  });
  const help = button('combat.help', 'Query help', 'secondary', 'combat.help');
  const show = button('combat.answer', 'Show answer', 'secondary', 'combat.answer');
  const submit = button('combat.submit', 'Run query', 'primary');
  const finish = button('combat.finish', 'Continue', 'primary');

  const pages = [
    { id:'combat.readiness', title:'Combat readiness', family:'fieldGuide', entryPoints:['mon', 'keeper'],
      states:['dojo-lesson', 'first-day', 'starter-cellar'], fixtures:['combat.readiness'], actions:[] },
    { id: 'combat', title: 'Combat', family: 'activity', workspace: true, guarded: true,
      entryPoints: ['combat.query', 'combat.action'], states: ['choose', 'prompt', 'escape', 'after', 'over'],
      fixtures: ['combat.live', 'combat.stealing'],
      actions: [
        button('combat.choose', 'Choose action', 'primary'), button('combat.utility','Support action'),
        button('combat.backstab','Backstab'), button('combat.draught','Use healing draught'),
        button('combat.scroll','Toggle prepared scroll'), help, show, button('combat.assist','Assist'), submit,
        button('combat.flee', 'Flee', 'destructive'), button('combat.prize', 'Choose target'), finish] },
    { id: 'combat.help', title: 'Query help', family: 'fieldGuide', entryPoints: ['combat.help'],
      states: ['ready'], fixtures: ['combat.help'], actions: [
        button('combat.hint', 'Hint'), button('combat.tip', 'Question tip'), button('combat.teacher', 'Mark teacher')
      ] },
    { id: 'combat.answer', title: 'Show answer', family: 'activity', entryPoints: ['combat.answer'],
      states: ['ready', 'busy'], fixtures: ['combat.answer'],
      actions: [button('combat.confirmAnswer', 'Show answer', 'destructive')] },
    { id: 'combat.details', title: 'Combat result', family: 'report', workspace: true, guarded: true, entryPoints: ['combat.result'],
      states: ['ready', 'defeat'], fixtures: ['combat.result'], actions: [finish] }
  ];

  function readFight(pageId, { contextId, revision, stage, title, question, helpText, answerConsequence, result, workspaceId,
    options = [], helpTopics = [], helpTip, helpActions = [], prizes = [], selection, submitLabel, feedbackId, finishLabel, assistAvailable, shownAnswer, answerRevealed, busy, canFlee, fleeLabel }) {
    if (contextId == null) return null;
    const facts = { contextId, title };
    const action = (id, label, target, reason) => ({ id, label, target, reason, revision });
    if (pageId === 'combat.help') {
      if (!helpText || stage !== 'prompt') return null;
      return {
        contextId, summary: helpText, listKind: 'catalogue',
        rows: [
          ...(helpTip ? [{ label: 'Question tip · assisted practice', action: action('combat.tip') }] : []),
          ...helpTopics.map(row => ({ ...row, action: { ...row.action, revision } }))
        ],
        actions: helpActions.map(option => action(option.id, option.label, option.target, option.reason))
      };
    }
    if (pageId === 'combat.answer') return stage === 'prompt' && !shownAnswer ? {
      contextId, details: answerConsequence,
      actions: [action('combat.confirmAnswer', undefined, undefined, busy ? 'The query is still running.' : undefined)]
    } : null;
    if (pageId === 'combat.details') return result ? {
      ...facts, title: 'Last action', details: result, workspaceId: feedbackId, actions: [action('combat.finish', finishLabel)]
    } : null;
    if (pageId !== 'combat') return null;
    if (stage === 'escape') return { ...facts, message: 'The foe can respond while you pull away.' };
    if (stage === 'after' || stage === 'over') return { ...facts, details: result, actions: [action('combat.finish')] };
    if (stage === 'choose') return { ...facts, actions: [
      ...options.map(option => action('combat.choose', option.label, option.id, option.reason)),
      ...(canFlee ? [action('combat.flee', fleeLabel)] : [])
    ] };
    if (stage !== 'prompt' || workspaceId == null) return null;
    return {
      ...facts, surface: 'workbench', workspaceId, message: answerRevealed ? 'Shown answer · no practice' : selection, details: question,
      actions: [
        ...(helpText ? [action('combat.help')] : []),
        ...(assistAvailable ? [action('combat.assist')] : !shownAnswer && answerConsequence ? [action('combat.answer')] : []),
        ...prizes.map(option => action('combat.prize', option.label, option.id, option.reason)),
        action('combat.submit', submitLabel, undefined, busy ? 'The query is still running.' : undefined)
      ]
    };
  }

  function battleWorkspace(id, read) {
    let root;
    function update() {
      if (!root) return;
      const { health = [], resources = [], log = [] } = read();
      const doc = root.ownerDocument;
      const stats = doc.createElement('div');
      stats.className = 'battle-status';
      for (const { label,value,max } of health) {
        const item = doc.createElement('label');
        item.className = 'battle-health';
        item.textContent = label+' · '+value+' / '+max+' ';
        const meter = doc.createElement('meter');
        meter.setAttribute('aria-label',label);
        meter.min = 0;
        meter.max = max;
        meter.value = value;
        item.append(meter);
        stats.append(item);
      }
      if (resources.length) {
        const status = doc.createElement('p');
        status.className = 'combat-resources';
        status.textContent = resources.join(' · ');
        stats.append(status);
      }
      const exchanges = doc.createElement('div');
      exchanges.className = 'swings';
      exchanges.setAttribute('role','log');
      for (const {kind,text} of log) {
        const entry = doc.createElement('span');
        entry.className = 'sw '+kind;
        entry.textContent = text;
        exchanges.append(entry);
      }
      root.replaceChildren(stats,exchanges);
    }
    return {
      id,
      mount(slot) {
        root = slot.ownerDocument.createElement('section');
        root.setAttribute('aria-label','Encounter status');
        slot.append(root);
        update();
      },
      update,
      suspend() {},
      resume: update,
      requestExit: () => ({status:'allow'}),
      dispose() { root?.remove(); root = undefined; }
    };
  }

  function queryWorkspace(id, session) {
    const Workbench = typeof module !== 'undefined' && module.exports ? require('./menu_sql_workbench') : MenuSqlWorkbench;
    // A practice action has its own guarded submit button, with the same
    // editor, reference tabs, motion, keyboard and field as a combat turn.
    const practice=!!session.submitControl;
    return Workbench.create(practice?id:'combat-query:' + id, {
      ...session, className:'activity-combat-query',
      label:practice?session.label:'Combat SQL workbench',
      submitAction:practice?undefined:'combat.submit'
    });
  }

  return { pages, readFight, battleWorkspace, queryWorkspace };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityCombat;
