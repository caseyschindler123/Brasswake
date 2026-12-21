const { test } = require('node:test');
const assert = require('node:assert/strict');
const { runtimePackages } = require('./select-tests');

test('verification, recovery and publication use the pinned runner family and Node version', () => {
  const fs = require('node:fs'), path = require('node:path'), YAML = require('yaml');
  const root = path.resolve(__dirname, '../..');
  const version = fs.readFileSync(path.join(root, '.node-version'), 'utf8').trim();
  for (const name of ['verify', 'browser-check', 'pages', 'repair-validation', 'publish-approved']) {
    const workflow = YAML.parse(fs.readFileSync(path.join(root, '.github/workflows', name + '.yml'), 'utf8'));
    for (const [id, job] of Object.entries(workflow.jobs)) {
      assert.equal(job['runs-on'], 'ubuntu-24.04', name + '/' + id);
      const setup = job.steps.find(step => step.uses?.startsWith('actions/setup-node@'));
      assert.ok(setup, name + '/' + id);
      // The nightly can check out a historical game revision that predates .node-version.
      if (name === 'pages') assert.equal(setup.with['node-version'], version);
      else assert.equal(setup.with['node-version-file'], name === 'repair-validation' ? 'validator/.node-version' : '.node-version');
    }
  }
});

test('development-only lockfile additions do not select game UI tests', () => {
  const packages = { 'node_modules/sql.js': { version: '1.17.0', integrity: 'runtime-hash' } };
  assert.deepEqual(runtimePackages({ packages }), runtimePackages({ packages: { ...packages,
    'node_modules/playwright': { version: '1.65.1', dev: true } } }));
});
test('resolved runtime updates remain visible even when package.json ranges do not change', () => {
  assert.notDeepEqual(runtimePackages({ packages: { 'node_modules/sql.js': { version: '1.17.0' } } }),
    runtimePackages({ packages: { 'node_modules/sql.js': { version: '1.18.0' } } }));
});

test('browser configuration and specifications parse without launching a browser', () => {
  const fs = require('node:fs'), path = require('node:path'), { Script } = require('node:vm');
  for (const file of ['ui.spec.js', 'live.spec.js', 'flow.js']) {
    const filename = path.join(__dirname, 'browser', file);
    new Script(fs.readFileSync(filename, 'utf8'), { filename });
  }
  const config = require('../playwright.config');
  assert.deepEqual(config.projects.map(project => project.name), ['phone-chromium', 'phone-webkit', 'desktop-chromium']);
});

