/* Versioned criminal standing, aggression and warrant rules. */
const CriminalLaw = (() => {
  const ALARM = 150, REDEMPTION = 7200, CLAIM_COOLDOWN = 1800;
  const ranges = [[2,5],[5,15],[15,40],[40,100],[100,200],[200,350],[350,500],[500,750]];
  const murderRewards = [500,1000,2000,3500,5000,7500,10000,15000];
  const propertyTiers = [[0,100,250],[100,250,500],[350,500,1000],[1000,1000,2500],[3000,2500,5000]];
  const number = (n,max = 1e9) => Number.isFinite(n) ? Math.min(max,Math.max(0,n)) : 0;
  const integer = (n,max) => Math.floor(number(n,max));
  const key = id => typeof id === 'string' && /^(p|n|w):[\w.-]{1,128}$/.test(id);
  const life = n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
  const ref = actor => ({id:actor.id,life:actor.life});
  const valid = a => key(a?.id) && life(a.life);
  const same = (a,b) => !!a && !!b && a.id === b.id && a.life === b.life;
  const murderProtected = level => !(level >= 10);
  const record = () => ({active:0,lifetime:0,quiet:0,alarm:0,stolen:0,thefts:0,paidUntil:0});
  const fresh = () => ({v:1,clock:0,serial:0,seeded:false,people:{},watch:{},incidents:[],demands:[],sightings:[],reports:[]});
  const array = value => Array.isArray(value) ? value : [];
  const levelBand = (level,ends) => ends.findIndex(max => max >= Math.max(1,integer(level,70)));

  function normalize(source) {
    const out = fresh();
    if (source?.v !== 1) return out;
    out.clock = number(source.clock);
    out.serial = integer(source.serial);
    out.seeded = source.seeded===true;
    const validId = row => row?.id > 0 && Number.isSafeInteger(row.id) && row.id <= out.serial;
    for (const [id,value] of Object.entries(source.people || {}).slice(0,512)) {
      if (!key(id) || !value || typeof value !== 'object') continue;
      const row = record();
      for (const field of ['active','lifetime','stolen','thefts']) row[field] = integer(value[field],1e6);
      row.quiet = number(value.quiet,REDEMPTION);
      row.alarm = number(value.alarm,out.clock+ALARM);
      row.paidUntil = number(value.paidUntil,out.clock+CLAIM_COOLDOWN);
      if(value.safeUntil>out.clock)row.safeUntil=number(value.safeUntil,out.clock+1800);
      const w = value.warrant;
      if (validId(w) && life(w.life) && ['murder','property'].includes(w.kind) && integer(w.amount,45000)) {
        row.warrant = {id:w.id,life:w.life,kind:w.kind,amount:integer(w.amount,45000),
          extra:integer(w.extra,40),issued:number(w.issued,out.clock)};
      }
      out.people[id] = row;
    }
    for (const [id,row] of Object.entries(source.watch||{}).slice(0,64)) {
      if (/^w:watch\.[1-8]\.[0-7]$/.test(id) && life(row?.life)) {
        out.watch[id]={life:row.life,returnAt:number(row.returnAt,out.clock+300)};
      }
    }
    const upcoming = entry => validId(entry) && entry.until > out.clock && entry.until <= out.clock+ALARM &&
      typeof entry.scene === 'string' && entry.scene.length <= 96;
    out.incidents = array(source.incidents).filter(i => upcoming(i) && valid(i.attacker) &&
      valid(i.victim) && i.attacker.id !== i.victim.id).slice(-128).map(i => ({
      id:i.id,attacker:ref(i.attacker),victim:ref(i.victim),scene:i.scene,until:i.until,
      crime:['attack','theft','shakedown'].includes(i.crime) ? i.crime : '',
      murder:i.murder === true,helpers:array(i.helpers).filter(valid).slice(0,3).map(ref)
    }));
    out.demands = array(source.demands).filter(d => upcoming(d) && valid(d.bandit) && valid(d.victim) &&
      Number.isInteger(d.amount) && d.amount > 0 && d.amount <= 750 && d.roll >= 0 && d.roll < 1)
      .slice(-32).map(d => ({
        id:d.id,bandit:ref(d.bandit),victim:ref(d.victim),scene:d.scene,until:d.until,
        amount:d.amount,roll:d.roll,result:['paid','fight','flight'].includes(d.result) ? d.result : ''
      }));
    for (const [field,limit] of [['reports',64],['sightings',216]]) {
      out[field] = array(source[field]).filter(r => validId(r) && valid(r.target) &&
        r.at >= Math.max(0,out.clock-1200) && r.at <= out.clock && Number.isInteger(r.region) &&
        r.region >= 1 && r.region <= 8 && typeof r.place === 'string').slice(-limit).map(r => ({
          id:r.id,target:ref(r.target),at:r.at,region:r.region,place:r.place.slice(0,95),
          detail:typeof r.detail === 'string' ? r.detail.slice(0,99) : ''
        }));
    }
    return out;
  }

  function warrantFor(state, actor) {
    const w = valid(actor) && state.people[actor.id]?.warrant;
    return w && w.life === actor.life ? w : null;
  }

  function normalizeCharacter(slot) {
    const tracking=slot.criminalBounty;
    if(tracking){
      if(!valid(tracking.target) || !Number.isSafeInteger(tracking.warrantId) || tracking.warrantId<=0){
        delete slot.criminalBounty;
      }else{
        const leads={};
        for(const type of ['report','sighting']){
          const lead=tracking.leads?.[type];
          if(typeof lead?.place==='string' && typeof lead.key==='string' &&
              Number.isFinite(lead.at) && lead.at>=0){
            leads[type]={place:lead.place.slice(0,95),key:lead.key.slice(0,30),at:lead.at,
              label:type==='report'?'Reported crime':'Eyewitness sighting',
              speaker:typeof lead.speaker==='string'?lead.speaker.slice(0,95):''};
          }
        }
        slot.criminalBounty={target:ref(tracking.target),warrantId:tracking.warrantId,leads,
          ...(tracking.closed?{closed:true,reward:integer(tracking.reward,45000)}:{})};
      }
    }
    if(slot.criminalClues)slot.criminalClues=array(slot.criminalClues)
      .filter(value=>typeof value==='string' && /^(sighting|report):\d+$/.test(value)).slice(-96);
    if(slot.criminalKnowledge){
      const knowledge={};
      for(const [id,known] of Object.entries(slot.criminalKnowledge).slice(0,216))if(key(id)){
        const row={};
        for(const field of ['dungeon0','dungeon1','wilderness','turf'])
          if(typeof known?.[field]==='string')row[field]=known[field].slice(0,95);
        knowledge[id]=row;
      }
      slot.criminalKnowledge=knowledge;
    }
    if(Object.hasOwn(slot,'humanLife'))slot.humanLife=integer(slot.humanLife);
    return slot;
  }

  function status(state, actor) {
    if (!valid(actor)) return 'innocent';
    if (actor.role === 'townwatch') return 'guard';
    const row = state.people[actor.id];
    if (actor.role === 'murderer' || row?.active >= 5) return 'murderer';
    if (row?.active >= 3 || warrantFor(state,actor)) return 'wanted';
    if (row?.active || row?.alarm > state.clock || ['thief','bandit','criminal'].includes(actor.role)) return 'criminal';
    return 'innocent';
  }

  function tick(state, dt, owner) {
    const seconds = number(dt,60);
    state.clock += seconds;
    const row = state.people[owner?.id];
    if (row?.active) {
      row.quiet += seconds;
      const redeemed = Math.floor(row.quiet/REDEMPTION);
      if (redeemed) {
        row.active = Math.max(0,row.active-redeemed);
        row.quiet = row.active ? row.quiet % REDEMPTION : 0;
        if (row.active < 3 && row.warrant?.kind === 'murder') delete row.warrant;
      }
    }
    if (owner && murderProtected(owner.level) && state.demands.some(d => same(d.victim,owner) && d.result !== 'paid')) {
      const blocked = new Set(state.demands.filter(d => same(d.victim,owner) && d.result !== 'paid').map(d => d.id));
      state.demands = state.demands.filter(d => !blocked.has(d.id));
      state.incidents = state.incidents.filter(i => !blocked.has(i.id));
    }
    if (state.incidents.some(i => i.until <= state.clock)) state.incidents = state.incidents.filter(i => i.until > state.clock);
    if (state.demands.some(i => i.until <= state.clock)) state.demands = state.demands.filter(i => i.until > state.clock);
  }

  function incident(state, attacker, victim, scene) {
    return state.incidents.find(i => i.scene === scene && i.until > state.clock &&
      same(i.attacker,attacker) && same(i.victim,victim));
  }

  function eligibility(state, attacker, victim, facts) {
    if (!valid(attacker) || !valid(victim) || attacker.id === victim.id || attacker.dead || victim.dead ||
        !facts.scene || facts.protected) return {ok:false,reason:'protected'};
    const active = incident(state,attacker,victim,facts.scene);
    const defense = state.incidents.some(i => i.scene === facts.scene && i.until > state.clock &&
      same(i.attacker,victim) && (same(i.victim,attacker) || i.helpers.some(a => same(a,attacker))));
    const standing = status(state,victim);
    const enforcing = attacker.role === 'townwatch' && facts.watch &&
      (standing === 'murderer' || standing === 'wanted' || state.people[victim.id]?.alarm > state.clock);
    const forcedPropertyCrime = facts.crime === 'theft' || facts.crime === 'shakedown';
    const lawful = !forcedPropertyCrime && (active ? !active.crime : defense || enforcing || !!facts.warrant || standing === 'murderer');
    if (murderProtected(victim.level) && (facts.crime === 'shakedown' || !lawful && facts.crime !== 'theft'))
      return {ok:false,reason:'murder-floor'};
    return {ok:true,active,lawful,confirm:!active && !lawful && attacker.role === 'player',
      innocent:standing === 'innocent'};
  }

  function commit(state, attacker, victim, facts) {
    const gate = eligibility(state,attacker,victim,facts);
    if (!gate.ok || gate.confirm && !facts.confirmed) return null;
    let entry = gate.active;
    if (entry && !entry.crime && !gate.lawful) {
      entry.crime=facts.crime||'attack';
      entry.murder=gate.innocent;
    }
    if (!entry) {
      const crime = gate.lawful ? '' : facts.crime || 'attack';
      entry = {id:++state.serial,attacker:ref(attacker),victim:ref(victim),scene:facts.scene,
        crime,murder:!!crime && gate.innocent,helpers:[]};
      state.incidents.push(entry);
      if (state.incidents.length > 128) state.incidents.shift();
    }
    entry.until = state.clock + ALARM;
    if (entry.crime) (state.people[attacker.id] ||= record()).alarm = entry.until;
    return entry;
  }

  function joinDefense(state, helper, aggressor, victim, facts) {
    const entry = incident(state,aggressor,victim,facts.scene);
    if (!entry?.crime || facts.protected || !valid(helper) || same(helper,aggressor) || same(helper,victim)) return false;
    if (entry.helpers.some(a => same(a,helper))) return true;
    if (entry.helpers.length >= 3 || helper.role !== 'player' &&
        entry.helpers.filter(a => !a.id.startsWith('p:')).length >= 2) return false;
    entry.helpers.push(ref(helper));
    return true;
  }

  function publish(state, actor, row, kind, gold, extra = 0) {
    if (row.paidUntil > state.clock) return;
    const prior = warrantFor(state,actor);
    row.warrant = {id:prior?.id || ++state.serial,life:actor.life,kind,amount:gold,
      extra,issued:prior?.issued ?? state.clock};
  }

  function initialWarrants(state, actors) {
    if(state.seeded)return;
    state.seeded=true;
    const selected=new Set();
    for(const actor of actors){
      if(!valid(actor) || actor.role!=='murderer')continue;
      const band=levelBand(actor.level,[10,20,30,40,50,60,65,70]);
      if(selected.has(band) || state.people[actor.id])continue;
      selected.add(band);
      const row=state.people[actor.id]=record();
      row.active=row.lifetime=5;
      publish(state,actor,row,'murder',murderRewards[band]);
    }
  }

  function propertyCrime(state, actor, value) {
    if (!valid(actor) || !integer(value)) return null;
    const row = state.people[actor.id] ||= record();
    row.thefts++;
    row.stolen = Math.min(1e6,row.stolen+integer(value));
    row.alarm = state.clock+ALARM;
    if (warrantFor(state,actor)?.kind !== 'murder') {
      const score = row.stolen + 75*(row.thefts-1);
      const [threshold,min,max] = propertyTiers.findLast(t => score >= t[0]);
      publish(state,actor,row,'property',Math.min(max,min+Math.floor((score-threshold)/5)));
    }
    return warrantFor(state,actor);
  }

  function settleDeath(state, victim, {attacker,sourceId,claimId,eligibleClaim = false} = {}) {
    if (!valid(victim)) return {murder:false,reward:0};
    const source = state.incidents.find(i => i.id === sourceId && i.until > state.clock &&
      same(i.victim,victim) && same(i.attacker,attacker));
    if (source?.crime && murderProtected(victim.level)) return {murder:false,reward:0};
    if (source?.murder) {
      const row = state.people[attacker.id] ||= record();
      row.active++;
      row.lifetime++;
      row.quiet = 0;
      if (attacker.role === 'murderer' || attacker.role === 'player' && row.active >= 3) {
        const prior = warrantFor(state,attacker);
        const extra = prior?.kind === 'murder' ? Math.min(40,prior.extra+1) : 0;
        const base = murderRewards[levelBand(attacker.level,[10,20,30,40,50,60,65,70])];
        publish(state,attacker,row,'murder',Math.round(base*(1+extra*.05)),extra);
      }
    }
    state.incidents = state.incidents.filter(i => !same(i.victim,victim) && !same(i.attacker,victim));
    state.demands = state.demands.filter(d => !same(d.victim,victim) && !same(d.bandit,victim));
    const warrant = warrantFor(state,victim);
    if (!warrant) return {murder:!!source?.murder,reward:0};
    const row = state.people[victim.id];
    delete row.warrant;
    row.stolen = row.thefts = 0;
    const reward = source && !source.crime && eligibleClaim &&
      attacker?.id !== victim.id && claimId === warrant.id ? warrant.amount : 0;
    if (reward) row.paidUntil = state.clock+CLAIM_COOLDOWN;
    return {murder:!!source?.murder,reward,retired:warrant.id};
  }

  function demandAmount(level, factor) {
    const [low,high] = ranges[levelBand(level,[5,10,20,30,40,50,60,70])];
    return Math.round(low+(high-low)*number(factor,1));
  }

  function shakedown(state, bandit, victim, facts, factor, roll) {
    if (bandit?.role !== 'bandit' || !Number.isFinite(roll) || roll < 0 || roll >= 1 ||
        state.demands.some(d => same(d.bandit,bandit) && same(d.victim,victim) && d.until > state.clock)) return null;
    const entry = commit(state,bandit,victim,{...facts,crime:'shakedown'});
    if (!entry) return null;
    const demand = {id:entry.id,bandit:ref(bandit),victim:ref(victim),scene:facts.scene,until:state.clock+ALARM,
      amount:demandAmount(victim.level,factor),roll,result:''};
    state.demands.push(demand);
    if (state.demands.length > 32) state.demands.shift();
    return demand;
  }

  const demandAvailable = (state,victim,demand) => !murderProtected(victim?.level) &&
    same(demand.victim,victim) && !demand.result && demand.until>state.clock;
  const nextDemand = (state,victim) => state.demands.find(d=>demandAvailable(state,victim,d));
  const pendingDemand = (state,victim,id) => Number.isSafeInteger(id) ?
    state.demands.find(d=>d.id===id && demandAvailable(state,victim,d)) : undefined;

  function answer(state, bandit, victim, id, choice, carried, facts) {
    const row = pendingDemand(state,victim,id);
    if (!row || !same(row.bandit,bandit) || row.scene !== facts.scene || facts.protected ||
        !['pay','flee','refuse','attack'].includes(choice)) return null;
    const offered = Math.min(row.amount,integer(carried));
    const accepts = choice === 'pay' && (offered === row.amount || row.roll < offered/row.amount);
    row.result = accepts ? 'paid' : choice === 'flee' ? 'flight' : 'fight';
    if (accepts) {
      state.incidents = state.incidents.filter(i => i.id !== row.id);
      propertyCrime(state,bandit,offered);
    }
    return {result:row.result,gold:accepts ? offered : 0};
  }

  function addLead(state, value, report = false) {
    if (!valid(value.target) || value.hidden || typeof value.place !== 'string' || !value.place ||
        !Number.isInteger(value.region) || value.region < 1 || value.region > 8) return null;
    const rows = report ? state.reports : state.sightings;
    const id = value.id || ++state.serial;
    if (rows.some(row => row.id === id)) return null;
    const at=report&&Number.isFinite(value.at)?Math.max(state.clock-600,Math.min(state.clock,value.at)):state.clock;
    const lead = {id,target:ref(value.target),at,region:value.region,place:value.place.slice(0,95),
      detail:typeof value.detail === 'string' ? value.detail.slice(0,99) : ''};
    rows.push(lead);
    if (report) {
      const local = rows.filter(r => r.region === lead.region);
      if (local.length > 8) rows.splice(rows.indexOf(local[0]),1);
    } else if (rows.length > 216) rows.shift();
    return lead;
  }

  return {fresh,normalize,normalizeCharacter,status,tick,incident,eligibility,commit,joinDefense,warrantFor,
    initialWarrants,propertyCrime,settleDeath,demandAmount,shakedown,nextDemand,pendingDemand,answer,addLead,same,murderProtected};
})();
if (typeof module !== 'undefined') module.exports = CriminalLaw;
