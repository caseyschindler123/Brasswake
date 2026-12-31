/* Tournament board backed by the saved bracket and the dojo's existing rules. */
const MenuActivityDojo = (() => {
  const rules = typeof module !== 'undefined' && module.exports ? require('./dojo') : Dojo;
  const competition = typeof PilgrimageCompetition === 'undefined' ? require('./pilgrimage_competition') : PilgrimageCompetition;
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
    id: 'dojo.tomes', title: 'Skill tomes', family: 'directory', entryPoints: ['dojo.tomes'],
    states: ['ready','locked','claimed'], fixtures: ['dojo.master'],
    actions: [{id:'dojo.claimTome', label:'Claim tome', role:'primary', command:'dojo.claimTome'}]
  }, {
    id: 'dojo.training', title: 'Monastery training', family: 'directory', entryPoints: ['master'],
    states: ['ready', 'champion', 'ranked'], fixtures: ['dojo.master'],
    actions: [
      { id: 'dojo.conversation', label: 'Continue the conversation', role: 'primary', command: 'dojo.conversation' },
      { id: 'dojo.study', label: 'Study the local exercise', role: 'secondary', command: 'dojo.study' },
      { id: 'dojo.openRank', label: 'Ranked bout', role: 'primary', command: 'dojo.openRank', destination: 'dojo.rank' },
      { id: 'dojo.learn', label: 'Learn and practice SQL', role: 'secondary', command: 'dojo.learn' },
      { id: 'dojo.openTournament', label: 'The tournament', role: 'secondary', command: 'dojo.openTournament', destination: 'dojo.tournament' },
      { id: 'dojo.tomes', label: 'Skill tomes', role: 'secondary', command: 'dojo.tomes', destination: 'dojo.tomes' },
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
      ...['tamsin','odalys','private'].map(id=>({id:'dojo.custom-'+id,label:'Answer the usher',role:'secondary',command:'dojo.custom-'+id})),
      { id: 'dojo.continue', label: 'Next bout', role: 'primary', command: 'dojo.continue' },
      { id: 'dojo.award', label: 'Collect report', role: 'secondary', command: 'dojo.award' },
      { id: 'dojo.visit', label: 'Visit the teacher', role: 'secondary', command: 'dojo.visit' },
      { id: 'dojo.letter', label: 'Read correspondence', role: 'secondary', command: 'dojo.letter' },
      { id: 'dojo.watch', label: 'Watch', role: 'secondary', command: 'dojo.watch' },
      { id: 'dojo.exhibition', label: 'Exhibition', role: 'secondary', command: 'dojo.exhibition' },
      { id: 'dojo.withdraw', label: 'Review withdrawal', role: 'secondary', command: 'dojo.withdraw' },
      { id: 'dojo.confirmWithdraw', label: 'Withdraw', role: 'destructive', command: 'dojo.confirmWithdraw' },
      { id: 'dojo.keep', label: 'Keep my place', role: 'secondary', command: 'dojo.keep' },
      { id: 'dojo.remind', label: 'Mark tournament', role: 'secondary', command: 'dojo.remind' }
    ]
  }];

  const conversationPages = new Set([
    'dojo.controls', 'dojo.training', 'dojo.dialogue', 'dojo.rank', 'dojo.result'
  ]);

  function isConversation(pageId, facts) {
    return conversationPages.has(pageId) || (pageId === 'dojo.tournament' && !facts.rows?.length);
  }

  const techniques = typeof Techniques === 'undefined' ? require('./techniques') : Techniques;
  function tomeRank(actor, id) {
    const rank = skill => Number.isFinite(actor.sk?.[skill]) ? actor.sk[skill] : 0;
    return id === 'theft' ? Math.max(...['stealth','hiding','snooping','stealing'].map(rank)) : rank(id);
  }

  function tomeEligibility(actor, id, catalog) {
    if (!catalog.some(move => techniques.tomeId(move) === id)) return 'Unknown skill.';
    if (techniques.ownsTome(actor,id)) return 'In your Bag';
    if (tomeRank(actor,id) >= 50) return '';
    return id === 'theft' ? 'Requires rank 50 in Stealth, Hiding, Snooping or Stealing' : 'Requires rank 50';
  }

  function readTomes(contextId, actor, catalog, skillName) {
    const ids = [...new Set(catalog.map(techniques.tomeId))];
    const rows = ids.map(id => {
      const reason = tomeEligibility(actor, id, catalog);
      const name = techniques.labels[id] || skillName(id);
      return {label: (reason ? '' : 'Claim ') + name + ' Tome', icon:'t_bookopen',
        note:(id === 'theft' ? 'Best rank ' : 'Rank ') + tomeRank(actor,id) + (reason ? '' : ' · Free'),
        action:{id:'dojo.claimTome', target:id, reason:reason || undefined}};
    });
    return {contextId, listKind:'catalogue',
      summary:'At rank 50, claim a free tome at any monastery. It stays with you if you fall.',
      rows:rows.sort((a,b)=>Number(!!a.action.reason)-Number(!!b.action.reason)),
      details:'Open a tome in your Bag to review your techniques. Win training bouts or study scrolls to learn new moves.'};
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

  function meetingReport({contextId, board, revision, field, blocked, withdrawal, venueName, practice, visit, letter}) {
    if (!board) return null;
    const {status,meeting,draw,opponent,marks,nextVenue}=board;
    const tournament = competition.tournamentName(board.region,true);
    const date = d => d ? d.season[0].toUpperCase()+d.season.slice(1)+' '+d.day+', year '+d.year : 'the next '+tournament;
    const where = nextVenue && venueName(nextVenue);
    const when = meeting.eligible ? 'Entry closes at dusk on '+date(meeting.now)+' · '+Math.ceil(meeting.untilMs / 60000)+' min of play left' :
      'Next entry at sunrise on '+date(meeting.next);
    const messages = {
      eligible:'Registration is open. Take breaks between bouts. Your place is kept.',
      closed:'Registration opens on days 2, 5 and 8 of each season.',
      support:'You can watch or practise here. Only the main character enters the '+tournament+'.',
      qualification:'The next '+competition.tournamentName(nextVenue,true)+' on your road is at '+where+'.',
      settlement:'Your draw has ended. You can enter at the next '+tournament+'.',
      lesson:'Speak to Odalys in the Tallyport monastery for your first lesson.',
      invitation:'Visit Odalys in Tallyport to accept the invitation.',
      complete:'You have won here. You can return for exhibitions.',
      resume:draw && 'Bout '+(draw.round+1)+' of 3 · '+opponent?.name,
      elsewhere:draw && 'Resume your draw at '+venueName(draw.region)+'.',
      award:'Your victory is recorded. Collect the report when you are ready.'
    };
    const actions=[];
    const offer=(id,label,reason=blocked)=>actions.push({id:'dojo.'+id,label,revision,reason});
    if (practice) {
      offer('exhibition','Practise on the field');
      return {contextId,title:board.venue+' · Practice ring',details:'Free practice. Your supplies return after the bout.',actions};
    }
    const dialogue=board.dialogue;
    const details=[messages[status]];
    if (['eligible','closed','settlement'].includes(status)) {
      details.push(when);
      if (board.reminder?.region===board.region) details.push('Marked in Quests. Entry still requires a visit to the stadium board.');
    }
    if (status==='resume') details.push('Your place is kept between bouts, even after registration closes.');
    if (dialogue?.report) details.push(dialogue.report);
    if (!field && ['award','eligible','resume'].includes(status)) details.push('Go to the board at the outdoor stadium.');
    if (withdrawal && draw) {
      details.push('Withdraw from '+venueName(draw.region)+'? You will lose this place. You can enter again on '+date(withdrawal)+'.');
      offer('keep','Keep my place');
      offer('confirmWithdraw','Withdraw from the draw');
    } else {
      if (visit && status!=='award') offer('visit','Visit the teacher');
      if (letter) offer('letter','Read correspondence');
      if (field && status==='eligible') offer('enter','Enter the '+tournament);
      if (status==='award') offer('award','Collect the report');
      if (status==='resume') {
        if (field && dialogue?.custom) {
          details.push('Usher · '+dialogue.custom.question,dialogue.custom.reason);
          for (const choice of dialogue.custom.choices) offer('custom-'+choice.id,choice.label);
        }
        if (dialogue?.answer && field) details.push('Usher · '+dialogue.answer);
        if (dialogue?.caller) details.push('Caller · '+dialogue.caller);
        if (dialogue?.entry) details.push(opponent.name+' · '+dialogue.entry);
        details.push(opponent.study);
        if (field) offer('continue','Take the field');
      }
      if (field && meeting.open) offer('watch','Watch a bout');
      if (field) offer('exhibition',status==='complete'?'Fight an exhibition':'Practise on the field');
      if (draw && ['resume','elsewhere'].includes(status)) offer('withdraw','Review withdrawal');
      if (['closed','settlement','eligible'].includes(status) && board.reminder?.region!==board.region)
        offer('remind','Mark this '+tournament+' in Quests');
    }
    return {contextId,title:board.venue+' · '+marks+' of 7 marks', details:details.join('\n'), actions,
      rows:status==='resume'?draw.order.map((fighter,i)=>({id:fighter.id,label:fighter.name,
        note:i<draw.round?'Won':i===draw.round?'Next bout':fighter.study})):[]};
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

  return { pages, isConversation, noteWorkspace, tomeEligibility, readTomes, readBoard, meetingReport, readPractice, practiceWorkspace };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityDojo;
