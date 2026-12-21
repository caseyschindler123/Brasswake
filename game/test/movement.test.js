const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../src/movement');
const actor=()=>({x:0,y:0,fx:0,fy:0,path:[[1,0]],run:true,manual:true});
test('manual stopping preserves a mid-tile position and restarting never rolls back',()=>{
  const p=actor();M.advance(p,1,0,.31,()=>false);const at=p.fx;M.stop(p);
  assert.equal(p.fx,at);assert.equal(p.path.length,0);assert.equal(p.run,false);
  M.advance(p,1,0,.2,()=>false);assert.ok(p.fx>at);assert.equal(p.x,1);
});
test('steering is immediate and diagonal speed matches cardinal travel',()=>{
  const p=actor(),q=actor();M.advance(p,1,0,.24,()=>false);const x=p.fx;
  M.advance(p,0,1,.24,()=>false);assert.equal(p.fx,x);assert.ok(p.fy>.23);
  M.advance(q,1,1,.48,()=>false);assert.ok(Math.abs(Math.hypot(q.fx,q.fy)-.48)<1e-9);
});
test('swept motion cannot tunnel through a wall and slides along its open edge',()=>{
  const p=actor(),blocked=(x,y)=>x===1;
  M.advance(p,1,0,8,blocked);assert.ok(p.fx<.35);assert.equal(p.x,0);
  M.advance(p,1,1,1,blocked);assert.ok(p.fx<.35);assert.ok(p.fy>.6);
});
test('tile entry events happen once per crossed tile and relocation stops remaining movement',()=>{
  const p=actor(),seen=[];M.advance(p,1,0,3,()=>false,(x,y)=>{seen.push([x,y]);return x<2;});
  assert.deepEqual(seen,[[1,0],[2,0]]);assert.ok(p.fx<2);assert.equal(p.x,2);
});
test('a sealed diagonal corner remains impassable',()=>{
  const p=actor();M.advance(p,1,1,2,(x,y)=>(x===1&&y===0)||(x===0&&y===1));
  assert.equal(p.x,0);assert.equal(p.y,0);
});
test('a newly arrived occupant never traps the player in an existing partial overlap',()=>{
  const p=actor();M.advance(p,1,0,.48,()=>false);const before=p.fx;
  assert.equal(M.advance(p,1,0,.05,(x,y)=>x===1&&y===0),0);
  M.advance(p,-1,0,.4,(x,y)=>x===1&&y===0);assert.ok(p.fx<before-.39);
});
test('shorter frames after wall contact cannot add work or sleep credit',()=>{
  const speed=require('../src/actor_rig').speed(false);
  const contracts=require('../src/career_contracts');
  // The last gaps in the two WebKit traces admitted a later 17 or 9 ms
  // step even after many fully blocked 50 ms frames.
  for(const [x,y,dx,dy,short] of [[.3240048966139,-.3247904992854,1,-1,17],
    [-.0425288625893,.3279963426025,0,1,9]]){
    for(const sign of [1,-1]){
      const p={...actor(),fx:x*sign,fy:y*sign};
      const step=ms=>{
        const t=ms/1000,a=p.fx,b=p.fy;
        const distance=M.advanceOnFoot(p,dx*sign,dy*sign,t*speed,(i,j)=>!!(i||j));
        const eligible=contracts.walkingSeconds(p.fx-a,p.fy-b,t);
        return [distance,contracts.travelTime(t,t,eligible)];
      };
      assert.ok(step(50)[0]<=speed*.05);
      for(const ms of [short,1,2,3,7,8,9,16,17,25,33,50])assert.deepEqual(step(ms),[0,0]);
      assert.equal(p.x,0);assert.equal(p.y,0);
      assert.ok(Math.abs(p.fy)<.5-M.radius);
    }
  }
});
test('stopping at a tile edge preserves stricter silhouettes and existing overlaps',()=>{
  const p=actor(),wall=x=>x===1;
  const forward=()=>M.advanceOnFoot(p,1,0,.05,wall,undefined,(x,y,nx)=>nx<=.33);
  p.fx=.32;assert.equal(forward(),0);assert.equal(p.fx,.32);
  p.fx=.48;assert.equal(forward(),0);assert.equal(p.fx,.48);
});
