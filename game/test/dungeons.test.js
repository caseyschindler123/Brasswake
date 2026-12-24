const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Dungeons = require('../src/dungeons.js');
const DungeonProgress = require('../src/dungeon_progress.js');
const Content = require('../src/quests.js');
const Diagonal = require('../src/dungeon_diagonal.js');

test('surface entrances use the authored dungeon identities',()=>{
  for(let r=1;r<=8;r++)assert.equal(Content.DUNGEONS[r-1].name,Dungeons.get(r).name);
});

const floors = Array.from({ length: 8 }, (_, i) => Dungeons.get(i + 1)).flatMap(d => d.floors);
const id = (m, x, y) => y * m.w + x;
const entityId = (m, e) => id(m, e.x, e.y);
const around = (x, y) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
const passable = tile => tile === Dungeons.FLOOR || tile === Dungeons.BRIDGE;

test('the twenty family variants all spawn with their explicit ordinary training ratings',()=>{
  const camps=require('../src/wilderness_camps').sites;
  const surfaces=Object.entries(camps).flatMap(([camp,plan])=>
    plan.districts.flatMap(([, , , , packs])=>packs.map(([id])=>[Number(camp[1]),id])));
  const dungeon=Array.from({length:8},(_,i)=>i+1).flatMap(r=>Dungeons.get(r).floors.flatMap(({f})=>
    Dungeons.build(r,f).entities.filter(e=>e.huntPocket).map(e=>[r,e.species])));
  const rated={1:[35,39,44],2:[39,45],3:[52,59],4:[59,65],5:[73,76,77,79,82,85,86,90],8:[98,99,100]};
  const variants=new Set();
  for(const [r,ratings] of Object.entries(rated)){
    const ids=[...new Set(surfaces.concat(dungeon).filter(([region,id])=>region===+r&&Dungeons.species[id]?.rating)
      .map(([,id])=>id))];
    const actual=ids.map(species=>{
      variants.add(species);
      const surface=Dungeons.combatProfile({r:+r,inst:{art:species}});
      const below=Dungeons.combatProfile({r:+r,species,floor:1,room:'2'});
      assert.equal(surface.hostile,true,species);
      assert.equal(surface.special,false,species);
      assert.equal(below.trainingDifficulty,surface.trainingDifficulty,species);
      assert.equal(below.sql,surface.sql,species);
      return surface.trainingDifficulty;
    }).sort((a,b)=>a-b);
    assert.deepEqual(actual,ratings);
  }
  assert.equal(variants.size,20);
  assert.equal(Object.values(Dungeons.species).filter(s=>s.rating).length,variants.size);
});

test('all floors use physical cover, one sight mask and the current revision',()=>{
  for(const {r,f} of floors){
    const m=Dungeons.build(r,f),label=r+'/'+f;
    assert.equal(m.revision,Dungeons.revision(r),label);
    assert.ok(m.cover.length>0,label);
    for(const C of m.cover)for(let y=C.y;y<C.y+C.h;y++)for(let x=C.x;x<C.x+C.w;x++){
      assert.equal(m.tiles[id(m,x,y)],Dungeons.WALL,label);
      assert.equal(m.opaque[id(m,x,y)],1,label);
    }
    for(let i=0;i<m.tiles.length;i++)assert.equal(m.opaque[i],+(m.tiles[i]===Dungeons.WALL),label);
  }
});

test('irregular room labels use real floor membership and the starter room stays outside ordinary territories',()=>{
  for(const {r,f}of floors){
    const m=Dungeons.build(r,f);
    for(const R of m.rooms)for(const cell of R.cells){assert.equal(Dungeons.roomAt(m,cell%m.w,Math.floor(cell/m.w)),R);assert.ok(passable(m.tiles[cell]));}
    for(let i=0;i<m.tiles.length;i++)if(m.roomIndex[i]<0||!passable(m.tiles[i]))assert.equal(Dungeons.roomAt(m,i%m.w,Math.floor(i/m.w)),undefined);
  }
  const m=Dungeons.build(1,0),first=m.rooms[0];
  for(const e of m.entities.filter(e=>e.tutorial))assert.ok(first.cells.includes(id(m,e.x,e.y)),e.id);
  for(const e of m.entities.filter(e=>e.kind==='dmon'&&!e.tutorial))assert.ok(Math.hypot(e.x-m.entry[0],e.y-m.entry[1])>8,e.id+' outside initial discovery radius');
});

