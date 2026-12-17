const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Content = require('../src/quests.js');

const source = ['slice_trials.js', 'landmark_footprints.js','dungeon_layouts.js', 'dungeon_plans_marsh.js', 'dungeon_plans_forge.js', 'dungeon_plans_halls.js',
  'dungeon_expeditions.js', 'dungeon_diagonal_plans.js', 'dungeon_diagonal.js', 'creature_combat_profiles.js', 'dungeons.js', 'dungeon_progress.js', 'dungeon_play.js']
  .map(name => fs.readFileSync(path.join(__dirname, '../src', name), 'utf8')).join('\n');
const { Dungeons, DungeonProgress, DungeonPlay } = vm.runInNewContext(`${source}\n({ Dungeons, DungeonProgress, DungeonPlay })`, {setTimeout,clearTimeout});
const bounties = new Map(Content.BOUNTIES.map(b => [b.id, b.r]));

function harness(options = {}) {
  const surface = [110, 140], { guide, saved, r = 1, returnPoint } = options;
  const calls = { enter: [], load: [], grants: [], dialogs: [], fights: [], sheets: [], toasts: [], tables: [], records: [], returns: [], guideStart: 0, guideChest: 0 };
  const state = { region: r, pos: surface, dungeon: saved ?? null, dungeons: {}, gold: 0, vault: {}, codex: {}, dpity: {}, stats: { dungeons: 0 } };
  let run = null, map = null, point = surface, guideId = guide, main = true, day = '2026-11-22', now = 5000000;
  const scene = {
    debug: () => ({ map }),
    pos: () => point,
    find: predicate => map?.ents.find(predicate),
    enterDungeon(region, opt) {
      const layout = Dungeons.build(region, opt.floor);
      const discovered = DungeonProgress.unpackSeen(opt.progress.seen[opt.floor],layout.w * layout.h);
      map = { dungeonFloor: true, r: region, f: opt.floor, ents: [...layout.entities], discovered };
      point = [...opt.pos];
      calls.enter.push({ region, floor: opt.floor, pos: point, tutorial: opt.tutorial });
    },
    load(position, region) { map = null; point = [...position]; calls.load.push({ position: point, region }); },
    dungeonReturn(region, back) { calls.returns.push({region, back}); return returnPoint || back; },
    dungeonRefresh() {}, refresh() {}, FX: { treasure() {} }
  };
  const game = DungeonPlay.create({
    state: () => state, run: () => run, setRun: value => { run = value; }, day: () => day, now: () => now, scene,
    close() {}, hud() {}, save: () => game.snapshot(),
    openActivity: options.openActivity ?? (() => {}), travelBlocked: options.travelBlocked,
    guideId: () => guideId,
    guideStart() { calls.guideStart++; guideId = 'chest'; },
    guideChest() { calls.guideChest++; guideId = 'road'; },
    fight: config => calls.fights.push(config), difficulty: (region, important) => region * 5 + (important ? 10 : 0),
    foe: (region, diff, multiplier) => ({ hp: (region + diff) * multiplier, swings: 1 }),
    luck: () => 0, int: min => min, random: () => .9, rarity: () => 'rare', item: (rarity, region) => ({ rarity, region }),
    dye: () => options.dye, dyeName: id=>id==='ember'?'Ember glow':null, dyeIcon:()=>'',
    pickupDye: id=>{state.dyes = [ ...(state.dyes || []),id ];}, unique: id => ({ id }), grant: reward => { state.gold += reward.gold; calls.grants.push(reward); return reward; },
    toast: message => calls.toasts.push(message), dialog: (entity, text, options) => calls.dialogs.push({ entity, text, options }),
    sheet: html => calls.sheets.push(html), escape: text => text, spoils: () => '', main: () => main,
    haveTable: region => calls.tables.includes(region), takeTable: region => calls.tables.push(region),
    record: entity => calls.records.push(entity)
  });
  function by(predicate) {
    const entity = scene.find(predicate);
    assert.ok(entity, 'expected an available entity on the scene floor');
    return entity;
  }
  function stairs(to) {
    const stair = by(e => e.kind === 'dtravel' && e.to === to);
    game.interact(stair);
    assert.equal(run?.f ?? -1, to);
    assert.equal(calls.dialogs.at(-1)?.options.some(option => option.a === 'dtravel') || false,false);
    return stair;
  }
  return {
    game, calls, state, surface, scene, by, stairs,
    moveNear: entity => { point = [entity.x, entity.y]; },
    lastDialog: () => calls.dialogs.at(-1).text,
    supporting: () => { main = false; }, main: () => { main = true; },
    nextDay: () => { day = '2026-11-23'; now += 86400000; }
  };
}

