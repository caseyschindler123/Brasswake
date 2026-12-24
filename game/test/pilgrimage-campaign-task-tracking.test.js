const assert = require('node:assert/strict');
const {test} = require('node:test');
const Tasks = require('../src/task_tracking');
const FirstDay = require('../src/first_day');
const TownQuests = require('../src/town_quests');

const guideStep = {id:'road',action:'Talk to the Examiner',say:'Old guide dialogue',target:{kind:'boss',region:1}};
const regions = TownQuests.towns.map(quest => ({name:quest.id}));
const folk = TownQuests.towns.map(() => [['Teacher'],['Worker'],['Giver']]);
const rumors = TownQuests.towns.map(quest => ({id:'rumor-' + quest.id,title:'Local rumor'}));
const regionContext = {main:true,showOffers:true,towns:TownQuests,regions,folk,rumors,rumorReady:()=>false};
const opening = {objective:{region:1,place:'practice',label:'Talk with Odalys in Tallyport'},people:null};

test('new road guidance replaces every retired tracked ID and retains existing work', () => {
  const state = {
    path:'warrior',region:1,been:{1:true},dj:{1:{ranked:true,champ:true}},djb:{r:2,round:2},
    boss:{1:1},firstDay:{dojoReturn:true},
    townQuests:{'stranded-punt':{phase:'accepted'}}
  };
  const pilgrimage = {next:opening,board:{status:'lesson',region:1,marks:0}};
  const rows = Tasks.regional(state,{...regionContext,pilgrimage});
  assert.equal(rows.some(row => /dojo-return|^(trial|tournament|sponsor)\./.test(row.taskId)),false);
  assert.equal(rows.find(row => row.taskId === 'town.stranded-punt').target.i,TownQuests.towns[1].worker);
  const expected = {kind:'npc',role:'odalys',region:1};
  assert.deepEqual(Tasks.selected(rows,Tasks.selection(state,{rows,pilgrimage})).target,expected);
  for (const trackedTask of ['dojo-return','trial.1','tournament.2','sponsor.varrick']) {
    assert.equal(Tasks.selection({...state,trackedTask},{pilgrimage,rows}),'pilgrimage.road');
  }
  assert.equal(Tasks.selection({...state,trackedTask:null},{pilgrimage,rows}),null);
  assert.equal(Tasks.selection({...state,trackedTask:'town.stranded-punt'},{pilgrimage,rows}),'town.stranded-punt');
});

test('live award and draw take precedence while a historical contact stays a separate bookmark', () => {
  for (const status of ['award','resume','eligible','closed','settlement']) {
    const testBoard = {
      status,region:2,marks:1,venue:'Brackwater',
      meeting:{next:{season:'spring',day:5,year:2}}
    };
    const next = {objective:{region:3,place:'practice-yard',label:'Next meeting'},people:{
      region:1,id:'M-09',location:'Practice gate',historical:true
    }};
    const rows = Tasks.regional({region:3},{...regionContext,pilgrimage:{next,board:testBoard}});
    const road = rows.find(item => item.taskId === 'pilgrimage.road');
    assert.deepEqual(road.target,{kind:'pilgrimageBoard',region:2});
    assert.equal(road.progress.current,1);
    assert.equal(road.progress.total,7);
    assert.equal(road.status,['award','resume'].includes(status) ? 'active' : 'available');
    if (status === 'closed') assert.match(road.action,/Spring day 5, year 2/);
    const people = rows.find(row => row.taskId === 'pilgrimage.people');
    assert.equal(people.target,null);
    assert.match(people.action,/People I meant to see/);
  }
});

test('FirstDay retires compulsory prompts and keeps already earned guide state playable', () => {
  const old = {path:'warrior',gd:14, firstDay:{stage:'dojo'}};
  assert.equal(FirstDay.conversation(old,guideStep).action,'legacy');
  assert.equal(FirstDay.conversation(old,guideStep,{pilgrimage:true}),null);
  assert.equal(FirstDay.trackedObjectives(old,{guideStep,pilgrimage:true}).tasks.length,0);
  const archived = {
    path:'warrior',gd:15,seen:{'guide.farewell.pending':1},
    firstDay:{stage:'done',vaultIntro:'pending'}
  };
  assert.equal(FirstDay.conversation(archived,guideStep,{pilgrimage:true}),null);
  assert.equal(FirstDay.trackedObjectives(archived,{guideStep,pilgrimage:true}).tasks[0].target.kind,'stairs');
  const sale = {path:'warrior',gd:7,inv:[{id:'kept'}],firstDay:{stage:'sell',oldWeapon:'kept',dojoReturn:true}};
  const view = FirstDay.trackedObjectives(sale,{guideStep,pilgrimage:true});
  assert.equal(view.tasks.length,1);
  assert.equal(view.tasks[0].target.role,'tamsin');
  assert.equal(FirstDay.conversation(sale,guideStep,{pilgrimage:true}).action,'keepGear');
  assert.equal(FirstDay.keepGear(sale,{pilgrimage:true}),true);
  assert.deepEqual(sale.inv,[{id:'kept'}]);
  assert.equal(sale.firstDay.stage,'introduction');
});

test('optional guide tracks accepted work and releases the player after sale directions',()=>{
  const actor={path:'warrior',gd:7,firstDay:{stage:'sell',oldWeapon:'axe'},inv:[{id:'axe'}]};
  const pilgrimage={next:opening},ctx={guideStep,pilgrimage};
  const {tasks:rows}=FirstDay.trackedObjectives(actor,ctx);
  assert.equal(Tasks.selection(actor,{...ctx,rows}),'first-day');
  for(const id of [false,'town.chosen','pilgrimage.road'])
    assert.equal(Tasks.selection({...actor,trackedTask:id},{...ctx,rows}),id);
  assert.equal(FirstDay.pending(actor,guideStep,ctx),true);
  actor.firstDay.saleDirections=true;
  assert.equal(FirstDay.trackedObjectives(actor,ctx).tasks[0].target.role,'stallkeep');
  assert.equal(FirstDay.pending(actor,guideStep,ctx),false);
  actor.inv=[];
  assert.equal(FirstDay.conversation(actor,guideStep,ctx).action,'missing');
  assert.equal(Tasks.selection(actor,{...ctx,rows:[]}),'pilgrimage.road');
});

test('a legacy guide with no firstDay record can finish without reviving the examiner',()=>{
  const actor={path:'warrior',gd:14};
  const ctx={pilgrimage:true,guideStep:{id:'road',say:true,action:'Walk to the stadium gate',target:{kind:'guide-step'}}};
  assert.equal(FirstDay.conversation(actor,ctx.guideStep,ctx).action,'legacy');
  assert.equal(FirstDay.trackedObjectives(actor,ctx).tasks[0].stepId,'road');
  actor.gd=15;
  actor.seen={'guide.farewell.pending':1};
  assert.equal(FirstDay.conversation(actor,null,ctx).action,'legacyFarewell');
  delete actor.seen['guide.farewell.pending'];
  assert.equal(FirstDay.conversation(actor,null,ctx),null);
});
