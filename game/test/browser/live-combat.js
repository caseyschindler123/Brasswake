const {test,expect}=require('@playwright/test');
const {collectSatchel}=require('./satchel-helper');
const {observeErrors,screenshot,waitForWorldRequests}=require('./flow');
const {openRequiredBasic}=require('./dungeon-helper');
const {openSettings, sessionAction, sessionPage, backSession}=require('./session-ui');
const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage}=require('./menu-helpers');
async function open(page){await page.goto('/__dev/game?visual_test=1');await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError,null,{timeout:45000});expect(await page.evaluate(()=>document.documentElement.dataset.devError)).toBeUndefined();}
async function reloadThroughSaveCode(page, press=(button,options)=>button.click(options)) {
  await openSettings(page);
  await press(sessionAction(page,'saves'));
  await press(sessionAction(page,'backup'));
  await press(sessionAction(page,'copyPage'));
  const code=await sessionPage(page,'settings.saves.code').getByRole('textbox',{name:'Save code'}).inputValue();
  await backSession(page);
  await backSession(page);
  await press(sessionAction(page,'import'));
  await sessionPage(page,'settings.saves.import').getByRole('textbox',{name:'Save code'}).fill(code);
  await press(sessionAction(page,'load'),{noWaitAfter:true});
}
async function ready(page,id){await page.waitForFunction(id=>__bw.Combat.descriptor(id).ready,id,{timeout:15000});}
async function run(page,sql){await page.locator('[data-menu-page="combat"] textarea').fill(sql);await page.locator('[data-menu-page="combat"] [data-menu-action="combat.submit"]').click();await page.waitForTimeout(350);}

test('Grey Wolf keeps its footing and interaction bounds across native diagonal poses',async({page},info)=>{
  test.setTimeout(90000);
  const errors=observeErrors(page);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await open(page);
  await page.evaluate(()=>Dev.teleport({region:4,dungeon:0}));
  await page.waitForFunction(()=>Scene.debug().viewSettled &&
    Scene.ents().some(e=>e.inst?.art==='b403' && e.spr?.native && e.rendered));
  const proof=await page.evaluate(async()=>{
    Scene.pause();
    const {P,draw}=Scene.debug();
    const enemies=Scene.ents().filter(e=>e.inst?.art==='b403');
    const wolf=enemies.find(e=>e.spr?.native && e.rendered);
    for(const other of enemies)if(other!==wolf)other.hidden=true;
    Object.assign(wolf,{fx:P.fx+2.4,fy:P.fy+1,dir:'l',tx:P.fx+3,ty:P.fy+1,wd:.24,chase:0});
    const native=wolf.spr.native;
    const image=NativeCreatureView.frame;
    const seen=[];
    NativeCreatureView.frame=(entry,direction,index,now)=>{
      const frame=image(entry,direction,index,now);
      if(entry===native && frame)seen.push([direction,index,frame.originX,frame.originY]);
      return frame;
    };
    try{
      const end=performance.now()+10000;
      do{
        draw();
        if(seen.length)break;
        await new Promise(resolve=>setTimeout(resolve,20));
      }while(performance.now()<end);
      seen.length=0;
      const bounds=[];
      for(const direction of NativeCreatureView.keys){
        Object.assign(wolf,{dir:direction,tx:P.fx+3,ty:P.fy+1,chase:0});
        draw();
        const moving=wolf.rendered;
        wolf.tx=wolf.ty=null;
        wolf.chase=1;
        wolf.combat={...wolf.combat,profile:{windup:.6,magic:false},windupTotal:.6,windup:.01,striking:0};
        draw();
        const windup=wolf.rendered;
        wolf.combat.windup=0;
        wolf.combat.striking=.34;
        draw();
        bounds.push({moving,windup,bite:wolf.rendered});
      }
      return {seen,anchor:native.anchor,bounds,slope:Scene.projectHeading(1,0)[1]};
    }finally{NativeCreatureView.frame=image;}
  });
  expect(proof.slope).toBeGreaterThan(.4);
  const bearings=['dl','l','ul','b','ur','s','dr','f'];
  expect(proof.seen.map(frame=>frame[0])).toEqual(bearings.flatMap(key=>[key,key,key]));
  expect(proof.seen.filter((_,i)=>i%3===1).map(frame=>frame[1])).toEqual(bearings.map(()=>11));
  expect(proof.seen.filter((_,i)=>i%3===2).map(frame=>frame[1])).toEqual(bearings.map(()=>12));
  for(const frame of proof.seen)expect(frame.slice(2)).toEqual(proof.anchor);
  for(const {moving,windup,bite} of proof.bounds){
    expect(moving).toEqual(windup);
    expect(bite).toEqual(windup);
  }
  await screenshot(page,info,'grey-wolf-native-bite');
  expect(errors).toEqual([]);
});

test('a Roost drake telegraphs, takes SQL attacks and leaves one saved ordinary reward',async({page},info)=>{
  test.setTimeout(120000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await open(page);
  const setup=await page.evaluate(()=>{
    Dev.skills({swords:95,tactics:80});
    Dev.attributes({str:90,dex:70,int:30});
    Dev.resources({hp:Progression.maxHp(__bw.S),stamina:Progression.maxStamina(__bw.S)});
    Dev.grant({weapon:'swords',tier:8,rarity:'legendary'});
    Dev.grant({slot:'armor',tier:8,rarity:'legendary'});
    const {world}=Scene.debug();
    const e=world.ents.find(e=>e.terr?.camp==='L5a'&&e.species==='cinder-drake');
    const at=(x,y)=>y*world.w+x;
    const stand=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>
      !world.solid[at(x,y)]&&!world.occ.has(at(x,y))&&world.seen[at(x,y)]);
    for(const enemy of world.ents)if(enemy.kind==='mon')enemy.agg=enemy.wander=0;
    Dev.teleport({region:5,x:stand[0],y:stand[1]});
    const c=__bw.Combat.enemy(e);
    return {id:e.id,key:e.lifeKey,profile:c.config.opponent};
  });
  expect(setup.profile).toMatchObject({trainingDifficulty:73,sql:6,special:false,pattern:'breath'});
  const plate=page.locator(`.creature-plate[data-creature-id="${setup.id}"]`);
  await expect(plate).toBeVisible();
  await plate.click();
  await page.evaluate(id=>{
    const e=Scene.find(e=>e.id===id);
    LiveCombat.engage(e.combat);
  },setup.id);
  await page.waitForFunction(id=>Scene.find(e=>e.id===id)?.combat?.windup>0,setup.id);
  await expect(plate).toHaveAttribute('aria-description', /preparing an attack/);
  await expect(plate.locator('.creature-name')).toHaveAttribute('data-mark','!');
  expect(await page.locator('.creature-plate').evaluateAll(plates=>{
    const tiles=plates.map(plate=>plate.getBoundingClientRect());
    return tiles.some((a,i)=>tiles.slice(i+1).some(b=>
      a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top));
  })).toBe(false);
  await expect(page.locator('#combat-target')).toContainText('Cinder Drake');
  await expect(page.locator('#combat-target')).not.toContainText(/step out|draws a breath/i);
  await screenshot(page,info,'drake-breath');
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.swords"]'));
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeVisible();
  expect(await page.evaluate(()=>__bw.F.definition.target)).toBe('enemy');
  const stats={queries:0};
  await require('./dungeon-helper').win(page,stats);
  expect(stats.queries).toBeGreaterThan(0);
  const saved=await page.evaluate(({key,id})=>{
    const s=__bw.S, e=Scene.find(e=>e.id===id);
    const life=s.combatLives[key];
    return {dead:!!e?.dead,cooldown:life.respawnAt>Date.now(),generation:life.generation,
      matching:Object.keys(s.combatLives).filter(item=>item===key).length,leader:!!s.lairday?.L5a};
  },setup);
  expect(saved).toEqual({dead:true,cooldown:true,generation:0,matching:1,leader:false});
  const previousState=await page.evaluateHandle(()=>__bw.S);
  await reloadThroughSaveCode(page);
  // The old scene can still contain the corpse until import replaces the world.
  await require('./intro-helper').waitForSavedCharacter(page);
  const replaced=await page.evaluate(previous=>__bw.S!==previous,previousState);
  await previousState.dispose();
  expect(replaced,'Load replaces the active character state').toBe(true);
  await page.waitForFunction(key=>Scene.find(e=>e.bodyKey===key+':0')?.spr?.registered,setup.key);
  const restored=await page.evaluate(key=>{
    const corpse=Scene.find(e=>e.bodyKey===key+':0');
    return {kind:corpse?.kind,identity:corpse?.inst.art,live:!!Scene.find(e=>e.kind==='mon'&&e.lifeKey===key),
      empty:!corpse?.loot.gold&&!corpse?.loot.hide&&!(corpse?.loot.items?.length),
      respawnAt:__bw.S.combatLives[key].respawnAt};
  },setup.key);
  expect(restored).toEqual({kind:'corpse',identity:'cinder-drake',live:false,empty:true,respawnAt:expect.any(Number)});
  expect(restored.respawnAt).toBeGreaterThan(Date.now());
  expect(errors).toEqual([]);
});

test('Tallyport creature wind-up leaves the measured ground free of targeting overlays',async({page})=>{
  const errors=observeErrors(page);
  await open(page);
  const stage=await page.evaluate(()=>{
    const [,x,y,w,h]=TallyportPlan.roads.find(road=>road[0]==='Town square');
    const {world,movementTile}=Scene.debug();
    const dry=(x,y)=>{
      const i=y*world.w+x;
      return world.t[i]===3&&world.townPublic[i]===1&&!movementTile(x,y);
    };
    const tiles=[];
    for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)if(dry(col,row))tiles.push([col,row]);
    const distance=([a,b])=>Math.hypot(a-(x+11),b-(y+4));
    const at=tiles.sort((a,b)=>distance(a)-distance(b))[0];
    if(!at)throw Error('No available paved ground in the measured Town square');
    const onDrySquare=dry(...at);
    Scene.hop(...at);
    return {at,onDrySquare};
  });
  expect(stage.onDrySquare).toBeTruthy();
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  expect(await page.evaluate(()=>Scene.pos())).toEqual(stage.at);
  const proof=await page.evaluate(()=>{
    const [id]=Dev.spawn({monster:'b104'}),enemy=Scene.find(e=>e.id===id);
    const combat=__bw.Combat.enemy(enemy),shape=LiveCombat.cone('breath');
    const {draw}=Scene.debug(),canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
    const original=g.arc,actual=[];
    enemy.chase=1;
    enemy.combat={...combat,windup:1,aim:[enemy.fx+1,enemy.fy],
      config:{...combat.config,opponent:{...combat.config.opponent,pattern:'breath'}}};
    // The same rules still have a cone, but its geometry is never painted during wind-up.
    g.arc=function(x,y,r,a,b,...rest){
      if(Math.abs(r-16*shape.range)<.001&&Math.abs(b-a-2*shape.angle)<.001){
        actual.push([x,y]);
      }
      return original.call(this,x,y,r,a,b,...rest);
    };
    try{draw();}finally{g.arc=original;enemy.chase=0;enemy.combat=combat;}
    return {drawn:!!enemy.rendered,actual};
  });
  expect(proof).toEqual({drawn:true,actual:[]});
  expect(errors).toEqual([]);
});

test('a mage sidesteps a native shot and spends one earned countercast',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const setup=await page.evaluate(()=>{
    Dev.skills({magery:80});
    Dev.grant({weapon:'magery'});
    const {map}=Scene.debug();
    const town=Scene.towns()[1];
    const open=(x,y)=>{
      const i=y*map.w+x;
      return map.reg[i]===1&&map.seen[i]&&!map.solid[i]&&map.t[i]!==4&&!map.occ.has(i);
    };
    let at;
    for(let y=town[1]-35;!at&&y<town[1]+35;y++){
      for(let x=town[0]-35;x<town[0]+31;x++){
        if(Geography.inTown(x,y))continue;
        if([0,1,2,3].every(dx=>[0,1,2].every(dy=>open(x+dx,y+dy)))){at=[x,y];break;}
      }
    }
    if(!at)throw Error('No dry range and sidestep lane for the countercast test');
    for(const e of map.ents)if(e.kind==='mon')e.agg=e.wander=0;
    Scene.hop(...at);
    const [id]=Dev.spawn({monster:'b104'});
    const e=Scene.find(candidate=>candidate.id===id);
    Scene.hallMove(e,at[0]+3,at[1]);
    e.agg=e.wander=0;
    __bw.Combat.selectTarget(e);
    Scene.combatEngage(e);
    // Keep the encounter visible after the first cast even if the hit would
    // ordinarily defeat this low-tier imp and open the corpse immediately.
    e.combat.hp=e.combat.max=250;
    const action=__bw.Combat.descriptor('basic.magery');
    return {id,at,normalMana:action.mana,opening:action.countercast};
  });
  expect(setup.opening).toBe(false);
  await page.waitForFunction(id=>Scene.find(e=>e.id===id)?.combat?.windup>0,setup.id);
  await page.keyboard.down('ArrowDown');
  try{
    await page.waitForFunction(y=>Scene.debug().P.fy-y>=1,setup.at[1]);
  }finally{await page.keyboard.up('ArrowDown');}
  await page.waitForFunction(()=>__bw.Combat.descriptor('basic.magery').countercast);
  await expect(page.locator('#combat-bar [data-id="basic.magery"]')).toHaveAccessibleName(/Countercast ready/);
  expect(await page.evaluate(()=>__bw.Combat.descriptor('basic.magery').mana)).toBe(Math.max(1,setup.normalMana-2));
  await screenshot(page,info,'countercast-opening');
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.magery"]'));
  const before=await page.evaluate(()=>({sql:__bw.F.task.sql,mana:__bw.S.mana}));
  await page.locator('[data-menu-page="combat"] textarea').fill(before.sql);
  await page.locator('[data-menu-page="combat"] [data-menu-action="combat.submit"]').click();
  await page.waitForFunction(()=>__bw.F?.st==='after');
  const committed=await page.evaluate(id=>({
    powered:__bw.F?.countercast>0,
    opening:Scene.find(e=>e.id===id)?.combat?.evasiveOpening,
    mana:__bw.S.mana, paid:__bw.F.manaSpent, recovered:__bw.F.counterMana??0
  }),setup.id);
  expect(committed).toMatchObject({powered:true,opening:0,paid:Math.max(1,setup.normalMana-2)});
  expect(committed.mana).toBe(before.mana-committed.paid+committed.recovered);
  expect(errors).toEqual([]);
});

