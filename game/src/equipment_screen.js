/* Item details, build comparisons, and workbench enchantment actions. */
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
  const effectName = (id, level) => `${G.ENCHANTMENTS[id].name} ${G.LEVELS[level]}`;

  function create(host) {
    const esc = value => host.escape(String(value ?? ''));
    let quoteSerial = 0;
    let session = null;
    const statText = stats => Object.entries(stats).map(([key, amount]) => esc(stat(key, amount))).join(' · ') || '0';
    const bonus = key => host.bonus(key) || 0;
    const skillName = id => host.skillName ? host.skillName(id) : host.defs[id].n;
    const accuracy = (skill, difficulty) => host.accuracy ? host.accuracy(skill, difficulty) :
      Math.round(Math.max(35, Math.min(95, 50 + 2 * (skill - difficulty))));
    const equipSymbol = '<span class="equipment-symbol" aria-hidden="true">◇</span>';
    function comparisonTable(rows) {
      const signed=(amount,format)=>{
        const value=format(Math.abs(amount));
        return value===format(0)?value:(amount>0?'+':'−')+value;
      };
      return '<table class="gear-comparison"><thead><tr><th scope="col">Measure</th><th scope="col">Current</th>'+
        '<th scope="col">Proposed</th><th scope="col">Change</th></tr></thead><tbody>'+
        rows.map(([label,before,after,format])=>`<tr><th scope="row">${esc(label)}</th><td>${format(before)}</td>
          <td>${format(after)}</td><td>${signed(Math.round((after-before)*1000)/1000,format)}</td></tr>`).join('')+
        '</tbody></table>';
    }
    const percent=n=>n+'%';
    const number=n=>n.toFixed(1);

    function summary(item, {weight=host.weight}={}) {
      const required = host.requirement(item);
      const equipped = host.state().eq[item.slot] === item.id;
      const identity = [
        [item.rarity, item.slot].filter(Boolean).join(' '),
        item.w && skillName(item.w),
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
      if (!material) return '';
      const { base, material: contribution, workmanship, magic, legacy } = G.breakdown(item);
      const enchantment = item.equipment?.enchantment;
      const effect = enchantment && Object.hasOwn(G.ENCHANTMENTS, enchantment.id) ? effectName(enchantment.id, enchantment.level) : '';
      const additions = [
        ['Material', contribution], ['Craftsmanship', workmanship],
        [effect || 'Enchantment', magic], ['Legacy', legacy],
      ].filter(([, values]) => Object.values(values).some(Boolean));
      if (!additions.length) return '';
      const rows = [['Base', base], ...additions];
      return `<details class="sec" data-equipment-breakdown><summary>Bonus breakdown</summary><div class="kv">${rows.map(([label, values]) =>
        `<span>${esc(label)}</span><span>${statText(values)}</span>`).join('')}</div></details>`;
    }

    function armorComparison(item) {
      if (item.slot === 'weapon' || (!G.materialOf(item) && !item.stats?.def && !item.stats?.warding)) return '';
      const worn = host.item(host.state().eq[item.slot]);
      const def = bonus('def'), warding = bonus('warding');
      const nextDef = def - (worn?.stats?.def || 0) + (item.stats?.def || 0);
      const nextWarding = warding - (worn?.stats?.warding || 0) + (item.stats?.warding || 0);
      return `<section class="sec" data-equipment-mitigation><h3>Equipment mitigation</h3>${comparisonTable([
        ['Physical damage',G.mitigation(def),G.mitigation(nextDef),percent],
        ['Magical damage',G.mitigation(def,warding,true),G.mitigation(nextDef,nextWarding,true),percent]
      ])}<p class="cap2">Equipment can reduce incoming damage by up to ${G.MAX_ARMOR}%.</p></section>`;
    }

    function weaponComparison(item) {
      if (item.slot !== 'weapon' || !Object.hasOwn(host.defs, item.w)) return '';
      const book = item.w === 'magery' ? 'spell' : 'arms';
      const page = {name:item.w==='magery'?'Basic Spark':'Basic attack'};
      const worn = host.item(host.state().eq.weapon);
      const arms = ['swords', 'fencing', 'archery'];
      const unarmed = arms.reduce((a, b) => host.skill(b) > host.skill(a) ? b : a);
      const currentSkill = book === 'spell' ? 'magery' : arms.includes(worn?.w) ? worn.w : unarmed;
      const circle = host.circle();
      const difficulty = host.difficulty();
      const factor = book === 'spell' ? host.spellFactor() : host.physicalFactor();
      const getAttack = (weapon, skillId) => {
        const skill = host.skill(skillId);
        const definition = host.defs[skillId];
        const damageBonus = bonus('xp') - (worn?.stats?.xp || 0) + (weapon?.stats?.xp || 0);
        const result=G.attack({ weapon, skillId, skill, damageBonus, accuracy: accuracy(skill, difficulty),
          range: definition.dmg, swings: definition.swings,
          pageCircle: 1, targetCircle: 1, queryPower: 1, attributeFactor: factor });
        result.seconds=LiveCombat.recovery(Techniques.basic(skillId).recovery,skillId,host.state().attr.dex).total;
        result.dps=result.expectedDamage/result.seconds;return result;
      };
      const before = getAttack(worn, currentSkill), next = getAttack(item, item.w);
      const delta = next.dps - before.dps;
      const amount = Math.abs(delta);
      const change = amount < .00001 ? 'Same damage per second · 0.0 DPS change' : before.dps === 0 ?
        `▲ +${number(amount)} DPS from zero` :
        `${delta > 0 ? '▲' : '▼'} ${number(amount / before.dps * 100)}% ${delta > 0 ? 'more' : 'less'} damage per second · ${delta > 0 ? '+' : '−'}${number(amount)} DPS`;
      return `<section class="sec" data-equipment-comparison><h3>Combat comparison</h3>` +
        `<p class="cap2">${esc(page.name)} · Circle ${circle} foe · ${esc(skillName(currentSkill))} → ${esc(skillName(item.w))}</p>` +
        `<p data-equipment-strength><b>${change}</b></p>` +
        comparisonTable([
          ['Expected damage per query',before.expectedDamage,next.expectedDamage,number],
          ['Combat DPS',before.dps,next.dps,number],['Chance per strike',before.accuracy,next.accuracy,n=>number(n)+'%'],
          ['Strikes per query',before.swings,next.swings,String]
        ])+'</section>';
    }

    function details(item, {owned = true} = {}) {
      const service = host.service();
      const enchant = owned && service?.valid && G.availableEnchantments(item).length ? `<div class="row end"><button class="btn sm quiet" data-a="enchitem" data-id="${esc(item.id)}">Enchant this item</button></div>` : '';
      const embers = item.stats?.embers;
      const fireBonus = item.slot === 'weapon' && embers ?
        `<p class="cap2">+${embers * G.creatureProfile('Frost Harpy').fireFactor}% fire damage to frost creatures and +${embers * G.creatureProfile('Ember Moth').fireFactor}% to fire creatures.</p>` : '';
      return fireBonus + weaponComparison(item) + armorComparison(item) + gearBreakdown(item) + enchant;
    }

    const reason = (quote) => ({
      circle: `Requires a workbench in Circle ${quote.requiredCircle} or higher.`,
      gold: 'You need more gold.', components: 'You need more components.',
      'max-level': 'This enchantment is already level V.',
      'stale-quote': 'Choose the enchantment again. Your equipment has changed.',
    }[quote.reason] || 'This item cannot take that enchantment.');
    const materials = (quote,owner) => Object.entries(quote.components).map(([key,cost])=>{
      const have=owner.mats?.[key]||0, name=key==='sigil'?(cost===1?'sigil':'sigils'):host.materialName(key);
      return `<span class="component ${have>=cost?'available':'short'}">${cost} ${esc(name)} <small>(${have} held)</small></span>`;
    }).join('');
    const purse = state => ({ circle: host.circle(), gold: state.gold, mats: state.mats });

    function openEnchant(id) {
      session = null;
      const owner = host.state(), service = host.service();
      if (!owner || !service?.valid || !service.entity) { host.toast('Walk up to a workbench to enchant gear.'); return false; }
      const item = id && host.item(id);
      if (id && (!item || !G.availableEnchantments(item).length)) { host.toast('Choose a weapon or a piece of armour from your bag.'); return false; }
      if (!item) {
        const choices = owner.inv.filter(piece => G.availableEnchantments(piece).length);
        host.sheet(InventoryPresentation.compactList(choices.map(piece=>({name:piece.name,
          iconHTML:host.itemIcon?host.itemIcon(piece):host.icon(piece.ic),detailsHTML:summary(piece),
          command:{action:'enchitem',data:{id:piece.id}},actionLabel:'Enchant'})),
          {label:'Enchantable items',emptyText:'No weapons or armour to enchant.'}),{layout:'activity',title:'Enchant equipment'});
        return true;
      }
      const serial = ++quoteSerial;
      const quotes = new Map(G.availableEnchantments(item).map(effect => [effect, G.enchantQuote(item, effect, purse(owner))]));
      session = { serial, owner, entity: service.entity, item, quotes };
      const rows = [...quotes].map(([effect, quote]) => {
        const definition = G.ENCHANTMENTS[effect];
        const row = '<li class="good" style="grid-template-columns:minmax(0,1fr) auto;align-items:start">';
        if (!quote.level) return `${row}<div><b>${definition.name}</b><small>${reason(quote)}</small></div></li>`;
        const old = quote.previous;
        const value = definition.values[quote.level - 1];
        const replaces = quote.replacing ? ` Replaces ${effectName(old.id, old.level)}.` : '';
        const increase = old && !quote.replacing ? `${esc(stat(definition.stat, definition.values[old.level - 1]))} → ` : '';
        const name = effectName(effect, quote.level);
        return `${row}<div><b>${name}</b><small>${increase}${esc(stat(definition.stat,value))}.${replaces}</small>` +
          `<div class="enchant-requirements"><span class="component ${owner.gold>=quote.gold?'available':'short'}">${quote.gold} gold</span>${materials(quote,owner)}</div>`+
          `<details><summary>Effect</summary><p>${definition.detail}</p></details>${quote.ok?'':`<small>${reason(quote)}</small>`}</div>` +
          `<button class="btn sm" style="min-height:44px" data-a="enchantapply" data-id="${esc(item.id)}" data-effect="${effect}" data-level="${quote.level}" data-quote="${serial}" aria-label="${quote.replacing ? 'Replace with' : 'Apply'} ${name}"${quote.ok ? '' : ' disabled'}>${quote.replacing ? 'Replace' : 'Apply'}</button></li>`;
      });
      host.sheet(`<p class="cap2">You have ${owner.gold} gold.</p><ul class="goods">${rows.join('')}</ul>
        <button class="btn quiet" data-a="enchantmenu">Back to equipment</button>`,
        {layout:'activity',title:item.name});
      return true;
    }

    function enchant({ id, effect, level, quote: serial }) {
      const active = session, owner = host.state(), service = host.service();
      const item = host.item(id);
      const quote = active?.quotes.get(effect);
      if (!active || !service?.valid || service.entity !== active.entity || owner !== active.owner || !item || item !== active.item ||
          Number(serial) !== active.serial || !quote?.ok || Number(level) !== quote.level) {
        host.toast('Choose the enchantment again at the workbench.');
        return false;
      }
      const index = owner.inv.indexOf(item);
      if (index < 0) return false;
      const result = G.applyEnchantment(item, effect, { ...purse(owner), level: quote.level, expectedEnchantment: quote.previous });
      if (!result.ok) { host.toast(reason(result.quote)); openEnchant(id); return false; }
      session = null;
      owner.inv[index] = result.item;
      owner.gold = result.gold;
      owner.mats = result.mats;
      host.sync?.();
      host.save();
      host.render();
      host.toast(`${effectName(effect, result.quote.level)} is ready.`);
      openEnchant(id);
      return true;
    }

    return Object.freeze({ summary, details, openEnchant, enchant, equipSymbol });
  }

  return Object.freeze({ create });
})();
