'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {createHash}=require('node:crypto');

const names={swords:'Warrior',archery:'Archer',magery:'Mage',fencing:'Fencer'};
const fmt=(n,d=1)=>Number.isFinite(n)?n.toFixed(d):'—';
const pct=n=>Number.isFinite(n)?fmt(100*n)+'%':'—';
const duration=n=>Number.isFinite(n)?Math.floor(Math.round(n)/60)+'m '+String(Math.round(n)%60).padStart(2,'0')+'s':'—';
const cell=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ');
function table(headers,rows) {
  return ['| '+headers.join(' | ')+' |','| '+headers.map(()=> '---').join(' | ')+' |',
    ...rows.map(row=>'| '+row.map(cell).join(' | ')+' |'),''].join('\n');
}
function report(out) {
  const read=name=>JSON.parse(fs.readFileSync(path.join(out,name+'.json'),'utf8'));
  const index=read('index'), {meta,groups}=index;
  const group=k=>{
    const bytes=fs.readFileSync(path.join(out,k+'.json'));
    if(groups[k].sha256 && createHash('sha256').update(bytes).digest('hex')!==groups[k].sha256)
      throw Error('Study group changed since the full run: '+k);
    return JSON.parse(bytes).data;
  };
  const matched=group('matched'), roster=group('roster').rows, hunts=group('hunts');
  const text=[
    '# Brasswake battle study','',
    'Source commit `'+meta.commit+'`. Starting seed '+meta.seed+'. SQL time assumption '+meta.querySeconds+' s per submission. Each opponent starts fresh. Elapsed time includes active world time and modeled SQL time.','',
    '## Matched Road Bandit fights','',
    'Primary skill 40, common weapon and one leather body piece. The archer uses a physical specialist fixture. Fighters stand their ground and act when ready. Healing builds use up to four bandages at half HP. Each SQL action independently has a 50% chance of committing a fully wrong answer.','',
    table(['Build','Start (tiles)','Bandages available','Deaths / starts','Death rate (95% interval)','HP lost, median','Heals per win, mean / P90','Queries, median','Elapsed, median / P90','Difficulty','Challenge target'],matched.rows.map(r=>[
      names[r.case.discipline],r.case.start+' ('+r.startTiles+')',r.case.heal==='none'?0:r.gear.bandages,
      r.deaths+' / '+r.n,pct(r.deathRate)+' ('+pct(r.deathInterval.low)+'–'+pct(r.deathInterval.high)+')',
      fmt(r.damageTaken.p50),fmt(r.healsOnWins?.mean,2)+' / '+fmt(r.healsOnWins?.p90),fmt(r.queries.p50),
      duration(r.elapsedSeconds.p50)+' / '+duration(r.elapsedSeconds.p90),r.difficulty.label,r.balance.label])),
    'Elapsed-time sensitivity for the six healing rows uses the same simulated actions. Human SQL entry times have not been measured.','',
    table(['Build','Start','Active, median','Median at 10 s/query','Median at '+meta.querySeconds+' s/query','Median at 40 s/query'],matched.rows.filter(r=>r.case.heal==='bandage').map(r=>[
      names[r.case.discipline],r.case.start,fmt(r.activeSeconds.p50)+' s',duration(r.medianElapsedAt10s),duration(r.elapsedSeconds.p50),duration(r.medianElapsedAt40s)])),
    '## Two-hour hunts','',
    'Primary skill 70, basic attacks, leather, 10% fully wrong SQL, four starting bandages. Each victory carries the actual remaining resources and skills into a fresh encounter. Travel to the next spawn takes a modeled 15 seconds. Field runs have only starting supplies. Town runs take a modeled one-minute detour after each five kills, buy full healing and a pack of five bandages when needed and affordable. The party stops at death or escape. These are fixed hunting routes with an available fresh target.','',
    table(['Build','Creature','Tactic','Route','Finished / starts','Two-hour survival (95% interval)','Deaths / escapes / timeouts','Median kills','Median heals in fights','Net gold / scheduled hour','Survival target'],hunts.map(h=>[
      names[h.case.discipline],roster.find(r=>r.case.opponent===h.case.opponent).enemy.name,h.case.tactics,h.case.service,h.survived+' / '+h.n,pct(h.survivalRate)+' ('+pct(h.interval.low)+'–'+pct(h.interval.high)+')',
      [h.deaths,h.escapes,h.timeouts].join(' / '),fmt(h.kills.p50),fmt(h.heals.p50),fmt(h.netGoldPerScheduledHour),h.label])),
    '## Skill and reward examples','',
    'Below are basic warrior attacks on ordinary surface creatures at the study’s entry skill for that Circle, 50% wrong SQL and the normal opening. Skill includes fractional primary credit. Gold is credited coin per started fight. Net coin deducts the local replacement value of consumed bandages or draughts.','',
    table(['Creature','Skill / ceiling','Wins / starts','Gold / start','Net coin / start','Primary skill / 100 queries','Incoming hits / start','Mean HP lost'],roster.filter(r=>['b101','b104','b401','b803'].includes(r.case.opponent)&&r.case.discipline==='swords'&&r.case.wrongRate===.5).map(r=>[
      r.enemy.name,r.case.skill+' / '+r.enemy.ceiling,r.wins+' / '+r.n,fmt(r.gold.mean),fmt(r.netGoldPerStart),fmt(r.skillPer100Queries,3),fmt(r.meanEnemyHits),fmt(r.damageTaken.mean)])),
    '## Interpreting grades','',
    'Difficulty is observed death risk for a specified build and policy. Bands are routine up to 1%, guarded up to 5%, dangerous up to 25%, severe up to 50%, and deadly above 50%. Each JSON row gives the range of bands supported by its interval. Timeouts widen that range. Escapes are recorded separately.','',
    'Balance compares the estimated risk to a stated design target. This run used routine death risk '+pct(meta.policy.routine.minDeath)+'–'+pct(meta.policy.routine.maxDeath)+', challenge '+pct(meta.policy.challenge.minDeath)+'–'+pct(meta.policy.challenge.maxDeath)+', two-hour survival at least '+pct(meta.policy.hunt.minSurvival)+', and a paired improvement of '+pct(meta.policy.advantage.minGain)+' in win rate. A confidence interval that crosses a target boundary earns “uncertain.” Targets are editable study assumptions. Review the clear rate and rewards beside each grade.','',
    '## Coverage and replay','',
    table(['Family','Cases','Independent starts or sessions per family'],Object.entries(groups).map(([k,v])=>[k,v.cases,v.trials??'rule probes'])),
    'Each family’s JSON contains its source and settings. Combat rows include the equipped stats, SQL submissions, action counts, per-skill credit, incoming hits, healing, and duration distributions. Matched rows also have first-seed event traces. The roster is a screening pass. Raise the trial count on candidates before tuning.','',
    'Read [the full roster table](Roster.md).','',
  ];
  if(groups.accuracy) {
    const rows=group('accuracy').rows;
    text.push('## Road Bandit death risk by SQL mistake rate','',
      'Skill 40, normal range, standing, up to four bandages. Each column shows the share of starts ending in death.','',
      table(['Build','Trials per rate','0% wrong','25% wrong','50% wrong','75% wrong','100% wrong'],
        ['swords','archery','magery'].map(id=>{
          const series=rows.filter(r=>r.case.discipline===id).sort((a,b)=>a.case.wrongRate-b.case.wrongRate);
          return [names[id],series[0].n,...series.map(r=>pct(r.deathRate))];
        })));
  }
  if(groups.healing) {
    const budgets=group('healing');
    text.push('## Minimum successful bandage allowance','',
      'For each seed, replay the same half-health policy with budgets 0 through 4. These are the smallest tested allowances producing a win. The final column counts seeds that lost with every budget.','',
      table(['Build','Start','0','1','2','3','4','No winning budget'],budgets.map(b=>[names[b.discipline],b.start,...b.counts,b.never])));
  }
  fs.writeFileSync(path.join(out,'Report.md'),text.join('\n')+'\n');
  const rosterText=['# Creature battle results','',
    'Entry skill by Circle, basic-action opening distance, standing, four bandages, and the configured SQL clock. All five mistake rates and four disciplines appear below. Small cells carry wide intervals.','',
    table(['Creature ID','Build','Skill / ceiling','Wrong rate','Deaths / starts','Timeouts','Grade (interval bands)','HP lost, median','Bandages / win','Elapsed, median','Gold / start','Primary skill / 100 queries'],roster.map(r=>[
      r.case.opponent,names[r.case.discipline]||r.case.discipline,r.case.skill+' / '+r.enemy.ceiling,pct(r.case.wrongRate),r.deaths+' / '+r.n,r.timeouts,r.difficulty.label+' ('+r.difficulty.low+'–'+r.difficulty.high+')',
      fmt(r.damageTaken.p50),fmt(r.healsOnWins?.mean,2),duration(r.elapsedSeconds.p50),fmt(r.gold.mean),fmt(r.skillPer100Queries,3)]))];
  fs.writeFileSync(path.join(out,'Roster.md'),rosterText.join('\n'));
}
if(require.main===module)report(path.resolve(process.argv[2]||'work/battle-balance'));
module.exports={report};
