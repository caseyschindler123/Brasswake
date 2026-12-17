const { test, expect } = require('@playwright/test');
const { screenshot, observeErrors } = require('./flow');
const { drivePath } = require('./movement');

async function dismiss(f) {
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
}
const registered = (f, id) => f.locator('#registered-menu [data-menu-page="' + id + '"]:visible:not([inert])');
const combat = f => registered(f,'combat');
const combatEditor = f => combat(f).locator('textarea');
const lootMenu = f => registered(f,'loot');
const dialogueIds = ['dialogue.story','dialogue.town','dialogue.resident','services.town','town.rivals','town.harbor'];
const registeredDialogue = f => f.locator(dialogueIds.map(id =>
  '#registered-menu [data-menu-page="' + id + '"]:visible:not([inert])').join(', '));
const visibleDialogue = f => registeredDialogue(f).or(f.locator('#say:visible'));

function dialogueReply(f, action, params) {
  const prefix = JSON.stringify(params ? [action,params] : [action]).slice(0,-1) + ',';
  const registeredChoice = action === 'townquest'
    ? registeredDialogue(f).locator('button[data-menu-action="townquest"]')
    : registeredDialogue(f).locator("button[data-menu-target^='" + prefix + "']");
  // Story actions with a legacy owner still use the visible speech pane.
  const legacyTarget = params ? '[data-id="' + params.id + '"]' : '';
  return registeredChoice.or(f.locator('#say:visible [data-a="' + action + '"]' + legacyTarget));
}

async function advanceDialogue(f, reply, {maxPassages = 12} = {}) {
  if(reply)await expect(visibleDialogue(f)).toBeVisible();
  for(let i=0;i<maxPassages;i++){
    if(reply && await reply.isVisible()){await reply.click();return;}
    const dialogue=registeredDialogue(f);
    if(await dialogue.isVisible()){
      const next=dialogue.getByRole('button',{name:'Continue',exact:true});
      if(await next.isVisible()){await next.click();continue;}
      if(reply)break;
      const finish=dialogue.getByRole('button',{name:'Finish conversation',exact:true});
      if(await finish.isVisible()){await finish.click();return;}
      await dialogue.getByRole('button',{name:'Close',exact:true}).click();
      return;
    }
    const legacy=f.locator('#say:visible');
    if(!await legacy.isVisible())break;
    const next=legacy.getByRole('button',{name:'Continue',exact:true});
    if(await next.isVisible()){await next.click();continue;}
    if(reply)break;
    await legacy.getByRole('button',{name:'Close conversation',exact:true}).click();
    return;
  }
  if(reply)throw Error('The active conversation did not offer the requested reply');
}

async function submitCombatQuery(f, sql) {
  await combatEditor(f).fill(sql);
  await combat(f).locator('[data-menu-action="combat.submit"]').click();
}

async function closeSheet(f, { preserveDialogue = false } = {}) {
  const registeredSheet=f.locator('#registered-menu [data-menu-page]:visible:not([inert]):not([data-menu-page="combat"])' +
    dialogueIds.map(id => ':not([data-menu-page="' + id + '"])').join(''));
  const registeredClose=registeredSheet.getByRole('button',{name:'Close',exact:true});
  if(await registeredClose.isVisible())await registeredClose.click();
  else {
    const sheetClose=f.locator('#sheet:visible [data-a=closesheet]').last();
    if(await sheetClose.isVisible())await sheetClose.click();
  }
  if(!preserveDialogue)await advanceDialogue(f,undefined,{maxPassages:4});
}
// Creature plates follow living targets, so a human can click one while its
// position is changing. Read the current hit target and use the real pointer.
async function tapCreaturePlate(f,id){
  const plate=f.locator('.creature-plate[data-creature-id="'+id+'"]');
  const hit=await plate.evaluateAll(([node])=>{
    if(!node)return false;
    const {x,y,width,height}=node.getBoundingClientRect();
    return node.contains(document.elementFromPoint(x+width/2,y+height/2));
  });
  if(!hit)return false;
  let box;
  try{box=await plate.boundingBox({timeout:500});}
  catch(error){if(error.name!=='TimeoutError')throw error;return false;}
  if(!box)return false;
  const page=typeof f.page==='function'?f.page():f;
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  return true;
}

