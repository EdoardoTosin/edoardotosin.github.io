'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// jsdom is ESM-only, which Jest cannot require, so these scripts run against a small fake DOM.
const DIR = path.resolve(__dirname, '../../assets/js');
const read = (file) => fs.readFileSync(path.join(DIR, file), 'utf8');
const SCRIPTS = fs.readdirSync(DIR).filter((file) => file.endsWith('.js') && !/min|tex/.test(file));

function element(found = {}) {
  const attributes = {};
  const listeners = {};
  return {
    dataset: {},
    style: {},
    classList: { add() {}, remove() {} },
    setAttribute: (name, value) => (attributes[name] = value),
    getAttribute: (name) => attributes[name] ?? null,
    addEventListener: (type, listener) => (listeners[type] = listener),
    querySelector: (selector) => found[selector] ?? null,
    click: () => listeners.click(),
  };
}

function load(file, elements, extra = {}) {
  let ready;
  const document = {
    documentElement: element(),
    body: { appendChild() {}, removeChild() {} },
    getElementById: () => null,
    querySelectorAll: (selector) => elements[selector] ?? [],
    addEventListener: (type, listener) => type === 'DOMContentLoaded' && (ready = listener),
    dispatchEvent() {},
    ...extra,
  };
  vm.runInNewContext(read(file), {
    document,
    window: {},
    navigator: {},
    CustomEvent: class {},
    setTimeout() {},
    ...extra,
  });
  ready();
  return document;
}

test.each(SCRIPTS)('%s parses', (file) => {
  expect(() => new vm.Script(read(file))).not.toThrow();
});

test('theme toggle flips and stores the theme', () => {
  const stored = {};
  const button = element();
  const localStorage = { setItem: (key, value) => (stored[key] = value) };
  const document = load('theme.js', { '.theme-toggle': [button] }, { localStorage });

  button.click();
  expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  expect(stored['jekyll-theme']).toBe('dark');
  expect(button.getAttribute('aria-checked')).toBe('true');

  button.click();
  expect(stored['jekyll-theme']).toBe('light');
});

test('copy button copies the code', () => {
  const span = {};
  const block = element({ '.highlight': element({ code: { textContent: 'npm test' } }) });
  const button = element({ span });
  button.closest = () => block;
  const textarea = { style: {}, select() {} };
  let copied;

  load(
    'copy-code.js',
    { '.code-block__copy': [button] },
    {
      createElement: () => textarea,
      execCommand: () => (copied = textarea.value),
    },
  );
  button.click();

  expect(copied).toBe('npm test');
  expect(span.textContent).toBe('Copied!');
});
