// Only value comparisons with matching local and remote outcomes. Never infer
// portability from a title, the size of a diff or a fast run. Review additions
// with the full test, device variation, fixtures, incident list and real results.
const assert = require('node:assert/strict');
const {digest, requiredPassDigest} = require('./deployment-policy');
const {missingCoverage} = require('./world-expansion-preflight');
const {PROFILES} = require('./scope-policy');
const neighbours = require('./everyday-neighbours.json');
const reviewed = [
  {
    file:'game/test/browser/music.js', blob:'40c730cd6073b13dbdcaaf0d83d946a3398d2f20',
    title:'scene contexts distinguish towns, wilderness, dungeons and indoor venue music',
    reason:'Compare track keys from scene data. Actual gesture, decode, playback and reload stay local on every profile.',
    ids:{
      'desktop-chromium':'6cacfa4b79c1be8f210f-a4bcb74adfaaf1ed5eaa',
      'phone-webkit':'6cacfa4b79c1be8f210f-b8af0076ce78430a67cc',
      'phone-chromium':'6cacfa4b79c1be8f210f-7392cc6db45ddfe9be78'
    }
  },
  {
    file:'game/test/browser/world-travel.js', blob:'295634259a73f3bde2336aa1e577a747313ed667',
    title:'fixed traveler fires and atlas roads have legal surface approaches',
    reason:'Compare route, crossing and camp data. Actual traversal, collision, saves and captures stay local on every profile.',
    ids:{
      'desktop-chromium':'6cacfa4b79c1be8f210f-45b88aee1afc02f51cfe',
      'phone-webkit':'6cacfa4b79c1be8f210f-1bf5585e3cb46a168208',
      'phone-chromium':'6cacfa4b79c1be8f210f-786cf2a8bf9cbbac7296'
    }
  }
];

function split(plan, selected, audit, selection, inventory, blob, map = neighbours) {
  assert(!plan.localCoverage, 'Start from the unmodified combined plan.');
  const keep = reason => ({plan, reason, delegated:[]});
  if (plan.kind !== 'combined' || selection.tier !== 'full' || !selection.ui ||
      !selection.core || !selection.coreGroups.includes('all') || selection.everyday)
    return keep('Retain local checks outside ordinary Comprehensive verification.');
  const findings = plan.knownFailures ?? [];
  if (plan.supplements?.length || audit.unresolvedFixtures.length || audit.unclassifiedRuntime?.length ||
      !map.misses || !Array.isArray(map.additional) || !Array.isArray(findings))
    return keep('Retain local checks for supplements or incomplete information.');
  // Never drop a witness from a diagnosed group or a sibling registration.
  // A free-form note, hosted probe or unbound finding is not sufficient proof.
  const protectedFiles = new Set();
  for (const f of findings) {
    const group = plan.checks.filter(c=>c.required && c.id===f?.check && ['browser','node-test'].includes(c.type));
    if (!f?.id || !f.detail?.trim() || f.probe || f.localCaseIds || group.length!==1 ||
        !(group[0].type==='browser' ? group[0].cases : group[0].files)?.length)
      return keep('Unresolved or indirect diagnosis. Keep the complete local plan.');
    // Node resolutions remain mandatory, byte for byte, under this projection.
    if (group[0].type==='browser') for (const item of group[0].cases) protectedFiles.add(item.file);
  }
  const protectedKeys = new Set([...Object.values(map.misses).flat(), ...map.additional]);
  const delegated = [];
  let remaining = selected;
  for (const {file,title,blob:expected,ids,reason} of reviewed) {
    const match = item => item.file === file && item.title === title;
    if (protectedFiles.has(file) || selection.files.includes(file) || protectedKeys.has(file.split('/').pop()+'\n'+title) ||
        blob(file) !== expected) continue;
    const rows = remaining.filter(match);
    if (rows.some(row=>{
      const check = plan.checks.find(c=>c.id===row.check);
      return !check || !check.required || check.keepLocal || check.rehearsal || check.serial || check.independentCases;
    })) continue;
    if (rows.length !== PROFILES.length || !PROFILES.every(profile=>{
      const local = rows.filter(row=>row.profile===profile);
      const remote = inventory[profile]?.filter(match);
      return local.length===1 && local[0].id===ids[profile] && remote?.length===1 &&
        remote[0].id===ids[profile] && remote[0].approvedSkip===false;
    })) continue;
    const candidates = rows.filter(row=>row.profile!=='desktop-chromium');
    const next = remaining.filter(row=>!candidates.includes(row));
    // Keep the identical setup on the desktop, and an actual local
    // peer in each affected group. Never drop a group or a required audit.
    if (!rows.every(row => digest(row.suites)===digest(rows[0].suites)) ||
        candidates.some(row=>!next.some(peer=>peer.check===row.check &&
          !reviewed.some(r=>r.file===peer.file && r.title===peer.title))) ||
        missingCoverage(audit,next).length) continue;
    remaining = next;
    for (const {profile,check,id} of candidates) delegated.push({profile,check,id,file,title,reason});
  }
  if (!delegated.length) return keep('No redundant reviewed data audits. Retain the complete local plan.');
  const originals = plan.checks.filter(c=>delegated.some(item=>item.check===c.id));
  const checks = plan.checks.map(c=>originals.includes(c) ? {...c,cases:c.cases.filter(test=>
    !delegated.some(item=>item.check===c.id && item.file===test.file && item.title===test.title))} : c);
  const localCoverage = {version:1,sourceDigest:digest({...plan,knownFailures:[]}),originals,delegated};
  if (findings.length) localCoverage.protectedFindings = findings;
  return {plan:{...plan,checks,localCoverage},delegated,reason:'Retain one desktop audit and require complete GitHub passes.'};
}

function restore(plan) {
  const {localCoverage,knownFailures,...initial} = plan;
  // A later diagnosis on a retained group must not change the original split.
  // Existing evidence and parallelBinding separately bind all appended findings.
  const {originals} = localCoverage;
  assert(Array.isArray(originals) && originals.length, 'Missing original local checks.');
  const protectedFindings = localCoverage.protectedFindings;
  if (protectedFindings) {
    assert(Array.isArray(protectedFindings) && protectedFindings.length);
    assert.deepEqual(knownFailures?.slice(0,protectedFindings.length),protectedFindings,
      'Keep every protected diagnosis in order.');
    initial.knownFailures = protectedFindings;
  }
  return {...initial, checks:initial.checks.map(c=>originals.find(o=>o.id===c.id) || c)};
}

function confirm(plan, projected, inventory) {
  assert(projected.delegated.length, 'Local delegation no longer eligible.');
  const {knownFailures,...current} = plan;
  const {knownFailures:original, ...expected} = projected.plan;
  if (original) assert.deepEqual(knownFailures?.slice(0,original.length),original);
  assert.deepEqual(current, expected, 'Local coverage decision changed.');
  const byProfile = Object.fromEntries(PROFILES.map(p=>[p,inventory[p].map(c=>c.id)]));
  return {decisionDigest:digest(plan.localCoverage), requiredPassDigest:requiredPassDigest(byProfile)};
}

module.exports = {split,restore,confirm,reviewed};
