const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/scene_b.js'), 'utf8');
const Dungeons = require('../src/dungeons');
const NpcAppearance = require('../src/npc_appearance');
const Geography = require('../src/geography');

function functionText(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0);
  let at = source.indexOf('{', start), depth = 1;
  for (at++; depth && at < source.length; at++) {
    if (source[at] === '{') depth++;
    if (source[at] === '}') depth--;
  }
  return source.slice(start, at);
}

function fixture(node = false) {
  const terr = { x: 10, y: 10, r: 1, rad: 7, tpl: 'b101' };
  const map = { w: 24, h: 24, seen: new Uint8Array(576).fill(1), solid: new Uint8Array(576).fill(1),
    keep: new Uint8Array(576), t: new Uint8Array(576), occ: new Map(), ents: [], respawn: [{ t: 0, node, terr }] };
  const host = { spawn: tpl => ({ tpl }), monName: () => 'Rat', matName: () => 'Ore' };
  let samples = 0;
  const math = Object.create(Math); math.random = () => { samples++; return .5; };
  const addEnt = (m, e) => { m.ents.push(e); m.occ.set(e.y * m.w + e.x, e); return e; };
  const advance = new Function('map', 'P', 'host', 'Math', 'addEnt', 'monSprite', 'Dungeons', 'NpcAppearance', 'reidOatVerge',
    ['freeNear', 'wildLife', 'spawnMon', 'spawnNode', 'advanceRespawns'].map(functionText).join('\n') + '\nreturn advanceRespawns;')(
      map, { x: 1, y: 1 }, host, math, addEnt, () => null, Dungeons, NpcAppearance, Geography.fromTownSurvey(1,351,902));
  return { map, terr, advance, samples: () => samples };
}

for (const node of [false, true]) test((node ? 'resource' : 'creature') + ' respawn retries unavailable placement without dropping or duplicating its slot', () => {
  const f = fixture(node), request = f.map.respawn[0];
  f.advance(.05);
  assert.equal(f.map.ents.length, 0);
  assert.equal(f.map.respawn[0], request);
  assert.equal(request.t, 1);
  const samples = f.samples(); assert.ok(samples > 0 && samples <= 200, 'bounded placement work');
  f.map.solid[10 * f.map.w + 10] = 0;
  f.advance(.5); assert.equal(f.map.ents.length, 0); assert.equal(f.samples(), samples);
  f.advance(.5);
  assert.equal(f.map.ents.length, 1); assert.equal(f.map.ents[0].terr, f.terr);
  assert.equal(f.map.ents[0].kind, node ? 'node' : 'mon');
  assert.equal(f.map.respawn.length, 0);
  f.advance(2); assert.equal(f.map.ents.length, 1);
});

test('initial gathering and respawn leave the surveyed f8-5 approach clear',()=>{
  const WorldAtlas=require('../src/world_atlas');
  const BoatRoutes=require('../src/boat_routes');
  const {approach:[x,y],water:[wx,wy]}=WorldAtlas.fishingDestinations.get('f8-5');
  assert.deepEqual([x,y],[863,843]);
  const w=900,h=890,at=y*w+x,terr={x,y,r:8,rad:7};
  const fish={kind:'fish',fid:'f8-5',x:wx,y:wy,r:8};
  const m={w,h,terr:[terr],ents:[fish],sites:[{id:fish.fid}],props:[],pal:[{}],roadScratch:{},occ:new Map(),
    reg:new Uint8Array(w*h).fill(8),seen:new Uint8Array(w*h).fill(1),keep:new Uint8Array(w*h),
    solid:new Uint8Array(w*h),t:new Uint8Array(w*h).fill(4),b:new Uint8Array(w*h)};
  m.t[at]=m.t[at+1]=0;
  // Offer the actual landing first, then the adjacent free cell. Use the real
  // generation order and fitting logic, isolating unrelated terrain preparation.
  const math=Object.create(Math);
  let draws=0;
  math.random=()=>[.5,.5,.55,.5][draws++%4];
  const start=source.indexOf('    for (const [bodyKey,body] of host.wildBodies');
  const end=source.indexOf('    fitWorldRouteLedger(m);',start);
  assert.ok(start>=0 && end>start);
  const runtime=require('node:vm').createContext({
    m,map:m,P:null,Math:math,WorldAtlas,host:{matName:()=> 'Ore'},reidOatVerge:[0,0],
    addEnt(map,e){map.ents.push(e);map.occ.set(e.y*w+e.x,e);},
    shorelineRing(map,seed,valid){return valid(...seed)?seed:null;},
    Hydrology:{prepare(){}},BoatRoutes:{...BoatRoutes,prepare(){}},registerCampLandings(){},fittedReachable:m.seen
  });
  const advance=require('node:vm').runInContext([
    fs.readFileSync(path.join(__dirname,'../src/scene_cartography.js'),'utf8'),
    ...['freeNear','spawnNode','advanceRespawns'].map(functionText),
    'Array.from((function*(){',source.slice(start,end),'})()); advanceRespawns'
  ].join('\n'),runtime);
  assert.deepEqual(Array.from(fish.castAt),[x,y]);
  assert.equal(m.keep[at],1);
  assert.equal(m.occ.has(at),false,'a resource cannot occupy the f8-5 casting step');
  assert.equal(m.occ.get(at+1)?.terr,terr,'the same resource remains available');
  m.occ.delete(at+1);m.ents.pop();m.respawn=[{t:0,node:true,terr}];
  draws=0;advance(.1);
  assert.equal(m.occ.has(at),false);
  assert.equal(m.occ.get(at+1)?.terr,terr);
  assert.equal(m.respawn.length,0);
});

test('a respawn keeps its normal delay and cannot occupy a protected tile', () => {
  const f = fixture(); f.map.respawn[0].t = 5;
  f.map.solid[10 * f.map.w + 10] = 0; f.map.keep[10 * f.map.w + 10] = 1;
  f.advance(4); assert.equal(f.samples(), 0); assert.equal(f.map.respawn[0].t, 1);
  f.advance(1); assert.equal(f.map.ents.length, 0); assert.equal(f.map.respawn.length, 1);
  f.map.keep[10 * f.map.w + 10] = 0;
  f.advance(1); assert.equal(f.map.ents.length, 1);
});

for (const node of [false, true]) test((node ? 'resource' : 'creature') + ' respawn keeps an otherwise open building doorstep clear', () => {
  const f = fixture(node), doorstep = f.terr.y * f.map.w + f.terr.x;
  f.map.solid[doorstep] = 0;
  f.map.doorApproaches = new Set([doorstep]);
  f.advance(.05);
  assert.equal(f.map.occ.has(doorstep), false);
  assert.equal(f.map.respawn.length, 1);

  // The same request can retry on open grass while the entrance remains reserved.
  f.terr.x++;
  f.map.solid[doorstep + 1] = 0;
  f.advance(1);
  assert.equal(f.map.occ.get(doorstep + 1)?.kind, node ? 'node' : 'mon');
  assert.equal(f.map.occ.has(doorstep), false);
  assert.equal(f.map.respawn.length, 0);
});