test('a warrior braces a shield against a visible physical windup',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  await page.evaluate(()=>{
    Dev.skills({swords:55,parrying:35});
    Dev.grant({weapon:'swords'});
    Dev.grant({slot:'shield',rarity:'uncommon'});
    const wild=Scene.ents().find(e=>e.kind==='mon'&&e.r===1&&!Geography.inTown(e.x,e.y));
    const at=Scene.safePosition([wild.x,wild.y+2],1);
    Dev.teleport({region:1,x:at[0],y:at[1]});
    for(const e of Scene.ents())if(e.kind==='mon')e.agg=e.wander=0;
    const [id]=Dev.spawn({monster:'b101'});
    const rat=Scene.find(e=>e.id===id);
    __bw.Combat.selectTarget(rat);
    Scene.combatEngage(rat);
  });
  const brace=page.locator('#combat-context [data-id=brace]');
  await expect(brace).toContainText('Brace Shield');
  await brace.click();
  await expect(brace).toHaveAttribute('aria-disabled','true');
  expect(await page.evaluate(()=>({
    queued:__bw.Combat.descriptor('brace').remaining>0,
    sql:!!__bw.F,
    paid:__bw.S.stamina<Progression.maxStamina(__bw.S)
  }))).toEqual({queued:true,sql:false,paid:true});
  await screenshot(page,info,'shield-brace');
  expect(errors).toEqual([]);
});

test('one press runs into melee range and manual movement cancels an approach',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const setup=await page.evaluate(()=>{
    Dev.grant({weapon:'swords'});
    const {map:m}=Scene.debug(),origin=Scene.pos();
    let lane;
    for(let dy=-10;dy<=10&&!lane;dy++)for(let dx=-10;dx<=10&&!lane;dx++){
      const x=origin[0]+dx,y=origin[1]+dy;
      if([-1,0,1,2,3,4].every(i=>{
        const cell=y*m.w+x+i;
        return m.seen[cell]&&!m.solid[cell]&&!m.occ.has(cell)&&m.t[cell]!==4;
      }))lane=[x,y];
    }
    if(!lane)throw Error('No clear surface approach lane');
    Scene.hop(...lane);
    const [id]=Dev.spawn({monster:'b104'});
    const target=Scene.find(e=>e.id===id);
    Scene.hallMove(target,lane[0]+4,lane[1]);
    target.home=[target.x,target.y];
    target.wander=target.agg=0;
    return {id,lane};
  });
  const creature=page.locator(`.creature-plate[data-creature-id="${setup.id}"]`);
  await expect(creature).toBeVisible();
  await creature.click();
  const attack=page.locator('#combat-bar [data-id="basic.swords"]');
  await expect(attack).toHaveAttribute('aria-disabled','false');
  await attack.click();
  await expect(page.locator('#combat-target')).toContainText('Running into range');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(()=>page.evaluate(id=>Scene.approaching(id),setup.id)).toBe(false);
  await expect(page.locator('#sql')).toBeHidden();
  await page.evaluate(lane=>Scene.hop(...lane),setup.lane);
  await creature.click();
  await openRequiredBasic(page,attack);
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeVisible();
  const facts=await page.evaluate(id=>{
    const enemy=Scene.find(e=>e.id===id),contact=Scene.combatFacts(enemy);
    return {id:__bw.F.ent.id,query:__bw.F.task.sql,melee:contact.melee,
      moving:Scene.traveling(),running:Scene.approaching(id)};
  },setup.id);
  expect(facts).toMatchObject({id:setup.id,query:expect.any(String),melee:true,moving:false,running:false});
  await screenshot(page,info,'attack-after-approach');
  expect(errors).toEqual([]);
});

test('Spark can find a clear firing position and leaves an unreachable target alone',async({page})=>{
  const errors=observeErrors(page);
  await open(page);
  const setup=await page.evaluate(()=>{
    Dev.grant({weapon:'magery'});
    const {map:m}=Scene.debug(),origin=Scene.pos();
    let lane;
    for(let dy=-10;dy<=10&&!lane;dy++)for(let dx=-10;dx<=10&&!lane;dx++){
      const x=origin[0]+dx,y=origin[1]+dy;
      if([-2,-1,0,1,2].every(j=>[-1,0,1,2,3,4,5].every(i=>{
        const cell=(y+j)*m.w+x+i;
        return m.seen[cell]&&!m.solid[cell]&&!m.occ.has(cell)&&m.t[cell]!==4;
      })))lane=[x,y];
    }
    if(!lane)throw Error('No clear surface firing lane');
    Scene.hop(...lane);
    const [id]=Dev.spawn({monster:'b104'});
    const target=Scene.find(e=>e.id===id);
    Scene.hallMove(target,lane[0]+4,lane[1]);
    target.home=[target.x,target.y];target.wander=target.agg=0;
    return {id,lane,mana:__bw.S.mana};
  });
  await page.locator(`.creature-plate[data-creature-id="${setup.id}"]`).click();
  await page.evaluate(([x,y])=>{
    const {map:m}=Scene.debug();
    for(let j=-1;j<=1;j++)for(let i=3;i<=5;i++){
      if(i!==4||j!==0)m.solid[(y+j)*m.w+x+i]=1;
    }
  },setup.lane);
  const spark=page.locator('#combat-bar [data-id="basic.magery"]');
  await spark.click();
  await expect(page.locator('#toast')).toContainText('clear approach');
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeHidden();
  expect(await page.evaluate(()=>__bw.S.mana)).toBe(setup.mana);
  await page.evaluate(([x,y])=>{
    const {map:m}=Scene.debug();
    for(let j=-1;j<=1;j++)for(let i=3;i<=5;i++)m.solid[(y+j)*m.w+x+i]=0;
    for(let j=-1;j<=1;j++)m.solid[(y+j)*m.w+x+2]=1;
  },setup.lane);
  await openRequiredBasic(page,spark);
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeVisible();
  const result=await page.evaluate(()=>{
    const facts=Scene.combatFacts(__bw.F.ent);
    return {id:__bw.F.ent.id,lineOfFire:facts.lineOfFire,distance:facts.distance,mana:__bw.S.mana};
  });
  expect(result).toMatchObject({id:setup.id,lineOfFire:true,mana:setup.mana});
  expect(result.distance).toBeGreaterThan(1.5);
  expect(result.distance).toBeLessThanOrEqual(4.5);
  expect(errors).toEqual([]);
});

test('live combat: SQL freezes pursuit and retains draft, assistance and costs across cancellation',async({page},info)=>{
  const errors=observeErrors(page);await open(page);
  const before=await page.evaluate(()=>{Dev.skills({magery:80});Dev.grant({weapon:'magery'});const [id]=Dev.spawn({monster:'b104'});const e=Scene.find(e=>e.id===id);__bw.Combat.selectTarget(e);__bw.Combat.begin('basic.magery');return {mana:__bw.S.mana,hp:__bw.S.hp,task:__bw.F.task.sql,position:[e.fx,e.fy]};});
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeVisible();
  await page.locator('[data-menu-page="combat"] textarea').fill('SELECT draft');await page.evaluate(()=>{__bw.F.hint=1;__bw.F.fixed=1;__bw.F.editorState={selectionStart:4};});
  await page.waitForTimeout(1100);
  expect(await page.evaluate(()=>({mana:__bw.S.mana,hp:__bw.S.hp,remaining:__bw.Combat.snapshot().recovery.remaining}))).toEqual({mana:before.mana,hp:before.hp,remaining:0});
  await page.evaluate(()=>{__bw.Combat.cancel();__bw.Combat.begin('basic.magery');});
  expect(await page.locator('[data-menu-page="combat"] textarea').inputValue()).toBe('SELECT draft');
  expect(await page.evaluate(()=>({sql:__bw.F.task.sql,hint:__bw.F.hint,fixed:__bw.F.fixed}))).toEqual({sql:before.task,hint:1,fixed:1});
  await run(page,'SELECT 999 AS wrong');
  expect(await page.evaluate(()=>__bw.S.mana)).toBe(before.mana-3);
  expect(await page.evaluate(()=>__bw.Combat.snapshot().recovery.total)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>__bw.F.queryPower)).toBe(0);
  await screenshot(page,info,'live-combat-wrong-action');expect(errors).toEqual([]);
});

test('live combat: ordinary shore creatures use one table even when using a rare technique',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  await page.evaluate(()=>{
    Dev.skills({magery:100});Dev.grant({weapon:'magery'});
    Techniques.learn(__bw.S,'magery.unwrite');
    if(!__bw.Combat.equip('magery.unwrite',0).ok)throw Error('Could not equip the rare spell');
  });
  for(const tpl of ['b102','b103']){
    const action=tpl==='b102'?'basic.magery':'magery.unwrite';
    const facts=await page.evaluate(({tpl,action})=>{
      const ids=Dev.spawn({monster:tpl,count:3});
      for(const id of ids){
        const e=Scene.find(e=>e.id===id);__bw.Combat.selectTarget(e);
        if(!__bw.Combat.descriptor(action).ready)continue;
        const target=__bw.Combat.snapshot().target;
        e.combat.hp=1;
        return {name:e.name,tier:e.combat.config.r,max:target.max,sqlCircle:target.sqlCircle};
      }
      throw Error('No clear spell target');
    },{tpl,action});
    expect(facts).toMatchObject({name:tpl==='b102'?'Harbor Gull':'Shore Crab',tier:1,sqlCircle:0,max:58});
    const button=page.locator('#combat-bar [data-id="'+action+'"]');
    if(tpl==='b103')await expect(button.locator('.action-meta')).toHaveText('Circle 0 SQL');
    // Choose a named-column seed for the gull and a wildcard seed for the crab.
    await page.evaluate(seed=>{window.shoreRoll=Math.random;Math.random=()=>(seed-.5)/2147483647;},tpl==='b102'?1:4);
    try{
      if(tpl==='b102')await openRequiredBasic(page,button);
      else await button.click();
    }finally{await page.evaluate(()=>{Math.random=window.shoreRoll;});}
    const task=await page.evaluate(()=>({circle:__bw.F.kc,sql:__bw.F.task.sql,ask:__bw.F.task.ask}));
    expect(task.circle).toBe(0);
    expect(task.sql).toMatch(tpl==='b102'?/^SELECT [a-z_]+ FROM [a-z_]+$/i:/^SELECT \* FROM [a-z_]+$/i);
    await expect(page.locator('[data-menu-page="combat"]')).toContainText(task.ask);
    if(tpl==='b103')await screenshot(page,info,'shore-crab-whole-table');
    await page.evaluate(()=>{window.shoreRoll=Math.random;Math.random=()=>.01;});
    try{await run(page,task.sql);}finally{await page.evaluate(()=>{Math.random=window.shoreRoll;});}
    const outcome=await page.evaluate(()=>({over:!!__bw.LB?.victory,body:__bw.LB?.e.loot,power:__bw.LB?.victory?.power}));
    expect(outcome.over).toBeTruthy();
    expect(outcome.power).toBeGreaterThan(0);
    expect(outcome.body).toMatchObject({gold:0,mats:{},meat:2});
    const coach=page.locator('#coach [data-a=coachok]');
    if(await coach.isVisible())await coach.click();
    await page.locator('[data-menu-page="loot"]').getByRole('button',{name:'Close',exact:true}).click();
    await expect(page.locator('[data-menu-page="loot"]')).toBeHidden();
    if(tpl==='b102')await page.waitForFunction(()=>__bw.Combat.snapshot().recovery.ready);
  }
  expect(errors).toEqual([]);
});
test('live combat: real spell effects use opponent-relative SQL and current skill gates',async({page},info)=>{
  const errors=observeErrors(page);await open(page);
  const id=await page.evaluate(()=>{
    Dev.skills({magery:100});Dev.grant({weapon:'magery'});Techniques.teach(__bw.S,1);
    __bw.Combat.equip('magery.frost-dart',0);
    const [id]=Dev.spawn({monster:'b104'});
    const e=Scene.find(e=>e.id===id);
    __bw.Combat.selectTarget(e);
    __bw.Combat.begin('magery.frost-dart');
    return id;
  });
  expect(await page.evaluate(()=>__bw.F.kc)).toBe(2);
  const mana=await page.evaluate(()=>__bw.S.mana),sql=await page.evaluate(()=>__bw.F.task.sql);
  await page.evaluate(()=>{window.frostTestRoll=Math.random;Math.random=()=>.01;});
  try{await run(page,sql);}finally{
    await page.evaluate(()=>{Math.random=window.frostTestRoll;delete window.frostTestRoll;});
  }
  const outcome=await page.evaluate(id=>{
    const {hp,max,slow,slowTime}=Scene.find(e=>e.id===id).combat;
    return {mana:__bw.S.mana,phase:__bw.F.st,hp,max,slow,slowTime};
  },id);
  expect(outcome.mana).toBe(mana-6);expect(outcome.phase).toBe('after');expect(outcome.hp).toBeLessThan(outcome.max);
  expect(outcome.slow).toBeGreaterThan(0);expect(outcome.slowTime).toBeGreaterThan(0);
  const gates=await page.evaluate(id=>{
    __bw.Combat.cancel();
    __bw.Combat.selectTarget(Scene.find(e=>e.id===id));
    const spell='magery.frost-dart';
    const at=skill=>{
      __bw.S.sk.magery=skill;
      const {eligible,reason}=__bw.Combat.descriptor(spell);
      return {eligible,reason};
    };
    return {below:at(44),atGate:at(45),slot:__bw.S.techniques.equipped[0]};
  },id);
  expect(gates.below).toEqual({eligible:false,reason:'Requires 45 Magery.'});
  expect(gates.atGate.eligible).toBe(true);
  expect(gates.slot).toBe('magery.frost-dart');
  await ready(page,'magery.frost-dart');
  await screenshot(page,info,'live-combat-technique');expect(errors).toEqual([]);
});

test('sprinting through a hostile pack exposes the moving hero to independent attacks',async({page})=>{
  // Start both enemies and the runner on the same frame. Otherwise a slow
  // browser can let a shooter aim before the joystick press arrives.
  await page.clock.install();
  await open(page);
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const lane=await page.evaluate(()=>{
    const m=Scene.debug().map;
    const clear=(x,y)=>m.reg[y*m.w+x]===1&&m.seen[y*m.w+x]&&!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x)&&m.t[y*m.w+x]!==4&&!Geography.inTown(x,y,7);
    let lane;
    for(let y=3;y<m.h-3&&!lane;y++)for(let x=3;x<m.w-16&&!lane;x++){
      if(clear(x,y)&&Array.from({length:15},(_,i)=>x+i).every(cx=>[-1,0,1].every(dy=>clear(cx,y+dy))))lane={x,y};
    }
    if(!lane)throw Error('No wilderness lane for a running encounter');
    Dev.teleport({region:1,...lane});
    for(const e of Scene.ents())if(e.kind==='mon')e.agg=0;
    const ids=Dev.spawn({monster:'b104',count:2});
    ids.forEach((id,index)=>{
      const e=Scene.find(e=>e.id===id);
      Scene.hallMove(e,lane.x+3+index*4,lane.y+1);
      e.agg=1;e.wander=0;e.home=[e.x,e.y];e.combat=undefined;
    });
    const hit=__bw.HOST.combatHit;
    window.runningHits={};
    const originalRandom=Math.random;
    window.restoreRunningFixture=()=>{__bw.HOST.combatHit=hit;Math.random=originalRandom;};
    __bw.HOST.combatHit=(e,state,flight)=>{
      const before=__bw.S.hp;
      hit(e,state,flight);
      if(Scene.debug().P.manual&&Scene.debug().P.run&&before>__bw.S.hp)runningHits[e.id]=before-__bw.S.hp;
    };
    // Eliminate miss-roll variance after placing the pack. Movement, perception,
    // pursuit, recovery, wind-ups, range checks and damage run on native frames.
    Math.random=()=>.01;
    return {...lane,ids};
  });
  const stick=await page.locator('#movement-joystick').boundingBox();
  // The fixture runs east in world space. Steer along its projected heading.
  const [sx,sy]=await page.evaluate(()=>Scene.projectHeading(1,0));
  const radius=stick.width*.4;
  await page.mouse.move(stick.x+stick.width/2+sx*radius,stick.y+stick.height/2+sy*radius);
  await page.mouse.down();
  try{
    // Advance the actual animation frames together, including both projectiles.
    // At sprint speed 3.6 seconds covers the ten-tile course.
    await page.clock.runFor(3600);
    await page.waitForFunction(lane=>Scene.debug().P.fx>=lane.x+10&&lane.ids.every(id=>runningHits[id]>0),lane,{timeout:10000});
  }finally{await page.mouse.up();await page.evaluate(()=>restoreRunningFixture());await page.clock.resume();}
  const hits=await page.evaluate(()=>runningHits);
  expect(Object.values(hits).reduce((a,b)=>a+b,0)).toBeGreaterThanOrEqual(16);
});

