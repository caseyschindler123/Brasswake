'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {sourcePath}=require('../source.cjs');
const Tracking=require(sourcePath('task_tracking'));
const Competition=require(sourcePath('pilgrimage_competition'));
const Calendar=require(sourcePath('world_calendar'));

test('The tracked tournament counts played days across a new year while the Journal keeps the date',()=>{
  const road=(absoluteDay,phase,status='closed')=>{
    const elapsedMs=Calendar.phaseStart(absoluteDay,phase);
    const board={status,region:1,venue:'Tallyport',meeting:Competition.meeting({elapsedMs})};
    return Tracking.regional({},{pilgrimage:{board},towns:{towns:[]}})[0];
  };
  for(const [day,due] of [[38,'In 3 days'],[40,'Tomorrow'],[41,'Today']]){
    const row=road(day,'dawn');
    assert.equal(row.preview,'Tournament · Tallyport · '+due);
    assert.equal(row.action,'Next tournament · Tallyport · Spring day 2, year 2');
    assert.deepEqual(row.progress,{label:'Marks',current:0,total:7});
    assert.deepEqual(row.target,{kind:'pilgrimageBoard',region:1});
  }
  assert.equal(road(39,'day','settlement').preview,'Tournament · Tallyport · In 2 days');
  const open=road(41,'day','eligible');
  assert.equal(open.preview,undefined);
  assert.equal(open.action,'Enter the tournament · Tallyport');
});

test('The seventh mark points to the Grand Tournament in the Journal and on the field',()=>{
  const board={status:'closed',region:8,venue:'Aldermoot',meeting:Competition.meeting({elapsedMs:0})};
  const row = pilgrimage => Tracking.regional({},{pilgrimage,towns:{towns:[]}})[0];
  assert.equal(row({board}).preview,'Grand Tournament · Aldermoot · Tomorrow');
  assert.equal(row({board}).action,'Next Grand Tournament · Aldermoot · Spring day 2, year 1');
  assert.equal(row({board:{...board,status:'eligible'}}).action,'Enter the Grand Tournament · Aldermoot');
  assert.equal(row({board:{...board,status:'resume'}}).action,'Continue the Grand Tournament · Aldermoot');
  const objective={region:8,place:'coliseum',tournament:true,label:'Next Grand Tournament'};
  assert.deepEqual(row({next:{objective}}).target,{kind:'pilgrimageBoard',region:8});
  assert.deepEqual(row({next:{objective:{...objective,tournament:false}}}).target,{kind:'npc',role:'odalys',region:8});
});

test('Location fades once per area and expires independently of pursuit and building changes',()=>{
  const source=fs.readFileSync(sourcePath('scene_b'),'utf8');
  const from=source.indexOf('  function updateLocationLabel(');
  const to=source.indexOf('  function drawDungeonAreaStatus(',from);
  assert.ok(to>from&&from>0);
  const update=new Function(`
    let lastPlace='',placeUntil=0,locked=false,place,now,chased;
    const world={},map=world,P={x:0,y:0};
    const performance={now:()=>now},locationFacts=()=>place;
    const host={activePursuit:()=>chased,regionName:()=>'Tallyport'};
    const locationLabel={hidden:true},locationName={hidden:false,style:{}},pursuitBadge={hidden:true};
    ${source.slice(from,to)}
    return (time,facts,chasing=false)=>{
      now=time;place=facts;chased=chasing;
      updateLocationLabel();
      return [locationLabel.hidden,locationName.hidden,pursuitBadge.hidden,locationName.textContent,locationName.style.opacity];
    };`)();
  const town={id:'town:1',name:'Tallyport'},home={id:'estate:23:1',estate:true,name:'My house',region:1};
  assert.deepEqual(update(0,town),[false,false,true,'Tallyport','']);
  assert.deepEqual(update(9650,home),[false,false,true,'Tallyport','0.5']);
  assert.deepEqual(update(10000,town,true),[false,true,false,'Tallyport','']);
  assert.deepEqual(update(10001,home),[true,true,true,'Tallyport','']);
  assert.deepEqual(update(10002,{id:'wild:1',name:'Wilderness'}),[false,false,true,'Wilderness','']);
});
