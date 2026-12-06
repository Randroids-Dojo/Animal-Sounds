"use strict";

// The play pets' care rules (puppy, turtle, kittens), with no drawing or
// input, like goldfish.js. Everything runs on real time and is saved on the
// device: the scene calls advance() with the clock whenever it looks, so
// hours and days pass while the tab, the app or the tablet is off.
//
// Each pet has three needs that build up by themselves, and some with play.
// A need at or past its showAt shows over the pet's head (one at a time,
// most important first) as the icon of what helps, and that helper glows:
// a button under the stage (feed, bath, sun, yarn), the game, or a stroke.
// None of them is ever ill or gone; the worst is hungry, muddy, chilly or
// fluffy, and care undoes each. Each grows over months, but only while it
// is cared for.
(function exposePetCare(globalScope) {
  const MINUTE = 60 * 1000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  // Each need: perHour (by itself), showAt, help, and start (a new pet).
  // order: most important first. growsBelow: grows only while every one of
  // these needs is below its number. Growth follows
  // babySize + (1 - babySize) * (1 - e^(-days / growthDays)).
  const KINDS = {
    puppy: {
      needs: {
        // Hungry twice a day.
        hunger: { perHour: 1 / 10, showAt: 0.35, help: "feed", start: 0.5 },
        // Muddier by the hour (a little more on it each hour, wanting a
        // bath twice a day), and from running about and digging.
        mud: { perHour: 1 / 12, showAt: 0.5, help: "bath", start: 0 },
        // Wants to play every few hours: fetch, a belly rub or Bones.
        play: { perHour: 1 / 4, showAt: 0.6, help: "game", start: 0.15 },
      },
      order: ["hunger", "mud", "play"],
      growsBelow: { hunger: 0.85, mud: 0.9 },
      growthDays: 30,
      babySize: 0.62,
    },
    turtle: {
      needs: {
        // A turtle eats once a day.
        hunger: { perHour: 1 / 24, showAt: 0.4, help: "feed", start: 0.5 },
        // Chilly after a few hours out of the sun.
        chill: { perHour: 1 / 8, showAt: 0.55, help: "sun", start: 0.1 },
        // Moss creeps over its shell in a few days; a stroke scrubs it.
        moss: { perHour: 1 / 72, showAt: 0.5, help: "stroke", start: 0 },
      },
      order: ["hunger", "chill", "moss"],
      growsBelow: { hunger: 0.85, chill: 0.9 },
      growthDays: 60,
      babySize: 0.55,
    },
    kittens: {
      needs: {
        // The mother cat, hungry twice a day.
        hunger: { perHour: 1 / 10, showAt: 0.35, help: "feed", start: 0.5 },
        // The kittens want to play every few hours: yarn or Peekaboo.
        play: { perHour: 1 / 4, showAt: 0.6, help: "yarn", start: 0.15 },
        // The mother's fur gets fluffy in a day or two; a stroke brushes it.
        fluff: { perHour: 1 / 36, showAt: 0.5, help: "stroke", start: 0 },
      },
      order: ["hunger", "play", "fluff"],
      growsBelow: { hunger: 0.85 },
      growthDays: 20,
      babySize: 0.6,
    },
  };
  // Catching up on a very long absence stops here.
  const MAX_CATCH_UP = 400 * DAY;
  // Cared for this recently: "just ate", "nice and clean".
  const JUST_MS = 10 * MINUTE;

  const clamp01 = (value) => Math.max(0, Math.min(1, value));
  const finite = (value, fallback) => (Number.isFinite(value) ? value : fallback);

  function rules(kind) {
    if (!KINDS[kind]) throw new Error(`No pet called ${kind}`);
    return KINDS[kind];
  }

  // A new pet is a little hungry, so feeding is the first thing to do.
  function create(kind, now = Date.now()) {
    const { needs } = rules(kind);
    return {
      v: 1,
      kind,
      bornAt: now,
      updatedAt: now,
      needs: Object.fromEntries(Object.entries(needs).map(([name, need]) => [name, need.start])),
      goodMs: 0,
      // When each need was last seen to, or 0.
      caredAt: Object.fromEntries(Object.keys(needs).map((name) => [name, 0])),
      // The game's best score.
      best: 0,
    };
  }

  // Saved state can be missing, old, another pet's, or edited by hand. Times
  // ahead of this clock are kept: a tablet that boots with its clock reset
  // must not change the pet for good. It waits until the clock catches up.
  function restore(kind, saved, now = Date.now()) {
    const fresh = create(kind, now);
    if (!saved || typeof saved !== "object" || saved.v !== 1 || saved.kind !== kind || !Number.isFinite(saved.bornAt)) return fresh;
    const bornAt = saved.bornAt;
    const needs = saved.needs && typeof saved.needs === "object" ? saved.needs : {};
    const caredAt = saved.caredAt && typeof saved.caredAt === "object" ? saved.caredAt : {};
    return {
      v: 1,
      kind,
      bornAt,
      updatedAt: Math.max(bornAt, finite(saved.updatedAt, bornAt)),
      needs: Object.fromEntries(Object.keys(fresh.needs).map((name) => [name, clamp01(finite(needs[name], fresh.needs[name]))])),
      goodMs: Math.max(0, finite(saved.goodMs, 0)),
      caredAt: Object.fromEntries(Object.keys(fresh.caredAt).map((name) => [name, Math.max(0, finite(caredAt[name], 0))])),
      best: Math.max(0, Math.floor(finite(saved.best, 0))),
    };
  }

  function cared(state) {
    const { growsBelow } = rules(state.kind);
    return Object.entries(growsBelow).every(([name, limit]) => state.needs[name] < limit);
  }

  // Steps short enough that growth stops about when a need passes its limit.
  function advance(state, now = Date.now()) {
    // A clock behind the last update changes nothing; time passes again
    // once the clock gets back past it.
    if (!(now > state.updatedAt)) return state;
    const { needs } = rules(state.kind);
    let left = Math.min(now - state.updatedAt, MAX_CATCH_UP);
    while (left > 0) {
      const step = Math.min(left, 10 * MINUTE);
      const hours = step / HOUR;
      if (cared(state)) state.goodMs += step;
      Object.entries(needs).forEach(([name, need]) => {
        state.needs[name] = clamp01(state.needs[name] + need.perHour * hours);
      });
      left -= step;
    }
    state.updatedAt = now;
    return state;
  }

  function showing(state, name) {
    return state.needs[name] >= rules(state.kind).needs[name].showAt;
  }

  // The need to show over its head, or null.
  function need(state) {
    return rules(state.kind).order.find((name) => showing(state, name)) || null;
  }

  // What helps with that need: a button's name, "game" or "stroke".
  function help(kind, name) {
    return rules(kind).needs[name]?.help || null;
  }

  // Care takes some of a need away (all of it with no amount).
  function relieve(state, name, amount = 1, now = Date.now()) {
    if (!(name in state.needs)) return false;
    const before = state.needs[name];
    state.needs[name] = clamp01(before - amount);
    if (before > 0) state.caredAt[name] = now;
    return state.needs[name] < before;
  }

  // Play adds to a need (digging makes a puppy muddier).
  function add(state, name, amount) {
    if (name in state.needs) state.needs[name] = clamp01(state.needs[name] + amount);
  }

  function goodDays(state) {
    return state.goodMs / DAY;
  }

  // Everything a scene needs to draw the pet and its helpers.
  function looks(state, now = Date.now()) {
    const kind = rules(state.kind);
    const days = goodDays(state);
    const size = kind.babySize + (1 - kind.babySize) * (1 - Math.exp(-days / kind.growthDays));
    return {
      // Of its full-grown size.
      size,
      // How grown up, from 0 (just born) to 1.
      grown: clamp01((size - kind.babySize) / (1 - kind.babySize)),
      stage: size < kind.babySize + (1 - kind.babySize) * 0.3 ? "baby" : size < kind.babySize + (1 - kind.babySize) * 0.85 ? "growing" : "grown",
      levels: { ...state.needs },
      shows: Object.fromEntries(Object.keys(state.needs).map((name) => [name, showing(state, name)])),
      need: need(state),
      ageDays: Math.max(0, Math.floor((now - state.bornAt) / DAY)),
      // Seen to in the last few minutes, by need.
      just: Object.fromEntries(Object.entries(state.caredAt).map(([name, at]) => [name, at > 0 && now - at < JUST_MS && now >= at])),
    };
  }

  const api = { KINDS, DAY, HOUR, MINUTE, JUST_MS, create, restore, advance, showing, need, help, relieve, add, cared, goodDays, looks };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalScope.PetCare = api;
})(typeof globalThis === "undefined" ? window : globalThis);