function distances(m, blocked = new Set(), origin = m.entry, edgeClear = () => true) {
  const start = id(m, ...origin);
  const queue = [start], result = new Map([[start, 0]]);
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i], x = cell % m.w, y = Math.floor(cell / m.w);
    for (const [nx, ny] of around(x, y)) {
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
      const next = id(m, nx, ny);
      if (!passable(m.tiles[next]) || result.has(next) || blocked.has(next)||!edgeClear(x,y,nx,ny)) continue;
      result.set(next, result.get(cell) + 1);
      queue.push(next);
    }
  }
  return result;
}

function approach(m, result, entity) {
  return Math.min(...around(entity.x, entity.y).map(([x, y]) => result.get(id(m, x, y)) ?? Infinity));
}

test('dungeon scenery preserves the measured mouths, reward approaches and a bypass around each solid base',()=>{
  let solid=0,cover=0,mouths=0,registeredFixtures=0;
  for(const {r,f} of floors){
    const m=Dungeons.build(r,f),label=r+'/'+(f+1);
    const clear=(x,y,nx,ny)=>Diagonal.fixtureClear(m,x,y,nx,ny);
    const blocked=(x,y)=>x<0||y<0||x>=m.w||y>=m.h||!passable(m.tiles[id(m,x,y)]);
    const travel=m.entities.filter(e=>e.flight);
    for(const e of travel){
      mouths++;
      for(const offset of [-.6,-.37,0,.37,.6]){
        const point=Diagonal.arrival(e.flight,offset);
        assert.ok(Diagonal.clearDisc(point,blocked)&&clear(...point,...point),e.id+' landing '+offset);
      }
    }
    const gates=m.entities.filter(e=>['dgate','dsecret'].includes(e.kind));
    const permanent=m.entities.filter(e=>!['dmon','keeper','dtravel','dgate','dsecret'].includes(e.kind));
    for(const opened of [false,true]){
      const obstacles=new Set(permanent.map(e=>entityId(m,e)));
      if(!opened)for(const gate of gates)
        for(const [x,y] of [[gate.x,gate.y],...gate.cells||[]])obstacles.add(id(m,x,y));
      const before=distances(m,obstacles),after=distances(m,obstacles,m.entry,clear);
      const stops=m.entities.filter(e=>['chest','ltable','keeper','dtravel','dlore','dsecret','dlever','dcache'].includes(e.kind));
      for(const e of stops)if(Number.isFinite(approach(m,before,e)))
        assert.ok(Number.isFinite(approach(m,after,e)),label+' '+e.id+' with gates '+opened);
    }
    registeredFixtures+=m.marks.k?.length??0;
    assert.equal(m.fixtures.length,m.marks.k?.length??0,label+' compiled fixture count');
    for(const fixture of m.fixtures){
      if(!fixture.points){
        cover++;
        assert.ok(clear(fixture.x,fixture.y,fixture.x,fixture.y),label);
        continue;
      }
      solid++;
      const [left,back]=fixture.points[0],[right,front]=fixture.points[2];
      const center=[(left+right)/2,(back+front)/2],key=label+' '+[fixture.x,fixture.y];
      assert.equal(clear(...center,...center),false,key);
      const axes=[
        [[left-.3,center[1]],[right+.3,center[1]]],
        [[center[0],back-.3],[center[0],front+.3]],
      ];
      function bypass([a,b]){
        if(![a,b].every(point=>Diagonal.clearDisc(point,blocked)&&clear(...point,...point)))return false;
        assert.equal(clear(...a,...b),false,key+' direct crossing');
        const shift=Math.abs(a[0]-b[0])>.01?[0,.7]:[.7,0];
        return [-1,1].some(sign=>{
          const offset=([x,y])=>[x+sign*shift[0],y+sign*shift[1]];
          const route=[a,offset(a),offset(b),b];
          return route.slice(1).every((end,i)=>{
            const start=route[i];
            return clear(...start,...end)&&Array.from({length:9},(_,n)=>start.map((value,j)=>value+(end[j]-value)*n/8))
              .every(point=>Diagonal.clearDisc(point,blocked));
          });
        });
      }
      assert.ok(axes.some(bypass),key+' bypass');
    }
  }
  assert.equal(solid+cover,registeredFixtures);
  assert.ok(solid>=22&&cover>=4);
  assert.equal(mouths,56);
});