test('only an actual dungeon departure starts the pursuit wait and defeat clears it', () => {
  const h = harness();
  h.game.enter(1);
  const e = h.by(e => e.kind === 'dmon' && !e.tutorial);
  Object.assign(e,{home:[e.x,e.y], x:e.x+1,fx:e.x+.4,fy:e.y,chase:1,dir:'l'});
  h.game.snapshot();
  const progress=h.state.dungeons[1];
  assert.equal(progress.pursuers,undefined);
  h.stairs(-1);
  assert.equal(progress.pursuers[e.id].x,e.x);
  assert.equal(progress.pursuers[e.id].fx,e.fx);
  assert.equal(progress.pursuers[e.id].walkAt-progress.pursuers[e.id].savedAt,90000);
  h.game.enter(1);
  const restored=h.by(candidate=>candidate.id===e.id);
  assert.ok(h.game.victory(restored));
  assert.equal(progress.pursuers[e.id],undefined);
});

test('the Bilge starter chest survives re-entry while the guide starts and pays only once', () => {
  const h = harness({ guide: 'vault' });
  h.game.enter(1);
  assert.equal(h.calls.enter.at(-1).tutorial, true);
  assert.equal(h.calls.guideStart, 1);
  const starter = h.by(e => e.tutorial && e.kind === 'dcache');
  h.game.interact(starter);
  assert.equal(h.calls.grants.length, 0);
  assert.match(h.game.readActivity('dungeon.reward', starter.id).details, /guardian.*key/i);

  h.game.victory(h.by(e => e.tutorial && e.kind === 'dmon'));
  h.stairs(-1);
  h.game.enter(1);
  assert.equal(h.calls.enter.at(-1).tutorial, true);
  assert.equal(h.calls.guideStart, 1);
  h.game.interact(h.by(e => e.id === starter.id));
  h.game.interact(h.by(e => e.id === starter.id));
  assert.equal(h.calls.guideChest, 1);
  assert.equal(h.calls.grants.length, 1);
  assert.equal(h.game.readActivity('dungeon.reward', starter.id).title, 'Starter chest');
});

test('entering another dungeon leaves the Bilge guide at its existing stage', () => {
  const h = harness({ guide: 'vault', r: 2 });
  h.game.enter(2);
  assert.equal(h.calls.enter.at(-1).tutorial, false);
  assert.equal(h.calls.guideStart, 0);
});

test('stairs use reciprocal arrivals and retain discoveries and passages on return', () => {
  const h = harness({ r: 4 });
  h.game.enter(4);
  const map = h.scene.debug().map, layout = Dungeons.build(4, 0);
  const seen = layout.entry[1] * layout.w + layout.entry[0];
  map.discovered[seen] = 1;
  const lever = h.by(e => e.kind === 'dlever');
  h.game.interact(lever);
  const unlock = h.calls.dialogs.at(-1).options.find(option => option.a === 'dopen');
  h.game.open(unlock.d.id);
  h.game.interact(h.by(e => e.id === lever.target));
  assert.match(h.lastDialog(), /passage is open/i);

  const down = h.stairs(1), up = h.stairs(0);
  assert.deepEqual(h.calls.enter.map(entry => entry.floor), [0, 1, 0]);
  assert.deepEqual(h.calls.enter[1].pos, [...down.arrival]);
  assert.deepEqual(h.calls.enter[2].pos, [...up.arrival]);
  assert.equal(h.scene.debug().map.discovered[seen], 1);
  h.game.interact(h.by(e => e.id === lever.target));
  assert.match(h.lastDialog(), /passage is open/i);
  h.stairs(-1);
  assert.deepEqual(h.calls.load, [{ position: h.surface, region: 4 }]);
  assert.equal(h.state.dungeon, null);
});

