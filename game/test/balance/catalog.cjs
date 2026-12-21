'use strict';

// Study fixtures use the same identities, progression checks and item factory as play.
const Content = require('../../src/quests');
const Dungeons = require('../../src/dungeons');
const WildernessCamps = require('../../src/wilderness_camps');
const Progression = require('../../src/progression');
const Equipment = require('../../src/equipment_rules');
const Techniques = require('../../src/techniques');

const gearKits = ['bare', 'leather', 'plate', 'enchanted', 'shield', 'light-shield', 'robe'];
const variants = new Map();
let roster;

function collectOpponents() {
  const rows = [];
  function add(id, place, body) {
    if (variants.has(id)) throw Error('Duplicate encounter: ' + id);
    const e = { x: 0, y: 0, ...body, id };
    const profile = Dungeons.combatProfile(e);
    const ceiling = profile.ceiling ?? Progression.combatCeilings[profile.circle];
    if (!e.name || !Number.isFinite(ceiling)) throw Error('Missing encounter data: ' + id);
    rows.push(Object.freeze({ id, name: e.name, kind: e.kind, place, circle: profile.circle, ceiling,
      hostile: profile.hostile, special: profile.special, role: profile.role,
      species: profile.id, region: e.r, floor: e.floor, tutorial: !!e.tutorial,
      lieutenant: !!e.lieutenant, deepBoss: !!e.deepBoss, storyKeeper: !!e.storyKeeper }));
    variants.set(id, e);
  }

  for (const {id, r} of Content.BOUNTIES) {
    const name = Content.MONSTERS[id][0];
    add(id, 'surface', {kind: 'mon', name, r, inst: {tpl: id}});
    if (id.startsWith('b')) add('elite:' + id, 'surface', {kind: 'mon', name, r, inst: {tpl: id, elite: true}});
  }
  const wildlife = new Map(Object.entries(Content.WILD).flatMap(([r, animals]) => animals.map(([id]) => [id, Number(r)])));
  for (const [id, [name]] of Object.entries(Content.MONSTERS)) {
    if (/^a\d+$/.test(id)) add(id, 'wildlife', {kind: 'mon', name, r: wildlife.get(id) || 1, inst: {tpl: id}});
  }

  for (const lair of Content.LAIRS) {
    function inhabitant(id, leader) {
      const c = leader ? lair.boss ? 8 : Math.min(8, lair.r + 1) : lair.r;
      const tpl = Content.BOUNTIES.find(b => b.r === c).id;
      const name = Content.LAIRMON[id];
      add([leader ? 'leader' : 'lair', lair.id, id].join(':'), 'lair', {kind: 'mon', name, r: lair.r,
        inst: {tpl, nm: name, lk: id, lair: lair.id, c, lead: leader, elite: leader}});
    }
    for (const [id] of lair.mob) inhabitant(id, false);
    inhabitant(lair.lead, true);
  }
  for(const [camp,ground] of Object.entries(WildernessCamps.sites)){
    const r=Number(camp[1]);
    const species=new Set(ground.districts.flatMap(([, , , , packs])=>packs.map(([id])=>id)));
    for(const id of species){
      const spec=Dungeons.species[id];
      if (spec?.rating) {
        add('camp:'+camp+':'+id,'lair',{kind:'mon',species:id,name:spec.name,r,
          inst:{art:id,tpl:spec.tpl,nm:spec.name,c:spec.circle}});
      } else if (Content.LAIRMON[id] && !variants.has('lair:'+camp+':'+id)) {
        const name = Content.LAIRMON[id], tpl = Content.BOUNTIES.find(target => target.r === r).id;
        add('camp:'+camp+':'+id,'lair',{kind:'mon',name,r,inst:{tpl,nm:name,lk:id,lair:camp,c:r}});
      }
    }
  }

  for (const region of Content.REGIONS) {
    const r = region.id;
    const dungeon = Dungeons.get(r);
    for (const floor of dungeon.floors) {
      for (const source of Dungeons.build(r, floor.f).entities) {
        if (!['dmon', 'keeper'].includes(source.kind)) continue;
        const species = Dungeons.species[source.species];
        if (!species) throw Error('Missing dungeon species: ' + source.species);
        const baseId = ['dungeon', r, source.species].join(':');
        // Multiple spawn slots of a species share one row only when their combat flags match.
        const sameRole = e => e && ['deepBoss','lieutenant','storyKeeper','tutorial'].every(k => !!e[k] === !!source[k]);
        const id = !variants.has(baseId) || sameRole(variants.get(baseId))
          ? baseId : [baseId,...['deepBoss','lieutenant','storyKeeper','tutorial'].filter(k => source[k]),'variant'].join(':');
        if (variants.has(id)) continue;
        add(id, 'dungeon', {...source, kind: source.kind === 'keeper' ? 'keeper' : source.tutorial ? 'guard' : 'mon',
          floor: floor.f, inst: {dungeon: 1, tpl: species.tpl, art: species.art || species.id,
            role: source.role || species.role, elite: !!source.lieutenant}});
      }
    }
  }
  for (const boss of Content.BOSSES) {
    add('examiner:' + boss.r, 'examiner', {kind: 'boss', name: boss.name, r: boss.r, inst: {}});
  }
  return Object.freeze(rows);
}

