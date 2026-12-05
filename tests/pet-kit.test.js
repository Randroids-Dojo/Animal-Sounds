"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

// Just enough of a page for a sprite: a canvas whose drawing does nothing.
global.window = { devicePixelRatio: 1 };
global.document = {
  createElement: () => ({
    style: {},
    getContext: () => ({ setTransform() {}, clearRect() {} }),
  }),
};
const PetKit = require("../pet-kit.js");

let now = 1000;
const realNow = performance.now.bind(performance);
test.before(() => { performance.now = () => now; });
test.after(() => { performance.now = realNow; });

function makeSprite() {
  const one = PetKit.sprite({ append() {} }, "test");
  one.size(100, 100);
  return one;
}

const GAP = PetKit.MOTION_GAP;

test("a sprite is drawn when its key changes, and only then", () => {
  const one = makeSprite();
  assert.equal(one.draw("a", () => {}), true);
  assert.equal(one.draw("a", () => {}), false);
  now += 1;
  assert.equal(one.draw("b", () => {}), true);
  assert.equal(one.redraws, 2);
});

test("a steady motion waits out the gap, then catches up", () => {
  const one = makeSprite();
  assert.equal(one.draw("wag 1", () => {}, GAP, "open"), true, "the first drawing never waits");
  now += 17;
  assert.equal(one.draw("wag 2", () => {}, GAP, "open"), false);
  now += 17;
  assert.equal(one.draw("wag 3", () => {}, GAP, "open"), false);
  now += 17;
  assert.equal(one.draw("wag 4", () => {}, GAP, "open"), true, "about twenty a second at 60 Hz");
  assert.ok(GAP > 2 / 60 && GAP < 3 / 60, "every third frame at 60 Hz, with room for late frames");
});

test("a change in the quick part is drawn at once", () => {
  const one = makeSprite();
  one.draw("open,wag 1", () => {}, GAP, "open");
  now += 17;
  assert.equal(one.draw("shut,wag 1", () => {}, GAP, "shut"), true, "a blink does not wait");
  now += 17;
  assert.equal(one.draw("shut,wag 2", () => {}, GAP, "shut"), false, "the wag still does");
});

test("a resized sprite is drawn at once", () => {
  const one = makeSprite();
  one.draw("a", () => {}, GAP);
  now += 5;
  one.size(120, 100);
  assert.equal(one.draw("b", () => {}, GAP), true);
});
