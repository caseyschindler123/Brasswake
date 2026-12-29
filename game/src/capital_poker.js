/* Capital Open field state. Poker owns individual decisions, betting and side pots. */
const CapitalPoker = (() => {
  const fee = 500, starting = 2000, handsPerLevel = 8;
  const prizes = [12000,7200,4500,3000,2100,1200];
  const ladder = [[10,20],[15,30],[25,50],[50,100],[75,150],[100,200],[150,300],[250,500],[400,800],[600,1200],[1000,2000],[1500,3000],[2500,5000],[4000,8000],[6000,12000]];
  const stakes = [
    {name:'Low stakes',bb:2}, {name:'Mid stakes',bb:10},
    {name:'High stakes',bb:50}, {name:'High roller',bb:200}
  ];
  const houses = ['Ashford','Briar','Cairn','Dale','Eastbank','Fallow','Grove','Holt','Inlet','Jarrow','Keld','Lowry'];
  const engine = () => typeof module === 'undefined' ? Poker : require('./poker');

  function weekend(date) {
    const day = date.getDay();
    if (day !== 0 && day !== 6) return null;
    const saturday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (day === 0 ? 1 : 0), 12);
    return saturday.getFullYear()*10000 + (saturday.getMonth()+1)*100 + saturday.getDate();
  }
  function random(run, operation) {
    return engine().withRandom(() => {
      run.seed = (Math.imul(run.seed,1664525)+1013904223)>>>0;
      return run.seed/4294967296;
    }, operation);
  }
  function enter(record, date, owner, name, gold, seed) {
    const key = weekend(date);
    if (key === null || key <= (record?.weekend || 0) || record?.run || gold < fee) return null;
    const entrants = Array.from({length:60}, (_,i) => ({id:i,chips:starting,table:Math.floor(i/6)}));
    return {weekend:key, results:record?.results || [], run:{owner,name,seed:seed>>>0,round:0,entrants,buttons:{},hand:null,finish:null,champion:null,profileVersion:1}};
  }
  // These names are part of old tournament checkpoints. Never draw them from
  // tonight's cash roster, or advance skill when the blind level changes.
  const given = ['Kes','Lorn','Mott','Nix','Orla'];
  const name = (run,id) => id===0 ? run.name : given[(id-1)%5]+' '+houses[Math.floor((id-1)/5)];
  const profile = id => id>0 && id<=20
    ? {...engine().person('gallery-'+id,name(null,id),stakes[Math.floor((id-1)/5)].bb),id:'open-'+id}
    : engine().person('open-'+id,id ? name(null,id) : 'You',50);
  function bot(run,id,n) {
    const entrant = run.entrants.find(e=>e.id===id);
    const participant = engine().mkBot(profile(id),n,entrant.mood,run.owner+'/'+run.seed);
    participant.ids = run.entrants.filter(e=>e.table===entrant.table&&e.chips>0).map(e=>e.id);
    return participant;
  }
  function remember(run,id,participant) {
    const entrant = run.entrants.find(e=>e.id===id);
    if (!entrant || !id || participant.p.id!=='open-'+id) throw new Error('Mismatched tournament player');
    run.profileVersion = 1;
    entrant.mood = engine().mood(participant);
  }
  const tables = run => Object.values(Object.groupBy(run.entrants.filter(e=>e.chips>0), e=>e.table));
  const blinds = round => ladder[Math.min(ladder.length-1,Math.floor(round/handsPerLevel))];
  const button = (run,seats) => {
    const prior = run.buttons[seats[0].table];
    const byId = seats.slice().sort((a,b)=>a.id-b.id);
    const next = byId.find(e=>prior===undefined || e.id>prior) || byId[0];
    run.buttons[next.table] = next.id;
    return seats.indexOf(next);
  };
  function deal(run, seats) {
    const [sb,bb] = blinds(run.round);
    return random(run, () => engine().deal(bb,seats.map(e=>e.chips),button(run,seats),sb));
  }
  function simulate(run,seats) {
    const P = engine(), hand = deal(run,seats), table = P.mkTable(seats.length);
    const bots = seats.map(e=>bot(run,e.id,seats.length));
    bots.forEach((participant,i)=>P.botStart(participant,hand,i));
    random(run,()=>{
      while(!hand.over){
        const i=hand.to, board=hand.board.slice(), street=hand.street;
        const move=P.decide(bots[i],hand,table);
        P.act(hand,move.type,move.amt);
        if(move.type!=='fold')P.track(table,hand,i,move.type,board,street);
      }
    });
    bots.forEach((participant,i)=>{
      P.botEnd(participant,hand);
      if (seats[i].id) remember(run,seats[i].id,participant);
    });
    return {seats,hand};
  }
  function rebalance(run) {
    const active = run.entrants.filter(e=>e.chips>0);
    const keep = Math.ceil(active.length/6);
    const groups = tables(run).sort((a,b)=>b.length-a.length || a[0].table-b[0].table);
    if (keep===1) {
      active.forEach(e=>{e.table=0;});
      return;
    }
    const destinations = groups.slice(0,keep);
    const loose = groups.slice(keep).flat();
    const least = () => destinations.reduce((a,b)=>a.length<=b.length?a:b);
    const move = (e,to) => {e.table=to[0].table;to.push(e);};
    loose.forEach(e=>move(e,least()));
    for(;;){
      const most=destinations.reduce((a,b)=>a.length>=b.length?a:b), few=least();
      if(most.length-few.length<2)break;
      move(most.pop(),few);
    }
  }
  function round(run, heroHand) {
    if(run.champion!==null)return;
    const groups=tables(run);
    const live=groups.flat().length;
    const busted=[];
    for(const seats of groups){
      const {hand}=seats[0].id===0&&heroHand ? {hand:heroHand} : simulate(run,seats);
      seats.forEach((e,i)=>{e.chips=hand.stack[i];if(!e.chips)busted.push({id:e.id,start:hand.start[i]});});
    }
    busted.sort((a,b)=>a.start-b.start||a.id-b.id);
    for(let index=0;index<busted.length;){
      const from=index++;
      while(index<busted.length&&busted[index].start===busted[from].start)index++;
      const place=live-index+1, count=index-from;
      const pool=Array.from({length:count},(_,i)=>prizes[place+i-1]||0).reduce((a,b)=>a+b,0);
      const hero=busted.slice(from,index).findIndex(e=>e.id===0);
      if(hero>=0&&!run.finish)run.finish={place, prize:Math.floor(pool/count)+(hero<pool%count?1:0),tie:count};
    }
    run.round++;
    const remaining=run.entrants.filter(e=>e.chips>0);
    if(remaining.length===1){
      run.champion=remaining[0].id;
      if(run.champion===0)run.finish={place:1,prize:prizes[0],tie:1};
    }else rebalance(run);
  }
  function withdraw(run) {
    const [hero,...others] = run.entrants.filter(e=>e.chips>0);
    const share = Math.floor(hero.chips/others.length), odd = hero.chips%others.length;
    others.forEach((e,index)=>{e.chips+=share+(index<odd?1:0);});
    hero.chips=0;
    run.finish={place:0,prize:0,tie:1};
    if(others.length===1)run.champion=others[0].id;
    else rebalance(run);
  }
  function complete(record, forfeited=false) {
    const run=record.run;
    if(!run || run.champion===null || !run.finish)return 0;
    const result={weekend:record.weekend,owner:run.owner,player:run.name,champion:name(run,run.champion),
      place:forfeited?0:run.finish.place,prize:forfeited?0:run.finish.prize};
    record.results=[result,...record.results].slice(0,12);
    record.run=null;
    return result.prize;
  }
  function pack(session) {
    const {previousHand, ...play} = session;
    play.profileVersion = 1;
    return JSON.parse(JSON.stringify(play,(_,value)=>{
      if (ArrayBuffer.isView(value)) return {bytes:btoa(String.fromCharCode(...new Uint8Array(value.buffer))),float:value instanceof Float32Array};
      return value;
    }));
  }
  function unpack(snapshot,run) {
    const play = JSON.parse(JSON.stringify(snapshot),(_,value)=>{
      if (!value || typeof value.bytes!=='string') return value;
      const bytes=Uint8Array.from(atob(value.bytes),ch=>ch.charCodeAt(0));
      return value.float ? new Float32Array(bytes.buffer) : bytes;
    });
    if (!Array.isArray(play.moves)) play.draft='';
    play.streetSeen ??= play.askSt ?? -1;
    play.moves ??= [];
    play.reads = (play.reads||[]).map(read=>read.grade?read:{st:read.st});
    delete play.past;
    delete play.theirs;
    delete play.askSt;
    const ids = run && tables(run).find(group=>group.some(e=>!e.id))?.map(e=>e.id);
    for (const [i,participant] of (play.bots||[]).entries()) if(participant){
      delete participant.f;
      delete participant.asked;
      if (!participant.p?.id && play.names?.[i]) {
        // Completed hands may describe the previous table, before rebalancing.
        const id = Array.from({length:59},(_,j)=>j+1).find(j=>name(null,j)===play.names[i]) ?? ids?.[i];
        if (id) {
          const restored = run ? bot(run,id,play.h.n) : engine().mkBot(profile(id),play.h.n);
          restored.tilt = Math.max(restored.tilt,Math.min(100,(participant.tilt || 0)*20));
          engine().botStart(restored,play.h,i);
          play.bots[i] = restored;
        }
      }
    }
    play.profileVersion = 1;
    return play;
  }
  return {pack,unpack,fee,starting,prizes,stakes,weekend,random,enter,name,profile,bot,remember,tables,blinds,deal,round,withdraw,complete};
})();
if(typeof module!=='undefined')module.exports=CapitalPoker;
