const {test,expect}=require('@playwright/test');
const {observeErrors}=require('./flow');
const {fixture,submit,next,begin:openAction}=require('./battle-risk');
const {openRequiredBasic}=require('./dungeon-helper');
const {registeredPage}=require('./menu-helpers');
const {registeredSpeech}=require('./first-day-helper');
async function begin(f,id){expect(await next(f)).toBe(true);await openAction(f,id);}
async function withEnemyRolls(f,rolls,execute){
  await f.evaluate(rolls=>{const saved={swing:Scene.FX.swing,random:Math.random,swings:0};window.battleBoundaryRolls=saved;Scene.FX.swing=function(from,to,...rest){const result=saved.swing.call(this,from,to,...rest);if(to==='me'){const roll=rolls[saved.swings++];Math.random=()=>roll??.99;}return result;};},rolls);
  try{await execute();return await f.evaluate(()=>battleBoundaryRolls.swings);}finally{await f.evaluate(()=>{Scene.FX.swing=battleBoundaryRolls.swing;Math.random=battleBoundaryRolls.random;delete window.battleBoundaryRolls;});}
}
async function approachTownContact(frame,kind,{pause=false}={}){
  await frame.evaluate(({kind,pause})=>{
    const contact=Scene.find(actor=>actor.kind===kind&&actor.r===1);
    if(!contact)throw Error('Missing Tallyport '+kind);
    const {map,movementClear}=Scene.debug();
    const at=[[contact.x-1,contact.y],[contact.x+1,contact.y],[contact.x,contact.y-1],[contact.x,contact.y+1]]
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&map.t[y*map.w+x]!==4&&
        movementClear(x,y,contact.x,contact.y));
    if(!at)throw Error('No reachable approach to '+kind);
    Scene.hop(...at);
    if(pause)Scene.pause();
  },{kind,pause});
}

const resources=frame=>frame.evaluate(()=>{
  const {hp,meat,tonics,gold,mana}=__bw.S;
  return {hp,meat,tonics,gold,mana};
});

