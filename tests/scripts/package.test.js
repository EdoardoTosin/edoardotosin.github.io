'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { scripts } = require('../../package.json');

const ROOT = path.resolve(__dirname, '../..');
const entries = Object.entries(scripts);

test.each(entries)('%s avoids shell-specific syntax', (_name, command) => {
  expect(command).not.toMatch(/['"`;|$]|\b(rm|cp|mv|export)\s|(^|&&\s*)\w+=/);
});

test.each(entries)('%s references existing scripts and files', (_name, command) => {
  for (const [, name] of command.matchAll(/npm run ([\w:-]+)/g)) {
    expect(scripts).toHaveProperty([name]);
  }

  for (const [, file] of command.matchAll(/node (\S+\.js)/g)) {
    expect(fs.existsSync(path.join(ROOT, file))).toBe(true);
  }
});

test.each(entries)('%s calls bundle without a wrapper', (_name, command) => {
  for (const step of command.split('&&')) {
    if (/\bbundle\b/.test(step)) expect(step.trim()).toMatch(/^bundle exec /);
  }
});
