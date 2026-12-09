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

  const forms = [
    (table)=>({
      query:`SELECT sample FROM ${table} ORDER BY sequence`,
      ask:`In the examples table, select sample and sort by sequence from first to last.`,
      ret:'sample',order:[0],kw:['SELECT','FROM','ORDER BY'],tip:'Use ORDER BY sequence after FROM.'
    }),
    (table)=>({
      query:`SELECT sample FROM ${table} WHERE active = 1 AND sequence BETWEEN 1 AND 2 ORDER BY sequence`,
      ask:'Select sample where active is 1 and sequence is between 1 and 2, in sequence order.',
      ret:'sample',order:[0],kw:['SELECT','FROM','WHERE','AND','BETWEEN','ORDER BY']
    }),
    (table)=>({
      query:`SELECT sample, COUNT(*) AS repetitions FROM ${table} GROUP BY sample HAVING COUNT(*) >= 2`,
      ask:'Group the samples by sample. Show sample and the count as repetitions, keeping samples that occur at least twice.',
      ret:'sample, repetitions',kw:['SELECT','COUNT(*)','FROM','GROUP BY','HAVING','AS']
    }),
    (table)=>({
      query:`SELECT p.sample, labels.label FROM ${table} AS p JOIN labels ON p.sequence = labels.sequence ORDER BY p.sequence`,
      ask:'Join the samples to labels on sequence. Show sample and label in sequence order, keeping only rows with a label.',
      ret:'sample, label',order:[0],kw:['SELECT','FROM','AS','JOIN','ON','ORDER BY'],
      extra:{labels:{cols:['sequence','label'],rows:[[1,'blue'],[3,'amber'],[4,'red']]}}
    }),
    (table)=>({
      query:`SELECT sample, COALESCE(active,0) AS selected FROM ${table} ORDER BY sequence`,
      ask:'Show sample and active as selected. Use COALESCE to set selected to 0 when active is NULL. Sort by sequence.',
      ret:'sample, selected',order:[0],kw:['SELECT','FROM','AS','COALESCE','ORDER BY']
    }),
    (table)=>({
      query:`WITH selected_samples AS (SELECT sample, sequence FROM ${table} WHERE active = 1) SELECT sample FROM selected_samples ORDER BY sequence`,
      ask:'Use a CTE named selected_samples to keep active = 1. Then show sample in sequence order.',
      ret:'sample',order:[0],must:['cte'],kw:['WITH','AS','SELECT','FROM','WHERE','ORDER BY']
    }),
    (table)=>({
      query:`SELECT sample, LAG(sample) OVER (ORDER BY sequence) AS prior_sample FROM ${table} ORDER BY sequence`,
      ask:'Show sample and the preceding sample as prior_sample. Use LAG in sequence order and return the same order.',
      ret:'sample, prior_sample',order:[0],must:['window'],kw:['SELECT','FROM','LAG','AS','OVER','ORDER BY']
    }),
    (table)=>({
      query:`BEGIN; UPDATE ${table} SET active = 1 WHERE sequence = 2; ROLLBACK; UPDATE ${table} SET active = 1 WHERE sequence = 3;`,
      ask:`In the disposable examples table, start a transaction and set active to 1 for sequence 2. Roll back. Then set active to 1 only for sequence 3.`,
      ret:'sample, active, sequence',kw:['BEGIN','UPDATE','SET','WHERE','ROLLBACK'],kind:'dml',rollback:true,
      trial:`UPDATE ${table} SET active = 1 WHERE sequence = 2`,
      check:`SELECT sample, active, sequence FROM ${table} ORDER BY sequence`
    })
  ];

  const valueSQL = value => value==null?'NULL':typeof value==='number'?String(value):"'"+value.replaceAll("'","''")+"'";
  function tableSQL(name,{cols,rows}) {
    const columns=cols.map(c=>c+' '+(c==='active'||c==='sequence'?'INTEGER':'TEXT'));
    return `CREATE TABLE ${name} (${columns.join(', ')}); INSERT INTO ${name} VALUES ${rows.map(values=>'('+values.map(valueSQL).join(',')+')').join(',')};`;
  }
  function task(quest,path) {
    const table='examples';
    const {query,extra,...form}=forms[quest.r-1](table);
    const offset=quest.paths.indexOf(path)*3;
    const [first,second,third]=['A','B','C','D','E','F'].slice(offset,offset+3);
    const pattern={cols:['sample','active','sequence'],rows:[[second,quest.r===8?0:1,2],[third,quest.r===5?null:0,3],[first,1,1]]};
    if(quest.r===3)pattern.rows.push([first,1,4]);
    const patterns={[table]:pattern,...extra};
    const practiceSetup=Object.entries(patterns).map(([name,data])=>tableSQL(name,data)).join('\n');
    return {id:`town-work-${quest.id}-${path.id}`,r:quest.r,kind:'read',schemaOnly:true,
      tables:Object.keys(patterns),patterns,practiceSetup,sql:query,...form};
  }
  function grade(task,sql,engine) {
    const result=engine.grade(task,sql);
    if(!task.rollback||!result.ok)return result;
    const commands=engine.statements(sql).map(line=>engine.uncomment(line).trim()).filter(Boolean);
    const begin=/^BEGIN(?:\s+(?:DEFERRED|IMMEDIATE|EXCLUSIVE))?(?:\s+TRANSACTION)?$/i;
    const rollback=commands.findIndex(line=>/^ROLLBACK(?:\s+TRANSACTION)?$/i.test(line));
    if(begin.test(commands[0])&&rollback>1&&rollback<commands.length-1){
      const prefix=commands.slice(0,rollback);
      const ended=prefix.slice(1).some(line=>/^(?:BEGIN|COMMIT|END|ROLLBACK)\b/i.test(line));
      const rehearsed=engine.grade({...task,sql:task.trial},prefix.join(';'));
      const restored=engine.grade({...task,sql:task.check},commands.slice(0,rollback+1).join(';'));
      const closed=engine.grade(task,commands.concat('BEGIN','ROLLBACK').join(';'));
      if(!ended&&rehearsed.ok&&restored.ok&&closed.ok)return result;
    }
    return {...result,ok:false,grade:'wrong',share:0,msg:'Try the requested change in a transaction, roll it back, then apply the final change.'};
  }
  return {towns,forTown,pathFor,state,advance,task,grade};
})();
if (typeof module!=='undefined') module.exports = TownQuests;
