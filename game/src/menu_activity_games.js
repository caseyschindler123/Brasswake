/* Roulette options and stakes are projected from the same wager rules as settlement. */
const MenuActivityGames = (() => {
  const rules = typeof module !== 'undefined' && module.exports ? require('./casino') : House;
  const poker = typeof module !== 'undefined' && module.exports ? require('./poker') : Poker;
  const inventory = typeof module !== 'undefined' && module.exports ? require('./poker_chips') : PokerChips;
  const entrySheet = Object.freeze({ layout: 'sheet', surface: 'tavern', actionLayout: 'choices' });
  const rouletteChips = Object.freeze([1, 2, 5]);
  const pages = [{
    id: 'games.directory', title: 'Games', family: 'directory', entryPoints: ['casino'],
    states: ['casino', 'poker'], fixtures: ['games.casino', 'games.poker.dealer'],
    actions: [
      { id: 'games.directoryPoker', label: 'Poker rules and buy-in', role: 'primary', command: 'games.directoryPoker', destination: 'games.poker.rules' },
      { id: 'games.directoryWheel', label: 'Roulette', role: 'primary', command: 'games.directoryWheel', destination: 'games.wheel' },
      { id: 'games.directoryBlackjack', label: 'Blackjack', role: 'primary', command: 'games.directoryBlackjack', destination: 'games.blackjack' },
      { id: 'games.directoryCapital', label: 'Capital Open', role: 'secondary', command: 'games.directoryCapital', destination: 'games.tournament' },
      { id: 'games.directoryExam', label: 'Choose exam area', role: 'secondary', command: 'games.directoryExam' }
    ]
  }, {
    id: 'games.poker.rules', title: 'Poker rules and buy-in', family: 'fieldGuide',
    entryPoints: ['casino.poker.rules'], states: ['ready', 'unaffordable'],
    fixtures: ['games.poker.buy-in'],
    actions: [{ id: 'games.pokerSit', label: 'Join the table', role: 'primary', command: 'games.pokerSit' }]
  }, {
    id: 'games.tournament', title: 'Capital Open', family: 'directory',
    entryPoints: ['capitalroom'], states: ['closed', 'ready', 'saved', 'completed'],
    fixtures: ['games.capital.room'],
    actions: [
      { id: 'games.capitalEnter', label: 'Enter Capital Open', role: 'primary', command: 'games.capitalEnter' },
      { id: 'games.capitalResume', label: 'Resume Capital Open', role: 'primary', command: 'games.capitalResume' },
      { id: 'games.capitalForfeit', label: 'Forfeit entry', role: 'destructive', command: 'games.capitalForfeit', destination: 'games.tournament.forfeit' }
    ]
  }, {
    id: 'games.tournament.forfeit', title: 'Forfeit Capital Open?', family: 'activity',
    entryPoints: ['games.capitalForfeit'], states: ['ready'], fixtures: ['games.capital.forfeit'],
    actions: [{ id: 'games.capitalConfirm', label: 'Forfeit', role: 'destructive', command: 'games.capitalConfirm' }]
  }, {
    id: 'games.wheel.analysis', title: 'Northline practice', family: 'activity', workspace: true,
    entryPoints: ['casino.wheel.study', 'casino.wheel.bet'], states: ['study', 'bet', 'feedback'],
    fixtures: ['games.wheel.study', 'games.wheel.bet'],
    actions: [
      { id: 'games.wheelMode', label: 'Choose exercise', role: 'secondary', command: 'games.wheelMode' },
      { id: 'games.wheelRun', label: 'Run query', role: 'primary', command: 'games.wheelRun' }
    ]
  }, {
    id: 'games.poker', title: 'Poker', family: 'activity', workspace: true, guarded: true,
    entryPoints: ['casino.poker', 'capitalpoker'], states: ['waiting', 'turn', 'reading', 'settled'],
    fixtures: ['games.poker', 'games.capital'],
    actions: [
      { id: 'games.pokerAct', label: 'Play', role: 'primary', command: 'games.pokerAct' },
      { id: 'games.pokerNext', label: 'Next hand', role: 'primary', command: 'games.pokerNext' },
      { id: 'games.pokerRun', label: 'Run query', role: 'primary', command: 'games.pokerRun' },
      { id: 'games.pokerBack', label: 'Back to table', role: 'secondary', command: 'games.pokerBack' },
      { id: 'games.pokerLeave', label: 'Cash out', role: 'secondary', command: 'games.pokerLeave' },
      { id: 'games.pokerHistory', label: 'Hand history', role: 'secondary', command: 'games.pokerHistory', destination: 'games.poker.history' }
    ]
  }, {
    id: 'games.poker.history', title: 'Hand history', family: 'report', entryPoints: ['games.pokerHistory'],
    states: ['current', 'previous'], fixtures: ['games.poker.history'],
    actions: [{ id: 'games.pokerRecord', label: 'Choose hand', role: 'secondary', command: 'games.pokerRecord' }]
  }, {
    id: 'games.blackjack', title: 'Blackjack', family: 'activity', workspace: true, guarded: true, entryPoints: ['casino.blackjack'],
    states: ['ready', 'live', 'result'], fixtures: ['games.blackjack'],
    actions: [
      { id: 'games.blackjackBet', label: 'Bet', role: 'primary', command: 'games.blackjackBet' },
      { id: 'games.blackjackMove', label: 'Play', role: 'primary', command: 'games.blackjackMove' },
      { id: 'games.blackjackPractice', label: 'SQL practice', role: 'secondary',
        command: 'games.blackjackPractice', destination: 'games.blackjack.count' }
    ]
  }, {
    id: 'games.blackjack.count', title: 'Northline practice', family: 'activity', workspace: true,
    entryPoints: ['casino.count'], states: ['ready', 'feedback'], fixtures: ['games.count'],
    actions: [{ id: 'games.blackjackCount', label: 'Run query', role: 'primary', command: 'games.blackjackCount' }]
  }, {
    id: 'games.wheel', title: 'Roulette', family: 'activity', workspace: true, entryPoints: ['casino.roulette'],
    states: ['ready', 'unaffordable', 'result'], fixtures: ['games.roulette'],
    actions: [
      { id: 'games.wheelSelect', label: 'Choose bet', role: 'secondary', command: 'games.wheelSelect' },
      { id: 'games.wheelChip', label: 'Choose chip', role: 'secondary', command: 'games.wheelChip' },
      { id: 'games.wheelSpin', label: 'Spin', role: 'primary', command: 'games.wheelSpin' }
    ]
  }];

  const rouletteRevision = (turn, choice, baseStake, multiplier) => JSON.stringify([turn, choice, baseStake, multiplier]);

  function readWheel({ contextId, turn, gold, baseStake, choice, multiplier = 1, result, spinning = false }) {
    if (contextId == null || !Number.isSafeInteger(turn) || !Number.isSafeInteger(baseStake) ||
        baseStake < 1 || !rouletteChips.includes(multiplier)) return null;
    const stake = baseStake * multiplier;
    const selected = rules.rouletteOptions.find(bet => bet.id === choice);
    const waiting = spinning ? 'Wait for the wheel to stop.' : undefined;
    return {
      contextId, balance: { amount: gold - (spinning ? result?.net ?? 0 : 0), label: 'Purse' },
      roulette: { turn, choice, multiplier, baseStake, stake, result, spinning, selected },
      actions: [
        ...rules.rouletteOptions.map(bet => ({
          id: 'games.wheelSelect', target: bet.id, revision: turn, reason: waiting
        })),
        ...rouletteChips.map(chip => ({
          id: 'games.wheelChip', target: chip, revision: turn, reason: waiting
        })),
        {
          id: 'games.wheelSpin', target: multiplier, revision: rouletteRevision(turn, choice, baseStake, multiplier),
          label: 'Spin for ' + stake + ' gold',
          reason: waiting ?? (!selected ? 'Choose a bet.' :
            rules.rouletteWager(choice, stake, baseStake, gold) ? undefined :
              stake > gold ? 'You need more carried gold.' : 'This wager is unavailable.')
        }
      ]
    };
  }

  function wheelWorkspace(id, { activate, finish }, wheelRenderer) {
    let model, root, wheel, wagerLine, outcomeLine, suspended = false;
    let touchIdentity;
    const bets = new Map(), chips = new Map(), controls = new Set();
    const touchKey = ({turn, choice, multiplier, spinning}) => JSON.stringify([turn, choice, multiplier, spinning]);

    function enabledControl(control) {
      return root?.isConnected === true && !suspended && !model.spinning &&
        controls.has(control) && control.isConnected === true && root.contains(control) &&
        !control.disabled && control.getAttribute('aria-disabled') !== 'true' &&
        !control.closest('[hidden], [inert]');
    }

    function mount(slot) {
      const doc = slot.ownerDocument;
      function append(parent, tag, className) {
        const element = doc.createElement(tag);
        element.className = className;
        parent.append(element);
        return element;
      }
      function button(parent, className, label, action, target) {
        const control = append(parent, 'button', className);
        control.type = 'button';
        control.textContent = label;
        controls.add(control);
        control.addEventListener('click', () => {
          if (!enabledControl(control)) return;
          activate(action, target, model.turn);
        });
        return control;
      }
      function group(parent, className, label) {
        const section = append(parent, 'div', className);
        section.setAttribute('role', 'group');
        section.setAttribute('aria-label', label);
        return section;
      }

      root = append(slot, 'div', 'roulette-table');
      const stage = append(root, 'div', 'roulette-stage');
      wheel = (wheelRenderer ?? MenuRouletteWheel).mount(append(stage, 'div', 'roulette-wheel'));
      const status = append(stage, 'div', 'roulette-status');
      status.setAttribute('role', 'status');
      status.setAttribute('aria-atomic', 'true');
      wagerLine = append(status, 'div', 'roulette-wager');
      outcomeLine = append(status, 'div', 'roulette-outcome');
      const layout = append(root, 'div', 'roulette-layout');
      const numbers = group(layout, 'roulette-numbers', 'Number bets');
      const outside = group(layout, 'roulette-outside', 'Outside bets');
      const outsideOrder = ['column:1', 'column:2', 'column:3', 'dozen:1', 'dozen:2', 'dozen:3',
        'low', 'even', 'red', 'black', 'odd', 'high'];
      const ordered = [...rules.rouletteOptions.filter(bet => bet.id.startsWith('number:')),
        ...outsideOrder.map(id => rules.rouletteOptions.find(bet => bet.id === id))];
      for (const bet of ordered) {
        const number = bet.id.startsWith('number:');
        const label = bet.id.startsWith('column:') ? bet.label.replace('Column ', 'Col ') : bet.label;
        const control = button(number ? numbers : outside, 'roulette-bet', label, 'games.wheelSelect', bet.id);
        control.dataset.rouletteBet = bet.id;
        if (number) control.dataset.color = rules.rouletteColor(Number(bet.label));
        else if (bet.id === 'red' || bet.id === 'black') control.dataset.color = bet.id;
        control.setAttribute('aria-label', (number ? 'Number ' : '') + bet.label + ', pays ' + bet.profit + ' to 1');
        bets.set(bet.id, control);
      }
      const denominations = group(root, 'roulette-chips', 'Wager chips');
      for (const multiplier of rouletteChips) {
        const control = button(denominations, 'roulette-chip', '', 'games.wheelChip', multiplier);
        control.dataset.rouletteChip = String(multiplier);
        chips.set(multiplier, control);
      }
      paint();
    }

    function paint() {
      if (!root || suspended) return;
      const { choice, selected, baseStake, multiplier, result, spinning, turn } = model;
      const shown = spinning ? null : result;
      root.dataset.roulettePhase = spinning ? 'spinning' : 'ready';
      for (const [id, control] of bets) {
        control.setAttribute('aria-pressed', String(id === choice));
        control.setAttribute('aria-disabled', String(spinning));
        if (shown && id === 'number:' + shown.pocket) control.dataset.winning = 'true';
        else delete control.dataset.winning;
      }
      for (const [value, control] of chips) {
        const amount = value * baseStake;
        control.textContent = String(amount);
        control.setAttribute('aria-label', amount + ' gold');
        control.title = amount + ' gold';
        control.setAttribute('aria-pressed', String(value === multiplier));
        control.setAttribute('aria-disabled', String(spinning));
      }
      const wager = selected ? selected.label + ' · ' + selected.profit + ':1' : 'Choose a bet.';
      const outcome = shown
        ? shown.pocket + ' ' + shown.color + ' · ' + (shown.net >= 0 ? '+' : '') + shown.net + ' gold'
        : spinning ? 'Spinning…' : '\u00a0';
      if (wagerLine.textContent !== wager) wagerLine.textContent = wager;
      if (outcomeLine.textContent !== outcome) outcomeLine.textContent = outcome;
      wheel.update({
        spinId: turn, pocket: result?.pocket ?? null, animate: spinning,
        onFinish: () => queueMicrotask(() => { if (root) finish(turn); })
      });
    }

    return {
      id, mount,
      update(next) {
        if (!model || touchKey(model) !== touchKey(next)) touchIdentity = {};
        model = next;
        paint();
      },
      touchInput(current) {
        if (!root?.isConnected || suspended || model.spinning || touchKey(model) !== touchKey(current)) return null;
        return { surface: root, identity: touchIdentity, accepts: enabledControl };
      },
      suspend() { suspended = true; touchIdentity = {}; wheel?.suspend(); },
      resume() { suspended = false; wheel?.resume(); paint(); },
      requestExit: () => ({ status: 'allow' }),
      dispose() {
        wheel?.dispose();
        root?.remove();
        root = null;
        bets.clear();
        chips.clear();
        controls.clear();
      }
    };
  }

  const handResults = {
    win: 'You win', lose: 'The dealer wins', push: 'A push', bust: 'You bust',
    blackjack: 'Blackjack pays three to two', 'dealer blackjack': 'The dealer has blackjack',
    'dealer busts': 'The dealer busts'
  };
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const suits = ['♠', '♥', '♦', '♣'];
  const card = c => ranks[c >> 2] + suits[c & 3];

  function readBlackjack({ contextId, turn, gold, baseStake, hand }) {
    if (contextId == null || !Number.isSafeInteger(turn) || !Number.isSafeInteger(baseStake) || baseStake < 1) return null;
    const live = hand && !hand.over;
    const details = ['Two decks · Dealer stands on 17 · Blackjack pays 3:2'];
    const total = cards => {
      const value = rules.total(cards);
      return (value.soft && value.t < 21 ? 'soft ' : '') + value.t;
    };
    if (hand) {
      details.push('Dealer · ' + (live ? card(hand.dl[0]) + ' and a facedown card'
        : hand.dl.map(card).join(' ') + ' · ' + total(hand.dl)));
      details.push('You · ' + hand.me.map(card).join(' ') + ' · ' + total(hand.me) + ' · ' + hand.bet + ' gold bet');
      if (!live) details.push(handResults[hand.res] + ' · ' + (hand.net > 0 ? '+' : '') + hand.net + ' gold');
    }
    return {
      ...(!hand ? entrySheet : { surface: 'blackjack-table', workspaceId: 'blackjack:' + contextId + ':' + turn }),
      contextId, balance: { amount: gold, label: 'Purse' }, details: details.join('\n'),
      blackjack: hand ? {
        dealer: live ? [hand.dl[0], null] : [...hand.dl],
        dealerTotal: live ? 'showing ' + rules.pts(hand.dl[0]) : total(hand.dl),
        player: [...hand.me], playerTotal: total(hand.me), stake: hand.bet,
        outcome: live ? null : handResults[hand.res], net: live ? null : hand.net
      } : undefined,
      actions: live
        ? ['hit', 'stand', ...(hand.me.length === 2 ? ['double'] : [])].map(move => ({
          id: 'games.blackjackMove', target: move, revision: turn,
          label: move[0].toUpperCase() + move.slice(1),
          reason: move === 'double' && gold < hand.bet ? 'You need more gold to double.' : undefined
        }))
        : [...[1, 2, 5, 10].map(multiplier => ({
          id: 'games.blackjackBet', target: multiplier, revision: turn,
          label: 'Bet ' + baseStake * multiplier + ' gold',
          reason: gold < baseStake * multiplier ? 'You need more carried gold.' : undefined
        })), { id: 'games.blackjackPractice', revision: turn }]
    };
  }

  function readCounting({ contextId, workspaceId, detail, feedback, revision }) {
    if (contextId == null || workspaceId == null) return null;
    return {
      contextId, workspaceId, details: [detail, feedback].filter(Boolean).join('\n'),
      actions: [{ id: 'games.blackjackCount', revision }]
    };
  }

  function readPoker({ contextId, revision, title, hand, number, names, workspaceId, reading, profile,
    finished, size, result, phase, readingPrompt, readTarget, readReply, tableNote, tournament = false, leaveLabel, log = [] }) {
    if (contextId == null || !hand || workspaceId == null) return null;
    const action = (id, label, target, reason) => ({ id, label, target, reason, revision });
    const actions = reading
      ? [action('games.pokerBack'), action('games.pokerRun')]
      : [action('games.pokerHistory'), action('games.pokerLeave', leaveLabel)];
    const details = ['Hand ' + number + ' · Blinds ' + hand.sb + '/' + hand.bb + ' · Pot ' + hand.pot];
    const instructions = readingPrompt || '';
    if (reading && instructions) details.push(instructions);
    if (tableNote) details.push(tableNote);
    if (readReply) details.push(readReply);
    let turnNote = '';
    if (hand.over || hand.shown) {
      if (hand.over && result) details.push(result);
      if (!finished) actions.push(action('games.pokerNext'));
    } else if (!reading && hand.to === 0) {
      const legal = poker.legal(hand);
      if (!legal.check) actions.push({ ...action('games.pokerAct', 'Fold', 'fold'), tableAction: 'fold' });
      actions.push({ ...action('games.pokerAct', legal.check ? 'Check' : 'Call ' + legal.call, 'call'), tableAction: 'call' });
      if (legal.canRaise && Number.isSafeInteger(size) && size >= legal.minTo && size <= legal.maxTo) {
        actions.push({ ...action('games.pokerAct', (hand.cur ? 'Raise to ' : 'Bet ') + size, ['raise', size]), tableAction: 'raise' });
      }
    } else if (!reading) {
      turnNote = phase ? (phase==='action'?log[0]:'') : [names[hand.to] ? names[hand.to] + ' is thinking…' : 'Waiting for the next turn.', log[0]]
        .filter(Boolean).join('\n');
      details.push(turnNote);
    }
    return { contextId, title, workspaceId, details: details.join('\n'), actions:profile ? [] : actions,
      ...(reading ? { instructions,
        handContext: [readTarget, 'One submission'].filter(Boolean).join(' · ') } : { surface: 'poker-table',
        tableHeader: ['Blinds ' + hand.sb + '/' + hand.bb, 'Hand #' + number, !tournament && tableNote],
        details: [tournament && tableNote, readReply, hand.over && result, turnNote].filter(Boolean).join('\n') }) };
  }

  function readHistory({ contextId, revision, current, previous, showingPrevious }) {
    if (contextId == null || !current) return null;
    const record = showingPrevious && previous ? previous : current;
    return { contextId, details: record,
      actions: previous ? [{ id: 'games.pokerRecord', revision, target: !showingPrevious,
        label: showingPrevious ? 'This hand' : 'Last hand' }] : [] };
  }

  function readWheelAnalysis({ contextId, mode, revision, note, bet }) {
    if (contextId == null || !['study', 'bet'].includes(mode)) return null;
    const other = mode === 'study' ? 'bet' : 'study';
    return {
      contextId, workspaceId: mode,
      details: [note,mode==='bet'&&bet?.ok?'Correct. Review the result below.':''].filter(Boolean).join('\n'),
      actions: [
        { id: 'games.wheelMode', target: other, revision, label: other === 'bet' ? 'Try a report' : 'Study an example' },
        { id: 'games.wheelRun', revision, label: mode === 'bet' ? 'Check SQL' : 'Run query' }
      ]
    };
  }

  function sqlPracticeWorkspace(id, session) {
    const Workbench = typeof module !== 'undefined' && module.exports ? require('./menu_sql_workbench') : MenuSqlWorkbench;
    return Workbench.create('game-sql-practice:' + id, session);
  }

  function pokerRecord({ hand, number, names, result, log, reads }) {
    return [
      'Hand ' + number + ' · Blinds ' + hand.sb + '/' + hand.bb + ' · Pot ' + hand.pot,
      'Your cards · ' + hand.hole[0].map(card).join(' '),
      hand.board.length ? 'Board · ' + hand.board.map(card).join(' ') : '',
      ...(hand.shown ? names.flatMap((name, seat) => seat && !hand.out[seat]
        ? [name + ' · ' + hand.hole[seat].map(card).join(' ')] : []) : []),
      result, ...log.slice().reverse(), ...reads
    ].filter(Boolean).join('\n');
  }

  function appendCard(document, parent, value, size = '') {
    const tile = document.createElement('span');
    tile.className = 'cd ' + size + (value == null ? ' bk' : ' s' + (value & 3));
    if (value == null) tile.setAttribute('aria-label', 'Facedown card');
    else {
      const label = card(value);
      tile.textContent = label.slice(0, -1);
      const suit = document.createElement('i');
      suit.textContent = label.slice(-1);
      tile.append(suit);
    }
    parent.append(tile);
  }

  function blackjackWorkspace(id, hand) {
    let root;
    return {
      id,
      mount(slot) {
        const document = slot.ownerDocument;
        function node(parent, tag, className, text) {
          const item = document.createElement(tag);
          item.className = className;
          if (text !== undefined) item.textContent = text;
          parent.append(item);
          return item;
        }
        root = node(slot, 'div', 'activity-blackjack-table');
        node(root, 'p', 'pk-log', 'Two decks · Dealer stands on 17 · Blackjack pays 3:2');
        function seat(name, total, cards, player = false) {
          const row = node(root, 'section', 'pk-seat' + (player ? ' on' : ''));
          row.setAttribute('aria-label', name);
          const who = node(row, 'div', 'pk-who');
          node(who, 'b', '', name);
          node(who, 'small', '', total);
          const group = node(row, 'div', 'pk-cards');
          for (const value of cards) appendCard(document, group, value);
        }
        seat('Dealer', hand.dealerTotal, hand.dealer);
        seat('You', hand.playerTotal + ' · bet ' + hand.stake, hand.player, true);
        if (hand.outcome) {
          const result = node(root, 'p', 'pk-res', hand.outcome + ' · ');
          result.setAttribute('role', 'status');
          node(result, 'b', hand.net >= 0 ? 'up' : 'dn', (hand.net >= 0 ? '+' : '') + hand.net + ' gold');
        }
      },
      dispose() { root?.remove(); }
    };
  }

  const displayedTransfers = new WeakSet();
  function chipRack(doc, pile) {
    const rack = doc.createElement('span');
    rack.className = 'tally-rack';
    rack.title = inventory.describePile(pile);
    rack.setAttribute('aria-hidden','true');
    pile.forEach((count, i) => {
      if (!count) return;
      const disc = doc.createElement('span');
      disc.className = 'tally-disc';
      const value = inventory.values[i];
      disc.dataset.value = value;
      disc.style.setProperty('--height', Math.min(6, Math.ceil(Math.log2(count))) + 'px');
      disc.textContent = value >= 1000 ? value / 1000 + 'k' : value;
      rack.append(disc);
    });
    return rack;
  }

  // Use the same accepted transfers as the effects channel. A redraw, slider
  // preview or return from history must never replay a chip movement.
  function moveChips(table, events, fast) {
    if (!events?.length || displayedTransfers.has(events)) return;
    displayedTransfers.add(events);
    const doc = table.ownerDocument;
    if (!table.isConnected || doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const felt = table.getBoundingClientRect();
    const center = node => {
      const box = node.getBoundingClientRect();
      return [box.left + box.width/2 - felt.left, box.top + box.height/2 - felt.top];
    };
    const pot = center(table.querySelector('.tally-pot'));
    const seats = Array.from(table.querySelectorAll('[data-seat]')).map(node => {
      const stack = center(node.querySelector('.tally-player'));
      const front = node.querySelector('.tally-wager:not([hidden])');
      return {stack, wager:front ? center(front) : stack.map((x,i) => x + (pot[i]-x)*.32)};
    });
    function slide(pile, from, to, phase) {
      const rack = chipRack(doc, pile);
      if (!rack.childElementCount) return;
      rack.classList.add('tally-transfer');
      table.append(rack);
      const frame = ([x,y]) => ({transform:'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'});
      const duration = fast ? 55 : 175;
      const motion = rack.animate([frame(from), frame(to)], {duration, delay:phase*duration,
        easing:'cubic-bezier(.25,.5,.4,1)',fill:'none'});
      motion.onfinish = () => rack.remove();
    }
    let phase = 0;
    for (const event of events) {
      if (event.kind === 'sweep') {
        event.from.forEach((pile,i) => slide(pile, seats[i].wager, pot, phase));
        phase++;
      } else if (event.kind === 'award') {
        slide(event.pile, pot, seats[event.seat].stack, phase);
      } else {
        const seat = seats[event.seat];
        slide(event.pile, seat.stack, seat.wager, 0);
        phase = 1;
      }
    }
  }

  function pokerWorkspace(id, { read, setSize, portrait, toggleFast, toggleAuto, refill, pause, selectSeat, closeProfile, readSeat, saveNote }) {
    let root, table, sizing, range, amount, caption, presets, decrease, increase, turnLabel, speed, auto, signal, profileBox;
    function showProfile(profile, chips, hand, unit) {
      const doc = root.ownerDocument;
      if (!profile) {
        if (profileBox.open) {
          profileBox.close();
          table.querySelector('[data-seat="' + profileBox.dataset.seat + '"] button')?.focus({preventScroll:true});
        }
        return;
      }
      const {seat, name, role, lines, note, readLabel, canRead, people} = profile;
      const signature = JSON.stringify([profile, hand.stack[seat], hand.in[seat], hand.over]);
      if (profileBox.open && profileBox.signature === signature) return;
      const same = profileBox.open && profileBox.dataset.seat === String(seat);
      const draft = same && profileBox.querySelector('textarea');
      const editing = draft && doc.activeElement === draft;
      const previousScroll = same ? profileBox.scrollTop : 0;
      profileBox.replaceChildren();
      profileBox.signature = signature;
      profileBox.dataset.seat = seat;
      profileBox.setAttribute('aria-label', name + ' · Seat details');
      function add(parent, tag, style, text) {
        const node = doc.createElement(tag);
        node.className = style;
        if (text) node.textContent = text;
        parent.append(node);
        return node;
      }
      function button(parent, label, click, style = '') {
        const key = add(parent, 'button', 'tally-key ' + style, label);
        key.type = 'button';
        key.addEventListener('click', () => { if (key.isConnected && profileBox.open) click(); });
        return key;
      }
      const header = add(profileBox, 'div', 'tally-profile-head');
      const face = seat && portrait?.(doc, name, seat);
      if (face) header.append(face);
      const heading = add(header, 'div', '');
      add(heading, 'h3', '', name);
      if (role) add(heading, 'small', '', role);
      const close = button(header, '×', closeProfile, 'tally-close');
      close.setAttribute('aria-label','Close profile');
      function breakdown(label, pile) {
        const row = add(profileBox, 'div', 'tally-breakdown');
        add(row,'strong','', label + ' ' + inventory.total(pile) + ' ' + unit);
        if (inventory.total(pile)) {
          row.append(chipRack(doc, pile));
          add(row,'span','',inventory.describePile(pile));
        }
      }
      breakdown('Stack', chips.stacks[seat]);
      if (!hand.over && hand.in[seat]) breakdown('Bet', chips.wagers[seat]);
      if (seat === 0 && inventory.total(chips.center)) breakdown('Collected', chips.center);
      if (profile.refill) {
        const info=profile.refill;
        add(profileBox,'p','',(info.source==='bank'?'Bank':'Purse')+' · '+info.gold+' gold · '+(info.note||'Top-ups apply between hands.'));
        if(info.ready&&info.due>info.gold)add(profileBox,'p','','You need '+info.due+' gold. You can cash out instead.');
        if (!info.auto && (!info.ready || info.due)) {
          const label=info.ready?'Top up to 100 BB · '+info.due+' gold':info.requested?'Cancel top-up':'Top up to 100 BB after hand';
          button(profileBox,label,()=>refill(false),'primary').disabled=info.ready&&info.due>info.gold;
        }
        button(profileBox,'Auto top-up to 100 BB · '+(info.auto?'On':'Off'),()=>refill(true))
          .setAttribute('aria-pressed',String(info.auto));
      }
      if (seat !== 0 && readLabel) {
        const action = button(profileBox, readLabel, () => readSeat(seat), 'primary');
        action.disabled = !canRead;
        if (canRead) add(profileBox, 'small', '', 'One read per hand. Submitting a query or getting an automatic read uses it.');
      }
      if (people?.length) {
        const list = add(profileBox, 'div', 'tally-people');
        list.setAttribute('role', 'group');
        list.setAttribute('aria-label','Players');
        for (const person of people) {
          const key = button(list, person.name, () => selectSeat(person.seat));
          key.setAttribute('aria-pressed', String(person.seat === seat));
          if (person.eligible) add(key, 'small', '', 'Circle ' + person.circle);
        }
      }
      for (const line of lines || []) add(profileBox, 'p', '', line);
      if (seat && note != null) {
        const label = add(profileBox, 'label', 'tally-note', 'Private note');
        const field = add(label, 'textarea', '');
        field.rows = 2;
        field.maxLength = 160;
        field.value = draft && draft.defaultValue === note ? draft.value : note;
        field.defaultValue = note;
        const save = button(profileBox, 'Save note', () => {
          saveNote(seat, field.value);
          update();
        });
        save.disabled = field.value === note;
        field.addEventListener('input', () => { save.disabled = field.value === note; });
        if (editing) {
          field.focus({preventScroll:true});
          field.setSelectionRange(draft.selectionStart, draft.selectionEnd);
        }
      }
      if (!profileBox.open) profileBox.showModal();
      if (!editing) close.focus({preventScroll:true});
      profileBox.scrollTop = previousScroll;
    }
    // Keep the felt, seats, portraits and already-dealt cards mounted. Replacing
    // the table drops focus, interrupts chip slides and can flash a blank image.
    let board, seats;
    function drawFelt({hand, names, last, unit, positions, chips, fast}) {
      const doc = root.ownerDocument;
      const add = (parent, tag, className, text) => {
        const child=doc.createElement(tag);
        child.className=className;
        if(text)child.textContent=text;
        parent.append(child);
        return child;
      };
      function cards(parent, className, label, slots=0) {
        const group=add(parent,'span',className);
        group.setAttribute('role','group');
        if(label)group.setAttribute('aria-label',label);
        const old=[];
        return values=>{
          const n=Math.max(slots,values.length);
          while(group.childElementCount>n)group.lastElementChild.remove();
          old.length=Math.min(old.length,n);
          for(let i=0;i<n;i++){
            const value=values[i];
            if(i<old.length && old[i]===value)continue;
            old[i]=value;
            const holder=doc.createDocumentFragment();
            if(i<values.length)appendCard(doc,holder,value,slots?'':'sm');
            else add(holder,'span','cd no').setAttribute('aria-hidden','true');
            const next=holder.firstChild;
            if(group.children[i])group.children[i].replaceWith(next);
            else group.append(next);
          }
        };
      }
      function chipsRow(parent,label='') {
        const row=add(parent,'span','tally-chips',label);
        const number=add(row,'span','');
        let signature, rack;
        return (amount,pile)=>{
          const key=amount+'/'+pile;
          if(signature===key)return;
          signature=key;
          rack?.remove();
          if(pile && inventory.total(pile)){
            rack=chipRack(doc,pile);
            row.insertBefore(rack,number);
          }
          number.textContent=String(amount);
        };
      }
      if(!board){
        const felt=add(table,'img','tally-felt');
        felt.src='art/bg/S01.jpg';
        felt.alt='';
        const middle=add(table,'section','tally-board');
        middle.setAttribute('aria-label','Community cards');
        const street=add(middle,'span','tally-street');
        const community=cards(middle,'tally-community',null,5);
        const pot=add(middle,'span','tally-pot');
        pot.setAttribute('role','group');
        const collected=chipsRow(pot,'Pot ');
        board=(h,c)=>{
          const name=h.shown?'Showdown':['Before the flop','Flop','Turn','River'][h.street];
          if(street.textContent!==name)street.textContent=name;
          community(h.board);
          pot.setAttribute('aria-label','Pot '+h.pot+' '+unit);
          collected(h.pot,c?.center);
        };
        seats=names.map((name,seat)=>{
          const node=add(table,'section','tally-seat seat-'+(positions?.[seat]??seat));
          node.dataset.seat=seat;
          const player=add(node,'button','tally-player');
          player.type='button';
          player.setAttribute('aria-haspopup','dialog');
          player.addEventListener('click',()=>{if(player.isConnected)selectSeat(seat);});
          const face=seat && portrait?.(doc,name,seat);
          if(face)player.append(face);
          const identity=add(player,'span','tally-identity');
          const title=add(identity,'b','');
          add(title,'span','',name);
          if(seat===hand.btn){
            const dealer=add(player,'span','tally-dealer','D');
            dealer.setAttribute('role','img');
            dealer.setAttribute('aria-label','Dealer');
            dealer.title='Dealer';
          }
          const position=seat===hand.sbp?['SB','Small blind']:seat===hand.bbp?['BB','Big blind']:null;
          if(position){
            title.append(' ');
            add(title,'abbr','',position[0]).title=position[1];
          }
          const stack=add(identity,'small','');
          const balance=chipsRow(stack);
          add(stack,'span','tally-unit',' '+unit);
          const hole=cards(player,'tally-hole',seat===0?'Your cards':name+'’s cards');
          const action=add(node,'span','tally-action');
          const wager=add(node,'span','tally-wager');
          wager.setAttribute('role','group');
          const put=chipsRow(wager);
          return (h,c,word)=>{
            const here=!h.over && h.to===seat, won=h.over && h.won[seat]>0;
            node.classList.toggle('acting',here);
            node.classList.toggle('winner',won);
            node.classList.toggle('folded',h.out[seat]);
            balance(h.stack[seat],c?.stacks[seat]);
            hole(h.out[seat]?[]:seat===0||h.shown?h.hole[seat]:[null,null]);
            const line=won?'Won '+h.won[seat]:h.out[seat]?'Folded':here?(seat?'Thinking…':'Your turn'):word||'';
            if(action.textContent!==line)action.textContent=line;
            action.hidden=!line;
            wager.hidden=h.over||!h.in[seat];
            if(!wager.hidden){
              wager.setAttribute('aria-label',h.in[seat]+' wagered');
              put(h.in[seat],c?.wagers[seat]);
            }
          };
        });
        for(let slot=1;slot<6;slot++){
          if(!(positions??names.map((_,i)=>i)).includes(slot))add(table,'span','tally-seat tally-open seat-'+slot,'Open seat');
        }
        table.append(auto,speed);
      }
      board(hand,chips);
      seats.forEach((update,i)=>update(hand,chips,last[i]));
      moveChips(table,chips?.events,fast);
    }
    function update() {
      if (!root) return;
      const data = read();
      const { hand, unit, legal, size, shortcuts, fast, reaction, profile, chips, phase, autoDeal } = data;
      const document = root.ownerDocument;
      drawFelt(data);
      table.dataset.phase=phase||'turn';
      auto.setAttribute('aria-pressed',String(autoDeal));
      speed.setAttribute('aria-pressed', String(!!fast));
      signal.hidden = !reaction;
      signal.textContent = reaction || '';
      showProfile(profile, chips, hand, unit);
      turnLabel.textContent = phase==='collect' ? 'Collecting bets' : phase==='deal' ? 'Dealing the '+['','flop','turn','river'][hand.street] :
        phase==='showdown' ? 'Showdown' : hand.over ? 'Hand complete' : hand.to === 0 ? 'Your turn' : 'Waiting for the table';
      sizing.hidden = !!profile || !legal?.canRaise;
      if (sizing.hidden) return;
      range.min = String(legal.minTo);
      range.max = String(legal.maxTo);
      range.value = String(size);
      range.setAttribute('aria-valuetext', size + ' ' + unit);
      decrease.disabled = size <= legal.minTo;
      increase.disabled = size >= legal.maxTo;
      caption.textContent = hand.cur ? 'Raise to ' : 'Bet ';
      amount.textContent = String(size);
      const presetLabels = shortcuts.map(([label]) => label).join('|');
      if (presets.dataset.labels !== presetLabels) {
        presets.dataset.labels = presetLabels;
        presets.replaceChildren();
      }
      if (!presets.childElementCount) for (const [label, value] of shortcuts) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tally-key';
        button.textContent = label;
        button.addEventListener('click', () => setSize(value()));
        presets.append(button);
      }
    }
    return {
      id: 'poker.table:' + id,
      mount(slot) {
        const document = slot.ownerDocument;
        root = document.createElement('section');
        root.className = 'activity-poker-table';
        table = document.createElement('div');
        table.className = 'tally-table';
        speed = document.createElement('button');
        speed.type = 'button';
        speed.className = 'tally-speed';
        speed.setAttribute('aria-label', 'Fast Play');
        speed.textContent = 'Fast Play';
        auto = document.createElement('button');
        auto.type = 'button';
        auto.className = 'tally-auto';
        auto.textContent = 'Auto Deal';
        auto.setAttribute('aria-label', 'Auto Deal');
        auto.addEventListener('click', () => { if (auto.isConnected) toggleAuto(); });
        speed.addEventListener('click', () => { if (speed.isConnected) toggleFast(); });
        signal = document.createElement('p');
        signal.className = 'tally-signal';
        signal.setAttribute('role', 'status');
        profileBox = document.createElement('dialog');
        profileBox.className = 'tally-profile';
        profileBox.addEventListener('cancel', event => { event.preventDefault(); closeProfile(); });
        profileBox.addEventListener('keydown', event => {
          event.stopPropagation();
          if (event.key === 'Escape' && !event.isComposing) {
            event.preventDefault();
            closeProfile();
          }
        });
        sizing = document.createElement('section');
        sizing.className = 'tally-sizing';
        const controls = document.createElement('div');
        controls.className = 'tally-step';
        const stepButton = (direction, name) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'tally-key';
          button.textContent = direction < 0 ? '−' : '+';
          button.setAttribute('aria-label', name);
          button.addEventListener('click', () => {
            if (!button.isConnected) return;
            const { hand, legal, size } = read();
            if (legal?.canRaise) setSize(size + direction * hand.bb);
          });
          return button;
        };
        decrease = stepButton(-1, 'Decrease wager');
        increase = stepButton(1, 'Increase wager');
        const label = document.createElement('label');
        label.className = 'tally-range';
        const summary = document.createElement('span');
        summary.className = 'tally-size-label';
        caption = document.createTextNode('');
        amount = document.createElement('output');
        range = document.createElement('input');
        range.type = 'range';
        range.step = '1';
        range.setAttribute('aria-label', 'Total wager');
        range.addEventListener('input', () => setSize(range.valueAsNumber));
        summary.append(caption, amount);
        label.append(summary, range);
        presets = document.createElement('div');
        presets.className = 'tally-presets';
        controls.append(decrease, label, increase);
        sizing.append(controls, presets);
        const side = document.createElement('div');
        side.className = 'tally-side';
        turnLabel = document.createElement('h3');
        turnLabel.className = 'tally-turn';
        side.append(turnLabel, signal, sizing);
        root.append(table, side, profileBox);
        slot.append(root);
        update();
      },
      update,
      wagerInput() {
        if (!root?.isConnected) return null;
        const surface = profileBox.open ? profileBox : root;
        return {
          surface,
          identity: surface,
          input: 'native',
          replayTouchControl(_entry, button) {
            if (!surface.isConnected || !surface.contains(button) || button.disabled ||
                button.closest('[hidden], [inert]')) return false;
            if (profileBox.open) return profileBox.contains(button) && button.matches('button.tally-key');
            if (table.contains(button)) return button === speed || button === auto || button.matches('button.tally-player');
            return !sizing.hidden && sizing.contains(button) && (button === increase || button === decrease ||
              Array.from(presets.children).includes(button));
          }
        };
      },
      suspend() { pause(true); },
      resume() { update(); pause(false); },
      requestExit: () => ({ status: 'allow' }),
      dispose() { root?.remove(); root = undefined; }
    };
  }

  return { pages, entrySheet, rouletteChips, rouletteRevision, wheelWorkspace, pokerRecord, pokerWorkspace, blackjackWorkspace, readWheel, readBlackjack, readCounting, readPoker, readHistory, readWheelAnalysis, sqlPracticeWorkspace };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityGames;