test('dungeon encounters use actual creature ratings and preserve the borrowed bounty template', () => {
  const h = harness({ r: 6 });
  h.game.enter(6);
  const armored = h.by(e => e.kind === 'dmon' && !e.lieutenant && e.role === 'armored');
  const caster = Dungeons.build(6,2).entities.find(e=>e.role==='caster');
  const lieutenant = h.by(e => e.lieutenant);
  const instance = { dungeon: 1, tpl: caster.tpl, art: caster.species, role: caster.role };
  h.game.fight(armored);
  h.game.fight({ ...caster, inst: instance });
  h.game.fight(lieutenant);
  h.stairs(1); h.stairs(2); h.stairs(3);
  h.game.fight(h.by(e => e.kind === 'keeper'));

  const [plate, spell, seal, keeper] = h.calls.fights;
  for (const fight of h.calls.fights) {
    assert.equal(fight.kind, 'dungeon');
    assert.ok(bounties.has(fight.inst.tpl));
    assert.deepEqual(fight.opponent,Dungeons.combatProfile(fight.ent));
    assert.equal(fight.r,Math.max(1,fight.opponent.circle));
    assert.equal(fight.sig, fight.inst.tpl);
    assert.equal(fight.drole, fight.ent.role);
  }
  assert.equal(spell.inst, instance);
  assert.ok(spell.foe.swings > plate.foe.swings);
  assert.ok(plate.foe.hp > 0);
  assert.ok(spell.foe.hp > 0);
  assert.equal(seal.noHint, true);
  assert.equal(keeper.keeper, 1);
  assert.equal(keeper.noHint, true);
  assert.ok(keeper.foe.hp > seal.foe.hp);
});

test('each floor seal and the deep boss are required for one daily vault payment in all eight regions', () => {
  for(let r=1;r<=8;r++){
    const h=harness({r}), p=h.game.progress(r);
    assert.equal(p.storyKeeper,false);
    h.game.enter(r,false,3);
    assert.equal(h.state.dungeon.f,0,'shortcut requires a first physical visit');
    h.game.victory(h.by(e=>e.lieutenant));
    h.stairs(1);
    h.game.victory(h.by(e=>e.kind==='dmon'&&!e.lieutenant));
    h.stairs(2);
    h.game.victory(h.by(e=>e.lieutenant));
    h.stairs(3);
    const vault=()=>h.by(e=>e.kind==='chest');
    h.game.interact(vault());
    assert.match(h.game.readActivity('dungeon.reward', vault().id).details,/Recover the seals/);
    assert.equal(h.calls.grants.length,0);
    h.stairs(2);h.stairs(1);
    assert.equal(h.game.victory(h.by(e=>e.lieutenant)),true);
    assert.equal(h.game.victory(h.by(e=>e.lieutenant)),false,'same life does not grant another kill');
    h.stairs(2);h.stairs(3);
    h.game.interact(vault());
    assert.match(h.game.readActivity('dungeon.reward', vault().id).details,/Defeat the vault boss/i);
    assert.equal(h.calls.grants.length,0);
    const boss=h.by(e=>e.deepBoss);
    h.game.victory(boss);
    h.game.interact(vault());h.game.interact(vault());
    assert.equal(h.calls.grants.length,1);
    assert.equal(h.calls.grants[0].gold,260);
    assert.equal(h.calls.grants[0].items[0].region,8);
    assert.deepEqual([...h.calls.grants[0].scrolls],[]);
    assert.ok(h.state.dungeonTrophies[r]);
    h.game.exit();
    h.game.enter(r,false,3);
    assert.equal(h.state.dungeon.f,3);
    h.game.interact(vault());assert.equal(h.calls.grants.length,1);
    h.nextDay();
    h.game.interact(vault());assert.equal(h.calls.grants.length,1);
    assert.equal(p.deepBoss,false);
    assert.deepEqual(Object.keys(p.seals),[]);
    assert.equal(p.storyKeeper,true);
    for(const f of [2,0,1]){h.game.floor(f);h.game.victory(h.by(e=>e.lieutenant));}
    h.game.floor(3);h.game.victory(h.by(e=>e.deepBoss));h.game.interact(vault());h.game.interact(vault());
    assert.equal(h.calls.grants.length,2);
    assert.equal(h.state.stats.dungeons,2);
  }
});

