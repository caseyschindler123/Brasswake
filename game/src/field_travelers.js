// A traveler has one account of a place per character and day. Reopening
// the conversation reuses that account even if the journal has since changed.
const FieldTravelers = (() => {
  const journal=typeof FieldJournal==='undefined'?require('./field_journal'):FieldJournal;
  const roles=[
    {book:'fishing',title:'Fisher',ask:'What’s biting?',names:['Ada Vale','Tess Reed','Jory Pike','Ben Low','Una Ash','Otto Grey','Helle Gale','Sol Bell']},
    {book:'plants',title:'Forager',ask:'What’s growing here?',names:['Nell Birch','Ellis Moss','Rowan May','Sera Green','Hugh Flint','Lin Tallow','Mo Heath','Anise Wick']},
    {book:'creatures',title:'Tamer',ask:'Have you seen any tracks?',names:['Perrin Hale','Iris Fen','Dell Ward','Kitt Brooks','Alby Crow','Mara Fell','Ezra Frost','Cora Finch']}
  ];
  function seed(text){
    let hash=2166136261;
    for(const c of text)hash=Math.imul(hash^c.charCodeAt(0),16777619);
    return hash>>>0;
  }
  function route(actor,day){
    const draw=seed(actor.uid+'|'+day+'|Reid');
    return draw%19===0?{region:1+(draw>>>8)%8,index:draw>>>16}:null;
  }
  function residents(region){
    return roles.map(({book,title,names,ask})=>({book,name:names[region-1],sub:title,ask,
      r:region,fieldId:'wanderer:'+region+':'+book}));
  }
  function choose(actor,e,day,findSite) {
    const token=e.fieldId+':'+day;
    if(actor.fieldMeetings?.[e.fieldId]===day)return null;
    const draw=seed(token+'|'+actor.uid);
    const master=e.fieldId==='reid';
    if(!master&&draw%5===0)return null;
    const pool=[];
    for(const book of master?Object.keys(journal.books):[e.book]){
      for(const [id,entry] of journal.entries(book)){
        const regions=entry.regions?.length?entry.regions:[entry.region];
        if(!master&&!regions.includes(e.r))continue;
        const info=journal.knowledge(actor,book,id);
        if(info.confidence>=3||info.reports.includes(token))continue;
        const rarity=entry.legend||entry.legendary||entry.denominator?3:Number(entry.rarity??entry.band)||0;
        const priority=master&&info.confidence===0&&rarity>=2?4+rarity:3-info.confidence;
        pool.push({book,id,entry,regions,priority,order:seed(token+'|'+id),info});
      }
    }
    pool.sort((a,b)=>b.priority-a.priority||a.order-b.order);
    for(const {book,id,entry,regions,info} of pool){
      for(const region of master?regions:[e.r]){
        if(!Number.isInteger(region))continue;
        const site=findSite(book,id,entry,region,e);
        if(!site)continue;
        const level=info.notes.filter(n=>n.region===region).length;
        const clue=[site.broad,site.local,site.detail][Math.min(2,level)];
        if(!clue||info.notes.some(n=>n.clue===clue&&n.region===region))continue;
        return {kind:'report',book,id,region,clue,source:token,speaker:e.name,date:day,
          subject:journal.sealed(actor,book,id)?({fishing:'an unidentified fish',plants:'an unidentified specimen',creatures:'an unfamiliar animal'})[book]:entry.name,
          narrow:level===1&&!!site.narrows};
      }
    }
    return null;
  }
  function learn(actor,hint){
    const before=journal.knowledge(actor,hint.book,hint.id);
    if(hint.clue&&before.notes.some(n=>n.region===hint.region&&n.clue===hint.clue))return null;
    if(!journal.record(actor,{...hint,kind:'report'}).changed)return null;
    const label=!before.total&&!before.reports.length?'New lead':hint.narrow?'Range narrowed':'Field note added';
    return label+' · '+(hint.subject||journal.species(hint.book,hint.id).name);
  }
  function meet(actor,e,day,findSite){
    const hint=choose(actor,e,day,findSite);
    if(!hint)return null;
    const notice=learn(actor,hint);
    if(!notice)return null;
    (actor.fieldMeetings??={})[e.fieldId]=day;
    const code=hint.book+':'+hint.id;
    const page=e.fieldId==='reid'&&seed(hint.source+actor.uid)%4===0&&journal.collectLeaf(actor,code);
    return {hint,notice,page};
  }
  return {route,residents,choose,learn,meet};
})();
if(typeof module!=='undefined')module.exports=FieldTravelers;
