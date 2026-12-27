'use strict';
const {sourcePath} = require('../source.cjs');
// Each child starts with a fresh module cache, read-only filesystem permissions,
// no child spawning, no shell and one named test. Never patch production on disk.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const faults = [
  ['sql','write exercises','engine', old => ({
    grade:(...args)=>({...old.grade(...args),grade:'correct'})
  })],
  ['gameplay','paused combat','live_combat', old => ({
    advanceRecovery:(state,time,moving)=>old.advanceRecovery(state,time,moving,false)
  })],
  ['simulation','XP is credited','character_levels', old => ({
    apply(actor,event) {
      const result = old.apply(actor,event);
      if (result.ok) result.delta.progression.xp++;
      return result;
    }
  })],
  ['simulation','staged sales','world_transaction', old => ({
    commit:options=>old.commit({...options,write:()=>{}})
  })],
  ['simulation','generated obstacle maps','navigation', () => ({
    create:()=>({route:()=>null})
  })],
  ['livelihood','skiff purchase','boat_cargo', old => ({
    applyTransfer:(actor,world,plan)=>old.applyTransfer(actor,1,plan)
  })],
  ['graphics','character and catch art','fishing_catalog', () => ({
    catchImage:()=> 'art/fishing/missing-control.png'
  })],
  ['world','each dungeon control','dungeons', old => ({
    build(r,f) {
      const map = old.build(r,f);
      return {...map,entities:map.entities.filter(entity=>entity.kind!=='dlever')};
    }
  })],
  ['travel','weather survives','world_weather', () => ({
    at:()=>({kind:'clear'})
  })],
  ['travel','shore and boat fishing','boat_routes', old => ({
    fishableWater:old.inspectCastOpportunity
  })],
  ['travel','surveyed paths','world_services', () => ({
    ferryDestination:routes=>routes[0].to
  })],
  ['travel','changed offers','menu_navigation', old => ({
    create:options=>old.create({...options,scope:()=>({})})
  })],
  ['travel','alert, pursuit','live_combat', old => ({
    awareness:(enemy,time,facts)=>old.awareness(enemy,time,{...facts,visible:true})
  })],
  ['boundaries','single-world imports','character_worlds', old => ({
    normalize:value=>old.normalize(value.v<9 ? {...value,slots:[]} : value)
  })],
  ['boundaries','inventory markup','inventory_presentation', old => ({
    compactList:items=>old.compactList(items.map(item=>({...item,command:null})))
  })],
  ['boundaries','stale sleep','world_calendar', old => ({
    sleepCommit:(calendar,preview)=>old.sleepCommit(calendar,{...preview,before:{...preview.before,elapsedMs:calendar.elapsedMs}})
  })],
  ['world','mountain art','mountain_terrain', old => ({
    fitCrest:(shape,tile,height)=>old.fitCrest(shape,tile,height,()=>null)
  })],
  ['world','a paid cottage','estates', old => ({
    preservePaidEstates(world) {
      old.preservePaidEstates(world);
      world.homes = [];
    }
  })],
  ['boundaries','trade quotes','menu_trade', old => ({
    quote:(context,offers,lines)=>old.quote(context,offers,lines.map(line=>({...line,quantity:1})))
  })]
];

function child(index, inject) {
  assert.ok(process.permission && !process.permission.has('fs.write') && !process.permission.has('child'));
  const [suite,,name,modify] = faults[index];
  if (inject) {
    const file = sourcePath(name);
    const original = require(file);
    require.cache[file].exports = {...original,...modify(original)};
  }
  require('./' + suite + '.test.cjs');
}

function run() {
  const start = Date.now();
  const env = {...process.env,BW_DEEP:'0',NODE_DISABLE_COLORS:'1'};
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_OPTIONS;
  delete env.NODE_V8_COVERAGE;
  for (const [index,[suite,title,name]] of faults.entries()) {
    // A harness error, missing test or already failing baseline cannot count as detection.
    for (const mode of ['clean','inject']) {
      const result = spawnSync(process.execPath, [
        '--permission','--allow-fs-read=*','--test-reporter=tap','--test-name-pattern=^' + title,
        __filename,'--child',String(index),mode
      ], {env,encoding:'utf8',windowsHide:true,timeout:15000});
      if (result.error) throw result.error;
      const inject = mode==='inject';
      const output = result.stdout;
      const line = (inject?'not ok':'ok') + ' 1 - ' + title;
      const valid = result.status===(inject?1:0) && output.split(/\r?\n/).some(row=>row.startsWith(line))
        && /^# tests 1\r?$/m.test(output) && (!inject || output.includes("code: 'ERR_ASSERTION'"));
      if (!valid) throw new Error([suite,title,name,mode,'failed control',output,result.stderr].join('\n'));
    }
    console.log('Rejected',name,'fault in',title);
  }
  console.log(faults.length,'paired controls passed in',Date.now()-start,'ms');
}

if (process.argv[2]==='--child') child(Number(process.argv[3]), process.argv[4]==='inject');
else run();
