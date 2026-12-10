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
const target = path.join(common, 'brasswake-tools');
const skill = path.join('.agents', 'skills', 'brasswake-release', 'SKILL.md');
const personal = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills', 'brasswake-release');
const primary = git('worktree', 'list', '--porcelain').split('\n')[0].slice('worktree '.length).trim();
const marker = '<!-- brasswake-release-queue bootstrap -->';
const bootstrap = path.join(primary, 'AGENTS.override.md');
const trackedRules = fs.readFileSync(path.join(primary, 'AGENTS.md'), 'utf8');
const needsBootstrap = !trackedRules.includes('git bw-release ready');
const existing = fs.existsSync(bootstrap) && fs.readFileSync(bootstrap, 'utf8');
if (needsBootstrap && existing && !existing.startsWith(marker)) throw Error('Existing primary AGENTS.override.md needs a manual integration.');
fs.mkdirSync(target, { recursive: true });
const tools = ['release-queue.js', 'deployment-baseline.js', 'verify-release.js', 'release-verification.js',
  'verification-receipt.js', 'release-promotion.js', 'publication-dispatch.js'];
for (const file of ['trusted-repair-proof.js', 'test-repair-projection.js', 'scope-policy.js'])
  if (fs.existsSync(path.join(__dirname, file))) tools.push(file);
for (const file of tools)
  fs.copyFileSync(path.join(__dirname, file), path.join(target, file));
fs.mkdirSync(personal, { recursive: true });
const installedSkill = path.join(personal, 'SKILL.md');
const releaseSkill = fs.readFileSync(path.join(root, skill), 'utf8');
const localAuthority = fs.existsSync(installedSkill)
  ? fs.readFileSync(installedSkill, 'utf8').match(/^\*\*Project selection exception\.\*\*[^\r\n]*/m)?.[0]
  : undefined;
fs.writeFileSync(installedSkill, localAuthority
  ? releaseSkill.replace(/^For a multi-chat project, follow the locally installed Coordinator skill\.[^\r\n]*/m, () => localAuthority)
  : releaseSkill);
git('config', '--local', 'alias.bw-release', installedAlias(path.join(target, 'release-queue.js')));
if (needsBootstrap) {
  const exclude = path.join(common, 'info', 'exclude');
  fs.mkdirSync(path.dirname(exclude), { recursive: true });
  if (!fs.existsSync(exclude) || !fs.readFileSync(exclude, 'utf8').split(/\r?\n/).includes('/AGENTS.override.md'))
    fs.appendFileSync(exclude, '\n/AGENTS.override.md\n');
  fs.writeFileSync(bootstrap, marker + '\nRead AGENTS.md for the repository workflow. Casey has replaced its per-task push and automatic publication rules. Finish development with a commit, exact verification evidence, and git bw-release ready. A fresh chat receiving deploy must run git bw-release list and wait for batch selection. Validate the reviewed candidate on a review branch and require Casey’s separate approval before publishing. Use the installed brasswake-release skill for the commands and CI failure handoffs. A release already underway keeps its existing owner.\n');
} else if (existing && existing.startsWith(marker)) {
  fs.unlinkSync(bootstrap);
}
console.log('Installed git bw-release and the Brasswake release skill for this clone.');
