/* Local hunting advice and dungeon danger labels. */
const HuntCharts = (() => {
  const dungeons = typeof Dungeons !== 'undefined' ? Dungeons : require('./dungeons.js');
  const progression = typeof Progression !== 'undefined' ? Progression : require('./progression.js');
  const levels = typeof CharacterLevels !== 'undefined' ? CharacterLevels : require('./character_levels.js');
  const learning = typeof Learning !== 'undefined' ? Learning : require('./learning.js');
  const techniques = typeof Techniques !== 'undefined' ? Techniques : require('./techniques.js');
  const numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const disciplines = { swords: 'Swords', fencing: 'Fencing', archery: 'Archery', magery: 'Magery' };
  const localCamps = {
    1: [
      { tpl: 'b101', role: 'Steady coin' },
      { tpl: 'b102', role: 'First practice' },
      { tpl: 'b104', role: 'Dangerous quarry' }
    ],
    2: [
      { tpl: 'b201', role: 'Steady coin' },
      { tpl: 'b203', role: 'Field practice' }
    ],
    3: [
      { tpl: 'b301', role: 'Steady coin' },
      { tpl: 'b302', role: 'Field practice' },
      { tpl: 'b304', role: 'Dangerous quarry' }
    ],
    4: [
      { tpl: 'b401', role: 'Steady coin' },
      { tpl: 'b403', role: 'Field practice' },
      { tpl: 'b404', role: 'Dangerous quarry' }
    ],
    5: [
      { tpl: 'b501', role: 'Dangerous quarry' },
      { tpl: 'b504', role: 'Field practice' },
      { tpl: 'b503', role: 'Easier hunt' }
    ],
    6: [
      { tpl: 'b603', role: 'Steady coin' },
      { tpl: 'b602', role: 'Easier hunt' },
      { tpl: 'b604', role: 'Dangerous quarry' }
    ],
    7: [
      { tpl: 'b701', role: 'Steady coin' },
      { tpl: 'b704', role: 'Easier hunt' },
      { tpl: 'b703', role: 'Dangerous quarry' }
    ],
    8: [
      { tpl: 'b803', role: 'Steady coin' },
      { tpl: 'b802', role: 'Field practice' },
      { tpl: 'b804', role: 'Dangerous quarry' }
    ],
  };
  const camps = r => localCamps[r] || [];
  const enabled = r => Object.hasOwn(localCamps, r);
  const regionalAdvice = [
    '',
    'The Split Weir and the shore near Rat Rocks are good first hunts. Draw one creature at a time.',
    'Try Marsh Goblins or Fen Toads at the reed huts before hunting Reedback Leeches at the pools. The nearby dungeon offers a route past the marsh guards.',
    'Start with Gremlins or Slugs. Try the Hill Raiders’ scout tents before the Bandit Fort or the Barrow Soldiers. Save the Pallbearer for a return trip.',
    'Start with the River Wights or the dungeon entrance. The Marauder War Camp is farther out. Bring healing and an escape route for the River Kraken.',
    'Work from Beetles and Spiders up to Slag Rams and Sentinels at the Dragon Roost’s kiln shelf. Try Wyvern Cliffs before the Dragon Roost. Return for the Red Dragon with better gear and supplies.',
    'Begin with Cave Ghouls or Violet Shades in the countryside. A Deep Shade and Barrow Golem wait farther in. Leave room to pull them separately.',
    'The Winter Den’s outer tracks offer a route between wolf packs. Clear a retreat before facing the Frost Warden. Plan a return trip for the Sphinx and the White Hart.',
    'Try the Brass Barracks or the nearby dungeon. Ink Hounds and archive crews patrol the Barracks’ records wing. Return for the Borrower’s Wraith after raising your mastery.',
  ];
  function advice(r, p, sites=[]) {
    if(r!==1 || !p?.level)return regionalAdvice[r] || '';
    if(!coveReady(p)||!sites.some(site=>site.hunt?.campId==='L1a')){
      return regionalAdvice[1]+' Spend points in your combat skill and carry healing before trying Smugglers’ Cove.';
    }
    return 'Try a single Sentry at the edge of Smugglers’ Cove. The Hookmen and captain deeper in the camp are return challenges.';
  }
  const labels = (low, high = low) => `Combat Circle ${numerals[low]}${low === high ? '' : '–' + numerals[high]}`;
  const floorName = f => `Floor ${numerals[f + 1]}`;
  const profiles = new Map();
  const keepers = new Map();

  function floorInfo(r, f, layout) {
    if (!enabled(r) || !dungeons.floor(r, f)) return null;
    const id = `${r}:${f}`;
    if (profiles.has(id)) return profiles.get(id);
    layout ||= dungeons.build(r, f);
    const quarry = [...new Map(layout.entities.filter(e => e.kind === 'dmon' && !e.lieutenant &&
      !e.tutorial && (!layout.route || layout.route.includes(e.room)))
      .map(e => [e.species, { name: e.name, ...dungeons.combatProfile(e) }])).values()].filter(e => e.hostile);
    if (!quarry.length) return null;
    const low = Math.min(...quarry.map(q => q.dangerCircle)), high = Math.max(...quarry.map(q => q.dangerCircle));
    const mastery = f === 3 && r < 8 ? 'Recommended skill ' + [100,105,110,115][Math.floor((r-1)/2)] +
      '–' + [105,110,115,120][Math.floor((r-1)/2)] : '';
    const info = { quarry, low, high, circle: labels(low, high), mastery,
      caption: [floorName(f), labels(low, high), mastery].filter(Boolean).join(' · ') };
    profiles.set(id, info);
    return info;
  }

  function profile(s, input, chosen) {
    const equipped = Object.hasOwn(disciplines, input.weapon) ? input.weapon : 'swords';
    const discipline = Object.hasOwn(disciplines, chosen) ? chosen : equipped;
    const skill = s.sk[discipline] || 0, cap = progression.skillCap(s, discipline);
    const available = techniques.catalog.filter(t => t.discipline === discipline &&
      s.techniques?.learned?.[t.id] && techniques.skillProgress(s, t).met);
    const level=s.progression?.era===1 ? levels.view(s).level : null;
    const matches=discipline==='magery' ? s.attr?.int>0 : equipped===discipline && !!input.weapon;
    const supplied=(s.bandages||0)+(s.tonics||0);
    const healthRatio=level ? s.hp/progression.maxHp(s) : 1;
    const armor=Object.values(s.eq||{}).reduce((sum,id)=>sum+(s.inv?.find(item=>item.id===id)?.stats?.def||0),0);
    const effective=skill+Math.min(8,armor*.5)+Math.min(4,supplied*2)+(available.length?3:0)
      -(matches?0:18)-(healthRatio<.65?9:0);
    return { discipline, equipped, skill, cap, level, learning: input.learning, effective, matches, healthRatio,
      canTrain: progression.available(s, discipline) > 0, techniques: available,
      mark: [8, 7, 6, 5, 4, 3, 2, 1].find(r => s.boss?.[r]) || 0,
      supplied: supplied>0 };
  }

  const coveReady = p => p.level>=5 && p.skill>=50 && p.matches && p.supplied && p.healthRatio>=.65 && p.effective>=51;
  function readiness(p, quarry) {
    const required = q => Math.max(q.dangerSkill || 0, q.diff || 0)+
      Math.max(0,Math.round(((q.mult||0)-.5)*8))+(q.overwhelmingDamage?10:0);
    const hostile=quarry.filter(q=>q.hostile);
    return {
      easiest: Math.min(...quarry.map(required)),
      hardest: Math.max(...quarry.map(required)),
      hostile: hostile.length>0
    };
  }

  function guidance(p, quarry) {
    const skillNeeded = Math.max(...quarry.map(q => q.dangerSkill));
    const concepts = [...new Set(quarry.flatMap(q => learning.regionConcepts(q.sql)))];
    const sql=learning.missing(p.learning,concepts).length ? 'Some SQL concepts here may be new to you.' :
      concepts.some(id=>!learning.ready(p.learning,id)) ? 'You can review this Circle’s SQL at the monastery before going.' : '';
    if(p.level){
      if(coveReady(p)&&quarry.length===1&&quarry[0].id==='cove-sentry'){
        return {risk:'Suitable with care',practice:'Draw one Sentry into open ground and keep a clear retreat.',sql};
      }
      const rating=readiness(p,quarry), need=rating.hardest;
      const danger=rating.hostile&&need>p.effective+(p.matches?0:18)+4;
      return {risk:danger?'Return challenge':rating.hostile?'Suitable with care':'Gentler quarry',
        practice:!p.matches?'Use your equipped discipline or bring its matching weapon.':
          danger?'Invest in combat skill and carry healing before returning.':
          need<p.effective-18?'A safer hunt with smaller XP awards.':'Pick a single target and leave an escape route.',
        sql};
    }
    const ceiling = Math.max(...quarry.map(q => q.ceiling ?? progression.combatCeilings[q.circle]));
    const weight = Math.max(0,...quarry.map(q=>progression.practiceMatch(p.skill,q.trainingDifficulty??q.diff).weight));
    const practice=p.skill<100
      ? weight>=.75?'Strong practice at this skill.':weight>=.5?'Useful practice at this skill.':weight>0?'Limited practice at this skill.':'No matching quarry for practice.'
      :p.skill<ceiling?`Quarry can train ${disciplines[p.discipline]} to ${ceiling}.`:'';
    return {
      risk: p.skill < skillNeeded ? 'High for this skill' : 'Appropriate for this skill',
      practice: p.canTrain ? practice : '',
      sql
    };
  }

  function selectSites(p, r, sites) {
    if(p.level){
      if(r===1&&!coveReady(p)){
        const shore=sites.filter(site=>site.hunt?.campId==='H1'||['b101','b102'].includes(site.hunt?.tpl));
        const stairs=sites.find(site=>site.kind==='stairs');
        if(shore.length)return stairs?[...shore,{...stairs,role:'Dungeon entrance'}]:shore;
      }
      const candidates=sites.filter(site=>site.quarry.length);
      const score=site=>{
        const rating=readiness(p,site.quarry), xp=rating.easiest;
        return rating.hardest>p.effective+4 ? Math.min(0,p.effective-rating.hardest) : Math.max(1,xp);
      };
      const sorted=candidates.sort((a,b)=>score(b)-score(a));
      const cove=r===1&&coveReady(p)?sites.find(site=>site.hunt?.campId==='L1a'):null;
      const reeds=r===2?sites.find(site=>site.hunt?.campId==='L2a'):null;
      const edge=cove?.quarry.filter(q=>q.id==='cove-sentry');
      const choices=sorted.filter(site=>site.hunt&&site!==cove&&site!==reeds).slice(0,cove||reeds||r>2?2:3);
      if(cove)choices.unshift({...cove,role:'Cove entrance',quarry:edge.length?edge:cove.quarry});
      if(reeds){
        const edge=reeds.quarry.filter(q=>['b201','b205'].includes(q.id));
        choices.unshift({...reeds,role:'Reed huts',quarry:edge.length?edge:reeds.quarry});
      }
      const entrance=sites.find(site=>site.kind==='stairs');
      return entrance?[...choices,entrance]:choices;
    }
    const score = site => {
      const g = guidance(p, site.quarry);
      const best=Math.max(0,...site.quarry.map(q=>progression.practiceMatch(p.skill,q.trainingDifficulty??q.diff).weight));
      return (p.canTrain&&p.skill<100?best*6:0) + (g.risk!=='High for this skill'?2:0) +
        (site.role==='Steady coin'?1:0);
    };
    if (r <= 2) {
      const early = p.skill < 10 && p.canTrain;
      return sites.filter(s => (!early||!s.hunt?.species) &&
        (r !== 1 || s.hunt?.tpl !== (early ? 'b104' : 'b102')))
        .sort((a,b) => early ? Number(b.hunt?.tpl==='b102')-Number(a.hunt?.tpl==='b102') : score(b)-score(a));
    }
    const camps = sites.filter(s => s.hunt).sort((a,b) => score(b)-score(a)).slice(0,2);
    const expedition = sites.find(s => s.kind === 'stairs');
    return expedition ? [...camps,expedition] : camps;
  }

  function keeperAdvice(r) {
    if (keepers.has(r)) return keepers.get(r);
    const dungeon = dungeons.get(r), f = dungeon.storyFloor;
    const keeper = dungeons.build(r, f).entities.find(e => e.storyKeeper);
    const threshold = keeper && dungeons.combatProfile(keeper).trial?.opposed;
    const advice = keeper ? `${keeper.name} guards ${floorName(f)}.${threshold ? ` Recommended skill ${threshold}.` : ''}` : '';
    keepers.set(r, advice);
    return advice;
  }

  return { camps, enabled, disciplines, numerals, labels, floorInfo, profile, guidance, keeperAdvice, selectSites, advice };
})();

if (typeof module !== 'undefined') module.exports = HuntCharts;
