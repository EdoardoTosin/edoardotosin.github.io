/**
 * @jest-environment node
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { minifySite } = require('../../scripts/assets/minify');
const { makeTree, removeTree } = require('./helpers');

let root;

beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}));
afterEach(() => {
  jest.restoreAllMocks();
  removeTree(root);
});

const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('minifies first-party files only', async () => {
  const source = 'const  value = 1;\n';
  root = makeTree({
    'assets/js/app.js': source,
    'assets/js/mermaid.min.js': source,
    'assets/css/fonts.css': 'a {\n  color: red;\n}\n',
    'assets/css/main.css': 'a {\n}\n',
  });

  await expect(minifySite(root)).resolves.toEqual({ js: ['app.js'], css: ['fonts.css'] });
  expect(read('assets/js/app.js').length).toBeLessThan(source.length);
  expect(read('assets/js/mermaid.min.js')).toBe(source);
  expect(read('assets/css/main.css')).toBe('a {\n}\n');
});

test('fails when the site is not built', async () => {
  root = makeTree();
  await expect(minifySite(root)).rejects.toThrow('No assets found');
});

test('keeps the original on a syntax error', async () => {
  root = makeTree({ 'assets/js/bad.js': 'const = ;' });
  await expect(minifySite(root)).rejects.toThrow();
  expect(read('assets/js/bad.js')).toBe('const = ;');
});
