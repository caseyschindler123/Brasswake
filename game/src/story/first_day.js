/* Deck and dojo SQL lessons, first-day progress and read-only task descriptions. */
const FirstDay = (() => {
  const columns = ['order_id','customer_id','order_total','order_date'];
  const rows = [
    [101,8,125,'2026-02-08'], [104,9,850,'2026-02-04'],
    [102,8,320,'2026-02-13'], [103,7,75,'2026-02-10']
  ];
  // Old views keep unfinished editor drafts usable without advertising obsolete fields.
  const script = `CREATE TABLE orders(order_id INTEGER, customer_id INTEGER, order_total INTEGER, order_date TEXT);
INSERT INTO orders VALUES ${rows.map(row=>'('+row.slice(0,3).join(',')+",'"+row[3]+"')").join(',')};
CREATE VIEW specimens AS SELECT order_id AS name, order_total AS mass, order_date AS colour FROM orders;
CREATE VIEW tiles AS SELECT name,colour FROM specimens;
CREATE VIEW forms AS SELECT name, mass AS quantity, colour AS destination FROM specimens;
CREATE VIEW manifest AS SELECT * FROM forms;
CREATE VIEW stance_cards AS SELECT name, mass AS reach, colour AS grip FROM specimens;
CREATE VIEW footwork_cards AS SELECT name, colour AS foot FROM tiles;
CREATE VIEW items AS SELECT name, colour AS category, mass AS unit_price FROM specimens;`;
  const tasks = [
    ['Show every receipt number in orders.', 'order_id'],
    ['Show the date of every purchase.', 'order_date'],
    ['Show receipt numbers followed by totals in dollars.', 'order_id, order_total'],
    ['Show all columns for every purchase.', '*'],
    ['Show the customer number for every purchase, including repeats.', 'customer_id'],
    ['Show receipt numbers followed by purchase dates.', 'order_id, order_date']
  ].map(([ask,fields])=>({
    kind:'read',r:1,kw:['SELECT','FROM'],practiceSetup:script,schemaOnly:true,
    columns:{orders:columns},tables:['orders'],ask,ret:fields==='*'?'all columns':fields,
    sql:'SELECT '+fields+' FROM orders'
  }));
  tasks[1].tip='Choose order_date with SELECT. Use FROM to name the orders table.';
  const techniqueRounds = [tasks[0],tasks[5],{...tasks[2],
    ask:'Show receipt numbers and totals, largest purchase first.',
    sql:'SELECT order_id, order_total FROM orders ORDER BY order_total DESC',
    order:[1],kw:['SELECT','FROM','ORDER BY','DESC'],
    model:'SELECT order_id, order_date FROM orders ORDER BY order_date DESC'
  }];
  const deckTask = tasks[0];
  const techniqueRound = wins => techniqueRounds[wins] || null;
  // A saved receipt-number draft from the previous lesson must still be usable.
  const dummyTask = (round = -1) => {
    const task = [
      {...tasks[1], ask:'Show every purchase date from orders.',tip:'Tap Assist for a free example.'},
      {...tasks[0], ask:'Show every purchase total from orders.',sql:'SELECT order_total FROM orders',ret:'order_total'},
      {...tasks[3], tip:'Use * in place of a column name to select them all.'}
    ][round];
    return task ? {...task,learningPrepared:true} : techniqueRound(0);
  };
  function tableChoice(kind, value) {
    const column = kind === 'row' ? 2 : 1;
    const data = rows.map(row=>row[column]);
    if(kind==='column')return value==='order_date';
    if(!['row','repeat'].includes(kind)||!data.includes(Number(value)))return false;
    return kind==='row' ? Number(value)===Math.max(...data) : data.filter(v=>v===Number(value)).length>1;
  }

  function grade(db, task, sql, engine) {
    const got = db.read(sql), want = db.read(task.sql);
    if (got.err) return { ok: false, err: got.err, want };
    const judged = engine.judge(got, want, null);
    return Object.assign(judged, { got, want, used: ['select'], grade: judged.ok ? 'correct' : 'wrong' });
  }
  function dialogue(line) {
    if (Array.isArray(line)) return line.map(String).filter(Boolean);
    return String(line).split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  }
  function begin(actor) {
    if (!actor.firstDay) {
      const oldWeapon=actor.starterWeapon?.id || actor.eq?.weapon || null;
      actor.firstDay={version:1,stage:'hunt',gulls:0,oldWeapon,oldName:actor.inv?.find(it=>it.id===oldWeapon)?.name || ''};
    }
    return actor.firstDay;
  }
  const gull = e => e?.kind === 'mon' && e.r === 1 && !e.inst?.dungeon &&
    !e.inst?.elite && !e.dead && !e.hidden && e.dying==null && CreatureLoot.identity(e) === 'b102';
  function victory(actor, enemy, life) {
    const day = actor.firstDay;
    if (day?.stage !== 'hunt' || !gull(enemy) || !life || life.guidedGull) return false;
    life.guidedGull = true;
    day.gulls = Math.min(3, day.gulls + 1);
    if (day.gulls === 3) day.stage = 'reward';
    return true;
  }
  function reidActivity(actor) {
    return Object.keys(ReidLessons.titles).some(id=>ReidLessons.completed(actor,id));
  }
  function step(actor) {
    const stage = actor.firstDay?.stage;
    return stage === 'activity' && reidActivity(actor) ? 'farewell' : stage;
  }
  function keepGear(actor, context = {}) {
    if (!context.pilgrimage || step(actor) !== 'sell') return false;
    actor.firstDay.stage = 'introduction';
    return true;
  }
  function finishGuide(actor, {trackVault=false, alreadySealed=false}={}) {
    if (step(actor) !== 'farewell') return false;
    actor.firstDay.stage = 'done';
    if (alreadySealed) actor.firstDay.vaultIntro = 'complete';
    else if (trackVault) {
      actor.firstDay.vaultIntro = 'pending';
      actor.trackedTask = 'first-day';
    }
    if ((!trackVault || alreadySealed) && actor.trackedTask === 'first-day') delete actor.trackedTask;
    return true;
  }
  function recordVaultSeal(actor, run, enemy) {
    if (actor.firstDay?.vaultIntro !== 'pending' || run?.r !== 1 || run.f !== 0 ||
        run.tutorial || enemy?.tutorial || !enemy?.lieutenant) return false;
    actor.firstDay.vaultIntro = 'complete';
    return true;
  }
  function conversation(actor, guideStep, context = {}) {
    if (!actor?.path) return null;
    const day = actor.firstDay;
    const line = (id, action) => ({id, action});
    if ((!context.pilgrimage || !day) && actor.gd === 15 && actor.seen?.['guide.farewell.pending']) {
      return line('legacy-farewell', 'legacyFarewell');
    }
    if (actor.gd < 0 || actor.gd >= 15) return null;
    if (!day || day.stage === 'dojo') {
      if (context.pilgrimage && (day || actor.gd<4)) return null;
      if (!guideStep || !(guideStep.say ?? guideStep.id !== 'chest') ||
          actor.seen?.['guide.read.' + actor.gd]) return null;
      return line('legacy-' + guideStep.id, 'legacy');
    }
    switch (step(actor)) {
      case 'hunt':
        if (!day.directions) return line('gull-hunt', 'hunt');
        return day.approachOffered && !day.approach ? line('gull-approach', 'approach') : null;
      case 'reward': return line('gull-reward', 'reward');
      case 'equip':
        if (!actor.inv?.some(it => it.id === actor.gk)) return line('gift-unavailable', 'storedGift');
        return day.equipDirections ? null : line('equip-gift', 'equip');
      case 'sell':
        if (day.oldWeapon && day.oldWeapon===actor.starterWeapon?.id) return line('keep-starter','keepGear');
        if (context.pilgrimage && !day.saleDirections) return line('keep-or-sell-weapon', 'keepGear');
        if (!actor.inv?.some(it => it.id === day.oldWeapon)) return line('old-weapon-unavailable', 'missing');
        return day.saleDirections ? null : line('sell-old-weapon', 'sell');
      case 'introduction': return line('reid-introduction', 'introduction');
      case 'farewell': return line('vault-invitation-farewell', 'farewell');
      default: return null;
    }
  }
  const pending = (actor, guideStep, context) => !!conversation(actor, guideStep, context);
  function trackedObjectives(actor,context={}) {
    if(!actor?.path)return {tasks:[],tamsinPending:false};
    const tasks=[], day=actor.firstDay, stage=step(actor);
    const target=(kind,fields={})=>({kind,...fields});
    const tamsin=target('npc',{role:'tamsin',region:1});
    const task=(stepId,action,where,progress)=>tasks.push({taskId:'first-day',stepId,action,status:'active',target:where,...(progress?{progress}:{})});
    const count=day?.gulls||0;
    const progress={label:'Harbor Gulls',current:count,total:3,complete:count===3};
    const ship=actor.prologue;
    if(actor.gd<0 && actor.tut===0 && ship && Prologue.active(ship)) {
      const phase=ship.phase, tool=Prologue.toolFor[phase], viewed=ship.tools?.includes(tool);
      const actions={rescue:'Hold on for Tamsin’s rescue',name:'Tell Tamsin your name',home:'Tell Tamsin where you are from',walk:'Walk over to Tamsin on deck',cargo:'Help with the rope',arrival:'Walk down the gangplank'};
      const names={map:'the map',bag:'your Bag',hero:'Character',ledger:'the Ledger'};
      task('ship-'+phase,tool&&!viewed?'Open '+names[tool]:actions[phase]||'Speak to Tamsin aboard the Marigold',context.guideStep?.target||null);
    } else if((!context.pilgrimage || !day && actor.gd>=4) && (!day || stage==='dojo') && actor.gd>=0 && actor.gd<15 && context.guideStep?.action) {
      const legacy=context.guideStep;
      task(legacy.id,legacy.action,legacy.target||null);
    }
    switch(stage) {
      case 'hunt': task(stage,'Defeat three Harbor Gulls',target('creature',{species:'b102',region:1,starterGulls:true}),progress);break;
      case 'reward': task(stage,'Talk to Tamsin',tamsin,progress);break;
      case 'equip': {
        const carried=actor.inv?.some(it=>it.id===actor.gk);
        task(stage,carried?'Equip the weapon Tamsin gave you':'Talk to Tamsin about the weapon you put away',carried?target('menu',{tab:'bag',itemId:actor.gk}):tamsin);
        break;
      }
      case 'sell': {
        if(day.oldWeapon && day.oldWeapon===actor.starterWeapon?.id){
          task('keep-starter','Talk to Tamsin about keeping your first weapon',tamsin);
          break;
        }
        if(context.pilgrimage && !day.saleDirections){
          task('keep-or-sell','Talk to Tamsin about keeping or selling your old weapon',tamsin);
          break;
        }
        const carried=actor.inv?.some(it=>it.id===day.oldWeapon);
        const banked=actor.bank?.items?.some(it=>it.id===day.oldWeapon);
        if(carried)task(stage,'Sell your old weapon at the stall',target('npc',{role:'stallkeep',region:1,itemId:day.oldWeapon}));
        else if(banked)task('withdraw','Withdraw your old weapon from the bank',target('npc',{role:'banker',region:1,itemId:day.oldWeapon}));
        else task('missing','Talk to Tamsin about your old weapon',tamsin);
        break;
      }
      case 'introduction': case 'farewell': task(stage,'Talk to Tamsin',tamsin);break;
      case 'meet': task(stage,'Meet Reid at the town nursery',target('npc',{role:'reid',region:1}));break;
      case 'activity': {
        const lesson=ReidLessons.state(actor).active;
        const action=lesson ? ReidLessons.titles[lesson] : 'Choose an activity with Reid';
        task(lesson?'activity-'+lesson:stage,action,target('reid',{lesson:lesson||null}));
        break;
      }
    }
    if(day?.vaultIntro === 'pending') {
      const run=context.dungeon ?? actor.dungeon;
      const inVault=run?.r===1 && !run.tutorial;
      if(inVault)task('vault-seal','Recover the first seal in the Bilge Vaults',target('seal',{region:1,floor:0}));
      else task('vault-entry','Enter the Bilge Vaults on Floor 1',target('stairs',{region:1}));
    }else if(day?.vaultIntro === 'complete'){
      tasks.push({taskId:'first-day',stepId:'vault-seal',action:'Recovered the first Bilge Vaults seal',status:'complete',target:null});
    }
    if(!context.pilgrimage && day?.dojoReturn && actor.path) {
      let rank=1;
      while(rank<=8 && actor.dj?.[rank]?.ranked)rank++;
      const known=rank===1 || actor.region===rank || actor.been?.[rank];
      const name=rank<=8 && known ? Dojo.MASTERS[rank-1].name : 'the master';
      if(rank<=8)tasks.push({taskId:'dojo-return',stepId:'rank-'+rank,
        action:'Challenge '+name+' at the '+Content.REGIONS[rank-1].name+' dojo',
        status:'available',target:target('npc',{role:'master',region:rank})});
    }
    return {tasks,tamsinPending:pending(actor,context.guideStep,context)};
  }
  return { begin, gull, victory, reidActivity, step, keepGear, finishGuide, recordVaultSeal, conversation, pending, trackedObjectives, columns, rows, script, tasks, deckTask, techniqueRound, dummyTask, tableChoice, grade, dialogue };
})();
if (typeof module !== 'undefined') module.exports = FirstDay;