function readyLiveAction({beginner,healed,wardUntil,canEvade,targetId}){
  const view=__bw.Combat.snapshot();
  if(view.resources.hp<=0)return {dead:true};
  if(__bw.F?.over||__bw.LB?.victory)return {over:true};
  if(__bw.F?.live&&__bw.F.st==='prompt'&&!__bw.F.busy)return {prompt:true};
  if(__bw.F?.busy||view.worldPaused)return false;
  const healNow=view.loadout.find(a=>a?.id==='magery.healing'&&a.ready&&view.resources.mana>=a.mana+view.actions[0].mana)||
    view.actions.find(a=>a.id==='supply'&&a.ready);
  const healDuringRecovery=!healed&&healNow&&view.resources.hp<view.resources.maxHp*(beginner ? .60 : .70);
  if(!view.recovery.ready&&!healDuringRecovery){
    if(beginner||!canEvade||view.resources.hp>=view.resources.maxHp*.58)return false;
    const {map,P,movementClear}=Scene.debug();
    const threats=Scene.ents().filter(e=>e.combat?.phase==='chase'&&Math.hypot(P.fx-e.fx,P.fy-e.fy)<=4);
    if(!threats.length)return false;
    const score=(x,y)=>Math.min(...threats.map(e=>Math.hypot(x-e.fx,y-e.fy)));
    const from=[P.x,P.y];
    const step=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>[P.x+x,P.y+y]).filter(([x,y])=>
      x>=0&&y>=0&&x<map.w&&y<map.h&&!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&
      movementClear(P.fx,P.fy,x,y)&&
      (!map.layout?.diagonal||DungeonDiagonal.sameFloorStep(map.layout.flights,from,[x,y])))
      .sort((a,b)=>score(...b)-score(...a))[0];
    return step&&score(...step)>score(P.fx,P.fy)+.3?{evade:step}:false;
  }
  if(targetId&&view.target?.id!==targetId){
    const plate=document.querySelector('.creature-plate[data-creature-id="'+targetId+'"]');
    return plate?{select:targetId}:false;
  }
  if(!beginner&&!view.target&&__bw.F?.live&&__bw.F.st==='after')return {disengaged:true};
  // Enemy hits can change resources while either recovery clock advances.
  const {hp,maxHp,mana,stamina}=view.resources,attack=view.actions[0];
  const supplies=view.actions.find(a=>a.id==='supply'),recover=view.actions.find(a=>a.id==='recover');
  const mend=view.loadout.find(a=>a?.id==='magery.healing');
  const healing=!beginner&&mend?.ready&&mana>=mend.mana+attack.mana&&hp<=maxHp-38?mend:supplies;
  const hurt=!healed&&(beginner?hp<=maxHp-30:hp<maxHp*.7);
  const low=mana<(mend?Math.max(attack.mana,mend.mana):attack.mana)||stamina<(attack.stamina||0);
  const ward=view.loadout.find(a=>a?.id==='magery.ward');
  const threats=Scene.ents().filter(e=>e.combat?.phase==='chase'&&Scene.combatFacts(e)?.distance<=3).length;
  const archer=attack.id==='basic.archery';
  const surrounded=(!archer||hp<maxHp*.88)&&!!ward?.eligible&&mana>=ward.mana+attack.mana&&
    Scene.tacticalTime()>=wardUntil&&threats>=2;
  const control=view.loadout.find(a=>a?.id===(archer?'archery.knee-shot':'magery.force-wave'));
  const heavyAttack=view.loadout.find(a=>a?.id===(archer?'archery.bodkin':'magery.fireball'));
  const resourceAvailable=(action,reserve)=>archer?stamina>=action.stamina+reserve:mana>=action.mana+reserve;
  const canControl=control?.ready&&resourceAvailable(control,archer?10:12)&&
    view.target?.distance<(archer?4.9:1.7)&&threats>=2&&hp<maxHp*.7;
  const canBurst=heavyAttack?.ready&&resourceAvailable(heavyAttack,archer?20:24)&&view.target?.hp>=95;
  const strike=canControl?control:canBurst?heavyAttack:attack;
  if(!beginner&&!attack.eligible&&!(hurt&&healing.eligible)&&!surrounded&&!(low&&recover.eligible)){
    // Follow the chosen opponent in a single-target hunt. Other fights may switch.
    if(!targetId){
      const ids=new Set([...document.querySelectorAll('.creature-plate[data-creature-id][aria-pressed="false"]')].map(b=>b.dataset.creatureId));
      const alternate=Scene.ents().filter(e=>ids.has(e.id)&&!e.npcHunter).map(e=>Scene.combatFacts(e))
        .filter(f=>f?.visible&&!f.returning&&f.distance<=attack.range)
        .sort((a,b)=>Number(b.phase==='chase')-Number(a.phase==='chase')||a.distance-b.distance)[0];
      if(alternate)return {select:alternate.id};
    }
    if(view.target?.returning){
      const {map,P}=Scene.debug(),[tx,ty]=view.target.position;
      const step=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>[P.x+x,P.y+y])
        .filter(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&Math.hypot(x-tx,y-ty)>Math.hypot(P.x-tx,P.y-ty))
        .sort(([ax,ay],[bx,by])=>Math.hypot(bx-tx,by-ty)-Math.hypot(ax-tx,ay-ty))[0];
      if(step)return {step};
    }
  }
  const choice=healDuringRecovery&&healNow|| (hurt&&healing.ready?healing:surrounded?ward:(low||!beginner&&!strike.eligible)&&recover.eligible?recover:strike);
  // A pressed basic is a stop command. Let the automatic attack finish or
  // pause at its next SQL check. A new approach needs a fresh movement order.
  if(choice===attack&&attack.repeating&&!attack.canApproach)return false;
  if(!choice.ready&&!choice.canApproach)return false;
  // The real action bar renders on its own cadence after recovery reaches 0.
  // Wait for its enabled state too; observing the model must not bypass ARIA.
  const button=document.querySelector(`#combat-bar [data-a=combatbegin][data-id="${choice.id}"]`);
  if(!button||button.disabled||button.getAttribute('aria-disabled')==='true')return false;
  return {action:choice.id,approach:choice.canApproach,resources:view.resources,target:view.target};
}
async function waitForRequiredBasic(f, button, {allowVictory=false}={}) {
  const prompt=combatEditor(f);
  const required=f.locator('#combat-bar .combat-sql-state:visible').and(f.getByText('SQL required',{exact:true}));
  const victory=lootMenu(f);
  const expected=prompt.or(required);
  await expect(allowVictory?expected.or(victory):expected).toBeVisible({timeout:15000});
  if(allowVictory&&await victory.isVisible())return false;
  if(await required.isVisible())await button.click();
  await expect(prompt).toBeVisible();
  return true;
}
async function openRequiredBasic(f, button) {
  await button.click();
  await waitForRequiredBasic(f,button);
}

async function restoreAfterCombat(f,stats){
  for(const id of ['recover','magery.healing']){
    const needsAction=await f.evaluate(id=>{
      const {active,resources:{hp,maxHp,mana}}=__bw.Combat.snapshot();
      return !active&&!__bw.F&&hp>0&&(id==='recover'?mana<30:maxHp-hp>=40);
    },id);
    if(!needsAction)continue;
    const available=await f.waitForFunction(id=>{
      const combat=__bw.Combat.snapshot();
      if(combat.active||combat.resources.hp<=0||__bw.F)return 'interrupted';
      const action=__bw.Combat.descriptor(id);
      if(!action.eligible)return 'unavailable';
      const button=document.querySelector('#combat-bar [data-a=combatbegin][data-id="'+id+'"]');
      return action.ready&&button?.getAttribute('aria-disabled')==='false'?'ready':false;
    },id,{timeout:4800});
    const status=await available.jsonValue();
    await available.dispose();
    if(status!=='ready')continue;
    const button=f.locator('#combat-bar [data-a=combatbegin][data-id="'+id+'"]');
    try{await button.click({timeout:900});}
    catch(error){
      if(error.name!=='TimeoutError'||!await f.evaluate(()=>__bw.Combat.active()))throw error;
      return;
    }
    if(!await f.evaluate(id=>__bw.F?.actionId===id,id))continue;
    if(!await combatEditor(f).isVisible())continue;
    await submitCombatQuery(f,await f.evaluate(()=>__bw.F.task.sql));
    stats.queries++;
    await f.waitForFunction(()=>__bw.F?.st==='after'&&!__bw.F.busy);
    if(id==='magery.healing')stats.mends=(stats.mends||0)+1;
    await f.locator('#combat-result [data-a=combatdetails]').click();
    await closeSheet(f);
  }
}

