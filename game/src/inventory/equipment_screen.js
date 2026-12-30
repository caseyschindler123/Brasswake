/* Item descriptions and build comparisons for equipment offers. */
const EquipmentScreen = (() => {
  const G = EquipmentRules;
  const labels = Object.freeze({
    dmg: ['weapon damage', '%'], def: ['defence', '%'], xp: ['damage', '%'], gold: ['gold', '%'],
    learn: ['skill gain', '%'], luck: ['luck', '%'], deft: ['deftness', '%'], embers: ['fire damage', '%'],
    slaying: ['damage to undead', '%'], precision: ['points to hit', ''], focus: ['mana saved', ''],
    warding: ['magical defence', '%'], vitality: ['maximum health', ''], quieting: ['points to hide', ''],
    endurance: ['maximum stamina', ''],
  });
  const stat = (key, amount) => {
    const [label, unit] = Object.hasOwn(labels, key) ? labels[key] : [key, ''];
    return `${amount < 0 ? '−' : '+'}${Math.abs(amount)}${unit} ${label}`;
  };
  const equipSymbol = '<span class="equipment-symbol" aria-hidden="true">◇</span>';
  const effectName = (id, level) => `${G.ENCHANTMENTS[id].name} ${G.LEVELS[level]}`;

  function create(host) {
    const esc = value => host.escape(String(value ?? ''));
    const bonus = key => host.bonus(key) || 0;
    const skillName = id => host.skillName ? host.skillName(id) : host.defs[id].n;
    const family = item => item && (Techniques.family?.(item) || item.w);
    const accuracy = (skill, difficulty) => host.accuracy ? host.accuracy(skill, difficulty) :
      Math.round(Math.max(35, Math.min(95, 50 + 2 * (skill - difficulty))));
    function comparisonRows(rows) {
      return rows.map(([label, before, after, format]) => {
        const delta = Math.round((after - before) * 1000) / 1000;
        const amount = format(Math.abs(delta));
        const change = amount === format(0) ? amount : (delta > 0 ? '+' : '−') + amount;
        return { label, current: format(before), proposed: format(after), change };
      });
    }
    function comparisonTable(rows) {
      return '<table class="gear-comparison"><thead><tr><th scope="col">Measure</th><th scope="col">Current</th>'+
        '<th scope="col">Proposed</th><th scope="col">Change</th></tr></thead><tbody>'+
        rows.map(({ label, current, proposed, change }) => `<tr><th scope="row">${esc(label)}</th><td>${current}</td>
          <td>${proposed}</td><td>${change}</td></tr>`).join('')+
        '</tbody></table>';
    }
    const percent=n=>n+'%';
    const number=n=>n.toFixed(1);

    function summary(item, {weight=host.weight}={}) {
      const required = host.requirement(item);
      const equipped = host.state().eq[item.slot] === item.id;
      const identity = [
        [item.rarity, item.slot].filter(Boolean).join(' '),
        item.w && skillName(family(item)),
        required > 1 && `Equip at level ${required}`,
        item.unique && 'Named rare',
        item.unique || item.bless ? 'Blessed' : item.ins && 'Insured',
      ].filter(Boolean);
      const material = G.materialOf(item);
      const quality = G.QUALITY[item.equipment?.quality] || G.QUALITY.standard;
      const finish = material ? `<small>Material: ${esc(material.name)} · Craftsmanship: ${esc(quality.name)}</small>` : '';
      const stats = Object.entries(item.stats || {}).map(([key, amount]) => stat(key, amount));
      return `<small class="gear-facts">${identity.map(esc).join(' · ')}${equipped?' · '+equipSymbol+' Equipped':''}</small>` +
        (stats.length ? `<span class="stats gear-stats">${stats.map(value => `<span>${esc(value)}</span>`).join('')}</span>` : '') +
        weight(item) + finish;
    }

    function gearBreakdown(item) {
      const material = G.materialOf(item);
      if (!material) return [];
      const { base, material: contribution, workmanship, magic, legacy } = G.breakdown(item);
      const enchantment = item.equipment?.enchantment;
      const effect = enchantment && Object.hasOwn(G.ENCHANTMENTS, enchantment.id) ? effectName(enchantment.id, enchantment.level) : '';
      const additions = [
        ['Material', contribution], ['Craftsmanship', workmanship],
        [effect || 'Enchantment', magic], ['Legacy', legacy],
      ].filter(([, values]) => Object.values(values).some(Boolean));
      return additions.length ? [['Base', base], ...additions]
        .map(([label, values]) => ({ label, value: Object.entries(values).map(([key, amount]) => stat(key, amount)).join(' · ') || '0' })) : [];
    }

    function armorComparison(item) {
      if (item.slot === 'weapon' || (!G.materialOf(item) && !item.stats?.def && !item.stats?.warding)) return;
      const worn = host.item(host.state().eq[item.slot]);
      const def = bonus('def'), warding = bonus('warding');
      const nextDef = def - (Techniques.isBook(worn)?0:worn?.stats?.def||0) + (Techniques.isBook(item)?0:item.stats?.def||0);
      const nextWarding = warding - (worn?.stats?.warding || 0) + (item.stats?.warding || 0);
      return { key: 'mitigation', title: 'Equipment mitigation',
        note: 'Equipment can reduce incoming damage by up to ' + G.MAX_ARMOR + '%.',
        rows: comparisonRows([
          ['Physical damage', G.mitigation(def), G.mitigation(nextDef), percent],
          ['Magical damage', G.mitigation(def, warding, true), G.mitigation(nextDef, nextWarding, true), percent]
        ]) };
    }

    function weaponComparison(item) {
      if (item.slot !== 'weapon' || !Object.hasOwn(host.defs, item.w)) return;
      const worn = host.item(host.state().eq.weapon);
      const currentSkill=host.hand?.(worn)||Techniques.family(worn);
      const proposed=host.hand?.(item)||Techniques.family(item);
      if(!proposed)return;
      const circle = host.circle();
      const difficulty = host.difficulty();
      const getAttack = (weapon, skillId) => {
        if(!skillId)return {expectedDamage:0,accuracy:0,swings:0,dps:0};
        const skill = host.skill(skillId);
        const definition=host.defs[skillId]||host.defs.swords;
        const basic=Techniques.basic(skillId);
        const factor=skillId==='magery'?host.spellFactor()*Techniques.spellPower(skill):host.physicalFactor();
        const damageBonus = bonus('xp') - (worn?.stats?.xp || 0) + (weapon?.stats?.xp || 0);
        const result=G.attack({ weapon, skillId:weapon?.w||skillId, skill, damageBonus, accuracy: accuracy(skill, difficulty),
          range: definition.dmg, swings: definition.swings,
          pageCircle: 1, targetCircle: 1, queryPower: 1, attributeFactor: factor,physicalFactor:basic.power });
        result.seconds=LiveCombat.recovery(basic.recovery,skillId,host.state().attr.dex).total+Techniques.windup(host.state(),basic);
        result.dps=result.expectedDamage/result.seconds;return result;
      };
      const before = getAttack(worn, currentSkill), next = getAttack(item, proposed);
      const delta = next.dps - before.dps;
      const amount = Math.abs(delta);
      const change = amount < .00001 ? 'Same damage per second · 0.0 DPS change' : before.dps === 0 ?
        `▲ +${number(amount)} DPS from zero` :
        `${delta > 0 ? '▲' : '▼'} ${number(amount / before.dps * 100)}% ${delta > 0 ? 'more' : 'less'} damage per second · ${delta > 0 ? '+' : '−'}${number(amount)} DPS`;
      return { key: 'comparison', title: 'Combat comparison', strength: change,
        context: Techniques.basic(proposed).name + ' · Circle ' + circle + ' foe · ' + (currentSkill?skillName(currentSkill):'Unarmed') + ' → ' + skillName(proposed),
        rows: comparisonRows([
          ['Expected damage per query',before.expectedDamage,next.expectedDamage,number],
          ['Combat DPS',before.dps,next.dps,number],['Chance per strike',before.accuracy,next.accuracy,n=>number(n)+'%'],
          ['Strikes per query',before.swings,next.swings,String]
        ]) };
    }

    function inspect(item) {
      const comparison = weaponComparison(item) || armorComparison(item);
      const breakdown = gearBreakdown(item);
      if (comparison || breakdown.length) return { comparison, breakdown };
    }

    function details(item) {
      const embers = item.stats?.embers;
      const fireBonus = item.slot === 'weapon' && embers ?
        `<p class="cap2">+${embers * G.creatureProfile('Frost Harpy').fireFactor}% fire damage to frost creatures and +${embers * G.creatureProfile('Ember Moth').fireFactor}% to fire creatures.</p>` : '';
      const model = inspect(item);
      if (!model) return fireBonus;
      const { comparison, breakdown } = model;
      const comparisonHTML = comparison ? `<section class="sec" data-equipment-${comparison.key}><h3>${comparison.title}</h3>` +
        (comparison.context ? `<p class="cap2">${esc(comparison.context)}</p><p data-equipment-strength><b>${esc(comparison.strength)}</b></p>` : '') +
        comparisonTable(comparison.rows) + (comparison.note ? `<p class="cap2">${esc(comparison.note)}</p>` : '') + '</section>' : '';
      const breakdownHTML = breakdown.length ? '<details class="sec" data-equipment-breakdown><summary>Bonus breakdown</summary><div class="kv">' +
        breakdown.map(({ label, value }) => `<span>${esc(label)}</span><span>${esc(value)}</span>`).join('') + '</div></details>' : '';
      return fireBonus + comparisonHTML + breakdownHTML;
    }

    return Object.freeze({ summary, details, inspect });
  }

  return Object.freeze({ create });
})();
