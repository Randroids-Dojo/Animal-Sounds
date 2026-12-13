"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const PetCare = require("../pet-care.js");
const PetTalk = require("../pet-talk.js");

const ROOT = path.resolve(__dirname, "..");
const KINDS = Object.keys(PetCare.KINDS);
const T0 = Date.UTC(2026, 11, 5, 9);
const { DAY } = PetCare;

function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const factsFor = (pet, now) => PetTalk.facts(pet.kind, PetCare.looks(pet, now), PetCare.KINDS[pet.kind].order);

test("every line has words and a recording, and ids are unique", () => {
  for (const kind of KINDS) {
    const lines = PetTalk.all(kind);
    assert.ok(lines.length >= 45, `${kind}: ${lines.length} lines`);
    assert.equal(new Set(lines.map((line) => line.id)).size, lines.length, `${kind}: unique ids`);
    for (const line of lines) {
      assert.ok(/[a-z]/i.test(line.text), line.id);
      assert.ok(line.audio.startsWith(`audio/${kind}/`), line.audio);
      assert.ok(fs.statSync(path.join(ROOT, line.audio)).size > 1000, `${line.audio} is recorded`);
    }
    const game = PetTalk.game(kind);
    for (const line of [...game.count, game.best]) assert.ok(fs.statSync(path.join(ROOT, line.audio)).size > 1000, line.audio);
  }
});

test("its age is said in days, then weeks, months and years", () => {
  const ages = [[0, "age-today"], [1, "age-1-day"], [6, "age-6-day"], [7, "age-1-week"], [27, "age-3-week"], [30, "age-1-month"],
    [61, "age-2-month"], [364, "age-11-month"], [366, "age-1-year"], [800, "age-2-year"], [2200, "age-many-years"]];
  for (const kind of KINDS) {
    for (const [days, id] of ages) assert.equal(PetTalk.ageLine(kind, days).id, id, `${kind} at ${days} days`);
  }
  assert.equal(PetTalk.ageLine("turtle", 0).text, "The turtle hatched today!");
  assert.equal(PetTalk.ageLine("kittens", 14).text, "The kittens are two weeks old.");
});

test("what it talks about follows its needs, then what was just done", () => {
  const puppy = PetCare.create("puppy", T0);
  let facts = factsFor(puppy, T0);
  assert.deepEqual(facts.status.map((fact) => fact.key), ["hungry"]);
  assert.ok(!facts.about.some((fact) => fact.key === "happy"), "not happy while hungry");
  puppy.needs.mud = 0.9;
  puppy.needs.play = 0.9;
  assert.deepEqual(factsFor(puppy, T0).status.map((fact) => fact.key), ["hungry", "muddy", "playful"]);
  PetCare.relieve(puppy, "hunger", 1, T0);
  PetCare.relieve(puppy, "mud", 1, T0);
  PetCare.relieve(puppy, "play", 1, T0);
  facts = factsFor(puppy, T0 + 1000);
  assert.deepEqual(facts.status, []);
  assert.deepEqual(facts.about.map((fact) => fact.key), ["ate", "clean", "happy", "self", "hello"]);
  const turtle = PetCare.create("turtle", T0);
  turtle.needs = { hunger: 0, chill: 0.9, moss: 0.7 };
  assert.deepEqual(factsFor(turtle, T0).status.map((fact) => fact.key), ["chilly", "mossy"]);
  const kittens = PetCare.create("kittens", T0);
  kittens.needs = { hunger: 0, play: 0, fluff: 0.8 };
  PetCare.relieve(kittens, "play", 0.1, T0);
  assert.deepEqual(factsFor(kittens, T0).status.map((fact) => fact.key), ["fluffy"]);
  assert.deepEqual(factsFor(kittens, T0).about.map((fact) => fact.key), ["self", "hello"], "no 'had fun' while a need shows");
});

