// The account remains v10, era 1. Ownership is checked on ingress and again at commit.
const PilgrimageState = (() => {
  const transactions = typeof WorldTransaction !== 'undefined' ? WorldTransaction : require('./world_transaction');
  const domains = ['campaign', 'competition', 'expeditions'];
  const record = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function valid(value, worldId, uid = null) {
    return value === undefined || (record(value) && value.v === 1 &&
      value.worldId === worldId && value.uid === uid && Number.isSafeInteger(value.rev) &&
      value.rev >= 0 && value.rev < Number.MAX_SAFE_INTEGER && domains.every(key => record(value[key]) && value[key].v===1));
  }
  function compatible(account) {
    return account.worlds.every((w, i) => {
      if (!valid(w.pilgrimage, i)) return false;
      const owners = new Set();
      return w.slots.every(s => {
        if (!s) return true;
        const {expeditions,competition,campaign}=s.pilgrimage || {};
        if (owners.has(s.uid) || !valid(s.pilgrimage, i, s.uid) ||
            (expeditions?.owner && expeditions.owner!==s.uid) ||
            (campaign?.owner && campaign.owner!==s.uid) ||
            (campaign?.worldId!=null && campaign.worldId!==i) ||
            (competition?.draw && competition.draw.entrantId!==s.uid)) return false;
        if (competition) {
          const marks=competition.marks || {}, slips=campaign.slips || {};
          if (competition.latest && competition.latest.entrantId!==s.uid) return false;
          if (Object.keys(marks).some(key=>!(/^[1-7]$/).test(key))) return false;
          let missing=false;
          for (let r=1;r<=8;r++) {
            const event=r===8?competition.title:marks[r];
            const slip=slips[r===8?'M-19':'M-'+String(r+8).padStart(2,'0')];
            if (!event && !slip) {missing=true;continue;}
            if (missing || !event || !slip || event.entrantId!==s.uid || event.region!==r ||
                event.outcome!=='win' || event.round!==2 || !event.id || event.id!==slip.eventId ||
                event.day!==slip.day) return false;
          }
        }
        owners.add(s.uid);
        return !s.pilgrimage || !!w.pilgrimage;
      });
    });
  }

  function initialize(target, worldId, rules, personal) {
    const prior = target.pilgrimage;
    const uid = personal ? target.uid : null;
    if (!valid(prior, worldId, uid) || (personal && !uid)) throw Error('Incompatible pilgrimage record');
    const next = {v:1, worldId, uid, rev:prior?.rev ?? 0};
    for (const domain of domains) {
      const normalize = personal ? rules[domain].normalize : rules[domain].normalizeWorld;
      next[domain] = normalize(prior?.[domain], prior ? undefined : target, worldId);
    }
    if (!valid(next,worldId,uid)) throw Error('Invalid pilgrimage state');
    if (personal && !prior && target.djb) {
      rules.competition.applyLegacyRefund(next.competition, target);
      target.djb = null;
    }
    target.pilgrimage = next;
    return next;
  }
  function migrate(account, rules) {
    if (account.v !== 10 || account.era !== 1 || !compatible(account)) throw Error('Incompatible account');
    account.worlds.forEach((world, i) => {
      initialize(world, i, rules, false);
      for (const slot of world.slots) if (slot) initialize(slot, i, rules, true);
    });
    return account;
  }
  function owner(account, actor) {
    const index = account.world, world = account.worlds[index], slot = world.cur;
    if (!actor?.uid || world.slots[slot]?.uid !== actor.uid ||
        !actor.pilgrimage || !world.pilgrimage || actor.pilgrimage.uid !== actor.uid ||
        actor.pilgrimage.worldId !== index || world.pilgrimage.worldId !== index) return null;
    return {account, world, actor, index, slot, uid:actor.uid, main:world.main,
      personalRev:actor.pilgrimage.rev, sharedRev:world.pilgrimage.rev};
  }
  function prepare(account, actor, event, terms = {}) {
    const current = owner(account, actor);
    return current && event ? transactions.prepare(current, terms, event) : null;
  }
  // Outside the staged operation no saved references are replaced. A rejected or
  // stale operation leaves both the live scene and the retry ticket untouched.
  function commit({ticket, current, project, stage, write, installed, now}) {
    if (!ticket) return {ok:false,reason:'stale'};
    const {account,world,actor,index,slot,uid} = ticket.owner;
    const check = () => {
      const live = current();
      return live && owner(live.account,live.actor) || {};
    };
    let active, rev, at, effect;
    return transactions.commit({
      ticket, owner:check,
      draft() {
        active = project(actor);
        rev = account.rev + 1;
        at = now();
        const slots = world.slots.slice();
        slots[slot] = active;
        return structuredClone({...world, slots});
      },
      stage(draft) {
        const player = draft.slots[slot];
        const outcome = stage({world:draft, player, personal:player.pilgrimage, shared:draft.pilgrimage}, ticket);
        if (!outcome?.ok || draft.cur !== slot || player.uid !== uid ||
            !player.pilgrimage || !draft.pilgrimage || !valid(player.pilgrimage,index,uid) ||
            !valid(draft.pilgrimage,index)) return false;
        player.pilgrimage.rev++;
        draft.pilgrimage.rev++;
        player.rev = (active.rev || 0) + 1;
        player.at = at;
        effect = outcome;
        return true;
      },
      write(draft) {
        const worlds = account.worlds.slice();
        worlds[index] = draft;
        write(JSON.stringify({...account,worlds,rev,at}));
      },
      install(draft) {
        // Preserve scene, menu, inventory and clock object identity where possible.
        const apply = (target,before,after) => {
          for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
            if (JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
            if (Object.hasOwn(after,key)) target[key] = after[key];
            else delete target[key];
          }
        };
        apply(actor,active,draft.slots[slot]);
        apply(world,world,draft);
        account.rev = rev;
        account.at = at;
        installed?.(effect);
      }
    });
  }
  return {valid, compatible, migrate, initialize, prepare, commit};
})();
if (typeof module !== 'undefined') module.exports = PilgrimageState;
