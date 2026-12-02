const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Dungeons = require('../src/dungeons.js');

const scene = fs.readFileSync(path.join(__dirname, '../src/scene_dungeon.js'), 'utf8');

function harness() {
  const art = new Map(), images = new Map();
  function canvas(width, height) {
    const draws = [], gradients = [], stack = [];
    let clip, rect, rotation = 0;
    const g = {
      save() { stack.push({clip, rotation}); },
      restore() { ({clip, rotation} = stack.pop()); },
      beginPath() { rect = null; },
      rect(...bounds) { rect = bounds; },
      clip() { clip = rect; },
      rotate(angle) { rotation += angle; },
      translate() {},
      scale() {},
      createRadialGradient() { return {addColorStop() {}}; },
      createLinearGradient() {
        const colors = [];
        gradients.push(colors);
        return {addColorStop(index, color) { colors.push([index, color]); }};
      },
      fillRect() {},
      moveTo() {},
      lineTo() {},
      arc() {},
      ellipse() {},
      fill() {},
      strokeRect() {},
      stroke() {},
      drawImage(source, ...args) { draws.push({source, args, clip, rotation}); }
    };
    return {width, height, draws, gradients, getContext: () => g};
  }
  const context = vm.createContext({
    CS: 16, T: 16, K: 3, TS: 48, mk: canvas,
    lw: c => c.width / 3, lh: c => c.height / 3,
    architecturePiece: (r, name) => art.get(r + ':' + name),
    img: name => images.has(name) ? {ok: true, im: images.get(name)} : {ok: false},
    host: {}, Dungeons
  });
  const api = vm.runInContext(scene + '\n({dungeonPaint,dungeonDress,dungeonTravelArt,dungeonRespawn,dungeonTorchSites,expeditionEntrance})', context);
  return {art, images, canvas, ...api};
}

test('only crossing the aperture triggers travel, including the edge of a diagonal step',()=>{
  const door={kind:'stairs',x:10,y:8},P={},arrivals=[];
  const scope=vm.createContext({P,map:{w:32,occ:new Map([[8*32+10,door]])},host:{crossDungeonDoor:e=>arrivals.push(e)}});
  const cross=vm.runInContext(scene+'\ncrossDungeonDoor',scope);
  const move=(x,y,nx,ny)=>{P.fx=nx;P.fy=ny;return cross(x,y);};
  assert.equal(move(10,8.12,10,8.12),false,'a stationary spawn');
  assert.equal(move(10,8.09,10,8.22),false,'walking away');
  assert.equal(move(9.1,8.3,9.1,8.08),false,'beside the facade');
  assert.equal(move(10.35,8.19,10.55,8.07),true,'feet cross the sill before the next rounded cell');
  door.kind='dtravel';door.support={};
  assert.equal(move(10,8.9,10,8.68),true,'the accessible lip of a supported ascent');
  assert.deepEqual(arrivals,[door,door]);
});

test('painted stairs select an adult-scale ascent or descent in Bilge and legacy layouts', () => {
  const h = harness();
  assert.equal(h.dungeonTravelArt({kind: 'dtravel', r: 1, floor: 0, to: -1}), null);
  let checked = 0;
  for (let r = 1; r <= 8; r++) {
    const up = h.canvas(180, 192), down = h.canvas(200, 98);
    h.art.set(r + ':stairs_up', up);
    h.art.set(r + ':stairs_down', down);
    const face=h.canvas(192,96),coping=h.canvas(192,24);
    h.art.set(r+':dungeon_face',face);h.art.set(r+':dungeon_coping',coping);
    const surface = h.dungeonTravelArt({kind: 'stairs', r});
    assert.equal(surface.source, down);
    const formerDepth=r<=4?3:4;
    for (const {f} of Dungeons.get(r).floors.slice(0,formerDepth)) {
      const {tiles, w, entities} = Dungeons.legacyBuild(r, f);
      for (const anchor of entities.filter(e => e.kind === 'dtravel'&&e.to<formerDepth)) {
        const ascending = anchor.to < f;
        const sprite = h.dungeonTravelArt({...anchor, floor: f});
        assert.equal(sprite.source, ascending ? up : down);
        assert.equal(sprite.c.hr, 1);
        assert.equal(sprite.ax, sprite.c.width / 6);
        assert.equal(sprite.ay, sprite.c.height / 3);
        assert.equal(sprite.c.height, ascending ? 144 : 74);
        assert.equal(sprite.c.width, ascending ? 144 : 150);
        const stairDraw=sprite.c.draws.find(d=>d.source===sprite.source);
        assert.ok(stairDraw);
        if(ascending){
          assert.equal(sprite.supported,true);assert.equal(sprite.faceSource,face);assert.equal(sprite.copingSource,coping);
          assert.ok(sprite.c.draws.some(d=>d.source===face));assert.ok(sprite.c.draws.some(d=>d.source===coping));
          assert.deepEqual(stairDraw.args,[10,12,124,132]);
        }
        assert.equal(h.dungeonTravelArt({...anchor, floor: f}), sprite);
        if (!ascending) assert.equal(sprite, surface);
        for (let dy = -2; dy <= 0; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            assert.equal(tiles[(anchor.y + dy) * w + anchor.x + dx], ascending?Dungeons.WALL:Dungeons.FLOOR);
          }
        }
        checked++;
      }
    }
  }
  assert.equal(checked, 48);
});