test('battle boundaries · paused pursuit cannot refill health through walking or recovery menus',async({page})=>{
  const f=await fixture(page,'warrior',true);
  await approachTownContact(f,'tavern',{pause:true});
  const clock=await f.evaluate(()=>{
    const s=__bw.S;
    s.hp=20;s.meat=1;s.mv=4;
    // Ensure the tavern would be affordable if the pursuit were absent.
    s.gold=Math.max(s.gold,4);
    __bw.HOST.interact(Scene.find(actor=>actor.kind==='tavern'&&actor.r===1));
    Scene.pause();
    return Scene.tacticalTime();
  });
  const rest=registeredPage(f,'services.town').getByRole('button',{name:/^A meal and a bed/});
  await expect(rest).toBeEnabled();
  expect(await f.evaluate(()=>__bw.Combat.active())).toBe(true);
  const before=await resources(f);
  await f.evaluate(()=>{
    __bw.HOST.moved(...Scene.pos(),false,false);
    __bw.ACT.eat({k:'meat'});
    __bw.ACT.tonic();
  });
  await rest.click();
  await expect(f.locator('#toast')).toContainText('That service is unavailable.');
  await f.evaluate(()=>__bw.beginSkillWork('recover'));
  expect(await f.evaluate(()=>({
    active:__bw.Combat.active(),query:!!__bw.Q,clock:Scene.tacticalTime(),
  }))).toEqual({active:true,query:false,clock});
  expect(await resources(f)).toEqual(before);
});
// Feint's removed evasion becomes a learned, bounded interruption at capped aim.
test('battle boundaries · a learned interruption delays a live attack at capped outgoing accuracy',async({page})=>{
  const f=await fixture(page);
  const before=await f.evaluate(()=>{const s=__bw.S,e=battleRiskTarget;s.sk.swords=100;s.progression.xp=CharacterLevels.table[49].totalXp;Progression.normalize(s);Techniques.teach(s,4);if(!__bw.Combat.equip('swords.pommel-strike',0).ok)throw Error('Equip failed');e.combat.hp=e.combat.max=10000;Scene.combatEngage(e);e.combat.windup=1;return {hp:s.hp,stamina:s.stamina};});
  await begin(f,'swords.pommel-strike');await submit(f);expect(await f.evaluate(()=>__bw.S.hp)).toBe(before.hp);expect(await f.evaluate(()=>battleRiskTarget.combat.windup)).toBe(0);expect(await f.evaluate(()=>battleRiskTarget.combat.controlImmune)).toBeGreaterThan(0);expect(await f.evaluate(()=>__bw.S.stamina)).toBeLessThan(before.stamina);
  await withEnemyRolls(f,[.01],()=>f.waitForFunction(hp=>__bw.S.hp<hp,before.hp));expect(await f.evaluate(()=>__bw.S.hp)).toBeLessThan(before.hp);
});
// Study's removed universal preparation becomes an equipped, consumed exposure.
test('battle boundaries · exposure increases actual next-attack damage and is consumed',async({page})=>{
  const f=await fixture(page);await f.evaluate(()=>{const s=__bw.S;s.sk.swords=100;s.progression.xp=CharacterLevels.table[49].totalXp;Progression.normalize(s);Techniques.teach(s,2);__bw.Combat.equip('swords.guard-break',0);battleRiskTarget.combat.hp=battleRiskTarget.combat.max=10000;});
  const hp=await f.evaluate(()=>battleRiskTarget.combat.hp);
  await begin(f,'basic.swords');
  await f.evaluate(()=>{
    const combat=__bw.Combat,resolve=combat.resolve;
    window.restoreExposureFixture=()=>{
      combat.resolve=resolve;
      Scene.resume();
      delete window.restoreExposureFixture;
    };
    combat.resolve=function(fight,result){
      const settled=resolve.call(this,fight,result);
      if(fight.ent===battleRiskTarget&&fight.actionId==='basic.swords'&&fight.committed){
        combat.resolve=resolve;
        // Hold the next automatic decision while the harness inspects the real Stop control.
        Scene.pause();
      }
      return settled;
    };
  });
  const active=f.locator('#combat-bar [data-id="basic.swords"]');
  let ordinary;
  try{
    await submit(f);
    ordinary=hp-await f.evaluate(()=>battleRiskTarget.combat.hp);
    expect(ordinary).toBeGreaterThan(0);
    expect(await f.evaluate(()=>__bw.Combat.snapshot().sequence)).toMatchObject({repeating:true,pending:false});
    await expect(active).toHaveAttribute('aria-pressed','true');
    // The changing countdown must leave the button in charge of the entire press.
    await expect(active.locator('.action-meta')).toHaveCSS('pointer-events','none');
    await active.evaluate(button=>button.addEventListener('pointerdown',()=>Scene.resume(),{once:true}));
    await active.click();
    await expect(active).toHaveAttribute('aria-pressed','false');
    expect(await f.evaluate(()=>__bw.Combat.snapshot().sequence)).toMatchObject({repeating:false,pending:false});
  }finally{
    await f.evaluate(()=>window.restoreExposureFixture());
  }
  await begin(f,'swords.guard-break');await submit(f);
  expect(await next(f)).toBe(true);
  const attack=f.locator('#combat-bar [data-id="basic.swords"]');
  await expect(attack).toHaveAttribute('aria-disabled','false');
  const before=await f.evaluate(()=>{
    const {exposed,hp}=battleRiskTarget.combat;
    window.battleBoundaryAttackRandom=Math.random;Math.random=()=>.01;
    return {exposed,hp,pips:__bw.Combat.snapshot().sequence.pips};
  });
  try{
    if(before.pips>0)await attack.click();
    else{
      await openRequiredBasic(f,attack);
      await submit(f);
    }
  }
  finally{await f.evaluate(()=>{Math.random=window.battleBoundaryAttackRandom;delete window.battleBoundaryAttackRandom;});}
  expect(before.exposed).toBeGreaterThan(0);
  const after=await f.evaluate(()=>({hp:battleRiskTarget.combat.hp,exposed:battleRiskTarget.combat.exposed,pips:__bw.Combat.snapshot().sequence.pips}));
  expect(after.exposed).toBe(0);
  if(before.pips>0)expect(after.pips).toBe(before.pips-1);
  expect(before.hp-after.hp).toBeGreaterThan(ordinary);
});
test('battle boundaries · a clean lift keeps a neutral foe and theft and duels own their prompts',async({page})=>{
  const errors=observeErrors(page),f=await fixture(page,'thief',false,false,'b104');
  const before=await f.evaluate(()=>{
    battleRiskTarget.unseen=true;
    return {hp:__bw.S.hp,steals:__bw.S.stats.steals,kills:__bw.S.stats.kills};
  });
  const combat=registeredPage(f,'combat'),details=registeredPage(f,'combat.details');
  await begin(f,'steal');
  expect(await f.evaluate(()=>__bw.F.act)).toBe('steal');
  await submit(f);
  await expect(details.getByRole('heading',{name:'Last action',exact:true})).toBeVisible();
  await expect(details).toContainText('Clean lift');
  await details.getByRole('button',{name:'Continue',exact:true}).click();

  expect(await f.evaluate(()=>({
    hp:__bw.S.hp,steals:__bw.S.stats.steals,kills:__bw.S.stats.kills,
    engaged:!!battleRiskTarget.engaged,emptied:!!battleRiskTarget.pocketsEmpty,
  }))).toEqual({...before,steals:before.steals+1,engaged:false,emptied:true});
  expect(await f.evaluate(()=>__bw.Combat.descriptor('steal').reason)).toBe('Pockets are empty.');
  expect(await f.evaluate(()=>__bw.Combat.begin('steal'))).toBe(false);
  expect(await f.evaluate(()=>__bw.F)).toBeNull();

  await approachTownContact(f,'rival');
  await f.evaluate(()=>__bw.HOST.interact(Scene.find(e=>e.kind==='rival'&&e.r===1)));
  await registeredSpeech(f).getByRole('button',{name:'Duel',exact:true}).click();
  const wager=await f.evaluate(()=>({
    act:__bw.F?.act,gold:__bw.S.gold,payout:Math.round(__bw.S.rival[1].gold/2),
  }));
  expect(wager.act).toBe('duel');
  await expect(combat.getByRole('button',{name:'Answer',exact:true})).toBeVisible();
  await submit(f);
  await expect(details).toContainText('Duel won');
  const paid=await f.evaluate(()=>__bw.S.gold)-wager.gold;
  expect(paid).toBeGreaterThanOrEqual(wager.payout);
  await expect(details).toContainText('+'+paid+' gold');
  expect(errors).toEqual([]);
});
for(const choice of ['purse','prize'])test('battle boundaries · registered rival theft can settle the '+choice,async({page})=>{
  const errors=observeErrors(page),f=await fixture(page,'thief');
  await approachTownContact(f,'rival');
  const before=await f.evaluate(()=>{
    const actor=Scene.find(e=>e.kind==='rival'&&e.r===1);
    actor.unseen=true;
    actor.alert=0;
    __bw.HOST.interact(actor);
    const offer=__bw.S.rival[1];
    return {gold:__bw.S.gold,steals:__bw.S.stats.steals,purse:offer.gold,prize:offer.item.id};
  });
  const dialogue=registeredPage(f,'town.rivals'),combat=registeredPage(f,'combat');
  await dialogue.getByRole('button',{name:/^Steal from /}).click();
  await expect(f.locator('#registered-menu [data-menu-page="town.rivals"]')).toHaveCount(0);
  await expect(combat.getByRole('button',{name:'Steal',exact:true})).toBeVisible();
  expect(await f.evaluate(()=>({kind:__bw.F.kind,act:__bw.F.act}))).toEqual({kind:'rival',act:'steal'});
  await combat.getByRole('button',{name:choice==='purse'?/^Purse · easier$/:/ · −15 effective skill$/}).click();
  expect(await f.evaluate(()=>__bw.F.prize)).toBe(choice);
  await submit(f);
  const details=registeredPage(f,'combat.details');
  await expect(details).toContainText(choice==='purse'?'Purse lifted':'Prize lifted');
  const after=await f.evaluate(prize=>({
    gold:__bw.S.gold,steals:__bw.S.stats.steals,taken:__bw.S.rival[1].taken,
    hasPrize:__bw.S.inv.some(item=>item.id===prize),
  }),before.prize);
  expect(after).toMatchObject({steals:before.steals+1,taken:true,hasPrize:choice==='prize'});
  const paid=after.gold-before.gold;
  expect(paid).toBeGreaterThanOrEqual(choice==='purse'?before.purse:Math.round(before.purse/2));
  await expect(details).toContainText('+'+paid+' gold');
  expect(errors).toEqual([]);
});

