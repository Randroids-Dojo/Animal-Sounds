"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const PetCare = require("../pet-care.js");

const { HOUR, DAY, MINUTE } = PetCare;
const KINDS = Object.keys(PetCare.KINDS);
const T0 = Date.UTC(2026, 11, 5, 9);

test("each new pet is a little hungry, so feeding comes first", () => {
  for (const kind of KINDS) {
    const pet = PetCare.create(kind, T0);
    assert.equal(PetCare.need(pet), "hunger", kind);
    assert.equal(PetCare.help(kind, "hunger"), "feed", kind);
    const look = PetCare.looks(pet, T0);
    assert.equal(look.stage, "baby", kind);
    assert.equal(look.ageDays, 0, kind);
  }
});

test("needs build up on their own at their own pace", () => {
  const puppy = PetCare.create("puppy", T0);
  PetCare.relieve(puppy, "hunger", 1, T0);
  PetCare.advance(puppy, T0 + 5 * HOUR);
  assert.ok(Math.abs(puppy.needs.hunger - 0.5) < 1e-9, `hungry over ten hours (${puppy.needs.hunger})`);
  const turtle = PetCare.create("turtle", T0);
  PetCare.relieve(turtle, "hunger", 1, T0);
  PetCare.advance(turtle, T0 + 12 * HOUR);
  assert.ok(Math.abs(turtle.needs.hunger - 0.5) < 1e-9, "a turtle eats once a day");
  assert.equal(turtle.needs.chill, 1, "chilly after a few hours out of the sun");
  assert.ok(turtle.needs.moss > 0.15 && turtle.needs.moss < 0.2, "moss creeps slowly");
});

test("a puppy gets dirtier by the hour: some mud within the hour, a bath twice a day", () => {
  const puppy = PetCare.create("puppy", T0);
  assert.equal(puppy.needs.mud, 0, "born clean");
  PetCare.advance(puppy, T0 + HOUR);
  assert.ok(puppy.needs.mud > 0.05, `mud shows within the hour (${puppy.needs.mud})`);
  PetCare.advance(puppy, T0 + 3 * HOUR);
  assert.ok(puppy.needs.mud > 0.2 && puppy.needs.mud < 0.5, `muddier, not yet wanting a bath, after three hours (${puppy.needs.mud})`);
  assert.equal(PetCare.looks(puppy, T0 + 3 * HOUR).shows.mud, false);
  PetCare.advance(puppy, T0 + 6 * HOUR);
  assert.equal(PetCare.looks(puppy, T0 + 6 * HOUR).shows.mud, true, "wants a bath after six hours");
  PetCare.advance(puppy, T0 + 13 * HOUR);
  assert.equal(puppy.needs.mud, 1, "filthy by the end of the day");
});

test("one need shows at a time, most important first, with what helps", () => {
  const helps = {
    puppy: ["feed", "bath", "game"],
    turtle: ["feed", "sun", "stroke"],
    kittens: ["feed", "yarn", "stroke"],
  };
  for (const kind of KINDS) {
    const { order } = PetCare.KINDS[kind];
    const pet = PetCare.create(kind, T0);
    order.forEach((name) => { pet.needs[name] = 1; });
    const seen = [];
    for (const name of order) {
      assert.equal(PetCare.need(pet), name, `${kind}: ${name} next`);
      seen.push(PetCare.help(kind, name));
      PetCare.relieve(pet, name, 1, T0);
    }
    assert.equal(PetCare.need(pet), null, `${kind}: nothing more`);
    assert.deepEqual(seen, helps[kind], kind);
  }
});

test("care takes a need away, and is remembered for a few minutes", () => {
  const pet = PetCare.create("puppy", T0);
  pet.needs.mud = 0.8;
  assert.ok(PetCare.relieve(pet, "mud", 0.5, T0));
  assert.ok(Math.abs(pet.needs.mud - 0.3) < 1e-9);
  assert.equal(PetCare.looks(pet, T0 + MINUTE).just.mud, true);
  assert.equal(PetCare.looks(pet, T0 + 11 * MINUTE).just.mud, false);
  PetCare.add(pet, "mud", 0.9);
  assert.equal(pet.needs.mud, 1, "never more than full");
  assert.equal(PetCare.relieve(pet, "nothing", 1, T0), false);
});

test("a pet grows over months, only while cared for, and never past full size", () => {
  const ages = { puppy: 70, turtle: 140, kittens: 46 };
  for (const kind of KINDS) {
    // Fed every few hours for its whole life.
    const pet = PetCare.create(kind, T0);
    let now = T0;
    for (let day = 0; day < ages[kind]; day += 1) {
      for (let meal = 0; meal < 6; meal += 1) {
        now += 4 * HOUR;
        PetCare.advance(pet, now);
        Object.keys(pet.needs).forEach((name) => PetCare.relieve(pet, name, 1, now));
      }
    }
    const look = PetCare.looks(pet, now);
    assert.ok(look.grown > 0.88 && look.grown < 0.92, `${kind}: about 90% grown (${look.grown.toFixed(3)})`);
    assert.equal(look.stage, "grown", kind);
    // Left hungry, it stops growing; it is never harmed.
    const before = pet.goodMs;
    PetCare.advance(pet, now + 40 * DAY);
    assert.ok(pet.goodMs - before < 2 * DAY, `${kind}: growth stops while it is hungry`);
    assert.ok(Object.values(pet.needs).every((level) => level <= 1));
  }
});

test("a clock set back changes nothing until it catches up", () => {
  const pet = PetCare.create("turtle", T0);
  PetCare.advance(pet, T0 + 2 * HOUR);
  const saved = JSON.stringify(pet);
  PetCare.advance(pet, T0 - 30 * DAY);
  assert.equal(JSON.stringify(pet), saved, "a clock reset to the past");
  PetCare.advance(pet, T0 + 3 * HOUR);
  assert.ok(pet.needs.hunger > JSON.parse(saved).needs.hunger, "time passes again past the last update");
});

test("a long absence catches up at most about a year", () => {
  const pet = PetCare.create("kittens", T0);
  PetCare.advance(pet, T0 + 5000 * DAY);
  assert.equal(pet.updatedAt, T0 + 5000 * DAY);
  assert.ok(Object.values(pet.needs).every((level) => level === 1));
});

test("a save comes back exactly, and a bad one starts a new pet", () => {
  for (const kind of KINDS) {
    const pet = PetCare.create(kind, T0);
    PetCare.advance(pet, T0 + 9 * HOUR);
    pet.best = 7;
    assert.deepEqual(PetCare.restore(kind, JSON.parse(JSON.stringify(pet)), T0 + 9 * HOUR), pet, kind);
  }
  const later = T0 + DAY;
  const bad = [
    null, 3, "puppy", [], {}, { v: 2, kind: "puppy", bornAt: T0 }, { v: 1, kind: "turtle", bornAt: T0 },
    { v: 1, kind: "puppy", bornAt: "yesterday" },
  ];
  for (const saved of bad) {
    const pet = PetCare.restore("puppy", saved, later);
    assert.equal(pet.bornAt, later, JSON.stringify(saved));
  }
  // Odd numbers are mended, not trusted.
  const mended = PetCare.restore("puppy", { v: 1, kind: "puppy", bornAt: T0, needs: { hunger: 7, mud: -2, play: "x" }, best: 3.7, goodMs: -5 }, later);
  assert.deepEqual(mended.needs, { hunger: 1, mud: 0, play: 0.15 });
  assert.equal(mended.best, 3);
  assert.equal(mended.goodMs, 0);
});
