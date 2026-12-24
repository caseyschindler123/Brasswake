require('./test/browser-path');
const { defineConfig } = require('@playwright/test');
const live = process.env.BW_LIVE === '1';
const selectedSuites = require('./test/ui-suites').suitesFromEnvironment();
const port = process.env.BW_TEST_PORT || (process.env.GITHUB_ACTIONS === 'true' ? '8781' : '0');
const localURL = port === '0' ? undefined : 'http://localhost:' + port;
const trace = !process.env.CI && !process.env.GITHUB_ACTIONS && process.env.BRASSWAKE_LOCAL_BROWSER_TRACE === 'off'
  ? 'off' : 'retain-on-failure';
const phone = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1,
  isMobile: true, hasTouch: true };
// Windows headless Chromium can otherwise write debug.log beside the executable
// or into the checkout. Use the per-check destination supplied by the verifier.
const chromium = { browserName:'chromium', ...(process.platform==='win32'&&process.env.CHROME_LOG_FILE
  ? {launchOptions:{args:['--enable-logging','--log-file='+process.env.CHROME_LOG_FILE]}} : {}) };
// GPU and audio subprocesses can ignore the log switch and fall back to
// ./debug.log. In an isolated Windows check the worker inherits a private
// temporary directory. Leave discovery, the server and ordinary runs alone.
if(process.platform==='win32'&&process.env.TEST_WORKER_INDEX!==undefined){
  const path=require('node:path'), scratch=require('node:os').tmpdir();
  if(process.env.CHROME_LOG_FILE===path.join(scratch,'chrome.log')&&path.isAbsolute(scratch)&&
    path.basename(scratch).startsWith('bw-'))process.chdir(scratch);
}
const sceneProfiles=process.env.BW_SCENE_PROFILES?JSON.parse(process.env.BW_SCENE_PROFILES):require('./test/scope-policy').PROFILES;
if(!Array.isArray(sceneProfiles)||!sceneProfiles.length||sceneProfiles.some(p=>!require('./test/scope-policy').PROFILES.includes(p)))throw Error('Invalid capture profiles');
const webkitSession = live ? undefined : require('./test/release-session').webkitGrep();
const chromiumSession = live ? undefined : require('./test/release-session').chromiumGrep();

module.exports = defineConfig({
  testDir: './test/browser',
  testMatch: live ? 'live.spec.js' : ['ui.spec.js', ...(selectedSuites.includes('first-day') ? ['story-flow.spec.js'] : [])],
  timeout: live ? 180000 : 60000,
  expect: { timeout: 15000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: process.env.BW_UI_WORKERS ? Number(process.env.BW_UI_WORKERS) : 2,
  outputDir: live ? 'test-results-live' : 'test-results',
  reporter: [['list'], ['html', { outputFolder: live ? 'playwright-report-live' : 'playwright-report', open: 'never' }],
    ...(!live && (process.env.GITHUB_ACTIONS === 'true' || process.env.BW_BROWSER_EXECUTION_EVENTS)
      ? [['./test/browser-cost.js']] : []),
    ...(process.env.BW_BROWSER_EXECUTION_EVENTS ?
      [['./test/browser-execution-reporter.js', { file:process.env.BW_BROWSER_EXECUTION_EVENTS }]] : [])],
  use: {
    ...(live ? { baseURL:process.env.BW_BASE_URL } : localURL ? { baseURL:localURL } : {}),
    actionTimeout: 15000,
    navigationTimeout: 45000,
    trace,
    screenshot: 'only-on-failure',
  },
  projects: live ? [{ name: 'live-phone-chromium', use: { ...chromium, ...phone } }] : [
    { name: 'phone-chromium', grep:chromiumSession, grepInvert:sceneProfiles.includes('phone-chromium')?undefined:/visual scene:/, use: { ...chromium, ...phone } },
    { name: 'phone-webkit', grep:webkitSession, grepInvert:sceneProfiles.includes('phone-webkit')?undefined:/visual scene:/, use: { browserName: 'webkit', ...phone } },
    { name: 'desktop-chromium', grep:chromiumSession, grepInvert:sceneProfiles.includes('desktop-chromium')?undefined:/visual scene:/, use: { ...chromium, viewport: { width: 1280, height: 800 } } },
  ],
  webServer: live ? undefined : {
    command: 'node test/server.js',
    ...(localURL ? { url:localURL + '/__health' } : {
      // The listening server gets its port from the OS. Playwright passes its
      // published URL into the workers' built-in baseURL fixture.
      env: { BW_TEST_PORT:'0' },
      wait: { stdout: /^Browser fixture: (?<PLAYWRIGHT_TEST_BASE_URL>http:\/\/localhost:\d+)\r?\n/m },
    }),
    reuseExistingServer: false,
    timeout: 15000,
  },
});
