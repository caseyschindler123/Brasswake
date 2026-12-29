// Cash visits and public observations. Monetary settlement belongs to Poker.
const PokerSession = (() => {
  const P = typeof Poker === 'undefined' ? require('./poker') : Poker;
  const mastery = typeof SqlMastery === 'undefined' ? require('./sql_mastery') : SqlMastery;
  const units = ['0','I','II','III','IV','V','VI','VII','VIII'];
  const key = id => 'p:' + (typeof id==='number' && id>0 && id<=20 ? 'gallery-'+id : id);
  const day = world => Math.floor((world.calendar?.elapsedMs || 0) / 5400000);
  function visit(world, row, bb) {
    const value = world.cardRooms?.[key(row.id)];
    if (value?.day === day(world) && value.bb === bb && Number.isSafeInteger(value.stack) && value.stack >= bb*20)
      return value;
    // Reopening the buy-in menu must not reroll the displayed stacks.
    const roll = mastery.actionRoll([world.calendar?.seed,day(world),row.id,bb].join('/'));
    return {stack:Math.min(row.maxBuy??Infinity,(40+Math.floor(roll*61))*bb), mood:value?.day === day(world) ? value.mood : null};
  }
  function signature(world, rows, bb) {
    return JSON.stringify([bb,...rows.map(row=>[row.seat,row.id,visit(world,row,bb).stack])]);
  }
  function lineUp(session, rows, world, notes) {
    const former = session.rows || [];
    const oldButton = session.positions?.[session.btn] ?? session.btn;
    const joins = rows.filter(row=>!former.some(p=>p.id===row.id));
    if (former.length) {
      for (const row of former) if (!rows.some(p=>p.id===row.id)) notes.push(row.name+' leaves the table.');
      for (const row of joins) notes.push(row.name+' takes a seat.');
    }
    const ids = ['you', ...rows.map(r=>r.id)];
    const positions = [0, ...rows.map(r=>r.seat)];
    const stacks = [session.stacks[0]];
    const bots = [null];
    for (const row of rows) {
      const prev = session.ids?.indexOf(row.id) ?? -1;
      const entry = visit(world,row,session.bb);
      let stack = prev>0 ? session.stacks[prev] : entry.stack;
      if (stack < 20*session.bb) {
        stack = Math.min(row.maxBuy??Infinity,60*session.bb);
        notes.push(row.name+' buys back in.');
      }
      const bot = P.mkBot(P.person(row.id,row.name,row.bb),ids.length,
        prev>0 ? P.mood(session.bots[prev]) : entry.mood, session.sessionKey);
      stacks.push(stack);
      bots.push(bot);
    }
    Object.assign(session,{ids,positions,rows,stacks,bots,names:['You',...rows.map(r=>r.name)],
      btn:Math.max(0,positions.findIndex(pos=>pos>oldButton))});
  }
  function storeCash(session, world) {
    const today = day(world);
    const saved = Object.entries(world.cardRooms || {}).filter(([,v])=>v?.day===today).slice(-192);
    world.cardRooms = Object.fromEntries(saved);
    for (let i=1;i<session.ids.length;i++) world.cardRooms[key(session.ids[i])] =
      {bb:session.bb, stack:session.stacks[i], mood:P.mood(session.bots[i]), day:today};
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
  function reaction(bot,hand,gesture) {
    if (!gesture || !hand.over || !bot.visible || hand.stack[bot.me]>=hand.start[bot.me]) return gesture;
    // A player can comment on their own loss. Never name an unshown hand.
    if (bot.visible<2 || bot.hands%3!==1) return gesture;
    if (bot.p.reaction==='impatient' && !hand.stack[bot.me]) return gesture;
    const line = bot.p.reaction==='retreat' ? 'I should have let that one go.' :
      bot.p.reaction==='impatient' ? 'Come on. Deal.' : 'There goes half my evening.';
    return gesture+' “'+line+'”';
  }
  return {visit,signature,lineUp,storeCash,observe,note,lines,spent,eligible,target,startStreet,choose,resolve,
    reaction,numeral:i=>units[i],savedNote:(actor,id)=>actor.pokerBook?.[key(id)]?.note || ''};
})();
if(typeof module!=='undefined')module.exports=PokerSession;
