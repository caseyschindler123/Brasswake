'use strict';
const { test, before }=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const load=id=>require('../src/'+id);
const Worlds=load('character_worlds'), Saves=load('progression_snapshots');
const Calendar=load('world_calendar'), Engine=load('engine');
const Campaign=load('pilgrimage_campaign'), Competition=load('pilgrimage_competition');
const Trips=load('pilgrimage_expeditions'), Play=load('pilgrimage_play'), State=load('pilgrimage_state');
const rules={campaign:Campaign,competition:Competition,expeditions:Trips};
const code=fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8');
const section=(a,b)=>{
  const i=code.indexOf(a), j=code.indexOf(b,i+1);
  assert.ok(i>=0 && j>i,a);
  return code.slice(i,j);
};
before(async()=>{
  const lib=await require('sql.js/dist/sql-asm.js')();
  Engine.init(lib,{build:sql=>new sql.Database()});
});

function player(uid) {
  return {v:8,uid,path:'warrior',name:'Robin',progression:{era:1},inv:[],gold:35,seen:{},met:{},
    hp:32,mana:8,stamina:12,bandages:2,region:1,tut:0,rev:1,firstDay:{stage:'dojo'}};
}
function roster() {
  const a=Worlds.fresh();
  a.cur=a.main=0;
  a.slots[0]=player('main-id');
  for(let i=1;i<5;i++)a.slots[i]=player('slot-'+i);
  a.worlds[0].calendar.elapsedMs=Calendar.phaseStart(1,'day');
  return State.migrate(a,rules);
}
const reload=a=>{
  const account=Saves.accountFrom(JSON.parse(JSON.stringify(a)));
  assert.ok(account,'saved state must remain loadable');
  return State.migrate(Worlds.normalize(account),rules);
};
function study(a,place='practice') {
  const world=a.worlds[0], s=a.slots[0];
  const ctx={worldId:0,characterId:s.uid,isMain:true,region:1,place,name:s.name,startingClass:s.path,day:1};
  const update=(method,input)=>{
    const result=Play.stage({personal:s.pilgrimage,shared:world.pilgrimage,player:s,world},ctx,method,input,Engine.grade);
    assert.ok(result.ok,method);
    return result;
  };
  return {ctx,update,read:()=>Play.current(s,world,ctx)};
}
function opening(a,accept=true) {
  const {read,update}=study(a);
  for (const id of ['M-05','M-06','M-07']) {
    update('open',id);
    for (let n=0;read() && n<100;n++) {
      const beat=read();
      if (beat.kind==='lesson') {
        const send=(action,value,sql)=>update('submitLesson',{revision:read().revision,id:beat.lessonId,action,value,sql});
        send('demonstrate'); send('row','104'); send('heading','order_date');
        assert.ok(send('run',null,'SELECT order_date FROM orders').passed);
      } else {
        const choice=beat.cursor==='choice:invitation'?(accept?'accept':'defer'):beat.choices?.[0]?.id;
        update('advance',Play.move(beat,{action:beat.action,choice}));
      }
    }
    assert.equal(a.slots[0].pilgrimage.campaign.active,'');
  }
}
test('returning to an unanswered invitation survives acceptance, the reply and a fresh read',()=>{
  let a=roster();
  opening(a,false);
  const original=a.slots[0].gold;
  a=reload(a);
  let api=study(a);
  api.update('open','invitation');
  api.update('advance',Play.move(api.read()));
  api.update('advance',Play.move(api.read(),{choice:'accept'}));
  a=reload(a); api=study(a);
  assert.ok(api.read()?.text);
  api.update('advance',Play.move(api.read()));
  assert.ok(a.slots[0].pilgrimage.campaign.accepted);
  assert.equal(a.slots[0].gold,original);
});
test('native identity replies hand off once and an earned conversation checkpoint reloads on the same actor',()=>{
  const Prologue=load('prologue');
  const a=roster(),p=a.slots[0];
  p.gd=-1;
  p.prologue=Prologue.advance(Prologue.advance(Prologue.advance(Prologue.fresh(),'rescued'),'named',p.name),'home');
  p.pilgrimage.campaign=Campaign.normalize(null,p);
  assert.equal(p.prologue.phase,'recognition');
  const api=study(a,'ship');
  api.ctx.shipPhase=p.prologue.phase;
  api.update('open','M-01');
  const first=api.read();
  assert.equal(first.cursor,'line:33');
  api.update('advance',Play.move(first));
  const earned=api.read(),restored=reload(a);
  assert.notEqual(earned.cursor,first.cursor);
  assert.equal(restored.slots[0].uid,p.uid);
  assert.equal(restored.slots[0].name,p.name);
  const resumed=study(restored,'ship');
  resumed.ctx.shipPhase=restored.slots[0].prologue.phase;
  assert.deepEqual(resumed.read(),earned);
  resumed.update('advance',Play.move(earned));
  assert.notEqual(resumed.read().cursor,earned.cursor);
  assert.equal(restored.slots[1].pilgrimage.campaign.active,'');
});
test('the native ship gates remain pending until visited and landing releases the pier scene',()=>{
  let a=roster();
  const p=a.slots[0];
  p.prologue={...load('prologue').fresh(),named:true};
  p.pilgrimage.campaign=Campaign.normalize(null,p);
  for(const id of ['M-01','M-02','M-03','M-04']) {
    const api=study(a,'ship');
    api.update('open',id);
    for(let n=0;api.read() && n<100;n++) {
      const beat=api.read(), gate=Play.gate(beat,p.prologue);
      if (gate && !['arrival','walk'].includes(gate)) {
        assert.equal(Play.tool(beat),gate);
        assert.equal(load('prologue').toolFor[p.prologue.phase],gate);
        const world=a.worlds[0];
        assert.equal(Play.stage({personal:p.pilgrimage,shared:world.pilgrimage,player:p,world},api.ctx,
          'advance',Play.move(beat,{action:beat.action})),false);
        assert.equal(api.read().cursor,beat.cursor);
        p.prologue.tools.push(gate);
        assert.equal(Play.gate(beat,p.prologue),null);
      }
      if (beat.kind==='lesson') {
        assert.ok(api.update('submitLesson',{revision:beat.revision,id:'L1',action:'run',sql:'SELECT order_id FROM orders'}).passed);
      } else api.update('advance',Play.move(beat,{action:beat.action,choice:beat.choices?.[0]?.id,value:p.name}));
    }
  }
  assert.equal(p.seen['intro.cargo'],1);
  a=reload(a);
  const api=study(a,'pier');
  api.update('open','landing');
  assert.ok(api.read().text);
});

