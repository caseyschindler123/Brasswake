'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
require('./browser-path');
const {chromium, expect} = require('@playwright/test');
const {open} = require('./browser/dev-helper');

async function earnRank(page,region) {
  await page.evaluate(region=>{
    Dev.skills({swords:85});
    Dev.grant({slot:'weapon',weapon:'swords',tier:3,rarity:'rare'});
    const master=Scene.find(e=>e.kind==='master'&&e.r===region);
    __bw.HOST.interact(master);
  },region);
  await page.locator('[data-a=rankedoffer]').click();
  await page.locator('[data-a=rankedstart]').click();
  for(let turn=0;turn<22;turn++){
    if(await page.evaluate(r=>!!__bw.S.dj?.[r]?.ranked,region))break;
    await page.waitForFunction(()=>{
      const d=__bw.Combat.snapshot().actions[0];
      return __bw.F?.over||((d.ready||d.canApproach)&&!__bw.F?.busy);
    });
    if(await page.evaluate(()=>!!__bw.F?.over))break;
    await page.locator('#combat-bar [data-a=combatbegin][data-id^="basic."]').first().click();
    await expect(page.locator('#fight #sql')).toBeVisible();
    await page.locator('#fight #sql').fill(await page.evaluate(()=>__bw.F.task.sql));
    await page.locator('#fight [data-fn=run]').click();
    await page.waitForFunction(()=>!__bw.F?.busy&&__bw.F?.st!=='prompt');
  }
  assert.equal(await page.evaluate(r=>!!__bw.S.dj?.[r]?.ranked,region),true,'Win records the live dojo rank');
  await expect(page.locator('#fight')).toContainText('Ranked bout won');
  await page.locator('#fight [data-a=fdone]').click();
}

async function check(baseURL, output) {
  assert.equal(new URL(baseURL).hostname,'localhost');
  await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch();
  const rows=[];
  try {
    for(const [label,viewport] of Object.entries({desktop:{width:1280,height:800},phone:{width:390,height:720}})){
      const page=await browser.newPage({baseURL,viewport,hasTouch:label==='phone'});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      try{
        await open(page);
        if(label==='phone'){
          await expect(page.getByText('Turn your device sideways to play.')).toBeVisible();
          await page.screenshot({path:path.join(output,'phone-portrait.png')});
          await page.setViewportSize({width:720,height:390});
          await expect(page.getByText('Turn your device sideways to play.')).toBeHidden();
        }
        for(const region of [1,2]){
          const original=await page.evaluate(region=>{
            Dev.teleport({region});
            Dev.skills({swords:region===1?52:62});
            Dev.resources({hp:11});
            Scene.enterHall(region);
            const master=Scene.find(e=>e.kind==='master'&&e.r===region);
            if(!master)throw Error('Missing physical dojo master');
            const {map}=Scene.debug();
            const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[master.x+dx,master.y+dy])
              .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
            Scene.hop(...at);
            __bw.HOST.interact(master);
            const s=__bw.S;
            return {master:master.name,gold:s.gold,hp:s.hp,tonics:s.tonics,bandages:s.bandages};
          },region);
          await page.locator('[data-a=rankedoffer]').click();
          const begin=page.locator('[data-a=rankedstart]');
          await expect(begin).toBeVisible();
          await page.screenshot({path:path.join(output,label+'-'+region+'-offer.png')});
          await begin.click();
          await page.waitForFunction(()=>Scene.ents().some(e=>e.rankedOpponent));
          const attack=page.locator('#combat-bar [data-a=combatbegin][data-id^="basic."]').first();
          await attack.click();
          await expect(page.locator('#fight #sql')).toBeVisible();
          await page.locator('#fight #sql').fill(await page.evaluate(()=>__bw.F.task.sql));
          await page.locator('#fight [data-fn=run]').click();
          await page.waitForFunction(()=>!__bw.F?.busy&&__bw.F?.st!=='prompt');
          const close=page.locator('#fight [data-a=fdone]');
          if(await close.isVisible())await close.click();
          const concede=page.locator('[data-a=rankedconcede]');
          await expect(concede).toBeVisible();
          await page.screenshot({path:path.join(output,label+'-'+region+'-fight.png')});
          await concede.click();
          await expect(page.locator('#fight')).toContainText(/conceded/i);
          await page.locator('#fight [data-a=fdone]').click();
          const after=await page.evaluate(()=>{const s=__bw.S;return {hp:s.hp,gold:s.gold,tonics:s.tonics,bandages:s.bandages};});
          for(const [key,value] of Object.entries(after))assert.equal(value,original[key],key+' after sparring');
          if(label==='desktop')await earnRank(page,region);
          const keeper=await page.evaluate(region=>{
            Dev.teleport({region,dungeon:Dungeons.get(region).storyFloor});
            const e=Scene.find(e=>e.storyKeeper),{map}=Scene.debug();
            const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
              .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
            Scene.hop(...at);
            __bw.S.hp=__bw.maxHp();
            __bw.HOST.interact(e);
            return {name:e.name,hp:SliceTrials.profile(region,'keeper').health};
          },region);
          await page.locator('#combat-bar [data-a=combatbegin][data-id^="basic."]').first().click();
          await expect(page.locator('#fight #sql')).toBeVisible();
          const live=await page.evaluate(()=>({title:__bw.F.title,hp:__bw.F.foe.max,sql:__bw.F.task.sql}));
          assert.equal(live.title,keeper.name);
          assert.equal(live.hp,keeper.hp);
          await page.locator('#fight #sql').fill(live.sql);
          await page.locator('#fight [data-fn=run]').click();
          await page.waitForFunction(()=>!__bw.F?.busy&&__bw.F?.st!=='prompt');
          await page.screenshot({path:path.join(output,label+'-'+region+'-keeper.png')});
          rows.push({label,region,master:original.master,keeper:keeper.name,...after});
          if(region===1)await open(page);
        }
        assert.deepEqual(errors,[]);
      }catch(error){
        await page.screenshot({path:path.join(output,label+'-failure.png')});
        console.error(await page.locator('body').innerText().then(s=>s.slice(-2000)),errors);
        throw error;
      }finally{await page.close();}
    }
  }finally{await browser.close();}
  console.log(JSON.stringify(rows));
}
check(process.argv[2]||'http://localhost:8935',path.resolve(process.argv[3]||'work/two-region-ui')).catch(error=>{console.error(error);process.exitCode=1;});
