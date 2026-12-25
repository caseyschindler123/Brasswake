/* Town dialogue only reads evidence given by the live encounter and the active reader. */
const PilgrimageCampaignTowns = (() => {
  const copy = typeof PilgrimageCampaignText === 'undefined' ? require('./pilgrimage_campaign_text') : PilgrimageCampaignText;
  const jobs = [
    ['landing-stage',98,['brace','line']], ['stranded-punt',253,['channel','escort']],
    ['fell-flock',371,['ewe','lambs']], ['wagon-crossing',491,['pin','guard']],
    ['forge-hoist',628,['brake','cooling']], ['deep-lamp',769,['repair','relief']],
    ['tower-watch',883,['deliver','watch']], ['hall-entrance',1015,['hinge','side-door']]
  ];
  const social = [
    ['V-01A',20,30,46,'Brother Iven'], ['V-01B',52,64,72],
    ['V-01C',78,82], ['V-01E',153,161,165],
    ['V-02A',179,189,203,'Hob Sedge'], ['V-02B',209,217,235], ['V-02C',239,243,247],
    ['V-03A',309,321,327,'Sister Rill'], ['V-03B',333,337,345], ['V-03C',351,357],
    ['V-04A',427,437,0,'Corwin Dale'], ['V-04B',453,461], ['V-04C',475,479], ['V-04E',546,550],
    ['V-05A',566,578,582,'Sefa Lund'], ['V-05B',588,592], ['V-05C',606,610], ['V-05E',683,691,695],
    ['V-06A',703,713,725,'Sister Edra'], ['V-06B',731,735], ['V-06C',751,755],
    ['V-07A',825,835,841,'Britta Lund'], ['V-07B',847,851,859], ['V-07C',865,869],
    ['V-08A',939,951,963,'Brother Asa'], ['V-08B',969,973,987], ['V-08C',993,997], ['V-08E',1069,1077,1081],
    ['V-03C-inn',361,365], ['V-04C-inn',483,485], ['V-05B-teacher',596,600], ['V-05C-smith',622,622],
    ['V-06B-teacher',739,739], ['V-06B-clerk',741,741], ['V-06C-worker',763,763],
    ['V-07C-outside',877,877], ['V-08C-office',1001,1005]
  ];
  const houseMasters = ['Hesper Coyle','Pell Rushing','Sela Marrow','Gus Harrow',
    'Ness Corrigan','Aurel Dunn','Signe Vale','Oswin Gale'];
  const innkeepers = ['Brass Anchor','Sunken Reed','Golden Fleece','Waystone','Crucible','Glowworm','Warm Hearth','Blotted Page'];
  const letterVariants = {
    'Brother Iven':[34,40], 'Sister Calloway':[193,197], 'Brother Mikel':[441,445],
    'Marrow Pike':[717,721], 'Brother Asa':[955,959]
  };
  const withName = (value, ctx) => value.replace(/\[name\]/gi, ctx.name || 'friend');
  const voice = (n, index = 0) => {
    const row = copy.voices[n]?.[index];
    return row ? {speaker:row[0],text:row[1]} : null;
  };
  const topic = (code, label) => ({id:code,label});
  const scripts = (a,b) => Object.keys(copy.voices).map(Number).filter(n => n >= a && n <= b)
    .flatMap(n => copy.voices[n].map((_,i) => voice(n,i)));

  function jobCopy(region, phase, route, worker) {
    const job = jobs[region - 1];
    if (!job) return null;
    const [id,start,paths] = job;
    const offset = paths.indexOf(route);
    const workerLine = start + 14;
    const failureLine = workerLine + 6 + Math.max(0, offset) * 8;
    const reportLine = workerLine + 26 + Math.max(0, offset) * 4;
    const neutral = reportLine + (offset === 1 ? 4 : 8);
    const statuses = {
      available:worker ? workerLine : start, accepted:worker ? workerLine : region === 1 ? 108 : start + 6,
      accept:start + 6,
      deferred:region === 1 ? 108 : start + 10,
      failed:offset < 0 ? workerLine + 22 : failureLine,
      succeeded:offset < 0 ? neutral : failureLine + 4,
      retry:workerLine + 22, worked:offset < 0 ? neutral : reportLine,
      completed:neutral
    };
    const chosen = statuses[phase];
    if (!chosen) return null;
    const labels = copy.voices[workerLine + 2] || [];
    return {key:'job:' + id + ':' + phase + ':' + (route || 'unknown'),
      line:voice(chosen), choices:worker && ['accepted','retry','failed'].includes(phase)
        ? paths.map((path,i) => topic(path, labels[i]?.[1] || path))
        : phase === 'available' && !worker ? (copy.voices[start + 2] || [])
          .map((row,i) => topic(i ? 'defer' : 'accept',row[1])) : []};
  }

  function fromEntity(entity, ctx, player, TownQuests, evidence = {}) {
    if (!entity || !ctx || (entity.r && entity.r !== ctx.region)) return null;
    const keeper = innkeepers[ctx.region - 1];
    const actualName = entity.name || '';
    const name = keeper && (entity.kind === 'innkeeper' || [keeper,'The ' + keeper].includes(actualName))
      ? keeper + ' Innkeeper' : actualName;
    const resident = evidence.resident === true || (ctx.place === 'monastery' &&
      ['master','monk','odalys'].includes(entity.kind));
    const actor = {...evidence, name, resident};
    if (!evidence.workRequested || !TownQuests || !player) return actor;
    const quest = TownQuests.forTown(ctx.region);
    if (!quest) return actor;
    const state = TownQuests.state(player,quest);
    const worker = entity.i === quest.worker && (entity.kind === 'npc' || entity.kind === 'local');
    const giver = entity.i === quest.giver && (entity.kind === 'npc' || entity.kind === 'local');
    if ((state.phase === 'accepted' && worker) || (state.phase !== 'accepted' && giver)) {
      actor.job = {phase:state.retried && state.phase === 'accepted' ? 'retry' : state.phase, path:state.path, worker};
    }
    return actor;
  }

  function monastery(p, ctx, actor, name) {
    if (!actor.resident || ctx.place !== 'monastery') return null;
    const named = ctx.isMain && p.heardOffer && p.privacy === 'named';
    const house = ctx.region - 1;
    const row = copy.road[house];
    if (!row || house < 0 || house > 7) return null;
    const seen = 'house:' + ctx.region;
    if (named && !p.townSeen[seen]) return {
      key:seen, line:{speaker:name,text:withName(row[1].replace(/^“|”$/g,''),ctx)}, choices:[]
    };
    const isMaster = houseMasters[house] === name;
    if (actor.privateTopic && ctx.isMain && p.heardOffer && named && actor.authorizedRecipient === true &&
        ctx.quiet === true && letterVariants[name]) {
      const lines = scripts(...letterVariants[name]);
      return {key:'resident-brief:' + ctx.region + ':' + name.replaceAll(' ','-'),line:lines[0],lines,choices:[]};
    }
    if (actor.privateTopic && ctx.isMain && p.heardOffer && isMaster && ctx.quiet === true) {
      const seesName = named || p.disclosures[ctx.region];
      if (seesName) return {key:'private:' + ctx.region,
        line:{speaker:name,text:row[2].match(/“([^”]+)”/)?.[1] || ''},choices:[]};
      const slip = ['M-09','M-10','M-11','M-12','M-13','M-14','M-15','M-19'][house];
      const available = p.slips[slip] || (house === 7 && p.slips['M-15']);
      return {key:'permission:' + ctx.region, line:null, choices:[
        topic('tell','Tell this teacher'), ...(available ? [topic('sealed','Read the sealed account')] : []),
        topic('later','Keep walking')
      ]};
    }
    if (ctx.isMain && actor.publicResult === true && !p.townSeen['public:' + ctx.region]) return {key:'public:' + ctx.region,
      line:{speaker:name,text:withName('I know that name from the board. Welcome, [name]. Come and sit with us if you’ve a little time.',ctx)},choices:[]};
    return null;
  }

  function socialVariant(id, ctx, actor, seen) {
    const weather = ctx.weather;
    switch (id) {
      case 'V-01B': return seen && actor.helped === true ? [68,68] : null;
      case 'V-01C': return weather === 'snow' ? [92,92] : actor.localHearsay === true && actor.topic === 'news' ? [86,88] : null;
      case 'V-02B':
        if (actor.beatPlayer === true && !seen) return [227,227];
        if (actor.sawPlayerLeave === true && !seen) return [231,231];
        if (actor.attendingNext === true) return [221,223];
        if (!seen && (weather === 'mist' || weather === 'fog')) return [213,217];
        return null;
      case 'V-03B': return actor.publicLocalMark === true && seen ? [341,341] : null;
      case 'V-03C': return [ctx.season === 'spring' ? 351 : 353,357];
      case 'V-04B': return actor.publicLocalMark === true && seen ? [465,465] : weather === 'rain' && seen ? [469,469] : null;
      case 'V-04E': return ctx.season === 'autumn' ? [546,550] : [554,558];
      case 'V-05C-smith': return weather === 'ash' ? [614,614] : actor.attendingNext === true ? [618,618] : null;
      case 'V-05E': return ctx.season === 'summer' && actor.offShift ? [683,691] : [695,695];
      case 'V-06B-clerk': return weather === 'rain' ? [745,745] : null;
      case 'V-06C-worker': return actor.witnessedLocalMark === true ? [759,759] : null;
      case 'V-07B': return actor.publicLocalMark === true && seen ? [855,855] : null;
      case 'V-07C-outside': return weather === 'snow' ? [873,873] : null;
      case 'V-08B': return actor.witnessedTitle === true ? [977,seen ? 981 : 977] : null;
      case 'V-08C-office': return weather === 'rain' ? [1009,1009] : null;
      default: return null;
    }
  }

  function greeting(p, w, ctx, actor) {
    const info = typeof actor === 'string' ? {name:actor} : actor;
    const name = info?.name;
    if (!name) return null;
    if (info.job?.phase) return jobCopy(ctx.region,info.job.phase,info.job.path,info.job.worker);
    const house = monastery(p,ctx,info,name);
    if (house) return house;
    const pair = social.find(([id,start]) => Number(id.slice(2,4)) === ctx.region && voice(start)?.speaker === name);
    if (!pair) {
      if (!info.resident || ctx.place !== 'monastery') return null;
      return {key:'welcome:' + ctx.region, line:{speaker:name,
        text:'Have you been in before? The tables are open. If you’re looking for the ring, I can show you the way round.'},
        choices:[topic('tables','Tables'),topic('ring','Ring'),topic('leave','I’m just visiting')]};
    }
    const [id, start, end, repeat, partner] = pair;
    if (partner && !info.presentActors?.includes(partner)) return {key:id + ':waiting',
      line:{speaker:name,text:'Can I help you with anything while we wait?'},choices:[]};
    const seen = !!p.townSeen[id];
    const selected = socialVariant(id,ctx,info,seen) || (seen && repeat ? [repeat, repeat] : [start,end]);
    const authored = scripts(...selected);
    const lines = [];
    const options = [];
    for (let i=0;i<authored.length;i++) {
      const beat = authored[i];
      if (beat.speaker !== 'Player') {
        lines.push(beat);
        continue;
      }
      const reply = authored[i + 1];
      if (reply && reply.speaker !== 'Player') i++;
      options.push({...topic('topic-' + options.length,beat.text),reply:reply?.speaker !== 'Player' ? reply || null : null});
    }
    return {key:id,line:lines[0] || null,lines,choices:[...options,topic('leave','Leave')]};
  }

  return {greeting,jobCopy,fromEntity};
})();
if (typeof module !== 'undefined') module.exports = PilgrimageCampaignTowns;
