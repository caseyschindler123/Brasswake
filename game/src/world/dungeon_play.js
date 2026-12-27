/* Dungeon game rules use the game's narrow adapter; Scene owns drawing/movement. */
const DungeonPlay = (() => {
  const RETURN_TIME=2400, LOCK_TIME=1200;
  const CACHE_GOLD = { multiplier:10, base:8, materials:2 };
  function create(a) {
    let movementSave=0,lastMovementSave=0, returnAttempt=null, lockAttempt=null;
    let floorVisit = 0;
    let rewardNotice = null;
    const depths = typeof PilgrimageExpeditionDepths === 'undefined' ? null : PilgrimageExpeditionDepths;
    const expedition = typeof PilgrimageExpeditions === 'undefined' ? null : PilgrimageExpeditions;
    const pilgrimage = () => !!expedition && !!a.expeditionState;
    const special = r => !!depths && r === depths.ID;
    const findingSites = { '2:0':['f01-copy','Rub the wheel mark'], '3:0':['f06','Read the smaller letters'],
      '5:0':['f03-copy','Rub the yard tag'], '5:1':['f07','Turn the work tag'], '8:0':['f08','Open the repair book'] };
    function challengeGates(p) {
      const status = a.expeditionState?.()?.shared?.challenge;
      if (!status) return;
      p.gates[depths.ID+'-grate'] = status.bypass;
      p.gates[depths.ID+'-catch'] = !!status.repair;
      p.gates[depths.ID+'-result'] = !!status.victory;
    }
    const s = () => a.state(), dg = () => a.run(), progress = r => {
      const p=DungeonProgress.ensure(s(),r,a.day());
      const revision=Dungeons.revision(r);
      if(p.layout!==revision)DungeonProgress.revise(p,Dungeons.get(r).floors.map(f=>Dungeons.build(r,f.f)),revision,a.now());
      if(special(r))challengeGates(p);
      return p;
    };
    const current = () => { const d = dg(); return d && progress(d.r); };
    function snapshot(departing = false) {
      clearTimeout(movementSave);movementSave=0;
      const d=dg(),m=a.scene.debug().map;if(!d||!m||!m.dungeonFloor||Dungeons.mapRegion(m)!==d.r||m.f!==d.f)return;
      DungeonProgress.compact(s(),a.now());
      const p=current();p.seen[d.f]=DungeonProgress.packSeen(m.discovered||[]);
      for(const e of m.ents)if(!e.challengeBoss&&(e.home||e.dungeonPursuit))DungeonProgress.rememberPursuit(p,e,d.f,a.now(),departing);
      p.bodies=p.bodies||{};
      for(const e of m.ents)if(e.kind==='corpse'&&e.id&&e.decay>0)p.bodies[e.id]={x:e.x,y:e.y,floor:d.f,loot:e.loot,empty:!!e.empty,orphan:e.orphan,until:a.now()+e.decay*1000};
      const at=a.scene.dungeonFoot?.()||a.scene.pos();s().dungeon={layout:Dungeons.revision(d.r),r:d.r,f:d.f,x:at[0],y:at[1],back:d.back,tutorial:d.tutorial};
    }
    function floor(f, pos) {
      const d = dg(), def = Dungeons.get(d.r);
      if (!Number.isInteger(f) || f < 0 || f >= def.floors.length) return false;
      interrupt();
      snapshot();
      if (special(d.r) && f !== d.f && a.expeditionAction?.('floor', { visit:d.visit, floor:f }) !== true)
        return false;
      floorVisit++;
      rewardNotice = null;
      d.f = f; const p = progress(d.r), layout = Dungeons.build(d.r, f);
      if(special(d.r)){
        d.fighting=false;
        d.rematch=false;
        if(f===2){
          delete p.kills[depths.ID+'-keeper'];
          if(p.bodies)delete p.bodies[depths.ID+'-keeper'];
        }
      }
      d.left = d.tutorial ? (p.claimed.tutorialKey ? 0 : 1) : DungeonProgress.missing(p, def.floors.length).length;
      d.keeper = p.storyKeeper; d.done = !!p.claimed.vault;
      if(f>0&&!d.tutorial)p.arrivals[f]=true;
      const at = DungeonProgress.validPosition(layout, pos, p, a.now()) ? pos : layout.entry;
      s().dungeon = { layout:Dungeons.revision(d.r), r: d.r, f, x: at[0], y: at[1], back: d.back, tutorial: d.tutorial };
      a.close(); a.scene.enterDungeon(d.r, { floor: f, progress: p, now: a.now(), tutorial:d.tutorial, pos:at, pilgrimage:pilgrimage() });
      a.save(); a.hud();
      return true;
    }
    function enter(r, resume, shortcut, approach, starter=false) {
      if (special(r)) return false;
      const saved = resume && s().dungeon;
      const back = saved && saved.back || approach || a.scene.pos();
      a.setRun({ r, f: 0, back, tutorial: saved ? !!saved.tutorial : r===1 && (starter || ['vault','chest'].includes(a.guideId())), done: false, left: 0 });
      if (!saved && r===1 && a.guideId()==='vault') a.guideStart();
      const discovered=!saved&&!dg().tutorial&&progress(r).arrivals[shortcut];
      floor(saved ? saved.f : discovered ? shortcut : 0, saved?.layout===Dungeons.revision(r) ? [saved.x, saved.y] : null);
    }
    function restore() {
      const d = s().dungeon;
      if (special(d?.r)) {
        // A retired pre-release room cannot restore behind a sealed portal.
        // Preserve the character's last saved surface position and household receipts.
        s().dungeon = null;
        return false;
      }
      if (!d || !Dungeons.get(d.r) || !Number.isInteger(d.f) || !Dungeons.get(d.r).floors[d.f]) { s().dungeon = null; return false; }
      enter(d.r, true); return true;
    }
    function leave(outside,r) {
      interrupt();
      snapshot(true);
      rewardNotice = null;
      s().dungeon = null; a.setRun(null); a.close(); a.scene.load(outside,r); if(a.surface)a.surface(); a.save(); a.hud();
    }
    function exit() {
      const d = dg(), back = d && d.back || s().pos;
      const r=d ? d.r : s().region;
      if(special(r)){
        snapshot(true);
        if(a.expeditionAction?.('leave', { visit:d.visit, back }) !== true)return false;
        leave(back,depths.SURFACE);
        return true;
      }
      const outside=d&&Dungeons.surface(r)&&a.scene.dungeonReturn ? a.scene.dungeonReturn(r,back) : back;
      leave(outside,r);
      return true;
    }
    function moved(x, y) {
      const d = dg(); if (!d) return;
      interrupt(true);
      s().dungeon = { layout:Dungeons.revision(d.r), r:d.r, f:d.f, x,y, back:d.back, tutorial:d.tutorial };
      clearTimeout(movementSave);
      if(a.now()-lastMovementSave>=1500){lastMovementSave=a.now();a.save();}
      else movementSave=setTimeout(()=>{movementSave=0;if(dg())a.save();},600);
    }
    function fight(e) {
      const d = dg(), p = current(); if (!d || !e || !p || e.challengeBoss && !d.fighting) return;
      a.fight(Dungeons.encounter(e,a.foe));
    }
    function stageVictory(player, run, e, at, day) {
      if(!player || !Dungeons.floor(run?.r, run?.f) || !e?.id)return false;
      const p = DungeonProgress.ensure(player, run.r, day);
      if(!DungeonProgress.defeat(p, { ...e, floor:run.f }, at))return false;
      if(e.tutorial)p.claimed.tutorialKey = true;
      if(e.storyKeeper && !pilgrimage()) (player.vault ||= {})[run.r] = 1;
      return true;
    }
    function victory(e) {
      const d = dg(); if(!d || !e)return false;
      const newTutorialSeal = e.tutorial && !current().claimed.tutorialKey;
      const at = a.now(), day = a.day();
      const stage = player => stageVictory(player,d,e,at,day);
      if(special(d.r) && e.challengeBoss){
        if(!d.fighting || a.depthDefeat?.({ visit:d.visit, floor:d.f, enemy:e, stage, rematch:d.rematch, day }) !== true)
          return false;
        d.fighting=false;
      }else if(pilgrimage() && !d.tutorial && e.deepBoss && d.f===3 && a.deepDefeat){
        if(a.deepDefeat({ region:d.r, floor:d.f, day, deepBoss:true, enemy:e, stage })!==true)return false;
      }else if(!stage(s()))return false;
      const p = current();
      if(newTutorialSeal)a.toast('Entrance guardian defeated. The starter chest is unlocked.');
      d.keeper = p.storyKeeper; d.left = d.tutorial ? (p.claimed.tutorialKey ? 0 : 1) : DungeonProgress.missing(p,Dungeons.get(d.r).floors.length).length;
      if(e.lieutenant)a.toast(pilgrimage() ? 'Floor seal recovered.' : 'Floor seal recovered. ' + d.left + ' left.');
      return true;
    }
    const foot=()=>a.scene.dungeonFoot?.()||a.scene.pos();
    const closeEnough=e=>{
      if(a.scene.interactionDistance)return Number.isFinite(a.scene.interactionDistance(e));
      const [x,y]=foot();
      return Math.hypot(x-e.x,y-e.y)<=1.35;
    };
    const attempt=()=>({owner:s(),d:dg(),floor:dg().f,at:foot(),hp:s().hp});
    function stillAt(t){
      if(s()!==t.owner||dg()!==t.d||dg()?.f!==t.floor)return false;
      const [x,y]=foot();
      return Math.hypot(x-t.at[0],y-t.at[1])<=.08&&s().hp>=t.hp;
    }
    function interruptReturn(notify=false){
      if(!returnAttempt)return false;
      clearTimeout(returnAttempt.timer);returnAttempt=null;
      if(notify)a.toast('Return interrupted.');
      return true;
    }
    function interrupt(notify=false){
      interruptReturn(notify);
      if(!lockAttempt)return;
      clearTimeout(lockAttempt.timer);lockAttempt=null;
      if(notify)a.toast('Lock attempt interrupted.');
    }
    function presentReward(id, notice) {
      rewardNotice = { ...notice, id, visit: floorVisit };
      a.openActivity('dungeon.reward', id);
    }

    function readActivity(pageId, id) {
      const d = dg();
      if (pageId === 'dungeon.reward') {
        const notice = rewardNotice;
        if (!d || !notice || notice.visit !== floorVisit || notice.id !== id) return null;
        const pending = notice.claim && current().pendingDyes?.[notice.claim];
        const dye = pending && a.dyeName?.(pending);
        return {
          contextId: JSON.stringify([floorVisit, d.r, d.f, id]), title: notice.title,
          details: notice.details, reward: notice.reward,
          actions: dye ? [{ id: 'dungeon.takeDye', target: notice.claim,
            revision: pending, label: 'Take ' + dye + ' dye' }] : []
        };
      }
      if (pageId === 'dungeon.exit') {
        if (!d || id !== 'exit') return null;
        return { contextId: JSON.stringify([floorVisit, d.r, d.f, id]), title: 'Leave dungeon',
          details: 'Return to the surface. Your dungeon discoveries will be saved.',
          actions: [{ id: 'dungeon.leave', revision: floorVisit, reason: activityBlock() }] };
      }
      const e = d && a.scene.find(entity => entity.id === id);
      if (!e || !closeEnough(e)) return null;
      const facts = { contextId: JSON.stringify([floorVisit, d.r, d.f, e.id]), title: e.name || 'Dungeon' };
      if (pageId === 'dungeon.cache') {
        if (e.kind !== 'dcache' || !e.repeatable || !e.difficulty) return null;
        const phase = DungeonProgress.cacheStatus(current(), e.repeatable, a.now());
        if (phase.phase !== 'ready') return { ...facts, message: phase.phase === 'retry'
          ? 'The lock is jammed. Try again shortly.' : 'This chest is restocking.' };
        const chance = a.stealOdds?.(e.difficulty);
        if (!Number.isFinite(chance)) return null;
        return { ...facts, details: 'Stealing ' + e.difficulty + ' · ' + chance + '% chance',
          actions: [{ id: 'dungeon.pickLock', revision: chance, reason: activityBlock() }] };
      }
      if (pageId === 'dungeon.record')
        return e.kind === 'dlore' && current().lore[e.id] && (e.docket || e.record) ? facts : null;
      if (pageId !== 'dungeon.interaction') return null;
      if (e.kind === 'ltable' && !current().storyKeeper)
        return { ...facts, details:'The keeper stands between you and the note.' };
      if (e.kind === 'dlore' && current().lore[e.id] && !e.docket && !e.record)
        return { ...facts, details:'An old note reads: '+e.text };
      if (e.kind === 'dreturn') {
        const arrival = a.returnDestination?.(d.r);
        if (!arrival) return { ...facts, message: 'The pad is dormant.' };
        return { ...facts, details: 'Hold still until the pad carries you there.',
          actions: [{ id: 'dungeon.return', revision: arrival.id, label: 'Return to ' + arrival.name,
            reason: activityBlock() }] };
      }
      if (!['dgate', 'dlever', 'dsecret'].includes(e.kind)) return null;
      const opened = !!current().gates[e.target || e.gate || e.id];
      if (opened) return { ...facts, details: e.discoveryOnly
        ? 'You have marked this clue. ' + e.text : 'The passage is open.' };
      const canOpen = e.discoveryOnly || e.kind !== 'dgate';
      return { ...facts, details: e.text || (canOpen ? 'This control opens a shortcut. You can return through it later.'
        : 'A nearby control opens this passage. Another route goes around.'),
        actions: canOpen ? [{ id: 'dungeon.open', revision: e.target || e.gate || e.id,
          label: e.discoveryOnly ? 'Mark the clue' : 'Open passage', reason: activityBlock() }] : [] };
    }

    function activityBlock() {
      if (returnAttempt || lockAttempt) return 'An attempt is already underway.';
      if (a.travelBlocked?.()) return 'This action is unavailable while you are occupied.';
    }

    function runActivity(command, id, revision) {
      const pageId = command === 'dungeon.takeDye' ? 'dungeon.reward' : command === 'dungeon.leave' ? 'dungeon.exit' :
        command === 'dungeon.pickLock' ? 'dungeon.cache' : 'dungeon.interaction';
      const facts = readActivity(pageId, id);
      const offered = facts?.actions?.find(action => action.id === command && action.revision === revision && !action.reason);
      if (!offered) return false;
      if (command === 'dungeon.takeDye') return takeDye(offered.target);
      if (command === 'dungeon.leave') {
        exit();
        return true;
      }
      if (command === 'dungeon.return') return startReturn(id);
      if (command === 'dungeon.pickLock') return stealCache(id);
      open(id);
      return true;
    }

    function returnOffer(e){
      if(!closeEnough(e))return;
      const arrival=a.returnDestination?.(dg().r);
      const leave={t:'Leave',a:'closesheet'};
      if(!arrival)return a.dialog(e,'The pad is dormant.',[leave]);
      return a.dialog(e,'Return to '+arrival.name+'. Hold still until the pad carries you there.',
        [{t:'Return to '+arrival.name,a:'dreturn',d:{id:e.id}},leave]);
    }
    function startReturn(id){
      const e=a.scene.find(e=>e.kind==='dreturn'&&e.id===id);
      if(!dg()||!e||!closeEnough(e)||returnAttempt||lockAttempt)return false;
      if(a.travelBlocked?.()){a.toast('You can’t use the pad in combat.');return false;}
      const arrival=a.returnDestination?.(dg().r);
      if(!arrival)return false;
      a.close();
      const t=returnAttempt=attempt();
      const poll=()=>{
        if(returnAttempt!==t)return;
        if(!stillAt(t)||a.travelBlocked?.()){interruptReturn(true);return;}
        const left=t.until-a.now();
        if(left>0){t.timer=setTimeout(poll,Math.min(left,80));return;}
        const destination=a.returnDestination?.(t.d.r);
        if(!destination||destination.id!==arrival.id){interruptReturn(true);return;}
        returnAttempt=null;
        leave(destination.pos,destination.r);
      };
      t.until=a.now()+RETURN_TIME;
      t.timer=setTimeout(poll,80);
      a.toast('Returning to '+arrival.name+'…');
      return true;
    }
    function cacheOffer(e){
      if(!closeEnough(e))return;
      const phase=DungeonProgress.cacheStatus(current(),e.repeatable,a.now());
      if(phase.phase!=='ready'){
        const remaining=Math.ceil((phase.until-a.now())/1000);
        return a.toast(phase.phase==='retry'?'Try again in '+remaining+'s.':
          'This chest restocks in '+Math.ceil(remaining/60)+' min.');
      }
      if(!e.difficulty)return collectCache(e,true);
      const chance=a.stealOdds?.(e.difficulty);
      if(!Number.isFinite(chance))return;
      return a.dialog(e,'Stealing '+e.difficulty+' · '+chance+'% chance',
        [{t:'Try the lock',a:'dstealcache',d:{id:e.id}},{t:'Leave',a:'closesheet'}]);
    }
    function collectCache(e,success){
      if(!DungeonProgress.resolveCache(current(),e.repeatable,a.now(),success))return false;
      if(!success){a.cacheAlert?.(e);a.save();a.toast('The lock held.');return false;}
      const r=dg().r, depth=dg().f+1, locked=!!e.difficulty;
      const granted=a.grant({gold:r+depth*(locked?12:5),mats:{[r]:locked?2:1}});
      a.scene.FX.treasure(e.x,e.y);a.save();a.hud();a.scene.refresh();
      presentReward(e.id, { title: e.name, reward: granted, details: 'Restocks in 30 min.' });
      return true;
    }
    function stealCache(id){
      const e=a.scene.find(e=>e.kind==='dcache'&&e.id===id&&e.repeatable&&e.difficulty);
      if(!dg()||!e||!closeEnough(e)||lockAttempt||returnAttempt||a.travelBlocked?.())return false;
      const chance=a.stealOdds?.(e.difficulty);
      if(!Number.isFinite(chance)||DungeonProgress.cacheStatus(current(),e.repeatable,a.now()).phase!=='ready')return false;
      a.close();
      const t=lockAttempt=attempt();
      t.timer=setTimeout(()=>{
        if(lockAttempt!==t)return;
        lockAttempt=null;
        if(!stillAt(t)||!closeEnough(e)||a.travelBlocked?.())return;
        collectCache(e,a.random()*100<chance);
      },LOCK_TIME);
      return true;
    }
    function reward(e, confirmed=false) {
      const d = dg(), p = current(); if (!d) return;
      const starter = !!e.tutorial, vault = e.kind === 'chest' && !starter, id = starter ? 'tutorial' : vault ? 'vault' : e.id;
      if (p.pendingDyes?.[id]) return presentReward(e.id, { title: e.name || 'Chest', claim: id });
      if (vault && pilgrimage() && !d.tutorial && !confirmed) return vaultOffer(e);
      if (p.claimed[id]) return a.toast('Already collected today.');
      if (!vault&&!starter&&a.unlock&&a.unlock(e,()=>reward(e)))return;
      if (starter && !p.claimed.tutorialKey) {
        const details = 'The entrance guardian holds this chest’s key.';
        return presentReward(e.id, { title: e.name || 'Starter chest', details });
      }
      if (vault && pilgrimage()) {
        const status=expedition.vaultStatus(p,d.r);
        if(status?.state!=='ready')return presentReward(e.id,{ title:e.name || 'Vault chest', details:status?.text });
      }
      if (vault && !DungeonProgress.canVault(p,Dungeons.get(d.r).floors.length)) {
        const need = DungeonProgress.missing(p,Dungeons.get(d.r).floors.length).map(f=>Dungeons.floor(d.r,f).name).join(', ');
        const detail=need?'Recover the seals from '+need+'.':'';
        const details = [detail,p.deepBoss?'':'Defeat the vault boss to open the chest.'].filter(Boolean).join(' ');
        return presentReward(e.id, { title: e.name || 'Vault chest', details });
      }
      const t = d.r, tier = vault ? 8 : t, lk = a.luck(), o = {gold: vault || starter ? 30*tier+20 : CACHE_GOLD.multiplier*t+CACHE_GOLD.base,mats:{[tier]:vault || starter ? a.int(4,6) : CACHE_GOLD.materials},sigils:vault || starter ? 1+(a.random()<.4?1:0) : 0,items:[a.item(a.rarity(lk,vault || starter ? 2 : 1),tier)],scrolls: []};
      if (vault || starter) { o.bless=a.random()<.06?1:0; o.gscr=a.random()<.3?1:0; const dye=a.dye(.12); if(dye)(p.pendingDyes ||= {})[id]=dye; }
      let note=''; const u='u_w'+t;
      if ((vault || starter) && !s().codex[u]) { s().dpity[t]=(s().dpity[t]||0)+1; if(a.random()<.2*(1+lk/100)||s().dpity[t]>=5) {o.items.push(a.unique(u));s().dpity[t]=0;note='At the bottom of the chest: a named rare.';} }
      DungeonProgress.claim(p,id);
      if(!starter&&a.fieldPage?.(t))note+=(note?' ':'')+'You found a sealed field page.';
      if(vault){
        if(pilgrimage()){
          const reading=expedition.vaultReading(t,!p.vaultOpened && !s().dungeonTrophies?.[t]);
          p.vaultOpened = true;
          const noteEntity=a.scene.find(e=>e.kind==='dlore'&&!e.record&&!e.docket);
          const page=expedition.regionalReading(t,d.f,{vaultOpened:true});
          if(noteEntity&&page){noteEntity.name=page.title;noteEntity.text=page.fullText;}
          if(reading)note+=(note?' ':'')+reading.text;
        }else{
          s().dungeonTrophies ||= {};
          s().dungeonTrophies[t] ||= Dungeons.species[Dungeons.get(t).deepBoss].name;
        }
      }
      if (vault || starter) { s().stats.dungeons++; d.done = true; }
      if (starter) a.guideChest();
      const g=a.grant(o); a.scene.FX.treasure(e.x,e.y); a.save(); a.hud(); a.scene.refresh();
      const title = starter ? 'Starter chest' : vault ? 'The vault chest' : 'A hidden cache';
      const details = [note, 'Collected for today.'].filter(Boolean).join(' ');
      presentReward(e.id, { title, details, reward: g, claim: id });
    }
    function takeDye(id) {
      const p = current(), dye = p?.pendingDyes && Object.hasOwn(p.pendingDyes,id) && p.pendingDyes[id];
      if (!dye || !a.dyeName?.(dye)) return false;
      delete p.pendingDyes[id];
      a.pickupDye(dye);
      a.save();
      a.hud();
      return true;
    }
    function interact(e) {
      const d=dg(),p=current(); if(!d||!e) return;
      if(e.kind==='dtravel')return travel(e.id);
      if(pilgrimage() && !d.tutorial && e.kind==='chest' && !e.tutorial) return vaultOffer(e);
      if(pilgrimage() && e.kind==='dlore' && !e.notice && !e.docket && !e.record && !d.tutorial)
        return special(d.r) ? depthReading(e) : regionalRecord(e);
      if (e.kind === 'dlore' && a.openActivity) {
        if (!closeEnough(e)) return false;
        p.lore[e.id] = true;
        a.save();
        return e.docket || e.record ? a.record(e) : a.openActivity('dungeon.interaction', e.id);
      }
      if (a.openActivity) {
        const pageId = e.kind === 'dcache' && e.repeatable && e.difficulty ? 'dungeon.cache' : 'dungeon.interaction';
        if (readActivity(pageId, e.id)) return a.openActivity(pageId, e.id);
      }
      if(e.kind==='dreturn')return returnOffer(e);
      if(e.repeatable)return cacheOffer(e);
      if(e.kind==='dcache'||e.kind==='chest') return reward(e);
      if(e.kind==='dlore') {p.lore[e.id]=true;a.save();if(e.docket||e.record)return a.record(e);return a.dialog(e,'An old note reads: '+e.text,[{t:'Leave',a:'closesheet'}]);}
      if(e.discoveryOnly) {
        const marked=!!p.gates[e.id];
        return a.dialog(e,marked?'You have marked this clue. '+e.text:e.text,
          marked?[{t:'Leave',a:'closesheet'}]:[{t:'Mark the clue',a:'dopen',d:{id:e.id}},{t:'Leave',a:'closesheet'}]);
      }
      if(e.kind==='dgate') return a.dialog(e,p.gates[e.target||e.gate||e.id]?'The passage is open.':(e.text||'A nearby control opens this passage. Another route goes around.'),[{t:'Leave',a:'closesheet'}]);
      if(e.kind==='dlever'||e.kind==='dsecret') return a.dialog(e,p.gates[e.target||e.gate||e.id]?'The passage is open.':(e.text||'This control opens a shortcut. You can return through it later.'),[{t:p.gates[e.target||e.gate||e.id]?'Leave':'Open passage',a:p.gates[e.target||e.gate||e.id]?'closesheet':'dopen',d:{id:e.id}},{t:'Stay',a:'closesheet'}]);
    }
    function travel(id, offset=0) {
      const e=a.scene.find(e=>e.id===id&&e.kind==='dtravel');
      if(!e)return false;
      if(e.to<0)return exit();
      const at=e.destinationFlight?DungeonDiagonal.arrival(e.destinationFlight,offset):e.arrival;
      if(e.destinationFlight){
        const layout=Dungeons.build(dg().r,e.to), progress=current();
        const [dx,dy]=e.destinationFlight.inward;
        const clear=point=>DungeonProgress.validPosition(layout,point,progress,a.now(),true);
        if(!clear(at)||!clear([at[0]+dx*.25,at[1]+dy*.25]))return false;
      }
      return floor(e.to,at);
    }
    function open(id) {const e=a.scene.find(e=>e.id===id);if(!e)return;const p=current();p.gates[e.target||e.gate||e.id]=true;a.scene.dungeonRefresh(p);a.close();a.save();a.toast(e.discoveryOnly?'Clue marked.':'Passage opened. Check the dungeon map for the newly open route.');}
    function table(e) {const p=current();if(!a.main())return a.toast('Your main character is following this trail.');if(a.haveTable(dg().r))return a.toast('The pedestal is empty.');if(!p.storyKeeper)return a.openActivity ? a.openActivity('dungeon.interaction',e.id) : a.dialog(e,'The keeper stands between you and the note.',[{t:'Leave',a:'closesheet'}]);a.takeTable(dg().r);a.save();a.scene.refresh();}
    const dismiss = { t:'Leave', a:'closesheet' };
    const expeditionButton = (id, command, label) => ({ t:label, a:'dexpedition', d:{id,command} });

    function vaultOffer(e) {
      if(!closeEnough(e) || activityBlock())return false;
      const p=current(), d=dg();
      if(p.pendingDyes?.vault)return reward(e);
      const status=expedition.vaultStatus(p,d.r);
      const actions=[dismiss];
      if(status.state==='ready')actions.unshift(expeditionButton(e.id,'vault-open',status.action));
      a.dialog({ ...e,name:status.title }, status.text || 'The seals are in place.',actions);
      return true;
    }

    function resetDepthBoss(enemy) {
      const d=dg();
      if(!special(d?.r) || !enemy?.challengeBoss || enemy.dead)return false;
      if(a.scene.resetPilgrimageKeeper?.(enemy)!==true)return false;
      d.fighting=false;
      d.rematch=false;
      return true;
    }

    function regionalRecord(e, full = false) {
      const d=dg(), p=current();
      if(!closeEnough(e) || activityBlock())return false;
      const wasRead=p.lore[e.id] && !full;
      const reading=expedition.regionalReading(d.r,d.f,{ read:wasRead, vaultOpened:p.vaultOpened, seal:!!p.seals[d.f] });
      if(!reading){
        if(d.f!==3 || p.vaultOpened)return false;
        a.dialog({...e,name:'Sealed note'},'Open the vault chest to read this note.',[dismiss]);
        return true;
      }
      const finding=findingSites[d.r+':'+d.f];
      const actions=[];
      if(wasRead)actions.push(expeditionButton(e.id,'full-note','Read the full note'));
      if(finding)actions.push(expeditionButton(e.id,'finding',finding[1]));
      if(reading.afterSeal)actions.push(expeditionButton(e.id,'seal-note',reading.afterSeal.title));
      p.lore[e.id]=true;
      a.save();
      a.dialog({ ...e, name:reading.title }, reading.text, [...actions,dismiss]);
      return true;
    }

    function depthReading(e) {
      if(!closeEnough(e) || activityBlock() || e.hidden)return false;
      const d=dg(), progress=current(), state=a.expeditionState?.();
      const challenge=state?.shared?.challenge, reading=depths.readings[e.site];
      if(!challenge || !reading)return false;
      const actions=[];
      let details=reading.text;
      if(e.site==='lift' && !challenge.bypass)actions.push(expeditionButton(e.id,'grate',reading.action));
      if(e.site==='tablet' && !challenge.bypass)return false;
      if(e.site==='tablet' && progress.lore[e.id])details=reading.reread;
      if(e.site==='repair' && !challenge.repair)actions.push(expeditionButton(e.id,'repair','Work on the return catch'));
      if(e.site==='repair' && challenge.repair)details='The gate stays open when you let go of the handle.';
      if(e.site==='books'){
        details += ' ' + reading.extra;
        actions.push(expeditionButton(e.id,'exercise',reading.action));
      }
      if(e.site==='bench' && challenge.bench && !state.personal.visit?.recovered)
        actions.push(expeditionButton(e.id,'recover',reading.action));
      if(e.site==='bench' && !challenge.bench)details='The recovery bench is closed.';
      if(e.site==='court' && !d.fighting)actions.push(expeditionButton(e.id,'engage',
        challenge.victory?'Challenge the measure again':reading.action));
      if(e.site==='case' && !challenge.prizeClaimed)actions.push(expeditionButton(e.id,'prizes',reading.action));
      if(e.site==='case' && challenge.prizeClaimed)details='The household has collected the case.';
      if(e.site==='accounts')actions.push(expeditionButton(e.id,'accounts',reading.action));
      if(e.site==='accounts')details=reading.paragraphs.join('\n\n');
      progress.lore[e.id]=true;
      a.save();
      a.dialog({ ...e, name:reading.title }, details || reading.title, [...actions,dismiss]);
      return true;
    }

    function expeditionCommand(id, command) {
      const d=dg(), e=d&&a.scene.find(entity=>entity.id===id && ['dlore','chest'].includes(entity.kind));
      if(!d || !e || e.hidden || !closeEnough(e) || activityBlock())return false;
      if(e.kind==='chest'){
        if(command!=='vault-open' || d.tutorial || e.tutorial || special(d.r) || expedition.vaultStatus(current(),d.r)?.state!=='ready')return false;
        reward(e,true);
        return true;
      }
      if(!special(d.r)){
        if(e.docket || e.record || d.tutorial)return false;
        const finding=findingSites[d.r+':'+d.f];
        if(command==='finding'&&finding)return a.expeditionAction?.('finding',{source:finding[0]})===true;
        if(command==='full-note')return regionalRecord(e,true);
        if(command!=='seal-note')return false;
        const seal=expedition.regionalReading(d.r,d.f,{seal:!!current().seals[d.f]})?.afterSeal;
        if(!seal)return false;
        a.dialog({ ...e,name:seal.title }, seal.text, [dismiss]);
        return true;
      }
      if(command==='engage' && e.site==='court'){
        if(d.fighting)return false;
        const boss=a.scene.find(enemy=>enemy.challengeBoss&&!enemy.dead);
        if(!boss)return a.toast('Leave the floor and return for a fresh challenge.');
        const state=a.expeditionState();
        if(state.shared.challenge.victory && state.personal.rematchDay===a.day())return a.toast('Collected today.');
        boss.hidden=false;
        if(a.engageDepth?.(boss)!==true){boss.hidden=true;return false;}
        d.fighting=true;
        d.rematch=!!state.shared.challenge.victory;
        return true;
      }
      const expected={lift:'grate',repair:'repair',books:'exercise',bench:'recover',accounts:'accounts',case:'prizes'};
      if(!Object.hasOwn(expected,e.site)||expected[e.site]!==command)return false;
      if(a.expeditionAction?.(command,{visit:d.visit})!==true)return false;
      if(['grate','repair','recover','prizes'].includes(command)){a.close();a.scene.dungeonRefresh(current());a.hud();}
      return true;
    }

    return { enter,restore,floor,exit,moved,fight,victory,stageVictory,expeditionCommand,resetDepthBoss,reward,takeDye,interact,travel,startReturn,interrupt,stealCache,open,table,progress,current,snapshot,
      readActivity, runActivity };
  }
  return {create,CACHE_GOLD};
})();
