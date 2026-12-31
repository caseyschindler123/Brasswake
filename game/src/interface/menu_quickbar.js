/* The Character page, picker and rail project the same catalog and references. */
const MenuQuickbar = (() => {
  const labels = Object.freeze({swords:'Swordsmanship', axes:'Axe Fighting', maces:'Mace Fighting',
    fencing:'Fencing', archery:'Archery', magery:'Magery', theft:'Thievery', thievery:'Thievery'});
  const gear = Object.freeze({swords:'Sword', axes:'Axe', maces:'Mace', fencing:'Fencing weapon',
    archery:'Bow', magery:'Active spellbook or staff'});
  const skills = Object.freeze({
    hide: ['Hide','Take cover to conceal yourself. Walk quietly until your steps run out.'],
    snoop: ['Snoop','Inspect a nearby traveller\u2019s backpack with a Book of Shadows page. They may catch you looking.'],
    steal: ['Steal','Learn a Book of Shadows page, then approach a creature or rival from behind or while hidden.'],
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
    const reason = (id === 'snoop' || id === 'steal') && !c.shadows ? 'Learn a page from the Book of Shadows.' :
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
    const source = d.id === 'backstab' ? 'Learn a page from the Book of Shadows.' :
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
  return Object.freeze({commands,bind,ability,abilities,skill,grid,labels});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MenuQuickbar;
