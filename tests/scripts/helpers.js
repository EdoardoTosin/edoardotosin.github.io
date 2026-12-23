'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function makeTree(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'site-test-'));

  for (const [name, contents] of Object.entries(files)) {
    const filePath = path.join(root, name);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, contents);
  }

  return root;
}

function removeTree(root) {
  fs.rmSync(root, { recursive: true, force: true });
}

module.exports = { makeTree, removeTree };
