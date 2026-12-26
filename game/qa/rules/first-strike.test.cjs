'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const story=require('../../src/pilgrimage_campaign');
const play=require('../../src/pilgrimage_play');
const ctx={characterId:'m',worldId:0,isMain:true,place:'practice',region:1,name:'Mae'};
const init=()=>({v:1,owner:'m',worldId:0,active:'M-06',incident:'pending',scenes:{'M-06':{cursor:'line:178'}}});
test('One small push commits the incident before motion, with no intervening save or automatic answer',()=>{
  const p=init(),view=story.view(p,{},ctx);
  assert.equal(view.label,'Push the dummy');
  const move=play.move(view,{action:view.action});
  assert.equal(story.advance(p,{},ctx,{...move,action:''}).ok,false);
  assert.equal(story.advance(p,{}, {...ctx,characterId:'else'},move).ok,false);
  const result=story.advance(p,{},ctx,move);
  assert.equal(result.ok,true);
  assert.deepEqual(p,init());
  assert.equal(result.personal.revision,view.revision+1);
  assert.deepEqual(result.effects,[{kind:'incident',id:'first-lesson:m'}]);
  const q=JSON.parse(JSON.stringify(result.personal));
  assert.equal(q.incident,'shown');
  assert.equal(story.advance(q,{},ctx,move).ok,false);
  const wake=story.view(q,{},ctx);
  assert.equal(wake.cursor,'line:184');
  assert.equal(wake.responses[0].label,'What happened?');
  assert.match(wake.text,/Are you hurt/);
});
test('Old midway positions remain readable and reach the same single result',()=>{
  for(const pos of ['line:179','line:180','line:181','action:182']){
    let p=init(),count=0;
    p.scenes['M-06'].cursor=pos;
    for(let i=0;i<4;i++){
      const b=story.view(p,{},ctx);
      if(b.cursor==='line:184')break;
      const next=story.advance(p,{},ctx,play.move(b,{action:b.action}));
      assert.ok(next.ok);
      count+=next.effects.filter(e=>e.kind==='incident').length;
      p=JSON.parse(JSON.stringify(next.personal));
    }
    assert.equal(count,1);
    assert.equal(story.view(p,{},ctx).cursor,'line:184');
  }
});