test('only the main character can recover a travel note after the keeper falls', () => {
  const opened = [];
  const h = harness({ r: 3, openActivity:(page,id)=>opened.push([page,id]) });
  h.game.enter(3); h.stairs(1);
  const table = h.by(e => e.kind === 'ltable');
  h.moveNear(table);
  h.game.table(table);
  assert.deepEqual(opened,[['dungeon.interaction',table.id]]);
  assert.match(h.game.readActivity('dungeon.interaction',table.id).details,/keeper stands between/i);
  assert.deepEqual(h.calls.tables, []);
  h.game.victory(h.by(e => e.kind === 'keeper'));
  h.supporting();
  h.game.table(table);
  assert.match(h.calls.toasts.at(-1), /main character/i);
  assert.deepEqual(h.calls.tables, []);
  h.main();
  h.game.table(table); h.game.table(table);
  assert.deepEqual(h.calls.tables, [3]);
});

test('restore discards unknown floors and uses a safe entry for invalid coordinates', () => {
  const layout = Dungeons.build(1, 1), back = [121, 145];
  const closedGate = layout.entities.find(e => e.kind === 'dgate');
  const closedCell = closedGate.cells.find(([x, y]) => x !== closedGate.x || y !== closedGate.y);
  for (const bad of [{ r: 9, f: 0 }, { r: 1, f: 4 }, { r: 1, f: '1' }]) {
    const h = harness({ saved: { ...bad, x: 3, y: 3, back } });
    assert.equal(h.game.restore(), false);
    assert.equal(h.state.dungeon, null);
    assert.deepEqual(h.calls.enter, []);
  }
  for (const [x, y] of [[0, 0], [3.4, 5], [-1, 4], closedCell]) {
    const h = harness({ saved: { r: 1, f: 1, x, y, back } });
    assert.equal(h.game.restore(), true);
    assert.deepEqual(h.scene.pos(), [...layout.entry]);
    h.stairs(0); h.stairs(-1);
    assert.deepEqual(h.calls.load.at(-1).position, back);
  }
  const h = harness({ saved: { layout:Dungeons.revision(1),r: 1, f: 1, x: closedGate.x, y: closedGate.y, back } });
  h.game.progress(1).gates[closedGate.id] = true;
  assert.equal(h.game.restore(), true);
  assert.deepEqual(h.scene.pos(), [closedGate.x, closedGate.y]);
});

