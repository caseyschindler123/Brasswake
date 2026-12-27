/* Project criminal warrants and live encounters through the registered menu shell. */
const MenuBounty = (() => {
  const action = (id, label, role = 'secondary', destination) => ({
    id: 'bounty.' + id, label, role, command: 'bounty.' + id, ...(destination ? {destination} : {})
  });
  const section = action('section', 'Bounty filter', 'section');
  const sections = [
    ['all', 'All bounties'],
    ['thieves', 'Thieves'],
    ['criminals', 'Criminals and bandits'],
    ['murderers', 'Murderers'],
    ['active', 'My active bounty']
  ].map(([id,label]) => ({id,label,actionId:section.id}));
  const review = action('review','View warrant','secondary','bounty.dossier');
  const accept = action('accept','Accept bounty','primary');
  const drop = action('drop','Drop bounty');
  const ask = action('ask','Ask about bounty');
  const talk = action('talk','Talk');
  const snoop = action('snoop','Snoop');
  const pay = action('pay','Pay in full','primary');
  const offer = action('offer','Offer carried gold','primary');
  const refuse = action('refuse','Refuse');
  const flee = action('flee','Attempt to flee');
  const attack = action('attack','Attack');
  const cancel = action('cancel','Cancel');
  const board = action('board','Bounty board','secondary','bounty.board');
  const pursue = action('pursue','Pursue');
  const stop = action('stop','Stop pursuit');
  const call = action('call','Call the watch');
  const rejected = reason => ({status:'rejected',changes:[],reason});

  function create(host) {
    const base = {
      owner:'F', family:'directory', inputMode:'menu', sections:[],
      availability: entry => !!host.read(entry),
      exitPolicy:{close:'scene'}, provider:view
    };
    const pages = [
      { ...base, id:'bounty.board', title:'Bounty board', entryPoints:['bounty.board','bountyboard'],
        states:['active','available','empty'], fixtures:['bounty.board'],
        sections, defaultSection:'all', actions:[section,review] },
      { ...base, id:'bounty.dossier', title:'Bounty dossier', entryPoints:['bounty.review','bounty.active'],
        states:['active','available','settled'], fixtures:['bounty.dossier'],
        slots:['details','dock'], actions:[accept,drop,ask] },
      { ...base, id:'bounty.inspect', title:'Inspect traveler', entryPoints:['bounty.inspect'],
        states:['peaceful','hostile','protected'], fixtures:['bounty.inspect'],
        slots:['details','dock'], actions:[board,ask,talk,snoop,attack,pursue,stop,call,cancel] },
      { ...base, id:'bounty.shakedown', title:'Bandit demand', family:'activity', entryPoints:['bounty.shakedown'],
        states:['full','partial','none'], fixtures:['bounty.shakedown'],
        exitPolicy:{close:'guarded', guard:() => ({status:'block',reason:'Choose how to answer the bandit.'})},
        slots:['details','dock'], actions:[pay,offer,refuse,flee,attack] }
    ];

    function boardRows(model, filter) {
      return (model.rows ?? []).filter(row => filter === 'all' ||
        (filter === 'active' ? row.active : row.category === filter));
    }

    function view(entry) {
      const model = host.read(entry);
      if (!model) return {message:'This information is unavailable.'};
      const shared = { title:model.title, subtitle:model.subtitle, summary:model.summary,
        details:model.details, portrait:model.portrait, message:model.message };
      if (entry.pageId === 'bounty.board') {
        const filter = entry.section ?? 'all';
        const rows = boardRows(model,filter).map(row => ({
          id:String(row.id), label:row.name, note:[row.subtitle,row.note].filter(Boolean).join(' · '),
          accessibleLabel:'View warrant for '+row.name, icon:row.icon, actionId:review.id
        }));
        return {...shared, section:filter, listKind:'catalogue', rows,
          message:shared.message || (!rows.length ? 'No bounties in this list.' : undefined)};
      }
      const declarations = pages.find(page => page.id === entry.pageId)?.actions ?? [];
      const actions = (model.actions ?? []).filter(button => declarations.some(item => item.id === button.id))
        .map(button => ({id:button.id, targetId:actionTarget(button), label:button.label,
          enabled:!button.reason, reason:button.reason,
          primary:declarations.find(item => item.id === button.id).role === 'primary'}));
      const shakedown = entry.pageId === 'bounty.shakedown';
      return {...shared, layout:shakedown?'sheet':undefined, surface:shakedown?'conversation':undefined,
        listKind:'catalogue', rows:(model.rows ?? []).map(row => ({
        id:String(row.id), label:row.name ?? row.label, note:row.note, icon:row.icon
      })), balance:Number.isFinite(model.gold) ? {amount:model.gold,label:'Purse'} : undefined,
      dock:actions.length ? {actions} : undefined};
    }

    function actionTarget(button) {
      // A newly quoted demand or warrant cannot inherit the old button's capability.
      return JSON.stringify([button.target ?? null, button.revision ?? null]);
    }

    function dispatch(id, target, entry) {
      const model = host.read(entry);
      if (!model) return rejected('This information is unavailable.');
      if (id === review.id && entry.pageId === 'bounty.board') {
        const warrant = boardRows(model,entry.section ?? 'all').find(row => String(row.id) === target);
        if (!warrant) return rejected('This warrant is no longer listed.');
        return host.route({type:'push',pageId:'bounty.dossier',params:{warrantId:target}},entry);
      }
      const declarations = pages.find(page => page.id === entry.pageId)?.actions ?? [];
      if (!declarations.some(item => item.id === id)) return rejected('That action is unavailable here.');
      const currentAction = (model.actions ?? []).find(button => button.id === id && actionTarget(button) === target);
      if (!currentAction || currentAction.reason)
        return rejected(currentAction?.reason ?? 'The terms changed. Review the new offer.');
      return host.apply(currentAction,entry);
    }

    return {pages,view,dispatch};
  }

  return {create};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuBounty;
