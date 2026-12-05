"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { tileSources, tileBase, SIZES } = require('../scripts/build-tile-pictures.cjs');

const ROOT = path.resolve(__dirname, '..');

// The grids and the Words board show baked bitmaps (app.js tilePicture);
// a picture added without running scripts/build-tile-pictures.cjs would
// fall back to its SVG, which is slow to show again on the tablet.
test('every grid and Words picture has its baked bitmaps', () => {
  const missing = [];
  for (const source of tileSources()) {
    for (const suffix of Object.keys(SIZES)) {
      const file = path.join(ROOT, `${tileBase(source)}${suffix}.webp`);
      if (!fs.existsSync(file)) {
        missing.push(path.relative(ROOT, file));
        continue;
      }
      const head = fs.readFileSync(file).subarray(0, 12);
      assert.equal(head.toString('latin1', 0, 4), 'RIFF', file);
      assert.equal(head.toString('latin1', 8, 12), 'WEBP', file);
    }
  }
  assert.deepEqual(missing, [], 'run scripts/build-tile-pictures.cjs');
});

test('no baked bitmap is left over from a picture that is gone', () => {
  const wanted = new Set();
  for (const source of tileSources()) {
    for (const suffix of Object.keys(SIZES)) wanted.add(path.join(ROOT, `${tileBase(source)}${suffix}.webp`));
  }
  const found = [];
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else found.push(full);
  });
  walk(path.join(ROOT, 'images/tiles'));
  assert.deepEqual(found.filter((file) => !wanted.has(file)).map((file) => path.relative(ROOT, file)), []);
});