async function liveFight(f,stats,answer,limit=60,options){
  await dismiss(f);
  const targetId=options?.targetId;
  const target=await f.evaluate(()=>__bw.F?.ent?.id||__bw.LB?.e.id||__bw.Combat.snapshot().target?.id);
  expect(target,'a selected live opponent').toBeTruthy();
  const committedTargets=new Set();
  let wardUntil=0;
  for(let n=0;n<limit;n++){
    await dismiss(f);
    const state=await f.evaluate(()=>({over:Boolean(__bw.F?.over||__bw.LB?.victory),dead:__bw.S.hp<=0,prompt:__bw.F?.live&&__bw.F.st==='prompt',
      weapon:__bw.Combat.snapshot().actions[0].id,mana:__bw.S.mana,maxHp:__bw.maxHp(),hp:__bw.S.hp,
      supply:__bw.Combat.descriptor('supply'),recover:__bw.Combat.descriptor('recover'),attack:__bw.Combat.snapshot().actions[0]}));
    if(state.dead)throw Error('Dungeon traversal character died');
    if(state.over)break;
    if(!state.prompt){
      const deadline=Date.now()+15000;
      let choice,prepared=false,healed=false,evasions=0;const attempts=[];
      try{
        while(Date.now()<deadline){
          const handle=await f.waitForFunction(readyLiveAction,{beginner:!!answer,healed,wardUntil,canEvade:stats.expedition&&evasions<2,targetId},{timeout:Math.max(1,deadline-Date.now())});
          choice=await handle.jsonValue();await handle.dispose();
          if(choice.over)break;
          if(choice.dead)throw Error('Dungeon traversal character died');
          if(choice.prompt){prepared=true;break;}
          if(choice.disengaged){
            stats.disengagements=(stats.disengagements||0)+1;
            return;
          }
          if(choice.select){
            if(await tapCreaturePlate(f,choice.select))stats.targetsChanged=(stats.targetsChanged||0)+1;
            continue;
          }
          if(choice.evade){
            await drivePath(f,[choice.evade],true,true);
            evasions++;
            stats.combatRetreats=(stats.combatRetreats||0)+1;
            continue;
          }
          if(choice.step){
            await drivePath(f,[choice.step],false);
            stats.combatRetreats=(stats.combatRetreats||0)+1;
            continue;
          }
          const button=f.locator(`#combat-bar [data-a=combatbegin][data-id="${choice.action}"]`);
          if(choice.approach&&await button.getAttribute('aria-pressed')==='true'){
            await button.click();
            continue;
          }
          // Re-read if an enemy hit invalidates this choice before the click.
          const enabled=await button.isEnabled(),ready=await f.evaluate(id=>{
            const d=__bw.Combat.descriptor(id);return !!(d?.ready||d?.canApproach);
          },choice.action);
          attempts.push({elapsed:15000-(deadline-Date.now()),action:choice.action,enabled,ready});
          if(!enabled||!ready)continue;
          const carried=options?.afterCarriedAttack&&choice.action.startsWith('basic.')&&await f.evaluate(()=>{
            const {actions,sequence,target}=__bw.Combat.snapshot();
            return sequence.guided&&actions[0].pipCount>0&&{
              pips:actions[0].pipCount,queries:__bw.S.stats.q,target:target?.id
            };
          });
          try{
            await button.click({timeout:Math.max(1,Math.min(2500,deadline-Date.now()))});
          }catch(error){
            if(error.name!=='TimeoutError')throw error;
            if(await f.evaluate(()=>Boolean(__bw.F?.over||__bw.LB?.victory))){choice={over:true};break;}
            // An impact can change the action or redraw the bar while WebKit
            // resolves the native click. Check whether it already took effect.
            const accepted=await f.evaluate(({action,target,approach})=>{
              const fight=__bw.F;
              return !!(fight?.live&&fight.actionId===action&&(fight.st==='prompt'||fight.instant)||
                approach&&Scene.approaching(target.id));
            },choice);
            if(!accepted){
              if(Date.now()>=deadline)throw error;
              continue;
            }
          }
          if(carried){
            if(choice.approach)await f.waitForFunction(id=>!Scene.approaching(id)||__bw.F?.st==='prompt',
              carried.target,{timeout:Math.max(1,deadline-Date.now())});
            const after=await f.evaluate(()=>({
              pips:__bw.Combat.snapshot().sequence.pips,queries:__bw.S.stats.q
            }));
            if(after.pips<carried.pips)await options.afterCarriedAttack(carried,after);
          }
          // An automatic victory is also instant and supersedes healing.
          const afterClick=await f.evaluate(()=>({over:Boolean(__bw.F?.over||__bw.LB?.victory),instant:!!__bw.F?.instant,
            action:__bw.F?.actionId,restored:__bw.F?.baseHealed,pips:__bw.F?.instant?__bw.Combat.snapshot().sequence.pips:0}));
          if(afterClick.over){choice={over:true};break;}
          // Supplies settle immediately. Mend goes through its authored SQL below.
          if(afterClick.instant&&afterClick.action===choice.action){
            if(choice.action==='supply')stats.supplies=(stats.supplies||0)+1;
            try{await f.getByRole('button',{name:'Dismiss healing result'}).click({timeout:Math.max(1,Math.min(2500,deadline-Date.now()))});}
            catch(error){
              if(error.name!=='TimeoutError')throw error;
              if(await f.evaluate(()=>Boolean(__bw.F?.over||__bw.LB?.victory))){choice={over:true};break;}
              // A repeating strike retires the instant result before the dismiss click.
              // Require both the successful heal and evidence of a subsequent strike.
              const replaced=choice.action==='supply'&&afterClick.restored>0&&await f.evaluate(pips=>
                !__bw.F&&__bw.Combat.snapshot().sequence.pips<pips&&
                !document.querySelector('#combat-result .heal-outcome')?.getClientRects().length,afterClick.pips);
              if(!replaced)throw error;
            }
            // Before the next offensive or recovery action, take at most one heal.
            // Otherwise enemy damage can keep the character healing indefinitely.
            healed=true;
            continue;
          }
          if(choice.approach)await f.waitForFunction(id=>!Scene.approaching(id)||__bw.F?.st==='prompt',
            choice.target.id,{timeout:Math.max(1,deadline-Date.now())});
          if(choice.action.startsWith('basic.')&&await f.evaluate(()=>__bw.F?.st!=='prompt'&&__bw.Combat.snapshot().sequence.pending)){
            await expect(f.locator('#combat-bar .combat-sql-state')).toHaveText('SQL required',{timeout:Math.max(1,deadline-Date.now())});
            await button.click({timeout:Math.max(1,deadline-Date.now())});
          }
          prepared=await f.evaluate(()=>!!__bw.F?.live&&__bw.F.st==='prompt');
          if(prepared)break;
        }
        if(!choice?.over)expect(prepared,'a currently ready native combat action opens SQL').toBe(true);
      }catch(error){
        const current=await f.evaluate(id=>{
          const view=__bw.Combat.snapshot(),fight=__bw.F;
          const button=id&&document.querySelector(`#combat-bar [data-a=combatbegin][data-id="${id}"]`);
          return {action:id,descriptor:__bw.Combat.descriptor(id),target:view.target,resources:view.resources,
            nativeButton:button?{disabled:button.disabled,ariaDisabled:button.getAttribute('aria-disabled'),hidden:!!button.closest('[hidden]'),title:button.title}:null,
            recovery:view.recovery,worldPaused:view.worldPaused,actions:view.actions,
            fight:fight?{id:fight.ent?.id,state:fight.st,live:fight.live,busy:fight.busy,over:fight.over}:null,
            activities:{query:!!__bw.Q,duel:!!__bw.DU,spar:!!__bw.SB},
            panels:Object.fromEntries(['fight','sheet','say','enc','coach'].map(id=>[id,!document.getElementById(id).hidden]))};
        },choice?.action||null);
        throw new Error('Live dungeon readiness stalled: '+JSON.stringify({before:state,choice,attemptCount:attempts.length,attempts:attempts.slice(-8),current}),{cause:error});
      }
      if(await f.evaluate(()=>Boolean(__bw.F?.over||__bw.LB?.victory)))break;
    }
    await expect(combatEditor(f)).toBeVisible();
    const {committed,ward,mend}=await f.evaluate(()=>({committed:__bw.F.definition?.target==='enemy'&&__bw.F.ent?.id,
      ward:__bw.F.actionId==='magery.ward',mend:__bw.F.actionId==='magery.healing'}));
    if(committed){
      if(targetId)expect(committed,'the offensive SQL targets the selected opponent').toBe(targetId);
      committedTargets.add(committed);
    }
    const sql=answer?answer(await combat(f).locator('.menu-ui-details').innerText()):await f.evaluate(()=>__bw.F.task.sql);
    await options?.beforeQuery?.(f);
    await submitCombatQuery(f,sql);stats.queries++;
    await f.waitForFunction(()=>__bw.S.hp<=0||__bw.F?.over||__bw.LB?.victory||__bw.F?.st==='after'&&!__bw.F.busy);
    await options?.afterQuery?.(f);
    if(mend)stats.mends=(stats.mends||0)+1;
    if(ward){
      wardUntil=await f.evaluate(()=>Scene.tacticalTime()+4900);
      stats.wards=(stats.wards||0)+1;
    }
  }
  expect(await f.evaluate(()=>Boolean(__bw.F?.over||__bw.LB?.victory)),'a real live victory within the bounded query budget').toBe(true);
  const body=await f.evaluate(()=>{
    const e=__bw.LB?.e;
    return e&&{id:e.id,dead:!!e.dead,hp:__bw.LB.victory.finalHp,recorded:__bw.DG?!!__bw.DP.current()?.kills[e.id]:!!__bw.S.surfaceBodies?.[e.bodyKey]};
  });
  expect(body).toMatchObject({dead:true,hp:0,recorded:true});
  if(targetId)expect(body.id,'the victory receipt names the selected opponent').toBe(targetId);
  expect(committedTargets.size?committedTargets.has(body.id):body.id===target,'the defeated target received a committed attack').toBe(true);
  stats.fights=(stats.fights||0)+1;
  await dismiss(f);
  const take=lootMenu(f).getByRole('button',{name:'Take all',exact:true});if(await take.isVisible())await take.click();
  await closeSheet(f,options);
  if(stats.expedition)await restoreAfterCombat(f,stats);
}
async function win(f, stats) {
  if(stats.solveVisibleFight)return stats.solveVisibleFight(f,stats);
  if(await f.evaluate(()=>!!__bw.Combat&&(!__bw.F||__bw.F.live)))return liveFight(f,stats);
  await dismiss(f);
  // Each query and each draught now allows one enemy response. Bound complete
  // exchanges, including deliberate recovery actions, rather than old batches.
  for(let n=0;n<60;n++){
    await dismiss(f);
    const state=await f.evaluate(()=>({over:Boolean(__bw.F?.over||__bw.LB?.victory),act:__bw.F?.act,st:__bw.F?.st,dead:__bw.S.hp<=0}));
    if(state.dead)throw Error('Dungeon traversal character died');
    if(state.over)break;
    if(state.st==='after'){
      const choose=f.locator('[data-a=fchoose]');if(await choose.isVisible())await choose.click();
    }
    const needsDraught=await f.evaluate(()=>__bw.S.hp<Progression.maxHp(__bw.S)*.7&&__bw.S.tonics>0);
    if(needsDraught&&await f.locator('[data-a=tonic]').isVisible()){
      await f.locator('[data-a=tonic]').click();
      await f.waitForFunction(()=>__bw.LB?.victory||(__bw.F&&!__bw.F.busy));
      continue;
    }
    if(await f.locator('[data-a=fpage]').first().isVisible()){const low=await f.evaluate(()=>__bw.S.mana<Progression.castCost(__bw.F.r));if(low)await f.locator('[data-a=futility][data-id=recover]').click();else await f.locator('[data-a=fpage]').first().click();}
    await expect(combatEditor(f)).toBeVisible();await dismiss(f);
    await submitCombatQuery(f,await f.evaluate(()=>__bw.F.task.sql));stats.queries++;
    await f.waitForFunction(()=>__bw.LB?.victory||(__bw.F&&!__bw.F.busy));
  }
  expect(await f.evaluate(()=>Boolean(__bw.F?.over||__bw.LB?.victory))).toBe(true);
  stats.fights++;
  const loot=lootMenu(f);
  if(await loot.isVisible()){
    await dismiss(f);
    const take=lootMenu(f).getByRole('button',{name:'Take all',exact:true});if(await take.isVisible())await take.click();
  }else await registered(f,'combat.details').locator('[data-menu-action="combat.finish"]').click();
  await closeSheet(f);
}
async function canvasClick(f, x, y) {
  const point=await f.evaluate(({x,y})=>{const [sx,sy]=Scene.projectGround(x+.5,y+.5);return {x:sx,y:sy};},{x,y});
  for(let attempt=0;attempt<3;attempt++){try{await f.locator('#stage').click({position:point,timeout:1500});return;}catch(error){if(!await visibleDialogue(f).isVisible())throw error;await closeSheet(f);}}
  throw Error('Dialogue repeatedly interrupted the ground click');
}
async function assertTexture(f) {
  const diagonal=await f.evaluate(()=>{
    const {map}=Scene.debug();
    return map.layout?.diagonal?{region:map.r,floor:map.f}:null;
  });
  if(diagonal){
    const width=await f.evaluate(async region=>{
      const floorArt=new Image();
      floorArt.src='art/dun/diagonal/'+region+'-floor.webp';
      await floorArt.decode();
      return floorArt.width;
    },diagonal.region);
    expect(width).toBeGreaterThan(100);
    // The renderer can cache fallback chunks before all floor materials load.
    // Check the actual repainted chunks for the entered floor.
    await expect.poll(()=>f.evaluate(({region,floor})=>{
      const {map,CS,TS}=Scene.debug();
      if(!map?.dungeonFloor||!map.layout?.diagonal||map.pending||map.r!==region||map.f!==floor){
        return 0;
      }
      const colors=new Set();
      for(const [key,chunk] of map.chunks){
        const cx=key%1000,cy=Math.floor(key/1000),g=chunk.getContext('2d');
        for(let ly=0;ly<CS;ly++)for(let lx=0;lx<CS;lx++){
          const x=cx*CS+lx,y=cy*CS+ly;
          if(x>=map.w||y>=map.h||map.dt[y*map.w+x]!==1)continue;
          for(const dx of [8,20,32])colors.add(g.getImageData(lx*TS+dx,ly*TS+25,1,1).data.join(','));
        }
      }
      return colors.size;
    },diagonal),{
      message:'Wait for textured chunks on the entered diagonal dungeon floor',
      timeout:10000,
    }).toBeGreaterThan(10);
    return;
  }
  let samples=[];
  await expect.poll(async()=>{
    samples=await f.evaluate(async()=>{
    const {map:m,CS,TS}=Scene.debug(),im=new Image();im.src='art/'+DungeonArt.image;await im.decode();
    const atlas=document.createElement('canvas');atlas.width=im.width;atlas.height=im.height;const g=atlas.getContext('2d');g.drawImage(im,0,0);
    const samples=[];
    for(const [key,chunk] of m.chunks){const cx=key%1000,cy=Math.floor(key/1000);
      for(let ly=1;ly<CS-1;ly++)for(let lx=1;lx<CS-1;lx++){
        const x=cx*CS+lx,y=cy*CS+ly;if(m.dt[y*m.w+x]!==1)continue;
        const room=Dungeons.roomAt(m.layout,x,y),alt=room&&(room.cx+room.cy+m.f)%4===0,rc=DungeonArt.themes[m.r][(m.layout.authored?m.f===0&&y>=34&&y<=43:alt)?'alternate':'floor'];
        const actual=Array.from(chunk.getContext('2d').getImageData(lx*TS+21,ly*TS+21,1,1).data);
        const expected=Array.from(g.getImageData(rc[0]+(x*TS+21)%rc[2],rc[1]+(y*TS+21)%rc[3],1,1).data);
        samples.push({actual,expected});if(samples.length===8)return samples;
      }
    }
    return samples;
    });
    return samples.length;
  },{message:'Wait for eight rendered dungeon floor samples'}).toBe(8);
  for(const sample of samples)expect(sample.actual).toEqual(sample.expected);
}
async function assertPortalArt(f, target, r, direction) {
  const args={target,r,direction};
  if(await f.evaluate(({target,r})=>!!Scene.find(e=>e.id===target&&e.r===r)?.flight,args)){
    // Crossing or positioning can finish before the first frame paints this flight.
    await f.waitForFunction(({target,r})=>!!Scene.find(e=>e.id===target&&e.r===r)?.rendered,args,{timeout:5000});
    const facts=await f.evaluate(async({target,r})=>{
      const {map}=Scene.debug(),e=Scene.find(e=>e.id===target), {flight}=e;
      const wall=new Image();wall.src='art/dun/diagonal/'+r+'-wall.webp';await wall.decode();
      const clear=[-.6,0,.6].every(side=>DungeonProgress.validPosition(map.layout,DungeonDiagonal.arrival(flight,side),map.progress,Date.now(),true));
      return {width:wall.width,span:flight.span,clear,hit:!!e.rendered};
    },args);
    expect(facts).toMatchObject({span:1.52,clear:true,hit:true});
    expect(facts.width).toBeGreaterThan(100);
    return;
  }
  await f.waitForFunction(({target,r})=>Scene.find(e=>e.r===r&&(e.id===target||e.kind===target))?.obj?.source,args);
  if (target === 'stairs') {
    await f.waitForFunction(r=>Scene.find(e=>e.r===r&&e.kind==='stairs')?.obj?.surfaceFile,r);
    const artwork = await f.evaluate(r=>{
      const {obj} = Scene.find(e=>e.r===r&&e.kind==='stairs');
      return {file:obj.surfaceFile,width:obj.c.width,anchored:obj.ax>0&&obj.ax<obj.c.width/3};
    },r);
    expect(artwork.file).toBe('dun/entrances/'+r+'.webp');
    expect(artwork.width).toBeGreaterThanOrEqual(r===2 ? 300 : 420);
    expect(artwork.anchored).toBe(true);
    return;
  }
  if(await f.evaluate(({target,r})=>!!Scene.find(e=>e.r===r&&(e.id===target||e.kind===target))?.portal,args)){
    await f.waitForFunction(({target,r})=>Scene.find(e=>e.r===r&&(e.id===target||e.kind===target))?.obj?.expeditionFile,args);
    const facts=await f.evaluate(({target,r})=>{
      const e=Scene.find(e=>e.r===r&&(e.id===target||e.kind===target));
      const {map}=Scene.debug(),{portal,obj}=e;
      const expected='dun/expeditions/'+(portal.artRegion||r)+'-'+(portal.surface?portal.face:'link-'+(portal.artIndex||portal.index))+'.webp';
      return {
        paired:!!portal.pair&&['front','back'].includes(portal.face),
        art:obj.expeditionFile===expected&&(portal.surface||obj.expeditionStyle===portal.style&&obj.flip===(portal.face==='back')),
        aperture:obj.c.width>=150&&obj.c.height>=95&&obj.ax===obj.c.width/6,
        passable:!map.solid[e.y*map.w+e.x],
        clear:!map.solid[(e.y+1)*map.w+e.x]&&!map.solid[(e.y+2)*map.w+e.x]
      };
    },args);
    expect(facts).toEqual({paired:true,art:true,aperture:true,passable:true,clear:true});
    return;
  }
  const facts=await f.evaluate(async({target,r,direction})=>{
    const {map,TS,cam,zoom}=Scene.debug();
    const e=Scene.find(e=>e.r===r&&(e.id===target||e.kind===target));
    const {c,ax,ay,source,supported,faceSource,copingSource}=e.obj;
    const {f:file,r:rect}=ArchitectureArt.at['architecture_'+r+'_stairs_'+direction];
    const im=new Image();
    im.src='art/'+file;
    await im.decode();
    const [, ,width,height]=rect;
    const expected=document.createElement('canvas');
    expected.width=width;
    expected.height=height;
    const g=expected.getContext('2d');
    g.drawImage(im,...rect,0,0,width,height);
    const pixels=g.getImageData(0,0,width,height).data;
    const actual=source.getContext('2d').getImageData(0,0,source.width,source.height).data;
    const index=e.y*map.w+e.x;
    const down=direction==='down';
    const scale=Math.min((down?50:44)*3/width,(down?34:44)*3/height);
    const stage=document.querySelector('#stage').getBoundingClientRect();
    const tile=TS/3;
    const objectScale=e.objectScale||1;
    const left=stage.left+((e.fx+(e.ax||0))*tile+tile/2-ax*objectScale-cam.x)*zoom;
    const top=stage.top+((e.fy+(e.ay||0))*tile+tile-ay*objectScale-cam.y)*zoom;
    const right=left+c.width/3*objectScale*zoom;
    const bottom=top+c.height/3*objectScale*zoom;
    const coversPortal = node => {
      const b=node.getBoundingClientRect();
      return b.width>0&&b.height>0&&left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top;
    };
    const hudClear=left>=stage.left&&right<=stage.right&&top>=stage.top&&bottom<=stage.bottom
      &&![...document.querySelectorAll('#top,#minimap,#combat-bar,#movement-joystick')].some(coversPortal);
    const masonry=down||[['dungeon_face',faceSource],['dungeon_coping',copingSource]].every(([name,actual])=>{
      if(!actual)return false;const entry=ArchitectureArt.at['architecture_'+r+'_'+name],a=document.createElement('canvas');
      a.width=entry.r[2];a.height=entry.r[3];a.getContext('2d').drawImage(im,...entry.r,0,0,a.width,a.height);
      return a.toDataURL()===actual.toDataURL();
    });
    return {
      masonry,
      hudClear:down||hudClear,
      painted:source.width===width&&source.height===height&&pixels.every((value,i)=>actual[i]===value),
      size:(down?c.width===Math.round(width*scale)&&c.height===Math.round(height*scale):c.width===144&&c.height===144&&supported===true&&!!faceSource&&!!copingSource)
        && c.width>=TS*2 && c.height>=TS*1.5,
      anchored:ax===c.width/6&&ay===c.height/3,
      occupiesStructuralTile:e.solid===1&&map.occ.get(index)===e&&(down?!map.solid[index]:!!map.solid[index]
        &&e.side==='north'&&[-2,-1,0].every(dy=>[-1,0,1].every(dx=>map.solid[(e.y+dy)*map.w+e.x+dx]))
        &&[1,2].every(dy=>[-1,0,1].every(dx=>!map.solid[(e.y+dy)*map.w+e.x+dx])))
    };
  },args);
  expect(facts).toEqual({masonry:true,hudClear:true,painted:true,size:true,anchored:true,occupiesStructuralTile:true});
}
async function capturePortal(f, page, info, name) {
  await f.waitForFunction(()=>!Scene.debug().map.pending);
  // Scene takes 455 ms of animation time to fade in after entering.
  await f.waitForTimeout(525);
  await screenshot(page,info,name);
}
async function walk(f, goal, stats, adjacent=true, recovering=false, preserveDialogue) {
  if(stats.fixture&&typeof goal==='string'){
    await f.evaluate(id=>{
      const {map:m}=Scene.debug(),e=m.ents.find(e=>e.id===id);if(!e)return;
      for(const mon of m.ents)if(['mon','guard','keeper'].includes(mon.kind)){mon.agg=0;mon.wander=0;mon.tx=null;mon.fx=mon.x;mon.fy=mon.y;}
      const at=[[e.x-1,e.y],[e.x+1,e.y],[e.x,e.y-1],[e.x,e.y+1]].find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
      if(at)Scene.hop(...at);
    },goal);await f.waitForTimeout(450);
  }
  const recent=[];
  for(let guard=0;guard<700;guard++){
    if(stats.stopWhenGuideEnds&&await f.evaluate(()=>__bw.S.gd>=15))return;
    if(stats.solveVisibleFight)await dismiss(f);
    if(await visibleDialogue(f).isVisible()){
      if(await preserveDialogue?.())return;
      if(stats.onConversation)await stats.onConversation();
      await closeSheet(f);
    }
    if(await f.evaluate(()=>{
      const view=__bw.Combat?.snapshot(),target=view?.target,attack=view?.actions[0];
      const e=target&&Scene.find(e=>e.id===target.id);
      return !!(view?.active&&e?.combat?.phase==='chase'&&target.visible&&target.lineOfFire&&target.distance<=attack?.range);
    })){
      await win(f,stats);recent.length=0;continue;
    }
    if(await combat(f).or(f.locator('#fight:visible')).isVisible()){await win(f,stats);recent.length=0;continue;}
    const step=await f.evaluate(({goal,adjacent,fullSurfaceJourney})=>{
      const {map:m,world,P,movementClear}=Scene.debug(),start=P.y*m.w+P.x;
      const e=typeof goal==='string'?(m.ents.find(e=>e.id===goal&&!e.dead&&!e.dying)||m.ents.find(e=>e.id===goal)):null;
      if(typeof goal==='string'&&!e)return {missing:goal};
      const tx=e?e.x:goal[0],ty=e?e.y:goal[1],done=(x,y)=>adjacent?Math.abs(x-tx)+Math.abs(y-ty)===1&&movementClear(x,y,tx,ty):x===tx&&y===ty;
      if(done(P.x,P.y))return {done:true,e:e?{x:e.x,y:e.y,kind:e.kind,id:e.id}:null};
      function route(ignoreMonsters){
        const prev=new Int32Array(m.w*m.h).fill(-1),q=[start];prev[start]=start;let end=-1;
        for(let i=0;i<q.length;i++){
          const a=q[i],x=a%m.w,y=Math.floor(a/m.w);if(done(x,y)){end=a;break;}
          for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
            const X=x+dx,Y=y+dy,j=Y*m.w+X,occ=m.occ.get(j);
            if(X<0||Y<0||X>=m.w||Y>=m.h||m.solid[j]||prev[j]>=0||occ&&!(ignoreMonsters&&['mon','guard','keeper'].includes(occ.kind)))continue;
            if(!movementClear(x,y,X,Y))continue;
            if(m.layout?.diagonal&&!DungeonDiagonal.sameFloorStep(m.layout.flights,[x,y],[X,Y]))continue;
            prev[j]=a;q.push(j);
          }
        }
        if(end<0)return null;const path=[];for(let a=end;a!==start;a=prev[a])path.push([a%m.w,Math.floor(a/m.w)]);return path.reverse();
      }
      let path=route(false);
      const from=[P.x,P.y];
      if(!path){path=route(true);if(!path)return {blocked:{goal,at:from}};const mon=path.map(([x,y])=>m.occ.get(y*m.w+x)).find(Boolean);if(mon)return {fight:mon.id,first:path[0],from};}
      // A held joystick can follow the surface camera past the current viewport.
      // Batch the long guided walks while checking real collision and replanning.
      if(fullSurfaceJourney&&m===world)return {run:true,first:path[0],path:path.slice(0,14),from};
      let at=null;
      for(const pos of path.slice(0,7)){
        const [sx,sy]=Scene.projectGround(pos[0]+.5,pos[1]+.5);
        const box=document.querySelector('#stage').getBoundingClientRect();
        if(sx<28||sx>box.width-28||sy<115||sy>box.height-70)break;
        if(m.occ.has(pos[1]*m.w+pos[0]))break;
        if(!m.ents.some(e=>Math.hypot(e.fx+.5-(pos[0]+.5),e.fy+(e.big?-.2:.2)-(pos[1]+.5))<1.12))at=pos;
      }
      return {run:!!at,first:path[0],path:at?path.slice(0,path.findIndex(p=>p[0]===at[0]&&p[1]===at[1])+1):path.slice(0,1),from};
    },{goal,adjacent,fullSurfaceJourney:!!stats.fullSurfaceJourney});
    if(step.missing)throw Error('Missing destination '+step.missing);
    if(step.blocked)throw Error('Unreachable UI destination '+JSON.stringify(step.blocked));
    if(step.done)return step.e;
    if(step.fight&&!recovering){await engage(f,step.fight,stats,true);recent.length=0;continue;}
    recent.push(step.from.join(','));if(recent.length>8)recent.shift();
    const repeated=!stats.fixture&&recent.length===8&&new Set(recent).size<=3;
    if(repeated){
      stats.pathRecoveries=(stats.pathRecoveries||0)+1;
      recent.length=0;
      const nearby=recovering?null:await f.evaluate(goal=>{
        const {map,P}=Scene.debug(),distance=e=>Math.abs(e.x-P.x)+Math.abs(e.y-P.y);
        return map.ents.filter(e=>e.id!==goal&&!e.dead&&!e.dying&&!e.hidden&&['mon','guard','keeper'].includes(e.kind)&&distance(e)<=2)
          .sort((a,b)=>distance(a)-distance(b))[0]?.id;
      },goal);
      if(nearby){await engage(f,nearby,stats,true);continue;}
    }
    if(repeated||!step.run){
      await drivePath(f,[step.first],false);
    }else await drivePath(f,step.path,true);
    // Roaming creatures can step into a route and stop ground movement.
    // Replan from the actual position; the destination assertion above still
    // requires physically reaching the requested chamber or interaction.
    await f.waitForFunction(()=>!Scene.debug().P.path.length||!!__bw.F||!!__bw.SB,null,{timeout:12000});
    const actual=await f.evaluate(()=>Scene.pos());
    stats.steps+=Math.abs(actual[0]-step.from[0])+Math.abs(actual[1]-step.from[1]);
  }
  const diagnostic=await f.evaluate(goal=>{
    const {map,P}=Scene.debug(),F=__bw.F,e=typeof goal==='string'?map.ents.find(e=>e.id===goal):null;
    return {at:[P.x,P.y],goal,target:e?[e.x,e.y]:goal,
      nearby:map.ents.filter(e=>!e.dead&&!e.dying&&!e.hidden&&['mon','guard','keeper'].includes(e.kind)&&Math.abs(e.x-P.x)+Math.abs(e.y-P.y)<=3).map(e=>e.id),
      fight:F?{id:F.ent?.id,state:F.st,title:F.title}:null};
  },goal);
  throw Error('Too many walking steps: '+JSON.stringify(diagnostic));
}
// Enter the centre of the painted opening using the ordinary movement stick.
async function crossDoor(f,stairs,stats,beforeCross){
  const at=await f.evaluate(target=>{
    const e=Scene.find(e=>typeof target==='number'?e.kind==='stairs'&&e.r===target:e.id===target);
    if(!e)throw Error('Missing dungeon doorway '+target);
    return {x:e.x,y:e.y,to:e.kind==='stairs'?0:e.to,flight:e.flight};
  },stairs);
  const approach=at.flight?.landing||[at.x,at.y+1];
  if(stats.fixture)await f.evaluate(p=>{
    Scene.hop(...p.map(Math.round));
    const hero=Scene.debug().P;[hero.fx,hero.fy]=p;
  },approach);
  else await walk(f,approach.map(Math.round),stats,false);
  if(beforeCross)await beforeCross();
  const stick=f.locator('#movement-joystick');
  await expect(stick).toHaveAttribute('aria-disabled','false');
  const box=await stick.boundingBox(),page=typeof f.page==='function'?f.page():f;
  const heading=at.flight?at.flight.inward.map(n=>-n):[0,-1];
  const [sx,sy]=await f.evaluate(([x,y])=>Scene.projectHeading(x,y),heading);
  await page.mouse.move(box.x+box.width*(.5+.32*sx),box.y+box.height*(.5+.32*sy));
  await page.mouse.down();
  try{
    await f.waitForFunction(to=>(Scene.debug().map.dungeonFloor?Scene.debug().map.f:-1)===to,at.to,{timeout:5000});
  }finally{await page.mouse.up();}
  await expect(dialogueReply(f,'dtravel')).toHaveCount(0);
}

