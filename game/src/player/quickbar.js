/* Per-character references only. Inventory and combat retain all authority to use them. */
const Quickbar = (() => {
  const size = 8;
  const skills = Object.freeze({ hide: 'hiding', snoop: 'snooping', steal: 'stealing', tame: 'taming', brace: 'parrying' });
  const validSlot = index => Number.isInteger(index) && index >= 0 && index < size;
  const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 240 && !/[\u0000-\u001f]/.test(id);
  function valid(ref) {
    if (!ref) return false;
    if (ref.kind === 'weapon' && Number.isSafeInteger(ref.id)) return true;
    if (!validId(ref.id)) return false;
    if (ref.kind === 'skill') return Object.hasOwn(skills, ref.id);
    if (ref.kind === 'item') return /^(?:bandages|tonics|gscr|(?:food|farm|catch)\/.+)$/.test(ref.id);
    if (ref.kind === 'action') return !ref.id.startsWith('basic.');
    return ref.kind === 'weapon';
  }

  const same = (a,b) => a?.kind === b?.kind && a?.id === b?.id;
  const copy = ref => ref && {kind:ref.kind,id:ref.id};
  function normalize(s) {
    const old = s.quickbar;
    const slots = Array(size).fill(null);
    let conflict = false;
    if (old != null) {
      if (old.v !== 1 || !Array.isArray(old.slots) || old.slots.length !== size) return null;
      for (const [index,ref] of old.slots.entries()) {
        if (!ref || !valid(ref) || slots.some(other => same(other,ref))) continue;
        slots[index] = copy(ref);
      }
      conflict = old.conflict === true;
    } else {
      const legacy = s.techniques;
      for (let i = 0; i < 4; i++) {
        const id = legacy?.equipped?.[i];
        const ref = {kind:'action',id};
        if (valid(ref) && legacy?.learned?.[id] === true && !slots.some(other => same(other,ref))) slots[i] = ref;
      }
      const hide = s.hideSlot;
      if (validSlot(hide) && hide < 4) {
        if (slots[hide]) conflict = true;
        else slots[hide] = {kind:'skill',id:'hide'};
      }
      slots[4] = {kind:'item',id:legacy?.supply === 'draught' ? 'tonics' : 'bandages'};
    }
    return s.quickbar = {v:1, slots, ...(conflict ? {conflict:true} : {})};
  }

  const slots = s => s?.quickbar?.v === 1 && Array.isArray(s.quickbar.slots) && s.quickbar.slots.length === size
    ? s.quickbar.slots : null;
  const bound = (s,kind,id) => !!slots(s)?.some(ref => same(ref,{kind,id}));
  function change(s,index,ref,offered) {
    const current = slots(s);
    if (!validSlot(index) || !current) return false;
    if (ref !== null && (!valid(ref) || !offered?.(ref))) return false;
    const previous = ref && current.findIndex(other => same(other,ref));
    if (previous !== null && previous >= 0) current[previous] = current[index];
    current[index] = copy(ref);
    if (ref?.kind === 'skill' && ref.id === 'hide') delete s.quickbar.conflict;
    return true;
  }

  // Dragging a missing instance may move its reference but can never create one.
  function swap(s,from,to) {
    const current = slots(s);
    if (!current || !validSlot(from) || !validSlot(to) || !current[from]) return false;
    [current[to], current[from]] = [current[from], current[to]];
    return true;
  }

  function lock() {
    let actor, active, until = 0;
    function locked(s,inCombat,now) {
      if (actor !== s || (!active && inCombat) || now >= until) until = 0;
      actor = s;
      active = inCombat;
      return !until;
    }
    const set = (s,inCombat,now,value) => {
      locked(s,inCombat,now);
      until = value ? 0 : now + 60000;
    };
    return {locked,set};
  }
  return Object.freeze({size,skills,validSlot,valid,same,normalize,slots,bound,change,swap,lock});
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Quickbar;
