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
    ["Brick Dorran! I'm going to win this tournament. I just need to win all the fights. And not lose any. That's my plan.","Is it best of three? I thought it was best of three.","Oh. Then I lost. That's okay. Good fight!"],
    ["I've been entering these tournaments since before your master was born. Want some advice? Everyone loses. The ones who get good are the ones who come back the next day.","You're nervous. That's fine. I'm nervous too, every time. If you ever stop being nervous, that's when you should worry."],
    ["I'm Pip. I've entered nine tournaments. I've never got past the second round.","Oh no. I'm fighting Brick. Oh no, oh no.","I won? I WON? Nobody touch me, I want to remember this."]
  ];
  const SN = [['Davy Pruitt', 'Ines Marlowe', 'Bo Kettering'], ['Fen Abbot', 'Lew Cattail', 'Tad Mossop'], ['Clara Penn', 'Ambrose Tull', 'Polly Fairweather'], ['Hob Wheatley', 'Rosa Benn', 'Jory Long'],
    ['Cass Ferrow', 'Dunstan Cole', 'Kit Spindle'], ['Lorne Vey', 'Silla Grey', 'Ash Mott'], ['Britta Lund', 'Ivo Strand', 'Tilde Rask'], ['Edmund Sallow', 'Lavinia Stroud', 'Percy Nib']];
  const STUDENTS = r => SN[r - 1].map((name, i) => { const k = (r - 1) * 3 + i; return { name, dojoStudentIndex: k, pt: `DG${String(4 + (k >> 2)).padStart(2, '0')}_${(k & 3) + 1}`, sub: 'Student' }; });
  const STUDENT_GREETING = [
    ["Hi, I'm Davy. I want to be a dock foreman one day, so I'm here most evenings. Do you want me to show you how ORDER BY sorts the rows in a result?","I'm Ines! I'm the youngest one here, but I'm the fastest. Want to learn LIMIT? It lets you keep just the first few rows.","Hello. I'm Bo. I'm slow, but I'm careful. I can show you DISTINCT, which takes out repeated rows so you only get each value once."],
    ["I'm Fen. I grew up on a reed boat, so I'm used to getting wet. Want to try WHERE? It keeps only the rows that match a condition. You can join conditions with AND and OR.","Lew Cattail. Yes, like the plant. Want to learn IN and BETWEEN? They let you match a list of values or a range without writing a long condition.","Hi, I'm Tad. I collect frogs. Only to look at, I let them go. I can show you LIKE for matching patterns in text, and how to find rows where a value is missing with IS NULL."],
    ["I'm Clara. I'm saving up for a pony. Do you want to learn COUNT, SUM and AVG? They give you one answer for a whole table.","Ambrose Tull. No relation to the captain, everyone asks. I can show you GROUP BY, which gives you a separate answer for each group of rows.","Hello! I'm Polly. I knit when I'm nervous, so I knit a lot before fights. Want to learn HAVING? It filters groups after you've grouped them."],
    ["I'm Hob. Not the one in Brackwater, everyone mixes us up. Want to learn JOIN? It puts two tables together wherever their rows match.","Rosa Benn. I drive a cart for my mother when I'm not here. I can show you LEFT JOIN, which keeps every row from the first table even when there's no match.","Hi, I'm Jory. I'm tall, if you hadn't noticed. Want to try joining a table to itself? You give it two different names so you can tell them apart."],
    ["I'm Cass. I work at the forge in the mornings, so excuse the soot. Want to learn CASE and COALESCE? CASE picks a value based on conditions, and COALESCE fills in a value when one's missing.","Dunstan Cole. I'm, um, very good at this. Sorry. I don't mean that how it sounds. I can show you text and number functions, like rounding and shortening labels. Do you want me to? You don't have to. Sorry.","I'm Kit! I'm always late, which is funny, because I can show you date functions. You can work out the time between two dates, or pick out a month."],
    ["I'm Lorne. My family cuts crystal, but I'd rather do this. Want to learn subqueries? That's a query inside another query.","Silla Grey. I'm very good at hide and seek, which has nothing to do with anything. I can show you EXISTS, which checks whether a matching row is there at all.","Hello, I'm Ash. I like things neat and tidy. Want to learn WITH? It lets you name a step and use it later in the same query."],
    ["I'm Britta. My cousin Sefa works at the forge in Cinderwick. Want to learn ROW_NUMBER, RANK and DENSE_RANK? They number your rows, and they each handle ties differently.","Ivo Strand. I've been skiing since I could walk. I can show you window functions with PARTITION BY. You get a calculation for each group without losing any rows.","I'm Tilde! I'm Sorrel's biggest fan, don't tell her. Want to learn LAG? It lets you look at the row just before this one."],
    ["Edmund Sallow. I'm a clerk's son, so I've been around paperwork my whole life. Want to learn INSERT, UPDATE and DELETE? Don't worry, it's all practice tables. Nothing you change leaves this room.","I'm Lavinia. I'm the best student here. That's not bragging, it's just true. Do you want me to show you how to make a table? I'll go slowly. Every exercise starts with a fresh one, so you can't break anything. Even you.","Hello, I'm Percy. I'm very nervous about fighting, but I'm good at this part. Want to learn UNION and transactions? You can try a change and then undo it with ROLLBACK."]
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
    {"hi":"I'm Hesper Coyle. I run this dojo, and I mop the floor, so wipe your boots before you come any farther. If you're here to fight, you can enter at the board. Win the tournament and I'll spar with you for my belt.","win":"You kept your head when I pressed you. I'd have lost my temper once I fell behind, so I'm glad you're the one taking the belt.","ilva":["I trained with Ilva after Odalys brought her here. I rushed a lunge and she steadied my shoulder before I hit the floor.","The next morning she offered me the first move again."],"rank":"You beat me fair and square. Tallyport's rank is yours."},
    {"hi":"I'm Pell Rushing. I used to run the ferry, so I know what the crossing can do to a good coat. There's a bench by the door if you need to get dry. If you came to fight, you can enter the tournament at the board.","win":"Good fight. Take the wraps. I wove them when the ferry was iced in, and somebody might as well wear them.","ilva":["Ilva came out with me to look at the sluice. The current turned us sideways.","She slipped the oar forward as I moved the tiller. I could feel her waiting for me to set the angle."],"rank":"Well done! You've earned Brackwater's rank. Now go and dry off."},
    {"hi":"I'm Sela Marrow. The children get the hall back at supper, so you'll need to sign up at the board soon if you want a place in the tournament. I'll face the winner myself.","win":"You can have the ring. The children will be pleased to hear I lost. They've been trying to work out how to get past that guard for weeks.","ilva":["When the children get a grip wrong, I ask before I move their hands. Ilva did the same when I was learning.","I took years to notice she did it with the grown fighters too."],"rank":"That was very well done. Haverly's rank is yours. The children are going to be unbearable about this."},
    {"hi":"I'm Gus Harrow! I've left my apprentice in charge of the forge, so let's hope the place is still standing. Sign up at the board if you fancy a fight. Or just hit me. I don't mind.","win":"Damn, you can move. Take the sash while I work the feeling back into my hand.","ilva":["Ilva beat me here when I was just a farm boy. My father came to watch, and after I lost I couldn't even look at him.","The next day she asked me to show her how I moved my feet. It hadn't occurred to me she'd come to learn."],"rank":"(laughing, rubbing his jaw) Ha! That HURT. Four Fords' rank is yours. Do it again sometime."},
    {"hi":"I'm Ness Corrigan. If you pay me for a lesson, I'll tell you where you went wrong. If you'd rather prove I'm wrong, put your name on the board. I fight whoever wins the tournament.","win":"You caught me reaching. I was about to blame my hands, but we both know that's bullshit. Take the gauntlets.","ilva":["Ilva brought me a pair of bent tongs. We each took one handle while the iron was warm.","I could have forced it. I waited for her to say where she wanted the jaws to meet."],"rank":"Well, shit. You earned that. Cinderwick's rank is yours."},
    {"hi":"I'm Aurel Dunn. I heard you come in, so tell me your name when you have a moment. The tournament board is by the door. I can tell you what it costs to enter if you like.","win":"You changed your pace after the second pass, and I heard it too late. Take the crystal, but come back and let me have another try sometime.","ilva":["Ilva used to describe everything I did with my feet until I asked her to wait between calls.","It was quiet for long enough that we could hear each other change direction."],"rank":"You were very quiet on your feet. I didn't hear that last step until it was too late. Kell's rank is yours."},
    {"hi":"I'm Signe Vale. If you came up for the tournament, put your hands by the stove first. We can wait five minutes. The board's right there when you can feel your fingers again.","win":"That was a good bout. Put the clasp on the front of your coat where you can get at it with gloves.","ilva":["Ilva and I stood watch in the tower. She always let me take the next step before she moved the lamp.","I noticed it because nobody else did. Now I try to do the same when I go up with somebody."],"rank":"That was a great bout. Highwatch's rank is yours. Now sit by the stove before you freeze."},
    {"hi":"I'm Oswin Gale. When I started, I thought I was too old to make mistakes in front of the young ones. If you've been standing there wondering whether to come in, you might as well put your name on the board. There's room.","win":"You made me think through every answer. The laurel's yours, and I hope you'll come back for another bout once you've had a rest.","ilva":["The first time I met Ilva she asked me to help carry a table down to the reading room.","At the turn in the stairs she stayed where she was until I said which end I wanted."],"rank":"Well done. Aldermoot's rank is yours."}
  ];
  // A note appears in the next dojo only after the player beats Sorrel in this one.
  const NOTES = [
    'I owe you a handshake for Tallyport. I was angry and I left before I gave it to you. If you see me here, I’d like to give you that handshake. — Sorrel',
    'Pell says I answer too early. I asked him what was wrong with my answer, and he said I’d interrupted him again. Rematch in Haverly? — Sorrel',
    'I wanted that win so badly I could hardly talk after the match. Sela let me stay and practice after everybody left. I thought about asking you to stay too. Maybe next time I’ll actually ask. — Sorrel',
    'That was a good fight at Four Fords. I’m trying to get better at saying it when I lose, so you’re getting it in writing. — Sorrel',
    'Ness made me carry the benches back after the match. I’d had the strength to kick one, so Ness reckoned I had the strength to move it. I’m ready to try again in Kell. — Sorrel',
    'Highwatch is my home. I keep thinking about the people who’ll be there if we meet in the final. If I look a bit sick before the match, try to keep the smirk to yourself. I’d appreciate it. — Sorrel',
    'My brother saw us fight in Highwatch. He said he’d never seen me try so hard. I still wish I’d won, and I want another go in Aldermoot. — Sorrel'];

  function sorrelLine({ met = false, wonHere = false, lostHere = false, wonFinal = false, wins = 0 } = {}) {
    if (!met && !wonHere && !lostHere && !wonFinal && !wins) return '"Sorrel Ashby. I’m from Highwatch. I’m entering every dojo tournament to see how far I can get on my own. It’ll be nice to fight a few bouts without my family yelling advice. I might see you in the bracket."';
    if (wonFinal) return wins === 8
      ? '"You beat me in every town. I’ve got some things to work on when I get home. If you’re ever in Highwatch, I’d like you to meet my brother. He’s going to want to hear your side of it."'
      : '"You won in Aldermoot. I had to come all the way out here to find out how I’d fight without my family watching. I’d like another bout in Highwatch, though. I think I could handle them yelling this time."';
    if (wonHere) return '"You got me here before. I’ve been thinking about our match, and I’d like another chance whenever you feel like entering."';
    if (lostHere) return '"I remember our final. Come back for another go when you’re ready. One final doesn’t tell me what’ll happen in the next one."';
    return '"I’ve put my name down here. If we both make the final, come find me after the match."';
  }
  const rankOffer = r => r === 4
    ? 'You want a ranked bout? GOOD. I’ve been hitting that post all morning and it doesn’t hit back. Get in the ring!'
    : 'Do you want a ranked bout? It’s a real fight, but nobody gets badly hurt. If you win, you’ll hold this dojo’s rank.';
  const rankLoss = r => r === 4
    ? 'Good effort! Eat something. You’re too small. Come back bigger.'
    : 'Good effort. Rest up, practice, and come back whenever you like. The offer doesn’t go anywhere.';
  const archiveKey = 'Oh, I nearly forgot. I keep a key to the old archive under the hall. Someone asked me to give it to the next person from Tallyport who came through. I don’t know what’s down there these days. Mostly dust.';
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
