/* Optional town work. SQL uses neutral scratch tables. */
const TownQuests = (() => {
  const dialogue = typeof TownDialogue==='undefined'?require('./town_dialogue'):TownDialogue;
  const route = (id, skills) => ({id,skills});
  const towns = [
    {id:'landing-stage', giver:2, worker:1, title:'Secure the landing stage', paths:[
      route('brace',['carpentry','smith']),
      route('line',['fishing','fencing','tactics'])
    ]},
    {id:'stranded-punt', giver:2, worker:1, title:'Free the stranded punt', paths:[
      route('channel',['fishing','swords','carpentry']),
      route('escort',['harvesting','stealth','tactics'])
    ]},
    {id:'fell-flock', giver:2, worker:1, title:'Bring in the fell flock', paths:[
      route('ewe',['healing','taming','alchemy']),
      route('lambs',['taming','harvesting','hiding'])
    ]},
    {id:'wagon-crossing', giver:2, worker:1, title:'Open the wagon crossing', paths:[
      route('pin',['smith','carpentry']),
      route('guard',['parrying','tactics','fencing'])
    ]},
    {id:'forge-hoist', giver:2, worker:1, title:'Make the forge hoist safe', paths:[
      route('brake',['smith','lockpicking','carpentry']),
      route('cooling',['alchemy','magery','healing'])
    ]},
    {id:'deep-lamp', giver:2, worker:1, title:'Bring relief into the workings', paths:[
      route('repair',['lockpicking','smith','alchemy']),
      route('relief',['harvesting','parrying','magery'])
    ]},
    {id:'tower-watch', giver:1, worker:2, title:'Relieve the tower watch', paths:[
      route('deliver',['stealth','healing','carpentry']),
      route('watch',['archery','parrying','tactics'])
    ]},
    {id:'hall-entrance', giver:1, worker:2, title:'Open a way into the hall', paths:[
      route('hinge',['carpentry','smith','lockpicking']),
      route('side-door',['parrying','healing','tactics'])
    ]}
  ];
  const meetingPlaces = [
    ['Harbour Exchange','Guildhall'], ['Reedworkers’ Hall','Guildhall'], ['Wool Market','Guildhall'],
    ['Carters’ Rest','Carters’ Rest'], ['Guildhall','Copper Assay House'], ['Crystal Archive','Crystal Archive'],
    ['Watch Lodge','Watch Lodge'], ['Guildhall','Council Palace']
  ];
  towns.forEach((quest,index)=>{
    const [giverPlace,workerPlace]=meetingPlaces[index];
    const {paths,...copy}=dialogue.towns[index].quest;
    Object.assign(quest,copy,{r:index+1,gold:25+15*index,giverPlace,workerPlace});
    quest.paths.forEach((path,j)=>Object.assign(path,paths[j]));
  });

  const forTown = r => towns[r-1];
  const pathFor = (quest,id) => quest.paths.find(path=>path.id===id);
  const state = (character,quest) => {
    const entry = character.townQuests?.[quest.id];
    if (entry?.phase==='accepted') return entry;
    if ((entry?.phase==='worked'||entry?.phase==='completed') && pathFor(quest,entry.path)) return entry;
    return {phase:'available'};
  };
  function advance(character,quest,event,path) {
    const current = state(character,quest);
    let next;
    if (event==='accept'&&current.phase==='available') next={phase:'accepted'};
    if (event==='retry'&&current.phase==='accepted') next={...current,retried:true};
    if (event==='work'&&current.phase==='accepted'&&pathFor(quest,path)) next={phase:'worked',path};
    if (event==='claim'&&current.phase==='worked') next={...current,phase:'completed'};
    if (!next) return false;
    character.townQuests = {...character.townQuests,[quest.id]:next};
    return true;
  }

  function task(quest, path, seed) {
    if(!quest?.paths.includes(path))return null;
    const course=typeof Learning==='undefined'?require('./learning'):Learning;
    return course.business(quest.r,seed);
  }
  function grade(task,sql,engine) {
    return engine.grade(task,sql);
  }
  return {towns,forTown,pathFor,state,advance,task,grade};
})();
if (typeof module!=='undefined') module.exports = TownQuests;