test('all 32 measured floors have distinct, connected terrain and preserve the revision 5 entity catalog',()=>{
  assert.equal(floors.length,32);
  const plans=new Set(),names=new Set(),dimensions=new Set(),allIds=new Set(),patterns=new Set();
  for(const {r,f,w,h} of floors){
    const m=Dungeons.build(r,f),old=Dungeons.previousBuild(r,f),label=r+'/'+f;
    assert.equal(m.w,w);assert.equal(m.h,h);assert.ok(m.diagonal&&m.purpose&&m.height>=2.4,label);
    if(!m.districts)assert.ok(Math.ceil(w/8)*Math.ceil(h/8)<=35,label+' scenery cache budget');
    assert.equal(m.dungeon,Content.DUNGEONS[r-1].name,label);
    assert.equal(m.theme,Dungeons.themes[r],label);
    assert.ok(!names.has(m.name),label);names.add(m.name);dimensions.add(w+'x'+h);
    const signature=w+':'+Buffer.from(m.tiles).toString('base64');
    assert.ok(!plans.has(signature),label);plans.add(signature);
    patterns.add([...new Set(m.tiles)].sort().join(''));
    const reachable=distances(m);
    assert.equal(reachable.size,m.tiles.filter(passable).length,label);
    for(const room of m.rooms)assert.ok(reachable.has(id(m,room.cx,room.cy)),room.name);
    assert.equal(new Set(m.rooms.map(room=>room.id)).size,m.rooms.length);
    if(!m.districts)assert.equal(new Set(m.rooms.map(room=>room.name)).size,m.rooms.length);
    const omit=new Set(['x','y','arrival','cells','gateAxis','support','side','flight','destinationFlight']);
    const identities=models=>models.map(e=>Object.fromEntries(Object.entries(e).filter(([k])=>!omit.has(k))));
    if(m.districts){
      const byId=new Map(m.entities.map(e=>[e.id,e]));
      for(const legacy of old.entities){
        const current=byId.get(legacy.id);
        assert.ok(current,legacy.id);
        for(const field of ['kind','species','tutorial','lieutenant','deepBoss','storyKeeper','to','target','record'])
          assert.equal(current[field],legacy[field],legacy.id+' '+field);
      }
    }else assert.deepEqual(identities(m.entities),identities(old.entities),label);
    const occupied=new Set([id(m,...m.entry)]);
    for(const e of m.entities){
      const cell=entityId(m,e);
      assert.ok(Number.isInteger(e.x)&&Number.isInteger(e.y)&&passable(m.tiles[cell]),e.id);
      assert.ok(!occupied.has(cell)&&!allIds.has(e.id),e.id);occupied.add(cell);allIds.add(e.id);
    }
  }
  assert.ok(dimensions.size>=10);
  assert.ok(patterns.size>=4);
});

