const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const CharacterWorlds = require('../src/character_worlds');
const DeletionRules = require('../src/deletion_rules');
const ProgressionSnapshots = require('../src/progression_snapshots');
const {fixtureAccount,fixtureCharacter}=require('./browser/progression-fixture');
const MenuSessionHost = require('../src/menu_session_host');
const MenuSessionViews = require('../src/menu_session_views');
const MenuSession = require('../src/menu_session');

const source = fs.readFileSync(path.join(__dirname, '../src/game.js'), 'utf8');
const between = (a,b) => {
  const from = source.indexOf(a), to = source.indexOf(b, from + a.length);
  assert.ok(from >= 0 && to > from, a);
  return source.slice(from,to);
};

function harness({ practice = false, recovery = false, failedRead = false, quotaFailure = false } = {}) {
  const account = CharacterWorlds.fresh();
  Object.assign(account.worlds[0], {
    main:0, cur:0, slots:[{uid:'ada',name:'Ada',path:'mage'},null,null,null,null]
  });
  Object.assign(account.worlds[1], {
    main:0, cur:0, slots:[{uid:'bea',name:'Bea',path:'mage'},null,null,null,null]
  });
  CharacterWorlds.select(account,0);
  let state, parent, nextId=0, ownership=failedRead?'unavailable':'current';
  const writes=[], captured=[], shared=[], invalidationReasons=[];
  let saveAttempts=0;
  let rosterScroll=0;
  const sharedNode={replaceChildren(){},hidden:true};
  const quiet=()=>{};
  const registeredMenus={
    current:()=>state,
    capturePresentation(frame){
      assert.equal(frame.instanceId,state.instanceId);
      captured.push({worldId:account.world,section:frame.section});
      return {scroll:rosterScroll,focusId:['session.play','ada']};
    },
    open(frame){parent=null;state={...frame,...scope(),instanceId:++nextId};return {status:'ok'};},
    push(frame){parent=state;state={...frame,...scope(),instanceId:++nextId};return {status:'ok'};},
    invalidate(reason){
      invalidationReasons.push(reason);
      if(state&&!adapter.host.available(state))state=parent&&adapter.host.available(parent)?parent:null;
    },
    refresh:quiet
  };
  const scope=()=>context.menuScope();
  const context=vm.createContext({
    A:account, S:account.slots[account.cur], DELETE:null, CR:null, loadError:recovery, registeredStartup:false,
    deviceSnapshot:failedRead?undefined:recovery?'Unreadable save':JSON.stringify(account), deviceSave:{}, drawSaveStatus:quiet,
    now:()=>1000, syncA:quiet, queueMicrotask, deviceOwnership:()=>ownership, deviceOwnershipMessage:()=>ownership,
    calendarCheckOwnership:()=>adapter.openStart(),
    commitDevice(data){
      if (ownership!=='current'||quotaFailure)throw new Error('Cannot write');
      writes.push(data);
    },
    entry:null, worldWarmup:null, sceneUp:false, sceneOwner:null, Q:null, F:null, DG:null, CE:null, tab:'world', sel:null,
    resetSceneForEntry:false, deletionEpoch:0, Cloud:{}, PracticeBoot:{active:practice}, MenuSessionHost:{create:game=>MenuSessionHost.create(game,MenuSessionViews)},
    CharacterWorlds, DeletionRules, ProgressionSnapshots, registeredMenus, atob, btoa, File,
    NSLOT: CharacterWorlds.slots,
    navigator:{canShare:()=>true,share:async ({files})=>{shared.push(...files);}},
    menuOwner:undefined, menuAccount:undefined, menuTitle:undefined, menuSerial:0,
    menuOk:()=>({status:'ok'}),menuRejected:reason=>({status:'rejected',reason}),
    PATHS:[{id:'mage',name:'Mage'}], $:()=>sharedNode, window:{addEventListener:quiet},
    save:()=>{saveAttempts++;if(quotaFailure)return false;writes.push(JSON.stringify(context.A));return true;}, flushDeletion:quiet,
    render:quiet, cancelEntry:quiet, closeSheet:quiet, closeSay:quiet,
    discardEncounter:quiet, cmdBackfill:quiet, learningBackfill:quiet,
    farmRider:()=>null, warmSelectedWorld:quiet, staleDevice:()=>ownership!=='current',
    restoreEntryScene:quiet, loadCur:()=>{context.S=context.A.slots[context.A.cur]??{};},
    leaveStartup:()=>context.registeredSession.closeStart(), enterPreparedScene:finish=>finish(), toast:quiet
  });
  vm.runInContext([
    between('  function menuScope()','  function registeredContext('),
    between('  function title(','  function returnCharacters()'),
    between('  function saveBeforeSessionSwitch(','  let practicePickerMessage'),
    between('  let sessionDeletionId','  function createSessionMenuHost()'),
    between('  function createSessionMenuHost()','  function creationAppearance()'),
    between('  function commitSessionAccount(','  function creationOptions('),
    between('  function saveCode()','  const checkpoint'),
    'globalThis.registeredSession = createSessionMenuHost();'
  ].join('\n'),context);
  const adapter=context.registeredSession;
  const provider=MenuSession.create(adapter.host,{create:()=>({read:()=>({}),update(){},setStatus(){}})});
  return {account,writes,captured,shared,invalidationReasons,adapter,current:()=>state,view:()=>provider.view(state),liveAccount:()=>context.A,
    saveAttempts:()=>saveAttempts, setOwnership:value=>{ownership=value;},
    scrollRoster: value=>{rosterScroll=value;},open: pageId=>registeredMenus.open({pageId}),
    act:(id,target,values,source=state)=>provider.dispatch('session.'+id,target,source,values),
    useSwitchSave(fault) {
      const actor={...account.slots[0],gold:51};
      account.slots[0].gold=10;
      account.slots[1]={uid:'ada-two',name:'Aster',path:'mage'};
      const animal={rider:actor.uid};
      account.worlds[0].farm={stable:{animals:{fixture:animal}}};
      let raw=JSON.stringify(account), faults=0, synced=0;
      const teardown=[];
      Object.assign(context,{
        S:actor,sceneUp:true,sceneOwner:actor,deviceSnapshot:raw,deviceBuild:null,deviceChanged:false,
        Scene:{pause:quiet,resetWorld:()=>teardown.push('reset world')},
        AKEY:'fixture',calendarResetTick:quiet,calendarSnapshot:()=>({elapsedMs:0}),fitPanel:quiet,renderTrackedHud:quiet,
        farmTickWorld:account.worlds[0].farm,farmSavedAt:0,
        farmRider:()=>animal.rider===context.S.uid?animal:null,
        syncA(){synced++;account.slots[account.cur]={...context.S};},
        discardEncounter:()=>teardown.push('discard encounter'),
        enterPreparedScene:()=>teardown.push('prepare new scene'),
        practiceStorage:{
          getItem(){
            if(fault==='read'&&animal.rider===null&&!faults){
              faults++;
              throw new Error('Synthetic outgoing read failure');
            }
            return raw;
          },
          setItem(key,value){
            if(fault==='write'&&!faults){
              faults++;
              throw new Error('Synthetic outgoing quota failure');
            }
            writes.push(value);
            if(fault==='replaced'&&!faults){
              faults++;
              raw=JSON.stringify({...JSON.parse(value),rev:99});
            }else raw=value;
          }
        }
      });
      vm.runInContext([
        between('  function deviceOwnership()', '  function loadCur()'),
        between('  function saveMessage()', '  function drawSaveStatus()'),
        between('  function save()','  function saveCode()')
      ].join('\n'),context);
      return {actor,animal,teardown,raw:()=>raw,faults:()=>faults,synced:()=>synced,
        liveActor:()=>context.S,sceneOwner:()=>context.sceneOwner};
    }};
}