test("they grow from a baby to growing to grown", () => {
  for (const kind of KINDS) {
    const pet = PetCare.create(kind, T0);
    const sizeLine = () => factsFor(pet, T0).about.find((fact) => fact.key === "self").lines[1].id;
    assert.equal(sizeLine(), "baby-1");
    pet.goodMs = PetCare.KINDS[kind].growthDays * 0.8 * DAY;
    assert.equal(sizeLine(), "growing-1");
    pet.goodMs = PetCare.KINDS[kind].growthDays * 4 * DAY;
    assert.equal(sizeLine(), "grown-1");
  }
});

test("needs come every other tap, each phrasing in turn", () => {
  const pet = PetCare.create("turtle", T0);
  pet.needs.chill = 0.9;
  const talker = PetTalk.createTalker(seeded(3));
  const said = Array.from({ length: 12 }, () => PetTalk.next(talker, factsFor(pet, T0)));
  said.forEach((line, index) => {
    if (index % 2 === 0) assert.ok(["hungry", "chilly"].includes(line.fact), `${index}: ${line.fact}`);
    else assert.ok(!["hungry", "chilly"].includes(line.fact), `${index}: ${line.fact}`);
  });
  const hungry = said.filter((line) => line.fact === "hungry").map((line) => line.id);
  assert.equal(new Set(hungry.slice(0, 3)).size, 3, "each hungry phrasing before a repeat");
});

test("no line comes twice in a row however the pet changes between taps", () => {
  for (const kind of KINDS) {
    const random = seeded(kind.length);
    const pet = PetCare.create(kind, T0);
    const talker = PetTalk.createTalker(random);
    let now = T0;
    let last = null;
    for (let tap = 0; tap < 3000; tap += 1) {
      now += random() * 3 * PetCare.HOUR;
      PetCare.advance(pet, now);
      if (random() < 0.3) {
        const names = Object.keys(pet.needs);
        PetCare.relieve(pet, names[Math.floor(random() * names.length)], 1, now);
      }
      const line = PetTalk.next(talker, factsFor(pet, now));
      assert.notEqual(line.id, last, `${kind} tap ${tap}`);
      last = line.id;
    }
  }
});

test("the puppy talks about its poops: to scoop, to put in the trash, and the yard all clean", () => {
  const puppy = PetCare.create("puppy", T0);
  PetCare.relieve(puppy, "hunger", 1, T0);
  puppy.poopsWaiting = 2;
  PetCare.placePoop(puppy, 0.2, 0.2);
  PetCare.placePoop(puppy, 0.6, 0.6);
  assert.deepEqual(factsFor(puppy, T0).status.map((fact) => fact.key), ["poopy"], "poop on the grass");
  assert.ok(!factsFor(puppy, T0).about.some((fact) => fact.key === "happy"));
  PetCare.scoop(puppy, 0);
  assert.deepEqual(factsFor(puppy, T0).status.map((fact) => fact.key), ["poopy", "trash"], "and some in the scooper");
  PetCare.scoop(puppy, 0);
  assert.deepEqual(factsFor(puppy, T0).status.map((fact) => fact.key), ["trash"]);
  PetCare.trash(puppy, T0);
  const facts = factsFor(puppy, T0 + 1000);
  assert.deepEqual(facts.status, []);
  assert.deepEqual(facts.about.map((fact) => fact.key), ["ate", "tidy", "happy", "self", "hello"], "the yard is all clean");
  // As it poops, it is said.
  assert.equal(PetTalk.LINES.puppy.pooped.length, 2);
  for (const key of ["pooped", "poopy", "trash", "tidy"]) {
    for (const line of PetTalk.LINES.puppy[key]) assert.match(line.text, /poop|trash|clean/i, line.id);
  }
});

test("horse cleanup prompts follow the visible step", () => {
  const horse = PetCare.create("horse", T0);
  PetCare.relieve(horse, "hunger", 1, T0);
  PetCare.placePoop(horse, 0.72, 0.825);
  const prompts = () => factsFor(horse, T0).status.map((fact) => fact.key);
  assert.deepEqual(prompts(), ["cover"]);
  PetCare.cover(horse, 0);
  assert.deepEqual(prompts(), ["scoop"]);
  PetCare.scoop(horse, 0);
  PetCare.trash(horse, T0);
  assert.deepEqual(prompts(), []);
  assert.ok(factsFor(horse, T0).about.some((fact) => fact.key === "tidy"));
});