test('closed optional gates keep mandatory stops reachable and open onto the marked route',()=>{
  for(const {r,f} of floors){
    const m=Dungeons.build(r,f);
    const one=kind=>m.entities.find(e=>e.kind===kind&&!e.tutorial);
    const gate=one('dgate'),lever=one('dlever'),secret=one('dsecret'),cache=one('dcache');
    assert.equal(lever.target,gate.id);
    assert.ok(one('dlore').text&&cache.room==='z');
    assert.ok(gate.cells.length>=4);
    const occupied=new Set(m.entities.filter(e=>!['dmon','keeper','dtravel'].includes(e.kind)).map(e=>entityId(m,e)));
    const blocked=new Set([...occupied,...gate.cells.map(p=>id(m,...p)),...secret.cells.map(p=>id(m,...p))]);
    const closed=distances(m,blocked);
    for(const e of m.entities.filter(e=>['chest','ltable','keeper','dtravel','dlore','dsecret','dlever'].includes(e.kind)&&!e.tutorial))
      assert.ok(Number.isFinite(approach(m,closed,e)),e.id);
    if(secret.cells.length)assert.equal(approach(m,closed,cache),Infinity,cache.id);
    for(const cell of gate.cells)blocked.delete(id(m,...cell));
    const shortcut=distances(m,blocked);
    for(const cell of gate.cells)assert.ok(shortcut.has(id(m,...cell))&&!closed.has(id(m,...cell)),gate.id);
    const gateMask=new Set(gate.cells.concat(secret.cells).map(p=>id(m,...p)));
    const secretMask=new Set(secret.cells.map(p=>id(m,...p)));
    const decreases=[m.entry,[lever.x,lever.y]].some(origin=>{
      const openRoute=distances(m,secretMask,origin), closedRoute=distances(m,gateMask,origin);
      return [...closedRoute].some(([cell,steps])=>openRoute.has(cell)&&steps-openRoute.get(cell)>=2);
    });
    assert.ok(decreases,gate.id+' shortens a reachable approach');
    for(const cell of secret.cells)blocked.delete(id(m,...cell));
    assert.ok(Number.isFinite(approach(m,distances(m,blocked),cache)),cache.id);
  }
});

test('each reciprocal stair fits the full collision radius on both edges and the centre',()=>{
  let pairs=0,surfaces=0;
  for(const {r,f} of floors){
    const m=Dungeons.build(r,f),flights=m.entities.filter(e=>e.flight);
    assert.deepEqual(flights.map(e=>e.to),f<3?[f-1,f+1]:[f-1]);
    assert.ok(DungeonProgress.validPosition(m,m.entry));
    for(const e of flights){
      const {flight,to}=e,[dx,dy]=flight.inward,[sx,sy]=flight.side,[x,y]=flight.center;
      assert.equal(Math.abs(dx)+Math.abs(dy),1,e.id);
      if(to<0){assert.equal(e.arrival,null);surfaces++;}
      const target=to<0?null:Dungeons.build(r,to);
      if(target){
        const reciprocal=target.entities.find(portal=>portal.to===f&&portal.flight);
        assert.deepEqual(e.destinationFlight,reciprocal.flight,e.id);
        assert.deepEqual(e.arrival,reciprocal.flight.landing,e.id);
        if(to>f)pairs++;
      }
      for(const offset of [-.6,-.37,0,.37,.6]){
        const point=step=>[x+dx*step+sx*offset,y+dy*step+sy*offset];
        assert.ok(Diagonal.flightClear(flight,point(.52),point(.38)),e.id);
        const captured=Diagonal.flightCrossing(flight,point(.52),point(.38));
        assert.ok(Math.abs(captured-offset)<1e-7,e.id);
        assert.equal(Diagonal.flightCrossing(flight,point(.38),point(.52)),null,e.id);
        const arrival=Diagonal.arrival(flight,offset);
        assert.ok(DungeonProgress.validPosition(m,arrival,undefined,undefined,true),e.id);
        assert.ok(DungeonProgress.validPosition(m,[arrival[0]+dx*.25,arrival[1]+dy*.25],undefined,undefined,true),e.id);
        if(target)assert.ok(DungeonProgress.validPosition(target,Diagonal.arrival(e.destinationFlight,captured),undefined,undefined,true),e.id);
      }
      const side=[x+.96*sx,y+.96*sy],inside=[x+.71*sx,y+.71*sy];
      assert.equal(Diagonal.flightClear(flight,side,inside),false,e.id+' cheek wall');
    }
  }
  assert.equal(pairs,24);assert.equal(surfaces,8);
});

