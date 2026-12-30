// Combat owns the clock and all hits. These short-lived cues contain no hero,
// enemy or inventory references. Scene changes clear them with ordinary FX.
const CombatVisuals = (() => {
  function cue(phase,actor,target,def) {
    if(!actor||!def)return null;
    const from=actor,to=target||actor;
    if(![from.x,from.y,to.x,to.y].every(Number.isFinite))return null;
    const magic=def.discipline==='magery',hurl=def.effect==='hurl',arrow=def.discipline==='archery';
    const arc=def.shape==='arc'||def.shape==='ring'||def.effect==='lunge';
    if(!magic&&!arc&&!hurl&&!arrow&&def.effect!=='backstab')return null;
    const d=phase==='cast'?def.cast:phase==='flight'?def.travel:arc?.38:.30;
    if(!(d>0)||!Number.isFinite(d))return null;
    return {paintedCue:true,phase,t:0,d,x:from.x,y:from.y,tx:to.x,ty:to.y,
      magic,hurl,arrow,shape:def.shape,element:def.element,action:def.id,axe:def.discipline==='axes'};
  }
  const send=phase=>(_s,a,b,def)=>{
    const c=cue(phase,a,b,def);
    if(c&&typeof Scene!=='undefined')Scene.FX?.painted?.(c,def.weapon,def);
  };
  return {cue,cast:send('cast'),strike:send('flight'),impact:send('impact')};
})();

