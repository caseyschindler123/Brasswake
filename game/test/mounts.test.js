const assert = require('node:assert/strict');
const test = require('node:test');
const Mounts = require('../src/mounts');
const MountView = require('../src/mount_view');
const ActorRig = require('../src/actor_rig');

const outside = { outdoors: true };
const walkingHorse = { owned: true, mounted: false };
const mountedHorse = { owned: true, mounted: true };

test('every reviewed breed can be purchased and retains its coat across riding and saves',()=>{
  assert.equal(Object.keys(Mounts.breeds).length,10);
  for(const breed of Object.keys(Mounts.breeds)) {
    const purchase=Mounts.buy(undefined,800,breed);
    assert.equal(purchase.gold,150);
    assert.deepEqual(purchase.state,{owned:true,mounted:false,breed});
    const riding=Mounts.toggle(purchase.state,outside).state;
    assert.deepEqual(Mounts.normalize(JSON.parse(JSON.stringify(riding))),{owned:true,mounted:true,breed});
    assert.deepEqual(Mounts.enforceContext(riding,{outdoors:false}),purchase.state);
  }
  assert.equal(Mounts.buy(undefined,800,'__proto__').reason,'breed');
  assert.deepEqual(Mounts.normalize({owned:true,mounted:true,breed:'retired'}),mountedHorse);
  for(let region=1;region<=8;region++)assert.ok(Object.hasOwn(Mounts.breeds,Mounts.regionalBreed(region)));
});

test('three visible horse coats keep the same loading images across draw calls',t=>{
  const previous=globalThis.Image;
  globalThis.Image=class {};
  t.after(()=>{if(previous)globalThis.Image=previous;else delete globalThis.Image;});
  const coats=['cinder-draft','tideglass-grey','highwatch-black'];
  const sheets=coats.map(coat=>MountView.preload(false,coat));
  for(const [i,coat] of coats.entries())assert.equal(MountView.preload(false,coat),sheets[i]);
});

test('browser horse checks await the exact cold sheet, reuse it warm and fail on a broken coat',async()=>{
  const vm=require('node:vm'), fs=require('node:fs');
  const {waitForMountSheet}=require('./browser/mount-readiness');
  const requests=[];
  class Image {
    constructor(){
      requests.push(this);
      this.task=new Promise((resolve,reject)=>{this.finish=resolve;this.fail=reject;});
    }
    decode(){return this.task;}
  }
  const context=vm.createContext({Image,MountArt:require('../src/artmount'),HorseCatalog:Mounts.breeds});
  for (const source of ['character_data','character_bank','mount_view'])
    vm.runInContext(fs.readFileSync(require.resolve('../src/'+source),'utf8'),context);
  const page={evaluate(fn,breed){return vm.runInContext('('+fn.toString()+')',context)(breed);}};
  for (const breed of [undefined,'cinder-draft','tideglass-grey']){
    const count=requests.length;
    const cold=waitForMountSheet(page,breed);
    assert.equal(requests.length,count+1);
    const image=requests[count];
    assert.ok(image.src.endsWith('/stride-'+(breed||'highwatch-black')+'.webp'));
    assert.equal(vm.runInContext('CharacterBank.status().pending',context),1);
    Object.assign(image,{width:168,height:152,naturalWidth:168,naturalHeight:152});
    image.finish();
    await cold;
    await waitForMountSheet(page,breed);
    assert.equal(requests.length,count+1);
  }
  const broken=waitForMountSheet(page,'northpass-fjord');
  requests.at(-1).fail(Error('unreadable sheet'));
  await assert.rejects(broken,/Mount sheet unavailable: horses\/stride-northpass-fjord/);
});

test('horse ownership survives serialization and rejects a mounted-only state', () => {
  assert.deepEqual(Mounts.normalize(undefined), { owned: false, mounted: false });
  assert.deepEqual(Mounts.normalize({ mounted: true }), { owned: false, mounted: false });
  assert.deepEqual(Mounts.normalize({ owned: 'yes', mounted: 1 }), { owned: false, mounted: false });
  assert.deepEqual(Mounts.normalize(JSON.parse(JSON.stringify(mountedHorse))), mountedHorse);
  assert.notEqual(Mounts.normalize(mountedHorse), mountedHorse);
  assert.equal(Mounts.toggle(undefined, outside).reason, 'horse');
});

