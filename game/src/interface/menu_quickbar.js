/* The Character page, picker and rail project the same catalog and references. */
const MenuQuickbar = (() => {
  // Cell numbers are fixed by the approved paintings, independent of level and catalog order.
  const sheets = [
    [
      'basic.magery','magery.flame-touch','magery.frost-dart','magery.poison',
      'magery.fireball','magery.healing','magery.poison-cloud','magery.gust',
      'magery.ice-lance','magery.lightning-bolt','magery.ward','magery.entangle',
      'magery.regeneration','magery.scorch','magery.sunlance','magery.magic-barrage',
      'magery.blizzard','magery.life-drain','magery.blink','magery.force-wave',
      'magery.chain-lightning','magery.mana-siphon','magery.unwrite','magery.crystal-shard',
      'magery.meteor'
    ],
    [
      'basic.swords','swords.cross-cut','swords.cleave','swords.guard-break',
      'swords.hamstring','swords.pommel-strike','swords.iron-guard','swords.long-cut',
      'swords.armor-shear','swords.kingsfall','swords.rending-cut','swords.final-stroke',
      'basic.fencing','fencing.stop-thrust','fencing.drawn-point','fencing.bind',
      'fencing.impale','fencing.riposte','fencing.passata','fencing.disengage',
      'fencing.mirror-riposte','fencing.needle-point','fencing.beat-and-thrust','fencing.redouble',
      'magery.rewrite'
    ],
    [
      'basic.axes','axes.split','axes.hook','axes.axe-hurl',
      'axes.breach','axes.whirlwind','axes.rift','axes.hew',
      'axes.fell','axes.overrun','axes.sunder','basic.maces',
      'maces.knock','maces.ring-out','maces.crack','maces.earthshock',
      'maces.set-guard','maces.low-blow','maces.battering-ram','maces.crush',
      'maces.aftershock','maces.judgment'
    ],
    [
      'basic.archery','archery.true-shot','archery.pinning-shot','archery.bodkin',
      'archery.volley','archery.broadhead','archery.knee-shot','archery.split-fletch',
      'archery.full-draw','archery.gale-shot','archery.far-shot','archery.siege-shot',
      'backstab','theft.quiet-step','theft.pocket-sand','theft.cut-and-run',
      'theft.false-footfall','theft.hooked-blade','hide','steal',
      'snoop','bandage','draught','recover',
      'brace'
    ]
  ];
  const icons = new Map();
  sheets.forEach((ids,sheet) => ids.forEach((id,index) =>
    icons.set('action/'+id,{id,sheet:sheet+1,index})));
  const actionIcon = id => id && icons.has('action/'+id) ? 'action/'+id : null;
  function paintAction(slot,key) {
    const cell = icons.get(key);
    if (!cell) return false;
    const icon = slot.ownerDocument.createElement('i');
    icon.className = 'ability-icon';
    icon.setAttribute('aria-hidden','true');
    icon.dataset.actionArt = cell.id;
    icon.style.backgroundImage = 'url("art/ability-icons/icons'+cell.sheet+'.webp")';
    icon.style.backgroundPosition = (cell.index%5)*25+'% '+Math.floor(cell.index/5)*25+'%';
    slot.replaceChildren(icon);
    return true;
  }

  const labels = Object.freeze({swords:'Swordsmanship', axes:'Axe Fighting', maces:'Mace Fighting',
    fencing:'Fencing', archery:'Archery', magery:'Magery', theft:'Thievery', thievery:'Thievery'});
  const gear = Object.freeze({swords:'Sword', axes:'Axe', maces:'Mace', fencing:'Fencing weapon',
    archery:'Bow', magery:'Active spellbook or staff'});
  const skills = Object.freeze({
    hide: ['Hide','Take cover to conceal yourself. Walk quietly until your steps run out.'],
    steal: ['Steal','Select a target to lift an item. On a traveller this opens Snoop.'],
    brace: ['Brace Shield','Meet an incoming blow with your shield.']
  });
  const bind = ref => ({id:'bind',operation:'quickbar.bind',label:'Add to quickbar',ref});
  const commands = (ref,name,reason) => [
    bind(ref), {id:'use',operation:'quickbar.use',label:'Use '+name,ref,reason:reason||undefined}
  ];
  function skill(s,id,c) {
    const [label,details] = skills[id];
    const live = c.describe(id);
    const name = live?.name || label;
    const binding = {kind:'skill',id};
    const offered = id === 'hide' ? s.tut >= 1 : id === 'brace' ? s.sk?.parrying >= 25 : c.shadows;
    return {id,label:name,details,icon:c.icon({id}),binding:offered ? binding : null,
      actions:offered ? commands(binding,name,live?.canApproach ? '' : live?.reason) : [],
      note:offered ? '' : id === 'hide' ? 'Complete the first SQL lesson.' :
        id === 'brace' ? 'Requires Parrying 25.' : 'Learn a Shadows page first.'};
  }

  function ability(s,d,c) {
    const basic = d.id.startsWith('basic.');
    const known = basic || (d.id === 'backstab' ? c.shadows : !!s.techniques?.learned?.[d.id]);
    const binding = !basic && known ? {kind:'action',id:d.id} : null;
    const group = labels[d.discipline] || 'Thievery';
    const assigned = binding ? c.slots.findIndex(ref => ref?.kind === binding.kind && ref.id === d.id) : -1;
    const rank = c.progress(s,d);
    const available = known && rank.met;
    const status = basic ? 'Fixed Attack' : !known ? 'Unlearned' : !rank.met ? 'Rank locked' :
      assigned >= 0 ? 'Slot '+(assigned+1) : 'Known';
    const eligible = c.eligibility(s,d);
    const source = basic ? 'Basic attack' : d.id === 'backstab' ? 'Book of Shadows' :
      [d.source?.dojo ? 'Monastery training · '+c.town(d.source.dojo) : 'Find a technique scroll.',
        d.source?.discovery?.length ? 'Also dropped by '+d.source.discovery.join(', ')+'.' : ''].filter(Boolean).join(' ');
    const discipline = d.skill ? c.skillName(d.skill) : d.id === 'backstab' ? 'Stealth' : group;
    const target = d.target === 'self' ? 'Self' : 'Enemy';
    const required = d.requirement ?? rank.required ?? 0;
    const costs = [d.mana && d.mana+' mana', d.stamina && d.stamina+' stamina', target, d.range && d.range+' tiles'];
    const weapon = d.id === 'backstab' ? gear.fencing : gear[d.equipment || d.discipline];
    const reason = eligible?.reason || (!known ? 'Learn this ability first.' : '');
    const timing = [d.cast > 0 && 'Stand still '+d.cast+'s', d.recovery && 'Attack '+Math.max(.4,d.recovery)+'s',
      d.shared > 0 && 'All abilities '+d.shared+'s after release'].filter(Boolean).join(' · ');
    return {id:d.id,label:d.name,icon:c.icon(d),binding,group,known,available:available&&!reason,
      rank:required,selected:assigned >= 0,note:basic ? status : required+' · '+status,
      details:[d.description,source,[discipline+' '+Number((Number(rank.current)||0).toFixed(1))+'/'+required,
        d.also && 'Stealth '+(s.sk?.stealth || 0)+'/'+d.also,weapon].filter(Boolean).join(' · '),
        costs.filter(Boolean).join(' · '),timing,c.policy(d),reason].filter(Boolean).join('\n'),
      actions:binding ? commands(binding,d.name,reason) : []};
  }

  function abilities(s,c) {
    const records = c.moves.map(d => ability(s,d,c));
    const active = labels[c.discipline];
    return records.sort((a,b) => (b.group===active)-(a.group===active) ||
      a.group.localeCompare(b.group) || a.rank-b.rank || a.label.localeCompare(b.label));
  }

  const matches = (row,filter) => filter === 'known' ? row.known :
    filter === 'available' ? row.available : filter === 'locked' ? !row.available : true;
  function grid(records,filter,conflict) {
    const rows = records.filter(row => matches(row,filter));
    const actions = ['all','known','available','locked'].map(id => ({
      id:'filter-'+id,operation:'quickbar.filter',ref:id,primary:id === filter,
      label:id[0].toUpperCase()+id.slice(1)
    }));
    const warning = conflict && 'Hide shared an old slot. Use Skills → Hiding to choose a free one.';
    return {rows,actions,grid:true,message:warning || (!rows.length ? 'No abilities match this filter.' : undefined)};
  }
  return Object.freeze({commands,bind,ability,abilities,skill,grid,labels,actionIcon,paintAction});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MenuQuickbar;
