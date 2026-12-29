// Cash seating follows local hours. Game state owns wagers, bankroll and reactions.
const PokerRoom = (() => {
  const calendar = () => typeof WorldCalendar === 'undefined' ? require('./world_calendar') : WorldCalendar;
  const poker = () => typeof Poker === 'undefined' ? require('./poker') : Poker;
  const capital = () => typeof CapitalPoker === 'undefined' ? require('./capital_poker') : CapitalPoker;
  const travelers = () => typeof Adventurers === 'undefined' ? require('./adventurers') : Adventurers;
  const worldOf = account => account.worlds?.[account.world] || account;
  const visits = new WeakMap(), streets = new WeakMap(), regulars = new Map();
  const roomKey = (r,table) => r * 10 + table;
  const stake = (r,table) => table ? capital().stakes[table-1].bb : poker().ROOM[r-1].bb;
  function mix(value) {
    let n = Math.imul(value ^ value >>> 16, 0x7feb352d);
    n = Math.imul(n ^ n >>> 15, 0x846ca68b);
    return (n ^ n >>> 16) >>> 0;
  }
  function attendance(hour,roll) {
    const [min,range] = hour>=20 ? [4,2] : hour>=17 || hour<2 ? [3,3] :
      hour>=5 && hour<9 ? [2,2] : [2,3];
    return min + roll % range;
  }
  function housePlayers(r,table) {
    const key=roomKey(r,table);
    if(!regulars.has(key)) {
      // Gallery reserves are existing weekend visitors. The four weekday pools
      // are disjoint from one another and from the remaining gallery extras.
      const names=table ? Array.from({length:5},(_,i)=>capital().name(null,(table-1)*5+i+1)) :
        poker().regulars(r).map(p=>p.name);
      regulars.set(key,names.map((name,i)=>{
        const id=table?'gallery-'+((table-1)*5+i+1):'regular-'+((r-1)*5+i+1);
        const actor={kind:'folk',r,name,venueId:id};
        return {id,name,actor,bb:stake(r,table),role:table?'Gallery regular':'Local regular',
          hours:['Mornings','Afternoons','Evenings','Late nights','All hours'][i]};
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
  function visitor(a,r,table) {
    if(!a || a.id>=travelers().lawfulCount || a.id%7===0 || !a.lodged || !a.at ||
      !a.hp || a.corpse || a.voyage || a.landing || a.scene || a.leg || a.returning ||
      a.hunt || a.pursuit || a.rb || a.region!==r) return null;
    const look=travelers().describe(a);
    if(look.region!==r || look.role!=='adventurer' || (r===8 ? a.id%5 : 0)!==(table||0))return null;
    const bb=stake(r,table);
    if(!(a.purse+a.bank>=20*bb))return null;
    const {id,life,identityLife,region}=a;
    const actor={kind:'adventurer',r,name:look.name,outfit:look.outfit,carried:look.gear,
      adventurer:{id,life,identityLife,region}};
    return {id:'traveler-'+id+'-'+life,name:look.name,actor,bb,maxBuy:Math.floor(a.purse+a.bank),
      role:'Adventurer',hours:'After an outing'};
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
    const pool=[regular[shift],...ranked(regular.filter((_,i)=>i!==shift),103)];
    const result=[];
    for(let i=0;i<count;i++) {
      const roll=mix(seed+shift*181+i*37)%100;
      const choices=i===0 ? [pool] : roll<28 ? [visiting,local,pool] :
        roll<75 ? [local,visiting,pool] : [pool];
      for(const list of choices) {
        while(list.length && result.some(p=>p.name===list[0].name))list.shift();
        if(!list.length)continue;
        result.push({...list.shift(),seat:i+1});
        break;
      }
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
    const desired=scheduled(worldOf(account),r,table);
    const incoming=desired.find(person=>!rows.some(row=>row.id===person.id));
    const outgoing=rows.find(row=>!desired.some(person=>person.id===row.id));
    const result=rows.slice();
    // At most one chair changes per deal. Surviving players keep their chairs
    // even when the compact hand indices shift.
    if(rows.length<desired.length) {
      const seat=[1,2,3,4,5].find(s=>!rows.some(p=>p.seat===s));
      result.push({...incoming,seat});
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
  return {lineup,pin,next,release,residents,attendance,visitor};
})();
if(typeof module!=='undefined')module.exports=PokerRoom;
