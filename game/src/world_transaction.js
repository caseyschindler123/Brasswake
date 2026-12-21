const WorldTransaction = (() => {
  function prepare(owner, terms, outcomeId) {
    return { owner: { ...owner }, terms: structuredClone(terms), outcomeId };
  }
  function current(ticket, owner) {
    return Object.keys(ticket.owner).every(key => Object.is(ticket.owner[key], owner[key]));
  }
  // Stage against a disposable copy. Install only after the durable write succeeds.
  function commit({ ticket, owner, draft, stage, write, install }) {
    if (!current(ticket, owner())) return { ok: false, reason: 'stale' };
    const candidate = draft();
    if (stage(candidate, ticket) === false) return { ok: false, reason: 'rejected' };
    if (!current(ticket, owner())) return { ok: false, reason: 'stale' };
    try { write(candidate); }
    catch (_) { return { ok: false, reason: 'write' }; }
    install(candidate);
    return { ok: true };
  }
  return { prepare, current, commit };
})();
if (typeof module !== 'undefined') module.exports = WorldTransaction;
