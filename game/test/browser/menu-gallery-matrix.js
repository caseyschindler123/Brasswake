'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const {expect} = require('@playwright/test');
const {sizes, caseKey, plannedVariants} = require('../menu-gallery-plan');
const {auditSceneObservation} = require('../menu-route-coverage');
const {galleryEditors} = require('../menu-sql-inventory');
const {expectSharedSqlEditor} = require('./sql-editor-helper');

async function inspectMenu(menu) {
  return menu.evaluate(root => {
    const visible = node => node.getClientRects().length > 0 && !node.closest('[inert], [hidden]');
    const active = document.activeElement;
    const rectangle = node => {
      const {x, y, width, height} = node.getBoundingClientRect();
      return {x, y, width, height};
    };
    return {
      pageId: root.dataset.menuPage,
      family: root.dataset.menuFamily,
      box: rectangle(root),
      viewport: {width: innerWidth, height: innerHeight},
      focus: root.contains(active) ? {tag: active.tagName, actionId: active.dataset.menuAction} : null,
      sections: Array.from(root.querySelectorAll('[aria-current="true"], select.menu-ui-picker'))
        .filter(visible).map(node => node.value || node.dataset.menuSection),
      regions: Array.from(root.querySelectorAll('.menu-ui-content, [data-menu-list-kind]')).filter(visible)
        .map(node => ({kind: node.dataset.menuListKind, scroll: node.scrollTop,
          clientHeight: node.clientHeight, scrollHeight: node.scrollHeight, box: rectangle(node)})),
      controls: Array.from(root.querySelectorAll('button[data-menu-action], select.menu-ui-picker'))
        .filter(visible).map(node => ({
          actionId: node.dataset.menuAction,
          targetId: node.dataset.menuTarget,
          disabled: node.disabled || node.getAttribute('aria-disabled') === 'true',
          reason: node.getAttribute('title') ?? node.getAttribute('aria-describedby'),
          box: rectangle(node),
        })),
    };
  });
}

async function captureMenu(menu, inspection, page, info, identity, nativePanel = null) {
  const expected = identity && plannedVariants().find(row => row.key === caseKey(identity.id, identity.variant))?.expected;
  const workspaceEvidence = expected?.workspaceEvidence;
  const sqlRoute = galleryEditors.get(identity?.id);
  if (sqlRoute) await expectSharedSqlEditor(menu, sqlRoute);
  if (workspaceEvidence === 'battle-tables') {
    const region = menu.getByRole('region', {name: 'Tables and columns', exact: true});
    await expect(region.getByRole('table').first()).toBeVisible();
  } else if (workspaceEvidence === 'shown-answer') {
    const price = menu.locator('.sql-assist-status');
    await expect(price).toBeVisible();
    await expect(price).toHaveAttribute('aria-live', 'polite');
    await expect(price).toHaveText('Assist 3 · −45% XP · −15% damage');
  }
  const sampled = await menu.evaluate((root, nativePanel) => {
    const rect = node => {
      const {left, top, width, height, right, bottom} = node.getBoundingClientRect();
      return {left, top, right, bottom, width, height};
    };
    const fits = box => box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1;
    const title = root.querySelector('.menu-ui-header');
    const findings = [];
    const panel = rect(root);
    const header = title && rect(title);
    if (!fits(panel)) findings.push('Panel extends outside the viewport');
    if (!nativePanel && (!header || Math.abs(header.height - 44) > 1 || !fits(header))) findings.push('Header fails the 44 px geometry');
    const controls = [...root.querySelectorAll('button, select, input, a[href]')].flatMap(node => {
      if (!node.getClientRects().length || node.closest('[hidden], [inert]')) return [];
      const box = rect(node);
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      const hit = node.contains(document.elementFromPoint(x, y));
      const disabled = node.disabled || node.getAttribute('aria-disabled') === 'true';
      const label = node.getAttribute('aria-label') || node.innerText?.trim() || node.getAttribute('title') || null;
      if (!disabled && (box.width < 43.5 || box.height < 43.5)) findings.push('Small control ' + (label || node.dataset.menuAction));
      return [{actionId: node.dataset.menuAction,
        group: node.dataset.menuGroup ?? node.closest('[data-menu-group]')?.dataset.menuGroup,
        box, hitAtRest: hit, disabled}];
    });
    const phase = nativePanel?.phaseSelector ? root.querySelector(nativePanel.phaseSelector)?.textContent.trim() : root.dataset.phase;
    const measuredNative = nativePanel ? {id: root.id, phase, viewport: {width: innerWidth, height: innerHeight}} : {};
    return {panel, header, controls, findings, ...measuredNative};
  }, nativePanel);
  const capture = evidencePath(info, identity, 'menu-gallery-state.png');
  await fs.mkdir(path.dirname(capture), {recursive: true});
  await page.screenshot({path: capture, animations: 'disabled'});
  await info.attach('menu-gallery-state', {path: capture, contentType: 'image/png'});
  return {capture, inspection: {...inspection, ...sampled, ...(workspaceEvidence ? {workspaceEvidence} : {})}};
}