test('the four-floor rollout preserves story award IDs, optional records and keeper landmarks', () => {
  for(let r=1;r<=8;r++){
    const dungeon=Dungeons.get(r);
    const maps=dungeon.floors.map(f=>Dungeons.build(r,f.f));
    const entities=maps.flatMap(m=>m.entities);
    const retiredFloor=r<=4?2:3;
    const story=entities.filter(e=>e.storyKeeper);
    const table=entities.filter(e=>e.kind==='ltable');
    const deep=entities.filter(e=>e.deepBoss);
    const vault=entities.filter(e=>e.kind==='chest');
    const seals=entities.filter(e=>e.lieutenant);
    assert.deepEqual(story.map(e=>e.id),['r'+r+'f'+retiredFloor+'-keeper']);
    assert.deepEqual(table.map(e=>e.id),['r'+r+'f'+retiredFloor+'-table']);
    assert.deepEqual(vault.map(e=>e.id),['r'+r+'f'+retiredFloor+'-vault']);
    assert.equal(story[0].f,dungeon.storyFloor);
    assert.equal(table[0].f,dungeon.storyFloor);
    assert.deepEqual(deep.map(e=>e.f),[3]);
    assert.deepEqual(vault.map(e=>e.f),[3]);
    assert.deepEqual(seals.map(e=>e.f),[0,1,2]);
    if(r>1){
      assert.ok(maps[dungeon.storyFloor].expedition.props.some(p=>p[2]==='dn_signature'));
      const records=entities.filter(e=>e.record);
      assert.deepEqual(records.map(e=>e.record),[r]);
      assert.equal(records[0].name,Dungeons.recordFor(r).title);
    }
  }
});

test('encounter territories resolve to real bounties and native art with exactly one pre-vault lieutenant', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/artdata.js'), 'utf8');
  const native = vm.runInNewContext(`${source}\nArtData.mobs.at`);
  const dungeonAtlas=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/artdungeon.js'),'utf8')+'\nDungeonArt.mobs');
  const bounties = new Map(Content.BOUNTIES.map(bounty => [bounty.id, bounty.r]));
  const used = new Set(), earlier = new Set(), authoredAdditions = new Set();
  for (const { r, f } of floors) {
    const m = Dungeons.build(r, f), label = `${r}/${f}`;
    const dungeon=Dungeons.get(r), roster=dungeon.floorRosters[f];
    const monsters = m.entities.filter(e => e.kind === 'dmon' && !e.tutorial && !e.mastery);
    const ordinary = monsters.filter(e => !e.lieutenant);
    const original=ordinary.filter(e=>!e.huntPocket);
    const pockets=ordinary.filter(e=>e.huntPocket);
    const final = !Dungeons.floor(r, f + 1);
    for(const e of Dungeons.previousBuild(r,f).entities)
      if(['dmon','keeper'].includes(e.kind)&&!e.mastery&&!e.tutorial)earlier.add(e.species);
    const districtSpecies=m.districts?.flatMap(d=>d.packs.flat().map(([species])=>species))??[];
    for(const species of districtSpecies)authoredAdditions.add(species);
    if(!m.districts)assert.equal(new Set(original.map(e=>e.species)).size,3,label);
    assert.ok(original.length >= 24 && (m.districts||original.length <= 32), label);
    if(m.districts)assert.equal(new Set(original.filter(e=>e.huntDistrict).map(e=>e.huntDistrict)).size,m.districts.length,label);
    else if(m.authored)assert.ok(new Set(original.map(e => e.room)).size >= 12, label);
    else assert.deepEqual([...new Set(original.map(e=>e.room))].sort(),m.expedition.stations.map((_,i)=>String(i+1)),label);
    assert.equal(roster.length,3+pockets.length,label);
    for(const e of pockets)assert.ok(e.id.endsWith('-hunt-'+e.species)&&!Dungeons.combatProfile(e).special,e.id);
    assert.deepEqual(new Set(ordinary.map(e=>e.species)),new Set([...roster,...districtSpecies]),label);
    assert.ok(new Set(ordinary.map(e=>Dungeons.combatProfile(e).diff)).size>=2,label+' has varied threat');
    if(final)assert.ok(ordinary.every(e=>Dungeons.combatProfile(e).circle===8),label);
    assert.equal(monsters.length - ordinary.length, final||f===dungeon.storyFloor ? 0 : 1, label);
    const keeper = m.entities.filter(e => e.kind === 'keeper');
    assert.equal(keeper.length, final||f===dungeon.storyFloor ? 1 : 0, label);
    for (const e of monsters.concat(keeper)) {
      const sp = Dungeons.species[e.species];
      assert.ok(sp.name && sp.scale > 0, e.id);
      assert.ok(['skirmisher', 'armored', 'caster', 'brute'].includes(sp.role), e.id);
      assert.equal(sp.role, e.role, e.id);
      assert.equal(sp.tpl, e.tpl, e.id);
      assert.ok(bounties.has(sp.tpl), e.id);
      assert.ok(native[sp.art]||dungeonAtlas[sp.art],e.id+' reviewed asset exists');
      used.add(e.species);
    }
    const tutorial = m.entities.filter(e => e.tutorial);
    assert.deepEqual(tutorial.map(e => e.kind), r === 1 && f === 0 ? ['dmon', 'dcache'] : [], label);
  }
  assert.equal(earlier.size,8*4*3+17+15+11);
  assert.deepEqual(used,new Set([...earlier,...authoredAdditions]));
});

