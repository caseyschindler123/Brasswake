// Cash visits and public observations. Monetary settlement belongs to Poker.
const PokerSession = (() => {
  const P = typeof Poker === 'undefined' ? require('./poker') : Poker;
  const mastery = typeof SqlMastery === 'undefined' ? require('./sql_mastery') : SqlMastery;
  const units = ['0','I','II','III','IV','V','VI','VII','VIII'];
  const key = id => 'p:' + (typeof id==='number' && id>0 && id<=20 ? 'gallery-'+id : id);
  const day = world => Math.floor((world.calendar?.elapsedMs || 0) / 5400000);
  // Cash limits belong to a visit. An adventurer's purse only caps the
  // initial budget. No part of a poker loss is charged to their world wallet.
  function savedVisit(world,id) {
    const v=world.cardRooms?.[key(id)];
    return v?.day===day(world) ? v : null;
  }
  function breakLeft(world,id) {
    return savedVisit(world,id)?.rest || 0;
  }
  function visit(world,row,bb) {
    const prev=savedVisit(world,row.id);
    const same=prev?.bb===bb && !prev.rest;
    const trip=(prev?.trip||0)+(prev?.rest?1:0);
    const seed=[world.calendar?.seed,day(world),row.id,bb].join('/')+(trip?'/'+trip:'');
    const limit=row.maxBuy??Infinity;
    const initial=Math.min(limit,(40+Math.floor(mastery.actionRoll(seed)*61))*bb);
    // Keep the stack and mood from saves that predate cash limits.
    const funded=same && Number.isSafeInteger(prev.stack) && prev.stack>=0 &&
      prev.stack+(prev.reserve||0)>=20*bb;
    const stack=funded ? prev.stack : initial;
    const bought=funded ? prev.bought??Math.max(initial,stack) : initial;
    const roll=mastery.actionRoll(seed+'/pocket');
    const allowance=roll<.35 ? 0 : roll<.79 ? 60 : roll<.96 ? 120 : 180;
    const reserve=(funded ? prev.reserve : null) ?? Math.max(0,Math.min(limit-bought,allowance*bb));
    const add=stack<20*bb ? Math.min(reserve,60*bb-stack) : 0;
    return {stack:stack+add,bought:bought+add,reserve:reserve-add,
      mood:same?prev.mood:null,trip,add};
  }
  function signature(world, rows, bb) {
    return JSON.stringify([bb,...rows.map(row=>[row.seat,row.id,visit(world,row,bb).stack])]);
  }
  function lineUp(session, rows, world, notes) {
    const former = session.rows || [];
    const oldButton = session.positions?.[session.btn] ?? session.btn;
    const joins = rows.filter(row=>!former.some(p=>p.id===row.id));
    if (former.length) {
      for (const row of former) if (!rows.some(p=>p.id===row.id)) {
        const saved=savedVisit(world,row.id);
        // The table log is newest first. History reverses it for reading.
        notes.unshift(row.name+(saved?.rest && !saved.stack ? ' leaves after going broke.' : ' cashes out.'));
      }
      for (const row of joins) notes.unshift(row.name+' takes a seat.');
    }
    const ids = ['you', ...rows.map(r=>r.id)];
    const positions = [0, ...rows.map(r=>r.seat)];
    const stacks = [session.stacks[0]];
    const bots = [null], pockets=[null];
    for (const row of rows) {
      const prev = session.ids?.indexOf(row.id) ?? -1;
      const staying=prev>0 && !breakLeft(world,row.id);
      const entry=staying && !savedVisit(world,row.id) && session.stacks[prev]>=20*session.bb ?
        {...session.pockets[prev],stack:session.stacks[prev]} : visit(world,row,session.bb);
      const bot = P.mkBot(P.person(row.id,row.name,row.bb),ids.length,
        staying ? P.mood(session.bots[prev]) : entry.mood, session.sessionKey);
      const {stack,bought,reserve,trip}=entry;
      bot.protect=stack-bought>=40*session.bb &&
        (bot.p.reaction==='retreat' || mastery.actionRoll(row.id+'/protect')<.5);
      if (entry.add) notes.unshift(row.name+' adds '+entry.add+' gold.');
      if (prev>0 && !staying) notes.unshift(row.name+' starts a new visit.');
      stacks.push(stack);
      pockets.push({bought,reserve,trip});
      bots.push(bot);
    }
    Object.assign(session,{ids,positions,rows,stacks,bots,pockets,names:['You',...rows.map(r=>r.name)],
      btn:Math.max(0,positions.findIndex(pos=>pos>oldButton))});
  }
  function storeCash(session, world) {
    const today=day(world), bb=session.bb, table=(session.r||0)*10+(session.table||0);
    const seated=session.ids.slice(1).map(key);
    const saved=Object.entries(world.cardRooms||{}).filter(([k,v])=>v?.day===today && !seated.includes(k));
    // Only completed hands at this table advance breaks. Reopening a menu
    // or visiting another table cannot bring an opponent back early.
    world.cardRooms=Object.fromEntries(saved.slice(seated.length-192));
    for(const v of Object.values(world.cardRooms)) {
      if(v.table!==table || !(v.rest>0))continue;
      v.rest--;
      if(v.rest)continue;
      v.trip=(v.trip||0)+1;
      delete v.stack; delete v.mood; delete v.bought; delete v.reserve;
    }
    for(let i=1;i<session.ids.length;i++) {
      const bot=session.bots[i], id=session.ids[i], stack=session.stacks[i];
      const {bought,reserve,trip}=session.pockets[i];
      const mood=P.mood(bot);
      const roll=mastery.actionRoll([world.calendar?.seed,today,id,trip,bot.hands,stack,'cash'].join('/'));
      const short=stack<20*bb;
      const stopChance=bot.p.reaction==='chase' ? .08 : .28;
      const done=short && (stack+reserve<20*bb || roll<stopChance);
      const ahead=stack-bought>=60*bb;
      const bank=ahead && bot.hands>=6 && roll<(bot.protect ? .11 : .035);
      const rest=done||bank ? 8+Math.floor(mastery.actionRoll(id+'/'+trip+'/'+roll)*13) : 0;
      world.cardRooms[key(id)]={bb,stack,mood,day:today,table,bought,reserve,trip,rest};
    }
  }
  function observe(session, actor) {
    const book = actor.pokerBook ||= {};
    for (let i=1;i<session.ids.length;i++) {
      const id = key(session.ids[i]);
      const entry = book[id] ||= {hands:0,sessions:0,calls:0,raises:0,limps:0};
      if (entry.visit !== session.sessionKey) { entry.sessions++; entry.visit=session.sessionKey; }
      entry.hands++;
      for (const move of session.moves.filter(m=>m.seat===i)) {
        if (move.type==='call') entry.calls++;
        if (move.type==='raise') entry.raises++;
        if (!move.street && move.type==='call' && move.amount===session.bb && move.stack>move.amount) entry.limps++;
      }
    }
    // Keep notes when retiring old, observation-only entries.
    const entries=Object.keys(book);
    if(entries.length>256) for(const id of entries.filter(id=>!book[id].note).slice(0,entries.length-256)) delete book[id];
  }
  function note(actor,id,text) {
    const book=actor.pokerBook ||= {};
    const item=book[key(id)] ||= {hands:0,sessions:0,calls:0,raises:0,limps:0};
    item.note=String(text).trim().slice(0,160);
  }
  function lines(actor,id) {
    const row=actor.pokerBook?.[key(id)];
    if(!row?.hands)return ['First meeting at the table.'];
    const result=[row.hands+(row.hands===1?' hand':' hands')+' together · '+row.sessions+(row.sessions===1?' visit':' visits')];
    if (row.hands>=3) {
      result.push(row.calls+' calls · '+row.raises+' bets or raises');
      if(row.limps>=3)result.push('Has called the big blind before the flop several times.');
    }
    return result;
  }
  // Only moves that are already visible can affect the read.
  // Old Open checkpoints can have just the street marker or only the read log.
  const spent = s => (Number.isInteger(s.readSt) && s.readSt>=0) || !!s.reads?.length;
  function eligible(s,seat) {
    const h=s.h;
    if (!Number.isInteger(seat)||seat<1||seat>=h.n||h.out[seat]||h.out[0]||h.over||h.to!==0||s.busy||
        spent(s)||h.stack[0]<=0) return false;
    if (s.choice && s.choice.street===h.street && s.choice.seat!==seat) return false;
    return h.stack[seat]>0 || s.moves.some(m=>m.seat===seat&&m.street===h.street&&m.amount>0);
  }
  function target(s) {
    const last=s.moves.findLast(m=>m.type==='raise'&&eligible(s,m.seat));
    return last?.seat ?? s.names.findIndex((_,i)=>eligible(s,i));
  }
  function startStreet(s) {
    const h=s.h;
    if (s.viewStreet===h.street) return;
    s.viewStreet=h.street;
    s.circles=s.bots.map(b=>b?P.circle(b):0);
    s.displays=s.bots.map(b=>b?P.impression(b,h):0);
    s.choice=null;
    s.draft='';
    s.reading=false;
  }
  function choose(s,seat,world) {
    if(!eligible(s,seat))return null;
    if (s.choice) return s.choice;
    const street=s.h.street, circle=s.circles[seat];
    const receipt=['poker',s.sessionKey,s.handNo,street].join(':');
    const decision=mastery.policy({kind:'ordinary',circle,receipt},mastery.summary(world,circle),
      {roll:()=>mastery.actionRoll(receipt)});
    return s.choice={street,seat,circle,display:s.displays[seat],automatic:!decision.prompt,
      seed:Math.floor(mastery.actionRoll(receipt+':form')*2147483646)+1};
  }
  function resolve(s,grade,sql='',err='') {
    const c=s.choice;
    if(!c||!eligible(s,c.seat)||c.street!==s.h.street)return false;
    const labels=['very unsure','uncertain','undecided','confident','very confident'];
    const label=grade==='correct'?labels[c.display]:c.display>2?'fairly comfortable':c.display<2?'uneasy':'hard to judge';
    const tell=grade==='wrong'||err?'':s.names[c.seat]+' looks '+label+'.';
    s.readSt=c.street;
    s.reads.unshift({name:s.names[c.seat],sql,grade,tell,err,st:c.street,automatic:c.automatic});
    s.choice=null;
    s.reading=false;
    s.draft='';
    return true;
  }
  function reaction(bot,hand,gesture,leaving=false) {
    if (!gesture || !hand.over || !bot.visible || hand.stack[bot.me]>=hand.start[bot.me]) return gesture;
    // A player can comment on their own loss. Never name an unshown hand.
    if (bot.visible<2 || bot.hands%3!==1) return gesture;
    if (bot.p.reaction==='impatient' && (leaving || !hand.stack[bot.me])) return gesture;
    const line = bot.p.reaction==='retreat' ? 'I should have let that one go.' :
      bot.p.reaction==='impatient' ? 'Come on. Deal.' : 'There goes half my evening.';
    return gesture+' “'+line+'”';
  }
  function wager(hand,fraction) {
    const legal=P.legal(hand);
    if(!legal.canRaise)return null;
    const total=hand.cur+Math.ceil((hand.pot+legal.call)*fraction);
    return Math.max(legal.minTo,Math.min(legal.maxTo,total));
  }
  function shortfall(session) {
    return session.open ? 0 : Math.max(0,100*session.bb-session.stacks[0]);
  }
  const wallet = (actor,source) => source==='bank'?actor.bank:source==='purse'?actor:null;
  const validGold = n => Number.isSafeInteger(n) && n>=0;
  function buyIn(actor,r,amount,source,save) {
    const funds=wallet(actor,source);
    if(actor.casino || !validGold(amount) || !amount || !validGold(funds?.gold) || funds.gold<amount)return false;
    const previous=actor.casino;
    funds.gold-=amount;
    actor.casino={r,stack:amount};
    if(save())return true;
    funds.gold+=amount;
    actor.casino=previous;
    return false;
  }
  // The saved stack excludes all committed chips. Recovery and exit consume it once.
  function payOut(actor,save=()=>true) {
    const cash=actor.casino;
    if(!validGold(cash?.stack)||!validGold(actor.bank?.gold)||!validGold(actor.bank.gold+cash.stack))return false;
    actor.bank.gold+=cash.stack;
    actor.casino=null;
    if(save())return true;
    actor.bank.gold-=cash.stack;
    actor.casino=cash;
    return false;
  }
  // The hand record and chip playback remain a receipt for the settled pot.
  // Newly purchased chips enter the next deal through session.stacks.
  function topUp(session,actor,save) {
    const due=shortfall(session),cash=actor.casino,funds=wallet(actor,session.source??'purse');
    if(!due||!session.settled||!session.h?.over||!cash||cash.stack!==session.stacks[0]||
       cash.r!==session.r||!validGold(due)||!validGold(funds?.gold)||funds.gold<due)return false;
    funds.gold-=due;
    cash.stack+=due;
    if(!save()){
      funds.gold+=due;
      cash.stack-=due;
      return false;
    }
    session.stacks[0]=cash.stack;
    session.buy+=due;
    return true;
  }
  return {wager,shortfall,buyIn,payOut,topUp,visit,breakLeft,signature,lineUp,storeCash,observe,note,lines,spent,eligible,target,startStreet,choose,resolve,
    reaction,numeral:i=>units[i],savedNote:(actor,id)=>actor.pokerBook?.[key(id)]?.note || ''};
})();
if(typeof module!=='undefined')module.exports=PokerSession;
