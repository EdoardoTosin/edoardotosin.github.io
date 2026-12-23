'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { syncAssets } = require('../../scripts/assets/sync-vendor');
const { verifyAssets } = require('../../scripts/assets/verify-vendor');
const { makeTree, removeTree } = require('./helpers');

const ASSETS = [{ source: 'vendor-src/lib.js', target: 'lib.min.js' }];
const TARGET = 'assets/js/lib.min.js';

let root;

beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}));
afterEach(() => {
  jest.restoreAllMocks();
  removeTree(root);
});

function git(...args) {
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], {
    cwd: root,
    stdio: 'ignore',
  });
}

function makeRepo(files) {
  root = makeTree(files);
  git('init');
  git('add', '-A');
  git('commit', '-m', 'init', '--allow-empty');
}

describe('syncAssets', () => {
  test('reports new, unchanged, then updated', async () => {
    root = makeTree({ 'vendor-src/lib.js': 'one' });
    await expect(syncAssets(root, ASSETS)).resolves.toMatchObject({ new: 1 });
    await expect(syncAssets(root, ASSETS)).resolves.toMatchObject({ unchanged: 1 });
    fs.writeFileSync(path.join(root, 'vendor-src/lib.js'), 'two');
    await expect(syncAssets(root, ASSETS)).resolves.toMatchObject({ updated: 1 });
    expect(fs.readFileSync(path.join(root, TARGET), 'utf8')).toBe('two');
  });

  test('copies bytes exactly, including CRLF', async () => {
    root = makeTree({ 'vendor-src/lib.js': 'a\r\nb' });
    await syncAssets(root, ASSETS);
    expect(fs.readFileSync(path.join(root, TARGET), 'utf8')).toBe('a\r\nb');
  });

  test('rejects a missing source', async () => {
    root = makeTree();
    await expect(syncAssets(root, ASSETS)).rejects.toThrow('Cannot read source');
  });

  test('rejects an unreadable destination', async () => {
    root = makeTree({ 'vendor-src/lib.js': 'one', [`${TARGET}/keep`]: '' });
    await expect(syncAssets(root, ASSETS)).rejects.toThrow('Cannot read destination');
  });
});

describe('verifyAssets', () => {
  test('passes when committed', () => {
    makeRepo({ [TARGET]: 'one' });
    expect(() => verifyAssets(root, ASSETS)).not.toThrow();
  });

  test('ignores uncommitted first-party files', () => {
    makeRepo({ [TARGET]: 'one' });
    fs.writeFileSync(path.join(root, 'assets/js/main.js'), 'edit');
    expect(() => verifyAssets(root, ASSETS)).not.toThrow();
  });

  test('fails on a modified asset', () => {
    makeRepo({ [TARGET]: 'one' });
    fs.writeFileSync(path.join(root, TARGET), 'two');
    expect(() => verifyAssets(root, ASSETS)).toThrow('Uncommitted vendor assets');
  });

  test('fails on an untracked asset', () => {
    makeRepo({});
    fs.mkdirSync(path.join(root, 'assets/js'), { recursive: true });
    fs.writeFileSync(path.join(root, TARGET), 'one');
    expect(() => verifyAssets(root, ASSETS)).toThrow('Uncommitted vendor assets');
  });

  test('fails on a missing asset', () => {
    root = makeTree();
    expect(() => verifyAssets(root, ASSETS)).toThrow('Missing vendor assets');
  });

  test('fails clearly outside a git repository', () => {
    root = makeTree({ [TARGET]: 'one' });
    expect(() => verifyAssets(root, ASSETS)).toThrow('Cannot run git status');
  });
});
