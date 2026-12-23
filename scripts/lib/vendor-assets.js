'use strict';

const VENDOR_DIR = 'assets/js';

const VENDOR_ASSETS = [
  {
    source: 'node_modules/mermaid/dist/mermaid.min.js',
    target: 'mermaid.min.js',
  },
  {
    source: 'node_modules/mathjax/tex-chtml.js',
    target: 'mathjax-tex-chtml.js',
  },
];

module.exports = {
  VENDOR_DIR,
  VENDOR_ASSETS,
};
