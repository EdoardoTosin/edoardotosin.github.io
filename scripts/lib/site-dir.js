#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseYaml } = require('./parse-yaml');

const ROOT_DIR = path.resolve(__dirname, '../..');
const DEFAULT_SITE_DIR = '_site';

function getSiteDir(rootDir = ROOT_DIR) {
  const configPath = path.join(rootDir, '_config.yml');
  let destination = DEFAULT_SITE_DIR;

  if (fs.existsSync(configPath)) {
    const config = parseYaml(fs.readFileSync(configPath, 'utf8'));

    if (config && typeof config.destination === 'string' && config.destination.trim()) {
      destination = config.destination.trim();
    }
  }

  return path.resolve(rootDir, destination);
}

module.exports = {
  ROOT_DIR,
  getSiteDir,
};
