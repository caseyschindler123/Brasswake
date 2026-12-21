'use strict';

const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const Levels = require('../../src/character_levels');
const Match = require('./matchup.cjs');
const Study = require('./study.cjs');

const groups = ['matched', 'accuracy', 'cutoffs', 'hunts'];
const root = path.resolve(__dirname, '../../..');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const git = args => execFileSync('git', args, {cwd:root, encoding:'utf8'}).trim();

function policy(input = {}) {
  assert(input && typeof input === 'object' && !Array.isArray(input), 'Expected a policy object');
  const result = structuredClone(Study.TARGETS);
  for (const [group, settings] of Object.entries(input)) {
    assert(Object.hasOwn(result, group) && settings && typeof settings === 'object' && !Array.isArray(settings), 'Invalid policy group ' + group);
    for (const [key, value] of Object.entries(settings)) {
      assert(Object.hasOwn(result[group], key) && Number.isFinite(value) && value >= 0 && value <= 1, 'Invalid policy target ' + key);
      result[group][key] = value;
    }
    if ('minDeath' in result[group]) assert(result[group].minDeath <= result[group].maxDeath, 'Invalid death interval');
  }
  return result;
}

function named(group) {
  const rows = [];
  for (const discipline of ['swords', 'archery', 'magery']) {
    if (group === 'matched') {
      for (const start of ['contact', 'normal']) for (const heal of ['none', 'bandage']) {
        rows.push({discipline, start, heal, label:[discipline, start, heal].join(' ')});
      }
    } else if (group === 'accuracy') {
      for (const wrongRate of [0,.25,.5,.75,1]) rows.push({discipline, wrongRate, label:discipline + ' mistakes ' + wrongRate});
    } else {
      for (const opponent of ['b101', 'b401']) for (const service of ['field', 'town']) {
        rows.push({study:'hunt', discipline, skill:70, opponent, wrongRate:.1, service,
          tactics:discipline === 'swords' ? 'dodge' : 'kite'});
      }
    }
  }
  return rows;
}

function runCases(inputs, group, options) {
  const rows = [], hunts = [], comparisons = [], huntComparisons=[], controls = new Map(), huntControls=new Map();
  let sample;
  for (const input of inputs) {
    const c = Match.scenario(input);
    if (c.study === 'hunt') {
      assert(group !== 'replay', 'Replay takes one encounter');
      const result=Match.hunt(c,options);
      if(c.pairGroup){
        const baseline=huntControls.get(c.pairGroup);
        if(baseline)huntComparisons.push({baseline:baseline.index,candidate:hunts.length,
          ...Study.pairedHuntNet(baseline.sessions,result.sessions)});
        else huntControls.set(c.pairGroup,{index:hunts.length,sessions:result.sessions});
      }
      hunts.push(result);
      continue;
    }
    const result = Match.encounter(c, options, group === 'replay');
    if (result.sample) sample = result.sample;
    const key = group === 'matched' ? c.discipline + '/' + c.start : group === 'accuracy' ? c.discipline : c.pairGroup??'';
    const baseline = controls.get(key);
    if (baseline) {
      comparisons.push({baseline:baseline.index, candidate:rows.length,
        ...Study.gradeAdvantage(baseline.pairs,result.pairs,options.policy.advantage)});
    } else controls.set(key,{index:rows.length, pairs:result.pairs});
    rows.push(result.row);
  }
  return {rows, comparisons, hunts, huntComparisons, ...(sample ? {sample, row:rows[0]} : {})};
}

function cutoffs() {
  return Levels.table.map(row => {
    const actor = {uid:'cutoff-study', ...Levels.newProgression('warrior')};
    actor.progression.unlockedCap = Math.max(50, Math.ceil(row.level / 5) * 5);
    actor.progression.xp = row.totalXp;
    const at = Levels.view(actor);
    assert(at.ok && at.level === row.level && at.skill.levelCeiling === row.individualSkill, 'Invalid current threshold at ' + row.level);
    let previous = null;
    if (row.level > 1) {
      actor.progression.xp--;
      const before = Levels.view(actor);
      assert(before.ok && before.level === row.level - 1, 'Invalid lower threshold at ' + row.level);
      previous = before.level;
    }
    return {...row, levelOneXpBelow:previous, levelAtThreshold:at.level, individualCapWithoutScroll:at.skill.caps.swords};
  });
}

