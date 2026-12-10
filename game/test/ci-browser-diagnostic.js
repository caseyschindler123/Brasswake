const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { isSHA } = require('./deployment-baseline');
const { localManifest } = require('./release-verification');
const { PROFILES } = require('./scope-policy');

const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'work/browser-diagnostic');
const planPath = path.join(output, 'plan.json');
const safeHarnessFiles = new Set([
  '.github/workflows/browser-check.yml', '.node-version',
  'game/test/browser-check.js', 'game/test/ci-browser-diagnostic.js',
]);
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding:'utf8' });

function branchRequest(ref) {
  const prefix = 'refs/heads/codex/check/';
  assert(typeof ref === 'string' && ref.startsWith(prefix), 'Use a codex/check branch.');
  const [first, second, ...remaining] = ref.slice(prefix.length).split('/');
  const parent = first === 'parent';
  const profile = parent ? second : first;
  const ids = parent ? remaining : [second, ...remaining];
  assert(PROFILES.includes(profile), 'Expected one supported diagnostic browser profile.');
  assert(ids.length > 0 && ids.length <= 6 && ids.every(id => /^[a-f0-9]{20}-[a-f0-9]{20}$/.test(id)) &&
    new Set(ids).size === ids.length, 'Expected one to six distinct exact Playwright IDs.');
  return { parent, profile, ids, browser:profile.endsWith('webkit') ? 'webkit' : 'chromium' };
}

function settings(env = process.env, checkout = root) {
  assert.equal(env.GITHUB_EVENT_NAME, 'push', 'Exact case diagnostics require a branch push.');
  assert(isSHA(env.GITHUB_SHA) && git(checkout, 'rev-parse', 'HEAD').trim() === env.GITHUB_SHA,
    'Diagnostic checkout must match the workflow SHA.');
  const request = branchRequest(env.GITHUB_REF);
  let source = env.GITHUB_SHA;
  if (request.parent) {
    const parents = git(checkout, 'show', '-s', '--format=%P', 'HEAD').trim().split(' ');
    assert(parents.length === 1 && isSHA(parents[0]), 'An older source requires one exact parent.');
    source = parents[0];
    const changed = git(checkout, 'diff', '--name-only', '--no-renames', '-z', source, env.GITHUB_SHA)
      .split('\0').filter(Boolean);
    assert(changed.length > 0 && changed.some(file => file === '.github/workflows/browser-check.yml') &&
      changed.every(file => safeHarnessFiles.has(file)), 'Parent mode permits only the diagnostic harness and Node pin.');
  }
  return { schemaVersion:1, purpose:'exact-case-diagnostic', ref:env.GITHUB_REF, source,
    harness:env.GITHUB_SHA, ...request };
}

function writePlan(plan) {
  fs.mkdirSync(output, { recursive:true });
  fs.writeFileSync(planPath, JSON.stringify(plan, null, 2) + '\n');
  if (process.env.GITHUB_OUTPUT)
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'source=' + plan.source + '\nbrowser=' + plan.browser + '\n');
}
function execute(plan, tested = path.join(root,'tested'), results = output) {
  assert.equal(git(tested,'rev-parse','HEAD').trim(), plan.source, 'Tested checkout differs from the diagnostic source.');
  assert.equal(git(tested,'status','--porcelain','--untracked-files=no').trim(), '', 'Tracked test source changed.');
  const game = path.join(tested,'game');
  const dist = path.resolve(game, process.env.BW_DIST || 'dist');
  const artifact = localManifest(dist, plan.source);
  const receipt = path.join(results,'source.json');
  fs.mkdirSync(results,{recursive:true});
  const cli = path.join(game,'test/browser-check.js');
  const installed = !fs.existsSync(cli);
  if (installed) {
    assert(plan.parent,'Exact candidate does not contain the Browser Check CLI.');
    fs.copyFileSync(path.join(root, 'game/test/browser-check.js'), cli, fs.constants.COPYFILE_EXCL);
  }
  fs.writeFileSync(receipt, JSON.stringify({ ...plan, artifact, runner:installed ? plan.harness : plan.source }, null, 2) + '\n');
  try {
    const result = spawnSync(process.execPath, [cli,'run','--profile',plan.profile,
      ...plan.ids.flatMap(id => ['--id',id]),'--output',path.join(results,'browser')],
      { cwd:game, stdio:'inherit', env:{ ...process.env, BW_DIST:dist } });
    if (result.error) throw result.error;
    return result.status ?? 1;
  } finally {
    if (installed) fs.unlinkSync(cli);
  }
}

if (require.main === module) {
  try {
    const action = process.argv[2];
    const plan = settings();
    if (action === 'plan') writePlan(plan);
    else if (action === 'run') {
      assert.deepEqual(JSON.parse(fs.readFileSync(planPath,'utf8')), plan, 'Diagnostic plan changed.');
      process.exitCode = execute(plan);
    } else throw Error('Expected plan or run.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { branchRequest, execute, settings };
