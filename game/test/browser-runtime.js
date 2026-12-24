'use strict';

// The runner owns checkout, package validation, alerts and aggregation. Only the
// browser shard uses the preinstalled Linux environment. Never pull during a test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

// mcr.microsoft.com/playwright:v1.65.1-noble, linux/amd64 manifest.
const version = '1.65.1';
const image = 'mcr.microsoft.com/playwright@sha256:766137e2d9caad4744187e53cdc89320ba6f2eb57cff097374020944b44dd0a9';
const config = 'sha256:12708c20bc005b7ecc920dd23b27079baa55359fd2739c7f0f3070c47cf263e9';
const game = path.resolve(__dirname,'..');
const root = path.dirname(game);
const engineFor = { 'phone-chromium':'chromium', 'desktop-chromium':'chromium', 'phone-webkit':'webkit' };
const pass = ['CI','GITHUB_ACTIONS','GITHUB_WORKSPACE','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','GITHUB_SHA',
  'BW_UI_WORKERS','BW_UI_SUITES','BW_SCENES','BW_SCENE_PROFILES','BW_UI_SESSION_PROFILE',
  'BW_EVERYDAY','BW_BROWSER_RETRY_INPUT','BW_ALERT_DIR','BW_VERIFY_JOB',
  'BW_NEIGHBOUR_DIR','BW_NEIGHBOUR_SOURCE'];

function checkLock(lock, installed, node, expected) {
  assert.equal(node,expected,'Use the reviewed Node runtime.');
  for (const name of ['@playwright/test','playwright','playwright-core']) {
    assert.equal(lock.packages['node_modules/'+name].version,version,'Review the pinned Playwright image on lock changes.');
    assert.equal(installed(name),version,'Installed Playwright does not match the pinned image.');
  }
}

// 2 x 240s pull + 10s inspection + 60s launch probe < 600s setup limit.
// The verifier never enters this recovery loop.
function acquire(docker) {
  for (let attempt=1;attempt<=2;attempt++) {
    const result = docker(['pull','--platform=linux/amd64',image],240000);
    const detail = (result.stderr || '')+'\n'+(result.stdout || '');
    if (!result.error && result.status === 0) break;
    const transient = result.error?.code === 'ETIMEDOUT' ||
      (!result.error && !result.signal &&
       /timed? out|timeout|connection (?:reset|refused)|context deadline exceeded|unexpected EOF|service unavailable|bad gateway|temporary failure|no such host|network is unreachable|too many requests|(?:status(?: code)?|HTTP\S*)[: ]+(?:429|50[0234])\b/i.test(detail));
    assert(attempt === 1 && transient && !/digest mismatch|failed to verify|unauthorized|denied|manifest unknown|certificate/i.test(detail),
      'Browser image acquisition stopped on attempt '+attempt+'.');
    console.warn('::warning::Transient browser image download failure. Retrying setup once before running tests.');
  }
  const result = docker(['image','inspect','--format','{{.Id}}',image],10000);
  assert(!result.error && result.status === 0 && result.stdout.trim() === config,
    'The downloaded image does not match the reviewed configuration.');
}

function invocation(args, {env,uid,gid,node,workspace,cwd}) {
  const linux = path.posix;
  const prepare = args[0] === 'prepare';
  assert(['chromium','webkit'].includes(env.BW_BROWSER_ENGINE),'Unknown browser engine.');
  assert(Number.isSafeInteger(uid) && uid > 0 && Number.isSafeInteger(gid) && gid > 0);
  assert(linux.isAbsolute(workspace) && cwd === linux.join(workspace,'game') && linux.isAbsolute(node));
  const command = ['run','--rm','--init','--pull=never','--platform=linux/amd64',
    '--network=none','--shm-size=1g','--cap-drop=ALL','--security-opt=no-new-privileges',
    // offline-restart.js creates ../work/pwa-* as the unprivileged runner.
    // Isolate it from the host. The review receipt has its own nested bind.
    '--tmpfs',linux.join(workspace,'work')+':rw,nosuid,nodev,mode=1777',
    '--user',uid+':'+gid,'--workdir',cwd,'-e','HOME=/tmp','-e','PLAYWRIGHT_BROWSERS_PATH=/ms-playwright',
    '-v',node+':/usr/local/bin/node:ro','-v',cwd+':'+cwd+(prepare ? ':ro' : '')];
  if (prepare) {
    assert.equal(args.length,1);
    return [...command,image,'node','test/browser-runtime.js','probe',env.BW_BROWSER_ENGINE,process.versions.node];
  }
  const [script,project,shard,flag,receipt] = args;
  assert(script === 'test/browser-shard.js' && engineFor[project] === env.BW_BROWSER_ENGINE &&
    /^(?:1\/1|[12]\/2|[1-4]\/4|[1-6]\/6)$/.test(shard),'Incorrect browser shard.');
  if (args.length === 5) {
    const out = linux.join(workspace,'work','branch-verification');
    assert(flag === '--receipt' && receipt === linux.join(out,'browser-execution.json'));
    assert(!env.BW_BROWSER_RETRY_INPUT || env.BW_BROWSER_RETRY_INPUT === linux.join(out,'browser-initial','result.json'));
    assert(env.BW_ALERT_DIR && env.BW_ALERT_DIR === linux.join(env.RUNNER_TEMP,'bw-browser-feedback'));
    for (const dir of [out,env.BW_ALERT_DIR]) command.push('-v',dir+':'+dir);
  } else {
    assert(args.length === 3 && !env.BW_ALERT_DIR && !env.BW_BROWSER_RETRY_INPUT);
    assert(!env.BW_NEIGHBOUR_DIR || env.BW_NEIGHBOUR_DIR === linux.join(cwd,'nightly-observations'));
  }
  for (const key of pass) if (Object.hasOwn(env,key)) command.push('-e',key);
  return [...command,image,'node',...args];
}

