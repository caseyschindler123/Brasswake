/* Official meeting rules. Mutations operate on a disposable save draft. */
const PilgrimageCompetition = (() => {
  const Calendar = typeof WorldCalendar === 'undefined' ? require('./world_calendar.js') : WorldCalendar;
  const Transaction = typeof WorldTransaction === 'undefined' ? require('./world_transaction.js') : WorldTransaction;
  const DojoData = typeof Dojo === 'undefined' ? require('./dojo.js') : Dojo;
  const dates = [2, 5, 8];
  const regions = [1, 2, 3, 4, 5, 6, 7, 8];
  const roster = [
    [
      ['davy', 'Davy Pruitt', 'heavy', 'He plants both feet to swing. Move past his shoulder.'],
      ['ines', 'Ines Marlowe', 'orbit', 'She circles to regain her footing and shoots when the lane opens. Cut across the middle.'],
      ['hesper', 'Hesper Coyle', 'press', 'She closes quickly. Leave yourself an exit along the rail.']
    ],
    [
      ['fen', 'Fen Abbot', 'reach', 'His staff reaches farther than it looks. Draw out the first thrust.'],
      ['tad', 'Tad Mossop', 'mend', 'He mends small wounds early. Move in while his hands are busy.'],
      ['pell', 'Pell Rushing', 'sweep', 'He sweeps the path of a direct approach. Make him change his aim.']
    ],
    [
      ['clara', 'Clara Penn', 'aim', 'She takes time to prepare a strong shot. Move across her aim.'],
      ['polly', 'Polly Fairweather', 'spark', 'She uses bursts of magic and falls back for breath. Save energy for the chase.'],
      ['sela', 'Sela Marrow', 'guard', 'She closes her guard before she commits. Strike as her hands drop.']
    ],
    [
      ['hob', 'Hob Wheatley', 'shield', 'He advances behind his shield. Get around the rim before striking.'],
      ['rosa', 'Rosa Benn', 'switch', 'She trades her bow for a close strike. Make her switch twice.'],
      ['gus', 'Gus Harrow', 'charge', 'He commits along a straight line. Change direction before he does.']
    ],
    [
      ['cass', 'Cass Ferrow', 'counter', 'He takes a hit to land a heavier one. Leave before his return stroke.'],
      ['kit', 'Kit Spindle', 'retreat', 'Kit makes room to mend and cuts across the ring. Keep a route to the middle.'],
      ['ness', 'Ness Corrigan', 'pace', 'She sets a hard pace, then stops to draw a swing. Hold stamina in reserve.']
    ],
    [
      ['lorne', 'Lorne Vey', 'pin', 'He shoots along the boundary. Advance on a slant.'],
      ['silla', 'Silla Grey', 'feint', 'She darts back after a feint. Wait for her second approach.'],
      ['aurel', 'Aurel Dunn', 'center', 'He holds the middle and heals when given space. Draw him towards an edge.']
    ],
    [
      ['britta', 'Britta Lund', 'burst', 'She chains quick close strikes. Move sideways before the second.'],
      ['ivo', 'Ivo Strand', 'kite', 'He keeps to the outside. Hold your ground and see where he turns.'],
      ['signe', 'Signe Vale', 'quick', 'She recovers quickly with a short blade. Choose when to close again.']
    ],
    [
      ['wick', 'Granny Wick', 'tempo', 'She changes pace when matched. Keep a reserve for a short fight at close range.'],
      ['pip', 'Pip Lowell', 'punish', 'He saves a strong attack for when you heal. Make room or draw it out early.'],
      ['sorrel', 'Sorrel Ashby', 'turn', 'She recovers behind a retreat and turns on a pursuer. Wait for her commitment.']
    ]
  ];
  // Spoken lines from ARENAS. Bind returning calls to opponents when draws change.
  const calls = {
    "davy": {
      "entry": "If I win, I get the good shift on the dock. I’ve been up at dawn for six weeks. I hope you’ll forgive me.",
      "again": "My shift’s covered today.",
      "win": "Dawn it is, then. Good fight.",
      "loss": "I have to plant both feet for that swing. Try slipping past my shoulder while I’m stuck there."
    },
    "ines": {
      "entry": "My aunt’s the one with the red scarf. If she says I’ve got a weak left side, she’s trying to help me.",
      "again": "My aunt’s still taking your side.",
      "win": "She’s cheering for you now. Did you hear that?",
      "loss": "You kept following where I’d been. Try cutting across the middle."
    },
    "hesper": {
      "entry": "We’ll stop the moment either of us asks. Do you understand?",
      "again": "Both ready? Good.",
      "win": "[Player] has won Tallyport’s mark. The next ring is at Brackwater.",
      "loss": "Come here. Let me see that wrist. Can you move it? Good. Come and find me for practice before you enter again."
    },
    "fen": {
      "entry": "If you hear a hollow board over there, it’s the shape of the hull underneath. I checked it this morning.",
      "again": "I’ve checked the boards.",
      "win": "I thought you’d be watching your feet. That was expensive.",
      "loss": "Let me spend that first swing before you come in."
    },
    "tad": {
      "entry": "There. We can start.",
      "again": "The field’s clear.",
      "win": "I was still trying to get the stopper out.",
      "loss": "Every time you went to the far end, I had time for a drink."
    },
    "pell": {
      "entry": "A passenger once got right off my ferry at full tide because I told him we were nearly there. Wait for the bell, will you?",
      "again": "I’ll listen for the bell if you will.",
      "win": "Haverly will receive [player].",
      "loss": "Try me again when you’ve got your feet back under you. You were still moving when you meant to strike."
    },
    "clara": {
      "entry": "I’m trying a different bow. If you hear me say anything unkind about it, the man who made it is sitting beside my mother.",
      "again": "Same bow. I’m getting fond of it.",
      "win": "That had very little to do with the bow. I’d better go tell him.",
      "loss": "You stood still long enough for me to get the string right back."
    },
    "polly": {
      "entry": "I’ve done nearly a whole sock waiting for this.",
      "again": "I’ve left the knitting at home.",
      "win": "That was a good catch. I thought I’d got away.",
      "loss": "I could hear you getting tired. Save a little for when I turn."
    },
    "sela": {
      "entry": "That whole row has a wager on how long I’ll last. My own pupils. Give them something to worry about.",
      "again": "They’ve moved the chalk again. Mind your step.",
      "win": "Third Mark to [player]!",
      "loss": "You tried to finish it all at once. Give yourself another breath."
    },
    "hob": {
      "entry": "You’ll see me favour this leg when I walk. I’m fine. I just got off a horse.",
      "again": "I walked today.",
      "win": "I lost you behind my own shield.",
      "loss": "I could feel every blow coming through that wood. You’ll have more luck round the side."
    },
    "rosa": {
      "entry": "My mother’s put her cart where you can see it from the ring. If we turn and wave, she’ll leave off calling.",
      "again": "She’s over by the boats.",
      "win": "By the time I had the right thing in my hand, you’d gone.",
      "loss": "You came in under the bow nicely. Watch my other hand next time."
    },
    "gus": {
      "entry": "Ready?",
      "again": "I’ll mind your coat.",
      "win": "From Four Fords to Cinderwick, give [player] room on the landing!",
      "loss": "We nearly went through that gate together. You can turn sooner than I can. Try it."
    },
    "cass": {
      "entry": "Will you take a look at my cheek? Other side. Is it still black? Well, I’ve got another shift anyway.",
      "again": "I washed on the way in.",
      "win": "You got me exactly where the apron usually goes.",
      "loss": "I can take one of those. I didn’t think you’d stay there to see if I could take two."
    },
    "kit": {
      "entry": "I’m here. I’m here. Give me one minute to tie these.",
      "again": "Look at that. Both laces tied.",
      "win": "I had a good run until the last three feet.",
      "loss": "I was all the way back on my feet before you got to me. You might want to take the short way across."
    },
    "ness": {
      "entry": "I’ve been up all night with a cracked flue. If I start looking up at the chimney, do me the kindness of taking the opening.",
      "again": "I’ve got all afternoon.",
      "win": "The Fifth Mark is yours, [player].",
      "loss": "You can take your time. I’m the one with a flue to fix."
    },
    "lorne": {
      "entry": "I can tell which seam a piece came out of by the way it rings. I’ve been here since I was six and I still can’t tell which way a shout came from.",
      "again": "I’ll watch the flags.",
      "win": "You found the one angle I can’t see around the grip.",
      "loss": "There’s room to get past me even when I’ve backed you up. Try the bow side."
    },
    "silla": {
      "entry": "There are three of you in that wall. Could we move over a pace?",
      "again": "Here’s the clear patch.",
      "win": "You waited. Almost nobody waits.",
      "loss": "When I took a step back you ran after me. That’s when I turned."
    },
    "aurel": {
      "entry": "Can you see the one on the left now?",
      "again": "Good to have you back.",
      "win": "[Player] takes the Sixth Mark to Highwatch.",
      "loss": "Once you gave me that patch of ground, I could see everything you were trying to do. Would you like to try it from my side in practice?"
    },
    "britta": {
      "entry": "I put my last good glove on the stove to dry. Have a look at this.",
      "again": "I’ve got a pair that fit.",
      "win": "I’ll get some new gloves on the way home. I think I’m done making my own.",
      "loss": "You nearly got away. I had to turn my whole body to catch you."
    },
    "ivo": {
      "entry": "We’ve lost a barrel lid over the slope. If you hear my brothers laughing, that’ll be the first of them on the way down after it.",
      "again": "Let’s see who runs farther this time.",
      "win": "I’ll take a seat. I can’t get a word out.",
      "loss": "You let me pick where we’d meet. Next time, pick it yourself."
    },
    "signe": {
      "entry": "Stay here with me until they’re finished. If you go cold now you’ll spend the whole first minute trying to get your fingers back.",
      "again": "Let me know when you’re warm.",
      "win": "Seven witnessed. [Player] may enter at Aldermoot.",
      "loss": "You got this far. You’ll still be this far when you come back. Go and get something hot in you."
    },
    "wick": {
      "entry": "The first time I came to this city the seats ended there, at that dark stripe. I sat with my feet on the wall and dropped a shoe on the man below. We were married for thirty years.",
      "again": "I’ve saved us two places upstairs.",
      "win": "Go up and see the ground from there when you get a chance. You can see every turn you ought to have taken.",
      "loss": "Sit beside me when you’re ready. We can watch the next two together."
    },
    "pip": {
      "entry": "My father keeps all my results. I’m taking him this one in person.",
      "again": "I’ll let the clerk mind the paper.",
      "win": "Sorrel Ashby takes the other place. We’ll give the field to the attendants. You can get up and stretch your legs.",
      "loss": "I’m going to have to ask him to move the kitchen clock."
    },
    "sorrel": {
      "entry": "I used to picture the two of us getting here. I never got as far as what we’d say.",
      "again": "Whenever you’re ready.",
      "win": "All seven houses have witnessed it. [Player], Grand Champion at Aldermoot!",
      "loss": "This meeting’s Grand Champion is Sorrel Ashby."
    }
  };
  const usher = {
    "question": "May I borrow a name from you? Someone who got you here.",
    "reason": "I used to think I’d got here on my own. Then I watched my sister take her shoes off after a double shift so I could train.",
    "choices": [
      {
        "id": "tamsin",
        "label": "Tamsin.",
        "answer": "Short enough for my best stitching."
      },
      {
        "id": "odalys",
        "label": "Odalys.",
        "answer": "She taught me. Go on, have a look."
      },
      {
        "id": "private",
        "label": "I’d like to keep that to myself.",
        "answer": "Then take the needle. I’ll finish up with the others."
      }
    ]
  };
  const firstCalls = [
    "Welcome to the harbour ring. Those of you on the boats, if you’d like the launches to keep running, will you please sit down?",
    "The ferry will wait for the last bell. Pell’s made me promise twice.",
    "We’ve moved the east line in a yard. There’s a nest in the bank. Keep your heels this side of the chalk.",
    "If either drummer finds himself in the lake again, keep fighting. I’ll ring the bell myself.",
    "The smiths are here on their dinner break. If somebody could move that tray along before they have to go back, we’d all be grateful.",
    "The first bell’s mine. The next three come off the walls. Watch the flags if you have any doubt.",
    "If you’ve come up from the valley, sit a while before you take the field. There’s hot broth in the passage.",
    "All eight books are in. The gates are open. Make room for the families coming up from the landing."
  ];
  const firstMeeting = "They’ll introduce us in a minute. I’d better say hello while we can still hear each other.";
  const firstRematch = "I’m glad you came back. I’ve had people asking me to show them how you fight. I told them to come and see for themselves.";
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
    recordCustom, readyBell, noteAppearance, identity, ticket, withdraw, settleDraft, settle, nextVenue, progressRegion, markCount, venueName,
    fighter, exhibition };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PilgrimageCompetition;
