/* Roulette options and stakes are projected from the same wager rules as settlement. */
const MenuActivityGames = (() => {
  const rules = typeof module !== 'undefined' && module.exports ? require('./casino') : House;
  const poker = typeof module !== 'undefined' && module.exports ? require('./poker') : Poker;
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
    id: 'games.wheel.analysis', title: 'The Crooked Wheel', family: 'activity', workspace: true,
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
      { id: 'games.pokerRead', label: 'Read the table', role: 'secondary', command: 'games.pokerRead' },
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
      { id: 'games.blackjackPractice', label: 'Card counting practice', role: 'secondary',
        command: 'games.blackjackPractice', destination: 'games.blackjack.count' }
    ]
  }, {
    id: 'games.blackjack.count', title: 'Card counting practice', family: 'activity', workspace: true,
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
      contextId, workspaceId, details: ['Add 1 for points 2–6, subtract 1 for points 10 or 11, and use 0 for 7–9.',
        detail, feedback].filter(Boolean).join('\n'),
      actions: [{ id: 'games.blackjackCount', revision }]
    };
  }

  function readPoker({ contextId, revision, title, hand, number, names, workspaceId, reading, readSpent,
    finished, size, result, readingPrompt, readReply, tableNote, tournament = false, leaveLabel, log = [] }) {
    if (contextId == null || !hand || workspaceId == null) return null;
    const action = (id, label, target, reason) => ({ id, label, target, reason, revision });
    const actions = reading
      ? [action('games.pokerBack'), action('games.pokerRun')]
      : [action('games.pokerHistory'), action('games.pokerLeave', leaveLabel)];
    const details = ['Hand ' + number + ' · Blinds ' + hand.sb + '/' + hand.bb + ' · Pot ' + hand.pot];
    const instructions = readingPrompt ? 'One submission. ' + readingPrompt : '';
    if (reading && instructions) details.push(instructions);
    if (tableNote) details.push(tableNote);
    if (readReply) details.push(readReply);
    let turnNote = '';
    if (hand.over) {
      if (result) details.push(result);
      if (!finished) actions.push(action('games.pokerNext'));
    } else if (!reading && hand.to === 0) {
      const legal = poker.legal(hand);
      if (!legal.check) actions.push({ ...action('games.pokerAct', 'Fold', 'fold'), tableAction: 'fold' });
      actions.push({ ...action('games.pokerAct', legal.check ? 'Check' : 'Call ' + legal.call, 'call'), tableAction: 'call' });
      if (legal.canRaise && Number.isSafeInteger(size) && size >= legal.minTo && size <= legal.maxTo) {
        actions.push({ ...action('games.pokerAct', (hand.cur ? 'Raise to ' : 'Bet ') + size, ['raise', size]), tableAction: 'raise' });
      }
      actions.push({ ...action('games.pokerRead', undefined, undefined, readSpent ? 'You already read this round.' : undefined), tableAction: 'read' });
    } else if (!reading) {
      turnNote = [names[hand.to] ? names[hand.to] + ' is thinking…' : 'Waiting for the next turn.', log[0]]
        .filter(Boolean).join('\n');
      details.push(turnNote);
    }
    return { contextId, title, workspaceId, details: details.join('\n'), actions,
      ...(reading ? { instructions,
        handContext: [details[0], tableNote].filter(Boolean).join(' · ') } : { surface: 'poker-table',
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
      details: ['The wheel has 36 pockets. A bet is a query that returns pockets. A fair wheel pays back 95 in 100.',
        note, 'The flaw changes each day.', mode === 'bet' && bet && !bet.err
          ? 'Your query covers ' + bet.set.length + ' of 36 pockets. Sample payout ' + bet.pays.toFixed(2) + ' for 1.' : '']
        .filter(Boolean).join('\n'),
      actions: [
        { id: 'games.wheelMode', target: other, revision, label: other === 'bet' ? 'Place a bet' : 'Study the spins' },
        { id: 'games.wheelRun', revision, label: mode === 'bet' ? 'Check bet' : 'Run query' }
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

  function pokerWorkspace(id, { read, setSize, portrait, chip }) {
    let root, table, sizing, range, amount, caption, presets, decrease, increase, turnLabel;
    function update() {
      if (!root) return;
      const { hand, names, last, unit, legal, size, shortcuts } = read();
      const document = root.ownerDocument;
      const view = (className, text) => {
        const node = document.createElement('span');
        node.className = className;
        node.textContent = text ?? '';
        return node;
      };
      function cards(parent, values, className, label, slots = values.length) {
        const group = document.createElement('span');
        group.className = className;
        group.setAttribute('role','group');
        if (label) group.setAttribute('aria-label',label);
        for (const value of values) appendCard(document, group, value, className === 'tally-hole' ? 'sm' : '');
        for (let slot = values.length; slot < slots; slot++) {
          const blank = view('cd no', '');
          blank.setAttribute('aria-hidden', 'true');
          group.append(blank);
        }
        parent.append(group);
      }
      const board = document.createElement('section');
      board.className = 'tally-board';
      board.setAttribute('aria-label', 'Community cards');
      board.append(view('tally-street', hand.shown ? 'Showdown' : ['Before the flop', 'Flop', 'Turn', 'River'][hand.street]));
      cards(board, hand.board, 'tally-community', undefined, 5);
      function chips(amount, kind, label) {
        const row = view('tally-chips', label ?? '');
        const artwork = chip?.(document, kind);
        if (artwork) row.append(artwork);
        row.append(view('', String(amount)));
        return row;
      }
      const pot = view('tally-pot', '');
      pot.setAttribute('role', 'group');
      pot.setAttribute('aria-label', 'Pot ' + hand.pot + ' ' + unit);
      pot.append(chips(hand.pot, 'chips_gold', 'Pot '));
      board.append(pot);
      const seats = names.map((name, seat) => {
        const node = document.createElement('section');
        const here = !hand.over && hand.to === seat;
        const won = hand.over && hand.won[seat] > 0;
        node.className = 'tally-seat seat-' + seat + (here ? ' acting' : '') +
          (hand.out[seat] ? ' folded' : '') + (won ? ' winner' : '');
        node.dataset.seat = seat;
        const position = seat === hand.btn ? ['D', 'Dealer'] : seat === hand.sbp ? ['SB', 'Small blind'] :
          seat === hand.bbp ? ['BB', 'Big blind'] : null;
        const player = document.createElement('div');
        player.className = 'tally-player';
        const face = seat && portrait?.(document, name, seat);
        if (face) player.append(face);
        const identity = view('tally-identity', '');
        const title = document.createElement('b');
        title.textContent = name;
        if (position) {
          const marker = document.createElement('abbr');
          marker.title = position[1];
          marker.textContent = position[0];
          title.append(' ', marker);
        }
        const stack = document.createElement('small');
        stack.textContent = hand.stack[seat] + ' ' + unit;
        identity.append(title, stack);
        player.append(identity);
        cards(player,seat === 0 || hand.shown && !hand.out[seat] ? hand.hole[seat] : hand.out[seat] ? [] : [null,null],
          'tally-hole',seat===0?'Your cards':name+'’s cards');
        node.append(player);
        const action = won ? 'Won ' + hand.won[seat] :
          hand.out[seat] ? 'Folded' : here ? (seat ? 'Thinking…' : 'Your turn') : last[seat];
        if (action) node.append(view('tally-action', action));
        if (!hand.over && hand.in[seat]) {
          const wager = view('tally-wager', '');
          wager.setAttribute('role', 'group');
          wager.setAttribute('aria-label', hand.in[seat] + ' wagered');
          wager.append(chips(hand.in[seat], 'chips_red'));
          node.append(wager);
        }
        return node;
      });
      const felt = document.createElement('img');
      felt.className = 'tally-felt';
      felt.src = 'art/bg/S01.jpg';
      felt.alt = '';
      table.replaceChildren(felt, board, ...seats);
      turnLabel.textContent = hand.over ? 'Hand complete' : hand.to === 0 ? 'Your turn' : 'Waiting for the table';
      sizing.hidden = !legal?.canRaise;
      if (!legal?.canRaise) return;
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
        side.append(turnLabel, sizing);
        root.append(table, side);
        slot.append(root);
        update();
      },
      update,
      wagerInput() {
        if (!root?.isConnected || sizing.hidden) return null;
        return {
          surface: sizing,
          identity: root,
          input: 'native',
          replayTouchControl: (_entry, button) => root?.isConnected === true && !sizing.hidden &&
            sizing.contains(button) && (button === increase || button === decrease ||
              Array.from(presets.children).includes(button))
        };
      },
      suspend() {},
      resume: update,
      requestExit: () => ({ status: 'allow' }),
      dispose() { root?.remove(); root = undefined; }
    };
  }

  return { pages, entrySheet, rouletteChips, rouletteRevision, wheelWorkspace, pokerRecord, pokerWorkspace, blackjackWorkspace, readWheel, readBlackjack, readCounting, readPoker, readHistory, readWheelAnalysis, sqlPracticeWorkspace };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityGames;
