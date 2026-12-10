const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium, expect } = require('@playwright/test');
const { hero, newHero, openMagery, setMagery } = require('./browser/offline-flow');
const { localManifest, rollbackFiles, trailer } = require('./release-verification');

const game = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: game, encoding: 'utf8' }).trim();
function build(directory, output, sha) {
  execFileSync(process.execPath, ['build.js'], { cwd: directory, stdio: 'inherit',
    env: { ...process.env, GITHUB_SHA: sha, BW_DIST: output, NODE_PATH: path.join(game, 'node_modules') } });
  return localManifest(output, sha);
}

async function exercise(temp, outgoing, recovery, versions) {
  let directory = outgoing;
  let interrupted = false;
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json',
    '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = url.pathname.slice('/Brasswake/'.length) || 'index.html';
    const file = path.resolve(directory, name);
    if (!url.pathname.startsWith('/Brasswake/') || !file.startsWith(directory + path.sep))
      return res.writeHead(404).end();
    if (interrupted && name === 'manifest.webmanifest') return res.writeHead(500).end();
    try {
      const bytes = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] || 'application/octet-stream',
        'Cache-Control': 'no-store' }).end(bytes);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  const url = 'http://127.0.0.1:' + server.address().port + '/Brasswake/';
  const profile = path.join(temp, 'browser');
  let context;
  const title = page => page.locator('#title [data-offline-title]');
  const download = page => page.locator('#title [data-a=offlinedownload]');
  const version = page => page.locator('meta[name=brasswake-release]');
  async function open(offline) {
    context = await chromium.launchPersistentContext(profile, { offline, viewport: { width: 844, height: 390 },
      isMobile: true, hasTouch: true });
    const page = context.pages()[0] || await context.newPage();
    await page.goto(url);
    await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
    return page;
  }
  async function close() { await context.close(); context = undefined; }
  async function save(page) {
    await page.locator('[data-a=charactersettings]').click();
    await page.locator('#view [data-a=savenow]').click();
    await expect(page.locator('#view [data-save-status]')).toContainText('Saved on this device');
  }
  async function reopenHero(page) {
    await expect(page.locator('[data-a=playslot]')).toContainText('Plane Traveller');
    await page.locator('[data-a=playslot]').click();
    await hero(page);
    await openMagery(page);
    await expect(page.locator('#sheet input[data-target=magery]')).toHaveValue('57');
    await page.locator('#sheet .sheet-x').click();
  }
  try {
    let page = await open(false);
    await expect(version(page)).toHaveAttribute('content', versions[0]);
    await download(page).click({ timeout: 25000 });
    await expect(title(page)).toHaveText('Ready for offline play', { timeout: 120000 });
    await newHero(page);
    await hero(page);
    await setMagery(page, '57');
    await save(page);
    await close();

    directory = recovery;
    interrupted = true;
    page = await open(false);
    await expect(version(page)).toHaveAttribute('content', versions[0]);
    await expect(download(page)).toHaveText('Update offline copy', { timeout: 25000 });
    await download(page).click({ timeout: 25000 });
    await expect(title(page)).toHaveText('Previous offline copy is safe', { timeout: 120000 });
    await close();
    page = await open(true);
    await expect(version(page)).toHaveAttribute('content', versions[0]);
    await reopenHero(page);
    await close();

    interrupted = false;
    page = await open(false);
    await expect(version(page)).toHaveAttribute('content', versions[0]);
    await expect(download(page)).toHaveText('Update offline copy', { timeout: 25000 });
    await download(page).click({ timeout: 25000 });
    await expect(download(page)).toHaveText('Open downloaded game', { timeout: 120000 });
    await close();
    page = await open(true);
    await expect(version(page)).toHaveAttribute('content', versions[1]);
    await reopenHero(page);
    await save(page);
    await close();
    page = await open(true);
    await reopenHero(page);
  } finally {
    try { if (context) await close(); }
    finally { await new Promise(resolve => server.close(resolve)); }
  }
}

async function main() {
  const live = trailer('Recovery-Live');
  const target = trailer('Restore');
  rollbackFiles(target, live);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-rollback-'));
  const checkout = path.join(temp, 'outgoing');
  let added = false;
  try {
    git('worktree', 'add', '--detach', checkout, live);
    added = true;
    const outgoing = path.join(temp, 'outgoing-dist');
    const prepared = process.argv.includes('--prepared-build');
    const recovery = prepared ? path.resolve(game, process.env.BW_DIST || 'dist') : path.join(temp, 'recovery-dist');
    const before = build(path.join(checkout, 'game'), outgoing, live);
    const source = git('rev-parse', 'HEAD');
    const after = prepared ? localManifest(recovery, source) : build(game, recovery, source);
    if (after.manifestSha256 !== trailer('Recovery-Manifest') ||
        after.workerSha256 !== trailer('Recovery-Worker') || before.workerSha256 !== after.workerSha256 ||
        before.version === after.version)
      throw Error('Rollback assets or worker do not match the recovery contract.');
    await exercise(temp, outgoing, recovery, [before.version, after.version]);
    console.log('Interrupted recovery preserved the outgoing offline copy and save; recovered copy reopened and resaved offline.');
  } finally {
    if (added) git('worktree', 'remove', checkout);
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
