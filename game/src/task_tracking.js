/* A task ID identifies one opportunity. Steps and destinations are derived on read. */
const TaskTracking = (() => {
  function selected(rows, id) {
    if(id===false)return null;
    return rows.find(row => row.taskId === id && row.status !== 'complete') ||
      rows.find(row => row.status === 'active') || rows.find(row => row.status === 'available') || null;
  }
  function regional(actor, context) {
    const rows = [];
    const {main, trials, towns, regions, folk, masters, bosses, rumors} = context;
    const ranks = Object.values(actor.dj || {}).filter(record=>record?.ranked).length;
    const marks = Object.values(actor.boss || {}).filter(Boolean).length;
    const target = (kind, region, extra = {}) => ({kind, region, ...extra});
    function add(taskId, group, action, destination, status, progress, preview) {
      rows.push({taskId, group, action, target:destination, status, progress, preview});
    }
    const offers=context.showOffers!==false;
    const next=towns.towns.find(q=>!actor.dj?.[q.r]?.ranked)?.r;
    if (!context.hasRankTask && (offers || ranks>0)) {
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
      if ((offers || actor.firstDay?.dojoReturn || rank.ranked || actor.seen?.['town.varrick']) && known && main && !trials.sponsored(actor) && r === 1) {
        if (rank.ranked) add('sponsor.hesper','Trials','Ask Hesper about representing Tallyport',hall,'available');
        add('sponsor.varrick','Trials','Ask Varrick Stone about representing Tallyport',target('boss',1),'available');
      }
      if (main && trials.sponsored(actor) && (known || actor.boss?.[r]) && (r<8 || !trials.councilRequirement(actor))) {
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
      if (rank.champ || actor.djb?.r===r && !actor.djb.out) {
        const round = rank.champ ? 4 : actor.djb.round;
        add('tournament.'+r,'Dojo tournaments',(rank.champ?'Spar with the master':'Continue the tournament')+' at '+name,
          rank.champ?hall:target('bracket',r),rank.master?'complete':'active',
          {label:'Bracket wins',current:round,total:4,complete:round===4});
      }
    }
    return rows;
  }
  return {selected, regional};
})();
if (typeof module !== 'undefined') module.exports=TaskTracking;
