"use strict";

// The play pets' care rules, with no drawing or input, like goldfish.js.
// Everything runs on real time and is saved on the
// device: the scene calls advance() with the clock whenever it looks, so
// hours and days pass while the tab, the app or the tablet is off.
//
// Needs build up by themselves, and some with play.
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
    horse: {
      needs: {
        hunger: { perHour: 1 / 12, showAt: 0.4, help: "feed", start: 0.5 },
        thirst: { perHour: 1 / 6, showAt: 0.5, help: "drink", start: 0.16 },
        coat: { perHour: 1 / 16, showAt: 0.5, help: "brush", start: 0.1 },
        play: { perHour: 1 / 5, showAt: 0.6, help: "game", start: 0.2 },
      },
      order: ["hunger", "thirst", "coat", "play"],
      growsBelow: { hunger: 0.85 },
      growthDays: 40,
      babySize: 0.83,
      // One pile to try on the first visit. Use fresh shavings before
      // lifting each one with the fork.
      poops: { everyMs: 90 * MINUTE, afterMealMs: 25 * 1000, mealGapMs: 10 * MINUTE, most: 4, holds: 1, bedding: true, initial: 1 },
    },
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
      // It poops in the yard every so often, and a little while after a
      // meal (unless it pooped not long before). Poops stay on the grass,
      // piling up to `most`, until they are scooped (the scooper holds
      // `holds`) and put in the trash.
      poops: { everyMs: 90 * MINUTE, afterMealMs: 40 * 1000, mealGapMs: 10 * MINUTE, most: 8, holds: 3 },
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
    const { needs, poops } = rules(kind);
    const state = {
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
    if (poops) {
      Object.assign(state, {
        // Oldest first, in fractions across and down the yard or stall.
        poops: [],
        // Due but still waiting for the scene to place them.
        poopsWaiting: poops.initial || 0,
        // When the next one is due by itself, and after a meal (or 0).
        poopAt: now + poops.everyMs,
        mealPoopAt: 0,
        // When the last one came due (0: never).
        poopedAt: 0,
        // In the scooper, and when the yard was last cleaned up (0: never).
        scooped: 0,
        cleanedAt: 0,
      });
    }
    return state;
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
    const updatedAt = Math.max(bornAt, finite(saved.updatedAt, bornAt));
    const state = {
      v: 1,
      kind,
      bornAt,
      updatedAt,
      needs: Object.fromEntries(Object.keys(fresh.needs).map((name) => [name, clamp01(finite(needs[name], fresh.needs[name]))])),
      goodMs: Math.max(0, finite(saved.goodMs, 0)),
      caredAt: Object.fromEntries(Object.keys(fresh.caredAt).map((name) => [name, Math.max(0, finite(caredAt[name], 0))])),
      best: Math.max(0, Math.floor(finite(saved.best, 0))),
    };
    const rule = rules(kind).poops;
    if (rule) {
      // A save from before there were poops starts the clock from its last
      // update, so the ones due since then come at once.
      const latest = Math.max(updatedAt, now);
      const count = (value, most) => Math.max(0, Math.min(most, Math.floor(finite(value, 0))));
      const poops = (Array.isArray(saved.poops) ? saved.poops : [])
        .filter((one) => one && typeof one === "object" && Number.isFinite(one.x) && Number.isFinite(one.y))
        .slice(0, rule.most)
        .map((one) => ({
          x: clamp01(one.x), y: clamp01(one.y),
          ...(rule.bedding && { covered: one.covered === true }),
        }));
      Object.assign(state, {
        poops,
        poopsWaiting: count(saved.poopsWaiting, rule.most - poops.length),
        // Never further off than one wait from now (an edited save).
        poopAt: Math.min(finite(saved.poopAt, updatedAt + rule.everyMs), latest + rule.everyMs),
        mealPoopAt: Math.max(0, Math.min(finite(saved.mealPoopAt, 0), latest + rule.afterMealMs)),
        poopedAt: Math.max(0, finite(saved.poopedAt, 0)),
        scooped: count(saved.scooped, rule.holds),
        cleanedAt: Math.max(0, finite(saved.cleanedAt, 0)),
      });
    }
    return state;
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
    poopsDue(state, now);
    state.updatedAt = now;
    return state;
  }

  // The poops that came due by now join the waiting ones, as many as the
  // yard has room for. Each one, the meal's or the clock's, starts the
  // clock again and does away with a meal's still to come.
  function poopsDue(state, now) {
    const rule = rules(state.kind).poops;
    if (!rule) return;
    const room = () => rule.most - state.poops.length - state.poopsWaiting;
    if (state.mealPoopAt > 0 && state.mealPoopAt <= now && state.mealPoopAt < state.poopAt) {
      if (room() > 0) state.poopsWaiting += 1;
      state.poopedAt = state.mealPoopAt;
      state.poopAt = state.mealPoopAt + rule.everyMs;
      state.mealPoopAt = 0;
    }
    if (state.poopAt <= now) {
      const times = Math.floor((now - state.poopAt) / rule.everyMs) + 1;
      state.poopsWaiting += Math.max(0, Math.min(times, room()));
      state.poopedAt = state.poopAt + (times - 1) * rule.everyMs;
      state.poopAt += times * rule.everyMs;
      state.mealPoopAt = 0;
    }
  }

  // A meal was eaten: a poop comes a little while later, unless one is
  // already on its way or it pooped not long ago. True if one is coming.
  function ate(state, now = Date.now()) {
    const rule = rules(state.kind).poops;
    if (!rule || state.mealPoopAt > 0 || state.poopsWaiting > 0) return false;
    if (state.poopedAt > 0 && now - state.poopedAt < rule.mealGapMs) return false;
    state.mealPoopAt = now + rule.afterMealMs;
    return true;
  }

  // A waiting poop lands on the grass at (x, y), fractions across and down
  // the yard. False when none is waiting.
  function placePoop(state, x, y) {
    if (!state.poopsWaiting) return false;
    state.poopsWaiting -= 1;
    const pile = { x: clamp01(x), y: clamp01(y) };
    if (rules(state.kind).poops.bedding) pile.covered = false;
    state.poops.push(pile);
    return true;
  }

  function cover(state, index) {
    const pile = state.poops?.[index];
    if (!pile || !rules(state.kind).poops.bedding || pile.covered) return false;
    pile.covered = true;
    return true;
  }

  // The poop at index goes into the scooper, if it has room.
  function scoop(state, index) {
    const rule = rules(state.kind).poops;
    if (!rule || state.scooped >= rule.holds || !state.poops[index]) return false;
    if (rule.bedding && !state.poops[index].covered) return false;
    state.poops.splice(index, 1);
    state.scooped += 1;
    return true;
  }

  // The scooper is emptied into the trash: how many went in. The yard is
  // clean when none are left on it or still to come.
  function trash(state, now = Date.now()) {
    const count = state.scooped || 0;
    if (!count) return 0;
    state.scooped = 0;
    if (!state.poops.length && !state.poopsWaiting) state.cleanedAt = now;
    return count;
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
      // Poops on the grass, in the scooper, and the yard just cleaned up.
      poops: state.poops ? state.poops.length : 0,
      covered: state.poops ? state.poops.filter((one) => one.covered).length : 0,
      scooped: state.scooped || 0,
      cleaned: Boolean(state.poops) && !state.poops.length && state.cleanedAt > 0 && now - state.cleanedAt < JUST_MS && now >= state.cleanedAt,
    };
  }

  const api = {
    KINDS, DAY, HOUR, MINUTE, JUST_MS, create, restore, advance, showing, need, help, relieve, add, cared, goodDays, looks,
    ate, placePoop, cover, scoop, trash,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalScope.PetCare = api;
})(typeof globalThis === "undefined" ? window : globalThis);
