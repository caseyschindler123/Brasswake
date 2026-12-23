'use strict';

// Feature owners are complete test files. Art labels, prose and the text of
// other modules are not evidence that a source feature changed.
const assetOwners = {
  fx:'sound music', mu:'music sound', mount:'mounts movement-sprites', skiff:'movement-water world-travel',
  workboats:'movement-water riverboat-fishing', characters:'appearance-materials npc-appearance painted-release',
  human:'appearance-materials movement-sprites', 'human-actions':'movement-sprites appearance-materials',
  'character-poses':'movement-sprites appearance-materials', painted:'painted-release appearance-materials',
  'painted-cuts':'painted-release appearance-materials', 'painted-identities':'painted-release appearance-materials',
  'painted-release':'painted-release appearance-materials', 'painted-two-body':'painted-release appearance-materials',
  paintedgear:'painted-release equipment arming', creatures:'creature-attacks live-combat battle-risk',
  estates:'farm housing-furnishings household-diagonal', farm:'farm household-diagonal',
  cartography:'cartography', fishing:'riverboat-fishing skill-system', taming:'farm living-world',
  architecture:'world-buildings regional-towns', landscape:'living-world landscape-ui world-buildings',
  venues:'venues settlements', landmarks:'world-travel world-buildings', dun:'dungeons', dj:'dungeons'
};
const shared = {
  'game/src/game.js': {
    Combat:'battle-risk live-combat creature-attacks sound',
    resolveF:'battle-risk live-combat creature-attacks sound',
    settleCombatVictory:'battle-risk live-combat creature-attacks sound',
    'HOST.interact':'farm sound living-world',
    'HOST.primeVoice':'sound living-world',
    soundUp:'sound music worlds',
    openCalendarCamp:'worlds living-world farm riverboat-fishing',
    calendarSnapshot:'worlds living-world farm riverboat-fishing',
    refreshCombatStatus:'battle-risk battle-boundaries live-combat',
    finishCombatQuery:'battle-risk live-combat query-feedback'
  },
  'game/src/scene_b.js': {
    nearbySounds:'sound living-world', startleFarmAnimal:'farm sound', creatureRelease:'creature-attacks sound',
    landHit:'battle-risk live-combat creature-attacks sound', FX:'battle-risk live-combat creature-attacks sound',
    draw:'movement-sprites mountain-contact landscape-ui mounts', placePresentation:'living-world sound',
    paintRock:'mountain-contact world-travel', rockFooting:'mountain-contact world-travel',
    revealRock:'mountain-contact world-travel', rockLedges:'mountain-contact world-travel'
  }
};

// Only recognize this repository's two-space module declarations. Any unknown
// scope adds the broad sample. Preserve both sides of a rename or deletion.
function scopes(source) {
  let outer, member;
  return source.split('\n').map(line=>{
    if (/^  \S/.test(line)) {
      outer=/^  (?:(?:async )?function |const )([\w$]+)\b/.exec(line)?.[1];
      member=undefined;
    }
    if (outer==='HOST' && /^    \S/.test(line))
      member=/^    ([\w$]+)\s*[:(]/.exec(line)?.[1];
    return outer==='HOST' && member ? outer+'.'+member : outer;
  });
}

function changedScopes(file,patch,read) {
  const affected=new Set();
  if(!read) return [undefined];
  const sections=patch.split(/(?=^diff --git )/m).filter(s=>s.startsWith('diff --git a/'+file+' b/'+file+'\n'));
  if(sections.length!==1) return [undefined];
  const old=scopes(read('base',file)), next=scopes(read('head',file));
  let a,b;
  for(const line of sections[0].split('\n')){
    const range=/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if(range){a=Number(range[1])-1;b=Number(range[2])-1;continue;}
    if(a===undefined) continue;
    if(line[0]==='-') affected.add(old[a++]);
    if(line[0]==='+') affected.add(next[b++]);
    if(line[0]===' '){a++;b++;}
  }
  return affected.size ? [...affected] : [undefined];
}

function ownership(file,policy,patch,read) {
  const owners=new Set(), scopes=[];
  const add=names=>{for(const name of names?.split(' ')||[]) owners.add(name+'.js');};
  let unknown=false;
  if(file.startsWith('game/src/')){
    const name=file.slice('game/src/'.length);
    for(const group of policy.sources || []) if(group.files.split(' ').includes(name)) add(group.tests);
    if(Object.hasOwn(shared,file)){
      for(const scope of changedScopes(file,patch,read)){
        if(!scope||!Object.hasOwn(shared[file],scope)) {unknown=true;continue;}
        add(shared[file][scope]);
        scopes.push(scope);
      }
    }
  } else if(file.startsWith('game/art/')){
    const folder=file.split('/')[2];
    if(Object.hasOwn(assetOwners,folder))add(assetOwners[folder]);
  } else if(file.startsWith('arttools/music/')) add('music sound');
  return {owners,scopes,unknown:unknown||!owners.size};
}
module.exports={ownership,changedScopes};