test('world tabs select the real independent household and reject a stale entry', async ()=>{
  const h=harness();
  h.adapter.openStart();
  const first=h.current();
  assert.equal(first.actorId,undefined,'the populated roster still has an actorless startup scope');
  assert.equal(h.view().rows[0].label,'Ada');
  h.scrollRoster(111);
  assert.equal((await h.adapter.selectWorld('world-2',first)).status,'ok');
  assert.equal(h.account.world,1);
  assert.equal(h.current().section,'world-2');
  assert.deepEqual(h.captured,[{worldId:0,section:'world-1'}]);
  assert.equal(h.current().scroll,111);
  assert.deepEqual(Array.from(h.current().focusId),['session.world','world-2']);
  assert.deepEqual(h.invalidationReasons,[''],'the owned startup frame retires before changing worlds');
  assert.equal(h.view().rows[0].label,'Bea');
  assert.equal((await h.adapter.selectWorld('world-1',first)).status,'rejected');
  assert.equal(h.account.world,1);
  assert.equal(h.captured.length,1,'A stale route must not capture or reopen the current roster');
  assert.equal((await h.adapter.selectWorld('world-2',h.current())).status,'ok');
  assert.equal(h.captured.length,1,'Selecting the active world must not reopen its roster');
  h.adapter.closeStart();
  assert.equal(h.current(),null,'the startup scope is invalidated when the game resumes');
  h.adapter.openStart();
  assert.equal(h.current().scroll,undefined,'A later independent visit does not inherit the switch scroll');
});