test('paired dungeon entrances choose the correct front and interior artwork as each loads', () => {
  const h = harness(), loaded = new Set();
  for (let r = 2; r <= 8; r++) {
    h.art.set(r+':stairs_down',h.canvas(160,90));
    const entry = Dungeons.build(r, 0).entities.find(e => e.kind === 'dtravel' && e.to === -1);
    const front = {kind: 'stairs', r, portal: Dungeons.surface(r)};
    assert.equal(front.portal.pair, entry.portal.pair);
    for (const e of r===3?[entry,front]:[front,entry]) {
      assert.equal(h.dungeonTravelArt(e), null, 'wait for the requested side of the painted opening');
      const bitmap = h.canvas(360, 240);
      h.images.set('dun/expeditions/' + r + '-' + e.portal.face + '.webp', bitmap);
      const sprite = h.dungeonTravelArt(e);
      if(r===3 && e===front){
        assert.equal(sprite.source,bitmap);
        assert.deepEqual(sprite.c.draws.map(d=>d.source),[h.images.get('dun/expeditions/3-back.webp'),bitmap]);
      }else if(e===front&&r!==5){
        assert.equal(sprite.source,bitmap);
        assert.deepEqual(sprite.c.draws.map(d=>d.source),[h.art.get(r+':stairs_down'),bitmap]);
      }else assert.equal(sprite.c,bitmap,'draw the packed painting directly');
      assert.equal(sprite.c.hr, 1);
      assert.equal(sprite.ax, 60);
      assert.equal(sprite.ay, 79);
      loaded.add(e.portal.pair + '/' + e.portal.face);
    }
  }
  assert.equal(loaded.size, 14);
});

test('a solid regional structure backs each portal while its doorway, water and occupied features stay clear',()=>{
  const h=harness();
  for(let r=2;r<=8;r++){
    const w=19,x=9,y=9,at=(dx,dy)=>(y+dy)*w+x+dx;
    const m={w,h:w,t:new Uint8Array(w*w),solid:new Uint8Array(w*w),keep:new Uint8Array(w*w),
      o:new Uint8Array(w*w).fill(9),props:[],lights:[],occ:new Map(),landmarkCells:new Set()};
    const water=at(-1,-3),occupied=at(-1,-2),landmark=at(1,-3);
    m.t[water]=4;m.solid[water]=1;
    m.occ.set(occupied,{kind:'folk'});m.t[occupied]=2;m.o[occupied]=6;m.keep[occupied]=1;
    m.landmarkCells.add(landmark);m.t[landmark]=3;m.solid[landmark]=1;m.o[landmark]=2;
    const cell=i=>[m.t[i],m.o[i],m.solid[i],m.keep[i]];
    const protectedCells=[water,occupied,landmark],before=protectedCells.map(cell);
    h.expeditionEntrance(m,{x,y,r});
    assert.ok(m.solid.filter(Boolean).length>3);
    for(let dy=-3;dy<=-1;dy++)assert.equal(m.solid[at(0,dy)],1);
    assert.deepEqual(protectedCells.map(cell),before,'protected tiles retain terrain, scenery, collision and reservation');
    for(let dy=0;dy<=2;dy++)for(let dx=-1;dx<=1;dx++)assert.equal(m.solid[at(dx,dy)],0);
    assert.equal(m.props.length,0,'the entrance is drawn as a single entity');
    assert.equal(m.lights.length,1);
  }
});

