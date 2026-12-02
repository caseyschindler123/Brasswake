const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function source(name) {
  return fs.readFileSync(path.resolve(__dirname, '../src', name+'.js'), 'utf8');
}

test('a closed carried book stays at the ribs when palms move and opens in the reading pose', async () => {
  class ImageFixture { set src(value) { queueMicrotask(() => this.onload()); } }
  const ctx = vm.createContext({ ArtData:{}, Image: ImageFixture });
  vm.runInContext(source('artpaintedgear'),ctx);
  const gear = vm.runInContext(source('painted_gear')+';PaintedGear',ctx);
  assert.ok(await gear.preload());
  const artwork = ctx.ArtData.paintedGear.entries;
  const frame = { head:[5,50,10], sockets:{
    leftPalm:{p:[61,59],depth:0},rightPalm:{p:[37,61],depth:0},
    leftForearm:{p:[61,55],depth:0},rightForearm:{p:[37,57],depth:0},
    collar:{p:[50,23]},torso:{p:[50,32],depth:0},waist:{p:[50,45]},
  }};
  const painter = (state,direction) => {
    const calls=[];let point=[];
    const noop=()=>{};
    const g={save:noop,restore:noop,rotate:noop,scale:noop,beginPath:noop,rect:noop,closePath:noop,
      clip:noop,moveTo:noop,lineTo:noop,translate:(...p)=>{point=p;},
      drawImage:(_,...args)=>calls.push({rect:args.slice(0,4),p:point})};
    for (const layer of ['back','front']) gear.drawWorld(g,{gear:{weapon:'off-book'}},frame,{layer,state,direction});
    assert.equal(calls.length,1);
    return calls[0];
  };
  for (let d=0; d<8; d++) {
    const walk=painter('walk',d);
    assert.deepEqual(walk.rect,Array.from(artwork['relic-u_r5'].rect));
    frame.sockets.leftPalm.p[1]+=8;frame.sockets.rightPalm.p[0]-=7;
    assert.deepEqual(painter('run',d).p,walk.p);
    frame.sockets.leftPalm.p[1]-=8;frame.sockets.rightPalm.p[0]+=7;
    assert.deepEqual(painter('book',d).rect,Array.from(artwork['off-book'].rect));
  }
});

test('the frontal underlay clears old scalp and ponytail at the measured neck and keeps the shoulders', () => {
  const ctx=vm.createContext({PaintedCharacterView:require('../src/painted_character_view')});
  const id=vm.runInContext(source('painted_identity')+';PaintedIdentity',ctx);
  const mask=new Uint8ClampedArray(300*150*4), body=new Uint8ClampedArray(mask.length);
  const pixel=(x,y)=>(300*y+x)*4;
  for(const [x,y] of [[122,62],[169,98],[154,98],[184,119]])body.set([61,51,43,255],pixel(x,y));
  id.clearBakedHead(body,mask,{rowWidth:300,x:150,y:46,width:36},
    {key:'woman-light-doll',source:{crown:[96,25],neckTop:92},scale:.8});
  assert.equal(body[pixel(122,62)+3],0);
  assert.equal(body[pixel(169,98)+3],0);
  assert.equal(body[pixel(154,98)+3],255);
  assert.equal(body[pixel(184,119)+3],255);
});
