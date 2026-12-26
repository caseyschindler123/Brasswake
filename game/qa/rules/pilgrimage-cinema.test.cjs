'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {sample,draw,duration}=require('../../src/pilgrimage_cinema');
const {extraordinary:query}=require('../../src/pilgrimage_campaign_text');

test('the room holds still before the small gesture and only the arriving wave breaks the dummy',()=>{
  assert.equal(duration,20000);
  assert.ok(sample(1150).tilt>0);
  assert.equal(sample(1999).grey,0);
  assert.equal(sample(6000).grey,1);
  assert.equal(sample(3999).sql,0);
  assert.ok(sample(8000).sql>0&&sample(8000).sql<1);
  const held=sample(12000);
  assert.deepEqual(sample(12999),held);
  assert.equal(held.sql,1);
  assert.ok(held.actors.slice(1).every(a=>a.row===19&&a.p>=.25&&a.p<.75));
  assert.equal(held.actors[0].row,13);
  const flight=sample(13700);
  assert.ok(flight.release>0&&flight.release<1);
  assert.equal(sample(13999).dummy,'whole');
  assert.equal(sample(14000).dummy,'wreck');
  assert.equal(sample(14000).burst,0);
  const end=sample(duration);
  assert.deepEqual(sample(duration+900),end);
  assert.equal(end.grey,0);
  assert.equal(end.actors[0].row,19);
  assert.equal(end.actors[0].p,1);
  assert.equal(end.actors[1].row,19);
  assert.ok(end.actors[1].p>=.25&&end.actors[1].p<.75);
  assert.ok(end.actors[1].x>held.actors[1].x+35);
  assert.equal(end.dummy,'wreck');
  // A seek or paused resize cannot inherit state from a later frame.
  assert.deepEqual(sample(12345),held);
});

test('draw one cast with grounded origins and real SQL, waiting for the room and dummy',()=>{
  const frames=[],words=[];
  let layer=0;
  const call=(...args)=>{
    for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));
  };
  const gradient={addColorStop:call};
  const g=new Proxy({save(){layer++;},restore(){assert.ok(--layer>=0);},
    fillText(s,...args){words.push(s);call(...args);},
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient
  },{get:(o,k)=>k in o?o[k]:call});
  const body={originX:24,originY:72,width:54,height:75};
  const scene={g,cast:{},query,readyFrame:a=>{frames.push(a.name);return body;},
    paint:()=>({rect:call,line:call,oval:call,wood:call,paper:call,loop:call}),
    setting:()=>true,practice:()=>true};
  for(const [w,h] of [[352,440],[300,168],[900,425]]){
    for(const t of [0,1040,4200,4700,6200,9890,12600,13600,14000,14460,15600,18100,20000]){
      frames.length=0;
      assert.equal(draw({...scene,w,h,t}),true);
      assert.deepEqual(frames.sort(),['Hesper Coyle','Odalys Brine','You']);
      assert.equal(layer,0);
    }
  }
  assert.ok(words.join('').includes('RECURSIVE'));
  for(const key of ['setting','practice']){
    assert.equal(draw({...scene,w:360,h:315,t:14000,[key]:()=>false}),false);
  }
});
