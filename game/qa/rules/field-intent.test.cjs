'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const FieldIntent=require('../../src/rendering/field_intent');
const Techniques=require('../../src/techniques');

test('travel draws on pursuit, not a visible or selected enemy, and stows on disengagement',()=>{
  const foe={agg:true,alert:4,selected:true,combat:{phase:'alert',hp:12}};
  const player={};
  const see=(actor,playerView,row)=>FieldIntent.resolve(actor,
    {row,progress:.375,player:playerView,engaged:playerView&&FieldIntent.pursuing(foe)});
  for(const phase of ['alert','chase','return','idle']){
    foe.combat.phase=phase;
    const drawn=phase==='chase';
    // Returning takes precedence while a legacy chase timer winds down.
    foe.chase=phase==='return'?1:0;
    for(const [actor,me] of [[foe,false],[player,true]]){
      for(const [row,action] of [[-1,drawn?'guard':'idle'],[0,'walk'],[5,'run']]){
        assert.deepEqual(see(actor,me,row),{active:drawn,player:me,action,progress:.375,
          carry:drawn?'drawn':'stowed',skill:null,technique:null});
      }
    }
  }
  for(const obj of [{chase:1},{engaged:true},{combat:{phase:'chase',hp:1}}])assert(FieldIntent.pursuing(obj));
  for(const obj of [{chase:0},{dead:true,engaged:true},{pilgrimageSpectator:true,chase:2},
    {combat:{phase:'chase',hp:0}},{combat:{phase:'return'},engaged:true}])assert(!FieldIntent.pursuing(obj));
  const guard={watchEngaged:{victim:{id:'visitor'}}};
  assert(!FieldIntent.pursuing(guard));
  assert.equal(see(guard,false,5).carry,'drawn');
});

test('committed techniques retain their actual id and skill only during that swing',()=>{
  const player=Object.freeze({});
  for(const d of [...Techniques.catalog,...['swords','fencing','archery','magery'].map(Techniques.basic),
      {id:'backstab',discipline:'fencing'},{id:'brace',discipline:'support'}]){
    FieldIntent.remember(player,d);
    const pose=FieldIntent.resolve(player,{player:true,row:10,progress:.67});
    assert.equal(pose.technique,d.id);
    assert.equal(pose.skill,d.discipline);
    assert.equal(pose.carry,'drawn');
    assert.equal(pose.action,d.id==='brace'?'guard':'attack');
    assert.equal(pose.progress,.67);
    const running=FieldIntent.resolve(player,{player:true,row:5,engaged:true});
    assert.equal(running.technique,null);
    assert.equal(running.skill,null);
    assert.equal(FieldIntent.resolve(player,{player:true,row:-1}).carry,'stowed');
  }
  FieldIntent.remember(player,null,'spell');
  assert.equal(FieldIntent.resolve(player,{player:true,row:10}).technique,null);
  assert.equal(FieldIntent.resolve(player,{player:true,row:10}).skill,'magery');
  assert.equal(FieldIntent.resolve({},{player:true,row:10}).skill,null);
  const bow=FieldIntent.resolve(player,{player:true,row:10,skill:'archery',guard:true,progress:.4});
  assert.equal(bow.action,'guard');
  assert.equal(bow.skill,'archery');
  assert.equal(bow.technique,null);
  assert.equal(JSON.stringify(player),'{}');
});

test('NPC attack cue follows its own token and never leaks into windup or another attack',()=>{
  const actor={attack:Object.freeze({}),combat:{phase:'chase',hp:10}};
  const before=JSON.stringify(actor);
  FieldIntent.remember(actor.attack,null,'archery');
  const shot=FieldIntent.resolve(actor,{row:10,progress:.64});
  assert.equal(shot.action,'attack');
  assert.equal(shot.skill,'archery');
  assert.equal(shot.player,false);
  const charge=FieldIntent.resolve(actor,{row:16,progress:.22,windup:true});
  assert.equal(charge.skill,'magery');
  assert.equal(charge.progress,.22);
  assert.equal(JSON.stringify(actor),before);
  actor.attack={};
  assert.equal(FieldIntent.resolve(actor,{row:13}).skill,null);
  assert.equal(FieldIntent.resolve(actor,{row:13,progress:1}).progress,.999999);
  assert.equal(FieldIntent.resolve(actor,{row:13,progress:NaN}).progress,0);
});

test('cinema, drill, recoil, seat, special movement and death use their own images',()=>{
  for(const flag of ['dead','mounted','swim','falling','dojoDrill']){
    assert.equal(FieldIntent.resolve({[flag]:true},{row:5,player:true,engaged:true}),null);
  }
  for(const pose of [{row:19},{row:20},{row:22},{row:23},{row:13,drill:'drillJab'},
      {row:0,cinema:true},{row:16,cinema:true}]){
    assert.equal(FieldIntent.resolve({engaged:true},pose),null);
  }
});