async function interact(f,id,stats,recovering=false,beforeClick){
  const coveredSides=new Set();
  for(let attempt=0;attempt<20;attempt++){
    const e=await walk(f,id,stats,true,recovering);
    if(await combat(f).or(f.locator('#fight:visible')).isVisible()){
      if(await f.evaluate(id=>__bw.F?.ent?.id===id,id))return e;
      await win(f,stats);continue;
    }
    if(beforeClick)await beforeClick();
    const plate=f.locator('.creature-plate[data-creature-id="'+id+'"]');
    const name=await f.evaluate(id=>Scene.find(e=>e.id===id)?.name,id);
    const context=f.locator('#world-contact');
    if(await plate.isVisible()){
      if(!await tapCreaturePlate(f,id))continue;
    }else if(name&&await context.isVisible()&&(await context.innerText()).endsWith(name)){
      const contact=context.filter({hasText:name});
      try{
        await contact.click({timeout:2000});
      }catch(error){
        if(await f.evaluate(()=>__bw.S.hp<=0))throw new Error('Dungeon traversal character died while reaching '+id,{cause:error});
        if(error.name!=='TimeoutError'||await contact.isVisible())throw error;
        // A live enemy can take over the contact between approach and tap.
        // Resolve the interruption and physically approach the same target again.
        continue;
      }
    }else{
      const camera=await f.evaluate(({x,y})=>{
        const {cam,zoom}=Scene.debug(),canvas=document.querySelector('#stage canvas.over'),rect=canvas.getBoundingClientRect();
        const [sx,sy]=Scene.projectGround(x+.5,y+.5),point=[rect.left+sx,rect.top+sy];
        return {open:document.elementFromPoint(...point)===canvas,from:Scene.pos()};
      },e);
      if(!camera.open){
        coveredSides.add(camera.from.join(','));
        const alternate=await f.evaluate(({e,blocked})=>{
          const {map}=Scene.debug();
          return [[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
            .find(([x,y])=>x>=0&&y>=0&&x<map.w&&y<map.h&&!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&!blocked.includes(x+','+y));
        },{e,blocked:[...coveredSides]});
        if(!alternate)throw Error('All visible approaches are covered for '+id);
        await walk(f,alternate,stats,false,recovering);
        continue;
      }
      await canvasClick(f,e.x,e.y);
    }
    await f.waitForTimeout(150);
    if(await combat(f).or(f.locator('#fight:visible')).isVisible()){
      if(await f.evaluate(id=>__bw.F?.ent?.id===id,id))return e;
      await win(f,stats);continue;
    }
    if(['mon','guard','keeper'].includes(e.kind)){
      if(await f.evaluate(id=>__bw.Combat?.snapshot().target?.id===id,id))return e;
      continue;
    }
    return e;
  }
  throw Error('Repeated ambushes prevented reaching '+id);
}
async function engage(f,id,stats,recovering=false){
  const defeated=()=>f.evaluate(id=>{
    const target=Scene.find(e=>e.id===id);
    if(target&&!target.dead&&!target.dying)return false;
    return __bw.DG?!!__bw.DP.current()?.kills[id]:target?.kind==='corpse'&&!!target.dead;
  },id);
  for(let fight=0;fight<12;fight++){
    if(await defeated())return;
    await interact(f,id,stats,recovering);
    if(await combat(f).or(f.locator('#fight:visible')).isVisible()||await f.evaluate(id=>__bw.Combat?.snapshot().target?.id===id,id))await win(f,stats);
  }
  expect(await defeated(),'the intended dungeon objective was defeated').toBe(true);
}


module.exports={visibleDialogue,registeredDialogue,dialogueReply,advanceDialogue,submitCombatQuery,openRequiredBasic,waitForRequiredBasic,dismiss,closeSheet,win,liveFight,tapCreaturePlate,canvasClick,assertTexture,assertPortalArt,capturePortal,walk,crossDoor,interact,engage};
