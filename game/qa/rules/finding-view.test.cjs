'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const view=require('../../src/pilgrimage_finding_view');
const expedition=require('../../src/pilgrimage_expeditions');
const content=require('../../src/pilgrimage_expeditions_content');

test('A close-up uses the actual new entry on a shared page, including either order of discovery',()=>{
  const author={name:'Lin',uid:'c1'};
  for(const [kind,subject,action,id] of [
    ['fishing','fish-bellwater-tench','landing',1],
    ['vision','dreamveil','vision',2],['taming','courser','hoof',3]
  ])for(const copyFirst of [true,false]){
    const shared=expedition.normalizeWorld();
    const record=settled=>expedition.recordActivity(shared,{kind,subject,settled,author});
    const source='f0'+id, copy=source+'-copy';
    assert.equal(record(false).ok,false);
    assert.equal(view.observation(shared.leaves,id),null);
    for(const lead of [copyFirst,!copyFirst]){
      const result=lead?expedition.recordSource(shared,{source:copy,author}):record(true);
      assert.equal(result.leaf,id);
      const snapshot=structuredClone(shared);
      assert.deepEqual(view.observation(shared.leaves,result.leaf),{
        action:lead?'rubbing':action,figure:content.lineArt[lead?copy:source]
      });
      assert.deepEqual(shared,snapshot);
    }
    const repeat=record(true);
    assert.equal(repeat.ok,false);
    assert.equal(view.observation(shared.leaves,repeat.leaf),null);
  }
});
test('Only active source actions get close-ups and reduced motion shows the finished work',()=>{
  const active={'f04-copy':'copy','f05-copy':'copy',f06:'rubbing',f07:'tag','f07-copy':'copy',
    f08:'book',f09:'reverse',f10:'letter','f10-copy':'letter',f11:'brush'};
  for(const [source,action] of Object.entries(active)){
    const id=Number(source.slice(1,3));
    assert.equal(view.observation({[id]:[{source}]},id).action,action);
  }
  for(const source of ['f12','f12-closed','f08-copy','unknown'])
    assert.equal(view.observation({12:[{source}]},12),null);
  for(const action of [...Object.values(active),'vision','hoof','landing']){
    const first=view.phase(action,0,true);
    assert.equal(first.mark,1);
    assert.deepEqual(first,view.phase(action,.75,true));
    assert.equal(view.phase(action,.1,false).mark,0);
    assert.equal(view.phase(action,.85,false).mark,1);
    assert.equal(view.phase(action,1,false).opacity,0);
  }
  assert.equal(view.phase('vision',.5,false).walk,0);
  assert.equal(view.phase('vision',.95,false).walk,1);
});
