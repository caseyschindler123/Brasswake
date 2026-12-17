'use strict';

const {readdirSync} = require('node:fs');

// Keep local protocol and CI in sync as feature owners add menu suites.
module.exports = readdirSync(__dirname)
  .filter(name => /^menu-[\w-]+\.test\.js$/.test(name))
  .sort()
  .map(name => 'test/' + name);
