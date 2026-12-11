/* Dungeon game rules use the game's narrow adapter; Scene owns drawing/movement. */
const DungeonPlay = (() => {
  const CACHE_GOLD = { multiplier:10, base:8, materials:2 };
  function create(a) {
    let movementSave=0,lastMovementSave=0;
    const s = () => a.state(), dg = () => a.run(), progress = r => {
      const p=DungeonProgress.ensure(s(),r,a.day());
      const revision=Dungeons.revision(r);
      if(p.layout!==revision)DungeonProgress.revise(p,Dungeons.get(r).floors.map(f=>Dungeons.build(r,f.f)),revision,a.now());
      return p;
    };
    const current = () => { const d = dg(); return d && progress(d.r); };
    function snapshot() {
      clearTimeout(movementSave);movementSave=0;
      const d=dg(),m=a.scene.debug().map;if(!d||!m||!m.dungeonFloor||m.r!==d.r||m.f!==d.f)return;
      DungeonProgress.compact(s(),a.now());
      const p=current();p.seen[d.f]=DungeonProgress.packSeen(m.discovered||[]);
      p.bodies=p.bodies||{};
      for(const e of m.ents)if(e.kind==='corpse'&&e.id&&e.decay>0)p.bodies[e.id]={x:e.x,y:e.y,floor:d.f,loot:e.loot,empty:!!e.empty,orphan:e.orphan,until:a.now()+e.decay*1000};
      const at=a.scene.dungeonFoot?.()||a.scene.pos();s().dungeon={layout:Dungeons.revision(d.r),r:d.r,f:d.f,x:at[0],y:at[1],back:d.back,tutorial:d.tutorial};
    }
    function floor(f, pos) {
      const d = dg(), def = Dungeons.get(d.r);
      if (!Number.isInteger(f) || f < 0 || f >= def.floors.length) return;
      snapshot();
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
    function exit() {
      snapshot();
      const d = dg(), back = d && d.back || s().pos;
      const r=d ? d.r : s().region;
      const outside=d&&Dungeons.surface(r)&&a.scene.dungeonReturn ? a.scene.dungeonReturn(r,back) : back;
      s().dungeon = null; a.setRun(null); a.close(); a.scene.load(outside,r); if(a.surface)a.surface(); a.save(); a.hud();
    }
    function moved(x, y) {
      const d = dg(); if (!d) return;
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
    function reward(e) {
      const d = dg(), p = current(); if (!d) return;
      const starter = !!e.tutorial, vault = e.kind === 'chest' && !starter, id = starter ? 'tutorial' : vault ? 'vault' : e.id;
      if (p.pendingDyes?.[id]) return showDye(p,id);
      if (p.claimed[id]) return a.toast('Already collected today.');
      if (!vault&&!starter&&a.unlock&&a.unlock(e,()=>reward(e)))return;
      if (starter && !p.claimed.tutorialKey) return a.dialog(e,'The entrance guardian holds this chest’s key.',[{t:'Leave',a:'closesheet'}]);
      if (vault && !DungeonProgress.canVault(p,Dungeons.get(d.r).floors.length)) {
        const need = DungeonProgress.missing(p,Dungeons.get(d.r).floors.length).map(f=>Dungeons.floor(d.r,f).name).join(', ');
        const detail=need?'Recover the seals from '+need+'.':'';
        return a.dialog(e,[detail,p.deepBoss?'':'Defeat the vault boss to open the chest.'].filter(Boolean).join(' '),[{t:'Leave',a:'closesheet'}]);
      }
      const t = d.r, tier = vault ? 8 : t, lk = a.luck(), o = {gold: vault || starter ? 30*tier+20 : CACHE_GOLD.multiplier*t+CACHE_GOLD.base,mats:{[tier]:vault || starter ? a.int(4,6) : CACHE_GOLD.materials},sigils:vault || starter ? 1+(a.random()<.4?1:0) : 0,items:[a.item(a.rarity(lk,vault || starter ? 2 : 1),tier)],scrolls: []};
      if (vault || starter) { o.bless=a.random()<.06?1:0; o.gscr=a.random()<.3?1:0; const dye=a.dye(.12); if(dye)(p.pendingDyes ||= {})[id]=dye; }
      let note=''; const u='u_w'+t;
      if ((vault || starter) && !s().codex[u]) { s().dpity[t]=(s().dpity[t]||0)+1; if(a.random()<.2*(1+lk/100)||s().dpity[t]>=5) {o.items.push(a.unique(u));s().dpity[t]=0;note='At the bottom of the chest: a named rare.';} }
      DungeonProgress.claim(p,id);
      if(vault){
        s().dungeonTrophies ||= {};
        s().dungeonTrophies[t] ||= Dungeons.species[Dungeons.get(t).deepBoss].name;
      }
      if (vault || starter) { s().stats.dungeons++; d.done = true; }
      if (starter) a.guideChest();
      const g=a.grant(o); a.scene.FX.treasure(e.x,e.y); a.save(); a.hud(); a.scene.refresh();
      a.sheet('<p class="eyebrow">'+a.escape(Dungeons.get(t).name)+'</p><h2>'+(starter?'Starter chest':vault?'The vault chest':'A hidden cache')+'</h2>'+(note?'<p class="story">'+note+'</p>':'')+a.spoils(g)+'<p class="cap2">Collected for today.</p>'+dyeButton(p,id)+'<div class="row end"><button class="btn quiet" data-a="closesheet">Close</button></div>');
    }
    function dyeButton(p,id) {
      const dye = p.pendingDyes?.[id], name = dye && a.dyeName?.(dye);
      return name ? `<button class="btn solid" data-a="takechestdye" data-k="${id}">${a.dyeIcon(dye)} Take ${a.escape(name)} dye</button>` : '';
    }
    function showDye(p,id) {
      a.sheet('<h2>Chest</h2>'+dyeButton(p,id));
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
    function table(e) {const p=current();if(!a.main())return a.toast('Your main character is following this trail.');if(a.haveTable(dg().r))return a.toast('The pedestal is empty.');if(!p.storyKeeper)return a.dialog(e,'The keeper stands between you and the note.',[{t:'Leave',a:'closesheet'}]);a.takeTable(dg().r);a.save();a.scene.refresh();}
    return { enter,restore,floor,exit,moved,fight,victory,reward,takeDye,interact,travel,open,table,progress,current,snapshot };
  }
  return {create,CACHE_GOLD};
})();
