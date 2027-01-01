// One authored input per durable update. The host owns the scene, clock and device.
const PilgrimagePlay = (() => {
  const campaign = () => typeof PilgrimageCampaign === 'undefined' ? require('./pilgrimage_campaign') : PilgrimageCampaign;
  const shipPhases = {map:'chart',bag:'kit',character:'hero',ledger:'ledger','reach-tamsin':'walk',land:'arrival'};
  const controls = {map:'map',bag:'bag',character:'hero',ledger:'ledger'};
  function route(personal,shared,ctx) {
    const next=campaign().next(personal,shared,ctx);
    return next.active || next.scenes[0] || null;
  }
  function current(player,world,ctx) {
    return campaign().view(player.pilgrimage.campaign,world.pilgrimage.campaign,ctx);
  }
  function stage({personal,shared,player,world},ctx,method,input,grade) {
    if (player.uid!==ctx.characterId || (world.main===world.cur)!==ctx.isMain) return false;
    if (ctx.place==='ship' && method==='advance' && player.prologue) {
      const tab=tool(current(player,world,ctx));
      if (tab && !player.prologue.tools.includes(tab)) return false;
    }
    const rules=campaign();
    const result=rules[method](personal.campaign,shared.campaign,ctx,input,grade);
    if (!result.ok) return false;
    personal.campaign=result.personal;
    shared.campaign=result.shared;
    const beat=current(player,world,ctx);
    if (ctx.place==='ship' && player.prologue) {
      const p=player.prologue;
      if (shipPhases[beat?.action]) p.phase=shipPhases[beat.action];
      if (input?.action==='reach-tamsin') p.phase='decktalk';
      if (input?.action==='land') p.phase='arrival';
      if (input?.action==='name') p.named=true;
      if (result.personal.completed['M-01']) p.named=true;
    }
    const walk = typeof HarbourWalk==='undefined'?require('./story/harbour_walk'):HarbourWalk;
    if (method==='open' && input==='M-05') walk.handoff(player);
    for (const effect of result.effects) {
      if (effect.kind==='harbour-walk') walk.begin(player,effect.together);
      if (effect.kind==='deck-practice-passed') player.seen['intro.cargo']=1;
      if (effect.kind==='name') player.name=effect.value;
      if (effect.kind==='first-practice-passed' && !player.met['1.0']) {
        player.met['1.0']=1;
        player.gold+=25;
      }
    }
    if (input?.id==='L2-assigned' && result.passed) {
      player.seen['intro.practice']=1;
      player.met['1.0']=1;
      player.tut=Math.max(1,player.tut);
    }
    return result;
  }
  function move(beat,extra={}) {
    return {sceneId:beat.sceneId,cursor:beat.cursor,revision:beat.revision,...extra};
  }
  const tool=beat=>beat?.kind==='world' ? controls[beat.action] : undefined;
  function gate(beat,prologue) {
    if (beat?.kind!=='world') return null;
    if (beat.action==='reach-tamsin') return 'walk';
    if (beat.action==='land') return 'arrival';
    const tab=tool(beat);
    return tab && !prologue.tools.includes(tab) ? tab : null;
  }
  function reading(player,world,ctx) {
    const personal=player.pilgrimage, shared=world.pilgrimage;
    const records=[];
    if (ctx.isMain) {
      const book=campaign().journal(personal.campaign,ctx);
      for (const item of book.entries) {
        const history=item.historical && item.read ? campaign().historical(personal.campaign,ctx,item.id) : null;
        const lines=history?.beats.map(beat=>[beat.speaker,beat.text].filter(Boolean).join(' · ')) || [];
        records.push({id:'road-'+item.id,label:item.location,note:'Day '+(item.day+1),
          details:[item.text,...lines].join('\n\n'),icon:'scroll'});
      }
      if (book.outcome) records.push({id:'road-return',label:'On returning',details:book.outcome});
      if (book.letter) records.push({id:'road-letter',label:'Correspondence',details:book.letter.join('\n\n')});
    }
    const journey=typeof PilgrimageExpeditions==='undefined'?require('./pilgrimage_expeditions'):PilgrimageExpeditions;
    const ledger=journey.ledger(shared.expeditions,personal.expeditions,player.uid);
    if (ledger.pattern) records.push({id:'field-tracing',label:'A sheet of tracings',note:ledger.tab,
      details:['We keep the paper folded in the back. Each time one of us finds a mark, we copy it onto the same sheet.',
        ...ledger.pattern.notes].join('\n'),drawings:[ledger.pattern.drawing]});
    if (ledger.front) records.push({id:'field-front',label:ledger.tab,note:ledger.frontBy,details:ledger.front});
    for (const page of ledger.found) {
      const details=page.entries.map(e=>[e.author,e.place,e.date && e.date.season+' '+e.date.day+', year '+e.date.year]
        .filter(Boolean).join(' · ')+'\n'+e.text).join('\n\n');
      records.push({id:'field-'+page.id,label:page.title,note:ledger.tab,details,icon:'scroll',
        drawings:page.entries.filter(e=>e.figure).map(e=>({path:e.figure,description:e.drawing}))});
    }
    if (ledger.comparison?.remarks?.length) records.push({id:'field-comparison',label:'Compare drawings',
      note:ledger.tab,details:ledger.comparison.remarks.join('\n\n'),
      drawings:ledger.comparison.drawings.filter(e=>e.figure).map(e=>({path:e.figure,description:e.drawing}))});
    if (ledger.route) records.push({id:'field-notes',label:'Notes in the margin',note:ledger.tab,details:ledger.route});
    return records;
  }
  // Keep unsaved edits in this visit. Only an explicit save or submission
  // goes through the campaign transaction and writes a durable draft.
  function studyWorkspace(id, lesson, help, controls) {
    const Battle = typeof module !== 'undefined' && module.exports ? require('./menu_activity_combat') : MenuActivityCombat;
    let draft=lesson.draft || '';
    const reference=lesson.reference || {};
    return Battle.queryWorkspace('pilgrimage:'+id,{
      ...controls, ability:()=>lesson.title||'Practice',
      instructions:()=>lesson.narration?.join('\n') || lesson.prompt,
      label:'Lesson SQL workbench',readOnly:!!lesson.readOnly,help,draft:()=>draft,edit(value){draft=value;},
      columns:Object.fromEntries(Object.entries(reference).map(([name,t])=>[name,t.columns])),
      preview(name){
        const table=Object.hasOwn(reference,name) && reference[name];
        return table ? {cols:table.columns,rows:table.rows} : null;
      },
      commands:[['Commands',['SELECT','FROM','WHERE','ORDER BY','LIMIT']]],
      example:lesson.example && !['L1','L2-assigned','L2-assist'].includes(id) ? {sql:lesson.example} : undefined
    });
  }
  return {route,current,stage,move,gate,tool,reading,studyWorkspace};
})();
if (typeof module!=='undefined') module.exports=PilgrimagePlay;
