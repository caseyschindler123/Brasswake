/* Tournament board backed by the saved bracket and the dojo's existing rules. */
const MenuActivityDojo = (() => {
  const rules = typeof module !== 'undefined' && module.exports ? require('./dojo') : Dojo;
  const rounds = ['Round of sixteen', 'Quarter-final', 'Semi-final', 'Final'];
  const pages = [{
    id:'dojo.note', title:'A note', family:'fieldGuide', workspace:true, entryPoints:['rnote'],
    states:['ready'], fixtures:['dojo.posted-note'], actions:[]
  }, {
    id:'dojo.result', title:'Dojo result', family:'report', entryPoints:['dojo.practice'],
    states:['win', 'loss', 'rematch'], fixtures:['dojo.champion', 'dojo.prize'],
    actions:[{ id:'dojo.resultRematch', label:'Spar the master', role:'primary', command:'dojo.resultRematch', destination:'dojo.practice' }]
  }, {
    id:'dojo.controls', title:'Dojo controls', family:'fieldGuide', entryPoints:['dojo'],
    states:['ready'], fixtures:['dojo.doorway'],
    actions:[{ id:'dojo.readLessons', label:'View dojo lessons', role:'secondary', command:'dojo.readLessons' }]
  }, {
    id: 'dojo.advancement', title: 'Dojo advancement', family: 'merchant', entryPoints: ['dojo.advancement'],
    states: ['ready', 'unaffordable', 'claim'], fixtures: ['dojo.advancement'],
    sections: [
      { id: 'tomes', label: 'Tomes and scrolls', actionId: 'dojo.advanceSection' },
      { id: 'power', label: 'Individual power scrolls', actionId: 'dojo.advanceSection' }
    ],
    actions: [
      { id: 'dojo.advanceSection', label: 'Advancement section', role: 'section', command: 'dojo.advanceSection' },
      { id: 'dojo.openOrders', label: 'Advancement orders', role: 'secondary', command: 'dojo.openOrders' },
      { id: 'dojo.buyAdvancement', label: 'Buy', role: 'primary', command: 'dojo.buyAdvancement' },
      { id: 'dojo.claimAdvancement', label: 'Claim', role: 'primary', command: 'dojo.claimAdvancement' }
    ]
  }, {
    id: 'dojo.training', title: 'Dojo training', family: 'directory', entryPoints: ['master'],
    states: ['ready', 'champion', 'ranked'], fixtures: ['dojo.master'],
    actions: [
      { id: 'dojo.openRank', label: 'Ranked bout', role: 'primary', command: 'dojo.openRank', destination: 'dojo.rank' },
      { id: 'dojo.learn', label: 'Learn and practice SQL', role: 'secondary', command: 'dojo.learn' },
      { id: 'dojo.openTournament', label: 'The tournament', role: 'secondary', command: 'dojo.openTournament', destination: 'dojo.tournament' },
      { id: 'dojo.advancement', label: 'Advancement goods and orders', role: 'secondary', command: 'dojo.advancement', destination: 'dojo.advancement' },
      { id: 'dojo.sponsor', label: 'Represent Tallyport', role: 'secondary', command: 'dojo.sponsor' },
      { id: 'dojo.replay', label: 'Replay the first sparring match', role: 'secondary', command: 'dojo.replay' },
      { id: 'dojo.rematch', label: 'Spar with the master', role: 'primary', command: 'dojo.rematch', destination: 'dojo.practice' },
      { id: 'dojo.archive', label: 'Visit the old archive', role: 'secondary', command: 'dojo.archive' },
      { id: 'dojo.askIlva', label: 'Ask about Ilva Thorne', role: 'secondary', command: 'dojo.askIlva', destination: 'dojo.dialogue' }
    ]
  }, {
    id: 'dojo.dialogue', title: 'Dojo', family: 'fieldGuide', entryPoints: ['traveler', 'sorrel', 'foe', 'dojo.askIlva'],
    states: ['ready'], fixtures: ['dojo.sorrel'], actions: []
  }, {
    id: 'dojo.rank', title: 'Ranked bout', family: 'fieldGuide', entryPoints: ['dojo.openRank', 'rankedoffer'],
    states: ['ready', 'locked'], fixtures: ['dojo.rank'],
    actions: [{ id: 'dojo.beginRanked', label: 'Begin ranked bout', role: 'primary', command: 'dojo.beginRanked' }]
  }, {
    id: 'dojo.practice', title: 'Dojo practice', family: 'activity', workspace: true, guarded: true,
    entryPoints: ['dummy', 'dojo.spar', 'odalys'], states: ['ready', 'prompt', 'result', 'watching'],
    fixtures: ['dojo.dummy', 'dojo.lesson', 'dojo.duel'],
    actions: [
      { id: 'dojo.strike', label: 'Strike', role: 'primary', command: 'dojo.strike' },
      { id: 'dojo.advance', label: 'Continue', role: 'primary', command: 'dojo.advance' },
      { id: 'dojo.done', label: 'Done', role: 'secondary', command: 'dojo.done' },
      { id: 'dojo.yield', label: 'Yield round', role: 'destructive', command: 'dojo.yield' }
    ]
  }, {
    id: 'dojo.tournament', title: 'Tournament', family: 'report', entryPoints: ['bracket'],
    states: ['ready', 'locked', 'active', 'lost'], fixtures: ['dojo.entry', 'dojo.bracket'],
    actions: [
      { id: 'dojo.enter', label: 'Enter tournament', role: 'primary', command: 'dojo.enter' },
      { id: 'dojo.continue', label: 'Next bout', role: 'primary', command: 'dojo.continue' }
    ]
  }];

  const conversationPages = new Set([
    'dojo.controls', 'dojo.training', 'dojo.dialogue', 'dojo.rank', 'dojo.result'
  ]);

  function isConversation(pageId, facts) {
    return conversationPages.has(pageId) || (pageId === 'dojo.tournament' && !facts.rows?.length);
  }

  function readBoard({ contextId, region, gold, bracket, enterReason, continueReason }) {
    const fee = rules.bracketFee(region);
    if (!fee || contextId == null) return null;
    const active = rules.bracketActive(bracket);
    const visible = bracket?.r === region ? rules.bracketView(bracket) : [];
    const rows = visible.flatMap((matches, round) => matches.flatMap((match, index) => {
      const { a, b, winner, state } = match;
      if (a == null || b == null) return [];
      return [{
        id: round + '-' + index, group: rounds[round],
        label: bracket.seats[a].n + ' vs ' + bracket.seats[b].n,
        note: winner == null ? (state === 'next' ? 'Your next bout' : 'Waiting') : bracket.seats[winner].n + ' advances'
      }];
    }));
    const actions = active && visible.length
      ? [{ id: 'dojo.continue', revision: bracket.round, reason: continueReason }]
      : [{ id: 'dojo.enter', revision: fee, label: 'Enter tournament · ' + fee + ' gold',
        reason: enterReason ?? (active ? 'You have an active bracket at another dojo.'
          : gold < fee ? 'You need ' + fee + ' gold.' : undefined) }];
    return { contextId, title: 'Tournament', rows, actions };
  }

  function readPractice({ contextId, workspaceId, revision, mode, stage, title, question, result, advanceLabel }) {
    if (contextId == null) return null;
    const prompting = stage === 'prompt';
    const actions = [];
    if (prompting && mode !== 'watch' && workspaceId != null) actions.push({ id: 'dojo.strike', revision });
    if (prompting && mode === 'duel') actions.push({ id: 'dojo.yield', revision });
    if (mode === 'practice' || mode === 'watch') actions.push({ id: 'dojo.done', revision, label: mode === 'watch' ? 'Stop watching' : 'Done' });
    if (!prompting && advanceLabel) actions.push({ id: 'dojo.advance', revision, label: advanceLabel });
    return { contextId, workspaceId, title, details: [prompting ? question : undefined, result].filter(Boolean).join('\n'), actions };
  }

  function practiceWorkspace(id, { editor, opponent }) {
    let root, progress, code;
    function update() {
      const status = opponent();
      if (status && progress) {
        progress.textContent = status.label;
        code.textContent = status.code;
      }
      editor?.update();
    }

    return {
      id: 'dojo.practice:' + id,
      mount(slot) {
        const document = slot.ownerDocument;
        root = document.createElement('section');
        const current = opponent();
        if (current) {
          progress = document.createElement('p');
          code = document.createElement('pre');
          root.append(progress, code);
        }
        if (editor) {
          const entry = document.createElement('div');
          editor.mount(entry);
          root.append(entry);
        }
        slot.append(root);
        update();
      },
      update,
      suspend: () => editor?.suspend(),
      resume: () => editor?.resume(),
      requestExit: () => ({ status: 'allow' }),
      dispose() {
        editor?.dispose();
        root?.remove();
        root = progress = code = undefined;
      }
    };
  }

  function noteWorkspace(id) {
    let artwork;
    return {
      id:'dojo.note:'+id,
      mount(slot) {
        artwork = slot.ownerDocument.createElement('img');
        artwork.className = 'scene';
        artwork.alt = '';
        artwork.src = 'art/bg/DJ03.jpg';
        slot.append(artwork);
      },
      dispose() { artwork?.remove(); }
    };
  }

  return { pages, isConversation, noteWorkspace, readBoard, readPractice, practiceWorkspace };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityDojo;
