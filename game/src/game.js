/* ===== GAME: state, progression, loot, encounters, screens ===== */
(() => {
  const { CMDS, HOUSES, HMAT, PAINT, LAIRS, LAIRMON, SKILLS, REGIONS, CONTRACTS, BOUNTIES, BOSSES, RUMORS, UNIQUES, MATS, MONSTERS, WILD, DUNGEONS, RIVALS, ROLES, RECIPES, HUES, FOLK, TAVERNS, SAY, GOSSIP, CIRCLE, JOURNAL, BOOKS, PAGES, FOLKN, HAB, HUNT, TALK, FOOD, SETTLE, HOMES, ROAMERS, FIRST, STOCK, STOCKSAY, PLACES, TALES, FISH, JUNK, CASTS, FISHNEED, ERR, LOST } = Content;
  const KEY = 'brasswake.save.v4', ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const $ = (s, r = document) => r.querySelector(s);
  const practiceRoute = PracticeBoot.route(PracticeScenarios.groups);
  const practiceStorage = PracticeBoot.storage;
  const practiceBlockedActions = new Set(['backup','savefile','export','copy','import','doimport','resetbackup','savenow',
    'cloudchoices','cloudchoose','cloudbackup','offlinedownload','offlinehelp','recordframes','copyframes',
    'playslot','worldpick','newslot','delpick','delslot','delworld','deleteverify','deletecommit']);
  let leavingForPractice = false;
  const weightPrefs = ItemMass.preferences(practiceStorage, PracticeBoot.active ?
    () => window.localStorage.getItem(ItemMass.preferenceKey) : undefined);
  const revealControls = {
    radius: {label:'Reveal radius', min:16, max:64, initial:32, unit:' px'},
    transparency: {label:'Obstruction transparency', min:0, max:95, initial:80, unit:'%'}
  };
  const revealPrefs = {};
  let storedReveal;
  try { storedReveal = JSON.parse(practiceStorage.getItem('brasswake.visibility')); } catch {}
  for (const [key, control] of Object.entries(revealControls)) {
    const value = storedReveal?.[key];
    revealPrefs[key] = Number.isFinite(value) ? Math.max(control.min, Math.min(control.max, Math.round(value))) : control.initial;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => Date.now(), rnd = () => Math.random(), rid = () => Math.floor(rnd() * 2147483647) + 1;
  const pick = a => a[Math.floor(rnd() * a.length)], rint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  function RNG(seed) { let a = seed >>> 0; const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { pick: x => x[Math.floor(f() * x.length)], int: (x, y) => x + Math.floor(f() * (y - x + 1)) }; }

  const CONCEAL = Sneaking.create();
  let WOUNDS = Backstab.memory(), AMBUSH = null;
  function resetTactics(){WOUNDS=Backstab.memory();AMBUSH=null;if(sceneUp)Scene.clearPursuits();}
  let GearScreen,deletionEpoch=0;
  let S, tab = 'world', sceneUp = false, sceneOwner = null, interiorSaveTimer = 0, sub = 'work', lsub = 'grimoire', sel = null, ready = false, engineErr = '', COLS = {}, benchSlot = 'weapon', con = { sql: '', res: null, editing: false, start: 0, end: 0, scroll: {} };
  let startupPending=true,entry=null,worldWarmup=null,resetSceneForEntry=false;
  // Keep the additive v8 envelope readable by older account-v9 clients.
  const fresh = () => ({ v: 8, uid:'c'+rid(), horse: {owned:false,mounted:false}, wv: WorldExpansionSave.revision, tallyportLayout: TallyportPlan.layoutRevision, regionalLayout: 1, cartography: Cartography.create(), prologue:null, interior: null, dungeon: null, dungeons: {}, deathPending: null, seen: {}, gd: -1, gn: 0, bank: { gold: 0, items: [] }, homes: [], runes: 0, tabs: {}, tw: {}, vault: {}, letter: 0, ilvaRevision: 1, ilvaWork: {}, archive: 0, cache: {}, campT: 0, meat: 0, met: {}, pk: { n: 0, net: 0 }, food: {}, er: { a: {}, d: {}, n: 0 }, poi: {}, fishd: {}, fishlog: {}, cs: {}, known: {}, name: '', tut: 0, pages: {}, techniques:{v:1,legacyMigrated:true,learned:{},equipped:[null,null,null,null],dojo:{},supply:'bandage'}, scr: {}, jr: {}, hints: 1, page: null, gold: 30, path: null, look: null, hp: 50, sk: {}, wsk: null, been: { 1: 1 }, skills: {}, done: {}, seen: {}, boss: {}, rum: {}, inv: [], eq: {}, codex: {}, mats: {}, tonics: 1, bandages: 4, streak: 0, best: 0, stats: { q: 0, ok: 0, kills: 0, steals: 0, dungeons: 0, falls: 0 }, region: 1, pos: null, intro: 0, mv: 0, talked: 0, rival: {}, dpity: {}, rounds: null, stall: null, won: 0, rev: 0, at: 0 });
  // rare dyes: found, never bought. Iridescent ones shift colour as you move; glowing ones give off light.
  const SPECIAL = [{ id: 'iri', h: 76, n: 'Iridescent', base: '#d8d4f0', k: 'iri' }, { id: 'pearl', h: 0, n: 'Pearl shimmer', base: '#f2eef8', k: 'iri', soft: 1 }, { id: 'ember', h: 190, n: 'Ember glow', base: '#c8501e', k: 'glow', c: '#ff7a2a' }, { id: 'frost', h: 0, n: 'Frost glow', base: '#5aa8d8', k: 'glow', c: '#8fe0ff' },
    { id: 'witch', h: 275, n: 'Witchlight', base: '#3e9a4a', k: 'glow', c: '#7dff8a' }, { id: 'void', h: 65, n: 'Voidblack', base: '#221a2c', k: 'glow', c: '#a070ff' }, { id: 'gold', h: 220, n: 'Cloth of gold', base: '#e0b84a' }];
  const spec = id => SPECIAL.find(x => x.id === id);
  const dyeCount = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
  function migrateDyes(character) {
    const legacy = Array.isArray(character.dyeU) ? character.dyeU : [];
    const counts = {};
    for (const dye of SPECIAL) {
      const count = dyeCount(character.dyes?.[dye.id]);
      if (count || legacy.includes(dye.id)) counts[dye.id] = count || 1;
    }
    character.dyes = counts;
    delete character.dyeU;
  }

  const migrate = o => { if (!o || ![5,6,7,8,9].includes(o.v)) return fresh(); const f = fresh(), s = Object.assign(f, o, {v:8}); if(typeof s.uid!=='string'||!s.uid)s.uid='c'+rid();if(s.app&&typeof s.app==='object'&&!Array.isArray(s.app))s.app.build=CharacterProfiles.normalize(s.app.build);equipmentTree(s);ReidLessons.migrateRod(s);migrateDyes(s);s.horse=Mounts.normalize(s.horse);if(s.dungeon||s.interior||s.prologue&&s.prologue.phase!=='done')s.horse=Mounts.dismount(s.horse);s.prologue=Prologue.normalize(s.prologue); if (!o.cartography) delete s.cartography; if (!o.seen && o.tut >= 3) s.seen = { fight: 1, fprompt: 1, bag: 1, hero: 1, map: 1, ledger: 1, shop: 1 }; if (!o.g && o.tut >= 3) s.g = 'done'; if (s.casino) { s.gold += s.casino.stack || 0; s.casino = null; } s.stats = Object.assign(fresh().stats, s.stats || {}); if(!o.techniques)delete s.techniques;Techniques.normalize(s);return Progression.normalize(IlvaStory.normalize(s,o)); };

  /* ---------- saving: this device first, then the player's Claude account when available ---------- */
  const Cloud = { ref: null, state: 'device', busy: false, dirty: false, timer: 0 };
  /* Three independent worlds share geography; each world has one main and four supporting characters. */
  const AKEY = ProgressionSnapshots.DEVICE_KEY, NSLOT = CharacterWorlds.slots;
  const CLOUD_META = AKEY + '.cloud';
  let deviceSnapshot, loadError = false;
  const freshA = CharacterWorlds.fresh;
  let A = null;
  let rankedBout = null;
  const deviceSave = {ok:null, at:0};
  function saveMessage(){return deviceSave.ok===false?'Progress could not be saved. Back up your save before closing.':deviceSave.at?'Saved on this device at '+new Date(deviceSave.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+'.':'Progress saves automatically on this device, including offline.';}
  function drawSaveStatus(){for(const el of document.querySelectorAll('[data-save-status]')){el.textContent=saveMessage();el.classList.toggle('save-error',deviceSave.ok===false);}const warning=$('#save-warning');if(warning)warning.hidden=deviceSave.ok!==false;}
  function savePanel(){if(PracticeBoot.active)return '';return `${Cloud.conflict?'<button class="btn" data-a="cloudchoices">Choose saved version</button>':''}<section class="save-card" aria-label="Your saves"><p data-save-status role="status" class="${deviceSave.ok===false?'save-error':''}">${esc(saveMessage())}</p><div class="save-actions"><button class="btn quiet" data-a="savenow">Save now</button><button class="btn quiet" data-a="backup">Back up save</button><button class="btn quiet" data-a="import">Load save</button></div></section>`;}
  const isMain = () => !!A && A.cur >= 0 && A.cur === A.main, mainName = () => (A && A.main >= 0 && A.slots[A.main] && A.slots[A.main].name) || 'your main character';
  const linkS = s => { s.homes = A.homes; s.codex = A.codex; return s; };
  function slotOut(s) {
    const bout=rankedBout?.owner===s?rankedBout:null;
    const o={...s,...bout?.resources};
    if(bout&&!Object.hasOwn(bout.resources,'healingRecovery'))delete o.healingRecovery;
    delete o.homes; delete o.codex;
    return o;
  }
  function loadA() {
    try {
      deviceSnapshot = practiceStorage.getItem(AKEY);
      if (!deviceSnapshot) return null;
      const next = ProgressionSnapshots.accountFrom(JSON.parse(deviceSnapshot));
      if (!next) throw new Error('Could not read the saved account');
      return CharacterWorlds.normalize(next);
    } catch (_) {
      loadError = true;
      return null;
    }
  }
  function recoveryFile(raw, name) {
    if(PracticeBoot.active)return;
    const text = btoa(unescape(encodeURIComponent(JSON.stringify(raw))));
    const url = URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain'}));
    const link = document.createElement('a');
    link.href = url; link.download = name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function staleDevice() {
    try { return deviceSnapshot!==undefined&&practiceStorage.getItem(AKEY)!==deviceSnapshot; }
    catch (_) { return false; }
  }
  function commitDevice() {
    const data=JSON.stringify(A);
    practiceStorage.setItem(AKEY,data);
    deviceSnapshot=data;
  }
  function loadCur() {
    resetTactics();
    for (const world of A.worlds) {
      Estates.preservePaidEstates(world);
      WorldProgress.migrateAccount(world);
      equipmentTree(world.homes);
      for(const slot of world.slots){
        TallyportPlan.migrateSlot(slot,slot?.wv>=WorldExpansionSave.revision);
        migrateRegionalPosition(slot);
      }
      WorldExpansionSave.migrateWorld(world);
      world.slots=world.slots.map(slot=>slot?migrate(slot):null);
    }
    S = linkS(Progression.normalize(A.cur >= 0 && A.slots[A.cur] ? migrate(A.slots[A.cur]) : fresh())); ProfessionInventory.normalize(S,A.world); ReidLessons.captureHistoricPier(S); clampEquipment(S);if(S.progression?.era===1)Progression.normalize(S);if(S.farmGoods)S.farmGoods=Farm.stack(S.farmGoods); Sneaking.reveal(CONCEAL); if(S.deathPending){S.region=S.deathPending.r;S.pos=S.deathPending.at;S.dungeon=null;S.interior=null;S.hp=maxHp();S.deathPending=null;} if (!(S.hp > 0)) S.hp = maxHp(); if(sceneUp){guidePresentation=null;Scene.guideOff();} }
  function syncA() { if(S?.professionInventory)ProfessionInventory.reconcile({actor:S,worldId:A.world}); const draft=boatActive()&&S.prologue.phase==='name'&&$('#boat-name');if(draft&&Prologue.cleanName(draft.value))S.name=Prologue.cleanName(draft.value); if(sceneUp && sceneOwner===S && boatActive() && Scene.inShip())S.prologue=Prologue.moved(S.prologue,Scene.pos()); clearTimeout(interiorSaveTimer);interiorSaveTimer=0; if(sceneUp && sceneOwner === S){S.interior=Scene.venueState();const landing=Scene.venueGround();if(landing)S.pos=landing;} if(sceneUp&&sceneOwner===S&&!Scene.inDungeon()&&!Scene.inInterior()&&!Scene.inShip())S.pos=Scene.pos(); CMap.snapshot(); if (A && A.cur >= 0 && S && S.path) A.slots[A.cur] = slotOut(S); if(A)for(const w of A.worlds)for(const s of w.slots)if(s){if(w.learning)s.learningSnapshot=Learning.normalize(w.learning);if(s.openLocks)s.openLocks=Object.fromEntries(Object.entries(s.openLocks).filter(([,v])=>v===dayKey()));DungeonProgress.compact(s,now());if(s.cartography)s.cartography=Cartography.normalize(s.cartography);s.interior=Interiors.normalizeProgress(s.interior);} }
  function save() {
    if (loadError) return false;
    if(staleDevice()){deviceSave.ok=false;drawSaveStatus();return false;}
    if(sceneUp&&sceneOwner===S){
      if(S?.horse)S.horse=Mounts.enforceContext(S.horse,mountContext());
      if(DG&&Scene.inDungeon())DP.snapshot();
    }
    if(!A)A=freshA();
    if(A.cur>=0&&S?.path){S.rev++;S.at=now();}
    syncA();
    A.rev++;A.at=now();
    try{commitDevice();deviceSave.ok=true;deviceSave.at=A.at;}
    catch(_){deviceSave.ok=false;}
    drawSaveStatus();
    if(deviceSave.ok&&Cloud.ref){Cloud.dirty=true;clearTimeout(Cloud.timer);Cloud.timer=setTimeout(flush,2500);}
    if(sceneUp && tab==='world'){queueMicrotask(renderTrackedHud);fitPanel();}
    return deviceSave.ok;
  }
  function saveCode(){save();return btoa(unescape(encodeURIComponent(JSON.stringify(A))));}
  function backupSheet(){if(PracticeBoot.active)return;sheet(`<h2>Back up your save</h2><p class="cap2">Progress saves automatically on this device. Keep a separate file to restore all three worlds on this or another device.</p><div class="save-backup-actions"><button class="btn solid" data-a="savefile">Save file</button><button class="btn quiet" data-a="export">Copy a save code</button></div><p class="cap2" id="backup-status" role="status">On iPhone, choose Save to Files in the share menu.</p>`);}
  async function saveFile(){
    if(PracticeBoot.active)return;
    const code=saveCode(), file=new File([code+'\n'], 'Brasswake-save-'+new Date().toISOString().replace(/[:.]/g,'-')+'.txt', {type:'text/plain'});
    const status=$('#backup-status');
    try {
      if(navigator.canShare && navigator.canShare({files:[file]})) {await navigator.share({files:[file],title:'Brasswake save'});if(status)status.textContent='Save file shared. Keep it somewhere safe.';}
      else {const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);if(status)status.textContent='Save file download started. Check your downloads.';}
    } catch(e){if(status)status.textContent=e.name==='AbortError'?'Save file cancelled. Your progress is still here.':'The file could not be saved. Copy a save code instead.';}
  }
  const checkpoint = json => ({id:globalThis.crypto?.randomUUID?.() || 'checkpoint-'+Date.now()+'-'+Math.random().toString(36).slice(2),json});
  function cloudMeta() {
    if(PracticeBoot.active)return {};
    try { return JSON.parse(practiceStorage.getItem(CLOUD_META)||'null') || {}; }
    catch (_) { return {}; }
  }
  function pinCloud(data, baseId) {
    if(PracticeBoot.active)return;
    practiceStorage.setItem(CLOUD_META, JSON.stringify({id:data.id,baseId,rev:JSON.parse(data.json).rev}));
  }
  function readSnapshot(snap) {
    return snap.exists ? snap.data() : null;
  }
  function replaceAccount(raw) {
    const normalized = ProgressionSnapshots.accountFrom(raw);
    if (!normalized) throw new Error('Invalid progression account');
    if (staleDevice()) return false;
    cancelEntry(); discardEncounter(); closeSheet();
    A=CharacterWorlds.normalize(normalized);
    resetSceneForEntry=true;
    loadCur(); cmdBackfill(); learningBackfill();
    Q=null; F=null; DG=null; CE=null;
    $('#enc').hidden=true; $('#fight').hidden=true; $('#nav').hidden=false;
    if (sceneUp && $('#title').hidden) restoreEntryScene();
    syncA(); commitDevice();
    title(); render();
    return true;
  }
  function cloudConflict(local, remote) {
    Cloud.conflict={local,remote};
    Cloud.state='conflict';
    Cloud.dirty=false;
    if (!$('#title').hidden) title();
    toast('Two saved versions are available. Choose one from the character menu.');
  }
  function conflictSheet() {
    if (!Cloud.conflict) return;
    sheet('<h2>Choose a saved version</h2><p>This device and your account have different progress. Back up both versions before choosing which one to continue.</p><button class="btn quiet" data-a="cloudbackup" data-side="local">Back up this device</button><button class="btn quiet" data-a="cloudbackup" data-side="remote">Back up account</button><button class="btn solid" data-a="cloudchoose" data-side="local">Continue this device</button><button class="btn quiet" data-a="cloudchoose" data-side="remote">Continue account</button>');
  }
  async function resolveCloud(side) {
    const conflict=Cloud.conflict;
    if(!conflict || !['local','remote'].includes(side))return;
    const remote=readSnapshot(await Cloud.ref.get());
    if(remote?.id!==conflict.remote?.id){cloudConflict(conflict.local,remote);return;}
    if(side==='remote'){
      if(!remote || !replaceAccount(JSON.parse(remote.json)))return;
      pinCloud(remote,remote.id);
    }else{
      const current=checkpoint(deviceSnapshot||JSON.stringify(A));
      pinCloud(current,remote?.id||null);
      Cloud.dirty=true;
    }
    Cloud.conflict=null;
    Cloud.state='account'; closeSheet(); render(); title();
    if(Cloud.dirty)await flush();
  }
  async function flush() {
    if(PracticeBoot.active)return;
    if (Cloud.busy) { try{await Cloud.flight;}catch(_){} return; }
    if (!Cloud.dirty || !Cloud.ref || Cloud.conflict || loadError || !deviceSnapshot) return;
    Cloud.busy = true; Cloud.dirty = false;
    const meta=cloudMeta();
    const local=meta.id&&meta.rev===A.rev?{id:meta.id,json:deviceSnapshot}:checkpoint(deviceSnapshot);
    const ref=Cloud.ref;
    try {
      pinCloud(local,meta.baseId||null);
      const remote=readSnapshot(await ref.get());
      const action=ProgressionSnapshots.transition({local,remote,baseId:meta.baseId||null});
      if(action==='conflict'||action==='invalid')return cloudConflict(local,remote);
      if(action==='download'){
        if (local.json!==deviceSnapshot)return cloudConflict(checkpoint(deviceSnapshot),remote);
        if (replaceAccount(JSON.parse(remote.json))) pinCloud(remote,remote.id);
        return;
      }
      if(action==='upload'){
        const child=ProgressionSnapshots.descendant(local,remote);
        await Cloud.archive(child.id).set(child);
        Cloud.flight=ref.set(child);
        await Cloud.flight;
        const verified=readSnapshot(await ref.get());
        if(verified?.id!==local.id)return cloudConflict(local,verified);
      }
      pinCloud(local,local.id);
      Cloud.state='account';
    } catch (_) {
      Cloud.state='device';
      Cloud.dirty=true;
    } finally {
      Cloud.busy=false; Cloud.flight=null;
      if (Cloud.dirty && !Cloud.conflict) Cloud.timer=setTimeout(flush,5000);
    }
  }
  async function flushDeletion(){clearTimeout(Cloud.timer);await flush();if(Cloud.dirty&&Cloud.ref){clearTimeout(Cloud.timer);await flush();}}
  async function cloudInit() {
    if(PracticeBoot.active)return;
    const check = promise => new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Account check timed out')),10000);
      Promise.resolve(promise).then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});
    });
    try {
      if (!window.claude?.use || loadError) return;
      const [db,user]=await check(Promise.all([window.claude.use('db'),window.claude.use('user')]));
      const id=await check(user?.id());
      if(!db||!id)return;
      const path='data/users/'+id+'/';
      const ref=db.doc(path+ProgressionSnapshots.CLOUD_DOCUMENT);
      const remote=readSnapshot(await check(ref.get()));
      Cloud.ref=ref;
      Cloud.archive=checkpointId=>db.doc(path+ProgressionSnapshots.CLOUD_DOCUMENT+'-'+checkpointId);
      if(remote && !deviceSnapshot){
        if(replaceAccount(JSON.parse(remote.json)))pinCloud(remote,remote.id);
      }else if(deviceSnapshot){Cloud.dirty=true;await flush();}
      Cloud.state='account';
    } catch (_) { Cloud.state='device'; }
  }

  const RPG = Progression.skills;
  const PATHS = [{ id: 'warrior', name: 'Warrior', sk: { swords: 40, healing: 30 } }, { id: 'thief', name: 'Thief', sk: { fencing: 30, stealing: 25, hiding: 15 } }, { id: 'crafter', name: 'Crafter', sk: { smith: 40, carpentry: 30 } }, { id: 'mage', name: 'Mage', sk: { magery: 40, alchemy: 30 } }];
  const WEAP = BattleRules.WEAPONS;
  const CAP = Progression.CAP, skCap = id => Progression.skillCap(S,id), gainBoost = () => (S.boost || 0) > Date.now(), rv = id => S.sk[id] || 0, rpgName = id => (RPG.find(x => x[0] === id) || [id,id])[1];
  const total = () => Progression.total(S);
  const maxHp = () => Progression.maxHp(S);
  const maxStamina = () => Progression.maxStamina(S);
  const safeRecovery = () => !rankedBout && !F?.ent && !activePursuit();
  const castingCost = c => EquipmentRules.castCost(Progression.castCost(c),bonus('focus'));
  function mountContext(){return {outdoors:sceneUp&&Scene.outdoors(),indoors:sceneUp&&!Scene.outdoors(),dungeon:sceneUp&&Scene.inDungeon(),ship:sceneUp&&(Scene.inShip()||!!Scene.piloting()),combat:!!F||!!Q||!!DU||!!activePursuit()};}
  function mounted(){return !!((S.horse?.mounted||farmRider())&&Mounts.canRide(mountContext()));}
  function mountToggle(){const farmAnimal=farmRider();if(farmAnimal){farmCommit(()=>{farmRider().rider=null;return true;});render();return toast('Your animal returns to its stall.');}const result=Mounts.toggle(S.horse,mountContext());if(!result.ok)return toast(result.reason==='horse'?'Buy a horse from a stable first.':'You can mount outdoors after leaving danger.');S.horse=result.state;Sneaking.reveal(CONCEAL);if(S.horse.mounted)MountView.preload(true,S.horse?.breed);save();render();toast(S.horse.mounted?'You mount your horse.':'You dismount.');}
  const liveService=kind=>!!CE&&CE.kind===kind&&Scene.ents().includes(CE)&&Math.abs(Scene.pos()[0]-CE.x)+Math.abs(Scene.pos()[1]-CE.y)<=1;
  function buyHorse(){if(!liveService('stablekeep'))return toast('Walk up to the stablekeeper.');const result=Mounts.buy(S.horse,S.gold,$('#stable-horse-breed')?.value);if(!result.ok)return toast(result.reason==='owned'?'You already own a horse.':'You need '+Mounts.PRICE+' gold.');S.horse=result.state;S.gold=result.gold;MountView.preload(true,S.horse?.breed);save();renderHud();SH.stablekeep(CE);toast('Your riding horse is ready. Mount from the Stats tab in Skills.');}
  function equipmentTree(value,seen=new WeakSet()){
    if(!value||typeof value!=='object'||seen.has(value))return value;seen.add(value);
    if(value.slot&&value.stats)Object.assign(value,EquipmentRules.migrate(value));
    for(const child of Object.values(value))if(child&&typeof child==='object')equipmentTree(child,seen);
    return value;
  }
  const activePursuit=()=>sceneUp&&Scene.find(e=>!e.dead&&(e.combat?.phase==='chase'||e.chase>0||e.engaged));
  const heal = (n, quiet) => { const b = S.hp; S.hp = Math.max(0, Math.min(maxHp(), Math.round(S.hp + n))); if (!quiet && S.hp > b && typeof Scene !== 'undefined') Scene.FX.heal(); return S.hp - b; };
  const diffOf = (t, elite, boss) => Math.min(100, (t - 1) * 12 + 8 + (elite ? 8 : 0) + (boss ? 14 : 0));
  const bestWeapon = () => Object.keys(WEAP).reduce((a, b) => rv(b) > rv(a) ? b : a, 'swords');
  const mkFoe = (t, diff, mult, boss) => { const hp = BattleRules.health(t, mult, boss); return { hp, max: hp, diff, swings: boss ? 3 : 2 }; };
  // the roll: skill against difficulty sets the base chance, then the grade of the query scales it
  function odds(skill, diff, grade, share) {
    return BattleRules.gradedOdds(skill,diff,grade,share);
  }
  function gain(id, diff, quality, support = false) { return Progression.gain(S,id,diff,quality,{random:rnd,learn:learnPct(),study:gainBoost(),rest:(S.rest||0)>now(),attributes:!support}); }
  const progressionView = () => S?.progression ? CharacterLevels.view(S) : null;
  const progressionContext = actor => ({ actorId: actor.uid, worldId: A.world, inventoryRevision: actor.rev });
  function experience(actor, options) {
    if (!actor?.progression) return 0;
    const before = CharacterLevels.view(actor);
    const time = now();
    const gearLearn = actor === S ? learnPct() : new Set(Object.values(actor.eq || {})).size
      ? [...new Set(Object.values(actor.eq || {}))].reduce((sum,id)=>sum+(actor.inv.find(item=>item.id===id)?.stats?.learn||0),0)
      : 0;
    const stream = options.stream || options.source;
    const owner=options.opportunity;
    const sequenceKey=options.source+":"+stream;
    const next = owner?.progressionSequences?.[sequenceKey] || (actor.xpSequences?.[sequenceKey] || 0) + 1;
    if(owner)(owner.progressionSequences ||= {})[sequenceKey]=next;
    const advance = CharacterLevels.apply(actor, {
      type:'award-xp', ...options, stream, sequence:next, ...progressionContext(actor),
      bonuses:{ learn:gearLearn, study:actor.boost>time||actor.ecologyStudyUntil>time, rested:actor.rest>time },
    });
    if (!advance.ok) return 0;
    Object.assign(actor, advance.delta);
    (actor.xpSequences ||= {})[sequenceKey] = Math.max(actor.xpSequences[sequenceKey]||0,next);
    const after = CharacterLevels.view(actor), amount = after.xp - before.xp;
    // Awards can settle while their effects are deferred or another character is active.
    if(amount>0 && before.level===1 && after.level>1 && !actor.seen?.firstLevelCue){
      actor.seen={...actor.seen,firstLevelCue:'pending'};
    }
    if(actor===S && amount>0 && options.notify!==false)showExperience(before,after,amount,options.source);
    return amount;
  }
  function showExperience(before,after,amount,source) {
    if(sceneUp&&sceneOwner===S){
      if(source==='kill')Scene.FX.killXP(amount);
      else Scene.FX.hit('me','+'+amount+' XP','#ffe9a0');
    }
    if(source==='story')toast('First Trial reward · +'+amount+' XP');
    if(after.level<=before.level)return;
    const summary=['Level '+after.level,'+'+(after.skill.entitlement-before.skill.entitlement)+' skill','+'+(after.stat.entitlement-before.stat.entitlement)+' attribute'];
    if(after.skill.levelCeiling>before.skill.levelCeiling)summary.push('Skill ceiling '+after.skill.levelCeiling);
    if(after.stat.ceiling>before.stat.ceiling)summary.push('Attribute ceiling '+after.stat.ceiling);
    const equipment=[20,32].findLast(level=>before.level<level&&level<=after.level);
    if(equipment)summary.push(equipment===20?'Tier VI and VII equipment':'Tier VIII equipment');
    toast(summary.join(' · '));
  }
  const equipmentRequirement = item => AdvancementRewards.equipLevel(item,EquipmentRules.materialOf(item));
  function clampEquipment(actor) {
    if (!actor.progression) return;
    const level = CharacterLevels.view(actor).level;
    for (const [slot,id] of Object.entries(actor.eq || {})) {
      if (equipmentRequirement(actor.inv.find(item=>item.id===id)) > level) delete actor.eq[slot];
    }
  }
  function supportGains(ids,diff,q,list) { for(const id of ids) {const g=gain(id,diff,q*.35,true);if(g)list.push(g);} }
  const rankName = () => { if(!isMain())return 'Adventurer'; const m = Object.keys(S.boss).length; return S.won ? 'Winner of the Trials' : m ? `Tallyport’s champion · ${m} mark${m > 1 ? 's' : ''}` : S.tut<3?'New arrival':'Tallyport’s candidate'; };
  // SQL concepts are still tracked underneath: they decide which query patterns come back
  const sk = id => S.skills[id] || (S.skills[id] = { v: 0, t: 0, n: 0 });
  const rusty = id => { const s = S.skills[id]; return !!s && s.v >= 10 && now() - s.t > 20 * 3600e3; };
  const skTitle = v => v >= 120 ? 'Legendary' : v >= 115 ? 'Elder' : v >= 110 ? 'Grandmaster+' : v >= 100 ? 'Grandmaster' : v >= 90 ? 'Master' : v >= 80 ? 'Adept' : v >= 70 ? 'Expert' : v >= 60 ? 'Journeyman' : v >= 50 ? 'Apprentice' : v >= 40 ? 'Novice' : v >= 30 ? 'Neophyte' : v > 0 ? 'Initiate' : 'Untrained';
  // Retain the pre-progression scroll catalog for legacy rules. Current XP boosts use AdvancementRewards.
  const pscrName = x => `Power scroll: ${rpgName(x.id)} ${x.cap}`;
  function makePscr(t) { const top = RPG.map(x => x[0]).sort((a, b) => rv(b) - rv(a)).slice(0, 3), cap = t >= 8 ? (rnd() < .15 ? 120 : 115) : t === 7 ? 110 : t === 6 ? (rnd() < .3 ? 110 : 105) : 105; return { id: pick(top), cap }; }
  // the dojo masters teach the basics of any skill, for a fee that climbs with every point
  const TRAIN_CAP = 45;
  function trainCost(id,n) {const t=Progression.training(S,id,n);return {c:t.cost,to:t.to,add:t.add};}
  function trainSheet() {
    if(!Scene.inHall())return toast('Visit a dojo for advancement items.');
    const pending=(S.pendingAdvanceItems||[]).filter(entry=>entry.region===here());
    const claims=pending.map(entry=>'<li class="good"><div>'+esc(entry.item.name)+weightMeta(gearMassRef(entry.item))+'</div><button class="btn sm" data-a="advancementclaim" data-id="'+esc(entry.item.id)+'">Claim</button></li>').join('');
    const row=(kind,tier,label,skill='')=>'<li class="good"><div><b>'+esc(label)+'</b><small>'+AdvancementRewards.price(kind,tier)+' gold</small>'+
      weightMeta(gearMassRef(AdvancementRewards.item(kind,{id:'preview',tier,skill})))+'</div><button class="btn sm" data-a="advancementbuy" data-kind="'+kind+'" data-tier="'+tier+'" data-skill="'+esc(skill)+'">Buy</button></li>';
    sheet('<h2>Dojo advancement</h2><button class="btn quiet" data-a="ordersboard">Advancement orders</button><p>'+S.gold+' gold in your purse</p><ul class="goods">'+claims+
      row('retrain',1,'Retraining Scroll')+row('combined',1,'Combined Skill-Cap Tome')+
      [1,2,3,4].map(tier=>row('level',tier,'Level-Cap Tome · '+(50+5*tier))).join('')+'</ul>'+
      '<details><summary>Individual power scrolls</summary>'+RPG.filter(([id])=>!['farming','harvesting','taming'].includes(id)).map(([id,name])=>'<details><summary>'+esc(name)+'</summary><ul class="goods">'+[1,2,3,4].map(tier=>row('mastery',tier,(100+5*tier)+' '+name,id)).join('')+'</ul></details>').join('')+'</details>');
  }
  const advancementOperations = { combined:'consume-combined', mastery:'consume-skill-scroll', level:'unlock-cap' };
  function safeDevelopment() {
    if (!S.progression || staleDevice() || activePursuit()) return false;
    if (F?.live && F.st==='after' && !F.over && !Combat.active()) retireLiveFight();
    return !F && !Q && !rankedBout;
  }
  function developmentReason(result) {
    const messages={'insufficient-gold':'You need more gold.', 'combined-tome-headroom':'Your budget has room for fewer than ten points.', 'level-cap-early':'Reach your current cap first.', 'cap-tier-order':'Read the next cap tome in order.', 'skill-scroll-tier-order':'Study the next scroll for this skill first.', 'skill-scroll-cap-locked':'Raise your character level cap before studying this scroll.', 'insufficient-charge':'That scroll has fewer remaining charges.', 'retrain-mode-locked':'This scroll already has a different mode.'};
    return messages[result.code] || 'Those points or items are not available.';
  }
  function developmentContext(op) {
    const context=progressionContext(S);
    // Point-only changes use the progression revision. Ordinary saves still advance S.rev.
    if(op.type==='allocate'||(op.type==='reclaim'&&!op.item))context.inventoryRevision=0;
    return context;
  }
  function applyDevelopment(op) {
    if (!safeDevelopment()) return toast('Find safety before changing your character.');
    const old = structuredClone(slotOut(S)), rev = A.rev, at = A.at, oldSlot = A.slots[A.cur];
    const request={...op,context:developmentContext(op)};
    const quote=CharacterLevels.quote(S,request);
    if(!quote.ok)return toast(developmentReason(quote));
    const result=CharacterLevels.apply(S,{...request,quoteToken:op.quoteToken??quote.quoteToken});
    if (!result.ok) return toast(developmentReason(result));
    const transaction = result.transaction;
    if (transaction) {
      const spend = transaction.goldDebit || 0;
      if (spend > S.gold || (transaction.addItem && S.inv.length>=60)) return toast('Check your purse and bag.');
      if (op.item && op.type!=='purchase' && transaction.removeItem && !itemById(op.item.id)) return toast('That item is no longer in your bag.');
      S.gold -= spend;
      if (op.item && op.type!=='purchase' && transaction.removeItem) S.inv=S.inv.filter(it=>it.id!==op.item.id);
      if (transaction.addItem) S.inv.push(transaction.addItem);
    }
    Object.assign(S,result.delta);
    if(op.type==='allocate' && S.seen?.firstLevelCue && !S.seen.firstPointInvested){
      S.seen={...S.seen,firstPointInvested:true};
    }
    clampEquipment(S);
    Progression.normalize(S);
    if (!save()) {
      for (const key of Object.keys(S)) if (key!=='homes' && key!=='codex' && !Object.hasOwn(old,key)) delete S[key];
      Object.assign(S,old);
      A.rev=rev; A.at=at; A.slots[A.cur]=oldSlot;
      return toast('The save failed. Your points and items are available to try again.');
    }
    render();
    return result;
  }
  function advancementItemSheet(it) {
    const info=it.advancement;
    const quote=info.kind==='retrain'?null:DevelopmentPresentation.tome(S,{item:it,context:progressionContext(S)});
    const extra=info.kind==='combined'?'<dl class="tome-allowance"><dt>Current allowance</dt><dd>'+quote.current+
      '</dd><dt>After reading</dt><dd>'+quote.proposed+'</dd><dt>Maximum allowance</dt><dd>'+quote.ceiling+
      '</dd></dl>':info.kind==='retrain'?'<p>Reclaim up to ten skill points or up to two attribute points. The first use sets its mode.</p>':
      info.kind==='level'?'<p>Level cap '+quote.capBefore+' → '+quote.capAfter+'</p>':
      '<p>Raises the potential for '+esc(rpgName(info.skill))+'.</p>';
    const reason=quote?.reason?'<p id="advancement-item-reason">'+esc(quote.reason)+'</p>':'';
    sheet(weightDetail(gearMassRef(it))+extra+reason+'<button class="btn solid" data-a="advancementuse" data-id="'+esc(it.id)+
      '"'+(quote?.ok===false?' disabled aria-describedby="advancement-item-reason"':'')+'>'+
      (info.kind==='retrain'?'Choose points':'Read')+'</button>',{layout:'inventory',title:it.name});
  }
  let pendingAdvance = null;
  function advancementUse(d) {
    if (!safeDevelopment()) return toast('Find safety before using an advancement item.');
    const it=itemById(d.id);
    if (!it?.advancement) return;
    const info=it.advancement;
    if (info.kind==='retrain') return progressionPanel(it.id);
    const op={type:advancementOperations[info.kind],item:it,context:progressionContext(S)};
    const quote=CharacterLevels.quote(S,op);
    if (!quote.ok) return toast(developmentReason(quote));
    if (quote.requiresConfirmation && !(d.confirm==='1' && pendingAdvance?.id===it.id && pendingAdvance.quoteToken===quote.quoteToken)) {
      pendingAdvance={id:it.id,quoteToken:quote.quoteToken};
      const projected=quote.receipt.futureOrdinaryReplaced;
      sheet('<h2>Use this tome now?</h2><p>It adds ten points now. By level 70, your early tome purchases will replace '+projected+' ordinary points. The total stays at or below 700.</p><button class="btn solid" data-a="advancementuse" data-id="'+esc(it.id)+'" data-confirm="1">Read tome</button><button class="btn quiet" data-a="closesheet">Keep tome</button>');
      return;
    }
    pendingAdvance=null;
    if (applyDevelopment({...op,quoteToken:quote.quoteToken,confirmEarlyCap:d.confirm==='1'})) progressionPanel();
  }
  function advancementBuy(d) {
    if(!safeDevelopment() || !Scene.inHall()) return toast('Visit a dojo to buy advancement items.');
    const item=AdvancementRewards.item(d.kind,{id:'i'+rid(),tier:+d.tier||1,skill:d.skill,skillName:rpgName(d.skill)});
    if(!item || (d.kind==='mastery' && !RPG.some(([id])=>id===d.skill))) return;
    if(applyDevelopment({type:'purchase',item,gold:S.gold})) trainSheet();
  }
  let pendingPointChange=null;
  function batchDevelopment(d) {
    if(!safeDevelopment())return toast('Find safety before spending points.');
    const stat=d.stat==='1', rows=stat?STAT_ROWS:RPG, view=progressionView(), bag=stat?S.attr:S.sk;
    const fields=rows.map(([id,name])=>{
      const value=bag[id]||0, cap=stat?view.stat.ceiling:view.skill.caps[id];
      const limit=d.reclaim?value-(stat?10:0):cap-value;
      return limit>0?'<label>'+esc(name)+' <small>'+value+' / '+cap+'</small><input type="number" min="0" max="'+limit+'" step="1" inputmode="numeric" data-point-rank="'+id+'" aria-label="'+esc(name)+'"></label>':'';
    }).join('');
    sheet('<h2>'+(d.reclaim?'Reclaim points':'Invest points')+'</h2><div class="development-inputs">'+fields+'</div><button class="btn solid" data-a="progressadjust" data-batch="1" data-stat="'+(stat?1:0)+'" data-reclaim="'+esc(d.reclaim||'')+'">Review changes</button>');
  }
  function progressAdjust(d, draftValues) {
    if (!safeDevelopment()) return toast('Find safety before spending points.');
    const stat=d.stat==='1', box=$('#progress-count');
    const values=draftValues || (d.batch==='1'?Array.from(document.querySelectorAll('#sheet [data-point-rank]'))
      .map(input=>[input.dataset.pointRank,Number(input.value)]).filter(([,value])=>value!==0):[[d.id,Number(box?.value)]]);
    if(!values.length||values.some(([,count])=>!Number.isSafeInteger(count)||count<1))return toast('Choose whole numbers of points.');
    const op={type:d.reclaim?'reclaim':'allocate',[stat?'stats':'skills']:Object.fromEntries(values)};
    if(d.reclaim){
      const item=itemById(d.reclaim);
      if(item?.advancement?.kind==='retrain')op.item=item;
      else op.chargeId=d.reclaim;
    }
    const request={...op,context:developmentContext(op)};
    const quote=CharacterLevels.quote(S,request);
    if(!quote.ok)return toast(developmentReason(quote));
    const projected={...S,...quote.delta};
    const rows=[['Health',Progression.maxHp],['Stamina',Progression.maxStamina],['Mana',Progression.maxMana]];
    const effects=rows.filter(([,get])=>get(S)!==get(projected)).map(([name,get])=>name+' '+get(S)+' → '+get(projected));
    for(const move of Techniques.catalog.filter(move=>S.techniques?.learned?.[move.id])){
      const before=Techniques.skillProgress(S,move).met, after=Techniques.skillProgress(projected,move).met;
      if(before!==after)effects.push(move.name+(after?' becomes available':' needs a higher skill rank'));
    }
    if(d.reclaim)effects.push(quote.receipt.remaining+' retraining points remain'+(quote.transaction?.removeItem?' · This uses the scroll':''));
    const changes=values.map(([id,count])=>{
      const name=(stat?STAT_ROWS:RPG).find(row=>row[0]===id)?.[1]||id;
      return (d.reclaim?'Reclaim ':'Invest ')+count+' in '+name;
    });
    pendingPointChange={actor:S,world:A.world,operation:op,token:quote.quoteToken};
    sheet('<h2>Review point changes</h2><ul class="tale plain">'+[...changes,...effects].map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul><button class="btn solid" data-a="confirmprogress">Confirm</button><button class="btn quiet" data-a="progression">Cancel</button>');
  }
  let pointDraft=null,pointMode='skills';
  function pointDraftState(stat) {
    if(pointDraft?.actor!==S||pointDraft.world!==A.world)return {};
    return pointDraft.changes[stat?'stats':'skills']||{};
  }
  function stagePoints(d) {
    if(!safeDevelopment())return toast('Find safety before spending points.');
    const stat=d.stat==='1', kind=stat?'stats':'skills';
    if(!(stat?STAT_ROWS:RPG).some(([id])=>id===d.id))return;
    const values={...pointDraftState(stat)};
    const count=(values[d.id]||0)+Number(d.step);
    if(!Number.isSafeInteger(count)||count<0)return;
    if(count)values[d.id]=count;
    else delete values[d.id];
    const op={type:'allocate',[kind]:values};
    if(Object.keys(values).length){
      const quote=CharacterLevels.quote(S,{...op,context:developmentContext(op)});
      if(!quote.ok)return toast(developmentReason(quote));
    }
    const changes=pointDraft?.actor===S&&pointDraft.world===A.world?pointDraft.changes:{};
    pointDraft={actor:S,world:A.world,changes:{...changes,[kind]:values}};
    refreshPointDraft(stat,d.id,d.step);
  }
  function refreshPointDraft(stat,id,step) {
    const card=$('.sheet-card'), scroll=card.scrollTop;
    progressionPanel();
    card.scrollTop=scroll;
    const row=id && [...card.querySelectorAll('[data-point-row]')].find(node=>node.dataset.pointRow===id);
    const control=row && (row.querySelector('[data-step="'+step+'"]:enabled') ||
      row.querySelector('[data-a="progressdetail"]'));
    (control || card.querySelector('[data-stat="'+(stat?1:0)+'"][data-step="1"]:enabled'))?.focus({preventScroll:true});
  }
  function pointDraftControls(stat, values) {
    const staged=Object.values(values).reduce((sum,count)=>sum+count,0);
    if(!staged)return '';
    const flag=stat?1:0;
    return '<div class="point-draft-footer"><button class="btn quiet" data-a="resetpointdraft" data-stat="'+flag+
      '">Reset</button><button class="btn solid" data-a="applypointdraft" data-stat="'+flag+'">Apply</button></div>';
  }
  function progressionPanel(draft='') {
    const p=progressionView();
    if (!p?.ok) return;
    if(firstLevelCueOwner===S){
      firstLevelCueOwner=null;
      $('.hud-level')?.classList.remove('first-level-cue');
    }
    const firstPoints=S.seen?.firstLevelCue && !S.seen.firstPointInvested && (p.skill.unspent || p.stat.unspent);
    const xp=p.xpToNext>0?p.xpToNext+' XP to the next level':'At your current cap · XP resumes when you raise it';
    const retraining=S.progression.retraining || {};
    const charges=[...(S.progression.correctionRemaining?[['creation','Starting correction · '+S.progression.correctionRemaining+' skill points']]:[]),
      ...S.inv.filter(item=>item.advancement?.kind==='retrain').map(item=>[item.id,item.name]),
      ...Object.entries(retraining).map(([id,record])=>[id,'Retraining · '+record.remaining+' '+record.mode+' points'])];
    const selected=draft?charges.find(([id])=>id===draft):null;
    const scroll=selected&&itemById(selected[0]);
    const retrain=selected?DevelopmentPresentation.points(S,{mode:pointMode,retrain:scroll?{item:scroll}:{chargeId:selected[0]}}):null;
    const batch=isStat=>'<button class="btn quiet" data-a="progressbatch" data-stat="'+(isStat?1:0)+'" data-reclaim="'+esc(selected?.[0]||'')+'">'+(selected?'Reclaim from several':'Invest in several')+'</button>';
    const group=(list,isStat)=>{
      const flag=isStat?1:0;
      const values=pointDraftState(isStat), budget=isStat?p.stat:p.skill;
      const staged=Object.values(values).reduce((sum,count)=>sum+count,0);
      const rows=list.map(([id,label])=>{
        const value=(isStat?S.attr:S.sk)[id]||0, pending=values[id]||0;
        const ceiling=isStat?budget.ceiling:budget.caps[id];
        const detail='<button class="point-row-detail" data-a="progressdetail" data-stat="'+flag+'" data-id="'+id+
          '" data-reclaim="'+esc(selected?.[0]||'')+'">'+esc(label)+' · '+value+(pending?' → '+(value+pending):'')+'</button>';
        const step=(amount,mark,verb,disabled)=>'<button class="point-row-step" data-a="stagepoints" data-stat="'+flag+
          '" data-id="'+id+'" data-step="'+amount+'" aria-label="'+verb+' '+esc(label)+'"'+(disabled?' disabled':'')+'>'+mark+'</button>';
        return '<li data-point-row="'+id+'">'+detail+
          (selected?'':step(-1,'−','Undo point in',!pending)+step(1,'+','Add point to',staged>=budget.unspent||value+pending>=ceiling))+'</li>';
      }).join('');
      return (selected?batch(isStat):'')+'<ul class="point-draft-list">'+rows+'</ul>';
    };
    const stat=pointMode==='stats', budget=stat?p.stat:p.skill, values=pointDraftState(stat);
    const remaining=budget.unspent-Object.values(values).reduce((sum,count)=>sum+count,0);
    const panelTabs='<div class="compact-tabs" role="group" aria-label="Point allocation">'+
      [['skills','Skills'],['stats','Attributes']].map(([id,label])=>`<button data-a="pointmode" data-id="${id}" data-reclaim="${esc(draft)}" aria-pressed="${id===pointMode}">${label}</button>`).join('')+'</div>';
    const count=selected?'':`<div class="point-budget"><output data-point-budget data-has-points="${remaining>0}" aria-live="polite">${remaining} unspent ${stat?'attribute':'skill'} ${remaining===1?'point':'points'}</output>
      ${pointDraftControls(stat,values)}</div>`;
    const rows=stat?group(STAT_ROWS,true):
      '<div class="point-groups">'+SKILL_GROUPS.map(([heading,ids])=>'<section><h3>'+esc(heading)+'</h3>'+
        group(RPG.filter(([id])=>ids.includes(id)),false)+'</section>').join('')+'</div>';
    sheet('<div class="point-budget-header">'+panelTabs+count+'</div><p class="point-level">Level '+p.level+' · cap '+p.unlockedCap+' / 70 · '+esc(xp)+'</p>'+
      (firstPoints && !selected?'<p>Add points, then choose Apply to review your changes.</p>':'')+
      (selected?'<p>'+esc(selected[1])+' · '+(retrain.lockedMode&&retrain.lockedMode!==pointMode?
        esc(retrain.reason):retrain.chargeBefore+' points available')+'</p><button class="btn quiet" data-a="progression">Cancel retraining</button>':charges.length?'<details class="point-retrain"><summary>Retrain</summary><ul>'+
        charges.map(([id,name])=>'<li><button class="btn quiet" data-a="progression" data-id="'+esc(id)+'">'+esc(name)+'</button></li>').join('')+'</ul></details>':'')+
      rows,{layout:'character',title:selected?'Retrain points':'Character development'});
  }
  function scrollsHTML() {
    const minutes=until=>Math.max(0,Math.ceil(((until||0)-now())/60000));
    const study=minutes(Math.max(S.boost||0,S.ecologyStudyUntil||0)), rest=minutes(S.rest);
    return '<h3>XP bonuses</h3><p>Equipment '+(Math.min(10,learnPct()/4))+'% · up to 12.5% total</p>'+
      (study?'<p>Study +2.5% · '+study+' min remaining</p>':'')+
      (rest?'<p>Rested +2.5% · '+rest+' min remaining</p>':'')+
      (S.gscr?'<button class="btn" data-a="reads">Read Scroll of Study · '+S.gscr+' available</button>':'');
  }
  const skName = id => SKILLS.find(s => s.id === id).name;
  const unlocked = r => !!S.been[r];
  const maxRegion = () => Math.max(1, ...Object.keys(S.been).map(Number));
  const region = r => REGIONS[r - 1];
  const itemById = id => S.inv.find(i => i.id === id);
  const gearById = id => {
    const rod=ReidLessons.rodItem(S);
    return rod?.id===id ? rod : itemById(id);
  };
  const bagGear = () => S.professionInventory?.kits?.fishing?S.inv:S.inv.concat(ReidLessons.rodItem(S) || []);
  const rodCastLocksWeapon = slot => slot==='weapon' && ReidLessons.hasEquippedRod(S) && castRuntime?.blocking();
  const GIFTB = { gold: ['gold', 10], luck: ['luck', 10], xp: ['xp', 10], learn: ['learn', 15], def: ['def', 8] };
  const legacyGifts = {gold:'t1', luck:'t2', xp:'t3', learn:'t4', def:'t5', mend:'t6', run:'t7', eye:'t8', flee:'t9', body:'t10', hint:'t11', home:'t12'};
  const gift = k => !!S.tw?.[legacyGifts[k]];
  const bonus = k => Object.values(S.eq).reduce((a, id) => { const it = itemById(id); return a + (it && it.stats[k] || 0); }, 0) + Object.keys(GIFTB).reduce((a, g) => a + (GIFTB[g][0] === k && gift(g) ? GIFTB[g][1] : 0), 0);
  const luck = () => bonus('luck') + Math.min(S.streak, 10) * 3;
  const learnPct = () => bonus('learn');
  const doneIn = r => CONTRACTS.filter(c => c.r === r && S.done[c.id]).length;

  /* ---------- gear: weapons tied to a combat skill, armor and shields, rings and charms, and named relics ---------- */
  const SLOTS = ['weapon', 'shield', 'head', 'armor', 'hands', 'feet', 'cloak', 'ring', 'charm', 'relic'], RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'], GRADE = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 3 };
  const WN = { swords: ['Iron Sword', 'Steel Sword', 'Silvered Blade', 'Gilded Longsword'], fencing: ['Iron Rapier', 'Steel Rapier', 'Silvered Rapier', 'Gilded Rapier'], archery: ['Short Bow', 'Long Bow', 'Silvered Bow', 'Gilded Bow'], magery: ['Oak Staff', 'Ash Staff', 'Silvered Staff', 'Gilded Staff'] };
  const GN = { armor: ['Leather Jerkin', 'Chain Shirt', 'Plate Cuirass', 'Knight’s Plate'], shield: ['Wooden Shield', 'Iron Shield', 'Kite Shield', 'Tower Shield'], ring: ['Garnet Ring', 'Sapphire Ring', 'Emerald Ring', 'Moonstone Ring'], charm: ['Sun Amulet', 'Star Amulet', 'Leaf Amulet', 'Moon Amulet'] };
  const SUF = { gold: 'of the Purse', learn: 'of Study', luck: 'of Fortune' }, PRE = { common: '', uncommon: 'Fine ', rare: 'Superior ', epic: 'Exquisite ', legendary: 'Mythic ' };
  // weapons you can find: art index (hb/wx), the skill it counts for, how it is carried and swung, the lowest grade it turns up at, its icon
  const WV = [{ v: 0, n: 'Short Sword', w: 'swords', k: 'sword', s: 'swing', g: 0 }, { v: 1, n: 'Longsword', w: 'swords', k: 'sword', s: 'swing', g: 1 }, { v: 2, n: 'Greatsword', w: 'swords', k: 'long', s: 'swing', g: 2, ic: 'hq28' },
    { v: 3, n: 'Broad Axe', w: 'swords', k: 'sword', s: 'swing', g: 0 }, { v: 4, n: 'Battle Axe', w: 'swords', k: 'long', s: 'swing', g: 2, ic: 'hq26' }, { v: 5, n: 'Flanged Mace', w: 'swords', k: 'sword', s: 'swing', g: 1 }, { v: 6, n: 'War Hammer', w: 'swords', k: 'long', s: 'swing', g: 2, ic: 'hq25' },
    { v: 14, n: 'Dagger', w: 'fencing', k: 'dagger', s: 'thrust', g: 0 }, { v: 15, n: 'Curved Blade', w: 'fencing', k: 'sword', s: 'swing', g: 1, ic: 'hq30' }, { v: 16, n: 'Throwing Knives', w: 'fencing', k: 'dagger', s: 'thrust', g: 1, ic: 'hq29' }, { v: 7, n: 'Spear', w: 'fencing', k: 'long', s: 'thrust', g: 2, ic: 'hq27' },
    { v: 28, n: 'Watchman’s Arming Sword', w: 'swords', k: 'sword', s: 'swing', g: 0 },
    { v: 29, n: 'Lantern Court Rapier', w: 'fencing', k: 'sword', s: 'thrust', g: 1 },
    { v: 30, n: 'Orchard Falchion', w: 'swords', k: 'sword', s: 'swing', g: 1 },
    { v: 31, n: 'Beacon Halberd', w: 'fencing', k: 'long', s: 'thrust', g: 2 },
    { v: 25, n: 'Short Bow', w: 'archery', k: 'bow', s: 'thrust', g: 0 }, { v: 26, n: 'Longbow', w: 'archery', k: 'bow', s: 'thrust', g: 1 }, { v: 27, n: 'Crossbow', w: 'archery', k: 'bow', s: 'thrust', g: 2 },
    { v: 9, n: 'Oak Staff', w: 'magery', k: 'staff', s: 'cast', g: 0 }, { v: 8, n: 'Quarterstaff', w: 'magery', k: 'staff', s: 'swing', g: 0 }, { v: 13, n: 'Wand', w: 'magery', k: 'dagger', s: 'cast', g: 1 }, { v: 11, n: 'Bone Staff', w: 'magery', k: 'staff', s: 'cast', g: 1, ic: 'hq22' },
    { v: 10, n: 'Crystal Staff', w: 'magery', k: 'staff', s: 'cast', g: 2, ic: 'hq23' }, { v: 12, n: 'Iron Staff', w: 'magery', k: 'staff', s: 'cast', g: 2, ic: 'hq24' }];
  const MATW = { swords: ['Iron', 'Steel', 'Silvered', 'Gilded'], fencing: ['Iron', 'Steel', 'Silvered', 'Gilded'], archery: ['Ash', 'Yew', 'Silvered', 'Gilded'], magery: ['', 'Carved', 'Runed', 'Gilded'] };
  // the new slots: names by grade, with the head gear and icon each name shows
  const GEAR = { head: [['Leather Cap', 'Cloth Hood', 'Wizard’s Hat'], ['Mail Coif', 'Cloth Hood', 'Wizard’s Hat'], ['Steel Helm', 'Silver Circlet'], ['Gilded Helm', 'Gilded Circlet']],
    hands: [['Leather Gloves'], ['Leather Gloves', 'Plated Gauntlets'], ['Plated Gauntlets'], ['Gilded Gauntlets']], feet: [['Leather Boots'], ['Riding Boots'], ['Steel Sabatons'], ['Gilded Sabatons']], cloak: [['Wool Cloak'], ['Travelling Cloak'], ['Silk Cloak'], ['Royal Cloak']] };
  const HATK = n => /Wizard/.test(n) ? 4 : /Hood/.test(n) ? 3 : /Circlet/.test(n) ? 5 : /Coif/.test(n) ? 1 : /Helm/.test(n) ? 2 : /Cap/.test(n) ? 0 : -1;
  const GEARIC = n => 'hq' + ({ 'Leather Cap': 1, 'Mail Coif': 2, 'Steel Helm': 3, 'Gilded Helm': 3, 'Cloth Hood': 4, 'Wizard’s Hat': 5, 'Silver Circlet': 6, 'Gilded Circlet': 6, 'Leather Gloves': 7, 'Thief’s Gloves': 8, 'Plated Gauntlets': 9, 'Gilded Gauntlets': 9, 'Leather Boots': 10, 'Riding Boots': 10, 'Steel Sabatons': 11, 'Gilded Sabatons': 11, 'Glass Orb': 20, 'Spellbook': 19 }[n] || 12);
  function makeItem(rarity, tier, slot, w, options={}) {
    const random = options.random ?? rnd;
    const choose = options.random ? choices => choices[Math.floor(random() * choices.length)] : pick;
    const integer = options.random ? (min,max) => min + Math.floor(random() * (max - min + 1)) : rint;
    slot = slot || choose(['weapon', 'weapon', 'armor', 'shield', 'ring', 'charm', 'head', 'hands', 'feet', 'cloak']); const ri = RAR.indexOf(rarity), g = GRADE[rarity], it = { id: options.id ?? ('i' + rid()), slot, rarity, tier, stats: {} };
    if (slot === 'weapon') { it.w = w || choose(Object.keys(WEAP)); it.stats.dmg = [6, 12, 20, 30, 42][ri] + tier * 2 + integer(0, 3); const V = choose(WV.filter(x => x.w === it.w && x.g <= g&&(!options.material||EquipmentRules.eligibleMaterials({...it,v:x.v,name:x.n},tier).some(m=>m.id===options.material)))); it.v = V.v; it.name = PRE[rarity] + (MATW[it.w][g] ? MATW[it.w][g] + ' ' : '') + V.n; it.ic = V.ic || `w_${it.w}_${g + 1}`; }
    else if (slot === 'head' || slot === 'hands' || slot === 'feet' || slot === 'cloak') { const thief = !options.archetype && slot === 'hands' && random() < .3; it.name = PRE[rarity] + (options.archetype || (thief ? 'Thief’s Gloves' : choose(GEAR[slot][g]))); it.stats.def = { head: [2, 4, 6, 9, 12], hands: [1, 3, 5, 7, 10], feet: [1, 3, 5, 7, 10], cloak: [1, 2, 4, 6, 8] }[slot][ri] + Math.ceil(tier / 3);
      if (thief) it.stats.deft = [4, 7, 10, 14, 18][ri] + Math.floor(tier / 2); else if (slot === 'cloak') it.stats[choose(['luck', 'learn'])] = integer(2, 4) + ri * 2; else if (/Wizard|Circlet/.test(it.name)) it.stats.learn = integer(2, 4) + ri * 2; it.ic = GEARIC(it.name.replace(PRE[rarity], '')); }
    else if (slot === 'shield' && !options.archetype && random() < .25) { const nm = choose(['Glass Orb', 'Spellbook']); it.stats.def = [2, 3, 5, 8, 11][ri] + Math.ceil(tier / 3); it.stats.learn = integer(3, 5) + ri * 2; it.name = PRE[rarity] + nm; it.ic = GEARIC(nm); it.off = nm === 'Glass Orb' ? 23 : 24; }
    else if (slot === 'armor' || slot === 'shield') { it.stats.def = (slot === 'armor' ? [4, 7, 11, 16, 22] : [3, 5, 8, 12, 16])[ri] + Math.ceil(tier / 2) + integer(0, 2); it.name = PRE[rarity] + GN[slot][g]; it.ic = `${slot}_${g + 1}`; }
    else { const n = ri >= 2 ? 2 : 1, [lo, hi] = [[2, 4], [4, 7], [4, 8], [7, 12], [9, 14]][ri], keys = ['gold', 'learn', 'luck'].sort(() => random() - .5).slice(0, n), v = integer(0, 3); keys.forEach(k => it.stats[k] = integer(lo, hi) + Math.floor(tier / 3)); it.name = PRE[rarity] + GN[slot][v] + ' ' + SUF[keys[0]]; it.ic = `${slot}_${v + 1}`; }
    if(options.archetype){it.name=options.archetype;if(slot==='shield'){it.off=20;it.ic='shield_1';}if(slot==='armor')it.ic=/Robe/.test(it.name)?'cloak_1':/Leather/.test(it.name)?'armor_1':/Chain/.test(it.name)?'armor_2':'armor_3';if(slot==='armor'&&/Robe/.test(it.name)){it.stats.def=Math.ceil(it.stats.def*.5);it.stats.learn=3+ri*2;}}
    const baseName=options.archetype||(slot==='weapon'?WV.find(x=>x.v===it.v)?.n:it.name.replace(PRE[rarity],''));
    return EquipmentRules.decorate(it,{random,luck:options.luck ?? (S?.inv?luck():0),baseName,...options});
  }
  const worth = it => Math.round(Object.values(it.stats).reduce((a, b) => a + b, 0) * 3 + { common: 4, uncommon: 12, rare: 35, epic: 90, legendary: 250 }[it.rarity]);
  function rollRarity(lk, min = 0, ordinaryHunt = false) {
    const luckWeight=1+lk/50;
    const base=ordinaryHunt?[66,26,5.8,1.8,.4]:[60,26,10,3.3,.7];
    const weights=base.map((weight,i)=>i<min?0:weight*(i>=2?luckWeight:1));
    let roll=rnd()*weights.reduce((a,b)=>a+b,0);
    for(const [i,weight] of weights.entries()){
      if(roll<weight)return RAR[i];
      roll-=weight;
    }
    return RAR[min];
  }
  const uniq = id => { const i = UNIQUES.findIndex(u => u.id === id), u = JSON.parse(JSON.stringify(UNIQUES[i])); u.slot = 'relic'; u.ic = 'u' + (i + 1); return u; };
  function give(it) {
    if (it.unique) { if (S.codex[it.id]) return null; S.codex[it.id] = now(); }
    if (it.was) { const sl = it.was; delete it.was; S.inv.push(it); if (!S.eq[sl]) S.eq[sl] = it.id; return it; }
    if(S.inv.length>=60&&it.advancement){
      const awaiting=S.pendingAdvanceItems ||= [];
      if(!awaiting.some(row=>row.item.id===it.id))awaiting.push({item:it,region:S.region});
      return {...it,waiting:true};
    }
    if (S.inv.length >= 60 && !it.unique) { S.gold += worth(it); return Object.assign({ sold: worth(it) }, it); }
    S.inv.push(it); if (!it.trophy&&!S.eq[it.slot]) S.eq[it.slot] = it.id; return it;
  }
  const attackChance=(base,skill)=>{const weapon=itemById(S.eq.weapon);return Math.max(2,Math.min(95,base+(weapon?.w===skill?weapon.stats.precision||0:0)));};
  const dmgPct = w => { const it = itemById(S.eq.weapon); return (it && it.w === w ? it.stats.dmg || 0 : 0) + bonus('xp'); };   // a weapon only helps the skill it is made for
  const IFB = { trune: 'sigil', deed: 'scroll', fish: 'bread', bigfish: 'bread', cheese: 'bread', pie: 'bread', honey: 'draught', cider: 'draught', loaf: 'bread', eggs: 'bread', apple: 'bread', chicken: 'bread', rod: 'picks', meat: 'bread', ration: 'bread', pelt: 'hide', stew: 'bread', salve: 'bandage', hintkey: 'key', chips_gold: 'coin', wheel: 'gem', shoe: 'scroll', scroll_arms: 'scroll', scroll_spell: 'scroll', scroll_shadow: 'scroll', scroll_craft: 'scroll' };
  const ico = (name, n) => { if (name?.startsWith('dye-') && spec(name.slice(4))) return `<i class="ico dye-vial" style="--dye-hue:${spec(name.slice(4)).h}" aria-hidden="true">${n != null ? `<b>${n}</b>` : ''}</i>`; if (ART && /^(dz|hq)\d/.test(name || '')) return `<i class="ico dz" style="background:url(art/i/${name}.webp) center/contain no-repeat">${n != null ? `<b>${n}</b>` : ''}</i>`; const I = ART && ArtData.icons, a = I && (I.at[name] || I.at[IFB[name]]); return `<i class="ico${a ? '' : ' none'}"${a ? ` style="background-position:${-a[0] * 44}px ${-a[1] * 44}px"` : ''}>${n != null ? `<b>${n}</b>` : ''}</i>`; };
  const itemIcon=it=>{if(it.fieldTool)return '<span class="field-tool-mark" aria-hidden="true">'+(it.fieldTool==='hoe'?'Hoe':'Crook')+'</span>';if(it.fishingTool)return ico(it.ic);if(it.advancement)return ico('scroll');const url=sceneUp&&Scene.equipmentIcon(it);return url?'<i class="ico material-icon" style="background-image:url('+url+');background-size:contain;background-position:center"></i>':ico(it.ic);};
  const gearMassRef = item => item.fishingTool ? {store:'fishingRod', key:item.id} : {store:'inv', value:item};
  const formatWeight = (mg,resolution) => ItemMass.formatMg(mg,weightPrefs.current(),resolution);
  function formatFishWeight(id, mg) {
    const row = FishingCatalog.get(id);
    return row && FishingCatalog.validMass(row.id,mg) ? formatWeight(mg,row.resolution) : 'Weight unknown';
  }
  function formatCargoWeight(ref, mg, estimated=false) {
    // An unweighed catch can still have an estimated cargo mass without a personal weight.
    const weight = ref?.kind === 'catch' ? formatFishWeight(ref.item?.id,mg) : formatWeight(mg);
    return estimated && mg !== null ? '≈ '+weight : weight;
  }
  function weightLabel(ref, count=1, compact=false) {
    const weight = ItemMass.measure(ref,count);
    if (!weight) return 'Weight unknown';
    const value = formatWeight(weight.mg);
    if (compact) return (weight.estimated ? '≈ ' : '') + value;
    const label = (weight.estimated ? 'Estimated weight ' : 'Weight ') + value;
    return count === 1 ? label : label + ' total · ' + formatWeight(weight.mg/count) + ' each';
  }
  const weightMeta = (ref,count=1) => `<small data-item-weight>${weightLabel(ref,count)}</small>`;
  function menuWeight(ref,count=1,includeLabel=false) {
    const weight=ItemMass.measure(ref,count);
    if(!weight)return '<small data-item-weight>Weight unknown</small>';
    const metric=weightPrefs.current()==='metric', pound=453592.37;
    const large=metric?weight.mg>=1000000:weight.mg===0||weight.mg>=pound;
    const unit=metric?(large?'kg':'g'):(large?'lb':'oz');
    const value=weight.mg/(metric?(large?1000000:1000):(large?pound:pound/16));
    const amount=value>0&&value<.05?'<0.1':value.toFixed(1);
    const prefix=includeLabel?(weight.estimated?'Estimated weight ':'Weight '):(weight.estimated?'≈ ':'');
    return '<small class="menu-weight" data-item-weight>'+esc(prefix+amount+' '+unit)+'</small>';
  }
  const weightDetail = (ref,count=1) => count > 0 ? `<p class="cap2" data-item-weight>${weightLabel(ref,count)}</p>` : '';
  const lootHTML = (it,options) => `<div class="loot rar-${it.rarity}">${itemIcon(it)}<div>${options?.showName===false?'':`<b>${esc(it.name)}</b>`}${GearScreen.summary(it,options)}${it.lore ? `<span class="lore">${esc(it.lore)}</span>` : ''}${it.sold ? `<small>Bag full: sold for ${it.sold} gold.</small>` : ''}</div></div>`;

  /* ---------- repeatable tasks ---------- */
  const tplOf = id => BOUNTIES.find(b => b.id === id), tplSk = {};
  function tplSkills(id) { if (!tplSk[id]) tplSk[id] = Engine.skillsUsed(Engine.bare(tplOf(id).gen(RNG(11)).sql)); return tplSk[id]; }
  function makeTask(inst, profession = 'arms') {
    return tplOf(inst.tpl).gen(RNG(inst.seed), profession);
  }
  function seeded(tplId) { let seed = rid(); for (let i = 0; i < 8; i++) { try { if (Engine.target(makeTask({ tpl: tplId, seed })).rows.length) break; } catch (e) { } seed = rid(); } return seed; }
  function wPick(pool, w) { let t = rnd() * pool.reduce((a, x) => a + w(x), 0); for (const x of pool) { t -= w(x); if (t <= 0) return x; } return pool[0]; }
  const rustW = b => 1 + 3 * tplSkills(b.id).filter(rusty).length;

  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function rounds() {
    if (!S.rounds || S.rounds.day !== dayKey()) { const top = maxRegion(), pool = BOUNTIES.filter(b => b.r <= top), tasks = []; for (let i = 0; i < 5; i++) { const left = pool.filter(b => !tasks.some(t => t.tpl === b.id)), tpl = wPick(left.length ? left : pool, b => rustW(b) + (b.r === top ? 1.5 : 0)); tasks.push({ tpl: tpl.id, seed: seeded(tpl.id), done: false }); } S.rounds = { day: dayKey(), tasks, claimed: false }; }
    return S.rounds;
  }
  function rival(r) { let v = S.rival[r]; if (!v || (v.away <= 0 && v.taken)) v = S.rival[r] = { gold: rint(20, 40) * r, item: makeItem(rollRarity(0, 2), r), away: 0, taken: false }; return v; }
  function stall() { if (!S.stall || S.stall.r !== S.region || S.stall.n >= 6) S.stall = { r: S.region, n: 0, stock: [1, 1, 2, rnd() < .35 ? 3 : 2].map(m => makeItem(RAR[m],S.region,null,null,{source:'shop'})) }; return S.stall; }
  const price = it => Math.round({ common: 20, uncommon: 60, rare: 160, epic: 420, legendary: 1200 }[it.rarity] * (1 + .2 * it.tier));

  function tick() { if (S.stall) S.stall.n++; for (const r in S.rival) if (S.rival[r].away > 0) S.rival[r].away--; }

  /* ---------- hints ---------- */
  const KW = new Set('SELECT FROM WHERE AND OR NOT IN BETWEEN LIKE IS NULL ORDER BY GROUP HAVING LIMIT DISTINCT AS JOIN LEFT ON COUNT SUM AVG MIN MAX CASE WHEN THEN ELSE END DESC ASC WITH OVER PARTITION ROW_NUMBER RANK DENSE_RANK LAG LEAD ROWS PRECEDING CURRENT ROW UNION ALL EXISTS INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE VIEW INDEX PRIMARY KEY INTEGER TEXT REAL ROUND COALESCE UPPER LOWER STRFTIME JULIANDAY'.split(' '));
  const pretty = s => s.replace(/\s+(FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|LEFT JOIN|JOIN|UNION ALL|UNION|VALUES|SET)\b/g, '\n$1').replace(/\)\s+SELECT\b/g, ')\nSELECT').replace(/,\s+(\w+) AS \(/g, ',\n$1 AS (').replace(/DELETE\nFROM/g, 'DELETE FROM');
  function skeleton(sql) { const toks = sql.match(/'(?:[^']|'')*'|[A-Za-z_][A-Za-z0-9_.]*|\d+(?:\.\d+)?|\|\||<>|<=|>=|\S/g) || []; const out = toks.map(t => /^[A-Za-z_]/.test(t) ? (KW.has(t.toUpperCase()) ? t.toUpperCase() : '___') : /^['\d]/.test(t) ? '___' : t); return pretty(out.join(' ').replace(/___( ___)+/g, '___').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ ,/g, ',')); }
  const CL = [[/^WITH\b/, 'WITH'], [/\bDISTINCT\b/, 'DISTINCT'], [/\bLEFT JOIN\b/, 'LEFT JOIN'], [/(?<!LEFT )\bJOIN\b/, 'JOIN'], [/\bWHERE\b/, 'WHERE'], [/\bIS (NOT )?NULL\b/, 'IS NULL'], [/\bLIKE\b/, 'LIKE'], [/\bBETWEEN\b/, 'BETWEEN'], [/\bEXISTS\b/, 'EXISTS'], [/\(\s*SELECT\b/, 'a subquery'], [/\bGROUP BY\b/, 'GROUP BY'], [/\bHAVING\b/, 'HAVING'], [/\bCASE\b/, 'CASE'], [/\bCOALESCE\b/, 'COALESCE'], [/STRFTIME/, 'strftime'], [/JULIANDAY/, 'julianday'], [/\bOVER\s*\(/, 'OVER'], [/PARTITION BY/, 'PARTITION BY'], [/\bUNION\b/, 'UNION'], [/\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/, 'an aggregate'], [/\bORDER BY\b/, 'ORDER BY'], [/\bLIMIT\b/, 'LIMIT']];
  function clauseHint(sql) { const b = Engine.bare(sql), parts = CL.filter(c => c[0].test(b)).map(c => c[1]), tabs = tablesIn(sql); return `The reference answer uses ${parts.join(', ') || 'a plain SELECT'}. Tables: ${tabs.join(', ')}.`; }
  const hintCost = (lv, r) => [0, 0, 14, 30][lv] * r;

  /* ---------- small UI helpers ---------- */
  /* Each mechanic is explained in one sentence the first time it comes up; after that the sentence sits behind a ? on that screen. */
  const HELP = {
    fight: 'Choose an attack or a support action. Each action gives the foe a chance to respond. Watch your health and its next move. Writing SQL pauses the fight; your query sets the action’s power.',
    fprompt: 'Write a query that returns the requested result. A correct answer gives full power; a useful partial answer gives less. Tap Tables to inspect the data.',
    loot: 'Choose one item or Take all. Tap the body to reopen its loot.',
    bag: 'Tap food or a draught to see how much health it restores. Read a scroll to learn its page. Keep materials for crafting or sell them to a trader.',
    hero: 'Earn XP from completed encounters and work. Open Character development to invest your points. A retraining scroll can return invested points to the same pool.',
    map: 'Walking uncovers the terrain around you. Ask a cartographer to set a waypoint, or buy a survey to unlock travel within the region while you’re there.',
    ledger: 'The Sandbox is a practice tool. You can query and change sample data without affecting your exercise scores.',
    fish: 'Equip your rod and tap highlighted water to cast. Hold to see which fish are here. When the float goes under, set the hook as the marker crosses the diamond.',
    errand: 'You can take errands from people who live out along the roads. Open your Map to review the ones you’ve accepted.',
    place: 'Places in the wild can be searched once, or once a day, for gold, gear or a story.',
    shop: 'Choose a page from the master’s list to buy and learn it. Using it will ask you to write queries from that Circle.',
    trade: 'Country folk sell food and odds and ends. Stock changes each day.',
    poker: 'On your turn, solve one SQL exercise per street to notice how opponents handle their wagers.',
    wheel: 'Choose a slot to bet on. You can query the wheel’s weights to see which slots are more likely to come up.',
    bj: 'Blackjack against the house. Use SQL between hands to count the cards you’ve seen.',
    stealth: 'A page from the Book of Shadows lets you try to steal from a creature that has not spotted you.',
    lair: 'Some lair leaders ask for queries from a higher Circle than the creatures outside. Their best rewards can drop once a day and sometimes include a teleport rune.',
    bank: 'Gold and things kept here are safe when you die. Every town\u2019s banker reaches the same account.'
  };
  let COACH = null; const unCoach = (...ids) => { const el = $('#coach'); if (el && !el.hidden && (!ids.length || ids.includes(COACH))) el.hidden = true; };
  function coach(id) { if (!HELP[id] || !S || (S.seen && S.seen[id])) return; COACH = id; S.seen = S.seen || {}; S.seen[id] = 1; save(); const el = $('#coach'); if (!el) return; el.innerHTML = `<p>${esc(HELP[id])}</p><button class="btn sm solid" data-a="coachok">Got it</button>`; el.hidden = false; }
  const helpButton = (action, id, label = 'What is this?') =>
    `<button type="button" class="qm" data-a="${action}" data-id="${esc(id)}" aria-label="${esc(label)}">?</button>`;
  const qm = id => HELP[id] ? helpButton('why', id) : '';
  /* ---------- a body opens like a container: the things on it as pictures. Tap one to take it; Take all takes the lot. What is left stays on the body. ---------- */
  const inventoryContext = () => ({actor:S,worldId:A.world,farm:farmState()});
  const personalLoot = body => body.profession.entries.map(entry=>{
    const {ref,item,count,id}=entry;
    const names={gold:'Gold',tonics:'Healing Draught',meat:'Meat',hide:'Hide',bandages:'Bandages'};
    const icons={gold:'coin',tonics:'draught',meat:'meat',hide:'hide',bandages:'bandage',fieldLeaves:'scroll'};
    const name=item?.name||names[ref.store]||
      (ref.store==='farmGoods'?farmScreen.name(ref.id):ref.store==='mats'?matName(ref.id):
        ref.store==='food'?FOOD[ref.id]?.[0]:ref.store==='scr'?pageById(ref.id)?.name:
        ref.store==='catch'?FishingCatalog.get(item?.id)?.name:ref.id)||ref.id;
    return {k:ref.store==='inv'?'item':'personal',it:ref.store==='inv'?item:null,nm:name,
      ic:item?.icon||item?.ic||icons[ref.store]||'herbs',n:count,entryId:id,ref,item};
  });
  let LB = null;
  function lootParts(o) { const L = []; if (!o) return L; if (o.gold) L.push({ k: 'gold', n: Math.round(o.gold), ic: 'coin', nm: 'Gold' }); for (const t in (o.mats || {})) if (o.mats[t]) L.push({ k: 'mat', t, n: o.mats[t], ic: 'mat' + t, nm: matName(t) }); if (o.sigils) L.push({ k: 'sigils', n: o.sigils, ic: 'sigil', nm: 'Brass Sigil' }); if (o.meat) L.push({ k: 'meat', n: o.meat, ic: 'meat', nm: 'Meat' }); if (o.hide) L.push({ k: 'hide', n: o.hide, ic: 'hide', nm: 'Hide' }); if (o.runes) L.push({ k: 'runes', n: o.runes, ic: 'trune', nm: 'Teleport rune', rar: 'epic' }); if (o.bless) L.push({ k: 'bless', n: o.bless, ic: 'deed', nm: 'Bless deed', rar: 'epic' }); if (o.gscr) L.push({ k: 'gscr', n: o.gscr, ic: 'scroll', nm: 'Scroll of Study', rar: 'rare' }); (o.pscr || []).forEach(x => L.push({ k: 'pscr', x, ic: 'scroll', nm: pscrName(x), rar: x.cap >= 115 ? 'legendary' : 'epic' }));
    for (const [id, count] of Object.entries(o.dyes || {})) {
      if (spec(id) && dyeCount(count)) L.push({ k:'dye', id, n:count, ic:'dye-'+id, nm:spec(id).n+' dye', rar:'rare' });
    }
    const fieldLeaf=FieldJournal.leaf(o.fieldPage);
    if(fieldLeaf)L.push({k:'field-page',id:fieldLeaf.code,ic:'scroll',nm:'Sealed field page',rar:'rare'});
    for(const [id,n] of Object.entries(o.farm||{}))if(n>0&&Farm.good(id))L.push({k:'farm',id,n,ic:'herbs',nm:farmScreen.name(id)});
    for (const id in (o.food || {})) L.push({ k: 'food', id, n: o.food[id], ic: FOOD[id][2], nm: FOOD[id][0] }); (o.items || []).forEach(it => L.push({ k: 'item', it, ic: it.ic, nm: it.name, rar: it.rarity })); (o.scrolls || []).forEach(id => { const p = pageById(id); if (p) L.push({ k: 'scroll', id, ic: 'scroll', nm: p.name, rar: p.rare ? 'epic' : 'uncommon' }); }); return L; }
  function lootWeight(part) {
    const counted = {
      gold:{store:'coinage',key:'gold'}, sigils:{store:'mats',key:'sigil'}, hide:{store:'mats',key:'hide'},
      meat:{store:'meat'}, runes:{store:'runes'}, bless:{store:'blessd'}, gscr:{store:'gscr'},
    };
    const keyed = {mat:'mats', dye:'dyes', 'field-page':'fieldLeaves', farm:'farmGoods', food:'food', scroll:'scr'};
    const ref = part.k === 'personal' ?
      (part.ref.store==='catch'?{kind:'catch',item:part.item}:{store:part.ref.store,key:part.ref.id}) :
      part.k === 'item' ? gearMassRef(part.it) :
      part.k === 'pscr' ? {store:'pscr',value:part.x} :
      counted[part.k] || {store:keyed[part.k],key:part.t ?? part.id};
    const count = part.n ?? 1;
    const full = weightLabel(ref,count);
    return `<small data-item-weight title="${full}" aria-label="${full}">${weightLabel(ref,count,true)}</small>`;
  }
  function lootOpen(e, victory) {
    if (!e || e.kind !== 'corpse') return;
    const body = e.mine && S.remains;
    if (body?.profession && e.bodyId !== body.profession.id) return;
    const L = body?.profession ? personalLoot(body) : lootParts(e.loot);
    if (!L.length) {
      if (!victory) toast(e.empty ? 'Picked clean' : 'Nothing on it');
      if (!e.empty) Scene.emptied(e);
      if (gid()==='loot'&&!e.mine) gDone('loot');
      if (!victory) return;
    }
    LB = {e, L, victory, owner:S, worldId:A.world, bodyId:body?.profession?.id, nm:e.name.replace(', dead', '')};
    if (L.length && gid()!=='loot') coach('loot');
    lootDraw();
  }
  function lootDraw() {
    if (!LB) return;
    const cells = LB.L.map((part, i) => {
      if(part.taken)return {empty:true};
      const quantity = part.k === 'item' || part.k === 'scroll' ? null : part.n;
      const action = part.k === 'item' ? 'inspectlootgear' : 'lootone';
      return {name:part.nm,rarity:part.rar,key:i,command:{action,data:{i}},
        iconHTML:part.k==='item'?itemIcon(part.it):ico(part.ic,quantity),descriptionId:'loot-weight-'+i,
        detailsHTML:`<span id="loot-weight-${i}">${lootWeight(part)}</span>`};
    });
    const contents = cells.length
      ? InventoryPresentation.slotGrid(cells,{chest:true,label:'Loot'})+'<div class="row end menu-actions"><button class="btn solid" data-a="lootall">Take all</button></div>'
      : '<p>Nothing on it.</p>';
    const victory=LB.victory;
    const feedback=victory?.feedback ? QueryFeedback.html(victory.comparison,{power:victory.power,
      open:victory.compareOpen,note:victory.note}) : '';
    sheet(`<div class="lootbox">${contents}${feedback}${victory?.gains||''}</div>`,
      {layout:'inventory',title:LB.nm,corpseLoot:!LB.e.mine});

  }
  function takePersonal(parts) {
    if(!LB || LB.owner!==S || LB.worldId!==A.world || !(LB.e.decay>0) ||
        S.remains?.profession?.id!==LB.bodyId)return null;
    let taken=0, left=false;
    const committed=farmCommit(()=>{
      for(const p of parts){
        const result=ProfessionInventory.recover(inventoryContext(),
          {body:S.remains,bodyId:LB.bodyId,entryId:p.entryId});
        if(result.ok){taken+=result.taken;left||=result.left>0;}
        else left=true;
      }
      if(!taken)return left?'Make room to recover the belongings on your body.':false;
      if(!S.remains.profession.entries.length)S.remains=null;
      return true;
    });
    if(committed!==true){if(typeof committed==='string')toast(committed);return null;}
    toast(left?'Recovered what fits. The rest remains on your body.':'Belongings recovered.');
    if(S.remains){LB.L=personalLoot(S.remains);lootDraw();}
    else {Scene.emptied(LB.e);LB=null;closeSheet();}
    return {taken};
  }
  function lootTake(i, quiet) { const p = LB && LB.L[i]; if (!p || p.taken || staleDevice()) return null; if(LB.bodyId)return takePersonal([p]); const e = LB.e, o = e.loot || {}, one = { mats: {}, items: [], scrolls: [] };
    if(e.kind!=='corpse'||!(e.decay>0)||(e.bodyKey&&!S.surfaceBodies?.[e.bodyKey]))return null;
    if(p.k==='field-page'){
      if(o.fieldPage!==p.id)return null;
      let collected;
      if(farmCommit(()=>{
        collected=ProfessionInventory.receivePage(inventoryContext(),{code:p.id}).ok;
        if(!collected)return false;
        delete o.fieldPage;
        return true;
      })!==true){o.fieldPage=p.id;return null;}
      p.taken=true;
      if(!quiet)toast(collected?'Sealed field page added to your Bag.':'You already have this field page.');
      return {gold:0,items:[],scrolls:[],mats:{},food:{},dyes:{},fieldPage:collected};
    }
    if(p.k==='farm'){
      const qty=o.farm?.[p.id];
      if(!qty)return null;
      if(farmCommit(()=>{
        const context=inventoryContext();
        const intent={kind:'add',ref:{store:'farmGoods',id:p.id},count:qty};
        const deposited=ProfessionInventory.apply(context,ProfessionInventory.quote(context,intent));
        if(!deposited.ok){if(!quiet)toast('Make room for the seed in your Field Satchel.');return false;}
        delete o.farm[p.id];
        const id=p.id.slice(5);
        if(p.id.startsWith('seed:')&&Farm.crops[id]?.band>=2)
          fieldObserved({kind:'report',book:'plants',id,source:'seed-carrier'});
        return true;
      })!==true){o.farm[p.id]=qty;return null;}
      p.taken=true;if(!quiet)toast(`Took ${qty} ${p.nm}`);
      return {gold:0,items:[],scrolls:[],mats:{},food:{},dyes:{}};
    }
    if(p.k==='item'&&(p.it.huntFind||p.it.advancement)&&S.inv.length>=60){
      if(!quiet)toast('Make room in your bag. '+p.it.name+' remains on the body.');
      return null;
    }
    if (p.k === 'gold') { one.gold = o.gold; one.raw = !!e.mine; o.gold = 0; } else if (p.k === 'mat') { one.mats[p.t] = o.mats[p.t]; o.mats[p.t] = 0; } else if (p.k === 'sigils') { one.sigils = o.sigils; o.sigils = 0; } else if (p.k === 'meat') { one.meat = o.meat; o.meat = 0; } else if (p.k === 'hide') { one.hide = o.hide; o.hide = 0; } else if (p.k === 'runes') { one.runes = o.runes; o.runes = 0; } else if (p.k === 'bless') { one.bless = o.bless; o.bless = 0; } else if (p.k === 'gscr') { one.gscr = o.gscr; o.gscr = 0; } else if (p.k === 'pscr') { one.pscr = [p.x]; o.pscr = o.pscr.filter(x => x !== p.x); }
    else if (p.k === 'food') { one.food = { [p.id]: o.food[p.id] }; delete o.food[p.id]; } else if (p.k === 'item'&&o.items?.includes(p.it)) { one.items = [p.it]; o.items.splice(o.items.indexOf(p.it),1); } else if (p.k === 'scroll'&&o.scrolls?.includes(p.id)) { one.scrolls = [p.id]; o.scrolls.splice(o.scrolls.indexOf(p.id),1); }
    if (p.k === 'dye' && o.dyes?.[p.id]) {
      one.dyes = {[p.id]:o.dyes[p.id]};
      delete o.dyes[p.id];
    }
    if(e.adventurer)Adventurers.updateRemains(e.adventurer,o);
    p.taken = true; const g = grant(one); if (!quiet) { const bits = bitsOf(g).concat(g.items.map(x => x.name + (x.sold ? ` (bag full: sold for ${x.sold})` : '')), g.scrolls.map(x => 'Scroll: ' + x.name)); toast(bits.join(' · ')); } return g; }
  function lootDone() { if (!LB || LB.bodyId) return; if (gid() === 'loot' && !LB.e.mine) setTimeout(() => gDone('loot'), 50); if (LB.e.mine) { if (LB.L.every(p => p.taken)) S.remains = null; save(); } if (LB.L.every(p => p.taken)) { Scene.FX.treasure(LB.e.x, LB.e.y); Scene.emptied(LB.e); LB = null; closeSheet(); } else lootDraw(); save(); renderHud(); }
  function lootAll() {
    if(!LB)return;
    if(LB.bodyId)return takePersonal(LB.L);
    const all={gold:0,mats:{},items:[],scrolls:[],food:{},dyes:{},sigils:0,meat:0,hide:0,runes:0};
    let fieldPages=0;
    LB.L.forEach((_,i)=>{
      const grant=lootTake(i,true);
      if(!grant)return;
      if(grant.fieldPage)fieldPages++;
      for(const key of ['gold','sigils','meat','hide','runes'])all[key]+=grant[key];
      for(const key of ['mats','food','dyes'])
        for(const [id,count] of Object.entries(grant[key]))all[key][id]=(all[key][id]||0)+count;
      all.items.push(...grant.items);
      all.scrolls.push(...grant.scrolls);
    });
    const left = LB.L.some(p=>!p.taken&&(p.it?.huntFind||p.it?.advancement));
    const messages = bitsOf(all).concat(all.items.map(x=>x.name),all.scrolls.map(x=>'Scroll: '+x.name));
    if(fieldPages)messages.push('Sealed field page added to your Bag.');
    if(left)messages.push('Make room in your bag to take the rare find.');
    toast(messages.join(' · '));
    lootDone();
    return all;
  }
  function toast(msg, scope) { const d = document.createElement('div'), m = String(msg).match(/^(\+\d+) gold(?: · |$)/); if (m) { d.className = 'reward-gold'; d.innerHTML = ico('goldstack'); d.appendChild(document.createTextNode(String(msg))); } else d.textContent = msg; if(scope==='world')d.classList.add('world-tip'); d.setAttribute('role', 'status'); $('#toast').appendChild(d); setTimeout(() => d.remove(), 3600); }
  function sheet(html, frame) {
    closeSay();
    if(!frame?.merchantSession)invalidateProfessionCommerce();
    const root=$('#sheet'), card=$('.sheet-card'), body=$('#sheet-body');
    root.classList.remove('road-directions-sheet');
    root.classList.toggle('corpse-loot-sheet',!!frame?.corpseLoot);
    card.classList.toggle('menu-frame',!!frame);
    if(frame){
      card.dataset.layout=frame.layout;
      card.setAttribute('aria-labelledby','menu-frame-title');
    }else{
      delete card.dataset.layout;
      card.removeAttribute('aria-labelledby');
    }
    body.innerHTML = frame ? MenuFrame.header(frame.title,esc,frame.back)+html : html;
    highlightTaskItem(body);
    root.hidden = false;
    card.scrollTop = 0;
  }
  const closeSheet = () => { invalidateProfessionCommerce(); pointDraft=null; merchantReview=null; LB=null; const journal=!$('#sheet').hidden && $('#sheet .journal-next'); const details=!$('#sheet').hidden&&$('#sheet .combat-details'); pendingSale=null; deedQuote=null; deedPlacementOffer=null; $('#sheet').hidden = true; if(journal)$('#nav [data-a=journal]')?.focus({preventScroll:true}); if(details&&hasResolvedCombat())retireLiveFight(); closeSay(); unCoach('loot', 'fish', 'place', 'shop', 'trade', 'errand'); fitPanel(); };
  const fmt = v => v === null || v === undefined ? '<span class="nul">NULL</span>' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(4))) : esc(v);
  function tableHTML(res, max = 30) { if (!res || !res.cols.length) return ''; const rows = res.rows.slice(0, max); return `<div class="tw"><table class="res"><thead><tr>${res.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td${typeof v === 'number' ? ' class="num"' : ''}>${fmt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="cap2">${res.rows.length} row${res.rows.length === 1 ? '' : 's'}${res.rows.length > max ? `, first ${max} shown` : ''}</p>`; }
  const coin = n => `<span class="coin" aria-hidden="true"></span>${n}`;
  const matName = k => k === 'sigil' ? 'Brass Sigil' : k === 'hide' ? 'Hide' : MATS[k];
  const have = k => S.mats[k] || 0;


  /* ---------- books, pages and scrolls: what you can do is what is written in your books ---------- */
  const pageById = id => {const technique=typeof id==='string'&&id.startsWith('tech:')&&Techniques.get(id.slice(5));return technique?{id,technique:technique.id,book:technique.discipline==='magery'?'spell':'arms',c:8,rare:true,name:technique.name,note:technique.description,src:'An exceptional technique carried by a dangerous creature.'}:PAGES.find(p=>p.id===id);}, owned = id => id?.startsWith('tech:')?!!S.techniques?.learned[id.slice(5)]:!!S.pages[id];
  const myPages = book => PAGES.filter(p => p.book === book && owned(p.id)).sort((a, b) => a.c - b.c || a.rare - b.rare);
  const bestPage = book => myPages(book).pop() || null;
  const addScroll = id => { S.scr[id] = (S.scr[id] || 0) + 1; };
  function inscribe(id) { if (!S.scr[id] || owned(id)) return false; BoatCharters.useScroll(S,A.world,id); S.scr[id]--; if (!S.scr[id]) delete S.scr[id]; if(id.startsWith('tech:'))Techniques.learn(S,id.slice(5));else{S.pages[id]=1;for(const learned of Techniques.legacyIds(id))Techniques.learn(S,learned);} return true; }
  const scrollBook = p => p.technique?'Technique Book':BOOKS[p.book].name;
  const scrollHTML = (p,count=1) => {const d=p.technique&&Techniques.get(p.technique),label=d?'Rare technique · '+({swords:'Swords',fencing:'Fencing',archery:'Archery',magery:'Magery'}[d.discipline])+' '+d.requirement+' · +'+d.sqlOffset+' Circles above the opponent from Circle I onward':'scroll · '+BOOKS[p.book].name+' · '+CIRCLE[p.c]+' Circle'+(p.rare?' · rare':'');return `<div class="loot rar-${p.rare?'epic':'uncommon'}">${ico('scroll')}<div><small>${esc(label)}</small><b>${esc(p.name)}</b>${weightMeta({store:'scr',key:p.id},count)}${p.note?`<span class="stats">${esc(p.note)}</span>`:''}</div></div>`;};
  const armsSkill = () => { const it = itemById(S.eq.weapon); if (it && it.w && it.w !== 'magery') return it.w; return ['swords', 'fencing', 'archery'].reduce((a, b) => rv(b) > rv(a) ? b : a, 'swords'); };
  const pageSkill = p => p.book === 'spell' ? 'magery' : p.book === 'arms' ? armsSkill() : p.book === 'shadow' ? 'stealing' : 'smith';
  const power = c => 1 + .12 * (c - 1), resist = (c, t) => c >= t ? 1 : Math.max(.4, 1 - .2 * (t - c));
  const fightPages = () => PAGES.filter(p => (p.book === 'arms' || p.book === 'spell') && owned(p.id)).sort((a, b) => b.c - a.c || b.rare - a.rare);
  const GRADE_N = { correct: 'Correct', close: 'Close', partial: 'Partly right', wrong: 'Wrong' };
  function sqlOutcomeMark({label,tone,icon}) {
    return `<span class="sql-outcome ${tone}">${icon?`<span class="sql-outcome-mark" aria-hidden="true" data-mark="${icon}"></span> `:''}${esc(label)}</span>`;
  }
  function practiceGradeCaption(result) {
    if(!result||!result.grade)return '';
    const grade=SqlPresentation.result(result).sql;
    const label=practiceRoute?GRADE_N[result.grade]+' SQL':grade.label;
    return `<p class="cap2 practice-grade-result">${sqlOutcomeMark({...grade,label})}</p>`;
  }
  const FAST = () => !!window.__bwFast;

  /* ---------- the query panel: one text box, the game's own keyboard, and the phone's keyboard as a fallback ---------- */
  const KWC = { 1: ['SELECT', 'FROM', 'ORDER BY', 'DESC', 'LIMIT', 'DISTINCT', 'AS'], 2: ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'IN', 'BETWEEN', 'LIKE', 'IS NULL', 'NOT', 'ORDER BY', 'DESC', 'LIMIT'] };
  const KB = { sys: false, shift: false, sym: false, tbl: null, kw: null, tables: [], run: 'Run' };
  const tablesIn = sql => World.ORDER.concat(PracticeBank.tableNames).filter(t => new RegExp('\\b' + t + '\\b', 'i').test(sql));
  const nativePracticeGrade = Engine.grade;
  function practiceRead(script, sql, transform) {
    const db = Engine.scratch(script);
    try { return transform ? transform(db,sql) : db.read(sql); }
    finally { db.close(); }
  }
  function practiceQueryAdapter(task) {
    if (task.sandbox) return {mode:'open', exampleSql:'SELECT 2 + 3 AS total;',runExample:Engine.runRead};
    if (task.curriculum) return {gradeSql:(current,sql)=>ProfessionLearning.grade(current,sql,{SQL:curriculumSQL})};
    if (Q?.task===task && Q.kind==='dungeon-form') return {mode:'binary',gradeSql:nativePracticeGrade};
    if (Q?.task===task && Q.kind==='farm' && Q.teachingRow) return {mode:'binary',
      gradeSql:(current,sql)=>practiceRead(current.careSheet.script,sql,(db,query)=>FirstDay.grade(db,current,query,Engine))};
    if(Q?.kind==='town-quest'&&Q.task===task)return {gradeSql:(current,sql)=>TownQuests.grade(current,sql,Engine)};
    if (typeof task.sql==='string' && !task.sparPreview) return {gradeSql:nativePracticeGrade};
    return null;
  }
  function practiceSqlControls(task, adapter) {
    const context = practiceRoute && (adapter === undefined ? practiceQueryAdapter(task) : adapter);
    KB.fillPractice = context ? {task, ...context} : null;
    if (!context) return '';
    const choices = context.mode==='open' ? [['example','Fill example SQL']] : [
      ['correct','Fill correct'], ...(context.mode==='binary' ? [] : [['partial','Fill partial']]), ['incorrect','Fill incorrect']
    ];
    const grading = context.mode==='open' ? 'Ungraded SQL' : context.mode==='binary' ? 'Correct or incorrect' : '';
    return `<div class="practice-sql" role="group" aria-label="Fill practice SQL">${choices.map(([grade,label]) =>
      `<button type="button" class="btn" data-a="practicefill" data-grade="${grade}">${label}</button>`).join('')}${grading?`<small>${grading}</small>`:''}<output aria-live="polite"></output></div>`;
  }
  async function fillPracticeSql(grade, button) {
    const context = KB.fillPractice;
    const row = button.closest('.practice-sql');
    const input = row?.closest('.qp')?.querySelector('#sql');
    if (!context || !input || input.disabled || input.readOnly || button.closest('[inert]')) return;
    const output = row.querySelector('output');
    const draft = input.value;
    let reason;
    let sql;
    button.disabled = true;
    try {
      sql = await PracticeAnswers.candidate({...context,grade,editorText:draft,onUnavailable:value => { reason = value; }});
    } catch (error) {
      console.error(error);
    } finally { button.disabled = false; }
    if (!input.isConnected || context!==KB.fillPractice || input.value!==draft || PracticeBoot.departed()) return;
    if (typeof sql!=='string') {
      output.textContent = reason || 'No example for that result is available for this question.';
      return;
    }
    input.value = sql;
    input.setSelectionRange(sql.length,sql.length);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    output.textContent = '';
  }
  function kbHTML(task, circle, runLabel, battle = false, practiceAdapter) {
    KB.task = task;KB.practiceAnswer=false; KB.tables = task.tables || tablesIn(task.sql + ' ' + (task.check || '')); KB.kw = task.kw || KWC[circle] || null; KB.tbl = KB.tables[0] || null; KB.expanded = KB.shift = KB.sym = false; KB.run = runLabel; KB.list = null;
    if (battle) {
      KB.list = task.sandbox?null:'cmd';
      KB.schema = { tables:new Set(KB.tables.length===1?KB.tables:[]), previews:new Set(task.pattern||task.patterns?KB.tables:[]), other:false };
    }
    return `<div class="qp${battle ? ' battle-query-editor' : ''}"><label for="sql" class="vh">Your query</label><div class="qbox"><pre id="sqlhl" class="sqlhl" aria-hidden="true"></pre><textarea id="sql" rows="2" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" inputmode="${KB.sys ? 'text' : 'none'}" placeholder="Your query"></textarea></div>${practiceSqlControls(task,practiceAdapter)}<div id="kb" class="kb"></div></div>`;
  }
  function mountQueryWorkspace(el, keepQuestion = false) {
    const editor=el.querySelector('.battle-query-editor');
    if(!editor)return;
    if(keepQuestion){
      const question=el.querySelector(':scope > .battle-question');
      const children=[...el.children].filter(child=>child!==editor&&child!==question);
      question.prepend(...children);
      return;
    }
    editor.remove();
    const question=document.createElement('div');
    question.className='battle-question';
    question.append(...el.childNodes);
    el.append(question,editor);
    el.classList.add('battle-workspace');
  }
  function kbView(view) {
    const ta = $('#sql'); if (!ta) return;
    KB.list = KB.list === view ? null : view;
    if (KB.list && !ta.closest('.battle-query-editor')) ta.blur();
    kbDraw(); fitAll();
    if (!KB.list) { if (KB.sys) ta.focus({preventScroll:true}); else kbFocus(); }
  }
  function queryTableData(task,name) {
    try {
      if(task.patterns?.[name])return task.patterns[name];
      if(task.pattern&&task.tables?.includes(name))return task.pattern;
      if(task.curriculum)return ProfessionCurriculum.preview(task,name,curriculumSQL);
      if(task.heldFishing&&KB.tables.includes(name))return Engine.readTask(task,'SELECT * FROM "'+name+'" LIMIT 12');
      if(task.practiceSetup&&task.tables.includes(name))return Engine.readTask(task,'SELECT * FROM "'+name+'" LIMIT 12');
      if (task.sparPreview && name==='orders') return task.sparPreview;
      if(task.sandbox&&KB.tables.includes(name))return Engine.runSandbox('SELECT * FROM "'+name+'" LIMIT 12');
      return Engine.peek(name,12);
    }
    catch (_) { return null; }
  }
  const kbInsertButton = (value,kind,label) => `<button type="button" class="li ${kind}" data-ins="${esc(value)}">${label || esc(value)}</button>`;
  function sqlTableRows(task,name,limit=12) {
    const model=SqlPresentation.table(task,name,{SQL:curriculumSQL,previewNative:queryTableData});
    return model?.error?'<p>'+esc(model.error)+'</p>':
      model&&tableHTML({cols:model.columns,rows:model.rows},limit)||'<p>No rows to show.</p>';
  }
  const battleTableRows = name => sqlTableRows(KB.task.tables?.includes(name)?KB.task:{...KB.task,tables:World.ORDER},name);
  function battleTableBrowser() {
    const schema=KB.schema, other=KB.task.schemaOnly?[]:World.ORDER.filter(name=>!KB.tables.includes(name));
    const entry = name => {
      const label=esc(name), open=schema.tables.has(name), preview=schema.previews.has(name);
      const columns=KB.task.columns?.[name] || COLS[name] || queryTableData(KB.task,name)?.cols || [];
      const meaning=KB.task.practiceSetup===FirstDay.script && name==='orders'?'<p class="cap2">One purchase per row. order_id is the receipt number, customer_id identifies the buyer, order_total is in dollars and order_date is the purchase date.</p>':'';
      return `<div class="battle-table-entry">${kbInsertButton(name,'tb',label)}<details class="battle-table" data-schema-table="${label}"${open?' open':''}><summary aria-label="Fields for ${label}">Fields</summary>
        <div class="battle-table-content"><div class="lgrid" role="group" aria-label="Columns in ${label}">${columns.map(column=>kbInsertButton(column,'cl',esc(column).replaceAll('_','_<wbr>'))).join('')}</div>
          ${meaning}<details class="battle-table-preview" data-schema-preview="${label}"${preview?' open':''}><summary>Preview rows</summary><div class="battle-table-rows">${preview?battleTableRows(name):''}</div></details>
        </div></details></div>`;
    };
    return `<div class="klist battle-table-browser" id="klist" role="region" aria-label="Tables and columns">${KB.tables.map(entry).join('')}${other.length?`<details class="battle-other-tables" data-schema-other${schema.other?' open':''}><summary>Other tables</summary>${other.map(entry).join('')}</details>`:''}${!KB.tables.length&&!other.length?'<p>This action has no source tables.</p>':''}</div>`;
  }
  document.addEventListener('toggle', event => {
    const panel=event.target;
    if (!panel.matches?.('details:is([data-schema-table],[data-schema-preview],[data-schema-other])') || !panel.closest('.battle-table-browser')) return;
    const {schemaTable,schemaPreview,schemaOther}=panel.dataset;
    if (schemaOther!=null) { KB.schema.other=panel.open; return; }
    const entries=schemaTable!=null?KB.schema.tables:KB.schema.previews, name=schemaTable ?? schemaPreview;
    if (panel.open) entries.add(name);
    else entries.delete(name);
    if (schemaPreview!=null && panel.open && !panel.lastElementChild.hasChildNodes()) {
      panel.lastElementChild.innerHTML=battleTableRows(name);
    }
  },true);
  function battleQueryHelp(f) {
    const ids = f.noHint ? ['select'] : f.task.concepts || ['select'];
    const names = new Set(f.task.datasets || f.task.tables || []);
    const concepts = ids.filter(id=>id!=='select').concat(ids.includes('select')?['select']:[]).map(concept).filter(Boolean);
    const [first, ...more] = (concepts.length ? concepts : [concept('select')]).map(c => {
      const teacher=sqlTeacher(c.id);
      const reminder=c.id==='sort'
        ? 'ORDER BY chooses the column that sets the order. DESC puts text from Z to A, numbers from largest to smallest, or dates from newest to oldest. Each row stays together.'
        : c.body;
      const example = Learning.annotate({sql:c.code});
      const sharedTables = new Set(example.datasets.filter(name=>names.has(name)));
      const code = SqlEd.tokens(c.code).map(([kind,value])=>
        kind === 'w' && sharedTables.has(value.toLowerCase()) ? 'example_' + value : value).join('');
      return `<section class="battle-help-concept"><h4>${esc(c.title)}</h4><p>${esc(reminder)}</p><details class="lesson"><summary>Practice example</summary><pre class="code">${codeHL(code)}</pre></details><button class="btn sm quiet" data-a="markteacher" data-id="${c.id}">${S.sqlLesson===c.id && S.trackedTask==="sql-lesson" ? "Marked for after battle" : "Mark teacher"} · ${esc(teacher.name)} · ${esc(tName(teacher.region))}</button></section>`;
    });
    const tip = f.task.tip && !f.hints.some(h=>h.includes('class="fh tip"'))
      ? '<button class="btn sm quiet" data-a="ftip">Question tip · assisted practice</button>' : '';
    const choices = f.noHint ? '<p>No hints are available for this opponent.</p>' :
      `<p class="battle-help-cost">Read the examples freely. Hints can reduce action power and practice credit.</p><div class="row wrap">${tip}${fHintBtn()}</div>`;
    return `<h3>Help with this query</h3>${f.hints.join('')}${first}${choices}${more.join('')}`;
  }
  function queryReferenceHTML(view) {
    const c = ctx(), t = c?.task || KB.task; if (!t) return '<p>No question is open.</p>';
    if (t.sandbox && view==='help') return '<h3>Sandbox SQL</h3><p>Run SQL on disposable practice data.</p>';
    if (view === 'tables') return (t.tables || KB.tables).map(n => {
      const data = queryTableData(t,n);
      return `<section class="query-table"><h3>${esc(n)}</h3><div class="ret">${(t.columns?.[n] || COLS[n] || data?.cols || []).map(x=>`<code>${esc(x)}</code>`).join('')}</div>${data ? tableHTML(data,12) : ''}</section>`;
    }).join('') || '<p>This action has no source tables.</p>';
    if (t.countForm) return '<h3>Hi-Lo counting with SQL</h3><p>Use CASE to give each practice row a value, then SUM those values for one count.</p><p>'+esc(t.detail)+'</p>';
    if (Q?.kind === 'intro') return `<h3>Your first query</h3><p>SELECT chooses columns. FROM identifies the table.</p>${t.tip ? `<p>${esc(t.tip)}</p>` : ''}<details class="lesson"><summary>Study one answer</summary><div class="lb"><pre class="code">${codeHL(t.sql)}</pre></div></details>`;
    if (Q?.kind === 'learning') return `<h3>Practice help</h3><p>This attempt counts as assisted practice. Help costs no resources.</p>${KB.practiceAnswer?`<pre class="code">${codeHL(t.sql)}</pre>`:(t.concepts||[]).map(id=>conceptHTML(id,false)).join('')}<button class="btn sm" data-a="learnshow">Study one answer</button>`;
    if (Q?.kind === 'town-quest') return '<h3>SQL exercise</h3><p>Open Tables to inspect the samples for this query.</p>';
    if (F?.act === 'fight') return battleQueryHelp(F);
    if(!c)return '<h3>Write a query</h3><p>Choose a command or a table to add it to your query.</p>';
    const hint = c?.hint || 0, max = c?.noHint ? 0 : Q?.kind === 'contract' ? 3 : 1, level = hint+1, cost = hintCost(level,c?.r || here());
    let expected = ''; try { const w=t.curriculum?ProfessionCurriculum.target(t,curriculumSQL):Engine.target(t); expected=`<details class="lesson"><summary>Expected result</summary><div class="lb">${Q&&!Q.roll?tableHTML(w,8):`<p>${w.rows.length} rows · ${esc(w.cols.join(', '))}</p>`}</div></details>`; } catch (_) {}
    return `<h3>Help with this query</h3>${t.tip?`<p>${esc(t.tip)}</p>`:''}${c?.hints?.join('')||''}${hint<max?`<button class="btn sm" data-a="hint">${level===1?'Hint':level===2?'Answer shape':'Show answer'} · ${cost?(S.hints>0?'1 Hint Key':cost+' gold'):'free'}</button>`:''}${expected}${Q?.lesson?lessonHTML(Q.lesson,false):''}`;
  }
  function kbDraw() {
    const el = $('#kb'); if (!el) return; const key = (k, cls, lab, name) => `<button type="button" class="k ${cls || ''}" data-k="${esc(k)}"${name?` aria-label="${name}"`:''}>${lab || esc(k)}</button>`;
    const battle = el.parentElement.classList.contains('battle-query-editor');
    const fight = battle && el.closest('#fight') && F?.st==='prompt' ? F : null;
    const verb = battle&&(!fight||fight.live)&&Q?.req?.op!=='offer'&&!FI?.timed ? 'Run' : KB.run;
    const action = (verb===KB.run?'':'<b>'+esc(KB.run)+'</b>')+(fight?'<small id="f-odds">'+fOdds()+'</small>':'');
    const commonSymbols = [[',','Comma'],['*','Star'],["'",'Single quote']];
    const schemaScroll = el.querySelector('.battle-table-browser')?.scrollTop || 0;
    const run = `<button type="button" class="k go" ${KB.task.sandbox?'data-a="conrun"':'data-fn="run"'}${ready ? '' : ' disabled'}>${esc(ready ? verb : 'Opening…')}</button>`;
    const tool = (id, label, action, icon) => `<button type="button" class="k kb-b${KB.list === id ? ' on' : ''}" ${action} aria-label="${label}" title="${label}" aria-pressed="${KB.list===id}"><span class="sql-tool-icon sql-tool-${id}" aria-hidden="true">${icon}</span></button>`;
    const battleTools=KB.task.sandbox?'':tool('tables','Tables','data-a="ftables"','')+
      tool('help','Help',el.closest('#enc.q')?'data-a="help"':'data-a="queryhelp"','?');
    const bar = battle ? `<div class="kbar" aria-label="Query reference tools">${tool('cmd','Commands','data-fn="lcmd"','&gt;_')}${battleTools}</div>`
      : `<div class="kbar${KB.list?' with-return':''}"><button type="button" class="k kb-b${KB.list === 'cmd' ? ' on' : ''}" data-fn="lcmd" aria-pressed="${KB.list==='cmd'}">Commands</button><button type="button" class="k kb-b${KB.list === 'fld' ? ' on' : ''}" data-fn="lfld" aria-pressed="${KB.list==='fld'}">Columns</button><button type="button" class="k kb-b" data-fn="fmt">Format</button>${KB.list?'<button type="button" class="k fn" data-fn="ldone">Keyboard ↵</button>':''}</div>`;
    let reference = '';
    if (KB.list === 'tables' || KB.list === 'help') {
      reference = battle && KB.list === 'tables' ? battleTableBrowser() : `<div class="query-reference" role="region" aria-label="${KB.list==='tables'?'Tables for this query':'Query help'}">${queryReferenceHTML(KB.list)}</div>`;
      if (!battle) { el.className='kb reference'; el.dataset.view=KB.list; el.innerHTML=bar+reference+`<div class="row last">${run}</div>`; return; }
    }
    el.dataset.view=KB.list || 'keyboard';
    if (KB.list === 'cmd' || KB.list === 'fld') { const li = kbInsertButton;
      const common = commonSymbols.map(([symbol])=>symbol), symAll = (SqlEd.LISTS.find(([g]) => g === 'Symbols') || ['', []])[1].filter(x => !common.includes(x));
      const isCommand = token => !battle || /[a-z]/i.test(token);
      const learned = SqlEd.LISTS.filter(([group])=>group!=='Symbols')
        .map(([group,tokens])=>[group,tokens.filter(token=>isCommand(token)&&(cmdHas(token)||KB.task.referenceCommands?.includes(token)))])
        .filter(([,tokens])=>tokens.length);
      const listed=new Set(SqlEd.LISTS.flatMap(([,tokens])=>tokens.map(token=>token.toUpperCase())));
      const extra=[...new Set(Learning.CONCEPTS.filter(c=>learningState().introduced[c.id]).flatMap(c=>c.commands))]
        .filter(token=>isCommand(token)&&!listed.has(token.toUpperCase()));
      if(extra.length)learned.push(['More from your lessons',extra]);
      const symbolMenu = battle ? '' : `<div class="lgrid ltop">${common.map(x => li(x, 'sy')).join('')}<button type="button" class="li lsym${KB.lsym ? ' on' : ''}" data-fn="lsym">Symbols ${KB.lsym ? '▴' : '▾'}</button></div>` + (KB.lsym ? `<div class="lgrid lsyms">${symAll.map(x => li(x, 'sy')).join('')}</div>` : '');
      const groups = KB.list === 'cmd' ? symbolMenu + (learned.length ? learned.map(([g, xs]) => `<p class="lg">${g}</p><div class="lgrid">${xs.map(x => li(x, 'kw')).join('')}</div>`).join('') : '<p class="cap2 lnone">Commands appear here as lessons teach them. You can always type any command.</p>')
        : (() => { const mine = KB.tables, rest = KB.task.schemaOnly ? [] : World.ORDER.filter(t => !mine.includes(t)), tb = t => `<p class="lg">${li(t, 'tb', esc(t))}</p><div class="lgrid">${(KB.task.columns?.[t] || COLS[t] || []).map(c => li(c, 'cl')).join('')}</div>`; return mine.map(tb).join('') + (rest.length ? `<p class="lg lg2">Other tables</p>` + rest.map(tb).join('') : ''); })();
      const shortcuts = battle && Q?.kind==='learning' && !Q.independent && KB.list==='cmd' && KB.tables.length===1
        ? '<div class="report-fields"><div class="lg">Table '+li(KB.tables[0],'tb')+'</div><p class="lg">Columns</p><div class="lgrid">'+
          (KB.task.columns?.[KB.tables[0]]||COLS[KB.tables[0]]||[]).map(c=>li(c,'cl')).join('')+'</div></div>' : '';
      reference = `<div class="klist" id="klist" role="region" aria-label="${KB.list==='cmd'?'Commands':'Columns'}">${groups}${shortcuts}</div>`;
      if (!battle) { el.className = 'kb listing'; el.innerHTML = bar + reference + `<div class="row last"><button type="button" class="k sy ksy" data-ins="," aria-label="Comma">,</button><button type="button" class="k sy ksy" data-ins="*" aria-label="Star">*</button><button type="button" class="k fn ret" data-fn="ret" aria-label="New line">Return ↵</button><button type="button" class="k fn" data-fn="del" aria-label="Delete">⌫</button>${run}</div>`; return; }
    }
    const demo = battle && (el.closest('.spar-watch') || (Q?.kind === 'cargo' && el.closest('#enc.cargo-lesson')));
    const expanded = !battle || demo || KB.expanded;
    const showRows = expanded && !KB.sys;
    const toggle = battle && !demo && !KB.sys ? `<button type="button" class="k fn keyboard-toggle" data-fn="keys" aria-expanded="${showRows}">${showRows ? 'Hide keys' : 'Show keys'}</button>` : '';
    const phone = `<button type="button" class="k fn${battle && !demo && !showRows ? ' phone-keyboard' : ''}" data-fn="sys" aria-label="Switch between the game keyboard and the phone keyboard">${KB.sys ? 'game keys' : battle && !demo && !showRows ? 'Phone' : '⌨'}</button>`;
    const numbers = ['1','2','3','4','5','6','7','8','9','0'];
    const L = !KB.sym ? [['q','w','e','r','t','y','u','i','o','p'], ['a','s','d','f','g','h','j','k','l'], ['z','x','c','v','b','n','m']]
      : battle ? [numbers, ['(',')','=','<','>','<=','>=','<>','!=','_'], ['-','+','/','%',';','.','|','||','!']]
      : [numbers, ['(',')',"'",'=','<','>',',','.','_','%'], ['-','+','/','*',';','|','!']];
    const up = s => KB.shift && !KB.sym ? s.toUpperCase() : s, del = '<button type="button" class="k fn" data-fn="del" aria-label="Delete">⌫</button>';
    const letters = !showRows ? '' : `<div class="row r0">${L[0].map(k => key(up(k))).join('')}</div><div class="row r2">${L[1].map(k => key(up(k))).join('')}</div><div class="row">${KB.sym ? '' : `<button type="button" class="k fn${KB.shift ? ' on' : ''}" data-fn="shift" aria-label="Capital">⇧</button>`}${L[2].map(k => key(up(k))).join('')}${del}</div>`;
    el.className = 'kb' + (KB.sys ? ' sys' : '');
    const keys = letters + `<div class="row last">${battle || KB.sys ? '' : `<button type="button" class="k fn" data-fn="sym">${KB.sym ? 'abc' : '123'}</button>`}${toggle}${phone}${battle || KB.sys || KB.sym ? '' : commonSymbols.map(([k])=>key(k,'ksy')).join('')}${showRows ? key(' ', 'sp', 'space') : del}<button type="button" class="k fn ret" data-fn="ret" aria-label="New line">⏎</button>${battle ? '<button type="button" class="k fn" data-fn="fmt">Format</button>' : run}</div>`;
    const symbolRail = !battle || KB.sys ? '' : `<div class="battle-query-symbols" role="group" aria-label="SQL symbols">${commonSymbols.map(([symbol,name])=>key(symbol,'',null,name)).join('')}<button type="button" class="k symbol-toggle" data-fn="sym">${KB.sym?'Letters':'Symbols'}</button></div>`;
    const practice = battle ? el.closest('.qp').querySelector('.practice-sql') : null;
    el.innerHTML = battle ? `<aside class="battle-query-reference" aria-label="SQL reference">${bar}${reference}</aside><div class="battle-query-controls${!expanded && !KB.sys ? ' is-keyboard-collapsed' : ''}">${symbolRail}<div class="battle-query-keys${KB.sym?' symbols-mode':''}">${keys}</div><div class="battle-query-run"><div class="battle-query-submit">${run}${action}</div></div></div>` : bar + keys;
    if (Q?.kind === 'cargo' && el.closest('#enc.cargo-lesson')) {
      for (const group of el.querySelectorAll('.battle-query-reference,.battle-query-symbols,.battle-query-keys')) group.inert = true;
      const run = el.querySelector('[data-fn=run]');
      run.disabled = !Q.demoReady;
      const target = el.querySelector(Q.cargoControl || '[data-fn=run]');
      if (target) target.dataset.cargoFocus = '';
    }
    if (practice) el.querySelector('.battle-query-run').append(practice);
    if (battle && KB.list === 'tables') el.querySelector('.battle-table-browser').scrollTop = schemaScroll;
  }
  const kbFocus = () => { const ta = $('#sql'); if (ta && !KB.sys) { try { ta.focus({ preventScroll: true }); } catch (e) { } } };
  let HLT = null; const hlTables = () => HLT || (HLT = new Set(World.ORDER.concat(PracticeBank.tableNames, ['my_skills', 'bestiary', 'my_bag', 'my_materials', 'recipes']).map(t => t.toLowerCase())));
  function hlSync() { const ta = $('#sql'), pre = $('#sqlhl'); if (!ta || !pre) return; const foc = document.activeElement === ta || !KB.sys; pre.innerHTML = SqlEd.hl(ta.value, hlTables(), foc ? ta.selectionEnd : null) + '\n'; pre.scrollTop = ta.scrollTop; pre.classList.toggle('ph', !ta.value); }
  function kbGrow() { const ta = $('#sql'); if (!ta) return; saveLessonDraft(ta); saveHookedDraft(ta); if (ta.closest('.battle-query-editor')) { hlSync(); return; } const style=getComputedStyle(ta),min = parseFloat(style.minHeight) || 52, lh = 16 * 1.3, max = parseFloat(style.getPropertyValue('--query-max-height'))||Math.round(lh * 6 + 16); ta.style.height = 'auto'; const h = Math.min(max, Math.max(min, ta.scrollHeight + 2)); ta.style.height = h + 'px'; if (ta.selectionStart >= ta.value.length) ta.scrollTop = ta.scrollHeight; hlSync(); if (h !== ta._h) { ta._h = h; fitAll(); } }
  document.addEventListener('selectionchange', () => { if (document.activeElement && document.activeElement.id === 'sql') hlSync(); });
  document.addEventListener('scroll', e => { if (e.target && e.target.id === 'sql') { const pre = $('#sqlhl'); if (pre) pre.scrollTop = e.target.scrollTop; } }, true);
  function insert(text, word) {
    const ta = $('#sql') || $('#view #sql'); if (!ta) return; let s = ta.selectionStart; const e = ta.selectionEnd, before = ta.value.slice(0, s), prev = before.slice(-1); let t = text;
    if (word) { if (prev && /[A-Za-z0-9_,)'*]/.test(prev)) t = ' ' + t; if (!/\($/.test(text)) t += ' '; }
    else if (text === ',') { if (prev === ' ' && /\S $/.test(before)) s--; t = ', '; }
    else if (text === '*') { t = (prev && /[A-Za-z0-9_,]/.test(prev) ? ' ' : '') + '* '; }
    ta.setRangeText(t, s, e, 'end');
  }
  // the word just before the caret becomes capitals if it is SQL; functions only when a bracket follows. Text in quotes is left alone.
  function upWord(ta, bracket) { const s = ta.selectionStart, before = ta.value.slice(0, s); if ((before.match(/'/g) || []).length % 2) return; const m = /([A-Za-z_]+)$/.exec(before); if (!m) return; const w = m[1], lw = w.toLowerCase();
    if ((SqlEd.UPWORD.has(lw) || (bracket && SqlEd.FN.has(lw))) && w !== w.toUpperCase()) { ta.setRangeText(w.toUpperCase(), s - w.length, s, 'end'); } }
  function listIns(ta, v, cl) { const before = ta.value.slice(0, ta.selectionStart), line = before.split('\n').pop();
    if (cl.contains('sy')) { if (/^[,()]$/.test(v)) upWord(ta, v === '('); insert(v, false); return; }
    upWord(ta); if (SqlEd.STARTS_LINE.has(v) && line.trim()) { const sp = (/ +$/.exec(ta.value.slice(0, ta.selectionStart)) || [''])[0].length; if (sp) ta.setRangeText('', ta.selectionStart - sp, ta.selectionStart, 'end'); ta.setRangeText('\n' + (/^\s*/.exec(line) || [''])[0].replace(/  $/, ''), ta.selectionStart, ta.selectionEnd, 'end'); }
    insert(v, true); if (cl.contains('tb')) KB.tbl = v; }
  const fitAll = () => fitPanel();
  function setKeyboardMode(ta, native) {
    const start = ta.selectionStart, end = ta.selectionEnd;
    KB.sys = native;
    ta.inputMode = native ? 'text' : 'none';
    if (document.activeElement === ta) ta.blur();
    kbDraw();
    // iOS requires focus during the user gesture to open its keyboard.
    ta.focus({preventScroll:true});
    ta.setSelectionRange(start, end);
    kbGrow();
    vvFit();
  }
  function kbPress(b) {
    const ta = $('#sql'), d = b.dataset; if (!ta) return;
    if (d.fn === 'run') return ACT.run();
    if (d.fn === 'lcmd' || d.fn === 'lfld') return kbView(d.fn.slice(1));
    if (d.fn === 'ldone') { KB.list=null;kbDraw();fitAll();if(KB.sys)ta.focus({preventScroll:true});else kbFocus();return; }
    if (d.fn === 'fmt') { if (ta.value.trim()) { ta.value = SqlEd.format(ta.value); ta.setSelectionRange(ta.value.length, ta.value.length); } return kbGrow(); }
    if (d.fn === 'ret') { const b0 = ta.value.slice(0, ta.selectionStart); upWord(ta); const cur = ta.value.slice(0, ta.selectionStart).split('\n').pop(), ind = (/^\s*/.exec(cur) || [''])[0], one = /^\s*(WHERE|HAVING|ON|JOIN|LEFT JOIN)\b/i.test(cur) ? '  ' : ''; ta.setRangeText('\n' + ind + one, ta.selectionStart, ta.selectionEnd, 'end'); return kbGrow(); }
    if (d.ins != null) { listIns(ta, d.ins, b.classList); return kbGrow(); }
    if (d.fn === 'shift') { KB.shift = !KB.shift; return kbDraw(); }
    if (d.fn === 'keys' || d.fn === 'sym') {
      const focused = b === document.activeElement;
      if (d.fn === 'keys') {
        KB.expanded = !KB.expanded;
        KB.sym = KB.shift = false;
      } else {
        KB.expanded = true;
        KB.sym = !KB.sym;
      }
      kbDraw();
      if (focused) $(`#kb [data-fn=${d.fn}]`)?.focus({preventScroll:true});
      fitAll();
      return;
    }
    if (d.fn === 'lsym') { KB.lsym = !KB.lsym; return kbDraw(); }
    if (d.fn === 'sys') return setKeyboardMode(ta, !KB.sys);
    if (d.fn === 'del') { const s = ta.selectionStart, e = ta.selectionEnd; if (s !== e) ta.setRangeText('', s, e, 'end'); else if (s > 0) ta.setRangeText('', s - 1, s, 'end'); return kbGrow(); }
    if (d.tb != null) { if (d.tb === '+') KB.tables = World.ORDER.slice(); else { if (!new RegExp('\\b' + d.tb + '\\s*$', 'i').test(ta.value.slice(0, ta.selectionStart))) insert(d.tb, true); KB.tbl = d.tb; } kbDraw(); return kbGrow(); }
    if (d.k == null) return; // Action buttons such as Sandbox Run have their own click handler.
    const word = b.classList.contains('kw') || b.classList.contains('cl'); if (/^[ ,()]$/.test(d.k)) upWord(ta, d.k === '('); insert(d.k, word); if (KB.shift && !word) { KB.shift = false; kbDraw(); } kbGrow();
  }
  // a touch that redraws the screen is followed by a click on whatever now sits under the finger: ignore that click
  let kbRep = 0, tapT = 0; const ghost = e => e.detail!==0 && !FAST() && tapT > 0 && performance.now() - tapT < 450 && e.target.tagName !== 'CANVAS' && !e.target.closest('#kb');
  document.addEventListener('pointerdown', e => {if(e.target?.tagName==='CANVAS')tapT=performance.now();else if(!e.target.closest?.('#kb'))tapT=0;}, true);
  /* Which key a touch means. On the letters, a touch goes to the nearest key, gaps included, the way the phone's own keyboard behaves. The command, table and column
     buttons above need a touch well inside them, and right after a letter only their upper part counts, so a thumb landing a little high on the top letter row types a letter, not a command. */
  let kbLetterT = 0; const KLOG = [];
  function kbPick(kb, x, y, tgt) {
    const chip = tgt && tgt.closest('.chips .k'), now = performance.now(); if (!x && !y && tgt && tgt.closest('.k')) return [tgt.closest('.k'), 'on key'];   // an event with no position (keyboard access, tests): take its target
    if (chip) { const r = chip.getBoundingClientRect(), recent = now - kbLetterT < 350; if (x < r.left + 2 || x > r.right - 2) return [null, 'chip edge']; if (y > r.bottom - (recent ? r.height * .45 : 3)) return [null, recent ? 'chip low after letter' : 'chip edge']; return [chip, 'chip']; }
    if (tgt && tgt.closest('.chips')) return [null, 'chip gap'];
    const barb = tgt && tgt.closest('.kbar .k, .row.last .k, .battle-query-run .k, .battle-query-symbols .k'); if (barb) return [barb, 'on key'];
    if (tgt?.closest('.battle-query-controls')&&!tgt.closest('.battle-query-keys')) return [null, 'outside keyboard'];
    const own = tgt && tgt.closest('.row .k'); if (own) return [own, 'on key'];
    if (tgt?.closest('.is-keyboard-collapsed')) return [null, 'shortcut gap'];
    const rows = [...(kb.querySelector('.battle-query-keys') || kb).querySelectorAll(':scope > .row')]; if (!rows.length) return [null, 'no rows']; if (y < rows[0].getBoundingClientRect().top - 12) return [null, 'above letters'];
    let best = null, bd = 1e9; for (const row of rows) for (const k of row.querySelectorAll('.k')) { const r = k.getBoundingClientRect(), dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0, dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0, d = dx * dx + dy * dy * 1.4; if (d < bd) { bd = d; best = k; } }
    return [best, bd ? 'nearest' : 'on key'];
  }
  function kbLog(k, why, dt) { const lab = k ? (k.dataset.fn || k.dataset.tb || k.dataset.k || '?') : '—'; KLOG.push(`${lab === ' ' ? '␣' : lab}${why === 'on key' || why === 'chip' ? '' : ' (' + why + ')'} +${Math.round(dt)}ms`); if (KLOG.length > 10) KLOG.shift(); const el = $('#klog'); if (el) el.textContent = KLOG.slice().reverse().join('  ·  '); }
  let LT = null;
  document.addEventListener('pointerdown', e => { const it = e.target.closest && e.target.closest('#klist .li'); if (it) { LT = { it, x: e.clientX, y: e.clientY }; e.preventDefault(); } }, true);
  document.addEventListener('pointermove', e => { if (LT && Math.hypot(e.clientX - LT.x, e.clientY - LT.y) > 9) LT = null; }, true);
  document.addEventListener('pointerup', e => { if (!LT) return; const it = LT.it; LT = null; it.classList.add('dn'); setTimeout(() => it.classList.remove('dn'), 120); kbPress(it); }, true);
  document.addEventListener('pointercancel', () => { LT = null; }, true);
  document.addEventListener('pointerdown', e => {
    // Keep instructions, reference and example taps from dismissing the phone keyboard before
    // the click is delivered. Leave table text selectable.
    if (e.pointerType === 'touch' && KB.sys && document.activeElement?.id === 'sql' &&
        e.target.closest?.('.query-instructions > summary, .battle-query-reference :is(button,summary), .practice-sql button')) e.preventDefault();
  }, true);
  document.addEventListener('pointerdown', e => { const kb = e.target.closest && e.target.closest('#kb'); if (!kb || e.target.closest('.query-reference, .battle-table-browser summary, .battle-table-rows, .battle-query-reference [data-a], .practice-sql')) return; e.preventDefault(); if (e.target.closest('#klist')) return; const t0 = performance.now(), dt = t0 - (tapT || t0);
    const [k, why] = kbPick(kb, e.clientX, e.clientY, e.target); if (S && S.klog) kbLog(k, why, dt); if (!k || k.disabled) return; tapT = t0; if (k.closest('.row') && !k.dataset.fn) kbLetterT = t0; k.classList.add('dn'); setTimeout(() => k.classList.remove('dn'), 110); kbPress(k); if (k.dataset.fn === 'del') { clearTimeout(kbRep); const again = () => { const b = $('#kb [data-fn="del"]'); if (!b) return; kbPress(b); kbRep = setTimeout(again, 70); }; kbRep = setTimeout(again, 380); } });
  document.addEventListener('click', e => {
    const key = e.detail === 0 && e.target.closest('.battle-query-editor #kb button:is([data-fn],[data-k],[data-ins])');
    if (key && !key.disabled) kbPress(key);
  });
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => clearTimeout(kbRep));
  // Safari's visible rectangle can change independently of the layout viewport.
  // Leave intentional pinch zoom under browser control.
  const phoneShell = matchMedia('(pointer: coarse)');
  function nativeEditorFocused() {
    const field=document.activeElement;
    return field?.isContentEditable || (!!field?.matches('input:not([type]),input[type=text],input[type=search],input[type=email],input[type=number],input[type=password],textarea') &&
      !field.readOnly && field.inputMode!=='none');
  }
  function canRestorePhoneOrigin() {
    const vv=window.visualViewport;
    return phoneShell.matches && (!vv || Math.abs(vv.scale-1)<.01) &&
      (!nativeEditorFocused() || (vv && vv.height>=document.documentElement.clientHeight-1));
  }
  function revealNativeField(field, scroller, vv) {
    const panel = scroller.getBoundingClientRect();
    const input = field.getBoundingClientRect();
    const contentTop = panel.top + scroller.clientTop;
    const top = Math.max(contentTop, vv.offsetTop);
    const bottom = Math.min(contentTop + scroller.clientHeight, vv.offsetTop + vv.height);
    if (bottom - top < input.height) return;
    const margin = Math.min(6, (bottom - top - input.height) / 2);
    // Scroll the panel without changing focus or disturbing composing text.
    if (input.top < top + margin) scroller.scrollTop += input.top - top - margin;
    else if (input.bottom > bottom - margin) scroller.scrollTop += input.bottom - bottom + margin;
  }
  function fitTitleEditor(vv) {
    const title = $('#title');
    const deletion = title.classList.contains('world-delete-verify');
    const fieldId = deletion ? 'delete-phrase' : 'cr-name';
    const inset = deletion ? '--delete-keyboard-inset' : '--creation-keyboard-inset';
    const field = document.activeElement;
    if (!phoneShell.matches || field?.id !== fieldId || !vv || vv.height < field.offsetHeight) {
      title.style.removeProperty(inset);
      return;
    }
    // The phone shell normally tracks the visual viewport. During rotation
    // it can fall back to layout height, leaving part of the panel covered.
    const visibleBottom = vv.offsetTop + vv.height;
    const covered = Math.max(0, $('#app').getBoundingClientRect().bottom - visibleBottom);
    title.style.setProperty(inset, covered + 'px');
    const group = deletion && field.closest('.delete-entry');
    const visibleHeight = Math.min(title.clientHeight, vv.height);
    revealNativeField(group && group.offsetHeight + 12 <= visibleHeight ? group : field, title, vv);
  }
  function vvFit() {
    const vv = window.visualViewport;
    const app = $('#app');
    if (phoneShell.matches) {
      const root = document.documentElement.style;
      const layout = document.documentElement;
      // Only menus and panels scroll in the game. Keyboard dismissal can leave
      // a displaced root even when the browser paints the game at its old origin.
      if (canRestorePhoneOrigin()) {
        const scroller=document.scrollingElement;
        if(scroller && (scroller.scrollTop || scroller.scrollLeft))scroller.scrollTo(0,0);
      }
      // iOS can deliver a resize for the new orientation with the old visible
      // rectangle. Let the fixed CSS shell track the layout until they agree.
      const stalePortrait = vv && layout.clientWidth > layout.clientHeight &&
        (vv.height > vv.width || (vv.width <= layout.clientHeight + 2 && vv.width * 1.5 < layout.clientWidth));
      if (vv && Math.abs(vv.scale - 1) < .01 && vv.width > 0 && vv.height > 0 &&
          vv.width <= layout.clientWidth + 2 && !stalePortrait) {
        root.setProperty('--screen-left', (window.scrollX + Math.max(0, Math.min(vv.offsetLeft, layout.clientWidth - vv.width))) + 'px');
        root.setProperty('--screen-top', (window.scrollY + Math.max(0, Math.min(vv.offsetTop, layout.clientHeight - vv.height))) + 'px');
        root.setProperty('--screen-width', vv.width + 'px');
        root.setProperty('--screen-height', vv.height + 'px');
      } else {
        for (const edge of ['left','top','width','height']) root.removeProperty('--screen-' + edge);
      }
    }
    const editingSql = KB.sys && document.activeElement?.id === 'sql';
    const keyboardVisible = vv && Math.abs(vv.scale-1)<.01 && window.innerHeight - vv.height > 1;
    app.classList.toggle('native-keyboard', !!(editingSql && keyboardVisible));
    // Only lift a dock by the portion still covered after the shell has resized.
    const covered = vv ? Math.max(0, app.getBoundingClientRect().bottom - vv.offsetTop - vv.height) : 0;
    app.style.setProperty('--kb', (editingSql ? covered : 0) + 'px');
    app.style.setProperty('--boat-kb', (document.activeElement?.id === 'boat-name' ? covered : 0) + 'px');
    const field = document.activeElement;
    const sheetEditor = phoneShell.matches && keyboardVisible && nativeEditorFocused() && field.closest('#sheet .sheet-card');
    app.classList.toggle('native-sheet-keyboard', !!sheetEditor);
    if (sheetEditor) {
      app.style.setProperty('--sheet-keyboard-inset', covered + 'px');
      revealNativeField(field, sheetEditor, vv);
    }
    fitTitleEditor(vv);
    fitPanel();
    if (editingSql && keyboardVisible && field.closest('.battle-query-editor')) {
      // Resizing the workspace can clip the existing selection without scrolling the textarea.
      const highlight = $('#sqlhl'), caret = highlight?.querySelector('.caret');
      if (caret) {
        const box = field.getBoundingClientRect(), cursor = caret.getBoundingClientRect();
        const top = box.top + field.clientTop, bottom = top + field.clientHeight;
        if (cursor.top < top) field.scrollTop += Math.floor(cursor.top - top);
        else if (cursor.bottom > bottom) field.scrollTop += Math.ceil(cursor.bottom - bottom);
        highlight.scrollTop = field.scrollTop;
      }
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', settlePhoneViewport);
    window.visualViewport.addEventListener('scroll', vvFit);
  }
  // Safari can move the document without a corresponding visualViewport event.
  window.addEventListener('scroll', vvFit, {passive:true});
  let rotationFits = [];
  function settlePhoneViewport() {
    for (const timer of rotationFits) clearTimeout(timer);
    vvFit();
    requestAnimationFrame(() => {
      // WebKit may retain its old hit-test origin after keyboard dismissal
      // even if the reported root scroll position has already reached zero.
      if(canRestorePhoneOrigin()) {
        const scroller=document.scrollingElement;
        if(scroller)scroller.scrollTop=0;
      }
      vvFit();
    });
    // Browser chrome can finish moving after the last orientation event.
    rotationFits = [100, 350, 750].map(delay => setTimeout(vvFit, delay));
  }
  window.addEventListener('pageshow', settlePhoneViewport);
  window.addEventListener('orientationchange', settlePhoneViewport);
  window.addEventListener('focus', settlePhoneViewport);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) settlePhoneViewport();
  });
  document.addEventListener('focusin', vvFit); document.addEventListener('focusout', settlePhoneViewport);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'sql') { if (e.data && /^[ ,()\n]$/.test(e.data)) { const ta = e.target, s = ta.selectionStart; ta.setSelectionRange(s - 1, s - 1); upWord(ta, e.data === '('); const t = ta.selectionStart + 1; ta.setSelectionRange(t, t); } kbGrow(); } });

  /* ---------- rewards ---------- */

  /* ---------- learned commands (world-wide): A.cmds[lesson] is 1 once the lesson is opened (its commands join the Commands panel) and 2 once a correct query has used one of them ---------- */
  const cmdTitle = k => k === 'intro' ? 'SELECT and FROM' : ((CONTRACTS.find(c => c.id === k) || {}).lesson || {}).title || k;
  const cmdSet = () => A.cmds || (A.cmds = {});
  function cmdTeach(k) { if (!CMDS[k] || cmdSet()[k]) return; A.cmds[k] = 1; if (!CMDS.intro.every(x => CMDS[k].includes(x))) toast('New SQL concept · ' + cmdTitle(k)); }
  const cmdHas = label => Object.keys(cmdSet()).some(k => CMDS[k] && CMDS[k].includes(label)) || Learning.CONCEPTS.some(c=>learningState().introduced[c.id]&&c.commands.some(t=>t.toUpperCase()===label.toUpperCase()));
  function cmdUsed(label, tk) { const core = []; for (const t of SqlEd.tokens(label)) { if (t[0] === 'w') core.push(t[1].toUpperCase()); else if (t[0] !== 'ws') break; }
    if (!core.length) return tk.some(x => x[1] === label); const br = label.includes('(');
    for (let i = 0; i + core.length <= tk.length; i++) if (core.every((w, j) => tk[i + j][0] === 'w' && tk[i + j][1].toUpperCase() === w) && (!br || (tk[i + core.length] && tk[i + core.length][1] === '('))) return true; return false; }
  function cmdLearn(sql) { if (!sql || !A) return; const tk = SqlEd.tokens(sql).filter(t => t[0] !== 'ws' && t[0] !== 'cm'); let n = 0;
    for (const k of Object.keys(CMDS)) { if (cmdSet()[k] === 2 || !CMDS[k].some(l => cmdUsed(l, tk))) continue; A.cmds[k] = 2; S.hints = (S.hints || 0) + 1; const owner=S,world=A.world;setTimeout(() => {if(S===owner&&A.world===world)toast('Learned ' + cmdTitle(k) + '! +1 Hint Key');}, 700 + 1500 * n++); } }
  function cmdBackfill() { if (!A) return; cmdSet(); for (const sl of A.slots) { if (!sl) continue; if (sl.stats && sl.stats.ok > 0 && !A.cmds.intro) A.cmds.intro = 2; for (const k of Object.keys(CMDS)) { if (k === 'intro' || A.cmds[k] === 2) continue; if (sl.done && sl.done[k]) A.cmds[k] = 2; else if (sl.seen && sl.seen[k] && !A.cmds[k]) A.cmds[k] = 1; } } }
  function trainSql(used, tier, sql, options={}) { introduceConcepts(Learning.conceptsFor(sql));cmdLearn(sql); if (!options.practice && !S.odp && used.includes('cte') && used.includes('window') && (used.includes('join') || used.includes('outer'))) { S.odp = 1; setTimeout(() => toast('Show Odalys Brine what you’ve learned.'), 900); } const cap = Math.min(100, 30 + tier * 10); for (const id of used) { const s = sk(id), r = rusty(id); if (s.v < cap) s.v = Math.min(cap, Math.round((s.v + Math.max(.1, 4.5 * (1 - s.v / cap)) * (r ? 2 : 1)) * 10) / 10); s.t = now(); s.n++; } }
  /* SQL learning is shared by a household; teaching never spends RPG resources. */
  let curriculumSQL = null;
  const activeLearningWorld=()=>A.worlds[A.world];
  const learningHistory = () => A.learningHistory || (A.learningHistory=LearningHistory.fresh());
  function sharedSubmission(question, sql, grade, activity, awaitsRpg = false) {
    if(question.owner!==S||question.world!==A.world)return {accepted:false};
    const world=activeLearningWorld(), scope={worldId:A.world,actorId:S.uid};
    const identity=question.pendingSharedSubmission ||= {...scope,
      presentationId:question.historyPresentation ||= question.workDecision?.receipt || 'presentation-'+rid(),
      attempt:(question.historyAttempt||0)+1,sequence:ProfessionLearning.nextSequence(world,S.uid)};
    return {...ProfessionLearning.recordSubmission(world,{scope,identity,task:question.task,grade,sql,
      at:now(),actorName:S.name,profession:question.profession,activity,
      assisted:question.hint>0||question.shown||PracticeBoot.active,teach:question.mode==='guided',awaitsRpg,
      masteryCircle:question.task.masteryCircle ?? question.task.r}),scope,identity};
  }
  function acceptSharedSubmission(question, receipt) {
    question.historyAttempt=receipt.identity.attempt;
    question.pendingSharedSubmission=null;
    notifySqlProgress(receipt);
  }
  function notifySqlProgress(receipt) {
    if(receipt.mastered)toast('Circle '+masteryNumerals[receipt.masteryCircle]+' mastered · '+SqlMastery.title(activeLearningWorld()).current);
    else if(receipt.newlyReady?.length)toast('Ready to practice in the world: '+receipt.newlyReady.map(id=>concept(id)?.title||id).join(', '));
  }
  let workSqlArm=null;
  function isWorkSqlArmed(){return Boolean(workSqlArm&&workSqlArm.owner===S&&workSqlArm.world===A.world);}
  function clearWorkSql(){workSqlArm=null;}
  function toggleWorkSql(){
    if(isWorkSqlArmed())clearWorkSql();
    else if(S&&!F&&!DU&&!staleDevice())workSqlArm={owner:S,world:A.world};
    return isWorkSqlArmed();
  }
  function workSqlRate(circle,eligible){return eligible?(SqlMastery.summary(activeLearningWorld(),circle)?.bonusPercent||0):0;}
  function workSqlButton(circle,eligible,label){
    const percent=workSqlRate(circle,eligible);
    return percent&&isWorkSqlArmed()?` data-sql-bonus="${percent}" aria-label="${esc(label)} · SQL boost +${percent}% success chance"`:'';
  }
  function workSqlClass(circle,eligible){return workSqlRate(circle,eligible)&&isWorkSqlArmed()?' sql-boost-ready':'';}
  function workSqlToggle(visible){return visible?`<button class="btn sm work-sql-toggle" data-a="sqlwork" aria-label="SQL boost for your next work action" aria-pressed="${isWorkSqlArmed()}">SQL Boost</button>`:'';}
  function prepareWorkSql(circle,operation,component,{insideCommit=false}={}){
    if(!SqlMastery.validCircle(circle)||staleDevice()||PracticeBoot.active)return null;
    const state=S.sqlWork?.v===1?S.sqlWork:(S.sqlWork={v:1,circles:{}});
    const circles=state.circles ||= {};
    if(!Number.isSafeInteger(circles[circle]?.next)||circles[circle].next<1||circles[circle].next>=Number.MAX_SAFE_INTEGER)
      circles[circle]={next:1};
    const sequence=circles[circle];
    const key=`work:${A.world}:${S.uid}:${circle}:${sequence.next}`;
    const pending=sequence.pending;
    const snapshot=pending&&pending.circle===circle&&Number.isInteger(pending.requiredPercent)&&pending.requiredPercent>=0&&
      pending.requiredPercent<=100&&pending.bonusPercent===(100-pending.requiredPercent)/5?pending:SqlMastery.summary(activeLearningWorld(),circle);
    // Store only the stats that freeze this action's policy across reloads.
    sequence.pending={circle,requiredPercent:snapshot.requiredPercent,bonusPercent:snapshot.bonusPercent};
    const receipt='work:'+circle+':'+sequence.next+':'+Math.floor(SqlMastery.actionRoll(key+':'+operation)*4294967296).toString(36);
    const decision=SqlMastery.policy({circle,receipt,kind:'ordinary',component},sequence.pending,
      {armed:isWorkSqlArmed(),roll:()=>SqlMastery.actionRoll(key)});
    if(!insideCommit&&!save())return null;
    return decision;
  }
  function commitWorkSql(decision){
    if(!decision)return;
    const sequence=S.sqlWork.circles[decision.circle];
    sequence.next++;delete sequence.pending;
  }
  const automaticWork=Object.freeze({origin:'automatic'});
  const effectiveWorkGrade=res=>res===automaticWork?'correct':res.grade;
  const independentlyBoosted=(question,res)=>res?.ok&&!question.syntaxError&&!question.hint&&!question.shown&&
    !question.task?.newTeaching&&!PracticeBoot.active?(question.workDecision?.bonusPercent||0):0;
  const workGrade=(question,res)=>question.workDecision?.reason==='voluntary'&&!independentlyBoosted(question,res)?automaticWork:res;
  function workBoostFeedback(base,raised){return raised>base?'<p class="gold">SQL boost · '+formatOdds(raised-base)+' percentage points</p>':'';}
  const formatOdds=value=>Number(value.toFixed(2));
  const workTaskSeed=decision=>Math.floor(SqlMastery.actionRoll(decision.receipt+':question')*4294967296);
  const workshopReady=entity=>entity?.kind==='bench'&&farmReach(entity)&&!staleDevice();
  function sharedSqlResult(grade,outcome,explanation) {
    const model=SqlPresentation.result(grade,{outcome,explanation});
    const work=model.work?sqlOutcomeMark({label:model.work.label,tone:model.work.result,icon:model.work.result==='success'?'✓':'×'}):'';
    return `<div class="sql-outcomes">${sqlOutcomeMark(model.sql)}${work}</div>${model.message?`<p>${esc(model.message)}</p>`:''}`;
  }
  function recordAttempt(session, task, verdict, sql, options={}) {
    if(!session || !task?.sql || !S?.uid || !S.progression) return {accepted:false};
    if(session.owner && session.owner!==S || session.world!=null && session.world!==A.world)return {accepted:false};
    const annotation=Learning.annotate(task), focus=task.targetConceptIds||annotation.concepts;
    const demonstrated=verdict.ok ? (verdict.demonstratedConceptIds||Learning.conceptsFor(sql)).filter(id=>focus.includes(id)) : [];
    const presentation=options.masteryReceipt || (session.historyTask===task && session.historyPresentation) || 'presentation-'+rid();
    const attempt=session.historyPresentation===presentation ? (session.historyAttempt||0)+1 : 1;
    const world=activeLearningWorld(), scope={worldId:A.world,actorId:S.uid};
    const identity={...scope,presentationId:presentation,attempt,sequence:ProfessionLearning.nextSequence(world,S.uid)};
    const receipt=ProfessionLearning.recordSubmission(world,{scope,identity,task,sql,
      grade:{...verdict,demonstratedConceptIds:demonstrated},at:now(),actorName:S.name,
      profession:options.profession||session.profession,activity:options.activity||session.kind||'combat',
      role:options.role||task.role||'ordinary',assisted:options.assisted||PracticeBoot.active,
      awaitsRpg:!verdict.err&&Boolean(options.awaitsRpg||options.rpg),
      masteryCircle:options.masteryCircle??task.masteryCircle??task.r,masteryExcluded:options.masteryExcluded});
    if(!receipt.accepted)return receipt;
    session.historyTask=task;session.historyPresentation=presentation;session.historyAttempt=attempt;
    session.historyScope=scope;session.historyIdentity=identity;
    if(options.rpg)settleAttempt(session,options.rpg);
    if(!options.deferNotice)notifySqlProgress(receipt);
    return receipt;
  }
  function settleAttempt(session, result) {
    return ProfessionLearning.resolveRpg(activeLearningWorld(),{scope:session.historyScope,identity:session.historyIdentity,result});
  }
  const curriculumHostKinds = new Set(['farmnursery','stallkeep','farmmarket','bench','healer','specialist','cartographer','master','student','odalys']);
  function curriculumProfessions() {
    const all=ProfessionCurriculum.catalog().professions;
    const host=CE&&curriculumHostKinds.has(CE.kind)&&Scene.ents().includes(CE)&&farmReach(CE)?CE:null;
    if(host?.kind==='farmnursery'&&host.r===1||!host&&Scene.inHall())return all;
    if(['master','student','odalys'].includes(host?.kind))return all.filter(p=>p.access.hostKind==='specialist');
    return all.filter(p=>p.access.hostKind===host?.kind);
  }
  const practicalOutputs={farming:'oats',harvesting:'oats',taming:'pony',fishing:'fish',smith:'uncommon',alchemy:'tonic',carpentry:'shelf',inscription:'spellscroll'};
  function ilvaWork(actor, region) {
    return actor === S && !PracticeBoot.active && IlvaStory.observe(actor, region, isMain());
  }
  function curriculumPractical(actor,activity,skill,output,region=actor.region) {
    if (['crop','field','nursery','tame','fish','craft','recovery','theft','meditate','bandage'].includes(activity)) ilvaWork(actor, region);
    const project=actor.curriculumPractical;
    if(!project || project.earned) return;
    const fits={farming:'crop',harvesting:'field',taming:'tame',fishing:'fish',smith:'craft',alchemy:'craft',
      carpentry:'craft',inscription:'craft',arms:'spar',arcane:'meditate',healing:'bandage',cartography:'waypoint'};
    const match=project.profession==='rogue'?['theft','recovery'].includes(activity):
      fits[project.profession]===activity&&(activity!=='craft'||project.profession===skill);
    if(match&&(!project.output||project.output===output)){project.earned=true;project.completedActivity=activity;project.completedAt=now();}
  }
  function curriculumRedeem() {
    const work=S.curriculumPractical;
    if(!work?.earned||!curriculumProfessions().some(p=>p.id===work.profession))return toast('Return to the instructor after completing the physical work.');
    LearningHistory.record(learningHistory(),{id:work.key+':practical',actor:S.uid,actorName:S.name,
      profession:work.profession,activity:work.completedActivity,targets:[work.concept],at:work.completedAt,kind:'practiced'});
    delete S.curriculumPractical;
    save();curriculumBoard({id:work.profession});
  }
  function sqlCatalogRows(contexts=[]) {
    const groups=SqlPresentation.practiceRows(ProfessionLearning.catalog(activeLearningWorld()),contexts);
    const first=groups.find(group=>group.circle===1), basics=groups.find(group=>group.circle===0);
    if(first&&basics)first.rows.unshift(...basics.rows);
    return groups.filter(group=>group.circle>0);
  }
  function sqlConceptGroups(groups, row, openCircle=1) {
    return groups.map(({circle,rows})=>`<details class="lesson sql-catalog-circle" data-sql-circle="${circle}"${circle===openCircle?' open':''}>
      <summary>Circle ${ROMAN[circle]}</summary><ul class="sql-concept-list">${rows.map(row).join('')}</ul></details>`).join('');
  }
  const sqlConceptStatus = row => row.ready?'Ready':row.introduced?'Introduced':'';
  function curriculumBoard(d={}) {
    const professions=curriculumProfessions();
    if(!professions.length)return toast('Speak with an instructor or visit the Tallyport nursery.');
    const active=S.curriculumPractical;
    const selection=professions.find(p=>p.id===d.id)||professions.find(p=>p.id===active?.profession)||professions[0];
    const context=professions.length>1?`<label class="sql-catalog-context">Practice context <select id="sql-practice-context">${professions.map(p=>
      `<option value="${esc(p.id)}"${p.id===selection.id?' selected':''}>${esc(p.label)}</option>`).join('')}</select></label>`:'';
    const project=active?.profession===selection.id?`<p>${esc(active.earned?'Practical assignment ready to submit.':
      'Complete a '+selection.fieldWork+' activity'+(active.output?' for '+active.output:'')+' before returning.')}</p>`+
      (active.earned?'<button class="btn solid" data-a="curriculumredeem">Submit physical work</button>':''):'';
    const action=(id,mode,label)=>`<button class="btn sm quiet" data-a="curriculumtask" data-id="${esc(id)}" data-profession="${esc(selection.id)}" data-mode="${mode}">${label}</button>`;
    const rows=sqlConceptGroups(sqlCatalogRows(),row=>`<li data-sql-concept="${esc(row.id)}"><span><b>${esc(row.title)}</b>${sqlConceptStatus(row)?`<small>${sqlConceptStatus(row)}</small>`:''}</span>
      <div class="sql-concept-actions">${row.actions.map(({id,label})=>action(row.id,id==='lesson'?'guided':'ordinary',label)).join('')}
        ${action(row.id,'practical','Guided job')}</div></li>`,d.circle||1);
    sheet(context+project+rows,{layout:'directory',title:'SQL practice'});
    if(d.contextFocus)$('#sql-practice-context')?.focus({preventScroll:true});
  }
  function openCurriculumTask(d) {
    if(F||Q||!curriculumSQL)return toast('Finish the current activity first.');
    if(!d.orderId&&!curriculumProfessions().some(p=>p.id===d.profession))return toast('Visit the relevant instructor or the Tallyport nursery.');
    const row=[...$('#sheet').querySelectorAll('[data-sql-concept]')].find(item=>item.dataset.sqlConcept===d.id);
    const prior=row?{owner:S,world:A.world,circle:Number(row.closest('[data-sql-circle]')?.dataset.sqlCircle),scroll:$('.sheet-card').scrollTop}:null;
    const datasetKey=d.id==='sort'&&d.profession==='farming'&&d.mode==='guided'?'planting_orders':undefined;
    const task=ProfessionLearning.buildTask({conceptId:d.id,profession:d.profession,presentation:d.mode,datasetKey,seed:rid()});
    if(!task?.sql)return toast('This job is unavailable.');
    openQ({kind:'curriculum',owner:S,world:A.world,r:task.circle,profession:d.profession,courseConcept:d.id,
      mode:d.mode,orderId:d.orderId,task:{...task,ask:d.orderId?'Write SQL before you bring in the finished work. '+task.ask:task.ask,learningPrepared:true,schemaOnly:true},title:task.title||concept(d.id)?.title,
      lesson:task.lesson||null,step:task.lesson?'learn':'turn',then:prior?()=>{
        if(S!==prior.owner||A.world!==prior.world||!curriculumProfessions().some(p=>p.id===d.profession))return;
        curriculumBoard({id:d.profession,circle:prior.circle});
        $('.sheet-card').scrollTop=prior.scroll;
        const actions=[...$('#sheet').querySelectorAll('[data-a="curriculumtask"]')].filter(b=>b.dataset.id===d.id);
        (actions.find(b=>b.dataset.mode===d.mode)||actions.find(b=>b.dataset.mode==='ordinary'))?.focus({preventScroll:true});
      }:null});
  }
  function runCurriculum(sql) {
    if(Q.owner!==S||Q.world!==A.world)return closeQ();
    if(!Q.orderId&&!Q.sponsor&&!Q.inspection)return runSharedCurriculum(sql);
    const grade=ProfessionCurriculum.grade(Q.task,sql,curriculumSQL);
    const role=Q.mode==='ordinary'?'ordinary':Q.mode, assisted=Q.hint>0||Q.shown||Q.mode==='guided';
    recordAttempt(Q,Q.task,grade,sql,{role,assisted,activity:'profession-desk',
      awaitsRpg:grade.ok&&(Q.sponsor||Q.inspection),masteryExcluded:true});
    if(grade.ok&&grade.demonstratedConceptIds?.includes(Q.courseConcept)&&Q.mode==='practical'){
      S.curriculumPractical={key:Q.historyPresentation,profession:Q.profession,concept:Q.courseConcept,output:practicalOutputs[Q.profession]||null,earned:false};
    }
    if(grade.ok&&grade.demonstratedConceptIds?.includes(Q.courseConcept)&&Q.mode==='guided'){
      LearningHistory.record(learningHistory(),{id:Q.historyPresentation+':complete',actor:S.uid,profession:Q.profession,activity:'profession-desk',targets:[Q.courseConcept],at:now(),kind:Q.mode==='guided'?'learned':'practiced'});
    }
    if(Q.sponsor&&grade.ok){
      const success=settleSponsorCraft(Q,grade);
      if(success===null)return;
      Q.step='result';Q.result='<h2>'+ (success?'Work accepted':'Work spoiled')+'</h2>'+practiceGradeCaption(grade)+'<p>'+ (success?'The piece is sound. The issuer sets it aside for delivery.':'Correct SQL. The piece is spoiled. Some issued materials were used.')+'</p>';
      save();drawQ();return;
    }
    if(!grade.ok){
      save();
      const output=$('#q-out');if(output)output.innerHTML='<div class="verdict bad">'+practiceGradeCaption(grade)+'<p>'+esc(grade.msg||grade.err||'Review the result and try another query.')+'</p></div>';
      return showOut();
    }
    if(Q.inspection&&grade.demonstratedConceptIds?.includes(Q.courseConcept)){
      const active=orderState().active[S.uid],{opportunity,entity,order}=Q.inspection;
      const completed=active?.id===order && inspectionReach(entity) && AdvancementOrders.recognize(orderState(),S.uid,opportunity,farmState().time);
      settleAttempt(Q,completed?'success':'failure');
    }
    if(Q.orderId&&!assisted&&grade.demonstratedConceptIds?.includes(Q.courseConcept)){
      const active=orderState().active[S.uid];if(active?.id===Q.orderId)active.review=true;
    }
    Q.step='result';Q.result='<h2>Query complete</h2>'+practiceGradeCaption(grade)+
      (grade.demonstratedConceptIds?.includes(Q.courseConcept)?'<p>You demonstrated the target concept.</p>':'<p>Your result solves the task. The Ledger records the target concept when your query demonstrates it.</p>')+
      (grade.got?.rows?tableHTML(grade.got,6):'');
    save();drawQ();
  }
  function runSharedCurriculum(sql) {
    const question=Q, grade=ProfessionLearning.grade(question.task,sql,{SQL:curriculumSQL});
    let receipt;
    const saved=farmCommit(()=>{
      receipt=sharedSubmission(question,sql,grade,'profession-desk');
      if(!receipt.accepted)return 'That submission was already recorded.';
      if(receipt.introduced.length)introduceConcepts(receipt.introduced);
      if(question.mode==='practical'&&receipt.demonstrated.includes(question.courseConcept)){
        S.curriculumPractical={key:question.historyPresentation,profession:question.profession,
          concept:question.courseConcept,output:practicalOutputs[question.profession]||null,earned:false};
      }
      return true;
    });
    if(saved!==true)return toast(saved);
    acceptSharedSubmission(question,receipt);
    if(!grade.ok){
      $('#q-out').innerHTML=sharedSqlResult(grade,null,grade.msg||grade.err||'Review the result and try another query.');
      return showOut();
    }
    question.step='result';
    question.result='<h2>Query complete</h2>'+sharedSqlResult(grade,null,
      receipt.demonstrated.includes(question.courseConcept)?'You demonstrated the target concept.':
        'Your result solves the task. The Ledger records the target concept when your query demonstrates it.')+
      (grade.got?.rows?tableHTML(grade.got,6):'');
    drawQ();
  }
  function ledgerConceptDetail(id,filter={}) {
    const [by,key]=Object.entries(filter)[0]||[];
    const report=ProfessionLearning.report(activeLearningWorld(),id,{by,key});
    if(!report)return;
    const t=report.totals;
    const options=report.filters.flatMap(({field,options})=>options.map(({id,label})=>{
      const value=field+':'+id;
      return `<option value="${esc(value)}"${field===by&&id===key?' selected':''}>${esc(label)}</option>`;
    })).join('');
    const controls=`<div class="row wrap"><label>Filter by <select id="sql-history-filter"><option value="">All</option>${options}</select></label>
      <button class="btn sm quiet" data-a="ledgerfilter" data-id="${esc(id)}">Apply filter</button></div>`;
    const percentage=t.attempts?Math.round(100*t.correct/t.attempts)+'%':'—';
    const chart=report.daily.length?'<table class="res"><thead><tr><th>Day</th><th>Correct</th><th>Attempts</th></tr></thead><tbody>'+
      report.daily.map(({day,correct,attempts})=>`<tr><td>${esc(day)}</td><td><meter max="${attempts}" value="${correct}" aria-label="${correct} correct out of ${attempts}"></meter> ${correct}</td><td>${attempts}</td></tr>`).join('')+
      '</tbody></table>':'<p>No tracked attempts yet.</p>';
    const recent=report.recent.map(r=>{
      const method=r.verdict==='correct'?(r.demonstrated?' · '+report.title+' demonstrated':' · Solved by another method'):'';
      const outcome=r.rpg==='failure'?' · Gameplay action failed':r.rpg==='success'?' · Gameplay action succeeded':'';
      return `<li><b>${esc((r.verdict||r.kind)+(r.assisted?' · Assisted':'')+method+outcome)}</b>
        <small>${esc(new Date(r.at).toLocaleDateString()+' · '+r.profession+' · '+r.activity+' · '+(r.actorName||r.actor))}</small>
        ${r.sql?`<details><summary>Submitted query</summary><pre class="ledger-transcript">${esc(r.sql)}${r.sqlTruncated?'…':''}</pre></details>`:''}</li>`;
    }).join('');
    sheet(controls+`<p>${t.learned} lessons · ${t.practiced} guided jobs · ${t.applied} independent applications · ${report.readiness.ready?'Ready':'Readiness in progress'}</p>
      <h3>Lifetime</h3><p>${t.attempts} attempts · ${t.correct} correct (${percentage}) · ${t.partial} partial · ${t.wrong} incorrect · ${t.error} errors</p>
      <p>${t.assisted} assisted · ${t.attempts-t.assisted} unaided · ${t.repaired} retries · ${t.rpgFailed} unsuccessful actions</p>
      <h3>Recent accuracy</h3>${report.chartUsesRetainedSubmissions?'<p>Based on retained submissions.</p>':''}${chart}
      <h3>Submission history</h3>${recent?'<ul class="sql-concept-list sql-history">'+recent+'</ul>':'<p>No submissions yet.</p>'}`,
      {layout:'report',title:report.title});
  }
  function professionLedger() {
    return '<section class="sec"><h2>SQL concepts</h2>'+sqlConceptGroups(sqlCatalogRows(),row=>
      `<li><span><button class="btn quiet" data-a="ledgerconcept" data-id="${esc(row.id)}">${esc(row.title)}</button>
        ${sqlConceptStatus(row)?`<small>${sqlConceptStatus(row)}</small>`:''}</span>
        <button class="btn sm quiet" data-a="learnconcept" data-id="${esc(row.id)}" data-practice="${row.introduced?'1':'0'}">${row.introduced?'Practice':'Learn'}</button></li>`)+
      '<div class="row wrap"><button class="btn quiet" data-a="reviewintro">First SQL lesson</button><button class="btn quiet" data-a="learninghub" data-r="'+here()+'">Dojo practice</button></div></section>';
  }
  const orderState = () => (A.worlds[A.world].advancementOrders ||= AdvancementOrders.fresh());
  function orderTarget(recipient=S,chosen=null) {
    const cap=CharacterLevels.view(recipient).unlockedCap;
    const eligible=RPG.map(([id])=>id).filter(id=>!['farming','harvesting','taming'].includes(id))
      .sort((a,b)=>(recipient.sk[b]||0)-(recipient.sk[a]||0));
    const skill=eligible.includes(chosen)?chosen:eligible.find(id=>(recipient.progression.skillScrolls[id]||100)<120)||eligible[0];
    return {recipient:recipient.uid,skill,skillTier:Math.min(4,1+((recipient.progression.skillScrolls[skill]||100)-100)/5),levelTier:Math.min(4,1+(cap-50)/5)};
  }
  function createRareReward(kind,target,id) {
    if(!kind)return null;
    const tier=kind==='mastery'?target.skillTier:kind==='level'?target.levelTier:1;
    return AdvancementRewards.item(kind,{id,tier,skill:target.skill,skillName:rpgName(target.skill)});
  }
  function combatReceipt(tier, opportunity, loot) {
    const orders=orderState(), time=orders.work?.combat||0;
    if(!opportunity || opportunity.advancementReceipt || (orders.nextReceipt.combat||0)>time || tier<3)return;
    const id='combat-receipt-'+(++orders.serial);
    orders.nextReceipt.combat=time+12*Farm.minute;
    opportunity.advancementReceipt=id;
    const reward=createRareReward(AdvancementRewards.roll('combat',tier,rnd()),orderTarget(),'i'+rid());
    if(reward)loot.items.push(reward);
  }
  function professionOutcome(actor, kind, key, site, payload) {
    const f=farmState();
    AdvancementOrders.recognize(orderState(),actor.uid,{id:String(key),kind,site,payload},f.time);
  }
  function ordersBoard() {
    const active=orderState().active[S.uid], state=active?AdvancementOrders.progress(active,farmState().time):null;
    const labels={'water-inspection':'waters inspected','animal-observation':'living animals observed',crop:'grown lots',field:'wild specimens',tame:'placed animal',uncommon:'fine equipment',tonic:'healing draught',scroll:'hint key',chest:'storage chest',shelf:'study shelf',spellscroll:'prepared scroll',fish:'edible catch',theft:'recovered goods',recovery:'opened lock'};
    if(active){
      const row=AdvancementOrders.catalog.find(o=>o.id===active.order);
      return sheet('<h2>'+esc(row.name)+'</h2>'+(row.id==='granary'?'<p>Set aside four household plots for oats and stagger the sowing. Bring six bundles from at least two successful lots.</p>':row.id==='watershed'?'<p>Land three edible fish at two fishing spots. Bring those catches from your hold.</p>':'')+'<ul class="tale plain">'+state.tasks.map(t=>'<li>'+esc(labels[t.kind])+' · '+Math.min(t.count,t.done)+' / '+t.count+'</li>').join('')+'</ul>'+
        (state.remaining?'<p>'+Math.ceil(state.remaining/Farm.minute)+' active minutes of the shift remain.</p>':'')+
        (state.ready?'<button class="btn solid" data-a="orderreview">'+(active.review?'Review delivery':'Review the SQL')+'</button>':'')+
        '<button class="btn quiet" data-a="ordercancel">Cancel order</button>');
    }
    const people=A.slots.filter(c=>c?.progression?.era===1), defaultTarget=orderTarget();
    const recipient='<label>Intended recipient <select id="order-recipient">'+people.map(c=>'<option value="'+esc(c.uid)+'" '+(c.uid===S.uid?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label>';
    const skill='<label>Scroll skill <select id="order-skill">'+RPG.filter(([id])=>!['farming','harvesting','taming'].includes(id)).map(([id,name])=>'<option value="'+id+'" '+(defaultTarget.skill===id?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
    sheet('<h2>Advancement orders</h2><p>Orders pay for work completed after you accept. Review your SQL at the desk before bringing in the finished goods.</p><div class="row wrap">'+recipient+skill+'<label><input id="order-sponsor" type="checkbox" checked> Use issuer materials for workshop orders</label></div><ul class="tale plain">'+AdvancementOrders.catalog.map(row=>'<li><button class="btn quiet" data-a="orderaccept" data-id="'+row.id+'" '+(rv(row.skill)<95?'disabled':'')+'>'+esc(row.name)+'</button> · '+esc(rpgName(row.skill))+' 95</li>').join('')+'</ul>');
  }
  function orderAccept(d) {
    if(!safeDevelopment() || !Scene.inHall())return toast('Visit the dojo order desk.');
    const uid=$('#order-recipient')?.value, selected=A.slots.find(c=>c?.uid===uid)||S;
    const target=orderTarget(selected.uid===S.uid?S:selected,$('#order-skill')?.value);
    const result=farmCommit(()=>AdvancementOrders.accept(orderState(),d.id,S,target,farmState().time,8,rnd(),!!$('#order-sponsor')?.checked)?true:'That order is unavailable.');
    if(result!==true)return toast(result);
    ordersBoard();
  }
  function orderReview() {
    if(!safeDevelopment() || !Scene.inHall())return toast('Return to the order desk.');
    const order=orderState().active[S.uid];
    if(!order||!AdvancementOrders.progress(order,farmState().time).ready)return toast('Complete the remaining work first.');
    if(order.review)return orderSubmit();
    const profession=AdvancementOrders.catalog.find(row=>row.id===order.order).profession;
    const targets=Learning.regionConcepts(8);
    const id=targets[orderState().serial%targets.length];
    openCurriculumTask({id,profession,mode:'ordinary',orderId:order.id});
  }
  const orderInspectionSite = e => e?.kind==='fish' ? {kind:'water-inspection',site:String(e.fid),id:'water:'+e.fid} :
    e?.kind==='farmwild' ? {kind:'animal-observation',site:e.species,id:'sighting:'+e.life} : null;
  const inspectionReach=e=>e?.kind==='fish'?Scene.fishingPracticeSite(e.fid)===e:farmReach(e);
  function hasInspection(e){
    const site=orderInspectionSite(e), active=site&&A.worlds[A.world].advancementOrders?.active[S.uid];
    return active&&AdvancementOrders.catalog.find(row=>row.id===active.order)?.needs[site.kind]&&
      !active.evidence.some(event=>event.id===site.id);
  }
  function orderInspection() {
    if(!safeDevelopment()||!CE||!inspectionReach(CE))return;
    const opportunity=orderInspectionSite(CE), active=orderState().active[S.uid];
    const row=AdvancementOrders.catalog.find(record=>record.id===active?.order);
    if(!opportunity||!row?.needs[opportunity.kind]||active.evidence.some(event=>event.id===opportunity.id))return;
    const concepts=Learning.regionConcepts(8);
    const task=ProfessionCurriculum.buildTask({conceptId:concepts[active.evidence.length%concepts.length],profession:row.profession,presentation:'ordinary',seed:rid()});
    if(!task)return;
    openQ({kind:'curriculum',owner:S,world:A.world,r:task.circle,profession:row.profession,
      courseConcept:task.conceptId,mode:'ordinary',task:{...task,learningPrepared:true,schemaOnly:true},
      inspection:{order:active.id,entity:CE,opportunity},title:task.title,step:'turn'});
  }
  function sponsorBench() {
    const active=orderState().active[S.uid];
    if(!active?.sponsor||CE?.kind!=='bench'||!farmReach(CE))return;
    const row=AdvancementOrders.catalog.find(entry=>entry.id===active.order);
    const label=recipe=>RECIPES.find(r=>r.id===recipe)?.name||SkillCrafting.find(recipe)?.name||recipe;
    sheet('<h2>'+esc(row.name)+'</h2><p>Use the issued materials at the bench. The issuer pays after you finish the order.</p><ul class="goods">'+
      Object.entries(row.needs).map(([recipe,count])=>{
        const made=active.escrow.filter(item=>item.recipe===recipe).length, available=active.sponsor[recipe];
        return '<li class="good"><div><b>'+esc(label(recipe))+'</b><small>'+made+' / '+count+' complete · '+available+' issued materials</small></div><button class="btn sm" data-a="ordersponsor" data-id="'+recipe+'" '+(made===count||available<AdvancementOrders.sponsorCosts[recipe]?'disabled':'')+'>Craft</button></li>';
      }).join('')+'</ul>');
  }
  function beginSponsorCraft(d) {
    const active=orderState().active[S.uid], row=AdvancementOrders.catalog.find(entry=>entry.id===active?.order);
    if(!safeDevelopment()||!active?.sponsor||!row?.needs[d.id]||CE?.kind!=='bench'||!farmReach(CE))return;
    const concepts=Learning.regionConcepts(active.tier);
    const id=concepts[active.sponsorAttempts.length%concepts.length], task=ProfessionCurriculum.buildTask({conceptId:id,profession:row.profession,
      presentation:'ordinary',seed:rid()});
    if(!task)return;
    openQ({kind:'curriculum',owner:S,world:A.world,r:task.circle,profession:row.profession,courseConcept:id,
      mode:'ordinary',task:{...task,learningPrepared:true,schemaOnly:true},sponsor:{id:active.id,entity:CE,recipe:d.id,skill:row.skill},
      title:task.title,step:'turn'});
  }
  function settleSponsorCraft(question, grade) {
    const active=orderState().active[S.uid], {sponsor}=question;
    if(active?.id!==sponsor.id||!farmReach(sponsor.entity))return null;
    question.workRoll ??= rnd();
    const success=grade.ok&&question.workRoll*100<odds(rv(sponsor.skill),90,grade.grade,grade.share).p;
    const saved=farmCommit(()=>{
      if(!AdvancementOrders.serviceOrder(orderState(),S.uid,sponsor.recipe,question.historyPresentation,success,farmState().time))return 'This work is no longer available.';
      if(success)experience(S,{source:'profession',activity:'craft',tier:active.tier,opportunity:question,notify:false});
      settleAttempt(question,success?'success':'failure');
      return true;
    });
    if(saved!==true){toast(saved);return null;}
    if(success)curriculumPractical(S,'craft',sponsor.skill,sponsor.recipe);
    return success;
  }
  async function orderSubmit() {
    const owner=S, world=A.world;
    const order=orderState().active[S.uid], row=AdvancementOrders.catalog.find(o=>o.id===order?.order);
    if(!row)return;
    const watershed=row.id==='watershed';
    const commit=()=>farmCommit(()=>{
      const active=orderState().active[S.uid];
      if(watershed && (owner!==S || world!==A.world || active?.id!==order.id ||
          !safeDevelopment() || !Scene.inHall()))return false;
      for(const [id,count] of Object.entries(row.goods||{}))if((S.farmGoods?.[id]||0)<count)return 'Bring all the required goods in your bag.';
      const deliveries=active.evidence.filter(e=>e.payload).filter(e=>Object.hasOwn(row.needs,e.kind));
      const shipment=watershed?AdvancementOrders.watershedShipment(active,
        entry=>FishingRecords.orderCatch(S,A.world,entry.payload,entry.id,entry.site),foodN('fish')):null;
      if(watershed && !shipment)return 'Bring three catches from two fishing spots for this order.';
      if(shipment?.catches.length && !supportsTimedFishing())return 'Open the save in a browser that supports timed fishing to deliver these catches.';
      if(!active.sponsor&&row.id==='fittings'&&deliveries.filter(e=>itemById(e.payload)&&!Object.values(S.eq).includes(e.payload)).length<2)return 'Bring two unequipped pieces of equipment made for this order.';
      if(!active.sponsor&&row.id==='shelving'&&(!S.furniture?.shelf||!S.furniture?.chest))return 'Bring the shelf and chest.';
      if(!active.sponsor&&row.id==='medical'&&(!S.hints||!S.tonics))return 'Bring the draught and Hint Key.';
      if(!active.sponsor&&row.id==='wards'&&(S.prepared||0)<2)return 'Bring both prepared scrolls.';
      const animal=row.id==='companion'?farmState().stable.animals[deliveries[0]?.payload]:null;
      if(row.id==='companion'&&(!animal||animal.rider||Object.keys(animal.cargo).length))return 'Bring the companion with an empty saddlebag.';
      if(S.inv.length>=60)return 'Make room for a reward first.';
      const receipt=AdvancementOrders.settle(orderState(),S.uid,farmState().time,active.draw);
      if(!receipt)return 'The next reward window is still closed.';
      for(const [id,count] of Object.entries(row.goods||{}))Farm.change(S.farmGoods,id,-count);
      if(animal)delete farmState().stable.animals[deliveries[0].payload];
      if(shipment){
        for(const id of shipment.catches)if(!FishingRecords.release(S,A.world,id))return false;
        if(shipment.legacyCount)addFood('fish',-shipment.legacyCount);
      }
      if(!active.sponsor&&row.id==='fittings'){
        const ids=deliveries.filter(e=>itemById(e.payload)&&!Object.values(S.eq).includes(e.payload)).slice(0,2).map(e=>e.payload);
        S.inv=S.inv.filter(it=>!ids.includes(it.id));
      }
      if(!active.sponsor&&row.id==='shelving'){S.furniture.chest--;S.furniture.shelf--;}
      if(!active.sponsor&&row.id==='medical'){S.tonics--;S.hints--;}
      if(!active.sponsor&&row.id==='wards')S.prepared-=2;
      S.gold+=receipt.payout;
      const item=createRareReward(receipt.reward,receipt.target,'i'+rid());
      if(item)S.inv.push(item);
      delete orderState().ready[S.uid];
      return true;
    });
    const result=watershed && supportsTimedFishing()?await fishingExclusive(commit):commit();
    if(owner!==S || world!==A.world)return;
    if(result!==true)return toast(result || 'The order changed. Open it again.');
    toast('Order delivered');ordersBoard();
  }
  const learningState = () => A.learning || (A.learning=Learning.fresh());
  const concept = id => Learning.CONCEPTS.find(c=>c.id===id);
  function prerequisiteIds(id,seen=new Set()){for(const prior of concept(id)?.prerequisites||[]){if(seen.has(prior))continue;seen.add(prior);prerequisiteIds(prior,seen);}return [...seen];}
  function introduceConcepts(ids) {
    Learning.introduce(learningState(),ids);
    const tokens=new Set(ids.flatMap(id=>concept(id)?.commands||[]));
    for(const id of Object.keys(CMDS))if(CMDS[id].length&&CMDS[id].every(t=>tokens.has(t)))cmdTeach(id);
  }
  function lessonDemo(c,changed=false) {
    const [label,find,replace]=c.change;
    const sql=changed?c.code.replace(find,replace):c.code;
    const db=new curriculumSQL.Database();
    try {
      db.run(c.practiceSetup);
      const sources=c.tables.map(name=>{
        const data=db.exec('SELECT * FROM '+name)[0];
        if(c.id==='select')return '<p>Each row is one purchase. Each column tells you one detail. Receipt 101 cost $125 on February 8.</p>'+
          '<p class="lab">Orders · sample columns</p><div class="receipt-source">'+
          tableHTML({cols:['order_id','order_total','order_date'],rows:data.values.map(([id,,amount,date])=>[id,amount,date])},2)+
          '</div><details class="lesson"><summary>All four purchases and columns</summary>'+
          '<p>customer_id identifies the buyer. The same buyer can make several purchases.</p>'+
          tableHTML({cols:data.columns,rows:data.values})+'</details>';
        return '<details class="lesson"><summary>'+esc(name)+' · '+data.values.length+' rows</summary>'+
          tableHTML({cols:data.columns,rows:data.values})+'</details>';
      }).join('');
      const results=db.exec(sql);
      if(c.inspect)results.push(...db.exec(c.inspect));
      const output=results.map(({columns,values})=>tableHTML({cols:columns,rows:values})).join('')||'<p>No matching rows.</p>';
      const note=changed && c.id==='sort'?'DESC reverses the order. Receipt 102 now comes first because February 13 is the latest date. The stored rows stay unchanged.':
        changed && c.id==='select'?'SELECT chooses columns. The comma adds the dollar amount beside each receipt. FROM names the table. There are still four purchases.':
        changed && c.id==='group'?'Customer 8 has two purchases. COUNT measures how many rows are in each group.':
        changed && c.id==='having'?'No customer placed three orders. HAVING removes all three groups. Restore the example to see the repeat buyer.':
        changed?'Compare the changed query with the original. Which values or rows changed?':c.body;
      return `<div class="lesson-demo" data-demo="${c.id}">
        <p class="lesson-question">${esc(c.question)}</p>${sources}
        <pre class="code" data-lesson-example>${codeHL(sql)}</pre>
        <p class="lab">${c.inspect?'Check the practice copy':'What it returns'}</p>${output}
        <p>${esc(note)}</p>
        <button class="btn quiet" data-a="lessonchange" data-id="${c.id}" data-undo="${changed?'1':'0'}">${changed?'Restore example':esc(label)}</button>
      </div>`;
    } finally {db.close();}
  }
  function buildFirstReport(d) {
    if(Q?.step!=='learn'||Q.lesson?.id!=='select')return;
    const steps=[
      ['SELECT','Start a report with SELECT.'],
      ['order_date','Choose order_date to show the purchase date.'],
      ['FROM','Add FROM to say where the dates come from.'],
      ['orders','Choose orders, the table holding the purchases.']
    ];
    const step=Number(d.step);
    if(!Number.isInteger(step)||step<0||step>steps.length)return;
    const panel=document.querySelector('#enc .q-body');
    const query=steps.slice(0,step).map(([word])=>word).join(' ');
    const complete=step===steps.length;
    panel.innerHTML='<h2>Build one together</h2><p>Show the date of every purchase.</p>'+
      '<pre class="code" aria-live="polite">'+(query?codeHL(query):'Your query')+'</pre>'+
      (complete?tableHTML(Engine.readTask(Q.lesson,query))+'<p>Four purchases give four dates. In practice, use Commands for SELECT and FROM. Tap the table icon for table and column names.</p>':
        '<p>'+steps[step][1]+'</p><button class="btn solid" data-a="buildreport" data-step="'+(step+1)+'">'+steps[step][0]+'</button>');
    panel.scrollTop=0;
    document.querySelector('#enc .q-foot [data-a=buildreport]').textContent='Start over';
    panel.querySelector('button')?.focus({preventScroll:true});
  }
  function lessonChange(d) {
    const c=concept(d.id);
    if(!c||!ready)return;
    const block=document.querySelector('.lesson-demo[data-demo="'+c.id+'"]');
    if(!block)return;
    const view=document.createElement('template');
    view.innerHTML=lessonDemo(c,d.undo!=='1');
    block.replaceChildren(...view.content.firstElementChild.childNodes);
    block.querySelector('button').focus({preventScroll:true});
  }
  function sqlTeacher(id) {
    const c=concept(id);
    if(!c)return null;
    const region=Math.max(1,c.circle), group=Learning.specialists(region);
    const index=Math.max(0,group.findIndex(s=>s.concepts.includes(id)));
    const teacher=Dojo.STUDENTS(region)[index];
    return {region,index,name:teacher.name,group:group[index].id,concept:c};
  }
  function markTeacher(d) {
    const target=sqlTeacher(d.id);
    if(!target||!F||F.act!=='fight'||staleDevice())return;
    const old=S.sqlLesson;
    S.sqlLesson=d.id;
    trackedCache=null;
    if(!selectTrackedTask('sql-lesson')){S.sqlLesson=old;trackedCache=null;return;}
    kbDraw();
    toast('After battle · '+target.name+' at the '+tName(target.region)+' dojo');
  }
  function nextStudy(ids,r,specialist='') {
    const marked=ids.includes(S.sqlLesson)?S.sqlLesson:null;
    const next=marked||ids.find(id=>!Learning.ready(learningState(),id));
    if(!next)return '';
    const c=concept(next);
    return `<section class="lesson-next"><p class="eyebrow">${marked?'Your marked lesson':'Next lesson'}</p>
      <h3>${esc(c.title)}</h3><p>${esc(c.question)}</p>
      <button class="btn solid" data-a="startstudy" data-id="${next}" data-r="${r}" data-spec="${esc(specialist)}">Begin lesson</button></section>`;
  }
  function conceptHTML(id, open=false) {
    const c=concept(id);if(!c)return '';
    let sample=null;if(ready&&/^\s*(SELECT|WITH)\b/i.test(c.code||'')){sample=Engine.readTask(c,c.code);if(sample.err)sample=null;}
    return `<details class="lesson sql-concept"${open?' open':''}><summary>${esc(c.title)}</summary><div class="lb"><p>${esc(c.body)}</p><pre class="code">${codeHL(c.code||'')}</pre>${c.example?`<p>${esc(c.example)}</p>`:''}${sample?tableHTML(sample,4):''}<button class="btn sm quiet" data-a="learnconcept" data-id="${id}">Practice this SQL concept safely</button></div></details>`;
  }
  function prepareLearning(task) {
    if(!task||!task.sql||task.learningPrepared)return task;
    const t=Learning.annotate(task),required=[...new Set(t.concepts.flatMap(id=>[...prerequisiteIds(id),id]))],missing=Learning.missing(learningState(),required);
    introduceConcepts(required);t.learningPrepared=true;t.newTeaching=missing.length>0;
    t.teaching=missing.length&&!t.pattern?`<section class="first-technique"><h3>SQL concepts to review</h3><p>Read the example before committing an action. You can leave this question and practice safely with a dojo specialist.</p>${missing.map(id=>conceptHTML(id,true)).join('')}</section>`:'';
    if(missing.length)save();return t;
  }
  function recordLearning(task, options) {
    if(!task?.sql)return;
    const ids=Learning.record(learningState(),Learning.annotate(task),{...options,assisted:options.assisted||!!task.newTeaching})||[];
    if(ids.length)toast('Ready to practice in the world: '+ids.map(id=>concept(id)?.title||id).join(', '));
  }
  function learningSummary(r) {
    const ids=Learning.regionConcepts(r),known=ids.filter(id=>Learning.ready(learningState(),id));
    return `<p class="learning-summary">${known.length} of ${ids.length} regional SQL concepts ready. Readiness reflects varied answers without help. Your weapon, magic and defensive skills still determine how well you fight.</p>`+
      (r===7&&known.length<ids.length?'<p>Choose a weak concept in Ledger → Mastery → Circle VII to practice it independently.</p>':'');
  }
  function dojoCatalogRows(ids,r,specialist='') {
    const allowed=new Set(ids);
    return '<ul class="sql-concept-list">'+sqlCatalogRows().flatMap(group=>group.rows).filter(row=>allowed.has(row.id)).map(row=>
      `<li><span><button class="btn quiet" data-a="startstudy" data-id="${esc(row.id)}" data-r="${r}" data-spec="${esc(specialist)}" aria-label="Review ${esc(row.title)}">${esc(row.title)}</button>${sqlConceptStatus(row)?`<small>${sqlConceptStatus(row)}</small>`:''}</span>
        <button class="btn sm quiet" data-a="learnconcept" data-id="${esc(row.id)}" data-r="${r}" data-spec="${esc(specialist)}"
          data-practice="${row.introduced?'1':'0'}">${row.introduced?'Practice':'Learn'}</button></li>`).join('')+'</ul>';
  }
  function learningHub(r=here()) {
    const advanced=r===8?[9,10].map((circle,i)=>`<button class="btn quiet" data-a="learnpractice" data-r="8" data-advanced="${circle}">${i?'Tenth':'Ninth'} Circle practice</button>`).join(''):'';
    const specialists=Learning.specialists(r).map(sp=>`<li><button class="btn quiet" data-a="learnspecialist" data-id="${esc(sp.id)}" data-r="${r}">${esc(sp.title)}</button></li>`).join('');
    const ids=r===1?['select',...Learning.regionConcepts(r)]:Learning.regionConcepts(r);
    sheet(nextStudy(ids,r)+learningSummary(r)+dojoCatalogRows(ids,r)+`<div class="row wrap">
      <button class="btn solid" data-a="learnpractice" data-r="${r}">Technique training · mixed bout</button>${advanced}</div>
      <details class="lesson"><summary>Specialist practice</summary><ul class="sql-concept-list">${specialists}</ul></details>`,
      {layout:'directory',title:tName(r)+' dojo SQL'});
  }
  function specialistMenu(r,id) {
    const sp=Learning.specialists(r).find(s=>s.id===id);if(!sp)return;
    const index=Learning.specialists(r).findIndex(s=>s.id===id),name=Dojo.STUDENTS(r)[index].name;
    const speaker=Scene.find(e=>e.kind==='student'&&e.r===r&&e.i%3===index)||{name};
    const greeting=conversationMarkup(speaker,{body:conversationPassage('“'+Dojo.STUDENT_GREETING[r-1][index]+'”')});
    const watch=Scene.inHall()&&Scene.ents().filter(e=>e.spar).length===2?'<button class="btn quiet" data-a="djwatch">Watch a competitive bout</button>':'';
    const ids=sp.id==='1.0'?['select',...sp.concepts,'arithmetic','alias']:sp.concepts;
    sheet(greeting+nextStudy(ids,r,id)+dojoCatalogRows(ids,r,sp.id)+`<div class="row wrap">
      <button class="btn solid" data-a="learnpractice" data-r="${r}" data-spec="${esc(sp.id)}">Practice ${esc(sp.title)}</button>
      <button class="btn quiet" data-a="learninghub" data-r="${r}">Back to dojo SQL</button>${watch}</div>`,{layout:'directory',title:sp.title});
  }
  function learningPractice(d={}) {
    if(F||DU||Q&&Q.kind!=='learning')return toast('Finish or leave the current activity before starting dojo practice.');
    const old=d.continue&&Q?.kind==='learning'?Q:null,r=+d.r||old?.r||here(),sp=d.spec||old?.specialist||null;
    if(!Scene.inHall()||Scene.region()!==r)return toast('Visit this town’s dojo to practice with its specialists. You can review explanations in Ledger → Lessons.');
    const guidedTechnique = r===1 && (gid()==='page' || S.firstDay?.dojoReturn && S.seen['intro.practice']) && !!(d.guided || old?.guidedTechnique);
    const score = old?.practiceScore || [0,0];
    const selection = old?.practiceSelection || {circle:[9,10].includes(+d.advanced)?+d.advanced:r,specialist:sp};
    const task = guidedTechnique ? FirstDay.techniqueRound(score[0]) :
      selection.circle>8 ? AdvancedSQL.next(selection.circle,rid()) : Learning.next(learningState(),{...selection,seed:rid()});
    if(!task)return toast('No practice question is available for that SQL concept.');
    openQ({kind:'learning',owner:S,world:A.world,r,specialist:sp,practiceSelection:selection,task:prepareLearning(task),title:guidedTechnique?'First technique training':sp?Learning.specialists(r).find(s=>s.id===sp)?.title:'Mixed dojo practice',step:guidedTechnique && score[0]===2 && !old?.sortTaught?'sort-demo':'turn',sortTaught:guidedTechnique && score[0]===2,practiceScore:score,guidedTechnique,assisted:false,first:true});
  }
  function learnConcept(d) {
    if(F||DU||Q&&Q.kind!=='learning')return toast('Leave the current activity first. Your lesson will remain in Ledger → Lessons.');
    const c=concept(d.id);if(!c)return;
    const ids=[...prerequisiteIds(c.id),c.id],prerequisites=Learning.missing(learningState(),ids.filter(id=>id!==c.id));introduceConcepts(ids);save();
    const nativeRegion=+d.r||Math.max(1,c.circle);
    if(!Scene.inHall()||Scene.region()!==nativeRegion)return sheet(`<h2>${esc(c.title)}</h2>${prerequisites.map(id=>conceptHTML(id,true)).join('')}${ready?lessonDemo(c):esc(c.body)}<p>Visit ${esc(tName(nativeRegion))}’s dojo to practice this SQL concept with its specialists. These notes stay in Ledger → Lessons.</p>`);
    const r=+d.r||Math.max(1,c.circle),sp=d.spec||Learning.specialists(r).find(s=>s.concepts.includes(c.id))?.id||null;
    const selection={circle:c.circle===0?0:r,specialist:c.circle===0?'intro':Learning.specialists(r).find(s=>s.id===sp&&s.concepts.includes(c.id))?.id||null,concept:c.id},task=Learning.next(learningState(),{...selection,seed:rid()});
    if(!task)return toast('No practice question is available for this lesson.');
    const skipLesson=d.practice==='1';
    if(S.sqlLesson===c.id && !skipLesson){
      delete S.sqlLesson;
      if(S.trackedTask==='sql-lesson')delete S.trackedTask;
      trackedCache=null;save();
    }
    openQ({kind:'learning',owner:S,world:A.world,r,specialist:sp,practiceSelection:selection,task:prepareLearning(task),
      title:c.title,step:skipLesson?'turn':'learn',lesson:skipLesson?null:{...c,skill:c.id},prerequisites,first:true,assisted:false,practiceScore:[0,0]});
  }
  function masteryPractice(id) {
    if(F||DU||Q||tab!=='ledger'||lsub!=='mastery'||!ready||!masteryAvailable())return;
    const c=concept(id);
    if(!c||c.circle!==masteryPage.circle)return;
    const world=activeLearningWorld(), progress=SqlMastery.summary(world,c.circle);
    const builtin=progress.beginner;
    const starterForm=builtin&&(builtin.all<builtin.named||builtin.all<2&&builtin.all===builtin.named&&progress.attempts%2===1?'all':
      builtin.named<2?'named':builtin.all<2?'all':null);
    const task=Learning.next(learningState(),{circle:c.circle,exactCircle:true,concept:id,
      projectionForm:starterForm||null,seed:rid()});
    if(!task)return toast('No practice question is available for this concept.');
    openQ({kind:'learning',independent:true,owner:S,world:A.world,r:c.circle,
      task:{...task,learningPrepared:true,tip:''},title:c.title+' · independent practice',
      step:'turn',assisted:false,first:true,
      then:()=>$('#view')?.querySelector('[data-a="masterypractice"][data-id="'+c.id+'"]')?.focus({preventScroll:true})});
  }
  function learningHelp(show=false) {
    if(!Q||Q.kind!=='learning')return;
    const draft=$('#sql');if(draft)Q.draft=draft.value;Q.assisted=true;recordLearning(Q.task,{ok:false,assisted:true,first:false});save();
    if(draft){KB.practiceAnswer=show;KB.list='help';kbDraw();fitAll();return;}
    sheet(`<h2>${show?'One answer to study':'Free practice help'}</h2><p>Help costs nothing here. This attempt will count as assisted practice; a new question lets you try independently.</p>${show?`<pre class="code">${codeHL(Q.task.sql)}</pre>`:(Q.task.concepts||[]).map(id=>conceptHTML(id,true)).join('')}<button class="btn sm" data-a="learnshow">Show this answer</button><button class="btn sm quiet" data-a="closesheet">Back to my query</button>`);
  }
  function runLearning(sql) {
    if(!Q||Q.kind!=='learning'||Q.owner!==S||Q.world!==A.world)return;
    const res=Engine.grade(Q.task,sql),o=$('#q-out');Q.draft=sql;
    const guided=Boolean(Q.guidedTechnique||Q.lesson||Q.task.newTeaching);
    const receipt=recordAttempt(Q,Q.task,res,sql,{assisted:Q.assisted||guided,role:guided?'guided':'ordinary',
      profession:Q.independent?'ledger':'dojo',activity:Q.independent?'mastery-practice':'dojo-practice',
      masteryCircle:Q.practiceSelection?.circle>8 ? Q.practiceSelection.circle : Q.task.r});
    if(res.err){Q.first=false;o.innerHTML=`<div class="verdict err"><h3>That query did not run</h3><p>${esc(res.err)}</p><p>Fix it and try again. Practice costs no resources.</p></div>`;save();return showOut();}
    const assisted=!!Q.assisted,first=Q.first;
    if(Q.independent){
      const progress=SqlMastery.summary(activeLearningWorld(),Q.r);
      const status=receipt.masteryRecorded?'Attempt counted toward mastery.':
        assisted||!first||PracticeBoot.active?'This answer is practice only.':'Try a different question to add mastery evidence.';
      Q.result='<h2>'+(res.ok?'That worked':'Keep practicing')+'</h2>'+practiceGradeCaption(res)+
        '<p>'+status+' '+progress.attempts+' qualifying attempts in Circle '+masteryNumerals[Q.r]+'.</p>'+
        (res.got?tableHTML(res.got,6):'')+(res.ok?'':answerHTML(Q.task));
      Q.step='result';save();drawQ();return;
    }
    if(res.ok&&!assisted){
      trainSql(res.used||[],Q.task.r||Q.r,sql,{practice:true});
      if(!Q.guidedTechnique) ilvaWork(S,Q.r);
    }
    if(!assisted&&first){Q.practiceScore[res.ok?0:1]++;}
    Q.first=false;
    const done=Q.practiceScore.some(n=>n>=3),message=assisted?'You worked through that with help. Try a fresh question independently.':res.ok?'Your query gives the requested result.':`The specialist takes this exchange. ${res.msg||'Compare what was requested with your result.'}`;
    if (Q.guidedTechnique) {
      Q.result = '<h2>' + (res.ok?'That worked':'Keep practicing') + '</h2>' + practiceGradeCaption(res) + '<p>' + esc(message) + '</p>' +
        (res.got ? tableHTML(res.got,6) : '') +
        (!res.ok ? '<details class="lesson"><summary>Study one correct solution</summary><div class="lb"><pre class="code">'+codeHL(Q.task.sql)+'</pre></div></details>' : '') +
        '<p>You '+Q.practiceScore[0]+' · Odalys '+Q.practiceScore[1]+'. '+(done?'The bout is finished.':'First to three scored exchanges.')+'</p>';
    } else {
      Q.result=`<h2>${res.ok?'That worked':'Keep practicing'}</h2>${practiceGradeCaption(res)}<p>${esc(message)}</p>${res.got?tableHTML(res.got,6):''}${!res.ok?`<details class="lesson"><summary>Study one correct solution</summary><div class="lb"><pre class="code">${codeHL(Q.task.sql)}</pre></div></details>`:''}<p>You ${Q.practiceScore[0]} · specialist ${Q.practiceScore[1]}. ${done?'The bout is finished. You can start another whenever you like.':'First to three scored exchanges; there is no time limit.'}</p><p>No health, supplies, gold or equipment were spent. RPG skills were unchanged.</p>${learningSummary(Q.r)}<button class="btn solid" data-a="learnnext">${done?'Start another bout':'Next question'}</button>`;
    }
    if(done&&Q.practiceScore[0]>=3&&!Q.specialist&&Q.practiceSelection.circle===Q.r){
      const learned=Techniques.teach(S,Q.r);
      if(gid()==='page'&&Q.r===1)gDone('page');
      if(learned.length){
        const names=learned.map(id=>{const move=Techniques.get(id);return esc(move.name)+' ('+esc(rpgName(move.discipline))+' '+move.requirement+')';});
        Q.result+=`<p>You learned ${names.join(', ')}. They’re in your Technique Book.</p>`;
        if(Q.r===1&&S.progression?.era===1)Q.result+='<p>Start with shore crabs or gulls at the Split Weir, or with Wharf Rats at Rat Rocks. Invest points in your weapon skill as you level, then equip your first signature move at skill 45.</p>';
        if(Q.r===1&&!Q.guidedTechnique)Q.result+='<p>Visit the dojo in Brackwater to learn Circle II SQL concepts, including how to filter rows.</p>';
        toast('Dojo training completed. Techniques added to your book.');
      }
    }
    Q.boutDone=done;Q.step='result';save();drawQ();
  }

  function learningBackfill() {
    if(!A)return;const ids=new Set();
    for(const sl of A.slots){if(!sl)continue;if(sl.stats?.ok>0)ids.add('select');for(const c of CONTRACTS)if(c.lesson&&(sl.seen?.[c.id]||sl.done?.[c.id]))for(const id of Learning.conceptsFor(c.lesson.code))ids.add(id);}
    for(const c of Learning.CONCEPTS)if(c.commands?.length&&c.commands.every(token=>Object.keys(cmdSet()).some(k=>CMDS[k]?.includes(token))))ids.add(c.id);
    Learning.introduce(learningState(),[...ids]);
  }
  function grant(o) {
    const dyes = {};
    for (const [id, count] of Object.entries(o.dyes || {})) {
      if (!spec(id) || !dyeCount(count)) continue;
      const bag = S.dyes ||= {};
      bag[id] = Math.min(Number.MAX_SAFE_INTEGER, dyeCount(bag[id]) + count);
      dyes[id] = count;
    }
    const gold = Math.round((o.gold || 0) * (o.raw ? 1 : 1 + bonus('gold') / 100)); S.gold += gold;   /* o.raw: your own gold back from your body is not a find */ for (const k in (o.mats || {})) S.mats[k] = have(k) + o.mats[k]; if (o.sigils) S.mats.sigil = have('sigil') + o.sigils; if (o.meat) S.meat = (S.meat || 0) + o.meat; for (const k in (o.food || {})) addFood(k, o.food[k]); if (o.hide) S.mats.hide = have('hide') + o.hide; if (o.runes) S.runes = (S.runes || 0) + o.runes; if (o.bless) S.blessd = (S.blessd || 0) + o.bless; if (o.gscr) S.gscr = (S.gscr || 0) + o.gscr; (o.pscr || []).forEach(x => (S.pscr = S.pscr || []).push(x));
    const scr = (o.scrolls || []).filter(id => !owned(id) && !S.scr[id]); scr.forEach(addScroll);
    if (!o.raw && ((o.items || []).some(it => it.unique || it.rarity === 'epic' || it.rarity === 'legendary') || scr.some(id => pageById(id).rare))) Sound.sfx('reward');
    const items = (o.items || []).map(give).filter(Boolean);
    for(const item of items)if(!o.raw&&item.huntFind&&!item.sold)(S.huntFinds ||= {})[item.huntFind]=true;
    return { gold, mats: o.mats || {}, sigils: o.sigils || 0, meat: o.meat || 0, hide: o.hide || 0, runes: o.runes || 0, bless: o.bless || 0, gscr: o.gscr || 0, pscr: o.pscr || [], food: o.food || {}, dyes, items, scrolls: scr.map(pageById) };
  }
  const capText = x => x.before>=skCap(x.id)?'Individual skill cap reached':x.before>=Progression.target(S,x.id)?'Stopping target reached':`${CAP} total cap. Set a skill to Lower.`;
  const gainEntries = g => {const grouped=new Map();for(const x of (g||[]).flatMap(x=>[x,...(x.losses||[]).map(y=>({...y,loss:true}))])){const k=x.id+':'+!!x.loss+':'+!!x.capped,old=grouped.get(k);if(old){old.before=x.loss?Math.max(old.before,x.before):Math.min(old.before,x.before);old.after=x.loss?Math.min(old.after,x.after):Math.max(old.after,x.after);}else grouped.set(k,{...x});}return [...grouped.values()];};
  const gainValue = x => `${x.before.toFixed(1)} → ${x.after.toFixed(1)} (${x.loss?'−':'+'}${Math.abs(x.after-x.before).toFixed(1)})`;
  const gainsHTML = g => gainEntries(g).length ? `<section class="practice-gains" aria-label="Practice results"><h3>Practice results</h3>${gainEntries(g).map(x=>`<div class="practice-gain"><b>${rpgName(x.id)}</b><span class="${x.capped?'cap':''}">${x.capped?capText(x):gainValue(x)}</span></div>`).join('')}</section>` : '';
  const gainLine = gainsHTML;

  const bitsOf = g => { const bits = Object.entries(g.dyes || {}).map(([id,count]) => `+${count} ${spec(id).n} dye`); if (g.gold) bits.push(`+${g.gold} gold`); for (const k in (g.food || {})) bits.push(`+${g.food[k]} ${FOOD[k][0]}`); for (const k in g.mats) if (g.mats[k]) bits.push(`+${g.mats[k]} ${matName(k)}`); if (g.sigils) bits.push(`+${g.sigils} Brass Sigil`); if (g.meat) bits.push(`+${g.meat} Meat`); if (g.hide) bits.push(`+${g.hide} Hide`); if (g.runes) bits.push(`+${g.runes} Teleport rune`); if (g.bless) bits.push(`+${g.bless} Bless deed`); if (g.gscr) bits.push(`+${g.gscr} Scroll of Study`); (g.pscr || []).forEach(x => bits.push(pscrName(x))); return bits; };
  function spoilsHTML(g) { const bits = bitsOf(Object.assign({}, g, {gold:0})); return `${g.gold ? `<p class="reward-gold">${ico('goldstack')}<strong>+${g.gold} gold</strong></p>` : ''}${bits.length ? `<p class="spoils">${bits.map(esc).join(' · ')}</p>` : ''}${g.items.map(lootHTML).join('')}${(g.scrolls || []).map(page => scrollHTML(page)).join('')}`; }
  const codeHL = q => { try { return SqlEd.hl(SqlEd.format(String(q)), hlTables()); } catch (e) { return esc(String(q)); } };
  const answerHTML = t => `<details class="lesson" open><summary>What would have worked</summary><div class="lb"><pre class="code">${codeHL((t.sql))}</pre></div></details>`;
  const lessonHTML = (l, open) => `<details class="lesson"${open ? ' open' : ''}><summary>${esc(l.title)}</summary><div class="lb"><pre class="code" data-lesson-example>${codeHL(l.code)}</pre><p>${esc(l.body)}</p></div></details>`;
  const needsHTML = t => t.kind === 'dml' ? `<div class="needs"><span>This query changes a practice copy. We’ll check what the copy contains after you run it.</span></div>` : `<div class="needs"><span>The result needs the columns below in this order.</span>${t.ret.split(',').map(x => `<code>${esc(x.trim())}</code>`).join('')}<span>${t.order ? 'sorted as asked' : 'rows in any order'}</span></div>`;

  /* ---------- help: tables, expected result and hint behind one button ---------- */
  const ctx = () => Q || F || DU;
  function helpSheet(refresh=false) {
    if ($('#sql') && Q?.kind!=='learning') {if(refresh){KB.list='help';kbDraw();return fitAll();}return kbView('help');}
    if(Q?.kind==='learning')return $('#sql')&&KB.list==='help'&&!refresh?kbView('help'):learningHelp();
    const c = ctx(), t = c && c.task; if (!t) return; if (Q && Q.kind === 'intro') return sheet(`<h2>Your first query</h2><p>SELECT chooses columns. FROM identifies the table. A comma separates column names; a star means every column.</p>${introTableHTML()}<p>${esc(t.tip)}</p><details class="lesson"><summary>Show a worked answer</summary><div class="lb"><pre class="code">${codeHL(t.sql)}</pre></div></details>`); const tabs = t.tables || tablesIn(t.sql + ' ' + (t.check || '')), full = !!Q && !Q.roll; let w = null; try { w = t.curriculum?ProfessionCurriculum.target(t,curriculumSQL):Engine.target(t); } catch (e) { }
    const maxH = c.noHint ? 0 : Q && Q.kind === 'contract' ? 3 : 1, lv = c.hint + 1, cost = hintCost(lv, c.r), key = S.hints > 0 && cost > 0;
    sheet(`<h2>Help</h2><section class="sec"><h2>Tables</h2>${tabs.map(n => `<details class="lesson"><summary>${n}</summary><div class="lb"><div class="ret">${(t.columns?.[n] || COLS[n] || []).map(x => `<code>${x}</code>`).join('')}</div>${tableHTML(queryTableData(t,n), 4)}</div></details>`).join('')}<div class="row">${t.schemaOnly?'':'<button class="btn sm quiet" data-a="atlas">All tables</button>'}</div></section>
      <section class="sec"><h2>Expected result</h2>${t.kind === 'dml' ? `<p class="cap2">Afterwards this must return:</p><pre class="code">${codeHL((t.check))}</pre>` : ''}${w ? (full ? tableHTML(w, 8) : `<p>${w.rows.length} row${w.rows.length === 1 ? '' : 's'}, with these columns:</p><div class="ret">${w.cols.map(x => `<code>${esc(x)}</code>`).join('')}</div>`) : ''}<p class="cap2">Column names can differ. Values and column order${t.order ? ', and row order,' : ''} must match.</p></section>
      <section class="sec"><h2>Hint</h2>${c.hints.join('')}${maxH === 0 ? '<p class="cap2">No hints for this one.</p>' : c.hint >= maxH ? '<p class="cap2">No more hints.</p>' : `<div class="row"><button class="btn sm" data-a="hint">${['', 'A nudge', 'The shape of the answer', 'The answer'][lv]} · ${cost ? (key ? 'uses a Hint Key' : cost + ' gold') : 'free'}</button></div>`}</section>
      ${Q && Q.lesson ? `<section class="sec"><h2>The lesson</h2>${lessonHTML(Q.lesson, false)}</section>` : ''}`);
  }
  function takeHint() {
    const c = ctx(); if (!c || c.noHint) return; const maxH = Q && Q.kind === 'contract' ? 3 : 1; if (c.hint >= maxH) return; const lv = c.hint + 1, cost = hintCost(lv, c.r), key = S.hints > 0 && cost > 0;
    if (!key && S.gold < cost) return toast(`That hint costs ${cost} gold`); if (key) S.hints--; else S.gold -= cost; c.hint = lv; const t = c.task, txt = lv === 1 ? (t.hint || clauseHint(t.sql)) : lv === 2 ? skeleton(t.sql) : pretty(t.sql);
    if(Q&&lv===3)recordLearning(Q.task,{ok:false,assisted:true,first:false});
    c.hints.push(`<div class="hintbox"><b>${['', 'Nudge', 'Shape · pay −25%', 'Answer · pay −75%'][lv]}</b>${lv === 1 ? `<span>${esc(txt)}</span>` : `<pre class="code">${codeHL(txt)}</pre>`}</div>`); renderHud(); save(); helpSheet(true);
  }

  /* ---------- full-screen exercises: learn, your turn, result. One job a screen. ---------- */
  let Q = null;
  const REPS = FirstDay.tasks;
  const practiceGrade = (task, sql) => Engine.grade(task, sql);
  function tutTask(presented=[]) {return prepareLearning(Learning.next(learningState(),{circle:0,specialist:'intro',seed:rid(),presented})||FirstDay.dummyTask());}
  function openQ(cfg) { closeSay(); closeSheet(); Q = Object.assign({ tries: 0, hint: 0, hints: [], i: 0 }, cfg);
    if(Q.workDecision&&!Q.workDecision.prompt){Scene.pause();$('#enc').hidden=false;$('#nav').hidden=true;return;}
    if(Q.task)Q.task=prepareLearning(Q.task);
    const sharedLesson=Q.kind==='curriculum'&&!Q.orderId&&!Q.sponsor&&!Q.inspection;
    if(Q.lesson&&!sharedLesson)introduceConcepts(Learning.conceptsFor(Q.lesson.code)); if (!Q.step) Q.step = Q.lesson && Q.first ? 'learn' : 'turn'; Scene.pause(); $('#enc').hidden = false; $('#nav').hidden = true; drawQ(); }
  function closeQ(refresh = true) { const then = Q && Q.then; Q = null; $('#enc').hidden = true; $('#enc').innerHTML = ''; $('#nav').hidden = false; closeSheet(); Scene.refresh(); if (refresh) render(); if (then) then(); }
  const showOut = () => { const o = $('#q-out'); if (o && o.scrollIntoView) o.scrollIntoView({ block: 'start', behavior: FAST() ? 'auto' : 'smooth' }); };
  function introTaskLesson() {
    const lessons = {2:['Choose two columns','A comma separates column names. The result keeps their written order.','SELECT order_id, order_total FROM orders;'],3:['Read every column','The star (*) asks for every column. It does not change the table.','SELECT * FROM orders;'],4:['Identify repeat customers','A customer can place several orders. Each receipt has its own number.','SELECT customer_id FROM orders;']};
    const l = lessons[Q.i]; return l ? `<details class="lesson" open><summary>${l[0]}</summary><div class="lb"><p>${l[1]}</p><pre class="code">${codeHL(l[2])}</pre></div></details>` : '';
  }
  const heavyArmor = () => {const arm=itemById(S.eq.armor);return !!arm&&EquipmentRules.materialOf(arm)?.family==='metal';};
  function queryOddsHTML() {
    if(!Q.roll)return '';
    if(Q.sharedForge)return '<p class="cap2">Blacksmithing '+Q.workQuote.minimum+
      ' required · '+Q.workQuote.correctChance+'% chance with a correct query.</p>';
    if(Q.work==='recover')return '<p class="cap2">A useful query restores mana and up to 12 stamina.'+([1,2].includes(S.region)?' Recovering between fights restores twice the usual mana.':'')+'</p>';
    const chance=grade=>Q.work==='hide'?Math.round(Sneaking.chance(rv('hiding'),Q.diff,{correct:1,close:.6,wrong:0}[grade],heavyArmor(),bonus('quieting'))):Q.work==='lock'||Q.work==='force'?SkillCrafting.lockChance(rv(Q.csk),Q.diff,{correct:1,close:.6,wrong:0}[grade],Q.work==='lock'):Q.work&&grade==='wrong'?0:odds(rv(Q.csk),Q.diff,grade).p;
    return `<p class="cap2">Your chance of success is ${chance('correct')}% if the query is correct, ${chance('close')}% if it’s close, and ${chance('wrong')}% if it’s wrong.${Q.work==='hide'&&heavyArmor()?' Heavy armor lowers concealment by 20 percentage points.':''}</p>`;
  }
  const queryInstructions = content => '<details class="query-instructions" open><summary>Query instructions</summary><div class="query-instructions-content">'+content+'</div></details>';
  function drawQ() {
    if(Q.task&&Q.workDecision?.prompt!==false)Q.task=prepareLearning(Q.task);
    const el = $('#enc'), t = Q.task, taming=Q.req?.op==='offer', hasL = !!Q.lesson || Q.step==='sort-demo' || ['intro','cargo','firstpractice'].includes(Q.kind), names = hasL ? ['Learn', 'Your turn', 'Result'] : ['Your turn', 'Result'];
    const head = cur => `<header class="q-head"><button class="q-x" data-a="${taming?'farmleave':'qleave'}">‹ Leave</button><div class="q-steps">${taming?
      TamingView.bars(FarmField.tameState(farmState(),S,Q.req.page)||{}):
      names.map(s => `<span class="${s === cur ? 'on' : ''}">${s}</span>`).join('<i>›</i>')}</div></header>`;
    el.className = 'q'+(Q.roll?' action-query':'')+(Q.step==='turn'?' battle-workspace':'')+(taming?' taming-encounter':'')+(Q.kind==='cargo'?' cargo-lesson':'')+(Q.guidedTechnique?' guided-technique':'');
    if(taming&&Q.step!=='turn')return drawTameScene(el);
    if (Q.kind === 'cargo') return drawCargoEditor(el,head);
    if (Q.guidedTechnique) return drawGuidedTechnique(el, head);
    if (Q.step === 'dummy-choose') return drawLessonStep(el, head);
    if (Q.step[0] === 'i') return drawIntro(el, head('Learn'));
    if (Q.step === 'practice-result') { el.innerHTML = head('Result') + `<div class="q-body">${Q.result}</div><footer class="q-foot"><button class="btn solid big" data-a="introcontinue">Continue</button></footer>`; return; }
    if (Q.step === 'learn') {
      if (Q.kind==='learning' && Q.lesson?.change && ready) {
        const c=Q.lesson, prior=Q.prerequisites||[];
        el.innerHTML=head('Learn')+'<div class="q-body"><h2>'+esc(c.title)+'</h2>'+
          (prior.length?'<details class="lesson"><summary>Review earlier concepts</summary>'+prior.map(id=>conceptHTML(id)).join('')+'</details>':'')+
          lessonDemo(c)+'</div><footer class="q-foot">'+
          (c.id==='select'?'<button class="btn solid" data-a="buildreport" data-step="0">Build together</button><button class="btn quiet" data-a="qturn">Practice</button>':'<button class="btn solid big" data-a="qturn">Try it</button>')+'</footer>';
        return;
      }
      const l = Q.lesson, parts = l.body.split(/(?<=[.!?])\s+(?=[A-Z])/), lead = parts.slice(0, 2).join(' '), rest = parts.slice(2).join(' '); let ex = null; if(ready&&t.curriculum)ex=ProfessionCurriculum.target(t,curriculumSQL);else if (ready && /^\s*(SELECT|WITH)\b/i.test(l.code)) { ex = l.practiceSetup ? Engine.readTask(l,l.code) : t.practiceSetup ? practiceRead(t.practiceSetup,l.code) : Engine.runRead(l.code); if (ex.err) ex = null; }
      el.innerHTML = head('Learn') + `<div class="q-body">${Q.prerequisites?.length?`<section class="sec"><h3>Earlier SQL concepts</h3><p>Read these examples first, or choose one to practice it before continuing.</p>${Q.prerequisites.map(id=>conceptHTML(id,true)).join('' )}</section>`:''}<p class="eyebrow">${CIRCLE[Q.r]} Circle</p><h2>${esc(l.title)}</h2><p>${esc(lead)}</p><p class="lab">Example</p><pre class="code" data-lesson-example>${codeHL(l.code)}</pre>${ex ? `<p class="lab">What it returns</p>${tableHTML(ex, 5)}` : ''}${rest ? `<details class="lesson"><summary>More</summary><div class="lb"><p>${esc(rest)}</p></div></details>` : ''}</div><footer class="q-foot"><button class="btn solid big" data-a="qturn">Try it</button></footer>`; return;
    }
    if (Q.step === 'turn') {
      const workDecision=Q.workDecision;
      const workNotice=workDecision?.prompt?`<p class="cap2">Circle ${masteryNumerals[workDecision.circle]} · ${workDecision.required?'SQL required':'Optional SQL boost'}${workDecision.bonusPercent?' · +'+workDecision.bonusPercent+'% to '+workDecision.component:''}</p>`:'';
      const patternHTML=Q.reidBench?`<p class="workshop-pattern"><b>${esc(Q.recipe.name)}</b> · ${Q.recipe.mats} × ${esc(MATS[Q.r])} supplied</p>`:'';
      el.innerHTML = `<div class="battle-question">${head('Your turn')}<div class="q-body" id="q-body">${queryInstructions(`${patternHTML}${workNotice}${Q.station?'<p>'+esc(Q.station.visible)+'</p>':''}${Q.kind==='town-quest'?townOddsHTML():''}${Q.req?.risk?`<p class="farm-risk">${esc(Q.req.risk)}</p>`:''}<p class="ask">${esc(t.ask)}</p>${needsHTML(t)}<p class="eyebrow">${Q.tasks ? `${Q.i + 1} of ${Q.tasks.length}` : esc(Q.title || '')}</p>${Q.kind==='learning'?'<p class="practice-safety">'+(Q.independent?'Independent practice':'Dojo practice')+' · no resources or RPG rewards</p>':''}${t.teaching||''}${t.tip ? `<p class="tip">${esc(t.tip)}</p>` : ''}${Q.kind === 'intro' ? introTaskLesson() : ''}${queryOddsHTML()}`)}<div id="q-out"></div></div></div>
        ${kbHTML(t, Q.r, Q.work ? ({hide:'Hide',recover:'Recover',lock:'Pick lock',force:'Force lock',craft:'Craft'}[Q.work]||'Run') : Q.roll ? 'Craft' : 'Run', true)}`;
      if(taming){
        const state=FarmField.tameState(farmState(),S,Q.req.page);
        if(state){
          const cost=state.attempt?'':`<p class="farm-risk">First submission spends 1 ${esc(Farm.foodInfo(Q.req.key).name.toLowerCase())} and reserves a stall.</p>`;
          const lead=document.createElement('div'), instructions=document.createElement('div'), ask=$('#q-body .ask');
          lead.className='taming-query-lead';
          ask.before(lead);
          if(cost)instructions.insertAdjacentHTML('afterbegin',cost);
          instructions.append(ask);
          lead.append(instructions);
          lead.insertAdjacentHTML('beforeend',`<section class="taming-query-preview"><h2>${esc(state.animal.name)}</h2>${TamingView.art(state.animal,state.plate,farmAnimalPortrait,'idle')}</section>`);
          TamingView.fitGround(el);
        }
        KB.run='Tame';
      }
      kbDraw();if(Q.draft!=null){const input=$('#sql');input.value=Q.draft;input.setSelectionRange(input.value.length,input.value.length);kbGrow();} kbFocus(); return;
    }
    el.innerHTML = head('Result') + `<div class="q-body">${Q.result}</div><footer class="q-foot">${Q.nextId ? `<button class="btn big" data-a="qnext">Next exercise</button>` : ''}<button class="btn solid big" data-a="qleave">Continue</button></footer>`;
  }
  function introTableHTML(mode) {
    return `<div class="tw"><table class="res"><caption>orders · 4 purchases</caption><thead><tr>${FirstDay.columns.map(c => `<th>${mode==='column'?`<button class="table-pick" data-a="introcheck" data-kind="column" data-v="${c}">${c}</button>`:esc(c)}</th>`).join('')}</tr></thead><tbody>${FirstDay.rows.map((row,i)=>`<tr>${row.map((v,j)=>`<td>${mode==='row'&&j===0?`<button class="table-pick" data-a="introcheck" data-kind="row" data-v="${i}">${esc(v)}</button>`:esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function drawIntro(el, head) {
    let title, body, next;
    const feedback=Q.bout||'';
    if(Q.step==='i1'){
      title='Tables'; next='irow';
      body='<p>An online store keeps its purchases in a <b>table</b> called <code>orders</code>. Each receipt has a number, a customer number, a total in dollars and a date.</p>'+introTableHTML();
    }else if(Q.step==='irow'){
      title='Rows'; next='icol';
      body='<p>One <b>row</b> is one purchase. Find the $125 purchase on February 8. Tap receipt number <b>101</b>.</p>'+introTableHTML('row')+feedback;
    }else if(Q.step==='icol'){
      title='Columns'; next='i2';
      body='<p>A <b>column</b> holds one kind of value. Tap the heading above the purchase dates. Dates show year, month and day.</p>'+introTableHTML('column')+feedback;
    }else{
      title='Read a table with SQL'; next='write';
      const example='SELECT order_date FROM orders';
      body='<p><b>SELECT</b> chooses the column. <b>FROM</b> names the table.</p><pre class="code">'+codeHL(example)+'</pre>'+
        tableHTML(Engine.readTask(FirstDay.deckTask,example))+'<p>Each row shows the date of one purchase. Try another column to look up receipt numbers. The field order_id means receipt number.</p>';
    }
    const needed={irow:'row',icol:'column'}[Q.step];
    const unlocked=!needed||S.seen['intro.'+needed];
    el.innerHTML=head+`<div class="q-body"><p class="eyebrow">Your first SQL lesson · Odalys Brine</p><h2>${title}</h2>${body}</div><footer class="q-foot"><button class="btn solid big" data-a="qstep" data-s="${next}"${unlocked?'':' disabled'}>${next==='write'?'Write your query':'Continue'}</button></footer>`;
  }

  function introCheck(d) {
    const expected={row:['irow','0'],column:['icol','order_date']}[d.kind];
    if(!Q||!expected||Q.step!==expected[0])return;
    const ok=d.v===expected[1];
    if(ok)S.seen['intro.'+d.kind]=1;
    const feedback=ok?d.kind==='row'?'Receipt 101 belongs to customer 8. They also placed order 102.':'The order_date column holds one date per purchase.':
      d.kind==='row'?'Find 101 in the first column.':'Look for dates like 2026-02-08.';
    Q.bout=`<p class="verdict ${ok?'good':'bad'}">${feedback}</p>`;
    save();drawQ();
  }

  function runQ() {
    if (!ready || !Q || Q.step !== 'turn') return;
    if(Q.work==='recover'){
      if(Q.owner!==S||Q.world!==A.world)return closeQ();
      if(staleDevice())return toast('A newer save is open. Reload before continuing.');
    }
    const input = $('#sql'), sql = input.value;
    if (Q.kind === 'cargo') return runCargoLesson();
    if (!sql.trim()) return toast('Write a query first');
    saveLessonDraft(input);
    if(Q.kind==='learning')return runLearning(sql);
    if(Q.kind==='curriculum')return runCurriculum(sql);
    if(Q.reidBench)return runTeachingBrew(sql);
    if(Q.sharedForge||Q.kind==='craft'&&Q.workDecision)return runSharedForge(sql);
    if(Q.work==='craft'&&Q.workDecision)return runSkillCraft(sql);
    if(Q.kind==='dungeon-form')return runDungeonForm(sql);
    if(Q.kind==='farm')return runFarmQuery(sql);
    if(Q.kind==='town-quest')return runTownWork(sql);
    if(Q.kind==='circle-lesson')return runCircleLesson(sql);
    const res = practiceGrade(Q.task, sql), o = $('#q-out'); S.stats.q++;
    const guided=Q.kind==='intro'||Q.kind==='firstpractice'||Q.reidBench;
    recordAttempt(Q,Q.task,res,sql,{assisted:Q.hint>0||Q.shown||guided,role:guided?'guided':'ordinary',
      profession:Q.csk||'adventure',activity:Q.work||Q.kind,awaitsRpg:Q.roll,masteryReceipt:Q.workDecision?.receipt,
      masteryExcluded:!['craft','recover'].includes(Q.work||Q.kind)||Boolean(guided)});
    if (res.err) { Q.syntaxError=true;o.innerHTML = `<div class="verdict err"><h3>That query didn’t run</h3><p>${esc(res.err)}</p><p class="cap2">Errors cost nothing. Fix it and run it again.</p></div>`; save(); return showOut(); }
    if (res.ok) { S.stats.ok++; if (Q.tries === 0 && Q.kind!=='intro' && Q.kind!=='firstpractice') { S.streak++; S.best = Math.max(S.best, S.streak); } if(Q.hint<3){if(Q.kind==='intro'||Q.kind==='firstpractice')cmdLearn(sql);else trainSql(res.used || [], Q.r, sql);} } else { Q.tries++; if(Q.kind!=='intro'&&Q.kind!=='firstpractice')S.streak = 0; }
    if (Q.roll) return craftRoll(res);
    if (!res.ok) { const d = res.diff ? tableHTML({ cols: ['', ...res.want.cols], rows: [['yours', ...res.diff.yours], ['wanted', ...res.diff.target]] }) : ''; o.innerHTML = `<div class="verdict bad"><h3>Not yet</h3>${Q.kind==='firstpractice'?'<p>Odalys says, “You missed it. Take a breath and try again.”</p>':''}${practiceGradeCaption(res)}<p>${esc(res.msg)}</p>${d}</div>${res.got ? '<p class="lab">What your query returned</p>' + tableHTML(res.got, 6) : ''}`; save(); return showOut(); }
    if (Q.kind === 'intro' && Q.tasks && Q.i < Q.tasks.length - 1) { S.seen['intro.rep.' + Q.i] = 1; Q.result = `<h2>That query worked</h2><p>Each row still represents one purchase.</p>${tableHTML(res.got, 8)}<p>Read the column headings and one row before continuing.</p>`; Q.step = 'practice-result'; save(); return drawQ(); }
    if (Q.tasks && Q.i < Q.tasks.length - 1) { Q.i++; Q.task = Q.tasks[Q.i]; Q.tries = 0; toast('Correct'); save(); return drawQ(); }
    finishQ(res);
  }
  function runDungeonForm(sql) {
    const grade = Engine.grade(Q.task,sql);
    if (!grade.ok) {
      $('#q-out').innerHTML='<p class="tip">'+esc(grade.err||grade.msg||'Check your SQL and try again.')+'</p>';
      return showOut();
    }
    Q.result='<h2>SQL complete</h2><p>'+esc(Q.station.outcome)+'</p>'+tableHTML(grade.got,8);
    Q.step='result';
    drawQ();
  }
  const starterAction = () => S.path === 'mage' ? 'Spark' : 'Attack';

  function drawLessonStep(el, head) {
    el.innerHTML=head('Your turn')+'<div class="q-body"><h2>Training dummy</h2><p>Choose your attack.</p></div><footer class="q-foot">'+
      combatButton({id:starterAction()==='Spark'?'spark':'attack',slot:null,name:starterAction(),
        discipline:starterAction()==='Spark'?'magery':'swords'},'practicepage')+'</footer>';
  }

  function saveLessonDraft(input) {
    if (Q?.kind !== 'firstpractice' || Q.step !== 'turn' || !input.closest('#enc')) return;
    const key = 'intro.dummyDraft';
    if (S.seen[key] === input.value) return;
    Q.draft = S.seen[key] = input.value;
    save();
  }

  function showFirstSqlReference() {
    const examples = [FirstDay.tasks[0], FirstDay.tasks[2], FirstDay.tasks[3]];
    sheet('<h2>Your first SQL queries</h2><p>A table holds records. Each row is one record, and each column holds one kind of fact.</p>' +
      '<p>SELECT chooses columns. Put a comma between names, or use * for every column. FROM names the source table.</p>' + introTableHTML() +
      (ready ? examples.map(task => '<pre class="code">' + SqlEd.hl(task.sql, new Set(['orders'])) + '</pre>' +
        tableHTML(Engine.readTask(task,task.sql))).join('') : ''));
  }

  function drawGuidedTechnique(el, head) {
    const task=Q.task, [wins,losses]=Q.practiceScore;
    if(Q.step==='sort-demo'){
      el.innerHTML=head('Learn')+'<div class="q-body"><h2>Sorting rows</h2>'+
        '<p>Without ORDER BY, the database can return rows in any order. ORDER BY sorts the result. Each receipt stays with its date.</p>'+
        lessonDemo(concept('sort'))+
        '<p>Try <b>Newest first</b>. DESC puts later dates or higher numbers first. The next report uses amounts in dollars.</p></div>'+
        '<footer class="q-foot"><button class="btn solid big" data-a="qturn">Try sorting totals</button></footer>';
      return;
    }
    if (Q.step === 'result') {
      const advanced=Q.boutDone&&wins>=3;
      const label=advanced?'Continue with Tamsin':Q.boutDone?'Start another bout':'Next question';
      el.innerHTML=head('Result') + '<div class="q-body">' + Q.result + '</div>' +
        '<footer class="q-foot"><button class="btn solid big" data-a="'+(advanced?'qleave':'learnnext')+'">'+label+'</button></footer>';
      return;
    }
    const example = task.model ? '<p class="guided-dojo-example" data-lesson-example><b>Example</b> <code>' + esc(task.model) + '</code></p>' : '';
    el.innerHTML = '<div class="battle-question">' + head('Your turn') +
      '<div class="guided-dojo-prompt"><p class="ask">' + esc(task.ask) + '</p>' +
      '<p class="guided-dojo-score">You ' + wins + ' · Odalys ' + losses + ' · First to 3</p>' + example +
      '<div id="q-out"></div></div></div>' + kbHTML(task,Q.r,'Run',true);
    kbDraw();
    kbFocus();
  }

  const deckLines = {
    pull: ['You grab the rope and pull. Your arms shake, and the rope slides right back off the cleat.', 'I can’t do it. Why do I feel so weak?', 'comfort'],
    comfort: ['“Hey, don’t worry about it. You’ve had a rough few days. Here, let me help you.”', 'Watch Tamsin', 'turn'],
    holds: ['The rope pulls tight around the cleat and stays there. “That’s holding tight. Thanks!”', 'What was that?', 'question'],
    question: ['“What was what?”', 'That language. I didn’t understand any of it.', 'answer'],
    answer: ['“That was SQL. You don’t know what SQL is?”', 'I’ve never seen it before in my life.', 'laugh'],
    laugh: ['Tamsin laughs. “Sorry, I’m not laughing at you. I’ve just never met anyone who didn’t know it. SQL is the language everyone here uses. Honestly, nobody really knows why it works. It just does.”\n\n“When we get to shore, I’ll introduce you to my friend Odalys. She’s a master of this stuff, and she’ll teach you everything you need to know.”', 'Back to the deck', 'done']
  };

  function drawDeckLesson(step) {
    const [line, label, next] = deckLines[step];
    if(boatActive())boatRender();
    const tamsin=Scene.find(e=>e.shipPerson==='tamsin'||e.lessonRole==='tamsin');
    dlg(tamsin,line,[{t:label,a:'cargostep',d:{step:next}}]);
  }

  const deckQuerySteps = [
    { view:'cmd', control:'[data-ins=SELECT]', label:'Choose SELECT.', text:'SELECT' },
    { view:'tables', control:'[data-ins=order_id]', label:'Choose receipt numbers with order_id.', text:' order_id' },
    { view:'tables', control:'[data-fn=ret]', label:'Start a new line.', text:'\n' },
    { view:'cmd', control:'[data-ins=FROM]', label:'Choose FROM.', text:'FROM' },
    { view:'tables', control:'[data-ins=orders]', label:'Use the store’s orders table.', text:' orders' }
  ];
  const deckQuery=deckQuerySteps.map(step=>step.text).join('');

  function drawCargoEditor(el, head) {
    const lesson=Q;
    el.innerHTML='<div class="battle-question">'+head('Learn')+
      '<div class="cargo-cue"><p id="cargo-next" role="status"></p></div></div>'+
      kbHTML(lesson.task,1,'Run',true,null);
    const input=$('#enc #sql'), cue=$('#cargo-next');
    input.readOnly=true;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function show(index) {
      if(Q!==lesson||!input.isConnected)return;
      const step=deckQuerySteps[index];
      lesson.cargoControl=step?.control||'[data-fn=run]';
      lesson.demoReady=!step;
      KB.list=step?.view||'tables';
      kbDraw();
      cue.textContent=step?.label||'There! Now tap Run.';
      input.value=deckQuerySteps.slice(0,index+1).map(item=>item.text).join('');
      hlSync();
      if(step)setTimeout(()=>show(index+1),FAST()?120:850);
    }
    show(reduced?deckQuerySteps.length:0);
  }

  let cargoLesson=null;
  function advanceCargo(step) {
    if(cargoLesson?.owner!==S||SB?.opts[0]?.a!=='cargostep'||deckLines[S.seen['intro.deckBeat']]?.[2]!==step)return;
    if(step==='done')return acknowledgeCargo();
    S.seen['intro.deckBeat']=step;
    save();
    if(step==='turn')openCargoEditor();
    else drawDeckLesson(step);
  }

  function openCargoEditor() {
    $('#onboard').hidden=true;
    openQ({kind:'cargo',r:1,step:'turn',title:'Help with the rope',
      task:{...FirstDay.deckTask,sql:deckQuery,referenceCommands:['SELECT','FROM'],learningPrepared:true}});
  }

  function openCargoLesson(onComplete) {
    if(S.seen['intro.cargo'])return onComplete?.();
    if(!ready||Q)return;
    cargoLesson={owner:S,onComplete};
    const saved=S.seen['intro.deckBeat'];
    const step=Object.hasOwn(deckLines,saved)||saved==='turn'?saved:S.seen['intro.cargoResult']?'holds':'pull';
    S.seen['intro.deckBeat']=step;
    if(step==='turn')openCargoEditor();
    else drawDeckLesson(step);
  }

  function runCargoLesson() {
    if(!Q.demoReady||cargoLesson?.owner!==S)return;
    Engine.readTask(Q.task,Q.task.sql);
    S.seen['intro.deckBeat']='holds';
    save();
    closeQ(false);
    drawDeckLesson('holds');
  }

  function acknowledgeCargo() {
    const {onComplete}=cargoLesson;
    cargoLesson=null;
    S.seen['intro.cargo']=1;
    delete S.seen['intro.deckBeat'];
    delete S.seen['intro.cargoDraft'];
    delete S.seen['intro.cargoResult'];
    save();
    closeSay();
    if(onComplete)onComplete();
    else render();
  }

  function openDummyQuiz() {
    if (Q) return;
    const practicePage = S.seen['intro.dummyAction'] === starterAction() ? starterAction() : null;
    const started=S.seen['intro.dummyLesson']||S.seen['intro.dummyDraft']!=null;
    openQ({ kind:'firstpractice', r:1, step:practicePage?(started?'turn':'i1'):'dummy-choose', practicePage,
      draft:S.seen['intro.dummyDraft'] ?? '', title:practicePage || 'Training dummy',
      task:FirstDay.dummyTask() });
  }

  function introAfter() {
    const o = Scene.find(e=>e.kind==='odalys');
    if (!o) return;
    CE=o; dlg(o, '“Hello again. Would you like to practice? There’s always room on the mat.”',
      [{t:'Practice on the dummy',a:'intropractice'},{t:'Review the first lesson',a:'start',d:{k:'intro'}},{t:'Meet the SQL specialists',a:'learninghub',d:{r:1}}]);
  }
  function finishQ(res) {
    const t = Q.r, lk = luck(), k = Q.kind, o = { gold: 0, mats: {}, items: [], scrolls: [] }; let head = 'Correct', note = '', mult = 1;
    if (Q.tries === 0 && Q.hint === 0) mult += .2; if (Q.hint === 2) mult -= .25; if (Q.hint >= 3) mult = .25;
    if (k === 'contract') { const again = !!S.done[Q.id], paid = !!A.paid[Q.id], cur = CONTRACTS.find(c => c.id === Q.id); o.gold = again || paid ? 0 : (15 * t + 10) * mult;
      if (!again) { S.done[Q.id] = { t: now(), tries: Q.tries, hint: Q.hint }; if (!paid) { A.paid[Q.id] = 1; o.mats[t] = 1; if (rnd() < .3) o.items.push(makeItem(rollRarity(lk), t)); } } else note = 'From memory. It pays once.';
      if (!again) note = 'You completed the SQL exercise.'; if (!again && paid) note += ' Already paid once, to another of your characters.'; head = again ? 'Still sharp' : 'Exercise done'; const nx = CONTRACTS.find(c => c.r === t && !S.done[c.id] && giverOf(c) === giverOf(cur)); Q.nextId = nx ? nx.id : null; }
    else if (k === 'rounds') { o.gold = (8 * t + 6) * mult; o.mats[t] = 1; Q.inst.done = true; head = 'Drill done'; if (S.rounds.tasks.every(x => x.done) && !S.rounds.claimed) { S.rounds.claimed = true; const top = maxRegion(); o.items.push(makeItem(rollRarity(lk, 1), top)); o.sigils = 1; o.gold += 30 * top; note = 'All five drills done. The day’s chest is yours.'; } }
    else if (k === 'rumor') { o.gold = 40 * t; S.rum[Q.id] = now(); o.items.push(uniq(Q.drop)); o.sigils = 1; o.scrolls.push('c' + t + 'r'); head = 'Challenge complete'; }
    else if (k === 'firstpractice') {
      S.seen['intro.practice'] = 1;
      S.tut = Math.max(1, S.tut);
      delete S.seen['intro.dummyDraft'];
      if (gid() === 'odalys') { const day=FirstDay.begin(S); day.stage='hunt'; day.dojoReturn=true; S.gd=gix('fight'); gEnter(); }
      head = 'Your first ability';
      note = 'Odalys catches the dummy before it hits the floor. “Good! You knocked it right over. Come back here to practice for free. When you’re ready for a ranked bout, ask Hesper Coyle here on the dojo floor. Your first bout is open now. Each win opens the next town’s bout.” Tamsin is waiting outside.';
      if(S.firstDay?.dojoReturn && S.dj?.[1]?.ranked){ const objective=FirstDay.trackedObjectives(S,{isMain:isMain()}).tasks.find(task=>task.taskId==='dojo-return'); note='Odalys catches the dummy. “Good! You can always come back here for free practice.”'+(objective?' '+esc(objective.action)+'.':'')+' Tamsin is waiting outside.'; }
      if (isMain()) note = IlvaText.firstPractice + ' ' + note;
      const dummy = Scene.find(e => e.kind === 'dummy' && e.i === 9);
      if (dummy) {
        Scene.FX.swing('me', dummy, Q.practicePage === 'Spark' ? 'spell' : 'hit');
        Scene.FX.hit(dummy, '✓', '#ffe9a0');
      }
    }
    else if (k === 'intro') { const first = !S.met['1.0']; S.met['1.0'] = 1; S.done.c101 = S.done.c102 = { t: now(), tries: 0, hint: 0 }; o.gold = first ? 25 : 0; S.tut = Math.max(1, S.tut); S.seen['intro.rep.' + (REPS.length - 1)] = 1; if (gOn() && S.gd <= gix('odalys')) { S.gd = gix('odalys'); gEnter(); } head = 'First lesson done'; note = 'You used the same SQL on two practice tables. You can revisit the examples in Lessons.'; Q.then = introAfter; }
    const g = grant(o), clean = Q.tries === 0 && Q.hint === 0 && k !== 'intro' && k !== 'firstpractice' ? '<p><span class="pill ok">first try, no hints +20%</span></p>' : ''; tick(); save(); renderHud();
    Q.result = `<p class="eyebrow">Result</p><h2 class="good">${esc(head)}</h2>${practiceGradeCaption(res)}${note ? `<p class="story">${esc(note)}</p>` : ''}${clean}${spoilsHTML(g)}${res && res.got && Q.task.kind !== 'dml' ? '<p class="lab">What your query returned</p>' + tableHTML(res.got, 8) : ''}`; Q.step = 'result'; drawQ();
  }
  function craftRoll(res) {
    if(Q.work)return finishSkillWork(res);
    const t = Q.r, x = Q.recipe, pg = bestPage('craft'), o = odds(rv(Q.csk), Q.diff, res.grade, res.share), win = rnd() * 100 < o.p, gl = [], g0 = gain(Q.csk, Q.diff, { correct: 1, close: .6, partial: .4, wrong: 0 }[res.grade]); if (g0) gl.push(g0); let body;
    settleAttempt(Q,win?'success':'failure');
    Sound.sfx(win ? Q.csk === 'alchemy' ? 'alchemy' : 'smith' : 'craftFail');
    if (win) { const exc = res.ok && rnd() * 100 < rv(Q.csk) + (pg && pg.rare ? 20 : 0), out = { items: [] }; let head; S.mats[t] = have(t) - x.mats; if (x.sigils) S.mats.sigil = have('sigil') - x.sigils;
      if (x.id === 'scroll') { S.hints += exc ? 2 : 1; head = exc ? 'Two Hint Keys' : 'A Hint Key'; } else if (x.id === 'tonic') {
        const amount=exc?2:1;
        S.tonics+=amount;
        head=amount===2?'Two Healing Draughts':'A Healing Draught';
      }
      else { const made=craftEquipment(Q,res,pg,exc);out.items.push(made.item);head=made.title; }
      experience(S,{source:'profession',activity:'craft',tier:t,opportunity:Q,skill:Q.csk});
      curriculumPractical(S,'craft',Q.csk,x.id);
      professionOutcome(S,x.id,Q.historyPresentation,null,out.items[0]?.id);
      body = `<h2 class="good">${head}</h2>${spoilsHTML(grant(out))}`; }
    else { const lost = Math.ceil(x.mats / 2); S.mats[t] = Math.max(0, have(t) - lost); body = `<h2 class="bad">Ruined</h2><p>The piece is ruined. You lost ${lost} ${MATS[t]}.</p>`; }
    tick(); save(); renderHud(); Q.result = `<p class="eyebrow">Result</p><p class="rollline"><b class="g-${res.grade}">${GRADE_N[res.grade]}</b> query · ${o.p}% chance</p>${body}${gainsHTML(gl)}${res.ok ? '' : answerHTML(Q.task)}`; Q.step = 'result'; drawQ();
  }
  function runTeachingBrew(sql) {
    const question=Q, {reidBench:bench,r,diff}=question;
    if(question.owner!==S||question.world!==A.world||!workshopReady(bench)||
        ReidLessons.state(S).active!=='tonic'||ReidLessons.completed(S,'tonic'))return closeQ();
    const res=practiceGrade(question.task,sql);
    const chance=odds(rv('alchemy'),diff,res.grade,res.share).p;
    const won=!res.err&&(question.teachingRoll ??= rnd())*100<chance;
    const attemptFields=['historyTask','historyPresentation','historyAttempt','historyScope','historyIdentity'];
    const previous=Object.fromEntries(attemptFields.map(key=>[key,question[key]]));
    let receipt, gained, xp=0;
    const before=progressionView();
    const saved=farmCommit(()=>{
      receipt=recordAttempt(question,question.task,res,sql,{assisted:true,role:'guided',profession:'alchemy',
        activity:'craft',awaitsRpg:true,masteryExcluded:true,deferNotice:true});
      if(!receipt.accepted)return 'That submission was already recorded.';
      S.stats.q++;
      if(res.err)return true;
      if(res.ok){
        S.stats.ok++;
        if(question.tries===0){S.streak++; S.best=Math.max(S.best,S.streak);}
        if(question.hint<3)trainSql(res.used||[],r,sql);
      }else S.streak=0;
      if(!settleAttempt(question,won?'success':'failure'))return 'The brew result could not be recorded.';
      gained=gain('alchemy',diff,queryQuality(res));
      if(won){
        if(!receiveWorkshopDraughts(1))return 'Make room for the Healing Draught and try again.';
        if(!ReidLessons.record(S,{type:'tonic'}))return 'The workshop lesson could not be recorded.';
        xp=experience(S,{source:'profession',activity:'craft',tier:r,opportunity:question,skill:'alchemy',notify:false});
        curriculumPractical(S,'craft','alchemy','tonic');
        professionOutcome(S,'tonic',question.historyPresentation);
      }
      tick();
      return true;
    });
    if(saved!==true){Object.assign(question,previous);return toast(saved);}
    notifySqlProgress(receipt);
    if(res.err){question.syntaxError=true; $('#q-out').innerHTML=sharedSqlResult(res,null);return showOut();}
    if(!res.ok)question.tries++;
    Sound.sfx(won?'alchemy':'craftFail');
    if(xp>0)showExperience(before,progressionView(),xp,'profession');
    question.result='<p class="rollline">'+esc(GRADE_N[res.grade])+' query · '+chance+'% chance</p>'+
      (won?'<h2 class="good">A Healing Draught</h2>':
        '<h2 class="bad">Ruined</h2><p>The workshop has fresh supplies. Return to the bench to try again.</p>')+
      gainsHTML(gained?[gained]:[])+(res.ok?'':answerHTML(question.task));
    question.step='result';
    drawQ();
  }
  function craftEquipment(question, grade, page, exceptional) {
    const {recipe,r,slot,material,archetype,diff,csk}=question;
    const skill=slot==='weapon'?(S.path==='mage'?'magery':armsSkill()):null;
    const item=makeItem(recipe.id,r,slot,skill,{source:'craft',material,archetype,skill:rv(csk),
      queryQuality:queryQuality(grade),difficulty:diff,rarePage:!!page?.rare});
    if(!item.equipment&&exceptional){
      for(const key in item.stats)item.stats[key]=Math.round(item.stats[key]*1.25);
      item.name='Exceptional '+item.name;
    }
    return {item,title:item.equipment?EquipmentRules.QUALITY[item.equipment.quality].name+' work':
      exceptional?'Exceptional work':'Well made'};
  }
  const craftMasteryEligible=recipe=>recipe.gear||recipe.id==='tonic';
  const sharedForgeRecipe=(recipe,tier)=>recipe.gear&&recipe.id==='uncommon'&&tier===1;
  const craftDifficulty=(recipe,tier)=>Math.min(100,diffOf(tier)+({rare:8,epic:16,legendary:24}[recipe.id]||0));
  const drawForgeOutcome=()=>rnd();
  function workshopContext(kitId,bench=CE) {
    return {actor:S,worldId:A.world,farm:farmState(),kitId,inventory:ProfessionInventory,
      atBench:workshopReady(bench),blocked:staleDevice()||!!F};
  }
  function workbenchStarterKits(bench) {
    const context=workshopContext(null,bench);
    if(!context.atBench||context.blocked||PracticeBoot.active)return;
    const pending=['alchemy','crafting'].filter(kit=>!ProfessionInventory.view(S,A.world,kit).tier);
    if(!pending.length)return;
    const saved=farmCommit(()=>pending.every(kit=>WorkshopKits.acquire(context,kit))||'The workshop kits could not be issued.');
    if(saved!==true)toast(saved);
  }
  const workshopTonicRef={store:'tonics',id:'tonics'};
  function receiveWorkshopDraughts(count) {
    const context=workshopContext('alchemy');
    const quote=ProfessionInventory.quote(context,{kind:'add',ref:workshopTonicRef,count});
    return quote.ok&&ProfessionInventory.apply(context,quote).ok;
  }
  function standardCraftQuote(recipe,tier,page,variant,bench=CE) {
    const kit=WorkshopKits.kitFor(recipe), context=workshopContext(kit,bench);
    const costs=WorkshopKits.costs(recipe,variant);
    const stock=WorkshopKits.stock(context,tier);
    return ProfessionWork.quote({skill:rv(recipe.gear?'smith':'alchemy'),
      minimum:sharedForgeRecipe(recipe,tier)?ProfessionWork.standardForgeMinimum:0,
      difficulty:craftDifficulty(recipe,tier),commitment:'graded',
      requirements:{pattern:!!page&&page.c>=tier,space:!recipe.gear||S.inv.length<60,
        draughtRoom:PracticeBoot.active||recipe.id!=='tonic'||ProfessionInventory.quote(context,{kind:'add',ref:workshopTonicRef,count:2}).ok,
        tool:!kit||!!WorkshopKits.benchTool(context,kit)},
      available:stock,successCosts:costs.success,failureCosts:costs.failure});
  }
  function workshopPanelContext(kitId) {
    const context=workshopContext(kitId), circle=here();
    return {...context,circle,icon:ico,materialName:MATS[circle],
      recipes:kit=>kit==='alchemy'
        ? [{recipe:RECIPES.find(row=>row.id==='tonic')},{recipe:RECIPES.find(row=>row.id==='tonic'),variant:WorkshopKits.alternate}]
        : [...RECIPES.filter(row=>row.gear).map(recipe=>({recipe})),
            ...SkillCrafting.recipes.filter(row=>row.skill==='carpentry').map(recipe=>({recipe}))],
      recipeQuote:(recipe,variant)=>{
        const stock=WorkshopKits.stock(context,circle);
        const inputs=WorkshopKits.costs(recipe,variant);
        const carpenter=recipe.skill==='carpentry';
        const quote=carpenter?null:standardCraftQuote(recipe,circle,bestPage('craft'),variant);
        const batches=WorkshopKits.batches(stock,inputs.success);
        const reason=recipe.minR>circle?'Requires a Circle '+recipe.minR+' workbench.':
          carpenter?(batches?null:'More '+MATS[circle]+' required.'):quote.eligible?null:craftQuoteReason(quote,circle);
        const spoiled=Object.entries(inputs.failure).map(([key,n])=>n+' '+(key==='specimen'?'Bladderwrack':MATS[circle])).join(' · ');
        const result=recipe.gear?recipe.makes:recipe.note||recipe.makes;
        return {batches,reason,summary:result+' Spoiled work uses '+spoiled+'.'};
      },
      stockName:row=>row.item?.name||({tonics:'Healing Draught',farmGoods:'Bladderwrack'}[row.ref.store])||
        (row.ref.id==='sigil'?'Brass Sigil':MATS[row.ref.id]),
      drinkReason:S.hp>=maxHp()?'Your health is full.':null,
      drink:()=>ACT.tonic(),
      commit:change=>{const saved=farmCommit(change);if(saved!==true)toast(saved);return saved;},
      start:(recipe,variant)=>{
        if(!workshopReady(CE))return toast('Approach a workbench.');
        if(recipe.gear){benchSection='equipment';return SH.bench();}
        return recipe.skill==='carpentry'?ACT.profession({id:recipe.id}):ACT.craft({id:recipe.id,variant});
      }
    };
  }
  function workshopKitArt(kitId,tier) {
    const src=WorkshopKits.art(kitId,tier);
    return src?'<img width="44" height="44" alt="" src="'+src+'">':'';
  }
  function workshopSupplierStock(vendor) {
    const entries=[];
    for(const [kitId,kit] of Object.entries(WorkshopKits.kits)){
      const current=()=>ProfessionInventory.view(S,A.world,kitId);
      const opened=current(), tier=Math.max(2,opened.tier+1);
      const offer=(intent,amount,comparison,reasonFor)=>{
        const context=workshopContext(kitId,null);
        const quote=ProfessionInventory.quote(context,intent);
        const reason=reasonFor(quote);
        return {amount,count:1,destination:kitId,comparison,reason,
          available:!reason&&(quote.ok||quote.reason==='funds')};
      };
      const commit=(intent,tool)=>()=>{
        if(!validShop()||CE!==vendor)return;
        const saved=farmCommit(()=>{
          const context=workshopContext(kitId,null);
          const quote=ProfessionInventory.quote(context,intent);
          return quote.ok&&ProfessionInventory.apply(context,quote).ok||'This item is unavailable.';
        });
        if(saved!==true){toast(saved);return;}
        if(tool)return {equipId:tool.id,equipAction:'workshoppurchaseequip'};
        toast(kit.name+' upgraded.');
      };
      if(tier<=3){
        const amount=tier===2?150:750, intent={kind:'upgrade',kitId,tier};
        const limits=tier===2?[2,8]:[4,12];
        const name=(tier===2?'Journeyman’s ':'Master’s ')+kit.name;
        entries.push({name,ic:kit.tool.icon,iconHTML:workshopKitArt(kitId,tier),
          descriptionHTML:workshopKitArt(kitId,tier)+'<p>More room for tools and supplies.</p>',
          offer:()=>offer(intent,amount,[{label:'Tool slots',current:current().limits.tools,candidate:limits[0]},
            {label:'Supply stacks',current:current().limits.supplies,candidate:limits[1]}],
            quote=>!current().tier?'Receive the starter kit at a workbench first.':
              quote.reason==='tier'?'This upgrade is already owned or a prior tier is required.':undefined),
          commit:commit(intent)});
      }
      const tool=WorkshopKits.starterTool(kitId);
      const unitPrice=12, intent={kind:'buy',ref:{store:'tools',id:tool.id},item:tool,count:1,unitPrice};
      entries.push({name:tool.name,ic:tool.icon,meta:'A carried replacement for your '+kit.name+'.',
        offer:()=>offer(intent,unitPrice,[{label:'Tool',current:WorkshopKits.benchTool(workshopContext(kitId,null),kitId)?.name||'None equipped',
          candidate:tool.name}],quote=>!current().tier?'Receive the starter kit at a workbench first.':
            quote.reason==='capacity'?'Already carried or tool storage is full.':undefined),
        commit:commit(intent,tool)});
    }
    return entries;
  }
  function craftQuoteReason(quote,tier) {
    if(quote.code==='skill')return 'Blacksmithing '+quote.minimum+' required.';
    if(quote.missing?.includes('pattern'))return 'Learn a Pattern Book page for this Circle.';
    if(quote.missing?.includes('space'))return 'Your bag is full.';
    if(quote.missing?.includes('draughtRoom'))return 'Make room for the Healing Draughts.';
    if(quote.missing?.includes('tool'))return 'Use a brewing or trade tool at the workbench.';
    return quote.shortages?.map(({id,required,available})=>
      'Need '+(required-available)+' more '+(id==='material'?MATS[tier]:id==='specimen'?'Bladderwrack':'Brass Sigil')).join(' · ')||'Work unavailable.';
  }
  function craftRecipeRow(recipe,tier,page,variant) {
    const quote=standardCraftQuote(recipe,tier,page,variant);
    const title=variant?'Healing Draught with Bladderwrack':recipe.id==='scroll'?'Hint Key':recipe.name;
    const circle=sharedForgeRecipe(recipe,tier)?1:page?.c,eligible=quote.eligible&&craftMasteryEligible(recipe)&&quote.correctChance<95;
    return `<li class="craft-recipe"><span class="nm${recipe.gear?' rar-'+recipe.id:''}">${esc(title)}${recipe.gear?' · '+benchSlot:''}</span>
      <div class="row"><span class="meta grow">${variant?'4 '+MATS[tier]+' + 1 Bladderwrack':recipe.mats+' '+MATS[tier]}${recipe.sigils?' + '+recipe.sigils+' sigil':''}
      · ${quote.correctChance}% if correct${quote.minimum?' · Blacksmithing '+quote.minimum:''}
      ${quote.eligible?'':`<small>${esc(craftQuoteReason(quote,tier))}</small>`}</span>
      <button class="btn sm${workSqlClass(circle,eligible)}" data-a="craft" data-id="${recipe.id}"${variant?' data-variant="'+variant+'"':''}${quote.eligible?'':' disabled'}${workSqlButton(circle,eligible,'Craft '+title)}>Craft</button></div></li>`;
  }
  function runSharedForge(sql) {
    const question=Q, {recipe,r,csk,diff,variant,bench}=question;
    if(question.owner!==S||question.world!==A.world||!workshopReady(bench)||r!==here())return closeQ();
    const page=bestPage('craft'), quote=standardCraftQuote(recipe,r,page,variant,bench);
    if(!quote.eligible)return toast('The workbench requirements have changed.');
    const grade=sql===null?null:ProfessionLearning.grade(question.task,sql,{SQL:curriculumSQL,gradeNative:Engine.grade});
    const origin=grade===null||!grade.err&&workGrade(question,grade)===automaticWork?'automatic':null;
    const benefit=independentlyBoosted(question,grade);
    const priorRoll=question.forgeRoll;
    const roll=grade?.err?0:(question.forgeRoll ??= drawForgeOutcome());
    const work=ProfessionWork.resolve(quote,grade,roll,{origin,bonusPercent:benefit});
    const commits=work.result==='success'||work.result==='failure';
    let receipt, crafted, gained, xp=0, levelBefore;
    const saved=farmCommit(()=>{
      if(grade){
        receipt=sharedSubmission(question,sql,grade,'craft',commits);
        if(!receipt.accepted)return 'That submission was already recorded.';
        S.stats.q++;
        if(grade.err)return true;
        if(grade.ok){
          S.stats.ok++;
          if(question.tries===0){S.streak++;S.best=Math.max(S.best,S.streak);}
          if(question.hint<3)trainSql(grade.used||[],r,sql);
        }else S.streak=0;
      }
      if(!commits)return true;
      if(receipt&&!ProfessionLearning.resolveRpg(activeLearningWorld(),{scope:receipt.scope,identity:receipt.identity,result:work.result}))return 'The forge could not record the result.';
      commitWorkSql(question.workDecision);
      if(!WorkshopKits.consume(workshopContext(WorkshopKits.kitFor(recipe),bench),r,work.costs))
        return 'The materials are no longer available.';
      const strength=origin==='automatic'?automaticWork:grade;
      gained=gain(csk,diff,queryQuality(strength));
      if(work.result==='success'){
        const fine=(origin==='automatic'||grade.ok)&&(question.workmanshipRoll ??= rnd())*100<rv(csk)+(page.rare?20:0);
        if(recipe.id==='tonic'){
          const count=fine?2:1;
          if(!receiveWorkshopDraughts(count))return 'Make room for the Healing Draughts.';
          crafted={title:count===1?'A Healing Draught':'Two Healing Draughts'};
        }else{
          crafted=(question.craftedGear ??= craftEquipment(question,strength,page,fine));
          give(crafted.item);
        }
        levelBefore=progressionView();
        xp=experience(S,{source:'profession',activity:'craft',tier:r,opportunity:question,skill:csk,notify:false});
        curriculumPractical(S,'craft',csk,recipe.id);
        professionOutcome(S,recipe.id,question.workDecision?.receipt||question.historyPresentation,null,crafted.item?.id);
      }
      tick();
      return true;
    });
    if(saved!==true)return toast(saved);
    if(receipt)acceptSharedSubmission(question,receipt);
    if(grade?.err){question.forgeRoll=priorRoll;question.syntaxError=true;}
    if(!commits){$('#q-out').innerHTML=sharedSqlResult(grade,null);return showOut();}
    if(question.workDecision?.consumesArm)clearWorkSql();
    Sound.sfx(crafted?(csk==='alchemy'?'alchemy':'smith'):'craftFail');
    if(xp>0)showExperience(levelBefore,progressionView(),xp,'profession');
    const spent='Used '+work.costs.material+' '+MATS[r]+(work.costs.sigil?' · '+work.costs.sigil+' Brass Sigil':'')+
      (work.costs.specimen?' · '+work.costs.specimen+' Bladderwrack':'');
    question.result=(grade?sharedSqlResult(grade,{...work,label:crafted?'Craft succeeded':'Craft failed'},spent):
      '<h2>'+(crafted?'Craft succeeded':'Craft failed')+'</h2><p>'+esc(spent)+'</p>')+
      (crafted?'<h3>'+esc(crafted.title)+'</h3>'+(crafted.item?lootHTML(crafted.item):''):'')+
      (benefit?workBoostFeedback(work.baseChance,work.chance):'')+
      gainsHTML(gained?[gained]:[])+(grade&&!grade.ok?answerHTML(question.task):'');
    question.step='result';
    drawQ();
  }

  let LOCK = null;
  const craftSlots=['weapon','armor','shield','head','hands','feet','cloak','ring','charm'];
  let benchMaterial='',benchArchetype='plate',benchSection='equipment';
  const craftShapes={plate:'Plate Cuirass',chain:'Chain Shirt',leather:'Leather Jerkin',robe:'Travelling Robe'};
  function craftTemplate(){const w=S.path==='mage'?'magery':armsSkill();return {slot:benchSlot,w,name:benchSlot==='weapon'?(w==='magery'?'Oak Staff':w==='archery'?'Short Bow':'Iron Sword'):benchSlot==='armor'?craftShapes[benchArchetype]:({shield:'Wooden Shield',head:'Steel Helm',hands:'Leather Gloves',feet:'Leather Boots',cloak:'Wool Cloak'}[benchSlot]||'Ring')};}
  function craftMaterialHTML(){const materials=EquipmentRules.eligibleMaterials(craftTemplate(),here());if(!materials.length)return '';if(!materials.some(m=>m.id===benchMaterial))benchMaterial=materials[materials.length-1].id;return `${benchSlot==='armor'?'<h3>Armour construction</h3><div class="chips">'+Object.entries(craftShapes).map(([id,name])=>'<button class="chip'+(id===benchArchetype?' on':'')+'" data-a="craftshape" data-id="'+id+'">'+name+'</button>').join('')+'</div>':''}<h3>Material</h3><div class="chips">${materials.map(m=>`<button class="chip${m.id===benchMaterial?' on':''}" data-a="craftmaterial" data-id="${m.id}"><i class="material-swatch" style="--material:${m.palette.mid}"></i>${esc(m.name)}</button>`).join('')}</div><p class="cap2">Your material sets the surface and base improvement. Skill and query quality determine Standard, Fine, Exceptional or Masterwork craftsmanship. Magic is added separately at the enchanting station.</p>`;}
  const queryQuality = res => ({correct:1,close:.6,partial:.4,wrong:0})[effectiveWorkGrade(res)] || 0;
  function beginSkillWork(work,options={}) {
    if(work==='recover'&&staleDevice())return toast('A newer save is open. Reload before continuing.');
    if(work==='recover'&&S.mana>=Progression.maxMana(S)&&S.stamina>=maxStamina())return toast('Mana and stamina are full. Visit a dojo for safe SQL practice.');
    if(work==='recover'&&activePursuit())return toast('Lose your pursuer before recovering outside combat.');
    if(!ready||Q||F)return;
    if(work==='hide'&&mounted())return toast('Dismount before hiding.');
    if(work==='hide'&&Scene.observed())return toast('Break their line of sight or get farther away before hiding.');
    const t=Math.max(1,Math.min(8,options.r||here())),choices=BOUNTIES.filter(b=>b.r===t&&!/^b80[123]/.test(b.id));
    if(!choices.length)return;
    const recipe=SkillCrafting.find(options.recipe),sid=recipe?recipe.skill:work==='hide'?'hiding':work==='recover'?'meditation':work==='force'?'tactics':'lockpicking';
    const diff=options.diff??(recipe?Math.min(95,recipe.diff+(t-1)*5):diffOf(t));
    const bench=recipe?CE:null;
    if(recipe&&(!workshopReady(bench)||!SkillCrafting.can(S,recipe.id,t)))return;
    const workDecision=recipe?prepareWorkSql(t,'profession:'+bench.id+':'+recipe.id,odds(rv(sid),diff,'correct').p<95?'chance':null):
      work==='recover'?prepareWorkSql(t,'recovery',null):null;
    const draw=workDecision?workTaskSeed(workDecision):null;
    const tpl=workDecision?choices[draw%choices.length]:pick(choices);
    openQ({kind:'skillwork',roll:true,work,owner:S,world:A.world,bench,workDecision,options,csk:sid,r:t,diff,
      task:makeTask({tpl:tpl.id,seed:draw??seeded(tpl.id)},recipe?recipe.skill==='inscription'?'inscription':'carpentry':work==='recover'?'arcane':'rogue'),
      title:recipe?recipe.name:work==='hide'?'Find cover':work==='recover'?'Recover mana and stamina':work==='force'?'Force the optional lock':'Pick and disarm the lock'});
    if(recipe&&!workDecision&&!PracticeBoot.active){closeQ();return toast('The work could not be prepared. Try again.');}
    if(workDecision&&!workDecision.prompt)return recipe?runSkillCraft(null):finishSkillWork(automaticWork);
  }
  function runSkillCraft(sql) {
    const question=Q, {r,csk,diff,bench,options,workDecision}=question;
    const recipe=SkillCrafting.find(options.recipe);
    if(question.owner!==S||question.world!==A.world||r!==here()||!workshopReady(bench)||!SkillCrafting.can(S,recipe.id,r))return closeQ();
    const grade=sql===null?null:Engine.grade(question.task,sql);
    const strength=grade?workGrade(question,grade):automaticWork;
    const quality=grade?.err?0:queryQuality(strength), bonus=independentlyBoosted(question,grade);
    const base=quality?odds(rv(csk),diff,effectiveWorkGrade(strength),strength.share).p:0;
    const chance=bonus?SqlMastery.chance(base,bonus,95):base;
    let receipt,ok,gained;
    const before=progressionView();
    let xp=0;
    const saved=farmCommit(()=>{
      if(grade){
        receipt=sharedSubmission(question,sql,grade,'craft',!grade.err);
        if(!receipt.accepted)return 'That submission was already recorded.';
        S.stats.q++;
        if(grade.err)return true;
        if(grade.ok){S.stats.ok++;trainSql(grade.used||[],r,sql);}
      }
      question.craftRoll ??= rnd();
      ok=quality>0&&question.craftRoll*100<chance;
      if(recipe.skill==='carpentry'){
        const context=workshopContext('crafting',bench), costs=WorkshopKits.costs(recipe);
        if(!WorkshopKits.benchTool(context,'crafting')||!WorkshopKits.consume(context,r,ok?costs.success:costs.failure))
          return 'The materials or tools are no longer available.';
        if(ok)SkillCrafting.reward(S,recipe.id);
      }else if(!SkillCrafting.finish(S,recipe.id,r,ok))return 'The materials are no longer available.';
      commitWorkSql(workDecision);
      if(receipt&&!ProfessionLearning.resolveRpg(activeLearningWorld(),{scope:receipt.scope,identity:receipt.identity,result:ok?'success':'failure'}))
        return 'The work result could not be recorded.';
      if(quality)gained=gain(csk,diff,quality);
      if(ok){
        xp=experience(S,{source:'profession',activity:'craft',tier:r,opportunity:question,skill:csk,notify:false});
        curriculumPractical(S,'craft',csk,recipe.id);
        professionOutcome(S,recipe.id,workDecision.receipt);
      }
      return true;
    });
    if(saved!==true)return toast(saved);
    if(receipt)acceptSharedSubmission(question,receipt);
    if(grade?.err){question.syntaxError=true;$('#q-out').innerHTML=sharedSqlResult(grade,null);return showOut();}
    if(workDecision.consumesArm)clearWorkSql();
    if(xp>0)showExperience(before,progressionView(),xp,'profession');
    const note=ok?recipe.name+' crafted. '+recipe.note:'The work is spoiled. Half the materials are lost.';
    question.result='<h2>'+(ok?'Craft succeeded':'Craft failed')+'</h2><p>'+esc(note)+'</p>'+
      (grade?practiceGradeCaption(grade):'')+workBoostFeedback(base,chance)+gainsHTML(gained?[gained]:[]);
    question.step='result';drawQ();
  }
  function finishSkillWork(res) {
    if(!Q||Q.owner!==S)return;const q=queryQuality(res),sid=Q.csk,practiced=rv(sid),g=q&&(Q.work!=='recover'||S.mana<Progression.maxMana(S)||S.stamina<maxStamina())?gain(sid,Q.diff,q):null,gl=g?[g]:[],o=Q.options;let ok=false,note='';
    if(Q.work==='hide') {
      Combat.utilityCommitted(2);const pos=Scene.pos(),heavy=heavyArmor();
      ok=Sneaking.conceal(CONCEAL,{hiding:practiced,bonus:bonus('quieting'),stealth:rv('stealth'),diff:Q.diff,quality:q,heavy,x:pos[0],y:pos[1],random:rnd});
      note=ok?`You are concealed. Walk up to ${CONCEAL.steps} steps. Running or an offensive action reveals you. Observers can still detect you nearby.`:'You cannot find enough cover. Move away from watching enemies and try again.';
    } else if(Q.work==='recover') {ok=q>0;if(ok){const mana=S.mana,stamina=S.stamina;Progression.recover(S,safeRecovery());if(S.mana>mana||S.stamina>stamina)curriculumPractical(S,'meditate');note=`Recovered ${Math.round((S.mana-mana)*10)/10} mana and ${Math.round((S.stamina-stamina)*10)/10} stamina.`;}else note='The query gives no useful result.';
    } else if(Q.work==='craft') {
      const recipe=SkillCrafting.find(o.recipe);if(!recipe||!SkillCrafting.can(S,o.recipe,Q.r)){note='The materials are no longer available.';}
      else {ok=q>0&&rnd()*100<odds(practiced,Q.diff,res.grade,res.share).p;SkillCrafting.finish(S,o.recipe,Q.r,ok);if(ok)experience(S,{source:'profession',activity:'craft',tier:Q.r,opportunity:Q,skill:sid});if(ok){curriculumPractical(S,'craft',sid,o.recipe);professionOutcome(S,o.recipe,Q.historyPresentation);}note=ok?recipe.name+' crafted. '+recipe.note:'The work is spoiled. Half the materials are lost.';}
    } else if(LOCK&&LOCK.owner===S&&LOCK.key===o.key) {
      const forced=Q.work==='force';ok=q>0&&rnd()*100<SkillCrafting.lockChance(practiced,Q.diff,q,!forced);
      if(ok){experience(S,{source:'profession',activity:'recovery',tier:Q.r,opportunity:Q});curriculumPractical(S,'recovery');professionOutcome(S,'recovery',LOCK.key,LOCK.key);(S.openLocks||(S.openLocks={}))[LOCK.key]=dayKey();const cb=LOCK.open;Q.then=()=>{if(S===QOWNER)cb();};const QOWNER=S;note=forced?'The lock gives way. The contents are safe.':'The lock opens and its trap is disarmed.';}
      else {const n=forced?3:Math.max(1,Math.round(Q.r*2*(1-rv('lockpicking')/150)));S.hp=Math.max(1,S.hp-n);note=`The lock holds and you lose ${n} health. You can try the lock again when you’re ready.`;}
    }
    if(Q.work==='recover')commitWorkSql(Q.workDecision);
    settleAttempt(Q,ok?'success':'failure');
    save();renderHud();Q.result=`<p class="eyebrow">${esc(Q.title)}</p><h2>${ok?'Success':'Try again'}</h2><p>${esc(note)}</p>${gainsHTML(gl)}${res===automaticWork||res.ok?'':answerHTML(Q.task)}`;Q.step='result';drawQ();
  }
  function lockOffer(e,open) {
    const key=e.cid?'surface:'+e.cid:'dungeon:'+(DG?DG.r+':'+DG.f+':':'')+e.id;
    if(S.openLocks&&S.openLocks[key]===dayKey())return false;
    LOCK={key,owner:S,e,open};const diff=SkillCrafting.lockDifficulty(e.r,DG?DG.f:0);
    sheet(`<p class="eyebrow">Optional treasure</p><h2>A locked container</h2><p>The lid has a small trap. Pick and disarm it, or use Tactics to force the lock. Both methods use a query; a failed attempt costs a little health. Story keys and vault seals are separate.</p><div class="row wrap"><button class="btn" data-a="lockwork" data-kind="lock">Pick and disarm · ${SkillCrafting.lockChance(rv('lockpicking'),diff,1,true)}%</button><button class="btn quiet" data-a="lockwork" data-kind="force">Force · ${SkillCrafting.lockChance(rv('tactics'),diff,1)}%</button><button class="btn quiet" data-a="closesheet">Leave</button></div>`);return true;
  }
  function professionHTML() {
    const t=here(), rows=SkillCrafting.recipes.map(r=>{
      const ready=SkillCrafting.can(S,r.id,t)&&workshopReady(CE), diff=Math.min(95,r.diff+(t-1)*5);
      const eligible=ready&&odds(rv(r.skill),diff,'correct').p<95;
      return '<li class="good">'+ico(r.ic)+'<div><b>'+esc(r.name)+'</b><small>'+esc(r.note)+' '+r.mats+' '+esc(MATS[t])+'.</small></div>'+
        '<button class="btn sm'+workSqlClass(t,eligible)+'" data-a="profession" data-id="'+r.id+'"'+workSqlButton(t,eligible,'Craft '+r.name)+
        (ready?'':' disabled')+'>Craft</button></li>';
    });
    return '<h3>Carpentry and Inscription</h3>'+workSqlToggle(workSqlRate(t,SkillCrafting.recipes.some(r=>
      SkillCrafting.can(S,r.id,t)&&odds(rv(r.skill),Math.min(95,r.diff+(t-1)*5),'correct').p<95))>0)+
      '<ul class="goods">'+rows.join('')+'</ul>';
  }
  function furnitureHTML(h) {return `<section class="sec"><h2>Crafted furnishings</h2><div class="row wrap">${['chest','bed','shelf'].filter(id=>S.furniture&&S.furniture[id]>0).map(id=>`<button class="btn sm" data-a="installfurniture" data-id="${id}" data-h="${h.id}">Install ${SkillCrafting.find(id).name} ×${S.furniture[id]}</button>`).join('')||'<span class="cap2">Craft furniture at a workbench.</span>'}${h.shelf?`<button class="btn sm quiet" data-a="studyshelf" data-h="${h.id}">Study · +2.5% XP for 10 minutes</button>`:''}</div></section>`;}

  /* ---------- on the map: fights, thefts and duels. A panel along the bottom, one question at a time. ---------- */
  let F = null, CE = null, DG = null, combatAutoResult = null, combatSequenceCue = null;
  const guidedCombat=e=>S.tut<2||gOn()||!!e?.tutorial||S.firstDay?.stage==='hunt'&&FirstDay.gull(e);
  function livePaused(theftTarget=null){
    const conversation=!!SB||!$('#say').hidden;
    const speakingToTarget=theftTarget&&SB?.speaker===theftTarget;
    return startupPending||!ready||!S?.path||document.hidden||!!Q||!!DU||!!ODX||(conversation&&!speakingToTarget)||
      tab!=='world'||!$('#title').hidden||!$('#sheet').hidden||!$('#enc').hidden||!$('#coach').hidden||
      !!F&&(!F.live||F.st==='prompt'||!!F.busy||!!F.over);
  }
  function theftOpening(e){
    if(CONCEAL.hidden)return true;
    if(e.kind==='adventurer')return !!e.quarry||(SB?.speaker===e?e.unseen:Scene.behind(e));
    return !!e.unseen&&!e.alert;
  }
  const encounterCircle=e=>Dungeons.combatProfile(e).sql;
  function combatLife(e) {
    if(!e)return null;
    const key=e.lifeKey || (e.inst?.dungeon ? 'd:'+e.id : e.kind==='boss' ? 'examiner:'+e.r : '');
    if (!key) return e.practiceLife ||= {};
    const lives=S.combatLives ||= {};
    const generation=e.inst?.dungeon ? DP.current()?.kills[e.id]||0
      : e.kind==='boss' ? S.examinerWins?.[e.r]||0 : e.lifeGeneration||0;
    if(lives[key]?.generation!==generation)lives[key]={generation};
    return lives[key];
  }
  function creditCombatHit(f,id,quality,before,damage,gains,attribute=true) {
    if(!(damage>0&&before>0)||!f?.ent||f.ent.rankedOpponent)return;
    const life=combatLife(f.ent), opponent=f.opponent||Dungeons.combatProfile(f.ent);
    const work=Progression.usefulDamage(life,f.foe.max,before,damage);
    if(!id||!work||!quality)return;
    const trained=id==='magery'?['magery','eval']:[id,'tactics','anatomy'];
    const starting=life.starting ||= {};
    const opts={random:rnd,learn:learnPct(),study:gainBoost(),rest:(S.rest||0)>now(),life};
    for (const skill of trained){
      const primary=skill===id;
      starting[skill] ??= rv(skill);
      const gain=Progression.combatGain(S,skill,opponent,work,quality*(primary?1:.35),{...opts,attributes:primary&&attribute,startingSkill:starting[skill]});
      if(gain&&!gains.some(old=>old.id===skill&&old.capped&&gain.capped))gains.push(gain);
    }
  }
  function practiceDefense(e,skill,quality,gains) {
    if(!e||e.rankedOpponent||!skill||!(quality>0))return;
    const profile=Dungeons.combatProfile(e);
    const gain=Progression.gain(S,skill,profile.diff,.35*.6*quality,{random:rnd,learn:learnPct(),study:gainBoost(),rest:(S.rest||0)>now(),attributes:false,ceiling:profile.ceiling??Progression.combatCeilings[profile.circle]});
    if(gain)gains.push(gain);
  }
  function surfaceLife(key) {
    const lives=S.combatLives ||= {};
    const shared=A?.worlds[A.world].farm?.drops[key];
    if(shared?.respawnAt>now())return {generation:shared.generation,delay:(shared.respawnAt-now())/1000};
    const life=lives[key];
    if(shared&&(!life||life.generation<=shared.generation))lives[key]={generation:shared.generation+1};
    if(life?.respawnAt>now()&&!shared)return {generation:life.generation,delay:(life.respawnAt-now())/1000};
    if(life?.respawnAt&&!shared)lives[key]={generation:life.generation+1};
    return {generation:lives[key]?.generation||0,delay:0,pocketsEmpty:!!lives[key]?.pocketsEmpty};
  }
  function storeSurfaceBody(e,seconds) {
    const life=combatLife(e);
    life.respawnAt=now()+seconds*1000;
    if(life.farmSeedResolved&&e.lifeKey)farmState().drops[e.lifeKey]={generation:e.lifeGeneration,respawnAt:life.respawnAt};
    const bodies=S.surfaceBodies ||= {};
    e.bodyKey=e.lifeKey+':'+e.lifeGeneration;
    bodies[e.bodyKey]={x:e.x,y:e.y,r:e.r,name:e.name,inst:e.inst,loot:e.loot,until:now()+300000};
  }
  function monsterSpoils(f,luckValue) {
    const {ent,inst,opponent}=f, t=f.r, st=f.act==='steal', dungeon=f.kind==='dungeon', special=!!opponent?.special;
    const carrier=CreatureLoot.carries(ent);
    const o=CreatureLoot.filter({gold:0,mats:{[t]:special?3:1},items:[],scrolls:[]},ent,rnd);
    if(st){
      o.gold=(12*t+8)*(inst.elite?2:1)*(.8+.4*rnd())*(f.prize==='prize'?.5:1);
      o.mats[t]*=2;
      if(inst.elite){
        o.sigils=1;
        if(rnd()<.015)o.bless=1;
        if(rnd()<.06)o.gscr=1;
      }
      if(f.prize==='prize')o.items.push(f.prizeItem||makeItem(rollRarity(luckValue,inst.elite?1:0),t));
      return o;
    }
    if(opponent?.hostile){
      const roll=CreatureLoot.hostileRoll(t,dungeon,special,rnd);
      o.gold=roll.gold;
      if(roll.slot)o.items.push(makeItem(rollRarity(luckValue,special?1:0,true),t,roll.slot,undefined,{ordinaryHunt:true}));
    }
    if(special&&opponent?.hostile){
      o.sigils=1;
      if(rnd()<.015)o.bless=1;
      if(rnd()<.06)o.gscr=1;
    }
    if(inst?.lead){
      const claims=S.lairday ||= {};
      const day=dayKey(), tier=Math.max(1,inst.c||t);
      if(claims[inst.lair]!==day){
        claims[inst.lair]=day;
        o.gold+=40*tier;
        o.items.push(makeItem(rollRarity(luckValue,2),tier));
        if(rnd()<.2)o.gscr=1;

        if(rnd()<(inst.lk==='l14'?.5:.12+tier*.02))o.runes=1;
      }
    }
    if(carrier){
      if(f.live&&t>=5&&rnd()<.003)o.scrolls.push('tech:'+pick(Techniques.catalog.filter(d=>d.rare)).id);
      const dye = maybeDye(f.keeper ? .3 : dungeon ? .04 : .015 + luckValue/4000);
      if (dye) o.dyes = {[dye]:1};
    }
    if(dungeon&&opponent?.hostile)for(const find of CreatureLoot.huntFinds(ent,rnd)){
      const lore='Found in '+Dungeons.get(find.region).name+'.';
      if(find.enchantment){
        const item=makeItem(find.rarity,find.tier,find.slot,find.discipline);
        o.items.push({...EquipmentRules.namedFind(item,find),lore});
      }else{
        o.items.push({id:'i'+rid(),slot:'relic',name:find.name,rarity:find.rarity,tier:find.tier,
          stats:{},ic:'gem',huntFind:find.id,trophy:true,lore});
      }
    }
    return o;
  }
  function liveEncounter(e){
    if(e.rankedOpponent)return rankedDojoEncounter(e);
    const inst=e.inst||{};
    if(inst.dungeon||['guard','keeper'].includes(e.kind))return Dungeons.encounter(e,mkFoe);
    const opponent=Dungeons.combatProfile(e),r=Math.max(1,opponent.circle),boss=e.kind==='boss'?BOSSES[r-1]:null;
    const {animal,diff,mult,role,fixedHealth}=opponent;
    const foe=fixedHealth?{hp:fixedHealth,max:fixedHealth,diff,swings:1}:mkFoe(r,diff,mult,!!boss);
    return {kind:boss?'boss':'monster',act:'fight',r,diff,ent:e,inst,opponent,sig:inst.tpl,title:e.name||inst.nm||'Creature',boss,
      animal,keeper:0,drole:role,noHint:opponent.special,foe,tutorialSafe:!!e.tutorial};
  }
  function retireLiveFight(){
    if(!F?.live)return;const old=F;F=null;if(old.ent)Scene.FX.free(old.ent);
    $('#fight').hidden=true;$('#fight').innerHTML='';$('#nav').hidden=false;$('#app').classList.remove('infight');
    renderTrackedHud();
    Scene.FX.lock(false);Scene.FX.bars([]);Scene.FX.inset(0);
  }
  function hasResolvedCombat(){return !!F?.live&&F.st==='after'&&!F.busy&&!F.over;}
  function retireCombatResult(){if(hasResolvedCombat())Combat.cancel();}
  const Combat=CombatController.create({state:()=>S,weapon:()=>itemById(S.eq.weapon),entities:()=>sceneUp?Scene.ents():[],facts:e=>sceneUp?Scene.combatFacts(e):null,
    fight:()=>F,paused:livePaused,pausedForLoadout:()=>!!Q||!!DU||!!SB,retire:retireLiveFight,resume:()=>{closeSay();closeSheet();if(sceneUp)Scene.resume();},
    message:toast,save,changed:()=>{if(typeof renderCombatUI==='function')renderCombatUI();},circle:()=>here(),difficulty:diffOf,maxHp,maxMana:()=>Progression.maxMana(S),maxStamina,
    mastery:{
      summary:circle=>typeof SqlMastery==='undefined'?null:SqlMastery.summary(A.worlds[A.world],circle),
      policy:(...args)=>SqlMastery.policy(...args),actionRoll:receipt=>SqlMastery.actionRoll(receipt),
      available:()=>typeof SqlMastery!=='undefined'
    },
    scope:()=>A.world+':'+S.uid,
    life:e=>e?[e.lifeKey||e.id,combatLife(e)?.generation||0].join(':'):'self',
    guided:guidedCombat,
    guidedGull:e=>S.firstDay?.stage==='hunt'&&FirstDay.gull(e),
    sequenceCue:()=>{
      if(S.combatSequenceCue)return;
      S.combatSequenceCue=true;
      combatSequenceCue={owner:S,until:performance.now()+3600};
      save();
    },
    manaCost:n=>EquipmentRules.castCost(n,bonus('focus')),encounter:liveEncounter,challenge:e=>{CE=e;bossCard(e);},
    backstab:e=>{const why=backstabReason(e);return why?(backstabNotes[why]||'Approach from behind.'):'';},draft:()=>$('#fight #sql')?.value||'',
    targetReason:e=>e.kind==='boss'?bossAccess(e):e.kind==='keeper'&&gOn()?(S.firstDay?'Finish your first day with Tamsin before challenging this keeper.':'Finish the starter cellar before challenging this keeper.'):gid()==='odalys'&&S.met['1.0']&&!S.seen['intro.practice']?'Practice with Odalys’s training dummy first.':'',
    lungeClear:e=>Scene.combatLunge(e),approach:(e,range,validate,commit)=>Scene.beginCombatApproach(e,range,validate,commit),
    hidden:()=>CONCEAL.hidden,hideUnlocked:()=>S.tut>=1,hideReason:()=>S.tut<1?'Complete the first SQL lesson.':CONCEAL.hidden?'':mounted()?'Dismount before hiding.':Scene.observed()?'Break their line of sight or gain distance before hiding.':'',
    hide:()=>{ACT.conceal();return !!Q||CONCEAL.hidden===false;},
    actionReason:(d,e)=>{
      if(d.target==='enemy'&&S.firstDay?.stage==='hunt'&&!S.firstDay.directions&&FirstDay.gull(e))
        return 'Talk to Tamsin before attacking.';
      if(!rankedBout)return '';
      if(d.target==='enemy'&&e!==rankedBout.master)return 'Finish the ranked bout first.';
      if(d.effect==='hide'||d.id==='steal')return 'Unavailable during a ranked bout.';
      return '';
    },
    theftFacts:e=>Scene.theftFacts(e),
    theftUnlocked:()=>!!bestPage('shadow'),
    offersTheft:e=>{
      const candidate=!rankedBout&&(NpcAppearance.isHuman(e)||['mon','guard','keeper','boss'].includes(e.kind));
      return candidate&&sceneUp&&(Scene.theftFacts(e)?.distance??Infinity)<=LiveCombat.RULES.trackRange;
    },
    covert:e=>{
      if(!e)return 'Select a theft target.';
      if(!['mon','rival','adventurer'].includes(e.kind))return 'No purse to lift.';
      if(e.kind==='mon'&&(!CreatureLoot.carries(e)||e.inst?.dungeon))return 'No purse to lift.';
      if(e.pocketsEmpty)return 'Pockets are empty.';
      if(!bestPage('shadow'))return 'Learn a page from the Book of Shadows.';
      if(e.kind==='mon'&&e.combat?.phase==='chase')return 'The creature is alert.';
      if(e.kind==='rival'&&rival(e.r).away>0)return 'This rival is unavailable.';
      if(e.kind==='adventurer'){
        if(e.adventurer.theft)return 'You already tried stealing from this adventurer.';
        if(!e.adventurer.purse&&!e.adventurer.bag.length)return 'They have nothing to lift.';
      }
      return theftOpening(e)?'':'Hide or approach from behind.';
    },
    steal:e=>{
      if(e.kind==='adventurer')START.adventurer({},e);
      else if(e.kind==='rival')START.rival({m:'steal'},e);
      else {if(openF({...liveEncounter(e),legacy:true})===false)return false;pickSteal();if(F?.act==='steal')setTimeout(()=>coach('stealth'),0);}
      return F?.act==='steal'&&F.ent===e;
    },
    open:cfg=>openF(cfg),
    stale:()=>staleDevice(),
    task:(circle,e,cfg,presented)=>{
      if(cfg.guidedGull){
        const task=Learning.next(A.learning||Learning.fresh(),{circle,beginnerCreature:true,seed:rid(),presented});
        return task&&{...task,learningPrepared:true};
      }
      if(e?.tutorial && (gid()==='chest' || DG?.tutorial))return prepareLearning(Learning.next(learningState(),{circle:0,beginnerCreature:true,seed:rid(),presented}));
      if(e?.rankedOpponent)return circle>8?AdvancedSQL.next(circle,rid(),presented):Learning.next(learningState(),{circle,seed:rid(),presented});
      if(cfg.decision?.kind==='ordinary'&&!e?.deepBoss&&SqlMastery.validCircle(circle)){
        const progress=SqlMastery.summary(activeLearningWorld(),circle);
        const priorityConcepts=progress.requiredPercent===20&&!progress.conceptGate?progress.missing:[];
        let seed=rid();
        if(circle===0){
          const allMissing=progress.beginner.all<2, namedMissing=progress.beginner.named<2;
          if(allMissing!==namedMissing)seed=seed-seed%4+(allMissing?0:1);
        }
        return prepareLearning(Learning.next(learningState(),{circle,seed,presented,
          beginnerCreature:circle===0,exactCircle:true,priorityConcepts}));
      }
      if(circle===0)return prepareLearning(Learning.next(learningState(),{circle,beginnerCreature:true,seed:rid(),presented}));
      if(circle>8)return prepareLearning(AdvancedSQL.next(circle,rid(),presented));
      if((S.tut<2||gOn())&&circle===1)return tutTask(presented);
      if(cfg.boss&&!cfg.boosting&&circle===cfg.r)return prepareLearning(cfg.boss.phases[(e?.combat?.queries||0)%cfg.boss.phases.length](RNG(rid())));
    const tpl=BOUNTIES.some(b=>b.id===cfg.sig&&b.r===circle)?cfg.sig:pick(BOUNTIES.filter(b=>b.r===circle)).id;
      return prepareLearning(Learning.next(learningState(),{circle,seed:rid(),presented})||makeTask({tpl,seed:rid()}));
    },
    practice:(id,diff,q,list,support=false)=>{if(!rankedBout){const g=gain(id,diff,q,support);if(g)list.push(g);}},
    credit:creditCombatHit,
    defensivePractice:(e,skill,quality)=>{const gains=[];practiceDefense(e,skill,quality,gains);if(gains.length)save();},
    engage:e=>Scene.combatEngage(e),reveal:()=>{Sneaking.reveal(CONCEAL);AMBUSH=null;},push:(e,n)=>Scene.combatPush(e,n),
    recover:()=>Progression.recover(S,safeRecovery()),bandage:()=>Progression.bandage(S),heal,
    recovered:()=>curriculumPractical(S,'meditate'),
    healed:(effect,amount)=>{if(effect==='bandage'&&amount>0)curriculumPractical(S,'bandage');},
    attack:(d,e,q,f)=>{
      if(d.effect==='lunge')Scene.combatLunge(e,true);
      const skill=rv(d.discipline),spell=d.discipline==='magery',es=e.combat,W=WEAP[d.discipline];
      const trial=f.opponent?.trial, opposed=trial?SliceTrials.attack(skill,trial,d.discipline):null;
      if(SliceTrials.guardHolds(skill,trial))return {damage:0,hits:[],accuracy:0,guardLimited:true,guardHeld:true};
      const profile=f.opponent;
      const matched=profile?.hostile&&!profile.tutorial&&skill<100
        ? Progression.practiceMatch(skill,profile.trainingDifficulty).hit*100 : null;
      const opponentCombat=profile?.combat;
      if (!opposed && !opponentCombat && matched===0) return {damage:0,hits:[],accuracy:0};
      const accuracyModifier=-(f.hint===1?15:0)+(d.effect==='precision'?20:0);
      const acc=opponentCombat?BattleRules.rankAccuracy(skill,opponentCombat.rank,profile.dangerCircle,accuracyModifier):
        Math.min(95,(opposed?.accuracy??matched??odds(skill,f.diff,'correct').p)+accuracyModifier);
      const intent=BattleRules.intent({role:f.drole,boss:!!f.boss,magic:es.profile.magic,circle:f.r},es.round),armor=spell?1:(f.drole==='armored'?.8:1)*intent.physicalArmor;
      const piercing=['pierce','expose'].includes(d.effect)||es.exposed>0;
      const defense=opponentCombat
        ? (1-BattleRules.rankMitigation(piercing?0:opponentCombat.armor,opponentCombat.ward,spell))*(piercing||spell?1:intent.physicalArmor)
        : piercing?1:spell?(es.profile.magic?.85:1):armor;
      const depthPower=!opponentCombat&&SliceTrials.deepNovice(e,f.opponent,skill,bonus('def'))?.32:1;
      const masteryPower=1+(d.id?.startsWith('basic.')?(f.damageBonusPct||0):0)/100;
      const strike=EquipmentRules.attack({weapon:itemById(S.eq.weapon),skillId:d.discipline,skill,damageBonus:bonus('xp'),accuracy:acc,range:W.dmg,swings:W.swings,
        accuracyLimits:opponentCombat?[0,100]:undefined,pageCircle:1,targetCircle:1,queryPower:q,attributeFactor:spell?Progression.spellFactor(S):Progression.physicalFactor(S),physicalFactor:depthPower*defense*(es.exposed>0?1.2:1)*(d.power||1)*(opposed?.power??1)*(d.effect==='backstab'?1+(Backstab.factor(rv('stealth'))-1)*(f.shown?0:q):1),target:EquipmentRules.creatureProfile(e.name)});
      es.exposed=0;
      let damage=0,bonusDamage=0;
      const hits=[];
      for(let k=0;k<(d.effect==='backstab'?2:W.swings);k++){
        let hit=0;
        if(rnd()*100<strike.accuracy){
          const roll=rint(...W.dmg);
          hit=strike.boostedDamage(roll,masteryPower);
          if(masteryPower>1)bonusDamage+=hit-strike.damage(roll);
        }
        hits.push(hit);damage+=hit;
      }
      const guardLimited=opposed&&SliceTrials.guardLimited(opposed.power,damage,es.max);
      return {damage,hits,accuracy:strike.accuracy,guardLimited,bonusDamage};
    },
    effectDamage:(es,source,amount)=>SliceTrials.guardHolds(rv(source?.skill),es.config.opponent?.trial)?0:amount,
    present:(e,d,n,guardHeld,boost)=>{Scene.FX.swing('me',e,d.discipline==='magery'?'spell':d.discipline==='archery'?'archery':d.discipline==='fencing'?'fencing':'swords',d.discipline==='magery'?Effects.spell(({'magery.frost-dart':2,'magery.sunlance':3,'magery.fireball':5,'magery.force-wave':4,'magery.crystal-shard':6,'magery.rewrite':8,'magery.unwrite':8})[d.id]||1,!!d.rare):null);Scene.FX.hit(e,guardHeld?'guarded':n>0?'−'+n:'miss',n>0?(boost?'#ffc24d':'#ffe9a0'):'#cfd6d8');},
    settled:e=>{if(e?.combat&&e.inst?.dungeon){e.battleRound=e.combat.round;/* Stable entity retains wounds until its ordinary death/reset. */}},
    enemyDamage:(e,es,accuracy,defended,intent,practiceQuality=0,release)=>{
      const spell=release?.attack.magic??es.profile.magic,shield=!!itemById(S.eq.shield);
      const opponent=es.config.opponent, trial=opponent?.trial;
      const skill=rv(es.trialDiscipline||itemById(S.eq.weapon)?.w||bestWeapon());
      const distant=trial&&(Scene.combatFacts?.(e)?.distance??0)>LiveCombat.RULES.meleeRange;
      if(!release)Scene.FX.swing(e,'me',spell?'spell':es.profile.ranged||distant?'archery':'hit');
      if(trial)accuracy=SliceTrials.enemyAccuracy(skill,trial,intent.accuracy);
      if(rnd()*100>=accuracy){Scene.FX.hit('me','miss','#cfd6d8',!!release);return 0;}
      const parried=!spell&&shield&&rnd()<Progression.parryChance(S);
      if(practiceQuality>0&&(parried||defended>0)){
        const gs=[];practiceDefense(e,spell?'resisting':shield?'parrying':null,practiceQuality,gs);
        if(gs.length){save();toast(gs.filter(g=>g.after>g.before).map(g=>rpgName(g.id)+' +'+(g.after-g.before).toFixed(1)).join(' · '));}
      }
      if(parried){Scene.FX.hit('me','blocked','#9be0da',!!release);return 0;}
      const opponentCombat=opponent?.combat;
      const mitigation=opponentCombat?BattleRules.rankMitigation(bonus('def'),bonus('warding'),spell):
        EquipmentRules.mitigation(bonus('def'),bonus('warding'),spell)/100;
      const protection=(1-mitigation)*(spell?Progression.resistFactor(S):1)*(1-defended);
      const roll=opponentCombat?rint(opponentCombat.low,opponentCombat.high):
        (es.config.tutorialSafe||es.config.animal?rint(3,6):rint(6,10)+(es.config.boss?2:0))+2*(opponent?.dangerCircle||es.config.r);
      const force=Math.round(roll*intent.damage*protection*(release?.attack.power??1)*(trial?SliceTrials.enemyDamage(skill,trial):1));
      const deepNovice=!opponentCombat&&SliceTrials.deepNovice(e,opponent,skill,bonus('def'));
      const crushing=!opponentCombat&&(deepNovice||(trial?.crushing||opponent?.overwhelmingDamage)&&skill<=50)&&!defended&&bonus('def')<=12;
      const damage=Math.max(crushing?maxHp():1,force);
      DP.interrupt(true);
      S.hp=Math.max(0,S.hp-damage);if(intent.manaDrain)S.mana=Math.max(0,S.mana-intent.manaDrain);
      Scene.FX.hit('me','−'+damage,'#f08070',!!release,!spell&&defended>0);renderHud();return damage;
    },
    defeat:(e,es)=>{if(e.rankedOpponent)return finishRankedBout(false);retireLiveFight();openF({...es.config,live:true,ent:e,st:'after',instant:true,pline:'The enemy landed a lethal attack.',foe:{hp:es.hp,max:es.max,diff:es.config.diff},res:{grade:'wrong'},queryPower:0});loseF({grade:'wrong'},[]);},
    victory:(res,gains,f)=>{
      if(f.origin==='automatic'){
        if(isCreatureVictory(f))return winF(res,gains,f);
        openF({...f,instant:true});
      }
      winF(res,gains);
    },
    automaticResult:(f,note,gains)=>{
      if(f.utility==='recover'||f.damageBonusPct&&f.strikes.some(n=>n>0))
        combatAutoResult={note,verb:f.verb,gold:!!f.damageBonusPct,until:performance.now()+1500};
      if(gains.length)renderHud();
    },
    effectVictory:(e,es,gains)=>{
      if(e.dead||staleDevice())return;
      const encounter={...es.config,live:true,ent:e,st:'after',instant:true,foe:{hp:0,max:es.max,diff:es.config.diff}};
      if(isCreatureVictory(encounter))return winF({grade:'correct'},gains,encounter);
      retireLiveFight();
      openF(encounter);
      winF({grade:'correct'},gains);
    },
    finish:(note,gains)=>{if(!F)return;F.after=`<p>${esc(note)}</p>${gainLine(gains)}<div class="row end"><button class="btn solid" data-a="livecontinue">Continue moving</button></div>`;if(F.ent)Scene.FX.free(F.ent);Scene.FX.lock(false);Scene.FX.bars([]);drawF();renderHud();},
  });
  const combatUiState=()=>Combat.snapshot();
  function runLiveSQL(){
    if(!ready||!F?.live||F.st!=='prompt'||F.busy)return;
    if(staleDevice())return toast('A newer save is open. Reload before continuing.');
    const eligible=Combat.commitEligibility();if(!eligible.ok)return toast(eligible.reason);
    const sql=$('#fight #sql')?.value||'';if(!sql.trim())return toast('Write a query first.');
    const res=Engine.grade(F.task,sql);if(!F.ent?.rankedOpponent)S.stats.q++;F.compareOpen=false;F.comparison=res.ok?null:QueryFeedback.prepare(F.task,sql,res,Engine,!!F.fixed);
    if(!F.ent?.rankedOpponent&&!F.guidedGull)recordAttempt(F,F.task,res,sql,{
      assisted:!!F.hint||!!F.shown||!!F.syntaxError||!!F.readinessHelp,profession:'combat',
      masteryCircle:F.kc,masteryReceipt:F.decision?.receipt,
      masteryExcluded:guidedCombat(F.ent)||!!F.boss||!!F.opponent?.trial||!!F.ent?.deepBoss||F.ent?.kind==='guard'
    });
    if(res.err&&!F.fixed){F.fixed=1;F.syntaxError=true;Combat.rememberQuestion();save();return drawFightRepair();}
    const result=res.err?{ok:false,grade:'wrong',quality:0,share:0,used:[],msg:res.err}:res;
    if(!F.ent?.rankedOpponent){
      if(!F.guidedGull&&typeof SqlMastery==='undefined')recordLearning(F.task,{ok:result.ok,assisted:!!F.hint||!!F.shown||!!F.syntaxError||!!F.readinessHelp,first:true,sql});
      if(result.ok){S.stats.ok++;S.streak++;if(!F.shown&&!F.guidedGull)trainSql(result.used||[],F.kc,sql);}else S.streak=0;
    }
    F.queryPower=F.definition.target==='self'?(F.shown?0:QueryFeedback.power(result,{hint:F.hint})*(F.hint===1?.6:1)):QueryFeedback.power(result,{shown:F.shown,hint:F.hint});
    F.res=result;F.round++;F.st='after';Combat.resolve(F,result);
  }
  const trialMarkCount = () => Object.values(S.boss||{}).filter(Boolean).length;
  const knowsCorin = () => !!S.seen['town.corin'];
  function sponsorshipSource(e) {
    if(!isMain()||SliceTrials.sponsored(S)||e?.r!==1)return null;
    if(e.kind==='boss')return 'varrick';
    if(e.kind==='master'&&S.dj?.[1]?.ranked)return 'hesper';
    return null;
  }
  function sponsorshipOffer(e=CE) {
    const source=sponsorshipSource(e);
    if(!source)return;
    if(source==='varrick')Scene.endChase(e);
    CE=e;
    const copy=TownDialogue.sponsorship[source],first=source==='varrick'&&!S.seen['town.varrick'];
    if(first){S.seen['town.varrick']=1;save();}
    const greeting=first?copy.first:[];
    const offer=source==='hesper'?copy.offer.slice(0,knowsCorin()?3:2):copy.offer.slice(0,1);
    dlg(e,[...greeting,...offer],[{t:'Represent Tallyport',a:'sponsoraccept'},{t:'Decide later',a:'sponsordefer'},
      first&&{t:'What are the Trials?',a:'varrickinfo'}]);
  }
  function acceptSponsorship() {
    const e=CE, source=sponsorshipSource(e);
    if(!source||staleDevice()||!Scene.ents().includes(e)||(Scene.theftFacts(e)?.distance??Infinity)>2.5)return;
    if(!SliceTrials.sponsor(S,source))return;
    save();
    renderHud();
    const copy=TownDialogue.sponsorship[source];
    dlg(e,source==='varrick'?copy.offer[1]:copy.accept,[source==='varrick'&&{t:'See the examination',a:'talk'},bye]);
  }
  function deferSponsorship() {
    const source=sponsorshipSource(CE);
    if(!source||staleDevice())return;
    S.seen['town.sponsor.'+source]=1;
    save();
    const copy=TownDialogue.sponsorship[source];
    dlg(CE,source==='varrick'?copy.offer[2]:copy.defer,[bye]);
  }
  function hesperGreeting() {
    if(!isMain())return null;
    const copy=TownDialogue.sponsorship.hesper,marks=trialMarkCount();
    if(S.won||S.boss[8])return copy.candidate[4];
    if(!SliceTrials.sponsored(S))return S.seen['town.sponsor.hesper']?copy.return:null;
    if(S.trialsSponsor==='varrick'&&!S.seen['town.hesper.varrick']){
      S.seen['town.hesper.varrick']=1;save();return copy['after-varrick'];
    }
    if(!S.trialsSponsor&&!S.seen['town.hesper.earned']){
      S.seen['town.hesper.earned']=1;save();return copy.earned;
    }
    if(!marks)return copy.candidate[0];
    if(marks<7)return copy.candidate[1].replace('{marks} marks',marks+(marks===1?' mark':' marks'));
    return copy.candidate[S.dj?.[8]?.ranked?3:2];
  }
  function bossAccess(e){
    if(!isMain())return 'Only the main character is entered in the Trials.';
    if(e.r!==8)return SliceTrials.sponsored(S)?null:'Only Tallyport’s candidate can take the Trials. Ask Hesper Coyle or Varrick Stone in Tallyport.';
    const reason=SliceTrials.councilRequirement(S);
    if(reason==='marks')return 'The Council requires the other seven marks.';
    return reason==='dojo'?'The Council requires a ranked win at the Aldermoot dojo.':null;
  }
  function backstabReason(e, captured = false) {
    if(!e||!['mon','boss','guard','keeper'].includes(e.kind)||e.dead)return 'target';
    if(e.kind==='boss'&&bossAccess(e))return 'trial';
    const at=Scene.pos(),distance=Math.hypot(e.fx-at[0],e.fy-at[1]);
    const approached=CONCEAL.steps<CONCEAL.max&&Math.hypot(at[0]-CONCEAL.sx,at[1]-CONCEAL.sy)>=.9&&Math.hypot(e.x-CONCEAL.sx,e.y-CONCEAL.sy)>distance+.5;
    const weapon=itemById(S.eq.weapon);
    return Backstab.readiness({weapon:weapon&&weapon.w,shadow:!!bestPage('shadow'),arms:!!Techniques.basic('fencing'),stealth:rv('stealth'),stamina:S.stamina,hidden:CONCEAL.hidden,approached:captured||approached,rear:captured||Scene.behind(e),distance,visible:Scene.sight(e)});
  }
  const backstabNotes={weapon:'Equip a Fencing weapon.',books:'Learn a Shadows page.',stealth:'Train Stealth to 10.',stamina:'Backstab needs 8 stamina.',hidden:'Hide before approaching.',approach:'Walk closer while concealed.',rear:'Approach from behind.',distance:'Move beside the target.',sight:'The target is behind an obstacle.',target:'This target cannot be backstabbed.',trial:'Earn the required marks with your main character.'};
  function pickBackstab() {
    if(!F||F.busy||F.over||F.act!=='fight')return;
    const same=F.ambush&&F.ambush.owner===S&&F.ambush.at.every((v,i)=>v===Scene.pos()[i]);
    const reason=backstabReason(F.ent,!!same);if(!same||reason)return toast(backstabNotes[reason||'approach']);
    const page=bestPage('arms');pickPage(page.id);F.backstab=true;F.verb='Backstab';drawF();
  }
  function dungeonReturnDestination(r) {
    const start=Scene.dungeonReturn(r,null);
    if(!start)return null;
    const towns=Scene.cartographyCatalogue().filter(e=>e.kind==='town'&&e.at)
      .map(e=>({town:e,lower:Math.hypot(e.at[0]-start[0],e.at[1]-start[1])}))
      .sort((a,b)=>a.lower-b.lower||a.town.id.localeCompare(b.town.id));
    let best=null;
    for(const {town,lower} of towns){
      if(best&&lower>best.distance)break;
      const pos=Scene.safePosition(town.at,town.r);
      if(!pos||pos.some((value,i)=>value!==town.at[i]))continue;
      const route=Scene.cartographyRoute(town.id,start,undefined,{landOnly:true});
      if(!route||route.boarding||!route.path.length)continue;
      if(!best||route.distance<best.distance)
        best={id:town.id,name:town.name,r:town.r,pos,distance:route.distance};
    }
    return best;
  }
  const DP = DungeonPlay.create({state:()=>S,run:()=>DG,setRun:v=>DG=v,day:dayKey,now,scene:Scene,close:closeSheet,hud:renderHud,surface:()=>{S.pos=Scene.pos();surfaceBodies();},save,guideId:()=>gid(),
    fieldPage:awardFieldPage,
    guideStart:()=>{S.gd++;save();gEnter();},guideChest:()=>{if(gid()==='chest')setTimeout(()=>gDone('chest'),50);else if(S.firstDay?.stage==='done')S.seen['intro.optionalCellar']=1;},
    record:e=>{
      const station = e.docket ? Dungeons.docket : Dungeons.recordFor(e.record);
      openQ({kind:'dungeon-form',r:e.record||1,title:station.title,task:station.task,station,noHint:true});
    },
    returnDestination:dungeonReturnDestination,
    travelBlocked:()=>!!(Q||F||DU||ODX||rankedBout||S.hp<=0||S.horse?.mounted||Combat.active()||activePursuit()),
    stealOdds:difficulty=>odds(rv('stealing'),difficulty,'correct').p,
    cacheAlert:e=>{
      if(rnd()>=.33)return;
      const guard=Scene.ents().find(m=>m.kind==='mon'&&!m.dead&&!m.dying&&m.agg&&
        Math.hypot(e.x-m.x,e.y-m.y)<=7&&Scene.combatFacts(m)?.visible);
      if(guard)Scene.combatEngage(guard);
    },
    difficulty:diffOf,foe:mkFoe,fight:openF,toast,dialog:dlg,sheet,main:isMain,haveTable:r=>haveT(r),takeTable,grant,item:makeItem,rarity:rollRarity,luck,random:rnd,int:rint,unique:uniq,spoils:spoilsHTML,escape:esc,dye:maybeDye,dyeName:id=>spec(id)?.n,dyeIcon:id=>ico('dye-'+id),pickupDye,unlock:(e,cb)=>lockOffer(e,cb)});
  function barsF() { if (!F) return; const b = F.foe ? [{ e: 'me', pct: S.hp / maxHp() }] : []; if (F.foe && F.ent) b.push({ e: F.ent, pct: F.foe.hp / F.foe.max, name: F.title }); Scene.FX.bars(b); }
  let uiLayoutFrame=0;
  function fitPanel() { if(!uiLayoutFrame)uiLayoutFrame=requestAnimationFrame(()=>{uiLayoutFrame=0;fitGameLayout();}); }
  function fitGameLayout() {
    renderCombatUI(true);
    const app=$('#app'),ar=app.getBoundingClientRect(),hud=$('#hud'),nav=$('#nav');
    // iPhone reports symmetric side insets even when the cutout is on the left.
    app.classList.toggle('ios-standalone',navigator.standalone===true);
    app.classList.toggle('cutout-left',window.orientation===90&&ar.width>ar.height);
    app.style.setProperty('--hud-bottom',Math.ceil(hud.getBoundingClientRect().bottom-ar.top)+'px');
    app.style.setProperty('--nav-height',(nav.hidden?0:nav.offsetHeight)+'px');
    app.style.setProperty('--combat-bar-height',($('#combat-bar').hidden?0:$('#combat-bar').offsetHeight)+'px');
    app.style.setProperty('--combat-result-height',($('#combat-result').hidden?0:$('#combat-result').offsetHeight)+'px');
    const rail=$('#combat-bar'), menus=nav.querySelector('.nav-destinations');
    if(menus && !rail.hidden && !$('#stage').hidden && ar.width>=560 && ar.width>ar.height){
      const room=ar.bottom-rail.getBoundingClientRect().bottom;
      const bottom=parseFloat(getComputedStyle(menus).bottom)||0;
      const row=Math.max(44,menus.querySelector('button')?.offsetHeight||0);
      const sqlReserve=rail.querySelector('.combat-sql-tools:not([hidden]) .combat-sql-control:not([hidden])')?46:0;
      app.classList.toggle('short-rail',room<2*row+bottom+14);
      app.classList.toggle('tight-rail',room<row+bottom+12);
      app.classList.toggle('sql-beside-rail',sqlReserve>0&&room<2*row+bottom+14+sqlReserve);
    }
    if(!sceneUp)return;
    presentGuideConversation();
    const stage=$('#stage'), sr=stage.getBoundingClientRect();
    app.style.setProperty('--stage-top',Math.ceil(sr.top-ar.top)+'px');
    const panel=$('#fight:not([hidden],.battle-workspace), #onboard:not([hidden],.boat-hint)');
    let right=0,bottom=0;
    if(panel){
      const pr=panel.getBoundingClientRect();
      if(pr.width<sr.width*.88&&pr.left>sr.left+20)right=Math.max(0,sr.right-pr.left);
      else bottom=Math.max(0,sr.bottom-pr.top);
    }
    Scene.FX.viewport({right,bottom},panel?F?.ent:null);
    if(SB)fitConversation();
    showFirstLevelCue();
  }
  window.addEventListener('orientationchange',fitPanel);
  new ResizeObserver(fitPanel).observe($('#tracked-task'));
  window.addEventListener('resize',()=>{kbGrow();vvFit();if(tab==='ledger'&&lsub==='mastery'&&masteryPage.chart)requestAnimationFrame(renderMasteryTrace);});
  function syncStartupInput() {
    $('#app').inert=startupPending;
    fitPanel();
  }
  vvFit();
  syncStartupInput();
  function openF(cfg) {
    const claim=CombatController.claimReason(cfg.ent);
    if(claim){toast(claim);return false;}
    if(cfg.act==='fight'&&!cfg.live&&!cfg.legacy&&cfg.ent&&['mon','boss','guard','keeper'].includes(cfg.ent.kind))return Combat.prepare(cfg);
    if(S.horse?.mounted){S.horse=Mounts.dismount(S.horse);}
    closeSay();closeSheet();
    const ambush=AMBUSH&&AMBUSH.e===cfg.ent&&AMBUSH.owner===S?AMBUSH:backstabReason(cfg.ent)===null?{e:cfg.ent,owner:S,at:Scene.pos()}:null;AMBUSH=null;
    F=Object.assign({st:'choose',round:0,busy:false,hint:0,hints:[],tries:0,chips:'',after:'',ambush},cfg);
    if(F.act==='fight'&&F.foe){F.engaged=!!(cfg.forced||F.ent&&(F.ent.forced||F.ent.engaged||F.ent.chase>0));if(F.engaged&&F.ent)F.ent.engaged=true;const old=!F.live&&Backstab.recall(WOUNDS,F.ent,S,F.kind,F.foe.max,Scene.tacticalTime());if(old){F.foe.hp=old.hp;F.round=old.round;}else if(!F.live&&F.engaged&&Number.isInteger(F.ent.battleRound))F.round=F.ent.battleRound;F.startRound=F.round;}
    Scene.FX.lock(true);if(F.ent&&!cfg.live)Scene.FX.face(F.ent);$('#fight').hidden=false;$('#nav').hidden=true;$('#world-contact').hidden=true;$('#app').classList.add('infight');Scene.resume();barsF();drawF();if(F.act==='fight'&&F.kind!=='monster'&&F.baseHealed==null&&S.tut>=1&&!(F.tutorialSafe&&gid()==='chest'))coach('fight');
  }
  const BODY_MS0 = 10 * 60 * 1000; let BODY_MS = BODY_MS0;
  function dropBody(deferBody=false) {
    Sound.sfx('death');
    if (gOn() && S.gd <= gix('bank')) return;
    // worn gear falls with you unless it is blessed or insured; insurance is paid from the bank, per item, per death
    const keep = new Set(), D = S.lastDeath = { lost: [], ins: [], fee: 0, broke: [] };
    if(S.farmBless?.until>farmState().time&&S.inv.some(it=>it.id===S.farmBless.item))keep.add(S.farmBless.item);
    for (const sl in (S.eq || {})) { const it = itemById(S.eq[sl]); if (!it) continue; if (it.unique || it.bless || keep.has(it.id)) { keep.add(it.id); continue; }
      if (it.ins) { const f = insFee(it); if (S.bank && S.bank.gold >= f) { S.bank.gold -= f; D.fee += f; D.ins.push(it.name); keep.add(it.id); continue; } D.broke.push(it.name); }
      it.was = sl; delete S.eq[sl]; D.lost.push(it.name); }
    delete S.farmBless;
    const loot={items:S.inv.filter(it=>!keep.has(it.id))};
    const indoor=Scene.inInterior()&&Scene.venueState();
    const at=DG&&DG.back?DG.back:indoor?indoor.back:Scene.pos();
    const body={x:at[0],y:at[1],r:DG?DG.r:Scene.region(),loot,until:Date.now()+BODY_MS};
    const context=inventoryContext();
    // The fishing integration supplies an exact shore claim and clears the saved choice.
    if(typeof pendingProfessionCatch==='function')context.pendingCatch=pendingProfessionCatch(context);
    const dropped=ProfessionInventory.dropCarried(context,body);
    if(!dropped.ok)return false;
    S.inv=S.inv.filter(it=>keep.has(it.id));
    if(dropped.entries.length)S.remains=body;
    return true;
  }
  const deathNote = () => { const D = S.lastDeath; if (!D) return; S.lastDeath = null; if (D.ins.length) toast(`Insurance paid: ${D.fee} gold from the bank`); if (D.broke.length) toast(`Not enough in the bank to cover ${D.broke.join(', ')}`); if (D.lost.length) toast(`On your body: ${D.lost.join(', ')}`); };
  const insFee = it => Math.max(5, Math.round(price(it) * .2));
  function placeBody() { const B = S.remains; if (!B) return; const left = B.until - Date.now(); if (!(left > 0)) { S.remains = null; return; } if (Scene.inDungeonMap() || Scene.inInterior() || Scene.find(e => e.mine)) return;
    const at = Scene.safePosition([B.x, B.y], B.r || Geography.region(B.x, B.y) || S.region);
    if (!at) return;
    const moved = at[0] !== B.x || at[1] !== B.y;
    [B.x, B.y] = at;
    const entity=Scene.remains(B.x,B.y,B.loot,left/1000);
    if(entity&&B.profession)entity.bodyId=B.profession.id;
    if (moved) save(); }
  function surfaceBodies() { if(!sceneUp)return;Scene.clearRemains();placeBody(); }
  function prepareDeath(deferBody=false) {
    DP.interrupt();
    invalidateProfessionCommerce();
    professionRoutes.clear();
    if(S.deathPending)return;
    resetTactics();
    if(DG)DP.snapshot();
    const rider=farmRider();if(rider)rider.rider=null;
    Scene.FX.fall();
    if(dropBody()===false)return false;
    const r=S.region,t=Scene.towns()[r],at=[t[0]-13,t[1]+10];
    S.deathPending={r,at};S.pos=at;S.dungeon=null;
    return true;
  }
  function wakeFromDeath() {
    const committed=farmCommit(()=>{
      if(!S.deathPending&&prepareDeath()===false)return false;
      const d=S.deathPending;
      S.hp=maxHp();S.region=d.r;S.pos=d.at;S.deathPending=null;S.dungeon=null;S.interior=null;
      return true;
    },{death:true});
    if(committed!==true){toast(committed||'Your return could not be saved. Try again.');return false;}
    DG=null;
    Scene.load(S.pos,S.region);S.pos=Scene.pos();surfaceBodies();
    return true;
  }
  function discardEncounter() {
    clearRankedBout();
    resetTactics();
    // Account replacement and world changes must retire every old interaction.
    pendingSale=null;$('#toast').replaceChildren();FI=null;PK=null;WH=null;BJ=null;LB=null;STY=null;PL=null;Scene.ghost(null);const placement=$('#placebar');if(placement)placement.remove();
    felt(0);
    const old=F;F=null;Q=null;LOCK=null;if(DU){clearInterval(DU.timer);DU=null;}
    if(old&&old.ent)Scene.FX.free(old.ent);Sneaking.reveal(CONCEAL);
    $('#fight').hidden=true;$('#fight').innerHTML='';$('#enc').hidden=true;$('#enc').innerHTML='';$('#nav').hidden=false;$('#app').classList.remove('infight');Scene.FX.lock(false);Scene.FX.bars([]);Scene.FX.inset(0);
  }
  function closeF() {
    if(F?.kick&&!wakeFromDeath())return;
    if(F?.live&&F.over&&F.kind==='boss'&&F.foe?.hp<=0&&F.ent?.combat){F.ent.combat.hp=F.ent.combat.max;F.ent.combat.phase='idle';F.ent.combat.awareness=0;F.ent.combatAuthorized=false;}
    if(F&&F.act==='fight'&&F.ent){if(F.engaged)F.ent.battleRound=F.round;if(!F.over&&!F.busy&&F.foe.hp>0){if(F.round>F.startRound)Backstab.remember(WOUNDS,F.ent,S,{kind:F.kind,hp:F.foe.hp,max:F.foe.max,round:F.round},Scene.tacticalTime());}else Backstab.forget(WOUNDS,F.ent);if(F.over||F.kick)Scene.endChase(F.ent);}
    unCoach('fight', 'fprompt', 'stealth'); const f = F; if (!f) return; F = null; $('#fight').hidden = true; $('#fight').innerHTML = ''; $('#nav').hidden = false; $('#app').classList.remove('infight'); Scene.FX.lock(false); Scene.FX.bars([]); Scene.FX.inset(0); if (f.ent) { Scene.FX.free(f.ent); f.ent.calm = 12; } closeSheet();
    if (f.kick) { toast(S.remains ? 'You wake at the healer’s. Belongings from upper rooms wait at their stairs, and dungeon belongings at the entrance. Other belongings stay where you fell.' : 'You wake at the healer’s, patched up'); deathNote(); }
    if (f.kind==='adventurer'&&f.over&&f.ent?.adventurer?.pursuit) {
      Sneaking.reveal(CONCEAL);
      toast(f.title+' is coming after you.');
    }
    if (f.caughtStealing) {if(f.ent?.kind==='mon')Scene.combatEngage(f.ent);else Scene.chase(f.ent);}
    Scene.refresh(); render(); if (f.kind === 'boss' && f.r === 8 && S.won && !S.ended) { S.ended = 1; save(); setTimeout(ending, 500); }
  }
  function taskFor(page) {
    if (F.tasks) return F.tasks(F.round); if ((S.tut < 2 || gOn()) && F.kind === 'monster' || F.ent?.tutorial && (gOn() || DG?.tutorial)) return tutTask();
    const c = page.c, tpl = c === F.r && F.sig ? F.sig : pick(BOUNTIES.filter(b => b.r === c)).id,base=makeTask({tpl,seed:seeded(tpl)}),family=Learning.annotate(base).family;return prepareLearning(Learning.next(learningState(),{circle:c,family,seed:rid()})||base);
  }
  function nextEnemyIntent() {
    return BattleRules.intent({role:F.drole||(magicFoe()?'caster':'fighter'),boss:!!F.boss,magic:magicFoe(),circle:F.r},F.round);
  }
  function combatStatus() {
    if(F.act!=='fight'||!F.foe)return '';
    const hp=Math.max(0,S.hp),enemy=Math.max(0,F.foe.hp);
    const health=(name,value,max,cls)=>`<div class="battle-health ${cls}"><span>${esc(name)} <b>${value} / ${max}</b></span><div role="meter" aria-label="${esc(name)} health" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${max}"><i style="width:${Math.round(100*value/max)}%"></i></div></div>`;
    return `<div class="battle-status${hp<=maxHp()*.3?' danger':''}">${health('You',hp,maxHp(),'hero-health')}${health(F.title,enemy,F.foe.max,'foe-health')}<p class="combat-resources">Mana ${Math.round(S.mana)}/${Progression.maxMana(S)} · Stamina ${Math.round(S.stamina)}/${maxStamina()} · Bandages ${S.bandages||0}${F.defense&&F.defense.left>0?' · '+F.defense.label+' active':''}${F.focus?' · Focus: your next attack gains accuracy, damage and armor penetration':''}</p></div>`;
  }
  function attackChoices(p) {
    const skill=pageSkill(p),hit=attackChance(odds(rv(skill),F.diff,'correct').p+(F.focus||0),skill),w=resist(p.c,F.r);
    const primary=`<button class="pg${p.rare?' rare':''}" data-a="fpage" data-id="${p.id}"><b>${esc(p.name)}</b><em>${Math.round(hit)}% to hit${w<1?' · '+Math.round(w*100)+'% damage':''}</em></button>`;
    if(p.book==='spell')return primary;
    return `<div class="attack-choice">${primary}<div class="maneuver-choices">${['feint','cleave'].map(k=>{const m=BattleRules.maneuver(k,rv('tactics'));return `<button class="btn sm quiet" data-a="fmaneuver" data-id="${p.id}" data-stance="${k}"${S.stamina<m.stamina?' disabled':''}>${k==='feint'?'Feint':'Cleave'} · ${m.stamina} stamina</button>`;}).join('')}</div><small class="maneuver-note">Feint improves accuracy and evasion. Cleave hits harder and exposes you.</small></div>`;
  }
  function stashFightDraft() {const input=$('#fight #sql');if(F?.task&&input){F.drafts=F.drafts||{};F.drafts[F.task.sql]=input.value;F.editorState={start:input.selectionStart,end:input.selectionEnd,scroll:input.scrollTop,view:KB.list,expanded:KB.expanded,symbols:KB.sym,system:KB.sys,schema:input.closest('.battle-query-editor')?KB.schema:null};}}
  function drawF() {
    if(F.live&&!F.over&&(F.st==='choose'||F.st==='after')){$('#fight').hidden=true;$('#nav').hidden=false;$('#app').classList.remove('infight');renderCombatUI(true);fitPanel();return;}
    $('#fight').hidden=false;
    if(F.st==='prompt'&&F.task)F.task=prepareLearning(F.task);
    const el = $('#fight'), f = F.foe, t = F.r, workspace = F.st === 'prompt'; let h;
    if (F.st === 'choose') {
      const pgs = fightPages();
      h = `<div class="f-head"><div><b>${esc(F.title)}</b><small>${CIRCLE[t]} Circle · choose one action</small></div><div class="f-btns">${qm('fight')}<button class="btn sm quiet" data-a="flee">${F.engaged?'Flee':'Back away'}</button></div></div><div class="f-pages">${pgs.map(attackChoices).join('') || '<p class="cap2">No attack page. Odalys Brine in Tallyport sells Strike and Spark.</p>'}</div>`;
    } else if (F.st === 'escape') {
      h='<div class="f-head"><b>Disengaging</b></div><p>The foe can respond while you pull away.</p>';
    } else if (F.st === 'prompt') {
      const head = workspace && F.live
        ? '<button type="button" class="battle-query-close" data-a="combatback" aria-label="Close">×</button>'
        : `<div class="f-head"><b>${esc(F.title)}</b><div class="f-btns">${F.act==='fight'?'<button class="btn sm quiet" data-a="fchoose">Back</button>':''}</div></div>`;
      h = head + `<div class="battle-question">${queryInstructions(`<p class="ask">${esc(F.task.ask)} ${needLine(F.task)}</p>${!F.live&&F.task.teaching?`<details class="first-technique"><summary>A new SQL concept</summary>${F.task.teaching}</details>`:''}<div id="f-hint" hidden>${F.hints.join('')}</div>`)}<div id="f-out"></div></div>${kbHTML(F.task, F.kc, F.verb, workspace)}`;
    } else {
      const controls=F.after.match(/<div class="row end">[\s\S]*<\/div>$/),body=controls?F.after.slice(0,controls.index):F.after;
      h = `<div class="f-head"><div><b class="g-${F.res?.grade||'ordinary'}">${F.instant?'Action resolved':GRADE_N[F.res?.grade]}</b><small>${F.pline}</small></div>${F.act === 'fight' && !F.over ? `<button class="btn sm quiet" data-a="flee"${F.busy ? ' disabled' : ''}>Flee</button>` : ''}</div><div class="f-result">${F.instant?'':QueryFeedback.html(F.comparison, {power:F.queryPower,open:F.compareOpen,hidePower:F.act!=='fight',note:F.shown?'Shown answer · no practice':F.hint>=2?'Shape hint':F.utility&&F.hint?'Hint used':''})}<div class="swings" id="e-sw">${F.chips}</div><div id="f-after">${body}</div></div><div class="f-actions">${controls?controls[0]:''}</div>`;
    }
    if(F.st==='choose'){
      if(F.act==='fight'&&bestPage('shadow')){const reason=F.ambush?backstabReason(F.ent,true):backstabReason(F.ent);const choice=`<div class="backstab-choice"><button class="btn ${F.ambush&&!reason?'solid':'quiet'}" data-a="fbackstab"${F.ambush&&!reason?'':' disabled'}>Backstab · 8 stamina</button><p class="cap2">${F.ambush&&!reason?'Rear approach ready. Two rapid Fencing strikes deal '+Backstab.factor(rv('stealth')).toFixed(2)+'× damage each, then the target responds.':esc(backstabNotes[reason||'approach'])}</p></div>`;h=h.replace('<div class="f-pages">',choice+'<div class="f-pages">');}
      h+=combatTools();
    } if(F.act==='steal'&&F.st==='prompt'&&(F.kind!=='adventurer'||F.prizeGood))h=`<div class="row"><button class="btn sm quiet" data-a="fprize" data-id="purse"${F.kind==='adventurer'&&!F.ent.adventurer.purse?' disabled':''}>Purse · easier</button><button class="btn sm quiet" data-a="fprize" data-id="prize">${esc(F.prizeItem?F.prizeItem.name:F.kind==='rival'?rival(F.r).item.name:'Selected prize')} · −15 effective skill</button><span>${F.prize==='prize'?'Selected prize':'Purse'}</span></div>`+h;
    if (F.st !== 'choose') unCoach('fight', 'stealth'); if (F.st !== 'prompt') unCoach('fprompt');
    el.innerHTML = (F.live?'':combatStatus())+h; el.className = 'st-' + F.st+(F.live?' live-query':'')+(workspace?' battle-workspace':''); if (F.st === 'prompt') { if(!F.live||F.act==='steal')mountQueryWorkspace(el,true);kbDraw();if(F.drafts?.[F.task.sql]!=null){$('#sql').value=F.drafts[F.task.sql];kbGrow();}const memory=F.editorState;if(memory){const input=$('#sql');input.setSelectionRange(Math.min(memory.start,input.value.length),Math.min(memory.end,input.value.length));input.scrollTop=memory.scroll||0;KB.list=memory.view||null;KB.expanded=!!memory.expanded;KB.sym=!!memory.symbols;if(workspace&&memory.schema)KB.schema=memory.schema;kbDraw();hlSync();} kbFocus(); } renderCombatUI(true);fitPanel();
  }
  // the columns the answer needs, in a few words, after the question
  const needLine = t => t.kind === 'dml' ? '<span class="need">Check the resulting records.</span>' : `<span class="need">Return: ${esc(t.ret)}${t.order ? ' · sorted as asked' : ''}</span>`;
  const ROUNDS = () => 1; let HPEN = 15;
  const fPct = grade => {if(F.act!=='fight')return odds(rv(F.act==='steal'?'stealing':bestWeapon())+(F.bonus||0),F.diff,grade).p;const sid=pageSkill(F.page),move=BattleRules.maneuver(F.stance,rv('tactics'));return attackChance(odds(rv(sid),F.diff,grade).p-(F.hint===1?HPEN:0)+(F.focus||0)+(F.page.book==='spell'?0:move.accuracy),sid);};
  const fOdds = () => {
    if(F.live){
      const focused=F.actionId==='recover'&&[1,2].includes(S.region)&&safeRecovery();
      const decision=F.decision;
      const reason=decision?(decision.required?' · Required':' · Optional boost'):'';
      const bonus=decision?.bonusPercent>0?' · +'+decision.bonusPercent+'% attack damage':'';
      return F.kc+' Circle SQL · Paused'+reason+bonus+(focused?' · Double mana in safety':'');
    }
    if(F.utility)return 'Query quality · 1 response round';
    return F.act==='fight'?`${Math.round(fPct('correct'))}% to hit`:`${fPct('correct')}% if right · one try`;
  };
  const fHintBtn = () => { const max = F.noHint ? 0 : 2; if (F.noHint) return ''; if (F.shown) return ''; return (F.hint >= max ? '' : `<button class="btn sm quiet" data-a="fhint">${F.hint ? 'Shape' : F.boosting ? 'Hint' : F.utility ? 'Hint · reduced power' : `Hint −${HPEN}%`}</button>`) + '<button class="btn sm quiet" data-a="fshow">Show me</button>'; };
  function fHint() {
    if (!F || F.st !== 'prompt' || F.act !== 'fight' || F.noHint) return; const max = 2; if (F.hint >= max) return; F.hint++; const t = F.task;
    if(F.live)Combat.rememberQuestion();
    F.hints = F.hints.filter(h => h.includes('class="fh tip"')).concat([F.hint === 1 ? `<p class="fh"><b>${F.boosting ? 'Hint:' : F.utility ? 'Hint, reduced power and practice:' : `Hint, −${HPEN}% to hit:`}</b> ${esc(t.hint || clauseHint(t.sql))}</p>` : `<p class="fh"><b>${F.boosting ? 'Query shape:' : 'Shape, at most 60% power:'}</b> <code>${esc(skeleton(t.sql).replace(/\s+/g, ' '))}</code></p>`]);
    $('#f-hint').innerHTML = F.hints.join(''); $('#f-odds').textContent = fOdds();if(KB.list==='help')kbDraw();fitPanel();
  }
  function fShow() {if(!F||F.st!=='prompt'||F.shown||F.noHint)return;stashFightDraft();sheet(`<h2>Show this answer?</h2><p>${F.utility?'This demonstration gives no useful support effect.':'This attack will have only 5% power.'} It grants no skill or attribute practice. The penalty lasts for this exchange, including if you change actions.</p><button class="btn solid" data-a="fshowconfirm">Show answer</button><button class="btn quiet" data-a="closesheet">Keep trying</button>`);}
  function fShowConfirmed() { if (!F || F.st !== 'prompt' || F.act !== 'fight' || F.shown || F.noHint) return; F.shown = 1;if(F.live)Combat.rememberQuestion();if(!F.guidedGull)recordLearning(F.task,{ok:false,assisted:true,first:false});save(); F.hints = [`<p class="fh"><b>${F.utility?'Type it in. It gives no useful effect and teaches no skill:':'Type it in. It has only 5% power and teaches no skill:'}</b> <code>${esc(F.task.sql)}</code></p>`];
    $('#f-hint').innerHTML = F.hints.join(''); $('#f-odds').textContent = fOdds();if(KB.list==='help')kbDraw();fitPanel(); }
  function tablesSheet() {
    if (KB.task?.sandbox && $('#view #sql')) return ACT.sandboxatlas();
    if ($('#sql')) return kbView('tables');
    const c = ctx(), t = c && c.task; if (!t) return; const tabs = t.tables || tablesIn(t.sql + ' ' + (t.check || ''));
    sheet(`<h2>Tables</h2>${tabs.map(n => `<section class="sec"><h2>${n}</h2><div class="ret">${(t.columns?.[n] || COLS[n] || []).map(x => `<code>${x}</code>`).join('')}</div>${tableHTML(queryTableData(t,n), 12)}</section>`).join('')}<div class="row">${t.schemaOnly?'':'<button class="btn sm quiet" data-a="atlas">All tables</button>'}<button class="btn sm quiet" data-a="klog">${S.klog ? 'Hide' : 'Show'} the key log</button></div><p class="cap2">The key log shows, under your query, the last keys the game read. Use it if the keyboard types something you did not press.</p>`);
  }
  function pickPage(id, stance = 'strike') {
    if(F?.live)return toast('Choose a ready action from your equipped techniques.');
    if (!F || F.busy || F.over || F.act !== 'fight') return; stashFightDraft(); const p = pageById(id); if (!p || !owned(id)) return; const sk2 = pageSkill(p); const move=BattleRules.maneuver(stance,rv('tactics'));if(p.book!=='spell'&&S.stamina<move.stamina)return toast('Not enough stamina for that maneuver.');F.stance=p.book==='spell'?'strike':stance;
    F.backstab=false;F.utility=null;F.instant=false; F.page = p; S.page = id; F.verb = p.book==='spell'?'Cast':stance==='feint'?'Feint':stance==='cleave'?'Cleave':WEAP[sk2].verb; F.kc = F.tasks ? F.r : p.c; if(F.taskRound!==F.round){F.preparedTasks={};F.drafts={};F.taskRound=F.round;F.readinessHelp=false;}const taskKey=id+':'+stance;F.task = F.preparedTasks[taskKey]||(F.preparedTasks[taskKey]=taskFor(p)); F.tries=0;const sameRound=F.prepRound===F.round;F.fixed=sameRound?F.fixed:0;F.hint=sameRound?F.hint:0;F.shown=sameRound?F.shown:0;F.prepRound=F.round;F.hints=F.shown?[`<p class="fh">An answer was shown this exchange. It grants no practice. <code>${esc(F.task.sql)}</code></p>`]:F.hint?['<p class="fh">The hint penalty carries across changing actions.</p>']:[]; F.oddsLine = `${odds(rv(sk2), F.diff, 'correct').p}% a swing if correct · ${odds(rv(sk2), F.diff, 'wrong').p}% if wrong`; F.st = 'prompt'; drawF(); if(F.kind!=='monster'&&!(F.tutorialSafe&&gid()==='chest'))coach('fprompt');
  }
  function pickSteal() {
    if (!F || F.kind !== 'monster' || F.round || F.busy || !CreatureLoot.carries(F.ent)) return;if(F.shown||F.hint)return toast('Finish this hinted exchange before switching to theft. The disclosed penalty stays with the exchange.'); const e = F.ent, sh = bestPage('shadow'); if (!sh || e.pocketsEmpty) return;
    if (!e.unseen && !CONCEAL.hidden) {toast('Back away and Hide before approaching, or come from behind.');return;}
    Sneaking.reveal(CONCEAL); renderHud(); const c = Math.min(sh.c, F.r), tpl = c === F.r ? F.sig : pick(BOUNTIES.filter(b => b.r === c)).id; F.act = 'steal'; F.foe = null; F.page = sh; F.verb = 'Steal'; F.kc = c; F.bonus = 10 + (sh.rare ? 15 : 0) - 12 * Math.max(0, F.r - sh.c) + bonus('deft');
    F.prize=F.prize||'purse'; F.prizeItem=F.prizeItem||makeItem(rollRarity(luck()),F.r); F.task = S.tut < 2 ? tutTask() : makeTask({ tpl, seed: seeded(tpl) }); F.fixed = 0; F.hint = 0; F.hints = []; F.oddsLine = `${odds(rv('stealing') + F.bonus, F.diff, 'correct').p}% if correct · one try`; F.st = 'prompt'; barsF(); drawF();
  }
  function drawFightRepair() {
    const output = $('#f-out');
    output.innerHTML = QueryFeedback.html(F.comparison, { free: true, open: F.compareOpen });
    output.parentElement.scrollTop = 0;
    fitPanel();
  }
  function runF() {
    if(F?.live)return runLiveSQL();
    const claim=CombatController.claimReason(F?.ent);
    if(claim)return toast(claim);
    if (!ready || !F || F.st !== 'prompt' || F.busy) return; const sql = $('#sql').value; if (!sql.trim()) return toast('Write a query first');
    if(F.backstab&&(!F.ambush||F.ambush.owner!==S||!F.ambush.at.every((v,i)=>v===Scene.pos()[i])||backstabReason(F.ent,true))){F.backstab=false;F.st='choose';toast('The opening is gone. Hide and approach from behind again.');drawF();return;}
    if(F.act==='fight'&&F.page.book==='spell'&&!['guard','recover','bandage','study','draught'].includes(F.utility)&&S.mana<castingCost(F.page.c)&&!(S.prepared>0)){F.st='choose';toast('Not enough mana. Meditate, use a prepared scroll, or choose another ability.');drawF();return;}
    if(F.act==='fight'&&!F.utility&&!F.backstab&&F.page.book!=='spell'&&S.stamina<BattleRules.maneuver(F.stance,rv('tactics')).stamina){toast('Not enough stamina for that maneuver.');return;}
    if(F.utility==='bandage'&&!(S.bandages>0))return toast('You need a bandage. The healer sells them.');
    let res = Engine.grade(F.task, sql); S.stats.q++; F.compareOpen=false; F.comparison=res.ok?null:QueryFeedback.prepare(F.task,sql,res,Engine,!!F.fixed);
    if (res.err) { F.syntaxError=true;if (!F.fixed) { F.fixed = 1; return drawFightRepair(); }
      res = { ok: false, grade: 'wrong', share: 0, msg: 'It did not run: ' + res.err, used: [] }; }
    recordLearning(F.task,{ok:res.ok,assisted:!!F.hint||!!F.shown||!!F.syntaxError||!!F.readinessHelp,first:true,sql});F.syntaxError=false;
    if (res.ok) { S.stats.ok++; S.streak++; S.best = Math.max(S.best, S.streak); if(!F.shown)trainSql(res.used || [], F.kc, sql); } else S.streak = 0;
    F.queryPower=F.utility?(F.shown?0:QueryFeedback.power(res,{hint:F.hint})*(F.hint===1?.6:1)):QueryFeedback.power(res,{shown:F.shown,hint:F.hint}); F.res = res; F.chips = ''; F.after = '';if(F.act==='fight'){F.intent=nextEnemyIntent();F.engaged=true;if(F.ent)F.ent.engaged=true;} F.round++; resolveF(res);
  }
  const chip = (cls, txt, actor) => { const who=actor||(cls==='ouch'?F.title:'You');const h = `<span class="sw ${cls}">${esc(who)}: ${esc(txt)}</span>`; F.chips += h; const sw = $('#e-sw'); if (sw) sw.insertAdjacentHTML('beforeend', h); };
  function play(steps,done) {const encounter=F,owner=S,current=()=>F===encounter&&S===owner;if(FAST()){for(const step of steps){if(!current())return;step();}if(current())done();return;}let i=0;const next=()=>{if(!current())return;while(i<steps.length)if(steps[i++]()!==false)return setTimeout(next,330);if(current())done();};setTimeout(next,250);}

  function magicFoe() {return F.drole==='caster'||/Imp|Wisp|Witch|Lich|Wraith|Sphinx|Council|Mage|Acolyte/i.test(F.title);}
  function combatTools() {
    if(!F||F.act!=='fight')return '';
    const magic=!!bestPage('spell');
    const button=(id,label,disabled=false)=>`<button class="btn sm quiet" data-a="futility" data-id="${id}"${disabled?' disabled':''}>${label}</button>`;
    return `<div class="combat-tools">${button('guard','Guard')}${button('bandage','Bandage ×'+(S.bandages||0),S.hp>=maxHp()||!(S.bandages>0))}${button('recover','Meditate / recover')}${button('study','Study foe')}${magic?button('ward','Ward')+button('healspell','Healing spell',S.hp>=maxHp()):''}${S.tonics>0?`<button class="btn sm quiet" data-a="tonic"${S.hp>=maxHp()?' disabled':''}>Draught ×${S.tonics} · one response</button>`:''}${S.prepared?`<button class="btn sm quiet" data-a="fscroll" aria-pressed="${!!F.scroll}">${F.scroll?'Scroll selected':'Use prepared scroll'} ×${S.prepared}</button>`:''}</div><p class="cap2 combat-help">Support actions allow one response. Guard and Ward also protect your next exchange. Food is for resting after combat.</p>`;
  }
  function combatUtility(id) {
    if(F?.live){const action={recover:'recover',ward:'magery.ward',healspell:'magery.healing',bandage:'supply'}[id];if(!action)return toast('Choose a learned, equipped technique.');if(id==='bandage'&&S.techniques?.supply!=='bandage')return toast('Prepare bandages after reaching safety.');return Combat.begin(action);}
    if(!F||F.busy||F.over||!['guard','bandage','recover','ward','healspell','study'].includes(id))return;
    if(id==='bandage'&&!(S.bandages>0))return toast('You need a bandage. The healer sells them.');
    if(['bandage','healspell'].includes(id)&&S.hp>=maxHp())return;
    const p=id==='ward'||id==='healspell'?bestPage('spell'):fightPages()[0];if(!p)return;
    pickPage(p.id);F.utility=id;F.verb={guard:'Guard',bandage:'Bandage',recover:'Recover',ward:'Ward',healspell:'Heal',study:'Study'}[id];drawF();
  }
  function combatDraught() {
    if(!F||F.act!=='fight'||F.busy||F.over||S.tonics<1||S.hp>=maxHp())return;
    if(!F.page)F.page=fightPages()[0];if(!F.page)return;
    F.utility='draught';F.backstab=false;F.instant=true;F.shown=0;F.hint=0;F.queryPower=1;F.comparison=null;
    F.res={grade:'correct',quality:0};F.chips='';F.after='';F.intent=nextEnemyIntent();F.engaged=true;if(F.ent)F.ent.engaged=true;F.round++;
    resolveF(F.res);
  }
  function spendCasting() {const cost=castingCost(F.page.c);if(S.prepared>0&&(F.scroll||S.mana<cost)){S.prepared--;F.scroll=false;return true;}if(S.mana<cost)return false;S.mana-=cost;return true;}
  function enemySteps(steps,rounds,gl,q,context={}) {
    const f=F.foe,e=F.ent,intent=F.intent||nextEnemyIntent(),magic=intent.magic,shield=!!itemById(S.eq.shield);
    const swings=f.swings===0?0:F.animal||F.tutorialSafe?1:Math.max(0,intent.swings-(context.spellRare?1:0));
    let drained=false;
    for(let r=0;r<rounds;r++)for(let i=0;i<swings;i++)steps.push(()=>{
      if(f.hp<=0||S.hp<=0)return false;
      Scene.FX.swing(e,'me',magic?'spell':'hit');
      const opening=context.opening?-15:0;
      const chance=Math.max(10,Math.min(95,BattleRules.enemyHit(rv(context.skill||bestWeapon()),f.diff,intent.accuracy)+(F.maneuverIncoming||0)+opening));
      if(rnd()*100>=chance){chip('miss','miss',F.title);return;}
      const parried=!magic&&shield&&rnd()<Progression.parryChance(S);
      const defended=F.defense&&F.defense.left>0?(magic?F.defense.magic:F.defense.physical):0;
      if(!F.defenseTrained&&(parried||defended>0)&&q>0){
        F.defenseTrained=true;practiceDefense(e,magic?'resisting':shield?'parrying':null,q,gl);
      }
      if(parried){chip('hit','blocked');Scene.FX.hit('me','block','#9be0da');return;}
    const protection=(1-EquipmentRules.mitigation(bonus('def'),bonus('warding'),magic)/100)*(magic?Progression.resistFactor(S):1)*(1-defended);
      const d=Math.max(1,Math.round((rint(3,6)+2*F.r+(F.boss?2:0))*intent.damage*protection));
      DP.interrupt(true);
      S.hp=Math.max(0,S.hp-d);chip('ouch','−'+d);Scene.FX.hit('me','−'+d,'#f08070');
      if(intent.manaDrain&&!drained){drained=true;const drain=Math.min(S.mana,intent.manaDrain);S.mana-=drain;chip('ouch','−'+drain+' mana');}
      barsF();renderHud();refreshCombatStatus();
    });
    if(!swings)steps.push(()=>{if(f.hp>0&&S.hp>0)chip('lab',intent.label,F.title);});
  }
  function refreshCombatStatus() {const el=$('#fight .battle-status');if(F&&el)el.outerHTML=combatStatus();}
  function finishCombatQuery(res,gl,note='') {
    if(!F)return;F.busy=false;if(F.defense&&--F.defense.left<=0)F.defense=null;F.maneuverIncoming=0;if(!F.utility){S.mana=Math.min(Progression.maxMana(S),S.mana+2);S.stamina=Math.min(maxStamina(),S.stamina+4);}
    if(F.foe.hp<=0)return winF(res,gl);if(S.hp<=0)return loseF(res,gl);
    F.after=`${note?'<p>'+esc(note)+'</p>':''}${gainLine(gl)}<div class="row end"><button class="btn solid" data-a="fchoose">Choose next action</button></div>`;save();renderHud();drawF();
  }
  function resolveF(res) {
    if(F?.live)return Combat.resolve(F,res);
    if(staleDevice())return toast('A newer save is open. Reload before continuing.');
    const q=F.act==='fight'?(res.quality??queryQuality(res)):queryQuality(res),gl=[]; F.defenseTrained=false;
    if(F.act==='steal'){Sneaking.reveal(CONCEAL);renderHud();}
    if(F.act!=='fight') {const sid=F.act==='steal'?'stealing':bestWeapon(),o=odds(rv(sid)+(F.bonus||0),F.diff,res.grade,res.share),g=gain(sid,F.diff,q);if(g)gl.push(g);F.pline=`${o.p}% chance`;F.st='after';F.busy=true;drawF();const encounter=F,owner=S,win=rnd()*100<o.p,end=()=>{if(F!==encounter||S!==owner)return;F.busy=false;chip(win?'hit':'ouch',win?'success':'failed','You');win?winF(res,gl):loseF(res,gl);};return FAST()?end():setTimeout(end,500);}
    const p=F.page,sid=pageSkill(p),spell=p.book==='spell',utility=F.utility,steps=[],f=F.foe,e=F.ent;
    if((spell&&!['guard','recover','bandage','study','draught'].includes(utility))&&!spendCasting()){F.round--;F.st='choose';toast('Not enough mana. Meditate, use a prepared scroll, or choose another ability.');return drawF();}
    const quality=F.shown?0:q*(F.hint?.6:1);Sneaking.reveal(CONCEAL);F.ambush=null;
    F.st='after';F.busy=true;F.maneuverIncoming=0;F.pline=utility?'One response round':'Attack and retaliation';drawF();
    if(utility) {
      const effect=F.queryPower;
      const id=utility==='bandage'?'healing':utility==='recover'?'meditation':utility==='study'?(spell?'eval':'anatomy'):utility==='guard'?(itemById(S.eq.shield)?'parrying':'tactics'):'magery';
      let note='The query gives no useful result.';
      if(utility==='bandage')S.bandages--;
      if(effect>0){
        if(utility==='guard'){const g=BattleRules.guard({shield:!!itemById(S.eq.shield),parrying:rv('parrying'),tactics:rv('tactics')});F.defense={physical:g.physical*effect,magic:g.magic*effect,left:2,label:'Guard'};note='You guard this response and your next exchange.';}
        if(utility==='bandage'){const n=heal(Progression.bandage(S)*effect);if(n>0)curriculumPractical(S,'bandage');const g=n>0&&gain(id,F.diff,quality);if(g)gl.push(g);if(n>0)supportGains(['anatomy'],F.diff,quality,gl);note=`Bandaged ${n} health. One bandage used.`;}
        if(utility==='recover'){
          const beforeMana=S.mana, beforeStamina=S.stamina;
          Progression.recover(S);
          S.mana=Math.min(maxMana(S),beforeMana+Math.round((S.mana-beforeMana)*effect));
          S.stamina=Math.min(maxStamina(S),beforeStamina+Math.round((S.stamina-beforeStamina)*effect));
          const manaGain=S.mana-beforeMana, staminaGain=S.stamina-beforeStamina;
          if(manaGain>0||staminaGain>0){
            curriculumPractical(S,'meditate');
            const g=gain(id,F.diff,quality);if(g)gl.push(g);
          }
          note=`Recovered ${Math.round(manaGain*10)/10} mana and ${Math.round(staminaGain*10)/10} stamina.`;
        }
        if(utility==='ward'){const ward=BattleRules.ward(rv('inscription'))*effect;F.defense={physical:ward,magic:ward,left:2,label:'Ward'};note=`Ward reduces this response and your next by ${Math.round(ward*100)}%.`;}
        if(utility==='healspell'){const n=heal((8+rv('magery')*.4)*effect),g=n>0&&gain(id,F.diff,quality);if(g)gl.push(g);note=`The spell restores ${n} health.`;}
        if(utility==='study'){const focus=BattleRules.study(rv(id));F.focus=Math.round(focus.accuracy*effect);F.focusPower=1+(focus.power-1)*effect;F.pierce=effect;note=`${magicFoe()?'This foe attacks with magic.':'This foe attacks physically.'} Your next attack gains ${F.focus} accuracy, ${Math.round((F.focusPower-1)*100)}% damage and armor penetration.`;}
        if(utility==='draught'){S.tonics--;const n=heal(30);note=`Drank a Healing Draught: +${n} health.`;}
      }
      enemySteps(steps,1,gl,quality);return play(steps,()=>finishCombatQuery(res,gl,note));
    }
    const stance=F.backstab?'backstab':F.stance||'strike',move=BattleRules.maneuver(stance,rv('tactics'));
    if(!spell){const cost=F.backstab?Backstab.STAMINA:move.stamina;if(S.stamina<cost)return;S.stamina-=cost;F.maneuverIncoming=move.incomingAccuracy;}
    const attackSkill=rv(sid),attackFactor=spell?Progression.spellFactor(S):Progression.physicalFactor(S),W=WEAP[sid],o0=odds(attackSkill,F.diff,'correct'),o=Math.max(2,Math.min(95,o0.p-(F.hint===1?HPEN:0)+(F.focus||0)+(!spell?move.accuracy:0)));
    let creditedAttribute=false;
    const intent=F.intent||nextEnemyIntent(),armor=F.drole==='armored'?.8:1,physicalArmor=1-(1-armor*intent.physicalArmor)*(1-(F.pierce||0));
    const strike=EquipmentRules.attack({weapon:itemById(S.eq.weapon),skillId:sid,skill:attackSkill,damageBonus:bonus('xp'),accuracy:o,range:W.dmg,swings:F.backstab?Backstab.THRUSTS:W.swings+(p.rare&&p.book==='arms'?1:0),pageCircle:p.c,targetCircle:F.r,queryPower:F.queryPower,attributeFactor:attackFactor,physicalFactor:spell?1:physicalArmor*move.power,studyFactor:F.focusPower||1,ambushFactor:F.backstab?1+(Backstab.factor(rv('stealth'))-1)*quality:1,target:EquipmentRules.creatureProfile(F.title)});
    F.focus=0;F.focusPower=1;F.pierce=0;
    const n=F.backstab?Backstab.THRUSTS:W.swings+(p.rare&&p.book==='arms'?1:0);F.pline=`${F.backstab?'Backstab · ':''}${strike.accuracy}% a swing · 1 exchange`;
    if(!F.queryPower)chip('miss','No useful effect');
    for(let i=0;i<n&&F.queryPower>0;i++)steps.push(()=>{
      if(f.hp<=0||S.hp<=0)return false;
      Scene.FX.swing('me',e,spell?'spell':sid,spell?Effects.spell(p.c,p.rare):null);
      if(rnd()*100<strike.accuracy){
        const d=Math.min(f.hp,strike.damage(rint(W.dmg[0],W.dmg[1])));
        creditCombatHit(F,sid,quality,f.hp,d,gl,!creditedAttribute);
        creditedAttribute ||= d>0;
        f.hp-=d;chip('hit',d);Scene.FX.hit(e,d,'#ffe9a0');
      }
      else{chip('miss','miss');Scene.FX.hit(e,'miss','#cfd6d8');}
      barsF();refreshCombatStatus();
    });
    enemySteps(steps,1,gl,quality,{skill:sid,spellRare:!!(spell&&p.rare),opening:sid==='archery'&&F.round===1});play(steps,()=>finishCombatQuery(res,gl));
  }

  function isCreatureVictory(f) {
    return f.act === 'fight' && (f.kind === 'monster' || f.kind === 'dungeon');
  }
  function finishCorpseVictory(f, body, gains) {
    if (f === F) closeF();
    else if (hasResolvedCombat()) retireLiveFight();
    // A second death can settle while the first body's sheet is open.
    if (F || !$('#sheet').hidden || SB) {
      const practice=gainEntries(gains).map(g=>rpgName(g.id)+' '+(g.capped?capText(g):gainValue(g)));
      toast([f.title+' falls',...practice].join(' · '));
      return;
    }
    lootOpen(body, {finalHp:f.foe.hp,feedback:!f.instant,comparison:f.comparison,power:f.queryPower,
      compareOpen:f.compareOpen,note:f.shown?'Shown answer · no practice':f.hint>=2?'Shape hint':'',gains:gainLine(gains)});
    ($('#coach:not([hidden]) [data-a=coachok]')||$('#sheet .sheet-x')).focus({preventScroll:true});
    fitPanel();
  }
  function winF(res, gl, f=F) {
    if(!f||f.over||f.ent?.dead||f.ent?.npcHunter||staleDevice())return;
    if(f.kind==='ranked-dojo')return finishRankedBout(true);
    if(f.act==='fight'&&f.ent){Backstab.forget(WOUNDS,f.ent);Scene.endChase(f.ent);}
    if (f.act === 'fight' && !isCreatureVictory(f)) Sound.sfx('win');
    if (gift('mend') && f.act === 'fight') heal(maxHp() * .2);
    const t = f.r, lk = luck(), k = f.kind; const danger=f.opponent?.diff??f.diff; let o = { gold: 0, mats: {}, items: [], scrolls: [] }, head, note = '', body = null;
    if (k === 'monster' || k === 'dungeon') {
      const st=f.act==='steal',dn=k==='dungeon',life=combatLife(f.ent);
      if(st?f.ent.pocketsEmpty:dn&&!DP.victory(f.ent)){if(f===F)closeF();return;}
      if(!st&&dn)FirstDay.recordVaultSeal(S,DG,f.ent);
      if(st){S.stats.steals++;experience(S,{source:'profession',activity:'theft',tier:t,stream:'creature-theft',opportunity:life});}
      else{S.stats.kills++;experience(S,{source:'kill',danger,opportunity:life});}
      o=monsterSpoils(f,lk);
      if(!st&&(f.inst?.elite||f.ent?.lieutenant||f.ent?.storyKeeper))combatReceipt(t,life,o);
      head=st?'Clean lift':f.title+' falls';
      if (st) {
        // Surface respawns create new entities even though the live creature's alert can clear.
        f.ent.pocketsEmpty = true;
        combatLife(f.ent).pocketsEmpty=true;
        f.ent.alert = 6;
        curriculumPractical(S,'theft');
        professionOutcome(S,'theft',f.ent.lifeKey||f.ent.id,f.ent.lifeKey||f.ent.id);
      } else { farmSeedDrop(f.ent,o); if(!dn&&f.ent.lifeKey&&!f.ent.tutorial&&!gOn()){
        const fieldPage=FieldJournal.dropLeaf(S,t,rnd());
        if(fieldPage)o.fieldPage=fieldPage;
      } const guidedKill=!dn && FirstDay.victory(S,f.ent,life); Scene.corpse(f.ent, o); if(guidedKill)toast('Harbor Gulls '+S.firstDay.gulls+'/3'+(S.firstDay.gulls===3?' · Talk to Tamsin':'')); body = f.ent; for (const k in S.er.a) { const a = S.er.a[k]; if (a.type === 'hunt' && a.tpl === f.inst.tpl && a.have < a.n) { a.have++; toast(`${a.from}: ${a.have} of ${a.n} targets · ${a.x}`); } } f.ent = null; if (dn && DG) DP.snapshot(); if (S.tut === 1) S.tut = 2; if (!S.firstDay && gid() === 'fight') { S.gd++; gEnter(); } } }
    else if (k === 'adventurer') {
      const prize=f.prize==='prize';
      const a=f.ent.adventurer;
      const loot=Adventurers.lift(a,prize?f.prizeGood:null);
      if(!loot)return closeF();
      o={...loot,raw:true};
      a.event={kind:'theft',time:A.adventurers.clock};
      Adventurers.pursue(a,S.uid,A.adventurers.clock);
      S.stats.steals++;
      head=prize?'Prize lifted':'Purse lifted';
    }
    else if (k === 'rival') { const v = S.rival[t];
      if (f.act === 'steal') { o.gold = f.prize==='prize'?Math.round(v.gold/2):v.gold; if(f.prize==='prize')o.items.push(v.item); o.sigils = 1; o.scrolls.push('h' + t + 'r'); S.stats.steals++; head = f.prize==='prize'?'Prize lifted':'Purse lifted'; note = `${f.title} will not notice until morning.`; } else { o.gold = Math.round(v.gold / 2); head = 'Duel won'; note = TownDialogue.towns[t-1].rival[2]||`${f.title} pays the wager and leaves town for a while.`; } v.taken = true; v.away = 4; }
    else { const first = !S.boss[t], b = f.boss, life=combatLife(f.ent); S.boss[t] = S.boss[t] || now(); (S.examinerWins ||= {})[t]=(S.examinerWins[t]||0)+1; S.stats.kills++; experience(S,{source:'kill',danger,opportunity:life});if(first&&isMain())experience(S,{source:'story',milestone:t,isMain:true}); o.gold = (60 * t + 40) * (first ? 1 : .4); o.sigils = first ? 2 : 1; o.items.push(first ? uniq(b.drop) : makeItem(rollRarity(lk, 2), t)); if (rnd() < (first ? .3 : .08)) o.bless = 1; if (!first)combatReceipt(t,life,o); if (rnd() < .5) o.gscr = 1; head = first ? `${tName(t)}’s mark` : b.name + ' yields again'; note = first?b.win:`${b.name} yields. Your mark is already held.`; if (t === 8 && first) S.won = now(); }
    S.hp=Math.min(S.hp,maxHp()); S.mana=Math.min(S.mana,Progression.maxMana(S)); S.stamina=Math.min(S.stamina,maxStamina()); const g = grant(body ? {} : o); f.over = true; tick(); save(); renderHud();
    if (body) return finishCorpseVictory(f, body, gl);
    barsF();
    f.after = `<h3 class="won">${esc(head)}</h3>${note ? `<p class="story">${esc(note)}</p>` : ''}${spoilsHTML(g)}${gainLine(gl)}<div class="row end"><button class="btn solid" data-a="fdone">Continue</button></div>`;
    f.st = 'after'; drawF();
  }
  function loseF(res, gl) {
    F.over = true; const t = F.r; let head, msg, fine = 0;
    if (F.kind === 'rival') { fine = Math.min(S.gold, (F.act === 'steal' ? 15 : 10) * t); S.gold -= fine; S.rival[t].away = 4; S.rival[t].taken = true; head = F.act === 'steal' ? 'Caught' : 'Duel lost'; msg = `${F.act!=='steal'&&TownDialogue.towns[t-1].rival[3]?(isMain()&&SliceTrials.sponsored(S)?TownDialogue.towns[t-1].rival[3]:TownDialogue.towns[t-1].rival[3].replace(' Go and tell them in Tallyport.','').replace(" That's what Tallyport's got?",''))+' ':''}${F.title} ${F.act === 'steal' ? 'catches your hand in the purse' : 'answers first'}. You pay ${fine} gold.`; }
    else if (F.kind === 'adventurer') {
      const a=F.ent.adventurer;
      if(a.theft||a.hp<=0||staleDevice())return closeF();
      fine=Math.min(S.gold,5*t); S.gold-=fine;
      a.theft=true;
      a.purse+=fine;
      Adventurers.pursue(a,S.uid,A.adventurers.clock);
      head='Caught'; msg=`${F.title} catches your wrist. You pay ${fine} gold to settle it.`;
    }
    else if (F.act === 'steal') { fine = Math.min(S.gold, 5 * t); S.gold -= fine; F.caughtStealing = true; F.ent.alert = 8; F.ent.unseen = false; head = 'Caught'; msg = `It caught you. You drop ${fine} gold. It comes after you.`; }
    else { S.stats.falls++; F.kick = true; head = 'You fall'; const worn = new Set(Object.values(S.eq || {})), n = S.inv.filter(it => !worn.has(it.id)).length + Object.keys(S.scr || {}).length; const bare = Object.values(S.eq || {}).map(itemById).filter(it => it && !it.unique && !it.bless && !it.ins).length; msg = S.gold || n || bare ? `Your gold, your bag${bare ? ' and any gear that is not blessed or insured' : ''} stay on your body. You have ten minutes to get back to it.` : 'You had nothing on you to lose.'; }
    if(F.kind==='boss'&&t===6)msg=TownDialogue.towns[5].boss.lost+' '+msg;
    if(F.kick){
      const committed=farmCommit(()=>prepareDeath()!==false,{death:true});
      if(committed===true){DG=null;surfaceBodies();}
      msg=committed!==true?'Your belongings could not be saved. Try waking up again.':
        S.remains?'Recover your belongings from your body within ten minutes.':'You have no belongings to recover.';
    }
    tick(); if(!F.kick)save(); renderHud(); barsF();
    F.after = `<h3 class="lost">${head}</h3><p>${esc(msg)}</p>${gainLine(gl)}<div class="row end"><button class="btn solid" data-a="fdone">${F.kick ? 'Wake up' : 'Continue'}</button></div>`; F.st = 'after'; drawF();
  }
  function flee() {
    if(F?.live)return Combat.cancel();
    if(!F||F.busy||F.over)return;
    const e=F.ent,live=F.act==='fight'&&e&&F.kind!=='rival';
    if(!live||!F.engaged){closeF();return;}
    F.engaged=true;e.engaged=true;F.intent=nextEnemyIntent();F.round++;F.busy=true;F.st='escape';F.maneuverIncoming=0;F.chips='';drawF();
    const steps=[],gl=[],hs=rv('hiding'),evaded=gift('flee')||hs>0&&rnd()*100<Math.min(70,15+hs*.55);
    if(!evaded)enemySteps(steps,1,gl,0);
    play(steps,()=>{
      F.busy=false;if(F.defense&&--F.defense.left<=0)F.defense=null;
      if(S.hp<=0){F.res={grade:'wrong',quality:0};F.queryPower=0;F.instant=true;return loseF(F.res,[]);}
      save();closeF();Scene.chase(e);toast('You are still being pursued.');
    });
  }
  function ending() {
    const gm = RPG.filter(s => rv(s[0]) >= 100).length, cx = Object.keys(S.codex).length, jr = Object.keys(S.jr).length;
    sheet(`${ART ? '<img class="title-art" alt="" src="art/t/J03.jpg">' : ''}<p class="eyebrow">The Trials are won</p><h2>Tallyport’s champion</h2><p class="story">The council enters your eighth mark and restores Tallyport’s seat. Odalys had worried about sending another pupil into danger. As the clerk reads out your name, she gets to her feet in the gallery and claps.</p><p class="story">Tallyport has a voice on the council again. The harbor tower is still open if you want to follow Ilva’s travels.</p><p>${jr >= 8 ? 'You have all eight pages of Ilva’s journal.' : `You have found ${jr} of the 8 pages of Ilva’s journal. The rest are still out along the road.`}</p><p>You have passed examinations in reading, filtering, grouping, joining, and changing records. You can revisit the lessons whenever you need a reminder. Learning continues after the Trials.</p><div class="kv"><span>Queries run</span><span>${S.stats.q}</span><span>Skills at Grandmaster</span><span>${gm} of ${RPG.length}</span><span>Named rares found</span><span>${cx} of ${UNIQUES.length}</span></div><p class="cap2">The world stays open.</p><div class="row end"><button class="btn solid" data-a="closesheet">Carry on</button></div>`);
  }
  const examinerArt = {boss1:'examiners/varrick-stone', boss8:'examiners/the-council'};
  function conversationPassage(text,{narration=false}={}) {
    return `<p class="say-text${narration?' conversation-narration':''}">${esc(text)}</p>`;
  }
  function bossCard(e) {
    if(sponsorshipSource(e)==='varrick')return sponsorshipOffer(e);
    const t = e.r, b = BOSSES[t - 1], d = Dungeons.combatProfile(e).diff, denied = bossAccess(e);
    const copy=TownDialogue.towns[t-1].boss;
    const intro=t===1?(knowsCorin()?copy.introKnown:copy.intro):t===6&&!S.seen['town.lich']?[...copy.intro,copy.first]:copy.intro;
    if(t===1&&!knowsCorin()){S.seen['town.corin']=1;save();}
    if(t===6&&!S.seen['town.lich']){S.seen['town.lich']=1;save();}
    const refusal=t===8&&denied?(trialMarkCount()<7?
      '“I’m sorry, the council can only examine a candidate who has the other seven marks. You have '+trialMarkCount()+'.'+'”':
      '“You have all seven marks. The council also needs a ranked win at the Aldermoot dojo before it can examine you. Oswin Gale runs it.”'):denied;
    const portraitClasses = 'say-port art face card-port';
    const speaker = {...e,name:b.name,sub:b.epithet};
    const portrait = speakerPortrait(speaker,portraitClasses)||portraitHTML(e,portraitClasses);
    const brief = (!denied||t<8)?intro.map(line=>conversationPassage(line,{narration:!line.startsWith('“')})).join(''):'';
    const conditions = `<p class="cap2">${Combat.enemy(e).hp} health · difficulty ${d} · no hints · the examiner sets every question</p>`;
    const restriction = denied ? (t===8 ? conversationPassage(refusal) : `<p class="cap2">${esc(refusal)}</p>`) : '';
    const entry = `<div class="conversation-replies">${t===6&&S.boss[6]?'<button class="btn quiet" data-a="lichsentinel">Ask about the vault keeper</button>':''}<button class="btn quiet" data-a="cardno">Not yet</button><button class="btn solid" data-a="start" data-k="boss"${denied ? ' disabled' : ''}>${S.boss[t] ? 'Stand again' : 'Stand the examination'}</button></div>`;
    const conversation = conversationMarkup(speaker,{heading:'h1',portrait,bodyId:'examiner-briefing',
      body:brief+conditions+restriction,footer:entry});
    closeSay(); Scene.pause(); $('#nav').hidden = true; const el = $('#enc'); el.hidden = false; el.className = 'bcard';
    el.innerHTML = `<div class="card-bg" style="background-image:url(${Scene.backdrop(t)})"></div><div class="examiner-conversation">${conversation}</div>`;
    $('#examiner-briefing')?.focus({preventScroll:true});
  }
  const closeCard = () => { $('#enc').hidden = true; $('#enc').innerHTML = ''; $('#nav').hidden = false; };

  /* ---------- starting things ---------- */
  const circleFormProfessions = ['arms','fishing','healing','cartography','smith','carpentry','arcane','inscription'];
  const giverOf = c => { const l = CONTRACTS.filter(x => x.r === c.r); return Math.min(2, Math.floor(l.indexOf(c) * 3 / l.length)); };
  function sneak(diff) {if(CONCEAL.hidden)return true;toast('Use Hide, then approach while concealed.');return false;}
  const START = {
    intro: () => {
      const first=REPS.findIndex((_,i)=>!S.seen['intro.rep.'+i]), resumed=first>=0 && S.seen['intro.assembled'];
      const i=resumed?Math.max(0,first):0;
      openQ({kind:'intro',r:1,step:resumed?'turn':'i1',task:REPS[i],tasks:resumed?REPS:null,i,title:'First SQL lesson'});
    },
    contract: d => {
      const c = CONTRACTS.find(x => x.id === d.id);
      if(!c) return;
      const task = c;
      openQ({kind:'contract', id:c.id, r:c.r, task, title:task.title, lesson:task.lesson,
        first:!!c.lesson && !S.done[c.id] && !S.seen[c.id]});
      if(c.lesson){S.seen[c.id]=1;cmdTeach(c.id);if(c.id==='c101')cmdTeach('intro');}
    },
    round: d => { const inst = rounds().tasks[+d.i]; if (inst.done) return; const t = makeTask(inst); openQ({ kind: 'rounds', r: t.r, inst, task: t, title: 'Daily drill · ' + t.title }); },
    rumor: d => {
      const r = RUMORS.find(x => x.id === d.id);
      if(!r)return;
      const task = ProfessionCurriculum.motionForm({kind:'read',...r},circleFormProfessions[r.r-1],r.r);
      openQ({kind:'rumor',id:r.id,r:r.r,drop:r.drop,task,title:'Tavern challenge · '+r.title,noHint:true});
    },
    monster: e => { if(e.inst?.dungeon)return DP.fight(e); if(e.inst?.lair)(S.lairs ||= {})[e.inst.lair]=1; openF(liveEncounter(e)); },
    adventurer: (d,e=CE) => {
      const page = bestPage('shadow');
      if (!page || e?.kind !== 'adventurer' || e.adventurer.theft || !theftOpening(e) ||
          (!e.adventurer.purse&&!e.adventurer.bag.length)) return;
      const r=e.r, circle=Math.min(page.c,r), diff=diffOf(r);
      const bounty=pick(BOUNTIES.filter(b=>b.r===circle && !/^b80[123]/.test(b.id)));
      const skillBonus=10+(page.rare?15:0)-12*(r-circle)+bonus('deft');
      const prizeGood=e.adventurer.bag.find(g=>g.item)||e.adventurer.bag[0];
      const prizeItem=prizeGood?.item|| (prizeGood&&{name:prizeGood.key==='meat'?'Meat':matName(prizeGood.key)});
      const takeCargo=!e.adventurer.purse&&!!prizeGood;
      const theftBonus=skillBonus-(takeCargo?15:0);
      Sneaking.reveal(CONCEAL);
      openF({kind:'adventurer',act:'steal',st:'prompt',ent:e,title:e.name,r,diff,page,kc:circle,
        verb:'Steal',bonus:theftBonus,noHint:true,prize:takeCargo?'prize':'purse',
        prizeGood,prizeItem,
        task:S.tut<2?tutTask():makeTask({tpl:bounty.id,seed:seeded(bounty.id)}),
        oddsLine:`${odds(rv('stealing')+theftBonus,diff,'correct').p}% if correct · one try`});
    },
    rival: (d,e=CE) => { const t = e.r, R = RIVALS[t - 1], v = rival(t); if (v.away > 0) return; const diff = diffOf(t, true), st = d.m !== 'duel', sh = bestPage('shadow'); if (st && !sh) return toast('You own no page from the Book of Shadows'); if (d.m === 'sneak' && !sneak(diff)) return;
      const c = st ? Math.min(sh.c, t) : t, b = pick(BOUNTIES.filter(x => x.r === c && !/^b80[123]/.test(x.id))), bonus2 = st ? 10 + (sh.rare ? 15 : 0) - 12 * Math.max(0, t - sh.c) : 0;
      openF({ kind: 'rival', act: st ? 'steal' : 'duel', st: 'prompt', r: t, diff, ent: e, title: R.name, noHint: true, page: st ? sh : null, verb: st ? 'Steal' : 'Answer', kc: c, bonus: bonus2, task: makeTask({ tpl: b.id, seed: seeded(b.id) }), oddsLine: `${odds(rv(st ? 'stealing' : bestWeapon()) + bonus2, diff, 'correct').p}% if correct · one try` }); },
    boss: () => { const e = CE;if(!e||e.kind!=='boss')return;const denied=bossAccess(e);if(denied)return toast(denied);const cfg=liveEncounter(e),b=cfg.boss;closeCard();openF({...cfg,title:b.name,tasks:n=>b.phases[n%b.phases.length](RNG(rid()))}); },
    dungeon: (d={}) => {
      if(CE?.kind==='stairs'&&(d.floor==null||liveService('stairs')))DP.enter(CE.r,false,Number(d.floor),CE.entrance?.landing,!!d.starter && CE.r===1 && S.firstDay?.stage==='done' && S.met['intro.tamsin'] && !S.seen['intro.optionalCellar']);
    },
    guard: e => DP.fight(e),
    keeper: e => {
      const trial=Dungeons.combatProfile(e).trial;
      const recommended=SliceTrials.recommendedSkill(e.r,trial);
      if(recommended&&rv(bestWeapon())<recommended)
        toast('Aim for '+recommended+' in your main damage skill. Bring armor and healing supplies.');
      return DP.fight(e);
    },
    chest: e => DP.reward(e),
  };

  /* ---------- screens ---------- */
  let firstLevelCueOwner=null;
  function showFirstLevelCue() {
    if(castRuntime?.blocking())return;
    if(sceneOwner!==S || S?.seen?.firstLevelCue!=='pending' || document.hidden ||
        !$('#title').hidden || !$('#sheet').hidden || !$('#enc').hidden ||
        !$('#fight').hidden || !$('#combat-result').hidden)return;
    const badge=$('.hud-level');
    if(!badge || badge.hidden)return;
    const bounds=badge.getBoundingClientRect();
    if(!bounds.width || !bounds.height ||
        !badge.contains(document.elementFromPoint(bounds.x+bounds.width/2,bounds.y+bounds.height/2)))return;
    firstLevelCueOwner=S;
    S.seen.firstLevelCue='shown';
    badge.classList.add('first-level-cue');
    save();
  }
  function renderHud() {
    const hud=$('#hud');
    // Keep the level button mounted so a resource refresh preserves its animation and focus.
    if(!hud.firstElementChild)hud.innerHTML='<div class="hud-row"><div class="hud-id"><b></b></div><div class="hud-resources resource-line" aria-label="Resources"></div><button class="hud-level" data-a="progression" hidden><span></span><span class="hud-level-progress"><i></i></span></button></div>';
    const meter=(id,label,value,max)=>`<div class="hud-resource" data-resource="${id}"><span>${label}</span><span class="hpbar ${id}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.max(0,Math.round(value))}"><i style="width:${Math.max(0,Math.min(100,Math.round(100*value/max)))}%"></i><b>${Math.round(value)} / ${max}</b></span></div>`;
    const p = progressionView();
    const progress = p?.ok ? (p.atCap ? 100 : Math.round(100 * (p.xp-p.levelStartXp) / (p.nextLevelXp-p.levelStartXp))) : 0;
    const badge=hud.querySelector('.hud-level');
    if(firstLevelCueOwner!==S)firstLevelCueOwner=null;
    badge.classList.toggle('first-level-cue',firstLevelCueOwner===S);
    badge.hidden=!p?.ok;
    if(p?.ok){
      badge.setAttribute('aria-label','Character development, level '+p.level+', '+(p.atCap?'at level cap':p.xpToNext+' XP to go'));
      badge.firstElementChild.textContent='Lv '+p.level;
      badge.querySelector('i').style.width=progress+'%';
    }
    renderTrackedHud();
    hud.querySelector('.hud-id b').textContent=S.name||'Brasswake';
    hud.querySelector('.hud-resources').innerHTML=meter('hp','HP',S.hp,maxHp())+
      meter('mana','Mana',S.mana,Progression.maxMana(S))+meter('stamina','Stamina',S.stamina,maxStamina());
    fitPanel();
  }
  const techniqueGroups={swords:'Swords',fencing:'Fencing',archery:'Archery',magery:'Magery',utility:'Utility'};
  let combatUiTick=0,techniqueFilter=null,techniqueSlot=0;
  function combatView(){return typeof Combat!=='undefined'&&Combat.snapshot?Combat.snapshot():null;}
  function renderCombatUI(force=false) {
    const bar=$('#combat-bar'),target=$('#combat-target'),result=$('#combat-result'),context=$('#combat-context');if(!bar)return;
    const now=performance.now();if(!force&&now-combatUiTick<80)return;combatUiTick=now;
    const view=combatView();
    const speakingTheft=!!SB&&view?.actions.some(a=>a.id==='steal')&&Combat.contactIs(SB.speaker);
    bar.classList.toggle('speech-theft',!!speakingTheft);
    const visible=!!view&&sceneUp&&tab==='world'&&$('#title').hidden&&!boatActive()&&!Q&&!DU&&!ODX&&!FI&&!WH&&!BJ&&!PK&&$('#enc').hidden&&$('#sheet').hidden&&($('#say').hidden||speakingTheft)&&$('#coach').hidden;
    const barHidden=!visible||F?.st==='prompt'||!!F?.over;
    if(bar.hidden!==barHidden){bar.hidden=barHidden;fitPanel();}
    const autoResult=!F&&combatAutoResult?.until>now?combatAutoResult:null;
    target.hidden=!visible||!view?.target;
    result.hidden=!visible||!(autoResult||F?.live&&F.st==='after'&&!F.over);
    const mini=$('#minimap'), aboard=boatActive();
    mini.hidden=!sceneUp||tab!=='world'||!$('#title').hidden||!$('#enc').hidden||!$('#fight').hidden||!$('#sheet').hidden||!$('#say').hidden||(aboard&&!['chart','kit','hero','ledger','arrival'].includes(S.prologue.phase));
    mini.querySelector('canvas').hidden=aboard;
    mini.querySelector('.mini-coast').hidden=!aboard;
    if(!view)return;
    for(const [id,value,max] of [['hp',view.resources.hp,view.resources.maxHp],['mana',view.resources.mana,view.resources.maxMana],['stamina',view.resources.stamina,view.resources.maxStamina]]){
      const meter=$(`#hud [data-resource=${id}] .hpbar`);if(meter){const text=Math.round(value)+' / '+max;if(meter.querySelector('b').textContent!==text){meter.querySelector('b').textContent=text;meter.setAttribute('aria-valuenow',Math.max(0,Math.round(value)));meter.setAttribute('aria-valuemax',max);meter.querySelector('i').style.width=Math.max(0,Math.min(100,100*value/max))+'%';}}
    }
    const contextual=view.actions.filter(a=>a.id==='backstab'||a.id==='hide'&&CONCEAL.hidden&&!view.loadout.some(t=>t?.id==='hide'));
    context.hidden=bar.hidden||contextual.length===0&&!rankedBout;
    const concede=rankedBout?'<button class="btn sm quiet" data-a="rankedconcede">Concede bout</button>':'';
    const contextHtml=contextual.map(a=>({...a,name:a.id==='hide'&&CONCEAL.hidden?'Reveal · '+Math.max(0,CONCEAL.steps)+' steps':a.name})).map(a=>`<button class="btn sm quiet" data-a="combatbegin" data-id="${esc(a.id)}" aria-disabled="${!a.ready}" aria-label="${esc(a.name+(a.reason?' · '+a.reason:''))}">${esc(a.name)}</button>`).join('')+concede;if(context.innerHTML!==contextHtml)context.innerHTML=contextHtml;
    const actions=[...view.actions.filter(a=>!['hide','backstab'].includes(a.id)).map(a=>({...a,slot:null})),...view.loadout.map((a,slot)=>a?{...a,slot}:{id:'',name:'Empty',slot})];
    const key=actions.map(a=>a.id+':'+a.name+':'+a.slot).join('|');
    if(bar.dataset.layout!==key){
      bar.dataset.layout=key;
      bar.innerHTML=`<div class="combat-basics">${actions.filter(a=>a.slot===null).map(a=>combatButton(a)).join('')}</div><div class="combat-techniques" aria-label="Four customizable action slots">${actions.filter(a=>a.slot!==null).map(a=>combatButton(a)).join('')}</div><div class="combat-sql-tools" hidden><button type="button" class="combat-sql-control" data-a="combatsql"><span>SQL Boost</span></button><span class="combat-sql-state" role="status"></span><span class="combat-first-cue" role="status" hidden>Attacks repeat. Tap the pressed button to stop. Tap SQL for a check.</span></div>`;
    }
    const sequence=view.sequence;
    const sqlTools=bar.querySelector('.combat-sql-tools'),sqlControl=sqlTools.querySelector('.combat-sql-control');
    const toolsHidden=!sequence.eligible&&!sequence.repeating&&!sequence.guided||!!speakingTheft;
    if(sqlControl.hidden!==sequence.guided){sqlControl.hidden=sequence.guided;fitPanel();}
    if(sqlTools.hidden!==toolsHidden){sqlTools.hidden=toolsHidden;fitPanel();}
    const full=sequence.pips===LiveCombat.BASIC_COMMITMENTS&&sequence.bonusPercent>=sequence.potentialBonus;
    const sqlText=sequence.pending?'SQL':sequence.armed?'Armed':full&&sequence.bonusPercent?'Boosted':'SQL Boost';
    const face=sqlControl.firstElementChild;
    if(face.textContent!==sqlText)face.textContent=sqlText;
    sqlControl.classList.toggle('required',sequence.pending);
    sqlControl.setAttribute('aria-pressed',String(sequence.armed));
    sqlControl.setAttribute('aria-disabled',String(!sequence.pending&&!sequence.armed&&(!sequence.canArm||sequence.retry>0||full)));
    const sqlStatus=sequence.pending?'SQL required':sequence.retry?sequence.retry+' attacks until boost':sequence.armed?'+'+sequence.potentialBonus+'% damage · 5 attacks':'';
    const statusNode=sqlTools.querySelector('.combat-sql-state');
    if(statusNode.textContent!==sqlStatus)statusNode.textContent=sqlStatus;
    sqlTools.querySelector('.combat-first-cue').hidden=!(combatSequenceCue?.owner===S&&combatSequenceCue.until>now);
    sqlControl.setAttribute('aria-label',sequence.pending?'Open required SQL':sequence.armed?'Cancel SQL boost':
      sequence.retry?'SQL boost available after '+sequence.retry+' attacks':'SQL boost');
    const buttons=[...bar.querySelectorAll('.combat-action')];
    actions.forEach((a,index)=>{
      const button=buttons[index];if(!button)return;
      button.inert=!!speakingTheft&&a.id!=='steal';
      const ready=!!a.ready,canApproach=!!a.canApproach;
      const reason=canApproach?'Run into range.':a.id?(a.reason||(!ready?'Recovering.':'')):'Assign an action to this slot.';
      if(a.id.startsWith('basic.'))button.setAttribute('aria-pressed',String(!!a.repeating));
      button.setAttribute('aria-disabled',String(!!a.id&&!a.repeating&&!ready&&!canApproach));
      button.classList.toggle('unavailable',!a.eligible&&!canApproach);
      button.classList.toggle('recovering',!!a.id&&!!a.eligible&&!ready);
      button.title=a.repeating?'Tap again to stop attacking':reason||a.description||a.name;
      const earned=!!a.pipBoost&&a.pipCount>0;
      const percent=earned?sequence.bonusPercent:a.bonusPercent;
      const boost=earned||ready&&percent>0;
      button.classList.toggle('sql-earned',earned);
      if(boost){
        button.dataset.sqlBonus=Number(percent.toFixed(1));
        if(!button.classList.contains('sql-boost-ready'))
          button.style.setProperty('--sql-sheen-delay',-(now%2600)+'ms');
      }else delete button.dataset.sqlBonus;
      button.classList.toggle('sql-boost-ready',boost);
      const pips=button.querySelector('.attack-pips');
      if(pips){
        pips.hidden=sqlTools.hidden;
        pips.classList.toggle('gold',!!a.pipBoost);
        [...pips.children].forEach((pip,i)=>pip.classList.toggle('filled',i<a.pipCount));
      }
      const label=(a.slot!==null?'Slot '+(a.slot+1)+': ':'')+a.name+(a.targetName?' from '+a.targetName:'')+
        (a.sqlRequired?' · SQL required':'')+(pips&&!pips.hidden?' · '+a.pipCount+' of 5 attacks'+(a.pipBoost?' boosted':''):'')+
        (boost?' · +'+percent+'% damage':'')+(a.repeating?' · Tap again to stop':reason?' · '+reason:'');
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
      button.querySelector('.action-recovery i').style.width=(ready?100:a.eligible?Math.round(100*(a.recoveryFraction||0)):0)+'%';
      const meta=button.querySelector('.action-meta'),text=a.id==='steal'?(a.reason||a.targetName):a.id==='hide'&&CONCEAL.hidden?Math.ceil(CONCEAL.steps)+' steps':a.eligible&&!ready?Math.max(.1,a.remaining||view.recovery.remaining).toFixed(1)+'s':a.sqlOffset?(a.sqlCircle===0?'Circle 0 SQL':'+'+a.sqlOffset+' SQL'):a.mana?a.mana+' mana':a.stamina?a.stamina+' stam.':'';
      if(meta.textContent!==text)meta.textContent=text;
    });
    if(!target.hidden){
      const t=view.target;
      const status=Scene.approaching(t.id)?'Running into range…':t.reason||(t.returning?'Returning home':!t.visible?'Behind cover':t.distance.toFixed(1)+' tiles away');
      const ceiling=t.ceiling??Progression.combatCeilings[t.sqlCircle];
      const html=`<b>${esc(t.name||'Selected opponent')}</b><span>${Math.max(0,Math.round(t.hp||0))} / ${t.max||t.maxHp||0} HP</span><small>${esc(status)}</small>${rankedBout?'<small>Ranked dojo bout</small>':ceiling!=null?`<small>Trains skills below ${ceiling}</small>`:''}`;
      if(target.innerHTML!==html)target.innerHTML=html;
    }
    if(!result.hidden){
      const html=autoResult
        ? '<div class="combat-outcome'+(autoResult.gold?' sql-boost-result':'')+'"><b>'+esc(autoResult.verb)+'</b> '+esc(autoResult.note)+'</div>'
        : F.instant
        ? '<div class="combat-outcome heal-outcome"><div><b>'+esc(F.verb||'Healing')+'</b><span>'+esc(F.pline||'')+'</span></div>'+'<button class="btn sm quiet" data-a="livecontinue" aria-label="Dismiss healing result">×</button></div>'
        : '<div class="combat-outcome"><b>'+esc(GRADE_N[F.res?.grade]||F.verb||'Action resolved')+'</b><div class="swings'+(F.guardFeedback?' guard-feedback':'')+'">'+(F.chips||esc(F.pline||''))+'</div><button class="btn sm quiet" data-a="combatdetails">Details</button></div>';
      if(result.innerHTML!==html)result.innerHTML=html;
    }
  }
  function combatIcon(action){
    if(action.id==='hide'||action.id==='steal')return 'book_shadow';
    if(action.id==='recover')return 'book_spell';
    if(action.id==='supply')return action.name==='Draught'?'draught':'bandage';
    const effectIcons={defend:'shield_1',ward:'shield_4',heal:'bandage',slow:'frost',bleed:'dfang',interrupt:'warhorn',disrupt:'bell',precision:'lens',pierce:'w_fencing_3',riposte:'w_fencing_2',lunge:'boots_2',expose:'armor_2',siphon:'leechoil',displace:'boots_3',burst:action.discipline==='magery'?'sigil':'w_'+action.discipline+'_3'};
    return effectIcons[action.effect]||(ART&&ArtData.icons.at[action.icon]?action.icon:null)||({swords:'w_swords_1',fencing:'w_fencing_1',archery:'w_archery_1',magery:'scroll_spell',support:'bandage'}[action.discipline])||'book_arms';
  }
  function combatButton(action, handler = action.id ? 'combatbegin' : 'combatbook', disabled = false){return `<button class="combat-action${action.slot===null?' basic':''}" data-a="${handler}"${disabled?' disabled':''} data-id="${esc(action.id)}"${action.slot!==null?` data-slot="${action.slot}"`:''}>${action.slot!==null?`<span class="action-slot" aria-hidden="true">${action.slot+1}</span>`:''}<span class="action-art" aria-hidden="true">${action.id?ico(combatIcon(action)):'+'}</span><span class="action-label">${esc(action.name)}</span><small class="action-meta"></small>${action.id.startsWith('basic.')?'<span class="attack-pips" aria-hidden="true" hidden>'+('<i></i>'.repeat(5))+'</span>':''}<span class="action-recovery" aria-hidden="true"><i></i></span></button>`;}
  function techniqueBookHTML(view=combatView()) {
    if(!view)return '';
    const locked=view.active||!!F||!!Q||!!DU;
    const currentWeapon=itemById(S.eq.weapon)?.w||null;
    const arms=armsSkill(), group=techniqueFilter || currentWeapon || (rv('magery')>rv(arms)?'magery':arms);
    const entries=view.techniques.filter(t=>t.discipline===group&&t.learned)
      .sort((a,b)=>a.requirement-b.requirement);
    const cards = entries.map(t => {
      const qualification = Techniques.eligibility(S,t.id,{weapon:currentWeapon});
      const progress = Techniques.skillProgress(S,t);
      const requirement = rpgName(t.discipline)+' '+Number(progress.current.toFixed(1))+'/'+progress.required;
      const cost = [t.mana&&t.mana+' mana',t.stamina&&t.stamina+' stamina',t.range&&t.range+' tile range'].filter(Boolean).join(' · ');
      const status = (progress.met ? '' : '<span aria-label="Skill requirement unmet" title="Skill requirement unmet">🔒︎</span>')+(t.equipped >= 0 ? '<span>Slot '+(t.equipped+1)+'</span>' : '');
      const source = t.source?.dojo ? `Dojo ${t.source.dojo}` : 'Technique scroll';
      const drag=!locked&&qualification.ok?` data-tech-drag="${esc(t.id)}"`:'';
      return `<details class="technique-entry${t.equipped>=0?' equipped':''}${progress.met?'':' skill-locked'}" data-technique="${esc(t.id)}"><summary><span${drag}>${ico(combatIcon(t))}</span><b>${esc(t.name)}</b><small class="technique-badges"><span class="technique-requirement">${esc(requirement)}</span>${status}</small></summary><div class="technique-detail"><p>${esc(t.description||'')}</p><small>Requires ${esc(rpgName(t.discipline))} ${t.requirement} · ${source}</small><small>SQL Circle +${t.sqlOffset} against Circle I and above${cost?' · '+esc(cost):''}</small>${qualification.reason?`<p class="technique-status">${esc(qualification.reason)}</p>`:''}<button class="btn sm" data-a="combatequip" data-id="${esc(t.id)}" data-slot="${techniqueSlot}"${locked||!qualification.ok||t.equipped===techniqueSlot?' disabled':''}>${t.equipped>=0?'Move to':'Equip in'} slot ${techniqueSlot+1}</button></div></details>`;
    });
    return `<div class="technique-book"><div class="technique-equipped" aria-label="Customizable action slots">${view.loadout.map((t,slot)=>`<button class="technique-position${slot===techniqueSlot?' selected':''}" data-a="techniqueslot" data-slot="${slot}" data-tech-drop="${slot}"${t?.id&&!locked?` data-tech-drag="${esc(t.id)}" data-tech-from="${slot}"`:''} aria-pressed="${slot===techniqueSlot}"><small>Slot ${slot+1}</small><b>${esc(t?.name||'Empty')}</b></button>`).join('')}</div>
      <div class="technique-filters compact-tabs" role="group" aria-label="Technique groups">${Object.entries(techniqueGroups).map(([id,label])=>`<button data-a="techniquefilter" data-id="${id}" aria-pressed="${group===id}">${label}</button>`).join('')}</div>
      ${locked?'<p class="cap2">Find safety to change slots.</p>':''}
      <div class="technique-entries">${group==='utility'?hideSlotControls(view,locked):cards.join('')||'<p class="cap2">Win Odalys’s guided bout or an optional mixed bout to learn combat techniques.</p>'}</div>
      <button class="btn sm quiet" data-a="combatequip" data-slot="${techniqueSlot}" data-tech-clear${locked||!view.loadout[techniqueSlot]?' disabled':''}>Clear slot ${techniqueSlot+1}</button>
      <details class="technique-supplies"><summary>Combat supplies</summary><div class="row wrap">${['bandage','draught'].map(kind=>`<button class="btn sm quiet" data-a="combatsupply" data-id="${kind}" aria-pressed="${view.supply===kind}"${locked?' disabled':''}>${kind==='bandage'?'Bandage':'Draught'}</button>`).join('')}</div></details></div>`;
  }
  function openTechniqueBook(){const view=combatView();if(!view)return;if(F?.live&&F.st==='after'&&!F.over&&!view.active)Combat.cancel();if(tab==='hero'){skillTab='techniques';render();}else sheet(techniqueBookHTML(),{layout:'character',title:'Action slots'});renderCombatUI(true);}
  function assignTechnique(id,slot) {
    const view=combatView();
    if(!view||!Number.isSafeInteger(slot)||slot<0||slot>3||staleDevice())return;
    const previous=id?view.loadout.findIndex(t=>t?.id===id):-1;
    if(previous<0||previous===slot){
      if(Combat.equip(id,slot)?.ok)openTechniqueBook();
      return;
    }
    if(view.active||F||Q||DU||activePursuit())return toast('Find safety to change action slots.');
    const displaced=view.loadout[slot]?.id||null, options={weapon:itemById(S.eq.weapon)?.w||null};
    const result=farmCommit(()=>{
      Techniques.equip(S,null,previous,options);
      Techniques.equip(S,null,slot,options);
      const into=Techniques.equip(S,id,slot,options);
      if(!into.ok)return into.reason;
      const back=Techniques.equip(S,displaced,previous,options);
      return back.ok||back.reason;
    });
    if(result!==true)return toast(result);
    openTechniqueBook();
  }
  function hideSlotControls(view,locked){
    const assigned=view.loadout.findIndex(t=>t?.id==='hide');
    return `<details class="technique-entry${assigned>=0?' equipped':''}" data-technique="hide"><summary>${ico('book_shadow')}<b>Hide</b><small>${assigned>=0?'Slot '+(assigned+1):''}</small></summary><div class="technique-detail"><p>Use cover to conceal yourself. Practice improves Hiding.</p><button class="btn sm" data-a="combatequip" data-id="hide" data-slot="${techniqueSlot}"${locked||assigned===techniqueSlot?' disabled':''}>Assign to slot ${techniqueSlot+1}</button></div></details>`;
  }

  let skillTab='skills';
  const NAV = [['world', 'Adventure'], ['map', 'Map'], ['settings', 'Settings'], ['bag', 'Bag', 'bag', '◈'], ['hero', 'Skills', 'sword', '⚔'], ['ledger', 'Ledger', 'tome', '❖']];
  function renderNav() {
    const aboard=boatActive(), rescue=aboard&&!Prologue.toolsAvailable(S.prologue), n=$('#nav');
    const target=trackedTasks().selected?.target;
    const trackedTab=target?.kind==='menu'?target.tab:null;
    const key=[S.gn,aboard,rescue,trackedTab];
    if(n.dataset.k===String(key))return;n.dataset.k=key;
    const gear = rescue ? '' : '<button class="settings-gear" data-a="charactersettings" aria-label="Settings" title="Settings"><span class="slot" aria-hidden="true">⚙</span></button>';
    const destinations=NAV.filter(x=>x[2]&&(!rescue||x[0]==='hero'));
    if(!aboard)destinations.splice(destinations.findIndex(x=>x[0]==='ledger'),0,['journal','Journal','jpage','✎']);
    const buttons=destinations.map(([id,label,icon,fallback])=>{
      const name=rescue?'Character menu':label, journal=id==='journal';
      const action=journal?'data-a="journal" aria-haspopup="dialog"':`data-a="${rescue?'charactermenu':'tab'}" data-t="${id}"`;
      const art=ART?(journal?ico(icon):`<img alt="" src="art/i/${icon}.webp">`):`<i>${fallback}</i>`;
      return `<button ${action} aria-label="${name}" title="${name}" class="${S.gn===id?'pulse':''} ${trackedTab===id?'tracked-item':''}"><span class="slot${journal?' journal-icon':''}" aria-hidden="true">${art}</span><span class="nav-name">${name}</span></button>`;
    });
    n.innerHTML = gear + '<div class="nav-destinations">' + buttons.join('') + '</div>';
  }
  function render() {
    $('#app').classList.toggle('prologue',boatActive() && $('#title').hidden);
    if(!boatActive() || !$('#title').hidden) $('#onboard').hidden=true;
    renderHud(); renderNav(); document.querySelectorAll('#nav button').forEach(b => (b.dataset.t === tab || (b.dataset.a==='charactersettings' && tab==='settings')) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const v = $('#view');
    cancelGearDrag();
    if(tab!=='world')invalidateProfessionCommerce();
    if (!v.hidden && v.dataset.screen==='ledger') {
      const input=v.querySelector('#sql');
      if(input){con.sql=input.value;con.start=input.selectionStart;con.end=input.selectionEnd;con.top=input.scrollTop;con.left=input.scrollLeft;con.direction=input.selectionDirection;}
      con.scroll[v.dataset.tab]=(v.querySelector('.battle-question') || v).scrollTop;
      if(tab==='world'){v.replaceChildren();v.classList.remove('battle-workspace');delete v.dataset.screen;}
    }
    const world = tab === 'world'; $('#stage').hidden = !world; $('#view').hidden = world;renderCombatUI(true);
    if (!$('#title').hidden) return;
    updateHouseholdControls(world);
    if(!world||!currentFurnishing())clearFurnishing();
    if (world) { if (boatActive()){boatRender();return;} if (sceneUp) { if(!Q)Scene.resume(); gPlace(); wakeFishing(); } return; }
    Scene.pause();
    const sandbox=tab==='ledger'&&lsub==='sandbox'&&con.editing&&(!boatActive()||S.seen['intro.cargo']);
    const viewKey=tab+lsub+(sandbox?'Edit':'');
    const keep=tab==='ledger' ? con.scroll[viewKey] || 0 : v.dataset.tab===viewKey ? v.scrollTop : 0;
    v.dataset.screen=tab;
    v.innerHTML = '<div class="view-close"><button class="pclose" data-a="tab" data-t="world" aria-label="Close">✕</button></div>' + ({ profession: vProfessionKit, map: vMap, ledger: vLedger, hero: vHero, settings: characterSettingsHTML, bag: vBag }[tab])(); v.dataset.tab = viewKey;
    const view=$('#view');
    if(tab==='ledger'&&lsub==='mastery'&&masteryPage.chart)requestAnimationFrame(renderMasteryTrace);
    if(tab==='bag')highlightTaskItem(view);
    view.classList.toggle('battle-workspace',sandbox);
    view.classList.toggle('sandbox-workspace',sandbox);
    if(sandbox){
      const header=view.querySelector('.view-close');
      header.classList.add('sandbox-header');
      const title=document.createElement('h1');
      title.textContent='SQL Sandbox';
      header.prepend(title);
      const toolbar=document.createElement('div');
      toolbar.classList.add('sandbox-actions');
      const help=document.createElement('button');
      help.type='button';help.className='btn quiet sm';help.dataset.a='sandboxhelp';help.textContent='Help';
      toolbar.append(view.querySelector('[data-a=sandboxatlas]'),view.querySelector('[data-a=conreset]'),help);
      title.after(toolbar);
      view.querySelector('.place').remove();
      view.querySelector('.seg').remove();
      view.querySelector('.editor .keys').remove();
      view.querySelector('[data-a=conedit]').remove();
      header.remove();
      mountQueryWorkspace(view);
      view.prepend(header);
      const input=view.querySelector('#sql');
      input.value=con.sql;
      input.setSelectionRange(con.start,con.end,con.direction);
      input.scrollTop=con.top||0;input.scrollLeft=con.left||0;
      kbDraw();hlSync();
    }
    (v.querySelector('.battle-question') || v).scrollTop=keep;
    if(boatActive()){
      const note={map:'That white boat is us. When you go ashore, the map will fill in as you walk.',bag:'Your Bag shows what you’re wearing. Tap any item for details. Gold stays here in the Bag.',hero:'Tap your level badge to open Character development and spend points. Once you learn a technique, equip it in one of four slots under Techniques.',ledger:S.seen['intro.cargo']?'Try queries in the Sandbox or return to an explanation under Lessons.':'That book’s yours too. You can keep notes in it.'}[tab];
      if(note&&!sandbox){
        const reader=conversationMarkup(Scene.find(e=>e.shipPerson==='tamsin'),{body:`<p class="say-text">${esc(note)}</p>`});
        v.querySelector('.view-close').insertAdjacentHTML('afterend',`<aside class="boat-tool-note">${reader}</aside>`);
      }
      unCoach();
    }else if(tab==='map'&&DG)unCoach();else coach({ map: 'map', ledger: 'ledger' }[tab]); if (S.gn && S.gn === tab) { S.gn = 0; save(); renderNav(); }
  }
  function restoreFishingSurvey(){
    const since=Number.isSafeInteger(A.at)?A.at:0;
    return WorldExpansionSave.migrateFishing(A.worlds[A.world],S,A.cur,A.world,
      Scene.waterProfileAt,Scene.validFishingMigrationStance,Math.max(now(),since));
  }
  function restoreAccountScene(restoreHomes) {
    sceneOwner = null;
    if(boatActive()){Scene.enterShip(S,S.prologue.phase,S.prologue.pos);sceneOwner=S;return;}
    const homesMoved = restoreHomes && homesUp(), saved = S.pos;
    CMap.restore();
    const fishingMoved=restoreFishingSurvey();
    const activeCast=fishingMoved&&FishingCast.get(S,A.world);
    const castStance=activeCast?.context?.stance;
    let position=saved;
    if(castStance&&!S.dungeon&&!S.interior){
      const boat=PersonalBoats.active(S,A.world);
      if(boat&&boat.id===activeCast.context.boatId){
        [boat.x,boat.y]=castStance;delete boat.land;
        position=castStance;
      }else if(!boat&&activeCast.context.access==='shore'){
        position=castStance;
      }
    }
    const direction=(position||S.tut)?S.region:'dock';
    const boatsMoved=Scene.load(position,direction,true);
    CMap.moved(...Scene.pos());
    const errandsMoved = WorldProgress.reconcileErrands(S, Scene.sites());
    S.region = Scene.region();
    S.been[S.region] = 1;
    if (saved) S.pos = Scene.pos();
    if (S.dungeon) { S.interior=null; DP.restore(); }
    else if(S.interior && !Scene.restoreVenue(S.interior)) S.interior=null;
    sceneOwner = S;
    surfaceBodies();
    if (S.path && (fishingMoved || boatsMoved || homesMoved || errandsMoved || (saved && (saved[0] !== S.pos[0] || saved[1] !== S.pos[1])))) save();
  }
  function restoreEntryScene() {
    if (!sceneUp) { Scene.init($('#stage'), HOST); sceneUp=true; }
    if (resetSceneForEntry) { Scene.resetWorld(); resetSceneForEntry=false; }
    Scene.showBlocked(S.showb);
    applyGifts();
    restoreAccountScene(true);
    if (gOn()) {
      if (!S.firstDay && S.gd<=4 && !S.gk) { const day=FirstDay.begin(S); day.stage=S.gd===4?'hunt':'dojo'; day.dojoReturn=S.gd===4; save(); }
      const earlyDockStep = S.gd < gix('odalys');
      if (earlyDockStep) { S.gd = gix('odalys'); save(); }
      gEnter(true);
    }
    if (!$('#title').hidden) Scene.pause();
  }

  const ART = typeof ArtData !== 'undefined', LOOK0 = { warrior: 0, thief: 2, mage: 4, crafter: 6 };
  let portraitId=0;
  // Some original picture IDs belong to more than one speaker.
  const illustratedSpeakers=new Set([
    'Abbot Fenwright','Ambrose Tull','Ash Mott','Aurel Dunn',
    'Bly Hobb','Bo Kettering','Bram Tull','Brannoch Reeve',
    'Brick Dorran','Britta Lund','Bryn Okoro','Calla Vane',
    'Cass Ferrow','Clara Penn','Corwin Dale','Davy Pruitt',
    'Dregan Vosk','Dunstan Cole','Edmund Sallow','Fen Abbot',
    'Granny Wick','Gus Harrow','Hesper Coyle',
    'Hob Sedge','Hob Wheatley','Ilse Fenn','Ilva Thorne',
    'Ines Marlowe','Ivo Strand','Jessamy Crane','Jory Long',
    'Kit Spindle','Lady Oriel Vant','Lavinia Stroud','Lew Cattail',
    'Lorne Vey','Lune Farrow','Maren Holt','Marrow Pike',
    'Master Ilgrave','Maud Tallow','Ness Corrigan','Nym Sable',
    'Odalys Brine','Old Pell Marrow','Orrin Dusk','Oswin Gale',
    'Pell Rushing','Percy Nib','Petra Voss','Pim Underhill',
    'Pip Lowell','Polly Fairweather','Reid Wagner','Rosa Benn','Scrivener Hale Quarto',
    'Sefa Lund','Sela Marrow','Signe Vale','Silla Grey',
    'Sister Calloway','Sorrel Ashby','Tad Mossop','Tam Osk',
    'Tamsin','Tessaly Roe','The Archivist Under','Tilde Rask',
    'Tobin Ash','Wex Carrow','Ysolt Karn',
  ]);
  function portraitHTML(entity,className=''){
    if(!entity)return '';
    if(ART && illustratedSpeakers.has(entity.name)){
      const slug=entity.name.toLowerCase().replaceAll(' ','-');
      return paintedSpeaker('named/'+slug,className);
    }
    const look=ART&&(entity.npcLook||NpcAppearance.describe(entity));
    if(look){
      const id='character-portrait-'+ ++portraitId;
      queueMicrotask(async()=>{
        const image=document.getElementById(id);
        if(!image)return;
        const url=await Scene.humanPortrait(look);
        if(image.isConnected&&url)image.src=url;
      });
      return `<img class="${className}" id="${id}" alt="" data-painted-portrait>`;
    }
    const url=Scene.portrait(entity);
    return url?`<img class="${className}" alt="" src="${url}">`:'';
  }
  const WSTART = { warrior: 'swords', thief: 'fencing', mage: 'magery', crafter: 'swords' };
  /* ---------- title, character creation, cold open ---------- */
  let CR = null, DELETE = null;
  const tbg = n => ART ? ` style="background-image:url(art/t/${n}.jpg)"` : '';
  function showTitle(html, cls) { cancelEntry(); const t = $('#title'); t.hidden = false; t.className = cls || ''; t.innerHTML = html; if (sceneUp) Scene.pause(); }
  function hideTitle() { stopCreationPreview(); $('#title').hidden = true; $('#title').innerHTML = ''; if (sceneUp && tab === 'world' && !Q) Scene.resume(); }
  function title() {
    if(PracticeBoot.active)return practicePicker();
    if (loadError) {
      showTitle('<div class="tt-box"><h1>Save needs recovery</h1><p>Brasswake could not read the save on this device. The stored copy is still available.</p><button class="tt-btn" data-a="resetbackup">Back up stored save</button><button class="tt-btn quiet" data-a="import">Load a v10 backup</button><button class="tt-btn quiet" data-a="practicemenu" data-document-navigation>Developer mode</button></div>');
      return;
    }
    const scrollTop = $('#title [data-world-picker]')?.scrollTop || 0;
    DELETE=null;
    stopCreationPreview(); CR=null;
    const tot = c => Math.round(Object.values(c.sk || {}).reduce((a,b)=>a+b,0)), any=A.slots.some(Boolean);
    const emptyMain=A.main<0 ? A.slots.findIndex(c=>!c) : -1;
    const row=(c,i)=>{
      const main=i===A.main||i===emptyMain;
      const role=main?'Main character':'Supporting character';
      const slotClass=main?'world-slot-main':'world-slot-support';
      if(!c)return `<button class="tt-btn quiet ${slotClass}" data-a="newslot" data-i="${i}"${A.main<0&&i!==emptyMain?' disabled':''}><span class="world-slot-label">${role}</span>New character<small>${i===emptyMain?'Follow the Trials story':A.main<0?'Create your main character first':'Explore, learn and build in this world'}</small></button>`;
      const p=PATHS.find(x=>x.id===c.path);
      return `<button class="tt-btn ${slotClass}${i===A.cur?'':' quiet'}" data-a="playslot" data-i="${i}"><span class="world-slot-label">${role}</span>${esc(c.prologue&&!c.prologue.named&&c.prologue.phase!=='done'?'New arrival':c.name)}<small>${p?p.name:''} · skills ${tot(c)}${c.boss&&Object.keys(c.boss).length?' · '+Object.keys(c.boss).length+' of 8 marks':''}</small></button>`;
    };
    showTitle(`<div class="tt-art"${tbg('J01')}></div><div class="tt-box tt-slots" data-world-picker><h1>Brasswake</h1><div class="world-tabs" role="group" aria-label="Worlds">${A.worlds.map((w,i)=>`<button class="btn${i===A.world?' solid':' quiet'}" data-a="worldpick" data-i="${i}" aria-pressed="${i===A.world}">World ${i+1}<small>${w.slots.filter(Boolean).length} / ${NSLOT}</small></button>`).join('')}</div><div id="picker-load" class="picker-load"><progress aria-label="World loading progress" max="100" hidden></progress><span role="status"></span><button class="btn quiet" data-a="retryentry" hidden>Try again</button></div><p class="world-summary">World ${A.world+1} · The same lands, with a separate story and saves.</p>${A.slots.map(row).join('')}<button class="tt-btn quiet" data-a="practicemenu" data-document-navigation>Developer mode</button>${any?'<button class="tt-link" data-a="delpick">Delete a character</button>':''}<button class="tt-link" data-a="delworld">Delete this world</button><p class="tt-note">Characters in this world share houses, storage, named finds and learned commands. Each keeps their own bank. Your other worlds keep everything separate.</p>${savePanel()}${Offline.html()}</div>`,'world-picker');
    if (scrollTop) $('#title [data-world-picker]').scrollTop = scrollTop;
  }
  function returnCharacters(){ if(PracticeBoot.active)return location.replace(PracticeBoot.url()); if(ODX)closeLessonSpar(false,true); save(); PL=null;Scene.ghost(null);const placement=$('#placebar');if(placement)placement.remove(); closeSheet(); closeSay(); tab='world'; title(); render(); }
  function selectWorld(index){
    DELETE=null;
    if(!Number.isInteger(index) || index<0 || index>=CharacterWorlds.count)return;
    if(index===A.world){if(!entry&&!worldWarmup)warmSelectedWorld();return;}
    cancelEntry();
    const rider=farmRider();if(rider)rider.rider=null;
    save(); discardEncounter(); closeSheet(); closeSay(); CharacterWorlds.select(A,index); loadCur(); cmdBackfill();learningBackfill();
    sceneOwner=null;
    if(sceneUp)Scene.resetWorld();
    Q=null; F=null; DG=null; CE=null; tab='world'; sel=S.region;
    $('#enc').hidden=true; $('#fight').hidden=true; $('#nav').hidden=false;
    save(); title();
    warmSelectedWorld();
  }
  let selectedPractice = null;
  function practicePicker(message = '') {
    selectedPractice = null;
    $('#practice-bar').hidden = true;
    $('#app').classList.remove('practice-running');
    const groups = PracticeScenarios.groups.map(group => `<details class="practice-group"${group===PracticeScenarios.groups[0]?' open':''}><summary>${esc(group.label)}</summary><div>${group.scenarios.map(item =>
      `<button type="button" class="btn quiet" data-a="practicechoose" data-id="${esc(item.id)}">${esc(item.label)}</button>`).join('')}</div></details>`).join('');
    showTitle(`<div class="tt-art"${tbg('J01')}></div><div class="tt-box tt-slots practice-picker">
      <header><h1>Developer mode</h1><p>Try an activity with a temporary character. Progress clears when you leave.</p></header>
      ${message?`<p role="status">${esc(message)}</p>`:''}
      <label for="practice-filter">Find an activity</label><input id="practice-filter" type="search" autocomplete="off">
      <p data-practice-empty hidden>No matching activities.</p>${groups}
      <button type="button" class="btn quiet" data-a="practiceexit" data-document-navigation>Exit to title</button></div>`, 'world-picker');
  }
  function practiceDetails(id) {
    selectedPractice = PracticeScenarios.groups.flatMap(group => group.scenarios).find(item => item.id===id);
    if (!selectedPractice) return practicePicker();
    const fields = (selectedPractice.options || []).map(option =>
      `<label>${esc(option.label)}<select name="${esc(option.id)}">${option.choices.map(choice =>
        `<option value="${esc(choice.id)}">${esc(choice.label)}</option>`).join('')}</select></label>`).join('');
    showTitle(`<div class="tt-art"${tbg('J01')}></div><div class="tt-box tt-slots practice-picker">
      <header><h1>${esc(selectedPractice.label)}</h1>${selectedPractice.description?`<p>${esc(selectedPractice.description)}</p>`:''}</header>
      <form id="practice-options">${fields}<div class="practice-form-actions">
      <button type="button" class="btn quiet" data-a="practiceselect">Back</button>
      <button type="submit" class="btn solid" data-document-navigation>Start practice</button></div></form></div>`, 'world-picker');
    const heading = $('#title h1');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
  function filterPractice(text) {
    const query = text.toLowerCase().trim();
    let matches = 0;
    for (const group of document.querySelectorAll('.practice-group')) {
      const inGroup = group.querySelector('summary').textContent.toLowerCase().includes(query);
      for (const button of group.querySelectorAll('button')) {
        button.hidden = !inGroup && !button.textContent.toLowerCase().includes(query);
        if (!button.hidden) matches++;
      }
      group.hidden = !group.querySelector('button:not([hidden])');
      if (query && !group.hidden) group.open = true;
    }
    $('[data-practice-empty]').hidden = !!matches;
  }
  const practiceScenarioHelpers = () => ({
    act: (action, data = {}) => ACT[action]?.(data),
    interact: entity => HOST.interact(entity),
    shore: (target, options) => HOST.boatCast(target,options),
    gear: (weapon, tier = 1) => makeItem('common',tier,'weapon',weapon,{source:'starter'}),
    combat: (entity, theft = false) => theft ? Combat.selectContact(entity) : Combat.selectTarget(entity),
    hall: region => Scene.enterHall(region,hallFill(region))
  });
  function practiceContext() {
    return {id:practiceRoute.id,options:practiceRoute.options,account:A,actor:S,scene:Scene,helpers:practiceScenarioHelpers()};
  }
  function preparePractice() {
    A.cur = A.main = 0;
    A.slots[0] = fresh();
    loadCur();
    PracticeScenarios.prepare(practiceContext());
    A.slots[0] = slotOut(S);
  }
  function enterPractice() {
    enterPreparedScene(async () => {
      if (PracticeBoot.departed()) return;
      hideTitle();
      const bar = $('#practice-bar');
      bar.querySelector('[data-practice-label]').textContent = practiceRoute.scenario.label;
      bar.hidden = false;
      $('#app').classList.add('practice-running');
      render();
      save();
      try { await PracticeScenarios.enter?.(practiceContext()); }
      catch (error) {
        if (!PracticeBoot.departed()) practicePicker('Could not start this activity. Choose it again to retry.');
        console.error(error);
      }
    });
  }
  function delPick() { showTitle(`<div class="tt-art"${tbg('J01')}></div><div class="tt-box tt-slots"><h1>Delete who?</h1>${A.slots.map((c, i) => c ? `<button class="tt-btn quiet" data-a="delslot" data-i="${i}">${esc(c.name)}<small>${i === A.main ? 'Main: the Trials start over with your next new character' : 'Supporting'}</small></button>` : '').join('')}<button class="tt-btn" data-a="totitle">Back</button></div>`); }
  function deletionStart(kind,index){
    save();DELETE=DeletionRules.begin(A,kind,index);if(!DELETE)return;
    const name=kind==='world'?'World '+(A.world+1):DELETE.phrase;
    const detail=kind==='world'?`This deletes all ${A.slots.filter(Boolean).length} characters in this world, their banks, horses, houses, shared storage, discoveries and learned commands. Your other worlds stay safe. The empty world slot can be used again.`:`This deletes ${name}, their skills, bag, bank and horse. Shared houses and storage stay. ${A.main===index?'Your next new character becomes the main character; existing supporting characters keep their role.':''}`;
    showTitle(`<div class="tt-art"${tbg('J01')}></div><div class="tt-box tt-slots"><h1>Delete ${esc(name)}?</h1><p class="tt-sub">${esc(detail)}</p><p>This cannot be undone. Back up your save first if you want a copy.</p><button class="tt-btn quiet" data-a="backup">Back up save</button><button class="tt-btn" data-a="deleteverify">Continue to verification</button><button class="tt-btn quiet" data-a="totitle">Cancel</button></div>`);
  }
  function deletionVerify(){
    DELETE=DeletionRules.advance(DELETE,A);if(!DELETE){title();return toast('The selection changed. Start deletion again.');}
    const world = DELETE.kind === 'world';
    const art = world ? '' : `<div class="tt-art"${tbg('J01')}></div>`;
    const entry = '<label for="delete-phrase">Confirmation</label><input id="delete-phrase" type="text" aria-describedby="delete-status" autocomplete="off" autocapitalize="off" spellcheck="false"><p id="delete-status" role="status"></p>';
    showTitle(`${art}<div class="tt-box tt-slots"><h1>Final verification</h1><p class="tt-sub">Type <b>${esc(DELETE.phrase)}</b> exactly to confirm this deletion.</p>${world ? '<div class="delete-entry">'+entry+'</div>' : entry}<button class="tt-btn danger" data-a="deletecommit">Permanently delete ${world?'world':'character'}</button><button class="tt-btn quiet" data-a="totitle">Cancel</button></div>`, world?'world-delete-verify':'');
    if (world) {
      const title = $('#title');
      title.style.removeProperty('--delete-keyboard-inset');
      title.scrollTop = 0;
    }
  }
  function deletionCommit(){
    const ticket=DELETE,phrase=$('#delete-phrase')?.value;
    if(!DeletionRules.valid(ticket,A)){title();return toast('The selection changed. Nothing was deleted.');}
    if(ticket.stage!==2||String(phrase||'').trim()!==ticket.phrase){const status=$('#delete-status');if(status)status.textContent='The confirmation does not match. Nothing was deleted.';return;}
    const selected=ticket.kind==='world'||A.cur===ticket.index;
    if(selected){discardEncounter();sceneOwner=null;}
    const deletedUid=ticket.kind==='character'?A.slots[ticket.index]?.uid:null;
    if(!DeletionRules.commit(ticket,A,phrase,CharacterWorlds.freshWorld))return;
    if(deletedUid){
      const world=A.worlds[A.world], farm=world.farm;
      if(world.advancementOrders){delete world.advancementOrders.active[deletedUid];delete world.advancementOrders.ready[deletedUid];}
      for(const animal of Object.values(farm?.stable.animals||{}))if(animal.rider===deletedUid)animal.rider=null;
      for(const sight of Object.values(farm?.sightings||{}))if(sight.attempt?.owner===deletedUid)delete sight.attempt;
    }
    deletionEpoch++;
    DELETE=null;
    // Commit the tombstone locally before any scene construction can fail.
    save();void flushDeletion();
    if(selected){resetSceneForEntry=true;loadCur();DG=null;Q=null;F=null;CE=null;tab='world';closeSheet();closeSay();$('#enc').hidden=true;$('#fight').hidden=true;$('#nav').hidden=false;if(sceneUp)restoreEntryScene();}
    save();title();render();
  }
  function playSlot(i) {
    if(!A.slots[i]||entry?.working)return;
    cancelEntry();
    if(i!==A.cur){
      const rider=farmRider();if(rider)rider.rider=null;
      save();
      discardEncounter();
      A.cur=i;
      loadCur();
      DG=null;Q=null;F=null;CE=null;
      S.pos=S.pos||null;
      $('#nav').hidden=false;
      tab='world';sel=S.region;
      save();
    }
    enterPreparedScene(()=>{hideTitle();render();});
  }
  let creationFrame=0;
  function stopCreationPreview(){cancelAnimationFrame(creationFrame);creationFrame=0;}
  function creationAppearance(){const L=CR.app;return {build:L.build,combo:L.body*5+(CR.path==='mage'?2:1),skin:L.skin,skinTone:PaintedCharacterView.skinTone(L.skinTone,L.skin),hair:L.body?9:5,hairstyle:L.hairstyle,hc:HAIRC[L.hc],beard:-1,hat:-1,cloth:null,metal:null,wpn:-1,wkind:'',shield:-1,style:'swing'};}
  function startCreationPreview(){
    stopCreationPreview();
    let key,look,painted=false,started=0,lastAttempt=0;
    const paint=t=>{
      const canvas=$('#cr-preview'),status=$('#cr-preview-status');
      if(!CR||!canvas||$('#title').hidden)return;
      const next=JSON.stringify([CR.app,CR.direction,CR.moving]);
      if(next!==key){
        key=next;look=creationAppearance();painted=false;started=t;lastAttempt=0;
        canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
        status.hidden=false;
        status.textContent='Loading preview…';
      }
      const elapsed=t-started;
      if(!painted&&elapsed>=8000){
        if(!status.hidden&&status.textContent!=='Preview unavailable')status.textContent='Preview unavailable';
      }else if(CR.moving||!painted&&t-lastAttempt>=250){
        lastAttempt=t;
        const result=Scene.previewHuman(canvas,look,CR.direction||0,CR.moving?t:null,elapsed>=2000);
        if(result){
          painted=result==='ready';
          status.hidden=true;
        }
      }
      creationFrame=requestAnimationFrame(paint);
    };
    creationFrame=requestAnimationFrame(paint);
  }
  function creationDetails() {
    stopCreationPreview();
    const role=A.main<0||!A.slots[A.main]?'Main character':'Supporting character';
    showTitle(`<div class="cr cr-details" data-creation-step="details">
      <p class="eyebrow">World ${A.world+1} · ${role}</p>
      <h2 tabindex="-1">New character</h2>
      <label class="cr-name"><span>Name</span><input id="cr-name" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(CR.name)}"></label>
      <div class="cr-paths" role="group" aria-label="Class">${PATHS.map(p=>`<button class="cr-path" data-a="pick" data-id="${p.id}" aria-pressed="${CR.path===p.id}">${p.name}</button>`).join('')}</div>
      <div class="row end"><button class="btn quiet" data-a="totitle">Back</button><button class="btn solid" data-a="crnext"${Prologue.cleanName(CR.name)&&CR.path?'':' disabled'}>Next</button></div>
    </div>`,'creating');
    $('#title').scrollTop=0;
    $('.cr h2').focus({preventScroll:true});
  }
  function updateCreationNext() {
    $('[data-a=crnext]').disabled=!CR.path||!Prologue.cleanName(CR.name);
  }
  function creationAppearanceScreen() {
    const L=CR.app;
    L.hairstyle=PaintedTwoBody.hairstyle(L.body,L.hairstyle);
    L.skinTone=PaintedCharacterView.skinTone(L.skinTone,L.skin);
    const select=(key,label,choices)=>`<label><span>${label}</span><select data-create="${key}">${choices.map(([v,n])=>`<option value="${v}"${L[key]===v?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
    showTitle(`<div class="cr" data-creation-step="appearance">
      <h2 tabindex="-1">Your appearance</h2>
      <div class="cr-body cr-controls">${select('body','Body',[[0,'Male'],[1,'Female']])}</div>
      <div class="cr-appearance">
        <div class="cr-preview">
          <canvas id="cr-preview" width="360" height="360" aria-label="Your moving character preview"></canvas>
          <p id="cr-preview-status" role="status">Loading preview…</p>
          <div class="row"><button class="btn sm quiet" data-a="crturn" data-dir="-1" aria-label="Turn left">↶</button><button class="btn sm quiet" data-a="crwalk" aria-pressed="${!!CR.moving}">${CR.moving?'Stand':'Walk'}</button><button class="btn sm quiet" data-a="crturn" data-dir="1" aria-label="Turn right">↷</button></div>
        </div>
        <div class="cr-controls">${select('skinTone','Skin tone',PaintedCharacterView.skinTones)}${select('hairstyle','Hair style',PaintedTwoBody.hairstyles(L.body))}${select('hc','Hair color',HAIRCN.map((n,i)=>[i,n]))}</div>
      </div>
      <div class="row end"><button class="btn quiet" data-a="crback">Back</button><button class="btn solid" data-a="begin">Begin</button></div>
    </div>`,'creating');
    startCreationPreview();
  }
  function boatActive() {return !!(S && S.path && S.gd<0 && S.tut===0 && Prologue.active(S.prologue));}
  function coldOpen() {hideTitle();boatRender();}
  function boatRender(error) {
    if(startupPending || !boatActive() || !$('#title').hidden)return;
    const panel=$('#onboard'),p=S.prologue,free=['walk','arrival'].includes(p.phase);
    if (Q?.kind === 'cargo') { panel.hidden = true; return; }
    const tool = Prologue.toolFor[p.phase];
    $('#app').classList.add('prologue');panel.hidden=false;$('#nav').hidden=false;renderNav();
    document.querySelector('[data-guide-control]')?.removeAttribute('data-guide-control');
    if (tool && !p.tools.includes(tool)) {
      const target = tool === 'map' ? $('#minimap') : $('#nav [data-t="'+tool+'"]');
      if (target) target.dataset.guideControl = tool;
    }
    const coast=$('#minimap .mini-coast');
    if(!coast.firstElementChild)coast.innerHTML=boatChart();
    coast.hidden=false;$('#minimap canvas').hidden=true;
    if(!sceneUp){panel.classList.remove('boat-dialogue','boat-hint');panel.innerHTML='<p>'+esc(engineErr||'The Marigold is coming into view…')+'</p><button class="btn" data-a="reset">Return to characters</button>';return;}
    Scene.enterShip(S,p.phase,p.pos);sceneOwner=S;Scene.FX.lock(!free);Scene.resume();
    const beat=Prologue.beat(p,S.name,S.path), spoken=!free&&p.phase!=='rescue';
    panel.classList.toggle('boat-hint',free);panel.classList.toggle('boat-dialogue',spoken);panel.dataset.phase=p.phase;
    const deckReply=p.phase==='decktalk'&&S.seen['intro.deckReply'];
    const spokenText=deckReply?deckReply+'\n\n“We’ve got a few days before we land, so I’ll show you around the ship and get you sorted out with some things. You came aboard with nothing but the clothes you were wearing.”':beat.text;
    const instruction=beat.instruction?'<p class="cap2 boat-instruction">'+esc(beat.instruction)+'</p>':'';
    const paragraphs=FirstDay.dialogue(spokenText).map(t=>`<p class="boat-paragraph${spoken?' say-text':''}">${esc(t)}</p>`).join('');
    if(spoken){
      const knownName=p.named&&Prologue.cleanName(S.name);
      const reply={name:{t:knownName?`“${knownName}.”`:'Tell Tamsin',a:'boatname'},home:{t:`“${Prologue.home(p)}.”`,a:'boathome'},
        recognition:{t:'“Yes, that’s me.”',a:'boatnext',d:{step:'continue'}},
        question:{t:`“I was in ${Prologue.home(p)} yesterday.”`,a:'boatnext',d:{step:'remember'}},
        where:{t:'Get to your feet',a:'boatnext',d:{step:'continue'}},
        decktalk:{t:'Let Tamsin show you around',a:'boatnext',d:{step:'rest'}},
        cargo:{t:'Help with the rope',a:'boatmanifest'}}[p.phase];
      const response=tool?{t:'Continue',a:'boatnext',d:{step:'continue'},off:!p.tools.includes(tool)}:reply;
      const nameField=p.phase==='name'&&!knownName?`<label class="boat-name">Your name<input id="boat-name" maxlength="16" autocomplete="off" autocapitalize="words" value="${esc(S.name)}"></label>`:'';
      const options=p.phase==='decktalk'&&!deckReply?
        [{t:'Better. Thank you for pulling me out.',a:'boatfeeling',d:{feeling:'better'}},{t:'Still a bit shaky.',a:'boatfeeling',d:{feeling:'shaky'}}].map(optHTML).join(''):optHTML(response);
      const notice=error?`<p class="boat-error" role="alert">${esc(error)}</p>`:'';
      panel.innerHTML=conversationMarkup(Scene.find(e=>e.shipPerson==='tamsin'),{
        bodyId:'boat-dialogue-text',
        body:paragraphs+instruction,
        footer:`<footer class="boat-replies">${notice}<div class="opts boat-actions">${nameField}${options}</div><div class="boat-menu"><button data-a="skipguide">Skip the intro and guided start</button></div></footer>`
      });
    }else{
      panel.innerHTML=`<div class="boat-content"><p class="eyebrow">${esc(beat.title)}</p>${paragraphs}${instruction}</div>${free?'':'<div class="boat-actions"><button class="btn quiet" data-a="boatskiprescue">Continue after the rescue</button></div>'}`;
    }
    const name=$('#boat-name');if(name)name.addEventListener('keydown',e=>{if(e.key==='Enter')boatName();});
    fitPanel();
  }
  function characterMenu() {
    if(!boatActive())return ACT.tab({t:'hero'});
    save();
    if(PracticeBoot.active)return sheet('<h2>Character menu</h2><button class="btn" data-a="closesheet">Continue playing</button>');
    sheet(`<h2>Character menu</h2><p class="cap2">Your arrival resumes where you leave it. Progress saves automatically on this device.</p>${savePanel()}<div class="row end">${Prologue.toolsAvailable(S.prologue)?'<button class="btn" data-a="tab" data-t="hero">Equipment and skills</button>':''}<button class="btn quiet" data-a="boatmenu">Return to characters</button><button class="btn solid" data-a="closesheet">Continue playing</button></div>`);
  }
  function boatFeeling(feeling) {
    if(!boatActive()||S.prologue.phase!=='decktalk'||S.seen['intro.deckReply'])return;
    S.seen['intro.deckReply']=feeling==='better'?'“Anyone would have done it. I just happened to be closest to the rail.”':'“That’s not surprising. Take it slowly. Nobody’s going to rush you.”';
    save();boatRender();
  }
  function boatAdvance(action,input) {if(!boatActive())return;S.prologue=Prologue.advance(S.prologue,action,input);save();boatRender();}
  function boatManifest() {
    if (!boatActive() || S.prologue.phase !== 'cargo') return;
    const owner = S;
    openCargoLesson(() => {
      if (S === owner && boatActive() && S.prologue.phase === 'cargo' && S.seen['intro.cargo']) {
        boatAdvance('acknowledged');
      }
    });
  }
  function boatName(){const name=Prologue.cleanName($('#boat-name')?.value??S.name);if(!name)return boatRender('Tell Tamsin what to call you.');S.name=name;boatAdvance('named',name);renderHud();}
  function boatLand(skip) {
    if(entry||!boatActive()||!skip&&S.prologue.phase!=='arrival')return;
    save();
    $('#onboard').hidden=true;$('#onboard').innerHTML='';$('#app').classList.remove('prologue');$('#nav').classList.remove('boat-menu-only');$('#nav').hidden=false;closeSay();Scene.FX.inset(0);Scene.pause();
    enterPreparedScene(()=>{
      S.prologue=skip?Prologue.skip(S.prologue):Prologue.advance(S.prologue,'land');
      sceneOwner=S;S.pos=Scene.pos();CMap.moved(...S.pos);HOST._k=null;
      if(skip)gSkip();else{S.gd=gix('odalys'); FirstDay.begin(S).stage='dojo'; save();gEnter();render();}
    },()=>{
      // Keep autosaves on the ship checkpoint until the dock is ready.
      sceneOwner=null;
      homesUp();
      Scene.load(null,'dock');
      restoreFishingSurvey();
    });
  }
  function boatTalk(e) {
    if(e.shipPerson==='tamsin'){
      if(S.prologue.phase==='walk'){if(!Prologue.canStartDeckTalk(S.prologue))return dlg(e,'“Take a few steps first. I want to know you can stand without falling over.”',[bye]);return boatAdvance('spoke');}
      return dlg(e,'“Cross the gangplank. I’ll meet you on the pier.”',[bye]);
    }
    if(e.shipPerson==='captain'){
      const first=!S.met['intro.bram'];
      if(first){S.met['intro.bram']=1;save();}
      return dlg(e,first?'“Bram Tull. I captain the Marigold. We trade along this coast, so I can get you to Tallyport. Your home is well beyond our run. Get your strength back first. You’ve had enough trouble for one day.”':'“Eat something and get some sleep. Tamsin will let me know if you need anything.”',[bye]);
    }
    dlg(e,'“Mind the wet patch by the hatch. I’ve gone over on it twice this week.”',[bye]);
  }
  function boatCargo(e){sheet(`<p class="eyebrow">Aboard the Marigold</p><h2>${esc(e.name)}</h2><p>The crate is lashed to the deck for the crossing.</p><button class="btn solid" data-a="closesheet">Close</button>`);}
  const wait = () => `<p class="loading">${engineErr ? esc(engineErr) : 'The Ledger is opening…'}</p>`;

  function vDungeonMap() {
    return CMap.dungeon(Scene.dungeonChart(),DP.current(),Scene.pos(),Dungeons.get(DG.r),objective());
  }
  const CMap = CartographyScreen.create({
    state: () => S, account: () => A, scene: Scene, region, esc, sheet, save:()=>!!S?.path&&save(), toast, render,
    world: () => { tab = 'world'; render(); }, close: closeSheet, homes: () => S.homes || [],
    huntProfile: () => ({ weapon: itemById(S.eq.weapon)?.w || null, learning: learningState() }),
    houseSize: h => h.blueprint ? [h.w,h.h] : [HOUSES[h.shape][1], HOUSES[h.shape][2]], entity: () => CE,
    blocked: () => !!(Q || F || DU || DG || gOn() || PL || (sceneUp && Scene.find(e => e.chase > 0))),
    guidancePaused: () => !!(Q || F || DU || DG || gOn() || PL),
    activeMap: () => tab === 'map', resized:fitPanel, sheetOpen: () => !$('#sheet').hidden, afterTravel: surfaceBodies
  });
  function vMap() {
    if (DG && Scene.debug().map.dungeonFloor) return vDungeonMap();
    const homes = (S.homes || []).length ? `<div class="card"><h2>Your homes</h2><ul class="goods">${S.homes.map(h => `<li class="good">${ico('deed')}<div><b>${esc(h.name)}</b><small>${esc(region(h.r).name)}</small></div>${h.pad ? `<button class="btn sm" data-a="tphome" data-h="${h.id}">Teleport</button>` : '<small>no pad</small>'}</li>`).join('')}</ul></div>` : '';
    const errands = currentErrands(dayKey());
    const jobs = errands.length ? `<div class="card"><h2>Errands</h2><ul class="tale plain">${errands.map(a => `<li>${esc(a.what)} <small>${esc(a.from)} · ${errandProg(a)} · ${a.gold} gold</small><button class="btn sm quiet" data-a="erdrop" data-id="${a.id}">Drop</button></li>`).join('')}</ul></div>` : '';
    if(boatActive())return `<section class="place"><p class="eyebrow">Tamsin's sketch</p><h1>Your map</h1></section>${boatChart(true)}<p>The Marigold is approaching Tallyport. This is a rough coastal sketch, not your explored land map. Once ashore, walking records nearby terrain and discovered places. Surveys add detail; travel rights are earned separately.</p><p class="cap2">Legend: brass dot · Tallyport; white boat · the Marigold; dashed line · our approach. The unmarked coast is yours to explore.</p>`;
    return CMap.map() + `<button class="btn sm quiet" data-a="sketch">Tamsin's sketch</button>` + '<p class="cap2">The white dot marks you. Tap a place on the map or in the directory to set a waypoint.</p>' + jobs + homes;
  }
  let sketchCache='';
  function boatChart(zoom = false) {
    const [townX,townY]=Geography.towns[1], [shipX,shipY]=Geography.fromTownSurvey(1,210,1000);
    const width=420,height=260,left=townX-205,top=townY-120;
    if(!sketchCache){
      const paths=[];
      for(let y=top;y<top+height;y+=4){
        let start=null;
        for(let x=left;x<=left+width;x+=4){
          const land=x<left+width&&Geography.land(x,y);
          if(land&&start===null)start=x;
          if(!land&&start!==null){paths.push(`M${start},${y}h${x-start}v4H${start}z`);start=null;}
        }
      }
      sketchCache=paths.join('');
    }
    const sketch=`<svg viewBox="${left} ${top} ${width} ${height}" role="img" aria-label="A rough sketch of the southern coast, the Marigold offshore, and Tallyport"><rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#d6dfd8"/><path data-sketch-land d="${sketchCache}" fill="#b4a275"/><path d="M${shipX} ${shipY} Q${shipX+20} ${townY+4} ${townX} ${townY}" fill="none" stroke="#5c7580" stroke-width="2.5" stroke-dasharray="6 5"/><path d="M${shipX-8} ${shipY+5}l8-17 8 17z" fill="#fff9df" stroke="#4b5d66" stroke-width="2"/><circle data-sketch-town cx="${townX}" cy="${townY}" r="5" fill="#8f5b13"/><text x="${townX+10}" y="${townY-8}" fill="#352e20" font-size="17">Tallyport</text><text x="${shipX-33}" y="${shipY+24}" fill="#354e5c" font-size="16">Marigold</text><text x="${left+14}" y="${top+22}" fill="#4b5d66" font-size="15">N ↑</text></svg>`;
    return `<figure class="boat-chart">${zoom?CMap.zoomChart(sketch,width,height,'sketch','cmap-region cmap-sketch'):sketch}<figcaption>Tamsin's incomplete coastal chart</figcaption></figure>`;
  }

  /* World conversations keep their reading position as the speaker changes. */
  let SB = null;
  const optHTML = o => `<button class="opt" data-a="${o.a}"${Object.keys(o.d || {}).map(k => ` data-${k}="${esc(o.d[k])}"`).join('')}${o.off ? ' disabled' : ''}><span>${esc(o.t)}</span>${o.n ? `<small>${esc(o.n)}</small>` : ''}</button>`;
  const authoredSpeakers = new Set(['npc','rival','master','student','odalys','sorrel','traveler','foe','reidactor']);
  function speakerPortrait(e, className = 'say-port art face') {
    if (!ART || !e) return '';
    const examiner = (e.kind==='boss'&&BOSSES[e.r-1]) || BOSSES.find(b=>b.name===e.name);
    const illustration = examinerArt[examiner?.id];
    if (illustration) return paintedSpeaker(illustration, className);
    if (illustratedSpeakers.has(e.name)) return portraitHTML(e, className);
    const crew = e.kind === 'guide' || e.lessonRole==='tamsin' || e.shipPerson === 'tamsin' || e.shipPerson === 'captain';
    if (!crew && (!e.pt || (e.kind && !authoredSpeakers.has(e.kind)))) return '';
    return portraitHTML(e, className);
  }
  function paintedSpeaker(id,className) {
    return id ? `<img class="${className}" alt="" src="art/p/${esc(id)}.webp">` : '';
  }
  function conversationPage() {
    const text = SB.parts[SB.i], rest = text.slice(SB.start);
    const probe = $('#say-measure'), style = getComputedStyle(probe);
    const height = parseFloat(style.lineHeight) * Number(style.getPropertyValue('--reading-lines')) + 1;
    const fits = value => { probe.textContent = value; return probe.offsetHeight <= height; };
    if (fits(rest)) return rest;
    const words = [...rest.matchAll(/\S+\s*/g)];
    let low = 1, high = words.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (fits(rest.slice(0, words[mid - 1].index + words[mid - 1][0].length))) low = mid;
      else high = mid - 1;
    }
    const fitting = rest.slice(0, words[low - 1].index + words[low - 1][0].length);
    const thought = [...fitting.matchAll(/[.!?][”’"']?\s+/g)].pop();
    return thought ? fitting.slice(0, thought.index + thought[0].length) : fitting;
  }
  function readConversationPage() {
    SB.page = conversationPage();
    $('#say-measure').textContent = '';
    SB.last = SB.i === SB.parts.length - 1 && SB.start + SB.page.length >= SB.parts[SB.i].length;
    SB.done = false;
    $('#say-extra').innerHTML = '';
    $('#say-opts').replaceChildren();
    $('#say-reply-nav').hidden = true;
    $('#say-back').hidden = SB.history.length === 0;
    $('#say-next').hidden = false;
    $('#say-next').textContent = SB.last && !SB.opts.length ? 'Done' : 'Continue';
    $('#say-body').scrollTop = 0;
    updateConversationMore();
  }
  function fitConversation() {
    const pane = $('#say-page');
    const measure = $('#say-measure');
    const metrics = pane.clientWidth + '/' + getComputedStyle(measure).getPropertyValue('--reading-lines') + '/' + getComputedStyle(measure).font;
    if (metrics === SB.metrics || !pane.clientWidth) return updateConversationMore();
    SB.metrics = metrics;
    const wasTyping = SB.typing;
    readConversationPage();
    if (!wasTyping || SB.n >= SB.page.length) sayStop();
  }
  function showReplies() {
    const options = $('#say-opts'), nav = $('#say-reply-nav');
    const columns = Math.max(1, Math.min(3, Math.floor(($('#say-page').clientWidth + 8) / 155)));
    const perPage = columns * 2;
    SB.replies = Math.min(SB.replies, Math.max(0, Math.ceil(SB.opts.length / perPage) - 1));
    const start = SB.replies * perPage;
    options.style.setProperty('--reply-columns', columns);
    options.innerHTML = SB.opts.slice(start, start + perPage).map(optHTML).join('');
    nav.hidden = SB.opts.length <= perPage;
    $('#say-prev-replies').disabled = start === 0;
    $('#say-more-replies').disabled = start + perPage >= SB.opts.length;
    updateConversationMore();
  }
  function conversationScrollRemaining() {
    const body = $('#say-body');
    return body.scrollHeight - body.clientHeight - body.scrollTop > 1;
  }
  function updateConversationMore() {
    const body = $('#say-body'), more = $('#say-more');
    if (!SB || !body) return;
    const below = conversationScrollRemaining();
    const paged = !SB.typing && SB.start + SB.page.length < SB.parts[SB.i].length;
    more.hidden = !below && !paged;
    const label = below ? 'Scroll for more' : 'More text below';
    if (more.textContent !== label) more.textContent = label;
    body.tabIndex = body.scrollHeight > body.clientHeight + 1 ? 0 : -1;
  }
  function moreConversation() {
    const body = $('#say-body');
    if (conversationScrollRemaining()) {
      body.focus({preventScroll:true});
      body.scrollTop += Math.max(24, body.clientHeight - 24);
      return;
    }
    sayTap();
    if ($('#say-more')?.hidden) {
      const next = $('#say-next');
      (next.hidden ? $('#say-opts button:not(:disabled)') : next)?.focus();
    }
  }
  function conversationMarkup(speaker, {portrait = speakerPortrait(speaker), body, bodyId, heading, actions = '', footer = ''}) {
    const tag = /^h[1-6]$/.test(heading) ? heading : 'b';
    const name = speaker?.name ? `<div class="say-name"><${tag}>${esc(speaker.name)}</${tag}>${speaker.sub ? '<small>'+esc(speaker.sub)+'</small>' : ''}</div>` : '<span class="conversation-spacer" aria-hidden="true"></span>';
    const header = speaker?.name || portrait || actions ? `<header class="conversation-head">${portrait}${name}${actions}</header>` : '';
    const region = bodyId ? ` id="${esc(bodyId)}" role="region" aria-label="Conversation text" tabindex="0"` : '';
    return `<section class="conversation-panel" aria-label="Conversation">${header}<div class="conversation-body"${region}>${body}</div>${footer}</section>`;
  }
  function dlg(e, line, opts, extra) {
    if(SB)closeSay();
    $('#sheet').hidden = true;
    opts = (opts || []).filter(Boolean);
    if (opts.length === 1 && opts[0].a === 'closesheet') opts = [];
    const tk = e && (e.hid || `${e.kind}.${e.r}.${e.i ?? e.name}`);
    if (tk) { S.tk = S.tk || {}; S.tk[tk] = 1; }
    const parts = FirstDay.dialogue(line);
    SB = {speaker:e, parts:parts.length ? parts : [''], i:0, start:0, opts, extra:extra || '', replies:0, history:[], timer:0};
    const panel = $('#say');
    panel.hidden = false;
    panel.innerHTML = conversationMarkup(e, {
      bodyId:'say-body',
      actions:'<button id="say-back" data-a="sayback" aria-label="Previous passage">‹</button><button id="say-next" data-a="saynext">Continue</button><button class="conversation-close" data-a="saydismiss" aria-label="Close conversation">×</button>',
      body:'<div id="say-page"><p class="say-text" id="say-text"></p><p class="say-text" id="say-measure" aria-hidden="true"></p></div><div id="say-extra"></div><div id="say-opts" class="opts"></div><div id="say-reply-nav" hidden><button id="say-prev-replies" data-a="sayreplies" data-step="-1">Previous replies</button><button id="say-more-replies" data-a="sayreplies" data-step="1">More replies</button></div>',
      footer:'<button id="say-more" data-a="saymore" aria-controls="say-body" hidden></button>'
    });
    $('#say-body').addEventListener('scroll', updateConversationMore, {passive:true});
    SB.resize = new ResizeObserver(updateConversationMore);
    SB.resize.observe($('#say-body'));
    if (FAST()) SB.i = SB.parts.length - 1;
    sayType();
    fitPanel();
  }
  function sayType() {
    clearInterval(SB.timer);
    SB.typing = !FAST();
    readConversationPage();
    if (FAST()) return sayStop();
    SB.n = 0; SB.typing = true;
    $('#say-text').textContent = '';
    SB.timer = setInterval(() => {
      SB.n = Math.min(SB.page.length, SB.n + 2);
      $('#say-text').textContent = SB.page.slice(0, SB.n);
      if (SB.n >= SB.page.length) sayStop();
    }, 18);
  }
  function sayStop() {
    clearInterval(SB.timer);
    SB.typing = false;
    $('#say-text').textContent = SB.page;
    SB.done = SB.last;
    $('#say-next').hidden = SB.done && SB.opts.length > 0;
    if (SB.done) { $('#say-extra').innerHTML = SB.extra; showReplies(); }
    updateConversationMore();
  }
  function sayTap() {
    if (!SB) return;
    if (SB.typing) return sayStop();
    if (conversationScrollRemaining()) return moreConversation();
    if (SB.last) { if (!SB.opts.length) closeSay(); return; }
    SB.history.push([SB.i, SB.start]);
    SB.start += SB.page.length;
    if (SB.start >= SB.parts[SB.i].length) { SB.i++; SB.start = 0; }
    sayType();
  }
  function previousPassage() {
    if (!SB?.history.length) return;
    [SB.i, SB.start] = SB.history.pop();
    readConversationPage();
    sayStop();
  }
  function closeSay(deliberate = false) {
    const closing=SB;
    if(closing){clearInterval(closing.timer);closing.resize.disconnect();}
    SB=null;
    const receipt=closing?.guideAcknowledgment;
    if(receipt&&receipt.actor===S&&receipt.step===S.gd&&closing.done){
      if(receipt.farewell)delete S.seen['guide.farewell.pending'];
      else S.seen['guide.read.'+receipt.step]=1;
      save();
    }
    if(closing?.automaticGuide&&guidePresentation===closing.automaticGuide&&!deliberate)guidePresentation=null;
    if(sceneUp&&S&&!gOn()&&Scene.guideEnt())Scene.guideOff();
    const el=$('#say');
    if(el&&!el.hidden){el.hidden=true;el.innerHTML='';fitPanel();}
  }
  const bye = { t: 'Goodbye', a: 'closesheet' }, back = { t: 'Back', a: 'talk' };
  let ferryTicket = 0;
  function ferryOffer(e) {
    const to = WorldServices.ferryDestination(Scene.ferries(), e, Scene.pos());
    if (!to) return;
    const name = region(to.r).name, ticket = ++ferryTicket;
    dlg(e, `I can take you to ${name} whenever you’re ready. It’s a free crossing.`,
      [{ t: 'Board for ' + name, a: 'ferryboard', d: { ticket, route: e.route, side: e.side } }, { t: 'Stay ashore', a: 'closesheet' }]);
    SB.ferryTicket = ticket;
  }
  function boardFerry(d) {
    const e = CE;
    if (!d || !sceneUp || tab !== 'world' || F || Q || DG || Scene.inDungeonMap() || !SB || !SB.done ||
        !SB.ferryTicket || String(d.ticket) !== String(SB.ferryTicket) ||
        !e || d.route !== e.route || d.side !== e.side) return;
    const pos = Scene.pos(), to = WorldServices.ferryDestination(Scene.ferries(), Scene.find(n => n === e), pos);
    if (!to) {
      closeSay();
      return toast('Step up to the ferryman to board.');
    }
    if (Scene.find(n => n.chase > 0 && Math.hypot(n.x - pos[0], n.y - pos[1]) < 16)) return toast('Shake off your pursuer before boarding.');
    const [x, y] = to.at, landing = [[x, y + 1], [x + 1, y], [x - 1, y], [x, y - 1]].find(([tx, ty]) => {
      const at = Scene.safePosition([tx, ty], to.r);
      return at && at[0] === tx && at[1] === ty;
    });
    if (!landing) return toast('The ferry can’t dock here yet.');
    closeSheet();
    CE = null;
    guidePresentation=null;
    Scene.guideOff();
    S.pos = landing;
    S.region = to.r;
    S.been[to.r] = 1;
    Scene.load(landing, to.r);
    S.pos = Scene.pos();
    S.region = Scene.region();
    sel = S.region;
    S.been[S.region] = 1;
    surfaceBodies();
    save();
    render();
    toast('Arrived at ' + region(S.region).name);
  }
  function circleMasterContact() {
    return CE?.i===0&&(CE.kind==='npc'||CE.kind==='odalys')&&sceneUp&&Scene.ents().includes(CE)&&Scene.farmReach(CE);
  }
  function circleReplies(e) {
    return [{t:'Practice SQL',a:'circlelesson'},{t:'Where next?',a:'circleonward'},
      {t:'Pages for sale',n:`${CIRCLE[e.r]} Circle`,a:'pages'},
      e.r===1&&{t:'What is the Circle?',a:'circleorder'}];
  }
  function circleLesson() {
    if(!ready||!circleMasterContact()||F||Q||DU||staleDevice())return;
    const r=CE.r,task=Learning.next(learningState(),{circle:r,seed:rid()});
    if(!task)return;
    openQ({kind:'circle-lesson',r,title:'Practice with '+CE.name,task,noHint:true,owner:S,world:A.world});
  }
  function runCircleLesson(sql) {
    if(Q.owner!==S||Q.world!==A.world||staleDevice())return closeQ();
    const res=Engine.grade(Q.task,sql), [right,wrong]=TownDialogue.towns[Q.r-1].circle.practice;
    recordAttempt(Q,Q.task,res,sql,{role:'guided',profession:'adventure',activity:'circle-lesson'});
    if(!res.err){
        if(res.ok){trainSql(res.used||[],Q.r,sql,{practice:true});ilvaWork(S,Q.r);}
    }
    Q.tries++;
    save();
    if(!res.ok){
      $('#q-out').innerHTML='<div class="verdict bad"><p>“'+esc(wrong)+'”</p><p>'+esc(res.err||res.msg||'Check your query.')+'</p></div>';
      return showOut();
    }
    Q.result='<h2 class="good">That worked</h2><p>“'+esc(right)+'”</p>'+tableHTML(res.got,6);
    Q.step='result';
    drawQ();
  }
  const townState = r => TownQuests.state(S,TownQuests.forTown(r));
  const rumorReady = r => townState(r).phase==='completed'||doneIn(r)>=5;
  function townQuestOption(e) {
    const quest=TownQuests.forTown(e.r);
    if(!quest)return null;
    const {phase}=TownQuests.state(S,quest);
    if(e.i!==(phase==='accepted'?quest.worker:quest.giver)||phase==='completed')return null;
    return {t:quest.title,n:phase==='worked'?'Report back':'Optional town quest',a:'townquest'};
  }
  function townContact() {
    if(staleDevice()||F||Q||DU||activePursuit()||!sceneUp||CE?.kind!=='npc'||
      !Scene.ents().includes(CE)||(Scene.theftFacts(CE)?.distance??Infinity)>2.5)return null;
    return townQuestOption(CE)?TownQuests.forTown(CE.r):null;
  }
  function townQuestDialogue() {
    const quest=townContact();
    if(!quest)return;
    const {phase}=townState(quest.r);
    if(phase==='available'){
      const copy=quest.repeatOffer&&S.seen['town.quest.offer']?quest.repeatOffer:quest.offer;
      if(quest.repeatOffer&&!S.seen['town.quest.offer']){S.seen['town.quest.offer']=1;save();}
      return dlg(CE,copy,[{t:'Offer to help',a:'townaccept'},back]);
    }
    if(phase==='worked')return dlg(CE,quest.return,[{t:'Collect '+quest.gold+' gold',a:'townclaim'},back]);
    const options=quest.paths.map(path=>{
      const {skill,diff}=townWorkRating(quest,path);
      return {t:path.label,n:rpgName(skill)+' · '+townWorkChance(skill,diff,'correct')+'% if correct',a:'townwork',d:{id:path.id}};
    });
    dlg(CE,townState(quest.r).retried?quest.retry:quest.workerMenu,[...options,back]);
  }
  function townWorkRating(quest,path) {
    const skill=path.skills.reduce((best,id)=>rv(id)>rv(best)?id:best);
    return {skill,diff:8+3*(quest.r-1)};
  }
  const townWorkChance = (skill,diff,grade,share) => grade==='wrong'?0:odds(rv(skill),diff,grade,share).p;
  function townOddsHTML() {
    const {skill,diff}=Q.rating;
    const chance=(grade,share)=>townWorkChance(skill,diff,grade,share);
    return '<p class="cap2 town-work-odds">'+esc(rpgName(skill))+' · '+chance('correct')+'% correct · '+chance('close')+'% close · '+chance('partial',.5)+'–'+chance('partial',1)+'% partial · 0% wrong. Supplies are provided.</p>';
  }
  function townAccept() {
    const quest=townContact();
    if(!quest||!TownQuests.advance(S,quest,'accept'))return;
    save();
    dlg(CE,quest.accept,[bye]);
  }
  function townStart(id) {
    const quest=townContact();
    if(!quest||townState(quest.r).phase!=='accepted'||!ready)return;
    const path=TownQuests.pathFor(quest,id);
    if(!path)return;
    openQ({kind:'town-quest',r:quest.r,title:path.label,task:TownQuests.task(quest,path),quest,path,speaker:CE,
      rating:townWorkRating(quest,path),owner:S,world:A.world});
  }
  function runTownWork(sql) {
    if(Q.owner!==S||Q.world!==A.world||townState(Q.r).phase!=='accepted')return closeQ();
    if(staleDevice()){closeQ();return toast('A newer save is open. Reload before continuing.');}
    const {task,quest,path,rating:{skill,diff}}=Q;
    const result=TownQuests.grade(task,sql,Engine);
    S.stats.q++;
    recordAttempt(Q,task,result,sql,{assisted:Q.hint>0||Q.shown,profession:skill,activity:'town-quest',awaitsRpg:true,masteryExcluded:true});
    if(result.err){
      Q.syntaxError=true;
      $('#q-out').innerHTML='<div class="verdict err"><h3>That query didn’t run</h3><p>'+esc(result.err)+'</p><p>Fix it and run it again.</p></div>';
      save();
      return showOut();
    }
    if(result.ok){S.stats.ok++;trainSql(result.used||[],Q.r,sql);}
    const chance=townWorkChance(skill,diff,result.grade,result.share);
    const success=rnd()*100<chance;
    const quality={correct:1,close:.6,partial:.4,wrong:0}[result.grade];
    const skillGain=quality?gain(skill,diff,quality,true):null;
    settleAttempt(Q,success?'success':'failure');
    if(success && TownQuests.advance(S,quest,'work',path.id)) ilvaWork(S,quest.r);
    if(!success)TownQuests.advance(S,quest,'retry');
    save();
    renderHud();
    const [narration,...replies]=success?path.success:path.retry;
    Q.result='<p class="rollline"><b class="g-'+result.grade+'">'+GRADE_N[result.grade]+'</b> query · '+chance+'% chance</p>'+
      '<h2 class="'+(success?'good':'bad')+'">'+(success?'Work done':'Try again')+'</h2>'+
      '<p>'+esc(narration)+'</p>'+
      conversationMarkup(Q.speaker,{body:replies.map(line=>conversationPassage(line)).join('')})+
      '<p>'+(success?'Report back to '+esc(FOLK[quest.r-1][quest.giver][0])+'.':'Speak to '+esc(FOLK[quest.r-1][quest.worker][0])+' to retry or choose the other route.')+'</p>'+
      gainsHTML(skillGain?[skillGain]:[])+(result.ok?'':'<p>'+esc(result.msg||'Revise the query and try again.')+'</p>'+answerHTML(task));
    Q.step='result';
    drawQ();
  }
  function townClaim() {
    const quest=townContact();
    if(!quest||!TownQuests.advance(S,quest,'claim'))return;
    S.gold+=quest.gold;
    save();
    renderHud();
    dlg(CE,'',[bye],'<p class="cap2">+'+quest.gold+' gold</p>');
  }
  function townJournal(r) {
    const quest=TownQuests.forTown(r);
    const state=TownQuests.state(S,quest), cast=FOLK[r-1];
    const next=state.phase==='completed'?'Completed':
      state.phase==='accepted'?'Find '+cast[quest.worker][0]+' at the '+quest.workerPlace:
      (state.phase==='worked'?'Report back to ':'Speak to ')+cast[quest.giver][0]+' at the '+quest.giverPlace;
    return '<details class="lesson"><summary>Optional town quest · '+esc(quest.title)+'</summary><div class="lb"><p>'+esc(next)+'</p></div></details>';
  }
  const here = () => (CE && CE.r) || S.region;
  /* ---------- the guided first day. Tamsin, the deckhand who pulled you out, walks you round Tallyport one thing at a time. ---------- */
  const T1 = () => Scene.towns()[1], SP = k => Scene.spots()[k], entAt = f => { const e = Scene.find(f); return e && [e.x, e.y]; };
  const nearest = f => { if (!sceneUp) return null; const p = Scene.pos(), m = Scene.debug().map; if (!p || !m) return null; let best = null, bd = 1e9; for (const e of m.ents) if (f(e) && !e.dying) { const d = Math.hypot(e.x - p[0], e.y - p[1]); if (d < bd) { bd = d; best = e; } } return best && [best.x, best.y]; };
  const off = (a, dx, dy) => a && [a[0] + dx, a[1] + dy];
  const GD = [
    { id: 'walk', ob: 'Push the joystick gently to walk', at: () => off(SP('dock'), 3, 0), say: '"Welcome to Tallyport! Take it easy while you get your land legs back. I’ll walk with you."' },
    { id: 'run', ob: 'Push the joystick toward its rim to run. Release it to stop.', at: () => off(SP('dock'), 11, 0), say: '"You look steadier already."' },
    { id: 'folk', ob: 'Walk up to someone on the dock and tap to talk', at: () => off(T1(), -14, 2), arrow: () => nearest(e => e.kind === 'folk' && e.r === 1), say: '"A few people on the dock were asking how you’re doing. Go and say hello. I’ll wait here."' },
    { id: 'odalys', ob: 'Enter the dojo and speak to Odalys', at: () => off(SP('dojo1'), 1, 1), arrow: () => SP('dojo1'), hall: () => entAt(x => x.kind === 'odalys'), say: '"Let’s go and find Odalys Brine. The dojo’s just up the street."' },
    { id: 'fight', ob: 'Follow the guide marker and tap a creature’s name', tabs: ['ledger'], at: () => off(T1(), 5, 13), arrow: () => nearest(e => e.kind === 'mon' && e.r === 1 && !e.inst.elite), say: ['"Want to try that for real? There are some crabs and rats down by the water. They’re harmless, mostly."','"If you like being outdoors, my friend Reid Wagner works at the town nursery. He loves showing people around. You should go and say hi sometime."'] },
    { id: 'loot', ob: 'Choose an item or tap Take all.', arrow: () => nearest(e => e.kind === 'corpse' && e.r === 1 && e.loot), say: '"Nice! It dropped something."' },
    { id: 'bag', ob: 'Open your Bag, tap the weapon and choose Equip. Bread restores 12 health.', tabs: ['bag', 'hero'], say: '"We had a spare weapon on the Marigold, so I brought it for you. I brought some bread too, in case you get hungry."' },
    { id: 'sell', ob: 'Sell the old weapon at the stall', at: () => off(entAt(x => x.kind === 'stallkeep' && x.r === 1), 1, 1), arrow: () => entAt(x => x.kind === 'stallkeep' && x.r === 1), say: '"Your old weapon won’t fetch much, but the stallkeeper will take it."' },
    { id: 'page', ob: 'Complete Odalys’s free technique training at the dojo', at: () => Scene.inHall()?off(entAt(x=>x.kind==='odalys'),1,1):off(SP('dojo1'),0,2), arrow: () => Scene.inHall()?entAt(x=>x.kind==='odalys'):SP('dojo1'), say: '"Odalys said she’d teach you a few moves if you went back. It’s free, so you might as well."' },
    { id: 'bank', ob: 'Talk to the banker and deposit your gold', at: () => off(entAt(x => x.kind === 'banker' && x.r === 1), -1, 0), arrow: () => entAt(x => x.kind === 'banker' && x.r === 1), say: '"Let’s stop at the bank. You don’t want to carry all your gold around with you."' },
    { id: 'tower', ob: 'Climb the harbor tower by the pier', at: () => off(SP('tower'), 1, 1), arrow: () => SP('tower'), say: '"Come up the harbour tower with me. You can see the whole coast from the top."' },
    { id: 'fish', ob: 'Cast a line off the end of the pier, or tap Tamsin to skip', tabs: ['map'], at: () => off(SP('piercast'), 1, 0), arrow: () => SP('piercast'), say: '"Reid left you a Tackle Box with a pole and two lures. Want to try casting off the pier?"' },
    { id: 'vault', ob: 'Find the Bilge Vaults entrance · dojo practice is available first', at: () => off(SP('dun1'), 1, 0), arrow: () => entAt(x => x.kind === 'stairs' && x.r === 1), say: '"These are the Bilge Vaults. A young man from town named Corin Hale died down there not long ago. He was Tallyport’s champion. We’re only going as far as the entrance today."' },
    { id: 'chest', ob: 'Defeat the entrance guardian, then open the starter chest', arrow: () => nearest(e => e.tutorial && !e.dead && !e.dying), say: '“Beat the cellar rat, then open the chest beside the stairs. The deeper floors can wait.”' },
    { id: 'road', ob: 'Walk with Tamsin to the examiner’s ring on the road out', at: () => off(SP('boss1'), 0, 3), arrow: () => SP('boss1'), say: '"That’s enough of the cellar for now. Come on, I’ll walk you to the road out of town."' }];
  const gOn = () => S.gd >= 0 && S.gd < GD.length, gid = () => gOn() ? (S.firstDay && S.firstDay.stage!=='dojo' ? FirstDay.step(S) : GD[S.gd].id) : null, gix = id => GD.findIndex(g => g.id === id);
  const gTabs = () => { const t = ['world']; for (let i = 0; i <= Math.min(S.gd, GD.length - 1); i++) (GD[i].tabs || []).forEach(x => t.push(x)); return t; };
  const tamsin = () => (sceneUp && (Scene.find(x => x.kind === 'guide') || Scene.guideEnt())) || { kind:'guide', name: 'Tamsin', sub: 'Deckhand, the Marigold' };
  let guidePresentation=null;
  const firstDayLines={
    hunt:'“Tap a gull to select it, then tap Attack. One correct query without help gives you five basic attacks, including the first. Watch the dots under Attack. If a gull falls, select the next one and tap Attack to use any attacks you have left. Try it on three Harbor Gulls down by the water.”',
    approach:'“There’s one. Move close enough to reach it, then tap Attack.”',
    reward:'“That makes three! I brought a spare weapon and some bread from the Marigold. Here, take them.”',
    equip:'“Open your Bag and equip the weapon I gave you. Keep the bread for when you need it.”',
    sell:'“The stallkeeper buys used gear. Take your old weapon to the stall, choose it and confirm the sale.”',
    introduction:'“Let’s find Reid Wagner at the town nursery. Ask him about fishing and he’ll give you your first pole.”',
    meet:'“Reid works at the town nursery. Let’s go say hello.”',
    activity:'“Pick something you’d like to try with Reid. Come and tell me how it went.”',
    farewell:'“The Bilge Vaults are under the harbor. Take the stairs down to Floor 1 and recover the first seal from the Drowned Knight. The Admiral of the Wrecks holds the deepest vault. The starter cellar and dojo are open if you want more practice. Here’s a Hint Key for the road. I’d better get back to the Marigold.”'
  };
  function firstDayOptions(step) {
    const labels={hunt:'Show me the gulls',approach:'Got it',reward:'Take the weapon and bread',equip:'Open my bag',sell:'I’ll visit the stall',introduction:'Let’s meet Reid',farewell:'Goodbye, Tamsin',missing:'Continue without selling',storedGift:'Keep my current gear'};
    return [{t:labels[step],a:'firstdayadvance',d:{step}}, {t:'Skip the rest of the guide',a:'gskip'}];
  }
  function firstDayEquipped(item) {
    if(gid()!=='equip' || item.id!==S.gk)return false;
    S.firstDay.stage=S.firstDay.sold?'introduction':'sell';
    S.gd=7;
    S.gn=0;
    return true;
  }
  function firstDaySet(stage,index) {
    S.firstDay.stage=stage; S.gd=index; save(); HOST._k=null; render();
  }
  function firstDayTalk(e) {
    const day=S.firstDay, stage=FirstDay.step(S);
    let line=firstDayLines[stage], options;
    if(stage==='hunt' && day.directions && day.approachOffered && !day.approach){ line=firstDayLines.approach;options=firstDayOptions('approach'); }
    else if(stage==='sell' && !itemById(day.oldWeapon)){
      const stored=S.bank?.items?.some(it=>it.id===day.oldWeapon);
      line=stored?'“Your old weapon is in the bank. You can withdraw it and sell it at the stall, or keep it and come meet Reid.”':
        '“If you’ve put your old weapon away or lost it, that’s all right. We can go and meet Reid.”';
      options=firstDayOptions('missing');
    }else if(stage==='equip' && !itemById(S.gk)){
      line='“If you put the new weapon away, you can fetch it or carry on with the gear you have.”';
      options=firstDayOptions('storedGift');
    }else if(FirstDay.pending(S)){
      if(stage==='sell' && day.oldName)line='“The stallkeeper buys used gear. Choose your '+day.oldName+' at the stall, then confirm the sale.”';
      options=firstDayOptions(stage);
    }
    else options=[{t:'Skip the rest of the guide',a:'gskip'},bye];
    CE=e; dlg(e,line,options);
  }
  function claimReidBox() {
    if(ProfessionInventory.view(S,A.world,'fishing').tier)return true;
    const context=inventoryContext();
    return ProfessionInventory.apply(context,ProfessionInventory.quote(context,{kind:'grant',kitId:'fishing'})).ok&&
      ProfessionInventory.select(context,'fishing','lure',{store:'supplies',id:'plain'}).ok;
  }
  function firstDayAdvance(step) {
    const day=S.firstDay, stage=FirstDay.step(S);
    if(!gOn() || !day || staleDevice() || !SB || !(CE?.kind==='guide'||CE?.lessonRole==='tamsin'))return;
    if(step==='approach' && stage==='hunt' && day.directions && day.approachOffered){ day.approach=true; }
    else if(step==='storedGift' && stage==='equip' && !itemById(S.gk)){ day.stage=day.sold?'introduction':'sell';S.gd=7; }
    else if(step==='missing' && stage==='sell' && !itemById(day.oldWeapon))day.stage='introduction';
    else if(step!==stage)return;
    else if(step==='hunt')day.directions=true;
    else if(step==='reward'){ gGift(false);day.stage='equip';S.gd=6;S.gn='bag'; }
    else if(step==='equip')day.equipDirections=true;
    else if(step==='sell')day.saleDirections=true;
    else if(step==='introduction')day.stage='meet';
    else if(step==='farewell'){
      const progress=S.dungeons?.[1];
      const committed=farmCommit(()=>{
        if(!FirstDay.beginVaultIntro(S,progress?.day===dayKey()&&!!progress.seals?.[0]))return false;
        S.gd=GD.length;S.tut=3;S.gn=0;S.hints++;S.met['intro.tamsin']=1;
        (S.knownEntrances ||= {})[1]=true;
        if(S.firstDay.vaultIntro==='pending'&&S.trackedTask!==false)S.trackedTask='first-day';
        return true;
      });
      if(committed!==true)return toast(committed||'Tamsin’s farewell could not be saved.');
    }else return;
    closeSay();if(step!=='farewell')save();render();
    if(step==='equip')ACT.tab({t:'bag'});
    if(step==='reward')toast('Weapon and bread received · Open your Bag');
    if(step==='farewell')toast('Tamsin returns to the Marigold. You received a Hint Key.');
  }
  function firstDayApproach() {
    const day=S.firstDay;
    if(!day || day.stage!=='hunt' || !day.directions || day.approach || Q || F || SB || tab!=='world' || !$('#sheet').hidden || !$('#coach').hidden || Scene.inHall() || Scene.inDungeon() || S.region!==1)return false;
    const p=Scene.pos(), at=nearest(FirstDay.gull);
    if(!at || Math.hypot(at[0]-p[0],at[1]-p[1])>7)return false;
    if(day.approachOffered)return false;
    day.approachOffered=true;
    save();
    return true;
  }
  function presentGuideConversation() {
    if(sceneOwner!==S||!S?.path||document.hidden||tab!=='world'||HOST.inputBlocked()||
       Q||F&&!hasResolvedCombat()||DU||PL||rankedBout||Scene.traveling()||activePursuit())return;
    if(boatActive()){
      if(Prologue.canStartDeckTalk(S.prologue))boatAdvance('spoke');
      return;
    }
    if(castRuntime?.blocking() || (ReidLessons.state(S).atPier && FishingCast.recentLanding(S,A.world,now())))return;
    const step=GD[S.gd], next=FirstDay.conversation(S,step);
    if(!next){guidePresentation=null;return;}
    if(guidePresentation?.actor===S&&guidePresentation.id===next.id)return;
    if(!S.firstDay && step?.id==='fish' && !ProfessionInventory.view(S,A.world,'fishing').tier &&
        farmCommit(claimReidBox)!==true)return;
    guidePresentation={actor:S,id:next.id};
    const e=tamsin();
    if(next.action==='legacyFarewell')showGuideFarewell(e);
    else if(next.action!=='legacy')firstDayTalk(e);
    else {
      CE=e;
      if(!offerLegacyStoredGift(e))dlg(e,step.say,step.id==='fish'?[{t:'Skip it',a:'gnext'},bye]:[bye]);
      SB.guideAcknowledgment={actor:S,step:S.gd};
    }
    SB.automaticGuide=guidePresentation;
  }
  function offerLegacyStoredGift(e) {
    if(gid()!=='bag'||!S.gk||itemById(S.gk))return false;
    dlg(e,'“If you put the weapon away, you can fetch it and try it on. Otherwise, let’s go back to Odalys for some free training.”',
      [{t:'Go back to Odalys',a:'legacytraining'},bye]);
    return true;
  }
  function gPlace() { if (!sceneUp || Scene.inShip()) return; if (!gOn() || S.region !== 1) return Scene.guideOff(); if (Scene.guideEnt()) return; const p = Scene.inHall() || Scene.inDungeon() ? S.pos || SP('dock') : Scene.pos(); if (p) Scene.guidePut(p[0] + 1, p[1]); }
  function gEnter(boot) { if (!gOn()) return; const g = GD[S.gd]; gPlace(); if (S.firstDay && S.firstDay.stage!=='dojo') { HOST._k=null;fitPanel();return; } if (g.tabs && !boot) S.gn = g.tabs[0]; renderNav(); if (g.id === 'bag') gGift();if(g.id==='vault'&&!S.knownEntrances?.[1]){S.knownEntrances=S.knownEntrances||{};S.knownEntrances[1]=true;save();} HOST._k = null;fitPanel(); }
  function gDone(id) { if (gid() !== id) return; S.gd++; save(); if (S.gd >= GD.length) return gEnd(); gEnter(); }
  function gGift(persist=true) { if (S.gk) return; const it = makeItem('uncommon', 1, 'weapon', S.path === 'mage' ? 'magery' : armsSkill()); S.inv.push(it); S.gk = it.id; addFood('loaf', 2); if(persist)save(); }
  function gEnd() {
    S.gd=GD.length; S.tut=3; S.hints++; S.gn=0;
    S.met['intro.tamsin']=1;S.seen['guide.farewell.pending']=1;save();renderNav();
    toast('Tamsin returns to the Marigold. You received a Hint Key.');
  }
  function showGuideFarewell(e) {
    CE=e;
    dlg(e,['“That stone ring is where Varrick Stone holds the Trials. He’s the Examiner for Tallyport. Hesper at the dojo can tell you all about it if you’re curious.”',
      '“I have to get back to the Marigold. We’re loading tonight.”'],
      [{t:'Will I see you again?',a:'guidefarewell',d:{reply:'later'}},{t:'Thank you for everything.',a:'guidefarewell',d:{reply:'thanks'}},bye]);
    SB.guideAcknowledgment={actor:S,step:S.gd,farewell:true};
  }
  function guideFarewell(reply) {
    if(!gOn()&&CE?.kind==='guide')dlg(CE,reply==='later'?'“Of course you will! We’re in and out of Tallyport all the time. Come and find me at the pier. Look after yourself, okay?”':
      `“You’re welcome. I’m glad we found you, ${S.name||'friend'}. Really. Look after yourself, okay?”`,[bye]);
  }
  let GW = 0; function gMoved(x, y, dun, run) { if (S.region !== 1) return; const id = gid(); if (id === 'walk' && ++GW >= 2) { GW = 0; gDone('walk'); } else if (id === 'run' && run && ++GW >= 3) { GW = 0; gDone('run'); } else if (id === 'road' && !dun) { const b = SP('boss1'); if (b && Math.hypot(b[0] - x, b[1] - y) < 6) gDone('road'); } }
  function gSkip() { if(S.gd>=GD.length || staleDevice())return; if(S.firstDay)S.firstDay.stage='done'; if (!S.met['1.0']) { S.met['1.0'] = 1; S.done.c101 = S.done.c102 = { t: now(), tries: 0, hint: 0 }; S.gold += 25; } if (!S.gk) gGift(false); S.gd = GD.length; S.tut = 3; S.hints++; S.gn = 0; save(); if (sceneUp) Scene.guideOff(); closeSay(); render(); toast('Odalys Brine teaches Circle I SQL concepts in the dojo','world'); }

  /* ---------- the dojos: practice dummies, students sparring, a tournament in every town ---------- */
  const DJ = r => { S.dj = S.dj || {}; return S.dj[r] || (S.dj[r] = {}); };
  const tName = r => REGIONS[r - 1].name;
  let DU = null, SPT = 0, SPN = 0, sparPaused = false, cancelAmbientStrike = null, ODX = null;
  const dojoEnt = (o, kind, x, y, ex) => Object.assign({ kind, x, y, dojoStudentIndex: o.dojoStudentIndex, name: o.name, sub: o.sub || '', pt: o.pt }, ex || {});
  function hallFill(r) {
    const M = Dojo.MASTERS[r - 1], st = Dojo.STUDENTS(r), b = S.djb && S.djb.r === r ? S.djb : null, intro = r === 1 && ['odalys','page'].includes(gid()), out = [];
    out.push(dojoEnt(M, 'master', 6, 1, { sub: 'Master of the dojo' }));
    if (intro) { out.push(dojoEnt(st[0], 'student', 9, 4, { i: 0 }), dojoEnt(st[1], 'student', 10, 3, { i: 1 }), { kind: 'dummy', i: 9, x: 6, y: 4, name: 'Training dummy', sub: 'Odalys’s', ok: 'dj_dummy' }); }
    else { out.push(dojoEnt(st[0], 'student', 5, 4, { i: 0, spar: 1 }), dojoEnt(st[1], 'student', 6, 3, { i: 1, spar: 1 })); }
    out.push(dojoEnt(st[2], 'student', 9, 3, { i: 2 }));
    if (b && !b.out) { out.push(dojoEnt(Dojo.RIVAL, 'sorrel', 5, 5)); const tv = Dojo.TRAVEL[b.trav]; out.push(dojoEnt(tv, 'traveler', 3, 3, { i: b.trav })); }
    if (r > 1 && DJ(r - 1).sorrel && Dojo.NOTES[r - 2]) out.push({ kind: 'rnote', x: 4, y: 5, name: 'A note on a post', sub: 'Pinned with a dagger', ok: 'dj_note' });
    return out;
  }
  function dojoEntered(r) { clearInterval(SPT); SPN = 0; SPT = setInterval(sparTick, 140); if (r === 1 && gid() === 'odalys') setTimeout(() => { const o = Scene.find(x => x.kind === 'odalys'); if (o && !SB && !ODX && !Q) { CE = o; dlg(o, '"Over here. Let’s have a look at you."', [bye]); } }, 600); }
  function dojoLeft() {
    clearInterval(SPT); SPT = 0; pauseSparring(false); if (ODX) closeLessonSpar(false, true); if (DU) duClose(true);
    if(rankedBout){clearRankedBout();retireLiveFight();renderHud();toast('You conceded by leaving the dojo.');}
  }
  function rankedDojoEncounter(e) {
    const r=e.r, trial=SliceTrials.profile(r,'dojo'), diff=trial.opposed;
    const role=['fighter','armored','skirmisher','caster','armored','caster','skirmisher','armored'][r-1];
    return {
      kind:'ranked-dojo', act:'fight', r, diff, ent:e, title:e.name, drole:role, noHint:true,
      opponent:{circle:r,sql:r,diff,role,trial},
      foe:{hp:trial.health,max:trial.health,diff,swings:2},
    };
  }
  function openRankedOffer() {
    const master=CE, trial=master?.kind==='master'&&SliceTrials.profile(master.r,'dojo');
    if(!trial||Scene.inHall()!==master.r)return;
    if(!SliceTrials.rankAvailable(S,master.r))return toast('Win the ranked bout in '+tName(master.r-1)+' first.');
    sheet(`<p class="eyebrow">${esc(tName(master.r))} dojo</p><h2>Ranked bout</h2><p>${esc(Dojo.rankOffer(master.r))}</p><p>Face ${esc(master.name)} with Circle ${ROMAN[master.r]} SQL. Aim for ${SliceTrials.recommendedSkill(master.r,trial)} in your main damage skill. Train at the dojo and bring your best gear and healing supplies.</p><p>Start at full strength. Your resources and supplies return afterward. Win to earn the dojo rank.</p>${DJ(master.r).ranked?'<p class="cap2">Rank earned.</p>':''}<div class="row end"><button class="btn quiet" data-a="closesheet">Leave</button><button class="btn solid" data-a="rankedstart">Begin ranked bout</button></div>`);
  }
  function startRankedBout() {
    const master=CE;
    if(!ready||F||Q||DU||rankedBout||staleDevice()||master?.kind!=='master'||
      Scene.inHall()!==master.r||!SliceTrials.rankAvailable(S,master.r)||!Scene.ents().includes(master)||
      (Scene.theftFacts(master)?.distance??Infinity)>1.8)return;
    rankedBout={owner:S,master,resources:SliceTrials.boutResources(S)};
    Object.assign(S,{hp:maxHp(),mana:Progression.maxMana(S),stamina:maxStamina()});
    delete S.healingRecovery;
    Sneaking.reveal(CONCEAL);
    master.rankedOpponent=true;
    Combat.resetBout(master);
    Combat.prepare(rankedDojoEncounter(master));
    Scene.combatEngage(master);
    renderHud();
  }
  function clearRankedBout() {
    const bout=rankedBout;
    if(!bout)return;
    rankedBout=null;
    delete bout.owner.healingRecovery;
    Object.assign(bout.owner,bout.resources);
    Scene.endChase(bout.master);
    delete bout.master.rankedOpponent;
    delete bout.master.pursuitAnchor;
    bout.master.returning=false;
    Combat.resetBout(bout.master);
  }
  function finishRankedBout(won, conceded=false) {
    if (won && rankedBout?.owner===S)curriculumPractical(S,'spar');
    const bout=rankedBout;
    if(!bout)return;
    const config=rankedDojoEncounter(bout.master), first=won&&!DJ(config.r).ranked;
    const grade=won?'correct':'wrong';
    if(first)DJ(config.r).ranked=true;
    const observed = won && ilvaWork(S,config.r);
    if(won)Sound.sfx('win');
    const invitation=first&&config.r===1&&isMain()&&!SliceTrials.sponsored(S)?' Speak to Hesper Coyle about representing Tallyport in the Trials.':'';
    const archiveKey=first&&config.r===8&&isMain()?`<p class="story">${esc(Dojo.archiveKey)}</p>`:'';
    const detail=won?(first?esc(Dojo.SAY[config.r-1].rank):'You defended your dojo rank.'):conceded?'You conceded the bout.':esc(Dojo.rankLoss(config.r));
    clearRankedBout();
    retireLiveFight();
    openF({...config,ent:null,live:true,over:true,instant:true,st:'after',res:{grade},
      after:`<h3 class="${won?'won':'lost'}">${won?'Ranked bout won':'Ranked bout over'}</h3><p>${detail} Your resources are restored to their starting values.${invitation}</p>${archiveKey}<div class="row end"><button class="btn solid" data-a="fdone">Continue</button></div>`});
    if(first||observed)save();
    renderHud();
  }
  // the two students in the ring trade blows when nothing else is going on
  function pauseSparring(paused) {
    sparPaused = paused;
    cancelAmbientStrike?.();
    cancelAmbientStrike = null;
    SPN = 0;
  }

  function sparTick() {
    if (!sceneUp || !Scene.inHall()) {
      clearInterval(SPT);
      SPT = 0;
      pauseSparring(false);
      return;
    }
    if (sparPaused || DU) return;
    const pair = Scene.ents().filter(actor => actor.spar);
    if (pair.length < 2) return;
    if (SB || Q || F || pair.some(actor => actor.busy)) {
      cancelAmbientStrike?.();
      cancelAmbientStrike = null;
      return;
    }
    const tick = SPN++ % 40;
    if (tick !== 0 && tick !== 20) return;
    const attacker = tick === 0 ? 0 : 1;
    cancelAmbientStrike?.();
    cancelAmbientStrike = Scene.playDojoDrill(pair[attacker], pair[1 - attacker]);
  }

  function timedSparStrike(attacker, defender, action, onLand, duration) {
    const cancelAttack = Scene.playHumanAction(attacker, defender, action, duration);
    let cancelReaction;
    const contact = setTimeout(() => {
      cancelReaction = Scene.playHumanAction(defender, attacker, 'hit', Math.max(1, duration * .35));
      onLand?.();
    }, Math.max(1, duration * .55));
    return () => {
      clearTimeout(contact);
      cancelAttack();
      cancelReaction?.();
    };
  }

  function playSparStrike(attacker, defender, action, onLand) {
    return timedSparStrike(attacker, defender, action, onLand, FAST() ? 1 : 660);
  }

  function strike(attacker, defender, done) {
    return playSparStrike(attacker, defender, 'attack', done);
  }
  function hurtDummy(e, broken) { if (!e) return; e.ok = broken ? 'dj_dummy2' : 'dj_dummy1'; e.obj = null; e.sv = -1; if (!broken) setTimeout(() => { e.ok = 'dj_dummy'; e.obj = null; e.sv = -1; }, 550); }
  const djTask = c => { const tpl = pick(BOUNTIES.filter(b => b.r === c)).id; return makeTask({ tpl, seed: seeded(tpl) }); };
  const djCircle = (r, bout) => bout < 2 ? pick([Math.max(1, r - 1), r]) : r;

  /* ----- the duel panel: your query against theirs ----- */
  const djTokens = () => { const won = [1, 2, 3, 4, 5, 6, 7, 8].filter(r => S.dj && S.dj[r] && S.dj[r].champ); return won.length ? `<section class="sec"><h2>Dojo tokens <small>${won.length} of 8</small></h2><div class="toks">${won.map(r => `<span title="${esc(tName(r))}">${ico('dz' + (8 + r))}</span>`).join('')}</div></section>` : ''; };
  function rankedDojoRanks() {
    const won=[1,2,3,4,5,6,7,8].filter(r=>S.dj?.[r]?.ranked);
    return won.length?`<section class="sec"><h2>Ranked dojo wins</h2><ul>${won.map(r=>`<li>${esc(tName(r))} · ${esc(Dojo.MASTERS[r-1].name)}</li>`).join('')}</ul></section>`:'';
  }
  const veil = html => html.replace(/>([^<]*)</g, (m, t) => '>' + t.replace(/&[a-z#0-9]+;|[A-Za-z0-9_]/g, x => x.length > 1 ? '•' : '•') + '<');
  const hlq = sql => SqlEd.hl(sql, new Set(tablesIn(sql)));
  function duOpen(cfg) {
    cancelAmbientStrike?.();
    closeSay(); closeSheet(); DU = Object.assign({ st: 'prompt', score: [0, 0], round: 0, out: '' }, cfg); Scene.FX.lock(true);
    $('#fight').hidden = false; $('#nav').hidden = true; $('#world-contact').hidden = true; $('#app').classList.add('infight'); Scene.resume();
    if (DU.mode === 'duel' || DU.mode === 'watch') duRound(); else { DU.task = djTask(DU.c); duDraw(); }
  }
  function duClose(quiet) { if (!DU) return; clearInterval(DU.timer); const d = DU; DU = null; $('#fight').hidden = true; $('#fight').innerHTML = ''; $('#nav').hidden = false; $('#app').classList.remove('infight'); Scene.FX.lock(false); Scene.FX.inset(0);
    d.cancelStrike?.(); if (!quiet) render(); }
  function duRound() {
    DU.cancelStrike?.();
    clearInterval(DU.timer); DU.st = 'prompt'; DU.out = ''; DU.round++; DU.c = DU.mode === 'watch' ? DU.r : djCircle(DU.r, DU.bout); DU.task = djTask(DU.c);
    const L = DU.task.sql.length, mul = DU.mode === 'watch' ? .5 : [1.6, 1.4, 1.25, 1.1, .95][DU.bout];
    DU.o = { st: 'think', t0: Date.now(), think: 3000 + rnd() * 3000, T: (22000 + L * 900) * mul, wrong: rnd() < (DU.mode === 'watch' ? .3 : [.4, .32, .25, .18, .12][DU.bout]), typed: 0, tries: 0 };
    if (DU.mode === 'watch') DU.w = { who: rnd() < .5 ? 0 : 1 };
    DU.timer = setInterval(duTick, FAST() ? 5 : 120); duDraw();
  }
  function duTick() {
    if (!DU || DU.st !== 'prompt' || !DU.o) return; const o = DU.o, now2 = Date.now(), sql = DU.task.sql;
    if (o.st === 'think' && now2 - o.t0 > o.think * (FAST() ? .01 : 1)) { o.st = 'type'; o.t1 = now2; }
    else if (o.st === 'type') { o.typed = Math.min(sql.length, Math.ceil(sql.length * (now2 - o.t1) / (o.T * (FAST() ? .002 : 1)))); if (o.typed >= sql.length) { o.st = 'run'; o.t2 = now2; } }
    else if (o.st === 'run' && now2 - o.t2 > (FAST() ? 5 : 800)) {
      if (o.wrong) { o.tries++; o.wrong = rnd() < .25; o.T *= .55; o.st = 'type'; o.t1 = now2; o.typed = 0; DU.oline = 'Their query ran and came back wrong. They start again.'; }
      else return duEnd(DU.mode === 'watch' ? DU.w.who : 1);
    }
    const s = $('#du-oq'); if (s) s.innerHTML = o.st === 'think' ? '<i class="cap2">thinking…</i>' : (DU.mode === 'watch' ? hlq(sql.slice(0, o.typed)) : veil(hlq(sql.slice(0, o.typed)))) + (o.st === 'type' ? '<span class="du-caret"></span>' : '');
    const p = $('#du-op'); if (p) p.textContent = o.st === 'think' ? '' : o.st === 'run' ? 'running it…' : `${Math.round(100 * o.typed / sql.length)}%`;
    const l = $('#du-ol'); if (l) l.textContent = DU.oline || '';
  }
  // round over: w = 0 you, 1 them
  function duEnd(w, mine) {
    if (!DU || DU.st !== 'prompt') return; clearInterval(DU.timer); DU.st = 'after'; DU.score[w]++; DU.mine = mine || '';
    const me = DU.mode === 'watch' ? DU.a : 'me', them = DU.mode === 'watch' ? DU.b : DU.opp;
    if (DU.mode === 'watch') { const win = w ? DU.b : DU.a, lose = w ? DU.a : DU.b; DU.cancelStrike = strike(win, lose); }
    else if (w) DU.cancelStrike = strike(them, 'me', () => Scene.FX.swing(them, 'me', 'hit', undefined, true));
    else {
      Scene.FX.swing('me', them, S.path === 'mage' ? 'spell' : 'hit');
      DU.cancelStrike = Scene.playHumanAction(them, 'me', 'hit', FAST() ? 1 : 300);
    }
    const need = 2; DU.done = DU.score[0] >= need || DU.score[1] >= need; duDraw();
  }
  function duRun() {
    if (!DU || DU.st !== 'prompt' || DU.mode === 'watch') return; const sql = $('#sql').value; if (!sql.trim()) return toast('Write a query first');
    const res = Engine.grade(DU.task, sql); S.stats.q++;
    if (res.ok) { S.stats.ok++; trainSql(res.used || [], DU.c, sql); if (DU.mode === 'practice') { const d = DU.dummy; Scene.FX.swing('me', d, S.path === 'mage' ? 'spell' : 'hit'); hurtDummy(d); Scene.FX.hit(d, '✓', '#ffe9a0'); DU.n = (DU.n || 0) + 1; DU.task = djTask(DU.c); DU.out = `<div class="verdict ok"><p>Clean hit. ${DU.n} so far. Here's another.</p></div>`; save(); return duDraw(); } save(); return duEnd(0, sql); }
    $('#f-out').innerHTML = `<div class="verdict err">${practiceGradeCaption(res)}<p>${esc(res.err || res.msg || 'Not the answer yet.')}</p></div>`; fitDU();
  }
  const fitDU = () => {if(DU)fitPanel();};
  const pips = n => '●'.repeat(n) + '○'.repeat(Math.max(0, 2 - n));
  function duDraw() {
    const el = $('#fight'), D = DU; let h = '';
    if (D.mode === 'practice') h = `<div class="f-head"><div><b>Training dummy</b><small>${CIRCLE[D.c]} Circle · no risk, no reward but practice</small></div><div class="f-btns"><button class="btn sm quiet" data-a="dudone">Done</button></div></div><p class="ask">${esc(D.task.ask)} ${needLine(D.task)}</p><div id="f-out">${D.out}</div>${kbHTML(D.task, D.c, 'Strike', true)}`;
    else if (D.mode === 'watch') {
      const [x, y] = D.w.who ? [D.b, D.a] : [D.a, D.b];
      h = `<div class="f-head"><div><b>${esc(D.a.name)} ${pips(D.score[0])} · ${pips(D.score[1])} ${esc(D.b.name)}</b><small>Watching · round ${D.round}</small></div><div class="f-btns"><button class="btn sm quiet" data-a="dudone">Stop watching</button></div></div><p class="ask">${esc(D.task.ask)}</p>`;
      if (D.st === 'prompt') h += `<p class="cap2"><b>${esc(x.name)}</b> is writing <span id="du-op"></span></p><pre class="code du-oq" id="du-oq"></pre><p class="cap2" id="du-ol"></p>`;
      else h += `<p class="cap2"><b>${esc(x.name)}</b> wins the round with:</p><pre class="code du-oq">${hlq(SqlEd.format(D.task.sql))}</pre><div class="row end">${D.done ? '<button class="btn solid" data-a="dudone">Done</button>' : '<button class="btn solid" data-a="dunext">Next round</button>'}</div>`;
    } else {
      const o = D.opp, lab = D.bout === 4 ? 'Against the master' : ['Round of sixteen', 'Quarter-final', 'Semi-final', 'Final'][D.bout];
      h = `<div class="f-head"><div><b>You ${pips(D.score[0])} · ${pips(D.score[1])} ${esc(o.name)}</b><small>${lab} · first to two rounds</small></div><div class="f-btns">${D.st === 'prompt' ? '<button class="btn sm quiet" data-a="duyield">Yield round</button>' : ''}</div></div><p class="ask">${esc(D.task.ask)} ${needLine(D.task)}</p>`;
      if (D.st === 'prompt') h += `<div class="du-strip">${portraitHTML({kind:'rival',r:D.r,name:o.name,dojoStudentIndex:o.dojoStudentIndex})}<div><small>${esc(o.name)} <span id="du-op"></span></small><pre class="code du-oq" id="du-oq"></pre><small id="du-ol" class="cap2"></small></div></div><div id="f-out"></div>${kbHTML(D.task, D.c, 'Strike', true)}`;
      else { const won = D.score[0] > D.score[1] && D.done, lost = D.done && !won;
        h += `<div class="verdict ${D.mine ? 'ok' : 'err'}"><p>${D.mine ? 'You took the round.' : `${esc(o.name)} took the round.`}</p></div><p class="cap2">${esc(o.name)}’s query:</p><pre class="code du-oq">${hlq(SqlEd.format(D.task.sql))}</pre>${D.mine ? `<p class="cap2">Yours:</p><pre class="code du-oq">${hlq(SqlEd.format(D.mine))}</pre>` : ''}<div class="row end">${D.done ? `<button class="btn solid" data-a="duover">${won ? 'You win the bout' : lost ? 'You lose the bout' : 'Go on'}</button>` : '<button class="btn solid" data-a="dunext">Next round</button>'}</div>`; }
    }
    el.innerHTML = h; el.className = 'st-' + (D.st === 'prompt' && D.mode !== 'watch' ? 'prompt' : 'after') + ' duel'; if (D.st === 'prompt' && D.mode !== 'watch') { mountQueryWorkspace(el);kbDraw(); kbFocus(); } duTick(); fitDU();
  }

  /* ----- the tournament: sixteen in a bracket, four bouts to win it, then the master ----- */
  const djOpp = (b, rd) => { const r = b.r, st = Dojo.STUDENTS(r); return [st[0], Dojo.TRAVEL[b.trav], st[1], Dojo.RIVAL][rd]; };
  function bracketHTML(bracket) {
    const name=index=>index==null?'':bracket.seats[index].me?'<b>You</b>':esc(bracket.seats[index].n);
    const rounds=['Round of sixteen','Quarter-finals','Semi-finals','Final'];
    return Dojo.bracketView(bracket).map((matches,round)=>'<section class="sec"><h2>'+rounds[round]+'</h2><ul class="brk">'+
      matches.map(({a,b,winner,state})=>'<li class="'+state+'">'+(a==null?'Awaiting qualifiers':name(a)+' <small>vs</small> '+name(b))+
        (winner!=null?' <small>· '+name(winner)+' advances</small>':state==='next'?' <small>· Your bout</small>':'')+'</li>').join('')+'</ul></section>').join('');
  }
  function djBoard(r) {
    const fee=Dojo.bracketFee(r);
    if(fee==null)return;
    const bracket=S.djb?.r===r?S.djb:null, status=DJ(r), frame={layout:'directory',title:tName(r)+' tournament'};
    if(Dojo.bracketActive(bracket))return sheet('<p>First to two rounds wins the bout.</p>'+bracketHTML(bracket)+
      '<button class="btn solid" data-a="djfight">Fight the next bout</button>',frame);
    sheet('<p>Sixteen entrants · Win four bouts to face the master.</p>'+
      (status.champ?'<p>You won the bracket'+(status.master?' and beat the master':'')+'.</p>':'')+
      (bracket?bracketHTML(bracket):'')+
      '<button class="btn solid" data-a="djsign"'+(S.gold<fee||Dojo.bracketActive(S.djb)?' disabled':'')+'>'+
      'Enter for '+coin(fee)+' gold</button>',frame);
  }
  function djFight() { const b = S.djb, r = b.r, o = djOpp(b, b.round), e = Scene.find(x => x.name === o.name && x.dojoDynamic) || null; boutStart(r, b.round, o, e); }
  function boutStart(r, bout, o, e) {
    closeSheet(); closeSay(); Scene.ents().filter(x => x.spar).forEach((x, k) => { x.spar = 0; x.npcFacing = 0; if (x !== e) Scene.hallMove(x, 10, k ? 3 : 2); });
    let opp = e;
    if (!opp) { opp = Scene.hallAdd(dojoEnt(o, 'foe', 8, 4, { npcFacing: 2 })); } else { Scene.hallMove(opp, 8, 4); opp.npcFacing = 2; }
    Scene.hallHop(5, 4); Scene.FX.face(opp); duOpen({ mode: 'duel', r, bout, opp, oppData: o });
  }
  function boutOver() {
    const d = DU, won = d.score[0] > d.score[1], r = d.r; duClose(true); Scene.playHumanAction(d.opp, 'me', 'guard', 500);
    if (d.bout === 4) { const st = DJ(r); if (won && !st.master) { st.master = 1; const pd = !!A.djp['m' + r]; if (!pd) { A.djp['m' + r] = 1; const P2 = Object.assign({ id: 'i' + rid(), rarity: 'unique', unique: 1, tier: r }, JSON.parse(JSON.stringify(Dojo.PRIZES[r - 1]))); give(P2); S.gold += 60 * r; S.blessd = (S.blessd || 0) + 1; if (r >= 5) (S.pscr = S.pscr || []).push(makePscr(r + 1)); setTimeout(() => toast(r >= 5 ? 'Also: a bless deed and a power scroll' : 'Also: a bless deed'), 900); } save(); const M = Scene.find(x => x.kind === 'master'); CE = M; const say = pd ? '"Good bout. The prize has already been claimed, but you’ve earned that win."' : Dojo.SAY[r - 1].win + (isMain() ? '\n\n' + Dojo.SAY[r - 1].ilva.join(' ') : ''); return dlg(M || { name: Dojo.MASTERS[r - 1].name, pt: Dojo.MASTERS[r - 1].pt }, say, [pd ? { t: 'Thanks', a: 'closesheet' } : { t: 'Take the prize', n: Dojo.PRIZES[r - 1].name, a: 'closesheet' }]); }
      save(); render(); return toast(won ? 'You beat the master again.' : 'The master wins. Try again any time.'); }
    const b = S.djb, reply=d.bout===1?Dojo.travellerResult(b.trav,won):''; if (!won) { if(b.round===3)DJ(r).sorrelLost=1; b.out = 1; save(); render(); return reply?dlg(d.opp,reply,[bye]):toast(`${d.opp.name} advances. You can enter the tournament again at the board.`); }
    if (b.round === 3) { DJ(r).sorrel = 1; }
    b.round++; if (b.round === 4) { const st = DJ(r); st.champ = 1; let purse=0; if (!A.djp['c' + r]) { A.djp['c' + r] = 1; purse=120*r;S.gold += purse; } S.djb = null; save(); render(); const M = Scene.find(x => x.kind === 'master');
      const so = Scene.find(x => x.kind === 'sorrel'); if (so) Scene.playHumanAction(so, 'me', 'guard', 500);
      setTimeout(() => { CE = M; dlg(M, `"You’ve won the ${tName(r)} tournament.${purse ? ` Here’s your purse of ${purse} gold.` : ''} When you’re ready for another bout, I’ll face you myself."`, [{ t: 'Spar the master', n: 'first to two rounds', a: 'djmaster' }, { t: 'Later', a: 'closesheet' }]); }, 500);
      return toast(purse ? `+${purse} gold · Champion of the ${tName(r)} dojo` : `Champion of the ${tName(r)} dojo. The purse was already paid.`); }
    save(); render(); if(reply)return dlg(d.opp,reply,[bye]); toast(`Through to the ${['', 'quarter-final', 'semi-final', 'final'][b.round]}`);
  }

  /* ----- Odalys and the dummy: the first thing you see in Tallyport ----- */
  const sparTurns = [
    ['order_id', 'Show the receipt numbers.', 'SELECT chooses the order_id column.'],
    ['order_id, order_date', 'Show receipt numbers and purchase dates.', 'A comma separates the column names.'],
    ['*', 'Read the whole table.', 'A star asks for every column.']
  ];

  function startLessonSpar() {
    if (!ready || !Scene.inHall() || F || DU || Q) return;
    const students = [0, 1].map(i => Scene.find(e => e.kind === 'student' && e.i === i));
    if (students.some(e => !e)) return;
    if (ODX?.students) closeLessonSpar(false, true);
    closeSay();
    ODX = { owner:S, students, turn:0, phase:'action', chunks:0, paused:false };
    pauseSparring(true);
    Scene.FX.lock(true);
    $('#fight').hidden = false;
    $('#nav').hidden = true;
    $('#world-contact').hidden = true;
    drawLessonSpar();
  }

  function drawLessonSpar() {
    const match = ODX, [columns, question, note] = sparTurns[match.turn];
    const [attacker, defender] = match.turn % 2 ? [...match.students].reverse() : match.students;
    const done = match.phase === 'done', el = $('#fight');
    Scene.FX.lesson(match.students, match.turn % 2, true);
    const button = (action, label, solid = false, disabled = false) => '<button class="btn sm ' + (solid ? 'solid' : 'quiet') +
      '" data-a="' + action + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
    const editor = ['inspect','write','run'].includes(match.phase);
    const sql = 'SELECT ' + columns + ' FROM orders';
    const chunks = ['SELECT ', columns + ' ', 'FROM orders'];
    const task = { ask:question, sql, tables:['orders'], kw:['SELECT','FROM'], schemaOnly:true,
      sparPreview:{ cols:FirstDay.columns, rows:FirstDay.rows } };
    const labels = { inspect:'Write', write:'Next SQL step', run:'Run', result:'Watch strike', landed:'Next turn' };
    el.className = 'lesson-spar ' + (editor ? 'st-prompt' : 'st-after');
    el.dataset.sparPhase = match.phase;
    const narration = match.phase === 'action' ? (match.turn===0 ? 'Watch how a query sets up the strike.' : 'Watch the next query.') :
      match.phase === 'inspect' ? 'Each row of orders is one purchase. Look at the four columns.' :
      match.phase === 'write' && match.chunks === 0 ? 'SELECT starts the query.' :
      match.phase === 'write' && match.chunks === 2 ? 'FROM names the source table.' :
      match.phase === 'result' ? 'Now watch how the strike lands.' :
      match.phase === 'striking' ? 'Watch the defender.' : note;
    el.innerHTML = '<div class="f-head"><div><b>Sparring · ' + (match.turn+1) + '/3</b></div>' +
      '<div class="f-btns">' + (done ? button('sparreplay','Replay') : button('sparpause',match.paused ? 'Resume' : 'Pause',false,match.phase === 'striking')) +
      button('sparskip',done ? (S.seen['intro.practice'] ? 'Done' : 'Try the dummy') : 'Skip',done) + button('sparexit','Leave') + '</div></div>' +
      '<div class="battle-question"><p class="ask">' + (match.phase === 'action' ? 'Start with Attack.' : question) + '</p></div>' +
      (editor ? '<div class="spar-watch" inert>' + kbHTML(task,1,'Run',true,null) + '</div>' : '') +
      '<div class="f-result" aria-live="polite">' + (match.result ? tableHTML(match.result) : '') +
      '<p>' + (match.phase === 'landed' || done ? esc(attacker.name + ' strikes ' + defender.name + ' at the ' + sparOpening(match.turn) + '.') : '<b>Odalys</b> '+esc(narration)) + '</p></div>' +
      (match.phase === 'action' ? combatButton({ id:'attack', slot:null, name:'Attack', discipline:'swords' }, 'sparadvance', match.paused) :
        done || ['run','striking'].includes(match.phase) ? '' : button('sparadvance',labels[match.phase],true,match.paused));
    if (editor) {
      KB.list = match.phase === 'inspect' || (match.phase === 'write' && match.chunks === 2) ? 'tables' : 'cmd';
      task.columns = {orders:task.sparPreview.cols};
      kbDraw();
      const input = $('#fight #sql');
      input.readOnly = true;
      input.value = chunks.slice(0, match.chunks).join('');
      hlSync();
      const active = match.phase === 'inspect' ? '[data-a=ftables]' : match.phase === 'run' ? '[data-fn=run]' :
        match.chunks <= 1 ? '[data-ins=SELECT]' : '[data-ins=FROM]';
      const control = el.querySelector(active);
      control?.classList.add('spar-active');
      if (match.phase === 'run' && control) {
        // Keep the real Run control in its normal location while the rest of the editor is observed.
        const workspace = el.querySelector('.spar-watch');
        workspace.inert = false;
        input.tabIndex = -1;
        for (const group of workspace.querySelectorAll('.battle-query-reference,.battle-query-symbols,.battle-query-keys')) group.inert = true;
        control.disabled = match.paused;
      }
      if (match.phase === 'write' && match.chunks === 2) {
        for (const column of columns.split(', ')) el.querySelector('[data-ins="' + column + '"]')?.classList.add('spar-active');
        const symbol = columns === '*' ? '*' : columns.includes(',') ? ',' : null;
        if (symbol) el.querySelector('.battle-query-symbols [data-k="' + symbol + '"]')?.classList.add('spar-active');
      }
    }
    fitPanel();
    clearTimeout(match.timer);
    if (!match.paused && !done && match.phase !== 'striking') {
      match.timer = setTimeout(() => { if (ODX === match) advanceLessonSpar(); }, match.phase === 'write' ? 2200 : match.phase === 'landed' ? 2600 : 5000);
    }
  }

  const sparOpening = turn => ['wrist','shoulder','side'][turn];

  function advanceLessonSpar() {
    const match = ODX;
    if (!match?.students || match.paused || match.phase === 'done' || match.phase === 'striking') return;
    if (S !== match.owner || !Scene.inHall()) return closeLessonSpar(false, true);
    const [attacker, defender] = match.turn % 2 ? [...match.students].reverse() : match.students;
    if (match.phase === 'action') {
      cmdTeach('intro');
      match.phase = 'inspect';
    } else if (match.phase === 'inspect') {
      match.phase = 'write';
    } else if (match.phase === 'write') {
      if (++match.chunks === 3) match.phase = 'run';
    } else if (match.phase === 'run') {
      const sql = $('#fight #sql').value;
      match.result=Engine.readTask(FirstDay.deckTask,sql);
      match.phase = 'result';
    } else if (match.phase === 'result') {
      match.phase = 'striking';
      match.cancelStrike = playSparStrike(attacker, defender, 'attack', () => {
        if (ODX !== match) return;
        const opening = sparOpening(match.turn);
        Scene.FX.swing(attacker, defender, 'hit', null, true);
        Scene.FX.hit(defender, opening[0].toUpperCase()+opening.slice(1)+'!', '#ffe9a0');
        match.phase = match.turn === 2 ? 'done' : 'landed';
        if (match.phase === 'done') { S.seen['intro.spar'] = 1; save(); }
        drawLessonSpar();
      });
    } else {
      match.turn++;
      match.result = null;
      match.chunks = 0;
      match.phase = 'action';
    }
    drawLessonSpar();
  }

  function toggleLessonSpar() {
    if (!ODX?.students || ODX.phase === 'striking') return;
    ODX.paused = !ODX.paused;
    drawLessonSpar();
  }

  function closeLessonSpar(proceed, quiet = false) {
    const match = ODX;
    ODX = null;
    if (!match) return;
    clearTimeout(match.timer);
    match.cancelStrike?.();
    pauseSparring(false);
    Scene.FX.lock(false);
    Scene.FX.lesson();
    Scene.FX.inset(0);
    if (!match.students) Scene.FX.viewport({});
    if (match.students) {
      $('#fight').hidden = true;
      $('#fight').replaceChildren();
      $('#nav').hidden = false;
    }
    if (!quiet) render();
    if (proceed && match.owner === S && !S.seen['intro.practice']) beginFirstQuiz();
  }

  function beginFirstQuiz() {
    if (!S.met['1.0']) {
      S.met['1.0'] = 1;
      S.tut = Math.max(S.tut, 1);
      for (const id of ['c101','c102']) S.done[id] ||= { t:now(), tries:0, hint:0 };
      S.gold += 25;
      renderHud();
      toast('Odalys gives you 25 gold.');
    }
    cmdTeach('intro');
    save();
    openDummyQuiz();
  }

  function odx(n) {
    const o = Scene.find(x => x.kind === 'odalys'), dummy = Scene.find(x => x.kind === 'dummy' && x.i === 9);
    if (!o || !dummy || ODX) return;
    closeSay();
    if (n !== 1) return startLessonSpar();
    const demo = ODX = { owner:S };
    pauseSparring(true);
    Scene.FX.lock(true);
    Scene.FX.lesson([o,dummy]);
    demo.cancelStrike = playSparStrike(o, dummy, 'attack', () => {
      if (ODX !== demo) return;
      Scene.FX.swing(o, dummy, 'hit', null, true);
      Scene.FX.hit(dummy, 'Crack!', '#ffe08a');
      hurtDummy(dummy, true);
      demo.timer = setTimeout(() => {
        if (ODX !== demo || S !== demo.owner) return;
        closeLessonSpar(false, true);
        CE = o;
        const students = [0,1].map(i => Scene.find(e => e.kind === 'student' && e.i === i));
        const names = students.map(e => e?.name.split(' ')[0]).filter(Boolean).join(' and ');
        dlg(o, '“That struck cleanly. Watch how '+(names || 'my students')+' take their turns.”', [{ t:'Watch the match', a:'odx', d:{ n:2 } }]);
      }, FAST() ? 60 : 550);
    });
  }

  let trackedCache=null, taskArrow=null, taskContacts=null;
  function reidTasks(add) {
    const reid=ReidLessons.state(S);
    if(reid.seen?.welcome)add('lesson.dock-cat','Reid’s lessons','Look at the Dock Cat on the quay',
      {kind:'npc',role:'dockcat',region:1},reid.cat?'complete':'available');
    if(reid.seen?.['liberty-cap'] && S.farmGoods?.['specimen:fungus-liberty-cap'])add('lesson.liberty-cap','Reid’s lessons',
      'Study the Liberty Cap in your Bag',{kind:'menu',tab:'bag'},'available');
    if(S.ecologyMastery || S.farmGoods?.['specimen:fungus-wavy-cap'] && masteryEligible())add('fishing.mastery','Fishing','Study Fishing mastery in your Bag',
      {kind:'menu',tab:'bag'},S.ecologyMastery?'complete':'available');
    for(const [id,title] of Object.entries(ReidLessons.titles)){
      const done=ReidLessons.completed(S,id),active=reid.active===id;
      if(!done && !active && !(S.tut>=1 && reid.seen?.welcome))continue;
      const destination=!active?{kind:'npc',role:'reid',region:1}:
        id==='fishing'&&!ReidLessons.ownsRod(S)?{kind:'npc',role:'tamsin',region:1}:
        id==='fishing'?{kind:'spot',id:'piercast',region:1}:
        id==='water'?{kind:'farmnursery',region:1}:
        id==='taming'?{kind:'npc',role:'dockcat',region:1}:
        id==='tonic'?{kind:'lessonBench',region:1}:
        reid.gathered?{kind:'farmmarket',region:1}:{kind:'farmplant',farmKey:FarmField.lessonOatsKey,region:1};
      const action=!active?'Meet Reid · '+title:id==='oats'&&reid.gathered?'Take wild oats to the farm market':title;
      add('lesson.'+id,'Reid’s lessons',action,destination,done?'complete':active?'active':'available');
    }
  }
  function errandTasks(add,date) {
    for(const job of currentErrands(date)){
      const ready=errandReady(job),delivery=job.type==='deliver',find=job.type==='find';
      const target=ready?{kind:'home',hid:job.id}:delivery?{kind:'home',hid:job.to}:
        find?{kind:'poi',pid:job.at}:job.type==='hunt'?{kind:'mon',tpl:job.tpl}:
        job.item==='mat'?{kind:'node'}:job.item==='fish'?{kind:'fish'}:{kind:'resource',id:job.item};
      add('errand.'+job.id+'.'+(job.acceptedOn||job.beginnerDeliveryDay||'legacy'),'Errands',ready?'Report to '+job.from:job.what,
        target&&{...target,region:job.r},'active',job.n?{label:job.x,current:Math.min(job.n,errandCount(job)),total:job.n}:null);
    }
    for(const [hid,finished] of Object.entries(S.er.d))if(finished===date){
      const home=Scene.sites().find(site=>site.id===hid);
      if(home)add('errand.done.'+hid+'.'+date,'Errands','Errand for '+home.name,null,'complete');
    }
  }
  function dailyDrillTasks(add,date,regionId) {
    if(S.stats.ok>=4){
      const drills=S.rounds?.day===date?S.rounds:null, count=drills?.tasks.filter(x=>x.done).length||0;
      add('drills.'+date,'Town work','Visit a daily drill board',{kind:'board',region:regionId},drills?.claimed?'complete':drills?'active':'available',
        {label:'Daily drills',current:count,total:5});
      for(const [i,drill] of (drills?.tasks||[]).entries()){
        const definition=BOUNTIES.find(b=>b.id===drill.tpl);
        if(definition)add('drill.'+date+'.'+i,'Daily drills',definition.title,{kind:'board',region:regionId},drill.done?'complete':'available');
      }
    }
  }
  function knownTaskDungeons() {
    return new Set([...Object.keys(S.dungeons||{}),...Object.keys(S.knownEntrances||{}).filter(k=>S.knownEntrances[k])]);
  }
  function dungeonTasks(add,date,entrances) {
    for(const key of entrances){
      const r=Number(key);
      if(!Number.isInteger(r)||r<1||r>8)continue;
      const p=S.dungeons?.[r],today=p?.day===date, floors=Dungeons.get(r).floors.length;
      const missing=today?DungeonProgress.missing(p,floors):Array.from({length:floors-1},(_,i)=>i);
      const done=today&&p.claimed?.vault, f=missing[0]??floors-1;
      const kind=missing.length?'seal':today&&p.deepBoss?'chest':'keeper';
      const action=missing.length?'Recover the seal on floor '+(f+1):kind==='chest'?'Open the vault chest':'Defeat the vault guardian';
      add('vault.'+r+'.'+date,'Dungeons',tName(r)+' · '+action,{kind,region:r,floor:f},done?'complete':DG?.r===r?'active':'available',
        {label:'Floor seals',current:floors-1-missing.length,total:floors-1});
    }
  }
  function professionTasks(add,regionId) {
    const order=A.worlds[A.world]?.advancementOrders?.active?.[S.uid];
    if(order){
      const state=AdvancementOrders.progress(order,A.worlds[A.world].farm?.time||0),definition=AdvancementOrders.catalog.find(row=>row.id===order.order);
      const task=state.tasks?.find(t=>t.done<t.count);
      const needsSites=definition?.distinctSites>state.sites;
      const next=task?.kind||(needsSites?Object.keys(definition.needs)[0]:null);
      const kind={'water-inspection':'fish','animal-observation':'farmwild',fish:'fish',field:'farmplant',tame:'farmwild',
        uncommon:'bench',tonic:'bench',scroll:'bench',shelf:'bench',chest:'bench',spellscroll:'bench'}[next];
      const inspection=['water-inspection','animal-observation'].includes(next);
      const destination=state.ready?{kind:'master',region:regionId}:inspection?{kind:'inspection',id:next}:kind?{kind,region:regionId}:null;
      add('order.'+order.id,'Advancement orders',state.ready?(order.review?'Deliver your order':'Review your SQL at the desk'):
        task?'Complete '+task.kind+' work':needsSites?'Work at another site':'Finish the active shift',destination,'active',
        task?{label:task.kind,current:task.done,total:task.count}:needsSites?{label:'Sites',current:state.sites,total:definition.distinctSites}:null);
    }
    const work=S.curriculumPractical;
    if(work){
      const profession=ProfessionCurriculum.catalog().professions.find(p=>p.id===work.profession);
      const kind={harvesting:'farmplant',taming:'farmwild',fishing:'fish',smith:'bench',alchemy:'bench',carpentry:'bench',inscription:'bench',arms:'student',cartography:'cartographer'}[work.profession];
      add('practical.'+work.key,'Profession jobs',work.earned?'Report to the nursery instructor':
        'Complete your '+(profession?.name||work.profession)+' job'+(work.output?' · '+work.output:''),
        work.earned?{kind:'farmnursery',region:1}:kind?{kind,region:regionId}:null);
    }
  }
  function journalTasks(add,entrances) {
    for(let r=1;r<=8;r++){
      const dojo={kind:'master',region:r};
      if(S.techniques?.dojo?.[r] || (!gOn() || S.tut>=3) && (r===S.region || S.been?.[r]))add('techniques.'+r,'Technique training','Complete free technique training at '+tName(r),dojo,
        S.techniques?.dojo?.[r]?'complete':'available');
      if(!isMain())continue;
      if(r>1 && S.dj?.[r-1]?.sorrel && Dojo.NOTES[r-2])add('note.'+r,'Journal',
        'Read the note at the '+tName(r)+' dojo',{kind:'rnote',region:r},S.djn?.[r]?'complete':'available');
      if(S.letter && (S.region===r||S.been?.[r]) && IlvaStory.stage(S)==='work' && !S.ilvaWork?.[r])add('work.'+r,'Journal',
        'Complete a Circle Master exercise in '+tName(r),r===1?{kind:'npc',role:'odalys',region:1}:{kind:'npc',region:r,i:0},'available',
        {label:'Regions worked',current:IlvaStory.memories(S).length,total:IlvaStory.requiredMemories});
      if(entrances.has(String(r)) && S.letter && (S.dungeons?.[r]?.storyKeeper||S.tabs?.[r])){
        const floor=Dungeons.get(r).storyFloor,defeated=S.dungeons?.[r]?.storyKeeper;
        add('scroll.'+r,'Journal',defeated?'Read the scroll in the '+tName(r)+' dungeon':'Find the keeper in the '+tName(r)+' dungeon',
          {kind:defeated?'ltable':'storyKeeper',region:r,floor},S.tabs?.[r]?'complete':'available');
      }
      if(S.jr?.[r] || S.letter && Scene.surveyedSpot('page'+r))add('page.'+r,'Journal','Find the journal page near '+tName(r),
        {kind:'page',region:r},S.jr?.[r]?'complete':'available');
    }
    if(isMain()&&!PracticeBoot.active){
      if(S.letter||S.seen['intro.practice']||haveT(1)||S.boss[1]||S.dj?.[1]?.ranked)
        add('letter','Journal','Ask Odalys about the letter',{kind:'npc',role:'odalys',region:1},S.letter?'complete':'available');
      if(S.letter && S.dj?.[8]?.ranked)add('archive','Journal','Ask the Aldermoot master about the archive',
        {kind:'master',region:8},S.archive||S.tabs?.[8]?'complete':'available');
      if(['ready','complete'].includes(IlvaStory.stage(S)))add('tower.visit','Journal','Visit the harbor tower',
        {kind:'lookout',region:1},S.ending?'complete':'available');
    }
  }
  function householdTasks(add,regionId) {
    const farm=A.worlds[A.world].farm;
    if(farm && (!gOn()||ReidLessons.state(S).seen?.welcome)){
      for(const [species,sighting] of Object.entries(farm.sightings||{})){
        const attempt=sighting.attempt,animal=Farm.animals[species];
        if(attempt?.owner!==S.uid || !animal || sighting.retreat>farm.time)continue;
        add('taming.'+sighting.life,'Household work','Continue taming the '+animal.name,
          {kind:'sighting',species,region:animal.region,pos:sighting.pos},'active',
          {label:'Taming',current:attempt.tamed,total:100});
      }
      const day=Farm.currentDay(farm),sold=farm.baker?.day===day?farm.baker.sold:0;
      for(const [skill,label] of [['farming','Farming'],['harvesting','Foraging'],['taming','Taming']]){
        const count=FarmField.job(farm,skill);
        add('nursery.'+day+'.'+skill,'Household work',label+' job at the nursery',{kind:'farmnursery',region:regionId},count>=2?'complete':'available',
          {label:'Jobs today',current:count,total:2});
      }
      if(sold||S.farmGoods?.[Farm.sample('oats')])add('baker.'+day,'Household work','Sell oats at the farmers’ market',
        {kind:'farmmarket',region:regionId},sold>=5?'complete':'available',{label:'Oats supplied',current:sold,total:5});
    }
  }
  function legacyObjective() {
    if(gid()==='chest'&&S.dungeons?.[DG?.r]?.day===dayKey() && S.dungeons[DG.r].claimed?.tutorialKey)return 'Guardian defeated · open the starter chest';
    return S.met['1.0'] && !S.seen['intro.practice'] && gid()==='odalys' ? 'Practice your first ability with Odalys in the dojo' : GD[S.gd].ob;
  }
  function currentGuideStep() {
    if(!boatActive())return gOn()?{id:gid(),action:legacyObjective(),say:!!GD[S.gd].say,target:gid()==='bag'?{kind:'menu',tab:'bag',itemId:S.gk}:{kind:'guide-step'}}:null;
    const phase=S.prologue.phase,tool=Prologue.toolFor[phase];
    if(tool && S.prologue.tools?.includes(tool))return {id:phase,action:'Talk to Tamsin',target:{kind:'ship',id:'tamsin'}};
    if(tool)return {id:phase,action:'Open '+(tool==='hero'?'Skills':tool==='map'?'Map':tool==='bag'?'Bag':'Ledger'),target:{kind:'menu',tab:tool}};
    if(phase==='walk')return {id:phase,action:'Walk over and talk to Tamsin',target:{kind:'ship',id:'tamsin'}};
    if(phase==='arrival')return {id:phase,action:'Walk across the gangplank onto the pier',target:{kind:'ship',id:'gangplank'}};
    return {id:phase,action:phase==='cargo'?'Help Tamsin with the rope':phase==='rescue'?'Take the rope':'Talk to Tamsin',target:null};
  }
  function trackedTasks() {
    if(!S?.path || !sceneUp || sceneOwner!==S)return {rows:[],selected:null,tamsinPending:false};
    const date=dayKey(), floor=DG?.f, regionId=S.region, boatPhase=boatActive()?S.prologue.phase:null;
    if(trackedCache?.actor===S && trackedCache.rev===S.rev && trackedCache.date===date &&
      trackedCache.boatPhase===boatPhase && trackedCache.floor===floor && trackedCache.region===regionId && trackedCache.id===S.trackedTask)return trackedCache;
    const guideStep=currentGuideStep();
    const intro=FirstDay.trackedObjectives?.(S,{isMain:isMain(),guideStep,dungeon:DG}) || {tasks:[],tamsinPending:false};
    const rows=intro.tasks.map(row=>{
      const item=row.target?.itemId && itemById(row.target.itemId);
      if(row.taskId==='dojo-return')return {...row,group:'Ranked bouts',progress:{label:'Dojo ranks',
        current:Object.values(S.dj||{}).filter(d=>d.ranked).length,total:8}};
      return item?{...row,action:row.action+' · '+item.name}:row;
    });
    function snapshot() {
      const selected=TaskTracking.selected(rows,S.trackedTask);
      trackedCache={actor:S,id:S.trackedTask,rev:S.rev,date,boatPhase,floor,region:regionId,rows,selected,tamsinPending:intro.tamsinPending};
      return trackedCache;
    }
    if(boatPhase)return snapshot();
    function add(taskId,group,action,target,status='active',progress) {
      rows.push({taskId,group,action,target,status,progress});
    }
    const target=sqlTeacher(S.sqlLesson);
    if(target)add('sql-lesson','SQL lessons','Study '+target.concept.title+' with '+target.name+' · '+tName(target.region),
      {kind:'student',role:'dojo',region:target.region,i:target.index},'available');
    rows.push(...TaskTracking.regional(S,{main:isMain(),showOffers:S.tut>=3 || !gOn(),hasRankTask:rows.some(row=>row.taskId==='dojo-return'),trials:SliceTrials,towns:TownQuests,regions:REGIONS,folk:FOLK,
      masters:Dojo.MASTERS,bosses:BOSSES,rumors:RUMORS,rumorReady}));
    const entrances=knownTaskDungeons();
    reidTasks(add);
    errandTasks(add,date);
    dailyDrillTasks(add,date,regionId);
    dungeonTasks(add,date,entrances);
    professionTasks(add,regionId);
    journalTasks(add,entrances);
    householdTasks(add,regionId);
    if(capitalRun()?.owner===capitalOwner())add('capital.open','Tournaments','Resume the Capital Open in the upstairs gallery',
      {kind:'gallery',region:8});
    const charter=BoatCharters.contract(S,A.world);
    if(charter)add('charter.'+charter.id,'Fishing','Return the empty charter skiff to the Tallyport boat seller',
      {kind:'boatseller',region:1},charter.returned?'complete':'active',{label:'Casts used',current:charter.reservations.length,total:BoatCharters.limit});
    return snapshot();
  }
  function legacyGuidePoint() {
    if(!gOn())return null;
    const step=GD[S.gd];
    if(step.id==='odalys')return Scene.taskDestination(S.met['1.0']&&!S.seen['intro.practice']?
      {kind:'dummy',i:9,region:1}:{kind:'npc',role:'odalys',region:1});
    if(Scene.inHall())return step.hall?.() || (step.id==='page'?step.arrow():null);
    if(Scene.inDungeon()!==(step.id==='chest'))return Scene.taskDestination({kind:'stairs',region:1,...(step.id==='chest'?{floor:0}:{})});
    if(step.id==='chest')return nearest(e=>e.tutorial&&!e.dead&&!e.dying)||nearest(e=>e.kind==='dcache'&&e.tutorial);
    if(step.id==='vault')return Scene.taskDestination({kind:'stairs',region:1});
    return step.arrow?.() || null;
  }
  function trackedDirection() {
    if(!sceneUp||!S?.path||Q||F||DU||rankedBout||tab!=='world')return null;
    const row=trackedCache?.actor===S && trackedCache.rev===S.rev && trackedCache.region===S.region &&
      trackedCache.floor===DG?.f ? trackedCache.selected : trackedTasks().selected;
    if(!row?.target)return null;
    const now=performance.now(), at=Scene.pos();
    if(!at)return null;
    if(taskArrow?.row===row && now<taskArrow.nextFrame)return taskArrow.point;
    const venue=Scene.venueState();
    const key=[row.taskId,row.stepId,S.region,DG?.f,venue?.id,venue?.f,...at].join('|');
    if(taskArrow?.row===row && taskArrow.key===key && now<taskArrow.until){taskArrow.nextFrame=now+80;return taskArrow.point;}
    let destination=row.target;
    if(destination.kind==='reid'){
      destination=trackedCache.rows.find(task=>task.taskId==='lesson.'+destination.lesson)?.target ||
        {kind:'npc',role:'reid',region:1};
    }
    let point=destination.kind==='guide-step'?legacyGuidePoint():Scene.taskDestination(destination);
    if(point && !DG && !Scene.inInterior() && Math.hypot(point[0]-at[0],point[1]-at[1])>8){
      const id='task:'+row.taskId+':'+point.join(',');
      point=Scene.cartographyGuide(id,null,{id,kind:'task',x:point[0],y:point[1],name:row.action})?.at||point;
    }
    taskArrow={key,row,point,until:now+400,nextFrame:now+80};
    return point;
  }
  function trackedBearingTarget() {
    if(!sceneUp||sceneOwner!==S||!S?.path||document.hidden||HOST.inputBlocked()||F||Q||DU||rankedBout||tab!=='world')return null;
    const {selected,rows}=trackedTasks(), target=selected?.target;
    if(target?.kind==='reid')return rows.find(task=>task.taskId==='lesson.'+target.lesson)?.target ||
      {kind:'npc',role:'reid',region:1};
    if(target?.kind!=='guide-step')return target;
    const region=1, npc=role=>({kind:'npc',role,region}), spot=id=>({kind:'spot',id,region});
    const dojo=()=>Scene.inHall()?npc('odalys'):spot('dojo1');
    switch(GD[S.gd]?.id){
      case 'folk':return {kind:'folk',region};
      case 'odalys':return Scene.inHall()&&S.met['1.0']&&!S.seen['intro.practice'] ?
        {kind:'dummy',i:9,region}:dojo();
      case 'fight':return {kind:'mon',region};
      case 'loot':return {kind:'corpse',region};
      case 'sell':return npc('stallkeep');
      case 'page':return dojo();
      case 'bank':return npc('banker');
      case 'tower':return spot('tower');
      case 'fish':return spot('piercast');
      case 'vault':return {kind:'stairs',region};
      case 'chest': {
        if(!DG)return {kind:'stairs',region};
        if(DG.r!==region||DG.f!==0)return null;
        const at=nearest(e=>e.tutorial&&e.kind!=='dcache'&&!e.dead)||
          nearest(e=>e.kind==='dcache'&&e.tutorial);
        return at?{kind:'point',space:'dungeon',region,floor:0,at}:null;
      }
      case 'road':return spot('boss1');
      default:return null;
    }
  }
  function highlightTaskItem(container) {
    const id=sceneUp && trackedTasks().selected?.target?.itemId;
    if(!id)return;
    for(const control of container.querySelectorAll('button[data-id]'))if(control.dataset.id===id)control.classList.add('tracked-item');
  }
  function taskCount(row) {
    const p=row?.progress;
    return p?(p.complete||p.current===p.total?'✓ ':'')+p.current+'/'+p.total:'';
  }
  function trackedList() {
    const {rows,selected}=trackedTasks(),groups=new Map();
    for(const row of [selected,...rows.filter(r=>r!==selected)].filter(Boolean)){
      const key=row.status==='complete'?'Completed':row===selected?'Tracking':row.group||'First day';
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    const sections=Array.from(groups,([group,tasks])=>'<details class="lesson task-group'+(group==='Tracking'?' task-group-tracking" open':'"')+'><summary>'+
      esc(group)+' · '+tasks.length+'</summary><ul class="tale plain">'+tasks.map(row=>'<li tabindex="-1" data-task-id="'+esc(row.taskId)+'"><b>'+
      (row===selected?'<span class="task-tracking-mark" role="img" aria-label="Currently tracked">➤</span> ':'')+esc(row.action)+'</b>'+
      (row.progress?'<small>'+esc(row.progress.label)+' · '+esc(taskCount(row))+'</small>':'')+
      (row.status==='complete'?'<small>✓ Completed</small>':
      '<button class="btn sm" data-a="'+(row===selected?'untracktask':'tracktask')+'" data-id="'+esc(row.taskId)+'">'+(row===selected?'Untrack':'Track')+'</button>')+'</li>').join('')+'</ul></details>').join('');
    return '<div class="task-directory">'+(sections||'<p>No current tasks.</p>')+'</div>';
  }
  function focusTaskRow(taskId) {
    if(tab!=='ledger'||lsub!=='tasks')return;
    const row=[...document.querySelectorAll('#view [data-task-id]')].find(el=>el.dataset.taskId===taskId);
    if(!row)return;
    row.closest('details').open=true;
    row.scrollIntoView({block:'nearest'});
    row.focus({preventScroll:true});
  }
  function selectTrackedTask(id) {
    if(staleDevice())return false;
    const previous=S.trackedTask;
    S.trackedTask=id;
    if(save())return true;
    if(previous===undefined)delete S.trackedTask;else S.trackedTask=previous;
    syncA();
    toast('Task selection could not be saved.');
    return false;
  }
  function renderTrackedHud() {
    const button=$('#tracked-task'), row=tab==='world'&&!F&&!Q&&!DU&&!PL&&$('#title').hidden?trackedTasks().selected:null;
    button.hidden=!row;
    if(!row)return;
    const action=button.firstElementChild, progress=button.lastElementChild;
    const preview=row.preview || row.action, count=taskCount(row);
    if(action.textContent!==preview)action.textContent=preview;
    if(progress.textContent!==count)progress.textContent=count;
    progress.hidden=!count;
    const label='Current task. '+row.action+(count?' · '+count:'');
    if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  }
  function objective() {
    if (!S.path) return 'Choose your path';
    if(gOn()||S.firstDay?.vaultIntro==='pending')
      return trackedTasks().rows.find(row=>row.taskId==='first-day')?.action || legacyObjective();
    if(DG){const p=DP.current(),missing=DungeonProgress.missing(p,Dungeons.get(DG.r).floors.length);return 'Floor '+(DG.f+1)+' · '+(p.claimed.vault?'Vault collected · explore or leave':missing.length?missing.length+' floor seals to recover':!p.deepBoss?'Find and defeat the vault boss':'Open the vault chest');}
    const circuit=[1,2,3,4,5,6,7,8], nextRank=circuit.find(r=>!S.dj?.[r]?.ranked);
    if(!isMain())return nextRank?`Win the ranked bout at the ${tName(nextRank)} dojo`:'You have earned all eight dojo ranks';
    if(S.won||S.boss?.[8])return 'Tallyport has its council seat';
    if(!SliceTrials.sponsored(S))return S.dj?.[1]?.ranked?'Speak to Hesper Coyle about representing Tallyport':
      'Win Tallyport’s ranked bout or speak to Varrick Stone';
    const nextMark=circuit.slice(0,7).find(r=>!S.boss?.[r]);
    if(nextRank&&(nextMark==null||nextRank<=nextMark))return `Win the ranked bout at the ${tName(nextRank)} dojo`;
    if(nextMark)return `Stand before ${BOSSES[nextMark-1].name} near ${tName(nextMark)}`;
    return 'Stand before the council in Aldermoot';
  }
  /* ---------- Brasswake Hold’em: six-seat no-limit hold'em in each town's card room. On each street you may put one COUNT query to the other hands. ---------- */
  let PK = null;
  const PK_TITLE = "Brasswake Hold'em";
  const STN = ['Before the flop', 'The flop', 'The turn', 'The river'];
  const cardHTML = (c, cls) => c == null ? `<span class="cd bk ${cls || ''}"></span>` : `<span class="cd s${Poker.SU(c)} ${cls || ''}">${Poker.RCH[Poker.R(c)].replace('T', '10')}<i>${Poker.SYM[Poker.SU(c)]}</i></span>`;

  const cashOut = () => { if (S.casino) { S.gold += S.casino.stack; S.casino = null; } };
  const capitalOwner = () => A.world + ':' + S.uid;
  const atPokerFloor = () => Scene.venueState()?.id === 'casino-8';
  const capitalRecord = () => A.capitalPoker;
  const capitalRun = () => capitalRecord()?.run;
  const capitalUnit = () => PK.open ? 'chips' : 'gold';
  const capitalOwnerExists = run => A.worlds.some((w,i)=>w.slots.some(s=>s && i+':'+s.uid===run.owner));

  function capitalLock(operation) {
    const owner = S;
    const check = () => {
      if (owner !== S || staleDevice()) {
        if(PK?.open)pkHide();
        return toast('Reload this game before returning to the Capital Open.');
      }
      return operation();
    };
    if (navigator.locks) return navigator.locks.request('brasswake-capital-poker',check);
    check();
  }
  function capitalWrite(record, gold = 0) {
    const prior = capitalRecord(), balance = S.gold;
    A.capitalPoker = record;
    S.gold += gold;
    if (save()) { renderHud(); return true; }
    A.capitalPoker = prior;
    S.gold = balance;
    syncA();
    toast('The poker record could not be saved. Free device storage or reload.');
    return false;
  }
  function capitalRoom() {
    const record = capitalRecord(), run = record?.run, weekend = CapitalPoker.weekend(new Date());
    const canEnter = weekend !== null && weekend > (record?.weekend || 0) && !run;
    const owner = run && run.owner === capitalOwner();
    const ownerExists = run && capitalOwnerExists(run);
    const registration = owner ? '<button class="btn solid" data-a="capitalresume">Resume Capital Open</button><button class="btn quiet" data-a="capitalforfeit">Forfeit entry</button>'
      : run && !ownerExists ? '<button class="btn quiet" data-a="capitalforfeit">Close the missing character’s entry</button>'
      : canEnter ? `<button class="btn solid" data-a="capitalenter"${S.gold < CapitalPoker.fee?' disabled':''}>Enter · ${CapitalPoker.fee} gold</button>` : '';
    const entryStatus = owner ? 'Your entry is saved.' : ownerExists ? `The entry belongs to ${esc(run.name)}.`
      : weekend === null ? 'Registration opens Saturday.' : !canEnter ? 'This account has used its entry for the weekend.'
        : atPokerFloor() ? `Purse · ${S.gold} gold` : 'Register upstairs.';
    const cash = CapitalPoker.stakes.map(({name,bb})=>`<li><b>${name}</b> · ${bb/2}/${bb} blinds · ${20*bb}–${100*bb} gold</li>`).join('');
    const results = (record?.results || []).slice(0,6).map(r=>`<li><b>${esc(r.champion)}</b> · ${r.weekend} · ${esc(r.player)} ${r.place ? 'placed #'+r.place+' · '+r.prize+' gold' : 'forfeited'}</li>`).join('');
    sheet(`<h2>Aldermoot poker room</h2><h3>Capital Open</h3><p>Saturday and Sunday · 10 tables · 60 seats</p><p>500 gold to enter · 2,000 chips · 10/20 starting blinds</p><p>${entryStatus}</p><div class="row">${atPokerFloor()?registration:''}</div><details><summary>Prizes · 30,000 gold</summary><ol>${CapitalPoker.prizes.map(n=>'<li>'+n+' gold</li>').join('')}</ol></details><h3>Weekday tables</h3><ul class="pk-rules">${cash}</ul><h3>Winners’ board</h3>${results?'<ul class="pk-rules">'+results+'</ul>':'<p>The board awaits its first champion.</p>'}`);
  }
  function capitalStart(resume) {
    if (!atPokerFloor() || PK) return;
    if (resume) {
      const run = capitalRun();
      if (!run || run.owner !== capitalOwner()) return capitalRoom();
      if (run.hand) {
        try { PK = CapitalPoker.unpack(run.hand); }
        catch (_) { return toast('This saved hand could not be opened.'); }
        PK.open=true; PK.room=Poker.ROOM[7];
        pkOpenTable();
        return pkStep();
      }
      return capitalDeal();
    }
    const record = CapitalPoker.enter(capitalRecord(),new Date(),capitalOwner(),S.name,S.gold,rid());
    if (record && capitalWrite(record,-CapitalPoker.fee)) capitalDeal();
  }
  function capitalDeal() {
    const record = structuredClone(capitalRecord()), run = record.run;
    const seats = CapitalPoker.tables(run).find(seats=>seats.some(e=>e.id===0));
    const previousHand = PK?.h?.over ? {summary:pkRecord()} : undefined;
    const h = CapitalPoker.deal(run,seats);
    PK = {open:true, r:8, room:Poker.ROOM[7], bb:h.bb, buy:CapitalPoker.starting, h, handNo:run.round+1, tableNumber:seats[0].table+1,
      names:['You',...seats.slice(1).map(e=>CapitalPoker.name(run,e.id))],
      bots:[null,...seats.slice(1).map(e=>Poker.mkBot(CapitalPoker.profile(e.id),seats.length))], T:Poker.mkTable(seats.length),
      previousHand,log:[],last:h.stack.map(()=>''),reads:[],moves:[],readSt:-1,streetSeen:-1,reading:false,size:0,busy:false,settled:false,result:'',draft:''};
    PK.bots.slice(1).forEach((bot,i)=>Poker.botStart(bot,h,i+1));
    run.hand = CapitalPoker.pack(PK);
    if (!capitalWrite(record)) return pkHide();
    pkOpenTable();
    pkStep();
  }
  function capitalCheckpoint() {
    const record = structuredClone(capitalRecord());
    record.run.hand = CapitalPoker.pack(PK);
    if (!capitalWrite(record)) { pkHide(); return false; }
    return true;
  }
  function capitalEnd() {
    const record = structuredClone(capitalRecord()), run = record.run;
    const before = CapitalPoker.tables(run).flat().length;
    const hand = PK.h;
    CapitalPoker.round(run,hand);
    const remaining = CapitalPoker.tables(run).flat().length;
    PK.settled = true;
    const winners = hand.won.flatMap((amount,i)=>amount?[PK.names[i]+' +'+amount]:[]).join(' · ');
    PK.result = winners+' chips';
    if (before > 6 && remaining <= 6 && !run.finish) PK.result += ' · You reached the money and the final table.';
    if (run.finish) {
      while (run.champion === null) CapitalPoker.round(run);
      const finish = run.finish, champion = CapitalPoker.name(run,run.champion);
      PK.finish = true;
      PK.result += ` · Place #${finish.place}${finish.tie>1?' (tie)':''} · ${finish.prize} gold · Champion ${champion}`;
      if (!capitalWrite(record,CapitalPoker.complete(record))) return pkHide();
    } else {
      run.hand = CapitalPoker.pack(PK);
      if (!capitalWrite(record)) return pkHide();
    }
    PK.busy = false;
    PK.reading = false;
    pkDraw();
  }
  function capitalForfeit(confirm) {
    const current = capitalRun();
    if (!current || !atPokerFloor() || PK) return;
    if (current.owner !== capitalOwner() && capitalOwnerExists(current)) return;
    if (!confirm) return sheet('<h2>Forfeit Capital Open?</h2><p>Your weekend entry is spent and pays no prize.</p><div class="row"><button class="btn quiet" data-a="capitalroom">Keep the entry</button><button class="btn solid" data-a="capitalconfirm">Forfeit</button></div>');
    const record = structuredClone(capitalRecord());
    CapitalPoker.withdraw(record.run);
    while (record.run.champion === null) CapitalPoker.round(record.run);
    CapitalPoker.complete(record,true);
    if (capitalWrite(record)) capitalRoom();
  }
  function pkRoom(r,table) {
    const room = Poker.ROOM[r - 1];
    const stake = table && r===8 && atPokerFloor() && CapitalPoker.stakes[table-1];
    return table ? stake && {...room,...stake} : room;
  }
  function pkRules(r,table=0) {
    const room = pkRoom(r,table); if (!room || table && CapitalPoker.weekend(new Date())!==null) return capitalRoom();
    const bb = room.bb;
    sheet(`<p class="eyebrow">${esc(region(r).name)} · the card room</p><h2>${room.name || PK_TITLE}</h2><p class="cap2">Six-handed no-limit Hold’em · ${bb / 2}/${bb} gold blinds</p><details><summary>Table rules and SQL reads</summary><ul class="pk-rules"><li>No-limit hold’em, six seats. Blinds ${bb / 2} and ${bb} gold.</li><li>Once on each street, use a SQL exercise on your turn to read how the other players handle their wagers.</li><li>Any submitted answer spends the street’s read. Correct SQL gives you a clearer observation.</li></ul></details><h3>Choose your buy-in</h3><p class="cap2">Purse · ${S.gold} gold</p><div class="row">${[20, 50, 100].map(n => `<button class="btn solid grow" data-a="pksit" data-r="${r}" data-table="${table}" data-n="${n * bb}"${S.gold < n * bb ? ' disabled' : ''}>${n * bb} gold · ${n} BB</button>`).join('')}</div>`);
  }
  function pkOpenTable() {
    closeSay(); closeSheet(); Scene.pause(); $('#enc').hidden = false; $('#nav').hidden = true;
  }
  function pkSit(r, buy, table=0) {
    const room = pkRoom(r,table);
    if (!room || PK || staleDevice() || table && CapitalPoker.weekend(new Date())!==null) return;
    const bb = room.bb;
    if (![20,50,100].some(n=>buy===n*bb) || S.gold < buy) return;
    coach('poker'); closeSay(); closeSheet(); S.pk = S.pk || { n: 0, net: 0 };
    const regs = Poker.regulars(r); S.gold -= buy; S.casino = { r, stack: buy }; if(!save()){S.gold+=buy;S.casino=null;syncA();return toast('The table buy-in could not be saved.');} renderHud();
    PK = { r, room, bb, buy, names: ['You'].concat(regs.map(o => o.name)), bots: [null].concat(regs.map(o => Poker.mkBot(o, 6))), stacks: [buy].concat(regs.map(() => rint(40, 100) * bb)), btn: rint(0, 5), n: 0, handNo: rint(40, 90), h: null };
    PK.stake = room.name;
    pkOpenTable(); pkDeal();
  }
  function pkDeal() {
    if (PK.stacks[0] < PK.bb) { toast('You are out of chips'); return pkClose(); }
    const notes = []; for (let i = 1; i < 6; i++) if (PK.stacks[i] < 20 * PK.bb) { PK.stacks[i] = 60 * PK.bb; notes.push(PK.names[i] + ' buys back in.'); }
    if (PK.h?.over) PK.previousHand = {number:PK.handNo, summary:pkRecord()};
    PK.btn = (PK.btn + 1) % 6; PK.handNo++; const h = PK.h = Poker.deal(PK.bb, PK.stacks, PK.btn); PK.T = Poker.mkTable(6); for (let i = 1; i < 6; i++) Poker.botStart(PK.bots[i], h, i);
    Object.assign(PK, { log: notes, last: h.stack.map(() => ''), reads: [], moves: [], readSt: -1, streetSeen: -1, reading: false, size: 0, busy: false, settled: false, history: false, result: '', draft: '' }); pkStep();
  }
  function pkPreset(L, f) { const h = PK.h; return Math.max(L.minTo, Math.min(L.maxTo, f >= 9 ? L.maxTo : Math.ceil(h.cur + (h.pot + L.call) * f))); }
  function pkStep() {
    const h = PK.h; if (h.over) return pkEnd();
    if (PK.streetSeen !== h.street) {
      PK.streetSeen = h.street;
      PK.log.unshift(h.street ? STN[h.street] + '.' : `${PK.names[h.sbp]} posts ${h.in[h.sbp]} small blind. ${PK.names[h.bbp]} posts ${h.in[h.bbp]} big blind.`);
      if (h.street) PK.last = PK.last.map((x,i)=>h.out[i] ? 'folded' : '');
    }
    if (h.to !== 0) { PK.busy = true; pkDraw(); return setTimeout(() => { if (PK?.h !== h) return; if (PK.open) capitalLock(()=>{if(PK?.h===h)pkBot();}); else pkBot(); }, FAST() ? 0 : h.out[0] ? 160 : 520 + rnd() * 520); }
    PK.busy = false; PK.size = pkPreset(Poker.legal(h), h.street === 0 && h.raises === 0 ? .75 : .5); pkDraw();
  }
  const pkKind = (m, L) => m === 'raise' && L.canRaise ? 'raise' : m === 'fold' && !L.check ? 'fold' : L.check ? 'check' : 'call';
  const pkWord = (t, L, cur, to, allin, s) => (t === 'fold' ? 'fold' + s : t === 'check' ? 'check' + s : t === 'call' ? `call${s} ${L.call}` : cur === 0 ? `bet${s} ${to}` : `raise${s} to ${to}`) + (allin && t !== 'fold' ? ', all in' : '');
  function pkDo(i, type, amt) {
    const h = PK.h, L = Poker.legal(h), board = h.board.slice(), st = h.street, cur = h.cur, t = pkKind(type, L), to = Math.max(L.minTo, Math.min(L.maxTo, Math.round(amt || 0)));
    PK.moves.push({street:st,seat:i,type:t,amount:t==='raise'?to-h.in[i]:t==='call'?L.call:0,call:L.call,stack:h.stack[i]});
    Poker.act(h, type, to); if (t !== 'fold') Poker.track(PK.T, h, i, t, board, st); const w = pkWord(t, L, cur, to, h.stack[i] === 0, i ? 's' : ''); PK.last[i] = t === 'fold' ? 'folded' : w; PK.log.unshift(`${PK.names[i]} ${w}.`);
  }
  function pkRandom(operation) {
    if (!PK.open) return operation();
    PK.rng ??= capitalRun().seed;
    const state = {seed:PK.rng};
    const result = CapitalPoker.random(state,operation);
    PK.rng = state.seed;
    return result;
  }
  function pkBot() { if (!PK || PK.h.over || PK.h.to === 0) return; const i = PK.h.to, m = pkRandom(()=>Poker.decide(PK.bots[i], PK.h, PK.T)); pkDo(i, m.type, m.amt); pkStep(); }
  function pkMe(type) {
    if (!PK || PK.busy || PK.h.over || PK.h.to !== 0 || now() < (PK.lock || 0)) return; PK.lock = FAST() ? 0 : now() + 350;   // a double tap must not act twice
    pkDo(0, type, PK.size); PK.reading = false;
    if (PK.open) { if(capitalCheckpoint()) pkStep(); return; }
    S.casino.stack = PK.h.stack[0]; save(); pkStep();
  }
  function pkEnd() {
    if (PK.open) {
      if (!PK.settled) return capitalEnd();
      PK.busy=false; PK.reading=false; pkDraw(); return;
    }
    const h = PK.h; if (!PK.settled) { PK.settled = true; const d = h.stack[0] - h.start[0]; PK.stacks = h.stack.slice(); S.casino.stack = h.stack[0]; S.pk.n++; S.pk.net += d; PK.n++; for (let i = 1; i < 6; i++) Poker.botEnd(PK.bots[i], h);
      save();
      const ws = []; h.won.forEach((v, i) => { if (v > 0) ws.push(`${PK.names[i]} win${i ? 's' : ''} ${v}${h.shown ? ' with ' + Poker.CAT[Poker.catOf(h.score[i])] : ''}`); });
      PK.result = `${esc(ws.join('. '))}. <b class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : ''}${d} gold this hand</b>`; }
    PK.busy = false; PK.reading = false; pkDraw();
  }
  function pkHide() { felt(0); PK = null; $('#enc').hidden = true; $('#enc').innerHTML = ''; $('#nav').hidden = false; closeSheet(); Scene.refresh(); render(); renderHud(); }
  function pkClose() { const net = S.casino ? S.casino.stack - PK.buy : -PK.buy; cashOut(); save(); pkHide(); toast(`You leave the table ${net >= 0 ? 'up ' + net : 'down ' + -net} gold`); }
  function pkLeave() { if (!PK) return; if (PK.open) return pkHide(); if (PK.h && !PK.h.over) { if (PK.busy && !PK.h.out[0]) return toast('Wait for your turn, or fold first'); S.casino.stack = PK.h.stack[0]; } pkClose(); }
  function pkRead() {
    const h=PK?.h;
    if(!h||PK.busy||h.over||h.to!==0||PK.readSt===h.street||staleDevice())return;
    PK.reading=true;
    pkDraw();
  }
  function pkAsk(sql,session,hand) {
    if(PK!==session||PK?.h!==hand||!PK.reading||PK.busy||hand.over||hand.to!==0||
      PK.readSt===hand.street||!sql||staleDevice())return;
    const task=Poker.readForm(PK.room.guard,hand.street);
    const answer=Engine.grade(task,sql);
    const grade=answer.grade||'wrong';
    const tell=Poker.readTell({street:hand.street,moves:PK.moves,names:PK.names},grade);
    PK.readSt=hand.street;
    PK.reads.unshift({sql,grade,tell,err:answer.err,st:hand.street});
    PK.reading=false;
    PK.draft='';
    if(!PK.open||capitalCheckpoint())pkDraw();
  }
  function submitPokerRead() {
    const session=PK,hand=PK?.h,sql=$('#sql')?.value.trim();
    if(session?.open)return capitalLock(()=>pkAsk(sql,session,hand));
    pkAsk(sql,session,hand);
  }
  function pokerReadText(read) {
    if(read?.err)return read.err+' The read is spent.';
    if(!read?.grade)return 'The read is spent.';
    return GRADE_N[read.grade]+' SQL. '+(read.tell||'The read is spent.');
  }
  function pkChips(amount, kind) {
    return `<span class="tally-chips"><span class="tally-chip-art" aria-hidden="true">${ico(kind)}</span>${esc(amount)}</span>`;
  }
  function pkSeat(h, i) {
    const tag = i === h.btn ? ['D', 'Dealer'] : i === h.sbp ? ['SB', 'Small blind'] : i === h.bbp ? ['BB', 'Big blind'] : null;
    const turn = !h.over && h.to === i, winner = h.over && h.won[i] > 0;
    const face = i && ART ? portraitHTML({kind:'venuefolk', r:PK.r, name:PK.names[i], venueId:'casino-seat-'+i}, 'tally-avatar') : '';
    const cards = i === 0 || (h.shown && !h.out[i]) ? h.hole[i] : h.out[i] ? [] : [null, null];
    const action = winner ? 'Won ' + h.won[i] : h.out[i] ? 'Folded' : turn ? (i ? 'Thinking…' : 'Your turn') : PK.last[i];
    return `<div class="tally-seat seat-${i}${turn ? ' acting' : ''}${winner ? ' winner' : ''}${h.out[i] ? ' folded' : ''}" data-seat="${i}">
      <div class="tally-player">${face}<span class="tally-identity"><b>${esc(PK.names[i])} ${tag ? `<abbr title="${tag[1]}">${tag[0]}</abbr>` : ''}</b><small>${esc(h.stack[i])} ${capitalUnit()}</small></span>
      <span class="tally-hole">${cards.map(c => cardHTML(c,'sm')).join('')}</span></div>
      ${action ? `<span class="tally-action">${esc(action)}</span>` : ''}
      ${!h.over && h.in[i] ? `<span class="tally-wager" aria-label="${esc(h.in[i])} wagered">${pkChips(h.in[i], 'chips_red')}</span>` : ''}</div>`;
  }
  function pkRecord() {
    const h = PK.h;
    const face = cs => cs.map(c => cardHTML(c,'sm')).join('');
    const cards = `<div class="tally-record-cards"><span>Your cards</span><div>${face(h.hole[0])}</div></div>`
      + (h.board.length ? `<div class="tally-record-cards"><span>Board</span><div>${face(h.board)}</div></div>` : '');
    const showdown = h.shown ? PK.names.map((name,i) => i && !h.out[i]
      ? `<div class="tally-record-cards opponent"><span>${esc(name)}</span><div>${face(h.hole[i])}</div></div>` : '').join('') : '';
    const mine = PK.reads.map(r => `<p class="pk-q me"><b>Your read, ${STN[r.st].toLowerCase()}</b>${r.sql?`<code>${esc(r.sql)}</code>`:''}<span>${esc(pokerReadText(r))}</span></p>`).join('');
    return `<p>Hand #${esc(PK.handNo)} · Blinds ${esc(h.sb)}/${esc(h.bb)} · Pot ${h.pot}</p>${cards}${showdown}${h.over ? '<p class="pk-res">'+(PK.open?esc(PK.result):PK.result)+'</p>' : ''}<p class="pk-log">${PK.log.slice().reverse().map(esc).join('<br>')}</p>${mine}`;
  }
  function pkHistory() {
    const last = PK.previousHand;
    const tabs = last ? `<div class="tally-history-tabs"><button class="tally-key" data-a="pkrecord" data-last="0" aria-pressed="${!PK.showPrevious}">This hand</button><button class="tally-key" data-a="pkrecord" data-last="1" aria-pressed="${!!PK.showPrevious}">Last hand</button></div>` : '';
    return `<h3>Hand history</h3>${tabs}${last && PK.showPrevious ? last.summary : pkRecord()}`;
  }
  function pkDraw() {
    const el = $('#enc'), h = PK.h, L = !h.over && h.to === 0 ? Poker.legal(h) : null;
    el.className = 'q pk tally' + (PK.reading ? ' reading' : '');
    const net = (h.over ? h.stack[0] : h.start[0]) - PK.buy;
    const open = PK.open && capitalRun();
    const field = open && CapitalPoker.tables(open);
    const title = `<header class="tally-head"><h2>${PK.open?'Capital Open':PK.stake||PK_TITLE}</h2><span>Blinds ${esc(h.sb)}/${esc(h.bb)}</span><span class="tally-hand-id">Hand #${esc(PK.handNo)}</span>${PK.open?'':`<span class="tally-net" title="Net gold from completed hands">Session ${net >= 0 ? '+' : ''}${net}</span>`}<button class="tally-key" data-a="pkhistory" aria-pressed="${!!PK.history}">${PK.history?'Back to table':'Hand history'}</button><button class="tally-key" data-a="pkleave">${PK.open?(PK.finish?'Leave':'Save & leave'):'Cash out'}</button></header>`;
    let main, dock;
    if (PK.reading) {
      const task=Poker.readForm(PK.room.guard,h.street);
      main=`<div class="tally-guide"><button class="tally-key" data-a="pkback">‹ Table</button><h3>Read the table</h3><p><strong>One submission.</strong> ${esc(task.ask)}</p></div>`;
      dock=kbHTML(task,0,'Run',true,{gradeSql:Engine.grade});
    } else {
      const slots = Array.from({length:5}, (_, i) => i < h.board.length ? cardHTML(h.board[i]) : '<span class="cd no"></span>');
      main = `<div class="tally-table">${ART && ArtData.tables ? '<img class="tally-felt" src="art/bg/S01.jpg" alt="">' : ''}
        <div class="tally-board"><span class="tally-street">${h.shown ? 'Showdown' : STN[h.street]}</span><div class="tally-community" aria-label="Community cards">${slots.join('')}</div>
        <b class="tally-pot">Pot ${pkChips(h.pot, 'chips_gold')}</b></div>${PK.names.map((_, i) => pkSeat(h, i)).join('')}</div>`;
      if (PK.history) dock = pkHistory();
      else if (h.over) dock = `<h3>Hand complete</h3><p class="pk-res">${PK.open?esc(PK.result):PK.result}</p><button class="tally-key primary" data-a="${PK.finish?'pkleave':'pknext'}">${PK.finish?'Return to room':'Next hand'}</button>`;
      else if (L) {
        const read = PK.reads[0], spent = PK.readSt === h.street;
        const opening = h.street === 0 && h.raises === 0;
        const presets = opening ? [['2 BB', 2], ['2½ BB', 2.5], ['3 BB', 3]] : [['⅓', 1/3], ['½', .5], ['⅔', 2/3], ['Pot', 1]];
        const shortcuts = presets.map(([label, value]) => `<button class="tally-key" data-a="pksize" ${opening ? 'data-bb' : 'data-f'}="${value}" aria-label="${opening ? value+' big blinds' : label+' pot'}">${label}</button>`).join('');
        const sizes = L.canRaise ? `<div class="tally-sizing"><div class="tally-step"><button class="tally-key" data-a="pksize" data-d="-1" aria-label="Decrease wager">−</button><label class="tally-range">${h.cur ? 'Raise to' : 'Bet'} <output>${PK.size}</output><input type="range" aria-label="Total wager in ${capitalUnit()}" min="${L.minTo}" max="${L.maxTo}" step="1" value="${PK.size}"></label><button class="tally-key" data-a="pksize" data-d="1" aria-label="Increase wager">+</button></div>
          <div class="tally-presets">${shortcuts}<button class="tally-key" data-a="pksize" data-f="9">All in</button></div></div>` : '';
        dock = `<h3>Your turn</h3>${sizes}<div class="tally-acts">${L.check ? '' : '<button class="tally-key fold" data-a="pkact" data-t="fold">Fold</button>'}<button class="tally-key" data-a="pkact" data-t="call">${L.check ? 'Check' : 'Call ' + L.call}</button>
          ${L.canRaise ? `<button class="tally-key primary" data-a="pkact" data-t="raise">${h.cur ? 'Raise to' : 'Bet'} ${PK.size}</button>` : ''}</div>
          <button class="tally-key read" data-a="pkread"${spent ? ' disabled' : ''}>Read the table</button>
          ${spent ? `<p class="tally-answer" role="status">${esc(pokerReadText(read))}</p>` : ''}`;
      } else dock = `<h3>${h.out[0] ? 'You folded' : 'At the table'}</h3><p class="pk-res">${esc(PK.names[h.to])} is thinking…</p><p class="pk-log">${esc(PK.log[0] || '')}</p>`;
    }
    if (field && !PK.reading && !PK.history) {
      const [sb,bb] = CapitalPoker.blinds(open.round+(h.over?0:1));
      dock = `<p class="capital-field">${field.flat().length} left · ${field.length} tables · 6 paid<br>${h.over?'Next blinds '+sb+'/'+bb:'Table '+esc(PK.tableNumber)}</p>` + dock;
    }
    const historyScroll = PK.history ? el.querySelector('.tally-dock')?.scrollTop || 0 : 0;
    el.innerHTML = `${PK.reading ? '' : title}${main}<div class="dock tally-dock">${dock}</div>`;
    const slider = el.querySelector('.tally-range input');
    if (slider) slider.oninput = () => {
      PK.size = slider.valueAsNumber;
      el.querySelector('.tally-range output').textContent = PK.size;
      el.querySelector('[data-t=raise]').textContent = (h.cur ? 'Raise to ' : 'Bet ') + PK.size;
    };
    if (historyScroll) el.querySelector('.tally-dock').scrollTop = historyScroll;
    if (PK.reading) { mountQueryWorkspace(el);kbDraw(); const ta = $('#sql'); ta.value = PK.draft || ''; hlSync(); ta.addEventListener('input', () => { if (PK) PK.draft = ta.value; }); kbFocus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { } }
  }

  /* ---------- the house games: the Crooked Wheel and the Count ---------- */
  /* ---------- the living world: country people and their goods, errands, places to find, fishing ---------- */
  let FI = null;
  const hsh = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return h; };
  const rngOf = seed => { let x = (seed >>> 0) || 1; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };
  const foodN = k => k === 'meat' ? (S.meat || 0) : (S.food[k] || 0);
  const addFood = (k, n) => { if (k === 'meat') S.meat = Math.max(0, (S.meat || 0) + n); else { S.food[k] = Math.max(0, (S.food[k] || 0) + n); if (!S.food[k]) delete S.food[k]; } };
  const compass = (a, b) => ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][((Math.round(Math.atan2(b.y - a.y, b.x - a.x) / Math.PI * 4) % 8) + 8) % 8];
  const theName = n => /^(a|an|the) /i.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : 'the ' + n.toLowerCase();
  // what this person would ask of you today: the same request all day, a new one tomorrow
  function errandFor(e, date=dayKey(), sites=Scene.sites()) {
    const g = rngOf(hsh(e.hid + date)), r = e.r, pickG = a => a[Math.floor(g() * a.length)], E = { id: e.hid, r, from: e.name, have: 0, acceptedOn:date }; let type = pickG(['bring', 'bring', 'hunt', 'hunt', 'deliver', 'find']);
    const homes = sites.filter(s => s.kind === 'home' && s.r === r && s.id !== e.hid), pois = sites.filter(s => s.kind === 'poi' && s.r === r);
    if ((type === 'deliver' && !homes.length) || (type === 'find' && !pois.length)) type = 'bring';
    if (type === 'bring') { const o = pickG([['meat', 2, 'cuts of meat'], ['hide', 2, 'hides'], ['fish', 2, 'fish'], ['mat', 3, 'units of ' + MATS[r]]].filter(o => (SETTLE[e.role].sells || []).indexOf(o[0]) < 0)); E.item = o[0]; E.n = o[1] + Math.floor(g() * 2); E.x = o[2]; E.what = `Bring ${E.n} ${E.x}`; }
    else if (type === 'hunt') { E.tpl = pickG(HOST.tpls(r)); E.n = 2 + Math.floor(g() * 2); E.x = MONSTERS[E.tpl][0]; E.what = `Hunt ${E.x} · ${E.n} targets`; }
    else if (type === 'deliver') { const t = pickG(homes); E.to = t.id; E.who = t.name; E.where = compass(e, t); E.what = `Carry a parcel to ${t.name}, ${E.where} of ${e.name.split(' ')[0]}’s place`; }
    else { const t = pickG(pois); E.at = t.id; E.who = theName(t.name); E.x = pickG(LOST); E.where = compass(e, t); E.what = `Find ${E.x} near ${E.who}, ${E.where} of ${e.name.split(' ')[0]}’s place`; }
    E.type = type; E.gold = (type === 'hunt' ? 26 : type === 'bring' ? 18 : 22) * r + Math.floor(g() * 6) * r; E.bonus = g() < .3 ? pickG(['food', 'food', 'key', 'gear']) : '';
    E.line = pickG(ERR[type]).replace('{n}', E.n).replace('{x}', E.x || '').replace('{who}', E.who || '').replace('{where}', E.where || ''); return E;
  }
  const beginnerDelivery=Object.freeze({from:'h1-6',to:'h1-2',gold:10});
  // Dry, low-risk contacts connected to the five surveyed Tallyport home approaches.
  const beginnerHomes=new Set(['h1-0','h1-1','h1-2','h1-5','h1-6']);
  const beginnerPlaces=new Set(['p1-0','p1-1','p1-2','p1-3','p1-4','p1-7','p1-tower','p1-shrine','p1-ruin']);
  const activeErrand=(a,date)=>!!a&&(!a.beginnerDeliveryDay||a.beginnerDeliveryDay===date&&beginnerDeliveryEligible());
  const currentErrands=date=>Object.values(S.er.a).filter(a=>activeErrand(a,date));
  // Match the existing local-date key without parsing it as UTC on reload.
  const errandDayOrder=date=>typeof date==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(date)
    ?date.split('-').reduce((value,part)=>value*100+Number(part),0):0;
  const beginnerDeliveryClaimed=date=>errandDayOrder(S.er.d[beginnerDelivery.from])>=errandDayOrder(date);

  function beginnerDeliveryEligible() {
    return S.path&&S.tut>=3&&!gOn()&&(!S.prologue||S.prologue.phase==='done')&&
      rv('fishing')<20&&!PersonalBoats.boats(S,A.world).some(boat=>!boat.charterId);
  }
  function homeErrandOffer(e,date) {
    if(e?.kind!=='home'||activeErrand(S.er.a[e.hid],date)||S.er.d[e.hid]===date||currentErrands(date).length>=6)return null;
    const ordinary=errandFor(e,date);
    if(e.hid!==beginnerDelivery.from||!beginnerDeliveryEligible())return ordinary;
    if(beginnerDeliveryClaimed(date))return null;
    const sites=Scene.sites(), contacts=Scene.ents().filter(home=>home.kind==='home'&&beginnerHomes.has(home.hid));
    const target=sites.find(site=>site.kind==='home'&&site.id===beginnerDelivery.to);
    if(!target||contacts.length!==beginnerHomes.size)return ordinary;
    const scheduled=contacts.some(home=>{
      const offer=home===e?ordinary:errandFor(home,date,sites);
      return offer.type==='deliver'&&beginnerHomes.has(offer.to)||offer.type==='find'&&beginnerPlaces.has(offer.at);
    });
    if(scheduled)return ordinary;
    const where=compass(e,target);
    return {id:e.hid,r:e.r,from:e.name,have:0,type:'deliver',to:target.id,who:target.name,where,
      what:'Carry a note to '+target.name+', '+where+' of '+e.name.split(' ')[0]+'’s place',
      line:'Could you take this note to '+target.name+'? She’ll pay you 10 gold.',
      gold:beginnerDelivery.gold,bonus:'',beginnerDeliveryDay:date};
  }

  function beginnerDeliveryCommit(change) {
    if(supportsTimedFishing())return castTransaction(change);
    return Promise.resolve(farmCommit(change)===true);
  }

  async function payBeginnerDelivery(quote,e) {
    const date=dayKey(), actor=S, world=A.world;
    const paid=await beginnerDeliveryCommit(()=>{
      const job=S.er.a[beginnerDelivery.from];
      if(dayKey()!==date||job!==quote||job.beginnerDeliveryDay!==date||beginnerDeliveryClaimed(date)||
        job.type!=='deliver'||job.to!==beginnerDelivery.to||e.hid!==beginnerDelivery.to||
        !farmReach(e)||!beginnerDeliveryEligible()||!Number.isSafeInteger(S.gold)||
        S.gold>Number.MAX_SAFE_INTEGER-beginnerDelivery.gold)return false;
      delete S.er.a[beginnerDelivery.from];
      S.er.d[beginnerDelivery.from]=date;
      S.er.n=(S.er.n||0)+1;
      S.gold+=beginnerDelivery.gold;
      return true;
    });
    if(S!==actor||A.world!==world)return;
    if(!paid)return toast('This delivery could not be completed.');
    Scene.refresh();
    dlg(e,'Thank you for bringing the note.',[bye]);
    toast('+10 gold');
  }

  const errandFish=['fish','bigfish','marshpike'];
  const errandCount = a => a.type === 'hunt' ? a.have : a.item === 'meat' ? S.meat || 0 : a.item === 'hide' ? have('hide') : a.item === 'fish' ? errandFish.reduce((n,k)=>n+foodN(k),0) : a.item === 'mat' ? have(a.r) : 0;
  const errandReady = a => a.type === 'find' ? !!a.found : a.type === 'deliver' ? false : errandCount(a) >= a.n;
  const errandProg = a => a.type === 'find' ? (a.found ? 'found: take it back' : 'not found yet') : a.type === 'deliver' ? 'to deliver' : `${Math.min(errandCount(a), a.n)} of ${a.n}`;
  function errandPay(a, e, line) {
    if(a.beginnerDeliveryDay)return payBeginnerDelivery(a,e);
    if (a.type === 'bring') { let n = a.n; if (a.item === 'meat') S.meat -= n; else if (a.item === 'hide') S.mats.hide = have('hide') - n; else if (a.item === 'mat') S.mats[a.r] = have(a.r) - n; else for(const key of errandFish){const units=Math.min(n,foodN(key));addFood(key,-units);n-=units;} }
    const o = { gold: a.gold, items: [], food: {} }; if (a.bonus === 'food') o.food[pick(Object.keys(FOOD).filter(k => k !== 'meat' && k !== 'fish' && k !== 'marshpike'))] = 2; else if (a.bonus === 'gear') o.items.push(makeItem(rollRarity(luck(), 1), a.r)); else if (a.bonus === 'key') S.hints++;
    delete S.er.a[a.id]; S.er.d[a.id] = dayKey(); S.er.n = (S.er.n || 0) + 1; const g = grant(o); save(); renderHud(); Scene.refresh();
    dlg(e, line, [bye]); if (g.items.length) sheet(`<p class="eyebrow">Errand done</p><h2>${esc(a.from)}</h2>${spoilsHTML(g)}<div class="row end"><button class="btn solid" data-a="closesheet">Take it</button></div>`); else toast(bitsOf(g).concat(a.bonus === 'key' ? ['+1 Hint Key'] : []).join(' · '));
  }
  const marketSpecialty = e => e && e.kind === 'specialist' ? WorldServices.specialists[e.specialty] : null;
  const stockId = e => e.kind === 'specialist' ? 'specialist:' + e.specialty : e.hid;
  // Country traders and Grand Market stalls share stock, prices and payments.
  function countryStock(e) {
    const specialty = marketSpecialty(e), R = specialty || SETTLE[e.role], r = e.r, id = stockId(e);
    if (!R) return;
    const day = dayKey();
    let st = S.cs[id];
    if (!st || st.day !== day) {
      const items = specialty ? (R.gear || []).map(([slot, weapon], i) => makeItem(RAR[i+1],r,slot,weapon,{source:'shop'})) :
        Array.from({ length: R.gear || 0 }, () => makeItem(rollRarity(luck(), 1),r,null,null,{source:'shop'}));
      st = S.cs[id] = { day, items, key: R.keys ? 1 : 0 };
    }
    const fp = k => Math.round(FOOD[k][3] * (1 + (r - 1) * .45)), goods = (R.sells || []).map(k => ({ ic: FOOD[k][2], name: FOOD[k][0], meta: `Restores ${FOOD[k][1]} health`, price: fp(k) + ' gold', a: 'buyfood', massRef:{store:'food',key:k}, d: { k, c: fp(k) }, off: S.gold < fp(k) }));
    if(R.tonic)goods.push({ic:'bandage',name:'Five bandages',meta:'Supplies for the Bandage action',price:(3*r)+' gold',a:'buybandages',massRef:{store:'bandages'},massCount:5,d:{c:3*r},off:S.gold<3*r});
    if (R.tonic) goods.push({ ic: 'draught', name: 'Healing Draught', meta: 'Restores 30 health, in or out of a fight', price: 7 * r + ' gold', a: 'buytonic', massRef:{store:'tonics'}, d: { c: 7 * r }, off: S.gold < 7 * r });
    if (R.mats) goods.push({ ic: 'mat' + r, name: MATS[r], meta: 'A crafting material', price: 6 * r + ' gold', a: 'buymat', massRef:{store:'mats',key:r}, d: { c: 6 * r }, off: S.gold < 6 * r });
    if (st.key) goods.push({ ic: 'hintkey', name: 'Hint Key', meta: 'Pays for one hint. One a day', price: 22 * r + ' gold', a: 'buykey', massRef:{store:'hints'}, d: { c: 22 * r }, off: S.gold < 22 * r });
    st.items.forEach((it, i) => goods.push({ item: it, name: it.name, cls: 'rar-' + it.rarity, price: price(it) + ' gold', a: 'buygear', d: { i, stock: it.id }, off: S.gold < price(it) }));
    if (R.pages) goods.push(...pageGoods(r));
    const hd = have('hide');
    const extra = R.materials ? '' :
      R.hides ? `<button class="btn sm quiet" data-a="sellhides"${hd ? '' : ' disabled'}>Sell ${hd || 'no'} hide${hd === 1 ? '' : 's'} at ${R.hides * r} gold</button>` :
      specialty && R.gear && !st.items.length ? '<span class="cap2 grow">Sold out for today.</span>' : '';
    shopSheet(e, specialty ? R.line : R.say[1], goods, extra +
      (specialty?.woodworker ? '<button class="btn sm" data-a="woodworker">Woodworker</button>' : ''),
      {compactWeight:e.kind==='home'});
  }
  const fishLeft = fid => { const d = S.fishd[fid]; return d && d.day === dayKey() ? Math.max(0, 4 - d.n) : 4; };
  let castRuntime;
  const castingState = () => S && A && FishingCast.get(S,A.world);
  const supportsTimedFishing = () => PracticeBoot.active || FishingCast.canLock();
  function castWorldVisible() {
    return sceneUp && sceneOwner===S && !boatActive() && !Scene.inInterior() && !Scene.inDungeon() &&
      !livePaused() && !F && !activePursuit();
  }
  function wakeFishing() {
    if(typeof FishingCast==='undefined' || !sceneUp || !S || !A)return;
    if(!castRuntime)castRuntime=FishingCast.createRuntime({
      state:castingState, available:castWorldVisible, supported:supportsTimedFishing,
      sqlScene:()=>FI?.timed===castingState()?.id && FI?.owner===S && FI.world===A.world,
      landing:at=>{
        const ended=sceneUp&&sceneOwner===S&&S&&A&&FishingCast.recentLanding(S,A.world,at);
        if(!ended||ended.context.boatId!==(PersonalBoats.active(S,A.world)?.id || undefined))return null;
        return {...ended,cutout:FishingCatalog.catchImage(ended.candidate.id)};
      },
      openSql:openHookedQuery,
      activate:(id,at)=>castTransaction(()=>FishingCast.activate(S,A.world,id,at)),
      settle:(id,answer)=>castTransaction(()=>settleWorldCast(id,answer)),
      resultWeight:ended=>ended.status==='landed' && ended.candidate?.id ?
        formatCargoWeight({kind:'catch',item:{id:ended.candidate.id}},ended.weightMg,ended.large) : '',
      result:ended=>{
        const after=progressionView();
        if(ended.xp>0&&ended.beforeXp&&after)showExperience(ended.beforeXp,after,ended.xp,'profession');
        showFirstLevelCue();
        Sound.sfx(ended.status==='landed'?'fishCatch':'fishEmpty');
        if(ended.id?.startsWith(A.world+':'+S.uid+':cast:'))finishGuidedPier(ended.context?.fid,ended.context?.access);
        if(ended.status==='landed')reidLanding(ended.id);
      }
    });
    castRuntime.wake();
  }
  function finishGuidedPier(siteId,access) {
    if(siteId!=='f1-pier'||access!=='shore'||gid()!=='fish')return;
    const owner=S, world=A.world;
    setTimeout(()=>{if(S===owner&&A.world===world)gDone('fish');},1500);
  }
  function reidLanding(castId) {
    if(!ReidLessons.state(S).atPier || !castWorldVisible())return;
    const owner=S,world=A.world;
    castTransaction(()=>{
      const receipt=FishingCast.landedReceipt(S,A.world,castId);
      return ReidLessons.reactToLanding(S,receipt,now(),FishingCast.REEL);
    }).then(lines=>{
      if(!lines || S!==owner || A.world!==world)return;
      const reid=Scene.find(e=>e.lessonRole==='reid');
      if(reid && castWorldVisible())dlg(reid,lines,[bye]);
    }).catch(()=>{});
  }
  function castTransaction(change) {
    const owner=S, world=A.world;
    const commit = () => {
      if(owner!==S || world!==A.world || staleDevice())return null;
      let out;
      const saved=farmCommit(()=>{out=change();return out?true:false;});
      return saved===true?out:null;
    };
    return fishingExclusive(commit);
  }
  function fishingExclusive(commit) {
    // Each practice document owns its fishing state. Only shared device saves need a lock.
    return PracticeBoot.active ? Promise.resolve().then(()=>PracticeBoot.departed()?null:commit()) : FishingCast.exclusive(commit);
  }
  function fishingQuotas(water,sites=Scene.sites()) {
    const river = Scene.riverFishingQuota(water.x,water.y,sites);
    if(river)return [river];
    const regional=sites.filter(site=>site.kind==='fish' && site.r===water.region);
    const anchor=regional.find(site=>site.x===water.x && site.y===water.y)||
      (water.access==='shore'&&regional.find(site=>{
        if(Math.max(Math.abs(site.x-water.x),Math.abs(site.y-water.y))>1)return false;
        const contact=Scene.fishableWater(site);
        return contact?.bodyId===water.bodyId&&contact?.waterHabitat===water.waterHabitat;
      }));
    if(anchor)return [anchor.id];
    const pier=water.access==='shore'&&water.waterHabitat==='salt-harbor'&&
      regional.find(site=>site.id==='f1-pier'&&site.castAt?.every((at,i)=>at===water.stance?.[i]));
    if(pier)return [pier.id];
    if(water.access==='boat' && water.salinity==='salt' && water.openWater && water.depth==='deep'){
      return regional.map(site=>site.id).filter(id=>/^f[1-8]-\d+$/.test(id));
    }
    const id=OutdoorEcology.quota(water,{},regional);
    return id?[id]:[];
  }
  function eligibleFishingWater(water,sites=Scene.sites(),rig=fishingSetup().lure) {
    return fishingQuotas(water,sites).some(id=>fishLeft(id)>0)&&FishingCatalog.eligible(localFishContext(water,rig)).length>0;
  }
  function reidPierInstruction(){
    if(!ReidLessons.ownsRod(S))return 'Lost your pole? Recover it from your body or buy another at the fish counter.';
    if(!fishingPoleEquipped())return 'Open your Tackle Box, choose your pole and tap Equip pole. Then I’ll show you where to cast.';
    if(!fishingSetup().lure)return 'Choose a lure in your Tackle Box and tap Equip lure.';
    return 'Tap the green water to cast. When the fish bites, I’ll stop the marker for you!';
  }
  function reidPierSite(){
    const progress=ReidLessons.state(S);
    if(progress.active!=='fishing'||!progress.atPier||progress.fishing||Scene.piloting())return null;
    const site=Scene.sites().find(s=>s.id==='f1-pier'), [x,y]=Scene.pos();
    return site?.castAt&&Math.hypot(x-site.castAt[0],y-site.castAt[1])<=2.3?site:null;
  }
  function visibleFishingPatches(candidates,profile,resolve) {
    if(!S||!A||!fishingPoleEquipped()||!supportsTimedFishing()||!castWorldVisible()||
      FishingCast.pendingLanding(S,A.world))return [];
    // The lesson uses real reachable harbour tiles, independent of the shared daily catch.
    const pier=reidPierSite();
    if(pier){
      if(resolve)return [];
      return candidates.filter(w=>w.access==='shore'&&!w.outOfRange&&w.waterHabitat==='salt-harbor'&&
        Math.abs(w.x-pier.x)<=1&&Math.abs(w.y-pier.y)<=1).map(w=>({...w,reidGuide:true,
          patchId:'reid:'+pier.id,patchCell:[w.x-w.x%2,w.y-w.y%2],patchExpires:now()+30000,patchCapacity:1}));
    }
    const patches=FishingCast.patches(S,A.world,candidates,profile,now(),A.worlds[A.world]);
    const sites=Scene.sites();
    const rig=fishingSetup().lure;
    return patches.flatMap(water=>{
      const target=resolve ? resolve(water) : water;
      return target&&eligibleFishingWater(target,sites,rig) ? [target] : [];
    });
  }
  // Every price and stock mutation is verified again against the current counter.
  function fishMarketReach() {
    const context=merchantContext();
    return !!fishingCounter&&context.inReach&&context.actor===fishingCounter.actor&&
      context.world===fishingCounter.world&&context.vendor===fishingCounter.vendor;
  }
  function openFishingCounter(section) {
    const context=merchantContext();
    if(!context.inReach||!['boatseller','farmmarket','stallkeep','shopkeep'].includes(context.vendor.kind))return;
    const invite=fishingCounterInvitation;
    if($('#sheet').hidden||!invite||invite.actor!==context.actor||invite.world!==context.world||invite.vendor!==context.vendor)return;
    invalidateProfessionCommerce();
    fishingCounter=context;
    fishingLocker(section,true);
  }
  function fishingKitContext() {
    const sharedRefs=Object.keys(S.farmGoods||{}).filter(id=>S.farmGoods[id]>0&&OutdoorEcology.item(id)?.baitTarget)
      .map(id=>({store:'farmGoods',id}));
    return {actor:S,worldId:A.world,farm:farmState(),kitId:'fishing',sharedRefs,formatWeight,previousWeapon:ProfessionInventory.previousWeapon(inventoryContext()),
      poleEquipped:ReidLessons.hasEquippedRod(S),
      baitName:ref=>OutdoorEcology.item(ref.id)?.name,
      blocked:!!castingState() || !!FishingCast.pendingLanding(S,A.world),
      catchActions:item=>{
        const uses=[];
        if(!item.packedFor&&!item.consignment&&FishingRecords.contents(item.id))
          uses.push({id:'fishing-eat',label:'Eat fish',ref:item.catchId});
        const order=A.worlds[A.world].advancementOrders?.active[S.uid];
        if(watershedCatchEntry(order,item.catchId)){
          uses.push({id:item.packedFor?'fishing-unpack':'fishing-pack',
            label:item.packedFor?'Unpack fish':'Pack for Watershed',ref:item.catchId});
        }
        return uses;
      }};
  }
  function fishingSetup() {
    const context=fishingKitContext();
    const {tier,selection}=ProfessionInventory.view(S,A.world,'fishing',context.sharedRefs);
    if(!tier)return {pole:null,lure:FishingRecords.equipped(S,A.world)};
    const pole=selection.pole&&ProfessionInventory.resolve(context,selection.pole);
    const lure=selection.lure&&ProfessionInventory.resolve(context,selection.lure);
    const bait=selection.bait&&ProfessionInventory.resolve(context,selection.bait);
    return {pole:FishingTackle.get(pole?.ref.id),lure:lure?.ref.id||null,bait:bait?.ref};
  }
  function registerFishingKit() {
    registerProfessionKit('fishing',{
      getKitView:(id,context)=>FishingPanels.getKitView(id,{...context,...fishingKitContext(),
        gearImage:FishingTackle.icon,bookOwned:FieldJournal.owned(context.farm,'fishing')}),
      act:action=>fishingKitAction(action.id,action.ref),
    });

  }
  function fishingPoleEquipped(){
    if(!ReidLessons.hasEquippedRod(S))return false;
    const view=ProfessionInventory.view(S,A.world,'fishing');
    return !view.tier || !!fishingSetup().pole;
  }
  function fishingCatchCapacity(){
    return ProfessionInventory.view(S,A.world,'fishing').limits?.catches || 10;
  }
  function fishingKitAction(op,ref){
    const owner=S, world=A.world;
    return castTransaction(()=>{
      const context=fishingKitContext();
      if(context.blocked)return null;
      if(op==='fishing-eat'){
        const ate=FishingRecords.eat(S,A.world,ref,now());
        if(!ate)return null;
        if(ate.heal)heal(ate.heal);
        AdvancementOrders.forgetWatershedCatch(orderState(),S.uid,ref);
        return true;
      }
      if(op==='fishing-pack'||op==='fishing-unpack'){
        const order=A.worlds[A.world].advancementOrders?.active[S.uid];
        const linked=watershedCatchEntry(order,ref);
        if(!linked)return null;
        return op==='fishing-pack' ? FishingRecords.packForOrder(S,A.world,ref,linked.id,linked.site,order.id) :
          FishingRecords.unpackForOrder(S,A.world,ref,order.id);
      }
      if(op==='fishing-return-weapon'){
        const weapon=ProfessionInventory.previousWeapon(context);
        if(!weapon||S.eq.weapon!=='starter-rod'||weapon.slot!=='weapon')return null;
        S.eq.weapon=weapon.id;
        return ProfessionInventory.select(context,'fishing','pole',null).ok && {announcement:weapon.name+' equipped.'};
      }
      if(!FishingPanels.handleAction(context,op,ref))return null;
      if(op==='fishing-select-pole'){
        if(S.eq.weapon!=='starter-rod' && S.eq.weapon)ProfessionInventory.rememberWeapon(context,S.eq.weapon);
        S.eq.weapon='starter-rod';
        return {announcement:(FishingTackle.get(ref.slice('tools:'.length))?.name || 'Fishing pole')+' equipped.'};
      }
      if(op==='fishing-release')AdvancementOrders.forgetWatershedCatch(orderState(),S.uid,ref);
      return true;
    }).then(result=>{
      if(result?.announcement && S===owner && A.world===world)toast(result.announcement);
      return result;
    });
  }
  function pendingProfessionCatch(){
    const pending=FishingCast.pendingLanding(S,A.world);
    if(pending?.stage!=='catch'||pending.destination?.access!=='shore')return null;
    const item=FishingRecords.pendingCatch(S,A.world,pending.castId);
    if(!item)return null;
    const {pending:unused,pendingCollectorDay,...payload}=item;
    return {item:payload,clear:()=>!!FishingCast.resolvePendingLanding(S,A.world,pending.castId,'released','catch')};
  }
  function fishingGearStock(vendor) {
    const product=(name,amount,intent,meta,compare,equip,replace)=>({
      name,ic:'rod',meta,
      offer:()=>{
        const live=fishingKitContext();
        const quote=ProfessionInventory.quote(live,intent(live));
        const replacement=replace&&ProfessionInventory.resolve(live,replace);
        const replacing=!!replacement&&quote.reason==='capacity';
        return {amount,count:1,destination:replacing?'Tackle Box · '+(FishingTackle.get(replacement.ref.id)?.name || 'old pole')+' traded in':'Tackle Box',
          available:quote.ok||quote.reason==='funds'||replacing,
          reason:quote.ok||quote.reason==='funds'||replacing?null:quote.reason==='capacity'?'Your Tackle Box needs more room.':
            quote.reason==='blocked'?'Finish your cast first.':'This offer is unavailable.',
          comparison:compare?.()};
      },
      commit:()=>farmCommit(()=>{
        if(!validShop() || CE!==vendor)return false;
        const live=fishingKitContext();
        if(replace){
          // A reviewed trade-in is atomic with admission of the new pole.
          const replaced=ProfessionInventory.resolve(live,replace);
          if(!replaced||S.gold<amount ||
              ProfessionInventory.quote(live,intent(live)).reason!=='capacity')return false;
          const surrender=ProfessionInventory.quote(live,{kind:'consume',ref:replace,count:1});
          if(!surrender.ok||!ProfessionInventory.apply(live,surrender).ok)return false;
        }
        const quote=ProfessionInventory.quote(live,intent(live));
        return quote.ok&&ProfessionInventory.apply(live,quote).ok;
      })===true ? (equip?{equipId:equip,equipAction:'fishequipbought'}:{ok:true}) : null,
    });
    const {tier,rows}=ProfessionInventory.view(S,A.world,'fishing');
    const buy=(store,id,name,amount,meta,compare,replace)=>product(name,amount,()=>({
      kind:'buy',ref:{store,id},item:{id,kitId:'fishing',group:store,name},count:1,unitPrice:amount
    }),meta,compare,store+':'+id,replace);
    const poleRows=FishingTackle.poles.filter((pole,index)=>index===0?
      tier && !rows.some(row=>row.ref.store==='tools') : index<=vendor.r+1);
    const goods=poleRows.map(pole=>buy('tools',pole.id,pole.name,pole.price,FishingTackle.describe(pole.id).details.join(' · '),
      ()=>[{label:'Maximum weight',current:fishingSetup().pole?.pounds?fishingSetup().pole.pounds+' lb':'No pole',
        candidate:pole.pounds+' lb'}]));
    const ownedPoles=rows.filter(row=>row.ref.store==='tools');
    const currentPole=ownedPoles.find(row=>row.ref.id===fishingSetup().pole?.id)||
      (ownedPoles.length===1?ownedPoles[0]:null);
    if(currentPole && ownedPoles.length===ProfessionInventory.view(S,A.world,'fishing').limits.tools){
      for(const pole of poleRows.filter(row=>row.id!==currentPole.ref.id&&!ownedPoles.some(item=>item.ref.id===row.id))){
        const old=FishingTackle.get(currentPole.ref.id);
        if(!old)continue;
        goods.push(buy('tools',pole.id,'Trade in '+old.name+' for '+pole.name,pole.price,
          'The old pole goes to the merchant.',()=>[{label:'Maximum weight',current:old.pounds+' lb',
            candidate:pole.pounds+' lb'}],currentPole.ref));
      }
    }
    const lures=FishingCatalog.tackles.filter(row=>row.regions?.includes(vendor.r) ||
      row.id==='plain'&&!rows.some(item=>item.ref.store==='supplies') || ['survey','heavy-basic'].includes(row.id));
    for(const lure of lures){
      const risk=id=>Math.round(FishingCatalog.lossChance(id,rv('fishing'))*1000)/10+'% per cast';
      goods.push(buy('supplies',lure.id,lure.name,lure.price,'Lure loss '+risk(lure.id),
        ()=>[{label:'Lure loss',current:fishingSetup().lure?risk(fishingSetup().lure):'No lure',candidate:risk(lure.id)}]));
    }
    if(tier===1||tier===2)goods.push(product(tier===1?'Angler’s Tackle Box':'Master Angler’s Tackle Box',
      tier===1?750:5000,()=>({kind:'upgrade',kitId:'fishing',tier:tier+1}),
      tier===1?'2 poles · 8 lure stacks · 30 catches':'4 poles · 15 lure stacks · 60 catches'));
    return shopSheet(vendor,'Fishing supplies',goods,'',{title:'Fishing supplies',showEmpty:true});
  }
  function fishingLocker(section='catch', atMarket=false, filter='all') {
    if(!S || !A || atMarket && !fishMarketReach())return;
    if(!atMarket && !FishingCast.pendingLanding(S,A.world))return openProfessionKit('fishing');
    if(atMarket && section==='rigs')return fishingGearStock(CE);
    const button=(text,action,id='',disabled=false)=>'<button class="btn sm" data-a="'+action+'" data-id="'+esc(id)+'"'+
      (disabled?' disabled':'')+'>'+esc(text)+'</button>';
    const choose=(text,id)=>button(text,atMarket?'fishcounter':'fishlocker',id);
    const nav=atMarket?'<div class="row">'+choose('Tackle','rigs')+choose('Catch','catch')+'</div>':'';
    const pending=section==='catch' && FishingCast.pendingLanding(S,A.world);
    const choice=pending?pendingFishingCard(pending):'';
    let rows=[], filters='';
      const order=A.worlds[A.world].advancementOrders?.active[S.uid];
      const boatId=Scene.piloting(), hold=boatId&&BoatCargo.view(S,A.world,boatId);
      if(hold){
        filters='<p>'+esc(PersonalBoats.label(PersonalBoats.owned(S,A.world,boatId)))+' · '+
          esc(formatWeight(hold.usedMg))+' of '+esc(formatWeight(hold.capacityGrams*1000))+' loaded</p>';
      }
      rows=FishingRecords.stock(S,A.world).filter(item=>!BoatCargo.isHeldCatch(S,A.world,item.catchId)).map(item=>{
        const row=FishingCatalog.get(item.id), mass=formatFishWeight(item.id,item.massMg);
        const linked=watershedCatchEntry(order,item.catchId);
        if(linked && item.packedFor===order.id)
          return '<li><b>'+esc(row.name)+'</b> · '+mass+' · Packed for Watershed'+
            '<div class="row">'+button('Unpack','fishunpack',item.catchId)+'</div></li>';
        const price=atMarket&&FishingRecords.saleQuote(S,A.world,item);
        let actions=price?fishSaleButton(item,price):'';
        if((!item.consignment || atMarket && FishingRecords.contents(row.id)?.effect) && FishingRecords.contents(row.id))
          actions+=button('Eat','fisheat',item.catchId);
        if(linked)actions+=button('Pack for order','fishpack',item.catchId);
        else if(!item.charter && !item.consignment && row.legacy && row.use!=='Collector')actions+=button('Pack provision','fishpack',item.catchId);
        return '<li><b>'+esc(row.name)+'</b> · '+mass+(item.consignment?' · Dockside consignment':'')+
          '<div class="row">'+actions+button('Release','fishrelease',item.catchId)+'</div></li>';
      });
      if(atMarket)rows.push(...FishingRecords.legacyStock(S,A.world).map(item=>{
        const ref={store:item.key.startsWith('specimen:')?'farmGoods':'food',key:item.key};
        return '<li>'+esc(item.name)+' × '+item.n+' · '+esc(weightLabel(ref,item.n))+' '+
          button('Sell one · '+item.quote+' gold','fishlegacy',item.key)+'</li>';
      }));
    if(!rows.length)rows.push('<li>No fish in your Tackle Box.</li>');
    const meal=FishingRecords.meal(S,A.world,now());
    sheet('<h2>'+(atMarket?'Fish market':'Fishing')+'</h2>'+nav+
      (meal?'<p>'+esc(FishingCatalog.get(meal.species).name)+' · '+Math.ceil(meal.remaining/60000)+' min remaining</p>':'')+
      choice+filters+'<ul class="tale">'+rows.join('')+'</ul>',
      atMarket?{layout:'merchant',title:CE.name,merchantSession:fishingCounter}:undefined);
    watchFishingReleaseChoices();
  }
  function pendingFishingItem(pending) {
    if(pending.stage==='extra' || pending.stage==='salvage')return pending.extra;
    const item=FishingRecords.pendingCatch(S,A.world,pending.castId)||
      {catchId:'catch-'+FishingRecords.nextSequence(S,A.world),id:pending.species,massMg:pending.massMg};
    return {ref:{kind:'catch',item},count:1,name:FishingCatalog.get(item.id)?.name};
  }
  function pendingFishingCard(pending) {
    const item=pendingFishingItem(pending), {boatId}=pending.destination||{};
    const hold=boatId&&BoatCargo.view(S,A.world,boatId);
    const mass=item?ItemMass.measureMg(item.ref,item.count):null;
    const canReach=boatId?fishingBoatReach(boatId):!PersonalBoats.active(S,A.world);
    const oversized=hold && mass!==null && !ItemMass.fitsMg(0,mass,hold.capacityGrams);
    if(!boatId && pending.stage==='catch'){
      const entries=FishingRecords.stock(S,A.world).filter(row=>!row.packedFor&&!row.charter);
      const full=FishingRecords.carriedCount(S,A.world)>=fishingCatchCapacity();
      const start='<button class="btn sm" data-a="fishcargochoice" data-stage="catch" data-id="'+esc(pending.castId)+'"';
      return '<section><h3>'+esc(item.name)+'</h3><p>'+esc(formatWeight(mass))+'</p>'+
        (full?'<p>Your Tackle Box is full. Choose a fish to release and replace.</p>'+entries.map(row=>
          start+' data-decision="keep" data-replace="'+esc(row.catchId)+'">Replace '+esc(FishingCatalog.get(row.id)?.name)+
          ' · '+esc(formatWeight(row.massMg))+'</button>').join(''):
          start+' data-decision="keep">Keep fish</button>')+
        start+' data-decision="release">Release new fish</button></section>';
    }
    const available=mass!==null && canReach && (boatId?hold?.freeMg!==null && !!hold && !oversized:
      item.ref.store!=='inv'||S.inv.length<60);
    const beside=hold?esc(PersonalBoats.label(PersonalBoats.owned(S,A.world,boatId)))+' · '+
      esc(formatWeight(hold.freeMg))+' free · '+esc(formatWeight(hold.usedMg))+' loaded':
      boatId?'Original boat unavailable':'Personal pack';
    const needed=hold && mass!==null && hold.freeMg!==null && mass>hold.freeMg;
    const entries=available && needed?hold.entries.filter(entry=>entry.ref.kind==='catch' &&
      !entry.ref.item.packedFor && entry.weightMg!==null):[];
    const releaseChoices=entries.length?'<fieldset><legend>Release held fish to make room</legend>'+
      entries.map(entry=>'<label><input type="checkbox" data-fish-cargo-release="'+entry.weightMg+'" value="'+esc(entry.id)+'"> '+
        esc(FishingCatalog.get(entry.ref.item.id)?.name || 'Held fish')+' · '+
        esc(formatCargoWeight(entry.ref,entry.weightMg,entry.estimated))+'</label>').join('')+'</fieldset>':'';
    const button=(text,decision,disabled=false)=>'<button class="btn sm" data-a="fishcargochoice" data-id="'+
      esc(pending.castId)+'" data-stage="'+pending.stage+'" data-revision="'+(hold?.revision??0)+
      '" data-decision="'+decision+'"'+(disabled?' disabled':'')+'>'+text+'</button>';
    return '<section'+(entries.length?' data-fish-room="'+(mass-hold.freeMg)+'"':'')+'><p><b>'+
      esc(item?.name || 'Saved find unavailable')+'</b> · '+esc(formatCargoWeight(item?.ref,mass))+
      '</p><p>'+beside+(oversized?' · Too large for this hold':!canReach?' · Return to the original boat':'')+
      (needed&&!oversized?' · '+esc(formatWeight(mass-hold.freeMg))+' more needed':'')+'</p>'+
      releaseChoices+'<div class="row">'+button('Keep','keep',!available || needed)+
      button(pending.stage==='catch'?'Release fish':'Leave item','release')+'</div></section>';
  }
  function watchFishingReleaseChoices() {
    const choices=$('#sheet [data-fish-room]');
    if(!choices)return;
    const keep=choices.querySelector('[data-decision="keep"]');
    choices.addEventListener('change',()=>{
      const weights=[...choices.querySelectorAll('[data-fish-cargo-release]:checked')].map(input=>Number(input.dataset.fishCargoRelease));
      keep.disabled=ItemMass.sumMg(weights)<Number(choices.dataset.fishRoom);
    });
  }
  function openPendingFishingLanding() {
    if(!FishingCast.pendingLanding(S,A.world))return false;
    fishingLocker();
    return true;
  }
  async function resolveFishingLanding(castId, stage, revision, decision, replaceId) {
    if(decision!=='keep' && decision!=='release')return;
    const owner=S, world=A.world;
    const keep=decision==='keep';
    const releaseIds=keep?[...document.querySelectorAll('#sheet [data-fish-cargo-release]:checked')].map(el=>el.value):[];
    let message;
    const outcome=await castTransaction(()=>{
      const pending=FishingCast.pendingLanding(S,A.world);
      if(!pending || pending.castId!==castId || pending.stage!==stage)return null;
      const {boatId}=pending.destination||{};
      if(keep && boatId){
        if(!fishingBoatReach(boatId))return null;
        const item=pendingFishingItem(pending);
        const quote=BoatCargo.quoteLoad(S,A.world,boatId,item?.ref,item?.count);
        const plan=BoatCargo.resolvePending(S,A.world,{boatId,castId,revision,decision,stage,releaseIds});
        if(!plan.ok || quote.addedMg===null || quote.usedMg===null ||
            !ItemMass.fitsMg(quote.usedMg-plan.releasedMg,quote.addedMg,quote.capacityGrams))return null;
        if(!BoatCargo.applyReleasePlan(S,A.world,plan).ok)return null;
        for(const id of releaseIds)AdvancementOrders.forgetWatershedCatch(orderState(),S.uid,id);
      }
      if(keep && stage!=='catch' && !keepExtraLanding(pending,pending.extra))return null;
      let alreadyRecorded=null;
      if(stage==='catch' && FishingRecords.pendingCatch(S,A.world,castId)){
        if(keep && !boatId && PersonalBoats.active(S,A.world))return null;
        alreadyRecorded=FishingRecords.finishPendingCatch(S,A.world,castId,
          {decision,capacity:fishingCatchCapacity(),replaceId,boatId});
        if(!alreadyRecorded)return null;
        if(keep && replaceId)AdvancementOrders.forgetWatershedCatch(orderState(),S.uid,replaceId);
        if(keep && boatId && !admitBoatFind(pending,
          {ref:{kind:'catch',item:alreadyRecorded},count:1,id:alreadyRecorded.catchId},BoatCargo.originKinds.timedFish).ok)return null;
      }
      const receipt=FishingCast.resolvePendingLanding(S,A.world,castId,keep?'kept':'released',stage);
      if(!receipt)return null;
      if(stage==='catch'){
        const {species,massMg,region,bodyId,site,fid,waterTile,skill,find,bonusRig,quality}=receipt;
        const ended={id:castId,status:'landed',skill,context:{region,bodyId,orderSite:site,fid,waterTile,school:receipt.school},
          candidate:{id:species,massMg,kind:'bite',find,bonusRig}};
        message=rewardWorldLanding(ended,quality,keep?'keep':'release',alreadyRecorded&&
          {...FishingRecords.page(S,A.world,species),catchId:keep?alreadyRecorded.catchId:null,
            disposition:decision,estimated:FishingCatalog.alongside(species,massMg)}).text;
      }else if(keep)message='Kept '+receipt.extra.name+'.';
      return receipt;
    }).catch(()=>null);
    if(owner!==S || world!==A.world)return;
    if(!outcome)return toast('The choice could not be saved. Check the available space and try again.');
    if(message)toast(message);
    fishingLocker();
  }
  function watershedCatchEntry(order,catchId) {
    return order?.order==='watershed'?order.evidence.find(entry=>entry.kind==='fish'&&entry.payload===catchId):null;
  }
  function charterSaleText({gross,share,net}) {
    return share?gross+' gold sale · '+share+' to the owner · '+net+' to you':net+' gold';
  }
  function fishSaleButton(item,price) {
    if(!item.charter)return '<button class="btn sm" data-a="fishsell" data-id="'+esc(item.catchId)+'">Sell · '+price.net+' gold</button>';
    return '<span>'+charterSaleText(price)+'</span><button class="btn sm" data-a="fishsell" data-id="'+esc(item.catchId)+
      '" data-revision="'+price.revision+'">Sell · '+price.net+' gold</button>';
  }
  async function fishingAction(action,id,revision) {
    const owner=S, world=A.world, seller=CE;
    const market=['buy','loan','sell','sellLegacy'].includes(action);
    const changesCatch=['pack','unpack','release','eat','sell','sellLegacy'].includes(action);
    const counter=fishingCounter;
    const openedAtMarket=fishMarketReach();
    if(market && !fishMarketReach())return;
    if(castingState())return toast('Finish your cast first.');
    let result;
    const commit=()=>farmCommit(()=>{
      if(owner!==S || world!==A.world || castingState() || market && (counter!==fishingCounter || seller!==CE || !fishMarketReach()))return false;
      if(changesCatch && BoatCargo.isHeldCatch(S,A.world,id))return false;
      const order=A.worlds[A.world].advancementOrders?.active[S.uid], linked=watershedCatchEntry(order,id);
      const item=changesCatch && FishingRecords.stock(S,A.world).find(row=>row.catchId===id);
      if(item?.timed && !supportsTimedFishing())return 'Open the save in a browser that supports timed fishing to use this catch.';
      if(linked && item?.packedFor===order.id && action!=='unpack')return 'Unpack this catch from the Watershed order first.';
      if(action==='buy')result=FishingRecords.buy(S,A.world,id,CE.r);
      else if(action==='loan')result=FishingRecords.loan(S,A.world,id);
      else if(action==='layer')result=FishingRecords.setLayer(S,A.world,id);
      else if(action==='unpack'){
        result=linked && FishingRecords.unpackForOrder(S,A.world,id,order.id);
      }else if(action==='pack'){
        if(linked)return FishingRecords.packForOrder(S,A.world,id,linked.id,linked.site,order.id);
        const row=FishingCatalog.get(item?.id);
        if(!row?.legacy || item.charter || item.consignment || row.use==='Collector')return false;
        const food={'Fish':'fish','Fine fish':'bigfish','Marsh pike':'marshpike'}[row.use];
        if(!food && Farm.size(S.farmGoods||{})>=100)return false;
        result=FishingRecords.release(S,A.world,id);
        if(!result)return false;
        if(food)S.food[food]=(S.food[food]||0)+1;
        else Farm.change(S.farmGoods||={},OutdoorEcology.specimen(row.id),1);
      }else if(action==='eat'){
        result=FishingRecords.eat(S,A.world,id,now(),fishMarketReach());
        if(result?.heal)heal(result.heal);
      }else if(action==='retie')result=FishingRecords.retie(S,A.world);
      else if(action==='sell')result=FishingRecords.sell(S,A.world,id,revision);
      else if(['equip','release','sellLegacy'].includes(action))result=FishingRecords[action](S,A.world,id);
      if(result && linked && action!=='unpack')AdvancementOrders.forgetWatershedCatch(orderState(),S.uid,id);
      return !!result;
    });
    const success=changesCatch && supportsTimedFishing()?await fishingExclusive(commit):commit();
    if(owner!==S || world!==A.world)return;
    if(success!==true){
      if(action==='sell'&&seller===CE&&fishMarketReach())fishingLocker('catch',true);
      return toast(typeof success==='string'?success:'That item is unavailable.');
    }
    const next=['buy','loan','retie','equip','layer'].includes(action)?'rigs':'catch';
    fishingLocker(next,openedAtMarket && seller===CE && fishMarketReach());
  }

  function fishingSchoolAt(water) {
    const boat=water.boatId && HOST.activeBoat();
    return boat && boat.id===water.boatId ? FishingSchools.at(water,boat) : null;
  }
  function localFishContext(water, equipped=fishingSetup().lure, school=fishingSchoolAt(water)) {
    const farmTime=A.worlds[A.world].farm?.time||0;
    return {profile:water,site:water,access:water.access,skill:rv('fishing'),tackle:equipped,school,
      time:(farmTime%360000)/360000,
      method:equipped==='survey'?'survey':'hook'};
  }
  let workWater=null;
  function ordinaryLanding(row,context){
    return row?.method==='hook'&&!row.denominator&&row.band<=1&&!(context.fid==='f1-pier'&&gid()==='fish');
  }
  function inspectFishingWater(target) {
    if(!castWorldVisible() || !fishingPoleEquipped() || castRuntime?.blocking())return;
    const water=Scene.fishingInspectableAt(target.x,target.y);
    if(!water||water.boatId!==target.boatId)return;
    if(water.reidGuide)return sheet('<div class="fishing-inspection"><h2>Fish this water</h2><p>Reid’s lesson · Harbor Sprat</p><p>'+
      esc(reidPierInstruction())+'</p><button class="btn quiet" data-a="closesheet">Back to the pier</button></div>');
    const named=Scene.fishingPracticeNear(water);
    if(named)CE=named;
    const context=localFishContext(water);
    const knownLegends=FishingCatalog.species.filter(row=>row.denominator &&
      FieldJournal.page(S,'fishing',row.id).status!=='unrecorded').map(row=>row.id);
    const preview=FishingCatalog.preview(context,{knownLegends});
    const portions=water.patchFootprint?.length ?? water.patchCapacity;
    const daily=fishingQuotas(water).reduce((sum,id)=>sum+fishLeft(id),0);
    const remaining=water.inspectOnly?0:Math.min(portions||0,daily);
    workWater=target;
    const fishingToggle=workSqlToggle(remaining>0&&preview.available.some(entry=>ordinaryLanding(FishingCatalog.get(entry.id),{fid:named?.fid})&&
      workSqlRate(entry.sqlCircle,odds(rv('fishing'),diffOf(Math.max(1,entry.sqlCircle)),'correct').p<95)));
    const boatHold=water.boatId&&BoatCargo.view(S,A.world,water.boatId);
    const space=boatHold?formatWeight(boatHold.freeMg)+' free aboard':
      Math.max(0,fishingCatchCapacity()-FishingRecords.carriedCount(S,A.world))+' catch spaces free';
    const habitat=water.waterHabitat.replaceAll('-',' ');
    const name=habitat[0].toUpperCase()+habitat.slice(1);
    const rows=(entries,heading)=>entries.length?'<h3>'+heading+'</h3><ul class="tale">'+entries.map(row=>{
      const notes=row.reasons.map(reason=>({skill:'Fishing '+row.gate+' required',
        tackle:'Requires '+(Array.isArray(row.requiredTackle)?row.requiredTackle.join(' or '):row.requiredTackle||'different tackle'),
        time:row.timeHint||'Active at another time'})[reason]).filter(Boolean);
      return '<li'+(notes.length?' class="fishing-unavailable"':'')+'><b>'+esc(row.name)+'</b>'+
        (notes.length?'<span>'+esc(notes.join(' · '))+'</span>':'')+'</li>';
    }).join('')+'</ul>':'';
    sheet('<div class="fishing-inspection"><h2>Fish this water</h2><p class="fishing-water-name">'+esc(name)+' · '+esc(water.salinity)+' · '+(water.access==='boat'?'Boat':'Shore')+'</p>'+
      (remaining && context.school ? '<p>'+({seam:'River seam · Better odds for scarce and larger fish.',
        shelf:'Shelf school · Follow the shoal for shelf fish.',trophy:'Offshore trophy school · Better odds for large fish.'})[context.school.kind]+'</p>' : '')+
      (remaining?'<p>'+remaining+' '+(remaining===1?'cast':'casts')+' left in this patch</p>':
        !water.patchId?'<p>No active patch here.</p>':'<p>No casts are available here right now.</p>')+
      '<p>'+esc(space)+'</p><button class="btn quiet" data-a="fishingtackle">Tackle Box</button>'+fishingToggle+(named?'<button class="btn quiet" data-a="fishpractice" data-id="'+esc(named.fid)+'">SQL practice and salvage</button>':'')+
      (named&&hasInspection(named)?'<button class="btn quiet" data-a="orderinspect">Inspect for your order</button>':'')+
      rows(preview.available,remaining?'Catchable now':'Fish in this habitat')+rows(preview.locked,'Higher Fishing skill')+
      rows(preview.unavailable,'Other conditions')+
      (preview.unidentified?'<p>There may be an unidentified fish in this water.</p>':'')+
      (!preview.canCast?'<p>'+esc(({tackle:'Equip a rig to cast.',depth:'Try water that fits your tackle.',boat:'Reach this water in a boat.'})[preview.reason]||
        'Try another patch or rig.')+'</p>':'')+'</div>');
  }

  function reserveReidCast(water,setup){
    const pier=reidPierSite();
    if(!pier||water.access!=='shore'||!setup.pole||!setup.lure)return null;
    const id='fish-harbor-sprat',skill=rv('fishing'),massMg=FishingCatalog.massMg(id,'plain',[.5,.5,.5]);
    const candidate={kind:'bite',reidGuide:true,id,massMg,day:dayKey(),landingDraw:0,
      pole:setup.pole.id,poleLimitMg:setup.pole.maxMg,tackle:setup.lure,rig:FishingCatalog.tackle(setup.lure).rig,
      market:{version:2,ordinaryGross:FishingCatalog.firstSaleQuote(id,massMg,skill,'site',2)}};
    const context={waterTile:water.waterTile,stance:water.stance,region:water.region,bodyId:water.bodyId,
      access:'shore',fid:pier.id,orderSite:pier.id,saleWater:'site',salinity:water.salinity,depth:water.depth};
    // Reserve a private portion. Neither the shared patch nor any bait is spent by this lesson.
    return FishingCast.reserve(S,A.world,{target:{x:water.x,y:water.y},
      patch:{id:water.patchId,cell:water.patchCell,expires:water.patchExpires},candidate,
      context,skill,difficulty:0,draw:0},now(),{});
  }
  function startWorldCast(target) {
    if(!supportsTimedFishing())return toast('Timed fishing is unavailable in this browser. Try the fishing lesson.');
    if(!castWorldVisible() || !fishingPoleEquipped() || castRuntime?.blocking())return;
    if(openPendingFishingLanding())return;
    const setup=fishingSetup(), equipped=setup.lure;
    if(!equipped)return openProfessionKit('fishing');
    const tappedWater=Scene.fishingAttemptAt(target.x,target.y);
    if(tappedWater?.outOfRange)return toast('Out of casting range');
    if(!tappedWater||target.patchId&&(tappedWater.patchId!==target.patchId||tappedWater.boatId!==target.boatId))return;
    const boat=tappedWater.boatId&&HOST.activeBoat();
    // Keep the tap-time pose for the school check inside the save lock.
    // The live riverboat can drift out of that stance while the lock is queued.
    const tappedRiverboat=boat?.hull===PersonalBoats.riverboat.id&&boat.id===tappedWater.boatId
      ? {id:boat.id,hull:boat.hull,world:boat.world,x:boat.x,y:boat.y} : null;
    let unavailable=false,outOfRange=false,charterExpired=false;
    castTransaction(()=>{
      const current=fishingSetup();
      if(!castWorldVisible() || !fishingPoleEquipped() || current.lure!==equipped ||
          current.pole?.id!==setup.pole?.id || current.bait?.id!==setup.bait?.id)return null;
      if(tappedRiverboat){
        const active=HOST.activeBoat();
        if(active?.id!==tappedRiverboat.id||active.hull!==tappedRiverboat.hull||Scene.piloting()!==tappedRiverboat.id)return null;
      }
      const water=tappedRiverboat ? tappedWater : Scene.fishingAttemptAt(target.x,target.y);
      if(!water||water.patchId!==tappedWater.patchId||water.boatId!==tappedWater.boatId)return null;
      if(water.outOfRange){outOfRange=true;return null;}
      if(water.boatId && BoatCharters.remaining(S,A.world,water.boatId)===0){charterExpired=true;return null;}
      if(water.reidGuide)return reserveReidCast(water,current);
      const quotas=fishingQuotas(water), fid=quotas.find(id=>fishLeft(id)>0);
      if(!fid)return null;
      const saleWater=quotas.length>1?'pooled':'site';
      const orderSite=saleWater==='pooled'?[water.region,water.bodyId,water.waterHabitat].join(':'):fid;
      const school=tappedRiverboat ? FishingSchools.at(water,tappedRiverboat) : fishingSchoolAt(water);
      const context=localFishContext(water,equipped,school);
      const {skill}=context, rig=FishingCatalog.tackle(equipped);
      const bait=setup.bait ? OutdoorEcology.item(setup.bait.id) : OutdoorEcology.species(S.ecologyBait);
      if(bait && S.farmGoods?.[OutdoorEcology.specimen(bait.id)])context.baitTarget=bait.baitTarget;
      if(!FishingCatalog.eligible(context).length){unavailable=true;return null;}
      const row=FishingCatalog.candidate(context,{species:rnd(),legendary:rnd()});
      const effects=FishingTackle.castEffects(setup.pole?.id,equipped);
      const lost=rnd()<FishingCatalog.lossChance(equipped,skill)*effects.lossFactor, survey=equipped==='survey';
      const found=!!row && rnd()<Math.min(.95,FishingCatalog.biteChance(context)+effects.biteBonus);
      const kind=lost?'break':found?(survey?'survey':'bite'):'quiet';
      const candidate={kind,tackle:equipped,rig:rig.rig,reservedBait:context.baitTarget?bait.id:null,
        pole:setup.pole?.id,poleLimitMg:setup.pole?.maxMg,hookMs:effects.hookMs};
      if(row)Object.assign(candidate,{id:row.id,landingDraw:rnd(),day:dayKey(),
        collectorOffer:FishingRecords.collectorOffer(S,A.world,row.id,water.region,dayKey(),rnd()),
        massMg:FishingCatalog.massMg(row.id,equipped,[rnd(),rnd(),rnd()])});
      const draw=rnd();
      if(kind==='bite' && skill>=70){
        const bonus=FishingCatalog.rareLureDrop(water,skill,rnd());
        if(bonus)candidate.bonusRig=bonus.id;
      }
      if(kind==='bite' && row.method==='hook' && !row.denominator)
        candidate.find=FishingRewards.reserve(rnd);
      if(kind==='bite'){
        candidate.massMg=FishingCatalog.schoolMass(row.id,equipped,candidate.massMg,context.school,rnd);
        candidate.market={version:2,ordinaryGross:FishingCatalog.firstSaleQuote(row.id,candidate.massMg,skill,saleWater,2,context.school)};
      }
      const cast=FishingCast.reserve(S,A.world,{target:{x:target.x,y:target.y},
        patch:{id:water.patchId,cell:water.patchCell,expires:water.patchExpires},candidate,
        context:{waterTile:water.waterTile,stance:water.stance,boatId:water.boatId,
        region:water.region,bodyId:water.bodyId,access:water.access,fid,
        ...(context.school ? {school:context.school} : {}),salinity:water.salinity,depth:water.depth,openWater:water.openWater,saleWater,orderSite},skill,difficulty:row?.difficulty??0,draw},now(),A.worlds[A.world]);
      if(!cast)return null;
      if(water.boatId && !BoatCharters.reserveCast(S,A.world,water.boatId,cast.id).ok)return null;
      const today=dayKey(), debit=S.fishd[fid]?.day===today?S.fishd[fid]:(S.fishd[fid]={day:today,n:0});
      debit.n++;
      // Move the one bait unit into the pending cast so shared cargo and stalls cannot take it.
      // Settlement consumes the reserved unit together with the cast receipt.
      if(candidate.reservedBait){
        if(setup.bait){
          const inventory={...fishingKitContext(),blocked:false};
          const quote=ProfessionInventory.quote(inventory,{kind:'consume',ref:setup.bait,count:1});
          if(!quote.ok||!ProfessionInventory.apply(inventory,quote).ok)return null;
        }else{Farm.change(S.farmGoods,OutdoorEcology.specimen(bait.id),-1);delete S.ecologyBait;}
      }
      return cast;
    }).then(cast=>{
      if(outOfRange&&castWorldVisible())toast('Out of casting range');
      else if(charterExpired && castWorldVisible())toast('Your charter casts are used. Return to Tallyport.');
      else if(unavailable && castWorldVisible())toast('Hold the water to see fish and requirements, or equip a different rig.');
      else if(cast){Sound.sfx('fishCast');wakeFishing();}
      else if(castWorldVisible() && !castingState())toast('That patch has changed. Choose another spot.');
    });
  }
  function settledLanding(row,context,receipt,disposition) {
    const intoHold=receipt.destination?.access==='boat' && disposition==='keep';
    // Import historical counts before recordTimed includes this landing.
    FieldJournal.baseline(S);
    const landing=FishingRecords.recordTimed(S,A.world,receipt.castId,disposition,intoHold);
    if(!landing)throw new Error('Invalid fishing landing');
    if(intoHold){
      const item=FishingRecords.stock(S,A.world).find(row=>row.catchId===landing.catchId);
      const kept=admitBoatFind(receipt,{ref:{kind:'catch',item},count:1,id:landing.catchId},BoatCargo.originKinds.timedFish);
      if(!kept.ok)throw new Error('The hold could not keep the landed fish');
    }
    const sequence=(Number.isSafeInteger(S.ecologyFishingSequence)?S.ecologyFishingSequence:0)+1;
    const [x,y]=context.waterTile;
    FieldJournal.record(S,{kind:'landed',book:'fishing',id:row.id,source:context.fid,generation:sequence,
      castId:receipt.castId,date:receipt.day,massMg:receipt.massMg,pole:receipt.pole,
      lure:receipt.tackle,bait:receipt.bait,access:receipt.destination?.access,bodyId:receipt.bodyId,
      personalBest:landing.best===receipt.massMg && (landing.previousBest===null || landing.previousBest<receipt.massMg),
      site:{space:'world',region:context.region,x,y}});
    S.ecologyFishingSequence=sequence;
    if(OutdoorEcology.species(row.id)?.band===2 && !S.ecologyRareFish)
      S.ecologyRareFish={world:A.world,actor:S.uid,species:row.id};
    return landing;
  }
  function settleWorldCast(id,answer) {
    const ended=FishingCast.resolve(S,A.world,id,answer);
    if(ended?.status==='break'){
      if(ended.candidate.pole){
        const context={...fishingKitContext(),blocked:false};
        const ref={store:'supplies',id:ended.candidate.tackle};
        const quote=ProfessionInventory.quote(context,{kind:'consume',ref,count:1});
        if(!quote.ok||!ProfessionInventory.apply(context,quote).ok)return null;
      }else if(!FishingRecords.lose(S,A.world,ended.candidate.tackle))return null;
    }
    if(ended?.guidedHook){
      const landed=FishingCast.land(S,A.world,id,{landed:true,now:now(),quality:1});
      if(!landed)return null;
      const receipt=FishingCast.landedReceipt(S,A.world,id);
      if(!ReidLessons.record(S,{type:'pier-landing',receipt}))return null;
      const result=rewardWorldLanding(landed,1);
      return FishingCast.rememberLanding(S,A.world,result)?result:null;
    }
    if(ended?.status==='hooked'){
      const row=FishingCatalog.get(ended.candidate.id), circle=row.sqlCircle;
      const active=castingState();
      const enhanced=ordinaryLanding(row,active.context);
      const chance=odds(active.skill,diffOf(Math.max(1,circle)),'correct').p;
      if(enhanced)active.workDecision=prepareWorkSql(circle,active.id,chance<95?'chance':null,{insideCommit:true});
      const progress=SqlMastery.summary(activeLearningWorld(),circle);
      const priorities=enhanced&&!progress.conceptGate&&progress.requiredPercent===20?progress.missing:[];
      const task=Learning.next(learningState(),{circle,seed:rid(),beginnerCreature:circle===0,exactCircle:true,priorityConcepts:priorities});
      if(!task)throw new Error('No landing query for circle '+circle);
      active.task={...task,manuscriptCopy:1};
    }
    return ended;
  }
  function openHookedQuery(cast) {
    if(!cast || cast.phase!=='sql' || FI?.timed===cast.id)return;
    if(FI || !castWorldVisible())return false;
    const row=FishingCatalog.get(cast.candidate.id);
    const decision=cast.workDecision, presentation=decision?.receipt||'landing-'+Math.floor(SqlMastery.actionRoll(cast.id)*4294967296).toString(36);
    FI={timed:cast.id,owner:S,world:A.world,task:FishingCast.landingTask(cast),c:row.sqlCircle,workDecision:decision,
      historyPresentation:presentation,historyAttempt:cast.sqlError?1:0,
      draft:cast.draft||'',err:cast.sqlError||'',res:null,busy:false};
    closeSheet();closeSay();Scene.pause();
    if(decision&&!decision.prompt){runHookedQuery(false,true);return true;}
    $('#enc').hidden=false;$('#nav').hidden=true;
    drawHookedQuery();
    return true;
  }
  function drawHookedQuery() {
    const cast=castingState();
    if(!cast || FI?.timed!==cast.id)return;
    const row=FishingCatalog.get(cast.candidate.id), el=$('#enc');
    el.className='q pk fi fishing-sql';felt(0);
    const circle=FI.c?CIRCLE[FI.c]+' Circle':'Circle 0';
    const pct=grade=>odds(cast.skill,diffOf(Math.max(1,FI.c)),grade).p;
    const decision=FI.workDecision;
    const bonusNotice=decision?.prompt?'<p class="cap2">'+(decision.required?'SQL required':'Optional SQL boost')+
      (decision.bonusPercent?' · +'+decision.bonusPercent+'% to landing chance':'')+'</p>':'';
    const leave=row.method==='survey'?'Observe and release':'Release fish';
    el.innerHTML='<header class="q-head"><button class="q-x" data-a="fileave">'+leave+'</button><div class="q-steps">'+
      esc(row.name)+' · '+circle+'</div></header><div class="pk-body"><div class="fi-ask"><canvas class="fishing-sql-view" aria-hidden="true" hidden></canvas>'+
      '<p class="fishing-sql-prompt">'+esc(FI.task.manuscriptCopy===1?FI.task.ask:'Finish the SQL you saved when this fish took the hook.')+'</p>'+(FI.task.manuscriptCopy!==1?'<details class="lesson"><summary>Review saved SQL</summary><pre class="code">'+codeHL(FI.task.sql)+'</pre></details>':'')+'<p class="cap2">Correct · '+pct('correct')+'% to land. Wrong · '+pct('wrong')+'%.</p>'+
      bonusNotice+(FI.c===0?'<p class="cap2">Choose the requested column and table. Open Tables to see their names.</p>':'')+
      (FI.err?'<p class="verdict bad">'+esc(FI.err)+' One repair. Your next answer settles this cast.</p>':'')+'</div></div><div class="dock pk-dock">'+
      kbHTML(FI.task,FI.c,'Land fish',true)+'</div>';
    FI.drawing=true;mountQueryWorkspace(el);kbDraw();const ta=$('#sql');ta.value=FI.draft;kbGrow();kbFocus();FI.drawing=false;
    Scene.fishingStill(el.querySelector('.fishing-sql-view'));
  }
  function saveHookedDraft(ta) {
    if(!FI?.timed || FI.drawing || FI.busy || FI.owner!==S || FI.world!==A.world || staleDevice())return;
    const cast=castingState();
    if(cast?.id!==FI.timed || cast.phase!=='sql' || cast.draft===ta.value)return;
    FI.draft=ta.value;cast.draft=ta.value;save();
  }
  function runHookedQuery(release=false,automatic=false) {
    const session=FI, cast=castingState();
    if(!session?.timed || session.busy || cast?.id!==session.timed || session.owner!==S || session.world!==A.world)return;
    const sql=$('#sql')?.value||'';
    if(!release&&!automatic&&!sql.trim())return;
    const historyAttempt=session.historyAttempt;
    session.busy=true;
    castTransaction(()=>{
      const active=castingState();
      if(active?.phase!=='sql'||active.id!==session.timed)return null;
      const row=FishingCatalog.get(active.candidate.id), decision=active.workDecision;
      const guided=active.context.fid==='f1-pier'&&gid()==='fish';
      const excluded=guided||row.method!=='hook';
      let verdict=release||automatic?null:Engine.grade(FishingCast.landingTask(active),sql);
      if(verdict?.err && !active.sqlError){
        active.sqlError=verdict.err;active.draft=sql;
        recordAttempt(session,active.task,verdict,sql,{profession:'fishing',activity:'landing',masteryCircle:session.c,
          masteryReceipt:session.historyPresentation,masteryExcluded:excluded});
        return {syntax:verdict.err};
      }
      if(verdict?.err)verdict={...verdict,ok:false,grade:'wrong',quality:0,share:0,used:[]};
      session.syntaxError=Boolean(active.sqlError);
      const power=automatic?automaticWork:verdict?workGrade(session,verdict):null;
      const quality=power===automaticWork?1:verdict?.quality;
      const base=power?odds(active.skill,diffOf(Math.max(1,session.c)),effectiveWorkGrade(power),power.share).p:0;
      const boost=independentlyBoosted(session,verdict);
      const chance=boost?SqlMastery.chance(base,boost,95):base;
      const overLimit=active.candidate.poleLimitMg!=null &&
        !FishingTackle.withinLimit(active.candidate.poleLimitMg,active.candidate.massMg);
      const landed=!!power&&!overLimit&&active.candidate.landingDraw*100<chance;
      const ordinaryWin=landed&&active.candidate.landingDraw*100<base;
      const collectorOpportunity=ordinaryWin&&FishingRecords.collectorAvailable(S,A.world,active.candidate.id,
        active.context.region,active.candidate.day);
      if(landed&&!ordinaryWin){delete active.candidate.find;delete active.candidate.bonusRig;}
      const ended=FishingCast.land(S,A.world,active.id,{landed,now:now(),collectorOpportunity,quality});
      if(!ended)return null;
      if(!release)commitWorkSql(decision);
      if(power)Object.assign(S.fishingCast.last,{grade:verdict?.grade,chance,draw:active.candidate.landingDraw});
      if(verdict){
        S.stats.q++;
        if(verdict.ok){S.stats.ok++;trainSql(verdict.used||[],session.c,sql);}
        recordAttempt(session,active.task,verdict,sql,{profession:'fishing',activity:'landing',assisted:guided,
          masteryCircle:session.c,masteryReceipt:session.historyPresentation,masteryExcluded:excluded,rpg:landed?'success':'failure'});
      }
      if(release){
        if(ended.candidate.kind==='survey'){
          FishingRecords.observe(S,A.world,{id:ended.candidate.id,region:ended.context.region,bodyId:ended.context.bodyId,at:now()});
          return {...ended,text:'Lamprey observed and released.'};
        }
        return {...ended,text:'Fish released.'};
      }
      const result=landed?rewardWorldLanding(ended,quality):{...ended,text:overLimit?'The fish exceeded your pole’s weight limit.':'The fish slipped away.'};
      const label=verdict&&{correct:'Correct',close:'Close',partial:'Partly right',wrong:'Wrong'}[verdict.grade];
      result.text+=(label?' · '+label+' SQL':'')+' · '+formatOdds(chance)+'% landing chance'+
        (chance>base?' · SQL boost +'+formatOdds(chance-base)+' points':'');
      if(landed&&!FishingCast.rememberLanding(S,A.world,result))throw new Error('The fishing result could not be saved');
      return result;
    }).then(out=>{
      session.busy=false;
      if(FI!==session || S!==session.owner || A.world!==session.world)return;
      if(!out){session.historyAttempt=historyAttempt;if(automatic){fiClose(true);wakeFishing();}return toast('The query could not be saved. Try again.');}
      if(out.syntax){session.draft=sql;session.err=out.syntax;return drawHookedQuery();}
      if(!release&&session.workDecision?.consumesArm)clearWorkSql();
      fiClose(true);
      if(out.status!=='landed')castRuntime.finish(out);
      wakeFishing();
    }).catch(()=>{session.busy=false;toast('The landing could not be saved. Try again.');});
  }

  function admitShoreFind(found) {
    const ref=found?.ref, count=found?.count;
    if(PersonalBoats.active(S,A.world) || !Number.isSafeInteger(count) || ItemMass.measureMg(ref,count)===null)return false;
    if(ref.store==='inv'){
      if(S.inv.length>=60 || S.inv.some(item=>item.id===ref.value.id))return false;
      return !!give(ref.value);
    }
    if(ref.store==='coinage' && ref.key==='gold' && Number.isSafeInteger(S.gold+count))S.gold+=count;
    else if(ref.store==='bandages' && Number.isSafeInteger((S.bandages||0)+count))S.bandages=(S.bandages||0)+count;
    else if(ref.store==='food' && ref.key==='loaf' && Number.isSafeInteger((S.food.loaf||0)+count))addFood('loaf',count);
    else if(ref.store==='scr' && count===1 && Number.isSafeInteger((S.scr[ref.key]||0)+count))addScroll(ref.key);
    else return false;
    return true;
  }
  function fishingBoatReach(boatId) {
    if(typeof Scene.boatHoldAccess==='function')return !!Scene.boatHoldAccess(A.world,boatId);
    return Scene.piloting()===boatId && !!PersonalBoats.owned(S,A.world,boatId);
  }
  function admitBoatFind(receipt, found, kind) {
    const {boatId}=receipt.destination;
    if(!fishingBoatReach(boatId))return {ok:false,reason:'reach'};
    const hold=BoatCargo.lookup(S,A.world,boatId);
    if(!hold)return {ok:false,reason:'boat'};
    const origin=kind===BoatCargo.originKinds.namedSalvage?
      {kind,receiptId:receipt.castId,sourceId:receipt.sourceId,boatId}:
      {kind,castId:receipt.castId,sourceId:found.source};
    return BoatCargo.admitExact(S,A.world,boatId,{ref:found.ref,count:found.count,cargoId:found.id,
      origin,revision:hold.revision});
  }
  function keepExtraLanding(receipt,found) {
    if(ItemMass.measureMg(found?.ref,found?.count)===null)return false;
    const boat=receipt.destination?.access==='boat';
    const named=receipt.stage==='salvage';
    if(found.kind==='rig'){
      const context={...fishingKitContext(),blocked:false};
      const kit=ProfessionInventory.view(S,A.world,'fishing');
      const admit=boat?ref=>admitBoatFind(receipt,{...found,ref},
        named?BoatCargo.originKinds.namedSalvage:BoatCargo.originKinds.timedRig).ok:
        kit.tier?()=>{const id=found.ref.key;
          const quote=ProfessionInventory.quote(context,{kind:'add',ref:{store:'supplies',id},
            item:{id,name:found.name,kitId:'fishing',group:'supplies'},count:1});
          return quote.ok&&ProfessionInventory.apply(context,quote).ok;
        }:null;
      return FishingRecords.claimRig(S,A.world,found.ref.key,found.source,admit);
    }
    if(boat)return admitBoatFind(receipt,found,named?BoatCargo.originKinds.namedSalvage:BoatCargo.originKinds.timedFind).ok;
    return receipt.destination?.access==='shore' && admitShoreFind(found);
  }
  function rewardWorldLanding(ended,quality,disposition='keep',recorded=null) {
    const row=FishingCatalog.get(ended.candidate.id), {context,candidate}=ended;
    const receipt=FishingCast.landedReceipt(S,A.world,ended.id);
    if(!recorded && disposition==='keep' && receipt.destination?.access==='shore' &&
        FishingRecords.carriedCount(S,A.world)>=fishingCatchCapacity()){
      settledLanding(row,context,receipt,'pending');
      if(!FishingCast.deferLanding(S,A.world,ended.id))throw new Error('The tackle choice could not be saved');
      return Object.assign(ended,{text:row.name+' · Catch waiting',weightMg:receipt.massMg});
    }
    if(!recorded && disposition==='keep' && receipt.destination?.access==='boat'){
      const {boatId}=receipt.destination;
      const {ref,count}=pendingFishingItem(receipt);
      const quote=BoatCargo.quoteLoad(S,A.world,boatId,ref,count);
      if(!quote.ok || !fishingBoatReach(boatId)){
        settledLanding(row,context,receipt,'pending');
        const pending=FishingCast.deferLanding(S,A.world,ended.id);
        if(!pending)throw new Error('The fishing hold decision could not be saved');
        ended.text=row.name+' · Catch waiting';
        ended.weightMg=receipt.massMg;
        return ended;
      }
    }
    const landing=recorded || settledLanding(row,context,receipt,disposition);
    const badge=landing.badge?' · '+landing.badge:'';
    ended.text=row.name+badge+' · Caught '+landing.landed;
    ended.weightMg=candidate.massMg;
    ended.large=landing.estimated;
    const cutout=FishingCatalog.catchImage(row.id);
    if(cutout)ended.cutout=cutout;
    if(landing.disposition==='release')ended.text+=disposition==='release'?' · Released':' · Released (pack full)';
    let extra;
    if(landing.catchId && candidate.bonusRig){
      const bonus=FishingCatalog.tackle(candidate.bonusRig);
      if(bonus?.cache && FishingRecords.canClaimRig(S,A.world,bonus.id,bonus.cache))
        extra={id:'fish-rig:'+ended.id,kind:'rig',source:bonus.cache,count:1,ref:{store:'rigs',key:bonus.id},name:bonus.name};
    }
    extra ||= FishingRewards.select(ended,{kept:!!landing.catchId,rareRigAwarded:false,
      collectorOpportunity:receipt.collectorOpportunity},makeItem);
    if(extra && ItemMass.measureMg(extra.ref,extra.count)!==null){
      if(keepExtraLanding(receipt,extra))ended.text+=' · Found '+extra.name;
      else if(FishingCast.deferLanding(S,A.world,ended.id,'extra',extra))
        ended.text+=' · Find waiting';
    }
    const tier=FishingCatalog.rewardTier(context.region,ended.skill), before=progressionView();
    ended.xp=experience(S,{source:'profession',activity:'fish',tier,opportunity:ended,notify:false});
    if(ended.xp>0&&before){
      ended.beforeXp={level:before.level,skill:{entitlement:before.skill.entitlement,levelCeiling:before.skill.levelCeiling},
        stat:{entitlement:before.stat.entitlement,ceiling:before.stat.ceiling}};
    }
    gain('fishing',Math.min(95,tier*10),quality);
    if(row.use==='Fish' && landing.catchId){
      curriculumPractical(S,'fish','fishing','fish',context.region);
      const site=context.orderSite || String(context.fid);
      if(FishingRecords.orderCatch(S,A.world,landing.catchId,ended.id,site,true))
        AdvancementOrders.linkWatershed(orderState(),S.uid,{id:ended.id,kind:'fish',site,payload:landing.catchId},farmState().time);
    }
    return ended;
  }
  function fishContext(e){
    if(!e||typeof ReidLessons==='undefined'||!fishingPoleEquipped())return null;
    const named=Scene.fishingPracticeSite(e.fid);
    const context=named&&OutdoorEcology.regionalWater(Scene.fishableWater(named),named,Scene.sites());
    if(!context)return null;
    const fid=OutdoorEcology.quota(context,e,Scene.sites());
    if(!fid)return null;
    return {...context,fid,ground:OutdoorEcology.fishingGround(context,{...e,fid:e.fid===fid?fid:undefined})};
  }
  function fishOpen(e, i) {
    if(typeof FishingCast!=='undefined' && castingState())return toast('Finish your cast first.');
    if(openPendingFishingLanding())return;
    const context=fishContext(e);
    if(!context)return toast('Equip a fishing rod and move into casting reach.');
    if(context.boatId && BoatCharters.remaining(S,A.world,context.boatId)===0)
      return toast('Your charter casts are used. Return to Tallyport.');
    if(context.access==='boat' && !supportsTimedFishing())return toast('Open this save in a browser that supports boat cargo.');
    if(!Number.isInteger(i)||i<0||i>2)return;
    e={...e,fid:context.fid,r:context.region,targetFid:e.fid};
    if (!fishLeft(e.fid)) return toast('Try another fishing ground, or come back tomorrow.'); const r = e.r, c = gOn()&&r===1?1:Math.max(1, Math.min(8, i === 0 ? r - 2 : i === 1 ? r : r + 1)), tpl = pick(BOUNTIES.filter(b => b.r === c)).id;
    Sound.sfx('fishCast'); closeSay(); closeSheet(); FI = { e, r, i, c, context, owner:S, world:A.world, task: gOn()&&r===1?tutTask():prepareLearning(makeTask({ tpl, seed: seeded(tpl) },'fishing')), res: null, out: null, err: '', draft: '' }; Scene.pause(); $('#enc').hidden = false; $('#nav').hidden = true; fiDraw();
  }
  function namedSalvageId(context, attempt) {
    return ['salvage',A.world,S.uid,context.fid,attempt.day,attempt.n].join(':');
  }
  function namedSalvageItems(context, attempt, itemIcon, rewards) {
    const boat=context.access==='boat', castId=namedSalvageId(context,attempt);
    const destination={access:context.access,owner:S.uid,world:A.world,...(boat?{boatId:context.boatId}:{})};
    const receipt={stage:'salvage',castId,sourceId:context.fid,destination};
    const items=[];
    const add=(name,ref,id=castId+':'+items.length)=>items.push({id,kind:'salvage',name,ref,count:1});
    for(const item of rewards.items)add(item.name,{store:'inv',value:item},item.id);
    for(const page of rewards.scrolls)add(PAGES.find(row=>row.id===page)?.name || 'Scroll',{store:'scr',key:page});
    rewards.items=[];rewards.scrolls=[];
    if(boat && (itemIcon==='pearl' || itemIcon==='oldcoin')){
      const pearl=itemIcon==='pearl';
      const quote=Math.round(rewards.gold*(1+bonus('gold')/100));
      add(pearl?'Pearl oyster':'Old gold coin',{store:'fishingFinds',key:pearl?'pearl-oyster':'old-coin',quote});
      rewards.gold=0;
    }
    if(itemIcon==='sunkchest'){
      const profile=context.waterHabitat;
      const cache=context.openWater&&context.salinity==='salt'&&boat?'offshore-wreck':
        profile==='lake-rock'||profile==='lake-cold-drop'?'island-wreck':
        ['river-pool','river-run','silt-outlet'].includes(profile)?'flooded-river':null;
      const rig=cache&&FishingCatalog.tackles.find(item=>item.cache===cache);
      if(rig && FishingRecords.canClaimRig(S,A.world,rig.id,cache))
        items.push({id:castId+':rig',kind:'rig',name:rig.name,ref:{store:'rigs',key:rig.id},count:1,source:cache});
    }
    const held=[], waiting=[], itemsShown=[], scrollsShown=[];
    if(itemIcon==='sunkchest'&&awardFieldPage(context.region))held.push('a sealed field page');
    for(const item of items){
      if(!keepExtraLanding(receipt,item)){waiting.push(item);continue;}
      if(item.ref.store==='inv')itemsShown.push(item.ref.value);
      else if(item.ref.store==='scr')scrollsShown.push(pageById(item.ref.key));
      else held.push(item.name);
    }
    if(waiting.length && !FishingCast.deferSalvage(S,A.world,castId,context.fid,context.access,context.boatId,waiting))
      throw new Error('The salvage disposition could not be saved');
    return {itemsShown,scrollsShown,text:(held.length?' Recovered '+held.join(', ')+'.':'')+
      (waiting.length?' A find is waiting for room.':'')};
  }
  async function fiRun() {
    if(FI?.timed)return runHookedQuery();
    if(!FI||FI.res||FI.busy)return;
    if(FishingCast.pendingLanding(S,A.world)){fiClose();openPendingFishingLanding();return;}
    const target={...FI.e,fid:FI.e.targetFid}, context=fishContext(target);
    const original=FI.context;
    if(FI.owner!==S||FI.world!==A.world||!context||!fishLeft(context.fid)||
      ['fid','region','access','boatId','ground'].some(key=>context[key]!==original[key])||
      String(context.waterTile)!==String(original.waterTile)||String(context.stance)!==String(original.stance)){
      fiClose();
      return toast('The cast changed. Choose the water again.');
    }
    if(staleDevice())return toast('Reload to use the newer save on this device.');
    const sql=$('#sql').value;
    if(!sql.trim())return;
    FI.draft=sql;
    const res=Engine.grade(FI.task,sql);
    if(res.err){
      recordAttempt(FI,FI.task,res,sql,{profession:'fishing'});
      FI.err=res.err;FI.syntaxError=true;save();return fiDraw();
    }
    let settlement;
    const historyBefore={historyTask:FI.historyTask,historyAttempt:FI.historyAttempt,
      historyPresentation:FI.historyPresentation,historyApplied:FI.historyApplied?.slice()};
    const session=FI;
    const commit=()=>farmCommit(()=>{
    if(FI!==session || S!==session.owner || A.world!==session.world || FishingCast.pendingLanding(S,A.world))return false;
    const current=fishContext(target);
    if(!current || !fishLeft(current.fid) ||
      ['fid','region','access','boatId','ground'].some(key=>current[key]!==context[key]) ||
      String(current.waterTile)!==String(context.waterTile)||String(current.stance)!==String(context.stance))return false;
    const fid=FI.e.fid, existing=S.fishd[fid], day=dayKey();
    const attempt={day,n:(existing?.day===day?existing.n:0)+1};
    if(context.boatId && !BoatCharters.reserveCast(S,A.world,context.boatId,namedSalvageId(context,attempt)).ok)
      return 'Your charter casts are used. Return to Tallyport.';
    S.fishd[fid]=attempt;
    S.stats.q++; if (res.ok) { S.stats.ok++; trainSql(res.used || [], FI.c, sql); }
    const fs = rv('fishing'), r = FI.r, deep = FI.i, diff = FI.c * 10 + deep * 6, o = odds(fs + 25, diff, res.grade, res.share), u = rnd(), index = OutdoorEcology.fishingIndex(deep,fs,u,FISHNEED), G = { gold: 0, items: [], scrolls: [], food: {} }; let t, ic = '';
    if (rnd() * 100 >= o.p) { const junk = !res.ok && rnd() < .35 ? pick(JUNK) : ''; t = res.ok ? 'Right answer, but nothing’s biting. Try another cast.' : junk ? `You pull up ${junk}.` : 'Nothing bites.'; if (junk) ic = /boot/.test(junk) ? 'boot' : /weed|reed/.test(junk) ? 'weed' : /key/.test(junk) ? 'rustkey' : ''; }
    else if (index===-1) { const k = pick(['chest', 'pearl', 'coin', 'bottle']); ic = { chest: 'sunkchest', pearl: 'pearl', coin: 'oldcoin', bottle: 'bottle' }[k];
      if (k === 'chest') { G.items.push(makeItem(rollRarity(luck(), 2), r)); G.gold = rint(10, 25) * r; t = 'The line snags, then gives. Up comes a small locked chest, streaming water.'; } else if (k === 'pearl') { G.gold = 40 * r; t = context.access==='boat'?'An oyster with a pearl inside.':'An oyster with a pearl inside. You sell it on the spot.'; } else if (k === 'coin') { G.gold = 26 * r; t = 'An old gold coin, crusted with barnacles.'; }
      else { const left = PAGES.filter(p => ['craft','shadow'].includes(p.book) && p.c === Math.min(8, r) && !owned(p.id) && !S.scr[p.id]); if (left.length) G.scrolls.push(pick(left).id); else S.hints++; t = 'A corked bottle with a scroll inside.'; } }
    else t='Practice complete. Look for a highlighted patch to hook a fish.';
    const salvage=index===-1&&['sunkchest','pearl','oldcoin','bottle'].includes(ic)?namedSalvageItems(context,attempt,ic,G):null;
    if(salvage)t+=salvage.text;
    const caught=ic && !['boot','weed','rustkey'].includes(ic);
    recordAttempt(FI,FI.task,res,sql,{profession:'fishing',rpg:caught?'success':'failure',masteryExcluded:true});
    if(caught)experience(S,{source:'profession',activity:'fish',tier:FI.c,opportunity:FI});

    const gn=gain('fishing',Math.min(95,diff),{correct:1,close:.6,partial:.4,wrong:0}[res.grade]), got=grant(G);
    if(salvage){
      got.items.push(...salvage.itemsShown);
      got.scrolls.push(...salvage.scrollsShown.filter(Boolean));
    }
    settlement={caught,t,got,gn,ic};
    return true;
    });
    session.busy=true;
    let committed;
    try{committed=supportsTimedFishing()?await fishingExclusive(commit):commit();}
    catch{committed='The salvage result could not be saved. Try again.';}
    session.busy=false;
    if(FI!==session)return;
    if(committed!==true){Object.assign(FI,historyBefore);delete FI.progressionSequences;return toast(committed||'The fishing spot changed. Try again.');}
    Sound.sfx(settlement.caught?'fishCatch':'fishEmpty');
    FI.res=res;FI.out=settlement;
    finishGuidedPier(FI.e.targetFid,context.access);
    fiDraw();
  }
  function fiClose(committed=false) {
    if(FI?.timed && !committed)return runHookedQuery(true);
    FI=null;$('#enc').hidden=true;$('#enc').innerHTML='';$('#nav').hidden=false;Scene.refresh();render();
  }
  function fiDraw() {
    const charterLeft=FI.context?.boatId?BoatCharters.remaining(S,A.world,FI.context.boatId):null;
    const el = $('#enc'), t = FI.task=prepareLearning(FI.task), res = FI.res, left = Math.min(fishLeft(FI.e.fid),charterLeft??Infinity); el.className = 'q pk fi'; felt(0);
    const verdict = res ? `<p class="pk-q ${res.ok ? 'me' : ''}"><b>${res.ok ? 'A clean cast' : res.grade === 'close' ? 'Close' : res.grade === 'partial' ? 'Part of the way' : 'Not the answer'}</b>${res.ok ? '' : `<span>${esc(res.why || res.msg || '')}</span>`}</p><p class="pk-res">${FI.out.ic && ART && ArtData.icons.at[FI.out.ic] ? ico(FI.out.ic) + ' ' : ''}${esc(FI.out.t)}</p>${spoilsHTML(FI.out.got)}${gainsHTML(FI.out.gn ? [FI.out.gn] : [])}` : '';
    const question = `<div class="fi-ask">${t.teaching||''}<p>${esc(t.ask)}</p>${t.tip ? `<p class="cap2">${t.tip}</p>` : ''}</div>`;
    const error = FI.err ? `<p class="pk-q"><span>${esc(FI.err)}</span></p>` : '';
    const body = `<div class="pk-body"><p class="pk-log">${esc(CASTS[FI.i].n)}</p>${res?verdict:question+error}</div>`;
    let dock, after = null;
    if (res) dock = `<div class="row"><button class="btn quiet big" data-a="fileave">Leave the water</button>${left ? `<button class="btn solid big" data-a="fiagain">Cast again (${left} left)</button>` : ''}</div>`;
    else { dock = `<div class="pk-rd"><button class="btn sm quiet" data-a="fileave">‹ Leave</button><span>Fishing ${rv('fishing').toFixed(1)} · ${CIRCLE[FI.c]} Circle question</span></div>` + kbHTML(t, FI.c, 'Cast', true); after = () => { kbDraw(); const ta = $('#sql'); if (FI.draft) ta.value = FI.draft; kbFocus(); }; }
    el.innerHTML = `<header class="q-head"><button class="q-x" data-a="fileave">‹ Leave</button><div class="q-steps"><span class="on">Fishing</span><i>·</i><span>${left} cast${left === 1 ? '' : 's'} left here</span></div></header>${body}<div class="dock pk-dock">${dock}</div>`; if (after) {mountQueryWorkspace(el);after();}
  }

  let WH = null, BJ = null;
  const HKW = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'COUNT(*)', 'GROUP BY', 'ORDER BY', 'DESC', 'JOIN', 'ON', 'SUM(', 'CASE WHEN', 'THEN', 'ELSE', 'END', 'BETWEEN', 'IN (', 'MAX(', 'LIMIT', 'AS'];
  const felt = n => { $('#enc').style.backgroundImage = n && ART && ArtData.tables ? `linear-gradient(rgba(12, 34, 25, .5), rgba(12, 34, 25, .62)), url(art/bg/S0${n}.jpg)` : ''; };
  const houseOpen = () => { closeSay(); closeSheet(); Scene.pause(); $('#enc').hidden = false; $('#nav').hidden = true; };
  function houseClose(net) { felt(0); WH = BJ = null; $('#enc').hidden = true; $('#enc').innerHTML = ''; $('#nav').hidden = false; Scene.refresh(); render(); renderHud(); if (net) toast(`You leave ${net > 0 ? 'up ' + net : 'down ' + -net} gold`); }
  const resHTML = res => !res ? '' : res.err ? `<p class="pk-q"><span>${esc(res.err)}</span></p>` : `<div class="hs-res">${tableHTML(res, 8)}</div>`;
  const houseKb = (T, draft, label, first, adapter) => { const task = T.practiceSetup ? T : { tables: Object.keys(T.cols) }; const html = kbHTML({ ...task, columns: T.columns || T.cols, kw: HKW, schemaOnly:true }, 0, label, true, adapter); return { html, after() { mountQueryWorkspace($('#enc'));kbDraw(); const ta = $('#sql'); ta.value = draft || first; kbFocus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { } } }; };
  function whOpen(r, practice = false) {
    const room=Poker.ROOM[r-1];
    if(!room||WH||BJ||staleDevice())return;
    if(!practice){
      if(S.gold<room.bb)return toast('The smallest bet here is '+room.bb+' gold.');
      houseOpen();
      WH={r,bb:room.bb,owner:S,world:A.world,net:0,choice:'number:0',turn:0};
      return rouletteDraw();
    }
    const bb=room.bb,day=dayKey();
    houseOpen(); WH = { practice:true,r, bb, F: House.flaw(r, day), mode: 'study', res: null, bet: null, last: null, draft: { study: '', bet: '' }, net: 0 }; whDraw();
  }
  function whRun() { const sql = WH.practice&&$('#sql')?.value.trim(); if (!sql) return; WH.draft[WH.mode] = sql; const db = Engine.scratch(House.wheelTables(WH.F).script), res = db.read(sql); db.close(); if (WH.mode === 'study') { WH.res = res; WH.bet = null; } else { WH.bet = House.cover(res); WH.res = null; } WH.last = null; whDraw(); }
  function whSpin(d) {
    if(!WH||WH.practice||WH.owner!==S||WH.world!==A.world||WH.turn!==Number(d.turn))return;
    const stake=WH.bb*Number(d.m);
    let settled;
    const result=farmCommit(()=>{
      settled=House.rouletteSpin(WH.choice,stake,WH.bb,S.gold);
      if(!settled)return 'Choose an affordable stake.';
      const day=dayKey();
      if(S.wheel?.day!==day)S.wheel={day,won:{}};
      S.gold+=settled.net;
      S.wheel.won[WH.r]=(S.wheel.won[WH.r]||0)+settled.net;
      S.wheel.last={...settled,region:WH.r};
      return true;
    });
    if(result!==true)return toast(result);
    WH.turn++;WH.net+=settled.net;
    rouletteDraw();
  }
  function rouletteDraw() {
    const el=$('#enc'), result=S.wheel?.day===dayKey()&&S.wheel.last?.region===WH.r?S.wheel.last:null;
    const options=House.rouletteOptions.map(bet=>
      `<option value="${bet.id}"${bet.id===WH.choice?' selected':''}>${bet.id.startsWith('number:')?'Number ':''}${bet.label} · ${bet.profit}:1</option>`).join('');
    const bets=[1,2,5].map(m=>`<button class="btn" data-a="whspin" data-m="${m}" data-turn="${WH.turn}"${S.gold<WH.bb*m?' disabled':''}>Spin for ${coin(WH.bb*m)} gold</button>`).join('');
    el.className='q pk';felt(2);
    el.innerHTML=`<header class="q-head"><button class="q-x" data-a="houseleave">‹ Leave</button><div class="q-steps"><b>Roulette</b></div></header>
      <div class="pk-body"><label>Bet <select id="roulette-bet">${options}</select></label>
      ${result?`<p class="pk-q" role="status"><b>${result.pocket} · ${result.color}</b><span>${result.net>0?'+':''}${result.net} gold</span></p>`:''}
      </div><div class="dock pk-dock"><div class="row">${bets}</div></div>`;
  }
  function whDraw() {
    const el = $('#enc'), T = House.wheelTables(WH.F), L = WH.last, P = L && House.POCKETS[L.p - 1]; el.className = 'q pk'; felt(2);
    const lastHTML = L ? `<p class="pk-q ${L.hit ? 'me' : ''}"><b>The ball lands on ${L.p}: ${P.color}, ${P.book}, ring ${P.ring}</b><span>${L.hit ? 'Your bet covered it: +' + L.net + ' gold' : 'Not one of yours: ' + L.net + ' gold'}</span></p>` : '';
    const betHTML = WH.mode === 'bet' && WH.bet ? (WH.bet.err ? `<p class="pk-q"><span>${esc(WH.bet.err)}</span></p>` : `<p class="pk-q me"><b>Your query covers ${WH.bet.set.length} of 36 pockets</b><span>Sample payout ${WH.bet.pays.toFixed(2)} for 1</span></p>`) : '';
    const kb = houseKb(T, WH.draft[WH.mode], WH.mode === 'study' ? 'Run' : 'Check bet', WH.mode === 'study' ? 'SELECT ' : 'SELECT pocket FROM wheel WHERE ',{
      mode:'open',
      exampleSql:WH.mode==='study'?'SELECT * FROM spins LIMIT 5;':'SELECT pocket FROM wheel WHERE ring=1;',
      runExample:sql=>{
        const result=practiceRead(T.script,sql);
        return WH.mode==='study'||!House.cover(result).err ? result : null;
      }
    });
    el.innerHTML = `<header class="q-head"><button class="q-x" data-a="houseleave">‹ Leave</button><div class="q-steps"><span class="on">The Crooked Wheel</span><i>·</i><span>${WH.net >= 0 ? '+' : ''}${WH.net}</span></div></header><div class="pk-body"><p class="pk-log">36 pockets. A bet is a query that returns pockets, and a fair wheel pays back 95 in 100. This wheel is not fair. ${esc(T.note)} The flaw changes each day.</p>${lastHTML}${WH.mode === 'study' ? resHTML(WH.res) : betHTML}</div><div class="dock pk-dock"><div class="pk-sizes"><button class="btn sm quiet${WH.mode === 'study' ? ' on' : ''}" data-a="whmode" data-m="study">Study the spins</button><button class="btn sm quiet${WH.mode === 'bet' ? ' on' : ''}" data-a="whmode" data-m="bet">Place a bet</button></div>${kb.html}</div>`; kb.after();
  }
  function bjOpen(r, practice = false) {
    const room = Poker.ROOM[r - 1];
    if (!room || WH || BJ || staleDevice()) return;
    if(practice){
      houseOpen();
      BJ={practice:true,r,form:House.bjForm(House.BJGUARD[r-1]),counting:true,draft:'',note:''};
      return bjDraw();
    }
    const bb = room.bb;
    const saved=S.blackjack;
    if(saved?.g&&!saved.g.over&&saved.r!==r)return toast('Resume your hand at '+tName(saved.r)+'.');
    if(S.gold<bb&&!(saved?.r===r&&saved.g&&!saved.g.over))return toast('You need '+bb+' gold to play here.');
    houseOpen();
    BJ={r,bb,owner:S,world:A.world,net:0,sh:saved?.r===r?saved.sh:House.newShoe(),
      g:saved?.r===r?saved.g:null,turn:saved?.r===r?saved.turn:0,note:''};
    bjDraw();
  }
  function commitBlackjack(change) {
    let round, receipt;
    const result=farmCommit(()=>{
      round={r:BJ.r,g:structuredClone(BJ.g),sh:structuredClone(BJ.sh),turn:BJ.turn+1};
      receipt=change(round);
      if(receipt!==true)return receipt;
      if(round.g.over){
        const next=S.gold+round.g.bet+round.g.net;
        if(!Number.isSafeInteger(next)||next<0)return 'The final balance is out of range.';
        S.gold=next;
      }
      S.blackjack=round;
      return true;
    });
    if(result!==true){toast(result);return false;}
    Object.assign(BJ,round);
    if(round.g.over)BJ.net+=round.g.net;
    bjDraw();
    return true;
  }
  function bjInTurn(turn) {
    return !!BJ&&!BJ.practice&&BJ.owner===S&&BJ.world===A.world&&Number(turn)===BJ.turn;
  }
  function bjBet(d) {
    const mult=Number(d.m);
    if(!bjInTurn(d.turn)||BJ.g&&!BJ.g.over||![1,2,5,10].includes(mult))return;
    const bet = BJ.bb * mult;
    commitBlackjack(round=>{
      if(S.gold<bet)return 'Choose an affordable bet.';
      S.gold-=bet;
      round.g=House.bjDeal(round.sh,bet);
      return true;
    });
  }
  function bjMove(d) {
    const g=BJ?.g, a=d.m;
    if(!g||g.over||!bjInTurn(d.turn)||!['hit','stand','double'].includes(a))return;
    if(a==='double'&&g.me.length!==2)return;
    commitBlackjack(round=>{
      if(a==='double'){
        if(S.gold<round.g.bet)return 'You need more gold to double.';
        S.gold-=round.g.bet;
      }
      House.bjAct(round.sh,round.g,a);
      return true;
    });
  }
  function bjCount() {
    if (!BJ?.practice) return;
    BJ.counting = true; BJ.error = '';
    bjDraw();
  }
  function bjBack() {
    if(BJ?.practice)houseClose();
  }
  function bjRun(again=false) {
    if(!BJ?.practice||staleDevice())return;
    const sql = again ? BJ.q : $('#sql')?.value.trim();
    if (!sql) return;
    BJ.draft = sql;
    const result = House.bjGrade(BJ.form, sql, Engine);
    BJ.error = result.ok ? '' : result.err || result.msg || 'Write SQL that returns one count.';
    BJ.answer=result.ok?result.got:null;
    if(result.ok)BJ.q=sql;
    bjDraw();
  }
  function bjDraw() {
    const el = $('#enc'), g = BJ.g, T = BJ.form, live = g && !g.over, tot = cs => { const t = House.total(cs); return (t.soft && t.t < 21 ? 'soft ' : '') + t.t; }; el.className = 'q pk'; felt(3);
    const RES = { win: 'You win', lose: 'The dealer wins', push: 'A push', bust: 'You bust', blackjack: 'Blackjack. It pays three to two', 'dealer blackjack': 'The dealer has blackjack', 'dealer busts': 'The dealer busts' };
    const hand = g ? `<div class="pk-seat"><div class="pk-who"><b>Dealer</b><small>${live ? 'showing ' + House.pts(g.dl[0]) : tot(g.dl)}</small></div><div class="pk-cards">${g.dl.map((c, i) => cardHTML(live && i === 1 ? null : c)).join('')}</div></div><div class="pk-seat on"><div class="pk-who"><b>You</b><small>${tot(g.me)} · bet ${g.bet}</small></div><div class="pk-cards">${g.me.map(c => cardHTML(c)).join('')}</div></div>${g.over ? `<p class="pk-res">${RES[g.res]}. <b class="${g.net >= 0 ? 'up' : 'dn'}">${g.net >= 0 ? '+' : ''}${g.net} gold</b></p>` : ''}` : '';
    const form = BJ.practice ? `<div class="fi-ask">${BJ.error ? `<p role="alert">${esc(BJ.error)}</p>` : ''}
      <p>Count the sample cards. Add 1 for points 2–6, subtract 1 for points 10 or 11, and use 0 for points 7–9. ${esc(T.detail)}</p>
      ${BJ.answer?`<p class="pk-q me">Correct query</p>${resHTML(BJ.answer)}`:''}</div>` : '';
    const body = BJ.practice ? `<div class="pk-body">${form}</div>` : `<div class="pk-body"><p class="pk-log">Two decks · Dealer stands on 17 · Blackjack pays 3:2</p>${hand}</div>`;
    let dock, kb = null;
    if (BJ.counting) {
      kb = houseKb(T, BJ.draft, 'Run', 'SELECT ', {mode:'binary', gradeSql:(task,sql) => House.bjGrade(task,sql,Engine)});
      dock = kb.html;
    }
    else if(live) dock=`<div class="row pk-acts">${['hit','stand',...(g.me.length===2?['double']:[])].map(a=>
      `<button class="btn" data-a="bjmove" data-m="${a}" data-turn="${BJ.turn}"${a==='double'&&S.gold<g.bet?' disabled':''}>${a[0].toUpperCase()+a.slice(1)}</button>`).join('')}</div>`;
    else dock = `<div class="pk-sizes">${[1, 2, 5, 10].map(m => `<button class="btn sm quiet" data-a="bjbet" data-m="${m}" data-turn="${BJ.turn}"${S.gold < BJ.bb * m ? ' disabled' : ''}>Bet ${BJ.bb * m}</button>`).join('')}</div>`;
    el.innerHTML = `<header class="q-head"><button class="q-x" data-a="houseleave">‹ Leave</button><div class="q-steps"><span class="on">${BJ.practice?'Card counting practice':'Blackjack'}</span></div></header>${body}<div class="dock pk-dock">${dock}</div>`;
    if (kb) {
      KB.list = 'tables';
      KB.schema.tables.add(T.tables[0]);
      KB.schema.previews.add(T.tables[0]);
      kb.after();
    }
  }

  let shopGearReview = null;
  let merchantReview = null;
  let shopCatalog=null, shopQuote=null, fishingCounter=null, fishingCounterInvitation=null;
  const merchantOffers=ProfessionMerchantView.createOfferSession();
  function invalidateProfessionCommerce() {
    shopCatalog=null;
    shopQuote=null;
    fishingCounter=null;
    fishingCounterInvitation=null;
    merchantOffers.invalidate();
  }
  function merchantContext() {
    return {actor:S,world:A?.world,vendor:CE,inReach:!!CE&&tab==='world'&&!F&&!Q&&!DU&&
      !S.deathPending&&!staleDevice()&&farmReach(CE)};
  }
  function peddlerGoods(vendor) {
    const cost=8*vendor.r, meal=3*vendor.r;
    return [
      {ic:'draught',name:'Healing Draught',meta:'Restores 30 health',price:cost,a:'buytonic'},
      {ic:'ration',name:'Trail ration',meta:'Restores 15 health',price:meal,a:'buymeat'}
    ];
  }
  function peddlerMenu(vendor) {
    CE=vendor;
    merchantReview=null;
    const goods=peddlerGoods(vendor);
    const items=goods.map(g=>({name:g.name,iconHTML:ico(g.ic),price:merchantPrice(g.price),
      command:{action:'merchantinspect',data:{id:g.a}}}));
    sheet(`${merchantTabs('buy',true)}
      ${InventoryPresentation.merchantRows(items,{label:'Goods for sale'})}<button class="btn quiet" data-a="chat">Chat</button>`,
      {layout:'merchant',title:vendor.name});
  }
  const merchantPrice=value=>({html:coin(value)+'<span class="vh"> gold</span>',label:value+' gold'});
  function merchantTabs(selected, canSell) {
    if(!canSell)return '';
    return `<div class="merchant-tabs compact-tabs" role="group" aria-label="Trade">
      <button type="button" data-a="talk" aria-pressed="${selected==='buy'}">Buy</button>
      <button type="button" data-a="sellcommon" aria-pressed="${selected==='sell'}">Sell</button>
      <span>${coin(S.gold)}<span class="vh"> gold in your purse</span></span></div>`;
  }
  function peddlerInspect(id) {
    const vendor=saleVendor(), item=vendor?.kind==='peddler' && peddlerGoods(vendor).find(g=>g.a===id);
    if(!item)return;
    merchantReview={vendor,actor:S,world:A.world,id,price:item.price,scroll:$('.sheet-card').scrollTop};
    sheet(`<p class="merchant-detail">${ico(item.ic)}${esc(item.meta)}</p>
      <div class="row"><button class="btn solid" data-a="merchantpurchase"${S.gold<item.price?' disabled':''}>Buy for ${coin(item.price)}<span class="vh"> gold</span></button></div>
      ${S.gold<item.price?'<p>You need more gold.</p>':''}`,
      {layout:'merchant',title:item.name,back:MenuFrame.back('Back to shop','data-a="merchantback"')});
  }
  function peddlerBack() {
    const review=merchantReview;
    if(!review || saleVendor()!==review.vendor || S!==review.actor || A.world!==review.world)return;
    peddlerMenu(review.vendor);
    $('.sheet-card').scrollTop=review.scroll;
    $('#sheet [data-id="'+review.id+'"]')?.focus({preventScroll:true});
  }
  function peddlerPurchase() {
    const review=merchantReview;
    merchantReview=null;
    if(!review || staleDevice() || saleVendor()!==review.vendor || S!==review.actor || A.world!==review.world)return;
    const item=peddlerGoods(review.vendor).find(g=>g.a===review.id);
    if(item?.price!==review.price||S.gold<item.price)return;
    ACT[item.a]({c:item.price});
  }
  function goodHTML(g) {
    const stock = g.d?.stock;
    const data = Object.entries(g.d || {}).map(([key, value]) => ` data-${key}="${esc(value)}"`).join('');
    const action = g.pill ? `<span class="pill ok">${g.pill}</span>` :
      `<button class="btn sm" data-a="${g.a}"${data}${g.off ? ' disabled' : ''}>${g.price}</button>`;
    const inspect = stock ? `<button class="btn sm quiet" data-a="inspectgear" data-id="${esc(stock)}" data-shop="${g.a}" aria-label="Inspect ${esc(g.name)}">Inspect</button>` : '';
    const metadata = g.meta ? `<small>${g.meta}</small>` : '';
    const details = g.item ? GearScreen.summary(g.item) : g.massRef ? weightMeta(g.massRef, g.massCount ?? 1) : '';
    return `<li class="good${stock ? ' shop-gear' : ''}"${g.a==='buyhorse'?' data-stable-horse':''}>${g.art || (g.item ? itemIcon(g.item) : ico(g.ic))}<div><b class="${g.cls || ''}">${esc(g.name)}</b>${metadata}${details}</div>${stock ? `<div class="shop-gear-actions">${inspect}${action}</div>` : action}</li>`;
  }
  function stableHorseArt(breed) {
    const [width,height]=MountArt.size, row=MountView.pose({direction:6}).row;
    const source=Object.hasOwn(Mounts.breeds,breed)?'mount/herd/'+breed+'.webp':MountArt.image;
    return `<svg class="stable-horse-preview" aria-hidden="true" viewBox="0 ${row*height} ${width} ${height}"><image href="art/${esc(source)}"/></svg>`;
  }
  function inspectShopGear(shop, id) {
    const vendor = CE;
    const stock = shop === 'buy' && vendor?.kind === 'stallkeep' ? S.stall?.stock :
      shop === 'buygear' && vendor ? S.cs[stockId(vendor)]?.items : null;
    const item = stock?.find(piece => piece.id === id);
    if (!item) return;
    shopGearReview = { vendor, shop, id, owner: S, world: A.world, scroll: $('.sheet-card').scrollTop };
    sheet(`<h2>Inspect gear</h2><div class="row end menu-actions"><button class="btn quiet" data-a="backgearshop">Back to shop</button></div>${lootHTML(item)}${GearScreen.details(item, {owned:false})}`);
    $('[data-a="backgearshop"]').focus({preventScroll:true});
  }
  function backToGearShop() {
    const review = shopGearReview;
    shopGearReview = null;
    if (!review || review.vendor !== CE || review.owner !== S || review.world !== A.world) return;
    if (review.shop === 'buy') SH.stallkeep(review.vendor);
    else countryStock(review.vendor);
    $('.sheet-card').scrollTop = review.scroll;
    const inspect = [...document.querySelectorAll('#sheet [data-a="inspectgear"]')].find(button => button.dataset.id === review.id);
    (inspect || $('#sheet .sheet-x')).focus({preventScroll:true});
  }
  const pageGoods = r => PAGES.filter(p => p.c === r && !p.rare && ['craft','shadow'].includes(p.book)).map(p => {
    const book = BOOKS[p.book], base = { ic: 'scroll_' + p.book, name: p.name };
    return owned(p.id) ? { ...base, meta: book.name, pill: 'in your book' } :
      { ...base, meta: book.name + ' · ' + book.what, price: p.price + ' gold', a: 'buypage', massRef:{store:'scr',key:p.id}, d: { id: p.id }, off: S.gold < p.price };
  });
  function shopSheet(e, line, goods, extra, {spoken=true,compactWeight=false,title,showEmpty=false}={}) { const firstSale = gid()==='sell' && e.kind==='stallkeep' && e.r===1;
    if (firstSale) unCoach('trade');
    else if(e.kind!=='stablekeep'&&e.kind!=='stallkeep'&&!goods.some(g=>g.item))
      setTimeout(()=>coach(goods.some(g=>/page/i.test(g.a||''))?'shop':'trade'),0);
    invalidateProfessionCommerce();
    CE = e;
    const products=goods.flatMap((g,index)=>{
      const amount=g.offer ? g.offer().amount : Number(/^([0-9]+) gold$/.exec(g.price||'')?.[1]);
      return Number.isSafeInteger(amount)&&(g.offer||/^buy/.test(g.a||''))&&!['buyhorse','buyhousegood'].includes(g.a)?
        [{...g,amount,index}]:[];
    });
    if(products.length||showEmpty||e.kind==='stallkeep'){
      const commercial=new Set(products.map(p=>p.index));
      const services=goods.filter((_,i)=>!commercial.has(i));
      shopCatalog={e,line,products,services,extra,compactWeight,title,session:merchantOffers.open(merchantContext())};
      return drawMerchantProducts();
    }
    const opening = spoken
      ? `<div class="merchant-conversation">${conversationMarkup(e,{heading:'h2',body:conversationPassage(line)})}</div>`
      : `<div class="shop-head">${portraitHTML(e)}<div><p class="eyebrow">${esc(e.sub || '')}</p><h2>${esc(e.name)}</h2></div></div><p class="story">${esc(line)}</p>`;
    sheet(`${opening}<ul class="goods">${goods.map(goodHTML).join('')}</ul><div class="row end">${extra || ''}<button class="btn sm quiet" data-a="chat">Chat</button></div>`);
  }
  function validShop() {
    return !!shopCatalog&&merchantOffers.valid(merchantContext(),shopCatalog.session);
  }
  function currentProductOffer(product) {
    if(product.offer)return product.offer();
    if(product.item){
      const live=product.a==='buy'?S.stall?.stock[product.d.i]:S.cs?.[stockId(CE)]?.items[product.d.i];
      return {amount:live?price(live):product.amount,count:1,destination:'bag',
        available:live?.id===product.item.id&&S.inv.length<60,
        reason:S.inv.length>=60?'Your bag is full.':undefined};
    }
    return {amount:product.amount,count:1,available:!product.off};
  }
  function productTerms(offer) {
    return JSON.stringify([offer.amount,offer.count,offer.destination,offer.available,offer.reason]);
  }
  function drawMerchantProducts() {
    const {e,line,products,services,extra,compactWeight}=shopCatalog;
    shopQuote=null;
    const rows=products.map(g=>({name:g.name,iconHTML:g.iconHTML||(g.item?itemIcon(g.item):ico(g.ic)),
      detailsHTML:compactWeight&&(g.item||g.massRef)?menuWeight(g.item?gearMassRef(g.item):g.massRef,g.massCount):'',
      price:merchantPrice(currentProductOffer(g).amount),command:{action:'shopreview',data:{i:g.index}}}));
    const canSell=!!saleVendor(e);
    const purse=canSell?'':'<p class="cap2">Carried gold '+coin(S.gold)+'</p>';
    const help=line?'<details class="merchant-help"><summary aria-label="About this merchant">About</summary><p>'+esc(FirstDay.dialogue(line).join(' '))+'</p></details>':'';
    const withoutSell=canSell?(extra||'').replace(/<button[^>]+data-a="sellcommon"[^>]*>[^<]*<\/button>/,''):(extra||'');
    sheet(`${merchantTabs('buy',canSell)}${purse}
      ${ProfessionMerchantView.renderProductList(rows)}
      ${services.length?`<ul class="goods">${services.map(goodHTML).join('')}</ul>`:''}
      <div class="row">${withoutSell}<button class="btn quiet" data-a="chat">Chat</button>${help}</div>`,
      {layout:'merchant',title:shopCatalog.title||e.name,merchantSession:shopCatalog.session});
  }
  function inspectMerchantProduct(index) {
    if(!validShop())return;
    const product=shopCatalog.products.find(item=>item.index===index);
    if(!product)return;
    const live=currentProductOffer(product);
    const offer=merchantOffers.review(merchantContext(),product,productTerms(live));
    if(!offer)return;
    shopQuote={catalog:shopCatalog,index,id:offer.id,scroll:$('.sheet-card').scrollTop};
    const {item,ic,name,meta}=product;
    const {amount}=live;
    const weight=shopCatalog.compactWeight?{weight:piece=>menuWeight(gearMassRef(piece))}:undefined;
    const description=item?lootHTML(item,weight)+GearScreen.details(item,{owned:false}):
      `<p class="merchant-detail">${ico(ic)}${esc(meta||name)}</p>${product.massRef?(shopCatalog.compactWeight?menuWeight:weightMeta)(product.massRef,product.massCount??1):''}`;
    sheet(ProfessionMerchantView.renderProductDetail({
      description:product.descriptionHTML||description,comparison:live.comparison,amount,gold:S.gold,
      reason:live.reason,available:live.available,priceHTML:coin(amount),offerId:offer.id
    }),{layout:'merchant',title:name,back:MenuFrame.back('Back to shop','data-a="shopback"'),merchantSession:shopCatalog.session});
    $('#sheet [data-a=shopback]').focus({preventScroll:true});
  }
  function restoreMerchantProducts() {
    const review=shopQuote;
    if(!review||review.catalog!==shopCatalog||!validShop())return;
    drawMerchantProducts();
    $('.sheet-card').scrollTop=review.scroll;
    $(`#sheet [data-a=shopreview][data-i="${review.index}"]`)?.focus({preventScroll:true});
  }
  async function buyMerchantProduct({id} = {}) {
    const review=shopQuote;
    if(!review||id!==review.id)return;
    shopQuote=null;
    if(!review||review.catalog!==shopCatalog||!validShop()||$('#sheet').hidden||!$('#sheet [data-a=shopbuycommit]'))return;
    const product=shopCatalog.products.find(item=>item.index===review.index);
    if(!product)return;
    const live=currentProductOffer(product);
    if(!merchantOffers.consume(merchantContext(),id,product,productTerms(live))||
      ProfessionMerchantView.purchaseBlockers({price:live.amount,gold:S.gold,reason:live.reason,available:live.available}).length)
      return drawMerchantProducts();
    if(product.commit){
      const receipt=await product.commit(live);
      if(receipt?.equipId&&validShop()){
        shopQuote=review;
        const equippedAction=receipt.equipAction||'equip';
        return sheet('<p>'+esc(product.name)+' purchased.</p><button class="btn" data-a="'+esc(equippedAction)+
          '" data-id="'+esc(receipt.equipId)+'">Equip</button>',
          {layout:'merchant',title:product.name,back:MenuFrame.back('Back to shop','data-a="shopback"'),merchantSession:shopCatalog.session});
      }
    }else ACT[product.a]?.({...product.d});
    if(shopCatalog===review.catalog&&!$('#sheet').hidden&&$('#sheet [data-a=shopbuycommit]')){
      shopQuote=review;
      restoreMerchantProducts();
    }
  }
  /* ---------- the bank: one account shared by every town's banker. Gold and up to 60 things kept there are safe when you die. ---------- */
  const BANK_SLOTS=60;
  let bankSession=null;
  function bankSheet(e,mode) {
    if(e)CE=e;
    if(e||bankSession?.owner!==S||bankSession.world!==A.world||bankSession.entity!==CE)
      bankSession={owner:S,world:A.world,entity:CE,mode:'bank'};
    if(['bank','bag','protect'].includes(mode))bankSession.mode=mode;
    const bank=S.bank ||= {gold:0,items:[]}, bag=bankSession.mode==='bag';
    const worn=new Set(Object.values(S.eq||{}));
    const rows=(bag?S.inv.filter(item=>!worn.has(item.id)):bank.items).map(item=>({
      name:item.name,rarity:item.rarity,iconHTML:itemIcon(item),detailsHTML:menuWeight(gearMassRef(item)),
      command:{action:bag?'bstore':'btake',data:{id:item.id}},actionLabel:bag?'Store':'Take'
    }));
    const sources=[['bank','Bank'],['bag','Bag'],['protect','Protection']].map(([id,label])=>
      '<button data-a="bankmode" data-id="'+id+'" aria-pressed="'+(bankSession.mode===id)+'">'+label+'</button>').join('');
    const balance=(id,label,n)=>'<button class="bank-balance" data-a="bankgold" data-id="'+id+'"'+(n?'':' disabled')+
      '>'+label+' · '+coin(n)+' gold</button>';
    const grid=InventoryPresentation.slotGrid(rows,{label:bag?'Bag items':'Bank items',emptyText:bag?'No spare gear.':'Bank box empty.'});
    const cash='<div class="row">'+balance('deposit','Purse',S.gold)+balance('withdraw','Bank',bank.gold)+'</div>';
    const quick=gid()==='bank'?'<button class="btn solid" data-a="bdep" data-n="all"'+(S.gold?'':' disabled')+'>Deposit all</button>':'';
    sheet(cash+quick+'<div class="compact-tabs" role="group" aria-label="Inventory source">'+sources+'</div>'+
      (bankSession.mode==='protect'?guardHTML():'<p class="cap2">'+(bag?S.inv.length+' / 60 gear slots':bank.items.length+' / '+BANK_SLOTS+' bank slots')+'</p><div class="storage-grid">'+grid+'</div>'),
      {layout:'inventory',title:region(S.region).name+' bank'});
  }
  const currentBank=()=>bankSession?.owner===S&&bankSession.world===A.world&&bankSession.entity===CE&&
    !$('#sheet').hidden&&(CE?.kind==='banker'&&farmReach(CE)||PracticeBoot.active);
  function bankMoney(direction) {
    if(!currentBank()||!['deposit','withdraw'].includes(direction))return;
    const deposit=direction==='deposit',available=deposit?S.gold:S.bank.gold;
    if(available<1)return;
    const action=deposit?'bdep':'bwd', verb=deposit?'Deposit':'Withdraw';
    const quantity=InventoryPresentation.quantityChooser({id:'bank-quantity',label:'Gold',max:available,actionLabel:verb,
      command:{action,data:{n:'amount'}}});
    sheet(quantity+'<div class="row"><button class="btn quiet" data-a="'+action+'" data-n="all">'+verb+' all</button></div>',
      {layout:'inventory',title:verb+' gold',back:MenuFrame.back('Back to bank',`data-a="bankmode" data-id="${bankSession.mode}"`)});
  }
  function transferBankGold(direction,d) {
    if(!currentBank())return;
    const deposit=direction==='deposit',available=deposit?S.gold:S.bank.gold;
    const amount=d.n==='amount'?$('#bank-quantity')?.valueAsNumber:d.n==='all'?available:Number(d.n);
    if(!Number.isSafeInteger(amount)||amount<=0||amount>available)return toast('Choose a valid gold amount.');
    const result=farmCommit(()=>{
      const wallet=S.gold+(deposit?-amount:amount),balance=S.bank.gold+(deposit?amount:-amount);
      if(![wallet,balance].every(value=>Number.isSafeInteger(value)&&value>=0))return 'The gold amount is out of range.';
      S.gold=wallet;S.bank.gold=balance;
      return true;
    });
    if(result!==true)return toast(result);
    if(deposit&&gid()==='bank')gDone('bank');
    bankSheet();
  }
  function transferBankGear(id,store) {
    if(!currentBank())return;
    const from=store?S.inv:S.bank.items,to=store?S.bank.items:S.inv;
    const i=from.findIndex(item=>item.id===id);
    if(i<0||store&&Object.values(S.eq).includes(id))return;
    if(to.length>=BANK_SLOTS)return toast(store?'The bank box is full.':'Your bag is full.');
    const moved=farmCommit(()=>{to.push(from.splice(i,1)[0]);return true;});
    if(moved!==true)return toast(moved);
    bankSheet();
  }
  // bless deeds and insurance: what keeps worn gear on you when you fall
  const BLESS_C = 1500;
  function guardHTML() { const wn = Object.values(S.eq || {}).map(itemById).filter(Boolean), tot = wn.filter(it => it.ins && !it.bless && !it.unique).reduce((a, it) => a + insFee(it), 0);
    return `<section class="sec"><h2>Protect your gear</h2><p class="cap2">When you fall, anything you wear that is not blessed or insured stays on your body. Insurance is paid from this account each time you fall${tot ? `: ${tot} gold a fall right now` : ''}.</p>
      <ul class="goods"><li class="good">${ico('deed')}<div><b>Bless deed</b><small>You have ${S.blessd || 0}. Blesses one item for good.</small>${weightMeta({store:'blessd'})}</div><button class="btn sm" data-a="buybless"${funds() >= BLESS_C ? '' : ' disabled'}>${BLESS_C} gold</button></li>
      ${wn.map(it => `<li class="good">${ico(it.ic)}<div><b class="r-${it.rarity || 'common'}">${esc(it.name)}</b><small>${it.unique || it.bless ? 'Blessed' : it.ins ? `Insured · ${insFee(it)} a fall` : `Not protected · insure for ${insFee(it)} a fall`}</small></div>${it.unique || it.bless ? '' : `<div class="row">${S.blessd ? `<button class="btn sm quiet" data-a="bless" data-from="bank" data-id="${it.id}">Bless</button>` : ''}<button class="btn sm${it.ins ? ' quiet' : ''}" data-a="insure" data-from="bank" data-id="${it.id}">${it.ins ? 'Drop' : 'Insure'}</button></div>`}</li>`).join('')}</ul></section>`; }

  /* ---------- Ilva’s story ---------- */
  let STY = null;
  const haveT = r => !!S.tabs?.[r];
  function applyGifts() { HPEN = gift('hint') ? 8 : 15; BODY_MS = gift('body') ? 30 * 60 * 1000 : BODY_MS0; }
  function storyCards(cards, done, flow) { STY = { cards, i: 0, done, flow }; storyDraw(); }
  function storyDraw() {
    const c = STY.cards[STY.i], last = STY.i === STY.cards.length - 1, A = ART && ArtData;
    const bg = c.bg && A && (c.bg === 'Z01' ? A.z01 : (A.story_bg || []).indexOf(+c.bg.slice(1)) >= 0)
      ? ` style="background-image:url(art/${c.bg === 'Z01' ? 'bg/Z01' : 't/' + c.bg}.jpg)"` : '';
    const backdrop = `<div class="tt-art"${bg}></div>`;
    const buttonClass = c.who ? 'btn solid' : 'tt-btn';
    const replies = c.opts ? c.opts.map((o,i) => `<button class="${buttonClass}" data-a="${o.a||'storyreply'}" data-i="${i}">${esc(o.t)}</button>`).join('')
      : `<button class="${buttonClass}" data-a="sbeat">${last ? 'Close' : 'Continue'}</button>`;
    if (!c.who) {
      showTitle(`${backdrop}<div class="tt-box"><p class="tt-story">${esc(c.t)}</p>${replies}</div>`);
      $('#title button')?.focus({preventScroll:true});
      return;
    }
    const speaker={name:c.who,pt:c.pt && A?.story?.[c.pt]};
    const conversation=conversationMarkup(speaker,{portrait:speakerPortrait(speaker,'say-port art face tt-pt'),
      bodyId:'story-conversation-text',body:`<p class="say-text tt-story">${esc(c.t)}</p>`,
      footer:`<div class="conversation-replies">${replies}</div>`});
    showTitle(`${backdrop}<div class="story-conversation">${conversation}</div>`,'story-dialogue');
    $('#story-conversation-text')?.focus({preventScroll:true});
  }
  function storyNext() { if (!STY || STY.cards[STY.i].opts) return; if (STY.i < STY.cards.length - 1) { STY.i++; return storyDraw(); } const d = STY.done; STY = null; hideTitle(); if (d) d(); }
  function storyReply(i) {
    const option = STY?.cards[STY.i].opts?.[i];
    if (!option || option.a || STY.i >= STY.cards.length - 1) return;
    STY.cards.splice(++STY.i,0,...option.cards);
    storyDraw();
  }
  function takeTable(r) {
    if (PracticeBoot.active || staleDevice() || !IlvaStory.claim(S, r, isMain())) return;
    if (r !== 8) (S.jr ||= {})[r] = 1;
    save();
    if (r === 8) return ilvaArchiveScene();
    sheet(`<h2>A travel note</h2><p class="story">${esc(JOURNAL[r - 1])}</p><button class="btn solid" data-a="closesheet">Keep it</button>`);
  }
  function ilvaLetter() {
    if (PracticeBoot.active || staleDevice() || !isMain() || S.letter || S.region !== 1 || !(S.seen['intro.practice'] || haveT(1) || S.boss[1] || S.dj?.[1]?.ranked)) return;
    closeSheet(); closeSay();
    storyCards(IlvaText.letter, () => { S.letter = 1; save(); render(); });
  }
  function ilvaArchiveScene() {
    closeSheet(); closeSay();
    const [second, ...rest] = IlvaText.archiveShared;
    const greeting = {...IlvaText.archiveGreeting[Number(!!S.letter)], opts:IlvaText.archiveChoices};
    const followUp = S.boss[1] ? {...second, opts:[...second.opts,IlvaText.archiveSupplement]} : second;
    storyCards([IlvaText.archiveStart,greeting,followUp,...rest], () => { S.seen['ilva.s3']=1; save(); render(); });
  }
  function ilvaArchive() {
    if (PracticeBoot.active || staleDevice() || !isMain() || S.region !== 8 || Scene.inHall() !== 8 || !DJ(8).ranked || S.seen['ilva.s3']) return;
    if (haveT(8)) return ilvaArchiveScene();
    takeTable(8);
  }
  function ilvaVisit() {
    if (PracticeBoot.active || staleDevice() || !isMain() || S.region !== 1 || CE?.kind !== 'lookout' || IlvaStory.stage(S) !== 'ready' || STY) return;
    closeSheet(); closeSay();
    const cards=IlvaText.visit.map(card=>({...card}));
    cards[5].opts=IlvaText.visitChoices;
    cards[7].opts=[IlvaText.visitReply];
    const speaker=cards[11];
    const memories=IlvaStory.memories(S).slice(0,3).flatMap(r=>{
      const quest=TownQuests.forTown(r), work=TownQuests.state(S,quest);
      if (!['worked','completed'].includes(work.phase)) return [];
      const action=quest.title.replace(/^./,letter=>letter.toLowerCase());
      return [{...speaker,t:IlvaText.reflection.replace('{worker name}',FOLK[r-1][quest.worker][0])
        .replace('{town}',tName(r)).replace('{act}',action)}];
    });
    cards.splice(12,0,...memories);
    cards.at(-1).opts=IlvaText.optionLabels.map((t,i)=>({t,a:i===0?'ilvaoptiona':'ilvaoptionb'}));
    storyCards(cards, undefined, 'ilva');
  }
  function ilvaChoose(choice) {
    const action = choice === 'home' ? 'ilvaoptiona' : 'ilvaoptionb';
    if (staleDevice() || STY?.flow !== 'ilva' || !STY.cards[STY.i].opts?.some(o=>o.a===action) || !IlvaStory.choose(S, choice, isMain())) return;
    save();
    storyCards(IlvaText[choice], () => render());
  }
  function ilvaTowerOption() {
    if (PracticeBoot.active || !isMain()) return '';
    const stage = IlvaStory.stage(S);
    if (stage === "ready") return '<button class="btn solid" data-a="ilvavisit">Meet Ilva</button>';
    if (stage === 'complete') return '';
    const progress = stage === 'work' ? ` · ${IlvaStory.memories(S).length} of ${IlvaStory.requiredMemories}` : '';
    return `<p class="cap2">${esc(IlvaText.hints[stage])}${progress}</p>`;
  }
  /* ---------- houses: deeds from any banker, placed in the wilds, painted, with a chest, a bed and a shelf ---------- */
  let PL = null, deedQuote = null, deedPlacementOffer = null, deedQuoteSerial = 0;
  const lc = t => /^[A-Z]-/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
  const hName = (sh, mt) => HMAT[mt][0].toLowerCase() + ' ' + lc(HOUSES[sh][0]);
  const funds = () => S.gold + ((S.bank && S.bank.gold) || 0), pay = n => { const a = Math.min(S.gold, n); S.gold -= a; S.bank.gold -= n - a; };
  const blueprintName=p=>p.tier==='castle'?p.town+' Castle':p.town+' '+p.name.toLowerCase();
  const estateStyle=h=>Estates.plan(h.blueprint);
  const estateMoney=n=>n.toLocaleString('en-US')+' gold';
  const nextEstateTier=h=>Estates.stock(estateStyle(h)?.style).find(p=>p.price>estateStyle(h)?.price);
  const architectReach = () => liveService('architect')
    && Scene.farmReach(CE) && (Scene.inInterior() || !CE.venueFloor);
  const deedIndex = uid => S.deeds?.findIndex(deed => deed?.uid === uid) ?? -1;
  function architectSheet(){
    deedQuote=null;
    if(!architectReach())return;
    const stock=Estates.stock(CE.r);
    sheet(`<h2>${esc(CE.name)}, architect</h2><p>${estateMoney(funds())} available</p><ul class="goods estate-stock">${stock.map(p=>
      `<li class="good"><canvas width="176" height="132" aria-hidden="true" data-blueprint="${p.id}"></canvas><div><b>${esc(blueprintName(p))}</b><small>${p.w} × ${p.h} · ${p.floors} ${p.floors===1?'floor':'floors'}</small>${weightMeta({store:'blueprints',key:p.id})}</div><button class="btn sm" data-a="quoteestate" data-id="${p.id}"${funds()<p.price?' disabled':''}>${estateMoney(p.price)}</button></li>`).join('')}</ul>`);
    paintBlueprintPreviews();
  }
  function paintBlueprintPreviews(){
    for(const canvas of $('#sheet').querySelectorAll('canvas[data-blueprint]')) Scene.householdThumb(canvas,canvas.dataset.blueprint);
  }
  function estateQuoteBlueprint(id){
    const p=Estates.plan(id);
    if(!p||!architectReach()||CE.r!==p.style||funds()<p.price)return;
    const token=String(++deedQuoteSerial), purse=Math.min(S.gold,p.price);
    deedQuote={token,blueprint:p.id,purse,owner:S,vendor:CE,world:A.world};
    sheet(`<h2>Buy ${esc(blueprintName(p))} blueprint</h2><p>${estateMoney(purse)} from your purse and ${estateMoney(p.price-purse)} from your bank.</p>${weightDetail({store:'blueprints',key:p.id})}<div class="row end"><button class="btn quiet" data-a="architectstock">Back</button><button class="btn solid" data-a="confirmestate" data-token="${token}">Buy · ${estateMoney(p.price)}</button></div>`);
  }
  function estateConfirmBlueprint(token){
    const q=deedQuote,p=Estates.plan(q?.blueprint);
    if(!p||q.token!==token||q.owner!==S||q.world!==A.world||CE!==q.vendor||CE.r!==p.style||!architectReach()||!$('#sheet [data-a=confirmestate][data-token="'+token+'"]'))return;
    if(funds()<p.price||Math.min(S.gold,p.price)!==q.purse)return architectSheet();
    const result=farmCommit(()=>{
      pay(p.price);
      (S.deeds||=[]).push({blueprint:p.id,uid:crypto.randomUUID()});
      return true;
    });
    if(result!==true)return toast(result);
    architectSheet();
    toast('Blueprint added to your bag.');
  }
  function startEstatePreview(kind,options){
    PL={kind,owner:S,world:A.world,...options};
    closeSheet();tab='world';render();
    const {blueprint,home}=options;
    Scene.ghost({kind,blueprint,home,w:blueprint?.w||(kind==='stall'?2:1),h:blueprint?.h||(kind==='stall'?3:1),
      ...(kind==='upgrade'?{x:home.x,y:home.y}:{})});
    placeBar();
  }
  const estateQuoteText=q=>JSON.stringify([q.why,q.price,q.cells,q.entrance,q.assetShift,q.objects?.map(o=>o.id)]);
  const estatePayment=(kind,price)=>JSON.stringify(['house','upgrade','relocate'].includes(kind)
    ? [Math.min(S.gold,price),price-Math.min(S.gold,price)] : [price]);

  function estatePlaceBar(g){
    const q=g?.quote;
    const el=$('#placebar');
    const why={town:'Choose a site outside town.',ground:'Choose clear, dry ground.',path:'Keep the entrance and its approach clear.',edge:'The site crosses the map edge.',you:'Step off the building site.',inside:'Step outside to build.',occupied:'This space is already in use.',setback:'Leave one buildable square around the house.'}[q?.why];
    const personal=['house','upgrade','relocate'].includes(PL.kind), available=personal?funds():farmState().gold;
    const label={house:'Build here',upgrade:'Buy upgrade',relocate:'Move house',stall:'Place stall',plot:'Till here'}[PL.kind];
    const title=personal?blueprintName(PL.blueprint):{stall:'Place a stall',plot:'Till a square'}[PL.kind];
    if(g&&q)g.payment=estatePayment(PL.kind,q.price);
    const cost=q&&!q.why?`${q.objects.length?q.objects.length+' objects to clear · ':''}${PL.kind==='house'?'Site · ':''}${estateMoney(q.price)} · ${personal?'purse and bank':'farm wallet'}${available<q.price?' · short '+estateMoney(q.price-available):''}`:'';
    const packed=PL.kind==='upgrade'?HousingFurnishings.pieces(PL.home).length:0;
    const recoveryNote=packed?`<span>${packed} placed items will move to Household recovery.</span>`:'';
    el.innerHTML=`<b>${esc(title)}</b><span aria-live="polite">${esc(why||cost)}</span>${recoveryNote}<div class="row"><button class="btn sm quiet" data-a="placecancel">Cancel</button><button class="btn sm solid" data-a="placego"${q&&!q.why&&available>=q.price?'':' disabled'}>${label}</button></div>`;
  }
  function beginEstateGround(kind,id){
    const h=homeById(id);
    if(!h||CE?.hid!==id||!farmReach(CE))return;
    if(kind==='plot'&&!FarmField.hasTool(S,'hoe',fieldContext()))return toast('Equip your Hoe from the Bag.');
    startEstatePreview(kind,{home:h});
  }
  function confirmEstatePlacement(g){
    const {kind,owner,world,blueprint,home,deedUid}=PL;
    if(owner!==S||world!==A.world||kind!=='house'&&homeById(home?.id)!==home)return ACT.placecancel();
    const index=kind==='house' ? deedIndex(deedUid) : -1;
    if(kind==='house'&&(index<0||S.deeds[index].blueprint!==blueprint.id))return ACT.placecancel();
    const quote=Scene.estateFits(g);
    if(estateQuoteText(quote)!==estateQuoteText(g.quote)||g.payment!==estatePayment(kind,quote.price)){
      g.quote=quote;g.why=quote.why;placeBar();return;
    }
    if(quote.why)return;
    const personal=['house','upgrade','relocate'].includes(kind);
    const wallet=personal?funds():farmState().gold;
    if(wallet<quote.price)return placeBar();
    const {x,y}=g;
    const record=kind==='house'?{
      id:'h'+Date.now().toString(36)+'-'+rid().toString(36),blueprint:blueprint.id,layout:2,householdLayout:1,deedUid,
      shape:blueprint.shape,mat:0,x,y,w:blueprint.w,h:blueprint.h,r:Scene.estateRegion(x,y),furnishings:HousingFurnishings.newHouse(),
      wall:PAINT.wall[0][1],roof:PAINT.roof[0][1],pad:0,chest:[],name:blueprintName(blueprint),
    }:{...home};
    if(kind==='upgrade')Object.assign(record,{blueprint:blueprint.id,shape:blueprint.shape,layout:2,
      w:blueprint.w,h:blueprint.h,name:blueprintName(blueprint)});
    if(kind==='relocate'){
      const dx=x-home.x+quote.assetShift[0],dy=y-home.y+quote.assetShift[1];
      record.stalls=Object.fromEntries(Object.entries(home.stalls||{}).map(([id,s])=>[id,{...s,x:s.x+dx,y:s.y+dy}]));
      Object.assign(record,{layout:2,x,y,w:blueprint.w,h:blueprint.h,r:Scene.estateRegion(x,y)});
    }
    const cleared=kind==='relocate'?{}:{...record.cleared};
    for(const object of quote.objects)cleared[object.id]=object;
    record.cleared=cleared;
    const homeIndex=home?S.homes.indexOf(home):S.homes.length;
    const result=farmCommit(()=>{
      if(kind!=='plot')S.homes[homeIndex]=record;
      if(kind==='house'){pay(quote.price);S.deeds.splice(index,1);}
      else if(kind==='upgrade'){
        const pieces=HousingFurnishings.pieces(home);
        if(!HousingFurnishings.editable(home))return 'Open this save with the game version that furnished it.';
        if(pieces.length){
          houseWorld().householdRecovery=[...HousingFurnishings.recovery(houseWorld()),...pieces];
          record.furnishings=HousingFurnishings.withPieces(home,[]).furnishings;
        }
        pay(quote.price);
      }
      else if(kind==='relocate')Farm.shiftParcel(farmState(),record.id,...quote.assetShift);
      else if(kind==='stall'){
        const f=farmState();
        let id;
        do{id='stall-'+Farm.nextId(f);}while(Object.hasOwn(f.stable.stalls||{},id));
        record.stalls={...record.stalls,[id]:{id,x,y}};
        Farm.recordStall(f,id,record.id);
        f.gold-=quote.price;
      }else if(kind==='plot'){
        const ox=record.blueprint?record.x:record.x+record.w+2;
        const oy=record.blueprint?record.y:record.y+record.h+2;
        const fresh=Scene.estateFits(g);
        if(fresh.why||estateQuoteText(fresh)!==estateQuoteText(quote))return 'That plot has changed.';
        if(!FarmField.claimPlot(farmState(),S,{intent:'claim',hid:record.id,cell:Estates.cell(x-ox,y-oy),price:quote.price},fieldContext()))
          return 'Equip your Hoe and check the plot and farm wallet.';
        farmGain(S,'farming',0,.6);
      }
      return true;
    });
    if(result!==true)return toast(result);
    if(kind==='relocate')Scene.restoreHomes(S.homes);
    else if(kind!=='plot'){
      if(home)Scene.dropHome(home.id);
      Scene.addHome(record);
    }
    ACT.placecancel();Scene.farmRefresh();CMap.restore();
    toast({house:'Home built.',upgrade:'Home upgraded.',relocate:'Your estate moved to the new site.',stall:'The stall is ready for an animal.',plot:'You tilled a plot.'}[kind]);
  }
  function placeBar() { let el = $('#placebar'); if (!PL) { if (el) el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'placebar'; el.className = 'placebar'; document.body.appendChild(el); }
    if(PL.kind)return estatePlaceBar(Scene.ghostNow());
    const g = Scene.ghostNow(), why = g && g.why, msg = { town: 'Too close to a town.', ground: 'The ground there is not clear.', path: 'You could not reach the door.', edge: 'Too close to the edge of the map.', you: 'You are standing there.', inside: 'Houses go outdoors.' }[why] || 'Tap the map to move it. The small square is the door.';
    el.innerHTML = `<b>${esc(HMAT[PL.mat][0])} ${esc(lc(HOUSES[PL.shape][0]))}</b><span>${why ? esc(msg) : 'Clear ground. ' + esc(msg)}</span><div class="row"><button class="btn sm quiet" data-a="placecancel">Cancel</button><button class="btn sm solid" data-a="placego"${why ? ' disabled' : ''}>Build here</button></div>`; }
  function startPlace(token) {
    const offer=deedPlacementOffer;
    if(!offer||offer.token!==token||offer.owner!==S||offer.world!==A.world||deedIndex(offer.deedUid)<0)return;
    const deed=S.deeds[deedIndex(offer.deedUid)];
    const blueprint=Estates.plan(deed.blueprint);
    if(blueprint){deedPlacementOffer=null;return startEstatePreview('house',{deedUid:deed.uid,blueprint});}
    if(!HOUSES[deed.shape]||!HMAT[deed.mat])return;
    if (Scene.inDungeon()) return toast('Houses go outdoors.');
    PL = { deedUid:deed.uid, owner:S, world:A.world, shape:deed.shape, mat:deed.mat };
    closeSheet(); tab = 'world'; render();
    Scene.ghost({ w: HOUSES[deed.shape][1], h: HOUSES[deed.shape][2] }); placeBar();
  }
  function homeById(id) { return (S.homes || []).find(h => h.id === id); }
  const woodworkerAt = e => e && (['stallkeep','shopkeep'].includes(e.kind) || marketSpecialty(e)?.woodworker);
  function woodworker(e) {
    if (!woodworkerAt(e)) return;
    shopSheet({...e,name:'Woodworker'}, 'Furnishings for your house.', HousingFurnishings.stock(e.r).map(row => ({
      ic:row.icon, name:row.name, price:row.price+' gold', massRef:{store:'houseGoods',key:row.key}, a:'buyhousegood', d:{id:row.key}, off:S.gold<row.price
    })), '', {spoken:false});
    CE = e;
  }
  function buyHouseGood(id) {
    const seller = CE, row = woodworkerAt(seller) && HousingFurnishings.stock(seller.r).find(row => row.key === id);
    if (!row || !farmReach(seller)) return toast('Return to the woodworker.');
    const result = farmCommit(() => {
      if (S.gold < row.price) return 'You need more gold.';
      if (!HousingFurnishings.receive(S,{store:'houseGoods',key:id,quantity:1},100)) return 'Your furnishings bag is full.';
      S.gold -= row.price;
      return true;
    });
    if (result !== true) return toast(result);
    woodworker(seller);
    toast('Bought '+row.name);
  }
  function furnishingsInventory() {
    const result = [];
    const add = (source,count,name,icon,shape) => {
      if (Number.isSafeInteger(count) && count > 0) result.push({source,count,name,icon,shape});
    };
    const stack = (store,key,count,name,icon,shape) => add({store,key},count,name,icon,shape);
    for (const it of S.inv) if (!Object.values(S.eq).includes(it.id)) stack('inv',it.id,1,it.name,it.ic,it.slot||'trophy');
    for (const [key,count] of Object.entries(S.houseGoods||{})) {
      const row = HousingFurnishings.catalogItem(key);
      if (row) stack('houseGoods',key,count,row.name,row.icon,row.shape);
    }
    for (const [key,count] of Object.entries(S.furniture||{})) {
      const row = SkillCrafting.find(key);
      if (row) stack('furniture',key,count,row.name,row.ic,key);
    }
    for (const [key,[name,,icon]] of Object.entries(FOOD)) {
      if (key === 'meat') stack('meat',null,foodN(key),name,icon,'food');
      else stack('food',key,foodN(key),name,icon,'food');
    }
    for (const [key,count] of Object.entries(S.mats||{})) stack('mats',key,count,matName(key),'mat'+key,'material');
    for (const [key,count] of Object.entries(S.scr||{})) stack('scr',key,count,pageById(key)?.name||'Page','scroll','scroll');
    for (const [key,count] of Object.entries(S.dyes||{})) stack('dyes',key,count,(spec(key)?.n||key)+' dye','dye-'+key,'bottle');
    for (const [key,count] of Object.entries(S.farmGoods||{})) {
      if (!Farm.good(key)) continue;
      const [kind,crop] = key.split(':'), row = OutdoorEcology.item(key)||Farm.crops[crop];
      stack('farmGoods',key,count,row.name+(kind==='seed'?' seeds':''),kind==='seed'?'seed':row.ic||'apple','produce');
    }
    for (const deed of S.deeds||[]) {
      const blueprint = Estates.plan(deed.blueprint);
      stack('deeds',deed.uid,1,blueprint ? blueprintName(blueprint) : 'House deed','deed','scroll');
    }
    (S.pscr||[]).forEach((value,index)=>add({store:'pscr',index,signature:JSON.stringify(value)},1,pscrName(value),'scroll','scroll'));
    for (const [key,name,icon,shape] of [
      ['bandages','Bandage','bandage','scroll'],['tonics','Healing Draught','draught','bottle'],['hints','Hint Key','hintkey','key'],
      ['runes','Teleport rune','trune','material'],['blessd','Bless deed','deed','scroll'],['gscr','Scroll of Study','scroll','scroll'],
      ['prepared','Prepared scroll','scroll','scroll']
    ]) stack(key,null,S[key],name,icon,shape);
    return result;
  }
  let furnishingEdit=null, furnishingChoices=[];
  const houseWorld=()=>A.worlds[A.world];
  function updateHouseholdControls(world=tab==='world'){
    const room=world&&sceneUp&&Scene.householdContext();
    $('#furnish-entry').hidden=!room;
  }
  const furnishingQuantity=piece=>piece.payload?.quantity||1;
  function furnishingsScreen(){
    clearFurnishing();
    const room=Scene.householdContext();
    if(!room||!HousingFurnishings.editable(room.home))return;
    const entries=HousingFurnishings.pieces(room.home).filter(piece=>piece.transform?.floor===room.floor);
    furnishingChoices=furnishingsInventory();
    sheet(`<h2>Furnish ${esc(room.home.name)}</h2><button class="btn" data-a="household">Household</button><section class="sec"><h3>On this floor</h3>
      <ul class="goods">${entries.map(piece=>`<li class="good">${ico(piece.icon)}<div><b>${esc(piece.name)}</b><small>×${furnishingQuantity(piece)}</small></div>
        ${HousingFurnishings.editableBy(piece,S.uid)?`<button class="btn" data-a="furnishmove" data-id="${esc(piece.id)}">Move</button><button class="btn" data-a="furnishpack" data-id="${esc(piece.id)}">Pick up</button>`:'<small>Another character’s item</small>'}</li>`).join('')||'<li>Empty</li>'}</ul></section>
      <section class="sec"><h3>From your bag</h3><ul class="goods">${furnishingChoices.map((row,index)=>`<li class="good">${ico(row.icon)}<div><b>${esc(row.name||'Material')}</b><small>×${row.count}</small></div><button class="btn" data-a="furnishselect" data-i="${index}">Place</button></li>`).join('')}</ul></section>`);
  }
  function startFurnishing(row,existing=false){
    const room=Scene.householdContext();
    if(!room||!row||!HousingFurnishings.editable(room.home))return;
    const {home,floor,player}=room;
    const transform=existing?{...row.transform}:{floor,kind:'floor',x:player[0]+.5,y:player[1]-.5,turn:0};
    const piece=existing?{...row,transform}:{id:crypto.randomUUID(),owner:S.uid,name:row.name||'Material',icon:row.icon,shape:row.shape,transform};
    furnishingEdit={actor:S,world:houseWorld(),home:home.id,floor,row,existing,piece,quantity:1};
    if(!existing&&row.shape==='frame')setFurnishingTarget('wall');
    closeSheet();
    showFurnishing();
  }
  function currentFurnishing(){
    const room=Scene.householdContext(), edit=furnishingEdit;
    return room&&edit&&edit.actor===S&&edit.world===houseWorld()&&room.home.id===edit.home&&room.floor===edit.floor?room:null;
  }
  function clearFurnishing(){
    if(!furnishingEdit)return;
    furnishingEdit=null;
    Scene.householdPreview(null);
    $('#furnishbar')?.remove();
  }
  function setFurnishingTarget(kind,parent,surface){
    const room=currentFurnishing();
    if(!room)return;
    const tr=furnishingEdit.piece.transform;
    let [x,y]=room.player.map(n=>n+.5);
    if(kind==='surface'){x=0;y=0;}
    if(kind==='wall'){y=.5;tr.turn=0;}
    Object.assign(tr,{kind,x,y,parent,surface,face:'north'});
  }
  function furnishingAt(x,y){
    if(!currentFurnishing())return clearFurnishing();
    const tr=furnishingEdit.piece.transform;
    if(tr.kind==='surface')return;
    alterFurnishing(()=>{
      tr.x=tr.kind==='wall'?Math.floor(x)+.5:Math.round(x*2)/2;
      tr.y=tr.kind==='wall'?Math.floor(y)+.5:Math.round(y*2)/2;
    });
  }
  function showFurnishing(){
    const room=currentFurnishing();
    if(!room)return clearFurnishing();
    const edit=furnishingEdit, {piece}=edit, tr=piece.transform;
    const why=Scene.householdCheck(piece);
    Scene.householdPreview({...piece,home:edit.home,invalid:!!why});
    let bar=$('#furnishbar');
    if(!bar){
      bar=document.createElement('section');
      bar.id='furnishbar';bar.className='placebar furnishbar';
      bar.setAttribute('aria-label','Placement preview');
      document.body.append(bar);
    }
    const focused=document.activeElement?.closest('#furnishbar button, #furnish-target');
    const focusKey=focused?.dataset;
    const supports=HousingFurnishings.pieces(room.home).filter(p=>p.id!==piece.id&&p.transform?.floor===room.floor&&p.transform.kind==='floor');
    edit.targets=[{kind:'floor',name:'Floor'},{kind:'wall',name:'Wall'},...supports.flatMap(p=>
      Scene.householdSurfaces(p).map(surface=>({kind:'surface',parent:p.id,surface,name:p.name+' · '+surface})))];
    bar.innerHTML=`<div class="row wrap"><b>${esc(piece.name)}</b><span role="status">${esc(why||'Ready to place')}</span>
      ${edit.row.count>1?`<label>Quantity <input type="number" id="furnishquantity" min="1" max="${edit.row.count}" value="${edit.quantity}"></label>`:''}</div>
      <label class="furnish-target">Place on <select id="furnish-target">${edit.targets.map((target,index)=>
        `<option value="${index}"${target.kind===tr.kind&&(tr.kind!=='surface'||target.parent===tr.parent&&target.surface===tr.surface)?' selected':''}>${esc(target.name)}</option>`).join('')}</select></label>
      <div class="row wrap">${[['west','←'],['north','↑'],['south','↓'],['east','→']].map(([id,label])=>`<button class="btn" data-a="furnishnudge" data-id="${id}" aria-label="Move ${id}">${label}</button>`).join('')}
      <button class="btn" data-a="furnishrotate">Rotate</button></div><div class="row">
      <button class="btn quiet" data-a="furnishcancel">Cancel</button>
      <button class="btn solid" data-a="furnishcommit"${why?' disabled':''}>${edit.existing?'Move here':'Place here'}</button></div>`;
    if(focused?.id==='furnish-target')$('#furnish-target').focus({preventScroll:true});
    else if(focusKey)Array.from(bar.querySelectorAll('button')).find(b=>b.dataset.a===focusKey.a&&b.dataset.id===focusKey.id)?.focus({preventScroll:true});
  }
  function alterFurnishing(change){
    if(!currentFurnishing())return clearFurnishing();
    const count=$('#furnishquantity');
    if(count)furnishingEdit.quantity=+count.value;
    change(furnishingEdit.piece.transform);
    showFurnishing();
  }
  function commitFurnishing(){
    const room=currentFurnishing();
    if(!room)return clearFurnishing();
    const {home}=room, {piece,row,existing}=furnishingEdit;
    const why=Scene.householdCheck(piece);
    if(why)return toast(why);
    const list=HousingFurnishings.pieces(home), next=list.filter(p=>p.id!==piece.id);
    if(existing&&!HousingFurnishings.linked(list,piece.id).every(p=>HousingFurnishings.editableBy(p,S.uid)))return toast('Another character owns something on this piece.');
    const qty=+($('#furnishquantity')?.value??1);
    let updated;
    const result=farmCommit(()=>{
      const payload=existing?list.find(p=>p.id===piece.id)?.payload:HousingFurnishings.take(S,row.source,qty);
      if(!payload)return 'This item or quantity is no longer available.';
      const entry={...piece,payload};
      updated=HousingFurnishings.withPieces(home,[...next,entry]);
      S.homes[S.homes.indexOf(home)]=updated;
      return true;
    });
    if(result!==true)return toast(result);
    Scene.householdUpdate(updated);clearFurnishing();toast(existing?'Furnishing moved.':'Item placed.');
  }
  function packFurnishing(id,confirmed){
    const room=Scene.householdContext();
    if(!room)return;
    const list=HousingFurnishings.pieces(room.home), group=HousingFurnishings.linked(list,id);
    if(!group.some(p=>p.id===id&&p.transform?.floor===room.floor)||group.some(p=>!HousingFurnishings.editableBy(p,S.uid)))return toast('Another character owns something on this piece.');
    if(group.length>1&&!confirmed){
      return sheet(`<h2>Pack this piece and its contents?</h2><p>${group.length} placements will return to your bag.</p><button class="btn solid" data-a="furnishpack" data-id="${esc(id)}" data-confirm="yes">Pack all</button><button class="btn" data-a="furnish">Back</button>`);
    }
    const updated=HousingFurnishings.withPieces(room.home,list.filter(p=>!group.includes(p)));
    const result=farmCommit(()=>{
      if(group.some(p=>!HousingFurnishings.receive(S,p.payload,100)))return 'Make room in your bag before picking this up.';
      S.homes[S.homes.indexOf(room.home)]=updated;
      return true;
    });
    if(result!==true)return toast(result);
    Scene.householdUpdate(updated);furnishingsScreen();toast('Returned to your bag.');
  }
  function recoveryScreen(){
    const rows=HousingFurnishings.recovery(houseWorld()).filter(piece=>HousingFurnishings.editableBy(piece,S.uid));
    sheet(`<h2>Household recovery</h2><ul class="goods">${rows.map(piece=>`<li class="good">${ico(piece.icon)}<div><b>${esc(piece.name)}</b><small>×${furnishingQuantity(piece)}</small></div><button class="btn" data-a="recoverhousegood" data-id="${esc(piece.id)}">Take</button></li>`).join('')||'<li>Empty</li>'}</ul>`);
  }
  function claimHouseholdGood(id){
    const world=houseWorld(), rows=HousingFurnishings.recovery(world);
    const piece=rows.find(p=>p.id===id&&HousingFurnishings.editableBy(p,S.uid));
    if(!piece)return;
    const result=farmCommit(()=>{
      if(!HousingFurnishings.receive(S,piece.payload,100))return 'Make room in your bag before taking this.';
      world.householdRecovery=rows.filter(p=>p!==piece);
      return true;
    });
    if(result!==true)return toast(result);
    recoveryScreen();
    if(tab==='bag')render();
  }
  function abandonHouse(id,confirmed){
    const home=homeById(id);
    if(!home||CE?.hid!==id||CE.kind!=='myhome'||!farmReach(CE)||Scene.inInterior())return;
    const world=houseWorld(), farm=farmState();
    if(!HousingFurnishings.editable(home))return toast('Open this save with the game version that furnished it.');
    if(farm.parcels[id]||Object.values(home.stalls||{}).length||farm.chests[id])return toast('This estate still supports a farm. Remove its farm installations before abandoning it.');
    const displays=HousingFurnishings.pieces(home);
    if(!confirmed)return sheet(`<h2>Abandon ${esc(home.name)}?</h2><p>Placed items and the household chest go to Household recovery in the Bag. The building and its upgrades are dismantled.</p><button class="btn solid" data-a="abandonhouse" data-id="${esc(id)}" data-confirm="yes">Abandon house</button><button class="btn" data-a="closesheet">Cancel</button>`);
    const result=farmCommit(()=>{
      const packed=(home.chest||[]).map(item=>({id:crypto.randomUUID(),name:item.name,icon:item.ic,payload:{store:'inv',value:item}}));
      world.householdRecovery=[...HousingFurnishings.recovery(world),...displays,...packed];
      if(world.atlas?.homeId===id)world.atlas={...world.atlas,homeId:null};
      world.homes.splice(world.homes.indexOf(home),1);
      return true;
    });
    if(result!==true)return toast(result);
    Scene.dropHome(id);CMap.restore();closeSheet();render();toast('House abandoned. Your items are in Household recovery.');
  }
  const usesLegacyFittings=h=>!h.furnishings||h.furnishings.legacyFit;
  const hasPiece=(h,shape)=>HousingFurnishings.pieces(h).some(p=>p.shape===shape);
  const craftedPiece=(h,shape)=>HousingFurnishings.pieces(h).some(p=>p.payload?.store==='furniture'&&p.payload.key===shape);
  const canSleep=h=>usesLegacyFittings(h)||hasPiece(h,'bed');
  const canStudy=h=>!!h.shelf||craftedPiece(h,'shelf');
  function homeSheet(h) { if (!h) return; const H = HOUSES[h.shape], wn = PAINT.wall.find(p => p[1] === h.wall), rn = PAINT.roof.find(p => p[1] === h.roof), worn = new Set(Object.values(S.eq || {})), free = S.inv.filter(it => !worn.has(it.id));
    const row = (it, a, lab) => `<li class="good">${itemIcon(it)}<div><b class="r-${it.rarity || 'common'}">${esc(it.name)}</b>${GearScreen.summary(it)}</div><button class="btn sm" data-a="${a}" data-id="${it.id}" data-h="${h.id}">${lab}</button></li>`;
    const sw = (kind, list, cur) => `<div class="swatches">${list.map(p => `<button class="sw${p[1] === cur ? ' on' : ''}" style="background:${p[1]}" data-a="paint" data-h="${h.id}" data-k="${kind}" data-c="${p[1]}" aria-label="${esc(p[0])}"></button>`).join('')}</div>`;
    const troph = Object.keys(S.boss).map(r => BOSSES[r - 1].name)
      .concat(Object.keys(S.lairday || {}).map(id => LAIRS.find(L => L.id === id)?.name).filter(Boolean),Object.values(S.dungeonTrophies||{}));
    const outside=!Scene.inInterior();
    const serviceActions=[
      canSleep(h)?'<button class="btn sm" data-a="hbed" data-h="'+esc(h.id)+'"'+(S.hp<maxHp()?'':' disabled')+'>Sleep in the bed</button>':'',
      h.pad?'<span class="pill ok">Teleport pad installed</span>':'<button class="btn sm" data-a="hpad" data-h="'+esc(h.id)+'"'+
        (S.runes>0?'':' disabled')+'>Install teleport pad · 1 rune</button>',
      outside?'<button class="btn sm" data-a="estateenter" data-id="'+esc(h.id)+'">Enter house</button>':''
    ];
    const planActions=h.blueprint&&outside?[
      h.layout===2?'':'<button class="btn sm" data-a="estaterelocate" data-id="'+esc(h.id)+'">Preview free relocation</button>',
      nextEstateTier(h)?'<button class="btn sm" data-a="estateupgrade" data-id="'+esc(h.id)+'">Preview upgrade</button>':''
    ]:[];
    const farmActions=[
      '<button class="btn sm" data-a="farmhome" data-id="'+esc(h.id)+'">Household farm</button>',
      h.blueprint&&outside?'<button class="btn sm" data-a="estatestall" data-id="'+esc(h.id)+'">Place stall · 400 gold</button>':'',
      h.blueprint&&outside?'<button class="btn sm" data-a="estateplot" data-id="'+esc(h.id)+'"'+
        (FarmField.hasTool(S,'hoe',fieldContext())?'':' disabled')+'>Till ground · '+Farm.tillPrice+' gold</button>':''
    ];
    const group=(name,actions)=>'<section class="home-actions"><h3>'+name+'</h3><div class="row wrap">'+actions.join('')+'</div></section>';
    const storage='<section class="sec"><h2>Chest <small>'+h.chest.length+' / '+hCap(h)+'</small></h2>'+
      (h.chest.length?'<ul class="goods">'+h.chest.map(it=>row(it,'htake','Take')).join('')+'</ul>':'')+
      (free.length?'<details class="lesson"><summary>Put something in</summary><div class="lb"><ul class="goods">'+
        free.map(it=>row(it,'hput','Store')).join('')+'</ul></div></details>':'')+'</section>';
    const furnishings=usesLegacyFittings(h)?furnitureHTML(h):canStudy(h)?
      '<button class="btn sm" data-a="studyshelf" data-h="'+esc(h.id)+'">Study · +2.5% XP for 10 minutes</button>':'';
    const trophies=troph.length?'<details><summary>Trophy shelf · '+troph.length+'</summary><ul class="tale plain">'+
      troph.map(title=>'<li>'+esc(title)+'</li>').join('')+'</ul></details>':'';
    const paint='<details><summary>Paint · '+PAINT_C+' gold a coat</summary><p class="lab">Walls · '+esc(wn?.[0]||'')+'</p>'+
      sw('wall',PAINT.wall,h.wall)+'<p class="lab">Roof · '+esc(rn?.[0]||'')+'</p>'+sw('roof',PAINT.roof,h.roof)+'</details>';
    const abandon=outside?'<details class="home-abandon"><summary>Abandon property</summary><button class="btn quiet" data-a="abandonhouse" data-id="'+
      esc(h.id)+'">Abandon house</button></details>':'';
    sheet('<p class="cap2">'+esc(region(h.r).name)+' · '+esc(estateStyle(h)?.name||hName(h.shape,h.mat))+'</p>'+
      group('Services',[...serviceActions,...planActions])+group('Farm',farmActions)+storage+furnishings+CMap.houseHTML(h)+
      upHTML(h)+paint+trophies+abandon,{layout:'directory',title:h.name});
  }
  // upgrades bought from inside the house
  const PAINT_C = 40, hCap = h => (estateStyle(h)?.chest||HOUSES[h.shape][4]) + 10 * ((h.xch || 0)+Math.min(5,HousingFurnishings.pieces(h).reduce((n,p)=>n+(p.payload?.store==='furniture'&&p.payload.key==='chest'?furnishingQuantity(p):0),0))), xchC = h => 400 * ((h.xch || 0) + 1), BED_C = 900, GARDEN_C = 700;
  function upHTML(h) { const today = h.gday === dayKey();
    return `<section class="sec"><h2>Upgrades</h2><ul class="goods">
      ${(h.xch || 0) < 4 ? `<li class="good">${ico('chest')}<div><b>Another chest</b><small>Ten more slots that stay put when you die</small></div><button class="btn sm" data-a="hup" data-k="xch" data-h="${h.id}"${funds() >= xchC(h) ? '' : ' disabled'}>${xchC(h)} gold</button></li>` : ''}
      ${h.fbed || craftedPiece(h,'bed') || !canSleep(h) ? '' : `<li class="good">${ico('stew')}<div><b>Feather bed</b><small>Sleeping here leaves you well rested: +2.5% XP for an hour</small></div><button class="btn sm" data-a="hup" data-k="fbed" data-h="${h.id}"${funds() >= BED_C ? '' : ' disabled'}>${BED_C} gold</button></li>`}
      ${h.garden ? `<li class="good">${ico('apple')}<div><b>Garden</b><small>${today ? 'Picked today. Come back tomorrow.' : 'Ready to pick'}</small></div><button class="btn sm" data-a="hpick" data-h="${h.id}"${today ? ' disabled' : ''}>Pick</button></li>` : `<li class="good">${ico('apple')}<div><b>Garden</b><small>Food and a few ${esc(MATS[h.r])} every day</small></div><button class="btn sm" data-a="hup" data-k="garden" data-h="${h.id}"${funds() >= GARDEN_C ? '' : ' disabled'}>${GARDEN_C} gold</button></li>`}
      </ul></section>`; }
  function moveHouseholdWithHome(home,[x,y],[dx,dy]) {
    const shift=pos=>[pos[0]+dx,pos[1]+dy];
    for(const actor of new Set([S,...A.worlds[A.world].slots])){
      if(!actor)continue;
      const p=actor.pos;
      if(p && p[0]>=x && p[0]<x+home.w && p[1]>=y && p[1]<y+home.h)actor.pos=shift(p);
      const interior=actor.interior;
      if(interior?.id==='estate:'+home.id && Array.isArray(interior.back))actor.interior={...interior,back:shift(interior.back)};
    }
  }
  function homesUp() {
    Scene.cartographyAtlas(null);
    const moved=Scene.restoreHomes(S.homes || [],moveHouseholdWithHome);
    CMap.restore();
    return moved;
  }
  const SH = {
    boatseller:e=>openBoatShop(e.r),
    farmmarket:e=>farmScreen.open('market',e),
    farmplot:e=>{if(ensureFieldKit(e,'field'))farmScreen.contact('plot',e,e.cell);},
    estatestall:e=>farmScreen.open('stable',e),
    estateanimal:e=>farmScreen.open('stable',e),
    estateinterior(e){
      const h=homeById(e.homeId), floor=Scene.estateFloor();
      if(!h||floor==null)return;
      if(e.action==='manage')return homeSheet(h);
      if(e.action==='above')Scene.enterEstate(h,floor+1);
      else if(floor>0)Scene.enterEstate(h,floor-1);
      else Scene.leaveEstate(h);
    },
    farmbookseller:e=>farmScreen.open('books',e),
    farmnursery(e) {
      if(!ensureFieldKit(e,'field'))return;
      if(ReidLessons.state(S).active==='water'||ReidLessons.completed(S,'water'))return reidCareSheet(e);
      farmScreen.open('practice',e);
    },
    farmplant:e=>{if(ensureFieldKit(e,'field'))farmScreen.contact('wild',e);},
    fieldcat:reidCat,
    farmwild:e=>{if(ensureFieldKit(e,'taming'))farmScreen.contact('tame',e);},
    venuefolk(e){dlg(e,e.venueLine||'There is plenty of work to keep us busy here.',[bye]);},
    stablekeep(e){
      const breed=S.horse?.breed||'';
      const selector='<label for="stable-horse-breed">Choose a horse</label> <select id="stable-horse-breed"><option value="">Bay riding horse</option>'+Object.entries(Mounts.breeds).map(([id,name])=>`<option value="${esc(id)}">${esc(name)}</option>`).join('')+'</select>';
      shopSheet(e,'Your horse stays yours when you dismount.',[{art:stableHorseArt(breed),name:Mounts.breeds[breed]||'Bay riding horse',meta:S.horse?.owned?'Ready to ride outdoors.':'Walks at running speed. Gallop for faster travel.',price:Mounts.PRICE+' gold',a:'buyhorse',off:S.horse?.owned||S.gold<Mounts.PRICE}],S.horse?.owned?'<button class="btn sm" data-a="mounttoggle">'+(mounted()?'Dismount':'Mount horse')+'</button>':selector);},
    cartographer: e => CMap.shop(e), regionchart: e => CMap.chart(e), homeatlas: e => CMap.atlas(e), atlasdisplay: e => dlg(e, 'The Grand Atlas is a chart table made for a house. The capital cartographer sells it for 30,000 gold once you own all eight regional maps. Install it at home to travel between regions.', [bye]),
    roadsign(e) { const arms = Scene.cartographySign(e); Scene.showRoadDirections(arms); sheet(`<h2>${esc(e.name)}</h2><ul class="tale plain">${arms.map(a => `<li><b>${esc(a.direction)}</b> · ${esc(a.name)}</li>`).join('')}</ul>`); $('#sheet').classList.add('road-directions-sheet'); },
    ferry: ferryOffer,
    landmark(e) {
      if (e.place === 'marigold') dlg(e, 'The Marigold is moored at Tallyport’s quay.', [bye]);
    },
    specialist(e) { if (marketSpecialty(e)) countryStock(e); },
    architect:architectSheet,
    banker(e) { if (gid() === 'bank' && !S.gbk) { S.gbk = 1; return dlg(e, '"If you fall out there, you’ll have ten minutes to recover whatever you dropped. I can look after your gold and any gear you leave with me. Open the bank and choose Deposit all to put your gold away."', [{ t: 'Open the bank', a: 'bankopen' }, bye]); } bankSheet(e); },
    guide(e) { if(S.firstDay && gOn() && gid()!=='odalys')return firstDayTalk(e); const g = gOn() && GD[S.gd];
      if(offerLegacyStoredGift(e))return;
      dlg(e, (g && g.say) || '"Keep going. I’m right here."', [ g && g.id === 'fish' && { t: 'Skip the fishing', a: 'gnext' }, { t: 'Skip the rest of the guide', n: 'you can always ask the townsfolk', a: 'gskip' }, bye]); },
    lookout(e) { CE = e; if (gid() === 'tower') { gDone('tower'); return dlg({name:'The view from the harbor tower'}, ['The town spreads out below you, with the road running inland past the fields.','Tamsin says, “That road goes to Brackwater, and then on to the other towns. I’ve only been as far as Haverly.”'], [{ t: 'Open the Map', a: 'tab', d: { t: 'map' } }, bye]); } sheet(`<p class="eyebrow">Tallyport · the harbor</p><h2>Harbor tower</h2><p class="story">From the top you can see the coast and where the road turns north.</p>${ilvaTowerOption()}<div class="row end"><button class="btn quiet" data-a="closesheet">Climb down</button><button class="btn solid" data-a="tab" data-t="map">Open the Map</button></div>`); },
    myhome(e) { homeSheet(homeById(e.hid)); },
    npc(e) {
      const t = e.r;
      const key=t+'.'+e.i, first=!S.met[key];
      S.met[key]=1;
      const copy=TownDialogue.towns[t-1], candidate=isMain()&&trialMarkCount()>0;
      const quest=TownQuests.forTown(t), completed=e.i===quest.giver&&townState(t).phase==='completed';
      const line=e.i===0?(!first||t===1&&S.seen['intro.practice']?copy.circle.repeat:candidate&&copy.circle.marked.length?
        (t===8?[...copy.circle.opening,...copy.circle.marked]:copy.circle.marked):copy.circle.opening):
        completed?quest.done:t===8&&e.i===2&&(S.won||S.boss[8])?
          '“Good to see you again. Tallyport’s councillor sits on the left now. Her name’s on the door.”':copy.locals[e.i-1][first?0:1];
      if(first)save();
      dlg(e,line,[townQuestOption(e),...(e.i===0?circleReplies(e):[]),
        t===1&&e.i===1&&{t:'Ask about studying with Odalys',a:'circlenovice'},
        e.i>0&&isMain()&&S.letter&&{t:'Ask about Ilva Thorne',a:'ask',d:{k:'witness'}},
        {t:'This place',a:'ask',d:{k:'place'}},bye]);
    },
    shipcargo(e){boatCargo(e);},
    folk(e) { if(e.shipPerson)return boatTalk(e); if(e.dojoStudy)return dlg(e,e.venueLine,[{t:'Review lessons',a:'dojostudy'},bye]); if (gid() === 'folk') return dlg(e, '"Tamsin said you’d be coming ashore today. I’m glad you’re up and about. Ask around the docks if you need a hand. Half of us have been hauled out of the water at least once."', [bye]); if(e.venueLine)return dlg(e,e.venueLine,[bye]); const marks=trialMarkCount();
      const regional=TownDialogue.towns[e.r-1]?.townsfolk.filter(line=>(!line.marks||isMain()&&marks>=line.marks)&&(!line.seat||S.won)&&(!line.sponsored||isMain()&&SliceTrials.sponsored(S))).map(line=>line.text)||[];
      dlg(e,pick(regional.concat(TALK.bark,marks?TALK.marked:[])),[bye]); },
    corpse(e) { lootOpen(e); },
    camp() {if(activePursuit())return toast('Lose your pursuer before resting.'); if (now() - (S.campT || 0) < 120e3 || S.hp >= maxHp()) return toast(S.hp >= maxHp() ? 'The fire is warm. You are already rested.' : 'You have only just rested here.'); S.campT = now(); const n = heal(maxHp() * .5); save(); renderHud(); toast(`You rest by the fire: +${n} health`); },
    peddler: peddlerMenu,
    cache(e) {
      if (S.cache[e.cid] !== dayKey() && lockOffer(e,()=>SH.cache(e))) return;
      if (S.cache[e.cid] === dayKey()) return toast('Empty. Come back another day.'); const t = e.r, o = { gold: rint(10, 20) * t, mats: { [t]: rint(1, 3) }, items: rnd() < .3 ? [makeItem(rollRarity(luck()), t)] : [], scrolls: [] };
      if (rnd() < .35) { const left = PAGES.filter(p => ['craft','shadow'].includes(p.book) && p.c === t && !p.rare && !owned(p.id) && !S.scr[p.id]); if (left.length) o.scrolls.push(pick(left).id); }
      S.cache[e.cid] = dayKey(); Scene.FX.treasure(e.x, e.y); const g = grant(o); save(); renderHud(); Scene.refresh(); sheet(`<p class="eyebrow">${esc(region(t).name)} · in the wilds</p><h2>An old chest</h2>${spoilsHTML(g)}<div class="row end"><button class="btn solid" data-a="closesheet">Take it</button></div>`);
    },
    tavern(e) { const t = e.r, rm = RUMORS[t - 1], localWorkDone = rumorReady(t), cost = 4 * t, well = S.hp >= maxHp(); shopSheet(e, TALK.tav[t - 1], [{ ic: 'stew', name: 'A meal and a bed', meta: well ? 'You are well' : 'Back to full health', price: cost + ' gold', a: 'rest', d: { c: cost }, off: well || S.gold < cost },
      S.rum[rm.id] ? { ic: 'scroll', name: rm.title, meta: 'Tavern challenge', pill: 'complete' } : localWorkDone ? { ic: 'scroll', name: rm.title, meta: 'The keeper offers a named item and a rare page for completing this SQL exercise.', price: 'Try it', a: 'start', d: { k: 'rumor', id: rm.id } } : { ic: 'scroll', name: 'Tavern challenge', meta: 'Help with the town quest to earn an invitation.', price: 'Later', a: 'noop', off: 1 }]); },
    healer(e) { const t = e.r, cost = 3 * t, dc = 10 * t, well = S.hp >= maxHp(); shopSheet(e, TALK.heal[t % 3], [{ ic: 'salve', name: 'Bind my wounds', meta: well ? 'You are well' : 'Back to full health', price: cost + ' gold', a: 'rest', d: { c: cost }, off: well || S.gold < cost }, {ic:'bandage',name:'Five bandages',meta:'Each Bandage action uses one. Healing skill sets recovery.',price:(3*t)+' gold',a:'buybandages',massRef:{store:'bandages'},massCount:5,d:{c:3*t},off:S.gold<3*t}, { ic: 'draught', name: 'Healing Draught', meta: 'Restores 30 health, in or out of a fight', price: dc + ' gold', a: 'buytonic', massRef:{store:'tonics'}, d: { c: dc }, off: S.gold < dc }]); },
    board(e) { if (S.stats.ok < 4) return dlg(e, 'Nothing pinned for you yet.', [bye]); const R = rounds(); dlg(e, 'There are five drills each day, with extra practice for SQL concepts you haven’t used in a while. Finish all five to earn a chest.', R.tasks.map((x, i) => ({ t: makeTask(x).title, n: x.done ? 'Completed' : 'Circle '+CIRCLE[tplOf(x.tpl).r]+(tplSkills(x.tpl).some(rusty)?' · Rusty':''), a: 'start', d: { k: 'round', i }, off: x.done })).concat([bye])); },
    bench() {
      workbenchStarterKits(CE);
      const tier=here(), page=bestPage('craft'), gear=benchSection==='equipment';
      const tabs='<div class="compact-tabs" role="group" aria-label="Workbench section">'+
        [['equipment','Equipment'],['alchemy','Alchemy']].map(([id,label])=>'<button data-a="benchsection" data-id="'+id+
        '" aria-pressed="'+(id===benchSection)+'">'+label+'</button>').join('')+'</div>';
      const slots=gear?'<div class="compact-tabs" role="group" aria-label="Equipment slot">'+
        craftSlots.map(slot=>'<button data-a="slot" data-s="'+slot+'" aria-pressed="'+(benchSlot===slot)+'">'+esc(bagSlotName(slot))+'</button>').join('')+'</div>':'';
      const rows=RECIPES.filter(recipe=>!!recipe.gear===gear&&(!recipe.minR||tier>=recipe.minR)).map(recipe=>craftRecipeRow(recipe,tier,page)).join('')+
        (gear?'':craftRecipeRow(RECIPES.find(recipe=>recipe.id==='tonic'),tier,page,WorkshopKits.alternate));
      const stock='<p class="bench-stock">'+esc(MATS[tier])+' '+have(tier)+' · Brass Sigils '+have('sigil')+'</p>';
      const help='<details><summary>Crafting help</summary><p>A spoiled piece uses half the materials. The Pattern Book sets the SQL Circle, and your skill sets the odds.</p></details>';
      const toggle=workSqlToggle(rows.includes('data-sql-bonus')||RECIPES.some(recipe=>!!recipe.gear===gear&&(!recipe.minR||recipe.minR<=tier)&&craftMasteryEligible(recipe)&&workSqlRate(sharedForgeRecipe(recipe,tier)?1:page?.c,standardCraftQuote(recipe,tier,page).eligible&&standardCraftQuote(recipe,tier,page).correctChance<95)));
      const kitId=gear?'crafting':'alchemy', kit=WorkshopKits.kits[kitId];
      const tool=WorkshopKits.benchTool(workshopContext(kitId),kitId);
      const setup=(tool?'<p>'+esc(tool.name)+(tool.loan?' · Workbench loan':'')+'</p>':'')+
        '<button class="btn quiet" data-a="workshopkit" data-id="'+kitId+'">Open '+esc(kit.name)+'</button>';
      sheet(tabs+setup+slots+stock+toggle+'<ul class="inv bench-recipes">'+rows+'</ul>'+(gear?craftMaterialHTML():'')+
        '<button class="btn quiet" data-a="enchantmenu">Enchant equipment</button>'+help+professionHTML(),{layout:'activity',title:'Workbench'});
    },
    capitalpoker(e) {
      if(e.table && e.table<=4 && CapitalPoker.weekend(new Date())===null) return pkRules(8,e.table);
      capitalRoom();
    },
    casino(e) { CE=e;if(e.station==='poker'){const room=Poker.ROOM[e.r-1];return shopSheet(e,'There is an open seat at the poker table. The blinds are posted beside the dealer.',[{ic:'cards',name:PK_TITLE,meta:'Six seats. Blinds '+room.bb/2+' and '+room.bb+'.',price:'Join table',a:'pkrules',d:{r:e.r},off:S.gold<20*room.bb},...examGames(),...(e.r===8?[{ic:'cards',name:'Upstairs poker and the Capital Open',meta:'Weekday cash games · Weekend tournament',price:'Schedule',a:'capitalroom'}]:[])], '', {spoken:false});}if(e.station==='blackjack')return bjOpen(e.r);if(e.station==='wheel')return whOpen(e.r);const r = e.r, room = Poker.ROOM[r - 1]; shopSheet(e, pick(['"Chips at the cage, questions at the table. Welcome."', '"Mind the wagers. The cards stay face down till the hand is done."', '"Find a seat. The blinds are posted on each table."']), [{ ic: 'chips_gold', name: PK_TITLE, meta: `Hold’em, six seats. Blinds ${room.bb / 2} and ${room.bb}. Sit with ${20 * room.bb} gold or more`, price: 'Table', a: 'pkrules', d: { r }, off: S.gold < 20 * room.bb },
      { ic: 'wheel', name: 'Roulette', meta: `Single zero · Bets from ${room.bb} gold`, price: 'Wheel', a: 'whopen', d: { r } }, { ic: 'shoe', name: 'Blackjack', meta: `Two decks · Bets from ${room.bb} gold`, price: 'Deal', a: 'bjopen', d: { r } },...examGames()]); },
    home(e) {
      const date=dayKey(), R=SETTLE[e.role], errands=currentErrands(date), a=errands.find(job=>job.id===e.hid),
        opts=[], del=errands.find(job=>job.type==='deliver'&&job.to===e.hid);
      if (del) return errandPay(del, e, pick(ERR.got).replace('{who}', del.from));
      let line = R.say[(hsh(e.hid) + new Date().getDate()) % 2];
      if (a) { if (errandReady(a)) { line = pick(ERR.done); return errandPay(a, e, line); } line = pick(ERR.wait) + ' ' + a.what + '.'; }
      else { const E=homeErrandOffer(e,date); if(E)opts.push({t:'An errand',n:`${E.what.split(',')[0]} · ${E.gold} gold`,a:'eroffer'}); }
      if ((R.sells && R.sells.length) || R.gear || R.keys || R.tonic || R.mats || R.hides) opts.push({ t: 'Trade', n: 'see what they have', a: 'ctrade' });
      if (R.song) opts.push({ t: 'A song', n: `${3 * e.r} gold · restores 12 health`, a: 'song' });
      opts.push(bye); dlg(e, line, opts);
    },
    stock(e) { toast(STOCKSAY[e.st || e.tpl] || 'It ignores you.'); },
    poi(e) { coach('place');
      const P0 = PLACES[e.pk], r = e.r, kind = P0[3], daily = kind === 'heal', seen = daily ? S.poi[e.pid] === dayKey() : !!S.poi[e.pid]; let extra = '', G = null;if(kind==='heal'&&activePursuit())return toast('Lose your pursuer before resting.');
      const lost = Object.values(S.er.a).find(x => x.type === 'find' && x.at === e.pid && !x.found); if (lost) { lost.found = 1; extra += `<p class="spoils">You find ${esc(lost.x)}. ${esc(lost.from)} will want it back.</p>`; }
      if (kind === 'tale') extra += `<p class="story">${esc(TALES[hsh(e.pid) % TALES.length])}</p>`;
      else if (seen) extra += `<p class="cap2">${daily ? 'You have rested here today.' : 'There is nothing more here.'}</p>`;
      else { S.poi[e.pid] = daily ? dayKey() : 1;
        if (kind === 'gold') G = grant({ gold: rint(14, 30) * r }); else if (kind === 'loot') { const o = { gold: rint(12, 26) * r, items: [makeItem(rollRarity(luck(), e.pk === 'ruin' ? 2 : 1), r)], scrolls: [] }; if (rnd() < .3) { const left = PAGES.filter(p => ['craft','shadow'].includes(p.book) && p.c === r && !p.rare && !owned(p.id) && !S.scr[p.id]); if (left.length) o.scrolls.push(pick(left).id); } G = grant(o); }
        else if (kind === 'food') { const o = { food: {} }; o.food[pick(['cheese', 'loaf', 'apple', 'honey'])] = 2; G = grant(o); } else if (kind === 'key') { S.hints++; extra += '<p class="spoils">+1 Hint Key</p>'; }
        else if (kind === 'skill') { const id = bestWeapon(), gn = gain(id, rv(id), 2); extra += gn ? gainsHTML([gn]) : '<p class="cap2">The stones have nothing left to teach you.</p>'; }
        else if (kind === 'heal') { const n = heal(maxHp()); extra += `<p class="spoils">+${n} health</p>`; } else if (kind === 'view') { S.known[r] = 1; extra += `<p class="spoils">Your map now marks the homesteads, fishing spots, and places to explore in ${esc(region(r).name)}.</p>`; }
        if (G) { Scene.FX.treasure(e.x, e.y); extra += spoilsHTML(G); } }
      save(); renderHud(); Scene.refresh(); sheet(`<p class="eyebrow">${esc(region(r).name)} · out in the country</p><h2>${esc(P0[0])}</h2><p class="story">${esc(P0[2])}</p>${extra}<div class="row end"><button class="btn solid" data-a="closesheet">Move on</button></div>`);
    },
    fish(e) {
      const context=fishContext(e);
      if(!context)return toast('Equip a fishing rod and move into casting reach.');
      CE=e;
      const left=fishLeft(context.fid);
      const remaining=left?left+' of 4 casts left here today.':'Try another ground or return tomorrow.';
      const practice=CASTS.map((c,i)=>goodHTML({ic:'rod',name:c.n,meta:i===2?'Deep salvage at Fishing 70.':'Practice the fishing query.',
        price:'Practice cast',a:'cast',d:{i},off:!left})).join('');
      sheet('<h2>SQL practice and salvage</h2><p>'+remaining+'</p><ul class="goods">'+practice+'</ul>'+
        '<button class="btn quiet" data-a="fishlocker" data-id="rigs">Tackle</button>');
    },
    shopkeep(e) { SH.stallkeep(e); },
    stallkeep(e) { const st = stall(); shopSheet(e, TALK.stall[e.r % 3], [...st.stock.map((it, i) => ({ item: it, name: it.name, cls: 'rar-' + it.rarity, price: price(it) + ' gold', a: 'buy', d: { i, stock: it.id }, off: S.gold < price(it) })),...workshopSupplierStock(e)], `<span class="cap2 grow">${st.stock.length ? '' : 'Sold out. '}New stock in ${Math.max(0, 6 - st.n)} tasks.</span><button class="btn sm quiet" data-a="sellcommon">Sell goods</button><button class="btn sm" data-a="woodworker">Woodworker</button>`); },
    registrar(e) {
      const n = Object.keys(S.boss).length;
      const line = !isMain() ? `"${mainName()} is the one on the Trials roll. Seven regional Examiners award the first seven marks, and the council at Aldermoot awards the eighth at the Eighth Trial."` :
        n >= 8 ? '"You’ve earned all eight marks, and the council has restored Tallyport’s seat."' :
        `"You have ${n} of the eight marks. Seven Examiners hold their tests at stone rings outside their towns. Bring their marks and a ranked win from the Aldermoot dojo to sit the Eighth Trial."`;
      dlg(e, line, [bye]);
    },
    adventurer(e) {
      const a=e.adventurer;
      const line=e.quarry ? e.name+' is watching '+e.quarry.name+'.' :
        a.returning ? e.name+' is on their way back to town.' :
        e.mounted ? e.name+' reins in to look at you.' : e.name+' pauses to hear you out.';
      dlg(e,line,[bye]);
    },
    rival(e) {
      const t = e.r, v = rival(t), d = diffOf(t, true);
      if (v.away > 0) return dlg(e, '"Not now."', [bye], `<p class="cap2">Back after ${v.away} more task${v.away === 1 ? '' : 's'}.</p>`);
      const lines=TownDialogue.towns[t-1].rival, special=t===1?knowsCorin():t===5&&isMain()&&SliceTrials.sponsored(S);
      const reward='<p>Win '+coin(Math.round(v.gold/2))+' gold · '+odds(rv(bestWeapon()),d,'correct').p+'% if correct</p>';
      dlg(e,t===1&&(!isMain()||!SliceTrials.sponsored(S))?'“I’m Dregan Vosk, from Ironwake. Come on, then. Let’s see how long you last.”':(special?lines[1]:lines[0])||TALK.rival[t-1], [{ t: 'Duel', a: 'start', d: { k: 'rival', m: 'duel' } }, bye],reward);
    },
    boss(e) { if (!isMain()) return dlg(e,e.r===1?TownDialogue.sponsorship.varrick['not-sponsored'][1]:'“I can only examine a town’s candidate.”',[bye]); bossCard(e); },
    stairs(e) {
      const dungeon=Dungeons.get(e.r), progress=DP.progress(e.r);
      const entries=dungeon.floors.filter(f=>f.f>0&&progress.arrivals[f.f]&&!gOn()).map(f=>({
        t:'Return to '+f.name,n:'Floor '+(f.f+1),a:'start',d:{k:'dungeon',floor:f.f}
      }));
      const starter=e.r===1 && S.firstDay?.stage==='done' && S.met['intro.tamsin'] && !S.seen['intro.optionalCellar'];
      if(!entries.length && !starter)return DP.enter(e.r,false,undefined,e.entrance?.landing);
      const story=haveT(e.r)?'You have collected the travel note.':Dungeons.species[dungeon.keeper].name+' guards a travel note on floor '+(dungeon.storyFloor+1)+'.';
      const seals=Object.keys(progress.seals).length;
      dlg(e,DUNGEONS[e.r-1].blurb,[
        {t:e.portal?.action||'Descend',n:'Enter on floor 1',a:'start',d:{k:'dungeon'}}, starter&&{t:'Practice in the starter cellar',a:'start',d:{k:'dungeon',starter:1}}, ...entries, bye
      ],`<p class="cap2">${esc(story)} ${seals} of 3 seals for the deep vault.</p>`);
    },
    mon(e) { if (gid()==='odalys' && S.met['1.0'] && !S.seen['intro.practice']) return dlg({name:'Your next lesson'}, '"Try your first ability on Odalys’s training dummy before you face a creature. Tamsin will be waiting outside the dojo."', [bye]); if (!ready) return toast(engineErr || 'The Ledger is still opening'); START.monster(e); },
    node(e) { const t = e.r; S.mats[t] = have(t) + 1; Scene.kill(e); save(); toast(`+1 ${MATS[t]}`); },
    dojo() { if(ready)toast('Walk through the doorway to enter the dojo.'); },
    master(e) {
      const r = e.r, d = DJ(r), first = !d.met, prize = !A.djp['m' + r];
      d.met = 1; save();
      const line = (r===1&&hesperGreeting())||(first ? (r===6?['Aurel turns toward the sound of the door.',Dojo.SAY[r-1].hi]:Dojo.SAY[r - 1].hi) : d.master ? '"Come back for another round whenever you like."' :
        d.champ ? '"If you’re ready to spar, I can take you now."' : '"You can enter the tournament at the board. I’m here if you want a lesson first."');
      dlg(e, line, [sponsorshipSource(e)==='hesper'&&{t:'Represent Tallyport in the Trials',a:'sponsoroffer'}, SliceTrials.profile(r,'dojo')&&{t:'Ranked bout',n:d.ranked?'rank earned · spar again':'live, nonlethal combat',a:'rankedoffer'}, {t:'Learn and practice SQL',n:'free, untimed specialist lessons',a:'learninghub',d:{r}}, r===1&&S.seen['intro.practice']&&{t:'Replay the first sparring match',a:'sparreplay'}, { t: 'The tournament', n: 'bracket and fee', a: 'djboard' }, { t: 'Advancement goods and orders', n: 'Tomes, scrolls and commissions', a: 'advancementshop' }, d.champ && { t: d.master ? 'Spar again' : prize ? 'Spar for the prize' : 'Spar with the master', n: prize ? Dojo.PRIZES[r - 1].name : 'first to two rounds', a: 'djmaster' }, r===8 && isMain() && d.ranked && !S.seen['ilva.s3'] && {t:'Visit the old archive',a:'ilvaarchive'}, (d.master || d.ranked) && isMain() && { t: 'Ask about Ilva Thorne', a: 'djilva' }, bye]);
    },
    student(e) {specialistMenu(e.r,Learning.specialists(e.r)[e.i%3].id);},
    traveler(e) { dlg(e, Dojo.travellerLine(e.i,S.djb?.round) || 'See you in the bracket.', [bye]); },
    sorrel(e) { if (!isMain()) return dlg(e, '"I’m Sorrel Ashby. If you’ve put your name down for the tournament, I hope I’ll see you in the final."', [bye]); const line=Dojo.sorrelLine({met:!!S.djs,wonHere:!!DJ(e.r).sorrel,lostHere:!!DJ(e.r).sorrelLost,wonFinal:!!DJ(8).sorrel,wins:Object.values(S.dj||{}).filter(d=>d.sorrel).length}); S.djs=(S.djs||0)+1;save();dlg(e,line,[bye]); },
    foe(e) { dlg(e, '"Good bout."', [bye]); },
    odalys(e) {
      if(gid()==='page')return dlg(e,'“Win three short exchanges to learn four techniques. We’ll choose columns and sort names.”',[{t:'Begin technique training',a:'learnpractice',d:{r:1,guided:1}},bye]);
      if(gid()==='odalys'&&!S.seen['intro.practice']){
        if(S.met['1.0'])return dlg(e,'“The practice dummy is ready whenever you are.”',[{t:'Try the dummy',a:'intropractice'},bye]);
        S.met['intro.odalys']=1;save();
        return dlg(e,[...(S.seen['intro.cargo']?['Tamsin says, “Odalys, this is the person we found in the water three days ago. I told them you’d help.”']:[]),
          '“Welcome to Tallyport. Let’s start with the basics. Go ahead and attack the practice dummy.”'],
          [{t:'Try the dummy',a:'firstattack'},{t:'Watch Odalys',a:'odx',d:{n:1}},bye]);
      }
      const letter=isMain()&&!S.letter&&(S.seen['intro.practice']||haveT(1)||S.boss[1]||S.dj?.[1]?.ranked);
      const first=!S.met['1.0'];
      if(first||S.odp===1){
        S.met['1.0']=1;
        if(S.odp===1)S.odp=2;
        save();
      }
      const circle=TownDialogue.towns[0].circle;
      const line=letter?'“I have a letter for you in the tower. Ilva asked me to hold it until I met someone who knew what it was to come ashore here.”':
        first?circle.opening:circle.repeat;
      dlg(e,line,[letter&&{t:'Read Ilva’s letter',a:'letter'},S.firstDay?.dojoReturn&&{t:'How do ranked bouts work?',a:'firstdayranks'},S.firstDay?.dojoReturn&&{t:'Free technique training',a:'learnpractice',d:{r:1,guided:1}},...circleReplies(e),
        {t:'Review the first lesson',a:'start',d:{k:'intro'}},{t:'Learn and practice SQL',a:'learninghub',d:{r:1}},S.seen['intro.practice']&&{t:'Replay the match',a:'sparreplay'},
        {t:'This place',a:'ask',d:{k:'place'}},bye]);
    },
    dummy(e) { if (e.i === 9) { const o = Scene.find(x => x.kind === 'odalys'); return gid() === 'odalys' && o ? (S.met['1.0'] ? openDummyQuiz() : SH.odalys(o)) : null; } Scene.FX.face(e); duOpen({ mode: 'practice', r: e.r, c: e.r, dummy: e }); },
    bracket(e) { djBoard(e.r); },
    rnote(e) { if (!isMain()) return toast(`A note pinned with a dagger. It’s addressed to ${mainName()}.`); const r = e.r; S.djn = S.djn || {}; S.djn[r] = 1; save(); sheet(`<p class="eyebrow">Pinned to a post with a dagger</p><h2>A note</h2>${ART && ArtData.dojo ? '<img class="scene" alt="" src="art/bg/DJ03.jpg">' : ''}<p class="story">${esc(Dojo.NOTES[r - 2])}</p><div class="row end"><button class="btn quiet" data-a="closesheet">Leave it</button></div>`); },
    guard(e) { if (ready) START.guard(e); },
 chest(e) { START.chest(e); }, keeper(e) { if (S.firstDay && gOn())return dlg({name:'The Bilge Vaults'},'You can return to challenge the keeper after your first day with Tamsin.',[bye]); if (gOn()) return dlg({name:'Beyond the starter cellar'}, 'There’s a keeper farther down, but today’s chest is in the entrance cellar. Finish there first, then you can go back to Tamsin at the surface.', [bye]); if (ready) START.keeper(e); },
    ltable: e => DP.table(e),
    dtravel: e => DP.interact(e), dreturn: e => DP.interact(e), dcache: e => DP.interact(e), dlever: e => DP.interact(e), dgate: e => DP.interact(e), dsecret: e => DP.interact(e), dlore: e => DP.interact(e),
    exit() { if(DG)DP.exit(); },
    page(e) { if (!isMain()) return toast(`A page of Ilva Thorne’s journal. ${mainName()} is the one following her trail.`); const t = e.r, first = !S.jr[t]; S.jr[t] = 1; if (first) save(); sheet(`<p class="eyebrow">Ilva Thorne’s journal · page ${t} of 8</p><h2>${esc(region(t).name)}</h2><p class="story">${esc(JOURNAL[t - 1])}</p><p class="cap2">${Object.keys(S.jr).length} of 8 pages found. They are kept in your Journal.</p><div class="row end"><button class="btn solid" data-a="closesheet">Keep it</button></div>`); },
    journal() {
      const memories=isMain()?IlvaStory.memories(S):[];
      const t=S.region,r=region(t),pages=[1,2,3,4,5,6,7,8].filter(k=>S.jr[k]),marks=[1,2,3,4,5,6,7,8].filter(k=>S.boss[k]);
      const nextStep=trackedTasks().selected?.action||objective();
      sheet(`<p class="eyebrow">Journal · ${esc(r.name)}</p><h2>Your next step</h2><section class="journal-next"><h3>${esc(nextStep)}</h3><button class="btn quiet" data-a="opentasks">View tasks</button><p>${gOn()?'Tamsin is guiding your first day. Follow the gold direction marker in the world, and tap her if you need the instructions again.':DG?'The Map shows the floors and seals you have found.':'Dojos offer ranked bouts and free SQL practice. You can take the first seven examinations in any order once you represent Tallyport.'}</p></section>
        <details class="lesson"><summary>Optional SQL practice · ${esc(r.name)}</summary><div class="lb"><p>Dojo students explain local SQL concepts and offer free, untimed practice.</p>${learningSummary(t)}<button class="btn sm" data-a="learninghub" data-r="${t}">See the lessons</button></div></details>
        ${townJournal(t)}
        <details class="lesson"><summary>The Trials · ${marks.length} of 8 marks</summary><div class="lb"><p>${isMain()?SliceTrials.sponsored(S)?'You represent Tallyport in the Trials.':'Win Tallyport’s ranked bout and speak to Hesper Coyle, or ask Varrick Stone at his ring to put your name forward.':esc(mainName())+' represents your account in the Trials.'}</p><p>Seven Examiners award marks at their rings. Bring all seven marks and an Aldermoot ranked win to the council for the eighth examination.</p>${marks.length?`<p>Marks held: ${marks.map(k=>esc(tName(k))).join(', ')}.</p>`:''}${S.won?'<p>Tallyport holds its council seat again.</p>':''}</div></details>
        <details class="lesson"><summary>Ilva’s story · ${pages.length} of 8 journal pages</summary><div class="lb"><p>These are Ilva’s personal notes. They are separate from your Technique Book, crafting patterns and covert notes. Look beside old signposts away from the main paths; a gold mark appears on the corner map.</p>${S.ending && IlvaText.journalAfter[S.ending] ? `<p class="story">${esc(IlvaText.journalAfter[S.ending])}</p>` : ''}${pages.map(k=>`<h3>Page ${k} · ${esc(region(k).name)}</h3><p class="story">${esc(JOURNAL[k-1])}</p>`).join('')}${S.letter && memories.length ? memories.map(k=>`<h3>${esc(Dojo.MASTERS[k-1].name)} · ${esc(tName(k))}</h3><p class="story">${esc(Dojo.SAY[k-1].ilva.join(' '))}</p>`).join('') : ''}</div></details>
        <details class="lesson"><summary>How to play</summary><div class="lb"><ul class="tale plain"><li>Use the joystick on the left to move. Push gently to walk or farther to run, and release to stop. Tap a nearby person or object to interact.</li><li>A white ! marks someone ready to discuss optional town work.</li><li>Dojos teach combat techniques. Your Technique Book keeps what this character knows, and you can equip four techniques when your skills meet their requirements. Crafting patterns and covert notes are separate.</li><li>Choose a ready action to pause the world and write SQL. The answer resolves your action, then movement and enemy attacks resume. Run away to escape; lose your pursuers before resting.</li><li>A creature’s Circle sets the SQL level for your basic attacks against it. Against an ordinary Harbor Gull or Shore Crab, every attack stays at Circle 0. Use SELECT and FROM to show one named column from one table, or all columns when the question asks for them. Against foes of Circle I and above, basic attacks use the opponent’s Circle. Ordinary techniques ask one Circle above it, and exceptional rare techniques ask two above. Ninth and Tenth Circle questions combine advanced SQL.</li><li>In combat, your first query that cannot run gets one free repair. Another execution error spends the turn. A query that runs but gives the wrong result can spend resources and gives reduced or zero power.</li><li>Sell unwanted gear to a stallkeeper or travelling trader. Choose Sell goods and review the items before confirming.</li><li>The road is open the whole way north.</li></ul></div></details>`);
    }
  };
  const BRASS = '#f3c95a';
  let boatQuote=null, boatSaveTimer=0, holdQuote=null;
  function openBoatShop(regionId) {
    const dock=Scene.boatDock(regionId);
    if(!dock)return;
    boatQuote={regionId,owner:S,world:A.world,dockId:dock.id};
    const rows=PersonalBoats.offers(dock).map(model=>{
      const berth=Scene.boatBerths(regionId,model.id).length;
      const label=model.id===PersonalBoats.hull?'Buy skiff':'Buy '+model.name.toLowerCase();
      return `<li><b>${esc(model.name)}</b> · ${model.price} gold · ${formatWeight(model.capacityGrams*1000)} cargo
        ${model===PersonalBoats.riverboat?'<small>Shallow draft for rivers. Anchor to hold your spot.</small>':''}
        <div class="row">${berth?`<button class="btn solid" data-a="buycoastalskiff" data-hull="${model.id}">${label}</button>`
          :'<small>No berth fits at this dock.</small>'}</div></li>`;
    }).join('');
    const berth=Scene.boatBerths(regionId,PersonalBoats.hull).length;
    const charter=supportsTimedFishing()&&BoatCharters.offer(S,A.world,dock)?
      `<section><h3>Charter a skiff</h3><p>${coin(BoatCharters.fee)} gold · ${BoatCharters.limit} casts</p>
      ${berth?'<button class="btn solid" data-a="reviewboatcharter">View charter</button>':'<p>No berth is free.</p>'}</section>`:'';
    sheet(`${charter}<ul class="tale">${rows}</ul>`,{layout:'merchant',title:'Boat seller'});
  }
  function reviewBoatCharter() {
    const quote=boatQuote;
    if(quote?.owner!==S||quote.world!==A.world||!supportsTimedFishing())return;
    const dock=Scene.boatDock(quote.regionId);
    if(dock?.id!==quote.dockId||!BoatCharters.offer(S,A.world,dock))return openBoatShop(quote.regionId);
    quote.charterFee=BoatCharters.fee;
    const affordable=S.gold>=quote.charterFee;
    sheet(`<p>Use the skiff for ${BoatCharters.limit} casts. Keep the proceeds and return the empty skiff here.</p>
      ${affordable?'':'<p>You need '+quote.charterFee+' carried gold.</p>'}
      <div class="row"><button class="btn solid" data-a="startboatcharter"${affordable?'':' disabled'}>Charter for ${coin(quote.charterFee)} gold</button></div>`,
      {layout:'merchant',title:'Charter a skiff',back:MenuFrame.back('Back to boats','data-a="backboatshop"')});
  }
  async function startBoatCharter() {
    const quote=boatQuote;
    if(quote?.owner!==S||quote.world!==A.world||!supportsTimedFishing()||quote.charterFee!==BoatCharters.fee||
      !$('#sheet [data-a=startboatcharter]')||$('#sheet').hidden)return;
    boatQuote=null;
    const boat=await castTransaction(()=>{
      const dock=Scene.boatDock(quote.regionId);
      if(dock?.id!==quote.dockId)return null;
      return BoatCharters.start(S,A.world,dock,Scene.boatBerths(dock.region,PersonalBoats.hull)[0]);
    });
    if(quote.owner!==S||quote.world!==A.world)return;
    if(!boat){openBoatShop(quote.regionId);return toast('A skiff is unavailable right now.');}
    closeSheet();toast('Your chartered skiff is at the pier.');
  }

  function charterCanReturn(boatId) {
    const record=BoatCharters.active(S,A.world,boatId);
    const access=record&&Scene.boatHoldAccess(A.world,boatId);
    return access?.mode==='dock'&&access.dockId===record.dockId;
  }
  async function returnBoatCharter(boatId) {
    const owner=S,world=A.world;
    let reason='Bring the chartered skiff to the Tallyport dock.';
    const returned=await castTransaction(()=>{
      if(!charterCanReturn(boatId))return null;
      const hold=BoatCargo.view(S,A.world,boatId);
      if(castingState()||hold.pending){reason='Finish the cast or waiting catch first.';return null;}
      if(hold.entries.length){reason='Unload or sell what remains in the hold first.';return null;}
      return BoatCharters.finish(S,A.world,boatId);
    });
    if(owner!==S||world!==A.world)return;
    if(!returned)return toast(reason);
    closeSheet();toast('Chartered skiff returned.');
  }
  async function buyCoastalSkiff(d={}) {
    const quote=boatQuote,model=PersonalBoats.classOf(d.hull||PersonalBoats.hull);
    if(quote?.owner!==S||quote.world!==A.world||!model)return;
    boatQuote=null;
    let problem='Purchase could not be saved.';
    const boat=await castTransaction(()=>{
      const dock=Scene.boatDock(quote.regionId);
      if(dock?.id!==quote.dockId)return null;
      if(S.gold<model.price){problem='You need '+model.price+' carried gold.';return null;}
      const berth=Scene.boatBerths(quote.regionId,model.id)[0];
      if(!berth){problem='No berth fits at this dock.';return null;}
      const owned=PersonalBoats.purchase(S,A.world,dock,berth,model.id);
      if(!owned)return null;
      S.boats=owned;
      S.gold-=model.price;
      return owned.fleet.at(-1);
    });
    if(!boat)return toast(problem);
    if(S!==quote.owner||A.world!==quote.world)return;
    Sound.sfx('coins');
    toast(PersonalBoats.label(boat)+' is at the shore.');
    closeSheet();
  }

  function cargoName(ref){
    if(ref.kind==='catch')return FishingCatalog.get(ref.item.id)?.name||'Catch';
    if(ref.store==='inv')return ref.value.name||'Equipment';
    if(ref.store==='rigs')return FishingCatalog.tackle(ref.key)?.name||'Fishing tackle';
    if(ref.store==='coinage')return 'Gold coins';
    if(ref.store==='bandages')return 'Bandages';
    if(ref.store==='scr')return pageById(ref.key)?.name || 'Scroll';
    if(ref.store==='fishingFinds')return ref.key==='pearl-oyster'?'Pearl oyster':'Old gold coin';
    if(ref.store==='farmGoods')return Farm.good(ref.key)?.name||ref.key.split(':').at(-1).replaceAll('-',' ');
    if(ref.store==='mats')return MATS[ref.key] || (ref.key==='sigil'?'Sigil':'Hide');
    return ref.key==='bigfish'?'Fine fish':ref.key==='marshpike'?'Marsh pike':ref.key;
  }
  function cargoIcon(ref) {
    if(ref.store==='inv')return itemIcon(ref.value);
    if(ref.kind==='catch')return ico('fish');
    if(ref.store==='mats')return ico(ref.key==='sigil'?'sigil':ref.key==='hide'?'pelt':'mat'+ref.key);
    const icon={rigs:'fish',coinage:'goldstack',bandages:'bandage',scr:'scroll',farmGoods:'herbs'}[ref.store];
    return icon?ico(icon):'';
  }
  function cargoProduct(entry,loading) {
    const weight=formatCargoWeight(entry.ref,entry.weightMg,entry.estimated);
    const value=loading?null:BoatCargo.salvagePrice(entry);
    const split=value===null?null:BoatCharters.quoteSale(S,A.world,entry.charter,value);
    return {weight,value,split,label:loading?'Load':value===null?'Unload':'Sell for '+(split?.net??value)+' gold',
      data:{id:entry.id,revision:split?.revision??0,sale:value===null?'no':'yes'}};
  }
  function openBoatHold(boatId,mode='hold') {
    const access=Scene.boatHoldAccess(A.world,boatId), hold=BoatCargo.view(S,A.world,boatId);
    if(!access||!hold)return;
    const charter=BoatCharters.active(S,A.world,boatId);
    const dock=access.mode==='dock', loading=dock&&!charter&&mode==='load';
    const localSeller=dock&&Scene.boatDock(access.region)?.id===access.dockId;
    const model=PersonalBoats.classOf(hold.hull);
    holdQuote={owner:S,world:A.world,boatId,revision:hold.revision,loading,dockId:access.dockId};
    const contents=loading?BoatCargo.packSources(S,A.world):hold.entries;
    const rows=contents.map(entry=>{
      const {weight,value,label,data}=cargoProduct(entry,loading);
      const choice=entry.count>1||value!==null;
      return {name:cargoName(entry.ref),quantity:entry.count,iconHTML:cargoIcon(entry.ref),
        detailsHTML:`<small title="${esc(weight)}">${esc(weight)}${loading&&entry.count>1?' each':''}</small>`,
        command:dock&&(value===null||localSeller)?{action:choice?'boatcargopick':'boatcargo',data}:null,
        actionLabel:label};
    });
    const title=charter?'Chartered skiff':model.name+' '+boatId;
    const charterLeft=charter?BoatCharters.remaining(S,A.world,boatId):null;
    sheet(`<p>${formatWeight(hold.usedMg)} / ${formatWeight(hold.capacityGrams*1000)} · ${formatWeight(hold.freeMg)} free</p>
      ${charter?`<p>${charterLeft} of four casts left. Return to the Tallyport boat seller’s pier.</p>
        <button class="btn quiet" data-a="charterwaypoint" data-id="${boatId}">Set return waypoint</button>`:''}
      ${charter&&charterCanReturn(boatId)?`<button class="btn solid" data-a="returnboatcharter" data-id="${boatId}">Return skiff</button>`:''}
      ${hold.pending && !loading?pendingFishingCard(hold.pending):''}
      ${dock&&!charter?`<div class="compact-tabs" role="group" aria-label="Cargo source">
        <button data-a="boathold" data-id="${boatId}" data-mode="hold" aria-pressed="${!loading}">Hold</button>
        <button data-a="boathold" data-id="${boatId}" data-mode="load" aria-pressed="${loading}">Bag</button>
      </div>`:''}
      <div class="storage-grid">${InventoryPresentation.slotGrid(rows,{label:loading?'Bag contents':'Hold contents',
        emptyText:loading?'Nothing to load.':'The hold is empty.'})}</div>`,
      {layout:'inventory',title:title+' hold'});
    watchFishingReleaseChoices();
  }
  function chooseBoatCargo(id) {
    const quote=holdQuote;
    if(quote?.owner!==S||quote.world!==A.world||$('#sheet').hidden)return;
    const access=Scene.boatHoldAccess(A.world,quote.boatId),hold=BoatCargo.view(S,A.world,quote.boatId);
    if(access?.mode!=='dock'||access.dockId!==quote.dockId||hold?.revision!==quote.revision)return;
    const contents=quote.loading?BoatCargo.packSources(S,A.world):hold.entries;
    const entry=contents.find(item=>item.id===id);
    if(!entry)return;
    const {weight,value,split,label,data}=cargoProduct(entry,quote.loading);
    if(value!==null&&Scene.boatDock(access.region)?.id!==access.dockId)return;
    const confirm=entry.count>1?InventoryPresentation.quantityChooser({id:'cargo-quantity',max:entry.count,
      actionLabel:label,command:{action:'boatcargo',data}}):
      `<button class="btn solid" data-a="boatcargo" data-id="${esc(data.id)}" data-sale="${data.sale}" data-revision="${data.revision}">${esc(label)}</button>`;
    sheet(`<p>${esc(weight)}${split?' · '+esc(charterSaleText(split)):''}</p>${confirm}`,
      {layout:'inventory',title:cargoName(entry.ref),back:MenuFrame.back('Back to hold',
        `data-a="boathold" data-id="${esc(quote.boatId)}" data-mode="${quote.loading?'load':'hold'}"`)});
  }

  async function moveBoatCargo(d,button) {
    const quote=holdQuote;
    if(quote?.owner!==S||quote.world!==A.world||!button)return;
    const count=$('#cargo-quantity')?.valueAsNumber??1;
    const {boatId,loading,revision}=quote;
    holdQuote=null;
    const selling=!loading && d.sale==='yes';
    const proposal={boatId,revision,from:loading?'pack':'hold',to:loading?'hold':selling?'market':'pack',
      selection:{id:d.id,count},saleRevision:Number(d.revision)};
    let result;
    const committed=await castTransaction(()=>{
      const access=Scene.boatHoldAccess(quote.world,boatId);
      if(access?.mode!=='dock' || access.dockId!==quote.dockId ||
          selling && Scene.boatDock(access.region)?.id!==access.dockId)return null;
      const moving=BoatCargo.planTransfer(S,quote.world,proposal);
      if(!moving.ok){result=moving;return null;}
      if(!loading&&!selling&&moving.ref.kind==='catch'){
        const item=moving.ref.item;
        const capacity=ProfessionInventory.capacity(inventoryContext(),{kitId:'fishing',group:'catches'},
          {id:item.catchId,consignment:item.consignment,fromHold:true});
        if(!capacity){result={ok:false,reason:'pack'};return null;}
      }
      result=BoatCargo.applyTransfer(S,quote.world,proposal);
      if(result.ok)ProfessionInventory.reconcile(inventoryContext());
      return result.ok?result:null;
    });
    if(quote.owner!==S||quote.world!==A.world)return;
    const reasons={stale:'The hold changed. Review it and try again.',oversized:'This item is too heavy for this boat.',
      full:'There is not enough room by weight.',pack:'There is no room in your pack.',weight:'The weight of this cargo is unknown.'};
    toast(committed?selling?'Sold for '+result.gold+' gold.':loading?'Loaded.':'Unloaded.':
      reasons[result?.reason]||'That transfer is unavailable.');
    openBoatHold(boatId,loading?'load':'hold');
  }
  function coastBoatMoved(){
    if(boatSaveTimer)return;
    const owner=S;
    boatSaveTimer=setTimeout(()=>{
      boatSaveTimer=0;
      if(S===owner&&sceneOwner===owner)save();
    },1500);
  }
  const HOST = {
    fieldTravel,fieldOwner:()=>S,fieldObserved:event=>{if(fieldObserved(event).changed)save();},
    boatFleet:()=>PersonalBoats.boats(S,A.world),
    charterSlip:()=>BoatCharters.returnSlip(S,A.world),
    charterCasts:boatId=>BoatCharters.remaining(S,A.world,boatId),
    activeBoat:()=>!S.deathPending&&!S.dungeon&&!S.interior&&PersonalBoats.active(S,A.world),
    boatOccupy:id=>{if(S.boats)S.boats.active=id;if(id)Combat.selectContact(null);},
    boatSave:save,boatMoved:coastBoatMoved,boatMessage:toast,boatIntro:boatActive,
    boatWorld:()=>A.world,openBoatHold,
    fishingRodEquipped:fishingPoleEquipped,
    fishingEnabled:()=>!!(S&&A&&sceneUp&&ReidLessons.hasEquippedRod(S)&&castWorldVisible()),
    fishingVisual:()=>{
      const visible=castRuntime?.visual();
      if(visible||!sceneUp||sceneOwner!==S||!S||!A||tab!=='world'||F||boatActive())return visible;
      const cast=castingState();
      return cast?.phase==='sql'?FishingView.savedHook(cast,Date.now()-cast.hookedAt,
        matchMedia('(prefers-reduced-motion: reduce)').matches):null;
    },
    reidEscorting:()=>ReidLessons.state(S).active==='fishing'||gid()==='activity' && !!ReidLessons.state(S).active,
    reidPierPrompt:e=>{
      if(ReidLessons.state(S).active!=='fishing'||SB||tab!=='world'||HOST.inputBlocked()||
         !castWorldVisible()||castRuntime?.blocking()||Scene.piloting())return;
      const instruction=reidPierInstruction();
      if(e.lessonHint===instruction)return;
      e.lessonHint=instruction;
      CE=e;
      dlg(e,instruction,[...(!fishingPoleEquipped()||!fishingSetup().lure?[{t:'Open Tackle Box',a:'reidtackle'}]:[]),bye]);
    },
    reidWaterLesson:()=>ReidLessons.state(S).active==='water',
    reidWatered:()=>ReidLessons.completed(S,'water'),
    reidAtPier:()=>ReidLessons.state(S).atPier===true,
    reidLeftPier:()=>{
      if(!ReidLessons.state(S).atPier || ReidLessons.state(S).active==='fishing' || staleDevice())return false;
      ReidLessons.accompany(S,false);
      save();
      return true;
    },
    fishingRodArt:()=>({file:'fishing/split-cane-pilot.png',grip:[87,19],tip:[539,12]}),
    fishingPatches:visibleFishingPatches,
    fishingWaterRecord:()=>A?.worlds[A.world]?.fishingWater,
    fishingLook:(water,profile)=>FishingCast.patches(S,A.world,water,profile,now(),A.worlds[A.world]),
    fishingEligible:eligibleFishingWater,
    fishingMeal:()=>FishingRecords.meal(S,A.world,now()),
    fishingBlocking:()=>!!castRuntime?.blocking(),
    boatCast(target,{inspect=false}={}){
      if(inspect)return inspectFishingWater(target);
      if(!target.inspectOnly)return startWorldCast(target);
    },
    farmTick, farmField:farmFieldEntities, farmPatches:()=>A?.worlds[A.world].farm?.patches, farmMount:()=>Farm.animals[farmRider()?.species], farmParcels:()=>A?.worlds[A.world].farm?.parcels, farmTracking:()=>S.farmTracks>farmState().time, farmSenses:()=>farmRider()?.species,
    farmTool:id=>FarmField.hasTool(S,id,fieldContext()),fieldPlotMode,fieldPlotIntent:entity=>farmScreen.plotIntent?.(entity),workFieldPlot,
    estateAnimals:()=>A?.worlds[A.world].farm?.stable.animals,
    farmTamingSkill:()=>farmSkill('taming'),farmStartle:(name,level)=>toast(name+' shies away. Animal Taming '+level+' is required.'),
    combatUi:()=>renderCombatUI(),
    movementSettled(){
      const day=S.firstDay;
      if(day?.stage==='hunt'&&day.approachOffered&&!day.approach)fitPanel();
    },
    bowPreparation:()=>F?.live && F.st==='prompt' && F.definition?.discipline==='archery' && F.ent ? F : null,
    combatEnabled:()=>ready&&!!S.path&&S.tut>=1,combatRunning:()=>!livePaused(),combatResolving:()=>!!F?.live&&F.busy,combatMessage:toast,combatEnemy:e=>Combat.enemy(e),selectContact:e=>{if(!rankedBout)Combat.selectContact(e);},combatSelect:(e,auto)=>{if(S.firstDay?.stage==='hunt' && FirstDay.gull(e) && (!S.firstDay.directions||firstDayApproach()))return false;return !rankedBout||e===rankedBout.master?Combat.selectTarget(e,auto):false;},combatSelected:e=>Combat.selected(e)||!!F&&F.ent===e&&!F.over,combatTick:(dt,moving)=>Combat.tick(dt,moving),combatHit:(e,s,flight)=>Combat.hit(e,s,flight),combatBleed:(e,n)=>Combat.bleed(e,n),combatReset:e=>e.rankedOpponent?finishRankedBout(false,true):Combat.reset(e),
    surfaceLife,surfaceBody:storeSurfaceBody,
    wildBodies(){
      const bodies=S.surfaceBodies ||= {};
      for(const [key,body] of Object.entries(bodies))if(!(body?.until>now()))delete bodies[key];
      return Object.entries(bodies);
    },
    wildDamage(e,state,damage){creditCombatHit({...state.config,ent:e},null,0,state.hp,damage,[]);},
    wildSettled:save,
    adventurerRoster:()=>A.adventurers ||= Adventurers.normalize(null,A.world+1),
    adventurerWorth:worth,
    adventurerTarget:()=>S.uid,
    adventurerStrike(e,look,casting) {
      if(livePaused()||S.hp<=0)return;
      Scene.FX.swing(e,'me',casting?'spell':'swords');
      if(!casting&&itemById(S.eq.shield)&&rnd()<Progression.parryChance(S)){
        Scene.FX.hit('me','blocked','#9be0da');return;
      }
      const protection=1-EquipmentRules.mitigation(bonus('def'),bonus('warding'),casting)/100;
      const damage=Math.max(1,Math.round((5+look.skill*.085)*protection*(casting?Progression.resistFactor(S):1)));
      DP.interrupt(true);
      S.hp=Math.max(0,S.hp-damage);
      Scene.FX.hit('me','−'+damage,'#f08070');
      renderHud();
      if(S.hp>0)return;
      e.adventurer.pursuit=null;
      retireLiveFight();
      openF({kind:'monster',live:true,ent:e,title:e.name,r:e.r,st:'after',instant:true,
        foe:{hp:e.adventurer.hp,max:look.hp,diff:diffOf(e.r)},res:{grade:'wrong'},queryPower:0});
      loseF({grade:'wrong'},[]);
    },
    adventurerDefeat:e=>DP.victory(e),
    adventurerLoot(e) {
      const opponent=Dungeons.combatProfile(e);
      return monsterSpoils({ent:e,inst:e.inst||{},opponent,r:Math.max(1,opponent.circle||e.r),
        act:'fight',kind:e.inst?.dungeon||e.kind==='dmon'?'dungeon':'monster'},0);
    },
    encounterCircle, dojoWin:()=>Techniques.highestDojoWin(S),
    inputBlocked: () => startupPending || boatActive()&&!['walk','arrival'].includes(S.prologue.phase) || !$('#sheet').hidden || !$('#say').hidden || !$('#enc').hidden || !!ODX || !$('#coach').hidden || !$('#title').hidden,
    moveCloser: () => toast('Move closer to interact.'),
    cartography: () => CMap.visual(), waypoint: () => CMap.guide(), taskTarget:trackedBearingTarget, revealSurface: (x,y) => CMap.moved(x,y),
    mountSafety:()=>{if(S.horse?.mounted&&!Mounts.canRide(mountContext())){S.horse=Mounts.dismount(S.horse);save();}},mounted, mountedBreed:()=>{const animal=Farm.animals[farmRider()?.species];return animal?Mounts.regionalBreed(animal.region):S.horse?.breed;}, travelSpeed:(running,ordinary)=>{
      const a=farmRider(), speed=ActorRig.speed(true)*(gift('run')?1.15:1), pace=running?1:.58;
      return a&&Mounts.canRide(mountContext())?ordinary*(1-pace)+speed*Farm.animals[a.species].speed*pace:Mounts.speed(S.horse,ordinary,speed,running?1:0,mountContext());
    }, inspectService:p=>sheet(`<p class="eyebrow">${esc(region(p.r).name)}</p><h2>${esc(p.name)}</h2><p>${esc(Array.isArray(p.services)?p.services.join(', '):p.services||ServicePlaces.types[p.type]?.name||'Local premises')}</p><p class="cap2">Walk inside and approach the counter or station to use its services.</p><button class="btn" data-a="closesheet">Done</button>`), ghostMoved: () => placeBar(), runMul: () => gift('run') ? 1.15 : 1, keeperName: r => LAIRMON['k' + r], haveTable: r => haveT(r),
    app: () => ART && ArtData.body ? app() : null, role: () => S.path, look: () => S.look != null ? S.look : (LOOK0[S.path] || 0), thief: () => !!bestPage('shadow'), hue: r => HUES[r], folk: r => FOLK[r - 1], tavern: r => TAVERNS[r - 1], rivalName: r => RIVALS[r - 1].name, bossName: r => BOSSES[r - 1].name, dungeonName: r => DUNGEONS[r - 1].name, matName: r => MATS[r], regionName: r => region(r).name, regionSub: r => region(r).sub,
    landmarkSurvey: r => Content.landmarkSurveys[A.landmarkSurvey-1][r-1],
    homeRoles: r => [0, 1, 2, 3, 4, 5, 6].map(k => HOMES[(r * 3 + k * 4) % HOMES.length]), roamRoles: r => [0, 1, 2, 3, 4, 5, 6].map(k => ROAMERS[(r + k) % ROAMERS.length]), settler: role => SETTLE[role], settlerName: (hid, role) => FIRST[hsh(hid) % FIRST.length] + ' the ' + SETTLE[role].n, stockName: t => STOCK[t] || 'Animal', place: pk => PLACES[pk],
    tpls: r => BOUNTIES.filter(b => b.r === r).map(b => b.id), habitat: t => HAB[t] || 'open', wild: (r, h) => (WILD[r] || []).filter(w => w[1] === h || (h === 'coast' && w[1] === 'water') || (h === 'water' && w[1] === 'coast')).map(w => w[0]), hunts: t => !!HUNT[t], cacheOpen: id => S.cache[id] === dayKey(),
    manualMotion:(distance,run)=>{if(run&&distance>0&&CONCEAL.hidden){Sneaking.reveal(CONCEAL);renderHud();}},
    services:()=>S.services||(S.services={}), discoverService:id=>{if(!S.services)S.services={};if(!S.services[id]){S.services[id]=1;save();}},
    relocated: () => Sneaking.reveal(CONCEAL),
    visibility: () => ({hidden:CONCEAL.hidden,stealth:rv('stealth')}),
    visibilitySettings: () => ({radius:revealPrefs.radius, transparency:revealPrefs.transparency / 100}),
    detects: (d,facing,agg) => Sneaking.detection(CONCEAL,rv('stealth'),d,facing,agg),
    noticed: () => {if(Sneaking.reveal(CONCEAL)){renderHud();toast('You have been spotted');}},
    safeGround: e => !e.rankedOpponent&&!Scene.inDungeonMap()&&e.kind!=='boss'&&Geography.inTown(...Scene.pos()),
    aggro: () => !!S?.path && !document.hidden && !HOST.inputBlocked() && !Q && !DU && (!F||hasResolvedCombat()) && tab==='world',
    chasing: () => !document.hidden && !HOST.inputBlocked() && !Q && !DU && !F && tab==='world',
    ambush(e) { if (Q || F || !ready) return;if(e.kind==='boss'){const denied=bossAccess(e);if(denied){Scene.endChase(e);toast(denied);return;}}CE = e; e.unseen = false; closeSheet(); if (tab !== 'world') ACT.tab({ t: 'world' });
      e.engaged=true;e.forced=true;
      if(e.kind==='boss')START.boss();else if(e.inst&&e.inst.dungeon)DP.fight(e);else START.monster(e, ''); }, spawn: tpl => ({ tpl, elite: tpl[0] === 'b' && rnd() < 0.09 }), monName: inst => inst.nm || MONSTERS[inst.tpl][0], lairs: () => LAIRS, lairName: k => LAIRMON[k], townsfolk: r => FOLKN.slice(r % 5).concat(FOLKN.slice(0, r % 5)), folkIdx: n => Math.max(0, FOLKN.indexOf(n)), chestOpen: () => !!(DG && DG.done),
    lessonActorHidden: e=>e.lessonRole==='tamsin'&&gOn(),
    guideActive: () => gOn() && tab === 'world' && !rankedBout && !Q && !F && !SB && $('#sheet').hidden && $('#title').hidden,
    dojoRoster:hallFill, dojoEntered, dojoLeft,
    chooseTaskContact(contacts,interact){
      taskContacts={owner:S,contacts,interact};
      sheet('<h2>Talk to whom?</h2>'+contacts.map((e,i)=>'<button class="btn" data-a="taskcontact" data-i="'+i+'">'+esc(e.name||'Tamsin')+'</button>').join(''));
    },
    taskInspection:e=>hasInspection(e)?orderInspectionSite(e).kind:null,
    manualTaskGuide:()=>!!S.trackedTask && trackedCache?.selected?.taskId===S.trackedTask,
    dojoGuide() {
      if(S.trackedTask===false || HOST.manualTaskGuide() || (trackedCache?.selected && trackedCache.selected.target?.kind!=='guide-step'))return null;
      if (gid() !== 'odalys' || S.region !== 1 || !HOST.guideActive() || DU ||
          (S.tut >= 1 && activePursuit()) ||
          Scene.inHall() || Scene.inDungeon() || Scene.inInterior() || Scene.inShip()) return null;
      const door = SP('dojo1');
      if (!door) return null;
      const target = {id:'guide-dojo',name:'Dojo',kind:'dojo',x:door[0],y:door[1]};
      const route = Scene.cartographyGuide(target.id,null,target);
      return {id:target.id,name:target.name,at:route?.at || door,distance:route?.distance,tutorial:true};
    },
    householdTap:furnishingAt,
    venueChanged() { S.interior=Scene.venueState();if(!S.interior)S.pos=Scene.pos();save();render(); },
    guide() {
      if(HOST.manualTaskGuide())return trackedDirection();
      if(gid()==='odalys' && !Scene.inHall() && (!FirstDay.trackedObjectives || trackedCache?.selected?.target?.kind==='guide-step'))return null;
      if(FirstDay.trackedObjectives || !gOn()){
        if(!gOn() && (S.cartography?.waypoint || Scene.dungeonChart()?.chartWaypoint))return null;
        return trackedDirection();
      }
      if (!S.path || Q || F || DU)return null;
      return reidTarget() || legacyGuidePoint();
    },
    mark(e) {
      if(e.kind==='guide'||e.lessonRole==='tamsin')return trackedTasks().tamsinPending?['…','#ffffff']:null;
      const t = e.r; if (e.kind === 'home') { const date=dayKey(), errands=currentErrands(date), a=errands.find(job=>job.id===e.hid); if (errands.some(x => x.type === 'deliver' && x.to === e.hid) || (a && errandReady(a))) return ['!', BRASS]; return !a && S.er.d[e.hid] !== date ? ['?', '#ffffff'] : null; }
      if (e.kind === 'poi') { const kd = PLACES[e.pk][3]; if (Object.values(S.er.a).some(x => x.type === 'find' && x.at === e.pid && !x.found)) return ['!', BRASS]; return kd === 'tale' || (kd === 'heal' ? S.poi[e.pid] === dayKey() : S.poi[e.pid]) ? null : ['✦', '#ffffff']; } if (e.kind === 'npc') { if (t === 1 && e.i === 0 && (gid() === 'page' || (!gOn() && S.tut === 0))) return ['!', BRASS]; return townQuestOption(e) ? ['!', '#ffffff'] : null; }
      if (e.kind === 'boss') return S.boss[t] ? null : ['!', '#ff6a4a']; if (e.kind === 'tavern') return !S.rum[RUMORS[t - 1].id] && rumorReady(t) ? ['?', '#d9b8ff'] : null;
      if (e.kind === 'board') return S.stats.ok >= 4 && !(S.rounds && S.rounds.day === dayKey() && S.rounds.tasks.every(x => x.done)) ? ['!', '#8fe8cf'] : null;
      if (e.kind === 'mon' && e.inst.elite) return ['★', '#f3a53f']; if (e.kind === 'chest' && DG && !DG.done && DG.left <= 0) return ['★', '#f3a53f']; if (e.kind === 'page' && !S.jr[t]) return ['★', BRASS]; if (e.kind === 'corpse') return e.empty ? null : ['✦', BRASS]; if (e.kind === 'lookout' && gid() === 'tower') return ['!', BRASS]; if ((e.kind === 'dojo' && t === 1 || e.kind === 'odalys') && gid() === 'odalys') return ['!', BRASS]; if (e.kind === 'master') { const d = DJ(t); return d.champ && !d.master ? ['!', BRASS] : !d.met ? ['?', '#ffffff'] : null; } if (e.kind === 'rnote' && !(S.djn || {})[t]) return ['!', '#ffffff']; return null;
    },
    beforeInteract(e) {AMBUSH=backstabReason(e)===null?{e,owner:S,at:Scene.pos()}:null;},
    interact(e) { if(rankedBout)return;retireCombatResult();if (Q || F || DU || ODX) return; Combat.selectContact(e);CE = e;
      if(e.lessonRole==='tamsin'){
        if(S.firstDay && gOn() && gid()!=='odalys')return firstDayTalk(e);
        const first=!S.met['intro.tamsin'];
        if(first){S.met['intro.tamsin']=1;save();}
        const line=first&&!isMain()?'“Hi! I’m Tamsin. I crew on the Marigold. Are you new in town?”':
          first&&!S.seen['intro.cargo']?'“There you are! I’m Tamsin. I don’t know if you remember much from the ship. I’m glad you’re up and about.”':
          trialMarkCount()?'“I heard you’re Tallyport’s candidate now! Hesper must be so pleased.”':
          S.dj?.[1]?.ranked?'“Someone said you beat Hesper at the dojo. Is that true? That’s amazing!”':
          Object.keys(ReidLessons.titles).some(id=>ReidLessons.completed(S,id))?'“Reid says you’ve been out with him. I hope he didn’t make you hold any frogs.”':
          '“Hey, it’s good to see you! How are you getting on?”';
        return dlg(e,line,[bye]);
      }
      if(e.fieldId)return talkTraveler(e);
      if(e.lessonRole==='reid'){ if(ReidLessons.departed(S))return; if(gid()==='meet')firstDaySet('activity',8); return reidMenu(e); }
      (SH[e.kind] || (() => { }))(e); if(!$('#sheet').hidden){
      const body=$('#sheet-body');
      if(['boatseller','farmmarket','stallkeep','shopkeep'].includes(e.kind)){
        fishingCounterInvitation=merchantContext();
        body.insertAdjacentHTML('beforeend','<button class="btn quiet" data-a="fishcounteroffer" data-id="catch">Fish market</button>');
      }
      if(e.lessonBench&&ReidLessons.state(S).active==='tonic')
        body.insertAdjacentHTML('afterbegin','<button class="btn solid" data-a="reidbrew">Brew with the workshop’s supplies</button>');
      if(e.kind==='farmmarket'&&ReidLessons.state(S).active==='oats'&&ReidLessons.state(S).gathered)
        body.insertAdjacentHTML('afterbegin','<button class="btn solid" data-a="reidoats">Show your oats to the baker</button>');
      if(e.kind==='bench'&&A.worlds[A.world].advancementOrders?.active[S.uid]?.sponsor)body.insertAdjacentHTML('beforeend','<button class="btn quiet" data-a="ordersponsorbench">Issued workshop order</button>');
      if(curriculumHostKinds.has(e.kind))body.insertAdjacentHTML('beforeend','<button class="btn quiet" data-a="curriculum" data-curriculum-host>Profession lessons and jobs</button>');
      if(hasInspection(e))body.insertAdjacentHTML('beforeend','<button class="btn quiet" data-a="orderinspect">Inspect for your order</button>');
    } if (gid() === 'folk' && /^(folk|npc|home|tavern|healer|registrar|stallkeep|shopkeep|banker|rival|casino)$/.test(e.kind) && !(e.kind === 'npc' && e.i === 0)) { S.gd++; save(); gEnter(); } },
    entered(r) {
      if (S.region===r && S.been[r])return;
      S.region=r; S.been[r]=1; sel=r;
      if(sceneUp && S.firstDay && gOn())gPlace();
      save();
    },
    sound: (name, detail) => Sound.sfx(name, detail),
    dungeonState: () => DG ? DP.current() : null,
    dungeonMotion:()=>DP.interrupt(true),
    crossDungeonDoor(e, offset) {
      retireCombatResult();
      if(e.kind==='stairs')DP.enter(e.r,false,undefined,e.entrance.landing);
      else if(DG)return DP.travel(e.id,offset);
    },
    shipRescued:owner=>{if(owner===S && boatActive() && S.prologue.phase==='rescue')boatAdvance('rescued');},
    shipLanded(owner) { if (owner === S) boatLand(false); },
    moved(x, y, dun, run) { if(PL?.kind==='upgrade'&&Scene.ghostNow()){Scene.ghost(Scene.ghostNow());placeBar();} updateHouseholdControls(); if(furnishingEdit&&!currentFurnishing())clearFurnishing(); if(S.horse?.mounted&&!Mounts.canRide(mountContext()))S.horse=Mounts.dismount(S.horse); if(Scene.inShip()){S.prologue=Prologue.moved(S.prologue,[x,y]);if(S.prologue.steps%3===0)save();return;} const was=CONCEAL.hidden;Sneaking.move(CONCEAL,x,y,run,1);if(CONCEAL.hidden){for(const e of Scene.ents()){if(e.dead||!['mon','rival','guard','keeper','boss'].includes(e.kind))continue;const d=Math.hypot(e.x-x,e.y-y);if(Sneaking.approach(CONCEAL,{id:e.id||e.name,x:e.x,y:e.y},d)){const g=gain('stealth',diffOf(e.r),.6,true);if(g&&g.after>g.before)toast('Stealth +'+(g.after-g.before).toFixed(1));break;}}}if(was)renderHud(); if(Scene.inInterior()){S.interior=Scene.venueState();if(!interiorSaveTimer){const owner=S;interiorSaveTimer=setTimeout(()=>{interiorSaveTimer=0;if(S===owner && sceneOwner===owner)save();},1500);}} if (dun && DG)DP.moved(x,y); if (gOn()) { gMoved(x, y, dun, run); if(gid()==='hunt' && !dun)firstDayApproach(); } if (!dun && !Scene.inInterior()) { S.pos = [x, y]; CMap.moved(x,y); if (S.mv % 3 === 0) { S.lairs = S.lairs || {}; for (const L of Scene.sites()) if (L.kind === 'lair' && !S.lairs[L.id] && Math.hypot(L.x - x, L.y - y) < 11) { S.lairs[L.id] = 1; save(); toast(`Found: ${L.name}. It is on your map now.`); if(!L.ground)coach('lair'); } } } S.mv = (S.mv || 0) + 1; if (S.mv % 5 === 0 && S.hp < maxHp() && !activePursuit()) { heal(1 + Math.floor(rv('healing') / 40), true); renderHud(); } },
    hud(n,at) {
      const button=$('#world-contact'), aboard=boatActive();
      const rear=n && CONCEAL.hidden && Scene.behind(n) && Scene.sight(n) && backstabReason(n)!=='target';
      const plate=n && (['mon','guard','keeper'].includes(n.kind)||n.rankedOpponent) && !rear && HOST.combatEnabled() && Scene.sight(n);
      button.hidden=!n || !at || (aboard && !['walk','arrival'].includes(S.prologue.phase)) ||
        (!!F && !hasResolvedCombat()) || !!plate;
      if(button.hidden)return;
      button.toggleAttribute('data-rear',!!rear);
      const name=rear ? (backstabReason(n)===null?'Backstab ready':'Behind target') : n.name;
      const label=rear ? name+' · '+n.name : n.name;
      if(button.getAttribute('aria-label')!==label){
        button.setAttribute('aria-label',label);
        button.firstElementChild.textContent=name;
      }
      button.style.left=Math.round(at.x)+'px';
      button.style.top=Math.round(at.y)+'px';
    },
  };

  function heroTables() {
    const q = s => "'" + String(s).replace(/'/g, "''") + "'"; let x = 'DROP TABLE IF EXISTS my_skills; DROP TABLE IF EXISTS my_bag; DROP TABLE IF EXISTS my_materials; DROP TABLE IF EXISTS bestiary; DROP TABLE IF EXISTS recipes;';
    x += 'CREATE TABLE my_skills (skill TEXT, value REAL, title TEXT, times_used INTEGER); CREATE TABLE my_bag (item TEXT, slot TEXT, rarity TEXT, tier INTEGER, xp_pct INTEGER, gold_pct INTEGER, skill_pct INTEGER, luck_pct INTEGER, equipped INTEGER); CREATE TABLE my_materials (material TEXT, region TEXT, qty INTEGER); CREATE TABLE bestiary (monster TEXT, region TEXT, tier INTEGER, material TEXT, pattern TEXT); CREATE TABLE recipes (recipe TEXT, materials INTEGER, sigils INTEGER, makes TEXT);';
    RPG.forEach(s => { const v = rv(s[0]); x += `INSERT INTO my_skills VALUES (${q(s[1])}, ${v}, ${q(skTitle(v))}, 0);`; });
    bagGear().forEach(i => { x += `INSERT INTO my_bag VALUES (${q(i.name)}, ${q(i.slot)}, ${q(i.rarity)}, ${i.tier || 0}, ${i.stats.xp || i.stats.dmg || 0}, ${i.stats.gold || 0}, ${i.stats.learn || 0}, ${i.stats.luck || 0}, ${S.eq[i.slot] === i.id ? 1 : 0});`; });
    for (let k = 1; k <= 8; k++) x += `INSERT INTO my_materials VALUES (${q(MATS[k])}, ${q(region(k).name)}, ${have(k)});`; x += `INSERT INTO my_materials VALUES ('Brass Sigil', NULL, ${have('sigil')});`;
    BOUNTIES.forEach(b => { x += `INSERT INTO bestiary VALUES (${q(MONSTERS[b.id][0])}, ${q(region(b.r).name)}, ${b.r}, ${q(MATS[b.r])}, ${q(b.title)});`; });
    RECIPES.forEach(r => { x += `INSERT INTO recipes VALUES (${q(r.id === 'scroll' ? 'Hint Key' : r.name)}, ${r.mats}, ${r.sigils}, ${q(r.makes)});`; });
    Engine.sandboxScript(x);
  }
  let sandboxTableSession=null;
  function sandboxTables(name) {
    const editor=$('#view #sql');
    if(!editor||!KB.task?.sandbox)return;
    if(sandboxTableSession?.editor!==editor){
      const draft=SqlPresentation.sandbox(KB.task,{sql:editor.value,start:editor.selectionStart,end:editor.selectionEnd,
        scrollTop:editor.scrollTop,scrollLeft:editor.scrollLeft}).draft;
      sandboxTableSession={editor,draft,direction:editor.selectionDirection,task:KB.task};
    }
    const {task}=sandboxTableSession, tables=task.tables;
    const selected=tables.includes(name)?name:null;
    const list=tables.map(table=>`<li><button class="btn quiet" data-a="sandboxatlas" data-t="${esc(table)}"${table===selected?' aria-current="true"':''}>${esc(table)}</button></li>`).join('');
    const rows=selected?`<h3>${esc(selected)}</h3>${sqlTableRows(task,selected)}`:'';
    sheet(`<div data-sql-picker>${rows}<ul class="sql-table-list" aria-label="Sandbox tables">${list}</ul></div>`,
      {layout:'directory',title:'Tables of the Great Ledger',back:MenuFrame.back('Back to query','data-a="sandboxreturn"')});
    if(selected)$('#sheet [aria-current=true]')?.focus({preventScroll:true});
  }
  function returnSandboxQuery() {
    const session=sandboxTableSession;
    sandboxTableSession=null;
    closeSheet();
    const editor=$('#view #sql');
    if(!editor||editor!==session?.editor)return;
    const {sql,start,end,scrollTop,scrollLeft}=session.draft;
    editor.value=sql;
    editor.focus({preventScroll:true});
    editor.setSelectionRange(start,end,session.direction);
    editor.scrollTop=scrollTop;editor.scrollLeft=scrollLeft;
    hlSync();
  }
  function atlasHTML(extra) {
    if (!ready) return wait();
    return `<div class="atlas">${Engine.atlas().map(t => `<details><summary>${t.name}<small>${t.count} rows</small></summary><p class="tn">${esc(t.note)}</p><div class="cl">${t.cols.map(c => `<span${c.pk ? ' class="pk"' : ''}>${c.name}${c.pk ? ' (key)' : ''}</span><span>${c.type}</span>`).join('')}</div><div class="row" style="margin-bottom:12px"><button class="btn sm quiet" data-a="peek" data-t="${t.name}">Peek at rows</button></div></details>`).join('')}</div>${extra || ''}<p class="cap2">Keys link the tables: orders.customer_id to customers, order_lines.order_id to orders, order_lines.item_id to items, items.vendor_id to vendors, invoices.order_id to orders, purchase_orders.vendor_id to vendors, po_lines.po_id to purchase_orders, orders.rep_id and customers.rep_id to employees, employees.manager_id to employees. The closing date on this teaching copy is ${World.TODAY}.</p>`;
  }
  let examReviewTrack='800',examReviewPage=0;
  const exams=ExamMasteryView.create({
    bank:[...ExamMB800,...ExamMB820],esc,sheet,toast,day:dayKey,stale:staleDevice,save,sync:syncA,hud:renderHud,
    resultMark:right=>sqlOutcomeMark(right?{label:'Correct',tone:'correct',icon:'✓'}:{label:'Review this answer',tone:'wrong',icon:'×'}),
    player:()=>S,account:()=>A,town:()=>CE?.kind==='casino'&&CE.r===here()?CE.r:0,
    prize:(type,town)=>{
      if(type==='bandage'){S.bandages=(S.bandages||0)+1;return 'Bandage';}
      if(type==='material'){S.mats[town]=have(town)+1;return matName(town);}
      const gear=[...S.inv,...(S.bank?.items||[])].filter(Boolean);
      const tier=Math.min(8,Math.max(1,...gear.map(it=>Number(it.tier)||0)));
      const weapon=makeItem('rare',tier,'weapon',itemById(S.eq.weapon)?.w||bestWeapon());
      const received=give(weapon);
      return received?.sold?weapon.name+' · sold for '+received.sold+' gold':weapon.name;
    }
  });
  const examGames=()=>['800','820'].map(id=>({ic:'cards',name:'MB-'+id+' Mastery',meta:id==='800'?'Business Central functional consultant practice':'Business Central development in AL',price:'Choose area',a:'exammenu',d:{exam:id}}));
  const masteryNumerals=['0','I','II','III','IV','V','VI','VII','VIII'];
  const masteryTopics=['Read columns','Sort and shape','Filter rows','Summarize','Join tables','Transform values',
    'Build subqueries','Use windows','Change data'];
  const masteryPage={circle:null,title:false,chart:false,cell:null,scroll:0};
  const masteryAvailable=()=>!boatActive()&&(!S.firstDay||!gid()||gid()==='done');
  const masteryBand=(rate,started=true)=>!started?'unstarted':rate<=20?'crimson':rate<=40?'orange':
    rate<=60?'amber':rate<=75?'emerald':rate<100?'sapphire':'royal';
  const masteryRate=(rate,started=true)=>' mastery-'+masteryBand(rate,started);
  const masteryTitleStep=model=>model.next==='Novice'?'Submit your first independent answer.':
    model.next?'For '+model.next+', master through Circle '+masteryNumerals[model.nextThrough]+'.':'All household title requirements met.';
  function masteryOverview(world) {
    const title=SqlMastery.title(world);
    const head=`<button class="btn mastery-seal" data-a="masterytitle"><span aria-hidden="true">◆</span><strong>${esc(title.current)}</strong><span>Title requirements</span></button>
      <p>${title.count} of 9 Circles mastered · ${esc(masteryTitleStep(title))}</p>`;
    if(masteryPage.title)return `<section class="mastery-panel"><button class="btn quiet" data-a="masteryback">‹ Mastery overview</button>
      <h2>Household SQL title</h2><p>${esc(title.current)}</p><ul class="mastery-titles">${SqlMastery.titleRequirements.map(({name,through})=>
        `<li${name===title.current?' aria-current="true"':''}><b>${esc(name)}</b> <span>${through===-2?'Starting title':through===-1?
          'First qualifying attempt':'Master through Circle '+masteryNumerals[through]}</span></li>`).join('')}</ul></section>`;
    return `<section class="mastery-panel"><h2>Household SQL mastery</h2>${head}<ul class="mastery-bars">${masteryTopics.map((topic,circle)=>{
      const row=SqlMastery.summary(world,circle), status=row.mastered?'Mastered':row.started?'In progress':'Unattempted';
      return `<li><button class="mastery-bar${masteryRate(row.automaticPercent,row.started)}" data-a="masterycircle" data-circle="${circle}"
        style="--mastery-fill:${row.automaticPercent}%" aria-label="Circle ${masteryNumerals[circle]}, ${topic}, ${row.automaticPercent}% automatic, ${status}">
        <span class="mastery-num">${masteryNumerals[circle]}</span><span class="mastery-topic">${topic}<small>${status}</small></span>
        <strong>${row.automaticPercent}%</strong></button></li>`;
    }).join('')}</ul></section>`;
  }
  function masteryCellRange(cell) {
    return cell.maxAttempts===Infinity?cell.minAttempts+'+':cell.minAttempts+'–'+cell.maxAttempts;
  }
  function masteryCellLabel(cell) {
    const accuracy=cell.nextAccuracy===null?'95–100%':cell.minAccuracy===0?'Below 60%':cell.minAccuracy+' to below '+cell.nextAccuracy+'%';
    return masteryCellRange(cell)+' attempts, '+accuracy+' accuracy';
  }
  function masteryGrid(progress) {
    const grid=SqlMastery.grid(progress.circle), cell=masteryPage.cell&&grid[masteryPage.cell.row]?.[masteryPage.cell.column];
    const currentCell=grid[progress.row][progress.column];
    const header=grid[0].map(cell=>`<th scope="col">${masteryCellRange(cell)}</th>`).join('');
    const rows=grid.slice().reverse().map(row=>`<tr><th scope="row">${row[0].minAccuracy===0?'&lt;60%':row[0].minAccuracy+'%'}</th>${row.map(cell=>{
      const current=progress.started&&cell===currentCell;
      return `<td><button class="mastery-cell${masteryRate(cell.automaticPercent)}${current?' mastery-current':''}" data-a="masterycell" data-row="${cell.row}" data-col="${cell.column}"
        aria-label="${esc(masteryCellLabel(cell))}, ${cell.automaticPercent}% automatic${current?', current position':''}">${cell.automaticPercent}%${current?'<span aria-hidden="true">◆</span>':''}</button></td>`;
    }).join('')}</tr>`).join('');
    const details=cell?`<p role="status" class="mastery-cell-detail">${esc(masteryCellLabel(cell))} · ${cell.requiredPercent}% required · ${cell.automaticPercent}% automatic · +${cell.bonusPercent}% bonus.
      ${cell.requiredPercent===0&&!progress.conceptGate&&!progress.mastered?'Complete readiness to reach 100% automatic. The effective rate in this band is 80% (+16%).':''}</p>`:'';
    return `<section class="mastery-grid-section"><h3>Automatic execution</h3><button class="btn sm quiet" data-a="masterychart" aria-pressed="${masteryPage.chart}">${masteryPage.chart?'Hide progression':'Show progression'}</button>
      <div class="mastery-grid-wrap${masteryPage.chart?' mastery-grid-path':''}"><table class="mastery-grid"><caption>Recent accuracy by lifetime attempts</caption>
      <thead><tr><th scope="col">Accuracy</th>${header}</tr></thead><tbody>${rows}</tbody></table>
      ${masteryPage.chart&&progress.samples.length?'<canvas class="mastery-trace" aria-hidden="true"></canvas>':''}</div>
      ${masteryPage.chart?`<p class="cap2">${progress.samples.length?(progress.samples.length+' saved points · ○ first · ◆ latest'+(progress.mastered?' · ★ mastery':'')):'Your recorded attempts will appear here.'}</p>`:''}${details}</section>`;
  }
  function renderMasteryTrace() {
    const canvas=$('#view .mastery-trace');
    if(!canvas||masteryPage.circle===null)return;
    const first=$('#view .mastery-grid tbody tr:first-child td:first-of-type').getBoundingClientRect();
    const last=$('#view .mastery-grid tbody tr:last-child td:last-of-type').getBoundingClientRect();
    const parent=canvas.parentElement.getBoundingClientRect();
    const width=last.right-first.left, height=last.bottom-first.top;
    if(width<=0||height<=0)return;
    Object.assign(canvas.style,{left:(first.left-parent.left)+'px',top:(first.top-parent.top)+'px',width:width+'px',height:height+'px'});
    const pixelRatio=window.devicePixelRatio||1;
    canvas.width=Math.round(width*pixelRatio);canvas.height=Math.round(height*pixelRatio);
    const ctx=canvas.getContext('2d'), data=SqlMastery.summary(activeLearningWorld(),masteryPage.circle);
    ctx.scale(pixelRatio,pixelRatio);ctx.lineJoin='round';ctx.lineCap='round';
    const grid=SqlMastery.grid(data.circle), columns=grid[0].length;
    const endBand=grid[0].at(-1).minAttempts;
    const end=Math.max(data.attempts,endBand*1.25);
    const points=data.samples.map(([attempt, correct, answers, event])=>{
      const {row,column}=SqlMastery.matrix(data.circle,attempt,correct,answers),cell=grid[row][column];
      const volume=(attempt-cell.minAttempts)/(cell.maxAttempts===Infinity?end-endBand:cell.maxAttempts+1-cell.minAttempts);
      const accuracy=(correct*100/answers-cell.minAccuracy)/((cell.nextAccuracy??100)-cell.minAccuracy);
      return {x:Math.max(6,Math.min(width-6,(column+volume)*width/columns)),
        y:Math.max(6,Math.min(height-6,(grid.length-row-accuracy)*height/grid.length)),event};
    });
    if(!points.length)return;
    ctx.beginPath();points.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.lineWidth=5;ctx.strokeStyle='#10202a';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#e4f2fe';ctx.stroke();
    const marker=({x,y},text,color)=>{ctx.font='bold 15px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.strokeStyle='#111c26';ctx.lineWidth=3;ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);};
    marker(points[0],'○','#e4f2fe');
    marker(points.at(-1),'◆','#fff2af');
    for(const point of points)if(point.event)marker(point,'★','#ffd568');
  }
  function masteryDetail(world,circle) {
    const data=SqlMastery.summary(world,circle), preview=SqlMastery.nextImprovement(world,circle);
    const concepts=Learning.CONCEPTS.filter(c=>c.circle===circle).map(c=>{
      const state=ProfessionLearning.readiness(world,c.id), wins=state.attempts.filter(attempt=>attempt.ok);
      const datasets=new Set(wins.map(attempt=>attempt.data)).size, forms=new Set(wins.map(attempt=>attempt.variant)).size;
      return `<li><span><b>${esc(c.title)}</b><small>${state.ready?'Ready':esc(wins.length+' of 3 correct · '+Math.min(datasets,2)+' of 2 datasets · '+Math.min(forms,2)+' of 2 structures')}</small></span>
        <button class="btn sm quiet" data-a="masterypractice" data-id="${esc(c.id)}"${ready?'':' disabled'}>Practice</button></li>`;
    }).join('');
    const accuracy=data.started?`${data.recentCorrect}/${data.recentAttempts} · ${data.accuracy.toFixed(data.accuracy%1?1:0)}%`:'No qualifying answers yet';
    const guidance=data.mastered?'Permanently mastered '+new Date(data.masteredAt).toLocaleDateString()+'.':
      data.requiredPercent===20&&!data.conceptGate?'Complete the missing concept coverage to reach 100% automatic.':
      preview?`After ${preview.answers} more correct first ${preview.answers===1?'answer':'answers'} in a row, your automatic rate could reach ${preview.automaticPercent}%.`:
        'Practice the concepts below to improve your automatic rate.';
    return `<section class="mastery-panel"><button class="btn quiet" data-a="masteryback">‹ Mastery overview</button>
      <h2>Circle ${masteryNumerals[circle]} · ${masteryTopics[circle]}</h2><dl class="mastery-stats">
      <div><dt>Qualifying attempts</dt><dd>${data.attempts}</dd></div><div><dt>Recent accuracy</dt><dd>${accuracy}</dd></div>
      <div><dt>Automatic</dt><dd>${data.automaticPercent}%</dd></div><div><dt>Available bonus</dt><dd>+${data.bonusPercent}%</dd></div></dl>
      <p>${guidance}</p>${masteryGrid(data)}<h3>Concepts · ${data.readyCount} of ${data.conceptCount} Ready</h3>
      ${data.beginner?`<p>Named columns in ${data.beginner.named} of 2 tables · every column in ${data.beginner.all} of 2 tables</p>`:''}
      <ul class="sql-concept-list">${concepts}</ul></section>`;
  }
  function masteryNavigate(d) {
    const view=$('#view'), source=masteryPage.circle;
    if(d.a==='masterycircle'&&SqlMastery.validCircle(+d.circle)){masteryPage.scroll=view.scrollTop;masteryPage.circle=+d.circle;masteryPage.cell=null;}
    if(d.a==='masterytitle'){masteryPage.scroll=view.scrollTop;masteryPage.title=true;}
    if(d.a==='masteryback'){masteryPage.circle=null;masteryPage.title=false;}
    if(d.a==='masterychart')masteryPage.chart=!masteryPage.chart;
    if(d.a==='masterycell')masteryPage.cell={row:+d.row,column:+d.col};
    render();
    if(d.a==='masteryback'){view.scrollTop=masteryPage.scroll;view.querySelector(source===null?'[data-a=masterytitle]':'[data-circle="'+source+'"]')?.focus({preventScroll:true});}
    else if(d.a==='masterycircle'||d.a==='masterytitle'){view.scrollTop=0;view.querySelector('[data-a=masteryback]')?.focus({preventScroll:true});}
    else if(d.a==='masterychart')view.querySelector('[data-a=masterychart]')?.focus({preventScroll:true});
    else if(d.a==='masterycell')view.querySelector('[data-row="'+d.row+'"][data-col="'+d.col+'"]')?.focus({preventScroll:true});
  }
  function vLedger() {
    if(boatActive()&&!S.seen['intro.cargo'])return '<section class="place"><h1>Ledger</h1></section>'+(lsub==='tasks'?trackedList():'<p>Notes from your journey will appear here.</p><button class="btn" data-a="lsub" data-s="tasks">Tasks</button>');
    let h = `<section class="place ledger-header"><h1>Ledger ${qm('ledger')}</h1></section><div class="seg ledger-tabs">${[['tasks','Tasks'], ['sandbox', 'Sandbox'], ['atlas', 'Tables'], ['grimoire', 'Lessons'], ['mastery','Mastery'], ['exams','Exam practice']].map(x => `<button data-a="lsub" data-s="${x[0]}" aria-pressed="${lsub === x[0]}">${x[1]}</button>`).join('')}</div>`;
    if(lsub==='tasks')return h+trackedList();
    if(lsub==='mastery')return h+(masteryAvailable()?(masteryPage.circle===null?masteryOverview(activeLearningWorld()):masteryDetail(activeLearningWorld(),masteryPage.circle)):'<p>Finish your opening lessons to begin independent mastery practice.</p>');
    if(lsub==='grimoire')h+=professionLedger();
    if (lsub === 'sandbox') h += `<div class="editor"><button class="btn solid" data-a="conedit" aria-expanded="${con.editing}">${con.editing?'Hide editor':'Write SQL'}</button><div class="keys tabs"><span class="lab">Try</span>${['SELECT * FROM my_skills ORDER BY value DESC', 'SELECT * FROM bestiary', 'SELECT * FROM my_bag', 'SELECT * FROM my_materials', 'SELECT * FROM recipes'].map(q => `<button data-a="conq" data-q="${esc(q)}">${q.split(' ')[3]}</button>`).join('')}<button class="btn quiet sm" data-a="conreset">Reset copy</button></div>${con.editing?'<button class="btn quiet sm" data-a="sandboxatlas">Browse tables</button>':''}<div id="con-out" role="region" aria-label="Query results">${con.res ? conHTML(con.res) : '<p class="cap2">The sandbox has a copy of the Ledger and tables about your character.</p>'}</div></div>${con.editing?kbHTML({sandbox:true,tables:World.ORDER.concat(['my_skills','bestiary','my_bag','my_materials','recipes'])},0,'Run',true):''}`;
    else if (lsub === 'atlas') h += atlasHTML();
    else if (lsub === 'exams') h += exams.ledger(examReviewTrack,examReviewPage);
    return h;
  }
  const conHTML = r => r.err ? `<div class="verdict err"><p>${esc(r.err)}</p></div>` : (r.note ? `<div class="verdict good"><p>${esc(r.note)}</p></div>` : tableHTML(r, 60));
  const bookHTML = (includeActionSlots=true) => (includeActionSlots&&combatView()?'<button class="btn solid" data-a="combatbook">Technique Book</button>':'')+Object.keys(BOOKS).filter(b=>!combatView()||!['arms','spell'].includes(b)).map(b => { const B = BOOKS[b], mine = PAGES.filter(p => p.book === b); return `<details class="lesson book"><summary><span>${B.name} <small>${mine.filter(p => owned(p.id)).length} / ${mine.length}</small></span></summary><div class="lb"><p class="cap2">${esc(B.what)}.</p><ul class="pglist">${mine.map(p => `<li class="${owned(p.id) ? 'has' : ''}${p.rare ? ' rare' : ''}"><b>${owned(p.id) || !p.rare ? esc(p.name) : 'Unknown page'}</b><small>${CIRCLE[p.c]} Circle${p.rare ? ' · rare' : ''}</small><span>${owned(p.id) ? (p.note || 'In your book') : S.scr[p.id] ? 'The scroll is in your bag' : esc(p.src)}</span></li>`).join('')}</ul></div></details>`; }).join('');
  /* ---------- how you look: body, hair, beard, head gear, clothes and dye; armour and weapon come from what you wear ---------- */
  const HAIRS = ['Short and neat', 'Shaggy', 'Long', 'Ponytail', 'Cropped', 'Curly', 'Long and straight', 'One braid', 'Wavy', 'Short crop', 'Bun', 'Two braids'];
  const HAIRC = [['#1a1412', '#5c4a3e'], ['#2e1c10', '#8f5e34'], ['#3c1608', '#c4602c'], ['#5c4418', '#ecd08a'], ['#3e3e3e', '#cfcfcf'], ['#8c8c8c', '#ffffff'], ['#4a2c14', '#bc8c56']], HAIRCN = ['Black', 'Brown', 'Auburn', 'Blond', 'Grey', 'White', 'Light brown'];
  function maybeDye(chance) {
    return rnd() < chance ? pick(SPECIAL).id : null;
  }

  function dyeActions(id, action, label) {
    return `<button class="btn solid" data-a="${action}" data-k="${id}">${label}</button>`;
  }

  function pickupDye(id) {
    if (!spec(id)) return;
    const bag = S.dyes ||= {};
    bag[id] = Math.min(Number.MAX_SAFE_INTEGER, dyeCount(bag[id]) + 1);
  }

  function useDye(id, target) {
    const dye = spec(id);
    if (!dye || !S.dyes?.[id] || staleDevice()) return;
    if (target !== 'dye' && (target !== 'wglow' || dye.k !== 'glow')) return;
    const appearance = myLook();
    if (appearance[target] === id) return toast('You are already using that dye.');
    appearance[target] = id;
    if (--S.dyes[id] === 0) delete S.dyes[id];
    save();
    closeSheet();
    render();
    renderHud();
  }
  const DYES = [null, '#b23a2e', '#3a5aa8', '#3e7a40', '#6a3e8a', '#3c3c40', '#7a5232', '#c89a3a', '#2a3a6a'];
  // where each of the eight old heroes lands: [hair, colour, beard, hat]
  const LOOKAPP = { warrior: [[0, 1, -1, -1], [7, 3, -1, -1]], thief: [[1, 0, 5, 3], [6, 0, -1, -1]], mage: [[2, 5, 1, 4], [8, 0, -1, -1]], crafter: [[-1, 1, 0, -1], [6, 2, -1, -1]] };
  function look0() { const lk = S.look != null ? S.look : 0, d = (LOOKAPP[S.path] || LOOKAPP.warrior)[lk % 2]; return { body: lk % 2, build:0,skin: 1, hair: d[0], hc: d[1], beard: d[2], hat: d[3], wear: S.path === 'mage' ? 1 : 0, dye: S.path === 'mage' ? (lk % 2 ? 4 : 2) : 0 }; }
  const myLook=()=>S.app=ActorRig.normalizeLook(S.app,look0());
  const WPN = { swords: [0, 1, 1, 2], fencing: [14, 15, 0, 1], archery: [25, 26, 26, 27], magery: [9, 8, 10, 12] }, SHD = [20, 22, 21, 21];
  function appNow(armorId=S?.eq?.armor) {
    if (!S || !S.path) return null; const L = myLook(), arm = itemById(armorId), held = itemById(S.eq.weapon), wp = held?.fieldTool ? null : held, sh = itemById(S.eq.shield), hd = itemById(S.eq.head), hn = itemById(S.eq.hands),ft=itemById(S.eq.feet),cl=itemById(S.eq.cloak),ri=itemById(S.eq.ring),ch=itemById(S.eq.charm),re=itemById(S.eq.relic);
    const armorName=arm?.equipment?.baseName||arm?.name||'',outfit = arm ? (/Robe/.test(armorName)?1:/Leather/.test(armorName) ? 2 : /Chain/.test(armorName) ? 3 : 4) : L.wear, g = it => GRADE[it.equipment?.baseRarity||it.rarity] || 0;
    const metal = arm ? [null, null, '#b8c8dc', '#d8b048', '#e0b84a'][RAR.indexOf(arm.rarity)] : null, sp = typeof L.dye === 'string' ? spec(L.dye) : null;
    let wi = -1, wk = '', st = 'swing';
    if (wp) { const V = wp.v != null && WV.find(x => x.v === wp.v); if (V) { wi = V.v; wk = V.k; st = V.s; } else { const ix = (WN[wp.w] || []).findIndex(n => wp.name.indexOf(n) >= 0); wi = (WPN[wp.w] || WPN.swords)[Math.min(3, ix < 0 ? g(wp) : ix)]; wk = wp.w === 'magery' ? 'staff' : wp.w === 'archery' ? 'bow' : wi === 2 ? 'long' : wi === 14 || wi === 15 ? 'dagger' : 'sword'; st = wp.w === 'magery' ? 'cast' : wp.w === 'swords' ? 'swing' : 'thrust'; } }
    const wg = L.wglow && spec(L.wglow), hat = hd ? HATK(hd.name) : -1;
    return { combo: L.body * 5 + outfit + 1, build:L.build,armorGear:/Knight/.test(armorName)?'armor-knights-plate':null,skin: L.skin ?? 1, skinTone:PaintedCharacterView.skinTone(L.skinTone,L.skin), cloth: (cl?.farmViolet||arm?.farmViolet)?'#8657b3':sp ? sp.base : DYES[L.dye] || null, fx: sp && sp.k ? { k: sp.k, c: sp.c || null, soft: sp.soft || 0 } : null, metal,armorMaterial:EquipmentRules.materialOf(arm),headMaterial:EquipmentRules.materialOf(hd),handMaterial:EquipmentRules.materialOf(hn),footMaterial:EquipmentRules.materialOf(ft),cloakMaterial:EquipmentRules.materialOf(cl||re),gear:PaintedGear.resolve({weapon:wp,shield:sh,head:hd,hands:hn,feet:ft,cloak:cl,ring:ri,charm:ch,relic:re,wpn:wi,hat}),weaponMaterial:EquipmentRules.materialOf(wp),shieldMaterial:EquipmentRules.materialOf(sh),hc: HAIRC[L.hc] || HAIRC[1], hair:L.body?9:5,beard:-1,hairstyle:PaintedTwoBody.hairstyle(L.body,L.hairstyle),hat,
      wpn: wi, wkind: wk, style: st, glow: wg ? wg.c || '#e0d8ff' : wp?.equipment?.enchantment?({embers:'#e89143',power:'#83b8dd',slaying:'#d2d8c2',focus:'#b49bd4',precision:'#a8b77c'}[wp.equipment.enchantment.id]||null):null, shield: sh ? (sh.off != null ? sh.off : SHD[Math.min(3, g(sh))]) : -1, gl: hn && /Thief/.test(hn.name) ? 1 : 0 };
  }
  let APPK = '', APPV = null; const app = () => { const a = appNow(), k = JSON.stringify(a); if (k !== APPK) { APPK = k; APPV = a; } return APPV; };
  const dollHTML = () => ART && ArtData.body ? `<section class="sec dollsec"><canvas id="doll" width="300" height="450" aria-label="Your character"></canvas></section>` : '';
  const paintDoll = () => setTimeout(() => { const cv = $('#doll'); if (cv && sceneUp) Scene.drawDoll(cv, app()); }, 0);
  const modeName = m => ({up:'↑ Raise',down:'↓ Lower',lock:'Locked'})[m];
  const SKILL_GROUPS = [
    ['Combat',['swords','fencing','archery','tactics','parrying','anatomy','healing']],
    ['Magic',['magery','eval','meditation','resisting']],
    ['Crafting & Gathering',['smith','alchemy','carpentry','inscription','fishing','farming','harvesting','taming']],
    ['Thievery',['hiding','stealth','stealing','lockpicking']],
  ];
  const STAT_ROWS = [
    ['str','Strength','Strength sets maximum health and physical power.'],
    ['dex','Dexterity','Dexterity supplies stamina for maneuvers.'],
    ['int','Intelligence','Intelligence supplies mana.'],
  ];
  function progressRow(id,name,stat=false) {
    const value=(stat?S.attr:S.sk)[id]||0;
    return '<li><button class="progress-summary" data-a="progressdetail" data-id="'+id+'" data-stat="'+(stat?1:0)+'"><span>'+esc(name)+'</span><span>'+value+'</span></button></li>';
  }
  function progressDetail(id,stat,reclaim='') {
    const row=(stat?STAT_ROWS:RPG).find(entry=>entry[0]===id), p=progressionView();
    if (!row || !p?.ok) return;
    const value=(stat?S.attr:S.sk)[id]||0, cap=stat?p.stat.ceiling:p.skill.caps[id];
    const earned=!stat&&p.skill.scrollCaps[id];
    const potential=earned?'<p>Scroll ceiling '+earned+' · level ceiling '+p.skill.levelCeiling+'</p>':'';
    const limit=reclaim?value-(stat?10:0):Math.min(cap-value,stat?p.stat.unspent:p.skill.unspent);
    sheet('<h2>'+esc(row[1])+'</h2><p>'+value+' / '+cap+'</p>'+potential+'<p>'+esc(row[2])+'</p>'+
      '<label>Points <input id="progress-count" type="number" inputmode="numeric" min="1" max="'+Math.max(0,limit)+'" value="1"></label>'+
      '<button class="btn solid" '+(limit<1?'disabled ':'')+'data-a="progressadjust" data-id="'+id+'" data-stat="'+(stat?1:0)+'" data-reclaim="'+esc(reclaim)+'">'+(reclaim?'Reclaim':'Invest')+'</button>');
  }
  function attributePanel() {
    return `<section class="sec progress-panel"><h2>Attributes <small>${Progression.statTotal(S)} / ${progressionView()?.stat?.entitlement||225}</small></h2><ul class="skills progress-list">${STAT_ROWS.map(([id,name])=>progressRow(id,name,true)).join('')}</ul></section>`;
  }
  function soundSettingsHTML() {
    const prefs = Sound.pref();
    const rows = [['mu', 'Music'], ['fx', 'Effects']].map(([channel, label]) => {
      const volume = prefs[channel + 'Volume'];
      return `<div class="sound-control">
        <button class="btn sm quiet" data-a="snd" data-k="${channel}" aria-label="${label}" aria-pressed="${!!prefs[channel]}">${label}: ${prefs[channel] ? 'on' : 'off'}</button>
        <input type="range" data-sound-volume="${channel}" min="0" max="100" value="${volume}" aria-label="${label} volume" aria-valuetext="${volume}%">
        <span aria-hidden="true">${volume}%</span>
      </div>`;
    });
    return `<section class="sec"><h2>Sound</h2>${rows.join('')}</section>`;
  }
  function weightSettingsHTML() {
    const selected = weightPrefs.current();
    const choice = (id,label) => `<button type="button" class="btn sm ${selected===id?'solid':'quiet'}"
      data-a="weightunits" data-k="${id}" aria-pressed="${selected===id}">${label}</button>`;
    return '<section class="sec"><h2>Weight units</h2><div class="row" role="group" aria-label="Weight units">'+
      choice('imperial','Pounds and ounces')+choice('metric','Grams and kilograms')+'</div></section>';
  }
  function characterSettingsHTML() {
    const revealRows = Object.entries(revealControls).map(([key, control]) => {
      const value = revealPrefs[key], display = value + control.unit;
      return `<div class="sound-control"><label for="reveal-${key}">${control.label}</label>
        <input id="reveal-${key}" type="range" data-reveal="${key}" min="${control.min}" max="${control.max}" value="${value}" aria-valuetext="${display}">
        <span aria-hidden="true">${display}</span></div>`;
    }).join('');
    if(PracticeBoot.active)return `<section id="character-settings"><h2>Character settings</h2>${weightSettingsHTML()}${soundSettingsHTML()}<section class="sec"><h2>Character visibility</h2><p>Adjust how much of an obstruction fades when it covers you.</p>${revealRows}</section></section>`;
    return `<section id="character-settings"><h2>Character settings</h2><p>${esc(rankName())}</p>${savePanel()}${Offline.html()}
      <div class="character-return"><p class="eyebrow">World ${A.world+1} · ${isMain()?'Main character':'Supporting character'}</p><button class="btn solid" data-a="${boatActive()?'boatmenu':'reset'}">Return to characters</button></div>
      ${weightSettingsHTML()}
      ${soundSettingsHTML()}
      <section class="sec"><h2>Character visibility</h2><p>Adjust how much of an obstruction fades when it covers you.</p>${revealRows}</section>
      <details class="sec"><summary>Frame timing</summary>
        <p>Record up to 3,600 frames while you play. Return here to copy the report.</p>
        <button class="btn sm quiet" data-a="${Scene.frameCaptureActive()?'copyframes':'recordframes'}">${Scene.frameCaptureActive()?'Stop and copy report':'Start recording'}</button>
        <textarea id="frame-report" hidden readonly aria-label="Frame timing report"></textarea>
      </details>
      <section class="sec"><h2>Save codes</h2><button class="btn sm quiet" data-a="export">Save code</button></section>
      </section>`;
  }
  const menuDetails = (title,body) => `<details class="lesson menu-disclosure"><summary>${esc(title)}</summary><div class="lb">${body}</div></details>`;
  function vHero() {
    const acc = S.stats.q ? Math.round(100*S.stats.ok/S.stats.q) : 0, weapon = armsSkill();
    const tabs = `<div class="skill-screen-tabs compact-tabs" role="group" aria-label="Character views">${DevelopmentPresentation.tabs.map(label=>[label.toLowerCase(),label]).map(([id,label])=>`<button data-a="skilltab" data-id="${id}" aria-pressed="${id===skillTab}">${label}</button>`).join('')}</div>`;
    const heading = '<h1 class="vh">Skills</h1><button class="btn quiet" data-a="progression">Character development</button>'+
      '<p class="cap2">Household SQL title · '+esc(SqlMastery.title(activeLearningWorld()).current)+'</p>'+tabs;
    if (skillTab==='attributes') return heading+attributePanel()+
      '<button class="btn solid" data-a="pointmode" data-id="stats">Allocate attributes</button>';
    if (skillTab==='techniques') return heading+techniqueBookHTML()+rankedDojoRanks()+menuDetails('Crafting and covert books',bookHTML(false)+djTokens());
    if (skillTab==='stats') {
      const combat = `<div class="kv"><span>Weapon discipline</span><span>${rpgName(weapon)}</span><span>Damage with it</span><span>+${dmgPct(weapon)}%</span><span>Defence</span><span>${Math.min(60,bonus('def'))}%</span><span>Gold bonus</span><span>+${bonus('gold')}%</span><span>XP bonus from gear</span><span>+${Math.min(10,learnPct()/4)}%</span><span>Luck (streak ${S.streak})</span><span>+${luck()}%</span></div>`;
      const record = `<div class="kv"><span>Queries run</span><span>${S.stats.q}</span><span>Correct</span><span>${S.stats.ok} (${acc}%)</span><span>Exercises</span><span>${Object.keys(S.done).length} / ${CONTRACTS.length}</span><span>Marks</span><span>${Object.keys(S.boss).length} / 8</span><span>Journal pages</span><span>${Object.keys(S.jr).length} / 8</span><span>Creatures</span><span>${S.stats.kills}</span><span>Thefts</span><span>${S.stats.steals}</span><span>Dungeon chests</span><span>${S.stats.dungeons}</span><span>Times fallen</span><span>${S.stats.falls}</span><span>Best streak</span><span>${S.best}</span></div>`;
      const horse = S.horse?.owned ? `<button class="btn solid" data-a="mounttoggle">${mounted()?'Dismount':'Mount horse'}</button>` : `<p>Stablekeepers sell riding horses for ${Mounts.PRICE} gold.</p>`;
      return heading+menuDetails('Combat stats',combat)+menuDetails('Record',record)+(S.horse?.owned?horse:menuDetails('Horse',horse));
    }
    const skillGroups = SKILL_GROUPS.map(([label,ids])=>`<section class="skill-category"><h3>${esc(label)}</h3><ul class="skills progress-list">${ids.map(id=>progressRow(id,rpgName(id))).join('')}</ul></section>`).join('');
    const training = scrollsHTML();
    const sqlSkills = SKILLS.map(skill => {
      const value = S.skills[skill.id]?.v || 0;
      return `<details class="lesson"><summary>${esc(skill.name)} <small>${value.toFixed(1)}${rusty(skill.id)?' · rusty':''}</small></summary><div class="lb"><p>${esc(skill.what)}</p></div></details>`;
    }).join('');
    const commands = cmdSet(), learned = Object.keys(CMDS).filter(k => commands[k]===2).length;
    const commandList = `<ul class="skills">${Object.keys(CMDS).map(k=>`<li><span class="nm"><b>${commands[k]?esc(cmdTitle(k)):'?'}</b></span><span class="val">${commands[k]===2?'✓':commands[k]?'Taught':''}</span></li>`).join('')}</ul>`;
    return heading+`<section class="skills-overview" aria-label="Skill points"><header class="skills-overview-heading"><h2>Skill points <small>${total()} / ${progressionView()?.skill.entitlement||CAP} · ${progressionView()?.skill.unspent||0} unspent</small></h2></header><div class="skill-categories">${skillGroups}</div></section>`+
      (training?menuDetails('Training items',training):'')+menuDetails('SQL skills',sqlSkills)+menuDetails(`Commands learned · ${learned} / ${Object.keys(CMDS).length}`,commandList);
  }
  const bagSlotName = slot => slot[0].toUpperCase() + slot.slice(1);
  function bagSlotContents(slot) {
    if (!SLOTS.includes(slot)) return;
    const choices = bagGear().filter(item => item.slot === slot && S.eq[slot] !== item.id);
    sheet(`<h2>${esc(bagSlotName(slot))}</h2>${choices.length ? `<div class="grid bag-slot-choices">${choices.map(bagItemButton).join('')}</div>` : '<p>No spare gear for this slot.</p>'}`);
  }
  function bagItemButton(it) {
    return `<button class="cell rar-${it.rarity}" data-a="item" data-id="${esc(it.id)}"${it.trophy ? '' : ' data-equip-drag="'+it.slot+'"'} aria-label="${esc(it.name)}" title="${esc(it.name)}">${itemIcon(it)}</button>`;
  }
  function openEquipmentItem(id) {
    const item=gearById(id);
    if(!item)return;
    if(item.advancement)return advancementItemSheet(item);
    if(item.fieldTool)return fieldToolDetail(item);
    if(item.trophy)return sheet(lootHTML(item),{layout:'inventory',title:item.name});
    const worn=S.eq[item.slot]===item.id;
    if(!worn&&item.slot==='armor'&&ReidLessons.hasEquippedRod(S))Scene.prepareFishingAppearance(appNow(item.id));
    const swap=worn&&tab==='bag'&&bagGear().some(piece=>piece.slot===item.slot&&piece.id!==item.id);
    const equip=worn?`<button class="btn sm" data-a="unequip" data-s="${item.slot}" data-id="${esc(item.id)}">Take off</button>`:
      `<button class="btn sm solid" data-a="equip" data-id="${esc(item.id)}">${GearScreen.equipSymbol} ${item.slot==='weapon'?'Equip':'Wear'}</button>`;
    const fishing=item.fishingTool?'<button class="btn quiet" data-a="fishlocker" data-id="rigs" data-item="' + esc(item.id) + '">Tackle and catch records</button>':'';
    const canInsure=!item.unique&&!item.bless&&!item.fishingTool;
    const protection=canInsure?`<div class="gear-protection">
        <button class="btn sm quiet" data-a="insure" data-id="${esc(item.id)}">${item.ins?'Stop insuring':`Insure <span>${coin(insFee(item))}<span class="vh"> gold</span></span>`}</button>
        ${helpButton('insurancehelp',item.id,'How insurance works')}
      </div>`:'';
    const secondary=(swap?`<button class="btn sm solid" data-a="bagslot" data-k="${item.slot}">Swap</button>`:'')+
      (canInsure&&S.blessd?`<button class="btn sm quiet" data-a="bless" data-id="${esc(item.id)}">Bless</button>`:'');
    const weight=piece=>menuWeight(gearMassRef(piece),1,true);
    sheet(`${lootHTML(item,{weight,showName:false})}<div class="gear-report-actions">
      <div class="gear-use-actions">${equip}${protection}</div>${secondary}
      </div>${fishing}${GearScreen.details(item)}`,
      {layout:'report',title:item.name});
  }
  function bagStack(name, icon, count, action, key) {
    const qty = count == null ? '' : `, ${count}`;
    return `<button class="cell" data-a="${action}" data-k="${esc(key)}" aria-label="${esc(name+qty)}" title="${esc(name)}">${ico(icon,count)}</button>`;
  }
  function bagDocument(name, description, action='', label='', key='') {
    sheet(`<h2>${esc(name)}</h2>${description}<div class="row end">
      ${action?`<button class="btn solid" data-a="${action}" data-k="${esc(key)}">${esc(label)}</button>`:''}
      <button class="btn quiet" data-a="closesheet">Done</button></div>`);
  }
  const fieldBookIcons={creatures:'book_arms',plants:'book_craft',fishing:'book_spell'};
  const fieldPageName=leaf=>leaf.read?leaf.entry.name+' · field page':'Sealed field page';
  const atlasName='Grand Atlas of Brasswake';
  const professionRoutes=ProfessionMenuNavigation.create();
  const professionAdapters=new Map();
  registerFishingKit();
  function registerProfessionKit(kitId, adapter) {
    professionAdapters.set(kitId,adapter);
  }
  function professionContext(kitId) {
    return {actor:S,worldId:A.world,farm:farmState(),kitId};
  }
  function professionBagSlots() {
    return Object.keys(ProfessionKitView.kits).map(id=>{
      const {tier}=ProfessionInventory.view(S,A.world,id);
      const icons={fishing:'rod',field:'herbbundle',taming:'hide'};
      const iconHTML=icons[id]?ico(icons[id]):workshopKitArt(id,tier||1);
      return {id,tier,iconHTML};
    });
  }
  function openProfessionKit(kitId, returnTo) {
    if(!Object.hasOwn(ProfessionKitView.kits,kitId)||F||Q||DU||S.deathPending)return;
    const previous=tab==='profession'?'world':tab;
    const control=document.activeElement;
    const view=ProfessionMenuNavigation.capture($('#view'),control);
    if(previous==='bag')view.focusKey='kit-'+kitId;
    professionRoutes.begin(S,A.world,{tab:previous,view,returnTo},kitId);
    closeSheet();
    tab='profession';
    renderProfessionKit();
  }
  function vProfessionKit() {
    const route=professionRoutes.current(S,A.world);
    if(!route)return '';
    const kit=ProfessionKitView.kits[route.kitId];
    const context=professionContext(route.kitId);
    const tier=ProfessionInventory.view(S,A.world,route.kitId).tier;
    const model=tier?{...professionAdapters.get(route.kitId)?.getKitView(route.kitId,context)}:{};
    if(model.setup&&!Array.isArray(model.setup))model.setup=[model.setup];
    if(tier&&kit.book){
      const pages=FieldJournal.leaves(S).filter(row=>!row.read&&row.book===kit.book[0]);
      if(pages.length)model.groups=[...(model.groups||[]),{id:'pages',label:'Loose pages',items:pages.map(row=>({
        id:'leaf-'+row.code,name:row.entry.name+' · Loose page',iconHTML:ico('scroll'),
        description:'A page for '+FieldJournal.books[row.book]+'.',
        actions:[{id:'bind-page',label:'Add to Book',ref:row.code,reason:FieldJournal.owned(context.farm,row.book)?'':'Find a bookseller for this title.'}]
      }))}];
    }
    const book=tier&&kit.book && {
      owned:FieldJournal.owned(context.farm,kit.book[0]),
      freeEntryId:route.kitId==='taming'&&FieldJournal.canOpen(context.farm,S,'creatures',FieldJournal.dockCat)?FieldJournal.dockCat:undefined,
      price:FieldJournal.price,
      ...model.book
    };
    return '<div class="profession-kit profession-header"><button type="button" class="btn quiet profession-back" data-a="professionback">Back</button><h2>'+
      esc(kit.name)+'</h2></div>'+ProfessionKitView.renderKit({...model,id:route.kitId,tier,book},route);
  }
  function renderProfessionKit(view) {
    render();
    ProfessionMenuNavigation.restore($('#view'),view);
  }
  function closeProfessionKit() {
    const origin=professionRoutes.current(S,A.world)&&professionRoutes.origin();
    professionRoutes.clear();
    tab=origin?.tab||'world';
    closeSheet();
    render();
    origin?.returnTo?.();
    if(tab==='bag')ProfessionMenuNavigation.restore($('#view'),origin?.view);
    else if(tab==='world' && $('#sheet').hidden)$('#nav [data-t="bag"]')?.focus({preventScroll:true});
  }
  function changeProfessionRoute(kind,id) {
    const route=tab==='profession'&&professionRoutes.current(S,A.world);
    if(!route)return;
    if(kind==='tab'){
      route.tabId=id;
      route.itemId=undefined;
      return renderProfessionKit({focusKey:'tab-'+id});
    }
    const view=ProfessionMenuNavigation.capture($('#view'),document.activeElement);
    view.focusKey='item-'+id;
    professionRoutes.push(S,A.world,{itemId:id},view);
    renderProfessionKit();
  }
  async function runProfessionAction({op,ref,focusKey}) {
    const route=tab==='profession'&&professionRoutes.current(S,A.world);
    const dispatch=route&&professionAdapters.get(route.kitId)?.act;
    if(!dispatch)return;
    const actor=S,world=A.world,view=ProfessionMenuNavigation.capture($('#view'),document.activeElement);
    view.focusKey=focusKey;
    if(op==='bind-page'){
      const result=farmCommit(()=>ProfessionInventory.bindPage(professionContext(route.kitId),route.kitId,{store:'fieldLeaves',id:ref}).ok);
      if(result!==true)return toast(result||'This page cannot be added.');
      toast('Page added to '+FieldJournal.books[FieldJournal.leaf(ref).book]+'.');
      return ACT.professionback();
    }
    await dispatch({id:op,ref},professionContext(route.kitId));
    if(tab==='profession'&&S===actor&&A.world===world&&professionRoutes.current(actor,world)===route)
      renderProfessionKit(view);
  }

  function vBag() {
    const order = it => -RAR.indexOf(it.rarity) * 100 - Object.values(it.stats).reduce((a, b) => a + b, 0);
    const spare = bagGear().filter(it => S.eq[it.slot] !== it.id).sort((a,b) => order(a)-order(b));
    const worn = slot => {
      const it = gearById(S.eq[slot]), label = bagSlotName(slot);
      const accessible = it ? `${label}: ${it.name}, equipped` : `${label}: Empty`;
      return `<button class="cell ${it ? 'rar-'+it.rarity : 'empty'}" data-gear-slot="${slot}"${it ? ' data-equip-drag="'+slot+'" data-worn-drag' : ''} data-a="${it ? 'item' : 'bagslot'}" ${it ? 'data-id="'+esc(it.id)+'"' : 'data-k="'+slot+'"'} aria-label="${esc(accessible)}" title="${esc(accessible)}">${it ? itemIcon(it) : ''}<em>${label}</em></button>`;
    };
    const scrolls = Object.keys(S.scr).filter(id => S.scr[id] > 0 && pageById(id));
    const supplies = [
      bagStack('Bandages','bandage',S.bandages||0,'supplyinfo','bandages'),
      bagStack('Healing Draught','draught',S.tonics||0,'supply','tonic'),
      ...Object.entries(FOOD).filter(([key]) => foodN(key)>0).map(([key,[name,,icon]]) => bagStack(name,icon,foodN(key),'supply',key)),
      bagStack('Hint Keys','hintkey',S.hints,'supplyinfo','keys'),
      bagStack('Brass Sigils','sigil',have('sigil'),'supplyinfo','sigils'),
    ];
    const materials = [
      ...(have('hide') ? [bagStack('Hides','pelt',have('hide'),'supplyinfo','hides')] : []),
      ...[1,2,3,4,5,6,7,8].filter(have).map(k => bagStack(MATS[k],'mat'+k,have(k),'supplyinfo',k)),
    ];
    Estates.normalizeDeeds(S);
    const deeds = (S.deeds || []).flatMap(d => {
      if(!d?.uid)return [];
      const blueprint=Estates.plan(d.blueprint);
      const name=blueprint?blueprintName(blueprint)+' blueprint':
        HOUSES[d.shape]&&HMAT[d.mat]&&HMAT[d.mat][0]+' '+lc(HOUSES[d.shape][0]);
      return name?[bagStack(name,'deed',null,'bagdeed',d.uid)]:[];
    });
    const dyes = SPECIAL.filter(d => S.dyes?.[d.id]).map(d => bagStack(d.n+' dye','dye-'+d.id,S.dyes[d.id],'bagdye',d.id));
    const gear = spare.filter(item=>!item.trophy).map(bagItemButton);
    const trophies = spare.filter(item=>item.trophy).map(bagItemButton);
    const collections = [bagStack('Named rare collection','trophy',null,'bagrares','')];
    const furnishings = Object.entries(S.houseGoods||{}).flatMap(([key,count])=>{
      const row=HousingFurnishings.catalogItem(key);
      return row?[bagStack(row.name,row.icon,count,'baghousegood',key)]:[];
    });
    if (Object.values(S.huntFinds || {}).some(Boolean))
      collections.push(bagStack('Dungeon finds','sealstamp',null,'bagfinds',''));
    const group = (name, contents) => contents.length
      ? `<section class="grid bag-items" aria-label="${name}">${contents.join('')}</section>` : '';
    const fieldGoods=farmScreen.bagStacks().map(({key,count,name,icon})=>bagStack(name,icon,count,'farmgood',key));
    const fieldPages=FieldJournal.leaves(S).filter(leaf=>!leaf.read).map(leaf=>bagStack(fieldPageName(leaf),'scroll',null,'farmfieldleaf',leaf.code));
    const charts=CMap.ownedRegions().map(r=>bagStack(region(r).name+' map','map2',null,'bagregionalmap',r));
    const atlas=CMap.atlasCustody();
    if(atlas&&!atlas.home)charts.push(bagStack(atlasName,'map2',null,'baggrandatlas',''));
    const recovery=HousingFurnishings.recovery(houseWorld()).some(piece=>HousingFurnishings.editableBy(piece,S.uid));
    paintDoll();
    return `<div class="bag-layout profession-bag"><section class="sec bag-worn"><h2>Worn gear</h2><div class="bag-paperdoll">
      <div class="doll worn-primary">${['weapon','shield','head','armor'].map(worn).join('')}</div>
      ${dollHTML()}
      <div class="doll worn-secondary">${['hands','feet','cloak'].map(worn).join('')}</div>
      <div class="doll worn-accessories">${['ring','charm','relic'].map(worn).join('')}</div>
      </div></section><div class="bag-inventory">
      <section class="place bag-heading"><div><h1 tabindex="-1" data-profession-focus>Bag</h1><p class="cap2">${S.inv.length} of 60 gear slots</p></div><p class="bag-gold"><span class="coin"></span><strong>${S.gold}</strong> gold</p></section>
      ${recovery?'<div class="row"><button class="btn sm" data-a="householdrecovery">Household recovery</button></div>':''}
      ${atlas?.home?`<p class="cap2" data-atlas-custody>${atlasName} · Installed at ${esc(atlas.home.name)}</p>`:''}
      ${group('Spare equipment',gear)}
      ${group('Furnishings',furnishings)}
      ${group('Other items',[
        ...supplies,...scrolls.map(id=>bagStack(pageById(id).name,'scroll',S.scr[id],'scrollinfo',id)),
        ...fieldGoods,...fieldPages,...charts,...materials,...dyes,...deeds,...trophies,...collections
      ])}
      ${ProfessionKitView.renderBagSlots(professionBagSlots())}
      </div></div>`;
  }

  /* ---------- sound: what plays where (see src/audio.js) ---------- */
  function soundUp() {
    Sound.init(() => {
      if (!$('#title').hidden) return { title: true };
      if (!sceneUp || !S || !S.path) return null;
      const c = Scene.musicContext(); if (!c) return null;
      const pursuingBoss = Scene.find(e=>!e.dead && !e.dying && e.combat?.config?.boss &&
        e.combat.phase === 'chase' && e.combat.hp > 0);
      c.boss = !!(F?.boss && !F.over || pursuingBoss);
      c.fight = c.boss || !!(F?.act === 'fight' && !F.over);
      const talking = !$('#say').hidden || (!$('#sheet').hidden && !!$('#sheet .shop-head, #sheet .merchant-conversation'));
      if (PK || WH || BJ || (talking && CE && CE.kind === 'casino')) c.venue = 'cards';
      else if (talking && CE && CE.kind === 'tavern') c.venue = 'tavern';
      return c;
    });
    const g = Engine.grade; Engine.grade = (t, q) => { const r = g(t, q); if (r && !r.err && r.grade) Sound.sfx(r.grade); return r; };
    const X = Scene.FX, sw = X.swing;
    X.swing = (a, b, kind, style) => {
      if (a === 'me') { if (kind === 'hit') kind = armsSkill(); if (kind === 'spell' && !style) style = Effects.spell(DU ? DU.c || DU.r : F && F.page ? F.page.c : 1, F && F.page && F.page.rare); }
      else if (kind === 'hit') { const family = Effects.creature(a && a.name); if(a && a.inst && a.inst.dungeon && a.inst.role==='caster'){kind='spell';style=Effects.spell(a.r || 6);} else if (family === 'spirit' || family === 'dragon') { kind = 'spell'; style = Effects.spell(family === 'dragon' ? 5 : a.r || 6); } else if (family === 'bow') kind = 'archery'; }
      return sw(a, b, kind, style);
    };
    for (const k of Object.keys(ACT).filter(k => /^(buy|sell)|^(bdep|bwd)$/.test(k))) { const fn = ACT[k]; ACT[k] = (...args) => { const gold = S.gold, result = fn(...args); if (S.gold !== gold) Sound.sfx('coins'); return result; }; }
    document.addEventListener('click', e => {
      const button = e.target.closest?.('.btn');
      if (button) Sound.buttonClick(button);
    }, true);
  }


  let pendingSale=null;
  function saleVendor(vendor=CE) {
    return tab==='world'&&!Q&&!F&&!DU&&sceneUp&&vendor&&['stallkeep','peddler'].includes(vendor.kind)&&Scene.find(e=>e===vendor)&&Number.isFinite(Scene.debug().interactionDistance(vendor)) ? vendor : null;
  }
  function saleChoices() {
    pendingSale=null;
    const vendor=saleVendor();if(!vendor)return toast('Visit a stallkeeper or travelling trader to sell goods.');
    const worn=new Set(Object.values(S.eq)),items=S.inv.filter(it=>!it.unique&&!worn.has(it.id)),hides=have('hide'),scrolls=Object.keys(S.scr).filter(id=>S.scr[id]>0&&owned(id)).map(pageById);
    const products=[
      ...items.map(it=>({art:itemIcon(it),name:it.name,price:worth(it),id:it.id})),
      ...scrolls.map(p=>({art:ico('scroll'),name:p.name+' scroll',price:20*p.c,id:'scroll:'+p.id})),
      ...(hides?[{art:ico('pelt'),name:'Hides ×'+hides,price:hides*3,id:'hides'}]:[])
    ];
    const rows=products.map(p=>({name:p.name,iconHTML:p.art,price:merchantPrice(p.price),
      command:{action:'sellpick',data:{id:p.id}}}));
    sheet(`${merchantTabs('sell',true)}${InventoryPresentation.merchantRows(rows,{label:'Goods to sell',emptyText:'No goods to sell.'})}
      ${items.some(it=>it.rarity==='common')?'<button class="btn quiet" data-a="sellallcommon">Review all unworn common gear</button>':''}`,
      {layout:'merchant',title:vendor.name});
  }
  function previewCommonSale(id) {
    const vendor=saleVendor();if(!vendor)return toast('Visit a stallkeeper or travelling trader to sell goods.');
    const worn=new Set(Object.values(S.eq)),items=S.inv.filter(it=>!it.unique&&!worn.has(it.id)&&(id?it.id===id:it.rarity==='common')),hides=id==='hides'?have('hide'):0,scroll=id?.startsWith('scroll:')?pageById(id.slice(7)):null;
    if(scroll&&(!owned(scroll.id)||!S.scr[scroll.id]))return saleChoices();
    if(!items.length&&!hides&&!scroll)return saleChoices();
    const lines=commonSaleLines(items,hides,scroll),quote=BoatCharters.batchQuote(S,A.world,lines);
    if(!quote)return saleChoices();
    pendingSale={owner:S,world:A.world,vendor,ids:items.map(it=>it.id),hides,scroll:scroll?.id,quote};
    const total=lines.some(line=>line.source)?charterSaleText(quote):'Total: '+quote.net+' gold.';
    sheet(`<h2>Review this sale</h2><p>You are selling to ${esc(vendor.name)}. Only the goods listed below will be sold.</p><ul class="tale plain">${items.map(it=>`<li>${esc(it.name)} · ${worth(it)} gold${id ? GearScreen.summary(it) : ''}</li>`).join('')}${hides?`<li>Hides ×${hides} · ${hides*3} gold</li>`:''}${scroll?`<li>${esc(scroll.name)} scroll ×1 · ${20*scroll.c} gold</li>`:''}</ul><p>${total}</p><button class="btn solid" data-a="sellconfirm">Sell for ${quote.net} gold</button><button class="btn quiet" data-a="sellcommon">Choose different goods</button><button class="btn quiet" data-a="closesheet">Keep my items</button>`);
  }
  function commonSaleLines(items,hides,scroll) {
    const lines=items.map(item=>({id:'gear:'+item.id,gold:worth(item),source:item.charter}));
    if(hides)lines.push({gold:hides*3});
    if(scroll){
      const lots=BoatCharters.scrollLots(S,A.world,scroll.id);
      const lot=lots.length>=S.scr[scroll.id]?lots[0]:null;
      lines.push({id:lot&&'scroll:'+lot.id,gold:20*scroll.c,source:lot?.source});
    }
    return lines;
  }
  async function confirmCommonSale() {
    const sale=pendingSale;pendingSale=null;if(!sale||sale.owner!==S||sale.world!==A.world||CE!==sale.vendor||!saleVendor(sale.vendor)||staleDevice())return;
    const change=()=>{
      if(CE!==sale.vendor||!saleVendor(sale.vendor))return null;
      const worn=new Set(Object.values(S.eq));
      const items=S.inv.filter(it=>sale.ids.includes(it.id)&&!it.unique&&!worn.has(it.id));
      const scroll=sale.scroll&&pageById(sale.scroll);
      if(sale.scroll&&(!scroll||!owned(scroll.id)||!S.scr[scroll.id]))return null;
      if(items.length!==sale.ids.length||have('hide')<sale.hides)return null;
      const lines=commonSaleLines(items,sale.hides,scroll),quote=BoatCharters.batchQuote(S,A.world,lines);
      if(!quote||JSON.stringify(quote)!==JSON.stringify(sale.quote)||!Number.isSafeInteger(S.gold+quote.net))return null;
      if(!supportsTimedFishing()&&lines.some(line=>line.source))return null;
      let revision=quote.revision;
      for(const line of lines){
        if(line.source&&!BoatCharters.settleSale(S,A.world,line.source,line.id,line.gold,revision++))return null;
      }
      S.inv=S.inv.filter(it=>!sale.ids.includes(it.id));
      S.mats.hide=have('hide')-sale.hides;
      if(scroll){BoatCharters.useScroll(S,A.world,scroll.id);if(!--S.scr[scroll.id])delete S.scr[scroll.id];}
      S.gold+=quote.net;
      if(S.firstDay && sale.ids.includes(S.firstDay.oldWeapon)){ S.firstDay.sold=true; if(gid()==='sell')S.firstDay.stage='introduction'; }
      return quote;
    };
    let done;
    if(supportsTimedFishing())done=await castTransaction(change);
    else if(farmCommit(()=>{done=change();return !!done;})!==true)done=null;
    if(sale.owner!==S||sale.world!==A.world||CE!==sale.vendor)return;
    if(!done)return saleChoices();
    closeSheet();render();toast(`Sold for ${done.net} gold`);if(!S.firstDay&&gid()==='sell'&&sale.ids.length)gDone('sell');
  }

  /* World-scoped farm adapter. Rule state stays out of scene entities. */
  const farmState=()=>A.worlds[A.world].farm ||= Farm.create();
  const farmSkill=id=>S.sk[id]||0;
  function fieldPlotMode() {
    if(!FarmField.hasTool(S,'hoe',fieldContext())||!sceneUp||sceneOwner!==S)return null;
    const [x,y]=Scene.pos();
    let home,nearest=Infinity;
    for(const candidate of S.homes){
      if(candidate.r!==S.region)continue;
      const distance=Math.hypot(x-candidate.x-candidate.w/2,y-candidate.y-candidate.h/2);
      if(distance<nearest){nearest=distance;home=candidate;}
    }
    return {home,gold:farmState().gold};
  }
  function workFieldPlot(target) {
    const result=farmCommit(()=>{
      const live=Scene.validateFieldClaim(target.x,target.y);
      if(!live||live.hid!==target.hid||live.cell!==target.cell||live.price!==target.price)return 'That plot has changed.';
      if(!FarmField.claimPlot(farmState(),S,live,fieldContext()))return 'Check the plot and farm wallet.';
      farmGain(S,'farming',0,.6);
      return true;
    });
    if(result===true){Scene.farmRefresh();toast('Plot tilled');}
    else toast(result);
  }
  function showFieldTools(e) {
    if($('#sheet').hidden||e.kind!=='farmnursery')return;
    const rows=Object.entries(FarmField.tools).filter(([key,tool])=>
      !S.seen['farm.tool.'+key]&&!itemById(tool.id));
    if(rows.length)$('#sheet-body').insertAdjacentHTML('beforeend','<div class="row">'+
      rows.map(([key,tool])=>`<button class="btn quiet" data-a="fieldtool" data-id="${key}">Take ${esc(tool.name)}</button>`).join('')+'</div>');
  }
  function takeFieldTool(id) {
    if(!Object.hasOwn(FarmField.tools,id)||CE?.kind!=='farmnursery'||!farmReach(CE))return;
    const kitId=id==='hoe'?'field':'taming';
    if(ensureFieldKit(CE,kitId))openProfessionKit(kitId);
  }
  function fieldToolDetail(tool) {
    const worn=S.eq.weapon===tool.id;
    const use=tool.fieldTool==='hoe'?'Till ground and plant seeds on your farm.':'Approach a wild animal to offer its preferred food.';
    const action=worn?'unequip':'equip';
    sheet(`<p>${esc(use)}</p><button class="btn solid" data-a="${action}" data-s="weapon" data-id="${esc(tool.id)}">${worn?'Take off':'Equip'}</button>`,
      {layout:'inventory',title:tool.name});
  }
  function farmGain(actor,id,gate,quality) {
    const difficulty=Math.min(100,gate+8);
    if((actor.sk[id]||0)>=difficulty+25)return;
    if(actor===S)gain(id,difficulty,quality);
    else Progression.gain(actor,id,difficulty,quality,{random:rnd,rest:(actor.rest||0)>now(),study:(actor.boost||0)>now()});
  }
  function farmCommit(change,{death=false}={}) {
    if(staleDevice())return 'Reload to use the newer save on this device.';
    const world=A.worlds[A.world], old=world.farm, actor=structuredClone(slotOut(S)),
      oldSlots=world.slots.slice();
    const homes=world.homes.slice(), revision=A.rev, savedAt=A.at;
    const {householdRecovery,atlas,cmds:oldCommands,learning:oldLearning,learningHistory:oldHistory,sqlMastery:oldMastery,advancementOrders:oldOrders}=world;
    const previousWater=world.fishingWater;
    if(oldOrders)world.advancementOrders=structuredClone(oldOrders);
    if(oldHistory)world.learningHistory=structuredClone(oldHistory);
    if(oldMastery)world.sqlMastery=structuredClone(oldMastery);
    if(oldLearning)world.learning=structuredClone(oldLearning);
    if(oldCommands)world.cmds=structuredClone(oldCommands);
    world.farm=structuredClone(farmState());
    function restore(){
      A.rev=revision;A.at=savedAt;
      world.homes.splice(0,world.homes.length,...homes);
      if(householdRecovery===undefined)delete world.householdRecovery;
      else world.householdRecovery=householdRecovery;
      if(atlas===undefined)delete world.atlas;
      else world.atlas=atlas;
      if(oldHistory===undefined)delete world.learningHistory;else world.learningHistory=oldHistory;
      if(oldMastery===undefined)delete world.sqlMastery;else world.sqlMastery=oldMastery;
      if(oldLearning===undefined)delete world.learning;else world.learning=oldLearning;
      if(oldCommands===undefined)delete world.cmds;else world.cmds=oldCommands;
      if(oldOrders===undefined)delete world.advancementOrders;else world.advancementOrders=oldOrders;
      world.farm=old;world.slots.splice(0,world.slots.length,...oldSlots);
      if(previousWater===undefined)delete world.fishingWater;
      else world.fishingWater=previousWater;
      for(const key of Object.keys(S))if(key!=='homes'&&key!=='codex'&&!Object.hasOwn(actor,key))delete S[key];
      Object.assign(S,actor);
    }
    const dungeon=DG;
    let result;
    try{result=change();}catch(e){restore();throw e;}
    if(result!==true){restore();return result;}
    const owner=sceneOwner;
    if(death||S.deathPending&&!actor.deathPending){DG=null;sceneOwner=null;}
    let saved;
    try{saved=save();}finally{DG=dungeon;sceneOwner=owner;}
    if(!saved){restore();return 'The save could not be written. Try the same action again.';}
    renderHud();
    return true;
  }
  const farmRider=()=>A&&S?.uid&&Object.values(A.worlds[A.world].farm?.stable.animals||{}).find(a=>a.rider===S.uid);
  function farmReach(e){
    if(!e)return true;
    return sceneUp&&Scene.ents().includes(e)&&Scene.farmReach(e);
  }
  function farmRide(a){
    const animal=Farm.animals[a.species];
    if(!animal?.speed&&!a.rider)return 'This animal stays at the farm as a companion.';
    if(a.rider){if(a.rider!==S.uid)return 'This animal is out with another rider.';a.rider=null;return true;}
    if(!Mounts.canRide(mountContext()))return 'Step outside to mount.';
    for(const other of Object.values(farmState().stable.animals))if(other.rider===S.uid)other.rider=null;
    a.rider=S.uid;S.horse=Mounts.dismount(S.horse);
    if(animal.sprite==='s4')MountView.preload(true,Mounts.regionalBreed(animal.region));
    return true;
  }
  const farmAnimalPortrait=(animal,label)=>{
      if(animal.sprite==='s4'){
        const breed=Mounts.regionalBreed(animal.region), [width,height]=MountArt.size;
        const row=MountView.pose({direction:6}).row;
        const accessibility=label?' role="img" aria-label="'+esc(label)+'"':' aria-hidden="true"';
        return '<svg class="'+(label?'field-plate':'farm-portrait')+'"'+accessibility+' viewBox="0 '+(row*height)+' '+width+' '+height+'"><image href="art/mount/herd/'+breed+'.webp"/></svg>';
      }
      const src=Scene.farmPortrait(animal.sprite);
      return src?'<img class="'+(label?'field-plate':'farm-portrait')+'" src="'+esc(src)+'" alt="'+esc(label||'')+'">':'';
  };
  const fieldNotices=[];
  let noticeTimer=0;
  function queueFieldNotice(text){
    if(!text)return;
    fieldNotices.push({actor:S,world:A.world,text});
    if(!noticeTimer)noticeTimer=setTimeout(showFieldNotice,150);
  }
  function showFieldNotice(){
    noticeTimer=0;
    while(fieldNotices.length&&(fieldNotices[0].actor!==S||fieldNotices[0].world!==A?.world||!sceneUp))fieldNotices.shift();
    if(!fieldNotices.length)return;
    const {text}=fieldNotices[0];
    if(!SB&&$('#sheet').hidden&&!Q&&!F&&!DU&&Scene.FX.fieldNotice(text)){
      fieldNotices.shift();
      const live=document.createElement('span');
      live.setAttribute('role','status');
      live.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
      document.body.append(live);live.textContent=text;setTimeout(()=>live.remove(),2500);
    }
    if(fieldNotices.length)noticeTimer=setTimeout(showFieldNotice,200);
  }
  function fieldTravel(){
    if(!S||!A)return null;
    const day=dayKey(),departed=ReidLessons.departed(S);
    return {key:[S.uid,A.world,day,departed].join(':'),departed,route:departed&&FieldTravelers.route(S,day)};
  }
  function fieldClue(book,id,entry,r){
    const sites=Scene.fieldSites(book,id,entry,r);
    if(!sites.length)return null;
    const site=sites[0],name=region(r).name;
    const water=book==='fishing',habitat=water?(site.waterHabitat||entry.habitat||'').replaceAll('-',' '):entry.habitat;
    const broad=name+' · '+habitat;
    const local=water?(site.access==='boat'?'By boat near ':'From shore near ')+site.name:
      'Look '+compass({x:Scene.towns()[r][0],y:Scene.towns()[r][1]},site)+' of '+name+' in '+habitat.toLowerCase()+'.';
    const detail=book==='creatures'?'Bring '+Farm.foodInfo(Farm.foodKey(entry)).name.toLowerCase()+'.':
      water?'Fishing '+entry.gate+' · SQL Circle '+entry.sqlCircle:entry.use||'Foraging '+entry.gate+' required.';
    return {broad,local,detail,narrows:sites.length>1};
  }
  let currentTraveler=null;
  function talkTraveler(e){
    currentTraveler={actor:S,world:A.world,e,day:dayKey()};
    if(e.fieldId==='reid')return askTraveler();
    dlg(e,'I’ve been out on the trails around '+region(e.r).name+'. What would you like to know?',
      [{t:e.ask,a:'fieldask'},bye]);
  }
  function askTraveler(){
    const ticket=currentTraveler;
    currentTraveler=null;
    if(!ticket||ticket.actor!==S||ticket.e!==CE||ticket.world!==A.world||ticket.day!==dayKey()||!farmReach(CE)||staleDevice())return;
    const e=CE,master=e.fieldId==='reid';
    if(master&&!ReidLessons.departed(S))return;
    let receipt;
    const result=farmCommit(()=>{
      receipt=FieldTravelers.meet(S,e,ticket.day,fieldClue);
      return !!receipt;
    });
    if(!receipt)return dlg(e,master?'Look at you, all the way out here! Remember that cat down on the quay? She still knows me.':'No fresh tracks today. Best of luck out there.',[bye]);
    if(result!==true)return toast(String(result));
    const {hint,notice,page}=receipt;
    queueFieldNotice(notice);
    dlg(e,[(master?'Hey! Fancy meeting you here. I’ve been keeping an eye out for ':'I’ve got a lead on ')+hint.subject+'. '+hint.clue,
      'Recorded in '+FieldJournal.books[hint.book]+'.'+(page?' Reid gave you a sealed field page.':'')],[bye]);
  }
  function leaveNursery(){
    if(!CE||CE.lessonRole!=='reid'||!farmReach(CE)||!ReidLessons.graduated(S)||ReidLessons.departed(S))return;
    const result=farmCommit(()=>ReidLessons.depart(S));
    if(result!==true)return toast(String(result));
    closeSheet();
    Scene.syncFieldTravelers();
    renderHud();
  }
  function awardFieldPage(r){
    const code=FieldJournal.dropLeaf(S,r,rnd());
    return !!code&&ProfessionInventory.receivePage(inventoryContext(),{code}).ok;
  }
  function fieldObserved(event) {
    if(!S||!A||staleDevice()||(event.owner&&event.owner!==S)||
      (event.worldId!=null&&event.worldId!==A.world)||(event.characterUid!=null&&event.characterUid!==S.uid))return {changed:false,firstConfirmation:false};
    return FieldJournal.record(S,event);
  }
  let kitReading=null, fieldMap=null;
  function openKitGuide(kitId,book,id){
    const route=tab==='profession'&&professionRoutes.current(S,A.world);
    if(!route||route.kitId!==kitId||ProfessionKitView.kits[kitId].book?.[0]!==book||
      !ProfessionInventory.view(S,A.world,kitId).tier||!FieldJournal.owned(farmState(),book,id)||
      id&&(!FieldJournal.species(book,id)||FieldJournal.sealed(S,book,id)))return;
    kitReading={actor:S,world:A.world,route,book,view:ProfessionMenuNavigation.capture($('#view'),document.activeElement)};
    farmScreen.book(book,null,id);
  }
  function reading(book){
    return tab==='profession'&&kitReading?.actor===S&&kitReading.world===A.world&&kitReading.book===book&&
      professionRoutes.current(S,A.world)===kitReading.route;
  }
  function returnKit(){
    if(!kitReading||!reading(kitReading.book))return;
    const {view}=kitReading;
    kitReading=fieldMap=null;
    farmScreen.clear();closeSheet();renderProfessionKit(view);
  }
  function showFieldMap(book,id,restore){
    if(!reading(book)||!FieldJournal.owned(farmState(),book,id))return;
    const info=FieldJournal.knowledge(S,book,id);
    const entry=FieldJournal.species(book,id);
    if(!entry||FieldJournal.sealed(S,book,id))return;
    const groups=new Map();
    for(const row of info.events){
      if(row.site.space!=='world')continue;
      const key=Math.floor(row.site.x/5)+','+Math.floor(row.site.y/5);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    const clusters=[...groups.values()];
    const mask=Scene.fieldRange(book,id,entry,info);
    fieldMap={book,id,restore,clusters};
    const back=MenuFrame.back('Back','data-a="fieldmapback"');
    const controls='<div class="row field-layers"><button class="btn sm" data-a="fieldlayer" data-layer="range" aria-pressed="true">Gold · Known range</button>'+
      '<button class="btn sm" data-a="fieldlayer" data-layer="pins" aria-pressed="true">Personal records</button></div>';
    const legend='<p class="cap2">Blue · You　 Green ◆ · Catch, harvest or tame　 White ○ · Sighting</p>';
    sheet('<section class="field-atlas">'+controls+CMap.fieldChart(mask,clusters)+legend+
      (!mask?'<p>Gather a lead or make a discovery to chart a range.</p>':'')+
      '<div id="field-events" tabindex="-1"></div></section>',{layout:'field-guide',title:entry.name,back});
    const last=info.events.findLast(e=>e.site.space==='world')?.site;
    const first=mask&&info.regions.length===1&&Scene.fieldSites(book,id,entry,info.regions[0])[0]?.at;
    if(last||first)CMap.centerField($('#sheet .field-chart'),last?.x??first[0],last?.y??first[1]);
    $('#sheet [data-a=fieldmapback]')?.focus({preventScroll:true});
  }
  function fieldCluster(index){
    if(!fieldMap||!reading(fieldMap.book)||!$('#field-events'))return;
    const rows=fieldMap.clusters[index];
    if(!rows)return;
    const html=rows.map((row,i)=>{
      const {site,kind}=row;
      const facts=[row.date,region(site.region).name,Math.round(site.x)+', '+Math.round(site.y),
        {seen:'Seen',harvest:'Gathered × '+row.quantity,tame:'Tamed',landed:'Landed'}[kind],
        row.massMg&&formatFishWeight(fieldMap.id,row.massMg),row.personalBest&&'Personal best',
        row.pole,row.lure,row.bait,row.food,row.outcome].filter(Boolean);
      return '<li>'+facts.map(v=>esc(String(v))).join(' · ')+' <button class="btn sm" data-a="fieldwaypoint" data-i="'+index+'" data-row="'+i+'">Set waypoint</button></li>';
    }).join('');
    const list=$('#field-events');
    list.innerHTML='<h3>Personal records</h3><ol>'+html+'</ol>';list.focus();
  }
  function fieldWaypoint(d){
    if(!fieldMap||!reading(fieldMap.book)||!$('#field-events'))return;
    const event=fieldMap.clusters[d.i]?.[d.row];
    if(!event)return;
    const {site}=event,x=Math.round(site.x),y=Math.round(site.y);
    const name=FieldJournal.species(fieldMap.book,fieldMap.id).name;
    const target={id:'field:'+x+':'+y,x,y,r:site.region,name,kind:event.access==='boat'?'sailingsite':'field'};
    if(!Scene.cartographyGuide(target.id,undefined,target))return toast('No known route from here. Try another approach.');
    const result=farmCommit(()=>{S.fieldWaypoint=target;S.cartography.waypoint={id:target.id};return true;});
    toast(result===true?'Waypoint set for '+name+'. The site may be empty.':String(result));
  }

  if(typeof OutdoorEcology!=='undefined')FieldJournal.installEcology(OutdoorEcology);
  if(typeof FishingCatalog!=='undefined')FieldJournal.installFishing(FishingCatalog);
  function useSpecimen(op,key,row,bag){
    const count=bag?.[key]||0;
    if(!count)return 'That specimen is no longer in your bag.';
    if(op==='studyxp'&&row.use==='Study XP'){
      const time=now();
      if(S.boost>time||S.ecologyStudyUntil>time)return 'You already have an active study bonus.';
      Farm.change(bag,key,-1);
      S.ecologyStudyUntil=time+5*60000;
      return true;
    }
    if(op==='bait'&&row.use==='Bait'){
      S.ecologyBait=row.id;
      return true;
    }
    if(count<2)return 'Bring two matching specimens.';
    if(op==='cook'&&row.use==='Cook')addFood('loaf',1);
    else if(op==='craft'&&row.use==='Craft')S.bandages=(S.bandages||0)+1;
    else if(op==='specimendye'&&row.use==='Dye'){
      const garment=itemById(S.eq.cloak)||itemById(S.eq.armor);
      if(!garment)return 'Equip a cloak or armor first.';
      garment.farmViolet=true;
    }else return 'That use is unavailable.';
    Farm.change(bag,key,-2);
    return true;
  }
  const masterySpecimen='specimen:fungus-wavy-cap';
  function masteryEligible(){
    const view=progressionView();
    return !!(S.farmGoods?.[masterySpecimen]&&S.ecologyRareFish?.world===A.world&&S.ecologyRareFish.actor===S.uid&&OutdoorEcology.species(S.ecologyRareFish.species)?.band===2&&!S.ecologyMastery&&
      view?.level>=55&&view.unlockedCap>=55&&view.skill.caps.fishing===100&&rv('fishing')>=100);
  }
  function runEcologyMastery(sql){
    if(Q.owner!==S||Q.world!==A.world||!masteryEligible())return closeQ();
    const verdict=Engine.grade(Q.task,sql);
    if(!verdict.ok)return toast(verdict.err||'Revise your query and try again.');
    const result=farmCommit(()=>{
      if(!masteryEligible())return 'The study requirements have changed.';
      const item=AdvancementRewards.item('mastery',{id:'reid-study-'+S.uid,skill:'fishing'});
      const draft={...S,inv:[...S.inv,item]};
      const request={type:'consume-skill-scroll',item,context:progressionContext(S)};
      const quote=CharacterLevels.quote(draft,request);
      if(!quote.ok)return developmentReason(quote);
      const advance=CharacterLevels.apply(draft,{...request,quoteToken:quote.quoteToken});
      if(!advance.ok)return developmentReason(advance);
      Object.assign(S,advance.delta);
      Farm.change(S.farmGoods,masterySpecimen,-1);
      S.ecologyMastery={world:A.world,actor:S.uid};
      return true;
    });
    if(result!==true)return toast(result);
    closeQ();
    toast('Fishing mastery unlocked at 105.');
  }
  function openFieldBookStock(vendor, services) {
    if(!vendor||!['farmmarket','farmbookseller'].includes(vendor.kind)||!farmReach(vendor)||vendor!==CE)return;
    const goods=Object.entries(FieldJournal.books).filter(([bookId])=>!FieldJournal.owned(farmState(),bookId))
      .map(([bookId,name])=>({
        name,ic:fieldBookIcons[bookId],iconHTML:ProfessionKitView.bookImage(bookId),
        offer:()=>({amount:FieldJournal.price,count:1,destination:'household',
          available:!FieldJournal.owned(farmState(),bookId)}),
        commit:()=>{
          const result=farmCommit(()=>{
            const context=professionContext();
            context.farm=farmState();
            const quote=ProfessionInventory.quote(context,{kind:'book',bookId});
            if(!quote.ok)return quote.reason||false;
            const change=ProfessionInventory.apply(context,quote);
            return change.ok ? true : change.reason||false;
          });
          if(result===true){renderHud();toast(name+' added to your household.');}
          else if(typeof result==='string')toast(result);
          if(validShop())farmScreen.open('books',vendor);
        }
      }));
    shopSheet(vendor,'',goods,services,{title:'Field books',showEmpty:true});
  }
  function fieldContext(kitId, offering) {
    const inventory=ProfessionInventory, actor=S, worldId=A.world, farm=farmState();
    const context={actor,worldId,farm,kitId,inventory,offering,
      foodInfo:Farm.foodInfo,foodKeys:[...new Set(Object.values(Farm.animals).map(Farm.foodKey))],
      goodInfo:id=>({name:OutdoorEcology.item(id)?.name||
        (id.startsWith('seed:')?Farm.crops[id.slice(5)]?.name+' seed':Farm.crops[id.slice(5)]?.sample)||id}),
      stock:FishingRecords.stock,catalog:FishingCatalog.get,
      pendingCatchId:FishingCast.pendingLanding(actor,worldId)?.catchId,
      hasTool:id=>{
        const kit=id==='hoe'?'field':'taming';
        const ref=inventory.view(actor,worldId,kit).selection?.tool;
        return !!ref&&inventory.resolve({actor,worldId},ref)?.item?.fieldTool===id&&!F;
      },
      stable:{label:'Stable · '+Farm.freeStalls(farm).length+' available',animals:
        Object.entries(farm.stable.animals).map(([id,item])=>({id,name:item.name,description:item.stall?'Stall '+item.stall:''}))},
      practiceAvailable:!!fieldPracticeCat(),practice:()=>beginDockCat(fieldPracticeCat())};
    context.hasOffering=(key,ref)=>FieldKits.foodRefs(context,key).some(row=>FieldKits.refKey(row.ref)===FieldKits.refKey(ref));
    context.spendOffering=(key,ref)=>FieldKits.consume(context,key,ref);
    context.addHarvest=goods=>FieldKits.addHarvest(context,goods);
    return context;
  }
  // Register these functions with the shared kit dispatcher.
  function fieldKitView(kitId) {
    return FieldKits.getKitView(kitId,fieldContext(kitId));
  }
  function fieldKitAction(kitId,op,ref) {
    if(op==='field-cat-practice')return FieldKits.action(kitId,fieldContext(kitId),op,ref);
    return farmCommit(()=>FieldKits.action(kitId,fieldContext(kitId),op,ref)||'That tool is no longer available.');
  }
  function ensureFieldKit(e,kitId) {
    if(!farmReach(e))return false;
    if(ProfessionInventory.view(S,A.world,kitId).tier)return true;
    const tool=FarmField.tools[kitId==='field'?'hoe':'crook'];
    const result=farmCommit(()=>{
      const context=fieldContext(kitId);
      if(!FieldKits.grant(context,tool))return 'The starter equipment could not be saved.';
      return ProfessionInventory.select(context,kitId,'tool',{store:'tools',id:tool.id}).ok;
    });
    if(result!==true)toast(result);
    return result===true;
  }
  function fieldPracticeCat() {
    const reid=ReidLessons.state(S);
    if(!sceneUp||reid.active!=='taming'||!reid.cat)return null;
    return Scene.ents().find(e=>e.kind==='fieldcat'&&farmReach(e)&&Scene.farmOfferReach(e)&&
      DockCatPractice.request(S,A.world,{view:'tame',entity:e}));
  }
  function beginDockCat(e) {
    if(!e||e!==fieldPracticeCat()||F||Q||DU||staleDevice())return false;
    const req=DockCatPractice.request(S,A.world,{view:'tame',entity:e});
    closeSheet();
    openQ({kind:'farm',r:1,title:req.label,req,owner:S,world:A.world,noHint:true,step:'tame-ready'});
    return true;
  }
  const farmScreen=FarmScreen.create({
    openFieldBookStock,
    tool:id=>FarmField.hasTool(S,id,fieldContext()),
    fieldContext:()=>fieldContext(),
    offerings:key=>FieldKits.foodRefs(fieldContext('taming'),key),
    reading,returnKit,showFieldMap,
    freeCat:()=>ACT.fieldcatkit({entry:'a11'}),
    esc,sheet,toast,weightMeta,fieldIcon:ico,close:closeSheet,farm:farmState,character:()=>S,world:()=>A.world,skill:farmSkill,reach:farmReach,
    refreshBag:()=>{if(tab==='bag')render();},
    estate:e=>homeById(e?.homeId||e?.hid),
    closeEnough:e=>Scene.farmOfferReach(e),region:r=>region(r).name,carrier:id=>MONSTERS[id]?.[0]||(id==='cave-moth'?'Cave moth':id),bagLimit:100,commit:farmCommit,
    query:beginFarmQuery,ride:farmRide,portrait:farmAnimalPortrait,mapSize:Scene.size,
    workArmed:isWorkSqlArmed,workState:(op,page,key)=>{
      if(!['harvest','offer'].includes(op)||op==='offer'&&!Scene.farmOfferReach(page.entity))return null;
      const req=FarmField.taskRequest(farmState(),S,op,page,key);
      if(!req||typeof req==='string'||!farmMasteryEligible(req)||!FarmField.workComponent(farmState(),req))return null;
      const bonus=workSqlRate(req.circle,true);
      return bonus?{bonus,armed:isWorkSqlArmed(),effect:op==='offer'?'trust':'samples'}:null;
    },toggleWork:toggleWorkSql,
    harvestBatch:beginHarvestBatch,refreshField:()=>Scene.farmRefresh(),
    guideWaters:Scene.fishingGuideWaters,
    fishBest(id) {
      const best=FishingRecords.page(S,A.world,id)?.best;
      return best?(best.estimated?'≈ ':'')+formatFishWeight(id,best.mg):'';
    },
    report(hint,entity,clue){
      if(!entity||!farmReach(entity)||!['farmbookseller','farmmarket'].includes(entity.kind))return;
      let text;
      const result=farmCommit(()=>{
        text=FieldTravelers.learn(S,{...hint,region:entity.r,speaker:entity.name,date:dayKey(),clue});
        return !!text;
      });
      if(result===true)queueFieldNotice(text);
      toast(result===true?'Recorded in '+FieldJournal.books[hint.book]+'.':result||'You already know this lead.');
    },
    hint({book,entry},origin,waters){
      if(entry.legend?.hint)return entry.legend.hint;
      if(book==='creatures')return entry.habitat+'. Bring '+Farm.foodInfo(Farm.foodKey(entry)).name.toLowerCase()+'.';
      if(book==='plants'){
        if(origin.r===1&&entry.key==='oats')return 'Look along the verge beyond the Haverly gate.';
        const pos=Scene.plantGuideSite(origin.r,entry,origin);
        return entry.habitat+'. Search beyond town'+(pos?' to the '+compass(origin,{x:pos[0],y:pos[1]}):'')+'.';
      }
      const timed=supportsTimedFishing()&&entry.waterHabitats?.length;
      const subject=timed?entry:{...entry,waterHabitats:null};
      const clue=FieldJournal.fishingClue(subject,origin.r,waters,origin);
      if(!clue)return timed?entry.habitat+' · Fishing '+entry.gate+' · SQL Circle '+entry.sqlCircle+'.':'';
      const {water,gate}=clue;
      const destination=water.id==='f1-pier'?'the end of the pier':
        water.charted||water.access==='boat'?water.name:'the '+water.name.toLowerCase();
      const rig=timed?(entry.method==='survey'?' Bring a Live Stream Survey.':
        entry.specialist==='HG'?' Bring a Loaned Heavy Rig.':''):'';
      return (water.access==='boat'?'Sail to ':'Walk to ')+destination+' '+compass(origin,water)+
        (supportsTimedFishing()?'. Hold highlighted water to see what you can catch.':'. Open SQL practice and salvage at the water.')+
        (gate?' Fishing '+gate+' required.':'')+rig;
    },
    guidePortrait(book,id,entry,thumbnail=false){
      const canonical=FieldJournal.speciesId(book,id);
      const art=typeof FieldGuideArt==='undefined'?null:FieldGuideArt.illustration(book,canonical);
      const custom=book==='plants'&&entry.legend?.art&&LandLegendArt.render(entry.legend.art);
      if(custom)return FieldGuideView.plate(canonical,entry,custom.toDataURL(),esc,thumbnail);
      const image=art?.image||(book==='fishing'&&FishingCatalog.catchImage(canonical));
      if(image)return FieldGuideView.plate(canonical,entry,image,esc,thumbnail);
      if(book==='creatures')return farmAnimalPortrait({...entry,sprite:art?.sprite||entry.sprite},
        thumbnail?null:entry.name+' illustration');
      const crop=canonical.replace(/^plant\./,'');
      if(book==='plants'&&Object.hasOwn(Farm.crops,crop))
        return FieldGuideView.plate(canonical,entry,FarmArt.render(crop).toDataURL(),esc,thumbnail);
      return '<span class="field-plate-placeholder" aria-hidden="true">'+ico(book==='fishing'?'fish':'herbs')+'</span>';
    },
    earlierRange:regions=>`<img class="farm-range" alt="Earlier world map" src="${Scene.farmRange(regions,true)}">`,
    range:regions=>`<img class="farm-range" alt="Common range: ${esc(regions.map(r=>region(r).name).join(', '))}" src="${Scene.farmRange(regions)}">`,
    specimenControls(key,button){
      const row=OutdoorEcology.item(key), count=S.farmGoods?.[key]||0;
      const actions={Cook:['Cook two samples','cook'],Craft:['Make a bandage','craft'],
        Dye:['Dye equipped garment','specimendye'],Bait:['Set bait','bait'],'Study XP':['Study','studyxp'],
        Mastery:['Study Fishing mastery','masterystudy']};
      const action=actions[row.use];
      return action?button(action[0],action[1],key,['Cook','Craft','Dye'].includes(row.use)&&count<2):'';
    },
    use(op,key){
      const bag=S.farmGoods, specimen=OutdoorEcology.item(key);
      if(specimen)return useSpecimen(op,key,specimen,bag);
      if(op==='use'&&['crop:oats','crop:carrot','crop:barley','crop:glassbell'].includes(key)&&Farm.change(bag,key,-1)){
        if(key==='crop:glassbell')S.farmTracks=farmState().time+90000;else heal(5);
        return true;
      }
      const item=S.inv.find(it=>String(it.id)===key);
      if(op==='dye'&&item&&['cloak','armor'].includes(item.slot)&&Farm.change(bag,'crop:duskflower',-1)){
        item.farmViolet=true;
        return true;
      }
      if(op==='resin'&&item&&!item.bless&&['weapon','armor','shield','head','hands','feet','cloak'].includes(item.slot)&&Farm.change(bag,'crop:silverthorn',-1)){
        S.farmBless={item:item.id,until:farmState().time+Farm.day};
        return true;
      }
      return 'That sample cannot be used on this item.';
    },
  });
  for(const kitId of ['field','taming']){
    registerProfessionKit(kitId,{getKitView:fieldKitView,act:({id,ref})=>{
      const result=fieldKitAction(kitId,id,ref);
      if(typeof result==='string')toast(result);
      return result;
    }});
  }
  function farmTask(req){
    if(req.op==='offer')return FarmTasks.taming(req.page.entity.species,req.circle,req.variant);
    const reidOats=req.op==='harvest'&&req.page.view==='wild'&&req.page.entity?.r===1&&
      req.page.entity.crop==='oats'&&ReidLessons.state(S).active==='oats';
    return FarmTasks.at(req.circle,reidOats?0:req.variant);
  }
  function farmTutorial(req){
    return req.op==='harvest'&&req.page.view==='wild'&&req.page.entity?.r===1&&
      req.page.entity.crop==='oats'&&ReidLessons.state(S).active==='oats';
  }
  function farmMasteryEligible(req){
    if(req.op==='offer'&&Farm.animals[req.page.entity.species]?.rarity>1)return false;
    if(req.op==='harvest'&&req.circle>5)return false;
    return !req.unpaid&&!req.practice&&!farmTutorial(req);
  }
  function prepareFarmWork(req,insideCommit=false){
    if(staleDevice()||!farmMasteryEligible(req))return null;
    return prepareWorkSql(req.circle,['farm',req.op,req.life,req.step,req.rev,req.variant].join(':'),
      FarmField.workComponent(farmState(),req),{insideCommit});
  }
  function beginFarmQuery(op,page,key,teachingRow,offering) {
    if(F||Q||DU||!farmReach(page.entity))return;
    if(op==='masterystudy'){
      if(page.view!=='bag'||key!==masterySpecimen||!safeDevelopment()||!masteryEligible())
        return toast('Study requires level 55, Fishing 100, a rare catch and an unused first mastery tier.');
      return openQ({kind:'farm',r:8,title:'Fishing mastery',task:FarmTasks.at(8,81),
        req:{op:'masterystudy',page},owner:S,world:A.world,noHint:true});
    }
    if(op==='offer'&&!Scene.farmOfferReach(page.entity))return toast('Move closer before offering food.');
    const context=fieldContext(undefined,offering);
    const req=FarmField.taskRequest(farmState(),S,op,page,key,context);
    if(req&&typeof req!=='string'&&offering)
      req.offeringName=FieldKits.foodRefs(context,key).find(row=>FieldKits.refKey(row.ref)===FieldKits.refKey(offering))?.name;
    if(typeof req==='string')return toast(req);
    if(!req)return;
    const tame=op==='offer'&&FarmField.tameState(farmState(),S,page);
    const canSoothe=Boolean(tame);
    const task=teachingRow?ReidLessons.careTask(Farm):canSoothe?undefined:farmTask(req);
    const workDecision=!teachingRow&&!canSoothe?prepareFarmWork(req):null;
    openQ({kind:'farm',r:req.circle,title:req.label,task,req,teachingRow,owner:S,world:A.world,noHint:true,
      workDecision,step:canSoothe?'tame-ready':undefined});
    if(workDecision&&!workDecision.prompt)return runFarmQuery(null);
  }
  function beginHarvestBatch(group) {
    if(F||Q||DU||!farmReach(group.page.entity)||staleDevice())return;
    const task=FarmTasks.at(group.circle,group.variant);
    const stamp=group.plots.map(plot=>plot.key+':'+plot.life).join('|');
    const workDecision=group.circle<=5?prepareWorkSql(group.circle,'harvest:'+group.page.entity.hid+':'+stamp,null):null;
    openQ({kind:'farm',r:group.circle,title:group.label,req:group,
      task:{...task,ask:task.ask+' '+group.risk},owner:S,world:A.world,profession:'farming',noHint:true,workDecision});
    if(workDecision&&!workDecision.prompt)return runHarvestBatch(null);
  }
  function creditFarmProgress(result,req,opportunity) {
    if(!result.progress)return;
    const {activity,tier,carer,specimen}=result.progress;
    const entity=req.page.entity;
    if(entity?.r && Number.isFinite(entity.x) && Number.isFinite(entity.y) && ['field','tame'].includes(activity)){
      fieldObserved({kind:activity==='tame'?'tame':'harvest',success:true,book:activity==='tame'?'creatures':'plants',
        id:specimen,source:'farm:'+(entity.farmKey||specimen),generation:entity.life??result.progress.lot,
        site:{space:'world',region:entity.r,x:entity.x,y:entity.y},date:new Date().toISOString(),
        quantity:result.progress.samples,food:result.progress.food||req.offeringName||req.key,outcome:activity==='tame'?'success':undefined});
    }
    if(activity==='field'&&req.page.entity?.r===1)
      ReidLessons.record(S,{type:'wild-harvest',speciesId:specimen,samples:result.progress.samples});
    curriculumPractical(S,activity,activity==='crop'?'farming':activity==='field'?'harvesting':'taming',specimen);
    const f=farmState(),day=Farm.currentDay(f);
    const nursery=S.nurseryXP?.day===day?S.nurseryXP.count:0;
    const ecology=activity==='field'&&OutdoorEcology.species(specimen);
    if(ecology&&!OutdoorEcology.claimFieldXP(f,req.page.entity.r)||activity==='nursery'&&nursery>=2)return;
    const i=carer?A.slots.findIndex(c=>c?.uid===carer):-1;
    const actor=i>=0&&i!==A.cur?structuredClone(A.slots[i]):S;
    if(actor===S)result.before=progressionView();
    result.xp=experience(actor,{source:'profession',activity,tier,opportunity,notify:false});
    if(activity==='nursery')S.nurseryXP={day,count:nursery+1};
    if(actor!==S)A.slots[i]=actor;
    result.xpOwner=actor.uid;
    if(result.progress.lot&&(!['crop','field'].includes(activity)||specimen==='oats'&&result.progress.samples>0))
      professionOutcome(S,activity,result.progress.lot,req.page.entity?.farmKey||req.page.key,result.progress.animal);
  }
  function runHarvestBatch(sql) {
    const question=Q, group=question.req;
    const grade=sql===null?null:ProfessionLearning.grade(question.task,sql,{gradeNative:Engine.grade});
    if(grade?.err){
      let receipt;
      const recorded=farmCommit(()=>{
        receipt=sharedSubmission(question,sql,grade,'crop');return receipt.accepted;
      });
      if(recorded!==true)return toast('The submission could not be saved.');
      acceptSharedSubmission(question,receipt);
      $('#q-out').innerHTML=sharedSqlResult(grade,null);return showOut();
    }
    const quality=grade?QueryFeedback.power(grade,{hint:question.hint,shown:question.shown}):1;
    const rolls=question.harvestRolls ||= new Map();
    const rollFor=req=>{
      if(!rolls.has(req.life))rolls.set(req.life,rnd());
      return rolls.get(req.life);
    };
    const before=progressionView();
    let batch,receipt,successes=0,damage=0;
    const committed=farmCommit(()=>{
      batch=FarmField.resolveBatch(farmState(),S,group,quality,rollFor,farmGain,fieldContext('field'));
      if(!batch.results.length)return 'The selected crops are no longer eligible.';
      if(grade){
        receipt=sharedSubmission(question,sql,grade,'crop',true);
        if(!receipt.accepted)return 'That harvest was already recorded.';
      }
      commitWorkSql(question.workDecision);
      for(const {req,result} of batch.results){
        creditFarmProgress(result,req,req);
        if(result.progress)successes++;
        damage+=result.hit||0;
      }
      const marked=!receipt||ProfessionLearning.resolveRpg(activeLearningWorld(),{scope:receipt.scope,identity:receipt.identity,
        result:successes?'success':'failure'});
      if(!marked)return 'The harvest could not record its result.';
      if(damage){
        S.hp=Math.max(0,S.hp-damage);
        if(!S.hp){S.stats.falls++;if(prepareDeath()===false)return false;}
      }
      return true;
    });
    if(committed!==true)return toast(committed);
    if(receipt)acceptSharedSubmission(question,receipt);
    const after=progressionView(), xp=after.xp-before.xp;
    if(xp>0)showExperience(before,after,xp,'profession');
    const settled=batch.results.length;
    const summary=successes+' harvested · '+(settled-successes)+' failed'+(batch.skipped?' · '+batch.skipped+' left in the field':'');
    question.result=(grade?sharedSqlResult(grade,{result:successes?'success':'failure',label:summary}):'<p>'+esc(summary)+'</p>')+
      '<ul class="tale plain">'+batch.results.map(({result})=>'<li>'+esc(result.message)+'</li>').join('')+'</ul>';
    if(S.deathPending){
      DG=null;surfaceBodies();
      question.result='<h2>Poison overcame you</h2>'+question.result;
      question.then=wakeFromDeath;
    }
    question.step='result';
    drawQ();Scene.refresh();
  }
  function drawTameScene(el) {
    const req=Q.nextFarm||Q.req, animal=Farm.animals[req.page.entity.species];
    const state=req.practice?DockCatPractice.view(S,A.world,req.page,animal):FarmField.tameState(farmState(),S,req.page);
    const outcome=Q.tameOutcome;
    if(!state&&!outcome)return closeQ();
    const view=outcome&&!outcome.next?{animal,...outcome.bars}:state;
    el.innerHTML='<header class="q-head"><button class="q-x" data-a="farmleave">‹ Leave</button><div class="q-steps"><span class="on">Taming</span></div></header>'+
      '<div class="taming-body">'+TamingView.scene({req,state:view,stock:req.practice?Number(DockCatPractice.canSoothe(state)):FieldKits.foodRefs(fieldContext('taming'),req.key).length,
        offerings:req.practice?[]:FieldKits.foodRefs(fieldContext('taming'),req.key),esc,
        region:r=>region(r).name,portrait:farmAnimalPortrait,answer:Q.result||'',outcome})+'</div>';
    TamingView.fitGround(el);
  }
  function currentTame() {
    if(Q?.req?.op!=='offer'||Q.owner!==S||Q.world!==A.world||!farmReach(Q.req.page.entity)||!Scene.farmOfferReach(Q.req.page.entity))return null;
    if(Q.tameOutcome&&!Q.tameOutcome.next)return null;
    const req=Q.nextFarm||Q.req;
    if(req.practice)return fieldPracticeCat()===req.page.entity&&DockCatPractice.same(S,A.world,req)?req:null;
    const live=FarmField.taskRequest(farmState(),S,'offer',req.page,req.key,fieldContext('taming',req.offering));
    if(live&&typeof live!=='string')live.offeringName=req.offeringName;
    return live&&typeof live!=='string'&&TamingView.stamp(live)===TamingView.stamp(req)?live:null;
  }
  function leaveTame() {
    if(Q?.req?.op!=='offer')return;
    if(Q.req.practice)return closeQ();
    const req=Q.nextFarm||Q.req, state=FarmField.tameState(farmState(),S,req.page);
    if(!state?.own)return closeQ();
    sheet(`<h2>Leave the encounter?</h2><p>Return to the world to resume later, or end the attempt. Ending keeps the food already spent, frees the stall and sends the animal away for two active minutes.</p>
      <div class="row"><button class="btn" data-a="qleave">Resume later</button><button class="btn" data-a="farmend" data-stamp="${TamingView.stamp(req)}">End attempt</button><button class="btn" data-a="closesheet">Keep taming</button></div>`);
  }
  function runFarmQuery(sql){
    if(Q.req.op==='masterystudy')return runEcologyMastery(sql);
    if(Q.owner!==S||Q.world!==A.world||!farmReach(Q.req.page.entity)||staleDevice())return closeQ();
    if(Q.req.op==='harvestBatch')return runHarvestBatch(sql);
    const teachingCrop=Q.teachingRow&&ReidLessons.bed(S).find(entry=>entry.row===Q.teachingRow)?.crop;
    if(Q.teachingRow&&(!teachingCrop||Farm.chore(teachingCrop).kind!=='Water'||ReidLessons.state(S).active!=='water'))return closeQ();
    const isTame=Q.req.op==='offer', plot=Q.req.op==='harvest'&&Q.req.page.view==='plot';
    const profession=isTame?'taming':Q.req.op==='job'?Q.req.skill:plot?'farming':'harvesting';
    const action=isTame?'tame':Q.req.unpaid?'nursery-practice':Q.req.op==='job'?'nursery':plot?'crop':'field';
    if(isTame&&!currentTame())return toast('This attempt has already changed.');
    let verdict;
    if(sql===null)verdict=null;
    else if(teachingCrop){
      const db=Engine.scratch(Q.task.careSheet.script);
      try{verdict=FirstDay.grade(db,Q.task,sql,Engine);}
      finally{db.close();}
    }else verdict=Engine.grade(Q.task,sql);
    if(verdict?.err?.startsWith('Internal:'))return toast(verdict.err);
    if(verdict?.err&&Q.workDecision&&!Q.syntaxError){
      recordAttempt(Q,Q.task,verdict,sql,{profession,activity:action,masteryReceipt:Q.workDecision.receipt});
      Q.syntaxError=true;
      $('#q-out').innerHTML='<p class="verdict err">'+esc(verdict.err)+' Fix it and try again.</p>';save();return showOut();
    }
    const power=verdict?workGrade(Q,verdict):automaticWork;
    const quality=power===automaticWork?1:power.err?0:QueryFeedback.power(power,{hint:Q.hint,shown:Q.shown});
    const bonus=independentlyBoosted(Q,verdict);
    const boost=bonus?(amount,cap)=>SqlMastery.quantity(amount,bonus,SqlMastery.actionRoll(Q.workDecision.receipt+':yield'),cap):null;
    Q.farmRoll ??= rnd();
    const historyBefore={historyTask:Q.historyTask,historyAttempt:Q.historyAttempt,
      historyPresentation:Q.historyPresentation,historyApplied:Q.historyApplied?.slice()};
    let result;
    const committed=farmCommit(()=>{
      if(Q.req.practice){
        result=DockCatPractice.resolve(S,A.world,Q.req,quality,FarmField.tameBars);
        if(!result)return 'This practice has already changed.';
        if(result.practice&&!ReidLessons.record(S,{type:'cat-training',species:'a11',success:true}))
          return 'This taming lesson is no longer active.';
      }else{
        result=FarmField.resolve(farmState(),S,Q.req,quality,Q.farmRoll,farmGain,boost,
          fieldContext(isTame?'taming':'field',Q.req.offering));
      }
      if(!result)return Q.req.op==='harvest'?'Check space in your Field Satchel and that the plant is still ready.':'This attempt has already changed.';
      if(teachingCrop&&(result.progress||result.practice)){
        if(!Farm.tend(teachingCrop,S.uid)||!ReidLessons.record(S,{type:'water',row:Q.teachingRow,care:teachingCrop.care}))
          return 'This teaching row has already changed.';
        result.message='Row '+Q.teachingRow+' watered. The soil is damp.'+(result.practice?' Unpaid practice complete.':'');
      }
      commitWorkSql(Q.workDecision);
      creditFarmProgress(result,Q.req,Q);
      if(verdict){
        const guided=Boolean(Q.teachingRow||Q.req.unpaid||Q.req.practice||farmTutorial(Q.req));
        recordAttempt(Q,Q.task,verdict,sql,{assisted:guided||Q.hint>0||Q.shown,role:guided?'guided':'ordinary',
          profession,activity:action,rpg:result.progress||result.practice?'success':'failure',masteryReceipt:Q.workDecision?.receipt});
        if(verdict.ok&&!guided)trainSql(verdict.used||[],Q.r,sql);
      }
      if(result.hit){
        S.hp=Math.max(0,S.hp-result.hit);
        if(!S.hp){S.stats.falls++;if(prepareDeath()===false)return false;}
      }
      return true;
    });
    if(committed!==true){
      Object.assign(Q,historyBefore);
      return toast(committed);
    }
    if(Q.workDecision?.consumesArm)clearWorkSql();
    if(result.xp>0&&result.xpOwner===S.uid&&result.before?.ok)showExperience(result.before,progressionView(),result.xp,'profession');
    if(S.deathPending){DG=null;surfaceBodies();Q.result=`<h2>Poison overcame you</h2><p>${esc(result.message)}</p>`;Q.then=wakeFromDeath;}
    else {
      const heading=result.tamed?'Tamed':result.spooked?'Spooked':quality===1?'Full result':quality>=.7?'Usable result':'Attempt failed';
      const sqlResult=verdict?(isTame?QueryFeedback.html(QueryFeedback.prepare(Q.task,sql,verdict,Engine,true),{power:quality}):
        verdict.err?'<p>'+esc(verdict.err)+'</p>':verdict.got?tableHTML(verdict.got,6):''):'';
      Q.result='<h2>'+heading+'</h2>'+(verdict?practiceGradeCaption(verdict):'')+'<p>'+esc(result.message)+'</p>'+
        (result.extra>0?'<p class="gold">SQL boost · +'+result.extra+(isTame?' trust':' samples')+'</p>':'')+sqlResult;
    }
    if(isTame)Q.tameOutcome={...result,startled:quality<.7};
    Q.nextFarm=result.next;Q.step='result';drawQ();Scene.refresh();
  }
  let farmFraction=0,farmSavedAt=0,farmTickWorld;
  function farmTick(dt,travel=false){
    if(!A||!sceneUp||sceneOwner!==S||!S.path||livePaused()||!$('#title').hidden||
      !$('#sheet').hidden||!$('#fight').hidden||!$('#enc').hidden||tab!=='world'||Scene.inShip())return;
    const f=farmState();
    if(farmTickWorld!==f){farmTickWorld=f;farmFraction=0;farmSavedAt=f.time;}
    farmFraction+=dt*1000;
    if(farmFraction<200)return;
    if(staleDevice()){farmFraction=0;return;}
    const ms=Math.floor(farmFraction), gold=f.gold, grown=[];
    if(S.progression?.era===1 && (travel||F?.busy)){
      const orders=orderState();
      if(travel)AdvancementOrders.credit(orders,S.uid,'profession',ms);
      if((travel&&!Scene.inInterior()&&!Scene.inShip())||F?.busy)AdvancementOrders.credit(orders,S.uid,'combat',ms);
    }
    const paid=Object.values(f.stands).some(s=>s.paid>=f.time)||Object.values(f.workers).some(w=>w.paid>=f.time);
    const cultivating=Farm.tiles(f).some(t=>t.crop&&!Farm.ripe(t.crop));
    const before=paid||cultivating?structuredClone(f):null;
    farmFraction-=ms;
    const settled=Farm.advance(f,ms,plant=>grown.push(plant));
    if(settled||grown.length){
      const world=A.worlds[A.world], oldSlot=world.slots[world.cur], skillSnapshots=new Map();
      for(const plant of grown){
        const actor=plant.carer===S.uid?S:A.slots.find(c=>c?.uid===plant.carer);
        if(!actor)continue;
        if(!skillSnapshots.has(actor))skillSnapshots.set(actor,structuredClone(actor));
        farmGain(actor,'farming',Farm.crops[plant.id].gate,1);
      }
      if(!save()){
        for(const [actor,snapshot] of skillSnapshots)Object.assign(actor,snapshot);
        world.farm=before; world.slots[world.cur]=oldSlot;
        return;
      }
      farmSavedAt=f.time;
      if(f.gold!==gold)renderHud();
    }else if(f.time-farmSavedAt>=5000&&(Farm.tileCount(f)||Object.keys(f.books).length||Object.keys(f.stands).length||Object.keys(f.sightings).length||Object.keys(f.patches).some(key=>key.startsWith('ecology:')))){
      if(save())farmSavedAt=f.time;
    }
  }
  function farmFieldEntities(region,site,ecologySite){
    if(!ready||!A||!S.path||S.tut<1||staleDevice()||document.hidden||!$('#title').hidden)return [];
    const lesson=ReidLessons.state(S);
    const lessonOats=region===1&&lesson.active==='oats'&&!lesson.gathered;
    const allowField=!gOn() || ['meet','activity','farewell'].includes(gid());
    if(!allowField&&!lessonOats)return [];
    let changed=false;
    const markChanged=()=>{changed=true;};
    const farm=farmState();
    const entities=lessonOats?FarmField.populateLessonOats(farm,site,markChanged):[];
    if(allowField)entities.push(...FarmField.populate(farm,region,site,rnd,markChanged,ecologySite));
    if(changed)save();
    return entities;
  }
  function farmSeedDrop(e,loot){
    const species=CreatureLoot.identity(e);
    if(!Object.values(Farm.crops).some(c=>c.carrier===species))return;
    const f=farmState(), life=combatLife(e);
    const shared=e.lifeKey&&f.drops[e.lifeKey];
    if(life.farmSeedResolved||shared&&shared.generation>=e.lifeGeneration)return;
    life.farmSeedResolved=true;
    const seed=Farm.seedDrop(f,species,rnd());
    if(seed)loot.farm={[seed]:1};
  }

  /* ---------- actions ---------- */
  function reidButton(label, action, attrs='') {
    return '<button class="btn" data-a="'+action+'" '+attrs+'>'+esc(label)+'</button>';
  }
  const reidWelcome = 'Whenever you want, I can show you where the wild oats grow, how to fish off the pier, how to look after a seed bed, how to brew a Healing Draught, or how to win the Dock Cat’s trust. Do them in any order you like, and if you want to stop halfway through, that’s totally fine.';
  const reidRepeat = [
    'Hey, there you are! What are we doing?',
    'Good timing. I’ve been talking to seedlings for an hour.',
    'What’s up?',
    'Seen anything cool out there? Tell me if you did. I mean it.',
    'Did you know herons stand on one leg to keep the other one warm? I think about that a lot. Anyway, what’s up?',
    'I found a mushroom this morning that smelled exactly like apricots. I didn’t eat it. I wanted to. I didn’t.'
  ];
  const reidReplies = {
    fine:['It was fine.','Fine is good! Fine is great, actually.'],
    rough:['Not really.','Yeah, she doesn’t. You’re still standing, though.'],
    unsure:['I don’t know yet.','That’s perfect. We’ll find out together.'],
    new:['I just got here. I don’t really have anything to do.','Yeah, that’s a rough way to show up somewhere. Okay, let’s find you something fun to do.'],
    why:['Why are you helping me?','Why wouldn’t I? Somebody showed me all this stuff when I was new. Besides, it’s way more fun with company.'],
    catGood:['She’s a good cat.','She’s a GREAT cat.'],
    catOnly:['It’s a cat.','Just a cat? Oh, we’re going to have to work on you.'],
    thanks:['Thanks, Reid.','Yeah. Any time. I mean that.'],
    next:['What now?','Now you go and explore! Every town has different fish and different mushrooms. Come back and tell me about them.'],
    lip:['Rip some what?','Lip! Fish lip! It means we’re going fishing!'],
    fish:['Let’s do it.','THAT’S the attitude.']
  };
  const reidReplyOptions = ids => ids.map(id=>({t:reidReplies[id][0],a:'reidreply',d:{id}}));
  function reidSeen(scene) {
    if(staleDevice()||!ReidLessons.see(S,scene))return false;
    save();
    return true;
  }
  function reidMenu(e, line, replies=[], objective='') {
    if(S.tut<1){
      reidSeen('early');
      return dlg(e,['Hey! You’re new. I’m Reid.','Have you been to see Odalys at the dojo yet? Go and say hi to her first, and then come back. I’ll be right here. These little guys need me.'],[bye]);
    }
    const progress=ReidLessons.state(S);
    if(ReidLessons.graduated(S)){
      return dlg(e,['That’s all five! Wild oats, a fish off the pier, a watered bed, a draught and a friend on the quay.',
        'I’m packing up for a long walk. If we cross paths out there, I’ll tell you what I’ve found.'],
        [{t:'Safe travels, Reid.',a:'reidfarewell'}]);
    }
    const options=Object.entries(ReidLessons.titles).map(([id,t])=>({
      t,n:ReidLessons.completed(S,id)?'Completed':progress.active===id?'In progress':'',a:'reidlesson',d:{id}
    }));
    if(progress.active==='fishing')options.unshift({t:'Open Tackle Box',a:'reidtackle'});
    if(progress.active || progress.atPier)options.push({t:'Pause this lesson',a:'reidlesson'});
    if(!line && e.atLessonPier && progress.active==='fishing')line=reidPierInstruction();
    if(!line && reidSeen('welcome')){
      const returned=progress.seen?.early;
      line=[returned?'You came back! Did Odalys go easy on you?':'Hey! I’m Reid. Reid Wagner. I help out here at the nursery. Welcome to Tallyport!',
        'So what do you like? Being outside? Fish? Dirt? I’m good with any of those.',
        progress.cat?'And I saw you saying hi to the cat on the quay. Good! You have your priorities right.':
          'Oh! Before anything else, have you met the cat down on the quay? Go and take a good look at her. She’s the best.',
        reidWelcome];
      if(!progress.cat)objective='Meet the Dock Cat on the quay. Find her free guide page inside your Tamer’s Kit.';
      replies=returned?['rough','fine','unsure','new','why']:['unsure','new','why'];
    }
    if(!line && progress.cat && reidSeen('cat')){
      line=['You saw her? What’d you think?','That page in your field guide gets better the more animals you find. Keep an eye out when you’re exploring.'];
      replies=['catGood','catOnly'];
    }
    if(!line && !progress.atPier && ReidLessons.completed(S,'fishing') && progress.seen?.pier && reidSeen('fishing-report')){
      line=['You caught a fish! That makes you a fisher now. Those are the rules.',
        'Keep the rod. There’s water all over this coast, and every town has different fish. Have fun!'];
    }
    const reports={
      oats:['Did you find some oats? Let me see!','Look at that. You put this in the ground and you get a whole new plant. I’ve done it a thousand times and I still think it’s amazing.'],
      water:['Row two! Look at that nice dark soil. She’s so happy.','You’re welcome! They don’t say thank you, so I say it for them.'],
      tonic:['Is that it? You made that? That’s great!','Hang on to it. Things out there bite, and not in the fun fishing way.']
    };
    if(!line){
      const report=Object.keys(reports).find(id=>ReidLessons.completed(S,id)&&!progress.seen?.[id+'-report']);
      if(report && reidSeen(report+'-report'))line=reports[report];
    }
    if(!line && S.farmGoods?.['specimen:fungus-liberty-cap'] && reidSeen('liberty-cap')){
      line=['Wait. Is that…? Dude. DUDE. You found a Liberty Cap! That is awesome.',
        'Have a good time. Don’t do anything I wouldn’t do.'];
      objective='Use Study on the Liberty Cap for a five-minute study XP bonus.';
    }
    if(!line && !progress.active && ReidLessons.completed(S,'oats') && reidSeen('mushrooms')){
      line=['Oh, and if you’re ever out foraging, keep an eye out for Liberty Caps. Little brown mushrooms with a pointy top. They grow out in the marsh near Brackwater, and in the woods by the river at Haverly. They’re super rare. I’ve only found a handful, ever.',
        'Let’s just say if you find one, you’re going to have a really good time. You’ll learn a lot. About yourself. About everything, really.',
        'And if you ever make it all the way to Aldermoot, there’s an even rarer one in the fields past the south gate. The Wavy Cap. Bring me one of those and we’ll talk.'];
    }
    dlg(e,line||reidRepeat[Math.floor((S.mv||0)/3)%reidRepeat.length],
      [...options,...reidReplyOptions(replies),bye],objective?'<p class="small">'+esc(objective)+'</p>':'');
  }
  const reidDirections={
    taming:{line:'Meet me by the cat on the quay. I’ve brought a little fish. Let her come to you, then try an offering.',
      objective:'Choose the Dock Cat on the quay and earn her trust.'},
    oats:{
      line:['Wild oats grow all over the place just outside town. Look for the patches that are ready to pick. They’re golden and a bit droopy, and — oh! Oh, is that a chanterelle by the fence? Hang on. Nope. Poisonous. Don’t eat that one. Anyway. Oats. Golden and droopy.',
        'When you’ve got some, take them to the baker at the farmers’ market. She buys oat bundles. Keep the seed, though. You’ll want that for planting.'],
      objective:'Tap a ready wild oat patch to forage. Then visit the farmers’ market and show your oats to the baker.'
    },
    fishing:{line:gift=>!ReidLessons.ownsRod(S)?'Lost your pole? Recover it from your body or get another at the fish counter.':
      [gift?'Oh, we’re FISHING? Here’s your free Tackle Box. I put a Split-cane Pole and two lures inside. The Hand-tied Rig is ready.':'All right, let’s go fishing!',
       'Open your Tackle Box, choose a pole and tap Equip pole. I’ll run with you to the end of the pier.'],
      objective:'Bag → Tackle Box → Poles. Equip a pole and a lure, then meet Reid at the end of the pier.'},
    water:{line:['We’ve got a seed bed here that’s just for learning, so don’t worry about messing anything up.',
      'Follow me into the garden. The care sheet at the end of the path tells you which row needs water.'],
      objective:'Open the care sheet at the nursery, then choose the row marked Water.'},
    tonic:{line:['Okay, this one’s indoors. Can we do it fast? It’s sunny out. I can feel the sun happening without me.',
      'The Harbour Workshop has everything you need to brew a Healing Draught. If it goes wrong, they’ve got plenty more supplies. The first bottle you get right is yours to keep.'],
      objective:'Use the indoor bench at the Harbour Workshop and choose Brew with the workshop’s supplies.'}
  };
  function reidSelect(id) {
    if(CE?.lessonRole!=='reid'||ReidLessons.departed(S)||S.tut<1||!farmReach(CE)||staleDevice())return;
    if(ReidLessons.completed(S,id))return reidReview(id);
    const gift=id==='fishing'&&!ProfessionInventory.view(S,A.world,'fishing').tier;
    const committed=farmCommit(()=>{
      if(gift&&!claimReidBox())return false;
      ReidLessons.select(S,id);
      ReidLessons.accompany(S,ReidLessons.state(S).active==='fishing');
      return true;
    });
    if(committed!==true)return toast(committed||'The lesson could not be saved.');
    delete CE.lessonHint;
    Scene.farmRefresh();
    const directions=reidDirections[id];
    if(directions)return reidMenu(CE,typeof directions.line==='function'?directions.line(gift):directions.line,[],directions.objective);
    reidMenu(CE,'Hey, there you are! What are we doing?');
  }
  function reidReview(id) {
    const reviews={
      oats:'Seeds go in the ground and bundles go to the baker. That’s the whole secret.',
      fishing:'Grab your rod, find some water, and rip some lip!',
      water:'Row two got her water. You can go and check on her whenever you like.',
      taming:'Give a nervous animal time. Offer its favourite food when it comes closer.',
      tonic:'You can brew more any time. Just bring your own supplies to the workshop.'
    };
    reidMenu(CE,reviews[id],[],id==='fishing'?'Equip your pole in the Tackle Box before you cast.':'');
  }
  function reidTarget() {
    switch(ReidLessons.state(S).active){
      case 'oats':return nearest(e=>ReidLessons.state(S).gathered?e.kind==='farmmarket'&&e.r===1:e.kind==='farmplant'&&e.farmKey===FarmField.lessonOatsKey);
      case 'fishing':
        if(!ReidLessons.ownsRod(S))return nearest(e=>e.kind==='boatseller'&&e.r===1);
        return SP('piercast');
      case 'water':return nearest(e=>e.kind==='farmnursery'&&e.r===1);
      case 'taming':return nearest(e=>e.lessonRole==='dockcat');
      case 'tonic':return nearest(e=>e.lessonBench);
      default:return null;
    }
  }
  function reidCat(e) {
    if(!farmReach(e)||staleDevice()||!ensureFieldKit(e,'taming'))return;
    const id=FieldJournal.dockCat;
    const saved=farmCommit(()=>{
      fieldObserved({owner:S,worldId:A.world,kind:'seen',book:'creatures',id,
        source:'farm:dock-cat',generation:e.life,site:{space:'world',region:e.r,x:e.fx,y:e.fy}});
      ReidLessons.record(S,{type:'cat'});
      return true;
    });
    if(saved!==true)return toast(saved);
    sheet('<h2>Dock Cat</h2><p>See its preferred food and learn how to approach it in your Tamer’s Kit.</p>'+
      '<button class="btn solid" data-a="fieldcatkit" data-entry="a11">Look inside Tamer’s Kit</button>'+
      (fieldPracticeCat()===e?'<button class="btn" data-a="fieldcatpractice">Practise with the Dock Cat</button>':''));
  }
  function reidOatsSheet() {
    if(CE?.kind!=='farmmarket'||CE.r!==1||!farmReach(CE)||!ReidLessons.state(S).gathered)return;
    sheet('<h2>Oats at the baker’s stall</h2><p>Oh, wild oats! Reid sent you, didn’t he? I’ll buy the bundles. You hang on to the seed.</p><p>Choose the part you’ll plant.</p>'+
      reidButton('Oat seed','reidoatscheck','data-part="seed"')+
      reidButton('Oat bundle','reidoatscheck','data-part="bundle"'));
  }
  function reidOatsCheck(part) {
    if(CE?.kind!=='farmmarket'||CE.r!==1||!farmReach(CE)||staleDevice()||ReidLessons.state(S).active!=='oats')return;
    if(part!=='seed')return toast('An oat seed grows into a new plant. Try again.');
    if(!ReidLessons.record(S,{type:'oats-buyer'}))return;
    save();
    sheet('<h2>Wild oats lesson complete</h2><p>Plant the seeds. The baker buys the oat bundles at this market.</p>'+
      reidButton('See the market','reidmarket'));
  }
  function reidCareSheet(e) {
    CE=e;
    const rows=ReidLessons.bed(S),done=ReidLessons.completed(S,'water');
    const request=FarmField.taskRequest(farmState(),S,'job',{view:'teaching',entity:e},'farming:0');
    const instruction=done?'Your row is damp.':request?.unpaid?
      'Today’s paid jobs are finished. You can still water the teaching bed as unpaid practice. Choose the row that needs water.':
      'Choose the row with dry soil.';
    sheet('<h2>Teaching bed care sheet</h2><p>'+instruction+'</p><ul class="goods">'+
      rows.map(({row,crop,damp})=>'<li>Row '+row+' · Oats · '+(damp?'Damp after watering':Farm.chore(crop).kind+' due')+
        (done?'':' '+reidButton('Water row '+row,'reidwater','data-row="'+row+'"'))+'</li>').join('')+
      '</ul>'+reidButton('Other nursery jobs','reidpractice'));
  }
  function reidWater(row) {
    if(CE?.kind!=='farmnursery'||CE.r!==1||!farmReach(CE)||ReidLessons.state(S).active!=='water')return;
    const crop=ReidLessons.bed(S).find(entry=>entry.row===row)?.crop;
    if(!crop||Farm.chore(crop).kind!=='Water')return toast('That row needs weeding. Check the sheet again for the one that needs water.');
    beginFarmQuery('job',{view:'teaching',entity:CE},'farming:0',row);
  }
  function reidBrew() {
    if(!ready||!CE?.lessonBench||!workshopReady(CE)||ReidLessons.state(S).active!=='tonic'||
        ReidLessons.completed(S,'tonic'))return;
    workbenchStarterKits(CE);
    if(!ProfessionInventory.quote(workshopContext('alchemy'),{kind:'add',ref:workshopTonicRef,count:1}).ok)
      return toast('Make room for the Healing Draught.');
    const recipe=RECIPES.find(row=>row.id==='tonic');
    openQ({kind:'craft',roll:true,csk:'alchemy',recipe,r:1,diff:diffOf(1),task:ReidLessons.workshopTask(),
      owner:S,world:A.world,reidBench:CE,title:'Brew a Healing Draught'});
  }

  document.addEventListener('input',e=>{
    if(!e.target.matches('[data-guide-filter]'))return;
    const query=e.target.value.toLowerCase().trim();
    for(const row of $('#sheet').querySelectorAll('.creature-book-row'))row.hidden=!row.textContent.toLowerCase().includes(query);
  });
  for(const kitId of ['alchemy','crafting'])registerProfessionKit(kitId,{
    getKitView:id=>WorkshopKitPanel.getKitView(id,workshopPanelContext(id)),
    act:({id,ref},context)=>WorkshopKitPanel.action(workshopPanelContext(context.kitId),id,ref)
  });
  const ACT = {
    workshoppurchaseequip: ({id})=>{
      if(!validShop()||!shopQuote||
          !shopCatalog.products.some(row=>row.name===Object.values(WorkshopKits.kits).find(kit=>kit.tool.id===id)?.tool.name))return;
      const kitId=Object.keys(WorkshopKits.kits).find(key=>WorkshopKits.kits[key].tool.id===id);
      if(!kitId)return;
      const context=workshopPanelContext(kitId);
      if(WorkshopKitPanel.action(context,'workshop-equip','tools/'+id)===true)restoreMerchantProducts();
    },
    workshopkit: ({id})=>{
      const bench=CE;
      if(!WorkshopKits.kits[id]||!workshopReady(bench))return;
      openProfessionKit(id,()=>{if(CE===bench&&workshopReady(bench))SH.bench();});
    },
    practicemenu: () => {
      if(PracticeBoot.active)return;
      leavingForPractice = true;
      location.assign(PracticeBoot.url('menu'));
    },
    practicechoose: d => { if(PracticeBoot.active)practiceDetails(d.id); },
    practiceselect: () => { if(PracticeBoot.active)practicePicker(); },
    practiceretry: () => { if(practiceRoute)location.reload(); },
    practiceactivities: () => { if(practiceRoute)location.replace(PracticeBoot.url('menu')); },
    practiceexit: () => { if(PracticeBoot.active)location.replace(PracticeBoot.url()); },
    practicefill: (d, button) => { if(practiceRoute)void fillPracticeSql(d.grade,button); },
    fishbookfilter:d=>fishingLocker('records',false,d.id),fishmarketfilter:d=>fishingLocker('records',true,d.id),
    fishcounteroffer:d=>openFishingCounter(d.id),
    fishpack:d=>fishingAction('pack',d.id),
    fishcounter:d=>{if(fishMarketReach())fishingLocker(d.id,true);},fishlocker:d=>fishingLocker(d.id),
    fishingtackle:()=>openProfessionKit('fishing'),
    fishequipbought:d=>{
      if(!validShop()||typeof d.id!=='string')return;
      const [store]=d.id.split(':');
      return fishingKitAction(store==='tools'?'fishing-select-pole':'fishing-select-lure',d.id).then(result=>{
        if(result&&!result.announcement)toast('Equipped');
        if(validShop())drawMerchantProducts();
      });
    },
    fishcargochoice:d=>resolveFishingLanding(d.id,d.stage,Number(d.revision),d.decision,d.replace),
    fishrig:d=>fishingAction('equip',d.id),fishretie:()=>fishingAction('retie'),
    fishbuy:d=>fishingAction('buy',d.id),fishloan:d=>fishingAction('loan',d.id),
    fishsell:d=>fishingAction('sell',d.id,Number(d.revision)),fishlegacy:d=>fishingAction('sellLegacy',d.id),fishunpack:d=>fishingAction('unpack',d.id),
    fisheat:d=>fishingAction('eat',d.id),fishrelease:d=>fishingAction('release',d.id),
    fieldsupplier(){
      if(CE?.kind!=='farmmarket'||!farmReach(CE)||$('#sheet').hidden||!$('#sheet [data-a=fieldsupplier]'))return;
      const vendor=CE;
      const offers=[];
      for(const [kitId,key] of [['field','hoe'],['taming','crook']]){
        const name=ProfessionKitView.kits[kitId].name;
        const {tier,rows}=ProfessionInventory.view(S,A.world,kitId);
        const tool=FarmField.tools[key];
        if(!tier)offers.push({name:'Starter '+name,ic:'sack',offer:()=>({amount:0,count:1,available:true}),
          commit:()=>{if(validShop()&&ensureFieldKit(vendor,kitId))farmScreen.open('market',vendor);}});
        const offer=(label,price,intent)=>offers.push({name:label,ic:'sack',
          offer:()=>{const q=ProfessionInventory.quote(inventoryContext(),intent);
            return {amount:price,count:1,available:q.ok||q.reason==='funds',destination:name};},
          commit:()=>{
            if(!validShop())return;
            const result=farmCommit(()=>{
              const c=inventoryContext(),q=ProfessionInventory.quote(c,intent);
              return q.ok&&ProfessionInventory.apply(c,q).ok;
            });
            if(result===true)farmScreen.open('market',vendor);
            else toast(result||'The offer changed.');
          }});
        if(tier&&tier<3)offer(name+' · Tier '+(tier+1),tier===1?150:750,{kind:'upgrade',kitId,tier:tier+1});
        if(tier&&!rows.some(row=>row.ref.id===tool.id))offer(tool.name,12,{kind:'buy',unitPrice:12,count:1,
          ref:{store:'tools',id:tool.id},item:{...tool,kitId,group:'tools'}});
      }
      shopSheet(vendor,'',offers,'',{title:'Field supplies',showEmpty:true});
    },
    fieldask:askTraveler,
    fieldmapback(){if(fieldMap&&reading(fieldMap.book)){const {restore}=fieldMap;fieldMap=null;restore();}},
    fieldlayer(d,button){
      if(!fieldMap||!reading(fieldMap.book)||!['range','pins'].includes(d.layer))return;
      const hidden=button.closest('.field-atlas').classList.toggle('hide-'+d.layer);
      button.setAttribute('aria-pressed',String(!hidden));
      if(hidden&&d.layer==='pins')$('#field-events').replaceChildren();
    },
    fieldcluster:d=>fieldCluster(+d.i),
    fieldwaypoint:fieldWaypoint,
    reidfarewell:leaveNursery,
    reidlesson:d=>reidSelect(d.id),
    reidreply:d=>{if(CE?.lessonRole==='reid'&&Object.hasOwn(reidReplies,d.id))reidMenu(CE,reidReplies[d.id][1]);},
    reidtackle:()=>{
      if(!SB||CE?.lessonRole!=='reid'||ReidLessons.state(S).active!=='fishing')return;
      closeSay();openProfessionKit('fishing');
    },
    reidwater:d=>reidWater(+d.row),
    reidpractice:()=>farmScreen.open('practice',CE),
    reidoats:reidOatsSheet,
    reidmarket:()=>farmScreen.open('market',CE),
    reidoatscheck:d=>reidOatsCheck(d.part),
    reidbrew:reidBrew,
    buycoastalskiff:buyCoastalSkiff,boathold:d=>openBoatHold(Number(d.id),d.mode),boatcargopick:d=>chooseBoatCargo(d.id),boatcargo:moveBoatCargo,
    reviewboatcharter:reviewBoatCharter,
    fieldtool:d=>takeFieldTool(d.id),
    backboatshop:()=>{if(boatQuote?.owner===S&&boatQuote.world===A.world)openBoatShop(boatQuote.regionId);},
    startboatcharter:startBoatCharter,returnboatcharter:d=>returnBoatCharter(Number(d.id)),
    charterwaypoint:d=>{
      if(!BoatCharters.active(S,A.world,Number(d.id)))return;
      if(!CMap.charterHome())return toast('The return waypoint could not be saved.');
      closeSheet();toast('Waypoint set for Tallyport boat seller.');
    },
    woodworker: () => woodworker(CE),
    buyhousegood: d => buyHouseGood(d.id),
    baghousegood: d=>{
      const row=HousingFurnishings.catalogItem(d.k);
      if(row)sheet(`<h2>${esc(row.name)}</h2>${weightDetail({store:'houseGoods',key:d.k},S.houseGoods?.[d.k]||0)}<p>Open Furnish inside your house to place it.</p>`);
    },
    household: ()=>homeSheet(Scene.householdContext()?.home),
    householdrecovery: recoveryScreen,
    recoverhousegood: d=>claimHouseholdGood(d.id),
    abandonhouse: d=>abandonHouse(d.id,d.confirm==='yes'),
    furnish: furnishingsScreen,
    furnishselect: d => startFurnishing(furnishingChoices[+d.i]),
    furnishmove: d => {
      const room=Scene.householdContext(), piece=room&&HousingFurnishings.pieces(room.home).find(p=>p.id===d.id&&p.transform.floor===room.floor);
      if(piece&&HousingFurnishings.editableBy(piece,S.uid))startFurnishing(piece,true);
    },
    furnishnudge: d=>alterFurnishing(tr=>{
      const step=tr.kind==='surface'?.1:tr.kind==='wall'?1:.5;
      tr.x+=d.id==='west'?-step:d.id==='east'?step:0;
      tr.y+=d.id==='north'?-step:d.id==='south'?step:0;
    }),
    furnishrotate: ()=>alterFurnishing(tr=>{
      tr.turn=(tr.turn+1)%4;
      if(tr.kind==='wall')tr.face=['north','east','south','west'][tr.turn];
    }),
    furnishcancel: ()=>{clearFurnishing();furnishingsScreen();},
    furnishcommit: commitFurnishing,
    furnishpack: d=>packFurnishing(d.id,d.confirm==='yes'),
    farmcmd:d=>farmScreen.act(d),
    farmhome:d=>{if(CE?.kind==='myhome'&&CE.hid===d.id&&farmReach(CE)&&homeById(d.id)&&ensureFieldKit(CE,'field'))farmScreen.open('home',CE);},
    farmgood:d=>{if(tab==='bag')farmScreen.openBagItem(d.k);},
    professionkit:d=>{if(tab==='bag')openProfessionKit(d.k);},
    professiontab:d=>changeProfessionRoute('tab',d.id),
    professionitem:d=>changeProfessionRoute('item',d.id),
    professionaction:runProfessionAction,
    professionback(){
      if(tab!=='profession')return;
      const frame=professionRoutes.back(S,A.world);
      if(frame)renderProfessionKit(frame.view);
      else closeProfessionKit();
    },
    professionbook:d=>{
      const route=tab==='profession'&&professionRoutes.current(S,A.world);
      if(route && ProfessionKitView.kits[route.kitId].book?.[0]===d.id)
        openKitGuide(route.kitId,d.id,d.entry);
    },
    farmfieldleaf(d){
      const leaf=FieldJournal.leaves(S).find(row=>row.code===d.k);
      if(tab==='bag'&&leaf)bagDocument(fieldPageName(leaf),
        '<p>Open the matching profession kit to add a loose page to its guide.</p>');
    },
    bagregionalmap(d){
      const r=+d.k;
      if(tab==='bag'&&CMap.ownedRegions().includes(r))
        bagDocument(region(r).name+' map','<p>Regional survey</p>','bagreadmap','Read map',r);
    },
    bagreadmap:d=>{if(tab==='bag'&&CMap.selectOwnedRegion(+d.k))ACT.tab({t:'map'});},
    baggrandatlas(){
      const atlas=CMap.atlasCustody();
      if(tab==='bag'&&atlas&&!atlas.home)
        bagDocument(atlasName,'<p>Unplaced household chart table. Install it from a house panel.</p>');
    },
    fieldcatkit(d){
      closeSheet();
      if(!ProfessionInventory.view(S,A.world,'taming').tier)return toast('Visit the Dock Cat on the quay for your free kit.');
      openProfessionKit('taming');
    },
    fieldcatpractice:()=>beginDockCat(fieldPracticeCat()),
    farmnext:d=>{
      const req=currentTame();
      if(!req||Q.step==='turn'||d.stamp!==TamingView.stamp(req))return;
      Q.req=req;Q.nextFarm=null;Q.tameOutcome=null;Q.result='';delete Q.farmRoll;delete Q.draft;
      Q.task=farmTask(Q.req);Q.title=Q.req.label;Q.step='turn';delete Q.syntaxError;
      Q.workDecision=prepareFarmWork(req);
      if(Q.workDecision&&!Q.workDecision.prompt)return runFarmQuery(null);
      drawQ();
    },
    farmsoothe:d=>{
      const req=currentTame();
      if(!req||Q.step==='turn'||d.stamp!==TamingView.stamp(req))return;
      let offering;
      if(!req.practice){
        offering=FieldKits.foodRefs(fieldContext('taming'),req.key).find(row=>FieldKits.refKey(row.ref)===d.ref)?.ref;
        if(!offering)return toast('Choose an available serving.');
      }
      const result=farmCommit(()=>(req.practice?DockCatPractice.soothe(S,A.world,req):
        FarmField.soothe(farmState(),S,req,fieldContext('taming',offering)))||'No serving can be used right now.');
      if(result!==true)return toast(result);
      Q.req=req.practice?DockCatPractice.request(S,A.world,req.page):
        FarmField.taskRequest(farmState(),S,'offer',req.page,req.key,fieldContext('taming'));
      Q.nextFarm=null;Q.tameOutcome=null;
      Q.result='<p>Patience restored.</p>';Q.step='tame-ready';drawQ();
    },
    farmleave:leaveTame,
    farmend:d=>{
      const req=currentTame();
      if(!req||req.practice||d.stamp!==TamingView.stamp(req))return;
      const result=farmCommit(()=>FarmField.abandon(farmState(),S,req)||'This attempt has already changed.');
      if(result!==true)return toast(result);
      closeQ();Scene.farmRefresh();toast('The animal retreated and the stall is free.');
    },
    combatbegin:d=>{if(d.id&&combatView())Combat.request(d.id);renderCombatUI(true);},
    combatback:()=>{stashFightDraft();if(combatView())Combat.cancel();renderCombatUI(true);fitPanel();},
    combatbook:d=>{if(d.slot!=null)techniqueSlot=+d.slot;techniqueFilter=null;openTechniqueBook();},
    techniqueslot:d=>{techniqueSlot=Math.max(0,Math.min(3,+d.slot||0));openTechniqueBook();},
    techniquefilter:d=>{if(Object.hasOwn(techniqueGroups,d.id))techniqueFilter=d.id;openTechniqueBook();},
    combatequip:d=>assignTechnique(d.id||null,Number(d.slot)),
    combatsupply:d=>{if(combatView()){Combat.setSupply(d.id);openTechniqueBook();}},
    combatsql:()=>{Combat.toggleSQL();renderCombatUI(true);},
    combatdetails:()=>{if(F?.live&&F.res)sheet('<h2 class="combat-details">Last action</h2>'+QueryFeedback.html(F.comparison,{power:F.queryPower,open:F.detailsExpanded!==false})+F.after.replace(/<div class="row end">[\s\S]*<\/div>$/,''));},
    queryhelp:()=>kbView('help'),
    skilltab:d=>{if(['skills','attributes','techniques','stats'].includes(d.id)){if(skillTab!==d.id)techniqueFilter=null;skillTab=d.id;render();$('#view').scrollTop=0;}},
    hidefromskills:()=>{ACT.tab({t:'world'});if(tab==='world')Combat.begin('hide');},
    charactersettings:()=>ACT.tab({t:'settings'}),
    weightunits:d=>{
      if (tab!=='settings' || !weightPrefs.choose(d.k)) return;
      render();
      $(`#view [data-a=weightunits][data-k=${d.k}]`)?.focus({preventScroll:true});
    },
    recordframes: () => {
      ACT.tab({ t: 'world' });
      if (tab === 'world') { Scene.startFrameCapture(); toast('Recording frame timing'); }
    },
    copyframes: async () => {
      const box = $('#frame-report');
      const report = Scene.finishFrameCapture();
      if (report) box.value = JSON.stringify(report);
      if (!box.value) return;
      try { await navigator.clipboard.writeText(box.value); toast('Frame report copied'); }
      catch { box.hidden = false; box.focus(); box.select(); toast('Copy the selected report'); }
    },
    ...CMap.actions,
    cmapwaypoint:d=>{
      const before=S.cartography?.waypoint?.id;
      CMap.actions.cmapwaypoint(d);
      const after=S.cartography?.waypoint?.id;
      if(after&&after!==before){curriculumPractical(S,'waypoint');save();}
    },
    snd: d => { const p = Sound.pref(); if (d.k === 'mu') Sound.setMu(!p.mu); else Sound.setFx(!p.fx); render(); },
    tab: d => {
      if(rankedBout || !NAV.some(t=>t[0]===d.t))return;
      retireCombatResult();
      if(F||Q||DU)return;
      if(tab==='profession'&&d.t==='world')return closeProfessionKit();
      if(tab==='profession')professionRoutes.clear();
      const previous=tab;
      if(PL&&d.t!=='world')ACT.placecancel();
      if(tab!==d.t){unCoach('map','ledger','hero','bag');if(d.t==='hero')techniqueFilter=null;}
      if(boatActive()&&!d.tasks){S.prologue=Prologue.viewed(S.prologue,d.t);document.querySelector('[data-guide-control="'+d.t+'"]')?.removeAttribute('data-guide-control');save();}
      tab=d.t;
      if(tab==='ledger'){lsub=d.tasks?'tasks':'grimoire';con.editing=false;}
      if(tab==='map')sel=S.region;
      closeSheet();render();
      if(tab!=='ledger')$('#view').scrollTop=0;
      if(tab==='world'&&previous!=='world'){
        const trigger=previous==='map'?$('#minimap'):previous==='settings'?$('#nav .settings-gear'):$('#nav [data-t="'+previous+'"]');
        trigger?.focus({preventScroll:true});
      }
    },
    sketch: () => sheet(`<h2>Tamsin's sketch</h2>${boatChart()}<p>This rough chart helped you find Tallyport. Your Map records the ground and landmarks you actually discover. It does not grant a survey or fast travel.</p>`),
    buildreport:buildFirstReport, lessonchange:lessonChange, startstudy:learnConcept, markteacher:markTeacher,
    learninghub: d => learningHub(+d.r||here()), learnspecialist:d=>specialistMenu(+d.r,d.id), learnconcept:d=>learnConcept(d), learnpractice:d=>learningPractice(d), learnshow:()=>learningHelp(true), learnnext:()=>{if(Q?.kind==='learning'){if(Q.boutDone)Q.practiceScore=[0,0];learningPractice({r:Q.r,spec:Q.specialist,continue:true});}},
    taskcontact:d=>{
      const choice=taskContacts;taskContacts=null;
      if(choice?.owner!==S)return;
      const e=choice.contacts[+d.i];closeSheet();
      if(e && (Scene.ents().includes(e)||Scene.guideEnt()===e))choice.interact(e);
    },
    opentasks:()=>ACT.tab({t:'ledger',tasks:true}),
    trackedtask:()=>{
      const row=trackedTasks().selected;
      if(!row)return;
      ACT.opentasks();
      focusTaskRow(row.taskId);
    },
    tracktask:d=>{
      const row=trackedTasks().rows.find(t=>t.taskId===d.id && t.status!=='complete');
      if(row&&selectTrackedTask(row.taskId))ACT.tab({t:'world'});
    },
    untracktask:d=>{
      if(trackedTasks().selected?.taskId!==d.id||!selectTrackedTask(false))return;
      render();
      focusTaskRow(d.id);
    },
    sub: d => { sub = d.s; render(); }, lsub: d => { lsub = d.s; con.editing=false; render(); }, sel: d => { sel = +d.r; render(); },
    masterytitle:masteryNavigate, masterycircle:masteryNavigate, masteryback:masteryNavigate,
    masterychart:masteryNavigate, masterycell:masteryNavigate, masterypractice:d=>masteryPractice(d.id),
    dojostudy() { lsub = 'grimoire'; ACT.tab({t:'ledger'}); },
    lichsentinel:()=>{
      if(CE?.kind!=='boss'||CE.r!==6||!S.boss[6])return;
      closeCard();dlg(CE,'“No, that’s the Crystal Sentinel. It guards the deepest part of the Crystal Vaults. I’ve never been down there. I’m told it isn’t much of a talker.”',[bye]);
    },
    sponsoroffer:()=>sponsorshipOffer(), sponsoraccept:acceptSponsorship, sponsordefer:deferSponsorship,
    varrickinfo:()=>CE?.kind==='boss'&&CE.r===1&&dlg(CE,
      ['“The Trials are fights, one in each of the eight towns. Win, and the Examiner there gives you that town’s mark. A candidate who earns all eight wins Tallyport its seat on the council.”',
       '“Anyone a town puts forward can take the Trials.”'],[{t:'Back to the offer',a:'sponsoroffer'},bye]),
    rankedoffer:openRankedOffer, rankedstart:startRankedBout, rankedconcede:()=>finishRankedBout(false,true),
    ferryboard: boardFerry,
    travel: d => CMap.actions.cmaptravel({ id: 'town' + (+d.r) }),
    journal: () => { retireCombatResult();if(!F)SH.journal(); }, act: () => Scene.act(), talk: () => CE && SH[CE.kind](CE), shop: () => CE && SH.stallkeep(CE), chat: () => { const e = CE; if (!e) return; closeSheet(); dlg(e, pick(e.kind === 'tavern' ? GOSSIP.concat(TALK.hint) : TALK.bark.concat(TALK.hint)), [{ t: 'Back to the goods', a: 'talk' }, bye]); },
    supply: d => {
      const tonic=d.k==='tonic', k=tonic?null:d.k, food=tonic?['Healing Draught',30,'draught']:FOOD[k];
      if(!food)return;
      const count=tonic?S.tonics:foodN(k), busy=F&&(F.busy||F.over);
      const view=DevelopmentPresentation.draught({count,health:S.hp,maxHealth:maxHp(),busy});
      const needSupply=tonic&&(F?.live||activePursuit())&&S.techniques?.supply!=='draught';
      const reason=view.reason||(needSupply?'Prepare a draught after reaching safety.':null);
      sheet(`<div class="supply-detail">${ico(food[2],count)}<p>Restores up to ${food[1]} health.</p></div>
        ${weightDetail(tonic?{store:'tonics'}:{store:'food',key:k},count)}
        ${reason?`<p id="supply-reason">${esc(reason)}</p>`:''}
        <button class="btn solid" data-a="${tonic?'tonic':'eat'}"${tonic?'':` data-k="${esc(k)}"`}
        ${reason?' disabled aria-describedby="supply-reason"':''}>${tonic?view.action:'Eat'}</button>`,
        {layout:'inventory',title:food[0]});
    },
    eat: d => { if(F||activePursuit())return toast('Lose your pursuer before eating. Food is for resting after combat.'); const k = (d && d.k) || 'meat'; if (!(foodN(k) > 0) || S.hp >= maxHp() || (F && (F.busy || F.over))) return; addFood(k, -1); const n = heal(FOOD[k][1]); save(); renderHud(); closeSheet(); toast(`Ate ${FOOD[k][0]}: +${n} health`); if (F) { barsF(); drawF(); } else render(); },
    buymeat: d => { const c = +d.c; if (S.gold < c) return; S.gold -= c; S.meat = (S.meat || 0) + 1; save(); renderHud(); toast('Bought a trail ration'); if (CE && SH[CE.kind]) SH[CE.kind](CE); },
    circlelesson:circleLesson,
    circleonward:()=>{
      if(!circleMasterContact())return;
      const copy=TownDialogue.towns[CE.r-1].circle.onward;
      dlg(CE,CE.r===8?copy[trialMarkCount()>=7?0:1]:copy,[back]);
    },
    circleorder:()=>circleMasterContact()&&CE.r===1&&dlg(CE,
      '“It’s where people come to learn SQL. There’s one in every town, and each has a master who teaches anyone who asks.”',
      [{t:'Why do you wear robes?',a:'circlerobes'},back]),
    circlerobes:()=>circleMasterContact()&&CE.r===1&&dlg(CE,
      '“Because I belong to an old order, and that’s what we wear. It’s not very interesting, I promise. Now, did you want to practice?”',
      [{t:'Practice SQL',a:'circlelesson'},back]),
    circlenovice:()=>CE?.kind==='npc'&&CE.r===1&&CE.i===1&&dlg(CE,
      ['“I’m her novice. It means I’m learning to teach one day. I’m not supposed to talk about it much, sorry. It’s not a big secret or anything, it’s just how they do things.”',
        '“You’ll find her in the Harbour Training Hall.”'],[back]),
    townquest:townQuestDialogue, townaccept:townAccept, townwork:d=>townStart(d.id), townclaim:townClaim,
    ask: d => { const t = CE.r, r = region(t), sp = Scene.spots(), tw = Scene.towns()[t], dir = p => p ? (Math.abs(p[1] - tw[1]) > Math.abs(p[0] - tw[0]) ? (p[1] < tw[1] ? 'north' : 'south') : (p[0] < tw[0] ? 'west' : 'east')) : 'out'; dlg(CE, d.k === 'place' ? `${TALK.place[t - 1].slice(0, -1)} The examiner’s ring is ${dir(sp['boss' + t])} of town, and ${DUNGEONS[t - 1].name} lies to the ${dir(sp['dun' + t])}."` : t===1&&CE.i===2?'“I was on the quay when the Marigold brought Ilva in, years ago now. Wenna Tull was the captain then. She had the Marigold before Bram did.”':SAY[t - 1][CE.i], [back]); },
    gossip: () => dlg(CE, pick(GOSSIP), [{ t: 'More', a: 'gossip' }, back]),
    pages: () => { coach('shop'); const t = here(); sheet(`<p class="eyebrow">${CIRCLE[t]} Circle</p><h2>Pages for sale ${qm('shop')}</h2><ul class="goods">${pageGoods(t).map(goodHTML).join('')}</ul>`); },
    buypage: d => { const p = pageById(d.id); if (!p || owned(p.id) || S.gold < p.price) return; S.gold -= p.price; S.pages[p.id] = 1;Techniques.normalize(S); save(); renderHud(); toast(`${p.name} added to your ${scrollBook(p)}`); if (marketSpecialty(CE) && marketSpecialty(CE).pages) countryStock(CE); else ACT.pages(); },
    scroll: d => { const p = pageById(d.id); if (!p || !S.scr[p.id]) return; sheet(`${scrollHTML(p,S.scr[p.id])}<p class="cap2">${esc(p.src)}.</p><div class="row end">${owned(p.id) ? '<p class="cap2">You already know this ability. A stallkeeper or travelling trader will buy the spare scroll.</p>' : `<button class="btn solid" data-a="inscribe" data-id="${p.id}">Add to the ${scrollBook(p)}</button>`}</div>`); },
    inscribe: d => { const p = pageById(d.id); if (p && inscribe(p.id)) { save(); toast(`${p.name} added to your ${scrollBook(p)}`); } closeSheet(); render(); },
    sellscroll: d => previewCommonSale('scroll:'+d.id),
    pick: d => {
      if(!CR||!$('#cr-name')||!PATHS.some(path=>path.id===d.id))return;
      CR.path=d.id;
      for(const button of document.querySelectorAll('.cr-path'))button.setAttribute('aria-pressed',button.dataset.id===CR.path);
      updateCreationNext();
    },
    crnext: () => {
      if(!CR?.path||!$('#cr-name'))return;
      CR.name=Prologue.cleanName($('#cr-name').value);
      if(!CR.name)return;
      CR.app??={body:0,build:0,skin:1,hc:1,hat:-1,wear:0,dye:0};
      creationAppearanceScreen();
      $('#title').scrollTop=0;
      $('.cr h2').focus({preventScroll:true});
    },
    crback: () => {if(CR)creationDetails();},
    begin: () => {
      if(!CR?.app||!$('[data-creation-step=appearance]'))return;
      const p=PATHS.find(path=>path.id===CR.path), nm=CR.name, rev=S.rev;
      const look=LOOK0[p.id]+CR.app.body;
      const slot = CR.slot != null && !A.slots[CR.slot] ? CR.slot : A.slots.findIndex(c => !c); if (slot < 0) return toast('All five slots are taken'); syncA();
      const main = A.main < 0 || !A.slots[A.main]; A.cur = slot; if (main) A.main = slot;
      resetTactics();S = linkS(fresh()); ReidLessons.captureHistoricPier(S); S.rev = rev; S.name = nm; S.path = p.id; S.look = look; S.app={...CR.app,hair:CR.app.body?9:5,beard:-1,headStyle:PaintedTwoBody.headStyle(CR.app.body),wear:p.id==='mage'?1:0}; Object.assign(S, CharacterLevels.newProgression(p.id)); Progression.normalize(S); S.hp = maxHp(); give(makeItem('common', 1, 'weapon', WSTART[p.id],{source:'starter'})); for (const id of { warrior: ['a1'], thief: ['a1', 'h1'], mage: ['s1'], crafter: ['a1', 'c1'] }[p.id]) S.pages[id] = 1; S.intro = 1; S.pos = null; S.prologue=main?{...Prologue.fresh(),named:true}:null; if(main)FirstDay.begin(S).stage='dojo';
      CR = null; DG = null; Q = null; F = null; if(sceneUp){guidePresentation=null;Scene.guideOff();} $('#enc').hidden = true; $('#fight').hidden = true; $('#nav').hidden = false; tab = 'world'; save();
      title();
      enterPreparedScene(()=>{hideTitle();render();if(main)coldOpen();else{gSkip();toast(`${nm} arrives in Tallyport`);}});
    },
    newgame: () => title(), totitle: () => title(), continue: () => hideTitle(),
    worldpick: d => selectWorld(+d.i), retryentry:()=>{if(entry?.error)runEntry(entry);},
    crturn: d => {if(CR)CR.direction=((CR.direction||0)+ +d.dir+8)%8;},
    crwalk: () => {
      if(!CR?.app)return;
      CR.moving=!CR.moving;
      const button=$('[data-a=crwalk]');
      button.textContent=CR.moving?'Stand':'Walk';
      button.setAttribute('aria-pressed',CR.moving);
    },
    playslot: d => playSlot(+d.i),
    newslot: d => {
      if(entry?.working)return;
      CR={path:null,name:'',slot:+d.i};
      creationDetails();
    },
    delpick: () => delPick(),
    delslot: d => deletionStart('character',+d.i), delworld:()=>deletionStart('world'), deleteverify:()=>deletionVerify(), deletecommit:()=>deletionCommit(),
    charactermenu:()=>characterMenu(), boatskiprescue:()=>boatAdvance('rescued'), boatname:()=>boatName(), boathome:d=>boatAdvance('home',d.id), boatnext:d=>boatAdvance(d.step), boatfeeling:d=>boatFeeling(d.feeling), boatmanifest:()=>boatManifest(), boatmenu:()=>returnCharacters(),
    skipguide: () => { if(boatActive())return boatLand(true); hideTitle(); gSkip(); }, gskip: () => gSkip(),

    djboard: () => { closeSay(); djBoard(Scene.inHall()); }, djsign: () => { const r=Scene.inHall();if(!r||$('#sheet').hidden||!$('#sheet [data-a=djsign]'))return;const paid=farmCommit(()=>!!Dojo.enterBracket(S,r,rnd));if(paid!==true)return; closeSheet(); Scene.refreshHall(hallFill(r)); toast('You’re in the bracket'); render(); setTimeout(() => djBoard(r), 300); },
    djfight: () => { if (S.djb && S.djb.r === Scene.inHall()) djFight(); }, djmaster: () => { const r = Scene.inHall(), M = Scene.find(x => x.kind === 'master'); if (r && M && DJ(r).champ) boutStart(r, 4, Dojo.MASTERS[r - 1], M); },
    djilva: () => { const r = Scene.inHall(), M = Scene.find(x => x.kind === 'master'); CE = M; dlg(M, Dojo.SAY[r - 1].ilva.join(' '), [bye]); },
    djwatch: () => { const pr = Scene.ents().filter(x => x.spar); if (pr.length < 2) return; closeSay(); duOpen({ mode: 'watch', r: Scene.inHall(), a: pr[0], b: pr[1] }); },
    dudone: () => { duClose(); }, dunext: () => { if (DU) duRound(); }, duyield: () => { if (DU && DU.mode === 'duel') duEnd(1); }, duover: () => { if (DU) boutOver(); },
    odx: d => odx(+d.n),
 legacytraining:()=>{
      if(!S.firstDay && gid()==='bag' && S.gk && !itemById(S.gk) && CE?.kind==='guide' && SB && !staleDevice()){
        closeSay();S.gd=gix('page');save();gEnter();
      }
    }, firstdayranks:()=>{
      if(CE?.kind!=='odalys' || !S.firstDay?.dojoReturn)return;
      const lines=['“A ranked bout is a fight with the master on the dojo floor. Hesper’s is the first. Win here to open the next town’s bout. There are eight in all.”','“Practice is free. The tournament board is for a separate bracket with an entry fee.”'];
      if(isMain()&&!SliceTrials.sponsored(S))lines.push('“After your first ranked win, Hesper can sponsor you in the Trials. You can also ask Varrick at the ring before you fight her.”');
      dlg(CE,lines,[bye]);
    }, firstdayadvance:d=>firstDayAdvance(d.step), guidefarewell:d=>guideFarewell(d.reply), gnext: () => { closeSay(); if (gid() === 'fish') gDone('fish'); }, bankopen: () => { closeSay(); bankSheet(CE); },
    tonic: () => {
      if(F?.live||activePursuit()){
        if(S.techniques?.supply!=='draught')return toast('Prepare a draught after reaching safety.');
        return Combat.begin('supply');
      }
      if(F)return combatDraught();
      if(S.tonics<1||S.hp>=maxHp())return;
      if(HOST.combatEnabled()){
        ACT.tab({t:'world'});
        return Combat.begin('drink');
      }
      S.tonics--;const n=heal(30);save();closeSheet();render();toast('Drank a Healing Draught: +'+n+' health');
    },
    buybandages: d => {const c=+d.c;if(!CE||!Number.isFinite(c)||c<1||S.gold<c)return;S.gold-=c;S.bandages=(S.bandages||0)+5;save();renderHud();toast('Bought five bandages');if(CE.kind==='healer')SH.healer(CE);else countryStock(CE);},
    buytonic: d => { const c = +d.c; if (S.gold < c) return; S.gold -= c; S.tonics++; save(); renderHud(); toast('Bought a Healing Draught'); if (CE && SH[CE.kind]) SH[CE.kind](CE); else closeSheet(); },
    rest: d => {if(activePursuit())return toast('Lose your pursuer before resting.'); const cost = +d.c || 4 * here(); if (S.gold < cost || S.hp >= maxHp()) return; S.gold -= cost; S.hp = maxHp(); save(); renderHud(); closeSheet(); toast('Rested. Full health'); },
    exitdungeon: () => DP.exit(), dtravel: d => DP.travel(d.id), dreturn: d => DP.startReturn(d.id), dstealcache: d => DP.stealCache(d.id), dopen: d => DP.open(d.id),
    contract: d => { if (!ready) return toast(engineErr || 'The Ledger is still opening'); START.contract(d); },
    start: d => { if (!ready) return toast(engineErr || 'The Ledger is still opening'); START[d.k](d); },
    saynext: sayTap, saymore: moreConversation, sayback: previousPassage, saydismiss: () => closeSay(true),
    rivalprizes() {
      if (!SB?.done || SB.speaker?.kind !== 'rival') return;
      const e = SB.speaker, v = rival(e.r), pid = 'h' + e.r + 'r';
      sheet(`<h2>${esc(e.name)}’s prizes</h2>${lootHTML(v.item)}${GearScreen.details(v.item, {owned:false})}${!owned(pid) && !S.scr[pid] ? scrollHTML(pageById(pid)) : ''}<p>Carries ${v.gold} gold.</p><button class="btn" data-a="talk">Back to conversation</button>`);
    },
    sayreplies: d => { if (SB?.done) { SB.replies = Math.max(0, SB.replies + Number(d.step)); showReplies(); } },
    closesheet: () => $('#sheet [data-sql-picker]')?returnSandboxQuery():closeSheet(), run: () => { if (ODX?.phase === 'run') return advanceLessonSpar(); if (DU) return duRun(); if (FI) fiRun(); else if (WH) whRun(); else if (BJ) bjRun(); else if (PK) submitPokerRead(); else if (Q) runQ(); else if (F) runF(); },
    eroffer: () => {
      const e=CE, date=dayKey(), offer=homeErrandOffer(e,date);
      if(!offer)return;
      coach('errand');
      dlg(e,offer.line,[{t:'I will do it',a:'eraccept',
        d:{id:e.hid,date,beginner:offer.beginnerDeliveryDay?'yes':'no'}},{t:'Not today',a:'closesheet'}],
        '<p>Reward '+coin(offer.gold)+' gold</p>');
    },
    eraccept: async d => {
      const e=CE, date=dayKey(), actor=S, world=A.world;
      if(d.id!==e?.hid||d.date!==date)return toast('Ask about today’s errand.');
      const offer=homeErrandOffer(e,date);
      if(!offer||d.beginner!==(offer.beginnerDeliveryDay?'yes':'no'))return toast('Ask about today’s errand.');
      if(offer.beginnerDeliveryDay){
        const saved=await beginnerDeliveryCommit(()=>{
          if(dayKey()!==date||!farmReach(e)||!homeErrandOffer(e,date)?.beginnerDeliveryDay)return false;
          S.er.a[e.hid]=offer;
          return true;
        });
        if(S!==actor||A.world!==world)return;
        if(!saved)return toast('The errand could not be saved.');
      }else{
        S.er.a[e.hid]=offer;
        save();
      }
      closeSay();
      Scene.refresh();
      toast('Errand taken: '+offer.what.split(',')[0]);
    },
    erdrop: d => { delete S.er.a[d.id]; save(); render(); },
    ctrade: () => CE && countryStock(CE), buyfood: d => { const c = +d.c; if (S.gold < c) return; S.gold -= c; addFood(d.k, 1); save(); renderHud(); toast('Bought ' + FOOD[d.k][0]); if (CE) countryStock(CE); },
    buymat: d => { const c = +d.c, e = CE; if (!e || S.gold < c) return; S.gold -= c; S.mats[e.r] = have(e.r) + 1; save(); renderHud(); toast('Bought ' + MATS[e.r]); countryStock(e); },
    buykey: d => { const c = +d.c, e = CE; if (!e || S.gold < c || !S.cs[e.hid] || !S.cs[e.hid].key) return; S.gold -= c; S.hints++; S.cs[e.hid].key = 0; save(); renderHud(); toast('Bought a Hint Key'); countryStock(e); },
    buygear: d => { const e = CE, st = e && S.cs[stockId(e)], it = st && st.items[+d.i]; if (!it || (d.stock && it.id !== d.stock) || S.gold < price(it)) return; if (S.inv.length >= 60) return toast('Your bag is full'); S.gold -= price(it); st.items.splice(+d.i, 1); give(it); save(); renderHud(); toast('Bought ' + it.name); countryStock(e); },
    sellhides: () => { const e = CE, n = have('hide'); if (!e || !n) return; const g = n * SETTLE[e.role].hides * e.r; S.mats.hide = 0; S.gold += g; save(); renderHud(); toast(`Sold ${n} hide${n === 1 ? '' : 's'} for ${g} gold`); countryStock(e); },
    song: () => { const e = CE, c = e ? 3 * e.r : 0; if (!e || S.gold < c) return toast('Not enough gold'); S.gold -= c; const n = heal(12); save(); renderHud(); dlg(e, pick(GOSSIP), [bye]); toast(`A song: +${n} health`); },
    fishpractice:d=>{const site=Scene.fishingPracticeSite(d.id);if(site)SH.fish(site);},
    cast: d => CE && ReidLessons.hasEquippedRod(S) && fishOpen(CE, +d.i), fiagain: () => { const e = FI && {...FI.e,fid:FI.e.targetFid}; if (!e) return; fiClose(); CE = e; SH.fish(e); }, fileave: () => { if (FI) fiClose(); },
    whopen:d=>whOpen(+d.r),
    whmode:d=>{if(WH?.practice&&['study','bet'].includes(d.m)){if($('#sql'))WH.draft[WH.mode]=$('#sql').value;WH.mode=d.m;whDraw();}},
    whspin:whSpin,houseleave:()=>houseClose((WH||BJ||{}).net),
    bjopen:d=>bjOpen(+d.r),bjbet:bjBet,bjmove:bjMove,bjcount:bjCount,bjback:bjBack,bjagain:()=>bjRun(true),
    casinoexercise:d=>{
      if(!['blackjack','bet','wheel'].includes(d.id)||Q||F)return;
      if(d.id==='blackjack')return bjOpen(1,true);
      whOpen(1,true);
      if(d.id==='bet')ACT.whmode({m:'bet'});
    },
    exammenu:d=>exams.menu(d.exam), examstart:d=>exams.start(d), examanswer:d=>exams.answer(d),
    examreview:d=>{examReviewTrack=d.exam;examReviewPage=+d.page||0;render();},
    casino: () => CE && SH.casino(CE), pkrules: d => pkRules(+d.r || here()), pksit: d => pkSit(+d.r, +d.n, +d.table||0), pkleave: pkLeave,
    pknext: () => {
      const h=PK?.h;
      if (!h?.over || PK.finish) return;
      if(PK.open)capitalLock(()=>{if(PK?.h===h)capitalDeal();}); else pkDeal();
    },
    pkact: d => {
      if (!PK?.open) return pkMe(d.t);
      const hand=PK.h, action=PK.log.length;
      capitalLock(()=>{if(PK?.h===hand && PK.log.length===action)pkMe(d.t);});
    },
    capitalroom: capitalRoom, capitalenter: () => capitalLock(()=>capitalStart(false)), capitalresume: () => capitalLock(()=>capitalStart(true)),
    capitalforfeit: () => capitalForfeit(false), capitalconfirm: () => capitalLock(()=>capitalForfeit(true)), pkread: pkRead, pkback: () => { if (PK) { PK.reading = false; pkDraw(); } },
    pkhistory: () => { if (PK) { PK.history = !PK.history; PK.showPrevious = false; pkDraw(); } },
    pkrecord: d => { if (PK?.history) { PK.showPrevious = d.last === '1'; pkDraw(); $('.tally-dock').scrollTop = 0; } },
    pksize: d => { if (!PK || PK.busy || PK.h.over || PK.h.to !== 0) return; const L = Poker.legal(PK.h); PK.size = d.bb ? Math.min(L.maxTo, Math.max(L.minTo, Math.ceil(+d.bb * PK.bb))) : d.f ? pkPreset(L, +d.f) : Math.max(L.minTo, Math.min(L.maxTo, PK.size + (+d.d) * PK.bb)); pkDraw(); },
    clear: () => { const ta = $('#sql'); if (ta) { ta.value = ''; kbGrow(); kbFocus(); } },
    showblocked: () => { S.showb = !S.showb; save(); Scene.showBlocked(S.showb); toast(S.showb ? 'Blocked ground shows red' : 'Blocked ground tint off'); render(); },
    ftip: () => {
      if (!F?.task?.tip || F.noHint || F.hints.some(h=>h.includes('class="fh tip"'))) return;
      F.readinessHelp=true;
      F.hints.unshift(`<p class="fh tip">${esc(F.task.tip)}</p>`);
      $('#f-hint').innerHTML=F.hints.join('');
      if(KB.list==='help')kbDraw();
      fitPanel();
    },
    inspectlootgear: d => {
      const part = LB?.L[+d.i];
      if (part?.k !== 'item' || part.taken) return;
      LB.scroll=$('.sheet-card').scrollTop;
      const stuck=LB.e.kind!=='corpse'||!(LB.e.decay>0);
      const needsRoom=S.inv.length>=60&&(LB.bodyId||part.it.huntFind||part.it.advancement);
      const full=S.inv.length>=60;
      sheet(`${lootHTML(part.it)}${GearScreen.details(part.it, {owned:false})}
        ${stuck?'<p>This loot has expired.</p>':needsRoom?'<p>Make room in your bag to take this item.</p>':
          full?'<p>Your bag is full. Taking this item will sell it for gold.</p>':''}
        <div class="row end menu-actions"><button class="btn solid" data-a="lootone" data-i="${+d.i}"${stuck||needsRoom?' disabled':''}>Take item</button></div>`,
        {layout:'inventory',title:part.nm,corpseLoot:!LB.e.mine,back:MenuFrame.back('Back to loot',`data-a="backlootgear" data-i="${+d.i}"`)});
      $('#sheet [data-a=backlootgear]').focus({preventScroll:true});
    },
    backlootgear: d => {
      if(!LB)return;
      const scroll=LB.scroll||0;
      lootDraw();
      $('.sheet-card').scrollTop=scroll;
      $(`#sheet [data-a=inspectlootgear][data-i="${+d.i}"]`)?.focus({preventScroll:true});
    },
    lootone: d => { lootTake(+d.i); lootDone(); }, lootall:lootAll, lootclose: () => { LB = null; closeSheet(); },
    coachok: () => { $('#coach').hidden = true; }, why: d => { const el = $('#coach'); el.innerHTML = `<p>${esc(HELP[d.id] || '')}</p><button class="btn sm solid" data-a="coachok">Got it</button>`; el.hidden = false; },
    sbeat: () => storyNext(), storyreply:d=>storyReply(+d.i), letter: ilvaLetter, ilvaarchive: ilvaArchive, ilvavisit: ilvaVisit,
    ilvaoptiona: () => ilvaChoose('home'), ilvaoptionb: () => ilvaChoose('stay'),


    bankback: () => bankSheet(),
    architectstock:architectSheet,quoteestate:d=>estateQuoteBlueprint(d.id),confirmestate:d=>estateConfirmBlueprint(d.token),
    estatestall:d=>beginEstateGround('stall',d.id),estateplot:d=>beginEstateGround('plot',d.id),
    estateupgrade:d=>{
      const h=homeById(d.id), blueprint=h&&nextEstateTier(h);
      if(blueprint&&CE?.hid===h.id&&farmReach(CE))startEstatePreview('upgrade',{home:h,blueprint});
    },
    estateenter:d=>{
      const h=homeById(d.id);
      if(!h||CE?.hid!==h.id||!farmReach(CE))return;
      closeSheet();Scene.enterEstate(h);
    },
    estaterelocate:d=>{
      const h=homeById(d.id), blueprint=estateStyle(h||{});
      if(!blueprint||h.layout===2||CE?.hid!==h.id||!farmReach(CE))return;
      startEstatePreview('relocate',{home:h,blueprint});
    },
    placedeed: d => startPlace(d.token), placecancel: () => { PL = null; Scene.ghost(null); placeBar(); },
    placego: () => {
      const g = Scene.ghostNow();
      if (!PL || !g) return;
      if(PL.kind)return confirmEstatePlacement(g);
      if(staleDevice())return toast('A newer save is open. Reload before continuing.');
      const index = deedIndex(PL.deedUid);
      if (PL.owner !== S || PL.world !== A.world || index < 0) return ACT.placecancel();
      g.why = Scene.homeFits(g.x, g.y, g.w, g.h);
      if (g.why) return placeBar();
      const n = S.homes.length + 1;
      const h = { id: 'h' + Date.now().toString(36) + '-' + rid().toString(36), shape: PL.shape, mat: PL.mat, x: g.x, y: g.y, w: g.w, h: g.h, r: Scene.region(), wall: PAINT.wall[0][1], roof: PAINT.roof[0][1], pad: 0, chest: [], furnishings:HousingFurnishings.newHouse(), name: n === 1 ? 'Your home' : 'Home ' + n };
      const result=farmCommit(()=>{
        S.deeds.splice(index,1);
        S.homes.push(h);
        return true;
      });
      if(result!==true)return toast(result);
      Scene.addHome(h);
      ACT.placecancel(); toast('Built. Tap the door to go in.');
    },
    paint: d => { const h = homeById(d.h); if (!h || !['roof','wall'].includes(d.k) || !PAINT[d.k].some(p=>p[1]===d.c) || h[d.k] === d.c) return; if (funds() < PAINT_C) return toast(`A coat of paint costs ${PAINT_C} gold`); pay(PAINT_C); h[d.k] = d.c; Scene.dropHome(h.id); Scene.addHome(h); CMap.restore(); save(); homeSheet(h); },
    hbed: d => {if(activePursuit())return toast('Lose your pursuer before resting.'); const h = homeById(d.h); if(!h||!canSleep(h))return; const feather=h.fbed||craftedPiece(h,'bed'); heal(maxHp()); S.mana=Progression.maxMana(S);S.stamina=maxStamina(); if (feather) S.rest = Date.now() + 60 * 60000; save(); renderHud(); toast(feather ? 'You sleep well. Full health, and well rested for an hour.' : 'You sleep. Full health.'); homeSheet(h); },
    hup: d => { const h = homeById(d.h); if (!h||d.k==='fbed'&&!canSleep(h)) return; const k = d.k, c = k === 'xch' ? xchC(h) : k === 'fbed' ? BED_C : GARDEN_C; if (funds() < c || (k === 'xch' && (h.xch || 0) >= 4) || (k !== 'xch' && h[k])) return; pay(c); if (k === 'xch') h.xch = (h.xch || 0) + 1; else h[k] = 1; save(); renderHud(); toast('Done. ' + (k === 'xch' ? 'Another chest.' : k === 'fbed' ? 'A feather bed.' : 'A garden out back.')); homeSheet(h); },
    hpick: d => { const h = homeById(d.h); if (!h || !h.garden || h.gday === dayKey()) return; h.gday = dayKey(); const o = { food: {}, mats: { [h.r]: rint(2, 3) } }; o.food[pick(['apple', 'loaf', 'honey', 'cheese'])] = 2; const g = grant(o); save(); renderHud(); toast(bitsOf(g).join(' · ')); homeSheet(h); },
    hpad: d => { const h = homeById(d.h); if (!h || h.pad || !(S.runes > 0)) return; S.runes--; h.pad = 1; Scene.dropHome(h.id); Scene.addHome(h); CMap.restore(); save(); toast('The pad is set. Teleport here from the Map.'); homeSheet(h); },
    hput: d => { const h = homeById(d.h); if (!h || h.chest.length >= hCap(h)) return toast('The chest is full'); const i = S.inv.findIndex(it => it.id === d.id); if (i < 0) return; h.chest.push(S.inv.splice(i, 1)[0]); save(); homeSheet(h); },
    htake: d => { const h = homeById(d.h); if (!h) return; if (S.inv.length >= 60) return toast('Your bag is full'); const i = h.chest.findIndex(it => it.id === d.id); if (i < 0) return; S.inv.push(h.chest.splice(i, 1)[0]); save(); homeSheet(h); },
    tphome: d => { if(Scene.piloting())return toast('Land your skiff first.'); const h = homeById(d.h); if (!h || !h.pad) return; if (F || Q) return toast('Not in a fight.'); if (sceneUp && Scene.find(e => e.chase > 0)) return toast('Not while something is chasing you.'); const p = Scene.homeDoor(h.id); DG = null; S.dungeon = null; S.interior=null; tab = 'world'; Scene.load(p || [h.x, h.y + h.h + 1], h.r); S.pos = Scene.pos(); S.region = sel = Scene.region(); save(); render(); toast('You step off the pad at ' + h.name + '.'); },
    bankmode:d=>{if(currentBank())bankSheet(null,d.id);},bankgold:d=>bankMoney(d.id),
    bdep:d=>transferBankGold('deposit',d),bwd:d=>transferBankGold('withdraw',d),
    bstore:d=>transferBankGear(d.id,true),btake:d=>transferBankGear(d.id,false),
    help: () => helpSheet(), hint: () => takeHint(), fhint: () => fHint(), fshow: () => fShow(), fshowconfirm:()=>{closeSheet();fShowConfirmed();}, ftables: () => tablesSheet(), klog: () => { S.klog = !S.klog; save(); toast(S.klog ? 'Key log on: it shows under the query box' : 'Key log off'); const ta = $('#sql'), q = ta && ta.parentNode; if (q) { const old = $('#klog'); if (S.klog && !old) ta.insertAdjacentHTML('afterend', '<p id="klog" class="klog">Key log: tap keys and it fills in here</p>'); if (!S.klog && old) old.remove(); } closeSheet(); },
    qleave: () => closeQ(), qturn: () => { if (Q) { Q.step = 'turn'; drawQ(); } }, qnext: () => { const id = Q && Q.nextId; if (!id) return; Q = null; START.contract({ id }); },
    practicepage: () => {
      if (Q?.step !== 'dummy-choose') return;
      Q.title = Q.practicePage = S.seen['intro.dummyAction'] = starterAction();
      Q.step = 'i1';
      cmdTeach('intro');
      save();
      drawQ();
    },
    reviewintro: () => {showFirstSqlReference(); },
    intropractice: openDummyQuiz, firstattack: beginFirstQuiz, cargostep: d => advanceCargo(d.step),
    sparpause: toggleLessonSpar, sparadvance: advanceLessonSpar, sparreplay: startLessonSpar,
    sparskip: () => closeLessonSpar(true), sparexit: () => closeLessonSpar(false),
    introcheck: d => introCheck(d), introcontinue: () => { if (!Q || Q.step !== 'practice-result') return; Q.i++; Q.task = REPS[Q.i]; Q.tries = 0; Q.step = 'turn'; drawQ(); },
    qstep: d => {
      if(!Q)return;
      Q.bout='';
      if(d.s==='write'){
        if(Q.kind==='firstpractice')S.seen['intro.dummyLesson']=1;
        else if(Q.kind==='intro'){S.seen['intro.assembled']=1;Q.tasks=REPS;}
        Q.step='turn';cmdTeach('intro');save();
      }else Q.step=d.s;
      drawQ();
      const body=$('#enc .q-body');if(body)body.scrollTop=0;
    },
    fbackstab: () => pickBackstab(),
    fprize: d => {if(F&&F.act==='steal'&&!F.busy){const old=F.prize==='prize'?15:0;F.prize=d.id==='prize'?'prize':'purse';F.bonus=(F.bonus||0)+old-(F.prize==='prize'?15:0);drawF();}}, fstance: d => {if(F&&!F.busy){const p=bestPage('arms');if(p)pickPage(p.id,d.id);}}, futility: d => combatUtility(d.id), fscroll: () => {if(F&&!F.busy){F.scroll=!F.scroll;drawF();}}, fmaneuver:d=>pickPage(d.id,d.stance), fpage: d => pickPage(d.id,d.stance||'strike'), fsteal: () => Combat.request('steal'),
    fcompare: () => {
      if(LB?.victory && $('#sheet .lootbox')){
        const card=$('#sheet .sheet-card'), scroll=card.scrollTop;
        LB.victory.compareOpen=!LB.victory.compareOpen;
        lootDraw();
        card.scrollTop=scroll;
        card.querySelector('[data-a=fcompare]')?.focus({preventScroll:true});
        return;
      }
        if(!F)return;
      F.compareOpen=!F.compareOpen;
      if(F.st==='prompt')drawFightRepair();
      else if(F.live&&!F.over){F.detailsExpanded=F.detailsExpanded===false;ACT.combatdetails();}
      else drawF();
    },
    livecontinue:()=>Combat.cancel(),fchoose: () => { if(F?.live)return Combat.cancel();if (F && !F.busy && !F.over) { stashFightDraft();F.st = 'choose'; drawF(); } }, fdone: () => closeF(), flee: () => flee(),
    cardno: () => { closeCard(); render(); },
    atlas: () => sheet('<h2>Tables of the Great Ledger</h2>' + atlasHTML()),
    peek: d => { const r = Engine.peek(d.t); sheet(`<h2>${d.t}</h2><p class="cap2">First four rows.</p>${tableHTML(r)}<div class="row end"><button class="btn sm quiet" data-a="atlas">All tables</button></div>`); },
    sqlwork:()=>{toggleWorkSql();if($('#sheet .fishing-inspection')&&workWater)inspectFishingWater(workWater);
      else if(CE?.kind==='bench')SH.bench();else render();},
    benchsection:d=>{if(['equipment','alchemy'].includes(d.id)){benchSection=d.id;SH.bench();}},
    slot:d=>{if(craftSlots.includes(d.s)){benchSection='equipment';benchSlot=d.s;benchMaterial='';SH.bench();}}, craftshape:d=>{if(craftShapes[d.id]){benchArchetype=d.id;benchMaterial='';SH.bench();}},craftmaterial:d=>{if(EquipmentRules.eligibleMaterials(craftTemplate(),here()).some(m=>m.id===d.id)){benchMaterial=d.id;SH.bench();}},
    craft: d => {
      const recipe=RECIPES.find(row=>row.id===d.id), r=here(), page=bestPage('craft');
      if(!recipe||recipe.minR>r)return;
      const variant=recipe.id==='tonic'&&d.variant===WorkshopKits.alternate?d.variant:undefined;
      const workQuote=standardCraftQuote(recipe,r,page,variant);
      if(!workQuote.eligible)return toast(craftQuoteReason(workQuote,r));
      if(!ready)return toast(engineErr||'The Ledger is still opening');
      const csk=recipe.gear?'smith':'alchemy', sharedForge=sharedForgeRecipe(recipe,r), bench=CE;
      if(bench?.kind!=='bench'||!farmReach(bench)||staleDevice())return toast('Approach the workbench.');
      const workDecision=craftMasteryEligible(recipe)?prepareWorkSql(sharedForge?1:page.c,
        ['craft',bench.id,variant||recipe.id,benchSlot,benchMaterial,benchArchetype].join(':'),workQuote.correctChance<95?'chance':null):null;
      if(craftMasteryEligible(recipe)&&!workDecision&&!PracticeBoot.active)return toast('The work could not be prepared. Try again.');
      const draw=workDecision?workTaskSeed(workDecision):rid();
      const task=sharedForge?ProfessionLearning.buildTask({conceptId:'sort',profession:csk,presentation:'ordinary',
        datasetKey:'forge_batches',seed:draw}):null;
      if(sharedForge&&!task)return toast('Forge orders are unavailable.');
      const bounties=BOUNTIES.filter(row=>row.r===page.c&&!/^b80[123]/.test(row.id));
      const bounty=sharedForge?null:workDecision?bounties[draw%bounties.length]:pick(bounties);
      const assessed=task?{...task,learningPrepared:true,schemaOnly:true}:makeTask({tpl:bounty.id,seed:workDecision?draw:seeded(bounty.id)},csk);
      openQ({kind:'craft',roll:true,csk,recipe,slot:benchSlot,material:benchMaterial,
        archetype:['armor','shield','head','hands','feet','cloak'].includes(benchSlot)?craftTemplate().name:null,
        r,diff:workQuote.difficulty,workQuote,sharedForge,variant,owner:S,world:A.world,bench,profession:csk,workDecision,
        task:assessed,title:(recipe.id==='scroll'?'Hint Key':recipe.name)+(recipe.gear?' · '+benchSlot:'')});
      if(workDecision&&!workDecision.prompt)return runSharedForge(null);
    },
    profession: d => {if(SkillCrafting.can(S,d.id,here()))beginSkillWork('craft',{recipe:d.id});},
    lockwork: d => {if(!LOCK||LOCK.owner!==S)return;beginSkillWork(d.kind==='force'?'force':'lock',{key:LOCK.key,r:LOCK.e.r,diff:SkillCrafting.lockDifficulty(LOCK.e.r,DG?DG.f:0)});},
    outrecover: () => beginSkillWork('recover'),
    conceal: () => {if(CONCEAL.hidden){Sneaking.reveal(CONCEAL);renderHud();return;}beginSkillWork('hide');},
    installfurniture: d => {const h=homeById(d.h);if(!h||!usesLegacyFittings(h)||!CE||CE.kind!=='myhome'||CE.hid!==h.id&&CE.id!==h.id)return;if(SkillCrafting.install(S,h,d.id)){save();homeSheet(h);toast('Furnishing installed');}},
    studyshelf: d => {const h=homeById(d.h);if(!h||!canStudy(h)||Scene.householdContext()?.home!==h&&(CE?.kind!=='myhome'||CE.hid!==h.id||!farmReach(CE)))return;if((h.studyUntil||0)>now())return toast('The shelf is already helping your study.');h.studyUntil=now()+10*60000;S.boost=Math.max(S.boost||0,h.studyUntil);save();homeSheet(h);toast('+2.5% XP for ten minutes');},
    bench: () => SH.bench(),
    merchantinspect:d=>peddlerInspect(d.id),
    merchantback:peddlerBack,
    merchantpurchase:peddlerPurchase,
    shopreview:d=>inspectMerchantProduct(Number(d.i)),shopback:restoreMerchantProducts,shopbuycommit:buyMerchantProduct,
    inspectgear: d => inspectShopGear(d.shop, d.id),
    backgearshop: backToGearShop,
    buy: d => { const st = stall(), it = st.stock[+d.i]; if (!it || (d.stock && it.id !== d.stock) || S.gold < price(it)) return; if (S.inv.length >= 60) return toast('Your bag is full'); S.gold -= price(it); st.stock.splice(+d.i, 1); give(it); save(); renderHud(); if (CE) SH.stallkeep(CE); toast('Bought ' + it.name); },
    equip: d => {
      if(staleDevice())return;
      if(F?.live&&F.st==='after'&&!F.over&&!Combat.active())retireLiveFight();
      if(activePursuit()||F)return toast('Find safety before changing equipment.');
      const it=gearById(d.id);
      if(!it||it.trophy||it.advancement)return;
      if(rodCastLocksWeapon(it.slot))return toast('Finish fishing before changing your weapon.');
      const minLevel=equipmentRequirement(it);
      if(progressionView()?.level<minLevel)return toast('Equip at level '+minLevel);
      S.eq[it.slot]=it.id;
      const guided=firstDayEquipped(it);
      Progression.normalize(S);
      save();
      closeSheet();
      render();
      if(guided)ACT.tab({t:'world'});
      else if(gid()==='bag'&&it.id===S.gk){ACT.tab({t:'world'});gDone('bag');}
    },
    item:d=>openEquipmentItem(d.id),
    unequip: d => { if(staleDevice()||!SLOTS.includes(d.s)||!S.eq[d.s]||(d.id&&S.eq[d.s]!==d.id))return; if(F?.live&&F.st==='after'&&!F.over&&!Combat.active())retireLiveFight();if(activePursuit()||F)return toast('Find safety before changing equipment.');if(rodCastLocksWeapon(d.s))return toast('Finish fishing before changing your weapon.');delete S.eq[d.s];Progression.normalize(S);save(); closeSheet(); render(); },
    progressdetail: d => progressDetail(d.id,d.stat==='1',d.reclaim),
    progressadjust: d => progressAdjust(d),
    progressbatch: d => batchDevelopment(d),
    confirmprogress:()=>{
      const pending=pendingPointChange;pendingPointChange=null;
      if(!pending||pending.actor!==S||pending.world!==A.world)return;
      if(applyDevelopment({...pending.operation,quoteToken:pending.token})){
        if(pointDraft?.actor===S&&pointDraft.world===A.world)delete pointDraft.changes[pointMode];
        progressionPanel();
      }
    },
    progression: d => {
      pendingPointChange=null;pointDraft=null;
      if(d.id)pointMode=S.progression?.retraining?.[d.id]?.mode==='stats'?'stats':'skills';
      progressionPanel(d.id);
    },
    pointmode:d=>{
      if(!['skills','stats'].includes(d.id))return;
      pointMode=d.id;
      progressionPanel(d.reclaim);
      $(`[data-a=pointmode][data-id="${d.id}"]`)?.focus({preventScroll:true});
    },
    stagepoints: stagePoints,
    resetpointdraft:d=>{
      if(pointDraft?.actor===S&&pointDraft.world===A.world)delete pointDraft.changes[d.stat==='1'?'stats':'skills'];
      refreshPointDraft(d.stat==='1');
    },
    applypointdraft:d=>{
      const values=Object.entries(pointDraftState(d.stat==='1'));
      if(values.length)progressAdjust(d,values);
    },
    advancementshop: () => trainSheet(),
    advancementbuy: d => advancementBuy(d),
    advancementclaim: d=>{
      if(!safeDevelopment()||!Scene.inHall()||S.inv.length>=60)return;
      const result=farmCommit(()=>{
        const items=S.pendingAdvanceItems||[],i=items.findIndex(entry=>entry.region===here()&&entry.item.id===d.id);
        if(i<0)return 'That item is unavailable.';
        S.inv.push(items.splice(i,1)[0].item);return true;
      });
      if(result===true)trainSheet();else toast(result);
    },
    advancementuse: d => advancementUse(d),
    djtrain: () => trainSheet(),
    train: () => toast('Spend earned points from Character development.'),
    reads: () => { if (!S.gscr) return; S.gscr--; S.boost = Math.max(Date.now()+30*60000, S.boost||0); save(); toast('Study XP bonus for 30 minutes'); render(); },
    buybless: () => { if (funds() < BLESS_C) return; pay(BLESS_C); S.blessd = (S.blessd || 0) + 1; save(); renderHud(); toast('Bought a bless deed'); bankSheet(); },
    bless: d => { const it = itemById(d.id); if (!it || it.bless || it.unique || it.advancement || !S.blessd) return; S.blessd--; it.bless = 1; delete it.ins; save(); toast(`${it.name} is blessed`); d.from === 'bank' ? bankSheet() : ACT.item({ id: it.id }); },
    insure: d => { const it = itemById(d.id); if (!it || it.bless || it.unique || it.advancement) return; it.ins = it.ins ? 0 : 1; save(); d.from === 'bank' ? bankSheet() : ACT.item({ id: it.id }); },
    insurancehelp: d => {
      const item=gearById(d.id);
      if(!item||item.bless||item.unique||item.advancement||item.fishingTool)return;
      sheet(`<p>Insurance costs ${coin(insFee(item))} gold from your bank each time you fall while wearing this item. If your bank can pay, you keep the item. If it cannot, the item stays on your body.</p>`,
        {layout:'report',title:'Equipment insurance',back:MenuFrame.back('Back to item',`data-a="item" data-id="${esc(item.id)}"`)});
      $('#sheet .menu-back').focus({preventScroll:true});
    },
    sell: d => previewCommonSale(d.id),
    sellcommon: () => saleChoices(), sellpick:d=>previewCommonSale(d.id), sellallcommon:()=>previewCommonSale(), sellconfirm:()=>confirmCommonSale(),
    bagslot: d => bagSlotContents(d.k),
    bagdeed: d => {
      const deed=S.deeds?.[deedIndex(d.k)],blueprint=Estates.plan(deed?.blueprint);
      if(!deed||!blueprint&&(!HOUSES[deed.shape]||!HMAT[deed.mat]))return;
      if(blueprint){
        const token=String(++deedQuoteSerial);
        deedPlacementOffer={token,owner:S,world:A.world,deedUid:deed.uid};
        sheet(`<h2>${esc(blueprintName(blueprint))}</h2><div class="estate-stock"><div class="good"><canvas width="176" height="132" aria-hidden="true" data-blueprint="${blueprint.id}"></canvas><p>${blueprint.w} × ${blueprint.h} building</p></div></div>${weightDetail({store:'deeds',value:deed})}<button class="btn solid" data-a="placedeed" data-token="${token}">Place home</button>`);
        paintBlueprintPreviews();
        return;
      }
      const [shape,width,height]=HOUSES[deed.shape];
      const token=String(++deedQuoteSerial);
      deedPlacementOffer={token,deedUid:deed.uid,owner:S,world:A.world};
      sheet(`<h2>${esc(HMAT[deed.mat][0]+' '+lc(shape))}</h2><p>${width} × ${height}</p>${weightDetail({store:'deeds',value:deed})}<button class="btn solid" data-a="placedeed" data-token="${token}">Set it down</button>`);
    },
    bagdye: d => {
      const dye = spec(d.k), count = S.dyes?.[d.k];
      if (!dye || !count) return;
      const weapon = dye.k === 'glow' ? `<button class="btn" data-a="usedye" data-k="${dye.id}" data-target="wglow">Use on weapon glow</button>` : '';
      sheet(`<h2>${esc(dye.n)} dye</h2><p>${ico('dye-'+dye.id,count)} One vial per application.</p>${weightDetail({store:'dyes',key:dye.id},count)}
        <div class="row end">${weapon}${dyeActions(dye.id,'usedye','Use on clothing')}</div>`);
    },
    usedye: d => useDye(d.k,d.target || 'dye'),
    takechestdye: d => { if (!staleDevice() && DP.takeDye(d.k)) closeSheet(); },
    bagrares: () => sheet(`<h2>Named rares</h2><p>${Object.keys(S.codex).length} of ${UNIQUES.length} discovered</p>
      <div class="grid">${UNIQUES.map((item,index)=>S.codex[item.id]
        ? bagStack(item.name,'u'+(index+1),null,'bagrare',index)
        : `<button class="cell unk" data-a="bagrare" data-k="${index}" aria-label="Undiscovered named rare">?</button>`).join('')}</div>`),
    bagfinds: () => sheet(`<h2>Dungeon finds</h2>${[...CreatureLoot.dungeonFinds,...Dungeons.districtFinds()].filter(find=>S.huntFinds?.[find.id])
      .map(find=>`<p><b>${esc(find.name)}</b> · ${esc(Dungeons.get(find.region).name)}</p>`).join('')}`),
    bagrare: d => {
      const item=UNIQUES[+d.k];if(!item)return;
      sheet(`<h2>${esc(S.codex[item.id]?item.name:'Undiscovered named rare')}</h2><p>${esc(item.src)}</p>`);
    },
    scrollinfo: d => ACT.scroll({id:d.k}),
    supplyinfo: d => {
      const details={
        bandages:['Bandages','Use a bandage to recover health during combat.'],
        keys:['Hint Keys','Spend a Hint Key on a priced exercise hint.'],
        sigils:['Brass Sigils','Earn them in regional challenges and spend them on special purchases.'],
        hides:['Hides','Sell hides to a stallkeeper or travelling trader.'],
      };
      const [name,text]=details[d.k]||[MATS[+d.k],'Use this material at a workbench or other crafting station.'];
      const counters = {bandages:'bandages', keys:'hints'};
      const material = {sigils:'sigil', hides:'hide'}[d.k] || d.k;
      const counter = counters[d.k];
      const ref = counter ? {store:counter} : {store:'mats',key:material};
      if(name)sheet(`<h2>${esc(name)}</h2><p>${esc(text)}</p>${weightDetail(ref,counter ? S[counter] : have(material))}`);
    },
    sandboxatlas:d=>sandboxTables(d?.t),
    sandboxhelp:()=>{if(tab==='ledger'&&lsub==='sandbox'&&con.editing)sheet(
      '<p>Run queries on a practice copy of the Ledger. Browse tables to see available data and Reset copy to restore it.</p>',
      {layout:'activity',title:'Sandbox help'});},
    sandboxreturn:returnSandboxQuery,
    conedit: () => {
      con.editing=!con.editing;if(con.editing)heroTables();render();
      const target=$('#view #sql') || $('#view [data-a=conedit]');
      target.focus({preventScroll:true});
    },
    conrun: () => { const input=$('#view #sql'); if(input)con.sql=input.value; heroTables(); con.res=Engine.runSandbox(con.sql); $('#con-out').innerHTML=conHTML(con.res); if(input)hlSync(); },
    conq: d => { con.sql=d.q;con.start=con.end=d.q.length;const input=$('#view #sql');if(input)input.value=d.q;ACT.conrun(); },
    conreset: () => { Engine.resetSandbox(); con.res = null; render(); toast('Sandbox restored to the original ledger'); },
    export: () => { const code = saveCode(); sheet(`<h2>Save code</h2><p class="cap2">Copy this somewhere safe. Loading it on any device restores all three worlds, their characters and houses.</p><label class="vh" for="savebox">Save code</label><textarea id="savebox" class="savebox" readonly>${code}</textarea><div class="row end"><button class="btn solid" data-a="copy">Copy</button></div>`); },
    copy: async () => { const b = $('#savebox'); try { await navigator.clipboard.writeText(b.value); toast('Copied'); } catch (e) { b.focus(); b.select(); toast('Select all and copy'); } },
    import: () => sheet(`<h2>Load save</h2><p class="cap2">This replaces all three worlds, their characters and houses.</p><label class="vh" for="savebox">Save code</label><div class="save-file-pick"><label for="save-file">Choose a save file</label><input id="save-file" type="file" accept=".txt,text/plain"><p id="save-file-status" class="cap2" role="status"></p></div><textarea id="savebox" class="savebox" placeholder="Or paste a save code"></textarea><div class="row end"><button class="btn solid" data-a="doimport">Load</button></div>`),
    orderinspect:orderInspection,ordersponsor:d=>beginSponsorCraft(d),ordersponsorbench:sponsorBench,
    ordersboard:()=>ordersBoard(),orderaccept:d=>orderAccept(d),orderreview:()=>orderReview(),
    ordercancel:()=>{if(!safeDevelopment()||!Scene.inHall())return;const result=farmCommit(()=>{delete orderState().active[S.uid];return true;});if(result===true)ordersBoard();else toast(result);},
    curriculum:d=>curriculumBoard(d),curriculumhost:()=>curriculumBoard(),curriculumredeem:curriculumRedeem,
    curriculumtask:d=>openCurriculumTask(d),
    ledgerconcept:d=>ledgerConceptDetail(d.id),
    ledgerfilter:d=>{const [key,...parts]=($('#sql-history-filter')?.value||'').split(':');const value=parts.join(':');ledgerConceptDetail(d.id,['actor','profession','activity'].includes(key)?{[key]:value}:{});},
    resetbackup:()=>{
      if(!deviceSnapshot)return;
      try{recoveryFile(JSON.parse(deviceSnapshot),'Brasswake-saved-account.txt');}
      catch(_){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([deviceSnapshot],{type:'text/plain'}));link.download='Brasswake-recovery.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);}
    },
    cloudchoices:conflictSheet,
    cloudchoose:d=>void resolveCloud(d.side).catch(()=>toast('Could not reach your account. Try again.')),
    cloudbackup:d=>{const snapshot=Cloud.conflict?.[d.side];if(snapshot?.json) recoveryFile(JSON.parse(snapshot.json),'Brasswake-'+d.side+'.txt');},
    doimport: () => {
      try {
        const o = JSON.parse(decodeURIComponent(escape(atob($('#savebox').value.trim()))));
        const account=ProgressionSnapshots.accountFrom(o);
        if (!account) return toast('Use a valid save from the current progression version.');
        loadError=false;
        cancelEntry();
        discardEncounter(); const revision=Math.max(A.rev,o.rev||0); A = CharacterWorlds.normalize(account); A.rev=revision; resetSceneForEntry=true;
        loadCur(); cmdBackfill();learningBackfill(); DG = null; Q = null; F = null; CE = null; closeSheet();
        if (A.cur < 0) { save(); return title(); }
        enterPreparedScene(()=>{hideTitle();save();render();toast('Game loaded');});
      } catch (e) { toast('That is not a valid save code'); }
    },
    savenow:()=>{const ok=save();toast(ok?'Saved on this device':'Could not save. Back up your save before closing.');},
    enchantmenu:()=>GearScreen.openEnchant(),enchitem:d=>GearScreen.openEnchant(d.id),enchantapply:d=>GearScreen.enchant(d),mounttoggle:()=>mountToggle(),buyhorse:()=>buyHorse(),backup:()=>backupSheet(),savefile:()=>saveFile(),
    offlinedownload:()=>{if(Offline.reopen()){if(save())location.assign(new URL('./',location.href));else toast('Back up your save before reopening.');}else Offline.download();},
    offlinehelp:()=>sheet(`<h2>Play offline</h2><p class="cap2">Download the game while you’re connected. Wait for “Ready for offline play” before leaving Wi-Fi. You can then close and reopen the game without a connection.</p><p class="cap2">On iPhone, use Safari’s Share menu to Add to Home Screen. Open that icon and download the offline copy there. Before flying, turn on airplane mode, turn Wi-Fi off, and reopen the game from the same icon.</p><p class="cap2">Progress saves automatically on this device. Save now keeps the latest position; Back up save makes a separate file. Clearing website data removes downloads and device saves, so keep a backup file somewhere safe.</p><button class="btn solid" data-a="closesheet">Done</button>`),
    reset: () => returnCharacters()
  };

  $('#view').addEventListener('input', e => {
    const reveal = e.target.closest('input[data-reveal]');
    if (reveal) {
      const key = reveal.dataset.reveal, control = revealControls[key];
      revealPrefs[key] = reveal.valueAsNumber;
      try { practiceStorage.setItem('brasswake.visibility', JSON.stringify(revealPrefs)); } catch {}
      const display = revealPrefs[key] + control.unit;
      reveal.setAttribute('aria-valuetext', display);
      reveal.nextElementSibling.textContent = display;
      return;
    }
    const slider = e.target.closest('input[data-sound-volume]');
    if (!slider) return;
    Sound.setVolume(slider.dataset.soundVolume, slider.valueAsNumber);
    const percentage = slider.value + '%';
    slider.setAttribute('aria-valuetext', percentage);
    slider.nextElementSibling.textContent = percentage;
  });

  $('#title').addEventListener('submit', event => {
    if(!PracticeBoot.active || event.target.id!=='practice-options')return;
    event.preventDefault();
    if(selectedPractice)location.assign(PracticeBoot.url(selectedPractice.id,Object.fromEntries(new FormData(event.target))));
  });
  $('#title').addEventListener('input',e=>{
    if(PracticeBoot.active && e.target.id==='practice-filter')return filterPractice(e.target.value);
    if(e.target.id!=='cr-name'||!CR)return;
    // Focus and viewport events keep the name visible as the keyboard moves.
    CR.name=e.target.value;
    updateCreationNext();
  });
  $('#title').addEventListener('change',e=>{
    const key=e.target.dataset?.create;
    if(!CR?.app||!['body','skinTone','hc','hairstyle'].includes(key))return;
    CR.app[key]=key==='hairstyle'?PaintedTwoBody.hairstyle(CR.app.body,e.target.value):key==='skinTone'?PaintedCharacterView.skinTone(e.target.value,CR.app.skin):+e.target.value;
    if(key!=='body'&&key!=='skinTone')return;
    const scroll=$('#title').scrollTop;
    creationAppearanceScreen();
    $('#title').scrollTop=scroll;
    $(`[data-create="${key}"]`).focus({preventScroll:true});
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='sql-practice-context')return curriculumBoard({id:e.target.value,contextFocus:true});
    if(e.target.id==='stable-horse-breed'){
      const horse=$('[data-stable-horse]'),breed=e.target.value;
      if(!horse)return;
      horse.querySelector('.stable-horse-preview').outerHTML=stableHorseArt(breed);
      horse.querySelector('b').textContent=Mounts.breeds[breed]||'Bay riding horse';
      return;
    }
    if(e.target.id==='roulette-bet'){
      if(WH&&!WH.practice&&House.rouletteOptions.some(bet=>bet.id===e.target.value))WH.choice=e.target.value;
      return;
    }
    if(e.target.id!=='furnish-target')return;
    const target=furnishingEdit?.targets[+e.target.value];
    if(target)alterFurnishing(()=>setFurnishingTarget(target.kind,target.parent,target.surface));
  });
  document.addEventListener('change',async e=>{if(PracticeBoot.active||e.target.id!=='save-file')return;const file=e.target.files[0],box=$('#savebox'),status=$('#save-file-status');if(!file||!box||!status)return;try{if(file.size>8*1024*1024)throw 0;const code=(await file.text()).trim();const o=JSON.parse(decodeURIComponent(escape(atob(code))));if(!o||!CharacterWorlds.supports(o.v))throw 0;box.value=code;status.textContent='Save file ready. Choose Load to replace your current worlds.';}catch(_){box.value='';status.textContent='That file is not a valid Brasswake save. Choose another file or paste a code.';}});
  // Mobile browsers may promote a tap in a narrow gap to the nearest button.
  // Compare the raw finger position with the native click on menu actions.
  let menuTouch = null;
  const menuRegion = '#title, #view, #sheet, #nav';
  CMap.bindInput();
  let equipmentDrag, suppressGearClick = 0;
  const bagView = $('#view');
  bagView.addEventListener('pointerdown', event => {
    const item = event.target.closest('[data-equip-drag]');
    if (!event.isPrimary) return cancelGearDrag();
    if (tab!=='bag' || !item || event.button !== 0) return;
    equipmentDrag = {
      item, id:event.pointerId, x:event.clientX, y:event.clientY, actor:S,
      source:{id:item.dataset.id, slot:item.dataset.equipDrag, worn:item.hasAttribute('data-worn-drag')}
    };
  });
  bagView.addEventListener('dragstart', event => {
    if (event.target.closest('[data-equip-drag]')) event.preventDefault();
  });
  function cancelGearDrag() {
    const drag=equipmentDrag;
    equipmentDrag=null;
    if(!drag?.preview)return;
    drag.preview.remove();
    drag.targets.forEach(node=>node.classList.remove('gear-drop-slot','gear-drop-hover'));
    if(drag.item.hasPointerCapture(drag.id))drag.item.releasePointerCapture(drag.id);
  }
  function gearTargetAt(event) {
    const node=document.elementFromPoint(event.clientX,event.clientY);
    const target=node?.closest('[data-gear-slot], .bag-paperdoll .dollsec, .bag-inventory');
    if(!target)return null;
    const slot=target.dataset.gearSlot;
    return {node:target,kind:slot?'slot':target.matches('.bag-inventory')?'bag':'character',slot};
  }
  document.addEventListener('pointerdown', event=>{
    if(!event.isPrimary && equipmentDrag)cancelGearDrag();
  },true);
  document.addEventListener('pointermove', event => {
    const drag=equipmentDrag;
    if(!drag || drag.id!==event.pointerId)return;
    if(!drag.item.isConnected || S!==drag.actor || tab!=='bag' || !$('#sheet').hidden)return cancelGearDrag();
    if(!drag.preview && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>=8){
      const {slot,worn}=drag.source;
      drag.targets=[...bagView.querySelectorAll(worn?'.bag-inventory':
        '[data-gear-slot="'+slot+'"], .bag-paperdoll .dollsec')];
      drag.preview=drag.item.cloneNode(true);
      drag.preview.classList.add('gear-drag-preview');
      drag.preview.removeAttribute('data-a');
      drag.preview.setAttribute('aria-hidden','true');
      drag.preview.tabIndex=-1;
      document.body.append(drag.preview);
      drag.item.setPointerCapture(event.pointerId);
      drag.targets.forEach(node=>node.classList.add('gear-drop-slot'));
    }
    if(!drag.preview)return;
    drag.preview.style.transform=`translate(${event.clientX}px,${event.clientY}px)`;
    const target=gearTargetAt(event);
    drag.targets.forEach(node=>node.classList.toggle('gear-drop-hover',node===target?.node));
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,event=>{
      const drag=equipmentDrag;
      if(!drag || drag.id!==event.pointerId)return;
      cancelGearDrag();
      if(!drag.preview || type!=='pointerup')return;
      suppressGearClick=performance.now()+350;
      if(tab!=='bag'||S!==drag.actor||!drag.item.isConnected||!$('#sheet').hidden)return;
      const target=gearTargetAt(event);
      const command=MenuFrame.gearDrop(drag.source,target);
      if(command)ACT[command.action](command.data);
    });
  }
  window.addEventListener('blur',cancelGearDrag);
  window.addEventListener('resize',cancelGearDrag);
  document.addEventListener('click', event => {
    if (event.detail && performance.now() < suppressGearClick && event.target.closest('#view')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },true);
  let techniqueDrag,suppressTechniqueClick=0;
  function cancelTechniqueDrag() {
    const drag=techniqueDrag;
    techniqueDrag=null;
    if(!drag?.dragging)return;
    drag.book.classList.remove('technique-dragging');
    drag.hover?.classList.remove('technique-drop-hover');
    if(drag.source.hasPointerCapture(drag.pointer))drag.source.releasePointerCapture(drag.pointer);
  }
  function techniqueTarget(drag,event) {
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-tech-drop], [data-tech-clear]');
    if(!target||!drag.book.contains(target)||target.disabled)return null;
    if(target.hasAttribute('data-tech-clear')&&drag.from==null)return null;
    return target;
  }
  document.addEventListener('pointerdown',event=>{
    const source=event.target.closest('[data-tech-drag]');
    if(!event.isPrimary)return cancelTechniqueDrag();
    if(!source||event.button!==0)return;
    techniqueDrag={source,book:source.closest('.technique-book'),pointer:event.pointerId,actor:S,world:A.world,
      technique:source.dataset.techDrag,from:source.dataset.techFrom,x:event.clientX,y:event.clientY};
  },true);
  document.addEventListener('pointermove',event=>{
    const drag=techniqueDrag;
    if(!drag||drag.pointer!==event.pointerId)return;
    if(!drag.source.isConnected||S!==drag.actor||A.world!==drag.world)return cancelTechniqueDrag();
    if(!drag.dragging){
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8)return;
      drag.dragging=true;
      drag.source.setPointerCapture(event.pointerId);
      drag.book.classList.add('technique-dragging');
    }
    const next=techniqueTarget(drag,event);
    if(next===drag.hover)return;
    drag.hover?.classList.remove('technique-drop-hover');
    next?.classList.add('technique-drop-hover');
    drag.hover=next;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,event=>{
      const drag=techniqueDrag;
      if(!drag||drag.pointer!==event.pointerId)return;
      const target=techniqueTarget(drag,event);
      cancelTechniqueDrag();
      if(!drag.dragging||type!=='pointerup')return;
      suppressTechniqueClick=performance.now()+350;
      if(!target||S!==drag.actor||A.world!==drag.world)return;
      if(target.hasAttribute('data-tech-clear'))assignTechnique(null,Number(drag.from));
      else assignTechnique(drag.technique,Number(target.dataset.techDrop));
    });
  }
  window.addEventListener('blur',cancelTechniqueDrag);
  window.addEventListener('resize',cancelTechniqueDrag);
  document.addEventListener('click',event=>{
    if(event.detail&&performance.now()<suppressTechniqueClick&&event.target.closest('.technique-book')){
      event.preventDefault();event.stopImmediatePropagation();
    }
  },true);
  function touchedAction(touch) {
    return document.elementFromPoint(touch.clientX, touch.clientY)?.closest('[data-a]') || null;
  }
  document.addEventListener('touchstart', event => {
    menuTouch = event.touches.length === 1 && event.target.closest(menuRegion)
      ? {start:touchedAction(event.touches[0]), end:null} : null;
  }, {passive:true, capture:true});
  document.addEventListener('touchend', event => {
    if (menuTouch) menuTouch.end = touchedAction(event.changedTouches[0]);
  }, {passive:true, capture:true});
  document.addEventListener('touchcancel', () => { menuTouch=null; }, {passive:true, capture:true});
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') menuTouch=null;
  }, true);
  document.addEventListener('click', e => {
    const el=e.target.closest('[data-a]'), touch=menuTouch;
    menuTouch=null;
    if (!el || el.disabled || ghost(e)) return;
    if (PracticeBoot.active && (PracticeBoot.departed() || practiceBlockedActions.has(el.dataset.a))) return;
    if (touch && e.detail > 0 && el.closest(menuRegion) && (el !== touch.start || el !== touch.end)) return;
    const action=ACT[el.dataset.a];
    if (action) action(el.dataset, el, e);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.cmap-expanded .cmap-done')) { $('.cmap-expanded .cmap-done').click(); return; } if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && $('#sheet').hidden) { if (Q || F) ACT.run(); else if ($('#view #sql')) ACT.conrun(); } if (e.key === 'Escape' && (!$('#sheet').hidden || SB)) ACT.closesheet(); });
  document.addEventListener('click', e => { if (SB && !ghost(e) && e.target.closest('#say') && !e.target.closest('[data-a]')) sayTap(); });

  /* ---------- boot ---------- */
  let engineTask;
  function bootEngine() {
    if(engineTask)return engineTask;
    const source=typeof window.initSqlJs==='function'?Promise.resolve():new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='vendor/sql-asm.js';
      const timer=setTimeout(fail,60000);
      function fail(){clearTimeout(timer);script.remove();reject(Error('The SQL engine could not be downloaded.'));}
      script.onerror=fail;script.onload=()=>{clearTimeout(timer);resolve();};document.head.appendChild(script);
    });
    engineTask=source.then(()=>window.initSqlJs()).then(SQL=>{
      curriculumSQL=SQL;
      Engine.init(SQL,World);for(const table of Engine.atlas())COLS[table.name]=table.cols.map(column=>column.name);
    }).catch(error=>{engineTask=null;throw error;});
    return engineTask;
  }
  const worldAssets=new Map();
  const afterPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  function preparation(region){
    if(worldAssets.has(region))return worldAssets.get(region);
    const work={region,progress:0,done:false};
    let ledger=0,art=0;
    const report=()=>{work.progress=ledger+art;paintEntry();};
    work.promise=Promise.all([
      bootEngine().then(()=>{ledger=20;report();}),
      Scene.preload(region,(n,t)=>{art=n*60/t;report();}),
    ]).then(()=>{work.done=true;paintEntry();},error=>{
      worldAssets.delete(region);
      work.done=true;paintEntry();
      throw error;
    });
    worldAssets.set(region,work);
    return work;
  }
  async function warmSelectedWorld(){
    const owner=S, pending={progress:0,done:false};
    worldWarmup=pending;
    paintEntry();
    await afterPaint();
    if(S!==owner || worldWarmup!==pending)return;
    worldWarmup=preparation(S.region||1);
    paintEntry();
    try{await worldWarmup.promise;}catch(_){}
  }
  function paintEntry(){
    const panel=$('#picker-load'),work=entry||worldWarmup;
    const loading=entry?.working;
    const error=entry?.error;
    if(entry){
      const cover=$('#artload'),status=$('#startup-status'),progress=$('#startup-progress');
      cover.hidden=!loading&&!!panel;
      const message=loading?'Preparing character…':error;
      if(status.textContent!==message)status.textContent=message;
      progress.hidden=!loading;
      progress.value=Math.max(entry.progress,entry.assets?.progress||0);
      $('#startup-retry').hidden=!error||!!panel;
    }
    if(panel){
      const bar=panel.querySelector('progress'),status=panel.querySelector('[role=status]'),retry=panel.querySelector('button');
      bar.hidden=!!entry||!work||work.done;
      bar.value=Math.min(100,(work?.progress||0)*1.25);
      const message=error||(bar.hidden?'':'Preparing world…');
      if(status.textContent!==message)status.textContent=message;
      retry.hidden=!error;
    }
  }
  function cancelEntry(){
    if(!entry)return;
    entry=null;
    startupPending=false;
    $('#artload').hidden=true;
    syncStartupInput();
    paintEntry();
  }
  async function runEntry(request){
    request.working=true;
    request.error='';
    request.progress=0;
    startupPending=true;
    syncStartupInput();
    paintEntry();
    try{
      await afterPaint();
      if(entry!==request||S!==request.owner)return;
      const work=preparation(S.region||1);
      request.assets=work;
      await work.promise;
      if(entry!==request||S!==request.owner)return;
      request.progress=80;
      if(request.restoreScene||!boatActive()){
        if(!sceneUp){Scene.init($("#stage"),HOST);sceneUp=true;}
        if(resetSceneForEntry){Scene.resetWorld();resetSceneForEntry=false;}
        const current=()=>entry===request&&S===request.owner;
        const prepared=await Scene.prepareSurface(current,value=>{
          request.progress=80+15*value;
          paintEntry();
        });
        if(!prepared||!current())return;
      }
      if(request.restoreScene)request.restoreScene();
      else if(!sceneUp||sceneOwner!==S||resetSceneForEntry)restoreEntryScene();
      ready=true;
      await Scene.warmScene(app(),(n,t)=>{
        if(entry!==request)return;
        request.progress=95+n*5/t;
        paintEntry();
      });
      if(entry!==request||S!==request.owner)return;
      cancelEntry();
      request.finish();
    }catch(error){
      if(entry!==request||S!==request.owner)return;
      request.working=false;
      request.error=error?.message||'Brasswake could not finish loading.';
      startupPending=!$('#picker-load');
      syncStartupInput();
      paintEntry();
      ($('#picker-load [data-a=retryentry]')||$('#startup-retry')).focus({preventScroll:true});
    }
  }
  $('#startup-retry').addEventListener('click',()=>{if(entry?.error)runEntry(entry);});
  function enterPreparedScene(finish,restoreScene){
    worldWarmup=null;
    entry={owner:S,finish,restoreScene};
    void runEntry(entry);
  }
  function storeDeparture() {
    if(PracticeBoot.active || leavingForPractice || !A)return;
    if(S?.path)save();
    void flush();
  }
  window.addEventListener('pagehide', () => {
    if(PracticeBoot.active) {
      $('#app').inert = true;
      if(sceneUp)Scene.pause();
      return;
    }
    storeDeparture();
  });
  window.addEventListener('pageshow', () => { leavingForPractice = false; });
  document.addEventListener('visibilitychange', () => {
    if(document.hidden)storeDeparture();
    else{if(!SB)guidePresentation=null;fitPanel();}
  });
  async function start(hot) {
    const device=PracticeBoot.active ? null : loadA();
    const snapshot=!PracticeBoot.active&&hot?.acct?.v===10&&CharacterWorlds.normalize(hot.acct);
    A=!snapshot?device||freshA():!device?snapshot:device.rev>snapshot.rev||device.rev===snapshot.rev&&device.at>snapshot.at?device:snapshot;
    let practiceSetupError = false;
    try {
      if(practiceRoute)preparePractice();
      else loadCur();
    } catch(error) {
      if(!practiceRoute)throw error;
      practiceSetupError = true;
      console.error(error);
    }
    cmdBackfill();learningBackfill();deviceSave.at=A.at||0;
    if(!PracticeBoot.active&&!new URLSearchParams(location.search).has('visual_test'))Offline.init();
    if(A===snapshot&&hot&&hot.tab)tab=hot.tab;
    sel=S.region;
    if(practiceSetupError)practicePicker('Could not prepare this activity. Choose it again to retry.');
    else title();
    soundUp();
    // Download and decode before input when possible. A slow track can finish
    // in the background while the roster is already usable.
    let titleMusicDeadline;
    try{
      await Promise.race([
        Sound.prepareTitle(),
        new Promise(resolve=>{titleMusicDeadline=setTimeout(resolve,2500);})
      ]);
    }catch(_){ /* Music is optional at startup. */ }
    finally{clearTimeout(titleMusicDeadline);}
    startupPending=false;
    $('#st-load').hidden=true;
    $('#artload').hidden=true;
    $('#app').classList.remove('starting');
    document.body.classList.toggle('ui', !!(ART && ArtData.ui));
    syncStartupInput();
    if(practiceRoute&&!practiceSetupError)enterPractice();
    else if(!PracticeBoot.active)void cloudInit();
  }
  GearScreen=EquipmentScreen.create({state:()=>S,item:itemById,bonus,page:bestPage,defs:WEAP,skill:rv,physicalFactor:()=>Progression.physicalFactor(S),spellFactor:()=>Progression.spellFactor(S),circle:here,difficulty:()=>diffOf(here()),sheet,escape:esc,icon:ico,itemIcon,requirement:equipmentRequirement,weight:item=>weightMeta(gearMassRef(item)),save,render,toast,service:()=>({entity:CE,valid:liveService('bench')||liveService('enchanter')}),materialName:key=>MATS[key]||key,skillName:rpgName,accuracy:(skill,diff)=>odds(skill,diff,'correct').p,sync:()=>{Progression.normalize(S);if(sceneUp)Scene.refresh();}});
  if (!PracticeBoot.active && (location.protocol === 'file:' || location.hostname === 'localhost')) window.__bw = { openCargoLesson, Combat,LiveCombat,Techniques,runLiveSQL,CMap, CONCEAL, beginSkillWork, combatUtility, maxHp, get A() { return A; }, makeItem, gain, odds, dropBody, surfaceBodies, insFee, trainCost, makePscr, maybeDye, homeSheet, playSparStrike, pauseSparring, get DU() { return DU; }, get FI() { return FI; }, errandFor, get PK() { return PK; }, get WH() { return WH; }, get Q() { return Q; }, get F() { return F; }, get LB() { return LB; }, KB, get S() { return S; }, get DG() { return DG; }, DP, get SB() { return SB; }, setCE: e => { CE = e; }, HOST, SH, START, ACT, render, save, odds, gain, diffOf };
  // speech and story use curly quotes; SQL, code and table data keep straight ones
  const cq = t => t.replace(/"/g, (m, i) => (i === 0 || /[\s(\[\u2014\u2013-]/.test(t[i - 1])) ? '\u201c' : '\u201d'), RAW = 'pre,code,textarea,input,script,style,td,th,.qbox,.code,.sqlhl,[data-raw]';
  function curl(n) { if (n.nodeType === 3) { if (n.data.indexOf('"') < 0) return; const p = n.parentElement; if (!p || p.closest(RAW)) return; const v = cq(n.data); if (v !== n.data) n.data = v; } else if (n.nodeType === 1 && !n.matches(RAW)) for (const c of n.childNodes) curl(c); }
  try { curl(document.body); new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') curl(m.target); else m.addedNodes.forEach(curl); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) { }
  const hot = !PracticeBoot.active && window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => { syncA(); return { acct: A, tab }; });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data || {});
})();
