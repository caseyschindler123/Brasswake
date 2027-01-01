// Cash seating follows local hours. Game state owns wagers, bankroll and reactions.
const PokerRoom = (() => {
  const calendar = () => typeof WorldCalendar === 'undefined' ? require('./world_calendar') : WorldCalendar;
  const poker = () => typeof Poker === 'undefined' ? require('./poker') : Poker;
  const resting = (world,row) => world.cardRooms ?
    (typeof PokerSession==='undefined' ? require('./poker_session') : PokerSession).breakLeft(world,row.id) : 0;
  const capital = () => typeof CapitalPoker === 'undefined' ? require('./capital_poker') : CapitalPoker;
  const travelers = () => typeof Adventurers === 'undefined' ? require('./adventurers') : Adventurers;
  const worldOf = account => account.worlds?.[account.world] || account;
  const visits = new WeakMap(), streets = new WeakMap(), arrivals = new WeakMap(), regulars = new Map();
  const roomKey = (r,table) => r * 10 + table;
  const stake = (r,table) => table ? capital().stakes[table-1].bb : poker().ROOM[r-1].bb;
  function mix(value) {
    let n = Math.imul(value ^ value >>> 16, 0x7feb352d);
    n = Math.imul(n ^ n >>> 15, 0x846ca68b);
    return (n ^ n >>> 16) >>> 0;
  }
  function attendance(hour,roll) {
    const full = hour<5 ? 65 : hour<9 ? 50 : hour<17 ? 75 : hour<20 ? 90 : 95;
    if (roll % 100 < full) return 5;
    return hour<9 && Math.floor(roll/100)%2===0 ? 3 : 4;
  }
  // Reuse the existing cash portraits. Each house has its own relief players
  // so breaks cannot put the same person at two tables or back in their seat.
  const reliefNames=['Iden','Tess','Bryn','Vera','Leon'];
  const houses=['Reed','Dray','Bale','Crane','Flint','Lye','Snow','Ash','Ball','Greaves','Fenn','Lock'];
  function housePlayers(r,table) {
    const key=roomKey(r,table);
    if(!regulars.has(key)) {
      // Gallery reserves are existing weekend visitors. The four weekday pools
      // are disjoint from one another and from the remaining gallery extras.
      const names=table ? Array.from({length:5},(_,i)=>capital().name(null,(table-1)*5+i+1)) :
        poker().regulars(r).map(p=>p.name);
      const house=houses[table?7+table:r-1];
      names.push(...reliefNames.map(given=>given+' '+house));
      regulars.set(key,names.map((name,i)=>{
        const id=i>=5?'reserve-'+key+'-'+i:table?'gallery-'+((table-1)*5+i+1):'regular-'+((r-1)*5+i+1);
        const actor={kind:'folk',r,name,venueId:id};
        return {id,name,actor,bb:stake(r,table),role:table?'Gallery regular':'Local regular',
          hours:['Mornings','Afternoons','Evenings','Late nights','All hours'][i]||'On call'};
      }));
    }
    return regulars.get(key);
  }

  // Only off-duty street extras are offered by the scene. It owns placement,
  // eligibility and return to work. No scene actors are serialized with a hand.
  function residents(account,rows) {
    const pool=[];
    for(const {e,slot,asleep} of rows) {
      if(!asleep || !e.hidden || !e.pokerOrigin || e.dead || e.busy || e.quest || e.venueId ||
        e.station || e.fieldId || e.lessonRole || e.name==='City watch')continue;
      const r=e.r,table=r===8?slot%5:0;
      const source=e.sub==='Aldermoot'?'city':e.sub==='Harbour crew'?'harbour':'street';
      pool.push({id:'local-'+r+'-'+source+'-'+slot,name:e.name,r,table,
        actor:e.pokerOrigin,role:'Town resident',bb:stake(r,table),hours:'Off duty'});
    }
    streets.set(worldOf(account),pool);
  }
  // A returning traveler can plan a stop before reaching the end of a leg.
  // Leave their purse and bank alone. These only qualify the usual buy-in.
  function canVisit(a,r,table=0) {
    return !!a && a.region===r && Number.isInteger(a.id) && a.id>=0 && a.id<travelers().lawfulCount && a.id%7!==0 &&
      a.hp>0 && !a.corpse && !a.voyage && !a.landing && !a.scene && !a.hunt && !a.pursuit && !a.rb &&
      travelers().home(a.id)===r && (r===8 ? a.id%5 : 0)===table && a.purse+a.bank>=20*stake(r,table);
  }
  function guest(a,r,table) {
    const look=travelers().describe(a);
    const bb=stake(r,table);
    const {id,life,identityLife,region}=a;
    const actor={kind:'adventurer',r,name:look.name,outfit:look.outfit,carried:look.gear,
      adventurer:{id,life,identityLife,region}};
    return {id:'traveler-'+id+'-'+life,name:look.name,actor,bb,maxBuy:Math.floor(a.purse+a.bank),
      role:'Adventurer',hours:'After an outing'};
  }
  function visitor(a,r,table=0) {
    return a?.lodged && a.at && !a.leg && !a.returning && canVisit(a,r,table) ? guest(a,r,table) : null;
  }
  function attending(world,a) {
    return !!a && world.adventurers?.people?.[a.id]===a && a.at && a.wait>0 && !a.lodged && canVisit(a,a.region);
  }
  function arrive(account,a) {
    const world=worldOf(account);
    if(!attending(world,a))return false;
    if(!arrivals.has(world))arrivals.set(world,new Map());
    arrivals.get(world).set(a,a.life);
    return true;
  }
  function depart(account,a) {
    return arrivals.get(worldOf(account))?.delete(a);
  }
  function guestsAt(world,r) {
    const waiting=arrivals.get(world), result=[];
    if(waiting)for(const [a,life] of waiting){
      if(a.life!==life || !attending(world,a))waiting.delete(a);
      else if(a.region===r)result.push(guest(a,r,0));
    }
    return result;
  }
  function scheduled(world,r,table) {
    const {minuteOfDay,absoluteDay}=calendar().snapshot(world.calendar);
    const hour=Math.floor(minuteOfDay/60), key=roomKey(r,table);
    const seed=mix((world.calendar?.seed||0) + key*1171 + absoluteDay*5113);
    const count=attendance(hour,mix(seed+hour));
    const shift=hour<5?3:hour<12?0:hour<17?1:hour<22?2:3;
    const ranked=(list,salt)=>list.map((p,i)=>[p,mix(seed+shift*73+i*947+salt)])
      .sort((a,b)=>a[1]-b[1]).map(([p])=>p);
    const regular=housePlayers(r,table);
    const local=ranked((streets.get(world)||[]).filter(e=>e.r===r && e.table===(table||0)),31);
    const visiting=ranked((world.adventurers?.people||[]).map(a=>visitor(a,r,table)).filter(Boolean),73);
    // Keep the first regular and the player's free chair. In-person arrivals
    // take the next seats in arrival order, before the ordinary local draw.
    const guests=table ? [] : guestsAt(world,r);
    const pool=[regular[shift],...ranked(regular.slice(0,5).filter((_,i)=>i!==shift),103),...ranked(regular.slice(5),113)];
    const result=[];
    for(let i=0;i<count;i++) {
      const roll=mix(seed+shift*181+i*37)%100;
      const choices=i===0 ? [pool,local,visiting,guests] : roll<28 ? [visiting,local,pool] :
        roll<75 ? [local,visiting,pool] : [pool,local,visiting];
      if(i && guests.length)choices.unshift(guests);
      for(const list of choices) {
        while(list.length && (resting(world,list[0]) || result.some(p=>p.name===list[0].name)))list.shift();
        if(!list.length)continue;
        result.push({...list.shift(),seat:result.length+1});
        break;
      }
    }
    // A game always runs. Only if every alternative is gone, call back
    // the regulars nearest to returning for a new, limited visit.
    if(result.length<2) {
      const waiting=regular.filter(p=>!result.some(row=>row.name===p.name))
        .sort((a,b)=>resting(world,a)-resting(world,b));
      while(result.length<2)result.push({...waiting.shift(),seat:result.length+1});
    }
    return result;
  }
  function lineup(account,r,table=0) {
    const world=worldOf(account), active=visits.get(world);
    return active?.key===roomKey(r,table) ? active.rows : scheduled(world,r,table);
  }
  function pin(account,r,table,rows) {
    visits.set(worldOf(account),{key:roomKey(r,table),rows:rows.slice()});
  }
  function next(account,r,table,rows) {
    const world=worldOf(account), desired=scheduled(world,r,table);
    rows=rows.filter(row=>!resting(world,row));
    const incoming=desired.find(person=>!rows.some(row=>row.id===person.id));
    const outgoing=rows.find(row=>!desired.some(person=>person.id===row.id));
    const result=rows.slice();
    // Replace vacancies together, then rotate at most one occupied seat per deal.
    // Surviving players keep their chairs even when hand indices shift.
    if(rows.length<desired.length) {
      for(const person of desired) {
        if(result.length===desired.length)break;
        if(result.some(p=>p.id===person.id||p.name===person.name))continue;
        const seat=[1,2,3,4,5].find(s=>!result.some(p=>p.seat===s));
        result.push({...person,seat});
      }
    } else if(outgoing) {
      const index=result.indexOf(outgoing);
      if(rows.length>desired.length)result.splice(index,1);
      else result[index]={...incoming,seat:outgoing.seat};
    }
    result.sort((a,b)=>a.seat-b.seat);
    pin(account,r,table,result);
    return result;
  }
  function release(account) { visits.delete(worldOf(account)); }
  return {lineup,pin,next,release,residents,attendance,visitor,canVisit,arrive,depart};
})();
if(typeof module!=='undefined')module.exports=PokerRoom;
