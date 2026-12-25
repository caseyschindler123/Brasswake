'use strict';
const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,scene,checkpoint}=require('./player.cjs');
const Adventurers=require('../../src/adventurers');
const Law=require('../../src/criminal_law');

async function bountyBoard(ctx) {
  const {page,url}=ctx, {use,button}=controls(ctx);
  const owner=account(), world=owner.worlds[0], thief={id:'n:128',life:0,role:'thief',level:12};
  world.slots[0].gd=-1;
  world.adventurers=Adventurers.normalize(null,1);
  const quarry=Adventurers.describe(world.adventurers.people[128]).name;
  world.criminalLaw=Law.fresh();
  Law.propertyCrime(world.criminalLaw,thief,90);
  const warrant=Law.warrantFor(world.criminalLaw,thief);
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top || location.origin!==origin || sessionStorage.getItem('bounty-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required.');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.setItem('bounty-check','1');
  },{owner,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:60000});
  await scene(page);
  const guard=await page.evaluate(()=>{
    const e=Scene.watchActors().find(e=>e.watchRegion===1 && Scene.safePosition([e.x,e.y+1],1)?.[1]===e.y+1);
    if(!e)throw Error('Could not reach a guard.');
    Scene.hop(e.x,e.y+1);
    return e.name;
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const label=page.locator('.npc-nameplate').filter({hasText:guard});
  await use(label);
  await use(label);
  await use(button('Bounty board'));
  const picker=page.getByRole('combobox');
  if(await picker.isVisible())await picker.selectOption('thieves');
  else await use(button('Thieves'));
  await use(page.getByRole('button',{name:'View warrant for '+quarry}));
  await checkpoint(ctx,'bounty-dossier');
  await use(button('Accept bounty'));
  const accepted=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].criminalBounty,key);
  assert.equal(accepted.warrantId,warrant.id);
  assert.equal(accepted.target.id,thief.id);
  assert.equal(accepted.target.life,0);
  await use(button('Drop bounty'));
  const dropped=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0].slots[0].criminalBounty,key);
  assert.equal(dropped,undefined);
  await use(button('Close'));
  await page.evaluate(()=>{
    const world=Scene.debug().world, here=Scene.pos();
    const open=at=>{
      const [x,y]=at, cell=y*world.w+x;
      if(x<2||y<2||x>=world.w-2||y>=world.h-2||world.townPublic[cell]||
          world.solid[cell]||world.t[cell]===4||!world.seen[cell]||
          world.blds.some(b=>x>=b.x-2 && x<=b.x+b.w+2 && y>=b.y-2 && y<=b.y+b.h+2))return false;
      return Scene.safePosition(at,1)?.every((value,i)=>value===at[i]);
    };
    let pair;
    for(let radius=32;radius<100&&!pair;radius++)for(const [dx,dy] of [[radius,0],[0,radius],[-radius,0],[0,-radius]]){
      const person=[here[0]+dx,here[1]+dy], bandit=[person[0]+1,person[1]];
      if(open(person) && open(bandit)){pair=[person,bandit];break;}
    }
    if(!pair)throw Error('No free pair of road positions for the shakedown fixture.');
    const actor=__bw.A.worlds[0].adventurers.people[145];
    actor.at=pair[1];
    actor.scene=0;
    actor.wait=0;
    actor.targetMemory=null;
    Scene.hop(...pair[0]);
  });
  const pay=page.getByRole('button',{name:/^Pay \d+ gold$/});
  try { await pay.waitFor({timeout:15000}); }
  catch(error){
    const diagnostic=await page.evaluate(()=>{
      const e=Scene.ents().find(actor=>actor.adventurer?.id===145), host=__bw.HOST;
      return {materialized:!!e,facts:e&&host.humanFacts(e,null),active:host.combatRunning(),
        interior:Scene.inInterior(),guide:__bw.S.gd,firstDay:__bw.S.firstDay?.stage};
    });
    throw new Error('No shakedown in the road fixture '+JSON.stringify(diagnostic),{cause:error});
  }
  const demand=Number((await pay.innerText()).match(/\d+/)[0]);
  const carried=await page.evaluate(()=>__bw.S.gold);
  assert.ok(demand>=2 && demand<=5,'The demand follows victim level at an actual encounter.');
  await checkpoint(ctx,'bandit-payment');
  await use(pay);
  const paid=await page.evaluate(key=>{
    const w=JSON.parse(localStorage.getItem(key)).worlds[0];
    return {gold:w.slots[0].gold,demand:w.criminalLaw.demands.at(-1)?.result};
  },key);
  assert.deepEqual(paid,{gold:carried-demand,demand:'paid'});
  const witness=await page.evaluate(()=>{
    const e=Scene.ents().find(actor=>actor.adventurer?.id===145);
    if(!e)throw Error('The settled bandit is missing from the scene.');
    const at=Scene.pos();
    const sword=__bw.makeItem('common',1,'weapon','swords',{random:()=>.25,id:'qa-sword'});
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon=sword.id;
    const citizen=__bw.A.worlds[0].adventurers.people[18];
    citizen.at=[at[0],at[1]+1];
    citizen.scene=0;
    citizen.wait=60;
    return {uid:__bw.S.uid,id:citizen.id};
  });
  await page.waitForFunction(id=>Scene.ents().some(e=>e.adventurer?.id===id),witness.id);
  const citizenName=await page.evaluate(id=>Scene.ents().find(e=>e.adventurer?.id===id).name,witness.id);
  const citizen=page.locator('.npc-nameplate').filter({hasText:citizenName});
  await use(citizen);
  await use(citizen);
  await use(button('Attack'));
  await use(button('Attack anyway'));
  await use(page.locator('#combat-bar').getByRole('button',{name:/^Attack/}));
  const editor=page.getByRole('textbox',{name:'SQL query'});
  try { await editor.waitFor({timeout:8000}); } catch(error) {
    const diagnostic=await page.evaluate(id=>{
      const e=Scene.ents().find(actor=>actor.adventurer?.id===id), h=__bw.HOST;
      const choices=__bw.Combat.snapshot()?.actions || [];
      return {here:!!e,facts:e&&h.humanFacts(null,e),selected:e&&__bw.Combat.selected(e),
        active:h.combatRunning(),choices:choices.map(a=>[a.id,a.reason]),fight:__bw.F?.st};
    },witness.id);
    throw new Error('The human attack did not open SQL '+JSON.stringify(diagnostic),{cause:error});
  }
  await editor.fill('SELECT 1');
  await use(button('Run'));
  const crime=await page.evaluate(witness=>{
    const law=__bw.A.worlds[0].criminalLaw;
    return law.incidents.find(i=>i.attacker.id==='p:'+witness.uid&&i.victim.id==='n:'+witness.id)?.crime;
  },witness);
  assert.equal(crime,'attack','A first deliberate strike records an offense even if its SQL fails.');
}

module.exports=[{name:'criminal-bounty-board',run:bountyBoard,localOnly:true,timeout:120000}];