// Exercise production controller functions. Rendering and the combat result are supplied externally.
function controller(a,mode='official') {
  const noop=()=>{}, world=a.worlds[0], s=world.slots[world.cur], messages=[];
  const board={r:1,kind:'pilgrimageBoard',pilgrimageMode:mode};
  let reject=false, bytes;
  const context=vm.createContext({
    A:a,S:s,CE:board,ready:true,sceneOwner:s,sceneUp:true,loadError:false,PracticeBoot:{active:false},
    Q:null,F:null,DU:null,rankedBout:null,trackedCache:null,calendarSavedAt:0,deviceSave:{},Cloud:{},now:()=>42,
    PilgrimageCompetition:Competition,PilgrimageState:State,PilgrimagePlay:Play,PilgrimageCampaign:Campaign,
    PilgrimageExpeditions:Trips,WorldCalendar:Calendar,MenuActivityDojo:load('menu_activity_dojo'),
    PilgrimageCompetitionFight:load('pilgrimage_competition_fight'),Prologue:load('prologue'),
    menuScope:()=>({sessionId:'session'}),tName:r=>'Town '+r,
    Scene:{ents:()=>[board],find:fn=>[{pilgrimageSpectator:true,chase:1}].find(fn),
      theftFacts:()=>({distance:1}),inHall:()=>null,venueState:()=>null,venueGround:()=>null,
      inCave:()=>false,inShip:()=>false,inDungeon:()=>false,inInterior:()=>false,pos:()=>[1,2],
      pilgrimageSavePosition:()=>[1,2],beginPilgrimageBout:()=>({}),endPilgrimageBout:noop,combatEngage:noop},
    registeredMenus:{refresh:()=>({status:'ok'}),close:()=>({status:'ok'}),invalidate:noop},menuOk:()=>({status:'ok'}),
    menuRejected:reason=>({status:'rejected',reason}),linkS:noop,renderHud:noop,drawSaveStatus:noop,staleDevice:()=>false,
    maxHp:()=>50,maxStamina:()=>30,Progression:{maxMana:()=>15},CONCEAL:{},Sneaking:{reveal:noop},
    Combat:{resetBout:noop,prepare:noop},Sound:{sfx:noop},retireLiveFight:noop,toast:t=>messages.push(t),
    openPilgrimageAt:noop,structuredClone,commitDevice(data){if(reject)throw Error('quota');bytes=data;}
  });
  vm.runInContext([
    section('  function slotOut(', '  function loadA('),
    section('  function journeyTicket(', '  function pilgrimageDeepDefeat('),
    section('  function calendarWorld()', '  function calendarWeather('),
    code.match(/  const activePursuit=.*;/)[0],
    section('  function residentEncounter(', '  function presentDojoMaster('),
    section('  function markJournalRead(', '  function registeredJournalRecords('),
    section('  function studyActions(', '  function drawPilgrimage('),
    section('  function attachStudyInputs(', '  function storyCards('),
    section('  function householdTrophy(', '  function registeredPlacesEstateCommands('),
    section('  function curriculumPractical(', '  function curriculumRedeem('),
    section('  function beginFieldBout(', '  function finishRankedBout('),
    section('  let pendingWithdrawal=', '  function openSaveWarningBackup('),
    'globalThis.functions={registeredTournament,meetingCommand,finishFieldBout,householdTrophy,markJournalRead,localStudy,pilgrimageGreeting,replyToResident};'
  ].join('\n'),context);
  const api=context.functions;
  return {
    context,board, messages,actor:s,fail:flag=>{reject=flag;},saved:()=>JSON.parse(bytes),
    actions:()=>api.registeredTournament(board.r).actions,
    execute:action=>api.meetingCommand(action,board.r,s.pilgrimage.competition.revision),
    settle:win=>api.finishFieldBout(win,false)
  };
}
test('practice cannot enter an official draw and ambient spectators do not block the official board',()=>{
  const a=roster(); opening(a);
  const practice=controller(a,'practice');
  assert.equal(practice.execute('enter').status,'rejected');
  assert.ok(practice.actions().some(a=>a.id==='dojo.exhibition'&&!a.reason));
  const field=controller(a);
  assert.ok(field.actions().some(a=>a.id==='dojo.enter'&&!a.reason));
  let started=false;
  field.context.Scene.watchPilgrimageBout=()=>{started=true;return true;};
  field.context.registeredMenus.close=()=>({status:'blocked'});
  assert.equal(field.execute('watch').status,'blocked');
  assert.equal(started,false);
  field.context.registeredMenus.close=()=>({status:'ok'});
  assert.equal(field.execute('watch').status,'ok');
  assert.equal(started,true);
  assert.equal(field.execute('enter').status,'ok');
});
test('all eight meetings settle with campaign and household, interrupted results return to their bell',()=>{
  let a=roster(); opening(a);
  const start=a.slots[0].gold;
  for(let r=1;r<=8;r++) {
    const field=controller(a);
    field.board.r=r;
    const run=action=>{const response=field.execute(action);assert.equal(response.status,'ok',action+' '+r+' '+response.reason);};
    run('enter');
    if(r===1) {
      run('custom-private');
      assert.equal(field.execute('custom-odalys').status,'rejected');
    }
    for(let i=0;i<3;i++) {
      run('continue');
      field.actor.bandages=0;
      if(r===1 && i===0) {
        field.fail(true);field.settle(true);
        assert.equal(field.actor.pilgrimage.competition.draw.round,0);
        assert.equal(field.actor.bandages,2);
        field.fail(false);run('continue');
      }
      field.settle(true);
      assert.equal(field.actor.bandages,2);
      const p=field.actor.pilgrimage.competition;
      assert.equal(p.seen[p.latest.opponentId],1);
      const words=field.context.functions.registeredTournament(r).details;
      assert.doesNotMatch(words,/\[player\]|undefined/i);
      assert.equal(field.actor.hp,32);
      assert.ok(Saves.accountFrom(field.saved()));
    }
    assert.ok(field.actor.pilgrimage.competition.pendingAwards[r]);
    run('award');
    a=reload(a);
    assert.equal(Object.keys(a.slots[0].pilgrimage.campaign.slips).length,r);
    assert.equal(a.slots[0].gold,start+120*r*(r+1)/2);
  }
  assert.equal(a.worlds[0].pilgrimage.expeditions.title.author.uid,a.slots[0].uid);
  assert.ok(a.slots[0].pilgrimage.competition.title);
  assert.equal(a.slots[1].pilgrimage.competition.title,null);
  assert.equal(a.worlds[1].pilgrimage.expeditions.title,null);
});

