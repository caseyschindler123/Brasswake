/* The dojos: one per town, an optional tournament in each. Who's there, what they say, what you win. */
const Dojo = (() => {
  const MASTERS = [
    { name: 'Hesper Coyle', pt: 'DG01_1', style: 'fists' },
    { name: 'Pell Rushing', pt: 'DG01_2', style: 'staff' },
    { name: 'Sela Marrow', pt: 'DG01_3', style: 'spell' },
    { name: 'Gus Harrow', pt: 'DG01_4', style: 'staff' },
    { name: 'Ness Corrigan', pt: 'DG02_1', style: 'fists' },
    { name: 'Aurel Dunn', pt: 'DG02_2', style: 'spell' },
    { name: 'Signe Vale', pt: 'DG02_3', style: 'blade' },
    { name: 'Oswin Gale', pt: 'DG02_4', style: 'spell' }];
  const RIVAL = { name: 'Sorrel Ashby', pt: 'DG03_1', sub: 'Travelling duelist' };
  const TRAVEL = [
    { name: 'Brick Dorran', pt: 'DG03_2', sub: 'Travelling fighter' },
    { name: 'Granny Wick', pt: 'DG03_3', sub: 'Travelling fighter' },
    { name: 'Pip Lowell', pt: 'DG03_4', sub: 'Travelling fighter' }];
  const TRAVELLER_LINES = [
    ["I’m Brick Dorran. I’ve been training for this tournament for months. I think I can win it.","You beat me.","I’m disappointed, but that was a good fight."],
    ["I’ve been entering these tournaments for years. If you lose today, come back and try again. That’s how I learned.","I still get nervous before a fight. Once we get started I’ll be fine."],
    ["I’m Pip. I’ve entered nine tournaments so far. I’d love to get past the second round this time.","I’m up against Brick. He’s a tough opponent.","I won! I can’t wait to tell my father."]
  ];
  const SN = [['Davy Pruitt', 'Ines Marlowe', 'Bo Kettering'], ['Fen Abbot', 'Lew Cattail', 'Tad Mossop'], ['Clara Penn', 'Ambrose Tull', 'Polly Fairweather'], ['Hob Wheatley', 'Rosa Benn', 'Jory Long'],
    ['Cass Ferrow', 'Dunstan Cole', 'Kit Spindle'], ['Lorne Vey', 'Silla Grey', 'Ash Mott'], ['Britta Lund', 'Ivo Strand', 'Tilde Rask'], ['Edmund Sallow', 'Lavinia Stroud', 'Percy Nib']];
  const STUDENTS = r => SN[r - 1].map((name, i) => { const k = (r - 1) * 3 + i; return { name, dojoStudentIndex: k, pt: `DG${String(4 + (k >> 2)).padStart(2, '0')}_${(k & 3) + 1}`, sub: 'Student' }; });
  const STUDENT_GREETING = [
    ["Hi, I’m Davy. I work down at the docks. We use ORDER BY to sort deliveries by date. Would you like to see how it sorts the rows in a result?","I’m Ines. I like to start with a few rows so I can check my work. Want to see how LIMIT does that?","I’m Bo. I can show you how to use DISTINCT. If two rows in your result are exactly the same, DISTINCT keeps just one of them."],
    ["I’m Fen. I can show you how WHERE filters rows. You can also use AND and OR to combine several conditions.","I’m Lew Cattail. Want to learn how to use IN to match a value on a list? I can also show you how BETWEEN checks whether a value is in a range.","Hi, I’m Tad. I can show you how LIKE finds patterns in text and how IS NULL checks for missing values."],
    ["I’m Clara. I’ve been keeping track of what I earn so I can buy a pony. Want to try COUNT, SUM and AVG? They’ll give you a count, a total or an average.","I’m Ambrose Tull. I teach GROUP BY. It groups rows with the same value so you can get a separate answer for each group. Want to try it?","I’m Polly. Do you know how to group rows yet? I can show you how to use HAVING to keep just the groups you want."],
    ["I’m Hob. Would you like to try JOIN? It combines matching rows from two tables.","I’m Rosa Benn. I help my mother with deliveries. We use LEFT JOIN to keep every row from the first table, even if there’s no match in the second. Would you like to try it?","I’m Jory. Have you ever joined a table to itself? I’ll show you how to give each copy a different name so you can tell them apart."],
    ["I’m Cass. I work at the forge most mornings and teach here afterwards. CASE lets you choose a value based on a condition. COALESCE gives you the first value that isn’t NULL. Want to try them?","I’m Dunstan Cole. I can help you with text and number functions. Would you like to try shortening a label or rounding a number?","Hi, I’m Kit. I teach date functions. I can show you how to get the month from a date or count the days between two dates."],
    ["I’m Lorne. Want to try a subquery? It’s a query you put inside another query.","I’m Silla Grey. I can show you how EXISTS checks whether a query returns any rows.","Hello, I’m Ash. I like to break a long query into smaller steps. Would you like to see how WITH lets you name a step and use it later in the same query?"],
    ["I’m Britta. Want to compare ROW_NUMBER, RANK and DENSE_RANK? They all number rows, but they handle ties differently.","I’m Ivo Strand. I can show you how to use PARTITION BY with a window function. You can calculate a total for each group and still see every row.","Hi, I’m Tilde. I’ve been comparing tournament results with LAG. Want to see how it lets you look up a value from the previous row?"],
    ["I’m Edmund Sallow. I’ll give you a fresh practice copy of the table. You can try adding rows with INSERT, changing them with UPDATE and removing them with DELETE.","I’m Lavinia. I can teach you how to create a table. We start each exercise with a fresh practice copy, so you can try it as often as you like.","I’m Percy. I can show you how UNION combines results. We can also try a transaction on a practice copy and undo the changes with ROLLBACK."]
  ];
  const ODALYS = { name: 'Odalys Brine', pt: 'G01_1' };
  const TOWN = ['Tallyport', 'Brackwater', 'Haverly', 'Four Fords', 'Cinderwick', 'Kell', 'Highwatch', 'Aldermoot'];
  // everyone else in a bracket of sixteen: named, never met
  const FILL = ['Agnes Rook', 'Barnaby Fisk', 'Corra Vane', 'Dell Hatcher', 'Edda Moss', 'Finch Tolley', 'Garet Plume', 'Hilde Bracken', 'Ivor Stoat', 'Jessamy Cole', 'Kett Durst', 'Lark Pemberton', 'Mott Granger', 'Nell Sparrow', 'Osric Thale', 'Prue Hollis', 'Quill Barlow', 'Ros Tanner', 'Sim Abernathy', 'Tess Ingle', 'Ulf Carrow', 'Vida Moon', 'Wat Harker', 'Yara Fell'];
  const PRIZES = [
    { name: 'Coyle’s Anchor Belt', slot: 'charm', ic: 'dz1', stats: { def: 6, luck: 6 } },
    { name: 'Reed-Woven Wraps', slot: 'charm', ic: 'dz2', stats: { learn: 8, luck: 4 } },
    { name: 'The Counting Ring', slot: 'ring', ic: 'dz3', stats: { gold: 12, learn: 6 } },
    { name: 'Harrow’s Red Sash', slot: 'charm', ic: 'dz4', stats: { def: 10, luck: 6 } },
    { name: 'Corrigan’s Gauntlets', slot: 'charm', ic: 'dz5', stats: { dmg: 10, def: 6 } },
    { name: 'Dunn’s Blue Crystal', slot: 'charm', ic: 'dz6', stats: { learn: 12, luck: 8 } },
    { name: 'The Snowflake Clasp', slot: 'ring', ic: 'dz7', stats: { def: 12, gold: 10 } },
    { name: 'Gale’s Laurel', slot: 'charm', ic: 'dz8', stats: { learn: 14, luck: 10, gold: 10 } }];
  // what each master says. hi: first meeting. ilva: after you beat them, what they remember of Ilva Thorne, at a different age in each town.
  const SAY = [
    {"hi":"I’m Hesper Coyle. I run this dojo. You can sign up for the tournament at the board by the door. If you win, you can challenge me for my belt.","win":"You stayed calm even when I kept coming at you. You’ve earned this belt.","ilva":["I trained with Ilva after Odalys brought her here. I lost my balance the first time I tried to hit her, and she caught me before I fell.","The next morning she asked me to try the same move again."],"rank":"You beat me in a fair fight. You’ve earned Tallyport’s dojo rank."},
    {"hi":"I’m Pell Rushing. If you got wet on the crossing, you can dry off by the door. The tournament board’s there too if you’d like to enter.","win":"Well done. I made these wraps one winter when the ferry couldn’t get through the ice. I’d like you to have them.","ilva":["Ilva came with me to check the floodgate once. The current caught our boat and turned it sideways.","She waited until I started to turn the boat, then used her oar to help me steer."],"rank":"Well done. You’ve earned Brackwater’s dojo rank."},
    {"hi":"I’m Sela Marrow. I teach the children here in the evenings. You can sign up for the tournament at the board. I’ll fight the winner.","win":"You earned this ring. My students have been trying to get past my guard for weeks. I’d like to show them how you did it.","ilva":["When I was learning, Ilva always asked before she moved my hands to correct my grip.","She did that with everyone. I do the same with my students now."],"rank":"You’ve earned Haverly’s dojo rank. I’d like my students to see you fight sometime."},
    {"hi":"I’m Gus Harrow. My apprentice is looking after the forge today, so I’ve got time for a fight. Put your name on the board if you want to enter.","win":"Damn, you’re quick. You’ve earned this sash.","ilva":["I was still working on the farm when I lost to Ilva here. My father came to watch. I was so embarrassed I couldn’t look at him.","The next day Ilva asked me to show her how I moved my feet. I’d never thought she could learn anything from me."],"rank":"That was a hell of a fight. You’ve earned the dojo rank at Four Fords."},
    {"hi":"I’m Ness Corrigan. I give lessons here. If you’d rather compete, put your name on the tournament board. I fight the winner.","win":"I reached too far and you caught me. Good fight. The gauntlets are yours.","ilva":["Ilva brought me a pair of bent tongs. We each held a handle while the iron was still warm.","I waited for her to show me where the ends needed to meet before I bent them back."],"rank":"You’ve earned Cinderwick’s dojo rank. Well done."},
    {"hi":"I’m Aurel Dunn. Would you tell me your name? The tournament board is by the door if you’d like to enter.","win":"I heard you change your pace, but I was too slow to react. The crystal’s yours. Come back for another fight sometime.","ilva":["Ilva used to describe every step I took when we practised. I asked her to give me a little more time between instructions.","Once she did, we could both hear when the other person changed direction."],"rank":"I didn’t hear that last step until it was too late. You’ve earned Kell’s dojo rank."},
    {"hi":"I’m Signe Vale. Come and warm your hands by the stove. You can sign up for the tournament at the board when you’re ready.","win":"That was a good fight. This clasp will fit on the front of your coat. You can open it even with your gloves on.","ilva":["Ilva and I used to stand watch together in the tower. She kept the lamp still until I’d taken the next step.","It made those stairs much easier to climb. I try to do the same for anyone who comes up with me."],"rank":"You’ve earned Highwatch’s dojo rank. Come and sit by the stove for a while."},
    {"hi":"I’m Oswin Gale. I was nervous about making mistakes in front of the younger students when I started here. You’re welcome to join us whenever you’re ready.","win":"You made me work for every hit. The laurel’s yours. I’d like another fight after you’ve rested.","ilva":["The first time I met Ilva, she asked me to help carry a table downstairs to the reading room.","When we got to the turn, she stopped to ask which end I wanted to carry."],"rank":"Well done. You’ve earned Aldermoot’s dojo rank."}
  ];
  // A note appears in the next dojo only after the player beats Sorrel in this one.
  const NOTES = [
    "I’m sorry I left without shaking your hand in Tallyport. I was upset about losing. I’d like to make it up to you when I see you. — Sorrel",
    "Pell thinks I rush in too soon. I’ve been working on that since our fight. Would you like a rematch in Haverly? — Sorrel",
    "I wanted to win so badly I could hardly speak afterwards. Sela let me stay late to practise. Would you like to join me next time? — Sorrel",
    "That was a good fight at Four Fords. I should have told you so afterwards. — Sorrel",
    "I kicked a bench after our fight. Ness had me help put the room back in order. I’ve calmed down now, and I’d like another chance in Kell. — Sorrel",
    "I grew up in Highwatch. I get nervous fighting in front of my family, but I hope we both make the final. — Sorrel",
    "My brother saw us fight in Highwatch. He said he’d never seen me try so hard. I still wish I’d won. Let’s try again in Aldermoot. — Sorrel"
  ];

  function sorrelLine({ met = false, wonHere = false, lostHere = false, wonFinal = false, wins = 0 } = {}) {
    if (!met && !wonHere && !lostHere && !wonFinal && !wins) return '"I’m Sorrel Ashby. I’m from Highwatch. I wanted to see how I’d do away from home, so I’m entering a tournament in every town. Are you competing here too?"';
    if (wonFinal) return wins === 8
      ? '"You beat me in all eight towns. If you’re ever back in Highwatch, I’d like you to meet my brother. He’d love to hear what those fights were like for you."'
      : '"Congratulations on winning in Aldermoot. I’d like another try in Highwatch. I think I’m ready to fight in front of my family again."';
    if (wonHere) return '"I’ve been thinking about how you beat me here last time. I’d like a rematch when you’re ready."';
    if (lostHere) return '"I remember beating you in the final here. I’d like to see how we do against each other now."';
    return '"I’ve signed up for the tournament. Come and find me afterwards if we both make it to the final."';
  }
  const rankOffer = r => r === 4
    ? 'Want to try a ranked fight? I’ve been practising on my own all morning. I’d like to fight someone.'
    : 'Would you like to try a ranked fight? If you beat me, you’ll earn this dojo’s rank.';
  const rankLoss = r => r === 4
    ? 'Good effort. Get some rest before you try again.'
    : 'Keep practising. You can challenge me again whenever you’re ready.';
  const archiveKey = 'Here’s the key to the old archive under the hall. I was asked to give it to the next person from Tallyport. I don’t know what’s down there now.';
  const travellerLine = (index, round) => {
    const lines=TRAVELLER_LINES[index];
    if (!lines) return '';
    if (index === 1 && round === 3) return lines[1] || lines[0];
    return index === 2 ? lines[0].split(' (')[0] : lines[0];
  };
  const travellerResult = (index, playerWon) => playerWon && index === 0
    ? TRAVELLER_LINES[0].slice(1).join(' ')
    : !playerWon && index === 2 ? TRAVELLER_LINES[2].at(-1) : '';

  const bracketFee = r => Number.isInteger(r) && r >= 1 && r <= TOWN.length ? r === 1 ? 25 : 15 * r : null;
  const bracketActive = b => !!b && !b.out && b.round < 4;
  function enterBracket(actor, r, random = Math.random) {
    const fee = bracketFee(r);
    if (!fee || !Number.isSafeInteger(actor?.gold) || actor.gold < fee || bracketActive(actor.djb)) return null;
    const students = STUDENTS(r), trav = (r + 1) % TRAVEL.length, fill = FILL.slice();
    for (let i = fill.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [fill[i], fill[j]] = [fill[j], fill[i]];
    }
    const seats = [
      {n:actor.name || 'You', me:1}, {n:students[0].name}, {n:TRAVEL[trav].name}, {n:fill[0]},
      {n:students[1].name}, ...fill.slice(1,4).map(n => ({n})), {n:RIVAL.name},
      ...fill.slice(4,11).map(n => ({n})),
    ];
    const favored = new Set([2,4,8]), wins = [];
    let alive = seats.map((_, index) => index);
    for (let round = 0; round < 4; round++) {
      const next = [], matches = [];
      for (let i = 0; i < alive.length; i += 2) {
        const a = alive[i], b = alive[i + 1], player = a === 0 || b === 0;
        const winner = player ? 0 : [a,b].find(seed => favored.has(seed)) ?? (random() < .5 ? a : b);
        matches.push([a,b,player ? null : winner]);
        next.push(winner);
      }
      wins.push(matches);
      alive = next;
    }
    actor.djb = {r,seats,trav,round:0,out:0,wins};
    actor.gold -= fee;
    return actor.djb;
  }

  // Saved brackets already contain simulated opponents. Reveal only bouts
  // reached by the player, and reconstruct the player's saved results.
  function bracketView(bracket) {
    return bracket.wins.map((matches, round) => matches.map(([a,b,simulated]) => {
      if (round > bracket.round) return {a:null,b:null,winner:null,state:'waiting'};
      const player = a === 0 || b === 0;
      const state = player && round < bracket.round ? 'won' : player && bracket.out ? 'lost' :
        player ? 'next' : round < bracket.round || bracket.out ? 'settled' : 'waiting';
      const winner = state === 'won' ? 0 : state === 'lost' ? (a || b) : state === 'settled' ? simulated : null;
      return {a,b,winner,state};
    }));
  }
  return { MASTERS, RIVAL, TRAVEL, STUDENTS, STUDENT_GREETING, ODALYS, TOWN, FILL, PRIZES, SAY, NOTES,
    sorrelLine, rankOffer, rankLoss, archiveKey, travellerLine, travellerResult, bracketFee, bracketActive, enterBracket, bracketView };
})();
if (typeof module !== 'undefined') module.exports = Dojo;
