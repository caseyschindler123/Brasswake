/* Plans the one-time roster reset from a serialized account snapshot. */
const ProgressionReset = (() => {
  const version = 1, accountVersion = 10, era = 1;
  const worlds = typeof CharacterWorlds === 'undefined' ? require('./character_worlds') : CharacterWorlds;
  const learning = typeof Learning === 'undefined' ? require('./learning') : Learning;
  const { CMDS, CONTRACTS } = typeof Content === 'undefined' ? require('./quests') : Content;
  const flatWorldFields = new Set([
    'cur', 'main', 'slots', 'homes', 'codex', 'paid', 'djp', 'cmds', 'learning', 'calendar',
    'atlas', 'wv', 'landmarkSurvey', 'adventurers', 'estateVersion', 'householdRecovery', 'farm',
  ]);
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const revision = value => Number.isSafeInteger(value) && value >= 0;
  const uid = value => typeof value === 'string' && value.length > 0;
  const legacy = value => [6, 7, 8, 9].includes(value);
  const reject = (reason, field) => ({ ok: false, version, reason, field });

  // Accept frozen data and the nonenumerable active-world facade. Copy only
  // serialized data properties, without invoking getters or toJSON hooks.
  function copySnapshot(value, ancestors = new Set()) {
    if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return value;
    if (typeof value !== 'object' || ancestors.has(value)) throw new TypeError('Expected an account snapshot');
    const array = Array.isArray(value), keys = Object.keys(value);
    if (array && keys.length !== value.length) throw new TypeError('Expected a dense array');
    const prototype = Object.getPrototypeOf(value);
    if (!array && prototype && Object.getPrototypeOf(prototype) !== null) {
      throw new TypeError('Expected an account record');
    }
    ancestors.add(value);
    const read = key => {
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (!field?.enumerable || !Object.hasOwn(field, 'value')) throw new TypeError('Expected a data property');
      return copySnapshot(field.value, ancestors);
    };
    const copy = array
      ? Array.from({ length: value.length }, (_, index) => read(index))
      : Object.fromEntries(keys.map(key => [key, read(key)]));
    ancestors.delete(value);
    return copy;
  }

  function worldProblem(world, account, field) {
    if (!record(world) || !Array.isArray(world.slots) || world.slots.length !== worlds.slots) return field + '.slots';
    for (const key of ['cur', 'main']) if (world[key] !== undefined) {
      const index = world[key];
      if (!Number.isInteger(index) || index < -1 || index >= worlds.slots
          || (account.v === accountVersion && index >= 0 && !world.slots[index])) return field + '.' + key;
    }
    for (const key of ['homes', 'householdRecovery']) {
      if (world[key] !== undefined && (!Array.isArray(world[key]) || !world[key].every(record))) return field + '.' + key;
    }
    for (const key of ['codex', 'paid', 'djp', 'cmds', 'farm', 'atlas', 'adventurers']) {
      if (world[key] != null && !record(world[key])) return field + '.' + key;
    }
    // Roster actions address a character by ID within its world. Never guess the slot.
    const actorIds = new Set();
    for (const [index, slot] of world.slots.entries()) {
      if (slot === null) continue;
      const path = field + '.slots.' + index;
      if (!record(slot) || !Object.keys(slot).length) return path;
      if (account.v === accountVersion) {
        if (!uid(slot.uid) || actorIds.has(slot.uid)) return path + '.uid';
        actorIds.add(slot.uid);
      }
      if (account.v === accountVersion && slot.progression?.era !== account.era) return path + '.progression';
      if (account.v !== accountVersion && slot.progression?.era != null) return path + '.progression';
    }
    return null;
  }

  function snapshot(rawAccount) {
    let account;
    try { account = copySnapshot(typeof rawAccount === 'string' ? JSON.parse(rawAccount) : rawAccount); }
    catch (_) { return reject('invalid-snapshot', '$'); }
    if (!record(account)) return reject('invalid-snapshot', '$');
    if (!legacy(account.v) && account.v !== accountVersion) return reject('unsupported-version', 'v');
    if (account.v === accountVersion && account.era !== era) return reject('unsupported-era', 'era');
    if (account.v !== accountVersion && account.era != null) return reject('invalid-era', 'era');
    if (account.rev !== undefined && !revision(account.rev)) return reject('invalid-revision', 'rev');
    if (account.at !== undefined && (!Number.isFinite(account.at) || account.at < 0)) return reject('invalid-time', 'at');
    if (account.progressionReset !== undefined) {
      const marker = account.progressionReset;
      if (account.v !== accountVersion || !record(marker) || marker.v !== version
        || !legacy(marker.sourceVersion) || !revision(marker.sourceRevision)) {
        return reject('invalid-reset-marker', 'progressionReset');
      }
    }
    const flat = account.v < 9;
    if (flat ? Object.hasOwn(account, 'worlds')
      : !Array.isArray(account.worlds) || account.worlds.length !== worlds.count || Object.hasOwn(account, 'slots')) {
      return reject('invalid-layout', 'worlds');
    }
    const selectedWorld = flat ? 0 : account.world ?? 0;
    if (!Number.isInteger(selectedWorld) || selectedWorld < 0 || selectedWorld >= worlds.count) {
      return reject('invalid-layout', 'world');
    }
    const sourceWorlds = flat ? [account] : account.worlds;
    for (const [index, world] of sourceWorlds.entries()) {
      const field = worldProblem(world, account, flat ? '$' : 'worlds.' + index);
      if (field) return reject(field.endsWith('.progression') ? 'mixed-era-slot' : 'invalid-world', field);
    }
    return {
      ok: true, account, sourceWorlds,
      source: { version: account.v, era: account.era ?? null, layout: flat ? 'single-world' : 'three-world',
        revision: account.rev ?? 0, savedAt: account.at ?? 0, selectedWorld },
    };
  }

  const learningRecord = value => record(value) && value.v === 1 && revision(value.rev) &&
    record(value.introduced) && record(value.evidence) && record(value.ready) && Array.isArray(value.recent);
  const examRecord = value => record(value) && revision(value.rev) && record(value.history) &&
    record(value.points) && record(value.towns) && Array.isArray(value.recent);

  function latest(candidates, valid) {
    let newest = null;
    for (const candidate of candidates) {
      if (valid(candidate.value) && (!newest || candidate.value.rev > newest.value.rev)) newest = candidate;
    }
    return newest;
  }

  function worldLearning(world, worldIndex) {
    return latest([
      { value: world.learning, source: 'world', worldIndex },
      ...world.slots.map((slot, slotIndex) => ({
        value: slot?.learningSnapshot, source: 'slot', worldIndex, slotIndex,
      })),
    ], learningRecord);
  }

  function accountExams(account, sourceWorlds) {
    const candidates = [{ value: account.examMastery, source: 'account' }];
    for (const [worldIndex, world] of sourceWorlds.entries()) {
      world.slots.forEach((slot, slotIndex) => {
        candidates.push({ value: slot?.examMasterySnapshot, source: 'slot', worldIndex, slotIndex });
      });
    }
    return candidates;
  }

  function evidenceSource(evidence) {
    if (!evidence) return null;
    const { value, ...source } = evidence;
    return { ...source, revision: value.rev };
  }

  function backfill(world, state) {
    const ids = new Set();
    for (const slot of world.slots) {
      if (!slot) continue;
      if (slot.stats?.ok > 0) {
        if (!world.cmds.intro) world.cmds.intro = 2;
        ids.add('select');
      }
      for (const id of Object.keys(CMDS)) {
        if (id === 'intro' || world.cmds[id] === 2) continue;
        if (slot.done?.[id]) world.cmds[id] = 2;
        else if (slot.seen?.[id] && !world.cmds[id]) world.cmds[id] = 1;
      }
      for (const contract of CONTRACTS) {
        if (contract.lesson && (slot.seen?.[contract.id] || slot.done?.[contract.id])) {
          for (const id of learning.conceptsFor(contract.lesson.code)) ids.add(id);
        }
      }
    }
    const commands = new Set(Object.keys(world.cmds).flatMap(id => Object.hasOwn(CMDS, id) ? CMDS[id] : []));
    for (const concept of learning.CONCEPTS) {
      if (concept.commands?.length && concept.commands.every(token => commands.has(token))) ids.add(concept.id);
    }
    return learning.introduce(state, [...ids]);
  }

  const entries = value => record(value) ? Object.values(value) : [];
  function summarize(world, index, clearRoster) {
    const removedSlots = clearRoster ? world.slots.flatMap((slot, index) =>
      slot ? [{ index, uid: uid(slot.uid) ? slot.uid : null }] : []) : [];
    const mounts = entries(world.farm?.stable?.animals);
    return {
      index, removedSlots, worlds: 1, characters: removedSlots.length, homes: world.homes?.length ?? 0,
      sharedMounts: mounts.length,
      personalCorpses: clearRoster ? world.slots.filter(slot => record(slot?.remains)).length : 0,
      personalLootCorpses: clearRoster ? world.slots.reduce((sum, slot) => sum + entries(slot?.surfaceBodies).length, 0) : 0,
      ridersReleased: 0, tamingCancelled: 0, ownershipReleased: 0, pursuitsCleared: 0, tournamentCancelled: 0,
    };
  }

  function releaseActiveLinks(world, summary) {
    // Legacy rosters are now empty. Every live player link in these
    // containers is obsolete, including links left by earlier deletions.
    for (const mount of entries(world.farm?.stable?.animals)) if (mount?.rider != null) {
      mount.rider = null;
      summary.ridersReleased++;
    }
    for (const sight of entries(world.farm?.sightings)) if (sight?.attempt != null) {
      delete sight.attempt;
      summary.tamingCancelled++;
    }
    const furnishings = [
      ...world.homes.flatMap(home => Array.isArray(home.furnishings?.pieces) ? home.furnishings.pieces : []),
      ...(world.householdRecovery ?? []),
    ];
    for (const piece of furnishings) if (record(piece) && piece.owner != null) {
      delete piece.owner;
      summary.ownershipReleased++;
    }
    const travelers = world.adventurers?.people;
    if (Array.isArray(travelers)) for (const traveler of travelers) if (traveler?.pursuit != null) {
      delete traveler.pursuit;
      summary.pursuitsCleared++;
    }
  }

  function prepare(rawAccount) {
    const checked = snapshot(rawAccount);
    if (!checked.ok) return checked;
    const { account, sourceWorlds, source } = checked;
    const converted = account.v !== accountVersion;
    const summaries = [];
    const preserved = { worlds: [], examMastery: null };
    const warnings = [];
    if (source.layout === 'single-world') warnings.push({ code: 'legacy-single-world' });

    const examCandidates = accountExams(account, converted ? sourceWorlds : []);
    const exam = latest(examCandidates, examRecord);
    if (!exam && examCandidates.some(candidate => candidate.value != null)) {
      return reject('invalid-exam-mastery', 'examMastery');
    }
    preserved.examMastery = evidenceSource(exam);

    const convertedWorlds = [];
    for (let index = 0; index < worlds.count; index++) {
      const input = sourceWorlds[index];
      const world = converted ? { ...worlds.freshWorld(), ...(input && (source.layout === 'single-world'
        ? Object.fromEntries([...flatWorldFields].filter(key => Object.hasOwn(input, key)).map(key => [key, input[key]]))
        : input)) } : input;
      if (converted) {
        world.calendar = worlds.migrationCalendar(input, index);
        if (input) world.watersRevision = input.watersRevision === 2 ||
          (!world.slots?.some(Boolean) && !world.homes?.length) ? 2 : input.watersRevision === 1 ? 1 : 0;
      }
      const summary = summarize(world, index, converted);
      const evidence = converted ? worldLearning(world, index)
        : latest([{value: world.learning, source: 'world', worldIndex: index}], learningRecord);
      if (!evidence && (world.learning != null || converted && world.slots.some(slot => slot?.learningSnapshot != null))) {
        return reject('invalid-learning', 'worlds.' + index + '.learning');
      }
      const learningSource = evidenceSource(evidence);
      let introduced = [];
      if (converted) {
        if (input && input.landmarkSurvey !== 1 && input.landmarkSurvey !== 2) {
          world.landmarkSurvey = world.slots.some(Boolean) ? worlds.legacySurvey(world.slots) : worlds.freshWorld().landmarkSurvey;
        }
        // The old estate rollout can purge unmarked worlds. The reset keeps
        // every existing household, including pre-estate houses and farms.
        world.estateVersion = 1;
        world.cmds ??= {};
        const state = evidence?.value ?? learning.fresh();
        introduced = backfill(world, state);
        if (evidence || introduced.length) world.learning = state;
        releaseActiveLinks(world, summary);
        world.slots = Array(worlds.slots).fill(null);
        world.cur = world.main = -1;
      }
      convertedWorlds.push(world);
      summaries.push(summary);
      preserved.worlds.push({ index, homes: summary.homes, sharedMounts: summary.sharedMounts,
        commands: Object.keys(world.cmds ?? {}).length, learning: learningSource, introduced });
    }

    let orphanTournament = 0;
    if (converted) {
      if (source.layout === 'single-world') for (const key of flatWorldFields) delete account[key];
      if (account.capitalPoker?.run != null) {
        if (!record(account.capitalPoker.run) || !uid(account.capitalPoker.run.owner)) {
          return reject('invalid-tournament', 'capitalPoker.run');
        }
        // Retain the spent weekend and existing results without awarding a
        // prize or creating a result for a round that was never played.
        const owner = /^([0-2]):.+$/.exec(account.capitalPoker.run.owner);
        if (owner) summaries[Number(owner[1])].tournamentCancelled++;
        else orphanTournament++;
        account.capitalPoker.run = null;
        warnings.push({ code: 'tournament-cancelled' });
      }
      if (exam) account.examMastery = exam.value;
      Object.assign(account, {
        v: accountVersion, era, rev: source.revision, at: source.savedAt, world: source.selectedWorld,
        worlds: convertedWorlds, progressionReset: { v: version, sourceVersion: source.version, sourceRevision: source.revision },
      });
    }
    const counts = Object.fromEntries(Object.entries(summaries[0]).filter(([key, value]) => key !== 'index' && typeof value === 'number')
      .map(([key]) => [key, summaries.reduce((total, world) => total + world[key], 0)]));
    counts.tournamentCancelled += orphanTournament;
    return { ok: true, version, account, converted, source, counts, worlds: summaries, preserved, warnings };
  }

  function inspect(rawAccount) {
    const { account, converted, ...preview } = prepare(rawAccount);
    return preview;
  }

  function convert(rawAccount, options) {
    return options?.targetEra === era ? prepare(rawAccount) : reject('unsupported-target-era', 'targetEra');
  }

  return { inspect, convert };
})();
if (typeof module !== 'undefined') module.exports = ProgressionReset;
