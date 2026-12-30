/* Live combat advances only on active world time, never on SQL/hidden time. */
const LiveCombat = (() => {
  const attacks = typeof CreatureAttacks === 'undefined' ? require('./creature_attacks.js') : CreatureAttacks;
  const RULES = Object.freeze({ movingArchery: .35, noticeSeconds: 2.2, closeNoticeRange: 2.5, closeNoticeSeconds: .45, suspicionDecay: 45,
    loseDelay: 3, aggroDecay: 20, noticeRange: 6.5, trackRange: 12, leash: 24,
    meleeRange: 1.35, rangedRange: 7, enemyRecovery: 2.4, windup: .65,
    controlImmunity: 4, maxSlow: .45, staminaRecovery: 3, manaRecovery: 0 });
  const number = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const distance = (a, b) => Math.hypot(number(a.fx, a.x) - number(b.fx, b.x), number(a.fy, a.y) - number(b.fy, b.y));
  const openingSeconds = 3;
  const evasionWardSeconds = 8;
  function evasiveOpening(origin, player, distance, attackRange, visible) {
    return !!origin && visible && distance <= Math.min(6, attackRange + 2) &&
      Math.hypot(player[0] - origin[0], player[1] - origin[1]) >= .7;
  }
  function countercastPower(rank) {
    return rank < 25 ? 0 : .25 + .75 * clamp((rank - 25) / 70, 0, 1);
  }
  function labelLane(x, bottom, width, occupied) {
    const left = x - width / 2, right = x + width / 2;
    for (let rise = 0; rise <= 52; rise += 26) {
      const rect = {left, right, top:bottom-rise-26, bottom:bottom-rise};
      if (rect.top >= 0 && !occupied.some(other=>left<other.right+3&&right>other.left-3&&
          rect.top<other.bottom&&rect.bottom>other.top)) return rect;
    }
    return null;
  }
  function recovery(duration = 0, discipline = 'swords', dexterity = 0) {
    const total = Math.max(.4, number(duration, 2) * (discipline === 'magery' || discipline === 'support' ? 1 : 1 - clamp(number(dexterity), 0, 120) * .002));
    return { remaining: duration > 0 ? total : 0, total: duration > 0 ? total : 0, discipline };
  }
  function advanceRecovery(state, dt, moving, paused = false) {
    if (paused || !(dt > 0)) return state;
    const rate = !moving || state.discipline === 'support' ? 1 : ['archery','magery'].includes(state.discipline) ? RULES.movingArchery : 0;
    state.remaining = Math.max(0, number(state.remaining) - dt * rate);
    return state;
  }
  function recoveryView(state) {
    return { ...state, ready: !(state.remaining > .00001), fraction: state.total > 0 ? clamp(1 - state.remaining / state.total, 0, 1) : 1 };
  }
  const BASIC_COMMITMENTS = 5;
  const assistTier = tier => Number.isInteger(tier) && tier >= 1 && tier <= 3 ? tier : 0;
  const assistDamage = tier => (100 - 5 * assistTier(tier)) / 100;
  const assistXpShare = tier => (100 - 15 * assistTier(tier)) / 100;
  function recordDamage(enemy, amount, tier) {
    if (!(amount > 0)) return;
    const damage = enemy.damageByAssist ||= [0, 0, 0, 0];
    damage[assistTier(tier)] += amount;
  }
  function killXpShare(enemy) {
    const damage = enemy?.damageByAssist;
    const total = damage?.reduce((sum, amount) => sum + amount, 0);
    return total ? clamp(damage.reduce((sum, amount, tier) => sum + amount * assistXpShare(tier), 0) / total, .55, 1) : 1;
  }
  const HEALING_RECOVERY = 5;
  // Tutorial-only. The guided gull keeps its authored five-strike lesson.
  const basicSequence = () => ({circle:null, pips:0, assistTier:0});
  function bindSequence(sequence, circle) {
    if (sequence.circle !== circle) Object.assign(sequence, basicSequence(), {circle});
  }
  function fillSequence(sequence, tier) {
    sequence.pips = BASIC_COMMITMENTS;
    sequence.assistTier = assistTier(tier);
  }
  function commitBasic(sequence) {
    if (sequence.pips > 0 && --sequence.pips === 0) sequence.assistTier = 0;
  }

  const TECHNIQUE_RECOVERY = 6;
  const MIX = [
    [100], [25,75], [10,20,70], [6,12,17,65], [4,8,12,16,60],
    [3,6,9,12,15,55], [2,5,7,10,12,14,50], [2,4,6,8,10,12,13,45], [2,3,5,7,8,10,12,13,40]
  ];
  const validCircle = n => Number.isInteger(n) && n >= 0 && n < MIX.length;
  function validOrder(order,circle) {
    if (!Array.isArray(order) || order.length !== 100) return false;
    const counts = MIX[circle].slice();
    return order.every(n => validCircle(n) && --counts[n] >= 0);
  }
  function drawCircle(bank,circle,random=Math.random) {
    if (!bank.order || bank.position >= 100) {
      bank.order = MIX[circle].flatMap((count,n) => Array(count).fill(n));
      for (let i=99; i>0; i--) {
        const j = Math.floor(random()*(i+1));
        [bank.order[i],bank.order[j]] = [bank.order[j],bank.order[i]];
      }
      bank.position=0;
    }
    // Advance only once a question is available and pinned to the bank.
    return bank.order[bank.position];
  }
  function normalizeOffense(actor,scope) {
    const old=actor.offense?.scope===scope ? actor.offense : null;
    const timer=(value,max)=>value && Number.isFinite(value.remaining) && value.remaining>=0 &&
      value.remaining<=value.total && Number.isFinite(value.total) && value.total<=max ? value : recovery();
    const serial=old?.serial??actor.combatDecisions?.serial;
    const recent=Array.isArray(old?.recent)?old.recent.filter(t=>typeof t==='string').slice(-12):[];
    const offense={scope,recent,serial:Number.isSafeInteger(serial)&&serial>=0?serial:0,
      recovery:timer(old?.recovery,6),technique:timer(old?.technique,12),
      item:timer(old?.item,3),skill:timer(old?.skill,4),recover:timer(old?.recover,3),swap:timer(old?.swap,1),
      banks:MIX.map((_,circle)=>{
        const saved=old?.banks?.[circle], bank={remaining:0,assistTier:0};
        if (!saved) return bank;
        if (validOrder(saved.order,circle) && Number.isInteger(saved.position) && saved.position>=0 && saved.position<=100) {
          bank.order=saved.order;
          bank.position=saved.position;
        }
        if (Number.isInteger(saved.remaining) && saved.remaining>0 && saved.remaining<120 &&
            [0,1,2].includes(saved.assistTier) && typeof saved.source==='string') {
          Object.assign(bank,{remaining:saved.remaining,assistTier:saved.assistTier,source:saved.source});
        } else if (saved.pending && validCircle(saved.pending.circle) && saved.pending.circle<=circle &&
                   typeof saved.pending.receipt==='string') bank.pending=saved.pending;
        return bank;
      })};
    const legacy=actor.assistedAttackSequence;
    if (!actor.offense && legacy?.scope===scope && !legacy.guided && validCircle(legacy.circle) &&
        Number.isInteger(legacy.pips) && legacy.pips>0 && legacy.pips<BASIC_COMMITMENTS && [0,1,2].includes(legacy.assistTier))
      Object.assign(offense.banks[legacy.circle],{remaining:legacy.pips,assistTier:legacy.assistTier,source:'legacy'});
    if (!actor.offense) {
      // Keep private drafts and help. Replace retired tasks only on the next legal opening.
      const previous=actor.combatDecisions?.pending?.basic;
      for (const [key,question] of Object.entries(previous?.questions||{})) {
        const circle=Number(key.split('|').at(-3));
        if (!validCircle(circle)) continue;
        const receipt=previous.decisions?.[key]?.receipt;
        if (!receipt) continue;
        const bank=offense.banks[circle];
        bank.pending ||= {circle,receipt,presented:true,assistance:previous.assistance,question:{
          fixed:question.fixed,historyAttempt:question.historyAttempt,assistTier:question.assistTier
        }};
        if (question.draft) (offense.retiredDrafts ||= []).push(question.draft);
      }
    } else if (old?.retiredDrafts) offense.retiredDrafts=old.retiredDrafts;
    delete actor.combatDecisions;
    delete actor.autoBoost;
    if (!legacy?.guided) delete actor.assistedAttackSequence;
    actor.healingRecovery=timer(actor.healingRecovery,HEALING_RECOVERY);
    actor.offense=offense;
    return offense;
  }
  function sqlCircle(e, regionalTier) {
    const inst = e.inst;
    if (inst?.c != null) return inst.c;
    const species = e.species ?? inst?.art ?? inst?.lk ?? inst?.tpl;
    if (e.kind === 'mon' && !inst?.elite && !inst?.dungeon && !inst?.lair &&
        (species === 'b102' || species === 'b103')) return 0;
    return regionalTier;
  }
  function profile({ role = '', name = '', circle = 1, boss = false } = {}) {
    const magic = role === 'caster' || /imp|wisp|witch|lich|wraith|sphinx|council|mage|acolyte/i.test(name);
    const ranged = magic || /archer|slinger|crossbow|bowman|spitter/i.test(name);
    return { magic, ranged, range: ranged ? RULES.rangedRange : RULES.meleeRange,
      recovery: role === 'brute' ? 3.4 : boss ? 2.8 : RULES.enemyRecovery,
      windup: role === 'brute' ? 1 : RULES.windup,
      speed: role === 'brute' ? 2.4 : role === 'skirmisher' ? 4.1 : ranged ? 3 : 3.4,
      noticeRange: RULES.noticeRange, leash: boss ? 18 : RULES.leash,
      circle: clamp(number(circle, 1), 1, 8) };
  }
  const enemy = profile => ({ phase: 'idle', awareness: 0, lost: 0, cooldown: .35,
    windup: 0, slow: 0, slowTime: 0, rootTime: 0, controlImmune: 0, bleed: 0, bleedTime: 0, exposed: 0, evasiveOpening: 0, evasionWard: 0, round: 0,
    mana: profile?.ranked?.mana ?? null, manaRecovery: 0 });

  function enemyManaCost(attack,profile){
    const maxMana=profile.ranked?.mana;
    if (!maxMana || !(attack?.magic ?? profile.magic)) return 0;
    const cost=attack?.power > 1 ? 10 : 3;
    return maxMana>=cost?cost:0;
  }

  function recoverEnemyMana(state,dt,profile,cost,ready){
    if (state.manaRecovery > 0) {
      state.manaRecovery=Math.max(0,state.manaRecovery-dt);
      if(!state.manaRecovery){
        const max=profile.ranked.mana;
        state.mana=Math.min(max,state.mana+Math.max(10,Math.floor(.4*max)));
      }
      return true;
    }
    if (!ready || !cost || state.mana >= cost) return false;
    state.manaRecovery=3;
    return true;
  }
  function engage(state) { if (state.phase === 'return') return false; state.phase = 'chase'; state.awareness = 100; state.lost = 0; return true; }
  function awareness(state, dt, facts, p = profile()) {
    if (facts.paused || !(dt > 0)) return state;
    if (state.phase === 'return') {
      if (facts.homeDistance <= .6) { state.phase = 'idle'; state.awareness = 0; state.lost = 0; }
      return state;
    }
    if (facts.safe || facts.homeDistance > p.leash) {
      if (state.phase === 'chase' || state.awareness > 0) state.phase = 'return';
      state.awareness = 0; state.windup = 0; return state;
    }
    const detects = facts.visible && facts.detectable !== false && facts.distance <= p.noticeRange;
    if (state.phase !== 'chase') {
      state.awareness = clamp(state.awareness + (facts.aggressive && detects ? 100 / (facts.distance<=RULES.closeNoticeRange?RULES.closeNoticeSeconds:(p.notice??p.attack?.notice??RULES.noticeSeconds)) : -RULES.suspicionDecay) * dt, 0, 100);
      state.phase = state.awareness >= 100 ? 'chase' : state.awareness > 0 ? 'alert' : 'idle';
    } else if (facts.visible && facts.detectable !== false && facts.distance <= RULES.trackRange) {
      state.lost = 0; state.awareness = 100;
    } else {
      const previous = state.lost;
      state.lost += dt;
      const decayTime = Math.max(0, state.lost - RULES.loseDelay) - Math.max(0, previous - RULES.loseDelay);
      state.awareness = Math.max(0, state.awareness - RULES.aggroDecay * decayTime);
      if (state.awareness <= 0) { state.phase = 'return'; state.windup = 0; }
    }
    return state;
  }
  function advanceEnemy(state, dt, { canAttack = false, paused = false } = {}, p = profile()) {
    if (paused || !(dt > 0)) return false;
    for (const key of ['controlImmune', 'rootTime', 'slowTime', 'bleedTime', 'exposed', 'evasiveOpening', 'evasionWard']) state[key] = Math.max(0, number(state[key]) - dt);
    if (state.relicGuard>0) state.relicGuard=Math.max(0,state.relicGuard-dt);
    if (!state.slowTime) state.slow = 0;
    if (!state.bleedTime) state.bleed = 0;
    if (state.phase !== 'chase') return false;
    if (state.windup > 0) {
      state.windup = Math.max(0, state.windup - dt);
      if (!state.windup) { state.cooldown = p.recovery; state.round++; return !!canAttack; }
    } else {
      if (p.ranked && state.round === 0 && !canAttack) return false;
      state.cooldown = Math.max(0, number(state.cooldown) - dt);
      if (state.cooldown <= 0 && canAttack) state.windup = p.windup;
    }
    return false;
  }
  const cones = {
    breath: { range: 2.8, angle: Math.PI / 7 },
    sweep: { range: 4.6, angle: Math.PI / 3.5 },
  };
  const cone = pattern => cones[pattern];
  function hitsPattern(pattern, origin, aim, target) {
    if(!pattern||!aim||pattern==='line-of-sight')return true;
    const [ax,ay]=[aim[0]-origin[0],aim[1]-origin[1]], [tx,ty]=[target[0]-origin[0],target[1]-origin[1]];
    if(pattern==='emergence')return Math.hypot(target[0]-aim[0],target[1]-aim[1])<1.45;
    const length=Math.hypot(ax,ay);
    if(length<.01)return Math.hypot(tx,ty)<1;
    const along=(tx*ax+ty*ay)/length, across=Math.abs(tx*ay-ty*ax)/length;
    const shape=cone(pattern);
    if(shape)return Math.hypot(tx,ty)<=shape.range&&along>=0&&across<=along*Math.tan(shape.angle);
    if(pattern==='front')return along>0&&across<1.05;
    return along>0&&across<(pattern==='charge'?.8:1.25);
  }
  function interrupt(state, seconds = 1) {
    if (state.controlImmune > 0) return false;
    state.windup = 0; state.cooldown = Math.max(state.cooldown, clamp(seconds, .3, 1.8));
    state.controlImmune = RULES.controlImmunity; return true;
  }
  /* Supercover traversal: touching a sealed corner cannot reveal or shoot through it. */
  function clearLine(ax, ay, bx, by, opaque) {
    if (![ax, ay, bx, by].every(Number.isFinite)) return false;
    let x = Math.round(ax), y = Math.round(ay);
    const ex = Math.round(bx), ey = Math.round(by), dx = bx - ax, dy = by - ay, sx = Math.sign(dx), sy = Math.sign(dy);
    let guard = 0;
    while (x !== ex || y !== ey) {
      if (++guard > 4096) return false;
      const tx = x === ex ? Infinity : (x + sx * .5 - ax) / dx;
      const ty = y === ey ? Infinity : (y + sy * .5 - ay) / dy;
      if (Math.abs(tx - ty) < 1e-9) {
        if (opaque(x + sx, y) || opaque(x, y + sy)) return false;
        x += sx; y += sy;
      } else if (tx < ty) x += sx; else y += sy;
      if (opaque(x, y)) return false;
    }
    return true;
  }
  // Species IDs (never display names or a shared sprite). An omitted pairing is neutral.
  const reactions = {
    'ashwing-dragon':{fire:-1,cold:1.5},'bellows-drake':{fire:-1,cold:1.5}, 'cinder-drake':{fire:-1,cold:1.5},
    'root-dragon':{fire:1.25,poison:.5}, 'bell-wraith':{light:1.5,poison:0},
    'charter-wraith':{light:1.5,poison:0}, b501:{fire:.5,cold:1.3,blunt:1.15},
    d31:{light:1.25,poison:0,blunt:1.15}, d32:{light:1.25,poison:0}, l16:{light:1.25,poison:0}
  };
  function reaction(e,element) {
    const key=e.species||e.inst?.lk||e.inst?.art||e.inst?.tpl;
    const factor=reactions[key]?.[element];
    return {key,factor:Number.isFinite(factor)?factor:1};
  }
  function aim(origin,end,point) {
    const x=end[0]-origin[0],y=end[1]-origin[1],length=Math.hypot(x,y)||.001;
    const dx=point[0]-origin[0],dy=point[1]-origin[1];
    return {along:(dx*x+dy*y)/length,across:Math.abs(dx*y-dy*x)/length,distance:Math.hypot(dx,dy)};
  }
  // Each candidate already passed eligibility, hostility, sight and ownership checks.
  // Stable ID tie-breaks make an exact replay independent of scene roster order.
  function splash(def,origin,center,candidates,clear) {
    const {shape,radius}=def;
    const max=shape==='lane'?1:shape==='ring'&&def.id==='axes.whirlwind'?3:2;
    const out=[];
    let from=shape==='field'||shape==='chain'?center:origin;
    while(out.length<max) {
      let next=null,best=Infinity;
      for (const row of candidates) {
        if(out.includes(row))continue;
        const distance=Math.hypot(row.point[0]-from[0], row.point[1]-from[1]);
        if(distance>radius||distance>best||!clear(from,row.point))continue;
        const {along,across}=aim(origin,center,row.point);
        if(shape==='lane' && (along<=0 || across>.48))continue;
        const angle={arc:60,fan:30,cone:37.5}[shape];
        if(angle && (along<=0 || across>along*Math.tan(angle*Math.PI/180)))continue;
        if(distance<best || String(row.id)<String(next?.id)){next=row;best=distance;}
      }
      if(!next)break;
      out.push(next);
      if(shape==='chain')from=next.point;
    }
    return out;
  }
  const cardinals = [[1,0],[-1,0],[0,1],[0,-1]];
  const neighbours = [...cardinals,[1,1],[-1,1],[1,-1],[-1,-1]];
  const headings = ['f','dl','l','ul','b','ur','s','dr'];

  function heading(dx, dy, previous = 'f') {
    if (!dx && !dy) return previous;
    const angle = Math.atan2(-dx, dy);
    return headings[(Math.round(angle * 4 / Math.PI) + 8) % 8];
  }

  function pathStep(from, to, blocked, { range = 1.2, maxNodes = 1400, visible = () => true, edgeClear, diagonals = false } = {}) {
    const start = from.map(Math.round), end = to.map(Math.round), queue = [[...start, null]], seen = new Set([start.join(',')]);
    for (let i = 0; i < queue.length && i < maxNodes; i++) {
      const [x, y, first] = queue[i];
      if (Math.hypot(x - to[0], y - to[1]) <= range && visible(x, y)) return first;
      const steps = (diagonals ? neighbours : cardinals).slice().sort((a,b) => Math.hypot(x+a[0]-end[0],y+a[1]-end[1])-Math.hypot(x+b[0]-end[0],y+b[1]-end[1]));
      for (const [dx,dy] of steps) {
        const nx=x+dx,ny=y+dy,key=nx+','+ny;
        if (seen.has(key) || blocked(nx,ny)) continue;
        if (dx && dy && (blocked(nx,y) || blocked(x,ny))) continue;
        if (edgeClear && !edgeClear(x,y,nx,ny)) continue;
        seen.add(key);queue.push([nx,ny,first || [nx,ny]]);
      }
    }
    return null;
  }
  return { reaction, aim, splash, attacks, RULES, openingSeconds, evasionWardSeconds, evasiveOpening, countercastPower, labelLane, BASIC_COMMITMENTS, HEALING_RECOVERY, TECHNIQUE_RECOVERY, drawCircle, normalizeOffense, basicSequence, bindSequence, fillSequence, commitBasic, assistTier, assistDamage, assistXpShare, recordDamage, killXpShare, sqlCircle, recovery, advanceRecovery, recoveryView, profile, enemy, enemyManaCost, recoverEnemyMana, engage, awareness, advanceEnemy, cone, hitsPattern, interrupt, clearLine, pathStep, heading, distance };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LiveCombat;
