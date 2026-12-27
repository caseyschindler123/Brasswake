'use strict';
const {sourcePath} = require('../source.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const {sample,draw,drawRoom,duration,sqlLines}=require(sourcePath('pilgrimage_cinema'));
const {extraordinary:query}=require('../../src/pilgrimage_campaign_text');

test('the inscription preserves complete SQL tokens, line order, indentation and punctuation',()=>{
  for(const columns of [26,39,68]){
    const lines=sqlLines(query,columns);
    assert.equal(lines[0],'WITH RECURSIVE');
    assert.ok(lines.every(row=>row.length<=columns));
    assert.ok(lines.some(row=>row.startsWith('    SELECT')));
    assert.ok(lines.includes('FROM loads'));
    assert.equal(lines.join(' ').replace(/\s+/g,' '),query.replace(/\s+/g,' '));
    assert.ok(lines.at(-1).endsWith('point'));
  }
});

test('the room holds still before the small gesture and only the arriving wave breaks the dummy',()=>{
  assert.equal(duration,20000);
  assert.ok(sample(1150).tilt>0);
  assert.equal(sample(1999).grey,0);
  assert.equal(sample(6000).grey,1);
  assert.equal(sample(3999).sql,0);
  assert.ok(sample(8000).sql>0&&sample(8000).sql<1);
  assert.equal(sample(7500).camera,1);
  assert.equal(sample(9000).camera,0,'return to the wide shot before Odalys speaks');
  assert.equal(sample(9900).camera,0);
  const held=sample(12000);
  assert.deepEqual(sample(12999),held);
  assert.equal(held.sql,1);
  assert.ok(held.actors.slice(1).every(a=>a.row===19&&a.p>=.25&&a.p<.75));
  assert.equal(held.actors[0].row,13);
  const flight=sample(13700);
  assert.ok(flight.release>0&&flight.release<1);
  assert.equal(sample(13999).dummy,'whole');
  assert.equal(sample(14000).dummy,'wreck');
  assert.equal(sample(14000).burst,0);
  const end=sample(duration);
  assert.deepEqual(sample(duration+900),end);
  assert.equal(end.grey,0);
  assert.equal(end.actors[0].row,19);
  assert.equal(end.actors[0].p,1);
  assert.equal(end.actors[1].row,19);
  assert.ok(end.actors[1].p>=.25&&end.actors[1].p<.75);
  assert.ok(end.actors[1].x>held.actors[1].x+35);
  assert.equal(end.dummy,'wreck');
  // A seek or paused resize cannot inherit state from a later frame.
  assert.deepEqual(sample(12345),held);
});

test('draw one cast with grounded origins and real SQL, waiting for the room and dummy',()=>{
  const frames=[],words=[];
  let layer=0,x=0,y=0,scale=1;
  const layout=[],letters=[];
  const call=(...args)=>{
    for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));
  };
  const gradient={addColorStop:call};
  const g=new Proxy({save(){layer++;layout.push([x,y,scale]);},
    restore(){assert.ok(--layer>=0);[x,y,scale]=layout.pop();},
    translate(dx,dy){x+=scale*dx;y+=scale*dy;},
    scale(s){scale*=s;},
    // Every token has a level origin. Capture all visible glyph centres.
    fillText(s,...args){
      words.push(s);
      const dx=Number(this.font.match(/(\d+)px/)[1])*.625;
      for(let i=0;i<s.length;i++)letters.push({x:x+dx*(i+.5),y,scale});
      call(...args);
    },
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient
  },{get:(o,k)=>k in o?o[k]:call});
  const body={originX:24,originY:72,width:54,height:75};
  const scene={g,cast:{},query,readyFrame:a=>{frames.push(a.name);return body;},
    paint:()=>({rect:call,line:call,oval:call,wood:call,paper:call,loop:call,shard:call}),
    setting:()=>true,practice:()=>true};
  for(const [w,h] of [[352,440],[300,168],[900,425]]){
    for(const t of [0,1040,4200,4700,5300,5420,6200,6500,6620,9890,12600,13600,14000,14460,15600,18100,20000]){
      frames.length=letters.length=0;
      assert.equal(draw({...scene,w,h,t}),true);
      assert.deepEqual(frames.sort(),['Hesper Coyle','Odalys Brine','You']);
      assert.equal(layer,0);
      for(const a of letters){
        const margin=5*a.scale;
        assert.ok(a.x>=margin&&a.y>=margin&&a.x<=w-margin&&a.y<=h-margin,'script outside the frame at '+t);
        for(const b of letters){
          if(a===b)continue;
          assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>7*Math.min(a.scale,b.scale),'overlapping glyphs at '+t);
        }
      }
    }
  }
  assert.ok(words.join('').includes('RECURSIVE'));
  const desks=[],shards=[];
  const art=()=>({...scene.paint(),wood:(...p)=>desks.push(p),shard:id=>shards.push(id)});
  drawRoom(g,art,false);
  const first=desks.splice(0);
  assert.deepEqual(shards,[]);
  drawRoom(g,art,true);
  assert.equal(desks.length,first.length,'only the furniture uses drawn timber');
  assert.deepEqual([...new Set(shards)].sort(),[0,1,2,3,4,5,6,7,8]);
  assert.ok(desks[0][0]<first[0][0]);
  assert.equal(layer,0);
  for(const key of ['setting','practice']){
    assert.equal(draw({...scene,w:360,h:315,t:14000,[key]:()=>false}),false);
  }
});

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {resolve,paths}=require('../../src/character_identity');