test('reciprocal interior portals use matching construction and distinct approach treatments', () => {
  const h = harness(), styles = new Set();
  for (let r = 2; r <= 8; r++) {
    const face = h.canvas(192, 96), coping = h.canvas(192, 24), post = h.canvas(24, 108);
    h.art.set(r + ':dungeon_face', face);
    h.art.set(r + ':dungeon_coping', coping);
    h.art.set(r + ':post_front', post);
    for (const {f} of Dungeons.get(r).floors.slice(0, -1)) {
      const front = Dungeons.build(r, f).entities.find(e => e.kind === 'dtravel' && e.to === f + 1);
      const back = Dungeons.build(r, f + 1).entities.find(e => e.kind === 'dtravel' && e.to === f);
      assert.equal(front.portal.style, back.portal.style);
      assert.equal(front.portal.pair, back.portal.pair);
      assert.equal(front.portal.face, 'front');
      assert.equal(back.portal.face, 'back');
      styles.add(front.portal.style);
      const sprites = [front, back].map(e => h.dungeonTravelArt(e));
      assert.notEqual(sprites[0].c, sprites[1].c);
      assert.notDeepEqual(sprites[0].c.gradients, sprites[1].c.gradients);
      for (const [i, sprite] of sprites.entries()) {
        assert.equal(sprite.source, face);
        assert.equal(sprite.c.hr, 1);
        assert.equal(sprite.ax, sprite.c.width / 6);
        assert.equal(sprite.ay, sprite.c.height / 3 - 1);
        assert.ok(sprite.c.draws.some(d => d.source === face && d.clip), 'frame uses clipped regional masonry');
        assert.equal(h.dungeonTravelArt([front, back][i]), sprite, 'repeat draws reuse a canvas for this endpoint');
      }
    }
  }
  assert.equal(styles.size, 18);
});

test('legacy dungeon torches follow exposed wall faces around rounded corners and avoid ascent openings',()=>{
  const h=harness();let checked=0;
  for(let r=1;r<=8;r++)for(const {f} of Dungeons.get(r).floors.slice(0,r<=4?3:4)){
    const layout=Dungeons.legacyBuild(r,f);
    for(const room of layout.rooms)for(const {x,y} of h.dungeonTorchSites(layout,room)){
      assert.equal(layout.tiles[y*layout.w+x],Dungeons.WALL);assert.equal(layout.tiles[(y+1)*layout.w+x],Dungeons.FLOOR);
      assert.ok(!layout.entities.some(e=>e.support&&x>=e.support.x&&x<e.support.x+e.support.w&&y>=e.support.y&&y<e.support.y+e.support.h));checked++;
    }
  }
  assert.ok(checked>800);
  const m=Dungeons.legacyBuild(4,0),rounded=m.rooms.find(R=>R.shape==='lobe');
  assert.ok(h.dungeonTorchSites(m,rounded).every(p=>m.tiles[p.y*m.w+p.x]===Dungeons.WALL&&m.tiles[(p.y+1)*m.w+p.x]===Dungeons.FLOOR),'irregular rooms only mount torches on actual exposed walls');
});

test('ascent back walls continue their painted courses and coping across the supported frontage and chunk boundary',()=>{
  const h=harness(),face=h.canvas(192,96),coping=h.canvas(192,24),w=40,dt=new Uint8Array(w*24);
  for(let y=11;y<20;y++)for(let x=8;x<25;x++)dt[y*w+x]=Dungeons.FLOOR;
  h.art.set('1:dungeon_face',face);h.art.set('1:dungeon_coping',coping);
  const map={r:1,f:0,w,h:24,dt,solid:Uint8Array.from(dt,t=>t===0?1:0),props:[],layout:{theme:Dungeons.themes[1],rooms:[{x:8,y:11,w:17,h:9,name:'Dock Stair',cx:16,cy:15}],entities:[{support:{x:15,y:8,w:3,h:3},x:16,y:10}]}};
  const before=dt.slice();
  const draws=[0,16].map(X=>{const c=h.canvas(768,768);h.dungeonPaint(map,c.getContext('2d'),X,0);return c.draws;});
  for(const [index,x]of [[0,15],[1,16]]){
    const row=draws[index].filter(d=>d.source===coping&&d.args.join(',')===[x*48,8*48+4,48,7].join(','));
    assert.ok(row.length,'continuous top coping on both sides of the chunk boundary');
    assert.ok(draws[index].some(d=>d.source===face&&d.args.join(',')===[x*48,8*48+39,48,39].join(',')));
    for(const d of draws[index]){assert.ok(d.clip);const [cx,cy]=d.clip;assert.equal(dt[cy/48*w+cx/48],Dungeons.WALL);}
  }
  assert.deepEqual(dt,before,'raised construction stays inside existing solid mass');
});