/* Presentation only: spell Circles retain their existing combat rules. */
const Effects = (() => {
  const SPELLS = [
    { id: 'spark', color: '#8acaff', light: '#f4fbff', pitch: 740 },
    { id: 'frost', color: '#70dded', light: '#e7ffff', pitch: 1300 },
    { id: 'sun', color: '#ffc24e', light: '#fff7cf', pitch: 523 },
    { id: 'storm', color: '#b5a2ff', light: '#f5efff', pitch: 185 },
    { id: 'fire', color: '#ff7938', light: '#ffe5a0', pitch: 110 },
    { id: 'crystal', color: '#db9dff', light: '#fff0ff', pitch: 1568 },
    { id: 'blizzard', color: '#a4d5ff', light: '#ffffff', pitch: 880 },
    { id: 'rewrite', color: '#a58cff', light: '#eee1ff', pitch: 262 }
  ];
  const spell = (circle, rare) => Object.assign({}, SPELLS[Math.max(0, Math.min(7, (Number(circle) || 1) - 1)) | 0], { rare: !!rare });
  const creatureStyles={
    marsh:{id:'frost',color:'#8bc871',light:'#edffbe',pitch:510},
    grave:{id:'sun',color:'#a4cbd3',light:'#f0fcf4',pitch:330},
    web:{id:'rewrite',color:'#c9bfa5',light:'#fff7e0',pitch:420},
  };
  function creatureSpell(id) {
    return creatureStyles[id]||SPELLS.find(style=>style.id===id);
  }
  /* Names include dungeon keepers and later creature packs, not just region-one mobs. */
  function creature(name) {
    const n = String(name || '').toLowerCase();
    if (/archer|crossbow|slinger/.test(n)) return 'bow';
    if (/dragon|wyvern|wyrm|hydra/.test(n)) return 'dragon';
    if (/ghost|wraith|spect|lich|witch|shade|phantom|archivist|wisp/.test(n)) return 'spirit';
    if (/golem|sentinel|armor|armour|automaton|marshal|warden/.test(n)) return 'stone';
    if (/gull|bird|pelican|pheasant|heron|owl|raven|goose|swan|pigeon|partridge|ptarmigan|mallard|peacock|oystercatcher/.test(n)) return 'bird';
    if (/crab|spider|beetle|moth|cricket|scorpion/.test(n)) return 'insect';
    if (/leech|slug|slime|toad|frog|olm|salamander|lizard/.test(n)) return 'wet';
    if (/rat|rabbit|hare|stoat|mole|hedgehog|bat/.test(n)) return 'small';
    if (/wolf|hound|boar|fox|lynx|cat|badger|bear|yeti|terrier|seal|otter|deer|elk|goat|sheep|ram|mouflon/.test(n)) return 'beast';
    return 'swing';
  }
  // Species choose calls independently of the spell/weapon classification above.
  const reactions = new Map();
  for (const [family, ids] of Object.entries({
    rodent: 'b101 a20 a21 a32 d11',
    bird: 'b102 b303 b701 a5 a10 a12 a13 a16 a19 a22 a23 a26 a36 a37 a38 a39',
    shell: 'b103 b203 b503 b504 a31 l10 l11 d12 d42',
    imp: 'b104 b301 b803',
    goblin: 'b201 l17 l18',
    ooze: 'b202 b302 b801 l09 boss4 d82 eel',
    wing: 'b204 b502 a29 k2 d41',
    frog: 'b205 a15',
    ghost: 'b304 b402 b404 b602 b603 b704 l08 boss2 d22 d62',
    fighter: 'b401 l01 l02 l03 l04 l05 l06 l07 boss1',
    canine: 'b403 a4 a33 a40 l21 l24 l29 d51 d71',
    rock: 'b501 b604 b703 l27 k5 d52',
    ghoul: 'b601 l15 boss6 d32',
    ice: 'b702 k6 k7 d61 d72',
    paper: 'b802 b804 l30 l32 boss8',
    rabbit: 'a1 a8 a24',
    deer: 'a2 a35',
    boar: 'a3 a18',
    goat: 'a6 a7 a17 a28',
    seal: 'a09 a14',
    cat: 'a11 l22 boss7',
    reptile: 'a25 a27 a30 d21 croc',
    giant: 'l12 l19 l20 l23 mammoth',
    dragon: 'l13 l14 k4 boss3 leviathan',
    bone: 'l16 k3 d31',
    metal: 'l25 l26 l28 l31 k1 k8 boss5 d81'
  })) for (const id of ids.split(' ')) reactions.set(id, family);

  // A dungeon's loot template can be unrelated to the creature. Prefer its
  // species, then its actual actor artwork, before the surface template.
  const variants = {
    a34: 'a8', pony: 's4', courser: 's4', hart: 'a2', ram: 'a17', elk: 'a35', glasshorn: 'a6',
    'mire-crocodile': 'croc', 'rime-mammoth': 'mammoth', 'flood-eel': 'eel', keelbreaker: 'leviathan',
    'weir-hydra': 'boss3', 'cinder-drake': 'l13', 'ashwing-dragon': 'l14', 'iron-ram': 'l25',
    'iron-mantis': 'b503', 'bookworm': 'b202', 'seal7-1': 'd72', 'seal5-1': 'd52',
    'seal1-1': 'l04', 'seal2-1': 'd22', 'seal4-2': 'l31', 'seal6-1': 'd62', 'seal8-0': 'l32'
  };
  function voiceId(e) {
    if (!e) return null;
    if (e.kind === 'boss' && e.r >= 1 && e.r <= 8) return 'boss' + e.r;
    for (const key of [e.species, e.inst?.art, e.inst?.lk, e.st, e.inst?.tpl, e.tpl, e.sprite]) {
      if (typeof key !== 'string') continue;
      const id = Object.hasOwn(variants, key) ? variants[key] : key;
      if (reactions.has(id) || /^s[1-8]$/.test(id)) return id;
    }
    return null;
  }
  const reaction = e => reactions.get(voiceId(e));
  const living = new Set(['rodent','imp','goblin','wing','frog','canine','rabbit','deer','boar','goat','seal','cat','reptile','dragon']);
  const leavesMark = e => living.has(reaction(e));
  const attackSound = e => voiceId(e) || creature(e?.name);

  function drawMagic(g, s, phase, u) {
    const rare = s.rare ? 1.2 : 1;
    g.save(); g.scale(rare, rare); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = 1.5;
    const line = points => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    const ring = (r, sy) => { g.beginPath(); g.ellipse(0, 0, r, r * (sy || 1), 0, 0, Math.PI * 2); g.stroke(); };
    const shard = (x, y, size) => { g.beginPath(); g.moveTo(x + size, y); g.lineTo(x, y - size * .45); g.lineTo(x - size, y); g.lineTo(x, y + size * .45); g.closePath(); g.fill(); g.strokeStyle = s.light; line([[x - size * .5, y], [x + size * .65, y]]); g.strokeStyle = s.color; };
    if (phase === 'cast') {
      g.globalAlpha *= Math.sin(Math.PI * Math.min(.95, u)) * .8;
      ring(6 + u * 7, .5); if (s.rare) ring(10 + u * 7, .5);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + u; g.fillRect(Math.cos(a) * 11 - .7, Math.sin(a) * 5 - 1 - u * 6, 1.5, 2); }
      g.translate(0, -3); g.scale(.4, .4); drawMagic(g, Object.assign({}, s, { rare: false }), 'flight', u);
      g.restore(); return;
    }
    if (phase === 'impact' || phase === 'fizzle') {
      const miss = phase === 'fizzle'; g.globalAlpha *= (1 - u) * (miss ? .45 : 1);
      g.rotate(u * .4); ring(3 + u * (miss ? 9 : 17), .65);
      for (let i = 0; i < (miss ? 4 : 8); i++) { const a = i * Math.PI / (miss ? 2 : 4), r = 4 + u * 14; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r * .7); g.rotate(a); shard(0, 0, miss ? 1 : 2.5 * (1 - u) + .5); g.restore(); }
      if (miss) { g.restore(); return; }
      g.scale(1 - u * .5, 1 - u * .5);
    }
    /* Distinct silhouettes stay readable at phone scale; no full-screen flashes. */
    switch (s.id) {
      case 'spark':
        g.strokeStyle = s.light; line([[-12, 2], [-5, -4], [-2, 2], [4, -3], [11, 0]]);
        g.strokeStyle = s.color; line([[-7, -5], [-3, -1], [-5, 5]]); break;
      case 'frost':
        shard(2, 0, 10); g.globalAlpha *= .6; line([[-15, -3], [-8, -3]]); line([[-17, 3], [-9, 3]]); break;
      case 'sun':
        g.lineWidth = 4; line([[-15, 0], [11, 0]]); g.strokeStyle = s.light; g.lineWidth = 1.5; line([[-12, 0], [13, 0]]); line([[5, -5], [5, 5]]); break;
      case 'storm':
        g.lineWidth = 2.5; line([[-15, -4], [-7, 3], [-2, -5], [4, 3], [12, 0]]);
        g.strokeStyle = s.light; g.lineWidth = 1; line([[-2, -5], [3, -9], [8, -7]]); line([[-7, 3], [-5, 9], [0, 6]]); break;
      case 'fire':
        g.beginPath(); g.moveTo(-14, -5); g.quadraticCurveTo(1, -9, 11, 0); g.quadraticCurveTo(1, 9, -14, 5); g.lineTo(-7, 0); g.closePath(); g.fill();
        g.fillStyle = s.light; shard(4, 0, 5); for (let i = 0; i < 3; i++) g.fillRect(-14 - i * 4, Math.sin(u * 12 + i) * 5, 1.5, 1.5); break;
      case 'crystal':
        shard(4, 0, 8); shard(-5, -6, 5); shard(-8, 6, 4); break;
      case 'blizzard':
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + u * 5, x = Math.cos(a) * 8, y = Math.sin(a) * 6; line([[x - 2, y], [x + 2, y]]); line([[x, y - 2], [x, y + 2]]); }
        g.strokeStyle = s.light; g.beginPath(); g.ellipse(0, 0, 13, 8, 0, u * 4, u * 4 + 4); g.stroke(); break;
      case 'rewrite':
        g.rotate(-u * 3); ring(9, .75); g.strokeStyle = s.light; ring(5, .75);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.fillRect(Math.cos(a) * 13 - 1, Math.sin(a) * 9 - 1, 3, 2); } break;
    }
    if (s.rare) { g.fillStyle = s.light; for (let i = 0; i < 3; i++) g.fillRect(-8 - i * 4, Math.sin(u * 10 + i * 2) * 9, 1.5, 1.5); }
    g.restore();
  }
  function labelSlot(rows, columns, prior, fits) {
    if (prior && fits(prior.row,prior.column,2)) return prior;
    for (const row of rows) for (const column of columns) {
      if (fits(row,column,6)) return {row,column};
    }
    return null;
  }
  return { labelSlot, spell, creature, voiceId, reaction, leavesMark, attackSound, creatureSpell, drawMagic, spells: () => SPELLS.map((_, i) => spell(i + 1)) };
})();
