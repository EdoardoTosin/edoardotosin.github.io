'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs
  .readFileSync(path.resolve(__dirname, '../../sw.js'), 'utf8')
  .replace(/^---[\s\S]*?---\n/, '')
  .replace(/\{\{\s*"([^"]*)"[^}]*\}\}/g, '$1')
  .replace(/\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}/g, '');

const response = (body, ok = true) => ({ body, ok, clone: () => response(body, ok) });

function load(fetch) {
  const stores = new Map();
  const handlers = {};
  const open = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return Promise.resolve({
      match: (req) => Promise.resolve(store.get(req.url ?? req)),
      put: (req, res) => Promise.resolve(store.set(req.url, res)),
      keys: () => Promise.resolve([...store.keys()]),
      delete: (key) => Promise.resolve(store.delete(key)),
    });
  };
  const caches = {
    open,
    keys: () => Promise.resolve([...stores.keys()]),
    delete: (name) => Promise.resolve(stores.delete(name)),
    match: (url) => Promise.resolve(response(`cached ${url}`)),
  };
  const self = {
    location: { origin: 'https://me.test' },
    clients: { claim() {} },
    skipWaiting() {},
    addEventListener: (type, handler) => (handlers[type] = handler),
  };
  vm.runInNewContext(SOURCE, { self, caches, fetch, URL, Response });
  return { handlers, open, stores };
}

function request(handlers, url, destination = 'document', method = 'GET') {
  let reply;
  handlers.fetch({ request: { url, destination, method }, respondWith: (value) => (reply = value) });
  return reply;
}

const settle = () => new Promise((resolve) => setImmediate(resolve));
const offline = () => Promise.reject(new Error('offline'));
const PAGE = 'https://me.test/a';

test('ignores other origins and methods', () => {
  const { handlers } = load(offline);
  expect(request(handlers, 'https://other.test/a')).toBeUndefined();
  expect(request(handlers, PAGE, 'document', 'POST')).toBeUndefined();
});

test('falls back to the offline page', async () => {
  const { handlers } = load(offline);
  await expect(request(handlers, PAGE)).resolves.toMatchObject({ body: 'cached /offline.html' });
});

test('serves a visited page offline', async () => {
  let online = true;
  const { handlers } = load(() => (online ? Promise.resolve(response('live')) : offline()));
  await request(handlers, PAGE);
  await settle();
  online = false;
  await expect(request(handlers, PAGE)).resolves.toMatchObject({ body: 'live' });
});

test('does not cache error pages', async () => {
  const { handlers, stores } = load(() => Promise.resolve(response('404', false)));
  await request(handlers, PAGE);
  await request(handlers, 'https://me.test/a.css', 'style');
  await settle();
  expect([...stores.values()].every((store) => store.size === 0)).toBe(true);
});

test('activation keeps saved articles only', async () => {
  const { handlers, open, stores } = load(offline);
  await open('jekyll-saved-articles');
  await open('jekyll-pages-old');
  let done;
  handlers.activate({ waitUntil: (value) => (done = value) });
  await done;
  expect([...stores.keys()]).toEqual(['jekyll-saved-articles']);
});
