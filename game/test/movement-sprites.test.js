'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const MountView=require('../src/mount_view');
const {stride}=require('../src/artmount');

test('mounted distance survives uneven updates, stops and pace switches',()=>{
  for(const hz of [30,60,120]){
    const actor={mountCycle:.01};
    for(const running of [false,true,false]){
      const length=running?stride.gallop:stride.walk;
      let contacts=0;
      for(let tick=0;tick<hz;tick++){
        contacts+=MountView.advance(actor,length*(tick%2?1.5:.5)/hz,running);
        const phase=actor.mountCycle;
        assert.equal(MountView.advance(actor,0,!running),0);
        assert.equal(actor.mountCycle,phase);
      }
      assert.equal(contacts,4);
      assert.ok(Math.abs(actor.mountCycle-.01)<1e-12);
    }
  }
});

test('Highwatch profile reins, seat and stirrup follow each painted rider key',()=>{
  // Observe the generated compositor at its registered 168-unit projection.
  const source=fs.readFileSync(path.join(__dirname,'../src/character_sources.js'),'utf8');
  const art=vm.runInNewContext(source.replace('return {prepare,finish,knight}', 'return {prepare,metadata}')+';CharacterSources');
  const close=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.01,'detached rider contact');
  for(const mode of ['m','f'])for(const gait of ['walk','gallop']){
    const row={mode,gait,key:'highwatch-black',custom:true};
    const paint=art.prepare(row,'E',file=>file);
    // Pull authored offsets independently of the compositor's absolute hand positions.
    const profile=art.metadata('riders')[mode+gait];
    for(let i=0;i<32;i++){
      const starts=[],ends=[];
      let stamp;
      paint({
        save(){},restore(){},translate(){},scale(){},beginPath(){},stroke(){},
        moveTo(x,y){starts.push([x,y])},lineTo(x,y){ends.push([x,y])},
        quadraticCurveTo(u,v,x,y){ends.push([x,y])},
        drawImage(file,...args){if(file==='riders.webp')stamp=args}
      },i);
      const cell=profile.angles[2][profile.keys[i>>2]];
      assert.deepEqual(stamp.slice(0,4),[cell.x,cell.y,288,288]);
      assert.deepEqual(stamp.slice(6),[96,96]);
      const hand=cell.hand.map((n,j)=>stamp[4+j]+cell.anchor[j]+n);
      const boot=cell.sole.map((n,j)=>stamp[4+j]+cell.anchor[j]+n);
      close(starts[1],hand);
      close(ends[0],[boot[0]-.8,boot[1]-1.5]);
      assert.throws(()=>close([starts[1][0]+2,starts[1][1]],hand),/detached/);
    }
  }
});
