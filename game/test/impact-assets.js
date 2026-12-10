const manifest = 'arttools/packed_manifest.json';

// A normal re-pack records the new SHA and byte length of the image. A change
// to the inventory, dimensions, order, or any other field remains unclassified.
function repackedPaths(beforeText, afterText, changes) {
  const before=JSON.parse(beforeText), after=JSON.parse(afterText);
  if (!Array.isArray(before) || !Array.isArray(after) || !before.length || before.length!==after.length) return [];
  const modified = new Set(changes.filter(c=>c.status==='M').map(c=>c.file));
  const ids = new Set(), changed = [];
  for (let i=0;i<after.length;i++) {
    const old=before[i], next=after[i];
    if (!old || !next || typeof next.path!=='string' || next.path!==old.path || ids.has(next.path)) return [];
    ids.add(next.path);
    if (JSON.stringify(old)===JSON.stringify(next)) continue;
    const file='game/'+next.path;
    if (!modified.has(file) || !Number.isSafeInteger(next.size) || next.size<=0 ||
        !/^[a-f0-9]{64}$/.test(next.sha256) || next.sha256===old.sha256 ||
        JSON.stringify({...next,size:old.size,sha256:old.sha256}) !== JSON.stringify(old)) return [];
    changed.push(file);
  }
  return changed.sort();
}
function checkManifest(changes,readBefore,readAfter) {
  const entry=changes.find(change=>change.file===manifest);
  if (entry?.status==='M') {
    // The conservative route covers an absent or malformed archive.
    try { entry.repacked=repackedPaths(readBefore(manifest),readAfter(manifest),changes); }
    catch { entry.repacked=[]; }
  }
  return changes;
}
module.exports={manifest,repackedPaths,checkManifest};