test('a stable purchase charges 650 once and keeps horse ownership on the buying character', () => {
  const buyer = Mounts.normalize(undefined), otherCharacter = Mounts.normalize(undefined);
  const tooPoor = Mounts.buy(buyer, 649);
  assert.equal(tooPoor.reason, 'gold');
  assert.equal(tooPoor.gold, 649);
  assert.equal(Mounts.buy(buyer, Infinity).ok, false);
  const sale = Mounts.buy(buyer, 650);
  assert.deepEqual(sale, { ok: true, state: walkingHorse, gold: 0 });
  const duplicate = Mounts.buy(sale.state, 900);
  assert.equal(duplicate.reason, 'owned');
  assert.equal(duplicate.gold, 900);
  assert.deepEqual(buyer, otherCharacter);
  assert.deepEqual(otherCharacter, { owned: false, mounted: false });
});

test('indoor, dungeon, ship, and combat transitions dismount while preserving ownership', () => {
  assert.deepEqual(Mounts.toggle(walkingHorse, outside), { ok: true, state: mountedHorse });
  assert.deepEqual(Mounts.toggle(mountedHorse, outside), { ok: true, state: walkingHorse });
  for (const context of [{}, { outdoors: false }, ...['indoors', 'dungeon', 'ship', 'combat']
    .map(place => ({ outdoors: true, [place]: true }))]) {
    const transition = Mounts.enforceContext(mountedHorse, context);
    assert.deepEqual(transition, walkingHorse);
    assert.deepEqual(Mounts.enforceContext(transition, outside), walkingHorse);
    assert.deepEqual(Mounts.toggle(transition, context), { ok: false, reason: 'place', state: walkingHorse });
  }
  assert.deepEqual(Mounts.enforceContext(mountedHorse, outside), mountedHorse);
});

test('mounted full pace is exactly 1.7 times the current human run speed', () => {
  const walk = ActorRig.speed(false), run = ActorRig.speed(true);
  assert.equal(Mounts.speed(mountedHorse, run, run, 1, outside), run * 1.7);
  assert.equal(Mounts.speed(mountedHorse, walk, run, 0, outside), run);
  assert.equal(Mounts.speed(mountedHorse, walk, run, .5, outside), (run + run * 1.7) / 2);
  assert.equal(Mounts.speed(walkingHorse, run, run, 1, outside), run);
  assert.equal(Mounts.speed(mountedHorse, walk, run, 1, { ...outside, dungeon: true }), walk);
});

test('horse pose follows actual distance and covers all eight headings', () => {
  const poses = Array.from({ length: 8 }, (_, direction) => MountView.pose({ direction }));
  assert.deepEqual(poses.map(pose => pose.row), [0, 1, 2, 3, 4, 3, 2, 1]);
  assert.deepEqual(poses.filter(pose => pose.flip).map(pose => pose.facing), [1, 2, 3]);
  assert.ok(poses.every(pose => pose.column === 0));
  const art = require('../src/artmount');
  for (const running of [false,true]) {
    const stride = running ? art.stride.gallop : art.stride.walk;
    const first = running ? 9 : 1;
    for (let i=0;i<=8;i++) {
      const p = MountView.pose({direction:6,moving:true,running,distance:stride*(i+.05)/8});
      assert.equal(p.column,first+i%8);
      assert.equal(art.registration[p.row][p.column].length,4);
    }
  }
});

test('horse ground samples and four hoof strikes follow travelled distance through pace changes', () => {
  const art = require('../src/artmount');
  for (const running of [false, true]) {
    const stride = running ? art.stride.gallop : art.stride.walk;
    const speed = Mounts.speed(mountedHorse, 0, ActorRig.speed(true), Number(running), outside);
    const cadence = 60 * speed / stride;
    assert.ok(running ? cadence > 100 && cadence < 106 : cadence > 53 && cadence < 59);
    const marks = [];
    const actor = { mountCycle: 1 / 512 };
    for (let tick = 1; tick <= 64; tick++) {
      if (MountView.advance(actor, stride / 64, running)) marks.push(tick);
      for (let direction = 0; direction < 8; direction++) {
        const frame = MountView.pose({ direction, cycle: actor.mountCycle, moving: true, running });
        const index = frame.band - (frame.row * 2 + Number(running)) * 32;
        assert.equal(index, Math.floor(tick / 2) % 32);
      }
    }
    assert.deepEqual(marks, running ? [24, 32, 48, 64] : [16, 32, 48, 64]);
    const before = actor.mountCycle;
    assert.equal(MountView.advance(actor, 0, !running), 0);
    assert.equal(actor.mountCycle, before);
    MountView.advance(actor, (running ? art.stride.walk : art.stride.gallop) / 16, !running);
    assert.ok(Math.abs(actor.mountCycle - before - 1 / 16) < 1e-9);
  }
});