function report(data) {
  const lines = ['# Battle study', '', 'Source ' + data.meta.commit + ', seed ' + data.meta.seed + ', seconds per SQL submission ' + data.meta.querySeconds + '.', ''];
  const n = value => value == null ? '—' : Number(value.toFixed(2));
  for (const r of data.rows || []) {
    const interval = r.deathInterval;
    lines.push('**' + (r.case.label || r.case.opponent + ' ' + r.case.discipline) + '**',
      '', 'Deaths ' + r.deaths + '/' + r.n + ' (95% interval ' + n(interval.low*100) + '–' + n(interval.high*100) + '%), wins ' + r.wins +
      ', escapes ' + r.escapes + ', timeouts ' + r.timeouts + '. Difficulty ' + r.difficulty.label + ', balance ' + r.balance.label + '.',
      '', 'Median elapsed ' + n(r.elapsedSeconds.p50) + ' s, mean damage ' + n(r.damageTaken.mean) + ', heals per win ' + n(r.healsOnWins?.mean) +
      ', submissions per start ' + n(r.queries.mean) + ', XP per 100 submissions ' + n(r.xpPer100Queries) + ', gold per start ' + n(r.gold.mean) + '.', '');
  }
  for (const p of data.comparisons || []) lines.push('Rows ' + (p.baseline+1) + ' → ' + (p.candidate+1) + ': paired win change ' + n(100*p.change) +
    ' percentage points (95% interval ' + n(100*p.interval.low) + ' to ' + n(100*p.interval.high) + '), ' + p.label + '.', '');
  for (const h of data.hunts || []) lines.push('**' + (h.case.label || h.case.opponent + ' ' + h.case.discipline + ' ' + (h.case.service || 'field')) +
    '** — two-hour survival ' + h.survived + '/' + h.n + ', deaths ' + h.deaths + ', escapes ' + h.escapes + ', timeouts ' + h.timeouts +
    ', 95% interval ' + n(100*h.interval.low) + '–' + n(100*h.interval.high) + '%, mean kills ' + n(h.kills.mean) +
    ', net gold per scheduled hour ' + n(h.netGoldPerScheduledHour) + '.', '');
  for(const p of data.huntComparisons||[])lines.push('Hunts '+(p.baseline+1)+' → '+(p.candidate+1)+
    ': paired net change '+n(p.change)+' g/h (95% interval '+n(p.interval.low)+' to '+n(p.interval.high)+
    '), relative change '+(p.relative===null?'unavailable':n(p.relative*100)+'%')+'.','');
  if (data.cutoffs) lines.push('See cutoffs.json for the ' + data.cutoffs.length + ' current level thresholds.');
  return lines.join('\n');
}

async function main(args) {
  const {values:v} = parseArgs({args, options:Object.fromEntries(['suite','case','out','seed','trials','query-seconds','policy'].map(key=>[key,{type:'string'}]))});
  const group = v.suite || 'matched';
  assert([...groups,'custom','replay','full'].includes(group), 'Unknown suite ' + group);
  const seed = Number(v.seed ?? 1729), querySeconds = Number(v['query-seconds'] ?? 20);
  const trials = v.trials === undefined ? undefined : Number(v.trials);
  assert(Number.isSafeInteger(seed) && seed >= 0 && seed + (trials ?? 1000) <= 2**32, 'Expected a 32-bit seed block');
  assert(Number.isFinite(querySeconds) && querySeconds >= 0, 'Invalid seconds per submission');
  assert(trials === undefined || Number.isSafeInteger(trials) && trials > 0, 'Expected positive integer trials');
  assert(!v.case || ['custom','replay'].includes(group), 'A case file requires custom or replay');
  let cases;
  if (group === 'custom' || group === 'replay') {
    assert(v.case, 'Pass --case=<JSON file>');
    const input = read(v.case);
    cases = Array.isArray(input) ? input : [input];
    assert(cases.length && (group !== 'replay' || cases.length === 1 && (trials ?? 1) === 1), 'Replay needs one case, one trial; custom needs at least one case');
  }
  const options = {seed, querySeconds, trials:group === 'replay' ? 1 : trials, policy:policy(v.policy ? read(v.policy) : {})};
  options.gradeProfiles = await require('./sql-reference.cjs').referenceGrades();
  const meta = {gradeProfiles:options.gradeProfiles, commit:git(['rev-parse','HEAD']), changedSources:git(['status','--porcelain','--','game/src','game/test/balance']),
    gradingVersion:1, seed, querySeconds, trialOverride:options.trials ?? null, policy:options.policy};
  const base = path.join(root,'work','battle-studies');
  if (!v.out) fs.mkdirSync(base,{recursive:true});
  const out = v.out ? path.resolve(v.out) : fs.mkdtempSync(path.join(base,'study-'));
  fs.mkdirSync(out,{recursive:true});
  const reports = [];
  for (const name of group === 'full' ? groups : [group]) {
    const data = name === 'cutoffs' ? {cutoffs:cutoffs()} : runCases(cases || named(name),name,options);
    const result = {meta, ...data};
    const file = path.join(out,name + '.json');
    fs.writeFileSync(file, JSON.stringify(result,null,2)+'\n');
    console.log(name, file);
    reports.push(report(result));
  }
  fs.writeFileSync(path.join(out,'report.md'),reports.join('\n\n'));
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = {policy, runCases, cutoffs, main};
