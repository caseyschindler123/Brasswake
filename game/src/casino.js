/* Casino rules. Independent practice never inspects a wager or hand. */
const House = (() => {
  let rnd = Math.random;
  /* ---------- single-zero roulette ---------- */
  const red = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const rouletteColor = number => number === 0 ? 'green' : red.has(number) ? 'red' : 'black';
  const between = (number, low, high) => number >= low && number <= high;
  const rouletteOptions = Object.freeze([
    ...Array.from({length:37}, (_, number) => ['number:' + number, String(number), 35, pocket => pocket === number]),
    ['red','Red',1,pocket => rouletteColor(pocket) === 'red'],
    ['black','Black',1,pocket => rouletteColor(pocket) === 'black'],
    ['even','Even',1,pocket => pocket !== 0 && pocket % 2 === 0],
    ['odd','Odd',1,pocket => pocket % 2 === 1],
    ['low','1–18',1,pocket => between(pocket, 1, 18)],
    ['high','19–36',1,pocket => between(pocket, 19, 36)],
    ...[0,1,2].map(i => ['dozen:' + (i + 1), (i * 12 + 1) + '–' + ((i + 1) * 12), 2,
      pocket => between(pocket, i * 12 + 1, (i + 1) * 12)]),
    ...[1,2,3].map(i => ['column:' + i, 'Column ' + i, 2, pocket => pocket > 0 && (pocket - i) % 3 === 0]),
  ].map(([id, label, profit, wins]) => Object.freeze({id, label, profit, wins})));
  const rouletteBets = new Map(rouletteOptions.map(bet => [bet.id, bet]));

  function rouletteWager(betId, stake, minimum, balance) {
    const bet = rouletteBets.get(betId);
    if (!bet || ![stake, minimum, balance].every(Number.isSafeInteger) ||
        minimum <= 0 || ![1,2,5].includes(stake / minimum) || stake > balance ||
        !Number.isSafeInteger(balance + stake * bet.profit)) return null;
    return {bet, stake};
  }

  function rouletteSpin(betId, stake, minimum, balance) {
    const wager = rouletteWager(betId, stake, minimum, balance);
    if (!wager) return null;
    const pocket = Math.floor(rnd() * 37);
    const hit = wager.bet.wins(pocket);
    return {pocket, color:rouletteColor(pocket), hit, net:hit ? stake * wager.bet.profit : -stake};
  }

  /* ---------- blackjack from a two-deck shoe. Physical counts use only revealed cards. ---------- */
  const pts = c => { const r = (c >> 2) + 2; return r === 14 ? 11 : r > 10 ? 10 : r; };
  function total(cs) { let t = 0, a = 0; for (const c of cs) { const p = pts(c); t += p; if (p === 11) a++; } while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 }; }
  function newShoe() { const d = []; for (let k = 0; k < 2; k++) for (let c = 0; c < 52; c++) d.push(c); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = d[i]; d[i] = d[j]; d[j] = x; } return { cards: d, seen: [], no: 1 }; }
  function bjDeal(sh, bet) { if (sh.cards.length < 30) { const no = sh.no + 1; Object.assign(sh, newShoe()); sh.no = no; sh.fresh = true; } else sh.fresh = false;
    const g = { bet, me: [sh.cards.pop(), sh.cards.pop()], dl: [sh.cards.pop(), sh.cards.pop()], over: false, doubled: false, res: '', net: 0 }; sh.seen.push(g.me[0], g.me[1], g.dl[0]);
    const mb = total(g.me).t === 21, db = total(g.dl).t === 21; if (mb || db) { sh.seen.push(g.dl[1]); g.over = true; g.res = mb && db ? 'push' : mb ? 'blackjack' : 'dealer blackjack'; g.net = mb && db ? 0 : mb ? Math.floor(bet * 1.5) : -bet; } return g; }
  function bjAct(sh, g, a) {   // hit, stand or double. The dealer draws to 17 and stands on every 17.
    if (g.over) return g; if (a === 'double' && g.me.length === 2) { g.doubled = true; g.bet *= 2; a = 'hit1'; }
    if (a === 'hit' || a === 'hit1') { const c = sh.cards.pop(); g.me.push(c); sh.seen.push(c); const t = total(g.me).t; if (t > 21) { g.over = true; g.res = 'bust'; g.net = -g.bet; sh.seen.push(g.dl[1]); return g; } if (a === 'hit' && t < 21) return g; }
    sh.seen.push(g.dl[1]); while (total(g.dl).t < 17) { const c = sh.cards.pop(); g.dl.push(c); sh.seen.push(c); }
    const m = total(g.me).t, d = total(g.dl).t; g.over = true; g.res = d > 21 ? 'dealer busts' : m > d ? 'win' : m < d ? 'lose' : 'push'; g.net = d > 21 || m > d ? g.bet : m < d ? -g.bet : 0; return g; }
  const hiLo = points => points <= 6 ? 1 : points >= 10 ? -1 : 0;
  function bjObservedCount(shoe) {
    return {shoe:shoe.no, seen:shoe.seen.length, count:shoe.seen.reduce((sum, card) => sum + hiLo(pts(card)), 0)};
  }

  function bjForm(circle, seed) {
    const course=typeof Learning==='undefined'?require('./learning'):Learning;
    const task=course.business(circle,seed);
    return {...task,detail:task.ask,referenceCommands:task.kw};
  }
  const bjGrade=(task,sql,engine)=>engine.grade(task,sql);
  return {
    rouletteOptions, rouletteWager, rouletteSpin, rouletteColor,
    pts, total, newShoe, bjDeal, bjAct, bjForm, bjGrade, bjObservedCount, seed: f => { rnd = f; } };
})();
if (typeof module !== 'undefined') module.exports = House;
