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

test("a horse saved before the trough keeps its progress and can drink after a ride", () => {
  const old = PetCare.create("horse", T0);
  delete old.needs.thirst;
  delete old.caredAt.thirst;
  old.best = 13;
  const horse = PetCare.restore("horse", old, T0);
  assert.equal(horse.best, 13);
  assert.equal(horse.needs.thirst, PetCare.KINDS.horse.needs.thirst.start);
  PetCare.relieve(horse, "hunger", 1, T0);
  PetCare.add(horse, "thirst", 0.5);
  assert.equal(PetCare.need(horse), "thirst");
  assert.equal(PetCare.help("horse", "thirst"), "drink");
  assert.ok(PetCare.relieve(horse, "thirst", 1, T0));
  assert.equal(PetCare.restore("horse", horse, T0).needs.thirst, 0);
  assert.ok(PetCare.looks(horse, T0).just.thirst);
  PetCare.advance(horse, T0 + 3 * HOUR);
  assert.ok(PetCare.looks(horse, T0 + 3 * HOUR).shows.thirst);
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
    horse: ["feed", "drink", "brush", "game"],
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
  const ages = { puppy: 70, turtle: 140, kittens: 46, horse: 92 };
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

const POOPS = PetCare.KINDS.puppy.poops;

test("a puppy poops every so often, and poops pile up while no one cleans them, to a yardful", () => {
  const puppy = PetCare.create("puppy", T0);
  assert.deepEqual([puppy.poops, puppy.poopsWaiting, puppy.scooped], [[], 0, 0], "a new puppy has none");
  PetCare.advance(puppy, T0 + POOPS.everyMs - 1000);
  assert.equal(puppy.poopsWaiting, 0, "not before its time");
  PetCare.advance(puppy, T0 + POOPS.everyMs);
  assert.equal(puppy.poopsWaiting, 1, "one when it is due");
  assert.equal(puppy.poopedAt, T0 + POOPS.everyMs);
  assert.equal(puppy.poopAt, T0 + 2 * POOPS.everyMs, "and the next one after another wait");
  // Ten hours away: one every hour and a half.
  const away = PetCare.create("puppy", T0);
  PetCare.advance(away, T0 + 10 * HOUR);
  assert.equal(away.poopsWaiting, Math.floor((10 * HOUR) / POOPS.everyMs), "ten hours' worth");
  assert.equal(away.poopAt, T0 + (Math.floor((10 * HOUR) / POOPS.everyMs) + 1) * POOPS.everyMs, "the clock keeps time");
  // Days away: the yard fills and no more come, also counting ones already
  // on the grass.
  const days = PetCare.create("puppy", T0);
  PetCare.advance(days, T0 + 3 * DAY);
  assert.equal(days.poopsWaiting, POOPS.most, "a yardful at most");
  for (let k = 0; k < 3; k += 1) PetCare.placePoop(days, 0.5, 0.5);
  PetCare.advance(days, T0 + 6 * DAY);
  assert.equal(days.poops.length + days.poopsWaiting, POOPS.most, "never more than a yardful");
  // Small steps add up the same as one big one.
  const steps = PetCare.create("puppy", T0);
  for (let t = T0; t <= T0 + 10 * HOUR; t += 7 * MINUTE) PetCare.advance(steps, t);
  PetCare.advance(steps, T0 + 10 * HOUR);
  assert.equal(steps.poopsWaiting, away.poopsWaiting);
  // A clock that goes back brings none.
  const back = PetCare.create("puppy", T0 + DAY);
  PetCare.advance(back, T0);
  assert.equal(back.poopsWaiting, 0);
});

test("a meal brings a poop a little while later, unless one came not long ago", () => {
  const puppy = PetCare.create("puppy", T0);
  assert.equal(PetCare.ate(puppy, T0), true, "a meal: one is on its way");
  assert.equal(puppy.mealPoopAt, T0 + POOPS.afterMealMs);
  assert.equal(PetCare.ate(puppy, T0 + 1000), false, "a second meal does not bring a second one");
  PetCare.advance(puppy, T0 + POOPS.afterMealMs - 1);
  assert.equal(puppy.poopsWaiting, 0);
  PetCare.advance(puppy, T0 + POOPS.afterMealMs);
  assert.equal(puppy.poopsWaiting, 1, "there it is");
  assert.equal(puppy.mealPoopAt, 0);
  assert.equal(puppy.poopAt, T0 + POOPS.afterMealMs + POOPS.everyMs, "and the clock starts again from it");
  // Pooped just now, or one waiting: a meal brings none.
  assert.equal(PetCare.ate(puppy, T0 + POOPS.afterMealMs + MINUTE), false, "one waiting");
  PetCare.placePoop(puppy, 0.2, 0.3);
  assert.equal(PetCare.ate(puppy, T0 + POOPS.afterMealMs + MINUTE), false, "pooped a minute ago");
  assert.equal(PetCare.ate(puppy, T0 + POOPS.afterMealMs + POOPS.mealGapMs), true, "a while after, it does");
  // The clock's poop coming first does away with a meal's still to come.
  const both = PetCare.create("puppy", T0);
  PetCare.ate(both, T0 + POOPS.everyMs - 10 * 1000);
  PetCare.advance(both, T0 + POOPS.everyMs + POOPS.afterMealMs);
  assert.equal(both.poopsWaiting, 1, "one poop, not two");
  assert.equal(both.mealPoopAt, 0);
  // A pet with no cleanup routine.
  const turtle = PetCare.create("turtle", T0);
  assert.equal(PetCare.ate(turtle, T0), false);
  PetCare.advance(turtle, T0 + 3 * DAY);
  assert.equal(turtle.poops, undefined);
  assert.equal(PetCare.looks(turtle, T0 + 3 * DAY).poops, 0);
});

test("poops are scooped three at a time and the yard is clean once they are all in the trash", () => {
  const puppy = PetCare.create("puppy", T0);
  PetCare.advance(puppy, T0 + 6 * POOPS.everyMs);
  assert.equal(PetCare.placePoop(puppy, 1.4, -0.2), true);
  assert.deepEqual(puppy.poops[0], { x: 1, y: 0 }, "kept in the yard");
  while (puppy.poopsWaiting) PetCare.placePoop(puppy, 0.1 * puppy.poops.length, 0.5);
  assert.equal(PetCare.placePoop(puppy, 0.5, 0.5), false, "none left to place");
  assert.equal(puppy.poops.length, 6);
  const second = puppy.poops[1];
  assert.equal(PetCare.scoop(puppy, 1), true);
  assert.ok(!puppy.poops.includes(second), "the one scooped is off the grass");
  assert.equal(PetCare.scoop(puppy, 0), true);
  assert.equal(PetCare.scoop(puppy, 0), true);
  assert.equal(puppy.scooped, POOPS.holds);
  assert.equal(PetCare.scoop(puppy, 0), false, "the scooper is full");
  assert.equal(PetCare.scoop(puppy, 99), false, "no such poop");
  let look = PetCare.looks(puppy, T0 + DAY);
  assert.deepEqual([look.poops, look.scooped, look.cleaned], [3, 3, false]);
  assert.equal(PetCare.trash(puppy, T0 + DAY), 3, "three in the trash");
  assert.equal(puppy.cleanedAt, 0, "poop still on the grass: not clean");
  assert.equal(PetCare.trash(puppy, T0 + DAY), 0, "an empty scooper puts nothing in");
  for (let k = 0; k < 3; k += 1) PetCare.scoop(puppy, 0);
  assert.equal(PetCare.trash(puppy, T0 + DAY + MINUTE), 3);
  assert.equal(puppy.cleanedAt, T0 + DAY + MINUTE, "all gone: clean");
  look = PetCare.looks(puppy, T0 + DAY + 2 * MINUTE);
  assert.deepEqual([look.poops, look.scooped, look.cleaned], [0, 0, true]);
  assert.equal(PetCare.looks(puppy, T0 + DAY + MINUTE + PetCare.JUST_MS).cleaned, false, "only for a while");
});

test("saved poops come back as they were, and odd ones are mended", () => {
  const puppy = PetCare.create("puppy", T0);
  PetCare.advance(puppy, T0 + 4 * HOUR);
  PetCare.placePoop(puppy, 0.25, 0.75);
  PetCare.scoop(puppy, 0);
  PetCare.ate(puppy, T0 + 4 * HOUR);
  const again = PetCare.restore("puppy", JSON.parse(JSON.stringify(puppy)), T0 + 4 * HOUR);
  assert.deepEqual(again, puppy);
  const later = T0 + DAY;
  const mended = PetCare.restore("puppy", {
    v: 1, kind: "puppy", bornAt: T0, updatedAt: later,
    poops: [{ x: 2, y: -1 }, null, { x: "a", y: 0 }, ...Array.from({ length: 12 }, () => ({ x: 0.5, y: 0.5 }))],
    poopsWaiting: 5.5, scooped: 9, poopAt: later + 30 * DAY, mealPoopAt: -4, poopedAt: "x", cleanedAt: -1,
  }, later);
  assert.equal(mended.poops.length, POOPS.most, "a yardful at most");
  assert.deepEqual(mended.poops[0], { x: 1, y: 0 });
  assert.equal(mended.poopsWaiting, 0, "no room for more");
  assert.equal(mended.scooped, POOPS.holds);
  assert.equal(mended.poopAt, later + POOPS.everyMs, "never more than one wait away");
  assert.deepEqual([mended.mealPoopAt, mended.poopedAt, mended.cleanedAt], [0, 0, 0]);
  // A save from before there were poops: the ones due since its last update
  // come at once.
  const old = PetCare.restore("puppy", { v: 1, kind: "puppy", bornAt: T0, updatedAt: T0, needs: { hunger: 0.2, mud: 0, play: 0 } }, T0 + 5 * HOUR);
  assert.deepEqual([old.poops, old.poopsWaiting, old.poopAt], [[], 0, T0 + POOPS.everyMs]);
  PetCare.advance(old, T0 + 5 * HOUR);
  assert.equal(old.poopsWaiting, Math.floor((5 * HOUR) / POOPS.everyMs));
});

test("a horse needs bedding on each pile before the fork will lift it", () => {
  const horse = PetCare.create("horse", T0);
  assert.equal(horse.poopsWaiting, 1, "something to clean on the first visit");
  PetCare.placePoop(horse, 0.72, 0.825);
  assert.equal(PetCare.scoop(horse, 0), false);
  assert.equal(PetCare.cover(horse, 1), false);
  assert.equal(PetCare.cover(horse, 0), true);
  assert.equal(PetCare.cover(horse, 0), false);
  const again = PetCare.restore("horse", JSON.parse(JSON.stringify(horse)), T0);
  assert.deepEqual(again, horse, "shavings stay in place");
  assert.ok(PetCare.ate(again, T0));
  PetCare.advance(again, T0 + 24999);
  assert.equal(again.poopsWaiting, 0);
  PetCare.advance(again, T0 + 25000);
  assert.equal(again.poopsWaiting, 1);
  PetCare.placePoop(again, 0.28, 0.895);
  assert.equal(PetCare.scoop(again, 1), false, "the new pile still needs shavings");
  assert.equal(PetCare.scoop(again, 0), true);
  PetCare.cover(again, 0);
  assert.equal(PetCare.scoop(again, 0), false, "one load at a time");
  assert.equal(PetCare.trash(again, T0 + MINUTE), 1);
  assert.equal(again.cleanedAt, 0);
  assert.ok(PetCare.scoop(again, 0));
  assert.equal(PetCare.trash(again, T0 + MINUTE), 1);
  assert.equal(again.cleanedAt, T0 + MINUTE);
  PetCare.advance(again, T0 + DAY);
  assert.equal(again.poopsWaiting, 4, "a long absence cannot crowd the stall");
  const puppy = PetCare.create("puppy", T0);
  puppy.poopsWaiting = 1;
  PetCare.placePoop(puppy, 0.2, 0.4);
  assert.equal(PetCare.cover(puppy, 0), false);
  assert.equal(PetCare.scoop(puppy, 0), true, "yard cleanup still works without shavings");
});

test("an invalid saved cover never skips the first step", () => {
  const horse = PetCare.create("horse", T0);
  horse.poops = [{ x: 0.2, y: 0.1, covered: "false" }, { x: 0.3, y: 0.4 }];
  const again = PetCare.restore("horse", horse, T0);
  assert.deepEqual(again.poops.map((one) => one.covered), [false, false]);
  assert.equal(PetCare.scoop(again, 0), false);
});
