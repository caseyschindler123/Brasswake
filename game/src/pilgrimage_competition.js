/* Tournament rules. Mutations operate on a disposable save draft. */
const PilgrimageCompetition = (() => {
  const Calendar = typeof WorldCalendar === 'undefined' ? require('./world_calendar.js') : WorldCalendar;
  const Transaction = typeof WorldTransaction === 'undefined' ? require('./world_transaction.js') : WorldTransaction;
  const DojoData = typeof Dojo === 'undefined' ? require('./dojo.js') : Dojo;
  const dates = [2, 5, 8];
  const tournamentName = (region, inSentence = false) =>
    region === 8 ? 'Grand Tournament' : inSentence ? 'tournament' : 'Tournament';
  const regions = [1, 2, 3, 4, 5, 6, 7, 8];
  const roster = [
    [
      ['davy', 'Davy Pruitt', 'heavy', 'Davy plants both feet before he swings. Move past his shoulder while he turns.'],
      ['ines', 'Ines Marlowe', 'orbit', 'Ines moves in a wide circle between shots. Cut across the middle to catch her.'],
      ['hesper', 'Hesper Coyle', 'press', 'Hesper moves in quickly. Leave yourself space to get away from the rail.']
    ],
    [
      ['fen', 'Fen Abbot', 'reach', 'Fen has a long reach with his staff. Stay back until he finishes his first attack.'],
      ['tad', 'Tad Mossop', 'mend', 'Tad heals early. Move closer while he’s healing.'],
      ['pell', 'Pell Rushing', 'sweep', 'Pell sweeps his staff across the ground when you run straight at him. Approach from the side.']
    ],
    [
      ['clara', 'Clara Penn', 'aim', 'Clara needs time to aim a powerful shot. Move sideways while she draws her bow.'],
      ['polly', 'Polly Fairweather', 'spark', 'Polly backs away after casting a few spells. Save some energy to catch up with her.'],
      ['sela', 'Sela Marrow', 'guard', 'Sela blocks before she attacks. Wait for her hands to drop before you strike.']
    ],
    [
      ['hob', 'Hob Wheatley', 'shield', 'Hob moves forward behind his shield. Get around the side before you attack.'],
      ['rosa', 'Rosa Benn', 'switch', 'Rosa switches from her bow to a quick attack at close range. Move in and out to make her switch twice.'],
      ['gus', 'Gus Harrow', 'charge', 'Gus charges in a straight line. Step sideways before he reaches you.']
    ],
    [
      ['cass', 'Cass Ferrow', 'counter', 'Cass takes a hit so he can strike back harder. Get out of reach as soon as you hit him.'],
      ['kit', 'Kit Spindle', 'retreat', 'Kit backs off to heal and then crosses the ring. Keep a clear path to the middle.'],
      ['ness', 'Ness Corrigan', 'pace', 'Ness stops suddenly to tempt you into attacking. Save some stamina for when she starts moving again.']
    ],
    [
      ['lorne', 'Lorne Vey', 'pin', 'Lorne tries to trap you at the edge of the ring. Approach him at an angle.'],
      ['silla', 'Silla Grey', 'feint', 'Silla pretends to attack and then steps back. Wait until she moves in again.'],
      ['aurel', 'Aurel Dunn', 'center', 'Aurel holds the middle and heals when he has room. Draw him to the edge and take his place.']
    ],
    [
      ['britta', 'Britta Lund', 'burst', 'Britta strikes several times at close range. Step sideways before the second hit.'],
      ['ivo', 'Ivo Strand', 'kite', 'Ivo runs around the outside of the ring. Hold your ground and watch where he turns.'],
      ['signe', 'Signe Vale', 'quick', 'Signe recovers quickly after a strike with her short blade. Watch her closely before you move back in.']
    ],
    [
      ['wick', 'Granny Wick', 'tempo', 'Granny Wick changes speed when you match her pace. Save some energy for fighting up close.'],
      ['pip', 'Pip Lowell', 'punish', 'Pip waits until you stop to heal before he attacks. Move away first or get him to attack early.'],
      ['sorrel', 'Sorrel Ashby', 'turn', 'Sorrel backs away to recover, then turns on anyone who follows. Wait until she turns before you use your strongest attack.']
    ]
  ];
  // Spoken lines from ARENAS. Bind returning calls to opponents when draws change.
  const calls = {
    "davy": {
      "entry": "I’ve been working the early shift at the docks for six weeks. If I win today, I get to switch shifts.",
      "again": "Someone’s covering my shift, so I’ve got time for another fight.",
      "win": "You got past me. Good fight.",
      "loss": "I have to stand still to swing that hard. Next time, try slipping past my shoulder."
    },
    "ines": {
      "entry": "My aunt’s here to watch. She’s the one in the red scarf.",
      "again": "I’ve been practising my shots since we last met.",
      "win": "Well done. I heard my aunt cheering for you too.",
      "loss": "You followed me all the way around the ring. Try cutting across the middle next time."
    },
    "hesper": {
      "entry": "If either of us asks to stop, we stop right away. Is that clear?",
      "again": "Are you ready to start?",
      "win": "[Player] has earned the first mark here in Tallyport. The next tournament is in Brackwater.",
      "loss": "Let me check your wrist. Can you move it? Good. Come and practise with me before you enter again."
    },
    "fen": {
      "entry": "I checked these boards this morning. The one by the rail sounds hollow, but it’s safe.",
      "again": "I’ve checked the boards. We’re ready.",
      "win": "You got past the end of my staff. Nicely done.",
      "loss": "Wait until I’ve swung the staff before you come any closer."
    },
    "tad": {
      "entry": "I’ve put that frog back in the water. I’m ready now.",
      "again": "The field’s clear. Shall we start?",
      "win": "I couldn’t get my healing draught open in time.",
      "loss": "When you backed off, I had time to drink my healing draught."
    },
    "pell": {
      "entry": "Let’s both wait for the bell before we move.",
      "again": "Ready when you are.",
      "win": "[player] has earned the second mark in Brackwater and can enter the tournament in Haverly.",
      "loss": "You were still moving when you tried to hit me. Get your footing first and try again."
    },
    "clara": {
      "entry": "I’m trying a new bow today. The man who made it came to watch.",
      "again": "I’m getting used to this bow now.",
      "win": "I couldn’t get a clear shot at you. Well done.",
      "loss": "You stood still long enough for me to draw the bow all the way back."
    },
    "polly": {
      "entry": "I’ve been knitting while I waited. I’m glad it’s our turn.",
      "again": "I’m ready to start.",
      "win": "I thought I’d got away from you. You caught up fast.",
      "loss": "You sounded tired by the end. Save a little energy for when I turn back."
    },
    "sela": {
      "entry": "My students are watching today. They’ve been asking how I defend myself up close.",
      "again": "Watch your step. They’ve moved the chalk line.",
      "win": "[player] has earned the third mark in Haverly. Four Fords is next.",
      "loss": "You tried to finish the fight too quickly. Give yourself time to recover between attacks."
    },
    "hob": {
      "entry": "My leg’s a little stiff from the ride over, but I’m fine to fight.",
      "again": "I walked here today. My legs feel fine.",
      "win": "I lost sight of you behind my shield.",
      "loss": "You hit the shield hard. Try moving around it next time."
    },
    "rosa": {
      "entry": "My mother’s come to watch us. Can you give me a moment to wave to her?",
      "again": "I’m ready. Let’s get started.",
      "win": "I couldn’t switch weapons fast enough to catch you.",
      "loss": "You got past my bow. Next time, watch what I’m doing with my other hand."
    },
    "gus": {
      "entry": "Are you ready?",
      "again": "I’ll put your coat beside mine.",
      "win": "[player] has earned the fourth mark at Four Fords and can compete in Cinderwick.",
      "loss": "You can change direction faster than I can. Try stepping to the side when I come at you."
    },
    "cass": {
      "entry": "Is there still soot on my cheek? I came straight from work.",
      "again": "I had time to wash up before I came over.",
      "win": "That last hit caught me in the ribs. Well done.",
      "loss": "I was waiting for you to try a second hit. Try stepping back after the first one."
    },
    "kit": {
      "entry": "Sorry I’m late. Give me a minute to lace up my shoes.",
      "again": "I’m ready this time.",
      "win": "You caught me just before I could get away.",
      "loss": "I had time to heal before you reached me. Try going straight across the ring."
    },
    "ness": {
      "entry": "I was up most of the night fixing a cracked chimney. I’m glad to get outside for a bit.",
      "again": "I’ve got the whole afternoon free.",
      "win": "You’ve earned the fifth mark, [player]. Your next tournament is in Kell.",
      "loss": "You don’t have to attack every time I stop. Wait until you’re sure you can reach me."
    },
    "lorne": {
      "entry": "I grew up here and I still have trouble hearing the bell over the echoes. I watch the flags.",
      "again": "I’ll watch the flags for the start.",
      "win": "You got close enough that my bow blocked my view.",
      "loss": "If I back you up against the edge, try getting past me on the side where I hold my bow."
    },
    "silla": {
      "entry": "I can see your reflection in the wall behind you. Can we move over a step?",
      "again": "I can see you clearly from here.",
      "win": "You waited for me to come back in. That worked well.",
      "loss": "You followed me when I stepped back. That’s when I turned to hit you."
    },
    "aurel": {
      "entry": "Can you see the flag on the left now?",
      "again": "It’s good to have you back.",
      "win": "[Player] has earned the sixth mark in Kell and can enter the tournament in Highwatch.",
      "loss": "Once I had the middle of the ring, I had room to heal. Would you like to try taking the middle in practice?"
    },
    "britta": {
      "entry": "I had to borrow gloves today. Mine shrank when I dried them by the stove.",
      "again": "I’ve got gloves that fit now.",
      "win": "I couldn’t land that last hit. You moved just in time.",
      "loss": "I had to turn all the way around to catch you. You nearly got away."
    },
    "ivo": {
      "entry": "My brothers are watching from the slope. They’ve both come a long way to be here.",
      "again": "I’d like to see how you handle my turns this time.",
      "win": "I need to sit down for a minute and catch my breath.",
      "loss": "You let me choose where we’d fight. Next time, make me come to you."
    },
    "signe": {
      "entry": "Stay here with me until they finish clearing the snow. You’ll want to keep your fingers warm for the fight.",
      "again": "Let me know when you’re warm enough to start.",
      "win": "[Player] has earned all seven marks and can enter the Grand Tournament at Aldermoot.",
      "loss": "You’ve still got your first six marks. Have something hot to eat, then we can talk about what to practise."
    },
    "wick": {
      "entry": "See that dark stripe on the wall? That’s where the seats used to end. My husband and I met here. We sat up there together for thirty years.",
      "again": "I’ve saved us two seats upstairs for later.",
      "win": "Watch a fight from the top row when you get a chance. It’s easier to see where each fighter can turn.",
      "loss": "Come and sit with me when you’re ready. We can watch the next fight together."
    },
    "pip": {
      "entry": "My father keeps a copy of every result. I’m taking this one home to him myself.",
      "again": "I’ll leave the paper with the clerk this time.",
      "win": "Sorrel Ashby has won the other semi-final. We’ll take a short break before the final.",
      "loss": "I’m through to the final. I can’t wait to tell my father."
    },
    "sorrel": {
      "entry": "I was hoping we’d both make it to the final. I’m glad you’re here.",
      "again": "Whenever you’re ready.",
      "win": "[Player] is the Grand Champion at Aldermoot!",
      "loss": "Sorrel Ashby is the Grand Champion at Aldermoot!"
    }
  };
  const usher = {
    "question": "Whose name would you like me to sew inside your sleeve? It can be anyone who helped you get here.",
    "reason": "My sister used to work extra shifts so I could train. I wear her name to thank her for making that possible.",
    "choices": [
      {
        "id": "tamsin",
        "label": "Tamsin.",
        "answer": "How does she spell it?"
      },
      {
        "id": "odalys",
        "label": "Odalys.",
        "answer": "She taught me too. I’ve got her name in my sleeve."
      },
      {
        "id": "private",
        "label": "I’d like to keep that to myself.",
        "answer": "Of course. Here’s the needle if you’d rather do it yourself."
      }
    ]
  };
  const firstCalls = [
    "Welcome to the harbour ring. Please stay seated if you’re watching from a boat.",
    "The last ferry will wait until the tournament is over.",
    "There’s a nest near the east edge of the field, so we’ve moved the line in a yard. Please stay inside the chalk.",
    "The drummers are on the boats. Listen for the bell before you start fighting.",
    "The smiths are on their meal break. Please pass the tray along so everyone has time to eat.",
    "The bell echoes off these walls. If you’re unsure when to start, watch the flags.",
    "If you’ve just arrived from the valley, take a moment to rest. There’s hot broth in the passage.",
    "We’ve checked all eight books. Please leave room for the families coming up from the landing."
  ];
  const firstMeeting = "I’m Sorrel. I wanted to say hello before the crowd gets too loud.";
  const firstRematch = "I’m glad you came back. I’ve been looking forward to fighting you again.";
  const opponents = Object.fromEntries(roster.flatMap((row, index) => row.map(([id, name, style, study], order) => {
    const region = index + 1;
    const existing = [DojoData.MASTERS[index], ...DojoData.STUDENTS(region), ...DojoData.TRAVEL, DojoData.RIVAL]
      .find(actor => actor.name === name);
    return [id, { id, name, style, study, region, master: region !== 8 && order === 2,
      pt: existing?.pt ?? null, dojoStudentIndex: existing?.dojoStudentIndex }];
  })));
  const finalistPlaceholder = 'Winner of Ashby and Vane';
  const otherQuarterfinals = [
    ['Pip Lowell', 'Finch Tolley', 'Pip Lowell'],
    ['Sorrel Ashby', 'Nell Sparrow', 'Sorrel Ashby'],
    ['Corra Vane', 'Brick Dorran', 'Corra Vane']
  ];
  const known = Object.keys(opponents);
  const validRegion = region => regions.includes(region);
  const nonnegative = n => Number.isSafeInteger(n) && n >= 0;
  const validId = id => typeof id === 'string' && /^[\w:.-]{1,256}$/.test(id) &&
    !Object.hasOwn(Object.prototype, id) && id !== 'prototype';
  const validDay = day => Calendar.phaseStart(day, 'day') !== null;
  const copy = v => v == null ? null : structuredClone(v);
  const map = (value, keys, check) => Object.fromEntries(keys
    .filter(key => Object.hasOwn(value || {}, key) && check(value[key], key)).map(key => [key, copy(value[key])]));
  const increment = state => { state.revision++; };
  const venueName = region => DojoData.TOWN[region - 1];
  const fighter = id => Object.hasOwn(opponents, id) ? { ...opponents[id] } : null;
  const markCount = personal => regions.slice(0, 7).filter(region => personal.marks[region]).length;
  const nextVenue = personal => regions.find(region => region === 8 ? !personal.title : !personal.marks[region]) ?? null;
  const progressRegion = personal => personal.draw?.region ||
    regions.find(region => personal.pendingAwards[region]) || nextVenue(personal);
  const validOrder = (order, region) => {
    const expected = roster[region - 1].map(([id]) => id);
    if (!Array.isArray(order) || order.length !== expected.length || !expected.every(id => order.includes(id))) return false;
    return region === 8 ? expected.every((id, index) => order[index] === id) : order[2] === expected[2];
  };
  function normalizeDraw(draw) {
    if (!draw || !validId(draw.entrantId) || !validRegion(draw.region) || !nonnegative(draw.serial) || !draw.serial ||
      !nonnegative(draw.round) || draw.round > 2 || !validOrder(draw.order, draw.region) || !validDay(draw.day)) return null;
    return { entrantId: draw.entrantId, region: draw.region, serial: draw.serial, round: draw.round,
      order: draw.order.slice(), day: draw.day, ready: draw.ready === true, appeared: draw.appeared === true };
  }
  function normalizeEvent(raw, region) {
    if (!raw || typeof raw.id !== 'string' || !/^meeting:[\w:.-]{1,310}$/.test(raw.id) ||
      !validId(raw.entrantId) || raw.region !== Number(region) ||
      !validRegion(raw.region) || !['win', 'loss', 'yield', 'withdraw', 'tie'].includes(raw.outcome) ||
      !validDay(raw.day) || !nonnegative(raw.round) || raw.round > 2 ||
      fighter(raw.opponentId)?.region !== raw.region) return null;
    const kind = raw.outcome === 'win' && raw.round === 2 ? (raw.region === 8 ? 'title' : 'mark') : 'bout';
    return { id: raw.id, entrantId: raw.entrantId, characterId: raw.entrantId, kind, region: raw.region,
      day: raw.day, round: raw.round, opponentId: raw.opponentId, outcome: raw.outcome };
  }
  const validAward = (raw, region) => raw?.outcome === 'win' && raw.round === 2 && !!normalizeEvent(raw, region);
  const customChoices = ['tamsin', 'odalys', 'private'];

  function eligibleBracket(player) {
    const b = player?.djb;
    if (player?.v !== 8 || !b || !validRegion(b.r) || b.out !== 0 || !nonnegative(b.round) || b.round >= 4 ||
      !Number.isSafeInteger(b.trav) || b.trav !== (b.r + 1) % DojoData.TRAVEL.length ||
      !Array.isArray(b.seats) || b.seats.length !== 16 || !Array.isArray(b.wins) || b.wins.length !== 4) return false;
    const students = DojoData.STUDENTS(b.r);
    const named = { 1: students[0].name, 2: DojoData.TRAVEL[b.trav].name, 4: students[1].name, 8: DojoData.RIVAL.name };
    if (b.seats[0]?.me !== 1 || typeof b.seats[0]?.n !== 'string' || !b.seats[0].n) return false;
    const fillers = [];
    for (let seat = 1; seat < 16; seat++) {
      const entry = b.seats[seat];
      if (!entry || entry.me) return false;
      if (named[seat]) {
        if (entry.n !== named[seat]) return false;
      } else {
        if (!DojoData.FILL.includes(entry.n) || fillers.includes(entry.n)) return false;
        fillers.push(entry.n);
      }
    }
    let alive = b.seats.map((_, index) => index);
    for (const matches of b.wins) {
      if (!Array.isArray(matches) || matches.length !== alive.length / 2) return false;
      const next = [];
      for (const [index, match] of matches.entries()) {
        const a = alive[index * 2], c = alive[index * 2 + 1];
        if (!Array.isArray(match) || match.length !== 3 || match[0] !== a || match[1] !== c ||
          (a === 0 ? match[2] !== null : match[2] !== a && match[2] !== c)) return false;
        next.push(a === 0 ? 0 : match[2]);
      }
      alive = next;
    }
    return true;
  }
  function captureLegacy(player) {
    if (!player) return null;
    return {
      sourceVersion: player.v ?? null, dojo: copy(player.dj), marks: copy(player.boss),
      title: player.won || null, bracket: copy(player.djb), refund: eligibleBracket(player) ? DojoData.bracketFee(player.djb.r) : 0,
      refundApplied: false
    };
  }
  function normalize(raw, legacyPlayer) {
    const personal = raw?.v === 1 ? raw : {};
    const marks = map(personal.marks, regions.slice(0, 7), validAward);
    const title = validAward(personal.title, 8) ? normalizeEvent(personal.title, 8) : null;
    const draw = normalizeDraw(personal.draw);
    const pendingAwards = map(personal.pendingAwards, regions, (value, region) =>
      value === true && !!(region === 8 ? title : marks[region]));
    return {
      v: 1, revision: nonnegative(personal.revision) ? personal.revision : 0,
      serial: Math.max(draw?.serial ?? 0, nonnegative(personal.serial) ? personal.serial : 0),
      draw, marks, title, pendingAwards,
      attempts: map(personal.attempts, regions, n => nonnegative(n) && n > 0),
      blocked: map(personal.blocked, regions, validDay),
      seen: map(personal.seen, known, n => nonnegative(n) && n > 0),
      custom: customChoices.includes(personal.custom) ? personal.custom : null,
      reminder: validRegion(personal.reminder) ? personal.reminder : null,
      latest: normalizeEvent(personal.latest, personal.latest?.region),
      legacy: Object.hasOwn(personal, 'legacy') ? copy(personal.legacy) : captureLegacy(legacyPlayer)
    };
  }
  // The caller writes actor and personal in the same conversion transaction.
  function applyLegacyRefund(personal, actor) {
    const legacy = personal?.legacy;
    if (!legacy?.refund || legacy.refundApplied || legacy.sourceVersion !== 8 ||
      !eligibleBracket({ ...actor, v: legacy.sourceVersion, djb: legacy.bracket }) ||
      legacy.refund !== DojoData.bracketFee(legacy.bracket.r) ||
      !nonnegative(actor.gold) || !Number.isSafeInteger(actor.gold + legacy.refund)) return 0;
    actor.gold += legacy.refund;
    legacy.refundApplied = true;
    return legacy.refund;
  }
  function normalizeWorld(raw) {
    return { v: 1,
      results: map(raw?.results, regions, (value, region) => !!normalizeEvent(value, region)),
      titles: map(raw?.titles, Object.keys(raw?.titles || {}).filter(validId),
        (value, key) => value?.entrantId === key && validAward(value, 8))
    };
  }

  const date = day => {
    const atMs = Calendar.phaseStart(day, 'day');
    if (atMs === null) return null;
    const { season, year, day: number } = Calendar.snapshot({ elapsedMs: atMs });
    return { season, year, day: number, absoluteDay: day, atMs };
  };
  function meeting(calendar, blockedDay = null) {
    const now = Calendar.snapshot(calendar);
    const meetingDay = dates.includes(now.day);
    const opens = meetingDay ? Calendar.phaseStart(now.absoluteDay, 'day') : null;
    const closes = meetingDay ? Calendar.phaseStart(now.absoluteDay, 'dusk') : null;
    const open = opens !== null && closes !== null && now.elapsedMs >= opens && now.elapsedMs < closes;
    const unavailable = nonnegative(blockedDay) && now.absoluteDay <= blockedDay;
    const eligible = open && !unavailable;
    let next = null;
    const firstDay = Math.max(now.absoluteDay, unavailable ? blockedDay + 1 : 0);
    for (let day = firstDay; day <= firstDay + 10; day++) {
      if (!dates.includes(day % 10 + 1)) continue;
      const entry = date(day);
      if (entry && entry.atMs > now.elapsedMs) { next = entry; break; }
    }
    const untilMs = eligible ? closes - now.elapsedMs : next ? next.atMs - now.elapsedMs : null;
    const preparing = !open && meetingDay && now.phase === 'dawn' && now.elapsedMs < opens;
    const dispersing = meetingDay && now.phase === 'dusk';
    return { now, open, eligible, opens, closes, next, untilMs,
      phase: open ? 'meeting' : preparing ? 'preparing' : dispersing ? 'dispersing' : 'quiet' };
  }
  function championshipSlate(draw) {
    const throughSemi = draw.round === 2;
    return {
      rounds: [
        [[null, 'Granny Wick', draw.round > 0 ? 'entrant' : null], ...otherQuarterfinals].map(match => match.slice()),
        [[draw.round > 0 ? 'entrant' : 'Quarter-final winner', 'Pip Lowell', throughSemi ? 'entrant' : null],
          ['Sorrel Ashby', 'Corra Vane', throughSemi ? 'Sorrel Ashby' : null]],
        [[throughSemi ? 'entrant' : 'Semi-final winner', throughSemi ? 'Sorrel Ashby' : finalistPlaceholder, null]]
      ]
    };
  }
  function slate(personal) {
    const draw = personal.draw;
    if (!draw) return null;
    const opponent = fighter(draw.order[draw.round]);
    const disclosed = draw.region === 8 ? draw.order.slice(0, draw.round + 1) : draw.order.slice();
    return { region: draw.region, serial: draw.serial, round: draw.round, registeredDay: draw.day, ready: draw.ready,
      opponent, order: disclosed.map(fighter), visits: personal.seen[opponent.id] ?? 0,
      bracket: draw.region === 8 ? championshipSlate(draw) : null };
  }
  function owned(personal, context) {
    return context.main === true && validId(context.entrantId) &&
      (!personal.draw || personal.draw.entrantId === context.entrantId);
  }
  function performance(personal,context,status,draw,award) {
    const event=award || personal.latest;
    const result=event?.region===context.region && event.entrantId===context.entrantId &&
      ['win','loss'].includes(event.outcome) && (status==='award' || status==='settlement' ||
        (status==='resume' && event.outcome==='win' && event.round+1===draw.round));
    const report=result && calls[event.opponentId]?.[event.outcome]?.replace(/\[player\]/gi,()=>context.name || 'The challenger');
    if (status!=='resume') return {report};
    const id=draw.opponent.id, speech=calls[id];
    const returning=draw.visits>(personal.draw.appeared?1:0);
    const entry=id==='sorrel' && !returning && !context.acquainted ? firstMeeting :
      id==='sorrel' && returning && draw.visits===(personal.draw.appeared?2:1) ? firstRematch :
      returning?speech.again:speech.entry;
    const first=context.region===1 && draw.round===0;
    return {report,entry,caller:!draw.round && !returning?firstCalls[context.region-1]:null,
      custom:first && !personal.custom?usher:null,
      answer:first && usher.choices.find(item=>item.id===personal.custom)?.answer};
  }
  function board(personal, context) {
    const { region, calendar } = context;
    if (!validRegion(region)) return null;
    const next = nextVenue(personal);
    const timing = meeting(calendar, personal.blocked[region]);
    const draw = owned(personal, context) ? slate(personal) : null;
    const award = owned(personal, context) && personal.pendingAwards[region]
      ? copy(region === 8 ? personal.title : personal.marks[region]) : null;
    let status;
    if (!owned(personal, context)) status = 'support';
    else if (award) status = 'award';
    else if (draw) status = draw.region === region ? 'resume' : 'elsewhere';
    else if (region === 8 ? personal.title : personal.marks[region]) status = 'complete';
    else if (!context.openingLesson) status = 'lesson';
    else if (!context.accepted) status = 'invitation';
    else if (next !== region) status = 'qualification';
    else if (personal.blocked[region] >= timing.now.absoluteDay) status = 'settlement';
    else status = timing.eligible ? 'eligible' : 'closed';
    return { status, region, venue: venueName(region), meeting: timing, marks: markCount(personal),
      dialogue:owned(personal,context)?performance(personal,context,status,draw,award):null,
      nextVenue: next, nextMeeting: next ? meeting(calendar, personal.blocked[next]) : null,
      draw, opponent: draw?.opponent ?? null, award, latest: owned(personal, context) ? copy(personal.latest) : null,
      reminder: personal.reminder ? { region: personal.reminder, meeting: meeting(calendar, personal.blocked[personal.reminder]) } : null };
  }
  function enter(personal, context) {
    if (board(personal, context)?.status !== 'eligible') return false;
    const { region, calendar, entrantId } = context;
    const attempt = (personal.attempts[region] ?? 0) + 1;
    const order = roster[region - 1].map(([id]) => id);
    if (region !== 8 && attempt % 2 === 0) [order[0], order[1]] = [order[1], order[0]];
    personal.attempts[region] = attempt;
    personal.draw = { entrantId, region, serial: ++personal.serial, round: 0, order,
      day: Calendar.snapshot(calendar).absoluteDay, ready: false, appeared: false };
    increment(personal);
    return true;
  }
  function remind(personal, context) {
    if (!owned(personal, context) || !validRegion(context.region) || personal.reminder === context.region) return false;
    personal.reminder = context.region;
    increment(personal);
    return true;
  }
  function finishAward(personal, context) {
    if (board(personal, context)?.status !== 'award') return false;
    delete personal.pendingAwards[context.region];
    increment(personal);
    return true;
  }
  function recordCustom(personal, context, choice) {
    if (!owned(personal, context) || personal.draw?.region !== context.region ||
      personal.custom || !customChoices.includes(choice)) return false;
    personal.custom = choice;
    increment(personal);
    return true;
  }
  function readyBell(personal, context) {
    if (board(personal, context)?.status !== 'resume') return false;
    if (!personal.draw.ready) {
      personal.draw.ready = true;
      increment(personal);
    }
    return true;
  }
  function noteAppearance(personal, context, id) {
    if (!owned(personal, context) || personal.draw?.region !== context.region ||
      personal.draw.order[personal.draw.round] !== id) return false;
    if (personal.draw.appeared) return false;
    personal.draw.appeared = true;
    personal.seen[id] = (personal.seen[id] ?? 0) + 1;
    increment(personal);
    return true;
  }
  function identity(personal, { worldId, entrantId }) {
    const draw = personal.draw;
    if (worldId == null || !draw || draw.entrantId !== entrantId) return null;
    return { worldId, entrantId, region: draw.region, serial: draw.serial, round: draw.round, revision: personal.revision };
  }
  function ticket(personal, context) {
    const owner = identity(personal, context);
    if (!personal.draw?.ready || !owner) return null;
    return Transaction.prepare(owner, {}, outcomeId(owner));
  }
  const outcomeId = ({ entrantId, serial, round, revision }) => `meeting:${entrantId}:${serial}:${round}:${revision}`;
  function eventFor(personal, outcome, calendar) {
    const { entrantId, region, serial, round, order } = personal.draw;
    const day = Calendar.snapshot(calendar).absoluteDay;
    return normalizeEvent({ id: outcomeId({ entrantId, serial, round, revision: personal.revision }),
      entrantId, region, day, round, outcome, opponentId: order[round] }, region);
  }
  function record(personal, shared, event) {
    personal.latest = event;
    if (shared) shared.results[event.region] = copy(event);
  }
  function withdraw(personal, context, shared) {
    if (!owned(personal, context) || !personal.draw || context.confirm !== true) return false;
    const event = eventFor(personal, 'withdraw', context.calendar);
    personal.blocked[event.region] = event.day;
    personal.draw = null;
    record(personal, shared, event);
    increment(personal);
    return true;
  }
  function settleDraft({ personal, shared, calendar }, stamp, result) {
    if (!stamp || !['win', 'loss', 'yield', 'tie'].includes(result)) return null;
    const current = identity(personal, stamp.owner);
    if (!personal.draw?.ready || !current || !Transaction.current(stamp, current) ||
      stamp.outcomeId !== outcomeId(current)) return null;
    const event = eventFor(personal, result, calendar);
    if (!event || !shared) return null;
    record(personal, shared, event);
    const { region, round, entrantId } = event;
    if (result === 'win' && round < 2) {
      personal.draw.round++;
      personal.draw.ready = false;
      personal.draw.appeared = false;
    } else if (result === 'tie') {
      personal.draw.ready = false;
    } else {
      personal.draw = null;
      if (result === 'win') {
        personal.pendingAwards[region] = true;
        if (region === 8) {
          personal.title = copy(event);
          shared.titles[entrantId] = copy(event);
        } else personal.marks[region] = copy(event);
      } else personal.blocked[region] = event.day;
    }
    increment(personal);
    return event;
  }
  function settle({ ticket: stamp, owner, draft, state, write, install, result, award }) {
    if (!stamp || !['win', 'loss', 'yield', 'tie'].includes(result)) return { ok: false, reason: 'rejected' };
    let event = null;
    const response = Transaction.commit({
      ticket: stamp, owner: () => owner() ?? {}, draft, write, install,
      stage(candidate) {
        event = settleDraft(state(candidate), stamp, result);
        return !!event && (event.kind === 'bout' || award?.(candidate, copy(event)) !== false);
      }
    });
    return response.ok ? { ...response, event } : response;
  }

  function exhibition(region, index = 0) {
    if (!validRegion(region) || !nonnegative(index)) return null;
    const row = roster[region - 1];
    const availability = region === 8 ? row.slice(0, 2) : row;
    return fighter(availability[index % availability.length][0]);
  }
  return { normalize, normalizeWorld, applyLegacyRefund, meeting, board, slate, enter, remind, finishAward,
    recordCustom, readyBell, noteAppearance, identity, ticket, withdraw, settleDraft, settle, nextVenue, progressRegion, markCount, venueName, tournamentName,
    fighter, exhibition };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PilgrimageCompetition;
