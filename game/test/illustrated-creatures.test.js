const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const sources = ['artillustratedcreatures','illustrated_creature_view'].map(name =>
  fs.readFileSync(require.resolve('../src/'+name+'.js'),'utf8'));
const {view,art} = vm.runInNewContext(sources.join('\n')+';({view:IllustratedCreatureView, art:IllustratedCreatureArt})');
const state = (windup,striking,artReleased) => ({windup,windupTotal:1,striking,artReleased,
  chargedAttack:{type:'shot',magic:true}});

test('illustrated plates remain synced with actual contact and magic release', () => {
  for(const [id, entry] of Object.entries(art)) {
    for(const [windup,strike,released,expected] of [
      [1,0,true,0],[.001,0,true,entry.release-1],[0,.34,true,entry.release],
      [0,.001,true,entry.attack.columns-1],[0,.34,false,0]
    ]) {
      const selected = view.action(entry,false,0,state(windup,strike,released));
      assert.equal(selected[1],expected,id);
      assert.equal(selected[0],released?'attack':'walk',id);
    }
    assert.equal(view.action(entry,true,entry.stride,null)[1],0,id);
    assert.equal(view.action(entry,true,entry.stride-.001,null)[1],entry.walk.columns-1,id);
    assert.equal(entry.attack.bearings.join(','),view.directions.join(','),id);
  }
  assert.equal(art.d72.walk.columns,4);
  assert.equal(art.d72.attack.columns,8);
  assert.equal(art['ashwing-dragon'].walk.columns,6);
  assert.equal(art['ashwing-dragon'].attack.columns,6);
});

test('species overrides preserve shared guard and crawler identities', () => {
  const e = {kind:'mon',species:'seal7-0',inst:{art:'d72',tpl:'b703'}};
  assert.equal(view.artFor(e,{}),art.d72);
  assert.equal(view.binding({kind:'keeper',species:'weir-hydra'}),'boss3');
  assert.equal(view.binding({kind:'mon',species:'iron-mantis'}),'b506');
  assert.equal(view.binding({kind:'mon',species:'d41'}),undefined);
  assert.equal(view.binding({kind:'corpse',species:'weir-hydra'}),undefined);
  assert.equal(view.artFor({kind:'mon',inst:{tpl:'b403'}},{}),null);
});

test('illustrated release pages can replace recent travel pages within the shared budget', () => {
  const loads=[],released=[];
  class Image {
    set src(value){this.url=value;loads.push(value);}
    removeAttribute(attribute){if(attribute==='src')released.push(this.url);}
  }
  const source=fs.readFileSync(require.resolve('../src/native_creature_view.js'),'utf8');
  const cache=vm.runInNewContext(source+';NativeCreatureView',{Image});
  const page=(motion,combatPage=false)=>({cell:[220,225],columns:8,bearings:view.directions,motion,combatPage});
  cache.frame(page('walk-one'),'f',0,1000);
  cache.frame(page('walk-two'),'f',0,1030);
  cache.frame(page('release',true),'f',0,1050);
  assert.deepEqual(loads,['art/walk-one','art/release']);
  assert.deepEqual(released,['art/walk-one']);
});