test('startup retirement has no notice only for its currently owned frame', ()=>{
  const h=harness();
  h.adapter.openStart();
  h.adapter.closeStart();
  assert.deepEqual(h.invalidationReasons,['']);
  h.adapter.openStart();
  CharacterWorlds.select(h.account,1);
  h.adapter.closeStart();
  assert.deepEqual(h.invalidationReasons,['',undefined]);
  assert.equal(h.current(),null);
});

test('the registered World tab command reaches the persisted world switch', async ()=>{
  const h=harness();
  h.adapter.openStart();
  h.scrollRoster(111);
  const first=h.current();
  assert.equal((await h.act('world','world-9')).status,'rejected');
  assert.equal((await h.act('world','world-2')).status,'ok');
  assert.equal((await h.act('world','world-1',undefined,first)).status,'rejected');
  assert.equal(h.account.world,1);
  assert.equal(h.current().section,'world-2');
  assert.equal(h.current().scroll,111);
  assert.deepEqual(Array.from(h.current().focusId),['session.world','world-2']);
});

test('registered deletion uses both ticket stages and writes the real tombstone', async ()=>{
  const h=harness();
  h.adapter.openStart();
  assert.equal((await h.act('deletePicker')).status,'ok');
  assert.equal((await h.act('deleteCharacter','ada')).status,'ok');
  assert.equal(h.current().pageId,'start.delete.warning');
  const id=h.current().params.ticketId;
  assert.equal((await h.act('delete',id,{phrase:'Ada'})).status,'rejected');
  assert.equal((await h.act('verify',id)).status,'ok');
  assert.equal((await h.act('delete',id,{phrase:'Bea'})).status,'rejected');
  assert.equal(h.account.worlds[0].slots[0].uid,'ada');
  assert.equal((await h.act('delete',id,{phrase:'Ada'})).status,'ok');
  assert.equal(h.current().pageId,'start.world');
  assert.equal(h.account.worlds[0].slots[0],null);
  assert.equal(h.account.worlds[1].slots[0].uid,'bea');
  assert.ok(h.writes.some(write=>JSON.parse(write).worlds[0].slots[0]===null));
});

test('unreadable saves enter the recovery route and practice uses the developer root',()=>{
  const recovery=harness({recovery:true});
  recovery.adapter.openRecovery();
  assert.equal(recovery.current().pageId,'settings.saves.recovery');
  assert.ok(recovery.view().actions.some(action=>action.id==='session.rawBackup'));
  const practice=harness({practice:true});
  practice.adapter.openStart();
  assert.equal(practice.current().pageId,'dev.practice');
  assert.equal(practice.adapter.host.available({...practice.current(),pageId:'settings.saves.import'}),false);
});

test('recovery stages a historical household and persists it only after Load', async ()=>{
  const h=harness({recovery:true});
  const historical=fixtureAccount();
  historical.world=1;
  for(const [index,name] of ['Original World','Recovered World'].entries()){
    historical.worlds[index].slots[0]=fixtureCharacter({name,v:9});
    historical.worlds[index].main=historical.worlds[index].cur=0;
  }
  const code=Buffer.from(JSON.stringify(historical)).toString('base64');
  h.adapter.openRecovery();
  await h.act('import');
  assert.equal((await h.act('checkFile',undefined,{code:'broken'})).status,'rejected');
  assert.equal((await h.act('checkFile',undefined,{code})).status,'ok');
  assert.equal(h.liveAccount(),h.account);
  assert.deepEqual(h.writes,[]);
  assert.equal((await h.act('load',undefined,{code})).status,'ok');
  assert.equal(h.adapter.isStartOpen(),false);
  assert.equal(h.liveAccount().world,1);
  const saved=JSON.parse(h.writes.at(-1));
  assert.deepEqual(saved.worlds.map(world=>world.slots[0]?.name??null),['Original World','Recovered World',null]);
});