test('late entrances announce actual higher combat danger and preserve native SQL',()=>{
  const Charts=require('../src/hunt_charts');
  const low=[1,2,2,3,4,5,6,7];
  for(let r=1;r<=8;r++){
    assert.ok(Charts.enabled(r));
    assert.ok(Charts.camps(r).length>=2);
    const entrance=Charts.floorInfo(r,0);
    assert.equal(entrance.low,low[r-1]);
    for(const q of entrance.quarry)assert.ok(q.dangerCircle>=q.sql);
    assert.ok(Charts.keeperAdvice(r).includes('Recommended skill'));
  }
  const starter=Dungeons.build(1,0).entities.find(e=>e.tutorial&&e.kind==='dmon');
  assert.equal(Dungeons.combatProfile(starter).overwhelmingDamage,false);
  assert.equal(Dungeons.combatProfile({inst:{tpl:'b504'}}).circle,5);
});

test('the Aldermoot side challenger shares the floor and awards no story or vault progress',()=>{
  const map=Dungeons.build(8,3), challenger=map.entities.find(e=>e.mastery);
  assert.equal(map.entities.filter(e=>e.mastery).length,1);
  assert.equal(challenger.room,'z');
  assert.equal(Dungeons.roomAt(map,challenger.x,challenger.y).id,'z');
  const notice=map.entities.find(e=>e.id==='r8-mastery-notice');
  assert.equal(notice.notice,true);
  assert.equal(map.entities.filter(e=>e.kind==='dlore'&&!e.record&&!e.docket)[0].notice,undefined);
  assert.match(notice.text,/118–120/);
  const blocked=new Set([entityId(map,challenger),entityId(map,notice)]);
  for(const e of map.entities.filter(e=>e.kind==='ltable'||e.kind==='chest'||e.storyKeeper))
    assert.ok(Number.isFinite(approach(map,distances(map,blocked),e)),e.id);
  const profile=Dungeons.combatProfile(challenger);
  assert.equal(profile.sql,8);
  assert.equal(profile.ceiling,120);
  assert.ok(profile.trial.opposed>=118);
  const state={}, p=DungeonProgress.ensure(state,8,'day');
  assert.ok(DungeonProgress.defeat(p,{...challenger,floor:3},1));
  assert.equal(DungeonProgress.alive(p,challenger,600001),false);
  assert.equal(p.storyKeeper,false);
  assert.equal(p.deepBoss,undefined);
  assert.deepEqual(p.seals,{});
});

