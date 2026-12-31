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
    snoop: ['Snoop','Inspect a nearby traveller\u2019s backpack with a learned shadow page. They may catch you looking.'],
    steal: ['Steal','Read a shadow scroll, then approach a creature or rival from behind or while hidden.'],
    tame: ['Tame','Select a calm animal, approach it and offer food.'],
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
    const offered = id === 'hide' ? s.tut >= 1 : id === 'brace' ? s.sk?.parrying >= 25 : true;
    const reason = (id === 'snoop' || id === 'steal') && !c.shadows ? 'Read a shadow scroll in your Bag or inscribe it in the Thievery Tome.' :
      live?.canApproach ? '' : live?.reason;
    return {id,label:name,details,icon:c.icon({id}),binding:offered ? binding : null,
      actions:offered ? commands(binding,name,reason) : [],
      note:offered ? '' : id === 'hide' ? 'Complete the first SQL lesson.' :
        'Requires Parrying 25.'};
  }

  function ability(s,d,c) {
    const known = d.id === 'backstab' ? c.shadows : !!s.techniques?.learned?.[d.id];
    const binding = known ? {kind:'action',id:d.id} : null;
    const group = labels[d.discipline] || 'Thievery';
    const assigned = binding ? c.slots.findIndex(ref => ref?.kind === binding.kind && ref.id === d.id) : -1;
    const rank = c.progress(s,d);
    const available = known && rank.met;
    const status = !known ? 'Unlearned' : !rank.met ? 'Rank locked' :
      assigned >= 0 ? 'Slot '+(assigned+1) : 'Known';
    const eligible = c.eligibility(s,d);
    const source = d.id === 'backstab' ? 'Read a shadow scroll in your Bag or inscribe it in the Thievery Tome.' :
      [d.source?.dojo ? 'Train at the monastery in '+c.town(d.source.dojo)+'.' : 'Find a technique scroll.',
        d.source?.discovery?.length ? 'Dropped by '+d.source.discovery.join(', ')+'.' : ''].filter(Boolean).join(' ');
    const discipline = d.skill ? c.skillName(d.skill) : d.id === 'backstab' ? 'Stealth' : group;
    const target = d.target === 'self' ? 'Self' : 'Enemy';
    const required = d.requirement ?? rank.required ?? 0;
    const weapon = gear[d.equipment];
    const reason = eligible?.reason || (!known ? 'Learn this ability first.' : '');
    const ranks = [{label:discipline, value:Number(rank.current)||0, goal:required}];
    if (d.also) ranks.push({label:'Stealth',value:s.sk?.stealth||0,goal:d.also});
    const facts = [
      ['Cost',d.mana ? d.mana+' mana' : d.stamina ? d.stamina+' stamina' : 'Free'],
      ['Target',target+(d.range ? ' · '+d.range+' tiles' : '')],
      ['Equipment',weapon || 'Any'], ['Cast', d.cast ? 'Stand still '+d.cast+' s' : 'Instant'],
      ['Attack recovery',Math.max(.4,d.recovery)+' s'], ['Shared recovery',d.shared+' s']
    ];
    return {id:d.id,label:d.name,icon:c.icon(d),binding,group,known,available,
      rank:required,selected:assigned >= 0,note:'Rank '+required+' · '+status,
      summary:d.description, card:{ranks,facts,source,policy:c.policy(d),reason:!known ? 'Unlearned' : reason},
      actions:binding ? commands(binding,d.name,reason) : []};
  }

  function abilities(s,c) {
    const records = c.moves.filter(d => !d.id.startsWith('basic.')).map(d => ability(s,d,c));
    const active = labels[c.discipline];
    return records.sort((a,b) => (b.group===active)-(a.group===active) ||
      a.group.localeCompare(b.group) || a.rank-b.rank || a.label.localeCompare(b.label));
  }

  const matches = (row,filter) => filter === 'known' ? row.known :
    filter === 'available' ? row.available : filter === 'locked' ? !row.available : true;
  function grid(records,filter,conflict) {
    const rows = records.filter(row => matches(row,filter));
    const actions = ['available','known','all'].map(id => ({
      id:'filter-'+id,operation:'quickbar.filter',ref:id,primary:id === filter,
      label:{available:'Available',known:'Learned',all:'Show all'}[id]
    }));
    const warning = conflict && 'Hide shared an old slot. Use Skills → Hiding to choose a free one.';
    return {rows,actions,grid:true,message:warning || (!rows.length ? filter === 'available' ? 'No learned abilities match your ranks yet. Choose Show all to see where to learn them.' : 'No learned abilities yet. Choose Show all to explore.' : undefined)};
  }
  function detailLines(a,extra) {
    const cost=a.mana ? a.mana+' mana' : a.stamina ? a.stamina+' stamina' : '';
    const summary=a.id==='swords.cross-cut' ? a.power+'× sword damage' :
      a.id==='hide' && a.name==='Reveal' ? 'Leave cover' :
      typeof a.healing==='number' ? 'Restores '+a.healing+' HP' :
      skills[a.id]?.[1].split('. ')[0] || a.description?.split('. ')[0] || a.note;
    const status=a.odds || (a.repeating ? 'Tap to stop attacking' : a.active ? 'In hand' :
      a.techniqueRemaining>0 ? 'Abilities ready in '+a.techniqueRemaining.toFixed(1)+'s' :
      a.remaining>0 ? 'Ready in '+a.remaining.toFixed(1)+'s' :
      a.countercast ? 'Countercast ready' : a.reason);
    return [...new Set([summary, cost, extra, status].filter(Boolean))];
  }

  function showDetail(rail,button,action,extra) {
    const card=document.createElement('div');
    card.id='quick-detail';
    card.setAttribute('role','tooltip');
    const name=document.createElement('b');
    name.textContent=action.name;
    card.append(name);
    for (const line of detailLines(action,extra)) {
      const part=document.createElement('span');
      part.textContent=line;
      card.append(part);
    }
    const bar=rail.getBoundingClientRect(), r=button.getBoundingClientRect();
    const side=bar.left>bar.width;
    card.classList.toggle('side',side);
    if (!side && innerWidth<=420) card.classList.add('compact');
    document.body.append(card);
    const x=r.left+r.width/2, y=r.top+r.height/2;
    const clamp=(value,limit)=>Math.max(6,Math.min(value,limit-6));
    const w=card.offsetWidth,h=card.offsetHeight;
    // Use the gap between movement and navigation for a central portrait slot.
    let left=clamp(side ? bar.left-w-12 : x-w/2, innerWidth-w);
    if (!side) {
      const stick=document.querySelector('.movement-joystick')?.getBoundingClientRect();
      const nav=document.querySelector('#nav .nav-destinations')?.getBoundingClientRect();
      if (stick && nav && nav.left-stick.right>=w+6 && x>stick.right+12 && x<nav.left-12)
        left=Math.max(stick.right+3,Math.min(left,nav.left-w-3));
    }
    const top=clamp(side ? y-h/2 : bar.top-h-12, innerHeight-h);
    card.style.left=left+'px';
    card.style.top=top+'px';
    card.style.setProperty('--tip',(side ? y-top : x-left)+'px');
    return card;
  }
  return Object.freeze({detailLines,showDetail,commands,bind,ability,abilities,skill,grid,labels,actionIcon,paintAction});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MenuQuickbar;
