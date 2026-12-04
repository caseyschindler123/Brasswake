/* Local hunting advice and dungeon danger labels. */
const HuntCharts = (() => {
  const dungeons = typeof Dungeons !== 'undefined' ? Dungeons : require('./dungeons.js');
  const progression = typeof Progression !== 'undefined' ? Progression : require('./progression.js');
  const learning = typeof Learning !== 'undefined' ? Learning : require('./learning.js');
  const techniques = typeof Techniques !== 'undefined' ? Techniques : require('./techniques.js');
  const numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const disciplines = { swords: 'Swords', fencing: 'Fencing', archery: 'Archery', magery: 'Magery' };
  const localCamps = {
    1: [
      { tpl: 'b101', role: 'Steady coin', reason: 'Take the rats one at a time and return to town to bank your earnings.' },
      { tpl: 'b102', role: 'First practice', reason: 'The gulls are a gentle start while you learn to land your basic attack.' },
      { tpl: 'b104', role: 'Dangerous quarry', reason: 'Try the thicket when you’re ready to fight a caster and leave under pressure.' }
    ],
    2: [
      { tpl: 'b201', role: 'Steady coin', reason: 'Bank the goblins’ coin between trips. Draw one to the edge of the camp.' },
      { tpl: 'b203', role: 'Field practice', reason: 'The mites are a quieter alternative when the goblins are gathering.' }
    ],
    3: [
      { tpl: 'b301', role: 'Steady coin', reason: 'Look for the hill gremlins in the grass and fight them at the edge of their ground.' },
      { tpl: 'b302', role: 'Field practice', reason: 'Look for slugs in open ground where you can choose your distance.' },
      { tpl: 'b304', role: 'Dangerous quarry', reason: 'Use the rocks to break sight when a wisp prepares a spell.' }
    ],
    4: [
      { tpl: 'b401', role: 'Steady coin', reason: 'Draw a bandit away from the rest before you commit to the fight.' },
      { tpl: 'b403', role: 'Field practice', reason: 'Fight at the edge of the wood so you have open ground to retreat across.' },
      { tpl: 'b404', role: 'Dangerous quarry', reason: 'Keep your route back to the crossing in view when you approach the ghosts.' }
    ],
    5: [
      { tpl: 'b501', role: 'Dangerous quarry', reason: 'Give a golem room and move aside when it winds up.' },
      { tpl: 'b504', role: 'Field practice', reason: 'The vent spiders offer practice against a quicker foe. Fight by the edge of the rocks.' },
      { tpl: 'b503', role: 'Easier hunt', reason: 'When you need a gentler outing, look for beetles on the open ash.' }
    ],
    6: [
      { tpl: 'b603', role: 'Steady coin', reason: 'Take the shades one at a time and use the terrain to break sight.' },
      { tpl: 'b602', role: 'Easier hunt', reason: 'The violet shades offer a gentler outing when your supplies run low.' },
      { tpl: 'b604', role: 'Dangerous quarry', reason: 'Leave enough space to move around the golem’s next blow.' }
    ],
    7: [
      { tpl: 'b701', role: 'Steady coin', reason: 'Hunt the harpies near the foot of their crags where you have room to move.' },
      { tpl: 'b704', role: 'Easier hunt', reason: 'Use the edge of the trees for cover when the ghosts cast.' },
      { tpl: 'b703', role: 'Dangerous quarry', reason: 'Keep the high road behind you and leave room for the gargoyle’s attack.' }
    ],
    8: [
      { tpl: 'b803', role: 'Steady coin', reason: 'Follow the sprites to the forest edge, where you can draw one away from the others.' },
      { tpl: 'b802', role: 'Field practice', reason: 'On the road, watch for a second wraith and keep your way back open.' },
      { tpl: 'b804', role: 'Dangerous quarry', reason: 'Approach the golems with open ground behind you.' }
    ],
  };
  const camps = r => localCamps[r] || [];
  const enabled = r => Object.hasOwn(localCamps, r);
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
    return { discipline, equipped, skill, cap, learning: input.learning,
      canTrain: progression.available(s, discipline) > 0, techniques: available,
      mark: [8, 7, 6, 5, 4, 3, 2, 1].find(r => s.boss?.[r]) || 0,
      supplied: (s.bandages || 0) + (s.tonics || 0) > 0 };
  }

  function guidance(p, quarry) {
    const skillNeeded = Math.max(...quarry.map(q => q.dangerSkill));
    const concepts = [...new Set(quarry.flatMap(q => learning.regionConcepts(q.sql)))];
    const ceiling = Math.max(...quarry.map(q => q.ceiling ?? progression.combatCeilings[q.circle]));
    const weight = Math.max(0,...quarry.map(q=>progression.practiceMatch(p.skill,q.trainingDifficulty??q.diff).weight));
    const practice=p.skill<100
      ? weight>=.75?'Strong practice at this skill.':weight>=.5?'Useful practice at this skill.':weight>0?'Limited practice at this skill.':'No matching quarry for practice.'
      :p.skill<ceiling?`Quarry can train ${disciplines[p.discipline]} to ${ceiling}.`:'';
    return {
      risk: p.skill < skillNeeded ? 'High for this skill' : 'Manageable one at a time',
      practice: p.canTrain ? practice : '',
      sql: learning.missing(p.learning, concepts).length ? 'Some SQL concepts here may be new to you.' :
        concepts.some(id => !learning.ready(p.learning, id)) ? 'You can review this Circle’s SQL at the dojo before going.' : ''
    };
  }

  function selectSites(p, r, sites) {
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
    const advice = keeper ? `${keeper.name} guards ${floorName(f)}.${threshold ? ` Try the keeper around ${threshold} skill with good gear.` : ''}` +
      (r===2?' Finish any Marsh Goblin already pursuing you before you fight the keeper. If you’re cornered, get out early.':'') : '';
    keepers.set(r, advice);
    return advice;
  }

  return { camps, enabled, disciplines, numerals, labels, floorInfo, profile, guidance, keeperAdvice, selectSites };
})();

if (typeof module !== 'undefined') module.exports = HuntCharts;