test('live combat: aggression warns, both pack members hit through a healing result, and separation ends pursuit',async({page})=>{
  const errors=observeErrors(page);await open(page);
  const setup=await page.evaluate(()=>{
    const map=Scene.debug().map,directions=[[1,0],[-1,0],[0,1],[0,-1]];
    const free=(x,y,ignore)=>{
      if(x<2||y<2||x>=map.w-2||y>=map.h-2)return false;
      const i=y*map.w+x,occupant=map.occ.get(i);
      return map.reg[i]===1&&map.seen[i]&&!map.solid[i]&&map.t[i]!==4&&
        (!occupant||occupant===ignore)&&!Geography.inTown(x,y);
    };
    // Find the entire legal lane before teleport/spawn. A safe single tile beside
    // an arbitrary creature does not guarantee three open cells or sight.
    let lane;
    for(let y=2;y<map.h-2&&!lane;y++)for(let x=2;x<map.w-2&&!lane;x++){
      if(!free(x,y)||Geography.inTown(x,y,LiveCombat.RULES.noticeRange+1))continue;
      // Dev may choose any adjacent spawn cell; keep that whole patch legal,
      // rather than letting its first free neighbor cross a regional shoreline.
      if(![-1,0,1].every(dx=>[-1,0,1].every(dy=>free(x+dx,y+dy))))continue;
      const direction=directions.find(([dx,dy])=>[1,2,3].every(n=>free(x+dx*n,y+dy*n)));
      if(direction)lane={x,y,dx:direction[0],dy:direction[1]};
    }
    if(!lane)throw Error('No legal wilderness lane for the ranged fixture');
    Dev.teleport({region:1,x:lane.x,y:lane.y});
    if(Scene.pos()[0]!==lane.x||Scene.pos()[1]!==lane.y)throw Error('Ranged fixture destination moved');
    for(const other of Scene.ents())if(other.kind==='mon')other.agg=0;
    const[id]=Dev.spawn({monster:'b104'}),e=Scene.find(e=>e.id===id);
    if(!free(e.x,e.y,e))throw Error('Ranged fixture spawned on illegal terrain');
    Scene.hallMove(e,lane.x+lane.dx*3,lane.y+lane.dy*3);
    if(!free(e.x,e.y,e))throw Error('Ranged fixture endpoint is not legal ground');
    e.home=[e.x,e.y];e.agg=1;e.wander=0;e.combat=undefined;window.testEnemy=id;
    const facts=Scene.combatFacts(e);
    return {distance:facts.distance,lineOfFire:facts.lineOfFire,melee:facts.melee,ranged:e.combat.profile.ranged,range:e.combat.profile.range};
  });
  expect(setup).toMatchObject({distance:3,lineOfFire:true,melee:false,ranged:true});
  expect(setup.range).toBeGreaterThanOrEqual(setup.distance);
  await page.waitForFunction(()=>{const e=Scene.find(e=>e.id===window.testEnemy);return e.combat?.awareness>0&&e.combat.phase==='alert';});
  const hp=await page.evaluate(()=>__bw.S.hp);
  await page.waitForFunction(()=>Scene.find(e=>e.id===window.testEnemy)?.combat?.phase==='chase');
  await page.evaluate(()=>{window.testRandom=Math.random;Math.random=()=>.01;});
  await page.waitForFunction(hp=>__bw.S.hp<hp,hp,{timeout:15000});
  await page.evaluate(()=>{
    const [id]=Dev.spawn({monster:'b104'});
    const second=Scene.find(e=>e.id===id);
    second.agg=1;second.home=[second.x,second.y];second.wander=0;
    const hit=__bw.HOST.combatHit;
    window.packHits={};
    __bw.HOST.combatHit=(e,s,flight)=>{
      const before=__bw.S.hp;
      hit(e,s,flight);
      if(before>__bw.S.hp)packHits[e.id]=(packHits[e.id]||0)+before-__bw.S.hp;
    };
    window.secondEnemy=id;
  });
  await page.locator('#combat-bar [data-id=supply]').click();
  await expect(page.locator('#combat-result')).toContainText('Restored');
  await page.waitForFunction(()=>packHits[testEnemy]>0&&packHits[secondEnemy]>0);
  await expect(page.locator('#combat-result')).toContainText('Restored');
  await page.evaluate(()=>{
    Math.random=window.testRandom;
    for(const id of [testEnemy,secondEnemy]){
      const e=Scene.find(e=>e.id===id);e.pursuitAnchor=[e.x-2,e.y];e.combat.profile.leash=.1;e.agg=0;
    }
  });
  await page.waitForFunction(()=>!__bw.Combat.active());
  expect(errors).toEqual([]);
});

test('live combat: native movement pauses melee recovery without erasing progress',async({page})=>{
  const errors=observeErrors(page);await open(page);
  const lane=await page.evaluate(()=>{
    Dev.teleport({region:1});Dev.grant({weapon:'swords'});
    const {P:p,map:m}=Scene.debug(),choices=[[1,0],[-1,0],[0,1],[0,-1]];
    const free=(dx,dy)=>{const i=(p.y+dy)*m.w+p.x+dx;return !m.solid[i]&&!m.occ.has(i);};
    for(const [dx,dy]of choices){
      if(![1,2,3].every(n=>free(dx*n,dy*n)))continue;
      const opposite=choices.find(([x,y])=>(x!==dx||y!==dy)&&free(x,y));
      if(opposite)return {dx,dy,rat:[p.x+opposite[0],p.y+opposite[1]]};
    }
    return null;
  });
  expect(lane).toBeTruthy();
  await page.evaluate(({rat})=>{
    const [id]=Dev.spawn({monster:'b101'}),e=Scene.find(e=>e.id===id);
    Scene.hallMove(e,...rat);__bw.Combat.selectTarget(e);__bw.Combat.begin('basic.swords');
  },lane);
  await run(page,'SELECT 999 AS wrong');await page.evaluate(()=>__bw.Combat.cancel());
  const keys=await page.evaluate(({dx,dy})=>{
    const [x,y]=Scene.projectHeading(dx,dy),cut=Math.sin(Math.PI/8);
    return [Math.abs(x)>cut&&(x>0?'ArrowRight':'ArrowLeft'),Math.abs(y)>cut&&(y>0?'ArrowDown':'ArrowUp')].filter(Boolean);
  },lane);
  for(const key of keys)await page.keyboard.down(key);
  let movement;
  try {
    movement=await page.evaluate(()=>new Promise(resolve=>{
      const deadline=performance.now()+2500;
      let start,frames=0;
      function sample(at){
        const {P}=Scene.debug(),recovery=__bw.Combat.snapshot().recovery.remaining;
        if(!P.moving){start=null;frames=0;}
        else {
          if(!start)start={at,point:[P.fx,P.fy],recovery};
          frames++;
          if(at-start.at>=250&&frames>=4){
            resolve({start,after:{point:[P.fx,P.fy],recovery}});return;
          }
        }
        if(at>=deadline)resolve(null);else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }));
  } finally {for(const key of keys)await page.keyboard.up(key);}
  expect(movement,'native input produced a sustained moving interval').toBeTruthy();
  expect(movement.start.recovery).toBeGreaterThan(.15);
  expect(movement.after.point).not.toEqual(movement.start.point);
  expect(movement.after.recovery).toBe(movement.start.recovery);
  await page.waitForFunction(r=>__bw.Combat.snapshot().recovery.remaining<r-.15,movement.after.recovery);
  expect(errors).toEqual([]);
});

test('live combat: earned mixed dojo training grants permanent cross-discipline knowledge and reloads',async({page},info)=>{
  const errors=observeErrors(page),settleRequests=waitForWorldRequests(page);
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-menu-page="start.world"] [data-menu-action="session.new"]').first().click();
  const creation=page.locator('[data-menu-page="start.character"]');
  await creation.getByRole('textbox',{name:'Name',exact:true}).fill('Tech learner');
  await creation.getByRole('button',{name:'Warrior',exact:true}).click();
  await creation.getByRole('button',{name:'Next',exact:true}).click();
  await page.locator('[data-menu-page="start.appearance"]').getByRole('button',{name:'Begin',exact:true}).click();
  await require('./intro-helper').skipArrival(page,'Tech learner');
  await page.evaluate(()=>{__bw.S.tut=3;__bw.S.gd=99;__bw.S.seen={...__bw.S.seen,hero:1,fight:1,fprompt:1};Scene.enterHall(1);});
  await page.getByRole('button',{name:'Ledger',exact:true}).click();
  const ledger = registeredPage(page, 'ledger.progress');
  await selectRegisteredSection(ledger, 'lessons', 'ledger.section');
  await registeredAction(ledger, 'open.ledger.lessons.dojo', 'dojo').click();
  const dojo = registeredPage(page, 'ledger.lessons.dojo');
  const before=await page.evaluate(()=>({sk:JSON.stringify(__bw.S.sk),gold:__bw.S.gold,hp:__bw.S.hp,mana:__bw.S.mana}));
  await dojo.getByRole('button',{name:'Technique training · mixed bout',exact:true}).click();
  for(let i=0;i<3;i++){await page.locator('#enc #sql').fill(await page.evaluate(()=>__bw.Q.task.sql));await page.locator('#enc #kb [data-fn=run]').click();await expect(page.locator('#enc')).toContainText('Your query gives the requested result.');if(i<2){await page.waitForTimeout(350);await page.locator('[data-a=learnnext]').click();}}
  const learned=await page.evaluate(()=>({ids:Object.keys(__bw.S.techniques.learned),dojo:__bw.S.techniques.dojo[1],sk:JSON.stringify(__bw.S.sk),gold:__bw.S.gold,hp:__bw.S.hp,mana:__bw.S.mana}));
  expect(learned.ids).toEqual(expect.arrayContaining(['swords.cross-cut','fencing.stop-thrust','archery.true-shot','magery.frost-dart']));expect(learned.dojo).toBe(true);expect(learned.sk).toBe(before.sk);expect(learned.gold).toBe(before.gold);expect(learned.hp).toBe(before.hp);expect(learned.mana).toBe(before.mana);
  await expect(page.locator('#enc')).toContainText('Brackwater to learn Circle II SQL concepts');
  await screenshot(page,info,'dojo-earned-techniques');
  await page.locator('#enc .q-head [data-a=qleave]').click();
  await expect(dojo).toBeVisible();
  await closeRegisteredPage(dojo);
  const character = registeredPage(page, 'character');
  const detail = registeredPage(page, 'character.detail');
  await page.getByRole('button',{name:'Character',exact:true}).click();
  await selectRegisteredSection(character, 'techniques', 'character.section');
  await registeredAction(character, 'character.inspect', 'swords.cross-cut').click();
  await expect(detail).toContainText(/Requires .*Swords/i);
  for (let slot = 0; slot < 4; slot++) {
    await expect(registeredAction(detail, 'character.command', 'slot-' + slot)).toBeDisabled();
  }
  await screenshot(page,info,'learned-technique-skill-lock');
  await page.evaluate(()=>__bw.save());
  await settleRequests();
  await page.reload();
  const saved = registeredPage(page, 'start.world').locator('[data-menu-action="session.play"]').filter({hasText:'Tech learner'});
  await saved.click();
  await require('./intro-helper').waitForSavedCharacter(page);
  expect(await page.evaluate(()=>Object.keys(__bw.S.techniques.learned))).toEqual(learned.ids);expect(errors).toEqual([]);
});

test('live combat: Hide stays reachable as contextual utility and preserves its SQL training',async({page})=>{
  const errors=observeErrors(page);await open(page);await page.evaluate(()=>{Dev.skills({hiding:100,stealth:20});__bw.Combat.begin('hide');});
  await expect(page.locator('#enc #sql')).toBeVisible();const sql=await page.evaluate(()=>__bw.Q.task.sql);await page.locator('#enc #sql').fill(sql);await page.locator('#enc #kb [data-fn=run]').click();
  expect(await page.evaluate(()=>__bw.Combat.snapshot().recovery.discipline)).toBe('support');
  expect(await page.evaluate(()=>__bw.Combat.snapshot().actions.some(a=>a.id==='hide'))).toBe(true);expect(errors).toEqual([]);
});

test('live combat: real dungeon walls block targeting and enemy awareness',async({page})=>{
  const errors=observeErrors(page);await open(page);
  const boundary=await page.evaluate(()=>{
    Dev.grant({weapon:'magery'});
    Dev.teleport({region:1,dungeon:0});
    const {map:m}=Scene.debug(), gap=m.layout.bay+1;
    const open=(x,y)=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x);
    let pair;
    for(let y=2;y<m.h-2&&!pair;y++)for(let x=2;x+gap<m.w-2&&!pair;x++){
      if(!open(x,y)||!open(x+gap,y))continue;
      if(Array.from({length:gap-1},(_,i)=>m.opaque[y*m.w+x+i+1]).every(Boolean))pair=[x,y];
    }
    if(!pair)throw Error('No authored wall boundary found');
    Scene.hop(...pair);
    const [id]=Dev.spawn({monster:'b104'}),e=Scene.find(e=>e.id===id);
    Scene.hallMove(e,pair[0]+gap,pair[1]);e.home=[e.x,e.y];e.agg=1;
    __bw.Combat.selectTarget(e);
    const facts=Scene.combatFacts(e),started=__bw.Combat.begin('basic.magery');
    window.testWallEnemy=id;
    return {visible:facts.visible,started,reason:__bw.Combat.descriptor('basic.magery').reason};
  });
  expect(boundary.visible).toBe(false);expect(boundary.started).toBe(false);expect(boundary.reason).toContain('obstacle');await page.waitForTimeout(1200);
  expect(await page.evaluate(()=>Scene.find(e=>e.id===window.testWallEnemy).combat.awareness)).toBe(0);expect(errors).toEqual([]);
});

