const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Dungeons = require('../src/dungeons');
const InteractionRules = require('../src/interaction_rules');
const Movement = require('../src/movement');

const actor = (fx, fy, props = {}) => ({ x: Math.round(fx), y: Math.round(fy), fx, fy, ...props });
function grid(w = 12, h = 12) {
  return { w, h, solid: new Uint8Array(w * h), t: new Uint8Array(w * h), occ: new Map() };
}
const inReach = (p, e, map) => Number.isFinite(InteractionRules.distance(p, e, map));

test('contact follows the visible feet on both sides of a tile boundary', () => {
  const map = grid(), rival = actor(3.15, 2, { x: 4, solid: 1 });
  map.occ.set(2 * map.w + 4, rival);
  const hero = actor(1.9, 2);
  assert.ok(inReach(hero, rival, map));
  rival.fx = 3.3;
  assert.equal(inReach(hero, rival, map), false);
  assert.ok(inReach(actor(2.45, 2), rival, map));
  map.occ.set(2 * map.w + 3, actor(3, 2));
  assert.equal(inReach(hero, rival, map), false);
  assert.equal(inReach(actor(2 - InteractionRules.reach - .001, 4), actor(2, 4), map), false);
});

test('an open fractional diagonal works and either blocked side prevents corner interaction', () => {
  const map = grid(), hero = actor(3.3, 3.3), npc = actor(4, 4);
  assert.ok(inReach(hero, npc, map));
  map.solid[3 * map.w + 4] = 1;
  assert.equal(inReach(hero, npc, map), false);
  map.solid[3 * map.w + 4] = 0;
  map.solid[4 * map.w + 3] = 1;
  assert.equal(inReach(hero, npc, map), false);
  assert.ok(inReach(actor(4, 3), npc, map));
});

test('a guide shares the endpoint with a resident while walls and other targets still block', () => {
  const map = grid(), hero = actor(4, 5), guide = actor(5, 5, { kind:'guide' });
  const tile = 5 * map.w + 5;
  map.occ.set(tile, actor(5, 5, { kind:'folk', npcLook:{} }));
  assert.ok(inReach(hero, guide, map));
  for(const target of [{kind:'reidtamsin',lessonRole:'tamsin'},{kind:'corpse'}])
    assert.ok(inReach(hero,{...guide,...target},map));
  assert.equal(inReach(hero, {...guide,kind:'npc'}, map), false);
  map.solid[tile] = 1;
  assert.equal(inReach(hero, guide, map), false);
});

test('ferry and cartography prompts honor their direct approach guards with continuous reach', () => {
  const map = grid();
  for (const kind of ['ferry', 'cartographer']) {
    const service = actor(4, 4, { kind });
    assert.equal(inReach(actor(3.3, 3.3), service, map), false, kind);
    assert.equal(inReach(actor(2.55, 4), service, map), false, kind);
    assert.ok(inReach(actor(2.7, 4), service, map), kind);
    assert.ok(inReach(actor(4, 5.2), service, map), kind);
  }
});

test('water can be a fishing endpoint but cannot act as a shortcut to another target', () => {
  const map = grid(), hero = actor(1.45, 2), fish = actor(2, 2, { kind: 'fish' });
  map.solid[2 * map.w + 2] = 1;
  assert.equal(inReach(hero, fish, map), false);
  map.t[2 * map.w + 2] = 4;
  assert.ok(inReach(hero, fish, map));
  assert.equal(inReach(hero, actor(2, 2), map), false);
  assert.equal(inReach(hero, actor(2.55, 2), map), false);
});

test('a gate can be inspected from its end while secret controls use their own anchor', () => {
  const map = grid(), cells = [[3, 4], [4, 4], [5, 4]];
  for (const [x, y] of cells) map.solid[y * map.w + x] = 1;
  const gate = actor(4, 4, { kind: 'dgate', cells }), secret = actor(3, 3, { kind: 'dsecret', cells });
  assert.ok(inReach(actor(5, 5), gate, map));
  assert.ok(inReach(actor(5, 3), gate, map));
  assert.equal(inReach(actor(5, 5), secret, map), false);
  assert.ok(inReach(actor(2, 3), secret, map));
  map.occ.set(4 * map.w + 5, actor(5, 4));
  assert.equal(inReach(actor(5, 5), gate, map), false);
});