test('the registered backup can export both worlds when the device write fails', async ()=>{
  const h=harness({quotaFailure:true});
  assert.equal(h.open('settings.saves.backup').status,'ok');
  assert.equal(h.current().pageId,'settings.saves.backup');
  assert.equal((await h.act('saveFile')).status,'ok');
  assert.equal(h.saveAttempts(),1);
  assert.deepEqual(h.writes,[]);
  assert.equal(h.shared.length,1);
  assert.match(h.shared[0].name,/^Brasswake-save-.+\.txt$/);
  const code=await h.shared[0].text();
  const account=JSON.parse(Buffer.from(code.trim(),'base64').toString('utf8'));
  assert.deepEqual(account.worlds.map(world=>world.slots[0]?.name??null),['Ada','Bea',null]);
});

test('a changed device snapshot removes the old roster and denies its mounted Play action', async () => {
  const h=harness();
  h.adapter.openStart();
  const roster=h.current();
  assert.equal(h.view().rows[0].label,'Ada');
  h.setOwnership('changed');
  assert.equal((await h.act('play','ada',{},roster)).status,'rejected');
  assert.equal(h.current().pageId,'settings.saves.recovery');
  assert.equal(h.view().rows,undefined);
  assert.equal(h.view().sectionCounts,undefined);
  assert.ok(h.view().actions.some(action=>action.id==='session.saveFile'));
  assert.ok(h.view().actions.every(action=>action.id!=='session.import'));
  assert.deepEqual(h.writes,[]);
});

test('a failed save read never offers a replacement or a backup of invented progress', () => {
  const h=harness({recovery:true,failedRead:true});
  h.adapter.openStart();
  assert.equal(h.current().pageId,'settings.saves.recovery');
  assert.equal(h.adapter.host.available({...h.current(),pageId:'settings.saves.import'}),false);
  assert.ok(h.view().actions.every(action=>action.id!=='session.saveFile'));
  assert.deepEqual(h.writes,[]);
});

test('a failed explicit import leaves the existing account and recovery controls in place', async () => {
  const h=harness({recovery:true,quotaFailure:true});
  h.adapter.openRecovery();
  assert.equal((await h.act('import')).status,'ok');
  const code=Buffer.from(JSON.stringify(fixtureAccount())).toString('base64');
  assert.equal((await h.act('load',undefined,{code})).status,'rejected');
  assert.equal(h.liveAccount(),h.account);
  assert.equal(h.current().pageId,'settings.saves.import');
  assert.deepEqual(h.writes,[]);
});

test('a rejected deletion write keeps the same character and verification ticket', async () => {
  const h=harness({quotaFailure:true});
  h.adapter.openStart();
  await h.act('deletePicker');
  await h.act('deleteCharacter','ada');
  const id=h.current().params.ticketId;
  assert.equal((await h.act('verify',id)).status,'ok');
  assert.equal((await h.act('delete',id,{phrase:'Ada'})).status,'rejected');
  assert.equal(h.current().params.ticketId,id);
  assert.equal(h.liveAccount().worlds[0].slots[0].uid,'ada');
  assert.deepEqual(h.writes,[]);
});

test('entry rechecks the actual request and device after pending preparation before starting the scene', async () => {
  for (const changed of [false,true]) {
    const account={world:0};
    const actor={region:1};
    let startPreparation, finishPreparation;
    const preparing=new Promise(resolve=>{startPreparation=resolve;});
    const work=new Promise(resolve=>{finishPreparation=resolve;});
    let entered=0, starts=0, exits=0, stale=false;
    const request={account,owner:actor,world:0,finish:()=>{entered++;}};
    const context=vm.createContext({
      A:account, S:actor, entry:request, loadError:false,
      staleDevice:()=>stale, title:()=>{exits++;context.entry=null;},
      cancelEntry:()=>{context.entry=null;},
      syncStartupInput(){}, paintEntry(){}, afterPaint:async()=>{},
      preparation:()=>{startPreparation();return {promise:work};},
      boatActive:()=>true, sceneUp:false, ready:false,
      restoreEntryScene:()=>{starts++;}, Scene:{warmScene:async()=>{}},
      Sound:{finishPickerWarmup(){},prepareEntry:async()=>'ready',finishEntry(){}}, sceneSoundContext:()=>({region:1}),
      $:()=>({addEventListener(){}}), app:()=>null,
    });
    vm.runInContext(between('  function entryStillCurrent(', "  $('#startup-retry').addEventListener"),context);
    const attempt=context.runEntry(request);
    await preparing;
    stale=changed;
    finishPreparation();
    await attempt;
    assert.equal(exits,changed?1:0);
    assert.equal(starts,changed?0:1);
    assert.equal(entered,changed?0:1);
  }
});