test('a bag draught taken in safety settles immediately and keeps the prepared bandage',async({page})=>{
  const errors=observeErrors(page);await open(page);
  const before=await page.evaluate(()=>{
    Dev.resources({hp:20});__bw.S.tonics=2;__bw.Combat.setSupply('bandage');
    return __bw.S.hp;
  });
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const bag = registeredPage(page, 'bag.items');
  await registeredAction(bag, 'bag.inspect', JSON.stringify(['items','supplies','tonic'])).click();
  const draught = registeredPage(page, 'bag.item');
  await expect(draught.getByRole('heading',{name:'Healing Draught',exact:true})).toBeVisible();
  await draught.getByRole('button',{name:'Drink',exact:true}).click();
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeHidden();
  await expect(page.locator('#combat-result')).toContainText('Restored 30 health.');
  expect(await page.evaluate(()=>[__bw.S.hp,__bw.S.tonics,__bw.S.techniques.supply])).toEqual([before+30,1,'bandage']);
  await page.getByRole('button',{name:'Dismiss healing result'}).click();
  await expect(page.locator('#combat-result')).toBeHidden();
  expect(errors).toEqual([]);
});

test('live combat: a prepared bag draught settles once during weapon recovery',async({page})=>{
  const errors=observeErrors(page);await open(page);
  await page.evaluate(()=>{
    Dev.grant({weapon:'magery'});Dev.resources({hp:30});__bw.Combat.setSupply('draught');
    const [id]=Dev.spawn({monster:'b104'});__bw.Combat.selectTarget(Scene.find(e=>e.id===id));
  });
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.magery"]'));
  await run(page,'SELECT 999 AS wrong');
  const commitment=await page.evaluate(()=>{
    const before=__bw.Combat.snapshot(),tonics=__bw.S.tonics;
    const supply=document.querySelector('#combat-bar button[data-id="supply"]');
    if(!supply || supply.disabled)throw Error('The prepared draught control is unavailable');
    supply.click();
    document.querySelector('#combat-bar button[data-id="supply"]')?.click();
    const after=__bw.Combat.snapshot();
    return {before:before.recovery,after:after.recovery,healing:after.healingRecovery.remaining,
      spent:tonics-__bw.S.tonics,mana:after.resources.mana-before.resources.mana,note:__bw.F.pline};
  });
  expect(commitment.before.remaining).toBeGreaterThan(0);
  expect(commitment.after).toEqual(commitment.before);
  expect(commitment).toMatchObject({healing:5,spent:1,mana:0,note:'Restored 30 health.'});
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeHidden();
  expect(errors).toEqual([]);
});

test('live combat: victory opens a live satchel with independent SQL review and keeps the area music',async({page},info)=>{
  const errors=observeErrors(page);await open(page);
  const view=page.locator('#stage');
  const stage=await view.boundingBox();
  const setup=await page.evaluate(()=>{
    Dev.skills({magery:100,eval:100});
    Dev.attributes({int:100});
    Dev.resources({mana:100});
    Dev.grant({weapon:'magery',rarity:'epic',tier:8});
    const[id]=Dev.spawn({monster:'b104'});
    const e=Scene.find(e=>e.id===id);
    if(!CreatureLoot.carries(e))throw Error('Victory fixture must carry earned loot');
    __bw.Combat.selectTarget(e);
    __bw.Combat.begin('basic.magery');
    const original={random:Math.random,sfx:Sound.sfx};
    window.restoreVictoryFixture=()=>{Math.random=original.random;Sound.sfx=original.sfx;};
    window.victorySounds=[];
    Sound.sfx=(...args)=>{window.victorySounds.push(args[0]);return original.sfx(...args);};
    Math.random=()=>.01;
    return {gold:__bw.S.gold,id,music:Sound.trackFor(Scene.musicContext())};
  });
  try{
    await run(page,await page.evaluate(()=>__bw.F.task.sql));
    const loot=page.locator('[data-menu-page="loot"]');
    await expect(loot).toBeVisible();
    // Read the whole victory state in one frame. Multiple WebKit round trips
    // can outlast the five-second invitation on a busy runner.
    await expect(page.locator('#fight')).toBeHidden();
    const snapshot=await loot.evaluate(element=>{
      const box=el=>{const {x,y,width,height}=el.getBoundingClientRect();return {x,y,width,height};};
      return {fight:__bw.F===null,kills:__bw.S.stats.kills,active:__bw.Combat.active(),
        stage:box(document.querySelector('#stage')),panel:box(element),
        sounds:window.victorySounds,music:Sound.trackFor(Scene.musicContext())};
    });
    expect(snapshot.fight).toBe(true);
    expect(snapshot.kills).toBe(1);
    expect(snapshot.active).toBe(false);
    expect(snapshot.stage).toEqual(stage);
    const {panel}=snapshot;
    expect(panel.x).toBeGreaterThanOrEqual(stage.x);
    expect(panel.x+panel.width).toBeLessThanOrEqual(stage.x+stage.width);
    expect(snapshot.sounds).not.toContain('win');
    expect(snapshot.music).toBe(setup.music);
    const coach=page.locator('#coach [data-a=coachok]');
    if(await coach.isVisible())await coach.click();
    const signal=page.locator('#combat-sql-feedback');
    await expect(signal).toBeInViewport();
    await expect(signal).toHaveText('SQL ✓ 100%');
    await expect(loot.locator('.loot-sql-review,.query-power')).toHaveCount(0);
    await expect(loot.locator('.menu-ui-rows')).toHaveCSS('display','block');
    const firstDrop=loot.locator('[data-menu-action="loot.take"]').first();
    await firstDrop.click();
    await expect(firstDrop).toHaveAttribute('aria-pressed','true');
    const beforeReview=await page.evaluate(()=>[__bw.LB.selected,JSON.stringify(__bw.LB.e.loot),__bw.S.gold]);
    await signal.click();
    const review=registeredPage(page,'combat.details');
    await expect(review.locator('.query-power')).toBeVisible();
    await expect(review).toContainText(await page.evaluate(()=>__bw.LB.victory.sqlReview.task.ask));
    await review.getByRole('button',{name:'Close',exact:true}).click();
    await expect(firstDrop).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate(()=>[__bw.LB.selected,JSON.stringify(__bw.LB.e.loot),__bw.S.gold])).toEqual(beforeReview);
    await screenshot(page,info,'live-victory-satchel');
    if(info.project.use.hasTouch){
      await page.setViewportSize({width:390,height:720});
      await expect(firstDrop).toBeInViewport();
      const portrait=await loot.boundingBox();
      expect(Math.abs(portrait.x+portrait.width/2-195)).toBeLessThan(3);
      await screenshot(page,info,'portrait-loot');
    }
    await loot.getByRole('button',{name:'Close',exact:true}).click();
    expect(await page.evaluate(()=>__bw.S.gold)).toBe(setup.gold);
    await page.evaluate(id=>__bw.HOST.interact(Scene.find(e=>e.kind==='corpse'&&e.id===id)),setup.id);
    await expect(loot).toBeVisible();
    await collectSatchel(loot);
    expect(await page.evaluate(()=>__bw.S.gold)).toBeGreaterThan(setup.gold);
  }finally{await page.evaluate(()=>window.restoreVictoryFixture());}
  expect(errors).toEqual([]);
});

test('corpse gold uses the standard one-coin and hundred-plus artwork and a double tap claims one stack',async({page})=>{
  const errors=observeErrors(page);
  await open(page);
  const before=await page.evaluate(()=>__bw.S.gold);
  for (const [amount,tier] of [[1,1],[125,5]]) {
    const defeat=await page.evaluate(amount=>{
      const [id]=Dev.spawn({monster:'b104'});
      const creature=Scene.find(e=>e.id===id);
      const effects=Scene.debug().effects.slashes;
      const start=effects.length;
      Scene.corpse(creature,{gold:amount});
      const cues=effects.slice(start);
      __bw.HOST.interact(creature);
      return cues;
    },amount);
    expect(defeat).toEqual([expect.objectContaining({groundMark:true,d:.32})]);
    expect(defeat[0]).not.toHaveProperty('rise');
    const coach=page.locator('#coach [data-a=coachok]');
    if(await coach.isVisible()) await coach.click();
    const loot=page.locator('[data-menu-page="loot"]:visible');
    const row=loot.getByRole('button',{name:/^Gold(?: ·|$)/});
    await expect(row).toBeVisible();
    const weight=await row.locator('.menu-ui-row-note').textContent();
    expect(weight).toMatch(/(?:lb|oz|mg|g|µg)/);
    await expect(row).toHaveAccessibleName('Gold · '+amount+' · '+weight);
    await expect(row.locator('.menu-ui-coin[data-menu-coin="'+tier+'"]')).toBeVisible();
    const art=row.locator('.menu-ui-coin[data-menu-coin="'+tier+'"]');
    await expect(art).toHaveAttribute('aria-hidden','true');
    await expect(art).toHaveCSS('background-image',/gold-design-02\.png/);
    const gold=await page.evaluate(()=>__bw.S.gold);
    await row.dblclick();
    await expect(loot).toBeHidden();
    expect(await page.evaluate(()=>__bw.S.gold)).toBe(gold+amount);
    await expect(page.locator('#coach').filter({hasText:'Choose one item or Take all'})).toBeHidden();
    await expect(page.locator('#toast').getByRole('status').filter({hasText:'+'+amount+' gold'})).toHaveCount(0);
  }
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(before+126);
  expect(errors).toEqual([]);
});

test('live combat: simultaneous creature defeats keep both corpses independently lootable',async({page})=>{
  const errors=observeErrors(page);await open(page);
  const bodies=await page.evaluate(()=>{
    const ids=[...Dev.spawn({monster:'b104'}),...Dev.spawn({monster:'b104'})];
    const corpses=ids.map(id=>Scene.find(e=>e.id===id));
    if(corpses.length!==2||new Set(ids).size!==2||corpses.some(e=>!CreatureLoot.carries(e)))throw Error('Need two independent carriers');
    const random=Math.random, kills=__bw.S.stats.kills;
    // Dev.spawn copies a shared template. These are two independent lives.
    corpses.forEach((e,i)=>{e.lifeKey='test-carrier-'+i;e.lifeGeneration=1;});
    // Give both carriers gold without rolling the same unique field page twice.
    Math.random=()=>.5;
    try{
      for(const e of corpses){
        const state=__bw.Combat.enemy(e);
        state.bleedSource={skill:'fencing',quality:0};
        __bw.Combat.bleed(e,state.hp);
      }
      return {ids,open:__bw.LB.e.id,kills:__bw.S.stats.kills-kills,gold:corpses.map(e=>Math.round(e.loot.gold))};
    }finally{Math.random=random;}
  });
  expect(bodies.open).toBe(bodies.ids[0]);
  expect(bodies.kills).toBe(2);
  expect(bodies.gold.every(g=>g>0)).toBe(true);
  const coach=page.locator('#coach [data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  const satchel=registeredPage(page,'loot');
  await collectSatchel(satchel);
  expect(await page.evaluate(id=>Scene.find(e=>e.id===id).loot.gold,bodies.ids[1])).toBeGreaterThan(0);
  await page.evaluate(id=>__bw.HOST.interact(Scene.find(e=>e.id===id)),bodies.ids[1]);
  await expect(satchel).toBeVisible();
  await collectSatchel(satchel);
  expect(await page.evaluate(ids=>ids.every(id=>Scene.find(e=>e.id===id).empty),bodies.ids)).toBe(true);
  expect(errors).toEqual([]);
});

test('live combat: loose drops stay reachable and keep their places through pickup and reopen',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const loot=registeredPage(page,'loot');
  const drops=loot.locator('[data-menu-action="loot.take"]');
  const press=control=>info.project.use.hasTouch?control.tap():control.click();
  const positions=()=>drops.evaluateAll(nodes=>nodes.map(node=>{
    const box=node.getBoundingClientRect();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    const hit=node.contains(document.elementFromPoint(x,y));
    return {x,y,hit,angle:getComputedStyle(node).getPropertyValue('--drop-angle')};
  }));
  if(info.project.use.hasTouch)await page.setViewportSize({width:844,height:390});
  for(const count of [1,4,8,12,16]){
    const id=await page.evaluate(count=>{
      const [id]=Dev.spawn({monster:'b104'});
      const body=Scene.find(e=>e.id===id);
      const loot={gold:125,items:[]};
      if(count>1)Object.assign(loot,{meat:2,hide:3,gscr:1});
      if(count>=8)Object.assign(loot,{mats:{1:4,2:2},dyes:{ember:2},runes:1});
      for(let i=8;i<count;i++)loot.items.push(__bw.makeItem('common',1,['head','feet','weapon','shield'][i%4]));
      Scene.corpse(body,loot);
      __bw.HOST.interact(body);
      return id;
    },count);
    await expect(drops).toHaveCount(count);
    const before=await positions();
    expect(before.every(p=>p.hit)).toBe(true);
    await press(drops.first());
    await expect(loot.locator('.menu-ui-message')).toContainText('Gold');
    await expect(drops.first().locator('.menu-ui-icon')).toHaveCSS('filter',/drop-shadow/);
    if(count===1){
      await press(drops.first());
      await expect(loot).toBeHidden();
      continue;
    }
    const last=drops.last();
    await press(last);
    await expect(loot.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(last).toHaveAttribute('aria-pressed','true');
    await expect(loot.locator('.menu-ui-message')).toContainText(await last.locator('.menu-ui-row-label').textContent());
    expect(await positions()).toEqual(before);
    if(count===4||count===16)await screenshot(page,info,'loose-drops-'+count);
    await press(last);
    await expect(drops).toHaveCount(count-1);
    await expect(loot.locator('[aria-pressed="true"]')).toHaveCount(0);
    expect(await positions()).toEqual(before.slice(0,-1));
    await press(loot.getByRole('button',{name:'Close',exact:true}));
    // A touch can return before WebKit dispatches the resulting Close click.
    await expect(loot).toHaveCount(0);
    await page.evaluate(id=>__bw.HOST.interact(Scene.find(e=>e.id===id)),id);
    await expect(drops).toHaveCount(count-1);
    expect(await positions()).toEqual(before.slice(0,-1));
    if(count===16&&info.project.use.hasTouch){
      await page.setViewportSize({width:390,height:720});
      await expect.poll(async()=> (await positions()).filter(p=>p.hit).length).toBe(15);
      await press(drops.first());
      await screenshot(page,info,'loose-drops-portrait');
    }
    if(count===16)await collectSatchel(loot);
    else {
      await press(loot.getByRole('button',{name:'Close',exact:true}));
      await expect(loot).toHaveCount(0);
    }
  }
  expect(errors).toEqual([]);
});

test('live combat: a selected drop survives a hit, pauses for Boost and closes on death',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const setup=await page.evaluate(()=>{
    const wild=Scene.ents().find(e=>e.kind==='mon' && e.r===1 && !Geography.inTown(e.x,e.y));
    const at=Scene.safePosition([wild.x,wild.y+2],1);
    Dev.teleport({region:1,x:at[0],y:at[1]});
    for(const e of Scene.ents())if(e.kind==='mon')e.agg=0;
    Dev.grant({weapon:'magery'});
    Dev.resources({mana:Progression.maxMana(__bw.S),hp:__bw.maxHp()});
    const [corpseId]=Dev.spawn({monster:'b104'});
    const corpse=Scene.find(e=>e.id===corpseId);
    Scene.corpse(corpse,{gold:41,meat:2});
    const [id]=Dev.spawn({monster:'b104'});
    const enemy=Scene.find(e=>e.id===id);
    __bw.Combat.selectTarget(enemy);
    const world=__bw.A.worlds[__bw.A.world];
    const circle=__bw.Combat.descriptor('basic.magery').sqlCircle;
    world.sqlMastery=SqlMastery.fresh();
    Learning.introduce(__bw.A.learning||(__bw.A.learning=Learning.fresh()),Learning.CONCEPTS.map(item=>item.id));
    Object.assign(world.sqlMastery.circles[circle],{attempts:30,recent:Array(20).fill(1),masteredAt:Date.now()});
    Scene.combatEngage(enemy);
    enemy.combat.cooldown=120;
    __bw.render();
    __bw.HOST.interact(corpse);
    __bw.Combat.selectTarget(enemy);
    return {id,corpseId,hp:__bw.S.hp,gold:__bw.S.gold};
  });
  const loot=registeredPage(page,'loot');
  const coin=loot.getByRole('button',{name:/^Gold ·/});
  const press=control=>info.project.use.hasTouch?control.tap():control.click();
  const boost=page.locator('#combat-bar .combat-sql-control');
  await press(coin);
  await expect(coin).toHaveAttribute('aria-pressed','true');
  await press(boost);
  await expect(boost).toHaveAttribute('aria-pressed','true');
  const frozen=await page.evaluate(()=>Scene.tacticalTime());
  await page.waitForTimeout(300);
  expect(await page.evaluate(()=>Scene.tacticalTime())).toBe(frozen);
  await press(boost);
  await expect(boost).toHaveAttribute('aria-pressed','false');
  const restore=await page.evaluateHandle(id=>{
    const old=Math.random;
    Math.random=()=>.01;
    Scene.find(e=>e.id===id).combat.cooldown=0;
    return ()=>{Math.random=old;};
  },setup.id);
  try {
    await page.waitForFunction(hp=>__bw.S.hp<hp,setup.hp,{timeout:15000});
    await expect(coin).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate(()=>[__bw.LB.e.id,__bw.S.gold,__bw.LB.e.loot.gold])).toEqual([setup.corpseId,setup.gold,41]);
    await page.evaluate(id=>{
      Dev.resources({hp:1});
      Scene.find(e=>e.id===id).combat.cooldown=0;
    },setup.id);
    await page.waitForFunction(()=>__bw.F?.kick===true,null,{timeout:15000});
    await expect(loot).toBeHidden();
    expect(await page.evaluate(()=>__bw.LB)).toBeNull();
    await expect(registeredPage(page,'combat.details')).toBeVisible();
  } finally {
    await restore.evaluate(fn=>fn());
    await restore.dispose();
  }
  expect(errors).toEqual([]);
});

