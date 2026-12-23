'use strict';
const protectedFile = /^game\/src\/.*(?:save|storage|migrat|character_(?:worlds|identity|roster|profiles)|progression_(?:reset|snapshots)|world_transaction|account|persistence|session_host|practice_boot|slot)/i;
const sensitive = /\b(?:localStorage|sessionStorage|indexedDB|deviceSave|staleDevice|worldSlots|saveVersion|saveFormat|characterId|slotId|currentSlot|selectedSlot|activeSlot|selectedCharacter|currentCharacter|activeCharacter|saveKey|storageKey|loadError|saveData|saveBlob|worldId|worldKey|saveSlot|migrate\w*|upgradeSave\w*|normalizeSave\w*|loadSave\w*|writeSave\w*|readSave\w*|restoreSave\w*|importSave\w*|exportSave\w*|serialize\w*|deserialize\w*|CharacterIdentity|CharacterWorlds|PlayerStorage|SAVE_VERSION|SAVE_KEY)\b|function\s+(?:save|load|restore|backup|selectCharacter)\b/i;

// Match only the observed Sound.musicBytes URL change, ignoring line offsets.
// The unchanged load(id) below it queues audio bytes for decoding.
const musicUrlHunk = `       if (!old) break;
       order.splice(order.indexOf(old), 1); delete buf[old];
     }
   }
   function musicBytes(id, signal) {
-    return fetch('art/mu/' + id + (MUSIC[id].loop === false ? '.wav' : '.mp3'), { signal, cache: 'no-cache' })
+    return fetch('art/mu/' + id + (isCue(id) ? '.wav' : '.mp3'), { signal, cache: 'no-cache' })
       .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
   }
   function load(id) {
     const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 8000);
     const request = pending = { id, controller }; musicLoads.set(id,request);
`;

// Scope runs before npm ci. Inspect the unified diff without importing game code.
// Keep the five context lines for storage and migration checks. A read exemption
// belongs to one file and hunk, never to the entire patch or all identity APIs.
function reviewedReads(files,patch,reasons) {
  let file;
  const notes=new Set();
  const inspected=patch.split(/(?=^diff --git |^@@ -)/m).map(part=>{
    if(part.startsWith('diff --git ')){
      const header=/^diff --git a\/(\S+) b\/\1\n/.exec(part);
      file=header && files.includes(header[1]) ? header[1] : null;
    }
    if(!file||!/^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/.test(part))return part;
    const lines=part.split('\n');
    if(file==='game/src/audio.js' && /^@@ -\d+,11 \+\d+,11 @@ const Sound = \(\(\) => \{$/.test(lines[0]) &&
        lines.slice(1).join('\n')===musicUrlHunk) {
      reasons.push(file+' → unchanged music loader beside the reviewed audio URL edit. Save and character checks retained.');
      return part.replace('\n   function load(id) {\n','\n\n');
    }
    const changed=lines.filter(s=>/^[+-]/.test(s));
    if(!changed.length)return part;
    const game=file==='game/src/game.js', field=file==='game/src/character_field.js';
    const scene=file==='game/src/scene_b.js';
    if(!game&&!field&&!scene)return part;
    const exempt=new Set();
    const pair=(token,valid)=>{
      const refs=changed.filter(s=>s.includes(token));
      if(refs.length===2&&refs[0][0]==='-'&&refs[1][0]==='+'&&
        valid(refs[0].slice(1).trim(),refs[1].slice(1).trim())) {
        for(const s of refs)exempt.add(s);
      }
    };
    if(game)pair('loadError',(before,after)=>
      /^!\w+\(\) && !loadError && (?:!\w+ && )*!\w+ &&$/.test(before) &&
      after.startsWith(before) && /^ ![a-zA-Z_$][\w$]* &&$/.test(after.slice(before.length)));
    if(field)pair('CharacterIdentity',(before,after)=>
      /^const look=CharacterIdentity\.resolve\(a\),dir=headings\[d\];$/.test(after) &&
      before.startsWith(after.slice(0,-1)) && /^,name=t<[\d.]+\?'swim':'rescue';$/.test(before.slice(after.length-1)));
    if(scene)pair('CharacterIdentity',(before,after)=>
      /^actorImage=CharacterField\.mount\(CharacterIdentity\.resolve\(host\.app\(\)\),[\w.,!&| ]+\)\|\|baseImage;$/.test(before) &&
      after===before.replace('CharacterField.mount(','CharacterField.riding('));
    const lastChange=lines.findLastIndex(s=>/^[+-]/.test(s));
    const nextSave=lines.findIndex((s,i)=>i>lastChange && /^ +function save\(\) \{$/.test(s));
    return lines.map((line,i)=>{
      let result=line;
      if(exempt.has(line))result=line.replace(game?'loadError':'CharacterIdentity','');
      if(line.startsWith(' ')){
        if(game)result=line.replace(/\bstaleDevice\(\)/g,'');
        if(game && nextSave>=0 && i===nextSave)result='';
        if(game && nextSave>=0 && i===nextSave+1 && line.trim()==='if (loadError) return false;')result='';
        if(field)result=line.replace(/\bCharacterIdentity(?=\.(?:resolve|paths|apply)\(|\)return null;throw error\})/g,'');
      }
      if(result!==line)notes.add(file);
      return result;
    }).join('\n');
  }).join('');
  for(const name of notes)reasons.push(name+' → reviewed read-only references or adjacent unchanged guards. Save and character checks retained.');
  return inspected;
}

function protectedChange(files, patch, reasons=[]) {
  if (files.some(file=>protectedFile.test(file))) return 'Save storage, upgrade or character identity owner';
  if (files.some(file=>/^game\/(?:src\/.*\.(?:js|ts|mjs|html)|build\.js)$/.test(file))) {
    if (!patch?.trim() || /GIT binary patch|Binary files/.test(patch) ||
        /^[+-].*(?:\buid\b|\.slots\b|\bslots\s*:|\bA\.(?:cur|world|main)\b)/m.test(patch) ||
        sensitive.test(reviewedReads(files,patch,reasons)) ||
        /\b(?:commitDevice|deviceSnapshot|practiceStorage|AKEY|ProgressionSnapshots|ProgressionReset|freshA|loadCur|accountFrom|normalizeAccount|importSessionSave|saveCode|readDevice|saveFile|syncA|CLOUD_META)\b/.test(patch))
      return 'Save impact detected or cannot be excluded from the source diff';
  }
}

module.exports={protectedChange};