test('the game scripts compile together in distribution order',()=>{
  const manifest=fs.readFileSync(path.join(__dirname,'../build.js'),'utf8').split('const js = [')[1].split('].map(r)')[0];
  const files=Array.from(manifest.matchAll(/'([^']+\.js)'/g),m=>m[1]);
  assert.ok(files.includes('game.js') && files.includes('pilgrimage_state.js'));
  new vm.Script(files.map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8')).join('\n'));
});

test('a failed result cannot satisfy the arms practical and the saved retry does',()=>{
  const a=roster();opening(a);
  const field=controller(a);
  field.actor.curriculumPractical={profession:'arms',earned:false};
  for(const command of ['enter','continue'])assert.equal(field.execute(command).status,'ok');
  field.fail(true);
  field.settle(true);
  assert.equal(field.actor.curriculumPractical.earned,false);
  field.fail(false);
  assert.equal(field.execute('continue').status,'ok');
  field.settle(true);
  assert.equal(field.saved().worlds[0].slots[0].curriculumPractical.earned,true);
});

test('everyone in a household can travel from each displayed trophy and a failed save leaves them home',()=>{
  const a=roster(), world=a.worlds[0];
  const shared=world.pilgrimage.expeditions;
  const pieces=[1,2].map(n=>({id:'table'+n,shape:'table',transform:{floor:0,kind:'floor',x:n,y:1,turn:0}}));
  const home={id:'home',furnishings:{v:1,pieces}};
  world.homes.push(home);
  const supports=()=>['top'];
  const slots=Trips.displays(home,0,supports);
  const geometry=load('furnishing_geometry');
  assert.equal(slots.length,8);
  for(const [i,slot] of slots.entries()){
    const tr=slot.transform, table=pieces.find(p=>p.id===tr.parent);
    assert.ok(geometry.placeProp('dining-table',table.transform,tr.surface,'cup',tr));
    assert.ok(Trips.recordDeepDefeat(shared,{region:i+1,floor:3,deepBoss:true,day:'2026-12-23',author:world.slots[0]}).ok);
  }
  function prepare(slot){
    world.cur=slot;
    const field=controller(a), c=field.context, arrivals=[];
    Object.assign(c,{HousingFurnishings:load('housing_furnishings'),homeById:id=>id===home.id?home:null,
      registeredPlacesVisit:()=>({homeId:home.id}),DG:null,PL:null,tab:'world',sel:1,render:()=>{}});
    c.Combat.active=()=>false;
    Object.assign(c.Scene,{
      householdContext:()=>({home,floor:0}),householdSurfaces:supports,householdReach:()=>true,
      householdCheck:piece=>piece.region?'':Trips.displayed(world.pilgrimage.expeditions,home,0,supports)
        .some(p=>p.surfaceId===piece.surfaceId)?'Occupied':'',
      traveling:()=>false,piloting:()=>false,dungeonReturn:r=>[11,r],
      load:(point,r)=>arrivals.push([Array.from(point),r])
    });
    return {...field,arrivals,act:(region,action='travel')=>c.functions.householdTrophy(action==='travel'?null:{},region,action)};
  }
  const owner=prepare(0);
  for(let r=1;r<=8;r++)assert.equal(owner.act(r,'display').status,'ok');
  assert.equal(Trips.displayed(world.pilgrimage.expeditions,home,0,supports).length,8);
  for(let slot=0;slot<5;slot++){
    const field=prepare(slot);
    field.fail(true);
    assert.equal(field.act(1).status,'rejected');
    assert.equal(field.arrivals.length,0);
    field.fail(false);
    for(let r=1;r<=8;r++){
      assert.equal(field.act(r).status,'ok');
      assert.deepEqual(field.arrivals.at(-1),[[11,r],r]);
      assert.deepEqual(field.saved().worlds[0].slots[slot].pos,[11,r]);
    }
    field.context.Scene.householdReach=()=>false;
    assert.equal(field.act(1).status,'rejected');
  }
  const again=reload(a).worlds[0].pilgrimage.expeditions;
  assert.equal(Trips.displayed(again,home,0,supports).length,8);
  Trips.clearSupport(again,home.id,'table1');
  assert.equal(Trips.displayed(again,home,0,supports).length,4);
  assert.equal(Trips.trophyCollection(again).length,8);
});

test('the controller persists discovered pages per reader and leaves failed reads unread',()=>{
  const a=roster(), world=a.worlds[0];
  assert.ok(Trips.recordActivity(world.pilgrimage.expeditions,{
    author:a.slots[0],kind:'fishing',subject:'fish-bellwater-tench',settled:true
  }).ok);
  const page=world.pilgrimage.expeditions.order[0];
  world.cur=2;
  const field=controller(a);
  const records=Play.reading(field.actor,world,{isMain:false});
  const record=records.find(row=>row.id==='field-'+page);
  assert.ok(record.drawings.length);
  field.fail(true);
  assert.equal(field.context.functions.markJournalRead(record.id),false);
  assert.equal(field.actor.pilgrimage.expeditions.read[page],undefined);
  field.fail(false);
  assert.equal(field.context.functions.markJournalRead(record.id),true);
  assert.equal(field.actor.pilgrimage.expeditions.read[page],true);
  assert.equal(a.slots[0].pilgrimage.expeditions.read[page],undefined);
  assert.equal(field.context.functions.markJournalRead('field-900'),false);
});

test('local study buttons run all eight exercises, retain drafts and display returned rows',()=>{
  const a=roster(); opening(a);
  const field=controller(a), c=field.context;
  let card,region,controls;
  // Mount the real shared editor. Replacing a card discards its controls,
  // so the next query can only come from the saved draft.
  const document={createElementNS(_ns,tag){return this.createElement(tag);},createElement(tag){
    const el={tag,ownerDocument:document,children:[],dataset:{},handlers:{},style:{},
      classList:{add(){},remove(){},toggle(){}},closest:()=>null,focus(){},remove(){},
      contains(child){return this.children.some(c=>c===child||c?.contains?.(child));},prepend(...items){this.children.unshift(...items);},
      append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
      setAttribute(name,value){this[name]=value;},getAttribute(name){return this[name];},
      addEventListener(name,action){this.handlers[name]=action;},scrollIntoView(){}};
    controls.push(el);
    return el;
  }};
  Object.assign(c,{Engine,document,
    storyCards:cards=>{card=cards[0];controls=[];},
    storyScene:{querySelector:key=>key==='#story-conversation-text'?document.createElement('section'):
      controls.find(el=>key==='textarea'?el.tag==='textarea':el.className===key.slice(1))}
  });
  c.Scene.inHall=()=>region;
  for(region=1;region<=8;region++){
    const id='L4-'+region;
    const actor={kind:'master',name:'Teacher',r:region};
    const run=label=>card.opts.find(o=>o.t===label).run();
    assert.ok(c.functions.localStudy(actor));
    run('Show example');
    const details=c.storyScene.querySelector('.sql-workbench-example');
    assert.equal(details.open,true);
    const example=details.children.find(el=>el.tag==='pre').textContent;
    const use=details.children.find(el=>el.textContent==='Use example query');
    use.handlers.click({preventDefault(){},stopPropagation(){}});
    assert.equal(c.storyScene.querySelector('textarea').value,example);
    run('Save draft');
    assert.equal(c.storyScene.querySelector('textarea').value,example);
    run('Run query');
    assert.ok(field.actor.pilgrimage.campaign.drafts[id].passed,id);
    if(region===1)assert.match(card.t,/10[1-4]/);
  }
  assert.ok(c.functions.localStudy({r:--region},'memory'));
  assert.ok(card.opts.some(o=>o.t==='Local exercise'));
});

test('a resident can answer a local topic once and stale choices cannot disclose private history',()=>{
  const a=roster(), field=controller(a),c=field.context;
  const actor={kind:'npc',name:'Bly Hobb',r:4};
  let response;
  Object.assign(c,{PilgrimageCampaignTowns:load('pilgrimage_campaign_towns'),TownQuests:{},
    calendarWeather:()=>({kind:'clear'}),townState:()=>({phase:'available'}),back:{},
    dlg:(e,line)=>{response=line;}});
  const topics=[];
  assert.ok(c.functions.pilgrimageGreeting(actor,false,topics));
  assert.ok(topics.length>0);
  const action=topics[0].d;
  assert.equal(c.functions.replyToResident(actor,{...action,choice:'tell'}).status,'rejected');
  field.fail(true);
  assert.equal(c.functions.replyToResident(actor,action).status,'rejected');
  assert.equal(response,undefined);
  field.fail(false);
  assert.equal(c.functions.replyToResident(actor,action).status,'ok');
  assert.ok(response);
  assert.equal(c.functions.replyToResident(actor,action).status,'rejected');
  assert.equal(a.slots[0].pilgrimage.campaign.disclosures[4],undefined);
});

test('a long existing owner identifier survives event creation, reward and reload',()=>{
  let a=roster();
  const main=a.slots[0];
  delete main.pilgrimage;
  main.uid='a'.repeat(256);
  State.initialize(main,0,rules,true);
  opening(a);
  const field=controller(a);
  assert.equal(field.execute('enter').status,'ok');
  for(let i=0;i<3;i++){
    assert.equal(field.execute('continue').status,'ok');
    field.settle(true);
  }
  a=reload(a);
  const p=a.slots[0].pilgrimage;
  assert.equal(p.competition.marks[1].id,p.campaign.slips['M-09'].eventId);
});

test('all five slots share earned tracings in a single world, including after a reload and replacement',()=>{
  const account=roster(),world=account.worlds[0],h=world.pilgrimage.expeditions;
  const sheet=(w,p)=>Play.reading(p,w,{isMain:false}).find(row=>row.id==='field-tracing');
  assert.equal(sheet(world,world.slots[0]),undefined);
  assert.ok(Trips.recordSource(h,{source:'f01-copy',author:world.slots[1]}).ok);
  assert.equal(Trips.pattern(h),null);
  for(const [i,[kind,subject]] of [['fishing','fish-bellwater-tench'],['taming','courser'],
    ['smithing','fine-gear'],['vision','dreamveil']].entries()){
    const event={kind,subject,author:world.slots[i+1]};
    assert.equal(Trips.recordActivity(h,{...event,settled:false}).ok,false);
    assert.ok(Trips.recordActivity(h,{...event,settled:true}).ok);
    assert.equal(Trips.recordActivity(h,{...event,settled:true,author:world.slots[0]}).ok,false);
    assert.equal(Trips.pattern(h).notes.length,i+1);
  }
  for(let region=8;region>=1;region--){
    const event={region,author:world.slots[region%5],day:'2026-12-23',floor:3,deepBoss:true};
    assert.ok(Trips.recordDeepDefeat(h,event).ok);
    assert.equal(Trips.recordDeepDefeat(h,event).ok,false);
  }
  const drawing=sheet(world,world.slots[0]).drawings[0];
  assert.equal(drawing.tracing,true);
  assert.equal(drawing.path,load('pilgrimage_expeditions_content').tracings.join(' '));
  assert.equal(h.unlocked,false);
  const saved=reload(account);
  saved.worlds[0].slots[3]=player('replacement');
  const again=reload(saved);
  for(const slot of again.worlds[0].slots)
    assert.deepEqual(sheet(again.worlds[0],slot).drawings,[drawing]);
  for(const other of again.worlds.slice(1))assert.equal(Trips.pattern(other.pilgrimage.expeditions),null);
  assert.equal(JSON.stringify(again.worlds[0].pilgrimage).includes(drawing.path),false);
});

test('the browser dungeon registry has no destination for a completed notebook or an old unlock',()=>{
  const build=fs.readFileSync(path.join(__dirname,'../build.js'),'utf8');
  assert.doesNotMatch(build,/pilgrimage_expeditions_depths/);
  const registry=fs.readFileSync(path.join(__dirname,'../src/dungeons.js'),'utf8');
  const game=vm.runInNewContext(registry+'\nDungeons',{
    DungeonLayouts:load('dungeon_layouts'),DungeonExpeditions:load('dungeon_expeditions'),
    DungeonDiagonal:load('dungeon_diagonal'),SliceTrials:load('slice_trials'),
    CreatureCombatProfiles:load('creature_combat_profiles')
  });
  for(let r=1;r<=8;r++)assert.ok(game.floor(r),r);
  assert.equal(game.get('pw-depths'),undefined);
  assert.equal(game.get(9),undefined);
  assert.doesNotMatch(code,/pw-depths|PilgrimageExpeditionDepths/);
});

test('sealed arch only displays the public plate and dismisses in place even with a retired unlock',()=>{
  const world={pilgrimage:{expeditions:{unlocked:true}}},entity={portal:true},s=player('one');
  let paused=0,resumed=0,modal;
  function node(tag){
    return {tag,children:[],handlers:{},setAttribute(){},append(child){this.children.push(child);},
      addEventListener(id,fn){this.handlers[id]=fn;},showModal(){this.open=true;modal=this;},
      close(){this.open=false;},remove(){}};
  }
  const c=vm.createContext({S:s,sceneOwner:s,sceneUp:true,ready:true,tab:'world',PracticeBoot:{active:false},
    Q:null,F:null,DU:null,DG:null,ODX:null,rankedBout:null,STY:null,storyScene:null,
    HOST:{inputBlocked:()=>false},document:{createElement:node,hidden:false},$:()=>node('app'),
    registeredMenus:{current:()=>null},openingPresentation:()=>!!c.storyScene,legacyVisible:()=>false,
    calendarWorld:()=>world,activePursuit:()=>false,
    Scene:{pilgrimageSite:()=>entity,ghostNow:()=>null,pause(){paused++;},resume(){resumed++;}}});
  vm.runInContext(section('  function showPilgrimageSeal(', '  function pilgrimageSiteMenu(')+
    section('  function clearStoryScene(', '  function storyDraw('),c);
  const before=JSON.stringify([world,s]);
  const event={preventDefault(){},stopPropagation(){}};
  assert.equal(c.showPilgrimageSeal({...entity}),false);
  for(const way of ['click','cancel']){
    assert.equal(c.showPilgrimageSeal(entity),true);
    assert.equal(c.showPilgrimageSeal(entity),false);
    const button=modal.children[0];
    assert.equal(button.children[0].src,'art/app/seal.png');
    (way==='click'?button:modal).handlers[way](event);
    assert.equal(modal.open,false);
    assert.equal(JSON.stringify([world,s]),before);
  }
  assert.equal(paused,2);
  assert.equal(resumed,2);
});