test('legacy expeditions move to the same-floor landing even when their old coordinate remains dry',()=>{
  const layout=Dungeons.build(1,1),room=layout.rooms.find(r=>r.id==='brake-house'),back=[121,145],point=room.cells.map(i=>[i%layout.w,Math.floor(i/layout.w)]).find(p=>DungeonProgress.validPosition(layout,p)&&p.join()!==layout.entry.join());
  assert.equal(DungeonProgress.validPosition(layout,point),true);
  const legacy=harness({saved:{layout:2,r:1,f:1,x:point[0],y:point[1],back,tutorial:true}});
  assert.equal(legacy.game.restore(),true);
  assert.deepEqual(legacy.scene.pos(),[...layout.entry]);
  assert.equal(legacy.state.dungeon.layout,Dungeons.revision(1));assert.equal(legacy.state.dungeon.tutorial,true);
  assert.deepEqual(legacy.state.dungeon.back,back);
  const current=harness({saved:{layout:Dungeons.revision(1),r:1,f:1,x:point[0],y:point[1],back}});
  assert.equal(current.game.restore(),true);assert.deepEqual(current.scene.pos(),point);
  current.game.moved(...point);assert.equal(current.state.dungeon.layout,Dungeons.revision(1));
});

test('all 25 revision-two saves resume on the same floor and retain their earned progress', () => {
  for(let r=2;r<=8;r++)for(const {f} of Dungeons.get(r).floors.filter(spec=>r>4||spec.f<3)){
    const layout=Dungeons.build(r,f), gate=layout.entities.find(e=>e.kind==='dgate');
    const cache=layout.entities.find(e=>e.kind==='dcache');
    const lore=layout.entities.find(e=>e.kind==='dlore'&&!e.record);
    const [creature,looted,expired]=layout.entities.filter(e=>e.kind==='dmon');
    const back=[121,145], point=[gate.x,gate.y];
    const h=harness({r,saved:{layout:2,r,f,x:point[0],y:point[1],back}});
    const p=DungeonProgress.ensure(h.state,r,'2026-11-22');
    const now=5000000, remainsUntil=now+3000;
    Object.assign(p,{layout:2,seen:{[f]:[1,2,3]},gates:{[gate.id]:true},lore:{[lore.id]:true},
      seals:{0:true},keeper:true,claimed:{[cache.id]:true,vault:true},
      kills:{[creature.id]:now-50,[looted.id]:now-55},
      bodies:{
        [creature.id]:{x:120,y:120,loot:{gold:17},empty:false,until:remainsUntil},
        [looted.id]:{x:120,y:120,loot:null,empty:true,until:remainsUntil},
        [expired.id]:{x:120,y:120,loot:{gold:8},empty:false,until:now-1},
      }});
    assert.equal(DungeonProgress.validPosition(layout,point,p,now),true);
    const bilge=DungeonProgress.ensure(h.state,1,'2026-11-22');
    bilge.layout=3;
    bilge.seen[0]=[11];
    assert.equal(h.game.restore(),true);
    assert.equal(h.state.dungeon.layout,Dungeons.revision(r));
    assert.equal(h.state.dungeon.f,f);
    assert.deepEqual(h.state.dungeon.back,back);
    assert.deepEqual(h.scene.pos(),[...layout.entry]);
    assert.equal(h.scene.debug().map.discovered.some(Boolean),false);
    assert.equal(p.gates[gate.id],true);
    assert.equal(p.lore[lore.id],true);
    assert.equal(p.seals[0],true);
    assert.equal(p.keeper,true);
    assert.equal(p.storyKeeper,true);
    assert.equal(DungeonProgress.canVault(p,4),false);
    assert.equal(p.claimed[cache.id],true);
    assert.equal(p.claimed.vault,true);
    assert.equal(p.kills[creature.id],now-50);
    assert.deepEqual(p.bodies[creature.id],{x:layout.entry[0],y:layout.entry[1],orphan:false,floor:f,loot:{gold:17},empty:false,until:remainsUntil});
    assert.deepEqual(p.bodies[looted.id],{x:layout.entry[0],y:layout.entry[1],orphan:false,floor:f,loot:null,empty:true,until:remainsUntil});
    assert.equal(p.bodies[expired.id],undefined);
    assert.equal(bilge.layout,3);
    assert.equal(DungeonProgress.unpackSeen(bilge.seen[0],15)[11],1);
    const seen=h.scene.debug().map.discovered;
    seen[2]=1;
    h.game.snapshot();
    assert.equal(h.game.restore(),true);
    assert.equal(h.scene.debug().map.discovered[2],1,'current-revision discovery is retained');
  }
});