async function probe(engine,node) {
  assert.equal(process.versions.node,node,'The host Node binary is required.');
  assert(['chromium','webkit'].includes(engine));
  await probeProfile(require('playwright')[engine], path.join(root,'work'));
}

// Probe the real persistent-profile location and packaged codecs. An unavailable
// audio implementation must not silently convert a Linux audio check to a no-op.
async function probeProfile(engine, work) {
  const profile = fs.mkdtempSync(path.join(work,'pwa-probe-'));
  const url = 'http://localhost:8781/';
  const samples = ['art/fx/s_click.wav','art/mu/m_tallyport.mp3'];
  try {
    for (const phase of ['write','read']) {
      const context = await engine.launchPersistentContext(profile,{headless:true,timeout:20000});
      try {
        const page = await context.newPage();
        await page.route(url+'**', async route => {
          const file = route.request().url().slice(url.length);
          if (!file) return route.fulfill({contentType:'text/html',body:'<button>Play</button>'});
          if (samples.includes(file)) return route.fulfill({path:path.join(game,'dist',file)});
          return route.abort();
        });
        await page.goto(url,{timeout:5000});
        if (phase === 'write') {
          await page.evaluate(() => {
            localStorage.setItem('bw-runtime-probe','ready');
            document.querySelector('button').onclick = () => {
              const ctx = new (window.AudioContext || window.webkitAudioContext)();
              window.ready = ctx.resume().then(()=>ctx);
            };
          });
          await page.click('button',{timeout:5000});
          const durations = await page.evaluate(async files => {
            const ctx = await window.ready;
            if (ctx?.state !== 'running' || !(window.OfflineAudioContext || window.webkitOfflineAudioContext))
              throw Error('Web Audio unavailable');
            const lengths = [];
            for (const file of files) {
              const response = await fetch(file);
              if (!response.ok) throw Error('Missing packaged audio');
              lengths.push((await ctx.decodeAudioData(await response.arrayBuffer())).duration);
            }
            await ctx.close();
            return lengths;
          },samples);
          assert(durations.length===samples.length && durations.every(n=>Number.isFinite(n) && n>0));
          console.log('Runtime probe',engine.name(),context.browser()?.version(),version,process.versions.node,'WAV/MP3 seconds',durations);
        } else {
          assert.equal(await page.evaluate(()=>localStorage.getItem('bw-runtime-probe')),'ready');
        }
      } finally { await context.close(); }
    }
  } finally { fs.rmSync(profile,{recursive:true,force:true}); }
}

function launch(args, settings, docker) {
  const command = invocation(args,settings);
  const prepare = args[0] === 'prepare';
  if (prepare) acquire(docker);
  const run = docker(command,prepare ? 60000 : undefined);
  if (run.error) throw run.error;
  assert.equal(run.status,0,prepare ? 'Browser readiness probe failed.' : 'Browser shard failed.');
}

function runProfile(args, settings, container, native) {
  if (settings.env.BW_BROWSER_ENGINE !== 'chromium') return launch(args,settings,container);
  // Chromium's native setup already takes seconds. Keep its installer and
  // process environment. Validate the same case and receipt arguments first.
  invocation(args,settings);
  const command = args[0] === 'prepare'
    ? ['node_modules/@playwright/test/cli.js','install','--with-deps','chromium'] : args;
  const result = native(command);
  if (result.error) throw result.error;
  assert.equal(result.status,0,'Native Chromium command failed.');
}

function docker(args,timeout) {
  const capture = args[0] !== 'run';
  const result = spawnSync('docker',args,{timeout,killSignal:'SIGKILL',encoding:'utf8',
    stdio:capture ? 'pipe' : 'inherit'});
  if (capture && (result.error || result.status !== 0))
    console.error('Image setup failed',result.error?.code || result.status,(result.stderr || '').slice(-1024));
  return result;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === 'probe') probe(args[1],args[2]).catch(e=>{console.error(e);process.exitCode=1;});
  else {
    assert(process.platform === 'linux' && process.arch === 'x64' && process.cwd() === game);
    checkLock(require('../package-lock.json'),name=>require('../node_modules/'+name+'/package.json').version,
      process.versions.node,fs.readFileSync(path.join(root,'.node-version'),'utf8').trim());
    runProfile(args,{env:process.env,uid:process.getuid(),gid:process.getgid(),
      node:process.execPath,workspace:root,cwd:game},docker,
      command=>spawnSync(process.execPath,command,{stdio:'inherit'}));
  }
}

module.exports = {image,config,version,checkLock,launch,invocation,probeProfile,runProfile};