test('live combat: live enemy damage retains death recovery and corpse belongings',async({page})=>{
  const errors=observeErrors(page);await open(page);
  await page.evaluate(()=>{const wild=Scene.ents().find(e=>e.kind==='mon'&&e.r===1&&!Geography.inTown(e.x,e.y)),at=Scene.safePosition([wild.x,wild.y+2],1);Dev.teleport({region:1,x:at[0],y:at[1]});for(const e of Scene.ents())if(e.kind==='mon')e.agg=0;Dev.resources({hp:1});const[id]=Dev.spawn({monster:'b104'});const e=Scene.find(e=>e.id===id);__bw.Combat.selectTarget(e);Scene.combatEngage(e);e.combat.cooldown=0;window.testRandom=Math.random;Math.random=()=>.01;});
  await page.waitForFunction(()=>__bw.F?.kick===true,null,{timeout:15000});
  const coins=await page.evaluate(()=>__bw.S.remains.profession.entries.filter(entry=>entry.ref.store==='gold'));
  expect(coins).toHaveLength(1);
  expect(coins[0].count).toBeGreaterThan(0);
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(0);
  await page.evaluate(()=>Math.random=window.testRandom);await page.locator('[data-menu-page="combat.details"] [data-menu-action="combat.finish"]').click();expect(await page.evaluate(()=>__bw.S.hp)).toBe(await page.evaluate(()=>__bw.maxHp()));expect(await page.evaluate(()=>__bw.S.deathPending)).toBeNull();expect(errors).toEqual([]);
});

test('a wild creature walks each of its eight headings through open ground',async({page},info)=>{
  const errors=observeErrors(page);
  await open(page);
  const setup=await page.evaluate(()=>{
    const {map}=Scene.debug();
    const clear=(x,y)=>{
      const i=y*map.w+x;
      return map.seen[i] && !map.keep[i] && !map.solid[i] && !map.occ.has(i) && map.t[i]!==4;
    };
    // Freeze neighbours in the disposable scene so a wandering rat or hunter
    // cannot occupy a flank between successive bearings.
    for(const actor of map.ents){actor.busy=1;actor.agg=0;}
    let plot;
    for(const camp of map.terr){
      if(camp.r!==1)continue;
      for(let dy=-8;dy<=8&&!plot;dy++)for(let dx=-8;dx<=8&&!plot;dx++){
        const x=camp.x+dx,y=camp.y+dy;
        if(!clear(x-4,y))continue;
        if([-2,-1,0,1,2,3].some(oy=>[-2,-1,0,1,2].some(ox=>map.fo[(y+oy)*map.w+x+ox])))continue;
        if([-1,0,1].every(oy=>[-1,0,1].every(ox=>clear(x+ox,y+oy))))plot=[x,y];
      }
      if(plot)break;
    }
    if(!plot)throw Error('No reachable wild clearing for the gait check');
    Scene.hop(plot[0]-4,plot[1]);
    const [id]=Dev.spawn({monster:'b103'}),e=Scene.find(p=>p.id===id);
    Object.assign(e,{home:plot,range:6,t:50,agg:0,busy:0,sv:-1,steps:0,run:0});
    Scene.hallMove(e,...plot);
    return {plot,id};
  });
  const bearings=[['f',0,1],['dl',-1,1],['l',-1,0],['ul',-1,-1],['b',0,-1],['ur',1,-1],['s',1,0],['dr',1,1]];
  for(const [direction,dx,dy] of bearings) {
    await page.evaluate(({id,plot,dx,dy})=>{
      const e=Scene.find(p=>p.id===id);
      Scene.hallMove(e,...plot);
      Object.assign(e,{goal:[plot[0]+dx,plot[1]+dy],steps:0,wander:1,t:0});
    },{...setup,dx,dy});
    await page.waitForFunction(({id,plot,direction,dx,dy})=>{
      const e=Scene.find(p=>p.id===id);
      return e.dir===direction && e.x===plot[0]+dx && e.y===plot[1]+dy &&
        Math.sign(e.fx-plot[0])===dx && Math.sign(e.fy-plot[1])===dy && e.rendered?.creature;
    },{...setup,direction,dx,dy},{timeout:5000});
  }
  await screenshot(page,info,'shore-crab-diagonal-stride');
  // Follow the authored crab walk for a complete step. Its atlas contains
  // four independent drawings, separate from the painted creature gaits.
  await page.evaluate(({id,plot})=>{
    const e=Scene.find(p=>p.id===id),context=document.querySelector('#stage canvas.game').getContext('2d');
    const drawImage=context.drawImage,seen=new Set();
    if(e.spr.s.length!==4)throw Error('Shore crab walk atlas did not load');
    const headings=[['f',0,1],['dl',-1,1],['l',-1,0],['ul',-1,-1],['b',0,-1],['ur',1,-1],['s',1,0],['dr',1,1]];
    const [side,dx,dy]=headings.sort((a,b)=>Scene.projectHeading(b[1],b[2])[0]-Scene.projectHeading(a[1],a[2])[0])[0];
    context.drawImage=function(image,...args){
      if(e.tx!=null && e.dir===side && e.spr.s.includes(image))seen.add(image);
      return drawImage.call(this,image,...args);
    };
    window.crabStride={seen,restore:()=>{context.drawImage=drawImage;}};
    Scene.hallMove(e,...plot);
    Object.assign(e,{goal:[plot[0]+dx,plot[1]+dy],steps:0,t:0,walk:0});
  },setup);
  try{await page.waitForFunction(()=>crabStride.seen.size>=2,null,{timeout:6000});}
  finally{await page.evaluate(()=>crabStride.restore());}
  expect(errors).toEqual([]);
});

test('farm stock can choose its own steps inside a reserved homestead yard',async({page})=>{
  await open(page);
  const where=await page.evaluate(()=>{
    const m=Scene.debug().world,cow=m.ents.find(e=>e.r===1 && e.kind==='stock' && e.tpl==='s1');
    const at=Scene.safePosition([cow.x+4,cow.y+1],cow.r);
    Scene.hop(...at);
    window.pastureCow=cow;
    return {claimed:!!m.keep[cow.y*m.w+cow.x],yard:cow.yard};
  });
  expect(where.claimed).toBe(true);
  expect(where.yard).toHaveLength(4);
  const trip=await page.evaluate(()=>new Promise(resolve=>{
    const cow=window.pastureCow,m=Scene.debug().world,origin=cow.wd||0;
    const [left,top,right,bottom]=cow.yard,deadline=performance.now()+12000;
    const visited=new Set(),outside=new Set();
    function observe(){
      visited.add(cow.x+','+cow.y);
      if(cow.x<left || cow.x>right || cow.y<top || cow.y>bottom || m.solid[cow.y*m.w+cow.x])outside.add(cow.x+','+cow.y);
      // Shorten the pauses between decisions. The animal chooses each step.
      cow.t=Math.min(cow.t,.08);
      if((cow.wd||0)-origin>2 || performance.now()>deadline)
        resolve({travel:(cow.wd||0)-origin,visited:visited.size,outside:[...outside]});
      else requestAnimationFrame(observe);
    }
    observe();
  }));
  expect(trip.outside).toEqual([]);
  expect(trip.travel).toBeGreaterThan(2);
  expect(trip.visited).toBeGreaterThan(1);
});

async function placePaintedCreature(page,id,kind) {
    return page.evaluate(({id,kind})=>{
      if(kind==='dungeon')Dev.teleport({region:1,dungeon:0});
      if(kind==='flier')Dev.teleport({region:6});
      const {map}=Scene.debug();
      let e=map.ents.find(a=>kind==='stock'?a.kind==='stock'&&a.tpl===id:a.kind==='mon'&&(a.inst?.art||a.inst?.tpl)===id);
      if(!e && kind==='flier'){
        // Wild species selection is seeded and a cave may have no bat today.
        e=map.ents.find(a=>a.kind==='mon' && a.r===6);
        if(e)Object.assign(e,{inst:{tpl:id},name:Content.MONSTERS[id][0],sv:-1});
      }
      if(!e)throw Error('Missing resident '+id);
      if(kind==='flier'){
        // A large cave mushroom can cover the bat completely. Stage this
        // disposable encounter on a clear part of the same region's floor.
        const clear=(x,y)=>{
          const i=y*map.w+x;
          return map.reg[i]===6 && !map.keep[i] && !map.solid[i] && !map.occ.has(i) && map.t[i]!==4;
        };
        let spot;
        for(let radius=1;radius<=56&&!spot;radius++)for(let dy=-radius;dy<=radius&&!spot;dy++)for(let dx=-radius;dx<=radius&&!spot;dx++){
          if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue;
          const x=e.x+dx,y=e.y+dy;
          if(!clear(x,y)||!clear(x-1,y)||!clear(x+1,y))continue;
          if(map.props.some(p=>Math.abs(p.x-x)<=7 && p.y>=y-2 && p.y<=y+10))continue;
          if(map.blds.some(b=>b.x<=x+4 && b.x+b.w>=x-4 && b.y<=y+9 && b.y+b.h>=y-1))continue;
          if(map.ranges.some(range=>range.x<=x+3 && range.x+range.w>=x-3 &&
            range.y>=y-2 && range.y-range.h<=y+2))continue;
          if(Landscape.visible(map.landscape,x-3,y-1,x+3,y+5).some(plant=>!plant.ground))continue;
          let canopy=false;
          for(let v=-2;v<=11&&!canopy;v++)for(let u=-6;u<=6;u++)
            if(map.o[(y+v)*map.w+x+u]>0 && map.o[(y+v)*map.w+x+u]<4)canopy=true;
          if(!canopy)spot=[x,y];
        }
        if(!spot)throw Error('No open cave clearing for the bat');
        Scene.hallMove(e,...spot);
      }
      for(const a of map.ents) {
        a.busy=1; a.agg=0;
        if(a!==e && Math.hypot(a.x-e.x,a.y-e.y)<6)a.hidden=true;
      }
      const approach=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>{
        const i=y*map.w+x;
        return !map.solid[i] && !map.occ.has(i) && map.t[i]!==4;
      });
      if(!approach)throw Error('No approach for '+e.name);
      Scene.hallMove(e,e.x,e.y);
      Scene.hop(...approach);
      window.bearingSubject=e;
      window.paintedBearing=direction=>{
        const axes={f:[0,1],dl:[-1,1],l:[-1,0],ul:[-1,-1],b:[0,-1],ur:[1,-1],s:[1,0],dr:[1,1]};
        return LiveCombat.heading(...Scene.projectHeading(...axes[direction]));
      };
      return e.name;
    },{id,kind});
}

async function keepLegacyCreatureArt(page,id) {
  // These fixtures also cover legacy atlas fingerprints and procedural gait.
  // The illustrated tests below keep the default runtime art selection.
  await page.evaluate(id=>{delete IllustratedCreatureArt[id];},id);
}