// Current diagonal stairs are movement-triggered and covered by dungeons.test.js.
// The old three-face interaction still describes the preceding layout fixtures.
test('legacy dungeon portals are reachable from all three landing cells', () => {
  for (let region = 1; region <= 8; region++) {
    for (let floor = 0; Dungeons.floor(region, floor); floor++) {
      const layout = Dungeons.previousBuild(region, floor), map = grid(layout.w, layout.h);
      map.solid = layout.tiles.map(tile => tile === Dungeons.WALL || tile === Dungeons.WATER || tile === Dungeons.HAZARD);
      const portals=layout.entities.filter(e=>e.kind==='dtravel'&&(e.support||e.portal));
      const builtPortalCount=floor===3||(region===1&&floor<2)?1:2;
      assert.equal(portals.length,builtPortalCount,`${region}/${floor}`);
      for(const portal of portals){
        const fixture=actor(portal.x,portal.y,portal);
        map.occ.set(portal.y*map.w+portal.x,fixture);
        const faces=InteractionRules.faces(fixture);
        assert.equal(faces.length,3,portal.id);
        for(const [x,y] of faces){
          assert.equal(map.solid[(y+1)*map.w+x],0,portal.id+' has a dry shoulder');
          assert.ok(inReach(actor(x,y+1),fixture,map),`${portal.id} at ${x},${y+1}`);
          assert.equal(inReach(actor(x,y+2),fixture,map),false,portal.id);
        }
      }
    }
  }
});

function keyboardFixture() {
  const window = new EventTarget(), document = new EventTarget();
  const element = () => Object.assign(new EventTarget(), {
    style: { setProperty() {} }, dataset: {}, append() {}, setAttribute() {}
  });
  document.createElement = element;
  document.activeElement = element();
  const p = { ...actor(5, 5), path: [] };
  const host = { inputBlocked: () => fixture.modal };
  const source = fs.readFileSync(path.join(__dirname, '../src/scene_controls.js'), 'utf8');
  let cancellations=0;
  const view = fs.readFileSync(path.join(__dirname, '../src/scene_tallyport_view.js'), 'utf8');
  const direction = new Function('window', 'document', 'Movement', 'host', 'P', 'el', 'stopCombatApproach', 'TallyportPlan',
    `let running = true, map = {}, locked = false, near = null;
      const playerBlocked = () => false;
      const T = 16;
      ${view}
      ${source}
      initSceneControls(el);
      return {direction:manualMovement,sync:syncSceneControls};`)(window, document, Movement, host, p, element(),()=>cancellations++,require('../src/tallyport_plan'));
  const fixture = {
    direction: direction.direction, sync: direction.sync, document, window, p, modal: false,
    cancellations:()=>cancellations,
    key(type, key, props = {}) {
      const event = Object.assign(new Event(type, { cancelable: true }), { key, ...props });
      window.dispatchEvent(event);
      return event;
    }
  };
  return fixture;
}

test('paused scene frames retire held movement without advancing or restarting it', () => {
  const f = keyboardFixture();
  f.key('keydown', 'd');
  assert.deepEqual(f.direction(), [1, 0]);
  assert.equal(f.cancellations(),1);
  const position = [f.p.x, f.p.y];
  assert.equal(f.sync(false), false);
  assert.equal(f.p.manual, false);
  assert.deepEqual(f.p.path, []);
  assert.deepEqual([f.p.x, f.p.y], position);
  f.key('keydown', 'd', { repeat: true });
  assert.equal(f.direction(), null);
});

