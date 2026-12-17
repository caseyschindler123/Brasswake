/* Dungeon game rules use the game's narrow adapter; Scene owns drawing/movement. */
const DungeonPlay = (() => {
  const RETURN_TIME=2400, LOCK_TIME=1200;
  const CACHE_GOLD = { multiplier:10, base:8, materials:2 };
  function create(a) {
    let movementSave=0,lastMovementSave=0, returnAttempt=null, lockAttempt=null;
    let floorVisit = 0;
    let rewardNotice = null;
    const s = () => a.state(), dg = () => a.run(), progress = r => {
      const p=DungeonProgress.ensure(s(),r,a.day());
      const revision=Dungeons.revision(r);
      if(p.layout!==revision)DungeonProgress.revise(p,Dungeons.get(r).floors.map(f=>Dungeons.build(r,f.f)),revision,a.now());
      return p;
    };
    const current = () => { const d = dg(); return d && progress(d.r); };
    function snapshot(departing = false) {
      clearTimeout(movementSave);movementSave=0;
      const d=dg(),m=a.scene.debug().map;if(!d||!m||!m.dungeonFloor||m.r!==d.r||m.f!==d.f)return;
      DungeonProgress.compact(s(),a.now());
      const p=current();p.seen[d.f]=DungeonProgress.packSeen(m.discovered||[]);
      for(const e of m.ents)if(e.home||e.dungeonPursuit)DungeonProgress.rememberPursuit(p,e,d.f,a.now(),departing);
      p.bodies=p.bodies||{};
      for(const e of m.ents)if(e.kind==='corpse'&&e.id&&e.decay>0)p.bodies[e.id]={x:e.x,y:e.y,floor:d.f,loot:e.loot,empty:!!e.empty,orphan:e.orphan,until:a.now()+e.decay*1000};
      const at=a.scene.dungeonFoot?.()||a.scene.pos();s().dungeon={layout:Dungeons.revision(d.r),r:d.r,f:d.f,x:at[0],y:at[1],back:d.back,tutorial:d.tutorial};
    }
    function floor(f, pos) {
      const d = dg(), def = Dungeons.get(d.r);
      if (!Number.isInteger(f) || f < 0 || f >= def.floors.length) return;
      interrupt();
      snapshot();
      floorVisit++;
      rewardNotice = null;
      d.f = f; const p = progress(d.r), layout = Dungeons.build(d.r, f);
      d.left = d.tutorial ? (p.claimed.tutorialKey ? 0 : 1) : DungeonProgress.missing(p, def.floors.length).length;
      d.keeper = p.storyKeeper; d.done = !!p.claimed.vault;
      if(f>0&&!d.tutorial)p.arrivals[f]=true;
      const at = DungeonProgress.validPosition(layout, pos, p, a.now()) ? pos : layout.entry;
      s().dungeon = { layout:Dungeons.revision(d.r), r: d.r, f, x: at[0], y: at[1], back: d.back, tutorial: d.tutorial };
      a.close(); a.scene.enterDungeon(d.r, { floor: f, progress: p, now: a.now(), tutorial: d.tutorial, pos: at });
      a.save(); a.hud();
    }
    function enter(r, resume, shortcut, approach, starter=false) {
      const saved = resume && s().dungeon;
      const back = saved && saved.back || approach || a.scene.pos();
      a.setRun({ r, f: 0, back, tutorial: saved ? !!saved.tutorial : r===1 && (starter || ['vault','chest'].includes(a.guideId())), done: false, left: 0 });
      if (!saved && r===1 && a.guideId()==='vault') a.guideStart();
      const discovered=!saved&&!dg().tutorial&&progress(r).arrivals[shortcut];
      floor(saved ? saved.f : discovered ? shortcut : 0, saved?.layout===Dungeons.revision(r) ? [saved.x, saved.y] : null);
    }
    function restore() {
      const d = s().dungeon;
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
      const outside=d&&Dungeons.surface(r)&&a.scene.dungeonReturn ? a.scene.dungeonReturn(r,back) : back;
      leave(outside,r);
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
      const d = dg(), p = current(); if (!d || !e || !p) return;
      a.fight(Dungeons.encounter(e,a.foe));
    }
    function victory(e) {
      const d = dg(), p = current(); if (!d || !e) return;
      if(!DungeonProgress.defeat(p, Object.assign({}, e, { floor:d.f }), a.now()))return false;
      if (e.tutorial&&!p.claimed.tutorialKey){p.claimed.tutorialKey = true;a.toast('Entrance guardian defeated. The starter chest is unlocked.');}
      d.keeper = p.storyKeeper; d.left = d.tutorial ? (p.claimed.tutorialKey ? 0 : 1) : DungeonProgress.missing(p,Dungeons.get(d.r).floors.length).length;
      if (e.storyKeeper) s().vault[d.r] = 1;
      if (e.lieutenant) a.toast('Floor seal recovered. ' + d.left + ' left.');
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
    function reward(e) {
      const d = dg(), p = current(); if (!d) return;
      const starter = !!e.tutorial, vault = e.kind === 'chest' && !starter, id = starter ? 'tutorial' : vault ? 'vault' : e.id;
      if (p.pendingDyes?.[id]) return presentReward(e.id, { title: e.name || 'Chest', claim: id });
      if (p.claimed[id]) return a.toast('Already collected today.');
      if (!vault&&!starter&&a.unlock&&a.unlock(e,()=>reward(e)))return;
      if (starter && !p.claimed.tutorialKey) {
        const details = 'The entrance guardian holds this chest’s key.';
        return presentReward(e.id, { title: e.name || 'Starter chest', details });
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
        s().dungeonTrophies ||= {};
        s().dungeonTrophies[t] ||= Dungeons.species[Dungeons.get(t).deepBoss].name;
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
      if(e.to<0){exit();return true;}
      const at=e.destinationFlight?DungeonDiagonal.arrival(e.destinationFlight,offset):e.arrival;
      if(e.destinationFlight){
        const layout=Dungeons.build(e.r,e.to), progress=current();
        const [dx,dy]=e.destinationFlight.inward;
        const clear=point=>DungeonProgress.validPosition(layout,point,progress,a.now(),true);
        if(!clear(at)||!clear([at[0]+dx*.25,at[1]+dy*.25]))return false;
      }
      floor(e.to,at);return true;
    }
    function open(id) {const e=a.scene.find(e=>e.id===id);if(!e)return;const p=current();p.gates[e.target||e.gate||e.id]=true;a.scene.dungeonRefresh(p);a.close();a.save();a.toast(e.discoveryOnly?'Clue marked.':'Passage opened. Check the dungeon map for the newly open route.');}
    function table(e) {const p=current();if(!a.main())return a.toast('Your main character is following this trail.');if(a.haveTable(dg().r))return a.toast('The pedestal is empty.');if(!p.storyKeeper)return a.openActivity ? a.openActivity('dungeon.interaction',e.id) : a.dialog(e,'The keeper stands between you and the note.',[{t:'Leave',a:'closesheet'}]);a.takeTable(dg().r);a.save();a.scene.refresh();}
    return { enter,restore,floor,exit,moved,fight,victory,reward,takeDye,interact,travel,startReturn,interrupt,stealCache,open,table,progress,current,snapshot,
      readActivity, runActivity };
  }
  return {create,CACHE_GOLD};
})();
