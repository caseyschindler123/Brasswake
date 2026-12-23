const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const WaterLocomotion=require('../src/water_locomotion');
const ActorRig=require('../src/actor_rig');

test('shore immersion follows the fractional crossing in either direction',()=>{
  const depth=x=>x<1?0:x>2?1.5:1;
  const levels=[.5,.75,1,1.5,2,2.25,2.499].map(x=>WaterLocomotion.immersion(x,4,depth));
  assert.deepEqual(levels.slice(0,6),[0,.5,1,1,1,1.25]);
  assert.ok(Math.abs(levels.at(-1)-1.5)<.002);
  for(const x of [.55,.7,.9,1,1.3]){
    const expected=WaterLocomotion.immersion(x,4,depth);
    assert.equal(WaterLocomotion.immersion(4,x,(_,y)=>depth(y)),expected);
    assert.ok(Math.abs(WaterLocomotion.immersion(3-x,4,a=>depth(3-a))-expected)<1e-8);
  }
  const corner=(x,y)=>x===0&&y===0?0:1;
  assert.equal(WaterLocomotion.immersion(.75,.75,corner),.75);
});

test('water contact uses the projected ground anchor and only the supported foot',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_water_locomotion.js'),'utf8');
  const P={moving:true,wd:1},host={visionReduced:()=>false};
  const context={P,host,WaterLocomotion,ActorRig,K:3,document:{hidden:false},
    SeasonalEnvironment:{settings:()=>({reducedEffects:false})}};
  vm.runInNewContext(source,context);
  const im={originX:21,originY:72,height:78,width:48,
    feet:[[12,72,72,0],[30,63,72,.1]],supports:[[12,72]]};
  const draw=(now,flip=false)=>{
    const arcs=[],lines=[];
    const g={save(){},restore(){},scale(){},beginPath(){},stroke(){},fill(){},
      translate(x,y){assert.equal(x,flip?19:17);assert.equal(y,38);},
      arc(...a){arcs.push(a)},ellipse(...a){lines.push(a)}};
    context.wadeContact(g,im,10,20,flip,1,1,1,now);
    return {arcs,lines};
  };
  const first=draw(100);
  assert.equal(first.arcs.length,2);
  assert.deepEqual(first.lines[1].slice(0,2),[-3,0]);
  im.height+=15;
  assert.equal(draw(300).arcs.length,0,'holding the same step cannot restart it');
  P.wd+=.2;
  im.flight=true;
  assert.equal(draw(320).lines.length,1);
  im.flight=false;
  P.wd+=.2;
  assert.equal(draw(350,true).lines[1][0],3);
  P.moving=false;
  assert.equal(draw(380).lines.length,1);
  P.moving=true;
  host.visionReduced=()=>true;
  P.wd+=.2;
  assert.equal(draw(400).lines.length,1);
});