test('ordinary vault guardians keep native attacks and mastery training without the optional challenger guard',()=>{
  for(let region=1;region<=7;region++){
    const guardian=Dungeons.build(region,3).entities.find(e=>e.deepBoss);
    const opponent=Dungeons.combatProfile(guardian);
    assert.equal(opponent.special,true);
    assert.equal(opponent.trial,undefined);
    assert.ok(opponent.pattern);
    assert.ok(opponent.ceiling>100);
  }
});

test('Bilge keeps all ore, ropewalk and court encounters away from the guided landing',()=>{
  const floors=[0,1,2].map(f=>Dungeons.build(1,f));
  assert.equal(new Set(floors.map(m=>m.w+'x'+m.h)).size,3);
  for(const m of floors){
    assert.ok(m.marks.K.length&&m.tiles.includes(Dungeons.WATER)&&m.tiles.includes(Dungeons.BRIDGE));
  }
  const entry=floors[0];
  assert.ok(entry.entities.filter(e=>e.kind==='dmon'&&!e.tutorial).every(e=>Math.hypot(e.x-entry.entry[0],e.y-entry.entry[1])>8));
  assert.equal(entry.entities.filter(e=>e.storyKeeper).length,1);
  assert.equal(entry.entities.filter(e=>e.docket).length,1);
});

test('descent aprons keep the foundry and cistern stair approaches visible',()=>{
  for(const [r,f] of [[5,0],[7,1]]){
    const m=Dungeons.build(r,f),[x,y,width,height]=m.down.opening;
    assert.deepEqual(m.down.inward,[0,-1]);
    for(let column=x;column<x+width;column++){
      const cell=id(m,column,y+height);
      assert.equal(m.tiles[cell],Dungeons.WALL,'the parapet remains a physical wall');
      assert.equal(m.stairWalls.get(cell*4),'rim','foreground face is an architectural cut');
    }
  }
});

test('lost scrolls have a separate approach from the next floor opening',()=>{
  for(let r=1;r<=8;r++){
    const {storyFloor}=Dungeons.get(r),m=Dungeons.build(r,storyFloor);
    if(!m.down)continue;
    const table=m.entities.find(e=>e.kind==='ltable');
    const [x,y]=m.down.center;
    assert.ok(Math.hypot(table.x-x,table.y-y)>=4,table.id);
  }
});

test('the Archive landing route stays on its floor before approaching the staff gate',()=>{
  const m=Dungeons.build(8,2),lever=m.entities.find(e=>e.kind==='dlever');
  const start=m.up.landing.map(Math.round),goal=[lever.x-1,lever.y];
  const back=start.map((value,i)=>value-m.up.inward[i]);
  assert.ok(passable(m.tiles[id(m,...back)]),'the staircase is still physically accessible');
  assert.ok(Diagonal.flightClear(m.up,start,back),'ordinary input may return up the stair');
  assert.equal(Diagonal.sameFloorStep(m.flights,start,back),false,'the map cannot route through the ascent');
  const Navigation=require('../src/navigation');
  const local=Navigation.create(m.w,m.h,(x,y)=>passable(m.tiles[id(m,x,y)]),
    (x,y,nx,ny)=>m.flights.every(flight=>Diagonal.flightClear(flight,[x,y],[nx,ny]))&&
      Diagonal.sameFloorStep(m.flights,[x,y],[nx,ny]));
  const route=local.route(start,goal);
  assert.deepEqual(route.path[0],start);
  assert.ok(route.path.length>1);
  assert.notDeepEqual(route.path[1],back);
  assert.ok(route.path.slice(1).every((point,i)=>Diagonal.sameFloorStep(m.flights,route.path[i],point)));
  assert.deepEqual(route.path.at(-1),goal);
});