test('battle boundaries · cancelling a rare spell grants no protection and consumes no scroll or mana',async({page})=>{
  const errors=observeErrors(page),f=await fixture(page,'mage');await f.evaluate(()=>{const s=__bw.S;s.sk.magery=95;s.progression.xp=CharacterLevels.table[41].totalXp;Progression.normalize(s);Techniques.learn(s,'magery.unwrite');__bw.Combat.equip('magery.unwrite',0);s.mana=0;s.prepared=1;Scene.combatEngage(battleRiskTarget);});await begin(f,'magery.unwrite');expect(await f.evaluate(()=>__bw.F.kc)).toBe(3);
  const paused=await f.evaluate(()=>({mana:__bw.S.mana,prepared:__bw.S.prepared,hp:__bw.S.hp,immune:battleRiskTarget.combat.controlImmune,windup:battleRiskTarget.combat.windup,cooldown:battleRiskTarget.combat.cooldown,clock:Scene.tacticalTime()}));await f.waitForTimeout(300);expect(await f.evaluate(()=>({mana:__bw.S.mana,prepared:__bw.S.prepared,hp:__bw.S.hp,immune:battleRiskTarget.combat.controlImmune,windup:battleRiskTarget.combat.windup,cooldown:battleRiskTarget.combat.cooldown,clock:Scene.tacticalTime()}))).toEqual(paused);
  expect(await f.evaluate(()=>{__bw.Combat.cancel();return {mana:__bw.S.mana,prepared:__bw.S.prepared,hp:__bw.S.hp,immune:battleRiskTarget.combat.controlImmune,active:__bw.Combat.active()};})).toEqual({mana:paused.mana,prepared:paused.prepared,hp:paused.hp,immune:0,active:true});const swings=await withEnemyRolls(f,[.01],()=>f.waitForFunction(hp=>__bw.S.hp<hp,paused.hp));
  // The unprotected low roll is the Wharf Rat's fixed damage floor.
  const hit=await f.evaluate(()=>{
    const {key,low,magic}=battleRiskTarget.combat.config.opponent.combat;
    return {profile:key,low,magic,hp:__bw.S.hp};
  });
  expect(hit).toEqual({profile:'b101@1',low:10,magic:false,hp:paused.hp-10});
  expect(swings).toBe(1);expect(errors).toEqual([]);
});
test('battle boundaries · Siphon drains once on a live hit and never on a miss',async({page})=>{
  const errors=observeErrors(page),f=await fixture(page,'mage');const hp=await f.evaluate(()=>{Scene.pause();const e=battleRiskTarget;e.combat.config.drole='caster';e.combat.profile=LiveCombat.profile({role:'caster',name:e.name,circle:1});__bw.S.mana=18;Scene.combatEngage(e);e.combat.round=1;e.combat.cooldown=0;e.combat.windup=.01;return __bw.S.hp;});
  const missed=await withEnemyRolls(f,[.99],async()=>{await f.evaluate(()=>Scene.resume());await f.waitForFunction(()=>battleRiskTarget.combat.round===2);});expect(missed).toBe(1);expect(await f.evaluate(()=>__bw.S.mana)).toBe(18);expect(await f.evaluate(()=>__bw.S.hp)).toBe(hp);
  await f.evaluate(()=>Scene.pause());const hits=await withEnemyRolls(f,[.01],async()=>{await f.evaluate(()=>{battleRiskTarget.combat.round=1;battleRiskTarget.combat.windup=.01;Scene.resume();});await f.waitForFunction(()=>battleRiskTarget.combat.round===2);});expect(hits).toBe(1);expect(await f.evaluate(()=>__bw.S.mana)).toBe(14);expect(await f.evaluate(()=>__bw.S.hp)).toBeLessThan(hp);expect(errors).toEqual([]);
});
test('battle boundaries · chase expires beyond visible scene range outside town safety',async({page})=>{
  const errors=observeErrors(page),f=await fixture(page,'warrior',true);const initial=await f.evaluate(()=>{const e=battleRiskTarget,{map}=Scene.debug(),tiles=Array.from({length:81*81},(_,i)=>[e.x+i%81-40,e.y+Math.floor(i/81)-40]);const at=tiles.find(([x,y])=>{const i=y*map.w+x;return x>0&&y>0&&x<map.w-1&&y<map.h-1&&Math.hypot(x-e.fx,y-e.fy)>28&&map.reg[i]===e.r&&!map.solid[i]&&!map.occ.has(i)&&map.t[i]!==4&&!Geography.inTown(x,y);});if(!at)throw Error('No distant wilderness tile');Scene.hop(...at);e.combat.lost=3;e.combat.awareness=4;e.combat.hp=e.combat.max-5;e.combat.queries=2;return {at,hp:__bw.S.hp,phase:e.combat.phase,awareness:e.combat.awareness};});expect(initial.phase).toBe('chase');expect(initial.awareness).toBe(4);await expect.poll(()=>f.evaluate(()=>battleRiskTarget.combat.phase)).not.toBe('chase');expect(await f.evaluate(()=>({hp:battleRiskTarget.combat.hp,max:battleRiskTarget.combat.max,queries:battleRiskTarget.combat.queries,awareness:battleRiskTarget.combat.awareness}))).toEqual(await f.evaluate(()=>({hp:battleRiskTarget.combat.max,max:battleRiskTarget.combat.max,queries:0,awareness:0})));expect(await f.evaluate(()=>__bw.Combat.active())).toBe(false);expect(await f.evaluate(()=>battleRiskTarget.chase)).toBe(0);expect(await f.evaluate(()=>({at:Scene.pos(),engaged:battleRiskTarget.engaged,lastSeen:battleRiskTarget.lastSeen}))).toEqual({at:initial.at,engaged:false,lastSeen:null});expect(await f.evaluate(()=>__bw.S.hp)).toBe(initial.hp);expect(errors).toEqual([]);
});
