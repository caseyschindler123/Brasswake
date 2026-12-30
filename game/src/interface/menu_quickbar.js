/* The Character page, picker and rail project the same catalog and references. */
const MenuQuickbar = (() => {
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
  return Object.freeze({commands,bind,ability,abilities,skill,grid,labels});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MenuQuickbar;