test('Windows browser workers isolate fallback logs without moving discovery or the server', () => {
  const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
  const {execFileSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bw-diagnostics-'));
  try {
    const script="const c=require(process.argv[1]);console.log(JSON.stringify([process.cwd(),c.projects[0].use.launchOptions?.args||[]]))";
    const inspect=(worker,log)=>{
      const env={...process.env,TEMP:dir,TMP:dir,TMPDIR:dir,CHROME_LOG_FILE:log};
      if(worker)env.TEST_WORKER_INDEX='0';else delete env.TEST_WORKER_INDEX;
      return JSON.parse(execFileSync(process.execPath,['-e',script,require.resolve('../playwright.config')],{env,encoding:'utf8'}));
    };
    const log=path.join(dir,'chrome.log');
    assert.equal(inspect(false,log)[0],process.cwd());
    assert.equal(inspect(true,path.join(dir,'different.log'))[0],process.cwd());
    const [cwd,args]=inspect(true,log);
    if(process.platform==='win32'){
      assert.equal(fs.realpathSync(cwd),fs.realpathSync(dir));
      assert.ok(args.includes('--log-file='+log));
    }else assert.equal(cwd,process.cwd());
  }finally{fs.rmdirSync(dir);}
});

test('local browser fixtures use their own bound URL and preserve pinned ports', () => {
  const { execFileSync } = require('node:child_process');
  const file = require.resolve('../playwright.config');
  function inspect() {
    const config = require(process.argv[1]);
    const capture = line => config.webServer?.wait?.stdout?.exec(line)?.groups?.PLAYWRIGHT_TEST_BASE_URL;
    console.log(JSON.stringify({
      baseURL: config.use.baseURL, url: config.webServer?.url, port: config.webServer?.env?.BW_TEST_PORT,
      reuse: config.webServer?.reuseExistingServer, server: !!config.webServer,
      ready: capture('Browser fixture: http://localhost:49627\r\n'),
      incomplete: capture('Browser fixture: http://localhost:49'),
    }));
  }
  const read = (port, hosted, live = false) => JSON.parse(execFileSync(process.execPath,
    ['-e', '(' + inspect + ')()', file], { encoding:'utf8', env:{
      ...process.env, BW_TEST_PORT:port, GITHUB_ACTIONS:String(hosted), BW_LIVE:live ? '1' : '0',
      BW_BASE_URL:'https://example.com/game/',
    } }));
  const dynamic = { port:'0', reuse:false, server:true, ready:'http://localhost:49627' };
  assert.deepEqual(read('', false), dynamic);
  assert.deepEqual(read('0', false), dynamic);
  const pinned = port => ({ baseURL:'http://localhost:' + port, url:'http://localhost:' + port + '/__health', reuse:false, server:true });
  assert.deepEqual(read('9091', false), pinned(9091));
  assert.deepEqual(read('', true), pinned(8781));
  assert.deepEqual(read('8793', true), pinned(8793));
  assert.deepEqual(read('', true, true), { baseURL:'https://example.com/game/', server:false });
});

const { verifyRelease } = require('./verify-release');
const { createHash } = require('node:crypto');
const commit = 'a'.repeat(40), html = '<html>Brasswake</html>';
const hash = createHash('sha256').update(html).digest('hex');
function responses(release, body = html) {
  return async url => String(url).includes('release.json')
    ? new Response(JSON.stringify(release)) : new Response(body);
}
test('live verification accepts the exact commit and HTML', async () => {
  const receipt = await verifyRelease({ baseURL: 'https://example.com/game/', expectedCommit: commit,
    timeoutMs: 0, fetchImpl: responses({ commit, htmlSha256: hash }) });
  assert.equal(receipt.commit, commit);
});
test('live verification rejects stale commits', async () => {
  await assert.rejects(verifyRelease({ baseURL: 'https://example.com/', expectedCommit: commit,
    timeoutMs: 0, fetchImpl: responses({ commit: 'b'.repeat(40), htmlSha256: hash }) }), /Expected commit/);
});
test('live verification rejects changed HTML', async () => {
  await assert.rejects(verifyRelease({ baseURL: 'https://example.com/', expectedCommit: commit,
    timeoutMs: 0, fetchImpl: responses({ commit, htmlSha256: hash }, 'wrong release') }), /HTML hash/);
});
test('live verification checks the versioned game script named in verified HTML', async () => {
  const script='// Brasswake runtime';
  const scriptHash=createHash('sha256').update(script).digest('hex');
  const shell=`<script defer src="vendor/game-${scriptHash}.js"></script>`;
  const release={commit,htmlSha256:createHash('sha256').update(shell).digest('hex')};
  const options=body=>({baseURL:'https://example.com/game/',expectedCommit:commit,timeoutMs:0,
    fetchImpl:async url=>url.pathname.endsWith('.js') ? new Response(body) : responses(release,shell)(url)});
  assert.equal((await verifyRelease(options(script))).commit,commit);
  await assert.rejects(verifyRelease(options('old version')),/game script hash/);
});
test('live verification rejects missing files', async () => {
  await assert.rejects(verifyRelease({ baseURL: 'https://example.com/', expectedCommit: commit,
    timeoutMs: 0, fetchImpl: async () => new Response('', { status: 404 }) }), /HTTP 404/);
});
