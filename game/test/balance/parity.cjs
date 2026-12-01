'use strict';

// Build the same revision first. By default this check starts a disposable Dev server.
// An existing localhost URL may be passed instead. No player storage is used.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {spawn} = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const {entity} = require('./catalog.cjs');
const {runBattle, makeCharacter} = require('./engine.cjs');

async function main() {
  let server, origin = process.argv[2];
  if (!origin) {
    server=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,BW_TEST_PORT:'0'},stdio:['ignore','pipe','inherit']});
    origin=await new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.once('exit',code=>reject(Error('Dev server exited with '+code)));
      server.stdout.once('data',data=>resolve(String(data).trim().split(' ').at(-1)));
    });
  }
  const url = new URL('/__dev/game?visual_test=1', origin);
  assert.equal(url.hostname,'localhost','Dev parity requires the localhost-only game adapter');
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({viewport:{width:1000,height:760}});
    page.on('pageerror',error=>console.error('Browser error',error.message));
    await page.goto(url.href, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.Dev && window.__bw, null, {timeout:60000});
    const cases = [];
    for (const fixture of ['wrong-spark', 'bandage']) {
      const character = makeCharacter({discipline:'magery', skill:40, kit:'leather'});
      if (fixture === 'bandage') character.hp = 20;
      const config = {entity:entity('b401'), character, start:'contact', tactics:'stand', wrongRate:1,
        trace:true, seed:42, querySeconds:20, heal:fixture === 'bandage' ? 'bandage' : 'none',
        remainingSeconds:fixture === 'bandage' ? .01 : 20.01};
      const model = runBattle(config);
      const event = model.events[0];
      assert.ok(event && (event.type === 'action' || event.type === 'heal'));
      const live = await page.evaluate(async ({fixture, character}) => {
        await Dev.reset(42);
        const bw=window.__bw; bw.ACT.closesheet();document.querySelector('#coach [data-a=coachok]')?.click();
        // Preserve the Dev account and tutorial/UI fields; import the exact equipment and skills used by Node.
        for (const key of ['path','sk','attr','eq','inv','techniques','pcap','bandages','tonics','hp','mana','stamina']) {
          bw.S[key]=character[key];
        }
        const [id]=Dev.spawn({monster:'b401'});
        const e=Scene.find(e=>e.id===id), m=Scene.debug().map;
        const at=[[0,1],[0,-1],[1,0],[-1,0]].map(([x,y])=>[e.x+x,e.y+y])
          .find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
        if(!at)throw Error('No clear adjacent cell');
        Scene.hop(...at);bw.Combat.selectTarget(e);
        const startHp=bw.Combat.enemy(e).hp;bw.ACT.closesheet();document.querySelector('#coach [data-a=coachok]')?.click();
        let quality;
        if (fixture==='bandage') {
          if(!bw.Combat.begin('supply'))throw Error('Bandage unavailable '+JSON.stringify(bw.Combat.descriptor('supply')));
        } else {
          if(!bw.Combat.begin('basic.magery'))throw Error('Spark unavailable');
          document.querySelector('#fight #sql').value='SELECT -987654321 AS unrelated_result';
          bw.runLiveSQL();document.querySelector('#coach [data-a=coachok]')?.click();
          quality=bw.F.res.quality;
        }
        return {startHp,hp:bw.S.hp,foeHp:e.combat.hp,stamina:bw.S.stamina,mana:bw.S.mana,
          bandages:bw.S.bandages, quality, instant:!!bw.F.instant};
      }, {fixture,character});
      assert.equal(live.startHp,model.startingEnemyHp);
      for(const key of ['hp','foeHp','stamina','mana','bandages']) {
        assert.equal(live[key],event[key],fixture+' '+key);
      }
      if(fixture==='bandage'){
        assert.equal(live.instant,true);assert.equal(model.heals,1);assert.equal(model.queries,0);
        assert.equal(live.hp-character.hp,model.hpRestored);
      }else{
        assert.equal(live.quality,0);assert.equal(model.queries,1);assert.equal(event.grade,'wrong');
      }
      cases.push({fixture, result:live, modelEvent:event.type});
    }
    const character = makeCharacter({discipline:'magery',skill:40,kit:'leather'});
    for (const signedTiles of [-4,4,-4.5,4.5]) {
      const offset = Math.abs(signedTiles);
      console.log('Checking signed opening',signedTiles);
      const start = await page.evaluate(async ({signedTiles,character}) => {
        await Dev.reset(17);
        __bw.ACT.closesheet();document.querySelector('#coach [data-a=coachok]')?.click();
        const m=Scene.debug().map;
        const clear=(x,y)=>m.reg[y*m.w+x]===1 && m.seen[y*m.w+x] && !m.solid[y*m.w+x] &&
          !m.occ.has(y*m.w+x) && m.t[y*m.w+x]!==4 && !Geography.inTown(x,y,7);
        let lane;
        for(let y=3;y<m.h-3&&!lane;y++)for(let x=8;x<m.w-9&&!lane;x++){
          if(Array.from({length:13},(_,i)=>x+i-6).every(cx=>[-1,0,1].every(dy=>clear(cx,y+dy))))lane={x,y};
        }
        if(!lane)throw Error('No open Road Bandit lane');
        Dev.teleport({region:1,...lane});
        for (const key of ['path','sk','attr','eq','inv','techniques','pcap','bandages','tonics','hp','mana','stamina']) {
          __bw.S[key]=character[key];
        }
        for(const other of Scene.ents())if(other.kind==='mon')other.agg=0;
        const [id]=Dev.spawn({monster:'b401'}),e=Scene.find(e=>e.id===id);
        Scene.hallMove(e,lane.x,lane.y);
        Scene.hop(lane.x+Math.round(signedTiles),lane.y);
        const p=Scene.debug().P;
        p.fx=lane.x+signedTiles;
        e.home=[e.x,e.y];e.wander=0;e.agg=0;e.combat=undefined;
        const clock=__bw.HOST.combatTick, hit=__bw.HOST.combatHit;
        __bw.Combat.selectTarget(e);
        const facts=Scene.combatFacts(e);
        window.probe={seconds:0,releases:0,hits:0,queries:0,id};
        const wrongSpark=()=>{
          if(!__bw.Combat.descriptor('basic.magery').ready)return false;
          if(!__bw.Combat.begin('basic.magery'))throw Error('Ready Spark was rejected');
          document.querySelector('#fight #sql').value='SELECT -987654321 AS unrelated_result';
          __bw.runLiveSQL();
          if(__bw.F.res.quality!==0)throw Error('Unexpected SQL quality');
          document.querySelector('#coach [data-a=coachok]')?.click();
          window.probe.queries++;
          return true;
        };
        const start={distance:facts.distance,lineOfFire:facts.lineOfFire,hp:__bw.S.hp,mana:__bw.S.mana,
          foeHp:__bw.Combat.enemy(e).hp,eligible:__bw.Combat.descriptor('basic.magery').ready};
        if(!wrongSpark())throw Error('Opening Spark unavailable '+JSON.stringify(__bw.Combat.descriptor('basic.magery')));
        __bw.HOST.combatTick=(dt,moving)=>{
          if(window.probe.seconds<8)wrongSpark();
          clock(dt,moving);
          window.probe.seconds+=dt;
        };
        __bw.HOST.combatHit=(foe,state)=>{
          const hp=__bw.S.hp;
          const result=hit(foe,state);
          if(foe===e){window.probe.releases++;if(__bw.S.hp<hp)window.probe.hits++;}
          return result;
        };
        window.endProbe=()=>{__bw.HOST.combatTick=clock;__bw.HOST.combatHit=hit;};
        return start;
      },{signedTiles,character});
      assert.equal(start.distance,offset);assert.equal(start.lineOfFire,true);assert.ok(start.eligible);
      try { await page.waitForFunction(()=>window.probe.seconds>=8,null,{timeout:45000}); }
      catch(error){throw Error(error.message+' '+JSON.stringify(await page.evaluate(()=>({probe:window.probe, running:__bw.HOST.combatRunning(), f:__bw.F?.st, hp:__bw.S.hp, visible:['sheet','enc','coach','say','title'].filter(id=>!document.getElementById(id)?.hidden)}))));}
      const observed=await page.evaluate(()=>{
        window.endProbe();
        const e=Scene.find(e=>e.id===window.probe.id), facts=Scene.combatFacts(e);
        return {...window.probe,distance:facts.distance,hp:__bw.S.hp,mana:__bw.S.mana,foeHp:e.combat.hp,phase:e.combat.phase};
      });
      const model=runBattle({entity:entity('b401'),character,seed:42,start:'normal',startTiles:offset,
        startSide:signedTiles<0?'west':'east',wrongRate:1,querySeconds:0,
        heal:'none',tactics:'stand',remainingSeconds:8,trace:true});
      assert.equal(model.startingEnemyHp,start.foeHp);
      assert.equal(model.startingHp,start.hp);
      assert.equal(model.events[0].activeSeconds,0);
      assert.equal(model.events[0].distance,start.distance);
      const modeled={seconds:model.activeSeconds, queries:model.queries, releases:model.enemyAttacks,hits:model.hits,
        distance:model.finalDistance,hp:model.state.hp,mana:model.state.mana};
      if(offset===4)assert.ok(observed.releases>0&&modeled.releases>0,'A clear four-tile pursuit should reach a stationary mage');
      cases.push({fixture:'stationary-mage',signedTiles,start,observed,modeled});
    }
    // Run a complete fight in both environments. Art and world RNG consume draws in Dev,
    // so compare coverage/credit and actual corpse collection rather than individual dice.
    const victory = await page.evaluate(async character => {
      await Dev.reset(42);__bw.ACT.closesheet();document.querySelector('#coach [data-a=coachok]')?.click();
      for(const key of ['path','sk','attr','eq','inv','techniques','pcap','bandages','hp','mana','stamina','combatFractions'])__bw.S[key]=character[key];
      const [id]=Dev.spawn({monster:'b101'}),e=Scene.find(ent=>ent.id===id),m=Scene.debug().map;
      const at=[[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
      if(!at)throw Error('Wharf Rat has no clear adjacent landing');
      Scene.hop(...at);__bw.Combat.selectTarget(e);
      const start=__bw.S.sk.magery, before=__bw.S.gold;
      let queries=0;
      for(let step=0;step<600 && !__bw.F?.over;step++){
        if(__bw.Combat.descriptor('basic.magery').ready && __bw.Combat.begin('basic.magery')){
          document.querySelector('#fight #sql').value=__bw.F.task.sql;
          __bw.runLiveSQL();queries++;
          if(!__bw.F.res.ok)throw Error('Authored reference SQL graded incorrect');
        }
        document.querySelector('#coach [data-a=coachok]')?.click();
        if(!__bw.F?.over)await new Promise(resolve=>setTimeout(resolve,50));
      }
      if(!__bw.F?.body)throw Error('Timed out before live victory');
      const gross=__bw.F.body.loot.gold || 0;
      __bw.ACT.floot();__bw.ACT.lootall();
      return {status:'win',queries,skillGain:__bw.S.sk.magery+(__bw.S.combatFractions.magery||0)-start,
        gold:__bw.S.gold-before,gross,activeArea:'Dev arena'};
    },character);
    const reference=runBattle({entity:entity('b101'),character,start:'contact',wrongRate:0,querySeconds:20,heal:'none',seed:42});
    assert.equal(reference.status,victory.status);
    assert.ok(victory.queries>0 && Math.abs(victory.skillGain-reference.skillGain)<1e-6);
    assert.equal(victory.gold,Math.round(victory.gross));
    cases.push({fixture:'perfect-sql-wharf-rat', observed:victory,
      modeled:{status:reference.status,queries:reference.queries,skillGain:reference.skillGain,gold:reference.gold}});
    const evidence={protocol:'Road Bandit, stationary mage, clear lane, first wrong Spark at zero active seconds; cast again when ready. Dev uses real frames and game RNG. Model uses 50-ms steps and seed 42. Distance is measured at the end of the observation. Fractional offsets are diagnostic.',cases};
    if(process.env.BW_PARITY_REPORT){
      const filename=path.resolve(process.env.BW_PARITY_REPORT);
      fs.mkdirSync(path.dirname(filename),{recursive:true});
      fs.writeFileSync(filename,JSON.stringify(evidence,null,2)+'\n');
    }
    console.log(JSON.stringify(evidence,null,2));
  } finally { await browser?.close(); server?.kill(); }
}
main().catch(e => { console.error(e);process.exitCode=1; });
