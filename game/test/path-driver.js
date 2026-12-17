// Injected by test:paths into localhost only. Never included in the game build.
window.installPathAudit = function ({ path, seed, mistakeEvery=0 }) {
  if (location.hostname !== 'localhost' || !window.__bw) throw Error('Path audit requires the local test server');
  const B = window.__bw, log = [], counters = {}, warnings = [];
  const economyRows=[];
  let randomState = seed >>> 0, offensiveQueries=0;
  const random = () => {
    randomState |= 0; randomState = randomState + 0x6D2B79F5 | 0;
    let t = Math.imul(randomState ^ randomState >>> 15, 1 | randomState);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const copy = x => JSON.parse(JSON.stringify(x));
  const snapshot = () => ({ path: B.S.path, sk: copy(B.S.sk), attr: copy(B.S.attr),
    hp: B.S.hp, mana: B.S.mana, stamina: B.S.stamina, bandages:B.S.bandages,tonics:B.S.tonics,gold: B.S.gold,bank:B.S.bank.gold,
    modes: copy(B.S.skillModes), statModes: copy(B.S.attrModes), targets: copy(B.S.skillTargets),
    statTargets: copy(B.S.attrTargets), stats: copy(B.S.stats), marks: Object.keys(B.S.boss).length,
    pages: Object.keys(B.S.pages), equipment: Object.fromEntries(Object.entries(B.S.eq).map(([k,id])=>[k,B.S.inv.find(i=>i.id===id)])),
    skillTotal: Progression.total(B.S), statTotal: Progression.statTotal(B.S) });
  function check(before) {
    if (Progression.total(B.S)>700 || Progression.statTotal(B.S)>225) throw Error('Shared cap exceeded');
    if (B.S.gold<0 || B.S.mana<0 || B.S.stamina<0 || B.S.hp<0) throw Error('Negative resource');
    if (!before) return;
    for (const [id,mode] of Object.entries(before.modes)) if(mode==='lock' && (before.sk[id]||0)!==(B.S.sk[id]||0)) throw Error('Locked skill changed: '+id);
    for (const [id,mode] of Object.entries(before.statModes)) if(mode==='lock' && before.attr[id]!==B.S.attr[id]) throw Error('Locked stat changed: '+id);
  }
  function act(name,data={}) {
    const prior=Math.random;
    try { Math.random=random; return B.ACT[name](data); }
    finally { Math.random=prior; }
  }
  function seeded(fn) { const prior=Math.random;try{Math.random=random;return fn();}finally{Math.random=prior;} }
  function dismiss() { act('coachok');act('closesheet'); }
  function settleStory(){
    for(let i=0;i<12;i++){
      const button=document.querySelector('dialog[data-story-scene][open] button[data-a=sbeat]');
      if(!button?.getClientRects().length)break;
      seeded(()=>button.click());
    }
    if(document.querySelector('[data-a=stay]')?.getClientRects().length)act('stay');
  }
  function record(kind,before,extra={}) {
    check(before);counters[kind]=(counters[kind]||0)+1;
    const after=snapshot();
    log.push({kind,r:B.S.region,q:after.stats.q,deltaGold:after.gold-before.gold,deltaBank:after.bank-before.bank,
      gains:Object.fromEntries(Progression.ids.map(id=>[id,+( (after.sk[id]||0)-(before.sk[id]||0)).toFixed(1)]).filter(([,v])=>v)),
      attrs:Object.fromEntries(Progression.stats.map(id=>[id,+(after.attr[id]-before.attr[id]).toFixed(1)]).filter(([,v])=>v)),
      hp:after.hp,mana:after.mana,stamina:after.stamina,...extra});
    return after;
  }
  function answer(kind,wrong=false) {
    dismiss();const c=B.F||B.Q;if(!c?.task)throw Error('Missing real query for '+kind);
    if(['attack','backstab'].includes(kind) && mistakeEvery && ++offensiveQueries%mistakeEvery===0)wrong=true;
    if(B.Q?.step==='learn')act('qturn');
    const before=snapshot(),sql=wrong?'SELECT -987654321 AS unrelated_result':c.task.sql;
    const box=document.querySelector('#sql');if(!box)throw Error('SQL input missing for '+kind);
    box.value=sql;act('run');
    if(B.F?.busy)throw Error('Fast presentation did not complete');
    if(!wrong && B.F?.res && !B.F.res.ok)throw Error('Reference SQL rejected: '+JSON.stringify(B.F.res));
    if(B.Q && B.Q.step!=='result')throw Error('Reference SQL did not complete '+kind+': '+document.querySelector('#enc').textContent.slice(-500));
    record(kind,before,{grade:B.F?.res?.grade||(!wrong?'correct':'wrong'),result:(B.F?.after||B.Q?.result||'').replace(/<[^>]*>/g,' ').slice(0,160)});
    if(B.Q)act('qleave');
  }
  function equip() {
    const weapon={warrior:'swords',mage:'magery',thief:'fencing'}[path];
    const score=i=>(i.stats.def||0)*3+(i.stats.dmg||0)*3+(i.stats.xp||0)*3+(i.stats.learn||0)*2+(i.stats.deft||0)+(i.stats.luck||0)+(i.stats.gold||0);
    for(const slot of ['weapon','shield','armor','head','hands','feet','cloak','ring','charm','relic']) {
      const candidates=B.S.inv.filter(i=>i.slot===slot&&(slot!=='weapon'||i.w===weapon)&&(path!=='thief'||slot!=='armor'||/Leather/.test(i.name))).sort((a,b)=>score(b)-score(a));
      if(candidates[0] && B.S.eq[slot]!==candidates[0].id)act('equip',{id:candidates[0].id});
      else if(path==='thief'&&slot==='armor'&&!candidates.length&&B.S.eq.armor)act('unequip',{s:'armor'});
    }
    dismiss();
  }
  function rest(below=1) {
    if(B.S.hp<Progression.maxHp(B.S)*below) {const before=snapshot();act('rest',{c:4*B.S.region});record('paid-rest',before);}
    if(path==='mage') {
      const cost=Math.max(...Content.PAGES.filter(p=>p.book==='spell'&&B.S.pages[p.id]).map(p=>Progression.castCost(p.c)));
      if(B.S.mana<cost*2)for(let i=0;i<12&&B.S.mana<Math.min(Progression.maxMana(B.S),cost*3);i++){seeded(()=>B.beginSkillWork('recover'));answer('out-recover');}
    }
    if(path==='thief'&&B.S.stamina<16)for(let n=0;n<3&&B.S.stamina<Math.min(24,Progression.maxStamina(B.S));n++){seeded(()=>B.beginSkillWork('recover'));if(!B.Q)break;answer('out-stamina');}
  }
  function travel(r) {
    if(B.F||B.Q)throw Error('Travel with unfinished action');dismiss();
    const town=Scene.towns()[r],at=Scene.safePosition(town,r);if(!at)throw Error('No safe town '+r);
    Scene.warp(...at);B.HOST.entered(r);B.setCE(null);counters.travelShortcuts=(counters.travelShortcuts||0)+1;
    act('tab',{t:'world'});Scene.pause();
  }
  function contract(id) {seeded(()=>B.START.contract({id}));answer('lesson');equip();}
  async function buyShadowPage(r, teacher) {
    const page = Content.PAGES.find(page=>page.c===r&&!page.rare&&page.book==='shadow');
    if(B.S.pages[page.id])return;
    if(B.S.gold<page.price){warnings.push('Cannot afford '+page.id+' in Circle '+r);return;}
    const origin=Scene.pos();
    const {map}=Scene.debug();
    try{
      const approach=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[teacher.x+dx,teacher.y+dy])
        .filter(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x))
        .some(at=>{Scene.hop(...at);return Scene.farmReach(teacher);});
      if(!approach)throw Error('No approach to '+teacher.name);
      B.setCE(teacher);act('pages');
      const menu=id=>document.querySelector('#registered-menu [data-menu-page="'+id+'"]:not([hidden]):not([inert])');
      const shop=()=>menu('shop.circle-pages');
      const row=shop()?.querySelector('[data-menu-action="inspect"][data-menu-target='+JSON.stringify(page.id)+']');
      if(!row)throw Error('Missing Circle offer for '+page.id);
      const before=snapshot();
      row.click();
      const buy=menu('shop.offer')?.querySelector('[data-menu-action="confirm"]');
      if(!buy||buy.disabled)throw Error('Missing purchase confirmation for '+page.id);
      buy.click();
      const receipt=()=>menu('shop.offer')?.querySelector('[role="status"]')?.textContent;
      const expected='Bought '+page.name+' for '+page.price+' gold.';
      for(let n=0;n<20&&receipt()!==expected;n++)await new Promise(resolve=>setTimeout(resolve,25));
      if(receipt()!==expected||!B.S.pages[page.id]||before.gold-B.S.gold!==page.price)
        throw Error('The Circle purchase did not settle: '+page.id);
      record('buy-page',before,{page:page.id});
      menu('shop.offer').querySelector('[data-menu-action="back"]').click();
      const close=shop()?.querySelector('[data-menu-action="close"]');
      if(!close)throw Error('Circle pages did not return to the catalogue');
      close.click();
    }finally{Scene.hop(...origin);}
  }
  async function shopping(r) {
    const e=Scene.find(e=>e.r===r&&e.i===0&&['npc','odalys'].includes(e.kind));
    if(!e)throw Error('No regional teacher '+r);
    // Weapon and spell pages are earned elsewhere. The Circle shop offers shadow and craft pages.
    if(path==='thief')await buyShadowPage(r,e);
    await supplies(r,3);
    if(r===8){const before=snapshot();act('sellcommon');record('sell-unworn-common',before);}
    if(r===8)for(const vendor of Scene.ents().filter(e=>e.kind==='specialist'&&[0,1].includes(e.specialty))){
      B.setCE(vendor);seeded(()=>B.SH.specialist(vendor));const stock=B.S.cs['specialist:'+vendor.specialty];
      for(let n=0;n<2&&stock?.items.length;n++) {
        const skill={warrior:'swords',mage:'magery',thief:'fencing'}[path];
        const i=stock.items.findIndex(it=>it.slot==='weapon'&&it.w===skill&&(it.stats.dmg||0)>(B.S.inv.find(x=>x.id===B.S.eq.weapon)?.stats.dmg||0)||it.slot==='shield'&&(it.stats.def||0)>(B.S.inv.find(x=>x.id===B.S.eq.shield)?.stats.def||0));
        if(i<0)break;B.setCE(vendor);B.SH.specialist(vendor);const button=document.querySelector(`[data-a=buygear][data-i="${i}"]`),cost=button&&Number.parseInt(button.textContent,10);if(!cost||B.S.gold-cost<200)break;
        const before=snapshot(),item=stock.items[i];act('buygear',{i:String(i)});
        if(!B.S.inv.some(x=>x.id===item.id)||before.gold-B.S.gold!==cost)throw Error('The intended upgrade was not actually purchased: '+item.name);
        record('buy-upgrade',before,{name:item.name,cost});equip();
      }
    }
    if(path==='mage')for(let n=0;n<3&&SkillCrafting.can(B.S,'spellscroll',r);n++){B.setCE(e);act('profession',{id:'spellscroll'});if(B.Q)answer('inscribe-scroll');}
    dismiss();
  }
  async function supplies(r,desired=5) {
    const healer=Scene.find(e=>e.r===r&&e.kind==='healer');
    if(!healer)return;
    const {world}=Scene.debug();
    const walk=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[healer.x+dx,healer.y+dy])
      .find(([x,y])=>!world.solid[y*world.w+x]&&!world.occ.has(y*world.w+x));
    if(!walk)return;
    const origin=Scene.pos();
    Scene.hop(...walk);
    B.HOST.interact(healer);
    const menu=id=>document.querySelector('[data-menu-page="'+id+'"]:not([hidden]):not([inert])');
    const buy=()=>menu('shop.healer');
    const control=(root, action, target='')=>root?.querySelector(
      'button[data-menu-action="'+action+'"][data-menu-target="'+target+'"]');
    const enabled=button=>button && !button.disabled && button.getAttribute('aria-disabled')!=='true';
    for(const [id,key,goal] of [['town-draught','tonics',desired],['town-bandages','bandages',10]]){
      if(B.S[key]>=goal)continue;
      const select=control(buy(),'toggle',id);
      if(!enabled(select))continue;
      const before=snapshot();
      select.click();
      for(let quantity=1;quantity<goal-before[key];quantity++){
        const more=control(buy(),'increase',id);
        if(!enabled(more))break;
        more.click();
      }
      const review=control(buy(),'review-purchase');
      if(!enabled(review))throw Error('The Healer basket cannot be reviewed.');
      review.click();
      const confirm=control(menu('shop.healer.review'),'confirm-purchase');
      if(!enabled(confirm))throw Error('The Healer purchase cannot be confirmed.');
      confirm.click();
      for(let attempt=0;attempt<40&&!buy();attempt++)await new Promise(resolve=>setTimeout(resolve,25));
      if(!buy()||B.S[key]<=before[key])throw Error('The Healer purchase did not settle.');
      record(key==='tonics'?'buy-tonic':'buy-bandages',before);
    }
    control(buy(),'close')?.click();
    Scene.hop(...origin);
    dismiss();Scene.pause();
  }
  function closeFight(keepGear=false) {
    if(!B.F&&!B.LB?.victory)return;
    const dead=B.S.hp<=0,body=B.LB?.victory&&B.LB.e;
    if(body){
      const before=snapshot(),loot=body.loot||{};
      const offered=(loot.items||[]).map(it=>({id:it.id,rarity:it.rarity}));
      const purse=Math.round(loot.gold||0);
      const collected=act('lootall');
      record('corpse-collection',before,{life:body.bodyKey||body.id,purse,coin:collected?.gold||0,offered,
        overflow:collected?.items.filter(item=>item.sold).map(({id,sold})=>({id,sold}))||[],
        kept:offered.filter(it=>B.S.inv.some(item=>item.id===it.id))});
    }else act('fdone');
    dismiss();
    if(dead) {
      if(keepGear&&B.S.remains&&!Scene.find(e=>e.mine)){
        const {x,y}=B.S.remains;
        Scene.hop(x,y);
      }
      const remains=Scene.find(e=>e.mine);
      if(remains){
        const before=snapshot();
        B.setCE(remains);B.SH.corpse(remains);act('lootall');dismiss();
        record('recovered-death-gold',before);
        counters.bodyRecoveryShortcuts=(counters.bodyRecoveryShortcuts||0)+1;
      }
    }
    if(!keepGear)equip();
    Scene.pause();
  }
  // Campaign travel/approach is compressed; recovery and enemy attacks use real
  // active-world time. Never advance clocks or refill resources from this helper.
  function clearApproach(e){
    const {map}=Scene.debug();
    return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
      .filter(([x,y])=>x>0&&y>0&&x<map.w&&y<map.h&&!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&map.t[y*map.w+x]!==4)
      .sort(([ax,ay],[bx,by])=>Math.hypot(ax-e.fx,ay-e.fy)-Math.hypot(bx-e.fx,by-e.fy))[0];
  }
  function approach(e){
    if(Scene.combatFacts(e)?.melee)return;
    const at=clearApproach(e);
    if(!at)throw Error('No clear campaign approach to '+e.name);
    Scene.hop(...at);
    counters.encounterApproachShortcuts=(counters.encounterApproachShortcuts||0)+1;
  }
  async function fight(e,{boss=false,utilitySample=false,active=false,accelerated=false,restBelow=1,keepGear=false}={}) {
    if(!e)throw Error('Missing campaign combat target');
    if(!active&&!B.Combat.active())rest(restBelow);
    const start=snapshot(),events=log.length,priorExaminerWins=B.S.examinerWins?.[e.r]||0;
    B.setCE(e);
    if(active)boss=B.F?.kind==='boss'||e.kind==='boss';
    else {
      // Keep the existing encounter-approach shortcut, now checked against real
      // range/LOS. It grants no skill, gear, knowledge or combat resources.
      approach(e);
      if(!B.Combat.active())B.Combat.setSupply(B.S.tonics>0?'draught':'bandage');
      seeded(()=>boss?B.START.boss():B.START.monster(e));
    }
    settleStory();
    dismiss();Scene.resume();let n=0;
    while(B.S.hp>0&&!e.dead&&!B.F?.over&&n<60) {
      if(B.F?.live&&B.F.st==='after')B.Combat.cancel();
      if(B.F?.st==='prompt') {
        if(!B.F.live)throw Error('Unexpected non-live campaign fight');
        answer(B.F.actionId==='backstab'?'backstab':'attack');n++;continue;
      }
      const deadline=performance.now()+15000;
      if(accelerated&&!B.Combat.snapshot().recovery.ready) {
        const enemy=e.combat;
        if(enemy?.phase==='chase'){
          enemy.round++;
          if(Scene.combatFacts(e)?.distance<=enemy.profile.range)seeded(()=>B.Combat.hit(e,enemy));
        }
        B.Combat.tick(10,false);
      }
      while(!B.Combat.snapshot().recovery.ready&&!B.F?.over&&B.S.hp>0) {
        if(performance.now()>deadline)throw Error('Live campaign recovery did not finish');
        if(B.Combat.snapshot().worldPaused){
          settleStory();
          act('coachok');
          const sheet=document.querySelector('#sheet');
          if(!sheet.hidden)act('closesheet');
        }
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      if(B.F?.over||B.S.hp<=0||e.dead)break;
      if(accelerated)approach(e);
      B.Combat.selectTarget(e);
      const view=B.Combat.snapshot(),slots=view.loadout.filter(a=>a?.ready),basic=view.actions.find(a=>a.id==='basic.'+({warrior:'swords',mage:'magery',thief:'fencing'}[path]));
      let choice=null;
      if(B.S.hp<Progression.maxHp(B.S)*.55)choice=slots.find(a=>a.effect==='heal')||view.actions.find(a=>a.id==='supply'&&a.ready);
      if(!choice&&(!basic?.ready&&/mana|stamina/i.test(basic?.reason||'')||utilitySample&&n===0))
        choice=view.actions.find(a=>a.id==='recover'&&a.ready);
      if(!choice&&utilitySample&&n===0)choice=slots.find(a=>a.target==='self');
      if(!choice)choice=slots.find(a=>a.target==='enemy')||(basic?.ready?basic:null);
      if(!choice?.ready){
        const panels=['fight','say','sheet','coach','enc','title'].filter(id=>!document.getElementById(id).hidden);
        throw Error('No ready campaign action against '+e.name+': '+(basic?.reason||'target/loadout unavailable')+' · open panels '+panels.join(', '));
      }
      const healing=['bandage','draught','heal'].includes(choice.effect);
      const beforeHeal=healing?snapshot():null;
      if(!seeded(()=>B.Combat.begin(choice.id)))throw Error('Campaign action rejected: '+choice.id);
      if(healing){
        if(B.F?.st!=='after'||B.S.hp<=beforeHeal.hp)throw Error('Campaign base healing did not resolve');
        record('combat-'+choice.effect,beforeHeal);
        if(B.F.boost){act('boostheal');answer('combat-heal-boost');}
      }else answer(choice.target==='enemy'?'attack':'combat-'+choice.effect);
      n++;
    }
    if(!B.F?.over&&!e.dead&&B.S.hp>0){warnings.push('Combat stalled after 60 actions: '+e.name);throw Error(warnings.at(-1));}
    const won=boss?(B.S.examinerWins?.[e.r]||0)>priorExaminerWins:e.dead||B.F?.foe?.hp<=0;
    const finish=record(boss?'examiner':'encounter',start,{summary:true,won,actions:n,title:e.name});
    const alreadyRecorded=log.slice(events).filter(tx=>!tx.summary).reduce((gold,tx)=>gold+tx.deltaGold,0);
    const settlement=finish.gold-start.gold-alreadyRecorded;
    if(settlement&&finish.stats.falls>start.stats.falls)record('combat-death-settlement',start,{deltaGold:settlement});
    closeFight(keepGear);return won;
  }
  function locks(r) {
    for(const e of Scene.ents().filter(e=>e.kind==='cache'&&e.r===r&&!B.S.cache[e.cid]).slice(0,2)) {
      B.setCE(e);B.SH.cache(e);if(!document.querySelector('[data-a=lockwork]')){dismiss();continue;}
      for(let n=0;n<12 && !B.S.openLocks?.['surface:'+e.cid];n++) {
        act('lockwork',{kind:'lock'});answer('lockpick');
        if(!B.S.cache[e.cid]){B.setCE(e);B.SH.cache(e);}
      }dismiss();
    }
  }
  const theftTargets=new Set();let theftPending=null,strikePending=null;
  function clearCell(map,x,y,r) {const i=y*map.w+x;return x>0&&y>0&&x<map.w&&y<map.h&&map.reg[i]===r&&!map.solid[i]&&!map.occ.has(i)&&map.t[i]!==4;}
  function facing(e) {return e.npcLook?Scene.debug().npcPose(e).direction:({f:0,l:2,b:4,s:6}[e.dir]||0);}
  function prepareStrike(r,index=0,boss=false) {
    rest();dismiss();Scene.pause();const {map}=Scene.debug(),enemies=Scene.ents().filter(e=>e.kind==='mon'&&e.r===r&&!e.dead&&!e.dying&&e.inst?.tpl?.startsWith('b'));
    const e=boss?Scene.find(e=>e.kind==='boss'&&e.r===r):enemies[index%enemies.length];if(!e)return null;
    strikePending=e;
    if((B.S.sk.stealth||0)<10)return {fallback:true};
    for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]) {
      if(!Backstab.rear(-dx,-dy,facing(e)))continue;
      const cells=[3,2,1].map(n=>[e.x-n*dx,e.y-n*dy]);if(!cells.every(([x,y])=>clearCell(map,x,y,r)))continue;
      Scene.hop(...cells[0]);B.setCE(null);
      for(let n=0;n<3&&!B.CONCEAL.hidden;n++){seeded(()=>B.beginSkillWork('hide'));if(!B.Q)return {fallback:true};answer('hide-for-backstab');}
      if(!B.CONCEAL.hidden)return {fallback:true};Scene.resume();return {path:cells.slice(1)};
    }return {fallback:true};
  }
  async function strikePendingTarget(boss=false) {
    const e=strikePending;if(!e)return {done:true};
    if(B.F){await resolveIntercept();if(e.dead||boss&&B.S.boss[e.r])return {done:true,won:true};return {fallback:true};}
    const before=snapshot();B.setCE(e);seeded(()=>boss?B.START.boss():B.START.monster(e));
    if(!B.F?.ambush){const reason=document.querySelector('.backstab-choice .cap2')?.textContent;record('backstab-unavailable',before,{reason});act('flee');counters.backstabFallbacks=(counters.backstabFallbacks||0)+1;return {fallback:true};}
    act('fbackstab');if(!B.F?.backstab){act('flee');return {fallback:true};}
    answer('backstab');const won=e.dead||B.F?.foe.hp<=0;
    record(boss?'backstab-examiner':'backstab-encounter',before,{won,title:e.name});
    if(won||B.S.hp<=0){closeFight();return {done:true,won};}
    act('flee');Scene.resume();return {done:false};
  }
  function line(map,ax,ay,bx,by){const n=Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay))*2);for(let k=1;k<n;k++){const x=Math.floor(ax+(bx-ax)*k/n+.5),y=Math.floor(ay+(by-ay)*k/n+.5);if(map.solid[y*map.w+x])return false;}return true;}
  function route(goal,maxSteps) {
    const {map}=Scene.debug(),start=Scene.pos(),queue=[[...start,[]]],seen=new Set([start.join(',')]);
    for(let n=0;n<queue.length&&n<2200;n++){const [x,y,path]=queue[n];if(path.length&&goal(x,y,map))return path;if(path.length>=maxSteps)continue;
      for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(!seen.has(k)&&clearCell(map,nx,ny,B.S.region)){seen.add(k);queue.push([nx,ny,path.concat([[nx,ny]])]);}}}return null;
  }
  function escapeRoute() {
    if(B.F)return null;const e=strikePending;if(!e)return null;
    const path=route((x,y,map)=>Math.hypot(e.fx-x,e.fy-y)>=8||Math.hypot(e.fx-x,e.fy-y)>2&&!line(map,e.fx,e.fy,x,y),14);
    dismiss();Scene.resume();return path;
  }
  function returnRoute() {
    if(B.F)return null;seeded(()=>B.beginSkillWork('hide'));if(!B.Q)return null;answer('reconceal');if(!B.CONCEAL.hidden)return null;
    const e=strikePending,path=route((x,y,map)=>Math.abs(e.x-x)+Math.abs(e.y-y)===1&&Backstab.rear(x-e.fx,y-e.fy,facing(e))&&line(map,e.fx,e.fy,x,y),B.CONCEAL.steps);
    if(!path){warnings.push('No concealed return route within current Stealth budget');act('conceal');return null;}dismiss();Scene.resume();return path;
  }
  function resolveIntercept(){if(!B.F)return;warnings.push('A patrol intercepted the approach');return fight(B.F.ent,{active:true});}
  async function fallbackStrike(boss=false) {const e=strikePending;if(B.F)await resolveIntercept();if(e?.dead||boss&&e&&B.S.boss[e.r])return true;return e?fight(e,{boss}):false;}
  function continueApproach() {const e=strikePending;if(!e||B.F||!B.CONCEAL.hidden)return null;const [x,y]=Scene.pos();if(Math.abs(e.x-x)+Math.abs(e.y-y)===1&&Scene.behind(e)&&Scene.sight(e))return [];return route((x,y,map)=>Math.abs(e.x-x)+Math.abs(e.y-y)===1&&Backstab.rear(x-e.fx,y-e.fy,facing(e))&&line(map,e.fx,e.fy,x,y),B.CONCEAL.steps);}
  function prepareTheft(r) {
    dismiss();Scene.pause();const {map}=Scene.debug();
    for(const e of Scene.ents()) {
      if(e.kind!=='mon'||e.r!==r||e.dead||e.dying||!e.inst?.tpl?.startsWith('b')||theftTargets.has(e)||!CreatureLoot.carries(e))continue;
      for(const [dx,dy,key] of [[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']]) {
        if(!Backstab.rear(-dx,-dy,facing(e)))continue;
        const cells=[3,2,1].map(n=>[e.x-n*dx,e.y-n*dy]);
        if(!cells.every(([x,y])=>{const i=y*map.w+x;return map.reg[i]===r&&!map.solid[i]&&!map.occ.has(i)&&map.t[i]!==4;}))continue;
        Scene.hop(...cells[0]);B.setCE(null);seeded(()=>B.beginSkillWork('hide'));if(!B.Q)continue;answer('hide');
        if(!B.CONCEAL.hidden){Scene.pause();return {retry:true};}
        // A real arrow-key step below exercises movement, detection and Stealth gain.
        theftPending=e;Scene.resume();return {key,at:cells[0],to:cells[2],path:cells.slice(1)};
      }
    }return null;
  }
  async function steal(id,prize=false) {
    const e=theftPending;if(!e||!Scene.ents().includes(e))throw Error('Theft target disappeared');
    if(B.F){await resolveIntercept();return;}if(e.dead||!B.CONCEAL.hidden){warnings.push('Concealment lost before theft in Circle '+e.r);return;}
    theftTargets.add(e);const before=snapshot();seeded(()=>B.START.monster(e));act('combatbegin',{id:'steal'});
    if(B.F?.act!=='steal'){act('flee');warnings.push('Concealment lost before theft in Circle '+e.r);return;}
    if(prize)act('fprize',{id:'prize'});answer(prize?'steal-prize':'steal-purse');
    record('theft-attempt',before,{prize,success:/Clean lift/.test(B.F?.after||'')});closeFight();
  }
  function skillControls(id,stat=false) {
    const value=stat?B.S.attr[id]:B.S.sk[id]||0,before=snapshot();
    act('progressmode',{id,stat:stat?'1':'0'});act('progressmode',{id,stat:stat?'1':'0'});
    if(Progression.mode(B.S,id,stat)!=='lock')throw Error('Lock control failed '+id);
    return {id,stat,value,before};
  }
  function controlMode(id,next,stat=false) {
    act('tab',{t:'hero'});act('progressdetail',{id,stat:stat?'1':'0'});for(let n=0;n<3&&Progression.mode(B.S,id,stat)!==next;n++)act('progressmode',{id,stat:stat?'1':'0'});
    act('closesheet');
    if(Progression.mode(B.S,id,stat)!==next)throw Error('Mode control failed '+id);
    counters['control-'+next]=(counters['control-'+next]||0)+1;
    act('tab',{t:'world'});dismiss();Scene.pause();
  }
  function controlTarget(id,n,stat=false) {
    act('tab',{t:'hero'});act('progressdetail',{id,stat:stat?'1':'0'});const box=document.querySelector(`input[data-target="${id}"][data-stat="${stat?'1':'0'}"]`);
    if(!box)throw Error('Target control missing '+id);box.value=n==null?'':String(n);act('progresstarget',{id,stat:stat?'1':'0'});
    act('closesheet');act('tab',{t:'world'});dismiss();Scene.pause();
  }
  function learnBackstab() {
    if(path!=='thief'||(B.S.sk.stealth||0)>=10)return;
    controlTarget('stealth',10);act('djtrain');
    for(let n=0;n<10&&(B.S.sk.stealth||0)<10;n++) {
      let quote=B.trainCost('stealth',5),points=5;if(B.S.gold<quote.c){quote=B.trainCost('stealth',1);points=1;}
      if(!quote.add||B.S.gold<quote.c)break;const before=snapshot();act('train',{id:'stealth',n:String(points)});record('paid-stealth-lesson',before,{cost:quote.c});
      if(JSON.stringify(before.attr)!==JSON.stringify(B.S.attr))throw Error('Dojo granted free attribute gains');
    }
    if((B.S.sk.stealth||0)>=10&&Progression.mode(B.S,'stealth')!=='lock')throw Error('Paid training ignored stop target');
    controlTarget('stealth',null);controlMode('stealth','up');dismiss();Scene.pause();
  }
  function vendor(r,kind) {
    const entity=Scene.find(e=>e.kind===kind&&e.r===r);
    if(!entity)throw Error('No '+kind+' in region '+r);
    const m=Scene.debug().map;
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>[entity.x+x,entity.y+y])
      .find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
    if(!at)throw Error('No approach to '+entity.name);
    Scene.hop(...at);B.setCE(entity);
    return entity;
  }
  function liquidate(r, fraction, offered) {
    vendor(r,'stallkeep');
    const items=B.S.inv.filter(it=>!it.unique&&!Object.values(B.S.eq).includes(it.id)&&!offered.has(it.id));
    for(const it of items)offered.add(it.id);
    for(const it of items.slice(0,Math.round(fraction*items.length))){
      const before=snapshot();
      act('sellpick',{id:it.id});
      const button=document.querySelector('[data-a=sellconfirm]');
      const quote=Number(button?.textContent.match(/\d+/)?.[0]);
      if(!quote)throw Error('No sale quote for '+it.id);
      act('sellconfirm');
      if(B.S.gold-before.gold!==quote||B.S.inv.some(x=>x.id===it.id))throw Error('Sale receipt mismatched '+it.id);
      record('campaign-sale',before,{id:it.id,quote,rarity:it.rarity});
    }
    dismiss();
  }
  function buyCottage(r){
    const architect=vendor(r,'architect'), before=snapshot(), deeds=B.S.deeds?.length||0;
    B.SH.architect(architect);
    const quote=document.querySelector(`[data-a=quoteestate][data-id="${r}-cottage"]`);
    if(!quote||quote.disabled)throw Error('Cottage quote unavailable with earned funds');
    act('quoteestate',quote.dataset);
    const confirm=document.querySelector('[data-a=confirmestate]');
    if(!confirm)throw Error('Missing cottage confirmation');
    act('confirmestate',confirm.dataset);
    if(B.S.deeds.length!==deeds+1||B.S.gold+B.S.bank.gold!==before.gold+before.bank-4000)
      throw Error('Cottage payment did not reconcile');
    record('campaign-cottage',before,{price:4000});
    dismiss();
    const [cx,cy]=Scene.towns()[r],blueprint=Estates.plan(r+'-cottage');
    let plot;
    for(let radius=24;!plot&&radius<70;radius++)for(let dy=-radius;!plot&&dy<=radius;dy+=3)for(const dx of [-radius,radius]){
      const x=cx+dx,y=cy+dy,q=Scene.estateFits({kind:'house',blueprint,x,y});
      if(!q.why&&!q.price){plot={x,y,at:Estates.xy(q.entrance)};break;}
    }
    if(!plot)throw Error('No cottage site near the campaign banker');
    Scene.warp(...plot.at);
    act('tab',{t:'bag'});act('coachok');
    const deed=document.querySelector(`[data-a=bagdeed][data-k="${deeds}"]`);
    if(!deed)throw Error('Purchased cottage missing from bag');
    act('bagdeed',deed.dataset);
    act('placedeed',document.querySelector('[data-a=placedeed]').dataset);
    Scene.ghost({...Scene.ghostNow(),x:plot.x,y:plot.y});B.HOST.ghostMoved();
    const homeCount=B.S.homes.length;
    act('placego');
    const home=B.S.homes.at(-1);
    if(B.S.homes.length!==homeCount+1||B.S.deeds.length!==deeds||home.x!==plot.x||home.y!==plot.y)
      throw Error('Purchased cottage failed to place');
    dismiss();
    return {r,home,before,after:snapshot()};
  }
  function spendCampaignGold(r, purchased){
    if(r===1&&!purchased.horse&&B.S.gold>=650){
      const stable=vendor(r,'stablekeep'), before=snapshot();
      B.SH.stablekeep(stable);act('buyhorse');
      if(!B.S.horse.owned||before.gold-B.S.gold!==650)throw Error('Horse receipt did not reconcile');
      purchased.horse=true;
      record('campaign-horse',before,{price:650});
      dismiss();
    }
    if(r>2||purchased['gear'+r])return;
    const expected=r===1?192:224;
    if(B.S.gold<expected)return;
    const shop=vendor(r,'stallkeep');
    seeded(()=>B.SH.stallkeep(shop));
    const buttons=[...document.querySelectorAll('#sheet [data-a=buy]')];
    const quote=buttons.find(button=>!button.disabled&&button.textContent.trim()===expected+' gold');
    if(!quote){dismiss();return;}
    const item=B.S.stall.stock[Number(quote.dataset.i)], before=snapshot();
    act('buy',quote.dataset);
    if(before.gold-B.S.gold!==expected||!B.S.inv.some(it=>it.id===item.id))throw Error('Upgrade receipt did not reconcile');
    purchased['gear'+r]=item.id;
    equip();
    record('campaign-upgrade',before,{id:item.id,price:expected,equipped:Object.values(B.S.eq).includes(item.id)});
    dismiss();
  }
  async function economyJourney({route,until,placeCottage=false,recovery='every-fight',spender=false,mastery=false,veteran=false}) {
    const discipline={warrior:'swords',mage:'magery',thief:'fencing'}[path];
    const liquidation={lean:.25,ordinary:.5,exhaustive:.75}[route];
    if(!liquidation)throw Error('Unknown economy route '+route);
    const restBelow=recovery==='as-needed'?.55:1;
    const rows=economyRows, quoted=new Set(), start=snapshot(), purchases={};
    const balance=()=>B.S.gold+B.S.bank.gold;
    const ledger=()=>({balance:balance(),gold:B.S.gold,bank:B.S.bank.gold,kills:B.S.stats.kills,falls:B.S.stats.falls,
      bandages:B.S.bandages,tonics:B.S.tonics,queries:B.S.stats.q,skill:B.S.sk[discipline]||0});
    const time=Date.now, epoch=time();
    let elapsed=0, cottage=null, firstAffordable=null;
    Date.now=()=>Math.max(epoch,time())+elapsed;
    async function hunt(foe, phase){
      const before=ledger(), opponent=Dungeons.combatProfile(foe), at=log.length;
      const replay=phase!=='veteran-comparison';
      const ok=await fight(foe,{boss:foe.kind==='boss',accelerated:replay,keepGear:!replay,restBelow});
      const after=ledger(), transactions=log.slice(at);
      return {phase,ok,opponent:opponent.id||foe.name,circle:opponent.circle,special:opponent.special,before,after,
        expenses:transactions.filter(x=>x.kind==='paid-rest').reduce((n,x)=>n-x.deltaGold,0)};
    }
    async function masteryJourney(){
      if((B.S.sk[discipline]||0)!==100)throw Error('Mastery replay requires an earned skill of 100');
      const milestones=[];
      for(const [cap,source,huntingRegion] of [[105,5,1],[110,7,3],[115,8,5],[120,8,8]]){
        await window.auditCheckpoint?.({attemptingCap:cap});
        const scrollIndex=()=>B.S.pscr?.findIndex(s=>s.cap===cap&&s.id===discipline)??-1;
        travel(source);
        let examinerAttempts=0;
        while(scrollIndex()<0&&examinerAttempts<240){
          await supplies(source,4);
          const examiner=Scene.find(e=>e.kind==='boss'&&e.r===source);
          if(!examiner)throw Error('Missing Examiner for mastery cap '+cap);
          await hunt(examiner,'earned-scroll');
          examinerAttempts++;
        }
        const scroll=scrollIndex();
        if(scroll<0)throw Error('Missing earned '+cap+' scroll after '+examinerAttempts+' battles');
        const before=snapshot();
        act('readp',{i:String(scroll)});
        if(Progression.skillCap(B.S,discipline)!==cap)throw Error('Earned mastery scroll failed to apply');
        record('mastery-scroll-used',before,{discipline,cap,source,examinerAttempts});
        travel(huntingRegion);
        const opening=ledger(), hunts=[];
        B.DP.enter(huntingRegion);
        for(let visit=0;visit<110&&(B.S.sk[discipline]||0)<cap;visit++){
          elapsed+=DungeonProgress.IMPORTANT_RESPAWN;
          if(!B.DG){await supplies(huntingRegion,4);B.DP.enter(huntingRegion);}
          B.DP.floor(3);
          for(const foe of Scene.ents().filter(e=>['mon','keeper'].includes(e.kind)&&!e.dead&&Dungeons.combatProfile(e).ceiling===cap)){
            if(!B.DG||(B.S.sk[discipline]||0)>=cap)break;
            hunts.push(await hunt(foe,'mastery'));
          }
        }
        if(B.DG)B.DP.exit();
        const close=ledger();
        if(close.skill!==cap)throw Error('Mastery hunt fell short at '+close.skill+' of '+cap);
        milestones.push({cap,source,huntingRegion,examinerAttempts,opening,close,hunts});
        await window.auditCheckpoint?.({earnedCap:cap,excursions:examinerAttempts,hunts:hunts.length,queries:close.queries-opening.queries});
      }
      return milestones;
    }
    async function veteranCircuit(){
      if((B.S.sk[discipline]||0)<100)throw Error('Veteran comparisons require an earned skill of 100');
      const rounds=[];
      const existingGear=new Set(B.S.inv.map(i=>i.id));
      const equipment=copy(B.S.eq);
      for(let r=1;r<=8;r++){
        travel(r);
        for(let visit=0;visit<3;visit++){
          const clock=performance.now(), opening=ledger(), from=log.length;
          await supplies(r,3);
          rest();
          elapsed+=DungeonProgress.IMPORTANT_RESPAWN;
          B.DP.enter(r);B.DP.floor(3);
          const types=new Set(), hunts=[];
          while(types.size<3){
            const target=Scene.ents().find(e=>e.kind==='mon'&&!e.dead&&!e.lieutenant&&!types.has(e.species)&&Dungeons.combatProfile(e).circle===8);
            if(!target)break;
            types.add(target.species);
            hunts.push(await hunt(target,'veteran-comparison'));
            if(Object.entries(equipment).some(([slot,id])=>B.S.eq[slot]!==id))
              throw Error('Veteran comparison did not restore the same worn items after a fall in Circle '+r);
            if(!B.DG&&types.size<3){B.DP.enter(r);B.DP.floor(3);}
          }
          if(B.DG)B.DP.exit();
          liquidate(r,1,existingGear);
          const close=ledger(), elapsedMs=performance.now()-clock, transactions=log.slice(from);
          rounds.push({r,visit,opening,close,elapsedMs,netGoldPerMinute:(close.balance-opening.balance)*60000/elapsedMs,
            hunts,transactions});
        }
        await window.auditCheckpoint?.({veteranRegion:r});
      }
      return rounds;
    }
    try {
      for(let r=1;r<=until;r++){
        travel(r);
        const opening=ledger(), journal=log.length, hunts=[], dungeon=Dungeons.get(r), ceiling=Progression.combatCeilings[r];
        const score=e=>{
          const profile=Dungeons.combatProfile(e);
          return profile.hostile?Progression.practiceMatch(B.S.sk[discipline]||0,profile.trainingDifficulty).weight:0;
        };
        const matching=list=>list.toSorted((a,b)=>score(b)-score(a));
        const budget=route==='exhaustive'?Infinity:Math.ceil(Content.CONTRACTS.filter(c=>c.r===r).length*.75);
        for(const c of Content.CONTRACTS.filter(c=>c.r===r).slice(0,budget))if(!B.S.done[c.id])contract(c.id);
        const rumor=Content.RUMORS.find(item=>item.r===r);
        if(route!=='lean'&&rumor){seeded(()=>B.START.rumor({id:rumor.id}));if(B.Q)answer('campaign-rumor');}
        await supplies(r,3);
        const nearby=Scene.ents().filter(e=>e.kind==='mon'&&e.r===r&&!e.dead&&!e.inst.elite&&Dungeons.combatProfile(e).circle===r&&clearApproach(e));
        for(const e of matching(nearby).slice(0,4))
          hunts.push(await hunt(e,'surface'));
        liquidate(r,liquidation,quoted);
        B.DP.enter(r);
        if(r===1){
          const guardian=Scene.find(e=>['mon','guard'].includes(e.kind)&&e.tutorial&&!e.dead);
          if(guardian)hunts.push(await hunt(guardian,'starter'));
          const chest=Scene.find(e=>e.kind==='chest'&&e.tutorial);
          if(chest){
            const before=snapshot();
            seeded(()=>B.DP.reward(chest));
            if(!B.DP.current().claimed.tutorial)throw Error('Missing earned starter chest');
            record('campaign-starter',before,{id:chest.id});
            dismiss();
          }
        }
        for(let f=0;f<=dungeon.storyFloor;f++){
          if(f)B.DP.travel(Scene.find(e=>e.kind==='dtravel'&&e.to===f).id);
          const ordinary=Scene.ents().filter(e=>e.kind==='mon'&&!e.lieutenant&&Dungeons.combatProfile(e).circle===r);
          const quota=f===dungeon.storyFloor?(r<5?22:30):route==='exhaustive'?6:0;
          for(const target of matching(ordinary).slice(0,quota)){
            hunts.push(await hunt(target,'story'));
            if(!B.DG)break;
          }
          if(!B.DG)break;
          const keeper=Scene.find(e=>e.storyKeeper&&!e.dead);
          if(keeper){
            hunts.push(await hunt(keeper,'keeper'));
            const table=Scene.find(e=>e.kind==='ltable');
            if(B.DG&&table){
              const before=snapshot();
              B.DP.table(table);
              for(let i=0;i<12;i++){
                const button=document.querySelector('dialog[data-story-scene][open] button[data-a=sbeat]');
                if(!button)break;
                seeded(()=>button.click());
              }
              record('campaign-story-table',before,{id:table.id});
              dismiss();
            }
          }
          const cache=Scene.find(e=>e.kind==='dcache');
          if(cache&&(route==='exhaustive'||route==='ordinary'&&f===dungeon.storyFloor)){
            const before=snapshot(), from=log.length;
            B.DP.reward(cache);
            for(let i=0;i<12&&document.querySelector('[data-a=lockwork]');i++){
              act('lockwork',{kind:'force'});answer('campaign-cache-attempt');
              if(!B.DP.current().claimed[cache.id])B.DP.reward(cache);
            }
            const nested=log.slice(from).reduce((gold,tx)=>gold+tx.deltaGold,0);
            record('campaign-cache',before,{id:cache.id,deltaGold:B.S.gold-before.gold-nested});
            dismiss();
          }
        }
        if(B.DG)B.DP.exit();
        const examiner=Scene.find(e=>e.kind==='boss'&&e.r===r);
        if(examiner&&r===8&&Object.keys(B.S.boss).length<7)warnings.push('The Council still requires the earlier marks.');
        else if(examiner)hunts.push(await hunt(examiner,'examiner'));
        liquidate(r,liquidation,quoted);
        if(spender)spendCampaignGold(r,purchases);
        const firstClear=ledger();
        if(route!=='lean'){
          B.DP.enter(r,false,dungeon.storyFloor);
          for(let attempts=0;attempts<12&&(B.S.sk[discipline]||0)<ceiling;attempts++){
            elapsed+=DungeonProgress.IMPORTANT_RESPAWN;
            if(!B.DG)B.DP.enter(r,false,dungeon.storyFloor);
            B.DP.floor(dungeon.storyFloor);
            const eligible=Scene.ents().filter(e=>['mon','keeper'].includes(e.kind)&&!e.dead&&Dungeons.combatProfile(e).circle===r);
            const choices=matching(eligible).slice(0,10);
            for(const e of choices){
              if((B.S.sk[discipline]||0)>=ceiling||!B.DG)break;
              hunts.push(await hunt(e,'repeat'));
            }
          }
          if(B.DG)B.DP.exit();
          liquidate(r,liquidation,quoted);
          if(spender)spendCampaignGold(r,purchases);
        }
        const close=ledger(), transactions=log.slice(journal), paid=transactions.filter(tx=>!tx.summary);
        let running=opening.balance;
        for(const transaction of paid){
          running+=transaction.deltaGold+transaction.deltaBank;
          if(!firstAffordable&&running>=4000)firstAffordable={r,balance:running,transaction};
        }
        const reconciled=running-opening.balance;
        rows.push({r,opening,firstClear,close,hunts,transactions,reconciled,
          unexplained:close.balance-opening.balance-reconciled});
        await window.auditCheckpoint?.({region:r,balance:close.balance,skill:close.skill});
        if(placeCottage&&close.balance>=4000){
          cottage=window.auditHousing?await window.auditHousing(r):buyCottage(r);
          break;
        }
      }
      const ladder=mastery?await masteryJourney():null;
      const veteranRounds=veteran?await veteranCircuit():null;
      return {mode:'compressed economy journey',path,seed,route,recovery,start,rows,final:snapshot(),warnings,
        firstAffordable,cottage,purchases,ladder,veteranRounds};
    } finally {Date.now=time;}
  }
  window.PathAudit={act,answer,equip,rest,travel,contract,shopping,supplies,fight,locks,prepareTheft,steal,prepareStrike,strikePendingTarget,escapeRoute,returnRoute,fallbackStrike,continueApproach,resolveIntercept,snapshot,log,warnings,counters,check,skillControls,controlMode,controlTarget,learnBackstab,
    movement:(before,purpose)=>record(purpose,before,{position:Scene.pos(),concealed:B.CONCEAL.hidden,steps:B.CONCEAL.steps}),
    report:()=>({path,seed,mistakeEvery,final:snapshot(),counters,warnings,log,rows:economyRows}),
    economyJourney,
    enemies:r=>Scene.ents().filter(e=>e.kind==='mon'&&e.r===r&&!e.dead&&!e.dying&&e.inst?.tpl?.startsWith('b')),
    checkpoint:label=>({label,...snapshot()}),
    start(){window.__bwFast=true;Sound.setMu(false);Sound.setFx(false);dismiss();Scene.pause();check();return snapshot();}
  };
};
