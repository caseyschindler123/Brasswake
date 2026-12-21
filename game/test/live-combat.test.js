const test = require('node:test');
const assert = require('node:assert/strict');
test('dragon breaths share their visible cone bounds with damage and permit a flank',()=>{
  const combat=require('../src/live_combat');
  const from=[0,0], aim=[1,0];
  assert.ok(combat.hitsPattern('breath',from,aim,[2,.5]));
  assert.ok(!combat.hitsPattern('breath',from,aim,[2,1.4]));
  assert.ok(combat.hitsPattern('sweep',from,aim,[2,1.4]));
  assert.ok(combat.hitsPattern('sweep',from,aim,[4,1]));
  assert.ok(!combat.hitsPattern('sweep',from,aim,[4,3]));
  assert.ok(!combat.hitsPattern('sweep',from,aim,[-1,0]));
});
const LiveCombat = require('../src/live_combat');
test('only ordinary surface Harbor Gulls and Shore Crabs default to SQL Circle 0', () => {
  for (const tpl of ['b102','b103']) {
    const actor = {kind:'mon',inst:{tpl}};
    assert.equal(LiveCombat.sqlCircle(actor,1),0);
    for(const variant of [{elite:true},{dungeon:1},{lair:'smuggler'},{lk:'l03'},{c:3}])
      assert.equal(LiveCombat.sqlCircle({...actor,inst:{tpl,...variant}},3),3);
  }
  for(const tpl of ['b101','b203','b303','a10'])
    assert.equal(LiveCombat.sqlCircle({kind:'mon',inst:{tpl}},1),1);
  assert.equal(LiveCombat.sqlCircle({kind:'mon',inst:{tpl:'b101',c:0}},1),0);
});
test('melee retains progress moving; archery slows; magic recovers; pause freezes all', () => {
  for (const [discipline, expected] of [['swords',4],['archery',3.3],['magery',2]]) {
    const r=LiveCombat.recovery(4,discipline);LiveCombat.advanceRecovery(r,2,true);assert.equal(r.remaining,expected);
    LiveCombat.advanceRecovery(r,30,false,true);assert.equal(r.remaining,expected);
    LiveCombat.advanceRecovery(r,1,false);assert.equal(r.remaining,expected-1);
  }
});
test('suspicion gives warning; chase needs delayed separation; return cannot immediately reaggro',()=>{
  const s=LiveCombat.enemy(),p=LiveCombat.profile(),near={visible:true,distance:4,homeDistance:0,aggressive:true};
  LiveCombat.awareness(s,1,near,p);assert.equal(s.phase,'alert');assert.ok(s.awareness>0&&s.awareness<100);
  LiveCombat.awareness(s,2,{...near,visible:false},p);assert.equal(s.phase,'idle');
  LiveCombat.engage(s);LiveCombat.awareness(s,2,{...near,visible:false},p);assert.equal(s.awareness,100);
  LiveCombat.awareness(s,6,{...near,visible:false},p);assert.equal(s.phase,'return');
  assert.equal(LiveCombat.engage(s),false);LiveCombat.awareness(s,1,{...near,homeDistance:2},p);assert.equal(s.phase,'return');
});
test('enemy windup can be dodged; control immunity prevents permanent repeated interruption',()=>{
  const s=LiveCombat.enemy(),p=LiveCombat.profile();LiveCombat.engage(s);
  assert.equal(LiveCombat.advanceEnemy(s,2,{canAttack:true},p),false);assert.ok(s.windup>0);
  assert.equal(LiveCombat.advanceEnemy(s,1,{canAttack:false},p),false);assert.equal(s.round,1);
  assert.equal(LiveCombat.interrupt(s,1.5),true);assert.equal(LiveCombat.interrupt(s,1.5),false);
  const before=JSON.stringify(s);LiveCombat.advanceEnemy(s,20,{canAttack:true,paused:true},p);assert.equal(JSON.stringify(s),before);
});
test('supercover LOS is symmetric and seals diagonal corners; transparent water remains visible',()=>{
  const blocked=(x,y)=>x===1&&y===0;
  assert.equal(LiveCombat.clearLine(0,0,1,1,blocked),false);
  assert.equal(LiveCombat.clearLine(1,1,0,0,blocked),false);
  assert.equal(LiveCombat.clearLine(0,0,5,0,()=>false),true);
  assert.equal(LiveCombat.clearLine(0,0,5,0,(x,y)=>x===3&&y===0),false);
});
test('pursuit finds a route around a wall instead of walking into it',()=>{
  const blocked=(x,y)=>x<0||y<0||x>6||y>5||(x===2&&y<4);
  assert.deepEqual(LiveCombat.pathStep([1,1],[4,1],blocked),[1,2]);
  assert.equal(LiveCombat.pathStep([1,1],[4,1],()=>true),null);
});

