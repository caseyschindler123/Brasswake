/* A task ID identifies one opportunity. Steps and destinations are derived on read. */
const TaskTracking = (() => {
  const competition = typeof PilgrimageCompetition === 'undefined' ? require('../pilgrimage_competition') : PilgrimageCompetition;
  function selected(rows, id) {
    // Discovery and progress change the catalogue, never the character's choice.
    return id ? rows.find(row => row.taskId === id && row.status !== 'complete') || null : null;
  }
  const campaignTask = 'pilgrimage.road';
  function selection(actor, {pilgrimage, guideStep, rows} = {}) {
    const saved = actor.trackedTask;
    if (!pilgrimage) return saved === undefined && guideStep ? 'first-day' : saved;
    if (saved === 'dojo-return' || /^(?:trial|tournament|sponsor)\./.test(saved || '')) return campaignTask;
    if (saved !== undefined) return saved;
    if (guideStep && rows?.some(row => row.taskId === 'first-day' && row.status === 'active')) return 'first-day';
    if (pilgrimage.next?.objective) return campaignTask;
    return undefined;
  }

  function pilgrimageRows({next, board, destination}) {
    const rows = [];
    const objective = next?.objective;
    const useBoard = ['award','resume','eligible','closed','settlement'].includes(board?.status);
    if (useBoard || objective) {
      const region = useBoard ? board.region : objective.region;
      const remaining = board?.meeting?.next;
      const date = remaining?.season && remaining?.day && remaining?.year
        ? remaining.season.charAt(0).toUpperCase() + remaining.season.slice(1) + ' day ' + remaining.day + ', year ' + remaining.year : '';
      const tournament = competition.tournamentName(region, true);
      const action = {
        award:'Collect your official award',
        resume:'Continue the ' + tournament,
        eligible:'Enter the ' + tournament,
        closed:'Next ' + tournament,
        settlement:'Next ' + tournament
      }[board?.status];
      const title = useBoard ? [action,board.venue,date && ['closed','settlement'].includes(board.status) ? date : '']
        .filter(Boolean).join(' · ') : objective.label;
      // Journal entries retain the exact date. Compare played days so sleep
      // and changes of season or year cannot skew the field countdown.
      const days = remaining?.absoluteDay - board?.meeting?.now?.absoluteDay;
      const due = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : 'In ' + days + ' days';
      const preview = date && ['closed','settlement'].includes(board.status) && Number.isInteger(days) && days >= 0
        ? [competition.tournamentName(region),board.venue,due].filter(Boolean).join(' · ') : undefined;
      const place = objective?.place;
      const target = useBoard || objective?.tournament ? {kind:'pilgrimageBoard',region}
        : place === 'berth' ? {kind:'npc',role:'tamsin',region}
        : {kind:'npc',role:'odalys',region};
      rows.push({taskId:campaignTask,group:'Pilgrimage',action:title,preview,
        target:destination?.({kind:'road',objective,board,defaultTarget:target}) || target,
        status:['award','resume'].includes(board?.status) ? 'active' : 'available',
        ...(useBoard ? {progress:{label:'Marks',current:Math.min(7,board.marks || 0),total:7}} : {})
      });
    }
    const contact = next?.visit || next?.people;
    if (contact) {
      const target = contact.historical ? null :
        destination?.({kind:'people',contact}) || {kind:'pilgrimageBoard',region:contact.region};
      const instruction = contact.historical ? 'Read in the Road book' :
        board?.status==='award' && board.region===contact.region ? 'Collect the report at the stadium board' :
        'Visit the teacher at the stadium board';
      rows.push({taskId:'pilgrimage.people',group:'Road book',action:['People I meant to see',instruction,contact.location].join(' · '),
        target,status:'available'});
    }
    return rows;
  }

  function regional(actor, context) {
    const rows = [];
    const {main, trials, towns, regions, folk, masters, bosses, rumors} = context;
    const pilgrimage = context.pilgrimage;
    const ranks = pilgrimage ? 0 : Object.values(actor.dj || {}).filter(record=>record?.ranked).length;
    const marks = pilgrimage ? 0 : Object.values(actor.boss || {}).filter(Boolean).length;
    const target = (kind, region, extra = {}) => ({kind, region, ...extra});
    function add(taskId, group, action, destination, status, progress, preview) {
      rows.push({taskId, group, action, target:destination, status, progress, preview});
    }
    const offers=context.showOffers!==false;
    const next=pilgrimage ? null : towns.towns.find(q=>!actor.dj?.[q.r]?.ranked)?.r;
    if (pilgrimage) rows.push(...pilgrimageRows(pilgrimage));
    if (!pilgrimage && !context.hasRankTask && (offers || ranks>0)) {
      const r=next || 8, known=actor.region===r || actor.been?.[r];
      const master=known?masters[r-1].name:'the master';
      add('dojo-return','Ranked bouts',next?'Challenge '+master+' at the '+regions[r-1].name+' dojo':'Earned all eight dojo ranks',
        next?target('npc',r,{role:'master'}):null,next?'available':'complete',{label:'Dojo ranks',current:ranks,total:8});
    }
    for (const quest of towns.towns) {
      const r = quest.r, name = regions[r-1].name, hall = target('master', r);
      const rank = actor.dj?.[r] || {};
      const known = actor.region===r || !!actor.been?.[r];
      const phase = towns.state(actor,quest).phase;
      if (!pilgrimage && (offers || actor.firstDay?.dojoReturn || rank.ranked || actor.seen?.['town.varrick']) && known && main && !trials.sponsored(actor) && r === 1) {
        if (rank.ranked) add('sponsor.hesper','Trials','Ask Hesper about representing Tallyport',hall,'available');
        add('sponsor.varrick','Trials','Ask Varrick Stone about representing Tallyport',target('boss',1),'available');
      }
      if (!pilgrimage && main && trials.sponsored(actor) && (known || actor.boss?.[r]) && (r<8 || !trials.councilRequirement(actor))) {
        add('trial.'+r,'Trials','Face '+bosses[r-1].name+' near '+name,target('boss',r),
          actor.boss?.[r]?'complete':'available',{label:'Trial marks',current:marks,total:8});
      }
      const i = phase === 'accepted' ? quest.worker : quest.giver;
      if(offers && known || phase!=='available'){
        const action=(phase==='worked'?'Report to ':'Speak to ')+folk[r-1][i][0];
        add('town.'+quest.id,'Town work',quest.title+' · '+action,target('npc',r,{i}),
          phase==='completed'?'complete':phase==='available'?'available':'active',
          {label:'Quest steps',current:['available','accepted','worked','completed'].indexOf(phase),total:3},action);
      }
      if ((offers && known || actor.rum?.[rumors[r-1].id]) && context.rumorReady(r)) add('rumor.'+r,'Town work',rumors[r-1].title+' at the '+name+' tavern',
        target('tavern',r),actor.rum?.[rumors[r-1].id]?'complete':'available');
      if (!pilgrimage && (rank.champ || actor.djb?.r===r && !actor.djb.out)) {
        const round = rank.champ ? 4 : actor.djb.round;
        add('tournament.'+r,'Dojo tournaments',(rank.champ?'Spar with the master':'Continue the tournament')+' at '+name,
          rank.champ?hall:target('bracket',r),rank.master?'complete':'active',
          {label:'Bracket wins',current:round,total:4,complete:round===4});
      }
    }
    return rows;
  }
  return {selected, selection, regional};
})();
if (typeof module !== 'undefined') module.exports=TaskTracking;
