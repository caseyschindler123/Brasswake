/* ===== POKER: no-limit hold'em for two to six players. Rules, hand evaluator, and opponents that play by range and equity ===== */
const Poker = (() => {
  let rnd = Math.random;
  const R = c => (c >> 2) + 2, SU = c => c & 3, SUITS = ['spades', 'hearts', 'diamonds', 'clubs'], RCH = '..23456789TJQKA', SCH = 'shdc', SYM = '♠♥♦♣';
  const CAT = ['high card', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
  const P5 = [50625, 3375, 225, 15, 1], BASE = 759375;
  const pack = (cat, k) => { let v = cat * BASE; for (let i = 0; i < k.length; i++) v += k[i] * P5[i]; return v; };
  function straight(m) { if (m & 16384) m |= 2; for (let h = 14; h >= 5; h--) if (((m >> (h - 4)) & 31) === 31) return h; return 0; }
  // best five-card hand from five to seven cards, as one number: higher wins, equal ties
  function ev(cs) {
    const rc = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], sc = [0, 0, 0, 0], sm = [0, 0, 0, 0]; let rm = 0;
    for (let i = 0; i < cs.length; i++) { const r = (cs[i] >> 2) + 2, s = cs[i] & 3; rc[r]++; sc[s]++; sm[s] |= 1 << r; rm |= 1 << r; }
    let fs = -1; for (let s = 0; s < 4; s++) if (sc[s] >= 5) fs = s;
    if (fs >= 0) { const h = straight(sm[fs]); if (h) return pack(8, [h]); }
    let q = 0; const t = [], p = [], o = [];
    for (let r = 14; r >= 2; r--) { const n = rc[r]; if (n === 4) q = r; else if (n === 3) t.push(r); else if (n === 2) p.push(r); else if (n === 1) o.push(r); }
    if (q) { let k = 0; for (let r = 14; r >= 2; r--) if (rc[r] && r !== q) { k = r; break; } return pack(7, [q, k]); }
    if (t.length && (t.length > 1 || p.length)) return pack(6, [t[0], Math.max(t[1] || 0, p[0] || 0)]);
    if (fs >= 0) { const k = []; for (let r = 14; r >= 2 && k.length < 5; r--) if ((sm[fs] >> r) & 1) k.push(r); return pack(5, k); }
    const h = straight(rm); if (h) return pack(4, [h]);
    if (t.length) return pack(3, [t[0], o[0] || 0, o[1] || 0]);
    if (p.length >= 2) return pack(2, [p[0], p[1], Math.max(p[2] || 0, o[0] || 0)]);
    if (p.length) return pack(1, [p[0], o[0] || 0, o[1] || 0, o[2] || 0]);
    return pack(0, o.slice(0, 5));
  }
  const catOf = s => Math.floor(s / BASE), name = c => RCH[R(c)] + SCH[SU(c)];

  // the 1326 two-card hands, and each starting hand's place among all of them (0 = best), measured by its chance against a random hand
  const CA = [], CB = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { CA.push(a); CB.push(b); }
  const cls = (a, b) => { const x = (a >> 2), y = (b >> 2), hi = Math.max(x, y), lo = Math.min(x, y); return x === y ? hi * 13 + hi : (a & 3) === (b & 3) ? hi * 13 + lo : lo * 13 + hi; };
  const PCT = /*PCT*/[480,991,982,955,973,964,906,846,765,686,584,465,318,943,351,946,925,934,916,894,822,729,641,541,437,276,903,864,238,873,882,855,834,798,701,617,517,395,252,870,843,783,137,813,789,774,738,677,593,487,377,211,891,831,762,725,75,750,713,665,626,566,456,333,220,867,810,759,698,659,35,650,605,554,508,410,309,175,807,786,722,674,614,551,27,532,496,428,356,264,142,747,710,695,638,581,529,449,23,419,368,285,199,116,662,635,602,575,526,452,392,342,18,297,243,160,86,578,563,505,484,477,404,348,306,232,14,187,125,66,474,446,407,389,365,330,273,208,169,134,9,101,57,386,345,327,294,261,229,196,157,110,95,80,5,45,235,184,172,151,154,113,98,83,54,42,39,32,0]/*PCT*/.map(v => v / 1000);

  /* ---------- the rules, for two to six players ---------- */
  const zeros = n => new Array(n).fill(0);
  const put = (h, i, n) => { n = Math.max(0, Math.min(n, h.stack[i])); h.stack[i] -= n; h.in[i] += n; h.tot[i] += n; h.pot += n; return n; };
  function deal(bb, stacks, btn, sb = bb >> 1) {
    const n = stacks.length, d = []; for (let i = 0; i < 52; i++) d.push(i); for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = d[i]; d[i] = d[j]; d[j] = x; }
    const h = { n, bb, sb, btn, hole: stacks.map((_, i) => [d[i], d[i + n]]), full: d.slice(2 * n, 2 * n + 5), board: [], street: 0, stack: stacks.slice(), start: stacks.slice(), in: zeros(n), tot: zeros(n), out: stacks.map(s => s <= 0), acted: stacks.map(() => false), open: stacks.map(() => true), pot: 0, cur: 0, last: bb, to: 0, over: false, raises: 0, limps: 0, pfAgg: -1, agg: -1, shown: false, won: zeros(n) };
    const nx = i => { do i = (i + 1) % n; while (h.out[i]); return i; };
    h.sbp = n === 2 ? btn : nx(btn); h.bbp = nx(h.sbp); put(h, h.sbp, h.sb); put(h, h.bbp, bb); h.cur = bb; h.to = (h.bbp + 1) % n; return progress(h);   // two-handed, the button posts the small blind and acts first before the flop
  }
  // seats counted from the button: 0 button, 1 small blind, 2 big blind, then the early seats round to the cutoff
  const posOf = (h, i) => (i - h.btn + h.n) % h.n;
  function legal(h) {
    const i = h.to, call = Math.max(0, Math.min(h.cur - h.in[i], h.stack[i])), maxTo = h.in[i] + h.stack[i], minTo = Math.min(maxTo, h.cur + Math.max(h.last, h.bb));   // a raise must be at least as big as the last bet or raise
    let other = false; for (let j = 0; j < h.n; j++) if (j !== i && !h.out[j] && h.stack[j] > 0) other = true;
    return { call, minTo, maxTo, canRaise: h.open[i] && other && h.stack[i] > call && maxTo > h.cur, check: call === 0 };
  }
  function payout(h) {
    const live = []; for (let i = 0; i < h.n; i++) if (!h.out[i]) live.push(i);
    if (live.length === 1) { h.won[live[0]] = h.pot; }
    else {   // side pots: each level of money in is contested only by the players who put that much in
      h.board = h.full.slice(); h.street = 3; h.shown = true; h.score = h.hole.map((c, i) => h.out[i] ? -1 : ev(c.concat(h.board)));
      const levels = Array.from(new Set(live.map(i => h.tot[i]))).sort((a, b) => a - b); let prev = 0, paid = 0;
      for (const lv of levels) { let amt = 0; for (let i = 0; i < h.n; i++) amt += Math.max(0, Math.min(h.tot[i], lv) - prev); const el = live.filter(i => h.tot[i] >= lv), best = Math.max.apply(null, el.map(i => h.score[i])), ws = el.filter(i => h.score[i] === best), share = Math.floor(amt / ws.length);
        ws.forEach(i => { h.won[i] += share; }); let odd = amt - share * ws.length; for (let k = 1; odd > 0 && k <= h.n; k++) { const i = (h.btn + k) % h.n; if (ws.indexOf(i) >= 0) { h.won[i]++; odd--; } } paid += amt; prev = lv; }
      if (h.pot > paid) { const best = Math.max.apply(null, live.map(i => h.score[i])); h.won[live.find(i => h.score[i] === best)] += h.pot - paid; }
    }
    for (let i = 0; i < h.n; i++) h.stack[i] += h.won[i]; h.over = true; return h;
  }
  function progress(h) {
    for (;;) {
      const live = [], can = []; for (let i = 0; i < h.n; i++) if (!h.out[i]) { live.push(i); if (h.stack[i] > 0) can.push(i); }
      if (live.length === 1) return payout(h);
      let need = can.filter(i => !h.acted[i] || h.in[i] < h.cur); if (can.length === 1 && h.in[can[0]] >= h.cur) need = [];   // nobody left to bet against
      if (need.length) { for (let k = 0; k < h.n; k++) { const i = (h.to + k) % h.n; if (need.indexOf(i) >= 0) { h.to = i; return h; } } }
      if (h.street === 3 || can.length <= 1) return payout(h);
      h.street++; h.board = h.full.slice(0, [0, 3, 4, 5][h.street]); h.in = zeros(h.n); h.cur = 0; h.last = h.bb; h.acted = h.acted.map(() => false); h.open = h.open.map(() => true); h.raises = 0; h.to = (h.btn + 1) % h.n;   // after the flop the first live player left of the button acts first
    }
  }
  function act(h, type, amt) {
    if (h.over) return h; const i = h.to, L = legal(h);
    if (type === 'fold' && L.check) type = 'check'; if (type === 'raise' && !L.canRaise) type = 'call';
    watch(h,i,type,L.call);
    if (type === 'fold') h.out[i] = true;
    else if (type === 'raise') { const to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(amt))), inc = to - h.cur; put(h, i, to - h.in[i]);
      if (inc >= h.last) { h.last = inc; h.open = h.open.map(() => true); }   // an all-in for less than a full raise does not reopen the betting
      h.cur = to; h.raises++; h.agg = i; if (h.street === 0) h.pfAgg = i; h.acted = h.acted.map(() => false); h.acted[i] = true; h.open[i] = false; }
    else { if (h.street === 0 && h.raises === 0 && L.call > 0) h.limps++; put(h, i, L.call); h.acted[i] = true; h.open[i] = false; }
    h.to = (i + 1) % h.n; return progress(h);
  }

  /* ---------- what the table knows, and what each opponent has worked out for itself ---------- */
  // Describe what the table saw. Keep one small line per seat, even for a
  // tournament checkpoint. A fold never records cards or a guessed motive.
  function watch(h,seat,type,call) {
    if (type==='fold') return;
    h.lines ??= Array(h.n).fill(null);
    const line=h.lines[seat] ??= {pre:0, calls:0, bets:0};
    if (type==='raise') {
      if (!h.street) line.pre=h.raises+1;
      else {
        line.bets++;
        line.last=h.street;
        if (line.check===h.street) line.checkRaise=h.street;
      }
    } else if (call) line.calls++;
    else line.check=h.street;
  }

  function draws(a, b, board) {   // rough count of outs to a flush or a straight
    const cs = [a, b].concat(board); let outs = 0, m = 0; const sc = [0, 0, 0, 0]; for (const c of cs) { sc[c & 3]++; m |= 1 << R(c); }
    if (sc[a & 3] === 4 || sc[b & 3] === 4) outs += 9; if (m & 16384) m |= 2; let w4 = 0;
    for (let hi = 14; hi >= 5; hi--) { let n = 0; for (let k = 0; k < 5; k++) n += (m >> (hi - k)) & 1; if (n === 4) w4++; else if (n === 5) return outs; }
    return outs + (w4 >= 2 ? 8 : w4 === 1 ? 4 : 0);
  }
  // one shared estimate of each player's hand from the betting everyone saw: bets lean strong with some air, checks lean weak, calls lean middling
  function mkTable(n) { return { pub: zeros(n).map(() => new Float32Array(1326).fill(1)) }; }
  function track(T, h, j, type, board, street) {
    const r = T.pub[j], live = [], sc = [];
    for (let i = 0; i < 1326; i++) { if (r[i] > 0 && (board.indexOf(CA[i]) >= 0 || board.indexOf(CB[i]) >= 0)) r[i] = 0; if (r[i] > 0) { live.push(i); sc.push(street === 0 ? 1 - openingRank[i] : ev([CA[i], CB[i]].concat(board))); } }
    const n = live.length; if (n < 2) return; const ord = live.map((_, k) => k).sort((x, y) => sc[x] - sc[y]);
    for (let k = 0; k < n; k++) { const i = live[ord[k]]; let p = k / (n - 1); if (street > 0 && street < 3) p = Math.min(1, p + draws(CA[i], CB[i], board) * (street === 1 ? .03 : .018));
      r[i] *= type === 'raise' ? .2 + 1.1 * p + (p < .18 ? .22 : 0) : type === 'call' ? .45 + .7 * p : 1.05 - .4 * p; }
  }
  const openingRank = CA.map((a,i)=>PCT[cls(a,CB[i])]);
  function equity(hole, board, opps, n) {   // chance of winning the pot against one sampled hand for each opponent, by dealing it out n times
    const used = new Uint8Array(52); for (const c of hole) used[c] = 1; for (const c of board) used[c] = 1;
    const lists = opps.map(o => { const idx = [], cum = []; let t = 0;
      for (let i = 0; i < 1326; i++) {
        const w = o.f && !o.f[i] ? 0 : o.w[i];
        if (w > 0 && !used[CA[i]] && !used[CB[i]]) {
          // Even a focused observer allows for unlikely starting hands.
          t += o.trust && openingRank[i]>o.width ? w*(1-o.trust) : w;
          idx.push(i); cum.push(t);
        }
      }
      if (!t) for (let i = 0; i < 1326; i++) if (!used[CA[i]] && !used[CB[i]]) { t += 1; idx.push(i); cum.push(t); } return { idx, cum, t }; });
    let win = 0, cnt = 0; const nb = board.length, need = 5 - nb, mine = hole.concat(board), bd = board.slice(), taken = [], oh = [];
    for (let k = 0; k < n; k++) {
      taken.length = 0; oh.length = 0; let ok = true;
      for (const L of lists) { let a = 0, b = 0, tries = 0; do { const x = rnd() * L.t; let lo = 0, hi = L.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (L.cum[m] > x) hi = m; else lo = m + 1; } a = CA[L.idx[lo]]; b = CB[L.idx[lo]]; } while ((used[a] || used[b]) && ++tries < 14);
        if (used[a] || used[b]) { ok = false; break; } used[a] = used[b] = 1; taken.push(a, b); oh.push(a, b); }
      if (ok) { mine.length = 2 + nb; bd.length = nb; for (let j = 0; j < need; j++) { let c; do c = Math.floor(rnd() * 52); while (used[c]); used[c] = 1; taken.push(c); mine.push(c); bd.push(c); }
        const s1 = ev(mine); let tie = 1, lose = false; for (let q = 0; q < oh.length; q += 2) { const s2 = ev([oh[q], oh[q + 1]].concat(bd)); if (s2 > s1) { lose = true; break; } if (s2 === s1) tie++; } if (!lose) win += 1 / tie; cnt++; }
      for (const c of taken) used[c] = 0;
    }
    return cnt ? win / cnt : 1 / (opps.length + 1);
  }
  // Stable personal variation and presentation must never advance the deal or decision stream.
  function fraction(key) {
    let x = 2166136261;
    for (let i = 0; i < key.length; i++) x = Math.imul(x ^ key.charCodeAt(i), 16777619);
    x = Math.imul(x ^ x >>> 16, 0x7feb352d);
    x = Math.imul(x ^ x >>> 15, 0x846ca68b);
    return ((x ^ x >>> 16) >>> 0) / 4294967296;
  }
  function mood(bot) {
    const {tilt, losses, visible, rival, condition, hands, hot=0, memory=[]} = bot;
    return {tilt, losses, visible, rival, condition, hands, hot, memory};
  }
  function mkBot(p, n, state, sessionKey) {
    const roll = sessionKey == null ? 1 : fraction(p.id + '/visit/' + sessionKey);
    return {p, n, tilt:state?.tilt ?? 0, losses:state?.losses ?? 0, visible:state?.visible ?? 0,
      hands:state?.hands ?? 0, rival:state?.rival ?? null,
      hot:state?.hot ?? 0, memory:state?.memory ?? [],
      condition:state?.condition ?? (roll < .06 ? 'drinking' : roll < .13 ? 'tired' : '')};
  }
  function botStart(bot, h, me, ids) {
    bot.me = me;
    bot.n = h.n;
    bot.ids = ids ?? bot.ids ?? Array.from({length:h.n}, (_,i)=>i);
    bot.reacted = false;
  }
  // Remember one broad impression per familiar face. A recent encounter
  // replaces the previous one, so even a good player can overreact to it.
  function remember(bot,h) {
    const skill=bot.p.skill ?? 2;
    if (!skill || bot.p.habit) return;
    const memory=[];
    for (let j=0;j<h.n;j++) {
      const line=h.lines?.[j];
      if (!line || j===bot.me) continue;
      const seen=h.shown && !h.out[j], id=bot.ids[j];
      const strength=seen ? catOf(h.score[j]) : 0;
      const cue=seen && line.last===3 && !strength ? 'bluff' :
        seen && line.bets && strength>=3 && strength>catOf(ev(h.board)) ? 'value' :
        line.bets>=2 || line.pre>=2 ? 'pressure' :
        line.calls>=2 && !line.bets && !line.pre ? 'passive' : '';
      if (!cue) continue;
      const chance=.26+skill*.16-bot.tilt*.003;
      if (cue!=='bluff' && fraction(bot.p.id+'/'+bot.hands+'/'+id)>=chance) continue;
      const item={id,cue,age:0};
      if (cue==='bluff'||cue==='value') memory.unshift(item);
      else memory.push(item);
    }
    for (const prior of bot.memory||[]) {
      if (prior.age<4+2*skill && !memory.some(m=>m.id===prior.id)) memory.push({...prior,age:prior.age+1});
    }
    bot.memory=memory.slice(0,skill+1);
  }
  function reputation(bot,seat) {
    const note=bot.memory?.find(m=>m.id===bot.ids[seat]);
    if (!note) return 0;
    const weight={passive:-.85,value:-.6,pressure:.55,bluff:1};
    return weight[note.cue]*.8**note.age;
  }


  function botEnd(bot, h) {
    if (!h.over || bot.reacted) return '';
    bot.reacted = true;
    bot.hands++;
    remember(bot,h);
    const {p, me} = bot, loss = h.start[me] - h.stack[me];
    bot.hot = loss<=-15*h.bb ? 3 : Math.max(0,(bot.hot||0)-1);
    const winner = h.won.indexOf(Math.max(...h.won)), lost = loss >= h.bb * 2;
    // Only an exposed showdown can explain who got lucky or whose bluff was caught.
    const seen = lost && h.shown && !h.out[me] && winner !== me;
    const turn = seen && h.board.slice(0,4);
    const beaten = seen && h.score[winner] > h.score[me] &&
      ev(h.hole[me].concat(turn)) > ev(h.hole[winner].concat(turn));
    const caught = seen && h.agg === me && h.raises > 0 && catOf(h.score[me]) === 0;
    bot.losses = lost ? Math.min(5,bot.losses+1) : Math.max(0,bot.losses-1);
    const shock = lost ? 7 + Math.min(38, loss/h.bb*1.6) + 35*loss/h.start[me] +
      (bot.losses-1)*9 + (beaten ? 28 : caught ? 19 : 0) : 0;
    const previous = bot.tilt;
    const rest = (p.recovery ?? 12) * (lost ? .25 : loss < 0 ? 1.6 : 1);
    bot.tilt = clamp(Math.round(previous - rest + shock * (p.tilt || 0) * (bot.condition ? 1.25 : 1)),0,100);
    bot.rival = !bot.tilt ? null : lost && winner !== me ? bot.ids[winner] : bot.rival;
    // A loss affects the next read only when the reaction shows.
    const old = bot.visible;
    bot.visible = Math.floor(bot.tilt * (p.expression ?? 0) / 20);
    if (!bot.visible && old) return p.name + ' takes a slow breath and settles back.';
    if (bot.visible < old) return p.name + ' loosens their grip on the rail.';
    if (bot.visible === old) return '';
    const line = {
      revenge:' stares across the felt and clenches a fist.',
      chase:' drums both hands on the rail.',
      retreat:' hunches over the table.',
      impatient:' raps the table sharply.'
    };
    return p.name + (bot.visible === 1 ? ' presses their lips together.' : line[p.reaction] ?? line.impatient);
  }
  function circle(bot) {
    const strain=bot.condition==='drinking' ? 2 : bot.condition==='tired' ? 1 : 0;
    const tell=bot.visible ?? 0;
    return clamp((bot.p.sql ?? 4) - strain - tell - (tell>=4 ? 1 : 0), 0, 8);
  }

  // Their own judgement, using only their cards and the board so far. The public
  // projection can be held steady, or convey confidence through a big wager.
  function judgement(bot,h) {
    const [a,b] = h.hole[bot.me];
    if (!h.street) return 1 - PCT[cls(a,b)];
    const made = catOf(ev([a,b,...h.board])), weak = bot.p.skill === 0;
    const pair = R(a)===R(b) || h.board.some(c=>R(c)===R(a)||R(c)===R(b));
    const top = Math.max(...h.board.map(R));
    const high = R(a)===top || R(b)===top || (R(a)===R(b) && R(a)>top);
    const draw = h.street < 3 ? draws(a,b,h.board) : 0;
    let value = made>=3 ? .95 : made===2 && pair ? .81 : pair ?
      (high ? .71 : .4) + (weak ? .16 : 0) : Math.max(R(a),R(b))===14 ? .22 : .11;
    if (draw >= 4) value += (draw >= 8 ? .21 : .09) + bot.p.chase;
    return Math.min(1,value);
  }
  function impression(bot,h,move) {
    const cover = (bot.p.deception ?? 0) * (1-.1*(bot.visible||0));
    const display = move?.type==='raise' ? .85 : move?.type==='check' ? .36 : .52;
    const bias = bot.tilt/500 * (bot.p.reaction==='retreat' ? -1 : 1);
    const confidence = judgement(bot,h);
    // Enthusiastic beginners give a particularly strong outward signal with top pair.
    const felt = confidence + bias + (bot.p.skill===0 && confidence>.8 ? .06 : 0);
    return clamp(Math.round(4 * (felt + cover*(display-felt))),0,4);
  }
  function timing(bot,h,move) {
    const {call} = legal(h), stack = h.stack[bot.me], strength = judgement(bot,h);
    const price = Math.max(call,move.type==='raise' ? move.amt-h.in[bot.me] : 0);
    const key = [bot.p.id,bot.hands,h.btn,h.street,h.pot,bot.me].join('/');
    const roll = fraction(key), variation = fraction(key+'/pace');
    const large = price >= stack*.4 || (h.street>0 && price >= h.pot*.7);
    const easy = move.type==='fold' && strength<.42 || move.type==='check' && strength<.32;
    const unsure = move.type==='raise' && strength < .47 ||
      (call>0 && Math.abs(strength - (h.street ? .44 : .68)) < .14);
    const slow = roll < .045 || (unsure && roll > .13);
    const urgent = bot.p.reaction==='impatient' && bot.tilt>=30;
    let low = 500, span = 900;
    if (easy && !slow) { low = 200; span = 470; }
    else if (slow && price>=stack && roll>.94) { low = 3300; span = 3500; }
    else if (slow && large && h.street>=2) { low = 1900; span = 3000; }
    else if (slow || large && roll>.55) { low = 1150; span = 2200; }
    const pace = (bot.p.pace ?? 1) * (urgent ? .65 : bot.condition==='tired' ? 1.15 : 1);
    const ms = clamp(Math.round((low+span*variation+h.street*65)*pace),200,7000);
    return {ms,cue:ms<=440 ? 'without hesitation' : ms>=2400 ? 'after a long pause' : ''};
  }

  /* ---------- how an opponent plays ---------- */
  const pickOf = a => a[Math.floor(rnd() * a.length)], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const RFI = [.44, .38, .5, .16, .2, .27];   // share of hands raised first in from each seat: button, small blind, (big blind), early, middle, cutoff
  function position(h,i) {
    if (h.n===2) return i===h.btn ? 0 : 2;
    const seat = posOf(h,i);
    return seat < 3 ? seat : seat + 6-h.n;
  }
  // Share of the 1/2 field, nearest existing archetype, loose starting range,
  // chance to attack a premium or a marginal hand, and postflop bet frequency.
  // The other 3% use the existing position and equity strategy.
  const habits = {
    tight:    {share:8,  style:1, range:.06, premium:.48, marginal:.01, pressure:.7},
    cautious: {share:15, style:1, range:.24, premium:.58, marginal:.07, pressure:.8},
    loose:    {share:30, style:2, range:.45, premium:.47, marginal:.08, pressure:.78},
    station:  {share:25, style:0, range:.65, premium:.31, marginal:.04, pressure:.45},
    any:      {share:8,  style:0, range:.95, premium:.25, marginal:.03, pressure:.27},
    lively:   {share:8,  style:3, range:.51, premium:.86, marginal:.49, pressure:.83},
    maniac:   {share:3,  style:3, range:.78, premium:.95, marginal:.76, pressure:1.4}
  };
  const regularHabits = new Map([
    ['regular-1','cautious'], ['regular-2','loose'], ['regular-3','lively'],
    ['regular-4','station'], ['regular-5','station'],
    ['gallery-2','loose'], ['gallery-3','any'], ['gallery-4','loose']
  ]);
  function habitFor(id,bb,skill,draw) {
    if (bb===2) {
      if (regularHabits.has(id)) return regularHabits.get(id);
      if (draw('skill')>=.97) return null;
    } else if (skill) return null;
    let roll=97*draw('habit');
    return Object.keys(habits).find(key=>(roll-=habits[key].share)<0);
  }
  function preference(p,a,b) {
    const high=Math.max(R(a),R(b)), low=Math.min(R(a),R(b));
    const suited=SU(a)===SU(b), pair=high===low;
    const gap=high-low, connected=gap===1 || (high===14&&low===2);
    const favorite=cls(a,b)===p.favorite;
    const like=feature=>feature===p.likes;
    // Hands that are fun to see a flop with can outrank disconnected high cards.
    let bonus=pair ? (like('pairs') ? .42 : .23) : 0;
    if (suited) bonus+=like('suited') ? .26 : .07;
    if (connected) bonus+=like('connectors') ? .24 : .11;
    if (suited&&gap<=2) bonus+=.2;
    if (!pair&&!suited&&gap>4&&low<9) bonus-=.15;
    if (like('aces')&&high===14 || like('faces')&&high>=11) bonus+=.23;
    return favorite ? Math.max(.75,bonus) : bonus;
  }
  function decide(bot, h, T) {
    const p = bot.p, w = h.to, L = legal(h), hole = h.hole[w], pot = h.pot, call = L.call, bb = h.bb;
    // The current hand in an older Open save has an archetype but no preferences.
    const habit=p.habit || (p.skill===0 && ['station','cautious','loose','lively'][p.style]);
    const range=habits[habit];
    const heat = bot.tilt/100, chasing = p.reaction==='chase' ? heat : 0;
    const retreat = p.reaction==='retreat' ? heat : 0;
    const revenge = p.reaction==='revenge' && bot.rival!=null && bot.ids[h.agg]===bot.rival;
    const rush = (revenge ? 1.6 : p.reaction==='impatient' ? 1 : 0)*heat;
    const drink = bot.condition==='drinking' ? .1 : 0;
    const hot = bot.protect ? 0 : (bot.hot||0)/3, caution = bot.protect ? 1 : 0;
    const focus = clamp((p.skill ?? 2)/3 - .85*heat - 2.8*drink - .12*hot -
      (bot.condition==='tired' ? .16 : 0),0,1);
    const bluffK = p.bluff * (1 + rush - retreat*.65 + hot*.15 - caution*.25);
    const station = p.station + .18*chasing - .09*retreat + drink + .035*hot - .04*caution;
    const aggression = 1 + rush*.6 - retreat*.6 + hot*.12;
    const looseness = .48*heat - .98*retreat + drink + .12*hot - .22*caution;
    const agg = p.agg * aggression, loose = p.open/.82 + looseness;
    const raiseTo = x => { let to = Math.max(L.minTo, Math.min(L.maxTo, Math.ceil(x))); if (to > .62 * L.maxTo) to = L.maxTo; return L.canRaise ? { type: 'raise', amt: to } : { type: call ? 'call' : 'check' }; };
    const CALL = { type: call ? 'call' : 'check' }, FOLD = { type: call ? 'fold' : 'check' }; let opp = 0; for (let j = 0; j < h.n; j++) if (j !== w && !h.out[j]) opp++;
    if (h.street === 0) {
      const rank = PCT[cls(hole[0], hole[1])];
      const pc = rank + (rnd() - .5) * 2 * p.noise, lvl = h.raises, size = h.cur / bb, pos = position(h,w), blind = pos === 2 || (pos === 1 && h.n > 2);
      if (rush && lvl>0 && pc<.54 && rnd()<rush*.24) return raiseTo(h.cur*2.6);
      if (range) {
        const taste=preference(p,hole[0],hole[1]);
        const late=pos===0||pos===5||blind;
        const willing=range.range + (late ? .025 : -.03) + (h.limps ? .055 : 0) +
          looseness*.45 + (p.spread||0);
        const cost=1/(1+.12*Math.max(0,size-2)+.35*Math.max(0,lvl-1));
        const enter=(!lvl && habit==='any') || rank<.01 || pc<=Math.max(.025,(willing+taste)*cost);
        if (!enter) return FOLD;
        const premium=pc<.08;
        const attack=(premium ? range.premium : range.marginal)*aggression;
        const resist=lvl===0 ? 1 : premium ? .4 : .18/lvl;
        if (rnd()<attack*resist) return raiseTo(lvl ? h.cur*(2+rnd()) : bb*(2+Math.floor(rnd()*4)));
        return CALL;
      }
      const mine = clamp(RFI[pos] * loose, .05, .95);
      if (lvl === 0) {   // nobody has raised
        if (h.limps === 0 && pos !== 2) { if (pc >= mine) return FOLD; return rnd() < p.limp * (pc < .1 ? .25 : 1) ? CALL : raiseTo(bb * (2.2 + rnd() * .6)); }   // first in: raise, never just the minimum
        if (pc < mine * .55 * agg) return raiseTo(bb * (3 + h.limps + rnd()));   // punish the limpers with a real raise
        return pos === 2 || pc < mine * 1.2 + p.limp * .3 + station ? CALL : FOLD;
      }
      const src = (h.n === 2 ? .8 : RFI[position(h,h.agg)]) * (1+.35*focus*reputation(bot,h.agg));
      const price = clamp(2.5 / size, .45, 1.25), lean = (p.def / .58) * price;
      if (lvl === 1) {   // facing one raise: reraise the best hands and a few bluffs, call a middle band, fold the rest
        const v3 = .03 + .07 * src, callTo = clamp((pos === 2 ? .12 + .85 * src : blind ? .06 + .2 * src : .06 + .27 * src) * lean + station * 2 - p.nit * 2 + .02 * (opp - 1), .04, .92), b3 = p.tb * .4 * src / .44;
        if (pc < v3 || (pc > callTo - b3 && pc < callTo)) return raiseTo(h.cur * (pos === 0 || pos >= 3 ? 3 : 3.6) + rnd() * bb);
        return pc < callTo ? CALL : FOLD;
      }
      if (lvl === 2) { if (pc < .028 || (pc > .2 && pc < .2 + .012 * bluffK)) return raiseTo(h.cur * 2.3); return pc < Math.min(.3, (.075 + (h.n === 2 ? .22 : 0) + station - p.nit) * 9 / Math.max(7, size)) ? CALL : FOLD; }
      return pc < .022 ? raiseTo(L.maxTo) : pc < .045 + station * .5 ? CALL : FOLD;
    }
    const st=h.street, board=h.board;
    if (st===3) {
      const made=ev(hole.concat(board)), shared=ev(board);
      // Everyone recognises a private monster. Shared quads with a weak
      // kicker are different, as are hands that just play the board.
      if (catOf(made)>=7 && (catOf(shared)<7 || catOf(made)===8 && made>shared))
        return raiseTo(h.cur+(pot+call)*pickOf([.5,.66,.75,1]));
      if (made===shared && catOf(shared)>=7) return CALL;
    }
    if (range || focus<.18) {
      // Beginners and distracted regulars concentrate on their own cards.
      const value = judgement(bot,h), wild = p.style===3;
      const attack = value>.8 ? .55 : value>.44 ? .19 : .055;
      const trap=habit==='station'||habit==='any';
      if (rnd()<agg*(range?.pressure??.8)*(wild ? attack+.14 : attack)/(call ? (trap ? 6 : 3.5) : 1)) {
        return raiseTo(h.cur + (pot+call)*pickOf(wild ? [.66,1,1.5] : [.25,.33,.5]));
      }
      const price = call / (pot+call);
      const worry = call>=bb*30 ? .32 : call>=bb*10 ? .17 : call>=h.stack[w]*.5 ? .08 : 0;
      const curiosity=trap ? (habit==='any' ? .14 : .07) : 0;
      const whim=(.04+station*.55+curiosity)*(worry && value<.3 ? .2 : 1);
      return !call || value+station+curiosity+(.5-rnd())*.24 >= .26+price*.64+worry ||
        rnd()<whim ? CALL : FOLD;
    }
    const opps=[];
    let behind=0, sticky=0;
    for (let j=0;j<h.n;j++) {
      if (j===w || h.out[j]) continue;
      if (!h.acted[j] && h.stack[j]) behind++;
      const line=h.lines?.[j], read=reputation(bot,j);
      if (read<0) sticky=Math.max(sticky,-read);
      const width=line?.pre>=2 ? .095 : line?.pre ? RFI[position(h,j)] : .55;
      opps.push({w:T.pub[j],width:width*(1+.55*read),trust:line ? .79*focus : 0});
    }
    let e = equity(hole, board, opps, p.sims || 200) + (rnd() - .5) * 2 * p.noise;
    const made = ev(hole.concat(board)), dr = st < 3 ? draws(hole[0], hole[1], board) : 0, top = Math.max.apply(null, board.map(R));
    if (call && catOf(made)<=1) {
      // A raise into several players tells a different story from one bet
      // heads up. A recent bluff can outweigh good evidence for a fold.
      const line=h.lines?.[h.agg], read=reputation(bot,h.agg);
      const pressure=(h.raises>=2 ? .14 : 0) + (line?.checkRaise===st ? .07 : 0) +
        (line?.bets>=2 ? .06 : 0) + (h.lines?.[h.pfAgg]?.pre>=2 ? .06 : 0) +
        (opp>1 ? .055 : 0) + (behind ? .035 : 0);
      const risk=clamp(call/(pot+call)*3.2,.2,1);
      // Attention drifts, and a single memory can be discounted entirely.
      const concern=pressure*(.45+.55*rnd())-read*rnd()*.23;
      e-=focus*risk*concern*(dr>=8 ? .25 : dr ? .6 : 1);
    }
    if (p.tp && catOf(made) === 1 && (R(hole[0]) === top || R(hole[1]) === top)) e += p.tp;   // falls in love with top pair
    const led = h.pfAgg === w, val = opp <= 1 ? .62 : opp === 2 ? .5 : .42, med = val - .2, big = opp <= 1 ? .8 : opp === 2 ? .68 : .6, crowd = opp <= 1 ? 1 : opp === 2 ? .45 : .2;   // more players in means a lower share is a strong hand, and far fewer bluffs
    if (call === 0) {
      const frac = e > big + .05 ? pickOf([.66, .75, 1]) : e > val + .08 ? pickOf([.5, .66, .75]) : pickOf([.33, .5]), bet = Math.max(bb, pot * frac);
      if (e >= val) return rnd() < Math.min(.95, (st === 3 ? .9 : .78) * agg) ? raiseTo(bet) : CALL;   // bets for value, and now and then checks a big hand
      if (e >= med) return rnd() < (.2 * agg + (st === 1 && led ? .3 : 0)) * (crowd + 1) / 2 ? raiseTo(Math.max(bb, pot * .33)) : CALL;
      let bf = ([0, .4, .3, .24][st] * bluffK + (dr >= 8 ? .3 : dr >= 4 ? .12 : 0) + (st === 1 && led ? .18 : 0)) * crowd; if (st === 3 && e > med * .6) bf *= .4;   // bluffs with draws and with nothing, not with hands that can win a showdown
      bf*=1+focus*((behind ? -.25 : .12)-sticky*.6);
      return rnd() < bf ? raiseTo(Math.max(bb, pot * pickOf(st === 3 ? [.66, 1] : [.5, .66]))) : CALL;
    }
    const odds = call / (pot + call), margin = .03 + p.nit * (st === 3 ? 1.7 : 1) - station;   // the price of the call against the chance of winning
    if (e >= big && rnd() < .55 * agg) return raiseTo(h.cur + (pot + call) * pickOf([.6, .8, 1]));
    if (e >= odds + margin) return CALL;
    if (dr && e >= odds - .07 - p.chase) return CALL;
    if (dr >= 8 && rnd() < .1 * bluffK * agg * crowd) return raiseTo(h.cur * 2.8);
    if (e > odds * .6 && rnd() < (.16 - p.nit) * crowd) return CALL;   // calls light some of the time so it cannot be bluffed off every hand
    return FOLD;
  }

  function readForm(circle, seed) {
    const course=typeof Learning==='undefined'?require('./learning'):Learning;
    return course.business(circle,seed);
  }
  function readTell({street,moves,names},grade) {
    if(grade==='wrong')return '';
    const prior=moves.filter(move=>move.street===street&&move.seat!==0&&move.type!=='fold');
    const bets=prior.filter(move=>move.type==='raise');
    const last=bets.at(-1)||prior.at(-1);
    if(!last)return 'No opponent has made a voluntary move on this street yet.';
    if(grade!=='correct')return bets.length?
      'You notice chips going in by choice this street.':'You have seen only checks or calls this street.';
    const name=names[last.seat], earlier=moves.slice(0,moves.lastIndexOf(last)).filter(move=>move.seat===last.seat);
    const previous=earlier.at(-1);
    if(last.type==='raise'){
      if(previous?.street===street&&previous.type==='check')return name+' checked, then raised when the wager came back around.';
      if(previous&&['check','call'].includes(previous.type)){
        return name+' was content to '+previous.type+' before this wager. This time they pushed enough chips forward to '+(last.call?'raise.':'open the betting.');
      }
      if(earlier.some(move=>move.type==='raise'))return name+' has put extra chips in more than once this hand.';
      if(last.stack>0&&last.amount>=last.stack/3)return name+' moved at least a third of their remaining stack into this wager.';
      return last.call?name+' counted out more than the call.':name+' moved chips forward before anyone else bet.';
    }
    if(last.type==='call'&&earlier.some(move=>move.type==='call'))return name+' has matched more than one wager without raising this hand.';
    if(last.type==='call')return name+' matched the wager and left the rest of their chips in place.';
    return name+' passed the action without touching their stack.';
  }

  const SOLID = { open: .82, limp: 0, def: .58, tb: .15, agg: 1, bluff: 1, station: 0, nit: 0, chase: 0, tp: 0, tilt: 0, noise: .03, sims: 200, sql: 4 };
  const ARCH = [
    { tag: 'calls too much', open: 1.15, limp: .55, def: .8, tb: .04, agg: .6, bluff: .3, station: .12, chase: .08, tp: .05, noise: .08 },
    { tag: 'waits for big hands', open: .55, limp: .1, def: .38, tb: .06, agg: .8, bluff: .35, nit: .07, noise: .06 },
    { tag: 'chases every draw', open: 1.05, limp: .4, def: .7, tb: .05, agg: .7, bluff: .6, station: .05, chase: .14, tp: .06, noise: .06 },
    { tag: 'bets at everything', open: 1.5, def: .72, tb: .24, agg: 1.4, bluff: 1.75, station: .05, noise: .05 },
    { tag: 'steams after a loss', open: .9, limp: .05, def: .6, tb: .12, agg: 1.05, bluff: .9, tp: .12, tilt: 1, noise: .04 },
    { tag: 'folds rivers', open: .78, def: .5, tb: .12, agg: 1.1, bluff: .8, nit: .05, noise: .035 },
    { tag: 'fires too many barrels', open: .9, def: .6, tb: .17, agg: 1.2, bluff: 1.45, noise: .03 },
    { tag: 'gives little away', bluff: .9, noise: .025 },
  ];
  const NAMES = 'Marl Wren Dob Jessa Hask Pell Oda Brin Tolly Sark Mirren Cade Ilka Voss Nan Garrow Lys Bram Edda Fitch Rook Sable Thane Una Wick Yara Zeb Anse Corin Dru Elow Gale Hesper Ivo Jory Kes Lorn Mott Nix Orla'.split(' ');
  const ROOM = [{ bb: 2, guard: 'open' }, { bb: 4, guard: 'open' }, { bb: 10, guard: 'open' }, { bb: 20, guard: 'keyed' }, { bb: 50, guard: 'coded' }, { bb: 100, guard: 'logged' }, { bb: 200, guard: 'logged' }, { bb: 500, guard: 'logged' }];
  // Recreational, competent, strong and elite. Use the usual game for a person's
  // enduring profile, then the actual stakes to weight visits by that person.
  const fields = [[90,9,1,0],[80,17,3,0],[65,25,9,1],[50,32,16,2],
    [35,35,25,5],[25,35,30,10],[20,25,40,15],[15,20,40,25]];
  function field(bb) {
    return fields[ROOM.findLastIndex(room=>room.bb<=bb)] ?? fields[0];
  }
  const seatWeight = (p,bb) => field(bb)[p.skill] / Math.max(1,field(p.bb)[p.skill]);
  function person(id,name,bb) {
    const draw = key=>fraction(id+'/'+key);
    const choose = (key,list)=>list[Math.floor(draw(key)*list.length)];
    let roll = draw('skill')*100;
    // Anchor a wealthy caller and a reckless opener even when all visitors are away.
    const skill = id==='regular-37' ? 0 : field(bb).findIndex(weight=>(roll-=weight)<0);
    const habit=id==='regular-37' ? 'station' : habitFor(id,bb,skill,draw);
    const style = habits[habit]?.style ?? choose('style',bb===2 ? [5,7] : [0,1,2,3,4,5,6,7]);
    const type = ARCH[style], p = {...SOLID,id,name,bb,skill,style,tag:type.tag};
    if (habit) {
      p.habit=habit;
      p.likes=choose('likes',['aces','pairs','faces','suited','connectors']);
      // Favorite starting classes, in order: 97s, 72o, 64s, T8s, 94o, 85s.
      p.favorite=choose('favorite',[cls(28,20),cls(20,1),cls(16,8),cls(32,24),cls(28,9),cls(24,12)]);
      p.spread=(draw('spread')-.5)*.05;
    }
    for (const key of ['open','limp','def','tb','agg','bluff','station','nit','chase','tp','noise']) {
      if (type[key]!=null) p[key] += (type[key]-p[key])*[1,.7,.38,.18][skill];
    }
    p.open *= .91 + .18*draw('range');
    p.agg *= .88 + .24*draw('aggression');
    p.sql = clamp(Math.round(skill*2 + draw('circle')*4 - 1),0,8);
    p.deception = .15*skill + draw('cover')*.45;
    p.tilt = choose('temper',[0,.18,.45,.6,.85,1,1.35,1.65]);
    p.expression = choose('expression',[0,.33,.55,.75,.95]);
    p.recovery = Math.round(6+draw('recovery')*16);
    p.reaction = choose('reaction',['revenge','retreat','chase','impatient']);
    p.pace = .82 + draw('pace')*.36;
    return p;
  }
  function regulars(r) {
    const start = (r-1)*5;
    return NAMES.slice(start,start+5).map((name,i)=>person('regular-'+(start+i+1),name,ROOM[r-1].bb));
  }
  return { SOLID, ARCH, ROOM, regulars, person, seatWeight, mood, circle, impression, timing,
    ev, catOf, CAT, R, SU, SUITS, SYM, RCH, name, deal, legal, act, posOf, equity, draws, mkTable, track, mkBot, botStart, botEnd, decide, readForm, readTell, PCT, cls, CA, CB, withRandom(fn, operation) {
    const previous = rnd;
    rnd = fn;
    try { return operation(); } finally { rnd = previous; }
  }, seed: f => { rnd = f; } };
})();
if (typeof module !== 'undefined') module.exports = Poker;
