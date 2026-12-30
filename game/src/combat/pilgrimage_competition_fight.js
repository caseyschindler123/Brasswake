/* Live opponent decisions consume observed positions and the ordinary combat clock. */
const PilgrimageCompetitionFight = (() => {
  const live = typeof LiveCombat === 'undefined' ? require('./live_combat.js') : LiveCombat;
  const supplyFields = ['hp', 'mana', 'stamina', 'prepared', 'bandages', 'tonics', 'healingRecovery', 'assistedAttackSequence', 'offense'];
  const styles = {
    heavy:   { power: 1.45, windup: 1.30, recovery: 2.35, speed: 2.6 },
    orbit:   { weapon: 'bow', desired: 4.6, circle: 1, speed: 3.6, windup: .95 },
    press:   { speed: 4.1, reach: 1.35, recovery: 1.4 },
    reach:   { reach: 2.25, windup: 1.02, recovery: 1.9 },
    mend:    { bandages: 2, healAt: .77, retreat: true },
    sweep:   { reach: 2.7, pattern: 'sweep', windup: 1.16, recovery: 1.75 },
    aim:     { weapon: 'bow', desired: 5.6, power: 1.6, windup: 1.45, recovery: 2.4 },
    spark:   { weapon: 'spell', desired: 4.2, speed: 3.5, windup: 1.02, recovery: 1.4, mana: 21, circle: -1 },
    guard:   { guard: true, windup: .88, reach: 1.55, recovery: 1.4 },
    shield:  { guard: true, speed: 2.4, reach: 1.48, recovery: 1.7 },
    switch:  { weapon: 'bow', alternate: true, desired: 3.0, speed: 3.1, windup: .95 },
    charge:  { reach: 3.6, pattern: 'charge', windup: 1.2, power: 1.32, speed: 3.5 },
    counter: { power: 1.55, reach: 1.55, windup: 1.08, guard: true },
    retreat: { bandages: 2, healAt: .62, retreat: true, speed: 4.0, recovery: 1.55 },
    pace:    { feint: true, cadence: true, speed: 4.25, reach: 1.6 },
    pin:     { weapon: 'bow', desired: 5.4, flank: true, windup: 1.1 },
    feint:   { feint: true, speed: 4, recovery: 1.45 },
    center:  { center: true, bandages: 2, healAt: .55, reach: 1.9, guard: true },
    burst:   { reach: 1.6, speed: 3.85, cadence: true, recovery: 1.15, windup: .68 },
    kite:    { weapon: 'bow', desired: 4.2, circle: -1, retreat: true, speed: 4.25, recovery: 1.35 },
    quick:   { reach: 1.35, speed: 4.35, recovery: .96, windup: .64 },
    tempo:   { reach: 1.75, speed: 3.95, cadence: true, feint: true, bandages: 1 },
    punish:  { weapon: 'spell', alternate: true, desired: 4, healCounter: true, power: 1.3, mana: 37, bandages: 1 },
    turn:    { reach: 1.8, speed: 4.25, cadence: true, feint: true, retreat: true, bandages: 2 }
  };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const position = e => [e.fx ?? e.x, e.fy ?? e.y];
  function profile(fighter) {
    const { region, master, style } = fighter;
    const rank = Math.min(region * 12, 106) - (master ? 0 : 4);
    const hp = 41 + 15 * region + (master ? 14 : 0);
    return {
      rank, hp, mana: 0, stamina: 32, bandages: 1, healAt: .33, speed: 3.12, windup: .88, recovery: 1.65,
      low: 4 + Math.round(region * 1.5), high: 7 + region * 2, armor: 6 + 2 * region, ward: 3 + region,
      weapon: 'blade', reach: 1.45, desired: 0, notice: .45, ...styles[style]
    };
  }
  function encounter(entity, fighter, mode = 'official') {
    const config = profile(fighter);
    const circle = fighter.region;
    const grand=mode==='official'&&circle===8;
    if(mode==='official')config.rank=[0,54,61,69,76,83,89,96,100][circle]-
      (fighter.master||grand?0:4);
    // Regional opponents reward preparation without a minimum level or a loss
    // on the clock. The Grand uses the trial guard and timed rules below.
    if(mode==='official'&&!grand)config.guardSkill=[0,50,55,61,67,73,79,86][circle]-(fighter.master?0:3);
    if(grand){
      Object.assign(config,{hp:270,stamina:60,recovery:config.recovery*.72});
      if(fighter.style!=='punish')Object.assign(config,{windup:.65,reach:2.1,pattern:'sweep'});
    }
    const role = fighter.style === 'heavy' || fighter.style === 'counter' ? 'brute' : 'fighter';
    const combat = { ...config, interval: config.windup + config.recovery, magic: config.weapon === 'spell' };
    return { kind: 'pilgrimage-bout', act: 'fight', ent: entity, title: fighter.name, r: circle, diff: config.rank, drole: role,
      opponent: { circle, sql: circle, dangerCircle: circle, combat, pilgrimage: mode,
        ...(grand&&{trial:{opposed:100,guardSkill:100,guard:.035,damage:2.4,range:8}}) },
      foe: { hp: config.hp, max: config.hp, diff: config.rank, swings: 1 } };
  }
  // Per-bout, never persisted. The official ticket still owns the only settlement.
  function clock(region,mode) {
    return mode==='official'&&region===8?{seconds:45,attacks:8}:null;
  }
  function advanceClock(timer,dt,paused,resolving) {
    if(!timer||paused)return '';
    timer.seconds=Math.max(0,timer.seconds-dt);
    if(resolving)return '';
    return timer.attacks<=0?'No attacks left':timer.seconds<=0?'Time expired':'';
  }
  function snapshotResources(actor) {
    return Object.fromEntries(supplyFields.filter(key => Object.hasOwn(actor, key))
      .map(key => [key, structuredClone(actor[key])]));
  }
  function restore(actor, values) {
    for (const key of supplyFields) {
      if (Object.hasOwn(values, key)) actor[key] = structuredClone(values[key]);
      else delete actor[key];
    }
  }
  function rest(actor, { hp, mana, stamina }) {
    Object.assign(actor, { hp, mana, stamina });
    delete actor.healingRecovery;
    delete actor.assistedAttackSequence;
    delete actor.offense;
  }
  function result(player, opponent, yielding = false) {
    const down = opponent <= 0, stopped = player <= 0;
    if ((stopped || yielding) && down) return 'tie';
    if (yielding) return 'yield';
    if (stopped) return 'loss';
    if (down) return 'win';
    return null;
  }
  function newTactics(config) {
    return { stamina: config.stamina, mana: config.mana, bandages: config.bandages, age: 0, waypoint: null,
      windup: null, recovery: 0, healAt: null, observedHealing: 0, lastTarget: null, targetLead: [0, 0] };
  }
  const ranged = weapon => weapon === 'bow' || weapon === 'spell';
  function attackFor(config, tactics, separation) {
    const switchWeapon = config.alternate && separation < 2;
    const weapon = switchWeapon || config.weapon === 'spell' && tactics.mana < 4 ? 'blade' : config.weapon;
    const shot = ranged(weapon);
    return {
      type: shot ? 'shot' : 'contact', magic: weapon === 'spell', speed: weapon === 'spell' ? 7 : 10,
      style: weapon === 'spell' ? 'spark' : null, radius: .34,
      range: shot ? 7 : config.reach, pattern: shot ? null : config.pattern ?? 'lane',
      windup: shot ? Math.max(.95, config.windup) : config.windup, power: (config.power ?? 1) *
        (config.healCounter && tactics.observedHealing > 0 ? 1.35 : 1)
    };
  }
  function clear(facts, a, b) {
    return facts.clearSight(...a, ...b);
  }
  function destination(from, target, distanceToTarget, config, state, facts) {
    const { center = from, blocked, target: current } = facts;
    const away = [from[0] - current[0], from[1] - current[1]];
    const norm = Math.hypot(...away) || 1;
    const shouldHeal = state.bandages && state.needsHeal;
    let choices = null;
    if (shouldHeal && config.retreat || config.desired && distanceToTarget < config.desired - .8) {
      choices = [[away[0], away[1]], [-away[1], away[0]], [away[1], -away[0]]];
    } else if (config.circle && distanceToTarget < config.desired + .8) {
      choices = [[-away[1] * config.circle, away[0] * config.circle], away];
    }
    if (choices) {
      for (const [dx, dy] of choices) {
        const to = [Math.round(from[0] + dx / norm * 2), Math.round(from[1] + dy / norm * 2)];
        const step = live.pathStep(from, to, blocked, {
          range: 0, maxNodes: 56, diagonals: true, edgeClear: facts.edgeClear
        });
        if (step && (shouldHeal ? distance(step, current) >= distanceToTarget - .1 :
          config.circle || distance(step, current) + .2 >= distanceToTarget)) return step;
      }
    }
    const feint = config.feint && distanceToTarget < 2.9 && state.recovery > .4 && Math.floor(state.age) % 3 !== 0;
    if (feint) {
      const to = [from[0] + away[0] / norm, from[1] + away[1] / norm];
      return live.pathStep(from, to, blocked, { range: 0, maxNodes: 20, edgeClear: facts.edgeClear, diagonals: true });
    }
    const pursue = config.center && distance(center, current) < 3.8 && distance(center, from) > 2.1 ? center : target;
    const attack = attackFor(config, state, distanceToTarget);
    const range = pursue === center ? .35 : Math.min(attack.range * .8, 3.5);
    if (distance(from, pursue) <= range && clear(facts, from, current)) return null;
    return live.pathStep(from, pursue, blocked,
      { range, diagonals: true, visible: (x, y) => clear(facts, [x, y], current), edgeClear: facts.edgeClear, maxNodes: 540 });
  }
  function stepLive(dt, entity, facts) {
    const state = entity.combat;
    if (!state || facts.paused || !(dt > 0) || state.hp <= 0) return;
    const base = state.config.opponent.combat, tactics = state.tactics ??= newTactics(base);
    const from = position(entity), target = facts.target, separation = distance(from, target);
    const visible = clear(facts, from, target);
    state.phase = 'chase';
    state.awareness = 100;
    if (visible && tactics.lastTarget) {
      const observed = target.map((value, i) => (value - tactics.lastTarget[i]) / dt);
      if (Math.hypot(...observed) <= 7) tactics.targetLead = observed.map((value, i) => .55 * tactics.targetLead[i] + .45 * value);
    } else tactics.targetLead = [0, 0];
    tactics.lastTarget = visible ? target.slice() : null;
    if (visible) tactics.lastSeen = tactics.lastTarget;
    tactics.age += dt;
    if (facts.targetHp < (tactics.lastSeenHp ?? Infinity)) tactics.lastProgress = tactics.age;
    tactics.lastSeenHp = facts.targetHp;
    const stalled = tactics.age - (tactics.lastProgress ?? 0) > 12;
    const config = stalled ? { ...base, desired: 0, circle: 0, feint: false, center: false } : base;
    for (const timer of ['controlImmune', 'slowTime', 'bleedTime', 'exposed', 'evasiveOpening', 'evasionWard', 'striking'])
      state[timer] = Math.max(0, (state[timer] || 0) - dt);
    if (!state.slowTime) state.slow = 0;
    if (state.bleedTime > 0 && state.bleed > 0) {
      state.bleedTick = (state.bleedTick || 0) + dt;
      if (state.bleedTick >= 1) {
        state.bleedTick -= 1;
        facts.bleed?.(state.bleed);
        if (state.hp <= 0 || entity.combat !== state) return;
      }
    } else {
      state.bleed = 0;
      state.bleedTick = 0;
    }
    tactics.observedHealing = visible && facts.playerHealing ? tactics.observedHealing + dt : 0;
    const preparing = !!(state.windup || tactics.healAt);
    const moving = entity.tx != null;
    const cadence = config.cadence && state.round % 3 === 2 ? .45 : 1;
    const speed = config.speed * (1 - state.slow) * (tactics.stamina < 5 ? .72 : 1);
    if (!preparing) {
      tactics.stamina = clamp(tactics.stamina + (moving ? .5 : 4) * dt, 0, config.stamina);
      tactics.mana = clamp(tactics.mana + (moving ? .15 : 1.3) * dt, 0, config.mana);
      if (!moving || tactics.lastAttack?.magic) tactics.recovery = Math.max(0, tactics.recovery - dt);
      else if (tactics.lastAttack?.type === 'shot') tactics.recovery = Math.max(0, tactics.recovery - .35 * dt);
    }
    if (moving) {
      facts.move(null, speed);
      return;
    }
    if (tactics.healAt) {
      if (tactics.age < tactics.healAt) return;
      tactics.healAt = null;
      tactics.bandages--;
      state.windup = state.windupTotal = 0;
      state.hp = Math.min(state.max, state.hp + Math.ceil(state.max * .22));
      facts.heal?.(state.hp);
      tactics.recovery = .65;
      return;
    }
    if (tactics.windup && !state.windup) {
      tactics.windup = null;
      tactics.recovery = Math.max(.55, state.cooldown);
    }
    if (tactics.windup) {
      state.windup = Math.max(0, state.windup - dt);
      if (state.windup > 0) return;
      const { attack, aim, origin } = tactics.windup;
      tactics.windup = null;
      tactics.lastAttack = attack;
      tactics.stamina = Math.max(0, tactics.stamina - (attack.magic ? 2 : 5));
      if (attack.magic) tactics.mana = Math.max(0, tactics.mana - 4);
      tactics.recovery = config.recovery * cadence;
      state.round++;
      state.striking = .34;
      if (attack.type === 'shot') facts.launch(live.attacks.release(attack, origin, aim, entity, state));
      else if (visible && separation <= attack.range && live.hitsPattern(attack.pattern, origin, aim, target))
        facts.hit({ attack, round: state.round - 1 });
      else facts.miss?.();
      return;
    }
    tactics.needsHeal = tactics.bandages > 0 && state.hp / state.max <= config.healAt;
    if (tactics.needsHeal && (separation > 3 || !visible || !config.retreat && separation > 1.7)) {
      tactics.healAt = tactics.age + 1.35;
      return;
    }
    const attack = attackFor(config, tactics, separation);
    state.guard = !!config.guard && visible && separation < 2.75 && tactics.recovery > .45;
    const hold = config.healCounter && separation > 2 && tactics.observedHealing < .35 && Math.floor(tactics.age) % 4 === 1;
    const crowding = config.desired && !config.alternate && separation < config.desired - 1.35;
    if (visible && !hold && !crowding && tactics.recovery <= 0 && tactics.stamina >= 5 && separation <= attack.range) {
      const lead = attack.type === 'shot' ? tactics.targetLead.map(v => v * .55) : null;
      const aim = attack.type === 'shot' ? live.attacks.aim(attack, from, target, lead) :
        target.map((value, i) => value + tactics.targetLead[i] * .16);
      tactics.windup = { attack, origin: from, aim };
      state.windup = state.windupTotal = attack.windup;
      state.windupPosition = target.slice();
      state.aim = aim;
      state.chargedAttack = attack;
      state.guard = false;
      facts.face?.(aim);
      return;
    }
    if (visible) facts.face?.(target);
    if (state.guard && separation <= 1.5) return;
    tactics.pathWait = Math.max(0, (tactics.pathWait || 0) - dt);
    if (tactics.pathWait > 0) return;
    tactics.pathWait = .24;
    if (!visible) {
      const last = tactics.lastSeen;
      const search = last && distance(from, last) > 1 ? last : facts.center;
      const next = search && live.pathStep(from, search, facts.blocked, {
        range: .35, maxNodes: 540, diagonals: true, edgeClear: facts.edgeClear
      });
      if (next) facts.move(next, speed);
      return;
    }
    const pursuit = target.map((v, i) => v + tactics.targetLead[i] * (config.flank ? .65 : .35));
    const next = destination(from, pursuit, separation, config, tactics, facts);
    if (next) facts.move(next, speed);
  }

  function spectator(fighter, start, id) {
    const actor = { watchId: id, fx: start[0], fy: start[1], x: start[0], y: start[1] };
    const config = encounter(actor, fighter, 'spectator');
    const p = live.profile({ role: config.drole, name: config.title, circle: config.r });
    actor.combat = { ...live.enemy(p), phase: 'chase', config, profile: p, max: config.foe.max, hp: config.foe.hp };
    return actor;
  }
  function watch(people, starts) {
    return { actors: people.map((fighter, index) => spectator(fighter, starts[index], index)), flights: [], result: null };
  }
  function stepWatch(match, dt, field, facts) {
    if (match.result || facts.paused || !(dt > 0)) return;
    const { actors, flights } = match;
    const damage = [0, 0], clearSight = facts.clearSight;
    const strikes = [];
    function strike(attacker, defender, attack) {
      const range = attacker.combat.config.opponent.combat;
      const base = (range.low + range.high) / 2 * (attack.power || 1);
      damage[defender.watchId] += Math.max(1, Math.round(base * (defender.combat.guard && !attack.magic ? .56 : .87)));
      strikes.push([attacker, defender, attack]);
    }
    match.flights = flights.filter(flight => {
      const defender = actors[1 - flight.source.watchId];
      const outcome = live.attacks.advance(flight, dt, position(defender), clearSight);
      if (outcome === 'hit') strike(flight.source, defender, flight.attack);
      return !outcome;
    });
    actors.forEach((actor, index) => {
      const enemy = actors[1 - index];
      stepLive(dt, actor, {
        blocked: facts.blocked, clearSight, center: field.center, target: position(enemy), targetHp: enemy.combat.hp,
        playerHealing: !!enemy.combat.tactics?.healAt,
        move(next, speed) {
          if (next) {
            actor.tx = next[0];
            actor.ty = next[1];
            facts.face?.(actor, next);
          }
          if (actor.tx == null) return;
          const goal = [actor.tx, actor.ty], from = position(actor), length = distance(from, goal);
          const share = length === 0 ? 1 : Math.min(1, dt * speed / length);
          actor.fx += (goal[0] - from[0]) * share;
          actor.fy += (goal[1] - from[1]) * share;
          facts.moved?.(actor, length * share);
          if (share === 1) {
            actor.x = actor.tx;
            actor.y = actor.ty;
            actor.tx = actor.ty = null;
          }
        },
        face: aim => facts.face?.(actor, aim), heal: () => facts.heal?.(actor), hit: ({ attack }) => strike(actor, enemy, attack),
        launch: flight => { match.flights.push(flight); facts.launch?.(flight); }
      });
    });
    actors.forEach((actor, index) => { actor.combat.hp = Math.max(0, actor.combat.hp - damage[index]); });
    for (const [attacker, defender, attack] of strikes) facts.hit?.(attacker, defender, attack);
    match.result = result(actors[0].combat.hp, actors[1].combat.hp);
    if (match.result) match.flights.length = 0;
  }

  return { profile, encounter, clock, advanceClock, snapshotResources, restore, rest, result, stepLive, watch, stepWatch };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PilgrimageCompetitionFight;
