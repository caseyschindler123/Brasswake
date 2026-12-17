'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {PROFILES} = require('./scope-policy');

const safeToken = value => typeof value === 'string' && /^[a-z][a-z0-9_.-]{0,79}$/i.test(value);
const dimension = value => Number.isSafeInteger(value) && value > 0 && value <= 10000;
const count = value => Number.isSafeInteger(value) && value >= 0 && value <= 10000;
const rect = value => Array.isArray(value) && value.length === 4 && value.every(Number.isFinite);

function observedSample(event, mode) {
  if (!event || !dimension(event.width) || !dimension(event.height) ||
      (event.pageId !== null && !safeToken(event.pageId))) return null;
  const sample = {
    pageId: event.pageId, width: event.width, height: event.height,
    family: safeToken(event.family) ? event.family : null,
    section: safeToken(event.section) ? event.section : null,
  };
  if (mode !== 'geometry' || !sample.pageId) return sample;
  const geometry = event.geometry;
  if (!geometry || !rect(geometry.panel) || !(geometry.header === null || rect(geometry.header)) ||
      !['controls', 'enabled', 'under44', 'overflowRegions'].every(metric => count(geometry[metric]))) return null;
  const {panel, header, controls, enabled, under44, overflowRegions} = geometry;
  return {...sample, geometry: {panel, header, controls, enabled, under44, overflowRegions}};
}

function indexSuiteObservations(revision, records) {
  const routes = new Map();
  const runs = [];
  for (const record of records) {
    if (record.revision !== revision || !PROFILES.includes(record.profile) ||
        !['routes', 'geometry'].includes(record.mode) || !Array.isArray(record.fixture) ||
        !Array.isArray(record.events) || record.events.length > 300 ||
        !/^[a-f0-9]{64}$/.test(record.htmlSha256)) throw Error('Invalid or mixed package suite observation');
    const {mode, file, fixture, profile, status, evidenceFile, truncated, htmlSha256} = record;
    const run = {mode, file, fixture, profile, status, evidenceFile, truncated};
    runs.push(run);
    record.events.forEach((event, sequence) => {
      const sample = observedSample(event, mode);
      if (!sample) throw Error('Invalid recorded sample from ' + file);
      if (!sample.pageId) return;
      const key = JSON.stringify([sample.pageId, sample.section]);
      if (!routes.has(key)) routes.set(key, {pageId: sample.pageId, section: sample.section, navigation: [], geometry: []});
      const route = routes.get(key);
      const proof = {run: runs.length - 1, sequence, width: sample.width, height: sample.height};
      if (sample.geometry) route.geometry.push({...proof, measured: sample.geometry});
      else if (mode === 'routes') route.navigation.push(proof);
    });
    if (records[0].htmlSha256 !== htmlSha256) throw Error('Different package HTML hashes');
  }
  return {runs, routes: [...routes.values()].sort((a, b) => a.pageId.localeCompare(b.pageId)),
    historicalCredit: 0,
    limits: ['Observed navigation means a registered page rendered during a named existing test.',
      'This does not prove its entry intent, Back, Close, action side effects or a historical state variant.',
      'Geometry is the first distinct settled layout seen in the recorded viewport. No screenshot is implied.',
      'Local default Playwright contexts only. Hosted suites, new standalone contexts and physical devices are excluded.']};
}

function readSuiteObservations(root) {
  return fs.readdirSync(root, {recursive: true})
    .filter(file => path.basename(file) === 'menu-suite-observation.json')
    .sort().map(file => {
      const evidenceFile = path.join(root, file);
      return {...JSON.parse(fs.readFileSync(evidenceFile, 'utf8')), evidenceFile};
    });
}

module.exports = {observedSample, indexSuiteObservations, readSuiteObservations};
