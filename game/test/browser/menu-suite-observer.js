'use strict';

const fs = require('node:fs/promises');
const {observedSample} = require('../menu-suite-evidence');
const {sizes} = require('../menu-gallery-register');

function observerOptions(environment = process.env) {
  const mode = environment.BW_MENU_OBSERVE;
  if (!mode) return null;
  if (mode !== 'routes' && mode !== 'geometry') throw Error('BW_MENU_OBSERVE must be routes or geometry');
  const size = environment.BW_MENU_OBSERVE_SIZE;
  const viewport = sizes.find(pair => pair.join('x') === size);
  if (size && (mode !== 'geometry' || !viewport)) throw Error('Choose a planned size for geometry replay');
  return {mode, viewport};
}

function observeDocument(mode) {
  // Only the local game documents participate. The scenario wrapper and
  // external frames have no menu surface and receive no event listeners.
  if (location.origin !== 'http://localhost' && location.hostname !== 'localhost' &&
      location.hostname !== '127.0.0.1') return;
  const start = () => {
    const host = document.getElementById('registered-menu');
    if (!host || typeof window.recordMenuObservation !== 'function') return;
    const token = value => /^[a-z][a-z0-9_.-]{0,79}$/i.test(value || '') ? value : null;
    const selector = '[data-menu-page]';
    let last, hasPreviousMenu = false, pending = false, sent = 0;
    const boundary = node => node.closest('[hidden], [inert]');
    const send = event => {
      if (sent++ <= 300) void window.recordMenuObservation(sent === 301 ? {truncated: true} : event).catch(() => {});
    };
    function sample() {
      pending = false;
      const root = !boundary(host) ? [...host.querySelectorAll(selector)].find(node => !boundary(node)) : null;
      if (!root && !hasPreviousMenu) return;
      hasPreviousMenu = Boolean(root);
      const width = innerWidth, height = innerHeight;
      const visible = node => !boundary(node) && node.getClientRects().length !== 0;
      const section = root && [...root.querySelectorAll('[data-menu-section][aria-current="true"], select.menu-ui-picker')]
        .find(visible);
      const pageId = token(root?.dataset.menuPage);
      if (root && !pageId) return;
      const route = {
        pageId, family: token(root?.dataset.menuFamily),
        section: token(section?.tagName === 'SELECT' ? section.value : section?.dataset.menuSection),
        width, height,
      };
      let geometry;
      if (root && mode === 'geometry') {
        const box = node => {
          const {x, y, width, height} = node.getBoundingClientRect();
          return [x, y, width, height].map(value => Math.round(value * 10) / 10);
        };
        const panel = box(root);
        const header = root.querySelector('.menu-ui-header');
        const controls = [...root.querySelectorAll('button, select, input, a[href]')].filter(visible);
        const bounds = controls.map(box);
        const enabled = controls.map((control, index) => ({control, box: bounds[index]}))
          .filter(({control}) => !control.disabled && control.getAttribute('aria-disabled') !== 'true');
        geometry = {
          panel, header: header ? box(header) : null, controls: controls.length, enabled: enabled.length,
          under44: enabled.filter(({box: [, , w, h]}) => w < 44 || h < 44).length,
          overflowRegions: [...root.querySelectorAll('.menu-ui-content, .menu-inventory-grid')]
            .filter(visible).filter(node => node.scrollHeight > node.clientHeight + 1).length,
        };
      }
      const key = JSON.stringify([route, geometry]);
      if (key === last) return;
      last = key;
      send({...route, ...(geometry ? {geometry} : {})});
    }
    function schedule() {
      if (!pending && sent <= 300) {
        pending = true;
        requestAnimationFrame(sample);
      }
    }
    const schema = ['hidden', 'inert', 'aria-current', 'data-menu-page', 'data-menu-section'];
    new MutationObserver(schedule).observe(host, {attributes: true, attributeFilter: schema, childList: true, subtree: true});
    window.addEventListener('resize', schedule, {passive: true});
    schedule();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
}

function installMenuObservation(test, environment = process.env) {
  const options = observerOptions(environment);
  if (!options) return;
  const observations = new WeakMap();
  test.beforeEach(async ({context, page}, info) => {
    const evidence = {events: [], truncated: false};
    observations.set(info, evidence);
    await context.exposeBinding('recordMenuObservation', (_source, event) => {
      if (event.truncated || evidence.events.length >= 300) evidence.truncated = true;
      else {
        const sample = observedSample(event, options.mode);
        if (sample) evidence.events.push(sample);
      }
    });
    await context.addInitScript(observeDocument, options.mode);
    if (options.viewport) {
      const [width, height] = options.viewport;
      await page.setViewportSize({width, height});
    }
  });
  test.afterEach(async ({request}, info) => {
    const evidence = observations.get(info);
    if (!evidence?.events.length) return;
    const response = await request.get('/release.json');
    if (!response.ok()) throw Error('Cannot bind gallery observations to a packaged revision');
    const {commit, htmlSha256} = await response.json();
    if (!/^[a-f0-9]{40}$/.test(commit) || !/^[a-f0-9]{64}$/.test(htmlSha256)) throw Error('Invalid package revision');
    const fixture = info.titlePath.slice(1);
    const record = {
      revision: commit, htmlSha256, mode: options.mode, profile: info.project.name,
      file: info.file.split(/[\\/]/).at(-1), fixture,
      status: info.status, reviewer: 'Playwright (automated observation)', ...evidence,
    };
    await fs.writeFile(info.outputPath('menu-suite-observation.json'), JSON.stringify(record) + '\n');
  });
}

module.exports = {installMenuObservation, observerOptions, observeDocument};