test('the seven new surface exits consult the safe outside return resolver', () => {
  for(let r=2;r<=8;r++){
    const returnPoint=[125,149], back=[121,145];
    const h=harness({r,returnPoint,saved:{layout:2,r,f:0,x:0,y:0,back}});
    assert.equal(h.game.restore(),true);
    h.stairs(-1);
    assert.deepEqual(h.calls.returns,[{region:r,back}]);
    assert.deepEqual(h.calls.load,[{region:r,position:returnPoint}]);
    assert.equal(h.state.dungeon,null);
  }
});

test('each new environmental record remains optional and records only discovery', () => {
  for(let r=2;r<=8;r++){
    const h=harness({r});
    h.game.enter(r);
    const {f}=Dungeons.get(r).floors.find(spec=>Dungeons.build(r,spec.f).entities.some(e=>e.record));
    for(let to=1;to<=f;to++)h.stairs(to);
    const record=h.by(e=>e.record);
    h.moveNear({x:record.x+3,y:record.y});
    assert.equal(h.game.interact(record),false);
    assert.equal(h.game.progress(r).lore[record.id],undefined);
    h.moveNear(record);
    h.game.interact(record);
    assert.equal(h.calls.records[0],record);
    assert.equal(h.game.progress(r).lore[record.id],true);
    assert.equal(h.calls.grants.length,0);
    assert.equal(h.calls.tables.length,0);
    assert.deepEqual(Object.keys(h.game.progress(r).seals),[]);
  }
});

test('vault and guided starter rewards no longer create legacy rare Spell pages',()=>{
  const h=harness({guide:'vault'});h.game.enter(1);
  h.game.victory(h.by(e=>e.tutorial&&e.kind==='dmon'));h.game.reward(h.by(e=>e.tutorial&&e.kind==='dcache'));
  assert.deepEqual([...h.calls.grants[0].scrolls],[]);
  for(const f of [0,1,2]){h.game.floor(f);h.game.victory(h.by(e=>e.lieutenant));}
  h.game.floor(3);h.game.victory(h.by(e=>e.deepBoss));
  h.game.reward(h.by(e=>e.kind==='chest'));
  assert.deepEqual([...h.calls.grants.at(-1).scrolls],[]);assert.equal(h.state.stats.dungeons,2);
});

test('a chest dye survives a closed reward and re-entry and can be taken only once',()=>{
  const h=harness({guide:'vault',dye:'ember'});
  h.game.enter(1);
  h.game.victory(h.by(e=>e.tutorial&&e.kind==='dmon'));
  const starter=()=>h.by(e=>e.tutorial&&e.kind==='dcache');
  h.game.interact(starter());
  assert.equal(h.state.dyes,undefined);
  assert.equal(h.game.readActivity('dungeon.reward', starter().id).actions[0].label, 'Take Ember glow dye');
  h.game.interact(starter());
  assert.equal(h.calls.grants.length,1);
  assert.equal(h.game.takeDye('tutorial'),true);
  assert.equal(h.game.takeDye('tutorial'),false);
  assert.deepEqual(h.state.dyes,['ember']);
});

test('the optional starter cellar uses its own entrance after the guide departs',()=>{
  const h=harness();
  h.game.enter(1,false,undefined,undefined,true);
  assert.equal(h.calls.enter.at(-1).tutorial,true);
  assert.equal(h.calls.guideStart,0);
  assert.ok(h.by(e=>e.tutorial && e.kind==='dcache'));
  h.game.exit();
  h.game.enter(1,false);
  assert.equal(h.calls.enter.at(-1).tutorial,false);
  assert.equal(h.calls.guideStart,0);
});

