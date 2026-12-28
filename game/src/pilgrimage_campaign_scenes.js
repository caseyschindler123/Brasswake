/* Performance order and input stops from the authored campaign. */
const PilgrimageCampaignScenes = (() => {
  const copy = typeof PilgrimageCampaignText === 'undefined' ? require('./pilgrimage_campaign_text') : PilgrimageCampaignText;
  const resultRows = [['foot',0,125],['brace',1,445],['arm',2,520],['loose',-1,1370]];
  const classNames = ['warrior','mage','thief','crafter'];
  const sections = [[358,372],[386,410],[424,455],[469,495],[509,537],[551,586],[600,634]];
  const returning = [376,414,459,499,541,590,638,766];
  const quote = (line, volume = copy.main, index = 0) => volume[line]?.[index] || ['', ''];
  const line = (n, volume = copy.main, index = 0, extra = {}) => {
    const [speaker, text] = quote(n, volume, index);
    return {id: 'line:' + n, kind: 'line', speaker, text, ...extra};
  };
  const range = (a, b, volume = copy.main, except = []) => Object.keys(volume).map(Number)
    .filter(n => n >= a && n <= b && !except.includes(n)).map(n => line(n, volume));
  const action = (n, action, label, kind = 'action', extra = {}) =>
    ({id: 'action:' + n, action, label, kind, ...extra});
  const choices = (key, items, extra = {}) => ({
    id: 'choice:' + key, kind: 'choice',
    choices: items.map(([id, value, next]) => ({id, label: typeof value === 'number' ? quote(value)[1] : value, next})),
    ...extra
  });
  function replies(key, triples, after = '') {
    return [
      choices(key, triples.map(([id, value]) => [id, value, 'line:reply-' + key + '-' + id])),
      ...triples.map(([id, , n]) => line(n, copy.main, 0, {id: 'line:reply-' + key + '-' + id, direct: after}))
    ];
  }
  function variants(n, size, after = '') {
    return replies(n, Array.from({length: size}, (_, i) => ['reply-' + (i + 1), n + 2 + i * 2, n + 3 + i * 2]), after);
  }
  const invitation = () => replies('invitation', [['accept',310,311],['defer',312,313]]);

  function privateGate(index, master, after, slip) {
    return [
      choices('mark-reply', [
        ['tell','Tell this teacher','line:private-intro'], ['sealed','Read the sealed account','line:sealed'],
        ['later','Leave for now','choice:mark-reply']
      ], {explainAction:true}),
      {id: 'line:private-intro', kind: 'line', speaker: 'You',
        text: 'Odalys asked you about a query someone used in practice. That was me. What did you find out?'},
      {id: 'line:private-reply', kind: 'line', speaker: master, text: 'I’ll keep that between us.', direct: after},
      {id: 'line:sealed', kind: 'letter', closes:true, text: index < 7 ? slip :
        'The empty column is for the person who came out of the water. You can leave it blank until you’re ready.', direct: 'choice:mark-reply'}
    ];
  }

  function markScene(p, ctx, id, row, info) {
    const index = info.slips.indexOf(id);
    const earlier = info.slips.slice(0, index).filter(key => p.slips[key]);
    if (index === 7) return [
      line(row.variant?.returning ? 766 : row.variant?.acquainted ? 729 : 733),
      ...range(735,749), ...variants(751,3,'line:762'), line(762)
    ];
    const [first,last] = sections[index];
    const revisit = row.variant?.returning && index !== 0;
    const start = revisit ? returning[index] : first;
    const needPrior = earlier.length && (earlier.some(key => !p.slips[key].read) || row.cursor === 'action:previous');
    const prior = needPrior ? [action('previous','read-prior','Read what came before','page',{entries: earlier.filter(key => !p.slips[key].read)})] : [];
    const gate = row.variant?.anonymous ? privateGate(index, info.masters[index], 'line:' + start, info.slipText(index)) : [];
    const preface = [...prior, ...gate, ...(revisit ? [line(start)] : [])];
    if (index === 2) return [...preface, ...range(first,436), action(438,'hold-cloth','Hold the cloth'),
      ...range(440,442), ...variants(444,3,'line:455'), line(455)];
    if (index === 5) return [...preface, ...range(first,573), ...variants(575,3,'line:586'), line(586)];
    return [...preface, ...range(first,last)];
  }

  function decision() {
    return [
      choices('decision', [
        ['A','Use the ring for harbour rescues','line:918'], ['B','Release the hold and repair the ship','line:922'],
        ['defer','Leave the choice open','line:926']
      ], {explainAction:true}),
      line(918, copy.main, 0, {direct: 'choice:confirm-A'}),
      line(922, copy.main, 0, {direct: 'choice:confirm-B'}),
      choices('confirm-A', [['commit',920,''],['back','Back','choice:decision']], {
        branch: 'A', kind: 'confirmation', text: quote(919)[1]
      }),
      choices('confirm-B', [['commit',924,''],['back','Back','choice:decision']], {
        branch: 'B', kind: 'confirmation', text: quote(923)[1]
      }),
      line(926),
      line(927, copy.main, 0, {id: 'line:choice-deferred', closes:true, direct: 'choice:decision'})
    ];
  }

  function script(p, w, ctx, id, row, info) {
    if (info.slips.includes(id)) return markScene(p, ctx, id, row, info);
    switch (id) {
      case 'M-01': {
        const k = classNames.indexOf(ctx.startingClass);
        const trade = line(33);
        if (ctx.origin === 'Sylvanreach') trade.text = trade.text.replace('glass','cloth');
        if (ctx.origin === 'Dwarrowdeep') trade.text = trade.text.replace('glass','iron');
        return [line(15),action(17,'catch-rope','Catch the rope','world'),line(19),line(23),
          ...(ctx.name ? [line(25)] : [action(25,'name','Say your name','name')]),line(29),line(31),trade,
          ...(k >= 0 ? [line(37 + k),line(41)] : []),...range(42,44),...(k >= 0 ? [line(46 + k)] : []),...range(51,59)];
      }
      case 'M-02':
        return [action(65,'reach-tamsin','Walk around the mast and talk to Tamsin','world'),...range(67,87)];
      case 'M-03':
        return [line(93),action(95,'map','Open Map','world'),line(97),action(99,'bag','Open Bag','world'),
          ...range(101,103),action(103,'character','Open Character','world'),line(105),action(107,'ledger','Open Ledger','world'),line(109)];
      case 'M-04':
        return [...range(114,117),action(117,'cleat','Pull the rope tight','world'),...range(118,122),
          ...[16,18,20,24].map(n => line(n,copy.lessons,0,{id:'line:deck-' + n, deckExample:n})),
          action(121,'lesson','Try the query','lesson',{lessonId:'L1'}),
          // Read each question with Tamsin’s answer. Earlier saves can still open either line.
          ...range(123,132).map(beat=>({...beat, pairAnswer:beat.speaker==='You'})),
          action(135,'land','Walk down the gangplank','world')];
      case 'landing': return [...range(141,147),...variants(149,2,'choice:walk'),
        ...replies('walk',[
          ['together','Show me around',155],['alone','I’ll meet her there',156]
        ])];
      case 'M-05':
        return [...(p.deckPassed ? range(158,160) : range(164,166)),line(170),
          action(172,'lesson','Try the practice exercise','lesson',{lessonId:'L2-assigned'})];
      case 'M-06':
        // The push commits directly to the waking conversation. Keep intermediate
        // positions for saves made before the continuous performance.
        return [line(178,copy.main,0,{action:'incident',label:'Push the dummy',direct:'line:184'}),
          ...range(179,181),action(182,'incident','Continue','performance',{
          speaker:'Narration',text:'You finish the query. Your hand is still pointing at the dummy.',
          cue:'first-lesson',sql:copy.extraordinary,rows:resultRows
        }),...range(184,211),...variants(212,3,'line:223'),line(223)];
      case 'M-07':
        return [...range(229,277,copy.main,p.introduction ? [253] : []),
          ...replies('privacy',[['named',281,282],['sealed',283,284]],'line:285'),...range(285,292),
          action('tip','tip-block','Tip the block'),action('stop','stop-block','Stop'),
          ...range(294,304),line(305),line(306,copy.main,0,{aside:true}),...invitation()];
      case 'invitation': return [line(317),...invitation()];
      case 'M-08': return [...range(327,339),...variants(341,3,'line:350'),line(350)];
      case 'M-16': return [...range(648,660),...variants(662,3,'line:673'),line(673)];
      case 'M-17': return [...range(681,685),...(info.marks(p) < 7 ? [line(689)] : [])];
      case 'M-17-private': return [
        ...(row.variant?.anonymous ? privateGate(7,'Oswin Gale','line:693') : []),...range(693,701)
      ];
case 'M-18': return [
        ...[711,713,715].map(n => line(n, copy.main, 0, {kind:'letter',speaker:'Tamsin'})),
        ...(row.variant?.mayReply && !p.scenes['M-20'] && !p.completed['M-20'] ? [choices('letter-reply', [
          ['stool',719,''],['bram',720,''],['place',721,''],['leave','Leave without replying','']
        ])] : [])
      ];
      case 'M-20': {
        const reply = {stool:787,bram:789,place:791}[p.letters['M-18']?.reply];
        return [line(782),...(reply ? [line(reply)] : []),...range(793,795),
          ...variants(797,3,'line:808'),...range(808,812)];
      }
      case 'M-21': {
        const frame = !!row.answers['choice:trace-frame'];
        const weight = !!row.answers['choice:trace-weight'];
        const traceOptions = [
          ...(frame ? [] : [['frame','Check how the pieces fit together','line:834']]),
          ...(weight ? [] : [['weight','Check the total weight','line:835']]),
          ['all','Turn the page','action:837']
        ];
        return [...(row.variant?.recap ? range(818,822) : []),...range(826,830),choices('trace',traceOptions),
          line(834,copy.main,0,{observation:true,direct: weight ? 'action:837' : 'choice:trace'}),
          line(835,copy.main,0,{observation:true,direct: frame ? 'action:837' : 'choice:trace'}),
          action(837,'read-results','Continue','page',{rows:resultRows}),...range(839,889),
          action('demo-a','see-first-demonstration','Watch the first demonstration','performance',{cue:'first-demonstration'}),
          action('demo-b','see-second-demonstration','Watch the second demonstration','performance',{cue:'second-demonstration'}),
          ...range(893,913),...decision()];
      }
      case 'M-22': return [action(940,'hold-line','Take the rope'),...range(942,960),
        action(962,'finish-berth-work','Go ashore','world')];
      case 'M-23': return [action(1004,'take-line','Take the rope'),...range(1006,1020),
        action(1022,'finish-berth-work','Return to the berth','world')];
      case 'M-22-return': return [...range(964,968),action(970,'offer-line','Offer the rope'),...range(972,986)];
      case 'M-23-return': return [...range(1024,1028),action(1030,'take-loose-end','Take the loose end'),...range(1032,1048)];
      case 'M-24': return [...(p.branch === 'A' ? range(1070,1074) : range(1078,1082)),...range(1086,1090)];
      case 'R1': return [line(9,copy.returns,0,{speaker:'Odalys'}),line(11,copy.returns),
        line(p.privacy === 'named' ? 13 : 15,copy.returns,0,{speaker:'Odalys'})];
      case 'R1-belief': return range(19,25,copy.returns);
      case 'R1-garden': return range(33,37,copy.returns);
      case 'R4-title': return [...range(87,91,copy.returns),
        choices('title-reaction',[
          ['noise',quote(93,copy.returns)[1],'line:93'],
          ['sorrel',quote(94,copy.returns)[1],'line:94']
        ]),
        line(93,copy.returns,1,{direct:''}),line(94,copy.returns,1,{direct:''})];
      case 'R4-A': return range(98,102,copy.returns);
      case 'R4-B': return range(106,110,copy.returns);
      case 'R4-support': return range(114,118,copy.returns);
      case 'R4-bunkhouse': return [line(122,copy.returns),choices('help',[['help','Help','line:124'],['leave','Pass by','']]),line(124,copy.returns)];
      default: return [];
    }
  }

  return {script, resultRows};
})();
if (typeof module !== 'undefined') module.exports = PilgrimageCampaignScenes;