function opponents() { return roster ||= collectOpponents(); }

function entity(id) {
  opponents();
  if (!variants.has(id)) throw Error('Unknown encounter: ' + id);
  return structuredClone(variants.get(id));
}

// Expand the current authored pack rows for progression models that track each
// spawn separately. Live placement and encounter geometry are measured elsewhere.
function ordinaryCampSlots(site, camp) {
  const slots = [], missing = [];
  opponents();
  let group = 0;
  for (const [, , , , packs] of camp.districts) {
    for (const [species, count, repeat = 1, leader] of packs) {
      const candidates = ['camp:' + site + ':' + species, 'lair:' + site + ':' + species, species];
      const id = candidates.find(candidate => variants.has(candidate));
      for (let copy = 0; copy < repeat; copy++, group++) {
        if (leader) continue;
        if (!id) {
          missing.push({site, species, slots: count});
          continue;
        }
        for (let slot = 0; slot < count; slot++) {
          slots.push({...entity(id),id:[site,group,slot].join(':'),site});
        }
      }
    }
  }
  return {slots, missing};
}

// Attach the live standing-camp identity before selecting calibrated quarry.
function liveCampOpponent(slot) {
  const species=slot.species||slot.inst.lk||slot.inst.art||slot.inst.tpl;
  const registered=Dungeons.species[species];
  return {...slot,inst:{...slot.inst,c:registered?.rating?registered.circle:slot.r,
    lair:slot.site==='H1'?undefined:slot.site,lk:/^l\d/.test(species)?species:undefined,lead:false,elite:false}};
}

function weapons() { return require('./engine.cjs').weaponVariants(); }
function techniques() { return Techniques.catalog; }

function createCharacter({discipline = 'swords', skill = 40, bandages = 4, tonics = 1, gold = 30, technique, path} = {}) {
  if (!Techniques.basic(discipline)) throw Error('Unknown combat discipline: ' + discipline);
  if (!Number.isFinite(skill) || skill < 0 || skill > 120 || Math.abs(skill * 10 - Math.round(skill * 10)) > 1e-7) {
    throw Error('Primary skill must be 0 to 120 in tenths');
  }
  if (!Number.isInteger(bandages) || bandages < 0 || bandages > 999) throw Error('Invalid bandage count');
  if (!Number.isInteger(tonics) || tonics < 0) throw Error('Invalid draught count');
  if (!Number.isSafeInteger(gold) || gold < 0) throw Error('Invalid carried gold');
  path ||= discipline === 'magery' ? 'mage' : 'warrior';
  const preset = require('./engine.cjs').professionPresets().find(p => p.id === path);
  if (!preset) throw Error('Unknown profession: ' + path);
  const sk = {...preset.sk};
  // A physical specialist substitutes the studied weapon for starting Swordsmanship.
  if (path === 'warrior' && discipline !== 'swords') delete sk.swords;
  sk[discipline] = skill;
  const s = {uid:'study', path, inv:[], eq:{}, pages:{}, sk, streak:0, stats:{kills:0},
    bandages, tonics, gold, boss:{}, codex:{}, er:{a:{}}, mats:{}, region:1,
    pcap: skill > 100 ? {[discipline]:Math.ceil(skill / 5) * 5} : {}};
  if (skill > 40) {
    const mage = discipline === 'magery';
    s.attr = mage ? {str:45, dex:45, int:85} : {str:85, dex:65, int:25};
    if (mage) Object.assign(sk, {eval:skill-30, meditation:skill-40, resisting:skill-40});
    else Object.assign(sk, {tactics:skill-30, anatomy:skill-40, parrying:skill-40});
  }
  Progression.normalize(s);
  Techniques.normalize(s);
  if (technique && technique !== 'basic' && !technique.startsWith('basic.')) {
    Techniques.learn(s, technique);
    const result = Techniques.equip(s, technique, 0, {weapon:discipline});
    if (!result.ok) throw Error(technique + ': ' + result.reason);
  }
  return s;
}