test('default bodies and both teachers have sheets for every cinematic pose type',()=>{
  const code=['character_data','character_bank'].map(f=>
    fs.readFileSync(path.resolve(__dirname,'../../src/'+f+'.js'),'utf8')).join('\n');
  const bank=vm.runInNewContext(code+'\nCharacterBank');
  const offers=new Set();
  const roles=new Map();
  for(let ms=0;ms<=duration;ms+=10){
    for(const actor of sample(ms).actors){
      assert.ok(Number.isInteger(actor.face)&&actor.face>=0&&actor.face<8);
      assert.ok(Number.isFinite(actor.p)&&actor.p>=0&&actor.p<=1);
      if(!roles.has(actor.name))roles.set(actor.name,new Set());
      roles.get(actor.name).add(actor.row);
    }
  }
  for(const [name,rows] of roles){
    for(const combo of name==='You'?[1,2,3,4,5,6,7,8,9,10]:[1]){
      const look=resolve({combo,gear:{weapon:null,shield:null}},name==='You'?undefined:{kind:'folk',name,r:1});
      const body=look.sex==='w'?'Woman':'Man';
      for(const key of paths(look))offers.add(key);
      for(const row of rows){
        if(row===19){
          const item=bank.data('activity').find(a=>a.body===body&&a.key===look.suit&&a.activity==='fall');
          assert.equal(item.frames,4);
          offers.add('activity/'+item.file);
        }else if(row===13){
          const attack=bank.data('combat');
          const east=attack.rows.find(a=>a.sex===body&&a.heading==='E');
          const sheet=attack.atlas[(look.suit==='tunic'?'':look.suit+'-')+east.bank];
          assert.equal(east.frames.length,12);
          offers.add('combat/'+sheet.file);
        }else{
          const motion={'-1':'Turn',0:'Walk',5:'Run'}[row];
          const sheet=bank.data('cloth').find(a=>a.body===body&&a.key===look.suit&&a.action===motion);
          offers.add('folio/cloth/'+sheet.file);
        }
      }
    }
  }
  for(const key of offers){
    const url=bank.url(key);
    assert.ok(url,key);
    assert.ok(fs.existsSync(path.resolve(process.env.BW_GAME_ASSETS||path.resolve(__dirname,'../../art'),
      url.slice('art/'.length))),key);
  }
});
