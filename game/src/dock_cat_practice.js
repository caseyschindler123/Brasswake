/* Quay practice is saved with the active character. The host owns eligibility and lesson credit. */
const DockCatPractice = (() => {
  const food = 'food:fish';
  const plate = 'weathered-quay';
  function current(actor, worldId, entity) {
    if (entity?.kind !== 'fieldcat' || entity.species !== 'a11' || entity.r !== 1) return null;
    const saved = actor.dockCatPractice;
    const local = saved?.owner === actor.uid && saved.worldId === worldId;
    if (local && saved.done) return null;
    return local ? saved : {owner:actor.uid, worldId, step:0, rev:0, epoch:0, tamed:0, patience:100};
  }
  function request(actor, worldId, page) {
    const state = current(actor, worldId, page.entity);
    if (!state) return null;
    const {step, rev, epoch} = state;
    return {op:'offer', practice:true, page, key:food, plate, life:page.entity.life,
      epoch, rev, step, circle:1, variant:step, label:'Practise with the Dock Cat'};
  }
  function same(actor, worldId, req) {
    const live = request(actor, worldId, req.page);
    return live && req.practice && ['life','epoch','rev','step','key'].every(key => live[key] === req[key]);
  }
  function view(actor, worldId, page, animal) {
    const state = current(actor, worldId, page.entity);
    return state && {...state, animal, plate, own:!!state.step, attempt:!!state.step};
  }
  function resolve(actor, worldId, req, quality, advance) {
    if (!same(actor, worldId, req)) return null;
    const before = current(actor, worldId, req.page.entity);
    const bars = {...advance(before, quality, 0), plate};
    const done = bars.tamed === 100;
    const spooked = bars.patience === 0;
    const state = {...before, ...bars, rev:before.rev + 1, step:before.step + 1, done};
    actor.dockCatPractice = spooked ? {...state, step:0, tamed:0, patience:100, epoch:state.epoch + 1} : state;
    return {practice:done, spooked, bars,
      next:done || spooked ? null : request(actor, worldId, req.page),
      message:done ? 'The Dock Cat trusts you. Taming lesson complete.' :
        spooked ? 'Give the cat a moment, then try again.' :
        quality >= .7 ? 'The Dock Cat is growing calmer around you.' : 'The cat is startled. Try Soothe before your next answer.'};
  }
  function soothe(actor, worldId, req) {
    if (!same(actor, worldId, req)) return false;
    const state = current(actor, worldId, req.page.entity);
    if (!state.step || state.patience >= 100 || state.soothedAt === state.step) return false;
    actor.dockCatPractice = {...state, patience:Math.min(100, state.patience + 30),
      rev:state.rev + 1, soothedAt:state.step};
    return true;
  }
  function canSoothe(state) {
    return Boolean(state?.step && state.patience < 100 && state.step !== state.soothedAt);
  }
  return {request,same,view,resolve,soothe,canSoothe};
})();
if (typeof module !== 'undefined') module.exports = DockCatPractice;
