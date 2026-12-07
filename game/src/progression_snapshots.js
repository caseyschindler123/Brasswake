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
    if(typeof CharacterLevels !== 'undefined' &&
        account.worlds.some(world=>world.slots.some(character=>character && !CharacterLevels.view(character).ok))) return null;
    return account;
  }

  return Object.freeze({ ERA, DEVICE_KEY, CLOUD_DOCUMENT, transition, descendant, accountFrom });
})();

if (typeof module !== 'undefined') module.exports = ProgressionSnapshots;