test('hot startup retains the matching account facade and rejects a stale or absent device source', () => {
  const account=fixtureAccount();
  account.world=1;
  account.worlds[1].slots[0]=fixtureCharacter({name:'Hot arrival'});
  account.worlds[1].main=account.worlds[1].cur=0;
  const before=JSON.stringify(account);
  const hot={acct:{...account,rev:99},deviceSnapshot:before};
  let stale=false;
  const context=vm.createContext({
    deviceSnapshot:before, ProgressionSnapshots, CharacterWorlds, staleDevice:()=>stale
  });
  vm.runInContext(between('  function startupSnapshot(', '  async function start('),context);
  const accepted=context.startupSnapshot(account,hot);
  assert.equal(accepted.slots[accepted.cur].name,'Hot arrival');
  assert.equal(accepted.rev,99);
  assert.equal(context.startupSnapshot(null,hot),null);
  context.deviceSnapshot=JSON.stringify({...account,rev:1});
  assert.equal(context.startupSnapshot(account,hot),null);
  context.deviceSnapshot=before;
  stale=true;
  assert.equal(context.startupSnapshot(account,hot),null);
});

for (const [selection,target,world,slot] of [['world','world-2',1,0],['play','ada-two',0,1]]) {
  for (const fault of ['read','write','replaced']) {
    test(`switching ${selection} retains live progress after outgoing save fault: ${fault}`, async () => {
      const h=harness();
      const active=h.useSwitchSave(fault);
      h.adapter.openStart();
      const roster=h.current();
      const original=active.raw();
      const result=await h.act(selection,target,{},roster);

      assert.equal(result.status,'rejected');
      assert.equal(active.faults(),1);
      assert.equal(h.account.world,0);
      assert.equal(h.account.cur,0);
      assert.equal(active.liveActor(),active.actor);
      assert.equal(active.sceneOwner(),active.actor);
      assert.equal(active.animal.rider,'ada');
      assert.equal(active.actor.gold,51);
      assert.deepEqual(active.teardown,[]);
      assert.equal(active.synced(),fault==='read'?0:1,
        'The denied first read must reach the real save guard before copying the live actor');

      if(fault==='replaced'){
        assert.equal(JSON.parse(active.raw()).rev,99);
        assert.equal(h.current().pageId,'settings.saves.recovery');
        assert.equal((await h.act(selection,target,{},roster)).status,'rejected');
        assert.ok(h.view().actions.some(action=>action.id==='session.saveFile'));
        const replaced=active.raw();
        const writeCount=h.writes.length;
        assert.equal((await h.act('saveFile')).status,'ok');
        const backup=JSON.parse(Buffer.from((await h.shared[0].text()).trim(),'base64').toString('utf8'));
        assert.equal(backup.worlds[0].slots[0].gold,51);
        assert.equal(backup.worlds[0].farm.stable.animals.fixture.rider,'ada');
        assert.equal(active.raw(),replaced);
        assert.equal(h.writes.length,writeCount);
        return;
      }

      assert.equal(active.raw(),original);
      assert.deepEqual(h.writes,[]);
      assert.equal(h.current(),roster);
      assert.equal(h.view().rows[0].label,'Ada','The ownership read is healthy again');
      assert.ok(h.view().actions.some(action=>action.id==='session.saves'));
      assert.equal((await h.act(selection,target,{},roster)).status,'ok');
      assert.equal(h.account.world,world);
      assert.equal(h.account.cur,slot);
      assert.notEqual(active.liveActor(),active.actor);
      const outgoing=JSON.parse(h.writes[0]).worlds[0];
      assert.equal(outgoing.slots[0].gold,51);
      assert.equal(outgoing.farm.stable.animals.fixture.rider,null,
        'The first successful write preserves the original dismount behavior');
      assert.equal(active.animal.rider,null);
      assert.ok(active.teardown.includes('discard encounter'));
    });
  }
}
