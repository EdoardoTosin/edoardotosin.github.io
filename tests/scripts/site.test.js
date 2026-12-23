'use strict';

const path = require('node:path');
const { discoverPages } = require('../../scripts/lib/discover-pages');
const { getSiteDir, ROOT_DIR } = require('../../scripts/lib/site-dir');
const { readSitePage, fetchPage } = require('../../scripts/audits/accessibility');
const { makeTree, removeTree } = require('./helpers');

let root;

afterEach(() => root && removeTree(root));

const page = (permalink, eol = '\n') => ['---', `permalink: ${permalink}`, '---', ''].join(eol);

describe('discoverPages', () => {
  test('finds permalinks, skipping private and excluded folders', () => {
    root = makeTree({
      '_config.yml': 'exclude:\n  - docs\n  - "*.sh"\n',
      'pages/about.md': page('/about/'),
      'pages/crlf.html': page('/crlf/', '\r\n'),
      'plain.md': '# no front matter\n',
      'docs/a.md': page('/docs/'),
      '_drafts/b.md': page('/draft/'),
      'assets/c.html': page('/asset/'),
    });

    expect(discoverPages(root)).toEqual(['/', '/about/', '/crlf/']);
  });

  test('tolerates blank config and front matter', () => {
    root = makeTree({ '_config.yml': '# empty\n', 'blank.md': '---\n\n---\n' });
    expect(discoverPages(root)).toEqual(['/']);
  });

  test('scans the repository root by default', () => {
    expect(discoverPages()).toEqual(expect.arrayContaining(['/', '/about/', '/404.html']));
  });
});

describe('getSiteDir', () => {
  test('defaults to _site without a config', () => {
    root = makeTree();
    expect(getSiteDir(root)).toBe(path.join(root, '_site'));
  });

  test('honours destination', () => {
    root = makeTree({ '_config.yml': 'destination: " public "\n' });
    expect(getSiteDir(root)).toBe(path.join(root, 'public'));
  });

  test('ignores an empty config', () => {
    root = makeTree({ '_config.yml': '' });
    expect(getSiteDir(root)).toBe(path.join(root, '_site'));
  });

  test('resolves inside the repository by default', () => {
    expect(path.dirname(getSiteDir())).toBe(ROOT_DIR);
  });
});

describe('readSitePage', () => {
  test.each([
    ['/', 'index.html'],
    ['/about/', 'about/index.html'],
    ['/404.html', '404.html'],
    ['/slashless', 'slashless.html'],
    ['/caff%C3%A8/', 'caffè/index.html'],
  ])('maps %s to %s', (url, file) => {
    root = makeTree({ [file]: url });
    expect(readSitePage(url, root)).toBe(url);
  });

  test('reports missing output', () => {
    root = makeTree();
    expect(() => readSitePage('/nope/', root)).toThrow('Missing build output');
  });

  test('blocks encoded path traversal', () => {
    root = makeTree();
    expect(() => readSitePage('/..%2F..%2Fsecret.html', root)).toThrow('Invalid page path');
  });
});

test('fetchPage rejects foreign origins', async () => {
  await expect(fetchPage('https://example.com/')).rejects.toThrow('Unexpected page origin');
});