for (const [id,kind] of [['s1','stock'], ['d11','dungeon']]) {
  test('painted creature bearings, ground contact and body taps · '+kind,async({page},info)=>{
    const errors=observeErrors(page);
    await open(page);
    if(kind!=='stock')await keepLegacyCreatureArt(page,id);
    const name=await placePaintedCreature(page,id,kind);
    await page.waitForFunction(()=>{
      const e=window.bearingSubject;
      const scene=Scene.debug();
      return e.spr?.ul && e.rendered && scene.labels.some(label=>label.e===e) &&
        (e.kind!=='stock' || scene.interactionTarget===e);
    });
    const result=await page.evaluate(async id=>{
      const e=window.bearingSubject,source=document.querySelector('#stage canvas.game');
      const {draw,cam,zoom}=Scene.debug();
      const keys=['f','dl','l','ul','b','ur','s','dr'];
      const frames=keys.map(key=>e.spr[key][0]);
      const fingerprint=image=>image.toDataURL();
      const entry=CreatureFacingArt.at[id],atlas=new Image();
      atlas.src='art/'+entry.file;
      await atlas.decode();
      const native=entry.views.map(([x,y,w,h],index)=>{
        const cell=document.createElement('canvas');cell.width=w;cell.height=h;
        cell.getContext('2d').drawImage(atlas,x,y,w,h,0,0,w,h);
        return fingerprint(cell)===fingerprint(frames[index]);
      });
      const matchMirror=(left,right)=>{
        const copy=document.createElement('canvas');copy.width=left.width;copy.height=left.height;
        const ctx=copy.getContext('2d');ctx.translate(copy.width,0);ctx.scale(-1,1);ctx.drawImage(left,0,0);
        return fingerprint(copy)===fingerprint(right);
      };
      const montage=document.createElement('canvas'),tile=116;
      montage.width=tile*4;montage.height=(tile+20)*2;
      const gallery=montage.getContext('2d'),sceneContext=source.getContext('2d'),poses=[],shown=new Set();
      let tap;
      for(const [i,key] of keys.entries()) {
        e.dir=key;
        const bearing=paintedBearing(key),image=e.spr[bearing][0],originalDraw=sceneContext.drawImage;
        shown.add(bearing);
        let painted=false;
        sceneContext.drawImage=function(sourceImage,...args){
          // A reflected world transform would swap an armed creature's hands
          // even if the renderer chose the correct source painting.
          if(sourceImage===image && this.getTransform().a>0)painted=true;
          return originalDraw.call(this,sourceImage,...args);
        };
        try {draw();} finally {sceneContext.drawImage=originalDraw;}
        const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
        let low=image.height,high=-1;
        for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(pixels[(y*image.width+x)*4+3]>45){
          low=Math.min(low,y);high=Math.max(high,y);
        }
        const body=e.rendered,height=body.bottom-body.topY;
        const label=Scene.debug().labels.find(label=>label.e===e);
        const stage=document.querySelector('#stage').getBoundingClientRect();
        tap={x:stage.left+(body.headX-cam.x)*zoom,y:stage.top+((body.topY+body.bottom)/2-cam.y)*zoom};
        const x=i%4*tile,y=Math.floor(i/4)*(tile+20);
        const [groundX,groundY]=Scene.projectGround(e.fx+.5,e.fy+.5).map(v=>v/zoom*3);
        gallery.drawImage(source,groundX-tile/2,groundY-tile+16,tile,tile,x,y,tile,tile);
        gallery.fillStyle='#242924';gallery.fillRect(x,y+tile,tile,20);
        gallery.fillStyle='white';gallery.font='14px sans-serif';gallery.textAlign='center';
        gallery.fillText(['S','SW','W','NW','N','NE','E','SE'][i],x+tile/2,y+tile+15);
        poses.push({painted,scale:height/(high-low),height,foot:body.bottom-cam.y-groundY/3,label:!!label});
      }
      const mirrored=[[1,7],[2,6],[3,5]].map(([a,b])=>matchMirror(frames[a],frames[b]));
      return {native,mirrored,shown:shown.size,unique:new Set(frames.map(fingerprint)).size,poses,tap,image:montage.toDataURL()};
    },id);
    expect(result.unique).toBe(8);
    expect(result.shown).toBe(8);
    expect(result.native).toEqual(Array(kind==='stock'?5:8).fill(true));
    expect(result.mirrored).toEqual(Array(3).fill(kind==='stock'));
    for(const pose of result.poses){
      expect(pose.painted).toBe(true);
      expect(pose.label).toBe(true);
      expect(pose.scale).toBeCloseTo(result.poses[0].scale,5);
      expect(Math.abs(pose.foot-result.poses[0].foot)).toBeLessThan(2);
      if(kind==='dungeon')expect(pose.height).toBeGreaterThanOrEqual(13.5);
    }
    const png=Buffer.from(result.image.split(',')[1],'base64');
    const file=info.outputPath(id+'-eight-views.png');
    await require('node:fs/promises').writeFile(file,png);
    await info.attach(id+'-eight-views',{path:file,contentType:'image/png'});
    if(info.project.use.hasTouch)await page.touchscreen.tap(result.tap.x,result.tap.y);
    else await page.mouse.click(result.tap.x,result.tap.y);
    if(kind==='stock')await expect(page.locator('#toast')).toContainText('cow goes back');
    else await expect(page.getByRole('button',{name:new RegExp(name+', Circle')})).toHaveAttribute('aria-pressed','true');
    expect(errors).toEqual([]);
  });
}

