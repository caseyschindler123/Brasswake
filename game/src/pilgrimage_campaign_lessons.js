/* These tasks use Engine.grade and a fresh classroom copy on every submission. */
const PilgrimageCampaignLessons = (() => {
  const text = typeof PilgrimageCampaignText === 'undefined' ? require('./pilgrimage_campaign_text') : PilgrimageCampaignText;
  const orders = {
    columns: ['order_id','customer_id','order_total','order_date'],
    rows: [[101,8,125,'2026-02-08'],[104,9,850,'2026-02-04'],[102,8,320,'2026-02-13'],[103,7,75,'2026-02-10']]
  };

  const ordersSQL = "CREATE TABLE orders(order_id INTEGER, customer_id INTEGER, order_total INTEGER, order_date TEXT);"
    + "INSERT INTO orders VALUES (101,8,125,'2026-02-08'),(104,9,850,'2026-02-04'),(102,8,320,'2026-02-13'),(103,7,75,'2026-02-10');";

  const words = (line, index = 0) => text.lessons[line]?.[index]?.[1] || '';
  const table = row => ({columns:row.columns.slice(),rows:row.rows.map(r => r.slice())});
  const projection = (prompt, column, retry) => ({prompt, example:'SELECT ' + column + ' FROM orders', retry});
  const l1 = projection(words(26),'order_id',words(28));
  const l2 = projection(words(64),'order_date',words(64,2));
  const l3 = projection(words(115),'order_total',words(115,1));
  const practice = {
    L1:l1, 'L2-assist':{...l2,prompt:'Return the order dates again. Try Assist this time.'}, L2:l2, 'L2-assigned':l2, 'L2-basics':l2,
    L3:l3, 'L3-all':projection('Show every column in the orders table.','*', 'Use * after SELECT to get all the columns.')
  };
  const prereq = [null,'L4-1','L4-2','L4-3','L4-4','L4-5','L4-6','L4-7'];
  function assignment(data){
    const learning=typeof Learning==='undefined'?require('./learning'):Learning;
    return learning.businessById(data.taskId);
  }
  function studyReference(task){
    const db=typeof Engine==='undefined'?require('./engine'):Engine;
    return Object.fromEntries(task.tables.map(name=>{
      const sample=db.ready()&&db.readTask(task,'SELECT * FROM ['+name+']');
      return [name,{columns:sample?.cols||task.columns[name],rows:sample?.rows||[]}];
    }));
  }
  const circleNumber = id => /^L4-[1-8]$/.test(id) ? Number(id.slice(-1)) : 0;
  const guided = id => id === 'L2' || id === 'L2-assigned';

  function dataFor(id) {
    if (Object.prototype.hasOwnProperty.call(practice,id)) return practice[id];
    return text.circles[circleNumber(id) - 1];
  }

  function view(id, saved, deckPassed) {
    const data = dataFor(id);
    if (!data) return null;
    const circle = circleNumber(id);
    const step = saved?.step || 0;
    const exercise=circle?assignment(data):null;
    if(circle&&!exercise)return null;
    const reference=circle?studyReference(exercise):{orders:table(orders)};
    const display = {
      id, step, draft:saved?.sql && (!circle || saved.exerciseId===exercise.id)?saved.sql:'',passed:!!saved?.passed,kind:'query',
      prompt:exercise?.ask||data.prompt,example:exercise?.sql||data.example,reference,...Object.values(reference)[0],
      ...(circle ? {
        title:data.name,
        teachers:data.teachers.map(({speaker,reason,forms}) => ({speaker,reason,forms:forms.slice()})),
        basics:prereq[circle - 1] || 'L2-basics', repeat:data.repeat
      } : {})
    };
    if (id === 'L1') return {...display, draft:l1.example, readOnly:true};
    if (id === 'L2-assist') return {...display, assisted:!!saved?.assisted};
    if (id === 'L2-assigned' && step >= 3 && !display.draft) display.draft=l1.example;
    if (!guided(id) || step >= 3) return display;
    if (step === 0) return {...display, kind:'demonstration', example:'SELECT order_id FROM orders',
      prompt:words(54), narration:[...(!deckPassed ? [words(38)] : []),words(40),words(50),words(54)]};
    if (step === 1) return {...display, kind:'row', example:null, prompt:words(44),
      choices:orders.rows.map(([id]) => ({id:String(id), label:String(id)}))};
    return {...display, kind:'heading', example:null, prompt:words(58),
      choices:orders.columns.map(id => ({id,label:id}))};
  }

  function engineTask(id, data) {
    return circleNumber(id)?assignment(data):{
      kind:'read',sql:data.example,schemaOnly:true,tables:['orders'],practiceSetup:ordersSQL
    };
  }

  function submit(id, previous, input, grader, deckPassed) {
    const data = dataFor(id);
    const current = view(id, previous, deckPassed);
    if (!data || !current) return {ok:false, reason:'unknown-lesson'};
    const draft = previous ? {...previous} : {sql:'',step:0,passed:false};
    if(data.taskId && draft.exerciseId!==data.taskId){
      if(draft.sql)draft.previousSql=draft.sql;
      draft.sql='';draft.exerciseId=data.taskId;
    }
    const done = (extra = {}) => ({ok:true,draft,...extra});
    if (input.action === 'restart') return {ok:true,draft:{sql:'',step:0,passed:false}};
    if (id === 'L2-assist') {
      draft.assisted = !!draft.assisted || input.assisted === true;
      if (input.action === 'run' && !draft.assisted)
        return done({feedback:'Tap Assist, then confirm the help you want.'});
    }
    if (input.action === 'draft') {
      if (current.kind !== 'query' || typeof input.sql !== 'string') return {ok:false,reason:'query-required'};
      draft.sql = input.sql.slice(0,8000);
      return done();
    }
    if (input.action === 'demonstrate' && current.kind === 'demonstration') {
      draft.step = 1;
      return done({feedback:'Odalys pushes with the same two fingers. This time the dummy turns a quarter of the way around.', rows:orders.rows.map(row=>[row[0]])});
    }
    if (input.action === 'row' && current.kind === 'row') {
      const correct = String(input.value) === '104';
      if (correct) draft.step = 2;
      return done({feedback:words(correct ? 46 : 48)});
    }
    if (input.action === 'heading' && current.kind === 'heading') {
      const correct = input.value === 'order_date';
      if (correct) draft.step = 3;
      return done({feedback:correct?undefined:words(62)});
    }
    if (input.action !== 'run' || current.kind !== 'query' || typeof input.sql !== 'string') return {ok:false,reason:'query-required'};
    const grade = grader || (typeof Engine === 'undefined' ? null : Engine.grade);
    if (!grade) return {ok:false, reason:'engine-unavailable'};
    draft.sql = input.sql.slice(0,8000);
    const result = grade(engineTask(id, data),draft.sql);
    if (!result) return {ok:false,reason:'engine-unavailable'};
    const rows = result.got?.rows;
    if (!result.ok) {
      let feedback = result.err || (result.why==='must' && result.msg) || data.retry;
      if (id === 'L1' && /^no such column:/i.test(result.err)) feedback = data.retry + '\n\n' + result.err;
      if ((id === 'L1' || guided(id)) && /^no such table:/i.test(result.err)) {
        feedback = 'The table is called orders. Check the name after FROM.\n\n' + result.err;
      }
      if (id === 'L1' && rows?.length === 1) feedback = words(32);
      if (id === 'L1' && rows?.length === 4 && rows.every(r => r.length === 1 && r[0] === rows[0][0])) feedback = words(30);
      if (guided(id) && /^no such column:/i.test(result.err)) feedback = words(64,1) + '\n\n' + result.err;
      return done({feedback,rows});
    }
    draft.passed = true;
    return done({passed:true,rows});
  }

  function memory(marks) {
    const rows = marks >= 7 ? [['HQ',0,125],['West',1,445],['Portland',2,520],['East',-1,1370]] : undefined;
    return {sql:text.extraordinary,narrative:words(marks >= 7 ? 107 : marks >= 4 ? 105 : 103),rows,
      explain:marks >= 7 ? 'L4-7' : marks >= 4 ? 'L4-4' : null};
  }

  function guidance(main, input) {
    const stage = input?.stage;
    const option = (id,label,text) => ({id,label,text});
    if (stage === 'practice') return {
      speaker:'Odalys Brine', text:input.passed ? words(115,2) : words(113),
      choices:[
        option('practice','Keep practising',words(117)),
        option('technique','Learn an ability',words(118)),
        ...(main && input.offered ? [option('walk','Take a walk',words(119))] : [])
      ]
    };
    if (!main) return null;
    if (stage === 'offer') return {speaker:'Tamsin',text:words(123),choices:[
      option('begin',words(125),words(125,1)),option('defer',words(126),words(126,1))
    ]};
    if (stage === 'hunt') return {speaker:'Tamsin',text:input.retreat
      ? words(128,1).replace('[number]',String(Math.max(0,Math.min(3,Number(input.gulls) || 0))))
      : words(125,1),recovery:words(128),choices:[option('leave','Leave the guide')]};
    if (stage === 'reward') return {speaker:'Tamsin',text:words(128,2),
      choices:[option('take','Take the equipment'),option('leave','Leave the guide')]};
    if (stage === 'equip') return {speaker:'Tamsin',text:input.weapon
      ? words(130).replace('[weapon]',input.weapon) : '',choices:[
      ...(input.inBag ? [option('bag','Open Bag')] : []),option('continue','Continue'),option('leave','Leave the guide')
    ]};
    if (stage === 'reid') return {speaker:'Reid Wagner',text:words(132,input.completed ? 1 : 0),
      activities:Array.isArray(input.activities) ? input.activities.slice() : [],choices:[option('leave','Leave the guide')]};
    if (stage === 'farewell') return {speaker:'Tamsin',text:words(134),choices:[
      option('cellar','Track the first cellar seal'),option('board','Show the board'),option('leave','Head out alone')
    ]};
    return null;
  }

  return {view,submit,memory,guidance};
})();
if (typeof module !== 'undefined') module.exports = PilgrimageCampaignLessons;
