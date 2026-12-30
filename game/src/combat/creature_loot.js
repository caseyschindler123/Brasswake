/* Creature identity, rather than its SQL exercise or combat role, owns its loot. */
const CreatureLoot = (() => {
  const profiles = {};
  const assign = (kind, ids) => ids.split(' ').forEach(id => { profiles[id] = kind; });
  assign('carrier', 'b104 b201 b301 b401 b402 b803 l01 l02 l03 l04 l05 l06 l07 l08 l12 l15 l16 l17 l18 l19 l20 l30 l31 l32 d12 d22 d31 d32 d52 d62 d72 k1 k3 k7');
  assign('material', 'b304 b404 b501 b502 b503 b504 b602 b603 b604 b702 b703 b704 b801 b802 b804 l25 l26 l27 l28 d51 d61 d81 d82 k2 k5 k6 k8');
  assign('hide', 'b101 b601 l29 a4 a11 a14 a18 a20 a25 a27 a32 a33 a40 d11 l23');
  assign('hide','cellar-rat');
  // Pre-release compatibility records cannot pay out through ordinary encounters.
  assign('none','pw-depths-shade pw-depths-keeper');
  assign('meat', 'b102 b103 b205 b303 b701 a1 a5 a8 a10 a12 a13 a15 a16 a19 a21 a22 a23 a24 a26 a34 a36 a37 a38 a39');
  assign('game', 'b403 a2 a3 a6 a7 a09 a17 a28 a35 l13 l14 l21 l22 l24 d21 d71 k4');
  assign('none', 'b202 b203 b204 b302 a29 a30 a31 l09 l10 l11 d41 d42');
  assign('carrier','wreck-diver drowned-bailiff oathbound-knight marrow-stalker funeral-bellringer rivet-thrower crucible-tender prism-weaver brass-bailiff iron-librarian deep1 deep3 deep5 seal1-1 seal1-2 seal2-2 seal3-0 seal3-2 seal5-0 seal5-1 seal6-1 seal7-1 seal8-0 seal8-1 seal8-2');
  assign('material','deep-seam-shade bell-wraith wreck-siren drowned-colossus spore-shepherd iron-ram walking-furnace echo-hunter geode-wyrm whiteout-stalker glacier-seer redactor charter-wraith borrowers-wraith deep2 deep6 seal2-1 seal6-0');
  assign('hide','cairn-hound ossuary-giant mire-crocodile bellows-drake root-dragon shelf-stalker rime-mammoth deep7 seal7-0');
  assign('meat','snow-rat cinder-mouse anchor-crab flood-eel');
  assign('none','root-strangler tomb-beetle burrow-bat blind-burrower silk-hunter hollowback iron-mantis cave-moth quartz-beetle chime-bat bookworm paper-moth deep4 weir-hydra keelbreaker seal4-0 seal4-2');
  assign('carrier','cove-sentry wreck-hook barnacle-warden barrow-champion vent-custodian charter-enforcer');
  assign('material','slag-ram kiln-sentinel dross-breaker foundry-juggernaut vault-tome-golem registry-automaton');
  assign('hide','great-cairn-hound');
  assign('game','cinder-drake ashwing-wyvern ashwing-dragon');
  assign('none','reedback-leech sluice-maw silk-weaver hedge-stalker');
  // Ordinary field resources only. Tiny insects, spirits and other
  // unlisted creatures carry nothing. No new crafting goods in this pass.
  assign('game','ram elk s1 s3 bison pronghorn capybara caiman black-bear giant-monitor caribou musk-ox moose polar-bear fallow-deer red-deer oryx gazelle wild-camel');
  assign('game','thunderhorn sunmane mist-stag furnace-ram crystal-antler-deer frosthorn-elk wild-rime-mammoth gilded-stag mirage-gazelle');
  assign('meat','s2 s6 s7 sandpiper hermit-crab red-squirrel scarlet-ibis piranha prairie-dog golden-eagle quail field-mouse crane kingfisher woodpecker cliff-swallow black-vulture porcupine flying-squirrel snowy-owl marmot red-kite jerboa vulture sandgrouse');
  assign('hide','s4 s5 s8 sea-lion raccoon water-viper giant-river-otter muskrat water-snake anaconda jaguar coyote beaver ash-viper pine-marten lynx wolverine snow-leopard arctic-wolf mountain-lion fennec-fox sidewinder sand-monitor caracal');
  assign('hide','lantern-seal kelp-pony mire-serpent burrowing-drake river-kelpie obsidian-drake aurora-wolf snow-wyrmling marble-lion sand-wyrm sunscale-basilisk');
  // Hawks and harpies yield meat; leeches, insects and spiders have no useful
  // resource in the current inventory. New species default to no carried goods.
  function identity(enemy) {
    if (enemy?.inst?.wilderness) return enemy.inst.tpl;
    return enemy && (enemy.species || enemy.inst && (enemy.inst.art || enemy.inst.lk || enemy.inst.tpl) || enemy.tpl);
  }
  function profile(enemy) {
    const kind=profiles[identity(enemy)] || 'none';
    if (enemy?.inst?.wilderness && (kind==='carrier' || kind==='material')) return 'none';
    return kind;
  }
  function carries(enemy) { return profile(enemy) === 'carrier'; }
  function filter(loot, enemy, random = Math.random) {
    const kind = profile(enemy);
    if (kind === 'carrier') return loot;
    const out = { gold: 0, mats: {}, items: [], scrolls: [] };
    if (kind === 'material') { out.mats = { ...loot.mats }; return out; }
    const n = enemy && enemy.inst && enemy.inst.elite ? 3 : 1;
    if (kind === 'meat' || kind === 'game') out.meat = n + (random() < .3 ? 1 : 0);
    if (kind === 'hide' || kind === 'game') out.hide = n;
    return out;
  }
  const defensiveSlots=['armor','shield','head','hands','feet','cloak'];
  // A clean first blow keeps more of an ordinary purse intact. This changes
  // neither the chance of a purse nor any item, merchant, or experience roll.
  function purseFactor(enemy,opponent) {
    if(!opponent?.hostile || opponent.special || opponent.wildlife || enemy?.tutorial)return 1;
    const golem=identity(enemy)==='b804';
    const clean=opponent.combat?.rank>=60 && enemy?.combat?.cleanOpening && !enemy.pocketsEmpty;
    return (golem?2:1)*(clean?1.4:1);
  }
  function hostileRoll(circle, dungeon, special, random = Math.random) {
    const goldHit=special||random()<.65;
    const equipmentHit=random()<(special?.5:dungeon?.2:.12);
    const purse=6*circle+4+(circle<=2?2:0);
    const gold=goldHit?purse*(dungeon?1.4:1)*(special?2:1)*(.8+.4*random()):0;
    const slot=equipmentHit ? random()<.4?'weapon':defensiveSlots[Math.floor(random()*defensiveSlots.length)] : null;
    return {gold,slot};
  }
  // Each dungeon has an ordinary hunt keepsake, a weapon, armor and a trophy.
  // These are independent repeatable rolls with fixed odds per eligible life.
  const regionalFinds = [
    ['Scrimshaw Mooring Ring', 'Bilgewatch Sabre', 'Drowned Knight’s Hauberk', 'Admiral’s Unstruck Bell', 'swords','slaying','protection'],
    ['Lockkeeper’s Reed Whistle', 'Sluicekeeper Pike', 'Floodwoven Coat', 'Black Weir Survey Chain', 'fencing','precision','warding'],
    ['Barrow Brass Cup', 'Kingmaker Bow', 'Oathbound Cuirass', 'Pallbearer’s Crown Rest', 'archery','slaying','protection'],
    ['Gilt Spindle', 'Root-Eater Sceptre', 'Shedscale Vest', 'Root-Eater’s Amber Eye', 'magery','focus','vitality'],
    ['Cinderworks Maker’s Stamp', 'Quenchmaster Sword', 'Crucible Apron', 'Master’s Unbroken Crucible', 'swords','embers','warding'],
    ['Quartz Survey Peg', 'Glass Surveyor’s Spear', 'Geode Mail', 'Surveyor’s First Prism', 'fencing','power','protection'],
    ['Roper’s Silver Hook', 'White Hart Longbow', 'Winter Court Mantle', 'White Hart’s Ivory Tine', 'archery','precision','vitality'],
    ['Copper Borrower’s Token', 'Archivist’s Staff', 'Sealed Chapter Harness', 'The Missing Borrower’s Register', 'magery','focus','warding'],
  ];
  const findRates = Object.freeze({ keepsake: 500, gear: 1000, trophy: 10000 });
  const dungeonFinds = Object.freeze(regionalFinds.flatMap((row,index)=>{
    const [keepsake,weapon,armor,trophy,discipline,weaponMagic,armorMagic]=row, region=index+1;
    const longFind = (kind, name, slot, rarity, enchantment, w) => Object.freeze({
      id:'hunt-'+region+'-'+kind, kind, name, region, slot, rarity, enchantment,
      discipline:w, tier:kind==='keepsake'?region:8, rate:findRates[kind]||findRates.gear,
    });
    return [
      longFind('keepsake',keepsake,'relic','rare'), longFind('weapon',weapon,'weapon','epic',weaponMagic,discipline),
      longFind('armor',armor,'armor','epic',armorMagic), longFind('trophy',trophy,'relic','legendary'),
    ];
  }));

  function huntFinds(enemy, random = Math.random) {
    if (!enemy?.inst?.dungeon || enemy.inst.wilderness || enemy.tutorial) return [];
    const region = enemy.r;
    if (!Number.isInteger(region) || region < 1 || region > 8) return [];
    const local = dungeonFinds.slice((region - 1) * 4, region * 4);
    const deep = enemy.deepBoss || enemy.mastery;
    const table = deep ? local.slice(1) : !enemy.storyKeeper && !enemy.lieutenant ? local.slice(0,1) : [];
    if(!deep&&table.length&&enemy.districtFind)table.push(enemy.districtFind);
    return table.filter(find => random() < 1 / find.rate);
  }
  return { profiles: Object.freeze(profiles), identity, profile, carries, filter, hostileRoll, purseFactor, dungeonFinds, huntFinds };
})();
if (typeof module !== 'undefined') module.exports = CreatureLoot;
