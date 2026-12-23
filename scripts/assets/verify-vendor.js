#!/usr/bin/env node
'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT_DIR } = require('../lib/site-dir');
const { VENDOR_DIR, VENDOR_ASSETS } = require('../lib/vendor-assets');

function verifyAssets(rootDir = ROOT_DIR, assets = VENDOR_ASSETS) {
  const targets = assets.map(({ target }) => `${VENDOR_DIR}/${target}`);
  const missing = targets.filter((target) => !fs.existsSync(path.join(rootDir, target)));

  if (missing.length > 0) {
    throw new Error(`Missing vendor assets: ${missing.join(', ')}`);
  }

  let status;

  try {
    status = execFileSync('git', ['status', '--porcelain', '--', ...targets], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    const reason = error.stderr?.trim() || error.message;
    throw new Error(`Cannot run git status: ${reason}`, { cause: error });
  }

  if (status.trim()) {
    throw new Error(`Uncommitted vendor assets:\n${status.trimEnd()}`);
  }
}

function main() {
  try {
    verifyAssets();
    console.log('Vendor assets verified.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { verifyAssets };
