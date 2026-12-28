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
    if (window.trackLake && !this.loop) window.trackLake.push(this.buffer.duration);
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
    const click=Sound.buttonClick;
    Sound.buttonClick=button=>{
      if(button.dataset.menuAction?.startsWith('loot.'))awardSounds.push('loot-click');
      return click(button);
    };
    host.sound=(name,detail)=>{awardSounds.push(name); return sound(name,detail);};
    host.interact(body);
    return __bw.S.gold;
  });
  const markers=await page.evaluate(()=>{
    const body={kind:'corpse'};
    return [{},{mine:true},{adventurer:{}},{mine:true,empty:1}].map(flags=>!!__bw.HOST.mark({...body,...flags}));
  });
  assert.deepEqual(markers,[false,true,true,false],'Only unclaimed personal and adventurer recoveries retain the floating mark');
  const coin = page.locator('[data-satchel] [data-menu-action="loot.take"]:visible');
  await use(coin);
  assert.equal(await page.evaluate(()=>__bw.S.gold),before);
  await checkpoint(ctx,'satchel');
  await use(coin);
  await coin.waitFor({state:'hidden'});
  const result = await page.evaluate(()=>({gold:__bw.S.gold, sounds:awardSounds,closed:!__bw.LB}));
  assert.equal(result.gold,before+7);
  assert.ok(result.closed);
  assert.ok(!result.sounds.includes('loot-click'),'A satchel tap still clicked');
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
  await fieldRecordings(ctx,near,audio);
  await dawnLake(ctx,audio);
  const state = await page.evaluate(() => Sound.status().effects);
  assert.ok(state.bytes<=4*1024*1024 && state.voices<=12);
  assert.ok(!state.cached.includes('s_ambient_harbour'));
}

// A water update follows the field mix in the same frame. Capture a new
// sample while it is still attributable to this mix, before another effect
// can overwrite lastSample. Never count a cached or previously played bird.
function observeShower(host=__bw.HOST, effects=()=>Sound.status().effects, state=window) {
  const sound=host.sound;
  state.shoreCall=null;
  host.sound=(name,detail)=>{
    if (name!=='field') return sound(name,detail);
    state.fieldState=detail;
    const before=effects().serial;
    const result=sound(name,detail);
    const {serial,lastSample}=effects();
    if (detail?.h.shore && detail.weather.kind==='rain' && serial>before &&
        /^field_(curlew|oystercatcher)_/.test(lastSample)) state.shoreCall=lastSample;
    return result;
  };
}

async function fieldRecordings(ctx,near,audio) {
  const {page,log}=ctx;
  const {use}=controls(ctx);
  // Keep the reduced-motion shore checks above. Enable natural conditions for
  // a separate spring shower in the same disposable household.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(observeShower);
  await page.evaluate(pos=>{
    const w=__bw.A.worlds[0];
    Scene.hop(...pos);
    const local=WorldWeather.site(1,Scene.surfaceEcology?.(),...pos);
    for (let seed=1;seed<500;seed++) {
      const c=WorldCalendar.fresh(seed);
      const shower=WorldWeather.schedule(c,1,2,local).find(e=>e.kind==='rain'&&e.intensity<.45);
      if (!shower) continue;
      c.elapsedMs=shower.atMs+1000;
      if (WorldCalendar.snapshot(c).phase!=='day'||WorldWeather.at(c,1,local).wind>=.65) continue;
      w.calendar=c;
      break;
    }
    if (__bw.HOST.weather(1).kind!=='rain') throw Error('No spring shower');
  },near);
  await page.waitForFunction(()=>window.fieldState?.h.shore && fieldState.weather.kind==='rain');
  await checkpoint(ctx,'spring-shower');
  if (audio==='running') {
    await page.waitForFunction(()=>[...liveLoops].some(n=>Math.abs(n.loopEnd-n.loopStart-FieldClips.field_rain_water)<.001));
    await page.waitForFunction(()=>/^field_(curlew|oystercatcher)_/.test(window.shoreCall));
    log('Recorded coastal bird and rain loop played '+await page.evaluate(()=>window.shoreCall));
  }
  await use('#nav .settings-gear:visible');
  const control='[data-session-field="fx"]:visible';
  await page.locator('a[href="art/field/credits.txt"]:visible').waitFor();
  await checkpoint(ctx,'sound-settings');
  await use(control);
  await page.waitForFunction(()=>!Sound.pref().fx && Sound.status().effects.voices===0);
  await use(control);
  await page.waitForFunction(()=>!!Sound.pref().fx);
}

async function dawnLake(ctx,audio) {
  const {page,log}=ctx,{button,use}=controls(ctx);
  await page.evaluate(()=>{
    // Use the surveyed Four Fords landing, including its paved and dock tiles.
    const m=Scene.debug().world,{x,y,dx,dy}=Geography.lakeLaunch;
    const profile=m.hydrology.profileAt(x+dx,y+dy);
    if (profile?.bodyId!=='central-lake' || !profile.habitat.startsWith('lake-'))
      throw Error('Missing lake beside Four Fords launch');
    Scene.hop(x,y);
    for (let seed=1;seed<500;seed++) {
      const c=WorldCalendar.fresh(seed);
      c.elapsedMs+=60000;
      __bw.A.worlds[0].calendar=c;
      const w=__bw.HOST.weather(4);
      if (w.kind==='clear' && !(w.wind>.4)) break;
    }
    const host=__bw.HOST,sound=host.sound;
    host.sound=(name,detail)=>{
      if (name!=='field' || !detail?.h.lake || detail.phase!=='dawn') return sound(name,detail);
      window.trackLake=[];
      const before=Sound.status().effects.serial;
      const result=sound(name,detail);
      const {serial,lastSample}=Sound.status().effects;
      if (serial>before && /^field_loon_/.test(lastSample) &&
          trackLake.some(d=>Math.abs(d-FieldClips[lastSample])<.12)) window.lakeCall=lastSample;
      window.trackLake=null;
      return result;
    };
  });
  await use(button('Close'));
  await page.waitForFunction(()=>window.fieldState?.h.lake && fieldState.phase==='dawn' && Scene.debug().viewSettled);
  await checkpoint(ctx,'central-lake-dawn');
  if (audio==='running') {
    await page.waitForFunction(()=>window.lakeCall);
    log('Central Lake dawn one-shot '+await page.evaluate(()=>window.lakeCall));
  }
}

module.exports = {name:'coast-sound',localOnly:true,run,observeShower};