test('the browser-style dungeon loader resolves fixed creature profiles', () => {
  const wolf = Dungeons.combatProfile({ kind: 'mon', r: 4, floor: 0, species: 'b403', inst: { dungeon: 1 } });
  assert.equal(wolf.combat.key, 'dungeon:4:b403@4');
  assert.equal(wolf.combat.rank, 67);
  assert.equal(wolf.sql, 4);
});

test('registered dungeon controls handle a real passage, reject lost reach and cannot be opened twice', () => {
  const routes = [];
  const h = harness({ openActivity: (...route) => routes.push(route) });
  h.game.enter(1);
  h.stairs(1);
  const lever = h.by(entity => entity.kind === 'dlever' && !entity.discoveryOnly);
  h.moveNear(lever);
  h.game.interact(lever);
  assert.deepEqual(routes, [['dungeon.interaction', lever.id]]);
  assert.equal(h.calls.dialogs.length, 0);
  const facts = h.game.readActivity('dungeon.interaction', lever.id);
  const [command] = facts.actions;
  h.moveNear({ x: lever.x + 3, y: lever.y });
  assert.equal(h.game.runActivity(command.id, lever.id, command.revision), false);
  h.moveNear(lever);
  assert.equal(h.game.runActivity(command.id, lever.id, command.revision), true);
  assert.equal(h.game.runActivity(command.id, lever.id, command.revision), false);
  assert.equal(h.game.readActivity('dungeon.interaction', lever.id).details, 'The passage is open.');
});


test('leaving from the dungeon page rechecks combat and the current floor before saving an exit', () => {
  let blocked = false;
  const h = harness({ travelBlocked: () => blocked });
  h.game.enter(1);
  const first = h.game.readActivity('dungeon.exit', 'exit');
  h.stairs(1);
  assert.equal(h.game.runActivity('dungeon.leave', 'exit', first.actions[0].revision), false);
  const current = h.game.readActivity('dungeon.exit', 'exit');
  assert.equal(current.actions[0].reason, undefined);
  blocked = true;
  const guarded = h.game.readActivity('dungeon.exit', 'exit');
  assert.equal(guarded.actions[0].reason, 'This action is unavailable while you are occupied.');
  assert.equal(h.game.runActivity('dungeon.leave', 'exit', current.actions[0].revision), false);
  assert.equal(h.calls.load.length, 0);
  blocked = false;
  assert.equal(h.game.runActivity('dungeon.leave', 'exit', current.actions[0].revision), true);
  assert.equal(h.calls.load.length, 1);
  assert.equal(h.state.dungeon, null);
  assert.equal(h.game.runActivity('dungeon.leave', 'exit', current.actions[0].revision), false);
});


test('registered chest notices preserve the key, the single payout and the separate dye claim', () => {
  const routes = [];
  const h = harness({ guide: 'vault', dye: 'ember', openActivity: (...route) => routes.push(route) });
  h.game.enter(1);
  const chest = h.by(e => e.kind === 'dcache' && e.tutorial);
  h.game.interact(chest);
  assert.match(h.game.readActivity('dungeon.reward', chest.id).details, /guardian holds this chest’s key/);
  assert.equal(h.calls.grants.length, 0);
  assert.equal(h.game.victory(h.by(e => e.tutorial && e.kind === 'dmon')), true);
  h.game.interact(chest);
  const receipt = h.game.readActivity('dungeon.reward', chest.id);
  assert.ok(receipt.reward.gold > 0);
  assert.deepEqual(routes, [['dungeon.reward', chest.id], ['dungeon.reward', chest.id]]);
  h.game.interact(chest);
  assert.equal(h.calls.grants.length, 1);
  assert.equal(h.game.runActivity('dungeon.takeDye', chest.id, 'other-dye'), false);
  assert.equal(h.game.runActivity('dungeon.takeDye', chest.id, 'ember'), true);
  assert.equal(h.game.runActivity('dungeon.takeDye', chest.id, 'ember'), false);
  assert.deepEqual(h.state.dyes, ['ember']);
});
