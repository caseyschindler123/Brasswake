// Install the queue in the shared clone so a pending tooling release is usable
// even from a checkout whose tracked instructions predate selective deployment.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { clearGitEnvironment, installedAlias } = require('./release-queue');

clearGitEnvironment();
const root = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const common = git('rev-parse', '--path-format=absolute', '--git-common-dir');
const revision = git('rev-parse','HEAD');
const inspect = () => JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'release-queue.js'),'migration-check'],
  {cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}));
const report = inspect();
if (process.argv[2] === '--check') {
  console.log(JSON.stringify({ revision, ...report },null,2));
  process.exitCode = report.blocked.length ? 1 : 0;
  return;
}
if (report.active || report.blocked.length || git('status','--porcelain'))
  throw Error('Use a clean, reviewed source and reconcile pending evidence and any active release before installation.');
const receipts = path.join(common,'brasswake-evidence');
if (fs.existsSync(receipts) && fs.readdirSync(receipts).some(name=>name.endsWith('.lock')))
  throw Error('Local verification is active. Wait before switching the shared queue.');
const skill = path.join('.agents', 'skills', 'brasswake-release', 'SKILL.md');
const personal = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills', 'brasswake-release');
const primary = git('worktree', 'list', '--porcelain').split('\n')[0].slice('worktree '.length).trim();
const marker = '<!-- brasswake-release-queue bootstrap -->';
const bootstrap = path.join(primary, 'AGENTS.override.md');
const trackedRules = fs.readFileSync(path.join(primary, 'AGENTS.md'), 'utf8');
const needsBootstrap = !trackedRules.includes('git bw-release ready');
const existing = fs.existsSync(bootstrap) && fs.readFileSync(bootstrap, 'utf8');
if (needsBootstrap && existing && !existing.startsWith(marker)) throw Error('Existing primary AGENTS.override.md needs a manual integration.');
// Stage a complete version side by side. The old alias and files remain usable until the switch.
const target = fs.mkdtempSync(path.join(common,'brasswake-tools-'+revision+'-'));
const tools = ['release-queue.js', 'deployment-baseline.js', 'verify-release.js', 'release-verification.js',
  'verification-receipt.js', 'release-promotion.js', 'publication-dispatch.js',
  'deployment-metrics.js', 'deployment-policy.js', 'everyday-transition.js', 'save-impact.js',
  'browser-execution.js', 'browser-approved-skips.json', 'browser-alerts.js', 'review-retirement.js', 'release-operations.js'];
for (const file of ['trusted-repair-proof.js', 'test-repair-projection.js', 'scope-policy.js'])
  if (fs.existsSync(path.join(__dirname, file))) tools.push(file);
for (const file of tools)
  fs.copyFileSync(path.join(__dirname, file), path.join(target, file));
const staged = JSON.parse(execFileSync(process.execPath,[path.join(target,'release-queue.js'),'migration-check'],
  {cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}));
if (JSON.stringify(staged) !== JSON.stringify(report)) throw Error('Queue or verification state changed during installation.');
fs.mkdirSync(personal, { recursive: true });
const installedSkill = path.join(personal, 'SKILL.md');
const releaseSkill = fs.readFileSync(path.join(root, skill), 'utf8');
const backup = {revision, previousAlias:git('config','--local','--default','','--get','alias.bw-release'),
  releaseSkill:fs.existsSync(installedSkill) ? fs.readFileSync(installedSkill,'utf8') : null};
fs.writeFileSync(path.join(target,'restore.json'),JSON.stringify(backup,null,2));
fs.writeFileSync(path.join(target,'manifest.json'),JSON.stringify({revision, tools:tools.map(file=>({
  file,sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(target,file))).digest('hex')
}))},null,2));
const localAuthority = fs.existsSync(installedSkill)
  ? fs.readFileSync(installedSkill, 'utf8').match(/^\*\*Project selection exception\.\*\*[^\r\n]*/m)?.[0]
  : undefined;
fs.writeFileSync(installedSkill, localAuthority
  ? releaseSkill.replace(/^For a multi-chat project, follow the locally installed Coordinator skill\.[^\r\n]*/m, () => localAuthority)
  : releaseSkill);
if (needsBootstrap) {
  const exclude = path.join(common, 'info', 'exclude');
  fs.mkdirSync(path.dirname(exclude), { recursive: true });
  if (!fs.existsSync(exclude) || !fs.readFileSync(exclude, 'utf8').split(/\r?\n/).includes('/AGENTS.override.md'))
    fs.appendFileSync(exclude, '\n/AGENTS.override.md\n');
  fs.writeFileSync(bootstrap, marker + '\nRead AGENTS.md for the repository workflow. Casey has replaced its per-task push and automatic publication rules. Finish development with a commit, exact verification evidence, and git bw-release ready. A fresh chat receiving deploy must run git bw-release list and wait for batch selection. Validate the reviewed candidate on a review branch and require Casey’s separate approval before publishing. Use the installed brasswake-release skill for the commands and CI failure handoffs. A release already underway keeps its existing owner.\n');
} else if (existing && existing.startsWith(marker)) {
  fs.unlinkSync(bootstrap);
}
git('config', '--local', 'alias.bw-release', installedAlias(path.join(target, 'release-queue.js')));
console.log('Installed git bw-release and the Brasswake release skill. Previous settings: ' + path.join(target,'restore.json'));
