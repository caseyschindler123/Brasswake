'use strict';

// Run against the local Dev listener for the exact dungeon/layout build being studied.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('@playwright/test');
const [output, base] = process.argv.slice(2);
assert(output && base, 'Usage: node creature-route-snapshot.cjs <json> <local Dev URL>');
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname), 'Use the local Dev listener');

async function snapshot() {
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.goto(new URL('/__dev/game?visual_test=1',base).href);
    await page.waitForFunction(()=>window.Dev,null,{timeout:45000});
    const traits=await page.evaluate(()=>{
      const stamp=(e,ox,oy)=>({...Object.fromEntries(['id','kind','name','r','species','role','floor','room','lifeKey','storyKeeper','lieutenant','mastery','deepBoss','solid','agg','tutorial'].map(k=>[k,e[k]])),
        x:e.x-ox,y:e.y-oy,home:(e.home||[e.x,e.y]).map((p,i)=>p-(i?oy:ox)),
        inst:e.inst,terr:e.terr?{camp:e.terr.camp}:null});
      window.captureCreatureRoute=(map,{id,r,center,entry,forward,kind,f,origin,size})=>{
        const [left,top]=origin||[Math.max(0,center[0]-32),Math.max(0,center[1]-32)];
        const [w,h]=size||[Math.min(65,map.w-left),Math.min(65,map.h-top)];
        const local=([x,y])=>[x-left,y-top];
        const contains=(x,y)=>x>=left&&x<left+w&&y>=top&&y<top+h;
        const hostile=e=>['mon','keeper','guard'].includes(e.kind)&&!e.tutorial&&
          !e.dead&&Dungeons.combatProfile(e).hostile;
        const solid=[],opaque=[],road=[];
        for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
          const i=y*map.w+x;
          solid.push(Number(!!map.solid[i]));
          opaque.push(Number(!!(map.opaque?map.opaque[i]:map.solid[i]&&map.t[i]!==4)));
          if(kind!=='dungeon'&&map.t[i]===2&&!map.solid[i]&&map.reg[i]===r&&!Geography.inTown(x,y))road.push(local([x,y]));
        }
        const nearby=map.ents.filter(e=>contains(e.x,e.y));
        const enemies=nearby.filter(hostile).map(e=>stamp(e,left,top));
        const occupiers=nearby.filter(e=>e.solid&&!hostile(e)&&e.kind!=='dtravel'&&!e.npcHunter)
          .filter(e=>e.kind!=='adventurer'&&e.kind!=='corpse').map(e=>local([e.x,e.y]));
        return {id,r,f,kind,center:local(center),entry:local(entry),forward:forward&&local(forward),origin:[left,top],w,h,
          solid:BufferLike(solid),opaque:BufferLike(opaque),road,enemies,occupiers};
      };
      function BufferLike(values) {
        let bits='';
        for(let i=0;i<values.length;i+=8){
          let byte=0;
          for(let b=0;b<8;b++)byte|=(values[i+b]||0)<<b;
          bits+=String.fromCharCode(byte);
        }
        return btoa(bits);
      }
      const {world}=Scene.debug(),camps=world.camps.map(c=>{
        const left=Math.max(0,c.x-c.radius-8),top=Math.max(0,c.y-c.radius-8);
        const right=Math.min(world.w,c.x+c.radius+9),bottom=Math.min(world.h,c.y+c.radius+9);
        return {id:c.id,r:c.r,center:[c.x,c.y],entry:c.entry,kind:c.id.startsWith('L')?'lair':'hunt',
          origin:[left,top],size:[right-left,bottom-top]};
      });
      const roads=[];
      for(let r=1;r<=8;r++){
        const lair=camps.find(c=>c.r===r&&c.kind==='lair');
        const [cx,cy]=lair.entry;
        let best,score=Infinity;
        for(let y=Math.max(2,cy-110);y<=Math.min(world.h-3,cy+110);y++)
          for(let x=Math.max(2,cx-110);x<=Math.min(world.w-3,cx+110);x++){
            const i=y*world.w+x;
            if(world.reg[i]!==r||world.t[i]!==2||world.solid[i]||Geography.inTown(x,y))continue;
            const dist=Math.hypot(cx-x,cy-y);
            if(dist<score){best=[x,y];score=dist;}
          }
        if(!best)throw Error('No regional road near '+lair.id);
        roads.push({id:'road-'+r,r,center:best,entry:best,kind:'road'});
      }
      return [...camps,...roads].map(c=>window.captureCreatureRoute(world,c));
    });
    const dungeon=await page.evaluate(()=>{
      const scenes=[];
      for(let r=1;r<=8;r++){
        if(__bw.DG)__bw.DP.exit();
        __bw.DP.enter(r);
        for(let f=0;f<4;f++){
          if(f)__bw.DP.floor(f);
          const {map}=Scene.debug();
          if(map.f!==f||map.r!==r)throw Error('Failed to activate dungeon '+r+'/'+f);
          const down=map.ents.find(e=>e.kind==='dtravel'&&e.to===f+1);
          const objective=down||map.ents.find(e=>e.deepBoss)||map.ents.find(e=>e.storyKeeper);
          if(!objective)throw Error('Floor has no forward objective '+r+'/'+f);
          scenes.push(window.captureCreatureRoute(map,{
            kind:'dungeon',id:'d'+r+'-'+(f+1),r,f,center:map.entry,entry:map.entry,
            forward:[objective.x,objective.y],origin:[0,0],size:[map.w,map.h]
          }));
        }
      }
      return scenes;
    });
    assert.equal(traits.filter(c=>c.kind==='road').length,8);
    assert.equal(traits.filter(c=>c.kind==='lair').length,13);
    assert.equal(traits.filter(c=>c.kind==='hunt').length,1);
    assert.equal(new Set(traits.map(c=>c.id)).size,traits.length);
    assert.equal(dungeon.length,32);
    const releaseResponse=await page.request.get(new URL('/release.json',base).href);
    const release=releaseResponse.ok()?await releaseResponse.json():null;
    fs.writeFileSync(output,JSON.stringify({base,release,scenes:[...traits,...dungeon]},null,1)+'\n');
    console.log('Captured 8 roads, 14 camps and 32 live dungeon floors');
  }finally{await browser.close();}
}
snapshot().catch(error=>{console.error(error);process.exitCode=1;});
