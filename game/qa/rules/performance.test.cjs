'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {plan,sample,sites}=require('../../src/pilgrimage_performance');
const campaign=require('../../src/pilgrimage_campaign');
const play=require('../../src/pilgrimage_play');
const stage=(sceneId,n,extra={},impact=false)=>plan({sceneId,cursor:typeof n==='number'?'line:'+n:n,...extra},impact);
const actor=(f,name)=>f.actors.find(a=>a.name===name);

test('two distinct pushes lead to the smaller attempt, warning and a committed impact',()=>{
  const show=stage('M-05',170);
  assert.ok(actor(sample(show,470),'Odalys Brine').travel>0);
  const peaks=[1330,2220].map(t=>sample(show,t));
  assert.ok(peaks.every(f=>actor(f,'Odalys Brine').row===13&&f.tilt>.1));
  assert.ok(peaks[1].tilt>peaks[0].tilt);
  const first=stage('M-06',179);
  assert.ok(sample(first,1150).tilt<peaks[0].tilt);
  assert.equal(sample(first,2900).grey,1);
  assert.ok(sample(first,2900).sql>0);
  assert.equal(sample(stage('M-06',180),900).sql,1);
  assert.ok(actor(sample(stage('M-06',181),620),'Odalys Brine').x<80);
  const ctx={worldId:0,isMain:true,characterId:'me',region:1,place:'practice',name:'Mira'};
  const p={v:1,worldId:0,owner:'me',incident:'pending',active:'M-06',scenes:{'M-06':{cursor:'action:182'}}};
  const view=campaign.view(p,{},ctx);
  assert.equal(view.cue,'first-lesson');
  const saved=campaign.advance(p,{},ctx,play.move(view,{action:'incident'}));
  assert.equal(saved.effects.filter(e=>e.kind==='incident').length,1);
  const next=campaign.view(saved.personal,saved.shared,ctx);
  assert.equal(next.cursor,'line:184');
  const one=plan(next,true);
  assert.equal(sample(one,715).dummy,'whole');
  assert.equal(actor(sample(one,730),'You').row,13);
  assert.equal(sample(one,740).dummy,'wreck');
  const reload=sample(plan(JSON.parse(JSON.stringify(next))),0);
  assert.equal(reload.burst,undefined);
  assert.equal(reload.dummy,'wreck');
  assert.equal(actor(reload,'You').row,19);
  assert.equal(campaign.advance(saved.personal,saved.shared,ctx,play.move(view,{action:'incident'})).ok,false);
});

test('visits carry visible people, a letter, an exit, an arrival and the stopped block',()=>{
  assert.ok(sample(stage('M-02',80),1400).letter);
  assert.equal(sample(stage('M-04','action:117'),1500).tension,0);
  assert.equal(sample(stage('M-04',118),350).tension,1);
  assert.equal(sample(stage('M-04',118),1500).tension,0);
  assert.equal(sample(stage('M-04',123),1000).tension,1);
  const at=(id,n,t=2200)=>sample(stage(id,n),t);
  assert.ok(actor(at('M-06',206),'Hesper Coyle').x>384);
  assert.ok(!actor(at('M-06',209),'Hesper Coyle'));
  assert.ok(at('M-07',229).page);
  assert.ok(!actor(at('M-07',245),'Tamsin'));
  assert.ok(actor(at('M-07',247,0),'Tamsin').x>384);
  assert.ok(actor(at('M-07',247),'Tamsin').x<384);
  assert.ok(at('M-07',257).coil);
  assert.equal(at('M-07','action:tip').angle,0);
  assert.ok(at('M-07','action:stop').angle>0);
  assert.equal(at('M-07','action:stop').angle,at('M-07',298).angle);
  assert.equal(at('M-07',298).still,true);
});

test('stage can finish early without mutating either outcome or any return',()=>{
  assert.equal(stage('M-21','action:demo-a').demo,0);
  assert.equal(sample(stage('M-21','action:demo-b'),5000).caught,false);
  assert.equal(sample(stage('M-21',893),5000).caught,true);
  assert.equal(stage('unrelated',23),null);
  assert.equal(sample(stage('M-24',1090),1980).still,true);
  assert.equal(sample(stage('M-23',1010),1590).tension,0);
  assert.equal(sample(stage('M-24',1078),0).dummy,'whole');
  assert.equal(plan({sceneId:'M-05',cursor:'action:172',kind:'lesson'}),null);
  for(const sceneId of Object.keys(sites)){
    const beat=Object.freeze({sceneId,cursor:'line:87'});
    const take=plan(beat);
    if(!take){assert.ok(['M-01','M-03'].includes(sceneId));continue;}
    for(const t of [0,430,take.duration]){
      const f=sample(take,t);
      assert.ok(f.actors.every(a=>[a.x,a.y,a.face,a.row,a.p].every(Number.isFinite)),sceneId);
    }
    assert.deepEqual(sample(take,Infinity),sample(take,take.duration));
  }
});
