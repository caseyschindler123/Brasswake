/* Outdoor competition uses ordinary world coordinates and the existing scene loop. */
  let pilgrimageBout = null, pilgrimageWatch = null, pilgrimageAmbient = null;
  let pilgrimageSignal = null;
  const pilgrimageSignalMs = 3600;

  // A single short-lived performance in scene time. The caller and returning
  // opponent are painted only. Never place them in the interaction lists.
  function signalPilgrimageField(pitch, opponent, result) {
    const caller = map.ents.find(e => e.kind === 'folk' && e.r === pitch.region && e.npcLook)
      || map.ents.find(e => e.kind === 'folk' && e.npcLook);
    pilgrimageSignal = {pitch, caller, opponent, result, start:tacticalClock};
    if (!result) {
      img('i/tome.webp', false, false);
      img('ui/seal.webp', false, false);
    }
  }

  function installPilgrimageGrounds(surface, reachable) {
    const grounds = surface.pilgrimageGrounds = new Map();
    const reserved = surface.pilgrimageCells = new Map();
    const props = new Set(surface.props.map(p => p.y * surface.w + p.x));
    const people = new Set(surface.ents.map(e => e.y * surface.w + e.x));
    const occupied = new Set();
    const savedHomes = host.pilgrimageHomes?.();
    const homes = Array.isArray(savedHomes) ? savedHomes : [];
    for (const b of [...surface.blds, ...homes]) {
      if (!b || ![b.x, b.y, b.w, b.h].every(Number.isSafeInteger) || b.w > 80 || b.h > 80) continue;
      for (let dy = -1; dy <= b.h + 1; dy++) for (let dx = -1; dx <= b.w; dx++)
        occupied.add((b.y + dy) * surface.w + b.x + dx);
    }
    for (let region = 1; region <= 8; region++) {
      const removableScenery = i => surface.o[i] >= 1 && surface.o[i] <= 6 && surface.t[i] <= 1 &&
        !surface.landmarkPropCells?.has(i) && !surface.rockAudit?.rangeCells?.has(i);
      const available = (x, y) => {
        if (x < 2 || y < 2 || x >= surface.w - 2 || y >= surface.h - 2) return false;
        const i = y * surface.w + x;
        return surface.reg[i] === region && (!surface.solid[i] || removableScenery(i)) &&
          (surface.t[i] <= 1 || surface.t[i] === 5) &&
          !surface.bridgeWater?.has(i) && !surface.measuredStairs?.has(i) && !surface.regionalWaterUnder?.has(i) &&
          !surface.freshwater?.has(i) && !surface.doorApproaches?.has(i) && !surface.keep[i] &&
          !surface.townPublic?.[i] && !occupied.has(i) && !reserved.has(i) && !people.has(i) && !props.has(i);
      };
      const approachable = (x, y) => !!reachable[y * surface.w + x] &&
        landmarkStepClear(surface, x, y, x, y) && !surface.occ.has(y * surface.w + x);
      for (const mode of ['official', 'practice']) {
        const anchor = surface.spots[(mode === 'official' ? 'boss' : 'dojo') + region] || townArrival(region);
        const surveyed = mode === 'official' && surface.pilgrimageSurveys?.get(region);
        const pitch = surveyed || PilgrimageCompetitionGrounds.findField(region, anchor,
          { mode, free: available, approach: approachable, limit: 80 }) ||
          PilgrimageCompetitionGrounds.findField(region, townArrival(region),
            { mode, free: available, approach: approachable, limit: 225 });
        if (!pitch) continue;
        grounds.set(pitch.id, pitch);
        const { left, top, right, bottom } = pitch.bounds;
        const parcel = pitch.parcel ?? {x:left-1, y:top-Math.max(1,pitch.tiers),
          w:right-left+3, h:bottom-top+3+Math.max(1,pitch.tiers)};
        if (pitch.approach) reserved.set(pitch.approach[1] * surface.w + pitch.approach[0], pitch);
        for (let y = parcel.y; y < parcel.y + parcel.h; y++) {
          for (let x = parcel.x; x < parcel.x + parcel.w; x++) {
            const cell = y * surface.w + x;
            reserved.set(cell, pitch);
            if (removableScenery(cell)) {
              surface.o[cell] = 0;
              surface.fo[cell] = 0;
              surface.solid[cell] = 0;
            }
          }
        }
        const [x, y] = pitch.board;
        addEnt(surface, { id: pitch.id + '-board', kind: 'pilgrimageBoard', x, y, r: region, region,
          pilgrimageMode: mode, name: mode === 'official' ? PilgrimageCompetition.tournamentName(region) : 'Practice ring',
          sub: mode === 'official' ? 'Read the board' : 'Request a practice bout', solid: 0, ok: 'board' });
        if (mode === 'official') surface.spots['boss' + region] = pitch.gate.slice();
        surface.spots['pilgrimage:' + mode + ':' + region] = pitch.gate.slice();
      }
    }
  }
  function pilgrimageGround(region, mode = 'official') {
    return world?.pilgrimageGrounds?.get(`pilgrimage-${mode}-${region}`) ?? null;
  }
  function pilgrimageGroundAudit() {
    return Array.from(world?.pilgrimageGrounds?.values() ?? [], p => ({
      id: p.id, bounds: { ...p.bounds }, parcel: p.parcel && {...p.parcel}, approach: p.approach?.slice(), gate: p.gate.slice(), board: p.board.slice(), covers: p.covers.map(p => p.slice())
    }));
  }
  function pilgrimagePosition(at) {
    clearSceneControls();
    stopCombatApproach();
    place(...at);
    updateDojo();
  }
  function canUsePilgrimageGround(pitch) {
    if(!pitch || !P || map !== world || P.venueFloor || P.venueSteps || host.mounted?.() || P.boatId) return false;
    const board = map.ents.find(e => e.id === pitch.id + '-board');
    return !!board && Number.isFinite(interactionDistance(board));
  }
  function pilgrimageGroundPlayerBlocked(x, y) {
    if (map !== world || P?.venueFloor || P?.venueSteps) return false;
    if (pilgrimageBout && PilgrimageCompetitionGrounds.blocked(pilgrimageBout.pitch, x, y)) return true;
    const pitch = world.pilgrimageCells?.get(y * world.w + x);
    return !!pitch && (pitch.solid ? pitch.solid(x,y) : PilgrimageCompetitionGrounds.opaque(pitch, x, y));
  }
  function pilgrimageGroundCover(surface, x, y) {
    const pitch = surface.pilgrimageCells?.get(y * surface.w + x);
    return !!pitch && (pitch.solid ? pitch.solid(x,y) : PilgrimageCompetitionGrounds.opaque(pitch, x, y));
  }
  function pilgrimageActor(fighter, p, at, watching = false) {
    const [x, y] = at;
    const weapon = PilgrimageCompetitionFight.profile(fighter).weapon;
    const gear = weapon === 'bow' ? 'bow' : weapon === 'spell' ? 'book' : 'sword';
    const entity = addEnt(map, { kind: 'foe', id: p.id + '-' + (watching ? 'watch-' : 'opponent-') + fighter.id, x, y,
      name: fighter.name, sub: watching ? 'Exhibition' : 'Opponent', r: p.region, solid: 0, pt: fighter.pt,
      dojoStudentIndex: fighter.dojoStudentIndex, pilgrimageFighter: fighter.id, pilgrimageSpectator: watching,
      rankedOpponent: !watching, pilgrimageOpponent: !watching, carried: gear, npcFacing: 2 });
    if(entity.npcLook){
      const fitted = { sword: [1,'sword','swing'], book: [24,'book','cast'], bow: [25,'bow','thrust'] }[gear];
      const { key, ...look } = entity.npcLook;
      [look.wpn,look.wkind,look.style] = fitted;
      if(look.gear) look.gear={...look.gear,weapon:'w'+look.wpn};
      entity.npcLook={...look,key:JSON.stringify(look)};
    }
    return entity;
  }
  function removePilgrimageActors(actors) {
    if (!world) return;
    for (const e of actors) {
      const i = world.ents.indexOf(e);
      if (i >= 0) world.ents.splice(i, 1);
    }
    if (world.creatureFlights) world.creatureFlights = world.creatureFlights.filter(flight => !actors.includes(flight.source));
  }
  function beginPilgrimageBout(region, fighter, mode = 'official') {
    const pitch = pilgrimageGround(region, mode === 'practice' ? mode : 'official');
    if (!fighter || !canUsePilgrimageGround(pitch) || pilgrimageBout || pilgrimageWatch ||
      world.occ.has(pitch.starts[0][1] * world.w + pitch.starts[0][0])) return null;
    clearPilgrimageAmbient();
    const entity = pilgrimageActor(fighter, pitch, pitch.starts[1]);
    entity.pilgrimageMode = mode;
    entity.pilgrimageContestant = fighter;
    pilgrimageBout = { pitch, entity };
    pilgrimagePosition(pitch.starts[0]);
    pilgrimageSignal = null;
    if (mode === 'official') signalPilgrimageField(pitch);
    return entity;
  }
  function endPilgrimageBout(returnToGate = true, result) {
    pilgrimageSignal = null;
    const bout = pilgrimageBout;
    if (!bout) return false;
    pilgrimageBout = null;
    removePilgrimageActors([bout.entity]);
    if (map === world && returnToGate) {
      withPilgrimageExit(bout.pitch);
      if (bout.entity.pilgrimageMode === 'official' && result?.region === bout.pitch.region &&
          result.opponentId === bout.entity.pilgrimageFighter)
        signalPilgrimageField(bout.pitch, bout.entity, result);
      return true;
    }
    return false;
  }
  function withPilgrimageExit(pitch) {
    anims = [];
    floats = [];
    slashes = [];
    shots = [];
    bars = [];
    pilgrimagePosition(pitch.gate);
  }
  function pilgrimageSavePosition() {
    const pitch = pilgrimageBout?.pitch || pilgrimageWatch?.pitch;
    return map === world && pitch ? pitch.gate.slice() : null;
  }

  function clearPilgrimageAmbient() {
    if (!pilgrimageAmbient) return;
    removePilgrimageActors(pilgrimageAmbient.match.actors);
    pilgrimageAmbient = null;
  }
  function makePilgrimageExhibition(pitch) {
    const people = [PilgrimageCompetition.exhibition(pitch.region, 0), PilgrimageCompetition.exhibition(pitch.region, 1)];
    const match = PilgrimageCompetitionFight.watch(people, pitch.starts);
    match.actors = match.actors.map((fig, index) => {
      const entity = pilgrimageActor(people[index], pitch, pitch.starts[index], true);
      entity.watchId = index;
      entity.combat = fig.combat;
      entity.combat.config.ent = entity;
      entity.chase = 1;
      return entity;
    });
    return { pitch, match, ended: 0 };
  }
  function watchPilgrimageBout(region) {
    const pitch = pilgrimageGround(region);
    if (!canUsePilgrimageGround(pitch) || pilgrimageBout || pilgrimageWatch) return false;
    if (pilgrimageAmbient?.pitch === pitch && !pilgrimageAmbient.match.result) {
      pilgrimageWatch = pilgrimageAmbient;
      pilgrimageAmbient = null;
    } else {
      clearPilgrimageAmbient();
      pilgrimageWatch = makePilgrimageExhibition(pitch);
    }
    pilgrimagePosition(pitch.watchView ?? pitch.railView);
    pilgrimageSignal = null;
    return true;
  }
  function pilgrimageWatching() {
    return pilgrimageWatch ? { region: pilgrimageWatch.pitch.region, result: pilgrimageWatch.match.result } : null;
  }
  function endPilgrimageWatch(returnToGate = true) {
    if (!pilgrimageWatch) return false;
    const { pitch, match } = pilgrimageWatch;
    pilgrimageWatch = null;
    removePilgrimageActors(match.actors);
    if (map === world && returnToGate) withPilgrimageExit(pitch);
    return true;
  }
  function pilgrimageWatchCamera() {
    const actors = pilgrimageWatch?.match.actors;
    if (!actors) return null;
    return [(actors[0].fx + actors[1].fx) / 2, (actors[0].fy + actors[1].fy) / 2];
  }
  function updatePilgrimageWatch(dt) {
    if (map !== world || !P || P.venueFloor || pilgrimageBout) return;
    // Let the returning opponent leave the gate before casting them again
    // in the background. An explicit Watch request clears the signal.
    if (!pilgrimageWatch && pilgrimageSignal?.result && tacticalClock - pilgrimageSignal.start < pilgrimageSignalMs) return;
    const weather = host.calendar?.();
    const meeting = PilgrimageCompetition.meeting(weather);
    if (!pilgrimageWatch) {
      const nearby = meeting.open && [...(world.pilgrimageGrounds?.values() ?? [])].find(p =>
        p.mode === 'official' && Math.hypot(P.fx - p.gate[0], P.fy - p.gate[1]) < 15);
      if (!nearby) { clearPilgrimageAmbient(); return; }
      if (pilgrimageAmbient?.pitch !== nearby || pilgrimageAmbient.ended > 4) {
        clearPilgrimageAmbient();
        pilgrimageAmbient = makePilgrimageExhibition(nearby);
      }
    }
    const viewing = pilgrimageWatch || pilgrimageAmbient;
    const { pitch, match } = viewing;
    if (match.result) { viewing.ended += dt; return; }
    PilgrimageCompetitionFight.stepWatch(match, dt, pitch, {
      blocked: (x, y) => PilgrimageCompetitionGrounds.blocked(pitch, x, y) || !!map.solid[y * world.w + x],
      clearSight, face: (actor, aim) => faceActor(actor, aim[0] - actor.fx, aim[1] - actor.fy),
      moved: (actor, distance) => { advanceGait(actor, distance, true); actor.walk = (actor.walk || 0) + distance * 2; },
      launch: flight => creatureRelease(flight.source,flight.attack),
      hit(actor, defender, attack) {
        if (attack.type === 'contact') FX.swing(actor, defender, 'hit');
        FX.hit(defender, 'Hit', '#f2cc93', true);
      },
      heal: actor => FX.hit(actor, 'Mend', '#d2e9ac')
    });
    if (match.result && pilgrimageWatch) host.pilgrimageWatchFinished?.(match.result);
  }
  function stepPilgrimageOpponent(dt, e) {
    const bout = pilgrimageBout;
    if (bout?.entity !== e) return;
    const pitch = bout.pitch;
    PilgrimageCompetitionFight.stepLive(dt, e, {
      target: [P.fx, P.fy], targetHp: host.pilgrimagePlayerHp?.(), center: pitch.center, clearSight,
      blocked: (x, y) => PilgrimageCompetitionGrounds.blocked(pitch, x, y) || blocked(x, y, e) || heroOverlaps(x, y),
      edgeClear: creatureEdgeClear, face: aim => faceActor(e, aim[0] - e.fx, aim[1] - e.fy),
      move: (next, speed) => combatMove(e, next, dt, speed),
      playerHealing: host.pilgrimagePlayerHealing?.(),
      bleed: amount => host.combatBleed?.(e, amount),
      hit(release) {
        FX.swing(e, 'me', 'hit');
        host.combatHit?.(e, e.combat, release);
      },
      miss: () => FX.swing(e, 'me', 'hit'),
      heal: () => FX.hit(e, 'Mend', '#d2e9ac'),
      launch(flight) {
        flight.windupPosition = e.combat.windupPosition;
        (map.creatureFlights ??= []).push(flight);
        creatureRelease(e, flight.attack);
      }
    });
  }
  function drawPilgrimageGrounds(ctx, x0, y0, x1, y1) {
    if (map !== world || !world.pilgrimageGrounds) return;
    if (pilgrimageSignal && tacticalClock - pilgrimageSignal.start >= pilgrimageSignalMs) pilgrimageSignal = null;
    const calendar = host.calendar?.();
    const timing = PilgrimageCompetition.meeting(calendar);
    for (const pitch of world.pilgrimageGrounds.values()) {
      const { left, top, right, bottom } = pitch.bounds;
      const lot=pitch.parcel;
      if (lot ? lot.x+lot.w<x0-2 || lot.x>x1+2 || lot.y+lot.h<y0-3 || lot.y>y1+8 :
        right < x0 - 2 || left > x1 + 2 || bottom < y0 - 3 || top - pitch.tiers > y1 + 3) continue;
      PilgrimageCompetitionGrounds.paint(ctx, pitch,
        (x, y, z) => sceneGroundPoint(x + .5, y + .5, regionalElevation(map, x, y) + z),
        { renderer: paintPilgrimageStadium, phase: pitch.mode === 'official' ? timing.phase : 'quiet',
          season: timing.now.season, time: tacticalClock / 1000,
          signal: pilgrimageSignal?.pitch === pitch ? pilgrimageSignal : null });
    }
    const watching = pilgrimageWatch?.match || pilgrimageAmbient?.match;
    if (!watching) return;
    for (const flight of watching.flights) {
      const [x, y] = sceneGroundPoint(...flight.at.map(v => v + .5), 1);
      ctx.save();
      ctx.fillStyle = flight.attack.magic ? '#9ed5ff' : '#f5e4bf';
      ctx.beginPath();
      ctx.arc(x, y, 2.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  function drawPilgrimageThreat(ctx, width, height, scale) {
    const e = pilgrimageBout?.entity, combat = e?.combat;
    if (!combat?.windup || !combat.chargedAttack || combat.tactics?.healAt) return;
    const [x, y] = projectGround(e.fx + .5, e.fy + .5);
    const padding = 26 * dpr, top = 76 * dpr, bottom = height - 108 * dpr;
    const screenX = (x+(tallyView?.screen?.dx??0))*scale, screenY = (y+(tallyView?.screen?.dy??0))*scale;
    if (screenX >= padding && screenY >= top && screenX <= width - padding && screenY <= bottom) return;
    const nx = clamp(screenX, padding, width - padding), ny = clamp(screenY, top, bottom);
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(Math.atan2(screenY - ny, screenX - nx));
    ctx.fillStyle = '#30221e';
    ctx.strokeStyle = '#ffdb91';
    ctx.lineWidth = dpr;
    ctx.beginPath();
    ctx.moveTo(12 * dpr, 0);
    ctx.lineTo(-8 * dpr, -7 * dpr);
    ctx.lineTo(-8 * dpr, 7 * dpr);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
