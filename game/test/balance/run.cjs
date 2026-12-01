'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const { createHash } = require('node:crypto');
const { scenarios, huntScenarios, defaults, mistakeRates } = require('./scenarios.cjs');
const catalog = require('./catalog.cjs');
const study = require('./study.cjs');
const Progression = require('../../src/progression');

const groups = ['matched', 'accuracy', 'healing', 'roster', 'equipment', 'techniques', 'tactics', 'hunts', 'cutoffs', 'sql', 'earned', 'economy'];
const root = path.resolve(__dirname, '../../..');
const defaultOut = path.join(root, 'work/battle-balance');

function number(value, name, min, max, integer = false) {
  const n = Number(value);
  if (String(value).trim() === '' || !Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw Error('Invalid ' + name + ' (' + min + ' to ' + max + ')');
  }
  return n;
}

function options(argv) {
  const { values } = parseArgs({ args: argv, options: Object.fromEntries(
    ['suite', 'trials', 'seed', 'query-seconds', 'out', 'case', 'policy', 'help'].map(k =>
      [k, { type: k === 'help' ? 'boolean' : 'string' }])) });
  const suite = values.suite || 'matched';
  if (![...groups, 'full', 'replay', 'custom'].includes(suite)) throw Error('Unknown suite ' + suite);
  if (['replay', 'custom'].includes(suite) !== Boolean(values.case)) throw Error('Custom and replay studies require --case=case.json');
  const policy = structuredClone(study.TARGETS);
  if (values.policy) for (const [k,v] of Object.entries(read(values.policy))) {
    if (!Object.hasOwn(policy,k)) throw Error('Unknown grading target ' + k);
    for (const [field,p] of Object.entries(v)) {
      if (!Object.hasOwn(policy[k],field)) throw Error('Unknown grading field ' + field);
      policy[k][field] = number(p,field,0,1);
    }
  }
  for (const target of [policy.routine, policy.challenge]) {
    if (target.minDeath > target.maxDeath) throw Error('Reversed death-rate target');
  }
  return { suite, policy, help: values.help, casePath: values.case,
    trials: values.trials == null ? null : number(values.trials,'trials',1,1000000,true),
    seed: number(values.seed ?? 1729,'seed',1,2147483646,true),
    querySeconds: number(values['query-seconds'] ?? 20,'query seconds',.1,600),
    out: path.resolve(values.out || defaultOut),
  };
}

