/* Learned combat techniques and the per-character loadout. Range is in tiles, recovery in seconds. */
const Techniques = (() => {
  const weapons = { swords:'a sword', axes:'an axe', maces:'a mace or hammer', fencing:'a fencing weapon',
    archery:'a bow', magery:'a staff or active spellbook' };
  const labels = { swords:'Swordsmanship', axes:'Axe Fighting', maces:'Mace Fighting', fencing:'Fencing',
    archery:'Archery', magery:'Magery', stealth:'Stealth', hiding:'Hiding', theft:'Thievery' };
  // ID, name, rank, monastery (0 basic, 9 rare, 10 Shadows), effect, power, cost, tiles,
  // windup, ordinary recovery, shared ability recovery, description.
  const lessons = [
    ['basic.swords', 'Swing', 0, 0, 'damage', 1, 3, 1.35, 0, 1.5, 0, 'Swing your sword twice.'],
    ['swords.cross-cut', 'Cross Cut', 45, 1, 'burst', 1.7, 7, 1.35, 0, 1.85, 5, '1.70× front hit. Frequent burst before the long finish.'],
    ['swords.cleave', 'Cleave', 60, 2, 'area', 1.2, 11, 1.35, 0, 1.8, 5, '120° forward arc. 1.20× primary, 0.55× each of up to two more in the arc. Ignore targets behind cover.'],
    ['swords.guard-break', 'Guard Break', 60, 2, 'expose', 1, 8, 1.35, 0, 1.65, 6, '1× through armor. Expose for the next hit.'],
    ['swords.hamstring', 'Hamstring', 70, 3, 'slow', 1.05, 8, 1.35, 0, 1.6, 4, '1.05× and slow the target.'],
    ['swords.pommel-strike', 'Pommel Strike', 80, 4, 'interrupt', 0.85, 9, 1.3, 0, 1.45, 5, '0.85×. Interrupt a visible windup.'],
    ['swords.iron-guard', 'Iron Guard', 90, 5, 'defend', 14, 9, 0, 0, 1.2, 5, 'Brace against the next blow.'],
    ['swords.long-cut', 'Long Cut', 92, 6, 'lunge', 1.2, 10, 2.15, 0, 1.7, 4, 'Slide into melee range along a clear path, then strike for 1.20×.'],
    ['swords.armor-shear', 'Armor Shear', 95, 7, 'pierce', 1.25, 10, 1.35, 0, 1.9, 6, '1.25× ignoring armor.'],
    ['swords.kingsfall', 'Kingsfall', 95, 9, 'pierce', 1.95, 18, 1.55, 0, 2.55, 8, '1.95× ignoring armor.'],
    ['swords.rending-cut', 'Rending Cut', 98, 8, 'bleed', 1.15, 11, 1.35, 0, 1.9, 6, '1.15× plus a bleeding wound.'],
    ['swords.final-stroke', 'Final Stroke', 100, 8, 'burst', 1.55, 17, 1.35, 0, 2.5, 10, '2.80× below 25% HP, 1.55× otherwise. High commitment on a miss.'],
    ['basic.fencing', 'Thrust', 0, 0, 'damage', 1.1, 3, 1.35, 0, 1.15, 0, 'Three quick thrusts.'],
    ['fencing.stop-thrust', 'Stop Thrust', 45, 1, 'precision', 1.15, 6, 1.35, 0, 1.4, 3, '1.15× with precision against an approach.'],
    ['fencing.drawn-point', 'Drawn Point', 60, 2, 'bleed', 1, 7, 1.35, 0, 1.4, 6, '1× plus a bleeding wound.'],
    ['fencing.bind', 'Bind', 70, 3, 'slow', 0.9, 7, 1.35, 0, 1.3, 4, '0.90× and hinder movement.'],
    ['fencing.impale', 'Impale', 70, 3, 'hurl', 1.2, 12, 4, 0, 1.8, 5, 'Throw point first, 1.20× on impact, 0.8 s stun, run in, 0.60× pull.'],
    ['fencing.riposte', 'Riposte', 80, 4, 'riposte', 11, 8, 0, 0, 1.2, 4, 'Prepare a counter against the next hit.'],
    ['fencing.passata', 'Passata', 90, 5, 'lunge', 1.2, 9, 2.25, 0, 1.4, 4, '1.20× and close along a clear line.'],
    ['fencing.disengage', 'Disengage', 92, 6, 'push', 1.05, 8, 1.55, 0, 1.35, 5, '1.05× and create space.'],
    ['fencing.mirror-riposte', 'Mirror Riposte', 95, 9, 'riposte', 23, 15, 0, 0, 1.85, 7, 'Stronger prepared counter.'],
    ['fencing.needle-point', 'Needle Point', 95, 7, 'pierce', 1.2, 9, 1.55, 0, 1.55, 4, '1.20× ignoring armor.'],
    ['fencing.beat-and-thrust', 'Beat and Thrust', 98, 8, 'interrupt', 1.1, 10, 1.6, 0, 1.45, 5, '1.10× and interrupt the current windup.'],
    ['fencing.redouble', 'Redouble', 100, 8, 'burst', 1.6, 13, 1.35, 0, 1.9, 6, '1.60× concentrated follow-up.'],
    ['basic.magery', 'Spark', 0, 0, 'damage', 1, 3, 4.5, 0.7, 0.55, 0, 'Hurl a small spark.'],
    ['magery.flame-touch', 'Flame Touch', 45, 1, 'damage', 1.25, 5, 1.35, 0.45, 0.55, 3, '1.25× fire. Risk melee range for an efficient fast spell.'],
    ['magery.frost-dart', 'Frost Dart', 45, 1, 'slow', 0.9, 6, 5, 0.6, 0.55, 3, '0.90× cold. Slow an approaching target.'],
    ['magery.poison', 'Poison', 55, 2, 'poison', 0.3, 7, 4, 0.7, 0.55, 5, '0.30× now, then 1.20× poison over four one-second ticks. Refresh remaining dose without stacking.'],
    ['magery.fireball', 'Fireball', 60, 3, 'burst', 1.75, 10, 4.75, 1.35, 0.55, 6, '1.75× fire to one target. Bright clear projectile.'],
    ['magery.healing', 'Mend', 60, 2, 'heal', 18, 12, 0, 0.8, 0.55, 5, 'Restore health, starting at 18 HP. Shares healing recovery.'],
    ['magery.poison-cloud', 'Poison Cloud', 60, 2, 'zone', 0.9, 12, 4, 1.1, 0.55, 7, '0.90× poison per target over four ticks in a one-tile radius. Cap three. Leaving ends future ticks.'],
    ['magery.gust', 'Gust', 65, 3, 'interrupt', 0.5, 5, 3, 0.45, 0.55, 4, '0.50× neutral. Interrupt one active ordinary cast. No wall damage.'],
    ['magery.ice-lance', 'Ice Lance', 70, 3, 'lane', 1.35, 9, 6, 1.1, 0.55, 5, '1.35× cold. Long line with a fixed aim. No additional slow.'],
    ['magery.lightning-bolt', 'Lightning Bolt', 70, 3, 'lane', 1.15, 8, 4.5, 0.8, 0.55, 4, '1.15× shock. Commit to a narrow straight tile lane. Stop at the first hostile or obstruction.'],
    ['magery.ward', 'Ward', 70, 3, 'ward', 16, 10, 0, 0.45, 0.55, 6, 'Absorb the next hit, starting at 16 damage.'],
    ['magery.entangle', 'Entangle', 75, 4, 'root', 0.45, 9, 4, 0.9, 0.55, 6, '0.45× neutral. Hold an ordinary enemy in place for 1 s. Cannot extend a stun.'],
    ['magery.regeneration', 'Regeneration', 80, 4, 'regen', 20, 13, 0, 1.1, 0.55, 8, 'Restore 4 HP each second for 5 s. Shares healing recovery.'],
    ['magery.scorch', 'Scorch', 80, 4, 'area', 1, 8, 3, 0.7, 0.55, 5, '1× primary fire, 0.55× each of up to two more in a 75° cone.'],
    ['magery.sunlance', 'Sunlance', 80, 4, 'pierce', 1.23, 8, 5.5, 0.9, 0.55, 4, '1.23× light through armor and ward.'],
    ['magery.magic-barrage', 'Magic Barrage', 85, 5, 'barrage', 0.48, 12, 4, 1.15, 0.55, 6, 'Three sequential neutral impacts of 0.48× each, same target.'],
    ['magery.blizzard', 'Blizzard', 90, 5, 'zone', 0.42, 18, 4, 1.75, 0.55, 10, 'Floor mark radius 1.5. Three cold pulses of 0.42× per target over 3 s, maximum three targets. Slow 20%.'],
    ['magery.life-drain', 'Life Drain', 90, 5, 'drain', 1, 14, 3, 1.2, 0.55, 8, '1× neutral. Restore 25% of damage dealt, up to 12 HP. Shares healing recovery.'],
    ['magery.blink', 'Blink', 92, 6, 'blink', 0, 12, 2, 0.45, 0.55, 7, 'Move at most two safe tiles along a visible clear path. No damage, invulnerability or aggro reset.'],
    ['magery.force-wave', 'Force Wave', 92, 6, 'push', 0.9, 9, 3.5, 0.55, 0.55, 5, '0.90× to one target. Push nearby ordinary foes up to 3 tiles and stagger them for 0.75 s.'],
    ['magery.chain-lightning', 'Chain Lightning', 95, 7, 'area', 1.25, 16, 4.5, 1.55, 0.55, 8, 'Shock 1.25× primary, 0.65× then 0.40× to separate nearby visible hostiles within two tiles per jump.'],
    ['magery.mana-siphon', 'Mana Siphon', 95, 7, 'siphon', 0.85, 4, 4.25, 0.8, 0.55, 6, '0.85×. Restore up to 10 mana on a caster hit.'],
    ['magery.unwrite', 'Unwrite', 95, 9, 'disrupt', 1.7, 18, 5.5, 1.5, 0.55, 8, '1.70× and disrupt the next attack.'],
    ['magery.crystal-shard', 'Crystal Shard', 98, 8, 'expose', 1.35, 12, 5.25, 1, 0.55, 6, '1.35× neutral and expose for the next hit.'],
    ['magery.meteor', 'Meteor', 100, 8, 'area', 2.25, 22, 5, 2.2, 0.55, 12, 'One marked tile after 0.6 s. 2.25× fire at center, 0.65× up to two others within 1.5 tiles. Can miss.'],
    ['magery.rewrite', 'Rewrite', 100, 8, 'disrupt', 1.35, 15, 5, 1.35, 0.55, 7, '1.35× and disrupt the next attack.'],
    ['basic.archery', 'Shoot', 0, 0, 'damage', 1.1, 3, 5, 0, 1.6, 0, 'Shoot an arrow.'],
    ['archery.true-shot', 'True Shot', 45, 1, 'precision', 1.1, 7, 6, 0, 1.75, 3, '1.10× with precision.'],
    ['archery.pinning-shot', 'Pinning Shot', 60, 2, 'slow', 1, 8, 5, 0, 1.65, 6, '1× and slow the target.'],
    ['archery.bodkin', 'Bodkin', 70, 3, 'pierce', 1.2, 9, 5, 0, 1.9, 4, '1.20× ignoring armor.'],
    ['archery.volley', 'Volley', 70, 3, 'area', 1, 13, 5, 0, 2, 6, 'Aimed fan, 1× primary and 0.55× each on two clear secondary lanes. No multiple hits on one target.'],
    ['archery.broadhead', 'Broadhead', 80, 4, 'bleed', 1.05, 9, 4.8, 0, 1.7, 5, '1.05× plus a bleeding wound.'],
    ['archery.knee-shot', 'Knee Shot', 90, 5, 'interrupt', 0.9, 10, 5, 0, 1.75, 5, '0.90× and interrupt.'],
    ['archery.split-fletch', 'Split Fletch', 92, 6, 'expose', 1.1, 10, 5, 0, 1.75, 5, '1.10× and expose.'],
    ['archery.full-draw', 'Full Draw', 95, 7, 'burst', 1.65, 13, 5.25, 0, 2.25, 6, '1.65× against one target.'],
    ['archery.gale-shot', 'Gale Shot', 95, 9, 'precision', 1.85, 17, 7, 0, 2.35, 7, '1.85× with long-range precision.'],
    ['archery.far-shot', 'Far Shot', 98, 8, 'precision', 1.25, 12, 7, 0, 2.05, 5, '1.25× with long-range precision.'],
    ['archery.siege-shot', 'Siege Shot', 100, 8, 'pierce', 1.65, 16, 5.5, 0, 2.4, 7, '1.65× through armor.'],
    ['basic.axes', 'Chop', 0, 0, 'damage', 1.13, 3, 1.35, 0, 1.7, 0, 'Chop with a heavy axe.'],
    ['axes.split', 'Split', 45, 1, 'burst', 1.8, 7, 1.35, 0, 2, 5, '1.80× damage. Broad overhead stroke against one enemy.'],
    ['axes.hook', 'Hook', 60, 2, 'pull', 0.95, 8, 1.35, 0, 1.65, 4, 'Deal 0.95× damage and pull an ordinary enemy up to one tile closer.'],
    ['axes.axe-hurl', 'Axe Hurl', 70, 3, 'hurl', 1.5, 16, 5, 0, 2.15, 7, 'Throw for 1.50× and stun for 1.2 s. Rush in and pull the axe free for another 0.75×.'],
    ['axes.breach', 'Breach', 80, 4, 'expose', 1.2, 11, 1.35, 0, 1.9, 6, '1.20× piercing and break guard for the next strike.'],
    ['axes.whirlwind', 'Whirlwind', 80, 4, 'area', 1.25, 16, 1.35, 0, 2.35, 8, 'One fast swing per surrounding target, up to four. 1.25× primary and 0.50× each additional target. No stacking at the center.'],
    ['axes.rift', 'Rift', 90, 5, 'area', 1.4, 13, 2.3, 0, 2.1, 6, 'Strike a two-tile lane. 1.40× first target, 0.60× second. No displacement.'],
    ['axes.hew', 'Hew', 92, 6, 'bleed', 1.3, 12, 1.35, 0, 1.9, 5, '1.30× on impact, then 0.45× from bleeding over 3 s. Replaces an earlier wound.'],
    ['axes.fell', 'Fell', 95, 7, 'interrupt', 1.75, 14, 1.35, 0, 2.15, 7, '1.75× and interrupt. Against control-immune targets keep the damage.'],
    ['axes.overrun', 'Overrun', 98, 8, 'lunge', 1.55, 15, 2.75, 0, 2.1, 7, 'Slide to the last safe melee tile. 1.55× and slow 25% for 2 s.'],
    ['axes.sunder', 'Sunder', 100, 8, 'pierce', 2.15, 18, 1.35, 0, 2.6, 10, '2.15× ignoring armor. Slow, reliable single-target finish.'],
    ['basic.maces', 'Strike', 0, 0, 'damage', 1.13, 3, 1.35, 0, 1.65, 0, 'Strike with a heavy blunt weapon.'],
    ['maces.knock', 'Knock', 45, 1, 'interrupt', 1.65, 7, 1.35, 0, 1.85, 5, '1.65× damage. Interrupt an ordinary windup.'],
    ['maces.ring-out', 'Ring Out', 60, 2, 'push', 1.1, 9, 1.35, 0, 1.8, 4, '1.10×. Push one tile back along a legal line.'],
    ['maces.crack', 'Crack', 70, 3, 'expose', 1.15, 10, 1.35, 0, 1.8, 6, '1.15× through armor. Expose for the next physical hit.'],
    ['maces.earthshock', 'Earthshock', 80, 4, 'area', 1.1, 15, 1.35, 0, 2.15, 8, '1.10× primary, 0.50× each of two adjacent targets. Slow 30% for 2 s. No chain stun.'],
    ['maces.set-guard', 'Set Guard', 80, 4, 'defend', 14, 9, 0, 0, 1.2, 5, 'Brace for 2 s to soften the next physical blow.'],
    ['maces.low-blow', 'Low Blow', 90, 5, 'slow', 1.05, 10, 1.35, 0, 1.65, 5, '1.05× and slow 40% for 3 s.'],
    ['maces.battering-ram', 'Battering Ram', 92, 6, 'lunge', 1.35, 12, 2.2, 0, 2, 6, 'Rush along a clear lane. 1.35× and interrupt one active cast.'],
    ['maces.crush', 'Crush', 95, 7, 'pierce', 1.65, 13, 1.35, 0, 2.1, 7, '1.65× through armor. Single target.'],
    ['maces.aftershock', 'Aftershock', 98, 8, 'aftershock', 1.2, 15, 1.35, 0, 2.2, 8, '1.20× on impact, then 0.65× at the marked tile after 0.8 s if the target stays. One check.'],
    ['maces.judgment', 'Judgment', 100, 8, 'burst', 1.8, 17, 1.35, 0, 2.45, 9, '1.80× or 2.40× against an already exposed target. Consume exposure instead of multiplying twice.'],
    ['backstab', 'Backstab', 10, 10, 'backstab', 1, 8, 1.35, 0, 2.4, 6, 'Walk behind an enemy while hidden for two thrusts. The first ambush hits harder against ordinary enemies.'],
    ['theft.quiet-step', 'Quiet Step', 25, 2, 'quiet-step', 0, 4, 0, 0, 0.2, 3, 'Add two quiet steps once per successful Hide.'],
    ['theft.pocket-sand', 'Pocket Sand', 45, 2, 'pocket-sand', 0, 9, 1.35, 0, 0.7, 5, 'Interrupt a melee windup for 1.1 s.'],
    ['theft.cut-and-run', 'Cut and Run', 70, 3, 'cut-and-run', 1, 13, 1.35, 0, 1.1, 6, 'One normal thrust, then retreat up to two legal tiles.'],
    ['theft.false-footfall', 'False Footfall', 75, 5, 'false-footfall', 0, 6, 4, 0, 0.3, 3, 'Turn one idle enemy for up to 4.5 s. No lure through walls.'],
    ['theft.hooked-blade', 'Hooked Blade', 95, 7, 'slow', 0.7, 14, 1.35, 0, 1.2, 6, 'Two thrusts at 0.70× each. Slow on hit for 3 s.']
  ];
  // A full monastery lesson always teaches these, even if a carrier never drops its scroll.
  const finds = {
    'swords.cleave':['Drowned Bailiff','Wreck Diver'],
    'fencing.impale':['Charter Enforcer','Wreck Diver'],
    'archery.volley':['Goblin Slinger','Cloaked Archivist'],
    'magery.poison-cloud':['Slag Binder','Cloaked Archivist'],
    'magery.blizzard':['Cloaked Archivist','Iron Librarian'],
    'axes.whirlwind':['Iron Librarian','Brass Bailiff'],
    'maces.earthshock':['Slag Binder','Brass Bailiff'],
    'theft.false-footfall':['Wreck Diver','Slag Binder','Goblin Slinger','Cloaked Archivist'],
    'theft.hooked-blade':['Drowned Bailiff','Charter Enforcer','Brass Bailiff','Iron Librarian']
  };
  const discoverableNames = {
    'wreck-diver':'Wreck Diver',d52:'Slag Binder',l18:'Goblin Slinger',l30:'Cloaked Archivist',
    'drowned-bailiff':'Drowned Bailiff','charter-enforcer':'Charter Enforcer','brass-bailiff':'Brass Bailiff',
    'iron-librarian':'Iron Librarian'
  };
  const forms = {
    cleave:['arc',1.35], volley:['fan',5], scorch:['cone',3], whirlwind:['ring',1.35], rift:['lane',2.3],
    'force-wave':['ring',3.5], earthshock:['ring',1.35], 'chain-lightning':['chain',2], 'poison-cloud':['field',1], blizzard:['field',1.5],
    meteor:['field',1.5], aftershock:['field',.5], 'ice-lance':['lane',6], 'lightning-bolt':['lane',4.5]
  };
  const elements = { fireball:'fire', 'flame-touch':'fire', scorch:'fire', meteor:'fire', 'ice-lance':'cold',
    'frost-dart':'cold', blizzard:'cold', 'lightning-bolt':'shock', 'chain-lightning':'shock', sunlance:'light',
    poison:'poison', 'poison-cloud':'poison' };
  const thief = { backstab:'stealth', 'quiet-step':'stealth', 'false-footfall':'hiding', 'pocket-sand':'hiding',
    'cut-and-run':'fencing', 'hooked-blade':'fencing' };
  function definition(row) {
    const [id,name,requirement,school,effect,power,cost,range,cast,recovery,shared,description]=row;
    const [group,key='backstab']=id.split('.');
    const discipline=group==='basic'?key:group==='backstab'?'theft':group;
    const skill=discipline==='theft'?thief[key]:discipline;
    const equipment=discipline!=='theft'?discipline:['quiet-step','false-footfall'].includes(key)?null:'fencing';
    const rare=school===9, magic=discipline==='magery', [shape,radius]=forms[key]||['single',0];
    const source=!school?null:rare?{type:'drop'}:school===10?{type:'shadows'}:{type:'dojo',dojo:school};
    if(finds[id]) source.discovery=Object.freeze(finds[id]);
    return Object.freeze({id,name,discipline,skill,source:source&&Object.freeze(source),rare,requirement,effect,
      also:key==='cut-and-run'?65:key==='hooked-blade'?75:0,
      power,sqlOffset:rare?2:school?1:0,mana:magic?cost:0,stamina:magic?0:cost,range,cast,recovery,shared,
      target:range===0||effect==='blink'?'self':'enemy',equipment,description,shape,radius,
      element:elements[key]||(magic?'neutral':discipline==='maces'?'blunt':'physical'),
      healing:['heal','regen','drain'].includes(effect)});
  }
  const records=new Map(lessons.map(definition).map(d=>[d.id,d]));
  const catalog=Object.freeze([...records.values()].filter(d=>d.source && d.id!=='backstab'));
  // A move belongs to its discipline’s tome even when it tests another skill.
  const tomeId=move=>move.discipline || move.skill;
  const tomeIds=Object.freeze([...new Set(catalog.map(tomeId))]);
  const tomeMoves=id=>catalog.filter(move=>tomeId(move)===id);
  function ownsTome(actor,id) {
    const grants=actor.tomeSkills;
    // Earlier previews issued separate Stealth and Hiding books.
    return tomeIds.includes(id) && (grants?.[id]===true ||
      id==='theft' && (grants?.stealth===true || grants?.hiding===true));
  }
  const tomePrice=500, tomeRequirement=45;
  function tomeRank(actor,id) {
    const rank=skill=>Number.isFinite(actor.sk?.[skill])?actor.sk[skill]:0;
    return id==='theft'?Math.max(...['stealth','hiding','snooping','stealing'].map(rank)):rank(id);
  }
  function tomeEligibility(actor,id) {
    if(!tomeIds.includes(id))return 'Unknown skill.';
    if(ownsTome(actor,id))return 'In your Bag';
    if(tomeRank(actor,id)>=tomeRequirement)return '';
    return 'Requires rank '+tomeRequirement+(id==='theft'?' in Stealth, Hiding, Snooping or Stealing':'');
  }
  const get=id=>records.get(id)||null;
  const basic=discipline=>get('basic.'+discipline);
  function discovery(s,ent,roll) {
    if(!ent || ent.kind!=='mon' || ent.boss || ent.human || ent.npcHunter || ent.trial ||
       !Number.isFinite(roll) || roll<0 || roll>=.05) return null;
    const name=discoverableNames[ent.species||ent.inst?.lk||ent.inst?.art||ent.inst?.tpl]||ent.name;
    const pool=catalog.filter(d=>d.source.discovery?.includes(name) && !s.techniques?.learned?.[d.id]);
    return pool[Math.floor(roll/.05*pool.length)]?.id||null;
  }
  // These are the exact pre-split page rewards. Never reinterpret old pages through new training ranks.
  const oldPages={
    swords:'cross-cut guard-break hamstring pommel-strike iron-guard long-cut armor-shear rending-cut final-stroke',
    fencing:'stop-thrust drawn-point bind riposte passata disengage needle-point beat-and-thrust redouble',
    archery:'true-shot pinning-shot bodkin broadhead knee-shot split-fletch full-draw far-shot siege-shot',
    magery:'frost-dart healing ward sunlance fireball force-wave mana-siphon crystal-shard rewrite'
  };
  const spellPower=magery=>1.34+.002*magery;
  function power(def,hp,max,exposed=false) {
    if(def.id==='swords.final-stroke' && hp*4<max)return 2.8;
    if(def.id==='maces.judgment' && exposed)return 2.4;
    return def.power*(exposed?1.2:1);
  }
  function legacyIds(pageId) {
    const match=typeof pageId==='string' && /^([as])([1-8])r?$/.exec(pageId);
    if(!match) return [];
    const groups=match[1]==='s'?['magery']:['swords','fencing','archery'];
    return groups.flatMap(group=>oldPages[group].split(' ').filter((_,i)=>Math.min(i+1,8)===+match[2])
      .map(key=>group+'.'+key));
  }

  function scrollTomes(page) {
    if (!page) return [];
    if (page.book==='shadow') return ['theft'];
    const ids=page.technique ? [page.technique] : legacyIds(page.id);
    return [...new Set(ids.map(get).filter(Boolean).map(tomeId))];
  }

  const isBook = item => item?.slot==='shield' && (item.off===24 || item.off==null && /\bSpellbook\b/i.test(item.name));
  function family(item) {
    if(!item || item.fishingTool || (item.slot && item.slot!=='weapon')) return null;
    if(item.w==='swords'){
      if([3,4].includes(item.v) || item.v==null && /\bAxe\b/i.test(item.name)) return 'axes';
      if([5,6].includes(item.v) || item.v==null && /\b(Mace|Hammer)\b/i.test(item.name)) return 'maces';
    }
    return Object.hasOwn(weapons,item.w)?item.w:null;
  }
  const worn=(s,slot)=>s.eq?.[slot] && s.inv?.find(item=>item.id===s.eq[slot] && item.slot===slot);
  function hand(s,item=worn(s,'weapon')) {
    if(!item && !s.eq?.weapon && isBook(worn(s,'shield'))) return 'magery';
    const familyId=family(item);
    return s.weaponSplit?.points>0 && s.weaponSplit[familyId]===true ? 'swords' : familyId;
  }
  function load(item) {
    if(!item || item.off===23 || isBook(item)) return 0;
    const name=item.name||'';
    if(/robe|tunic|hood|wizard|circlet|glass orb/i.test(name)) return 0;
    if(/plate|knight|helm|gauntlet|sabatons/i.test(name)) return 1;
    if(/wooden|studded/i.test(name)) return .30;
    if(/chain|mail|coif/i.test(name)) return .62;
    if(/leather|gloves|boots/i.test(name)) return .12;
    if(/shield/i.test(name)) return 1;
    const family=typeof EquipmentRules!=='undefined' && EquipmentRules.materialOf(item)?.family;
    return family==='metal'?1:family==='hide'?.12:family==='wood'?.30:0;
  }
  function burden(s) {
    return Math.min(1,.6*load(worn(s,'armor'))+.1*['head','hands','feet','shield'].reduce((n,key)=>n+load(worn(s,key)),0));
  }
  const windup=(s,def)=>def.cast*(1+.5*Math.max(0,(burden(s)-.12)/.88));

  function normalize(s) {
    const old = s.techniques;
    const learned = {};
    for (const def of catalog) if (old?.learned?.[def.id]) learned[def.id] = true;
    for (const pageId of old?.legacyMigrated ? [] : Object.keys(s.pages || {})) {
      if (s.pages[pageId]) for (const id of legacyIds(pageId)) learned[id] = true;
    }
    const previousSlots = Array.isArray(old?.equipped) ? old.equipped : [];
    const equipped = Array.from({ length: 4 }, (_, slot) => {
      const id = previousSlots[slot];
      return typeof id === 'string' && Object.hasOwn(learned, id) && previousSlots.indexOf(id) === slot ? id : null;
    });
    const dojo = {};
    for (let n = 1; n <= 8; n++) if (old?.dojo?.[n]) {
      dojo[n] = true;
      for(const d of catalog) if(d.source.dojo===n) learned[d.id]=true;
    }
    return s.techniques = { v: 1, legacyMigrated: true, learned, equipped, dojo, supply: old?.supply === 'draught' ? 'draught' : 'bandage' };
  }

  function state(s) {
    return s.techniques?.v === 1 ? s.techniques : normalize(s);
  }

  function learn(s, id) {
    if (!get(id)?.source || id==='backstab') return false;
    const { learned } = state(s);
    if (learned[id]) return false;
    learned[id] = true;
    return true;
  }

  function teach(s, dojo) {
    if (!Number.isInteger(dojo) || dojo < 1 || dojo > 8) return [];
    state(s).dojo[dojo] = true;
    return catalog.filter(def => def.source.dojo === dojo && learn(s, def.id)).map(def => def.id);
  }

  function highestDojoWin(s) {
    const dojo = s.techniques?.dojo;
    for (let circle = 8; circle >= 1; circle--) if (dojo?.[circle]) return circle;
    return 0;
  }

  function skillProgress(s, def) {
    const current = Number(s.sk?.[def.skill]) || 0;
    const second=Number(s.sk?.stealth)||0;
    return { current, required: def.requirement, met: current >= def.requirement && second>=def.also };
  }

  const ready = Object.freeze({ ok: true, reason: '' });
  const denied = reason => ({ ok: false, reason });
  const slotValid = slot => Number.isInteger(slot) && slot >= 0 && slot < 4;
  const hideSlot = s => slotValid(s.hideSlot) && !state(s).equipped[s.hideSlot] ? s.hideSlot : null;

  function eligibility(s, id, context = {}) {
    const def = get(id);
    if (!def) return denied('Unknown technique.');
    if (id==='backstab' ? !Object.keys(s.pages||{}).some(k=>/^h[1-8]r?$/.test(k)&&s.pages[k]) :
      def.source && !state(s).learned[id]) return denied('Learn this technique first.');
    const progress=skillProgress(s,def);
    if (!progress.met) return denied(progress.current<progress.required?
      'Requires '+def.requirement+' '+labels[def.skill]+'.':'Requires '+def.also+' Stealth.');
    if (def.equipment && (Object.hasOwn(context,'weapon')?context.weapon:hand(s)) !== def.equipment)
      return denied('Equip '+weapons[def.equipment]+'.');
    if (context.use) {
      const mana = Number.isFinite(context.manaCost) ? Math.max(0, context.manaCost) : def.mana;
      if (mana > (s.mana || 0)) return denied(`Requires ${mana} mana.`);
      if (def.stamina > (s.stamina || 0)) return denied(`Requires ${def.stamina} stamina.`);
    }
    return ready;
  }

  function equip(s, id, slot, context = {}) {
    if (context.combat) return denied('Find safety to change your action slots.');
    if (!slotValid(slot)) return denied('Choose one of the four slots.');
    const { equipped } = state(s);
    if (id === 'hide') {
      equipped[slot] = null;
      s.hideSlot = slot;
      return ready;
    }
    if (id === null) {
      equipped[slot] = null;
      if (s.hideSlot === slot) delete s.hideSlot;
      return ready;
    }
    if (!get(id)?.source) return denied('Choose a learned technique.');
    const result = eligibility(s, id, context);
    if (!result.ok) return result;
    if (equipped.some((other, i) => i !== slot && other === id))
      return denied('This technique is already equipped.');
    equipped[slot] = id;
    if (s.hideSlot === slot) delete s.hideSlot;
    return ready;
  }

  return { catalog, tomeId, tomeIds, tomeMoves, scrollTomes, ownsTome, tomePrice, tomeRequirement, tomeRank, tomeEligibility, get, normalize, learn, teach, highestDojoWin, skillProgress, eligibility, equip, hideSlot, basic, legacyIds, power, spellPower, labels, weapons, family, hand, isBook, burden, windup, discovery };
})();
if (typeof module !== 'undefined') module.exports = Techniques;
