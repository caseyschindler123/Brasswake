'use strict';

const {spawnSync} = require('node:child_process');
const path = require('node:path');
const files = require('./menu-node-inventory');
const run = spawnSync(process.execPath, ['--test', ...files], {
  cwd: path.resolve(__dirname, '..'), stdio: 'inherit',
});
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;
