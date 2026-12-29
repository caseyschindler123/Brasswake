/* Select complete saves at the new progression boundary. */
const ProgressionSnapshots = (() => {
  const ERA = 1;
  const DEVICE_KEY = 'brasswake.acct.v10';
  const CLOUD_DOCUMENT = 'acct-progression-v1';
  const checkpointId = id => typeof id === 'string' && /^[a-z0-9-]{12,100}$/i.test(id);
  const valid = data => !!data && checkpointId(data.id) && typeof data.json === 'string';

  function transition({ local, remote, baseId = null }) {
    if (remote && !valid(remote)) return 'invalid';
    if (local && !valid(local)) return 'invalid';
    if (!remote) return baseId ? 'conflict' : local ? 'upload' : 'empty';
    if (!local) return 'download';
    if (local.id === remote.id) return 'same';
    if (!baseId) return local.json === remote.json ? 'download' : 'conflict';
    if (local.id === baseId) return remote.parent === baseId || remote.lineage?.includes(baseId) ? 'download' : 'conflict';
    if (remote.id === baseId) return 'upload';
    return 'conflict';
  }

  function descendant(local, parent) {
    const lineage = parent ? [parent.id, ...(parent.lineage || [])].filter(checkpointId).slice(0, 32) : [];
    return {...local, parent: parent?.id || null, lineage};
  }

  function accountFrom(raw) {
    if (raw?.v !== 10 || raw.era !== ERA) return null;
    const reset = typeof ProgressionReset === 'undefined' ? require('./progression_reset') : ProgressionReset;
    const result = reset.convert(raw, { targetEra: ERA });
    if(!result.ok)return null;
    const account=result.account;
    const journey = typeof PilgrimageState !== 'undefined' ? PilgrimageState : require('./pilgrimage_state');
    if (!journey.compatible(account)) return null;
    if(typeof CharacterLevels !== 'undefined' &&
        account.worlds.some(world=>world.slots.some(character=>character && !CharacterLevels.view(character).ok))) return null;
    return account;
  }

  // One atomic history record. Never normalize the pre-update bytes in place.
  // Standard backup import remains the only path from these files into play.
  const HISTORY_KEY = DEVICE_KEY+'.before-update';
  function history(storage) {
    const raw=storage.getItem(HISTORY_KEY);
    if (raw===null) return {build:null,copies:[]};
    const record=JSON.parse(raw);
    if (![1,2].includes(record.version) || !/^[a-f0-9]{64}$/.test(record.build) ||
      !Array.isArray(record.copies) || record.copies.length>3 ||
      record.copies.some(c=>!c || !Number.isSafeInteger(c.at) || c.at<0 ||
        typeof c.raw!=='string' || !c.raw.length)) throw Error('Unreadable save history');
    return record;
  }
  function protect(storage, expected, build, at=Date.now()) {
    if (!/^[a-f0-9]{64}$/.test(build)) throw Error('Missing game build identity');
    const current=storage.getItem(DEVICE_KEY);
    if (current!==expected) throw Error('Save changed before backup');
    const prior=history(storage);
    if (prior.version===2 && prior.build===build) return;
    const copies=prior.copies.slice();
    if (prior.build!==build && current && copies[0]?.raw!==current) copies.unshift({at,raw:current});
    // Old bundles require history v1 before their first device write. A v2
    // envelope fences those writers even when the account bytes are unchanged.
    // The account and the portable backup both remain v10, era 1.
    const next=JSON.stringify({version:2,build,copies:copies.slice(0,3)});
    storage.setItem(HISTORY_KEY,next);
    if (storage.getItem(HISTORY_KEY)!==next || storage.getItem(DEVICE_KEY)!==expected)
      throw Error('Unable to confirm the pre-update save');
  }
  return Object.freeze({ ERA, DEVICE_KEY, CLOUD_DOCUMENT, transition, descendant, accountFrom, history, protect });
})();

if (typeof module !== 'undefined') module.exports = ProgressionSnapshots;