test('held WASD/arrow movement stops on keyup, blur and modal entry without restarting on repeats', () => {
  const f = keyboardFixture();
  for (const [arrow, letter, direction] of [['ArrowUp', 'W', [0, -1]], ['ArrowDown', 's', [0, 1]],
    ['ArrowLeft', 'a', [-1, 0]], ['ArrowRight', 'd', [1, 0]]]) {
    for (const key of [arrow, letter]) {
      assert.equal(f.key('keydown', key).defaultPrevented, true);
      assert.deepEqual(f.direction(), direction);
      f.key('keyup', key.toLowerCase() === 'w' ? 'w' : key);
      assert.equal(f.p.manual, false);
      assert.equal(f.direction(), null);
    }
  }
  f.key('keydown', 'd');
  assert.deepEqual(f.direction(), [1, 0]);
  f.window.dispatchEvent(new Event('blur'));
  f.key('keydown', 'd', { repeat: true });
  assert.equal(f.direction(), null);
  f.key('keyup', 'd');
  f.key('keydown', 'ArrowLeft');
  assert.deepEqual(f.direction(), [-1, 0]);
  f.modal = true;
  assert.equal(f.direction(), undefined);
  f.modal = false;
  assert.equal(f.direction(), null);
});

test('editing controls and contenteditable descendants retain keyboard events', () => {
  const f = keyboardFixture();
  for (const editTarget of [
    ...['input', 'textarea', 'select'].map(tag => ({ closest: selector => selector.includes(tag) ? {} : null })),
    { isContentEditable: true }
  ]) {
    f.document.activeElement = editTarget;
    assert.equal(f.key('keydown', 'w').defaultPrevented, false);
    assert.equal(f.key('keydown', 'ArrowLeft').defaultPrevented, false);
    assert.equal(f.direction(), null);
  }
});

test('conversation reach includes a free diagonal without extending fixture or combat reach',()=>{
  const w=9, map={w,h:w,t:new Uint8Array(w*w),solid:new Uint8Array(w*w),occ:new Map()};
  const player={fx:3,fy:3}, person={kind:'folk',fx:4,fy:4};
  const talk=InteractionRules.reachFor(person,true);
  assert.equal(talk,1.75);
  assert.equal(InteractionRules.distance(player,person,map),Infinity);
  assert.equal(InteractionRules.distance(player,person,map,null,talk),Math.SQRT2);
  assert.equal(InteractionRules.reachFor({kind:'cartographer'},true),1.35);
  map.solid[3*w+4]=1;
  assert.equal(InteractionRules.distance(player,person,map,null,talk),Infinity);
});

test('a canvas touch beside a name stays in the world even if the browser shifts the click onto the label',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_controls.js'),'utf8');
  for(const selector of ['.npc-nameplate','.creature-plate']){
    const listeners=new Map(),taps=[];
    const canvas={closest:()=>null},name={closest:s=>s.split(',').includes(selector)?name:null};
    let hit=canvas;
    const stage={ownerDocument:{elementFromPoint:()=>hit},addEventListener(type,fn){
      if(!listeners.has(type))listeners.set(type,[]);
      listeners.get(type).push(fn);
    }};
    const init=require('node:vm').runInNewContext(source+'\ninitWorldPinch;',{
      GHOST:null,pinch:null,running:true,map:{},P:{},locked:false,host:{},performance:{now:()=>100},
      window:{addEventListener(){}},document:{addEventListener(){}}
    });
    init(stage,canvas,{},e=>taps.push([e.clientX,e.clientY]),()=>null,()=>{});
    function send(type,x=387,y=217){
      const event={type,target:name,button:0,pointerId:1,pointerType:'touch',clientX:x,clientY:y,detail:1,
        cancelable:true,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};
      for(const fn of listeners.get(type))fn(event);
      return event;
    }
    send('pointerdown');send('pointerup');
    assert.deepEqual(taps,[[387,217]]);
    hit=name;
    assert.equal(send('click',384,224).stopped,true);
    send('pointerdown',384,224);send('pointerup',384,224);
    assert.equal(send('click',384,224).stopped,undefined);
    assert.equal(taps.length,1);
    hit=canvas;
    send('pointerdown');send('pointermove',410,222);send('pointerup',410,222);
    assert.equal(taps.length,1);
    assert.equal(send('click',384,224).stopped,true);
  }
});