for(const [id,kind] of [['s1','stock'],['d11','dungeon'],['a29','flier']]) {
  test('painted creature stride moves its limbs across eight bearings · '+kind,async({page},info)=>{
    const errors=observeErrors(page);
    await open(page);
    if(kind!=='stock')await keepLegacyCreatureArt(page,id);
    await placePaintedCreature(page,id,kind);
    await page.waitForFunction(()=>{
      const scene=Scene.debug(),world=document.querySelector('#stage canvas.game').getContext('2d');
      if(scene.map.pending || !bearingSubject.spr?.ul || !bearingSubject.rendered?.creature ||
        !scene.labels.some(label=>label.e===bearingSubject))return false;
      // The staged transition can keep painting over an already loaded actor.
      // Capture only after the full-screen fade pass has cleared.
      const original=world.fillRect;
      let fading=false;
      world.fillRect=function(x,y,w,h){
        if(x===0 && y===0 && w*3>=world.canvas.width-3 && h*3>=world.canvas.height-3 &&
          (this.fillStyle==='#050709' || /^rgba?\(5,\s*7,\s*9[,)]/.test(this.fillStyle)))fading=true;
        return original.call(this,x,y,w,h);
      };
      try{scene.draw();}finally{world.fillRect=original;}
      return !fading;
    });
    const result=await page.evaluate(({id,kind})=>{
      const e=bearingSubject,stage=document.querySelector('#stage canvas.game'),world=stage.getContext('2d');
      const {cam,draw,zoom}=Scene.debug(),keys=['f','dl','l','ul','b','ur','s','dr'];
      const card=106,board=document.createElement('canvas');
      board.width=card*6;board.height=(card+18)*4;
      const gallery=board.getContext('2d'),rows=[];
      const stride=CreatureMotion.stride(id);
      const data=image=>image.getContext('2d').getImageData(0,0,image.width,image.height).data;
      function changedPixel(first,second,p) {
        if(Math.max(first[p+3],second[p+3])<=45)return false;
        for(let c=0;c<4;c++)if(Math.abs(first[p+c]-second[p+c])>18)return true;
        return false;
      }
      function drawFrame(image) {
        const original=world.drawImage;
        let location=null;
        world.drawImage=function(actor,...args){
          if(actor===image && this.getTransform().a>0)location=args;
          return original.call(this,actor,...args);
        };
        try{draw();}finally{world.drawImage=original;}
        if(!location)throw Error('Game did not paint '+id+' '+e.dir+' at distance '+e.wd);
        return {location,foot:e.rendered.bottom};
      }
      const shown=new Set();
      for(const [i,key] of keys.entries()) {
        const bearing=paintedBearing(key);
        shown.add(bearing);
        const base=e.spr[bearing][0],neutral=data(base),bounds={x:base.width,y:base.height,r:0,b:0};
        for(let y=0;y<base.height;y++)for(let x=0;x<base.width;x++)if(neutral[(y*base.width+x)*4+3]>45){
          bounds.x=Math.min(x,bounds.x);bounds.y=Math.min(y,bounds.y);
          bounds.r=Math.max(x,bounds.r);bounds.b=Math.max(y,bounds.b);
        }
        e.dir=key;e.tx=null;e.wd=0;
        const rest=drawFrame(base),frames=[],contacts=[];
        if(kind==='flier' && key==='f'){
          const rect=rest.location.map(n=>Math.round(n*3)),visible=world.getImageData(...rect).data;
          e.hidden=true;
          let behind;
          try{draw();behind=world.getImageData(...rect).data;}finally{e.hidden=false;}
          let expected=0,painted=0;
          for(let y=0;y<rect[3];y++)for(let x=0;x<rect[2];x++){
            const u=Math.floor(x*base.width/rect[2]),v=Math.floor(y*base.height/rect[3]);
            if(neutral[(v*base.width+u)*4+3]<160)continue;
            expected++;
            const p=(y*rect[2]+x)*4;
            if([0,1,2].some(c=>Math.abs(visible[p+c]-behind[p+c])>10))painted++;
          }
          if(painted<expected*.66)throw Error('Scenery obscures the wings in the contact sheet');
        }
        // Hold the world coordinates fixed to compare just the artwork at the two footfalls.
        for(const [column,phase] of [0,.25,.75].entries()) {
          e.tx=phase?e.x:null;e.wd=stride*phase;
          const frame=phase?CreatureMotion.frame(id,bearing,base,e.wd):base;
          if(frame.width!==base.width || frame.height!==base.height)throw Error('Stride changed the ground registration');
          frames.push(frame);
          contacts.push(drawFrame(frame));
          const x=(i%2*3+column)*card,y=Math.floor(i/2)*(card+18);
          const [groundX,groundY]=Scene.projectGround(e.fx+.5,e.fy+.5).map(v=>v/zoom*3);
          gallery.drawImage(stage,groundX-card/2,groundY-card+12,card,card,x,y,card,card);
          gallery.fillStyle='#242924';gallery.fillRect(x,y+card,card,18);
          gallery.fillStyle='white';gallery.font='12px sans-serif';gallery.textAlign='center';
          gallery.fillText(['S','SW','W','NW','N','NE','E','SE'][i]+' '+['rest','A','B'][column],x+card/2,y+card+13);
        }
        const a=data(frames[1]),b=data(frames[2]);
        // The two profile paintings place the hook grip on opposite sides of the canvas.
        const grip=id==='d11'?({l:[16,43],s:[56,41]})[bearing]:null;
        let changes=0,limbs=0,headPixels=0,headChanges=0,gripChanges=0;
        for(let y=0;y<base.height;y++)for(let x=0;x<base.width;x++){
          const p=(y*base.width+x)*4;
          const across=changedPixel(a,b,p),changed=changedPixel(a,neutral,p)||changedPixel(b,neutral,p);
          const u=(x-bounds.x)/(bounds.r-bounds.x),v=(y-bounds.y)/(bounds.b-bounds.y);
          if(across){
            changes++;
            if(kind==='flier'?Math.abs(u-.5)>.20:v>.61)limbs++;
          }
          if(v<.24 && neutral[p+3]>100){headPixels++;if(changed)headChanges++;}
          if(grip && Math.abs(x-grip[0])<=2 && Math.abs(y-grip[1])<=2 && changed)gripChanges++;
        }
        e.tx=null;e.wd=stride*1.67;
        const idle=drawFrame(base);
        rows.push({key,changes,limbs,headPixels,headChanges,gripChanges,foot:contacts.map(c=>c.foot-rest.foot),
          idle:JSON.stringify(idle)===JSON.stringify(rest),phases:new Set(frames.map(f=>f.toDataURL())).size});
      }
      const e0=[e.x,e.y],{map,P}=Scene.debug();
      const next=[['s',1,0],['l',-1,0],['b',0,-1],['f',0,1]].find(([,dx,dy])=>{
        const x=e.x+dx,y=e.y+dy,idx=y*map.w+x;
        return !map.solid[idx] && !map.occ.has(idx) && map.t[idx]!==4 && (P.x!==x || P.y!==y);
      });
      if(!next)throw Error('No free step for '+e.name);
      const [dir,dx,dy]=next;
      Scene.hallMove(e,e.x+dx,e.y+dy);
      Object.assign(e,{fx:e0[0],fy:e0[1],tx:e.x,ty:e.y,dir,wd:0,wander:1,t:50,busy:0,agg:0});
      // Observe real movement updates without writing its distance again. Match the
      // rendered frame at its timestamp and reject a clock that advances while still.
      const bearing=paintedBearing(dir);
      const original=world.drawImage,observed=new Set(),base=e.spr[bearing][0];
      world.drawImage=function(image,...args){
        if(image!==base && e.tx!=null && e.wd>0 && Math.abs(e.wd-Math.hypot(e.fx-e0[0],e.fy-e0[1]))<.001 &&
          (image instanceof HTMLCanvasElement) && image.width===base.width && image.height===base.height &&
          image===CreatureMotion.frame(id,bearing,base,e.wd))observed.add(image);
        return original.call(this,image,...args);
      };
      window.gaitTrace={observed,restore:()=>{world.drawImage=original;}};
      return {rows,shown:shown.size,image:board.toDataURL()};
    },{id,kind});
    try{await page.waitForFunction(()=>gaitTrace.observed.size>=2,null,{timeout:8000});}
    finally{await page.evaluate(()=>gaitTrace.restore());}
    expect(result.shown).toBe(8);
    const idle=await page.evaluate(async()=>{
      const e=bearingSubject;
      Scene.hallMove(e,e.x,e.y);e.busy=1;
      const start=performance.now(),distance=e.wd,positions=new Set(),world=document.querySelector('#stage canvas.game').getContext('2d');
      const {cam}=Scene.debug();
      const frame=e.spr[paintedBearing(e.dir)][0],pixels=frame.getContext('2d').getImageData(0,0,frame.width,frame.height).data;
      let left=frame.width,right=0,bottom=0;
      for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width;x++)if(pixels[(y*frame.width+x)*4+3]>45){
        left=Math.min(left,x);right=Math.max(right,x);bottom=y;
      }
      const original=world.drawImage;
      world.drawImage=function(image,...args){
        if(image===frame){
          // Match the drawn silhouette to the subject's projected bounds.
          const x=args[0]+(left+right)/2*args[2]/frame.width+Math.round(cam.x*3)/3;
          const y=args[1]+bottom*args[3]/frame.height+Math.round(cam.y*3)/3;
          if(Math.abs(x-e.rendered.headX)<.34 && Math.abs(y-e.rendered.bottom)<.34)
            positions.add(Math.round(x*3)+','+Math.round(y*3));
        }
        return original.call(this,image,...args);
      };
      try{
        do { await new Promise(requestAnimationFrame); } while(performance.now()-start<750);
      }finally{world.drawImage=original;}
      return {poses:positions.size,stationary:e.wd===distance};
    });
    expect(idle).toEqual({poses:1,stationary:true});
    const file=info.outputPath(id+'-gait.png');
    await require('node:fs/promises').writeFile(file,Buffer.from(result.image.split(',')[1],'base64'));
    await info.attach(id+'-gait',{path:file,contentType:'image/png'});
    for(const row of result.rows){
      const label=id+' '+row.key;
      expect(row.phases,label).toBe(3);
      expect(row.changes,label).toBeGreaterThan(16);
      expect(row.limbs,label).toBeGreaterThan(row.changes*(kind==='flier'?.35:.58));
      expect(row.headPixels,label).toBeGreaterThan(6);
      expect(row.headChanges,label).toBeLessThan(row.headPixels*.15);
      expect(row.gripChanges,label).toBe(0);
      expect(row.idle,label).toBe(true);
      if(kind!=='flier')expect(Math.max(...row.foot.map(Math.abs)),label).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}

for(const [id,kind] of [['d11','dungeon'],['a29','flier']]) {
  test('illustrated creature draws its eight orientations and planted walk · '+kind,async({page},info)=>{
    const errors=observeErrors(page);
    await open(page);
    const name=await placePaintedCreature(page,id,kind);
    await page.waitForFunction(id=>{
      const {draw,map}=Scene.debug(),actor=bearingSubject;
      draw();
      return !map.pending && actor.rendered?.creature && Scene.debug().labels.some(label=>label.e===actor) &&
        NativeCreatureView.frame(IllustratedCreatureArt[id].walk,'f',0,performance.now());
    },id);
    const result=await page.evaluate(id=>{
      const e=bearingSubject,entry=IllustratedCreatureArt[id],ctx=document.querySelector('#stage canvas.game').getContext('2d');
      const {draw,cam,zoom}=Scene.debug(),seen=new Set();
      const diagonal=Scene.projectHeading(0,1)[0]!==0;
      const unit=entry.stride/(diagonal?Math.SQRT2:1)/entry.walk.columns;
      const original=ctx.drawImage;
      const result=[];
      for(const direction of IllustratedCreatureView.directions){
        e.dir=direction;
        const bearing=paintedBearing(direction);
        seen.add(bearing);
        const y=[];
        for(let phase=0;phase<=entry.walk.columns;phase++){
          e.tx=phase===entry.walk.columns?null:e.x+1;
          e.wd=(phase+.5)*unit;
          const expected=NativeCreatureView.frame(entry.walk,bearing,phase%entry.walk.columns,performance.now());
          let painted=false;
          ctx.drawImage=function(image,...coords){
            if(image===expected && this.getTransform().a>0)painted=true;
            return original.call(this,image,...coords);
          };
          try{draw();}finally{ctx.drawImage=original;}
          if(!painted)throw Error(id+' '+bearing+' did not draw phase '+phase);
          y.push(e.rendered.bottom);
        }
        result.push(Math.max(...y)-Math.min(...y));
      }
      const {headX,topY,bottom}=e.rendered;
      const stage=document.querySelector('#stage').getBoundingClientRect();
      return {bearings:seen.size, maxGroundDrift:Math.max(...result),
        tap:{x:stage.left+(headX-cam.x)*zoom,y:stage.top+((topY+bottom)/2-cam.y)*zoom}};
    },id);
    expect(result.bearings).toBe(8);
    expect(result.maxGroundDrift).toBeLessThanOrEqual(1);
    if(kind==='dungeon'){
      if(info.project.use.hasTouch)await page.touchscreen.tap(result.tap.x,result.tap.y);
      else await page.mouse.click(result.tap.x,result.tap.y);
      await expect(page.getByRole('button',{name:new RegExp(name+', Circle')})).toHaveAttribute('aria-pressed','true');
    }
    expect(errors).toEqual([]);
  });
}

module.exports={open,ready,run};

require('./creature-attacks');


if(process.env.BW_RECORD_COMBAT==='1')test.use({video:'on'});
test.describe('native SQL boost playback',()=>{
  test('a paused choice highlights supplies and recovery and spends one draught for one query',async({page},info)=>{
    const errors=observeErrors(page);
    if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
    await open(page);
    const press=locator=>info.project.use.hasTouch?locator.tap():locator.click();
    await page.evaluate(()=>{
      const world=__bw.A.worlds[__bw.A.world];
      world.sqlMastery=SqlMastery.fresh();
      Learning.introduce(__bw.A.learning||(__bw.A.learning=Learning.fresh()),Learning.CONCEPTS.map(item=>item.id));
      for(const circle of world.sqlMastery.circles)Object.assign(circle,{attempts:100,recent:Array(20).fill(1),masteredAt:Date.now()});
      Dev.grant({weapon:'magery'});
      Dev.skills({magery:80});
      Dev.resources({hp:20,mana:5});
      __bw.S.tonics=2;
      __bw.Combat.setSupply('draught');
      __bw.Combat.equip('hide',0);
      const [id]=Dev.spawn({monster:'b104'}),e=Scene.find(e=>e.id===id);
      e.agg=0;e.wander=0;
      __bw.Combat.selectTarget(e);
      __bw.render();
    });
    const control=page.locator('#combat-bar .combat-sql-control');
    const draught=page.locator('#combat-bar [data-id="supply"]');
    await press(control);
    await expect(page.locator('#combat-bar .boost-pause')).toBeInViewport({ratio:1});
    for(const id of ['supply','recover','basic.magery','hide'])
      await expect(page.locator('#combat-bar [data-id="'+id+'"]')).toHaveAttribute('data-sql-bonus','20');
    if(info.project.name.startsWith('phone')){
      for(const width of [320,360,390]){
        await page.setViewportSize({width,height:720});
        const shortcuts=page.locator('#nav .nav-destinations');
        const dock=await shortcuts.boundingBox(), boost=await control.boundingBox();
        expect(boost.x+boost.width<=dock.x||boost.y+boost.height<=dock.y).toBe(true);
        const prompt=await page.locator('#combat-bar .boost-pause').boundingBox();
        expect(prompt.y+prompt.height).toBeLessThanOrEqual(boost.y);
        await control.tap({trial:true});
      }
    }
    await page.screenshot({path:info.outputPath('support-pause.jpg')});
    await press(draught);
    await expect(page.locator('.combat-query-ability[data-sql-mode="optional"]')).toContainText('+20% healing');
    await expect(page.locator('.sql-scroll-opening')).toHaveCount(0);
    await page.screenshot({path:info.outputPath('support-query.jpg')});
    const before=await page.evaluate(()=>[__bw.S.hp,__bw.S.tonics,__bw.F.task.sql,__bw.S.stats.q]);
    expect(before[1]).toBe(2);
    await run(page,before[2]);
    expect(await page.evaluate(()=>[__bw.S.hp,__bw.S.tonics,__bw.S.stats.q])).toEqual([before[0]+36,1,before[3]+1]);
    await expect(control).toHaveAttribute('aria-pressed','false');
    await expect(draught).toHaveClass(/recovering/);
    expect(errors).toEqual([]);
  });

  test('a ready attack sweeps gold, pauses through SQL and cooling, and keeps its static reduced-motion cue',async({page},info)=>{
    test.setTimeout(120000);
    const mobile=info.project.name.startsWith('phone');
    if(mobile)await page.setViewportSize({width:390,height:720});
    const errors=observeErrors(page);
    await open(page);
    const setup=await page.evaluate(()=>{
      Dev.grant({weapon:'magery'});
      Dev.resources({mana:Progression.maxMana(__bw.S)});
      const [id]=Dev.spawn({monster:'b104'}),target=Scene.find(e=>e.id===id);
      __bw.Combat.selectTarget(target);
      const combat=__bw.Combat.enemy(target);
      combat.hp=combat.max=300;
      target.agg=0;target.wander=0;combat.cooldown=100;
      return {id,circle:__bw.Combat.descriptor('basic.magery').sqlCircle,at:Scene.pos()};
    });
    const attack=page.locator('#combat-bar [data-id="basic.magery"]');
    const sql=page.locator('#combat-bar .combat-sql-control');
    const sqlState=page.locator('#combat-bar .combat-sql-state');
    const field=page.locator('[data-menu-page="combat"] textarea');
    const press=(button,options)=>mobile?button.tap(options):button.click(options);
    const capture=async name=>{
      const path=info.outputPath(name+'.jpg');
      await page.screenshot({path,animations:'allow',type:'jpeg',quality:88});
      await info.attach(name,{path,contentType:'image/jpeg'});
    };
    const armSeed=()=>page.evaluate(circle=>{
      const world=__bw.A.worlds[__bw.A.world];
      world.sqlMastery=SqlMastery.fresh();
      Learning.introduce(__bw.A.learning||(__bw.A.learning=Learning.fresh()),Learning.CONCEPTS.map(item=>item.id));
      Object.assign(world.sqlMastery.circles[circle],{attempts:30,recent:Array(20).fill(1),masteredAt:Date.now()});
      __bw.render();
    },setup.circle);
    if(mobile){
      const nav=page.getByRole('button',{name:'Settings',exact:true});
      const geometry=await nav.evaluate(node=>{
        // The compact bar extends the touch area to the safe edge. Keep the visible gear inset.
        const r=node.getBoundingClientRect(),x=r.left+r.width/2;
        const safeTop=parseFloat(getComputedStyle(document.querySelector('#app')).paddingTop);
        return {top:r.top-safeTop,gearTop:node.querySelector('.slot').getBoundingClientRect().top-safeTop,
          width:r.width,height:r.height,target:[r.top+1,r.top+4,r.bottom-1].every(y=>node.contains(document.elementFromPoint(x,y)))};
      });
      expect(geometry.top).toBeGreaterThanOrEqual(0);
      expect(geometry.gearTop).toBeGreaterThanOrEqual(4);
      expect(geometry.width).toBeGreaterThanOrEqual(44);
      expect(geometry.height).toBeGreaterThanOrEqual(44);
      expect(geometry.target).toBe(true);
      const map=page.getByRole('button',{name:'Open map'});
      await expect(map).toBeInViewport({ratio:1});
      expect(await map.evaluate(node=>{
        const rect=node.getBoundingClientRect(),target=document.querySelector('#combat-target').getBoundingClientRect();
        return target.left>=rect.right&&node.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
      })).toBe(true);
    }
    const checkBoost=async()=>expect.poll(()=>sql.evaluate(node=>{
      const r=node.getBoundingClientRect(),face=node.firstElementChild.getBoundingClientRect();
      const attack=document.querySelector('#combat-bar .combat-basics button').getBoundingClientRect();
      const beside=matchMedia('(min-width:560px) and (orientation:landscape)').matches;
      const task=document.querySelector('#tracked-task'),target=document.querySelector('#combat-target');
      const separated=!beside||!task||getComputedStyle(task).visibility==='hidden'||target.hidden||
        task.getBoundingClientRect().right<=target.getBoundingClientRect().left;
      return {
        compactSquare:r.width>=44&&r.width<=48&&Math.abs(r.width-r.height)<0.5&&r.height>=44,
        fullFace:Math.abs(face.width-r.width)<0.5&&Math.abs(face.height-r.height)<0.5,
        hitTarget:node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
        aligned:beside?r.right<=attack.left&&attack.left-r.right<=16&&Math.abs(r.top-attack.top)<8:r.bottom<=attack.top,
        separated,
      };
    })).toEqual({compactSquare:true,fullFace:true,hitTarget:true,aligned:true,separated:true});
    await checkBoost();
    await capture('resting');
    if(mobile){
      await page.setViewportSize({width:844,height:390});
      await checkBoost();
      await capture('gold-resting-844x390');
      await page.setViewportSize({width:390,height:720});
    }
    await press(attack);
    await expect(field).toBeVisible();
    await expect(page.locator('.combat-query-ability[data-sql-mode="required"]')).toContainText('SQL required');
    await field.fill('SELECT draft');
    await press(page.locator('[data-menu-page="combat"] [data-menu-action="close"]'));
    const firstCue=page.locator('#combat-bar .combat-first-cue');
    await expect(firstCue).toHaveText('Attacks repeat. Tap again to stop. Required SQL opens automatically.');
    await expect(firstCue).toBeInViewport({ratio:1});
    expect(await firstCue.evaluate(node=>{
      const rect=node.getBoundingClientRect(),control=node.parentElement.querySelector('button').getBoundingClientRect();
      return getComputedStyle(node).pointerEvents==='none'&&(rect.bottom<=control.top||rect.right<=control.left);
    })).toBe(true);
    await capture('first-fight-cue');
    expect(await page.evaluate(()=>{
      const account=ProgressionSnapshots.accountFrom(JSON.parse(localStorage.getItem(ProgressionSnapshots.DEVICE_KEY)));
      return account?.worlds[__bw.A.world].slots.find(slot=>slot?.uid===__bw.S.uid)?.combatSequenceCue;
    })).toBe(true);
    await expect(field).toBeHidden();
    await expect(page.locator('#combat-bar .combat-stop')).toHaveCount(0);
    await expect(attack).toHaveAttribute('aria-pressed','false');
    await expect(sql).not.toHaveClass(/required/);
    expect(await sql.locator('span').evaluate(node=>getComputedStyle(node,'::before').content)).not.toBe('"!"');
    await press(attack);
    await expect(field).toHaveValue('SELECT draft');
    await press(page.locator('[data-menu-page="combat"] [data-menu-action="close"]'));
    await expect(firstCue).toBeHidden({timeout:6500});
    const previous=await page.evaluateHandle(()=>({actor:__bw.S,world:Scene.debug().world}));
    try{
      await reloadThroughSaveCode(page,press);
      await require('./intro-helper').waitForSavedCharacter(page);
      // Import replaces both the actor and the surface. Do not spawn into a
      // scene that can still be discarded by the entry handoff.
      await page.waitForFunction(old=>{
        const {map,world,viewSettled}=Scene.debug();
        return __bw.S!==old.actor&&world!==old.world&&map===world&&viewSettled&&
          document.querySelector('#artload[hidden]')&&document.querySelector('#app:not([inert])');
      },previous,{timeout:15000});
      expect(await page.evaluate(old=>__bw.S!==old.actor&&__bw.S.combatSequenceCue===true,previous)).toBe(true);
    }finally{
      await previous.dispose();
    }
    const restoredTarget=await page.evaluate(()=>{
      const [id]=Dev.spawn({monster:'b104'}),target=Scene.find(e=>e.id===id);
      if(!target||!__bw.Combat.selectTarget(target))throw Error('Could not select the reloaded combat target');
      return id;
    });
    await page.waitForFunction(id=>{
      const action=__bw.Combat.descriptor('basic.magery');
      return action.ready&&action.targetId===id&&Boolean(Scene.find(e=>e.id===id));
    },restoredTarget,{timeout:15000});
    await press(attack);
    await expect(field).toBeVisible();
    await expect(firstCue).toBeHidden();
    await press(page.locator('[data-menu-page="combat"] [data-menu-action="close"]'));
    await page.evaluate(()=>{
      // Keep the verified reloaded actor. Only the next fixture's pending
      // decision should start fresh before it seeds household mastery.
      __bw.Combat.resetBout();
      delete __bw.S.combatDecisions;
      Dev.grant({weapon:'magery'});Dev.resources({mana:Progression.maxMana(__bw.S)});
      const [id]=Dev.spawn({monster:'b104'}),e=Scene.find(e=>e.id===id);
      __bw.Combat.selectTarget(e);
      const combat=__bw.Combat.enemy(e);
      combat.hp=combat.max=400;e.agg=0;e.wander=0;combat.cooldown=100;
    });
    await armSeed();
    await expect(sql).toHaveAccessibleName('SQL boost');
    await expect(sql).toHaveText('SQL');
    expect(await sql.locator('span').evaluate(node=>getComputedStyle(node,'::before').clipPath)).toMatch(/^polygon/);
    const before=await page.evaluate(()=>({at:Scene.pos(),mana:__bw.S.mana}));
    await press(sql);
    await expect(sql).toHaveAttribute('aria-pressed','true');
    await expect(attack).toHaveAttribute('data-sql-bonus','20');
    await expect(sql).toHaveAccessibleName('Cancel SQL boost');
    await expect(sql).toHaveText('SQL');
    await expect(firstCue).toBeHidden();
    await expect(sqlState).toHaveCSS('clip-path','inset(50%)');
    const pause=page.locator('#combat-bar .boost-pause');
    await expect(pause).toBeInViewport({ratio:1});
    await expect(pause).toContainText('Time paused');
    await expect(pause).toContainText('Select an action to boost');
    await expect(field).toBeHidden();
    const clocks=()=>page.evaluate(()=>[Scene.tacticalTime(),__bw.A.worlds[__bw.A.world].calendar.elapsedMs]);
    const time=await clocks();
    await expect(attack).toHaveAccessibleName(/\+20% damage/);
    const movement=await attack.evaluate(async button=>{
      const read=()=>({name:getComputedStyle(button,'::before').animationName,
        x:parseFloat(getComputedStyle(button,'::before').backgroundPositionX)});
      const values=[read()];
      // Include one complete sweep, even when armed during the pause between passes.
      for(let i=0;i<40;i++){
        await new Promise(resolve=>setTimeout(resolve,70));
        values.push(read());
      }
      return {name:values[0].name,range:Math.max(...values.map(v=>v.x))-Math.min(...values.map(v=>v.x))};
    });
    expect(movement.name).toBe('sql-gold-sheen');
    expect(movement.range).toBeGreaterThan(15);
    expect(await clocks()).toEqual(time);
    await capture('gold-active');
    await press(sql);
    await expect(sql).toHaveAttribute('aria-pressed','false');
    await expect(attack).not.toHaveAttribute('data-sql-bonus','20');
    expect(await page.evaluate(()=>({at:Scene.pos(),mana:__bw.S.mana}))).toEqual(before);
    await press(sql);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(attack).toHaveAttribute('data-sql-bonus','20');
    expect(await attack.evaluate(button=>getComputedStyle(button,'::before').animationName)).toBe('none');
    expect(await attack.evaluate(button=>getComputedStyle(button,'::after').content.replace(/["\s]/g,''))).toBe('+20%');
    await capture('reduced-motion');
    await page.emulateMedia({reducedMotion:'no-preference'});
    if(mobile){
      for(const width of [720,844]){
        await page.setViewportSize({width,height:390});
        await expect(sql).toBeInViewport({ratio:1});
        await expect(attack).toHaveAttribute('data-sql-bonus','20');
        await expect.poll(()=>sql.evaluate(node=>{
          const r=node.getBoundingClientRect();
          const center=[r.x+r.width/2,r.y+r.height/2];
          const nav=document.querySelector('#nav .nav-destinations').getBoundingClientRect();
          return node.contains(document.elementFromPoint(...center))&&
            (r.right<=nav.left||nav.right<=r.left||r.bottom<=nav.top||nav.bottom<=r.top);
        })).toBe(true);
        await expect(pause).toBeInViewport({ratio:1});
        await checkBoost();
        await capture('gold-'+width+'x390');
      }
      await page.setViewportSize({width:390,height:720});
    }
    await press(attack);
    await expect(field).toBeVisible();
    await expect(page.locator('[data-menu-page="combat"]')).toContainText('Optional boost');
    expect(await page.evaluate(()=>__bw.S.mana)).toBe(before.mana);
    // Stop with the real basic button during recovery. Hold the scene after
    // the first automatic swing so the harness cannot let a second swing fire.
    await page.evaluate(()=>{
      const combat=__bw.Combat,tick=combat.tick;
      window.restoreBoostPlaybackFixture=()=>{
        combat.tick=tick;
        Scene.resume();
        delete window.restoreBoostPlaybackFixture;
      };
      combat.tick=function(...args){
        tick.apply(this,args);
        const {pips,bonusPercent,repeating}=combat.snapshot().sequence;
        if(pips===4&&bonusPercent===20&&repeating){
          combat.tick=tick;
          Scene.pause();
        }
      };
    });
    try{
      await run(page,await page.evaluate(()=>__bw.F.task.sql));
      await expect(attack.locator('.attack-pips.gold .filled')).toHaveCount(4);
      await expect(attack).toHaveAttribute('aria-pressed','true');
      await expect(attack).toHaveClass(/recovering/);
      expect(await page.evaluate(()=>__bw.S.mana)).toBe(before.mana-3);
      await expect(attack).toHaveAttribute('aria-disabled','false');
      await attack.evaluate(button=>button.addEventListener('pointerdown',()=>Scene.resume(),{once:true}));
      await press(attack);
      await expect(attack).toHaveAttribute('aria-pressed','false');
      await expect.poll(()=>page.evaluate(()=>{
        const {pips,bonusPercent,repeating}=__bw.Combat.snapshot().sequence;
        return {pips,bonusPercent,repeating};
      })).toEqual({pips:4,bonusPercent:20,repeating:false});
    }finally{
      await page.evaluate(()=>window.restoreBoostPlaybackFixture());
    }
    await expect(attack).toHaveAttribute('data-sql-bonus','20');
    await expect(attack).toHaveClass(/sql-earned/);
    expect(await attack.evaluate(button=>getComputedStyle(button,'::before').animationName)).toBe('none');
    await capture('gold-cooling');
    await expect(attack).not.toHaveClass(/recovering/);
    await expect(attack).toHaveAttribute('data-sql-bonus','20');
    await capture('gold-ready-again');
    await press(sql);
    await expect(pause).toBeVisible();
    await expect(field).toBeHidden();
    await press(attack);
    await expect(field).toBeVisible();
    await run(page,'SELECT 999 AS wrong');
    await expect(sqlState).toHaveCSS('clip-path','inset(50%)');
    await expect(sqlState).toHaveText('5 attacks until attack boost');
    await expect(sql).toHaveAccessibleName('SQL boost · Attack bonus available after 5 attacks');
    await expect(sql).toHaveAttribute('aria-disabled','false');
    await press(sql);
    await expect(attack).toHaveAttribute('inert','');
    await expect(attack).not.toHaveAttribute('data-sql-bonus','20');
    await expect(page.locator('#combat-bar [data-id="recover"]')).toHaveAttribute('data-sql-bonus','20');
    await press(sql);
    await expect(attack).toHaveAttribute('data-sql-bonus','20');
    await capture('failed-refresh-keeps-gold');
    await press(attack);
    await expect.poll(()=>page.evaluate(()=>{
      const {bonusPercent,retry}=__bw.Combat.snapshot().sequence;
      return {bonusPercent,retry};
    }),{timeout:15000}).toEqual({bonusPercent:0,retry:1});
    await expect(attack).not.toHaveAttribute('data-sql-bonus','20');
    await expect(sqlState).toHaveText('1 attack until attack boost');
    await expect(sql).toHaveAccessibleName('SQL boost · Attack bonus available after 1 attack');
    await expect(sql).toHaveAttribute('aria-disabled','true');
    await capture('gold-expired');
    expect(errors).toEqual([]);
  });
});


test('native Circle 0 mastery prompt prioritizes the outstanding projection and preserves guided selection',async({page})=>{
  test.setTimeout(90000);
  await open(page);
  const setup=()=>page.evaluate(()=>{
    Dev.grant({weapon:'magery'});
    Dev.resources({mana:Progression.maxMana(__bw.S)});
    const [id]=Dev.spawn({monster:'b102'}), target=Scene.find(e=>e.id===id);
    target.agg=0;target.wander=0;
    __bw.Combat.selectTarget(target);
    const enemy=__bw.Combat.enemy(target);
    enemy.hp=enemy.max=300;enemy.cooldown=100;
    const world=__bw.A.worlds[__bw.A.world];
    world.learning ||= Learning.fresh();
    world.learning.ready.select=true;
    world.learning.introduced.select=true;
    world.sqlMastery=SqlMastery.fresh();
    Object.assign(world.sqlMastery.circles[0],{attempts:10,recent:Array(10).fill(1)});
    world.sqlMastery.beginner={named:['stations','courses'],all:['weights']};
    const owner=(__bw.A.world+':'+__bw.S.uid).replace(/[^A-Za-z0-9_.:@-]/g,'_').slice(0,40);
    let serial=1;
    while(SqlMastery.actionRoll('combat:'+owner+':basic:'+serial)>=0.2)serial++;
    __bw.S.combatDecisions={serial:serial-1,pending:{}};
    return {id,circle:__bw.Combat.descriptor('basic.magery').sqlCircle};
  });
  const attack=page.locator('#combat-bar [data-id="basic.magery"]');
  expect((await setup()).circle).toBe(0);
  await attack.click();
  await expect(page.locator('.combat-query-ability')).toContainText('SQL required');
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeVisible();
  expect(await page.evaluate(()=>({circle:__bw.F.task.r,form:Learning.projectionForm(__bw.F.task.sql)}))).toEqual({circle:0,form:'all'});

  await page.locator('[data-menu-page="combat"] [data-menu-action="close"]').click();
  await page.evaluate(()=>Dev.reset(1));
  const guided=await setup();
  await page.evaluate(id=>{
    Scene.find(e=>e.id===id).tutorial=true;
    const original=Learning.next;
    Learning.next=(state,options)=>{
      window.guidedSqlOptions={exactCircle:options.exactCircle??false,beginnerCreature:options.beginnerCreature??false,
        preferred:(options.priorityConcepts||[]).length};
      return original(state,options);
    };
  },guided.id);
  await attack.click();
  await expect(page.locator('[data-menu-page="combat"] textarea')).toBeVisible();
  expect(await page.evaluate(()=>window.guidedSqlOptions)).toEqual({exactCircle:false,beginnerCreature:true,preferred:0});
});
test('combat Run identifies unfinished Assist fields without charging a turn and grades real attempts',async({page},info)=>{
  const errors=observeErrors(page);
  const press=(control,options)=>info.project.use.hasTouch?control.tap(options):control.click(options);
  await open(page);
  await page.evaluate(()=>{
    Dev.skills({magery:80});
    Dev.grant({weapon:'magery'});
    const [id]=Dev.spawn({monster:'b104'});
    const enemy=Scene.find(e=>e.id===id);
    __bw.Combat.selectTarget(enemy);
    __bw.Combat.begin('basic.magery');
  });
  const panel=registeredPage(page,'combat');
  const query=panel.getByRole('textbox',{name:'SQL query'});
  const run=panel.locator('button[data-menu-action="combat.submit"]');
  const warning=panel.locator('.sql-run-message');
  const resources=()=>page.evaluate(()=>[__bw.S.stats.q,__bw.F.round,__bw.S.mana,__bw.S.stamina,__bw.F.foe.hp]);
  const before=await resources();
  await press(run);
  await expect(warning).toHaveText('Write a query first.');
  await expect(warning).toBeInViewport();
  await press(panel.locator('button[data-menu-action="combat.assist"]'));
  // Use the same two-field template across randomized regional questions.
  await query.fill('SELECT ⟦columns⟧ FROM ⟦table⟧');
  await press(run);
  await expect(warning).toHaveText('Choose your columns.');
  await expect(warning).toBeInViewport();
  await screenshot(page,info,'assist-field');
  const slots=panel.locator('.combat-query-highlight .s-gap');
  await expect(slots).toHaveText(['⟦columns⟧','⟦table⟧']);
  const tapSlot=async(index,edge)=>{
    const [slot,box]=await Promise.all([slots.nth(index).boundingBox(),query.boundingBox()]);
    await press(query,{position:{x:slot.x-box.x+(edge==='left'?2:slot.width-2),y:slot.y-box.y+slot.height/2}});
  };
  const selected=()=>query.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd));
  await tapSlot(1,'right');
  await expect.poll(selected).toBe('⟦table⟧');
  await press(panel.getByRole('button',{name:'Delete last character'}));
  await expect(query).toHaveValue('SELECT ⟦columns⟧ FROM ');
  await query.fill('SELECT ⟦columns⟧ FROM ⟦table⟧');
  await tapSlot(0,'left');
  await expect.poll(selected).toBe('⟦columns⟧');
  const column=panel.locator('[aria-label^="Insert column "]').first();
  const field=await column.textContent();
  await press(column);
  expect((await query.inputValue()).replace(/ +/g,' ')).toBe('SELECT '+field+' FROM ⟦table⟧');
  await press(run);
  await expect(warning).toHaveText('Choose a table.');
  const table=panel.locator('[aria-label^="Insert table "]').first();
  await expect(table).toHaveClass(/sql-table-key/);
  await press(table);
  expect((await query.inputValue()).trim().replace(/ +/g,' ')).toBe('SELECT '+field+' FROM '+await table.textContent());
  await expect(warning).toBeHidden();
  await query.fill('SELECT 42⟧');
  await press(run);
  await expect(warning).toHaveText('Remove the extra bracket.');
  await press(panel.getByRole('button',{name:'Delete last character'}));
  await expect(query).toHaveValue('SELECT 42');
  expect(await resources()).toEqual(before);
  await query.fill('SELEC 42');
  await expect(query).toHaveCSS('caret-color','rgba(0, 0, 0, 0)');
  await expect(panel.locator('.combat-query-highlight .caret')).toHaveCount(1);
  await press(run);
  await expect.poll(()=>page.evaluate(()=>__bw.F.fixed)).toBe(1);
  await query.fill('SELECT 42');
  await press(run);
  await expect.poll(()=>page.evaluate(()=>__bw.F?.res?.grade)).toBe('wrong');
  expect(await page.evaluate(()=>__bw.S.stats.q)).toBe(before[0]+2);
  expect(errors).toEqual([]);
});

test('live combat: opening loot inside a combat tick keeps one scene loop per frame',async({page})=>{
  const errors=observeErrors(page);
  await open(page);
  const satchel=registeredPage(page,'loot');
  const sample=()=>page.evaluate(async()=>{
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    await frame();
    Scene.startFrameCapture();
    try{
      for(let i=0;i<7;i++)await frame();
      return Scene.finishFrameCapture().intervalsMs;
    }finally{
      if(Scene.frameCaptureActive())Scene.finishFrameCapture();
    }
  });
  const expectRunning=async()=>{
    const intervals=await sample();
    expect(intervals,'one scene update per display frame').toHaveLength(6);
    expect(intervals.every(ms=>ms>0)).toBe(true);
  };
  await expectRunning();
  for(let i=0;i<3;i++){
    const restore=await page.evaluateHandle(()=>{
      const [id]=Dev.spawn({monster:'b104'});
      const body=Scene.find(e=>e.id===id);
      const host=__bw.HOST, tick=host.combatTick;
      // Automatic attacks can open a satchel before the frame finishes.
      host.combatTick=(...args)=>{
        host.combatTick=tick;
        tick(...args);
        Scene.corpse(body,{gold:15,items:[]});
        host.interact(body);
      };
      return ()=>{host.combatTick=tick;};
    });
    try{await expect(satchel).toBeVisible();}
    finally{await restore.evaluate(fn=>fn());await restore.dispose();}
    await expectRunning();
    await satchel.getByRole('button',{name:'Close',exact:true}).click();
    await expect(satchel).toBeHidden();
    await expectRunning();
  }
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const bag=registeredPage(page,'bag.items');
  await expect(bag).toBeVisible();
  expect(await sample()).toEqual([]);
  await bag.getByRole('button',{name:'Close',exact:true}).click();
  await expect(bag).toBeHidden();
  await expectRunning();
  expect(errors).toEqual([]);
});