function equipCharacter(state, {discipline='swords', kit='leather', variant, enchantment='embers'}, makeItem) {
  if (!gearKits.includes(kit)) throw Error('Unknown equipment kit: ' + kit);
  let weapon;
  if (variant == null) {
    weapon = makeItem('common', 1, 'weapon', discipline, {source:'starter'});
  } else {
    const def = weapons().find(v => v.v === variant && v.w === discipline);
    if (!def) throw Error('Unknown weapon variant for ' + discipline + ': ' + variant);
    const rarity = ['common','uncommon','rare','epic'][def.g];
    if (!rarity) throw Error('Missing rarity mapping for weapon variant ' + variant);
    for (let i=0; i<512; i++) {
      weapon = makeItem(rarity, 1, 'weapon', discipline, {source:'starter'});
      if (weapon.v === variant) break;
    }
    if (weapon.v !== variant) throw Error('Item factory did not produce ' + def.n);
  }
  if (kit === 'enchanted') {
    const mats = Object.fromEntries(Content.REGIONS.map(r => [r.id, 100]));
    const result = Equipment.applyEnchantment(weapon, enchantment, {circle:8, gold:10000, mats});
    if (!result.ok) throw Error('Invalid weapon enchantment: ' + result.reason);
    weapon = result.item;
  }
  const items = [weapon];
  if (kit !== 'bare') {
    const basic = ['leather','light-shield','robe'].includes(kit);
    const archetype = kit === 'robe' ? 'Travelling Robe' : basic ? 'Leather Jerkin' : 'Plate Cuirass';
    items.push(makeItem(basic ? 'common' : 'epic', basic ? 1 : 6, 'armor', null, {source:'loot', archetype}));
    if (kit === 'shield'||kit==='light-shield')items.push(makeItem('uncommon',3,'shield',null,{source:'loot',archetype:'Iron Shield'}));
  }
  for (const it of items) { state.inv.push(it); state.eq[it.slot] = it.id; }
  state.hp = Progression.maxHp(state);
  state.mana = Progression.maxMana(state);
  state.stamina = Progression.maxStamina(state);
  return state;
}

function cutoffProbes() {
  const rows = [];
  for (const row of opponents()) {
    const opponent = Dungeons.combatProfile(entity(row.id));
    // Include real ceiling and cap checks. A skill above 120 cannot be created legally.
    const levels = [row.ceiling - .1, row.ceiling, row.ceiling + .1].filter(v => v <= 120);
    for (const start of levels) {
      const s = {path:'warrior',sk:{swords:start},pcap:{swords:120}};
      Progression.normalize(s);
      const opts = {attributes:false,startingSkill:start};
      // Up to ten full-credit kills cover a tenth at the slowest mastery rate.
      for (let i=0; i<10; i++) Progression.combatGain(s,'swords',opponent,1,1,opts);
      const after = s.sk.swords + (s.combatFractions.swords || 0);
      const expected = Math.max(start, row.ceiling);
      if (Math.abs(after - expected) > 1e-7) throw Error('Creature cutoff failed: ' + row.id + ' at ' + start);
      rows.push({id:row.id, ceiling:row.ceiling, start, after});
    }
  }
  return rows;
}

module.exports = {opponents, entity, ordinaryCampSlots, liveCampOpponent, weapons, techniques, gearKits, createCharacter, equipCharacter, cutoffProbes};