test('creature pursuit and return take all eight bearings on open ground and seal both diagonal flanks',()=>{
  const bearings=['f','dl','l','ul','b','ur','s','dr'];
  const directions=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
  directions.forEach(([dx,dy],i)=>{
    const target=[dx*3,dy*3], options={range:0,diagonals:true};
    assert.equal(LiveCombat.heading(dx,dy),bearings[i]);
    assert.deepEqual(LiveCombat.pathStep([0,0],target,()=>false,options),[dx,dy]);
    if(dx && dy)for(const flank of [[dx,0],[0,dy]]){
      const block=(x,y)=>x===flank[0] && y===flank[1];
      assert.notDeepEqual(LiveCombat.pathStep([0,0],target,block,options),[dx,dy]);
    }
  });
  assert.equal(LiveCombat.heading(1,.01),'s');
  assert.equal(LiveCombat.heading(0,0,'ul'),'ul');
});

test('a sequence charges one pip and one retry per committed basic while preserving a gold refill', () => {
  const bar = LiveCombat.basicSequence();
  LiveCombat.bindSequence(bar, 0);
  LiveCombat.fillSequence(bar);
  assert.equal(LiveCombat.commitBasic(bar), 0);
  assert.equal(LiveCombat.commitBasic(bar), 0);
  assert.equal(bar.pips, 3);
  LiveCombat.fillSequence(bar, 20);
  assert.equal(bar.pips, 5);
  for (let swing = 0; swing < 3; swing++) assert.equal(LiveCombat.commitBasic(bar), 20);
  bar.retry = LiveCombat.BASIC_COMMITMENTS;
  for (let swing = 0; swing < 2; swing++) assert.equal(LiveCombat.commitBasic(bar), 20);
  assert.deepEqual(bar, {circle: 0, pips: 0, bonusPercent: 0, retry: 3});
  LiveCombat.fillSequence(bar, 16);
  assert.equal(LiveCombat.commitBasic(bar), 16);
  LiveCombat.bindSequence(bar, 0);
  assert.deepEqual(bar, {circle: 0, pips: 4, bonusPercent: 16, retry: 2});
  LiveCombat.bindSequence(bar, 1);
  assert.deepEqual(bar, {circle: 1, pips: 0, bonusPercent: 0, retry: 2});
});

test('combat contribution retains a partial assisted share and settlements reset with the enemy',()=>{
  for(const [tier,factor,share] of [[0,1,1],[1,.95,.85],[2,.90,.70],[3,.85,.55]]){
    assert.equal(LiveCombat.assistDamage(tier),factor);
    assert.equal(LiveCombat.assistXpShare(tier),share);
  }
  const enemy={};
  LiveCombat.recordDamage(enemy,50,2);
  LiveCombat.recordDamage(enemy,0,3);
  LiveCombat.recordDamage(enemy,50,0);
  assert.equal(LiveCombat.killXpShare(enemy),.85);
  assert.equal(LiveCombat.killXpShare({}),1);
});
test('evasion requires a visible opponent, meaningful movement and nearby footing',()=>{
  assert.equal(LiveCombat.evasiveOpening([0,0],[0,0],2,3,true),false);
  assert.equal(LiveCombat.evasiveOpening([0,0],[.7,0],2,3,true),true);
  assert.equal(LiveCombat.evasiveOpening([0,0],[1,0],5.1,3,true),false);
  assert.equal(LiveCombat.evasiveOpening([0,0],[1,0],2,3,false),false);
});
test('crowded nameplates have three separated lanes within the view',()=>{
  const lanes=[];
  for(const expected of [80,54,28]){
    const lane=LiveCombat.labelLane(100,80,72,lanes);
    assert.equal(lane.bottom,expected);
    lanes.push(lane);
  }
  assert.equal(LiveCombat.labelLane(100,80,72,lanes),null);
  assert.equal(LiveCombat.labelLane(100,24,72,[]),null);
});
