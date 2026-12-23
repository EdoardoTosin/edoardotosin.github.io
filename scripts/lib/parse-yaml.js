'use strict';

const yaml = require('js-yaml');

// js-yaml load() throws on empty or comment-only input.
function parseYaml(text) {
  const [document = null] = yaml.loadAll(text);
  return document;
}

module.exports = { parseYaml };