const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/,''));
function save(out, name, value) {
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, name), temp = file + '.' + process.pid + '.tmp';
  const bytes=JSON.stringify(value)+'\n';
  fs.writeFileSync(temp, bytes);
  fs.renameSync(temp,file);
  return createHash('sha256').update(bytes).digest('hex');
}
function version() {
  const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  const digest=createHash('sha256');
  const sources=fs.readdirSync(__dirname).filter(f=>/\.(cjs|json)$/.test(f)&&!f.endsWith('.test.cjs')).sort();
  for(const f of sources)digest.update(f+'\0').update(fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n')).update('\0');
  return { commit:git('rev-parse','HEAD'), runtimeTree:git('rev-parse','HEAD:game/src'),
    harnessSha256:digest.digest('hex'), runtimeDirty:Boolean(git('status','--porcelain','--','game/src')), node:process.version };
}

function kitInfo(s) {
  return { hp:s.hp, mana:s.mana, stamina:s.stamina, sk:s.sk, attr:s.attr, bandages:s.bandages, tonics:s.tonics,
    equipment:Object.fromEntries(Object.entries(s.eq).filter(([,id])=>id).map(([slot,id])=>{
      const item=s.inv.find(it=>it.id===id);
      if(!item) throw Error('Missing equipped item '+id);
      return [slot,{name:item.name,stats:item.stats}];
    })) };
}

function runner(o) {
  const { runBattle, makeCharacter } = require('./engine.cjs');
  const characters = new Map(), enemies = new Map(catalog.opponents().map(e=>[e.id,e]));
  function build(c) {
    const key=JSON.stringify([c.discipline,c.skill,c.kit,c.variant,c.technique,c.bandages,c.tonics,c.gold,c.gearSeed,c.enchantment]);
    if(!characters.has(key)) characters.set(key,makeCharacter(c));
    return characters.get(key);
  }
  function simulate(c, capture = false, providedCharacter) {
    const enemy=enemies.get(c.opponent);
    if(!enemy) throw Error('Unknown opponent '+c.opponent);
    const character=providedCharacter || build(c), trials=[], pairs=[];
    let wrong=0, mistakes=0, commits=0, replacement=0, totalSecs=0, totalGain=0, gross=0;
    const actions={}, skillGains={}, grades={};
    let sample;
    for(let i=0; i<(o.trials??c.n); i++) {
      const seed=o.seed+i;
      const t=runBattle({...c,character,entity:catalog.entity(c.opponent),querySeconds:o.querySeconds,
        gradeProfiles:o.gradeProfiles,seed,trace:capture&&i===0});
      if(capture&&i===0) {const {state,...record}=t;sample=record;}
      const spentBands=Math.max(0,character.bandages-t.state.bandages);
      const spentTonics=Math.max(0,character.tonics-t.state.tonics);
      replacement+=spentBands*3*enemy.region/5+spentTonics*7*enemy.region;
      gross+=t.gold;totalGain+=t.skillGain;totalSecs+=t.activeSeconds+t.sqlSeconds;
      wrong+=t.wrong;mistakes+=t.mistakes;commits+=t.commits;
      for(const [out,values] of [[actions,t.actionCounts],[grades,t.grades],[skillGains,t.skillGains]]) {
        for(const [key,value] of Object.entries(values)) out[key]=(out[key]??0)+value;
      }
      delete t.state;delete t.events;delete t.loot;
      trials.push(t);pairs.push({seed,status:t.status});
    }
    const stats=study.summarize(trials), target=c.target || 'challenge';
    const queries=stats.queries.mean*stats.n;
    const mean=k=>trials.reduce((n,t)=>n+t[k],0)/stats.n;
    const elapsedAt = seconds => {
      const times=trials.map(t=>t.activeSeconds+t.queries*seconds).sort((a,b)=>a-b);
      return (times[Math.floor((times.length-1)/2)]+times[Math.floor(times.length/2)])/2;
    };
    return { row:{case:c,enemy,gear:kitInfo(character),startTiles:trials[0].openingRange,
      ...stats, wrong, mistakes, commits, actions, grades, skillGains, medianElapsedAt10s:elapsedAt(10), medianElapsedAt40s:elapsedAt(40),
      meanEnemyAttacks:mean('enemyAttacks'), meanEnemyHits:mean('hits'), meanHpRestored:mean('hpRestored'),meanManaSpent:mean('manaSpent'),
      goldPerCombatHour:totalSecs?gross*3600/totalSecs:null,
      netGoldPerStart:(gross-replacement)/stats.n, skillPer100Queries:queries?totalGain*100/queries:null,
      killsPerSkillPoint:totalGain?stats.wins/totalGain:null,
      difficulty:study.gradeDifficulty(stats), balance:study.gradeBalance(stats,o.policy[target]),
      routine:study.gradeBalance(stats,o.policy.routine),challenge:study.gradeBalance(stats,o.policy.challenge)}, pairs, sample };
  }

  function hunts(cases = huntScenarios()) {
    const reports=[];
    for(const c of cases) {
      if(!['town','field'].includes(c.service)) throw Error('Unknown hunt route '+c.service);
      const character=c.character??build(c), enemy=enemies.get(c.opponent), sessions=[];
      let totalSpent=0;
      for(let i=0;i<(o.trials??160);i++) {
        let spent=0;
        const result=study.runHunt({seed:o.seed+i,initialState:character,seconds:7200,betweenSeconds:15,
          run:({state,seed,index,remainingSeconds})=>{
            let travel=0;
            // A modeled round trip to the same-Circle town after five won fights.
            if(index>0&&index%5===0&&c.service==='town') {
              travel=Math.min(60,remainingSeconds);
              if(travel===remainingSeconds) return {status:'timeout',activeSeconds:travel,sqlSeconds:0,queries:0,gold:0,heals:0,damageTaken:0,skillGain:0,state};
              const fee=3*enemy.region;
              if(state.hp<Progression.maxHp(state)&&state.gold>=fee) {
                state.hp=Progression.maxHp(state);state.gold-=fee;spent+=fee;
              }
              if(state.bandages<4&&state.gold>=fee) {state.bandages+=5;state.gold-=fee;spent+=fee;}
            }
            const battle=runBattle({...c,character,state,entity:catalog.entity(c.opponent),seed,
              gradeProfiles:o.gradeProfiles,querySeconds:o.querySeconds,remainingSeconds:remainingSeconds-travel});
            battle.activeSeconds+=travel;
            return battle;
          }});
        sessions.push({...result,spent});totalSpent+=spent;
      }
      const summary=study.summarizeHunts(sessions,o.policy.hunt);
      reports.push({case:c,...summary,serviceGoldPerSession:totalSpent/sessions.length,
        netGoldPerScheduledHour:summary.goldPerScheduledHour-totalSpent/(2*sessions.length),sessions});
    }
    return reports;
  }
  function healing() {
    return [...scenarios('matched')].filter(c=>c.heal==='bandage').map(c=>{
      const n=o.trials??c.n;
      const minimum=Array(n).fill(null), winsByBudget=[];
      for(let budget=0;budget<=4;budget++) {
        const {pairs}=simulate({...c,bandages:budget,n});
        winsByBudget.push(pairs.filter(t=>t.status==='win').length);
        for(let i=0;i<n;i++) if(minimum[i]===null&&pairs[i].status==='win') minimum[i]=budget;
      }
      return {discipline:c.discipline,start:c.start,n,trials:n*5,winsByBudget,
        counts:winsByBudget.map((_,budget)=>minimum.filter(x=>x===budget).length),
        never:minimum.filter(x=>x===null).length};
    });
  }
  return {simulate,hunts,healing};
}

async function main(argv) {
  const o=options(argv);
  if(o.help) {console.log('npm run test:balance -- --suite=matched|full|'+groups.slice(1).join('|')+'|custom|replay [--case=case.json] [--trials=N] [--seed=N] [--query-seconds=20] [--policy=targets.json] [--out=folder]');return;}
  const meta={...version(),gradingVersion:1,seed:o.seed,querySeconds:o.querySeconds,trialOverride:o.trials,policy:o.policy};
  let sqlEvidence;
  if(['full','sql','tactics','replay','custom'].includes(o.suite)) {
    sqlEvidence=await require('./sql-bench.cjs').sqlBench();
    o.gradeProfiles=sqlEvidence.profiles;
  }
  const suite=runner(o);
  if(o.suite==='custom') {
    const input=read(o.casePath);
    const cases=Array.isArray(input)?input:[input];
    if(!cases.length) throw Error('Supply at least one case');
    const rows=[], comparisons=[], hunts=[];
    let baseline;
    const fields=new Set([...Object.keys(defaults),'label','study','target','service','character','variant','technique','tonics','gold','gearSeed','enchantment','startTiles','startSide']);
    for(const inputCase of cases) {
      for(const field of Object.keys(inputCase)) if(!fields.has(field)) throw Error('Unknown case field '+field);
      const c={...defaults,...inputCase};
      if(c.study==='hunt') {
        hunts.push(...suite.hunts([{service:'field',...c}]));
        continue;
      }
      if(c.study && c.study!=='encounter') throw Error('Unknown study '+c.study);
      if(c.target && !['routine','challenge'].includes(c.target)) throw Error('Unknown encounter target '+c.target);
      const {row,pairs}=suite.simulate({...c,n:o.trials??1000},false,c.character);
      if(baseline) comparisons.push({baseline:0,candidate:rows.length,...study.gradeAdvantage(baseline,pairs,o.policy.advantage)});
      else baseline=pairs;
      rows.push(row);
    }
    save(o.out,'custom.json',{meta,rows,comparisons,hunts});
    return;
  }
  if(o.suite==='replay') {
    const input=read(o.casePath), c={...defaults,...input,n:1};
    const {sample,row}=suite.simulate(c,true,input.character);
    save(o.out,'replay.json',{meta,sample,row});return;
  }
  const indexes={};
  for(const group of o.suite==='full'?groups:[o.suite]) {
    const begin=Date.now();
    let data;
    if(group==='cutoffs') data=catalog.cutoffProbes();
    else if(group==='healing') data=suite.healing();
    else if(group==='economy') data=await require('./economy.cjs').economyBench();
    else if(group==='hunts') data=suite.hunts();
    else if(group==='sql') data=sqlEvidence;
    else {
      const rows=[],comparisons=[],samples=[], controls=new Map();
      function add(c,character) {
        const {row,pairs,sample}=suite.simulate(c,group==='matched',character);
        rows.push(row);if(sample)samples.push({case:c,trial:sample});
        // Only compare conditions with the same creature, builds, seeds and time policy.
        const key=[c.opponent,c.discipline,c.skill,c.start,c.heal,c.wrongRate,c.mistake].join('/');
        if(group==='equipment'&&c.variant==null) {
          if(c.kit==='bare'||c.kit==='plate') controls.set(key+'/'+c.kit,pairs);
          if(c.kit!=='bare') {
            const base=c.kit==='enchanted'?'plate':'bare';
            comparisons.push({case:c,baselineKit:base,...study.gradeAdvantage(controls.get(key+'/'+base),pairs,o.policy.advantage)});
          }
        }
        if(group==='matched') {
          const id=[c.discipline,c.start].join('/');
          if(c.heal==='bandage') controls.set(id,pairs);
          else comparisons.push({discipline:c.discipline,start:c.start,comparison:'bandages vs none',
            ...study.gradeAdvantage(pairs,controls.get(id),o.policy.advantage)});
        }
        if(group==='tactics'&&c.skill===70&&c.heal==='bandage'&&!c.technique) {
          if(c.tactics==='stand') controls.set(key,pairs);
          else if(controls.has(key)) comparisons.push({case:c,baselineTactics:'stand',
            ...study.gradeAdvantage(controls.get(key),pairs,o.policy.advantage)});
          const accuracyKey=[c.opponent,c.discipline,c.tactics,'accurate'].join('/');
          if(c.wrongRate===0) controls.set(accuracyKey,pairs);
          if(c.wrongRate===.5 && controls.has(accuracyKey)) comparisons.push({case:c,comparison:'0% vs 50% SQL mistakes',
            ...study.gradeAdvantage(pairs,controls.get(accuracyKey),o.policy.advantage)});
        }
      }
      if(group==='earned') {
        for(const fixture of require('./earned-characters.cjs').earnedCharacters()) for(const wrongRate of mistakeRates) {
          add({...defaults,group,n:256,discipline:fixture.discipline,skill:fixture.character.sk[fixture.discipline],
            kit:'earned',wrongRate,source:fixture.source,label:fixture.label},fixture.character);
        }
      } else for(const c of scenarios(group))add(c);
      data={rows,comparisons,samples};
    }
    const sha256=save(o.out,group+'.json',{meta,data});
    indexes[group]={cases:data.rows?.length??data.length??1,
      trials:data.rows?.reduce((n,r)=>n+r.n,0)??(group==='hunts'?data.reduce((n,h)=>n+h.n,0):
        group==='healing'?data.reduce((n,h)=>n+h.trials,0):undefined),sha256,seconds:(Date.now()-begin)/1000};
    console.log(group,JSON.stringify(indexes[group]),path.join(o.out,group+'.json'));
    if(group==='matched') for(const row of data.rows.slice(0,6)) console.log(
      row.case.discipline,row.case.start,'deaths',row.deaths+'/'+row.n,'heals/win',row.healsOnWins?.mean,'median elapsed',row.elapsedSeconds.p50);
  }
  if(o.suite==='full') {
    save(o.out,'index.json',{meta,groups:indexes});
    require('./report.cjs').report(o.out);
  }
}

if(require.main===module)main(process.argv.slice(2)).catch(err=>{console.error(err.stack);process.exitCode=1;});
module.exports={options,runner,main};