async function captureNativePanel(panel, page, info, identity) {
  const target = plannedVariants().find(row => row.key === caseKey(identity.id, identity.variant));
  const expected = target?.expected.nativePanel;
  if (!expected) throw Error('No reviewed native panel for ' + identity.id);
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('id', expected.id);
  if (expected.phaseSelector) await expect(panel.locator(expected.phaseSelector)).toHaveText(expected.phase);
  else await expect(panel).toHaveAttribute('data-phase', expected.phase);
  const evidence = await captureMenu(panel, {}, page, info, identity, expected);
  expect(evidence.inspection.phase).toBe(expected.phase);
  if (expected.interactive) expect(evidence.inspection.controls.length).toBeGreaterThan(0);
  return evidence;
}

async function inspectOccupiedArt(kit) {
  const wells = kit.locator('[data-inventory-group="poles"], [data-inventory-group="lures"]').getByRole('button');
  await expect(wells).toHaveCount(3);
  return wells.evaluateAll(async buttons => Promise.all(buttons.map(async button => {
    const slot = button.querySelector('.menu-inventory-art');
    const asset = slot?.firstElementChild;
    const name = button.getAttribute('aria-label');
    if (!asset || slot.hidden) return {name, rendered: false, reason: 'No art in occupied slot'};
    const style = getComputedStyle(asset);
    const box = asset.getBoundingClientRect(), bounds = slot.getBoundingClientRect();
    const overlaps = Math.min(box.right, bounds.right) > Math.max(box.left, bounds.left) &&
      Math.min(box.bottom, bounds.bottom) > Math.max(box.top, bounds.top);
    if (!overlaps || box.width <= 0 || box.height <= 0 || style.visibility !== 'visible' ||
        Number(style.opacity) === 0) return {name, rendered: false, reason: 'Art has no visible area in slot'};
    const url = asset instanceof HTMLImageElement ? asset.currentSrc || asset.src :
      /^url\(["\']?(.*?)["\']?\)$/.exec(style.backgroundImage)?.[1];
    if (!url) return {name, rendered: false, reason: 'No image or sprite background'};
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      return {name, rendered: image.naturalWidth > 0, asset: new URL(url, location.href).pathname};
    } catch {
      return {name, rendered: false, reason: 'Image did not decode'};
    }
  })));
}

function evidencePath(info, identity, name) {
  if (!identity) return info.outputPath(name);
  const key = caseKey(identity.id, identity.variant);
  if (!plannedVariants().some(row => row.key === key)) throw Error('Unknown gallery evidence identity ' + key);
  return info.outputPath(key, name);
}

async function writeEvidence(page, info, evidence) {
  const response = await page.request.get('/release.json');
  expect(response.ok()).toBe(true);
  const {commit, htmlSha256} = await response.json();
  expect(commit).toMatch(/^[a-f0-9]{40}$/);
  expect(htmlSha256).toMatch(/^[a-f0-9]{64}$/);
  const {width, height} = page.viewportSize();
  const record = {...evidence, revision: commit, htmlSha256, width, height,
    profile: info.project.name, reviewer: 'Playwright (automated)',
    measuredBy: evidence.sceneObservation
      ? (evidence.inspection ? 'Native panel geometry and executed journey' : 'Executed native gesture')
      : 'Registered menu geometry and executed journey'};
  const file = evidencePath(info, evidence, 'menu-gallery-observation.json');
  await fs.mkdir(path.dirname(file), {recursive: true});
  await fs.writeFile(file, JSON.stringify(record, null, 2) + '\n', {flag: 'wx'});
  await info.attach(caseKey(evidence.id, evidence.variant) + '-menu-gallery-observation', {path: file, contentType: 'application/json'});
}

async function writeObservation(page, info, evidence) {
  const {observation, ...artifacts} = evidence;
  const route = entry => entry ? {pageId: entry.pageId, section: entry.section ?? null} : null;
  const entry = route(observation.entry);
  if (observation.exitProtection) entry.instanceId = observation.entry.instanceId;
  await writeEvidence(page, info, {
    ...artifacts, variant: evidence.variant ?? observation.variant ?? 'default',
    observation: {entry, caller: route(observation.caller), back: route(observation.back),
      ...(observation.exitProtection ? {exitProtection: observation.exitProtection} : {}),
      state: observation.state,
      restoredScene: Boolean(observation.scene) && observation.close === observation.scene},
  });
}

async function writeSceneObservation(page, info, {fixture, observation, capture, inspection, surface = page}) {
  const registered = surface.locator('#registered-menu');
  await expect(registered).toHaveCount(1);
  await expect(registered.locator('[data-menu-page]:visible')).toHaveCount(0);
  expect(auditSceneObservation(observation)).toEqual([]);
  const {id, variant = 'default', gesture, outcome} = observation;
  await writeEvidence(page, info, {id, variant, fixture, capture, inspection,
    sceneObservation: {gesture, outcome, noVisibleRegisteredPage: true},
  });
}

// Startup has no invoking world scene. Use route instances for Back and verify
// a terminal entry against the rendered game after invoking the real control.
async function writeStartupObservation(page, info, evidence) {
  const {observation, ...artifacts} = evidence;
  const {entry, caller, after, result} = observation;
  const sameRoute = (a, b) => a?.pageId === b?.pageId && a?.section === b?.section &&
    Number.isSafeInteger(a?.instanceId) && a.instanceId === b?.instanceId;
  const definition = plannedVariants().find(row => row.id === evidence.id && row.variant === (evidence.variant ?? observation.variant ?? 'default'));
  expect(definition?.owner).toBe('K');
  expect(entry?.pageId).toBe(definition.expected.pageId);
  const expectedState = definition.expected.state ?? definition.expected.fixture;
  if (expectedState) expect(observation.state).toBe(expectedState);
  if (result === 'back') {
    expect(entry.callerInstanceId).toBe(caller?.instanceId);
    expect(sameRoute(caller, after)).toBe(true);
  } else if (result === 'guarded') {
    expect(sameRoute(entry, after)).toBe(true);
  } else {
    expect(result).toBe('terminal-entry');
    expect(after).toBeNull();
    await expect(page.locator('#app:not([inert])')).toBeVisible();
    await expect(page.locator('#registered-menu [data-menu-page^="start."]:visible')).toHaveCount(0);
  }
  await writeEvidence(page, info, {
    ...artifacts, variant: evidence.variant ?? observation.variant ?? 'default',
    observation: {entry: {pageId: entry.pageId, section: entry.section ?? null}, state: observation.state, startupResult: result},
  });
}

module.exports = {sizes, inspectMenu, captureMenu, captureNativePanel, inspectOccupiedArt, writeObservation, writeSceneObservation, writeStartupObservation};
