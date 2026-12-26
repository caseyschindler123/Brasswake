'use strict';
const assert = require('node:assert/strict');
const {enter,checkpoint,controls} = require('./player.cjs');

// Observe actual Web Audio nodes without replacing the mixer or its clock.
function recordLoops() {
  if (!window.AudioBufferSourceNode) return;
  const proto = AudioBufferSourceNode.prototype;
  const start = proto.start, stop = proto.stop;
  window.liveLoops = new Set();
  proto.start = function(...args) {
    const result = start.apply(this,args);
    if (this.loop) {
      liveLoops.add(this);
      this.addEventListener('ended', () => liveLoops.delete(this), {once:true});
    }
    return result;
  };
  proto.stop = function(...args) {
    const result = stop.apply(this,args);
    liveLoops.delete(this);
    return result;
  };
}

function placeAtShore() {
  const m = Scene.debug().world;
  const [cx,cy] = Scene.towns()[1];
  const host = __bw.HOST, sound = host.sound;
  host.sound = (name,detail) => {
    if (name==='water') window.waterLevels = detail;
    return sound(name,detail);
  };
  const threats = m.ents.filter(e => e.agg && !e.dead);
  let near, far;
  // Use generated shoreline geography, independently of the sound classifier.
  for (let y=cy-110; y<=cy+110 && !(near && far); y++) {
    for (let x=cx-110; x<=cx+110 && !(near && far); x++) {
      const i=y*m.w+x;
      if (m.reg[i]!==1 || m.t[i]>1 || m.solid[i] || m.occ.has(i)) continue;
      const sea = [i+1,i-1,i+m.w,i-m.w].some(j => m.t[j]===4 && m.b[j]===0 && !m.freshwater?.has(j));
      if (sea ? near : far) continue;
      if (threats.some(e => Math.hypot(e.fx-x,e.fy-y)<16)) continue;
      if (sea) near=[x,y];
      else {
        let dry=true;
        for (let j=y-12;j<=y+12 && dry;j++) for (let k=x-12;k<=x+12;k++) {
          const q=j*m.w+k;
          if (m.t[q]===4 || m.bridgeWater?.has(q) || m.regionalWaterUnder?.has(q)) {dry=false;break;}
        }
        if (dry) far=[x,y];
      }
    }
  }
  if (!near || !far) throw Error('Missing ocean or inland position');
  Scene.hop(...near);
  return {near,far};
}

// Start with a synthetic drop at the character's feet. Its selection,
// collection and empty-body effects still run through the normal controls.
async function satchel(ctx) {
  const {page} = ctx;
  const {use} = controls(ctx);
  const before = await page.evaluate(() => {
    const [x,y] = Scene.pos(), host=__bw.HOST, sound=host.sound;
    const body={x,y,fx:x,fy:y,name:'Wharf Rat, dead',kind:'corpse',dead:1,decay:300,
      r:1,sub:'Body',loot:{gold:7},fallenAt:performance.now()};
    Scene.debug().world.ents.push(body);
    window.awardSounds=[];
    host.sound=(name,detail)=>{awardSounds.push(name); return sound(name,detail);};
    host.interact(body);
    return __bw.S.gold;
  });
  const coin = page.locator('[data-satchel] [data-menu-action="loot.take"]:visible');
  await use(coin);
  assert.equal(await page.evaluate(()=>__bw.S.gold),before);
  await checkpoint(ctx,'satchel');
  await use(coin);
  await coin.waitFor({state:'hidden'});
  const result = await page.evaluate(()=>({gold:__bw.S.gold, sounds:awardSounds,closed:!__bw.LB}));
  assert.equal(result.gold,before+7);
  assert.ok(result.closed);
  assert.ok(!result.sounds.includes('coins'),'Creature satchel played the coin flourish');
  assert.ok(await page.evaluate(()=>{
    const at=Scene.pos();
    Scene.FX.treasure(...at);
    return awardSounds.includes('coins');
  }),'Ordinary treasure lost its coin cue');
}

async function run(ctx) {
  const {page,log} = ctx;
  await page.addInitScript(recordLoops);
  await enter(ctx,'Nell',{});
  await satchel(ctx);
  const {near,far} = await page.evaluate(placeAtShore);
  const audio = await page.evaluate(() => Sound.state());
  log(JSON.stringify({near,far,audio}));
  await page.waitForFunction(() => window.waterLevels?.ocean>.8);
  if (audio==='running') {
    await page.waitForFunction(() => [...liveLoops].some(n =>
      Math.abs(n.buffer.duration-Sound.SAMPLES.s_ambient_ocean)<.003));
  }
  await page.waitForFunction(() => Scene.debug().viewSettled);
  await checkpoint(ctx,'at-the-water');
  await page.evaluate(pos => { window.waterLevels=null; Scene.hop(...pos); },far);
  await page.waitForFunction(() => window.waterLevels &&
    ['ocean','river','stream'].every(k => window.waterLevels[k]===0));
  if (audio==='running') {
    await page.waitForFunction(() => ![...liveLoops].some(n =>
      Math.abs(n.buffer.duration-Sound.SAMPLES.s_ambient_ocean)<.003));
  }
  const state = await page.evaluate(() => Sound.status().effects);
  assert.ok(state.bytes<=4*1024*1024 && state.voices<=12);
  assert.ok(!state.cached.includes('s_ambient_harbour'));
}

module.exports = {name:'coast-sound',localOnly:true,run};