test('painted faces, returns and display trim are clipped to authored solid cells across chunk boundaries', () => {
  const h = harness();
  for (let r = 1; r <= 8; r++) {
    const face = h.canvas(192, 96), coping = h.canvas(192, 24);
    h.art.set(r + ':dungeon_face', face);
    h.art.set(r + ':dungeon_coping', coping);
    const w = 32, dt = new Uint8Array(w * w);
    for (let y = 3; y <= 10; y++) dt.fill(Dungeons.FLOOR, y * w + 6, y * w + 25);
    dt[9 * w + 17] = Dungeons.WATER;
    dt[9 * w + 18] = Dungeons.BRIDGE;
    const solid = Uint8Array.from(dt, tile => +(tile === Dungeons.WALL || tile === Dungeons.WATER));
    const props = [{x: 16, y: 12, recess: {x: 16, y: 11, side: 'south'}}, {x: 20, y: 2, wallDisplay: 1}];
    const map = {r, f: 0, w, h: w, dt, solid, props, layout: {theme: Dungeons.themes[r], rooms: []}};
    const before = dt.slice(), beforeSolid = solid.slice();
    const halves = [0, 16].map(offset => {
      const c = h.canvas(768, 768);
      h.dungeonPaint(map, c.getContext('2d'), offset, 0);
      for (const draw of c.draws) {
        assert.ok(draw.clip, 'each painted piece is clipped before projection');
        const [x, y, width, height] = draw.clip;
        assert.equal(width, 48);
        assert.equal(height, 48);
        assert.ok(x / 48 >= offset && x / 48 < offset + 16);
        assert.equal(dt[y / 48 * w + x / 48], Dungeons.WALL);
        assert.ok(draw.source === face || draw.source === coping);
      }
      assert.ok(c.draws.some(d => d.source === face && d.args.at(-1) === 39));
      assert.ok(c.draws.some(d => d.source === face && d.args.at(-1) === 27));
      assert.ok(c.draws.some(d => d.source === face && d.args.at(-1) === 87));
      return c.draws;
    });
    assert.ok(halves[0].some(d => d.source === coping && d.rotation > 0));
    assert.ok(halves[1].some(d => d.source === coping && d.rotation < 0));
    const roof = d => d.source === coping && d.args.at(-2) === 118 && d.args.at(-1) === 7;
    assert.deepEqual(halves[0].find(roof).args, halves[1].find(roof).args);
    const shoulder = (draw, x) => draw.source === face && draw.args.slice(4).join(',') === [x, 11 * 48 + 3, 15, 87].join(',');
    assert.ok(halves[0].some(d => shoulder(d, 15 * 48)), 'left shoulder reaches the solid-cell edge');
    assert.ok(halves[1].some(d => shoulder(d, 18 * 48 - 15)), 'right shoulder reaches the solid-cell edge');
    assert.ok(halves[1].some(d => d.source === coping && d.args.slice(4).join(',') === [20 * 48 + 1, 2 * 48 + 4, 46, 6].join(',')),
      'the narrow north display is supported by the surrounding coping');
    assert.deepEqual(dt, before);
    assert.deepEqual(solid, beforeSolid);
  }
});

test('legacy far-wall purpose props stay in their supporting masonry across retired layouts', () => {
  const h = harness();
  let northDisplays = 0;
  for (let r = 1; r <= 8; r++) {
    for (const {f} of Dungeons.get(r).floors.slice(0,r<=4?3:4)) {
      const layout = Dungeons.legacyBuild(r, f);
      if(layout.authored)continue;
      const displays = h.dungeonDress(layout,r).filter(p => p.wallDisplay);
      assert.ok(displays.length > 0);
      for (const display of displays) {
        const i = display.y * layout.w + display.x;
        assert.equal(layout.tiles[i], Dungeons.WALL);
        assert.equal(layout.tiles[i + layout.w], Dungeons.FLOOR);
        const width = 48 * display.sc, height = 40 * display.sc, top = 14 - 38 * display.sc;
        assert.ok(width <= 16 && top >= 0 && top + height <= 16);
        assert.equal(display.hang, 1);
        northDisplays++;
      }
    }
  }
  assert.ok(northDisplays >= 28);
});

test('late painted wall art replaces fallback dungeon chunks once both pieces load', () => {
  const h = harness(), map = {dungeonFloor: true, r: 1, chunks: new Map()};
  h.dungeonRespawn(map);
  const fallback = h.canvas(48, 48);
  map.chunks.set(42, fallback);
  h.art.set('1:dungeon_face', h.canvas(192, 96));
  h.dungeonRespawn(map);
  assert.equal(map.chunks.get(42), fallback);
  h.art.set('1:dungeon_coping', h.canvas(192, 24));
  h.dungeonRespawn(map);
  assert.equal(map.chunks.size, 0);
  const painted = h.canvas(48, 48);
  map.chunks.set(42, painted);
  h.dungeonRespawn(map);
  assert.equal(map.chunks.get(42), painted);
});

test('a dungeon entrance preserves a narrow through lane and a marked road',()=>{
  const h=harness(), w=19, x=9, y=9;
  const m={w,h:w,t:new Uint8Array(w*w),solid:new Uint8Array(w*w).fill(1),
    keep:new Uint8Array(w*w),o:new Uint8Array(w*w),lights:[],occ:new Map()};
  for(let a=2;a<17;a++)m.solid[(y-2)*w+a]=0;
  m.t[(y-2)*w+x-1]=2;
  h.expeditionEntrance(m,{x,y,r:1});
  for(let a=2;a<17;a++)assert.equal(m.solid[(y-2)*w+a],0);
});
