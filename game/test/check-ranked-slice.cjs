'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
require('./browser-path');
const {chromium, expect} = require('@playwright/test');
const {open} = require('./browser/dev-helper');

const basic = page => page.locator('#combat-bar [data-a=combatbegin][data-id^="basic."]').first();
const result = page => page.locator('#combat-result');
const guardNote = /Your skill is low for this guard\. You dealt \d+ damage\./;

async function strike(page, roll) {
  await page.waitForFunction(()=>{
    const d=__bw.Combat.snapshot().actions[0];
    return __bw.F?.over||((d.ready||d.canApproach)&&!__bw.F?.busy);
  });
  await basic(page).click();
  await expect(page.locator('#fight #sql')).toBeVisible();
  await page.locator('#fight #sql').fill(await page.evaluate(()=>__bw.F.task.sql));
  if(roll!==undefined)await page.evaluate(roll=>{window.beforeStrikeRoll=Math.random;Math.random=()=>roll;},roll);
  try{
    await page.locator('#fight [data-fn=run]').click();
    await page.waitForFunction(()=>!__bw.F?.busy&&__bw.F?.st!=='prompt');
  }finally{
    if(roll!==undefined)await page.evaluate(()=>{Math.random=window.beforeStrikeRoll;delete window.beforeStrikeRoll;});
  }
}

async function checkHint(page, exitHint) {
  await expect(result(page)).toContainText('Correct');
  await expect(result(page)).toContainText(guardNote);
  await expect(result(page)).toContainText(exitHint);
  assert.equal(await result(page).locator('.swings').evaluate(el=>el.scrollHeight<=el.clientHeight),true,
    'The full guard advice fits the visible result');
}

async function startRetreat(page) {
  const step=await page.evaluate(()=>{
    const {map}=Scene.debug(),[x,y]=Scene.pos(),e=__bw.F.ent;
    const from=Math.hypot(e.fx-x,e.fy-y);
    const choices=[['ArrowDown',x,y+1],['ArrowRight',x+1,y],['ArrowLeft',x-1,y],['ArrowUp',x,y-1]];
    return choices.find(([,nx,ny])=>!map.solid[ny*map.w+nx]&&!map.occ.has(ny*map.w+nx)&&
      Math.hypot(e.fx-nx,e.fy-ny)>from);
  });
  assert(step,'The keeper approach offers a walkable retreat step');
  const [key,x,y]=step;
  await page.keyboard.down(key);
  try{
    await page.waitForFunction(([x,y])=>{const at=Scene.pos();return at[0]===x&&at[1]===y;},[x,y],{timeout:4000});
  }finally{await page.keyboard.up(key);}
}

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
    await strike(page,turn===0?.01:undefined);
    if(turn===0){
      await expect(result(page)).toContainText(/dealt \d+ damage/);
      await expect(result(page)).not.toContainText(guardNote);
    }
  }
  assert.equal(await page.evaluate(r=>!!__bw.S.dj?.[r]?.ranked,region),true,'Win records the live dojo rank');
  await expect(page.locator('#fight')).toContainText('Ranked bout won');
  await page.locator('#fight [data-a=fdone]').click();
}

async function checkFinalDojo(page, label, output) {
  await open(page);
  await page.evaluate(()=>{
    Dev.teleport({region:8});
    Dev.skills({swords:85});
    Dev.grant({slot:'weapon',weapon:'swords',tier:8,rarity:'rare'});
    Scene.enterHall(8);
    const master=Scene.find(e=>e.kind==='master'&&e.r===8);
    Scene.hop(master.x,master.y+1);
    __bw.HOST.interact(master);
  });
  await page.locator('[data-a=rankedoffer]').click();
  await expect(page.locator('#toast')).toContainText('Win the ranked bout in Highwatch first.');
  await page.evaluate(()=>{(__bw.S.dj||={})[7]={ranked:true};});
  await page.locator('[data-a=rankedoffer]').click();
  await page.locator('[data-a=rankedstart]').click();
  await strike(page,.01);
  await expect(result(page)).toContainText('Correct');
  await expect(result(page)).toContainText("Your attack couldn't break the guard.");
  const master=await page.evaluate(()=>__bw.F.ent.combat);
  assert.equal(master.hp,master.max);
  await page.screenshot({path:path.join(output,label+'-final-guard.png')});
  await page.locator('[data-a=rankedconcede]').click();
  await page.locator('#fight [data-a=fdone]').click();
  assert.equal(await page.evaluate(()=>!!__bw.S.dj?.[8]?.ranked),false);
  await page.evaluate(()=>{
    Dev.teleport({region:8});
    __bw.S.boss=Object.fromEntries([1,2,3,4,5,6,7].map(r=>[r,Date.now()]));
    const council=Scene.find(e=>e.kind==='boss'&&e.r===8);
    Scene.hop(council.x,council.y+1);
    __bw.HOST.interact(council);
  });
  const card=page.locator('#enc');
  await expect(card).toContainText('The Council requires a ranked win at the Aldermoot dojo.');
  await expect(card.locator('[data-k=boss]')).toBeDisabled();
  await page.screenshot({path:path.join(output,label+'-council-qualification.png')});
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
          await expect(page.locator('#movement-joystick')).toBeInViewport({ratio:1});
          await expect(page.locator('#app')).not.toHaveAttribute('inert','');
          await page.screenshot({path:path.join(output,'phone-portrait.png')});
          await page.setViewportSize({width:720,height:390});
          await expect(page.locator('#movement-joystick')).toBeInViewport({ratio:1});
        }
        for(const region of [1,2]){
          const original=await page.evaluate(region=>{
            Dev.teleport({region});
            if(region>1)(__bw.S.dj||={})[region-1]={ranked:true};
            Dev.skills({swords:region===1?40:49});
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
          await strike(page,.99);
          await expect(result(page)).toContainText('The attack missed.');
          await expect(result(page)).not.toContainText(guardNote);
          await strike(page,.01);
          await checkHint(page,'You can concede the bout.');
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
            Dev.skills({swords:region===1?40:49});
            Dev.grant({weapon:'swords',rarity:'common'});
            const e=Scene.find(e=>e.storyKeeper),{map}=Scene.debug();
            const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
              .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
            Scene.hop(...at);
            __bw.S.hp=__bw.maxHp();
            __bw.HOST.interact(e);
            return {name:e.name,hp:SliceTrials.profile(region,'keeper').health};
          },region);
          await strike(page,.01);
          const live=await page.evaluate(()=>({title:__bw.F.title,hp:__bw.F.foe.max,phase:__bw.F.ent.combat.phase}));
          assert.equal(live.title,keeper.name);
          assert.equal(live.hp,keeper.hp);
          assert.equal(live.phase,'chase','The keeper keeps pursuing after the advice');
          await checkHint(page,'Move away to retreat.');
          await expect(page.locator('#movement-joystick')).toHaveAttribute('aria-disabled','false');
          await page.screenshot({path:path.join(output,label+'-'+region+'-keeper.png')});
          if(label==='desktop')await startRetreat(page);
          rows.push({label,region,master:original.master,keeper:keeper.name,...after});
          if(region===1)await open(page);
        }
        await checkFinalDojo(page,label,output);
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
