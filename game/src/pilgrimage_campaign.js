/* The host commits these drafts before installing state or presenting effects. */
const PilgrimageCampaign = (() => {
  const competition = typeof PilgrimageCompetition === 'undefined' ? require('./pilgrimage_competition') : PilgrimageCompetition;
  const copy = typeof PilgrimageCampaignText === 'undefined' ? require('./pilgrimage_campaign_text') : PilgrimageCampaignText;
  const lessons = () => typeof PilgrimageCampaignLessons === 'undefined'
    ? require('./pilgrimage_campaign_lessons') : PilgrimageCampaignLessons;
  const script = (...args) => (typeof PilgrimageCampaignScenes === 'undefined'
    ? require('./pilgrimage_campaign_scenes') : PilgrimageCampaignScenes).script(...args);
  const towns = copy.road.slice(0, 8);
  const slips = ['M-09','M-10','M-11','M-12','M-13','M-14','M-15','M-19'];
  const sites = ['practice-yard','raised-walk','sewing-bench','bridgehead','quench-trough','east-court','sheltered-bench','passage'];
  const masters = ['Hesper Coyle','Pell Rushing','Sela Marrow','Gus Harrow','Ness Corrigan','Aurel Dunn','Signe Vale','Sorrel Ashby'];
  const ledgerLines = [380, 418, 463, 503, 545, 594, 642, 772];
  const order = ['M-06','M-07','M-01','M-02','M-03','M-04','landing','M-05',
    'M-08',...slips.slice(0, 7),'M-16','M-17','M-17-private','M-18','M-19','M-20','M-21','M-22','M-23',
    'M-22-return','M-23-return','M-24','R1','R1-belief','R1-garden','R4-title','R4-A','R4-B','R4-support','R4-bunkhouse'];
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const awardKey = id => safeKey(id) || typeof id==='string' && /^meeting:[\w:.-]{1,310}$/.test(id);
  const safeKey = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,255}$/.test(value);
  const string = (value, max = 240) => typeof value === 'string' ? value.slice(0, max) : '';
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const branches = ['A','B'];
  function map(value, fn) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).flatMap(([key, val]) => {
      if (!safeKey(key) || ['constructor','prototype'].includes(key)) return [];
      const clean = fn(val, key);
      return clean === undefined ? [] : [[key, clean]];
    }));
  }
  const flags = value => map(value, val => val === true ? true : undefined);

  // Checkpoints persist on both sides of a saved answer. Move only retired
  // passages, never replay a paid lesson, the strike or a completed walk.
  const revised = {
    'M-02': [[69,70,71,72],[80,81,82],[86,87]],
    'M-03': [[102,103,'action:103']],
    'M-04': [[115,116,117],[119,120],[129,130,131],[133,'action:121']],
    landing: [[145,147,'choice:149','line:reply-149-reply-1','line:reply-149-reply-2',143]],
    'M-05': [[166,170]],
    'M-06': [[197,198,199],[210,211,'choice:212','line:reply-212-reply-1','line:reply-212-reply-2',
      'line:reply-212-reply-3',223,209]],
    'M-07': [[240,241,243],[253,257],[267,269,271],
      [276,277,'choice:privacy','line:reply-privacy-named','line:reply-privacy-sealed',285],
      [288,290,291],[294,296,298,300],['choice:invitation','line:reply-invitation-accept','line:reply-invitation-defer',311]],
    R1: [[15,13]]
  };
  const passage = id => typeof id === 'number' ? 'line:' + id : id;
  function checkpoint(row,id) {
    if (!row || !order.includes(id)) return;
    const answers = map(row.answers, v => safeKey(v) ? v : undefined);
    const variant = flags(row.variant);
    let cursor = safeKey(row.cursor) ? row.cursor : '';
    delete variant.anonymous;
    for (const key of ['choice:149','choice:212','choice:privacy','choice:invitation','choice:mark-reply']) delete answers[key];
    for (const group of revised[id] || []) {
      if (group.some(old => passage(old) === cursor)) cursor = passage(group.at(-1));
    }
    if (id === 'M-04' && cursor.startsWith('line:deck-')) cursor = 'action:121';
    if (['choice:mark-reply','line:private-intro','line:private-reply','line:sealed'].includes(cursor)) {
      // The old permission step followed any required earlier readings.
      const first = [358,386,424,469,509,551,600];
      const again = [358,414,459,499,541,590,638];
      const page = (variant.returning ? again : first)[slips.indexOf(id)];
      if (page || id === 'M-17-private') cursor = passage(page || 693);
    }
    return {cursor,answers,variant};
  }

  function normalize(raw, legacy) {
    const phase = legacy?.prologue?.phase;
    const boarded = !!phase && phase !== 'done';
    const migrated = {};
    const checkpoints = {};
    const visits = new Set(Array.isArray(legacy?.prologue?.tools) ? legacy.prologue.tools : []);
    if (boarded && legacy.prologue.named && ['walk','decktalk','chart','kit','hero','ledger','cargo','arrival'].includes(phase)) {
      migrated['M-01'] = true;
      if (phase !== 'walk' && phase !== 'decktalk') migrated['M-02'] = true;
    }
    if (migrated['M-02']) {
      const first = [['map',95],['bag',99],['hero',103],['ledger',107]].find(([id]) => !visits.has(id));
      if (!first) migrated['M-03'] = true;
      else if (visits.size) checkpoints['M-03'] = {cursor: 'action:' + first[1], answers: {}, variant: {}};
    }
    const seen = legacy?.seen || {};
    const deckPassed = !!legacy?.prologue?.deckPassed || !!seen['intro.cargo'];
    if (migrated['M-03'] && deckPassed) migrated['M-04'] = true;
    const converted = raw?.v === 1;
    if (!converted) raw = {};
    const scenes = converted ? map(raw.scenes, checkpoint) : checkpoints;
    const completed = converted ? flags(raw.completed) : migrated;
    // Earlier saves could leave the course undecided after hearing the offer.
    const started = !!completed['M-07'] || !!raw.heardOffer && !scenes['M-07'];
    return {
      v: 1, revision: count(raw.revision), owner: safeKey(raw.owner) ? raw.owner : '',
      worldId: [0,1,2].includes(raw.worldId) ? raw.worldId : null,
      arrival: (converted ? raw.arrival === 'ship' : boarded) ? 'ship' : 'shore',
      introduction: converted ? !!raw.introduction : !!migrated['M-01'] || !!(phase === 'done' && seen['intro.cargo']),
      deckPassed: !!raw.deckPassed || deckPassed,
      firstPractice: !!raw.firstPractice || !!seen['intro.practice'] || !!seen['intro.earnedGold'] || !!legacy?.firstDay?.dojoReturn,
      completed,
      scenes, active: has(scenes, raw.active) ? raw.active : '',
      slips: map(raw.slips, (row, id) => slips.includes(id) && awardKey(row?.eventId) ? {
        eventId: row.eventId, day: count(row.day), read: !!row.read, visited: !!row.visited
      } : undefined),
      letters: map(raw.letters, (row, id) => id === 'M-18' && row ? {
        delivered: !!row.delivered, opened: !!row.opened, received: !!row.received, day: count(row.day),
        reply: ['stool','bram','place'].includes(row.reply) ? row.reply : ''
      } : undefined),
      drafts: converted ? map(raw.drafts, (row,id) => row && typeof row === 'object' ? {
        sql: string(row.sql, 8000), step: count(row.step), passed: !!row.passed,
        ...(id === 'L2-assist' && row.assisted === true ? {assisted:true} : {}),
        ...(row.exerciseId ? {exerciseId:string(row.exerciseId,160)} : {}),
        ...(row.previousSql ? {previousSql:string(row.previousSql,8000)} : {})
      } : undefined) : migrateDrafts(seen),
      townSeen: flags(raw.townSeen), branch: branches.includes(raw.branch) ? raw.branch : '',
      heardOffer: started, accepted: started,
      incident: ['pending','shown'].includes(raw.incident) ? raw.incident : '',
      personalTrack: !!raw.personalTrack, meetingTrack: !!raw.meetingTrack
    };
  }

  function migrateDrafts(seen) {
    const drafts = {};
    if (typeof seen['intro.cargoDraft'] === 'string') {
      drafts.L1 = {sql: string(seen['intro.cargoDraft'],8000), step:0, passed:false};
    }
    if (seen['intro.dummyRound'] === 0 && typeof seen['intro.dummyDraft'] === 'string') {
      drafts['L2-assigned'] = {sql:string(seen['intro.dummyDraft'],8000), step:0, passed:false};
    }
    return drafts;
  }

  function normalizeWorld(raw) {
    const item = raw?.outcome;
    return {v: 1, revision: count(raw?.revision), outcome: branches.includes(item?.branch) && safeKey(item.owner)
      ? {branch: item.branch, owner: item.owner, day: count(item.day)} : null};
  }

  function validOwner(p, ctx) {
    return !!ctx && safeKey(ctx.characterId) && [0,1,2].includes(ctx.worldId)
      && (!p.owner || p.owner === ctx.characterId) && (p.worldId === null || p.worldId === ctx.worldId);
  }
  const denied = reason => ({ok: false, reason});
  const success = (p, w, ctx, effects = []) => ({
    ok: true, personal: {...p, owner: ctx.characterId, worldId: ctx.worldId, revision: p.revision + 1},
    shared: w, effects
  });
  const marks = p => slips.slice(0, 7).filter(id => has(p.slips, id)).length;
  const at = (ctx, region, ...places) => ctx.region === region && places.includes(ctx.place);
  const slipText = i => copy.road[8 + i][2].replace(/^“|”$/g, '');
  function available(p, w, ctx, id) {
    if (!validOwner(p, ctx) || !order.includes(id)) return false;
    if (id === 'R4-support') return !ctx.isMain && !!w.outcome && at(ctx, 1, 'berth', 'pier');
    if (id === 'R1-belief' || id === 'R1-garden') return at(ctx, 1, 'monastery', 'practice') && ctx.actor === 'Brother Iven';
    if (!ctx.isMain || p.completed[id]) return false;
    const s = p.completed;
    const title = has(p.slips, 'M-19');
    const deck = at(ctx, 1, 'ship');
    const practice = at(ctx, 1, 'practice', 'monastery', 'practice-yard');
    const berth = at(ctx, 1, 'berth', 'bow');
    const index = slips.indexOf(id);
    if (index >= 0) {
      if (!p.slips[id] || !at(ctx, index + 1, sites[index])) return false;
      if (index < 7 && slips.slice(index + 1, 7).some(later => p.slips[later])) return false;
      return !ctx.actor || ctx.actor === masters[index] || (index === 0 && ctx.actor === 'Odalys Brine');
    }
    switch (id) {
      case 'M-01': return deck && p.arrival === 'ship';
      case 'M-02': return deck && s['M-01'];
      case 'M-03': return deck && s['M-02'];
      case 'M-04': return deck && s['M-03'];
      case 'landing': return at(ctx, 1, 'pier') && s['M-04'] && !s['M-05'] && !p.firstPractice;
      case 'M-05': return practice && (!ctx.actor || ctx.actor === 'Odalys Brine')
        && (p.arrival === 'shore' || s.landing || s['M-04']);
      case 'M-06': return practice && !!p.incident;
      case 'M-07': return practice && s['M-06'];
      case 'R1': return practice && p.heardOffer && s['M-07'];
      case 'M-08': return at(ctx, 1, 'practice-yard') && p.heardOffer && !ctx.sorrelAtFinal && !title
        && (!ctx.entered || !!p.slips['M-09']);
      case 'M-16': return at(ctx, 7, 'monastery', 'sheltered-bench') && s['M-08'] && !ctx.sorrelAtFinal && !title;
      case 'M-17': return at(ctx, 8, 'monastery', 'practice') && (!ctx.actor || ctx.actor === 'Oswin Gale');
      case 'M-17-private': return at(ctx, 8, 'monastery', 'practice') && s['M-17'] && marks(p) === 7
        && (!ctx.actor || ctx.actor === 'Oswin Gale');
      case 'M-18': return !!p.letters['M-18']?.delivered && at(ctx, 8, 'coliseum');
      case 'M-20': return title && berth;
      case 'M-21': return s['M-20'] && !p.branch && berth;
      case 'M-22': return p.branch === 'A' && berth;
      case 'M-23': return p.branch === 'B' && berth;
      case 'M-22-return': return s['M-22'] && berth;
      case 'M-23-return': return s['M-23'] && berth;
      case 'M-24': return (s['M-22-return'] || s['M-23-return']) && practice;
      case 'R4-title': return title && ctx.region !== 8 && ctx.publicTitleHeard === true && ctx.place === 'monastery';
      case 'R4-A': return s['M-22-return'] && at(ctx, 1, 'pier', 'berth');
      case 'R4-B': return s['M-23-return'] && at(ctx, 1, 'pier', 'berth');
      case 'R4-bunkhouse': return title && at(ctx, 1, 'bunkhouse');
      default: return false;
    }
  }

  function render(value, ctx) {
    const origin = string(ctx.origin) || 'your old harbour';
    const timing = ctx.meeting;
    const day = timing?.eligible ? timing.now : timing?.next;
    const date = day?.season && day.day && day.year
      ? day.season[0].toUpperCase() + day.season.slice(1) + ' day ' + day.day + ', year ' + day.year
      : typeof timing === 'string' ? timing : timing?.label;
    return value.replaceAll('Sunspire', origin).replace(/\[name\]/gi, string(ctx.name, 40).trim() || 'friend')
      .replaceAll('[tournament]', date ? 'the tournament on ' + date : 'the next tournament')
      .replaceAll('[tournament date]', date ? 'The next tournament is on ' + date + '.' : 'The stadium board shows the next tournament date.')
      .replaceAll(String.fromCharCode(96), '');
  }
  const bodyFor = (p, w, ctx, id, row) => script(p, w, ctx, id, row, {slips, marks});
  const find = (body, cursor) => body.find(beat => beat.id === cursor);

  // A response may include a question, one explicit choice and the words the
  // player will say. Keep the original cursors so older saves can start on any
  // one of them. Never look through a lesson, confirmation or physical action.
  function exchange(body, current, ctx) {
    const next = beat => beat.direct == null ? body[body.indexOf(beat)+1] : find(body,beat.direct);
    const spoken = beat => beat?.kind === 'line' && beat.speaker === 'You' && !beat.observation;
    const plain = beat => ['line','letter'].includes(beat.kind) && !beat.action && !beat.label && !beat.closes;
    const following = plain(current) && !spoken(current) ? next(current) : null;
    const aside=following?.aside && plain(following) ? following : null;
    const prompt=aside ? next(aside) : following;
    const question = current.kind === 'choice' ? current :
      prompt?.kind === 'choice' && !prompt.text ? prompt : null;
    if (!question && !spoken(current) && (!spoken(following) || following.pairAnswer)) return null;

    const options = (question?.choices || [null]).map(choice => {
      const steps = [];
      if (current !== question && !spoken(current)) steps.push({id:current.id});
      if (question && aside) steps.push({id:aside.id});
      if (question) steps.push({id:question.id,choice:choice.id});
      let line = question ? find(body,choice.next) : spoken(current) ? current : following;
      const words = [];
      while (spoken(line)) {
        words.push(render(line.text,ctx));
        steps.push({id:line.id});
        line = next(line);
      }
      let answer;
      if (!question && current.pairAnswer && line && plain(line) && line.kind==='line' && !line.observation) {
        answer = {speaker:line.speaker,text:render(line.text,ctx)};
        steps.push({id:line.id});
      }
      const label = choice && render(choice.label,ctx);
      return {id:choice?.id || (answer ? current.id : steps.at(-1).id), answer, label:words.join('\n') || label,
        context:words.length && question?.explainAction ? label : undefined, steps};
    });
    return {options, question, aside, speaking:spoken(current)};
  }

  function view(state, shared, ctx) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    const id = p.active;
    const row = p.scenes[id];
    if (!row || !available(p, w, ctx, id)) return null;
    const body = bodyFor(p, w, ctx, id, row);
    const beat = find(body, row.cursor);
    if (!beat) return null;
    const visible = {...beat, sceneId: id, cursor: row.cursor, revision: p.revision,
      historical: !!(w.outcome && w.outcome.owner !== ctx.characterId && /^M-2[23]/.test(id))};
    if (beat.text) visible.text = render(beat.text, ctx);
    if (beat.choices) visible.choices = beat.choices.map(({id, label}) => ({id, label: render(label, ctx)}));
    if (beat.entries) visible.entries = beat.entries.map(key => ({day: p.slips[key].day, text: render(slipText(slips.indexOf(key)), ctx)}));
    const turn = exchange(body, beat, ctx);
    if (turn) {
      if (turn.question) {
        visible.responses = turn.options.map(({id,label,context})=>({id,label,context}));
        // A legacy save can start on the menu itself. Restore its prompt without
        // rewinding the saved position or applying the previous line twice.
        const prior=turn.question===beat && !beat.text ? body[body.indexOf(beat)-1] : beat;
        const aside=turn.aside || (prior?.aside ? prior : null);
        const prompt=aside ? body[body.indexOf(aside)-1] : prior;
        if (aside) visible.aside={speaker:aside.speaker,text:render(aside.text,ctx)};
        if (prompt!==beat && ['line','letter'].includes(prompt?.kind) && !prompt.action &&
            !prompt.direct && !prompt.closes && !prompt.observation) {
          visible.text=render(prompt.text,ctx);
          visible.speaker=prompt.speaker;
        }
      } else {
        const [{id,label,answer}]=turn.options;
        visible.reading={id,text:label,answer};
        visible.speaking=turn.speaking;
      }
    }
    delete visible.direct;
    return visible;
  }

  function open(state, shared, ctx, id) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!available(p, w, ctx, id)) return denied('unavailable');
    if (p.active && p.active !== id && available(p,w,ctx,p.active)) return denied('scene-in-progress');
    const row = p.scenes[id] || {cursor: '', answers: {}, variant: {
      returning: !!ctx.returning, recap: slips.slice(0, 7).some(key => !p.slips[key]?.read),
      mayReply: !p.scenes['M-20'] && !p.completed['M-20'] && !p.letters['M-18']?.reply,
      acquainted: !!p.completed['M-08']
    }};
    const body = bodyFor(p, w, ctx, id, row);
    // The native crossing already collected the player's name and homeland.
    // Respect a more precise saved reply when resuming the conversation.
    if (id === 'M-01' && !row.cursor && ctx.name) {
      if (ctx.shipPhase === 'recognition') row.cursor = 'line:33';
      if (ctx.shipPhase === 'question') row.cursor = 'line:42';
      if (ctx.shipPhase === 'where') row.cursor = 'line:59';
    }
    if (!row.cursor || !find(body, row.cursor)) row.cursor = body[0]?.id;
    if (!row.cursor) return denied('empty-scene');
    p.scenes[id] = row;
    p.active = id;
    if (id === 'M-18') p.letters[id].opened = true;
    return success(p, w, ctx);
  }

  function finish(p, id) {
    if (!['R4-support','M-18'].includes(id)) p.completed[id] = true;
    if (id === 'M-01') p.introduction = true;
    if (id === 'M-07') p.heardOffer = p.accepted = true;
    if (has(p.slips, id)) {
      p.slips[id].read = true;
      p.slips[id].visited = true;
    }
    delete p.scenes[id];
    p.active = '';
  }

  function close(state, shared, ctx, move) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!validOwner(p, ctx) || !p.active || move?.revision !== p.revision || move.sceneId !== p.active ||
        move.cursor !== p.scenes[p.active].cursor) return denied('stale');
    p.active = '';
    return success(p, w, ctx);
  }
  function advance(state, shared, ctx, move) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    const id = p.active;
    const row = p.scenes[id];
    if (!move || move.revision !== p.revision || move.sceneId !== id || move.cursor !== row?.cursor ||
        !available(p, w, ctx, id)) return denied('stale');
    const all = bodyFor(p, w, ctx, id, row);
    const current = find(all, row.cursor);
    if (!current) return denied('stale');
    const effects = [];
    if (move.response !== undefined) {
      // Resolve the label again against the saved turn. The caller supplies
      // only its ID. No intermediate cursor or side effect is committed alone.
      const option = exchange(all,current,ctx)?.options.find(o=>o.id===move.response);
      if (!option || move.action || move.choice) return denied('unknown-response');
      for (const step of option.steps) {
        if (p.active !== id || row.cursor !== step.id) return denied('stale');
        const error = advanceBeat(p,w,ctx,id,row,all,step,effects);
        if (error) return error;
      }
    } else {
      const error = advanceBeat(p,w,ctx,id,row,all,move,effects);
      if (error) return error;
    }
    return success(p,w,ctx,effects);
  }

  function advanceBeat(p,w,ctx,id,row,all,move,effects) {
    const position = all.findIndex(beat => beat.id === row.cursor);
    const beat = all[position];
    if (!beat) return denied('stale');
    let next = beat.direct ?? all[position + 1]?.id ?? '';
    if (beat.choices) {
      const chosen = beat.choices.find(item => item.id === move.choice);
      if (!chosen) return denied('choice-required');
      row.answers[beat.id] = chosen.id;
      if (beat.id === 'choice:trace') row.answers['choice:trace-' + chosen.id] = 'shown';
      next = chosen.next ?? next;
      if (beat.id === 'choice:letter-reply' && chosen.id !== 'leave') {
        if (p.scenes['M-20'] || p.completed['M-20']) return denied('letter-closed');
        p.letters[id].reply = chosen.id;
        effects.push({kind: 'letter-reply', id: 'M-18'});
      }
      if (beat.kind === 'confirmation' && chosen.id === 'commit') p.branch = beat.branch;
    }
    if (beat.kind === 'lesson') return denied('lesson-required');
    if (beat.action && beat.action !== move.action) return denied('action-required');
    if (beat.action === 'name') {
      const value = string(move.value, 16).replace(/[\x00-\x1f\x7f]/g, '').trim();
      if (!value) return denied('name-required');
      effects.push({kind: 'name', value});
    }
    if (beat.action === 'incident' && p.incident === 'pending') {
      p.incident = 'shown';
      effects.push({kind: 'incident', id: 'first-lesson:' + ctx.characterId});
    }
    if (beat.kind === 'performance' && beat.action !== 'incident') effects.push({kind: 'performance', cue: beat.cue});
    if (beat.action === 'tip-block' || beat.action === 'stop-block') effects.push({kind: beat.action});
    if (beat.action === 'read-prior') beat.entries.forEach(key => { p.slips[key].read = true; });
    if (beat.id === 'line:choice-deferred') p.active = '';
    if (id === 'M-20' && ['line:787','line:789','line:791'].includes(beat.id)) p.letters['M-18'].received = true;
    if (beat.action === 'finish-berth-work' && !w.outcome) {
      w.outcome = {branch: p.branch, owner: ctx.characterId, day: count(ctx.day)};
      w.revision++;
      effects.push({kind: 'berth-settled', branch: p.branch});
    }
    if (id==='landing' && !next && row.answers['choice:walk'])
      effects.push({kind:'harbour-walk',together:row.answers['choice:walk']==='together'});
    row.cursor = next;
    if (!row.cursor && p.active) finish(p, id);
  }

  function award(state, shared, ctx, event) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!validOwner(p, ctx) || !ctx.isMain || !p.accepted ||
        event?.characterId !== ctx.characterId || !awardKey(event.id)) return denied('unverified-award');
    if (Object.values(p.slips).some(slip => slip.eventId === event.id)) return denied('already-recorded');
    const region = event.region;
    const title = event.kind === 'title' && region === 8 && marks(p) === 7;
    const mark = event.kind === 'mark' && region >= 1 && region <= 7 && region === marks(p) + 1;
    if (!title && !mark) return denied('ineligible-award');
    const id = slips[region - 1];
    if (has(p.slips, id)) return denied('already-recorded');
    p.slips[id] = {eventId: event.id, day: count(event.day), read: false, visited: false};
    if (region === 7) p.letters['M-18'] = {delivered: true, opened: false, reply: '', received: false, day: count(event.day)};
    return success(p, w, ctx, title ? [{kind: 'campaign-title', eventId: event.id}] : []);
  }

  function journal(state, ctx) {
    const p = normalize(state);
    if (!validOwner(p, ctx) || !ctx.isMain) return {entries: [], nextMeeting: null, people: null};
    const title = has(p.slips, 'M-19');
    const nextRegion = marks(p) + 1;
    // Keep the oldest unread memory bookmarked without hiding a current visit.
    const archived = id => !!p.branch || slips.slice(slips.indexOf(id) + 1).some(key => p.slips[key]);
    const waiting = id => p.slips[id] && !p.slips[id].visited;
    const contact = id => id ? {id, region: slips.indexOf(id) + 1, tracked: p.personalTrack,
      historical: archived(id), location: copy.road[slips.indexOf(id) + 8][1]} : null;
    const endId = p.branch === 'A' ? 'M-22' : 'M-23';
    const pending = ['M-20','M-21',endId,endId + '-return','M-24'].find(id => !p.completed[id]);
    return {
      entries: slips.flatMap((id, i) => {
        const item = p.slips[id];
        if (!item) return [];
        const updated = item.visited && (i !== 7 || p.letters['M-18']?.opened);
        return [{id, day: item.day, read: item.read, historical: item.visited || archived(id), location: copy.road[i + 8][1],
          label: p.branch ? 'From the road book' : '', text: render(updated ? copy.ledger[ledgerLines[i]] : slipText(i), ctx)}];
      }),
      nextMeeting: p.accepted && !title ? {region: nextRegion, town: towns[nextRegion - 1][0], meeting: ctx.meeting || null, tracked: p.meetingTrack} : null,
      people: contact(slips.find(id => waiting(id) && (!archived(id) || !p.slips[id].read))),
      visit: contact(slips.find(id => waiting(id) && !archived(id))),
      ending: title && pending ? {id: pending, label: pending === 'M-20' ? 'Call at the berth' : 'Finish our visit'} : null,
      outcome: p.branch && p.completed[endId + '-return'] ? render(copy.ledger[p.branch === 'A' ? 998 : 1060], ctx) : null,
      letter: p.letters['M-18']?.opened ? [711,713,715].map(n => copy.main[n]?.[0]?.[1]).filter(Boolean) : null
    };
  }

  function journalAction(state, shared, ctx, move) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!ctx?.isMain || !validOwner(p, ctx) || move?.revision !== p.revision) return denied('stale');
    if (move.action === 'read' && has(p.slips, move.id)) p.slips[move.id].read = true;
    else if (move.action === 'track-people') p.personalTrack = !p.personalTrack;
    else if (move.action === 'track-meeting') p.meetingTrack = !p.meetingTrack;
    else if (move.action === 'open-letter' && p.letters['M-18']?.delivered) p.letters['M-18'].opened = true;
    else return denied('unavailable');
    return success(p, w, ctx);
  }

  function historical(state, ctx, id) {
    const p = normalize(state);
    const index = slips.indexOf(id);
    if (!ctx?.isMain || !validOwner(p,ctx) || index < 0 || !p.slips[id]?.read) return null;
    const entry = journal(p,ctx).entries.find(item => item.id === id);
    if (index !== 7 && !canReadPrivate(p,index + 1)) return {...entry,beats:[]};
    const row = {cursor:'',answers:{},variant:{acquainted:!!p.completed['M-08'],returning:false}};
    const lines = bodyFor(p,normalizeWorld(),{...ctx,region:index+1},id,row)
      .filter(beat => ['line','letter'].includes(beat.kind) && !beat.id.startsWith('line:reply-'));
    return {...entry,beats:lines.map(beat => ({speaker:beat.speaker,text:render(beat.text,ctx)}))};
  }
  function next(state, shared, ctx) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!validOwner(p, ctx)) return {scenes: [], objective: null};
    const scenes = order.filter(id => available(p, w, ctx, id));
    const book = journal(p, ctx);
    let objective = null;
    if (ctx.isMain) {
      if (book.ending) objective = book.ending.id==='M-24' ? {region:1,place:'practice',label:'Return to Odalys in Tallyport'} : {region: 1, place: 'berth', ...book.ending};
      else if (book.nextMeeting) objective = {...book.nextMeeting,
        place:book.nextMeeting.region === 8 ? 'coliseum' : 'practice-yard',
        tournament:true, label:'Next ' + competition.tournamentName(book.nextMeeting.region, true)};
      else if (!p.heardOffer) objective = {region: 1, place: 'practice', label: 'Talk with Odalys in Tallyport'};
    }
    return {scenes, active: scenes.includes(p.active) ? p.active : null, objective, people:book.people || null, visit:book.visit || null,
      accepted: !!ctx.isMain && p.accepted, marks: ctx.isMain ? marks(p) : 0};
  }

  function lesson(state, ctx, id) {
    const p = normalize(state);
    if (!validOwner(p, ctx)) return null;
    const row = p.scenes[p.active];
    if (id === 'L1' && (p.active !== 'M-04' || row?.cursor !== 'action:121' || ctx.place !== 'ship')) return null;
    if (id === 'L2-assigned' && (!ctx.isMain || p.active !== 'M-05' || row?.cursor !== 'action:172' ||
        !at(ctx, 1, 'practice', 'monastery', 'practice-yard'))) return null;
    if (id === 'L2-assist' && (!ctx.isMain || p.active !== 'M-07' || row?.cursor !== 'action:assist' ||
        !at(ctx, 1, 'practice', 'monastery', 'practice-yard'))) return null;
    if (id === 'L3' && ctx.isMain && !p.heardOffer) return null;
    const data = lessons().view(id, p.drafts[id], p.deckPassed);
    return data ? {...data, revision: p.revision} : null;
  }

  function submitLesson(state, shared, ctx, move, runSelect) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!move || move.revision !== p.revision || !lesson(p, ctx, move.id)) return denied('stale');
    const id = move.id;
    const result = lessons().submit(id, p.drafts[id], move, runSelect, p.deckPassed);
    if (!result.ok) return denied(result.reason);
    p.drafts[id] = result.draft;
    const effects = [];
    if (result.passed && id === 'L2-assist') p.scenes['M-07'].cursor = 'action:tip';
    if (result.passed && id === 'L1') {
      p.deckPassed = true;
      p.scenes['M-04'].cursor = 'line:123';
      effects.push({kind: 'deck-practice-passed'});
    }
    if (result.passed && (id === 'L2' || id === 'L2-assigned') && !p.firstPractice) {
      p.firstPractice = true;
      effects.push({kind: 'first-practice-passed'});
    }
    if (result.passed && id === 'L2-assigned') {
      finish(p, 'M-05');
      if (!p.incident) p.incident = 'pending';
    }
    return {...success(p, w, ctx, effects), feedback: result.feedback, passed: !!result.passed, rows: result.rows};
  }

  function town(state, shared, ctx, actor) {
    const p = normalize(state);
    if (!validOwner(p, ctx)) return null;
    const module = typeof PilgrimageCampaignTowns === 'undefined' ? require('./pilgrimage_campaign_towns') : PilgrimageCampaignTowns;
    return module.greeting(p, normalizeWorld(shared), ctx, actor);
  }

  function townAction(state, shared, ctx, move) {
    const p = normalize(state);
    const w = normalizeWorld(shared);
    if (!validOwner(p, ctx) || move?.revision !== p.revision) return denied('stale');
    const input = town(p, w, ctx, move.actor);
    if (!input || input.key !== move.key) return denied('unavailable');
    if (move.choice && !input.choices.some(choice => choice.id === move.choice)) return denied('unavailable');
    const effects = [];
    p.townSeen[input.key] = true;
    const reply = input.choices.find(choice => choice.id === move.choice)?.reply;
    if (reply) effects.push({kind:'town-reply',reply});
    return success(p, w, ctx, effects);
  }

  function memory(state, ctx) {
    const p = normalize(state);
    if (!validOwner(p, ctx) || !ctx.isMain || p.incident !== 'shown') return null;
    return lessons().memory(marks(p));
  }

  function guidance(state,ctx,input) {
    const p = normalize(state);
    if (!validOwner(p,ctx) || (ctx.isMain && !p.heardOffer && input?.stage !== 'practice')) return null;
    return lessons().guidance(ctx.isMain,input);
  }

  return {normalize, normalizeWorld, next, open, view, advance, close, award,
    journal, journalAction, historical, lesson, submitLesson, memory, guidance, town, townAction};
})();
if (typeof module !== 'undefined') module.exports = PilgrimageCampaign;
