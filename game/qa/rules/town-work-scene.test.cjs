'use strict';
const {sourcePath} = require('../source.cjs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const {towns}=require('../../src/town_quests.js');
const scene=require(sourcePath('town_work_scene'));
const source=fs.readFileSync(require.resolve('../../src/artdata.js'),'utf8');
const atlas=JSON.parse(source.slice(source.indexOf('{'),source.lastIndexOf('}')+1));

// Check what the renderer actually draws. Neither a changed label nor a
// different result key counts as a different final action.
function frame(path,done,time) {
  const ops=[];
  const g=new Proxy({},{
    get:(_,name)=>(...args)=>{
      for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),name);
      if(name==='drawImage')assert(args[0],path+' has a missing cut');
      if(name.startsWith('create'))return {addColorStop(){}};
      if(name==='drawImage'||name==='lineTo'||name==='ellipse'||name==='rotate')ops.push([name,...args]);
    }
  });
  const figures=(role,dir,phase)=>({role,dir,phase,width:40,height:72,originX:20,originY:72});
  scene.paint(g,{floor:'floor',wood:'wood',places:'places',flock:'flock'},figures,path,done,time);
  assert(ops.some(op=>op[1]?.role==='hero'),path+' missing player');
  return JSON.stringify(ops);
}

test('Town jobs show movement and distinct outcomes for every supported path',()=>{
  const paths=towns.flatMap(t=>t.paths.map(p=>p.id));
  assert.equal(new Set(paths).size,16);
  const results=new Set();
  global.ArtData=atlas;
  try{
    for(const path of paths)for(const done of [false,true]){
      const end=frame(path,done,1);
      assert.notEqual(frame(path,done,.38),end,path+' frozen');
      assert(!results.has(end),path+' reused a previous physical outcome');
      results.add(end);
    }
  }finally{delete global.ArtData}
  assert.equal(results.size,32);
});

test('Town work never invents a route or treats a query grade as the outcome',async()=>{
  const canvas={dataset:{}};
  await scene.play(canvas,'unavailable',true);
  await scene.play(canvas,'line','correct');
  assert.deepEqual(canvas.dataset,{});
});
